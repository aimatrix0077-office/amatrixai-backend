/**
 * AmatrixAI — Shared Helpers
 */

const crypto = require('crypto');

/**
 * Generate a cryptographically secure random N-digit numeric OTP.
 * Uses crypto.randomInt() (Node.js 14.10+) — never Math.random().
 */
function generateOTP(length = 6) {
  const min = Math.pow(10, length - 1); // 100000 for 6 digits
  const max = Math.pow(10, length);     // 1000000 — randomInt is exclusive of max
  return String(crypto.randomInt(min, max));
}

/**
 * Mask email for display: j***@gmail.com
 */
function maskEmail(email) {
  const [user, domain] = email.split('@');
  const masked = user[0] + '***' + (user.length > 3 ? user.slice(-1) : '');
  return `${masked}@${domain}`;
}

/**
 * Mask phone: +91 ******* 111
 */
function maskPhone(phone) {
  const str = String(phone);
  return str.slice(0, 3) + '*'.repeat(Math.max(0, str.length - 6)) + str.slice(-3);
}

/**
 * Verify Razorpay payment signature
 */
function verifyRazorpaySignature(orderId, paymentId, signature, secret) {
  const body      = `${orderId}|${paymentId}`;
  const expected  = crypto.createHmac('sha256', secret).update(body).digest('hex');
  return expected === signature;
}

/**
 * Verify Razorpay webhook signature
 */
function verifyRazorpayWebhook(body, signature, secret) {
  const expected = crypto.createHmac('sha256', secret).update(JSON.stringify(body)).digest('hex');
  return expected === signature;
}

/**
 * Standard API response
 */
function apiResponse(res, statusCode, success, message, data = {}) {
  return res.status(statusCode).json({ success, message, ...data });
}

/**
 * Format INR amount (paise → rupees string)
 */
function formatINR(paise) {
  return `₹${(paise / 100).toLocaleString('en-IN')}`;
}

/**
 * Get subscription end date (from now + 1 month)
 */
function getSubscriptionEndDate(months = 1) {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return date;
}

module.exports = {
  generateOTP,
  maskEmail,
  maskPhone,
  verifyRazorpaySignature,
  verifyRazorpayWebhook,
  apiResponse,
  formatINR,
  getSubscriptionEndDate,
};
