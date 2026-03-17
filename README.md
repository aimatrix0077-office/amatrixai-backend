# AmatrixAI — Backend API  v2.0

Node.js + Express + **Supabase (PostgreSQL)** + Razorpay

## Quick Start

```bash
cd backend
npm install
cp .env.example .env
# Fill in your credentials in .env
npm run dev
```

## Setup Guide

### 1. Supabase
1. Create a free project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor → New Query**, paste the contents of `supabase/schema.sql` and click **Run**
3. Go to **Project Settings → API** and copy:
   - **Project URL** → `SUPABASE_URL`
   - **service_role** key (under "Project API keys") → `SUPABASE_SERVICE_ROLE_KEY`
   - ⚠️ Never use the `anon` key on the server — always use `service_role`

### 2. Zoho Mail (SMTP)
1. Login to Zoho Mail → **Settings → Security → App Passwords → Generate**
2. Paste the app password into `.env` as `SMTP_PASS`

### 3. Razorpay (when payment gateway is ready)
1. Create account at [razorpay.com](https://razorpay.com)
2. **Dashboard → Settings → API Keys → Generate Key**
3. Set up Webhook URL: `https://yourdomain.com/api/payments/webhook`

### 4. WhatsApp Business API
1. Go to [Meta for Developers](https://developers.facebook.com)
2. Create an App → Add WhatsApp product
3. Get Phone Number ID and Access Token → paste into `.env`

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Create account |
| POST | `/api/auth/login` | ❌ | Login |
| POST | `/api/auth/send-otp` | ❌ | Send OTP to email + WhatsApp |
| POST | `/api/auth/verify-otp` | ❌ | Verify OTP → get resetToken |
| POST | `/api/auth/reset-password` | ❌ | Reset password with resetToken |
| POST | `/api/auth/refresh-token` | ❌ | Refresh JWT access token |
| GET  | `/api/auth/me` | ✅ | Get current user |
| GET  | `/api/users/profile` | ✅ | Get user profile |
| PUT  | `/api/users/profile` | ✅ | Update profile |
| PUT  | `/api/users/change-password` | ✅ | Change password |
| GET  | `/api/users/subscription-status` | ✅ | Get subscription status |
| GET  | `/api/subscriptions/plans` | ❌ | Get all plans |
| GET  | `/api/subscriptions/active` | ✅ | Get active subscription |
| GET  | `/api/subscriptions/history` | ✅ | Subscription history |
| POST | `/api/payments/create-order` | ✅ | Create Razorpay order |
| POST | `/api/payments/verify` | ✅ | Verify payment + activate sub |
| POST | `/api/payments/webhook` | ❌ | Razorpay webhook handler |
| GET  | `/api/payments/history` | ✅ | Payment history |
| POST | `/api/contact` | ❌ | Submit contact/support ticket |
| POST | `/api/enquiries` | ❌ | Submit plan enquiry (lead capture) |
| GET  | `/api/health` | ❌ | Health check |

---

## Database Tables (Supabase / PostgreSQL)

| Table | Purpose |
|-------|---------|
| `users` | User accounts, hashed passwords |
| `subscriptions` | Subscription records |
| `payments` | Razorpay payment history |
| `otps` | Hashed OTPs with expiry (replaces Firebase Realtime DB) |
| `password_resets` | Hashed reset tokens with expiry |
| `contacts` | Support tickets |
| `enquiries` | Pre-payment lead capture |

---

## Current User Flow (No Payment Gateway Yet)

```
index.html  →  Buy Now  →  query.html?plan=rise|prime|elite
  →  POST /api/enquiries  →  Success screen (team contacts within 24h)
```

When Razorpay is ready:
```
query.html  →  POST /api/payments/create-order  →  Razorpay checkout
  →  POST /api/payments/verify  →  subscription activated  →  dashboard.html
```

---

## Deployment

### Vercel (recommended — serverless)
Add a `vercel.json` at the root of the `backend/` folder:
```json
{
  "version": 2,
  "builds": [{ "src": "server.js", "use": "@vercel/node" }],
  "routes": [{ "src": "/(.*)", "dest": "server.js" }]
}
```
Then push to GitHub, connect to Vercel, add all `.env` variables, deploy.
After deploying: update `API_BASE` in `query.html` to your Vercel URL.

### Railway
Push `backend/` to GitHub → connect to Railway → add `.env` variables → deploy.

### VPS (Ubuntu + PM2)
```bash
npm install -g pm2
pm2 start server.js --name amatrixai-api
pm2 save && pm2 startup
```
