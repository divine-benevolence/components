/* What stands in the world of this page, in millimetres.
   Two chips on one dark table: Apple's M6, drawn, and AMD's Ryzen 5 7600, built from photographs of the real thing.
   Far away from them: the inside of a core, the wires above a chip, and one switch. */
(function () {
  'use strict';
  const N = 14, rnd = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const push = (o, x, y, z, w, h, d, c, kind, part, seed = Math.random(), layer = 0) => o.push(x, y, z, w, h, d, c[0], c[1], c[2], kind, seed, part, layer, 0);

  /* ── Apple M6: 12.8 by 11.06 mm. Which part is how large follows what has been published; where each one sits is my own guess. ── */
  const HUE = { blue: [.05, .05, .78], azure: [.03, .2, .8], teal: [.02, .4, .5], olive: [.17, .24, .05], lime: [.32, .42, .07], orange: [.85, .2, .05], violet: [.36, .1, .75], gold: [.8, .5, .12], rose: [.8, .1, .24], sky: [.16, .5, .85], lilac: [.5, .34, .85], dark: [.02, .02, .06], ultra: [.025, .02, .42] };
  const M6 = { w: 12.8, d: 11.06, at: [0, 0], parts: {} }, m = [];
  const part = (id, key, name, hue, ...rects) => { M6.parts[key] = { id, name, hue: HUE[hue], rects }; };
  part(1, 'super', 'Super cores', 'blue', [1.15, .3, 1.5, 1.95], [1.15, 2.35, 1.5, 1.95]);
  part(2, 'l2', 'Shared L2 cache', 'lime', [2.75, .3, 1.25, 4]);
  part(3, 'perf', 'Performance cores', 'azure', [4.1, .3, .8, 1.95], [4.1, 2.35, .8, 1.95], [5.0, .3, .8, 1.95], [5.0, 2.35, .8, 1.95]);
  part(4, 'eff', 'Efficiency cores', 'teal', ...[0, 1, 2].flatMap(i => [[5.95, .3 + i * 1.35, .72, 1.3], [7.33, .3 + i * 1.35, .72, 1.3]]));
  part(5, 'eff2', 'Their L2 cache', 'olive', [6.71, .3, .58, 4]);
  part(6, 'ne', 'Neural Engine', 'violet', ...[0, 1].flatMap(k => Array.from({ length: 8 }, (_, i) => [8.25 + k * 1.95 + (i % 2) * .74, .3 + (i >> 1) * 1.01, .7, .97])), [9.76, .3, .4, 4]);
  part(7, 'slc', 'System cache', 'olive', [1.15, 4.55, 6.9, 1.15]);
  part(8, 'secure', 'Secure Enclave', 'rose', [8.25, 4.55, .95, 1.15]);
  part(9, 'media', 'Media engine', 'gold', [9.3, 4.55, 2.35, 1.15]);
  part(10, 'gpu', 'GPU', 'orange', ...Array.from({ length: 12 }, (_, i) => [1.15 + (i % 6) * 1.4, 5.95 + (i > 5 ? 2.0 : 0), 1.33, 1.6]), [1.15, 7.6, 8.33, .3]);
  part(11, 'display', 'Display engine', 'sky', [9.65, 5.95, 2.0, 1.75]);
  part(12, 'camera', 'Image processor', 'teal', [9.65, 7.8, 2.0, 1.75]);
  part(13, 'io', 'Ports', 'lilac', ...Array.from({ length: 9 }, (_, i) => [1.15 + i * 1.17, 9.8, 1.1, .95]));
  part(14, 'mem', 'Memory controllers', 'gold', ...[.15, 11.85].flatMap(x => Array.from({ length: 8 }, (_, i) => [x, .5 + i * 1.27, .8, 1.2])));
  const CACHE = new Set(['l2', 'eff2', 'slc']);
  Object.entries(M6.parts).forEach(([key, p]) => p.rects.forEach((r, ri) => {
    const same = ['gpu', 'perf', 'super', 'eff', 'ne', 'mem', 'io'].includes(key) && r[2] * r[3] < 4 && !(key === 'gpu' && ri === 12) && !(key === 'ne' && ri === 16), R = rnd(p.id * 971 + (same ? 0 : ri * 37));
    const add = (x, z, w, d, h, tone, kind, blue = 0) => push(m, r[0] + x + .007, 0, r[1] + z + .007, Math.max(w - .014, .02), h, Math.max(d - .014, .02), p.hue.map((c, i) => (c * (1 - blue) + HUE.ultra[i] * blue) * tone + (tone > 1.2 ? .05 : 0) * (i === 0 ? 1.6 : 1)), kind, p.id, R());
    if (CACHE.has(key)) { const nx = Math.max(1, Math.round(r[2] / .27)), nz = Math.max(1, Math.round(r[3] / .17)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) add(i * r[2] / nx, j * r[3] / nz, r[2] / nx, r[3] / nz, .12 + .02 * R() + (R() > .97 ? .1 : 0), .45 + .75 * R() * R() + (i % 5 === 4 ? .5 : 0), 1); return; }
    if (key === 'mem' || key === 'io') { const n = 9, L = key === 'mem' ? r[3] : r[2]; for (let i = 0; i < n; i++) for (let j = 0; j < 5; j++) { const a = L / n, b = (key === 'mem' ? r[2] : r[3]) / 5, h = .12 + .34 * R() * R() + (j === 2 ? .1 : 0); if (key === 'mem') add(j * b, i * a, b, a, h, .12 + 1.1 * R() * R(), 3, .4 * R()); else add(i * a, j * b, a, b, h, .12 + 1.1 * R() * R(), 3, .4 * R()); } return; }
    /* logic: cut the plot again and again, never quite in the middle; one plot in four is a small memory */
    const cut = (x, z, w, d, n) => { if (n <= 0 || w * d < .004) { const t = R(), mem = t < .2, glow = t > .93; add(x, z, w, d, mem ? .13 + .03 * R() : glow ? .3 + .22 * R() : .1 + .22 * R() * R(), mem ? .95 + .6 * R() : glow ? 1.9 : .1 + .85 * R() * R(), mem ? 1 : 2, mem || glow ? 0 : .5 * R()); return; } const f = .32 + .36 * R(); if (w > d) { cut(x, z, w * f, d, n - 1); cut(x + w * f, z, w * (1 - f), d, n - 1); } else { cut(x, z, w, d * f, n - 1); cut(x, z + d * f, w, d * (1 - f), n - 1); } };
    cut(0, 0, r[2], r[3], Math.round(Math.log2(r[2] * r[3] / .0085)));
  }));
  /* the ground of the die, and its package: black, with two memory chips beside it */
  push(m, 0, -.12, 0, 12.8, .12, 11.06, [.012, .014, .06], 4, 0, .5); push(m, -2.6, -.5, -2.4, 30.4, .38, 15.9, [.012, .012, .016], 4, 0, .4);
  [[15.2, -1.3], [15.2, 5.9]].forEach(([x, z], i) => { push(m, x, -.12, z, 11.4, .75, 6.6, [.02, .02, .026], 4, 30, .2 + i * .3); for (let a = 0; a < 32; a++) for (let b = 0; b < 16; b++) push(m, x + .4 + a * .33 + (a >> 3) * .06, .63, z + .4 + b * .36 + (b >> 2) * .06, .29, .015 + .03 * Math.random(), .32, HUE.olive.map(c => c * (.14 + .55 * Math.random() ** 2)), 1, 30); });
  M6.parts.dram = { id: 30, name: 'Main memory', hue: HUE.olive, rects: [[15.2, -1.3, 11.4, 6.6], [15.2, 5.9, 11.4, 6.6]] };

  /* ── AMD Ryzen: a 40 mm board with two dies on it, all three from photographs ── */
  const RX = 62, RZ = 6, RY = { board: { x: RX - 20, z: RZ - 20, w: 40, d: 40 }, iod: { x: RX + .1 - 6.5, z: RZ - 3.4 - 5, w: 13, d: 10 }, ccd: { x: RX + 5.4 - 5.25, z: RZ + 8.9 - 3.39, w: 10.5, d: 6.78 }, parts: {} };
  const inside = (k, id, name, hue, x0, y0, x1, y1) => { const b = RY[k]; const r = [b.x + x0 * b.w, b.z + y0 * b.d, (x1 - x0) * b.w, (y1 - y0) * b.d]; return { id, name, hue: HUE[hue], rects: [r] }; };
  Object.assign(RY.parts, {
    core: { ...inside('ccd', 44, 'One core', 'blue', .012, .3835, .205, .5835) }, cores: { ids: [42, 43, 44, 45, 46, 47, 48, 49], name: 'Eight cores', hue: HUE.blue, rects: [[RY.ccd.x, RY.ccd.z + 1.2, 10.5, 5.5]] },
    l2: { ...inside('ccd', 41, 'L2 cache, one per core', 'lime', .205, .18, .287, .984) }, l3: { ids: [50, 51], name: 'L3 cache, shared', hue: HUE.lime, rects: [[RY.ccd.x + .287 * 10.5, RY.ccd.z + .18 * 6.78, .427 * 10.5, .8 * 6.78]] },
    link: { ids: [52, 62], name: 'The link between the dies', hue: HUE.violet, rects: [[RY.ccd.x, RY.iod.z + 8.9, 9, 3.4]] }, ctl: inside('ccd', 53, 'Its own small manager', 'gold', .62, .015, .988, .18),
    mem: inside('iod', 61, 'Memory controllers', 'gold', .865, .155, 1, .985), io: inside('iod', 63, 'Ports', 'lilac', 0, 0, 1, .155), mid: inside('iod', 64, 'Everything else, small GPU included', 'violet', .06, .155, .865, .985),
    all: { ids: [], name: 'Ryzen', rects: [[RX - 7, RZ - 9, 18, 22]] }
  });
  const table = []; push(table, RY.board.x, -.42, RY.board.z, 40, .3, 40, [.05, .3, .34], 0, 70, .5);
  const slab = [];[RY.iod, RY.ccd].forEach(b => push(slab, b.x - .05, -.12, b.z - .05, b.w + .1, .12, b.d + .1, [.01, .012, .05], 4, 0, .5));
  const lid = []; push(lid, RY.board.x, 0, RY.board.z, 40, .3, 40, [.5, .5, .5], 0, 71, .5);
  const roof = []; push(roof, RY.ccd.x, 0, RY.ccd.z, 10.5, .04, 6.78, [.6, .55, .3], 0, 71, .5);
  const decode = (u, b, tall) => { const o = new Float32Array(u.length / 6 * N), k = 1 / 65535; for (let i = 0, j = 0; i < u.length; i += 6, j += N) { const g = .006; o.set([b.x + u[i] * k * b.w + g, 0, b.z + u[i + 1] * k * b.d + g, Math.max(u[i + 2] * k * b.w - g * 2, .01), .04 + u[i + 4] * k * tall, Math.max(u[i + 3] * k * b.d - g * 2, .01), .1, .1, .5, 0, (i * .37) % 1, u[i + 5], 0, 0], j); } return o; };

  /* ── Intel's Core Ultra 9: four tiles on a base, by their published areas ── */
  const IN = { at: [118, 0], tiles: [['Compute', 0, 0, 8.6, 13.6, 'azure', 31], ['SoC', 8.75, 0, 7.4, 11.7, 'violet', 32], ['Graphics', 0, 13.75, 8.6, 2.7, 'orange', 33], ['Ports', 16.3, 0, 2.1, 11.65, 'lilac', 34]] }, intel = [];
  IN.tiles.forEach(([, x, z, w, d, hue, id]) => { const R = rnd(id * 77), c = HUE[hue], cut = (a, b, p, q, n) => { if (n <= 0) { const mem = R() < .4; push(intel, IN.at[0] + x + a + .02, 0, IN.at[1] + z + b + .02, p - .04, mem ? .14 : .12 + .3 * R() * R(), q - .04, c.map(v => v * (.5 + .8 * R())), mem ? 1 : 2, id, R()); return; } const f = .34 + .32 * R(); if (p > q) { cut(a, b, p * f, q, n - 1); cut(a + p * f, b, p * (1 - f), q, n - 1); } else { cut(a, b, p, q * f, n - 1); cut(a, b + q * f, p, q * (1 - f), n - 1); } }; cut(0, 0, w, d, Math.round(Math.log2(w * d / .09))); });
  push(intel, IN.at[0] - .3, -.12, IN.at[1] - .3, 19, .12, 17.1, [.012, .014, .05], 4, 0, .5); push(intel, IN.at[0] - 9, -.5, IN.at[1] - 10, 37.5, .36, 37.5, [.012, .03, .03], 4, 0, .5);
  IN.parts = { all: { ids: [31, 32, 33, 34], name: 'Intel', rects: [[IN.at[0], IN.at[1], 18.4, 16.5]] } };

  /* ── the inside of a core: five stations on one line ── */
  const CX = 0, CZ = 400, core = [], ST = { fetch: -9, decode: -4.6, wait: 0, work: 5.2, retire: 10 };
  const plate = (x, z, w, d, c, id) => push(core, CX + x, -.2, CZ + z, w, .2, d, c, 4, id, .5);
  plate(-10.6, -2.3, 3.2, 4.6, [.05, .05, .3], 21); plate(-5.9, -2.3, 2.6, 4.6, [.03, .12, .34], 22); plate(-2.2, -3.1, 4.4, 6.2, [.12, .05, .3], 23); plate(3.6, -3.4, 3.2, 6.8, [.3, .08, .03], 24); plate(8.4, -2.3, 3.2, 4.6, [.12, .17, .04], 25);
  for (let i = 0; i < 8; i++) { push(core, CX - 10.4, 0, CZ - 2.1 + i * .54, .5, .5 + .25 * Math.sin(i * 2.1), .4, HUE.blue, 1, 21, i * .1); push(core, CX - 5.7, 0, CZ - 2.1 + i * .54, .3, .85, .42, HUE.azure, 2, 22, i * .1); push(core, CX + 3.9, 0, CZ - 3.1 + i * .8, 2.4, .1, .5, HUE.orange.map(v => v * .5), 4, 24, .2); push(core, CX + 5.7, 0, CZ - 3.1 + i * .8, .5, 1.15 - (i > 5 ? .4 : 0), .5, i > 5 ? HUE.gold : HUE.orange, 2, 24, i * .1); push(core, CX + 11.1, 0, CZ - 2.1 + i * .54, .3, .3, .42, HUE.lime, 1, 25, i * .1); }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) push(core, CX - 2 + i * .7, 0, CZ - 2.85 + j * .72, .56, .03, .56, HUE.violet, 4, 23, .3);

  /* ── the wires: a floor of switches and ten storeys of copper over it ── */
  const WX = 0, WZ = 800, wires = [], HALF = 5, R = rnd(5);
  for (let i = 0; i < 46; i++) { const x = -HALF + i * .22; push(wires, WX + x, 0, WZ - HALF, .05, .1, HALF * 2, [.05, .07, .5], 4, 26, R(), 0); }
  for (let j = 0; j < 40; j++) for (let k = 0; k < 5; k++) if (R() > .12) push(wires, WX - HALF + k * 2.02 + .04, .03, WZ - HALF + j * .25, 1.9, .13, .07, [.5, .16, .05], 4, 26, R(), .5);
  const COPPER = [.95, .42, .17], STOREY = []; let y = .3;
  for (let L = 0; L < 10; L++) { const pitch = [.12, .13, .15, .17, .22, .27, .36, .5, .8, 1.3][L], w = pitch * .5, h = Math.min(pitch * .6, .34), n = Math.floor(HALF * 2 / pitch), along = L % 2; STOREY.push(y); for (let i = 0; i < n; i++) { let t = -HALF; while (t < HALF - .1) { const l = Math.min((1 + R() * 5) * (.4 + pitch * 2.6), HALF - t); if (R() > .2) { const c = COPPER.map((v, q) => v * (.3 + .035 * L + .4 * R()) * (q ? 1 + .035 * L : 1)), a = -HALF + i * pitch; if (along) push(wires, WX + t, y, WZ + a, l - .08, h, w, c, 4, 27, R(), L + 1); else push(wires, WX + a, y, WZ + t, w, h, l - .08, c, 4, 27, R(), L + 1); if (L < 9 && R() > .45) { const q = R() * (l - .1); push(wires, WX + (along ? t + q : a), y + h, WZ + (along ? a : t + q), w * .9, pitch * .9 + .06, w * .9, COPPER, 4, 27, R(), L + 1.4); } } t += l; } } y += h + pitch * .9 + .05; }
  const TOP = y; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) push(wires, WX - 4.4 + i * 2, TOP, WZ - 4.4 + j * 2, .95, .5, .95, [.75, .72, .66], 4, 28, R(), 11.2);

  /* ── one switch: three thin sheets of silicon, and a gate wrapped right round them ── */
  const GX = 0, GZ = 1200, gate = [], SH = [.55, 1.25, 1.95];
  push(gate, GX - 5, -.5, GZ - 3, 10, .5, 6, [.03, .035, .2], 4, 0, .5);
  [-3.6, 1.8].forEach(x => push(gate, GX + x, 0, GZ - 1, 1.8, 2.7, 2, [.08, .16, .75], 4, 35, .3)); SH.forEach(h => push(gate, GX - 1.8, h, GZ - .8, 3.6, .2, 1.6, [.14, .3, .95], 4, 35, .3));
  const G = [.9, .3, .1]; push(gate, GX - .8, 0, GZ - 1.35, 1.6, 3, .52, G, 4, 36, .3); push(gate, GX - .8, 0, GZ + .83, 1.6, 3, .52, G, 4, 36, .3); [0, .78, 1.48, 2.18].forEach((h, i) => push(gate, GX - .8, h, GZ - .83, 1.6, [.52, .44, .44, .82][i], 1.66, G, 4, 36, .3)); push(gate, GX - .35, 3, GZ - .35, .7, 1.6, .7, COPPER, 4, 36, .3); [-3.05, 2.35].forEach(x => push(gate, GX + x, 2.7, GZ - .35, .7, 1.9, .7, COPPER, 4, 35, .3));

  window.CITY = { M6, RY, IN, HUE, m6: new Float32Array(m), table: new Float32Array(table), slab: new Float32Array(slab), lid: new Float32Array(lid), roof: new Float32Array(roof), intel: new Float32Array(intel), core: new Float32Array(core), wires: new Float32Array(wires), gate: new Float32Array(gate), decode, ST, CX, CZ, WX, WZ, GX, GZ, SH, STOREY, TOP, push, counts: { m6: m.length / N, wires: wires.length / N } };
})();
