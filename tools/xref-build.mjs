#!/usr/bin/env node
// يبني src/data-xrData.js — الشواهد المقابلة لكل آية — من بيانات «الكتاب المقدس بالشواهد» في موقع الأنبا تكلا
// (مصدرها openbible.info، ترخيص CC-BY، مرتبة بأصوات القرّاء). الاستخدام: node tools/xref-build.mjs [--cache DIR] [--min 5] [--top 8]
// الصيغة: { "<gid الآية>": "<gid الشاهد base36>[.<عدد الآيات base36>],…" } مرتبة من الأعلى تصويتًا؛ ثم gzip→base64.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import zlib from 'node:zlib'; import { spawnSync } from 'node:child_process';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const CACHE = opt('--cache', '/tmp/xref-takla-cache'), MIN = +opt('--min', 5), TOP = +opt('--top', 8); fs.mkdirSync(CACHE, { recursive: true });
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const B = 'https://st-takla.org/Bibles/BibleProjectPro_V2.41/Bible_Sidebar/tabs/bible_cross_reference/files/';
const get = (u, f) => { if (fs.existsSync(f) && fs.statSync(f).size > 20) return fs.readFileSync(f, 'utf8'); for (let t = 0; t < 4; t++) { const r = spawnSync('curl', ['-sL', '-m', '90', '-w', '%{http_code}', '-o', f + '.tmp', u]); if (r.stdout.toString() === '200') { fs.renameSync(f + '.tmp', f); return fs.readFileSync(f, 'utf8'); } spawnSync('sleep', [String(1 + t)]); } throw new Error('fetch ' + u); };
const books = JSON.parse(get(B + 'xref_books.php', path.join(CACHE, '_books.json'))), ord = Object.values(books).sort((a, b) => a.order - b.order), abbr = {}; ord.forEach((x, i) => abbr[x.ar_abb] = i);
const bf = fs.readdirSync(root).find(f => /^data-bibleData\.[0-9a-f]{10}\.js$/.test(f)), ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, bf), 'utf8'), ctx);
const cnt = JSON.parse(zlib.gunzipSync(Buffer.from(ctx.window.__RF_DATA.bibleData, 'base64')).toString()).books.map(b => b.c.map(c => c.length));
if (cnt.length !== ord.length) throw new Error('عدد الأسفار مختلف: ' + cnt.length + ' ≠ ' + ord.length);
const base = []; let g = 0; cnt.forEach(b => { const r = []; b.forEach(n => { r.push(g); g += n; }); base.push(r); });
const gid = (a, c, v) => { const bi = abbr[a]; if (bi == null) return -1; c = +c; v = +v; if (!cnt[bi][c - 1] || v < 1 || v > cnt[bi][c - 1]) return -1; return base[bi][c - 1] + v - 1; };
const P = s => { const m = s.split('-'), A = m[0].split('.'); return { a: A[0], c: A[1], v: A[2], e: m[1] ? m[1].split('.') : null }; };
const out = {}; let verses = 0, pairs = 0, ranges = 0, unres = 0, tot = 0;
for (const x of ord) { if (x.en_abb === 'Ps151') continue; const j = JSON.parse(get(`${B}xref_data.php?lang=ar&book=${x.en_abb}`, path.join(CACHE, x.en_abb + '.json')));
  for (const [k, l] of Object.entries(j)) { const s = P(k), sg = gid(s.a, s.c, s.v); if (sg < 0) continue; const it = [];
    for (const [t, w] of l) { tot++; if (w < MIN) continue; const r = P(t), tg = gid(r.a, r.c, r.v); if (tg < 0) { unres++; continue; } if (tg === sg) continue;
      let n = 1; if (r.e && r.e[0] === r.a && r.e[1] === r.c) { const eg = gid(r.e[0], r.e[1], r.e[2]); if (eg >= tg && eg - tg < 40) n = eg - tg + 1; } it.push([tg, n, w]); }
    it.sort((a, b) => b[2] - a[2]); const top = it.slice(0, TOP); if (top.length) { out[sg] = top.map(t => t[0].toString(36) + (t[1] > 1 ? '.' + t[1].toString(36) : '')).join(','); verses++; pairs += top.length; ranges += top.filter(t => t[1] > 1).length; } } }
const gz = zlib.gzipSync(JSON.stringify(out), { level: 9 }).toString('base64');
fs.writeFileSync(path.join(root, 'src/data-xrData.js'), 'window.__RF_DATA=window.__RF_DATA||{};window.__RF_DATA["xrData"]=' + JSON.stringify(gz) + ';\n');
console.log(`مصدر: ${tot} إحالة | آيات لها شواهد: ${verses} | شواهد محفوظة: ${pairs} (منها نطاقات ${ranges}) | غير قابلة للحل: ${unres} | حد أدنى للأصوات ${MIN}، أعلى ${TOP} لكل آية | ${(gz.length / 1024).toFixed(0)}KB`);
