// Same Steps, Every Night: a 40 s vertical paper-cut lightbox film about toddler sleep, drawn in Canvas 2D.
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
  { id: 'l01', t: 0.6, d: 2.788, text: 'Ukudan öňki jedel\nýatmak wagtyndan has öň başlanýar.' },
  { id: 'l02', t: 4.3, d: 2.166, text: 'Işjeň kiçijik beýni birden öçüp bilmeýär.' },
  { id: 'l03', t: 7.25, d: 1.918, text: 'Ol ukynyň ýakynlaşýandygyny bilmeli.' },
  { id: 'l04', t: 9.9, d: 2.106, text: 'Şonuň üçin her gije\nşol bir ädimleri gaýtalaň.' },
  { id: 'l05', t: 13.0, d: 2.885, text: 'Suwa düşmek. Pižama.\nBir kitap. Bir aýdym.' },
  { id: 'l06', t: 17.4, d: 2.276, text: 'Ýagtylygy azaldyň,\nekranlary bir gyra goýuň.' },
  { id: 'l07', t: 20.6, d: 2.564, text: 'Her gije birmeňzeş\n«Gijäň rahat bolsun» diýiň,\nsoň arkaýyn çykyp gidiň.' },
  { id: 'l08', t: 25.6, d: 1.955, text: 'Şol bir tertip size içgysgynç görünýär.' },
  { id: 'l09', t: 28.4, d: 1.628, text: 'Çaga bolsa özüni howpsuz duýýar.' },
  { id: 'l10', t: 32.0, d: 2.795, text: null },          // shown as the paper strip, not subtitled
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


const hexMix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], clamp(t))).toString(16).padStart(2, '0')).join(''); };
function seg2(c, p, q, w) {                      // a limb between two world points
  const a = Math.atan2(q[1] - p[1], q[0] - p[0]), l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return limb(c, p[0], p[1], a, l, w);
}
const keyed = (keys, t, ease = eio) => { let v = keys[0][1]; for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0]) v = lerp(keys[i][1], keys[i + 1][1], ease(seg(t, keys[i][0], keys[i + 1][0]))); return v; };

// ── story beats (seconds) ─────────────────────────────────────────────────────
const CARD_T = [13.12, 13.56, 14.55, 15.3];        // Bath · Pajamas · One book · One song (from the take's word gaps)
const DIM = 17.55, SCREEN_AWAY = 18.7, GOODNIGHT = 21.35, DOOR_CLOSE = 23.75;
const warmK = t => ss(seg(t, 10.0, 11.6));          // busy cold light → warm routine
const nightK = t => ss(seg(t, DIM, DIM + .8));      // lamp dims → moonlight
const FLOOR = 1505;

// ladders: busy (cold, bright) → routine (warm) → night (moonlit blue)
const BUSY = { wall: '#e4ebef', mid: '#a3b1bd', bed: '#7a8c9e', fig: '#283040', front: '#10151c' };
const WARM = { wall: '#efcf9c', mid: '#c39463', bed: '#8c5c3b', fig: '#3b2419', front: '#160b06' };
const NIGHT_IN = { wall: '#6f80b3', mid: '#4b5a8a', bed: '#323e68', fig: '#151a32', front: '#060914' };
const RED = '#d8392b';
const ladder = (k, t) => hexMix(hexMix(BUSY[k], WARM[k], warmK(t)), NIGHT_IN[k], nightK(t));

// ── the toddler: sits bouncing with a glowing tablet, later lies down ─────────
const HIP = [560, 1292];
const lieK = t => eio(seg(t, 19.35, 20.25));
const bounce = t => t < 9.9 ? Math.abs(Math.sin(t * 6.2)) * 30 * ss(seg(t, 4.4, 5.2)) : t < 11 ? Math.abs(Math.sin(t * 6.2)) * 30 * (1 - ss(seg(t, 9.9, 10.8))) : 0;
function todd(t) {
  const rot = -Math.PI / 2 * lieK(t), b = bounce(t);
  const hip = [HIP[0], HIP[1] - b];
  const R = (lx, ly) => [hip[0] + lx * Math.cos(rot) - ly * Math.sin(rot), hip[1] + lx * Math.sin(rot) + ly * Math.cos(rot)];
  return { hip, R, rot, b };
}
function toddHead(t) { return todd(t).R(4, -205); }
function toddPath(c, t) {
  const { hip, R, b } = todd(t);
  // legs stay along the mattress (kicking while bouncing)
  const kick = Math.sin(t * 6.2) * .25 * (b > 1 ? 1 : 0);
  seg2(c, [hip[0] + 10, hip[1] - 6], [hip[0] + 165, hip[1] - 10 - 40 * Math.max(0, kick)], 36);
  seg2(c, [hip[0] + 6, hip[1] + 4], [hip[0] + 160, hip[1] + 2 - 40 * Math.max(0, -kick)], 36);
  // torso, head, hair tuft
  poly(c, [R(-50, 6), R(50, 6), R(40, -150), R(-40, -150)]);
  const h = R(4, -205); circ(c, h[0], h[1], 46);
  poly(c, [R(-8, -246), R(8, -282), R(22, -244)]);
  // arms: hold the tablet, then rest
  const hold = 1 - ss(seg(t, 9.95, 10.4));
  const sh = R(32, -132), sh2 = R(-30, -132);
  const handF = hold > .01 ? [lerp(R(40, 0)[0] + 60, 640, hold), lerp(R(40, 0)[1] - 70, 1150 - b, hold)] : R(46, -10);
  seg2(c, sh, handF, 28);
  seg2(c, sh2, hold > .01 ? [lerp(R(-36, 0)[0], 612, hold), lerp(R(-36, 0)[1], 1160 - b, hold)] : R(-40, -8), 28);
}
// the red blanket: folded at the foot, then drawn up over the sleeping toddler
function blanketPath(c, t) {
  const g = eo(seg(t, 19.85, 20.7)), x0 = lerp(712, 430, g), y0 = lerp(1258, 1232, g);
  rrect(c, x0, y0, 800 - x0, 1338 - y0, 22);
  if (g > .2) rrect(c, x0 - 6, y0 - 6, 70, 34, 12);        // turned-down edge
}
// the tablet: in the toddler's hands, then dropped on the bed, then put away
function tabPos(t) {
  const b = bounce(t);
  const held = [612, 1140 - b], onBed = [742, 1262], away = [960, 1760];
  if (t < 9.95) return [...held, -.15];
  if (t < SCREEN_AWAY) { const u = eo(seg(t, 9.95, 10.4)); return [lerp(held[0], onBed[0], u), lerp(held[1], onBed[1], u) - Math.sin(Math.PI * u) * 40, lerp(-.15, -1.35, u)]; }
  const u = ei(seg(t, SCREEN_AWAY, SCREEN_AWAY + .55)); return [lerp(onBed[0], away[0], u), lerp(onBed[1], away[1], u), -1.35 + u * .6];
}
function ei(x) { return x * x * x; }
const screenOn = t => (t < SCREEN_AWAY + .05 ? 1 : 0) * (.85 + .15 * Math.sin(t * 13) * Math.sin(t * 5.3));

// ── the parent: enters through the door, sits, reads, says goodnight, leaves ──
const parentX = t => keyed([[9.6, 1260], [11.0, 880], [20.55, 880], [21.15, 600], [22.15, 600], [23.55, 1280]], t, x => x);
const walking = t => (t > 9.6 && t < 11.0) || (t > 20.55 && t < 21.15) || (t > 22.15 && t < 23.55);
const sitK = t => keyed([[11.0, 0], [11.6, 1], [20.05, 1], [20.55, 0]], t);
const leanK = t => keyed([[20.9, 0], [21.25, .55], [21.85, .55], [22.15, 0]], t) + .08 * sitK(t);
const bookK = t => ss(seg(t, 14.3, 14.6)) * (1 - ss(seg(t, 17.05, 17.35)));
function parentRig(t) {
  const x = parentX(t), sit = sitK(t), lean = leanK(t), dir = -1;
  const ph = t * 7.4, bob = walking(t) ? Math.abs(Math.sin(ph)) * 9 : 0;
  const hip = [x, lerp(1170, 1330, sit) - bob];
  const toW = (lx, ly) => { const xr = lx * Math.cos(lean) - ly * Math.sin(lean), yr = lx * Math.sin(lean) + ly * Math.cos(lean); return [hip[0] + dir * xr, hip[1] + yr]; };
  return { x, sit, lean, dir, ph, hip, toW };
}
function parentArm(t, rig) {
  // local angle (facing +x): rest on knees → hold the book → reach for the tablet → touch the toddler's head
  let a = keyed([[11.0, 1.35], [11.6, .75], [14.3, .75], [14.6, -.05], [17.1, -.05], [17.4, .75], [18.45, .75], [18.7, .05], [19.0, .05], [19.3, .75], [20.3, .75], [20.6, 1.4]], t);
  const S = rig.toW(44, -306);
  const reach = ss(seg(t, 21.05, 21.35)) * (1 - ss(seg(t, 21.85, 22.15)));
  if (reach > 0) {
    const hd = toddHead(t), phi = Math.atan2(hd[1] - 40 - S[1], hd[0] - S[0]);
    const loc = Math.atan2(Math.sin(phi), rig.dir * Math.cos(phi)) - rig.lean;
    a = lerp(a, loc, reach);
  }
  const L = 300, E = [S[0] + rig.dir * Math.cos(a + rig.lean) * L, S[1] + Math.sin(a + rig.lean) * L];
  return [S, E];
}
function parentPath(c, t) {
  if (t < 9.55 || t > 23.6) return;
  const rig = parentRig(t), { toW, hip, sit, dir, ph } = rig;
  // legs: walking swing standing; thigh forward + shin down when seated
  const sw = walking(t) ? Math.sin(ph) * .38 : 0;
  [sw, -sw].forEach(s => {
    const a1 = lerp(Math.PI / 2 - s, 0, sit), K = [hip[0] + dir * Math.cos(a1) * 175, hip[1] + Math.sin(a1) * 175];
    const a2 = lerp(Math.PI / 2 - s * .5, Math.PI / 2, sit), F = [K[0] + dir * Math.cos(a2) * Math.max(40, FLOOR - K[1]), K[1] + Math.sin(a2) * Math.max(40, FLOOR - K[1])];
    seg2(c, hip, K, 56); seg2(c, K, [F[0], Math.min(F[1], FLOOR + 6)], 48);
  });
  poly(c, [toW(-62, -330), toW(62, -330), toW(52, 0), toW(74, 170), toW(-74, 170), toW(-52, 0)]);   // tunic
  const n = toW(0, -350); circ(c, n[0], n[1], 18);
  const h = toW(6, -418); circ(c, h[0], h[1], 52); const bu = toW(-40, -452); circ(c, bu[0], bu[1], 26);
  seg2(c, toW(-40, -300), toW(-40 + Math.cos(Math.PI / 2 + .12) * 270, -300 + Math.sin(Math.PI / 2 + .12) * 270), 42);
  const [S, E] = parentArm(t, rig); seg2(c, S, E, 44); circ(c, E[0], E[1], 26);
}
function bookPath(c, t) {
  const k = bookK(t); if (k <= .01) return;
  const [, E] = parentArm(t, parentRig(t)), s = k;
  c.save(); c.translate(E[0] - 40, E[1] - 30); c.scale(s, s);
  poly(c, [[-70, -40], [-4, -30], [-4, 34], [-70, 26]]); poly(c, [[4, -30], [70, -40], [70, 26], [4, 34]]);
  c.restore();
}
// floating song notes (paper, lit from within)
function notes(c, t, s) {
  [15.3, 15.75, 16.2, 16.65].forEach((t0, i) => {
    const u = t - t0; if (u < 0 || u > 2.0) return;
    const [, E] = parentArm(t, parentRig(t));
    const x = E[0] - 60 - u * 120 + Math.sin(u * 4 + i) * 18, y = E[1] - 80 - u * 190, a = Math.sin(Math.PI * u / 2);
    emit(c, s, '#ffe6b8', 18, .85 * a, c => { circ(c, x, y, 13); c.rect(x + 9, y - 52, 6, 52); c.rect(x + 9, y - 52, 26, 8); });
  });
}

// ── routine cards on a string, dropped in on the spoken words ────────────────
const CARDS = [[240, 'tub'], [420, 'shirt'], [600, 'book'], [780, 'note']];
const stringY = x => 250 + 60 * Math.sin(Math.PI * clamp((x - 80) / 920));
function cardsPath(c, t) {
  CARDS.forEach(([x, icon], i) => {
    const u = seg(t, CARD_T[i] - .32, CARD_T[i]); if (u <= 0) return;
    const y = stringY(x) + 6 - (1 - back(u, 1.6)) * 420, sw = t > CARD_T[i] ? Math.exp(-(t - CARD_T[i]) * 2.2) * Math.sin((t - CARD_T[i]) * 9) * .12 : 0;
    c.save(); c.translate(x, y); c.rotate(sw);
    poly(c, [[-62, 0], [62, 0], [62, 150], [0, 118], [-62, 150]]);
    // the icon is cut out of the card
    c.translate(0, 62);
    if (icon === 'tub') { c.moveTo(-36, -6); c.lineTo(36, -6); c.quadraticCurveTo(34, 30, 0, 30); c.quadraticCurveTo(-34, 30, -36, -6); c.closePath(); circ(c, -14, -22, 8); circ(c, 4, -30, 6); circ(c, 18, -20, 7); }
    if (icon === 'shirt') poly(c, [[-14, -32], [14, -32], [38, -18], [28, 0], [18, -6], [18, 32], [-18, 32], [-18, -6], [-28, 0], [-38, -18]]);
    if (icon === 'book') { poly(c, [[-38, -24], [-3, -18], [-3, 26], [-38, 20]]); poly(c, [[3, -18], [38, -24], [38, 20], [3, 26]]); }
    if (icon === 'note') { circ(c, -8, 20, 13); c.rect(1, -32, 7, 50); c.rect(1, -32, 28, 9); }
    c.restore();
  });
}

// ── camera ────────────────────────────────────────────────────────────────────
const camInt = track([
  [4.2, [1100, 80, 20]], [9.8, [880, 120, 40]], [12.6, [980, -20, 0]], [13.0, [960, -110, -150]], [16.4, [930, 60, -150]],
  [17.6, [900, 40, 30]], [20.4, [880, -40, 40]], [23.8, [940, 80, 20]], [30.8, [760, -60, 30]],
]);
const WIN = { c: 2, r: 2 };
const winX = c => 270 + c * 150, winY = r => 620 + r * 160;
const tgX = (winX(WIN.c) + 45 - W / 2) * (D0 + 220) / D0, tgY = (winY(WIN.r) + 55 - H / 2) * (D0 + 220) / D0;
const camExtA = track([[0, [1180, 0, -40]], [1.5, [1100, tgX * .2, tgY * .15]], [5.0, [580, tgX, tgY]]]);
const camExtB = track([[30.4, [600, tgX, tgY]], [32.0, [900, tgX * .45, tgY * .4]], [37, [1240, 0, 30]], [40, [1290, 0, 40]]]);

// ── EXTERIOR: the building, busy at first, falling asleep at the end ─────────
const NIGHT = { sky: '#1a2a55', far: '#6a86c2', back: '#2a3b66', fac: '#3f5a92', tree: '#16224a', front: '#0b1128' };
const winOrder = (() => { const o = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) if (!(c === WIN.c && r === WIN.r)) o.push([c, r]); const rr = mulberry(9); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; })();
const OFF_T0 = 31.1, OFF_DT = 0.21;
function winLit(c, r, t) {      // [intensity, isScreen]
  if (c === WIN.c && r === WIN.r) return t < 20 ? [1, true] : [.28, false];          // the toddler's room: screen glow → night-light
  const i = winOrder.findIndex(w => w[0] === c && w[1] === r);
  const base = .45 + .55 * hash(i * 3.1);
  return [base * (1 - ss(seg(t, OFF_T0 + i * OFF_DT, OFF_T0 + i * OFF_DT + .18))) * flick(t + i), false];
}
const STARS = Array.from({ length: 34 }, (_, i) => [-300 + hash(i * 1.7) * 1700, -200 + hash(i * 2.3 + 4) * 900, 2.5 + hash(i * 5.1) * 3]);
function exterior(t, cam) {
  const fadeIn = ss(seg(t, 0, .9)), stars = ss(seg(t, 31.5, 36));
  return {
    cam, focus: 220, dof: .016,
    light: { x: 540, y: 380, r: 1500, I: .7, col: '#9fb6ea' },
    layers: [
      { dz: 520, col: NIGHT.sky, trans: .9, noShadow: true, path: c => c.rect(-900, -900, 2900, 4000),
        glow: (c, t, s) => {
          emit(c, s, '#fff3d6', 60, .9, c => circ(c, 800, 300, 62)); emit(c, s, '#ffe9bd', 140, .22, c => circ(c, 800, 300, 120));
          if (stars > 0) STARS.forEach(([x, y, r], i) => emit(c, s, '#fff6dd', 10, stars * (.5 + .5 * Math.sin(t * 2 + i)), c => circ(c, x, y, r)));
        } },
      { dz: 380, col: NIGHT.far, trans: .7, path: c => {
          c.moveTo(-900, 1180); let x = -900; const rr = mulberry(4);
          while (x < 2000) { const w = 60 + rr() * 110, h = 900 + rr() * 260; c.lineTo(x, h); c.lineTo(x + w, h); x += w; }
          c.lineTo(2000, 3200); c.lineTo(-900, 3200); c.closePath(); } },
      { dz: 240, col: NIGHT.back, trans: .3, path: c => c.rect(190, 520, 700, 1150),
        glow: (c, t, s) => {
          for (let r = 0; r < 6; r++) for (let q = 0; q < 4; q++) {
            const [L, scr] = winLit(q, r, t); if (L <= .01) continue;
            emit(c, s, scr ? '#9ec8ff' : '#ff9f3a', 22, (scr ? .7 * screenOn(t + 9) : .5) * L, c => c.rect(winX(q) - 4, winY(r) - 4, 98, 118));
          }
          // a small figure bouncing in the toddler's window at the start
          if (t < 6) {
            const x0 = winX(WIN.c), y0 = winY(WIN.r) + 110, b = Math.abs(Math.sin(t * 6.2)) * 10;
            c.save(); c.fillStyle = 'rgba(20,24,40,.92)'; c.beginPath(); rrect(c, x0 + 36, y0 - 36 - b, 18, 34, 7); circ(c, x0 + 45, y0 - 46 - b, 9); c.fill(); c.restore();
          }
        } },
      { dz: 220, col: NIGHT.fac, trans: .25, path: c => {
          c.rect(200, 560, 680, 1100); poly(c, [[170, 560], [910, 560], [880, 520], [200, 520]]);
          c.rect(640, 430, 70, 90); c.rect(300, 470, 160, 50);                 // chimney, water tank
          for (let r = 0; r < 6; r++) for (let q = 0; q < 4; q++) c.rect(winX(q), winY(r), 90, 110);
          c.rect(470, 1560, 140, 100);
        } },
      { dz: 90, col: NIGHT.tree, trans: .05, rule: 'nonzero', path: c => {
          poly(c, [[60, 1600], [150, 1180], [240, 1600]]); poly(c, [[40, 1440], [150, 1080], [260, 1440]]); c.rect(135, 1590, 30, 150);
          poly(c, [[860, 1620], [960, 1220], [1060, 1620]]); poly(c, [[850, 1470], [960, 1130], [1070, 1470]]); c.rect(945, 1610, 30, 150);
          c.rect(-300, 1640, 1700, 14); for (let x = -300; x < 1400; x += 60) c.rect(x, 1615, 10, 100);
        } },
      { dz: 15, col: NIGHT.front, trans: 0, rule: 'nonzero', path: c => {
          c.moveTo(-900, 1720); for (let x = -900; x <= 2000; x += 90) c.quadraticCurveTo(x + 45, 1680 + 30 * hash(x + 5), x + 90, 1720);
          c.lineTo(2000, 3400); c.lineTo(-900, 3400); c.closePath();
        } },
    ],
  };
}

// ── INTERIOR: the toddler's bedroom ───────────────────────────────────────────
const doorGap = t => keyed([[0, 170], [DOOR_CLOSE, 170], [DOOR_CLOSE + .8, 10]], t, eio);
function interior(t, cam) {
  const wk = warmK(t), nk = nightK(t);
  const busy = (1 - wk) * (1 - nk), lampI = wk * (1 - .75 * nk) * flick(t), moonY = lerp(760, 500, ss(seg(t, 5, 31)));
  const light = nk < .5
    ? { x: lerp(540, 205, wk), y: lerp(60, 1165, wk), r: lerp(1700, 1300, wk), I: 1.0, col: busy > .5 ? '#e8f2ff' : '#ffc98a' }
    : { x: 660, y: moonY, r: 1400, I: .55, col: '#a8bcf0' };
  const stars = ss(seg(t, 18, 21));
  return {
    cam, focus: t < 24 ? 200 : lerp(200, 190, seg(t, 24, 26)), dof: .02, light,
    layers: [
      { dz: 520, col: '#141d3d', trans: .6, noShadow: true, path: c => c.rect(-900, -900, 2900, 4000),
        glow: (c, t, s) => {
          emit(c, s, '#fff1d0', 40, .85, c => circ(c, 700, moonY, 36));
          if (stars > 0) STARS.slice(0, 14).forEach(([x, y, r], i) => emit(c, s, '#fff6dd', 8, stars * (.5 + .5 * Math.sin(t * 2 + i)), c => circ(c, 500 + (x % 340), 400 + (y % 300), r * .8)));
        } },
      { dz: 470, col: '#f6d9a6', trans: 1, noShadow: true, path: c => c.rect(800, 780, 300, 760),       // the hallway behind the door
        glow: (c, t, s) => emit(c, s, '#ffd59a', 40, .5, c => c.rect(850, 840, 190, 665)) },
      { dz: 420, col: ladder('wall', t), trans: .95, path: c => {
          c.rect(-900, -900, 2900, 4000);
          c.rect(520, 380, 130, 150); c.rect(670, 380, 130, 150); c.rect(520, 550, 130, 150); c.rect(670, 550, 130, 150);
          c.rect(850, 840, 190, 665);                                                   // doorway
        } },
      { dz: 412, col: ladder('mid', t), trans: .4, path: c => {                          // sliding door leaf
          const x = 850 + doorGap(t); c.rect(x, 836, 192, 672); circ(c, x + 26, 1180, 9);
        } },
      { dz: 330, col: ladder('mid', t), trans: .3, rule: 'nonzero', path: c => {          // the string the cards hang on
          for (let x = 80; x < 1000; x += 20) { const y0 = stringY(x), y1 = stringY(x + 20); poly(c, [[x, y0 - 2], [x + 20, y1 - 2], [x + 20, y1 + 2], [x, y0 + 2]]); }
        } },
      { dz: 300, col: ladder('mid', t), trans: .45, path: c => {
          c.rect(110, 1290, 150, 20); c.rect(125, 1310, 16, 195); c.rect(229, 1310, 16, 195); c.rect(125, 1400, 120, 14);   // bedside table
          rrect(c, 178, 1190, 14, 100, 6); poly(c, [[150, 1290], [220, 1290], [212, 1276], [158, 1276]]);
          poly(c, [[128, 1195], [242, 1195], [214, 1120], [156, 1120]]);                                            // lamp shade
        },
        glow: (c, t, s) => {
          emit(c, s, '#ffcf8a', 70, .8 * lampI + .18 * nk, c => poly(c, [[132, 1192], [238, 1192], [212, 1124], [158, 1124]]));
          // the door's light falls across the floor, narrowing as it closes
          const g = doorGap(t) / 170; emit(c, s, '#ffd59a', 30, .35 * g + .08, c => poly(c, [[850, 1505], [850 + doorGap(t) * .9, 1505], [700 + doorGap(t) * .4, 1560], [600, 1560]]));
        } },
      { dz: 260, col: '#efe0c2', trans: .5, rule: 'evenodd', path: cardsPath, on: t => t > CARD_T[0] - .35 },
      { dz: 210, col: ladder('bed', t), trans: .2, rule: 'nonzero', path: c => {
          rrect(c, 290, 1060, 60, 280, 16); rrect(c, 760, 1210, 42, 130, 12);         // head- and footboard
          rrect(c, 290, 1290, 512, 66, 18); c.rect(305, 1350, 22, 155); c.rect(770, 1350, 22, 155);
        } },
      { dz: 204, col: hexMix(ladder('wall', t), '#ffffff', .2), trans: .4, rule: 'nonzero', path: c => c.ellipse(405, 1270, 62, 26, 0, 0, Math.PI * 2) },
      { dz: 190, col: ladder('fig', t), trans: .06, rule: 'nonzero', path: toddPath },
      { dz: 186, col: '#202634', trans: 0, rule: 'nonzero', on: t => t < SCREEN_AWAY + .6, path: (c, t) => { const [x, y, a] = tabPos(t); c.save(); c.translate(x, y); c.rotate(a); rrect(c, -40, -30, 80, 60, 8); c.restore(); },
        glow: (c, t, s) => { const on = screenOn(t); if (on <= 0) return; const [x, y, a] = tabPos(t);
          c.save(); c.translate(x, y); c.rotate(a); emit(c, s, '#9ec8ff', 46, .9 * on, c => c.rect(-33, -23, 66, 46)); c.restore();
          emit(c, s, '#7fb0ff', 160, .18 * on, c => circ(c, x, y, 90)); } },
      { dz: 180, col: hexMix(RED, '#6a2030', nightK(t) * .6), trans: .25, rule: 'nonzero', path: blanketPath },
      { dz: 150, col: ladder('mid', t), trans: .2, rule: 'nonzero', path: c => { c.rect(830, 1330, 110, 22); c.rect(840, 1350, 16, 155); c.rect(914, 1350, 16, 155); } },   // stool
      { dz: 140, col: ladder('fig', t), trans: .06, rule: 'nonzero', path: parentPath, on: t => t > 9.55 && t < 23.6 },
      { dz: 128, col: '#efe0c2', trans: .3, rule: 'nonzero', path: bookPath, on: t => bookK(t) > .01, glow: (c, t, s) => notes(c, t, s) },
      { dz: 20, col: ladder('front', t), trans: 0, rule: 'nonzero', path: c => {
          c.rect(-900, 1560, 2900, 2100);
          // toys on the floor: a little rocket and a ring stack, and a curtain edge
          poly(c, [[60, 1560], [80, 1460], [100, 1420], [120, 1460], [140, 1560]]); poly(c, [[50, 1560], [80, 1510], [80, 1560]]); poly(c, [[150, 1560], [120, 1510], [120, 1560]]);
          c.ellipse(990, 1548, 60, 14, 0, 0, 7); c.ellipse(990, 1528, 48, 12, 0, 0, 7); c.ellipse(990, 1510, 36, 10, 0, 0, 7); c.rect(986, 1470, 8, 40);
          c.moveTo(-900, -900); c.lineTo(20, -900); c.quadraticCurveTo(60, 500, 0, 1600); c.lineTo(-900, 1600); c.closePath();
        } },
    ],
  };
}

// ── subtitles and the closing paper strip ─────────────────────────────────────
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
const STRIP = { t: 32.0, x: 90, y: 1320, w: 900, h: 150, l1: 'Şol bir ädimler. Şol bir tertip.', l2: 'Süýji düýşler!' };
function strip(c, t) {
  if (t < STRIP.t - .1) return;
  const g = eo(seg(t, STRIP.t, STRIP.t + .9)), w = STRIP.w * g;
  c.save();
  c.beginPath(); c.rect(STRIP.x - 20, STRIP.y - 40, w + 40, STRIP.h + 80); c.clip();
  c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 22; c.shadowOffsetY = 10;
  c.beginPath(); c.moveTo(STRIP.x, STRIP.y);
  for (let x = STRIP.x; x <= STRIP.x + STRIP.w; x += 18) c.lineTo(x, STRIP.y + (hash(x * .37 + 2) - .5) * 7);
  c.lineTo(STRIP.x + STRIP.w, STRIP.y + STRIP.h);
  for (let x = STRIP.x + STRIP.w; x >= STRIP.x; x -= 18) c.lineTo(x, STRIP.y + STRIP.h + (hash(x * .51 + 9) - .5) * 7);
  c.closePath(); c.fillStyle = '#f1e2c4'; c.fill(); c.shadowColor = 'transparent';
  c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .1; c.fillStyle = grainPat; c.fillRect(STRIP.x, STRIP.y - 10, STRIP.w, STRIP.h + 20);
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.fillStyle = 'rgba(255,236,200,.6)'; c.fillRect(STRIP.x, STRIP.y - 2, STRIP.w, 3);
  c.fillStyle = '#3a2216'; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.font = 'italic 600 60px Corm, serif'; { const mw = STRIP.w - 88, w1 = c.measureText(STRIP.l1).width; if (w1 > mw) c.font = `italic 600 ${Math.floor(60 * mw / w1)}px Corm, serif`; } c.fillText(STRIP.l1, STRIP.x + 44, STRIP.y + 50);
  c.font = 'italic 600 60px Corm, serif'; c.fillText(STRIP.l2, STRIP.x + 44, STRIP.y + 108);
  c.restore();
  // red seal with a crescent moon cut out
  const sp = seg(t, 34.4, 34.6); if (sp > 0) {
    const s = lerp(1.6, 1, eo(sp)), x = STRIP.x + STRIP.w - 90, y = STRIP.y + STRIP.h - 24;
    c.save(); c.translate(x, y); c.rotate(-.12); c.scale(s, s); c.globalAlpha = clamp(sp * 2);
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
    c.beginPath(); rrect(c, -46, -46, 92, 92, 10); c.fillStyle = RED; c.fill(); c.shadowColor = 'transparent';
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(0, 0, 28, 0, Math.PI * 2); c.fill();
    c.globalCompositeOperation = 'source-over'; c.fillStyle = RED; c.beginPath(); c.arc(12, -9, 25, 0, Math.PI * 2); c.fill();
    c.restore();
  }
}

// ── frame ─────────────────────────────────────────────────────────────────────
function render(t) {
  main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'source-over'; main.filter = 'none';
  const drift = [Math.sin(t * .7) * .6, Math.cos(t * .53) * .6];
  const ci = camInt(clamp(t, 4.2, 30.8)), ce = t < 15 ? camExtA(clamp(t, 0, 5.0)) : camExtB(clamp(t, 30.4, 40));
  const camI = { D: ci[0], x: ci[1] + drift[0], y: ci[2] + drift[1] }, camE = { D: ce[0], x: ce[1] + drift[0], y: ce[2] + drift[1] };
  const A0 = 4.2, A1 = 5.0, B0 = 30.4, B1 = 31.4;
  if (t < A0) drawScene(sc, exterior(t, camE), t), main.drawImage(scC, 0, 0);
  else if (t < A1) { drawScene(sc, exterior(t, camE), t); drawScene(sb, interior(t, camI), t); main.drawImage(scC, 0, 0); main.globalAlpha = ss(seg(t, A0, A1)); main.drawImage(sbC, 0, 0); main.globalAlpha = 1; }
  else if (t < B0) drawScene(sc, interior(t, camI), t), main.drawImage(scC, 0, 0);
  else if (t < B1) { drawScene(sc, interior(t, camI), t); drawScene(sb, exterior(t, camE), t); main.drawImage(scC, 0, 0); main.globalAlpha = ss(seg(t, B0, B1)); main.drawImage(sbC, 0, 0); main.globalAlpha = 1; }
  else drawScene(sc, exterior(t, camE), t), main.drawImage(scC, 0, 0);
  const dark = 1 - ss(seg(t, 0, .9)); if (dark > 0) { main.fillStyle = `rgba(0,0,0,${dark})`; main.fillRect(0, 0, W, H); }
  const v = main.createRadialGradient(W / 2, H * .45, H * .25, W / 2, H * .5, H * .78);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); main.fillStyle = v; main.fillRect(0, 0, W, H);
  strip(main, t);
  subtitles(main, t);
  const end = .35 * ss(seg(t, 39.0, 40)); if (end > 0) { main.fillStyle = `rgba(0,0,0,${end})`; main.fillRect(0, 0, W, H); }
}

// ── sound events for the mixer ────────────────────────────────────────────────
const EV = [
  { t: 0.0, type: 'bed_ext', d: 5.0 }, { t: 0.2, type: 'tv', d: 4.8 }, { t: 4.2, type: 'whoosh' },
  { t: 4.6, type: 'tablet', d: 5.3 },
  ...Array.from({ length: 16 }, (_, i) => ({ t: 5.2 + i * Math.PI / 6.2, type: 'creak' })).filter(e => e.t < 10.4),
  { t: 9.6, type: 'steps', d: 1.4, n: 4 }, { t: 10.3, type: 'drop' }, { t: 11.55, type: 'sit' },
  ...CARD_T.map((t, i) => ({ t, type: 'card', i })),
  { t: 14.5, type: 'page' },
  { t: DIM, type: 'dim' }, { t: SCREEN_AWAY, type: 'away' }, { t: 19.35, type: 'cloth' }, { t: 19.9, type: 'blanket' },
  { t: 20.5, type: 'stand' }, { t: 20.6, type: 'steps', d: .6, n: 2 }, { t: GOODNIGHT, type: 'kiss' },
  { t: 22.15, type: 'steps', d: 1.4, n: 4 }, { t: DOOR_CLOSE, type: 'door' }, { t: 23.9, type: 'night_in', d: 7.0 },
  { t: 30.4, type: 'whoosh' }, { t: 31.0, type: 'bed_ext', d: 9.0 },
  ...winOrder.map((w, i) => ({ t: OFF_T0 + i * OFF_DT, type: 'winoff', i })),
  { t: 32.0, type: 'strip' }, { t: 34.5, type: 'seal' },
];

window.DUR = DUR;
window.EV = EV;
window.render = render;
window.TEXTS = t => (t >= STRIP.t + .9 ? [{ id: 'strip', text: STRIP.l1 + ' ' + STRIP.l2, x0: STRIP.x, y0: STRIP.y, x1: STRIP.x + STRIP.w, y1: STRIP.y + STRIP.h }] : []);
document.fonts.load('500 54px Corm').then(() => document.fonts.load('italic 600 60px Corm')).then(() => { render(0); window.READY = true; });
