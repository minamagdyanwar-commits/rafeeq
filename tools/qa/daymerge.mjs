// «دمج اليوم» في الأجبية: باكر (مقدمة كاملة، مزمور، إنجيل، قطع، ختام، تحليل) ← الثالثة ← السادسة ← التاسعة ← الغروب ← النوم (مع ختامه كاملًا)، مع قسم «طلبات». node tools/qa/daymerge.mjs [designs] [mode]
const PW=process.env.PW||'/opt/node-tools/node_modules/playwright/index.mjs';
const { chromium }=await import(PW);
import {serve} from './serve.mjs';
const PORT=+process.env.PORT||8777;const srv=process.env.BASE?null:await serve(PORT);const BASE=process.env.BASE||`http://localhost:${PORT}`;
const b=await chromium.launch({executablePath:process.env.CHROME||'/opt/pw-browsers/chromium'});
const DES=['bearer','church','classic','cross','crown','glory','holy','lamp','qalaya','royal','shroud'];const MODES=process.argv[3]?[process.argv[3]]:['dark','light'];
const des=process.argv[2]?process.argv[2].split(','):DES;let bad=0;const fail=m=>{bad++;console.log('  ✗',m)};
for(const d of des)for(const mode of MODES)for(const W of [390,360,768]){
  console.log(d,mode,W);
  const p=await b.newPage({viewport:{width:W,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(([d,m])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}));localStorage.setItem('rafeeq_onboarded','1')},[d,mode]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1300);
  await p.evaluate(()=>{const b=[...document.querySelectorAll('nav button, nav a, .u-nav button, [role=tab]')].find(x=>x.textContent.trim()==='الصلاة');b&&b.click()});await p.waitForTimeout(700);
  await p.evaluate(()=>{window.openHoursDrawer&&openHoursDrawer()});await p.waitForTimeout(300);
  const vis=await p.evaluate(()=>{const e=document.getElementById('hoursDayGo');if(!e)return null;const r=e.getBoundingClientRect();return {w:r.width,h:r.height,inView:r.right<=innerWidth+1&&r.left>=-1}});
  if(!vis||!vis.w)fail('day button not visible '+JSON.stringify(vis));else if(!vis.inView)fail('day button off-screen');
  await p.evaluate(()=>document.getElementById('hoursDayGo').click());await p.waitForTimeout(1000);
  const r=await p.evaluate(()=>{const mv=document.getElementById('mergedViewArea');const secs=[...mv.querySelectorAll('details.merged-section')];const t=x=>((x.querySelector('.acc-title')||{}).firstChild||{}).textContent||'';const st=__k.getState();const c=st.mergedContent;
    return {titles:secs.map(t).map(x=>x.trim()),tag:(mv.querySelector('.merged-view-tag')||{}).textContent,day:!!(c&&c.day),pair:st.mergedPair,ov:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,reqNext:(()=>{const q=mv.querySelector('#v70pray');return q&&q.nextElementSibling?t(q.nextElementSibling).trim():''})(),parts:secs.map(x=>x.querySelectorAll('.part-btn').length),req:!!mv.querySelector('#v70pray')}});
  const EXP=['مقدمة الصلاة','صلاة باكر','ختام باكر','صلاة الثالثة','صلاة السادسة','صلاة التاسعة','صلاة الغروب','صلاة النوم','ختام النوم','الخدمة الأولى','الخدمة الثانية','الخدمة الثالثة','الصلاة الارتجالية','ارحمنا يا الله ثم ارحمنا'];
  if(JSON.stringify(r.titles)!==JSON.stringify(EXP))fail('order '+JSON.stringify(r.titles));
  if(!r.day||r.tag!=='دمج اليوم')fail('not day mode '+r.tag);
  if(r.pair.length!==9)fail('pair '+r.pair);
  if(!r.req||r.reqNext!=='الصلاة الارتجالية')fail('requests placement: '+r.reqNext);
  /* ترتيب الختام وتفاصيل نصف الليل والارتجالية والمزمور ١١٨ (٨ مرات عشوائية) */
  const tl=await p.evaluate(()=>{const c=__k.getState().mergedContent,g=t=>c.sections.find(s=>s.title===t);const lab=s=>Object.values(s.parts).map(x=>x.label);const it=s=>Object.values(s.parts).map(x=>x.items[0]&&x.items[0].id);return {bk:lab(g('ختام باكر')),nm:lab(g('ختام النوم')),n1:lab(g('الخدمة الأولى')),n2:lab(g('الخدمة الثانية')),n3:lab(g('الخدمة الثالثة')),tf:(g('ختام النوم').parts.p0.items[0].text[0]||''),imp:g('الصلاة الارتجالية').items[0].text.length,last:c.sections[c.sections.length-1].title}});
  const CL=['قدوس الله','أبانا الذي','السلام لك','مقدمة قانون الإيمان','قانون الإيمان','كيرياليسون','قدوس قدوس قدوس','أبانا الذي'];
  const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  if(!eq(tl.bk.slice(0,9),['تسبحة الملائكة',...CL]))fail('bakr close '+tl.bk);
  if(!eq(tl.nm.slice(0,9),['تفضّل يا رب',...CL]))fail('noum close '+tl.nm);
  if(!/اللَّيلَةِ|الليلة/.test(tl.tf))fail('tafaddal not night: '+tl.tf.slice(0,60));
  if(!tl.bk.includes('تحليل')||!tl.nm.includes('تحليل'))fail('closing tahleel missing');
  if(tl.n1.some(x=>/تحليل/.test(x))||tl.n2.some(x=>/تحليل/.test(x)))fail('tahleel in service 1/2');
  if(!tl.n3.some(x=>/تحليل/.test(x)))fail('no tahleel in service 3');
  if(tl.imp!==5)fail('improv lines '+tl.imp);
  if(tl.last!=='ارحمنا يا الله ثم ارحمنا')fail('last section '+tl.last);
  let p118=0;for(let i=0;i<8;i++){await p.evaluate(()=>document.getElementById('mergedBackBtn').click());await p.waitForTimeout(150);await p.evaluate(()=>{window.openHoursDrawer&&openHoursDrawer()});await p.waitForTimeout(150);await p.evaluate(()=>document.getElementById('hoursDayGo').click());await p.waitForTimeout(500);
    p118+=await p.evaluate(()=>__k.getState().mergedContent.sections.filter(s=>/^الخدمة/.test(s.title)).reduce((n,s)=>n+Object.values(s.parts).filter(x=>x.items[0]&&/١١٧ \(١١٨\)/.test((x.items[0].title||'')+(x.items[0].ref||''))).length,0))}
  if(p118)fail('Ps 118 appeared '+p118+' times in midnight services');
  if(r.ov)fail('h-overflow');
  const minP=[6,5,9,7,7,7,7,5,9,6,6,7];minP.forEach((n,i)=>{if(r.parts[i]<n)fail('parts of '+EXP[i]+' = '+r.parts[i]+' < '+n)});
  /* سحب داخل صلاة الثالثة: يمينًا = التالي، يسارًا = السابق */
  const act=()=>p.evaluate(()=>{const s=document.getElementById('mergedSection3');return ((s.querySelector('.part-btn.active')||{}).textContent||'').trim()});
  await p.evaluate(()=>{const s=document.getElementById('mergedSection3');s.open=true;s.scrollIntoView()});await p.waitForTimeout(300);
  const a0=await act();
  const sw=(dx)=>p.evaluate((dx)=>{const s=document.getElementById('mergedSection3');const el=s.querySelector('.content-card')||s.querySelector('.acc-body');const r=el.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+Math.min(r.height/2,150);const mk=(type,cx)=>{const tc=new Touch({identifier:7,target:el,clientX:cx,clientY:y});el.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches:type==='touchend'?[]:[tc],changedTouches:[tc]}))};mk('touchstart',x);mk('touchend',x+dx)},dx);
  await sw(120);await p.waitForTimeout(500);const a1=await act();
  await sw(-120);await p.waitForTimeout(500);const a2=await act();
  if(a0!=='مزمور'||a1!=='إنجيل'||a2!=='مزمور')fail('swipe '+[a0,a1,a2].join('>'));
  if(errs.length)fail('errs '+errs[0]);await p.close();
}
await b.close();srv&&srv.close&&srv.close();console.log(bad?`FAIL ${bad}`:'PASS');process.exit(bad?1:0);
