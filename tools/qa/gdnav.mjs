// «الخلوة الفردية» في قوائم اليوم (الرئيسية): الضغط عليها يفتح صفحة الخلوة، في كل التصاميم × الوضعين × ٣٩٠/٣٦٠/٧٦٨.
// (الخلوة مخفية افتراضيًا في «ترتيب يومك»؛ الاختبار يُظهرها ثم يضغط.) node tools/qa/gdnav.mjs [تصاميم] [dark|light]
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
const ORDER=['h:bakr','h:thalitha','h:sadisa','h:tasi3a','read','bplan','med','gd','prog','memo','h:ghouroub','exam','h:noum','h:midnight','h:setar'];
for(const d of DES)for(const m of MODES)for(const w of [390,360,768]){
  const p=await b.newPage({viewport:{width:w,height:w===768?1024:844},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
  await p.addInitScript(([d,m])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_onboarded','1');localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}))},[d,m]);
  await p.addInitScript(([d,m,o])=>{localStorage.setItem('rafeeq_dayorder',JSON.stringify({o,x:[],g:1}))},[d,m,ORDER]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1500);const tag=`${d}/${m}/${w}`;
  await p.evaluate(()=>{window.__nh&&window.__nh.setOpen(true)});await p.waitForTimeout(700);
  const has=await p.evaluate(()=>[...document.querySelectorAll('button:not([hidden])')].some(e=>(e.offsetParent||e.getClientRects().length)&&/الخلوة الفردية/.test(e.textContent)&&e.textContent.length<60));
  if(!has){say(d==='holy',`${tag} لا يوجد بند الخلوة في الرئيسية (مقبول فقط في تصميم holy)`);await p.close();continue}
  const loc=p.locator('button:visible',{hasText:'الخلوة الفردية'}).first();await loc.scrollIntoViewIfNeeded();await loc.tap({timeout:5000});await p.waitForTimeout(1200);
  const r=await p.evaluate(()=>{const v=document.getElementById('view-guided'),t=document.getElementById('tabGuided');return {shown:!!v&&getComputedStyle(v).display!=='none',tab:!!t&&/active/.test(t.className),page:(document.querySelector('.u-page.on')||{}).id,hero:!!document.querySelector('#gdRoot .gd-hero,#gdRoot [data-a="start"]')}});
  say(r.shown&&r.hero,`${tag} الضغط على «الخلوة الفردية» يفتح صفحة الخلوة (${JSON.stringify(r)})`);
  say(!errs.length,`${tag} أخطاء ${errs.join('|')}`);await p.close()}
await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS');process.exit(fail?1:0);
