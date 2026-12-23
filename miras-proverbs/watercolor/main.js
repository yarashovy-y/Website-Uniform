// Damja-damja köl bolar — a 10 s watercolor reel (1080×1920). Engine: engine.js (Lemo-Opuscar watercolor brush).
const cv = document.getElementById('c'), ctx = cv.getContext('2d');
window.DUR = 10;
let PAPER_IMG;
const BEAT = .5568, B0 = .39, beat = k => B0 + k * BEAT;       // "Sorama" from 0:21

const WATER = '#86aecb', DEEP = '#4f7a9e', DROP = '#3f78b0', SAGE = '#a9b48f', SAGE2 = '#8f9d78',
  SAND = '#cfae7a', REED = '#7f9556', REED2 = '#b39a5c', SKY = '#ecd4ad';
const LAKE = { x: 540, y: 1225, rx: 455, ry: 175 };

// ── drops: land on beats, each blooms into a ring of wash ─────────────────────
const DROPS = [[540, 1220, 118], [372, 1186, 104], [712, 1246, 116], [452, 1298, 96],
  [646, 1162, 108], [262, 1252, 92], [818, 1198, 98], [560, 1262, 150]].map(([x, y, r], i) => ({ x, y, r, t: beat(i + 1), seed: 100 + i }));
const LAKE_T0 = 4.95, LAKE_T1 = 5.95;

function ringPts(x, y, r, sx, sy, seed, n = 46, amp = .1) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + amp * (vnoise(seed + i * .45) * 2 - 1); out.push([x + Math.cos(a) * r * sx * k, y + Math.sin(a) * r * sy * k]); }
  return out;
}
function washPoly(c, pts, fill, a, passes = 3, jit = 5) {
  for (let p = 0; p < passes; p++) {
    c.beginPath(); pts.forEach(([x, y], i) => { const xx = x + rnd(-jit, jit) * .6, yy = y + rnd(-jit, jit); i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); });
    c.closePath(); c.globalAlpha = a / passes * 1.6; c.fillStyle = fill; c.fill();
  }
  c.globalAlpha = 1;
}
function drawDrop(d, t) {
  const fall = .5, t0 = d.t - fall;
  if (t >= t0 && t < d.t) {                                   // falling teardrop
    const u = ei(seg(t, t0, d.t)), y = lerp(-60, d.y, u), s = 1 + .25 * u;
    ctx.save(); ctx.translate(d.x, y); ctx.scale(s, s);
    ctx.beginPath(); ctx.moveTo(0, -26); ctx.bezierCurveTo(10, -8, 13, 4, 0, 13); ctx.bezierCurveTo(-13, 4, -10, -8, 0, -26);
    ctx.fillStyle = rgba(DROP, .78); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-3.5, 2, 2.6, 4.5, -.3, 0, 7); ctx.fillStyle = rgba(PAPER, .8); ctx.fill();
    ctx.restore();
  }
  if (t >= d.t) {                                              // bloom: a wash spreading, pooled tide-line
    const g = eo(seg(t, d.t, d.t + .75)), r = d.r * (.12 + .88 * g);
    withSeed(d.seed, () => {
      washPoly(ctx, ringPts(d.x, d.y, r, 1.18, .62, d.seed), WATER, .26 * (1 - .45 * seg(t, LAKE_T0, LAKE_T1)), 3, 3);
      const edge = mk(ringPts(d.x, d.y, r * .98, 1.18, .62, d.seed, 40, .1).concat([[d.x + r * 1.18 * .98, d.y]]), 2.6, DEEP, { prof: 'even', nb: 0, a: .38, rough: .5 });
      drawS(ctx, edge, 1, null, (1 - seg(t, LAKE_T0 + .3, LAKE_T1 + .4)) * (.4 + .6 * g));
    });
    if (t < d.t + .35) {                                       // the splash: a few paper-white flecks
      const k = seg(t, d.t, d.t + .35);
      for (let i = 0; i < 6; i++) { const a = -Math.PI * (.15 + .7 * hash(d.seed + i)), L = 18 + 40 * k;
        ctx.beginPath(); ctx.arc(d.x + Math.cos(a) * L * 1.3, d.y + Math.sin(a) * L - 30 * k * (1 - k) * 2, 3.2 * (1 - k), 0, 7); ctx.fillStyle = rgba(DROP, .6 * (1 - k)); ctx.fill(); }
    }
  }
}

// ── the lake, hills, shore, reeds, the duck: built once under fixed seeds ─────
let lakePts, ripples, shore, hillFar, hillNear, reedsL, reedsR, skyS, duck;
function build() {
  lakePts = withSeed(7, () => ringPts(LAKE.x, LAKE.y, 1, LAKE.rx, LAKE.ry, 31, 64, .07));
  ripples = withSeed(8, () => {
    const S = [];
    for (let i = 0; i < 11; i++) {
      const y = LAKE.y - 120 + i * 24 + rnd(-5, 5), half = Math.sqrt(Math.max(0, 1 - ((y - LAKE.y) / (LAKE.ry * .95)) ** 2)) * LAKE.rx * rnd(.45, .8);
      const x0 = LAKE.x + rnd(-60, 60) - half, x1 = LAKE.x + rnd(-60, 60) + half;
      if (half > 40) S.push(mk(qcurve(x0, y, x1, y, rnd(-4, 4), 16), rnd(4, 9), i % 3 ? DEEP : WATER, { prof: 'even', nb: 3, a: rnd(.35, .6), rough: .35 }));
    }
    return S;
  });
  shore = withSeed(9, () => {
    const S = [];
    for (let i = 0; i < 5; i++) { const a0 = Math.PI * (.08 + i * .17), a1 = a0 + .22;
      const p = []; for (let k = 0; k <= 10; k++) { const a = lerp(a0, a1, k / 10); p.push([LAKE.x + Math.cos(a) * (LAKE.rx + 14), LAKE.y + Math.sin(a) * (LAKE.ry + 12)]); }
      S.push(mk(p, rnd(16, 26), SAND, { prof: 'even', nb: 5, a: .6 })); }
    return S;
  });
  const ridge = (y0, amp, seed, col, a) => {
    const top = [], pts = [[-40, 1330]]; for (let x = -40; x <= 1120; x += 20) { const y = y0 - amp * fbm(seed + x * .0042); top.push([x, y]); pts.push([x, y]); } pts.push([1120, 1330]);
    const edge = withSeed(seed + 50, () => { const S = []; for (let i = 0; i + 6 < top.length; i += 5) S.push(mk(top.slice(i, i + 7).map(([x, y]) => [x, y + 5]), rnd(7, 12), col, { prof: 'even', nb: 4, a: .45, rough: .4 })); return S; });
    const dry = withSeed(seed + 60, () => { const S = []; for (let i = 0; i < 7; i++) { const x = rnd(0, 1000), y = y0 - amp * fbm(seed + x * .0042) + rnd(30, 90); S.push(mk(qcurve(x, y, x + rnd(120, 260), y + rnd(-10, 10), rnd(-6, 6), 10), rnd(10, 18), col, { prof: 'brush', nb: 6, a: .35 })); } return S; });
    return { pts, col, a, seed, y0, amp, edge, dry };
  };
  hillFar = ridge(1005, 230, 3, SAGE, .42); hillNear = ridge(1065, 120, 11, SAGE2, .5);
  skyS = withSeed(12, () => [mk(qcurve(-30, 420, 1110, 380, 30, 20), 150, SKY, { prof: 'even', nb: 6, a: .28 }),
    mk(qcurve(1110, 610, -30, 650, -24, 20), 120, SKY, { prof: 'even', nb: 6, a: .22 })]);
  const reeds = (x0, x1, dir, seed) => withSeed(seed, () => {
    const S = [];
    for (let i = 0; i < 16; i++) { const x = lerp(x0, x1, rnd()), y = LAKE.y + rnd(-30, 70) + Math.abs(x - LAKE.x) * -.05, h = rnd(120, 260);
      S.push(mk(qcurve(x, y, x + dir * rnd(5, 40), y - h, dir * rnd(4, 18), 10), rnd(5, 9), i % 4 ? REED : REED2, { prof: 'tip', nb: 3, a: .85 }));
      if (i % 3 === 0) S.push(mk(qcurve(x + dir * 20, y - h * .85, x + dir * 24, y - h * .85 - 46, 2, 5), 12, '#7a5a3a', { prof: 'leaf', nb: 2, a: .85 })); }
    return S;
  });
  reedsL = reeds(70, 210, -1, 21); reedsR = reeds(870, 1010, 1, 22);
  for (const R of [reedsL, reedsR]) R.spr = sprite(R);
  duck = withSeed(30, () => [
    mk(qcurve(-46, 0, 44, -4, -14, 10), 30, '#8a6a4a', { prof: 'leaf', nb: 4, a: .9 }),        // body
    mk(qcurve(-30, -6, 20, -10, -8, 8), 14, '#6e5038', { prof: 'leaf', nb: 3, a: .8 }),         // wing
    mk(qcurve(30, -8, 40, -40, 4, 6), 12, '#3f5a3a', { prof: 'even', nb: 2, a: .9 }),          // neck
    mk(qcurve(36, -44, 50, -44, -2, 5), 18, '#3f5a3a', { prof: 'leaf', nb: 2, a: .95 }),        // head
    mk(qcurve(52, -42, 66, -38, 1, 4), 6, '#d08a3a', { prof: 'tip', nb: 0, a: .95 }),           // beak
  ]);
}

function ridgeDraw(R, p) {
  if (p <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(-40, 0, 1160 * eo(p) + 20, H); ctx.clip();       // brush-edge wipe
  const g = ctx.createLinearGradient(0, R.y0 - R.amp, 0, 1330);     // fades to paper below: no hard bottom edge
  g.addColorStop(0, rgba(R.col, 1)); g.addColorStop(.55, rgba(R.col, .9)); g.addColorStop(1, rgba(R.col, 0));
  withSeed(R.seed, () => washPoly(ctx, R.pts, g, R.a, 3, 4));
  drawList(ctx, R.edge, 1); drawList(ctx, R.dry, seg(p, .4, 1));
  ctx.restore();
}
function lake(t) {
  const p = eio(seg(t, LAKE_T0, LAKE_T1)); if (p <= 0) return;
  ctx.save(); ctx.beginPath();                                   // radial reveal with a wavy wet edge
  for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, k = p * 1.15 * (1 + .12 * (vnoise(5 + i * .6 + t * 2) - .5));
    const x = LAKE.x + Math.cos(a) * LAKE.rx * k, y = LAKE.y + Math.sin(a) * LAKE.ry * k; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.clip();
  withSeed(41, () => washPoly(ctx, lakePts, WATER, .5, 3, 4));
  const gr = ctx.createLinearGradient(0, LAKE.y - LAKE.ry, 0, LAKE.y + LAKE.ry);  // far edge deeper
  gr.addColorStop(0, rgba(DEEP, .32)); gr.addColorStop(.55, rgba(DEEP, .08)); gr.addColorStop(1, rgba(DEEP, .18));
  ctx.fillStyle = gr; ctx.beginPath(); lakePts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill();
  // reflection of the hill: a pale sage band flipped into the water
  ctx.globalAlpha = .22 * p; withSeed(42, () => washPoly(ctx, hillNear.pts.map(([x, y]) => [x, 2 * (LAKE.y - LAKE.ry + 8) - y + 0]), SAGE2, .5, 2, 3)); ctx.globalAlpha = 1;
  ctx.restore();
}
function sway(t, ph, amt) { return amt * (Math.sin(1.15 * t + ph) + .4 * Math.sin(2.7 * t + 2 * ph)); }

function text(str, x, y, size, a, italic = true) {
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = `${italic ? 'italic ' : ''}500 ${size}px "Cormorant Garamond"`;
  ctx.shadowColor = rgba(PAPER, 1); ctx.shadowBlur = 20;
  ctx.fillStyle = rgba(INK, .86); ctx.fillText(str, x, y); ctx.fillText(str, x, y);
  ctx.restore();
}
const fade = (t, a, b, i = .3, o = .35) => Math.min(ss(seg(t, a, a + i)), 1 - ss(seg(t, b - o, b)));
const SUBS = [{ t0: 1.0, t1: 5.15, s: 'Damja-damja…' }, { t0: 5.45, t1: 10.2, s: '…köl bolar.' }];

function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(PAPER_IMG, 0, 0);
  drawList(ctx, skyS, seg(t, .15, 1.3));
  const sp = eo(seg(t, .5, 1.6)); if (sp > 0) withSeed(55, () => washPoly(ctx, ringPts(770, 690, 120 * (.6 + .4 * sp), 1, 1, 55, 40, .05), '#e9b47a', .32 * sp, 3, 3));
  ridgeDraw(hillFar, seg(t, 4.55, 5.6)); ridgeDraw(hillNear, seg(t, 4.9, 5.9));
  for (const d of DROPS) drawDrop(d, t);
  lake(t);
  drawList(ctx, ripples, seg(t, 5.55, 6.7));
  drawList(ctx, shore, seg(t, 5.7, 6.6));
  for (const [R, ph, t0] of [[reedsL, 0, 6.0], [reedsR, 2, 6.25]]) {
    const p = seg(t, t0, t0 + 1.1), sk = p >= 1 ? sway(t, ph, .012) : 0;
    ctx.save(); ctx.transform(1, 0, sk, 1, -sk * LAKE.y, 0);
    if (p < 1) drawList(ctx, R, p); else ctx.drawImage(R.spr.cv, R.spr.x0, R.spr.y0);
    ctx.restore();
  }
  // the duck paints in on a beat and glides; its wake rings spread behind it
  const dp = seg(t, beat(12.2), beat(13.2));
  if (dp > 0) {
    const dx = 720 - 26 * Math.max(0, t - beat(13)), dy = LAKE.y - 6 + 2.5 * Math.sin(t * 2.2);
    for (let k = 0; k < 3; k++) { const age = (t - beat(13) - k * .7); if (age <= 0) continue; const r = 14 + age * 34, a = .4 * Math.max(0, 1 - age / 2.2);
      ctx.beginPath(); ctx.ellipse(dx + 30 + age * 26, dy + 8, r * 1.6, r * .32, 0, 0, 7); ctx.strokeStyle = rgba(DEEP, a); ctx.lineWidth = 2.2; ctx.stroke(); }
    ctx.save(); ctx.translate(dx, dy); ctx.scale(-1.7, 1.7); drawList(ctx, duck, dp); ctx.restore();
  }
  // a quiet title in the painter's hand, and the proverb as the subtitle on the paper
  text('Atalar sözi', 540, 170, 46, .7 * fade(t, .3, 10.5, .6, .3));
  for (const s of SUBS) { const a = fade(t, s.t0, s.t1); if (a > 0) text(s.s, 540, 1620, 84, a); }
}
window.render = render;
window.TEXTS = t => SUBS.filter(s => t >= s.t0 + .3 && t <= s.t1 - .35).map(s => ({ id: s.s, text: s.s, x0: 140, y0: 1540, x1: 940, y1: 1650 }));

(async () => {
  PAPER_IMG = new Image(); PAPER_IMG.src = 'paper.jpg'; await PAPER_IMG.decode();
  await document.fonts.load('italic 500 84px "Cormorant Garamond"');
  build();
  window.READY = true;
})();
