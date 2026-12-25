// Daş atana aş at — a 40 s ink-brush reel (1080×1920). Engine: ink.js + comp.js (Lemo-Opuscar ink wash).
// A boy throws a stone into an old man's apricot garden. The old man does not get angry: he picks up the stone and
// holds out a round loaf of bread over the fence. The boy, ashamed, drops the stone he held. Next spring the
// apricot tree blossoms over the two of them, friends.
import { clamp, lerp, seg, ss, eo, vnoise, hash } from '/core/lib.js';
import { mk, draw, blot, mass, TONE } from './ink.js';
import { makeComp, layerSet } from './comp.js';

const W = 1080, H = 1920, VERM = [176, 46, 34];
window.DUR = 40;
const BEAT = .5568, beat = k => .39 + k * BEAT;                 // "Sorama" from 0:21; a bar is 4 beats
const comp = makeComp(document.getElementById('c'));
const A = layerSet(W, H), L = A.ink;

const GY = 1350, TREE = [780, GY], CANOPY = [770, 1000], FENCE = [450, 1150];
const T = { throw: beat(6), impact: beat(6) + .5, bow: 7.4, pick: 8.0, walk0: 13.8, walk1: 16.6, offer: 16.6, step0: 17.6, step1: 19.4,
  take: 22.4, drop: beat(43), spring: beat(51), prov: beat(61), prov2: beat(62.5), seal: beat(67) };
const LINES = [
  [['Bir oglan goňşusynyň', 'bagyna daş atdy.'], 1.0, 6.3],
  [['Ýaşuly gaharlanmady.'], 6.9, 12.9],
  [['Ol oglana', 'bir çörek uzatdy.'], 13.6, 20.6],
  [['Oglan utandy,', 'elindäki daşy taşlady.'], 21.4, 28.4],
  [['Şondan soň', 'olar dost boldular.'], 29.1, 34.0],
];
const fade = (t, a, b, i = .35, o = .4) => Math.min(ss(seg(t, a, a + i)), 1 - ss(seg(t, b - o, b)));
const keyc = (t, K) => { if (t <= K[0][0]) return K[0].slice(1); for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) { const k = ss(seg(t, K[i][0], K[i + 1][0])); return K[i].slice(1).map((v, j) => lerp(v, K[i + 1][j + 1], k)); } return K[K.length - 1].slice(1); };
const CAM = [[0, 1.45, 560, 1140], [6.6, 1.45, 560, 1140], [7.8, 1.65, 800, 1240], [13.0, 1.65, 800, 1240], [14.4, 1.45, 580, 1170], [20.9, 1.45, 540, 1170],
  [22.0, 1.8, 400, 1250], [28.6, 1.8, 400, 1250], [30.0, 1.4, 760, 1140], [40, 1.35, 760, 1130]];

let tree, fence, ground, leaves, fruit, blossom, petals;
function build() {
  const [tx, ty] = TREE;
  tree = [
    mk([[tx, ty, 1], [tx - 14, ty - 120, .9], [tx + 10, ty - 230, .8], [tx - 8, ty - 330, .6]], { w: 30, tone: TONE.nong, dry: .6, wet: .2, prof: 'brush', side: .8, darkDir: [1, 0], seed: 1, rough: .2 }),
    ...[[[tx + 4, ty - 220], [tx - 90, ty - 290], [tx - 170, ty - 320]], [[tx + 6, ty - 240], [tx + 100, ty - 300], [tx + 180, ty - 330]], [[tx - 6, ty - 300], [tx - 40, ty - 380], [tx - 60, ty - 440]],
      [[tx - 4, ty - 310], [tx + 50, ty - 390], [tx + 90, ty - 430]], [[tx - 10, ty - 160], [tx - 80, ty - 200], [tx - 130, ty - 190]]]
      .map((p, i) => mk(p, { w: 12 - i, tone: TONE.nong, dry: .55, prof: 'nail', seed: 10 + i, rough: .25 })),
  ];
  const cl = [[-140, -10, 90, 55], [0, -60, 120, 70], [140, -20, 95, 55], [-70, 60, 90, 45], [80, 55, 95, 45], [-30, -140, 85, 50], [60, -120, 80, 45]];
  tree.clusters = cl.map(([dx, dy, rx, ry], i) => Array.from({ length: 12 }, (_, j) => { const a = j / 12 * Math.PI * 2, k = 1 + .22 * (vnoise(i * 5 + j * .8) - .5); return [CANOPY[0] + dx + Math.cos(a) * rx * k, CANOPY[1] + dy + Math.sin(a) * ry * k]; }));
  const inCanopy = i => { const c = cl[i % cl.length], a = hash(i * 3.7) * Math.PI * 2, r = .7 * Math.sqrt(hash(i * 5.9)); return [CANOPY[0] + c[0] + Math.cos(a) * c[2] * r, CANOPY[1] + c[1] + Math.sin(a) * c[3] * r]; };
  leaves = Array.from({ length: 60 }, (_, i) => { const [x, y] = inCanopy(i + 3); return { x, y, r: 5 + 5 * hash(i * 2.1), rot: hash(i) * 3 }; });
  fruit = Array.from({ length: 16 }, (_, i) => { const [x, y] = inCanopy(i * 7 + 1); return { x, y: y + 10, r: 8 + 2 * hash(i) }; });
  blossom = Array.from({ length: 46 }, (_, i) => { const [x, y] = inCanopy(i * 5 + 2); return { x, y, r: 5 + 4 * hash(i * 1.7), t: T.spring + .4 + (i % 16) * BEAT / 2 + hash(i) * .1 }; });
  petals = Array.from({ length: 10 }, (_, i) => ({ x: CANOPY[0] + (hash(i * 4.4) - .5) * 300, y: CANOPY[1] + (hash(i * 8.1) - .2) * 100, t: T.spring + 2 + i * .35 }));
  fence = [];
  for (let x = FENCE[0], i = 0; x <= FENCE[1]; x += 30, i++) { const h = 100 + 26 * hash(i * 3.3); fence.push(mk([[x + (hash(i) - .5) * 4, GY + 4, 1], [x + (hash(i * 2) - .5) * 8, GY - h, .6]], { w: 7, tone: TONE.nong, dry: .55, prof: 'nail', seed: 40 + i, rough: .3 })); }
  fence.push(mk([[FENCE[0] - 10, GY - 70, .6], [800, GY - 76, 1], [FENCE[1] + 10, GY - 70, .6]], { w: 6, tone: TONE.zhong, dry: .6, prof: 'tip', seed: 90 }));
  fence.push(mk([[FENCE[0] - 10, GY - 30, .6], [800, GY - 34, 1], [FENCE[1] + 10, GY - 28, .6]], { w: 6, tone: TONE.zhong, dry: .6, prof: 'tip', seed: 91 }));
  ground = mk([[-40, GY + 6, .5], [540, GY + 2, 1], [1120, GY + 8, .5]], { w: 16, tone: TONE.dan, dry: .7, wet: .4, prof: 'tip', seed: 95, rough: .25 });
}

// —— a figure in world space. dir = +1 faces right, -1 faces left; hands are local [x,y] (or world with hfw/hbw) ——
function figure(o) {
  const { x, gy, s, dir, am = 1 } = o; if (am <= 0) return {};
  const lean = o.lean || 0, sq = o.sq || 1, ca = Math.cos(lean), sa = Math.sin(lean);
  const P = (lx, ly) => { ly *= sq; const rx = lx * ca - ly * sa, ry = lx * sa + ly * ca; return [x + dir * rx * s, gy + ry * s]; };
  const toLocal = ([wx, wy]) => [(wx - x) / s * dir, (wy - gy) / s];          // (ignores lean; used only when standing)
  const ph = (o.walk || 0) * Math.PI, sw = o.walk ? Math.sin(ph) : 0;
  for (const k of [1, -1]) draw(L, mk([P(0, -62), P(k * 14 * sw + 3, -30), P(k * 20 * sw + 4, -1)], { w: 8 * s, tone: TONE.nong, dry: .45, prof: 'even', seed: 50 + k + (o.seed || 0) }), 1, am);
  mass(A.cw, [P(-19, -128), P(18, -130), P(28, -50), P(-26, -48)], .55 * am, 3, 60 + (o.seed || 0));
  draw(L, mk([P(-19, -126), P(-25, -52)], { w: 6 * s, tone: TONE.jiao, dry: .5, prof: 'nail', seed: 61 + (o.seed || 0) }), 1, am);
  if (o.sash) draw(L, mk([P(-22, -88), P(24, -90)], { w: 5 * s, tone: TONE.jiao, dry: .4, prof: 'even', seed: 62 }), 1, am);
  const hd = o.headDown || 0, head = P(4, -143 + hd);
  blot(A.cd, head[0], head[1], 10 * s, .6 * am, 0, 1.1, 63 + (o.seed || 0));
  if (o.hat === 'telpek') mass(A.cw, Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2, p = P(4 + Math.cos(a) * 17, -160 + hd + Math.sin(a) * 13); return p; }), .9 * am, 3, 64);
  else mass(A.cw, Array.from({ length: 12 }, (_, i) => { const a = Math.PI + i / 11 * Math.PI; return P(4 + Math.cos(a) * 12, -148 + hd + Math.sin(a) * 10); }), .9 * am, 2, 65);
  if (o.beard) draw(L, mk([P(-2, -136 + hd), P(8, -118 + hd), P(14, -134 + hd)], { w: 4 * s, tone: TONE.dan, dry: .5, prof: 'tip', seed: 66 }), 1, am);
  const arm = (sh, hand, sd) => { const h = o[hand + 'w'] ? toLocal(o[hand + 'w']) : (o[hand] || (hand === 'hf' ? [22, -78] : [-14, -76]));
    const el = [(sh[0] + h[0]) / 2 + 2, (sh[1] + h[1]) / 2 + 8];
    draw(L, mk([P(...sh), P(...el), P(...h)], { w: 6 * s, tone: TONE.nong, dry: .5, prof: 'even', seed: sd }), 1, am);
    const w = P(...h); blot(A.cd, w[0], w[1], 4.5 * s, .55 * am, 0, 1, sd + 3); return w; };
  const hb = arm([-6, -120], 'hb', 70 + (o.seed || 0)), hf = arm([10, -118], 'hf', 74 + (o.seed || 0));
  return { hf, hb };
}
function stone(x, y, a = 1, r = 9) { if (a > 0) { blot(A.cd, x, y, r, .8 * a, .4, .8, 7); blot(A.cw, x + 2, y + 1, r * 1.2, .25 * a, .4, .8, 8); } }
function bread(x, y, a = 1, s = 1) {                              // a round Turkmen loaf (çörek): disc, rim, stamped dots
  if (a <= 0) return;
  mass(A.cw, Array.from({ length: 16 }, (_, i) => { const t = i / 16 * Math.PI * 2; return [x + Math.cos(t) * 26 * s, y + Math.sin(t) * 22 * s]; }), .3 * a, 2, 9);
  draw(L, mk(Array.from({ length: 17 }, (_, i) => { const t = i / 16 * Math.PI * 2; return [x + Math.cos(t) * 25 * s, y + Math.sin(t) * 21 * s]; }), { w: 4 * s, tone: TONE.nong, dry: .45, prof: 'even', seed: 10 }), 1, a);
  for (let i = 0; i < 7; i++) { const t = i / 7 * Math.PI * 2; blot(A.cd, x + Math.cos(t) * 10 * s, y + Math.sin(t) * 8 * s, 1.8 * s, .7 * a, 0, 1, i); }
  blot(A.cd, x, y, 2 * s, .7 * a, 0, 1, 11);
}
function text(lines, cx, y, size, a, mark = false, gap = 1.18) {
  if (a <= 0) return;
  for (const [ctx, k] of [[A.cw, clamp(1 - a) * .8], [A.cd, 1 - clamp(1 - a) * .5]]) {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = clamp(a * k * .92); ctx.fillStyle = '#000';
    ctx.font = `italic 500 ${size}px "Cormorant Garamond"`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    lines.forEach((s, i) => ctx.fillText(s, cx, y + i * size * gap)); ctx.restore();
  }
  if (mark) { const c = A.cc, s = size * .26; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.font = `italic 500 ${size}px "Cormorant Garamond"`;
    const w0 = c.measureText(lines[0]).width; c.globalAlpha = clamp(a * .92); c.fillStyle = `rgb(${VERM})`; c.fillRect(cx - w0 / 2 - s * 2, y - size * .34 - s / 2, s, s); c.restore(); }
}
function seal(c, x, y, S, am) {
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
const vdab = (x, y, r, a) => { const c = A.cc; c.save(); c.globalAlpha = clamp(a); c.fillStyle = `rgb(${VERM})`; c.beginPath(); c.ellipse(x, y, r, r * .9, 0, 0, 7); c.fill(); c.restore(); };
const bz = (a, b, c, u) => { const v = 1 - u; return [v * v * a[0] + 2 * v * u * b[0] + u * u * c[0], v * v * a[1] + 2 * v * u * b[1] + u * u * c[1]]; };

function render(t) {
  A.clear();
  const [z, cx, cy] = keyc(t, CAM);
  A.xf(z, 540 - z * cx, 1060 - z * cy);
  const spring = ss(seg(t, T.spring, T.spring + 1));               // the cut to next spring
  draw(L, ground, seg(t, .1, .8));
  // the apricot tree: trunk, branches, leaf masses and dabs; apricots in summer, blossom in spring
  tree.forEach((s, i) => draw(L, s, seg(t, .2 + i * .1, .9 + i * .1)));
  tree.clusters.forEach((poly, i) => { const p = seg(t, .9 + i * .1, 1.7 + i * .1); if (p > 0) mass(A.cw, poly, .2 * ss(p) * (1 - .4 * spring), 8, 20 + i); });
  leaves.forEach((l, i) => { const p = seg(t, 1.2 + i * .01, 1.6 + i * .01); if (p > 0) blot(A.cd, l.x, l.y, l.r, .5 * p * (1 - .5 * spring), l.rot, .5, i); });
  fruit.forEach((f, i) => { let a = seg(t, 1.8 + i * .03, 2.2 + i * .03) * (1 - spring), { x, y } = f;
    if (i < 2 && t > T.impact) { const u = seg(t, T.impact, T.impact + .5); y = lerp(f.y, GY - 8, u * u); x += i ? 20 * u : -16 * u; }   // two apricots knocked down
    if (a > 0) vdab(x, y, f.r, .55 * a); });
  blossom.forEach(b => { const p = seg(t, b.t, b.t + .25); if (p > 0) { vdab(b.x, b.y, b.r * (.6 + .4 * eo(p)), .3 * p); blot(A.cd, b.x, b.y, 1.6, .6 * p, 0, 1, 3); } });
  petals.forEach((p, i) => { const u = seg(t, p.t, p.t + 2.6); if (u > 0 && u < 1) vdab(p.x + 120 * u + 20 * Math.sin(u * 9 + i), p.y + 330 * u, 4, .35 * (1 - u)); });
  // leaves knocked off by the stone
  for (let i = 0; i < 6; i++) { const u = seg(t, T.impact, T.impact + 1.8 + i * .15); if (u > 0 && u < 1) blot(A.cd, CANOPY[0] + (hash(i) - .5) * 80 + 60 * u + 18 * Math.sin(u * 8 + i), CANOPY[1] + 30 + 300 * u, 5, .55 * (1 - u * .7), u * 6 + i, .5, i + 30); }

  // —— the boy and the elder ——
  const figA = seg(t, 1.0, 1.8), old = 1 - spring;
  // boy: throws, waits, steps up to the fence, takes the bread, lowers his head, drops the stone
  const bx = lerp(270, 405, ss(seg(t, T.step0, T.step1)));
  let bhf = [22, -78];
  const wind = seg(t, T.throw - .5, T.throw), rel = seg(t, T.throw, T.throw + .25), back = seg(t, T.throw + .4, T.throw + 1.2);
  if (wind > 0 && back < 1) bhf = rel > 0 ? [lerp(-30, 48, ss(rel)), lerp(-168, -140, ss(rel))] : [lerp(22, -30, ss(wind)), lerp(-78, -168, ss(wind))];
  if (back > 0) bhf = [lerp(48, 22, ss(back)), lerp(-140, -78, ss(back))];
  const reach = ss(seg(t, T.take - 1, T.take)) * (1 - ss(seg(t, T.take + .8, T.take + 1.6)));
  if (reach > 0) bhf = [lerp(bhf[0], 52, reach), lerp(bhf[1], -104, reach)];
  const hold = ss(seg(t, T.take + .8, T.take + 1.6));
  if (hold > 0) bhf = [lerp(bhf[0], 26, hold), lerp(bhf[1], -100, hold)];                     // bread held to the chest
  const shame = ss(seg(t, 23.2, 24.0)) * old;
  const boy = figure({ x: bx, gy: GY, s: .85, dir: 1, hat: 'cap', am: figA * old, hf: bhf, hb: [-12, -74], headDown: 8 * shame, walk: t > T.step0 && t < T.step1 ? (t - T.step0) * 3.6 : 0, seed: 0 });
  // elder: notices, bows for the stone, walks to the fence, holds out the bread
  const ex = lerp(850, 565, ss(seg(t, T.walk0, T.walk1)));
  const bow = Math.sin(Math.PI * seg(t, T.bow, T.pick + .6));
  const offer = ss(seg(t, T.offer, T.offer + .8)) * (1 - ss(seg(t, T.take + .4, T.take + 1.2)));
  const elder = figure({ x: ex, gy: GY, s: 1.15, dir: -1, hat: 'telpek', beard: true, sash: true, am: figA * old, lean: .55 * bow, sq: 1 - .08 * bow,
    hf: [lerp(22, 54, offer), lerp(-78, -114, offer)], hb: [-14, -76], walk: t > T.walk0 && t < T.walk1 ? (t - T.walk0) * 3.6 : 0, seed: 20 });
  // the stone: flies, strikes the tree, drops; the elder picks it up and keeps it in his hand
  if (t >= T.throw && t < T.impact) { const u = seg(t, T.throw, T.impact); const [x, y] = bz([bx + 40, GY - 140], [500, 760], [CANOPY[0] - 30, CANOPY[1] + 10], u); stone(x, y, old); }
  else if (t >= T.impact && t < T.pick) { const u = seg(t, T.impact, T.impact + .6); stone(lerp(CANOPY[0] - 30, 840, u), lerp(CANOPY[1] + 10, GY - 6, u * u), old); }
  else if (t >= T.pick && elder.hb) stone(elder.hb[0], elder.hb[1] + 6, old * (1 - seg(t, T.offer + 2, T.offer + 3)));
  // the boy's second stone, held low, dropped when he takes the bread
  if (boy.hb) { if (t < T.drop) stone(boy.hb[0], boy.hb[1] + 6, figA * old, 8);
    else { const u = seg(t, T.drop, T.drop + .35); stone(boy.hb[0], lerp(boy.hb[1] + 6, GY - 5, u * u), old, 8);
      if (u >= 1) for (let i = 0; i < 4; i++) blot(A.cd, boy.hb[0] + (i - 1.5) * 9, GY + 2 - 3 * hash(i), 2, .4 * (1 - seg(t, T.drop + .4, T.drop + 1.6)) * old, 0, 1, i); } }
  // the bread: appears in the elder's hand, passes over the fence to the boy
  if (elder.hf) { const ba = seg(t, 13.6, 14.2) * old, pass = ss(seg(t, T.take, T.take + .6));
    const p = [lerp(elder.hf[0] - 10, boy.hf[0] + 12, pass), lerp(elder.hf[1], boy.hf[1], pass)];
    bread(p[0], p[1], ba, 1); }
  // spring: the two of them under the blossoming tree, the elder's hand on the boy's shoulder
  if (spring > 0) {
    const bpos = [690, GY], sh = [bpos[0] + 10 * .85, GY - 118 * .85];
    figure({ x: bpos[0], gy: GY, s: .85, dir: 1, hat: 'cap', am: spring, hf: [30, -98], seed: 40 });
    figure({ x: 860, gy: GY, s: 1.15, dir: -1, hat: 'telpek', beard: true, sash: true, am: spring, hfw: [sh[0] + 6, sh[1] - 4], seed: 60 });
    bread(690 + 30 * .85 + 8, GY - 98 * .85, spring * .9, .8);
  }
  // the wattle fence, in front of the garden
  fence.forEach((s, i) => draw(L, s, seg(t, .6 + i * .03, 1.0 + i * .03)));
  A.xf(1, 0, 0);
  text(['Atalar sözi'], 880, 190, 44, .75 * fade(t, .4, 40.5, .6, .3));
  for (const [ls, a, b] of LINES) text(ls, 540, 400, 72, fade(t, a, b));
  text(['Daş atana'], 540, 430, 116, fade(t, T.prov + .25, 40.5, .45, .3), true);
  text(['aş at.'], 540, 566, 116, fade(t, T.prov2, 40.5, .45, .3));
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
