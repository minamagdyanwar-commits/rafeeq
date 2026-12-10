// محتوى الخلوة الفردية: لكل نمط ≥٦ خيارات في كل فقرة (مزمور/كتاب/صلوات الآباء/تأمّلية/أقوال)، والترنيمة قطعة عشوائية واحدة من لحنين فقط
// من كل الألحان والترانيم المسجَّلة (افتح فاي بالتسبيح، طلبتك من عمق قلبي، وباقي الترانيم)، وتنوّع فعلي عبر جلسات متتالية. node tools/qa/gdcontent.mjs [--data]
const PW=process.env.PW||'/opt/node-tools/node_modules/playwright/index.mjs';
const { chromium }=await import(PW);
import {serve} from './serve.mjs';
const PORT=+process.env.PORT||8777,BASE=process.env.BASE||`http://localhost:${PORT}`;
const srv=process.env.BASE?null:await serve(PORT);
const b=await chromium.launch({executablePath:process.env.CHROME||'/opt/pw-browsers/chromium'});
let fail=0;const say=(ok,m)=>{if(!ok)fail++;if(!ok||process.env.V)console.log((ok?'ok   ':'FAIL ')+m)};
const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
await p.addInitScript(()=>localStorage.setItem('rafeeq_onboarded','1'));await p.goto(BASE+'/index.html');await p.waitForTimeout(1500);
/* ١) أعداد المخازن لكل نمط */
const D=await p.evaluate(()=>{const G=window.__GD,M=['tawba','shukr','ishtiyaq','thiqa','dayiq','shafaa'],map={ثقة:'thiqa',توبة:'tawba',اشتياق:'ishtiyaq',شفاعة:'shafaa',شكر:'shukr',ضيق:'dayiq'};
  const cnt=(n,tags)=>{const o={};M.forEach(m=>o[m]=Array.from({length:n},(_,i)=>i).filter(i=>(' '+(tags(i)||'')+' ').includes(' '+m+' ')).length);return o};
  const pool=(window.__hymnsKhalwaPool?window.__hymnsKhalwaPool():[]).map(h=>h.id);
  return {ps:(()=>{const o={};M.forEach(m=>o[m]=G.ps.filter(x=>map[x[1]]===m).length);return o})(),pa:cnt(G.pa.length,i=>G.pt[i]),fp:cnt(G.fp.length,i=>G.ft[i]),ct:cnt(G.ct.length,i=>G.cg[i]),fs:cnt(G.fs.length,i=>G.sg[i]),lens:{ct:G.ct.length,cg:G.cg.length,fp:G.fp.length,ft:G.ft.length,pa:G.pa.length,pt:G.pt.length,fs:G.fs.length,sg:G.sg.length},pool}});
for(const k of ['ps','pa','fp','ct','fs'])for(const [m,n] of Object.entries(D[k]))say(n>=6,`${k} / ${m}: ${n} خيارات (≥٦)`);
say(D.lens.ct===D.lens.cg&&D.lens.fp===D.lens.ft&&D.lens.pa===D.lens.pt&&D.lens.fs===D.lens.sg,`طول المحتوى = طول الوسوم (${JSON.stringify(D.lens)})`);
say(D.pool.length>=17&&D.pool.includes('afta7_fay')&&D.pool.includes('epsalia_talabtak')&&D.pool.includes('farhan_beek'),`مخزن الترنيمة = كل الألحان والترانيم (${D.pool.length})`);
if(process.argv.includes('--data')){await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS (بيانات)');process.exit(fail?1:0)}
/* ٢) التنوّع عبر جلسات متتالية لكل نمط */
const run=async(mode,dur)=>{
  await p.evaluate(()=>{window.__rafeeq.act('guided')});await p.waitForTimeout(500);
  await p.evaluate(([mode,dur])=>{const m=document.querySelector(`.gd-mode[data-m="${mode}"]`);m&&m.click();const d=document.querySelector(`#gdDurs [data-d="${dur}"]`);d&&d.click()},[mode,dur]);await p.waitForTimeout(300);
  await p.evaluate(()=>document.querySelector('[data-a="start"]').click());await p.waitForTimeout(900);
  const seg={};
  for(let i=0;i<20;i++){const s=await p.evaluate(()=>{const st=document.getElementById('gdStep');if(!st)return null;return {title:(st.querySelector('.gd-sh h3')||{}).textContent,ref:(st.querySelector('.gd-ref')||{}).textContent,txt:(st.querySelector('.gd-scr')||st).textContent.trim().slice(0,60),sub:((st.querySelector('.gd-quote')||{}).textContent||'').slice(0,40),last:/إنهاء/.test((st.querySelector('[data-a="next"]')||{}).textContent||'')}});
    if(!s)break;seg[s.title]=s;if(s.last)break;await p.evaluate(()=>document.querySelector('[data-a="next"]').click());await p.waitForTimeout(150)}
  await p.evaluate(()=>{try{document.querySelector('[data-a="exit"]').click()}catch(e){}});await p.waitForTimeout(200);return seg};
const N=+process.env.N||8;
for(const mode of ['tawba','shukr','ishtiyaq','thiqa','dayiq','shafaa'])for(const dur of [10,20,45]){
  const keys={ps:new Set(),fp:new Set(),ct:new Set(),hm:new Set(),pa:new Set(),fs:new Set()};let hmOk=true;
  for(let i=0;i<N;i++){const s=await run(mode,dur);
    const g=t=>s[t]&&(s[t].ref||s[t].txt);keys.ps.add(g('مزمور'));keys.pa.add(g('من الكتاب المقدس'));keys.fp.add(g('من صلوات الآباء'));const ct=s['صلاة تأمّلية وقول من أقوال الآباء'];keys.ct.add(g('صلاة تأمّلية وقول من أقوال الآباء'));ct&&keys.fs.add(ct.sub||ct.txt);
    const hm=s['ترنيمة أو تمجيد'];if(!hm||!(hm.ref||'').trim())hmOk=false;else keys.hm.add(hm.ref+'|'+hm.txt)}
  const tag=`${mode}/${dur}د`;
  say(hmOk,`${tag}: ترنيمة/لحن واحد في كل جلسة`);
  say(keys.ps.size>=4,`${tag}: ${keys.ps.size} مزامير مختلفة في ${N} جلسات`);say(keys.pa.size>=4,`${tag}: ${keys.pa.size} مقاطع كتابية مختلفة`);say(keys.fp.size>=4,`${tag}: ${keys.fp.size} صلوات آباء مختلفة`);say(keys.ct.size>=4,`${tag}: ${keys.ct.size} تأمّليات مختلفة`);say(keys.hm.size>=3,`${tag}: ${keys.hm.size} قطع ترنيمة مختلفة`);
}
/* ٣) تنوّع الترنيمة عبر الجلسات (قطعة واحدة كل مرة) */
const seen=new Set();for(let i=0;i<12;i++){const s=await run('rand',10);const hm=s['ترنيمة أو تمجيد'];hm&&seen.add(hm.ref.trim())}
say(seen.size>=4,`تنوّع الألحان والترانيم عبر ١٢ جلسة: ${seen.size} مختلفة`);
say(!errs.length,`أخطاء ${errs.join('|')}`);
await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS');process.exit(fail?1:0);
