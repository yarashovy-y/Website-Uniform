// Ýüz eşidenden, bir gören ýagşy — a 40 s ink-brush reel (1080×1920). Engine: ink.js + comp.js (Lemo-Opuscar ink wash).
// A traveller has only heard of the sea: it floats above them as faint, shifting brushwork that never settles.
// One day they set out; the brush paints the world just ahead of them (desert, mountains) until the real sea
// opens, vast, under a vermilion sun.
import { clamp, lerp, seg, ss, eo, vnoise, hash } from '/core/lib.js';
import { mk, draw, drawSeq, blot, mass, TONE } from './ink.js';
import { makeComp, layerSet } from './comp.js';

const W = 1080, H = 1920, VERM = [176, 46, 34];
window.DUR = 40;
const BEAT = .5568, beat = k => .39 + k * BEAT;                 // "Sorama" from 0:21; a bar is 4 beats
const comp = makeComp(document.getElementById('c'));
const A = layerSet(W, H), L = A.ink;

const GY = 1260, SHORE = 1285, HOR = 860;                       // ground line, shoreline, sea horizon
const T = { walk0: 13.4, walk1: 27.4, wind: beat(51), prov: beat(61), prov2: beat(63), seal: beat(67) };
const X0 = 560, X1 = 3760;                                      // the traveller's start and end
const LINES = [
  [['Ol deňiz barada köp eşidipdi.'], 1.0, 6.3],
  [['Ýöne deňzi', 'hiç haçan görmändi.'], 6.9, 12.9],
  [['Bir gün ol ýola düşdi.'], 13.6, 20.6],
  [['Çöllerden, daglardan geçip,', 'deňze ýetdi.'], 21.4, 28.4],
  [['Deňiz eşidenlerinden', 'has uly eken.'], 29.1, 34.0],
];

// —— the traveller's road: trapezoid speed, so they set off and arrive gently ——
function travX(t) {
  const u = seg(t, T.walk0, T.walk1), a = .08;
  const f = u < a ? u * u / (2 * a * (1 - a)) : u > 1 - a ? 1 - (1 - u) ** 2 / (2 * a * (1 - a)) : (u - a / 2) / (1 - a);
  return lerp(X0, X1, f);
}
// —— camera: at home → following the road → the sea ——
function cam(t) {
  const a = [lerp(1.3, 1.38, ss(seg(t, 6.5, 12.5))), 560, lerp(1000, 960, ss(seg(t, 6.5, 12.5)))];
  const f = [1.15, travX(t) + 180, 1060];
  const s = [lerp(.86, .82, ss(seg(t, 29.5, 40))), 4150, 1020];
  const w1 = ss(seg(t, 12.8, 14.6)), w2 = ss(seg(t, 26.2, 29.4));
  return [0, 1, 2].map(i => lerp(lerp(a[i], f[i], w1), s[i], w2));
}
// when does world x first come into view at the right edge? (the brush paints just as we arrive)
const SEEN = [];
for (let t = 0; t <= 40; t += .05) { const [z, cx] = cam(t); SEEN.push([t, cx + 540 / z]); }
const seen = (x, lead = 40) => { for (const [t, r] of SEEN) if (r >= x + lead) return Math.max(t, .2); return 40; };

let world = [], yurt, imagined, sea, sun, crests, gulls, foot = [];
function stroke(pts, o) { return mk(pts, o); }
function build() {
  // ground: a long dry line, painted piece by piece as the road unrolls
  for (let x = 0; x < 3400; x += 420) world.push({ k: 's', s: stroke([[x - 20, GY + 2 * Math.sin(x), .5], [x + 210, GY - 3, 1], [x + 440, GY + 1, .5]], { w: 14, tone: TONE.dan, dry: .7, wet: .4, prof: 'tip', seed: 100 + x, rough: .25 }), t: seen(x + 100), d: .6 });
  // home: a yurt (öý) and a small one beside it
  const yurtParts = (x, s, sd) => {
    const w = 330 * s, wh = 110 * s, dh = 150 * s, base = GY;
    const dome = Array.from({ length: 16 }, (_, i) => { const a = Math.PI + i / 15 * Math.PI; return [x + Math.cos(a) * w / 2, base - wh + Math.sin(a) * dh]; });
    const parts = [
      { k: 'm', poly: [[x - w / 2, base], [x - w / 2, base - wh], ...dome, [x + w / 2, base - wh], [x + w / 2, base]], a: .16, g: [x, base - wh - dh, x, base, .9, .45], sd },
      { k: 's', s: stroke(dome.map((p, i) => [p[0], p[1], .7 + .3 * Math.sin(i / 15 * Math.PI)]), { w: 9 * s + 2, tone: TONE.nong, dry: .45, prof: 'even', seed: sd + 1 }) },
      { k: 's', s: stroke([[x - w / 2, base - wh], [x - w / 2 + 2, base]], { w: 7 * s + 2, tone: TONE.nong, dry: .5, prof: 'nail', seed: sd + 2 }) },
      { k: 's', s: stroke([[x + w / 2, base - wh], [x + w / 2 - 2, base]], { w: 7 * s + 2, tone: TONE.nong, dry: .5, prof: 'nail', seed: sd + 3 }) },
    ];
    for (let i = 0; i < 7; i++) {                                // the lattice wall (terim)
      const xa = x - w / 2 + (i + .5) * w / 7;
      parts.push({ k: 's', s: stroke([[xa - 16 * s, base - 6], [xa + 16 * s, base - wh + 6]], { w: 3 * s + 1, tone: TONE.zhong, dry: .5, prof: 'tip', seed: sd + 10 + i }) });
      parts.push({ k: 's', s: stroke([[xa + 16 * s, base - 6], [xa - 16 * s, base - wh + 6]], { w: 3 * s + 1, tone: TONE.zhong, dry: .5, prof: 'tip', seed: sd + 20 + i }) });
    }
    parts.push({ k: 'm', poly: [[x - 34 * s, base], [x - 34 * s, base - 92 * s], [x + 34 * s, base - 92 * s], [x + 34 * s, base]], a: .6, sd: sd + 30 });   // door
    parts.push({ k: 's', s: stroke([[x - w * .38, base - wh - dh * .55], [x, base - wh - dh * .72], [x + w * .38, base - wh - dh * .55]], { w: 5 * s + 1, tone: TONE.zhong, dry: .6, prof: 'tip', seed: sd + 40 }) }); // band
    return parts;
  };
  yurt = [...yurtParts(330, 1, 200), ...yurtParts(790, .6, 260)];
  // the imagined sea: wave fragments that come and go on the beat, never adding up
  imagined = Array.from({ length: 22 }, (_, i) => { const x = 400 + hash(i * 3.1) * 420, y = 660 + hash(i * 5.7) * 200, w = 130 + 110 * hash(i * 7.9), amp = 9 + 8 * hash(i * 2.2), n = 3;
    const pts = Array.from({ length: 13 }, (_, j) => { const u = j / 12; return [x - w / 2 + u * w, y - amp * Math.sin(u * n * Math.PI * 2 + i), .4 + .6 * Math.sin(Math.PI * u)]; });
    return { t: beat(4 + i * .8), s: stroke(pts, { w: 5 + 4 * hash(i), tone: hash(i * 9) > .5 ? TONE.dan * 1.2 : TONE.dan, dry: .65, prof: 'tip', seed: 400 + i, rough: .3 }) }; });
  // the desert: dune crests behind the road, saxaul shrubs along it
  [[1150, 1520, 1205], [1450, 1900, 1170], [1800, 2250, 1215], [2100, 2600, 1185]].forEach(([a, b, y], i) => {
    const m = (a + b) / 2, tp = seen(a + 60);
    world.push({ k: 'm', poly: [[a, GY - 8], [a + (m - a) * .4, y + 30], [m, y], [b - (b - m) * .3, y + 20], [b, GY - 8]], a: .1, g: [0, y, 0, GY, 1, .2], sd: 500 + i, t: tp, d: 1.1 });
    world.push({ k: 's', s: stroke([[a, GY - 10, .3], [m - 60, y + 12, .8], [m, y, 1], [b - 40, y + 24, .7], [b, GY - 10, .3]], { w: 12, tone: TONE.dan, dry: .75, prof: 'tip', seed: 520 + i, rough: .3 }), t: tp, d: 1 });
  });
  for (let i = 0; i < 9; i++) {
    const x = 1200 + i * 150 + hash(i) * 60, tp = seen(x);
    const twigs = Array.from({ length: 6 }, (_, j) => { const a = -Math.PI / 2 + (j / 5 - .5) * 2, r = 26 + 14 * hash(i * 7 + j);
      return stroke([[x, GY - 2, 1], [x + Math.cos(a) * r, GY - 2 + Math.sin(a) * r, .5]], { w: 3.5, tone: TONE.nong, dry: .5, prof: 'nail', seed: 600 + i * 10 + j }); });
    world.push({ k: 'q', s: twigs, t: tp, d: .6 });
  }
  // the mountains: wet washes, dark dry ridges, mist at their feet
  [[2650, 380, 300], [2960, 470, 360], [3230, 320, 260]].forEach(([x, h, w], i) => {
    const tp = seen(x - w * .6), peak = [x + (hash(i) - .5) * 60, GY - 40 - h];
    const poly = [[x - w, GY - 30], [x - w * .55, GY - 40 - h * .45], [peak[0] - 30, peak[1] + 20], peak, [peak[0] + 40, peak[1] + 34], [x + w * .5, GY - 40 - h * .4], [x + w, GY - 30]];
    world.push({ k: 'm', poly, a: .3 - i * .04, g: [0, peak[1], 0, GY, 1, .05], sd: 700 + i, t: tp, d: 1.3 });
    world.push({ k: 's', s: stroke([[x - w, GY - 30, .4], [x - w * .55, GY - 40 - h * .45, .8], [peak[0] - 30, peak[1] + 20, 1], peak, [peak[0] + 40, peak[1] + 34, .9], [x + w * .5, GY - 40 - h * .4, .7], [x + w, GY - 30, .3]],
      { w: 16, tone: TONE.nong, dry: .65, prof: 'tip', side: .6, darkDir: [1, 0], seed: 720 + i, rough: .3 }), t: tp + .2, d: 1.1 });
    for (let j = 0; j < 4; j++) { const u = .25 + j * .18, sx = lerp(peak[0], x + w * .5, u), sy = lerp(peak[1] + 30, GY - 60, u);         // cun texture strokes
      world.push({ k: 's', s: stroke([[sx, sy], [sx - 40, sy + 70]], { w: 8, tone: TONE.zhong, dry: .8, prof: 'nail', seed: 740 + i * 5 + j }), t: tp + .6 + j * .1, d: .4 }); }
  });
  // the sea
  const ts = seen(3420, 0);
  sea = { t: ts, parts: [
    { k: 'm', poly: [[3350, HOR], [5400, HOR], [5400, SHORE], [3350, SHORE]], a: .26, g: [0, HOR, 0, SHORE, .35, 1], sd: 800 },
    { k: 's', s: stroke([[3380, HOR, .4], [4300, HOR - 1, 1], [5380, HOR + 1, .4]], { w: 6, tone: TONE.zhong, dry: .4, prof: 'tip', seed: 801 }) },
    { k: 's', s: stroke([[3330, SHORE + 4, .5], [3800, SHORE - 6, 1], [4400, SHORE + 6, 1], [5400, SHORE - 2, .6]], { w: 16, tone: TONE.nong, dry: .55, prof: 'tip', seed: 802, rough: .3 }) },
    ...Array.from({ length: 14 }, (_, i) => { const y = lerp(HOR + 20, SHORE - 30, (i / 13) ** 1.4), x = 3400 + hash(i * 4.4) * 400, len = 900 + 800 * hash(i * 2.7);
      return { k: 's', s: stroke([[x, y, .3], [x + len / 2, y + 3, 1], [x + len, y - 2, .3]], { w: 3 + 6 * (i / 13), tone: TONE.dan, dry: .85, prof: 'tip', seed: 820 + i, rough: .35 }) }; }),
  ] };
  // breaking crests, rolling on the beat; nearer ones bigger
  crests = Array.from({ length: 46 }, (_, i) => { const v = hash(i * 3.3), y = lerp(HOR + 30, SHORE - 18, v ** 1.3), s = lerp(.4, 1.5, v), x = 3500 + hash(i * 7.1) * 1700, w = 70 * s;
    return { s: stroke([[x - w / 2, y + 4 * s, .4], [x - w * .1, y - 7 * s, 1], [x + w * .2, y - 4 * s, .9], [x + w / 2, y + 2 * s, .3]], { w: 3.5 * s + 1, tone: TONE.nong, dry: .5, prof: 'tip', seed: 900 + i }), ph: (i % 8) * BEAT / 2 + hash(i) * .1 }; });
  gulls = Array.from({ length: 4 }, (_, i) => ({ x0: 3900 + i * 160, y0: 700 + i * 40, sp: 40 + 20 * hash(i), ph: hash(i * 5) * 6 }));
  // sand stipple below the shore
  for (let i = 0; i < 70; i++) foot.push({ x: 3330 + hash(i * 1.7) * 2000, y: SHORE + 20 + hash(i * 2.9) * 130, r: 1.5 + 2.5 * hash(i * 4.1) });
}
function paintPart(P, p, am = 1) {
  if (p <= 0) return;
  if (P.k === 's') draw(L, P.s, p, am);
  else if (P.k === 'q') drawSeq(L, P.s, p, am, .3);
  else mass(A.cw, P.poly, P.a * ss(p) * am, 8, P.sd, P.g ? [...P.g.slice(0, 4), P.g[4], P.g[5]] : null);
}

// —— the traveller: telpek, long robe, a bundle and a staff; walking or standing ——
function traveller(x, t, walking) {
  const s = 1.15, ph = (x - X0) / 62 * Math.PI, sw = walking ? Math.sin(ph) : 0, bob = walking ? -2.5 * Math.abs(Math.sin(ph)) : 0;
  const hip = [x, GY - 62 * s + bob];
  const leg = (k, sd) => { const fx = x + k * 22 * s * sw, lift = walking ? Math.max(0, k * Math.cos(ph)) * 8 * s : 0;
    return mk([[hip[0], hip[1]], [lerp(hip[0], fx, .5) + 4 * s, lerp(hip[1], GY, .5) - lift], [fx + 3 * s, GY - 2 - lift]], { w: 8 * s, tone: TONE.nong, dry: .45, prof: 'even', seed: sd }); };
  const legs = [leg(1, 51), leg(-1, 52)];
  const robe = [[x - 20 * s, GY - 128 * s + bob], [x + 18 * s, GY - 130 * s + bob], [x + 28 * s, GY - 50 * s + bob], [x - 26 * s, GY - 48 * s + bob]];
  const head = [x + 3 * s, GY - 142 * s + bob];
  const staffTop = [x + 38 * s, GY - 150 * s + bob], staffFoot = [x + 46 * s + (walking ? 14 * Math.sin(ph * .5) : 0), GY];
  legs.forEach(l => draw(L, l, 1));
  mass(A.cw, robe, .55, 3, 61);
  draw(L, mk([[x - 20 * s, GY - 126 * s + bob], [x - 25 * s, GY - 50 * s + bob]], { w: 6 * s, tone: TONE.jiao, dry: .5, prof: 'nail', seed: 62 }), 1);
  draw(L, mk([[x + 18 * s, GY - 128 * s + bob], [x + 27 * s, GY - 52 * s + bob]], { w: 5 * s, tone: TONE.nong, dry: .55, prof: 'nail', seed: 63 }), 1);
  mass(A.cw, Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return [x - 26 * s + Math.cos(a) * 15 * s, GY - 112 * s + bob + Math.sin(a) * 18 * s]; }), .5, 2, 64);   // bundle
  blot(A.cd, head[0], head[1], 9 * s, .55, 0, 1.1, 65);
  mass(A.cw, Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [head[0] + Math.cos(a) * 17 * s, head[1] - 16 * s + Math.sin(a) * 13 * s]; }), .9, 3, 66); // telpek
  draw(L, mk([[x + 12 * s, GY - 112 * s + bob], [staffTop[0] - 6 * s, GY - 104 * s + bob]], { w: 5 * s, tone: TONE.nong, dry: .5, prof: 'even', seed: 67 }), 1);     // arm
  draw(L, mk([[staffTop[0], staffTop[1]], [staffFoot[0], staffFoot[1]]], { w: 4 * s, tone: TONE.nong, dry: .6, prof: 'even', seed: 68 }), 1);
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

function render(t) {
  A.clear();
  const [z, cx, cy] = cam(t);
  A.xf(z, 540 - z * cx, 1060 - z * cy);
  // the sun rises out of the sea (vermilion, the only colour besides the seal)
  const sr = ss(seg(t, sea.t + 1.6, sea.t + 3.6));
  if (sr > 0) { const c = A.cc, sx = 4440, sy = lerp(HOR + 40, 740, sr);
    c.save(); c.beginPath(); c.rect(3000, 0, 3000, HOR - 2); c.clip(); c.globalAlpha = .88 * sr; c.fillStyle = `rgb(${VERM})`; c.beginPath(); c.arc(sx, sy, 62, 0, 7); c.fill(); c.restore();
    c.save(); c.globalAlpha = .5 * sr; c.fillStyle = `rgb(${VERM})`; for (let i = 0; i < 7; i++) { const y = HOR + 14 + i * 22, w = (70 - i * 6) * (.8 + .4 * vnoise(i * 3 + t * 1.3)); c.fillRect(sx - w / 2 + 6 * Math.sin(t * 2 + i), y, w, 5); } c.restore(); }
  // the sea, then its rolling crests
  sea.parts.forEach((P, i) => paintPart(P, seg(t, sea.t + i * .06, sea.t + 1.4 + i * .06)));
  for (const c of [A.cw, A.cd, A.cc]) {                         // the sea fades in at its left edge, no hard border
    c.save(); c.globalCompositeOperation = 'destination-out'; const g = c.createLinearGradient(3330, 0, 3700, 0);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(3300, HOR - 20, 400, SHORE - HOR + 40); c.restore(); }
  if (t > sea.t + .8) for (const c of crests) {
    const P = beat(1) * 4, u = ((t - sea.t - .8 - c.ph) / P) % 1; if (t - sea.t - .8 - c.ph < 0) continue;
    draw(L, c.s, seg(u, 0, .22), (1 - seg(u, .45, 1)) * .9 * seg(t, sea.t + .8, sea.t + 2));
  }
  for (const f of foot) if (t > sea.t + .5) blot(A.cd, f.x, f.y, f.r, .35 * seg(t, sea.t + .5, sea.t + 1.5), 0, .7, f.x);
  // the world, painted as the road unrolls
  for (const P of world) paintPart(P, seg(t, P.t, P.t + P.d));
  yurt.forEach((P, i) => paintPart(P, seg(t, .2 + i * .07, .9 + i * .07)));
  // the imagined sea above the traveller: fragments come and go, fading out when they leave home
  const home = 1 - ss(seg(t, 13.0, 14.2));
  for (const m of imagined) { const p = seg(t, m.t, m.t + .35), a = (1 - seg(t, m.t + .7, m.t + 2.2)) * home; if (p > 0 && a > 0) draw(L, m.s, p, a); }
  // footprints in the sand of the desert road, drying away
  const x = travX(t), walking = t > T.walk0 && t < T.walk1;
  for (let d = 62; d < x - X0; d += 62) { const fx = X0 + d, tf = T.walk0 + (d / (X1 - X0)) * (T.walk1 - T.walk0); if (fx < 1100 || fx > 2500) continue;
    const a = .4 * (1 - seg(t, tf + 1, tf + 4)); if (a > 0) blot(A.cd, fx + ((d / 62) % 2 ? 8 : -6), GY + 6 + ((d / 62) % 2 ? 4 : 0), 4, a, 0, .45, d); }
  const tp = seg(t, 1.0, 2.0);
  if (tp > 0) { for (const c of [A.cw, A.cd]) c.globalAlpha = 1; traveller(x, t, walking); }
  // gulls over the sea
  if (t > sea.t + 2) for (const g of gulls) { const gx = g.x0 + (t - sea.t) * g.sp, gy = g.y0 + 10 * Math.sin(t * 1.3 + g.ph), fl = 8 * Math.sin(t * 7 + g.ph), a = seg(t, sea.t + 2, sea.t + 3);
    draw(L, mk([[gx - 22, gy - fl], [gx - 8, gy - 6], [gx, gy]], { w: 4, tone: TONE.nong, dry: .3, prof: 'tip', seed: 950 }), 1, a);
    draw(L, mk([[gx, gy], [gx + 8, gy - 6], [gx + 22, gy - fl]], { w: 4, tone: TONE.nong, dry: .3, prof: 'tip', seed: 951 }), 1, a); }
  A.xf(1, 0, 0);
  text(['Atalar sözi'], 880, 190, 44, .75 * fade(t, .4, 40.5, .6, .3));
  for (const [ls, a, b] of LINES) text(ls, 540, 400, 72, fade(t, a, b));
  text(['Ýüz eşidenden,'], 540, 420, 100, fade(t, T.prov + .25, 40.5, .45, .3), true);
  text(['bir gören ýagşy.'], 540, 538, 100, fade(t, T.prov2, 40.5, .45, .3));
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
