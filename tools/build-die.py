#!/usr/bin/env python3
"""Turn a die photograph into a city plan.

  python3 tools/build-die.py ccd photo.jpg cpu/ccd
  python3 tools/build-die.py iod photo.jpg cpu/iod

The photograph is cut again and again along the straight line that best separates two colours, the way a
decision tree would, so that every building ends up standing on something you can see in the picture.
The .bin: one building is 6 bytes x 2: x, y, w, h (uint16, 1/65535 of the photo), height (uint16), district (uint16)."""
import heapq, sys
import numpy as np
from PIL import Image

SMALL = 5
# districts of the photograph, as fractions of it: name, id, x0, y0, x1, y1 (the first that fits wins)
Y = [.016, .2145, .4165, .619, .8205]
CCD = [('l2', 41, .213, Y[i], .287, Y[i + 1]) for i in range(4)] + [('l2', 41, .714, Y[i], .795, Y[i + 1]) for i in range(4)]
CCD += [('core', 42 + i, .012, Y[i], .213, Y[i + 1]) for i in range(4)] + [('core', 46 + i, .795, Y[i], .988, Y[i + 1]) for i in range(4)]
CCD += [('spine', 51, .482, .016, .52, .8205), ('l3', 50, .287, .016, .714, .8205), ('link', 52, .38, .845, .966, .985), ('ctl', 53, .012, .8205, .988, .985)]

IOD = [('mem', 61, .865, .155, 1, .985), ('link', 62, .27, .895, .84, .985), ('io', 63, 0, 0, 1, .155), ('io', 63, 0, .155, .06, .985), ('mid', 64, .06, .155, .865, .985)]
# the eight-core die is turned round, so that its link faces the other die, as it does in the package
CCD = [(n, i, 1 - x1, 1 - y1, 1 - x0, 1 - y0) for n, i, x0, y0, x1, y1 in CCD]
PLAN = {'ccd-small': (CCD, 4600, 1920, 74, 180, None), 'ccd': (CCD, 9000, 1920, 74, 180, None), 'iod': (IOD, 6000, 1440, 66, 0, [(0, (5, 5, 34)), (.2, (14, 10, 92)), (.36, (40, 26, 190)), (.55, (150, 84, 205)), (.75, (244, 138, 92)), (1, (255, 236, 200))])}

def main(name, src, dst):
    D, LEAVES, wide, q, turn, tint = PLAN[name]; im = Image.open(src).rotate(turn); im = im.resize((wide, round(wide * im.height / im.width)), Image.LANCZOS)
    if tint:  # an infrared photograph has no colours of its own; these are borrowed from the first one
        g = np.asarray(im.convert('L')) / 255.; g = np.clip((g - .12) / .75, 0, 1); im = Image.fromarray(np.stack([np.interp(g, [t[0] for t in tint], [t[1][c] for t in tint]) for c in range(3)], -1).astype(np.uint8))
    im = im.convert('RGB'); im.save(dst + '.webp', quality=q, method=6); out = dst + '.bin'
    a = np.asarray(im.resize((960, round(960 * im.height / im.width)), Image.LANCZOS)).astype(np.float64) / 255
    H, W, _ = a.shape
    S = np.zeros((H + 1, W + 1, 3)); S[1:, 1:] = a.cumsum(0).cumsum(1)
    Q = np.zeros((H + 1, W + 1)); Q[1:, 1:] = (a ** 2).sum(2).cumsum(0).cumsum(1)
    def err(x0, y0, x1, y1):
        n = np.maximum((x1 - x0) * (y1 - y0), 1); s = S[y1, x1] - S[y0, x1] - S[y1, x0] + S[y0, x0]
        return Q[y1, x1] - Q[y0, x1] - Q[y1, x0] + Q[y0, x0] - (s ** 2).sum(-1) / n
    def cut(r):
        x0, y0, x1, y1 = r; e = err(*r); best = (0, None)
        if x1 - x0 >= 2 * SMALL:
            c = np.arange(x0 + SMALL, x1 - SMALL + 1); g = e - err(x0, y0, c, y1) - err(c, y0, x1, y1); i = g.argmax()
            if g[i] > best[0]: best = (g[i], ((x0, y0, int(c[i]), y1), (int(c[i]), y0, x1, y1)))
        if y1 - y0 >= 2 * SMALL:
            c = np.arange(y0 + SMALL, y1 - SMALL + 1); g = e - err(x0, y0, x1, c) - err(x0, c, x1, y1); i = g.argmax()
            if g[i] > best[0]: best = (g[i], ((x0, y0, x1, int(c[i])), (x0, int(c[i]), x1, y1)))
        return best
    heap, k, done = [], 0, []
    # start from the districts themselves, so that no building stands on a border
    xs = sorted({0, W} | {round(v * W) for d in D for v in (d[2], d[4])}); ys = sorted({0, H} | {round(v * H) for d in D for v in (d[3], d[5])})
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            r = (xs[i], ys[j], xs[i + 1], ys[j + 1])
            if r[2] - r[0] < 1 or r[3] - r[1] < 1: continue
            g, c = cut(r); heapq.heappush(heap, (-g, k, r, c)); k += 1
    while heap and len(heap) + len(done) < LEAVES:
        g, _, r, c = heapq.heappop(heap)
        if c is None: done.append(r); continue
        for q in c: g2, c2 = cut(q); heapq.heappush(heap, (-g2, k, q, c2)); k += 1
    rects = done + [h[2] for h in heap]; rng = np.random.default_rng(7); rows = []
    for x0, y0, x1, y1 in rects:
        m = (S[y1, x1] - S[y0, x1] - S[y1, x0] + S[y0, x0]) / ((x1 - x0) * (y1 - y0)); r, g, b = m
        cx, cy = (x0 + x1) / 2 / W, (y0 + y1) / 2 / H; d = next((q for q in D if q[2] <= cx < q[4] and q[3] <= cy < q[5]), None)
        warm, light = max(0, r - b * .8), m.mean()
        h = .16 + .75 * warm + .9 * light * (r > .3) + .22 * rng.random() * (b > .4)
        if d and d[0] in ('l3', 'l2'): h = .2 + .5 * light + .3 * warm + .05 * rng.random()
        if d is None: h = .05
        rows.append([x0 / W * 65535, y0 / H * 65535, (x1 - x0) / W * 65535, (y1 - y0) / H * 65535, min(h, 1) * 65535, d[1] if d else 0])
    np.array(rows).round().astype('<u2').tofile(out); print(len(rows), 'buildings')

main(*sys.argv[1:])
