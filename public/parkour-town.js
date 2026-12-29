// 🏃 PARKOUR: the things that stand about on the roofs, the town round the course, and what moves in it. Only to look at: what you can bump into is said in
// parkour-map.js. PVP_PARKOUR_TOWN(kit, group) gives { things, town(course), update(dt) }.
(() => {
  'use strict';
  const METAL = 0xd3d8dc, GRILL = 0x4a5364, SHADE = 0x2c3447;
  window.PVP_PARKOUR_TOWN = (K, G) => {
    const { PAINT: C, seeded, pick, lit, glow, quad, box, mid, round, rod, ball, at, outThere, walls, floor, sheet } = K;
    const fans = [], cloths = [], steam = [], perches = [], people = [];                                       // what moves: filled in while drawing, set going in moving()
    const shine = { mat: glow };

    // ── things ── each is drawn round the middle of its foot, its front to +z
    const things = {
      ac() { mid(0, .14, 0, 1.7, 1, 1, METAL); for (const x of [-.7, .7]) mid(x, 0, 0, .12, .14, .9, SHADE); mid(-.3, .3, .505, .92, .68, .02, GRILL); for (let i = 0; i < 5; i++) mid(-.3, .37 + i * .13, .52, .92, .035, .02, 0x9aa5b3); mid(.55, .5, .505, .3, .4, .02, 0xb4bcc6); round(0, 1.14, 0, .42, .42, .05, SHADE, { sides: 14 }); fans.push(spot(0, 1.21, 0)); },
      vent(h = .9) { round(0, 0, 0, .15, .15, h, METAL, { sides: 8 }); round(0, h, 0, .34, .08, .2, 0xb3bac4, { sides: 8 }); steam.push(spot(0, h + .25, 0)); },
      elbow() { round(0, 0, 0, .28, .28, .9, METAL, { sides: 10 }); rod([0, .9, -.05], [0, .9, .55], .28, METAL, { sides: 10 }); mid(0, .68, .56, .44, .44, .03, SHADE); },
      tank() { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod([x, 0, z], [x * .86, 1.9, z * .86], .08, C.iron, { sides: 4 }); for (const s of [-1, 1]) { rod([-.95, .3, s * .95], [.9, 1.7, s * .88], .04, C.iron, { sides: 4 }); rod([s * .95, .3, .95], [s * .88, 1.7, -.9], .04, C.iron, { sides: 4 }); } mid(0, 1.85, 0, 2.5, .14, 2.5, C.iron); round(0, 1.99, 0, 1.3, 1.22, 2.3, 0xa26c45, { sides: 14 }); for (const y of [2.25, 2.95, 3.65]) round(0, y, 0, 1.33, 1.3, .07, 0x4b3a35, { sides: 14, cap: false }); round(0, 4.29, 0, 1.45, 0, .85, 0x6e4a3b, { sides: 14 }); },
      stairs() { mid(0, 0, 0, 3, 2.5, 2.6, C.pale); mid(0, 2.5, 0, 3.3, .16, 2.9, 0xb9ad9d); mid(-.4, 0, 1.31, 1.1, 2.05, .05, 0x5d7f86); mid(-.4, 0, 1.33, 1.24, 2.15, .02, 0xb9ad9d); mid(.02, .98, 1.36, .08, .12, .05, SHADE); mid(-.4, 2.24, 1.4, .34, .1, .16, 0xffe0a0, shine); mid(.95, 1.1, 1.31, .7, .7, .04, 0x85aacb); mid(.95, 1.1, 1.3, .84, .84, .03, 0xb9ad9d); },
      skylight(w = 2.6, d = 1.8) { mid(0, 0, 0, w + .2, .3, d + .2, 0xb9bec8, { skip: 'bt' }); quad(glow, [-w / 2, .3, d / 2], [w / 2, .3, d / 2], [w / 2, .8, 0], [-w / 2, .8, 0], 0xffd695); quad(glow, [w / 2, .3, -d / 2], [-w / 2, .3, -d / 2], [-w / 2, .8, 0], [w / 2, .8, 0], 0xffc873); for (const s of [-1, 1]) quad(lit, [s * w / 2, .3, s * d / 2], [s * w / 2, .3, -s * d / 2], [s * w / 2, .8, 0], [s * w / 2, .8, 0], 0xb9bec8); for (let i = 0; i <= 4; i++) { const x = -w / 2 + i * w / 4; rod([x, .32, d / 2], [x, .83, 0], .03, 0x7a8496, { sides: 4 }); rod([x, .32, -d / 2], [x, .83, 0], .03, 0x7a8496, { sides: 4 }); } mid(0, .79, 0, w, .06, .07, 0x7a8496); },
      antenna(h = 4) { rod([0, 0, 0], [0, h, 0], .05, C.iron, { sides: 4 }); for (let i = 0; i < 4; i++) mid(0, h - .3 - i * .32, 0, 1.3 - i * .18, .04, .04, 0x9aa3b2); mid(0, h - .75, 0, .04, .04, 1.1, 0x9aa3b2); mid(0, h, 0, .09, .09, .09, 0xff5648, shine); },
      dish() { rod([0, 0, 0], [0, .7, 0], .06, C.iron, { sides: 4 }); at(0, .95, .1, 0, () => { for (let i = 0; i < 10; i++) { const p = i / 10 * 6.2832, q = (i + 1) / 10 * 6.2832, e = w => [Math.sin(w) * .62, Math.cos(w) * .62 + .1, .30 - Math.cos(w) * .22]; quad(lit, [0, 0, .02], e(q), e(p), e(p), C.white); quad(lit, [0, 0, .02], e(p), e(q), e(q), 0xb8c0ca); } rod([0, -.3, .16], [0, .16, .62], .025, C.iron, { sides: 4 }); mid(0, .13, .62, .1, .1, .1, C.iron); }); },
      planter(w = 2.4, d = .9, seed = 3) { const r = seeded(seed * 17 + 5); mid(0, 0, 0, w, .5, d, C.wood); mid(0, .5, 0, w + .1, .07, d + .1, 0x8d5f3a); mid(0, .5, 0, w - .1, .09, d - .1, 0x4e3b34); for (let x = -w / 2 + .3; x < w / 2 - .15; x += .42) ball(x, .74 + r() * .14, (r() - .5) * .2, .28 + r() * .12, pick(r, [0x5c9a4e, 0x6fae55, 0x4c8748, 0x7fb75c])); },
      pot(seed = 2) { const r = seeded(seed * 31 + 7); round(0, 0, 0, .3, .42, .6, 0xc26c4a, { sides: 8 }); rod([0, .5, 0], [.05, 1.5, 0], .05, 0x6b4a36, { sides: 4 }); ball(0, 1.9, 0, .62, pick(r, [0x5c9a4e, 0x6fae55, 0x4c8748])); ball(.3, 1.6, .15, .4, 0x528f4a); },
      parasol(color = 0x3f8f8b) { rod([0, 0, 0], [0, 2.4, 0], .045, 0xe5ded2, { sides: 6 }); for (let i = 0; i < 8; i++) { const p = i / 8 * 6.2832, q = (i + 1) / 8 * 6.2832; quad(lit, [Math.sin(p) * 1.5, 2.05, Math.cos(p) * 1.5], [Math.sin(q) * 1.5, 2.05, Math.cos(q) * 1.5], [0, 2.6, 0], [0, 2.6, 0], i % 2 ? color : C.white); quad(lit, [Math.sin(q) * 1.5, 2.04, Math.cos(q) * 1.5], [Math.sin(p) * 1.5, 2.04, Math.cos(p) * 1.5], [0, 2.58, 0], [0, 2.58, 0], 0x9aa09c); } round(0, .72, 0, .5, .5, .05, C.wood, { sides: 10 }); for (const s of [-1, 1]) { round(s * .95, .42, .1, .2, .2, .05, 0x8d5f3a, { sides: 8 }); rod([s * .95, 0, .1], [s * .95, .42, .1], .04, C.iron, { sides: 4 }); } },
      crate(s = 1) { mid(0, 0, 0, s, s, s, C.wood); for (const x of [-1, 1]) for (const z of [-1, 1]) mid(x * (s / 2 - .05), 0, z * (s / 2 - .05), .13, s + .015, .13, 0x8d5f3a); for (const y of [0, s - .1]) for (const z of [-1, 1]) { mid(0, y + .005, z * s / 2, s, .1, .03, 0x8d5f3a, { skip: '' }); mid(z * s / 2, y + .005, 0, .03, .1, s, 0x8d5f3a, { skip: '' }); } },
      bricks(seed = 1) { const r = seeded(seed * 13 + 3); mid(0, 0, 0, 1.3, .14, 1.1, 0x9b7550); for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) if (y < 4 || r() < .6) mid(-.45 + x * .3, .14 + y * .16, 0, .29, .155, 1, pick(r, [0xb0593f, 0xa65038, 0xbc6547])); },
      sacks() { mid(0, 0, 0, 1.3, .14, 1.1, 0x9b7550); for (let y = 0; y < 3; y++) for (const x of [-.32, .32]) mid(x + (y % 2 ? .05 : 0), .14 + y * .22, 0, .6, .21, .95, y % 2 ? 0xd8d2c4 : 0xc9c2b2); },
      rebar() { for (let i = 0; i < 7; i++) rod([-2 + i * .02, .06 + (i % 3) * .08, -.18 + (i % 4) * .11], [2 + i * .02, .06 + (i % 3) * .08, -.18 + (i % 4) * .11], .035, 0x8a5a48, { sides: 4 }); for (const x of [-1.4, 1.4]) mid(x, 0, 0, .12, .3, .5, C.wood); },
      barrel(color = 0x3f7f86) { round(0, 0, 0, .3, .3, .9, color, { sides: 10 }); for (const y of [.02, .43, .86]) round(0, y, 0, .32, .32, .05, SHADE, { sides: 10, cap: y > .8 }); },
      barrier() { for (const x of [-.7, .7]) { mid(x, 0, 0, .1, 1, .1, C.pale); mid(x, 0, 0, .1, .06, .6, SHADE); } for (const y of [.45, .8]) for (let i = 0; i < 6; i++) mid(-.75 + i * .3, y, .06, .3, .18, .04, i % 2 ? 0xf7f4ee : 0x3b4252); },
      solar(w = 3) { for (const x of [-w / 2 + .3, w / 2 - .3]) { rod([x, 0, -.5], [x, 1.02, -.5], .04, METAL, { sides: 4 }); rod([x, 0, .5], [x, .34, .5], .04, METAL, { sides: 4 }); } quad(lit, [-w / 2, .32, .62], [w / 2, .32, .62], [w / 2, 1.06, -.58], [-w / 2, 1.06, -.58], 0x27406f); quad(lit, [w / 2, .28, .62], [-w / 2, .28, .62], [-w / 2, 1.02, -.58], [w / 2, 1.02, -.58], 0x9aa3b2); for (let i = 0; i <= Math.round(w / .75); i++) { const x = -w / 2 + i * w / Math.round(w / .75); rod([x, .335, .62], [x, 1.075, -.58], .018, 0xb9cbe6, { sides: 4 }); } for (const k of [0, .5, 1]) rod([-w / 2, .335 + .74 * k, .62 - 1.2 * k], [w / 2, .335 + .74 * k, .62 - 1.2 * k], .018, 0xb9cbe6, { sides: 4 }); },
      chimney(h = 1.7) { mid(0, 0, 0, 1, h, .8, 0xa25a42); mid(0, h, 0, 1.2, .16, 1, 0xd9c8b0); for (const x of [-.25, .25]) round(x, h + .16, 0, .14, .12, .4, 0x7a4a3a, { sides: 8 }); steam.push(spot(0, h + .7, 0)); },
      chair(color = 0x3f8f8b) { quad(lit, [-.32, .3, .7], [.32, .3, .7], [.32, .34, -.1], [-.32, .34, -.1], color); quad(lit, [-.32, .34, -.1], [.32, .34, -.1], [.32, .95, -.65], [-.32, .95, -.65], color); quad(lit, [.32, .32, -.1], [-.32, .32, -.1], [-.32, .93, -.65], [.32, .93, -.65], 0xb9ad9d); for (const x of [-.32, .32]) { rod([x, 0, .6], [x, .32, .6], .025, C.wood, { sides: 4 }); rod([x, 0, -.5], [x, .95, -.65], .025, C.wood, { sides: 4 }); } },
      lamps(a, b, n = 12, sag = .7) { let was = a; for (let i = 1; i <= n; i++) { const k = i / n, p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(Math.PI * k) * sag, a[2] + (b[2] - a[2]) * k]; rod(was, p, .012, SHADE, { sides: 3 }); if (i < n) mid(p[0], p[1] - .17, p[2], .11, .15, .11, pick(seeded(i * 91 + 3), [0xffe3a0, 0xffd27a, 0xfff0c8]), shine); was = p; } },
      line(w = 5, seed = 1) { const r = seeded(seed * 71 + 9); for (const s of [-1, 1]) { rod([s * w / 2, 0, 0], [s * w / 2, 1.9, 0], .04, 0xc9c2b2, { sides: 4 }); mid(s * w / 2, 1.8, 0, .05, .05, .7, 0xc9c2b2); } for (const z of [-.28, .28]) { rod([-w / 2, 1.83, z], [w / 2, 1.83, z], .01, C.pale, { sides: 3 }); for (let x = -w / 2 + .6; x < w / 2 - .5; x += .85 + r() * .4) cloths.push({ m: spot(x, 1.82, z), w: .55 + r() * .3, h: .6 + r() * .5, color: pick(r, [0xf7f4ee, 0x7fb6c9, 0xe9b7a4, 0xf1d9a0, 0xa9c79a, 0xc9b6dc]), t: r() * 6 }); } },
    };
    // where a thing that moves stands in the world (called while it is drawn)
    let place = new THREE.Matrix4(); const spot = (x, y, z) => place.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));
    const put = (what, x, y, z, turn = 0, ...how) => { const was = place; place = was.clone().multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z)); at(x, y, z, turn, () => things[what](...how)); place = was; };

    // ── the town ──
    const AVENUES = [[-27, -15], [14, 26], [58, 70], [-77, -65], [106, 118]], CROSSINGS = [[112, 124], [9, 21], [-41, -29], [-90, -68], [-184, -172]], TOWN = { x0: -150, x1: 190, z0: -184, z1: 180 };
    const between = (streets, a, b) => { const s = [...streets].sort((p, q) => p[0] - q[0]), out = []; let from = a; for (const [p, q] of s) { if (p > from) out.push([from, p]); from = Math.max(from, q); } if (b > from) out.push([from, b]); return out; };
    function roofLife(r, x0, z0, x1, z1, y, much) {
      const w = x1 - x0, d = z1 - z0, spots = [[.25, .28], [.72, .3], [.3, .72], [.74, .74]].sort(() => r() - .5).slice(0, much);
      for (const [a, b] of spots) { const x = x0 + w * a, z = z0 + d * b, turn = pick(r, [0, 1.5708, 3.1416, -1.5708]), what = r();
        if (what < .22) { put('ac', x, y, z, turn); if (r() < .5) put('ac', x + 2, y, z, turn); } else if (what < .34) put('tank', x, y, z, turn); else if (what < .48) put('stairs', x, y, z, turn); else if (what < .58) put('skylight', x, y, z, turn); else if (what < .68) put('solar', x, y, z, 0, 3.6); else if (what < .76) put('line', x, y, z, turn, 4.5, 1 + r() * 90 | 0); else if (what < .84) { put('parasol', x, y, z, turn, pick(r, [0x3f8f8b, 0x7a5a8f, 0x5a7f4a])); put('planter', x, y, z + 2.2, 0, 2.4, .9, 1 + r() * 50 | 0); } else if (what < .92) { put('chimney', x, y, z, turn); put('vent', x + 1.6, y, z, 0); } else put('antenna', x, y, z, turn, 3 + r() * 3); }
      if (r() < .5) put('vent', x0 + w * .5, y, z0 + d * .5, 0, .7 + r() * .5);
    }
    // The course is a list of roofs { x0, z0, x1, z1, top }. Near them the houses are low (nobody can jump over there), and no house stands in their sun.
    function town(course) {
      const r = seeded(20261), gap = (l, c) => Math.hypot(Math.max(0, c.x0 - l.x1, l.x0 - c.x1), Math.max(0, c.z0 - l.z1, l.z0 - c.z1));
      quad(lit, [-420, -.02, 420], [470, -.02, 420], [470, -.02, TOWN.z0], [-420, -.02, TOWN.z0], 0x59607a);
      for (const [x0, x1] of between(AVENUES, TOWN.x0, TOWN.x1)) for (const [z0, z1] of between(CROSSINGS, TOWN.z0, TOWN.z1)) {
        box(x0, 0, z0, x1, .16, z1, 0xb7afa8);
        const across = Math.max(1, Math.round((x1 - x0) / 13)), deep = Math.max(1, Math.round((z1 - z0) / 13)), w = (x1 - x0 - 3) / across, d = (z1 - z0 - 3) / deep;
        for (let i = 0; i < across; i++) for (let k = 0; k < deep; k++) {
          const l = { x0: x0 + 1.5 + i * w + r() * .7, z0: z0 + 1.5 + k * d + r() * .7 }; l.x1 = l.x0 + w - r() * 1.6; l.z1 = l.z0 + d - r() * 1.6;
          let near = Infinity, top = 0, most = 90; for (const c of course) { const g = gap(l, c); if (g < near) { near = g; top = c.top; } if (l.x1 <= c.x0) most = Math.min(most, c.top + (g - 2) * .5); }
          if (near < .6) continue;
          const dice = r(), tall = near < 13 ? Math.max(4, top - 8 - dice * 5) : near < 34 ? 9 + dice * dice * 26 : near < 80 ? 14 + dice * 34 : 18 + dice * dice * 62, h = Math.min(most, tall);
          const name = h > 34 ? pick(r, ['tower', 'dusk', 'office', 'slate']) : h > 19 ? pick(r, ['brick', 'office', 'rose', 'slate', 'cream', 'tower']) : pick(r, ['brick', 'cream', 'rose', 'sand', 'sand', 'brick']), light = pick(r, [0xffffff, 0xf4eee8, 0xe8e4ee, 0xfff4e6]);
          const draw = () => {
            walls(l.x0, l.z0, l.x1, l.z1, h, name, { color: light }); const rim = pick(r, [0xe3d8c6, 0xb9b4b0, 0xcfc0ab]); box(l.x0 - .15, h - .45, l.z0 - .15, l.x1 + .15, h + .35, l.z1 + .15, rim, { skip: 'bt' });
            box(l.x0 + .2, h - .05, l.z0 + .2, l.x1 - .2, h, l.z1 - .2, pick(r, [0xa59d9a, 0x9b8a80, 0x8f93a3, 0xb5a893]), { skip: 'bnsew' }); for (const [a, b, c, e] of [[l.x0 - .15, l.z0 - .15, l.x1 + .15, l.z0 + .2], [l.x0 - .15, l.z1 - .2, l.x1 + .15, l.z1 + .15], [l.x0 - .15, l.z0 + .2, l.x0 + .2, l.z1 - .2], [l.x1 - .2, l.z0 + .2, l.x1 + .15, l.z1 - .2]]) box(a, h, b, c, h + .35, e, rim, { skip: near < 60 ? 'b' : 'bnsew' });
            if (near < 48) roofLife(r, l.x0 + .8, l.z0 + .8, l.x1 - .8, l.z1 - .8, h, near < 26 ? 3 : 2); else if (h > 40 && r() < .5) { mid((l.x0 + l.x1) / 2, h, (l.z0 + l.z1) / 2, 4, 3, 4, rim); rod([(l.x0 + l.x1) / 2, h + 3, (l.z0 + l.z1) / 2], [(l.x0 + l.x1) / 2, h + 11, (l.z0 + l.z1) / 2], .12, C.iron, { sides: 4 }); mid((l.x0 + l.x1) / 2, h + 11, (l.z0 + l.z1) / 2, .5, .5, .5, 0xff5648, shine); }
          };
          if (near > 62) outThere(draw); else draw();
        }
      }
      streets(r); railway(r); sea(r);
    }
    function streets(r) {
      const paintLine = (x0, z0, x1, z1) => quad(lit, [x0, .01, z1], [x1, .01, z1], [x1, .01, z0], [x0, .01, z0], 0xe9e6e0);
      outThere(() => {
        for (const [x0, x1] of AVENUES.slice(0, 3)) { const m = (x0 + x1) / 2; for (let z = -170; z < 130; z += 6) if (!CROSSINGS.some(([a, b]) => z + 3 > a && z < b)) paintLine(m - .09, z, m + .09, z + 3); }
        for (const [z0, z1] of CROSSINGS.slice(0, 3)) { const m = (z0 + z1) / 2; for (let x = -100; x < 130; x += 6) if (!AVENUES.some(([a, b]) => x + 3 > a && x < b)) paintLine(x, m - .09, x + 3, m + .09); }
        for (const [x0, x1] of AVENUES.slice(0, 3)) for (const [z0, z1] of CROSSINGS.slice(1, 4)) for (let x = x0 + .8; x < x1 - .8; x += 1.3) { paintLine(x, z1 + .4, x + .65, z1 + 3); paintLine(x, z0 - 3, x + .65, z0 - .4); }
      });
      for (const [x0, x1] of AVENUES.slice(0, 3)) for (const [x, s] of [[x0 - .9, 1], [x1 + .9, -1]]) for (let z = -166; z < 120; z += 11) {
        if (CROSSINGS.some(([a, b]) => z > a - 2 && z < b + 2) || r() < .25 || x > 28 && x < 58 && z < -44) continue;
        if (r() < .7) { const h = 3.4 + r() * 1.6; rod([x, .1, z], [x, h, z], .14, 0x6b4a3a, { sides: 5 }); ball(x, h + .7, z, 1.5 + r() * .5, pick(r, [0x5f9a4b, 0x74ab52, 0x4e8a49, 0xc9a24a, 0xd08a45])); ball(x + .7, h, z + .4, 1.1, 0x558f49); } else { rod([x, .1, z], [x, 5.2, z], .07, C.iron, { sides: 4 }); rod([x, 5.2, z], [x + s * 1.3, 5.3, z], .05, C.iron, { sides: 4 }); mid(x + s * 1.3, 5.12, z, .5, .12, .24, 0xffe2a4, shine); }
      }
    }
    // the elevated railway across the wide avenue: the train passes under your feet while you hang on the wire
    const RAIL = { z: -79, y: 8.4, from: -190, to: 230 };
    function railway() {
      const { z, y, from, to } = RAIL; outThere(() => { box(from, y - .9, z - 3.2, to, y, z + 3.2, 0xaaa7ad, { skip: '' }); for (const s of [-1, 1]) { box(from, y, z + s * 3.2 - .12, to, y + .9, z + s * 3.2 + .12, 0xc4beb8); box(from, y, z + s * 1.7 - .07, to, y + .14, z + s * 1.7 + .07, 0x6d7484); } });
      for (let x = -120; x < 170; x += 14) if (!AVENUES.some(([a, b]) => x > a - 1.5 && x < b + 1.5)) { mid(x, 0, z, 1.5, y - .9, 1.9, 0xb5b0ae); mid(x, y - 1.9, z, 1.9, 1, 5.6, 0xa19da2); }
      for (let x = -60; x < 110; x += 28) for (const s of [-1, 1]) { rod([x, y, z + s * 2.9], [x, y + 5.4, z + s * 2.9], .07, C.iron, { sides: 4 }); if (s > 0) rod([x, y + 5.3, z - 2.9], [x, y + 5.3, z + 2.9], .05, C.iron, { sides: 4 }); }
    }
    // Behind the last roof the town ends at the sea.
    function sea(r) {
      const z = TOWN.z0; outThere(() => {
        quad(lit, [-460, -1.2, z - 3], [520, -1.2, z - 3], [520, -1.2, z - 420], [-460, -1.2, z - 420], 0x3f86a6); box(-300, -2, z - 3.4, 340, .5, z, 0xcfc4b4, { skip: 'b' });
        for (let i = 0; i < 90; i++) { const x = -160 + r() * 400, w = 2 + r() * 7, at = z - 10 - r() * 190; quad(lit, [x, -1.17, at], [x + w, -1.17, at], [x + w, -1.17, at - .35], [x, -1.17, at - .35], pick(r, [0x9fd0dc, 0xd9ecec, 0x74b2c6])); }
        for (const x of [40, 46.5]) { box(x - .9, -1.4, z - 26, x + .9, .3, z - 3, 0x9a7550); for (let k = 0; k < 5; k++) for (const s of [-1, 1]) rod([x + s * .8, -1.6, z - 5 - k * 5], [x + s * .8, .9, z - 5 - k * 5], .1, 0x7a5a40, { sides: 5 }); }
        for (const [x, at2, s, sail] of [[14, 38, 1.2, 0xf7f4ee], [66, 62, 1.6, 0xf1d9a0], [92, 30, 1, 0xf7f4ee], [-22, 74, 1.7, 0xe9b7a4]]) at(x, -1.2, z - at2, .5, () => { box(-2.6, 0, -.8, 2.6, .8, .8, C.white, { skip: 'b' }); rod([0, .8, 0], [0, 7, 0], .07, C.wood, { sides: 4 }); quad(lit, [.15, 1.3, 0], [2.5, 1.3, 0], [.15, 6.8, 0], [.15, 6.8, 0], sail); quad(lit, [2.5, 1.3, -.02], [.15, 1.3, -.02], [.15, 6.8, -.02], [.15, 6.8, -.02], sail); quad(lit, [-2.2, 1.3, 0], [-.15, 1.3, 0], [-.15, 6, 0], [-.15, 6, 0], sail); quad(lit, [-.15, 1.3, -.02], [-2.2, 1.3, -.02], [-.15, 6, -.02], [-.15, 6, -.02], sail); }, s);
        for (let i = 0; i < 11; i++) { const x = -330 + i * 72 + r() * 40, y = 44 + r() * 46, w = 26 + r() * 40, h = 2.2 + r() * 2.6; for (const [dx, k] of [[0, 1], [-.5, .6], [.45, .7]]) { const at2 = x + dx * w, a = w * k, b = h * k; quad(glow, [at2 - a, y, z - 215], [at2, y - b, z - 215], [at2 + a, y, z - 215], [at2, y + b, z - 215], 0xffdcc0); } }
        // the great bridge
        const b = z - 150; box(-300, 14, b - 3, 340, 15.4, b + 3, 0x8d6a66); for (const x of [-60, 110]) { for (const s of [-1, 1]) box(x - 1.6, -2, b + s * 4 - 1, x + 1.6, 58, b + s * 4 + 1, 0xa1665c); for (const y of [30, 46, 56]) box(x - 1.4, y, b - 4, x + 1.4, y + 2, b + 4, 0xa1665c); }
        for (const s of [-1, 1]) { let was = null; for (let i = 0; i <= 24; i++) { const k = i / 24, x = -60 + 170 * k, y = 20 + 36 * (2 * k - 1) ** 2; if (was) rod(was, [x, y, b + s * 4], .32, 0xa1665c, { sides: 4 }); if (i % 2) rod([x, 15, b + s * 4], [x, y, b + s * 4], .1, 0xa1665c, { sides: 3 }); was = [x, y, b + s * 4]; } rod([-60, 56, b + s * 4], [-190, 15, b + s * 4], .32, 0xa1665c, { sides: 4 }); rod([110, 56, b + s * 4], [240, 15, b + s * 4], .32, 0xa1665c, { sides: 4 }); }
      });
    }

    // ── what moves ──
    const run = [];                                              // one function each, called every frame with (dt, t)
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), sway = new THREE.Matrix4(), white = new THREE.Color();
    const many = (geo, mat, n, shadow = false) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = shadow; m.userData.mapGlow = true; G.add(m); return m; };
    // small shapes with colours of their own: boxes [x0, y0, z0, x1, y1, z1, colour]
    function shape(list) {
      const P = [], N = [], K2 = [], c = new THREE.Color(); for (const [x0, y0, z0, x1, y1, z1, color] of list) { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed(); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); c.set(color); for (let i = 0; i < g.attributes.position.count; i++) K2.push(c.r, c.g, c.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K2, 3)); return g;
    }
    function moving() {
      const r = seeded(77);
      // fans on their boxes
      if (fans.length) { const f = many(shape([[-.36, 0, -.07, .36, .03, .07, 0xaab4c0], [-.07, 0, -.36, .07, .03, .36, 0xaab4c0]]), lit, fans.length), home = fans.map(m => p.setFromMatrixPosition(m).clone()); run.push((dt, t) => { home.forEach((h, i) => { if (Math.abs(h.z - camera.position.z) > 60) return; f.setMatrixAt(i, m4.compose(h, q.setFromEuler(e.set(0, t * 7 + i, 0)), one)); }); f.instanceMatrix.needsUpdate = true; }); home.forEach((h, i) => f.setMatrixAt(i, m4.compose(h, q.identity(), one))); }
      // washing in the wind
      if (cloths.length) { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, -.5, 0); const w = many(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), cloths.length); cloths.forEach((k, i) => w.setColorAt(i, white.set(k.color))); run.push((dt, t) => { cloths.forEach((k, i) => { p.setFromMatrixPosition(k.m); if (Math.abs(p.z - camera.position.z) > 60) { w.setMatrixAt(i, m4.copy(k.m).scale(one.set(k.w, k.h, 1))); return; } w.setMatrixAt(i, m4.copy(k.m).multiply(sway.makeRotationX(.22 + Math.sin(t * 2.1 + k.t) * .20 + Math.sin(t * 5.3 + k.t * 2) * .05)).scale(one.set(k.w, k.h, 1))); }); one.set(1, 1, 1); w.instanceMatrix.needsUpdate = true; }); }
      // cars: each on its lane, round and round
      const lanes = []; for (const [x0, x1] of AVENUES.slice(0, 3)) lanes.push({ x: x0 + 3.2, way: 1 }, { x: x1 - 3.2, way: -1 }); for (const [z0, z1] of CROSSINGS.slice(1, 3)) lanes.push({ z: z0 + 3.2, way: -1 }, { z: z1 - 3.2, way: 1 });
      const cars = []; for (const l of lanes) for (let i = 0; i < 6; i++) cars.push({ l, at: (i + r() * .6) * 48, v: l.x !== undefined ? 9 + (l.way > 0 ? 0 : 1.5) : 8, color: pick(r, [0xf7f4ee, 0xc9ced6, 0x4a5a78, 0x7a3f3a, 0x3f6f6a, 0xe8d9b0, 0x2f3546, 0x8a7a9a]), bus: r() < .1 });
      const car = many(shape([[-.9, .28, -2.1, .9, .85, 2.1, 0xffffff], [-.78, .85, -1.1, .78, 1.42, 1.35, 0x3a4660], [-.72, 1.42, -.95, .72, 1.5, 1.2, 0xffffff], ...[-1, 1].flatMap(s => [[s * .9 - .12, 0, -1.6, s * .9 + .12, .6, -1, 0x20242e], [s * .9 - .12, 0, 1, s * .9 + .12, .6, 1.6, 0x20242e]])]), lit, cars.length);
      const lampsOn = many(shape([[-.75, .5, -2.16, -.35, .7, -2.08, 0xfff3c8], [.35, .5, -2.16, .75, .7, -2.08, 0xfff3c8], [-.75, .55, 2.08, -.4, .7, 2.16, 0xff4a38], [.4, .55, 2.08, .75, .7, 2.16, 0xff4a38]]), glow, cars.length);
      cars.forEach((c, i) => car.setColorAt(i, white.set(c.color)));
      run.push(dt => { cars.forEach((c, i) => { c.at = (c.at + c.v * dt) % 290; const s = c.l.way * (c.at - 145) - 25; p.set(c.l.x ?? s + 45, .02, c.l.z ?? s); m4.compose(p, q.setFromEuler(e.set(0, c.l.x !== undefined ? (c.l.way > 0 ? Math.PI : 0) : (c.l.way > 0 ? -Math.PI / 2 : Math.PI / 2), 0)), one.set(1, c.bus ? 1.9 : 1, c.bus ? 1.7 : 1)); car.setMatrixAt(i, m4); lampsOn.setMatrixAt(i, m4); }); one.set(1, 1, 1); car.instanceMatrix.needsUpdate = lampsOn.instanceMatrix.needsUpdate = true; });
      // the train
      const wagon = [[-6.6, .5, -1.45, 6.6, 1.35, 1.45, 0x3f7f86], [-6.6, 1.35, -1.45, 6.6, 2.5, 1.45, 0x2f3a50], [-6.6, 2.5, -1.45, 6.6, 3.2, 1.45, 0xf1ede6], [-6.2, 3.2, -1.1, 6.2, 3.4, 1.1, 0xb9bec8], [-5.4, 0, -1.2, -3.2, .5, 1.2, 0x252a36], [3.2, 0, -1.2, 5.4, .5, 1.2, 0x252a36]], windows = []; for (let k = 0; k < 6; k++) for (const s of [-1, 1]) windows.push([-5.7 + k * 2, 1.5, s * 1.46 - .01, -4.3 + k * 2, 2.35, s * 1.46 + .01, 0xffdc94]);
      const train = many(shape(wagon), lit, 5), inside = many(shape(windows), glow, 5), way = RAIL.to - RAIL.from + 150; let ran = 120;
      run.push(dt => { ran = (ran + 21 * dt) % (way * 1.15); const head = RAIL.from + ran; for (let i = 0; i < 5; i++) { m4.makeTranslation(head - i * 13.6, RAIL.y + .14, RAIL.z); train.setMatrixAt(i, m4); inside.setMatrixAt(i, m4); } train.instanceMatrix.needsUpdate = inside.instanceMatrix.needsUpdate = true; api.train = head - 27; }); api.trainIn = seconds => { ran = 43 + 27 - RAIL.from - 21 * seconds; };      // (its middle under the wire in so many seconds)
      // gulls over the sea, pigeons on the roofs: these fly up when you come near
      const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.10, 0, 0, .16, -.5, .28, .05, 0, 0, .16, 0, 0, -.10, .5, .28, .05, 0, -.02, -.24, .05, 0, .2, -.05, 0, .2, -.05, .03, .2, .05, .03, .2, 0, .02, -.24], 3)); wing.computeVertexNormals();
      const birds = []; for (const [x, y, z] of perches) for (let i = 0; i < 7; i++) birds.push({ home: new THREE.Vector3(x + (r() - .5) * 2.6, y, z + (r() - .5) * 1.8), turn: r() * 6.28, up: 0, t: r() * 9, dir: new THREE.Vector3((r() - .5) * 1.6, 1, -.6 - r()).normalize() }); for (let i = 0; i < 10; i++) birds.push({ gull: true, r: 14 + r() * 26, y: 26 + r() * 16, t: r() * 60, v: .16 + r() * .1 });
      const flock = many(wing, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), birds.length); birds.forEach((b, i) => flock.setColorAt(i, white.set(b.gull ? 0xffffff : pick(r, [0x8d95a8, 0x767e94, 0xa9aebc]))));
      run.push((dt, t) => { birds.forEach((b, i) => {
        if (b.gull) { const a = b.t + t * b.v; p.set(46 + Math.cos(a) * b.r * 2, b.y + Math.sin(t * .4 + b.t), -205 + Math.sin(a) * b.r); m4.compose(p, q.setFromEuler(e.set(0, -a - Math.PI, -.25)), one.set(2.4, .4 + Math.abs(Math.sin(t * 3 + b.t)) * 1.3, 2.4)); flock.setMatrixAt(i, m4); return; }
        const close = b.home.distanceToSquared(camera.position) < 50; if (close && !b.up) b.up = .001; if (b.up) { b.up += dt; if (b.up > 14 && !close) b.up = 0; }
        if (!b.up) m4.compose(p.copy(b.home), q.setFromEuler(e.set(0, b.turn + Math.sin(t * .7 + b.t) * .6, 0)), one.set(.22, .05, 1)); else { const f = Math.min(b.up, 6); p.copy(b.home).addScaledVector(b.dir, f * (3 + f * 2.2)); m4.compose(p, q.setFromEuler(e.set(.3, Math.atan2(-b.dir.x, -b.dir.z), 0)), one.set(1, Math.sin(t * 22 + b.t) * 1.2, 1)); if (b.up > 6) m4.makeScale(0, 0, 0); } flock.setMatrixAt(i, m4);
      }); one.set(1, 1, 1); flock.instanceMatrix.needsUpdate = true; });
      // warm air out of the pipes
      const pipes = steam.map(m => new THREE.Vector3().setFromMatrixPosition(m)); let next = 0; run.push(dt => { if ((next -= dt) > 0) return; next = .16; const near = pipes.filter(s => s.distanceToSquared(camera.position) < 1600); if (near.length) { const s = pick(Math.random, near); PVP_SPECKS.add('puff', { at: { x: s.x, y: s.y, z: s.z }, v: { x: .5 + Math.random() * .4, y: 1 + Math.random() * .6, z: -.2 }, size: .3, color: 0xffffff, alpha: .3, life: 2.2, grow: 3 }); } });
      if (people.length) crowd(r);
      airship();
    }
    // people who came to watch: they hop, and the more so when a runner is near
    function crowd(r) {
      const shirt = many(shape([[-.24, .82, -.14, .24, 1.42, .14, 0xffffff], [-.36, 1.24, -.10, -.24, 1.86, .10, 0xffffff], [.24, 1.24, -.10, .36, 1.86, .10, 0xffffff]]), lit, people.length, true), rest = many(shape([[-.22, 0, -.12, -.02, .82, .12, 0x39435c], [.02, 0, -.12, .22, .82, .12, 0x39435c], [-.18, 1.46, -.18, .18, 1.84, .18, 0xe8b994], [-.20, 1.78, -.20, .20, 1.92, .20, 0x4b3428], [-.20, 1.5, -.21, .20, 1.86, -.14, 0x4b3428], [-.36, 1.86, -.10, -.24, 1.98, .10, 0xe8b994], [.24, 1.86, -.10, .36, 1.98, .10, 0xe8b994], [-.10, 1.62, .18, -.04, 1.72, .185, 0x23293a], [.04, 1.62, .18, .10, 1.72, .185, 0x23293a]]), lit, people.length, true);
      people.forEach((h, i) => { shirt.setColorAt(i, white.set(pick(r, [0xf7f4ee, 0x7fb6c9, 0xe9b7a4, 0xf1d9a0, 0x8dbb84, 0xb59ccd, 0x5d7f86, 0xd98a7a]))); h.t = r() * 6; h.v = 7 + r() * 3; h.tall = .92 + r() * .16; });
      const set = (h, i, hop) => { m4.compose(p.set(h.x, h.y + hop, h.z), q.setFromEuler(e.set(0, h.turn, 0)), one.set(h.tall, h.tall, h.tall)); shirt.setMatrixAt(i, m4); rest.setMatrixAt(i, m4); }; people.forEach((h, i) => set(h, i, 0)); one.set(1, 1, 1);
      run.push((dt, t) => { let any = false; people.forEach((h, i) => { const d = Math.abs(h.z - camera.position.z); if (d > 70) return; any = true; set(h, i, Math.max(0, Math.sin(t * h.v + h.t)) * (d < 26 ? .30 : .08)); }); one.set(1, 1, 1); if (any) shirt.instanceMatrix.needsUpdate = rest.instanceMatrix.needsUpdate = true; });
    }
    // the airship with the game's name on it: slowly round the town, high up
    function airship() {
      const ship = new THREE.Group(), hull = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshLambertMaterial({ color: 0xf4efe6 })); hull.scale.set(13, 3.6, 3.6); ship.add(hull);
      const gear = new THREE.Mesh(shape([[-2.6, -4.6, -.8, 2.2, -3.4, .8, 0x4a5a78], [-1.9, -4.2, -.82, 1.6, -3.7, .82, 0xffdc94], [-13.4, -.15, -3.4, -9.4, .15, 3.4, 0x3f8f8b], [-13.4, -3.4, -.15, -9.4, 3.4, .15, 0x3f8f8b]]), lit); ship.add(gear);
      const picture2 = paintedTexture(1024, 256, g => { g.clearRect(0, 0, 1024, 256); g.fillStyle = '#23293a'; g.font = 'italic 900 170px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('OUTBLAST', 512, 190); }), logo = new Image(); logo.onload = () => { const g = picture2.image.getContext('2d'); g.clearRect(0, 0, 1024, 256); const w = 256 * logo.width / logo.height; g.drawImage(logo, 512 - w / 2, 0, w, 256); picture2.needsUpdate = true; }; logo.src = 'outblast.webp';
      const name = new THREE.PlaneGeometry(1, 1, 12, 4), at3 = name.attributes.position; for (let i = 0; i < at3.count; i++) { const x = at3.getX(i) * 17, y = at3.getY(i) * 4.4; at3.setXYZ(i, x, y, 3.66 * Math.sqrt(Math.max(.02, 1 - (x / 13) ** 2 - (y / 3.6) ** 2)) + .06); } const sign = new THREE.MeshBasicMaterial({ map: picture2, transparent: true, depthWrite: false }); for (const s of [0, Math.PI]) { const m = new THREE.Mesh(name, sign); m.rotation.y = s; ship.add(m); }
      ship.traverse(o => { o.userData.mapGlow = true; }); G.add(ship); run.push((dt, t) => { const a = t * .012 + .9; ship.position.set(20 + Math.cos(a) * 95, 62 + Math.sin(t * .3) * .8, -70 - Math.sin(a) * 120); ship.rotation.y = Math.atan2(Math.cos(a) * 120, -Math.sin(a) * 95 ) ; });
    }
    let t = 0;
    const api = { things, put, town, moving, perch: (x, y, z) => perches.push([x, y, z]), fan: (x, y, z, turn) => people.push({ x, y, z, turn }), trainIn() {}, update(dt) { t += dt; for (const f of run) f(dt, t); } };
    return api;
  };
})();
