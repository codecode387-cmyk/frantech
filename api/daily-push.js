// Vercel cron: sends one AI-written savings message a day to every phone with alerts on
// Env vars: CRON_SECRET, GROQ_API_KEY, SUPABASE_SERVICE_ROLE_KEY, VAPID_PRIVATE_KEY, SUPABASE_URL (optional)
const webpush = require('web-push');

const PUB = 'BBf0UUY6Crq0UzG_wjPNTBgcDbJkPLP5HnPq6o52EGXr2AZi7pQDZGz2OcLfYsrH1_p19AnmqmQxDiN7itUin3g';
const SB_URL = process.env.SUPABASE_URL || 'https://ajinnakmwdsosterrotj.supabase.co';

const THEMES = ['a small daily habit', 'saving towards rent', 'school fees', 'growing a business', 'being ready for emergencies', 'saving together with others', 'a dream purchase', 'finishing what you started', 'festive season planning', 'your future self'];
const BACKUP = [
  { title: 'Small steps count 🌱', body: 'What you set aside today helps you tomorrow. Check your savings group.' },
  { title: 'Save with your people 🤝', body: 'Ajo works when everyone shows up. Open Frantech Ajo today.' },
  { title: 'Think about your goal 🎯', body: 'Rent, school fees or business? Keep your contribution on track.' }
];

async function writeMessage(day) {
  const fallback = BACKUP[day % BACKUP.length];
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + process.env.GROQ_API_KEY },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        max_completion_tokens: 800,
        reasoning_effort: 'low',
        include_reasoning: false,
        messages: [
          { role: 'system', content: 'You write one morning push notification for Frantech Ajo, a Nigerian ajo (rotating savings) app. Warm, creative, simple English. Encourage saving. Never promise interest, profit, loans, bonuses or guaranteed results. No amounts, no pressure, no shame, no fear. Reply with exactly two lines: line 1 is a title under 40 characters, line 2 is a message under 110 characters.' },
          { role: 'user', content: 'Today is ' + new Date().toLocaleDateString('en-NG', { timeZone: 'Africa/Lagos', weekday: 'long', day: 'numeric', month: 'long' }) + '. Theme: ' + THEMES[day % THEMES.length] + '.' }
        ]
      })
    });
    if (!r.ok) throw new Error('groq ' + r.status);
    const j = await r.json();
    const lines = (j.choices[0].message.content || '').split('\n').map(s => s.replace(/^(title|message|line \d)\s*:\s*/i, '').replace(/[*"]/g, '').trim()).filter(Boolean);
    if (lines.length < 2) throw new Error('bad format');
    return { title: lines[0].slice(0, 50), body: lines[1].slice(0, 140) };
  } catch (e) {
    console.error(e);
    return fallback;
  }
}

async function db(path, options = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const r = await fetch(SB_URL + '/rest/v1/' + path, { ...options, headers: { apikey: key, Authorization: 'Bearer ' + key } });
  if (!r.ok) throw new Error('db ' + r.status + ' ' + await r.text());
  return options.method === 'DELETE' ? null : r.json();
}

async function all(path) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const page = await db(path + '&limit=1000&offset=' + from);
    rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

module.exports = async function handler(req, res) {
  if (!process.env.CRON_SECRET || req.headers.authorization !== 'Bearer ' + process.env.CRON_SECRET) {
    return res.status(401).json({ message: 'Not allowed.' });
  }
  try {
    webpush.setVapidDetails('https://' + req.headers.host, PUB, process.env.VAPID_PRIVATE_KEY);

    const day = Math.floor(Date.now() / 86400000);
    const msg = await writeMessage(day);
    const payload = JSON.stringify({ ...msg, id: 'daily-' + day, link: '/groups.html' });

    // Members who switched daily messages off
    const off = new Set((await all('profiles?select=id&notif_prefs->>daily=eq.false&order=id')).map(p => p.id));
    const subs = (await all('push_subscriptions?select=user_id,endpoint,p256dh,auth&order=endpoint')).filter(s => !off.has(s.user_id));

    let sent = 0, failed = 0;
    const dead = [];
    for (let i = 0; i < subs.length; i += 50) {
      await Promise.all(subs.slice(i, i + 50).map(async s => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 43200, timeout: 8000 });
          sent++;
        } catch (e) {
          failed++;
          if (e.statusCode === 404 || e.statusCode === 410) dead.push(s.endpoint);
          else console.error('push', e.statusCode, e.body);
        }
      }));
    }
    // Remove phones that no longer exist
    for (const ep of dead) await db('push_subscriptions?endpoint=eq.' + encodeURIComponent(ep), { method: 'DELETE' });

    console.log('daily-push result', { phones: subs.length, sent, failed, removed: dead.length, optedOut: off.size });
    return res.status(200).json({ message: msg, sent, failed });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: e.message });
  }
};
