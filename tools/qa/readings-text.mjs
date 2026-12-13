#!/usr/bin/env node
/* حارس نصوص القراءات (src/app5.js): لا «سيمون» خارج أعمال ٨ (سيمون الساحر)؛ ولا كلمات ملتصقة/محرّفة معروفة سبق إصلاحها (انظر القائمة)،
   ولا تكرار «وَبَيْنَمَا وفيما». يخرج برمز ≠ 0 عند أي مخالفة. أضِف هنا أي خطأ جديد تكتشفه حتى لا يعود. */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const s = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../src/app5.js'), 'utf8'), T = '[\\u064B-\\u0652]*';
const BAD = ['جَمِيعِالْآلِهَةِ', 'أنتتضطهده', 'أنتيا سيد', 'هكذاهؤلاء', 'الْعَذِيَّ', 'خُلُويِي', 'الْمُعْثِلاَتُ', 'ولكيا يسوع', 'قميا بطرس', 'وَبَيْنَمَا وفيما', 'حماة سيمون'];
let bad = 0; const fail = m => { bad++; console.log('✗', m); };
BAD.forEach(b => { if (s.includes(b)) fail('نص محرّف عاد: ' + b); });
for (const m of s.matchAll(new RegExp('س' + T + 'ي' + T + 'م' + T + 'و' + T + 'ن' + T, 'g'))) {
  const lit = s.slice(Math.max(0, m.index - 1500), m.index + 1500).replace(/[\u064B-\u0652]/g, '');
  if (!/السحر|أعمال/.test(lit)) fail('«سيمون» خارج أعمال ٨: ' + s.slice(m.index - 20, m.index + 25).replace(/\n/g, ' '));
}
console.log(bad ? `FAIL ${bad}` : 'PASS'); process.exit(bad ? 1 : 0);
