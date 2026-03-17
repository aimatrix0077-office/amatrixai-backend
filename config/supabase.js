/**
 * AmatrixAI — Supabase Client Configuration
 * Uses the service-role key (bypasses RLS) for server-side operations only.
 * NEVER expose SUPABASE_SERVICE_ROLE_KEY to the browser.
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL      = process.env.SUPABASE_URL;
const SERVICE_ROLE_KEY  = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  throw new Error(
    '❌  Missing Supabase credentials. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env'
  );
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false },   // server-side — never persist sessions
  db:   { schema: 'public' },
});

console.log('✅  Supabase client initialised');

// ── Table name constants ──────────────────────────────────────────────────────
const TABLES = {
  USERS:           'users',
  SUBSCRIPTIONS:   'subscriptions',
  PAYMENTS:        'payments',
  OTPS:            'otps',
  PASSWORD_RESETS: 'password_resets',
  CONTACTS:        'contacts',
  ENQUIRIES:       'enquiries',
};

module.exports = { supabase, TABLES };
