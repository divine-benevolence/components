/* The journey: a page that is walked by scrolling. Every element with data-view has a place to stand;
   the scroll position decides where between two of them we are, and nothing else does, so it all runs backwards too.
     Journey({ view(name, u, time, env), scene(state, env), load(stage, step), labels, idle })
   view() answers how things look there: camera, light and whatever else the page counts with. Numbers, lists of numbers
   and typed arrays are blended on the way from one view to the next, so a page only ever describes its stops. */
(function () {
  'use strict';
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)'), D2R = Math.PI / 180;
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ez = t => { t = cl(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
  /* past the end of a stop its own movement runs out gently, so that no camera ever stops with a jerk */
  const soft = u => u > 1 ? 1 + .4 * Math.tanh((u - 1) / .4) : u < -1 ? -1 - .4 * Math.tanh((-1 - u) / .4) : u;
  const V = window.Stage && window.Stage.V, FONT = '"Bricolage Grotesque", system-ui, sans-serif';

  function blend(a, b, t) {
    const o = {}; for (const k in b) { const x = a[k], y = b[k]; if (typeof y === 'number') o[k] = typeof x === 'number' ? lerp(x, y, t) : y; else if (y instanceof Float32Array) { const z = new Float32Array(y.length); for (let i = 0; i < z.length; i++) z[i] = lerp(x ? x[i] : y[i], y[i], t); o[k] = z; } else if (Array.isArray(y) && typeof y[0] === 'number' && Array.isArray(x)) o[k] = y.map((v, i) => lerp(x[i], v, t)); else if (y && typeof y === 'object' && !Array.isArray(y)) { o[k] = {}; for (const q in { ...x, ...y }) o[k][q] = lerp((x || {})[q] || 0, y[q] || 0, t); } else o[k] = t < .5 && k in a ? x : y; } return o;
  }

  window.Journey = function (page) {
    const jump = $('#jump'), nav = $('nav', jump), flat = $('#flat'), canvas = $('#world'), box = $('#labels'), LEAN = matchMedia('(pointer: coarse)').matches || innerWidth < 700, FINE = /[?&]fine\b/.test(location.search); /* ?fine: every pixel, however slow. For screenshots */
    $$('[data-name]').forEach(s => { const a = document.createElement('a'); a.href = '#' + s.id; a.textContent = s.dataset.name; nav.append(a); });
    const go = id => { const e = document.getElementById(id); if (!e) return; const y = e.getBoundingClientRect().top + scrollY; scrollTo(0, !root.classList.contains('live') ? y - 60 : e.classList.contains('say') ? y + e.offsetHeight * .62 - innerHeight * .5 : e.classList.contains('talk') ? y + innerHeight * .4 : e.classList.contains('block') ? y + e.offsetHeight / 2 - innerHeight * .5 : y + innerHeight * .3); };
    document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) { if (jump.open && !jump.contains(e.target)) jump.open = false; return; } e.preventDefault(); history.pushState(null, '', a.hash); jump.open = false; go(a.hash.slice(1)); const t = document.getElementById(a.hash.slice(1)); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } });
    addEventListener('popstate', () => { if (location.hash) go(location.hash.slice(1)); });
    jump.addEventListener('keydown', e => { if (e.key === 'Escape') { jump.open = false; $('summary', jump).focus(); } });

    const blocks = $$('.block'); let S = null, keys = [], vw = 1, vh = 1, lvh = 1, quality = 1, q = null, last = 0, still = 0, slow = 0, ready = false, navAt = null;
    const env = { asp: 1, tall: false, fov: .6, ty: .3, mouse: [0, 0], ease: [0, 0], vp: null, lean: LEAN, cl, ez, lerp, V, D2R, calm: false };
    const tags = env.tags = {}; for (const k in page.labels || {}) { const d = document.createElement('div'); d.textContent = page.labels[k].name; box.append(d); tags[k] = d; }

    /* a pose from a target: how far to stand off so that a thing of radius r fills its share of the window */
    env.stand = (at, r, { az = 0, el = 35, k = 1, sx = 0, sy = 0, share = .62 } = {}) => { const d = r / (env.ty * Math.min(env.asp * share, .74)) * k, a = az * D2R, e = el * D2R; return { cam: V.add(at, [Math.sin(a) * Math.cos(e) * d, Math.sin(e) * d, Math.cos(a) * Math.cos(e) * d]), look: at, sh: [sx, sy], d }; };
    const frameOf = c => { const z = V.norm(V.sub(c.cam, c.look)), x = V.norm(V.cross([0, 1, 0], z)); return { x, y: V.cross(z, x), z }; };
    const unproject = (c, nx, ny, d) => { const b = frameOf(c); return V.add(V.add(V.add(c.cam, V.mul(b.z, -d)), V.mul(b.x, (nx - c.sh[0]) * env.ty * env.asp * d)), V.mul(b.y, (ny - c.sh[1]) * env.ty * d)); };

    /* ── words that stand in the world: broken into rows that come out even, placed where the camera will be ── */
    const pad = document.createElement('canvas').getContext('2d');
    const rowsOf = (text, max) => { const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/.test(text) && window.Intl && Intl.Segmenter, gap = cjk ? '' : ' ', words = cjk ? [...new Intl.Segmenter(root.lang, { granularity: 'word' }).segment(text.trim())].reduce((a, x) => { if (x.isWordLike || !a.length || !x.segment.trim()) a.push(x.segment); else a[a.length - 1] += x.segment; return a; }, []) : text.trim().split(/\s+/), w = t => pad.measureText(t).width / 100, fill = m => { const R = ['']; words.forEach(x => { const i = R.length - 1, t = R[i] ? R[i] + gap + x : x; if (R[i] && w(t) > m) R.push(x); else R[i] = t; }); return R; }; let best = fill(max); const n = best.length; for (let m = max; m > max * .4; m -= .2) { const R = fill(m); if (R.length > n) break; best = R; } return best; };
    function setSign(k) {
      const el = $('.sign', k.el), text = el.textContent.replace(/\s+/g, ' ').trim(), big = k.type === 'ans', letter = k.el.classList.contains('letter-ans'), hero = k.type === 'hero', rows = rowsOf(text, env.tall ? (big ? 7 : 7.4) : hero ? 7.6 : big ? 14 : 12.5), T = S.sign(k.id, rows, FONT, 640), c = page.view(k.view, hero ? .25 : 0, 0, env), d = (c.d || V.len(V.sub(c.cam, c.look))) * .9;
      const W = 2 * env.ty * env.asp * d, H = 2 * env.ty * d; let w = W * (env.tall ? .86 : hero ? .56 : letter ? .3 : big ? .6 : .72), h = w / T.aspect; const most = H * (letter ? .5 : env.tall ? .36 : hero ? .34 : .42), least = 0; if (h > most) { h = most; w = h * T.aspect; } const em = h / rows.length, cap = H * (env.tall ? .09 : .19); if (!letter && em > cap) { h *= cap / em; w *= cap / em; }
      const top = env.tall ? .74 : letter ? .84 : hero ? .7 : .72, x = env.tall ? -.88 : letter ? -w / W : -.88, b = frameOf(c), o = unproject(c, x, top, d); k.sign = { o: V.sub(o, V.mul(b.y, h)), u: V.mul(b.x, w), v: V.mul(b.y, h), rows: rows.length, w: [...T.w], n: T.w.slice(0, rows.length).reduce((a, v) => a + v, 0) };
    }
    let glide = null, glideIn = '';
    const tip = (g, f) => { let s = f * g.n, r = 0; while (r < g.rows - 1 && s > g.w[r]) s -= g.w[r++]; return V.add(g.o, V.add(V.mul(g.u, Math.min(s, g.w[r])), V.mul(g.v, 1 - (r + .55) / g.rows))); };

    /* the size of the picture is settled before the page opens. A slow device draws a smaller part of it and stretches that, which makes nothing new */
    function resolve() { S.share(quality); const most = LEAN ? 1e6 : 2.3e6, k = Math.min(devicePixelRatio || 1, LEAN ? 2 : 1.5, Math.sqrt(most / (vw * lvh))); S.size(Math.max(2, Math.round(vw * k)), Math.max(2, Math.round(lvh * k))); }
    let sized = '';
    function layout() {
      if (!S || !root.classList.contains('live')) return; vw = root.clientWidth; vh = innerHeight; lvh = canvas.clientHeight || vh; env.asp = vw / lvh; env.tall = env.asp < .85; env.fov = (env.tall ? 46 : 34) * D2R; env.ty = Math.tan(env.fov / 2); resolve();
      const Y0 = scrollY, old = keys; pad.font = '640 100px ' + FONT;
      keys = $$('[data-view]').map((el, i) => { const r = el.getBoundingClientRect(), type = ['hero', 'say', 'ans', 'tour', 'talk'].find(t => el.classList.contains(t)) || 'block', top = r.top + Y0, bot = top + r.height, inY = type === 'hero' ? 0 : type === 'say' ? vh * .3 : type === 'ans' ? vh * .3 : type === 'talk' || type === 'tour' ? vh * .35 : -vh * .06; return { el, i, id: 's' + i, type, view: el.dataset.view, top, bot, a: Math.min(top + inY, (top + bot) / 2 - 1), b: Math.max(bot - (type === 'hero' ? vh * .55 : inY), (top + bot) / 2 + 1) }; });
      if (sized !== vw + 'x' + lvh) keys.forEach(k => { if ($('.sign', k.el)) k.sign = null, setSign(k); }); else keys.forEach((k, i) => { k.sign = old[i] && old[i].sign; }); sized = vw + 'x' + lvh; for (const k in tags) tags[k].wide = tags[k].offsetWidth; env.keys = keys;
    }

    /* ── one moment ── */
    function moment(y, time) {
      let i = 0; while (i < keys.length - 1 && y > (keys[i].b + keys[i + 1].a) / 2) i++; const k = keys[i], n = keys[i + 1], p = keys[i - 1];
      const U = c => soft((y - c.a) / Math.max(c.b - c.a, 1) * 2 - 1); let A = k, B = null, t = 0;
      if (n && y > k.b) { B = n; t = cl((y - k.b) / Math.max(n.a - k.b, 1)); } else if (p && y < k.a) { A = p; B = k; t = cl((y - p.b) / Math.max(k.a - p.b, 1)); }
      let s = page.view(A.view, U(A), time, env); s.expo = s.expo == null ? 1 : s.expo;
      if (B) { const z = page.view(B.view, U(B), time, env), e = ez(t); z.expo = z.expo == null ? 1 : z.expo;
        if (z.scene === s.scene) { const far = V.len(V.sub(z.look, s.look)), D = Math.min(V.len(V.sub(s.cam, s.look)), V.len(V.sub(z.cam, z.look))), lift = Math.max(0, far - D * 1.1) * .32; s = blend(s, z, e); s.cam = V.add(s.cam, [0, Math.sin(e * Math.PI) * lift, Math.sin(e * Math.PI) * lift * .6]); }
        else { const o = e < .5 ? s : z, w = Math.abs(e * 2 - 1); o.cam = V.mix(o.look, o.cam, e < .5 ? .45 + .55 * w : 1.5 - .5 * w); o.expo *= ez(w); s = o; } }
      return { s, A, B, t, k, y };
    }
    function show(time, dt) {
      const y = q + vh * .5, m = moment(y, time), s = m.s, signs = []; let writing = null;
      env.ease = env.ease.map((v, i) => v + (env.mouse[i] - v) * Math.min(1, dt * 3)); if (!calm.matches && !env.lean) { const b = frameOf(s), d = V.len(V.sub(s.cam, s.look)); s.cam = V.add(s.cam, V.add(V.mul(b.x, env.ease[0] * d * .05), V.mul(b.y, env.ease[1] * d * .035))); }
      keys.forEach(k => { if (!k.sign || Math.abs(k.i - m.k.i) > 2) return; const other = m.A !== k && m.B !== k; if (other) return; const away = m.A === k ? m.B ? 1 - ez(m.t * 2.2) : 1 : ez((m.t - .5) * 3); const st = page.view(k.view, 0, 0, env); if (st.scene !== s.scene) return; let f = k.type === 'hero' ? env.intro : cl((y - (k.a - vh * .16)) / ((k.b - k.a) * (k.type === 'ans' ? .4 : .56) + vh * .16)); if (calm.matches) f = 1; signs.push({ id: k.id, ...k.sign, show: f * 1.12, dim: away }); if (f < 1 && away > .3) writing = { at: tip(k.sign, f), f }; else if (f >= 1 && away > .5 && k.type !== 'ans') writing = writing || null; });
      if (writing) { s.pulse = writing.at; s.writing = 1; }
      /* the light glides to where it is wanted; it never jumps */
      if (glide && glideIn === s.scene && !calm.matches && V.len(V.sub(glide, s.pulse)) < V.len(V.sub(s.cam, s.look)) * 4) s.pulse = V.mix(glide, s.pulse, 1 - Math.exp(-dt * (s.writing ? 16 : 7))); glide = s.pulse; glideIn = s.scene;
      blocks.forEach(b => { const on = m.A.el === b && m.t < .55 || m.B && m.B.el === b && m.t > .3; if (b.isOn !== on) { b.isOn = on; b.classList.toggle('on', on); } });
      env.time = time; env.dt = dt; env.here = m.k; const st = page.scene(s, env); st.signs = signs; st.fov = env.fov; st.shift = s.sh; const info = S.draw(st); env.vp = info.vp;
      for (const k in tags) { const d = tags[k], a = (s.tags || {})[k] || 0; if (a < .02) { if (d.isOn) { d.isOn = false; d.style.opacity = 0; } continue; } const at = page.labels[k].at, v = info.vp, w = v[3] * at[0] + v[7] * at[1] + v[11] * at[2] + v[15], X = ((v[0] * at[0] + v[4] * at[1] + v[8] * at[2] + v[12]) / w * .5 + .5) * vw, Y = (.5 - (v[1] * at[0] + v[5] * at[1] + v[9] * at[2] + v[13]) / w * .5) * lvh; const off = w <= 0 || X < 4 || X > vw - 20 || Y < 70 || Y > lvh; d.isOn = true; d.style.opacity = off ? 0 : a.toFixed(2); d.style.transform = `translate(${Math.min(X, vw - d.wide - 6).toFixed(1)}px,${Y.toFixed(1)}px)`; }
      if (navAt !== m.k) { navAt = m.k; let id = null; for (let i = m.k.i; i >= 0 && !id; i--) id = keys[i].el.dataset.name ? keys[i].el.id : keys[i].el.parentElement.dataset.name ? keys[i].el.parentElement.id : null; $$('a', nav).forEach(a => { if (a.hash === '#' + id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
    }
    env.intro = 0; let started = 0;
    function frame(now) {
      requestAnimationFrame(frame); if (!ready || !S || !root.classList.contains('live') || document.hidden) return; const ms = now - last, dt = Math.min(.1, ms / 1000 || .016), want = scrollY; env.calm = calm.matches;
      if (q == null) q = want; const gap = want - q; if (calm.matches) q = want; else if (Math.abs(gap) > vh * 5) q = want - Math.sign(gap) * vh * 1.2; else q += gap * (1 - Math.exp(-dt * 7)); if (Math.abs(want - q) < .3) { q = want; still++; } else still = 0;
      if (!started) started = now; env.intro = calm.matches || scrollY > vh * .6 ? 1 : cl((now - started - 500) / 2600);
      if (calm.matches && still > 3 && ms < 500) return; last = now;
      if (ms < 200) { slow += ms > 26 ? 1 : -.5; if (slow < 0) slow = 0; if (!FINE && slow > 26 && quality > .5) { quality = Math.max(.5, quality * .88); slow = 0; S.share(quality); } }
      show(calm.matches ? 3 : now / 1000, dt);
    }
    addEventListener('pointermove', e => { env.mouse = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; env.touched = e.pointerType; if (page.point && ready) page.point(env, env.mouse); }, { passive: true });
    addEventListener('pointerdown', e => { if (page.point && ready && !e.target.closest('a,button,summary')) page.point(env, [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2], true); }, { passive: true });
    /* where on the plane y = h a point of the window falls */
    env.ground = ([nx, ny], h, s) => { const b = frameOf(s), dir = V.norm(V.add(V.add(V.mul(b.z, -1), V.mul(b.x, (nx - s.sh[0]) * env.ty * env.asp)), V.mul(b.y, (ny - s.sh[1]) * env.ty))); const t = (h - s.cam[1]) / dir[1]; return t > 0 ? V.add(s.cam, V.mul(dir, t)) : null; };
    env.resign = () => { if (S && ready) keys.forEach(k => { if (k.sign && $('.swap', $('.sign', k.el))) setSign(k); }); };

    async function boot(step) { if (S) return true; try { S = window.Stage(canvas, { lean: LEAN }); } catch (e) { console.error(e); } if (!S) { plain(true); flat.hidden = true; return false; } canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); S = null; plain(true); }); await page.load(S, step || (() => {}), env); return true; }
    function plain(on) { root.classList.toggle('live', !on); flat.setAttribute('aria-pressed', String(on)); if (!on) boot().then(ok => { if (ok) { ready = true; layout(); } }); }
    let keep = false; try { keep = localStorage.getItem('components-text') === '1'; } catch (e) { /* private window */ }
    flat.addEventListener('click', () => { const on = root.classList.contains('live'); plain(on); try { localStorage.setItem('components-text', on ? '1' : '0'); } catch (e) { /* private window */ } scrollTo(0, 0); q = null; });
    let rs = 0, lw = innerWidth; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (innerWidth === lw && Math.abs(innerHeight - vh) < 130 && env.tall) return; lw = innerWidth; layout(); }, 120); });
    (async function begin() {
      const wait = document.createElement('div'), open = () => { root.classList.remove('wait'); wait.remove(); ready = true; }; wait.className = 'wait'; wait.innerHTML = '<i></i>'; wait.setAttribute('aria-hidden', 'true'); requestAnimationFrame(frame);
      if (keep) { plain(true); open(); return; } document.body.append(wait); const line = $('i', wait), step = f => { line.style.transform = `scaleX(${f})`; };
      const font = document.fonts ? document.fonts.load('640 100px "Bricolage Grotesque"').catch(() => {}) : 0; await Promise.race([font, new Promise(r => setTimeout(r, 3000))]);
      try { if (!await boot(step)) { open(); return; } layout(); /* draw every kind of place once behind the curtain, and see how fast this device is */
        if (document.readyState !== 'complete') await Promise.race([new Promise(r => addEventListener('load', r, { once: true })), new Promise(r => setTimeout(r, 2500))]); layout();
        const took = [], t0 = performance.now(), rest = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); env.intro = 1; for (let i = 0; i < keys.length; i++) { const k = keys[i]; q = k.a + (k.b - k.a) * .7 - vh * .5; show(0, .016); S.sync(); step(.9 + .08 * i / keys.length); await rest(); if (performance.now() - t0 > 4000) break; }
        for (let i = 0; i < 9; i++) { const k = keys[Math.floor(keys.length * ((i % 3) * .3 + .1))]; q = (k.a + k.b) / 2 - vh * .5; const t = performance.now(); show(0, .016); S.sync(); if (i > 2) took.push(performance.now() - t); await rest(); } took.sort((a, b) => a - b); const ms = took[took.length >> 1] || 8; if (!FINE && ms > 12) { quality = Math.max(.5, Math.sqrt(12 / ms)); S.share(quality); } q = null; glide = null; env.intro = 0; } catch (e) { console.error(e); if (!S) return; }
      const src = $('#sources'); if (src) src.addEventListener('toggle', layout); step(1); open(); if (location.hash) go(location.hash.slice(1));
    })();
    return { env, relayout: layout };
  };
  window.Journey.$ = $; window.Journey.$$ = $$;
})();
