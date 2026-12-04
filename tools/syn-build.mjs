#!/usr/bin/env node
// يبني src/data-synData.js من سنكسار موقع الأنبا تكلا (٣٦٦ يومًا، كل التذكارات بنصوصها) ويُبقي «الأعياد المتنقلة» من البيانات الحالية.
// الاستخدام: node tools/syn-build.mjs [--cache DIR]   (يحتاج وصولًا لـ st-takla.org؛ الصفحات تُخزَّن في DIR فلا تُجلب مرتين)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { spawnSync } from 'node:child_process';
const argv = process.argv.slice(2), CACHE = argv.includes('--cache') ? argv[argv.indexOf('--cache') + 1] : '/tmp/syn-takla-cache';
fs.mkdirSync(CACHE, { recursive: true });
const BASE = 'https://st-takla.org/Full-Free-Coptic-Books/Synaxarium-or-Synaxarion/';
const MONTHS = ['01-Toot', '02-Babah', '03-Hatoor', '04-Keyahk', '05-Topah', '06-Amsheer', '07-Baramhat', '08-Bermodah', '09-Bashans', '10-Bawoonah', '11-Abeeb', '12-Mesraa', '13-Nasea'];
const CM = ['توت', 'بابه', 'هاتور', 'كيهك', 'طوبة', 'أمشير', 'برمهات', 'برمودة', 'بشنس', 'بؤونة', 'أبيب', 'مسرى', 'النسيء'];
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const ent = s => s.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const txt = s => ent(s.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/[‎‏‪-‮]/g, '').replace(/\s+/g, ' ').replace(/\s+([،؛.:!؟])/g, '$1').trim();
const STOP = /^(أيام شهر|تقصير الرابط|الكتاب المقدس \(\+)/;
function parseDay(html) {
  const i = html.indexOf('<h1'); html = html.slice(i < 0 ? 0 : i)
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<table[\s\S]*?<\/table>|<!--[\s\S]*?-->/gi, '');
  const out = [], notes = []; let cur = null, tail = false; const re = /<h2[^>]*>([\s\S]*?)<\/h2>|<p\b[^>]*>([\s\S]*?)<\/p>/gi; let m;
  while ((m = re.exec(html))) {
    if (m[1] !== undefined) { if (tail) continue; const t = txt(m[1]).replace(/\s*\(\s*\d+\s+[^()]*\)\s*$/, '').trim(); cur = t ? { t, p: [] } : null; if (cur) out.push(cur); continue; }
    const t = txt(m[2]); if (!t) continue;
    if (/^(أيام شهر|تقصير الرابط)/.test(t)) { tail = true; continue; }
    if (/^الكتاب المقدس \(\+/.test(t)) { tail = true; cur = null; continue; }
    if (tail) { if (/^\(\d+\)/.test(t)) notes.push(t); continue; }
    if (cur) cur.p.push(t);
  }
  notes.forEach(n => { const k = n.match(/^\((\d+)\)/)[1], e = out.find(x => x.p.some(p => p.includes('(' + k + ')'))) || out[out.length - 1]; if (e) e.p.push(n); });
  return out;
}
function get(u, f) {
  if (fs.existsSync(f)) return fs.readFileSync(f);
  for (let t = 0; t < 4; t++) { const r = spawnSync('curl', ['-sL', '-m', '40', '-w', '%{http_code}', '-o', f + '.tmp', u]); const c = r.stdout.toString();
    if (c === '200') { fs.renameSync(f + '.tmp', f); return fs.readFileSync(f); } if (c === '404') return null; spawnSync('sleep', [String(1 + t)]); }
  return null;
}
const old = fs.readdirSync(root).find(f => /^data-synData\..*\.js$/.test(f)), ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, old), 'utf8'), ctx);
const O = JSON.parse(ctx.window.__RF_DATA.synData);
const m = [], miss = []; let ents = 0;
MONTHS.forEach((mn, mi) => { const days = []; for (let d = 1; d <= (mi === 12 ? 6 : 30); d++) {
  const dd = String(d).padStart(2, '0'), b = get(`${BASE}${mn}/${dd}-${mn.slice(3)}.html`, path.join(CACHE, `${mn}_${dd}.html`));
  const E = b ? parseDay(new TextDecoder('windows-1256').decode(b)) : [];
  if (!E.length) { miss.push(`${d} ${CM[mi]}`); days.push(O.m[mi].d[d - 1] || { h: [], p: [] }); continue; }
  ents += E.length; days.push({ h: E.map(x => x.t), n: E.map(x => x.p.length), p: E.flatMap(x => x.p) }); } m.push({ n: CM[mi], d: days }); });
const S = { v: 2, src: { title: 'السنكسار القبطي', pub: 'نصوص موقع الأنبا تكلا (st-takla.org) — مكتبة الكتب القبطية: كتاب السنكسار القبطي', note: 'النص منقول من موقع الأنبا تكلا ويضم تذكارات أكثر من النسخة السابقة؛ للتحقق راجع الموقع أو الكتاب المطبوع' }, m, mov: O.mov };
fs.writeFileSync(path.join(root, 'src/data-synData.js'), 'window.__RF_DATA=window.__RF_DATA||{};window.__RF_DATA["synData"]=' + JSON.stringify(JSON.stringify(S)) + ';\n');
console.log(`أيام: ${m.reduce((a, x) => a + x.d.length, 0)} | تذكارات: ${ents} | أيام بلا صفحة (بقيت بيانات قديمة): ${miss.length ? miss.join('، ') : 'لا شيء'} | حجم: ${(fs.statSync(path.join(root, 'src/data-synData.js')).size / 1024).toFixed(0)}KB`);
