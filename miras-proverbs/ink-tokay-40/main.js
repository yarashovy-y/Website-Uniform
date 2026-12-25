// Bir agaçdan tokaý bolmaz — a 40 s ink-brush reel (1080×1920). Engine: ink.js + comp.js (Lemo-Opuscar ink wash).
// A lone pine on the plain. The wind rises and it fights alone, losing needles. Its seeds fall and sprout;
// years pass and they grow into a forest. When the wind returns, the trees stand together. Then the proverb.
import { clamp, lerp, seg, ss, eo, vnoise, hash } from '/core/lib.js';
import { mk, draw, drawSeq, blot, mass, TONE } from './ink.js';
import { makeComp, layerSet } from './comp.js';

const W = 1080, H = 1920, VERM = [176, 46, 34];
window.DUR = 40;
const BEAT = .5568, beat = k => .39 + k * BEAT;                 // "Sorama" from 0:21; a bar is 4 beats
const comp = makeComp(document.getElementById('c'));
const A = layerSet(W, H), L = A.ink;

// —— acts, on the bars ——
const T = {
  wind1: beat(11), wind1End: beat(23),                           //  6.52 – 13.20  the lone tree fights the wind
  seeds: beat(23), sprout0: beat(27),                            // 13.20 – 19.88  seeds fall and sprout
  grow0: beat(36), growEnd: beat(51),                            // 20.43 – 28.79  the forest grows
  wind2: beat(51), wind2End: beat(61),                           // 28.79 – 34.35  together against the wind
  prov: beat(61), prov2: beat(63), seal: beat(67),               // 34.35 / 35.47 / 37.70
};
const LINES = [
  [['Meýdanda ýeke agaç.'], 1.0, 6.3],
  [['Ýel turanda,', 'ol ýeke özi göreşýär.'], 6.9, 12.9],
  [['Ýöne onuň tohumlary', 'ýere düşýär.'], 13.6, 19.6],
  [['Ýyllar geçýär,', 'agaçlar köpelýär.'], 20.3, 28.4],
  [['Indi ýel gelse-de,', 'olar bile durýar.'], 29.1, 34.0],
];

const HERO = { x: 540, by: 1330, s: 1, tone: 1, seed: 1, lean: -.06 };
const ROWS = [
  { y: 1395, s: [.78, .95], tone: .92, xs: [150, 905, -20, 1080] },
  { y: 1290, s: [.52, .64], tone: .5, xs: [330, 760, 60, 1000, 210, 880] },
  { y: 1225, s: [.33, .42], tone: .3, xs: [430, 640, 120, 960, 280, 820, 20] },
];
const TREES = [];
{ let k = 0;
  ROWS.forEach((r, ri) => r.xs.forEach((x, i) => {
    TREES.push({ x: x + (hash(i * 9 + ri) - .5) * 40, by: r.y + (hash(i * 5 + ri * 2) - .5) * 30, s: lerp(r.s[0], r.s[1], hash(ri * 17 + i * 3.7)), tone: r.tone, depth: ri,
      seed: 10 + ri * 20 + i, lean: (hash(i * 13 + ri) - .5) * .16, k,
      tSprout: T.sprout0 + k * BEAT / 2, tGrow: T.grow0 + k * BEAT / 2, dur: 1.6 + .2 * (2 - ri), ph: hash(k * 3.3) * 6.28 });
    k++;
  })); }

// —— one pine: leaning trunk, branches, needle pads (wet wash) with needle bursts (dry) on the near trees ——
function buildPine(o) {
  const { x, by, s, seed, lean } = o, h = 560 * s, tn = o.tone, top = [x + lean * h, by - h];
  const trunk = mk([[x, by, 1], [x + lean * h * .35 + 8 * s, by - h * .4, .92], [x + lean * h * .75 - 6 * s, by - h * .78, .75], [top[0], top[1], .45]],
    { w: 34 * s + 3, tone: TONE.nong * tn, dry: .55, wet: .2, prof: 'brush', side: .8, darkDir: [1, 0], seed: seed * 7 + 1, rough: .14 });
  const at = u => [lerp(x, top[0], u) + Math.sin(u * 3) * 6 * s, lerp(by, top[1], u)];
  const branches = [], clusters = [], nb = s > .5 ? 6 : 4;
  for (let i = 0; i < nb; i++) {
    const u = .42 + i / (nb - 1) * .52, side = i % 2 ? 1 : -1, [bx, bys] = at(u);
    const len = (230 - 150 * u) * s * (.85 + .3 * hash(seed + i)), droop = (18 + 20 * hash(seed * 3 + i)) * s, ex = bx + side * len, ey = bys - 10 * s + droop;
    branches.push(mk([[bx, bys, 1], [bx + side * len * .5, bys - 14 * s, .8], [ex, ey, .5]], { w: (12 - 6 * u) * s + 2, tone: TONE.nong * tn, dry: .5, prof: 'nail', seed: seed * 11 + i, rough: .2 }));
    for (const f of [.55, 1]) {
      const cx = lerp(bx, ex, f), cy = lerp(bys, ey, f) - 12 * s, rx = (len * .42 + 40 * s) * (f < 1 ? .8 : 1), ry = 30 * s + 6;
      const poly = Array.from({ length: 12 }, (_, j) => { const a = j / 12 * Math.PI * 2, k = 1 + .25 * (vnoise(seed + i * 4 + j * .9 + f * 7) - .5);
        return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k * (Math.sin(a) < 0 ? 1.25 : .7)]; });
      const fan = [];
      if (s > .7) for (const [ox, n0] of [[-.35, 0], [.3, 7]]) {
        const px = cx + ox * rx, py = cy + ry * .35;
        for (let j = 0; j < 7; j++) {
          const a = -Math.PI / 2 + (j / 6 - .5) * 2.2 + (hash(seed + i * 5 + j + n0) - .5) * .2, r1 = ry * (1.35 + .45 * hash(seed + j + n0 + i * 9));
          fan.push(mk([[px + Math.cos(a) * 6, py + Math.sin(a) * 6, 1], [px + Math.cos(a) * r1, py + Math.sin(a) * r1, .7]], { w: 3.6 * s + 1, tone: TONE.jiao * tn, dry: .3, prof: 'nail', seed: seed * 31 + i * 17 + j + n0, rough: .15 }));
        }
      }
      clusters.push({ poly, fan, a: (f < 1 ? .3 : .42) * tn, i, cx, cy });
    }
  }
  const crown = Array.from({ length: 12 }, (_, j) => { const a = j / 12 * Math.PI * 2; return [top[0] + Math.cos(a) * 70 * s, top[1] + 10 * s + Math.sin(a) * 34 * s * (Math.sin(a) < 0 ? 1.3 : .7)]; });
  clusters.push({ poly: crown, fan: [], a: .42 * tn, i: nb, cx: top[0], cy: top[1] + 10 * s });
  // a sprout: a short stem and two tiny needle tufts
  const sp = 1.4 * Math.max(s, .4);
  const sprout = [mk([[x, by, 1], [x + 2 * sp, by - 16 * sp, .8], [x, by - 30 * sp, .5]], { w: 4 * sp + 1, tone: TONE.nong * Math.max(tn, .5), dry: .4, prof: 'nail', seed: seed * 3 + 7 }),
    mk([[x, by - 22 * sp, 1], [x - 12 * sp, by - 34 * sp, .6]], { w: 3 * sp + 1, tone: TONE.jiao * Math.max(tn, .5), dry: .3, prof: 'nail', seed: seed * 3 + 8 }),
    mk([[x + 1, by - 26 * sp, 1], [x + 13 * sp, by - 38 * sp, .6]], { w: 3 * sp + 1, tone: TONE.jiao * Math.max(tn, .5), dry: .3, prof: 'nail', seed: seed * 3 + 9 })];
  return { ...o, trunk, branches, clusters, top, sprout };
}
// paint a pine: p = painting progress, am = needle density (the lone tree thins in the storm),
// bend = shear about the foot (wind), g = growth scale about the foot
function paintPine(P, p, { am = 1, bend = 0, g = 1, mist = 0, grow = false } = {}) {
  if (p <= 0) return;
  for (const c of [A.cw, A.cd]) { c.save(); c.translate(P.x, P.by); c.transform(1, 0, -bend, 1, 0, 0); c.scale(g, g); c.translate(-P.x, -P.by); }
  const k = grow ? .55 : 1;                                     // a growing tree leafs out while it rises
  draw(L, P.trunk, seg(p, 0, .4 * k));
  P.branches.forEach((b, i) => draw(L, b, seg(p, (.3 + i * .05) * k, (.55 + i * .05) * k)));
  P.clusters.forEach(c => {
    const q = seg(p, (.45 + c.i * .05) * k, (.8 + c.i * .03) * k);
    if (q > 0) mass(A.cw, c.poly, c.a * ss(q) * am, 6 * P.s + 2, P.seed * 5 + c.i);
    const qf = seg(p, (.6 + c.i * .04) * k, grow ? .9 : 1);
    if (qf > 0) drawSeq(L, c.fan, qf, clamp(am * 1.1), .4);
  });
  if (mist > 0) for (const c of [A.cw, A.cd]) {                // mist swallows the foot of the farther trees
    c.save(); c.globalCompositeOperation = 'destination-out';
    const gr = c.createLinearGradient(0, P.by - 160 * P.s, 0, P.by + 10); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${mist})`);
    c.fillStyle = gr; c.fillRect(P.x - 320 * P.s, P.by - 160 * P.s, 640 * P.s, 200 * P.s); c.restore();
  }
  for (const c of [A.cw, A.cd]) c.restore();
}

let hero, trees, ground, groundFar, gusts, needles, seeds;
function build() {
  hero = buildPine(HERO);
  trees = TREES.map(buildPine);
  ground = mk([[300, 1336, .6], [540, 1334, 1], [790, 1338, .5]], { w: 22, tone: TONE.dan, dry: .7, wet: .5, prof: 'tip', seed: 91, rough: .2 });
  groundFar = mk([[-40, 1420, .7], [540, 1410, 1], [1120, 1424, .7]], { w: 26, tone: TONE.qing, dry: .75, wet: .6, prof: 'tip', seed: 92, rough: .25 });
  // wind: long dry streaks across the sheet; a strong storm, then a lighter wind over the forest
  gusts = [];
  const gust = (t0, t1, n, strong, sd) => { for (let i = 0; i < n; i++) {
    const y = 800 + hash(sd + i * 3.1) * 540, x0 = -260 + hash(sd + i * 5.7) * 200, len = 900 + 500 * hash(sd + i * 7.3), cy = (hash(sd + i * 2.3) - .5) * 80;
    gusts.push({ t: lerp(t0, t1, i / n) + hash(sd + i) * .3, s: mk([[x0, y, .4], [x0 + len * .5, y + cy, 1], [x0 + len, y - cy * .5, .3]],
      { w: strong ? 9 + 7 * hash(i + sd) : 5 + 4 * hash(i + sd), tone: strong ? TONE.zhong : TONE.dan, dry: .82, prof: 'tip', seed: sd * 50 + i, rough: .3 }) });
  } };
  gust(T.wind1 - .1, T.wind1End - 1.2, 26, true, 3);
  gust(T.wind2 - .1, T.wind2End - 1.0, 14, false, 7);
  // needles torn from the lone tree
  const cl = hero.clusters;
  needles = Array.from({ length: 60 }, (_, i) => { const c = cl[i % cl.length];
    return { x: c.cx + (hash(i * 3.7) - .5) * 90, y: c.cy + (hash(i * 5.3) - .5) * 30, t: lerp(T.wind1 + .6, T.wind1End - 1.6, hash(i * 1.9)), d: 1.4 + .8 * hash(i * 2.9), rot: hash(i) * 6,
      s: mk([[0, 0, 1], [9 + 6 * hash(i), -4, .6]], { w: 3.4, tone: TONE.jiao, dry: .3, prof: 'nail', seed: 300 + i }) }; });
  // seeds: from the crown down to where each new tree will stand
  seeds = TREES.map((Tr, i) => { const c = cl[(i * 5) % cl.length]; return { sx: c.cx, sy: c.cy, ex: Tr.x, ey: Tr.by - 6, t: Tr.tSprout - 1.8, d: 1.7, i }; });
}

function text(lines, cx, y, size, a, mark = false, gap = 1.18) {
  if (a <= 0) return;
  for (const [ctx, k] of [[A.cw, clamp(1 - a) * .8], [A.cd, 1 - clamp(1 - a) * .5]]) {    // wet first, then dry
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = clamp(a * k * .92); ctx.fillStyle = '#000';
    ctx.font = `italic 500 ${size}px "Cormorant Garamond"`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    lines.forEach((s, i) => ctx.fillText(s, cx, y + i * size * gap)); ctx.restore();
  }
  if (mark) { const c = A.cc, s = size * .26; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.font = `italic 500 ${size}px "Cormorant Garamond"`;
    const w0 = c.measureText(lines[0]).width; c.globalAlpha = clamp(a * .92); c.fillStyle = `rgb(${VERM})`; c.fillRect(cx - w0 / 2 - s * 2, y - size * .34 - s / 2, s, s); c.restore(); }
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
const fade = (t, a, b, i = .35, o = .4) => Math.min(ss(seg(t, a, a + i)), 1 - ss(seg(t, b - o, b)));
// piecewise camera keys [t, zoom, cx, cy], smoothstep between keys
const CAM = [[0, 1.42, 540, 1060], [6.4, 1.42, 540, 1060], [12.8, 1.5, 560, 1040], [14.2, 1.5, 560, 1040], [19.6, 1.2, 540, 1150],
  [20.6, 1.2, 540, 1150], [27.6, 1.0, 540, 1060], [34.3, 1.03, 540, 1060], [40, 1.07, 540, 1040]];
function cam(t) { for (let i = 0; i < CAM.length - 1; i++) { const a = CAM[i], b = CAM[i + 1]; if (t <= b[0]) { const k = ss(seg(t, a[0], b[0])); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)]; } } return CAM[CAM.length - 1].slice(1); }

function render(t) {
  A.clear();
  let [z, cx, cy] = cam(t);
  const shake = Math.min(ss(seg(t, T.wind1, T.wind1 + 1)), 1 - ss(seg(t, T.wind1End - 1.5, T.wind1End)));
  cx += shake * 5 * Math.sin(t * 23); cy += shake * 3 * Math.sin(t * 17 + 1);
  A.xf(z, 540 - z * cx, 1060 - z * cy);
  // wind strength: storm in act 2 (gusting), a lighter steady wind in act 5
  const storm = Math.min(ss(seg(t, T.wind1, T.wind1 + 1.2)), 1 - ss(seg(t, T.wind1End - 1.5, T.wind1End)));
  const breeze = Math.min(ss(seg(t, T.wind2, T.wind2 + 1)), 1 - ss(seg(t, T.wind2End - 1.2, T.wind2End)));
  const heroBend = storm * (.2 + .07 * Math.sin(t * 5.2) + .04 * Math.sin(t * 8.9)) + breeze * (.06 + .02 * Math.sin(t * 3.1));
  const thin = 1 - .4 * seg(t, T.wind1 + .6, T.wind1End - 1);
  // forest: far → near; each tree grows from its sprout
  for (let d = 2; d >= 0; d--) {
    if (d === 1) draw(L, groundFar, seg(t, T.grow0 + 1, T.grow0 + 2.4), .8);
    trees.forEach(P => { if (P.depth !== d) return;
      const sp = seg(t, P.tSprout, P.tSprout + .35), gp = seg(t, P.tGrow, P.tGrow + P.dur);
      const bend = breeze * (.06 + .02 * Math.sin(t * 3.1 + P.ph * .4)) * (1 - .25 * d);
      if (gp < .35) for (const c of [A.cw, A.cd]) { c.save(); c.globalAlpha = 1; }
      if (sp > 0 && gp < .35) { const a = 1 - seg(gp, .1, .35); drawSeq(L, P.sprout, sp, a, .3); }
      if (gp < .35) for (const c of [A.cw, A.cd]) c.restore();
      paintPine(P, gp, { g: lerp(.12, 1, eo(gp)), bend, grow: true, mist: d === 2 ? .85 : d === 1 ? .5 : 0 });
    });
  }
  draw(L, ground, seg(t, .1, .7));
  paintPine(hero, seg(t, .25, 1.75), { am: thin, bend: heroBend });
  // torn needles fly with the storm
  for (const n of needles) { const u = seg(t, n.t, n.t + n.d); if (u <= 0 || u >= 1) continue;
    const x = n.x + 620 * u + 40 * Math.sin(u * 9 + n.rot), y = n.y - 60 * Math.sin(Math.PI * u) + 260 * u * u;
    for (const c of [A.cw, A.cd]) { c.save(); c.translate(x, y); c.rotate(n.rot + u * 7); }
    draw(L, n.s, 1, 1 - u); for (const c of [A.cw, A.cd]) c.restore(); }
  // wind streaks: drawn fast left → right, then dry away
  for (const g of gusts) { const p = seg(t, g.t, g.t + .45), a = 1 - seg(t, g.t + .45, g.t + 1.1); if (p > 0 && a > 0) draw(L, g.s, p, a * .8); }
  // seeds drift down, fluttering
  for (const s of seeds) { const u = seg(t, s.t, s.t + s.d); if (u <= 0) continue;
    const e = u < 1 ? ss(u) : 1, x = lerp(s.sx, s.ex, e) + 26 * Math.sin(u * 8 + s.i) * (1 - u), y = lerp(s.sy, s.ey, e) - 90 * Math.sin(Math.PI * u);
    const a = u < 1 ? .9 : .9 * (1 - seg(t, s.t + s.d, s.t + s.d + .6));
    blot(A.cd, x, y, 7, a, u * 9 + s.i, .55, s.i); blot(A.cw, x + 10 * Math.cos(u * 9 + s.i), y + 10 * Math.sin(u * 9 + s.i), 9, a * .4, u * 9, .4, s.i + 50); }
  A.xf(1, 0, 0);
  // words: a quiet title; the story in the empty sky; the proverb last
  text(['Atalar sözi'], 880, 190, 44, .75 * fade(t, .4, 40.5, .6, .3));
  for (const [ls, a, b] of LINES) text(ls, 540, 400, 76, fade(t, a, b));
  text(['Bir agaçdan'], 540, 420, 104, fade(t, T.prov + .25, 40.5, .45, .3), true);
  text(['tokaý bolmaz.'], 540, 540, 104, fade(t, T.prov2, 40.5, .45, .3));
  const sa = seg(t, T.seal, T.seal + .2); if (sa > 0) { const s = 1 + .35 * (1 - eo(sa)); seal(A.cc, 860 - 40 * (s - 1), 1700 - 40 * (s - 1), 88 * s, sa); }
  comp(A, null, { bleed: 5, rim: .9, vig: .2, warm: .45 });
}
window.render = render;
window.TEXTS = t => [];

(async () => {
  await document.fonts.load('italic 500 96px "Cormorant Garamond"');
  build();
  window.READY = true;
})();
