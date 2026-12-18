/* RG Web Designs - shared site behaviour: contact quick message (opens text or email, else copies). No builder. */
(function () {
  'use strict';
  var S = window.SITE || {}, T = S.s || {};
  function $(q, r) { return (r || document).querySelector(q); }
  function $$(q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); }
  function isIOS() { var u = navigator.userAgent || ''; return /iPad|iPhone|iPod/.test(u) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function go(url) { (window.__navigate || function (u) { window.location.href = u; })(url); }
  function fallbackCopy(t) { var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); }

  // send: SMS > email > copy + show DM links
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
  window.sendText = sendText;

  var qf = $('#quick');
  if (!qf) return;
  qf.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = $('#q-name'), m = $('#q-msg'), bad = [], err = $('#q-err');
    $$('.invalid', qf).forEach(function (el) { el.classList.remove('invalid'); });
    if (!n.value.trim()) bad.push(n.closest('.fld'));
    if (!m.value.trim()) bad.push(m.closest('.fld'));
    if (bad.length) {
      bad.forEach(function (el) { el.classList.add('invalid'); });
      err.textContent = T.fix + ' ' + bad.map(function (el) { return el.getAttribute('data-label'); }).join(', ') + '.';
      err.hidden = false;
      try { bad[0].querySelector('input,textarea').focus(); } catch (x) {}
      return;
    }
    err.hidden = true;
    sendText(T.hi + ' ' + S.name + '! ' + m.value.trim() + '\n- ' + n.value.trim(), T.subjQ, $('#q-out'));
  });
})();
