#!/usr/bin/env node
/* يجمع قراءات اليوم من avabishoy.com/katamaras (المصدر الأول للقراءات) إلى tools/qa/.site-cache/days-<سنة>.json
   الاستخدام: node tools/qa/site-scrape.mjs [سنة=2027] [--only 2027-01-03,...]  — الموقع Blazor فلا يُجمع إلا بمتصفح. */
import { writeFileSync, existsSync, readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = await import('/opt/node-tools/node_modules/playwright/index.mjs');
const dir = join(dirname(fileURLToPath(import.meta.url)), '.site-cache'); mkdirSync(dir, { recursive: true });
const year = +(process.argv[2] && /^\d+$/.test(process.argv[2]) ? process.argv[2] : 2027);
const onlyA = process.argv.indexOf('--only'), only = onlyA > 0 ? process.argv[onlyA + 1].split(',') : null;
const out = join(dir, `days-${year}.json`); const res = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
const jd = (y, m, d) => { const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045; };
const coptic = (y, m, d) => { const c = jd(y, m, d) - 1825030, yr = Math.floor((4 * c + 1463) / 1461), doy = c - Math.floor(1461 * (yr - 1) / 4); return { month: Math.floor(doy / 30) + 1, day: doy % 30 + 1 }; };
const MNN = { 'توت': 1, 'بابه': 2, 'هاتور': 3, 'كيهك': 4, 'طوبه': 5, 'طوبة': 5, 'امشير': 6, 'أمشير': 6, 'برمهات': 7, 'برمودة': 8, 'برموده': 8, 'بشنس': 9, 'بؤونة': 10, 'بؤونه': 10, 'ابيب': 11, 'أبيب': 11, 'مسرى': 12, 'نسئ': 13, 'نسيء': 13 };
const dates = []; for (let m = 1; m <= 12; m++) for (let d = 1; d <= new Date(year, m, 0).getDate(); d++) { const k = `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; if ((!only || only.includes(k)) && !res[k]) dates.push(k); }
console.log('مطلوب', dates.length);
const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const W = 4; let done = 0;
async function worker(id) {
  const p = await (await br.newContext()).newPage(); await p.route(/googletagmanager|cloudflareinsights|fonts\.g/, r => r.abort());
  await p.goto('https://avabishoy.com/katamaras/', { waitUntil: 'networkidle', timeout: 90000 });
  if (year !== 2027) { await p.fill('input[name="model.Year"]', String(year)); await p.keyboard.press('Enter'); await p.waitForTimeout(2000); }
  while (dates.length) {
    const k = dates.shift(); if (!k) break; const [, m, d] = k.split('-').map(Number);
    try {
      await p.selectOption('select[name="model.Month"]', String(m)); await p.waitForTimeout(500);
      await p.selectOption('select[name="model.Day"]', String(d));
      let t = '', ok = false; const exp = coptic(year, m, d);
      for (let i = 0; i < 40 && !ok; i++) {
        await p.waitForTimeout(400);
        const sv = await p.evaluate(() => [document.querySelector('select[name="model.CopticDay"]').value, document.querySelector('select[name="model.CopticMonth"]').value]);
        if (+sv[0] !== exp.day || +sv[1] !== exp.month) continue;
        t = await p.evaluate(() => { const b = document.body.innerText, i = b.indexOf('مصدر القطمارس'); return i < 0 ? '' : b.slice(i); });
        const T = t.match(/اليوم\s*:\s*(\d+)\s+(\S+)/), sun = new Date(year, m - 1, d).getDay() === 0 && /(?:الاحد|الأحد)\s+\S+\s+من\s+(?:ال)?شهر/.test(t.slice(0, 2500));
        ok = t.length > 1500 && (sun || (T && +T[1] === exp.day && MNN[T[2]] === exp.month));
      }
      if (!ok) { res[k] = null; console.log('لم يتحقق', k); continue; }
      res[k] = t;
    } catch (e) { console.log('فشل', k, e.message.slice(0, 80)); dates.push(k); await p.waitForTimeout(2000); }
    if (++done % 20 === 0) { writeFileSync(out, JSON.stringify(res)); console.log('تم', done); }
  }
}
await Promise.all(Array.from({ length: W }, (_, i) => worker(i)));
writeFileSync(out, JSON.stringify(res)); console.log('انتهى', Object.keys(res).length); await br.close(); process.exit(0);
