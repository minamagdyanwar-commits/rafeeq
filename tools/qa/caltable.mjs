// جدول السنين في التقويم (الأصوام والبرامون والأعياد): ثوابت الحساب لكل السنوات ١٩٠٠–٢٠٩٩ + العرض على كل التصاميم × الوضعين × ٣٩٠/٣٦٠/٧٦٨.
// node tools/qa/caltable.mjs [تصاميم] [dark|light] [--data]   (FP=130 لحجم الخط)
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
/* ١) الحساب: ثوابت كل سنة + قواعد البرامون + تواريخ قيامة معروفة */
{const {p}=await boot('classic','dark',390);
 const r=await p.evaluate(()=>{const C=window.__copCal,bad=[],dn=d=>Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5),W=['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
  const known={2024:'5-5',2025:'4-20',2026:'4-12',2027:'5-2',2028:'4-16',2029:'4-8',2030:'4-28',2031:'4-13'};const knownBad=[];
  for(let y=1900;y<=2099;y++){const R=C.yearRow(y),E=R.easter,id=s=>y+': '+s;
   if(E.getDay()!==0)bad.push(id('القيامة ليست أحدًا'));
   if(known[y]){const k=(E.getMonth()+1)+'-'+E.getDate();if(k!==known[y])knownBad.push(y+' '+k+' ≠ '+known[y])}
   const L=R.lent,J=R.jonah,A=R.apostles,V=R.virgin,AD=R.adv;
   if(dn(L.to)-dn(L.from)+1!==55||L.from.getDay()!==1||dn(E)-dn(L.to)!==1)bad.push(id('الصوم الكبير'));
   if(dn(J.to)-dn(J.from)+1!==3||J.from.getDay()!==1||dn(R.nineveh)-dn(J.to)!==1)bad.push(id('نينوى'));
   if(A.from.getDay()!==1||dn(R.apostlesFeast)-dn(A.to)!==1||C.coptic(R.apostlesFeast).m!==11||C.coptic(R.apostlesFeast).d!==5)bad.push(id('الرسل'));
   if(dn(V.to)-dn(V.from)+1!==15||C.coptic(V.from).m!==12||C.coptic(V.from).d!==1||C.coptic(V.to).d!==15)bad.push(id('العذراء'));
   if(dn(AD.to)-dn(AD.from)+1!==43||C.coptic(AD.from).m!==3||C.coptic(AD.from).d!==16||C.coptic(AD.to).m!==4||C.coptic(AD.to).d!==28||AD.to.getFullYear()!==y||dn(R.nat)-dn(AD.to)!==1)bad.push(id('صوم الميلاد (ينتهي قبل الميلاد بيوم)'));
   if(C.coptic(R.nat).m!==4||C.coptic(R.nat).d!==29||C.coptic(R.epi).m!==5||C.coptic(R.epi).d!==11)bad.push(id('تاريخ الميلاد/الغطاس'));
   for(const [P,F,n] of [[R.pmNat,R.nat],[R.pmEpi,R.epi]]){const w=F.getDay(),exp=w===0?2:w===1?3:1;if(P.days!==exp||dn(P.to)!==dn(F)-1||dn(P.to)-dn(P.from)+1!==exp)bad.push(id('البرامون '+P.name+' عيد '+W[w]))}
   /* dayInfo يوافق البرامون: كل أيامه paramoun وما قبلها/بعدها لا */
   for(const P of [R.pmNat,R.pmEpi]){for(let k=-1;k<=P.days;k++){const d=new Date(P.from.getFullYear(),P.from.getMonth(),P.from.getDate()+k,12);const i=C.dayInfo(d);const should=k>=0&&k<P.days;if(!!i.paramoun!==should)bad.push(id('dayInfo '+P.name+' '+k))}}
   if(R.cy!==C.coptic(new Date(y,8,12,12)).y)bad.push(id('سنة قبطية'));
  }
  return {bad:bad.slice(0,12),n:bad.length,knownBad}});
 say(r.n===0,`ثوابت الحساب ١٩٠٠–٢٠٩٩: ${r.n} مخالفة ${r.bad.join(' | ')}`);say(!r.knownBad.length,`قيامات معروفة: ${r.knownBad.join(', ')}`);
 /* حالات برامون محددة: ٢٠٢٦ الغطاس اثنين → ٣ أيام (١٦–١٨ يناير)، ٢٠٢٩ الميلاد أحد → يومان (٥–٦ يناير) */
 const s=await p.evaluate(()=>{const C=window.__copCal,f=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(),a=C.paramoun(2026,'epi'),b=C.paramoun(2029,'nat'),c=C.paramoun(2026,'nat');return [f(a.from)+'→'+f(a.to)+' '+a.days,f(b.from)+'→'+f(b.to)+' '+b.days,f(c.from)+'→'+f(c.to)+' '+c.days]});
 say(s[0]==='2026-1-16→2026-1-18 3',`برامون الغطاس ٢٠٢٦ (${s[0]})`);say(s[1]==='2029-1-5→2029-1-6 2',`برامون الميلاد ٢٠٢٩ (${s[1]})`);say(s[2]==='2026-1-6→2026-1-6 1',`برامون الميلاد ٢٠٢٦ (${s[2]})`);
 await p.close()}
if(process.argv.includes('--data')){await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS (بيانات)');process.exit(fail?1:0)}
/* ٢) العرض */
for(const d of DES)for(const m of MODES)for(const w of [390,360,768]){
  const {p,errs}=await boot(d,m,w),tag=`${d}/${m}/${w}`;
  await p.evaluate(()=>{__rafeeq.show('cal',{top:1})});await p.waitForTimeout(700);
  await p.evaluate(()=>{const t=[...document.querySelectorAll('#calBody [data-ct]')].find(x=>x.dataset.ct==='t');t&&t.click()});await p.waitForTimeout(500);
  const r=await p.evaluate(()=>{const t=document.querySelector('#calBody .cal-yt');if(!t)return null;const rows=[...t.querySelectorAll('tbody tr')],sc=document.querySelector('.cal-yscroll'),hd=[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim());return {rows:rows.length,hd,first:rows[0]&&rows[0].querySelector('th b').textContent,cur:!!t.querySelector('tr.now'),ov:document.documentElement.scrollWidth>innerWidth+1,scrollable:sc.scrollWidth>sc.clientWidth,empty:[...t.querySelectorAll('tbody td')].filter(c=>!c.textContent.trim()).length,stick:getComputedStyle(t.querySelector('tbody th.yr')).position,tabsOv:(()=>{const u=document.querySelector('#calBody .u-tabs');return u.scrollWidth>u.clientWidth})()}});
  say(!!r,`${tag} جدول السنين يظهر`);if(!r){await p.close();continue}
  say(r.rows===20,`${tag} ٢٠ صفًّا (${r.rows})`);say(r.cur,`${tag} صف السنة الحالية مميَّز`);say(!r.ov,`${tag} بلا تمرير أفقي للصفحة`);say(r.stick==='sticky',`${tag} عمود السنة ثابت (${r.stick})`);say(!r.empty,`${tag} خلايا فارغة ${r.empty}`);say(r.hd.length===16&&r.hd[0]==='السنة',`${tag} ١٥ عمودًا (الكل) (${r.hd.length-1})`);
  const ord=['صوم الميلاد','برامون الميلاد','عيد الميلاد','برامون الغطاس','عيد الغطاس','صوم يونان','عيد نينوى','الصوم الكبير','أحد الشعانين','عيد القيامة','عيد الصعود','عيد العنصرة','صوم الرسل','عيد الرسل','صوم العذراء'];
  say(ord.every((o,i)=>(r.hd[i+1]||'').startsWith(o)),`${tag} ترتيب الأعمدة = ترتيب أصوام السنة (${r.hd.slice(1,6).join(' | ')}…)`);
  /* الأصوام: صوم الميلاد ٤٣ يومًا في أول صف */
  const f=await p.evaluate(()=>{const c=[...document.querySelectorAll('.cal-yt tbody tr')][0].children;return {adv:c[1].textContent.replace(/\s+/g,' '),lent:c[8].textContent.replace(/\s+/g,' ')}});
  say(/٤٣ يومًا/.test(f.adv)&&/٥٥ يومًا/.test(f.lent),`${tag} المدد ظاهرة (${f.lent.slice(0,40)}…)`);
  /* البرامون والأعياد */
  await p.evaluate(()=>document.querySelector('[data-tg="b"]').click());await p.waitForTimeout(400);
  const g=await p.evaluate(()=>{const t=document.querySelector('.cal-yt');return {hd:[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim()),row:[...t.querySelectorAll('tbody tr')][0].textContent.replace(/\s+/g,' '),pr:document.querySelector('.cal-note').textContent.includes('البرامون للميلاد والغطاس فقط')}});
  say(g.hd.length===11&&g.hd.includes('برامون الميلاد')&&g.hd.includes('برامون الغطاس'),`${tag} رؤوس البرامون والأعياد (${g.hd.length})`);say(g.pr,`${tag} شرح قاعدة البرامون`);
  await p.evaluate(()=>document.querySelector('[data-tg="f"]').click());await p.waitForTimeout(300);
  const gf=await p.evaluate(()=>[...document.querySelectorAll('.cal-yt thead th')].map(x=>x.textContent.trim()));
  say(gf.length===6&&gf[1].startsWith('صوم الميلاد')&&gf[2].startsWith('صوم يونان')&&gf[3].startsWith('الصوم الكبير')&&gf[4].startsWith('صوم الرسل')&&gf[5].startsWith('صوم العذراء'),`${tag} الأصوام بالترتيب (${gf.slice(1).join(' | ')})`);
  /* تنقّل السنوات واختيار السنة */
  await p.evaluate(()=>document.querySelector('[data-ty="20"]').click());await p.waitForTimeout(300);
  const y2=await p.evaluate(()=>document.querySelector('.cal-yt tbody tr th b').textContent);
  await p.evaluate(()=>{const s=document.getElementById('calTblSel');s.value='2060';s.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(300);
  const y3=await p.evaluate(()=>document.querySelector('.cal-yt tbody tr th b').textContent);
  say(y2.length>0&&y3==='٢٠٦٠',`${tag} التنقل بين السنوات (${y2}→${y3})`);
  /* الضغط على تاريخ يفتح الشهر */
  await p.evaluate(()=>{document.querySelector('[data-tg="all"]').click()});await p.waitForTimeout(300);
  const nav=await p.evaluate(async()=>{const b=document.querySelector('.cal-yt .yc');b.click();await new Promise(r=>setTimeout(r,500));return {grid:!!document.querySelector('#calBody .cal-grid'),on:(document.querySelector('#calBody .u-tabs .on')||{}).dataset.ct}});
  say(nav.grid&&nav.on==='m',`${tag} الضغط على تاريخ يفتح الشهر (${JSON.stringify(nav)})`);
  say(!errs.length,`${tag} أخطاء ${errs.join('|')}`);await p.close()}
await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS');process.exit(fail?1:0);
