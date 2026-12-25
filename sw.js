/* Månedens Verdensoverblik – virker uden internet.
   Sider og scripts hentes friskt, når der er net (så månedens opdatering slår igennem), ellers fra gemt kopi.
   Billeder og skrifttyper vises fra gemt kopi. Månedens billeder findes automatisk i data.js.
   Hæv UDGAVE, når siderne ændres midt på måneden. */
const UDGAVE = 3;
self.window = self;
importScripts("data.js");
const VERSION = "vo-" + VO.pollId + "-levende-" + UDGAVE;
const CORE = [
  "./", "index.html", "salen.html", "stem.html", "spoerg.html", "admin.html", "fotos.html", "metode.html",
  "data.js", "config.js", "ayat.js", "places.js", "link.js", "screen.js", "studio.js", "tal.js",
  "globe.js", "klode.js", "rejse.js", "salen.js", "remote.js",
  "stage.css", "studio.css", "live.css", "remote.css",
  "assets/type.css", "assets/inter.woff2", "assets/inter-translit.woff2", "assets/amiri.woff2",
  "assets/poppins-latin-600-normal.woff2", "assets/poppins-latin-700-normal.woff2", "assets/poppins-latin-800-normal.woff2",
  "assets/supabase.js", "assets/qrcode.js", "assets/geo.js", "assets/land.js", "assets/detaljer.js",
  "assets/jord.js", "assets/hojder.webp", "assets/verden.webp", "assets/verden-lille.webp", "assets/earth-sm.jpg",
  ...["0/0-0","0/0-1","1/0-0","1/0-1","1/0-2","1/0-3","1/1-0","1/1-1","1/1-2","1/1-3"].map(k => "assets/jord/" + k + ".webp"),   // resten gemmes, når storskærmen bruger dem
  ...VO.stories.flatMap(s => ["img/" + s.img, "img/sm/" + s.img])
];
self.addEventListener("install", e=>{
  e.waitUntil(caches.open(VERSION).then(c=>Promise.all(CORE.map(u=>c.add(new Request(u,{cache:"reload"})).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener("activate", e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('vo-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch", e=>{
  const req=e.request; if(req.method!=="GET") return;
  const url=new URL(req.url);
  if(url.hostname.endsWith("supabase.co")) return;               // stemmer og svar altid live
  const isPage = req.mode==="navigate" || /\.(html|js|json|css)$/.test(url.pathname) || url.pathname.endsWith("/");
  if(isPage){
    e.respondWith(fetch(req,{cache:"no-store"}).then(r=>{ if(r.ok){const cp=r.clone(); caches.open(VERSION).then(c=>c.put(req,cp));} return r; })
      .catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||(req.mode==="navigate"?caches.match("index.html"):Response.error()))));
  }else{
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{ if(r.ok||r.type==="opaque"){ const cp=r.clone(); caches.open(VERSION).then(c=>c.put(req,cp)); } return r; })));
  }
});
