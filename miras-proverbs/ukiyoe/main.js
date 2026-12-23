// Işlän dişlär — a 10 s ukiyo-e reel (1080×1920): one key block, two impressions (spring work → autumn harvest).
// Engine: print.js (Lemo-Opuscar ukiyo-e print core, adapted to a vertical sheet).
import { clamp, lerp, seg, ss, eo, vnoise, hash, TAU } from '/core/lib.js';
import { W, H, FR, PAL, TX, mk, buildTextures, inkify, smooth, carve, wob, line, fillPath, bokashi, kasumi, stampLayer, stampFn, drawSeal, rgba } from './print.js';

const cv = document.getElementById('c'), ctx = cv.getContext('2d');
window.DUR = 10;
const BEAT = .5568, beat = k => .39 + k * BEAT;                 // "Sorama" from 0:21
const step = (t, fps) => Math.floor(t * fps) / fps;
const T_AUT = 4.6, T_AUT1 = 5.7;                                  // the autumn reprint

const TREE = { x: 360, base: 1400, cy: 1010, r: 250 };
const MAN = { x: 735, y: 1452, s: 1.35 };
const GROUND_Y = 1180;
const CLUSTERS = [[0, -40, 150, 105], [-150, 30, 120, 90], [150, 25, 125, 92], [-70, -150, 115, 85], [90, -140, 120, 88],
  [-200, -70, 90, 70], [210, -80, 92, 70], [10, 95, 130, 70]].map(([dx, dy, rx, ry], i) => ({ x: TREE.x + dx, y: TREE.cy + dy, rx, ry, seed: 70 + i }));
const FRUIT = Array.from({ length: 17 }, (_, i) => { const c = CLUSTERS[i % CLUSTERS.length], a = hash(i * 3.1) * TAU, r = .55 * Math.sqrt(hash(i * 7.7));
  return { x: c.x + Math.cos(a) * c.rx * r, y: c.y + Math.sin(a) * c.ry * r + 14, r: 15 + 4 * hash(i * 1.3) }; });

const blobPts = (c, n = 14) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = 1 + .16 * (vnoise(c.seed + i * .7) - .5) * 2 + .1 * Math.sin(a * 5 + c.seed);
  return [c.x + Math.cos(a) * c.rx * k, c.y + Math.sin(a) * c.ry * k]; });
const mtn = (y0, amp, seed, x0 = 40, x1 = 1040) => { const p = []; for (let x = x0; x <= x1; x += 24) p.push([x, y0 - amp * (Math.abs(Math.sin(x * .0042 + seed)) * .7 + vnoise(x * .011 + seed) * .45)]); return p; };
const M_FAR = mtn(905, 210, 2), M_NEAR = mtn(985, 120, 5);
const DITCH = [[40, 1555], [1040, 1470], [1040, 1505], [40, 1600]];
const TRUNK = [[[TREE.x - 22, TREE.base], [TREE.x - 30, 1290], [TREE.x - 8, 1190], [TREE.x - 34, 1090]], [[TREE.x + 24, TREE.base], [TREE.x + 18, 1300], [TREE.x + 36, 1200], [TREE.x + 22, 1100]]];
const BRANCHES = [[[TREE.x - 10, 1150], [TREE.x - 90, 1060], [TREE.x - 170, 1010]], [[TREE.x + 20, 1170], [TREE.x + 110, 1080], [TREE.x + 180, 1020]], [[TREE.x, 1120], [TREE.x + 10, 1000], [TREE.x - 20, 900]]];

let K, SPR, AUT;                                                 // key block; spring blocks; autumn impression (full)
const clipFrame = x => { x.beginPath(); x.rect(FR.x0, FR.y0, FR.x1 - FR.x0, FR.y1 - FR.y0); x.clip(); };
function furrows(x, col, w) { x.save(); clipFrame(x); x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round';
  for (let i = 0; i < 11; i++) { const y = GROUND_Y + 40 + i * 62; x.beginPath(); x.moveTo(FR.x0, y + 60); x.lineTo(FR.x1, y - 40); x.stroke(); } x.restore(); }
function trunkShape(x, fill) {
  x.beginPath(); smooth(x, [...TRUNK[0], ...TRUNK[1].slice().reverse()], true); x.fillStyle = fill; x.fill();
  for (const b of BRANCHES) carve(x, b, 26, { taper: [0, .6], seed: 3, col: fill });
}
function foliage(x, cols) { CLUSTERS.forEach((c, i) => fillPath(x, blobPts(c), cols[i % cols.length])); }

function build() {
  buildTextures();
  // —— key block (sumi): mountains in grey, tree, foliage, furrows, ditch, border ——
  K = mk(); { const x = K.getContext('2d'); x.save(); clipFrame(x);
    line(x, wob(M_FAR, 2, 1), 2.2, PAL.greyD); line(x, wob(M_NEAR, 2, 2), 2.4, PAL.sumiL);
    x.fillStyle = PAL.sumi; for (const t of TRUNK) carve(x, t, 5, { seed: 4 }); for (const b of BRANCHES) carve(x, b, 3.4, { seed: 5 });
    for (const c of CLUSTERS) { x.lineWidth = 2.6; x.strokeStyle = PAL.sumi; x.beginPath(); smooth(x, wob(blobPts(c), 1.5, c.seed), true); x.stroke(); }
    x.save(); x.globalCompositeOperation = 'destination-out';     // keep only the canopy's outer silhouette
    for (const c of CLUSTERS) { x.beginPath(); smooth(x, blobPts({ ...c, rx: c.rx - 3, ry: c.ry - 3 }), true); x.fill(); }
    x.restore();
    furrows(x, rgba(PAL.sumiL, .55), 2);
    x.strokeStyle = PAL.prusD; x.lineWidth = 2.6; x.beginPath(); x.moveTo(DITCH[0][0], DITCH[0][1]); x.lineTo(DITCH[1][0], DITCH[1][1]); x.moveTo(DITCH[3][0], DITCH[3][1]); x.lineTo(DITCH[2][0], DITCH[2][1]); x.stroke();
    x.beginPath(); x.moveTo(FR.x0, GROUND_Y); x.bezierCurveTo(400, GROUND_Y - 14, 700, GROUND_Y + 12, FR.x1, GROUND_Y - 6); x.lineWidth = 2.4; x.strokeStyle = PAL.sumiL; x.stroke();
    x.restore();
    x.strokeStyle = PAL.sumi; x.lineWidth = 6; x.strokeRect(FR.x0, FR.y0, FR.x1 - FR.x0, FR.y1 - FR.y0); x.lineWidth = 1.6; x.strokeRect(FR.x0 + 12, FR.y0 + 12, FR.x1 - FR.x0 - 24, FR.y1 - FR.y0 - 24);
    inkify(K, { speck: .3 }); }
  // —— spring colour blocks ——
  const blk = (fn, tex) => { const c = mk(), x = c.getContext('2d'); x.save(); clipFrame(x); fn(x); x.restore(); return inkify(c, tex); };
  const blue = blk(x => {                                        // Prussian sky, far range, ditch
    bokashi(x, FR.x0, FR.y0, FR.x1, 700, PAL.prus, .95, 0, { rough: 26, seed: 3 });
    x.beginPath(); smooth(x, [[FR.x0, 1000], ...M_FAR, [FR.x1, 1000]], true); x.fillStyle = PAL.skyL; x.fill();
    bokashi(x, FR.x0, 760, FR.x1, 960, PAL.prusL, .55, 0, { rough: 18, seed: 8 });
    x.beginPath(); x.moveTo(...DITCH[0]); DITCH.slice(1).forEach(p => x.lineTo(...p)); x.closePath(); x.fillStyle = PAL.sky; x.fill();
  }, { speck: .3, grain: .16, baren: .5 });
  const green = blk(x => {                                       // near range, field, foliage
    x.beginPath(); smooth(x, [[FR.x0, 1100], ...M_NEAR, [FR.x1, 1100]], true); x.fillStyle = PAL.greenL; x.fill();
    x.fillStyle = mixc(PAL.greenL, PAL.straw, .45); x.fillRect(FR.x0, GROUND_Y, FR.x1 - FR.x0, FR.y1 - GROUND_Y);
    foliage(x, [PAL.green, PAL.greenD, PAL.green]);
    x.fillStyle = PAL.greenD; for (let i = 0; i < 90; i++) { const y = GROUND_Y + 60 + (i % 11) * 62, xx = FR.x0 + 30 + hash(i * 2.3) * 950, yy = y + 60 - (xx - FR.x0) * .1 - 6; x.beginPath(); x.ellipse(xx, yy, 7, 4, -.3, 0, TAU); x.fill(); }
  }, { speck: .35, grain: .1, baren: .4 });
  const warm = blk(x => {                                        // trunk, blossoms (pale), mist bands are paper
    trunkShape(x, PAL.woodL);
    x.fillStyle = PAL.beniP; for (let i = 0; i < 26; i++) { const c = CLUSTERS[i % 8], a = hash(i * 5.1) * TAU, r = .7 * Math.sqrt(hash(i * 9.3)); x.beginPath(); x.arc(c.x + Math.cos(a) * c.rx * r, c.y + Math.sin(a) * c.ry * r, 6, 0, TAU); x.fill(); }
  }, { speck: .3, grain: .12, baren: .3 });
  SPR = { blue, green, warm };
  // —— autumn impression: the same key, reprinted with new colour blocks (warm sky, olive leaves, straw, red fruit) ——
  AUT = mk(); { const x = AUT.getContext('2d'); x.drawImage(TX.paper, 0, 0); x.save(); clipFrame(x);
    const a1 = blk(y => { bokashi(y, FR.x0, FR.y0, FR.x1, 760, PAL.ochre, .9, 0, { rough: 26, seed: 4, col2: PAL.beniP });
      y.beginPath(); smooth(y, [[FR.x0, 1000], ...M_FAR, [FR.x1, 1000]], true); y.fillStyle = PAL.greyL; y.fill();
      y.beginPath(); y.moveTo(...DITCH[0]); DITCH.slice(1).forEach(p => y.lineTo(...p)); y.closePath(); y.fillStyle = PAL.prusL; y.fill(); }, { speck: .3, grain: .16, baren: .5 });
    const a2 = blk(y => { y.beginPath(); smooth(y, [[FR.x0, 1100], ...M_NEAR, [FR.x1, 1100]], true); y.fillStyle = PAL.ochreL; y.fill();
      y.fillStyle = PAL.straw; y.fillRect(FR.x0, GROUND_Y, FR.x1 - FR.x0, FR.y1 - GROUND_Y);
      foliage(y, ['#9c9a48', '#6f7a3c', '#b09a4a']); }, { speck: .35, grain: .1, baren: .4 });
    const a3 = blk(y => trunkShape(y, PAL.wood), { speck: .3, grain: .12, baren: .3 });
    const red = blk(y => { for (const f of FRUIT) pomegranate(y, f.x, f.y, f.r); }, { speck: .25 });
    x.drawImage(a1, 2, -1); kasumi(x, 560, 985, 960, 44, PAL.paper, .95); x.drawImage(a2, -1.5, 2); x.drawImage(a3, 1, 1.5); x.drawImage(red, -1, -1.5);
    x.restore();
    kasumi(x, 520, 650, 760, 40, PAL.paper, .8);
  }
}
function mixc(a, b, t) { const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); }
function pomegranate(x, px, py, r) {
  x.fillStyle = PAL.beni; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill();
  x.beginPath(); x.moveTo(px - r * .35, py - r * .85); x.lineTo(px - r * .2, py - r * 1.35); x.lineTo(px, py - r * 1.0); x.lineTo(px + r * .2, py - r * 1.35); x.lineTo(px + r * .35, py - r * .85); x.closePath(); x.fill();
  x.strokeStyle = PAL.sumi; x.lineWidth = 2.2; x.beginPath(); x.arc(px, py, r, 0, TAU); x.stroke();
  x.fillStyle = rgba(PAL.beniP, .8); x.beginPath(); x.ellipse(px - r * .35, py - r * .3, r * .22, r * .14, -.6, 0, TAU); x.fill();
}

// —— the gardener: telpek, long striped robe, a hoe; flat colours, carved key line; steps at 8 fps ——
function shape(x, pts, fill, lw = 2.4, closed = true) { x.beginPath(); smooth(x, pts, closed); if (fill) { x.fillStyle = fill; x.fill(); } x.lineWidth = lw; x.strokeStyle = PAL.sumi; x.stroke(); }
function gardener(x, t, autumn) {
  const tq = step(t, 8);
  x.save(); x.translate(MAN.x, MAN.y); x.scale(-MAN.s, MAN.s);   // faces left, toward the tree
  let hoeA = 0, bend = 0;
  if (!autumn) {                                                   // a strike lands on each beat from 2.06 to 4.29 s
    const k = (tq - beat(3) + BEAT) / BEAT, u = k - Math.floor(k), active = tq > beat(2.2) && tq < beat(7.6);
    const strike = u < .25 ? ss(u / .25) : 1 - ss((u - .25) / .75);
    hoeA = active ? lerp(-1.9, .55, strike) : -.2; bend = active ? .18 * strike : 0;
  }
  // legs and boots
  shape(x, [[-14, -78], [-12, -6], [-2, -4], [-2, -78]], PAL.sumiL); shape(x, [[4, -78], [6, -6], [16, -4], [14, -78]], PAL.sumiL);
  shape(x, [[-16, -8], [2, -10], [6, 0], [-18, 0]], PAL.sumi); shape(x, [[2, -8], [20, -10], [24, 0], [0, 0]], PAL.sumi);
  x.save(); x.translate(0, -78); x.rotate(bend);
  // robe (don): long, brown with thin ochre stripes, sash
  const robe = [[-20, -96], [18, -98], [26, -40], [30, 18], [-26, 18], [-24, -40]];
  shape(x, robe, PAL.woodD);
  x.save(); x.beginPath(); smooth(x, robe, true); x.clip(); x.strokeStyle = rgba(PAL.ochre, .9); x.lineWidth = 2.4;
  for (let i = -30; i < 34; i += 8) { x.beginPath(); x.moveTo(i, -100); x.lineTo(i + 4, 20); x.stroke(); } x.restore();
  shape(x, [[-24, -46], [24, -48], [25, -38], [-25, -36]], PAL.ochre, 1.8);
  // head, beard, telpek (shaggy sheepskin hat)
  shape(x, [[-11, -118], [10, -118], [12, -100], [0, -94], [-11, -100]], PAL.skin, 2);
  shape(x, [[-10, -104], [-2, -96], [6, -102], [8, -96], [0, -90], [-10, -96]], PAL.greyL, 1.6);
  const hat = [[-20, -116], [-22, -136], [-14, -156], [0, -160], [14, -156], [22, -136], [20, -116]];
  shape(x, hat, PAL.sumi, 2.6);
  x.strokeStyle = rgba(PAL.greyL, .7); x.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const cx = -14 + (i % 3) * 13 + (i > 2 ? 3 : 0), cy = -150 + Math.floor(i / 3) * 12; x.beginPath(); x.arc(cx, cy, 4, .4, 4.6); x.stroke(); }
  // arms + tool
  if (!autumn) {
    x.save(); x.translate(-6, -84); x.rotate(hoeA);
    shape(x, [[-2, -4], [92, -4], [92, 2], [-2, 2]], PAL.woodL, 1.8);                          // handle
    shape(x, [[88, -6], [100, -8], [118, 24], [96, 30]], PAL.greyD, 2);                        // blade
    x.restore();
    const hand = [ -6 + Math.cos(hoeA) * 40, -84 + Math.sin(hoeA) * 40 ], hand2 = [ -6 + Math.cos(hoeA) * 70, -84 + Math.sin(hoeA) * 70 ];
    shape(x, [[-4, -90], hand, [hand[0] + 6, hand[1] + 6], [4, -80]], PAL.woodD, 2);
    shape(x, [[6, -92], hand2, [hand2[0] + 5, hand2[1] + 6], [12, -82]], PAL.woodD, 2);
  } else {                                                          // the harvest: a fruit raised in one hand
    shape(x, [[6, -92], [34, -128], [40, -124], [12, -82]], PAL.woodD, 2);
    pomegranate(x, 40, -140, 13);
    shape(x, [[-14, -90], [-22, -54], [-14, -52], [-6, -84]], PAL.woodD, 2);
  }
  x.restore(); x.restore();
  if (autumn) {                                                     // a basket of fruit at his feet
    const bx = MAN.x - 92, by = MAN.y;
    shape(x, [[bx - 46, by - 46], [bx + 46, by - 46], [bx + 36, by], [bx - 36, by]], PAL.straw, 2.4);
    for (let i = 0; i < 5; i++) pomegranate(x, bx - 30 + i * 15, by - 52 + (i % 2) * 6, 11);
    x.strokeStyle = rgba(PAL.woodD, .8); x.lineWidth = 1.6; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(bx - 42 + i * 4, by - 36 + i * 9); x.lineTo(bx + 42 - i * 4, by - 36 + i * 9); x.stroke(); }
  }
}

let SL;
function slip(x, str, a, rv) {                                   // horizontal subtitle cartouche
  if (a <= 0) return;
  SL = SL || mk(); const sx = SL.getContext('2d'); sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, W, H);
  stampFn(sx, y => {
    const x0 = 150, y0 = 1688, w = 780, h = 118;
    y.fillStyle = '#f3e7c6'; y.fillRect(x0, y0, w, h);
    y.strokeStyle = PAL.sumi; y.lineWidth = 4; y.strokeRect(x0, y0, w, h); y.lineWidth = 1.4; y.strokeRect(x0 + 7, y0 + 7, w - 14, h - 14);
    y.fillStyle = PAL.beni; y.fillRect(x0 + 30, y0 + h / 2 - 16, 32, 32);
    y.fillStyle = PAL.sumi; y.font = '600 70px "Cormorant Garamond"'; y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText(str, x0 + w / 2 + 24, y0 + h / 2 + 4);
  }, rv);
  x.save(); x.globalAlpha = a; x.drawImage(SL, 0, 0); x.restore();
}
function vslip(x, a) {                                           // vertical view cartouche: MIRAS
  if (a <= 0) return;
  x.save(); x.globalAlpha = a; x.translate(0, -18 * (1 - a));
  const cx = 945, y0 = 90, w = 70, h = 330;
  x.fillStyle = PAL.beniL; x.fillRect(cx - w / 2, y0, w, 60); x.fillStyle = '#f3e7c6'; x.fillRect(cx - w / 2, y0 + 60, w, h - 60);
  x.strokeStyle = PAL.sumi; x.lineWidth = 3; x.strokeRect(cx - w / 2, y0, w, h); x.lineWidth = 1.2; x.strokeRect(cx - w / 2 + 5, y0 + 5, w - 10, h - 10);
  x.beginPath(); x.moveTo(cx - w / 2 + 5, y0 + 60); x.lineTo(cx + w / 2 - 5, y0 + 60); x.stroke();
  x.fillStyle = PAL.sumi; x.font = '700 44px "Cormorant Garamond"'; x.textAlign = 'center'; x.textBaseline = 'middle';
  [...'MIRAS'].forEach((ch, i) => x.fillText(ch, cx, y0 + 104 + i * 48));
  x.restore();
}
const fade = (t, a, b, i = .3, o = .35) => Math.min(ss(seg(t, a, a + i)), 1 - ss(seg(t, b - o, b)));

function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(TX.paper, 0, 0);
  // the printing: key block first, then each colour block lands slightly out of register and snaps in
  stampLayer(ctx, SPR.blue, seg(t, .35, .85), [2, -1.5], [6, -5]);
  kasumi(ctx, 560, 985, 960, 44, PAL.paper, .95 * seg(t, .6, .9));
  stampLayer(ctx, SPR.green, seg(t, .7, 1.2), [-1.5, 2], [-5, 6]);
  stampLayer(ctx, SPR.warm, seg(t, 1.05, 1.55), [1.5, 1.5], [5, 5]);
  kasumi(ctx, 520, 650, 760, 40, PAL.paper, .8 * seg(t, 1.2, 1.6));
  // the autumn impression is printed over the spring one
  const ra = seg(t, T_AUT, T_AUT1);
  if (ra > 0) stampLayer(ctx, AUT, ra, [0, 0], [4, -3]);
  stampLayer(ctx, K, seg(t, 0, .45), [0, 0], [3, 2]);
  // figure: prints in with the colour blocks; changes pose when the autumn block lands
  const fr = seg(t, 1.05, 1.55); if (fr > 0) stampFn(ctx, x => gardener(x, t, t > T_AUT + .55), fr, [4, 3]);
  // geese cross the autumn sky, at 8 fps
  if (t > 6.2) { const tq = step(t, 8); for (let i = 0; i < 4; i++) { const px = 1060 - (tq - 6.2) * 95 + i * 46, py = 470 + i * 22 + (i % 2) * 8; if (px > FR.x0 + 20 && px < FR.x1 - 20) gooseAt(ctx, px, py, 2.2, Math.sin(tq * 9 + i) ); } }
  vslip(ctx, ss(seg(t, .8, 1.2)));
  drawSeal(ctx, 'M', 945, 490, 62, seg(t, beat(14.4), beat(14.4) + .2), { normal: true });
  slip(ctx, 'Işlän…', fade(t, 1.2, 5.2), seg(t, 1.2, 1.5));
  slip(ctx, '…dişlär.', fade(t, 5.85, 10.3), seg(t, 5.85, 6.15));
}
function gooseAt(x, px, py, s, flap) {
  x.fillStyle = PAL.sumi; x.beginPath(); const f = flap * 5 * s;
  x.moveTo(px - 9 * s, py - 2 * s - f); x.quadraticCurveTo(px - 3 * s, py - 1 * s, px, py + 1.2 * s); x.quadraticCurveTo(px + 3 * s, py - 1 * s, px + 9 * s, py - 2 * s - f);
  x.quadraticCurveTo(px + 3 * s, py + .6 * s, px, py + 2.6 * s); x.quadraticCurveTo(px - 3 * s, py + .6 * s, px - 9 * s, py - 2 * s - f); x.fill();
}
window.render = render;
window.TEXTS = t => [];

(async () => {
  await document.fonts.load('600 70px "Cormorant Garamond"'); await document.fonts.load('700 44px "Cormorant Garamond"');
  build();
  window.READY = true;
})();
