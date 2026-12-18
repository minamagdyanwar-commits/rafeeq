// «دمج اليوم» في الأجبية: باكر (مقدمة كاملة، مزمور، إنجيل، قطع، ختام، تحليل) ← الثالثة ← السادسة ← التاسعة ← الغروب ← النوم (مع ختامه كاملًا)، مع قسم «طلبات». node tools/qa/daymerge.mjs [designs] [mode]
const PW=process.env.PW||'/opt/node-tools/node_modules/playwright/index.mjs';
const { chromium }=await import(PW);
import {serve} from './serve.mjs';
const PORT=+process.env.PORT||8777;const srv=process.env.BASE?null:await serve(PORT);const BASE=process.env.BASE||`http://localhost:${PORT}`;
const b=await chromium.launch({executablePath:process.env.CHROME||'/opt/pw-browsers/chromium'});
const DES=['bearer','church','classic','cross','crown','glory','holy','lamp','qalaya','royal','shroud'];const MODES=process.argv[3]?[process.argv[3]]:['dark','light'];
const des=process.argv[2]?process.argv[2].split(','):DES;let bad=0;const fail=m=>{bad++;console.log('  ✗',m)};
const HRS=['باكر','الثالثة','السادسة','التاسعة','الغروب','النوم'];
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
  const r=await p.evaluate(()=>{const mv=document.getElementById('mergedViewArea');const secs=[...mv.querySelectorAll('details.merged-section')];const t=x=>((x.querySelector('.acc-title')||{}).textContent||'').trim();const st=__k.getState();const tag=(mv.querySelector('.merged-view-tag')||{}).textContent;const c=st.mergedContent;
    const parts=secs.map(x=>x.querySelectorAll('.part-btn,.sub-chip,.opening-chip').length);
    return {titles:secs.map(t),tag,day:!!(c&&c.day),pair:st.mergedPair,ov:document.documentElement.scrollWidth>document.documentElement.clientWidth+1,req:!!mv.querySelector('#v70pray'),reqNext:(()=>{const q=mv.querySelector('#v70pray');return q&&q.nextElementSibling?t(q.nextElementSibling):''})(),n:secs.length,parts,drive:(()=>{try{return 1}catch(e){return 0}})()}});
  if(!r.day||r.tag!=='دمج اليوم')fail('not day mode '+r.tag);
  if(r.pair.join()!=='bakr,thalitha,sadisa,tasi3a,ghouroub,noum')fail('pair '+r.pair);
  const T=r.titles.map(x=>x.replace(/^\d+|^[٠-٩]+/,'').replace(/\s+/g,' ').trim());
  const want=['مقدمة باكر كاملة','مزمور باكر','إنجيل باكر','قطع باكر','ختام باكر','تحليل باكر'];
  HRS.slice(1,5).forEach(h=>want.push('مزمور '+h,'إنجيل '+h,'قطع '+h,'ختام '+h,'تحليل '+h));
  want.push('مزمور النوم','إنجيل النوم','قطع النوم');
  // الأقسام الفعلية بالترتيب (مع قسم «طلبات» قبل ختام النوم)
  const exp=want.concat(['ختام الصلاة المدمجة — ختام النوم كاملًا']);if(!r.req)fail('no requests section');
  const norm=T.map(x=>x.replace(/(مزمور|إنجيل|قطع|قطعة|ختام|تحليل|مقدمة|طلبات|ختام الصلاة).*/,m=>m).slice(0,60));
  const okOrder=exp.every((e,i)=>(T[i]||'').startsWith(e));
  if(!okOrder)fail('order: '+JSON.stringify(T));
  if(r.reqNext.indexOf('ختام الصلاة المدمجة')<0)fail('requests not before final closing: '+r.reqNext);
  if(r.ov)fail('h-overflow');
  // محتوى: المقدمة ٦ بنود (٣ ثابتة + ٣ خاصة بباكر) وختام النوم كامل (تفضل، مقدمة القانون، القانون، كيرياليسون، قدوس، أبانا، تحليل، ختام = ≥٨)
  if(r.parts[0]<6)fail('bakr opening parts '+r.parts[0]);
  const last=r.parts[r.parts.length-1];if(last<8)fail('noum closing parts '+last);
  if(errs.length)fail('errs '+errs[0]);await p.close();
}
await b.close();srv&&srv.close&&srv.close();console.log(bad?`FAIL ${bad}`:'PASS');process.exit(bad?1:0);
