/**
 * AmatrixAI — Auth Middleware
 * protect · adminOnly · optionalAuth
 */

const { verifyAccessToken } = require('../utils/jwt');
const { supabase, TABLES }  = require('../config/supabase');

// ── Protect route — requires valid JWT ───────────────────────────────────────
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    const token  = authHeader.split(' ')[1];
    const result = verifyAccessToken(token);

    if (!result.valid) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
    }

    // Verify user still exists and is not blocked
    const { data: user } = await supabase
      .from(TABLES.USERS)
      .select('id, role, is_blocked')
      .eq('id', result.decoded.uid)
      .maybeSingle();

    if (!user) {
      return res.status(401).json({ success: false, message: 'User account not found.' });
    }

    if (user.is_blocked) {
      return res.status(403).json({ success: false, message: 'Account has been suspended.' });
    }

    req.user = result.decoded;
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return res.status(500).json({ success: false, message: 'Authentication error.' });
  }
}

// ── Admin-only route guard ────────────────────────────────────────────────────
function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Admin access required.' });
  }
  next();
}

// ── Optional auth — attach user if token present, don't block if absent ──────
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token  = authHeader.split(' ')[1];
      const result = verifyAccessToken(token);
      if (result.valid) req.user = result.decoded;
    }
  } catch {}
  next();
}

module.exports = { protect, adminOnly, optionalAuth };
