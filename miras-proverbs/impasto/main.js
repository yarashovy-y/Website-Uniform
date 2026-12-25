// Ýagşy söz – ýarym döwlet. A 10 s impasto reel (1080×1920).
// A grey evening courtyard. An elder offers a bowl of tea and a kind word; the word travels as a warm
// ribbon of paint, and from the listener the knife re-lays the whole courtyard in colour.
// Engine: Lemo-Opuscar impasto (engine/impasto.js renderer, engine/plate.js reference → knife strokes).
import { Impasto, Strokes, hex, shade, BRUSH, DAB, KNIFE } from './engine/impasto.js';
import { Ref, paintRef } from './engine/plate.js';

const W = 1080, H = 1920, NEVER = 1e6;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); }, seg = (t, a, b) => clamp((t - a) / (b - a));
const hash = n => { n = Math.sin(n * 127.1 + 311.7) * 43758.5453; return n - Math.floor(n); };
const BEAT = .5568, beat = k => .39 + k * BEAT;
const T_WORD = beat(3), T_ARRIVE = beat(6), T_REV = beat(6) + .05;     // 2.06 s → 3.73 s, colour from 3.78 s
const P = pts => c => { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); };
const El = (x, y, rx, ry, r = 0) => c => c.ellipse(x, y, rx, ry, r, 0, Math.PI * 2);
const lin = (x0, y0, x1, y1, st) => c => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };
const rad = (x, y, r0, r1, st) => c => { const g = c.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, col]) => g.addColorStop(o, col)); return g; };

// layout
const FLOOR = 1180, ELDER = [330, 1290], YOUNG = [760, 1300], TABLE = [545, 1365];
const MOUTH = [372, 1012], EAR = [712, 1030];

function buildPlate() {
  const R = new Ref(W, H, .55);
  // evening sky through the courtyard opening, then the clay wall with an arched gate
  R.fill(P([[0, 0], [W, 0], [W, 520], [0, 520]]), lin(0, 0, 0, 520, [[0, '#2f3f72'], [.55, '#6a5f8a'], [1, '#e7a066']]), { dir: 0, fallback: 0, group: 'sky', maxR: 40, detail: 1.6 });
  R.fill(c => { c.moveTo(0, 470); for (let x = 0; x <= W; x += 60) c.lineTo(x, 470 - 26 * Math.sin(x * .011) - 14 * hash(x)); c.lineTo(W, FLOOR); c.lineTo(0, FLOOR); c.closePath(); },
    lin(0, 470, 0, FLOOR, [[0, '#c9925e'], [.6, '#b37a4c'], [1, '#8e5a38']]), { dir: 90, fallback: 90, group: 'wall', maxR: 34, aj: .5 });
  R.fill(c => { c.moveTo(380, FLOOR); c.lineTo(380, 760); c.arc(540, 760, 160, Math.PI, 0); c.lineTo(700, FLOOR); c.closePath(); }, lin(0, 600, 0, FLOOR, [[0, '#3a2a3e'], [1, '#22182a']]), { dir: 90, group: 'gate', maxR: 18 });
  R.tint(c => c.rect(0, 470, W, 710), rad(540, 700, 40, 640, [[0, 'rgba(255,200,130,.35)'], [1, 'rgba(255,200,130,0)']]));
  // a pomegranate-red lantern by the gate, vine on the wall
  R.fill(El(812, 720, 34, 44), rad(805, 710, 4, 50, [[0, '#ffd27a'], [.5, '#e0742e'], [1, '#9c3220']]), { group: 'lamp', maxR: 6 });
  R.line(c => { c.moveTo(812, 676); c.lineTo(812, 600); }, '#2a1c18', 5, { group: 'lampc', maxR: 3 });
  for (let i = 0; i < 9; i++) R.fill(El(80 + i * 30 + 20 * hash(i), 560 + i * 55, 30, 18, hash(i * 3) * 3), i % 2 ? '#4f6a3a' : '#6c8a48', { group: 'vine' + i, maxR: 8, dir: 'edge' });
  // floor: worn brick, warm carpet under the tea
  R.fill(P([[0, FLOOR], [W, FLOOR], [W, H], [0, H]]), lin(0, FLOOR, 0, H, [[0, '#9a6e4c'], [1, '#4e3428']]), { dir: 0, fallback: 0, group: 'floor', maxR: 34, aj: .3 });
  R.fill(P([[150, 1330], [930, 1330], [1010, 1520], [70, 1520]]), lin(0, 1330, 0, 1520, [[0, '#a8322a'], [1, '#7c1f22']]), { dir: 0, group: 'carpet', maxR: 16 });
  for (let i = 0; i < 6; i++) { const x = 200 + i * 128; R.fill(P([[x, 1395], [x + 34, 1425], [x, 1455], [x - 34, 1425]]), i % 2 ? '#e6b450' : '#f2e2b8', { group: 'gul' + i, maxR: 5 }); }
  R.fill(P([[150, 1330], [930, 1330], [938, 1348], [142, 1348]]), '#e6b450', { dir: 0, group: 'border', maxR: 5 });
  // low table with the teapot and a second bowl
  R.fill(El(TABLE[0], TABLE[1], 120, 30), '#5a3424', { dir: 0, group: 'table', maxR: 8 });
  R.fill(El(TABLE[0] - 10, TABLE[1] - 44, 40, 34), rad(TABLE[0] - 22, TABLE[1] - 56, 4, 46, [[0, '#f0f2f4'], [1, '#5c7fae']]), { group: 'pot', maxR: 5 });
  R.line(c => { c.moveTo(TABLE[0] + 26, TABLE[1] - 48); c.quadraticCurveTo(TABLE[0] + 54, TABLE[1] - 64, TABLE[0] + 60, TABLE[1] - 78); }, '#5c7fae', 9, { group: 'spout', maxR: 3 });
  R.fill(El(TABLE[0] + 70, TABLE[1] - 12, 18, 9), '#f0f2f4', { group: 'bowl2', maxR: 3 });
  // the elder (left, seated, telpek, red-striped robe), the young listener (right, green robe, headscarf)
  const robe = (x, y, col, col2, grp, mirror) => { const s = mirror ? -1 : 1;
    R.fill(c => { c.moveTo(x - 95 * s, y + 40); c.quadraticCurveTo(x - 110 * s, y - 120, x - 50 * s, y - 270); c.lineTo(x + 40 * s, y - 275); c.quadraticCurveTo(x + 100 * s, y - 120, x + 140 * s, y + 40); c.closePath(); },
      lin(x - 100 * s, 0, x + 120 * s, 0, [[0, col], [1, col2]]), { dir: 90, fallback: 90, group: grp, maxR: 12, aj: .3 }); };
  robe(ELDER[0], ELDER[1], '#7a2a24', '#4a1a18', 'erobe', false);
  for (let i = 0; i < 5; i++) R.line(c => { c.moveTo(ELDER[0] - 60 + i * 34, ELDER[1] - 240); c.lineTo(ELDER[0] - 80 + i * 44, ELDER[1] + 30); }, '#c08a3a', 6, { group: 'estripe' + i, maxR: 3, dir: 90 });
  R.fill(El(ELDER[0] + 6, ELDER[1] - 330, 46, 56), rad(ELDER[0] + 20, ELDER[1] - 340, 6, 60, [[0, '#d8a07a'], [1, '#8a5a40']]), { group: 'ehead', maxR: 6 });
  R.fill(c => { c.moveTo(ELDER[0] - 34, ELDER[1] - 318); c.quadraticCurveTo(ELDER[0] - 28, ELDER[1] - 250, ELDER[0] + 10, ELDER[1] - 196); c.quadraticCurveTo(ELDER[0] + 40, ELDER[1] - 250, ELDER[0] + 50, ELDER[1] - 318); c.quadraticCurveTo(ELDER[0] + 8, ELDER[1] - 296, ELDER[0] - 34, ELDER[1] - 318); c.closePath(); }, lin(0, ELDER[1] - 320, 0, ELDER[1] - 196, [[0, '#d8d2c6'], [1, '#a8a296']]), { group: 'beard', maxR: 5, dir: 90, fallback: 90 });
  R.fill(c => { c.ellipse(ELDER[0] + 4, ELDER[1] - 392, 62, 52, 0, 0, Math.PI * 2); }, '#2a2626', { group: 'telpek', maxR: 7, type: DAB, detail: 1.4 });
  robe(YOUNG[0], YOUNG[1], '#3f6a46', '#24402c', 'yrobe', true);
  R.fill(El(YOUNG[0] - 6, YOUNG[1] - 318, 42, 52), rad(YOUNG[0] - 20, YOUNG[1] - 330, 6, 56, [[0, '#e2ae86'], [1, '#956448']]), { group: 'yhead', maxR: 6 });
  R.fill(c => { c.moveTo(YOUNG[0] - 50, YOUNG[1] - 330); c.quadraticCurveTo(YOUNG[0] - 10, YOUNG[1] - 420, YOUNG[0] + 46, YOUNG[1] - 330); c.lineTo(YOUNG[0] + 60, YOUNG[1] - 250); c.lineTo(YOUNG[0] + 30, YOUNG[1] - 300); c.quadraticCurveTo(YOUNG[0] - 10, YOUNG[1] - 380, YOUNG[0] - 36, YOUNG[1] - 300); c.closePath(); }, '#d9b54a', { group: 'scarf', maxR: 5 });
  const st = paintRef(R, { R: [40, 20, 10, 5, 2.6], T: 11, seed: 7, rev: (x, y) => Math.hypot(x - EAR[0], (y - EAR[1]) * .8) / 900 * 2.4 });
  return { st, R };
}

// moving parts, painted each frame: the elder's arm holding out the tea bowl, the listener's hand taking it, the word ribbon, steam
function arms(out, t) {
  const reach = ss(seg(t, .6, 1.8)), take = ss(seg(t, beat(8), beat(9.5)));
  const sh = [ELDER[0] + 40, ELDER[1] - 230], hand = [lerp(ELDER[0] + 120, 548, reach), lerp(ELDER[1] - 150, 1120, reach)];
  const c = hex('#6a2420');
  out.push({ x: (sh[0] + hand[0]) / 2, y: (sh[1] + hand[1]) / 2, ang: Math.atan2(hand[1] - sh[1], hand[0] - sh[0]), len: Math.hypot(hand[0] - sh[0], hand[1] - sh[1]) * 1.05, wid: 46, c, c2: shade(c, .8), seed: 3, type: KNIFE, taper: .2 });
  out.push({ x: hand[0], y: hand[1] - 4, ang: 0, len: 30, wid: 24, c: hex('#c48e68'), seed: 4, type: DAB });
  const ysh = [YOUNG[0] - 40, YOUNG[1] - 230], yh = [lerp(YOUNG[0] - 70, 600, take), lerp(YOUNG[1] - 120, 1128, take)];
  out.push({ x: (ysh[0] + yh[0]) / 2, y: (ysh[1] + yh[1]) / 2, ang: Math.atan2(yh[1] - ysh[1], yh[0] - ysh[0]), len: Math.hypot(yh[0] - ysh[0], yh[1] - ysh[1]) * 1.05, wid: 42, c: hex('#365c3c'), seed: 5, type: KNIFE, taper: .2 });
  out.push({ x: yh[0], y: yh[1] - 4, ang: 0, len: 26, wid: 22, c: hex('#d4a07c'), seed: 6, type: DAB });
  const bx = lerp(hand[0] + 18, (hand[0] + yh[0]) / 2, take), by = hand[1] - 22;      // the käse (tea bowl)
  out.push({ x: bx, y: by, ang: 0, len: 52, wid: 26, c: hex('#f2f0ea'), c2: hex('#6c8cbc'), seed: 7, type: DAB, hgt: 1.3 });
  out.push({ x: bx, y: by - 10, ang: 0, len: 40, wid: 8, c: hex('#9a5a24'), seed: 8, type: DAB, hgt: .6 });
  return [bx, by];
}
const bez = (a, b, c, d, u) => { const v = 1 - u; return [v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0], v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1]]; };
function ribbon(out, t) {
  if (t < T_WORD) return;
  const dur = T_ARRIVE - T_WORD, n = 34, cols = ['#ffd77a', '#f6b04a', '#ffe9a8', '#f39a3c'];
  const path = u => bez(MOUTH, [430, 760], [650, 760], EAR, u);
  for (let k = 0; k < n; k++) {
    const u0 = k / n, ta = T_WORD + u0 * dur; if (t < ta) break;
    const age = t - ta, a = clamp(1 - (age - 1.1) / .9); if (a <= .01) continue;
    const u1 = u0 + (1 / n) * clamp((t - ta) / (dur / n)), [xa, ya] = path(u0), [xb, yb] = path(u1);
    const w = 52 * Math.sin(Math.PI * clamp(.08 + u0 * .9)) * (1 + .5 * ss(seg(t, T_ARRIVE, T_ARRIVE + .5)) * (u0 > .8 ? 1 : 0));
    out.push({ x: (xa + xb) / 2, y: (ya + yb) / 2 - 6 * Math.sin(t * 3 + k), ang: Math.atan2(yb - ya, xb - xa), len: Math.hypot(xb - xa, yb - ya) * 1.9 + w * .6, wid: Math.max(2, w),
      c: hex(cols[k % 4]), c2: hex(cols[(k + 1) % 4]), seed: 50 + k, type: BRUSH, alpha: a, hgt: 1.3 });
  }
}
function steam(out, t, bx, by) {
  for (let i = 0; i < 5; i++) { const ph = (t * .45 + i / 5) % 1, x = bx + Math.sin(ph * 6 + i) * 14, y = by - 20 - ph * 130;
    out.push({ x, y, ang: Math.PI / 2 + Math.sin(ph * 5) * .4, len: 34, wid: 12 * (1 - ph), c: hex('#f4ece0'), seed: 90 + i, type: BRUSH, alpha: .45 * Math.sin(Math.PI * ph), hgt: .3 }); }
}
// sparks of the "half fortune": gold dabs knifed into the carpet and wall as colour spreads
function gold(out, t) {
  for (let i = 0; i < 26; i++) { const x = 80 + hash(i * 3.3) * 920, y = 560 + hash(i * 5.1) * 1000, ti = T_REV + Math.hypot(x - EAR[0], (y - EAR[1]) * .8) / 900 * 2.4 + .2;
    const a = ss(seg(t, ti, ti + .35)); if (a <= 0) continue;
    out.push({ x, y, ang: hash(i) * 3, len: 16 + 10 * hash(i * 7), wid: 9, c: hex('#ffd76a'), c2: hex('#f0a838'), seed: 200 + i, type: DAB, alpha: a * .9, hgt: 1.5 }); }
}

let E, PL, TEX, dyn, els;
const fade = (t, a, b) => Math.min(ss(seg(t, a, a + .35)), 1 - ss(seg(t, b - .35, b)));
function render(t) {
  const cam = { x: W / 2, y: lerp(1060, 1040, ss(seg(t, 0, 10))), zoom: lerp(1.1, 1.17, ss(seg(t, 0, 10))) };
  const g = { grey: 1, reveal: T_REV, revDur: .3 };
  E.begin([.3, .26, .22]);
  E.under(TEX, W, H, { t, cam, ...g, revC: [EAR[0], EAR[1], 900 / 2.4] });
  E.draw(PL, { t, cam, ...g });
  // the figures' moving parts stay grey until the colour wave reaches them
  const armsRev = T_REV + .15;
  const [bx, by] = arms(dyn, t); E.drawNow(dyn.data(), { t, cam, grey: 1, reveal: armsRev, revDur: .25, run: 0 }); dyn.clear();
  steam(dyn, t, bx, by); E.drawNow(dyn.data(), { t, cam, grey: 0, run: 0 }); dyn.clear();
  ribbon(dyn, t); gold(dyn, t); E.drawNow(dyn.data(), { t, cam, grey: 0, run: .2 }); dyn.clear();
  const warm = ss(seg(t, T_REV, T_REV + 2.6));
  E.finish({ expo: lerp(.95, 1.03, warm), sat: lerp(1, 1.08, warm), contrast: 1.04, vig: .3, spec: lerp(.28, .2, warm), light: [lerp(-.3, -.6, warm), -.6, .7], lightCol: [1, lerp(.95, .9, warm), lerp(.92, .8, warm)] });
  els.ttl.style.opacity = .85 * ss(seg(t, .3, 1));
  els.s1.style.opacity = fade(t, 1.0, 10.4); els.s1.style.transform = `translateY(${(1 - ss(seg(t, 1.0, 1.5))) * 14}px)`;
  els.s2.style.opacity = fade(t, 5.4, 10.4); els.s2.style.transform = `translateY(${(1 - ss(seg(t, 5.4, 5.9))) * 14}px)`;
}
window.DUR = 10;
window.render = render;
(async () => {
  await document.fonts.load('italic 600 92px "Cormorant Garamond"'); await document.fonts.load('italic 500 46px "Cormorant Garamond"');
  E = new Impasto(document.getElementById('c'), { W, H, ss: 2 }); dyn = new Strokes(2048);
  const { st, R } = buildPlate(); PL = E.batch(st.data()); TEX = E.texture(R.ctx.canvas);
  els = { ttl: document.getElementById('ttl'), s1: document.getElementById('s1'), s2: document.getElementById('s2') };
  render(0); window.READY = true;
})();
