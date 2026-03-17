/**
 * AmatrixAI — Validation Middleware
 * Uses express-validator to validate request bodies
 */

const { validationResult, body } = require('express-validator');

/**
 * Run validation and return errors if any
 */
function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors:  errors.array().map(e => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

// ── Validation Rule Sets ──────────────────────────────────────────────────

const registerRules = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain at least one number'),
  body('firstName').trim().isLength({ min: 2, max: 50 }).withMessage('First name required (2–50 chars)'),
  body('lastName').trim().isLength({ min: 2, max: 50 }).withMessage('Last name required (2–50 chars)'),
  body('phone').matches(/^[6-9]\d{9}$/).withMessage('Valid 10-digit Indian mobile number required'),
  body('experience').isIn(['beginner', 'intermediate', 'advanced']).withMessage('Invalid experience level'),
  body('broker').notEmpty().withMessage('Broker selection required'),
];

const loginRules = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
];

const sendOtpRules = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
];

const verifyOtpRules = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('otp').isLength({ min: 6, max: 6 }).isNumeric().withMessage('Valid 6-digit OTP required'),
];

// Flow: sendOTP → verifyOTP (returns resetToken) → resetPassword (uses resetToken)
// resetToken is a 64-char hex string issued by verifyOTP, not the OTP itself.
const resetPasswordRules = [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('resetToken')
    .isLength({ min: 64, max: 64 }).withMessage('Invalid reset token')
    .isHexadecimal().withMessage('Invalid reset token format'),
  body('newPassword').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Must contain uppercase letter')
    .matches(/[0-9]/).withMessage('Must contain a number'),
];

const contactRules = [
  body('firstName').trim().isLength({ min: 2 }).withMessage('First name required'),
  body('lastName').trim().isLength({ min: 2 }).withMessage('Last name required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('message').trim().isLength({ min: 10, max: 2000 }).withMessage('Message must be 10–2000 characters'),
  body('queryType').notEmpty().withMessage('Query type required'),
];

const createPaymentRules = [
  body('planId').isIn(['rise', 'prime', 'elite']).withMessage('Invalid plan selected'),
];

module.exports = {
  validate,
  registerRules,
  loginRules,
  sendOtpRules,
  verifyOtpRules,
  resetPasswordRules,
  contactRules,
  createPaymentRules,
};
