/* A city on your thumbnail: where the camera stands at every stop, and what is lit there.
   The one moving light is the reader's keypress. It writes the big questions, then walks round the district that answers them. */
(function () {
  'use strict';
  const { $, $$ } = window.Journey, V = window.Stage.V, C = window.CITY, { M6, RY, IN } = C, PARTS = window.Stage.PARTS;
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ez = t => { t = cl(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
  const NIGHT = [.0016, .0016, .0058], INK = [.62, .63, .72], PEACH = [1, .7, .42];
  const HEAT = new Float32Array(PARTS).fill(.1); Object.entries({ 1: 1, 2: .35, 3: .85, 4: .5, 5: .2, 6: .45, 7: .15, 8: .2, 9: .3, 10: .72, 11: .3, 12: .3, 13: .35, 14: .4 }).forEach(([k, v]) => { HEAT[k] = v; }); HEAT[0] = 0; HEAT[30] = .04;

  /* ── what each district of the M6 is for, in one line ── */
  const JOBS = { super: 'The two fastest cores, for hard jobs that cannot be split up.', perf: 'Four middle-sized cores, for work that can be shared.', eff: 'Six small cores that sip power and handle the little things.', l2: 'Copies of whatever the big cores used a moment ago.', eff2: 'The same, for the small cores.', slc: 'One last stop before the long trip to main memory, open to everyone.', ne: 'Multiplies and adds, for anything with AI in it.', gpu: 'Millions of easy sums at once: everything you see on the screen.', media: 'Packs and unpacks video.', secure: 'Keeps your keys and your fingerprint behind a wall.', display: 'Sends the finished picture to the screen, on time.', camera: 'Turns the noise from a camera into a picture.', io: 'The harbour: USB, drives and wireless come in here.', mem: 'Runs the traffic to and from main memory.' };

  /* names that hang over things */
  const mid = (r, y = .5) => [r[0] + r[2] / 2, y, r[1] + r[3] / 2], bounds = rs => { const x0 = Math.min(...rs.map(r => r[0])), z0 = Math.min(...rs.map(r => r[1])), x1 = Math.max(...rs.map(r => r[0] + r[2])), z1 = Math.max(...rs.map(r => r[1] + r[3])); return [x0, z0, x1 - x0, z1 - z0]; };
  const labels = {}; for (const k in M6.parts) labels[k] = { name: M6.parts[k].name, at: mid(k === 'mem' || k === 'dram' ? M6.parts[k].rects[1] : bounds(M6.parts[k].rects)) };
  const b0 = RY.ccd, at = (b, x, z, y = .5) => [b.x + x * b.w, y, b.z + z * b.d];
  Object.assign(labels, { rCore: { name: 'One core', at: at(b0, .1, .48) }, rL2: { name: 'Its L2 cache', at: at(b0, .245, .68) }, rL3: { name: 'L3 cache, shared', at: at(b0, .42, .4) }, rCores: { name: 'Four more cores', at: at(b0, .9, .5) }, rLink: { name: 'The link', at: at(b0, .3, .07) }, rMem: { name: 'Memory controllers', at: at(RY.iod, .93, .4) }, rIo: { name: 'Ports', at: at(RY.iod, .3, .07) }, rGpu: { name: 'Small GPU, somewhere here', at: at(RY.iod, .45, .5) }, rCcd: { name: 'Eight cores', at: at(b0, .4, .6, .7) }, rIod: { name: 'Ports, memory, the rest', at: at(RY.iod, .5, .1, .7) }, rRoom: { name: 'Room for eight more', at: [RY.board.x + 9.5, .1, RY.ccd.z + 5.5] },
    inC: { name: 'Cores', at: [IN.at[0] + 4.3, .5, IN.at[1] + 5] }, inS: { name: 'Memory, video, AI', at: [IN.at[0] + 12.4, .5, IN.at[1] + 6] }, inG: { name: 'Graphics', at: [IN.at[0] + 4.3, .5, IN.at[1] + 15] }, inP: { name: 'Ports', at: [IN.at[0] + 17.3, .5, IN.at[1] + 3] },
    sF: { name: 'Fetch', at: [C.CX - 9, 1.1, C.CZ - 2.4] }, sD: { name: 'Decode', at: [C.CX - 4.6, 1.1, C.CZ - 2.4] }, sW: { name: 'Scheduler', at: [C.CX, 1.1, C.CZ - 3.2] }, sA: { name: 'ALUs', at: [C.CX + 6, 1.4, C.CZ - 1] }, sL: { name: 'Load and store', at: [C.CX + 6, 1.1, C.CZ + 2.6] }, sR: { name: 'Retire', at: [C.CX + 10, 1.1, C.CZ - 2.4] },
    gG: { name: 'Gate', at: [C.GX, 4.7, C.GZ] }, gIn: { name: 'In', at: [C.GX - 2.7, 4.7, C.GZ] }, gOut: { name: 'Out', at: [C.GX + 2.7, 4.7, C.GZ] }, gS: { name: 'Silicon sheets', at: [C.GX + 1.3, 2.2, C.GZ + .8] } });

  /* ── the light walks round the streets of whatever is being looked at ── */
  const loop = (r, s, y, g = .05) => { const [x, z, w, d] = [r[0] - g, r[1] - g, r[2] + g * 2, r[3] + g * 2], L = 2 * (w + d); s = ((s % L) + L) % L; if (s < w) return [x + s, y, z + d]; s -= w; if (s < d) return [x + w, y, z + d - s]; s -= d; if (s < w) return [x + w - s, y, z]; return [x, y, z + s - w]; };
  const lights = (base, ids, k = 1.9) => { const l = new Float32Array(PARTS).fill(base); ids.forEach(i => { l[i] = k; }); return l; };
  const idsOf = p => p.ids || [p.id];
  const BASE = () => ({ scene: 'table', expo: 1, amb: .62, lidY: 900, roofY: 900, rise: 1, heatK: 0, wave: 0, upTo: 12, sheet: 0, flow: .25, link: .25, crowd: 0, crowdOf: '', probe: 0, gateOn: 0, scrim: [0, 0], fog: 1.1, tags: {}, pulseK: 1, sh: [0, 0] });

  /* one district, looked at from the side of the window that is free */
  function look(env, parts, u, time, kind, o = {}) {
    const P = parts, rs = P.flatMap(p => o.only ? [p.rects[0]] : p.rects), b = bounds(rs), r = Math.hypot(b[2], b[3]) / 2, say = kind === 'say', ans = kind === 'ans', c = [b[0] + b[2] / 2, .15, b[1] + b[3] / 2];
    const sh = say || ans ? [env.tall ? 0 : .12, env.tall ? -.3 : -.42] : env.tall ? [0, .5] : [.36, .02], R = Math.max(r, o.min || .9), az = (o.az || 0) + u * (o.turn || 9), el = say ? 24 : ans ? 20 : (o.el || 40) + u * 3;
    const s = { ...BASE(), ...env.stand(c, R, { az, el, k: (o.k || 1) * (say ? 1.42 : ans ? 1.6 : env.tall ? 1.28 : 1.12) * (1 - u * .05), sh, share: say || ans ? .8 : env.tall ? .9 : .52 }) }; s.sh = sh;
    s.lit = lights(o.base == null ? (say ? .3 : .26) : o.base, P.flatMap(idsOf), say ? 1.5 : 2); s.lit[70] = .5; s.pulse = loop(rs[Math.floor(time * .22) % rs.length], time * (.5 + R * .35), .42 + R * .03, .04 + R * .01); s.pulseR = cl(R * .55, .55, 3); s.scrim = say || ans ? [0, 0] : env.tall ? [0, 0] : [.86, 0]; return s;
  }
  const M = (keys, o) => (env, u, t, kind) => look(env, [].concat(keys).map(k => M6.parts[k]), u, t, kind, o), Rz = (keys, o) => (env, u, t, kind) => { const s = look(env, [].concat(keys).map(k => RY.parts[k]), u, t, kind, { base: .34, ...o }); s.tags = (o && o.tags) || {}; return s; };
  const all = () => new Float32Array(PARTS).fill(1);

  const far = (target, r, o) => (env, u, t) => { const s = { ...BASE(), ...env.stand(target, r, { sx: env.tall ? 0 : .36, sy: env.tall ? .48 : 0, share: env.tall ? .86 : .52, ...o, az: (o.az || 0) + u * (o.turn == null ? 8 : o.turn), el: o.el + u * (o.nod || 0) }) }; s.lit = all(); s.lit[70] = o.board || .7; s.lit[71] = .9; s.scrim = env.tall ? [0, 0] : [.86, 0]; s.pulse = V.add(target, [Math.cos(t * .5) * r * .5, r * .18 + .4, Math.sin(t * .5) * r * .4]); s.pulseR = r * .4; Object.assign(s, typeof o.set === 'function' ? o.set(u, env, t) : o.set || {}); return s; };
  const BOARD = [RY.board.x + 20, 0, RY.board.z + 20], CCD = [RY.ccd.x + 5.25, .1, RY.ccd.z + 3.39], M6C = [6.4, .1, 5.53], CORE = [C.CX, 0, C.CZ], WIRE = [C.WX, 0, C.WZ], GATE = [C.GX, 1.4, C.GZ], INC = [IN.at[0] + 9.2, .1, IN.at[1] + 8.2];
  const small = (scene, target, r, o) => (env, u, t, kind) => { const s = far(target, r, o)(env, u, t); s.scene = scene; if (scene === 'core') s.amb = .34; s.fog = o.fog || .6; if (kind === 'say') s.scrim = [0, 0]; else if (scene === 'wires' && !env.tall) s.scrim = [.95, 0]; return s; };
  const SAY = { sx: .1, sy: -.42, share: .8 };

  const VIEWS = {
    hero: (env, u, t) => { const s = { ...BASE(), ...env.stand([CCD[0] + .4, .2, CCD[2] - .3], 4.6, { az: -26 + u * 16 + Math.sin(t * .08) * 3, el: env.tall ? 30 : 21 + u * 5, k: (env.tall ? 1.1 : .92) - u * .08, sx: env.tall ? 0 : .3, sy: env.tall ? .04 : -.22, share: .8 }) }; s.lit = lights(1.15, [61, 62, 63, 64], .42); s.lit[70] = .1; s.amb = .75; s.pulse = loop([b0.x + .2, b0.z + 1.3, 10, 4.1], t * 2.2, .75); s.pulseR = 1.5; s.flow = .5; s.link = 1; return s; },
    lid: far(BOARD, 21, { az: 18, el: 48, set: { lidY: .55, rise: .02 }, k: 1.05 }),
    lidsay: (env, u, t) => { const s = far([BOARD[0], 0, BOARD[2] + 2], 21, { az: 14, el: 30, ...SAY, sx: env.tall ? 0 : .1, k: 1.25, set: { lidY: .55, rise: .02 } })(env, u, t); s.scrim = [0, 0]; return s; },
    lidup: far(BOARD, 21, { az: 10, el: 56, k: 1.02, set: u => ({ lidY: .55 + 8 * ez((u + .1) / 1.2), rise: .02 }) }),
    board: far(BOARD, 21, { az: 2, el: 70, k: .98, board: 1.3, set: { lidY: 130, roofY: .1, rise: .02, tags: { rCcd: 1, rIod: 1, rRoom: 1 } } }),
    roof: far(CCD, 5.6, { az: -8, el: 56, set: u => ({ lidY: 130, roofY: .1 + 1.3 * ez((u - .2) / 1), rise: .02, pulseR: 1.4 }) }),
    rise: far(CCD, 5.6, { az: -16, el: 46, nod: -9, set: u => ({ lidY: 130, roofY: 40, rise: ez((u + .7) / 1.2), pulseR: 1.6 }) }),
    ccdmap: far(CCD, 5.6, { az: 0, el: 66, turn: 5, set: { lidY: 130, roofY: 60, tags: { rCore: 1, rL2: 1, rL3: 1, rCores: 1, rLink: 1 }, amb: .85, pulseR: 1 } }),
    m6say: (env, u, t) => { const s = far([6.4, 0, 6], 8.4, { az: 24, el: 25, ...SAY, sx: env.tall ? 0 : .12, k: 1.12 })(env, u, t); s.scrim = [0, 0]; s.flow = .7; return s; },
    m6: far([7.2, 0, 5.5], 8.6, { az: -18, el: 42, set: { flow: .7 } }),
    m6map: (env, u, t) => {
      const order = ['io', 'eff', 'mem', 'l2', 'slc', 'super', 'perf', 'gpu', 'ne', 'media', 'secure', 'camera', 'display'], n = order.length, p = cl((u + 1) / 2) * (n - .01), i = Math.floor(p), hit = env.hit || order[i];
      const s = { ...BASE(), ...env.stand([6.4, 0, 5.6], 8.4, { az: u * 5, el: 68, k: env.tall ? 1.02 : 1.0, sx: 0, sy: env.tall ? .16 : .06, share: env.tall ? .98 : .8 }) }; s.lit = lights(.5, idsOf(M6.parts[hit]), 2.3); s.flow = .35; s.tags = {}; order.forEach((k, j) => { s.tags[k] = k === hit ? 1 : 0; }); s.tags.eff2 = hit === 'eff2' ? 1 : 0; const r = M6.parts[hit].rects; s.pulse = loop(r[Math.floor(t * .5) % r.length], t * 2, .7); s.pulseR = 1; s.scrim = [0, .55]; s.probe = 1; env.shown = hit; return s;
    },
    io: M('io', { az: 8, el: 34, k: .8 }), eff: M(['eff', 'eff2'], { az: -14, el: 44, min: 1.9 }), mem: (env, u, t, kind) => { const s = look(env, [{ ids: [14], rects: [M6.parts.mem.rects[10], M6.parts.mem.rects[13]] }], u, t, kind, { az: 38, el: 34, k: 1.05 }); s.lit[30] = .7; s.memory = 1; return s; },
    dram: (env, u, t) => { const s = look(env, [{ ids: [14, 30], rects: [[2, 0, 24, 12.5]] }], u, t, 'block', { az: 14, el: 44, base: .55 }); s.pulse = [13.8 + Math.sin(t * 1.3) * 1.6, .7, 5.5 + Math.sin(t * .5) * 3]; s.pulseR = 1.6; s.memory = 1.4; s.tags = { dram: 1 }; return s; },
    l2: M('l2', { az: -20, el: 42, min: 1.9 }), slc: M('slc', { az: 12, el: 38, k: .95 }),
    super: M(['super', 'l2', 'perf'], { az: -16, el: 42, k: 1 }), gpu: (env, u, t, kind) => { const s = M('gpu', { az: 12, el: 40, k: .92 })(env, u, t, kind); s.crowd = kind === 'say' ? .5 : 1; s.crowdOf = 'gpu'; return s; },
    ne: (env, u, t, kind) => { const s = M('ne', { az: 20, el: 42 })(env, u, t, kind); s.crowd = kind === 'say' ? .5 : 1; s.crowdOf = 'ne'; return s; },
    spec: M(['media', 'secure', 'camera', 'display'], { az: -20, el: 40 }), media: M('media', { az: -16, el: 40, min: 1.7 }), secure: M('secure', { az: 18, el: 38, min: 1.1 }), camera: M('camera', { az: 26, el: 40, min: 1.6 }), display: M('display', { az: -24, el: 38, min: 1.6 }),
    roads: (env, u, t, kind) => { const s = far([6.4, 0, 5.6], 7.4, kind === 'say' ? { az: 10, el: 25, ...SAY, sx: env.tall ? 0 : .12, k: 1.45 } : { az: -10, el: 52 })(env, u, t); s.lit = lights(.34, []); s.flow = 2.6; s.memory = .8; s.pulse = ROAD(t * 3.2); s.pulseR = 1.2; if (kind === 'say') s.scrim = [0, 0]; return s; },
    'ry:io': Rz('io', { az: 6, el: 42, k: .82, tags: { rIo: 1 } }), 'ry:cores': Rz('cores', { az: 10, el: 52, k: .95, base: .5 }), 'ry:mem': Rz('mem', { az: 34, el: 40, k: .85, tags: { rMem: 1 } }), 'ry:l3': Rz('l3', { az: -14, el: 48, tags: { rL3: 1 } }), 'ry:core': Rz('core', { az: -14, el: 46, k: 1.02 }), 'ry:mid': Rz('mid', { az: 10, el: 48, tags: { rGpu: 1 } }),
    'ry:link': (env, u, t) => { const s = Rz('link', { az: 30, el: 34, k: .95, base: .5 })(env, u, t, 'block'); s.link = 3; s.tags = { rLink: 1 }; const f = (t * .5) % 2, g = f < 1 ? ez(f) : ez(2 - f); s.pulse = [RY.ccd.x + 1.7, .5 + Math.sin(g * Math.PI) * .5, lerp(RY.ccd.z + .7, RY.iod.z + 9.4, g)]; return s; },
    corein: (env, u, t, kind) => small('core', CORE, 8.2, { az: 14, el: 26, ...SAY, sx: env.tall ? 0 : .08, k: kind === 'ans' ? 1.15 : 1, fog: .5, set: { tags: {} } })(env, u, t, 'say'),
    dive: (env, u, t) => { const s = VIEWS.m6say(env, u, t); s.cam = V.mix(s.cam, s.look, cl(u * .12, 0, .3)); return s; },
    wtop: small('wires', [WIRE[0], 3.6, WIRE[2]], 5.6, { az: 32, el: 34, set: { upTo: 13 } }), wmid: small('wires', [WIRE[0], 2, WIRE[2]], 3.4, { az: 38, el: 34, set: u => ({ upTo: lerp(9.2, 6.2, ez((u + 1) / 2)) }) }), wlow: small('wires', [WIRE[0], .1, WIRE[2]], 1.5, { az: 30, el: 40, set: { upTo: 1.2, pulseR: .7 } }),
    gate: small('gate', GATE, 4.1, { az: 28, el: 20, turn: 16, set: (u, env, t) => ({ gateOn: (t % 5) < 3 ? ez((t % 5) * 4) : 1 - ez(((t % 5) - 3) * 4), pulseR: 2, tags: { gG: 1, gIn: 1, gOut: 1, gS: .8 } }) }),
    wphoto: (env, u, t) => { const s = small('wires', [WIRE[0], 1, WIRE[2]], 5, { az: 50, el: 30, sx: 0, share: .9, set: { upTo: 3 } })(env, u, t); s.expo = .2; s.scrim = [0, 0]; return s; },
    print: (env, u, t) => { const s = small('wires', [WIRE[0], .6, WIRE[2]], 5.4, { az: 26, el: 25, ...SAY, sx: env.tall ? 0 : .1, k: 1.3, set: { upTo: 1, sheet: .6 } })(env, u, t, 'say'); return s; },
    print1: small('wires', [WIRE[0], .5, WIRE[2]], 5.4, { az: 30, el: 38, set: u => ({ upTo: 1 + 2 * ez((u + .3) / 1.3), sheet: 1 }) }), print2: small('wires', [WIRE[0], 2, WIRE[2]], 5.6, { az: 40, el: 32, set: u => ({ upTo: lerp(3, 12.8, cl((u + 1) / 1.9)), sheet: 1 }) }),
    need: (env, u, t, kind) => { const s = VIEWS.m6say(env, u, t); s.k = 1; if (kind === 'ans') { s.lit = lights(.12, [4]); s.flow = .1; s.heatK = 0; } return s; },
    power: far(CCD, 5.6, { az: -12, el: 52, set: (u, env, t) => ({ roofY: .62, pulseR: 2.2, amb: .9, pads: 1 }) }), clock: far([6.4, 0, 5.6], 8.2, { az: 6, el: 48, set: { wave: 1, amb: .4, flow: .2 } }), heat: far([6.4, 0, 5.6], 8.2, { az: -10, el: 50, set: u => ({ heatK: ez((u + 1) * 2) * (1 - ez((u - .35) * 2) * .75), flow: .1, lit: lights(lerp(1, .16, ez((u - .35) * 2)), [4]) }) }),
    cmp: (env, u, t, kind) => { const P = { m6: [[10, 0, 5.6], 15, { m6: 0 }], ry: [BOARD, 20, { rCcd: 1, rIod: 1, rRoom: 1 }], in: [INC, 15, { inC: 1, inS: 1, inG: 1, inP: 1 }] }; if (P[kind]) { const s = far(P[kind][0], P[kind][1], { az: -10, el: 54, k: .96, board: 1 })(env, u, t); s.tags = P[kind][2]; return s; } const s = far([66, 0, 6], kind === 'all' ? 74 : 62, { az: 0, turn: 6, el: 42, k: env.tall ? 1.15 : .74, sx: 0, sy: kind === 'all' ? .3 : -.4, share: .95 })(env, u, t); s.scrim = [0, 0]; s.pulse = [66 + Math.sin(t * .3) * 60, 4, 8]; s.pulseR = 9; s.expo = kind === 'all' ? .24 : 1.2; s.fog = .3; return s; },
    end: (env, u, t) => { const s = far([6.4, 0, 5.6], 8.4, { az: -30, turn: 26, el: 34, sx: 0, sy: 0, share: .95, k: .9 })(env, u, t); s.expo = .42; s.scrim = [0, 0]; s.flow = 1; return s; },
    end2: (env, u, t) => { const s = VIEWS.end(env, 1, t); s.expo = .22; return s; }
  };
  ['fetch', 'decode', 'wait', 'work', 'retire'].forEach((k, i) => { VIEWS[k] = small('core', [C.CX + C.ST[k], .3, C.CZ], [3.4, 3.2, 3.8, 4.2, 3.6][i], { az: [-24, -14, 8, 18, 30][i], el: 38, turn: 10, fog: .9, set: { tags: [{ sF: 1 }, { sD: 1 }, { sW: 1 }, { sA: 1, sL: 1 }, { sR: 1 }][i] } }); });
  const view = (name, u, time, env) => { let [k, kind] = name.split(':'); if (k === 'ry') { k = name; kind = 'block'; } return VIEWS[k](env, u, time, kind || 'block'); };

  /* ── roads ── */
  const H = [4.425, 5.825, 9.675], X = [1.05, 8.15, 9.56, 11.75], roads = [...H.map(z => [[.98, z], [11.8, z]]), [[X[0], .3], [X[0], 10.8]], [[X[1], .3], [X[1], 5.82]], [[X[2], 5.82], [X[2], 9.7]], [[X[3], .3], [X[3], 10.8]], [[2.68, .3], [2.68, 4.4]], [[4.05, .3], [4.05, 4.4]], [[5.87, .3], [5.87, 4.4]]];
  const TRIP = [[X[0], 9.675], [X[0], 5.825], [X[1], 5.825], [X[1], 4.425], [4.05, 4.425], [4.05, .4], [4.05, 4.425], [X[1], 4.425], [X[1], 5.825], [X[2], 5.825], [X[2], 9.675], [X[0], 9.675]], along = (P, s) => { let L = 0; const seg = []; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(l); L += l; } s = ((s % L) + L) % L; let i = 0; while (s > seg[i]) s -= seg[i++]; const f = s / seg[i]; return [lerp(P[i][0], P[i + 1][0], f), lerp(P[i][1], P[i + 1][1], f)]; };
  const ROAD = s => { const [x, z] = along(TRIP, s); return [x, .32, z]; };
  const h1 = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

  /* ── instructions on their way through a core: in by eights, out in the same order, anything goes in between ── */
  const PER = 18, NI = PER * 8, INS = (() => { const L = []; let r = 0; for (let i = 0; i < NI * 3; i++) { const f = Math.floor(i / 8), k = i % NI, mem = h1(k + 3) > .87, w = f + 4.4 + (mem ? 3.4 + 1.6 * h1(k * 3) : 1.7 * h1(k * 7)), e = w + 1.3; r = Math.max(e + .4, r); L.push({ f, lane: i % 8, mem, w, e, r: r + (i % 8) * .02, slot: (Math.floor(i / 8)) % 6, hue: Math.floor(k / 8) % 6, unit: Math.floor(h1(k * 11) * (mem ? 2 : 6)) + (mem ? 6 : 0) }); } return L.slice(NI, NI * 2).map(o => ({ ...o, f: o.f - PER, w: o.w - PER, e: o.e - PER, r: o.r - PER })); })();
  const HUES = [[.06, .1, 1], [.02, .5, .75], [.2, .75, .12], [.95, .65, .08], [1, .22, .06], [.6, .12, .9]], cubes = new Float32Array(NI * 14);
  function instructions(S, time) {
    const T = (time / .62) % PER; INS.forEach((o, i) => {
      let a = T - o.f; a = ((a % PER) + PER) % PER; const life = [[0, -10.9, -2.1 + o.lane * .54, 0], [.6, -8.6, -2.1 + o.lane * .54, 0], [2, -4.8, -2.1 + o.lane * .54, 0], [3.4, -2 + o.slot * .7 + .1, -2.75 + o.lane * .72, .05], [o.w - o.f, 4.7, -3.08 + o.unit * .8, .12], [o.e - o.f, 6.9, -3.08 + o.unit * .8, .1], [o.r - o.f, 10, -2.1 + o.lane * .54, 0], [o.r - o.f + 1.6, 12.6, -2.1 + o.lane * .54, 0]];
      let k = 0; while (k < life.length - 1 && a >= life[k + 1][0]) k++; let p, vis = 1; if (k === life.length - 1) { p = life[k]; vis = cl(1 - (a - p[0]) * 2); } else { const A = life[k], B = life[k + 1], go = Math.min(.7, B[0] - A[0]), f = ez((a - (B[0] - go)) / go); p = [0, lerp(A[1], B[1], f), lerp(A[2], B[2], f), lerp(A[3], B[3], f) + Math.sin(f * Math.PI) * .35]; vis = Math.min(1, a * 3); }
      const s = .3 * vis, wait = o.mem && a > 4 && a < o.w - o.f, c = wait ? [.95, .85, .8] : HUES[o.hue], g = wait ? .9 + .3 * Math.sin(time * 6 + i) : 1.15; cubes.set([C.CX + p[1] + .1, p[3] + .02, C.CZ + p[2] + .05, s, s, s, c[0] * g, c[1] * g, c[2] * g, 5, .5, 29, 0, 0], i * 14);
    }); S.boxes('ins', cubes, true);
  }

  /* ── one frame ── */
  let tail = [], lastScene = '', burst = -9; const list = [];
  function scene(s, env) {
    const time = env.time, lines = [], dots = [], L = (a, b, w, c, k) => lines.push(...a, ...b, w, c[0] * k, c[1] * k, c[2] * k), D = (p, r, c, k) => dots.push(...p, r, c[0] * k, c[1] * k, c[2] * k), dist = V.len(V.sub(s.cam, s.look)); list.length = 0; 
    const near = (x, z, r) => ez(1.6 - (Math.hypot(x - s.look[0], z - s.look[2]) - r) / dist * 2.6); let ground = null; const wv = (time * 7) % 22;
    if (s.scene === 'table') {
      const m = near(10, 5.5, 16), r = near(BOARD[0], BOARD[2], 24), n = near(INC[0], INC[2], 20);
      if (m) list.push({ id: 'm6', fine: .042, fade: m }); if (n) list.push({ id: 'intel', fine: .05, fade: n });
      if (r) { const rect = b => [b.x, b.z, b.w, b.d]; list.push({ id: 'table', photo: 'board', rect: rect(RY.board), gain: .9 }, { id: 'slab' }, { id: 'ccd', photo: 'ccd', rect: rect(RY.ccd), rise: Math.max(s.rise, .02), gain: 1.7 }, { id: 'iod', photo: 'iod', rect: rect(RY.iod), rise: Math.max(s.rise, .02), gain: 1.25 }); if (s.lidY < 120) list.push({ id: 'lid', photo: 'lid', rect: rect(RY.board), off: [0, s.lidY, 0], gain: .8 }); if (s.roofY < 34) list.push({ id: 'roof', photo: 'roof', rect: rect(RY.ccd), off: [0, s.roofY, 0], gain: 1 }); list.forEach(g => { if (g.fade == null) g.fade = r; }); }
      ground = { y: -.55, pools: [{ at: [6.4, 5.5, 6.4, 5.5], col: [.1, .12, .9, .35] }, { at: [BOARD[0], BOARD[2], 20, 20], col: [.05, .22, .5, .3] }, { at: [INC[0], INC[2], 14, 14], col: [.08, .1, .6, .25] }] };
      if (m) {
        const k = s.flow * m; roads.forEach(([a, b], i) => { L([a[0], .03, a[1]], [b[0], .03, b[1]], .012, [1, .42, .16], .16 * Math.min(k, 1.5)); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nn = Math.round(l * (1.2 + Math.min(k, 3) * 1.1)); for (let j = 0; j < nn; j++) { const dir = h1(i * 31 + j) > .5 ? 1 : -1, v = 1.1 + 1.6 * h1(i * 7 + j * 3), f = (h1(i * 13 + j * 5) + dir * time * v / l) % 1, g = f < 0 ? f + 1 : f, q = (g + .11 / l) % 1; if (q < g) continue; const o = dir * .022, dx = (b[1] - a[1]) / l * o, dz = (b[0] - a[0]) / l * o; L([lerp(a[0], b[0], g) + dx, .06, lerp(a[1], b[1], g) + dz], [lerp(a[0], b[0], q) + dx, .06, lerp(a[1], b[1], q) + dz], .012, dir > 0 ? [1, .6, .3] : [.5, .65, 1], Math.min(k, 2) * 1.1); } });
        const mk = (s.memory || 0) * m + .12 * k; if (mk > .05) for (let j = 0; j < 34; j++) { const z = .7 + (j % 17) * .6, dir = j > 16 ? 1 : -1, f = (h1(j) + time * (.5 + .4 * h1(j * 3))) % 1, x = dir > 0 ? lerp(12.6, 15.3, f) : lerp(15.3, 12.6, f); L([x, .1 + Math.sin(f * Math.PI) * .35, z], [x + dir * .22, .1 + Math.sin(cl(f + .08) * Math.PI) * .35, z], .02, dir > 0 ? [1, .7, .4] : [.7, .95, .3], mk * 1.2); }
        if (s.crowd > .02 && M6.parts[s.crowdOf]) { const P = M6.parts[s.crowdOf], cells = s.crowdOf === 'gpu' ? P.rects.slice(0, 12) : P.rects.slice(0, 16), n2 = env.lean ? 260 : 560; for (let j = 0; j < n2; j++) { const b = cells[j % cells.length], tick = Math.floor(time * 5 + h1(j) * 9), a = h1(j * 3.1 + tick), c = h1(j * 5.7 + tick * 1.3), f = (time * 5 + h1(j) * 9) % 1; D([b[0] + .08 + a * (b[2] - .16), .36, b[1] + .08 + c * (b[3] - .16)], .035, s.crowdOf === 'gpu' ? [1, .5, .2] : [.8, .5, 1], (1 - f) * 2.4 * s.crowd); } }
      }
      if (r && s.link > .1 && s.rise > .5) for (let j = 0; j < 44; j++) { const x = RY.ccd.x + .5 + (j % 22) * .27, dir = j > 21 ? 1 : -1, f = (h1(j * 1.7) + time * (.5 + .5 * h1(j))) % 1, za = RY.ccd.z + .1, zb = RY.iod.z + 9.6, g = dir > 0 ? f : 1 - f, g2 = cl(g + dir * .1), y = v => .14 + Math.sin(v * Math.PI) * .22; L([x, y(g), lerp(za, zb, g)], [x, y(g2), lerp(za, zb, g2)], .018, dir > 0 ? [1, .55, .25] : [.55, .65, 1], Math.min(s.link, 3) * .55 * Math.sin(f * Math.PI)); }
      if (s.pads > .02 && r) for (let j = 0; j < 90; j++) { const x = RY.ccd.x + .3 + h1(j) * 9.9, z = RY.ccd.z + .3 + h1(j * 2.3) * 6.1, f = (h1(j * 4.1) + time * .7) % 1; L([x, 3.6 - f * 3, z], [x, 3.9 - f * 3, z], .02, [1, .7, .35], 1.4 * s.pads * f); }
    } else if (s.scene === 'core') { instructions(env.S, time); list.push({ id: 'core', fine: .09 }, { id: 'ins' }); ground = { y: -.22, pools: [{ at: [C.CX, C.CZ, 10, 3], col: [.12, .1, .7, .35] }] }; const z = C.CZ; [[-7.4, -5.9], [-3.3, -2.2], [2.2, 3.6], [6.8, 8.4]].forEach(([a, b]) => { for (let j = 0; j < 8; j++) L([C.CX + a, -.1, z - 1.95 + j * .54], [C.CX + b, -.1, z - 1.95 + j * .54], .02, [1, .45, .2], .4); }); }
    else if (s.scene === 'wires') { list.push({ id: 'wires', upTo: s.upTo }); ground = { y: -.02, pools: [{ at: [C.WX, C.WZ, 5, 5], col: [.15, .12, .8, .4] }] }; if (s.upTo > 10) for (let j = 0; j < 25; j++) { const f = (h1(j) + time * .5) % 1, x = C.WX - 3.92 + (j % 5) * 2, zz = C.WZ - 3.92 + Math.floor(j / 5) * 2; L([x, C.TOP + 3 - f * 2.4, zz], [x, C.TOP + 3.4 - f * 2.4, zz], .05, [1, .7, .35], f); } }
    else if (s.scene === 'gate') { list.push({ id: 'gate', fine: .2 }); ground = { y: -.5, pools: [{ at: [C.GX, C.GZ, 5, 3], col: [.1, .14, .9, .4] }] }; const on = s.gateOn; for (let j = 0; j < 150; j++) { const h = C.SH[j % 3] + .24, f0 = h1(j * 1.9), f = (f0 + time * .35 * 1) % 1, zz = C.GZ - .7 + h1(j * 3.3) * 1.4, x = on > .5 ? lerp(-3.4, 3.4, f) : lerp(-3.4, -1.9, h1(j * 7) * .9 + .1 * Math.sin(time * 5 + j)); D([C.GX + x, h, zz], .1, [.6, .85, 1], on > .5 ? 3.4 : 1.4); } s.lit[36] = lerp(.35, 2.6, on); s.lit[35] = lerp(.6, 1.1, on); }
    /* the light, and the thread it leaves behind */
    if (s.scene !== lastScene) { tail = []; lastScene = s.scene; } const unit = s.writing ? dist * .05 : cl(dist * .03, .05, 1.4), P = s.pulse; if (!env.calm) { const l = tail[tail.length - 1]; if (!l || V.len(V.sub(l.p, P)) > unit * .12) tail.push({ p: P, t: time }); tail = tail.filter(o => time - o.t < .85 && time >= o.t); for (let i = 1; i < tail.length; i++) { const a = 1 - (time - tail[i].t) / .85; if (V.len(V.sub(tail[i].p, tail[i - 1].p)) < dist * .5) L(tail[i - 1].p, tail[i].p, dist * .0016, PEACH, 2.2 * a * a * s.pulseK); } }
    const pop = Math.max(0, 1 - (time - burst) / 1.1); D(P, dist * (s.writing ? .016 : .011) * (1 + pop * 2), PEACH, 5.5 * s.pulseK); D(P, dist * .05 * (1 + pop * 3), PEACH, .32 * s.pulseK);
    s.lit[29] = 1; const wave = s.wave > .01 ? [6.4, 5.5, wv * .6, s.wave * 1.6 * (1 - ez(wv / 16))] : pop > 0 && s.scene === 'table' ? [P[0], P[2], (time - burst) * 9, pop * 1.4] : [0, 0, 0, 0];
    return { cam: s.cam, look: s.look, near: dist * .02, far: s.scene === 'table' ? 420 : 160, night: NIGHT, fog: [dist * 1.12, s.fog / dist], amb: s.amb, lit: s.lit, heat: HEAT, heatK: s.heatK, wave, sheet: [s.scene === 'wires' ? C.WX - 6 + ((time * .55) % 1) * 12 : 0, C.STOREY[cl(Math.floor(s.upTo) - 1, 0, 9)] || 0, 3.5, s.sheet * 1.6], pulse: P, pulseCol: PEACH.map(v => v * s.pulseK * 1.5), pulseR: s.writing ? Math.max(s.pulseR, dist * .09) : s.pulseR, ground, show: list.slice(), lines, dots, ink: INK, exposure: 1.25 * s.expo, scrim: s.scrim, time };
  }

  /* ── the letter ── */
  let J = null; const cap = $('#press'), probe = $('#probe p');
  function press(ch) { ch = ch.toUpperCase(); $$('.letter').forEach(e => { e.textContent = ch; }); cap.setAttribute('aria-label', 'Press a letter. The one you pressed is ' + ch); cap.classList.add('down'); setTimeout(() => cap.classList.remove('down'), 140); if (J) { burst = J.env.time || 0; J.env.resign(); } }
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,summary')) return; if (/^\p{L}$/u.test(e.key)) press(e.key); });
  cap.addEventListener('click', () => { const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', now = $('.letter', cap).textContent; press(abc[(abc.indexOf(now) + 1) % 26]); });

  J = window.Journey({
    view, scene, labels,
    async load(S, step, env) {
      S.boxes('m6', C.m6); S.boxes('table', C.table); S.boxes('slab', C.slab); S.boxes('lid', C.lid); S.boxes('roof', C.roof); S.boxes('intel', C.intel); S.boxes('core', C.core); S.boxes('wires', C.wires); S.boxes('gate', C.gate); instructions(S, 0); page.S = S; step(.1);
      const bin = async (id, b, tall) => { const r = await fetch(id + (id === 'ccd' && env && env.lean ? '-small' : '') + '.bin'); if (!r.ok) throw new Error(id); S.boxes(id, C.decode(new Uint16Array(await r.arrayBuffer()), b, tall)); }; let n = 0; const tick = p => p.then(() => step(.1 + .8 * ++n / 7));
      await Promise.all([tick(bin('ccd', RY.ccd, .62)), tick(bin('iod', RY.iod, .5)), tick(S.photo('ccd', 'ccd.webp')), tick(S.photo('iod', 'iod.webp')), ...['board', 'lid', 'roof'].map(k => tick(S.photo(k, k + '.webp').catch(e => console.error(e))))]);
    },
    /* on the map: which district is under the finger */
    point(env, m, tap) { if (!env.here || env.here.view !== 'm6map') { env.hit = null; return; } if (env.touched === 'touch' && !tap) return; const g = env.ground(m, .15, view('m6map', env.u || 0, 0, env)); let hit = null; if (g) for (const k in JOBS) if (M6.parts[k].rects.some(r => g[0] > r[0] - .05 && g[0] < r[0] + r[2] + .05 && g[2] > r[1] - .05 && g[2] < r[1] + r[3] + .05)) hit = k; env.hit = hit; }
  });
  const page = J.env; let said = '';
  setInterval(() => { const k = page.here && page.here.view === 'm6map' && page.shown; if (k && k !== said) { said = k; probe.innerHTML = `<b></b><span></span>`; probe.firstChild.textContent = M6.parts[k].name; probe.lastChild.textContent = JOBS[k] || ''; } }, 80);

  /* the box at the end uses the colours of the map */
  $$('#remember-list li').forEach(li => { const p = M6.parts[li.dataset.part], c = p ? p.hue : [.9, .4, .15], k = .8 / Math.max(...c); li.style.setProperty('--hue', `rgb(${c.map(v => Math.round(Math.pow(cl(v * k + .04), 1 / 2.2) * 255)).join(' ')})`); });
})();
