/* App-style loading screen: logo splash on first open, small spinner between pages */
(function () {
  let first = true;
  try { first = !sessionStorage.getItem("frantech_splash"); sessionStorage.setItem("frantech_splash", "1"); } catch (e) {}
  const s = document.createElement("style");
  s.textContent = "#splash{position:fixed;inset:0;z-index:999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;background:rgb(var(--c-surface,255 255 255));transition:opacity .35s}" +
    "#splash.out{opacity:0;pointer-events:none}" +
    "#splash img{width:120px;height:auto;animation:spPulse 1.4s ease-in-out infinite}" +
    "#splash i{width:36px;height:36px;border-radius:50%;border:4px solid rgba(11,143,69,.2);border-top-color:#0B8F45;animation:spSpin .8s linear infinite}" +
    "@keyframes spSpin{to{transform:rotate(360deg)}}@keyframes spPulse{50%{transform:scale(1.08)}}";
  document.head.appendChild(s);
  const d = document.createElement("div");
  d.id = "splash";
  d.setAttribute("role", "status");
  d.setAttribute("aria-label", "Loading");
  d.innerHTML = (first ? '<img src="logo.png" alt="">' : "") + "<i></i>";
  d.style.visibility = "visible";
  document.documentElement.appendChild(d);

  const start = Date.now(), min = first ? 900 : 0;
  const hide = () => { d.classList.add("out"); setTimeout(() => d.remove(), 400); };
  const wait = setInterval(() => {
    const ready = document.readyState !== "loading" && document.body && !document.body.classList.contains("invisible");
    if ((ready && Date.now() - start >= min) || Date.now() - start > 10000) { clearInterval(wait); hide(); }
  }, 100);
})();

/* Hide icon names (e.g. "account_balance_wallet") until the icon font has loaded */
(function () {
  const s = document.createElement("style");
  s.textContent = ".material-symbols-outlined{display:inline-block;width:1em;overflow:hidden;white-space:nowrap;flex-shrink:0}html:not(.icons-ready) .material-symbols-outlined{visibility:hidden}";
  document.head.appendChild(s);
  const show = () => document.documentElement.classList.add("icons-ready");
  if (!document.fonts) return show();
  const check = () => document.fonts.load('24px "Material Symbols Outlined"').then(f => { if (f.length) show(); return f.length; }).catch(() => 0);
  check().then(n => { if (!n) window.addEventListener("load", check); });
})();

/* Shared Supabase client + biometric helpers (used by every page) */
const SUPABASE_URL = "https://ajinnakmwdsosterrotj.supabase.co";
const SUPABASE_KEY = "sb_publishable_Dc3PgfHhp3Cz48BE1Pb2pg_C0Q43CGX"; // publishable key: safe in frontend
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

/* Face ID / fingerprint via WebAuthn. It locks/unlocks the saved session on THIS device. */
const bio = {
  K: "frantech_bio",
  b64: b => btoa(String.fromCharCode(...new Uint8Array(b))),
  unb64: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)),
  async supported() {
    try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); }
    catch { return false; }
  },
  info() { try { return JSON.parse(localStorage.getItem(this.K)); } catch { return null; } },
  enabledFor(uid) { const i = this.info(); return !!i && i.uid === uid; },
  clear() { localStorage.removeItem(this.K); },
  async enable(user) {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: "Frantech Ajo", id: location.hostname },
      user: { id: new TextEncoder().encode(user.id), name: user.email, displayName: user.email },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "preferred" },
      timeout: 60000 } });
    localStorage.setItem(this.K, JSON.stringify({ uid: user.id, cid: this.b64(cred.rawId) }));
  },
  async verify() {
    const i = this.info(); if (!i) throw new Error("Biometrics not set up on this device.");
    await navigator.credentials.get({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname,
      allowCredentials: [{ type: "public-key", id: this.unb64(i.cid), transports: ["internal"] }],
      userVerification: "required", timeout: 60000 } });
    sessionStorage.setItem("frantech_unlocked", "1");
  }
};
document.head.appendChild(Object.assign(document.createElement("script"),{src:"popups.js"}));
