/**
 * AmatrixAI — User Controller
 * getProfile · updateProfile · changePassword · getSubscriptionStatus
 */

const bcrypt = require('bcryptjs');
const { supabase, TABLES } = require('../config/supabase');

// ─────────────────────────────────────────────────────────────────────────────
// GET PROFILE
// ─────────────────────────────────────────────────────────────────────────────
exports.getProfile = async (req, res) => {
  try {
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('id, email, first_name, last_name, phone, experience, broker, role, is_verified, subscription, subscription_active, created_at, last_login_at')
      .eq('id', req.user.uid)
      .maybeSingle();

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    return res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    console.error('getProfile error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch profile.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// UPDATE PROFILE
// ─────────────────────────────────────────────────────────────────────────────
exports.updateProfile = async (req, res) => {
  try {
    const ALLOWED = ['first_name', 'last_name', 'phone', 'experience', 'broker'];

    // Also accept camelCase from the frontend and map to snake_case
    const CAMEL_MAP = {
      firstName: 'first_name',
      lastName:  'last_name',
    };

    const updates = {};
    ALLOWED.forEach(field => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });
    Object.entries(CAMEL_MAP).forEach(([camel, snake]) => {
      if (req.body[camel] !== undefined) updates[snake] = req.body[camel];
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid fields to update.' });
    }

    updates.updated_at = new Date().toISOString();

    const { error } = await supabase
      .from(TABLES.USERS)
      .update(updates)
      .eq('id', req.user.uid);

    if (error) throw new Error(error.message);

    return res.status(200).json({ success: true, message: 'Profile updated successfully.', data: updates });
  } catch (err) {
    console.error('updateProfile error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// CHANGE PASSWORD
// ─────────────────────────────────────────────────────────────────────────────
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('password_hash')
      .eq('id', req.user.uid)
      .maybeSingle();

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    const { error } = await supabase
      .from(TABLES.USERS)
      .update({ password_hash: newHash, updated_at: new Date().toISOString() })
      .eq('id', req.user.uid);

    if (error) throw new Error(error.message);

    return res.status(200).json({ success: true, message: 'Password changed successfully.' });
  } catch (err) {
    console.error('changePassword error:', err);
    return res.status(500).json({ success: false, message: 'Failed to change password.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET SUBSCRIPTION STATUS
// ─────────────────────────────────────────────────────────────────────────────
exports.getSubscriptionStatus = async (req, res) => {
  try {
    const { data: sub } = await supabase
      .from(TABLES.SUBSCRIPTIONS)
      .select('*')
      .eq('user_id', req.user.uid)
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!sub) {
      return res.status(200).json({ success: true, data: { subscription: null, isActive: false } });
    }

    // Auto-expire if past end date
    const isActive = new Date() < new Date(sub.end_date);
    if (!isActive) {
      await supabase.from(TABLES.SUBSCRIPTIONS).update({ status: 'expired' }).eq('id', sub.id);
      return res.status(200).json({ success: true, data: { subscription: null, isActive: false } });
    }

    return res.status(200).json({ success: true, data: { subscription: sub, isActive: true } });
  } catch (err) {
    console.error('getSubscriptionStatus error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch subscription.' });
  }
};
