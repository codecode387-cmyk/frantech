// Vercel function: /api/send-emails
// Sends the emails waiting in the Supabase "email_queue". Supabase wakes it up every minute when mail is waiting.
// Vercel environment variables needed:
//   CRON_SECRET                 same text you put in app_private_settings (cron_secret)
//   SUPABASE_SERVICE_ROLE_KEY   Supabase > Project Settings > API (the secret key; NEVER put it in the website files)
//   SITE_URL                    optional, e.g. https://yourdomain.com  (used for the logo and buttons in emails)
//   + the email provider variables described in _mail.js
// If your other /api files use "export default", change the next line to: export default async function handler(req, res) {
const { sendMail } = require('./_mail');

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function render(row, site) {
  const link = row.cta_path ? site + row.cta_path : null;
  const html = '<!DOCTYPE html><html><body style="margin:0;background:#f2f6ee;font-family:Arial,Helvetica,sans-serif;color:#131b2e">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f6ee;padding:24px 12px"><tr><td align="center">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden">' +
    '<tr><td style="padding:22px 24px 8px"><img src="' + site + '/logo.png" alt="Fran-Tech" height="44" style="display:block;height:44px;width:auto"></td></tr>' +
    '<tr><td style="padding:8px 24px 0"><h1 style="margin:0;font-size:22px;line-height:1.3;color:#0b3d1c">' + esc(row.heading) + '</h1></td></tr>' +
    '<tr><td style="padding:12px 24px 4px;font-size:15px;line-height:1.6;color:#2b3345">' + esc(row.body) + '</td></tr>' +
    (link ? '<tr><td style="padding:16px 24px 8px"><a href="' + esc(link) + '" style="display:inline-block;background:#0052ff;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 26px;border-radius:999px">' + esc(row.cta_label || 'Open the app') + '</a></td></tr>' : '') +
    '<tr><td style="padding:20px 24px 24px;font-size:12px;color:#7a8194;border-top:1px solid #eef0f5;margin-top:16px">Frantech Cooperative · Together for a Better Tomorrow<br>You are receiving this because you have an account on Frantech Ajo.</td></tr>' +
    '</table></td></tr></table></body></html>';
  const text = row.heading + '\n\n' + row.body + (link ? '\n\n' + (row.cta_label || 'Open') + ': ' + link : '') + '\n\nFrantech Cooperative';
  return { html, text };
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST' && req.method !== 'GET') return res.status(405).json({ message: 'Method not allowed.' });

  const secret = process.env.CRON_SECRET;
  if (!secret || (req.headers.authorization || '') !== 'Bearer ' + secret) return res.status(401).json({ message: 'Not allowed.' });

  const SB_URL = (process.env.SUPABASE_URL || 'https://ajinnakmwdsosterrotj.supabase.co').replace(/\/$/, '');
  const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!KEY) return res.status(500).json({ message: 'SUPABASE_SERVICE_ROLE_KEY is not set.' });
  const H = { apikey: KEY, 'Content-Type': 'application/json' };
  if (KEY.startsWith('eyJ')) H.Authorization = 'Bearer ' + KEY;
  const site = (process.env.SITE_URL || ('https://' + req.headers.host)).replace(/\/$/, '');

  // 1. take a small batch of waiting emails
  const c = await fetch(SB_URL + '/rest/v1/rpc/claim_emails', { method: 'POST', headers: H, body: JSON.stringify({ p_limit: 10 }) });
  if (!c.ok) return res.status(502).json({ message: 'Could not read the email queue: ' + (await c.text()).slice(0, 200) });
  const rows = await c.json();

  // 2. send them one by one
  let sent = 0, failed = 0;
  for (const row of rows) {
    let patch;
    try {
      const { html, text } = render(row, site);
      await sendMail({ to: row.to_email, subject: row.subject, html, text });
      patch = { sent_at: new Date().toISOString(), error: null }; sent++;
    } catch (e) {
      patch = { error: String(e.message || e).slice(0, 300) }; failed++;
    }
    await fetch(SB_URL + '/rest/v1/email_queue?id=eq.' + row.id, { method: 'PATCH', headers: Object.assign({ Prefer: 'return=minimal' }, H), body: JSON.stringify(patch) }).catch(() => {});
    if (process.env.RESEND_API_KEY) await new Promise(r => setTimeout(r, 550));  // Resend allows ~2 emails per second
  }
  return res.status(200).json({ sent, failed });
};
