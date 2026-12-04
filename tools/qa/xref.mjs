// الشواهد المقابلة (من الأنبا تكلا/openbible): سلامة البيانات + العرض في «الكتاب» على كل التصاميم × الوضعين × ٣٩٠/٣٦٠/٧٦٨.
// node tools/qa/xref.mjs [تصاميم] [dark|light]   (FP=130 لحجم الخط)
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
let fail=0;const say=(ok,m)=>{if(!ok)fail++;if(!ok||process.env.V)console.log((ok?'ok   ':'FAIL ')+m)};
const boot=async(d,m,w)=>{const p=await b.newPage({viewport:{width:w,height:w===768?1024:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
  await p.addInitScript(fp=>{if(fp)localStorage.setItem('rafeeq_fontpct',fp)},process.env.FP||'');
  await p.addInitScript(([d,m])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_onboarded','1');localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}))},[d,m]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1300);return {p,errs}};
/* ١) البيانات */
{const {p}=await boot('classic','dark',390);
 const r=await p.evaluate(async()=>{const B=window.__F.bible;await B.load();const idx=n=>B.data.findIndex(x=>x.n===n);const o={};
  const lab=(l)=>l.map(x=>B.label(B.fromGid(x.g).bi,B.fromGid(x.g).ch,B.fromGid(x.g).v)+(x.n>1?'+'+x.n:''));
  o.jn316=lab(B.xrefsR(idx('يوحنا'),3,16));o.gen11=lab(B.xrefsR(idx('التكوين'),1,1));o.ps22=lab(B.xrefsR(idx('المزامير'),22,1));o.is535=lab(B.xrefsR(idx('إشعياء'),53,5));
  let verses=0,refs=0,bad=0,order=0;const keys=Object.keys(B.xr);const total=35796;
  keys.forEach(k=>{verses++;const l=B.xr[k].split(',');refs+=l.length;l.forEach(x=>{const g=parseInt(x.split('.')[0],36);if(!(g>=0&&g<total))bad++;if(g==+k)bad++})});
  return {o,verses,refs,bad}});
 say(r.verses>=19000,`آيات لها شواهد ${r.verses}`);say(r.refs>=75000,`عدد الشواهد ${r.refs}`);say(r.bad===0,`شواهد خارج النطاق/ذاتية ${r.bad}`);
 const has=(l,s)=>l.some(x=>x.includes(s));
 say(has(r.o.jn316,'رومية ٥: ٨')||has(r.o.jn316,'يوحنا الأولى ٤: ٩'),`يوحنا ٣: ١٦ → رومية ٥: ٨ أو ١يو ٤: ٩ (${r.o.jn316.slice(0,5)})`);
 say(has(r.o.gen11,'يوحنا ١: ١'),`تكوين ١: ١ → يوحنا ١: ١ (${r.o.gen11.slice(0,5)})`);
 say(has(r.o.ps22,'متى ٢٧: ٤٦'),`مزمور ٢٢: ١ → متى ٢٧: ٤٦ (${r.o.ps22.slice(0,5)})`);
 say(has(r.o.is535,'بطرس الأولى ٢: ٢٤'),`إشعياء ٥٣: ٥ → ١بط ٢: ٢٤ (${r.o.is535.slice(0,5)})`);
 await p.close()}
/* ٢) العرض */
for(const d of DES)for(const m of MODES)for(const w of [390,360,768]){
  const {p,errs}=await boot(d,m,w),tag=`${d}/${m}/${w}`;
  await p.evaluate(()=>{const B=window.__F.bible;B.load().then(()=>{const i=B.data.findIndex(x=>x.n==='يوحنا');window.__F.openBible(i,3,16)})});await p.waitForTimeout(1500);
  const r1=await p.evaluate(()=>{const c=[...document.querySelectorAll('.xr-chip')];const t=document.querySelector('.bv.hl .xr-chip')||c[0];if(t)t.click();return {chips:c.length,clicked:!!t}});await p.waitForTimeout(500);
  const r2=await p.evaluate(()=>{const sh=document.getElementById('uSheet'),rows=sh?[...sh.querySelectorAll('.xr-row')]:[];return {n:rows.length,first:rows[0]&&rows[0].textContent.slice(0,80),txt:rows.every(r=>r.querySelector('span')&&r.querySelector('span').textContent.trim().length>3),note:sh&&sh.querySelector('.u-note')?sh.querySelector('.u-note').textContent.slice(0,60):'',ov:sh?sh.scrollWidth>sh.clientWidth+1:true,srcOk:sh?/الأنبا تكلا/.test(sh.textContent):false}});
  say(r1.chips>0&&r1.clicked,`${tag} أزرار الشواهد ${r1.chips}`);say(r2.n>=3,`${tag} قائمة الشواهد ${r2.n}`);say(r2.txt,`${tag} نص كل شاهد ظاهر`);say(!r2.ov,`${tag} بلا تمرير أفقي في الورقة`);say(r2.srcOk,`${tag} ذكر المصدر`);
  /* اذهب إلى الإصحاح */
  const r3=await p.evaluate(async()=>{const row=document.querySelector('#uSheet .xr-row');row&&row.click();await new Promise(r=>setTimeout(r,200));const go=document.querySelector('#uSheet .xr-act:not([hidden]) [data-xrgo]');if(!go)return {go:false};go.click();await new Promise(r=>setTimeout(r,800));return {go:true,hl:!!document.querySelector('.bv.hl'),sheetGone:!document.querySelector('#uSheet.open,#uSheet:not([hidden]) .xr-list')}});
  say(r3.go&&r3.hl,`${tag} «اذهب إلى الإصحاح» يفتح الشاهد ويظلّله (${JSON.stringify(r3)})`);
  say(!errs.length,`${tag} أخطاء ${errs.join('|')}`);await p.close()}
await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS');process.exit(fail?1:0);
