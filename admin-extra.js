/* admin-extra.js: phone-friendly menu + Users + Staff sections for admin.html
   Staff: the owner creates a staff account with email + password. */
(function(){
  const $=id=>document.getElementById(id);
  const esc=s=>App.esc(s==null?'':String(s));
  const ITEMS=[['groups','Groups','groups'],['users','Users','person_search'],['ids','ID checks','badge'],['receipts','Receipts','receipt_long'],['payouts','Payouts','payments'],['chats','Chats','forum'],['staff','Staff','admin_panel_settings'],['announce','Announce','campaign'],['remove','Delete user','person_remove'],['history','Payment history','history'],['backup','Download all data','download']];
  window.faPopups=true; // admin tools are built in here, so popups.js must not add them twice
  const card='rounded-xl bg-surface-container-lowest p-space-md shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)]';
  const inp='class="w-full h-12 px-4 rounded-xl bg-surface-container-low text-on-surface font-body-md text-body-md outline-none focus:ring-2 focus:ring-primary-container"';
  let cur=location.hash==='#chats'?'chats':'groups',owner=false,drawer,bar;

  const badge=k=>{const b=document.querySelector('#tabs [data-t="'+k+'"] span');return b?b.textContent.trim():''};
  function paint(){
    if(!bar)return;
    const it=ITEMS.find(x=>x[0]===cur);$('fm-cur').textContent=it?it[1]:'';
    const total=ITEMS.reduce((n,x)=>n+(+badge(x[0])||0),0);
    $('fm-dot').classList.toggle('hidden',!total);
    drawer.querySelectorAll('[data-go]').forEach(b=>{
      const k=b.dataset.go,n=badge(k),on=k===cur;
      b.className='press w-full h-12 px-3 rounded-xl flex items-center gap-3 font-label-lg text-label-lg text-left '+(on?'bg-primary-container text-on-primary':'text-on-surface');
      b.querySelector('.fm-n').innerHTML=n?'<span class="min-w-[20px] h-5 px-1.5 rounded-full bg-error text-on-error font-label-sm text-label-sm flex items-center justify-center">'+n+'</span>':'';
    });
  }
  const open=()=>{paint();drawer.classList.remove('off')},close=()=>drawer.classList.add('off');

  function go(k){
    cur=k;close();
    const native=document.querySelector('#tabs [data-t="'+(['users','staff','announce','remove','history','backup'].includes(k)?'groups':k)+'"]');
    if(native)native.click();
    if(k==='users')users();
    if(k==='staff')staff();
    if(k==='announce')announce();
    if(k==='remove')removeUser();
    if(k==='history'){const b=$('body');b.innerHTML='<div class="flex flex-col gap-3"></div>';FH.render(b.firstChild)}
    if(k==='backup')backupPage();
    paint();window.scrollTo(0,0);
  }

  function mount(){
    const st=document.createElement('style');
    st.textContent='#fm-drawer{transition:opacity .2s}#fm-drawer.off{opacity:0;pointer-events:none}#fm-drawer.off aside{transform:translateX(-100%)}#fm-drawer aside{transition:transform .25s}details>summary{list-style:none}details>summary::-webkit-details-marker{display:none}details[open] .fm-chev{transform:rotate(180deg)}';
    document.head.appendChild(st);
    const tabs=$('tabs');
    bar=document.createElement('div');bar.className='flex items-center gap-3';
    bar.innerHTML='<button id="fm-open" class="press relative h-11 px-4 rounded-full bg-primary-container text-on-primary flex items-center gap-2 font-label-lg text-label-lg shrink-0" type="button"><span class="material-symbols-outlined text-[22px]">menu</span>Menu<span id="fm-dot" class="hidden absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-error ring-2 ring-surface"></span></button><p id="fm-cur" class="font-headline-sm text-headline-sm flex-1 truncate"></p>';
    tabs.parentNode.insertBefore(bar,tabs);
    drawer=document.createElement('div');drawer.id='fm-drawer';drawer.className='off fixed inset-0 z-[85] bg-black/50';
    drawer.innerHTML='<aside class="absolute left-0 top-0 bottom-0 w-[78%] max-w-[320px] bg-surface-container-lowest p-4 flex flex-col gap-1 overflow-y-auto" style="padding-top:calc(16px + env(safe-area-inset-top,0px))"><div class="flex items-center justify-between mb-2"><p class="font-headline-sm text-headline-sm">Admin menu</p><button id="fm-x" class="press w-10 h-10 rounded-full bg-surface-container-low flex items-center justify-center" type="button" aria-label="Close"><span class="material-symbols-outlined">close</span></button></div>'+
      ITEMS.map(([k,l,ic])=>'<button data-go="'+k+'" type="button"><span class="material-symbols-outlined text-[22px]">'+ic+'</span><span class="flex-1">'+l+'</span><span class="fm-n"></span></button>').join('')+
      '<a href="profile.html" class="press mt-auto h-12 px-3 rounded-xl flex items-center gap-3 text-on-surface-variant font-label-lg text-label-lg"><span class="material-symbols-outlined text-[22px]">arrow_back</span>Back to my account</a></aside>';
    document.body.appendChild(drawer);
    $('fm-open').onclick=open;$('fm-x').onclick=close;drawer.onclick=e=>{if(e.target===drawer)close()};
    drawer.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
    tabs.style.display='none';
    sb.rpc('fa_is_owner').then(r=>{owner=r.data===true;paint()},()=>{});
    paint();setInterval(paint,4000);
    if(cur==='chats'){const n=document.querySelector('#tabs [data-t="chats"]');if(n)n.click()}
  }
  const wait=setInterval(()=>{
    let ready=false;
    try{ready=typeof sb!=='undefined'&&typeof App!=='undefined'&&$('tabs')&&$('tabs').querySelector('button')}catch(e){}
    if(ready){clearInterval(wait);try{mount()}catch(e){console.error('admin menu failed',e);const t=$('tabs');if(t)t.style.display=''}}
  },150);

  // ---------------- Users ----------------
  async function users(){
    const body=$('body');
    body.innerHTML='<div class="shimmer h-24 rounded-xl"></div><div class="shimmer h-24 rounded-xl"></div>';
    const {data,error}=await sb.rpc('admin_user_list');
    if(cur!=='users')return;
    if(error){body.innerHTML='<div class="rounded-xl bg-error-container text-on-error-container p-4 font-body-md text-body-md">Run staff-and-details-setup.sql in Supabase first.<br><span class="font-body-sm text-body-sm break-words">'+esc(error.message)+'</span></div>';return}
    body.innerHTML='<input id="uq" '+inp+' placeholder="Search name, phone, email or state"/><p id="uc" class="font-body-sm text-body-sm text-on-surface-variant px-1"></p><div id="ul" class="flex flex-col gap-space-sm"></div>';
    const list=(q)=>{
      q=(q||'').toLowerCase();
      const rows=data.filter(u=>!q||[u.full_name,u.phone,u.email,u.address_state,u.address_city].join(' ').toLowerCase().includes(q));
      $('uc').textContent=rows.length+' member'+(rows.length===1?'':'s');
      $('ul').innerHTML=rows.map(u=>{
        const has=!!u.address_line,em=!!u.emergency_phone;
        const addr=[u.address_line,u.address_city,u.address_state].filter(Boolean).join(', ');
        const map=u.loc_lat!=null?'https://www.google.com/maps?q='+u.loc_lat+','+u.loc_lng:'';
        const row=(ic,l,v)=>'<div class="flex gap-2.5"><span class="material-symbols-outlined text-primary text-[20px] shrink-0">'+ic+'</span><div class="min-w-0"><p class="font-label-sm text-label-sm text-on-surface-variant">'+l+'</p><div class="font-body-md text-body-md break-words">'+v+'</div></div></div>';
        return '<details class="'+card+'"><summary class="flex items-center gap-3 cursor-pointer"><div class="w-11 h-11 rounded-full bg-primary-fixed text-primary flex items-center justify-center font-label-lg text-label-lg shrink-0">'+esc(App.initials(u.full_name||'?'))+'</div><div class="min-w-0 flex-1"><p class="font-label-lg text-label-lg truncate">'+esc(u.full_name||'Member')+'</p><p class="font-body-sm text-body-sm text-on-surface-variant truncate">'+esc(u.phone||u.email||'')+'</p></div>'+
          (has&&em?'<span class="px-2 py-0.5 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm text-label-sm shrink-0">Details</span>':'<span class="px-2 py-0.5 rounded-full bg-error-container text-on-error-container font-label-sm text-label-sm shrink-0">Incomplete</span>')+
          '<span class="material-symbols-outlined text-outline fm-chev">expand_more</span></summary>'+
          '<div class="mt-3 pt-3 border-t border-outline-variant/40 flex flex-col gap-3">'+
          row('call','Phone',u.phone?'<a class="text-primary font-semibold" href="tel:'+esc(u.phone)+'">'+esc(u.phone)+'</a>':'Not given')+
          row('mail','Email',esc(u.email||'-'))+
          row('home','Home address',addr?esc(addr):'<span class="text-error">Not added yet</span>')+
          row('emergency','Emergency contact',em?esc(u.emergency_name||'')+(u.emergency_relation?' ('+esc(u.emergency_relation)+')':'')+'<br><a class="text-primary font-semibold" href="tel:'+esc(u.emergency_phone)+'">'+esc(u.emergency_phone)+'</a>':'<span class="text-error">Not added yet</span>')+
          row('my_location','Last saved location',map?'<a class="text-primary font-semibold underline" target="_blank" rel="noopener" href="'+map+'">Open in Maps</a> <span class="text-on-surface-variant font-body-sm text-body-sm">· '+App.ago(u.loc_updated_at)+'</span>':'Not shared')+
          row('badge','ID status',esc(u.kyc_status||'none'))+
          '<p class="font-body-sm text-body-sm text-outline">Private. Use only for member safety and emergencies.</p></div></details>';
      }).join('')||'<div class="'+card+' text-center py-8 font-body-sm text-body-sm text-on-surface-variant">No members found.</div>';
    };
    $('uq').oninput=e=>list(e.target.value);list('');
  }

  // ---------------- Announcements ----------------
  async function announce(){
    const body=$('body');
    body.innerHTML='<div class="'+card+' flex flex-col gap-3"><p class="font-label-lg text-label-lg">Post an announcement</p><input id="at" '+inp+' maxlength="100" placeholder="Title"/><textarea id="ab" rows="5" maxlength="2000" class="w-full px-4 py-3 rounded-xl bg-surface-container-low text-on-surface" placeholder="Message to all members"></textarea><p id="am" class="font-body-sm text-body-sm text-error break-words"></p><button id="as" class="press h-12 rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg" type="button">Post to all members</button></div><div id="al" class="flex flex-col gap-space-sm"></div>';
    const history=async()=>{
      const {data,error}=await sb.from('announcements').select('id,title').order('created_at',{ascending:false}).limit(10);
      if(cur!=='announce')return;
      if(error){$('am').textContent=error.message;return}
      $('al').innerHTML=data.map(n=>'<div class="'+card+' flex items-center justify-between gap-3"><p class="font-body-md text-body-md break-words min-w-0">'+esc(n.title)+'</p><button data-x="'+esc(n.id)+'" class="text-error font-label-md text-label-md shrink-0" type="button">Delete</button></div>').join('');
      $('al').querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{
        if(!confirm('Delete this announcement?'))return;
        const r=await sb.from('announcements').delete().eq('id',b.dataset.x);
        r.error?App.toast(r.error.message,false):history();
      });
    };
    $('as').onclick=async()=>{
      const t=$('at').value.trim(),m=$('ab').value.trim(),b=$('as');
      if(!t||!m){$('am').textContent='Enter a title and a message.';return}
      b.disabled=true;
      const {error}=await sb.rpc('post_announcement',{p_title:t,p_body:m});
      b.disabled=false;
      if(error){$('am').textContent=error.message;return}
      $('at').value='';$('ab').value='';$('am').textContent='';App.toast('Announcement posted.');history();
    };
    history();
  }

  async function backupPage(){
    const body=$('body');
    const o=await sb.rpc('fa_is_owner');
    if(cur!=='backup')return;
    if(o.data!==true){body.innerHTML='<div class="'+card+'">Only the owner can download all data.</div>';return}
    body.innerHTML='<div class="'+card+' flex flex-col gap-3"><p class="font-body-md text-body-md">Saves user details, ID documents and receipts in one ZIP file. It holds private information, so keep it somewhere locked.</p><button id="bk" class="press h-12 rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg" type="button">Download all data</button><p id="bm" class="font-body-sm text-body-sm break-words"></p></div>';
    $('bk').onclick=async()=>{
      const b=$('bk'),m=$('bm');b.disabled=true;
      try{await FH.backup(t=>m.textContent=t)}catch(e){m.textContent=e.message}
      b.disabled=false;
    };
  }

  // ---------------- Delete user ----------------
  async function removeUser(){
    const body=$('body');
    body.innerHTML='<div class="shimmer h-24 rounded-xl"></div>';
    const {data,error}=await sb.rpc('admin_user_list');
    if(cur!=='remove')return;
    if(error){body.innerHTML='<div class="'+card+' text-error break-words">'+esc(error.message)+'</div>';return}
    body.innerHTML='<p class="font-body-sm text-body-sm text-error">Deleting a user is permanent. Only the owner can do it.</p><input id="dq" '+inp+' placeholder="Search name or email"/><div id="dl" class="flex flex-col gap-space-sm"></div>';
    const list=()=>{
      const q=$('dq').value.toLowerCase();
      const rows=data.filter(u=>u.email&&((u.full_name||'')+' '+u.email).toLowerCase().includes(q));
      $('dl').innerHTML=rows.map(u=>'<div class="'+card+' flex items-center gap-3"><div class="min-w-0 flex-1"><p class="font-label-lg text-label-lg truncate">'+esc(u.full_name||'Member')+'</p><p class="font-body-sm text-body-sm text-on-surface-variant break-words">'+esc(u.email)+'</p></div><button data-u="'+esc(u.email)+'" class="press px-3 py-2 rounded-full bg-error-container text-on-error-container font-label-md text-label-md shrink-0" type="button">Delete</button></div>').join('');
      $('dl').querySelectorAll('[data-u]').forEach(b=>b.onclick=async()=>{
        const email=b.dataset.u;
        if(prompt('Delete '+email+' forever? Type DELETE to confirm.')!=='DELETE')return;
        b.disabled=true;
        const r=await sb.rpc('admin_delete_user',{p_email:email});
        if(r.error){alert(r.error.message);b.disabled=false;return}
        data.splice(data.findIndex(u=>u.email===email),1);list();App.toast('User deleted.');
      });
    };
    $('dq').oninput=list;list();
  }

  // ---------------- Staff (email + password) ----------------
  async function staff(){
    const body=$('body');
    body.innerHTML='<div class="shimmer h-24 rounded-xl"></div>';
    const o=await sb.rpc('fa_is_owner');
    owner=o.data===true||o.data==='true'||(Array.isArray(o.data)&&o.data[0]===true);
    if(cur!=='staff')return;
    if(!owner){body.innerHTML='<div class="'+card+' text-center py-8"><span class="material-symbols-outlined text-outline text-[36px]">lock</span><p class="font-headline-sm text-headline-sm mt-2">Owner only</p><p class="font-body-sm text-body-sm text-on-surface-variant">Only the owner can create or block staff.</p>'+(o.error?'<p class="font-body-sm text-body-sm text-error mt-2 px-4 break-words">Could not check owner: '+esc(o.error.message)+'<br>Run staff-and-details-setup.sql in Supabase.</p>':'')+'</div>';return}
    const {data,error}=await sb.rpc('admin_staff_list');
    if(cur!=='staff')return;
    if(error){body.innerHTML='<div class="rounded-xl bg-error-container text-on-error-container p-4 font-body-md text-body-md">'+esc(error.message)+'</div>';return}
    const chip={owner:'bg-primary-fixed text-primary',active:'bg-secondary-fixed text-on-secondary-fixed',blocked:'bg-error-container text-on-error-container',invited:'bg-surface-container-high text-on-surface-variant'};
    body.innerHTML='<div class="'+card+' flex flex-col gap-3"><p class="font-label-lg text-label-lg">Create a staff account</p><p class="font-body-sm text-body-sm text-on-surface-variant -mt-2">They log in with this email and password and get admin access. Give them the details yourself.</p>'+
      '<input id="sn" '+inp+' placeholder="Full name" autocomplete="off"/>'+
      '<input id="se" type="email" '+inp+' placeholder="staff@gmail.com" autocomplete="off"/>'+
      '<input id="sp" type="text" '+inp+' placeholder="Password (min 8 characters)" autocomplete="new-password"/>'+
      '<p id="sm" class="font-body-sm text-body-sm min-h-[16px] break-words"></p>'+
      '<button id="si" class="press h-12 rounded-full bg-primary-container text-on-primary font-label-lg text-label-lg" type="button">Create staff account</button></div>'+
      (data||[]).map(s=>'<div class="'+card+' flex flex-wrap items-center gap-3"><div class="min-w-0 flex-1 basis-40"><p class="font-label-lg text-label-lg truncate">'+esc(s.full_name||s.email)+'</p><p class="font-body-sm text-body-sm text-on-surface-variant truncate">'+esc(s.email)+'</p></div><span class="px-2.5 py-1 rounded-full font-label-sm text-label-sm font-semibold '+(chip[s.status]||'')+'">'+esc(s.status)+'</span>'+
        (s.kind==='invite'?'<button data-cancel="'+esc(s.email)+'" class="press px-3 py-2 rounded-full bg-surface-container-low text-on-surface-variant font-label-md text-label-md" type="button">Cancel</button>':
         s.status==='owner'?'':'<button data-blk="'+s.user_id+':'+(s.status==='blocked'?0:1)+'" class="press px-3 py-2 rounded-full '+(s.status==='blocked'?'bg-primary-container text-on-primary':'bg-error-container text-on-error-container')+' font-label-md text-label-md" type="button">'+(s.status==='blocked'?'Unblock':'Block')+'</button>')+'</div>').join('');

    $('si').onclick=async()=>{
      const n=$('sn').value.trim(),e=$('se').value.trim().toLowerCase(),p=$('sp').value,msg=$('sm'),b=$('si');
      const say=(t,ok)=>{msg.className='font-body-sm text-body-sm min-h-[16px] break-words '+(ok?'text-secondary':'text-error');msg.textContent=t};
      if(!/^\S+@\S+\.\S+$/.test(e))return say('Enter a valid email.');
      if(p.length<8)return say('Password must be at least 8 characters.');
      b.disabled=true;b.textContent='Creating…';say('');
      try{
        // 1) mark this email as staff (works even before the account exists)
        const inv=await sb.rpc('admin_invite_staff',{p_email:e});
        if(inv.error)throw inv.error;
        // 2) create the login with a separate temporary client so the owner stays logged in
        const lib=window.supabase;
        const url=sb.supabaseUrl||(window.SUPABASE_URL||''),key=sb.supabaseKey||(window.SUPABASE_ANON_KEY||'');
        const tmp=lib.createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'tmp-staff-'+Date.now()}});
        const r=await tmp.auth.signUp({email:e,password:p,options:{data:{full_name:n||e.split('@')[0]}}});
        let existed=false;
        if(r.error){
          if(/already|registered/i.test(r.error.message))existed=true;else throw r.error;
        }else if(r.data&&r.data.user&&Array.isArray(r.data.user.identities)&&r.data.user.identities.length===0){existed=true}
        // 3) give admin access straight away
        let res='pending';
        for(let i=0;i<3&&res!=='ok';i++){
          await new Promise(x=>setTimeout(x,700));
          const m=await sb.rpc('admin_make_staff',{p_email:e,p_name:n||null});
          if(m.error){if(/function .*admin_make_staff/i.test(m.error.message))throw new Error('Run frequency-and-staff.sql in Supabase first.');throw m.error}
          res=m.data;
        }
        if(existed)say('That email already had an account, so its password was NOT changed. It now has admin access.',true);
        else if(r.data&&r.data.session===null&&!existed)say('Account created, but Supabase wants the email confirmed first. Turn off "Confirm email" in Supabase > Authentication > Providers > Email, then try again with a new email.',false);
        else say('Staff account created. Give them the email and password.',true);
        App.toast(existed?'Admin access given.':'Staff account created.');
        setTimeout(()=>{if(cur==='staff')staff()},1800);
      }catch(err){say(err.message||'Could not create staff.');b.disabled=false;b.textContent='Create staff account'}
    };
    body.querySelectorAll('[data-blk]').forEach(b=>b.onclick=async()=>{
      const [id,f]=b.dataset.blk.split(':'),blk=f==='1';
      if(!confirm(blk?'Block this person? They lose admin access immediately.':'Give this person admin access again?'))return;
      const r=await sb.rpc('admin_set_staff_blocked',{p_user:id,p_block:blk});
      r.error?App.toast(r.error.message,false):(App.toast(blk?'Blocked.':'Access restored.'),staff());
    });
    body.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=async()=>{
      const r=await sb.rpc('admin_cancel_invite',{p_email:b.dataset.cancel});
      r.error?App.toast(r.error.message,false):(App.toast('Invite cancelled.'),staff());
    });
  }
})();
/* admin-fix.js: visible group form, loading spinner, full group editing, payer name on receipts */
(function(){
  const $=id=>document.getElementById(id);
  const st=document.createElement('style');
  // The form used to vanish when the error "shake" replaced its entrance animation
  st.textContent='#gf,#gf.rise,#gf.shake{opacity:1!important}[data-pe]{display:none}'+
    '#fx-load{position:fixed;inset:0;z-index:300;background:rgba(0,0,0,.45);display:none;align-items:center;justify-content:center}'+
    '#fx-load i{width:52px;height:52px;border-radius:50%;border:5px solid rgba(255,255,255,.35);border-top-color:#fff;animation:fxs .8s linear infinite}@keyframes fxs{to{transform:rotate(360deg)}}';
  document.head.appendChild(st);
  const fit=document.createElement('style');
  fit.textContent='html,body{max-width:100%;overflow-x:hidden}#body,#body *{min-width:0}#body p,#body h3{overflow-wrap:anywhere}input,select,textarea{max-width:100%;min-width:0}';
  document.head.appendChild(fit);
  const load=document.createElement('div');load.id='fx-load';load.innerHTML='<i role="status" aria-label="Loading"></i>';
  let busy=0,posting=false;
  const paint=()=>load.style.display=(busy>0||posting)?'flex':'none';
  const spin=p=>{busy++;paint();return Promise.resolve(p).finally(()=>{busy--;paint()})};

  const inp='class="w-full h-12 px-4 rounded-xl bg-surface-container-low text-on-surface outline-none focus:ring-2 focus:ring-primary-container disabled:opacity-50"';
  const field=(l,h)=>'<label class="block font-label-md text-label-md">'+l+'<div class="mt-1">'+h+'</div></label>';
  const input=(id,v,extra='')=>'<input id="'+id+'" '+inp+' value="'+App.esc(String(v??''))+'" '+extra+'/>';
  const select=(id,v,opts,extra='')=>'<select id="'+id+'" '+inp+' '+extra+'>'+opts.map(o=>'<option'+(o===v?' selected':'')+'>'+o+'</option>').join('')+'</select>';

  async function edit(id){
    const [g,a,i]=await spin(Promise.all([
      sb.from('groups').select('*').eq('id',id).single(),
      sb.from('group_accounts').select('*').eq('group_id',id).maybeSingle(),
      sb.rpc('groups_info')]));
    if(g.error)return App.toast(g.error.message,false);
    const x=g.data,ac=a.data||{},info=(i.data||[]).find(r=>r.id===id)||{};
    const lock=x.status==='open'?'':'disabled',units=['day','week','month'];
    const w=document.createElement('div');w.className='fixed inset-0 z-[90] bg-black/60 overflow-y-auto p-3';
    w.innerHTML='<div class="max-w-md mx-auto rounded-2xl bg-surface-container-lowest text-on-surface p-4 flex flex-col gap-3">'+
      '<p class="font-headline-sm text-headline-sm">Edit group</p>'+
      (lock?'<p class="font-body-sm text-body-sm text-error">This group has started, so amounts, members and schedule are locked to protect payment records.</p>':'')+
      field('Group name',input('et',x.title))+
      field('About this group','<textarea id="ed" rows="3" class="w-full px-4 py-3 rounded-xl bg-surface-container-low">'+App.esc(info.description||'')+'</textarea>')+
      field('Rules','<textarea id="er" rows="3" class="w-full px-4 py-3 rounded-xl bg-surface-container-low">'+App.esc(info.rules||'')+'</textarea>')+
      field('Category',select('ec',x.category,['family','business','land','education','travel','other']))+
      field('Contribution amount (₦)',input('ea',x.contribution_amount,'inputmode="numeric" '+lock))+
      field('Members pay every','<div class="grid grid-cols-2 gap-2">'+input('en',x.pay_every||1,'inputmode="numeric" '+lock)+select('eu',x.pay_unit||'week',units,lock)+'</div>')+
      field('Number of members',input('em',x.max_members,'inputmode="numeric" '+lock))+
      field('A member is paid out every','<div class="grid grid-cols-2 gap-2">'+input('pn',x.payout_every||1,'inputmode="numeric" '+lock)+select('pu',x.payout_unit||'week',units,lock)+'</div>')+
      field('Amount each member receives (₦)',input('ep',info.payout_amount||App.pot(x),'inputmode="numeric" '+(x.status==='completed'?'disabled':'')))+
      field('Bank',input('eb',ac.bank_name,'list="banks"'))+
      field('Account number',input('eac',ac.account_number,'inputmode="numeric" maxlength="10"'))+
      field('Account name',input('ean',ac.account_name))+
      '<p id="ee" class="font-body-sm text-body-sm text-error"></p>'+
      '<div class="grid grid-cols-2 gap-2"><button id="ex" type="button" class="h-12 rounded-full bg-surface-container-high">Cancel</button><button id="es" type="button" class="h-12 rounded-full bg-primary-container text-on-primary">Save changes</button></div></div>';
    document.body.appendChild(w);
    $('ex').onclick=()=>w.remove();
    $('es').onclick=async()=>{
      const v=k=>$(k).value.trim(),n=k=>+v(k).replace(/,/g,''),bad=t=>$('ee').textContent=t;
      if(v('et').length<3)return bad('Enter a group name.');
      if(v('ed').length<10)return bad('Write a short description.');
      if(!(n('ea')>0&&n('ep')>0))return bad('Enter valid amounts.');
      if(!(n('em')>=2&&n('em')<=60))return bad('Members must be between 2 and 60.');
      if(!(n('en')>0&&n('pn')>0))return bad('Enter valid schedule numbers.');
      const days={day:1,week:7,month:30};
      if(n('pn')*days[v('pu')]<n('en')*days[v('eu')])return bad('A member cannot be paid more often than members pay in.');
      if(!/^\d{10}$/.test(v('eac')))return bad('Account number must be 10 digits.');
      $('es').disabled=true;bad('');
      let r=await spin(sb.rpc('admin_update_group',{p_group:id,p_title:v('et'),p_category:v('ec'),p_amount:n('ea'),p_members:n('em'),p_every:n('en'),p_unit:v('eu'),p_pevery:n('pn'),p_punit:v('pu'),p_bank:v('eb'),p_acct:v('eac'),p_acct_name:v('ean')}));
      if(!r.error&&(v('ed')!==(info.description||'')||v('er')!==(info.rules||'')))
        r=await spin(sb.rpc('publish_group',{p_group:id,p_description:v('ed'),p_rules:v('er'),p_payout:n('ep')}));
      else if(!r.error&&n('ep')!==+info.payout_amount&&x.status!=='completed')
        r=await spin(sb.rpc('admin_set_payout',{p_group:id,p_amount:n('ep')}));
      if(r.error){$('es').disabled=false;return bad(r.error.message)}
      App.toast('Group updated.');setTimeout(()=>location.reload(),700);
    };
  }

  // ---- sort the Groups page by payment schedule, with a status filter ----
  const KINDS=['Daily payment','Weekly payment','Every 2 weeks','Monthly payment','Other schedules'];
  let fStat='all',fKind='all',arranging=false;
  const kindOf=g=>{
    const u=g.pay_unit||(g.frequency==='monthly'?'month':'week'),n=g.pay_every||1;
    if(n===1)return u==='day'?KINDS[0]:u==='week'?KINDS[1]:KINDS[3];
    return n===2&&u==='week'?KINDS[2]:KINDS[4];
  };
  async function arrange(){
    const body=$('body');
    if(arranging||body.querySelector('#fx-bar')||!body.querySelector('[data-mem]'))return;
    arranging=true;
    const {data,error}=await sb.from('groups').select('*');
    arranging=false;
    if(error||body.querySelector('#fx-bar'))return;
    const items=[...body.querySelectorAll('[data-mem]')].map(m=>({el:m.closest('#body > div'),g:data.find(x=>x.id===m.dataset.mem)})).filter(x=>x.el&&x.g);
    if(!items.length)return;
    const bar=document.createElement('div');bar.id='fx-bar';bar.className='flex flex-col gap-2';
    const list=document.createElement('div');list.className='flex flex-col gap-space-sm';
    KINDS.forEach(k=>{
      const mine=items.filter(x=>kindOf(x.g)===k);if(!mine.length)return;
      const sec=document.createElement('section');sec.dataset.kind=k;sec.className='flex flex-col gap-space-sm';
      sec.innerHTML='<h2 class="font-headline-sm text-headline-sm pt-2">'+k+'</h2>';
      mine.forEach(x=>{x.el.dataset.stat=x.g.status;sec.appendChild(x.el)});
      list.appendChild(sec);
    });
    const none=document.createElement('p');none.className='text-center py-6 text-on-surface-variant';none.textContent='No groups match this filter.';
    list.appendChild(none);
    function apply(){
      let total=0;
      list.querySelectorAll('section').forEach(sec=>{
        let shown=0;
        sec.querySelectorAll('[data-stat]').forEach(c=>{const ok=(fStat==='all'||c.dataset.stat===fStat);c.style.display=ok?'':'none';if(ok)shown++});
        const on=(fKind==='all'||fKind===sec.dataset.kind)&&shown;
        sec.style.display=on?'':'none';if(on)total+=shown;
      });
      none.style.display=total?'none':'';
      chips();
    }
    function chips(){
      const row=(opts,cur,set)=>{
        const d=document.createElement('div');d.className='flex flex-wrap gap-2';
        opts.forEach(([v,l,n])=>{
          const b=document.createElement('button');b.type='button';b.textContent=l+' ('+n+')';
          b.className='press px-3.5 py-2 rounded-full font-label-md text-label-md '+(cur===v?'bg-primary text-on-primary':'bg-surface-container-low text-on-surface-variant');
          b.onclick=()=>{set(v);apply()};d.appendChild(b);
        });
        return d;
      };
      const st=v=>items.filter(x=>x.g.status===v).length;
      bar.replaceChildren(
        row([['all','All',items.length],['active','Running',st('active')],['open','Open',st('open')],['completed','Completed',st('completed')]],fStat,v=>fStat=v),
        row([['all','All payments',items.length],...KINDS.map(k=>[k,k,items.filter(x=>kindOf(x.g)===k).length]).filter(x=>x[2])],fKind,v=>fKind=v));
    }
    body.append(bar,list);
    if(fKind!=='all'&&!items.some(x=>kindOf(x.g)===fKind))fKind='all';
    apply();
  }

  let names=null,lastErr='';
  async function enhance(){
    const s=$('gs');posting=!!(s&&s.disabled);paint();
    const e=($('ge')||{}).textContent||'';
    if(e&&e!==lastErr)App.toast(e,false);
    lastErr=e;
    document.querySelectorAll('#body [data-mem]:not([data-fx])').forEach(m=>{
      m.dataset.fx=1;
      const b=document.createElement('button');b.type='button';b.textContent='Edit group';
      b.className='press px-3.5 py-2 rounded-full bg-surface-container-high font-label-md text-label-md';
      b.onclick=()=>edit(m.dataset.mem);m.after(b);
    });
    arrange();
    const views=document.querySelectorAll('#body [data-view]:not([data-fx])');
    if(!views.length)return;
    views.forEach(b=>b.dataset.fx=1);
    names=names||sb.from('contributions').select('id,payer_name');
    const {data}=await names;
    views.forEach(b=>{
      const c=(data||[]).find(x=>x.id===b.dataset.view);
      if(c&&c.payer_name){const p=document.createElement('p');p.className='font-label-md text-label-md';p.textContent='Name on payment: '+c.payer_name;b.nextElementSibling.appendChild(p)}
    });
  }

  const wait=setInterval(()=>{
    if(typeof sb==='undefined'||typeof App==='undefined'||!$('body'))return;
    clearInterval(wait);
    document.body.appendChild(load);
    const rpc=sb.rpc.bind(sb),slow=['start_group','review_receipt','review_kyc','mark_payout_sent'];
    sb.rpc=(n,a)=>slow.includes(n)?spin(rpc(n,a)):rpc(n,a);
    if(!$('body').children.length)$('body').innerHTML='<div class="shimmer h-24 rounded-xl"></div><div class="shimmer h-24 rounded-xl"></div>';
    new MutationObserver(enhance).observe($('body'),{subtree:true,childList:true,attributes:true,attributeFilter:['disabled']});
    enhance();
  },50);
})();
