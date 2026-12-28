const LOGO="logo.png";
(function(){if(!window.PWA){const s=document.createElement("script");s.src="pwa.js";document.head.appendChild(s)}})();
(function(){const s=document.createElement('style');s.textContent=`
html,body{margin:0;min-height:100%}body{min-height:100dvh}::-webkit-scrollbar{display:none}
.pt-safe{padding-top:env(safe-area-inset-top,0)}.pb-safe{padding-bottom:env(safe-area-inset-bottom,0)}
.rise{opacity:0;transform:translateY(16px);animation:rise .55s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(var(--i,0)*70ms)}
@keyframes rise{to{opacity:1;transform:none}}
.shimmer{background:linear-gradient(90deg,rgb(var(--c-surface-container)) 25%,rgb(var(--c-surface-container-low)) 50%,rgb(var(--c-surface-container)) 75%);background-size:200% 100%;animation:sh 1.2s linear infinite}
@keyframes sh{to{background-position:-200% 0}}
.press{transition:transform .15s}.press:active{transform:scale(.96)}
.shake{animation:shake .4s}@keyframes shake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.ck-ring{stroke-dasharray:166;stroke-dashoffset:166;animation:draw .7s ease forwards}
.ck-tick{stroke-dasharray:48;stroke-dashoffset:48;animation:draw .4s .55s ease forwards}
@keyframes draw{to{stroke-dashoffset:0}}
.pop{animation:pop .5s cubic-bezier(.3,1.6,.5,1) both}@keyframes pop{from{opacity:0;transform:scale(.5)}}
.pulse-ring{animation:ring 1.8s ease-out infinite}@keyframes ring{0%{box-shadow:0 0 0 0 rgba(11,143,69,.35)}100%{box-shadow:0 0 0 18px rgba(11,143,69,0)}}
.wave{display:inline-block;transform-origin:70% 70%;animation:wave 1.8s ease-in-out .6s 2}
@keyframes wave{0%,60%,100%{transform:none}10%,30%{transform:rotate(16deg)}20%,40%{transform:rotate(-10deg)}50%{transform:rotate(10deg)}}
.sheet{animation:sup .32s cubic-bezier(.2,.8,.2,1)}@keyframes sup{from{transform:translateY(100%)}}
.fade{animation:fade .25s ease}@keyframes fade{from{opacity:0}}
.bar{transition:width 1s cubic-bezier(.2,.8,.2,1)}
.dots span{display:inline-block;width:6px;height:6px;margin:0 2px;border-radius:50%;background:currentColor;opacity:.4;animation:dot 1s infinite}
.dots span:nth-child(2){animation-delay:.15s}.dots span:nth-child(3){animation-delay:.3s}
@keyframes dot{50%{opacity:1;transform:translateY(-3px)}}
@media (prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;animation-delay:0s!important;transition-duration:.01ms!important}}
`;document.head.appendChild(s)})();

// Which notification kinds belong to which setting (Settings > Notifications)
const KIND_GROUP={due:'reminders',soon:'reminders',turn:'reminders',confirmed:'receipts',rejected:'receipts',receipt:'receipts',payout:'payouts',start:'groups'};

const App={
  user:null,profile:null,
  reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,
  esc:s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  money:n=>'₦'+Number(n||0).toLocaleString('en-NG'),
  initials(n){return (n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()},

  // ---- custom schedule: "members pay every X" and "a member is paid every Y" ----
  sched:{},
  async loadSched(){
    try{const r=await sb.rpc('groups_schedule');if(!r.error&&r.data)r.data.forEach(x=>{this.sched[x.id]=x})}catch(e){console.warn('schedule not loaded',e)}
  },
  // falls back to the old weekly/monthly setting when a group has no custom schedule yet
  sc(g){
    const s=g&&this.sched[g.id];if(s)return s;
    const u=g&&g.frequency==='weekly'?'week':'month';
    return {pay_every:1,pay_unit:u,payout_every:1,payout_unit:u};
  },
  txt:(e,u)=>e===1?u:e+' '+u+'s',
  per(g){const s=this.sc(g);return this.txt(s.pay_every,s.pay_unit)},          // "week", "2 weeks", "day"...
  payPer(g){const s=this.sc(g);return this.txt(s.payout_every,s.payout_unit)}, // how often one member is paid out
  unitDays:{day:1,week:7,month:30},
  // how many member payments fit in one payout turn (members upload ONE receipt per turn)
  perTurn(g){const s=this.sc(g);return Math.max(1,Math.round(s.payout_every*this.unitDays[s.payout_unit]/(s.pay_every*this.unitDays[s.pay_unit])))},
  addInterval(d,e,u,k){
    const n=e*k;
    if(u==='day'){const x=new Date(d);x.setDate(x.getDate()+n);return x}
    if(u==='week'){const x=new Date(d);x.setDate(x.getDate()+7*n);return x}
    const day=d.getDate(),r=new Date(d.getFullYear(),d.getMonth()+n,1),last=new Date(r.getFullYear(),r.getMonth()+1,0).getDate();r.setDate(Math.min(day,last));return r;
  },

  // what a member receives on their turn (admin sets it; falls back to contribution x members)
  pot:g=>{const p=Number(g.payout_amount);return p>0?p:Number(g.contribution_amount)*Number(g.max_members)},
  // ---- profile photo ----
  avatarUrl(path){return path?sb.storage.from('avatars').getPublicUrl(path).data.publicUrl:''},
  avatarHTML(p){return p&&p.avatar_path?'<img alt="" class="w-full h-full object-cover" src="'+this.esc(this.avatarUrl(p.avatar_path))+'"/>':this.esc(this.initials(p&&p.full_name))},
  // ---- schedule maths (Nigeria time) ----
  today(){return new Date(new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Lagos'})+'T00:00:00')},
  // day 1 = the day the admin starts the group; payment is due on the LAST day of each period
  due(g,k){const s=this.sc(g),d=this.addInterval(new Date(g.start_date+'T00:00:00'),s.payout_every,s.payout_unit,k);d.setDate(d.getDate()-1);return d},
  // "pay now" and reminders open 2 days before (weekly = from day 5)
  opens(g,k){const s=this.sc(g),d=this.due(g,k);d.setDate(d.getDate()-Math.min(2,s.payout_every*this.unitDays[s.payout_unit]-1));return d},
  cur(g){if(!g.start_date||g.status==='open')return 0;const t=this.today();let c=0;for(let k=1;k<=g.max_members;k++){if(this.opens(g,k)<=t)c=k;else break}return c},
  fmtDate:d=>d.toLocaleDateString('en-NG',{day:'numeric',month:'short',year:'numeric'}),
  daysTo(d){return Math.round((d-this.today())/86400000)},
  ago(t){const s=(Date.now()-new Date(t))/1000;if(s<60)return 'just now';if(s<3600)return Math.floor(s/60)+'m ago';if(s<86400)return Math.floor(s/3600)+'h ago';return Math.floor(s/86400)+'d ago'},
  toast(msg,ok=true){
    let t=document.getElementById('app-toast');
    if(!t){t=document.createElement('div');t.id='app-toast';t.className='fixed left-1/2 top-20 z-[90] -translate-x-1/2 -translate-y-3 max-w-[90vw] px-5 py-3 rounded-full bg-inverse-surface text-inverse-on-surface shadow-xl font-label-md text-label-md flex items-center gap-2 transition-all duration-300 opacity-0 pointer-events-none';document.body.appendChild(t)}
    t.innerHTML='<span class="material-symbols-outlined text-[20px]" style="color:'+(ok?'#6dfcba':'#ffb4ab')+'">'+(ok?'task_alt':'error')+'</span><span>'+this.esc(msg)+'</span>';
    t.classList.remove('opacity-0','-translate-y-3');clearTimeout(t._h);
    t._h=setTimeout(()=>t.classList.add('opacity-0','-translate-y-3'),3200);
  },
  count(el,to,fmt,ms=900){
    fmt=fmt||(v=>Math.round(v));
    if(this.reduced||!to){el.textContent=fmt(to);return}
    let t0=null;const step=t=>{t0=t0||t;const p=Math.min((t-t0)/ms,1);el.textContent=fmt(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step);
  },
  tick(color){return '<svg viewBox="0 0 56 56" class="w-24 h-24 pop" fill="none"><circle class="ck-ring" cx="28" cy="28" r="26" stroke="'+(color||'#006c47')+'" stroke-width="3" stroke-linecap="round"/><path class="ck-tick" d="M16 29l8 8 16-17" stroke="'+(color||'#006c47')+'" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'},
  async copy(text){try{await navigator.clipboard.writeText(text);this.toast('Copied')}catch(e){this.toast('Copy failed',false)}},

  // ---- notifications ----
  muted(kind){const p=(this.profile&&this.profile.notif_prefs)||{},g=KIND_GROUP[kind];return !!g&&p[g]===false},
  hide(n){if(/^(kyc\.html|admin\.html|dashboard\.html#support)/.test(n.link||''))return false;return this.muted(n.kind)},
  async refreshBell(){
    const {data}=await sb.from('notifications').select('kind,link').eq('read',false).limit(100);
    const n=(data||[]).filter(x=>!this.hide(x)).length;
    const d=document.getElementById('dot');if(d)d.classList.toggle('hidden',!n);
  },
  async openNotifs(){
    const w=document.createElement('div');w.className='fixed inset-0 z-[80] flex items-end justify-center bg-inverse-surface/40 backdrop-blur-sm fade';
    w.innerHTML='<div class="sheet w-full max-w-md bg-surface-container-lowest rounded-t-[28px] p-margin pb-8 shadow-2xl max-h-[80vh] overflow-y-auto"><div class="w-12 h-1.5 bg-surface-container-highest rounded-full mx-auto mb-4"></div><div class="flex items-center justify-between mb-3"><h3 class="font-headline-md text-headline-md">Notifications</h3><div class="flex items-center gap-2"><a href="settings.html#notifications" aria-label="Notification settings" class="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant"><span class="material-symbols-outlined text-[20px]">tune</span></a><button id="nx" class="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center" type="button"><span class="material-symbols-outlined text-[20px]">close</span></button></div></div><div id="nl" class="flex flex-col gap-2"><div class="shimmer h-16 rounded-xl"></div></div></div>';
    document.body.appendChild(w);const off=()=>w.remove();w.onclick=e=>{if(e.target===w)off()};w.querySelector('#nx').onclick=off;
    const {data:all}=await sb.from('notifications').select('*').order('created_at',{ascending:false}).limit(60);
    const data=(all||[]).filter(n=>!this.hide(n)).slice(0,30);
    const ic={due:'schedule',soon:'event',turn:'savings',confirmed:'check_circle',rejected:'error',payout:'payments',start:'flag',receipt:'receipt_long'};
    w.querySelector('#nl').innerHTML=data.length?data.map((n,i)=>'<a href="'+App.esc(n.link||'#')+'" class="rise press flex gap-3 p-3 rounded-xl '+(n.read?'bg-surface-container-low':'bg-primary-fixed/60')+'" style="--i:'+Math.min(i,8)+'"><span class="material-symbols-outlined text-primary text-[24px]">'+(ic[n.kind]||'notifications')+'</span><div class="min-w-0 flex-1"><p class="font-label-lg text-label-lg">'+App.esc(n.title)+'</p><p class="font-body-sm text-body-sm text-on-surface-variant">'+App.esc(n.body)+'</p><p class="font-label-sm text-label-sm text-outline mt-0.5">'+App.ago(n.created_at)+'</p></div></a>').join(''):'<p class="py-8 text-center font-body-md text-body-md text-on-surface-variant">You have no notifications yet.</p>';
    if((all||[]).some(n=>!n.read)){await sb.from('notifications').update({read:true}).eq('read',false);const d=document.getElementById('dot');if(d)d.classList.add('hidden')}
  },

  // ---- support chat: AI assistant + live chat with the team ----
  chat:[],
  fmt(t){return this.esc(t).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>')},
  openSupport(startMode){
    if(document.getElementById('sup'))return;
    const w=document.createElement('div');w.id='sup';
    w.className='fixed inset-0 z-[85] flex items-end justify-center bg-inverse-surface/40 backdrop-blur-sm fade';
    w.innerHTML='<div class="sheet w-full max-w-md h-[88dvh] bg-surface rounded-t-[28px] shadow-2xl flex flex-col overflow-hidden">'+
      '<div class="flex items-center justify-between gap-3 px-margin pt-4 pb-3 border-b border-outline-variant/50"><div class="flex items-center gap-3"><div class="w-10 h-10 rounded-full bg-primary-container text-on-primary flex items-center justify-center"><span class="material-symbols-outlined text-[22px]">support_agent</span></div><div><p class="font-headline-sm text-headline-sm leading-tight">Frantech Support</p><p id="sSub" class="font-label-sm text-label-sm text-on-surface-variant"></p></div></div><div class="flex items-center gap-1"><button id="sClr" aria-label="Clear chat" class="w-9 h-9 rounded-full text-on-surface-variant flex items-center justify-center" type="button"><span class="material-symbols-outlined text-[20px]">delete_sweep</span></button><button id="sX" aria-label="Close" class="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center" type="button"><span class="material-symbols-outlined text-[20px]">close</span></button></div></div>'+
      '<div class="px-margin pt-3"><button id="sMode" class="press w-full h-11 rounded-full border border-primary text-primary font-label-md text-label-md flex items-center justify-center gap-2" type="button"></button></div>'+
      '<div id="sm" class="flex-1 overflow-y-auto px-margin py-4 flex flex-col gap-2.5"></div>'+
      '<div id="sChips" class="px-margin pb-2 flex flex-wrap gap-2"></div>'+
      '<div class="px-margin pt-2 pb-3 border-t border-outline-variant/50 pb-safe"><div class="flex items-center gap-2"><input id="si" maxlength="600" autocomplete="off" class="flex-1 h-12 px-4 rounded-full bg-surface-container-low text-on-surface text-[16px] outline-none focus:ring-2 focus:ring-primary-container"/><button id="ss" aria-label="Send" class="press w-12 h-12 rounded-full bg-primary-container text-on-primary flex items-center justify-center" type="button"><span class="material-symbols-outlined text-[22px]">send</span></button></div><p id="sNote" class="font-label-sm text-label-sm text-outline text-center mt-2"></p></div></div>';
    document.body.appendChild(w);
    const q=s=>w.querySelector(s),box=q('#sm'),inp=q('#si'),chips=q('#sChips'),mode=q('#sMode'),clr=q('#sClr');
    let live=false,busy=false,timer=null,lastKey='';
    const stop=()=>{clearInterval(timer);timer=null};
    const close=()=>{stop();w.remove()};
    w.onclick=e=>{if(e.target===w)close()};q('#sX').onclick=close;
    const bubble=(role,html)=>{const d=document.createElement('div');d.className=(role==='user'?'self-end rounded-br-md bg-primary-container text-on-primary':'self-start rounded-bl-md bg-surface-container-low text-on-surface')+' max-w-[85%] rounded-2xl px-3.5 py-2 font-body-md text-body-md break-words';d.innerHTML=html;box.appendChild(d);box.scrollTop=box.scrollHeight;return d};
    const hello=()=>bubble('assistant',this.fmt('Hi! I\'m the Frantech assistant. Ask me how groups, payments, receipts, payouts or verification work. If you need a person, tap "Talk to a real person" above.'));
    const showChips=()=>{chips.innerHTML=(!live&&!this.chat.length)?['How do I join a group?','How do I upload my receipt?','When do I get paid?','Why was my receipt rejected?'].map(t=>'<button class="press px-3 py-1.5 rounded-full bg-surface-container-low text-primary font-label-md text-label-md" type="button">'+t+'</button>').join(''):'';chips.querySelectorAll('button').forEach(b=>b.onclick=()=>send(b.textContent))};

    // live chat with the team (messages are saved; admins reply from the admin portal)
    const paintLive=async force=>{
      const {data,error}=await sb.rpc('support_my_messages');
      if(error){if(!lastKey){lastKey='err';box.innerHTML='';bubble('assistant',this.fmt('Live chat is not available right now. Please try again later.'))}return}
      const key=data.length+':'+(data.length?data[data.length-1].id:'');
      if(!force&&key===lastKey)return;lastKey=key;
      box.innerHTML='';
      bubble('assistant',this.fmt('You are now chatting with the Frantech team. Send your message and an admin will reply here. We usually reply within a few hours.'));
      data.forEach(m=>bubble(m.sender==='user'?'user':'assistant',this.fmt(m.body)+'<span class="block font-label-sm text-label-sm opacity-60 mt-0.5">'+(m.sender==='admin'?'Support team · ':'')+this.ago(m.created_at)+'</span>'));
    };
    const sendLive=async text=>{
      busy=true;inp.value='';
      const {error}=await sb.rpc('support_send',{p_body:text});
      if(error)this.toast(error.message,false);
      busy=false;await paintLive(true);
    };

    // AI assistant
    const sendAI=async text=>{
      busy=true;inp.value='';
      this.chat.push({role:'user',content:text});bubble('user',this.fmt(text));showChips();
      const typing=bubble('assistant','<span class="dots text-on-surface-variant"><span></span><span></span><span></span></span>');
      try{
        const {data:{session}}=await sb.auth.getSession();
        const r=await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:JSON.stringify({messages:this.chat.slice(-12)})});
        if(r.status===404)throw new Error('The AI assistant is not set up yet. Tap "Talk to a real person" to reach the team.');
        const j=await r.json().catch(()=>({}));
        if(!r.ok)throw new Error(j.message||'fail');
        this.chat.push({role:'assistant',content:j.reply});typing.innerHTML=this.fmt(j.reply);
      }catch(e){this.chat.pop();typing.className+=' text-error';typing.textContent=e.message&&e.message!=='fail'?e.message:'Sorry, I could not answer right now. Try again, or tap "Talk to a real person".'}
      busy=false;box.scrollTop=box.scrollHeight;
    };
    const send=text=>{text=(text||'').trim();if(!text||busy)return;live?sendLive(text):sendAI(text)};

    const setMode=m=>{
      live=m==='live';stop();lastKey='';box.innerHTML='';
      q('#sSub').textContent=live?'Live chat with our team':'AI assistant · replies in seconds';
      q('#sNote').textContent=live?'Your messages go to the Frantech admins.':'AI can make mistakes. For payment problems, talk to a real person.';
      mode.innerHTML=live?'<span class="material-symbols-outlined text-[20px]">smart_toy</span>Back to AI assistant':'<span class="material-symbols-outlined text-[20px]">support_agent</span>Talk to a real person';
      clr.classList.toggle('hidden',live);inp.placeholder=live?'Message our team…':'Ask a question…';
      if(live){chips.innerHTML='';paintLive(true);timer=setInterval(()=>paintLive(false),4000)}
      else{hello();this.chat.forEach(x=>bubble(x.role,this.fmt(x.content)));showChips()}
    };
    mode.onclick=()=>setMode(live?'ai':'live');
    q('#ss').onclick=()=>send(inp.value);
    inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();send(inp.value)}};
    clr.onclick=()=>{this.chat=[];setMode('ai')};
    setMode(startMode==='live'?'live':'ai');
  },

  // ---- install as an app (PWA) ----
  installNudge(){
    const z=document.getElementById('nudges');
    if(!z||!window.PWA||!PWA.nudge()||document.getElementById('instNudge'))return;
    const d=document.createElement('div');d.id='instNudge';
    d.className='rise flex items-center gap-3 rounded-xl bg-surface-container-lowest p-3.5 shadow-sm';d.style.setProperty('--i',1);
    d.innerHTML='<span class="material-symbols-outlined text-primary text-[26px]">install_mobile</span><div class="flex-1"><p class="font-label-lg text-label-lg">Install Frantech Ajo</p><p class="font-body-sm text-body-sm text-on-surface-variant">Open it from your home screen like any app.</p></div><button id="instGo" class="press px-3 py-1.5 rounded-full bg-primary text-on-primary font-label-md text-label-md" type="button">Install</button><button id="instNo" aria-label="Dismiss" class="text-outline" type="button"><span class="material-symbols-outlined text-[20px]">close</span></button>';
    z.appendChild(d);
    d.querySelector('#instNo').onclick=()=>{localStorage.setItem('frantech_install_dismissed','1');d.remove()};
    d.querySelector('#instGo').onclick=async()=>{const ok=await this.installApp();if(ok)d.remove()};
  },
  async installApp(){
    if(window.PWA&&PWA.standalone){this.toast('Frantech Ajo is already installed.');return true}
    if(window.PWA&&PWA.ev){const r=await PWA.install();if(r==='accepted'){this.toast('Installing Frantech Ajo…');return true}return false}
    this.installHelp();return false;
  },
  installHelp(){
    const ios=window.PWA&&PWA.ios;
    const steps=ios?['Open this page in <strong>Safari</strong> (not inside WhatsApp, Instagram or Facebook).','Tap the <strong>Share</strong> button (square with an arrow).','Scroll down and tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.']
      :['Open this page in <strong>Chrome</strong> (not inside WhatsApp, Instagram or Facebook).','Tap the <strong>⋮ menu</strong> at the top right.','Tap <strong>Install app</strong> (or <strong>Add to Home screen</strong>).'];
    const w=document.createElement('div');w.className='fixed inset-0 z-[90] flex items-end justify-center bg-inverse-surface/40 backdrop-blur-sm fade';
    w.innerHTML='<div class="sheet w-full max-w-md bg-surface-container-lowest rounded-t-[28px] p-margin pb-8 shadow-2xl"><div class="w-12 h-1.5 bg-surface-container-highest rounded-full mx-auto mb-4"></div><div class="flex items-center gap-3 mb-3"><img src="icon-192.png" alt="" class="w-12 h-12 rounded-xl"/><div><h3 class="font-headline-sm text-headline-sm">Install Frantech Ajo</h3><p class="font-body-sm text-body-sm text-on-surface-variant">Add it to your home screen</p></div></div><ol class="flex flex-col gap-2 mb-4">'+steps.map((t,i)=>'<li class="flex gap-3 items-start"><span class="w-6 h-6 shrink-0 rounded-full bg-primary-fixed text-primary flex items-center justify-center font-label-md text-label-md">'+(i+1)+'</span><span class="font-body-md text-body-md">'+t+'</span></li>').join('')+'</ol><button id="ihx" class="press w-full h-12 rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg" type="button">Got it</button><a href="pwa-check.html" class="block text-center mt-3 font-label-md text-label-md text-primary">Still cannot install? Run the install check</a></div>';
    document.body.appendChild(w);const off=()=>w.remove();w.onclick=e=>{if(e.target===w)off()};w.querySelector('#ihx').onclick=off;
  },

  async init({title,active}){
    const hold=()=>new Promise(()=>{});
    const {data:{session}}=await sb.auth.getSession();
    if(!session){location.replace('login.html');return hold()}
    const u=session.user;this.user=u;this.session=session;
    if(bio.enabledFor(u.id)&&sessionStorage.getItem('frantech_unlocked')!=='1'){location.replace('login.html');return hold()}
    // Try with the new columns first; fall back so the app still works before settings-setup.sql has been run
    const cols='full_name,phone,email,kyc_status,kyc_type,kyc_last4,kyc_note,is_admin';
    let {data:p,error:pe}=await sb.from('profiles').select(cols+',avatar_path,notif_prefs').eq('id',u.id).maybeSingle();
    if(pe){({data:p}=await sb.from('profiles').select(cols).eq('id',u.id).maybeSingle())}
    const md=u.user_metadata||{};
    this.profile=Object.assign({full_name:md.full_name||'Member',phone:md.phone||'',email:u.email,kyc_status:'none',is_admin:false,avatar_path:null,notif_prefs:{}},p||{});
    if(!this.profile.notif_prefs)this.profile.notif_prefs={};
    // load every group's custom pay / payout schedule (max 6 seconds so a slow network can never freeze a page)
    await Promise.race([this.loadSched(),new Promise(r=>setTimeout(r,6000))]);
    const name=this.profile.full_name;
    const h=document.getElementById('hdr');
    h.className='fixed top-0 w-full z-40 bg-surface/85 backdrop-blur-xl pt-safe shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)]';
    h.innerHTML='<div class="h-16 px-margin flex items-center justify-between"><div class="flex items-center gap-space-sm min-w-0"><a href="dashboard.html" aria-label="Home" class="shrink-0"><img alt="Fran-Tech" class="h-10 w-auto object-contain" src="'+LOGO+'"/></a><span class="font-label-md text-label-md text-on-surface-variant border-l border-outline-variant pl-3 truncate">'+this.esc(title)+'</span></div><div class="flex items-center gap-space-sm"><button id="bell" aria-label="Notifications" class="relative w-11 h-11 rounded-full flex items-center justify-center text-on-surface-variant hover:text-primary press"><span class="material-symbols-outlined text-[24px]">notifications</span><span id="dot" class="hidden absolute top-2.5 right-2.5 w-2.5 h-2.5 rounded-full bg-error ring-2 ring-surface"></span></button><a id="hdrAv" href="profile.html" aria-label="Profile" class="w-9 h-9 rounded-full overflow-hidden bg-primary-container text-on-primary flex items-center justify-center font-label-lg text-label-lg press">'+this.avatarHTML(this.profile)+'</a></div></div>';
    document.getElementById('bell').onclick=()=>this.openNotifs();
    const verified=this.profile.kyc_status==='verified',adm=this.profile.is_admin;
    const it=(k,href,ic,lb)=>'<a href="'+href+'" data-k="'+k+'" class="press flex flex-col items-center justify-center w-12 h-12 rounded-full transition-colors '+(active===k?'text-primary font-label-md':'text-on-surface-variant hover:text-primary')+'"><span class="material-symbols-outlined text-[24px]"'+(active===k?' style="font-variation-settings:\'FILL\' 1"':'')+'>'+ic+'</span><span class="font-label-sm text-label-sm mt-0.5">'+lb+'</span></a>';
    const plus=adm?['admin.html','admin_panel_settings','Admin',false]:verified?['groups.html','add','Groups',false]:['kyc.html','verified_user','Verify identity',true];
    const n=document.getElementById('nav');
    n.className='fixed bottom-0 w-full z-40 pb-safe pointer-events-none';
    n.innerHTML='<div class="max-w-md mx-auto px-margin pb-space-sm pointer-events-auto"><div class="h-16 rounded-full bg-surface-container-lowest/95 backdrop-blur-xl shadow-[0_10px_25px_-4px_rgba(11,143,69,0.18)] flex items-center justify-around px-space-sm">'+it('home','dashboard.html','home','Home')+it('groups','groups.html','group','Groups')+'<div class="relative flex items-center justify-center"><a href="'+plus[0]+'" aria-label="'+plus[2]+'" class="-top-5 absolute w-14 h-14 rounded-full bg-primary-container text-on-primary flex items-center justify-center shadow-[0_10px_25px_-4px_rgba(11,143,69,0.4)] hover:bg-primary press '+(plus[3]?'pulse-ring':'')+'"><span class="material-symbols-outlined text-[30px]">'+plus[1]+'</span></a></div>'+it('wallet','wallet.html','account_balance_wallet','Wallet')+it('profile','profile.html','person','Profile')+'</div></div>';
    // Floating support button
    if(!document.getElementById('supBtn')){
      const b=document.createElement('button');b.id='supBtn';b.type='button';b.setAttribute('aria-label','Chat with support');
      b.className='press fixed right-4 z-30 w-12 h-12 rounded-full bg-surface-container-lowest text-primary shadow-[0_8px_24px_-4px_rgba(11,143,69,0.35)] flex items-center justify-center';
      b.style.bottom='calc(92px + env(safe-area-inset-bottom,0px))';
      b.innerHTML='<span class="material-symbols-outlined text-[26px]">support_agent</span>';
      b.onclick=()=>this.openSupport();document.body.appendChild(b);
    }
    document.body.classList.remove('invisible');
    (async()=>{try{const k='frantech_rem_'+u.id,day=new Date().toDateString();if(sessionStorage.getItem(k)!==day){await sb.rpc('refresh_my_reminders');sessionStorage.setItem(k,day)}}catch(e){}this.refreshBell()})();
    if(location.hash==='#support')this.openSupport('live');
    if(active==='home'){const go=()=>this.installNudge();window.PWA?go():window.addEventListener('pwa-loaded',go);window.addEventListener('pwa-ready',go)}
    return {user:u,profile:this.profile,session};
  }
};
/* so admin.html can refresh schedules after posting a group */
window.Sched={load:()=>App.loadSched()};
