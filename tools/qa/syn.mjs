// ملاحظة: التباين يُفحص بالبكسل في contrast.mjs/crawl.mjs (صفحة السنكسار ضمن الزحف). 
// السنكسار (نصوص موقع الأنبا تكلا): سلامة البيانات لكل الأيام + العرض على كل التصاميم والوضعين وعروض ٣٩٠/٣٦٠/٧٦٨ (تمرير أفقي، أخطاء، البحث).
// node tools/qa/syn.mjs [تصاميم] [dark|light] [--shots]   (FP=130 لحجم الخط)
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
const SHOTS=process.argv.includes('--shots');if(SHOTS)mkdirSync('tools/qa/reports/syn',{recursive:true});
let fail=0;const say=(ok,m)=>{if(!ok)fail++;if(!ok||process.env.V)console.log((ok?'ok   ':'FAIL ')+m)};
/* ---- ١) سلامة البيانات ---- */
{const p=await b.newPage();await p.addInitScript(()=>localStorage.setItem('rafeeq_onboarded','1'));await p.goto(BASE+'/index.html');await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>{const D=JSON.parse(document.getElementById('synData').textContent),o={v:D.v,days:0,ents:0,bad:[],pm:[],busiest:{n:0}};
  D.m.forEach((m,mi)=>m.d.forEach((d,di)=>{o.days++;const id=(di+1)+' '+m.n;if(!d.h.length)o.bad.push(id+': بلا تذكارات');if(!d.n||d.n.length!==d.h.length||d.n.reduce((a,x)=>a+x,0)!==d.p.length)o.pm.push(id);
   if(d.h.length>o.busiest.n)o.busiest={n:d.h.length,m:mi,d:di+1};let k=0;
   d.h.forEach((h,i)=>{o.ents++;const n=(d.n||[])[i]||0,ps=d.p.slice(k,k+n);k+=n;if(!n)o.bad.push(id+': تذكار بلا نص «'+h.slice(0,30)+'»');
    if(/استشهان|نياجة|نياخة|نباحة|لياحة|فياحة|اليرم/.test(h))o.bad.push(id+': خطأ OCR «'+h.slice(0,40)+'»');
    if(h.length>200)o.bad.push(id+': عنوان طويل جدًا');const ar=(h.match(/[ء-ي]/g)||[]).length;if(ar<h.replace(/[\s\d\W]/g,'').length*.8)o.bad.push(id+': عنوان فيه رموز غريبة «'+h.slice(0,40)+'»');
    ps.forEach(t=>{if(/Copy Copied|تقصير الرابط|أيام شهر|الكتاب المقدس \(\+/.test(t))o.bad.push(id+': بقايا صفحة الموقع «'+t.slice(0,30)+'»')})});}));return o});
 say(r.v===2,`إصدار البيانات ${r.v}`);say(r.days===366,`عدد الأيام ${r.days}`);say(r.ents>=850,`عدد التذكارات ${r.ents} (كان ٥٣٠)`);say(!r.bad.length,`أخطاء بيانات: ${r.bad.slice(0,6).join(' | ')} (${r.bad.length})`);say(!r.pm.length,`عدم اتساق h/n/p: ${r.pm.slice(0,5).join(', ')}`);
 globalThis.BUSY=r.busiest;await p.close();}
/* ---- ٢) العرض ---- */
for(const d of DES)for(const m of MODES)for(const w of [390,360,768]){
  const p=await b.newPage({viewport:{width:w,height:w===768?1024:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
  await p.addInitScript(fp=>{if(fp)localStorage.setItem('rafeeq_fontpct',fp)},process.env.FP||'');
  await p.addInitScript(([d,m])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_onboarded','1');localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}))},[d,m]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1300);const tag=`${d}/${m}/${w}`;
  await p.evaluate(()=>window.__rafeeq.show('syn',{top:1}));await p.waitForTimeout(600);
  const pickDay=async(mi,dd)=>{await p.evaluate(([mi,dd])=>{const s=document.querySelector('select[data-sy="m"]');s.value=mi;s.dispatchEvent(new Event('change',{bubbles:true}));},[mi,dd]);await p.waitForTimeout(250);
    await p.evaluate(dd=>{const s=document.querySelector('select[data-sy="d"]');s.value=dd;s.dispatchEvent(new Event('change',{bubbles:true}))},dd);await p.waitForTimeout(300)};
  await pickDay(BUSY.m,BUSY.d);
  const r=await p.evaluate(()=>{const box=document.getElementById('synBody'),cards=[...box.querySelectorAll('.syn-card')],h3=cards.slice(1).map(c=>c.querySelector('h3')&&c.querySelector('h3').textContent),ps=[...box.querySelectorAll('.syn-card p')];
   function bg(e){for(let x=e;x;x=x.parentElement){const c=getComputedStyle(x).backgroundColor,mm=c.match(/[\d.]+/g);if(mm&&(mm[3]===undefined||+mm[3]>0.5))return mm.slice(0,3).map(Number)}return [255,255,255]}
   const worst=[...box.querySelectorAll('.syn-card h3,.syn-card p,.syn-card li')].slice(0,40).map(e=>({fg:getComputedStyle(e).color.match(/[\d.]+/g).slice(0,3).map(Number),bg:bg(e)}));
   return {cards:cards.length,h3,ps:ps.length,ov:document.documentElement.scrollWidth>innerWidth+1,worst,empty:ps.filter(p=>!p.textContent.trim()).length}});
  say(r.cards>=BUSY.n+1,`${tag} بطاقات اليوم الأكثر تذكارات ${r.cards} (تذكارات ${BUSY.n})`);say(r.ps>=BUSY.n,`${tag} فقرات النص ${r.ps}`);say(!r.empty,`${tag} فقرات فارغة ${r.empty}`);say(!r.ov,`${tag} بلا تمرير أفقي`);
  /* البحث */
  await p.evaluate(()=>{const q=document.querySelector('input.syn-q');q.value='تكلا';q.dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForTimeout(500);
  const sr=await p.evaluate(()=>document.querySelectorAll('#synBody .syn-res').length);say(sr>=3,`${tag} البحث عن «تكلا» يعطي نتائج (${sr})`);
  if(SHOTS&&w===390){await p.evaluate(()=>{const q=document.querySelector('input.syn-q');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForTimeout(300);await p.screenshot({path:`tools/qa/reports/syn/${d}-${m}.png`})}
  say(!errs.length,`${tag} أخطاء ${errs.join('|')}`);await p.close();
}
await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS');process.exit(fail?1:0);
