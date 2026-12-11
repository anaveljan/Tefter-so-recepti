const V="recepti-v2";
const SHELL=["./","index.html","manifest.webmanifest","icons/icon-192.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const req=e.request;if(req.method!=="GET")return;
  const u=new URL(req.url);
  if(u.hostname==="api.github.com")return;
  const isImg=/\/slike\/[\w-]+\.jpg$/.test(u.pathname)||u.hostname==="fonts.gstatic.com";
  if(isImg){e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(req);if(hit)return hit;const r=await fetch(req);if(r.ok||r.type==="opaque")c.put(req,r.clone());return r}));return}
  if(u.origin===location.origin||u.hostname==="fonts.googleapis.com"){
    e.respondWith(fetch(req).then(r=>{if(r.ok){const k=u.origin===location.origin?new Request(u.origin+u.pathname):req;caches.open(V).then(c=>c.put(k,r.clone()))}return r})
      .catch(()=>caches.match(u.origin===location.origin?u.origin+u.pathname:req).then(h=>h||caches.match("index.html"))))}
});
