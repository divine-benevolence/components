/* The machine that guesses: Nvidia's Rubin and Google's TPU, a grid that multiplies, a tower of memory, and a hall full of racks.
   The moving light is the reader's unfinished sentence. */
(function () {
  'use strict';
  const { HUE, lerp, ez, cl, h1 } = window.Kit, boxes = {}, labels = {};
  const tower = (b, x, z, part, w = 2.5) => { b.part(part); for (let i = 0; i < 12; i++) b.box(x, .1 + i * .075, z, w, .06, w, i % 2 ? [.05, .09, .03] : [.015, .03, .012]); b.field(x + .08, z + .08, w - .16, w - .16, HUE.lime, 8, 8, .04, 1); };

  /* ── two chips on one table: about 4 mm to the unit ── */
  { const b = window.Kit.build(); b.part(5).box(-13, -.5, -10, 26, .4, 20, [.012, .05, .04]).part(4).box(-9.8, -.1, -7.4, 19.6, .15, 14.8, [.05, .035, .16]);
    [-6.5, .15].forEach(x => { b.part(1).box(x, .05, -4.2, 6.35, .05, 8.4, HUE.dark); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) b.city(x + .1 + i * 3.1, -4.1 + j * 2.08, 3.0, 1.98, HUE.orange, 7, .6, .1); });
    [-5.95, 4.6].forEach(z => b.part(3).city(-6.4, z, 12.8, 1.3, [.5, .34, .85], 7, .4, .05)); [-9.5, 6.95].forEach(x => { for (let j = 0; j < 4; j++) tower(b, x, -5.75 + j * 2.95, 2); });
    b.part(6); for (let i = 0; i < 46; i++) [-9.5, 8.7].forEach(z => b.box(-12.4 + i * .54, -.1, z, .3, .22, .55, i % 3 ? HUE.steel : HUE.gold));
    b.at(44, 0, 0).part(15).box(-12, -.5, -10, 24, .4, 20, [.03, .03, .06]).part(14).box(-8.6, -.1, -6.6, 17.2, .15, 13.2, [.05, .035, .16]).part(13).box(-5, .05, -5.6, 10, .05, 11.2, HUE.dark);
    b.part(11); [[-4.7, -5.2], [.25, -5.2], [-4.7, 1.1], [.25, 1.1]].forEach(([x, z]) => b.field(x, z, 4.45, 4.1, HUE.violet, 20, 18, .32, .1)); b.part(13).city(-4.7, -.95, 9.4, 1.9, HUE.teal, 9, .6, .1); [-8.2, 5.5].forEach(x => { for (let j = 0; j < 3; j++) tower(b, x, -4.9 + j * 3.6, 12, 2.7); });
    boxes.pkg = b.data(); }
  Object.assign(labels, { gDie: { name: 'Two calculating dies', at: [0, 1.2, -3] }, gHbm: { name: 'Memory towers', at: [8.2, 1.3, -4.4] }, gIo: { name: 'Links to other chips', at: [-3, .8, 5.2] }, tGrid: { name: 'The big grids', at: [41.5, .9, -3.2] }, tHbm: { name: 'Memory towers', at: [50.8, 1.3, -3.4] } });

  /* ── words: three rows of numbers, one for each word ── */
  { const b = window.Kit.build().at(0, 0, 200); b.part(20); for (let j = 0; j < 4; j++) b.box(-8.4, -.12, -3.6 + j * 2, 16.8, .1, 1.3, HUE.dark); boxes.words = b.data(); }
  const row = window.Kit.moving(4 * 40), COL = [HUE.gold, HUE.orange, HUE.violet, HUE.azure], h0 = (i, j) => .15 + 1.7 * h1(i * 3.7 + j * 11.3) ** 2;
  const rows = (t, s) => { const m = s.mixing || 0; row.start(); for (let j = 0; j < 4; j++) for (let i = 0; i < 40; i++) { let h = h0(i, j); if (j === 3) h = lerp(.05, .4 * h0(i, 0) + .9 * h0(i, 1) + .5 * h0(i, 2), m); else h *= 1 + .06 * Math.sin(t * 2 + i + j); row.put(-8.1 + i * .405, 0, 199.6 - 3 + j * 2 - .05, .32, h, .5, COL[j].map(v => v * (.5 + .5 * h / 2)), 4, 21 + j, h1(i + j)); } row.end(); return row.end(); };
  Object.assign(labels, { w0: { name: 'Once', at: [-8, 1.9, 196.6] }, w1: { name: 'upon', at: [-8, 1.9, 198.6] }, w2: { name: 'a', at: [-8, 1.9, 200.6] }, w3: { name: 'what comes next', at: [-8, 1.9, 202.6] } });

  /* ── the grid that beats ── */
  const Q = 8, SP = 1.25, gx = i => (i - 3.5) * SP, gz = j => 400 + (j - 3.5) * SP, wt = (i, j) => .08 + .5 * h1(i * 5.1 + j * 9.7);
  { const b = window.Kit.build().at(0, 0, 400); b.part(30).box(-6, -.3, -6, 12, .15, 12, HUE.dark); b.part(31); for (let i = 0; i < Q; i++) for (let j = 0; j < Q; j++) { b.mid((i - 3.5) * SP, -.15, (j - 3.5) * SP, 1.02, .15, 1.02, [.05, .02, .16]); b.mid((i - 3.5) * SP - .28, 0, (j - 3.5) * SP - .28, .3, wt(i, j), .3, HUE.violet); } boxes.grid = b.data(); }
  const BEAT = .85, flow = window.Kit.moving(Q * (Q + 3) * 2), numbers = t => { const T = t / BEAT, k = Math.floor(T), f = ez((T - k) / .55); flow.start(); for (let j = 0; j < Q; j++) for (let i = -2; i <= Q; i++) { const id = k - j - i, v = .14 + .22 * h1(id * 2.3 + j * 17), x = lerp(i - 1, i, f), vis = cl(x + 2) * cl(Q + .2 - x); flow.put((x - 3.5) * SP + .12, .02, gz(j) - .4, v * vis, v * vis, v * vis, [1.5, .75, .3], 5, 32); const y = lerp(i - 1, i, f), g = cl(y + 1.6) * cl(Q + .7 - y); flow.put(gx(j) + .08, .02, 400 + (y - 3.5) * SP + .1, .3 * g, (.06 + .11 * cl(y + 1, 0, 8)) * g, .3 * g, [.2, .55, 1.5], 5, 33); } return flow.end(); };
  Object.assign(labels, { cIn: { name: 'Arrives', at: [gx(3) + .25, .5, gz(3) - .3] }, cW: { name: 'Lives here', at: [gx(3) - .28, .6, gz(3) - .28] }, cS: { name: 'The sum so far', at: [gx(3) + .2, .75, gz(3) + .25] } });

  /* ── the same wave with 32 bits and with 4 ── */
  { const b = window.Kit.build().at(0, 0, 500), f = i => 1.35 + 1.05 * Math.sin(i * .2) + .25 * Math.sin(i * .53 + 1); b.part(40).box(-8.6, -.12, -1.2, 17.2, .1, 2.4, HUE.dark); for (let i = 0; i < 40; i++) { b.part(41).box(-8.2 + i * .19, 0, -.6, .15, f(i), 1.2, HUE.azure); b.part(42).box(.6 + i * .19, 0, -.6, .19, Math.max(.17, Math.round(f(i) / .34) * .34), 1.2, HUE.orange); } boxes.fp = b.data(); }
  Object.assign(labels, { f32: { name: '32 bits', at: [-6.6, 3, 500] }, f4: { name: '4 bits', at: [2.2, 3, 500] } });

  /* ── the tower, which opens ── */
  { const b = window.Kit.build().at(0, 0, 600); b.part(52).box(-4, -.55, -4, 17, .22, 8, [.12, .06, .02]); for (let i = 0; i < 34; i++) b.part(53).box(-3, -.33, -3.4 + i * .2, 12, .04, .07, HUE.copper); b.part(54).box(4.4, -.28, -3.6, 8.2, .1, 7.2, HUE.dark).city(4.5, -3.5, 8, 7, HUE.orange, 9, .8, -.18); boxes.hbm = b.data(); }
  const lay = window.Kit.moving(13 * 37), layers = (t, s) => { const g = s.gap || 0; lay.start(); for (let k = 0; k < 13; k++) { const y = -.22 + k * (.2 + .62 * g); lay.put(-3, y, 597, 6, .13, 6, k ? [.02, .05, .02] : [.12, .1, .3], 4, 50, .3); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (i !== 3 || k === 0) lay.put(-2.85 + i * .97, y + .13, 597.15 + j * .97, .86, .04, .86, k ? [.3 * (.4 + h1(i * 7 + j + k * 3)), .42 * (.4 + h1(i * 7 + j + k * 3)), .07] : HUE.violet, 1, 51, h1(k + i)); } return lay.end(); };
  Object.assign(labels, { hT: { name: 'Twelve memory chips', at: [-2.4, 8, 600] }, hB: { name: 'A chip that directs them', at: [-2.6, 0, 603] }, hC: { name: 'The calculator', at: [8.6, 1, 600] }, hW: { name: 'Nothing but wires', at: [3.6, 0, 603.2] } });

  /* ── the hall ── */
  { const b = window.Kit.build().at(0, 0, 900); b.part(60).box(-26, -.3, -22, 52, .2, 40, HUE.dark); for (let r = 0; r < 6; r++) for (let c = 0; c < 14; c++) { const x = -22 + c * 3.1, z = -18 + r * 6, me = r === 5 && c === 7; b.part(me ? 61 : 62).box(x, -.1, z, 2.2, 6, 2.6, [.02, .02, .035]); for (let i = 0; i < 18; i++) b.box(x + .12, .15 + i * .31, z + 2.6, 1.96, .22, .06, i === 8 || i === 9 ? HUE.sky : HUE.steel.map(v => v * .4)).box(x + .25 + 1.4 * b.r(), .2 + i * .31, z + 2.66, .22, .08, .03, i % 3 ? [.1, .9, .4] : HUE.gold.map(v => v * 2), 5); } boxes.hall = b.data(); }

  /* ── what might come next ── */
  { const b = window.Kit.build().at(0, 0, 1200); b.part(70).box(-7, -.12, -2.6, 14, .1, 5.2, HUE.dark); boxes.guess = b.data(); }
  const SAY = [['Once upon a', ['Once', 'upon', 'a'], ['time', 96], ['dream', 2], ['hill', 1], ['Tuesday', .4]], ['Actions speak louder than', ['Actions', 'speak', 'louder than'], ['words', 97], ['ever', 1.5], ['promises', .8], ['trumpets', .3]], ['The early bird catches the', ['early bird', 'catches', 'the'], ['worm', 95], ['bus', 2], ['cold', 1], ['cat', .5]]];
  let pick = SAY[0]; const bars = window.Kit.moving(4), chance = (t, s) => { const g = s.grow == null ? 1 : s.grow; bars.start(); for (let i = 0; i < 4; i++) bars.put(-5.6 + i * 3, 0, 1199, 2, Math.max(.06, pick[2 + i][1] / 100 * 5 * g), 2, i ? HUE.azure : HUE.orange, 4, 71 + (i ? 1 : 0) - 0, .3); return bars.end(); };
  for (let i = 0; i < 4; i++) labels['g' + i] = { name: `${pick[2 + i][0]} ${pick[2 + i][1]}%`, at: [-4.8 + i * 3, i ? .6 : 5.1, 1200] };

  const kit = window.Kit.page({
    boxes, labels, live: { rows, numbers, layers, chance }, start: { gap: .5 },
    worlds: {
      pkg: { show: ['pkg'], fine: .07, ground: { y: -.52, at: [22, 0, 36, 11], col: [.06, .07, .5, .16] }, draw(s, t, { L, h1: h }) { [0, 44].forEach((x0, q) => { for (let j = 0; j < 90; j++) { const side = j % 2 ? 1 : -1, z = (h(j) - .5) * (q ? 9.6 : 10.6), f = (h(j * 3) + t * (.5 + h(j * 5))) % 1, a = q ? 5.6 : 7.2, b = q ? 3.6 : 5, x = lerp(a, b, f) * side; L([x0 + x, 1.15 - f * .5, z], [x0 + x - side * .5, 1.12 - f * .5, z], .03, j % 3 ? [.6, 1, .25] : [1, .6, .3], 1.3 * Math.sin(f * Math.PI) * (s.stream == null ? .7 : s.stream)); } }); } },
      words: { show: ['words'], live: ['rows'], ground: { y: -.13, at: [0, 200, 8.4, 4] }, draw(s, t, { L, h1: h }) { const m = s.mixing || 0; if (m > .02) for (let j = 0; j < 54; j++) { const from = j % 3, i = Math.floor(h(j) * 40), f = (h(j * 7) + t * .55) % 1, z0 = 196.8 + from * 2, x = -7.95 + i * .405, y = v => .5 + Math.sin(v * Math.PI) * (2.2 - from * .4), z = v => lerp(z0, 202.6, v), g = Math.min(1, f + .07); L([x, y(f), z(f)], [x, y(g), z(g)], .035, COL[from].map(v => v * 1.3 + .1), 1.8 * m * Math.sin(f * Math.PI)); } } },
      grid: { show: ['grid'], live: ['numbers'], ground: { y: -.32, at: [0, 400, 6, 6] } },
      fp: { show: ['fp'], ground: { y: -.13, at: [0, 500, 8.6, 1.2] } },
      hbm: { show: ['hbm'], live: ['layers'], ground: { y: -.56, at: [4.5, 600, 8.5, 4] }, draw(s, t, { L, h1: h }) { const g = .2 + .62 * (s.gap || 0), top = g * 12.6; for (let i = 0; i < 24; i++) { const x = .12 + (i % 2) * .3, z = 597.5 + Math.floor(i / 2) * .47; L([x, -.2, z], [x, top, z], .03, HUE.copper, .5); const f = (h(i) + t * .45) % 1, up = i % 5 ? 1 - f : f; L([x, up * top, z], [x, up * top + .35, z], .06, i % 5 ? [.7, 1, .3] : [1, .7, .35], 2); } for (let i = 0; i < 34; i++) { const z = 596.63 + i * .2, f = (h(i * 3) + t * (.6 + .4 * h(i))) % 1, x = lerp(-2, 8.6, f); L([x, -.26, z], [x + .6, -.26, z], .04, [.7, 1, .3], 1.5 * Math.sin(f * Math.PI)); } } },
      hall: { show: ['hall'], ground: { y: -.32, at: [0, 898, 26, 20] }, draw(s, t, { L, h1: h }) { const k = s.net == null ? 1 : s.net; for (let j = 0; j < 90; j++) { const r = Math.floor(h(j) * 6), c = Math.floor(h(j * 3) * 13), x = -20.9 + c * 3.1, z = 883.3 + r * 6, f = (h(j * 7) + t * .8) % 1; if (j % 3) L([x + f * 3.1, 6.15 + Math.sin(f * Math.PI) * .5, z], [x + Math.min(1, f + .16) * 3.1, 6.15 + Math.sin(Math.min(1, f + .16) * Math.PI) * .5, z], .06, [1, .65, .3], 1.4 * k); else if (r < 5) L([x, 6.15 + Math.sin(f * Math.PI), z + f * 6], [x, 6.15 + Math.sin(Math.min(1, f + .1) * Math.PI), z + Math.min(1, f + .1) * 6], .06, [.5, .7, 1], 1.4 * k); } const w = s.water || 0; if (w > .02) for (let i = 0; i < 36; i++) { const y = .26 + (i % 18) * .31, f = (h(i) + t * .5) % 1, cold = i < 18, x = cold ? lerp(-2.2, -.2, f) : lerp(1.8, 3.9, f); L([x, y, 914.75], [x + .4, y, 914.75], .07, cold ? [.2, .6, 1.6] : [1.6, .35, .1], 1.6 * w * Math.sin(f * Math.PI)); } } },
      guess: { show: ['guess'], live: ['chance'], ground: { y: -.13, at: [0, 1200, 7, 2.6] } }
    },
    views: {
      pkg: { w: 'pkg', at: [0, .2, 0], r: 11.5, az: -20, el: 42, hero: { k: .92, at: [1, 0, 1], sayEl: 24 }, say: { at: [22, 0, 0], r: 26, k: .8 }, ans: { at: [22, 0, 0], r: 26, k: .7 }, back: { at: [22, 0, 0], r: 26, el: 34 }, set: { stream: 1 } },
      words: { w: 'words', at: [0, .4, 200], r: 7.2, az: -20, el: 36, tags: ['w0', 'w1', 'w2'], set: { mixing: 0 } }, mix: { w: 'words', at: [0, .6, 200.4], r: 7.2, az: 18, el: 34, tags: ['w3'], set: u => ({ mixing: ez((u + .9) / 1.2) }) },
      grid: { w: 'grid', at: [0, 0, 400], r: 6.6, az: -28, el: 42 }, cell: { w: 'grid', at: [gx(3), .2, gz(3)], r: 1.15, az: -24, el: 44, tags: ['cIn', 'cW', 'cS'], pulseR: .7 },
      fp: { w: 'fp', at: [0, 1, 500], r: 7, az: -10, el: 16, tags: ['f32', 'f4'] },
      gpu: { w: 'pkg', at: [0, .3, 0], r: 8.6, az: 16, el: 46, lit: [1, 3], base: .4, tags: ['gDie', 'gHbm', 'gIo'] }, tpu: { w: 'pkg', at: [44, .3, 0], r: 8.6, az: -16, el: 46, lit: [11, 13], base: .4, tags: ['tGrid', 'tHbm'] },
      hbm: { w: 'hbm', at: [0, 4.2, 600], r: 5.6, az: -30, el: 18, tags: ['hT', 'hB'], set: u => ({ gap: ez((u + 1) / 1.1) }), say: { at: [2, 1.4, 600], r: 7, set: { gap: .12 } }, ans: { at: [2, 1.4, 600], r: 7, set: { gap: .02 } } }, inter: { w: 'hbm', at: [4, .4, 600], r: 7.4, az: 22, el: 30, tags: ['hC', 'hW'], set: { gap: .04 } }, wall: { w: 'hbm', at: [6, .4, 600], r: 7, az: -12, el: 40, lit: [50, 51, 53], base: .4, set: { gap: 0 } },
      rack: { w: 'hall', at: [.8, 3, 913.6], r: 4.4, az: -26, el: 12, lit: [61], base: .3, set: { net: .3 } }, hall: { w: 'hall', at: [0, 1.5, 898], r: 21, az: 22, el: 30, nod: 4, set: { net: 1.4 }, say: { sayEl: 20, k: .9 } }, cool: { w: 'hall', at: [.8, 3, 913.8], r: 4.4, az: 18, el: 10, lit: [61], base: .22, set: { net: .2, water: 1 } },
      guess: { w: 'guess', at: [0, 1.6, 1200], r: 6.4, az: -16, el: 20, tags: ['g0', 'g1', 'g2', 'g3'], set: u => ({ grow: ez((u + 1.2) / 1.1) }), say: { set: { grow: .02 } }, ans: { set: { grow: 1 } } }
    }
  });
  const $$ = window.Journey.$$, tag = (k, t) => { const e = kit.env.tags && kit.env.tags[k]; if (e) { e.textContent = t; e.wide = e.offsetWidth; } };
  $$('[data-pick]').forEach(b => b.addEventListener('click', () => { pick = SAY[+b.dataset.pick]; $$('[data-pick]').forEach(q => q.setAttribute('aria-pressed', String(q === b))); pick[1].forEach((w, i) => tag('w' + i, w)); for (let i = 0; i < 4; i++) tag('g' + i, `${pick[2 + i][0]} ${pick[2 + i][1]}%`); kit.burst(); kit.swap('.sentence', pick[0]); kit.swap('.word', pick[2][0] + '.'); }));
})();
