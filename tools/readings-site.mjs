#!/usr/bin/env node
/* يحلّل قراءات avabishoy.com/katamaras (tools/qa/.site-cache/days-*.json) ويقارنها بالتطبيق.
   الاستخدام: node tools/readings-site.mjs [--diff]  → tools/qa/.site-cache/_site-parsed.json و_site-diff.json */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { bible, findBook, findByAbbr, parseST, parseApp, verseText, dig, ard, root } from './readings-lib.mjs';
const cd = join(root, 'tools/qa/.site-cache');
const coptic = JSON.parse(readFileSync(join(cd, 'coptic.json'), 'utf8'));
const MN = ['توت', 'بابه', 'هاتور', 'كيهك', 'طوبة', 'أمشير', 'برمهات', 'برمودة', 'بشنس', 'بؤونة', 'أبيب', 'مسرى', 'نسيء'];
/* ميلادي → قبطي (رقم اليوم الجوليانيّ) */
const jd = (y, m, d) => { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; };
const copt = (y, m, d) => { const c = jd(y, m, d) - 1825030; const yr = Math.floor((4 * c + 1463) / 1461), doy = c - (365 * (yr - 1) + Math.floor(yr / 4)); return { year: yr, month: Math.floor(doy / 30) + 1, day: (doy % 30) + 1 }; };
const L = { oshiaP: /مزمور\s*(?:ال)?عشية/, oshiaG: /[إا]نجيل\s*(?:ال)?عشية/, bakrP: /مزمور\s*باكر/, bakrG: /[إا]نجيل\s*باكر/, boulos: /البولس/, catholicon: /الكاثوليكون/, abraksis: /ال[إا]بركسيس/, liturgyP: /مزمور\s*(?:ال)?قداس/, liturgyG: /[إا]نجيل\s*(?:ال)?قداس/ };
const refOf = (t, re) => { const m = t.match(new RegExp('(?:' + re.source + ')\\s*[:：]?\\s*-?\\s*\\(\\s*([^)\\n]+?)\\s*\\)([^\\n]*)')); return m ? { ref: m[1], rest: m[2] } : null; };
function parsePs(ref) { const spaced = /:\s|\s:/.test(ref); const x = dig(ref).replace(/[\u064B-\u0652]/g, '').replace(/^\s*مز\s*/, '').replace(/\s*:\s*/g, ':').replace(/،/g, ',').replace(/\s+/g, ''); let m;
  if ((m = x.match(/^(\d+):([\d,\-]+)$/)) && (spaced || !/^\d+:\d+(-\d+)?$/.test(x) || true)) { const c = +m[1], vs = []; for (const p of m[2].split(',')) { const mm = p.match(/^(\d+)(?:-(\d+))?$/); if (!mm) return null; for (let i = +mm[1]; i <= +(mm[2] || mm[1]); i++) vs.push(i); } return { c, vs: [...new Set(vs)].sort((a, b) => a - b), mirrored: !spaced && /^\d+:\d+$/.test(x) }; } return null; }
const fmtRuns = vs => vs.reduce((acc, v, i, a) => { const s = acc[acc.length - 1]; if (s && a[i - 1] === v - 1) s.e = v; else acc.push({ s: v, e: v }); return acc; }, []).map(r => r.s === r.e ? ard(r.s) : ard(r.s) + '-' + ard(r.e)).join('، ');
const out = {}, bad = [];
for (const [g, v] of Object.entries(coptic)) {
  const t = v.text, [yy, md] = g.split('/'), [mm, dd] = md.split('-').map(Number), c = { month: mm, day: dd };
  let key = v.sun ? `S${mm}-${Math.min(Math.ceil(dd / 7), 5)}` : md;
  const slots = {};
  for (const [s, re] of Object.entries(L)) {
    const f = refOf(t, re); if (!f) { slots[s] = null; continue; }
    if (/P$/.test(s)) { const ps = parsePs(f.ref); const q = (f.rest.match(/["“]([^"”]{15,})["”]/) || [])[1]; slots[s] = ps ? { c: ps.c, vs: ps.vs, ref: 'مزمور ' + ard(ps.c) + ': ' + fmtRuns(ps.vs), txt: q ? q.replace(/\s+/g, ' ').trim() : null, raw: f.ref } : { bad: f.ref }; }
    else { let cands = parseST(f.ref) || []; const bk = cands[0] && findByAbbr(cands[0].bk); cands = cands.map(x => ({ ...x, bi: findByAbbr(x.bk) })).filter(x => x.bi >= 0 && verseText(x.bi, x) && (x.c2 > x.c1 || x.v2 >= x.v1)); slots[s] = cands[0] ? { bi: cands[0].bi, c1: cands[0].c1, v1: cands[0].v1, c2: cands[0].c2, v2: cands[0].v2, raw: f.ref } : { bad: f.ref }; }
  }
  const prev = out[key];
  if (!prev || (Object.values(slots).filter(x => x && !x.bad).length > Object.values(prev.slots).filter(x => x && !x.bad).length)) out[key] = { g, sun: !!v.sun, title: (t.match(/اليوم\s*:\s*([^\n]*)/) || [])[1] || (t.match(/\n([^\n]*قراءات الأحد[^\n]*)/) || [])[1] || '', slots };
}
writeFileSync(join(cd, '_site-parsed.json'), JSON.stringify(out));
const n = Object.keys(out).length; const miss = {}; let badN = 0;
for (const [k, v] of Object.entries(out)) for (const [s, x] of Object.entries(v.slots)) { if (!x) miss[s] = (miss[s] || 0) + 1; else if (x.bad) { badN++; } }
console.log('مفاتيح:', n, '· أحاد:', Object.keys(out).filter(k => k[0] === 'S').length, '· مفقود:', JSON.stringify(miss), '· غير مفهوم:', badN, '· تعذّر:', bad.length);
const miss2 = Object.keys(out).filter(k => k[0] !== 'S'); const all = []; for (let m = 1; m <= 13; m++) for (let d = 1; d <= (m === 13 ? 6 : 30); d++) all.push(`${m}-${d}`);
console.log('أيام قبطية بلا نتيجة:', all.filter(k => !out[k]).join(' '));

/* ---- مقارنة مع التطبيق (بنفس اليوم الميلادي الفعلي لكل صفحة) ---- */
const dateOf = {};
for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2035, 0, 1); t += 864e5) { const D = new Date(t), c = copt(D.getUTCFullYear(), D.getUTCMonth() + 1, D.getUTCDate()); dateOf[`${c.year}/${c.month}-${c.day}`] = [D.getUTCFullYear(), D.getUTCMonth(), D.getUTCDate()]; }
const { chromium } = await import('/opt/node-tools/node_modules/playwright/index.mjs');
const { serve } = await import('./qa/serve.mjs');
const srv = await serve(8871), br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const pg = await br.newPage(); await pg.goto('http://localhost:8871/index.html'); await pg.waitForTimeout(1500);
const want = Object.entries(coptic).map(([g, v]) => [g, dateOf[g]]).filter(x => x[1]);
const app = await pg.evaluate((want) => {
  (window.__ensureReadings || window.__initReadings || (() => {}))(); const res = {};
  for (const [g, [y, m, d]] of want) { const x = __rfResolve(new Date(y, m, d)); if (!x || !x.res) continue; const o = {}; (x.res.readings || []).forEach(r => { o[r.key] = { psalmRef: r.psalmRef, gospelRef: r.gospelRef, shortRef: r.shortRef }; }); res[g] = { b: x.res.borrowedFrom || null, t: x.res.title || '', r: o }; }
  return res;
}, want);
await br.close(); srv.close && srv.close();
const appS = r => ({ oshiaP: r.oshia && r.oshia.psalmRef, oshiaG: r.oshia && r.oshia.gospelRef, bakrP: r.bakr && r.bakr.psalmRef, bakrG: r.bakr && r.bakr.gospelRef, boulos: r.boulos && r.boulos.shortRef, catholicon: r.catholicon && r.catholicon.shortRef, abraksis: r.abraksis && r.abraksis.shortRef, liturgyP: r.liturgy && r.liturgy.psalmRef, liturgyG: r.liturgy && r.liturgy.gospelRef });
const psNums = ar => { const x = dig(ar).replace(/^مزمور\s*/, '').replace(/\s+/g, '').replace(/،/g, ','); const [c, rest = ''] = x.split(':'); const vs = rest.split(',').flatMap(p => { const m = p.match(/^(\d+)(?:-(\d+))?$/); if (!m) return []; const r = []; for (let i = +m[1]; i <= +(m[2] || m[1]); i++) r.push(i); return r; }).sort((a, b) => a - b); return { c: +c, vs }; };
const hebC = c => c <= 8 ? [c] : c === 9 ? [9, 10] : c <= 112 ? [c + 1] : c === 113 ? [114, 115] : c <= 115 ? [116] : c <= 145 ? [c + 1] : c <= 147 ? [147] : [c];
const psEq = (a, b) => (a.c === b.c && a.vs.join() === b.vs.join()) || hebC(a.c).includes(b.c) && a.vs.length === b.vs.length && a.vs.length > 0 && (() => { const o = b.vs[0] - a.vs[0]; return o >= -1 && o <= 2 && a.vs.every((v, i) => b.vs[i] - v === o); })();
const PS = bible[21].c;
const expand = toks => { const vs = []; for (const p of toks) { const m = p.match(/^(\d+)(?:-(\d+))?$/); if (!m) return null; for (let i = +m[1]; i <= +(m[2] || m[1]); i++) vs.push(i); } return [...new Set(vs)].sort((a, b) => a - b); };
const okPs = (c, vs) => c >= 1 && c <= 150 && vs && vs.length && vs.every(v => v >= 1 && v <= PS[c - 1].length + 1);
function psCands(raw) { const x = dig(raw).replace(/[\u064B-\u0652]/g, '').replace(/^\s*مز\s*/, '').replace(/\s*:\s*/g, ':').replace(/،/g, ',').replace(/\s+/g, ''); const r = []; let m;
  if ((m = x.match(/^(\d+):([\d,\-]+)$/))) { const vs = expand(m[2].split(',')); if (okPs(+m[1], vs)) r.push({ c: +m[1], vs, k: 'A' }); }
  if ((m = x.match(/^(\d+):(\d+)((?:[,\-]\d+)*)$/))) { const toks = [m[1] + (m[3] && m[3][0] === '-' ? m[3].split(',')[0] : ''), ...(m[3] ? m[3].replace(/^,/, '').split(',') : [])].filter(Boolean); let vs = null; if (m[3] && m[3][0] === '-') { vs = expand([m[1] + '-' + m[3].slice(1).split(',')[0], ...m[3].split(',').slice(1)]); } else vs = expand([m[1], ...(m[3] ? m[3].replace(/^,/, '').split(',') : [])]); if (vs && okPs(+m[2], vs)) r.push({ c: +m[2], vs, k: 'B' }); }
  return r; }
const pickPs = (raw, a) => { const cs = psCands(raw); if (!cs.length) return null; return cs.find(c => psEq(a, c)) || cs[0]; };
const diffs = []; let same = 0, unk = 0, noApp = 0;
for (const [k, v] of Object.entries(out)) {
  const a = app[v.g]; if (!a) { noApp++; continue; } const as = appS(a.r);
  for (const [sl, x] of Object.entries(v.slots)) {
    if (!x || x.bad) { unk++; continue; }
    const ar = as[sl]; if (!ar) continue;
    if (/P$/.test(sl)) { const q = psNums(ar); const y = pickPs(x.raw, q); if (!y) { unk++; continue; } if (psEq(q, y)) same++; else diffs.push({ key: k, g: v.g, slot: sl, app: ar, site: 'مزمور ' + ard(y.c) + ': ' + fmtRuns(y.vs), sc: y.c, svs: y.vs, amb: psCands(x.raw).length > 1, raw: x.raw, txt: x.txt, borrowed: a.b, title: a.t }); }
    else { const p = parseApp(ar); if (p && !p.complex && findBook(p.bk) === x.bi && p.c1 === x.c1 && p.v1 === x.v1 && p.c2 === x.c2 && p.v2 === x.v2) same++; else diffs.push({ key: k, g: v.g, slot: sl, app: ar, site: `${bible[x.bi].n} ${x.c1}:${x.v1}${x.c1 === x.c2 ? '-' + x.v2 : '–' + x.c2 + ':' + x.v2}`, raw: x.raw, bi: x.bi, c1: x.c1, v1: x.v1, c2: x.c2, v2: x.v2, borrowed: a.b, title: a.t }); }
  }
}
writeFileSync(join(cd, '_site-diff.json'), JSON.stringify(diffs));
console.log('متطابق', same, '· مختلف', diffs.length, '· غير مفهوم', unk, '· بلا مقابل في التطبيق', noApp);
const byKey = {}; diffs.forEach(d => { (byKey[d.key] ||= []).push(d); }); console.log('أيام فيها فروق:', Object.keys(byKey).length);
