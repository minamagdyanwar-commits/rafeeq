// «ترتيب يومك»: ما يُخفى أو يُعاد ترتيبه في الإعدادات يُطبَّق فعليًا في قوائم اليوم خارج الإعدادات (كل التصاميم × الوضعين × ٣٩٠/٣٦٠/٧٦٨).
// يفحص: مصدر البنود (__F.dayPlan)، قائمة «متابعتي اليوم» أو صفوف الورقة في الرئيسية، وأن تغيير الإعداد من واجهة الإعدادات نفسها ينعكس فورًا.
// node tools/qa/dord.mjs [تصاميم] [dark|light]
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
/* الترتيب المخصّص: المحاسبة أولًا ثم القراءات؛ والمخفي: التأملات + النوم + الخلوة */
const ORDER=['exam','read','h:bakr','h:thalitha','h:sadisa','h:tasi3a','bplan','prog','memo','h:ghouroub','h:noum','h:midnight','h:setar','med','gd'];
const HIDE=['med','h:noum','gd'];
const LABEL={exam:'محاسبة المساء',read:'قراءات اليوم',med:'التأملات اليومية','h:noum':'النوم'};
const boot=async(d,m,w,dord)=>{const p=await b.newPage({viewport:{width:w,height:w===768?1024:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,90)));
  await p.addInitScript(fp=>{if(fp)localStorage.setItem('rafeeq_fontpct',fp)},process.env.FP||'');
  await p.addInitScript(([d,m,dord])=>{if(sessionStorage.__i)return;sessionStorage.__i='1';localStorage.setItem('rafeeq_onboarded','1');localStorage.setItem('rafeeq_v76_design',d);localStorage.setItem('khalwa_settings_v80',JSON.stringify({themeMode:m}));if(dord)localStorage.setItem('rafeeq_dayorder',JSON.stringify(dord))},[d,m,dord]);
  await p.goto(BASE+'/index.html');await p.waitForTimeout(1500);return {p,errs}};
/* نصوص قوائم اليوم المرئية في الرئيسية */
const homeLabels=p=>p.evaluate(()=>{const vis=e=>!!(e.offsetParent||e.getClientRects().length);const out=[];
  const hm=[...document.querySelectorAll('.hm-prog li')].filter(vis);if(hm.length)return {kind:'hm',l:hm.map(li=>li.querySelector('.hm-go').textContent.trim())};
  const sel='.nh-chk,.ry-row,.cr-row,.lp-row,.br-row,.gl-row';const rows=[...document.querySelectorAll(sel)];
  const hy=[...document.querySelectorAll('.hy-chip')];
  return {kind:'sheet',l:rows.map(r=>r.textContent.trim()),hy:hy.map(r=>r.textContent.trim())}});
for(const d of DES)for(const m of MODES)for(const w of [390,360,768]){
  const tag=`${d}/${m}/${w}`;
  const {p,errs}=await boot(d,m,w,{o:ORDER,x:HIDE,g:1});
  /* ١) المصدر الموحّد */
  const plan=await p.evaluate(()=>__F.dayPlan(__F.dkey()).items.map(i=>i.id));
  const vis=ORDER.filter(k=>!HIDE.includes(k));const got=plan.filter(k=>ORDER.includes(k));
  say(!plan.includes('med')&&!plan.includes('h:noum')&&!plan.includes('gd'),`${tag} المخفي غائب عن dayPlan (${plan.join(',')})`);
  say(got.join(',')===vis.filter(k=>plan.includes(k)).join(','),`${tag} ترتيب dayPlan حسب الإعدادات (${got.join(',')})`);
  say(plan[0]==='exam'&&plan[1]==='read',`${tag} المحاسبة أولًا ثم القراءات (${plan.slice(0,3).join(',')})`);
  /* ٢) الرئيسية */
  const H=await homeLabels(p);
  const all=(H.l||[]).concat(H.hy||[]);
  say(!all.some(x=>x.includes('التأملات اليومية')),`${tag} (${H.kind}) «التأملات اليومية» مخفية في الرئيسية`);
  if(H.hy&&H.hy.length)say(!H.hy.some(x=>x==='النوم'),`${tag} ساعة «النوم» المخفية غائبة عن شريط الساعات (${H.hy.join(',')})`);
  say(!(H.l||[]).some(x=>x.trim()==='النوم'||x.includes('صلاة النوم')),`${tag} (${H.kind}) «النوم» مخفية`);
  if(H.l.length>=2){const iE=H.l.findIndex(x=>x.includes('محاسبة')),iR=H.l.findIndex(x=>x.includes('قراءات'));say(iE>=0&&iR>=0&&iE<iR,`${tag} (${H.kind}) المحاسبة قبل القراءات (${iE}<${iR})`)}
  /* ٣) تغيير من واجهة الإعدادات نفسها يظهر فورًا: أعد إظهار التأملات ثم أخفِ القراءات */
  await p.evaluate(()=>{__rafeeq.show('trk',{top:1});__F.setTrkTab('track')});await p.waitForTimeout(800);
  /* أزرار «متابعتي» (صلواتي اليوم + باقي الأنشطة) تحترم الإعدادات */
  const chips=()=>p.evaluate(()=>({act:[...document.querySelectorAll('[data-tdo]')].map(x=>x.textContent.replace('✓','').trim()),hr:[...document.querySelectorAll('[data-th]')].map(x=>x.textContent.replace('✓','').trim())}));
  const C0=await chips();
  say(!C0.act.some(x=>x.includes('التأملات'))&&!C0.act.some(x=>x.includes('الخلوة'))&&!C0.hr.some(x=>x.includes('النوم')),`${tag} أزرار المتابعة: المخفي غائب (${C0.act.join(',')} | ${C0.hr.join(',')})`);
  const iE=C0.act.findIndex(x=>x.includes('محاسبة')),iR=C0.act.findIndex(x=>x.includes('قراءات'));say(iE>=0&&iR>=0&&iE<iR,`${tag} أزرار المتابعة: المحاسبة قبل القراءات (${C0.act.join(',')})`);
  const ui=await p.evaluate(async()=>{const q=s=>document.querySelector(s);const eye=k=>q(`[data-dord="eye:${k}"]`);if(!eye('med')||!eye('read'))return {ok:false,why:'no ui'};
    eye('med').click();await new Promise(r=>setTimeout(r,400));eye('read').click();await new Promise(r=>setTimeout(r,400));
    return {ok:true,plan:__F.dayPlan(__F.dkey()).items.map(i=>i.id)}});
  say(ui.ok,`${tag} واجهة ترتيب اليوم موجودة`);
  if(ui.ok){say(ui.plan.includes('med')&&!ui.plan.includes('read'),`${tag} من الإعدادات: التأملات رجعت والقراءات اختفت (${ui.plan.join(',')})`);
    const C1=await chips();say(C1.act.some(x=>x.includes('التأملات'))&&!C1.act.some(x=>x.includes('قراءات')),`${tag} أزرار المتابعة تعكس التغيير فورًا (${C1.act.join(',')})`);
    await p.evaluate(()=>{__rafeeq.show('home')});await p.waitForTimeout(900);const H2=await homeLabels(p);
    if((H2.l||[]).length)say((H2.l||[]).some(x=>x.includes('التأملات'))&&!(H2.l||[]).some(x=>x.includes('قراءات اليوم')),`${tag} الرئيسية تعكس التغيير فورًا (${(H2.l||[]).join(' | ').slice(0,80)})`);
    else say(ui.plan.includes('med'),`${tag} (تصميم بلا صفوف بنود) المصدر يعكس التغيير`);
    /* إعادة الضبط الافتراضي */
    await p.evaluate(()=>{__rafeeq.show('trk',{top:1});__F.setTrkTab('track')});await p.waitForTimeout(600);
    const rs=await p.evaluate(async()=>{const r=document.querySelector('[data-dord="reset"]');r&&r.click();await new Promise(r=>setTimeout(r,400));return __F.dayPlan(__F.dkey()).items.map(i=>i.id)});
    say(rs.includes('read')&&rs.includes('med')&&!rs.includes('gd'),`${tag} إعادة الضبط: القراءات والتأملات ظاهرة والخلوة مخفية افتراضيًا (${rs.slice(0,5).join(',')})`)}
  say(!errs.length,`${tag} أخطاء ${errs.join('|')}`);await p.close()}
await b.close();if(srv)srv.close();console.log(fail?`FAIL ${fail}`:'PASS');process.exit(fail?1:0);
