// Connection Before Correction (Turkmen subtitles, no narration): a 40 s vertical paper-cut lightbox film, drawn in Canvas 2D.
import { clamp, lerp, seg, ss, eio, eo, back, spring, mulberry, hash, monotone, track } from '/core/lib.js';

const W = 1080, H = 1920, DUR = 40, D0 = 1000;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const main = cv.getContext('2d');
const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
const [offC, off] = mk();          // one paper sheet at a time
const [scC, sc] = mk();            // scene A
const [sbC, sb] = mk();            // scene B (dissolves)

// ── narration timing (Kokoro durations) ───────────────────────────────────────
export const LINES = [
  { id: 'l01', t: 0.6, d: 2.221, text: 'Çagaňyz size kynçylyk döretmeýär.' },
  { id: 'l02', t: 3.5, d: 1.130, text: 'Onuň özi kynçylyk çekýär.' },
  { id: 'l03', t: 6.0, d: 3.541, text: 'Çaga aglap-gygyranda, onuň kiçijik beýnisi\nuly duýgulara gark bolýar.' },
  { id: 'l04', t: 10.2, d: 2.409, text: 'Häzirlikçe nesihat oňa ýetip bilmeýär.' },
  { id: 'l05', t: 15.0, d: 1.850, text: 'Şonuň üçin düzetmezden öň, ýakynlaşyň.' },
  { id: 'l06', t: 17.6, d: 1.764, text: 'Çöküň. Sesiňizi ýumşadyň.' },
  { id: 'l07', t: 20.2, d: 2.306, text: 'Duýgusynyň adyny tutuň:\n«Seniň gaty gaharyň geldi.»' },
  { id: 'l08', t: 24.0, d: 2.296, text: 'Çaga özüni howpsuz duýanda,\ntupan geçýär.' },
  { id: 'l09', t: 27.2, d: 1.845, text: 'Şondan soň ol\nhakykatdan hem öwrenip bilýär.' },
  { id: 'l10', t: 32.0, d: 1.648, text: null },          // shown as the paper strip, not subtitled
];
const subEnd = L => { const i = LINES.indexOf(L), nx = LINES[i + 1]; return nx ? nx.t - .45 : L.t + 3; };

// ── helpers ───────────────────────────────────────────────────────────────────
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], clamp(t)))).join(',')})`; };
const rgba = (h, a) => { const A = hex(h); return `rgba(${A[0]},${A[1]},${A[2]},${a})`; };
const shade = (h, k) => { const A = hex(h).map(v => Math.round(clamp(v * k, 0, 255))); return '#' + A.map(v => v.toString(16).padStart(2, '0')).join(''); };
const flick = t => 1 + .06 * Math.sin(7.3 * t) * Math.sin(3.1 * t);
function rrect(c, x, y, w, h, r) { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function circ(c, x, y, r) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); c.closePath(); }
// every sub-path wound the same way, so overlapping parts of one sheet fuse under 'nonzero'
function poly(c, pts) {
  let a = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }
  if (a < 0) pts = pts.slice().reverse();
  c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath();
}
// a rotated rounded bar (a limb) from (x,y) at angle a, length l, width w
function limb(c, x, y, a, l, w) {
  const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l, r = w / 2, pts = [];
  for (let i = 0; i <= 8; i++) { const b = a - Math.PI / 2 + Math.PI * i / 8; pts.push([ex + Math.cos(b) * r, ey + Math.sin(b) * r]); }
  for (let i = 0; i <= 8; i++) { const b = a + Math.PI / 2 + Math.PI * i / 8; pts.push([x + Math.cos(b) * r, y + Math.sin(b) * r]); }
  poly(c, pts);
  return [ex, ey];
}

// fibre grain + pulp mottling, made once from a seeded generator
const R = mulberry(11);
function noiseCanvas(n, blobs) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
  if (!blobs) {
    const im = x.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const v = 128 + (R() - .5) * 200; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
    x.putImageData(im, 0, 0);
    // fibres
    x.globalAlpha = .18; x.strokeStyle = '#fff'; x.lineWidth = 1;
    for (let i = 0; i < 260; i++) { x.beginPath(); const px = R() * n, py = R() * n, a = R() * 6.28; x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * 9, py + Math.sin(a) * 9 + 4, px + Math.cos(a) * 18, py + Math.sin(a) * 18); x.stroke(); }
  } else {
    x.fillStyle = '#808080'; x.fillRect(0, 0, n, n);
    for (let i = 0; i < 90; i++) { const px = R() * n, py = R() * n, r = 20 + R() * 70; const g = x.createRadialGradient(px, py, 0, px, py, r); const v = R() > .5 ? 255 : 0; g.addColorStop(0, `rgba(${v},${v},${v},.35)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  }
  return c;
}
const grainPat = main.createPattern(noiseCanvas(256, false), 'repeat');
const pulpPat = main.createPattern(noiseCanvas(512, true), 'repeat');

// ── the paper engine ──────────────────────────────────────────────────────────
// A layer: { dz, col, path(c,t), rule, trans, glow(c,t,s), noShadow }
// path() adds sub-paths in layer space (1080×1920 frame as seen from D0).
function xf(dz, cam) {
  const s = (D0 + dz) / (cam.D + dz), k = D0 / (cam.D + dz);
  return [s, W / 2 - W / 2 * s - cam.x * k, H / 2 - H / 2 * s - cam.y * k];
}
function sheet(dst, L, cam, t, scene) {
  const [s, tx, ty] = xf(L.dz, cam);
  const rule = L.rule || 'evenodd';
  off.setTransform(1, 0, 0, 1, 0, 0); off.globalCompositeOperation = 'source-over'; off.globalAlpha = 1; off.filter = 'none';
  off.clearRect(0, 0, W, H);
  off.setTransform(s, 0, 0, s, tx, ty);
  const P = (dy) => { off.beginPath(); off.save(); off.translate(0, dy); L.path(off, t); off.restore(); };
  // dark bottom edge → warm top rim → flat body
  P(0); off.fillStyle = shade(L.col, .55); off.fill(rule);
  off.globalCompositeOperation = 'source-atop';
  P(-3.5); off.fillStyle = mix(L.col, '#ffe2b0', .55); off.fill(rule);
  off.save(); P(-3.5); off.clip(rule); P(3.5); off.fillStyle = L.colStr || L.col; off.fill(rule); off.restore();
  // fibre grain
  off.globalAlpha = .07; off.fillStyle = grainPat; off.fillRect(-2000, -2000, 6000, 7000);
  // backlight through the sheet: pulp mottling + Gaussian-ish falloff around the light
  const lt = scene.light;
  if (L.trans > 0 && lt.I > 0) {
    off.globalAlpha = clamp(L.trans * lt.I * .55);
    const g = off.createRadialGradient(lt.x, lt.y, 0, lt.x, lt.y, lt.r);
    g.addColorStop(0, rgba(lt.col, 1)); g.addColorStop(.45, rgba(lt.col, .45)); g.addColorStop(1, rgba(lt.col, 0));
    off.fillStyle = g; off.fillRect(-2000, -2000, 6000, 7000);
    off.globalAlpha = clamp(L.trans * lt.I * .22); off.fillStyle = pulpPat; off.fillRect(-2000, -2000, 6000, 7000);
  }
  off.globalAlpha = 1; off.globalCompositeOperation = 'source-over';
  // composite: soft cast shadow onto the layers behind, depth of field
  dst.save();
  if (!L.noShadow) { dst.shadowColor = 'rgba(8,4,2,.55)'; dst.shadowBlur = (10 + L.gap * .16) * s; dst.shadowOffsetX = 2 * s; dst.shadowOffsetY = (6 + L.gap * .09) * s; }
  const blur = scene.dof ? Math.min(9, Math.abs(L.dz - scene.focus) * scene.dof) : 0;
  if (blur > .6) dst.filter = `blur(${blur.toFixed(1)}px)`;
  dst.drawImage(offC, 0, 0);
  dst.restore();
  if (L.glow) { dst.save(); dst.setTransform(s, 0, 0, s, tx, ty); L.glow(dst, t, s); dst.restore(); }
}
function drawScene(dst, scene, t) {
  dst.setTransform(1, 0, 0, 1, 0, 0); dst.globalAlpha = 1; dst.globalCompositeOperation = 'source-over'; dst.filter = 'none';
  dst.fillStyle = '#000'; dst.fillRect(0, 0, W, H);
  const Ls = scene.layers.slice().sort((a, b) => b.dz - a.dz);
  for (let i = 0; i < Ls.length; i++) { Ls[i].gap = (i > 0 ? Ls[i - 1].dz : Ls[i].dz + 80) - Ls[i].dz; if (Ls[i].on === undefined || Ls[i].on(t)) sheet(dst, Ls[i], scene.cam, t, scene); }
  // glow in "lighter" mode with a bloom halo
}
function emit(c, s, col, blur, a, fn) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(a); c.shadowColor = col; c.shadowBlur = blur * s; c.fillStyle = col; c.beginPath(); fn(c); c.fill(); c.restore();
}

// ── timeline values ───────────────────────────────────────────────────────────
// storm amount: the room's ladder goes violet-grey while the child is overwhelmed
const storm = t => t < 5.4 ? 1 : t < 23.6 ? 1 : 1 - ss(seg(t, 23.8, 26.6));
// lamp brightness in the room: dims for the silence before the turn
const lamp = t => (1 - .55 * ss(seg(t, 12.7, 13.8)) + .55 * ss(seg(t, 14.6, 15.4)) + .15 * ss(seg(t, 24, 27))) * flick(t);
const kneel = t => eio(seg(t, 17.55, 18.75));                // anticipation lives in the lean below
const CONNECT = 16.35;                                         // the spoken word "connect"
// camera keys
const camInt = track([
  [5.0, [1120, -60, -10]], [12.6, [1000, 40, 0]], [15.0, [900, 120, 40]], [17.6, [880, 110, 50]],
  [23.0, [800, 90, 170]], [30.6, [1060, 0, 40]],
]);
// exterior: target window centre (layer space of the façade at dz 220)
const WIN = { c: 1, r: 3 };
const winX = c => 270 + c * 150, winY = r => 620 + r * 160;
const tgX = (winX(WIN.c) + 45 - W / 2) * (D0 + 220) / D0, tgY = (winY(WIN.r) + 55 - H / 2) * (D0 + 220) / D0;
const camExtA = track([[0, [1150, 0, -60]], [1.6, [1080, tgX * .25, tgY * .2]], [5.9, [560, tgX, tgY]]]);
const camExtB = track([[29.6, [600, tgX, tgY]], [31.5, [880, tgX * .5, tgY * .45]], [36.5, [1240, 0, 30]], [40, [1290, 0, 40]]]);

// ── EXTERIOR: an apartment block at night ─────────────────────────────────────
const NIGHT = { sky: '#1a2a55', far: '#6a86c2', back: '#2a3b66', fac: '#3f5a92', tree: '#16224a', front: '#0b1128', win: '#ffb862' };
const winOrder = (() => { const o = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) if (!(c === WIN.c && r === WIN.r)) o.push([c, r]); const rr = mulberry(5); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; })();
const WIN_T0 = 31.0, WIN_DT = 0.24;
function winLit(c, r, t) {
  if (c === WIN.c && r === WIN.r) return ss(seg(t, 1.25, 1.55)) * flick(t + 3);
  const i = winOrder.findIndex(w => w[0] === c && w[1] === r);
  return ss(seg(t, WIN_T0 + i * WIN_DT, WIN_T0 + i * WIN_DT + .28)) * flick(t + i);
}
function exterior(t, cam) {
  const sw = ss(seg(t, 0.25, 1.1));          // the lamp switches on
  return {
    cam, focus: 220, dof: t > 29 ? .012 : .018,
    light: { x: 540, y: 380, r: 1500, I: .55 * sw + .25, col: '#9fb6ea' },
    layers: [
      { dz: 520, col: NIGHT.sky, trans: .9, noShadow: true, path: c => { c.rect(-900, -900, 2900, 4000); },
        glow: (c, t, s) => { emit(c, s, '#fff3d6', 60, .9 * sw, c => circ(c, 800, 300, 62)); emit(c, s, '#ffe9bd', 140, .25 * sw, c => circ(c, 800, 300, 120)); } },
      { dz: 380, col: NIGHT.far, trans: .7, path: c => {          // far rooftops
          c.moveTo(-900, 1180); let x = -900; const rr = mulberry(3);
          while (x < 2000) { const w = 60 + rr() * 110, h = 900 + rr() * 260; c.lineTo(x, h); c.lineTo(x + w, h); x += w; if (rr() > .7) { c.lineTo(x, h - 40); c.lineTo(x + 14, h - 40); c.lineTo(x + 14, h); } }
          c.lineTo(2000, 3200); c.lineTo(-900, 3200); c.closePath(); } },
      { dz: 240, col: NIGHT.back, trans: .3, path: c => c.rect(190, 520, 700, 1150),
        glow: (c, t, s) => {                                      // the light inside the windows
          for (let r = 0; r < 6; r++) for (let q = 0; q < 4; q++) {
            const L = winLit(q, r, t); if (L <= .01) continue;
            emit(c, s, '#ff9f3a', 22, .5 * L, c => c.rect(winX(q) - 4, winY(r) - 4, 98, 118));
          }
          // silhouettes in the first window: standing over at first, kneeling together at the end
          const L = winLit(WIN.c, WIN.r, t); if (L > .05) {
            const k = t > 20 ? 1 : 0, x0 = winX(WIN.c), y0 = winY(WIN.r) + 110;
            c.save(); c.fillStyle = 'rgba(30,14,8,.92)'; c.beginPath();
            const ph = k ? 52 : 82; rrect(c, x0 + 22, y0 - ph, 22, ph, 9); circ(c, x0 + 33, y0 - ph - 11, 10);
            rrect(c, x0 + 58, y0 - 40, 16, 40, 7); circ(c, x0 + 66, y0 - 48, 8.5); c.fill(); c.restore();
          }
        } },
      { dz: 220, col: NIGHT.fac, trans: .25, path: c => {
          c.rect(200, 560, 680, 1100); poly(c, [[170, 560], [910, 560], [880, 520], [200, 520]]);
          for (let r = 0; r < 6; r++) for (let q = 0; q < 4; q++) c.rect(winX(q), winY(r), 90, 110);
          c.rect(470, 1560, 140, 100);                               // door
        } },
      { dz: 90, col: NIGHT.tree, trans: .05, rule: 'nonzero', path: c => {
          circ(c, 120, 1420, 170); circ(c, 30, 1330, 120); circ(c, 230, 1330, 110); c.rect(105, 1500, 30, 200);
          circ(c, 990, 1450, 150); circ(c, 1080, 1360, 120); circ(c, 900, 1380, 100); c.rect(975, 1520, 30, 200);
          for (let x = -300; x < 1400; x += 46) c.rect(x, 1605, 14, 120); c.rect(-300, 1630, 1700, 12);
        } },
      { dz: 15, col: NIGHT.front, trans: 0, rule: 'nonzero', path: c => {
          c.moveTo(-900, 1720); for (let x = -900; x <= 2000; x += 90) c.quadraticCurveTo(x + 45, 1680 + 30 * hash(x), x + 90, 1720);
          c.lineTo(2000, 3400); c.lineTo(-900, 3400); c.closePath();
        } },
    ],
  };
}

// ── INTERIOR: the room inside the window ──────────────────────────────────────
const WARM = { wall: '#efcf9c', mid: '#c39463', sofa: '#8c5c3b', fig: '#3b2419', front: '#160b06' };
const STORMY = { wall: '#b9b2cf', mid: '#8a83a3', sofa: '#5b5474', fig: '#28203a', front: '#0d0a17' };
const RED = '#d8392b';
const FLOOR = 1505;
// the parent: tall jointed figure, kneels on "Get low"
function parentPath(c, t) {
  const k = kneel(t), x = 330;
  const lean = .04 * Math.sin(Math.PI * seg(t, 17.3, 17.75)) * -1 + .1 * k;   // a small rise (anticipation) then lean in
  const hip = 1170 + 225 * k;
  c.save(); c.translate(x, hip); c.rotate(lean);
  const hem = Math.max(70, FLOOR - hip + 4);
  poly(c, [[-62, -330], [62, -330], [52, 0], [88, hem], [-88, hem], [-52, 0]]);     // coat
  rrect(c, -16, -372, 32, 50, 10);                                                   // neck
  circ(c, 6, -418, 52); circ(c, -40, -452, 26);                                     // head + bun
  // back arm hangs; front arm: lecture point → relaxed → reaching out with the thread
  const a = armAngle(t);
  limb(c, -40, -300, Math.PI / 2 + .12, 270, 42);
  const [hx, hy] = limb(c, 44, -306, a, 285, 44); circ(c, hx, hy, 27);
  c.restore();
  // the front leg: thigh rotates forward from the hip, shin drops to the floor
  if (k > .02) {
    const ta = lerp(Math.PI / 2, .08, k);
    const [kx, ky] = limb(c, x + 24, hip + 8, ta, 190, 64);
    poly(c, [[kx - 28, ky], [kx + 28, ky], [kx + 26, FLOOR + 8], [kx - 26, FLOOR + 8]]);
    poly(c, [[kx - 6, FLOOR - 26], [kx + 62, FLOOR - 20], [kx + 64, FLOOR + 8], [kx - 6, FLOOR + 8]]);
  }
}
function armAngle(t) {
  const point = -0.42 + .08 * Math.sin(t * 9) * seg(t, 10.2, 10.6) * (1 - seg(t, 12.2, 12.6));   // jabbing while lecturing
  const keys = [[5.0, .95], [9.8, .95], [10.25, point], [12.2, point], [13.2, 1.25], [15.7, 1.25], [16.3, .02], [17.5, .02], [18.8, -.08], [26, -.08], [26.6, .35], [29.5, .35]];
  let a = keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0]) a = lerp(keys[i][1], keys[i + 1][1], eio(seg(t, keys[i][0], keys[i + 1][0])));
  return a;
}
function parentHand(t) {     // world position of the front hand (same maths as parentPath)
  const k = kneel(t), x = 330, hip = 1170 + 225 * k, lean = .04 * Math.sin(Math.PI * seg(t, 17.3, 17.75)) * -1 + .1 * k;
  const a = armAngle(t), sx = 44, sy = -306, ex = sx + Math.cos(a) * 285, ey = sy + Math.sin(a) * 285;
  return [x + ex * Math.cos(lean) - ey * Math.sin(lean), hip + ex * Math.sin(lean) + ey * Math.cos(lean)];
}
// the child: small jointed figure; flails under the storm, then calms and reaches out
const childX = t => lerp(745, 650, eio(seg(t, 27.0, 28.6)));
function childPose(t) {
  const fury = (t < 23.6 ? 1 : 1 - ss(seg(t, 23.6, 25.4))) * (1 - .6 * ss(seg(t, 20.2, 22.6)));
  const bob = Math.abs(Math.sin(t * 7.5)) * 16 * fury;
  const reach = ss(seg(t, 21.0, 22.4)) * (1 - ss(seg(t, 26.0, 26.6))) + ss(seg(t, 28.0, 28.8));
  const aL = lerp(lerp(2.1, -2.2 + .5 * Math.sin(t * 11), fury), Math.PI + .25, reach * (1 - fury));
  const aR = lerp(lerp(1.05, -1.0 + .5 * Math.sin(t * 11 + 1.7), fury), Math.PI - .1, reach * (1 - fury));
  return { bob, aL, aR, x: childX(t) };
}
function childPath(c, t) {
  const p = childPose(t), x = p.x, y = FLOOR - p.bob * .25;
  rrect(c, x - 34, y - 86, 26, 88, 11); rrect(c, x + 8, y - 86, 26, 88, 11);              // legs
  poly(c, [[x - 46, y - 250], [x + 46, y - 250], [x + 62, y - 80], [x - 62, y - 80]]);     // tunic
  circ(c, x, y - 298 - p.bob * .2, 46);                                                     // head
  poly(c, [[x - 10, y - 342], [x + 4, y - 372], [x + 16, y - 340]]);                         // tuft
  limb(c, x - 36, y - 236, p.aL, 120, 30); limb(c, x + 36, y - 236, p.aR, 120, 30);
}
function childChest(t) { const p = childPose(t); return [p.x, FLOOR - p.bob * .25 - 200]; }
function parentChest(t) { const k = kneel(t), hip = 1170 + 225 * k, lean = .04 * Math.sin(Math.PI * seg(t, 17.3, 17.75)) * -1 + .1 * k; return [330 + 20 + Math.sin(lean) * 250, hip - 250 * Math.cos(lean)]; }
function childHand(t) { const p = childPose(t), y = FLOOR - p.bob * .25; return [p.x - 36 + Math.cos(p.aL) * 120, y - 236 + Math.sin(p.aL) * 120]; }
// blocks: toppled on the floor, rebuilt one by one on the beat
const BLOCK_T = [26.55, 27.38, 28.22, 29.05, 29.88];
const BLOCKS = [[548, 0.5], [425, -.35], [940, .9], [640, 1.2], [860, -.2]];   // scattered x, rotation
function blockPath(c, t) {
  const S = 62, bx = 500;
  BLOCKS.forEach(([x, rot], i) => {
    const u = back(seg(t, BLOCK_T[i] - .42, BLOCK_T[i]), 1.4);
    const X = lerp(x, bx + (i % 2 ? 6 : -4), u), Y = lerp(FLOOR - S / 2 + 2, FLOOR - S / 2 - i * S, u) - Math.sin(Math.PI * seg(t, BLOCK_T[i] - .42, BLOCK_T[i])) * 90;
    const r = lerp(rot, (i % 2 ? .04 : -.03), u);
    c.save(); c.translate(X, Y); c.rotate(r); c.rect(-S / 2, -S / 2, S, S); c.restore();
  });
}
// the storm cloud over the child
const cloudK = t => 1 - ss(seg(t, 24.2, 25.9));
function cloudPath(c, t) {
  const k = cloudK(t); if (k <= .01) return;
  const x = childX(t) + 10, y = 960 - 520 * ss(seg(t, 24.2, 25.9)), s = .55 + .45 * k, wob = Math.sin(t * 2.3) * 6;
  c.save(); c.translate(x, y + wob); c.scale(s, s);
  [[-120, 20, 78], [-50, -30, 98], [50, -25, 92], [125, 22, 72], [0, 30, 90]].forEach(([dx, dy, r]) => circ(c, dx, dy, r));
  c.rect(-150, 20, 300, 70);
  // rain strips slide down in steps, like paper on a stick
  if (k > .3) for (let i = 0; i < 9; i++) {
    const ph = ((t * 1.6 + hash(i) * 3) % 1), rx = -130 + i * 32, ry = 110 + ph * 300;
    if (ph < .85) rrect(c, rx, ry, 9, 52, 4.5);
  }
  c.restore();
}
const FLASH = [7.85, 8.55, 11.45];
const flash = t => FLASH.reduce((m, f) => Math.max(m, t >= f ? Math.exp(-(t - f) * 9) : 0), 0) * cloudK(t);
// lecture shards fly from the parent, bounce off the cloud, fall
const SHARD_T = [10.35, 10.95, 11.55];
function shardPath(c, t) {
  SHARD_T.forEach((t0, i) => {
    const u = t - t0; if (u < 0 || u > 1.9) return;
    const sx = 400, sy = 760 + i * 30, hx = childX(t) - 150, hy = 1000 + i * 25;
    let x, y, r;
    if (u < .45) { const v = eo(u / .45); x = lerp(sx, hx, v); y = lerp(sy, hy, v) - Math.sin(Math.PI * v) * 60; r = v * 2; }
    else { const v = u - .45; x = hx - v * 140; y = hy + v * v * 420 - v * 80; r = 2 + v * 7; }
    if (y > FLOOR - 10) return;
    c.save(); c.translate(x, y); c.rotate(r); poly(c, [[-20, -10], [8, -16], [22, 4], [-4, 14], [-14, 2]]); c.restore();
  });
}
function interior(t, cam) {
  const st = storm(t), lm = lamp(t);
  const col = k => mix(WARM[k], STORMY[k], st);
  const hexCol = k => { const s = col(k).match(/\d+/g).map(Number); return '#' + s.map(v => v.toString(16).padStart(2, '0')).join(''); };
  const fl = flash(t);
  const focus = t < 17 ? lerp(300, 120, ss(seg(t, 13, 16))) : 120;
  return {
    cam, focus, dof: .02,
    light: { x: 190, y: 760, r: 1300, I: lm + fl * .8, col: st > .5 ? '#ffd9a8' : '#ffc884' },
    layers: [
      { dz: 520, col: '#141d3d', trans: .6, noShadow: true, path: c => c.rect(-900, -900, 2900, 4000),
        glow: (c, t, s) => emit(c, s, '#fff1d0', 40, .8, c => circ(c, 820, 520, 34)) },
      { dz: 420, col: hexCol('wall'), trans: .95, path: c => {
          c.rect(-900, -900, 2900, 4000);
          c.rect(630, 420, 120, 150); c.rect(770, 420, 120, 150); c.rect(630, 590, 120, 150); c.rect(770, 590, 120, 150);   // window panes
        },
        glow: (c, t, s) => { if (fl > .02) emit(c, s, '#eef0ff', 50, fl * .9, c => c.rect(620, 410, 280, 340)); } },
      { dz: 300, col: hexCol('mid'), trans: .45, path: c => {
          rrect(c, 160, 760, 26, 760, 10);                                                    // lamp pole
          poly(c, [[95, 760], [255, 760], [215, 640], [135, 640]]);                           // shade
          c.rect(300, 520, 150, 190); c.rect(322, 542, 106, 146);                             // picture frame
          c.rect(470, 610, 110, 130); c.rect(488, 628, 74, 94);
          c.rect(560, 880, 380, 18); for (let i = 0; i < 9; i++) c.rect(575 + i * 30 + (i > 5 ? 20 : 0), 790 + (i % 3) * 14, 22, 90 - (i % 3) * 14);  // shelf + books
        },
        glow: (c, t, s) => emit(c, s, '#ffcf8a', 70, .75 * lm, c => poly(c, [[100, 757], [250, 757], [212, 645], [138, 645]])) },
      { dz: 210, col: hexCol('sofa'), trans: .22, rule: 'nonzero', path: c => {
          rrect(c, -40, 1110, 470, 260, 50); rrect(c, -60, 1220, 520, 190, 40); c.rect(-20, 1400, 30, 110); c.rect(400, 1400, 30, 110);
          c.ellipse(560, 1500, 520, 48, 0, 0, Math.PI * 2);                                  // rug
        } },
      { dz: 132, col: hexCol('fig'), trans: .06, rule: 'nonzero', path: parentPath },
      { dz: 116, col: hexCol('fig'), trans: .06, rule: 'nonzero', path: childPath },
      { dz: 106, col: mix('#b46a3a', '#6e6688', st).replace(/rgb\((\d+),(\d+),(\d+)\)/, (m, a, b, d) => '#' + [a, b, d].map(v => (+v).toString(16).padStart(2, '0')).join('')), trans: .1, rule: 'nonzero', path: blockPath },
      { dz: 112, col: '#3a3450', trans: .05, rule: 'nonzero', path: shardPath, on: t => t > 10.3 && t < 13.6 },
      { dz: 96, col: '#6c6888', trans: .35, rule: 'nonzero', path: cloudPath, on: t => cloudK(t) > .01,
        glow: (c, t, s) => {
          const f = flash(t); if (f < .03) return;
          const x = childX(t) + 10, y = 1040;
          emit(c, s, '#f4f2ff', 30, f, c => poly(c, [[x - 10, y], [x + 26, y], [x + 2, y + 70], [x + 30, y + 70], [x - 22, y + 170], [x - 4, y + 92], [x - 30, y + 92]]));
        } },
      // the red thread of connection: grows from the parent's hand on "connect"
      { dz: 100, col: RED, trans: .2, rule: 'nonzero', noShadow: false, on: t => t > CONNECT - .05 && t < 30.6, path: (c, t) => {
          const [ax, ay] = parentChest(t), [bx, by] = childChest(t);
          const g = eo(seg(t, CONNECT, CONNECT + .75));
          const ex = lerp(ax, bx, g), ey = lerp(ay, by, g), mx = (ax + ex) / 2, my = Math.min(ay, ey) - 150 * g - 40;
          const N = 24, w = 5;
          c.moveTo(ax, ay - w);
          for (let i = 1; i <= N; i++) { const u = i / N, px = (1 - u) * (1 - u) * ax + 2 * u * (1 - u) * mx + u * u * ex, py = (1 - u) * (1 - u) * ay + 2 * u * (1 - u) * my + u * u * ey; c.lineTo(px, py - w); }
          for (let i = N; i >= 0; i--) { const u = i / N, px = (1 - u) * (1 - u) * ax + 2 * u * (1 - u) * mx + u * u * ex, py = (1 - u) * (1 - u) * ay + 2 * u * (1 - u) * my + u * u * ey; c.lineTo(px, py + w); }
          c.closePath();
        },
        glow: (c, t, s) => { const g = seg(t, CONNECT, CONNECT + .75); const p = Math.exp(-Math.max(0, t - CONNECT - .75) * 2.5); if (g > 0 && g < 1 || p > .05) { const [bx, by] = childChest(t), [ax, ay] = parentChest(t); emit(c, s, '#ff8a5c', 50, .55 * Math.max(p, g < 1 ? .6 : 0), c => circ(c, lerp(ax, bx, eo(g)), lerp(ay, by, eo(g)), 16)); } } },
      { dz: 20, col: hexCol('front'), trans: 0, rule: 'nonzero', path: c => {
          c.moveTo(-900, 1560); c.lineTo(2000, 1560); c.lineTo(2000, 3600); c.lineTo(-900, 3600); c.closePath();
          // a plant at the left, a curtain edge at the right
          for (let i = 0; i < 7; i++) { const a = -2.6 + i * .32, l = 220 + 60 * hash(i + 2); c.save(); c.translate(70, 1570); c.rotate(a); c.ellipse(l / 2, 0, l / 2, 30, 0, 0, Math.PI * 2); c.restore(); }
          c.moveTo(1010, -900); c.lineTo(1400, -900); c.lineTo(1400, 1600); c.quadraticCurveTo(1040, 900, 1010, -900); c.closePath();
        } },
    ],
  };
}

// ── subtitles and the closing paper strip ─────────────────────────────────────
let fontReady = false;
function wrapRows(c, text, maxW) {
  const out = [];
  for (const para of text.split('\n')) {
    let row = '';
    for (const w of para.split(' ')) { const tr = row ? row + ' ' + w : w; if (row && c.measureText(tr).width > maxW) { out.push(row); row = w; } else row = tr; }
    out.push(row);
  }
  return out;
}
function subtitles(c, t) {
  for (const L of LINES) {
    if (!L.text) continue;
    const t0 = L.t - .12, t1 = subEnd(L); if (t < t0 || t > t1 + .25) continue;
    const a = Math.min(ss(seg(t, t0, t0 + .22)), 1 - ss(seg(t, t1, t1 + .25)));
    c.save(); c.globalAlpha = a; c.font = '500 54px Corm, serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    const rows = wrapRows(c, L.text, 920);
    c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 14; c.shadowOffsetY = 2; c.fillStyle = '#f7ead4';
    const y0 = H - 330 - (rows.length - 1) * 64;
    rows.forEach((r, i) => c.fillText(r, W / 2, y0 + i * 64));
    c.restore();
  }
}
const STRIP = { t: 32.0, x: 110, y: 1330, w: 860, h: 132, text: 'Ilki ýakynlyk, soň düzediş.' };
function strip(c, t) {
  if (t < STRIP.t - .1) return;
  const g = eo(seg(t, STRIP.t, STRIP.t + .9)), w = STRIP.w * g;
  // paper strip, revealed from its left edge (texture not squashed)
  c.save();
  c.beginPath(); c.rect(STRIP.x - 20, STRIP.y - 40, w + 40, STRIP.h + 80); c.clip();
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 22; c.shadowOffsetY = 10;
  c.beginPath();
  const torn = (x0, x1, y, up) => { for (let x = x0; x <= x1; x += 18) c.lineTo(x, y + (hash(x * .37 + (up ? 1 : 7)) - .5) * 7); };
  c.moveTo(STRIP.x, STRIP.y); torn(STRIP.x, STRIP.x + STRIP.w, STRIP.y, 1); c.lineTo(STRIP.x + STRIP.w, STRIP.y + STRIP.h);
  for (let x = STRIP.x + STRIP.w; x >= STRIP.x; x -= 18) c.lineTo(x, STRIP.y + STRIP.h + (hash(x * .51 + 3) - .5) * 7);
  c.closePath(); c.fillStyle = '#f1e2c4'; c.fill();
  c.shadowColor = 'transparent';
  c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .1; c.fillStyle = grainPat; c.fillRect(STRIP.x, STRIP.y - 10, STRIP.w, STRIP.h + 20);
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.fillStyle = 'rgba(255,236,200,.6)'; c.fillRect(STRIP.x, STRIP.y - 2, STRIP.w, 3);
  c.font = 'italic 600 66px Corm, serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#3a2216';
  { const mw = STRIP.w - 150, w1 = c.measureText(STRIP.text).width; if (w1 > mw) c.font = `italic 600 ${Math.floor(66 * mw / w1)}px Corm, serif`; }
  c.fillText(STRIP.text, STRIP.x + 44, STRIP.y + STRIP.h / 2 + 4);
  c.restore();
  // red seal stamps down after the strip
  const sp = seg(t, 33.35, 33.55); if (sp > 0) {
    const s = lerp(1.6, 1, eo(sp)), x = STRIP.x + STRIP.w - 70, y = STRIP.y - 34;
    c.save(); c.translate(x, y); c.rotate(-.12); c.scale(s, s); c.globalAlpha = clamp(sp * 2);
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
    c.beginPath(); rrect(c, -46, -46, 92, 92, 10); c.fillStyle = RED; c.fill(); c.shadowColor = 'transparent';
    // a heart cut from the seal
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(0, 26); c.bezierCurveTo(-46, -6, -22, -40, 0, -16); c.bezierCurveTo(22, -40, 46, -6, 0, 26); c.fill();
    c.restore();
  }
}

// ── frame ─────────────────────────────────────────────────────────────────────
function render(t) {
  main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; main.filter = 'none';
  const drift = [Math.sin(t * .7) * .6, Math.cos(t * .53) * .6];
  const ci = camInt(clamp(t, 5, 30.6)), ce = t < 15 ? camExtA(clamp(t, 0, 5.9)) : camExtB(clamp(t, 29.6, 40));
  const camI = { D: ci[0], x: ci[1] + drift[0], y: ci[2] + drift[1] }, camE = { D: ce[0], x: ce[1] + drift[0], y: ce[2] + drift[1] };
  const xA = seg(t, 5.0, 5.85), xB = seg(t, 29.6, 30.6);
  if (t < 5.0) drawScene(sc, exterior(t, camE), t), main.drawImage(scC, 0, 0);
  else if (t < 5.85) { drawScene(sc, exterior(t, camE), t); drawScene(sb, interior(t, camI), t); main.drawImage(scC, 0, 0); main.globalAlpha = ss(xA); main.drawImage(sbC, 0, 0); main.globalAlpha = 1; }
  else if (t < 29.6) drawScene(sc, interior(t, camI), t), main.drawImage(scC, 0, 0);
  else if (t < 30.6) { drawScene(sc, interior(t, camI), t); drawScene(sb, exterior(t, camE), t); main.drawImage(scC, 0, 0); main.globalAlpha = ss(xB); main.drawImage(sbC, 0, 0); main.globalAlpha = 1; }
  else drawScene(sc, exterior(t, camE), t), main.drawImage(scC, 0, 0);
  // the lamp: darkness before the switch, vignette always
  const dark = 1 - ss(seg(t, 0.2, 1.0)) * .9 - .1 * ss(seg(t, 0.2, 1.0));
  if (dark > 0) { main.fillStyle = `rgba(0,0,0,${dark})`; main.fillRect(0, 0, W, H); }
  const v = main.createRadialGradient(W / 2, H * .45, H * .25, W / 2, H * .5, H * .78);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); main.fillStyle = v; main.fillRect(0, 0, W, H);
  strip(main, t);
  subtitles(main, t);
  // ending: the light settles low for the last second
  const end = .35 * ss(seg(t, 39.0, 40)); if (end > 0) { main.fillStyle = `rgba(0,0,0,${end})`; main.fillRect(0, 0, W, H); }
}

// ── sound events for the mixer ────────────────────────────────────────────────
const EV = [
  { t: 0.25, type: 'switch' }, { t: 0.3, type: 'bed_ext', d: 5.8 }, { t: 1.25, type: 'window', i: 0 },
  { t: 5.0, type: 'whoosh' }, { t: 5.4, type: 'rain', d: 7.2 },
  ...FLASH.map(t => ({ t, type: 'thunder' })),
  ...SHARD_T.map(t => ({ t, type: 'shard' })), ...SHARD_T.map(t => ({ t: t + .45, type: 'bounce' })),
  { t: 12.7, type: 'dim' }, { t: 15.0, type: 'undim' },
  { t: CONNECT, type: 'thread' }, { t: 17.45, type: 'cloth' }, { t: 18.7, type: 'knee' },
  { t: 24.2, type: 'cloud_away' },
  ...BLOCK_T.map((t, i) => ({ t, type: 'block', i })),
  { t: 29.6, type: 'whoosh' }, { t: 30.2, type: 'bed_ext', d: 9.8 },
  ...winOrder.map((w, i) => ({ t: WIN_T0 + i * WIN_DT, type: 'window', i: i + 1 })),
  { t: 32.0, type: 'strip' }, { t: 33.45, type: 'seal' },
];

window.DUR = DUR;
window.EV = EV;
window.render = render;
window.TEXTS = t => (t >= STRIP.t + .9 ? [{ id: 'strip', text: STRIP.text, x0: STRIP.x, y0: STRIP.y, x1: STRIP.x + STRIP.w, y1: STRIP.y + STRIP.h }] : []);
document.fonts.load('500 54px Corm').then(() => document.fonts.load('italic 600 66px Corm')).then(() => { fontReady = true; render(0); window.READY = true; });
