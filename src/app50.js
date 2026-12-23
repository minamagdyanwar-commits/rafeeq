/* v6.8.101 — «الألحان والتماجيد»: نصوص مرتّلة (تماجيد وإبصاليات) من content/hymns/*.json (window.__hymns).
   تظهر في البحث الموحّد (RF.search) وتُفتح في نافذة القراءة نفسها المستخدمة لليوم في الرحلات (#progDay) ليرث التصميم والألوان. */
(function () {
  'use strict';
  function F() { return window.__F || {}; }
  function all() { return window.__hymns || []; }
  function byId(id) { return all().filter(function (h) { return h.id === id; })[0]; }
  function esc(s) { return RF.esc(s); }
  /* مقطع مرتّل: لو للنص «مرد» (عمود يسار بلون مختلف) يُعرض في صفوف بعمودين: الجزء يمين والمرد شمال، وإلا فنص عادي */
  /* نص بلا مرد: كل سطر يُقسم نصفين (يمين | شمال) على أقرب مسافة لمنتصفه، فيظهر المقطع كجدول بعمودين؛
     ومقطع «القرار:» بلون المرد. بين المقاطع فاصل (✝) من app15.css. */
  function halves(l, brk) {
    var w = String(l).trim().split(/\s+/), k = brk && brk[w.join(' ')];
    if (k === -1) return [w.join(' '), '']; /* سطر بعرض كامل */
    if (k > 0 && k < w.length) return [w.slice(0, k).join(' '), w.slice(k).join(' ')]; /* فاصل صريح من content/hymns (|) */
    if (w.length < 4) return [w.join(' '), ''];
    var tot = w.join(' ').length, acc = 0, best = 1, bd = 1e9;
    for (var i = 0; i < w.length - 1; i++) { acc += w[i].length + (i ? 1 : 0); var d = Math.abs(acc - tot / 2); if (d < bd) { bd = d; best = i + 1; } }
    var a = w.slice(0, best).join(' '), b = w.slice(best).join(' ');
    return /^[()\d٠-٩*+\s]+$/.test(b) ? [w.join(' '), ''] : [a, b];
  }
  function two(t, brk, trl) {
    var ls = String(t).split('\n').map(function (x) { return x.trim(); }).filter(Boolean), ref = false;
    if (ls.length && /^(القرار|قرار)\s*:?$/.test(ls[0])) { ref = true; ls.shift(); }
    var c0 = ref ? 'hm-r' : 'hm-p';
    return '<div class="hm-st">' + (ref ? '<span class="hm-lab">القرار</span>' : '') + ls.map(function (l) {
      var h = halves(l, brk), c = c0 + (trl && trl[l.trim().replace(/\s+/g, ' ')] ? ' hm-tr' : '');
      return h[1] ? '<span class="' + c + '">' + esc(h[0]) + '</span><span class="' + c + '">' + esc(h[1]) + '</span>' : '<span class="' + c + ' hm-w">' + esc(h[0]) + '</span>';
    }).join('') + '</div>';
  }
  function stanza(h, t) {
    var rf = h && h.refrain;
    if (!rf || !rf.length) return two(t, h && h.brk, h && h.trl);
    var rows = [];
    String(t).split('\n').forEach(function (l) {
      var isR = rf.indexOf(l.trim()) > -1, last = rows[rows.length - 1];
      if (isR) { if (last && !last.r) last.r = l; else rows.push({ p: '', r: l }); }
      else rows.push({ p: l, r: '' });
    });
    return '<div class="hm-st">' + rows.map(function (r) { return '<span class="hm-p">' + esc(r.p) + '</span><span class="hm-r">' + esc(r.r) + '</span>'; }).join('') + '</div>';
  }
  window.__hymnStanza = stanza;
  function open(id) {
    var h = byId(id); if (!h) return;
    var el = document.getElementById('progDay');
    if (!el) { el = document.createElement('div'); el.id = 'progDay'; el.className = 'prg-day'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el); }
    var link = h.src.url ? '<a class="pd-open pd-book" href="' + esc(h.src.url) + '" target="_blank" rel="noopener">افتح الصفحة الأصلية</a>' : '';
    el.innerHTML = '<button type="button" class="pg-x" data-hmback="1" aria-label="رجوع">✕</button><div class="pd-c"><small>' + esc(h.kind) + (h.sub ? ' · ' + esc(h.sub) : '') + '</small><h2>' + esc(h.title) + '</h2>' + (window.__hymBar ? window.__hymBar(h) : '') +
      '<article class="pd-v pd-quote hm-text">' + h.lines.map(function (l) { return stanza(h, l); }).join('') + '<b>المصدر: ' + esc(h.src.name) + '</b>' + link + '</article>' +
      (h.review && h.review.note ? '<p class="hm-note">' + esc(h.review.note) + '</p>' : '') + '</div>';
    el.classList.add('prg-day'); el.classList.add('on'); el.scrollTop = 0;
  }
  function close() { var el = document.getElementById('progDay'); if (el) el.classList.remove('on'); }
  document.addEventListener('click', function (e) {
    var t = e.target; if (t && t.closest && t.closest('[data-hmback]')) close();
  });
  RF.search.register({
    id: 'hymns', title: 'الألحان والتماجيد', order: 66,
    run: function (q, nq, ctx) {
      var nm = F().norm, rows = [];
      if (!nm || nq.length < 2) return rows;
      all().forEach(function (h) {
        if (rows.length >= 8) return;
        if (nm(h.title + ' ' + h.kind + ' ' + h.sub).indexOf(nq) > -1) { rows.push({ go: 'hymns:' + h.id, title: h.title, sub: h.kind + (h.sub ? ' — ' + h.sub : '') }); return; }
        for (var i = 0; i < h.lines.length; i++) {
          if (nm(h.lines[i]).indexOf(nq) > -1) { rows.push({ go: 'hymns:' + h.id, title: h.title, sub: h.kind + ' — ' + ctx.snip(h.lines[i]) }); break; }
        }
      });
      return rows;
    },
    go: function (p) { open(p[1]); }
  });
  window.__hymnsUI = { open: open, close: close };
})();
