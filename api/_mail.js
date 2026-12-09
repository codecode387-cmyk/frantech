// Shared email sender (the leading underscore tells Vercel this is NOT a public endpoint).
// Pick ONE provider by setting its environment variables in Vercel:
//   Option A  Resend (recommended, needs your own domain):  RESEND_API_KEY + MAIL_FROM  e.g.  Frantech Ajo <noreply@yourdomain.com>
//   Option B  Gmail (no domain needed):                      GMAIL_USER + GMAIL_APP_PASSWORD  (a Google "App password", NOT your normal password)
let transporter;

async function sendMail({ to, subject, html, text }) {
  if (process.env.RESEND_API_KEY) {
    if (!process.env.MAIL_FROM) throw new Error('MAIL_FROM is not set');
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, html, text })
    });
    if (!r.ok) throw new Error('Resend ' + r.status + ': ' + (await r.text()).slice(0, 200));
    return;
  }
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    const nodemailer = require('nodemailer');
    transporter = transporter || nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s+/g, '') }
    });
    await transporter.sendMail({ from: '"Frantech Ajo" <' + process.env.GMAIL_USER + '>', to, subject, html, text });
    return;
  }
  throw new Error('No email provider is set. Add RESEND_API_KEY + MAIL_FROM, or GMAIL_USER + GMAIL_APP_PASSWORD, in Vercel.');
}

module.exports = { sendMail };
