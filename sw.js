// Eerst het netwerk, bij geen of traag internet (3 s) de laatst bewaarde versie. Alleen de eigen map.
const VERSIE='gent-1', LETTERS='gent-letters';
const BESTANDEN=['./','./index.html','./data.enc','./manifest.webmanifest','./icon-180.png','./icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSIE).then(c=>c.addAll(BESTANDEN.map(b=>new Request(b,{cache:'reload'})))).then(()=>self.skipWaiting())));
// op ditzelfde adres staan ook andere apps: alleen eigen oude versies opruimen
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('gent-')&&k!==VERSIE&&k!==LETTERS).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){
    e.respondWith(caches.open(LETTERS).then(async c=>{const h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.ok||r.type==='opaque')await c.put(e.request,r.clone()).catch(()=>{});return r}));
    return;
  }
  if(u.origin!==location.origin)return;
  const net=fetch(e.request).then(async r=>{if(r.ok){const k=r.clone();await (await caches.open(VERSIE)).put(e.request,k).catch(()=>{})}return r});
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{
    const r=await Promise.race([net.catch(()=>null),new Promise(z=>setTimeout(z,3000,null))]);
    if(r&&r.ok)return r;
    const c=await caches.open(VERSIE);
    return await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?await c.match('./index.html'):null)||r||net.catch(()=>Response.error());
  })());
});
