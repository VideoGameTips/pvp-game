// 🛑 OCTAGON and OCTAGON FORT, traced from Andy's two map pictures: the same arena twice, first plain, then fully built up.
// An eight-sided walled ground with a raised block in a low octagon ring in the middle; a deck 3 m up round the back and both
// sides, with a tunnel under the back of it; a hall under each side deck, where the teams start; stairs up at the front.
// OCTAGON has two wide ramps up to the back deck and little cover. OCTAGON FORT has stairs there instead, bridges on pillars
// down both back corners, corner gatehouses, windows, railings and cover everywhere.
//
// Positions were read off the pictures with a fitted camera (both fit the same one, and the middle block measures the same on
// both). Everything below is written in the PICTURE's frame: sx runs right, sz runs toward the viewer, metres. Only the left
// half is written down; the right half is its mirror. In the game the picture is turned a quarter, so the teams start at its
// left and right ends: game x = sz + the map's shift, game z = sx.
(() => {
  'use strict';
  const KIT = window.PVP_CORE_KIT;
  if (!KIT || typeof registerRamp !== 'function') return;
  const { map, poly } = KIT;
  const DECK = 3, SLAB = 0.5, SKY = 14;                       // the upper floor; how thick it is where you walk under it; the height of the unseen fence

  const inPoly = (p, x, z) => { let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) inside = !inside; } return inside; };

  // the drawing tools, in the picture's frame
  function tools(id, K, shift) {
    const group = MAP_GROUPS[id];
    const G = (sx, sz) => [sz + shift, sx];
    const sides = fn => { fn(1); fn(-1); };                    // the half written down, and its mirror
    const hide = m => { m.visible = false; return m; };
    const solid = (x0, x1, z0, z1, top, base = 0) => { const [gx, gz] = G((x0 + x1) / 2, (z0 + z1) / 2); return K.one(gx, gz, Math.abs(z1 - z0), Math.abs(x1 - x0), top, base); };
    // a wall along a line: from (ax, az) to (bx, bz), `t` thick
    const line = (a, b, top, base, t) => { const [x0, z0] = G(a[0], a[1]), [x1, z1] = G(b[0], b[1]), len = Math.hypot(x1 - x0, z1 - z0);
      return K.one((x0 + x1) / 2, (z0 + z1) / 2, len, t, top, base, -Math.atan2(z1 - z0, x1 - x0)); };
    // a shape with its own top at each corner (a ramp's wedge, a wall with a sloping top): looks only
    const prism = (corners, base = 0) => {
      const pts = corners.map(([sx, sz, y]) => { const [x, z] = G(sx, sz); return [x, y, z]; });
      let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[2] - q[0] * p[2]; });
      if (area > 0) pts.reverse();                              // wound so the top faces up
      const pos = [], uv = [];
      const tri = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
          n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].map(Math.abs);
        for (const p of [a, b, c]) { pos.push(...p); if (n[1] >= n[0] && n[1] >= n[2]) uv.push(p[0] / 4, p[2] / 4); else if (n[0] > n[2]) uv.push(p[2] / 4, p[1] / 4); else uv.push(p[0] / 4, p[1] / 4); } };
      const low = p => [p[0], base, p[2]];
      for (let i = 1; i < pts.length - 1; i++) { tri(pts[0], pts[i], pts[i + 1]); tri(low(pts[0]), low(pts[i + 1]), low(pts[i])); }
      pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; tri(p, low(p), low(q)); tri(p, low(q), q); });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, CONCEPT_WHITE); m.userData.mapStatic = true; group.add(m); return m;
    };
    const S = {
      G, sides,
      // a block, and its mirror (one that already straddles the middle is written once, x0 == -x1)
      box: (x0, x1, z0, z1, top, base = 0) => { if (Math.abs(x0 + x1) < 1e-6) return void solid(x0, x1, z0, z1, top, base); sides(s => solid(x0 * s, x1 * s, z0, z1, top, base)); },
      wall: (a, b, top, base = 0, t = 0.9) => sides(s => line([a[0] * s, a[1]], [b[0] * s, b[1]], top, base, t)),
      // a run of walls through points [x, z, top] -- each piece takes its first point's height
      run: (pts, base = 0, t = 0.9) => { for (let i = 0; i + 1 < pts.length; i++) S.wall(pts[i], pts[i + 1], pts[i][2], base, t); },
      // a wall with a window through it: `at` is how far along (0..1), `w` wide, from height y0 to y1
      holed: (a, b, top, at, w, y0, y1, base = 0, t = 0.9) => {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), p = u => [a[0] + (b[0] - a[0]) * u / len, a[1] + (b[1] - a[1]) * u / len], c = at * len, l = Math.max(0, c - w / 2), r = Math.min(len, c + w / 2);
        if (l > 0.05) S.wall(a, p(l), top, base, t); if (r < len - 0.05) S.wall(p(r), b, top, base, t);
        if (y0 > base + 0.05) S.wall(p(l), p(r), y0, base, t); if (top > y1 + 0.05) S.wall(p(l), p(r), top, y1, t);
      },
      // a wall whose top runs from ha down (or up) to hb
      slope: (a, b, ha, hb, t = 1) => sides(s => {
        const A = [a[0] * s, a[1]], B = [b[0] * s, b[1]], len = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / len * t / 2, nz = (B[0] - A[0]) / len * t / 2;
        prism([[A[0] + nx, A[1] + nz, ha], [B[0] + nx, B[1] + nz, hb], [B[0] - nx, B[1] - nz, hb], [A[0] - nx, A[1] - nz, ha]]);
        const n = Math.max(2, Math.ceil(len / 0.45));
        for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n; hide(line([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u], [A[0] + (B[0] - A[0]) * v, A[1] + (B[1] - A[1]) * v], ha + (hb - ha) * (u + v) / 2, 0, t)); }
      }),
      // an upper floor of any shape: a slab you can walk under (base 2.5), or solid down to the ground (base 0)
      deck: (shape, base = DECK - SLAB, y = DECK) => sides(s => {
        const pts = shape.map(([sx, sz]) => G(sx * s, sz));
        const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: y - base, bevelEnabled: false });
        geo.rotateX(-Math.PI / 2); geo.translate(0, base - (s > 0 ? 0 : 0.002), 0);
        const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
        for (let k = 0; k < p.count; k++) { if (Math.abs(n.getY(k)) > 0.5) uv.setXY(k, p.getX(k) / 4, p.getZ(k) / 4); else uv.setXY(k, (p.getX(k) + p.getZ(k)) / 4, p.getY(k) / 4); }
        const m = new THREE.Mesh(geo, CONCEPT_WHITE); m.userData.mapStatic = true; group.add(m);
        // what you stand on: thin strips across the shape (unseen)
        const zs = pts.map(q => q[1]), z0 = Math.min(...zs), z1 = Math.max(...zs), rows = Math.max(1, Math.ceil((z1 - z0) / 0.6));
        for (let r = 0; r < rows; r++) {
          const a = z0 + (z1 - z0) * r / rows, b = z0 + (z1 - z0) * (r + 1) / rows, mid = (a + b) / 2, cut = [];
          pts.forEach(([x, z], i) => { const [u, v] = pts[(i + 1) % pts.length]; if ((z > mid) !== (v > mid)) cut.push(x + (u - x) * (mid - z) / (v - z)); });
          cut.sort((i, j) => i - j);
          for (let i = 0; i + 1 < cut.length; i += 2) if (cut[i + 1] - cut[i] > 0.05) hide(K.one((cut[i] + cut[i + 1]) / 2, mid, cut[i + 1] - cut[i], b - a, y, base));
        }
      }),
      // a ramp from the middle of its foot to the middle of its head, `width` wide, from the ground to the deck
      ramp: (lo, hi, width, y = DECK) => sides(s => {
        const [x0, z0] = G(lo[0] * s, lo[1]), [x1, z1] = G(hi[0] * s, hi[1]), run = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / run, uz = (z1 - z0) / run, ang = -Math.atan2(uz, ux);
        const dx = (hi[0] - lo[0]) * s / run, dz = (hi[1] - lo[1]) / run, ox = -dz * width / 2, oz = dx * width / 2, L = [lo[0] * s, lo[1]], H = [hi[0] * s, hi[1]];
        prism([[L[0] + ox, L[1] + oz, 0.02], [H[0] + ox, H[1] + oz, y], [H[0] - ox, H[1] - oz, y], [L[0] - ox, L[1] - oz, 0.02]]);
        const n = Math.round(y / 0.25), d = run / n, had = MAP_COLLIDERS[id].length;
        for (let i = 0; i < n; i++) { const along = PLAYER_RADIUS + (i + 0.5) * d, h = (i + 0.5) * 0.25; hide(K.one(x0 + ux * along, z0 + uz * along, d, width, h, 0, ang)); }
        for (const c of MAP_COLLIDERS[id].slice(had)) c.rampStair = true;       // (feet walk the drawn slope, not these)
        registerRamp(id, { x0, z0, ux, uz, run, rise: y, halfW: width / 2 });
      }),
      // stairs the same way, with a banister up each side
      stairs: (lo, hi, width, y = DECK, banister = true) => sides(s => {
        const L = [lo[0] * s, lo[1]], H = [hi[0] * s, hi[1]], len = Math.hypot(H[0] - L[0], H[1] - L[1]), dx = (H[0] - L[0]) / len, dz = (H[1] - L[1]) / len, n = Math.round(y / 0.3), d = len / n;
        for (let i = 0; i < n; i++) { const at = (i + 0.5) * d, c = [L[0] + dx * at, L[1] + dz * at], h = (i + 1) * y / n;
          const step = line([c[0] + dz * width / 2, c[1] - dx * width / 2], [c[0] - dz * width / 2, c[1] + dx * width / 2], h, 0, d + 0.02); if (step) step.userData.skinAs = 'deck'; }
        if (banister) for (const e of [1, -1]) {
          const ox = -dz * e * (width / 2 + 0.2), oz = dx * e * (width / 2 + 0.2), a = [L[0] + ox, L[1] + oz], b = [H[0] + ox, H[1] + oz], tx = -dz * 0.2, tz = dx * 0.2;
          prism([[a[0] + tx, a[1] + tz, 0.8], [b[0] + tx, b[1] + tz, y + 0.8], [b[0] - tx, b[1] - tz, y + 0.8], [a[0] - tx, a[1] - tz, 0.8]]);
          const m = Math.ceil(len / 0.45);
          for (let i = 0; i < m; i++) { const u = i / m, v = (i + 1) / m; hide(line([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], [a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v], y * (u + v) / 2 + 0.8, 0, 0.4)); }
        }
      }),
      // a railing: a bar on posts, `h` high from the floor it stands on
      rail: (a, b, y = DECK, h = 1.05) => {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 1.9));
        S.wall(a, b, y + h, y + h - 0.22, 0.28);
        sides(s => { for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; solid(x * s - 0.15, x * s + 0.15, z - 0.15, z + 0.15, y + h + 0.08, y); } });
      },
      // a flat patch of darker floor: looks only
      patch: (x0, x1, z0, z1, y = 0) => sides(s => { const [gx, gz] = G((x0 + x1) / 2 * s, (z0 + z1) / 2); const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(z1 - z0), 0.012, Math.abs(x1 - x0)), new THREE.MeshBasicMaterial({ color: 0x7b8294, transparent: true, opacity: 0.28, depthWrite: false })); m.position.set(gx, y + 0.012, gz); m.userData.themeDecor = true; group.add(m); }),
      // the fence nobody sees, just outside the walls, so a jump never leaves the arena
      fence: ring => sides(s => { for (let i = 0; i + 1 < ring.length; i++) {
        const a = [ring[i][0] * s, ring[i][1]], b = [ring[i + 1][0] * s, ring[i + 1][1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.05) continue;
        let nx = -(b[1] - a[1]) / len, nz = (b[0] - a[0]) / len; if (nx * (a[0] + b[0]) + nz * (a[1] + b[1] + 2 * shift) < 0) { nx = -nx; nz = -nz; }
        hide(line([a[0] + nx * 0.2, a[1] + nz * 0.2], [b[0] + nx * 0.2, b[1] + nz * 0.2], SKY, 0, 0.35)); } }),
      // the opening at the front of the picture: shut by a pane of light
      gate: (half, z) => { const [gx, gz] = G(0, z), m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.2, half * 2), new THREE.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: 0.22, depthWrite: false })); m.position.set(gx, 1.6, gz); m.userData.themeDecor = true; group.add(m);
        hide(solid(-half - 0.1, half + 0.1, z - 0.2, z + 0.2, SKY)); },
      poi: (label, sx, sz, y = 0) => { const [gx, gz] = G(sx, sz); K.mark(label, gx, gz, y); if (Math.abs(sx) > 0.5) K.mark(label + ' (far side)', gx, -gz, y); },
    };
    return S;
  }

  // one arena: its outline (the left half of the picture, front middle to back middle), and what stands in it
  function arena(id, spec) {
    const shift = -(spec.front + spec.back) / 2;
    const whole = spec.ring.concat(spec.ring.slice(1, -1).reverse().map(([x, z]) => [-x, z]));
    const floor = whole.map(([sx, sz]) => [sz + shift, sx]);
    map(id, {
      name: spec.name, desc: spec.desc, mid: [poly(floor)], spawn: 3, sky: 0x0d1128, zen: 0x090c22, music: spec.music,
      draw: K => {
        const S = tools(id, K, shift);
        const xs = floor.map(p => Math.abs(p[0])), zs = floor.map(p => Math.abs(p[1]));
        const apron = K.lookOne(0, 0, 2 * Math.max(...xs) + 44, 2 * Math.max(...zs) + 44, -0.05, -1.25); apron.userData.floor = true;     // the grid runs on past the walls, as in the picture
        S.fence(spec.ring);
        spec.draw(S);
      },
    });
    // the teams start in the halls under the two side decks
    const [x0, x1, z0, z1] = spec.pad;                                                       // in the picture's frame, left side
    MAP_SPAWNS[id] = { ally: { x0: z0 + shift, x1: z1 + shift, z0: -x1, z1: -x0 }, enemy: { x0: z0 + shift, x1: z1 + shift, z0: x0, z1: x1 } };
    // the floor is the arena, not the apron round it
    MAP_VOID[id].inside = (x, z) => inPoly(floor, x, z);
  }

  // ═══════════════ OCTAGON: the plain one ═══════════════
  arena('octagon', {
    name: 'Octagon', music: 'storm', front: 25.2, back: -40.6, pad: [-22.5, -18, -3, 3.5],
    desc: 'Octagon: an eight-sided arena. A block in a low ring in the middle, a deck round the back and sides with a tunnel under it, ramps and stairs up, and a hall under each side deck.',
    ring: [[0, 24.6], [-5.6, 24.6], [-14.2, 24.5], [-21.6, 24.5], [-23.9, 22.3], [-23.4, 17.8], [-25.9, 12.2], [-26.8, 8], [-28.4, 7.2], [-28.7, 6], [-28, -3.9], [-28, -7.4], [-26, -12.6], [-23.7, -15.6], [-21.4, -19.6], [-21.4, -23], [-18, -23], [-18, -25.4], [-10.6, -25.4], [-10.4, -37.4], [-4.8, -37.4], [-3.6, -40.2], [0, -40.2]],
    draw: S => {
      // ── the front wall: low runs, tall runs, and the two posts at the opening ──
      S.box(-5.6, -2.9, 24.1, 25.2, 4); S.box(-8.3, -7, 24.1, 25.2, 1.75); S.slope([-7, 24.65], [-5.6, 24.65], 1.75, 4, 1.1);
      S.wall([-14.3, 24.6], [-8.3, 24.6], 1.75, 0, 1.1); S.slope([-15.9, 24.6], [-14.3, 24.6], 4.25, 1.75, 1.1); S.wall([-21.8, 24.6], [-15.9, 24.6], 4.25, 0, 1.1);
      S.gate(2.9, 24.6);
      // ── the sides, front to back ──
      S.run([[-21.6, 24.6, 4.4], [-23.9, 22.3, 4.4], [-23.4, 17.8, 4.4], [-25.9, 12.2, 4.7], [-26.8, 8, 4.7]], 0, 1);
      S.box(-28.5, -25.7, 6.2, 8.1, 5.3);                                                            // the tall corner piece beside the stairs
      S.run([[-28.7, 6.2, 4.7], [-28, -3.9, 4.1], [-28, -7.4, 4.5], [-26, -12.6, 6.4], [-23.7, -15.6, 6.4], [-21.4, -19.6, 6.4], [-21.4, -23, 6.4]], 0, 1);
      S.box(-27.9, -24.9, -4.6, -3.6, 4.7, DECK);                                                    // the stub wall on the side deck
      // ── the back ──
      S.wall([-21.4, -23], [-17.8, -23], 6.9, 0, 1); S.run([[-18, -23, 4.7], [-18, -25.4, 4.7], [-10.6, -25.4, 4.7], [-10.4, -37.4, 5]], 0, 1);
      S.box(-11.3, -9.9, -26.3, -25, 6.9);
      S.wall([-10.4, -37.4], [-4.8, -37.4], 5, 0, 1); S.box(-4.9, -3.1, -40.6, -36.9, 6.5); S.wall([-3.2, -40.2], [3.2, -40.2], 5.9, 0, 1);
      // ── the upper floor: the side deck (a hall under it), and the solid deck round the back ──
      S.deck([[-28.6, 7.5], [-14, 7.5], [-13.6, -5.1], [-28, -5.1]]);
      S.deck([[-28, -5.1], [-13.6, -5.1], [-14.7, -8.1], [-16.8, -15.4], [-12.4, -15.4], [-12.1, -20.4], [-8.4, -21.8], [-6.1, -18.4], [-5.4, -18.9], [-5.4, -17], [-2.8, -17], [-2.8, -26], [0, -26], [0, -40.2], [-3.6, -40.2], [-4.8, -37.4], [-10.4, -37.4], [-10.6, -25.4], [-18, -25.4], [-18, -23], [-21.4, -23], [-21.4, -19.6], [-23.7, -15.6], [-26, -12.6], [-28, -7.4]], 0);
      S.deck([[-2.8, -26], [-2.8, -16.6], [0, -16.6], [0, -26]]);                                    // the roof of the tunnel
      // the walls under the side deck: the front with its doorway, the inner face with its wide opening, the back
      S.wall([-20.9, 7.2], [-19.5, 7.2], DECK, 0, 0.7); S.wall([-16, 7.2], [-14, 7.2], DECK, 0, 0.7); S.wall([-28.4, 7.2], [-20.9, 7.2], DECK, 0, 0.7);
      S.wall([-13.95, 7.5], [-13.85, 5.2], DECK, 0, 0.7); S.wall([-13.7, -1.8], [-13.6, -5.1], DECK, 0, 0.7);
      S.wall([-28, -5.1], [-13.6, -5.1], DECK, 0, 0.5);
      S.box(-16.9, -16.4, -3.4, 2.6, 2.5);                                                           // a screen inside the hall: the two starts cannot see each other
      // parapets along the side deck, the little wall behind it, and the block on it
      S.box(-20.4, -14, 6.9, 7.5, 4.45, DECK); S.wall([-14.25, 7.2], [-13.85, -5.1], 4.35, DECK, 0.55);
      S.wall([-14.7, -8.1], [-18.4, -10.9], 3.4, DECK, 0.5); S.wall([-19.2, -9.7], [-22.2, -12.2], 4.55, DECK, 1);
      S.box(-18.4, -16.6, -0.6, 1.1, 4.75, DECK);
      // the stairs up the side of the hall
      S.stairs([-22.65, 12.1], [-22.65, 7.4], 3.5);
      // ── the tunnel and the ramps ──
      S.box(-5.4, -2.8, -17.3, -16.2, 5.9); S.box(-2.8, 2.8, -17.1, -16.2, 4.5, 2.65);
      S.ramp([-11.05, -17.8], [-7.2, -20.15], 4.4);
      // on the back deck
      S.box(-8, -4.6, -30.3, -27.5, 4.95, DECK); S.box(-14.9, -13.4, -18.8, -17.4, 5.2, DECK);
      // ── the middle: the block, the ring round it, the four slanted walls, the two corner pieces by the front ──
      S.box(-1.6, 1.6, -1.6, 1.5, 2.75);
      S.run([[0, 7.4, 1.7], [-2.3, 7.4, 1.7], [-4.6, 4.7, 1.7], [-4.6, -1.8, 1.7], [-2.3, -4.4, 1.7], [0, -4.4, 1.7]], 0, 0.7);          // (closed: you jump in)
      S.wall([-7.4, -6.85], [-5, -10.05], 1.9, 0, 1.2); S.wall([-8.65, 8.8], [-5.85, 11.8], 1.85, 0, 1.35);
      S.box(-13.3, -9.9, 15.7, 16.8, 1.7); S.box(-13.4, -12.3, 13.8, 15.7, 1.7); S.wall([-9.8, 16.8], [-6.6, 21], 0.22, 0, 0.5);
      S.poi('Middle', 0, 11); S.poi('Inside the ring', 3, 3.5); S.poi('Tunnel', 0, -22); S.poi('Back deck', 0, -31, DECK);
      S.poi('Side deck', -21, 2, DECK); S.poi('Hall', -25, 1); S.poi('Back corner', -17, -19, DECK); S.poi('Front corner', -18, 19);
    },
  });

  // ═══════════════ OCTAGON FORT: the built-up one ═══════════════
  arena('octagon_fort', {
    name: 'Octagon Fort', music: 'forge', front: 25, back: -43.6, pad: [-22.5, -18, -3.5, 3],
    desc: 'Octagon Fort: the eight-sided arena built up. Stairs to a balcony over the tunnel, bridges on pillars round the back corners, corner gatehouses, windows, railings and cover everywhere.',
    ring: [[0, 24.4], [-7.8, 24.4], [-14.9, 24.4], [-21.2, 24.4], [-24.9, 18.6], [-26, 14.3], [-26.2, 9.8], [-28, 7], [-29.5, 5.4], [-29.7, -4], [-28.6, -10], [-26.5, -13], [-28.5, -17.5], [-29.7, -19.5], [-29.5, -25], [-27.7, -30.6], [-24.5, -37.5], [-22.1, -39.7], [-14.7, -38.1], [-13.9, -37.7], [-10.9, -41.4], [-5, -41.4], [-3.6, -43.6], [0, -43.6]],
    draw: S => {
      // ── the front wall ──
      S.box(-4.4, -2.6, 23.9, 25, 3.85); S.box(-7.7, -6.5, 23.9, 25, 1.85); S.slope([-6.5, 24.45], [-4.4, 24.45], 1.85, 3.85, 1.1);
      S.box(-2.6, -1.5, 22.5, 23.5, 1.05);
      S.holed([-13.3, 24.4], [-7.7, 24.4], 1.7, 0.5, 3.2, 0, 0.85, 0, 1);                            // the low run with a gap along its foot
      S.slope([-14.9, 24.4], [-13.3, 24.4], 3.3, 1.7, 1);
      S.holed([-21.2, 24.4], [-14.9, 24.4], 3.9, 0.55, 3, 1, 2.2, 0, 1);
      S.gate(2.6, 24.4);
      // ── the sides ──
      S.holed([-21.2, 24.4], [-24.9, 18.6], 3.25, 0.5, 2.6, 1, 2.2, 0, 1);
      S.holed([-24.9, 18.6], [-26, 14.3], 3.25, 0.5, 2, 1, 2.2, 0, 1);
      S.run([[-26, 14.3, 3.25], [-26.2, 9.8, 3.3], [-25.3, 7.4, 3.3]], 0, 1);
      S.holed([-29.2, 5.4], [-25.2, 7.3], 4.6, 0.5, 1.8, 1.4, 2.6, 0, 1);                            // the corner tower beside the stairs
      S.wall([-29.5, 5.4], [-29.7, -4], 4.5, 0, 1);
      S.holed([-29.7, -4], [-28.6, -10], 5.2, 0.5, 2.4, 3.65, 4.4, 0, 1);
      S.run([[-28.6, -10, 4.8], [-26.5, -13, 4.8], [-28.5, -17.5, 4.8], [-29.7, -19.5, 4], [-29.5, -25, 4.2], [-27.7, -30.6, 4.2], [-24.5, -37.5, 4], [-22.1, -39.7, 4]], 0, 1);
      // ── the back ──
      S.holed([-22.1, -39.7], [-14.7, -38.1], 5.25, 0.55, 2.8, 3.2, 3.95, 0, 1);
      S.box(-14.7, -12.6, -38.2, -28, 7.2);                                                          // the tall block at the end of the bridge
      S.wall([-13.9, -37.7], [-10.9, -41.4], 5.8, 0, 1);
      S.holed([-10.9, -41.4], [-5, -41.4], 5.8, 0.55, 2.4, 4.05, 4.65, 0, 1);
      S.box(-5, -3.2, -43.6, -40.1, 7.2);
      S.wall([-3.2, -43.6], [-2.05, -43.6], 5.3, 4.55, 0.9); S.wall([-0.95, -43.6], [-0.45, -43.6], 5.3, 4.55, 0.9);   // (three windows in it)
      S.wall([-3.2, -43.6], [0, -43.6], 4.55, 0, 0.9); S.wall([-3.2, -43.6], [0, -43.6], 6.4, 5.3, 0.9);
      // ── the upper floor ──
      S.deck([[-29.5, 6.3], [-14.1, 6.3], [-13.1, -3.4], [-13.1, -8.1], [-14.3, -9.5], [-15.7, -11.2], [-23, -11], [-28.6, -9.9]]);     // the side deck, a hall under it
      S.deck([[-28.6, -9.9], [-23, -11], [-22.9, -18], [-29.6, -19.4], [-28.5, -17.5], [-26.5, -13]]);                                 // the walk along the wall
      S.deck([[-29.6, -19.4], [-22.9, -18], [-22.2, -23.6], [-22.2, -26.8], [-29.4, -26.6]]);                                         // the gatehouse roof
      S.deck([[-22.2, -23.6], [-11, -23.6], [-11, -26.8], [-22.2, -26.8]], DECK - 0.65);                                              // the bridge
      S.deck([[-11, -23.6], [-8.3, -24], [-5.8, -21.1], [-5, -19.4], [-2.5, -19.4], [-2.5, -28], [0, -28], [0, -43.6], [-3.6, -43.6], [-5, -41.4], [-10.9, -41.4], [-12.6, -39.3], [-12.6, -28], [-11, -28]], 0);   // the back deck, solid
      S.deck([[-2.5, -28], [-2.5, -19.4], [0, -19.4], [0, -28]]);                                    // the roof of the tunnel
      // pillars under the bridge and the gatehouse
      S.box(-17.5, -15.9, -26, -23.8, 2.4); S.box(-13.7, -12.1, -26, -23.8, 2.4);
      S.box(-29.4, -28.3, -20.4, -19.4, 2.5); S.box(-24, -22.9, -19.4, -18.3, 2.5); S.box(-23.3, -22.2, -26.6, -25.4, 2.5); S.box(-29.3, -28.2, -25.9, -24.8, 2.5);
      S.box(-23.9, -22.9, -12.2, -11.2, 2.5);
      S.box(-24.5, -22.9, -19.5, -18, 3.75); S.box(-29.5, -28, -19.7, -18.3, 3.75);                  // the gatehouse's two front corners, a head above its roof
      // walls under the side deck: front with its doorway, inner face with its opening, back
      S.wall([-29.5, 6], [-19.1, 6], DECK, 0, 0.7); S.wall([-15.4, 6], [-14.1, 6], DECK, 0, 0.7);
      S.wall([-14.45, 6.3], [-14.2, 4.5], DECK, 0, 0.7); S.wall([-13.45, -3.4], [-13.45, -8.1], DECK, 0, 0.7);
      S.wall([-13.2, -8.1], [-15.7, -10.9], DECK, 0, 0.5); S.wall([-15.7, -10.9], [-22.9, -10.8], DECK, 0, 0.5);
      S.box(-16.9, -16.4, -4.2, 3.6, 2.5);                                                           // the screen inside the hall
      // railings and parapets round the side deck
      S.rail([-20.4, 6], [-14.4, 6]); S.rail([-14.35, 4.9], [-13.35, -3.4]); S.rail([-13.35, -3.9], [-13.35, -7.8]);
      S.wall([-16.8, -7.9], [-14.4, -9.4], 4.5, DECK, 1.2); S.rail([-14.4, -9.7], [-15.8, -11]);
      // the walled nook in the outer corner of the side deck
      S.wall([-29.2, -3.4], [-25.5, -3.8], 4.2, DECK, 0.8); S.rail([-25, -3.3], [-24.5, 3.2]); S.wall([-24.5, 3.5], [-24.5, 4.4], 4.45, DECK, 0.8);
      // cover on the side deck
      S.box(-21.8, -19.8, -1.1, 0.1, 4.35, DECK); S.wall([-20.2, -1.1], [-19.3, -6.3], 3.75, DECK, 0.9); S.box(-19.8, -18.6, -7.7, -6.3, 4.35, DECK);
      S.box(-16.6, -15.6, -1.7, 2.1, 4.4, DECK);
      S.box(-26.8, -24.9, -6.3, -5.1, 3.5, DECK); S.box(-24.9, -23.7, -6.6, -5.3, 4.72, DECK);
      // the walk and the gatehouse: parapet, rail, the crate on the roof
      S.rail([-23.1, -12.4], [-23, -17.6]); S.wall([-29.4, -19.7], [-29.3, -24.6], 3.8, DECK, 0.6); S.box(-28.2, -26.6, -21.8, -20.2, 4.5, DECK);
      S.rail([-22.2, -26.6], [-14.9, -26.6]); S.rail([-21.4, -23.8], [-11.4, -23.8], DECK, 0.7);
      // ── the stairs ──
      S.stairs([-23.1, 10.7], [-23.1, 6.2], 3.3);
      S.stairs([-10.35, -18.95], [-7.05, -22.55], 3.6);
      // ── the tunnel and the balcony over it ──
      S.box(-5, -2.5, -20.5, -19.4, DECK); S.box(-2.5, 2.5, -20.1, -19.4, 3.75, 2.7);
      S.rail([-2.9, -19.75], [2.9, -19.75], 3.7, 0.65);
      S.wall([-5.9, -21.9], [-3.3, -21.1], 4.6, DECK, 1); S.box(-5.4, -3.9, -23, -21.9, 4.85, DECK); S.rail([-5.9, -23.2], [-6.1, -26.4]);
      // on the back deck
      S.box(-1.8, 1.8, -31.8, -29.7, 5.35, DECK);
      S.box(-11.1, -8.3, -34, -31.7, 5.05, DECK); S.wall([-12.1, -29.5], [-10, -29.4], 5, DECK, 1.6); S.box(-8.9, -8, -27.2, -26.3, 4.25, DECK);
      S.box(-6.4, -5.3, -30.2, -29.1, 4.4, DECK); S.wall([-5.1, -30.7], [-3.8, -32.7], 4.5, DECK, 1);
      // ── the middle: the block, its ring with a barred way in at the front and back, the four little blocks ──
      S.box(-1.5, 1.5, -1.6, 1.5, 2.75);
      S.run([[-1.35, 8.1, 1.4], [-2.9, 8.1, 1.4], [-4.6, 5, 1.4], [-5.7, 3.3, 1.4], [-5.7, -0.8, 1.4], [-5.1, -3.7, 1.4], [-2.9, -7.2, 1.4], [-1.35, -7.2, 1.4]], 0, 0.8);
      for (const [x, z] of [[-2.9, 8.1], [-5.7, 3.3], [-5.7, -0.8], [-2.9, -7.2]]) S.box(x - 0.5, x + 0.5, z - 0.5, z + 0.5, 1.65);
      for (const z of [8.1, -7.2]) S.box(-1.35, 1.35, z - 0.25, z + 0.25, 1.3, 0.95);
      S.box(-3.7, -2.7, 2.1, 3.1, 1.12); S.box(-3.7, -2.7, -3.6, -2.6, 1.12);
      // cover between the ring and the walls
      S.wall([-7.1, -9.75], [-3.3, -13.55], 1.15, 0, 1.35); S.box(-6.5, -5.5, -15.8, -14.8, 1.35);
      S.box(-11.2, -10.1, -13.8, -12.7, 2.2); S.wall([-15.2, -13.4], [-11.2, -13.25], 1.05, 0.75, 0.3); S.box(-15.4, -14.9, -13.65, -13.15, 1.15);
      S.run([[-12.9, -8.3, 0.4], [-11.2, -6.4, 0.4], [-9.2, -5.6, 0.4]], 0, 0.35);
      S.box(-10.4, -9.3, -1.7, -0.6, 2.28);
      S.wall([-8.5, 8.7], [-5.4, 12.7], 1.2, 0, 1);
      S.box(-11.7, -10.6, 6, 7.1, 1.72); S.box(-13.6, -11.2, 12.3, 14.3, 1.73);
      S.box(-4.5, -1.9, 13.9, 15, 1.32);
      S.box(-9.35, -8.35, 16.1, 17.2, 2.24); S.wall([-8.4, 16.9], [-5.9, 18.6], 0.9, 0, 0.8);
      S.wall([-20.8, 14.1], [-18.4, 15.7], 1.15, 0, 1.2); S.wall([-22.1, 16.1], [-20.1, 17.4], 1.1, 0, 1.2);
      S.wall([-18.2, 14.9], [-15.8, 14.9], 0.42, 0, 0.6); S.wall([-15.8, 14.9], [-12.9, 19.8], 0.32, 0, 0.5);
      S.wall([-23.4, -20.6], [-19.8, -17], 1.12, 0, 0.9);                                             // the low wall in front of the gatehouse
      // the darker lanes painted on the floor
      S.patch(-13, -6.2, -3.6, 1.3); S.patch(-18.4, -16.4, 8, 22); S.patch(-10.4, -5.8, 20.3, 21.4);
      S.poi('Middle', 0, 11.5); S.poi('Inside the ring', 3.8, 1); S.poi('Tunnel', 0, -24); S.poi('Balcony', 3.4, -26, DECK);
      S.poi('Side deck', -22, 2.5, DECK); S.poi('Hall', -25.5, 1); S.poi('Bridge', -19, -25.2, DECK); S.poi('Under the bridge', -20, -32); S.poi('Back deck', -7, -37, DECK); S.poi('Front corner', -18, 20);
    },
  });
})();
