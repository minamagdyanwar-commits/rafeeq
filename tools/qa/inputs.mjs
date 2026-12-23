// وضوح النص المكتوب في حقول الكتابة (صوت الله + ملاحظة سريعة + تاريخ التدوين) في كل التصاميم والوضعين: تباين النص مع خلفية الحقل الفعلية ≥ ٤٫٥. node tools/qa/inputs.mjs [designs] [mode]
const PW=process.env.PW||'/opt/node-tools/node_modules/playwright/index.mjs';
const { chromium }=await import(PW);
import {serve} from './serve.mjs';
const PORT=+process.env.PORT||8777;const srv=process.env.BASE?null:await serve(PORT);const BASE=process.env.BASE||`http://localhost:${PORT}`;
const b=await chromium.launch({executablePath:process.env.CHROME||'/opt/pw-browsers/chromium'});
const DES=['bearer','church','classic','cross','crown','glory','holy','lamp','qalaya','royal','shroud'];const MODES=process.argv[3]?[process.argv[3]]:['dark','light'];
const des=process.argv[2]?process.argv[2].split(','):DES;let bad=0;const fail=m=>{bad++;console.log('  ✗',m)};
for(const d of des)for(const mode of MODES){
  console.log(d,mode);
  const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(([d,m])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}));localStorage.setItem('rafeeq_onboarded','1')},[d,mode]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1000);
  const measure=sel=>p.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return null;const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true});cv.canvas.width=cv.canvas.height=1;const rgba=c=>{cv.clearRect(0,0,1,1);cv.fillStyle='#000';cv.fillStyle=c;cv.fillRect(0,0,1,1);const q=cv.getImageData(0,0,1,1).data;return [q[0],q[1],q[2],q[3]/255]};const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
    const cs=getComputedStyle(e);let fg=rgba(cs.webkitTextFillColor&&cs.webkitTextFillColor!=='rgba(0, 0, 0, 0)'?cs.webkitTextFillColor:cs.color);
    let x=e,bg=[255,255,255];const stack=[];while(x){const c=rgba(getComputedStyle(x).backgroundColor);if(c[3]>0)stack.push(c);if(c[3]>=1)break;x=x.parentElement}
    stack.reverse().forEach(c=>{bg=bg.map((v,i)=>Math.round(c[i]*c[3]+v*(1-c[3])))});
    const a=L(fg),bb=L(bg);return +((Math.max(a,bb)+.05)/(Math.min(a,bb)+.05)).toFixed(2)},sel);
  await p.evaluate(()=>window.__rafeeq.act('talk'));await p.waitForTimeout(700);
  await p.evaluate(()=>{const e=document.getElementById('tkText');e&&(e.focus(),e.value='نص تجريبي أكتبه الآن',e.dispatchEvent(new Event('input',{bubbles:true})))});
  const c1=await measure('#tkText');if(c1===null)fail('no #tkText');else if(c1<4.5)fail('#tkText contrast '+c1);
  await p.evaluate(()=>{try{__F.noteDialog({src:''})}catch(e){}});await p.waitForTimeout(500);
  const sel=await p.evaluate(()=>{const e=[...document.querySelectorAll('textarea')].find(x=>x.id!=='tkText'&&x.offsetParent);return e?(e.id?'#'+e.id:'textarea'):null});
  if(sel){await p.evaluate(s=>{const e=document.querySelector(s);e.value='ملاحظة أكتبها';e.dispatchEvent(new Event('input',{bubbles:true}))},sel);const c2=await measure(sel);if(c2<4.5)fail('note field '+sel+' contrast '+c2)}
  /* لوحة «تاريخ التدوين»: خانة التاريخ */
  await p.evaluate(()=>{try{__F.closeSheet&&__F.closeSheet()}catch(e){}});await p.waitForTimeout(200);
  await p.evaluate(()=>{try{__F.dayDialog()}catch(e){}});await p.waitForTimeout(500);
  const c3=await measure('#ddIn');if(c3===null)fail('no #ddIn');else if(c3<4.5)fail('#ddIn (date) contrast '+c3);
  if(errs.length)fail('errs '+errs[0]);await p.close();
}
await b.close();srv.close&&srv.close();console.log(bad?`FAIL ${bad}`:'PASS');process.exit(bad?1:0);
