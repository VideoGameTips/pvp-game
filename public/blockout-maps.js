// 🧱 HIGHLAND RIDGE and SCRAPYARD, two 10v10 maps built from Andy's blockout sheets.
// Both are drawn in the sheet's own "studs": u runs along the map (negative = the blue end), v across it (negative = the far edge in the picture).
// In the game u becomes -z (blue = ally = +z) and v becomes x. S metres to a stud; one level (+8 on the sheet) is 3 m.
// Both spawns are on the ground, and the ground joins them, so bots can always cross; the high ground is reached by ramps and stairs.
// Nothing here is random at run time (the scrapyard's clutter is seeded), so every player builds the same map.
(() => {
  'use strict';
  const S = 0.85, L1 = 3, L2 = 6;

  function kit(ID, HU, HV) {
    const W = HV * 2 * S, D = HU * 2 * S;
    setMapBounds(ID, W, D);
    const G = MAP_GROUPS[ID];
    const X = v => v * S, Z = u => -u * S;
    const gtex = (floor, fine, bold, rx, ry) => { const t = _duelGridTexture(floor, fine, bold); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
    const mats = {
      top: new THREE.MeshLambertMaterial({ map: gtex('#e9edf4', '#cdd5e0', '#aab6c6', 0.25, 0.25) }),
      side: new THREE.MeshLambertMaterial({ map: gtex('#c6cdd8', '#aeb7c5', '#929db0', 0.25, 0.25) }),
      block: new THREE.MeshLambertMaterial({ map: gtex('#d5dbe5', '#b9c2cf', '#9aa6b8', 0.5, 0.5) }),
      dark: new THREE.MeshLambertMaterial({ color: 0x8d96a6 }),
      lamp: new THREE.MeshBasicMaterial({ color: 0xffb45a }),
    };
    const add = m => { G.add(m); m.receiveShadow = true; return m; };
    const solid = (x0, y0, z0, x1, y1, z1) => MAP_COLLIDERS[ID].push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
    const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ map: gtex('#b3bac6', '#9ca5b3', '#838da0', W / 4, D / 4) })));
    ground.rotation.x = -Math.PI / 2;

    // a polygon (game x, z) as rectangles 0.7 m fine, for collision
    const rects = pts => {
      const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), c = 0.7, out = [], open = new Map();
      const x0 = Math.floor(Math.min(...xs) / c) * c, x1 = Math.max(...xs), z0 = Math.floor(Math.min(...zs) / c) * c, z1 = Math.max(...zs);
      for (let z = z0; z < z1 + c; z += c) {
        const mid = z + c / 2, cuts = [];
        pts.forEach(([ax, az], i) => { const [bx, bz] = pts[(i + 1) % pts.length]; if ((az > mid) !== (bz > mid)) cuts.push(ax + (bx - ax) * (mid - az) / (bz - az)); });
        cuts.sort((a, b) => a - b);
        const runs = new Set();
        for (let i = 0; i + 1 < cuts.length; i += 2) {
          const a = x0 + Math.round((cuts[i] - x0) / c) * c, b = x0 + Math.round((cuts[i + 1] - x0) / c) * c;
          if (b > a) runs.add(a + ':' + b);
        }
        for (const [k, r] of open) if (!runs.has(k)) { out.push([r.a, r.z, r.b, z]); open.delete(k); }
        for (const k of runs) if (!open.has(k)) { const [a, b] = k.split(':').map(Number); open.set(k, { a, b, z }); }
      }
      for (const r of open.values()) out.push([r.a, r.z, r.b, z1 + c]);
      return out;
    };
    // any shape pushed up from y0 to y1; pts in studs [u, v]
    const prism = (uv, y0, y1, mat) => {
      const pts = uv.map(([u, v]) => [X(v), Z(u)]);
      const shape = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z))); shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
      const m = add(new THREE.Mesh(geo, mat || [mats.top, mats.side])); m.position.y = y0;
      for (const [a, b, c, d] of rects(pts)) solid(a, y0, b, c, y1, d);
    };
    // a straight box: u0..u1 by v0..v1
    const box = (u0, u1, v0, v1, y0, y1, mat) => {
      const x0 = X(v0), x1 = X(v1), z0 = Z(u1), z1 = Z(u0);
      const geo = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), uv = geo.attributes.uv, dims = [[z1 - z0, y1 - y0], [z1 - z0, y1 - y0], [x1 - x0, z1 - z0], [x1 - x0, z1 - z0], [x1 - x0, y1 - y0], [x1 - x0, y1 - y0]];
      for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / 2, uv.getY(i) * dims[f][1] / 2); }
      const m = add(new THREE.Mesh(geo, mat || mats.block)); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      solid(x0, y0, z0, x1, y1, z1);
    };
    // a run of wall or deck from a to b (studs), `width` studs wide, between two heights
    const seg = (a, b, width, y0, y1, mat) => {
      const du = b[0] - a[0], dv = b[1] - a[1], len = Math.hypot(du, dv); if (len < 0.1) return;
      const nu = -dv / len * width / 2, nv = du / len * width / 2;
      const strip = [[a[0] + nu, a[1] + nv], [b[0] + nu, b[1] + nv], [b[0] - nu, b[1] - nv], [a[0] - nu, a[1] - nv]];
      prism(strip, y0, y1, mat);
      return strip.map(([u, v]) => [X(v), Z(u)]);
    };
    // a ramp or stair: foot at (u, v), climbing toward 'u+', 'u-', 'v+' or 'v-', `run` and `width` in studs, from height y0 up by `rise` metres
    const ramp = (u, v, dir, run, rise, width, y0 = 0, stairs = false) => {
      const [ux, uz] = dir === 'u+' ? [0, -1] : dir === 'u-' ? [0, 1] : dir === 'v+' ? [1, 0] : [-1, 0];
      const next = G.children.length, x = X(v), z = Z(u), r = run * S, w = width * S;
      _gbRampUp(ID, x, z, ux, uz, w, y0, rise, r, 0xdde2ea);
      const wedge = G.children[next]; wedge.material = mats.block;
      if (stairs) {                                                                     // drawn as steps (walked as the same smooth climb)
        wedge.visible = false;
        const n = Math.round(rise / 0.3), alongX = Math.abs(ux) > 0.5;
        for (let i = 0; i < n; i++) {
          const d = r / n, h = (i + 1) * rise / n, c = i * d + d / 2;
          const m = add(new THREE.Mesh(new THREE.BoxGeometry(alongX ? d : w, h, alongX ? w : d), i % 2 ? mats.top : mats.block));
          m.position.set(x + ux * c, y0 + h / 2, z + uz * c);
        }
      }
      if (y0 === 0) registerRamp(ID, { x0: x, z0: z, ux, uz, run: r, rise, halfW: w / 2 });
    };
    const lamp = (u, v, y, wide = 0.7) => { const m = new THREE.Mesh(new THREE.BoxGeometry(wide, 0.22, wide), mats.lamp); m.position.set(X(v), y, Z(u)); G.add(m); };
    // the outer wall, along an outline; the fence nobody sees goes on above it, so a high jump stays inside
    const rim = (pts, h) => pts.forEach((a, i) => {
      for (const [x0, z0, x1, z1] of rects(seg(a, pts[(i + 1) % pts.length], 3, 0, h))) solid(x0, h, z0, x1, 14, z1);
    });
    const finish = (spawnU, spawnV) => {
      MAP_SPAWNS[ID] = {
        ally: { x0: X(-spawnV), x1: X(spawnV), z0: Z(-spawnU[1]), z1: Z(-spawnU[0]) },
        enemy: { x0: X(-spawnV), x1: X(spawnV), z0: Z(spawnU[0]), z1: Z(spawnU[1]) },
      };
      for (const [team, color] of [['ally', 0x2f86ff], ['enemy', 0xee3340]]) {
        const r = MAP_SPAWNS[ID][team], pad = new THREE.Mesh(new THREE.BoxGeometry(4, 0.03, 4), new THREE.MeshBasicMaterial({ color }));
        pad.position.set((r.x0 + r.x1) / 2, 0.02, (r.z0 + r.z1) / 2); G.add(pad);
      }
    };
    return { G, mats, prism, box, seg, ramp, lamp, rim, finish };
  }

  // ═══ HIGHLAND RIDGE · 192 x 96 · three heights: ground channels, the +3 ridge and walks, the +6 summit ═══
  addMap('highland_ridge', { sky: 0xbfd4ea, grid: 'map', cell: 1.0, desc: 'Highland Ridge: 10v10 on three heights — the central ridge, the high walk and the low channels.' }, () => {
    const K = kit('highland_ridge', 98, 50);
    K.rim([[-96, -32], [-82, -48], [-30, -48], [-18, -48], [18, -48], [30, -48], [82, -48], [96, -32], [96, 32], [82, 48], [30, 48], [-30, 48], [-82, 48], [-96, 32]], 5);
    const both = f => { f(1); f(-1); };                      // s = 1 builds the blue half, -1 the red (a mirror)
    const P = (s, pts) => pts.map(([u, v]) => [u * s, v]);
    const U = (s, a, b) => (s > 0 ? [a, b] : [-b, -a]);      // a span in u, mirrored
    const dir = (s, d) => (s > 0 ? d : d === 'u+' ? 'u-' : d === 'u-' ? 'u+' : d);
    const B = (s, u0, u1, v0, v1, y0, y1, m) => { const [a, b] = U(s, u0, u1); K.box(a, b, v0, v1, y0, y1, m); };

    // the middle: the +3 base, the +6 summit on it
    K.prism([[-34, -10], [-24, -20], [24, -20], [34, -10], [34, 12], [24, 22], [8, 22], [5, 17], [-5, 17], [-8, 22], [-24, 22], [-34, 12]], 0, L1);
    K.prism([[-18, -8], [-12, -15], [12, -15], [18, -8], [18, 3], [13, 8], [-13, 8], [-18, 3]], L1, L2);
    K.ramp(0, 17, 'v-', 9, L2 - L1, 10, L1, true);           // the big front stair up to the summit
    B(1, -5, 5, -8, -1, L2, L2 + 1.8);                       // the summit block
    both(s => {
      K.ramp(25 * s, -2.5, dir(s, 'u+'), 7, L2 - L1, 9, L1);  // side slopes to the summit
      B(s, -15, -11, -13, -9, L2, L2 + 3.2);                 // the two summit pillars
      B(s, -27, -23, 8, 12, L1, L1 + 2.2);                   // cover on the base
      K.ramp(42 * s, -11, dir(s, 'u+'), 8, L1, 9);           // ground -> base, both front corners of each side
      K.ramp(42 * s, 12, dir(s, 'u+'), 8, L1, 9);

      // the main route: stairs by the spawn, then the long bridge into the ridge
      K.ramp(-72 * s, 0, dir(s, 'u+'), 8, L1, 10, 0, true);
      B(s, -64, -34, -5, 5, L1 - 0.45, L1, K.mats.side);     // the bridge deck: walk under it
      for (const v of [-4.6, 4.6]) B(s, -64, -34, v - 0.4, v + 0.4, L1, L1 + 0.9);
      for (const v of [-4, 4]) B(s, -51, -48, v - 1.2, v + 1.2, 0, L1 - 0.45);

      // the upper route: a +3 walk along the far edge, bridged in the middle, up to the far summit
      K.prism(P(s, [[-80, -40], [-74, -45], [-56, -45], [-56, -32], [-62, -30], [-74, -30], [-80, -34]]), 0, L1);
      B(s, -56, -36, -43, -34, L1 - 0.45, L1, K.mats.side);
      K.prism(P(s, [[-36, -45], [-16, -45], [-16, -33], [-22, -30], [-30, -30], [-36, -34]]), 0, L1);
      K.ramp(-68 * s, -20, 'v-', 10, L1, 8, 0, true);        // stairs up to it
      K.ramp(-26 * s, -20, 'v-', 10, L1, 7, 0, true);
      K.ramp(-24 * s, -39, dir(s, 'u+'), 10, L2 - L1, 8, L1, true);

      // the lower route: ground channels between low walls
      K.seg([-70 * s, 20], [-60 * s, 29], 2.6, 0, 2.6);
      K.seg([-60 * s, 29], [-46 * s, 29], 2.6, 0, 2.6);
      K.seg([-40 * s, 24], [-30 * s, 31], 2.6, 0, 2.6);
      K.seg([-30 * s, 31], [-16 * s, 31], 2.6, 0, 2.6);
      K.seg([-74 * s, 40], [-62 * s, 40], 2.6, 0, 2.6);
      B(s, -50, -44, 38, 44, 0, 2.2);
      B(s, -66, -61, 31, 35, 0, 1.4);
      K.ramp(-22 * s, 41, dir(s, 'u+'), 11, L1, 8, 0, true); // up to the near platform

      // between the walk and the bridge
      B(s, -62, -57, -22, -17, 0, 6);                        // the tall block
      B(s, -46, -41, -26, -22, 0, 1.8);
      B(s, -50, -45, 14, 19, 0, 2.4);

      // the spawn yard's walls
      K.seg([-92 * s, -16], [-78 * s, -16], 2.4, 0, 3);
      K.seg([-78 * s, -16], [-74 * s, -11], 2.4, 0, 3);
      K.seg([-92 * s, 16], [-78 * s, 16], 2.4, 0, 3);
      K.seg([-78 * s, 16], [-74 * s, 11], 2.4, 0, 3);
    });
    K.prism([[-11, -47], [11, -47], [11, -34], [-11, -34]], 0, L2);                       // the far summit
    K.box(-4, 4, -46, -42, L2, L2 + 2);
    K.prism([[-11, 36], [-6, 33], [6, 33], [11, 36], [11, 47], [-11, 47]], 0, L1);        // the near platform
    K.box(-3.5, 3.5, 37, 43, L1, L1 + 2.2);
    for (const u of [-72, -50, -28, 28, 50, 72]) { K.lamp(u, -47, 2.4); K.lamp(u, 47, 2.4); }
    K.finish([-92, -78], 12);
  });

  // ═══ SCRAPYARD · 208 x 112 · no lanes: a web of broken walkways over a yard full of junk, a tower in the middle ═══
  addMap('scrapyard', { sky: 0xbfd4ea, grid: 'map', cell: 0.9, desc: 'Scrapyard: 10v10 chaos — a web of broken walkways over a yard of junk, and a tower in the middle. No safe spot.' }, () => {
    const K = kit('scrapyard', 106, 58);
    K.rim([[-104, -40], [-88, -56], [-30, -56], [30, -56], [88, -56], [104, -40], [104, 40], [88, 56], [30, 56], [-30, 56], [-88, 56], [-104, 40]], 7);
    let seed = 4721; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const nodes = {
      a: [-76, -34], b: [-76, 2], c: [-76, 36],
      d: [-52, -18], e: [-52, 18], f: [-52, 46], k: [-52, -46],
      g: [-27, -38], h: [-27, -2], i: [-27, 32],
      m: [0, -30], n: [0, 30],
    };
    const links = [['a', 'k'], ['a', 'd'], ['b', 'd'], ['b', 'e'], ['c', 'e'], ['c', 'f'], ['k', 'g'], ['d', 'g'], ['d', 'h'], ['e', 'h'], ['e', 'i'], ['f', 'i'], ['g', 'm'], ['h', 'm'], ['h', 'n'], ['i', 'n']];
    // the yard is the same turned half round, so neither side has the better junk
    const turn = ([u, v]) => [-u, -v];
    const walks = [], keep = [];                       // keep: lines the clutter stays clear of
    for (const [p, q] of links) { walks.push([nodes[p], nodes[q]]); walks.push([turn(nodes[p]), turn(nodes[q])]); }
    const pads = []; for (const key in nodes) { pads.push(nodes[key]); if (key !== 'm' && key !== 'n') pads.push(turn(nodes[key])); }
    walks.forEach(([a, b], idx) => {
      K.seg(a, b, 6, L1 - 0.4, L1 - (idx % 7) * 0.002);
      keep.push([a, b, 6]);
      const du = b[0] - a[0], dv = b[1] - a[1], len = Math.hypot(du, dv), at = t => [a[0] + du * t, a[1] + dv * t];
      if (Math.floor(idx / 2) % 3 !== 2) {             // two in three stand on a wall with a doorway through the middle
        const door = Math.min(0.46, 8 / len);
        K.seg(at(0.08), at(0.5 - door / 2), 3.4, 0, L1 - 0.4);
        K.seg(at(0.5 + door / 2), at(0.92), 3.4, 0, L1 - 0.4);
        const [lu, lv] = at(0.5); K.lamp(lu, lv, L1 - 0.52);
      }
    });
    for (const [u, v] of pads) {
      K.box(u - 5, u + 5, v - 5, v + 5, L1 - 0.4, L1 + 0.02, K.mats.side);      // (a hair above the walkways that meet on it: no flicker)
      K.box(u - 1.4, u + 1.4, v - 1.4, v + 1.4, 0, L1 - 0.4);
    }
    // ramps and stairs up to the pads. Each comes in from a side where no walkway runs over it (it would be a low roof over the climb) or past it.
    const toward = { 'u+': [1, 0], 'u-': [-1, 0], 'v+': [0, 1], 'v-': [0, -1] }, opposite = { 'u+': 'u-', 'u-': 'u+', 'v+': 'v-', 'v-': 'v+' };
    const near = (u, v, [a, b, w]) => { const du = b[0] - a[0], dv = b[1] - a[1], t = Math.max(0, Math.min(1, ((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv || 1))); return Math.hypot(u - a[0] - du * t, v - a[1] - dv * t) - w / 2; };
    const towerWays = [[nodes.h, [-17, -2], 6], [turn(nodes.h), [17, 2], 6], [nodes.m, [0, -12], 6], [nodes.n, [0, 12], 6]], taken_ = [];
    const decks = walks.map(([a, b]) => [a, b, 6]).concat(towerWays, [[[-12, 0], [12, 0], 28]]);
    const clearWay = ([pu, pv], way) => {                  // the strip from the foot (and a step before it) to the pad's edge
      const [du, dv] = toward[way];
      for (let back = 5.5; back <= 18; back += 1) for (const side of [-3, 0, 3]) {
        const u = pu - du * back + dv * side, v = pv - dv * back + du * side;
        if (Math.abs(u) > 99 || Math.abs(v) > 52 || Math.abs(u) + Math.abs(v) > 140) return false;
        if (back > 8 && decks.some(d => near(u, v, d) < 0.6)) return false;
        if (taken_.some(t => Math.hypot(t[0] - u, t[1] - v) < 3.4)) return false;
      }
      return true;
    };
    let n = 0;
    for (const key of ['a', 'b', 'c', 'd', 'e', 'f', 'k', 'g', 'h', 'i', 'm']) {
      const order = key === 'b' ? ['u+', 'v+', 'v-', 'u-'] : n % 2 ? ['v-', 'u-', 'v+', 'u+'] : ['u+', 'v+', 'u-', 'v-'];
      const way = order.find(w => clearWay(nodes[key], w) && clearWay(turn(nodes[key]), opposite[w]));
      if (!way) continue;
      const stairs = n++ % 2 === 0;
      for (const [pad, d] of [[nodes[key], way], [turn(nodes[key]), opposite[way]]]) {
        const [du, dv] = toward[d], foot = [pad[0] - du * 15, pad[1] - dv * 15];
        K.ramp(foot[0], foot[1], d, 10, L1, 6, 0, stairs);
        keep.push([foot, pad, 7]);
        for (let back = 5; back <= 17; back += 2) taken_.push([pad[0] - du * back, pad[1] - dv * back]);
      }
    }
    // the tower: a deck at +3 joined to the web, a smaller one at +6, four posts to a frame at +12
    K.box(-18, 18, -13, 13, L1 - 0.4, L1 + 0.03, K.mats.side);
    for (const [a, b] of [[nodes.h, [-17, -2]], [turn(nodes.h), [17, 2]], [nodes.m, [0, -12]], [nodes.n, [0, 12]]]) { K.seg(a, b, 6, L1 - 0.4, L1); keep.push([a, b, 6]); }
    for (const u of [-8, 8]) for (const v of [-9, 9]) { K.box(u - 1.6, u + 1.6, v - 1.6, v + 1.6, 0, L1 - 0.4); K.box(u - 1.4, u + 1.4, v - 1.4, v + 1.4, L1, 12); }
    K.box(-6, 6, -7.4, 7.4, L2 - 0.4, L2, K.mats.side);
    K.ramp(-17, -3, 'u+', 11, L2 - L1, 6, L1, true);
    K.ramp(17, 3, 'u-', 11, L2 - L1, 6, L1, true);
    for (const v of [-9, 9]) K.box(-9.4, 9.4, v - 1, v + 1, 11.4, 12);
    for (const u of [-8, 8]) K.box(u - 1, u + 1, -8, 8, 11.4, 12);
    K.box(-2.5, 2.5, -2.5, 2.5, 0, L1 - 0.4);
    for (const [u, v] of [[-8, 0], [8, 0], [0, -9], [0, 9]]) K.lamp(u, v, L1 - 0.52);
    keep.push([[-24, 0], [24, 0], 16]);
    // the spawn yards stay open
    keep.push([[-101, 0], [-87, 0], 28], [[87, 0], [101, 0], 28]);

    // junk: clusters wherever nothing else is, made for one half and turned for the other
    const off = (u, v, [a, b, w], pad) => {
      const du = b[0] - a[0], dv = b[1] - a[1], t = Math.max(0, Math.min(1, ((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv || 1)));
      return Math.hypot(u - a[0] - du * t, v - a[1] - dv * t) - w / 2 - pad;
    };
    const taken = [];
    for (let tries = 0; tries < 2600 && taken.length < 62; tries++) {
      const u = -96 + rnd() * 95, v = -50 + rnd() * 100, size = 2.6 + rnd() * 3.6, half = size / 2;
      if (Math.abs(u) + Math.abs(v) > 140) continue;
      if (keep.some(k => off(u, v, k, half * 0.7) < 1.2)) continue;
      if (taken.some(t => Math.hypot(t[0] - u, t[1] - v) < t[2] + half + 3.2)) continue;        // room to walk between any two
      taken.push([u, v, half]);
      const tall = rnd() < 0.1, h = tall ? 4.5 + rnd() * 2.5 : 1.1 + rnd() * 1.7, su = 0.3 + rnd() * 0.5, sv = rnd() < 0.5 ? -1 : 1;
      for (const flip of [1, -1]) {
        const cu = u * flip, cv = v * flip;
        K.box(cu - half, cu + half, cv - half * 0.75, cv + half * 0.75, 0, h);
        if (!tall) K.box(cu - half * su * flip - half * 0.4, cu - half * su * flip + half * 0.4, cv - half * 0.4, cv + half * 0.4, h, h + 0.6 + su);
        K.box(cu + (half + 0.2) * sv * flip - 0.7, cu + (half + 0.2) * sv * flip + 0.7, cv - 0.9, cv + 0.9, 0, 0.8 + su);
      }
    }
    for (const u of [-90, -64, -40, -14, 14, 40, 64, 90]) { K.lamp(u, -54, 2.6); K.lamp(u, 54, 2.6); }
    K.finish([-101, -93], 12);
  });
})();
