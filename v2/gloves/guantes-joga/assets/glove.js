/* RG Web Designs - live SVG glove renderer (palm + back views). No dependencies. */
(function (w) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var R = Math.PI / 180;
  function f(n) { return Math.round(n * 10) / 10; }
  function P(p) { return f(p[0]) + ' ' + f(p[1]); }
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

  // ---------- colour helpers ----------
  function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); var n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgb2hex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function shade(h, amt) { var c = hex2rgb(h); return rgb2hex(c.map(function (v) { return amt < 0 ? v * (1 + amt) : v + (255 - v) * amt; })); }
  function lum(h) { var c = hex2rgb(h); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255; }
  function threadFor(h) { return lum(h) > 0.55 ? shade(h, -0.45) : shade(h, 0.42); }

  // ---------- geometry ----------
  function cap(b, a, L, W) {
    var u = [Math.sin(a * R), -Math.cos(a * R)], n = [Math.cos(a * R), Math.sin(a * R)], r = W / 2, h = L - r;
    function p(t, s) { return [b[0] + u[0] * t + n[0] * s * r, b[1] + u[1] * t + n[1] * s * r]; }
    return { b: b, a: a, L: L, W: W, r: r, h: h, u: u, n: n, p: p,
      d: 'M' + P(p(-8, -1)) + ' L' + P(p(h, -1)) + ' A' + f(r) + ' ' + f(r) + ' 0 0 1 ' + P(p(h, 1)) + ' L' + P(p(-8, 1)) + ' Z',
      tip: function (inset) { var rr = r - inset; var A = [b[0] + u[0] * h - n[0] * rr, b[1] + u[1] * h - n[1] * rr], B = [b[0] + u[0] * h + n[0] * rr, b[1] + u[1] * h + n[1] * rr]; return 'M' + P(A) + ' A' + f(rr) + ' ' + f(rr) + ' 0 0 1 ' + P(B); },
      side: function (s, t0, t1, inset) { var k = s * (1 - inset / r); return 'M' + P(p(t0, k)) + ' L' + P(p(t1, k)); },
      pts: function () { return [p(-8, -1), p(-8, 1), p(h, -1), p(h, 1), [b[0] + u[0] * L, b[1] + u[1] * L], [b[0] + u[0] * h - r, b[1] + u[1] * h - r], [b[0] + u[0] * h + r, b[1] + u[1] * h + r]]; } };
  }

  // body outlines as cubic chains: start + [c1,c2,end]...
  var BODY_GLOVE = { s: [106, 296], c: [[[114, 210], [168, 184], [220, 182]], [[272, 180], [338, 204], [340, 262]], [[346, 330], [334, 404], [296, 446]], [[254, 478], [166, 478], [130, 446]], [[98, 414], [92, 350], [106, 296]]] };
  var HEEL_GLOVE = { s: [130, 446], c: [[[166, 478], [254, 478], [296, 446]], [[322, 416], [338, 368], [340, 300]]] };
  var BODY_MITT = { s: [112, 318], c: [[[118, 250], [168, 226], [232, 226]], [[300, 226], [346, 262], [348, 320]], [[352, 392], [332, 446], [288, 470]], [[246, 492], [168, 490], [132, 462]], [[100, 434], [104, 372], [112, 318]]] };
  var HEEL_MITT = { s: [132, 462], c: [[[168, 490], [246, 492], [288, 470]], [[332, 446], [352, 392], [348, 320]]] };
  function chainD(o) { var d = 'M' + P(o.s); o.c.forEach(function (k) { d += ' C' + P(k[0]) + ' ' + P(k[1]) + ' ' + P(k[2]); }); return d; }
  function chainPts(o) { var a = [o.s]; o.c.forEach(function (k) { a.push(k[0], k[1], k[2]); }); return a; }

  var TYPES = {
    infield:   { fl: 1.00, fw: 1.00, th: 1.00, web: 'I-Web' },
    outfield:  { fl: 1.22, fw: 0.96, th: 1.12, web: 'Trapeze' },
    pitcher:   { fl: 1.07, fw: 1.00, th: 1.04, web: 'Two-Piece Closed' },
    fastpitch: { fl: 1.12, fw: 1.05, th: 1.06, web: 'Modified Trapeze' },
    catcher:   { mitt: 'catcher', web: 'Two-Piece Closed' },
    firstbase: { mitt: 'firstbase', web: 'Single Post' }
  };
  var SIZE_MID = { infield: 11.5, outfield: 12.75, pitcher: 12, fastpitch: 12.25, catcher: 33.25, firstbase: 12.5 };

  function model(type, size) {
    var T = TYPES[type] || TYPES.infield;
    var k = 1 + ((parseFloat(size) || SIZE_MID[type] || 11.5) - (SIZE_MID[type] || 11.5)) * (type === 'catcher' ? 0.03 : 0.07);
    if (T.mitt === 'catcher') {
      var m = cap([234, 318], 4, 250 * k, 226);
      var th = cap([124, 386], -22, 186 * k, 76);
      return { mitt: true, fingers: [m], thumb: th, ref: m, body: BODY_MITT, heel: HEEL_MITT, webT: [0.42, 0.9], webI: [0.36, 0.74], rim: true, open: [232, 446, 66, 28] };
    }
    if (T.mitt === 'firstbase') {
      var m2 = cap([238, 318], 6, 296 * k, 172);
      var th2 = cap([116, 392], -14, 258 * k, 70);
      return { mitt: true, fingers: [m2], thumb: th2, ref: m2, body: BODY_MITT, heel: HEEL_MITT, webT: [0.34, 0.93], webI: [0.2, 0.8], rim: true, open: [232, 446, 64, 28] };
    }
    var L = T.fl * k, Wd = T.fw;
    var fingers = [
      cap([172, 242], -12, 186 * L, 60 * Wd),
      cap([221, 230], -2, 202 * L, 61 * Wd),
      cap([267, 238], 8, 190 * L, 59 * Wd),
      cap([308, 260], 18, 166 * L, 56 * Wd)
    ];
    var thumb = cap([122, 356], -35, 200 * T.th * k, 66 * Wd);
    return { fingers: fingers, thumb: thumb, ref: fingers[0], body: BODY_GLOVE, heel: HEEL_GLOVE, webT: [0.36, 0.94], webI: [0.16, 0.84], open: [222, 440, 64, 26] };
  }

  function bbox(M) {
    var pts = chainPts(M.body);
    M.fingers.concat([M.thumb]).forEach(function (c) { pts = pts.concat(c.pts()); });
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    return [x0, y0, x1, y1];
  }

  // web quad: TL (thumb top), TR (index top), BR (index low), BL (thumb low)
  function webQuad(M) {
    var t = M.thumb, i = M.ref;
    return { TL: t.p(t.L * M.webT[1] - t.r * 0.4, 0.55), BL: t.p(t.L * M.webT[0], 0.75), TR: i.p(i.L * M.webI[1], -0.78), BR: i.p(i.L * M.webI[0], -0.8) };
  }
  function bil(q, u, v) { return lerp(lerp(q.TL, q.TR, u), lerp(q.BL, q.BR, u), v); }
  function rectUV(q, u0, u1, v0, v1) { return 'M' + P(bil(q, u0, v0)) + ' L' + P(bil(q, u1, v0)) + ' L' + P(bil(q, u1, v1)) + ' L' + P(bil(q, u0, v1)) + ' Z'; }
  function polyUV(q, a) { return 'M' + a.map(function (p) { return P(bil(q, p[0], p[1])); }).join(' L') + ' Z'; }
  function lineUV(q, a, b) { return 'M' + P(bil(q, a[0], a[1])) + ' L' + P(bil(q, b[0], b[1])); }
  function quadD(q) {
    var mt = lerp(q.TL, q.TR, 0.5), mb = lerp(q.BL, q.BR, 0.5);
    var ct = [mt[0] + (q.TR[1] - q.TL[1]) * 0.12, mt[1] - Math.abs(q.TR[0] - q.TL[0]) * 0.18];
    var cb = [mb[0] - (q.BR[1] - q.BL[1]) * 0.1, mb[1] + 14];
    return 'M' + P(q.TL) + ' Q' + P(ct) + ' ' + P(q.TR) + ' L' + P(q.BR) + ' Q' + P(cb) + ' ' + P(q.BL) + ' Z';
  }

  var WEBS = ['I-Web', 'H-Web', 'Single Post', 'Trapeze', 'Modified Trapeze', 'Cross (X)', 'Basket (Closed)', 'Two-Piece Closed'];

  function webParts(style, q) {
    var bars = [], laces = [], closed = false, weave = [];
    function rungs(u0, u1, vs) { vs.forEach(function (v) { laces.push(lineUV(q, [u0, v], [u1, v])); }); }
    switch (style) {
      case 'H-Web': bars.push(rectUV(q, 0.1, 0.32, -0.05, 1.05), rectUV(q, 0.68, 0.9, -0.05, 1.05), rectUV(q, 0.1, 0.9, 0.4, 0.56)); rungs(-0.02, 0.1, [0.15, 0.75]); rungs(0.9, 1.02, [0.15, 0.75]); break;
      case 'Single Post': bars.push(rectUV(q, 0.36, 0.64, -0.05, 1.05), rectUV(q, -0.05, 1.05, -0.06, 0.12)); rungs(-0.02, 0.36, [0.32, 0.52, 0.72]); rungs(0.64, 1.02, [0.32, 0.52, 0.72]); break;
      case 'Trapeze': bars.push(polyUV(q, [[0.34, -0.05], [0.66, -0.05], [0.6, 1.05], [0.4, 1.05]])); rungs(-0.02, 0.36, [0.12, 0.3, 0.48, 0.66, 0.84]); rungs(0.63, 1.02, [0.12, 0.3, 0.48, 0.66, 0.84]); break;
      case 'Modified Trapeze': bars.push(polyUV(q, [[0.34, 0.1], [0.66, 0.1], [0.6, 1.05], [0.4, 1.05]]), rectUV(q, -0.05, 1.05, -0.06, 0.16)); rungs(-0.02, 0.36, [0.32, 0.52, 0.72]); rungs(0.63, 1.02, [0.32, 0.52, 0.72]); break;
      case 'Cross (X)': bars.push(polyUV(q, [[-0.05, -0.05], [0.25, -0.05], [1.05, 0.95], [1.05, 1.05], [0.75, 1.05], [-0.05, 0.08]]), polyUV(q, [[0.75, -0.05], [1.05, -0.05], [1.05, 0.08], [0.25, 1.05], [-0.05, 1.05], [-0.05, 0.95]])); rungs(-0.02, 1.02, [-0.02]); break;
      case 'Basket (Closed)': closed = true; for (var i = -1; i <= 6; i++) { weave.push(lineUV(q, [i * 0.18, -0.1], [i * 0.18 + 0.45, 1.1])); weave.push(lineUV(q, [i * 0.18 + 0.45, -0.1], [i * 0.18, 1.1])); } break;
      case 'Two-Piece Closed': closed = true; laces.push(lineUV(q, [0.5, -0.02], [0.5, 1.02])); for (var j = 1; j < 8; j++) { laces.push(lineUV(q, [0.42, j / 8 - 0.04], [0.58, j / 8 + 0.04])); } break;
      default: // I-Web
        bars.push(rectUV(q, -0.05, 1.05, -0.06, 0.16), rectUV(q, -0.05, 1.05, 0.8, 1.06), rectUV(q, 0.38, 0.62, 0.1, 0.86)); rungs(-0.02, 0.38, [0.36, 0.6]); rungs(0.62, 1.02, [0.36, 0.6]);
    }
    return { bars: bars, laces: laces, closed: closed, weave: weave };
  }

  // ---------- svg builder ----------
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  var uid = 0;
  function render(svg, o) {
    o = o || {};
    var C = Object.assign({ palm: '#c58a4b', shell: '#4a2a17', web: null, laces: '#c58a4b', welting: '#4a2a17', binding: '#17171a' }, o.colors || {});
    if (!C.web) C.web = C.shell;
    var view = o.view || 'palm', type = TYPES[o.type] ? o.type : 'infield';
    var M = model(type, o.size), id = 'g' + (++uid);
    var webStyle = o.web || TYPES[type].web;
    var bb = bbox(M), pad = 18;
    var vb = [bb[0] - pad, bb[1] - pad, bb[2] - bb[0] + pad * 2, bb[3] - bb[1] + pad * 2 + 10];
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('viewBox', vb.map(f).join(' '));
    svg.setAttribute('role', 'img');
    if (!svg.getAttribute('aria-label')) svg.setAttribute('aria-label', 'Glove preview');
    var cx = (bb[0] + bb[2]) / 2;
    // palm view of a right-hand-throw glove shows thumb on the left; back view is the mirror.
    var mirror = (view === 'back') !== (o.hand === 'LHT');

    var defs = el('defs', {}, svg);
    var g1 = el('linearGradient', { id: id + 'sh', x1: '0', y1: '0', x2: '1', y2: '0' }, defs);
    el('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': '.20' }, g1);
    el('stop', { offset: '.45', 'stop-color': '#fff', 'stop-opacity': '0' }, g1);
    el('stop', { offset: '1', 'stop-color': '#000', 'stop-opacity': '.28' }, g1);
    var g2 = el('radialGradient', { id: id + 'pk', cx: '.5', cy: '.42', r: '.55' }, defs);
    el('stop', { offset: '0', 'stop-color': '#000', 'stop-opacity': '.30' }, g2);
    el('stop', { offset: '1', 'stop-color': '#000', 'stop-opacity': '0' }, g2);
    var flt = el('filter', { id: id + 'gr', x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: '1.1', numOctaves: '2', seed: '7', result: 'n' }, flt);
    el('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .22 0', result: 'a' }, flt);
    el('feComposite', { in: 'a', in2: 'SourceGraphic', operator: 'in', result: 'b' }, flt);
    var mg = el('feMerge', {}, flt); el('feMergeNode', { in: 'SourceGraphic' }, mg); el('feMergeNode', { in: 'b' }, mg);
    var q = webQuad(M);
    var clip = el('clipPath', { id: id + 'wc' }, defs); el('path', { d: quadD(q) }, clip);

    // shadow
    el('ellipse', { cx: f(cx), cy: f(bb[3] + 6), rx: f((bb[2] - bb[0]) * 0.42), ry: 12, fill: '#000', opacity: '.18' }, svg);
    var G = el('g', { transform: mirror ? 'translate(' + f(cx * 2) + ' 0) scale(-1 1)' : null, filter: 'url(#' + id + 'gr)', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);

    var isPalm = view === 'palm';
    var main = isPalm ? C.palm : C.shell;
    var edge = shade(main, -0.42), thread = threadFor(main);
    var all = M.fingers.slice().reverse();

    // back-leather rim peeking behind (palm view) for depth
    if (isPalm) {
      var rim = el('g', { transform: 'translate(5 6)' }, G);
      all.concat([M.thumb]).forEach(function (c) { el('path', { d: c.d, fill: shade(C.shell, -0.1), stroke: shade(C.shell, -0.45), 'stroke-width': 2 }, rim); });
      el('path', { d: chainD(M.body), fill: shade(C.shell, -0.1) }, rim);
    }

    // web base
    var webFill = isPalm ? shade(C.palm, -0.55) : shade(C.shell, -0.55);
    var wp = webParts(webStyle, q);
    function drawWeb() {
      var wg = el('g', { 'clip-path': 'url(#' + id + 'wc)' }, G);
      el('path', { d: quadD(q), fill: wp.closed ? C.web : webFill }, wg);
      wp.weave.forEach(function (d) { el('path', { d: d, stroke: shade(C.web, -0.35), 'stroke-width': 7, fill: 'none', opacity: '.75' }, wg); });
      wp.bars.forEach(function (d) { el('path', { d: d, fill: C.web, stroke: shade(C.web, -0.45), 'stroke-width': 1.5 }, wg); el('path', { d: d, fill: 'none', stroke: threadFor(C.web), 'stroke-width': 1, 'stroke-dasharray': '3 3', transform: 'translate(0 0)' }, wg); });
      wp.laces.forEach(function (d) { el('path', { d: d, stroke: shade(C.laces, -0.4), 'stroke-width': 6, fill: 'none' }, wg); el('path', { d: d, stroke: C.laces, 'stroke-width': 4, fill: 'none' }, wg); });
      el('path', { d: quadD(q), fill: 'none', stroke: shade(C.web, -0.5), 'stroke-width': 2 }, G);
    }

    // fingers + thumb
    function stall(c, fill) {
      el('path', { d: c.d, fill: 'none', stroke: C.welting, 'stroke-width': 9 }, G);
      el('path', { d: c.d, fill: fill, stroke: edge, 'stroke-width': 1.6 }, G);
      el('path', { d: c.d, fill: 'url(#' + id + 'sh)' }, G);
      el('path', { d: c.side(-1, 4, c.h, 6), stroke: thread, 'stroke-width': 1.1, 'stroke-dasharray': '3.5 3', fill: 'none', opacity: '.8' }, G);
      el('path', { d: c.side(1, 4, c.h, 6), stroke: thread, 'stroke-width': 1.1, 'stroke-dasharray': '3.5 3', fill: 'none', opacity: '.8' }, G);
      // laced tip
      el('path', { d: c.tip(5), stroke: shade(C.laces, -0.45), 'stroke-width': 6.5, fill: 'none', 'stroke-dasharray': '7 5' }, G);
      el('path', { d: c.tip(5), stroke: C.laces, 'stroke-width': 4.2, fill: 'none', 'stroke-dasharray': '7 5' }, G);
    }
    all.forEach(function (c) { stall(c, main); });
    if (M.rim) {
      var m = M.fingers[0];
      el('path', { d: m.tip(2), stroke: C.welting, 'stroke-width': 22, fill: 'none' }, G);
      el('path', { d: m.tip(2), stroke: shade(C.welting, -0.35), 'stroke-width': 1.5, fill: 'none', transform: 'translate(0 9)' }, G);
      el('path', { d: m.tip(2), stroke: shade(C.laces, -0.4), 'stroke-width': 7, fill: 'none', 'stroke-dasharray': '9 7' }, G);
      el('path', { d: m.tip(2), stroke: C.laces, 'stroke-width': 4.6, fill: 'none', 'stroke-dasharray': '9 7' }, G);
      // finger slots hinted on the mitt face
      [-0.42, 0, 0.42].forEach(function (s) { el('path', { d: 'M' + P(m.p(m.h * 0.98, s)) + ' L' + P(m.p(m.h * 0.42, s * 0.9)), stroke: thread, 'stroke-width': 1.2, 'stroke-dasharray': '4 3', fill: 'none', opacity: '.55' }, G); });
    }
    drawWeb();
    stall(M.thumb, main);
    // body / palm
    el('path', { d: chainD(M.body), fill: main, stroke: edge, 'stroke-width': 1.6 }, G);
    // index finger joint hides body top edge seam between fingers
    if (isPalm) {
      el('path', { d: chainD(M.body), fill: 'url(#' + id + 'pk)' }, G);
      el('path', { d: 'M150 330 C 190 360, 260 360, 300 322', stroke: thread, 'stroke-width': 1.2, 'stroke-dasharray': '4 3.5', fill: 'none', opacity: '.65' }, G);
      el('path', { d: 'M168 404 C 205 420, 255 420, 292 396', stroke: thread, 'stroke-width': 1.2, 'stroke-dasharray': '4 3.5', fill: 'none', opacity: '.65' }, G);
    } else {
      // back: hand opening, binding, wrist strap + patch
      var op = M.open;
      el('ellipse', { cx: op[0], cy: op[1], rx: op[2], ry: op[3], fill: '#120c08' }, G);
      el('ellipse', { cx: op[0], cy: op[1], rx: op[2], ry: op[3], fill: 'none', stroke: C.binding, 'stroke-width': 10 }, G);
      el('ellipse', { cx: op[0], cy: op[1], rx: op[2], ry: op[3], fill: 'none', stroke: threadFor(C.binding), 'stroke-width': 1, 'stroke-dasharray': '3 3' }, G);
      var sy = op[1] - op[3] - 46;
      el('rect', { x: op[0] - 92, y: sy, width: 184, height: 38, rx: 16, fill: shade(C.shell, -0.12), stroke: edge, 'stroke-width': 1.5 }, G);
      el('rect', { x: op[0] - 86, y: sy + 5, width: 172, height: 28, rx: 12, fill: 'none', stroke: thread, 'stroke-width': 1, 'stroke-dasharray': '3.5 3' }, G);
      el('rect', { x: op[0] - 30, y: sy + 4, width: 60, height: 30, rx: 6, fill: C.binding, stroke: shade(C.binding, -0.4), 'stroke-width': 1 }, G);
      if (o.mono) {
        var mt = el('text', { x: mirror ? 0 : op[0], y: sy + 25, 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 800, 'font-family': 'Georgia, serif', fill: threadFor(C.binding), 'letter-spacing': '1', transform: mirror ? 'translate(' + f(op[0]) + ' 0) scale(-1 1)' : null }, G);
        mt.textContent = String(o.mono).slice(0, 3).toUpperCase();
      }
    }
    // heel binding + lacing
    el('path', { d: chainD(M.heel), stroke: C.binding, 'stroke-width': 13, fill: 'none' }, G);
    el('path', { d: chainD(M.heel), stroke: threadFor(C.binding), 'stroke-width': 1.1, 'stroke-dasharray': '3 3', fill: 'none' }, G);
    // lace ties between finger tips
    for (var i = 0; i < M.fingers.length - 1; i++) {
      var a = M.fingers[i], b = M.fingers[i + 1];
      var pa = a.p(a.h * 0.86, 0.75), pb = b.p(b.h * 0.86, -0.75);
      el('path', { d: 'M' + P(pa) + ' L' + P(pb), stroke: shade(C.laces, -0.4), 'stroke-width': 7, fill: 'none' }, G);
      el('path', { d: 'M' + P(pa) + ' L' + P(pb), stroke: C.laces, 'stroke-width': 4.5, fill: 'none' }, G);
    }
    // thumb & pinky outer lacing
    function edgeLace(c, s, t0, t1) { var d = c.side(s, c.L * t0, c.L * t1, 3); el('path', { d: d, stroke: shade(C.laces, -0.4), 'stroke-width': 6.5, fill: 'none', 'stroke-dasharray': '8 6' }, G); el('path', { d: d, stroke: C.laces, 'stroke-width': 4.2, fill: 'none', 'stroke-dasharray': '8 6' }, G); }
    edgeLace(M.thumb, 1, M.webT[0], M.webT[1] - 0.08);
    edgeLace(M.ref, -1, M.webI[0] + 0.02, M.webI[1]);
    var last = M.fingers[M.fingers.length - 1];
    edgeLace(last, 1, 0.08, M.mitt ? 0.55 : 0.7);

    // thumb embroidery (drawn outside mirrored group so text stays readable)
    var emb = (o.emb && o.emb.text) ? String(o.emb.text).slice(0, 14) : '';
    if (emb) {
      var t = M.thumb, c = t.p(t.L * 0.5, 0), ang = t.a;
      if (mirror) { c = [cx * 2 - c[0], c[1]]; ang = -ang; }
      var rot = ang - 90; if (rot < -90) rot += 180; if (rot > 90) rot -= 180;
      var fs = Math.min(t.W * 0.36, 22), est = emb.length * fs * 0.62, maxL = t.L * 0.66;
      var tx = el('text', { x: f(c[0]), y: f(c[1]), 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': f(fs), 'font-weight': 700, 'font-family': '"Brush Script MT", "Segoe Script", cursive', fill: o.emb.color || '#ffffff', stroke: shade(o.emb.color || '#ffffff', -0.55), 'stroke-width': 0.6, transform: 'rotate(' + f(rot) + ' ' + f(c[0]) + ' ' + f(c[1]) + ')', textLength: est > maxL ? f(maxL) : null, lengthAdjust: est > maxL ? 'spacingAndGlyphs' : null }, svg);
      tx.textContent = emb;
    }
    svg.setAttribute('data-palm', C.palm); svg.setAttribute('data-shell', C.shell); svg.setAttribute('data-laces', C.laces);
    return svg;
  }

  w.GloveSVG = { render: render, TYPES: TYPES, WEBS: WEBS, shade: shade, lum: lum };
})(window);
