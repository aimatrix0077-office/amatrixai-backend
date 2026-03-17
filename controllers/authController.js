/**
 * AmatrixAI — Auth Controller
 * register · login · sendOTP · verifyOTP · resetPassword · refreshToken · getMe
 */

const crypto         = require('crypto');
const bcrypt         = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { supabase, TABLES } = require('../config/supabase');
const { generateTokenPair, verifyRefreshToken } = require('../utils/jwt');
const { maskEmail }  = require('../utils/helpers');
const otpService     = require('../services/otpService');
const emailService   = require('../services/emailService');

// ── Hash reset token before storing (SHA-256) ─────────────────────────────────
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// ── Strip sensitive fields before sending to client ──────────────────────────
function sanitizeUser(user) {
  const { password_hash, ...safe } = user;
  return safe;
}

// ─────────────────────────────────────────────────────────────────────────────
// REGISTER
// ─────────────────────────────────────────────────────────────────────────────
exports.register = async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone, experience, broker } = req.body;
    const normalEmail = email.toLowerCase();

    const { data: existing } = await supabase
      .from(TABLES.USERS)
      .select('id')
      .eq('email', normalEmail)
      .maybeSingle();

    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const uid          = uuidv4();
    const now          = new Date().toISOString();

    const { error } = await supabase.from(TABLES.USERS).insert({
      id:            uid,
      email:         normalEmail,
      password_hash: passwordHash,
      first_name:    firstName,
      last_name:     lastName,
      phone,
      experience,
      broker,
      role:          'user',
      created_at:    now,
      updated_at:    now,
    });

    if (error) throw new Error(error.message);

    emailService.sendWelcomeEmail(normalEmail, firstName)
      .catch(e => console.warn('Welcome email failed:', e.message));

    const tokens = generateTokenPair(uid, normalEmail, 'user');

    return res.status(201).json({
      success: true,
      message: 'Account created successfully! Welcome to AmatrixAI.',
      data: {
        user: { id: uid, email: normalEmail, firstName, lastName, role: 'user' },
        ...tokens,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// LOGIN
// ─────────────────────────────────────────────────────────────────────────────
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalEmail = email.toLowerCase();

    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('*')
      .eq('email', normalEmail)
      .maybeSingle();

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (user.is_blocked) {
      return res.status(403).json({ success: false, message: 'Your account has been suspended. Contact support.' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    supabase.from(TABLES.USERS)
      .update({ last_login_at: new Date().toISOString() })
      .eq('id', user.id)
      .then(() => {}).catch(() => {});

    const tokens = generateTokenPair(user.id, user.email, user.role);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: { user: sanitizeUser(user), ...tokens },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, message: 'Login failed. Please try again.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// SEND OTP
// ─────────────────────────────────────────────────────────────────────────────
exports.sendOTP = async (req, res) => {
  try {
    const { email, purpose = 'password_reset' } = req.body;
    const normalEmail = email.toLowerCase();

    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('id, first_name, phone')
      .eq('email', normalEmail)
      .maybeSingle();

    if (user) {
      await otpService.createAndSendOTP(normalEmail, user.phone, user.first_name, purpose);
    }

    return res.status(200).json({
      success: true,
      message: `If an account exists for ${maskEmail(normalEmail)}, an OTP has been sent.`,
    });
  } catch (err) {
    console.error('Send OTP error:', err);
    return res.status(500).json({ success: false, message: 'Failed to send OTP. Please try again.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// VERIFY OTP → returns short-lived resetToken
// ─────────────────────────────────────────────────────────────────────────────
exports.verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const normalEmail = email.toLowerCase();

    const result = await otpService.verifyOTP(normalEmail, otp);
    if (!result.valid) {
      return res.status(400).json({ success: false, message: result.message });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt  = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    // Purge old tokens then insert new one
    await supabase.from(TABLES.PASSWORD_RESETS).delete().eq('email', normalEmail).eq('used', false);

    await supabase.from(TABLES.PASSWORD_RESETS).insert({
      email:      normalEmail,
      token_hash: hashToken(resetToken),
      expires_at: expiresAt,
    });

    return res.status(200).json({
      success: true,
      message: 'OTP verified. Use the resetToken to set your new password.',
      data: { resetToken },
    });
  } catch (err) {
    console.error('Verify OTP error:', err);
    return res.status(500).json({ success: false, message: 'OTP verification failed.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// RESET PASSWORD
// ─────────────────────────────────────────────────────────────────────────────
exports.resetPassword = async (req, res) => {
  try {
    const { email, resetToken, newPassword } = req.body;
    const normalEmail = email.toLowerCase();

    const { data: record } = await supabase
      .from(TABLES.PASSWORD_RESETS)
      .select('*')
      .eq('email', normalEmail)
      .eq('used', false)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!record) {
      return res.status(400).json({ success: false, message: 'Reset session expired. Please start again.' });
    }

    if (new Date() > new Date(record.expires_at)) {
      await supabase.from(TABLES.PASSWORD_RESETS).delete().eq('id', record.id);
      return res.status(400).json({ success: false, message: 'Reset token has expired. Please start again.' });
    }

    if (hashToken(resetToken) !== record.token_hash) {
      return res.status(400).json({ success: false, message: 'Invalid reset token.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    const { error } = await supabase
      .from(TABLES.USERS)
      .update({ password_hash: passwordHash, updated_at: new Date().toISOString() })
      .eq('email', normalEmail);

    if (error) throw new Error(error.message);

    await supabase.from(TABLES.PASSWORD_RESETS).delete().eq('id', record.id);

    const { data: user } = await supabase
      .from(TABLES.USERS).select('first_name').eq('email', normalEmail).maybeSingle();

    emailService.sendPasswordChangedEmail(normalEmail, user?.first_name || 'User')
      .catch(e => console.warn('Password changed email failed:', e.message));

    return res.status(200).json({ success: true, message: 'Password updated successfully. You can now log in.' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ success: false, message: 'Password reset failed. Please try again.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// REFRESH TOKEN
// ─────────────────────────────────────────────────────────────────────────────
exports.refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ success: false, message: 'Refresh token required.' });
    }

    const result = verifyRefreshToken(refreshToken);
    if (!result.valid) {
      return res.status(401).json({ success: false, message: 'Invalid or expired refresh token.' });
    }

    const { uid, email, role } = result.decoded;

    const { data: user } = await supabase
      .from(TABLES.USERS).select('id, is_blocked').eq('id', uid).maybeSingle();

    if (!user || user.is_blocked) {
      return res.status(401).json({ success: false, message: 'Account not found or suspended.' });
    }

    const tokens = generateTokenPair(uid, email, role);
    return res.status(200).json({ success: true, data: tokens });
  } catch (err) {
    console.error('Refresh token error:', err);
    return res.status(500).json({ success: false, message: 'Token refresh failed.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET CURRENT USER
// ─────────────────────────────────────────────────────────────────────────────
exports.getMe = async (req, res) => {
  try {
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('*')
      .eq('id', req.user.uid)
      .maybeSingle();

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json({ success: true, data: { user: sanitizeUser(user) } });
  } catch (err) {
    console.error('getMe error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch user.' });
  }
};
