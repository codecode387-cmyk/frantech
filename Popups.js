/* Welcome pop-up, announcements and admin posting. Loaded by config.js */
(function () {
  const page = (location.pathname.split("/").pop() || "home").replace(".html", "");
  if (page === "admin") {
    const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex, nofollow"; document.head.appendChild(m);
  }
  if (["home", "index", "login", "signup", "reset-password"].includes(page)) return;

  const el = (tag, css, text) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text) e.textContent = text; return e; };
  const BTN = "width:100%;min-height:48px;border:0;border-radius:999px;font:700 15px 'Plus Jakarta Sans',sans-serif;cursor:pointer;flex:none;";
  const GREEN = BTN + "background:#0B8F45;color:#fff";
  const FIELD = "width:100%;box-sizing:border-box;padding:12px;border:1.5px solid #cfd6d1;border-radius:12px;font:16px 'Plus Jakarta Sans',sans-serif;background:#fff;color:#0A0F0C";

  function box(title, text) {
    const wrap = el("div", "position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:18px");
    const card = el("div", "width:100%;max-width:380px;max-height:85vh;overflow:auto;background:#fff;color:#0A0F0C;border-radius:24px;padding:22px;display:flex;flex-direction:column;gap:12px;font-family:'Plus Jakarta Sans',sans-serif;border-top:6px solid #0B8F45");
    card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true");
    card.append(el("h2", "margin:0;font-size:21px;font-weight:800", title));
    if (text) card.append(el("p", "margin:0;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere", text));
    wrap.append(card); document.body.append(wrap);
    return { wrap, card };
  }
  const ask = (title, text, label) => new Promise(done => {
    const { wrap, card } = box(title, text), b = el("button", GREEN, label);
    b.onclick = () => { wrap.remove(); done(); };
    card.append(b); b.focus();
  });

  async function welcome(user) {
    const m = user.user_metadata || {};
    if (m.welcomed || Date.now() - new Date(user.created_at) > 7 * 864e5) return;
    const name = (m.full_name || "").split(" ")[0];
    await ask("Welcome to Frantech Ajo" + (name ? ", " + name : "") + "!",
      "Your account is ready.\n\n1. Verify your ID.\n2. Join a group and choose your number.\n3. Pay on time and upload your receipt.\n\nOnly join circles with people you trust.", "Get started");
    await sb.auth.updateUser({ data: { welcomed: true } });
  }

  async function unread(user) {
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const [a, r] = await Promise.all([
      sb.from("announcements").select("*").gte("created_at", since).order("created_at"),
      sb.from("announcement_reads").select("announcement_id").eq("user_id", user.id)]);
    if (a.error || r.error) return;
    const read = new Set(r.data.map(x => x.announcement_id));
    for (const n of a.data.filter(x => !read.has(x.id))) {
      await ask(n.title, n.body, "I have read this");
      await sb.from("announcement_reads").insert({ announcement_id: n.id, user_id: user.id });
    }
  }

  async function manage() {
    const { wrap, card } = box("Post an announcement");
    const t = el("input", FIELD); t.placeholder = "Title"; t.maxLength = 100;
    const b = el("textarea", FIELD); b.placeholder = "Message to all members"; b.rows = 5; b.maxLength = 2000;
    const msg = el("p", "margin:0;font-size:13px;color:#ba1a1a");
    const send = el("button", GREEN, "Post to all members");
    const close = el("button", BTN + "background:#eef1ef;color:#0A0F0C", "Close");
    close.onclick = () => wrap.remove();
    send.onclick = async () => {
      if (!t.value.trim() || !b.value.trim()) { msg.textContent = "Enter a title and a message."; return; }
      send.disabled = true;
      const { error } = await sb.rpc("post_announcement", { p_title: t.value.trim(), p_body: b.value.trim() });
      send.disabled = false;
      if (error) { msg.textContent = error.message; return; }
      wrap.remove(); App.toast("Announcement posted.");
    };
    card.append(t, b, msg, send, close);
    const { data } = await sb.from("announcements").select("id,title").order("created_at", { ascending: false }).limit(5);
    (data || []).forEach(n => {
      const row = el("div", "display:flex;justify-content:space-between;gap:10px;font-size:14px");
      const del = el("button", "border:0;background:none;color:#ba1a1a;font-weight:700", "Delete");
      del.onclick = async () => {
        if (!confirm("Delete this announcement?")) return;
        const { error } = await sb.from("announcements").delete().eq("id", n.id);
        error ? (msg.textContent = error.message) : row.remove();
      };
      row.append(el("span", "overflow-wrap:anywhere", n.title), del); card.append(row);
    });
  }

  const start = async () => {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    if (page === "admin") {
      const { data } = await sb.from("profiles").select("is_admin").eq("id", session.user.id).maybeSingle();
      if (!data || !data.is_admin) return;
      const f = el("button", GREEN + ";position:fixed;right:14px;bottom:calc(96px + env(safe-area-inset-bottom,0px));width:auto;padding:0 20px;z-index:80;box-shadow:0 8px 20px rgba(0,0,0,.3)", "Announce");
      f.onclick = manage; document.body.append(f);
      return;
    }
    await welcome(session.user);
    await unread(session.user);
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
