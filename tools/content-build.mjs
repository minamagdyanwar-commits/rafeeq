#!/usr/bin/env node
/* يحوّل content/journeys/*.json إلى src/data-journeys.js (يُستدعى تلقائيًا من tools/build.mjs).
   - الترتيب من content/journeys/_order.json (يحدد ترتيب الظهور داخل كل تصنيف).
   - لكل رحلة: id,title,short,icon,sub,cat,labels[3],stages,days[{title,ref,s1,s2,s3,question,task}], و(اختياري) sync/season/stageAt،
     و src (المصدر) و review {status: draft|needs-review|reviewed, note}.
   - التحقق: ٧ حقول لكل يوم، المراجع غير فارغة، ووجود المراحل. الفشل يوقف البناء. */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bibleJourneys } from './bible-journeys.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'content/journeys');
const order = JSON.parse(readFileSync(join(dir, '_order.json'), 'utf8'));
const errs = [], out = {}, stat = { reviewed: 0, 'needs-review': 0, draft: 0 };
for (const id of order) {
  const f = join(dir, id + '.json');
  if (!existsSync(f)) { errs.push(`${id}: ملف مفقود`); continue; }
  const j = JSON.parse(readFileSync(f, 'utf8'));
  if (j.id !== id) errs.push(`${id}: id غير مطابق لاسم الملف`);
  for (const k of ['title', 'short', 'icon', 'sub', 'cat', 'labels', 'stages', 'days']) if (j[k] == null) errs.push(`${id}: حقل ناقص ${k}`);
  if (!Array.isArray(j.labels) || j.labels.length !== 3) errs.push(`${id}: labels لازم ٣`);
  if (!j.stages || j.stages.length < 4) errs.push(`${id}: stages لازم ٤ على الأقل (رحلة المحطات بصفة لكل محطة تزيد عن ٤)`);
  if (j.stageAt && j.stageAt.length !== j.days.length) errs.push(`${id}: stageAt لا يطابق عدد الأيام`);
  if (j.stageAt && j.stages && j.stageAt.some(x => !Number.isInteger(x) || x < 0 || x >= j.stages.length)) errs.push(`${id}: stageAt خارج نطاق المراحل`);
  j.days.forEach((d, i) => {
    if (!d.title) errs.push(`${id} يوم ${i + 1}: بدون عنوان`);
    if (d.ref == null) errs.push(`${id} يوم ${i + 1}: بدون ref`);
    if (!d.question || !d.task) errs.push(`${id} يوم ${i + 1}: سؤال/مهمة ناقصة`);
  });
  const st = (j.review && j.review.status) || 'draft'; stat[st] = (stat[st] || 0) + 1;
  const o = { id: j.id, title: j.title, short: j.short, icon: j.icon, sub: j.sub, cat: j.cat, labels: j.labels, stages: j.stages };
  for (const k of Object.keys(j)) if (!(k in o) && !['days', 'review'].includes(k)) o[k] = j[k];
  o.days = j.days.map(d => { const a = [d.title, d.ref, d.s1 || '', d.s2 || '', d.s3 || '', d.question, d.task]; if (d.quote || d.bookPages) a.push(d.quote ? { q: d.quote.text, p: d.quote.page, c: d.quote.chapter || '', f: d.quote.file || '', b: d.quote.book || null } : null); if (d.bookPages) a.push({ id: d.bookPages.id, from: d.bookPages.from, to: d.bookPages.to }); return a; });
  { // ترتيب الاقتباسات: صفحات الكتاب الواحد تصاعدية (الرحلة تتبع ترتيب الكتاب)
    const last = {};
    const seenFile = {}; j.days.forEach((d, i) => { if (!d.quote) return; const bk = (d.quote.book && d.quote.book.title) || (j.book && j.book.title) || ''; const fk = bk + '|' + (d.quote.file || ''); if (d.quote.file && !seenFile[fk] && last[bk] != null) { seenFile[fk] = 1; last[bk] = null; } seenFile[fk] = 1; if (last[bk] != null && d.quote.page < last[bk]) errs.push(`${id} يوم ${i + 1}: الصفحة ${d.quote.page} أقدم من السابقة ${last[bk]} (ترتيب الكتاب)`); last[bk] = d.quote.page; });
  }
  if (j.book || j.days.some(d => d.quote)) { if (j.book && !j.book.title) errs.push(`${id}: book.title ناقص`); j.days.forEach((d, i) => { if (!d.quote || !d.quote.text || !d.quote.page) errs.push(`${id} يوم ${i + 1}: رحلة كتاب بلا اقتباس/صفحة`); }); }
  out[id] = o;
}
/* رحلات «محطات الوصايا والوعود» (حسب الأسفار وحسب الموضوعات) تُولَّد من content/bible-notes — انظر tools/bible-journeys.mjs */
{ const gen = bibleJourneys(root, errs); let n = 0; for (const [id, j] of Object.entries(gen)) { if (out[id]) errs.push(`${id}: معرّف رحلة مكرر`); delete j.review; out[id] = j; n++; stat.draft++; } console.log(`رحلات المحطات المولّدة: ${n}`); }
/* نصوص الكتب المنقولة (content/books/*.json) → src/data-books.js (window.__bookText)؛ ويُتحقق أن كل صفحة تشير إليها أيام الرحلات موجودة */
{
  const bd = join(root, 'content/books'), books = {};
  if (existsSync(bd)) for (const f of readdirSync(bd)) {
    if (!f.endsWith('.json')) continue;
    const b = JSON.parse(readFileSync(join(bd, f), 'utf8'));
    for (const k of ['id', 'title', 'pages']) if (b[k] == null) errs.push(`كتاب ${f}: حقل ناقص ${k}`);
    books[b.id] = b;
  }
  for (const id of order) {
    const j = JSON.parse(readFileSync(join(dir, id + '.json'), 'utf8'));
    j.days.forEach((d, i) => { if (!d.bookPages) return; const b = books[d.bookPages.id]; if (!b) { errs.push(`${id} يوم ${i + 1}: كتاب غير موجود ${d.bookPages.id}`); return; } for (let p = d.bookPages.from; p <= d.bookPages.to; p++) if (!b.pages[String(p)]) errs.push(`${id} يوم ${i + 1}: صفحة ${p} غير منقولة في ${d.bookPages.id}`); });
  }
  const bb = `/* مُولَّد من content/books/*.json بواسطة tools/content-build.mjs — لا تعدّل هذا الملف يدويًا. */\n(function () {\n  "use strict";\n  window.__bookText = ${JSON.stringify(books)};\n})();\n`;
  const bt = join(root, 'src/data-books.js');
  if (!existsSync(bt) || readFileSync(bt, 'utf8') !== bb) writeFileSync(bt, bb);
}
if (errs.length) { console.error('أخطاء المحتوى:\n' + errs.join('\n')); process.exit(1); }
const body = `/* مُولَّد من content/journeys/*.json بواسطة tools/content-build.mjs — لا تعدّل هذا الملف يدويًا. */
(function () {
  "use strict";
  var D = ${JSON.stringify(out)};
  var P = (window.__progData = window.__progData || {});
  Object.keys(D).forEach(function (k) { P[k] = D[k]; });
})();
`;
mkdirSync(join(root, 'src'), { recursive: true });
const target = join(root, 'src/data-journeys.js');
if (!existsSync(target) || readFileSync(target, 'utf8') !== body) writeFileSync(target, body);
console.log(`المحتوى: ${order.length} رحلة · مراجَع ${stat.reviewed} · يحتاج مراجعة ${stat['needs-review']} · مسوّدة ${stat.draft}`);

/* ---------- الألحان والتماجيد: content/hymns/*.json → src/data-hymns.js (window.__hymns) ---------- */
{
  const hd = join(root, 'content/hymns'), herrs = [], list = [];
  for (const id of JSON.parse(readFileSync(join(hd, '_order.json'), 'utf8'))) {
    const f = join(hd, id + '.json');
    if (!existsSync(f)) { herrs.push(`${id}: ملف مفقود`); continue; }
    const j = JSON.parse(readFileSync(f, 'utf8'));
    if (j.id !== id) herrs.push(`${id}: id غير مطابق`);
    for (const k of ['kind', 'title', 'src', 'lines']) if (j[k] == null) herrs.push(`${id}: حقل ناقص ${k}`);
    if (!j.src || !j.src.name) herrs.push(`${id}: المصدر ناقص`);
    if (!Array.isArray(j.lines) || !j.lines.length || j.lines.some(l => typeof l !== 'string' || !l.trim())) herrs.push(`${id}: أسطر غير صالحة`);
    if (j.season != null && !(Array.isArray(j.season) && j.season.every(x => typeof x === 'string'))) herrs.push(`${id}: season يجب أن تكون مصفوفة نصوص`);
    /* فاصل «|» داخل السطر = موضع انقسام العمودين (يمين | شمال)؛ «نص |» (يمين فقط) = سطر بعرض كامل؛ بادئة «~» = سطر ترجمة (أخفّ لونًا).
       تُحذف العلامات من النص وتُحفظ في h.brk[السطر] = عدد كلمات العمود الأيمن (أو -١ للعرض الكامل) وh.trl[السطر] = ١ */
    const brkMap = {}, trlMap = {}, brkLines = { brk: brkMap, trl: trlMap, lines: (Array.isArray(j.lines) ? j.lines : []).map(st => st.split('\n').map(l => {
      let tr = false; if (l.startsWith('~')) { tr = true; l = l.slice(1).trimStart(); }
      const m = l.split('|');
      if (m.length > 2) { herrs.push(`${id}: أكثر من فاصل | في سطر`); return l; }
      if (m.length === 1) { if (!tr) return l; const c0 = l.replace(/\s+/g, ' ').trim(); trlMap[c0] = 1; return c0; }
      const a = m[0].trim(), b = m[1].trim(), c = (a + ' ' + b).replace(/\s+/g, ' ').trim();
      brkMap[c] = b ? a.split(/\s+/).length : -1; if (tr) trlMap[c] = 1; return c;
    }).join('\n')) };
    list.push({ id: j.id, kind: j.kind, title: j.title, sub: j.sub || '', src: j.src, review: j.review || null, refrain: Array.isArray(j.refrain) ? j.refrain : null, season: Array.isArray(j.season) ? j.season : null, tags: Array.isArray(j.tags) ? j.tags : [], occasion: j.occasion || '', khalwa: j.khalwa !== false, lines: brkLines.lines, brk: brkLines.brk, trl: brkLines.trl });
  }
  if (herrs.length) { console.error('أخطاء الألحان:\n' + herrs.join('\n')); process.exit(1); }
  const hb = `/* مُولَّد من content/hymns/*.json بواسطة tools/content-build.mjs — لا تعدّل هذا الملف يدويًا. */\n(function () {\n  "use strict";\n  window.__hymns = ${JSON.stringify(list)};\n})();\n`;
  const ht = join(root, 'src/data-hymns.js');
  if (!existsSync(ht) || readFileSync(ht, 'utf8') !== hb) writeFileSync(ht, hb);
  console.log(`الألحان: ${list.length}`);
}

/* ---------- أطلس الكتاب: content/atlas/*.json → src/data-atlas.js (window.__atlas) ----------
   التحقق: معرّفات فريدة، روابط الأسرة والنسب والخرائط تشير لعناصر موجودة، والإحداثيات داخل مجال الخرائط. */
{
  const ad = join(root, 'content/atlas'), aerrs = [];
  const rd = f => JSON.parse(readFileSync(join(ad, f + '.json'), 'utf8'));
  const pe = rd('people'), li = rd('lines'), geo = rd('geo'), pl = rd('places'), mp = rd('maps');
  const uniq = (arr, what) => { const s = new Set(); for (const x of arr) { if (s.has(x.id)) aerrs.push(`${what}: id مكرر ${x.id}`); s.add(x.id); } return s; };
  const pids = uniq(pe.people, 'شخصيات'), plids = uniq(pl.places, 'أماكن'); uniq(mp.maps, 'خرائط');
  const gids = new Set(pe.groups.map(g => g[0]));
  for (const p of pe.people) {
    for (const k of ['n', 'g', 't', 'd', 'r']) if (!p[k] || (Array.isArray(p[k]) && !p[k].length)) aerrs.push(`${p.id}: حقل ناقص ${k}`);
    if (!gids.has(p.g)) aerrs.push(`${p.id}: مجموعة غير معروفة ${p.g}`);
    for (const f of p.fam || []) if (f[2] && !pids.has(f[2])) aerrs.push(`${p.id}: قريب غير موجود ${f[2]}`);
  }
  for (const l of li.lines) for (const it of l.items) for (const k of ['id', 'woman_id']) if (it[k] && !pids.has(it[k])) aerrs.push(`${l.id}: ${it[k]} غير موجود`);
  for (const m of li.tribes.mothers) if (m.id && !pids.has(m.id)) aerrs.push(`tribes: ${m.id} غير موجود`);
  for (const p of pl.places) {
    if (!p.n || !p.d || !p.r || !p.r.length) aerrs.push(`${p.id}: حقل ناقص`);
    if (!Array.isArray(p.ll) || p.ll.length !== 2) aerrs.push(`${p.id}: إحداثيات غير صالحة`);
  }
  for (const m of mp.maps) {
    const [x0, y0, x1, y1] = m.vb, inside = ll => ll[0] >= x0 && ll[0] <= x1 && ll[1] >= y0 && ll[1] <= y1;
    const pt = r => Array.isArray(r) ? r : (pl.places.find(p => p.id === r) || {}).ll;
    for (const g of m.legs) for (const r of g.ids) { const ll = pt(r); if (!ll) aerrs.push(`${m.id}: مكان غير موجود ${r}`); else if (!inside(ll)) aerrs.push(`${m.id}: ${r} خارج حدود الخريطة`); }
    for (const r of m.pins) { if (!plids.has(r)) aerrs.push(`${m.id}: دبوس غير موجود ${r}`); else if (!inside(pt(r))) aerrs.push(`${m.id}: دبوس ${r} خارج حدود الخريطة`); }
  }
  if (aerrs.length) { console.error('أخطاء الأطلس:\n' + aerrs.join('\n')); process.exit(1); }
  const A = { groups: pe.groups, people: pe.people, lines: li.lines, tribes: li.tribes, geo, places: pl.places, maps: mp.maps };
  const ab = `/* مُولَّد من content/atlas/*.json بواسطة tools/content-build.mjs — لا تعدّل هذا الملف يدويًا. */\n(function () {\n  "use strict";\n  window.__atlas = ${JSON.stringify(A)};\n})();\n`;
  const at = join(root, 'src/data-atlas.js');
  if (!existsSync(at) || readFileSync(at, 'utf8') !== ab) writeFileSync(at, ab);
  console.log(`الأطلس: ${pe.people.length} شخصية · ${pl.places.length} مكانًا · ${mp.maps.length} خرائط · ${li.lines.length} سلاسل نسب`);
}

/* ---------- الكتاب المقدس الدراسي: content/study/*.json → src/data-study.js (window.__study) ----------
   أنواع الأقسام: parallel (أحداث بأعمدة نصوص متوازية)، collection (مجموعات آيات بحسب الموضوع)، life (ترتيب زمني لأحداث قسم آخر).
   التحقق هنا من البنية فقط؛ صحّة المراجع نفسها في tools/qa/study-refs.mjs. */
{
  const sd = join(root, 'content/study'), serrs = [], secs = [];
  const order = JSON.parse(readFileSync(join(sd, '_order.json'), 'utf8')), byId = {};
  for (const id of order) {
    const f = join(sd, id + '.json');
    if (!existsSync(f)) { serrs.push(`${id}: ملف مفقود`); continue; }
    const j = JSON.parse(readFileSync(f, 'utf8')); byId[id] = j;
    if (j.id !== id) serrs.push(`${id}: id غير مطابق`);
    for (const k of ['kind', 'title', 'sub', 'lead']) if (!j[k]) serrs.push(`${id}: حقل ناقص ${k}`);
    const ref = r => Array.isArray(r) && r.length && r.every(x => String(x).trim());
    if (j.kind === 'parallel') {
      const cats = new Set((j.cats || []).map(c => c[0])), ids = new Set();
      for (const e of j.events || []) {
        if (ids.has(e.id)) serrs.push(`${id}: id مكرر ${e.id}`); ids.add(e.id);
        if (!e.title) serrs.push(`${id}/${e.id}: بدون عنوان`);
        if (!cats.has(e.cat)) serrs.push(`${id}/${e.id}: تصنيف غير معروف ${e.cat}`);
        if (!Array.isArray(e.cols) || e.cols.length < 2) serrs.push(`${id}/${e.id}: أقل من عمودين`);
        const ks = new Set();
        for (const c of e.cols || []) { if (ks.has(c.k)) serrs.push(`${id}/${e.id}: عمود مكرر ${c.k}`); ks.add(c.k); if (!c.k || !c.l || !ref(c.r)) serrs.push(`${id}/${e.id}: عمود غير صالح ${c.k}`); }
      }
    } else if (j.kind === 'collection') {
      const ids = new Set();
      for (const c of j.collections || []) {
        if (ids.has(c.id)) serrs.push(`${id}: مجموعة مكررة ${c.id}`); ids.add(c.id);
        if (!c.title || !c.items || !c.items.length) serrs.push(`${id}/${c.id}: مجموعة فارغة`);
        for (const it of c.items || []) if (!it.t || !(typeof it.r === 'string' ? it.r.trim() : ref(it.r))) serrs.push(`${id}/${c.id}: عنصر غير صالح`);
      }
    } else if (j.kind !== 'life') serrs.push(`${id}: نوع غير معروف ${j.kind}`);
    secs.push(j);
  }
  for (const j of secs) if (j.kind === 'life') {
    const src = byId[j.from], have = new Set(((src && src.events) || []).map(e => e.id)), seen = new Set();
    if (!src) serrs.push(`${j.id}: قسم مصدر غير موجود ${j.from}`);
    for (const id of j.order || []) { if (!have.has(id)) serrs.push(`${j.id}: حدث غير موجود ${id}`); if (seen.has(id)) serrs.push(`${j.id}: حدث مكرر ${id}`); seen.add(id); }
    for (const id of have) if (!seen.has(id)) serrs.push(`${j.id}: الحدث ${id} غير مرتّب`);
  }
  if (serrs.length) { console.error('أخطاء الدراسة:\n' + serrs.join('\n')); process.exit(1); }
  const sb = `/* مُولَّد من content/study/*.json بواسطة tools/content-build.mjs — لا تعدّل هذا الملف يدويًا. */\n(function () {\n  "use strict";\n  window.__study = ${JSON.stringify({ sections: secs })};\n})();\n`;
  const st = join(root, 'src/data-study.js');
  if (!existsSync(st) || readFileSync(st, 'utf8') !== sb) writeFileSync(st, sb);
  const cnt = secs.map(j => j.kind === 'parallel' ? j.events.length : j.kind === 'collection' ? j.collections.length : j.order.length);
  console.log(`الدراسة: ${secs.length} أقسام (${secs.map((j, i) => j.id + ' ' + cnt[i]).join(' · ')})`);
}

/* ---------- وصايا ووعود الإصحاحات: content/bible-notes/*.json → src/data-bibleNotes.js (window.__bibleNotes) ----------
   الشكل: { book: فهرس السفر, chapters: { "رقم الإصحاح": { c:[{v:[من,إلى], do, d?}], p:[{v:[من,إلى], back}] } } }
   نص الآية يُؤخذ وقت العرض من نص الكتاب نفسه (لا يُكرَّر هنا)؛ d:1 = وصية مستنتجة لا نصًّا مباشرًا.
   التحقق هنا من البنية؛ وجود أرقام الآيات في السفر يتحقق منه tools/qa/bible-notes.mjs. */
{
  const bd = join(root, 'content/bible-notes'), errs = [], out = {};
  let nc = 0, np = 0, missWhy = 0;
  if (existsSync(bd)) for (const f of readdirSync(bd).filter(x => x.endsWith('.json') && !x.startsWith('_')).sort()) {
    const j = JSON.parse(readFileSync(join(bd, f), 'utf8'));
    if (!Number.isInteger(j.book) || j.book < 0 || j.book > 75) { errs.push(`${f}: فهرس السفر غير صالح`); continue; }
    if (out[j.book]) errs.push(`${f}: السفر ${j.book} مكرر`);
    const o = out[j.book] = {};
    for (const [ch, e] of Object.entries(j.chapters || {})) {
      if (!/^[1-9]\d*$/.test(ch)) { errs.push(`${f}: إصحاح غير صالح ${ch}`); continue; }
      const rng = (it, k, tag) => {
        const v = it.v;
        if (!Array.isArray(v) || v.length !== 2 || !v.every(Number.isInteger) || v[0] < 1 || v[1] < v[0]) errs.push(`${f} ${ch}/${tag}: مدى آيات غير صالح`);
        if (typeof it[k] !== 'string' || it[k].trim().length < 12) errs.push(`${f} ${ch}/${tag}: حقل ${k} ناقص`);
        if (it.why != null && (typeof it.why !== 'string' || it.why.trim().length < 20)) errs.push(`${f} ${ch}/${tag}: why قصير أو غير نصي`);
        if (it.why == null) missWhy++;
      };
      const rec = {};
      for (const it of e.c || []) { rng(it, 'do', 'c' + it.v); nc++; const o2 = it.d ? { v: it.v, do: it.do, d: 1 } : { v: it.v, do: it.do }; if (it.why) o2.why = it.why; (rec.c = rec.c || []).push(o2); }
      for (const it of e.p || []) { rng(it, 'back', 'p' + it.v); np++; const o2 = { v: it.v, back: it.back }; if (it.why) o2.why = it.why; (rec.p = rec.p || []).push(o2); }
      if (!rec.c && !rec.p) errs.push(`${f} ${ch}: إصحاح فارغ`);
      o[ch] = rec;
    }
  }
  if (errs.length) { console.error('أخطاء وصايا ووعود الإصحاحات:\n' + errs.join('\n')); process.exit(1); }
  const nb = `/* مُولَّد من content/bible-notes/*.json بواسطة tools/content-build.mjs — لا تعدّل هذا الملف يدويًا. */\n(function () {\n  "use strict";\n  window.__bibleNotes = ${JSON.stringify(out)};\n})();\n`;
  const nt = join(root, 'src/data-bibleNotes.js');
  if (!existsSync(nt) || readFileSync(nt, 'utf8') !== nb) writeFileSync(nt, nb);
  console.log(`وصايا ووعود الإصحاحات: ${Object.keys(out).length} سفر · ${nc} وصية · ${np} وعد · بلا «لماذا قيل؟»: ${missWhy}`);
}
