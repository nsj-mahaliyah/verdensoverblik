/* Månedens Verdensoverblik – virker uden internet.
   HTML/JS hentes friskt når der er net (så månedens opdatering slår igennem), ellers fra gemt kopi.
   Billeder og skrifttyper gemmes og vises fra gemt kopi. */
const VERSION = "vo-2026-12-v5";
const CORE = [
  "studio.css",
  "studio.js",
  "fotos.html",
  "assets/poppins-latin-800-normal.woff2",
  "assets/poppins-latin-700-normal.woff2",
  "assets/type.css",
  "assets/qrcode.js",
  "assets/amiri.woff2",
  "assets/poppins-latin-600-normal.woff2",
  "assets/supabase.js",
  "assets/inter.woff2",
  "stage.css",
  "remote.css",
  "remote.js",
  "screen.js",
  "link.js",
  "places.js",
  "admin.html",
  "./",
  "index.html",
  "data.js",
  "config.js",
  "data.js?v=20261223c",
  "config.js?v=20261223b",
  "stem.html",
  "spoerg.html",
  "globe.js",
  "metode.html",
  "assets/geo.js",
  "assets/land.js",
  "assets/earth.jpg",
  "assets/earth-sm.jpg",
  "assets/relief.jpg",
  "img/dec-palaestina-2027.jpg",
  "img/sm/dec-palaestina-2027.jpg",
  "img/dec-libanon-unifil.jpg",
  "img/sm/dec-libanon-unifil.jpg",
  "img/dec-iran-rettigheder.jpg",
  "img/sm/dec-iran-rettigheder.jpg",
  "img/dec-sudan-flugt.jpg",
  "img/sm/dec-sudan-flugt.jpg",
  "img/dec-ukraine-boern.jpg",
  "img/sm/dec-ukraine-boern.jpg",
  "img/dec-kenya-ebola.jpg",
  "img/sm/dec-kenya-ebola.jpg",
  "img/dec-letland.jpg",
  "img/sm/dec-letland.jpg",
  "img/dec-offentlig-saldo.jpg",
  "img/sm/dec-offentlig-saldo.jpg",
  "img/dec-boliglisten.jpg",
  "img/sm/dec-boliglisten.jpg",
  "img/dec-skoleloeft.jpg",
  "img/sm/dec-skoleloeft.jpg",
  "img/dec-akutteam.jpg",
  "img/sm/dec-akutteam.jpg",
  "img/dec-hilleroed-sms.jpg",
  "img/sm/dec-hilleroed-sms.jpg",
  "img/dec-usa-iran.jpg",
  "img/sm/dec-usa-iran.jpg",
  "img/dec-usa-fond.jpg",
  "img/sm/dec-usa-fond.jpg",
  "img/dec-usa-banker.jpg",
  "img/sm/dec-usa-banker.jpg",
  "img/dec-kina-chip.jpg",
  "img/sm/dec-kina-chip.jpg",
  "img/dec-kina-mineraler.jpg",
  "img/sm/dec-kina-mineraler.jpg",
  "img/dec-kina-parkinson.jpg",
  "img/sm/dec-kina-parkinson.jpg"
];
self.addEventListener("install", e=>{
  e.waitUntil(caches.open(VERSION).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate", e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('vo-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch", e=>{
  const req=e.request; if(req.method!=="GET") return;
  const url=new URL(req.url);
  if(url.hostname.endsWith("supabase.co")) return;               // stemmer altid live
  const isPage = req.mode==="navigate" || /\.(html|js|json|css)$/.test(url.pathname) || url.pathname.endsWith("/");
  if(isPage){
    e.respondWith(fetch(req,{cache:"no-store"}).then(r=>{ if(r.ok){const cp=r.clone(); caches.open(VERSION).then(c=>c.put(req,cp));} return r; })
      .catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||(req.mode==="navigate"?caches.match("index.html"):Response.error()))));
  }else{
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{ if(r.ok||r.type==="opaque"){ const cp=r.clone(); caches.open(VERSION).then(c=>c.put(req,cp)); } return r; })));
  }
});
