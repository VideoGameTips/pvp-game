#!/usr/bin/env python3
"""Makes public/blast-frames.webp: one explosion in 36 pictures, from the flash to the last smoke (blast.js plays them).

  python3 tools/make-blast.py [out.webp]       needs numpy and Pillow; about a minute

It is not painted. Slices of air are simulated: a ball of burning gas is pushed apart, whirls tear at its rim, what is hot rises, it cools from the outside
and turns into soot. Several slices lie behind each other, and each one hides what is behind it as far as it is thick. The left half of the sheet is what
you see (fire, and smoke with light from above), the right half how much of what is behind it is covered.
"""
import pathlib, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

N, FRAMES, EVERY, COLS, TILE = 264, 36, 3, 6, 144               # the air in cells (square), pictures, steps between two, in a row, size of each
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent / "public" / "blast-frames.webp")
Y, X = np.mgrid[0:N, 0:N].astype(np.float32)                    # row 0 is below
K = np.fft.fftfreq(N) * 2 * np.pi; KX, KY = K[None, :], K[:, None]; FINE = KX ** 2 + KY ** 2; K2 = FINE.copy(); K2[0, 0] = 1
MID, WIDE = N / 2, N * .335                                      # the middle, and how far the ball gets

def carried(field, x, y):                                        # what was where the wind comes from
    y0, x0 = np.floor(y).astype(int), np.floor(x).astype(int); fy, fx = y - y0, x - x0; at = lambda j, i: field[j % N, i % N]
    return ((at(y0, x0) * (1 - fx) + at(y0, x0 + 1) * fx) * (1 - fy) + (at(y0 + 1, x0) * (1 - fx) + at(y0 + 1, x0 + 1) * fx) * fy).astype(np.float32)

def blurred(a, s): return np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-.5 * FINE * s * s))).astype(np.float32)
def noise(rng, s): a = blurred(rng.standard_normal((N, N)), s); return a / a.std()
def still(u, v): fu, fv = np.fft.fft2(u), np.fft.fft2(v); d = (KX * fu + KY * fv) / K2; return np.real(np.fft.ifft2(fu - KX * d)).astype(np.float32), np.real(np.fft.ifft2(fv - KY * d)).astype(np.float32)      # air is not pressed together

def slice_of_blast(job):
    seed, size, heat0 = job; rng = np.random.default_rng(seed); dx, dy = X - MID, Y - MID + N * .06; r = np.hypot(dx, dy) + 1e-3; a = np.arctan2(dy, dx)
    lumps = 1 + .16 * sum(np.sin(k * a + rng.uniform(0, 6.28)) * rng.uniform(.4, 1) / k ** .5 for k in range(2, 11)) + .11 * noise(rng, 5) + .06 * noise(rng, 2.2)      # nothing bursts evenly
    end = WIDE * size; R = lambda t: end * (1 - .66 * np.exp(-t / 5.5)); body = 1 / (1 + np.exp((r - R(0) * lumps) / 1.6)); cools = np.clip(noise(rng, 9), -1, 2)
    rimless = np.clip((N / 2 - 1 - np.maximum(np.abs(X - MID), np.abs(Y - MID))) / 12, 0, 1) ** .25      # what blows out of the picture is gone
    heat, soot = (body * heat0 * (1 + .13 * noise(rng, 4) + .10 * noise(rng, 1.8))).astype(np.float32), body.astype(np.float32); u = v = np.zeros((N, N), np.float32); shots = []
    whirls = [(noise(rng, s), p, turn) for s, p, turn in ((1.8, .75, 1.6), (3.4, 1.7, 1.1), (7, 3.3, .7), (16, 4.6, .4))]
    for step in range(FRAMES * EVERY):
        if step % EVERY == 0: shots.append((heat.copy(), soot.copy()))
        push = (R(step + 1) - R(step)) / R(step); out = np.where(r < R(step) * 1.05, 1, (R(step) * 1.05 / r) ** 2) * push * (1 + 1.2 * (lumps - 1))      # everything moves away from the middle, the lumps further
        rough = np.clip(blurred(soot, 2) * 1.3, 0, 1) * (.030 + .075 * np.exp(-step / 26))
        for psi, power, turn in whirls:
            p = np.roll(psi, (int(step * turn), int(step * turn * .4)), (0, 1)); u = u + rough * power * np.gradient(p, axis=0) * 3; v = v - rough * power * np.gradient(p, axis=1) * 3
        v = v + heat * .036 + soot * .0035                       # what is hot rises, and takes the smoke along
        u, v = still(u, v); x, y = X - u - dx * out, Y - v - dy * out
        heat, soot, u, v = carried(heat, x, y), carried(soot, x, y), carried(u, x, y) * .965, carried(v, x, y) * .965
        rim = 1 - np.clip(blurred(soot, 5) * 1.35, 0, 1); heat = np.clip(heat - .0068 - (.028 + .010 * cools) * heat ** 2 - .105 * rim * heat, 0, None)      # it cools at the rim first, and not evenly
        soot = np.clip(soot - .0012 - .0060 * soot * (step > 40) - .0030 * rim, 0, 1.2) * rimless; heat *= rimless
    return shots

STOPS = [0, .10, .22, .38, .56, .74, .90, 1.05]; RED = [0, 52, 158, 236, 255, 255, 255, 255]; GREEN = [0, 6, 34, 92, 150, 204, 238, 252]; BLUE = [0, 0, 4, 10, 30, 92, 176, 232]
SMOKE = np.array([112, 103, 95], np.float32)
def picture(slices, i):
    seen, left = np.zeros((N, N, 3), np.float32), np.zeros((N, N), np.float32); fade = np.clip((FRAMES - i) / 19, 0, 1) ** 1.35
    for heat, soot in (s[i] for s in slices):
        cover = 1 - np.exp(-2.1 * soot ** 1.5 * fade); hot = np.maximum(heat, blurred(heat, 2.4) * .95 * np.exp(-i / 11)); fire = np.stack([np.interp(hot, STOPS, c) for c in (RED, GREEN, BLUE)], -1)      # (at first it glows to its very rim)
        above = np.cumsum(blurred(soot, 1.5)[::-1], 0)[::-1]; lit = .36 + .74 * np.exp(-above / 15) + .09 * np.clip(np.gradient(-blurred(soot, 2), axis=0) * 9, -1, 2)      # light from above, less the more smoke lies over it
        glow = blurred(np.clip(heat - .12, 0, 1), 6)[..., None] * np.array([120, 40, 8], np.float32)      # the fire inside shines on the smoke round it
        own = fire * np.clip(hot * 5, 0, 1)[..., None] + (SMOKE * lit[..., None] + glow) * (1 - np.clip(hot * 3.2, 0, 1))[..., None]
        seen = own * cover[..., None] + seen * (1 - cover)[..., None]; left = 1 - (1 - left) * (1 - cover)
    edge = np.clip((N / 2 - 3 - np.maximum(np.abs(X - MID), np.abs(Y - MID))) / 16, 0, 1); return seen * edge[..., None], left * edge

if __name__ == "__main__":
    with ProcessPoolExecutor(5) as crew: slices = list(crew.map(slice_of_blast, ((2, .80, 1.25), (7, .93, 1.2), (13, 1.0, 1.15), (21, .90, 1.2), (34, .72, 1.3))))      # from behind to the front
    sheet = Image.new("RGB", (COLS * TILE * 2, FRAMES // COLS * TILE))
    for i in range(FRAMES):
        seen, left = picture(slices, i)
        for half, part in enumerate((np.clip(seen, 0, 255), np.repeat((left * 255)[..., None], 3, -1))):
            sheet.paste(Image.fromarray(part.astype(np.uint8)[::-1]).resize((TILE, TILE), Image.LANCZOS), (i % COLS * TILE + half * COLS * TILE, i // COLS * TILE))
    sheet.save(OUT, quality=78, method=6); print(OUT, sheet.size, f"{OUT.stat().st_size // 1024} KB")
