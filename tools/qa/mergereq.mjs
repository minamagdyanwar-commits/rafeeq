// قسم «طلبات» في الصلاة المدمجة (٢ و٣ ساعات) قبل الصلاة الختامية المدمجة بنفس شكل الساعة الفردية، وظهور كل الطلبات المفتوحة وكل الشكر كاملة في الخلوة. node tools/qa/mergereq.mjs [designs] [mode]
const PW=process.env.PW||'/opt/node-tools/node_modules/playwright/index.mjs';
const { chromium }=await import(PW);
import {serve} from './serve.mjs';
const PORT=+process.env.PORT||8777;const srv=process.env.BASE?null:await serve(PORT);const BASE=process.env.BASE||`http://localhost:${PORT}`;
const b=await chromium.launch({executablePath:process.env.CHROME||'/opt/pw-browsers/chromium'});
const DES=['bearer','church','classic','cross','crown','glory','holy','lamp','qalaya','royal','shroud'];const MODES=process.argv[3]?[process.argv[3]]:['dark','light'];
const des=process.argv[2]?process.argv[2].split(','):DES;let bad=0;const fail=m=>{bad++;console.log('  ✗',m)};
const REQS=['طلبة ١','طلبة ٢','طلبة ٣','طلبة ٤','طلبة ٥','طلبة ٦','طلبة ٧'];
for(const d of des)for(const mode of MODES)for(const W of [390,360,768]){
  console.log(d,mode,W);
  const p=await b.newPage({viewport:{width:W,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(([d,m,R])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}));localStorage.setItem('rafeeq_onboarded','1');localStorage.setItem('rafeeq_me_v1',JSON.stringify({reqs:R.map((t,i)=>({id:'r'+i,t,ts:Date.now()-i,done:0})),verses:[],thx:R.map((t,i)=>({id:'t'+i,t:'شكر '+t,ts:Date.now()-i*1000}))}))},[d,mode,REQS]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1300);
  await p.evaluate(()=>window.__rafeeq.act('pray'));await p.waitForTimeout(700);
  for(const hrs of [['bakr','thalitha'],['bakr','thalitha','sadisa']]){
    await p.evaluate(h=>{const st=__k.getState();st.mergeChecked=h;document.getElementById('hoursMergeGo').click()},hrs);await p.waitForTimeout(900);
    const r=await p.evaluate(()=>{const mv=document.getElementById('mergedViewArea');const q=mv&&mv.querySelector('#v70pray');const secs=[...mv.querySelectorAll('details.acc-card')];const tt=x=>(x.querySelector('.acc-title')||{}).textContent||'';const i=secs.indexOf(q);const nums=secs.map(x=>(x.querySelector('.acc-num')||{}).textContent);const li=q?q.querySelectorAll('li').length:-1;const ov=document.documentElement.scrollWidth>document.documentElement.clientWidth+1;return {has:!!q,next:i>=0&&secs[i+1]?tt(secs[i+1]).trim().slice(0,30):'',prev:i>0?tt(secs[i-1]).trim().slice(0,20):'',nums,li,ov,one:mv.querySelectorAll('#v70pray').length}});
    const tag=hrs.join('+');
    if(!r.has)fail(tag+' no v70pray');
    else{
      if(!/^الصلاة الختامية المدمجة|^ختام الصلاة المدمجة/.test(r.next))fail(tag+' not before closing: '+r.next);
      if(r.li!==7)fail(tag+' requests '+r.li);
      if(r.one!==1)fail(tag+' dup');
      const seq=r.nums.map(x=>String(x).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632)).map(Number);
      if(seq.some((v,k)=>v!==k+1))fail(tag+' numbering '+JSON.stringify(r.nums));
      if(r.ov)fail(tag+' h-overflow');
    }
    await p.evaluate(()=>document.getElementById('mergedBackBtn').click());await p.waitForTimeout(500);
  }
  /* إضافة طلبة من داخل المدمج */
  await p.evaluate(()=>{const st=__k.getState();st.mergeChecked=['bakr','noum'];document.getElementById('hoursMergeGo').click()});await p.waitForTimeout(800);
  await p.evaluate(()=>{const i=document.getElementById('v70rq');i.value='طلبة جديدة';document.querySelector('#mergedViewArea [data-v70="rqadd"]').click()});await p.waitForTimeout(600);
  const n2=await p.evaluate(()=>document.querySelectorAll('#mergedViewArea #v70pray li').length);if(n2!==8)fail('after add '+n2);
  await p.evaluate(()=>document.getElementById('mergedBackBtn').click());
  /* الخلوة: كل الطلبات المفتوحة */
  const kh=await p.evaluate(()=>{const d=document.createElement('div');d.innerHTML=window.__dkKhalwa();return [d.querySelectorAll('[data-v70^="gdans:"]').length,d.querySelectorAll('li:not(:has([data-v70]))').length]});if(kh[0]!==8)fail('khalwa requests '+kh[0]+' (expected 8)');if(kh[1]!==7)fail('khalwa thanks '+kh[1]+' (expected 7)');
  if(errs.length)fail('errs '+errs[0]);await p.close();
}
await b.close();srv&&srv.close&&srv.close();console.log(bad?`FAIL ${bad}`:'PASS');process.exit(bad?1:0);
