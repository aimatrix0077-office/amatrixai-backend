/**
 * AmatrixAI — Email Service (Zoho Mail via Nodemailer)
 */

const nodemailer = require('nodemailer');

// ── Transporter ───────────────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST   || 'smtp.zoho.in',
  port:   parseInt(process.env.SMTP_PORT || '465'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const FROM = process.env.EMAIL_FROM || 'AmatrixAI <amatrixai@zohomail.in>';

// ── Shared Email Template Shell ────────────────────────────────────────────
function emailShell(title, content) {
  return `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${title}</title>
<style>
  body{margin:0;padding:0;background:#0a0f1e;font-family:'Inter',Arial,sans-serif;}
  .wrap{max-width:560px;margin:40px auto;background:#050A18;border:1px solid rgba(0,212,255,0.15);border-radius:16px;overflow:hidden;}
  .header{background:linear-gradient(135deg,#050A18,#0a1428);padding:32px 40px;border-bottom:1px solid rgba(0,212,255,0.1);text-align:center;}
  .logo{font-family:monospace;font-size:22px;font-weight:900;letter-spacing:2px;color:#00D4FF;}
  .body{padding:36px 40px;}
  h2{color:#fff;font-size:22px;margin:0 0 16px;}
  p{color:rgba(255,255,255,0.6);font-size:15px;line-height:1.7;margin:0 0 16px;}
  .otp-box{background:rgba(0,212,255,0.06);border:2px solid rgba(0,212,255,0.3);border-radius:12px;padding:20px;text-align:center;margin:24px 0;letter-spacing:12px;font-size:36px;font-weight:900;color:#00D4FF;}
  .btn{display:inline-block;background:linear-gradient(135deg,#00D4FF,#0080FF);color:#000;font-weight:800;font-size:15px;padding:14px 32px;border-radius:10px;text-decoration:none;}
  .footer{background:rgba(0,0,0,0.4);padding:24px 40px;text-align:center;font-size:12px;color:rgba(255,255,255,0.25);border-top:1px solid rgba(0,212,255,0.06);}
</style></head>
<body>
<div class="wrap">
  <div class="header">
    <div class="logo">AMATRIX<span style="color:#B0C8E8;">AI</span></div>
    <p style="color:rgba(255,255,255,0.4);font-size:12px;margin:6px 0 0;letter-spacing:1px;">AI-Powered Algo Trading</p>
  </div>
  <div class="body">${content}</div>
  <div class="footer">
    AmatrixAI &middot; <a href="mailto:amatrixai@zohomail.in" style="color:#00D4FF;text-decoration:none;">amatrixai@zohomail.in</a> &middot; +91-9713288111<br>
    <small>This is an automated message. Please do not reply directly to this email.</small>
  </div>
</div>
</body></html>`;
}

// ── Send OTP Email ─────────────────────────────────────────────────────────
async function sendOTPEmail(email, otp, firstName = 'User') {
  const content = `
    <h2>Your OTP Code</h2>
    <p>Hi ${firstName}, use the following OTP to verify your identity:</p>
    <div class="otp-box">${otp}</div>
    <p style="font-size:13px;color:rgba(255,255,255,0.35);">This OTP is valid for <strong style="color:rgba(255,255,255,0.6);">${process.env.OTP_EXPIRY_MINUTES || 10} minutes</strong>. Do not share it with anyone.</p>
  `;
  await transporter.sendMail({
    from:    FROM,
    to:      email,
    subject: `${otp} — Your AmatrixAI Verification Code`,
    html:    emailShell('AmatrixAI OTP', content),
  });
}

// ── Welcome Email ──────────────────────────────────────────────────────────
async function sendWelcomeEmail(email, firstName) {
  const content = `
    <h2>Welcome to AmatrixAI, ${firstName}! 🎉</h2>
    <p>Your account has been created successfully. You're now part of a community of smart algo traders.</p>
    <p>To get started, log in and explore our pre-built trading strategies.</p>
    <p style="text-align:center;margin:28px 0;"><a href="${process.env.FRONTEND_URL || 'https://amatrixai.com'}/login.html" class="btn">Go to Dashboard →</a></p>
    <p style="font-size:13px;color:rgba(255,255,255,0.3);">If you have any questions, reply to this email or contact us at <a href="mailto:amatrixai@zohomail.in" style="color:#00D4FF;">amatrixai@zohomail.in</a></p>
  `;
  await transporter.sendMail({
    from:    FROM,
    to:      email,
    subject: `Welcome to AmatrixAI — Let's start trading smarter!`,
    html:    emailShell('Welcome to AmatrixAI', content),
  });
}

// ── Payment Confirmation Email ─────────────────────────────────────────────
async function sendPaymentConfirmationEmail(email, firstName, plan, amount, paymentId) {
  const content = `
    <h2>Payment Confirmed ✅</h2>
    <p>Hi ${firstName}, your payment of <strong style="color:#00D4FF;">₹${amount}</strong> for <strong style="color:#fff;">${plan}</strong> has been received.</p>
    <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Plan</td>
        <td style="padding:10px 0;color:#fff;text-align:right;">${plan}</td>
      </tr>
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Amount Paid</td>
        <td style="padding:10px 0;color:#00D4FF;text-align:right;font-weight:700;">₹${amount}</td>
      </tr>
      <tr>
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Payment ID</td>
        <td style="padding:10px 0;color:rgba(255,255,255,0.6);text-align:right;font-size:12px;">${paymentId}</td>
      </tr>
    </table>
    <p style="text-align:center;margin:28px 0;"><a href="${process.env.FRONTEND_URL || 'https://amatrixai.com'}/login.html" class="btn">Access Your Dashboard →</a></p>
  `;
  await transporter.sendMail({
    from:    FROM,
    to:      email,
    subject: `Payment Confirmed — AmatrixAI ${plan}`,
    html:    emailShell('Payment Confirmed', content),
  });
}

// ── Password Changed Email ─────────────────────────────────────────────────
async function sendPasswordChangedEmail(email, firstName) {
  const content = `
    <h2>Password Updated 🔒</h2>
    <p>Hi ${firstName}, your AmatrixAI account password was recently changed.</p>
    <p>If you made this change, no further action is needed.</p>
    <p style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:10px;padding:14px;color:rgba(239,68,68,0.85);font-size:14px;">⚠️ If you did NOT request this change, contact us immediately at <a href="mailto:amatrixai@zohomail.in" style="color:#00D4FF;">amatrixai@zohomail.in</a> or call +91-9713288111.</p>
  `;
  await transporter.sendMail({
    from:    FROM,
    to:      email,
    subject: `AmatrixAI — Your Password Was Changed`,
    html:    emailShell('Password Changed', content),
  });
}

// ── Contact Form Acknowledgement ───────────────────────────────────────────
async function sendContactAcknowledgement(email, firstName, ticketId) {
  const content = `
    <h2>We received your message!</h2>
    <p>Hi ${firstName}, thank you for reaching out. Our team will get back to you within 24–48 hours.</p>
    <p style="background:rgba(0,212,255,0.05);border:1px solid rgba(0,212,255,0.15);border-radius:10px;padding:14px;font-size:14px;color:rgba(255,255,255,0.6);">Your ticket ID is: <strong style="color:#00D4FF;">${ticketId}</strong></p>
    <p>For urgent support, contact us at <a href="mailto:amatrixai@zohomail.in" style="color:#00D4FF;">amatrixai@zohomail.in</a> or call <strong>+91-9713288111</strong>.</p>
  `;
  await transporter.sendMail({
    from:    FROM,
    to:      email,
    subject: `AmatrixAI Support — Ticket #${ticketId}`,
    html:    emailShell('Support Request Received', content),
  });
}

// ── Enquiry Confirmation Email (to user) ───────────────────────────────────
async function sendEnquiryConfirmation(email, firstName, plan, enquiryId) {
  const planNames = { rise: 'Amatrix Rise', prime: 'Amatrix Prime', elite: 'Amatrix Elite' };
  const planName  = planNames[plan] || plan;
  const content = `
    <h2>Thank you for your interest, ${firstName}! 🎉</h2>
    <p>We've received your enquiry for the <strong style="color:#00D4FF;">${planName}</strong> plan. Our team will reach out to you within <strong style="color:#fff;">24 hours</strong> to help you get started.</p>
    <p style="background:rgba(0,212,255,0.05);border:1px solid rgba(0,212,255,0.15);border-radius:10px;padding:14px;font-size:14px;color:rgba(255,255,255,0.6);">
      Enquiry ID: <strong style="color:#00D4FF;">${enquiryId}</strong>
    </p>
    <p>While you wait, feel free to reach out to us directly:</p>
    <p>📱 WhatsApp: <a href="https://wa.me/919713288111" style="color:#00D4FF;">+91-9713288111</a><br>
       ✉️ Email: <a href="mailto:amatrixai@zohomail.in" style="color:#00D4FF;">amatrixai@zohomail.in</a></p>
  `;
  await transporter.sendMail({
    from:    FROM,
    to:      email,
    subject: `AmatrixAI — We received your enquiry (#${enquiryId})`,
    html:    emailShell('Enquiry Received', content),
  });
}

// ── Enquiry Admin Notification (to team) ──────────────────────────────────
async function sendEnquiryAdminAlert(enquiry) {
  const { enquiryId, firstName, lastName, email, phone, city, plan, experience, broker } = enquiry;
  const planNames = { rise: 'Amatrix Rise (₹7,999)', prime: 'Amatrix Prime (₹15,999)', elite: 'Amatrix Elite (₹24,999)' };
  const content = `
    <h2>🔔 New Plan Enquiry</h2>
    <p>A new lead has submitted an enquiry. Details below:</p>
    <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);width:40%;">Enquiry ID</td>
        <td style="padding:10px 0;color:#00D4FF;font-weight:700;">${enquiryId}</td>
      </tr>
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Name</td>
        <td style="padding:10px 0;color:#fff;">${firstName} ${lastName}</td>
      </tr>
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Email</td>
        <td style="padding:10px 0;"><a href="mailto:${email}" style="color:#00D4FF;">${email}</a></td>
      </tr>
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Phone</td>
        <td style="padding:10px 0;color:#fff;">${phone}</td>
      </tr>
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">City</td>
        <td style="padding:10px 0;color:#fff;">${city || '—'}</td>
      </tr>
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Plan Interested In</td>
        <td style="padding:10px 0;color:#00D4FF;font-weight:700;">${planNames[plan] || plan}</td>
      </tr>
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Trading Experience</td>
        <td style="padding:10px 0;color:#fff;">${experience || '—'}</td>
      </tr>
      <tr>
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Preferred Broker</td>
        <td style="padding:10px 0;color:#fff;">${broker || '—'}</td>
      </tr>
    </table>
    <p style="text-align:center;margin:28px 0;">
      <a href="mailto:${email}?subject=Re: AmatrixAI ${planNames[plan] || plan} Enquiry&body=Hi ${firstName}," class="btn">Reply to Lead →</a>
    </p>
  `;
  await transporter.sendMail({
    from:    FROM,
    to:      process.env.ADMIN_EMAIL || process.env.SMTP_USER || 'amatrixai@zohomail.in',
    subject: `🔔 New Enquiry — ${firstName} ${lastName} | ${planNames[plan] || plan}`,
    html:    emailShell('New Lead Enquiry', content),
  });
}

// ── Contact Admin Alert (full ticket details to team inbox) ──────────────────
async function sendContactAdminAlert({ ticketId, firstName, lastName, email, phone, queryType, message }) {
  const content = `
    <h2>📩 New Support Ticket</h2>
    <table style="width:100%;border-collapse:collapse;margin:20px 0;font-size:14px;">
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);width:35%;">Ticket ID</td>
        <td style="padding:10px 0;color:#00D4FF;font-weight:700;">${ticketId}</td>
      </tr>
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Name</td>
        <td style="padding:10px 0;color:#fff;">${firstName} ${lastName}</td>
      </tr>
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Email</td>
        <td style="padding:10px 0;"><a href="mailto:${email}" style="color:#00D4FF;">${email}</a></td>
      </tr>
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Phone</td>
        <td style="padding:10px 0;color:#fff;">${phone || '—'}</td>
      </tr>
      <tr style="border-bottom:1px solid rgba(0,212,255,0.1);">
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);">Query Type</td>
        <td style="padding:10px 0;color:#fff;">${queryType}</td>
      </tr>
      <tr>
        <td style="padding:10px 0;color:rgba(255,255,255,0.4);vertical-align:top;">Message</td>
        <td style="padding:10px 0;color:rgba(255,255,255,0.8);">${message}</td>
      </tr>
    </table>
    <p style="text-align:center;margin:28px 0;">
      <a href="mailto:${email}?subject=Re: AmatrixAI Support Ticket ${ticketId}" class="btn">Reply to User →</a>
    </p>
  `;
  await transporter.sendMail({
    from:    FROM,
    to:      process.env.ADMIN_EMAIL || process.env.SMTP_USER || 'amatrixai@zohomail.in',
    subject: `📩 Support Ticket ${ticketId} — ${firstName} ${lastName}`,
    html:    emailShell('New Support Ticket', content),
  });
}

module.exports = {
  sendOTPEmail,
  sendWelcomeEmail,
  sendPaymentConfirmationEmail,
  sendPasswordChangedEmail,
  sendContactAcknowledgement,
  sendContactAdminAlert,
  sendEnquiryConfirmation,
  sendEnquiryAdminAlert,
};
