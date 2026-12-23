// Ýedi ölçäp, bir kes — a 10 s ink-brush reel (1080×1920). Engine: ink.js + comp.js (Lemo-Opuscar ink wash).
import { clamp, lerp, seg, ss, eo, ei, vnoise, hash } from '/core/lib.js';
import { mk, draw, drawSeq, blot, mass, TONE } from './ink.js';
import { makeComp, layerSet } from './comp.js';

const W = 1080, H = 1920, VERM = [176, 46, 34];
window.DUR = 10;
const BEAT = .5568, beat = k => .39 + k * BEAT;                 // "Sorama" from 0:21
const comp = makeComp(document.getElementById('c'));
const A = layerSet(W, H);

// the bamboo culm lies across the sheet; the cut crosses it at the 4th measure
const SY = 985, SX0 = 70, SX1 = 960, CUT = [[730, 740], [390, 1240]];
const cutX = y => lerp(CUT[0][0], CUT[1][0], (y - CUT[0][1]) / (CUT[1][1] - CUT[0][1]));
const TICKS = Array.from({ length: 7 }, (_, i) => ({ x: lerp(180, 880, i / 6), t: beat(i + 2) }));  // 1.50 … 4.84 s
const T_CUT = beat(11), T_SPLIT = T_CUT + .12;               // 6.52 s

let culm, nodes, leaves, ticks, slash, splat;
function build() {
  culm = [];                                                   // segments: loaded strokes, dark lower edge
  const segs = [[SX0, 288], [300, 514], [526, 742], [754, SX1]];
  segs.forEach(([a, b], i) => culm.push(mk([[a, SY - 1, .9], [(a + b) / 2, SY + 1, 1], [b, SY, .95]],
    { w: 74, tone: TONE.zhong, dry: .24, wet: .4, prof: 'even', side: .75, darkDir: [0, 1], seed: 11 + i, rough: .07 })));
  nodes = [294, 520, 748].map((x, i) => mk([[x - 3, SY - 46], [x + 2, SY], [x - 2, SY + 46]], { w: 12, tone: TONE.jiao, dry: .3, prof: 'nail', seed: 21 + i }));
  leaves = [[[950, 975], [1000, 880], [1040, 830]], [[946, 990], [1012, 1020], [1062, 1068]], [[942, 968], [962, 880], [950, 800]]]
    .map((p, i) => mk(p, { w: 44, tone: TONE.nong, dry: .22, wet: .3, prof: 'lens', side: .6, darkDir: [0, 1], seed: 31 + i }));
  ticks = TICKS.map((k, i) => mk([[k.x, SY - 98], [k.x + 1, SY - 70], [k.x, SY - 40]], { w: 10, tone: TONE.jiao, dry: .45, prof: 'nail', seed: 41 + i }));
  slash = mk([[...CUT[0], .6], [lerp(CUT[0][0], CUT[1][0], .45), lerp(CUT[0][1], CUT[1][1], .45), 1], [...CUT[1], .35]],
    { w: 34, tone: TONE.jiao, dry: .8, prof: 'nail', seed: 51, nb: 44 });
  splat = Array.from({ length: 16 }, (_, i) => ({ x: cutX(SY) + (hash(i + 3) - .5) * 160, y: SY + (hash(i + 9) - .5) * 120, r: 2 + 7 * hash(i + 17) ** 2, a: .5 + .4 * hash(i + 23) }));
}

const L = A.ink;
function halfClip(c, left) {                                   // half-plane on one side of the cut line
  const [p, q] = CUT, dx = q[0] - p[0], dy = q[1] - p[1], k = 4000;
  c.beginPath();
  c.moveTo(p[0] - dx * k, p[1] - dy * k); c.lineTo(p[0] + dx * k, p[1] + dy * k);
  const s = left ? 1 : -1;
  c.lineTo(p[0] + dx * k + dy * k * s, p[1] + dy * k - dx * k * s); c.lineTo(p[0] - dx * k + dy * k * s, p[1] - dy * k - dx * k * s);
  c.closePath(); c.clip();
}
function bamboo(pc) {                                          // culm + nodes + leaves, painted in order
  drawSeq(L, culm, seg(pc, 0, .7), 1, .05);
  for (let i = 0; i < nodes.length; i++) draw(L, nodes[i], seg(pc, .55 + i * .08, .7 + i * .08));
  drawSeq(L, leaves, seg(pc, .72, 1));
}
function text(c, str, x, y, size, a, mark = true) {
  if (a <= 0) return;
  for (const [ctx, k] of [[A.cw, clamp(1 - a) * .8], [A.cd, 1 - clamp(1 - a) * .5]]) {    // wet first, then dry
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = clamp(a * k * .92); ctx.fillStyle = '#000';
    ctx.font = `italic 500 ${size}px "Cormorant Garamond"`; ctx.textBaseline = 'alphabetic'; ctx.fillText(str, x + (mark ? size * .5 : 0), y); ctx.restore();
  }
  if (mark) { const s = size * .3; A.cc.save(); A.cc.setTransform(1, 0, 0, 1, 0, 0); A.cc.globalAlpha = clamp(a * .92); A.cc.fillStyle = `rgb(${VERM})`; A.cc.fillRect(x, y - size * .34 - s / 2, s, s); A.cc.restore(); }
}
function seal(c, x, y, S, am) {                                // vermilion baiwen seal, an "M" carved out
  if (am <= 0) return;
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.translate(x, y);
  c.beginPath(); for (let i = 0; i < 28; i++) { const t = i / 28 * 4, sd = Math.floor(t), u = t - sd;
    let px = [u, 1, 1 - u, 0][sd] * S, py = [0, u, 1, 1 - u][sd] * S; px += (vnoise(3 + i * 1.3) - .5) * S * .04; py += (vnoise(43 + i * 1.3) - .5) * S * .04; i ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.closePath(); c.fillStyle = `rgba(${VERM},${clamp(am)})`; c.fill();
  c.globalCompositeOperation = 'destination-out'; c.strokeStyle = '#000'; c.lineWidth = S * .1; c.lineCap = 'square'; c.lineJoin = 'miter';
  c.beginPath(); [[.2, .8], [.2, .2], [.5, .55], [.8, .2], [.8, .8]].forEach(([a, b], i) => i ? c.lineTo(a * S, b * S) : c.moveTo(a * S, b * S)); c.stroke();
  for (let i = 0; i < 60; i++) { c.globalAlpha = .4 + .5 * vnoise(i * 1.1); c.beginPath(); c.arc(vnoise(5 + i * 3.7) * S, vnoise(91 + i * 2.9) * S, S * (.004 + .012 * vnoise(i * 5.3)), 0, 7); c.fill(); }
  c.restore();
}
const fade = (t, a, b, i = .3, o = .35) => Math.min(ss(seg(t, a, a + i)), 1 - ss(seg(t, b - o, b)));

function render(t) {
  A.clear();
  // stillness before the stroke: a slow push-in toward the cut, held, then released after it
  const z = 1 + .07 * ss(seg(t, 4.95, T_CUT - .05)) - .03 * ss(seg(t, T_SPLIT + .4, 9.5));
  const fx = cutX(SY), fy = SY, tx = fx * (1 - z), ty = fy * (1 - z);
  A.xf(z, tx, ty);
  const pc = seg(t, .15, 1.35);
  const sp = eo(seg(t, T_SPLIT, T_SPLIT + .9));               // the halves part: one slumps, one lifts
  if (sp <= 0) bamboo(pc);
  else {
    for (const [left, dx, dy, rot] of [[true, -58, 34, -.05], [false, 66, -14, .055]]) {
      for (const c of [A.cw, A.cd]) { c.save(); halfClip(c, left); c.translate(fx + dx * sp, fy + dy * sp); c.rotate(rot * sp); c.translate(-fx, -fy); }
      bamboo(1);
      for (const c of [A.cw, A.cd]) c.restore();
    }
  }
  // seven measures, one per beat: a dry tick and its small dot
  TICKS.forEach((k, i) => {
    const p = seg(t, k.t - .06, k.t + .08); if (p <= 0) return;
    const fadeAfter = 1 - .55 * seg(t, T_SPLIT + .2, T_SPLIT + 1.2);
    draw(L, ticks[i], p, fadeAfter);
  });
  // the one cut: a fast flying-white stroke, out of the stillness
  const cp = ei(seg(t, T_CUT - .02, T_CUT + .11));
  if (cp > 0) draw(L, slash, cp);
  if (t > T_SPLIT) for (const s of splat) { const a = s.a * seg(t, T_SPLIT, T_SPLIT + .12); blot(A.cd, s.x, s.y, s.r, a, s.x, .7, s.y); }
  A.xf(1, 0, 0);
  // inscriptions in the empty paper, a quiet title, and the seal as the full stop
  text(A, 'Atalar sözi', 700, 190, 44, .75 * fade(t, .4, 10.5, .6, .3), false);
  text(A, 'Ýedi ölçäp,', 130, 640, 92, fade(t, 1.4, 6.25));
  text(A, 'bir kes.', 470, 1560, 104, fade(t, T_SPLIT + .35, 10.3));
  const sa = seg(t, 8.65, 8.85); if (sa > 0) { const s = 1 + .35 * (1 - eo(sa)); seal(A.cc, 840 - 40 * (s - 1), 1650 - 40 * (s - 1), 92 * s, sa); }
  comp(A, null, { bleed: 5, rim: .9, vig: .2, warm: .45 });
}
window.render = render;
window.TEXTS = t => [];

(async () => {
  await document.fonts.load('italic 500 92px "Cormorant Garamond"');
  build();
  window.READY = true;
})();
