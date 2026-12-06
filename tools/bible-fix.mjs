#!/usr/bin/env node
// يصحّح نص الكتاب المقدس في التطبيق على نص موقع الأنبا تكلا: كلمات لاصقة، همزات مفقودة/خاطئة، أخطاء كتابة نادرة (حرف/حرفان)؛
// ولا يمسّ فروق الطبعة (إضافات/حذف كلمات، «لكي» مقابل «ل»...). يكتب tools/qa/bible-fixes.json (سجل كل تعديل) و src/data-bibleData.js.
// الاستخدام: node tools/bible-fix.mjs --base <data-bibleData الأصلي> [--cache DIR] [--dry]
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import zlib from 'node:zlib';
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; }, DRY = argv.includes('--dry');
const CACHE = opt('--cache', '/tmp/bible-takla-cache');
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const BASE = opt('--base', ''), bf = fs.readdirSync(root).find(f => /^data-bibleData\.[0-9a-f]{10}\.js$/.test(f)), ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(BASE || path.join(root, bf), 'utf8'), ctx); // --base: ملف البيانات الأصلي قبل التصحيح (ليبقى السجل كاملًا عند إعادة التشغيل)
const DATA = JSON.parse(zlib.gunzipSync(Buffer.from(ctx.window.__RF_DATA.bibleData, 'base64')).toString()), BK = DATA.books;
const ent = s => s.replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
const clean = s => ent(s.replace(/<[^>]+>/g, ' ')).replace(/[‎‏‪-‮]/g, '').replace(/\s+/g, ' ').trim();
const parse = html => { const m = {}; const re = /data-usfm="[A-Za-z0-9]+\.\d+\.(\d+)">([\s\S]*?)<\/div>/g; let x; while ((x = re.exec(html))) { const v = +x[1]; if (!m[v]) m[v] = clean(x[2]); } return m; };
const DIAC = /[ً-ْـٰۖ-ۭ]/g, LET = /[ء-يً-ْـٰ]+/g;
const strip = s => s.replace(DIAC, '');
const lite = s => strip(s).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, 'ء');
const HA = s => strip(s).replace(/[أإآٱ]/g, 'ا');
const site = {}; for (let bi = 0; bi < BK.length; bi++) for (let c = 1; c <= BK[bi].c.length; c++) { const f = path.join(CACHE, `${bi + 1}_${c}.html`); if (fs.existsSync(f)) site[`${bi}:${c}`] = parse(fs.readFileSync(f, 'utf8')); }
/* تكرار الكلمات في النصّين (لتمييز الخطأ النادر عن صيغة الطبعة) */
const fa = {}, fs_ = {}; for (const [k, S] of Object.entries(site)) { const [bi, c] = k.split(':').map(Number); BK[bi].c[c - 1].forEach(v => (v.match(LET) || []).forEach(w => { w = strip(w); fa[w] = (fa[w] || 0) + 1; })); Object.values(S).forEach(v => (v.match(LET) || []).forEach(w => { w = strip(w); fs_[w] = (fs_[w] || 0) + 1; })); }
const SKIP_PAIRS = new Set(['الآب>الأب', 'أخذ>آخذ', 'أكل>آكل', 'أثره>آثره', 'أثر>إثر', 'فإما>فأما', 'أخذه>آخذه', 'الأخذ>الآخذ', 'أحشائه>أحشاءه', 'آخر>أخر', 'الخطاة>الخطأة', 'والخطاة>والخطأة', 'التاريخ>التأريخ', 'أنطاكية>إنطاكية', 'ملأ>ملإ', 'أن>آن', 'السنة>ألسنة']);
const YA_OK = new Set(['لكى>لكي', 'الثانى>الثاني', 'وهى>وهي', 'التعدى>التعدي']);
const TYPO_OK = new Set(['ولمل>ولما', 'لإئبراهيم>لإبراهيم', 'السايع>السابع', 'سينين>سنين', 'الذهبو>الذهب', 'ابرهيم>إبراهيم', 'فصاعد>فصاعدا', 'مردكاي>مردخاي', 'نساوهم>نساؤهم', 'وزرية>وذرية', 'راوف>رؤوف', 'العدواة>العداوة', 'المتهزئ>المستهزئ', 'الارجون>الأرجوان', 'بابكاء>بالبكاء', 'الابرئاء>الأبرياء', 'عل>على', 'دلك>ذلك', 'السؤ>السوء', 'ليهود>لليهود', 'عبروه>عبروا', 'تجاوزا>تجاوزوا', 'أدركوا>أدركهم', 'خطانا>خطئنا', 'اخواتنا>إخوتنا']); // أخطاء كتابة واضحة (مراجعة يدوية)
const GLUE_SKIP = new Set(['خمسمئة']); // تُراجَع يدويًا
const SPLIT_OK = new Set(['0:47:9', '16:10:9', '24:10:14', '26:14:11', '30:4:16', '32:34:8', '48:14:8', '49:14:21', '49:15:20']); // فصل خاطئ في التطبيق (التحقق يدوي)
const ed = (p, q) => { let e = Array.from({ length: q.length + 1 }, (_, k) => k); for (let m = 1; m <= p.length; m++) { let pr = e[0]; e[0] = m; for (let k = 1; k <= q.length; k++) { const t = e[k]; e[k] = Math.min(e[k] + 1, e[k - 1] + 1, pr + (p[m - 1] === q[k - 1] ? 0 : 1)); pr = t; } } return e[q.length]; };
const log = [], stats = { glued: 0, split: 0, hamza: 0, ya: 0, typo: 0, skippedHamzaRemoval: 0, skippedOther: 0, verses: 0 };
for (const [key, S] of Object.entries(site)) { const [bi, c] = key.split(':').map(Number); const A = BK[bi].c[c - 1];
  for (let v = 1; v <= A.length; v++) { const raw = A[v - 1], sraw = S[v]; if (sraw == null) continue;
    const at = raw.match(LET) || [], st = (sraw.match(LET) || []).map(strip); if (!at.length || !st.length) continue;
    /* محاذاة الكلمات */
    const n = at.length, m = st.length, al = at.map(w => lite(w)), sl = st.map(lite);
    const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(1e9)), P = Array.from({ length: n + 1 }, () => new Array(m + 1)); D[0][0] = 0;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const d = D[i][j]; if (d >= 1e9) continue;
      const up = (i2, j2, c2, op) => { if (D[i2][j2] > d + c2) { D[i2][j2] = d + c2; P[i2][j2] = [i, j, op]; } };
      if (i < n && j < m) up(i + 1, j + 1, al[i] === sl[j] ? 0 : (ed(al[i], sl[j]) <= 2 ? 1 : 2.5), 'pair');
      if (i < n && j + 1 < m && al[i] === sl[j] + sl[j + 1]) up(i + 1, j + 2, 0.3, 'glue');
      if (i + 1 < n && j < m && al[i] + al[i + 1] === sl[j]) up(i + 2, j + 1, 0.3, 'split');
      if (i < n) up(i + 1, j, 1.5, 'del'); if (j < m) up(i, j + 1, 1.5, 'ins'); }
    const ops = []; { let i = n, j = m; while (i > 0 || j > 0) { const [pi, pj, op] = P[i][j]; ops.push([op, pi, pj, i, j]); i = pi; j = pj; } ops.reverse(); }
    const rep = {}; const why = []; /* index → نص بديل للكلمة */
    for (const [op, pi, pj] of ops) {
      if (op === 'glue') { if (GLUE_SKIP.has(at[pi])) continue; rep[pi] = st[pj] + ' ' + st[pj + 1]; stats.glued++; why.push('glued ' + at[pi] + '→' + rep[pi]); }
      else if (op === 'split') { if (SPLIT_OK.has(`${bi}:${c}:${v}`)) { rep[pi] = '\u0000'; rep[pi + 1] = null; rep[pi] = st[pj]; rep['d' + (pi + 1)] = 1; stats.split++; why.push('split ' + at[pi] + ' ' + at[pi + 1] + '→' + st[pj]); } }
      else if (op === 'pair') { const a = strip(at[pi]), b = st[pj]; if (a === b) continue; const k = a + '>' + b;
        if (lite(a) === lite(b)) { /* فرق همزة/ياء/تاء فقط */
          if (SKIP_PAIRS.has(k)) continue;
          if (HA(a) === HA(b)) { const hasHa = x => /[أإآ]/.test(x); if (hasHa(a) && !hasHa(b)) { stats.skippedHamzaRemoval++; continue; } rep[pi] = b; stats.hamza++; why.push('hamza ' + k); }
          else if (YA_OK.has(k)) { rep[pi] = b; stats.ya++; why.push('ya ' + k); } else stats.skippedOther++; }
        else if (TYPO_OK.has(k)) { rep[pi] = b; stats.typo++; why.push('typo ' + k); } } }
    if (!why.length) continue;
    /* إعادة بناء الآية: استبدال الكلمات مع الإبقاء على علامات الترقيم والمسافات */
    let idx = 0; const out = raw.replace(LET, w => { const i = idx++; if (rep['d' + i]) return ''; return rep[i] != null ? rep[i] : w; }).replace(/ {2,}/g, ' ').replace(/\s+([،؛.:!؟])/g, '$1');
    if (out !== raw) { stats.verses++; log.push({ id: `${bi}:${c}:${v}`, from: raw, to: out, why }); A[v - 1] = out; } } }
/* كلمات لاصقة اكتُشفت بالفحص الإحصائي (لا يغطيها نص الموقع المطابق) — مراجعة يدوية: [معرّف الآية, الكلمة اللاصقة, الصواب] */
for (const [id, from, to] of [['19:6:11', 'بهذاالكلام', 'بهذا الكلام'], ['31:6:70', 'فيالظلمة', 'في الظلمة'], ['48:9:25', 'انطيوكسالذي', 'أنطيوخس الذي']]) { const [b, c, v] = id.split(':').map(Number), t = BK[b].c[c - 1][v - 1]; if (t.includes(from)) { const o = t.replace(from, to); log.push({ id, from: t, to: o, why: ['manual ' + from + '→' + to] }); BK[b].c[c - 1][v - 1] = o; stats.glued++; stats.verses++; } }
console.log(JSON.stringify(stats));
if (!DRY) { fs.writeFileSync(path.join(root, 'tools/qa/bible-fixes.json'), JSON.stringify(log, null, 0));
  const gz = zlib.gzipSync(JSON.stringify(DATA), { level: 9 }).toString('base64'); fs.writeFileSync(path.join(root, 'src/data-bibleData.js'), 'window.__RF_DATA=window.__RF_DATA||{};window.__RF_DATA["bibleData"]=' + JSON.stringify(gz) + ';\n'); console.log('كُتب src/data-bibleData.js و tools/qa/bible-fixes.json'); }
else fs.writeFileSync('/tmp/bible-fixes-dry.json', JSON.stringify(log));
