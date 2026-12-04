// الأجبية في التطبيق مقابل موقع الأنبا تكلا: كل مزمور/قطعة/صلاة تُحاذى على نص صفحة الساعة في الموقع ويُبلَّغ بأي كلمة ناقصة/زائدة/مختلفة.
// node tools/qa/agpeya-takla.mjs [--cache DIR] [--out report.json] [--min 0.0]   (التطبيع يتجاهل التشكيل والهمزات والياء/الألف المقصورة والتاء المربوطة)
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const CACHE = opt('--cache', '/tmp/ag-takla-cache'), OUT = opt('--out', ''); fs.mkdirSync(CACHE, { recursive: true });
const PW = process.env.PW || '/opt/node-tools/node_modules/playwright/index.mjs';
const SITE = { bakr: ['01_Prime_'], thalitha: ['03_Terce_'], sadisa: ['06_Sext_'], tasi3a: ['09_None_'], ghouroub: ['11_Vespers_'], noum: ['12_Compline_'], nos_layl_1: ['Midnight_'], nos_layl_2: ['Midnight_'], nos_layl_3: ['Midnight_'], setar: ['Viel_'] };
const ent = s => s.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const strip = s => ent(s.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' '));
const norm = s => strip(s).replace(/[ً-ْـٰ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, 'ء').replace(/[^ء-ي\s]/g, ' ').replace(/\s+/g, ' ').trim();
const words = s => norm(s).split(' ').filter(Boolean);
function pageWords(key) {
  const f = path.join(CACHE, key + '.html'); if (!fs.existsSync(f)) { const r = spawnSync('curl', ['-sL', '-m', '60', '-o', f, `https://st-takla.org/Agpeya/Agbeya_${key}.html`]); if (r.status) throw new Error('curl ' + key); }
  let h = new TextDecoder('windows-1256').decode(fs.readFileSync(f)); const i = h.indexOf('<h1'); h = h.slice(i < 0 ? 0 : i).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<table[\s\S]*?<\/table>|<!--[\s\S]*?-->/gi, '');
  return words(h);
}
async function dumpHours() {
  const { chromium } = await import(PW); const { serve } = await import('./serve.mjs');
  const srv = await serve(8803), b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium' }), p = await b.newPage();
  await p.addInitScript(() => localStorage.setItem('rafeeq_onboarded', '1')); await p.goto('http://localhost:8803/index.html'); await p.waitForTimeout(2500);
  const H = await p.evaluate(() => JSON.parse(JSON.stringify(window.__k.HOURS))); await b.close(); srv.close(); return H;
}
function blocks(h) { const o = [];
  const add = (id, title, text) => { if (Array.isArray(text) && text.length) o.push({ id, title, text: text.join(' ') }); };
  Object.entries(h.parts || {}).forEach(([k, g]) => (g.items || []).forEach(it => add(`${k}/${it.id}`, it.title, it.text)));
  (h.specialOpening || []).forEach(it => add('special/' + it.id, it.title, it.text));
  ((h.opening || {}).items || []).forEach(it => add('opening/' + it.id, it.title, it.text));
  ((h.recurring || {}).items || []).forEach(it => add('recurring/' + it.id, it.title, it.text));
  if (h.closing && h.closing.lines) add('closing', h.closing.title, h.closing.lines);
  return o; }
/* محاذاة شبه عامة: بداية ثابتة عند مرساة، ونهاية حرة */
function align(A, S, i0) { const W = Math.min(S.length - i0, Math.ceil(A.length * 1.4) + 12), n = A.length;
  let prev = new Int32Array(W + 1); for (let j = 0; j <= W; j++) prev[j] = j; const bt = []; // costs rows
  const rows = [prev]; for (let i = 1; i <= n; i++) { const cur = new Int32Array(W + 1); cur[0] = i; for (let j = 1; j <= W; j++) { const c = A[i - 1] === S[i0 + j - 1] ? 0 : 1; cur[j] = Math.min(prev[j - 1] + c, prev[j] + 1, cur[j - 1] + 1); } rows.push(cur); prev = cur; }
  let bj = 0; for (let j = 0; j <= W; j++) if (prev[j] < prev[bj]) bj = j;
  const ops = []; let i = n, j = bj; while (i > 0 || j > 0) { const c = rows[i][j];
    if (i > 0 && j > 0 && c === rows[i - 1][j - 1] + (A[i - 1] === S[i0 + j - 1] ? 0 : 1)) { if (A[i - 1] !== S[i0 + j - 1]) ops.push(['sub', A[i - 1], S[i0 + j - 1], i - 1, i0 + j - 1]); i--; j--; }
    else if (i > 0 && c === rows[i - 1][j] + 1) { ops.push(['app-only', A[i - 1], '', i - 1, i0 + j]); i--; } else { ops.push(['site-only', '', S[i0 + j - 1], i, i0 + j - 1]); j--; } }
  return { cost: prev[bj], len: bj, ops: ops.reverse() }; }
function locate(A, S) { let best = null; const K = Math.min(3, A.length);
  const starts = new Set(); for (let off = 0; off + K <= A.length && off < 40; off += 3) { const key = A.slice(off, off + K).join(' ');
    for (let i = 0; i + K <= S.length; i++) if (S[i] === A[off] && S.slice(i, i + K).join(' ') === key) starts.add(Math.max(0, i - off)); if (starts.size) break; }
  for (const i0 of [...starts].slice(0, 25)) { const r = align(A, S, i0); if (!best || r.cost < best.cost) best = { ...r, i0 }; } return best; }
const H = await dumpHours(), rep = { hours: {}, summary: { blocks: 0, exact: 0, minor: 0, major: 0, unlocated: 0 } };
const cache = {}, ALLP = ['01_Prime_', '03_Terce_', '06_Sext_', '09_None_', '11_Vespers_', '12_Compline_', 'Midnight_', 'Viel_'];
const pw = k => cache[k] || (cache[k] = pageWords(k));
for (const [key, h] of Object.entries(H)) { const keys = SITE[key]; if (!keys) continue; const S = pw(keys[0]); rep.hours[key] = [];
  for (const b of blocks(h)) { const A = words(b.text); rep.summary.blocks++; if (A.length < 3) continue; let r = locate(A, S), pg = keys[0];
    /* الصلوات المشتركة (تسبحة الملائكة، التحليل…) تُذكر كاملة في صفحات بعينها فقط: نجرّب كل الصفحات ونأخذ الأقرب */
    if (!r || r.cost / A.length > 0.06) for (const k of ALLP) { const q = locate(A, pw(k)); if (q && (!r || q.cost < r.cost)) { r = q; pg = k; } }
    if (!r) { rep.summary.unlocated++; rep.hours[key].push({ id: b.id, title: b.title, status: 'unlocated', words: A.length }); continue; }
    const ratio = r.cost / A.length; if (!r.cost) { rep.summary.exact++; continue; } (ratio < 0.06 ? rep.summary.minor++ : rep.summary.major++);
    const ctx = r.ops.slice(0, 12).map(o => o[0] + ': «' + (o[1] || '') + '» ↔ «' + (o[2] || '') + '»');
    rep.hours[key].push({ id: b.id, title: b.title, page: pg, cost: r.cost, words: A.length, ratio: +ratio.toFixed(3), ops: r.ops.map(o => ({ k: o[0], app: o[1], site: o[2], at: o[3], sat: o[4], ctxA: A.slice(Math.max(0, o[3] - 5), o[3] + 4).join(' '), ctxS: (pw(pg)).slice(Math.max(0, o[4] - 5), o[4] + 4).join(' ') })), preview: ctx }); } }
const s = rep.summary; console.log(`كتل: ${s.blocks} | مطابقة تمامًا: ${s.exact} | فروق صغيرة (<٦٪): ${s.minor} | فروق كبيرة: ${s.major} | لم تُعثر على موضعها في الموقع: ${s.unlocated}`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(rep, null, 1));
