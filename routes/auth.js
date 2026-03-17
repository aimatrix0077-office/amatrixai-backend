/**
 * AmatrixAI — Auth Routes
 * POST /api/auth/*
 */

const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const {
  validate, registerRules, loginRules,
  sendOtpRules, verifyOtpRules, resetPasswordRules,
} = require('../middleware/validate');

// Public routes
router.post('/register',        registerRules,       validate, ctrl.register);
router.post('/login',           loginRules,          validate, ctrl.login);
router.post('/send-otp',        sendOtpRules,        validate, ctrl.sendOTP);
router.post('/verify-otp',      verifyOtpRules,      validate, ctrl.verifyOTP);
router.post('/reset-password',  resetPasswordRules,  validate, ctrl.resetPassword);
router.post('/refresh-token',                                  ctrl.refreshToken);

// Protected routes
router.get('/me', protect, ctrl.getMe);

module.exports = router;
