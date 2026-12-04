// الكتابة باليد (القلم) على صفحات كتب البابا شنوده في الرحلات: الأداة، الرسم بقلم/فأرة، الإصبع لا يرسم، الحفظ وإعادة التحميل، التراجع والممحاة والمسح، التباين، كل التصاميم × الوضعين × ٣٩٠/٣٦٠/٧٦٨
// node tools/qa/ink.mjs [تصاميم] [dark|light] [--shots]   (FP=130 لخط كبير)
import {mkdirSync} from 'node:fs';
const PW=process.env.PW||'/opt/node-tools/node_modules/playwright/index.mjs';
const { chromium }=await import(PW);
import {serve} from './serve.mjs';
const PORT=+process.env.PORT||8777,BASE=process.env.BASE||`http://localhost:${PORT}`;
const srv=process.env.BASE?null:await serve(PORT);
const b=await chromium.launch({executablePath:process.env.CHROME||'/opt/pw-browsers/chromium'});
const ALL=['bearer','church','classic','cross','crown','glory','holy','lamp','qalaya','royal','shroud'];
const arg=process.argv.slice(2).filter(x=>!x.startsWith('--'));
const DES=arg[0]&&!['dark','light'].includes(arg[0])?arg[0].split(','):ALL;
const MODES=arg.includes('dark')?['dark']:arg.includes('light')?['light']:['dark','light'];
const SHOTS=process.argv.includes('--shots');if(SHOTS)mkdirSync('tools/qa/reports/ink',{recursive:true});
let fail=0;const say=(ok,m)=>{if(!ok)fail++;if(!ok||process.env.V)console.log((ok?'ok   ':'FAIL ')+m)};
const lum=c=>{const f=x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const cr=(a,c)=>{const x=lum(a),y=lum(c);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
/* حدث مؤشر مُحاكى (pen/touch/mouse) على اللوح */
const fire=(p,sel,type,pt,kind,id=7,pr=.6)=>p.evaluate(([sel,type,pt,kind,id,pr])=>{const cv=document.querySelector(sel);const r=cv.getBoundingClientRect();const e=new PointerEvent(type,{pointerId:id,pointerType:kind,isPrimary:true,pressure:pr,clientX:r.left+pt[0]*r.width,clientY:r.top+pt[1]*r.height,bubbles:true,cancelable:true,button:0,buttons:type==='pointerup'?0:1});cv.dispatchEvent(e)},[sel,type,pt,kind,id,pr]);
async function stroke(p,sel,pts,kind='pen',id=7){await fire(p,sel,'pointerdown',pts[0],kind,id);for(const q of pts.slice(1))await fire(p,sel,'pointermove',q,kind,id);await fire(p,sel,'pointerup',pts[pts.length-1],kind,id)}
const SINE=Array.from({length:24},(_,i)=>[.12+i*.034,.3+Math.sin(i/3)*.06]);
for(const d of DES)for(const m of MODES)for(const w of [390,360,768]){
  const p=await b.newPage({viewport:{width:w,height:w===768?1024:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
  await p.addInitScript(fp=>{if(fp)localStorage.setItem('rafeeq_fontpct',fp)},process.env.FP||'');
  await p.addInitScript(([d,m])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}));localStorage.setItem('rafeeq_onboarded','1')},[d,m]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1500);const tag=`${d}/${m}/${w}${process.env.FP?'/f'+process.env.FP:''}`;
  const open=async()=>{await p.evaluate(()=>{try{__prog.close()}catch(e){};__prog.open('bk_dedication')});await p.waitForTimeout(500);await p.evaluate(()=>__prog.day(1));await p.waitForTimeout(900)};
  await open();
  const r=await p.evaluate(()=>{const bar=document.querySelector('.pd-bk .ink-bar'),pg=document.querySelector('.pd-bk .bk-page.on');const hs=[...document.querySelectorAll('.ink-bar button')].map(x=>x.getBoundingClientRect().height);return {bar:!!bar,cv:!!(pg&&pg.querySelector('canvas.ink-cv')),key:pg&&pg.getAttribute('data-ink'),ov:document.documentElement.scrollWidth>innerWidth+1,btns:document.querySelectorAll('.ink-bar button').length,pe:getComputedStyle(pg.querySelector('canvas.ink-cv')).pointerEvents}});
  say(r.bar&&r.cv&&/^[a-z_]+\|\d+$/.test(r.key||''),`${tag} شريط الأدوات واللوح وفتاح الصفحة (${r.key})`);say(r.pe==='none',`${tag} اللوح لا يعترض اللمس قبل التشغيل`);say(!r.ov,`${tag} بلا تمرير أفقي`);
  /* تشغيل الوضع ثم الرسم بقلم */
  await p.click('.pd-bk .ink-bar [data-ink-act="toggle"]');await p.waitForTimeout(200);
  const on=await p.evaluate(()=>({cls:document.documentElement.classList.contains('ink-on'),pe:getComputedStyle(document.querySelector('.pd-bk .bk-page.on canvas.ink-cv')).pointerEvents,ta:getComputedStyle(document.querySelector('.pd-bk .bk-page.on canvas.ink-cv')).touchAction,hs:[...document.querySelectorAll('.ink-bar button')].map(x=>x.getBoundingClientRect().height)}));
  say(on.cls&&on.pe==='auto'&&on.ta==='none',`${tag} وضع القلم يفعّل اللوح (${on.pe}/${on.ta})`);say(on.hs.every(h=>h>=44||h===0),`${tag} أزرار القلم ≥٤٤px (${Math.min(...on.hs.filter(x=>x>0)).toFixed(0)})`);
  const SEL='.pd-bk .bk-page.on canvas.ink-cv';
  await stroke(p,SEL,SINE,'pen');await p.waitForTimeout(500);
  let k=await p.evaluate(()=>{const key=document.querySelector('.pd-bk .bk-page.on').getAttribute('data-ink');return {key,n:__ink.strokes(key).length,pts:(__ink.strokes(key)[0]||{q:[]}).q.length}});
  say(k.n===1&&k.pts>=20,`${tag} رسمة بالقلم تُحفظ (${k.n} / نقاط ${k.pts})`);
  /* لمسة إصبع لا ترسم */
  await stroke(p,SEL,SINE.map(q=>[q[0],q[1]+.2]),'touch',9);await p.waitForTimeout(300);
  say((await p.evaluate(k=>__ink.strokes(k).length,k.key))===1,`${tag} الإصبع لا يرسم`);
  /* ظهور الحبر: بكسلات غير شفافة على اللوح + تباين لون الحبر مع الخلفية */
  const px=await p.evaluate(()=>{const cv=document.querySelector('.pd-bk .bk-page.on canvas.ink-cv'),x=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0,sum=[0,0,0];for(let i=0;i<x.length;i+=4)if(x[i+3]>200){n++;sum[0]+=x[i];sum[1]+=x[i+1];sum[2]+=x[i+2]}const bgc=getComputedStyle(document.querySelector('.pd-bk .bk-page.on')).backgroundColor;
   function bgOf(el){const L=[];for(let e=el;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor,mm=c.match(/[\d.]+/g);if(mm&&/^color\(/.test(c)){mm[0]*=255;mm[1]*=255;mm[2]*=255}if(mm&&(mm[3]===undefined||+mm[3]>0)){L.push(mm.map(Number));if(mm[3]===undefined||+mm[3]===1)break}}let base=[255,255,255];if(!L.length||(L[L.length-1].length===4&&L[L.length-1][3]<1)){const s=getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);if(s)base=s.slice(0,3).map(Number)}L.reverse().forEach(l=>{const a=l.length===4?l[3]:1;base=[0,1,2].map(i=>base[i]*(1-a)+l[i]*a)});return base}
   return {n,ink:n?sum.map(v=>v/n):null,bg:bgOf(document.querySelector('.pd-bk .bk-page.on'))}});
  say(px.n>150,`${tag} الحبر مرسوم على اللوح (${px.n} بكسل)`);say(px.ink&&cr(px.ink,px.bg)>=3,`${tag} تباين الحبر مع الصفحة ${px.ink?cr(px.ink,px.bg).toFixed(2):'—'} (≥٣)`);
  if(SHOTS&&w===390)await p.screenshot({path:`tools/qa/reports/ink/${d}-${m}.png`});
  /* ألوان وماركر وثخين */
  await p.click('.ink-bar [data-ink-t="r"]');await stroke(p,SEL,SINE.map(q=>[q[0],q[1]+.12]),'pen');await p.click('.ink-bar [data-ink-t="h"]');await p.click('.ink-bar [data-ink-act="th"]');await stroke(p,SEL,SINE.map(q=>[q[0],q[1]+.3]),'mouse',3);await p.waitForTimeout(500);
  const k2=await p.evaluate(()=>{const s=__ink.strokes(document.querySelector('.pd-bk .bk-page.on').getAttribute('data-ink'));return s.map(x=>x.c+':'+x.w).join(',')});say(k2==='a:2.2,r:2.2,h:4.6',`${tag} ألوان وماركر (${k2})`);
  /* تراجع */
  await p.click('.ink-bar [data-ink-act="undo"]');await p.waitForTimeout(200);say((await p.evaluate(k=>__ink.strokes(k).length,k.key))===2,`${tag} التراجع يزيل آخر كتابة`);
  /* ممحاة: تمرّ على الرسمة الأولى فتُحذف */
  await p.click('.ink-bar [data-ink-t="e"]');await stroke(p,SEL,SINE.map(q=>[q[0],q[1]]),'pen');await p.waitForTimeout(400);
  say((await p.evaluate(k=>__ink.strokes(k).length,k.key))===1,`${tag} الممحاة تحذف ما تمرّ عليه`);
  /* حفظ وإعادة تحميل */
  await p.click('.ink-bar [data-ink-t="a"]');await stroke(p,SEL,SINE.map(q=>[q[0],q[1]+.5]),'pen');await p.waitForTimeout(700);
  const before=await p.evaluate(k=>__ink.strokes(k).length,k.key);
  await p.reload();await p.waitForTimeout(1500);await open();
  const after=await p.evaluate(()=>{const pg=document.querySelector('.pd-bk .bk-page.on'),key=pg.getAttribute('data-ink'),cv=pg.querySelector('canvas.ink-cv'),x=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;let n=0;for(let i=3;i<x.length;i+=4)if(x[i]>200)n++;return {n:__ink.strokes(key).length,px:n,st:localStorage.getItem('rafeeq_ink_v1')?1:0}});
  say(after.n===before&&after.px>150&&after.st===1,`${tag} الكتابة تبقى بعد إعادة التحميل (${after.n}/${before} · ${after.px}px)`);
  /* مسح الصفحة */
  p.once('dialog',dd=>dd.accept());await p.click('.ink-bar [data-ink-act="clear"]');await p.waitForTimeout(300);
  say((await p.evaluate(k=>__ink.strokes(k).length,k.key))===0,`${tag} مسح الصفحة`);
  if(w===390&&!process.env.FP){
   /* وضع القلم = تعليق فقط: السحب يمين/شمال لا يقلّب الصفحة ولا الضغط المطوّل يظلّل؛ ومع إيقاف القلم يعمل التقليب كالمعتاد */
   const ctx2=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p2=await ctx2.newPage();const e2=[];p2.on('pageerror',e=>e2.push(e.message.slice(0,80)));
   await p2.addInitScript(([d,m])=>{localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}));localStorage.setItem('rafeeq_onboarded','1')},[d,m]);
   await p2.goto(BASE+'/index.html');await p2.waitForTimeout(1500);const cdp=await ctx2.newCDPSession(p2);
   const T=(t,x,y)=>cdp.send('Input.dispatchTouchEvent',{type:t,touchPoints:t==='touchEnd'?[]:[{x,y,id:1}]});
   const o2=async()=>{await p2.evaluate(()=>{try{__prog.close()}catch(e){};__prog.open('bk_dedication')});await p2.waitForTimeout(500);await p2.evaluate(()=>__prog.day(1));await p2.waitForTimeout(900);
     await p2.evaluate(()=>document.querySelector('.bk-page.on').scrollIntoView({block:'start'}));await p2.evaluate(()=>{window.__stv=null});await p2.waitForFunction(()=>{const s=document.getElementById('progDay'),v=s?s.scrollTop:0,ok=window.__stv===v;window.__stv=v;return ok},null,{polling:120,timeout:8000}).catch(()=>{});await p2.waitForTimeout(150)};
   const pos=()=>p2.evaluate(()=>document.querySelector('.bk-pos').textContent.slice(0,14));
   const swipe=async()=>{const q=await p2.evaluate(()=>{const r=document.querySelector('.bk-page.on').getBoundingClientRect();return {x:r.left+80,y:Math.max(r.top,0)+90}});await T('touchStart',q.x,q.y);for(let i=1;i<=5;i++){await T('touchMove',q.x+i*30,q.y);await p2.waitForTimeout(15)}await T('touchEnd',0,0);await p2.waitForTimeout(350)};
   await o2();const a0=await pos();await swipe();const a1=await pos();say(a0!==a1,`${tag} (القلم مُطفأ) السحب يقلّب الصفحة كالمعتاد (${a0} → ${a1})`);
   await o2();await p2.evaluate(()=>document.querySelector('.pd-bk .ink-bar [data-ink-act="toggle"]').click());await p2.waitForTimeout(200);
   const b0=await pos();await swipe();await swipe();const b1=await pos();say(b0===b1,`${tag} (وضع القلم) السحب يمين/شمال لا يقلّب الصفحة (${b0} → ${b1})`);
   /* ضغط مطوّل بالقلم/اللمس لا يفتح شريط التظليل */
   const q=await p2.evaluate(()=>{const e=document.querySelector('.bk-page.on p.pd-ver:not(.pd-bold)');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {x:r.right-50,y:r.top+14}});await p2.waitForTimeout(500);
   const q2=await p2.evaluate(()=>{const e=document.querySelector('.bk-page.on p.pd-ver:not(.pd-bold)');const r=e.getBoundingClientRect();return {x:r.right-50,y:r.top+14}});
   await T('touchStart',q2.x,q2.y);await p2.waitForTimeout(700);for(let i=1;i<=4;i++){await T('touchMove',q2.x,q2.y+i*6);await p2.waitForTimeout(40)}await T('touchEnd',0,0);await p2.waitForTimeout(400);
   const hb=await p2.evaluate(()=>{const e=document.getElementById('v302Bar');return !!e&&!e.hidden});say(!hb,`${tag} (وضع القلم) الضغط المطوّل لا يفتح التظليل`);
   /* لا تحديد أصلي ولا زر «تظليل» حتى لو ضغط القلم مدة طويلة (سيناريو التحديد الأصلي للنص) */
   const nat=await p2.evaluate(async()=>{const e=document.querySelector('.bk-page.on p.pd-ver:not(.pd-bold)');const us=getComputedStyle(e).userSelect||getComputedStyle(e).webkitUserSelect;
     const ev=['contextmenu','selectstart','dragstart'].map(n=>{const x=new Event(n,{bubbles:true,cancelable:true});e.dispatchEvent(x);return x.defaultPrevented});
     const r=document.createRange();r.selectNodeContents(e);const sl=getSelection();sl.removeAllRanges();sl.addRange(r);await new Promise(r=>setTimeout(r,500));
     const hl=document.getElementById('pgHl');return {us,ev,collapsed:sl.isCollapsed||sl.rangeCount===0,hl:!!hl&&!hl.hidden}});
   say(nat.us==='none',`${tag} (وضع القلم) user-select:none على نص الصفحة (${nat.us})`);say(nat.ev.every(Boolean),`${tag} (وضع القلم) contextmenu/selectstart/dragstart ممنوعة (${nat.ev})`);
   say(nat.collapsed&&!nat.hl,`${tag} (وضع القلم) أي تحديد يُمسح فورًا ولا يظهر زر «تظليل» (collapsed=${nat.collapsed} hl=${nat.hl})`);
   /* ضغط مطوّل بالقلم (pointer pen) في مكان ثابت لا يظلّل ويُسجَّل نقطة فقط */
   await p2.evaluate(()=>{const cv=document.querySelector('.bk-page.on canvas.ink-cv'),r=cv.getBoundingClientRect(),k=(t,pr)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:11,pointerType:'pen',isPrimary:true,pressure:pr,clientX:r.left+r.width*.5,clientY:r.top+60,bubbles:true,cancelable:true,button:0,buttons:t==='pointerup'?0:1}));k('pointerdown',.5);window.__held=k});await p2.waitForTimeout(900);
   await p2.evaluate(()=>window.__held('pointerup',0));await p2.waitForTimeout(500);
   const held=await p2.evaluate(()=>{const hl=document.getElementById('pgHl'),b=document.getElementById('v302Bar');return {hl:!!hl&&!hl.hidden,bar:!!b&&!b.hidden,sel:getSelection().isCollapsed||getSelection().rangeCount===0}});
   say(!held.hl&&!held.bar&&held.sel,`${tag} (وضع القلم) ضغط القلم مدة طويلة لا يظلّل ولا يحدّد (${JSON.stringify(held)})`);
   /* ومع إيقاف القلم يعود التحديد/زر التظليل للعمل (لا نكسر الميزة الأصلية) */
   await p2.evaluate(()=>document.querySelector('.pd-bk .ink-bar [data-ink-act="toggle"]').click());await p2.waitForTimeout(200);
   const off=await p2.evaluate(async()=>{const e=document.querySelector('.bk-page.on p.pd-ver:not(.pd-bold)');const r=document.createRange();r.selectNodeContents(e);const sl=getSelection();sl.removeAllRanges();sl.addRange(r);await new Promise(r=>setTimeout(r,500));const hl=document.getElementById('pgHl');const us=getComputedStyle(e).userSelect||getComputedStyle(e).webkitUserSelect;return {hl:!!hl&&!hl.hidden,us}});
   say(off.hl,`${tag} (القلم مُطفأ) التحديد وزر «تظليل» يعملان كالمعتاد (hl=${off.hl} us=${off.us})`);
   say(!!(await p2.evaluate(()=>document.querySelector('#progDay.on'))),`${tag} (وضع القلم) بطاقة اليوم باقية بعد السحب`);
   say(!e2.length,`${tag} أخطاء (إيماءات) ${e2.join('|')}`);await ctx2.close();
  }
  say(!errs.length,`${tag} أخطاء ${errs.join('|')}`);await p.close();
}
await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS');process.exit(fail?1:0);
