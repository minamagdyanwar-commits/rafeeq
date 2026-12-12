// جدول «استرجاع سجل الأيام» (٣٠ يوم): نصف الليل (معرّف المجموعة والمفتاح الخام القديم)، الرحلات (سجل الإتمام + يوم الدخول)، الخلوة، وصف «كل الأقسام». node tools/qa/trkbf.mjs [designs] [mode]
const PW=process.env.PW||'/opt/node-tools/node_modules/playwright/index.mjs';
const { chromium }=await import(PW);
import {serve} from './serve.mjs';
const PORT=+process.env.PORT||8777;const srv=process.env.BASE?null:await serve(PORT);const BASE=process.env.BASE||`http://localhost:${PORT}`;
const b=await chromium.launch({executablePath:process.env.CHROME||'/opt/pw-browsers/chromium'});
const DES=['bearer','church','classic','cross','crown','glory','holy','lamp','qalaya','royal','shroud'];const MODES=process.argv[3]?[process.argv[3]]:['dark','light'];
const des=process.argv[2]?process.argv[2].split(','):DES;let bad=0;const fail=m=>{bad++;console.log('  ✗',m)};
for(const d of des)for(const mode of MODES){
  console.log(d,mode);
  const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(([d,m])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}));localStorage.setItem('rafeeq_onboarded','1');localStorage.setItem('rafeeq_bf_cols_v1',JSON.stringify(['bakr','midnight','gd','prog']))},[d,mode]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1300);
  const yk=await p.evaluate(()=>__F.dkey(__F.addDays(new Date(),-1)));
  /* ١) نصف الليل بالمعرّف الجديد وبالمفتاح الخام القديم يظهران في الجدول وفي hourDone */
  const r1=await p.evaluate(yk=>{const t=__F.dkey();__F.setHour(t,'midnight',true);__F.setDay(yk,x=>{x.h=x.h||{};x.h.nos_layl_1=1});return [__F.hourDone(t,'midnight'),__F.hourDone(t,'nos_layl_1'),__F.hourDone(yk,'midnight')]},yk);
  if(r1.some(x=>!x))fail('hourDone midnight '+JSON.stringify(r1));
  /* ٢) رحلة: إتمام يوم من «يوم الدخول» (أمس) يُحسب لأمس لا لليوم الفعلي */
  await p.evaluate(yk=>{__F.setEntry(yk,false)},yk);await p.waitForTimeout(200);
  await p.evaluate(()=>__prog.open('attrs'));await p.waitForTimeout(500);await p.evaluate(()=>__prog.day(1));await p.waitForTimeout(600);
  await p.click('#progDay .pd-ok');await p.waitForTimeout(600);
  const r2=await p.evaluate(yk=>{const s=JSON.parse(localStorage.getItem('rafeeq_prog_v1')||'{}').attrs||{};return {ed:(s.ed||{})[1],on:__prog.doneOn(yk),real:__prog.doneOn(__F.realKey())}},yk);
  if(r2.ed!==yk||!r2.on||r2.real)fail('journey entry-day '+JSON.stringify(r2)+' yk='+yk);
  /* ٣) الجدول: عمودا الرحلات ونصف الليل ✓ في صف أمس، والخلوة من سجلّها */
  await p.evaluate(yk=>{localStorage.setItem('rafeeq_gd_log_v1',JSON.stringify([{ts:Date.now(),ed:yk,mins:5}]))},yk);
  await p.evaluate(()=>{try{__prog.close()}catch(e){}});await p.waitForTimeout(200);
  await p.evaluate(()=>{const x=document.createElement('button');x.setAttribute('data-v70','backfill');document.body.appendChild(x);x.click()});await p.waitForTimeout(500);
  const g=await p.evaluate(yk=>{const H=[...document.querySelectorAll('.bf-r.bf-h button')].map(x=>x.textContent);const rows=[...document.querySelectorAll('.bf-r')].slice(1);const row=rows[1];const cells=[...row.querySelectorAll('.bf-c')].map(c=>c.classList.contains('on'));return {H,cells}},yk);
  const ix=n=>g.H.indexOf(n);
  if(!g.cells[ix('نصف الليل')])fail('table midnight '+JSON.stringify(g));
  if(!g.cells[ix('رحلتي')])fail('table prog '+JSON.stringify(g));
  if(!g.cells[ix('خلوة')])fail('table gd '+JSON.stringify(g));
  /* ٤) كل الأقسام فيها بطاقة الرحلات */
  await p.evaluate(()=>{__F.closeSheet&&__F.closeSheet();__F.setTrkTab('sects')});await p.waitForTimeout(300);
  const sc=await p.evaluate(()=>[...document.querySelectorAll('#trkBody .u-h3')].map(x=>x.textContent));
  if(!sc.includes('الرحلات'))fail('sects no journeys '+JSON.stringify(sc));
  if(errs.length)fail('errs '+errs[0]);await p.close();
}
await b.close();srv&&srv.close&&srv.close();console.log(bad?`FAIL ${bad}`:'PASS');process.exit(bad?1:0);
