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
  const EXP=['مقدمة الصلاة','صلاة باكر','ختام باكر','صلاة الثالثة','صلاة السادسة','صلاة التاسعة','صلاة الغروب','صلاة النوم','ختام النوم','الخدمة الأولى','الخدمة الثانية','الخدمة الثالثة','ارحمنا يا الله ثم ارحمنا','الصلاة الارتجالية'];
  if(JSON.stringify(r.titles)!==JSON.stringify(EXP))fail('order '+JSON.stringify(r.titles));
  if(!r.day||r.tag!=='دمج اليوم')fail('not day mode '+r.tag);
  if(r.pair.length!==9)fail('pair '+r.pair);
  if(!r.req||r.reqNext!=='الصلاة الارتجالية')fail('requests placement: '+r.reqNext);
  if(r.ov)fail('h-overflow');
  const minP=[6,5,5,7,7,7,7,5,7,7,7,7];minP.forEach((n,i)=>{if(r.parts[i]<n)fail('parts of '+EXP[i]+' = '+r.parts[i]+' < '+n)});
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
