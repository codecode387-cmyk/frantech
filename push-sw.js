/* push-sw.js: shows a notification when the server sends a push, even if the app is closed.
   Add this line at the very top of your existing service worker:   importScripts("push-sw.js");  */
self.addEventListener("push",e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(x){d={title:"Frantech Ajo",body:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.title||"Frantech Ajo",{
    body:d.body||"You have a new update.",icon:"icons/icon-192.png",badge:"icons/icon-192.png",
    vibrate:[200,100,200,100,200],requireInteraction:true,tag:String(d.id||Date.now()),data:{url:d.url||"dashboard.html"}}));
});
self.addEventListener("notificationclick",e=>{
  e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||"dashboard.html",self.location.origin).href;
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>{for(const c of l){if("focus" in c){c.navigate(url);return c.focus()}}return clients.openWindow(url)}));
});
