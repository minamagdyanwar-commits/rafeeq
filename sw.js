/* الرفيق الروحي — service worker (يُولَّد تلقائيًا من tools/build.mjs؛ لا تعدّله يدويًا)
   اسم الكاش = rafeeq-vX.Y-<هاش كل الملفات> فلا يمكن نسيان رفع اللاحقة.
   عند التثبيت: الملف الذي لم يتغيّر (نفس الاسم المهشَّش) يُنسخ من الكاش القديم بدل تنزيله. */
const VER='rafeeq-v6.54.3-e62eb76bd7';
const FILES=["./","./app1.fd40aa14de.css","./app10.5e406585a9.js","./app11.75c77e52b7.js","./app12.9a8d4b5c45.css","./app13.5d5e99c1dc.js","./app14.799996e446.js","./app15.62ed32f989.css","./app16.15c5f10699.js","./app17.6e75c5b621.js","./app18.d86393799a.css","./app19.484d289ffc.js","./app2.bad09c9d7c.css","./app20.c568e7849e.css","./app21.07560bf97c.js","./app22.606222337b.css","./app23.e193816c2d.js","./app24.1ad14f92cd.css","./app25.cf45260cf1.js","./app26.c97f6892b6.css","./app27.84ecfe7972.js","./app28.abf987e6f7.css","./app29.5fd8780923.js","./app3.b2925e71bd.css","./app30.ae109eb4c0.css","./app31.204408aea6.js","./app31.6349098ac5.css","./app32.e41c0e4d67.css","./app33.7266e275e0.css","./app34.30f33ec62d.css","./app35.9bbcf676e2.js","./app35.e5b7a954ef.css","./app36.5fb1737c05.css","./app36.74c1f70090.js","./app37.19723ef28f.js","./app38.62eab1b385.js","./app39.4128e4e2db.css","./app39.8e780aa3dd.js","./app4.ecd8957dcd.css","./app45.eb468b7717.js","./app46.15b27f546d.js","./app46.329b0a57e1.css","./app47.783c1b8a81.js","./app49.ed6122068e.css","./app5.2bc3e2a398.js","./app50.b37f989e54.js","./app50.b7bae4ebbc.css","./app51.a5fb613491.css","./app51.df020f8833.js","./app53.47c6142676.js","./app53.9d2909ea39.css","./app54.d5e0cd4563.js","./app54.f765e9236f.css","./app55.b450e0c6e4.js","./app56.21f9b9ddf8.js","./app56.b4f201f31a.css","./app57.193256e413.js","./app57.5ef863ab08.css","./app58.c4b56a9bbc.js","./app58.d85decf596.css","./app59.8cd9db2560.js","./app59.bb1ad9970c.css","./app6.031ee3e33e.js","./app60.a80a901e66.css","./app61.b9b1f5b2d3.js","./app61.f5ff474fb1.css","./app62.771dfafae4.css","./app7.dff7520e62.css","./app8.7fd92ebc24.js","./app9.99cbd5490a.css","./apple-touch-icon.png","./bg-bearer.jpg","./bg-crown.jpg","./bg-glory.jpg","./bg-holy.jpg","./bg-lamp.jpg","./bg-royal.jpg","./bg-shroud.jpg","./data-atlas.f256a71c6b.js","./data-bgData.8b050226a6.js","./data-bibleData.6767382757.js","./data-bibleNotes.0b1dee6f1b.js","./data-books.363ceb5444.js","./data-ervData.7063836d9e.js","./data-ervHeads.6e154af5e5.js","./data-fathersData.26285256f1.js","./data-hymns.b31b6fa7c4.js","./data-journeys.7ed9f57e73.js","./data-khalwaYear.3ff769bdec.js","./data-study.3de03a542f.js","./data-synData.3a4f25b165.js","./data-xrData.00653fd0ce.js","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./index.html","./manifest.webmanifest","./store-core.95117b743b.js","./store.c26dc1c66d.js"];
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(VER);
  const olds=(await caches.keys()).filter(k=>k.startsWith('rafeeq-')&&k!==VER);
  await Promise.all(FILES.map(async f=>{
    try{
      for(const o of olds){ const h=await (await caches.open(o)).match(f,{ignoreSearch:true}); if(h&&/\.[0-9a-f]{10}\./.test(f)){ await c.put(f,h); return } }
      const r=await fetch(f,{cache:'reload'}); if(r&&r.ok) await c.put(f,r);
    }catch(x){}
  }));
  await self.skipWaiting();
})())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('rafeeq-')&&x!==VER).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET') return;
  const u=new URL(e.request.url);
  const page=e.request.mode==='navigate'||/\/(index\.html|manifest\.webmanifest)?$/.test(u.pathname)||u.pathname.endsWith('manifest.webmanifest');
  if(page&&u.origin===location.origin){
    /* الصفحة والملف التعريفي: الشبكة أولًا (لتظهر النسخة الجديدة فورًا) ثم الذاكرة دون إنترنت */
    e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{ if(r&&r.ok){const cp=r.clone();caches.open(VER).then(c=>c.put(e.request.mode==='navigate'?'./index.html':e.request,cp))} return r })
      .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(h=>h||caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(hit=>{
    if(hit) return hit;
    return fetch(e.request).then(r=>{ if(r&&r.ok&&u.origin===location.origin){const cp=r.clone();caches.open(VER).then(c=>c.put(e.request,cp))} return r })
      .catch(()=>e.request.mode==='navigate'?caches.match('./index.html'):undefined);
  }));
});

/* ===== التنبيه اليومي (v75): خطة ١٤ يومًا تصل من الصفحة وتُحفظ في كاش منفصل (لا يُحذف عند تحديث النسخة) ===== */
const NPLAN='nplan-rafeeq';
self.addEventListener('message',e=>{
  const d=e.data; if(!d||d.type!=='rafeeq-notify-plan') return;
  e.waitUntil(caches.open(NPLAN).then(c=>c.put('plan',new Response(JSON.stringify({plan:d.plan||[]})))));
});
async function dueNotify(){
  const c=await caches.open(NPLAN), r=await c.match('plan'); if(!r) return;
  let st={plan:[],shown:[]}; try{ st=Object.assign(st,await r.json()); }catch(x){}
  const now=Date.now();
  const due=(st.plan||[]).filter(p=>p.at<=now&&now-p.at<18*3600*1000&&!(st.shown||[]).includes(p.tag)).sort((a,b)=>b.at-a.at)[0];
  if(!due) return;
  await self.registration.showNotification(due.title,{body:due.body,tag:due.tag,lang:'ar',dir:'rtl',icon:'icon-192.png',data:{url:'./'}});
  st.shown=(st.shown||[]).concat(due.tag).slice(-30);
  await c.put('plan',new Response(JSON.stringify(st)));
}
self.addEventListener('periodicsync',e=>{ if(e.tag==='rafeeq-daily') e.waitUntil(dueNotify()); });
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{ for(const c of cs){ if('focus' in c) return c.focus(); } return self.clients.openWindow((e.notification.data&&e.notification.data.url)||'./'); }));
});
