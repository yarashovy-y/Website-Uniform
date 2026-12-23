// Bir agaçdan tokaý bolmaz — a 10 s ink-brush reel (1080×1920). Engine: ink.js + comp.js (Lemo-Opuscar ink wash).
// One pine is painted alone on the empty sheet. Then, one beat at a time, more pines are brushed in around it,
// paler as they recede into the mist, while the camera pulls back: the single tree becomes a forest.
import { clamp, lerp, seg, ss, eo, vnoise, hash } from '/core/lib.js';
import { mk, draw, drawSeq, mass, TONE } from './ink.js';
import { makeComp, layerSet } from './comp.js';

const W = 1080, H = 1920, VERM = [176, 46, 34];
window.DUR = 10;
const BEAT = .5568, beat = k => .39 + k * BEAT;                 // "Sorama" from 0:21
const comp = makeComp(document.getElementById('c'));
const A = layerSet(W, H), L = A.ink;

const HERO = { x: 540, by: 1330, s: 1, tone: 1, seed: 1, lean: -.06, t0: .25, dur: 1.5 };
const T_FOREST = beat(6);                                       // 3.73 s: the first neighbour arrives
// the forest: near, middle and far rows; each tree arrives on a half-beat, nearest first
const ROWS = [
  { n: 4, y: 1395, s: [.78, .95], tone: .92, xs: [150, 905, -20, 1080] },
  { n: 6, y: 1290, s: [.52, .64], tone: .5, xs: [330, 760, 60, 1000, 210, 880] },
  { n: 7, y: 1225, s: [.33, .42], tone: .3, xs: [430, 640, 120, 960, 280, 820, 20] },
];
let TREES = [];
{
  let k = 0;
  ROWS.forEach((r, ri) => r.xs.forEach((x, i) => {
    const s = lerp(r.s[0], r.s[1], hash(ri * 17 + i * 3.7));
    TREES.push({ x: x + (hash(i * 9 + ri) - .5) * 40, by: r.y + (hash(i * 5 + ri * 2) - .5) * 30, s, tone: r.tone, depth: ri, seed: 10 + ri * 20 + i,
      lean: (hash(i * 13 + ri) - .5) * .16, t0: T_FOREST + k * BEAT / 2 + ri * .12, dur: .5 + .12 * (2 - ri) });
    k++;
  }));
}

// —— one pine: a leaning trunk, a few branches, needle masses (wet wash) with dark needle fans (dry) ——
function buildPine(o) {
  const { x, by, s, seed, lean } = o, h = 560 * s, tn = o.tone;
  const top = [x + lean * h, by - h];
  const trunk = mk([[x, by, 1], [x + lean * h * .35 + 8 * s, by - h * .4, .92], [x + lean * h * .75 - 6 * s, by - h * .78, .75], [top[0], top[1], .45]],
    { w: 34 * s + 3, tone: TONE.nong * tn, dry: .55, wet: .2, prof: 'brush', side: .8, darkDir: [1, 0], seed: seed * 7 + 1, rough: .14 });
  const at = u => [lerp(x, top[0], u) + Math.sin(u * 3) * 6 * s, lerp(by, top[1], u)];
  const branches = [], clusters = [];
  const nb = s > .5 ? 6 : 4;
  for (let i = 0; i < nb; i++) {
    const u = .42 + i / (nb - 1) * .52, side = i % 2 ? 1 : -1, [bx, bys] = at(u);
    const len = (230 - 150 * u) * s * (.85 + .3 * hash(seed + i)), droop = (18 + 20 * hash(seed * 3 + i)) * s;
    const ex = bx + side * len, ey = bys - 10 * s + droop;
    branches.push(mk([[bx, bys, 1], [bx + side * len * .5, bys - 14 * s, .8], [ex, ey, .5]],
      { w: (12 - 6 * u) * s + 2, tone: TONE.nong * tn, dry: .5, prof: 'nail', seed: seed * 11 + i, rough: .2 }));
    // needle pads along the branch: a flat wash and, for the nearer trees, a fan of short dark needles above it
    for (const f of [.55, 1]) {
      const cx = lerp(bx, ex, f), cy = lerp(bys, ey, f) - 12 * s, rx = (len * .42 + 40 * s) * (f < 1 ? .8 : 1), ry = 30 * s + 6;
      const poly = Array.from({ length: 12 }, (_, j) => { const a = j / 12 * Math.PI * 2, k = 1 + .25 * (vnoise(seed + i * 4 + j * .9 + f * 7) - .5);
        return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k * (Math.sin(a) < 0 ? 1.25 : .7)]; });
      const fan = [];
      if (s > .7) for (const [ox, n0] of [[-.35, 0], [.3, 7]]) {          // two needle bursts radiating from one point
        const px = cx + ox * rx, py = cy + ry * .35;
        for (let j = 0; j < 7; j++) {
          const a = -Math.PI / 2 + (j / 6 - .5) * 2.2 + (hash(seed + i * 5 + j + n0) - .5) * .2, r1 = ry * (1.35 + .45 * hash(seed + j + n0 + i * 9));
          fan.push(mk([[px + Math.cos(a) * 6, py + Math.sin(a) * 6, 1], [px + Math.cos(a) * r1, py + Math.sin(a) * r1, .7]],
            { w: 3.6 * s + 1, tone: TONE.jiao * tn, dry: .3, prof: 'nail', seed: seed * 31 + i * 17 + j + n0, rough: .15 }));
        }
      }
      clusters.push({ poly, fan, a: (f < 1 ? .3 : .42) * tn, i });
    }
  }
  // crown pad at the top
  const crown = Array.from({ length: 12 }, (_, j) => { const a = j / 12 * Math.PI * 2; return [top[0] + Math.cos(a) * 70 * s, top[1] + 10 * s + Math.sin(a) * 34 * s * (Math.sin(a) < 0 ? 1.3 : .7)]; });
  clusters.push({ poly: crown, fan: [], a: .42 * tn, i: nb });
  return { ...o, trunk, branches, clusters, top };
}
function paintPine(T, p, mist) {
  if (p <= 0) return;
  draw(L, T.trunk, seg(p, 0, .4));
  T.branches.forEach((b, i) => draw(L, b, seg(p, .3 + i * .05, .55 + i * .05)));
  T.clusters.forEach(c => {
    const q = seg(p, .45 + c.i * .05, .8 + c.i * .03);
    if (q > 0) mass(A.cw, c.poly, c.a * ss(q), 6 * T.s + 2, T.seed * 5 + c.i);
    const qf = seg(p, .6 + c.i * .04, 1);
    if (qf > 0) drawSeq(L, c.fan, qf, 1, .4);
  });
  // mist swallows the foot of the farther trees
  if (mist > 0) {
    for (const c of [A.cw, A.cd]) {
      c.save(); c.globalCompositeOperation = 'destination-out';
      const g = c.createLinearGradient(0, T.by - 160 * T.s, 0, T.by + 10);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${mist})`);
      c.fillStyle = g; c.fillRect(T.x - 320 * T.s, T.by - 160 * T.s, 640 * T.s, 200 * T.s); c.restore();
    }
  }
}

let hero, trees, ground, groundFar;
function build() {
  hero = buildPine(HERO);
  trees = TREES.map(buildPine);
  ground = mk([[300, 1336, .6], [540, 1334, 1], [790, 1338, .5]], { w: 22, tone: TONE.dan, dry: .7, wet: .5, prof: 'tip', seed: 91, rough: .2 });
  groundFar = mk([[-40, 1420, .7], [540, 1410, 1], [1120, 1424, .7]], { w: 26, tone: TONE.qing, dry: .75, wet: .6, prof: 'tip', seed: 92, rough: .25 });
}

function text(str, x, y, size, a, mark = true) {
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
  // close on the lone pine, then a long pull back as the forest gathers
  const z = lerp(1.42, 1.0, ss(seg(t, 3.3, 7.6))), fx = 540, fy = 1060;
  A.xf(z, fx * (1 - z), fy * (1 - z));
  // far → near, so nearer ink sits over the mist of the farther rows
  for (let d = 2; d >= 0; d--) {
    if (d === 1) draw(L, groundFar, seg(t, T_FOREST + 1.5, T_FOREST + 2.6), .8);
    trees.forEach(T => { if (T.depth === d) paintPine(T, seg(t, T.t0, T.t0 + T.dur), d === 2 ? .85 : d === 1 ? .5 : 0); });
  }
  draw(L, ground, seg(t, .1, .7));
  paintPine(hero, seg(t, HERO.t0, HERO.t0 + HERO.dur), 0);
  A.xf(1, 0, 0);
  text('Atalar sözi', 700, 190, 44, .75 * fade(t, .4, 10.5, .6, .3), false);
  text('Bir agaçdan…', 110, 520, 96, fade(t, 1.2, 5.3));
  text('…tokaý bolmaz.', 250, 1640, 100, fade(t, 5.85, 10.3));
  const sa = seg(t, 8.65, 8.85); if (sa > 0) { const s = 1 + .35 * (1 - eo(sa)); seal(A.cc, 860 - 40 * (s - 1), 1700 - 40 * (s - 1), 88 * s, sa); }
  comp(A, null, { bleed: 5, rim: .9, vig: .2, warm: .45 });
}
window.render = render;
window.TEXTS = t => [];

(async () => {
  await document.fonts.load('italic 500 96px "Cormorant Garamond"');
  build();
  window.READY = true;
})();
