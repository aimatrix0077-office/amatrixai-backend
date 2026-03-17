-- ─────────────────────────────────────────────────────────────────────────────
-- AmatrixAI — Supabase PostgreSQL Schema
-- Run this in: Supabase Dashboard → SQL Editor → New Query → Run
-- ─────────────────────────────────────────────────────────────────────────────

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── USERS ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id                  UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  email               TEXT        UNIQUE NOT NULL,
  password_hash       TEXT        NOT NULL,
  first_name          TEXT        NOT NULL,
  last_name           TEXT        NOT NULL,
  phone               TEXT,
  experience          TEXT        CHECK (experience IN ('beginner', 'intermediate', 'advanced')),
  broker              TEXT,
  role                TEXT        NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  is_verified         BOOLEAN     NOT NULL DEFAULT false,
  is_blocked          BOOLEAN     NOT NULL DEFAULT false,
  subscription        TEXT,                           -- active plan id (rise/prime/elite)
  subscription_active BOOLEAN     NOT NULL DEFAULT false,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_login_at       TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ─── SUBSCRIPTIONS ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscriptions (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email      TEXT        NOT NULL,
  plan_id    TEXT        NOT NULL CHECK (plan_id IN ('rise', 'prime', 'elite')),
  plan_name  TEXT        NOT NULL,
  status     TEXT        NOT NULL DEFAULT 'active'
               CHECK (status IN ('active', 'expired', 'cancelled')),
  amount     INTEGER     NOT NULL,                    -- INR, not paise
  payment_id TEXT,
  order_id   TEXT,
  start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  end_date   TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status  ON subscriptions(status);

-- ─── PAYMENTS ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  email      TEXT        NOT NULL,
  plan_id    TEXT        NOT NULL,
  plan_name  TEXT        NOT NULL,
  amount     INTEGER     NOT NULL,                    -- INR, not paise
  order_id   TEXT        UNIQUE,                      -- Razorpay order ID
  payment_id TEXT,                                    -- Razorpay payment ID
  status     TEXT        NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending', 'completed', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at    TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_payments_user_id  ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON payments(order_id);

-- ─── OTPS ────────────────────────────────────────────────────────────────────
-- Replaces Firebase Realtime DB OTP storage.
-- otp_hash = HMAC-SHA256(otp, OTP_HASH_SECRET) — never stored in plaintext.
CREATE TABLE IF NOT EXISTS otps (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  email      TEXT        NOT NULL,
  otp_hash   TEXT        NOT NULL,
  purpose    TEXT        NOT NULL DEFAULT 'password_reset',
  attempts   INTEGER     NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  used       BOOLEAN     NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_otps_email ON otps(email);

-- ─── PASSWORD RESETS ─────────────────────────────────────────────────────────
-- Replaces Firebase Realtime DB password reset token storage.
-- token_hash = SHA-256(resetToken) — never stored in plaintext.
CREATE TABLE IF NOT EXISTS password_resets (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  email      TEXT        NOT NULL,
  token_hash TEXT        NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used       BOOLEAN     NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_password_resets_email ON password_resets(email);

-- ─── CONTACTS ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS contacts (
  id         UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  ticket_id  TEXT        UNIQUE NOT NULL,
  first_name TEXT        NOT NULL,
  last_name  TEXT        NOT NULL,
  email      TEXT        NOT NULL,
  phone      TEXT,
  query_type TEXT        NOT NULL,
  message    TEXT        NOT NULL,
  status     TEXT        NOT NULL DEFAULT 'open'
               CHECK (status IN ('open', 'resolved', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── ENQUIRIES ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS enquiries (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  enquiry_id  TEXT        UNIQUE NOT NULL,
  first_name  TEXT        NOT NULL,
  last_name   TEXT        NOT NULL,
  email       TEXT        NOT NULL,
  phone       TEXT        NOT NULL,
  city        TEXT,
  plan        TEXT        NOT NULL CHECK (plan IN ('rise', 'prime', 'elite')),
  experience  TEXT,
  broker      TEXT,
  status      TEXT        NOT NULL DEFAULT 'new'
               CHECK (status IN ('new', 'contacted', 'converted', 'closed')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_email ON enquiries(email);
CREATE INDEX IF NOT EXISTS idx_enquiries_plan  ON enquiries(plan);

-- ─────────────────────────────────────────────────────────────────────────────
-- Row Level Security (RLS)
-- The backend uses the service-role key which bypasses RLS.
-- Enable RLS on tables to protect against accidental anon-key access.
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE users            ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions    ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments         ENABLE ROW LEVEL SECURITY;
ALTER TABLE otps             ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_resets  ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts         ENABLE ROW LEVEL SECURITY;
ALTER TABLE enquiries        ENABLE ROW LEVEL SECURITY;

-- No public policies — only the service-role key (backend) can access these tables.
