/**
 * AmatrixAI — WhatsApp Business Cloud API Service
 * Meta Cloud API — sends template & freeform messages
 */

const axios = require('axios');

const WA_PHONE_ID = process.env.WHATSAPP_PHONE_ID;
const WA_TOKEN    = process.env.WHATSAPP_TOKEN;
const WA_URL      = `https://graph.facebook.com/v18.0/${WA_PHONE_ID}/messages`;

const headers = {
  Authorization: `Bearer ${WA_TOKEN}`,
  'Content-Type': 'application/json',
};

/**
 * Send a raw text message (for development / testing)
 */
async function sendTextMessage(phone, message) {
  if (!WA_PHONE_ID || !WA_TOKEN) {
    console.warn('⚠️  WhatsApp credentials not configured. Skipping WA message.');
    return null;
  }
  const e164 = formatPhone(phone);
  try {
    const res = await axios.post(WA_URL, {
      messaging_product: 'whatsapp',
      to:                e164,
      type:              'text',
      text:              { body: message },
    }, { headers });
    return res.data;
  } catch (err) {
    console.error('WhatsApp send error:', err.response?.data || err.message);
    return null;
  }
}

/**
 * Send OTP via WhatsApp
 */
async function sendOTPWhatsApp(phone, otp, firstName = 'User') {
  const message = `🔐 *AmatrixAI Verification*\n\nHi ${firstName},\n\nYour OTP is: *${otp}*\n\nValid for ${process.env.OTP_EXPIRY_MINUTES || 10} minutes. Do not share with anyone.\n\n_AmatrixAI — AI-Powered Algo Trading_`;
  return sendTextMessage(phone, message);
}

/**
 * Send payment success alert via WhatsApp
 */
async function sendPaymentSuccessWhatsApp(phone, firstName, plan, amount) {
  const message = `✅ *Payment Confirmed — AmatrixAI*\n\nHi ${firstName},\n\nYour subscription is now active!\n\n📦 Plan: *${plan}*\n💰 Amount: *₹${amount}*\n\nYou can now start deploying algos from your dashboard.\n\n_AmatrixAI — Trade Smart, Trade Free_`;
  return sendTextMessage(phone, message);
}

/**
 * Send trade execution alert
 */
async function sendTradeAlert(phone, firstName, { symbol, action, qty, price, pnl }) {
  const icon   = action === 'BUY' ? '🟢' : '🔴';
  const pnlTxt = pnl >= 0 ? `+₹${pnl}` : `-₹${Math.abs(pnl)}`;
  const message = `${icon} *Trade Executed — AmatrixAI*\n\nHi ${firstName},\n\n📊 *${symbol}*\n⚡ Action: ${action}\n🔢 Qty: ${qty}\n💹 Price: ₹${price}\n📈 P&L: *${pnlTxt}*\n\n_AmatrixAI Algo Trading Platform_`;
  return sendTextMessage(phone, message);
}

/**
 * Send daily PnL summary
 */
async function sendDailyPnLSummary(phone, firstName, { totalPnl, tradesCount, winRate }) {
  const icon    = totalPnl >= 0 ? '📈' : '📉';
  const pnlStr  = totalPnl >= 0 ? `+₹${totalPnl}` : `-₹${Math.abs(totalPnl)}`;
  const message = `${icon} *Daily P&L Summary — AmatrixAI*\n\nHi ${firstName},\n\n📅 Today's Performance:\n💰 Total P&L: *${pnlStr}*\n📊 Trades: ${tradesCount}\n🎯 Win Rate: ${winRate}%\n\n_AmatrixAI — Algo Trading Dashboard_`;
  return sendTextMessage(phone, message);
}

/**
 * Format phone to E.164 (+91XXXXXXXXXX)
 */
function formatPhone(phone) {
  const cleaned = String(phone).replace(/\D/g, '');
  if (cleaned.startsWith('91') && cleaned.length === 12) return `+${cleaned}`;
  if (cleaned.length === 10) return `+91${cleaned}`;
  return `+${cleaned}`;
}

module.exports = {
  sendTextMessage,
  sendOTPWhatsApp,
  sendPaymentSuccessWhatsApp,
  sendTradeAlert,
  sendDailyPnLSummary,
};
