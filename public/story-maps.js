// 🏚️ AFTERMATH (a ruined city) and ∞ INFINITY (a cosmic structure), from Andy's map sheets: both large, for 5v5 and 10v10. Unlike the blank grids these have a look of their
// own -- their own surfaces, light and sky -- but they stand on the same kit as the blockouts (public/core-maps.js). What can be touched is a collider; what is only looked at
// (rubble crumbs, cracks, rebar, wheels, neon, rings, stars) is not, and nothing that looks like cover is without one.
(() => {
  'use strict';
  if (!window.PVP_CORE_KIT) return;
  const { map, poly, rect, circle } = window.PVP_CORE_KIT;

  // ── surfaces, drawn once, 4 m to a tile ──
  const seeded = n => { let s = n; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function surface(base, { speck = 0, cracks = 0, crack = 'rgba(30,32,40,.55)', seam = 0, seamInk = 'rgba(0,0,0,.18)', seed = 7 } = {}) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = seeded(seed);
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < speck; i++) { const v = r(); g.fillStyle = v < 0.5 ? 'rgba(20,22,30,' + (0.05 + r() * 0.12) + ')' : 'rgba(255,255,255,' + (0.04 + r() * 0.08) + ')'; const w = 1 + r() * (v > 0.9 ? 12 : 3); g.fillRect(r() * 256, r() * 256, w, w * (0.4 + r())); }
    g.strokeStyle = crack; g.lineWidth = 1.4;
    for (let i = 0; i < cracks; i++) { let x = r() * 256, y = r() * 256, a = r() * 6.28; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 1.5; x += Math.cos(a) * (8 + r() * 14); y += Math.sin(a) * (8 + r() * 14); g.lineTo(x, y); } g.stroke(); }
    if (seam) { g.strokeStyle = seamInk; g.lineWidth = 3; for (let k = 0; k <= 256; k += seam) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const lit = map => new THREE.MeshLambertMaterial({ map });
  const flat = color => new THREE.MeshLambertMaterial({ color });
  const glow = color => new THREE.MeshBasicMaterial({ color });
  // a box's grid laid in world metres, whatever its size
  function retile(m) {
    const gp = m.geometry && m.geometry.type === 'BoxGeometry' && m.geometry.parameters; if (!gp) return;
    const geo = m.geometry.clone(), uv = geo.attributes.uv, d = [[gp.depth, gp.height], [gp.depth, gp.height], [gp.width, gp.depth], [gp.width, gp.depth], [gp.width, gp.height], [gp.width, gp.height]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * d[f][0] / 4, uv.getY(i) * d[f][1] / 4); }
    m.geometry = geo;
  }
  const dress = (group, base, floor) => {                       // everything that has not been given a colour of its own gets the map's stone; the ground its own
    for (const m of group.children) {
      if (!m.isMesh || !m.visible || m.userData.themeDecor) continue;
      if (m.userData.floor) { m.material = floor; continue; }
      retile(m); m.material = m.userData.mat || base;
    }
  };
  // looks: a box of a given material, never a collider
  const prop = (id, mat, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.userData.themeDecor = true; m.userData.mapStatic = true; MAP_GROUPS[id].add(m); return m; };

  // ═════════════════════════════════════════════ AFTERMATH ═════════════════════════════════════════════
  // A city after the battle: two streets that cross, blocks of gutted buildings you can fight through and climb, a broken overpass across the main street, wrecks,
  // barriers and rubble. It is NOT the same from both ends (the sheet asks for that): the ends are kept even (same distance, same kind of cover in front of each).
  const city = {};
  const A = 'aftermath';
  function cityMats() {
    if (city.stone) return city;
    Object.assign(city, {
      stone: lit(surface('#9a9dab', { speck: 1500, cracks: 5, seam: 128, seed: 11 })), old: lit(surface('#7d808f', { speck: 1700, cracks: 8, seed: 23 })),
      road: lit(surface('#6a6c78', { speck: 2200, cracks: 11, crack: 'rgba(16,18,24,.8)', seed: 41 })), walk: lit(surface('#8b8e9b', { speck: 1200, cracks: 7, seam: 64, seed: 5 })),
      car: flat(0x9296a4), carDark: flat(0x2a2d38), tyre: flat(0x1d1f27), white: flat(0xd9dae2), red: flat(0xb4554f), rust: flat(0x5a4a46), paint: flat(0xc9ccd6), crack: flat(0x2a2c35), window: glow(0x3f76b8),
    });
    return city;
  }
  map(A, {
    name: 'Aftermath', big: true, spawn: 10, screenZ: 56, screenW: 27, outline: [[-52, 66], [52, 66], [52, -66], [-52, -66]], wall: 11, sky: 0x151d3a, zen: 0x0d1330, music: 'forge',
    fog: [70, 230], fx: ['dust'], snd: { wind: 0.12, ev: [['thunder', 22, 48, 0.12]] },
    desc: 'Aftermath: a ruined city. Two broken streets, gutted buildings with upper floors, a collapsed overpass, wrecks, barriers and rubble. Large: 5v5 and 10v10.',
    light: () => { mapAmbient.intensity = 0.74; mapSkyFill.intensity = 0.7; mapSkyFill.color.setHex(0xaebcea); mapSkyFill.groundColor.setHex(0x55536a); sun.intensity = 1.22; sun.color.setHex(0xdde4ff); },
    skin: group => { const M = cityMats(); dress(group, M.stone, M.road); },
    draw: K => {
      const M = cityMats(), r = seeded(1913);
      const box = (mat, x, z, w, d, top, base = 0, ang = 0) => { const m = K.one(x, z, w, d, top, base, ang); m.userData.mat = mat; return m; };
      const junk = (mat, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) => prop(A, mat, x, y, z, w, h, d, ry, rx, rz);

      // ── a gutted building: columns, broken walls with doors and windows, one or two floors left above, rubble at its feet and bent steel on top ──
      function ruin(cx, cz, w, d, floors, up = 1) {
        const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, H = 3.6, top = floors * H;
        for (const x of [x0, cx, x1]) for (const z of [z0, z1]) {
          const h = top + (floors > 1 ? 0.6 + r() * 2.4 : 0.2 + r()); if (x === cx && floors < 2) continue;
          box(M.stone, x, z, 1.1, 1.1, Math.min(13.8, h));
          for (let k = 0; k < 3; k++) junk(M.rust, x + (r() - 0.5) * 0.7, Math.min(13.8, h) + 0.45, z + (r() - 0.5) * 0.7, 0.06, 0.9 + r() * 0.6, 0.06, 0, (r() - 0.5) * 0.6, (r() - 0.5) * 0.6);
        }
        // ground floor: each side in three bays -- an opening, a window or a wall; the middle of every side is a way in
        const sides = [[x0, z0, x1, z0], [x0, z1, x1, z1], [x0, z0, x0, z1], [x1, z0, x1, z1]];
        sides.forEach(([ax, az, bx, bz], si) => {
          const along = az === bz, len = along ? bx - ax : bz - az, bay = (len - 1.1) / 3;
          for (let i = 0; i < 3; i++) {
            const mid = (along ? ax : az) + 0.55 + bay * (i + 0.5), x = along ? mid : ax, z = along ? az : mid, ww = along ? bay : 0.6, dd = along ? 0.6 : bay;
            const kind = i === 1 ? 'open' : (r() < 0.5 ? 'window' : r() < 0.6 ? 'wall' : 'stub');
            if (kind === 'wall') box(M.old, x, z, ww, dd, H - 0.4);
            else if (kind === 'window') { box(M.old, x, z, ww, dd, 1.15); box(M.old, x, z, ww, dd, H - 0.4, 2.7); }
            else if (kind === 'stub') box(M.old, x, z, ww, dd, 0.5 + r() * 0.8);
          }
        });
        if (floors < 2) return;
        // the first floor: all of it but the well the fallen slab climbs through (against the east side, climbing north or south)
        const sx1 = x1 - 0.7, sx0 = sx1 - 3, foot = up > 0 ? z0 + 1.7 : z1 - 1.7, head = foot + up * 6.6;
        box(M.stone, (x0 + sx0) / 2, cz, sx0 - x0, d, H, H - 0.4);
        const land0 = up > 0 ? head : z0, land1 = up > 0 ? z1 : head; if (land1 - land0 > 0.4) box(M.stone, (sx0 + x1) / 2, (land0 + land1) / 2, x1 - sx0, land1 - land0, H, H - 0.4);
        K.slope((sx0 + sx1) / 2, foot, up > 0 ? 'N' : 'S', H, 6.6, 2.9);
        // upstairs: waist-high remains round the edge, a few standing pieces with holes where windows were
        sides.forEach(([ax, az, bx, bz]) => {
          const along = az === bz, len = along ? bx - ax : bz - az, bay = (len - 1.1) / 3;
          for (let i = 0; i < 3; i++) {
            const mid = (along ? ax : az) + 0.55 + bay * (i + 0.5), x = along ? mid : ax, z = along ? az : mid, ww = along ? bay : 0.5, dd = along ? 0.5 : bay, v = r();
            if (v < 0.34) box(M.old, x, z, ww, dd, H + 0.95, H);
            else if (v < 0.55) { box(M.old, x, z, ww, dd, H + 1.1, H); box(M.old, x, z, ww, dd, H + 3, H + 2.45); }
          }
        });
        if (floors < 3) return;
        // what is left of the second floor: the far part, up a short flight
        const fx = x0 + 2.2, start = cz - 4.2;
        K.flight(fx, start, 'N', H, 2 * H, 4.4, 2.8);
        box(M.stone, (x0 + cx + 1) / 2, (start + 4.4 + z1) / 2, cx + 1 - x0, z1 - start - 4.4, 2 * H, 2 * H - 0.4);
        box(M.old, x0, cz + d / 4 + 1, 0.5, d / 3, 2 * H + 1, 2 * H); box(M.old, x0 + 2.4, z1, 3.4, 0.5, 2 * H + 1.7, 2 * H);
        // and on up, past where anyone can get: the bare frame of the floors that were (looks)
        for (const x of [x0, cx, x1]) for (const z of [z0, z1]) if (!(x === x1 && z === z1)) { const h = 15.5 + r() * 6; junk(M.stone, x, (14.2 + h) / 2, z, 1.1, h - 14.2, 1.1); junk(M.rust, x, h + 0.5, z, 0.07, 1.1, 0.07, 0, 0.3); }
        junk(M.stone, cx, 14.4, z0, w + 1.1, 0.45, 1.2); junk(M.stone, x0, 14.4, cz, 1.2, 0.45, d + 1.1); junk(M.old, x0 + 2.8, 16.1, z0, 4.4, 3, 0.4); junk(M.old, x0, 16.4, z1 - 3.2, 0.4, 3.6, 4.6);
        junk(M.stone, x0 + w * 0.24, 17.9, z0 + d * 0.24, w * 0.48, 0.4, d * 0.48, 0, 0.07, -0.05);
        // a last slab hanging crooked high up (looks)
        junk(M.stone, cx + 2, 11.3, cz + 1, w * 0.45, 0.35, d * 0.4, 0.1, 0.16, -0.12);
      }
      ruin(-37, 39, 16, 20, 3, 1); ruin(-19, 38, 12, 14, 2, -1);
      ruin(22, 40, 15, 17, 2, 1); ruin(40.5, 40, 13, 16, 3, -1);
      ruin(-36, -34, 17, 21, 3, -1); ruin(-17.5, -44, 11, 13, 2, 1);
      ruin(23, -27, 15, 18, 3, 1); ruin(41, -45, 13, 15, 2, -1); ruin(19, -47, 9, 10, 1);
      ruin(-43, -52.5, 10, 8, 1);

      // fallen slabs from the streets up into the first floors
      K.slope(-6.2, 36, 'W', 3.6, 6.8, 4); K.slope(7.6, 43.4, 'E', 3.6, 6.9, 3.8);
      K.slope(8.6, -22, 'E', 3.6, 6.9, 4.2); K.slope(-31, -16.8, 'S', 3.6, 6.7, 4);

      // ── the overpass across the main street: the west run stands, its end has come down into a ramp, the east run stands alone ──
      const O = 5, oz = 20;
      box(M.stone, -25.5, oz, 43, 7, O, O - 0.7); box(M.stone, 31, oz, 30, 7, O, O - 0.7);
      K.slope(7.6, oz, 'W', O, 11.6, 6.4);
      for (const x of [-43, -33, -22, -10, 19, 30, 43]) for (const s of [-1, 1]) box(M.old, x, oz + s * 2.6, 1.2, 1.2, O - 0.7);
      for (const [x, len, s] of [[-40, 9, -1], [-27, 6, 1], [-15, 8, -1], [-31, 7, -1], [24, 7, 1], [38, 8, -1], [22, 4, -1]]) box(M.old, x, oz + s * 3.3, len, 0.4, O + 0.95, O);
      K.slope(-42, 7.2, 'N', O, 9.3, 4.2);                                            // up at the west end
      K.flight(42, 30.8, 'S', 0, O, 7.3, 3.2);                                        // and the stairs at the east
      for (let i = 0; i < 9; i++) junk(M.stone, -3 + r() * 3, 3.8 - r() * 1.6, oz - 3 + r() * 6, 0.4 + r() * 1.3, 0.3 + r() * 0.4, 0.4 + r() * 1.1, r() * 3, r(), r());
      for (let i = 0; i < 12; i++) junk(M.rust, -4 + r() * 1.5, 4.5 - r() * 0.6, oz - 3.2 + i * 0.58, 1.1 + r(), 0.06, 0.06, 0, 0, -0.2 - r() * 0.8);

      // ── wrecks, barriers, rubble, lamp posts ──
      function car(x, z, a) {
        box(M.car, x, z, 4.5, 2.05, 1.15, 0.28, a); box(M.car, x - Math.cos(a) * 0.35, z + Math.sin(a) * 0.35, 2.3, 1.92, 2.0, 1.15, a);
        const c = Math.cos(a), s = -Math.sin(a), at = (u, v) => [x + c * u - s * v, z + s * u + c * v];
        for (const [u, v] of [[1.5, 1.02], [-1.5, 1.02], [1.5, -1.02], [-1.5, -1.02]]) { const [px, pz] = at(u, v); junk(M.tyre, px, 0.38, pz, 0.78, 0.76, 0.28, a); }
        for (const v of [0.97, -0.97]) for (const u of [0.15, -0.85]) { const [px, pz] = at(u, v); junk(M.carDark, px, 1.6, pz, 0.85, 0.55, 0.05, a); }
        for (const u of [0.82, -1.52]) { const [px, pz] = at(u, 0); junk(M.carDark, px, 1.6, pz, 0.05, 0.55, 1.65, a); }
      }
      function barrier(x, z, a) {
        box(M.white, x, z, 3.2, 0.72, 1.15, 0, a);
        const c = Math.cos(a), s = -Math.sin(a);
        for (const u of [-1.05, 0.05, 1.15]) junk(M.red, x + c * u, 0.66, z + s * u, 0.42, 0.88, 0.75, a, 0, -0.35);
      }
      function rubble(x, z, s) {
        box(M.old, x, z, s, s * 0.8, s * 0.55, 0, r() * 3); box(M.stone, x + s * 0.42, z - s * 0.3, s * 0.6, s * 0.55, s * 0.34, 0, r() * 3);
        for (let i = 0; i < 7; i++) { const a = r() * 6.28, q = s * (0.55 + r() * 0.8), w = 0.18 + r() * 0.55; junk(r() < 0.5 ? M.old : M.stone, x + Math.cos(a) * q, 0.06 + r() * 0.14, z + Math.sin(a) * q, w, w * 0.4, w * (0.5 + r() * 0.6), r() * 3, (r() - 0.5) * 0.7, (r() - 0.5) * 0.7); }
      }
      function lamp(x, z, lean, a) { box(M.rust, x, z, 0.4, 0.4, 2.6); junk(M.rust, x + Math.cos(a) * lean * 3, 5, z + Math.sin(a) * lean * 3, 0.22, 5.4, 0.22, 0, Math.sin(a) * lean, -Math.cos(a) * lean); junk(M.rust, x + Math.cos(a) * lean * 6.6, 7.45, z + Math.sin(a) * lean * 6.6, 1.7, 0.2, 0.3, -a); }
      car(-5.4, 42.4, 1.35); car(5.8, 28.6, 1.8); car(-3.8, 8.8, 0.5); car(4.6, -13.4, 1.5); car(-6.2, -31, 1.75); car(3.2, -45, 1.2); car(24, 2.8, 0.2); car(-27, -3.4, -0.25); car(41, -5, 1.2); car(-45, 4.2, 0.3);
      barrier(2.4, 47.6, 0.1); barrier(-6.6, 29.4, -0.35); barrier(6.4, 8.8, 0.55); barrier(-2.2, -6.4, -0.15); barrier(-5.6, -19.4, 0.4); barrier(5.4, -33.6, -0.3); barrier(-2.8, -48.2, 0.05);
      barrier(15.8, -4.6, 1.45); barrier(-16.4, 4.8, 1.7); barrier(33.4, 4, 1.35); barrier(-36, -4.4, 1.55);
      for (const [x, z, s] of [[8.6, 52, 2.8], [-8.8, 50, 2.2], [-9.4, 19.6, 3], [9.6, 33.5, 2.4], [0.6, 33.6, 1.7], [8.8, -3.5, 2.6], [-9.2, -9.6, 2.2], [1.4, -23, 2.4], [-9, -52, 3], [9.4, -52.4, 2.4],
        [14.6, 12.4, 2.8], [-15.4, 12, 3.2], [29, 10.6, 2.2], [-30, 27.8, 2.4], [46.4, 8.6, 2.8], [-47, -10, 2.6], [20, -10.8, 2.6], [-17, -14, 2.2], [36, -16, 3], [47, -27, 2.2], [31.4, -46, 2.4], [-27.6, -50, 2],
        [13, 28.4, 1.8], [-47.4, 54, 2.6], [47.6, 54.4, 2.4], [30, 56, 1.8], [-24, 55, 2], [-33, 10, 1.6], [24, -58, 2.2], [-31, -60, 1.8]]) rubble(x, z, s);
      // a few lone walls in the open lots
      box(M.old, 26, 10, 7, 0.6, 2.6); box(M.old, 29.2, 11.8, 0.6, 4, 1.5); box(M.old, -24, -11.4, 8, 0.6, 1.3); box(M.old, -20.4, -12.8, 0.6, 3.4, 2.8); box(M.old, 35, -33, 0.6, 6, 2.2); box(M.old, -31, 52, 6, 0.6, 1.5);
      lamp(-10.6, 30, 0.2, 0.1); lamp(10.6, 14, 0.34, 2.9); lamp(-10.6, -26, 0.12, -0.4); lamp(10.6, -41, 0.42, 3.5); lamp(18, 8.4, 0.25, -1.7); lamp(-22, -7.6, 0.18, 1.5);

      // ── the ground: pavements along the streets, the broken centre lines, cracks and crumbs ──
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { junk(M.walk, sx * 31.2, 0.012, sz * 33.5, 41.4, 0.02, 49); junk(M.stone, sx * 10.35, 0.05, sz * 33.5, 0.3, 0.1, 49); junk(M.stone, sx * 31.2, 0.05, sz * 8.85, 41.4, 0.1, 0.3); }
      for (let z = -62; z <= 62; z += 5) if (Math.abs(z) > 9 && r() < 0.85) junk(M.paint, 0, 0.014, z, 0.18, 0.012, 2.4, (r() - 0.5) * 0.06);
      for (let x = -48; x <= 48; x += 5) if (Math.abs(x) > 11 && r() < 0.8) junk(M.paint, x, 0.016, 0, 2.4, 0.012, 0.18, (r() - 0.5) * 0.06);
      for (let k = 0; k < 7; k++) { junk(M.paint, -7.5 + k * 2.5, 0.018, 10.6, 1.1, 0.012, 2.4); junk(M.paint, -7.5 + k * 2.5, 0.018, -10.6, 1.1, 0.012, 2.4); }
      for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 100, z = (r() - 0.5) * 126; junk(M.crack, x, 0.02, z, 0.6 + r() * 2.6, 0.012, 0.05 + r() * 0.06, r() * 3.14); }
      for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 102, z = (r() - 0.5) * 128, w = 0.08 + r() * 0.28; junk(r() < 0.5 ? M.old : M.stone, x, w * 0.2, z, w, w * 0.45, w * (0.6 + r()), r() * 3, (r() - 0.5) * 0.5, (r() - 0.5) * 0.5); }
      // ── the walls that hem the streets in, read as the fronts of more gutted buildings: ledges, piers, window holes and a broken skyline (flat on the wall) ──
      const front = (len, at) => {                       // at(u, v, out) -> [x, y, z, along-is-x]
        for (let u = -len / 2 + 2.2; u < len / 2 - 1.5; u += 4.3) {
          for (const y of [2, 5.6, 9.1]) if (r() < 0.82) { const [x, yy, z, ax] = at(u, y, 0.04); junk(r() < 0.07 ? M.window : M.tyre, x, yy, z, ax ? 1.7 : 0.08, 1.9, ax ? 0.08 : 1.7); }
          { const [x, yy, z, ax] = at(u + 2.15, 5.5, 0.14); junk(M.stone, x, yy, z, ax ? 0.55 : 0.28, 11, ax ? 0.28 : 0.55); }
          if (r() < 0.75) { const h = 0.8 + r() * 4, [x, yy, z, ax] = at(u, 11 + h / 2, -0.4); junk(M.old, x, yy, z, ax ? 1.4 + r() * 2.6 : 0.9, h, ax ? 0.9 : 1.4 + r() * 2.6); }
        }
        for (const y of [3.75, 7.35]) { const [x, yy, z, ax] = at(0, y, 0.2); junk(M.stone, x, yy, z, ax ? len : 0.4, 0.34, ax ? 0.4 : len); }
      };
      for (const s of [-1, 1]) { front(130, (u, v, o) => [s * (51.38 - o), v, u, false]); front(102, (u, v, o) => [u, v, s * (65.38 - o), true]); }

      // ── the city beyond the walls: gutted towers against the night, a few windows still catching light ──
      const tower = (x, z, w, d, h) => {
        junk(M.old, x, h * 0.36, z, w, h * 0.72, d);
        for (const sx of [-1, 0, 1]) junk(M.stone, x + sx * w * 0.44, h * 0.5 + (sx ? 0 : -2), z, w * 0.12, h + (r() - 0.6) * 5, d * 1.04);
        for (let y = 4; y < h * 0.72; y += 3.6) { junk(M.stone, x, y, z, w * 1.06, 0.4, d * 1.06); for (let k = -1; k <= 1; k += 2) if (r() < 0.55) { const inward = Math.abs(x) > 52 ? [x - Math.sign(x) * (w / 2 + 0.06), y + 1.6, z + k * d * 0.22, 0.1, 1.6, d * 0.2] : [x + k * w * 0.22, y + 1.6, z - Math.sign(z) * (d / 2 + 0.06), w * 0.2, 1.6, 0.1]; junk(r() < 0.12 ? M.window : M.tyre, ...inward); } }
        junk(M.stone, x + w * 0.2, h * 0.78, z, w * 0.5, 0.5, d, 0, 0, -0.25);
      };
      for (let z = -58; z <= 58; z += 17) for (const s of [-1, 1]) tower(s * (60 + r() * 6), z + (r() - 0.5) * 4, 10, 12, 14 + r() * 16);
      for (let x = -45; x <= 45; x += 15) for (const s of [-1, 1]) if (Math.abs(x) > 8) tower(x + (r() - 0.5) * 3, s * (74 + r() * 6), 11, 10, 13 + r() * 18);
      for (const s of [-1, 1]) tower(s * 4, s * 112, 12, 10, 22);

      K.mark('Main crossing', 2.6, 1.4); K.mark('Overpass west', -18, 20, 5); K.mark('Overpass east', 28, 20, 5); K.mark('Under the overpass', -16.5, 20);
      K.mark('North-west block, first floor', -41, 33, 3.6); K.mark('North-west block, top floor', -42, 45, 7.2); K.mark('North-east block, first floor', 18, 38, 3.6);
      K.mark('South-west block, top floor', -41, -28, 7.2); K.mark('South-east block, first floor', 19, -30, 3.6); K.mark('South street', 0, -40);
    },
  });

  // ═════════════════════════════════════════════ INFINITY ═════════════════════════════════════════════
  // A structure adrift in space, the same from every end: a core with its portal inside an eight-sided ring, four arms to four platforms, arcs of walkway flanking
  // between them, and a cross of bridges 4 m up to the core. Everything else is the drop. A fall is instant death.
  const space = {};
  const N = 'infinity';
  function spaceMats() {
    if (space.stone) return space;
    Object.assign(space, {
      stone: lit(surface('#c7c4ee', { speck: 380, seam: 128, seamInk: 'rgba(74,62,140,.4)', seed: 3 })), floor: lit(surface('#d3d1f4', { speck: 320, seam: 128, seamInk: 'rgba(90,80,170,.45)', seed: 9 })),
      deep: flat(0x6a62a8), blue: glow(0x59c9ff), pink: glow(0xc86bff), white: glow(0xf3eeff), ring: lit(surface('#aaa6dc', { speck: 200, seam: 64, seamInk: 'rgba(50,40,110,.45)', seed: 21 })),
    });
    return space;
  }
  const sector = (a0, a1, r0, r1, n = 14) => { const p = [], rad = Math.PI / 180; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * rad; p.push([+(Math.cos(a) * r1).toFixed(3), +(Math.sin(a) * r1).toFixed(3)]); } for (let i = n; i >= 0; i--) { const a = (a0 + (a1 - a0) * i / n) * rad; p.push([+(Math.cos(a) * r0).toFixed(3), +(Math.sin(a) * r0).toFixed(3)]); } return poly(p); };
  const octagon = R => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * Math.PI / 4; return [+(Math.cos(a) * R).toFixed(3), +(Math.sin(a) * R).toFixed(3)]; });
  map(N, {
    name: 'Infinity', big: true, spawn: 8, screenZ: 52.4, screenW: 18.4, sky: 0x160d3a, zen: 0x0b0724, music: 'neon', fog: [110, 330], snd: { hum: [52, 0.03], wind: 0.05 },
    desc: 'Infinity: a structure adrift in space. A portal core inside an eight-sided ring, four arms, curved flanking walkways and bridges above the middle. Large: 5v5 and 10v10. A fall is instant death.',
    light: () => { mapAmbient.intensity = 0.7; mapSkyFill.intensity = 0.66; mapSkyFill.color.setHex(0xe2dcff); mapSkyFill.groundColor.setHex(0x7650c0); sun.intensity = 0.92; sun.color.setHex(0xefe8ff); },
    skin: group => { const M = spaceMats(); dress(group, M.stone, M.floor); },
    mid: [poly(octagon(23), [octagon(15.5)]), rect(-8.5, 8.5, -8.5, 8.5)],
    half: [
      rect(-2.6, 2.6, 8, 16), rect(8, 16, -2.6, 2.6),                                          // spokes from the core to the ring
      rect(-4, 4, 20.5, 45), rect(20.5, 41, -4, 4),                                            // the four arms
      rect(-12, 12, 44, 62), rect(40, 56, -9, 9),                                              // the platforms at their ends
      sector(23, 67, 33, 38.4), sector(113, 157, 33, 38.4),                                    // the flanking arcs
      rect(3.6, 16, 30, 35.6), rect(30, 35.6, 3.6, 16), rect(-16, -3.6, 30, 35.6), rect(-35.6, -30, 3.6, 16),   // and their links to the arms
    ],
    draw: K => {
      const M = spaceMats(), r = seeded(808);
      const junk = (mat, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) => prop(N, mat, x, y, z, w, h, d, ry, rx, rz);
      const both = (mat, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) => { junk(mat, x, y, z, w, h, d, ry, rx, rz); junk(mat, -x, y, -z, w, h, d, ry + Math.PI, rx, rz); };
      // the upper cross: a platform over the core, bridges out to the arms, ramps down to them
      K.one(0, 0, 10, 10, 4, 3.4);
      K.ramp(0, 32.6, 'S', 4, 8.6, 4); K.deck(0, 14.4, 4, 19.2, 4);
      K.ramp(32.6, 0, 'W', 4, 8.6, 4); K.deck(14.4, 0, 19.2, 4, 4);
      // the infinity core: two great frames, front and back, joined over the top
      for (const z of [3.2, -3.2]) { for (const x of [6.1, -6.1]) K.one(x, z, 1.3, 1.2, 12.4); K.one(0, z, 13.5, 1.2, 13.8, 12.4); }
      for (const x of [6.1, -6.1]) { K.lookOne(x, 0, 1.3, 5.2, 13.8, 12.4); }
      for (const s of [1, -1]) { for (const x of [5.38, -5.38]) junk(M.blue, x, 6.6, s * 3.84, 0.16, 11.2, 0.1); junk(M.blue, 0, 12.25, s * 3.84, 10.9, 0.16, 0.1); junk(M.pink, 0, 13.9, s * 3.2, 13.5, 0.14, 0.14); }
      // ∞, glowing in the frame, and a vast one in the sky off either side
      const lemniscate = (a, mat, y, z, thick, seg = 120) => { const pts = []; for (let i = 0; i < seg; i++) { const t = i / seg * Math.PI * 2, k = 1 + Math.sin(t) * Math.sin(t); pts.push(new THREE.Vector3(a * Math.cos(t) / k, y + a * Math.sin(t) * Math.cos(t) / k, z)); }
        const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), seg, thick, 8, true), mat); m.userData.themeDecor = true; MAP_GROUPS[N].add(m); return m; };
      lemniscate(4.2, M.white, 9.2, 0, 0.18);
      for (const s of [1, -1]) { lemniscate(36, M.pink, 46, s * 128, 0.9); lemniscate(36, M.blue, 46, s * 128.6, 0.34); lemniscate(39, M.pink, 46, s * 129.4, 0.12); }
      // gates on the side platforms
      for (const z of [4.6, -4.6]) K.b(52.4, z, 1.4, 1.4, 7.4); K.b(52.4, 0, 1.4, 10.6, 8.8, 7.4);
      for (const s of [1, -1]) { for (const z of [3.84, -3.84]) junk(M.pink, s * 51.64, 3.7, z, 0.1, 7.2, 0.14); junk(M.pink, s * 51.64, 7.3, 0, 0.1, 0.14, 7.8); }
      // gates on the arcs
      for (const [x, z] of [[24.9, 24.9], [-24.9, 24.9]]) { const a = Math.atan2(z, x), ux = Math.cos(a), uz = Math.sin(a), px = -uz, pz = ux;
        for (const s of [-1, 1]) K.b(x + ux * s * 2.2, z + uz * s * 2.2, 0.9, 0.9, 5.2); K.b(x, z, 5.4, 0.9, 6.2, 5.2, -a); }
      // cover: platforms, arms, ring, core floor, arcs
      K.b(-5.4, 46.6, 2.6, 1.8, 1.4); K.b(6.4, 47.4, 2, 2, 2.6); K.b(10.2, 55.4, 2.4, 2.4, 1.4); K.b(-10.2, 55.2, 2, 3, 2.4);
      K.b(-2.2, 38.4, 1.6, 1.6, 1.4); K.b(2.4, 41.6, 1.4, 1.4, 1.2);
      K.b(43.4, 5.8, 2.2, 2.2, 2.6); K.b(45.2, -5.6, 3, 1.8, 1.4); K.b(53.4, 6.9, 2, 2, 1.4); K.b(38.4, -2.2, 1.6, 1.6, 1.4); K.b(49, 0, 1.6, 3.4, 1.4);
      for (const [x, z] of [[13.6, 13.6], [-13.6, 13.6]]) K.b(x, z, 2.6, 2.6, 2.6, 0, Math.PI / 4);
      K.b(6.6, 6.6, 1.8, 1.8, 1.4); K.b(-6.6, 6.6, 1.8, 1.8, 2.4); K.b(-2.4, 19.2, 2.2, 1.4, 1.4); K.b(19.2, 2.4, 1.4, 2.2, 1.4);
      K.b(14.2, 32.8, 2, 2, 1.5); K.b(-18.4, 30.6, 2, 2, 1.5, 0, 0.55); K.b(32.8, 14.2, 2, 2, 1.5);
      K.b(3.4, 3.4, 1.4, 1.4, 5.3, 4); K.b(-3.4, 3.4, 1.2, 1.2, 5, 4);
      // neon along the edges
      const edge = (mat, ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az), a = -Math.atan2(bz - az, bx - ax); both(mat, (ax + bx) / 2, -0.28, (az + bz) / 2, l, 0.16, 0.12, a); };
      for (const s of [1, -1]) { edge(M.blue, s * 4.08, 23.4, s * 4.08, 30); edge(M.blue, s * 4.08, 35.6, s * 4.08, 44); edge(M.pink, s * 12.08, 44, s * 12.08, 62); edge(M.pink, 23.4, s * 4.08, 30, s * 4.08); edge(M.pink, 35.6, s * 4.08, 40, s * 4.08); edge(M.blue, 40, s * 9.08, 56, s * 9.08); edge(M.blue, s * 2.08, 8.6, s * 2.08, 20); }
      edge(M.pink, -12, 62.08, 12, 62.08); edge(M.blue, 56.08, -9, 56.08, 9); edge(M.blue, 4, 43.92, 12, 43.92); edge(M.blue, -12, 43.92, -4, 43.92);
      const o = octagon(23.06); for (let i = 0; i < 4; i++) edge(i % 2 ? M.pink : M.blue, o[i][0], o[i][1], o[i + 1][0], o[i + 1][1]);
      for (const [a0, a1] of [[23, 67], [113, 157]]) for (let i = 0; i < 10; i++) { const a = (a0 + (a1 - a0) * i / 10) * Math.PI / 180, b = (a0 + (a1 - a0) * (i + 1) / 10) * Math.PI / 180; edge(a0 < 90 ? M.pink : M.blue, Math.cos(a) * 38.5, Math.sin(a) * 38.5, Math.cos(b) * 38.5, Math.sin(b) * 38.5); }
      for (const s of [-1, 1]) { edge(M.white, s * 1.98, 5.2, s * 1.98, 24); }
      // the pylons under it all, each with a seam of light
      const pylon = (x, z, w, mat) => { both(M.stone, x, -16, z, w, 29.6, w); both(M.deep, x, -31.6, z, w * 0.7, 2, w * 0.7); for (const [dx, dz] of [[w / 2 + 0.03, 0], [-w / 2 - 0.03, 0], [0, w / 2 + 0.03], [0, -w / 2 - 0.03]]) both(mat, x + dx, -13, z + dz, dx ? 0.06 : 0.22, 20, dz ? 0.06 : 0.22); };
      pylon(0, 53, 6, M.blue); pylon(48, 0, 5, M.pink); pylon(0, 30, 2.4, M.pink); pylon(31, 0, 2.4, M.blue); pylon(13.5, 13.5, 2.6, M.blue); pylon(-13.5, 13.5, 2.6, M.pink); pylon(25, 25, 2.8, M.pink); pylon(-25, 25, 2.8, M.blue);
      junk(M.stone, 0, -19, 0, 8, 35.6, 8); for (const s of [-1, 1]) { junk(M.pink, s * 4.04, -12, 0, 0.08, 20, 0.5); junk(M.blue, 0, -12, s * 4.04, 0.5, 20, 0.08); }
      // great rings hanging round the arena, blocks adrift, and the stars
      const hoop = (R, t, x, y, z, rx, ry, mat, arc = Math.PI * 2) => { const m = new THREE.Mesh(new THREE.TorusGeometry(R, t, 8, 72, arc), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.userData.themeDecor = true; MAP_GROUPS[N].add(m); return m; };
      for (const s of [1, -1]) { hoop(34, 2.2, s * -74, 18, s * 34, 0.25, s * 1.0, M.ring); hoop(34.4, 0.22, s * -73, 18, s * 33, 0.25, s * 1.0, M.blue); hoop(25, 1.5, s * 66, 30, s * 58, 1.15, s * -0.5, M.ring); hoop(25, 0.18, s * 66, 31.8, s * 58, 1.15, s * -0.5, M.pink);
        hoop(52, 1.1, s * 30, -26, s * -40, Math.PI / 2 + 0.2, 0, M.ring, Math.PI * 1.4); }
      for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = 58 + r() * 55, y = (r() - 0.45) * 50, w = 1 + r() * 4.5; both(M.stone, Math.cos(a) * d, y, Math.sin(a) * d, w, w * (0.6 + r() * 0.7), w * (0.6 + r() * 0.6), r() * 3, (r() - 0.5) * 0.6, (r() - 0.5) * 0.6); if (r() < 0.3) both(r() < 0.5 ? M.blue : M.pink, Math.cos(a) * d, y - w * 0.55, Math.sin(a) * d, w * 0.7, 0.12, 0.12, r() * 3); }
      for (const [n, size, color] of [[900, 0.55, 0xffffff], [260, 1.1, 0xb9a6ff], [150, 1.5, 0x78d4ff]]) {
        const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = r() * 6.2832, h = r() * 2 - 1, q = Math.sqrt(1 - h * h), R = 150 + r() * 35; p.set([Math.cos(a) * q * R, h * R, Math.sin(a) * q * R], i * 3); }
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
        const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, fog: false, sizeAttenuation: true })); stars.userData.themeDecor = true; MAP_GROUPS[N].add(stars);
      }
      K.poi('Core floor', 5, -6.4); K.poi('The ring', 17, 8.5); K.poi('Upper core', 2, 0, 4); K.poi('Upper bridge', 0, 14, 4); K.poi('North arm', 3, 28); K.poi('North platform', 0, 47);
      K.poi('Side platform', 46, 0); K.poi('Flanking arc', 25.4, 25.4); K.poi('Flanking arc west', -25.4, 25.4); K.poi('Arc link', 9, 32.8);
    },
  });
})();
