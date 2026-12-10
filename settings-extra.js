/* settings-extra.js: saves address + emergency details for good (no GPS gate), loads them back on refresh */
(function(){
  const $=id=>document.getElementById(id);
  const cls='w-full h-12 px-4 rounded-xl bg-surface-container-low text-on-surface font-body-md text-body-md outline-none focus:ring-2 focus:ring-primary-container';
  const one=d=>Array.isArray(d)?(d[0]||{}):(d||{});
  const wait=setInterval(()=>{
    if(window.sb&&window.App&&$('addrBtn')&&$('st')&&$('st').options.length>1&&$('addrErr')){clearInterval(wait);init()}
  },150);

  async function init(){
    // swap the old button for a plain Save button (cloning removes any old click handler)
    const old=$('addrBtn'),btn=old.cloneNode(false);
    btn.id='addrBtn';btn.type='button';btn.className=old.className;
    btn.innerHTML='<span class="material-symbols-outlined text-[20px]">save</span><span id="addrBtnT">Save my details</span>';
    old.replaceWith(btn);
    const sec=$('address');
    const note=sec.querySelector('.rounded-lg.bg-surface-container-low.p-3.flex.gap-2');if(note)note.remove();
    const sub=sec.querySelector('h2 + p');if(sub)sub.textContent='Saved to your account. It stays here until you change it.';

    $('addrErr').insertAdjacentHTML('beforebegin',
      '<p class="font-label-lg text-label-lg pt-1">Emergency contact</p>'+
      '<div class="grid grid-cols-2 gap-3"><div><label class="font-label-md text-label-md block mb-1" for="en">Name</label><input id="en" class="'+cls+'" placeholder="e.g. Ngozi Okafor" autocomplete="off"/></div>'+
      '<div><label class="font-label-md text-label-md block mb-1" for="er">Relationship</label><input id="er" class="'+cls+'" placeholder="e.g. Sister" autocomplete="off"/></div></div>'+
      '<div><label class="font-label-md text-label-md block mb-1" for="ep">Phone number</label><input id="ep" type="tel" class="'+cls+'" placeholder="0803 123 4567" autocomplete="off"/></div>'+
      '<label class="flex gap-2.5 items-start rounded-lg bg-surface-container-low p-3"><input id="lc" type="checkbox" class="mt-1 w-5 h-5 accent-[#0B8F45] shrink-0"/><span class="font-body-sm text-body-sm text-on-surface-variant"><strong class="text-on-surface">Share my current location for emergencies.</strong> Only Frantech Ajo admins can see it, and only to reach you or your emergency contact. Tick it, then Save while you are at home.</span></label>'+
      '<p id="locInfo" class="font-body-sm text-body-sm text-on-surface-variant"></p>');

    // delete account
    sec.insertAdjacentHTML('afterend','<section class="rounded-xl bg-surface-container-lowest p-space-md shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)]"><h2 class="font-headline-sm text-headline-sm">Delete account</h2><p class="font-body-sm text-body-sm text-on-surface-variant mb-3">This removes your account and saved details. It cannot be undone.</p><button id="delAcc" class="press w-full h-12 rounded-full bg-error-container text-on-error-container font-label-lg text-label-lg" type="button">Delete my account</button></section>');

    const chip=on=>{$('addrChip').innerHTML=on?'<span class="px-2.5 py-1 rounded-full bg-secondary-fixed text-on-secondary-fixed font-label-sm text-label-sm font-semibold flex items-center gap-1"><span class="material-symbols-outlined text-[14px]" style="font-variation-settings:\'FILL\' 1">check_circle</span>Saved</span>':'<span class="px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm font-semibold">Not saved</span>'};
    const locTxt=d=>{$('locInfo').textContent=d&&d.loc_lat!=null?'Location saved '+App.ago(d.loc_updated_at)+'.':''};

    // load what was saved
    const {data,error}=await sb.rpc('get_my_details');
    if(error){$('addrErr').textContent='Could not load saved details. Run staff-and-details-setup.sql in Supabase. ('+error.message+')'}
    const d=one(data);
    if(d.address_line){$('ad').value=d.address_line;$('ct').value=d.address_city||'';$('st').value=d.address_state||''}
    $('en').value=d.emergency_name||'';$('er').value=d.emergency_relation||'';$('ep').value=d.emergency_phone||'';
    chip(!!d.address_line);locTxt(d);

    const bad=t=>{$('addrErr').textContent=t;sec.classList.remove('shake');void sec.offsetWidth;sec.classList.add('shake')};
    btn.onclick=async()=>{
      $('addrErr').textContent='';
      const line=$('ad').value.trim(),city=$('ct').value.trim(),state=$('st').value,en=$('en').value.trim(),er=$('er').value.trim(),ep=$('ep').value.trim();
      if(line.length<5)return bad('Enter your street address.');
      if(city.length<2)return bad('Enter your city or area.');
      if(!state)return bad('Select your state.');
      if(en.length<2)return bad('Enter your emergency contact name.');
      if(er.length<2)return bad('Enter how they are related to you.');
      if(!/^(\+?234|0)\d{10}$/.test(ep.replace(/[\s-]/g,'')))return bad('Enter a valid Nigerian phone number for your emergency contact.');
      btn.disabled=true;btn.querySelector('span:last-child').textContent='Saving…';
      let lat=null,lng=null;
      if($('lc').checked&&navigator.geolocation){
        try{const p=await new Promise((ok,no)=>navigator.geolocation.getCurrentPosition(ok,no,{enableHighAccuracy:true,timeout:15000,maximumAge:0}));
          lat=Math.round(p.coords.latitude*1e5)/1e5;lng=Math.round(p.coords.longitude*1e5)/1e5}
        catch(e){App.toast('Location was not shared, but your details are being saved.',false)}
      }
      const r=await sb.rpc('save_my_details',{p_line:line,p_city:city,p_state:state,p_em_name:en,p_em_phone:ep,p_em_rel:er,p_lat:lat,p_lng:lng});
      btn.disabled=false;btn.querySelector('span:last-child').textContent='Save my details';
      if(r.error)return bad('Could not save: '+r.error.message);
      chip(true);App.toast('Details saved. They will stay until you change them.');
      const g=await sb.rpc('get_my_details');locTxt(one(g.data));$('lc').checked=false;
    };

    $('delAcc').onclick=async()=>{
      if(prompt('To delete your account type DELETE')!=='DELETE')return;
      const r=await sb.rpc('delete_my_account');
      if(r.error)return App.toast('Could not delete: '+r.error.message,false);
      await sb.auth.signOut();try{bio.clear()}catch(e){}location.href='index.html';
    };
  }
})();
