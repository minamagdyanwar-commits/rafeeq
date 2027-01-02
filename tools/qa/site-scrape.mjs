#!/usr/bin/env node
/* يجمع قراءات avabishoy.com/katamaras (المصدر الأول للقراءات) إلى tools/qa/.site-cache/coptic.json
   بالتاريخ القبطي لأن الموقع (Blazor) يحسب مقابله الميلادي بنفسه. المفتاح: "السنة/شهر-يوم" ويُخزَّن {wd, text}.
   المرحلة أ: السنة القبطية ١٧٤٣ كلها. المرحلة ب: سنوات لاحقة للأيام التي وقعت أحدًا (لنسخة أيام الأسبوع) وللأحاد الناقصة (شهر×أسبوع).
   الاستخدام: node tools/qa/site-scrape.mjs */
import { writeFileSync, existsSync, readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = await import('/opt/node-tools/node_modules/playwright/index.mjs');
const dir = join(dirname(fileURLToPath(import.meta.url)), '.site-cache'); mkdirSync(dir, { recursive: true });
const out = join(dir, 'coptic.json'); const res = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
const MNN = { 'توت': 1, 'بابه': 2, 'هاتور': 3, 'كيهك': 4, 'طوبه': 5, 'طوبة': 5, 'امشير': 6, 'أمشير': 6, 'برمهات': 7, 'برمودة': 8, 'برموده': 8, 'بشنس': 9, 'بؤونة': 10, 'بؤونه': 10, 'ابيب': 11, 'أبيب': 11, 'مسرى': 12, 'نسئ': 13, 'نسيء': 13 };
const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
async function mk() { const p = await (await br.newContext()).newPage(); await p.route(/googletagmanager|cloudflareinsights|fonts\.g/, r => r.abort()); await p.goto('https://avabishoy.com/katamaras/', { waitUntil: 'networkidle', timeout: 90000 }); p.year = 1743; return p; }
async function get(p, y, m, d) {
  if (p.year !== y) { await p.fill('input[name="model.CopticYear"]', String(y)); await p.keyboard.press('Enter'); await p.waitForTimeout(1500); p.year = y; }
  await p.selectOption('select[name="model.CopticMonth"]', String(m)); await p.waitForTimeout(400);
  await p.selectOption('select[name="model.CopticDay"]', String(d));
  for (let i = 0; i < (+process.env.WAITN || 40); i++) {
    await p.waitForTimeout(400);
    const r = await p.evaluate(() => { const b = document.body.innerText, i = b.indexOf('مصدر القطمارس'), j = b.indexOf('‹'); return { t: i < 0 ? '' : b.slice(i), wd: j < 0 ? '' : (b.slice(j + 1, j + 30).trim().split('\n')[0] || ''), sy: document.querySelector('input[name="model.CopticYear"]').value, sd: document.querySelector('select[name="model.CopticDay"]').value, sm: document.querySelector('select[name="model.CopticMonth"]').value }; });
    if (+r.sd !== d || +r.sm !== m || +r.sy !== y || r.t.length < 1500) continue;
    const T = r.t.match(/اليوم\s*:\s*(\d+)\s+(\S+)/), S = r.t.slice(0, 2500).match(/(?:الاحد|الأحد)\s+(\S+)\s+من\s+(?:ال)?شهر\s+(\S+)/), sun = /الاحد|الأحد/.test(r.wd);
    const sig = r.t.slice(0, 900);
    if (sun ? (S && MNN[S[2]] === m) : T ? (+T[1] === d && MNN[T[2]] === m) : sig !== p.lastSig) { p.lastSig = sig; return { wd: r.wd, sun, text: r.t }; }
  }
  return null;
}
async function run(tasks, W = +process.env.WORKERS || 4) {
  let done = 0; const q = tasks.slice();
  await Promise.all(Array.from({ length: W }, async () => { const p = await mk(); while (q.length) { const [y, m, d] = q.shift(), k = `${y}/${m}-${d}`; if (res[k]) continue; let v = null; try { v = await get(p, y, m, d); } catch (e) { } if (v) res[k] = v; else console.log('لم يتحقق', k); if (++done % 25 === 0) { writeFileSync(out, JSON.stringify(res)); console.log('تم', done, '/', tasks.length); } } }));
  writeFileSync(out, JSON.stringify(res));
}
const A = []; for (let m = 1; m <= 13; m++) for (let d = 1; d <= (m === 13 ? 5 : 30); d++) A.push([1743, m, d]);
if (process.env.TASKS) { await run(JSON.parse(readFileSync(process.env.TASKS, 'utf8')), +process.env.WORKERS || 2); console.log('مهام منفذة', Object.keys(res).length); await br.close(); process.exit(0); }
await run(A); if (process.env.PHASE === 'A') { console.log('أ فقط', Object.keys(res).length); await br.close(); process.exit(0); }
/* ب */
const have = k => res[k];
const B = [];
for (let m = 1; m <= 12; m++) for (let n = 1; n <= 5; n++) {
  const days = n === 5 ? [29, 30] : Array.from({ length: 7 }, (_, i) => (n - 1) * 7 + 1 + i);
  if (!Object.entries(res).some(([k, v]) => v.sun && k.startsWith(`${k.split('/')[0]}/${m}-`) && days.includes(+k.split('-')[1]))) for (let y = 1744; y <= 1750; y++) for (const d of days) B.push([y, m, d]);
}
for (let m = 1; m <= 13; m++) for (let d = 1; d <= (m === 13 ? 5 : 30); d++) if (res[`1743/${m}-${d}`]?.sun || !res[`1743/${m}-${d}`]) for (const y of [1744, 1745, 1746]) B.push([y, m, d]);
console.log('المرحلة ب:', B.length);
/* نكتفي بمحاولة كل (شهر،يوم،سنة) حتى نجد ما نحتاجه */
const needSun = new Set(), needWk = new Set();
for (let m = 1; m <= 12; m++) for (let n = 1; n <= 5; n++) needSun.add(`${m}-${n}`);
const wk = (m, d) => Object.keys(res).some(k => k.endsWith(`/${m}-${d}`) && !res[k].sun);
const sunKey = (k) => { const [y, md] = k.split('/'); const [m, d] = md.split('-').map(Number); return `${m}-${Math.min(Math.ceil(d / 7), 5)}`; };
Object.entries(res).forEach(([k, v]) => v.sun && needSun.delete(sunKey(k)));
const p2 = await mk();
for (let y = 1744; y <= 1750 && (needSun.size || true); y++) {
  const T = [];
  for (let m = 1; m <= 13; m++) for (let d = 1; d <= (m === 13 ? 5 : 30); d++) { const k = `${y}/${m}-${d}`; if (!wk(m, d) || (m <= 12 && needSun.has(`${m}-${Math.min(Math.ceil(d / 7), 5)}`))) T.push([y, m, d]); }
  if (!T.length) break; console.log('سنة', y, 'مهام', T.length); await run(T);
  Object.entries(res).forEach(([k, v]) => v.sun && needSun.delete(sunKey(k)));
}
console.log('انتهى', Object.keys(res).length, 'ناقص أحاد:', [...needSun].join(' ')); await br.close(); process.exit(0);
