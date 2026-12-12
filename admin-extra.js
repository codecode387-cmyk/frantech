/* admin-extra.js: phone-friendly menu + Users + Staff sections for admin.html
   Staff: the owner creates a staff account with email + password. */
(function(){
  const $=id=>document.getElementById(id);
  const esc=s=>App.esc(s==null?'':String(s));
  const ITEMS=[['groups','Groups','groups'],['users','Users','person_search'],['ids','ID checks','badge'],['receipts','Receipts','receipt_long'],['payouts','Payouts','payments'],['chats','Chats','forum'],['staff','Staff','admin_panel_settings']];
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
    const native=document.querySelector('#tabs [data-t="'+(k==='users'||k==='staff'?'groups':k)+'"]');
    if(native)native.click();
    if(k==='users')users();
    if(k==='staff')staff();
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
