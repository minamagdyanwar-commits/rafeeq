#!/usr/bin/env node
/* يجمع قراءات avabishoy.com/katamaras (المصدر الأول للقراءات) إلى tools/qa/.site-cache/coptic.json
   الموقع (Blazor) يحسب التاريخ الميلادي بنفسه، فنعتمد الصفحة فقط إذا طابق تاريخها الميلادي والقبطي ما نتوقعه
   (وثبت نصها في قراءتين متتاليتين) — هذا يمنع التقاط صفحة قديمة. المفتاح "السنة/شهر-يوم" ⇐ {g:[سنة,شهر,يوم], sun, text}.
   الأوضاع: (بلا معاملات) السنة القبطية ١٧٤٣ كلها ثم بدائل أيام الأحاد والأيام الناقصة من سنوات أخرى ثم أحاد الأسبوع الخامس.
   متغيرات: WORKERS (افتراضي 2)، WAITN (عدد مرات الانتظار، افتراضي 60). */
import { writeFileSync, existsSync, readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = await import('/opt/node-tools/node_modules/playwright/index.mjs');
const dir = join(dirname(fileURLToPath(import.meta.url)), '.site-cache'); mkdirSync(dir, { recursive: true });
const out = join(dir, 'coptic.json'); const res = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
const jd = (y, m, d) => { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; };
export const copt = (y, m, d) => { const c = jd(y, m, d) - 1825030; const yr = Math.floor((4 * c + 1463) / 1461), doy = c - (365 * (yr - 1) + Math.floor(yr / 4)); return { year: yr, month: Math.floor(doy / 30) + 1, day: (doy % 30) + 1 }; };
const greg = {}; for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2040, 0, 1); t += 864e5) { const D = new Date(t), c = copt(D.getUTCFullYear(), D.getUTCMonth() + 1, D.getUTCDate()); greg[`${c.year}/${c.month}-${c.day}`] = [D.getUTCFullYear(), D.getUTCMonth() + 1, D.getUTCDate(), D.getUTCDay()]; }
const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
async function mk() { const p = await (await br.newContext()).newPage(); await p.route(/googletagmanager|cloudflareinsights|fonts\.g/, r => r.abort()); await p.goto('https://avabishoy.com/katamaras/', { waitUntil: 'networkidle', timeout: 90000 }); p.year = 1743; return p; }
const snap = p => p.evaluate(() => { const g = n => document.querySelector('select[name="' + n + '"]')?.value, b = document.body.innerText, i = b.indexOf('مصدر القطمارس'); return { t: i < 0 ? '' : b.slice(i), gy: +document.querySelector('input[name="model.Year"]')?.value, gm: +g('model.Month'), gd: +g('model.Day'), cy: +document.querySelector('input[name="model.CopticYear"]')?.value, cm: +g('model.CopticMonth'), cd: +g('model.CopticDay') }; });
async function get(p, y, m, d) {
  const G = greg[`${y}/${m}-${d}`]; if (!G) return null;
  if (p.year !== y) { await p.fill('input[name="model.CopticYear"]', String(y)); await p.keyboard.press('Enter'); await p.waitForTimeout(2000); p.year = y; }
  await p.selectOption('select[name="model.CopticMonth"]', String(m)); await p.waitForTimeout(600);
  await p.selectOption('select[name="model.CopticDay"]', String(d));
  let prev = null;
  for (let i = 0; i < (+process.env.WAITN || 60); i++) {
    await p.waitForTimeout(500);
    const r = await snap(p);
    const ok = r.cy === y && r.cm === m && r.cd === d && r.gy === G[0] && r.gm === G[1] && r.gd === G[2] && r.t.length > 1500;
    if (ok && prev === r.t) return { g: G.slice(0, 3), sun: G[3] === 0, text: r.t };
    prev = ok ? r.t : null;
    if (i === 20 && !ok) { await p.selectOption('select[name="model.CopticDay"]', String(d)).catch(() => { }); }
  }
  return null;
}
async function run(tasks, W = +process.env.WORKERS || 2) {
  let done = 0; const q = tasks.filter(([y, m, d]) => !res[`${y}/${m}-${d}`]);
  await Promise.all(Array.from({ length: W }, async () => { const p = await mk(); while (q.length) { const [y, m, d] = q.shift(), k = `${y}/${m}-${d}`; let v = null; try { v = await get(p, y, m, d); } catch (e) { } if (v) res[k] = v; else console.log('لم يتحقق', k); if (++done % 20 === 0) { writeFileSync(out, JSON.stringify(res)); console.log('تم', done); } } }));
  writeFileSync(out, JSON.stringify(res));
}
const valid = k => { const v = res[k]; const G = greg[k]; return v && v.g && G && v.g[0] === G[0] && v.g[1] === G[1] && v.g[2] === G[2]; };
for (const k of Object.keys(res)) if (!valid(k)) delete res[k]; /* أي صفحة قديمة الشكل أو بلا تاريخ تُعاد */
const days = []; for (let m = 1; m <= 13; m++) for (let d = 1; d <= (m === 13 ? 6 : 30); d++) days.push([m, d]);
const A = days.filter(([m, d]) => greg[`1743/${m}-${d}`]).map(([m, d]) => [1743, m, d]);
await run(A);
/* بدائل لأيام الأسبوع: لكل يوم قبطي لم يُجمع له صفحة «غير أحد» نبحث سنة يقع فيها غير أحد */
const wk = (m, d) => Object.keys(res).some(k => k.endsWith(`/${m}-${d}`) && !res[k].sun);
for (let y = 1744; y <= 1750; y++) { const T = days.filter(([m, d]) => !wk(m, d) && greg[`${y}/${m}-${d}`] && !greg[`${y}/${m}-${d}`][3] === false ? false : !wk(m, d) && greg[`${y}/${m}-${d}`] && greg[`${y}/${m}-${d}`][3] !== 0).map(([m, d]) => [y, m, d]); if (!T.length) continue; console.log('بدائل', y, T.length); await run(T); }
/* أحاد الأسبوع الخامس (يوم ٢٩ أو ٣٠) */
const sunN = (m, n) => Object.entries(res).some(([k, v]) => v.sun && (([mm, dd]) => +mm === m && Math.min(Math.ceil(+dd / 7), 5) === n)(k.split('/')[1].split('-')));
for (let y = 1744; y <= 1751; y++) { const T = []; for (let m = 1; m <= 12; m++) for (const d of [29, 30]) { const G = greg[`${y}/${m}-${d}`]; if (G && G[3] === 0 && !sunN(m, 5)) T.push([y, m, d]); } if (T.length) { console.log('أحد خامس', y, T.length); await run(T); } }
const missing = []; for (let m = 1; m <= 12; m++) for (let n = 1; n <= 5; n++) if (!sunN(m, n)) missing.push(`${m}-${n}`);
console.log('انتهى', Object.keys(res).length, 'أحاد ناقصة:', missing.join(' '), '· أيام بلا صفحة أسبوع:', days.filter(([m, d]) => !wk(m, d)).map(x => x.join('-')).join(' '));
await br.close(); process.exit(0);
