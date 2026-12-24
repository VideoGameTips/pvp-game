// 🌄 VASTLANDS: a huge open country, built for a long run. The two spawn pads are about 435 m apart, which is close to a minute of running flat out (7.3 m/s), with a
// road down the middle, a hill in the heart of it, villages, farms, woods and lookouts to fight over on the way. Large: 5v5 and 10v10. It stands on the same kit as
// the blockouts (public/core-maps.js) and is point-symmetric like them (turn it half a circle and it is the same), so neither end has the better country.
// What can be touched is a collider; what is only looked at (road, dashes, tree tops, hay) is not.
(() => {
  'use strict';
  const ID = 'vastlands', HX = 200, HZ = 220;          // the battle valley in the middle, where teams start and bots stay
  const BIGX = 560, BIGZ = 640;                          // where the map ends (it was 4000 x 4400: far too much country to find anybody in)

  // ── surfaces, drawn once, 4 m to a tile ──
  const surface = (base, specks, seed, seam = 0, seamInk = 'rgba(0,0,0,.2)') => paintedTexture(256, 256, g => {
    const r = seeded(seed); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (const [n, inks, big] of specks) paintSpecks(g, r, 256, n, inks, big);
    if (seam) paintSeams(g, seam, seamInk);
  }, 1);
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
    track: Object.assign(lit(surface('#9a8c6d', [[1800, ['rgba(70,55,30,.2)', 'rgba(205,190,150,.2)'], 4], [120, ['rgba(110,104,92,.45)'], 6]], 23)), { vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }),
  });
  const group = () => MAP_GROUPS[ID];
  const decor = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.userData.themeDecor = true; m.userData.mapStatic = true; m.castShadow = true; group().add(m); return m; };

  // ── the land: a mountain valley. A road winds down the middle of it, the mountains stand either side and go on past the edge of the map ──
  const roadX = z => 30 * Math.sin(Math.PI * z / 110) + 260 * Math.sin(Math.PI * z / 1900) * softStep(260, 900, Math.abs(z));                                                   // (odd in z, so the road is its own twin)
  const WX = 448, WZ = 480, CELL = 4,          // the finely drawn middle (whole numbers of the far country's 16 m squares)
        NX = Math.round(2 * WX / CELL) + 1, NZ = Math.round(2 * WZ / CELL) + 1;
  const hash = (i, j) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = softStep(0, 1, x - i), v = softStep(0, 1, z - j);      // -1..1
    return ((hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v) * 2 - 1; };
  const fbm = (x, z) => noise(x, z) * 0.57 + noise(x * 2.13 + 31, z * 2.13 + 7) * 0.29 + noise(x * 4.4 + 5, z * 4.4 + 53) * 0.14;
  // the named mountains: [x, z, height, radius]. Each has its twin across the map
  const PEAKS = [[-138, 58, 66, 112], [142, 128, 56, 98], [128, -8, 46, 92], [-150, 185, 40, 80], [70, 70, 17, 48],
    [-330, 90, 95, 180], [300, 230, 85, 170], [40, 390, 90, 185], [-260, 330, 75, 150], [330, -60, 70, 150]];
  const tri = (a, b, c, d, u, v) => u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  const MIX = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // what would be there: meadow, forest floor, bare rock, snow. The far ranges are far taller, so their tree line and snow line are higher
  const colourAt = (x, z, y, slope) => {
    const MEADOW = [0.40, 0.55, 0.22], DRY = [0.55, 0.56, 0.28], FOREST = [0.23, 0.38, 0.18], ROCK = [0.47, 0.44, 0.40], DARK = [0.33, 0.31, 0.30], SNOW = [0.96, 0.97, 1.0];
    const far = softStep(320, 1100, Math.max(Math.abs(x), Math.abs(z) * 0.9)), rockLine = 34 + far * 116, snowLine = 42 + far * 168;
    const n = fbm(x / 27, z / 27), n2 = noise(x / 6, z / 6), wide = fbm(x / 210, z / 210);
    let c = MIX(MEADOW, DRY, softStep(-0.25, 0.45, n + wide));
    c = MIX(c, FOREST, softStep(5, 17, y + n * 16));
    c = MIX(c, n2 > 0 ? ROCK : DARK, Math.max(softStep(0.66, 0.86, slope + n * 0.16), softStep(rockLine, rockLine + 11 + far * 40, y + (n * 9) + wide * far * 60)));
    c = MIX(c, SNOW, softStep(snowLine, snowLine + 8 + far * 30, y + (n * 10) + wide * far * 60) * (1 - 0.6 * softStep(0.8, 1.15, slope)));
    const sh = 1 + n2 * 0.07; return [c[0] * sh, c[1] * sh, c[2] * sh];
  };
  let landMat = null;
  const landMaterial = () => landMat || (landMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: surface('#e6e6e6', [[2600, ['rgba(0,0,0,.14)', 'rgba(255,255,255,.35)', 'rgba(0,0,0,.08)'], 3], [220, ['rgba(0,0,0,.14)'], 6]], 17) }));
  // one square of a height grid as a mesh
  function patch(grid, nx, nz, cell, ox, oz, i0, j0, i1, j1) {
    const w = i1 - i0 + 1, d = j1 - j0 + 1, pos = new Float32Array(w * d * 3), col = new Float32Array(w * d * 3), uv = new Float32Array(w * d * 2), idx = [];
    const at = (i, j) => grid[Math.max(0, Math.min(nz - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))];
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = (j - j0) * w + (i - i0), x = i * cell - ox, z = j * cell - oz, y = at(i, j);
      pos.set([x, y + 0.012, z], k * 3); col.set(colourAt(x, z, y, Math.hypot(at(i + 1, j) - at(i - 1, j), at(i, j + 1) - at(i, j - 1)) / (2 * cell)), k * 3); uv.set([x / 9, z / 9], k * 2);
    }
    for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, c = a + w; idx.push(a, c, b, b, c, c + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, landMaterial()); mesh.userData.themeDecor = true; mesh.receiveShadow = true; group().add(mesh);
    return mesh;
  }

  // ── the far country: 16 m squares out to the edge and past it. Built the first time the map is opened, so no other map pays for it ──
  const OC = 16, OX = 1536, OZ = 1728, ONX = 2 * OX / OC + 1, ONZ = 2 * OZ / OC + 1;
  // The airfield: one behind each team, out to the side of the yard (the other is this one turned round). Flat, bare, and
  // where the aircraft of public/air-wing.js stand. `offField` = how far outside it a point is (0 on it).
  const offField = (x, z) => { const s = z > 0 ? 1 : -1, px = x * s, pz = z * s; return Math.hypot(Math.max(0, -228 - px, px + 30), Math.max(0, 290 - pz, pz - 440)); };
  // the same with the climb-out past the runway ends: no trees, rocks or scenery there
  const offClimb = (x, z) => { const s = z > 0 ? 1 : -1, px = x * s, pz = z * s; return Math.hypot(Math.max(0, -228 - px, px + 30), Math.max(0, 290 - pz, pz - 590)); };
  function drawAirfield() {
    const tar = new THREE.MeshLambertMaterial({ color: 0x5d6065 }), paint = new THREE.MeshLambertMaterial({ color: 0xd9d6c8 });
    const slab = (m, w, d, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, .08, d), m); o.position.set(x, y, z); o.receiveShadow = o.userData.themeDecor = o.userData.flat = true; group().add(o); };
    for (const s of [1, -1]) {
      slab(tar, 196, 34, -128 * s, .03, 311 * s);                                     // the apron they park on
      for (const x of [-36, -50, -71, -88, -101, -115, -129.5, -144, -162, -188, -215]) {                // and a lane ahead of each
        slab(tar, x < -140 ? 14 : 9, 112, x * s, .02, 384 * s);
        for (let z = 334; z < 434; z += 14) slab(paint, .35, 6, x * s, .07, z * s);
      }
    }
  }
  // the road and the start pads are never piled up on when an outpost's summit is shaped (public/mountain-bases.js)
  const keepClear = (x, z) => softStep(0, 30, offField(x, z)) * softStep(12, 30, Math.abs(x - roadX(z))) * (Math.abs(x) < 130 && Math.abs(z) > HZ - 56 && Math.abs(z) < HZ + 112 ? 0 : 1);
  function makeFar() {
    const grid = new Float32Array(ONX * ONZ), raw = new Float32Array(ONX * ONZ);
    for (let j = 0; j < ONZ; j++) for (let i = 0; i < ONX; i++) {
      const x = i * OC - OX, z = j * OC - OZ, range = Math.max(0, fbm(x / 1100 + 4, z / 1100 + 2) + 0.42), ridge = Math.max(0, 1 - Math.abs(fbm(x / 640 + 9, z / 640 + 3)) * 2.1);
      const high = range * 270 + ridge * ridge * 210 + fbm(x / 250, z / 250) * 46 + fbm(x / 90 + 7, z / 90) * 13;
      raw[j * ONX + i] = Math.max(0, high) * (0.2 + 0.8 * softStep(380, 1500, Math.max(Math.abs(x), Math.abs(z) * 0.8)));
    }
    for (let j = 0; j < ONZ; j++) for (let i = 0; i < ONX; i++) {
      const k = j * ONX + i, x = i * OC - OX, z = j * OC - OZ, w = softStep(-320, 320, z), dr = Math.abs(x - roadX(z));
      let h = (raw[k] * w + raw[ONX * ONZ - 1 - k] * (1 - w)) * softStep(60, 640, dr) + Math.max(0, fbm(x / 130, z / 130) * (z < 0 ? -1 : 1) + 0.3) * 18 * softStep(24, 100, dr);
      grid[k] = h;
    }
    const lim = 1.05 * OC;
    for (let pass = 0; pass < 8; pass++) for (let q = 0; q < ONX * ONZ; q++) {
      const k = pass % 2 ? ONX * ONZ - 1 - q : q, i = k % ONX, j = (k / ONX) | 0;
      const lo = Math.min(grid[j * ONX + Math.max(0, i - 1)], grid[j * ONX + Math.min(ONX - 1, i + 1)], grid[Math.max(0, j - 1) * ONX + i], grid[Math.min(ONZ - 1, j + 1) * ONX + i]) + lim; if (grid[k] > lo) grid[k] = lo;
    }
    for (let k = 0, n = ONX * ONZ; k < n / 2; k++) grid[k] = grid[n - 1 - k] = (grid[k] + grid[n - 1 - k]) / 2;
    const ground = (x, z) => {
      const fx = (x + OX) / OC, fz = (z + OZ) / OC; if (fx < 0 || fz < 0 || fx > ONX - 1 || fz > ONZ - 1) return 0;
      const i = Math.min(ONX - 2, Math.floor(fx)), j = Math.min(ONZ - 2, Math.floor(fz)), k = j * ONX + i;
      return tri(grid[k], grid[k + 1], grid[k + ONX], grid[k + ONX + 1], fx - i, fz - j);
    };
    return { grid, ground };
  }
  function drawFar(far) {                                                                                  // in 768 m squares, so what is behind you is not drawn
    const S = 48, i0 = (OX - WX) / OC, i1 = (OX + WX) / OC, j0 = (OZ - WZ) / OC, j1 = (OZ + WZ) / OC;
    for (let cj = 0; cj < ONZ - 1; cj += S) for (let ci = 0; ci < ONX - 1; ci += S) {
      const ei = Math.min(ONX - 1, ci + S), ej = Math.min(ONZ - 1, cj + S);
      if (ei <= i0 || ci >= i1 || ej <= j0 || cj >= j1) { patch(far.grid, ONX, ONZ, OC, OX, OZ, ci, cj, ei, ej); continue; }
      // a square that overlaps the finely drawn middle: only the parts outside it
      for (const [a, b, c, d] of [[ci, cj, ei, Math.min(ej, j0)], [ci, Math.max(cj, j1), ei, ej], [ci, Math.max(cj, j0), Math.min(ei, i0), Math.min(ej, j1)], [Math.max(ci, i1), Math.max(cj, j0), ei, Math.min(ej, j1)]]) if (c > a && d > b) patch(far.grid, ONX, ONZ, OC, OX, OZ, a, b, c, d);
    }
  }

  function* makeLand() {
    const grid = new Float32Array(NX * NZ), tmp = new Float32Array(NX * NZ), balls = new Float32Array(NX * NZ), r = seeded(4242);
    const at = (a, i, j) => a[Math.max(0, Math.min(NZ - 1, j)) * NX + Math.max(0, Math.min(NX - 1, i))];
    for (let b = 0; b < 520; b++) {                                                                        // half-spheres dropped everywhere...
      const cx = (r() * 2 - 1) * WX, cz = (r() * 2 - 1) * WZ, rad = 14 + r() * 32, hgt = rad * (0.14 + r() * 0.26);
      for (let j = Math.max(0, Math.floor((cz - rad + WZ) / CELL)); j <= Math.min(NZ - 1, Math.ceil((cz + rad + WZ) / CELL)); j++) for (let i = Math.max(0, Math.floor((cx - rad + WX) / CELL)); i <= Math.min(NX - 1, Math.ceil((cx + rad + WX) / CELL)); i++) {
        const d = Math.hypot(i * CELL - WX - cx, j * CELL - WZ - cz); if (d >= rad) continue;
        const h = Math.sqrt(1 - (d / rad) * (d / rad)) * hgt; if (h > balls[j * NX + i]) balls[j * NX + i] = h;
      }
    }
    for (let pass = 0; pass < 3; pass++) {                                                                  // ...and a sheet pulled over them
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) tmp[j * NX + i] = (at(balls, i - 2, j) + at(balls, i - 1, j) + at(balls, i, j) + at(balls, i + 1, j) + at(balls, i + 2, j)) / 5;
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) balls[j * NX + i] = (at(tmp, i, j - 2) + at(tmp, i, j - 1) + at(tmp, i, j) + at(tmp, i, j + 1) + at(tmp, i, j + 2)) / 5;
    }
    yield .05;
    const peaks = []; for (const [x, z, h, R] of PEAKS) peaks.push([x, z, h, R], [-x, -z, h, R]);
    const raw = (x, z) => {
      const wx = x + fbm(x / 46, z / 46) * 24, wz = z + fbm(x / 46 + 17, z / 46 + 9) * 24;                 // (bend the outlines, so no mountain is round)
      const crag = 1 - Math.abs(fbm(x / 38 + 3, z / 38 + 11)) * 1.8;                                       // ridges and gullies down their sides
      let m = 0;
      for (const [px, pz, h, R] of peaks) { const d = Math.hypot(wx - px, wz - pz); if (d < R) { const v = h * Math.pow(1 - d / R, 1.15) * (0.82 + 0.3 * crag); m = Math.hypot(m, v); } }
      return m + Math.max(0, fbm(x / 95, z / 95) + 0.3) * 17 + Math.max(0, fbm(x / 34 + 40, z / 34)) * 3;
    };
    const rw = new Float32Array(NX * NZ);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = i * CELL - WX, z = j * CELL - WZ; rw[j * NX + i] = raw(x, z) + at(balls, i, j) * 0.8; }
    yield .2;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, x = i * CELL - WX, z = j * CELL - WZ, w = softStep(-36, 36, z), h = rw[k] * w + rw[NX * NZ - 1 - k] * (1 - w);   // point-symmetric
      const valley = 0.07 + 0.93 * softStep(9, 82, Math.abs(x - roadX(z)));                                      // the valley floor the road runs along
      const pads = 1 - (1 - softStep(34, 70, Math.abs(x))) * softStep(HZ - 72, HZ - 44, Math.abs(z)) * (1 - softStep(HZ + 16, HZ + 50, Math.abs(z)));   // flat where the teams start
      const yard = 1 - (1 - softStep(84, 126, Math.abs(x - (z > 0 ? 8 : -8)))) * softStep(HZ - 52, HZ - 20, Math.abs(z)) * (1 - softStep(HZ + 66, HZ + 108, Math.abs(z)));   // and a wider yard behind each, where the vehicles and guns stand
      grid[k] = h * valley * Math.min(pads, yard, softStep(0, 40, offField(x, z)));
    }
    const relax = passes => {                                                                               // shave off anything too steep to climb
      for (let pass = 0; pass < passes; pass++) for (let q = 0; q < NX * NZ; q++) {
        const k = pass % 2 ? NX * NZ - 1 - q : q, i = k % NX, j = (k / NX) | 0, lim = (Math.abs(i * CELL - WX) > HX || Math.abs(j * CELL - WZ) > HZ ? 1.15 : 0.82) * CELL;
        const lo = Math.min(at(grid, i - 1, j), at(grid, i + 1, j), at(grid, i, j - 1), at(grid, i, j + 1)) + lim; if (grid[k] > lo) grid[k] = lo;
      }
    };
    yield .3; relax(24); yield .4;
    const ground = (x, z) => {                                                                             // the smooth surface (bilinear)
      const fx = (x + WX) / CELL, fz = (z + WZ) / CELL; if (fx < 0 || fz < 0 || fx > NX - 1 || fz > NZ - 1) return 0;
      const i = Math.min(NX - 2, Math.floor(fx)), j = Math.min(NZ - 2, Math.floor(fz)), u = fx - i, v = fz - j, k = j * NX + i;
      return tri(grid[k], grid[k + 1], grid[k + NX], grid[k + NX + 1], u, v);
    };
    // then the buildings: each one looks over the finished land for the lowest ground, and only its own patch is levelled
    const sites = {}, chosen = [];
    const settle = (cx, cz, R) => { for (const sgn of [1, -1]) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const d = Math.hypot(i * CELL - WX - sgn * cx, j * CELL - WZ - sgn * cz); if (d < R + 30) grid[j * NX + i] *= softStep(R, R + 30, d); } };
    const pick = R => {
      let best = null, low = 1e9;
      for (let z = -(HZ - 46 - R); z <= HZ - 46 - R; z += 8) for (let x = -(HX - R - 8); x <= HX - R - 8; x += 8) {
        if (Math.abs(x - roadX(z)) < R + 5 || Math.hypot(x, z) < R + 34) continue;
        if (chosen.some(c => Math.hypot(c[0] - x, c[1] - z) < c[2] + R + 30 || Math.hypot(c[0] + x, c[1] + z) < c[2] + R + 30) || Math.hypot(2 * x, 2 * z) < 2 * R + 30) continue;
        let sum = ground(x, z); for (let a = 0; a < 8; a++) sum += ground(x + Math.cos(a * 0.785) * R, z + Math.sin(a * 0.785) * R) + ground(x + Math.cos(a * 0.785) * R * 0.5, z + Math.sin(a * 0.785) * R * 0.5);
        const score = sum / 17 + hash(x, z) * 2.5; if (score < low) { low = score; best = [x, z]; }
      }
      chosen.push([best[0], best[1], R]); return best;
    };
    sites.village = [pick(30), pick(30), pick(30)]; sites.farm = [pick(32), pick(32)]; sites.lookout = [pick(15), pick(15)];
    for (const [x, z, R] of chosen) settle(x, z, R);
    relax(10);
    for (let k = 0; k < NX * NZ; k++) tmp[k] = (grid[k] + grid[NX * NZ - 1 - k]) / 2; grid.set(tmp);
    window.PVP_BASES?.level(grid, NX, NZ, CELL, WX, WZ, window.PVP_BASES.mid, keepClear);
    yield .5; routeRoads(grid, sites); yield .7;
    return { grid, ground, sites, at: (i, j) => at(grid, i, j) };
  }
  // ── the other roads. They are found over the finished land, so they wind round the mountains instead of climbing straight
  // over them: the villages, farms and lookouts each get one down to whatever road is nearest, and more cross the country ──
  let branches = [];
  const roadHash = new Map(), HCELL = 8;
  const onBranch = (x, z, pad) => {
    const i = Math.floor(x / HCELL), j = Math.floor(z / HCELL), reach = Math.ceil(pad / HCELL);
    for (let a = i - reach; a <= i + reach; a++) for (let b = j - reach; b <= j + reach; b++) for (const [px, pz] of roadHash.get(a + ',' + b) || []) if ((x - px) ** 2 + (z - pz) ** 2 < pad * pad) return true;
    return false;
  };
  function routeRoads(grid, sites) {
    const RW = (NX + 1) >> 1, RH = (NZ + 1) >> 1, STEP = CELL * 2, high = new Float32Array(RW * RH), road = new Uint8Array(RW * RH);
    for (let b = 0; b < RH; b++) for (let a = 0; a < RW; a++) { high[b * RW + a] = grid[b * 2 * NX + a * 2]; if (Math.abs(a * STEP - WX - roadX(b * STEP - WZ)) < 6) road[b * RW + a] = 1; }
    const node = (x, z) => Math.max(0, Math.min(RH - 1, Math.round((z + WZ) / STEP))) * RW + Math.max(0, Math.min(RW - 1, Math.round((x + WX) / STEP)));
    // cheapest way from `from` to `to` (or, with no `to`, to the nearest road): flat ground is cheap, steep ground very dear
    const route = (from, to) => {
      const cost = new Float64Array(RW * RH).fill(Infinity), back = new Int32Array(RW * RH).fill(-1), heap = [[0, from]];
      const push = e => { heap.push(e); for (let i = heap.length - 1; i > 0;) { const up = (i - 1) >> 1; if (heap[up][0] <= heap[i][0]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; i = up; } };
      const pop = () => { const top = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; for (let i = 0;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
      cost[from] = 0;
      while (heap.length) {
        const [d, k] = pop();
        if (d > cost[k]) continue;
        if (to === undefined ? road[k] : k === to) { const path = []; for (let n = k; n >= 0; n = back[n]) path.push([(n % RW) * STEP - WX, ((n / RW) | 0) * STEP - WZ]); return path.reverse(); }
        const a = k % RW, b = (k / RW) | 0;
        for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) {
          const na = a + da, nb = b + db;
          if ((!da && !db) || na < 1 || nb < 1 || na >= RW - 1 || nb >= RH - 1) continue;
          const n = nb * RW + na, len = STEP * Math.hypot(da, db), slope = Math.abs(high[n] - high[k]) / len;
          const c = d + len * (1 + (slope * 11) ** 2 + high[n] * .03) * (road[n] ? .55 : 1);
          if (c < cost[n]) { cost[n] = c; back[n] = k; push([c, n]); }
        }
      }
      return null;
    };
    const paths = [], keep = (path, end) => {
      if (!path || path.length < 3) return;
      for (const [x, z] of path) { road[node(x, z)] = 1; road[node(-x, -z)] = 1; }
      paths.push(end ? path.filter(([x, z]) => Math.hypot(x - end[0], z - end[1]) > end[2]) : path);
    };
    keep(route(node(-430, 150), node(430, 75)));                        // across the valley (its twin crosses the other half)
    keep(route(node(-300, 440), node(-285, -440)));                     // and down one side of it (twin: down the other)
    keep(route(node(-420, 385), node(420, 355)));                       // across behind the start yards
    for (const S of window.PVP_BASES?.mid || []) if (S.x !== undefined) keep(route(node(S.x, S.z)), [S.x, S.z, S.R + S.strip / 2]);   // and one up to every outpost
    for (const [list, R] of [[sites.village, 20], [sites.farm, 22], [sites.lookout, 9]]) for (const [x, z] of list) keep(route(node(x, z)), [x, z, R]);
    // round off the corners, space the points evenly, and lay each one's twin
    const smooth = pts => { for (let n = 0; n < 3; n++) { const out = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; out.push([ax * .75 + bx * .25, az * .75 + bz * .25], [ax * .25 + bx * .75, az * .25 + bz * .75]); } out.push(pts[pts.length - 1]); pts = out; } return pts; };
    const even = pts => { const out = [pts[0]]; for (const q of pts) { const l = out[out.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) >= 2.5) out.push(q); } return out; };
    branches = [];
    for (const path of paths) { if (path.length < 3) continue; const line = even(smooth(path)); branches.push(line, line.map(([x, z]) => [-x, -z])); }
    roadHash.clear();
    for (const line of branches) for (const q of line) { const key = Math.floor(q[0] / HCELL) + ',' + Math.floor(q[1] / HCELL); (roadHash.get(key) || roadHash.set(key, []).get(key)).push(q); }
  }
  function layBranches(ground, width) {                                // tracks of trodden earth: their edges run out into the grass, so bends and crossings show no seams
    const pos = [], col = [], uv = [], up = [], idx = [], ACROSS = [[-.62, 0], [-.36, 1], [.36, 1], [.62, 0]];
    for (const line of branches) {
      const base = pos.length / 3;
      line.forEach(([x, z], i) => {
        const [ax, az] = line[Math.max(0, i - 1)], [bx, bz] = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l, end = Math.min(1, i / 2, (line.length - 1 - i) / 2);
        for (const [s, there] of ACROSS) {
          const px = x + nx * s * width, pz = z + nz * s * width, slope = new THREE.Vector3(ground(px - 2, pz) - ground(px + 2, pz), 4, ground(px, pz - 2) - ground(px, pz + 2)).normalize();
          pos.push(px, ground(px, pz) + .17, pz); col.push(1, 1, 1, there * end * softStep(3, 6, Math.abs(px - roadX(pz)))); uv.push(px / 6, pz / 6); up.push(slope.x, slope.y, slope.z);
        }
      });
      for (let i = 0; i < line.length - 1; i++) if (offField(...line[i]) > 1 && offField(...line[i + 1]) > 1) for (let k = 0; k < 3; k++) { const a = base + i * 4 + k; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
    }
    const geo = new THREE.BufferGeometry(); geo.setIndex(idx);
    for (const [name, list, size] of [['position', pos, 3], ['color', col, 4], ['uv', uv, 2], ['normal', up, 3]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    const mesh = new THREE.Mesh(geo, mats().track); mesh.userData.themeDecor = true; mesh.receiveShadow = true; group().add(mesh);
    cutMesh(mesh, 240);
  }
  // strips laid on the land along the road: all the pieces of one colour in one mesh
  function ribbon(ground, spans, width, lift, step, color) {
    const pos = [], idx = [];
    for (const [z0, z1] of spans) {
      const n = Math.max(1, Math.round((z1 - z0) / step)), base = pos.length / 3;
      for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n, x = roadX(z); for (const s of [-1, 1]) { const px = x + s * width / 2; pos.push(px, ground(px, z) + lift, z); } }
      for (let i = 0; i < n; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); mesh.userData.themeDecor = true; mesh.receiveShadow = true; group().add(mesh);
  }
  // ── trees (public/tree-prop.js) and rocks (public/rock-prop.js) ── each is one model drawn over and over (instancing): it only stores where it
  // stands and how big it is. The nearer, the finer the model; the far ones are a cheap stand-in ──
  const TREES = [];                                                                                         // [x, y, z, size, kind]; the wooded clumps in the middle add theirs while the map is laid out
  const ROCKS = [];                                                                                         // [x, y, z, [half width, half height, half depth], kind, turn]
  // Something that is asked before every picture what should be in it. (three.js asks its LOD objects that, ahead of everything after them in the group.)
  const beforePicture = look => { const o = new THREE.LOD(); o.update = look; o.userData.themeDecor = o.userData.mover = true; group().add(o); };
  // list; tiers, finest first: { reach(t): how far out, kinds: [[geometry, material] ...] for each kind, receive }; near: where the last tier ends and the
  // stand-ins begin; far: [which kinds, geometry, material, is it worth drawing far off]. Of the tiers only what the camera looks towards is drawn.
  function field(list, { near, cap, tiers, far, place }) {
    const cells = new Map(), CELL_M = 64, eye = { value: new THREE.Vector3(1e9, near, 1e9) };               // (eye: where the tiers are centred, and how far out they reach)
    const spot = t => t.matrix || (t.matrix = place(new THREE.Object3D(), t).clone());
    for (const t of list) { const c = Math.floor(t[0] / CELL_M) + ',' + Math.floor(t[2] / CELL_M); (cells.get(c) || cells.set(c, []).get(c)).push(t); }
    // the far ones, in squares. The graphics card drops any that stand inside the circle of the tiers
    for (const [kinds, geo, mat, worth] of far) {
      mat.onBeforeCompile = sh => { sh.uniforms.uEye = eye; sh.vertexShader = 'uniform vec3 uEye;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef USE_INSTANCING\n  if (distance(instanceMatrix[3].xz, uEye.xz) < uEye.y) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);\n#endif'); };
      const squares = new Map();
      for (const t of list) if (kinds.includes(t[4]) && (!worth || worth(t))) { const q = Math.floor(t[0] / 768) + ',' + Math.floor(t[2] / 768); (squares.get(q) || squares.set(q, []).get(q)).push(t); }
      for (const spots of squares.values()) crowd(geo.clone(), mat, spots.map(spot));
    }
    let ax = 1e9, az = 1e9, ux = 0, uz = 0, wide = 0;                                                        // where the camera was and looked when the tiers were last filled
    const ahead = new THREE.Vector3(), pools = tiers.map(tier => tier.kinds.map(parts => ({ n: 0, meshes: null, parts })));
    beforePicture(cam => {
      const cx = cam.position.x, cz = cam.position.z; cam.getWorldDirection(ahead);
      const flat = Math.hypot(ahead.x, ahead.z), fx = ahead.x / (flat || 1), fz = ahead.z / (flat || 1);
      const half = flat < 0.75 ? Math.PI : Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) + 0.3;      // (looking well up or down: all round)
      if (Math.hypot(cx - ax, cz - az) < 6 && fx * ux + fz * uz > 0.985 && Math.abs(half - wide) < 0.06) return;
      ax = cx; az = cz; ux = fx; uz = fz; wide = half; eye.value.set(cx, near, cz);
      for (const kinds of pools) for (const pool of kinds) pool.n = 0;
      const reach = Math.ceil(near / CELL_M), ci = Math.floor(cx / CELL_M), cj = Math.floor(cz / CELL_M), edge = Math.cos(Math.min(Math.PI, half));
      for (let i = ci - reach; i <= ci + reach; i++) for (let j = cj - reach; j <= cj + reach; j++) for (const t of cells.get(i + ',' + j) || []) {
        const dx = t[0] - cx, dz = t[2] - cz, d = Math.hypot(dx, dz);
        if (d >= near || (d > 24 && dx * fx + dz * fz < d * edge - 5)) continue;                              // (what is close stays: its shadow may fall in front of you)
        const k = tiers.findIndex(tier => d < tier.reach(t)), pool = pools[k]?.[t[4]];
        if (!pool || pool.n >= cap) continue;
        for (const mesh of pool.meshes) mesh.setMatrixAt(pool.n, spot(t));
        pool.n++;
      }
      for (const kinds of pools) for (const { n, meshes } of kinds) for (const mesh of meshes) { mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; }
    });
    tiers.forEach((tier, k) => { for (const pool of pools[k]) pool.meshes = pool.parts.map(([geo, mat]) => {
      const m = new THREE.InstancedMesh(geo, mat, cap); m.visible = m.frustumCulled = false; m.receiveShadow = !!tier.receive; m.userData.themeDecor = m.userData.mover = true;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group().add(m); return m;
    }); });
  }
  // many of one shape that stay where they are
  function crowd(geo, mat, matrices, into = group()) {
    const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.computeBoundingSphere(); mesh.userData.themeDecor = true; into.add(mesh);
    return mesh;
  }
  // The sun's shadows fall in the middle of the map only (applyMapLighting), and whatever stands still there throws the same one all the time: one
  // plain shape throws it for many things (onlyShadow)
  const inTheSun = (x, z) => Math.hypot(x, z) < 280;
  function plant() {
    const P = window.PVP_TREE, M = P.materials(), KINDS = ['pine', 'spruce', 'oak'], standIns = [[[0, 1], 'pine', M.farPine], [[2], 'oak', M.farOak]];
    // (a paint that is used with shadows and without, or for a crowd and for a single thing, is set up anew for each of them in every picture: so each has its own)
    const trees = light => KINDS.map(kind => { const model = P.make(kind, 1, light), own = m => light ? light[m] ||= M[m].clone() : M[m]; return [[model.wood, own('bark')], [model.leaves, own(model.leaf)]]; });
    const placeTree = (o, [x, y, z, k]) => { o.position.set(x, y, z); o.scale.setScalar(k); o.rotation.set(0, (x * 7.3 + z * 3.1) % 6.28, 0); o.updateMatrix(); return o.matrix; };
    field(TREES, { near: 240, cap: 420, place: placeTree,
      tiers: [{ reach: () => 48, kinds: trees(null), receive: true }, { reach: () => 240, kinds: trees({}) }],
      far: standIns.map(([kinds, kind, mat]) => [kinds, P.far(kind), mat]) });
    // the shadow of a tree is that of its stand-in: a blot on the grass either way, for a hundredth of the work
    for (const [kinds, kind, mat] of standIns) {
      const spots = TREES.filter(t => kinds.includes(t[4]) && inTheSun(t[0], t[2])).map(t => t.matrix || (t.matrix = placeTree(new THREE.Object3D(), t).clone()));
      if (spots.length) onlyShadow(crowd(P.far(kind), new THREE.MeshLambertMaterial({ map: mat.map, alphaTest: mat.alphaTest }), spots));
    }
    const R = window.PVP_ROCK, stone = R.material(), rocks = (...details) => details.flatMap(detail => R.KINDS.map((kind, i) => [[R.make(kind, i + 1, detail), stone]]));
    const placeRock = (o, [x, y, z, k, , turn]) => { o.position.set(x, y, z); o.scale.set(k[0], k[1], k[2]); o.rotation.set(0, turn, 0); o.updateMatrix(); return o.matrix; };
    // most of them are knee-high: those are plainer and are left out sooner (a pebble 80 m away is a dot)
    const few = R.KINDS.length;
    for (const t of ROCKS) if (t[3][0] < 0.6) t[4] += few;
    field(ROCKS, { near: 200, cap: 600,
      tiers: [{ reach: t => 10 + t[3][0] * 28, kinds: rocks(6, 3), receive: true }, { reach: t => 60 + t[3][0] * 130, kinds: rocks(2, 1), receive: true }],
      far: R.KINDS.map((kind, i) => [[i], R.make(kind, i + 1, 1), stone.clone(), t => t[3][0] > 1.1]),       // (pebbles are not worth drawing from far off)
      place: placeRock,
    });
    for (let i = 0; i < few * 2; i++) {                                                                    // (a little smaller than the stone, so that it does not darken the stone)
      const spots = ROCKS.filter(t => t[4] === i && t[3][0] > 0.3 && inTheSun(t[0], t[2])).map(t => placeRock(new THREE.Object3D(), t).clone());
      if (spots.length) onlyShadow(crowd(R.make(R.KINDS[i % few], i % few + 1, i < few ? 1 : 0).scale(0.94, 0.94, 0.94), new THREE.MeshLambertMaterial(), spots));
    }
  }
  // Where rocks lie in real country: they break off a cliff, roll, and stop at the foot of it. So: piles there, the odd half-sunk
  // boulder in a meadow, and nothing stuck on the cliff itself
  const steepness = (ground, x, z) => Math.hypot(ground(x + 3, z) - ground(x - 3, z), ground(x, z + 3) - ground(x, z - 3)) / 6;
  const cliffAbove = (ground, x, z) => { const y = ground(x, z); for (let k = 0; k < 8; k++) if (ground(x + Math.cos(k * 0.785) * 16, z + Math.sin(k * 0.785) * 16) - y > 9) return true; return false; };
  // loose stones, and big boulders out in the far country (those are solid: an unseen box stands in each)
  function strewRocks(ground) {
    const r = seeded(137);
    const clear = (x, z) => Math.abs(x - roadX(z)) > 9 && !(Math.abs(z) > HZ - 36 && Math.abs(z) < HZ + 10 && Math.abs(x) < 30);
    const stone = (x, z, size) => {
      if (!clear(x, z) || steepness(ground, x, z) > 0.45) return;
      const half = size * (0.55 + r() * 0.25);
      ROCKS.push([x, ground(x, z) + half * 0.2, z, [size * (0.8 + r() * 0.5), half, size * (0.8 + r() * 0.5)], Math.floor(r() * 3), r() * 6.28]);
    };
    const piles = (count, hx, hz, big) => {
      for (let i = 0, made = 0; i < count * 40 && made < count; i++) {
        const x = (r() * 2 - 1) * hx, z = (r() * 2 - 1) * hz;
        if (!clear(x, z) || steepness(ground, x, z) > 0.35 || !cliffAbove(ground, x, z)) continue;
        stone(x, z, 0.7 + r() * big);
        for (let n = 6 + Math.floor(r() * 12), k = 0; k < n; k++) { const a = r() * 6.28, d = 1 + Math.pow(r(), 1.5) * 9; stone(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.15 + Math.pow(r(), 3) * 0.7); }
        made++;
      }
    };
    piles(70, HX, HZ, 0.6); piles(90, BIGX, BIGZ, 0.9);
    const lone = (count, hx, hz) => { for (let i = 0, made = 0; i < count * 10 && made < count; i++) { const x = (r() * 2 - 1) * hx, z = (r() * 2 - 1) * hz; if (!clear(x, z) || steepness(ground, x, z) > 0.15) continue; stone(x, z, 0.3 + Math.pow(r(), 2) * 0.8); made++; } };
    lone(40, HX, HZ); lone(120, BIGX, BIGZ);
    for (let i = 0, placed = 0; i < 40000 && placed < 16; i++) {
      const x = (r() * 2 - 1) * (BIGX - 60), z = r() * (BIGZ - 60), w = 2 + Math.pow(r(), 2) * 4, d = 2 + Math.pow(r(), 2) * 4, h = 1.5 + r() * 3, turn = r() * 3.14, kind = Math.floor(r() * 3);
      if ((Math.abs(x) < HX + 30 && Math.abs(z) < HZ + 30) || Math.abs(x - roadX(z)) < 30 || steepness(ground, x, z) > 0.3 || !cliffAbove(ground, x, z)) continue;
      for (const s of [1, -1]) {
        const px = s * x, pz = s * z, top = ground(px, pz) + h * 0.8, ry = h * 0.8;
        addMapBox(ID, px, top - ry, pz, (w + d) * 0.78, ry * 2 - 0.4, (w + d) * 0.78, 0xffffff).visible = false;   // (square on: a turned box costs dozens)
        ROCKS.push([px, top - ry, pz, [w, ry, d], kind, turn + (s < 0 ? 3.14159 : 0)]);
      }
      placed++;
    }
  }
  // the forests out there: tens of thousands of trees, pines higher up and oaks mixed in on the low ground
  function farWoods(ground) {
    const r = seeded(91); let n = 0;
    for (let i = 0; i < 60000 && n < 5000; i++) {
      const x = (r() * 2 - 1) * (BIGX + 400), z = (r() * 2 - 1) * (BIGZ + 400), k = 0.7 + r() * 0.6;
      if (Math.abs(x) < HX + 20 && Math.abs(z) < HZ + 20) continue;
      const near = Math.max(Math.abs(x), Math.abs(z)) < 900;
      if (noise(x / (near ? 55 : 230), z / (near ? 55 : 230)) < (near ? -0.3 : 0.12) || Math.abs(x - roadX(z)) < 45) continue;
      const y = ground(x, z); if (y < 0 || y > (near ? 40 : 150)) continue;
      TREES.push([x, y, z, k, y < 25 && noise(x / 140 + 9, z / 140) > 0.05 ? 2 : r() < 0.5 ? 0 : 1]); n++;
    }
  }
  // Thousands of separate boxes would each be a draw: join those that are painted alike, square by square. Things without a picture on them carry
  // their colour in their points, so all of them are painted alike. The colliders are untouched.
  // Sandbags (seventeen thousand) are one sack drawn many times: whole ones near you, plain ones across the field, and beyond that the stack is one block.
  const PLAIN = {}, plainPaint = side => PLAIN[side] ||= new THREE.MeshLambertMaterial({ vertexColors: true, side });
  const isPlain = m => !m.map && !m.transparent && (m.isMeshLambertMaterial ? !m.flatShading && !m.emissive.getHex() : m.isMeshBasicMaterial && m.color.getHex() === 0x0c0d0e);   // (black is black, lit or not)
  const joinPainted = (list, home) => {
    const m = list[0].material, plain = isPlain(m);
    return new THREE.Mesh(PVP_DRAW.join(list.map(o => ({ geometry: o.geometry, matrix: home ? home.clone().multiply(o.matrixWorld) : o.matrixWorld, tint: o.material.color })), { uv: !!m.map, color: plain }), plain ? plainPaint(m.side) : m);
  };
  function* bake() {
    const squares = new Map(), gone = new Set(), kids = [...group().children], sack = window.PVP_BUNKER.sack, sackcloth = window.PVP_BUNKER.materials().bag.clone();
    for (const o of kids) {
      if (o.isGroup && o.children.length) { joinCabin(o); continue; }
      const m = o.material, lod = o.userData.lod;
      if (!o.isMesh || o.isInstancedMesh || !o.visible || o.userData.mover || Array.isArray(m) || m.vertexColors || m.polygonOffset) continue;
      o.updateMatrixWorld(true);
      const side = !lod ? 256 : o.userData.stack ? 32 : 64, at = Math.floor(o.position.x / side) + ',' + Math.floor(o.position.z / side), key = [lod === 'sack' ? 'sack' : isPlain(m) ? 'plain' + m.side : m.uuid, lod, !!o.userData.flat, side, at].join();
      (squares.get(key) || squares.set(key, Object.assign([], { at, side, lod, flat: o.userData.flat })).get(key)).push(o);
    }
    const lods = new Map();
    const lodAt = ({ at, side }) => lods.get(at + ',' + side) || lods.set(at + ',' + side, (() => {
      const [i, j] = at.split(',').map(Number), lod = new THREE.LOD(); lod.position.set((i + 0.5) * side, 0, (j + 0.5) * side); lod.userData.themeDecor = true; group().add(lod);
      return [0, side === 32 ? 40 : 60, 105].map(from => { const level = new THREE.Group(), home = new THREE.Group(); home.position.copy(lod.position).negate(); level.add(home); lod.addLevel(level, from); return home; });   // (measured to the middle of the square)
    })()).get(at + ',' + side);
    const decor = (mesh, into) => { mesh.userData.themeDecor = mesh.receiveShadow = true; into.add(mesh); }, blockers = [], reachOf = o => { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z); };
    for (const list of squares.values()) {
      if (list.lod === 'sack') {
        const spots = list.map(o => o.matrixWorld), tints = list.map(o => o.material.color);
        [sack(), sack(true)].forEach((shape, k) => { const mesh = crowd(shape, sackcloth, spots, lodAt(list)[k]); tints.forEach((c, i) => mesh.setColorAt(i, c)); mesh.receiveShadow = true; });
      } else if (list.lod) {
        const mesh = joinPainted(list), levels = lodAt(list);
        if (list.lod === 'fine') { decor(mesh, levels[0]); decor(new THREE.Mesh(mesh.geometry, mesh.material), levels[1]); }
        else decor(mesh, levels[2]);
      } else if (list.length > 1 || isPlain(list[0].material)) decor(joinPainted(list), group());
      else { list[0].castShadow = false; if (inTheSun(list[0].position.x, list[0].position.z)) blockers.push(list[0]); continue; }
      if (list.lod !== 'sack' && list.lod !== 'fine' && !list.flat) blockers.push(...list.filter(o => inTheSun(o.position.x, o.position.z) && reachOf(o) > 0.6));      // (a stack of sacks throws the shadow of one block; a bolt throws none)
      for (const o of list) gone.add(o);                               // (not just hidden: twenty thousand hidden meshes were still walked every frame)
      yield .8 + .1 * gone.size / kids.length;
    }
    const shade = new THREE.Mesh(PVP_DRAW.join(blockers.map(o => ({ geometry: o.geometry, matrix: o.matrixWorld }))), new THREE.MeshLambertMaterial());
    shade.name = 'shadows of what stands still'; shade.userData.themeDecor = true; awayFromSun(shade.geometry); onlyShadow(shade); group().add(shade);
    const g = group(); g.children = g.children.filter(o => { if (!gone.has(o) && !(o.isMesh && !o.visible && !o.children.length && !o.userData.mover)) return true; o.parent = null; return false; });
  }
  // Of a solid thing the shadows are drawn from the sides that face away from the sun (three.js does that against stripes): the others are not needed
  function awayFromSun(geo) {
    const p = geo.attributes.position, was = geo.index.array, kept = [], [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3()), sun = new THREE.Vector3(.65, 1.35, .4).normalize();   // (as in applyMapLighting)
    for (let i = 0; i < was.length; i += 3) {
      a.fromBufferAttribute(p, was[i]); b.fromBufferAttribute(p, was[i + 1]).sub(a); c.fromBufferAttribute(p, was[i + 2]).sub(a);
      if (b.cross(c).dot(sun) <= 0) kept.push(was[i], was[i + 1], was[i + 2]);
    }
    geo.setIndex(kept); geo.deleteAttribute('normal');
  }
  // a cabin of the cable car, the wagon of a railway: it moves, so it stays by itself, but in one piece for each picture on it
  function joinCabin(cabin) {
    cabin.updateMatrixWorld(true);
    const home = cabin.matrixWorld.clone().invert(), paints = new Map();
    cabin.traverse(o => { if (o.isMesh) { const m = o.material, key = isPlain(m) ? 'plain' + m.side : m.uuid; (paints.get(key) || paints.set(key, []).get(key)).push(o); } });
    const whole = [...paints.values()].map(parts => joinPainted(parts, home));
    cabin.clear(); for (const mesh of whole) { mesh.userData.themeDecor = mesh.castShadow = mesh.receiveShadow = true; cabin.add(mesh); }
  }
  let midLand = null, farLand = null;
  const DRESS = [];                                                                                      // props waiting for the finished land
  function* grow() {                                                                                       // the last step of building it: the far country, and everything that stands on the finished land
    farLand = makeFar(); yield .2;
    const { grid } = midLand;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {                                             // the middle runs into the far country without a step
      const x = i * CELL - WX, z = j * CELL - WZ, t = Math.max(softStep(WX - 150, WX, Math.abs(x)), softStep(WZ - 150, WZ, Math.abs(z)));
      if (t > 0) grid[j * NX + i] = grid[j * NX + i] * (1 - t) + farLand.ground(x, z) * t;
      grid[j * NX + i] *= softStep(0, 40, offField(x, z));
    }
    window.PVP_BASES?.level(grid, NX, NZ, CELL, WX, WZ, window.PVP_BASES.mid, keepClear);   // (again: the blend into the far country moves the edge ones)
    cutMesh(patch(grid, NX, NZ, CELL, WX, WZ, 0, 0, NX - 1, NZ - 1), 120); yield .35;
    drawFar(farLand); yield .5;
    const ground = MAP_TERRAIN[ID], dashes = [];
    ground.airfield = offClimb;
    ribbon(ground, [[-BIGZ + 1, BIGZ - 1]], 8, 0.14, 3, 0x55585e);
    for (let z = -BIGZ + 12; z < BIGZ - 8; z += 14) dashes.push([z, z + 6]);
    ribbon(ground, dashes, 0.3, 0.2, 3, 0xe8e4d0);
    layBranches(ground, 5.5);
    drawAirfield();
    farWoods(ground); yield .6;
    strewRocks(ground); yield .65;
    for (const [i, make] of DRESS.splice(0).entries()) { make(); if (i % 8 === 7) yield .65; }
    yield .7;
    const clear = window.PVP_SLOPES.build(group(), ground, MAP_COLLIDERS[ID]); yield .73;                   // cable cars, stairways, cabins… (public/slope-builds.js)
    clear.push(...window.PVP_BASES.build(group(), ground, MAP_COLLIDERS[ID])); yield .76;                   // the outposts on the summits (public/mountain-bases.js)
    for (const c of MAP_COLLIDERS[ID]) if (c.max.y > 14) c.tall = true;                                    // up a mountain a floor is still a floor: without this you fell through anything above 14 m
    for (const list of [TREES, ROCKS]) {                                                                   // nothing grows or lies on a road, on a building or in the way of a take-off
      const free = list.filter(([x, , z]) => !onBranch(x, z, list === ROCKS ? 5 : 6) && !clear.some(([a, b, rad]) => (x - a) ** 2 + (z - b) ** 2 < rad * rad) && offClimb(x, z) >= 12);
      list.length = 0; for (const it of free) list.push(it);
      yield .78;
    }
    yield* bake(); yield .9;
    plant();
    window.PVP_BASES?.lazy(group(), MAP_COLLIDERS[ID], HX + 30, HZ + 30);
  }

  const WALL = 1200;                                                                                        // the edge of the map: far taller than any mountain on it, and not drawn
  sheetMap(ID, {
    spawn: 12, screenZ: 198, screenW: 34, outline: [[-BIGX, BIGZ], [BIGX, BIGZ], [BIGX, -BIGZ], [-BIGX, -BIGZ]], wall: WALL,
    last: grow,
    light: () => { mapAmbient.intensity = 0.55; mapSkyFill.intensity = 0.6; mapSkyFill.color.setHex(0xdcecff); mapSkyFill.groundColor.setHex(0x78885a); sun.intensity = 1.5; sun.color.setHex(0xfff0d4); },
    skin: g => {                                                                                           // everything solid in stone, wood or rock; the floor and the edge walls are not drawn (the land is)
      const m = mats();
      for (const o of g.children) {
        if (!o.isMesh || o.userData.themeDecor) continue;
        if (o.userData.floor || (o.geometry.parameters && o.geometry.parameters.height === WALL)) { o.visible = false; continue; }
        if (!o.visible) continue;
        retile(o); o.material = o.userData.mat || (o.geometry.parameters?.width === 34 ? window.PVP_BUNKER.materials().wall : m.stone);      // (34: the screens before the pads)
      }
    },
    draw: function* (K) {
      const r = seeded(4242), m = mats(), taken = [];
      const free = (x, z, rad) => !taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + rad);
      const claim = (x, z, rad) => { taken.push([x, z, rad]); taken.push([-x, -z, rad]); };
      const inPad = (x, z) => Math.abs(z) > HZ - 36 && Math.abs(x) < 30;                                  // the pads and their screens stay clear
      const onRoad = (x, z, pad) => Math.abs(x - roadX(z)) < pad || onBranch(x, z, pad - 1);
      farLand = null; for (const list of [DRESS, TREES, ROCKS]) list.length = 0;                          // (it may have been built before)
      const land = yield* makeLand(), ground = land.ground, sites = land.sites;
      midLand = land;
      MAP_TERRAIN[ID] = (x, z) => Math.abs(x) <= WX && Math.abs(z) <= WZ ? ground(x, z) : farLand ? farLand.ground(x, z) : 0;
      MAP_TERRAIN[ID].sites = sites;
      MAP_TERRAIN[ID].trees = TREES;   // (aircraft crash into these: public/vehicles.js; nobody starts among them: brSpawnSpot)
      MAP_TERRAIN[ID].rocks = ROCKS;
      const top = (x, z, w, d) => Math.max(ground(x, z), ground(x - w / 2, z - d / 2), ground(x + w / 2, z - d / 2), ground(x - w / 2, z + d / 2), ground(x + w / 2, z + d / 2));
      // the bunker prop (public/bunker-prop.js). The plain boxes are still what you touch; they are just not drawn
      const unseen = make => { const had = group().children.length; make(); for (const o of group().children.slice(had)) o.visible = false; };
      const stand = (prop, x, y, z, ry) => { prop.position.set(x, y, z); prop.rotation.y = ry; prop.updateMatrix();
        for (const o of [...prop.children]) { o.applyMatrix4(prop.matrix); o.userData.themeDecor = true; group().add(o); } };
      let built = 0;
      const bunker = (x, z, w, d, h, doors) => { unseen(() => K.room(x, z, w, d, { h, doors })); const seed = ++built;
        for (const s of [1, -1]) DRESS.push(() => stand(window.PVP_BUNKER.build(w, d, h, doors, seed), s * x, 0, s * z, s < 0 ? Math.PI : 0)); };
      // a stack of sandbags, from the ground up to `high` above the datum (angle as for K.b)
      const bags = (x, z, w, d, high, angle = 0, from = ground(x, z) - 0.1) => { unseen(() => K.b(x, z, w, d, high, 0, angle)); const seed = ++built;
        for (const s of [1, -1]) DRESS.push(() => stand(window.PVP_BUNKER.sandbags(w, d, high - from, seed), s * x, from, s * z, angle + (s < 0 ? Math.PI : 0))); };
      for (const s of [1, -1]) DRESS.push(() => stand(window.PVP_BUNKER.sandbags(34, 1.1, .75, 9 + s), 0, 5.8, s * 198, 0));      // along the top of the screens before the pads
      // the middle of the valley: a broken checkpoint either side of the road
      for (const [x, z, w, d] of [[-13, 7, 7, 1.2], [14, 16, 1.2, 8], [-9, 24, 4, 3], [19, -2, 5, 1.2]]) bags(x, z, w, d, top(x, z, w, d) + 2.1);
      K.poi('Middle of the valley', 6, 6, 0); claim(0, 0, 26);
      // a flag on each of the great summits, to climb for
      for (const [x, z] of [[-138, 58], [142, 128]]) { let bx = x, bz = z; for (let dx = -20; dx <= 20; dx += 4) for (let dz = -20; dz <= 20; dz += 4) if (ground(x + dx, z + dz) > ground(bx, bz)) { bx = x + dx; bz = z + dz; }
        K.flag(bx, bz, ground(bx, bz), 0x2f6dff); K.flag(-bx, -bz, ground(-bx, -bz), 0xe0343c); K.poi('Summit', bx, bz, ground(bx, bz)); }
      // villages: a ring of walk-through bunkers round a square, with sandbags in the lanes. Three, and their twins across the map
      const village = (cx, cz, name) => {
        const houses = [[-16, -12, 9, 8], [0, -17, 10, 7], [17, -11, 8, 9], [-18, 8, 8, 10], [18, 10, 10, 8], [-2, 17, 9, 8]];
        houses.forEach(([dx, dz, w, d], i) => {
          const doors = ['NSEW', 'EW', 'NS', 'SW', 'NE', 'NSE'][i % 6];
          bunker(cx + dx, cz + dz, w, d, i % 3 === 1 ? 7 : 4.5, doors);
        });
        for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 5 + r() * 12; bags(cx + Math.cos(a) * d, cz + Math.sin(a) * d, 1.6 + r() * 1.6, 1.4 + r() * 1.6, 1.2 + r() * 1.4, 0, 0); }
        bags(cx, cz, 3.2, 3.2, 1.0, 0, 0);                                                                     // an emplacement in the square
        claim(cx, cz, 30); K.poi(name, cx, cz);
      };
      village(...sites.village[0], 'The village'); village(...sites.village[1], 'The river village'); village(...sites.village[2], 'The west village');
      // farms: a field of hay bales and a barn you can walk through, two of them
      const farm = (cx, cz, name) => {
        bunker(cx, cz, 18, 11, 6, 'NS');
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = cx + 16 + j * 5, z = cz - 8 + i * 5; bags(x, z, 2.6, 1.8, 1.5, 0, 0); }
        for (let i = 0; i < 5; i++) K.b(cx - 14 + i * 3, cz + 9, 0.4, 0.4, 1.2);                              // fence posts
        claim(cx, cz, 26); K.poi(name, cx, cz);
      };
      farm(sites.farm[0][0] - 6, sites.farm[0][1], 'The farm'); farm(sites.farm[1][0] - 6, sites.farm[1][1], 'The far farm');
      // lookouts: a platform on legs with a stair up, to see down the road from
      const lookout = (x, z, name) => { K.deck(x, z, 7, 7, 6); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.b(x + sx * 3, z + sz * 3, 0.7, 0.7, 5.6); K.steps(x + 5, z - 3, 'N', 0, 6, 12, 2.6); K.b(x, z - 3.3, 7, 0.5, 7.2, 6); claim(x, z, 14); K.poi(name, x, z, 6); };
      lookout(...sites.lookout[0], 'The lookout'); lookout(...sites.lookout[1], 'The far lookout');
      // stone walls on the lower slopes: long, broken, following the land
      for (const [x0, z0, x1, z1] of [[-92, 36, -58, 62], [52, 112, 92, 104], [44, -46, 74, -78]]) {
        const n = 8; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 0.7) / n, ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0, bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
          if (!free((ax + bx) / 2, (az + bz) / 2, 3) || steepness(ground, (ax + bx) / 2, (az + bz) / 2) > 0.25) continue;   // (a wall does not climb a cliff)
          K.b((ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az), 1.6, Math.max(ground(ax, az), ground(bx, bz)) + 2.2, 0, -Math.atan2(bz - az, bx - ax)); }
        claim((x0 + x1) / 2, (z0 + z1) / 2, 26);
      }
      // woods: trunks you can hide behind, with a crown above that is only a look. Clumps of them over the whole country
      const wood = (cx, cz, rad, count) => {
        for (let i = 0; i < count; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
          if (inPad(x, z) || Math.abs(x) > HX - 6 || Math.abs(z) > HZ - 8 || !free(x, z, 3) || onRoad(x, z, 8) || ground(x, z) > 36) continue;
          const gy = ground(x, z), h = 6 + r() * 4, had = group().children.length; K.b(x, z, 0.8, 0.8, gy + h);
          for (const o of group().children.slice(had)) o.visible = false;
          for (const [px, pz] of [[x, z], [-x, -z]]) TREES.push([px, ground(px, pz), pz, 0.75 + r() * 0.45, r() < 0.2 ? 2 : r() < 0.5 ? 0 : 1]);
          taken.push([x, z, 2.4], [-x, -z, 2.4]); }
      };
      for (const [x, z, rad] of [[-110, 110, 24], [62, 185, 18], [105, 60, 24], [-70, 150, 18], [170, -55, 22], [-90, -20, 20], [45, -130, 20], [160, 190, 18], [-175, 20, 20], [95, 165, 22]]) wood(x, z, rad, 26);
      // boulders and low cover scattered over the open ground, so no run across it is free
      for (let i = 0, placed = 0; i < 2400 && placed < 110; i++) {
        const x = (r() - 0.5) * 2 * (HX - 12), z = (r() * 2 - 1) * (HZ - 10);
        if (inPad(x, z) || onRoad(x, z, 7) || !free(x, z, 9) || steepness(ground, x, z) > 0.28) continue;
        const kind = r(), w = 2 + r() * 3.4, d = 2 + r() * 3.2, h = kind < 0.6 ? 1.2 + r() * 0.5 : 2.2 + r() * 1.2;
        const gy = top(x, z, w, d), had = group().children.length, turn = r() * 3.14; K.b(x, z, w, d, gy + h, 0, turn); for (const o of group().children.slice(had)) o.visible = false;   // the box is what you touch; a rock is what you see
        const ry = h * 0.65 + (gy - ground(x, z)) * 0.5, shape = h > 2.6 ? 2 : Math.max(w, d) > 4 ? 1 : 0;
        for (const s of [1, -1]) ROCKS.push([s * x, gy + h - ry, s * z, [w * 0.6, ry * 1.12, d * 0.6], shape, turn + (s < 0 ? 3.14159 : 0)]);

        taken.push([x, z, 5], [-x, -z, 5]); placed++;
      }
      // the camps beside the pads, so the first stretch has something to run between
      for (const [x, z] of [[-26, 170], [28, 168], [-12, 150], [14, 148]]) bags(x, z, 3 + r() * 2, 2.2, top(x, z, 4, 2.2) + 1.4 + r() * 0.8);
      K.poi('Home camp', 0, 190); K.poi('The road', roadX(100), 100);
    },
    then: (K, g) => {
      g.userData.viewFar = 3000; g.userData.viewNear = 0.12;                                              // kilometres of country (and a near plane far enough out to sort it)
      const pz = HZ - 2.6; MAP_SPAWNS[ID] = { ally: { x0: -12, x1: 12, z0: pz - 0.7, z1: pz + 0.7 }, enemy: { x0: -12, x1: 12, z0: -pz - 0.7, z1: -pz + 0.7 } };   // teams start in the middle valley
      MAP_BOT_BOUNDS[ID] = { halfX: 160, halfZ: 200 };                                                    // and the bots stay in it
      g.userData.vast = true;
    },
  });
})();
