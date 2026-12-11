/* push.js: turns on phone notifications that arrive even when the app is closed */
(function(){
  const PUB="BBf0UUY6Crq0UzG_wjPNTBgcDbJkPLP5HnPq6o52EGXr2AZi7pQDZGz2OcLfYsrH1_p19AnmqmQxDiN7itUin3g";
  const key=s=>{const r=(s+"=".repeat((4-s.length%4)%4)).replace(/-/g,"+").replace(/_/g,"/"),a=atob(r);return Uint8Array.from(a,c=>c.charCodeAt(0))};
  const ok=()=>"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window;
  async function save(sub){
    const j=sub.toJSON(),{data:{session}}=await sb.auth.getSession();
    if(!session)return;
    const {error}=await sb.from("push_subscriptions").upsert({user_id:session.user.id,endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth},{onConflict:"endpoint"});
    if(error)throw error;
  }
  async function sync(){
    const reg=await navigator.serviceWorker.ready;
    let sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key(PUB)});
    await save(sub);return true;
  }
  window.FranPush={
    supported:ok,
    async enable(){
      if(!ok())throw new Error("Push is not supported on this browser. On iPhone, install the app to the home screen first.");
      if(Notification.permission==="denied")throw new Error("Notifications are blocked. Allow them in your phone settings for this app.");
      const p=await Notification.requestPermission();
      if(p!=="granted")throw new Error("Notifications were not allowed.");
      return sync();
    }
  };
  // already allowed before? quietly keep this phone registered
  if(ok()&&Notification.permission==="granted"){
    const t=setInterval(()=>{if(typeof sb!=="undefined"){clearInterval(t);sync().catch(()=>{})}},300);
  }
})();
