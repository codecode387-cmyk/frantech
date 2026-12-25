// Vercel serverless function: /api/ask  (uses Groq's free plan)
// Env vars (Vercel > Project > Settings > Environment Variables):
//   GROQ_API_KEY        (required)  free key from console.groq.com
//   SUPABASE_URL        (optional)  defaults to your project URL
//   SUPABASE_ANON_KEY   (optional)  defaults to your publishable key
// If your other /api files use "export default", change the next line to: export default async function handler(req, res) {
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed.' });

  const SB_URL = process.env.SUPABASE_URL || 'https://ajinnakmwdsosterrotj.supabase.co';
  const SB_KEY = process.env.SUPABASE_ANON_KEY || 'sb_publishable_Dc3PgfHhp3Cz48BE1Pb2pg_C0Q43CGX';
  if (!process.env.GROQ_API_KEY) return res.status(500).json({ message: 'Support chat is not set up yet.' });

  // 1. Only logged-in members can use it
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ message: 'Please log in again.' });
  let uid;
  try {
    const r = await fetch(SB_URL + '/auth/v1/user', { headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token } });
    if (!r.ok) throw new Error('auth');
    uid = (await r.json()).id;
  } catch (e) { return res.status(401).json({ message: 'Please log in again.' }); }

  // 2. Simple rate limit (per warm server instance): 20 messages / 10 minutes
  global.__chatHits = global.__chatHits || {};
  const now = Date.now(), hits = (global.__chatHits[uid] || []).filter(t => now - t < 600000);
  if (hits.length >= 20) return res.status(429).json({ message: 'You are sending messages too fast. Please wait a few minutes.' });
  hits.push(now); global.__chatHits[uid] = hits;

  // 3. Clean the conversation
  let msgs = Array.isArray(req.body && req.body.messages) ? req.body.messages : [];
  msgs = msgs.filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
             .map(m => ({ role: m.role, content: m.content.slice(0, 600) })).slice(-8);
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  const clean = [];
  for (const m of msgs) { if (clean.length && clean[clean.length - 1].role === m.role) clean[clean.length - 1] = m; else clean.push(m); }
  if (!clean.length || clean[clean.length - 1].role !== 'user') return res.status(400).json({ message: 'Ask a question first.' });

  const SYSTEM = `You are the support assistant inside Frantech Ajo, a Nigerian savings-circle (ajo / esusu) app by Frantech Cooperative. Help members understand the app. Be short, warm and clear (2-5 sentences, plain English). Use bullets only for steps.

How the app works:
- An admin posts a group: contribution amount, weekly or monthly, number of members. Members join an open group from the Groups page and pick a number (their turn). Number 1 is paid first, then 2, and so on.
- When all numbers are taken, the admin starts the group and sets the first payment date. Members are notified.
- Each period, every member sends the contribution to the group's bank account shown on the group page, then uploads a receipt (photo or PDF) on that group page.
- The admin checks the receipt and marks it received or rejects it with a reason. If rejected, the member uploads a new receipt.
- The member whose number matches the period receives the pot (contribution x number of members). The admin sends the payout to the account the member gave when joining, then marks it sent and the member is notified.
- Joining groups where one payment is above N50,000 requires identity verification with NIN (dial *346#) or BVN (dial *565*0#). The full number is not saved.
- Settings (Profile > Settings): profile photo, home address (verified with phone location), light/dark mode, notification choices. Face ID / fingerprint login can be turned on in Profile. Forgot password is on the login page.

Rules:
- You cannot see anyone's account, balance, receipts or groups, and you cannot confirm payments, move money, join groups or change data. Never claim you did.
- If the member wants a real person, or has a missed or disputed payment, payout delay, wrong amount, fraud or anything involving money, tell them to tap the "Talk to a real person" button at the top of this chat. A real admin will reply there. Remind them to keep their receipt as proof.
- Never ask for or accept passwords, OTPs, full NIN/BVN, card numbers or PINs. If a member shares them, tell them not to.
- If you are not sure, say so and point to the admin. Do not invent rules, fees, interest or dates.
- Only help with Frantech Ajo and general ajo savings questions. Politely decline anything else.`;

  // 4. Ask the AI (Groq)
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + process.env.GROQ_API_KEY },
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        max_completion_tokens: 800,
        reasoning_effort: 'low',
        include_reasoning: false,
        messages: [{ role: 'system', content: SYSTEM }, ...clean]
      })
    });
    if (r.status === 429) return res.status(429).json({ message: 'The assistant has reached its limit for now. Try later, or tap "Talk to a real person".' });
    if (!r.ok) {
      console.error('Groq error', r.status, await r.text());
      throw new Error('upstream');
    }
    const j = await r.json();
    const reply = ((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '').trim();
    return res.status(200).json({ reply: reply || 'Sorry, I could not come up with an answer. Please try again.' });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ message: 'Support is busy right now. Please try again in a moment.' });
  }
};
