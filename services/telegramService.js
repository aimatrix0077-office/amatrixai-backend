/**
 * AmatrixAI — Telegram Bot Notification Service
 *
 * Two separate bots:
 *  • Contact Bot  — receives support tickets from the Contact Us form
 *  • Enquiry Bot  — receives plan leads from the Buy Now / Query form
 *
 * Setup (do this once per bot):
 *  1. Open Telegram → search @BotFather → /newbot → follow prompts → copy token
 *  2. Add the bot to a group or channel, make it an admin
 *  3. Send a test message, then fetch:
 *     https://api.telegram.org/bot<TOKEN>/getUpdates
 *     Look for "chat" → "id" in the response — that is your CHAT_ID
 *  4. Paste tokens + chat IDs into .env (see .env.example)
 */

const axios = require('axios');

const TG_API = 'https://api.telegram.org';

// ── Parse comma-separated chat IDs from env var ───────────────────────────────
// Supports one or multiple recipients per bot, e.g.:
//   TELEGRAM_ENQUIRY_CHAT_ID=-1001234567890,-1009876543210
function parseChatIds(envValue) {
  if (!envValue) return [];
  return envValue.split(',').map(id => id.trim()).filter(Boolean);
}

// ── Low-level sender — broadcasts to ALL chat IDs for a given bot ─────────────
async function sendToAll(botToken, chatIdsEnv, text) {
  if (!botToken) {
    console.warn('⚠️  Telegram: missing bot token — skipping notification.');
    return;
  }

  const chatIds = parseChatIds(chatIdsEnv);
  if (chatIds.length === 0) {
    console.warn('⚠️  Telegram: no chat IDs configured — skipping notification.');
    return;
  }

  // Fire all sends in parallel — one failure won't block the others
  await Promise.allSettled(
    chatIds.map(chatId =>
      axios.post(`${TG_API}/bot${botToken}/sendMessage`, {
        chat_id:    chatId,
        text,
        parse_mode: 'HTML',
      })
    )
  );
}

// ── Contact Bot — Support Ticket ──────────────────────────────────────────────
/**
 * Called when a user submits the Contact Us form.
 * Sends to TELEGRAM_CONTACT_BOT_TOKEN / TELEGRAM_CONTACT_CHAT_ID
 */
async function sendContactAlert({ ticketId, firstName, lastName, email, phone, queryType, message }) {
  const text = [
    `📩 <b>New Support Ticket</b>`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `📧 <b>${email}</b>`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🎫 <b>Ticket ID:</b>  ${ticketId}`,
    `👤 <b>Name:</b>       ${firstName} ${lastName}`,
    `📱 <b>Phone:</b>      ${phone || '—'}`,
    `❓ <b>Query Type:</b> ${queryType}`,
    ``,
    `💬 <b>Message:</b>`,
    message,
    `━━━━━━━━━━━━━━━━━━━━`,
    `<i>Reply to: ${email}</i>`,
  ].join('\n');

  await sendToAll(
    process.env.TELEGRAM_CONTACT_BOT_TOKEN,
    process.env.TELEGRAM_CONTACT_CHAT_IDS,
    text
  );
}

// ── Enquiry Bot — Plan Lead ───────────────────────────────────────────────────
/**
 * Called when a user submits the Buy Now / Query form.
 * Sends to TELEGRAM_ENQUIRY_BOT_TOKEN / TELEGRAM_ENQUIRY_CHAT_ID
 */
async function sendEnquiryAlert({ enquiryId, firstName, lastName, email, phone, city, plan, experience, broker }) {
  const PLAN_LABELS = {
    rise:  'Amatrix Rise  — ₹7,999/mo',
    prime: 'Amatrix Prime — ₹15,999/mo',
    elite: 'Amatrix Elite — ₹24,999/mo',
  };

  const text = [
    `🔔 <b>New Plan Enquiry</b>`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `📧 <b>${email}</b>`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `🆔 <b>Enquiry ID:</b>   ${enquiryId}`,
    `👤 <b>Name:</b>         ${firstName} ${lastName}`,
    `📱 <b>Phone:</b>        ${phone}`,
    `🏙️ <b>City:</b>         ${city || '—'}`,
    `📊 <b>Plan:</b>         ${PLAN_LABELS[plan] || plan}`,
    `📈 <b>Experience:</b>   ${experience || '—'}`,
    `🏦 <b>Broker:</b>       ${broker || '—'}`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `<i>Call/WhatsApp: ${phone}</i>`,
  ].join('\n');

  await sendToAll(
    process.env.TELEGRAM_ENQUIRY_BOT_TOKEN,
    process.env.TELEGRAM_ENQUIRY_CHAT_IDS,
    text
  );
}

module.exports = { sendContactAlert, sendEnquiryAlert };
