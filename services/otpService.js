/**
 * AmatrixAI — OTP Service
 * Stores OTPs in Supabase `otps` table.
 * OTPs are hashed with HMAC-SHA256 before storage — never stored in plaintext.
 */

const crypto         = require('crypto');
const { supabase, TABLES } = require('../config/supabase');
const { generateOTP }      = require('../utils/helpers');
const emailService         = require('./emailService');
const whatsappService      = require('./whatsappService');

const OTP_EXPIRY_MS = parseInt(process.env.OTP_EXPIRY_MINUTES || '10') * 60 * 1000;
const MAX_ATTEMPTS  = parseInt(process.env.OTP_MAX_ATTEMPTS   || '3');

// ── Hash OTP before storing (HMAC-SHA256 with server secret) ─────────────────
function hashOTP(otp) {
  const secret = process.env.OTP_HASH_SECRET;
  if (!secret) throw new Error('OTP_HASH_SECRET is not set in environment variables.');
  return crypto.createHmac('sha256', secret).update(String(otp)).digest('hex');
}

// ── Create & send OTP ─────────────────────────────────────────────────────────
async function createAndSendOTP(email, phone = null, firstName = 'User', purpose = 'password_reset') {
  const otp = generateOTP(6);

  // Invalidate any previous unused OTPs for this email + purpose
  await supabase
    .from(TABLES.OTPS)
    .delete()
    .eq('email', email)
    .eq('purpose', purpose);

  // Insert new hashed OTP
  const { error } = await supabase.from(TABLES.OTPS).insert({
    email,
    otp_hash:   hashOTP(otp),
    purpose,
    expires_at: new Date(Date.now() + OTP_EXPIRY_MS).toISOString(),
  });

  if (error) throw new Error(`Failed to store OTP: ${error.message}`);

  // Send via email (blocking — must succeed)
  await emailService.sendOTPEmail(email, otp, firstName);

  // Send via WhatsApp (non-blocking — failure is acceptable)
  if (phone) {
    whatsappService.sendOTPWhatsApp(phone, otp, firstName)
      .catch(e => console.warn('⚠️  WA OTP failed (non-fatal):', e.message));
  }

  console.log(`📧 OTP sent to ${email} [purpose: ${purpose}]`);
  return { success: true };
}

// ── Verify OTP ────────────────────────────────────────────────────────────────
async function verifyOTP(email, inputOtp, purpose = 'password_reset') {
  // Fetch the most recent unused OTP for this email + purpose
  const { data: record, error } = await supabase
    .from(TABLES.OTPS)
    .select('*')
    .eq('email', email)
    .eq('purpose', purpose)
    .eq('used', false)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`OTP lookup failed: ${error.message}`);

  if (!record) {
    return { valid: false, message: 'OTP expired or not found. Please request a new one.' };
  }

  // Check expiry
  if (new Date() > new Date(record.expires_at)) {
    await supabase.from(TABLES.OTPS).delete().eq('id', record.id);
    return { valid: false, message: 'OTP has expired. Please request a new one.' };
  }

  // Check max attempts
  if (record.attempts >= MAX_ATTEMPTS) {
    await supabase.from(TABLES.OTPS).delete().eq('id', record.id);
    return { valid: false, message: 'Too many incorrect attempts. Please request a new OTP.' };
  }

  // Verify hash
  if (hashOTP(inputOtp) !== record.otp_hash) {
    await supabase.from(TABLES.OTPS).update({ attempts: record.attempts + 1 }).eq('id', record.id);
    const remaining = MAX_ATTEMPTS - record.attempts - 1;
    return { valid: false, message: `Incorrect OTP. ${remaining} attempt(s) remaining.` };
  }

  // Valid — delete immediately (single-use)
  await supabase.from(TABLES.OTPS).delete().eq('id', record.id);
  return { valid: true, message: 'OTP verified successfully' };
}

// ── Invalidate all OTPs for an email ─────────────────────────────────────────
async function invalidateOTP(email, purpose = 'password_reset') {
  await supabase.from(TABLES.OTPS).delete().eq('email', email).eq('purpose', purpose);
}

module.exports = { createAndSendOTP, verifyOTP, invalidateOTP };
