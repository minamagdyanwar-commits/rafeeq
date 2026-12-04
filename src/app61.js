/* v6.43 — الكتابة باليد (قلم/Stylus) على صفحات كتب البابا شنوده داخل الرحلات، وتُحفظ على الجهاز.
   • كل صفحة كتاب (.bk-page[data-ink="<كتاب>|<رقم الصفحة>"]) أو مقتطف (.pd-quote[data-ink="q|<رحلة>|<يوم>"]) يعلوها لوح رسم شفاف.
   • الإحداثيات: س بالألف من عرض الصفحة، ص بالمئة من ارتفاع السطر (فتتبع الكتابةُ السطورَ إذا تغيّر الخط).
   • التخزين: rafeeq_ink_v1 (ضمن مخزن الحالة والنسخ الاحتياطي تلقائيًا) + تفضيلات الأداة rafeeq_ink_ui_v1.
   • القلم يكتب؛ الإصبع يمرّر الصفحة رأسيًا فقط (تمرير يدوي) أثناء وضع القلم؛ الفأرة تكتب. وضع القلم يعطّل كل إيماءات الصفحة (تقليب بالسحب، تظليل بالضغط المطوّل). أول لمسة قلم تشغّل الوضع تلقائيًا. */
(function () {
  'use strict';
  var KEY = 'rafeeq_ink_v1', UIK = 'rafeeq_ink_ui_v1', MAXB = 1500000, MAXS = 400;
  var RF = window.RF || {};
  var data = null, ui = null, hosts = [], ro = null, raf = 0, st = 0, last = null;
  function esc(s) { return RF.esc ? RF.esc(s) : String(s); }
  function load() {
    data = RF.jget ? RF.jget(KEY, null) : null; if (!data || !data.p) data = { v: 1, p: {} };
    ui = (RF.jget && RF.jget(UIK, null)) || {}; ui.on = ui.on ? 1 : 0; ui.t = ui.t || 'a'; ui.k = ui.k ? 1 : 0;
    try { RF.keys && (RF.keys[KEY] = 'كتابة القلم على صفحات كتب الرحلات', RF.keys[UIK] = 'تفضيلات أداة القلم'); } catch (e) {}
  }
  function saveUi() { try { RF.jset(UIK, ui); } catch (e) {} }
  function toast(m) { try { window.__F && __F.toast ? __F.toast(m) : 0; } catch (e) {} }
  function save() {
    clearTimeout(st);
    st = setTimeout(function () {
      var s = JSON.stringify(data);
      if (s.length > MAXB) { toast('مساحة الكتابة باليد امتلأت؛ امسح كتابة قديمة أولًا'); return; }
      if (!RF.jset(KEY, data)) toast('تعذّر حفظ الكتابة (مساحة الجهاز ممتلئة)');
    }, 350);
  }
  function lh(host) { var v = parseFloat(getComputedStyle(host).lineHeight); if (!(v > 8)) { var p = host.querySelector('p,.pd-ver'); v = p ? parseFloat(getComputedStyle(p).lineHeight) : 0; } return v > 8 ? v : 30; }
  function strokes(host, make) { var k = host.getAttribute('data-ink'); if (!k) return []; if (make) return data.p[k] || (data.p[k] = []); return data.p[k] || []; }
  function lumOf(c) { var m = String(c).match(/[\d.]+/g) || [0, 0, 0]; function f(x) { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); } return .2126 * f(+m[0]) + .7152 * f(+m[1]) + .0722 * f(+m[2]); }
  var PAL = { light: { r: '#c62828', b: '#1565c0', g: '#2e7d32', h: 'rgba(255,193,7,.40)' }, dark: { r: '#ff8a80', b: '#82b1ff', g: '#69f0ae', h: 'rgba(255,235,59,.32)' } };
  function colorOf(k, host) { var tc = getComputedStyle(host).color, dark = lumOf(tc) > .4; return k === 'a' ? tc : (dark ? PAL.dark : PAL.light)[k] || tc; }
  function widthOf(s) { return s.c === 'h' ? 16 : (s.w || 2.2); }

  function paint(host) {
    var cv = host.querySelector(':scope > canvas.ink-cv'); if (!cv) return;
    var W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    var L = lh(host);
    strokes(host).forEach(function (s) { drawStroke(ctx, s, W, L, host); });
  }
  function drawStroke(ctx, s, W, L, host) {
    var q = s.q || []; if (q.length < 2) return;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = colorOf(s.c, host); ctx.lineWidth = widthOf(s);
    ctx.beginPath();
    var X = function (i) { return q[i] / 1000 * W; }, Y = function (i) { return q[i + 1] / 100 * L; };
    if (q.length === 2) { ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(0) + .01, Y(0)); }
    else {
      ctx.moveTo(X(0), Y(0));
      for (var i = 2; i < q.length - 2; i += 2) { var mx = (X(i) + X(i + 2)) / 2, my = (Y(i) + Y(i + 2)) / 2; ctx.quadraticCurveTo(X(i), Y(i), mx, my); }
      ctx.lineTo(X(q.length - 2), Y(q.length - 2));
    }
    ctx.stroke();
  }
  function activeHost(root) { return root.querySelector('.bk-page.on') || root.querySelector('.bk-page') || (root.hasAttribute('data-ink') ? root : null); }
  function count(host) { return host ? strokes(host).length : 0; }
  function refreshBar(root) {
    var bar = root.querySelector(':scope > .ink-bar') || root.querySelector('.ink-bar'); if (!bar) return;
    var h = activeHost(root), n = count(h);
    bar.setAttribute('data-on', ui.on ? '1' : '0');
    var t = bar.querySelector('[data-ink-act="toggle"]'); if (t) { t.setAttribute('aria-pressed', ui.on ? 'true' : 'false'); t.textContent = ui.on ? '✍ القلم شغّال' : '✍ قلم'; }
    bar.querySelectorAll('[data-ink-t]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-ink-t') === ui.t ? 'true' : 'false'); });
    var th = bar.querySelector('[data-ink-act="th"]'); if (th) th.setAttribute('aria-pressed', ui.k ? 'true' : 'false');
    var c = bar.querySelector('.ink-n'); if (c) c.textContent = n ? ('✓ ' + (RF.ar ? RF.ar(n) : n) + ' كتابة على هذه الصفحة') : (ui.on ? 'اكتب بالقلم؛ الإصبع يحرّك الصفحة' : '');
  }
  function refreshAll() { document.documentElement.classList.toggle('ink-on', !!ui.on); document.querySelectorAll('.pd-bk,.pd-quote.pd-bind').forEach(refreshBar); }
  var BAR = '<button type="button" class="ink-t" data-ink-act="toggle" aria-pressed="false">✍ قلم</button>' +
    '<span class="ink-tools" role="group" aria-label="أدوات القلم">' +
    '<button type="button" class="ink-c" data-ink-t="a" aria-label="كتابة بلون النص" title="عادي"><i></i></button>' +
    '<button type="button" class="ink-c" data-ink-t="r" aria-label="أحمر" title="أحمر"><i></i></button>' +
    '<button type="button" class="ink-c" data-ink-t="b" aria-label="أزرق" title="أزرق"><i></i></button>' +
    '<button type="button" class="ink-c" data-ink-t="g" aria-label="أخضر" title="أخضر"><i></i></button>' +
    '<button type="button" class="ink-c" data-ink-t="h" aria-label="ماركر" title="ماركر"><i></i></button>' +
    '<button type="button" class="ink-b" data-ink-t="e" aria-label="ممحاة" title="ممحاة">ممحاة</button>' +
    '<button type="button" class="ink-b" data-ink-act="th" aria-pressed="false" aria-label="قلم ثخين" title="ثخين">ثخين</button>' +
    '<button type="button" class="ink-b" data-ink-act="undo" aria-label="تراجع عن آخر كتابة" title="تراجع">تراجع</button>' +
    '<button type="button" class="ink-b" data-ink-act="clear" aria-label="مسح كتابة هذه الصفحة" title="مسح الصفحة">مسح</button>' +
    '</span><small class="ink-n" aria-live="polite"></small>';
  function scan() {
    raf = 0;
    document.querySelectorAll('[data-ink]').forEach(function (h) {
      if (h.__ink) return; h.__ink = 1;
      var cv = document.createElement('canvas'); cv.className = 'ink-cv'; cv.setAttribute('aria-hidden', 'true'); h.appendChild(cv);
      wire(cv, h); if (ro) ro.observe(h); hosts.push(h); paint(h);
    });
    document.querySelectorAll('.pd-bk,.pd-quote.pd-bind').forEach(function (r) {
      if (r.querySelector('.ink-bar') || !r.querySelector('[data-ink]') && !r.hasAttribute('data-ink')) return;
      var bar = document.createElement('div'); bar.className = 'ink-bar'; bar.innerHTML = BAR;
      var hd = r.querySelector(':scope > .bk-hd'); if (hd && hd.nextSibling) r.insertBefore(bar, hd.nextSibling); else r.insertBefore(bar, r.firstChild);
      refreshBar(r);
    });
    hosts = hosts.filter(function (h) { return document.body.contains(h); });
  }
  function sched() { if (!raf) raf = requestAnimationFrame(scan); }
  function scroller(el) { for (var e = el.parentElement; e; e = e.parentElement) { var o = getComputedStyle(e).overflowY; if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight) return e; } return document.scrollingElement || document.documentElement; }

  function wire(cv, host) {
    var cur = null, touch = null;
    function pt(e) { var r = cv.getBoundingClientRect(), L = lh(host); return { px: e.clientX - r.left, py: e.clientY - r.top, x: Math.max(0, Math.min(1000, Math.round((e.clientX - r.left) / r.width * 1000))), y: Math.max(0, Math.round((e.clientY - r.top) / L * 100)), L: L, W: r.width }; }
    cv.addEventListener('pointerdown', function (e) {
      if (!ui.on) return;
      if (e.pointerType === 'touch') { touch = { id: e.pointerId, y: e.clientY, sc: scroller(cv) }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} return; }
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      var p = pt(e);
      if (ui.t === 'e') { cur = { er: 1 }; erase(p); return; }
      cur = { s: { c: ui.t, w: ui.k ? 4.6 : 2.2, q: [p.x, p.y] }, lx: p.px, ly: p.py, id: e.pointerId };
      var ctx = cv.getContext('2d'); ctx.fillStyle = colorOf(cur.s.c, host);
    });
    cv.addEventListener('pointermove', function (e) {
      if (touch && e.pointerId === touch.id) { touch.sc.scrollTop += touch.y - e.clientY; touch.y = e.clientY; return; }
      if (!cur) return; e.preventDefault();
      var evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [e]; if (!evs.length) evs = [e];
      evs.forEach(function (ev) {
        var p = pt(ev);
        if (cur.er) { erase(p); return; }
        var dx = p.px - cur.lx, dy = p.py - cur.ly; if (dx * dx + dy * dy < 1.2) return;
        var ctx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = colorOf(cur.s.c, host);
        var pr = ev.pointerType === 'pen' && ev.pressure ? (.55 + ev.pressure * .9) : 1; ctx.lineWidth = widthOf(cur.s) * pr;
        ctx.beginPath(); ctx.moveTo(cur.lx, cur.ly); ctx.lineTo(p.px, p.py); ctx.stroke();
        cur.lx = p.px; cur.ly = p.py; cur.s.q.push(p.x, p.y);
      });
    });
    function end(e) {
      if (touch && e.pointerId === touch.id) { touch = null; return; }
      if (!cur) return; var c = cur; cur = null;
      if (c.er) { save(); paint(host); refreshBar(host.closest('.pd-bk,.pd-quote.pd-bind') || host); return; }
      var q = c.s.q; if (q.length < 4) { q.push(q[0], q[1]); }
      var arr = strokes(host, 1); if (arr.length >= MAXS) arr.shift(); arr.push(c.s); save(); paint(host);
      refreshBar(host.closest('.pd-bk,.pd-quote.pd-bind') || host);
    }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    function erase(p) {
      var arr = strokes(host); if (!arr.length) return; var r = 11, n0 = arr.length;
      var keep = arr.filter(function (s) { var q = s.q; for (var i = 0; i < q.length; i += 2) { var dx = q[i] / 1000 * p.W - p.px, dy = q[i + 1] / 100 * p.L - p.py; if (dx * dx + dy * dy <= r * r) return false; } return true; });
      if (keep.length !== n0) { data.p[host.getAttribute('data-ink')] = keep; paint(host); save(); }
    }
  }
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('.ink-bar button'); if (!b) return;
    var root = b.closest('.pd-bk,.pd-quote.pd-bind'), act = b.getAttribute('data-ink-act'), t = b.getAttribute('data-ink-t');
    e.preventDefault(); e.stopPropagation();
    if (act === 'toggle') { ui.on = ui.on ? 0 : 1; saveUi(); refreshAll(); return; }
    if (t) { ui.t = t; if (!ui.on) { ui.on = 1; } saveUi(); refreshAll(); return; }
    if (act === 'th') { ui.k = ui.k ? 0 : 1; saveUi(); refreshAll(); return; }
    var h = activeHost(root); if (!h) return;
    if (act === 'undo') { var a = strokes(h); if (a.length) { a.pop(); paint(h); save(); refreshBar(root); } return; }
    if (act === 'clear') { if (!strokes(h).length) return; if (window.confirm('تمسح كل الكتابة على هذه الصفحة؟')) { data.p[h.getAttribute('data-ink')] = []; delete data.p[h.getAttribute('data-ink')]; paint(h); save(); refreshBar(root); } }
  }, true);
  /* وضع القلم = تعليق (annotation) فقط — لا إيماءات ولا تحديد ولا تظليل:
     • أحداث اللمس على سطح الكتاب تُوقَف في مرحلة الالتقاط قبل أي مستمع (تقليب بالسحب، ضغط مطوّل يظلّل، سحب التنقل العام).
     • التحديد الأصلي للنص (ضغط القلم مدة طويلة) ممنوع: selectstart/contextmenu/dragstart + user-select:none + مسح أي تحديد يظهر فورًا،
       فلا يظهر زر «🖍 تظليل» ولا قائمة النسخ. الرسم يعتمد أحداث المؤشر (pointer) فلا يتأثر. */
  function surface(t) {
    var el = t && (t.nodeType === 1 ? t : t.parentElement);
    return !!(el && el.closest && el.closest('.pd-bk,.pd-quote.pd-bind') && !el.closest('button,a,.ink-bar,.bk-nav'));
  }
  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (t) {
    document.addEventListener(t, function (e) { if (ui.on && surface(e.target)) e.stopImmediatePropagation(); }, { capture: true, passive: true });
  });
  ['selectstart', 'contextmenu', 'dragstart'].forEach(function (t) {
    document.addEventListener(t, function (e) { if (ui.on && surface(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  });
  function dropSel() {
    if (!ui.on) return;
    try {
      var sl = getSelection();
      if (sl && sl.rangeCount && !sl.isCollapsed && surface(sl.anchorNode)) { sl.removeAllRanges(); var hl = document.getElementById('pgHl'); if (hl) hl.hidden = true; }
    } catch (e) {}
  }
  document.addEventListener('selectionchange', dropSel);
  /* أول لمسة قلم على صفحة كتاب تشغّل وضع القلم */
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'pen' || ui.on) return; var h = e.target && e.target.closest && e.target.closest('[data-ink]'); if (!h) return;
    ui.on = 1; saveUi(); refreshAll(); toast('وضع القلم شغّال: القلم يكتب والإصبع يحرّك الصفحة');
  }, true);
  document.addEventListener('rafeeq:storage', function () { load(); hosts.forEach(paint); refreshAll(); });
  load();
  if (window.ResizeObserver) ro = new ResizeObserver(function (es) { es.forEach(function (en) { paint(en.target); var r = en.target.closest('.pd-bk,.pd-quote.pd-bind'); r && refreshBar(r); }); });
  new MutationObserver(function (ms) { sched(); ms.forEach(function (m) { if (m.type === 'attributes') { var r = m.target.closest && m.target.closest('.pd-bk'); r && refreshBar(r); } }); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  refreshAll(); sched();
  window.__ink = { strokes: function (k) { return (data.p[k] || []).slice(); }, state: function () { return JSON.parse(JSON.stringify(ui)); }, keys: function () { return Object.keys(data.p); }, size: function () { return JSON.stringify(data).length; }, reload: load };
})();
