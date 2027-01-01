/* الرفيق الروحي — service worker (يُولَّد تلقائيًا من tools/build.mjs؛ لا تعدّله يدويًا)
   اسم الكاش = rafeeq-vX.Y-<هاش كل الملفات> فلا يمكن نسيان رفع اللاحقة.
   عند التثبيت: الملف الذي لم يتغيّر (نفس الاسم المهشَّش) يُنسخ من الكاش القديم بدل تنزيله. */
const VER='rafeeq-v6.63.1-3f692d64bb';
const FILES=["./","./app1.b89b44d7ac.css","./app10.5e406585a9.js","./app11.75c77e52b7.js","./app12.0434c2ed8f.css","./app13.ce80f870a6.js","./app14.644119c751.js","./app15.f73bb85d69.css","./app16.9b752ca72d.js","./app17.c1a11452b6.js","./app18.83b623662f.css","./app19.a73bf184be.js","./app2.54be35ba03.css","./app20.e9549e35af.css","./app21.2779cba062.js","./app22.f3647c802a.css","./app23.a9d06470c0.js","./app24.b848ca1095.css","./app25.35204902ec.js","./app26.3b3bdec96d.css","./app27.7f5462b78d.js","./app28.0d517ea497.css","./app29.54f17de114.js","./app3.7aa86b4c0d.css","./app30.7fc4eb5047.css","./app31.92fac631a1.js","./app31.a934e1cc38.css","./app32.d503853cd4.css","./app33.70be288242.css","./app34.58b7be6547.css","./app35.6805f4f539.js","./app35.9456d7a138.css","./app36.aa0537cab9.js","./app36.d9ba5d463a.css","./app37.db08da9dd5.js","./app38.e35d856f2f.js","./app39.535d437384.css","./app39.d823a1a615.js","./app4.f185187a9b.css","./app45.b53a0871c7.js","./app46.894d718069.css","./app46.945f74b09b.js","./app47.4544820f57.js","./app49.0191c10037.css","./app5.3cfda005b6.js","./app50.2cdf9981c2.css","./app50.e9680c675a.js","./app51.44a0f51ccc.js","./app51.a73d0561ad.css","./app53.8e1e7c3d2c.css","./app53.92982bccc0.js","./app54.1d5b43f8a5.css","./app54.b90c4e8d73.js","./app55.a9f6e50d7b.js","./app56.81bd1f174c.js","./app56.afd0b798e0.css","./app57.27d524fc19.js","./app57.7c55aa201f.css","./app58.1157e4458c.css","./app58.20bf036d1a.js","./app59.16fba8c915.js","./app59.fbb1cb0c45.css","./app6.75a099075c.js","./app60.cecfcfb9f7.css","./app61.35e3a0ab34.js","./app61.4a7acf424a.css","./app62.a011373957.css","./app7.87be3efc9e.css","./app8.7fd92ebc24.js","./app9.2eaed645e4.css","./apple-touch-icon.png","./bg-bearer.jpg","./bg-crown.jpg","./bg-glory.jpg","./bg-holy.jpg","./bg-lamp.jpg","./bg-royal.jpg","./bg-shroud.jpg","./data-atlas.94b958f0b3.js","./data-bgData.8b050226a6.js","./data-bibleData.d68e9d5cf8.js","./data-bibleNotes.3871901269.js","./data-books.8bf8c9c7d7.js","./data-ervData.7063836d9e.js","./data-ervHeads.6e154af5e5.js","./data-fathersData.26285256f1.js","./data-hymns.d1b36fb63f.js","./data-journeys.29d7a6c8cb.js","./data-khalwaYear.3ff769bdec.js","./data-study.ee8210f0fb.js","./data-synData.3801ef791a.js","./data-xrData.f82d42b4be.js","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./index.html","./manifest.webmanifest","./store-core.7145bed243.js","./store.9a7e36b062.js"];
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
