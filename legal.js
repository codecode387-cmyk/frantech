/* Frantech Ajo: Terms & Conditions + Privacy Policy pop-up.
   Legal.open({mode:'accept'|'read', tab:'terms'|'privacy'})  ->  Promise<boolean>
   In "accept" mode the person must scroll to the end before the button turns on. */
(function () {
  var VERSION = '2026-12-23', KEY = 'frantech_terms_v', KEY_AT = 'frantech_terms_at';

  var TERMS = '' +
  '<h2>Terms &amp; Conditions</h2><p class="lg-date">Version ' + VERSION + '. Please read this carefully.</p>' +
  '<h3>1. About Frantech Ajo</h3><p>Frantech Ajo ("the app", "we", "us") is run by Frantech Cooperative. It helps people form and manage <em>ajo</em> (esusu) rotating savings groups. In each group, every member pays a fixed amount on each due date, and one member receives the group payout on their turn, in the order of the numbers members choose.</p>' +
  '<h3>2. Who can use the app</h3><p>You must be at least 18 years old and able to enter into a binding agreement. You may only have one account. Everything you tell us must be true and kept up to date.</p>' +
  '<h3>3. Your account</h3><p>Keep your password and phone safe. You are responsible for everything done on your account. Tell us straight away if you think someone else is using it.</p>' +
  '<h3>4. Identity verification</h3><p>Before you can join any group you must verify your identity. You will enter your NIN or BVN and upload clear photos of the front and back of a valid ID card. Our admins review them and may approve, reject, or ask you to try again. The name on your ID must match the name on your account. Using someone else\'s details or false documents will lead to your account being closed and may be reported to the authorities.</p>' +
  '<h3>5. Joining groups and choosing a number</h3><p>Each group shows its contribution amount, how often you pay, the number of members, the amount each member receives, and any group rules. By joining a group you agree to those details. Numbers are given first come, first served. A group starts once all numbers are taken and an admin starts it. Number 1 is paid first, then number 2, and so on.</p>' +
  '<h3>6. Making payments</h3><p>You must pay the exact contribution, by bank transfer, on or before each due date, only into the account shown on that group\'s page. Then upload a clear receipt in the app. A payment counts only after an admin confirms it. If a receipt is rejected, you will see the reason and must upload a new one. Never pay into any account that is not shown in the app.</p>' +
  '<h3>7. Payouts</h3><p>When it is your number\'s turn, an admin sends the payout amount shown for the group to the bank account you gave when you joined. Please make sure those details are correct. We are not responsible for money sent to wrong details that you provided. When a payout is sent, it is marked in the group and the group members are notified.</p>' +
  '<h3>8. Late or missed payments</h3><p>Every member depends on the others paying on time, so a missed payment affects the whole group. You agree to pay on time and to tell the admin early if you cannot. Where the group rules and the law allow, we may restrict your account, remove you from a group, or stop you joining future groups if you do not pay.</p>' +
  '<h3>9. Receipts and honesty</h3><p>Uploading a fake, edited or reused receipt is fraud. We may close your account and report it to the authorities.</p>' +
  '<h3>10. Address and location</h3><p>You may be asked to save your home address and to allow your phone\'s location so we can confirm you are in the state you entered. This is shared only with Frantech admins, so they can reach you or help in an emergency. See the Privacy Policy for details.</p>' +
  '<h3>11. Notifications and emails</h3><p>We send in-app notifications and emails about payments, due dates, group news, identity checks and support. You can choose some alerts in Settings, but important payment and security messages may still be sent.</p>' +
  '<h3>12. Support and the AI assistant</h3><p>The AI assistant gives general help and can make mistakes. It cannot see your account, confirm payments or move money. For anything about payments, use "Talk to a real person" in the support chat.</p>' +
  '<h3>13. What you must not do</h3><p>Do not use the app for anything illegal, including fraud or money laundering. Do not harass others, try to break into the app, create several accounts, or share other people\'s private information.</p>' +
  '<h3>14. Risks and no guarantees</h3><p>Group savings depend on every member paying. We do not guarantee that other members will pay, we do not pay interest, and we do not insure the money in a group. The app is a tool for organising and tracking group savings. Money moves by bank transfer between members and the group account.</p>' +
  '<h3>15. Suspension and ending your account</h3><p>We may suspend or close an account that breaks these terms. You can delete your account in Settings if you are not in a group and have no payment history. Otherwise, contact support. We may keep records that the law or our group payment records require.</p>' +
  '<h3>16. Limits on our responsibility</h3><p>As far as Nigerian law allows, we are not responsible for losses caused by other members not paying, bank delays or errors, wrong account details you gave, or problems outside our control such as network failures. Nothing here removes any right you have that cannot be removed by law.</p>' +
  '<h3>17. Changes to these terms</h3><p>We may update these terms. We will tell you in the app, and you may be asked to read and accept the new version. If you keep using the app after a change, you accept it.</p>' +
  '<h3>18. Governing law</h3><p>These terms follow the laws of the Federal Republic of Nigeria. If there is a problem, please contact support first so we can try to solve it. If that does not work, the Nigerian courts will decide.</p>' +
  '<h3>19. Contact us</h3><p>Use <strong>Help &amp; support</strong> in the app and tap "Talk to a real person".</p>';

  var PRIVACY = '' +
  '<h2>Privacy Policy</h2><p class="lg-date">Version ' + VERSION + '. How we handle your personal information.</p>' +
  '<h3>1. Who we are</h3><p>Frantech Cooperative runs Frantech Ajo. This policy explains what personal data we collect, why, and your rights under the Nigeria Data Protection Act 2023 (NDPA).</p>' +
  '<h3>2. What we collect</h3><ul>' +
  '<li><strong>Account details:</strong> your full name, phone number, email address, password (kept securely by our login system; we cannot read it) and profile photo.</li>' +
  '<li><strong>Identity details:</strong> the NIN or BVN you enter and the photos of the front and back of your ID card.</li>' +
  '<li><strong>Address and location:</strong> your home address, and when you verify it, your phone\'s location (saved rounded to about 100 metres) to confirm you are in the state you chose.</li>' +
  '<li><strong>Group and payment details:</strong> the groups you join, the number you pick, your payout bank account details, the receipts you upload, and your payment history and status.</li>' +
  '<li><strong>Messages:</strong> your chats with support, both the AI assistant and live chat with our team.</li>' +
  '<li><strong>Device and settings:</strong> your browser type, notification choices and theme. If you turn on Face ID or fingerprint login, it stays on your phone. We never receive your biometric data.</li></ul>' +
  '<h3>3. Why we use it</h3><p>To run your account and the groups you join; to verify who you are and prevent fraud; to confirm payments and make payouts; to send notifications and emails; to give you support; to reach or help you in an emergency; to keep the app safe and working; and to meet legal duties.</p>' +
  '<h3>4. Our reasons (legal basis)</h3><p>We use your data to carry out our agreement with you, with your consent (for example your ID details and location), to prevent fraud and protect members (our legitimate interest), and to follow the law.</p>' +
  '<h3>5. Who can see your information</h3><p><strong>Frantech admins</strong> can see your name, contact details, address and verified location, ID details and photos, receipts and payout account, so they can run the groups and keep members safe. <strong>Other members</strong> in your group can see only your name, your number and whether your payout has been sent. They cannot see your phone number, address, ID or receipts. We do not sell your personal data.</p>' +
  '<h3>6. Services we use</h3><p>We use trusted providers to run the app: hosting and database services (Supabase and Vercel), an email delivery service, and an AI provider that reads the messages you type to the AI assistant in order to reply. Please do not type passwords, PINs or full ID numbers into the AI chat. To check your state, your phone\'s coordinates are sent to the OpenStreetMap Nominatim service.</p>' +
  '<h3>7. Where your data is kept</h3><p>Our providers may store or process data outside Nigeria. We only use providers that protect personal data to a standard consistent with the NDPA.</p>' +
  '<h3>8. How long we keep it</h3><p>We keep your data while your account is active, and for as long as we need it for group payment records, fraud prevention and legal reasons. When you delete your account (where allowed), we remove the personal details we are not required to keep.</p>' +
  '<h3>9. Keeping it safe</h3><p>Connections to the app are encrypted. ID photos and receipts are stored privately and only admins can open them. We limit who has access. No system is perfectly secure, so please protect your password and phone.</p>' +
  '<h3>10. Your rights</h3><p>You can ask to see your data, correct it, delete it, limit or object to how we use it, withdraw your consent, or receive a copy. You can change your photo, address and notification choices in Settings, and delete your account there when it is allowed. For anything else, contact support. You may also complain to the Nigeria Data Protection Commission.</p>' +
  '<h3>11. Children</h3><p>Frantech Ajo is for people aged 18 and over. We do not knowingly collect data from children.</p>' +
  '<h3>12. Changes</h3><p>We may update this policy. We will tell you in the app when we do.</p>' +
  '<h3>13. Contact us</h3><p>Use <strong>Help &amp; support</strong> in the app and tap "Talk to a real person".</p>';

  var CSS = '' +
  '#lgOv{position:fixed;inset:0;z-index:99999;background:rgba(10,15,12,.6);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);display:flex;align-items:flex-end;justify-content:center;font-family:"Plus Jakarta Sans",system-ui,sans-serif;animation:lgf .2s ease}' +
  '@keyframes lgf{from{opacity:0}}@keyframes lgu{from{transform:translateY(100%)}}' +
  '#lgSheet{width:100%;max-width:480px;height:90vh;height:90dvh;background:#fff;border-radius:26px 26px 0 0;display:flex;flex-direction:column;overflow:hidden;color:#0A0F0C;animation:lgu .3s cubic-bezier(.2,.8,.2,1)}' +
  '.lg-head{display:flex;align-items:center;justify-content:space-between;padding:18px 18px 8px}.lg-head b{font-size:17px}' +
  '.lg-x{width:36px;height:36px;border-radius:50%;border:0;background:#eef2ef;font-size:20px;line-height:1;cursor:pointer;color:#0A0F0C}' +
  '.lg-tabs{display:flex;gap:6px;padding:0 18px 10px}' +
  '.lg-tab{flex:1;height:38px;border-radius:999px;border:1.5px solid #cfd6d1;background:#fff;font:600 13px "Plus Jakarta Sans",sans-serif;color:#3b443f;cursor:pointer}' +
  '.lg-tab.on{background:var(--g,#0B8F45);border-color:var(--g,#0B8F45);color:#fff}' +
  '#lgScroll{flex:1;overflow-y:auto;padding:6px 20px 18px;border-top:1px solid #e6ebe7;-webkit-overflow-scrolling:touch;font-size:14px;line-height:1.6;color:#27302b}' +
  '#lgScroll h2{font-size:20px;margin:16px 0 2px;color:#0A0F0C}#lgScroll h3{font-size:14.5px;margin:16px 0 4px;color:#0A0F0C}#lgScroll p{margin:0 0 6px}#lgScroll ul{margin:0 0 6px;padding-left:20px}#lgScroll li{margin-bottom:6px}' +
  '.lg-date{color:#5b6660;font-size:12px}.lg-div{height:1px;background:#dfe6e1;margin:26px 0 6px}' +
  '.lg-foot{padding:12px 18px calc(16px + env(safe-area-inset-bottom,0));border-top:1px solid #e6ebe7;background:#fff}' +
  '.lg-hint{font-size:12px;color:#5b6660;text-align:center;margin:0 0 8px;min-height:16px}' +
  '.lg-btn{width:100%;height:52px;border:0;border-radius:999px;background:var(--g,#0B8F45);color:#fff;font:700 15px "Plus Jakarta Sans",sans-serif;cursor:pointer;transition:opacity .2s,transform .15s}' +
  '.lg-btn:disabled{opacity:.45;cursor:not-allowed}.lg-btn:not(:disabled):active{transform:scale(.98)}' +
  '.lg-no{width:100%;margin-top:6px;height:38px;border:0;background:none;color:#5b6660;font:600 13px "Plus Jakarta Sans",sans-serif;cursor:pointer}';

  function open(opts) {
    opts = opts || {};
    var accept = opts.mode === 'accept';
    return new Promise(function (resolve) {
      if (document.getElementById('lgOv')) { resolve(false); return; }
      if (!document.getElementById('lgCss')) { var st = document.createElement('style'); st.id = 'lgCss'; st.textContent = CSS; document.head.appendChild(st); }
      var ov = document.createElement('div'); ov.id = 'lgOv';
      ov.innerHTML = '<div id="lgSheet" role="dialog" aria-modal="true" aria-label="Terms and Privacy">' +
        '<div class="lg-head"><b>' + (accept ? 'Before you continue' : 'Terms &amp; Privacy') + '</b><button class="lg-x" id="lgX" type="button" aria-label="Close">&times;</button></div>' +
        '<div class="lg-tabs"><button class="lg-tab on" id="lgT1" type="button">Terms &amp; Conditions</button><button class="lg-tab" id="lgT2" type="button">Privacy Policy</button></div>' +
        '<div id="lgScroll"><section id="lgTerms">' + TERMS + '</section><div class="lg-div"></div><section id="lgPrivacy">' + PRIVACY + '</section></div>' +
        '<div class="lg-foot">' + (accept ? '<p class="lg-hint" id="lgHint">Scroll to the end to continue</p><button class="lg-btn" id="lgOk" type="button" disabled>I understand and agree</button><button class="lg-no" id="lgNo" type="button">Not now</button>' : '<button class="lg-btn" id="lgOk" type="button">Close</button>') + '</div></div>';
      document.body.appendChild(ov);
      var prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
      var sc = document.getElementById('lgScroll'), ok = document.getElementById('lgOk'), hint = document.getElementById('lgHint');
      var t1 = document.getElementById('lgT1'), t2 = document.getElementById('lgT2'), priv = document.getElementById('lgPrivacy');
      var done = false;
      function finish(v) {
        if (done) return; done = true;
        document.body.style.overflow = prevOverflow; document.removeEventListener('keydown', onKey); ov.remove();
        if (v && accept) { try { localStorage.setItem(KEY, VERSION); localStorage.setItem(KEY_AT, new Date().toISOString()); } catch (e) {} }
        resolve(!!v);
      }
      function onKey(e) { if (e.key === 'Escape') finish(false); }
      document.addEventListener('keydown', onKey);
      function check() {
        var atEnd = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 24;
        var onPriv = sc.scrollTop >= priv.offsetTop - 60;
        t1.classList.toggle('on', !onPriv); t2.classList.toggle('on', onPriv);
        if (accept && atEnd && ok.disabled) { ok.disabled = false; hint.textContent = 'Thank you. Tap the button to agree.'; }
      }
      sc.addEventListener('scroll', check);
      t1.onclick = function () { sc.scrollTo({ top: 0, behavior: 'smooth' }); };
      t2.onclick = function () { sc.scrollTo({ top: priv.offsetTop - 10, behavior: 'smooth' }); };
      document.getElementById('lgX').onclick = function () { finish(false); };
      ok.onclick = function () { finish(true); };
      if (accept) document.getElementById('lgNo').onclick = function () { finish(false); };
      ov.addEventListener('click', function (e) { if (e.target === ov) finish(false); });
      if (opts.tab === 'privacy') setTimeout(function () { sc.scrollTop = priv.offsetTop - 10; check(); }, 30);
      setTimeout(check, 60);
    });
  }

  window.Legal = {
    VERSION: VERSION,
    open: open,
    accepted: function () { try { return localStorage.getItem(KEY) === VERSION; } catch (e) { return false; } },
    acceptedAt: function () { try { return localStorage.getItem(KEY_AT); } catch (e) { return null; } },
    bind: function (root) { (root || document).querySelectorAll('[data-legal]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); open({ mode: 'read', tab: a.getAttribute('data-legal') }); }; }); }
  };
})();
