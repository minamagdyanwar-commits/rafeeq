// «صلاة من قلبك» (آخر فقرة في الخلوة، بالعامية): لكل نمط ٦ فتحات/١٨ فقرة/٦ ختامات؛ ٦ نصوص مختلفة لكل مدة (١٠/٢٠/٣٠/٤٥)؛ الطول يزيد مع المدة؛
// وفي الجلسات الفعلية تظهر آخر فقرة بنمط الخلوة وتتبدّل عشوائيًا. node tools/qa/gdip.mjs [--data]
const PW=process.env.PW||'/opt/node-tools/node_modules/playwright/index.mjs';
const { chromium }=await import(PW);
import {serve} from './serve.mjs';
const PORT=+process.env.PORT||8777,BASE=process.env.BASE||`http://localhost:${PORT}`;
const srv=process.env.BASE?null:await serve(PORT);
const b=await chromium.launch({executablePath:process.env.CHROME||'/opt/pw-browsers/chromium'});
let fail=0;const say=(ok,m)=>{if(!ok)fail++;if(!ok||process.env.V)console.log((ok?'ok   ':'FAIL ')+m)};
const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
await p.addInitScript(()=>localStorage.setItem('rafeeq_onboarded','1'));await p.goto(BASE+'/index.html');await p.waitForTimeout(1500);
const D=await p.evaluate(()=>{const G=window.__GD,M=['tawba','shukr','ishtiyaq','thiqa','dayiq','shafaa'],MK=/(مش|دلوقتي|النهارده|عايز|بقى|ده\b|دي\b|كتير|فيه|لسه|ساعات|إيه|ليه|بتاع|اللي|جاي|حاسس|بحب|بقول|هـ|بيّ|ماسك|فاكر)/;const out={};
  for(const m of M){const o=G.ip[m],r={o:o.o.length,b:o.b.length,c:o.c.length,col:o.b.concat(o.o,o.c).filter(x=>MK.test(x)).length/(o.b.length+o.o.length+o.c.length),dup:new Set(o.b.concat(o.o,o.c)).size!==o.b.length+o.o.length+o.c.length,durs:{}};
    for(const d of [10,20,30,45]){const T=[];for(let v=0;v<6;v++)T.push(G.ipText(m,d,v));const J=T.map(x=>x.join(' '));r.durs[d]={distinct:new Set(J).size,avg:Math.round(J.reduce((s,x)=>s+x.split(/\s+/).length,0)/6),ok:T.every(x=>new Set(x).size===x.length&&/آمين\.?$/.test(x[x.length-1]))}}
    out[m]=r}return out});
for(const [m,r] of Object.entries(D)){say(r.o===6&&r.b===18&&r.c===6,`${m}: ٦ فتحات/١٨ فقرة/٦ ختامات (${r.o}/${r.b}/${r.c})`);say(!r.dup,`${m}: لا تكرار حرفي بين القطع`);say(r.col>=0.7,`${m}: نسبة اللهجة العامية ${Math.round(r.col*100)}%`);
  for(const d of [10,20,30,45]){say(r.durs[d].distinct===6,`${m}/${d}د: ٦ نصوص مختلفة (${r.durs[d].distinct})`);say(r.durs[d].ok,`${m}/${d}د: بلا فقرة مكررة داخل النص وتنتهي بـ«آمين»`)}
  say(r.durs[10].avg<r.durs[20].avg&&r.durs[20].avg<r.durs[30].avg&&r.durs[30].avg<r.durs[45].avg,`${m}: الطول يزيد مع المدة (${[10,20,30,45].map(d=>r.durs[d].avg).join(' < ')})`);
  say(r.durs[10].avg<=90&&r.durs[45].avg>=200,`${m}: ١٠ دقايق قصيرة (${r.durs[10].avg}) و٤٥ دقيقة دسمة (${r.durs[45].avg})`)}
if(process.argv.includes('--data')){await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS (بيانات)');process.exit(fail?1:0)}
/* جلسات فعلية */
const run=async(mode,dur)=>{
  await p.evaluate(()=>{window.__rafeeq.act('guided')});await p.waitForTimeout(500);
  await p.evaluate(([mode,dur])=>{const m=document.querySelector(`[data-k="${mode}"]`);m&&m.click();const d=[...document.querySelectorAll('#gdDurs button')].find(x=>x.textContent.includes(String(dur)));d&&d.click()},[mode,dur]);await p.waitForTimeout(300);
  await p.evaluate(()=>document.querySelector('[data-a="start"]').click());await p.waitForTimeout(900);let last=null;
  for(let i=0;i<20;i++){const s=await p.evaluate(()=>{const st=document.getElementById('gdStep');if(!st)return null;return {title:(st.querySelector('.gd-sh h3')||{}).textContent,ref:(st.querySelector('.gd-ref')||{}).textContent||'',words:((st.querySelector('.gd-scr')||{}).textContent||'').trim().split(/\s+/).length,txt:((st.querySelector('.gd-scr')||{}).textContent||'').trim().slice(0,50),last:/إنهاء/.test((st.querySelector('[data-a="next"]')||{}).textContent||'')}});
    if(!s)break;last=s;if(s.last)break;await p.evaluate(()=>document.querySelector('[data-a="next"]').click());await p.waitForTimeout(120)}
  await p.evaluate(()=>{try{document.querySelector('[data-a="exit"]').click()}catch(e){}});await p.waitForTimeout(200);return last};
const LAB={tawba:'توبة',shukr:'شكر',ishtiyaq:'اشتياق',thiqa:'ثقة',dayiq:'ضيق',shafaa:'شفاعة'};
for(const mode of Object.keys(LAB)){const seen=new Set();let w10=0,w45=0;
  for(let i=0;i<6;i++){const l=await run(mode,10);say(l&&l.title==='صلاة من قلبك'&&l.ref.includes(LAB[mode]),`${mode}/١٠د: آخر فقرة «صلاة من قلبك» بنمط ${LAB[mode]} (${l&&l.title} | ${l&&l.ref})`);if(l){seen.add(l.txt);w10+=l.words}}
  say(seen.size>=3,`${mode}/١٠د: ${seen.size} نصوص مختلفة في ٦ جلسات`);
  const l45=await run(mode,45);w45=l45?l45.words:0;say(l45&&l45.title==='صلاة من قلبك'&&l45.words>=180,`${mode}/٤٥د: صلاة طويلة (${w45} كلمة)`);say(w45>w10/6*2.5,`${mode}: ٤٥د أطول بوضوح من ١٠د (${w45} مقابل ${Math.round(w10/6)})`)}
say(!errs.length,`أخطاء ${errs.join('|')}`);
await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS');process.exit(fail?1:0);
