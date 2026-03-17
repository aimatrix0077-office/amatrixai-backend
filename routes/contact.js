/**
 * AmatrixAI — Contact/Support Route
 * POST /api/contact
 */

const express    = require('express');
const router     = express.Router();
const rateLimit  = require('express-rate-limit');
const { supabase, TABLES }  = require('../config/supabase');
const emailService           = require('../services/emailService');
const telegramService        = require('../services/telegramService');
const { validate, contactRules } = require('../middleware/validate');

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,  // 1 hour
  max:      5,
  message:  { success: false, message: 'Too many contact requests. Please try again later.' },
});

router.post('/', contactLimiter, contactRules, validate, async (req, res) => {
  try {
    const { firstName, lastName, email, phone, queryType, message } = req.body;
    const ticketId   = `AMX-${Date.now().toString(36).toUpperCase()}`;
    const ticketData = { ticketId, firstName, lastName, email, phone: phone || null, queryType, message };

    // 1. Save to Supabase
    const { error } = await supabase.from(TABLES.CONTACTS).insert({
      ticket_id:  ticketId,
      first_name: firstName,
      last_name:  lastName,
      email,
      phone:      phone || null,
      query_type: queryType,
      message,
      status:     'open',
    });

    if (error) throw new Error(error.message);

    // 2. Telegram alert to Contact Bot (non-blocking)
    telegramService.sendContactAlert(ticketData)
      .catch(e => console.warn('⚠️  Telegram contact alert failed:', e.message));

    // 3. Email acknowledgement to user (non-blocking)
    emailService.sendContactAcknowledgement(email, firstName, ticketId)
      .catch(e => console.warn('⚠️  Contact ack email failed:', e.message));

    // 4. Email full details alert to admin (non-blocking)
    emailService.sendContactAdminAlert(ticketData)
      .catch(e => console.warn('⚠️  Contact admin email failed:', e.message));

    return res.status(200).json({
      success: true,
      message: 'Your message has been received! We will get back to you within 24–48 hours.',
      data: { ticketId },
    });
  } catch (err) {
    console.error('Contact form error:', err);
    return res.status(500).json({ success: false, message: 'Failed to submit. Please try again.' });
  }
});

module.exports = router;
