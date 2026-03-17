/**
 * AmatrixAI — Payment Controller (Razorpay)
 * Flow: createOrder → frontend pays → verifyPayment → activate subscription
 */

const crypto         = require('crypto');
const { supabase, TABLES }  = require('../config/supabase');
const { razorpay, PLANS }   = require('../config/razorpay');
const { getSubscriptionEndDate } = require('../utils/helpers');
const emailService    = require('../services/emailService');
const whatsappService = require('../services/whatsappService');

// ─────────────────────────────────────────────────────────────────────────────
// CREATE RAZORPAY ORDER
// ─────────────────────────────────────────────────────────────────────────────
exports.createOrder = async (req, res) => {
  try {
    const { planId } = req.body;
    const plan = PLANS[planId];

    if (!plan) {
      return res.status(400).json({ success: false, message: 'Invalid plan.' });
    }

    const options = {
      amount:   plan.price * 100,                              // paise
      currency: 'INR',
      receipt:  `rcpt_${req.user.uid.slice(0, 8)}_${Date.now()}`,
      notes: { userId: req.user.uid, planId, planName: plan.name },
    };

    const order = await razorpay.orders.create(options);

    // Log pending payment record
    const { error } = await supabase.from(TABLES.PAYMENTS).insert({
      user_id:   req.user.uid,
      email:     req.user.email,
      plan_id:   planId,
      plan_name: plan.name,
      amount:    plan.price,
      order_id:  order.id,
      status:    'pending',
    });

    if (error) console.warn('Payment log insert failed:', error.message);

    return res.status(200).json({
      success: true,
      message: 'Order created.',
      data: {
        orderId:  order.id,
        amount:   order.amount,
        currency: order.currency,
        keyId:    process.env.RAZORPAY_KEY_ID,
        plan:     { id: plan.id, name: plan.name, features: plan.features },
      },
    });
  } catch (err) {
    console.error('createOrder error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create payment order.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// VERIFY PAYMENT & ACTIVATE SUBSCRIPTION
// ─────────────────────────────────────────────────────────────────────────────
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId } = req.body;

    // 1. Verify signature
    const body     = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expected !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' });
    }

    // 2. Confirm planId matches what was logged for this order
    const { data: paymentLog } = await supabase
      .from(TABLES.PAYMENTS)
      .select('plan_id, amount')
      .eq('order_id', razorpay_order_id)
      .maybeSingle();

    if (!paymentLog) {
      return res.status(400).json({ success: false, message: 'Order record not found.' });
    }

    // Prevent plan ID tampering — use the server-side logged planId, not the one from the request
    const verifiedPlanId = paymentLog.plan_id;
    const plan = PLANS[verifiedPlanId];

    if (!plan) {
      return res.status(400).json({ success: false, message: 'Invalid plan on record.' });
    }

    const now = new Date().toISOString();

    // 3. Update payment record to completed
    await supabase.from(TABLES.PAYMENTS)
      .update({ payment_id: razorpay_payment_id, status: 'completed', paid_at: now })
      .eq('order_id', razorpay_order_id);

    // 4. Create subscription
    const endDate = getSubscriptionEndDate(1).toISOString();
    const subData = {
      user_id:    req.user.uid,
      email:      req.user.email,
      plan_id:    verifiedPlanId,
      plan_name:  plan.name,
      status:     'active',
      amount:     plan.price,
      payment_id: razorpay_payment_id,
      order_id:   razorpay_order_id,
      start_date: now,
      end_date:   endDate,
      updated_at: now,
    };

    await supabase.from(TABLES.SUBSCRIPTIONS).insert(subData);

    // 5. Update user record
    await supabase.from(TABLES.USERS)
      .update({ subscription: verifiedPlanId, subscription_active: true, updated_at: now })
      .eq('id', req.user.uid);

    // 6. Fetch user for notifications
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('email, first_name, phone')
      .eq('id', req.user.uid)
      .maybeSingle();

    if (user) {
      emailService.sendPaymentConfirmationEmail(
        user.email, user.first_name, plan.name, plan.price, razorpay_payment_id
      ).catch(e => console.warn('Payment email failed:', e.message));

      whatsappService.sendPaymentSuccessWhatsApp(
        user.phone, user.first_name, plan.name, plan.price
      ).catch(e => console.warn('Payment WA failed:', e.message));
    }

    return res.status(200).json({
      success: true,
      message: `Payment successful! ${plan.name} subscription is now active.`,
      data: { subscription: subData },
    });
  } catch (err) {
    console.error('verifyPayment error:', err);
    return res.status(500).json({ success: false, message: 'Payment verification failed.' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// RAZORPAY WEBHOOK
// ─────────────────────────────────────────────────────────────────────────────
exports.webhook = async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const secret    = process.env.RAZORPAY_WEBHOOK_SECRET;

    // req.body is a raw Buffer from express.raw() — compute HMAC on the raw UTF-8 string
    const rawBody  = req.body.toString('utf8');
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

    if (expected !== signature) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
    }

    const payload = JSON.parse(rawBody);
    const event   = payload.event;
    console.log(`📦 Razorpay Webhook: ${event}`);

    if (event === 'payment.failed') {
      const payment = payload.payload.payment.entity;
      await supabase.from(TABLES.PAYMENTS)
        .update({ status: 'failed' })
        .eq('order_id', payment.order_id);
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Webhook error:', err);
    return res.status(500).json({ success: false });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET PAYMENT HISTORY
// ─────────────────────────────────────────────────────────────────────────────
exports.getPaymentHistory = async (req, res) => {
  try {
    const { data: payments, error } = await supabase
      .from(TABLES.PAYMENTS)
      .select('*')
      .eq('user_id', req.user.uid)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw new Error(error.message);

    return res.status(200).json({ success: true, data: { payments: payments || [] } });
  } catch (err) {
    console.error('getPaymentHistory error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch payment history.' });
  }
};
