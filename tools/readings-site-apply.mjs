#!/usr/bin/env node
/* يولّد طبقة «قراءات موقع avabishoy.com/katamaras» (المصدر الأول) ويثبّتها في src/app5.js.
   المبدأ: الموقع يكسب دائمًا في الشهور ذات التقويم الثابت (توت–طوبة، أبيب–نسئ) وفي آحادها.
   الطريقة: كائن SITEOV فوق المصدر (لا نلمس العُقد المشتركة بين الأيام المستعارة)؛ يُطبَّق في الحلّال I/q عند الطرف الخارجي فقط.
   الاستخدام: node tools/readings-site-apply.mjs [--write]   (يتطلب _site-parsed.json من readings-site.mjs)
   غير متكرّر الأثر: يعيد توليد الكتلة بين العلامتين في كل مرة. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { bible, findBook, findByAbbr, parseST, parseApp, verseText, dig, ard, root } from './readings-lib.mjs';
const DO = process.argv.includes('--write'), cd = join(root, 'tools/qa/.site-cache');
const parsed = JSON.parse(readFileSync(join(cd, '_site-parsed.json'), 'utf8')), coptic = JSON.parse(readFileSync(join(cd, 'coptic.json'), 'utf8'));
const FIXED = new Set([1, 2, 3, 4, 5, 11, 12, 13]);
const jd = (y, m, d) => { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; };
const copt = (y, m, d) => { const c = jd(y, m, d) - 1825030; const yr = Math.floor((4 * c + 1463) / 1461), doy = c - (365 * (yr - 1) + Math.floor(yr / 4)); return { year: yr, month: Math.floor(doy / 30) + 1, day: (doy % 30) + 1 }; };
const dateOf = {}; for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2040, 0, 1); t += 864e5) { const D = new Date(t), c = copt(D.getUTCFullYear(), D.getUTCMonth() + 1, D.getUTCDate()); dateOf[`${c.year}/${c.month}-${c.day}`] = [D.getUTCFullYear(), D.getUTCMonth(), D.getUTCDate()]; }
const SLOT = { oshiaP: ['oshia', 'psalm'], oshiaG: ['oshia', 'gospel'], bakrP: ['bakr', 'psalm'], bakrG: ['bakr', 'gospel'], liturgyP: ['liturgy', 'psalm'], liturgyG: ['liturgy', 'gospel'], boulos: ['boulos', 'ep'], catholicon: ['catholicon', 'ep'], abraksis: ['abraksis', 'ep'] };

/* ---- قراءة التطبيق (بدون طبقة الموقع) ---- */
const { chromium } = await import('/opt/node-tools/node_modules/playwright/index.mjs');
const { serve } = await import('./qa/serve.mjs');
const srv = await serve(8874), br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const pg = await br.newPage(); await pg.goto('http://localhost:8874/index.html'); await pg.waitForTimeout(1500);
const want = Object.entries(parsed).filter(([k, v]) => FIXED.has(+k.replace('S', '').split('-')[0]) && dateOf[v.g]).map(([k, v]) => [k, dateOf[v.g]]);
const app = await pg.evaluate((want) => {
  window.__rfNoSite = true; __ensureReadings(); const res = {}, books = {};
  for (const [k, [y, m, d]] of want) { const x = __rfResolve(new Date(y, m, d)); if (x && x.res) res[k] = x.res.readings.map(r => Object.assign({}, r)); }
  for (let i = 0; i < 366; i++) { const x = __rfResolve(new Date(2027, 0, 1 + i)); if (x && x.res) books[i] = x.res.readings; }
  return { res, books };
}, want);
await br.close(); srv.close && srv.close();

/* ---- مساعدات المراجع ---- */
const bookName = {}, epHead = {};
const learn = (r) => { const ref = r.shortRef || r.gospelRef; if (!ref) return; const p = parseApp(ref); if (p.complex) return; const bi = findBook(p.bk); if (bi < 0) return; bookName[bi] ||= p.bk; if (r.pericopeRef) epHead[bi] ||= r.pericopeRef; };
Object.values(app.books).forEach(a => a.forEach(learn)); Object.values(app.res).forEach(a => a.forEach(learn));
const A9 = t => String(t).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const nameOf = bi => A9(bookName[bi] || bible[bi].n);
const fmtRef = (bi, c1, v1, c2, v2) => c1 === c2 ? `${nameOf(bi)} ${ard(c1)}: ${ard(v1)}${v2 > v1 ? '-' + ard(v2) : ''}` : `${nameOf(bi)} ${ard(c1)}: ${ard(v1)} – ${ard(c2)}: ${ard(v2)}`;
const tailOf = t => { const m = (t || '').match(/\s*(\([^()]*\))\s*$/); return m ? m[1] : ''; };
const buildText = (bi, r, oldText) => { const vs = verseText(bi, r); if (!vs) return null; const tail = tailOf(oldText); return vs.join(' ') + (tail ? ' ' + tail : ''); };
/* مقارنة مرجع التطبيق (قد يكون مركّبًا) بمجال الموقع عبر نص الآيات */
function appVerses(ref) { const r = dig(ref).replace(/[–—]/g, '-').replace(/،/g, ',').replace(/\s+/g, ' ').trim(); const p = parseApp(r); if (!p.complex) { const bi = findBook(p.bk); return bi >= 0 ? verseText(bi, p) : null; } const m = r.match(/^(.*?)\s*(\d+)\s*:\s*(.*)$/); if (!m) return null; const bi = findBook(m[1].trim()); if (bi < 0) return null; let c = +m[2], out = []; for (const seg of (m[3]).split(',')) { let s = seg.trim(), mm; if ((mm = s.match(/^(\d+)\s*:\s*(.*)$/))) { c = +mm[1]; s = mm[2]; } const w = s.match(/^(\d+)(?:-(\d+))?$/); if (!w) return null; const vt = verseText(bi, { c1: c, v1: +w[1], c2: c, v2: +(w[2] || w[1]) }); if (!vt) return null; out = out.concat(vt); } return out; }
/* ---- مزامير ---- */
const PS = bible[21].c;
const hebC = c => c <= 8 ? [c] : c === 9 ? [9, 10] : c <= 112 ? [c + 1] : c === 113 ? [114, 115] : c <= 115 ? [116] : c <= 145 ? [c + 1] : c <= 147 ? [147] : [c];
const psEq = (a, b) => (a.c === b.c && a.vs.join() === b.vs.join()) || hebC(a.c).includes(b.c) && a.vs.length === b.vs.length && a.vs.length > 0 && (() => { const o = b.vs[0] - a.vs[0]; return o >= -1 && o <= 2 && a.vs.every((v, i) => b.vs[i] - v === o); })();
const expand = toks => { const vs = []; for (const p of toks) { const m = p.match(/^(\d+)(?:-(\d+))?$/); if (!m) return null; for (let i = +m[1]; i <= +(m[2] || m[1]); i++) vs.push(i); } return [...new Set(vs)].sort((a, b) => a - b); };
const okPs = (c, vs) => c >= 1 && c <= 150 && vs && vs.length && vs.every(v => v >= 1 && v <= PS[c - 1].length + 1);
function psCands(raw) { const x = dig(raw).replace(/[\u064B-\u0652]/g, '').replace(/^\s*مز\s*/, '').replace(/\s*:\s*/g, ':').replace(/،/g, ',').replace(/\s+/g, ''); const r = []; let m;
  if ((m = x.match(/^(\d+):([\d,\-]+)$/))) { const vs = expand(m[2].split(',')); if (okPs(+m[1], vs)) r.push({ c: +m[1], vs }); }
  if ((m = x.match(/^(\d+):(\d+)((?:[,\-]\d+)*)$/))) { let vs; if (m[3] && m[3][0] === '-') vs = expand([m[1] + '-' + m[3].slice(1).split(',')[0], ...m[3].split(',').slice(1)]); else vs = expand([m[1], ...(m[3] ? m[3].replace(/^,/, '').split(',') : [])]); if (vs && okPs(+m[2], vs)) r.push({ c: +m[2], vs }); }
  return r; }
const psNums = ar => { const x = dig(ar).replace(/^مزمور\s*/, '').replace(/\s+/g, '').replace(/،/g, ','); const [c, rest = ''] = x.split(':'); const vs = expand(rest.split(',').filter(Boolean)) || []; return { c: +c, vs }; };
const fmtRuns = vs => vs.reduce((acc, v, i, a) => { const s = acc[acc.length - 1]; if (s && a[i - 1] === v - 1) s.e = v; else acc.push({ s: v, e: v }); return acc; }, []).map(r => r.s === r.e ? ard(r.s) : ard(r.s) + '-' + ard(r.e)).join('، ');
const words = t => new Set((t || '').replace(/[\u064B-\u0652ـ]/g, '').split(/[^\u0621-\u064A]+/).filter(w => w.length > 2));
const overlap = (a, b) => { const A = words(a), B = words(b); if (!A.size) return 0; let n = 0; A.forEach(w => B.has(w) && n++); return n / A.size; };

/* ---- اختبار صحة التنسيق: نعيد توليد نصوص حالية من مراجعها ونقارن ---- */
{ let ok = 0, tot = 0, bad = []; for (const rs of Object.values(app.books)) for (const r of rs) for (const [ref, txt, kind] of [[r.gospelRef, r.gospel, 'g'], [r.shortRef, r.pericope, 'e']]) { if (!ref || !txt) continue; const p = parseApp(ref); if (p.complex) continue; const bi = findBook(p.bk); if (bi < 0) continue; const t = buildText(bi, p, txt); if (!t) continue; tot++; if (t === txt) ok++; else if (bad.length < 3) bad.push([ref, txt.slice(0, 80), t.slice(0, 80)]); }
  console.log(`صحة إعادة توليد النص من المرجع: ${ok}/${tot}`); bad.forEach(b => console.log('  ✗', b.join(' | '))); }

/* ---- الفروق ---- */
const OV = {}, log = [], skipped = [];
const put = (k, key, o) => { (OV[k] ||= {})[key] = Object.assign(OV[k][key] || {}, o); };
for (const [k, v] of Object.entries(parsed)) {
  const a = app.res[k]; if (!a) continue; const byKey = Object.fromEntries(a.map(r => [r.key, r]));
  for (const [sl, x] of Object.entries(v.slots)) {
    if (!x || x.bad) continue; const [rk, kind] = SLOT[sl], r = byKey[rk]; if (!r) continue;
    if (kind === 'psalm') {
      const cs = psCands(x.raw || ''); if (!cs.length || !r.psalmRef) continue; const q = psNums(r.psalmRef); if (cs.some(c => psEq(q, c))) continue;
      const y = cs[0]; if (!x.txt) { skipped.push(`${k} ${sl}: مزمور «${r.psalmRef}» ← «مزمور ${ard(y.c)}: ${fmtRuns(y.vs)}» بلا نص من الموقع`); continue; }
      if (q.c === y.c || hebC(q.c).includes(y.c) || overlap(x.txt, r.psalm) >= 0.5) { skipped.push(`${k} ${sl}: نفس المزمور أو ترقيم/اختيار آيات مختلف («${r.psalmRef}» / «مزمور ${ard(y.c)}: ${fmtRuns(y.vs)}»)`); continue; }
      put(k, rk, { psalmRef: 'مزمور ' + ard(y.c) + ': ' + fmtRuns(y.vs), psalm: x.txt.replace(/\s+/g, ' ').trim() }); log.push(`${k} ${sl}: «${r.psalmRef}» → «مزمور ${ard(y.c)}: ${fmtRuns(y.vs)}»`);
    } else {
      const ref = kind === 'gospel' ? r.gospelRef : r.shortRef, old = kind === 'gospel' ? r.gospel : r.pericope; if (!ref) continue;
      let X = x; { const cs = (parseST(x.raw) || []).map(c => ({ ...c, bi: findByAbbr(c.bk) })).filter(c => c.bi >= 0 && verseText(c.bi, c) && (c.c2 > c.c1 || c.v2 >= c.v1)); const pa = parseApp(ref); const hit = !pa.complex && cs.find(c => c.bi === findBook(pa.bk) && c.c1 === pa.c1 && c.v1 === pa.v1 && c.c2 === pa.c2 && c.v2 === pa.v2); if (hit) continue; if (cs.length && !cs.some(c => c.bi === x.bi && c.c1 === x.c1 && c.v1 === x.v1 && c.c2 === x.c2 && c.v2 === x.v2)) X = cs[0]; }
      if (X.bi === 21) { skipped.push(`${k} ${sl}: الموقع أعطى مزمورًا في خانة إنجيل/رسالة («${x.raw}») — يُهمَل`); continue; }
      const nv = verseText(X.bi, X); if (!nv) { skipped.push(`${k} ${sl}: مجال الموقع غير موجود في النص`); continue; }
      const av = appVerses(ref); if (av && av.join(' ') === nv.join(' ')) continue;
      const nref = fmtRef(X.bi, X.c1, X.v1, X.c2, X.v2), txt = buildText(X.bi, X, old); if (!txt) continue;
      if (kind === 'gospel') put(k, rk, { gospelRef: nref, gospel: txt });
      else { const head = epHead[X.bi]; if (!head) { skipped.push(`${k} ${sl}: لا عنوان «فصل من…» معروف للسِّفر ${bible[X.bi].n}`); continue; } put(k, rk, { pericopeRef: head, shortRef: nref, pericope: txt }); }
      log.push(`${k} ${sl}: «${ref}» → «${nref}»`);
    }
  }
}
console.log(log.join('\n')); console.log('\n— لم تُطبَّق (' + skipped.length + '):\n' + skipped.join('\n'));
console.log(`\nتجاوزات: ${log.length} خانة في ${Object.keys(OV).length} يومًا/أحدًا`);
if (!DO) process.exit(0);
/* ---- تثبيت في src/app5.js ---- */
const srcPath = join(root, 'src/app5.js'); let src = readFileSync(srcPath, 'utf8');
const B0 = '/*SITE-OV-BEGIN*/', B1 = '/*SITE-OV-END*/';
const block = `${B0}
    /* قراءات موقع avabishoy.com/katamaras (المصدر الأول): تجاوزات فوق القطمارس للشهور الثابتة، تُولَّد بـ tools/readings-site-apply.mjs */
    var SITEOV = ${JSON.stringify(OV)};
    function SW(r, k) {
      var o = SITEOV[k];
      if (!o || !r || window.__rfNoSite || !r.readings) return r;
      var c = {};
      for (var p in r) c[p] = r[p];
      c.readings = r.readings.map(function (x) {
        var s = o[x.key];
        return s ? Object.assign({}, x, s) : x;
      });
      return c;
    }
    function q(e, t) {
      var r = q0(e, t);
      return r ? SW(r, "S" + e + "-" + Math.min(Math.ceil(t / 7), 5)) : r;
    }
    function I(e, t, a) {
      var r = I0(e, t, a);
      return a ? r : SW(r, e + "-" + t);
    }
    ${B1}`;
if (src.includes(B0)) { const i = src.indexOf(B0), j = src.indexOf(B1) + B1.length; src = src.slice(0, i) + block + src.slice(j); }
else {
  if (!src.includes('function q(e, t) {') || !src.includes('function I(e, t, a) {')) throw new Error('لم أجد q/I');
  src = src.replace('function I(e, t, a) {', () => 'function I0(e, t, a) {').replace('function q(e, t) {', () => block + '\n    function q0(e, t) {');
}
writeFileSync(srcPath, src); console.log('كُتب src/app5.js');
