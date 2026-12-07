const CACHE='mhf-v18';
const FILES=['./','./index.html','./data.json','./tafsir.json','./manifest.webmanifest','./icon-192.png','./icon-512.png'].concat(['thmanyahsans-Bold','thmanyahsans-Medium','thmanyahserifdisplay-Black','thmanyahserifdisplay-Bold','thmanyahseriftext-Bold','thmanyahseriftext-Regular'].map(f=>'./fonts/'+f+'.woff2'));
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(m=>m||caches.match('./index.html'))));
});
