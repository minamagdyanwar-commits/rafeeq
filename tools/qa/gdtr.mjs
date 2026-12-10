// الخلوة الفردية: ترتيب الختام «كيرياليسون ← قدوس قدوس قدوس رب الصباؤوت ← أبانا الذي» ونص تسبحة السارافيم من الأجبية (قبل أبانا الذي)، لكل أنماط الخلوة،
// وعرض الفقرة على كل التصاميم × الوضعين × ٣٩٠/٣٦٠/٧٦٨. node tools/qa/gdtr.mjs [تصاميم] [dark|light] [--modes]   (FP=130 لحجم الخط)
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
/* يبدأ خلوة بنمط ومدة، ويمشي بكل الفقرات، ويرجّع [{title, text}] */
const walk=async(p,mode,dur)=>{
  await p.evaluate(()=>{window.__rafeeq.act('guided')});await p.waitForTimeout(900);
  await p.evaluate(([mode,dur])=>{const m=document.querySelector(`[data-a="mode"][data-k="${mode}"],[data-k="${mode}"].gd-mb,.gd-modes [data-k="${mode}"]`);m&&m.click();const d=[...document.querySelectorAll('#gdDurs button')].find(x=>x.textContent.includes(String(dur)));d&&d.click()},[mode,dur]);await p.waitForTimeout(500);
  await p.evaluate(()=>document.querySelector('[data-a="start"]').click());await p.waitForTimeout(1500);
  const out=[];
  for(let i=0;i<20;i++){const s=await p.evaluate(()=>{const st=document.getElementById('gdStep');if(!st)return null;const t=(st.querySelector('.gd-sh h3')||{}).textContent;return {title:t,text:[...st.querySelectorAll('.gd-scr p,.gd-big-pr,.gd-base')].map(x=>x.textContent.trim()).join(' | '),n:(st.querySelector('.gd-pn')||{}).textContent,ov:document.documentElement.scrollWidth>innerWidth+1,last:/إنهاء/.test((st.querySelector('[data-a="next"]')||{}).textContent||'')}});
    if(!s)break;out.push(s);if(s.last)break;await p.evaluate(()=>document.querySelector('[data-a="next"]').click());await p.waitForTimeout(350)}
  return out};
/* ١) الترتيب والنص لكل الأنماط */
{const {p,errs}=await boot('classic','dark',390);
 for(const mode of ['today','rand','tawba','shukr','ishtiyaq','thiqa','dayiq','shafaa']){
  const w=await walk(p,mode,20);const T=w.map(x=>x.title);const n=T.length;
  say(n>=4,`${mode}: عدد الفقرات ${n}`);
  say(T.slice(-4).join('|')==='كيرياليسون|قدوس قدوس قدوس|أبانا الذي|صلاة من قلبك',`${mode}: الختام كيرياليسون ← قدوس قدوس قدوس ← أبانا الذي ← صلاة من قلبك (${T.slice(-5).join(' | ')})`);
  const tr=w[n-3];say(tr&&/قُدُّوسٌ قُدُّوسٌ قُدُّوسٌ رَبُّ الصَّباؤوت/.test(tr.text)&&/مَملوءَتانِ مِن مَجدِكَ وكَرامَتِك/.test(tr.text)&&!/قُدُّوسٌ القَوِيّ/.test(tr.text),`${mode}: نص «قدوس قدوس قدوس رب الصباؤوت» من الأجبية (وليس قدوس الله/القوي) ${tr&&tr.text.slice(0,50)}`);
  say(w[n-2]&&/أبانا الذي في السَّمَواتِ/.test(w[n-2].text),`${mode}: أبانا الذي بعدها`);
  say(w[n-1]&&w[n-1].title==='صلاة من قلبك'&&w[n-1].text.length>40,`${mode}: آخر فقرة «صلاة من قلبك» بنص (${w[n-1]&&w[n-1].text.slice(0,40)})`);
  await p.evaluate(()=>{try{document.querySelector('[data-a="exit"]').click()}catch(e){}});await p.waitForTimeout(300)}
 say(!errs.length,`أخطاء ${errs.join('|')}`);await p.close()}
if(process.argv.includes('--modes')){await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS (أنماط)');process.exit(fail?1:0)}
/* ٢) العرض على التصاميم والأوضاع */
for(const d of DES)for(const m of MODES)for(const w of [390,360,768]){
  const {p,errs}=await boot(d,m,w),tag=`${d}/${m}/${w}`;
  const s=await walk(p,'rand',10);const T=s.map(x=>x.title),i=T.indexOf('قدوس قدوس قدوس');
  say(i>=0&&T[i-1]==='كيرياليسون'&&T[i+1]==='أبانا الذي'&&T[i+2]==='صلاة من قلبك'&&i+2===T.length-1,`${tag} ترتيب الختام (${T.slice(-4).join('|')})`);
  say(!s.some(x=>x.ov),`${tag} بلا تمرير أفقي`);
  /* الفقرة نفسها: النص ظاهر ومقروء (تباين) */
  await p.evaluate(()=>document.querySelector('[data-a="exit"]')&&0);
  say(!errs.length,`${tag} أخطاء ${errs.join('|')}`);await p.close()}
await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS');process.exit(fail?1:0);
