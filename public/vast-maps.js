// 🌄 VASTLANDS: a huge open country, built for a long run. The two spawn pads are about 435 m apart, which is close to a minute of running flat out (7.3 m/s), with a
// road down the middle, a hill in the heart of it, villages, farms, woods and lookouts to fight over on the way. Large: 5v5 and 10v10. It stands on the same kit as
// the blockouts (public/core-maps.js) and is point-symmetric like them (turn it half a circle and it is the same), so neither end has the better country.
// What can be touched is a collider; what is only looked at (road, dashes, tree tops, hay) is not.
(() => {
  'use strict';
  if (!window.PVP_CORE_KIT) return;
  const { map } = window.PVP_CORE_KIT;
  const ID = 'vastlands', HX = 200, HZ = 220;

  // ── surfaces, drawn once, 4 m to a tile ──
  const seeded = n => { let s = n; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function surface(base, specks, seed, seam = 0, seamInk = 'rgba(0,0,0,.2)') {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = seeded(seed);
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (const [n, ink, big] of specks) for (let i = 0; i < n; i++) { g.fillStyle = ink[Math.floor(r() * ink.length)]; g.fillRect(r() * 256, r() * 256, 1 + r() * big, 1 + r() * big * 0.7); }
    if (seam) { g.strokeStyle = seamInk; g.lineWidth = 3; for (let k = 0; k <= 256; k += seam) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const lit = tex => new THREE.MeshLambertMaterial({ map: tex });
  const flat = color => new THREE.MeshLambertMaterial({ color });
  let M = null;
  const mats = () => M || (M = {
    grass: lit(surface('#6f8f4a', [[2600, ['rgba(40,70,20,.22)', 'rgba(150,185,90,.2)', 'rgba(95,120,55,.2)'], 3], [160, ['rgba(120,100,60,.25)'], 5]], 7)),
    stone: lit(surface('#a39c8c', [[1400, ['rgba(40,36,30,.12)', 'rgba(255,255,255,.1)'], 4]], 13, 128, 'rgba(60,54,44,.25)')),
    wood: lit(surface('#9a7248', [[900, ['rgba(50,30,10,.2)', 'rgba(210,170,110,.15)'], 6]], 29, 64, 'rgba(50,30,10,.3)')),
    rock: lit(surface('#85817a', [[1800, ['rgba(30,30,30,.18)', 'rgba(255,255,255,.1)'], 5]], 31)),
    hill: lit(surface('#8fa65a', [[2400, ['rgba(60,80,25,.2)', 'rgba(190,200,110,.22)', 'rgba(120,140,60,.2)'], 3], [200, ['rgba(150,125,70,.28)'], 5]], 17)),
    leaf: flat(0x3f6f35), leaf2: flat(0x56853c), bark: flat(0x5a4330), hay: flat(0xd1b45a), road: flat(0x5b5e64), line: flat(0xe8e4d0),
  });
  const retile = m => {                                                                                   // a box's pattern laid in world metres, whatever its size
    const gp = m.geometry && m.geometry.type === 'BoxGeometry' && m.geometry.parameters; if (!gp) return;
    const geo = m.geometry.clone(), uv = geo.attributes.uv, d = [[gp.depth, gp.height], [gp.depth, gp.height], [gp.width, gp.depth], [gp.width, gp.depth], [gp.width, gp.height], [gp.width, gp.height]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * d[f][0] / 4, uv.getY(i) * d[f][1] / 4); }
    m.geometry = geo;
  };
  const group = () => MAP_GROUPS[ID];
  const decor = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.userData.themeDecor = true; m.userData.mapStatic = true; m.castShadow = true; group().add(m); return m; };
  const coneGeo = new THREE.ConeGeometry(2.6, 5.6, 7), coneGeo2 = new THREE.ConeGeometry(1.9, 4.4, 7), ballGeo = new THREE.IcosahedronGeometry(3, 0);

  map(ID, {
    name: 'Vastlands', big: true, spawn: 12, screenZ: 198, screenW: 34, outline: [[-HX, HZ], [HX, HZ], [HX, -HZ], [-HX, -HZ]], wall: 9, sky: 0x86b6ea, zen: 0x4a82cc, music: 'forge',
    fog: [220, 760], fx: [], snd: { wind: 0.1 },
    desc: 'Vastlands: a huge open country, nearly a minute of running from one end to the other. A road, a hill in the middle, villages, farms, woods and lookouts. Large: 5v5 and 10v10.',
    light: () => { mapAmbient.intensity = 0.7; mapSkyFill.intensity = 0.75; mapSkyFill.color.setHex(0xdcecff); mapSkyFill.groundColor.setHex(0x78885a); sun.intensity = 1.35; sun.color.setHex(0xfff0d4); },
    skin: g => {                                                                                          // the ground its own grass, everything solid in stone, wood or rock
      const m = mats();
      for (const o of g.children) {
        if (!o.isMesh || !o.visible || o.userData.themeDecor) continue;
        if (o.userData.floor) { o.material = m.grass; continue; }
        retile(o); o.material = o.userData.mat || m.stone;
      }
    },
    draw: K => {
      const r = seeded(4242), m = mats(), taken = [];
      const free = (x, z, rad) => !taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + rad);
      const claim = (x, z, rad) => { taken.push([x, z, rad]); taken.push([-x, -z, rad]); };
      const inPad = (x, z) => Math.abs(z) > HZ - 36 && Math.abs(x) < 30;                                  // the pads and their screens stay clear
      // the road from end to end (looks only), with a dashed line
      K.paint(0, 0.025, 0, 8, 0.05, 2 * HZ - 2, 0x5b5e64);
      for (let z = -HZ + 12; z < HZ - 8; z += 14) K.paint(0, 0.06, z, 0.3, 0.04, 6, 0xe8e4d0);
      // the great hill in the heart of it: three terraces of stone with a ramp up each side
      K.one(0, 0, 46, 46, 1.4); K.one(0, 0, 32, 32, 2.8); K.one(0, 0, 18, 18, 4.5);
      K.steps(-3, 31, 'S', 0, 1.4, 8, 6); K.steps(31, -3, 'W', 0, 1.4, 8, 6);                              // a stair up each terrace, on two sides (and the twins on the others)
      K.steps(-3, 23, 'S', 1.4, 2.8, 7, 5); K.steps(23, -3, 'W', 1.4, 2.8, 7, 5);
      K.steps(-3, 16, 'S', 2.8, 4.5, 7, 4); K.steps(16, -3, 'W', 2.8, 4.5, 7, 4);
      K.look(0, 0, 8, 8, 7.2, 4.5);
      K.poi('The hill', 0, 0, 4.5); claim(0, 0, 36);
      // the ground: low rolling hills with no pattern. Half-spheres are dropped everywhere, then a sheet is pulled over them (blurred smooth), flattened where there are
      // buildings and the road, and kept gentle enough to walk. What you see is smooth; what bullets, bots and grenades touch is 0.3 m stairs under it (Vastlands' only
      // trick: MAP_TERRAIN in game.js gives the player the smooth surface on top). Point-symmetric like everything else.
      const CELL = 3, NX = Math.round(2 * HX / CELL) + 1, NZ = Math.round(2 * HZ / CELL) + 1;
      const sites = {}, grid = new Float32Array(NX * NZ), at = (i, j) => grid[Math.max(0, Math.min(NZ - 1, j)) * NX + Math.max(0, Math.min(NX - 1, i))];
      {
        for (let b = 0; b < 300; b++) {                                                                    // the half-spheres
          const cx = (r() * 2 - 1) * HX, cz = (r() * 2 - 1) * HZ, rad = 18 + r() * 44, hgt = rad * (0.16 + r() * 0.3);
          for (let j = Math.max(0, Math.floor((cz - rad + HZ) / CELL)); j <= Math.min(NZ - 1, Math.ceil((cz + rad + HZ) / CELL)); j++) for (let i = Math.max(0, Math.floor((cx - rad + HX) / CELL)); i <= Math.min(NX - 1, Math.ceil((cx + rad + HX) / CELL)); i++) {
            const d = Math.hypot(i * CELL - HX - cx, j * CELL - HZ - cz); if (d >= rad) continue;
            const h = Math.sqrt(1 - (d / rad) * (d / rad)) * hgt; if (h > grid[j * NX + i]) grid[j * NX + i] = h;
          }
        }
        let tmp = new Float32Array(NX * NZ);
        for (let pass = 0; pass < 5; pass++) {                                                               // the sheet: blur it until the balls are gone
          for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let t = 0; for (let k = -2; k <= 2; k++) t += at(i + k, j); tmp[j * NX + i] = t / 5; }
          for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let t = 0; for (let k = -2; k <= 2; k++) t += tmp[Math.max(0, Math.min(NZ - 1, j + k)) * NX + i]; grid[j * NX + i] = t / 5; }
        }
        const flats = [[0, 0, 48, 66]];                                                                      // (the great stepped hill in the middle is built on level ground; everything else settles into the land)
        const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
        const mask = (x, z) => { let m = ss(10, 30, Math.abs(x)) * (1 - ss(HZ - 76, HZ - 50, Math.abs(z)));   // flat along the road and at the ends
          for (const [fx, fz, a, b] of flats) { const d = Math.min(Math.hypot(x - fx, z - fz), Math.hypot(x + fx, z + fz)); m *= ss(a, b, d); } return m; };
        for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, x = i * CELL - HX, z = j * CELL - HZ; grid[k] *= mask(x, z); }
        for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * NX + i, b = (NZ - 1 - j) * NX + (NX - 1 - i); tmp[a] = (grid[a] + grid[b]) / 2; }   // point-symmetric
        grid.set(tmp);
        { const sorted = Float32Array.from(grid).sort(), sea = sorted[Math.floor(sorted.length * 0.48)];       // the valleys: everything below the 48th percentile goes down to the level floor, so there is room to build
          for (let k = 0; k < grid.length; k++) grid[k] = Math.max(0, grid[k] - sea); }
        let top = 0; for (let k = 0; k < grid.length; k++) top = Math.max(top, grid[k]);
        for (let k = 0; k < grid.length; k++) grid[k] *= 6.5 / Math.max(top, 1e-6);                            // the tallest swell is about 6.5 m
        const lim = 0.1 * CELL;                                                                              // and nowhere steeper than 1 in 10: the steep parts are shaved down, so the hills stay and the cliffs go
        for (let pass = 0; pass < 80; pass++) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, lo = Math.min(at(i - 1, j), at(i + 1, j), at(i, j - 1), at(i, j + 1)) + lim; if (grid[k] > lo) grid[k] = lo; }
        for (let pass = 0; pass < 2; pass++) { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { tmp[j * NX + i] = (at(i - 1, j) + 2 * at(i, j) + at(i + 1, j)) / 4; } for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) grid[j * NX + i] = (tmp[Math.max(0, j - 1) * NX + i] + 2 * tmp[j * NX + i] + tmp[Math.min(NZ - 1, j + 1) * NX + i]) / 4; }
        for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const q = j * NX + i, w = (NZ - 1 - j) * NX + (NX - 1 - i); tmp[q] = (grid[q] + grid[w]) / 2; } grid.set(tmp);   // (the shaving ran one way: even it out again)
        let steep = 0; for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const k = j * NX + i; steep = Math.max(steep, Math.abs(grid[k + 1] - grid[k]) / CELL, Math.abs(grid[k + NX] - grid[k]) / CELL); }
        if (steep > 0.11) for (let k = 0; k < grid.length; k++) grid[k] *= 0.11 / steep;
        // then the buildings: each village, farm, lookout and ridge looks for the flattest low ground the hills left (the half-spheres leave valleys), and only its own
        // patch is levelled and blended back into the land
        const ss2 = (lo, hi, v) => { const t = Math.max(0, Math.min(1, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
        const flatMax = R => { const rc = Math.ceil(R / CELL), o = new Float32Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let mx = 0; for (let dj = -rc; dj <= rc; dj++) for (let di = -rc; di <= rc; di++) if (di * di + dj * dj <= rc * rc) mx = Math.max(mx, at(i + di, j + dj)); o[j * NX + i] = mx; } return o; };
        const chosen = [], SPACE = 78;
        const settle = (x, z, R) => { for (const sgn of [1, -1]) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const d = Math.hypot(i * CELL - HX - sgn * x, j * CELL - HZ - sgn * z); if (d < R + 18) grid[j * NX + i] *= ss2(R, R + 18, d); } };
        const pick = (R, fallback) => {
          for (const tol of [0.4, 0.8, 1.6]) {
            const fm = flatMax(R), cand = [];
            for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = i * CELL - HX, z = j * CELL - HZ;
              if (fm[j * NX + i] > tol || Math.abs(x) < R + 8 || Math.abs(x) > HX - R - 6 || Math.abs(z) > HZ - 42 - R || Math.hypot(x, z) < R + 74) continue;
              if (chosen.some(c => Math.hypot(c[0] - x, c[1] - z) < SPACE || Math.hypot(c[0] + x, c[1] + z) < SPACE) || Math.hypot(2 * x, 2 * z) < SPACE) continue; cand.push([x, z]); }
            if (cand.length) { const c = cand[Math.floor(r() * cand.length)]; chosen.push(c); settle(c[0], c[1], R); return c; }
          }
          chosen.push(fallback); settle(fallback[0], fallback[1], R); return fallback;
        };
        sites.village = [pick(30, [-95, 85]), pick(30, [105, 150]), pick(30, [-120, -25])];
        sites.farm = [pick(34, [76, 40]), pick(34, [-59, 175])];
        sites.lookout = [pick(16, [35, 110]), pick(16, [-45, 20])];
        sites.ridge = [pick(34, [-125, 57]), pick(34, [-50, 122]), pick(34, [37, -72])];
        for (let pass = 0; pass < 40; pass++) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, lo = Math.min(at(i - 1, j), at(i + 1, j), at(i, j - 1), at(i, j + 1)) + lim; if (grid[k] > lo) grid[k] = lo; }
        for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const q = j * NX + i, w = (NZ - 1 - j) * NX + (NX - 1 - i); tmp[q] = (grid[q] + grid[w]) / 2; } grid.set(tmp);
      }
      const ground = (x, z) => {                                                                            // the smooth surface (bilinear)
        const fx = (x + HX) / CELL, fz = (z + HZ) / CELL; if (fx < 0 || fz < 0 || fx > NX - 1 || fz > NZ - 1) return 0;
        const i = Math.min(NX - 2, Math.floor(fx)), j = Math.min(NZ - 2, Math.floor(fz)), u = fx - i, v = fz - j;
        return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
      };
      MAP_TERRAIN[ID] = ground;
      MAP_TERRAIN[ID].sites = sites;
      {                                                                                                     // what you see: one mesh, triangles only where there is a hill
        const pos = [], col = [], uv = [], idx = [], used = new Int32Array(NX * NZ).fill(-1);
        const vert = (i, j) => { const k = j * NX + i; if (used[k] >= 0) return used[k]; const x = i * CELL - HX, z = j * CELL - HZ, y = grid[k] + 0.012;
          const gx = (at(i + 1, j) - at(i - 1, j)) / (2 * CELL), gz = (at(i, j + 1) - at(i, j - 1)) / (2 * CELL), slope = Math.hypot(gx, gz);
          const t = Math.min(1, y / 5), rock = Math.max(0, Math.min(1, (slope - 0.05) / 0.05)), shade = 0.82 + t * 0.3 + ((i * 7 + j * 13) % 5) * 0.012;
          col.push(Math.min(1.2, shade + rock * 0.12), Math.min(1.2, shade - rock * 0.05), Math.min(1.2, shade - rock * 0.22)); pos.push(x, y, z); uv.push(x / 4, z / 4); return (used[k] = pos.length / 3 - 1); };
        for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
          if (Math.max(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)) < 0.03) continue;
          const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1); idx.push(a, c, b, b, c, d);
        }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
        const hillMat = new THREE.MeshLambertMaterial({ map: m.hill.map, vertexColors: true });
        const mesh = new THREE.Mesh(geo, hillMat); mesh.userData.themeDecor = true; mesh.receiveShadow = true; group().add(mesh);
      }
      {                                                                                                     // what bullets, bots and grenades touch: 0.3 m stairs, 6 m wide, never above the surface
        const unit = new THREE.BoxGeometry(1, 1, 1), list = MAP_COLLIDERS[ID], STEP = 0.3; let boxes = 0;
        for (let j = 0; j < NZ - 2; j += 2) { let run = null;
          for (let i = 0; i <= NX - 2; i += 2) {
            let top = 0; if (i < NX - 2) top = Math.floor(Math.min(at(i, j), at(i + 2, j), at(i, j + 2), at(i + 2, j + 2)) / STEP) * STEP;
            if (run && run.top === top && i < NX - 2) continue;
            if (run && run.top > 0.2) { const w = (i - run.i) * CELL, mm = new THREE.Mesh(unit); mm.scale.set(w, run.top, 2 * CELL); mm.position.set(run.i * CELL - HX + w / 2, run.top / 2, j * CELL - HZ + CELL); pushMeshColliders(list, mm); boxes++; }
            run = { i, top };
          } }
        MAP_TERRAIN[ID].boxes = boxes;
      }
      // villages: a ring of walk-through houses round a square, with cover in the lanes. Three, and their twins across the map
      const village = (cx, cz, name) => {
        const houses = [[-16, -12, 9, 8], [0, -17, 10, 7], [17, -11, 8, 9], [-18, 8, 8, 10], [18, 10, 10, 8], [-2, 17, 9, 8]];
        houses.forEach(([dx, dz, w, d], i) => {
          const doors = ['NSEW', 'EW', 'NS', 'SW', 'NE', 'NSE'][i % 6];
          K.room(cx + dx, cz + dz, w, d, { h: i % 3 === 1 ? 7 : 4.5, doors });
          if (i % 3 === 1) K.look(cx + dx, cz + dz, w + 1, d + 1, 8.4, 7.4);                                  // a taller house (its roof is a look, not a floor)
        });
        for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 5 + r() * 12; K.b(cx + Math.cos(a) * d, cz + Math.sin(a) * d, 1.6 + r() * 1.6, 1.4 + r() * 1.6, 1.2 + r() * 1.4); }
        K.b(cx, cz, 3.2, 3.2, 1.0); K.look(cx, cz, 1, 1, 3.4, 1.0);                                           // the well
        claim(cx, cz, 30); K.poi(name, cx, cz);
      };
      village(...sites.village[0], 'The village'); village(...sites.village[1], 'The river village'); village(...sites.village[2], 'The west village');
      // farms: a field of hay bales and a barn you can walk through, two of them
      const farm = (cx, cz, name) => {
        K.room(cx, cz, 18, 11, { h: 6, doors: 'NS' }); K.look(cx, cz, 19, 12, 7.6, 6);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = cx + 16 + j * 5, z = cz - 8 + i * 5; K.b(x, z, 2.6, 1.8, 1.5); K.look(x, z, 2.6, 1.8, 2.1, 1.5); }
        for (let i = 0; i < 5; i++) K.b(cx - 14 + i * 3, cz + 9, 0.4, 0.4, 1.2);                              // fence posts
        claim(cx, cz, 26); K.poi(name, cx, cz);
      };
      farm(sites.farm[0][0] - 6, sites.farm[0][1], 'The farm'); farm(sites.farm[1][0] - 6, sites.farm[1][1], 'The far farm');
      // lookouts: a platform on legs with a stair up, to see down the road from
      const lookout = (x, z, name) => { K.deck(x, z, 7, 7, 6); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.b(x + sx * 3, z + sz * 3, 0.7, 0.7, 5.6); K.steps(x + 5, z - 3, 'N', 0, 6, 12, 2.6); K.b(x, z - 3.3, 7, 0.5, 7.2, 6); claim(x, z, 14); K.poi(name, x, z, 6); };
      lookout(...sites.lookout[0], 'The lookout'); lookout(...sites.lookout[1], 'The far lookout');
      // the stone ridge: a long broken wall to fight along, in three runs with gaps
      for (const [x0, z0, x1, z1] of [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]].map(([, , ,], i) => { const [cx, cz] = sites.ridge[i], [hx, hz] = [[25, 12.5], [20, 2.5], [17.5, -12.5]][i]; return [cx - hx, cz - hz, cx + hx, cz + hz]; })) {
        const n = 6; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 0.7) / n, ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0, bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
          const len = Math.hypot(bx - ax, bz - az); K.b((ax + bx) / 2, (az + bz) / 2, len, 1.6, 2.4 + (i % 3) * 0.2, 0, -Math.atan2(bz - az, bx - ax)); }
        claim((x0 + x1) / 2, (z0 + z1) / 2, 40);
      }
      // woods: trunks you can hide behind, with a crown above that is only a look. Clumps of them over the whole country
      const wood = (cx, cz, rad, count) => {
        for (let i = 0; i < count; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
          if (inPad(x, z) || Math.abs(x) > HX - 6 || Math.abs(z) > HZ - 8 || !free(x, z, 3) || Math.abs(x) < 6) continue;
          const gy = ground(x, z), h = 6 + r() * 4; K.b(x, z, 1.1, 1.1, gy + h);
          for (const [px, pz, s] of [[x, z, 1], [-x, -z, -1]]) { const k = 0.8 + r() * 0.6;
            const c1 = decor(coneGeo, r() < 0.5 ? m.leaf : m.leaf2, px, gy + h + 1.2, pz); c1.scale.setScalar(k); const c2 = decor(coneGeo2, m.leaf2, px, gy + h + 4.2 * k, pz); c2.scale.setScalar(k); }
          taken.push([x, z, 2.4], [-x, -z, 2.4]); }
      };
      for (const [x, z, rad] of [[-150, 150, 20], [45, 190, 16], [150, 70, 22], [-35, 115, 16], [110, -45, 20], [-155, -85, 18], [30, -125, 18], [160, 190, 16]]) wood(x, z, rad, 24);
      // boulders and low cover scattered over the open ground, so no run across it is free
      for (let i = 0, placed = 0; i < 900 && placed < 110; i++) {
        const x = (r() - 0.5) * 2 * (HX - 12), z = (r() * 2 - 1) * (HZ - 10);
        if (inPad(x, z) || Math.abs(x) < 7 || !free(x, z, 9)) continue;
        const kind = r(), w = 2 + r() * 3.4, d = 2 + r() * 3.2, h = kind < 0.6 ? 1.2 + r() * 0.5 : 2.2 + r() * 1.2;
        const gy = ground(x, z); K.b(x, z, w, d, gy + h, 0, r() * 3.14); if (kind > 0.8) K.look(x + 0.2, z, w * 0.6, d * 0.6, gy + h + 1.1, gy + h, 0, 0.1);
        taken.push([x, z, 5], [-x, -z, 5]); placed++;
      }
      // the camps beside the pads, so the first stretch has something to run between
      for (const [x, z] of [[-26, 170], [28, 168], [-12, 150], [14, 148]]) K.b(x, z, 3 + r() * 2, 2.2, 1.4 + r() * 0.8);
      K.poi('Home camp', 0, 190); K.poi('The road', 4, 100); K.poi('Middle of the map', 6, 6, 0);
    },
  });
  const g = group();
  g.userData.viewFar = 720;                                                                                // the camera sees across all of it
  g.userData.vast = true;
})();
