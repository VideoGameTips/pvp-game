#!/usr/bin/env python3
"""Makes public/fire-frames.webp: a burning fire, 32 pictures of it that begin again where they end (flame-effects.js plays them).

  python3 tools/make-fire.py [out.webp]        needs numpy and Pillow; about a minute

It is not painted. Slices of air are simulated: gas comes out of a wide bed and burns, what is hot swells and rises, gusts tear at it, it cools down and goes
out. A fire is seen through its whole depth, so several slices lie behind each other; where much of it glows it is yellow to white, where little does dark red.
Black is where there is no fire: the game reads how solid a spot is from its light.
"""
import pathlib, sys
import numpy as np
from PIL import Image

W, H, FRAMES, OVER, EVERY, COLS, TILE = 192, 208, 32, 12, 3, 8, (128, 144)      # the air in cells, pictures, how many overlap, steps between two, in a row, size of each
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent / "public" / "fire-frames.webp")
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)                    # row 0 is the ground
KX, KY = np.fft.fftfreq(W)[None, :] * 2 * np.pi, np.fft.fftfreq(H * 2)[:, None] * 2 * np.pi
K2 = KX ** 2 + KY ** 2; K2[0, 0] = 1

def carried(field, x, y):                                        # what was where the wind comes from
    y0, x0 = np.floor(y).astype(int), np.floor(x).astype(int); fy, fx = y - y0, x - x0
    at = lambda j, i: np.where((j >= 0) & (j < H), field[np.clip(j, 0, H - 1), i % W], 0)
    return ((at(y0, x0) * (1 - fx) + at(y0, x0 + 1) * fx) * (1 - fy) + (at(y0 + 1, x0) * (1 - fx) + at(y0 + 1, x0 + 1) * fx) * fy).astype(np.float32)

def smooth_noise(rng, h, w, sy, sx):                             # clouds of this size, without a seam
    g = np.exp(-2 * np.pi ** 2 * ((np.fft.fftfreq(h)[:, None] * sy) ** 2 + (np.fft.fftfreq(w)[None, :] * sx) ** 2))
    a = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((h, w))) * g)); return (a / a.std()).astype(np.float32)

def wind(u, v, swell):                                           # air is not pressed together, but it swells where it burns: take the rest out
    U, V, S = np.concatenate([u, u[::-1]]), np.concatenate([v, -v[::-1]]), np.concatenate([swell, swell[::-1]])      # (mirrored: nothing blows through the ground)
    fu, fv = np.fft.fft2(U), np.fft.fft2(V); d = (KX * fu + KY * fv + 1j * np.fft.fft2(S)) / K2; d[0, 0] = 0
    return np.real(np.fft.ifft2(fu - KX * d))[:H].astype(np.float32), np.real(np.fft.ifft2(fv - KY * d))[:H].astype(np.float32)

def slice_of_fire(seed, middle, wide, tall):
    rng = np.random.default_rng(seed); u = v = heat = np.zeros((H, W), np.float32)
    bed = np.exp(-(np.abs(X[0] - W * middle) / (W * wide)) ** 3.2); jets = smooth_noise(rng, 512, W, 7, 6) + .8 * smooth_noise(rng, 512, W, 16, 15)
    gusts = [(smooth_noise(rng, 512, W, s, s), power, up) for s, power, up in ((3.5, 1.9, 2.4), (8, 4.2, 1.9), (19, 6.5, 1.2))]
    shots, start = [], 170
    for step in range(start + (FRAMES + OVER) * EVERY):
        gas = np.clip(.72 + .42 * jets[step % 512], 0, 1.35) * bed; low = np.exp(-(Y / 5) ** 2)
        heat = np.maximum(heat, low * gas[None, :]); v = v + low * (1.9 * gas[None, :] - v) * .5
        for psi, power, up in gusts:                             # whirls that travel upwards with it and turn slowly into others
            p = psi[(np.arange(H) - int(step * up)) % 512]; rough = np.clip(heat * 1.6, 0, 1) * .055 * power
            u = u + rough * np.gradient(p, axis=0) * 3; v = v - rough * np.gradient(p, axis=1) * 3
        v = v + heat * .105
        u, v = wind(u, v, np.clip(heat - .35, 0, 1) * .020)
        x, y = X - u, Y - v; heat, u, v = carried(heat, x, y), carried(u, x, y) * .985, carried(v, x, y) * .985
        heat = np.maximum(heat - .0105 / tall - .010 * heat, 0)
        if step >= start and (step - start) % EVERY == 0: shots.append(heat.copy())
    return [shots[i] if i >= OVER else shots[i] * (i / OVER) + shots[i + FRAMES] * (1 - i / OVER) for i in range(FRAMES)]      # the end runs into the beginning

slices = [slice_of_fire(3, .48, .24, 1.25), slice_of_fire(11, .54, .20, 1.0), slice_of_fire(29, .45, .18, .8), slice_of_fire(41, .51, .22, .65)]
SEEN = (34, 158, 0, 84)                                          # the part of the air that is on the picture: left, right, ground, top. It is drawn taller than wide: flames are long
STOPS = [0, .06, .18, .36, .56, .76, .92, 1]; RED = [0, 38, 150, 236, 255, 255, 255, 255]; GREEN = [0, 4, 30, 88, 148, 202, 236, 250]; BLUE = [0, 0, 3, 8, 24, 76, 158, 214]
sheet = Image.new("RGB", (COLS * TILE[0], FRAMES // COLS * TILE[1]))
l, r, g, top = SEEN; x, y = X[g:top, l:r], Y[g:top, l:r]
rim = np.clip(np.minimum(x - l, r - 1 - x) / 14, 0, 1) ** 1.5 * np.clip((top - 1 - y) / 20, 0, 1) * np.clip((y + 1 - 11 * ((x - (l + r) / 2) / ((r - l) / 2)) ** 2) / 8, 0, 1) ** .8      # nothing touches the rim of its picture, and the foot is round and soft
for i in range(FRAMES):
    light = sum(np.clip((s[(i + n * 9) % FRAMES][g:top, l:r] - .08) / .72, 0, 1) ** 1.6 * w for n, (s, w) in enumerate(zip(slices, (1.3, 1.1, 1.0, .9))))
    glow = 1 - np.exp(-1.25 * light); glow *= rim
    picture = np.stack([np.interp(glow, STOPS, c) for c in (RED, GREEN, BLUE)], -1).astype(np.uint8)[::-1]
    sheet.paste(Image.fromarray(picture).resize(TILE, Image.LANCZOS), (i % COLS * TILE[0], i // COLS * TILE[1]))
sheet.save(OUT, quality=80, method=6)
print(OUT, sheet.size, f"{OUT.stat().st_size // 1024} KB")
