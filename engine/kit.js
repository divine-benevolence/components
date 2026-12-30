/* The kit: what every page after the first has in common.
   Kit.build()   puts boxes, rings, discs and little cities into one list
   Kit.page(p)   turns a list of stops into a page. A stop is { w: world, at: [x, y, z], r: radius, az, el, lit: [parts], tags: [names], set: {} or (u, t) => ({}) }.
                 "name:say" and "name:ans" in the markup use the same stop, seen from further off, with room for the words. */
(function () {
  'use strict';
  const V = window.Stage.V, PARTS = window.Stage.PARTS, N = 14;
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ez = t => { t = cl(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t, h1 = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const HUE = { dark: [.012, .013, .03], black: [.02, .02, .03], steel: [.4, .41, .48], gold: [.85, .5, .12], copper: [.95, .42, .17], blue: [.03, .03, .55], azure: [.03, .2, .8], teal: [.02, .4, .5], violet: [.36, .1, .75], orange: [.85, .2, .05], rose: [.8, .1, .24], lime: [.3, .42, .07], green: [.01, .09, .07], sky: [.16, .5, .85], white: [.7, .7, .78], skin: [.75, .36, .22] };

  function build() {
    const o = []; let part = 0, layer = 0, ox = 0, oy = 0, oz = 0, seed = 1; const r = () => h1(++seed * 1.31);
    const b = {
      r, at(x = 0, y = 0, z = 0) { ox = x; oy = y; oz = z; return b; }, part(id) { part = id; return b; }, layer(n) { layer = n; return b; },
      box(x, y, z, w, h, d, c, kind = 4) { o.push(ox + x, oy + y, oz + z, w, h, d, c[0], c[1], c[2], kind, r(), part, layer, 0); return b; },
      mid(x, y, z, w, h, d, c, kind) { return b.box(x - w / 2, y, z - d / 2, w, h, d, c, kind); },
      ring(r0, r1, y, h, c, s = .16, kind = 4) { for (let x = -r1; x < r1; x += s) for (let z = -r1; z < r1; z += s) { const q = Math.hypot(x + s / 2, z + s / 2); if (q >= r0 && q < r1) b.box(x, typeof y === 'function' ? y(q) : y, z, s * .94, h, s * .94, typeof c === 'function' ? c(q) : c, kind); } return b; },
      ball(R, s, c, kind = 4) { for (let x = -R; x < R; x += s) for (let y = -R; y < R; y += s) for (let z = -R; z < R; z += s) { const q = Math.hypot(x + s / 2, y + s / 2, z + s / 2); if (q < R && q > R - s * 1.5) b.box(x, y, z, s * .96, s * .96, s * .96, typeof c === 'function' ? c(x, y, z) : c, kind); } return b; },
      city(x, z, w, d, c, n, tall, y = 0, mem = .2) { const cut = (a, e, p, q, k) => { if (!k) { const t = r(), hot = t > .92; b.box(x + a + .01, y, z + e + .01, Math.max(p - .02, .015), hot ? tall : tall * (.12 + .55 * r() * r()), Math.max(q - .02, .015), c.map((v, i) => hot ? v * 1.8 : v * (.15 + t * t) + (i === 2 ? .05 * t : 0)), r() < mem ? 1 : 2); return; } const f = .32 + .36 * r(); if (p > q) { cut(a, e, p * f, q, k - 1); cut(a + p * f, e, p * (1 - f), q, k - 1); } else { cut(a, e, p, q * f, k - 1); cut(a, e + q * f, p, q * (1 - f), k - 1); } }; cut(0, 0, w, d, n); return b; },
      field(x, z, w, d, c, nx, nz, h, y = 0) { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.box(x + i * w / nx + .01, y, z + j * d / nz + .01, w / nx - .02, h * (.8 + .4 * r()), d / nz - .02, c.map(v => v * (.35 + .8 * r() * r())), 1); return b; },
      data: () => new Float32Array(o), get n() { return o.length / N; }
    }; return b;
  }
  /* boxes that move: write them again every frame into the same room */
  function moving(n) { const d = new Float32Array(n * N); let i = 0; return { start() { i = 0; }, put(x, y, z, w, h, e, c, kind = 4, part = 0, seed = .5) { if (i >= n) return; d.set([x, y, z, w, h, e, c[0], c[1], c[2], kind, seed, part, 0, 0], i++ * N); }, end() { d.fill(0, i * N); return d; } }; }

  function page(p) {
    const PEACH = p.lamp || [1, .7, .42], NIGHT = [.0016, .0016, .0058], live = p.live || {};
    const light = (base, ids, k) => { const l = new Float32Array(PARTS).fill(base); (ids || []).forEach(i => { l[i] = k; }); l[0] = Math.max(l[0], .5); return l; };
    function view(full, u, t, env) {
      const [name, kind = 'block'] = full.split(':'), v = p.views[name]; if (!v) throw new Error('no view ' + name); const tall = env.tall, big = kind === 'say' || kind === 'ans' || kind === 'hero', wide = kind === 'back';
      const q = { ...v, ...(v[kind] || {}) }, el = (big ? q.sayEl || 23 : q.el == null ? 38 : q.el) + u * (q.nod || 2), sh = kind === 'hero' ? [tall ? 0 : .4, tall ? .16 : -.2] : big ? [tall ? 0 : .12, tall ? -.3 : -.4] : wide ? [0, 0] : tall ? [0, .5] : kind === 'short' ? [.48, .02] : [.39, .02];
      const s = { scene: q.w, expo: wide ? .24 : 1, amb: q.amb || .62, fog: q.fog == null ? 1.1 : q.fog, scrim: big || wide || tall ? [0, 0] : [.86, 0], tags: {}, ...env.stand(q.at, q.r, { az: (q.az || 0) + u * (q.turn == null ? 9 : q.turn), el, k: (q.k || 1) * (kind === 'hero' ? 1 : big ? 1.12 : tall ? 1.22 : kind === 'short' ? 1.22 : 1.08) * (1 - u * .05), sx: sh[0], sy: sh[1], share: big || wide ? .85 : tall ? .88 : .52 }) };
      s.sh = sh; s.lit = q.lit ? light(q.base == null ? .3 : q.base, q.lit, q.glow || 1.7) : light(q.base || 1, [], 1); if (!big && !wide && kind !== 'short') (q.tags || []).forEach(k => { s.tags[k] = 1; });
      const R = q.r; s.pulse = q.pulse ? q.pulse(t, u) : [q.at[0] + Math.cos(t * .8) * R * .7, q.at[1] + R * .22 + .2, q.at[2] + Math.sin(t * .8) * R * .6]; s.pulseR = q.pulseR || R * .4; Object.assign(s, typeof q.set === 'function' ? q.set(u, t, env, kind) : q.set); return s;
    }
    let tail = [], last = '', burst = -9; const heat = new Float32Array(PARTS), lines = [], dots = [];
    const L = (a, b, w, c, k) => { lines.push(a[0], a[1], a[2], b[0], b[1], b[2], w, c[0] * k, c[1] * k, c[2] * k); }, D = (a, r, c, k) => { dots.push(a[0], a[1], a[2], r, c[0] * k, c[1] * k, c[2] * k); };
    /* a ring of light, lying flat or facing along z */
    const ring = (c, r, w, col, k, up, from = 0, to = 6.2832, n = 40) => { let a = null; for (let i = 0; i <= n; i++) { const q = lerp(from, to, i / n), b = up ? [c[0] + Math.cos(q) * r, c[1] + Math.sin(q) * r, c[2]] : [c[0] + Math.cos(q) * r, c[1], c[2] + Math.sin(q) * r]; if (a) L(a, b, w, col, k); a = b; } };
    function scene(s, env) {
      const time = env.time, dist = V.len(V.sub(s.cam, s.look)), W = p.worlds[s.scene], P = s.pulse; lines.length = dots.length = 0;
      (W.live || []).forEach(id => { env.S.boxes(id, live[id](time, s, env), true); }); if (W.draw) W.draw(s, time, { L, D, ring, env, h1, lerp, ez, cl, burst: cl(1 - (time - burst) / 1.2) });
      if (s.scene !== last) { tail = []; last = s.scene; } if (!env.calm) { const e = tail[tail.length - 1]; if (!e || V.len(V.sub(e.p, P)) > dist * .003) tail.push({ p: P, t: time }); tail = tail.filter(o => time - o.t < .85 && time >= o.t); for (let i = 1; i < tail.length; i++) { const a = 1 - (time - tail[i].t) / .85; if (V.len(V.sub(tail[i].p, tail[i - 1].p)) < dist * .3) L(tail[i - 1].p, tail[i].p, dist * .0016, PEACH, 2.2 * a * a); } }
      const pop = Math.max(0, 1 - (time - burst) / 1.1), g = W.ground; D(P, dist * (s.writing ? .016 : .011) * (1 + pop * 2), PEACH, 5.5); D(P, dist * .05 * (1 + pop * 3), PEACH, .32);
      return { cam: s.cam, look: s.look, near: dist * .02, far: Math.max(160, dist * 6), night: NIGHT, fog: [dist * 1.12, s.fog / dist], amb: s.amb, lit: s.lit, heat, pulse: P, pulseCol: PEACH.map(v => v * 1.5), pulseR: s.writing ? Math.max(s.pulseR, dist * .09) : s.pulseR, ground: g ? { y: g.y, pools: [{ at: g.at, col: g.col || [.09, .11, .8, .35] }] } : null, show: W.show.concat(W.live || [], W.more ? W.more(s) : []).map(e => typeof e === 'string' ? { id: e, fine: W.fine || .05, upTo: s.upTo == null || !(W.layers || []).includes(e) ? undefined : s.upTo } : e), lines, dots, ink: [.62, .63, .72], exposure: 1.25 * s.expo, scrim: s.scrim, time };
    }
    let J = null; J = window.Journey({
      view, scene, labels: p.labels || {}, point: p.point,
      async load(S, step, env) { env.S = S; for (const id in p.boxes) S.boxes(id, p.boxes[id]); for (const id in live) S.boxes(id, live[id](0, { lit: new Float32Array(PARTS), ...(p.start || {}) }, env), true); step(.6); }
    });
    window.Journey.$$('[data-hue]').forEach(e => { const c = HUE[e.dataset.hue] || HUE.gold, k = .8 / Math.max(...c); e.style.setProperty('--hue', `rgb(${c.map(v => Math.round(Math.pow(cl(v * k + .04), 1 / 2.2) * 255)).join(' ')})`); });
    return { env: J.env, burst() { burst = J.env.time || 0; }, swap(sel, text) { window.Journey.$$(sel).forEach(e => { e.textContent = text; }); J.env.resign(); } };
  }
  window.Kit = { build, moving, page, HUE, V, cl, ez, lerp, h1 };
})();
