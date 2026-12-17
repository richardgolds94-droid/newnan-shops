/* RG Web Designs - shared site behaviour: hero glove, glove/relace builder, send-by-text */
(function () {
  'use strict';
  var S = window.SITE || {}, T = S.s || {};
  function $(q, r) { return (r || document).querySelector(q); }
  function $$(q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); }
  function isIOS() { var u = navigator.userAgent || ''; return /iPad|iPhone|iPod/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function go(url) { (window.__navigate || function (u) { window.location.href = u; })(url); }

  // ---------- send (SMS > email > copy + DM) ----------
  function sendText(body, subject, out) {
    var url = null;
    if (S.phone) url = 'sms:' + S.phone + (isIOS() ? '&' : '?') + 'body=' + encodeURIComponent(body);
    else if (S.email) url = 'mailto:' + S.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    window.__lastSend = url || ('copy:' + body);
    if (url) { go(url); return; }
    var done = function () { if (out) { out.hidden = false; out.focus && out.focus(); } };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(body).then(done, function () { fallbackCopy(body); done(); });
      else { fallbackCopy(body); done(); }
    } catch (e) { fallbackCopy(body); done(); }
  }
  function fallbackCopy(t) { var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); }
  window.sendText = sendText;

  function fieldError(form, msgEl, bad) {
    $$('.invalid', form).forEach(function (e) { e.classList.remove('invalid'); });
    if (!bad.length) { msgEl.hidden = true; return false; }
    bad.forEach(function (e) { e.classList.add('invalid'); });
    msgEl.textContent = T.fix + ' ' + bad.map(function (e) { return e.getAttribute('data-label'); }).join(', ') + '.';
    msgEl.hidden = false;
    var first = bad[0]; var f = first.querySelector ? (first.querySelector('input,select,textarea,button') || first) : first;
    try { first.scrollIntoView({ block: 'center', behavior: 'smooth' }); f.focus({ preventScroll: true }); } catch (e) {}
    return true;
  }

  // ---------- hero gloves ----------
  $$('svg[data-glove]').forEach(function (svg) {
    var p = S.preset || {};
    GloveSVG.render(svg, { type: svg.getAttribute('data-type') || S.defType || 'infield', view: svg.getAttribute('data-view') || 'palm', hand: 'RHT', web: svg.getAttribute('data-web') || null, colors: p, mono: S.mono, emb: { text: svg.getAttribute('data-view') === 'back' ? '' : S.mono, color: p.thread || '#ffffff' } });
  });

  // ---------- quick message (contact page) ----------
  var qf = $('#quick');
  if (qf) qf.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = $('#q-name'), m = $('#q-msg'), bad = [];
    if (!n.value.trim()) bad.push(n.closest('.fld'));
    if (!m.value.trim()) bad.push(m.closest('.fld'));
    if (fieldError(qf, $('#q-err'), bad)) return;
    var body = T.hi + ' ' + S.name + '! ' + m.value.trim() + '\n- ' + n.value.trim();
    sendText(body, T.subjQ, $('#q-out'));
  });

  // ---------- builder ----------
  var B = $('#builder');
  if (!B) return;
  var mode = B.getAttribute('data-mode');
  var COL = S.colors, colHex = {}; COL.forEach(function (c) { colHex[c[0]] = c[1]; });
  var st = { type: S.defType || 'infield', size: '', hand: 'RHT', web: '', view: 'palm',
    c: Object.assign({}, S.builderPreset), emb: '', thread: (S.colors.filter(function (c) { return c[1] === '#f3efe6'; })[0] || ['White'])[0], laceChosen: '', palmR: '', weltR: '', services: [] };
  var svgs = { palm: $('#v-palm'), back: $('#v-back') };

  function nameOf(hex) { for (var i = 0; i < COL.length; i++) if (COL[i][1] === hex) return COL[i][0]; return hex; }
  function sizesFor(t) { return (S.sizes[t] || []); }
  function fillSizes() {
    var sel = $('#f-size'); if (!sel) return;
    var cur = sel.value; sel.innerHTML = '<option value="">' + T.chooseSize + '</option>';
    sizesFor(st.type).forEach(function (z) { var o = document.createElement('option'); o.value = z; o.textContent = z + (st.type === 'catcher' ? '" ' + T.circ : '"'); sel.appendChild(o); });
    if (sizesFor(st.type).indexOf(cur) >= 0) sel.value = cur; else sel.value = '';
    st.size = sel.value;
  }
  function colors() {
    if (mode === 'glove') return st.c;
    var c = Object.assign({}, S.builderPreset);
    if (st.laceChosen) c.laces = colHex[st.laceChosen];
    if (st.palmR) c.palm = colHex[st.palmR];
    if (st.weltR) c.welting = colHex[st.weltR];
    return c;
  }
  function draw() {
    var web = mode === 'glove' ? (st.web || GloveSVG.TYPES[st.type].web) : GloveSVG.TYPES[st.type].web;
    ['palm', 'back'].forEach(function (v) {
      GloveSVG.render(svgs[v], { type: st.type, size: st.size, hand: st.hand, web: web, view: v, colors: colors(), mono: S.mono, emb: { text: st.emb, color: colHex[st.thread] || '#fff' } });
    });
    var out = summary();
    $('#summary').textContent = out;
    var chips = $('#chips'); if (chips) {
      chips.innerHTML = '';
      chipList().forEach(function (x) { var s = document.createElement('span'); s.className = 'chip'; if (x[1]) { var d = document.createElement('i'); d.style.background = x[1]; s.appendChild(d); } s.appendChild(document.createTextNode(x[0])); chips.appendChild(s); });
    }
  }
  function typeLabel() { return S.typeLabels[st.type]; }
  function chipList() {
    var c = colors(), a = [[typeLabel()]];
    if (st.size) a.push([st.size + '"']);
    if (mode === 'glove') {
      a.push([st.web || GloveSVG.TYPES[st.type].web]);
      [['palm', T.palm], ['shell', T.shell], ['laces', T.laces], ['welting', T.welting], ['binding', T.binding]].forEach(function (k) { a.push([k[1], c[k[0]]]); });
    } else {
      a.push([T.laces + ': ' + (st.laceChosen || '-'), st.laceChosen ? c.laces : null]);
      st.services.forEach(function (s) { a.push([s]); });
    }
    return a;
  }
  function summary() {
    var c = colors(), L = [];
    var nm = ($('#f-name') || {}).value || '', notes = ($('#f-notes') || {}).value || '', reach = ($('#f-reach') || {}).value || '';
    if (mode === 'glove') {
      L.push(T.hi + ' ' + S.name + '! ' + T.introGlove);
      L.push(T.glove + ': ' + typeLabel() + ', ' + (st.size ? st.size + '"' + (st.type === 'catcher' ? ' ' + T.circ : '') : T.sizeTbd) + ', ' + S.handLabels[st.hand]);
      L.push(T.web + ': ' + (st.web || GloveSVG.TYPES[st.type].web));
      L.push(T.palm + ': ' + nameOf(c.palm) + ' | ' + T.shell + ': ' + nameOf(c.shell) + ' | ' + T.webColor + ': ' + nameOf(c.web || c.shell));
      L.push(T.laces + ': ' + nameOf(c.laces) + ' | ' + T.welting + ': ' + nameOf(c.welting) + ' | ' + T.binding + ': ' + nameOf(c.binding));
      L.push(T.emb + ': ' + (st.emb ? '"' + st.emb + '" (' + T.thread + ': ' + st.thread + ')' : T.none));
    } else {
      L.push(T.hi + ' ' + S.name + '! ' + T.introRelace);
      var model = ($('#f-model') || {}).value || '';
      L.push(T.glove + ': ' + typeLabel() + (model.trim() ? ' (' + model.trim() + ')' : ''));
      L.push(T.services + ': ' + (st.services.length ? st.services.join(', ') : '-'));
      L.push(T.laceColor + ': ' + (st.laceChosen || '-'));
      L.push(T.palmRefresh + ': ' + (st.palmR || T.keep) + ' | ' + T.weltRefresh + ': ' + (st.weltR || T.keep));
    }
    if (nm.trim()) L.push(T.name + ': ' + nm.trim());
    if (reach.trim()) L.push(T.reach + ': ' + reach.trim());
    if (notes.trim()) L.push(T.notes + ': ' + notes.trim());
    return L.join('\n');
  }

  // radios
  $$('input[name=type]', B).forEach(function (r) { r.addEventListener('change', function () { st.type = r.value; if (mode === 'glove') { st.web = GloveSVG.TYPES[st.type].web; syncWeb(); } fillSizes(); draw(); }); });
  $$('input[name=hand]', B).forEach(function (r) { r.addEventListener('change', function () { st.hand = r.value; draw(); }); });
  function syncWeb() { $$('input[name=web]', B).forEach(function (r) { r.checked = r.value === st.web; }); }
  $$('input[name=web]', B).forEach(function (r) { r.addEventListener('change', function () { st.web = r.value; draw(); }); });
  $$('input[name=svc]', B).forEach(function (r) { r.addEventListener('change', function () { st.services = $$('input[name=svc]:checked', B).map(function (x) { return x.value; }); draw(); }); });
  var sz = $('#f-size'); if (sz) sz.addEventListener('change', function () { st.size = sz.value; draw(); });
  ['#f-name', '#f-notes', '#f-reach', '#f-model'].forEach(function (q) { var e = $(q); if (e) e.addEventListener('input', draw); });
  var emb = $('#f-emb'); if (emb) emb.addEventListener('input', function () { st.emb = emb.value.slice(0, 14); draw(); });

  // swatches
  $$('.sw-row', B).forEach(function (row) {
    var part = row.getAttribute('data-part');
    row.addEventListener('click', function (e) {
      var b = e.target.closest('.sw'); if (!b) return;
      $$('.sw', row).forEach(function (x) { x.setAttribute('aria-checked', 'false'); });
      b.setAttribute('aria-checked', 'true');
      var nm = b.getAttribute('data-name'), hex = colHex[nm];
      var lab = $('[data-for="' + part + '"]'); if (lab) lab.textContent = nm === 'keep' ? T.keep : nm;
      if (part === 'thread') st.thread = nm;
      else if (part === 'lace-r') st.laceChosen = nm;
      else if (part === 'palm-r') st.palmR = nm === 'keep' ? '' : nm;
      else if (part === 'welt-r') st.weltR = nm === 'keep' ? '' : nm;
      else { st.c[part] = hex; }
      draw();
    });
  });
  // view toggle (mobile)
  $$('.vt button', B).forEach(function (b) { b.addEventListener('click', function () { st.view = b.getAttribute('data-v'); $$('.vt button', B).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); $('.views', B).setAttribute('data-show', st.view); }); });

  // send
  $('#send').addEventListener('click', function () {
    var bad = [], nm = $('#f-name');
    if (mode === 'glove') { if (!st.size) bad.push($('#f-size').closest('.fld')); }
    else { if (!st.laceChosen) bad.push($('#fs-lace')); if (!st.services.length) bad.push($('#fs-svc')); }
    if (!nm.value.trim()) bad.push(nm.closest('.fld'));
    if (fieldError(B, $('#b-err'), bad)) return;
    draw();
    sendText(summary(), mode === 'glove' ? T.subjGlove : T.subjRelace, $('#b-out'));
  });

  if (mode === 'glove') { st.web = GloveSVG.TYPES[st.type].web; syncWeb(); }
  fillSizes();
  draw();
})();
