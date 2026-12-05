const V='mhf-v5';
const FILES=['./','index.html','data.json','manifest.webmanifest','icon-192.png','icon-512.png','fonts/thmanyahsans-Bold.woff2','fonts/thmanyahsans-Medium.woff2','fonts/thmanyahserifdisplay-Black.woff2','fonts/thmanyahserifdisplay-Bold.woff2','fonts/thmanyahseriftext-Bold.woff2','fonts/thmanyahseriftext-Regular.woff2'];
const EXT=/^(fonts\.googleapis\.com|fonts\.gstatic\.com)$/;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>c.add(f).catch(()=>0)))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
/* online: fetch the newest and refresh the cache (also the Amiri Quran font from Google Fonts, kept for offline); offline: serve the cache */
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url),ext=EXT.test(u.hostname);
  if(!ext&&u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r&&(r.ok||r.type==='opaque')){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:!ext}).then(m=>m||(ext?Response.error():caches.match('index.html')))));
});
