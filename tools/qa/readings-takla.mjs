#!/usr/bin/env node
/* يقارن مراجع قراءات القطمارس اليومية (عشية/باكر/البولس/الكاثوليكون/الإبركسيس/القداس: مزمور وإنجيل) لكل يوم في السنة ولكل أحد
   بما في كتاب «القطمارس السنوي الدوار» و«قطمارس الآحاد» للقمص أنطونيوس فكري على موقع St-Takla.org (جداول «تُقرأ قراءات يوم كذا»).
   المقارنة للأناجيل والرسائل والإبركسيس فقط (المزامير تختلف ترقيم آياتها بين الكتابين فلا تُقارن)، وعلى الأرقام فقط بصرف النظر عن ترتيب (الأصحاح:الآية) لأن الموقع يكتبها معكوسة أحيانًا. للمراجعة فقط، لا يعدّل شيئًا.
   الاستخدام: node tools/qa/readings-takla.mjs [--refresh] [--json]  (التخزين المؤقت في tools/qa/.takla-cache). يلزم Playwright لاستخراج قراءات التطبيق. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '../..'), cache = join(root, 'tools/qa/.takla-cache');
mkdirSync(cache, { recursive: true });
const BASE = 'https://st-takla.org/books/fr-antonios-fekry/readings/', refresh = process.argv.includes('--refresh');
const AR = '٠١٢٣٤٥٦٧٨٩', dig = s => String(s).replace(/[٠-٩]/g, c => AR.indexOf(c));
function page(rel) {
  const f = join(cache, rel.replace(/\//g, '_'));
  if (!refresh && existsSync(f)) return readFileSync(f);
  let b; try { b = execFileSync('curl', ['-s', '-m', '40', '--fail', BASE + rel], { maxBuffer: 1 << 26 }); } catch { return null; }
  writeFileSync(f, b); return b;
}
function text(buf) {
  let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('windows-1256').decode(buf); }
  t = t.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>|<\/tr>|<\/h\d>/g, '\n').replace(/<\/t[dh]>/g, ' | ').replace(/<[^>]+>/g, ' ');
  return t.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ');
}
/* سلاسل أرقام كل مرجع: مجموعة مرتّبة من الأرقام (تجاهل الترتيب) + رمز السفر */
const BK = { 'مز': 'مز', 'مت': 'مت', 'مر': 'مر', 'لو': 'لو', 'يو': 'يو', 'أع': 'أع', 'رو': 'رو', 'غل': 'غل', 'أف': 'أف', 'في': 'في', 'كو': 'كو', 'عب': 'عب', 'يع': 'يع', 'رؤ': 'رؤ', 'تي': 'تي', 'فل': 'فل', 'تس': 'تس', 'يهو': 'يهو' };
const NAMES = [['مزمور', 'مز'], ['متى', 'مت'], ['مرقس', 'مر'], ['لوقا', 'لو'], ['يوحنا', 'يو'], ['أعمال', 'أع'], ['رومية', 'رو'], ['غلاطية', 'غل'], ['أفسس', 'أف'], ['فيلبي', 'في'], ['كولوسي', 'كو'], ['كورنثوس', 'كو'], ['تسالونيكي', 'تس'], ['تيموثاوس', 'تي'], ['تيطس', 'تي'], ['فليمون', 'فل'], ['عبرانيين', 'عب'], ['يعقوب', 'يع'], ['بطرس', 'بط'], ['يهوذا', 'يهو'], ['يه', 'يهو'], ['رؤيا', 'رؤ']];
function key(s) {
  s = dig(s).replace(/[ً-ْ]/g, '').replace(/[إآ]/g, 'ا').replace(/٫/g, '');
  const nums = (s.match(/\d+/g) || []).map(Number);
  let b = '', pre = (s.match(/^\s*(\d)/) || s.match(/(\d)\s*(?:بط|كو|تس|تي|يو)/) || [])[1] || '';
  const raw = s.replace(/[\d:،,\-–\s\[\]]/g, '');
  for (const [n, a] of NAMES) if (raw.includes(n.replace(/[إآأ]/g, 'ا')) || raw.includes(n)) { b = a; break; }
  if (!b) for (const k of Object.keys(BK)) if (raw.startsWith(k.replace(/أ/g, 'ا')) || raw.startsWith(k)) { b = k; break; }
  if (/بط/.test(raw) && !b) b = 'بط';
  const lead = /^(\d)\s*(?:بط|كو|تس|تي|يو|بطرس|كورنثوس|تسالونيكي|تيموثاوس|يوحنا)/.test(s.trim()) ? s.trim()[0] : '';
  return b + (lead || '') + ':' + nums.slice(lead ? 1 : 0).sort((x, y) => x - y).join(',');
}
const SL = { tout: 'tout', baba: 'baba', hatour: 'hator', keyahk: 'keyahk', toba: 'toba', amshir: 'amshir', baramhat: 'bramhat', baramouda: 'bermoda', bashans: 'bashans', paona: 'baona', abib: 'abib', mesra: 'masra', nase: 'nase' };
const MN = ['توت', 'بابه', 'هاتور', 'كيهك', 'طوبة', 'أمشير', 'برمهات', 'برمودة', 'بشنس', 'بؤونة', 'أبيب', 'مسرى', 'النسيء'], MS = Object.keys(SL);
const ORDER = ['oshiaP', 'oshiaG', 'bakrP', 'bakrG', 'boulos', 'catholicon', 'abraksis', 'liturgyP', 'liturgyG'];
function headerRefs(t) {
  const i = t.search(/مزمور\s*عشية|عشية/), seg = t.slice(Math.max(0, i), i + 6000), r = [...seg.matchAll(/\[([^\]]{3,40})\]/g)].map(m => m[1]).filter(x => /\d/.test(x));
  return r.length >= 9 ? r.slice(0, 9) : null;
}
/* ---- ما في التطبيق ---- */
const { chromium } = await import(process.env.PW || '/opt/node-tools/node_modules/playwright/index.mjs');
const { serve } = await import('./serve.mjs');
const PORT = +process.env.PORT || 8779, srv = await serve(PORT), br = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium' });
const pg = await br.newPage(); await pg.goto(`http://localhost:${PORT}/index.html`); await pg.waitForTimeout(1500);
const app = await pg.evaluate(() => {
  (window.__ensureReadings || window.__initReadings)();
  const pick = x => { const o = {}; (x.res.readings || []).forEach(r => { o[r.key] = r; }); return { t: x.res.title, b: x.res.borrowedFrom || null, r: o }; };
  const days = {}, suns = {};
  for (let y = 2027; y <= 2034; y++) for (let i = 0; i < 366; i++) {
    const d = new Date(y, 0, 1 + i), x = __rfResolve(d); if (!x.res) continue;
    const k = x.coptic.month + '-' + x.coptic.day;
    if (d.getDay() === 0) { const m = x.res.title.match(/قطمارس الأحد (\S+) من شهر (\S+)/); if (m && !suns[m[1] + '|' + m[2]]) suns[m[1] + '|' + m[2]] = pick(x); }
    else if (!days[k]) days[k] = pick(x);
  }
  return { days, suns };
});
await br.close(); srv.close && srv.close();
const refKeys = r => ({ oshiaP: r.oshia && r.oshia.psalmRef, oshiaG: r.oshia && r.oshia.gospelRef, bakrP: r.bakr && r.bakr.psalmRef, bakrG: r.bakr && r.bakr.gospelRef, boulos: r.boulos && r.boulos.shortRef, catholicon: r.catholicon && r.catholicon.shortRef, abraksis: r.abraksis && r.abraksis.shortRef, liturgyP: r.liturgy && r.liturgy.psalmRef, liturgyG: r.liturgy && r.liturgy.gospelRef });
const out = [], note = (...a) => out.push(a.join(' '));
/* ترتيب خانات الأحاد في الموقع يختلف من صفحة لأخرى، فنقارن مجموعة غير المزامير (أناجيل ورسائل وأعمال) بصرف النظر عن الترتيب */
function cmpSets(label, mine, hr, extra) {
  const A = ORDER.filter(o => !/P$/.test(o) && mine[o]).map(o => [o, key(mine[o]), mine[o]]), T = hr.filter(x => !/^\s*مز/.test(x.replace(/[\d:،\-–\s+]/g, '').slice(0, 3)) && !/^مز/.test(x.trim()) && !/^[\d\s:،\-+]+$/.test(x)).map(x => [key(x), x]);
  nCmp += A.length; const tk = T.map(x => x[0]), ak = A.map(x => x[1]);
  A.filter(x => !tk.includes(x[1])).forEach(x => note(`✗ ${label} ${x[0]}: التطبيق «${x[2]}» غير موجود عند St Takla${extra}`));
  T.filter(x => !ak.includes(x[0])).forEach(x => note(`✗ ${label}: St Takla «${x[1]}» غير موجود في التطبيق${extra}`));
}

/* ---- المزامير: نص مزمور كل قراءة مقابل نص مزموره في صفحة St Takla (العشية/باكر/إنجيل القداس) ---- */
const PSL = [], normW = x => x.replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^ء-ي\s]/g, ' ').replace(/\s+/g, ' ').trim();
function pageSalms(t) {
  const out = {};
  for (const m of t.matchAll(/مزمور\s+(العشية|باكر|إنجيل القداس|القداس)[^\[\n]{0,20}\[([^\]]+)\][^\n]*\n[\s\S]{0,200}?["“]\s*([^"”]{15,1500}?)\s*["”]/g)) {
    const k = m[1] === 'العشية' ? 'oshia' : m[1] === 'باكر' ? 'bakr' : 'liturgy';
    if (!out[k]) out[k] = { ref: m[2], text: m[3].replace(/\s+/g, ' ') };
  }
  return out;
}
function cmpPsalm(label, a, sl) {
  ['oshia', 'bakr', 'liturgy'].forEach(k => {
    const r = a[k]; if (!r || !r.psalm || !sl[k]) return;
    const A = normW(r.psalm).split(' ').filter(Boolean), Bw = normW(sl[k].text).split(' ').filter(Boolean), sa = new Set(A), sb = new Set(Bw);
    const inter = [...sa].filter(x => sb.has(x)).length, dice = 2 * inter / (sa.size + sb.size || 1);
    const nums = x => { const t = String(x).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/(\d+)\s*[-–]\s*(\d+)/g, (m0, a1, b1) => { const A = +a1, B = +b1; return B >= A && B - A < 60 ? Array.from({ length: B - A + 1 }, (_, i) => A + i).join(' ') : m0; }); return (t.match(/\d+/g) || []).map(Number); },
      key2 = a => a.slice().sort((p, q) => p - q).join(','),
      refEq2 = (appRef, stRef) => { const A = nums(appRef), S = nums(stRef), ks = key2(S); if (key2(A) === ks) return true; for (const d of [-1, 1]) { const B = A.slice(); B[0] += d; if (key2(B) === ks) return true; } return false; };
      PSL.push({ label: label + ' ' + k, refEq: refEq2(r.psalmRef, sl[k].ref), dice, appT: r.psalm.replace(/[\u064B-\u0652]/g, ''), appRaw: r.psalm, slot: k, dayLabel: label, stT: sl[k].text, app: r.psalmRef, st: sl[k].ref, onlyApp: [...sa].filter(x => !sb.has(x)).slice(0, 12), onlySt: [...sb].filter(x => !sa.has(x)).slice(0, 12) });
  });
}
let nDay = 0, nSun = 0, nCmp = 0, skip = 0;
/* ---- الأيام (الاثنين–السبت): جدول «تُقرأ قراءات» + صفحة اليوم الأصلية ---- */
const own = {};
for (let m = 1; m <= 13; m++) {
  const mb = page(`katamares-days/${SL[MS[m - 1]]}.html`); if (!mb) { note('⚠ لا صفحة شهر', MN[m - 1]); continue; }
  const t = text(mb), lines = t.split('\n');
  const maxd = m === 13 ? 6 : 30;
  for (let d = 1; d <= maxd; d++) {
    const k = m + '-' + d, a = app.days[k]; if (!a) { skip++; continue; }
    nDay++;
    let srcPage = null; const bl = lines.find(l => new RegExp('(^|\\s)' + d + '\\s+' + MN[m - 1].replace(/ة$/, '[ةه]').replace(/^أ/, '[أا]') + '\\s+تُقرأ\\s+قراءات').test(l));
    let m2 = bl && bl.match(/قراءات\s+(\d+)\s+(\S+)/);
    if (m2) { const mi = MN.findIndex(x => x.replace(/[ةه]$/, '') === m2[2].replace(/[ةه]$/, '').replace(/^ا/, 'أ') || x.replace(/[أا]/g, 'ا').replace(/[ةه]$/, '') === m2[2].replace(/[أا]/g, 'ا').replace(/[ةه]$/, '')); srcPage = mi >= 0 ? `katamares-days/${SL[MS[mi]]}-${m2[1]}.html` : null; }
    else srcPage = `katamares-days/${SL[MS[m - 1]]}-${d}.html`;
    const sb = srcPage && page(srcPage); if (!sb) { skip++; continue; }
    const hr = headerRefs(text(sb)); if (!hr) { skip++; continue; }
    const mine = refKeys(a.r);
    cmpSets(`${d} ${MN[m - 1]}`, mine, hr, ` (${srcPage})`);
    cmpPsalm(`${d} ${MN[m - 1]}`, a.r, pageSalms(text(sb)));
  }
}
/* ---- الآحاد ---- */
const ORDW = { 'الأوّل': 1, 'الأول': 1, 'الثاني': 2, 'الثالث': 3, 'الرابع': 4, 'الخامس': 5 };
for (const [kk, a] of Object.entries(app.suns)) {
  const [ow, mn] = kk.split('|'), n = ORDW[ow], mi = MN.findIndex(x => x.replace(/[أا]/g, 'ا').replace(/[ةه]$/, '') === mn.replace(/[أا]/g, 'ا').replace(/[ةه]$/, '')); if (!n || mi < 0) { skip++; continue; }
  const rel = `katamares-sundays/${SL[MS[mi]].replace('hator', 'hatour').replace('masra', 'mesra')}-${n}.html`, sb = page(rel);
  if (!sb) { skip++; continue; }
  const hr = headerRefs(text(sb)); if (!hr) { skip++; continue; }
  nSun++; cmpSets(`الأحد ${ow} من ${mn}`, refKeys(a.r), hr, '');
  cmpPsalm(`الأحد ${ow} من ${mn}`, a.r, pageSalms(text(sb)));
}
if (process.argv.includes('--psalms')) {
  PSL.sort((x, y) => x.dice - y.dice);
  console.log(`مزامير قُورنت: ${PSL.length} · تشابه ≥٠٫٩: ${PSL.filter(x => x.dice >= .9).length} · ٠٫٦–٠٫٩: ${PSL.filter(x => x.dice >= .6 && x.dice < .9).length} · <٠٫٦: ${PSL.filter(x => x.dice < .6).length}`);
  console.log(`مراجع المزامير: متطابقة الأرقام ${PSL.filter(x => x.refEq).length} · مختلفة ${PSL.filter(x => !x.refEq).length}`);
  if (process.argv.includes('--refs')) { PSL.filter(x => !x.refEq).forEach(x => console.log(`✗ ${x.label}: التطبيق «${x.app}» ↔ St Takla «${x.st}»`)); process.exit(0); }
  const DU = process.argv.indexOf('--dump');
  if (DU > 0) {
    const g = new Map(), SL2 = { oshia: 'عشية', bakr: 'باكر', liturgy: 'إنجيل القداس' };
    PSL.filter(x => x.dice < .9).forEach(x => { const key = x.appRaw + '||' + x.stT; if (!g.has(key)) g.set(key, { appRef: x.app, appText: x.appRaw, stRef: x.st, stText: x.stT, dice: +x.dice.toFixed(2), refEq: x.refEq, slots: [] }); g.get(key).slots.push({ day: x.dayLabel, slot: SL2[x.slot] }); });
    const arr = [...g.values()].sort((a, b) => a.dice - b.dice).map((x, i) => ({ id: 'p' + (i + 1), ...x }));
    writeFileSync(process.argv[DU + 1], JSON.stringify(arr)); console.log(`${arr.length} نصًا مختلفًا فريدًا من ${PSL.filter(x => x.dice < .9).length} موضعًا`); process.exit(0);
  }
  const SH = process.argv.indexOf('--show') > 0 ? process.argv[process.argv.indexOf('--show') + 1] : '';
  if (SH) { PSL.filter(x => x.label.includes(SH)).forEach(x => console.log(`[${x.label}] ${x.dice.toFixed(2)}\n  APP (${x.app}): ${x.appT}\n  ST  (${x.st}): ${x.stT}`)); process.exit(0); }
  PSL.filter(x => x.dice < .9).forEach(x => console.log(`${x.dice.toFixed(2)} ${x.label}: التطبيق «${x.app}» ↔ St Takla «${x.st}» | فقط في التطبيق: ${x.onlyApp.join(' ')} | فقط عند St Takla: ${x.onlySt.join(' ')}`));
  process.exit(0);
}
console.log(out.join('\n'));
console.log(`\nقُورن ${nDay} يومًا و${nSun} أحدًا (${nCmp} مرجعًا) · تعذّر مقارنة ${skip} يومًا/أحدًا (لا صفحة مقابلة في الموقع) · اختلافات: ${out.filter(x => x.startsWith('✗')).length}`);
process.exit(0);
