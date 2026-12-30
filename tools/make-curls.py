#!/usr/bin/env python3
"""Makes public/curls.webp: six puffs of drawn-looking smoke, 32 pictures each (neko.js plays them).

  python3 tools/make-curls.py [out.webp] [--see sheet.jpg]       needs numpy and Pillow; about ten seconds

Smoke as ink in water: a puff swells, and whirls at its rim roll it up into hooks. Nothing is blurred on the way, for it is not the ink that is moved: every bit of air
remembers where it was in the beginning, and what was there is looked up at the end. Kept is not the picture but how deep inside the ink a place is (128: its edge), so the edge
stays sharp however large it is drawn, and the game can let it be eaten away (a higher edge). Red and green: four curls. Blue: two bursts of leaves. The upper half of the sheet and the lower one.
"""
import pathlib, sys
import numpy as np
from PIL import Image

N, FRAMES, SUB, COLS, TILE, SEE = 384, 32, 6, 8, 128, 1.22        # the air in cells (square), pictures, steps between two, in a row, size of each, how much of the air is in it
args = [a for a in sys.argv[1:] if not a.startswith('--')]; see = sys.argv[sys.argv.index('--see') + 1] if '--see' in sys.argv else None
OUT = pathlib.Path(args[0] if args and args[0] != see else pathlib.Path(__file__).resolve().parent.parent / 'public' / 'curls.webp')
Y, X = np.mgrid[0:N, 0:N].astype(np.float32); X = ((X + .5) / N * 2 - 1) * SEE; Y = (1 - (Y + .5) / N * 2) * SEE; K = np.fft.fftfreq(N) * 2 * np.pi; FINE = K[None, :] ** 2 + K[:, None] ** 2

def noise(rng, s): a = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * np.exp(-.5 * FINE * (s * N / 256) ** 2))).astype(np.float32); return a / a.std()
def look(f, x, y):                                               # what the field has there
    i = np.clip((x / SEE + 1) / 2 * N - .5, 0, N - 1.001); j = np.clip((1 - y / SEE) / 2 * N - .5, 0, N - 1.001); i0, j0 = i.astype(int), j.astype(int); fi, fj = i - i0, j - j0
    return ((f[j0, i0] * (1 - fi) + f[j0, i0 + 1] * fi) * (1 - fj) + (f[j0 + 1, i0] * (1 - fi) + f[j0 + 1, i0 + 1] * fi) * fj).astype(np.float32)

def puff(seed, whirls=(), blob=.20, grow=2.7, rough=.15, tear=0., holes_of=5, rays=0., much=None, spin=1.4):
    """whirls: (x, y, power, size) in sizes of the puff. much: (how many, power, size) small ones all round, every other the other way. tear: how much it is eaten from inside, in holes of that size"""
    rng = np.random.default_rng(seed); mx, my = X.copy(), Y.copy(); whirls = list(whirls)
    if much: n, power, size = much; a0 = rng.uniform(0, 6.28); whirls += [(np.cos(a0 + i / n * 6.283) * rng.uniform(.62, 1.02), np.sin(a0 + i / n * 6.283) * rng.uniform(.62, 1.02), power * (1 if i % 2 else -1) * rng.uniform(.6, 1.3), size * rng.uniform(.7, 1.4)) for i in range(n)]
    V = np.array([[x * blob, y * blob, p] for x, y, p, _ in whirls]); size0 = np.array([k * blob for *_, k in whirls]); a, r = np.arctan2(Y, X), np.hypot(X, Y) / blob
    lumps = .5 * noise(rng, 6) + noise(rng, 15); holes = noise(rng, holes_of) * .75 + noise(rng, holes_of * 2.3) * .45; ray = sum(np.sin(k * a + rng.uniform(0, 6.28) + rng.uniform(-1.2, 1.2) * r) / k ** .35 for k in (7, 11, 16, 23)) / 2
    base = 1 - r + rough * lumps; size_at = lambda t: 1 + (grow - 1) * (1 - np.exp(-t * 3.4)) / (1 - np.exp(-3.4)); steps = (FRAMES - 1) * SUB; out = []; done = 0; mid = np.zeros(2)
    edge = np.clip((SEE - np.maximum(np.abs(X), np.abs(Y))) / .10, 0, 1)      # nothing is cut off by the side of the picture
    for frame in range(FRAMES):
        eat = np.clip((frame / (FRAMES - 1) - .12) / .88, 0, 1); deep = look(base + (tear * holes + rays * ray) * eat ** .8 - tear * .55 * eat, mx, my); ink = np.clip(.5 + .60 * deep, 0, 1); w = np.clip(ink - .5, 0, None); w = w / max(w.sum(), 1e-6)
        mid += (np.array([(w * X).sum(), (w * Y).sum()]) - mid) * (.35 if frame else 1); out.append(look(ink * np.clip((SEE - np.maximum(np.abs(X), np.abs(Y))) / .06, 0, 1), X + mid[0], Y + mid[1]) * edge)      # (it stays in the middle)
        for _ in range(SUB):
            t = done / steps; done += 1; dt = 1 / steps; s = size_at(t); swell = (size_at(t + dt) - s) / dt / s; go = np.exp(-t * spin) * spin; vx, vy = swell * X, swell * Y; size = size0 * s
            for (x, y, p), q0 in zip(V, size): dx, dy = X - x, Y - y; q = p * go * q0 * q0 / (dx * dx + dy * dy + q0 * q0); vx = vx - dy * q; vy = vy + dx * q
            move = np.stack([swell * V[:, 0], swell * V[:, 1]], 1)
            for i in range(len(V)):
                for j in range(len(V)):
                    if i != j: dx, dy = V[i, 0] - V[j, 0], V[i, 1] - V[j, 1]; q = V[j, 2] * go * size[j] ** 2 / (dx * dx + dy * dy + size[j] ** 2); move[i] += (-dy * q, dx * q)
            back = X - vx * dt, Y - vy * dt; mx, my = look(mx, *back), look(my, *back); V[:, :2] += move * dt
    return out

if __name__ == '__main__':
    def curl(seed):                                              # five whirls round a puff
        rng = np.random.default_rng(seed + 1000); a0 = rng.uniform(0, 6.28); return puff(seed, [(np.cos(a0 + i * 6.283 / 5 + rng.uniform(-.3, .3)) * .95, np.sin(a0 + i * 6.283 / 5 + rng.uniform(-.3, .3)) * .95, (1 if i % 2 else -1) * rng.uniform(9, 14), rng.uniform(.34, .52)) for i in range(5)], grow=2.4, tear=.32)
    burst = lambda seed: puff(seed, blob=.24, grow=2.6, rough=.30, tear=.85, holes_of=3.0, rays=.30, much=(12, 11, .28))
    kinds = [curl(11), curl(7), burst(4), curl(8), curl(16), burst(3)]; ROWS = FRAMES // COLS; sheet = np.zeros((ROWS * 2 * TILE, COLS * TILE, 3), np.uint8); place = lambda k, i: ((i // COLS + k // 3 * ROWS) * TILE, i % COLS * TILE)
    for k, pictures in enumerate(kinds):
        for i, p in enumerate(pictures): y, x = place(k, i); sheet[y:y + TILE, x:x + TILE, k % 3] = np.asarray(Image.fromarray((p * 255).astype(np.uint8)).resize((TILE, TILE), Image.LANCZOS))
    Image.fromarray(sheet).save(OUT, quality=88, method=6); print(OUT, f'{OUT.stat().st_size / 1024:.0f} KB')
    if see:                                                      # how it will look: the edge rises with time
        back = np.asarray(Image.open(OUT).convert('RGB')).astype(np.float32) / 255; rows = []
        for k in range(6):
            line = []
            for i in range(0, FRAMES, 2): t = i / (FRAMES - 1); y, x = place(k, i); thr = .5 + .42 * np.clip((t - .40) / .60, 0, 1) ** 1.3; g = back[y:y + TILE, x:x + TILE, k % 3]; line.append(255 - np.clip((g - thr) / .05 + .5, 0, 1) * 235)
            rows += [np.concatenate(line[2:16:2], 1), np.full((6, TILE * 7), 128)]
        Image.fromarray(np.concatenate(rows, 0).astype(np.uint8)).save(see, quality=88)
