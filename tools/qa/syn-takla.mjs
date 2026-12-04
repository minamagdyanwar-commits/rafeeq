// يجلب السنكسار من موقع الأنبا تكلا ويقارنه بـ synData في التطبيق (عناوين التذكارات + نص كل يوم).
// الاستخدام: node tools/qa/syn-takla.mjs [--cache DIR] [--out report.json]
import fs from 'node:fs'; import { spawnSync } from 'node:child_process'; import path from 'node:path'; import vm from 'node:vm';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const CACHE = opt('--cache', '/tmp/syn-takla-cache'), OUT = opt('--out', '');
fs.mkdirSync(CACHE, { recursive: true });
const BASE = 'https://st-takla.org/Full-Free-Coptic-Books/Synaxarium-or-Synaxarion/';
const MONTHS = ['01-Toot', '02-Babah', '03-Hatoor', '04-Keyahk', '05-Topah', '06-Amsheer', '07-Baramhat', '08-Bermodah', '09-Bashans', '10-Bawoonah', '11-Abeeb', '12-Mesraa', '13-Nasea'];
const MN = ['توت', 'بابه', 'هاتور', 'كيهك', 'طوبة', 'أمشير', 'برمهات', 'برمودة', 'بشنس', 'بؤونة', 'أبيب', 'مسرى', 'النسئ'];
const file = fs.readdirSync('.').find(f => /^data-synData\..*\.js$/.test(f));
const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(file, 'utf8'), ctx);
const S = JSON.parse(ctx.window.__RF_DATA.synData);
const norm = s => (s || '').replace(/[ً-ْـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^ء-ي0-9\s]/g, ' ').replace(/\(\s*[0-9٠-٩]+\s*[^\)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
const tri = s => { const t = norm(s).replace(/ي/g, 'ي').replace(/[ؤئ]/g, 'ء').replace(/ء/g, '').replace(/\s/g, ''); const m = new Map(); for (let i = 0; i < t.length - 2; i++) m.set(t.slice(i, i + 3), 1); return m; };
const dice = (a, b) => { const A = tri(a), B = tri(b); if (!A.size || !B.size) return 0; let i = 0; A.forEach((_, k) => B.has(k) && i++); return 2 * i / (A.size + B.size); };
const words = s => norm(s).split(' ').filter(w => w.length > 1);
const sim = (a, b) => { const A = new Set(words(a)), B = new Set(words(b)); if (!A.size || !B.size) return 0; let i = 0; A.forEach(w => B.has(w) && i++); return i / Math.min(A.size, B.size); };
const dec = b => new TextDecoder('windows-1256').decode(b);
async function get(u, f) {
  if (fs.existsSync(f)) return fs.readFileSync(f);
  // curl بدل fetch: fetch في Node لا يمرّ عبر البروكسي (HTTPS_PROXY) في بيئة الفحص
  for (let t = 0; t < 4; t++) { const r = spawnSync('curl', ['-sL', '-m', '40', '-w', '%{http_code}', '-o', f + '.tmp', u]); const code = r.stdout.toString();
    if (code === '404') return null; if (code === '200') { fs.renameSync(f + '.tmp', f); return fs.readFileSync(f); } await new Promise(r => setTimeout(r, 800 * (t + 1))); }
  return null;
}
function parse(html) {
  const i = html.indexOf('<h1'), body = html.slice(i < 0 ? 0 : i).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
  const heads = [...body.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(m => m[1].replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
  const text = body.replace(/<[^>]+>/g, '\n').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  return { heads, text };
}
const jobs = []; MONTHS.forEach((m, mi) => { const n = mi === 12 ? 6 : 30; for (let d = 1; d <= n; d++) jobs.push({ mi, d }); });
const res = {}; let k = 0;
await Promise.all(Array.from({ length: 6 }, async () => { while (k < jobs.length) { const j = jobs[k++], dd = String(j.d).padStart(2, '0'), nm = MONTHS[j.mi].slice(3), u = `${BASE}${MONTHS[j.mi]}/${dd}-${nm}.html`;
  const b = await get(u, path.join(CACHE, `${MONTHS[j.mi]}_${dd}.html`)); res[`${j.mi}/${j.d}`] = b ? parse(dec(b)) : null; } }));
const rep = { missingPage: [], titleDiff: [], countDiff: [], textLow: [], siteOnly: [], ok: 0 };
jobs.forEach(({ mi, d }) => { const t = res[`${mi}/${d}`], a = S.m[mi] && S.m[mi].d[d - 1], id = `${d} ${MN[mi]}`;
  if (!t) { rep.missingPage.push(id); return; } if (!a) return;
  const ah = a.h || [], th = t.heads, ap = (a.p || []).join(' ');
  if (ah.length !== th.length) rep.countDiff.push({ id, app: ah, site: th });
  const unmatched = ah.filter(x => !th.some(y => dice(x, y) >= 0.5));
  const extra = th.filter(y => !ah.some(x => dice(x, y) >= 0.5)); if (extra.length) rep.siteOnly.push({ id, site: extra });
  if (unmatched.length) rep.titleDiff.push({ id, app: unmatched, site: th });
  const s = sim(ap, t.text); if (s < 0.7) rep.textLow.push({ id, sim: +s.toFixed(2) }); else if (!unmatched.length && ah.length === th.length) rep.ok++; });
console.log(`أيام: ${jobs.length} | بلا صفحة: ${rep.missingPage.length} | اختلاف عدد التذكارات: ${rep.countDiff.length} | عناوين لا تطابق: ${rep.titleDiff.length} | نص ضعيف التطابق: ${rep.textLow.length} | تذكارات في الموقع فقط (أيام): ${rep.siteOnly.length} | مطابق تمامًا: ${rep.ok}`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify(rep, null, 1));
