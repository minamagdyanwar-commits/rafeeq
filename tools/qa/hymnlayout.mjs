// فحص تقسيم أعمدة الترانيم (يمين | شمال): لا فاصل | ظاهر، القسمة عند الفاصل المحدد، لا تجاوز أفقي، وصفحة الخلوة. node tools/qa/hymnlayout.mjs [designs] [mode]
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
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1200);
  /* بيانات: لا | في النص، وكل سطر له فاصل صريح يُقسّم حيث حُدد */
  const dat=await p.evaluate(()=>__hymns.filter(h=>!h.refrain).map(h=>({id:h.id,leak:h.lines.join('\n').includes('|')||h.lines.join('\n').includes('~'),brk:Object.keys(h.brk||{}).length,tot:h.lines.join('\n').split('\n').filter(l=>l.trim()&&!/:\s*$/.test(l)).length})));
  for(const x of dat){if(x.leak)fail(x.id+' | leaked');if(W===390&&x.brk<x.tot*0.6)fail(x.id+' few explicit breaks '+x.brk+'/'+x.tot)}
  const ids=W===390?await p.evaluate(()=>__hymns.map(h=>h.id)):['malek_elmoluk','afta7_fay'];
  for(const id of ids){
    await p.evaluate(i=>__hymnsUI.open(i),id);await p.waitForTimeout(120);
    const r=await p.evaluate(()=>{const el=document.getElementById('progDay');const t=el.innerText;return{leak:t.includes('|'),ov:el.scrollWidth>el.clientWidth+1,rows:[...el.querySelectorAll('.hm-st')].slice(0,1).map(s=>[...s.children].slice(0,6).map(x=>x.textContent))}});
    if(r.leak)fail(id+' | visible');if(r.ov)fail(id+' h-overflow');
    if(id==='malek_elmoluk'){const k=r.rows[0];if(k[0]!=='١- سنين طويلة مضت'||k[1]!=='والرب معتني بي'||k[2]!=='وكل يوم محمول'||k[3]!=='على الأذرع الأبدية')fail('malek cols '+JSON.stringify(k))}
    await p.evaluate(()=>{try{__hymnsUI.close()}catch(e){}});
  }
  if(errs.length)fail('errs '+errs[0]);await p.close();
}
await b.close();srv&&srv.close&&srv.close();console.log(bad?`FAIL ${bad}`:'PASS');process.exit(bad?1:0);
