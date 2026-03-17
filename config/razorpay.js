/**
 * AmatrixAI — Razorpay Configuration
 * Prices are in INR (integers). Multiply by 100 for paise when creating orders.
 */

const Razorpay = require('razorpay');

const razorpay = new Razorpay({
  key_id:     process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// ── Subscription Plans ─────────────────────────────────────────────────────
const PLANS = {
  rise: {
    id:          'rise',
    name:        'Amatrix Rise',
    price:       7999,      // INR
    period:      'monthly',
    features: [
      'Deploy up to 4 Concurrent Strategies',
      'Lot Size Multiplier: 1x',
      'Single Broker Connection',
      'WhatsApp: Core Alerts',
      'Email Support',
    ],
  },
  prime: {
    id:          'prime',
    name:        'Amatrix Prime',
    price:       15999,
    period:      'monthly',
    features: [
      'Deploy Up to 8 Concurrent Strategies',
      'Access to Index-Only Strategies',
      'Lot Size Multiplier: 1x',
      'Basic PnL Reports',
      'WhatsApp: Plus Alerts',
      'Priority Email Support',
    ],
  },
  elite: {
    id:          'elite',
    name:        'Amatrix Elite',
    price:       24999,
    period:      'monthly',
    features: [
      'Unlimited Concurrent Strategies',
      'Access to All Strategies',
      'Lot Size Multiplier: 2x',
      'Advanced PnL Reports',
      'WhatsApp: Pro Alerts',
      'Future Strategy Scheduling',
      'Dedicated Account Manager',
    ],
  },
};

module.exports = { razorpay, PLANS };
