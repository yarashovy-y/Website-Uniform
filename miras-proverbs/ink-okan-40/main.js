// Okan ozar — a 40 s ink-brush reel (1080×1920). Engine: ink.js + comp.js (Lemo-Opuscar ink wash).
// A child reads by lamplight. The letters rise out of the book and, one by one, become the stone steps of a stair
// up a mountain. The child climbs it, growing up on the way, and reaches the summit as the sun rises.
import { clamp, lerp, seg, ss, eo, vnoise, hash } from '/core/lib.js';
import { mk, draw, drawSeq, blot, mass, TONE } from './ink.js';
import { makeComp, layerSet } from './comp.js';

const W = 1080, H = 1920, VERM = [176, 46, 34];
window.DUR = 40;
const BEAT = .5568, beat = k => .39 + k * BEAT;                 // "Sorama" from 0:21; a bar is 4 beats
const comp = makeComp(document.getElementById('c'));
const A = layerSet(W, H), L = A.ink;

const FLOOR = 1560, CHILD = [330, FLOOR], TABLE = [470, FLOOR], BOOK = [470, FLOOR - 62], LAMP = [585, FLOOR - 58];
const T = { rise: beat(12), fly: beat(24), climb: 21.4, climbEnd: 28.0, prov: beat(61), prov2: beat(62.5), seal: beat(67) };
const LETTERS = ['A', 'B', 'Ç', 'D', 'E', 'Ä', 'F', 'G', 'H', 'I', 'J', 'Ž', 'K', 'L', 'M', 'N', 'Ň', 'O'];
const N = LETTERS.length;
const STEPS = LETTERS.map((_, i) => { const u = i / (N - 1); return [470 + 330 * Math.sin(u * Math.PI * 1.5) + 60, 1480 - i * 70]; });
const SUMMIT = [STEPS[N - 1][0] - 10, STEPS[N - 1][1] - 26];
const LINES = [
  [['Bir çaga her agşam okaýardy.'], 1.0, 6.3],
  [['Her harp bir ädimdi.'], 6.9, 12.9],
  [['Harplardan söz,', 'sözlerden ýol boldy.'], 13.6, 20.6],
  [['Ol ädimme-ädim', 'ýokary çykdy.'], 21.4, 28.4],
  [['Kitap ony hemmelerden', 'öňe çykardy.'], 29.1, 34.0],
];

// where each letter hovers above the reader before it flies to its step
const HOVER = LETTERS.map((_, i) => [390 + (i % 6) * 70 + (Math.floor(i / 6) % 2) * 35, 1120 + Math.floor(i / 6) * 80 + (hash(i * 3.3) - .5) * 30]);
const tEmerge = i => T.rise + i * .3, tFly = i => T.fly + i * BEAT / 2, tLand = i => tFly(i) + .6;
const tStep = i => T.climb + i * (T.climbEnd - T.climb) / (N - 1);

function climberPos(t) {                                         // the reader on the stair, one step at a time
  if (t < T.climb) return { x: STEPS[0][0] - 40, y: STEPS[0][1] - 20, k: 0, walk: 0 };
  const f = clamp((t - T.climb) / ((T.climbEnd - T.climb) / (N - 1)), 0, N - 1), i = Math.floor(f), u = f - i;
  const a = STEPS[i], b = STEPS[Math.min(N - 1, i + 1)], e = ss(clamp(u * 1.4));
  let x = lerp(a[0], b[0], e), y = lerp(a[1], b[1], e) - 22 - 14 * Math.sin(Math.PI * clamp(u * 1.4));
  if (t >= T.climbEnd) { x = SUMMIT[0]; y = SUMMIT[1]; }
  return { x, y, k: f / (N - 1), walk: t < T.climbEnd ? f : 0 };
}
function cam(t) {
  const K = [[0, 1.3, 400, 1400], [6.4, 1.3, 400, 1400], [12.8, 1.16, 430, 1290], [13.4, 1.16, 430, 1290], [19.6, .78, 520, 820]];
  let c = K[K.length - 1].slice(1);
  for (let i = 0; i < K.length - 1; i++) if (t <= K[i + 1][0]) { const k = ss(seg(t, K[i][0], K[i + 1][0])); c = [1, 2, 3].map(j => lerp(K[i][j], K[i + 1][j], k)); break; }
  const p = climberPos(t), follow = [1.0, lerp(540, p.x, .5), p.y - 300];
  const top = [lerp(.9, .87, ss(seg(t, 29, 40))), 420, lerp(420, 400, ss(seg(t, 29, 40)))];
  const w1 = ss(seg(t, 20.4, 22.2)), w2 = ss(seg(t, 27.4, 29.6));
  return [0, 1, 2].map(i => lerp(lerp(c[i], follow[i], w1), top[i], w2));
}

let room, mountain, mist, stones;
function build() {
  room = [
    mk([[60, FLOOR + 4, .5], [500, FLOOR, 1], [900, FLOOR + 3, .5]], { w: 14, tone: TONE.dan, dry: .7, wet: .4, prof: 'tip', seed: 1 }),                         // floor
    mk([[160, 1180], [160, 1340]], { w: 7, tone: TONE.nong, dry: .5, prof: 'even', seed: 2 }), mk([[160, 1180], [330, 1180]], { w: 7, tone: TONE.nong, dry: .5, prof: 'even', seed: 3 }),
    mk([[330, 1180], [330, 1340]], { w: 7, tone: TONE.nong, dry: .5, prof: 'even', seed: 4 }), mk([[160, 1340], [330, 1340]], { w: 7, tone: TONE.nong, dry: .5, prof: 'even', seed: 5 }),
    mk([[245, 1182], [245, 1338]], { w: 4, tone: TONE.zhong, dry: .6, prof: 'even', seed: 6 }),                                                                // window bar
    mk([[372, FLOOR - 40, .8], [470, FLOOR - 44, 1], [640, FLOOR - 40, .8]], { w: 12, tone: TONE.jiao, dry: .4, prof: 'even', seed: 7 }),                     // low table
    mk([[392, FLOOR - 38], [392, FLOOR]], { w: 7, tone: TONE.nong, dry: .5, prof: 'even', seed: 8 }), mk([[620, FLOOR - 38], [620, FLOOR]], { w: 7, tone: TONE.nong, dry: .5, prof: 'even', seed: 9 }),
  ];
  // the mountain the stair climbs, with ridges and mist bands
  const pk = [SUMMIT[0] + 40, SUMMIT[1] - 30];
  mountain = [
    { k: 'm', poly: [[-200, 1700], [-60, 900], [pk[0] - 120, pk[1] + 120], pk, [pk[0] + 140, pk[1] + 160], [700, 700], [1000, 980], [1300, 1700]], a: .14, g: [0, pk[1], 0, 1600, 1, .25], sd: 30 },
    { k: 's', s: mk([[-60, 900, .4], [pk[0] - 120, pk[1] + 120, .9], [pk[0], pk[1], 1], [pk[0] + 140, pk[1] + 160, .9], [700, 700, .7], [1000, 980, .5], [1250, 1300, .3]], { w: 18, tone: TONE.nong, dry: .65, prof: 'tip', side: .6, darkDir: [1, 0], seed: 31, rough: .3 }) },
    ...Array.from({ length: 6 }, (_, j) => { const sx = 700 + j * 50, sy = 760 + j * 90; return { k: 's', s: mk([[sx, sy], [sx - 50, sy + 90]], { w: 9, tone: TONE.zhong, dry: .8, prof: 'nail', seed: 40 + j }) }; }),
  ];
  mist = [[1040, 1300], [700, 1000], [400, 900]].map(([y, w], i) => mk([[500 - w / 2, y, .3], [500, y - 6, 1], [500 + w / 2, y + 4, .3]], { w: 46, tone: TONE.qing * .7, dry: .2, wet: .9, prof: 'tip', seed: 60 + i }));
  stones = STEPS.map(([x, y], i) => {
    const w = 116 - i * 2, h = 40, poly = Array.from({ length: 10 }, (_, j) => { const a = j / 10 * Math.PI * 2, r = 1 + .12 * (vnoise(i * 3 + j) - .5);
      return [x + Math.cos(a) * w / 2 * r * (Math.abs(Math.cos(a)) > .5 ? 1.05 : 1), y + Math.sin(a) * h / 2 * r]; });
    return { poly, top: mk([[x - w / 2 + 4, y - h / 2 + 3, .6], [x, y - h / 2, 1], [x + w / 2 - 4, y - h / 2 + 4, .6]], { w: 7, tone: TONE.jiao, dry: .5, prof: 'tip', seed: 100 + i }),
      side: mk([[x + w / 2 - 6, y - h / 2 + 4], [x + w / 2 - 2, y + h / 2 - 2]], { w: 6, tone: TONE.nong, dry: .6, prof: 'nail', seed: 130 + i }) };
  });
}

// a person: seated reader or standing climber (cap, robe, book). s = scale (the child grows on the stair)
function person(x, gy, s, o = {}) {
  const tn = o.am ?? 1;
  if (tn <= 0) return;
  if (o.seated) {
    mass(A.cw, [[x - 46 * s, gy], [x - 40 * s, gy - 46 * s], [x - 18 * s, gy - 98 * s], [x + 18 * s, gy - 98 * s], [x + 34 * s, gy - 50 * s], [x + 58 * s, gy - 8 * s], [x + 56 * s, gy]], .55 * tn, 3, 71);
    draw(L, mk([[x - 18 * s, gy - 96 * s], [x - 42 * s, gy - 4 * s]], { w: 6 * s, tone: TONE.jiao, dry: .5, prof: 'nail', seed: 72 }), 1, tn);
    draw(L, mk([[x + 14 * s, gy - 82 * s], [x + 60 * s, gy - 66 * s], [BOOK[0] - 40, BOOK[1] + 4]], { w: 6 * s, tone: TONE.nong, dry: .5, prof: 'even', seed: 73 }), 1, tn);
    const hx = x + 6 * s, hy = gy - 114 * s + 2 * Math.sin(o.t * 1.3);
    blot(A.cd, hx, hy, 15 * s, .6 * tn, 0, 1.05, 74);
    mass(A.cw, Array.from({ length: 12 }, (_, i) => { const a = Math.PI + i / 11 * Math.PI; return [hx + Math.cos(a) * 16 * s, hy - 6 * s + Math.sin(a) * 13 * s]; }), .9 * tn, 2, 75);
    return;
  }
  const ph = (o.walk || 0) * Math.PI, sw = o.walk ? Math.sin(ph) : 0, hip = [x, gy - 62 * s];
  for (const k of [1, -1]) draw(L, mk([[hip[0], hip[1]], [x + k * 14 * s * sw + 3 * s, gy - 30 * s], [x + k * 20 * s * sw + 4 * s, gy - 2]], { w: 8 * s, tone: TONE.nong, dry: .45, prof: 'even', seed: 80 + k }), 1, tn);
  mass(A.cw, [[x - 19 * s, gy - 128 * s], [x + 18 * s, gy - 130 * s], [x + 27 * s, gy - 52 * s], [x - 25 * s, gy - 50 * s]], .55 * tn, 3, 82);
  draw(L, mk([[x - 19 * s, gy - 126 * s], [x - 24 * s, gy - 52 * s]], { w: 6 * s, tone: TONE.jiao, dry: .5, prof: 'nail', seed: 83 }), 1, tn);
  const hx = x + 3 * s, hy = gy - 143 * s;
  blot(A.cd, hx, hy, 10 * s, .6 * tn, 0, 1.1, 84);
  mass(A.cw, Array.from({ length: 12 }, (_, i) => { const a = Math.PI + i / 11 * Math.PI; return [hx + Math.cos(a) * 12 * s, hy - 5 * s + Math.sin(a) * 10 * s]; }), .9 * tn, 2, 85);
  // the book held to the chest, raised high at the summit
  const lift = o.raise || 0, bx = x + lerp(16, 22, lift) * s, by = gy - lerp(100, 196, lift) * s;
  draw(L, mk([[x + 6 * s, gy - 118 * s], [lerp(x + 20 * s, bx, .6), lerp(gy - 104 * s, by + 10 * s, .6)], [bx, by + 6 * s]], { w: 5 * s, tone: TONE.nong, dry: .5, prof: 'even', seed: 86 }), 1, tn);
  mass(A.cw, [[bx - 12 * s, by - 10 * s], [bx + 12 * s, by - 12 * s], [bx + 13 * s, by + 8 * s], [bx - 11 * s, by + 10 * s]], .8 * tn, 1, 87);
}
function glyph(ch, x, y, size, a, rot = 0) {                     // a brush-written letter, in world space
  if (a <= 0) return;
  for (const [c, k] of [[A.cw, .45], [A.cd, .85]]) {
    c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha = clamp(a * k); c.fillStyle = '#000';
    c.font = `italic 600 ${size}px "Cormorant Garamond"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 0, 0); c.restore();
  }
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
const fade = (t, a, b, i = .35, o = .4) => Math.min(ss(seg(t, a, a + i)), 1 - ss(seg(t, b - o, b)));
const bez = (a, b, c, u) => { const v = 1 - u; return [v * v * a[0] + 2 * v * u * b[0] + u * u * c[0], v * v * a[1] + 2 * v * u * b[1] + u * u * c[1]]; };

function render(t) {
  A.clear();
  const [z, cx, cy] = cam(t);
  A.xf(z, 540 - z * cx, 1060 - z * cy);
  // sunrise behind the summit
  const sr = ss(seg(t, 28.6, 31));
  if (sr > 0) { const c = A.cc; c.save(); c.globalAlpha = .88 * sr; c.fillStyle = `rgb(${VERM})`; c.beginPath(); c.arc(760, lerp(380, 150, sr), 70, 0, 7); c.fill(); c.restore(); }
  // the mountain, painted as the camera pulls back from the room
  mountain.forEach((P, i) => { const p = seg(t, 18.2 + i * .12, 19.8 + i * .12); if (p <= 0) return;
    if (P.k === 'm') mass(A.cw, P.poly, P.a * ss(p), 10, P.sd, P.g); else draw(L, P.s, p); });
  // the room: home (fades back once the climb begins)
  const roomA = 1 - .55 * ss(seg(t, 21, 24));
  const winA = 1 - ss(seg(t, 18, 21));                          // the window belongs to the night room; it dissolves as the stair appears
  room.forEach((s, i) => draw(L, s, seg(t, .15 + i * .1, .7 + i * .1), roomA * (i >= 1 && i <= 5 ? winA : 1)));
  if (t < 21) { const m = seg(t, .8, 1.6); if (m > 0) draw(L, mk([[285, 1215, .4], [270, 1240, 1], [284, 1268, .4]], { w: 7, tone: TONE.nong, dry: .4, prof: 'tip', seed: 11 }), m, roomA * winA); }   // moon in the window
  // the open book and the lamp
  const bk = seg(t, .9, 1.5);
  if (bk > 0) { mass(A.cw, [[BOOK[0] - 44, BOOK[1] + 14], [BOOK[0] - 2, BOOK[1] + 4], [BOOK[0] - 2, BOOK[1] - 16], [BOOK[0] - 42, BOOK[1] - 8]], .25 * bk * roomA, 2, 21);
    mass(A.cw, [[BOOK[0] + 44, BOOK[1] + 14], [BOOK[0] + 2, BOOK[1] + 4], [BOOK[0] + 2, BOOK[1] - 16], [BOOK[0] + 42, BOOK[1] - 8]], .25 * bk * roomA, 2, 22);
    draw(L, mk([[BOOK[0], BOOK[1] - 16], [BOOK[0], BOOK[1] + 6]], { w: 4, tone: TONE.jiao, dry: .4, prof: 'even', seed: 23 }), bk, roomA); }
  const lp = seg(t, 1.2, 1.8);
  if (lp > 0) { mass(A.cw, [[LAMP[0] - 22, LAMP[1] + 16], [LAMP[0] + 24, LAMP[1] + 16], [LAMP[0] + 30, LAMP[1] + 4], [LAMP[0] + 10, LAMP[1] - 4], [LAMP[0] - 18, LAMP[1] - 2]], .75 * lp * roomA, 2, 24);
    const fl = 1 + .12 * Math.sin(t * 11) + .08 * Math.sin(t * 17), c = A.cc; c.save(); c.globalAlpha = .9 * lp * roomA; c.fillStyle = `rgb(${VERM})`; c.beginPath();
    c.moveTo(LAMP[0] + 6, LAMP[1] - 6); c.quadraticCurveTo(LAMP[0] + 20, LAMP[1] - 18 * fl, LAMP[0] + 8, LAMP[1] - 40 * fl); c.quadraticCurveTo(LAMP[0] - 6, LAMP[1] - 18 * fl, LAMP[0] + 6, LAMP[1] - 6); c.fill(); c.restore(); }
  // mist bands
  mist.forEach((s, i) => draw(L, s, seg(t, 14 + i * .4, 15.4 + i * .4), .8));
  // stones of the stair (each appears where its letter lands)
  stones.forEach((S, i) => { const p = seg(t, tLand(i) - .05, tLand(i) + .4); if (p <= 0) return;
    mass(A.cw, S.poly, .32 * ss(p), 3, 200 + i); draw(L, S.top, p); draw(L, S.side, seg(p, .4, 1)); });
  // the letters: out of the book, hovering, then flying to their steps
  LETTERS.forEach((ch, i) => {
    const e = seg(t, tEmerge(i), tEmerge(i) + 1.2); if (e <= 0) return;
    let [x, y] = bez([BOOK[0] + (hash(i) - .5) * 30, BOOK[1] - 20], [BOOK[0] + (hash(i * 7) - .5) * 260, BOOK[1] - 260], HOVER[i], eo(e));
    let size = lerp(26, 62, eo(e)), a = ss(seg(e, 0, .3)), rot = (hash(i * 2) - .5) * .3 * (1 - e);
    y += 6 * Math.sin(t * 2.2 + i);
    const f = seg(t, tFly(i), tLand(i));
    if (f > 0) { const s = STEPS[i]; [x, y] = bez([x, y], [lerp(x, s[0], .5), Math.min(y, s[1]) - 160], [s[0], s[1] - 6], ss(f)); size = lerp(62, 74, f); }
    a *= 1 - seg(t, tLand(i), tLand(i) + .35);
    glyph(ch, x, y, size, a, rot);
  });
  // the reader: seated at the table, then on the stair, growing up step by step
  const seated = 1 - seg(t, 21.0, 21.5);
  if (seg(t, .5, 1.4) > 0 && seated > 0) person(CHILD[0], CHILD[1], .9, { seated: true, am: seated * seg(t, .5, 1.4), t });
  if (t > 21.0) { const p = climberPos(t); person(p.x, p.y, lerp(.85, 1.3, ss(p.k)), { walk: p.walk * 2, am: seg(t, 21.0, 21.5), raise: ss(seg(t, 30.0, 31.2)) }); }
  A.xf(1, 0, 0);
  text(['Atalar sözi'], 880, 190, 44, .75 * fade(t, .4, 40.5, .6, .3));
  for (const [ls, a, b] of LINES) text(ls, 540, 400, 72, fade(t, a, b));
  text(['Okan'], 540, 430, 124, fade(t, T.prov + .25, 40.5, .45, .3), true);
  text(['ozar.'], 540, 570, 124, fade(t, T.prov2, 40.5, .45, .3));
  const sa = seg(t, T.seal, T.seal + .2); if (sa > 0) { const s = 1 + .35 * (1 - eo(sa)); seal(A.cc, 860 - 40 * (s - 1), 1700 - 40 * (s - 1), 88 * s, sa); }
  comp(A, null, { bleed: 5, rim: .9, vig: .2, warm: .45 });
}
window.render = render;
window.TEXTS = t => [];

(async () => {
  await document.fonts.load('italic 500 96px "Cormorant Garamond"'); await document.fonts.load('italic 600 64px "Cormorant Garamond"');
  build();
  window.READY = true;
})();
