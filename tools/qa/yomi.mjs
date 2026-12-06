// «متابعتي اليوم»: بند خطة القراءة — الدائرة تعلّم اليوم (وتقبل التراجع)، والضغط على اسم الخطة يفتح الخطة، و«افتح» يعمل؛
// يُفحص مع خطة بمدة (scope) ومع «خطتي اليومية» (mplan)، وفي التصاميم ذات الورقة (الصفوف تفتح الخطة) — كل التصاميم × الوضعين × ٣٩٠/٣٦٠/٧٦٨.
// node tools/qa/yomi.mjs [تصاميم] [dark|light]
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
for(const d of DES)for(const m of MODES)for(const w of [390,360,768])for(const kind of ['plan','mplan']){
  const p=await b.newPage({viewport:{width:w,height:w===768?1024:844},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
  await p.addInitScript(([d,m])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_onboarded','1');localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}))},[d,m]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1300);const tag=`${d}/${m}/${w}/${kind}`;
  await p.evaluate(async k=>{const F=__F;await F.bible.load();const pr=F.prefs();if(k==='plan')pr.plan={scope:'gospels',days:30,start:F.dkey(F.addDays(F.parseKey(F.dkey()),-2)),name:'اختبار'};else pr.mplan={tr:{ot:{n:1,pos:0},nt:{n:1,pos:0}},start:F.dkey(),log:{}};F.savePrefs(pr)},kind);
  await p.reload();await p.waitForTimeout(1700);
  /* القائمة المرئية: «متابعتي اليوم» (hm) في تصاميم الرئيسية الحديثة، أو صفوف الورقة في تصاميم الورقة */
  const hasHm=await p.evaluate(()=>[...document.querySelectorAll('.hm-prog .hm-ck[data-chk="bplan"]')].some(e=>e.offsetParent));
  if(hasHm){
    const done=()=>p.evaluate(()=>__F.bpDone(__F.dkey()));
    const ck=p.locator('.hm-prog .hm-ck[data-chk="bplan"]:visible').first();await ck.scrollIntoViewIfNeeded();
    const b0=await done();await ck.click();await p.waitForTimeout(900);const b1=await done();
    const pr=await p.evaluate(()=>document.querySelector('.hm-prog .hm-ck[data-chk="bplan"]').getAttribute('aria-pressed'));
    await p.locator('.hm-prog .hm-ck[data-chk="bplan"]:visible').first().click();await p.waitForTimeout(900);const b2=await done();
    say(!b0&&b1,`${tag} الدائرة تعلّم الخطة منجزة (${b0}→${b1})`);say(pr==='true',`${tag} حالة الزر aria-pressed بعد التعليم (${pr})`);say(!b2,`${tag} الضغط الثاني يتراجع (${b2})`);
    const go=p.locator('.hm-prog .hm-go[data-open="bplan"]:visible').first();await go.scrollIntoViewIfNeeded();await go.click();await p.waitForTimeout(900);
    const pg=await p.evaluate(()=>({page:document.querySelector('.u-page.on').id,tab:(document.querySelector('[data-ttab].on')||{dataset:{}}).dataset.ttab}));
    say(pg.page==='page-trk'&&pg.tab==='plan',`${tag} الضغط على اسم الخطة يفتح الخطة (${JSON.stringify(pg)})`);
  }else{
    /* التصاميم ذات الورقة: افتح الورقة، والصف يفتح الخطة */
    await p.evaluate(()=>{window.__nh&&window.__nh.setOpen(true)});await p.waitForTimeout(900);
    const row=p.locator('[data-act="plan"]:visible:has-text("خطة")').first();let pg='none';
    try{await row.tap({timeout:4000});await p.waitForTimeout(900);pg=await p.evaluate(()=>document.querySelector('.u-page.on').id)}catch(e){pg='ERR '+e.message.split('\n')[0].slice(0,80)}
    say(pg==='page-trk',`${tag} (ورقة) صف الخطة يفتح الخطة (${pg})`);
  }
  say(!errs.length,`${tag} أخطاء ${errs.join('|')}`);await p.close()}
await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS');process.exit(fail?1:0);
