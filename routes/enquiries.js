/**
 * AmatrixAI — Enquiries Route
 * POST /api/enquiries  — lead capture (no auth required)
 */

const express   = require('express');
const router    = express.Router();
const rateLimit = require('express-rate-limit');
const { body }  = require('express-validator');
const { supabase, TABLES }  = require('../config/supabase');
const emailService           = require('../services/emailService');
const telegramService        = require('../services/telegramService');
const { validate }           = require('../middleware/validate');

const enquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,  // 1 hour
  max:      5,
  message:  { success: false, message: 'Too many enquiries from this IP. Please try again later.' },
});

const enquiryRules = [
  body('firstName').trim().isLength({ min: 2, max: 50 }).withMessage('First name required (2–50 chars)'),
  body('lastName').trim().isLength({ min: 2, max: 50 }).withMessage('Last name required (2–50 chars)'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('phone').matches(/^[6-9]\d{9}$/).withMessage('Valid 10-digit Indian mobile number required'),
  body('plan').isIn(['rise', 'prime', 'elite']).withMessage('Valid plan required'),
  body('experience').notEmpty().withMessage('Trading experience required'),
];

router.post('/', enquiryLimiter, enquiryRules, validate, async (req, res) => {
  try {
    const { firstName, lastName, email, phone, city, plan, experience, broker } = req.body;
    const enquiryId   = `ENQ-${Date.now().toString(36).toUpperCase()}`;
    const enquiryData = { enquiryId, firstName, lastName, email, phone, city, plan, experience, broker };

    // 1. Save to Supabase
    const { error } = await supabase.from(TABLES.ENQUIRIES).insert({
      enquiry_id: enquiryId,
      first_name: firstName,
      last_name:  lastName,
      email,
      phone,
      city:       city || null,
      plan,
      experience,
      broker:     broker || null,
      status:     'new',
    });

    if (error) throw new Error(error.message);

    // 2. Telegram alert to Enquiry Bot (non-blocking)
    telegramService.sendEnquiryAlert(enquiryData)
      .catch(e => console.warn('⚠️  Telegram enquiry alert failed:', e.message));

    // 3. Email confirmation to user (non-blocking)
    emailService.sendEnquiryConfirmation(email, firstName, plan, enquiryId)
      .catch(e => console.warn('⚠️  Enquiry confirmation email failed:', e.message));

    // 4. Email lead alert to admin (non-blocking)
    emailService.sendEnquiryAdminAlert(enquiryData)
      .catch(e => console.warn('⚠️  Enquiry admin email failed:', e.message));

    return res.status(201).json({
      success: true,
      message: 'Enquiry submitted successfully. Our team will contact you within 24 hours.',
      data: { enquiryId },
    });
  } catch (err) {
    console.error('Enquiry error:', err);
    return res.status(500).json({ success: false, message: 'Failed to submit enquiry. Please try again.' });
  }
});

module.exports = router;
