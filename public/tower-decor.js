// THE LOOKS OF THE ZOMBIE TOWER: ten places on top of one another, from the lobby to the roof. Looks only: what is solid is in mode-maps.js, which
// notes down every thing on every floor; here it becomes a car, a freezer, a desk, exactly as large as what stops you.
// The light is painted in: each corner of each face gets what the lamps throw on it, with the shadows of whatever stands between. So a floor costs its
// pictures (about eight draws) and no lamp, and only the floor you are on and its neighbours are drawn at all. A floor is made when you come near it.
(() => {
  'use strict';
  const { P: PICTURES, icon } = TOWER_PICTURES, { seeded } = DECOR;
  const HALF = TOWER_HALF, FH = TOWER_FH, CEIL = FH - TOWER_TH, TOP = TOWER_FLOORS - 1, BRIGHT = 1.8;       // (a colour is a byte, so everything is kept at 1 / BRIGHT and drawn BRIGHT times as bright)
  const linear = {}, lin = hex => linear[hex] ||= new THREE.Color(hex).toArray();
  const paints = {}, paintOf = name => paints[name] ||= (() => {
    const p = PICTURES[name], m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: name !== 'windows' && name !== 'sky', alphaTest: name === 'icons' ? .5 : 0 });
    if (p) { m.map = paintedTexture(p[0], p[1], (g, w, h) => p[2](g, w, h, seeded(name.length * 977 + name.charCodeAt(0) * 31 + 7)), 1); m.map.anisotropy = 8; }
    m.color.setScalar(BRIGHT); return m;
  })();

  // ── one floor in the making ──
  function brush(k) {
    const F = MAP_TOWER.floors[k], y0 = k * FH, place = placeOf(k), lists = {}, rnd = seeded(k * 7919 + 13), roof = k === TOP;
    const listOf = name => lists[name] ||= { p: [], uv: [], c: [], ix: [] };
    const lamps = MAP_TOWER.lamps.filter(l => l[3] === k).flatMap(([x, y, z, , c]) => (roof ? [0] : [-2.6, 0, 2.6]).map(dz => ({ x, y, z: z + dz, c: lin(c), n: roof ? 1 : 1 / 3 })));
    const solid = F.things.map(t => { const c = Math.abs(Math.cos(t.rot)), s = Math.abs(Math.sin(t.rot)), ex = (c * t.w + s * t.d) / 2, ez = (s * t.w + c * t.d) / 2; return [t.x - ex, t.x + ex, t.z - ez, t.z + ez, y0 + t.e + t.h]; });
    const shade = lin(place.shade), power = place.power, bounce = lin(place.lamp[0]).map(v => v * .16);
    // how much light falls on a spot: x, y, z and which way it looks
    const hidden = (x, y, z, l) => {
      const dx = l.x - x, dy = l.y - y, dz = l.z - z;
      for (const b of solid) {
        let t0 = 0, t1 = 1;
        if (Math.abs(dx) < 1e-6) { if (x < b[0] || x > b[1]) continue; } else { const p = (b[0] - x) / dx, q = (b[1] - x) / dx; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
        if (Math.abs(dz) < 1e-6) { if (z < b[2] || z > b[3]) continue; } else { const p = (b[2] - z) / dz, q = (b[3] - z) / dz; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); }
        if (t1 - t0 > .002 && y + dy * t0 < b[4] - .01) return true;
      }
      return false;
    };
    const out = [0, 0, 0];
    const light = (x, y, z, nx, ny, nz) => {
      let r = 0, g = 0, b = 0; const up = .82 + ny * .18, X = x + nx * .06, Y = y + ny * .06, Z = z + nz * .06;
      for (const l of lamps) {
        const dx = l.x - X, dy = l.y - Y, dz = l.z - Z, d = Math.hypot(dx, dy, dz) || 1, turn = Math.max(0, ((nx * dx + ny * dy + nz * dz) / d + .22) / 1.22);
        const e = ny < -.5 ? .5 / (1 + d * d / 9) : turn / (1 + d * d / 90);
        if (e < .004 || (ny > -.5 && hidden(X, Y, Z, l))) continue;
        r += l.c[0] * e * l.n; g += l.c[1] * e * l.n; b += l.c[2] * e * l.n;
      }
      if (ny < -.5) { r += bounce[0]; g += bounce[1]; b += bounce[2]; }                      // (the ceiling: what the floor throws back)
      let near = 1;                                                                          // darker where things meet the floor
      if (Math.abs(ny) < .5) near = .5 + .5 * Math.min(1, (y - y0) / .9);
      else if (ny > .5 && y < y0 + .1) { let d = Math.min(HALF - Math.abs(x), HALF - Math.abs(z)); for (const s of solid) d = Math.min(d, Math.hypot(Math.max(s[0] - x, 0, x - s[1]), Math.max(s[2] - z, 0, z - s[3]))); near = .42 + .58 * Math.min(1, d / 1.3); }
      out[0] = (shade[0] * up + r * power) * near; out[1] = (shade[1] * up + g * power) * near; out[2] = (shade[2] * up + b * power) * near; return out;
    };
    const corner = (L, x, y, z, nx, ny, nz, u, v, tint, glow) => {
      L.p.push(x, y, z); L.uv.push(u, v); const e = glow ? [glow, glow, glow] : light(x, y, z, nx, ny, nz);
      L.c.push(...[0, 1, 2].map(i => Math.min(255, Math.round(tint[i] * e[i] / BRIGHT * 255))));
    };
    // a flat piece: from corner o along a and up b (it looks to where a × b points), cut into cells so that the light can change across it
    const face = (name, o, a, b, [u0, v0, u1, v1], hex, glow, cell = 2.1) => {
      const L = listOf(name), la = Math.hypot(...a), lb = Math.hypot(...b), n = glow ? 1 : Math.max(1, Math.ceil(la / cell)), m = glow ? 1 : Math.max(1, Math.ceil(lb / cell)), at = L.p.length / 3, tint = lin(hex);
      const N = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], q = Math.hypot(...N) || 1;
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const s = i / n, t = j / m; corner(L, o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t, N[0] / q, N[1] / q, N[2] / q, u0 + (u1 - u0) * s, v0 + (v1 - v0) * t, tint, glow); }
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const c = at + j * (n + 1) + i; L.ix.push(c, c + 1, c + n + 2, c, c + n + 2, c + n + 1); }
    };
    // a level sheet over the whole floor with a hole in it (up: the floor, else the ceiling), every `cell` metres a corner
    const level = function* (name, y, up, hole, cell, hex) {
      const L = listOf(name), cut = (a, b) => [...new Set([...Array.from({ length: HALF * 2 / cell + 1 }, (_, i) => i * cell - HALF), ...(hole ? [a, b] : [])])].sort((p, q) => p - q), at = L.p.length / 3, tint = lin(hex), [, , , aw, ah] = PICTURES[name];
      const xs = cut(hole?.x0, hole?.x1), zs = cut(hole?.z0, hole?.z1);
      for (const z of zs) { for (const x of xs) corner(L, x, y, z, 0, up ? 1 : -1, 0, x / aw, -z / ah, tint, 0); if (cell === 1 && z % 4 === 0) yield; }
      for (let j = 0; j + 1 < zs.length; j++) for (let i = 0; i + 1 < xs.length; i++) {
        if (hole && xs[i] >= hole.x0 && xs[i + 1] <= hole.x1 && zs[j] >= hole.z0 && zs[j + 1] <= hole.z1) continue;
        const a = at + j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1; L.ix.push(...(up ? [a, c, b, b, c, d] : [a, b, c, b, d, c]));
      }
    };
    // a pen that stands somewhere, turned: x to its right, y up, +z towards whoever looks at it
    const pen = (x, y, z, turn = 0) => {
      const c = Math.cos(turn), s = Math.sin(turn), at = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c], way = (a, b, d) => [a * c + d * s, b, -a * s + d * c];
      const T = {
        rnd, to: (a, b, d, more = 0) => pen(...at(a, b, d), turn + more),
        // one side of a box: f(ront) b(ack) r(ight) l(eft) t(op) u(nderneath); cx, cz its middle, y its foot
        side(name, which, cx, y, cz, w, h, d, uv = [0, 0, 1, 1], hex = 0xffffff, glow = 0) {
          const [o, a, b] = { f: [[-w / 2, 0, d / 2], [w, 0, 0], [0, h, 0]], b: [[w / 2, 0, -d / 2], [-w, 0, 0], [0, h, 0]], r: [[w / 2, 0, d / 2], [0, 0, -d], [0, h, 0]], l: [[-w / 2, 0, -d / 2], [0, 0, d], [0, h, 0]], t: [[-w / 2, h, d / 2], [w, 0, 0], [0, 0, -d]], u: [[-w / 2, 0, -d / 2], [w, 0, 0], [0, 0, d]] }[which];
          face(name, at(o[0] + cx, o[1] + y, o[2] + cz), way(...a), way(...b), uv, hex, glow); return T;
        },
        box(cx, y, cz, w, h, d, hex, glow = 0, sides = 'fbrlt') { for (const q of sides) T.side('plain', q, cx, y, cz, w, h, d, undefined, hex, glow); return T; },
        // a box with a picture round it. across: how often the picture goes across the long side (left out: by its metres)
        hull(name, cx, y, cz, w, h, d, hex = 0xffffff, o = {}) {
          const [, , , mw, mh] = PICTURES[name], up = o.up || (o.whole ? 1 : h / mh), n = q => o.whole ? 1 : Math.max(1, Math.round(q / mw));
          for (const q of 'fb') T.side(name, q, cx, y, cz, w, h, d, [0, 0, n(w), up], hex, o.glow);
          if (o.ends) T.box(cx, y, cz, w, h, d, o.ends, 0, 'rl'); else for (const q of 'rl') T.side(o.end || name, q, cx, y, cz, w, h, d, o.endUv || [0, 0, n(d), up], hex, o.glow);
          if (o.top !== null) T.side('plain', 't', cx, y, cz, w, h, d, undefined, o.top ?? hex); return T;
        },
        flat: (name, cx, y, cz, w, h, uv, hex, glow) => T.side(name, 'f', cx, y, cz, w, h, 0, uv, hex, glow),                      // upright, looking at you
        sign: (id, cx, y, cz, q, glow = 1.15, which = 'f') => T.side('icons', which, cx, y, cz, q, q, 0, icon(id), 0xffffff, glow),
        // several of a thing side by side along w: draw(pen in the middle of each, how wide, which)
        row(w, each, gap, draw) { const n = Math.max(1, Math.round(w / each)); for (let i = 0; i < n; i++) draw(T.to((i + .5) * w / n - w / 2, 0, 0), w / n - gap, i); return T; },
        ball(cx, y, cz, rx, ry, hex, glow = 0) {
          const L = listOf('plain'), base = L.p.length / 3, v = BALL.v, tint = lin(hex), [ox, oy, oz] = at(cx, y, cz);
          for (let i = 0; i < v.length; i += 3) corner(L, ox + v[i] * rx, oy + v[i + 1] * ry, oz + v[i + 2] * rx, v[i], v[i + 1], v[i + 2], 0, 0, tint, glow ? glow * (.75 + .35 * v[i + 1]) : 0);
          for (const i of BALL.ix) L.ix.push(base + i); return T;
        },
      };
      return T;
    };
    return { k, y0, F, place, roof, rnd, face, level, pen, lists };
  }
  const BALL = (() => { const g = new THREE.IcosahedronGeometry(1, 1), at = new Map(), v = [], ix = []; const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)], key = q.map(n => n.toFixed(3)).join(); if (!at.has(key)) { at.set(key, v.length / 3); v.push(...q); } ix.push(at.get(key)); } g.dispose(); return { v, ix }; })();

  // ── what the places are made of. A drawer gets a pen in the middle of the thing's foot, the long side to the left and right, and t = { w, h, d, v } ──
  const CARS = [0xe8453a, 0x3a86e0, 0xf2c230, 0xf4f4f0, 0x35b070, 0xf08a30, 0x6ad0e0, 0x9a6ae0], pickBy = (list, v) => list[Math.floor(v * 997) % list.length];
  const car = (T, w, h, d, hex) => {
    for (const q of 'fb') T.side('car', q, 0, 0, 0, w, h, d, q === 'f' ? undefined : [1, 0, 0, 1], hex);
    T.side('nose', 'l', 0, 0, 0, w, h, d, [0, 0, .5, 1], hex); T.side('nose', 'r', 0, 0, 0, w, h, d, [.5, 0, 1, 1], hex); T.box(0, 0, 0, w, h, d, hex, 0, 't');
    T.box(-w * .2, h, 0, w * .13, .012, d * .86, 0x1a2738, 0, 't'); T.box(w * .33, h, 0, w * .08, .012, d * .82, 0x1a2738, 0, 't');
    for (const s of [-1, 1]) { T.box(-w / 2 - .01, h * .46, s * d * .34, .04, .14, d * .16, 0xfff2c0, 1.7, 'l'); T.box(w / 2 + .01, h * .46, s * d * .34, .04, .14, d * .16, 0xff2a1c, 1.2, 'r'); }
  };
  const post = (picture, tint, foot, ring) => (T, t) => {                                    // a pillar: a picture round it, a foot and a ring
    T.hull(picture, 0, 0, 0, t.w, t.h, t.d, tint, { top: null }); if (foot) T.box(0, 0, 0, t.w + .14, .5, t.d + .14, foot); if (ring) T.box(0, 2.62, 0, t.w + .08, .5, t.d + .08, ring);
  };
  const round = (t, f) => { for (let i = 0; i < 4; i++) f(i * Math.PI / 2, (i % 2 ? t.w : t.d) / 2 + .06, i % 2 ? t.d : t.w); };      // the four sides of a thing
  const view = (T, w = 3.2, h = 2.2, y = 1.15, frame = 0x3d4a5c) => {                        // a window with the city at night behind it
    const u = T.rnd(); T.flat('night', 0, y, .05, w, h, [u, .05, u + w / 8, .05 + h / 4.4], 0xffffff, 1.05);
    for (const s of [-1, 0, 1]) T.box(s * w / 2, y - .06, .07, .1, h + .12, .14, frame); for (const q of [y - .1, y + h * .62, y + h]) T.box(0, q, .07, w + .1, .1, .14, frame); T.box(0, y - .16, .14, w + .3, .1, .28, frame);
  };
  const door = (T, hex, frame, w = 1.9) => { T.box(0, 0, .05, w + .3, 2.75, .1, frame); T.box(0, 0, .08, w, 2.6, .1, hex); T.box(0, 0, .1, .05, 2.6, .1, frame); for (const s of [-1, 1]) { T.box(s * w / 4, 1.5, .1, .42, .62, .1, 0x9fd8e8, .5, 'f'); T.box(s * .16, 1, .12, .07, .34, .12, 0xe8ecf0); } };

  const PLACES = {
    lobby: { name: 'LOBBY', floor: 'marble', wall: 'panelling', ceiling: 0xe8dcc4, lamp: [0xffdca4], shade: 0x6b5a50, power: 1.5, air: [0x1c1510, 14, 92], body: [0xffe2bc, .5], sign: 0x8a3a2c,
      pillar: post('ceiling', 0xf4e6cc, 0xd8a844, 0xd8a844),
      low(T, t) {
        if (t.w > 9) {                                                                        // the reception desk
          T.hull('crate', 0, 0, 0, t.w, t.h - .1, t.d, 0x9a6a4a, { top: null }); T.box(0, t.h - .1, 0, t.w + .1, .1, t.d + .1, 0xf4ead8); for (const q of [.16, .82]) T.box(0, q, 0, t.w + .05, .06, t.d + .05, 0xe8b850, .9, 'fbrl');
          for (const x of [-3.4, 0, 3.4]) { T.box(x, t.h, .3, .62, .44, .07, 0x2a2d33); T.sign('chart', x, t.h + .03, .345, .38); T.sign('text', x, t.h + .03, .255, .38, 1, 'b'); }
          T.box(5.3, t.h, .3, .4, .3, .4, 0xd8a844).ball(5.3, t.h + .55, .3, .42, .4, 0x4f9a4a);
        } else if (t.w > 6) {                                                                 // a sofa along the wall
          T.box(0, 0, 0, t.w, .42, t.d, 0x8a2f2a).box(0, .42, (T.back || 1) * -t.d * .36, t.w, t.h - .42, t.d * .28, 0xa83a32); T.row(t.w - .8, 1.8, .06, (U, w) => U.box(0, .42, .12, w, .16, t.d * .6, 0xc84a3e)); for (const s of [-1, 1]) T.box(s * (t.w / 2 - .2), .42, 0, .4, t.h - .56, t.d, 0x8a2f2a);
        } else { T.box(0, 0, 0, t.w * .8, t.h - .1, t.d * .7, 0x5a3a26).box(0, t.h - .1, 0, t.w, .1, t.d, 0xd8a844); T.box(0, t.h, 0, .36, .22, .36, 0xf4ead8).ball(0, t.h + .42, 0, .34, .32, 0x5aa850); T.box(-t.w * .3, t.h, .1, .42, .02, .3, 0x3a86e0); }
      },
      slot(T, i, wall) {
        if (wall === 1 && i % 4 === 2) { T.box(0, 0, .06, 3.2, 3.5, .12, 0xd8a844); for (const s of [-1, 1]) T.box(s * .72, 0, .1, 1.38, 3, .12, 0xaeb6c0); T.box(0, 3.08, .12, 1.7, .32, .12, 0x1a1a1a); T.box(0, 3.16, .14, 1.4, .16, .12, 0xff4a2a, 1.3, 'f'); }      // the lifts: out of order
        else if (wall === 2 && Math.abs(i - 7.5) < 1) { T.box(0, 0, .06, 3.9, 3.6, .12, 0xd8a844); T.flat('night', 0, .1, .14, 3.5, 3.2, [.1, .02, .5, .8], 0xffffff, .8); for (const q of [.9, 1.9, 2.8]) T.to(0, q, .2).box(0, 0, 0, 3.8, .3, .08, q === 1.9 ? 0xb27c42 : 0x93622f); }      // the way in, nailed shut
        else if (i % 3 === 1) view(T, 2.6, 2.7, 1.5, 0xd8a844);
        else if (i % 3 === 2) { T.box(0, 1.9, .05, 1.7, 1.7, .08, 0xe8b850); T.sign(['sushi', 'star', 'heart'][i % 5 % 3], 0, 2, .1, 1.5, .8); }
      },
      more(B, T) {
        T.box(0, .02, 7, 3.4, .012, 42, 0xb03028, 0, 't'); for (const s of [-1, 1]) T.box(s * 1.6, .022, 7, .12, .012, 42, 0xe8b850, 0, 't');
        T.box(0, 4.35, -31.7, 14, 1.1, .3, 0x2a1a12); for (const [i, id] of ['sushi', 'star', 'sushi', 'star', 'sushi'].entries()) T.sign(id, (i - 2) * 2.4, 4.42, -31.5, .96, 1.2);
        for (let i = 0; i < 9; i++) { const a = i * Math.PI * 2 / 9; T.ball(Math.cos(a) * 1.5, 4.6 - (i % 2) * .22, Math.sin(a) * 1.5, .2, .2, 0xffe8b0, 1.7); } T.box(0, 4.75, 0, 3.4, .06, .1, 0xd8a844).box(0, 4.75, 0, .1, .06, 3.4, 0xd8a844);
      } },
    parking: { name: 'CAR PARK', floor: 'asphalt', wall: 'concrete', ceiling: 0xc4cccc, lamp: [0xf4ffec], shade: 0x66707a, power: 1.5, air: [0x12181d, 14, 92], body: [0xdcecf4, .48], sign: 0x1f6fd8,
      pillar(T, t, B) { const c = [0x3a86e0, 0xf08a30, 0x35b070][B.k % 3]; T.hull('concrete', 0, 0, 0, t.w, t.h, t.d, 0xffffff, { top: null }).box(0, 2.3, 0, t.w + .06, 1.3, t.d + .06, c); round(t, (a, q, w) => { const U = T.to(0, 0, 0, a); U.sign('park', 0, 2.45, q, 1); for (let i = 0; i < 6; i++) U.box(0, i * .2, q - .02, w + .06, .2, .03, i % 2 ? 0x1d2024 : 0xf2c230, 0, 'f'); }); },
      low(T, t) { T.row(t.w, 4.3, .22, (U, w, i) => car(U, w, t.h, t.d, pickBy(CARS, t.v + (i + 1) * .137 + t.x * .01))); },
      mid(T, t) {                                                                             // the attendant's box
        T.box(0, 0, 0, t.w, .95, t.d, 0xf2c230).box(0, .95, 0, t.w - .2, .95, t.d - .2, 0xffedb8, 1.15, 'fbrl').box(0, 1.9, 0, t.w, .3, t.d, 0x2a3138); round(t, (a, q, w) => { const U = T.to(0, 0, 0, a); for (const x of [-w / 2 + .08, 0, w / 2 - .08]) U.box(x, .95, q - .1, .12, .95, .1, 0x2a3138, 0, 'frl'); for (let i = 0; i < 4; i++) U.box((i - 1.5) * w / 4, .1, q - .05, w / 8, .5, .02, 0x1d2024, 0, 'f'); U.sign('park', 0, 1.82, q - .02, .46); });
      },
      tall(T, t) {                                                                            // a delivery truck
        const c = pickBy([0xe8453a, 0x3a86e0, 0x35b070, 0xf08a30], t.v), cab = 2.05, x = -t.w / 2 + cab / 2, box = t.w - cab - .15; T.hull('truck', t.w / 2 - box / 2, 0, 0, box, t.h, t.d, 0xffffff, { whole: true, ends: 0xe8e8e8 });
        T.box(x, .5, 0, cab, t.h - .75, t.d - .1, c).box(x, 0, 0, cab, .5, t.d - .2, 0x1d2024); for (const s of [-1, 1]) T.box(x - .1, 1.25, s * (t.d / 2 - .04), 1.1, .7, .04, 0x1a2738, 0, s > 0 ? 'f' : 'b'); T.side('plain', 'l', x - .02, 1.2, 0, cab, .8, t.d - .5, undefined, 0x1a2738); for (const s of [-1, 1]) T.box(x - cab / 2 - .02, .62, s * 1.05, .06, .24, .4, 0xfff2c0, 1.7, 'l');
      },
      slot(T, i, wall, B) { const c = [0x3a86e0, 0xf08a30, 0x35b070][B.k % 3]; T.box(0, 1.5, .02, 4, .55, .02, c, 0, 'f'); if (i % 4 === 1) { T.flat('night', 0, 2.5, .05, 3.6, 1.7, [i / 9, .1, i / 9 + .45, .5], 0xffffff, 1); for (const q of [2.42, 3, 3.6, 4.2]) T.box(0, q, .08, 3.8, .08, .1, 0x8a9298); } else if (i % 4 === 3) T.sign('park', 0, 2.6, .05, 1.6, .95); T.box(0, 5.1, .25, 4, .16, .16, 0xc84a3a, 0, 'fut').box(0, 4.8, .2, 4, .1, .1, 0x8a9298, 0, 'fut'); },
      more(B, T) { for (const t of B.F.things) if (t.w > 6 && t.h < 2) for (let x = t.x - t.w / 2; x <= t.x + t.w / 2 + .1; x += t.w / Math.round(t.w / 4.3)) for (const s of [-1, 1]) T.box(x, .012, t.z + s * 2.2, .14, .01, 2.6, 0xf4f4ec, 0, 't'); for (const z of [-13.5, 0, 13.5]) for (const x of [-20, -4, 12]) { T.box(x, .012, z, 3, .01, .3, 0xf4f4ec, 0, 't'); for (let i = 0; i < 4; i++) T.box(x + 1.5 + i * .28, .012, z, .29, .01, 1.2 - i * .3, 0xf4f4ec, 0, 't'); } } },
    market: { name: 'SUPERMARKET', floor: 'tiles', wall: 'market', ceiling: 0xf0f2ee, lamp: [0xffffff], shade: 0x747c84, power: 1.25, air: [0x1c2226, 16, 100], body: [0xf4faff, .58], sign: 0xd8392e,
      pillar(T, t) { T.hull('tiles', 0, 0, 0, t.w, t.h, t.d, 0xffffff, { top: null }).box(0, 0, 0, t.w + .1, .4, t.d + .1, 0x3f9a62).box(0, 1.5, 0, t.w + .05, 1.7, t.d + .05, 0xffe04a); round(t, (a, q) => T.to(0, 0, 0, a).sign(['apple', 'milk', 'sushi', 'bread'][Math.round(a * 2 / Math.PI)], 0, 1.65, q - .02, 1.4, 1.05)); },
      low(T, t) {
        if (t.v === .5) T.row(t.w, 2.7, .5, (U, w, i) => { U.box(0, 0, 0, w, t.h - .3, t.d, 0xf08a30).box(0, t.h - .3, 0, w, .3, t.d, 0xf4f4f0).box(-w * .1, t.h, 0, w * .7, .012, t.d * .5, 0x22262c, 0, 't'); U.box(w * .36, t.h, 0, .5, .36, .4, 0x2a3138).sign('chart', w * .36, t.h + .04, .21, .3).box(w * .46, t.h, .3, .06, 1, .06, 0xaab0b8).box(w * .46, t.h + 1, .3, .42, .34, .12, i % 2 ? 0x4aff8a : 0xff5a4a, 1.3); });      // the tills
        else T.row(t.w, 2.3, .06, (U, w) => { U.box(0, 0, 0, w, t.h - .06, t.d, 0xf6f8f8, 0, 'fbrl').box(0, t.h * .3, 0, w + .01, t.h * .22, t.d + .02, 0x2f8fe0, 0, 'fb').box(0, t.h * .84, 0, w + .01, .07, t.d + .02, 0x9ff0ff, 1.4, 'fb'); U.side('goods', 't', 0, t.h - .12, 0, w - .16, .06, t.d - .16, [U.rnd(), .02, U.rnd() + 1, .48], 0xe8fbff, 1); for (const s of [-1, 1]) U.box(s * (w / 2 - .04), t.h - .1, 0, .08, .1, t.d, 0xf6f8f8).box(0, t.h - .1, s * (t.d / 2 - .04), w, .1, .08, 0xf6f8f8); });      // freezers
      },
      mid(T, t) { T.box(0, 0, 0, t.w, .16, t.d, 0xb27c42); T.hull('goods', 0, .16, 0, t.w - .2, t.h - .5, t.d - .2, 0xffffff, { top: 0xf4f4f0, up: .7 }).box(0, t.h - .34, 0, t.w, .34, t.d, 0xffd23a); round(t, (a, q, w) => T.row && T.to(0, 0, 0, a).row(w, .7, 0, U => U.sign('star', 0, t.h - .35, q - .04, .36, 1))); },
      tall(T, t) { T.box(0, 0, 0, t.w, .14, t.d, 0x3d4650).hull('goods', 0, .14, 0, t.w, t.h - .4, t.d, 0xffffff, { ends: 0xe8483c, up: 1, top: null }).box(0, t.h - .26, 0, t.w, .26, t.d, 0xf4f4f0).box(0, t.h - .18, 0, t.w + .02, .08, t.d + .03, 0xffe9a0, 1.4, 'fb'); for (const s of [-1, 1]) T.to(s * (t.w / 2 + .02), 0, 0, s * Math.PI / 2).sign('star', 0, .75, 0, 1.2, 1.05); },
      slot(T, i) { if (i % 4 === 0 || i % 4 === 1) { T.box(0, 0, .16, 3.9, 2.75, .32, 0xe8ecee, 0, 'frlt'); T.flat('goods', 0, .3, .33, 3.6, 2.1, [i * .3, 0, i * .3 + 1.2, 1], 0xdff6ff, .95); for (const x of [-1.8, -.6, .6, 1.8]) T.box(x, .25, .35, .07, 2.2, .06, 0xaab4bc); T.box(0, 2.42, .33, 3.7, .24, .02, 0x8fe8ff, 1.3, 'f'); } else T.sign(['apple', 'sushi', 'milk', 'bread'][i % 5 % 4], 0, 2.98, .03, .95, 1.1); },
      more(B, T) { for (const z of [-13.5, 0, 13.5]) for (const [i, x] of [-18, 0, 18].entries()) { const U = T.to(x, 3.75, z); U.box(0, 0, 0, 3.4, 1, .14, 0x2f7a4c, 0, 'fbrlu'); for (const s of [-1, 1]) U.box(s * 1.4, 1, 0, .04, 1.15, .04, 0xc8ccd0); for (const q of [0, Math.PI]) { const V = U.to(0, 0, 0, q); ['apple', 'milk', 'bread', 'sushi', 'star'].slice(i, i + 3).forEach((id, n) => V.sign(id, (n - 1) * 1.05, .1, .08, .8, 1.1)); } } } },
    office: { name: 'OFFICE', floor: 'carpet', wall: 'office', ceiling: 0xe2e8ee, lamp: [0xfff6e4], shade: 0x5c6880, power: 1.3, air: [0x12182a, 14, 92], body: [0xe8f0ff, .52], sign: 0x2f6fb8,
      pillar(T, t) { T.hull('ceiling', 0, 0, 0, t.w, t.h, t.d, 0xf4f8fc, { top: null }).box(0, 0, 0, t.w + .1, .3, t.d + .1, 0x3d4a5c); round(t, (a, q, w) => { const U = T.to(0, 0, 0, a), n = Math.round(a * 2 / Math.PI); U.box(0, 1.25, q - .04, w * .72, 1.5, .06, 0x4d5968, 0, 'frltu'); if (n % 2) { for (const [i, c] of [0xffe04a, 0x7ae0ff, 0xff9ac0, 0x9af08a, 0xffb05a].entries()) U.box((i % 3 - 1) * w * .2, 1.45 + (i > 2 ? .6 : 0), q, .38, .38, .02, c, 0, 'f'); } else U.sign(n ? 'text' : 'chart', 0, 1.32, q, 1.36, .95); }); },
      low(T, t) {                                                                             // desks behind screens you can look over
        T.row(t.w, 2.5, 0, (U, w, i) => { U.box(0, 0, 0, w, .96, t.d - .13, 0xe6ebf2, 0, 'fbrl').box(0, .9, 0, w, .06, t.d - .12, 0xc89a62, 0, 't'); for (const s of [-1, 1]) U.box(0, .35, s * (t.d / 2 - .03), w, t.h - .35, .06, [0x4a7ac0, 0x3f9a8a, 0xd8803a][(i + (t.v * 7 | 0)) % 3]).box(0, t.h - .05, s * (t.d / 2 - .03), w, .05, .08, 0xf4f8fc); U.box(-w / 2 + .04, 0, 0, .08, t.h, t.d, 0xf4f8fc).box(w / 2 - .04, 0, 0, .08, t.h, t.d, 0xf4f8fc);
          U.box(.1, .96, 0, .22, .16, .2, 0x2a2d33).box(.1, 1.1, 0, .76, .5, .06, 0x2a2d33).sign(i % 2 ? 'chart' : 'text', .1, 1.13, .035, .44, 1.2).sign(i % 2 ? 'text' : 'chart', .1, 1.13, -.035, .44, 1.2, 'b'); U.box(-w * .3, .96, .1, .12, .14, .12, 0xe8483c).box(w * .32, .96, -.1, .36, .1, .26, 0xf4f4f0); });
      },
      mid(T, t) { T.hull('cabinet', 0, 0, 0, t.w, t.h, t.d, 0xffffff, { up: 1, top: 0xd0d8e2 }); T.box(-t.w * .25, t.h, 0, .4, .3, .4, 0xd8803a).ball(-t.w * .25, t.h + .55, 0, .42, .42, 0x4f9a4a); T.box(t.w * .2, t.h, .1, .8, .4, .6, 0xe8ecf0); },
      long(T, t) { T.box(0, 0, 0, t.w, .12, t.d, 0x4a3524).hull('books', 0, .12, 0, t.w, t.h - .24, t.d, 0xffffff, { up: 1, ends: 0x8a5c3c, top: null }).box(0, t.h - .12, 0, t.w + .04, .12, t.d + .06, 0xa87a4a); },
      slot(T, i) { if (i % 4 === 3) { T.box(0, 1.2, .04, 2.6, 1.5, .06, 0x4d5968, 0, 'frltu').box(0, 1.27, .08, 2.46, 1.36, .02, 0xf8fafc, 0, 'f'); for (const [x, y, w, c] of [[-.7, 2.2, .8, 0x2f6fb8], [-.6, 2, 1, 0x2f6fb8], [.5, 1.6, .9, 0xe8483c], [.6, 2.1, .5, 0x3f9a5a]]) T.box(x, y, .1, w, .06, .02, c, 0, 'f'); } else view(T, 3.5, 2.7, 1.3, 0xf4f8fc); },
      more() {} },
    hospital: { name: 'HOSPITAL', floor: 'clinic', wall: 'ward', ceiling: 0xf0f8f6, lamp: [0xe8fffa], shade: 0x64808a, power: 1.3, air: [0x10201f, 14, 94], body: [0xe4fff8, .55], sign: 0x1fae72,
      pillar(T, t) { T.hull('ceiling', 0, 0, 0, t.w, t.h, t.d, 0xffffff, { top: null }).box(0, 0, 0, t.w + .08, 1.4, t.d + .08, 0x8ad4c0); round(t, (a, q) => T.to(0, 0, 0, a).sign('cross', 0, 2.2, q - .02, 1.1, 1.05)); },
      low(T, t) {                                                                             // beds, side by side
        T.row(t.w, 2.35, .16, (U, w, i) => { const c = [0x4ac0b0, 0x7ab8f0, 0xffb08a][(i + (t.v * 9 | 0)) % 3], q = t.d * .92, f = Math.max(.3, t.h - .6); U.box(0, .1, 0, w * .9, f - .1, q * .86, 0xb8d4d8).box(0, f * .45, 0, w * .91, .05, q * .87, 0x5a8a96, 0, 'fb'); for (const a of [-1, 1]) for (const b of [-1, 1]) U.box(a * w * .42, 0, b * q * .38, .1, .1, .1, 0x2a3a40); U.box(0, f, 0, w, .14, q, 0xc8d4da).box(0, f + .14, 0, w * .96, .22, q * .94, 0xffffff).box(w * .12, f + .34, 0, w * .7, .05, q * .98, c); U.box(-w * .37, f + .36, 0, w * .16, .13, q * .56, 0xf4fbff).box(-w / 2 + .05, f, 0, .1, t.h - f, q, 0xe8eef2).box(w / 2 - .05, f, 0, .1, (t.h - f) * .7, q, 0xe8eef2); for (const s of [-1, 1]) U.box(0, f + .3, s * q / 2, w * .5, .05, .05, 0x9fb2bc); });
      },
      mid(T, t) { T.hull('medicine', 0, 0, 0, t.w, t.h, t.d, 0xffffff, { up: 1, top: 0xf0f8f6 }).sign('cross', 0, t.h * .28 - .2, t.d / 2 + .02, .4, 1); },
      tall(T, t) { T.row(t.w, 3, .05, (U, w, i) => U.hull('curtain', 0, 0, 0, w, t.h, t.d, i % 2 ? 0xffffff : 0x6ad0c4, { up: 1, top: 0xc8d4da })); for (const s of [-1, 1]) { T.box(0, t.h - .1, s * (t.d / 2 + .02), t.w, .1, .08, 0x9fb2bc); T.to(s * (t.w / 2 + .03), 0, 0, s * Math.PI / 2).sign('cross', 0, 1, 0, 1.1, 1.05); } },
      long(T, t) { T.hull('medicine', 0, 0, 0, t.w, 2.2, t.d, 0xffffff, { up: 1, top: null, ends: 0xeaf4f2 }).box(0, 2.2, 0, t.w, t.h - 2.2, t.d, 0xf2fbf8).box(0, 2.55, 0, t.w + .02, .12, t.d + .03, 0x1fae72, 0, 'fb'); for (const q of [0, Math.PI]) T.to(0, 0, 0, q).row(t.w, 6.5, 0, U => U.sign('cross', 0, 2.24, t.d / 2 + .03, .84, 1)); },
      slot(T, i) { T.box(0, .95, .1, 4, .12, .1, 0xb8c8d0, 0, 'fut'); if (i % 4 === 1) door(T, 0xd4ece6, 0x5a8a86); else if (i % 4 === 3) view(T, 3, 2, 1.7, 0xffffff); else if (i % 4 === 2) T.sign(i % 8 === 2 ? 'cross' : 'heart', 0, 2.4, .04, 1.2, 1); },
      more(B, T) { for (const [i, c] of [0xe8483c, 0x2f8fe0, 0x1fae72].entries()) { T.box(-27.6 + i * .3, .014, 0, .16, .01, 52, c, 0, 't'); T.box(0, .014, 27.6 - i * .3, 52, .01, .16, c, 0, 't'); } } },
    servers: { name: 'COMPUTER ROOM', floor: 'raised', wall: 'machine', ceiling: 0x6a7a90, lamp: [0x8ccaff], shade: 0x31415e, power: 1.55, air: [0x070d1c, 12, 88], body: [0xa8ccff, .52], sign: 0x0f6a98,
      pillar(T, t) { T.hull('machine', 0, 0, 0, t.w, t.h, t.d, 0xc8d8f0, { top: null }); round(t, (a, q, w) => { const U = T.to(0, 0, 0, a); for (const s of [-1, 1]) U.box(s * (w / 2 - .3), .3, q - .03, .1, 5, .03, 0x37e0ff, 1.5, 'f'); U.sign('bolt', 0, 2, q, .9, 1.1); }); },
      low(T, t) { T.hull('rack', 0, 0, 0, t.w, t.h, t.d, 0xffffff, { glow: 1.1, up: t.h / 2, top: 0x24344e }); for (const s of [-1, 1]) T.box(0, t.h - .05, s * (t.d / 2 + .01), t.w, .06, .03, 0x37e0ff, 1.6, 'fbt'); T.row(t.w, 1, .3, (U, w) => { for (const z of [-.22, 0, .22]) U.box(0, t.h, z * t.d, w, .012, .08, 0x0b1220, 0, 't'); }); },
      long(T, t) { this.low(T, t); }, tall(T, t) { this.low(T, t); }, mid(T, t) { this.low(T, t); T.box(0, t.h, 0, t.w * .3, .12, .3, 0xffb040, 1.4); },
      slot(T, i) { T.box(0, .5, .02, 4, .07, .03, 0x37e0ff, 1.5, 'f').box(0, 4.7, .02, 4, .07, .03, 0x7a6aff, 1.5, 'f'); if (i % 3 === 1) { T.box(0, 1.3, .06, 3, 1.9, .1, 0x0b1220, 0, 'frltu'); T.sign('chart', -.72, 1.55, .12, 1.36, 1.15).sign(i % 2 ? 'text' : 'chart', .72, 1.55, .12, 1.36, 1.15); } else if (i % 3 === 2) for (const y of [1.1, 2.2, 3.3]) T.box(0, y, .1, 3.6, .14, .14, [0xff8a3a, 0x37e0ff, 0x48ff9a][y | 0 && (y | 0) - 1], 0, 'fut'); },
      more(B, T) { for (const x of [-14, 0, 14]) T.box(x, .014, 0, .1, .01, 62, 0x37e0ff, 1.3, 't'); for (const z of [-14, 0, 14]) T.box(0, .015, z, 62, .01, .1, 0x7a6aff, 1.2, 't'); for (const x of [-10, 10]) { T.box(x, 4.9, 0, 1.2, .1, 62, 0x46566e, 0, 'urlt'); for (const [i, c] of [0xff8a3a, 0x37e0ff, 0x48ff9a, 0xff5ab8].entries()) T.box(x - .4 + i * .26, 4.84, 0, .12, .08, 62, c, 0, 'url'); } } },
    arcade: { name: 'GAME ARCADE', floor: 'neon', wall: 'dazzle', ceiling: 0x5c4a90, lamp: [0xff8ad8, 0x7ae0ff], shade: 0x5e4690, power: 1.7, air: [0x130a28, 13, 90], body: [0xe0b8ff, .55], sign: 0xc82a94, wallGlow: .72,
      pillar(T, t) { T.hull('ceiling', 0, 0, 0, t.w, t.h, t.d, 0x3a2a68, { top: null }); for (const [y, c] of [[.35, 0xff3fb8], [1.5, 0xffe14a], [2.65, 0x2fd6ff], [3.8, 0x6bff8a], [4.95, 0xff8a3a]]) T.box(0, y, 0, t.w + .1, .13, t.d + .1, c, 1.6, 'fbrltu'); round(t, (a, q) => T.to(0, 0, 0, a).sign(['star', 'heart', 'bolt', 'sushi'][Math.round(a * 2 / Math.PI)], 0, 1.66, q, .96, 1.2)); },
      low(T, t) {
        T.row(t.w, 2.6, .12, (U, w, i) => { const c = [0xff3fb8, 0x2fd6ff, 0xffe14a, 0x6bff8a][(i + (t.v * 11 | 0)) % 4]; U.box(0, 0, 0, w * .8, .4, t.d * .7, 0x0e0824).box(0, .3, 0, w, t.h - .34, t.d, 0x3a2470).side('table', 't', 0, t.h - .06, 0, w - .2, .03, t.d - .2, undefined, 0xffffff, 1.15); for (const s of [-1, 1]) U.box(0, t.h - .1, s * (t.d / 2 - .05), w, .1, .1, c, 1.5).box(s * (w / 2 - .05), t.h - .1, 0, .1, .1, t.d, c, 1.5).box(0, .34, s * (t.d / 2 + .01), w * .96, .05, .02, c, 1.4, 'fb'); U.sign('star', 0, .52, t.d / 2 + .02, .42, 1.1).sign('star', 0, .52, -t.d / 2 - .02, .42, 1.1, 'b'); });
      },
      mid(T, t) { T.box(0, 0, 0, t.w, .7, t.d, 0xff4fc3).hull('prizes', 0, .7, 0, t.w - .1, t.h - 1, t.d - .1, 0xffffff, { up: 1, glow: 1.05, top: null }).box(0, t.h - .32, 0, t.w, .32, t.d, 0xffe14a, 1.1); round(t, (a, q, w) => { const U = T.to(0, 0, 0, a); for (const s of [-1, 1]) U.box(s * (w / 2 - .05), .7, q - .06, .12, t.h - 1, .08, 0xff4fc3); U.row(w, .85, 0, V => V.sign('heart', 0, .16, q - .04, .4, 1.1)); }); },
      long(T, t) { T.hull('machineGame', 0, 0, 0, t.w, 2.1, t.d, 0xffffff, { up: 1, glow: 1, top: 0x1a1038, ends: 0x3a2470 }).box(0, 2.1, 0, t.w, t.h - 2.1, t.d - .3, 0x2a1850); for (const q of [0, Math.PI]) { const U = T.to(0, 0, 0, q); U.box(0, 2.2, t.d / 2 - .14, t.w, .06, .04, 0xff3fb8, 1.6, 'f').box(0, 3.08, t.d / 2 - .14, t.w, .06, .04, 0x2fd6ff, 1.6, 'f').row(t.w, 1.7, 0, (V, w, i) => V.sign(['star', 'sushi', 'bolt', 'heart'][i % 4], 0, 2.34, t.d / 2 - .13, .66, 1.15)); }
        for (const s of [-1, 1]) { const U = T.to(s * t.w / 2, 0, 0, s * Math.PI / 2), w = t.d - .1; for (const [y, c] of [[.12, 0xff3fb8], [1.96, 0x2fd6ff]]) U.box(0, y, .02, w, .06, .04, c, 1.6, 'f'); for (const q of [-1, 1]) U.box(q * w / 2, .12, .02, .06, 1.9, .04, q < 0 ? 0xff3fb8 : 0x2fd6ff, 1.6, 'f'); U.sign(s < 0 ? 'star' : 'heart', 0, .55, .03, Math.min(1, w * .8), 1.25); } },
      slot(T, i) { if (i % 4 === 1) { T.box(0, 0, .2, 2.8, 2.15, .4, 0x3a2470, 0, 'rlt').flat('machineGame', 0, 0, .41, 2.8, 2.1, [0, 0, 1, 1], 0xffffff, 1); } else if (i % 4 === 3) T.sign(['star', 'heart', 'sushi', 'bolt'][(i >> 2) % 4], 0, 1.4, .05, 1.5, 1.2); },
      more(B, T) { for (let i = 0; i < 14; i++) { const x = -26 + i * 4; T.box(x, 4.7, x % 8 ? 9 : -9, .5, .5, .5, [0xff3fb8, 0x2fd6ff, 0xffe14a, 0x6bff8a][i % 4], 1.4, 'fbrlu'); T.box(x, 5.2, x % 8 ? 9 : -9, .03, .7, .03, 0x8a7ab8, 0, 'fbrl'); } } },
    site: { name: 'BUILDING SITE', floor: 'slab', wall: 'blocks', ceiling: 0xb4aca0, lamp: [0xffddb0], shade: 0x5c585c, power: 1.45, air: [0x15120f, 13, 90], body: [0xffe8cc, .52], sign: 0xd8701a,
      pillar(T, t) { T.hull('concrete', 0, 0, 0, t.w, t.h, t.d, 0xe8dcc8, { top: null }); for (const y of [.9, 1.15, 1.4]) T.box(0, y, 0, t.w + .06, .13, t.d + .06, y === 1.15 ? 0xf8f4ec : 0xff7a1f); round(t, (a, q) => T.to(0, 0, 0, a).sign('care', 0, 2.1, q - .03, .8, .95)); },
      low(T, t) {
        T.row(t.w, 1.7, .1, (U, w, i) => { const q = (i + (t.v * 13 | 0)) % 3; if (q === 0) U.hull('crate', 0, 0, 0, w, t.h, t.d, 0xffffff, { up: 1, top: 0xcc985c }); else if (q === 1) U.box(0, 0, 0, w, .16, t.d, 0x93622f).hull('brick', 0, .16, 0, w - .08, t.h - .16, t.d - .08, 0xffffff, { top: 0xc8663f }); else for (let y = 0, n = 0; y < t.h - .05; y += t.h / 5, n++) U.box((n % 2 - .5) * .08, y, 0, w - .1, t.h / 5 - .03, t.d - (n % 2) * .08, n % 2 ? 0xd8cdb8 : 0xc4b8a2); });
      },
      mid(T, t) { T.hull('crate', 0, 0, 0, t.w, t.h, t.d, 0xffffff, { up: Math.max(1, Math.round(t.h / 1.2)), top: 0xcc985c }); }, tall(T, t) { this.mid(T, t); },
      long(T, t) { T.hull('blocks', 0, 0, 0, t.w, 1.9, t.d, 0xf4f0ea, { top: null }).hull('brick', 0, 1.9, 0, t.w, t.h - 1.9, t.d, 0xffffff, { top: 0xa84e30 }); for (const s of [-1, 1]) { T.box(0, 1.9, s * (t.d / 2 + .14), t.w, .09, .3, 0xc89a62, 0, 'fbtu').box(0, 1.05, s * (t.d / 2 + .02), t.w, .34, .03, 0xff7a1f, 0, 'fb'); T.to(0, 0, 0).row(t.w, 3.3, 0, U => U.box(0, 0, s * (t.d / 2 + .24), .09, t.h, .09, 0xaab0b8)); } },
      slot(T, i) { for (const x of [-1.95]) T.box(x, 0, .3, .09, 5.8, .09, 0xaab0b8); for (const y of [1.95, 4]) T.box(0, y, .22, 4, .09, .34, 0xc89a62, 0, 'fut'); if (i % 3 === 1) { T.flat('night', 0, 2.2, .05, 3, 1.7, [i / 7, .1, i / 7 + .38, .5], 0xffffff, 1); T.box(0, 2.85, .1, 3.3, .24, .08, 0x93622f); } else if (i % 3 === 2) T.box(0, 0, .06, 3.6, 1.9, .06, 0xff7a1f, 0, 'f').sign('care', 0, .5, .1, 1, .95); },
      more(B, T) { for (let i = 0; i < 16; i++) { const a = i * 2.4, x = Math.cos(a) * 30.2, z = Math.sin(a) * 30.2, U = T.to(Math.max(-31, Math.min(31, x * 1.4)), 0, Math.max(-31, Math.min(31, z * 1.4))); U.box(0, 0, 0, .5, .05, .5, 0x2a2d33).box(0, .05, 0, .3, .22, .3, 0xff7a1f).box(0, .27, 0, .22, .16, .22, 0xf8f4ec).box(0, .43, 0, .13, .2, .13, 0xff7a1f); } } },
    nest: { name: 'THE NEST', floor: 'ooze', wall: 'slime', ceiling: 0x7a6a90, lamp: [0xccff96], shade: 0x54486c, power: 1.5, air: [0x10160e, 12, 84], body: [0xdcffc0, .54], sign: 0x4f8a2e,
      pillar(T, t) { T.hull('slime', 0, 0, 0, t.w, t.h, t.d, 0xffffff, { top: null }); eggs(T, t, 0); },
      low(T, t) { T.hull('slime', 0, 0, 0, t.w, t.h, t.d, pickBy([0xffffff, 0xd8ffd0, 0xf0d8ff], t.v), { top: null }).side('ooze', 't', 0, 0, 0, t.w, t.h, t.d, [0, 0, t.w / 4, t.d / 4], 0xd8ffc0); eggs(T, t, t.h); }, mid(T, t) { this.low(T, t); }, tall(T, t) { this.low(T, t); },
      slot(T, i) { const r = T.rnd; if (i % 2) for (let n = 0; n < 4; n++) T.ball((r() - .5) * 3.4, .6 + r() * 3.6, .02, .3 + r() * .3, .36 + r() * .4, n % 2 ? 0x8aff4a : 0x5ac832, n % 2 ? 1.1 : 0); T.box((r() - .5) * 3, .1, .06, .12, 5.8, .1, 0x6a3a6e, 0, 'frl').box((r() - .5) * 3, .8, .06, .1, 5, .1, 0x7ae04a, .8, 'frl'); },
      more(B, T) { const r = B.rnd; for (let i = 0; i < 60; i++) { const x = (r() - .5) * 60, z = (r() - .5) * 60, q = .3 + r() * 1.1; T.box(x, CEIL - q, z, .2, q, .2, 0x5a9a34, 0, 'fbrlu').box(x, CEIL - q - .3, z, .1, .32, .1, 0xa8ff5a, 1.2, 'fbrlu'); } } },
    roof: { name: 'ROOF', floor: 'tar', wall: 'parapet', ceiling: 0, lamp: [0xfff2d0], shade: 0x4c5a80, power: 2.2, air: [0x0a1030, 30, 170], body: [0xb8c8ff, .7], sign: 0x2f4a8a,
      pillar(T, t) {
        if (t.h > 12) { for (let y = 0; y < t.h; y += 2) T.box(0, y, 0, t.w * .7, 2, t.d * .7, (y / 2) % 2 ? 0xf4f4f0 : 0xe8453a); for (let y = 3; y < t.h; y += 3) T.box(0, y, 0, 2.6, .12, .12, 0xc8ccd4).box(0, y, 0, .12, .12, 2.6, 0xc8ccd4); T.ball(0, t.h + .3, 0, .34, .34, 0xff3a2a, 1.7); }
        else { T.box(0, 0, 0, t.w, .7, t.d, 0x5a627a).box(0, .7, 0, .5, t.h - .7, .5, 0x8a92a8).box(0, t.h - .1, 0, 2.2, .9, .5, 0x3a4054); for (const s of [-1, 1]) T.box(s * .55, t.h, 0, .9, .7, .56, 0xfff2d0, 1.75); }
      },
      low(T, t) { T.hull('crate', 0, 0, 0, t.w, t.h, t.d, 0xffffff, { up: 1, top: 0xcc985c }); },
      mid(T, t) { T.box(0, 0, 0, t.w, t.h, t.d, 0x3f8f6a).box(0, .5, 0, t.w * .8, 1, t.d + .03, 0x1d2a2e, 0, 'fb').box(0, t.h, 0, t.w * .7, .14, t.d * .6, 0x4aff9a, 1.4); for (let i = 0; i < 6; i++) T.box(0, .58 + i * .15, 0, t.w * .78, .05, t.d + .06, 0x7ac0a0, 0, 'fb'); T.sign('bolt', t.w * .43, .7, t.d / 2 + .03, .5, 1.1); },
      slot(T) { T.box(0, 3.9, 0, 4, .26, .7, 0x8a92a8, 0, 'fut'); },
      more(B, T) {
        for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24; T.to(Math.sin(a) * 9.5, 0, Math.cos(a) * 9.5, a).box(0, .02, 0, 1.28, .012, .9, 0xf2c230, 0, 't'); } for (const s of [-1, 1]) T.box(s * 2.6, .024, 0, 1.3, .012, 9, 0xf4f4ec, 0, 't'); T.box(0, .023, 2.2, 4, .012, 1.3, 0xf4f4ec, 0, 't');
        // the city at night, the moon and the stars
        const r = B.rnd, sky = T.to(0, 0, 0); for (let i = 0; i < 54; i++) { const a = i * Math.PI / 27 + r() * .05, d = 74 + r() * 60, w = 11 + r() * 12, h = 7 + r() * r() * 46; const U = sky.to(Math.sin(a) * d, -30, Math.cos(a) * d, a + Math.PI); U.side('windows', 'f', 0, 0, 0, w, 30 + h, w, [0, 0, Math.round(w / 6) / 2, Math.round((30 + h) / 3) / 8], pickBy([0xffffff, 0xd8d8ff, 0xffe0d0], r()), .95); U.side('sky', 't', 0, 30 + h, 0, w, 0, w, undefined, 0x10142e, 1); if (i % 7 === 0) U.side('sky', 'f', 0, 30 + h, 0, .5, 7, .5, undefined, 0xff5a4a, 1.2); }
        for (let i = 0; i < 260; i++) { const a = r() * 6.3, e = .12 + r() * 1.2, q = .35 + r() * .5; sky.to(Math.sin(a) * Math.cos(e) * 165, Math.sin(e) * 165, Math.cos(a) * Math.cos(e) * 165, a + Math.PI).side('sky', 'f', 0, 0, 0, q, q, 0, undefined, 0xe8f0ff, .6 + r()); }
      } },
  };
  function eggs(T, t, y) {      // glowing eggs in the slime: on top of a thing, or round the foot of a pillar
    const r = T.rnd, n = Math.min(9, 2 + Math.round(t.w * (y ? 1 : 1.4)));
    for (let i = 0; i < n; i++) { const q = .16 + r() * .2, a = i * 2.4, x = y ? (r() - .5) * (t.w - .6) : Math.cos(a) * (t.w / 2 + .06), z = y ? (r() - .5) * (t.d - .6) : Math.sin(a) * (t.d / 2 + .06); T.ball(x, y ? y + q * .5 : .4 + r() * 3.4, z, q, q * 1.35, i % 3 ? 0x8aff4a : 0xffc04a, 1.15); }
  }
  const ORDER = ['lobby', 'parking', 'market', 'office', 'hospital', 'servers', 'arcade', 'site'];
  const placeOf = k => PLACES[k === TOP ? 'roof' : k >= TOP - 2 ? 'nest' : ORDER[Math.ceil(k / 3)]];

  // ── a floor, step by step ──
  function* raise(k, G) {
    const B = brush(k), { F, place: L, y0 } = B, ground = B.pen(0, y0, 0), arrive = k ? towerP(k - 1) : null, leave = F.ladder ? towerP(k) : null, name = arrive || [-24, -24];
    yield* B.level(L.floor, y0, true, F.hole, 1, 0xffffff); yield;
    if (leave) yield* B.level('ceiling', y0 + CEIL, false, { x0: leave[0] - TOWER_HOLE, x1: leave[0] + TOWER_HOLE, z0: leave[1] - TOWER_HOLE, z1: leave[1] + TOWER_HOLE }, 4, L.ceiling);
    const up = B.roof ? 4 : CEIL;
    for (let wall = 0; wall < 4; wall++) {                                                    // north, east, south, west: each looks into the room
      const turn = [0, -Math.PI / 2, Math.PI, Math.PI / 2][wall], W = B.pen(Math.sin(turn) * -HALF, y0, Math.cos(turn) * -HALF, turn), [, , , mw, mh] = PICTURES[L.wall];
      W.side(L.wall, 'f', 0, 0, 0, HALF * 2, up, 0, [0, 0, HALF * 2 / mw, mh > 5 ? 1 : up / mh], 0xffffff, L.wallGlow || 0);
      for (let i = 0; i < 16; i++) {
        const U = W.to(i * 4 - 30, 0, 0), across = wall % 2 ? 0 : (i * 4 - 30) * (wall ? -1 : 1), along = wall % 2 ? (i * 4 - 30) * (wall === 1 ? 1 : -1) : 0, end = [HALF * -1, HALF, HALF, HALF * -1][wall];
        const plate = !(wall % 2) && Math.sign(end) === Math.sign(name[1]) && Math.abs(across - (name[0] - Math.sign(name[0]) * 5.5)) < 4.2, way = leave && Math.sign(end) === Math.sign(leave[0]) && Math.abs((wall % 2 ? along : across) - leave[0]) < 3;
        if (!plate && !way) L.slot(U, i, wall, B);                                            // (nothing behind the number of the floor and the arrows)
        if (i % 4 === 3) yield;
      }
      yield;
    }
    for (const t of F.things) {
      const long = t.w >= t.d, w = long ? t.w : t.d, d = long ? t.d : t.w, turn = t.rot + (long ? 0 : Math.PI / 2), T = B.pen(t.x, y0 + t.e, t.z, turn), size = { ...t, w, d };
      if (t.e) continue;                                                                      // (a thing on a thing: whoever draws the one below draws it too)
      T.back = Math.sign(t.x) * (long ? 1 : 1);
      const draw = t.h > 5 ? 'pillar' : w > 20 && t.h > 3 ? 'long' : t.h > 2.45 && L.tall ? 'tall' : t.h > 1.72 ? 'mid' : 'low';
      if (d > 2.9 && draw === 'low') for (const s of [-1, 1]) L.low(T.to(0, 0, s * d / 4, s < 0 ? Math.PI : 0), { ...size, d: d / 2 - .02, v: (t.v + (s < 0 ? .31 : 0)) % 1 });      // (a wide one: two rows, back to back)
      else L[draw](T, size, B);
      yield;
    }
    L.more(B, ground);
    if (arrive) {                                                                             // the hole you come up by: its edge, and hazard stripes round it
      const [x, z] = arrive, q = TOWER_HOLE, stripes = (a, b, c, d) => { for (let i = 0; i < 12; i++) ground.box(a + c * i * .5, .016, b + d * i * .5, .5, .012, .5, i % 2 ? 0x1d2024 : 0xf2c230, 0, 't'); };
      stripes(x - q - .45, z - q - .45, 1, 0); stripes(x - q + .05 - .5, z + q + .45, 1, 0); stripes(x - q - .45, z - q - .45, 0, 1); stripes(x + q + .45, z - q - .45, 0, 1);
      for (const [cx, cz, w, d, s] of [[x, z - q - .03, 3, .06, 'f'], [x, z + q + .03, 3, .06, 'b'], [x - q - .03, z, .06, 3, 'r'], [x + q + .03, z, .06, 3, 'l']]) ground.box(cx, -TOWER_TH, cz, w, TOWER_TH, d, 0xf2c230, .55, s);
    }
    if (leave) {                                                                              // where the ladder up stands: a green mat, and arrows on the walls by it
      const [x, z] = leave, s = Math.sign(x); ground.box(x, .016, z, 3.4, .012, 3.4, 0x0c8f4e, .9, 't').box(x, .02, z, 3, .012, 3, 0x1a3a2a, 0, 't');
      ground.to(s * (HALF - .4), 1.9, z, -s * Math.PI / 2).sign('up', 0, 0, 0, 1.7, 1.25); ground.to(x, 1.9, s * (HALF - .4), s > 0 ? Math.PI : 0).sign('up', 0, 0, 0, 1.7, 1.25);
    }
    if (!B.roof) for (const [x, , z, , c] of MAP_TOWER.lamps.filter(l => l[3] === k)) ground.box(x, CEIL - .12, z, 1.5, .12, 7.4, 0x5a6068, 0, 'fbrlu').box(x, CEIL - .3, z, 1.1, .2, 7, c, 1.8, 'fbrlu');
    yield;
    const root = new THREE.Group();
    for (const [name, l] of Object.entries(B.lists)) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(l.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(l.uv, 2));
      geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(l.c), 3, true)); geo.setIndex(l.ix); const m = new THREE.Mesh(geo, paintOf(name)); m.matrixAutoUpdate = false; m.userData.mapGlow = true; root.add(m); yield;
    }
    root.add(nameplate(k, L, name, y0));
    return G.add(root), root;
  }
  // the number of the floor and what it is, on the wall by the hole you come up by
  function nameplate(k, L, at, y0) {
    const north = at[1] < 0, name = I18N.t(L.name), map = paintedTexture(512, 256, g => {
      const { pad, fill } = TOWER_PICTURES; pad(g, 6, 6, 500, 244, 26, '#ffffff'); pad(g, 16, 16, 480, 224, 18, '#' + L.sign.toString(16).padStart(6, '0')); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const big = k === 0 || k === TOP ? name : String(k), small = big === name ? '' : name, font = (px, t) => { do g.font = `900 ${px}px "Arial Black", "PingFang SC", "Microsoft YaHei", Arial, sans-serif`; while (g.measureText(t).width > 440 && (px -= 4) > 20); };
      font(small ? 150 : 110, big); g.fillText(big, 256, small ? 92 : 132); if (small) { font(58, small); g.fillText(small, 256, 198); fill(g, 'rgba(255,255,255,.35)', 40, 160, 432, 4); }
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 2.5), new THREE.MeshBasicMaterial({ map, transparent: true })); m.position.set(at[0] - Math.sign(at[0]) * 5.5, y0 + 3.6, north ? -HALF + .42 : HALF - .42); m.rotation.y = north ? 0 : Math.PI; m.userData.mapGlow = true; return m;
  }

  // ── which floors there are, and which of them you can see ──
  function* dressTower() {
    const G = MAP_GROUPS[ZOMBIE_TOWER_MAP], floors = [], work = {};
    for (const l of MAP_TOWER.lamps) { const c = placeOf(l[3]).lamp; l[4] = c[(Math.abs(l[0] * 3 + l[2]) / 16 | 0) % c.length]; }
    const finish = k => { work[k] ||= raise(k, G); for (let r; ;) { r = work[k].next(); if (r.done) { floors[k] = r.value; break; } } };
    MAP_TOWER.at = y => Math.max(0, Math.min(TOP, Math.floor((y + .3) / FH)));
    MAP_TOWER.place = k => placeOf(k);
    MAP_TOWER.look = y => {                                                                   // (ten times a second, with the height of your eyes)
      const k = MAP_TOWER.at(y); if (!floors[k]) finish(k);
      for (let i = 0; i < floors.length; i++) if (floors[i]) floors[i].visible = Math.abs(i - k) <= 1;
      const next = [k + 1, k - 1, k + 2].find(i => i >= 0 && i <= TOP && !floors[i]);         // the next floors, a step at a time, before you are there
      if (next != null) { work[next] ||= raise(next, G); for (const t0 = performance.now(); performance.now() - t0 < 2.5;) { const r = work[next].next(); if (r.done) { floors[next] = r.value; break; } } }
    };
    for (const k of [0, 1]) { finish(k); yield; }
  }
  // What the painted light does not know about, every picture: a shot that lights up the room, and the soft shadow under everybody's feet.
  let flashed = 0, soft = null;
  const _spot = new THREE.Matrix4();
  MAP_TOWER.live = bodies => {
    const bright = Math.min(.45, (_muzzleLight?.intensity || 0) * .06);
    if (bright !== flashed) { flashed = bright; for (const name in paints) paints[name].color.setScalar(BRIGHT * (1 + bright)); }
    if (!soft) {
      const geo = new THREE.PlaneGeometry(1.9, 1.9); geo.rotateX(-Math.PI / 2);
      soft = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: DECOR_SOFT(), transparent: true, depthWrite: false }), 60); soft.frustumCulled = false; soft.userData.mapGlow = true; MAP_GROUPS[ZOMBIE_TOWER_MAP].add(soft);
    }
    let n = 0;
    for (const b of bodies) if (n < 60 && remoteMeshes[b.id]?.visible) { const y = Math.floor((b.y + .4) / FH) * FH, s = Math.max(.35, 1 - (b.y - y) * .3); _spot.makeScale(s, 1, s).setPosition(b.x, y + .03, b.z); soft.setMatrixAt(n++, _spot); }
    soft.count = n; soft.instanceMatrix.needsUpdate = true;
  };
  const DECOR_SOFT = () => paintedTexture(64, 64, g => { const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, 'rgba(0,0,0,.62)'); k.addColorStop(.45, 'rgba(0,0,0,.4)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); });
  dressMapWith(ZOMBIE_TOWER_MAP, dressTower);
})();
