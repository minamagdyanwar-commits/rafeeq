#!/usr/bin/env node
/* يزامن قراءات القطمارس في src/app5.js مع St Takla (المرجع الرئيسي: عند الاختلاف St Takla تكسب).
   الأناجيل/الرسائل/الإبركسيس: المرجع من St Takla والنص فان دايك لذلك المرجع. المزامير: المرجع والنص من St Takla.
   الاستخدام: node tools/readings-sync.mjs [--write] [--show]   (التخزين المؤقت: tools/qa/.takla-cache) */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from '/opt/node-tools/node_modules/acorn/dist/acorn.mjs';
import * as walk from '/opt/node-tools/node_modules/acorn-walk/dist/walk.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), cache = join(root, 'tools/qa/.takla-cache');
mkdirSync(cache, { recursive: true });
const WRITE = process.argv.includes('--write');
const AR = '٠١٢٣٤٥٦٧٨٩', dig = s => String(s).replace(/[٠-٩]/g, c => AR.indexOf(c)), ard = n => String(n).replace(/\d/g, c => AR[c]);
/* ---- الكتاب المقدس (فان دايك) ---- */
const bf = readdirSync(root).find(x => /^data-bibleData\.[0-9a-f]{10}\.js$/.test(x));
globalThis.window = {}; new Function('window', readFileSync(join(root, bf), 'utf8'))(globalThis.window);
const bible = JSON.parse(gunzipSync(Buffer.from(window.__RF_DATA.bibleData, 'base64')).toString()).books;
const normS = s => s.replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^ء-ي\s]/g, ' ').replace(/\s+/g, ' ').trim();
const strip = x => x.replace(/(^| )ال/g, '$1'), ORD = { 1: ['اول', 'اولي'], 2: ['ثاني', 'ثانيه'], 3: ['ثالث', 'ثالثه'] };
function findBook(name) {
  const d = (name.match(/[1-3١-٣]/) || [''])[0], want = strip(normS(name.replace(/[0-9٠-٩]/g, ' '))), dn = d ? +dig(d) : 0;
  for (let i = 0; i < bible.length; i++) {
    const nm = strip(normS(bible[i].n)), has = Object.values(ORD).flat().some(o => nm.endsWith(' ' + o));
    if (!(nm === want || nm.startsWith(want + ' ') || want.startsWith(nm + ' '))) continue;
    if (dn && !ORD[dn].some(o => nm.endsWith(' ' + o))) continue;
    if (!dn && has) continue;
    return i;
  }
  return -1;
}
/* ---- أسفار: اختصار St Takla → اسم الكتاب ---- */
const SB = { 'مت': 'متى', 'مر': 'مرقس', 'لو': 'لوقا', 'يو': 'يوحنا', 'أع': 'أعمال الرسل', 'رو': 'رومية', 'غل': 'غلاطية', 'أف': 'أفسس', 'في': 'فيلبي', 'كو': 'كولوسي', 'عب': 'عبرانيين', 'يع': 'يعقوب', 'تي': 'تيطس', 'فل': 'فليمون', 'مز': 'المزامير', 'إش': 'إشعياء', 'أش': 'إشعياء' };
function findByAbbr(a) { // اختصار St Takla (مع ترقيم سابق) → فهرس كتاب
  a = a.replace(/[\u064B-\u0652]/g, '').replace(/[إأآ]/g, 'ا').replace(/\s+/g, '');
  const dn = (a.match(/^(\d)/) || [])[1]; const r = a.replace(/^\d/, '');
  const tbl = [[/^بط/, 'بطرس'], [/^كو/, null], [/^تس/, 'تسالونيكي'], [/^تي(?!ط)|^تيم|^تى/, 'تيموثاوس'], [/^يو/, 'يوحنا']];
  const find = (nm, n) => { nm = normS(nm); for (let i = 0; i < bible.length; i++) { const x = strip(normS(bible[i].n)); if (x.includes(nm) && (!n || ORD[n].some(o => x.endsWith(' ' + o)))) return i; } return -1; };
  if (dn) { if (/^بط/.test(r)) return find('بطرس', +dn); if (/^كو/.test(r)) return find('كورنثوس', +dn); if (/^تس/.test(r)) return find('تسالونيكي', +dn); if (/^(تي|تى|تيم)/.test(r)) return find('تيموثاوس', +dn); if (/^يو/.test(r)) return find('يوحنا', +dn); }
  const map = { مت: 'متى', مر: 'مرقس', لو: 'لوقا', يو: 'يوحنا', اع: 'اعمال', رو: 'رومية', غل: 'غلاطية', اف: 'افسس', في: 'فيلبي', كو: 'كولوسي', عب: 'عبرانيين', يع: 'يعقوب', تي: 'تيطس', فل: 'فليمون', مز: 'مزامير', اش: 'اشعياء', يه: 'يهوذا' };
  const k = Object.keys(map).find(x => r.startsWith(x)); if (!k) return -1;
  for (let i = 0; i < bible.length; i++) { const x = strip(normS(bible[i].n)); if (x.includes(normS(map[k])) && !Object.values(ORD).flat().some(o => x.endsWith(' ' + o))) return i; }
  return -1;
}
/* ---- تحليل مرجع St Takla المعكوس: «آية:أصحاح-آية[:أصحاح]» ---- */
function parseST(s) { // يُرجع قائمة مرشّحات [{bk,c1,v1,c2,v2,mirrored}] (الترتيب: الأرجح أولًا)
  s = s.replace(/[\u064B-\u0652]/g, '').replace(/[–—]/g, '-').replace(/\)|\(/g, '').trim();
  const m = s.match(/^(\d?\s*[^\d:\-]*?)\s*(\d.*)$/); if (!m) return []; const bk = m[1].replace(/\s+/g, ''), rest = m[2].trim();
  const spaced = /:\s+\d/.test(rest); const r = rest.replace(/\s+/g, '');
  const out = [], add = (o, mirrored) => out.push({ bk, ...o, mirrored });
  let mm;
  const normal = () => {
    if ((mm = r.match(/^(\d+):(\d+)-(\d+):(\d+)$/))) add({ c1: +mm[1], v1: +mm[2], c2: +mm[3], v2: +mm[4] }, false);
    else if ((mm = r.match(/^(\d+):(\d+)-(\d+)$/))) add({ c1: +mm[1], v1: +mm[2], c2: +mm[1], v2: +mm[3] }, false);
    else if ((mm = r.match(/^(\d+):(\d+)$/))) add({ c1: +mm[1], v1: +mm[2], c2: +mm[1], v2: +mm[2] }, false);
  }, mir = () => {
    if ((mm = r.match(/^(\d+):(\d+)-(\d+):(\d+)$/))) add({ c1: +mm[2], v1: +mm[1], c2: +mm[4], v2: +mm[3] }, true);
    else if ((mm = r.match(/^(\d+):(\d+)-(\d+)$/))) add({ c1: +mm[2], v1: +mm[1], c2: +mm[2], v2: +mm[3] }, true);
    else if ((mm = r.match(/^(\d+):(\d+)$/))) add({ c1: +mm[2], v1: +mm[1], c2: +mm[2], v2: +mm[1] }, true);
  };
  if (spaced) { normal(); mir(); } else { mir(); normal(); }
  return out;
}
function parseApp(ref) {
  let r = dig(ref).replace(/[–—]/g, '-').replace(/،/g, ',').replace(/\s+/g, ' ').trim(); if (/\+|,/.test(r)) return { complex: true, raw: ref };
  let m = r.match(/^(.*?)\s*(\d+)\s*:\s*(\d+)\s*-\s*(\d+)\s*:\s*(\d+)$/), o;
  if (m) o = { bk: m[1].trim(), c1: +m[2], v1: +m[3], c2: +m[4], v2: +m[5] };
  else if ((m = r.match(/^(.*?)\s*(\d+)\s*:\s*(\d+)\s*-\s*(\d+)$/))) o = { bk: m[1].trim(), c1: +m[2], v1: +m[3], c2: +m[2], v2: +m[4] };
  else if ((m = r.match(/^(.*?)\s*(\d+)\s*:\s*(\d+)$/))) o = { bk: m[1].trim(), c1: +m[2], v1: +m[3], c2: +m[2], v2: +m[3] };
  else return { complex: true, raw: ref };
  return o;
}
function verseText(bi, o) { // [{c,v,t}] من c1:v1 إلى c2:v2
  const bk = bible[bi], out = [];
  for (let c = o.c1; c <= o.c2; c++) { const ch = bk.c[c - 1]; if (!ch) return null; const off = bk.vn ? bk.vn[c - 1] - 1 : 0; const a = c === o.c1 ? o.v1 : 1 + off, b = c === o.c2 ? o.v2 : ch.length + off; if (a - off < 1 || b - off > ch.length) return null; for (let v = a; v <= b; v++) out.push(ch[v - off - 1]); }
  return out.length ? out : null;
}
/* ---- صفحات St Takla ---- */
const BASE = 'https://st-takla.org/books/fr-antonios-fekry/readings/';
function page(rel) { const f = join(cache, rel.replace(/\//g, '_')); if (existsSync(f)) return readFileSync(f); let b; try { b = execFileSync('curl', ['-s', '-m', '40', '--fail', BASE + rel], { maxBuffer: 1 << 26 }); } catch { return null; } writeFileSync(f, b); return b; }
function text(buf) { let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('windows-1256').decode(buf); }
  t = t.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>|<\/tr>|<\/h\d>/g, '\n').replace(/<\/t[dh]>/g, ' | ').replace(/<[^>]+>/g, ' ');
  return t.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' '); }
function headerRefs(t) { const i = t.search(/مزمور\s*عشية|عشية/), seg = t.slice(Math.max(0, i), i + 6000), r = [...seg.matchAll(/\[([^\]]{3,40})\]/g)].map(m => m[1]).filter(x => /\d/.test(x)); return r.length >= 9 ? r.slice(0, 9) : null; }
function pageSalms(t) { const out = {}; for (const m of t.matchAll(/مزمور\s+(العشية|باكر|إنجيل القداس|القداس)[^\[\n]{0,20}\[([^\]]+)\][^\n]*\n[\s\S]{0,200}?["“]\s*([^"”]{15,1500}?)\s*["”]/g)) { const k = m[1] === 'العشية' ? 'oshia' : m[1] === 'باكر' ? 'bakr' : 'liturgy'; if (!out[k]) out[k] = { ref: m[2], text: m[3].replace(/\s+/g, ' ').trim() }; } return out; }
const SL = { tout: 'tout', baba: 'baba', hatour: 'hator', keyahk: 'keyahk', toba: 'toba', amshir: 'amshir', baramhat: 'bramhat', baramouda: 'bermoda', bashans: 'bashans', paona: 'baona', abib: 'abib', mesra: 'masra', nase: 'nase' }, MS = Object.keys(SL);
const MN = ['توت', 'بابه', 'هاتور', 'كيهك', 'طوبة', 'أمشير', 'برمهات', 'برمودة', 'بشنس', 'بؤونة', 'أبيب', 'مسرى', 'النسيء'];


/* ---- ما في التطبيق (مُحلَّلًا): لكل يوم/أحد الخانات ومصدرها ---- */
const { chromium } = await import('/opt/node-tools/node_modules/playwright/index.mjs');
const { serve } = await import('./qa/serve.mjs');
const srv = await serve(8862), br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const pg = await br.newPage(); await pg.goto('http://localhost:8862/index.html'); await pg.waitForTimeout(1500);
const app = await pg.evaluate(() => {
  (window.__ensureReadings || window.__initReadings)();
  const pick = x => { const o = {}; (x.res.readings || []).forEach(r => { o[r.key] = { psalmRef: r.psalmRef, psalm: r.psalm, gospelRef: r.gospelRef, shortRef: r.shortRef }; }); return { b: x.res.borrowedFrom || null, r: o }; };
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
const ORDER = ['oshiaP', 'oshiaG', 'bakrP', 'bakrG', 'boulos', 'catholicon', 'abraksis', 'liturgyP', 'liturgyG'];
const appSlots = r => ({ oshiaP: r.oshia && r.oshia.psalmRef, oshiaG: r.oshia && r.oshia.gospelRef, bakrP: r.bakr && r.bakr.psalmRef, bakrG: r.bakr && r.bakr.gospelRef, boulos: r.boulos && r.boulos.shortRef, catholicon: r.catholicon && r.catholicon.shortRef, abraksis: r.abraksis && r.abraksis.shortRef, liturgyP: r.liturgy && r.liturgy.psalmRef, liturgyG: r.liturgy && r.liturgy.gospelRef });
const appPsalmText = (r, k) => (r[k] || {}).psalm;
const fmtC = o => o.c1 === o.c2 ? `${ard(o.c1)}: ${ard(o.v1)}${o.v2 !== o.v1 ? '-' + ard(o.v2) : ''}` : `${ard(o.c1)}: ${ard(o.v1)} – ${ard(o.c2)}: ${ard(o.v2)}`;
const canon = o => o.c1 + ':' + o.v1 + '-' + o.c2 + ':' + o.v2;
const nv = v => { const out = []; for (const part of String(v).split(/[،,]/)) { const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/); if (!m) return null; for (let i = +m[1]; i <= +(m[2] || m[1]); i++) out.push(i); } return out; };
const results = []; // {label, page, slot, app, st(parsed), status}
function parsePsalm(h) { // → {c, verses:'5-6، 8'} أو null
  const x = h.replace(/[\u064B-\u0652]/g, '').replace(/[–—]/g, '-').replace(/^\s*مز\s*/, '').trim(); let m;
  if ((m = x.match(/^(\d+):\s+(.+)$/))) return { c: +m[1], v: m[2].replace(/\s+/g, '').replace(/،/g, '،') };
  if ((m = x.match(/^(\d+):(\d+)(.*)$/))) return { c: +m[2], v: (m[1] + m[3]).replace(/\s+/g, '') };
  return null;
}
const fmtV = v => ard(v).replace(/،/g, '، ').replace(/-/g, '-').trim();
const normRef = r => dig(r || '').replace(/[–—]/g, '-').replace(/\s+/g, '').replace(/،/g, ',');
const normT = x => normS(x).replace(/\s+/g, ' ');
function pageBodies(t) { // نص كل قراءة في صفحة St Takla (أول ٣٠٠ حرف بعد «:-») بحسب التسمية
  const o = {}; const L = [['oshiaG', 'إنجيل العشية'], ['bakrG', 'إنجيل باكر'], ['boulos', 'البولس'], ['catholicon', 'الكاثوليكون'], ['abraksis', 'الإبركسيس'], ['liturgyG', 'إنجيل القداس']];
  for (const [k, lb] of L) { const re = new RegExp(lb + '\\s*\\(([^)]+)\\)\\s*:-\\s*(?:\\([^)]*\\)\\s*)?["“]?\\s*(\\d+)\\s*-\\s*([\\s\\S]{0,500})', 'g'); const m = re.exec(t); if (m) o[k] = { lab: m[1], v: +m[2], text: normT(m[3]) }; }
  return o;
}
function cmpOne(label, page, slots, hr, r, stPs, bodies) {
  hr.forEach((h, i) => {
    const slot = ORDER[i], aRef = slots[slot], isP = /P$/.test(slot);
    if (isP) {
      const ps = /^[\s\d:\-،]*$|^\s*مز/.test(h) ? parsePsalm(h) : null;
      const appN = normRef(aRef).replace(/^مزمور/, '');
      const stN = ps ? ps.c + ':' + ps.v.replace(/،/g, ',') : '';
      const kind = slot.replace(/P$/, ''), sp = stPs[kind]; results.push({ label, page, slot, raw: h, app: aRef, ps, txt: sp ? sp.text : null, bref: sp ? sp.ref : null, why: '', status: !aRef ? 'no-app' : !ps ? 'suspect' : appN === stN ? 'same' : /\+/.test(aRef) ? 'complex' : 'diff' });
      return;
    }
    let cands = parseST(isP ? (/^[\d\s]/.test(h.trim()) ? 'مز' + h.trim() : h.trim()) : h.trim()), bi = -1, pick = null, why = '';
    const wantBook = isP ? findByAbbr('مز') : -1;
    cands = cands.map(c => ({ ...c, bi: isP ? wantBook : findByAbbr(c.bk) })).filter(c => c.bi >= 0 && (!isP || /^(مز)?$/.test(c.bk)) && verseText(c.bi, c));
    if (isP) pick = cands[0];
    else if (cands.length) { // اختر المرشّح الذي يوافق رقم أول آية في نص الصفحة ثم نصّها
      const b = bodies[slot]; let pool = b ? cands.filter(c => c.v1 === b.v) : cands;
      if (pool.length > 1) { const f = pool.find(c => { const vt = verseText(c.bi, c); return vt && b && b.text.includes(normT(vt[0]).split(' ').slice(0, 3).join(' ')); }); pool = f ? [f] : pool; }
      pick = pool[0] || null; why = pick ? '' : (b ? 'body-mismatch' : 'no-body');
    }
    const a = aRef ? parseApp(aRef) : null;
    const same = a && !a.complex && pick && a.c1 === pick.c1 && a.v1 === pick.v1 && a.c2 === pick.c2 && a.v2 === pick.v2 && (isP || findBook(a.bk) === pick.bi);
    results.push({ label, page, slot, raw: h, app: aRef, st: pick ? { bk: pick.bk, c1: pick.c1, v1: pick.v1, c2: pick.c2, v2: pick.v2, bi: pick.bi } : null, why, status: !aRef ? 'no-app' : same ? 'same' : !pick ? 'suspect' : (a && a.complex ? 'complex' : 'diff') });
  });
}

let SUNT = '';
const SL2 = { oshiaG: 'إنجيل العشية', bakrG: 'إنجيل باكر', boulos: 'البولس', catholicon: 'الكاثوليكون', abraksis: 'الإبركسيس', liturgyG: 'إنجيل القداس' };
function sunLabels(t) { const o = {}; for (const [k, lb] of Object.entries(SL2)) { const m = t.match(new RegExp(lb + '\\s*\\(\\s*([^)]+?)\\s*\\)\\s*:-')); if (m) o[k] = m[1]; } return o; }
function cmpSun(label, page, slots, hr, stPs, bodies) { // الآحاد: ترتيب عنوان الصفحة مختلف، فنعتمد تسميات المتن
  for (const slot of ORDER) {
    const aRef = slots[slot], isP = /P$/.test(slot);
    if (isP) {
      const kind = slot.replace(/P$/, ''), sp = stPs[kind]; let ps = null;
      const bm = sp && sp.ref.replace(/\s+/g, '').match(/^(?:مز)?(\d+):(.+)$/), bv = bm && nv(bm[2].replace(/،/g, ','));
      if (bm && bv) for (const h of hr) { const c = parsePsalm(h); const hv = c && nv(c.v); if (!c || !hv || hv.length !== bv.length) continue; if (!(+bm[1] === c.c || +bm[1] === c.c + 1)) continue; const d = bv.map((v, i) => v - hv[i]); if (d.every(z => z === d[0]) && d[0] >= 0 && d[0] <= 2) { ps = c; break; } }
      const appN = normRef(aRef).replace(/^مزمور/, ''), stN = ps ? ps.c + ':' + ps.v.replace(/،/g, ',') : '';
      results.push({ label, page, slot, raw: sp ? sp.ref : '', app: aRef, ps, txt: sp ? sp.text : null, bref: sp ? sp.ref : null, why: '', status: !aRef ? 'no-app' : !ps ? 'suspect' : appN === stN ? 'same' : /\+/.test(aRef) ? 'complex' : 'diff' });
      continue;
    }
    const b = sunLabels(SUNT)[slot]; let cands = b ? parseST(b) : null, pick = null;
    if (cands) { cands = cands.map(c => ({ ...c, bi: findByAbbr(c.bk) })).filter(c => c.bi >= 0 && verseText(c.bi, c) && (c.c2 > c.c1 || c.v2 >= c.v1)); pick = cands[0] || null; }
    const a = aRef ? parseApp(aRef) : null;
    const same = a && !a.complex && pick && a.c1 === pick.c1 && a.v1 === pick.v1 && a.c2 === pick.c2 && a.v2 === pick.v2 && findBook(a.bk) === pick.bi;
    results.push({ label, page, slot, raw: b || '', app: aRef, st: pick ? { bk: pick.bk, c1: pick.c1, v1: pick.v1, c2: pick.c2, v2: pick.v2, bi: pick.bi } : null, why: pick ? '' : (b ? 'body-mismatch' : 'no-body'), status: !aRef ? 'no-app' : same ? 'same' : !pick ? 'suspect' : (a && a.complex ? 'complex' : 'diff') });
  }
}
function daysSrc(m, d, lines) {
  const bl = lines.find(l => new RegExp('(^|\\s)' + d + '\\s+' + MN[m - 1].replace(/ة$/, '[ةه]').replace(/^أ/, '[أا]') + '\\s+تُقرأ\\s+قراءات').test(l));
  const m2 = bl && bl.match(/قراءات\s+(\d+)\s+(\S+)/);
  if (m2) { const mi = MN.findIndex(x => x.replace(/[ةه]$/, '') === m2[2].replace(/[ةه]$/, '').replace(/^ا/, 'أ') || x.replace(/[أا]/g, 'ا').replace(/[ةه]$/, '') === m2[2].replace(/[أا]/g, 'ا').replace(/[ةه]$/, '')); return mi >= 0 ? { rel: `katamares-days/${SL[MS[mi]]}-${m2[1]}.html`, key: (mi + 1) + '-' + m2[1] } : null; }
  return { rel: `katamares-days/${SL[MS[m - 1]]}-${d}.html`, key: m + '-' + d };
}
export const report = { results, app };
let nDay = 0;
for (let m = 1; m <= 13; m++) {
  const mb = page(`katamares-days/${SL[MS[m - 1]]}.html`); if (!mb) continue; const lines = text(mb).split('\n');
  for (let d = 1; d <= (m === 13 ? 6 : 30); d++) {
    const k = m + '-' + d, a = app.days[k]; if (!a) continue;
    const sp = daysSrc(m, d, lines); const sb = sp && page(sp.rel); if (!sb) continue; const t = text(sb), hr = headerRefs(t); if (!hr) continue; nDay++;
    cmpOne(`${d} ${MN[m - 1]}`, sp.key, appSlots(a.r), hr, a.r, pageSalms(t), pageBodies(t));
    results.at(-1).borrowed = a.b ? a.b.month + '-' + a.b.day : null;
    results.filter(x => x.label === `${d} ${MN[m - 1]}`).forEach(x => { x.borrowed = a.b ? a.b.month + '-' + a.b.day : null; x.day = k; });
  }
}
const ORDW = { 'الأوّل': 1, 'الأول': 1, 'الثاني': 2, 'الثالث': 3, 'الرابع': 4, 'الخامس': 5 }; let nSun = 0;
for (const [kk, a] of Object.entries(app.suns)) {
  const [ow, mn] = kk.split('|'), n = ORDW[ow], mi = MN.findIndex(x => x.replace(/[أا]/g, 'ا').replace(/[ةه]$/, '') === mn.replace(/[أا]/g, 'ا').replace(/[ةه]$/, '')); if (!n || mi < 0) continue;
  const sb = page(`katamares-sundays/${SL[MS[mi]].replace('hator', 'hatour').replace('masra', 'mesra')}-${n}.html`); if (!sb) continue; const t = text(sb), hr = headerRefs(t); if (!hr) continue; nSun++; SUNT = t;
  const lab = `الأحد ${ow} من ${mn}`, before = results.length; cmpSun(lab, `S${mi + 1}-${n}`, appSlots(a.r), hr, pageSalms(t), pageBodies(t)); results.slice(before).forEach(x => { x.sun = true; });
}
console.log('آحاد:', nSun);
console.log('قُورن', nDay, 'يومًا');
const by = {}; results.forEach(x => { by[x.status] = (by[x.status] || 0) + 1; }); console.log(by);
writeFileSync(join(root, 'tools/qa/.takla-cache/_sync.json'), JSON.stringify(results));
await Promise.resolve();

/* ======== المزامير: تحليل اتساق العنوان/المتن ثم التطبيق ======== */
const psBook = findByAbbr('مز');
const words = x => new Set(normT(x).split(' ').filter(w => w.length > 2));
function overlap(a, b) { const A = words(a), B = words(b); if (!A.size) return 0; let n = 0; A.forEach(w => B.has(w) && n++); return n / A.size; }
const psalmPlan = new Map(); // key page|slot → {ref, text}
const psIssues = [];
for (const x of results.filter(r => /P$/.test(r.slot) && r.status !== 'same' && r.status !== 'no-app' && r.ps)) {
  const key = x.page + '|' + x.slot; if (psalmPlan.has(key) || psIssues.find(i => i.key === key)) continue;
  const bm = x.bref && x.bref.replace(/\s+/g, '').match(/^(?:مز)?(\d+):(.+)$/); const hv = nv(x.ps.v);
  const issue = why => psIssues.push({ key, label: x.label, raw: x.raw, bref: x.bref, app: x.app, why });
  if (!x.txt || !bm || !hv) { issue('no-body'); continue; }
  const cb = +bm[1], bv = nv(bm[2].replace(/،/g, ','));
  if (!bv || !(cb === x.ps.c || cb === x.ps.c + 1)) { issue('chapter-mismatch'); continue; }
  if (bv.length !== hv.length) { issue('verse-count'); continue; }
  { const d = bv.map((v, i) => v - hv[i]); const okd = d.every(z => z === d[0]) && d[0] >= 0 && d[0] <= 2; const okS = bv.slice().sort((a, b) => a - b).map((v, i) => v - hv.slice().sort((a, b) => a - b)[i]); if (!okd && !okS.every(z => z === okS[0] && z >= 0 && z <= 2)) { issue('verse-offset'); continue; } }
  const vt = verseText(psBook, { c1: cb, v1: 1, c2: cb, v2: 200 }) ? null : null;
  const ch = bible[psBook].c[cb - 1]; const vtxt = ch ? bv.map(v => ch[v - 1]).filter(Boolean).join(' ') : '';
  const ov = overlap(x.txt, vtxt);
  if (/^(عن|في|هذا|يقول|ما|لماذا|تتكلم|تحدث)\s/.test(x.txt.trim()) || x.txt.length < 25) { issue('text-not-psalm(' + ov.toFixed(2) + ')'); continue; }
  psalmPlan.set(key, { ref: 'مزمور ' + ard(x.ps.c) + ': ' + hv.reduce((acc, v, i, a) => { const prev = a[i - 1], start = acc.length ? acc[acc.length - 1] : null; if (start && prev === v - 1) start.e = v; else acc.push({ s: v, e: v }); return acc; }, []).map(r => r.s === r.e ? ard(r.s) : ard(r.s) + '-' + ard(r.e)).join('، '), text: x.txt });
}
console.log('مزامير قابلة للتطبيق:', psalmPlan.size, '· مُعلَّقة:', psIssues.length);
const cnt = {}; psIssues.forEach(i => { const k = i.why.replace(/\(.*/, ''); cnt[k] = (cnt[k] || 0) + 1; }); console.log(cnt);
writeFileSync(join(root, 'tools/qa/.takla-cache/_psplan.json'), JSON.stringify({ plan: [...psalmPlan], issues: psIssues }));

/* ======== التطبيق على src/app5.js (AST) ======== */
const DO = process.argv.includes('--write');
const srcPath = join(root, 'src/app5.js'); let src = readFileSync(srcPath, 'utf8');
const ast = acorn.parse(src, { ecmaVersion: 2022, sourceType: 'script' });
const pk = p => p.key.type === 'Identifier' ? p.key.name : String(p.key.value);
const prop = (o, k) => o.properties.find(p => p.key && pk(p) === k);
const nodes = { days: {}, lit: {}, sun: {} };
walk.ancestor(ast, { ObjectExpression(node, anc) {
  const a = anc.slice().reverse();
  const r = prop(node, 'readings');
  if (r && r.value.type === 'ArrayExpression') { const dayP = a[1], monP = a[3], rootO = a[4]; if (dayP && monP && rootO && dayP.type === 'Property' && monP.type === 'Property') (nodes.days[rootO.start] ||= {})[pk(monP) + '-' + pk(dayP)] = Object.fromEntries(r.value.elements.map(e => [prop(e, 'key').value.value, e])); return; }
  const k = prop(node, 'key'); if (k && k.value.value === 'liturgy' && prop(node, 'gospelRef') && a[1] && a[1].type === 'Property' && a[3] && a[3].type === 'Property' && pk(a[3]) === 'days') nodes.lit[pk(a[1])] = node;
  else if (k && k.value.value === 'liturgy' && prop(node, 'gospelRef') && a[1] && a[1].type === 'Property' && a[3] && a[3].type === 'Property' && pk(a[3]) === 'sun') nodes.sun[pk(a[1])] = node;
} });
const rootsK = Object.keys(nodes.days).map(Number).sort((x, y) => x - y); const EN = nodes.days[rootsK[0]];
const edits = [], log = [];
const lit = k => nodes.lit[k];
const SN = nodes.days[rootsK[1]];
const slotNode = (page, slot) => page[0] === 'S' ? (slot.startsWith('liturgy') ? nodes.sun[page.slice(1)] : (SN[page.slice(1)] || {})[slot.replace(/[PG]$/, '')]) : slot.startsWith('liturgy') ? lit(page) : (EN[page] || {})[slot.replace(/[PG]$/, '')];
const setv = (o, k, val) => { const p = prop(o, k); if (!p) throw new Error('no ' + k); edits.push([p.value.start, p.value.end, JSON.stringify(val)]); };
const getv = (o, k) => { const p = prop(o, k); return p && p.value.value; };
/* 1) المزامير */
for (const [key, v] of psalmPlan) {
  const [page, slot] = key.split('|'); const n = slotNode(page, slot); if (!n) { log.push('لا عقدة: ' + key); continue; }
  const txt = v.text.replace(/(^|\s)\d+\s*-\s*/g, ' ').replace(/\s+/g, ' ').trim();
  setv(n, 'psalmRef', v.ref); setv(n, 'psalm', txt); log.push(`مزمور ${page} ${slot}: «${getv(n, 'psalmRef')}» → «${v.ref}»`);
}
/* 2) الأناجيل والرسائل (ثلاث حالات مؤكدة) */
const cut = (page, slot, refOld, refNew, fn) => { const n = slotNode(page, slot); if (!n) throw new Error('no node ' + page + slot); const rk = slot.startsWith('liturgy') ? 'gospelRef' : 'shortRef', tk = slot.startsWith('liturgy') ? 'gospel' : 'pericope'; if (getv(n, rk) === refNew) return; if (getv(n, rk) !== refOld) throw new Error('ref mismatch ' + page + slot + ' ' + getv(n, rk)); const t = getv(n, tk), nt = fn(t); if (!nt || nt === t) throw new Error('no change ' + page + slot); setv(n, rk, refNew); setv(n, tk, nt); log.push(`${page} ${slot}: «${refOld}» → «${refNew}»`); };
cut('1-8', 'liturgyG', 'متى ٢٣: ١٣-٣٦', 'متى ٢٣: ١٤-٣٦', t => { const i = t.indexOf('ويل لكم', 20); if (i < 0 || !t.startsWith('«لكن ويل لكم')) return null; return '«' + t.slice(i); });
cut('1-17', 'abraksis', 'أعمال ١٠: ٣٤-٤٣', 'أعمال ١٠: ٣٤-٤٢', t => { const a = t.indexOf('له يشهد جميع الأنبياء'), b = t.indexOf('». (', a); if (a < 0 || b < 0) return null; return t.slice(0, a).trimEnd().replace(/[.،]?$/, '') + '.' + '»' + t.slice(b + 1); });
cut('6-2', 'boulos', 'عبرانيين ١٣: ٧-٢٥', 'عبرانيين ١٣: ٧-٢٤', t => { const a = t.indexOf('النعمة مع جميعكم'); if (a < 0) return null; const b = t.indexOf('. (', a); return t.slice(0, a).trimEnd() + ' ' + t.slice(b + 2).trimStart(); });
/* الأحد الرابع من بابه: كاثوليكون يعقوب ٤: ١٧ – ٥: ١١ (St Takla) بدل ٥: ١٤-٢٠؛ النص فان دايك + الخاتمة الموجودة */
{ const n = slotNode('S2-4', 'catholicon'); if (getv(n, 'shortRef') !== 'يعقوب ٤: ١٧ – ٥: ١١') {
    if (getv(n, 'shortRef') !== 'يعقوب ٥: ١٤-٢٠') throw new Error('baba4 cath ' + getv(n, 'shortRef'));
    const old = getv(n, 'pericope'), tail = old.slice(old.lastIndexOf('». (') + 2), bi = findByAbbr('يع');
    const vs = verseText(bi, { c1: 4, v1: 17, c2: 5, v2: 11 }); if (!vs) throw new Error('james');
    setv(n, 'shortRef', 'يعقوب ٤: ١٧ – ٥: ١١'); setv(n, 'pericope', vs.join(' ').replace(/^«?/, '«').replace(/»?$/, '') + '». ' + tail.replace(/^\(/, '(')); log.push('S2-4 catholicon: يعقوب ٥: ١٤-٢٠ → ٤: ١٧ – ٥: ١١'); } }
console.log(log.join('\n'));
console.log('تعديلات:', edits.length / 2, 'خانة');
if (DO) { edits.sort((x, y) => y[0] - x[0]); for (const [s, e, v] of edits) src = src.slice(0, s) + v + src.slice(e); writeFileSync(srcPath, src); console.log('كُتب src/app5.js'); }
