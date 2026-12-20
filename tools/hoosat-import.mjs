#!/usr/bin/env node
/* يستورد الهوسات الأربعة من تطبيق «الخولاجي» (ملف content-psl.txt: ps-004 / ps-006 / ps-008 / ps-012) إلى content/hymns/hoos_*.json:
   كل مقطع = سطر قبطي معرَّب (T:) ثم ترجمته العربية (a:) بعرض كامل، فيظهر القبطي بحروف عربية والعربي معًا في الألحان والخلوة.
   الاستخدام: node tools/hoosat-import.mjs <مسار مجلد khulagi> */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), kh = process.argv[2];
if (!kh) { console.error('مرّر مسار مجلد khulagi'); process.exit(1); }
const txt = readFileSync(join(kh, 'content-psl.txt'), 'utf8');
const H = [
  ['ps-004', 'hoos_1', 'الهوس الأول — توتي أفهوس', 'حينئذ سبح موسى (خروج ١٥)', ['هوس', 'خروج', 'عبور البحر', 'تسبيح', 'نجاة']],
  ['ps-006', 'hoos_2', 'الهوس الثاني — أوؤنه إيفول', 'اشكروا الرب (مزمور ١٣٥)', ['هوس', 'شكر', 'رحمة', 'تسبيح']],
  ['ps-008', 'hoos_3', 'الهوس الثالث — إك إزماروؤت', 'مبارك أنت — تسبحة الثلاثة فتية', ['هوس', 'فتية', 'نار', 'بركة', 'تسبيح']],
  ['ps-012', 'hoos_4', 'الهوس الرابع — إزمو إبشويس إيفول', 'سبحوا الرب من السموات (مزمور ١٤٨–١٥٠)', ['هوس', 'تسبيح', 'خليقة', 'هلليلويا']],
];
const clean = s => s.replace(/\s+/g, ' ').replace(/\s*:\s*$/, '').trim();
const order = JSON.parse(readFileSync(join(root, 'content/hymns/_order.json'), 'utf8'));
for (const [ps, id, title, sub, tags] of H) {
  const sec = txt.split(/^## /m).find(s => s.startsWith(ps + ' '));
  if (!sec) throw new Error('غير موجود ' + ps);
  const body = sec.split('\n').slice(1).join('\n'), lines = [];
  for (const b of body.split(/\n\s*\n/)) {
    const T = (b.match(/^[tT]:\s*(.+)$/m) || [])[1], A = [...b.matchAll(/^a:\s*(.+)$/gm)].map(m => m[1]).join(' ');
    if (!A) continue;
    lines.push(T ? `${clean(T)} |\n~${clean(A)} |` : `~${clean(A)} |`);
  }
  const j = { id, kind: 'هوس', title, sub, src: { name: 'تطبيق «الخولاجي» (منقول فيه من موقع الأنبا تكلا) — القبطي معرَّبًا بحروف عربية مع ترجمته العربية' }, review: { status: 'needs-review', note: 'مسوّدة منقولة من تطبيق الخولاجي (مصدرها موقع الأنبا تكلا) وتحتاج مراجعة؛ كل مقطع سطران: القبطي معرَّبًا ثم العربية' }, tags, lines };
  writeFileSync(join(root, 'content/hymns', id + '.json'), JSON.stringify(j, null, 2) + '\n');
  if (!order.includes(id)) order.push(id);
  console.log(id, lines.length, 'مقطعًا');
}
writeFileSync(join(root, 'content/hymns/_order.json'), JSON.stringify(order));
