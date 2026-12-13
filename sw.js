const C='expenses-aud-v5';
const V='10.12.2';
const SDK=['app','firestore'].map(n=>`https://www.gstatic.com/firebasejs/${V}/firebase-${n}.js`);
const FILES=['./','index.html','app.js','config.js','manifest.json','icon-180.png','icon-512.png',...SDK];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  // Never touch Firebase network traffic (Firestore/Auth handle their own offline cache)
  const own=u.origin===location.origin, sdk=u.href.startsWith('https://www.gstatic.com/firebasejs/');
  if(!own&&!sdk)return;
  if(sdk){e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));return}
  // Own files: show cached copy instantly, refresh it in the background (updates show next open)
  e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>{
    const net=fetch(e.request).then(res=>{if(res.ok)c.put(e.request,res.clone());return res}).catch(()=>r||c.match('index.html'));
    return r||net;
  })));
});
