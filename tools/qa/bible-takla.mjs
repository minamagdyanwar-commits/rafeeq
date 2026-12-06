// نص الكتاب المقدس في التطبيق مقابل موقع الأنبا تكلا (كل الأسفار ٧٦ سفرًا): يجلب كل إصحاح (يُخزَّن)، يطابق آية بآية، ويصنّف الفروق:
//   glued (كلمتان لاصقتان في التطبيق)، split (كلمة مفصولة خطأ)، sub (فرق حرف/حرفين)، other.
// node tools/qa/bible-takla.mjs [--cache DIR] [--out report.json] [--books 1,2,…] [--conc 6]
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import zlib from 'node:zlib'; import { spawn } from 'node:child_process';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const CACHE = opt('--cache', '/tmp/bible-takla-cache'), OUT = opt('--out', ''), CONC = +opt('--conc', 6), ONLY = opt('--books', '') ? opt('--books', '').split(',').map(Number) : null;
fs.mkdirSync(CACHE, { recursive: true });
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '../..');
const bf = fs.readdirSync(root).find(f => /^data-bibleData\.[0-9a-f]{10}\.js$/.test(f)), ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(root, bf), 'utf8'), ctx);
const BK = JSON.parse(zlib.gunzipSync(Buffer.from(ctx.window.__RF_DATA.bibleData, 'base64')).toString()).books;
const ent = s => s.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const clean = s => ent(s.replace(/<[^>]+>/g, ' ')).replace(/[‎‏‪-‮]/g, '').replace(/\s+/g, ' ').trim();
const run = (u, f) => new Promise(res => { const c = spawn('curl', ['-sL', '-m', '90', '-w', '%{http_code}', '-o', f + '.tmp', u]); let o = ''; c.stdout.on('data', d => o += d); c.on('close', () => res(o)); });
async function get(b, c) { const f = path.join(CACHE, `${b}_${c}.html`); if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  for (let t = 0; t < 4; t++) { const code = await run(`https://st-takla.org/Bibles/BibleSearch/showChapter.php?book=${b}&chapter=${c}`, f); if (code === '200') { fs.renameSync(f + '.tmp', f); return fs.readFileSync(f, 'utf8'); } await new Promise(r => setTimeout(r, 1200 * (t + 1))); } return null; }
function parse(html) { const m = {}; const re = /data-usfm="[A-Za-z0-9]+\.\d+\.(\d+)">([\s\S]*?)<\/div>/g; let x; while ((x = re.exec(html))) { const v = +x[1]; if (!m[v]) m[v] = clean(x[2]); } return m; }
const jobs = []; BK.forEach((b, bi) => { if (ONLY && !ONLY.includes(bi + 1)) return; for (let c = 1; c <= b.c.length; c++) jobs.push([bi, c]); });
const site = {}; let k = 0, fetched = 0, missing = [];
await Promise.all(Array.from({ length: CONC }, async () => { while (k < jobs.length) { const [bi, c] = jobs[k++]; const h = await get(bi + 1, c); if (!h) { missing.push(`${bi + 1}:${c}`); continue; } site[`${bi}:${c}`] = parse(h); if (++fetched % 100 === 0) console.error('fetched', fetched, '/', jobs.length); } }));
/* تطبيع للمقارنة: بلا تشكيل/تطويل/علامات ترقيم؛ ويبقى الإملاء كما هو */
const N = s => s.replace(/[ً-ْـٰۖ-ۭ]/g, '').replace(/[«»"“”‘’.,،؛:!؟?()\[\]\-–—…]/g, ' ').replace(/\s+/g, ' ').trim();
const lite = s => N(s).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, 'ء');
const rep = { glued: [], split: [], sub: [], other: [], missingVerse: [], missingChapter: missing, same: 0, versesChecked: 0 };
for (const [key, S] of Object.entries(site)) { const [bi, c] = key.split(':').map(Number), A = BK[bi].c[c - 1];
  for (let v = 1; v <= A.length; v++) { const a = A[v - 1], s = S[v]; if (s == null) { rep.missingVerse.push(`${bi}:${c}:${v}`); continue; } rep.versesChecked++;
    const na = N(a), ns = N(s); if (na === ns) { rep.same++; continue; }
    const la = lite(a), ls = lite(s); if (la === ls) { rep.sub.push({ id: `${bi}:${c}:${v}`, kind: 'ortho', app: na, site: ns }); continue; }
    const wa = na.split(' '), ws = ns.split(' '), wl = ls.split(' '), wal = la.split(' ');
    /* لصق: كلمة في التطبيق = كلمتان متجاورتان في الموقع */
    const sset = new Set(wl); let kind = 'other'; const gl = []; wal.forEach((w, i) => { if (!sset.has(w)) for (let j = 0; j + 1 < wl.length; j++) if (wl[j] + wl[j + 1] === w) { gl.push([wa[i], wl[j] + ' ' + wl[j + 1]]); break; } });
    const aset = new Set(wal); const sp = []; wl.forEach((w, j) => { if (!aset.has(w)) for (let i = 0; i + 1 < wal.length; i++) if (wal[i] + wal[i + 1] === w) { sp.push([wa[i] + ' ' + wa[i + 1], ws[j]]); break; } });
    const o = { id: `${bi}:${c}:${v}`, app: na, site: ns }; if (gl.length) { o.glued = gl; rep.glued.push(o); } else if (sp.length) { o.split = sp; rep.split.push(o); } else rep.other.push(o); } }
console.log(`إصحاحات مجلوبة: ${fetched}/${jobs.length} (ناقص ${missing.length}) | آيات مفحوصة: ${rep.versesChecked} | مطابقة تامة: ${rep.same} | فرق إملائي فقط (همزة/ياء/تاء): ${rep.sub.length} | كلمات لاصقة: ${rep.glued.length} | كلمات مفصولة: ${rep.split.length} | فروق أخرى: ${rep.other.length} | آيات غائبة في الموقع: ${rep.missingVerse.length}`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(rep));
