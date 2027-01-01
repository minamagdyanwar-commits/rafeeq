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



export { bible, findBook, findByAbbr, parseST, parseApp, verseText, dig, ard, root, acorn, walk, normS };
