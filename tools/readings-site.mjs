#!/usr/bin/env node
/* يحلّل قراءات avabishoy.com/katamaras (tools/qa/.site-cache/days-*.json) ويقارنها بالتطبيق.
   الاستخدام: node tools/readings-site.mjs [--diff]  → tools/qa/.site-cache/_site-parsed.json و_site-diff.json */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { bible, findBook, findByAbbr, parseST, parseApp, verseText, dig, ard, root } from './readings-lib.mjs';
const cd = join(root, 'tools/qa/.site-cache');
const raw = {}; readdirSync(cd).filter(f => /^days-\d+\.json$/.test(f)).forEach(f => Object.assign(raw, JSON.parse(readFileSync(join(cd, f), 'utf8'))));
const MN = ['توت', 'بابه', 'هاتور', 'كيهك', 'طوبة', 'أمشير', 'برمهات', 'برمودة', 'بشنس', 'بؤونة', 'أبيب', 'مسرى', 'نسيء'];
/* ميلادي → قبطي (رقم اليوم الجوليانيّ) */
const jd = (y, m, d) => { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; };
const copt = (y, m, d) => { const c = jd(y, m, d) - 1825030 + 1 - 1; const yr = Math.floor((4 * c + 1463) / 1461), st = Math.floor((1461 * (yr - 1)) / 4) ; const doy = c - st; return { year: yr, month: Math.floor(doy / 30) + 1, day: (doy % 30) + 1 }; };
const L = { oshiaP: /مزمور\s*(?:ال)?عشية/, oshiaG: /[إا]نجيل\s*(?:ال)?عشية/, bakrP: /مزمور\s*باكر/, bakrG: /[إا]نجيل\s*باكر/, boulos: /البولس/, catholicon: /الكاثوليكون/, abraksis: /ال[إا]بركسيس/, liturgyP: /مزمور\s*(?:ال)?قداس/, liturgyG: /[إا]نجيل\s*(?:ال)?قداس/ };
const refOf = (t, re) => { const m = t.match(new RegExp('(?:' + re.source + ')\\s*[:：]?\\s*-?\\s*\\(\\s*([^)\\n]+?)\\s*\\)([^\\n]*)')); return m ? { ref: m[1], rest: m[2] } : null; };
function parsePs(ref) { const spaced = /:\s|\s:/.test(ref); const x = dig(ref).replace(/[\u064B-\u0652]/g, '').replace(/^\s*مز\s*/, '').replace(/\s*:\s*/g, ':').replace(/،/g, ',').replace(/\s+/g, ''); let m;
  if ((m = x.match(/^(\d+):([\d,\-]+)$/)) && (spaced || !/^\d+:\d+(-\d+)?$/.test(x) || true)) { const c = +m[1], vs = []; for (const p of m[2].split(',')) { const mm = p.match(/^(\d+)(?:-(\d+))?$/); if (!mm) return null; for (let i = +mm[1]; i <= +(mm[2] || mm[1]); i++) vs.push(i); } return { c, vs: [...new Set(vs)].sort((a, b) => a - b), mirrored: !spaced && /^\d+:\d+$/.test(x) }; } return null; }
const fmtRuns = vs => vs.reduce((acc, v, i, a) => { const s = acc[acc.length - 1]; if (s && a[i - 1] === v - 1) s.e = v; else acc.push({ s: v, e: v }); return acc; }, []).map(r => r.s === r.e ? ard(r.s) : ard(r.s) + '-' + ard(r.e)).join('، ');
const out = {}, bad = [];
for (const [g, t] of Object.entries(raw)) {
  const [Y, M, D] = g.split('-').map(Number), c = copt(Y, M, D), wd = new Date(Y, M - 1, D).getDay();
  const sun = wd === 0 && /(?:الاحد|الأحد)\s+\S+\s+من\s+(?:ال)?شهر/.test(t.slice(0, 1800));
  let key = `${c.month}-${c.day}`; if (sun) key = `S${c.month}-${Math.min(Math.ceil(c.day / 7), 5)}`;
  if (!key) { bad.push(g + ' sunday-unparsed'); continue; }
  const slots = {};
  for (const [s, re] of Object.entries(L)) {
    const f = refOf(t, re); if (!f) { slots[s] = null; continue; }
    if (/P$/.test(s)) { const ps = parsePs(f.ref); const q = (f.rest.match(/["“]([^"”]{15,})["”]/) || [])[1]; slots[s] = ps ? { c: ps.c, vs: ps.vs, ref: 'مزمور ' + ard(ps.c) + ': ' + fmtRuns(ps.vs), txt: q ? q.replace(/\s+/g, ' ').trim() : null, raw: f.ref } : { bad: f.ref }; }
    else { let cands = parseST(f.ref) || []; const bk = cands[0] && findByAbbr(cands[0].bk); cands = cands.map(x => ({ ...x, bi: findByAbbr(x.bk) })).filter(x => x.bi >= 0 && verseText(x.bi, x) && (x.c2 > x.c1 || x.v2 >= x.v1)); slots[s] = cands[0] ? { bi: cands[0].bi, c1: cands[0].c1, v1: cands[0].v1, c2: cands[0].c2, v2: cands[0].v2, raw: f.ref } : { bad: f.ref }; }
  }
  const prev = out[key];
  if (!prev || (Object.values(slots).filter(x => x && !x.bad).length > Object.values(prev.slots).filter(x => x && !x.bad).length)) out[key] = { g, title: (t.match(/اليوم\s*:\s*([^\n]*)/) || [])[1] || (t.match(/\n([^\n]*قراءات الأحد[^\n]*)/) || [])[1] || '', slots };
}
writeFileSync(join(cd, '_site-parsed.json'), JSON.stringify(out));
const n = Object.keys(out).length; const miss = {}; let badN = 0;
for (const [k, v] of Object.entries(out)) for (const [s, x] of Object.entries(v.slots)) { if (!x) miss[s] = (miss[s] || 0) + 1; else if (x.bad) { badN++; } }
console.log('مفاتيح:', n, '· أحاد:', Object.keys(out).filter(k => k[0] === 'S').length, '· مفقود:', JSON.stringify(miss), '· غير مفهوم:', badN, '· تعذّر:', bad.length);
const miss2 = Object.keys(out).filter(k => k[0] !== 'S'); const all = []; for (let m = 1; m <= 13; m++) for (let d = 1; d <= (m === 13 ? 6 : 30); d++) all.push(`${m}-${d}`);
console.log('أيام قبطية بلا نتيجة:', all.filter(k => !out[k]).join(' '));
