/**
 * AmatrixAI — Payment Routes
 * POST /api/payments/*
 */

const express  = require('express');
const router   = express.Router();
const ctrl     = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');
const { validate, createPaymentRules } = require('../middleware/validate');

// Webhook (raw body needed — no auth)
router.post('/webhook', express.raw({ type: 'application/json' }), ctrl.webhook);

// Protected routes
router.use(protect);
router.post('/create-order',  createPaymentRules, validate, ctrl.createOrder);
router.post('/verify',                                       ctrl.verifyPayment);
router.get('/history',                                       ctrl.getPaymentHistory);

module.exports = router;
