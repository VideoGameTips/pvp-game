// 🔷 NEXUS (10v10), built from the Map Pack V5 sheet: a raised reactor ring in the middle, two broad ramps from the team ends, a ramp at the head of
// each T-shaped end on the long sides, four two-floor corner buildings whose roofs send skybridges up to the ring, and a walkway across each team end.
// Drawn in the sheet's studs: u runs from the blue end (negative) to the red, v across. In the game u becomes -z (blue = ally = +z) and v becomes x.
// Levels in studs 0 / 8 / 16 / 24 are 0 / 3 / 6 / 9 m: ground, first floor, roof, ring. Nothing is random, so every player builds the same map.
(() => {
  'use strict';
  const ID = 'nexus', S = 0.75, L1 = 3, L2 = 6, L3 = 9, HU = 118, HV = 78;
  addMap(ID, { sky: 0xbfd4ea, grid: 'map', cell: 0.9, desc: 'Nexus: 10v10 around a raised reactor ring, with skybridges from four corner buildings.' }, () => {
    setMapBounds(ID, HV * 2 * S, HU * 2 * S);
    const G = MAP_GROUPS[ID], X = v => v * S, Z = u => -u * S;
    const gtex = (floor, fine, bold, rx, ry) => { const t = _duelGridTexture(floor, fine, bold); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
    const lambert = (a, b, c) => new THREE.MeshLambertMaterial({ map: gtex(a, b, c, 0.5, 0.5) });
    const mats = {
      top: lambert('#e9edf4', '#cdd5e0', '#aab6c6'), block: lambert('#d3d9e4', '#b7c0ce', '#98a4b7'), rail: lambert('#c2cad8', '#a8b2c3', '#8b97ac'),
      flatTop: new THREE.MeshLambertMaterial({ map: gtex('#e9edf4', '#cdd5e0', '#aab6c6', 0.25, 0.25) }),   // (extruded shapes carry their UVs in metres)
      flatSide: new THREE.MeshLambertMaterial({ map: gtex('#c6cdd8', '#aeb7c5', '#929db0', 0.25, 0.25) }),
      glow: new THREE.MeshBasicMaterial({ color: 0x8fe0ff }), line: new THREE.MeshLambertMaterial({ color: 0x9aa6bc }),
    };
    const add = m => { G.add(m); m.receiveShadow = true; return m; };
    const solid = (x0, y0, z0, x1, y1, z1) => MAP_COLLIDERS[ID].push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
    const faces = side => [side, side, mats.top, side, side, side];
    const scaleUV = (geo, w, h, d) => {                                                    // one grid tile every 4 m, whatever the size
      const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / 2, uv.getY(i) * dims[f][1] / 2); }
    };
    // a straight box between two corners in studs (either order), y0..y1 in metres
    const box = (u0, u1, v0, v1, y0, y1, side = mats.block) => {
      const x0 = Math.min(X(v0), X(v1)), x1 = Math.max(X(v0), X(v1)), z0 = Math.min(Z(u0), Z(u1)), z1 = Math.max(Z(u0), Z(u1));
      const geo = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); scaleUV(geo, x1 - x0, y1 - y0, z1 - z0);
      add(new THREE.Mesh(geo, faces(side))).position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      solid(x0, y0, z0, x1, y1, z1);
    };
    const glow = (u, v, y, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.glow); m.position.set(X(v), y, Z(u)); G.add(m); };
    // outlines (each a list of [u, v]) pushed up from y0 to y1; a second outline inside the first is a hole. Collision is 0.75 m rows.
    const prism = (outlines, y0, y1) => {
      const polys = outlines.map(o => o.map(([u, v]) => [X(v), Z(u)]));
      const path = (T, pts) => { const p = new T(); pts.forEach(([x, z], i) => (i ? p.lineTo(x, -z) : p.moveTo(x, -z))); p.closePath(); return p; };
      const shape = path(THREE.Shape, polys[0]); shape.holes = polys.slice(1).map(h => path(THREE.Path, h));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
      add(new THREE.Mesh(geo, [mats.flatTop, mats.flatSide])).position.y = y0;
      const zs = polys[0].map(p => p[1]), c = 0.75, open = new Map(), first = Math.floor(Math.min(...zs) / c) * c, last = Math.max(...zs);
      const close = (r, z) => solid(r.a, y0, r.z, r.b, y1, z);
      for (let z = first; z < last + c; z += c) {
        const mid = z + c / 2, cuts = [], runs = new Map();
        for (const pts of polys) pts.forEach(([ax, az], i) => { const [bx, bz] = pts[(i + 1) % pts.length]; if ((az > mid) !== (bz > mid)) cuts.push(ax + (bx - ax) * (mid - az) / (bz - az)); });
        cuts.sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i += 2) { const a = Math.round(cuts[i] / c) * c, b = Math.round(cuts[i + 1] / c) * c; if (b > a) runs.set(a + ':' + b, [a, b]); }
        for (const [k, r] of open) if (!runs.has(k)) { close(r, z); open.delete(k); }
        for (const [k, [a, b]] of runs) if (!open.has(k)) open.set(k, { a, b, z });
      }
      for (const r of open.values()) close(r, last + c);
    };
    // A beam seen from above runs from a to b (studs); its walking surface goes from height ya to yb. This draws it: `low(top)` is its underside.
    const beam = (ax, az, bx, bz, w, ya, yb, t0, t1, low, side) => {
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), L = (t1 - t0) * len, tm = (t0 + t1) / 2;
      const geo = new THREE.BoxGeometry(L, 1, w); scaleUV(geo, L, 1, w);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const top = ya + (yb - ya) * (p.getX(i) < 0 ? t0 : t1); p.setY(i, p.getY(i) > 0 ? top : low(top)); }
      geo.computeVertexNormals();
      const m = add(new THREE.Mesh(geo, faces(side)));
      m.position.set(ax + dx * tm, 0, az + dz * tm); m.rotation.y = Math.atan2(-dz, dx);
    };
    // a deck, flat or sloping, straight or diagonal. Below `fill` metres a slope is solid to the ground; above it you can walk underneath.
    const deck = (a, b, width, ya, yb, fill = 0) => {
      const ax = X(a[1]), az = Z(a[0]), bx = X(b[1]), bz = Z(b[0]), dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), w = width * S, thick = 0.45;
      const cut = fill && yb !== ya ? Math.max(0, Math.min(1, (fill - ya) / (yb - ya))) : 0;
      if (cut > 0) beam(ax, az, bx, bz, w, ya, yb, 0, cut, () => 0, mats.block);
      beam(ax, az, bx, bz, w, ya, yb, cut, 1, top => top - thick, mats.block);
      // The ground under a body comes from every box within its radius, so each box takes its height from one radius further down the slope.
      const back = Math.sign(yb - ya) * PLAYER_RADIUS;
      const heightAt = s => Math.max(0.05, ya + (yb - ya) * Math.max(0, Math.min(1, (s - back) / len)));
      const put = (x0, x1, z0, z1, h) => solid(x0, fill && h < fill ? 0 : h - thick, z0, x1, h, z1);
      if (Math.abs(dx) < 1e-6 || Math.abs(dz) < 1e-6) {                                    // along the grid: one box across the whole width per half metre
        const n = Math.ceil(len / 0.5), ux = dx / len, uz = dz / len;
        for (let i = 0; i < n; i++) {
          const s0 = i * len / n, s1 = (i + 1) * len / n, h = heightAt((s0 + s1) / 2), alongX = Math.abs(ux) > 0.5;
          const p0 = alongX ? ax + ux * s0 : az + uz * s0, p1 = alongX ? ax + ux * s1 : az + uz * s1;
          if (alongX) put(Math.min(p0, p1), Math.max(p0, p1), az - w / 2, az + w / 2, h);
          else put(ax - w / 2, ax + w / 2, Math.min(p0, p1), Math.max(p0, p1), h);
        }
      } else {                                                                             // diagonal: rows of small boxes, joined where the height matches
        const c = 0.75, reach = w / 2;
        for (let z = Math.floor((Math.min(az, bz) - reach) / c) * c; z < Math.max(az, bz) + reach; z += c) {
          let run = null;
          const flush = () => { if (run) put(run.x0, run.x1, z, z + c, run.h); run = null; };
          for (let x = Math.floor((Math.min(ax, bx) - reach) / c) * c; x < Math.max(ax, bx) + reach; x += c) {
            const px = x + c / 2 - ax, pz = z + c / 2 - az, s = (px * dx + pz * dz) / len, off = Math.abs(px * dz - pz * dx) / len;
            if (s < 0 || s > len || off > w / 2) { flush(); continue; }
            const h = Math.round(heightAt(s) / 0.25) * 0.25;
            if (run && Math.abs(run.h - h) < 0.01) run.x1 = x + c; else { flush(); run = { x0: x, x1: x + c, h }; }
          }
          flush();
        }
      }
    };
    // a low wall along an edge from a to b, standing on a surface that goes from ya to yb
    const rail = (a, b, ya, yb = ya) => {
      const ax = X(a[1]), az = Z(a[0]), bx = X(b[1]), bz = Z(b[0]), dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz), H = 0.95;
      if (len < 0.3) return;
      beam(ax, az, bx, bz, 0.4, ya + H, yb + H, 0, 1, top => top - H - 0.15, mats.rail);
      // Collision: along the grid one box does a whole flat rail (a metre of a sloping one); a diagonal rail needs a row of posts. (Fewer boxes, faster game.)
      const straight = Math.abs(dx) < 1e-6 || Math.abs(dz) < 1e-6;
      const n = straight ? (ya === yb ? 1 : Math.ceil(len / 1)) : Math.ceil(len / 0.55);
      for (let i = 0; i < (straight ? n : n + 1); i++) {
        const t0 = i / n, t1 = straight ? (i + 1) / n : t0, pad = straight ? 0.2 : 0.3;
        const x0 = ax + dx * t0, x1 = ax + dx * t1, z0 = az + dz * t0, z1 = az + dz * t1, p = ya + (yb - ya) * t0, q = ya + (yb - ya) * t1;
        solid(Math.min(x0, x1) - pad, Math.min(p, q) - 0.15, Math.min(z0, z1) - pad, Math.max(x0, x1) + pad, (p + q) / 2 + H, Math.max(z0, z1) + pad);
      }
    };
    // both rails of a deck, `inset` studs in from its sides, stopping `ends` studs short of each end
    const rails = (a, b, width, ya, yb, ends = [0, 0]) => {
      const du = b[0] - a[0], dv = b[1] - a[1], len = Math.hypot(du, dv), nu = -dv / len, nv = du / len, half = width / 2 - 0.35;
      const at = (s, side) => [a[0] + du * s / len + nu * half * side, a[1] + dv * s / len + nv * half * side];
      const h = s => ya + (yb - ya) * s / len;
      for (const side of [-1, 1]) rail(at(ends[0], side), at(len - ends[1], side), h(ends[0]), h(len - ends[1]));
    };

    // ── the floor and the outer wall ──
    const W = HV * 2 * S, D = HU * 2 * S;
    const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ map: gtex('#7f8ba1', '#6d788e', '#59647a', W / 4, D / 4) })));
    ground.rotation.x = -Math.PI / 2;
    const edge = [[-116, -44], [-94, -76], [94, -76], [116, -44], [116, 44], [94, 76], [-94, 76], [-116, 44]];
    edge.forEach((a, i) => {
      const b = edge[(i + 1) % edge.length], du = b[0] - a[0], dv = b[1] - a[1], len = Math.hypot(du, dv), nu = -dv / len * 1.5, nv = du / len * 1.5;
      prism([[[a[0] + nu, a[1] + nv], [b[0] + nu, b[1] + nv], [b[0] - nu, b[1] - nv], [a[0] - nu, a[1] - nv]]], 0, 5);
    });
    const stripe = (u, v, du, dv) => { const m = new THREE.Mesh(new THREE.BoxGeometry(dv * S, 0.02, du * S), mats.line); m.position.set(X(v), 0.012, Z(u)); G.add(m); };
    for (let u = -108; u <= 108; u += 9) stripe(u, 0, 4.5, 0.5);
    for (const s of [-1, 1]) {
      for (const u of [66, 78]) stripe(u * s, 0, 0.5, 52);
      for (let u = -48; u <= 48; u += 9) stripe(u, 70 * s, 4.5, 0.5);
    }

    // ── the reactor in the middle ──
    prism([[[5, 11], [11, 5], [11, -5], [5, -11], [-5, -11], [-11, -5], [-11, 5], [-5, 11]]], 0, 0.45);
    box(-2.5, 2.5, -2.5, 2.5, 0.45, 5);
    for (const y of [1.2, 2.6, 4]) glow(0, 0, y, 5.4 * S, 0.22, 5.4 * S);
    glow(0, 0, 5.2, 2.4 * S, 0.35, 2.4 * S);

    // ── the ring, on eight legs ──
    const outer = [[12, 35], [35, 17], [35, -17], [12, -35], [-12, -35], [-35, -17], [-35, 17], [-12, 35]];
    const inner = [[8, 23], [23, 11], [23, -11], [8, -23], [-8, -23], [-23, -11], [-23, 11], [-8, 23]];
    prism([outer, inner], L3 - 0.75, L3);
    inner.forEach((a, i) => rail(a, inner[(i + 1) % inner.length], L3));
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const P = (u, v) => [u * su, v * sv];
      for (const [u, v] of [[11, 32.5], [32.5, 15.5]]) box((u - 1.5) * su, (u + 1.5) * su, (v - 1.5) * sv, (v + 1.5) * sv, 0, L3 - 0.75);
      rail(P(7, 34.5), P(11.8, 34.5), L3);                                                  // beside the end ramp
      rail(P(34.5, 10), P(34.5, 16.8), L3);                                                 // beside the team ramp
      const along = s => P(11.7 + 23 * s / 29.2, 34.6 - 18 * s / 29.2);                     // the angled side, open where the skybridge lands
      rail(along(0), along(14.5), L3); rail(along(26), along(29.2), L3);
    }
    for (const s of [-1, 1]) {
      // from each team end: the broad ramp up the middle
      deck([64 * s, 0], [34.5 * s, 0], 20, 0, L3, 2.8);
      rails([64 * s, 0], [34.5 * s, 0], 20, 0, L3, [0, 0.5]);
      // from each long side: the T-shaped end and its ramp
      deck([0, 66 * s], [0, 34.5 * s], 14, 0, L3, 2.8);
      rails([0, 66 * s], [0, 34.5 * s], 14, 0, L3, [0, 0.5]);
      for (const u of [-1, 1]) {
        box(7.2 * u, 17 * u, 52 * s, 66 * s, 0, 2.4);
        box(15.6 * u, 17.4 * u, 64.6 * s, 66.4 * s, 2.4, 3.8); glow(16.5 * u, 65.5 * s, 3.95, 1.5, 0.3, 1.5);
      }
    }

    // ── the walkway across each team end, one floor up, between its two buildings ──
    for (const s of [-1, 1]) {
      deck([72 * s, -30.5], [72 * s, 30.5], 8, L1, L1);
      rails([72 * s, -30.5], [72 * s, 30.5], 8, L1, L1, [0.5, 0.5]);
      for (const v of [-16, 16]) for (const du of [-3.2, 3.2]) box(72 * s + du - 0.7, 72 * s + du + 0.7, v - 0.7, v + 0.7, 0, L1 - 0.45);
    }

    // ── the four corner buildings: ground, first floor and roof, a wing on each side, a skybridge up to the ring ──
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const B = (u0, u1, v0, v1, y0, y1, m) => box(u0 * su, u1 * su, v0 * sv, v1 * sv, y0, y1, m);
      // a wall along u (at a fixed v) or along v (at a fixed u), with holes: [centre, width, sill, head] above the floor it starts on
      const wall = (axis, f0, f1, from, to, base, top, holes) => {
        const piece = (a, b, y0, y1) => { if (b - a > 0.05 && y1 - y0 > 0.05) (axis === 'u' ? B(a, b, f0, f1, y0, y1) : B(f0, f1, a, b, y0, y1)); };
        let at = from;
        for (const [c, w, sill, head] of holes.slice().sort((p, q) => p[0] - q[0])) {
          piece(at, c - w / 2, base, top);
          piece(c - w / 2, c + w / 2, base, base + sill);
          piece(c - w / 2, c + w / 2, base + head, top);
          at = c + w / 2;
        }
        piece(at, to, base, top);
      };
      const door = (c, w = 6) => [c, w, 0, 2.5], win = c => [c, 4.5, 1.05, 2.2];
      const T1 = L1 - 0.35, T2 = L2 - 0.35;
      // the side that faces the other building of its team (the walkway comes in upstairs)
      wall('u', 30, 31.2, 52, 86, 0, L1, [door(60), win(70), win(79)]);
      wall('u', 30, 31.2, 52, 86, L1, T2, [win(59), door(72, 7), win(81)]);
      // the outward side
      wall('u', 62.8, 64, 52, 86, 0, L1, [door(58), win(69), win(79)]);
      wall('u', 62.8, 64, 52, 86, L1, T2, [win(58), win(69), win(80)]);
      // the side that faces the middle of the map
      wall('v', 52, 53.2, 31.2, 62.8, 0, L1, [door(35.5, 5)]);
      wall('v', 52, 53.2, 31.2, 62.8, L1, T2, [win(36), door(51), win(59)]);
      // the side that faces the team's end
      wall('v', 84.8, 86, 31.2, 62.8, 0, L1, []);
      wall('v', 84.8, 86, 31.2, 62.8, L1, T2, [door(40), win(52), win(59)]);
      // first floor, with the opening over the first stair
      B(53.2, 84.8, 31.2, 52, T1, L1); B(53.2, 66, 52, 58, T1, L1); B(80, 84.8, 52, 58, T1, L1); B(53.2, 84.8, 58, 62.8, T1, L1);
      // roof, with the opening over the second stair
      B(52, 86, 30, 36, T2, L2); B(52, 72, 36, 50, T2, L2); B(78, 86, 36, 50, T2, L2); B(52, 86, 50, 64, T2, L2);
      // the roof's parapet, open where the skybridge lands, and the box in the middle of the roof
      B(52, 86, 30, 30.9, L2, L2 + 0.9, mats.rail); B(52, 86, 63.1, 64, L2, L2 + 0.9, mats.rail); B(85.1, 86, 30.9, 63.1, L2, L2 + 0.9, mats.rail);
      B(52, 52.9, 30.9, 33.2, L2, L2 + 0.9, mats.rail); B(52, 52.9, 44.5, 63.1, L2, L2 + 0.9, mats.rail);
      B(58, 66, 44, 52, L2, L2 + 1.5);
      // stairs: a climb toward the middle on the ground floor, then one back toward the walkway side up to the roof
      const flight = (u, v, du, dv, run, y0, wide) => {
        const first = G.children.length, x = X(v * sv), z = Z(u * su), ux = dv * sv, uz = -du * su;
        _gbRampUp(ID, x, z, ux, uz, wide * S, y0, L1, run * S, 0xd3d9e4);
        G.children[first].material = mats.rail;
        if (y0 === 0) registerRamp(ID, { x0: x, z0: z, ux, uz, run: run * S, rise: L1, halfW: wide * S / 2 });
      };
      flight(80, 55, -1, 0, 14, 0, 6);
      flight(75, 50, 0, -1, 14, L1, 6);
      // the wing at the team's end (outer corner cut off), with its own ramp up to it, and the small wing toward the middle
      prism([[[86 * su, 28 * sv], [106 * su, 28 * sv], [106 * su, 44 * sv], [92 * su, 64 * sv], [86 * su, 64 * sv]]], 0, L1);
      flight(104, 24, -1, 0, 14, 0, 8);
      B(86, 90, 20, 28, 0, L1);
      B(38, 52, 40, 62, 0, L1);
      // the skybridge: from the roof up to the ring, on one leg
      const from = [53.4 * su, 39.4 * sv], to = [27 * su, 21.8 * sv];
      deck(from, to, 8, L2, L3);
      rails(from, to, 8, L2, L3, [3, 1.5]);
      B(39, 41.4, 29.4, 31.8, 0, 7.1);
      glow(52.5 * su, 45 * sv, L2 + 1.15, 0.7, 0.3, 0.7);
    }

    // ── cover on the ground ──
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const B = (u, v, du, dv, h) => box((u - du / 2) * su, (u + du / 2) * su, (v - dv / 2) * sv, (v + dv / 2) * sv, 0, h);
      B(15.5, 15.5, 5, 2.4, 1.3); B(46, 17, 3, 7, 1.5); B(28, 54, 6, 4, 1.8); B(62, 18, 4, 4, 1.3);
      // the screen in front of each spawn: out to 16 studs (12 m), past the spawn's own 10.5 m, or its two outer edges see the other spawn
      B(93, 10.5, 2.4, 11, 2);
    }

    // ── spawns ──
    MAP_SPAWNS[ID] = { ally: { x0: X(-14), x1: X(14), z0: Z(-98), z1: Z(-112) }, enemy: { x0: X(-14), x1: X(14), z0: Z(112), z1: Z(98) } };
    for (const [team, color] of [['ally', 0x2f86ff], ['enemy', 0xee3340]]) {
      const r = MAP_SPAWNS[ID][team], pad = new THREE.Mesh(new THREE.BoxGeometry(4, 0.03, 4), new THREE.MeshBasicMaterial({ color }));
      pad.position.set((r.x0 + r.x1) / 2, 0.025, (r.z0 + r.z1) / 2); G.add(pad);
    }
  });
})();
