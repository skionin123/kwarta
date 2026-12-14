/* Kwarta service worker: works offline after the first visit. */
const V='kwarta-v17',VV='kwarta-vendor-v1';
const SHELL=['./','index.html','app.css','app.js','parse.js','icons.js','manifest.webmanifest','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==VV).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(u.pathname.includes('/vendor/')){ // big OCR files: cache after first use
    e.respondWith(caches.open(VV).then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(n=>{if(n.ok)c.put(e.request,n.clone());return n}))));return;
  }
  // app files: get the newest copy when online, fall back to the saved copy when offline or slow
  e.respondWith(caches.open(V).then(c=>{
    const net=fetch(e.request,{cache:'no-cache'}).then(n=>{if(n.ok)c.put(e.request,n.clone());return n});
    const slow=new Promise(res=>setTimeout(res,4000)).then(()=>c.match(e.request,{ignoreSearch:true}));
    return Promise.race([net.catch(()=>c.match(e.request,{ignoreSearch:true}).then(r=>r||c.match('index.html'))),slow.then(r=>r||net)]);
  }));
});
