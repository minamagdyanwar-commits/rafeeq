// الخلوة تتبع «يوم التدوين» الذي اختاره المستخدم لا التاريخ الفعلي: الساعة ١٢:٣٠ بعد منتصف الليل (الجمعة فعليًا) والمستخدم يدوّن الخميس
// ← موضوع «خلوة اليوم» وقول الآباء من الخميس، وإتمام الخلوة يُسجَّل على الخميس. كل التصاميم × ٣٩٠/٣٦٠/٧٦٨ (الوضع الداكن والفاتح).
// node tools/qa/gdday.mjs [تصاميم] [dark|light]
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
const THU='2026-12-10',FRI='2026-12-11';
for(const d of DES)for(const m of MODES)for(const w of [390,360,768]){
  const p=await b.newPage({viewport:{width:w,height:w===768?1024:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
  await p.clock.setFixedTime(new Date('2026-12-11T00:30:00'));
  await p.addInitScript(([d,m])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_onboarded','1');localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}))},[d,m]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1500);const tag=`${d}/${m}/${w}`;
  /* المستخدم يدوّن على الخميس بينما الساعة الآن بعد منتصف الليل (الجمعة) */
  await p.evaluate(([T])=>__F.setEntry(T,false),[THU]);await p.waitForTimeout(500);
  const k=await p.evaluate(([T,F])=>({real:__F.realKey(),dkey:__F.dkey(),thu:(window.__khalwaYear.entry(new Date(2026,11,10))||{}).th,fri:(window.__khalwaYear.entry(new Date(2026,11,11))||{}).th}),[THU,FRI]);
  say(k.real===FRI&&k.dkey===THU,`${tag} الإعداد: الفعلي ${k.real} والمدوَّن ${k.dkey}`);
  /* خلوة اليوم: الموضوع من الخميس لا الجمعة */
  await p.evaluate(()=>{window.__rafeeq.act('guided')});await p.waitForTimeout(900);
  await p.evaluate(()=>{const m=document.querySelector('.gd-mode[data-m="today"]');m&&m.click()});await p.waitForTimeout(700);
  const t=await p.evaluate(()=>({txt:(document.getElementById('gdToday')||{}).textContent||'',all:document.getElementById('gdRoot').textContent}));
  if(k.thu&&k.fri&&k.thu!==k.fri){say(t.all.includes(k.thu)&&!t.all.includes(k.fri),`${tag} موضوع «خلوة اليوم» من الخميس («${k.thu}») لا الجمعة («${k.fri}»)`)}
  else say(true,`${tag} (الموضوعان متطابقان، فحص الموضوع غير حاسم)`);
  /* إتمام خلوة قصيرة يُسجَّل على الخميس */
  await p.evaluate(()=>{const d=document.querySelector('#gdDurs [data-d="10"]');d&&d.click()});await p.waitForTimeout(300);
  await p.evaluate(()=>document.querySelector('[data-a="start"]').click());await p.waitForTimeout(1000);
  for(let i=0;i<25;i++){const last=await p.evaluate(()=>{const n=document.querySelector('#gdStep [data-a="next"]');return !n||/إنهاء/.test(n.textContent)});await p.evaluate(()=>{const n=document.querySelector('#gdStep [data-a="next"]');n&&n.click()});await p.waitForTimeout(150);if(last)break}
  await p.waitForTimeout(500);
  const sv=await p.evaluate(async()=>{const dn=document.querySelector('[data-a="done"]');if(dn)dn.click();await new Promise(r=>setTimeout(r,600));const log=JSON.parse(localStorage.getItem('rafeeq_gd_log_v1')||'[]');return {n:log.length,ed:log[0]&&log[0].ed,gdThu:__F.gdDone('2026-12-10'),gdFri:__F.gdDone('2026-12-11')}});
  say(sv.n===1&&sv.ed===THU&&sv.gdThu&&!sv.gdFri,`${tag} الإتمام مسجَّل على الخميس لا الجمعة (${JSON.stringify(sv)})`);
  say(!errs.length,`${tag} أخطاء ${errs.join('|')}`);await p.close()}
await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS');process.exit(fail?1:0);
