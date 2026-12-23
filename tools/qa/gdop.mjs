// الخلوة: (١) افتتاح (أبانا الذي + صلاة افتتاحية قصيرة ٨ صيغ لكل موضوع)، (٢) صلاة يسوع موزّعة بعد المزمور/الفصل/الآباء/التأمل/الترنيمة بشكلين متبادلين وبعدد يزيد. node tools/qa/gdop.mjs [designs] [mode]
const PW=process.env.PW||'/opt/node-tools/node_modules/playwright/index.mjs';
const { chromium }=await import(PW);
import {serve} from './serve.mjs';
const PORT=+process.env.PORT||8777;const srv=process.env.BASE?null:await serve(PORT);const BASE=process.env.BASE||`http://localhost:${PORT}`;
const b=await chromium.launch({executablePath:process.env.CHROME||'/opt/pw-browsers/chromium'});
const DES=['bearer','church','classic','cross','crown','glory','holy','lamp','qalaya','royal','shroud'];const MODES=process.argv[3]?[process.argv[3]]:['dark','light'];
const des=process.argv[2]?process.argv[2].split(','):DES;let bad=0;const fail=m=>{bad++;console.log('  ✗',m)};
const num=s=>+String(s).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/\D/g,'');
let first=true;
for(const d of des)for(const mode of MODES){
  console.log(d,mode);
  const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(([d,m])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}));localStorage.setItem('rafeeq_onboarded','1')},[d,mode]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1200);
  if(first){first=false;
    const D=await p.evaluate(()=>{const G=window.__GD,o={};for(const [k,v] of Object.entries(G.op)){const flat=v.map(x=>x.join(' '));o[k]={n:v.length,lines:v.every(x=>x.length===3),distinct:new Set(flat).size,colloq:v.every(x=>/يا رب/.test(x.join(' ')))}}return {o,keys:Object.keys(G.op)}});
    for(const k of ['gen','tawba','shukr','ishtiyaq','thiqa','dayiq','shafaa']){const r=D.o[k];if(!r)fail('no op set '+k);else{if(r.n!==8)fail(k+' variants '+r.n);if(!r.lines)fail(k+' not 3 lines');if(r.distinct!==8)fail(k+' duplicates');if(!r.colloq)fail(k+' not addressed to الرب')}}}
  const run=async(mode,dur)=>{
    await p.evaluate(()=>{window.__rafeeq.act('guided')});await p.waitForTimeout(500);
    await p.evaluate(([mode,dur])=>{const m=document.querySelector(`.gd-mode[data-m="${mode}"]`);m&&m.click();const d=document.querySelector(`#gdDurs [data-d="${dur}"]`);d&&d.click()},[mode,dur]);await p.waitForTimeout(300);
    await p.evaluate(()=>document.querySelector('[data-a="start"]').click());await p.waitForTimeout(900);const S=[];
    for(let i=0;i<40;i++){const s=await p.evaluate(()=>{const st=document.getElementById('gdStep');if(!st)return null;const sub=(st.querySelector('.gd-cnt .gd-sub')||{}).textContent||'';return {title:((st.querySelector('.gd-sh h3')||{}).textContent||'').trim(),ref:((st.querySelector('.gd-ref')||{}).textContent||''),refs:[...st.querySelectorAll('.gd-ref')].map(x=>x.textContent).join('|'),ps:st.querySelectorAll('.gd-text p').length,sub,arc:(document.getElementById('gdArC')||{}).textContent||'',arrow:(document.getElementById('gdArrow')||{}).textContent||'',ov:document.documentElement.scrollWidth>innerWidth+1,last:!!st.querySelector('[data-a="next"]')&&/إنهاء/.test((st.querySelector('[data-a="next"]')||{}).textContent)}});
      if(!s)break;S.push(s);if(s.last)break;await p.evaluate(()=>document.querySelector('[data-a="next"]').click());await p.waitForTimeout(100)}
    await p.evaluate(()=>{try{document.querySelector('[data-a="exit"]').click()}catch(e){}});await p.waitForTimeout(200);return S};
  for(const [m,dur] of [['thiqa',20],['today',10],['tawba',45]]){
    const S=await run(m,dur),T=S.map(x=>x.title),tag=`${m}/${dur}د`;
    if(!S.length){fail(tag+' no steps');continue}
    if(T[0]!=='افتتاح الخلوة')fail(tag+' first step '+T[0]);
    else{if(!/أبانا الذي/.test(S[0].refs))fail(tag+' opening lacks أبانا الذي');if(S[0].ps<5)fail(tag+' opening paragraphs '+S[0].ps);if(m==='thiqa'&&!/ثقة/.test(S[0].refs))fail(tag+' opening not themed: '+S[0].refs)}
    const J=T.map(x=>x==='صلاة يسوع'||x==='الصلاة السهمية');
    if(J.some((x,i)=>x&&J[i+1]))fail(tag+' adjacent interludes');
    const after=['مزمور','من الكتاب المقدس','من صلوات الآباء','صلاة تأمّلية وقول من أقوال الآباء','ترنيمة أو تمجيد'];
    T.forEach((t,i)=>{if(after.includes(t)&&!J[i+1])fail(tag+' no interlude after '+t)});
    const forms=T.filter((x,i)=>J[i]);if(forms.length<4)fail(tag+' interludes '+forms.length);forms.forEach((f,i)=>{if(f!==(i%2?'الصلاة السهمية':'صلاة يسوع'))fail(tag+' forms not alternating '+forms.join(','))});
    const A=S.filter(x=>x.title==='صلاة يسوع').map(x=>num(x.sub)),B=S.filter(x=>x.title==='الصلاة السهمية').map(x=>num(x.arc.split('/')[1]));
    if(!A.length||A[0]<4||A.some((v,i)=>i&&v<A[i-1]))fail(tag+' breath counts '+A);
    if(!B.length||B.some((v,i)=>i&&v<B[i-1])||B[0]<3)fail(tag+' arrow counts '+B);
    if(S.some(x=>x.ov))fail(tag+' h-overflow');
    if(S.some(x=>x.title==='صلاة يسوع'&&/\bgd-big\b/.test('')))fail('x');
  }
  if(errs.length)fail('errs '+errs[0]);await p.close();
}
await b.close();srv&&srv.close&&srv.close();console.log(bad?`FAIL ${bad}`:'PASS');process.exit(bad?1:0);
