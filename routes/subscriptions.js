/**
 * AmatrixAI — Subscription Routes
 */

const express  = require('express');
const router   = express.Router();
const { protect }          = require('../middleware/auth');
const { supabase, TABLES } = require('../config/supabase');
const { PLANS }            = require('../config/razorpay');

// GET /api/subscriptions/plans — public
router.get('/plans', (req, res) => {
  return res.status(200).json({ success: true, data: { plans: Object.values(PLANS) } });
});

// GET /api/subscriptions/active — protected
router.get('/active', protect, async (req, res) => {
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

    const isActive = new Date() < new Date(sub.end_date);

    if (!isActive) {
      await supabase.from(TABLES.SUBSCRIPTIONS).update({ status: 'expired' }).eq('id', sub.id);
      return res.status(200).json({ success: true, data: { subscription: null, isActive: false } });
    }

    return res.status(200).json({ success: true, data: { subscription: sub, isActive: true } });
  } catch (err) {
    console.error('active sub error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch subscription.' });
  }
});

// GET /api/subscriptions/history — protected
router.get('/history', protect, async (req, res) => {
  try {
    const { data: subs, error } = await supabase
      .from(TABLES.SUBSCRIPTIONS)
      .select('*')
      .eq('user_id', req.user.uid)
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) throw new Error(error.message);

    return res.status(200).json({ success: true, data: { subscriptions: subs || [] } });
  } catch (err) {
    console.error('subscription history error:', err);
    return res.status(500).json({ success: false, message: 'Failed to fetch subscription history.' });
  }
});

module.exports = router;
