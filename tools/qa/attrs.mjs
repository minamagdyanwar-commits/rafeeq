// رحلة «صفات الله والمسيح من الكتاب» (٨ محطات × ٧ أيام): الهب، الخريطة بمحطاتها الثماني، اليوم الأول، الأقسام الثلاثة، التباين — كل التصميمات × الوضعين × ٣٩٠/٣٦٠/٧٦٨
// node tools/qa/attrs.mjs [تصاميم] [dark|light] [--shots]
import {mkdirSync} from 'node:fs';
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
const SHOTS=process.argv.includes('--shots');if(SHOTS)mkdirSync('tools/qa/reports/attrs',{recursive:true});
let fail=0;const say=(ok,m)=>{if(!ok)fail++;if(!ok||process.env.V)console.log((ok?'ok   ':'FAIL ')+m)};
const lum=c=>{const f=x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const cr=(a,c)=>{const x=lum(a),y=lum(c);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const NAMES=['المحبة','الغفران','ضابط الكل','القوة','الأمانة','الرحمة والحنان','الحضور','الراعي الصالح'];
for(const d of DES)for(const m of MODES)for(const w of [390,360,768]){
  const p=await b.newPage({viewport:{width:w,height:w===768?1024:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
  await p.addInitScript(fp=>{if(fp)localStorage.setItem('rafeeq_fontpct',fp)},process.env.FP||'');
  await p.addInitScript(([d,m])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}));localStorage.setItem('rafeeq_onboarded','1')},[d,m]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1500);const tag=`${d}/${m}/${w}`;
  await p.evaluate(()=>__prog.hub('all'));await p.waitForTimeout(600);
  const h=await p.evaluate(()=>({card:!!document.querySelector('.pg-card[data-prog="attrs"]'),txt:(document.querySelector('.pg-card[data-prog="attrs"]')||{}).innerText||'',ov:document.documentElement.scrollWidth>innerWidth+1}));
  say(h.card&&/٥٦/.test(h.txt),`${tag} بطاقة الرحلة في الهب («${h.txt.replace(/\s+/g,' ').slice(0,50)}»)`);say(!h.ov,`${tag} هب بلا تمرير أفقي`);
  await p.evaluate(()=>{try{__prog.close()}catch(e){};__prog.open('attrs')});await p.waitForTimeout(800);
  const mp=await p.evaluate(()=>({nodes:document.querySelectorAll('.pg-path .nd').length,lab:[...document.querySelectorAll('.pg-path .lb,.pg-path .sg')].map(e=>e.textContent.trim()).join('|'),ov:document.documentElement.scrollWidth>innerWidth+1}));
  say(mp.nodes===56,`${tag} ٥٦ عقدة (${mp.nodes})`);
  say(NAMES.slice(0,3).every(n=>mp.lab.includes(n)),`${tag} محطات على الخريطة (${mp.lab.slice(0,80)})`);say(!mp.ov,`${tag} الخريطة بلا تمرير أفقي`);
  await p.evaluate(()=>__prog.day(1));await p.waitForTimeout(700);
  const r=await p.evaluate(()=>{const pg=document.querySelector('#progDay');
   function bgOf(el){const L=[];for(let e=el;e;e=e.parentElement){const c=getComputedStyle(e).backgroundColor,mm=c.match(/[\d.]+/g);if(mm&&(mm[3]===undefined||+mm[3]>0)){L.push(mm.map(Number));if(mm[3]===undefined||+mm[3]===1)break}}let base=[255,255,255];if(!L.length||(L[L.length-1].length===4&&L[L.length-1][3]<1)){const cs=getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);if(cs)base=cs.slice(0,3).map(Number)}L.reverse().forEach(l=>{const a=l.length===4?l[3]:1;base=[0,1,2].map(i=>base[i]*(1-a)+l[i]*a)});return base}
   const fg=el=>getComputedStyle(el).color.match(/[\d.]+/g).slice(0,3).map(Number);
   const secs=[...document.querySelectorAll('#progDay .pd-r')],hs=secs.map(s=>s.querySelector('h4').textContent.trim());
   const c=[];secs.forEach(s=>{for(const e of [s.querySelector('h4'),s.querySelector('p')])if(e&&e.textContent.trim())c.push([fg(e),bgOf(e)])});
   const bgL=pg?(()=>{const bb=bgOf(pg);return (0.2126*bb[0]+0.7152*bb[1]+0.0722*bb[2])/255})():null;
   return {on:!!(pg&&pg.classList.contains('on')),hs,c,bgL,head:(pg.querySelector('.pd-c small')||{}).textContent||'',h2:(pg.querySelector('.pd-c h2')||{}).textContent||'',quote:!!pg.querySelector('.pd-v,.pd-verse,article'),ov:document.documentElement.scrollWidth>innerWidth+1}});
  say(r.on&&r.hs.join('|')==='الآية أو الموقف|ماذا يكشف عن صفته؟|صلاة قصيرة',`${tag} أقسام اليوم (${r.hs.join('|')})`);
  say(/اليوم ١ من ٥٦/.test(r.head)&&/المحبة/.test(r.head),`${tag} عنوان اليوم يذكر المحطة (${r.head})`);
  say(r.quote,`${tag} نص الآية ظاهر`);
  say(r.c.every(([f,bg])=>cr(f,bg)>=4.5),`${tag} تباين (أدنى ${Math.min(...r.c.map(([f,bg])=>cr(f,bg))).toFixed(2)})`);
  say(m==='light'?r.bgL>0.6:r.bgL<0.4,`${tag} يتبع وضع الشاشة (${r.bgL&&r.bgL.toFixed(2)})`);say(!r.ov,`${tag} بلا تمرير أفقي`);
  if(w===390){
   /* إنجاز اليوم الأول يفتح الثاني، والمحطة الثانية تبدأ باليوم الثامن */
   await p.click('#progDay .pd-ok');await p.waitForTimeout(600);
   const st=await p.evaluate(()=>({done:(JSON.parse(localStorage.getItem('rafeeq_prog_v1')||'{}').attrs||{done:{}}).done}));say(!!st.done[1],`${tag} إنجاز اليوم الأول يُحفظ`);
   const stg=await p.evaluate(()=>{const P=__progData.attrs;return {n:P.days.length,st:P.stages.length,at:[0,6,7,13,14,55].map(i=>P.stageAt[i])}});
   say(stg.n===56&&stg.st===8&&JSON.stringify(stg.at)==='[0,0,1,1,2,7]',`${tag} ٧ أيام لكل محطة (${JSON.stringify(stg.at)})`);
  }
  if(SHOTS&&w===390){await p.screenshot({path:`tools/qa/reports/attrs/${d}-${m}-day.png`})}
  say(!errs.length,`${tag} أخطاء ${errs.join('|')}`);await p.close();
}
await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS');process.exit(fail?1:0);
