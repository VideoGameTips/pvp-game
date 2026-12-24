// 🗺️ WHAT ONLY THE OLD MAPS WEAR (see old-maps.js, which comes right after this file). None of it is part of the page: game.js fetches it
// together with the first old map. A theme's colours, props and buildings, the details of each place, the ground past the walls, the
// gimmicks and what lies about, cover that breaks, scenery on the horizon, stains by theme.
//   themeOldMap(id)     the theme, straight after the boxes of the map          upgradeOldMap(id)     the rest, the first time it is played

// 1) Colours: every concept box takes its theme's palette.
function themeRecolorMap(name) {
  const th = MAP_THEMES[name], group = MAP_GROUPS[name];
  noteMapBoxes(name);
  if (th.keep) return;
  const half = (MAP_BOUNDS[name] ? MAP_BOUNDS[name].halfX : 80);
  for (const m of group.children.slice()) {
    if (!m.isMesh && m.type !== 'GridHelper') continue;
    if (m.type === 'GridHelper') {
      group.remove(m);
      const gr = new THREE.GridHelper(half * 2, half, th.gr, th.gr); gr.position.y = 0.012; group.add(gr);
      continue;
    }
    const mat = m.material; if (!mat || !mat.color) continue;
    const g = m.geometry, orig = mat.color.getHex();
    if (g.type === 'PlaneGeometry') { mat.color.setHex(th.g); continue; }
    if (orig === 0xffd76a || orig === 0xffcc33) { mat.color.setHex(th.t); continue; }
    if (orig === 0xe9cfa6) { mat.color.setHex(_thShade(th.d, 0.92)); continue; }
    if (orig === 0xf3e3c6) { mat.color.setHex(_thShade(th.d, 1.08)); continue; }
    if (orig === 0xe9f2ff) { mat.color.setHex(0x3f76b8); continue; }
    if (orig === 0xffeeee) { mat.color.setHex(0xb84a4a); continue; }
    const cls = m.userData.thCls;
    if (!cls) continue;
    const alt = ((Math.round(m.position.x / 5) + Math.round(m.position.z / 5)) & 1) === 1;
    if (cls === 'perimeter') mat.color.setHex(_thShade(th.w, 0.82));
    else if (cls === 'wall') mat.color.setHex(alt ? th.w2 : th.w);
    else if (cls === 'cover') mat.color.setHex(alt ? _thShade(th.c, 1.12) : th.c);
    else if (cls === 'deck' || cls === 'floor') mat.color.setHex(_thShade(th.d, alt ? 0.94 : 1.0));
    else if (cls === 'roof') mat.color.setHex(_thShade(th.w, 0.7));
  }
}
// 2) Props: solid pieces in the open, from the theme's list, where there is room.
const _TH_PROPS = {
  crates:    { r: 4.2, parts: [[0, 1.1, 0, 2.2, 2.2, 2.2, 0, 'wood'], [0.2, 3.0, -0.1, 1.6, 1.6, 1.6, 0.4, 'wood2'], [3.0, 0.8, 1.0, 1.6, 1.6, 1.6, 0.2, 'wood']] },
  barrels:   { r: 2.6, parts: [[0, 0.8, 0, 1.2, 1.6, 1.2, 0, 'drum'], [1.5, 0.8, 0.5, 1.2, 1.6, 1.2, 0.3, 'drum2'], [0.5, 0.8, 1.6, 1.2, 1.6, 1.2, 0, 'drum']] },
  cars:      { r: 3.6, parts: [[0, 0.6, 0, 2.3, 1.2, 4.6, 0, 'a'], [0, 1.5, -0.2, 2.0, 0.9, 2.6, 0, 'dark']] },
  sandbags:  { r: 3.2, parts: [[0, 0.65, 0, 5.6, 1.3, 1.4, 0, 'sand'], [0.4, 1.55, 0, 4.2, 0.8, 1.2, 0, 'sand2']] },
  trees:     { r: 3.2, parts: [[0, 3.2, 0, 1.3, 6.4, 1.3, 0, 'bark'], [0, 7.4, 0, 4.8, 3.0, 4.8, 0, 'leaf'], [0, 9.3, 0, 3.0, 1.8, 3.0, 0, 'leaf2']] },
  rocks:     { r: 3.2, parts: [[0, 1.2, 0, 3.6, 2.4, 3.0, 0.4, 'rock'], [2.4, 0.8, 1.0, 2.0, 1.6, 2.2, 0.9, 'rock2']] },
  logs:      { r: 3.8, parts: [[0, 0.6, 0, 6.4, 1.2, 1.2, 0, 'bark'], [0.4, 1.6, 0.2, 5.0, 0.9, 1.1, 0.1, 'bark']] },
  pyramids:  { r: 4.6, parts: [[0, 0.5, 0, 7, 1, 7, 0, 'stone'], [0, 1.5, 0, 5, 1, 5, 0, 'stone'], [0, 2.5, 0, 3, 1, 3, 0, 'stone2']] },
  iceblocks: { r: 3.4, parts: [[0, 2.0, 0, 3.2, 4.0, 3.0, 0.3, 'ice'], [2.4, 1.2, 1.2, 2.2, 2.4, 2.0, 0.8, 'ice2']] },
  pods:      { r: 3.8, parts: [[0, 1.3, 0, 2.6, 2.6, 4.8, 0, 'pod'], [0, 2.9, 0, 1.2, 0.6, 2.0, 0, 'glass']] },
  pylons:    { r: 1.8, parts: [[0, 3.0, 0, 1.4, 6.0, 1.4, 0, 'pylon'], [0, 6.3, 0, 2.2, 0.6, 2.2, 0, 'a']] },
  cones:     { r: 2.6, parts: [[0, 1.0, 0, 1.5, 2.0, 1.5, 0, 'orange'], [2.0, 1.0, 0.6, 1.5, 2.0, 1.5, 0, 'orange'], [0.6, 1.0, 2.0, 1.5, 2.0, 1.5, 0, 'orange']] },
};
function _thPropColor(key, th) {
  switch (key) {
    case 'wood': return 0x8a6a3a; case 'wood2': return 0x7a5a30; case 'drum': return _thShade(th.a, 0.8); case 'drum2': return 0x5a5f66;
    case 'a': return th.a; case 'dark': return _thShade(th.w2, 0.5); case 'sand': return 0xb9a57a; case 'sand2': return 0xa89464;
    case 'bark': return 0x5a4430; case 'leaf': return _thMix(0x4a7a3a, th.g, 0.25); case 'leaf2': return _thMix(0x3a6a2c, th.g, 0.2);
    case 'rock': return 0x7a7a74; case 'rock2': return 0x6a6a64; case 'stone': return _thShade(th.w, 0.95); case 'stone2': return _thShade(th.w, 1.12);
    case 'ice': return 0xcfe6f4; case 'ice2': return 0xb4d4e8; case 'pod': return th.w2; case 'glass': return 0x6ad5ff; case 'pylon': return th.c; case 'orange': return 0xe8782a;
  }
  return th.c;
}
function themePlaceProps(name) {
  const th = MAP_THEMES[name], group = MAP_GROUPS[name];
  if (!th || th.keep || !th.props.length || !group) return;
  const rnd = _thRng(name + ':props'), b = MAP_BOUNDS[name] || { halfX: 80, halfZ: 80 };
  const half = b.halfX - 6, rx = half - 36, rz = half - 8;
  if (rx < 10) return;
  const count = Math.round(10 + (b.halfX - 50) / 10);
  let placed = 0;
  for (let i = 0; i < count * 3 && placed < count; i++) {
    const kind = th.props[Math.floor(rnd() * th.props.length)], spec = _TH_PROPS[kind];
    if (!spec) continue;
    const x = (rnd() * 2 - 1) * rx, z = (rnd() * 2 - 1) * rz, rot = (Math.floor(rnd() * 4)) * Math.PI / 2 + (rnd() < 0.3 ? 0.35 : 0);
    const r = spec.r + 1.4;
    if (!_gridSpotFree(name, { minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r })) continue;
    const cs = Math.cos(rot), sn = Math.sin(rot);
    for (const [dx, dy, dz, w, h, d, ry, key] of spec.parts) {
      addMapBox(name, x + dx * cs + dz * sn, dy, z - dx * sn + dz * cs, w, h, d, _thPropColor(key, th), rot + ry);
    }
    placed++;
  }
}
function _thFloorDecals(S, G, name, th) {
  const b = MAP_BOUNDS[name] || { halfX: 80 }, half = b.halfX - 6;
  const sq = Math.min(30, half * 0.36);
  for (const [u, v, w, d] of [[0, -sq, sq * 2, 0.5], [0, sq, sq * 2, 0.5], [-sq, 0, 0.5, sq * 2], [sq, 0, 0.5, sq * 2]]) _thBox(S, _TH_WORLD, u, 0.035, v, w, 0.04, d, _thShade(th.t, 0.85));
  for (let t = -half + 6; t < half - 6; t += 7) {
    if (Math.abs(t) < sq + 2) continue;
    _thBox(S, _TH_WORLD, t, 0.03, 0, 3, 0.04, 0.28, _thShade(th.t, 0.7));
    _thBox(S, _TH_WORLD, 0, 0.03, t, 0.28, 0.04, 3, _thShade(th.t, 0.7));
  }
  _thBox(G, _TH_WORLD, -half + 10, 0.05, 0, 7, 0.05, 24, 0x5aa0ff);
  _thBox(G, _TH_WORLD, half - 10, 0.05, 0, 7, 0.05, 24, 0xff6a6a);
}
// 🏚️ Hollow buildings. The solid blocks of the building maps were just that -- solid. Each big, ground-standing,
// axis-aligned block becomes a room: four 0.8 m walls, a door on the side that faces the middle of the map and
// another on the far side (so it is a way through, not a dead end), a window to shoot through on each of the
// other two, a roof, and a counter and a pair of crates inside. Done before the colours and the surface pass,
// so the new walls are themed and weathered like everything else.
const _TH_HOLLOW_SKIP = new Set(['blank', 'range', 'battlefield', 'trenches', 'forest', 'overgrowth', 'biosphere', 'labyrinth', 'vietnam', 'volcano']);
// A box placed in the building's own frame (x along its width, z along its depth) and turned with it.
function _thLocalBox(name, bx, bz, r, lx, y, lz, w, h, d, color, extraRot = 0) {
  const cs = Math.cos(r), sn = Math.sin(r);
  addMapBox(name, bx + lx * cs + lz * sn, y, bz - lx * sn + lz * cs, w, h, d, color, r + extraRot);
}
function _thWallRun(name, bx, bz, r, ox, oz, along, L, t, h, color, openings) {
  const piece = (a, b, y0, y1) => {
    if (b - a < 0.05 || y1 - y0 < 0.05) return;
    const mid = (a + b) / 2, len = b - a, hh = y1 - y0;
    if (along === 'x') _thLocalBox(name, bx, bz, r, ox + mid, y0 + hh / 2, oz, len, hh, t, color);
    else _thLocalBox(name, bx, bz, r, ox, y0 + hh / 2, oz + mid, t, hh, len, color);
  };
  let cur = -L / 2;
  for (const o of openings.slice().sort((p, q) => p.u - q.u)) {
    const a = o.u - o.w / 2, b = o.u + o.w / 2;
    piece(cur, a, 0, h);
    piece(a, b, 0, o.sill);             // under a window
    piece(a, b, o.top, h);              // over a door or window
    cur = b;
  }
  piece(cur, L / 2, 0, h);
}
// One room: four walls, a door on the side facing the middle and one on the far side, a window on each of the
// others, a roof, a counter and two crates.
function _thRoom(name, cx, cz, r, W, D, h, color) {
  const T = 0.8;
  const vx = -cx, vz = -cz;                                   // toward the middle of the map, in the building's own frame
  const locX = vx * Math.cos(r) - vz * Math.sin(r), locZ = vx * Math.sin(r) + vz * Math.cos(r);
  const faceX = Math.abs(locX) > Math.abs(locZ);
  const door = { u: 0, w: 3.4, sill: 0, top: 3.8 };
  const win = (u) => ({ u, w: 2.4, sill: 1.3, top: 2.7 });
  const nsOpen = faceX ? [win(-W / 4), win(W / 4)] : [door];
  const ewOpen = faceX ? [door] : [win(-(D - 2 * T) / 4), win((D - 2 * T) / 4)];
  for (const sg of [-1, 1]) _thWallRun(name, cx, cz, r, 0, sg * (D / 2 - T / 2), 'x', W, T, h, color, nsOpen);
  for (const sg of [-1, 1]) _thWallRun(name, cx, cz, r, sg * (W / 2 - T / 2), 0, 'z', D - 2 * T, T, h, color, ewOpen);
  _thLocalBox(name, cx, cz, r, 0, h - 0.2, 0, W, 0.4, D, _thShade(color, 0.8));                                   // roof
  if (faceX) _thLocalBox(name, cx, cz, r, 0, 0.55, 0, 1.4, 1.1, D * 0.4, _thShade(color, 0.6));                   // a counter
  else _thLocalBox(name, cx, cz, r, 0, 0.55, D * 0.12, W * 0.4, 1.1, 1.4, _thShade(color, 0.6));
  _thLocalBox(name, cx, cz, r, W * 0.28, 0.7, -D * 0.25, 1.4, 1.4, 1.4, 0x8a6a3a, 0.3);                           // crates
  _thLocalBox(name, cx, cz, r, -W * 0.3, 0.7, D * 0.28, 1.4, 1.4, 1.4, 0x7a5a30, -0.2);
}
function themeHollowBuildings(name) {
  const th = MAP_THEMES[name], group = MAP_GROUPS[name];
  if (!th || th.keep || !group || _TH_HOLLOW_SKIP.has(name)) return;
  const half = (MAP_BOUNDS[name] ? MAP_BOUNDS[name].halfX : 80) - 6;
  const cols = MAP_COLLIDERS[name];
  for (const m of group.children.slice()) {
    if (!m.isMesh || !m.geometry || m.geometry.type !== 'BoxGeometry' || !m.geometry.parameters) continue;
    if (_thClass(m) !== 'wall') continue;
    const p = m.geometry.parameters, r = m.rotation.y || 0;
    const W = p.width, D = p.depth, h = p.height;
    if (m.rotation.x || m.rotation.z || W < 9 || D < 9 || Math.abs(m.position.y - h / 2) > 0.05) continue;
    const cx = m.position.x, cz = m.position.z;
    if (Math.abs(cx) > half - 24 && Math.abs(cz) < 22) continue;      // spawn pockets
    // Take out the block's own colliders (a turned box has several).
    const mine = r ? turnedBoxColliders(cx, m.position.y, cz, W, h, D, r) : [new THREE.Box3().setFromObject(m)];
    const same = (a, b) => Math.abs(a.min.x - b.min.x) < 0.05 && Math.abs(a.max.x - b.max.x) < 0.05 && Math.abs(a.min.z - b.min.z) < 0.05 && Math.abs(a.max.z - b.max.z) < 0.05 && Math.abs(a.max.y - b.max.y) < 0.1;
    const idx = mine.map(b => cols.findIndex(c => same(c, b)));
    if (idx.some(i => i < 0)) continue;
    idx.sort((a, b) => b - a).forEach(i => cols.splice(i, 1));
    group.remove(m);
    _thRoom(name, cx, cz, r, W, D, h, m.material.color.getHex());
  }
}
// And the building maps get buildings: the three-lane and courtyard layouts have none to hollow.
const _TH_BUILDINGS = { 
  
  };
const _thSameBox = (a, b) => Math.abs(a.min.x - b.min.x) < 0.05 && Math.abs(a.max.x - b.max.x) < 0.05 && Math.abs(a.min.z - b.min.z) < 0.05 && Math.abs(a.max.z - b.max.z) < 0.05 && Math.abs(a.max.y - b.max.y) < 0.1;
function _thMeshColliders(m) {
  const p = m.geometry.parameters, r = m.rotation.y || 0;
  return r ? turnedBoxColliders(m.position.x, m.position.y, m.position.z, p.width, p.height, p.depth, r) : [new THREE.Box3().setFromObject(m)];
}
// Room for a building: the clutter standing there is cleared away -- but a ramp, a layout wall or the perimeter
// in the way means no building here.
function _thClearFor(name, rect) {
  const group = MAP_GROUPS[name], cols = MAP_COLLIDERS[name], out = [];
  for (const m of group.children) {
    if (!m.isMesh || !m.geometry || m.geometry.type !== 'BoxGeometry' || !m.geometry.parameters) continue;
    const p = m.geometry.parameters, rot = m.rotation.y || 0, cr = Math.abs(Math.cos(rot)), sr = Math.abs(Math.sin(rot));
    const ex = cr * p.width / 2 + sr * p.depth / 2, ez = sr * p.width / 2 + cr * p.depth / 2;   // its footprint, turned
    if (m.position.x + ex < rect.minX || m.position.x - ex > rect.maxX || m.position.z + ez < rect.minZ || m.position.z - ez > rect.maxZ) continue;
    const cls = _thClass(m);
    if (!cls) continue;                                              // a rung, a decal: nothing to collide with
    const small = Math.max(p.width, p.depth) <= 7.5 && p.height <= 7.5 && m.visible !== false && (cls === 'wall' || cls === 'cover');
    if (!small) return null;
    out.push(m);
  }
  const gone = [];
  for (const m of out) for (const b of _thMeshColliders(m)) gone.push(b);
  for (const b of cols) {
    if (!(b.max.y > 0.2 && b.max.x > rect.minX && b.min.x < rect.maxX && b.max.z > rect.minZ && b.min.z < rect.maxZ)) continue;
    if (!gone.some(g => _thSameBox(g, b))) return null;
  }
  return { meshes: out, boxes: gone };
}
function themePlaceBuildings(name) {
  const th = MAP_THEMES[name], group = MAP_GROUPS[name];
  if (!th || th.keep || !group || _TH_HOLLOW_SKIP.has(name)) return;
  const want = _TH_BUILDINGS[name] ?? 3, cols = MAP_COLLIDERS[name];
  const rnd = _thRng(name + ':bld'), b = MAP_BOUNDS[name] || { halfX: 80, halfZ: 80 };
  const half = b.halfX - 6, rx = half - 36, rz = half - 12;
  if (rx < 10) return;
  let placed = 0;
  for (let i = 0; i < want * 10 && placed < want; i++) {
    const W = 10 + Math.floor(rnd() * 7), D = 9 + Math.floor(rnd() * 5), h = 5.8 + Math.floor(rnd() * 3);
    const x = (rnd() * 2 - 1) * rx, z = (rnd() * 2 - 1) * rz, r = rnd() < 0.5 ? 0 : Math.PI / 2;
    if (Math.hypot(x, z) < 16) continue;                               // leave the middle to the layout
    const reach = Math.hypot(W, D) / 2 + 2.5;
    const clear = _thClearFor(name, { minX: x - reach, maxX: x + reach, minZ: z - reach, maxZ: z + reach });
    if (!clear) continue;
    for (const g of clear.boxes) { const k = cols.findIndex(c => _thSameBox(c, g)); if (k >= 0) cols.splice(k, 1); }
    for (const m of clear.meshes) group.remove(m);
    _thRoom(name, x, z, r, W, D, h, th.w);
    placed++;
  }
}
// 🏞️ SIGNATURE SCENERY. A map should be recognisable from where you stand: beyond the walls and above the arena,
// each of these gets its own landmarks, in the same low-poly flat style as the Volcano, with no colliders (it is
// all out of reach) and a little motion where it suits. Ground out to the horizon, too, so the arena stands
// somewhere instead of in a void.
function _scnKit(name) {
  const group = MAP_GROUPS[name], b = MAP_BOUNDS[name] || { halfX: 86 }, anims = [];
  const K = {
    group, half: b.halfX, rnd: _thRng(name + ':scenery'), anims,
    flat: (c) => { const m = new THREE.MeshPhongMaterial({ color: c, flatShading: true, shininess: 6, specular: 0x202020 }); m.fog = false; return m; },
    glow: (c, fog) => { const m = new THREE.MeshBasicMaterial({ color: c }); m.fog = !!fog; return m; },
    veil: (c, a) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, side: THREE.DoubleSide, depthWrite: false }); m.fog = false; return m; },
    mesh: (geo, mat, x, y, z, parent) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (parent || group).add(m); return m; },
    anim: (fn) => anims.push(fn),
  };
  K.ground = (c) => {
    const pf = ATMO_PROFILES[name];   // hills and dunes beyond the walls where the place has them (see MAP ATMOSPHERE)
    if (pf && pf.relief) return _atmoFarGround(name, group, c, pf.relief, pf.shape);
    const m = K.mesh(new THREE.PlaneGeometry(1600, 1600), K.flat(c), 0, -0.4, 0); m.rotation.x = -Math.PI / 2; return m;
  };
  K.stars = (n, c, size = 2.2) => {
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = K.rnd() * 6.283, e = K.rnd() * 1.35, r = 380 + K.rnd() * 60; pos[i * 3] = Math.cos(a) * Math.cos(e) * r; pos[i * 3 + 1] = Math.sin(e) * r; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color: c, size, sizeAttenuation: false }); pm.fog = false;
    const pts = new THREE.Points(g, pm); group.add(pts); return pts;
  };
  // Rocks (or islands, or heads) hanging over the arena, bobbing and turning.
  K.floaters = (n, make, o = {}) => {
    const list = [];
    for (let i = 0; i < n; i++) {
      const g = make(i); const R = K.half + (o.reach ?? 16);
      const y = (o.y0 ?? 10) + K.rnd() * (o.y1 ?? 28);
      g.position.set((K.rnd() * 2 - 1) * R, y, (K.rnd() * 2 - 1) * R);
      g.userData = { y0: y, ph: K.rnd() * 6.28, sp: 0.3 + K.rnd() * 0.5, spin: (K.rnd() - 0.5) * (o.spin ?? 0.3), amp: 0.5 + K.rnd() };
      group.add(g); list.push(g);
    }
    K.anim((dt, t) => { for (const g of list) { g.position.y = g.userData.y0 + Math.sin(t * g.userData.sp + g.userData.ph) * g.userData.amp; g.rotation.y += g.userData.spin * dt; } });
    return list;
  };
  // A ring of things around the outside of the map.
  K.around = (n, dist, fn) => { for (let i = 0; i < n; i++) { const a = (i + K.rnd() * 0.6) / n * Math.PI * 2, d = K.half + dist + K.rnd() * dist * 0.5; fn(Math.cos(a) * d, Math.sin(a) * d, a, i); } };
  return K;
}
const _SCN = {
};
function buildMapScenery(name) {
  const fn = _SCN[name]; if (!fn || !MAP_GROUPS[name]) return;
  const K = _scnKit(name); fn(K);
  if (K.anims.length && !MAP_MECH[name]) {
    MAP_MECH[name] = { reset() {}, update(dt) { const t = performance.now() / 1000; for (const f of K.anims) f(dt, t); } };
  }
}
function refineMapIdentity(name) {
  if (!_BESPOKE[name] || MAP_THEMES[name]?.customDetail) return;
  const group = MAP_GROUPS[name], K = _bkit(name), th = MAP_THEMES[name];
  const detail = _thBuf(), glow = _thBuf();
  const box = (x, y, z, w, h, d, c, lit = false) => _thBox(lit ? glow : detail, _TH_WORLD, x, y + h / 2, z, w, h, d, c);
  const pipe = (x, z, length, height, color, alongX = true) => {
    for (const off of [-length / 2 + 1, length / 2 - 1]) box(x + (alongX ? off : 0), 0, z + (alongX ? 0 : off), 0.5, height, 0.5, 0x495157);
    box(x, height, z, alongX ? length : 0.8, 0.8, alongX ? 0.8 : length, color);
    for (let off = -length / 2 + 2; off < length / 2; off += 5) box(x + (alongX ? off : 0), height - 0.1, z + (alongX ? 0 : off), alongX ? 0.3 : 1, 1, alongX ? 1 : 0.3, 0x919a9e);
  };
  const strip = (x, z, w, d, c) => box(x, 0.015, z, w, 0.025, d, c);
  const originals = group.children.slice();
  // Details follow existing surfaces, so doorways and stair clearances retain their original hitboxes.
  for (const m of originals) {
    const p = m.geometry?.parameters;
    if (!m.isMesh || m.geometry.type !== 'BoxGeometry' || !p) continue;
    const { width: w, height: h, depth: d } = p, c = m.material?.color?.getHex();
    const host = (lx, ly, lz, bw, bh, bd, col, lit = false) => _thBox(lit ? glow : detail, m, lx, ly, lz, bw, bh, bd, col);
    const long = Math.max(w, d), thin = Math.min(w, d), alongX = w > d;
    const nature = ['forest', 'vietnam', 'overgrowth', 'biosphere', 'holiday'].includes(name);
    const masonry = ['temple', 'desert', 'arena', 'big_arena', 'labyrinth', 'flying_moai', 'doomsday'].includes(name);
    const ships = ['titanic', 'carrier', 'pearl_harbor', 'skydock', 'big_harbor'].includes(name);
    if (nature && h > 6 && w < 3.5 && d < 3.5) {
      for (const x of [-w * 0.3, w * 0.3]) host(x, 0, d / 2 + 0.015, 0.09, h * 0.88, 0.03, _thShade(c, 0.65));
    }
    if (masonry && thin < 3 && long > 5 && h > 3) {
      for (let y = -h / 2 + 0.6, row = 0; y < h / 2; y += 1.2, row++) for (let a = -long / 2 + 1.5 + (row % 2) * 1.5; a < long / 2 - 0.3; a += 3) {
        host(alongX ? a : 0, y, alongX ? 0 : a, alongX ? 0.045 : w + 0.04, 1.15, alongX ? d + 0.04 : 0.045, _thShade(c, 0.72));
      }
    }
    if (name === 'tundra' && c === 0x7db6d2 && h >= 4) {
      for (const sx of [-1, 1]) for (let a = -d / 2 + 1; a < d / 2; a += 3) host(sx * (w / 2 + 0.025), 0, a, 0.05, h * 0.8, 0.12, 0xbadce9);
    }
    if (name === 'volcano' && h >= 7 && thin < 4) {
      for (const y of [-h * 0.3, 0, h * 0.3]) host(0, y, 0, w + 0.025, 0.045, d + 0.025, 0x665049);
      host(w / 2 + 0.02, -h * 0.23, 0, 0.04, h * 0.22, 0.09, 0xb54d24, true);
    }
    if (!nature && !masonry && thin < 2 && long > 5 && h >= 3) {
      // Panel seams and fasteners stay flush with the host surface.
      for (let a = -long / 2 + 0.5; a < long / 2; a += 4) for (const y of [-h / 2 + 0.35, h / 2 - 0.35]) {
        host(alongX ? a : 0, y, alongX ? 0 : a, alongX ? 0.09 : w + 0.045, 0.09, alongX ? d + 0.045 : 0.09, _thShade(c, 1.32));
      }
    }
    if (ships && thin < 1.6 && long > 5 && h >= 3 && h < 5) {
      for (let a = -long / 2 + 2; a < long / 2 - 1; a += 5) {
        host(alongX ? a : 0, 0.5, alongX ? 0 : a, alongX ? 0.8 : w + 0.07, 0.8, alongX ? d + 0.07 : 0.8, 0xb1a889);
        host(alongX ? a : 0, 0.5, alongX ? 0 : a, alongX ? 0.58 : w + 0.09, 0.58, alongX ? d + 0.09 : 0.58, 0x254350);
      }
    }
    if (['forest', 'vietnam', 'overgrowth', 'biosphere', 'holiday'].includes(name) && h >= 6 && w <= 3.5 && d <= 3.5 && [0x4a3626, 0x5a4430, 0x5a3a24].includes(c)) {
      for (let i = 0; i < 3; i++) {
        const mesh = new THREE.Mesh(new THREE.ConeGeometry(5 - i, 5, 6), new THREE.MeshLambertMaterial({ color: i % 2 ? 0x387b42 : 0x245b35 }));
        mesh.position.set(m.position.x, m.position.y + h / 2 + i * 2, m.position.z); group.add(mesh);
      }
    }
    if (['warehouse', 'refinery', 'foundry', 'glassworks', 'chernobyl', 'space', 'orbital_station', 'gravity_lab', 'cyber', 'lockdown', 'sewer'].includes(name) && h >= 3 && h <= 16 && Math.max(w, d) > 6 && Math.min(w, d) < 2) {
      const alongX = w > d, len = Math.max(w, d);
      for (const y of [-h / 2 + 0.5, h / 2 - 0.4]) host(0, y, 0, alongX ? len : w + 0.06, 0.18, alongX ? d + 0.06 : len, _thShade(th.w, 0.6));
      for (let a = -len / 2 + 2; a < len / 2 - 1; a += 6) host(alongX ? a : 0, 0, alongX ? 0 : a, alongX ? 0.16 : w + 0.08, h, alongX ? d + 0.08 : 0.16, _thShade(th.w, 0.75));
      if (['cyber', 'space', 'orbital_station', 'gravity_lab'].includes(name)) host(0, h / 2 - 0.8, 0, alongX ? len - 0.4 : w + 0.1, 0.12, alongX ? d + 0.1 : len - 0.4, th.a, true);
    }
    if (['urban', 'super_arena', 'pyongyang', 'studio', 'supermarket', 'airport', 'titanic', 'carrier', 'pearl_harbor'].includes(name) && h >= 3 && Math.max(w, d) > 8 && Math.min(w, d) < 1.6) {
      host(0, -h / 2 + 0.3, 0, w + 0.08, 0.5, d + 0.08, _thShade(c, 0.65));
      host(0, h / 2 - 0.18, 0, w + 0.15, 0.3, d + 0.15, _thShade(c, 1.2));
    }
    if (['temple', 'arena', 'big_arena', 'labyrinth', 'flying_moai', 'desert'].includes(name) && h >= 3 && Math.max(w, d) > 5 && Math.min(w, d) < 3.5) {
      for (let y = -h / 2 + 1; y < h / 2; y += 1.2) host(0, y, 0, w + 0.025, 0.04, d + 0.025, _thShade(c, 0.65));
    }
    if (['refinery', 'pearl_harbor'].includes(name) && w === 14 && d === 14 && h === 4.6) {
      for (const y of [-1.7, 1.7]) host(0, y, 0, 14.06, 0.25, 14.06, 0x69757a);
      for (const sx of [-1, 1]) for (let z = -5; z <= 5; z += 2) host(sx * 7.03, 0, z, 0.08, 4.5, 0.12, 0x899599);
    }
    if (['warehouse', 'supermarket'].includes(name) && h >= 2 && h <= 4 && Math.max(w, d) >= 5 && Math.min(w, d) <= 2) {
      for (let y = -h / 2 + 0.4; y < h / 2; y += 0.7) host(0, y, 0, w + 0.08, 0.09, d + 0.08, 0xd6dadd);
    }
    // Turn plain supply cubes into theme-specific cover without widening their colliders.
    if (w === 2.2 && d === 2.2 && h === 2) {
      if (['forest', 'overgrowth', 'temple', 'arena', 'flying_moai', 'desert', 'tundra'].includes(name)) {
        m.material.color.setHex(th.w);
        for (const y of [-0.4, 0.4]) host(0, y, 0, 2.23, 0.06, 2.23, _thShade(th.w, 0.65));
      } else {
        for (const x of [-0.8, 0.8]) host(x, 0, 0, 0.15, 2.02, 2.23, _thShade(c, 0.65));
      }
    }
  }
  switch (name) {
    case 'forest':
      for (const x of [-58, 58]) for (const z of [-55, 55]) box(x, 0, z, 9, 1.0, 3, 0x493526);
      break;
    case 'vietnam':
      for (const x of [-58, 58]) for (let z = -45; z <= 45; z += 10) { box(x, 0, z, 0.6, 10, 0.6, 0x707f39); box(x + 1.4, 0, z + 2, 0.6, 8, 0.6, 0x869b46); }
      for (const sz of [-1, 1]) strip(0, sz * 44, 100, 4, 0x708341);
      break;
    case 'overgrowth':
      for (const m of originals) { const p = m.geometry?.parameters; if (p?.height > 3 && p?.width > 5 && p?.depth < 2) for (let x = -p.width / 2 + 1; x < p.width / 2; x += 4) _thBox(detail, m, x, 0.3, p.depth / 2 + 0.03, 0.32, p.height, 0.08, 0x36683c); }
      break;
    case 'desert':
      for (const sz of [-1, 1]) strip(0, sz * 35, 20, 34, 0xd3aa61);
      break;
    case 'tundra':
      for (const x of [-66, 66]) for (const z of [-40, 0, 40]) box(x, 0, z, 3, 10, 8, 0xa0c9df);
      break;
    case 'battlefield': case 'trenches':
      for (const sz of [-1, 1]) for (const x of [-44, -22, 22, 44]) { box(x, 0, sz * 35, 0.3, 2, 0.3, 0x403e36); box(x, 1.5, sz * 35, 5, 0.12, 0.12, 0x55534d); }
      for (const sz of [-1, 1]) strip(0, sz * 49, name === 'trenches' ? 96 : 100, 5, 0x4d4130);
      break;
    case 'warehouse':
      for (const z of [-44, 44]) { strip(0, z, 70, 0.35, 0xf0c542); pipe(0, z, 60, 10, 0x737e84); }
      break;
    case 'refinery':
      for (const z of [-40, 40]) pipe(0, z, 104, 7.5, 0xb4a077);
      for (const x of [-58, 58]) box(x, 30, 0, 2.5, 2, 2.5, 0xff9f32, true);
      break;
    case 'foundry':
      pipe(0, -24, 64, 8, 0x857568); pipe(0, 24, 64, 8, 0x857568);
      for (const x of [-24, 24]) for (const z of [-12, 12]) box(x, 4.4, z, 3.2, 0.06, 3.2, 0xffb344, true);
      break;
    case 'glassworks':
      for (const sz of [-1, 1]) for (const x of [-44, -30, -16, 16, 30, 44]) { box(x, 0, sz * 40, 0.82, 0.3, 9.2, 0x506e78); box(x, 3.15, sz * 40, 0.82, 0.15, 9.2, 0x506e78); }
      pipe(0, 0, 60, 11, 0x818e94);
      break;
    case 'chernobyl':
      pipe(0, -29, 60, 7.5, 0x6c7867); pipe(0, 29, 60, 7.5, 0x6c7867);
      for (const x of [-26, 26]) box(x, 3, 0, 0.06, 0.6, 8, 0xc5b849);
      break;
    case 'sewer':
      for (const x of [-2.8, 2.8]) pipe(x, 0, 136, 4.4, 0x776b4f, false);
      for (const z of [-30, 30]) pipe(0, z, 100, 4.4, 0x776b4f);
      strip(0, 0, 1.3, 140, 0x59765e);
      break;
    case 'cyber':
      for (const x of [-23, 23]) strip(x, 0, 0.22, 102, 0x00bad6);
      for (const z of [-40, 40]) strip(0, z, 110, 0.22, 0xe45098);
      break;
    case 'space':
      for (const z of [-43, 43]) strip(0, z, 16, 2, 0xcb8e37);
      for (const x of [-18, 18]) pipe(x, 0, 150, 6.3, 0x8994a1, false);
      break;
    case 'orbital_station':
      for (const x of [-59, 59]) strip(x, 0, 0.4, 114, 0x2ab0ff);
      for (const z of [-59, 59]) strip(0, z, 114, 0.4, 0x2ab0ff);
      for (const x of [-7.1, 7.1]) box(x, 0.8, 0, 0.08, 2.4, 10, 0x50d5f3, true);
      break;
    case 'gravity_lab':
      for (const x of [-36, 0, 36]) for (const z of [-35, 0, 35]) { strip(x, z, 12, 0.2, 0x778cd5); strip(x, z, 0.2, 12, 0x778cd5); }
      break;
    case 'urban': case 'super_arena':
      for (const x of name === 'urban' ? [-22, 22] : [-43, 43]) for (let z = -40; z <= 40; z += 10) strip(x, z, 0.25, 4, 0xe8e3d2);
      break;
    case 'airport':
      for (const x of [-42, 42]) for (let z = -40; z <= 40; z += 12) strip(x, z, 0.35, 7, 0xe8d057);
      break;
    case 'supermarket':
      for (const sz of [-1, 1]) for (const x of [-36, -28, -20, -12, 12, 20, 28, 36]) box(x, 2.3, sz > 0 ? 10 : -24, 1.5, 0.6, 3, [0x98b16a, 0xe7c971, 0xc96755][Math.abs(x) % 3]);
      break;
    case 'train':
      for (const x of [-19, 19]) strip(x, 0, 0.45, 118, 0xe1bc43);
      for (const x of [-13.5, -3.5, 3.5, 13.5]) strip(x, 0, 0.2, 120, 0x8e9499);
      break;
    case 'titanic':
      for (const x of [-7, 7]) for (let z = -40; z <= 40; z += 6) strip(x, z, 0.07, 5, 0x5c4836);
      break;
    case 'carrier':
      for (const z of [-55, -35, 35, 55]) strip(0, z, 16, 0.5, 0xe3e9ec);
      for (const x of [-32, 32]) strip(x, 0, 0.5, 152, 0xe2c449);
      break;
    case 'pearl_harbor':
      for (const z of [-26, 14]) for (const x of [24.5, 27.5]) box(x, 4, z, 0.8, 0.8, 10, 0x3a4650);
      for (const z of [-40, 40]) box(-8, 3, z, 0.14, 8, 0.14, 0x3c4850);
      for (const x of [-66, 26]) for (const z of [-40, 40]) {
        const y = x < 0 ? 2.4 : 3.2;
        box(x - 3, y, z, 1.6, 0.5, 1.6, 0x293f4b);
        box(x - 3, y + 0.5, z, 1, 0.5, 1, 0x899ba4);
        for (let dz = -2; dz <= 2; dz += 1) box(x + 5, y + 0.02, z + dz, 2, 0.04, 0.12, 0xb9c5c9);
      }
      for (const z of [-33, 33]) for (let x = -48; x <= -30; x += 3) strip(x, z, 0.25, 0.8, 0xd0b75e);
      break;
    case 'skydock':
      for (const x of [-7.05, 7.05]) for (const z of [-20, -10, 0, 10, 20]) box(x, 3.2, z, 0.12, 9, 0.3, 0x8b9696);
      for (const x of [-17, 17]) { box(x, 0, 0, 0.7, 13.4, 0.7, 0x627787); }
      break;
    case 'doomsday':
      for (const z of [-42, -24, 0, 24, 42]) box(-29, 4.62, z, 0.2, 0.02, 4, 0xb8ab82);
      for (const x of [-11.7, 11.7]) box(x, 0.3, 0, 0.08, 0.4, 12, 0xbca146);
      break;
    case 'carnival':
      for (const sz of [-1, 1]) for (const x of [-24, -10, 10, 24]) for (let dx = -3; dx <= 3; dx += 2) box(x + dx, 3.81, sz * 36, 1, 0.04, 7.2, 0xd8483a);
      for (const x of [-6, 6]) box(x, 0.6, 0, 0.3, 3.2, 0.3, 0xe8c04c);
      break;
    case 'holiday':
      for (const x of [-6, 6]) box(x, 0, 0, 0.5, 5.5, 0.5, 0xf2c93a, true);
      for (const x of [-22, 22]) strip(x, 0, 0.3, 24, 0x7eb1cc);
      break;
    case 'temple':
      for (const z of [-40, -24, 24, 40]) strip(0, z, 6, 8, 0x9c8054);
      for (const x of [-9, 9]) for (const z of [-22, 22]) box(x, 5.6, z, 2.4, 0.6, 2.4, 0xd6bb80);
      break;
    case 'arena':
      for (const x of [-14, 14]) for (const z of [-14, 14]) { box(x, 7, z, 3.2, 0.5, 3.2, 0xb6b2a3); box(x, 0, z, 3.2, 0.3, 3.2, 0xb6b2a3); }
      break;
    case 'big_arena':
      for (const sz of [-1, 1]) for (let x = -76; x <= 76; x += 8) box(x, 8, sz * 80, 3, 1.8, 3, 0x8a8f7a);
      for (const sx of [-1, 1]) for (let z = -76; z <= 76; z += 8) box(sx * 80, 8, z, 3, 1.8, 3, 0x8a8f7a);
      break;
    case 'biosphere':
      for (const x of [-62, 62]) box(x, 0, 0, 0.8, 17, 0.8, 0xb7d7cb);
      box(0, 16.2, 0, 124, 0.8, 0.8, 0xb7d7cb);
      for (const z of [-60, 60]) { box(0, 0, z, 0.8, 17, 0.8, 0xb7d7cb); box(0, 16.2, 0, 0.8, 0.8, 120, 0xb7d7cb); }
      break;
    case 'lockdown':
      for (const sx of [-1, 1]) for (let z = -30; z <= 30; z += 8) for (let dz = -0.7; dz <= 0.7; dz += 0.7) box(sx * 9, 0, z + dz, 0.08, 3, 0.08, 0x9ba4a8);
      break;
    case 'studio':
      for (const x of [-8, 8]) { box(x, 5.6, x < 0 ? 5 : -5, 1.6, 0.5, 1.2, 0x28282c); box(x, 5.7, x < 0 ? 5.65 : -4.35, 1.2, 0.3, 0.05, 0xffd899, true); }
      break;
    case 'opera':
      for (const x of [-32, 32]) box(x, 0, -32, 3, 9.5, 1, 0x8b233d);
      for (const z of [-28, -20]) strip(0, z, 12, 3, 0x793747);
      break;
    case 'labyrinth':
      for (const m of originals) { const p = m.geometry?.parameters; if (p?.height === 4.8) _thBox(detail, m, 0, 2.42, 0, p.width + 0.2, 0.12, p.depth + 0.2, 0xa4aa96); }
      break;
    case 'dreamscape':
      for (const m of originals) { const p = m.geometry?.parameters; if (p?.height === 2.2 && m.position.y > 3) K.box(m.position.x, 0, m.position.z, 1.2, 3.2, 1.2, 0xd8c4f0); }
      break;
    case 'pyongyang':
      for (const x of [-5, 5]) strip(x, 12, 0.15, 68, 0xc5beb0);
      break;
    case 'traffic_cone_republic':
      for (const x of [-56, 56]) for (let z = -42; z <= 42; z += 10) strip(x, z, 0.3, 5, 0xf4f4f0);
      break;
    case 'flying_moai':
      for (const x of [-14, -7, 0, 7, 14]) box(x, 5, -18.15, 1.8, 0.4, 0.08, 0x413e39);
      break;
  }
  _thMesh(group, detail, false); _thMesh(group, glow, true);
  group.userData.identityRefined = true;
}
function addThemedCombatStores(name) {
  const themes = {
    warehouse: 'munitions', refinery: 'fuel', pearl_harbor: 'naval', carrier: 'naval', big_harbor: 'naval',
    urban: 'munitions', airport: 'fuel', train: 'munitions', foundry: 'fuel',
    chernobyl: 'fuel', lockdown: 'munitions', sewer: 'fuel', skydock: 'naval',
    pyongyang: 'munitions', glassworks: 'munitions', construction: 'fuel',
  };
  const type = themes[name], b = MAP_BOUNDS[name], spawns = MAP_SPAWNS[name];
  if (!type || !b || !spawns) return;
  const K = _bkit(name), th = MAP_THEMES[name];
  const fuel = type === 'fuel', color = fuel ? 0xb13a26 : type === 'naval' ? 0x984b30 : 0x687348;
  const available = (x, z) => {
    if (Math.abs(x) + 7 > b.halfX || Math.abs(z) + 7 > b.halfZ) return false;
    for (const r of Object.values(spawns)) {
      if (x > r.x0 - 14 && x < r.x1 + 14 && z > r.z0 - 14 && z < r.z1 + 14) return false;
    }
    if (MAP_GIMMICKS[name].damageZones.some(r => r.w ? _pointInRotRect(x, z, r, 7) : Math.hypot(x - r.x, z - r.z) < r.r + 7)) return false;
    return !MAP_COLLIDERS[name].some(c => c.max.y > 0.15 && c.min.y < 5 && c.max.x > x - 6 && c.min.x < x + 6 && c.max.z > z - 5 && c.min.z < z + 5);
  };
  // Mirrored supply bays sit beside lanes, never in a spawn or atop existing geometry.
  let count = 0;
  for (const [fx, fz] of [[-0.62,-0.28],[0.62,0.28],[-0.62,0.28],[0.62,-0.28],[-0.62,0],[0.62,0],[-0.8,-0.18],[0.8,0.18],[-0.38,-0.48],[0.38,0.48],[-0.38,0.48],[0.38,-0.48]]) {
    const x = Math.round(b.halfX * fx), z = Math.round(b.halfZ * fz);
    if (!available(x, z)) continue;
    // Open-sided canopy, anchored uprights, and a substantial backstop provide real cover.
    K.box(x, 0, z + 3.7, 10, 4.5, 0.8, th.w);
    for (const dx of [-4.7, 4.7]) K.box(x + dx, 0, z - 3.7, 0.6, 4.5, 0.6, th.w2);
    K.box(x, 4.5, z, 10.6, 0.4, 8.4, th.d);
    K.box(x - 3.4, 0, z, 2.4, 1.5, 3, th.c);
    K.box(x - 3.4, 1.5, z, 2.5, 0.15, 3.1, th.t);
    if (fuel) {
      for (const dz of [-1, 1]) K.box(x - 3.4, 1.65, z + dz, 0.4, 1.5, 0.4, th.w2);
      K.box(x - 3.4, 3.15, z, 0.5, 0.35, 2.7, th.a);
    } else {
      for (const dz of [-0.9, 0.9]) K.box(x - 3.4, 1.65, z + dz, 1.7, 0.65, 1.1, th.c);
    }
    addExplosiveBarrel(name, x + 1.5, z + 1, color, fuel ? 'barrel' : 'crate');
    addExplosiveBarrel(name, x + 3.3, z + 1, color);
    K.poi(type + ' store', x, z - 1);
    count++;
    if (count === 4) break;
  }
  MAP_GROUPS[name].userData.combatStores = count;
}
function raiseThemedMapBoundaries(name) {
  const group = MAP_GROUPS[name], bounds = MAP_BOUNDS[name];
  if (!group || !bounds || !_BESPOKE[name]) return;
  for (const mesh of group.children) {
    const p = mesh.geometry?.parameters;
    if (mesh.geometry?.type !== 'BoxGeometry' || !p || p.height < 3 || p.height >= 12 || Math.abs(mesh.position.y - p.height / 2) > 0.1) continue;
    const edge = (Math.abs(mesh.position.x) > bounds.halfX - 3 && p.depth > bounds.halfZ) || (Math.abs(mesh.position.z) > bounds.halfZ - 3 && p.width > bounds.halfX);
    const shipHull = name === 'titanic' && p.width < 1 && p.depth > 20;
    if (!edge && !shipHull) continue;
    const old = _thMeshColliders(mesh), cols = MAP_COLLIDERS[name];
    for (let i = cols.length - 1; i >= 0; i--) if (old.some(b => _thSameBox(b, cols[i]))) cols.splice(i, 1);
    mesh.geometry.dispose(); mesh.geometry = new THREE.BoxGeometry(p.width, 12, p.depth);
    mesh.position.y = 6; mesh.updateMatrixWorld(true); pushMeshColliders(cols, mesh);
  }
}
const _OS_KITS = {
  // A tower crane. A stair up the side of the mast, then a jib you can walk out along over the arena, a counter-jib
  // with its weights, a cab, and the mast carrying on above it to a head with cables down to both arms.
  crane(F, P) {
    const H = 13, R = H / 4;
    F.box(-1.3, 1.3, -1.3, 1.3, 0, H, P.main);
    const cl = _osClimb(F, { u0: -4, v0: 1.6, levels: 4, rise: R, c: P.dark, lc: P.main,
      attach: k => (k === 3 ? { u0: -1.3, u1: 1.3, vEdge: 1.1 } : null) });
    F.box(1.3, 25, -1.1, 1.1, H - 0.4, 0.4, P.main);                                  // jib
    F.box(-13, -1.3, -1.1, 1.1, H - 0.4, 0.4, P.main);                                // counter-jib
    // (nothing solid goes above 14 m: the ground code does not count a surface up there, so a block that high could
    //  be jumped onto and fallen through. The upper parts of the cab and the weights are for the eye.)
    F.box(-13, -9.6, -1.1, 1.1, H, 1.0, P.conc); F.box(-9.4, -6, -1.1, 1.1, H, 1.0, P.conc);
    F.deco(-13, -9.6, -1.1, 1.1, H + 1.0, 0.6, P.conc); F.deco(-9.4, -6, -1.1, 1.1, H + 1.0, 0.6, P.conc);
    F.box(-1.3, 1.3, -3.9, -1.3, H - 0.4, 0.4, P.dark);                               // cab floor
    F.box(-1.3, 1.3, -3.9, -1.5, H, 1.0, P.acc);                                      // the cab
    F.deco(-1.3, 1.3, -3.9, -1.5, H + 1.0, 1.6, P.acc);
    F.deco(1.3, 1.5, -3.8, -1.6, H + 0.6, 1.2, 0x5a8fb8);                             // its window
    F.deco(-0.45, 0.45, -0.45, 0.45, H, 11, P.main);                                  // mast head
    F.deco(-1.3, 1.3, -0.15, 0.15, H + 11, 0.5, P.dark);
    F.bar(0, H + 11, 25, H - 0.2, 0, 0.14, P.dark); F.bar(0, H + 11, -13, H - 0.2, 0, 0.14, P.dark);
    F.deco(17.6, 19.0, -0.9, 0.9, H - 1.2, 1.2, P.dark);                              // trolley, hook line, hook
    F.deco(18.2, 18.4, -0.1, 0.1, H - 6.6, 5.4, P.dark); F.deco(17.8, 18.8, -0.5, 0.5, H - 7.6, 1.0, P.acc);
    return { foot: cl.foot, pois: [{ u: 24, v: 0, y: H }, { u: -4.5, v: 0, y: H }] };
  },
  // A lookout / water tower: four legs, a deck with a tank on it, and the stair up the side.
  tower(F, P) {
    const h = 9, R = h / 3;
    for (const a of [-1, 1]) for (const b of [-1, 1]) F.box(a * 3 - 0.45, a * 3 + 0.45, b * 3 - 0.45, b * 3 + 0.45, 0, h - 0.4, P.main);
    for (const y of [3, 6]) {
      F.deco(-3.4, 3.4, -3.15, -2.85, y, 0.3, P.dark); F.deco(-3.4, 3.4, 2.85, 3.15, y, 0.3, P.dark);
      F.deco(-3.15, -2.85, -3.4, 3.4, y, 0.3, P.dark); F.deco(2.85, 3.15, -3.4, 3.4, y, 0.3, P.dark);
    }
    F.box(-3.7, 3.7, -3.7, 3.7, h - 0.4, 0.4, P.dark);                                 // the deck
    F.box(-1.6, 1.6, -1.6, 1.6, h, 3.4, P.conc);                                       // the tank
    F.deco(-2.0, 2.0, -2.0, 2.0, h + 3.4, 0.5, P.acc);
    F.deco(-3.7, 3.7, 3.55, 3.7, h, 1.0, P.acc); F.deco(-3.7, 3.7, -3.7, -3.55, h, 1.0, P.acc);   // rails
    F.deco(-3.7, -3.55, -3.7, 3.7, h, 1.0, P.acc); F.deco(3.55, 3.7, -3.7, 3.7, h, 1.0, P.acc);
    const cl = _osClimb(F, { u0: -9, v0: 3.9, levels: 3, rise: R, c: P.dark, lc: P.main,
      attach: k => (k === 2 ? { u0: -3.7, u1: 3.7, vEdge: 3.7 } : null) });
    return { foot: cl.foot, pois: [{ u: 2.6, v: 2.6, y: h }, { u: -2.6, v: -2.6, y: h }] };
  },
  // Shipping containers three high, stepped back, with the stair up the long side and a plank onto each tier.
  stack(F, P) {
    const cols = [0xb5382a, 0x2a5a9a, 0x3a7a4a, 0xd8a02a, 0x7a7e84, 0x8a4a2a], T = 2.6, off = Math.abs(Math.round(F.X + F.Z));
    const rows = [[-2.6, 0, 2.6], [-1.3, 1.3], [0]];
    rows.forEach((vs, t) => vs.forEach((v, i) => {
      F.box(-6, 6, v - 1.2, v + 1.2, t * T, T, cols[(t * 3 + i + off) % cols.length]);
      F.deco(-5.9, 5.9, v - 1.25, v + 1.25, t * T + T - 0.1, 0.1, P.dark);
    }));
    const edges = [3.8, 2.5, 1.2];
    const cl = _osClimb(F, { u0: -9, v0: 4.2, levels: 3, rise: T, c: P.dark, lc: P.main, depth: 0.85,
      attach: k => ({ u0: -6, u1: 6, vEdge: edges[k] }) });
    return { foot: cl.foot, pois: [{ u: 0, v: 0, y: 3 * T }, { u: 5, v: 0, y: 3 * T }, { u: -5, v: 2.6, y: T }] };
  },
  // A half-built concrete frame: columns, three floors, a stair up one side, rebar sticking out of the top.
  frame(F, P) {
    const L = 4.2;
    for (const a of [-7, 0, 7]) for (const b of [-7, 0, 7]) F.box(a - 0.5, a + 0.5, b - 0.5, b + 0.5, 0, 3 * L - 0.5, P.conc);
    for (let f = 1; f <= 3; f++) F.box(-8, 8, -8, 8, f * L - 0.5, 0.5, P.conc);
    F.box(-8, -3, 7.5, 8, L, 1.1, P.dark); F.box(3, 8, -8, -7.5, 2 * L, 1.1, P.dark);       // a wall or two for cover
    F.box(-1.5, 1.5, -1.5, 1.5, 2 * L, 1.0, P.rock);                                        // a stack of blocks
    for (const [a, b] of [[-7, -7], [7, -7], [-7, 7], [7, 7], [0, 0]]) F.deco(a - 0.05, a + 0.05, b - 0.05, b + 0.05, 3 * L, 2.4, P.dark);   // rebar
    const cl = _osClimb(F, { u0: -14, v0: 8.2, levels: 3, rise: L, c: P.dark, lc: P.main,
      attach: () => ({ u0: -8, u1: 8, vEdge: 8 }) });
    return { foot: cl.foot, pois: [{ u: 0, v: 0, y: 3 * L }, { u: 6, v: -6, y: 2 * L }, { u: -6, v: -6, y: L }] };
  },
  // A tall spire: a stepped column 36 m high with a stair switchbacking up the side, ledges at every landing and a
  // deck at the top with a mast above it. The one you climb to see the whole map from.
  spire(F, P) {
    const LV = 9, R = 4.0, TOP = LV * R;
    F.box(-2.5, 2.5, -2.5, 2.5, 0, 12, P.main);
    F.box(-1.8, 1.8, -1.8, 1.8, 12, 12, P.main);
    F.box(-1.2, 1.2, -1.2, 1.2, 24, 12, P.main);
    for (const y of [6, 18, 30]) F.deco(-2.9, 2.9, -2.9, 2.9, y, 0.4, P.acc);                  // bands up the shaft
    const cl = _osClimb(F, { u0: -5.5, v0: 3.2, levels: LV, rise: R, c: P.dark, lc: P.conc,
      attach: k => (k === LV - 1 ? { u0: -4.5, u1: 4.5, vEdge: 4.5 } : null) });
    F.box(-4.5, 4.5, -4.5, 4.5, TOP - 0.5, 0.5, P.conc);                                     // the deck
    for (const [a, b] of [[-4.4, -4.4], [4.4, -4.4], [-4.4, 4.4], [4.4, 4.4]]) F.deco(a - 0.1, a + 0.1, b - 0.1, b + 0.1, TOP, 1.1, P.acc);
    F.deco(-4.5, 4.5, -4.5, -4.3, TOP + 1.0, 0.12, P.acc); F.deco(-4.5, -4.3, -4.5, 4.5, TOP + 1.0, 0.12, P.acc); F.deco(4.3, 4.5, -4.5, 4.5, TOP + 1.0, 0.12, P.acc);
    F.box(-1.2, 1.2, -1.2, 1.2, TOP, 2.4, P.dark);                                           // a little control room on the deck
    F.deco(-0.3, 0.3, -0.3, 0.3, TOP + 2.4, 9, P.dark);                                      // the mast
    F.deco(-0.9, 0.9, -0.15, 0.15, TOP + 8, 0.3, P.acc);
    return { foot: cl.foot, pois: [{ u: 3.2, v: 3.2, y: TOP }, { u: -3.2, v: -3.2, y: TOP }, { u: 3.5, v: 5, y: 5 * R }] };
  },
  // The bones of a tall building: six floors, columns, a stair up the side, rebar on top.
  skeleton(F, P) {
    const L = 4.4, N = 6;
    for (const a of [-7, 0, 7]) for (const b of [-7, 0, 7]) F.box(a - 0.5, a + 0.5, b - 0.5, b + 0.5, 0, N * L - 0.5, P.conc);
    for (let f = 1; f <= N; f++) {
      F.box(-8, 8, -8, 8, f * L - 0.5, 0.5, P.conc);
      F.deco(-8.05, 8.05, -8.05, -7.85, f * L - 0.4, 0.14, P.acc); F.deco(-8.05, 8.05, 7.85, 8.05, f * L - 0.4, 0.14, P.acc);   // an edge trim on each floor
      F.deco(-8.05, -7.85, -7.85, 7.85, f * L - 0.4, 0.14, P.acc); F.deco(7.85, 8.05, -7.85, 7.85, f * L - 0.4, 0.14, P.acc);
    }
    for (const f of [2, 4]) F.box(-8, -2, 7.5, 8, f * L, 1.1, P.dark);
    for (const [a, b] of [[-7, -7], [7, -7], [-7, 7], [7, 7], [0, 0]]) F.deco(a - 0.05, a + 0.05, b - 0.05, b + 0.05, N * L, 2.6, P.dark);
    const cl = _osClimb(F, { u0: -14, v0: 8.2, levels: N, rise: L, c: P.dark, lc: P.main,
      attach: () => ({ u0: -8, u1: 8, vEdge: 8 }) });
    return { foot: cl.foot, pois: [{ u: 0, v: 0, y: N * L }, { u: 6, v: -6, y: 4 * L }, { u: -6, v: -6, y: 2 * L }] };
  },
  // A rock mesa: three terraces. A ramp up the first (you can slide down it), stairs up the next two.
  mesa(F, P, K) {
    F.box(-10, 10, -7, 7, 0, 3.0, P.rock);
    F.box(-4, 4, -5, 5, 3.0, 3.0, P.conc);
    F.box(-1.5, 1.5, -1.0, 1.0, 6.0, 2.4, P.rock);
    const [rx, rz] = F.W(0, -13), [dx, dz] = F.vec('v+');
    addRamp(K.name, rx, rz, dx, dz, { width: 5, rise: 3, run: 6, landing: 0, color: P.rock, landColor: P.rock, lipColor: P.rock });
    F.stairs(9.2, 0, 'u-', 3.0, 3, P.conc, 3.0, 0.8, 3.0 / 7);                              // onto the second terrace
    F.stairs(0, -4.6, 'v+', 2.4, 2.4, P.rock, 6.0, 0.8, 2.4 / 5);                           // onto the third... from the second
    return { foot: { u: 0, v: -14 }, pois: [{ u: 0, v: 0, y: 8.4 }, { u: 8, v: 4, y: 3 }, { u: -7, v: 0, y: 3 }] };
  },
};
const EGG_FLOATING = new Set(['space', 'orbital_station', 'gravity_lab', 'dreamscape', 'flying_moai', 'cyber', 'super_arena']);
// Three platforms climbing out of reach of a plain jump, one blast apart. Unrealistic maps only.
function _eggFloatingChain(name, rnd) {
  const b = MAP_BOUNDS[name], th = MAP_THEMES[name], color = th ? th.a : 0x6ad0ff;
  const tops = [7.0, 10.0, 13.0], HOP = 7.0;
  for (let tr = 0; tr < 300; tr++) {
    const x = (rnd() * 2 - 1) * (b.halfX - 16), z = (rnd() * 2 - 1) * (b.halfZ - 16);
    const a = Math.floor(rnd() * 8) * Math.PI / 4, turn = (rnd() < 0.5 ? 1 : -1) * Math.PI / 4;
    const pts = [[x, z], [x + Math.cos(a) * HOP, z + Math.sin(a) * HOP]];
    pts.push([pts[1][0] + Math.cos(a + turn) * HOP, pts[1][1] + Math.sin(a + turn) * HOP]);
    if (!pts.every(([px, pz], k) => { const r = k === 2 ? 3.4 : 2.6; return _eggFree(name, px - r, px + r, pz - r, pz + r, tops[k] - 1.2, tops[k] + 3.0, 1.0); })) continue;
    pts.forEach(([px, pz], k) => { const r = k === 2 ? 6 : 4.5; addMapBox(name, px, tops[k] - 0.3, pz, r, 0.6, r, color).userData.egg = 'chain'; });
    const [ex, ez] = pts[2];
    _eggMark(name, ['@star', '@x', '@crown'][(rnd() * 3) | 0], ex, tops[2] + 0.02, ez, rnd() * 6, { flat: true, width: 1.1, surfaceLum: 0.7 });
    return true;
  }
  return false;
}
// ═══ 🏗️ OUTSKIRTS ═════════════════════════════════════════════════════════════════════════════════════════════════
// Some maps had a 12 m wall right round them: the edge of the world was a grey cliff you could see over and never get
// past. These do not any more. The wall is gone and the ground carries on for another 30-odd metres, built up with
// things to climb -- a tower crane whose jib you can walk out along, over the fight; a lookout; a stack of containers;
// a half-built concrete frame; a rock mesa with a ramp up one side -- one at every corner and the middle of every edge.
// Past that is the real edge: no wall, a line of tape and striped posts, a warning on the HUD, then the ring-out.
//
// Everything standable stays under 14 m, because the ground code ignores any surface higher than that (it is how a
// wall top stops counting as a floor). Stairs are 0.45 m a step against a 0.65 m auto-step. Bots keep to the old
// arena (MAP_BOT_BOUNDS): they have no reason to be out there and a chase should not walk one off the end.
const OUTSKIRTS = {
};
// The theme pass had already dressed the wall (a cap, a stripe, pillars, a lamp every 11 m) into the map's one merged
// decoration mesh, so taking the wall out leaves its trimmings hanging in the air. Every triangle that lies wholly
// within a couple of metres of the old edge goes with it.
function _osStripEdgeDecor(group, hx, hz) {
  let cut = 0;
  for (const m of group.children) {
    if (!m.isMesh || !m.userData || !m.userData.themeDecor || !m.geometry || m.geometry.index) continue;
    const geo = m.geometry, pos = geo.attributes.position;
    if (!pos || pos.count % 3) continue;
    const keep = [];
    for (let t = 0; t < pos.count; t += 3) {
      let edge = true;
      for (let k = 0; k < 3 && edge; k++) edge = Math.abs(pos.getX(t + k)) > hx - 1.8 || Math.abs(pos.getZ(t + k)) > hz - 1.8;
      if (!edge) keep.push(t);
    }
    if (keep.length * 3 === pos.count) continue;
    cut += pos.count / 3 - keep.length;
    for (const name of Object.keys(geo.attributes)) {
      const at = geo.attributes[name], n = at.itemSize, out = new Float32Array(keep.length * 3 * n);
      keep.forEach((t, i) => { for (let k = 0; k < 3 * n; k++) out[i * 3 * n + k] = at.array[t * n + k]; });
      geo.setAttribute(name, new THREE.BufferAttribute(out, n));
    }
    geo.computeBoundingSphere(); geo.computeBoundingBox();
  }
  return cut;
}
function _outskirtsMap(name) {
  {
    const cfg = OUTSKIRTS[name], group = MAP_GROUPS[name], old = MAP_BOUNDS[name], cols = MAP_COLLIDERS[name];
    if (!cfg || !group || !old || !cols || MAP_BOT_BOUNDS[name]) return;
    try {
      const hx = old.halfX, hz = old.halfZ, M = cfg.m, nx = hx + M, nz = hz + M, rnd = _thRng(name + ':outskirts');
      // 1) the wall: four long tall boxes at the edge, and the colliders they own
      const walls = cols.filter(b => {
        const w = b.max.x - b.min.x, d = b.max.z - b.min.z, h = b.max.y - b.min.y, cx = (b.max.x + b.min.x) / 2, cz = (b.max.z + b.min.z) / 2;
        return Math.max(w, d) >= Math.min(hx, hz) * 1.4 && h >= 2.2 && Math.min(w, d) <= 3 && Math.max(Math.abs(cx) - hx, Math.abs(cz) - hz) > -6;
      });
      const near = (a, b) => Math.abs(a.min.x - b.min.x) + Math.abs(a.max.x - b.max.x) + Math.abs(a.min.z - b.min.z) + Math.abs(a.max.z - b.max.z) < 0.6 && Math.abs(a.max.y - b.max.y) < 0.2;
      for (const w of walls) {
        const i = cols.indexOf(w); if (i >= 0) cols.splice(i, 1);
        for (const m of group.children.slice()) {
          if (!m.isMesh || !m.geometry) continue;
          const b = new THREE.Box3().setFromObject(m);
          if (near(b, w)) { group.remove(m); if (m.geometry) m.geometry.dispose(); }
        }
      }
      _osStripEdgeDecor(group, hx, hz);
      // scenery that stood outside the wall was only ever to look at; with the wall gone it would be walk-through
      for (const m of group.children.slice()) {
        if (m.userData && m.userData.keepOutside) continue;
        if (!(m.isMesh || m.isGroup) || (m.geometry && m.geometry.type === 'PlaneGeometry')) continue;
        const p = m.position;
        if ((Math.abs(p.x) > hx + 0.5 || Math.abs(p.z) > hz + 0.5) && Math.abs(p.x) < nx + 2 && Math.abs(p.z) < nz + 2 && !m.userData.mapStatic) group.remove(m);
      }
      // 2) ground for the ring: four strips the colour of the arena floor
      const floor = group.children.filter(m => m.geometry && m.geometry.type === 'PlaneGeometry' && m.material && m.material.color
        && m.geometry.parameters.width >= hx).sort((a, b) => b.geometry.parameters.width - a.geometry.parameters.width)[0];
      const gc = floor ? floor.material.color.getHex() : 0x7a7a70;
      const strip = (w, d, x, z) => {
        const g = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color: gc }));
        g.rotation.x = -Math.PI / 2; g.position.set(x, 0, z); group.add(g);
      };
      if (M > 0) { strip(2 * nx, M, 0, -hz - M / 2); strip(2 * nx, M, 0, hz + M / 2); strip(M, 2 * hz, -hx - M / 2, 0); strip(M, 2 * hz, hx + M / 2, 0); }
      // the floor is a slab, not a sheet: from the side, off the edge, there is something there that stops
      { const sl = new THREE.Mesh(new THREE.BoxGeometry(2 * nx, 4, 2 * nz), new THREE.MeshLambertMaterial({ color: _thShade(cfg.pal.rock, 0.7) }));
        sl.position.set(0, -2.04, 0); sl.userData.mapStatic = true; group.add(sl); }
      // 3) the new edge, and the old arena kept for the bots
      MAP_BOT_BOUNDS[name] = { halfX: hx, halfZ: hz };
      setMapBounds(name, nx * 2, nz * 2);
      MAP_VOID[name] = { halfX: nx, halfZ: nz, killY: -45, far: 90 };
      const K = _bkit(name), P = cfg.pal;
      // 4) eight landmarks round the ring
      const cStart = cols.length, cxm = hx + M / 2, czm = hz + M / 2;
      const slots = [[-cxm, -czm], [(rnd() - 0.5) * 30, -czm], [cxm, -czm], [cxm, (rnd() - 0.5) * 30], [cxm, czm], [(rnd() - 0.5) * 30, czm], [-cxm, czm], [-cxm, (rnd() - 0.5) * 30]];
      const built = [];
      slots.forEach(([x, z], i) => {
        const kind = cfg.kit[i % cfg.kit.length], make = _OS_KITS[kind];
        if (!make) return;
        // face the middle of the map along the axis that is farther from it
        const corner = Math.abs(x) > hx * 0.6 && Math.abs(z) > hz * 0.6;
        const alongX = corner ? (i % 4 < 2) : Math.abs(x) > Math.abs(z);
        const ux = alongX ? -Math.sign(x || 1) : 0, uz = alongX ? 0 : -Math.sign(z || 1);
        const F = _osFrame(K, x, z, ux, uz);
        const r = make(F, P, K);
        built.push({ kind, x, z, ux, uz, r });
        const [fx, fz] = F.W(r.foot.u, r.foot.v);
        K.poi('outskirts ' + kind, fx, fz, 0);
        for (const p of r.pois || []) { const [px, pz] = F.W(p.u, p.v); K.poi('outskirts ' + kind + ' top', px, pz, p.y); }
      });
      // what was built to be stood on, above the 14 m the ground code otherwise ignores, says so
      for (let i = cStart; i < cols.length; i++) if (cols[i].max.y > 14) cols[i].tall = true;
      // 5) rubble between them, kept off the way out of the arena and off the landmarks
      const rubble = [0x6f6a60, 0x7a746a, 0x5e5a52, P.conc];
      for (let k = 0; M > 0 && k < 40; k++) {
        const side = Math.floor(rnd() * 4), t = (rnd() * 2 - 1) * (side < 2 ? nx - 4 : nz - 4), d = 5 + rnd() * (M - 10);
        const x = side < 2 ? t : (side === 2 ? -hx - d : hx + d), z = side < 2 ? (side === 0 ? -hz - d : hz + d) : t;
        if (built.some(b => Math.hypot(b.x - x, b.z - z) < 15)) continue;
        const w = 1.2 + rnd() * 2.2, h = 0.6 + rnd() * 1.1;
        K.box(x, 0, z, w, h, w * (0.7 + rnd() * 0.6), rubble[Math.floor(rnd() * rubble.length)], rnd() * 3);
      }
      // 6) the edge itself: tape at waist height with a striped post every ten metres
      const tape = (x0, z0, x1, z1) => {
        const L = Math.hypot(x1 - x0, z1 - z0), m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0) > 0.1 ? L : 0.06, 0.06, Math.abs(z1 - z0) > 0.1 ? L : 0.06), new THREE.MeshLambertMaterial({ color: 0xd8c43a }));
        m.position.set((x0 + x1) / 2, 1.25, (z0 + z1) / 2); m.userData.mapStatic = true; group.add(m);
      };
      const eh = nx - 1.5, ez = nz - 1.5;
      if (M > 0) { tape(-eh, -ez, eh, -ez); tape(-eh, ez, eh, ez); tape(-eh, -ez, -eh, ez); tape(eh, -ez, eh, ez); }
      let pi = 0;
      const post = (x, z) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.5, 0.3), new THREE.MeshLambertMaterial({ color: (pi++ & 1) ? 0xd23a2a : 0xf0f0ea }));
        m.position.set(x, 0.75, z); m.userData.mapStatic = true; group.add(m);
      };
      if (M > 0) {
        for (let x = -eh; x <= eh + 0.1; x += 10) { post(x, -ez); post(x, ez); }
        for (let z = -ez + 10; z < ez - 0.1; z += 10) { post(-eh, z); post(eh, z); }
      }
      group.userData.outskirts = built.map(b => {
        const F = _osFrame(K, b.x, b.z, b.ux, b.uz), [fx, fz] = F.W(b.r.foot.u, b.r.foot.v);
        return { kind: b.kind, x: b.x, z: b.z, foot: { wx: fx, wz: fz },
                 pois: (b.r.pois || []).map(p => { const [wx, wz] = F.W(p.u, p.v); return { wx, wz, y: p.y }; }) };
      });
    } catch (e) { console.warn('[outskirts]', name, e); }
  }
}
// ═══ 🎲 MAP GIMMICKS ═══════════════════════════════════════════════════════════════════════════════════════════════════
// Every map has ONE mechanic that no other map has, and it is part of the place: traffic on the plaza, a crane over the
// warehouse, a boulder in the temple, a flood in the sewer.
//
// Why this exists: the original layouts each carried a gimmick (jump pads, low-gravity domes, oil slicks, ice...). When the
// bespoke layouts replaced them, _bkBegin -> resetMapContents wiped MAP_GIMMICKS, so the maps still ADVERTISED their
// gimmick in MAP_DESCS and had none. This puts them back, on the finished layout, once, the first time the map is played
// (upgradeOldMap) -- after the depth pass and the outskirts, so nothing here is placed inside a wall or a stair.
//
// A gimmick is GIM[map] = (X) => { ... }. X is the kit: where is it free (X.free / X.spots / X.lane), what can I draw
// (X.disc / X.ring / X.mesh / X.box), who can I hurt (X.on(dt, actors) -- the player and every living bot behind one
// interface: hurt, heal, push, lift, root, slow). It composes with whatever MAP_MECH the layout already had.
var GIM = {}, _gimDone = {};
function _gimActors() {
  const out = [];
  if (_mechCanHurt()) out.push(_gimMe);
  for (const b of gameBots) if (!b.dead) out.push(_gimBot(b));
  return out;
}
const _gimBasic = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1, side: THREE.DoubleSide });
const _gimLam = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
function _gimMap(name) {
  if (_gimDone[name] || (!GIM[name] && !LOOK[name]) || !MAP_GROUPS[name] || !MAP_BOUNDS[name]) return;
  _gimDone[name] = true;
  const G = MAP_GROUPS[name], rnd = _thRng(name + ':gimmick'), ups = [], rsts = [], st = { t: 0, hinted: false, hint: null };
  let reach = null;
  const pickups = [], props = [];
  const reachable = (x, z) => {
    if (reach === null) { try { reach = _mdReach(name); } catch (e) { reach = false; } }
    if (!reach) return true;
    const i = Math.floor((x - reach.x0) / reach.CELL), j = Math.floor((z - reach.z0) / reach.CELL);
    return reach.all.has(i * 1000 + j);
  };
  const X = {
    name, G, rnd, state: st, placed: [], arena() { return MAP_BOT_BOUNDS[name] || MAP_BOUNDS[name]; },
    on(fn) { ups.push(fn); }, onReset(fn) { rsts.push(fn); },
    // where an actor has to stand for this gimmick to do something to it -- read by the headless harness, nothing else
    dbg(pts, live, poke) { g_gimDbg[name] = { pts, live, poke }; },
    hint(title, text, color) { st.hint = [title, text, color || '#ffd24a']; },
    announce(title, text, color) { if (_mechCanHurt()) showAnnouncement(title, text, color || '#ffd24a', 1800); },
    // Is this a spot to put a thing: nothing at body height within r, inside the map, not on top of a spawn.
    //   o.open  -- nothing overhead either (sky: lightning, a falling crate, a fire)
    //   o.h     -- how tall "in the way" is (default 2.2)
    //   o.edge  -- keep this far in from the map edge
    free(x, z, r = 1.5, o = {}) {
      const b = MAP_BOT_BOUNDS[name] || MAP_BOUNDS[name], m = o.edge == null ? 6 : o.edge, y1 = o.h || 2.2;
      if (Math.abs(x) > b.halfX - m || Math.abs(z) > b.halfZ - m) return false;
      const vi = MAP_VOID[name] && MAP_VOID[name].inside;               // an irregular outline (public/map-shapes.js): the floor has to be there, a few metres in every way (a close-quarters map is narrow)
      if (vi) { const e = Math.min(m, 3.5); if (!(vi(x, z) && vi(x + e, z) && vi(x - e, z) && vi(x, z + e) && vi(x, z - e))) return false; }
      for (const c of MAP_COLLIDERS[name]) {
        if (c.max.y <= 0.4) continue;
        if (x <= c.min.x - r || x >= c.max.x + r || z <= c.min.z - r || z >= c.max.z + r) continue;
        if (c.min.y < y1) return false;
        if (o.open && c.min.y < 40) return false;
      }
      for (const dz of MAP_GIMMICKS[name].damageZones) {        // not in the lava, the acid, the gas
        if (dz.w) {                                                  // a rect zone can have islands of safe ground in it
          if (!_pointInRotRect(x, z, dz, r + 1)) continue;
          if (dz.safeRects && dz.safeRects.some(sr => _pointInRotRect(x, z, sr, -(r + 0.5)))) continue;
          return false;
        } else if (Math.hypot(x - dz.x, z - dz.z) < (dz.r || 0) + r + 1) return false;
      }
      if (!o.spawns) {
        const sp = MAP_SPAWNS[name];
        for (const k of ['ally', 'enemy']) { const s = sp && sp[k]; if (s && x > s.x0 - 8 - r && x < s.x1 + 8 + r && z > s.z0 - 8 - r && z < s.z1 + 8 + r) return false; }
      }
      return true;
    },
    reachable,
    // n spots spread across the map: farthest-point sampling over the free, reachable ground.
    //   o.pairs -- every spot also has its point-mirror free, and both are returned (so the two teams get the same thing)
    spots(n, o = {}) {
      const b = MAP_BOT_BOUNDS[name] || MAP_BOUNDS[name], r = o.r || 2, edge = o.edge == null ? 8 : o.edge, cand = [];
      for (let k = 0; k < 2200 && cand.length < 260; k++) {
        const x = (rnd() * 2 - 1) * (b.halfX - edge), z = (rnd() * 2 - 1) * (b.halfZ - edge);
        const d = Math.hypot(x, z);
        if ((o.maxR && d > o.maxR) || (o.minR && d < o.minR)) continue;
        if (o.half && z < 0) continue;
        if (!X.free(x, z, r, o) || !reachable(x, z)) continue;
        if (o.pairs && (!X.free(-x, -z, r, o) || !reachable(-x, -z))) continue;
        cand.push([x, z]);
      }
      const out = [], avoid = (o.avoid || []).slice(), sep = o.sep || 14;
      const far = (c) => { let m = 1e9; for (const p of avoid) m = Math.min(m, Math.hypot(c[0] - p[0], c[1] - p[1])); return m; };
      while (out.length < n && cand.length) {
        let best = -1, bd = -1;
        for (let k = 0; k < cand.length; k++) { const d = avoid.length ? far(cand[k]) : (o.near ? -Math.hypot(cand[k][0] - o.near[0], cand[k][1] - o.near[1]) : rnd()); if (d > bd) { bd = d; best = k; } }
        if (avoid.length && bd < sep) break;
        const c = cand.splice(best, 1)[0];
        out.push({ x: c[0], z: c[1] }); avoid.push(c);
        if (o.pairs) { out.push({ x: -c[0], z: -c[1] }); avoid.push([-c[0], -c[1]]); }
      }
      return out;
    },
    // The longest clear run along a line (for a road, a rail, a rolling thing), or null.
    lane(x0, z0, x1, z1, minLen = 20, o = {}) {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.ceil(L / 1.5)), w = o.w || 1.7;
      let best = null, s = -1;
      for (let i = 0; i <= n + 1; i++) {
        const t = Math.min(1, i / n), ok = i <= n && X.free(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, w, { edge: 0, spawns: o.spawns === true, h: o.h || 1.4, open: o.open });
        if (ok && s < 0) s = i;
        if ((!ok || i > n) && s >= 0) { const a = s / n, c = Math.min(1, (i - 1) / n), len = (c - a) * L; if (len >= minLen && (!best || len > best.len)) best = { a, c, len }; s = -1; }
      }
      if (!best) return null;
      return { x0: x0 + (x1 - x0) * best.a, z0: z0 + (z1 - z0) * best.a, x1: x0 + (x1 - x0) * best.c, z1: z0 + (z1 - z0) * best.c, len: best.len };
    },
    disc(x, z, r, c, o = 0.5, y = 0.05) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), _gimBasic(c, o)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); G.add(m); return m; },
    ring(x, z, r, c, o = 0.9, w = 0.3, y = 0.07) { const m = new THREE.Mesh(new THREE.RingGeometry(Math.max(0.05, r - w), r, 36), _gimBasic(c, o)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); G.add(m); return m; },
    mesh(geo, mat, x, y, z) { const m = new THREE.Mesh(geo, typeof mat === 'number' ? _gimLam(mat) : mat); m.position.set(x, y, z); G.add(m); return m; },
    box(x, y, z, w, h, d, c, rot = 0) { return addClearBox(name, x, y, z, w, h, d, c, rot); },
    // a collider that can come and go (a dropped crate, a rising wall)
    addCollider(mesh) { mesh.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(mesh); MAP_COLLIDERS[name].push(b); if (activeMapName === name) wallColliders.push(b); return b; },
    // a pane / barrel / crate that shots can break: it goes on the destructible list with its collider
    destructible(mesh, hp, type, onDestroy) {
      const col = X.addCollider(mesh), d = { mesh, hp, maxHp: hp, type, mapName: name, colliderRef: col, onDestroy };
      mapDestructibles.push(d); return d;
    },
    dropCollider(b) { for (const L of [MAP_COLLIDERS[name], wallColliders]) { const i = L.indexOf(b); if (i >= 0) L.splice(i, 1); } },
    // kind: any MAP_GIMMICKS list, or 'avoid' -- circles that hurt nobody by themselves but that bots keep out of
    zone(kind, o) { const g = MAP_GIMMICKS[name]; (g[kind] || (g[kind] = [])).push(o); return o; },
    removeZone(kind, o) { const L = MAP_GIMMICKS[name][kind], i = L ? L.indexOf(o) : -1; if (i >= 0) L.splice(i, 1); },
    near(a, x, z, r, yMax = 2.6) { return Math.abs(a.x - x) < r && Math.abs(a.z - z) < r && Math.hypot(a.x - x, a.z - z) < r && a.y < yMax; },
    fx(x, y, z, r, c) { try { spawnAbilityAOEFX(new THREE.Vector3(x, y, z), r, c); } catch (e) {} },
    sound(n, x, z, v = 0.7) { try { playSoundEvent(n, { position: new THREE.Vector3(x, 1, z), volume: v, minGap: 120 }); } catch (e) {} },
    flash(c, ms = 160) { try { flashScreen(c, ms); } catch (e) {} },
    // ── the look of a place (LOOK[map]): props go through these ──
    put(g, x, z, rot = 0, solid = false) {
      g.position.set(x, 0, z); g.rotation.y = rot; G.add(g); X.placed.push({ x, z, g });
      if (!solid) g.traverse((o) => { if (o.userData.stand) props.push(o); });
      if (solid) { g.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g); MAP_COLLIDERS[name].push(bb); if (activeMapName === name) wallColliders.push(bb); }
      return g;
    },
    tryPut(g, x, z, rot = 0, r = 0.8, solid = false) {
      if (!X.free(x, z, r + 0.5, {})) return false;
      X.put(g, x, z, rot, solid); return true;
    },
    // n copies of mk(i) over free, reachable ground, spread out; keeps 1.4 m clear of whatever is solid
    scatter(mk, n, o = {}) {
      const sp = X.spots(n, { r: (o.r || 1.4) + 1.4, sep: o.sep || 9, maxR: o.maxR, minR: o.minR, edge: o.edge, pairs: o.pairs, open: o.open, h: o.h || 2.4 });
      sp.forEach((s, i) => X.put(mk(i), s.x, s.z, o.rot != null ? o.rot : rnd() * 6.283, !!o.solid));
      return sp;
    },
    // something lying on the floor that whoever walks onto first picks up. onTake(actor) -> true to consume it.
    pickup(x, z, mesh, r, onTake, life = 60) {
      const p = { x, z, mesh, r, onTake, life }; mesh.position.set(x, mesh.position.y, z); X.G.add(mesh); pickups.push(p); return p;
    },
    // carry an actor along a heading for a moment: a launcher, a conveyor, a current
    carry: (() => {
      const live = new Map();
      ups.push((dt) => {
        for (const [a, c] of live) {
          c.t -= dt;
          if (c.t <= 0 || (a.bot && a.bot.dead)) { live.delete(a); continue; }
          a.push(c.vx * dt, c.vz * dt);
        }
      });
      rsts.push(() => live.clear());
      return (a, vx, vz, dur) => { live.set(a, { vx, vz, t: dur }); };
    })(),
  };
  g_gimX[name] = X;
  ups.push((dt, A) => {
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i]; p.life -= dt;
      let gone = p.life <= 0;
      if (!gone) { p.mesh.rotation.y += dt * 1.6; for (const a of A) if (a.y < 2.6 && Math.hypot(a.x - p.x, a.z - p.z) < p.r && p.onTake(a) !== false) { gone = true; break; } }
      if (gone) { X.G.remove(p.mesh); pickups.splice(i, 1); }
    }
  });
  rsts.push(() => { for (const p of pickups) X.G.remove(p.mesh); pickups.length = 0; });
  try { if (LOOK[name]) LOOK[name](X); } catch (e) { console.warn('[look]', name, e); }
  try { if (GIM[name]) GIM[name](X); } catch (e) { console.warn('[gimmick]', name, e); }
  for (const g of props) _solidProp(name, g);
  const prev = MAP_MECH[name];
  MAP_MECH[name] = {
    reset() { if (prev) prev.reset(); st.t = 0; st.hinted = false; _gimSlowState.map = null; _gimRollState.map = null; for (const f of rsts) { try { f(); } catch (e) {} } },
    update(dt) {
      if (prev) prev.update(dt);
      if (inLobby || countdownActive || !ups.length) return;
      st.t += dt;
      if (!st.hinted && st.hint && _mechCanHurt()) { st.hinted = true; showAnnouncement(st.hint[0], st.hint[1], st.hint[2], 2600); }
      _gimSlowState.map = name; _gimSlowState.v = 1;
      for (const b of gameBots) { b._gimSlow = 1; if (b._gimRootT > 0) { b._gimRootT -= dt; b._gimSlow = 0; } }
      const A = _gimActors();
      for (const f of ups) f(dt, A, st.t);
    },
  };
  g_gimBuilt.push(name);
}
var g_gimBuilt = [], g_gimDbg = {}, g_gimX = {};
var OLD_MAP_TABLES = [_gimDone, g_gimX, g_gimDbg];              // (what taking a map down has to put back, see map-loader.js)
// A rubble heap, a stump, a snowman, a present: one collider per lump big enough to put a foot on (a little inside the
// mesh, as the lumps are turned), so you can climb on it and it stops you.
function _solidProp(name, g) {
  g.updateMatrixWorld(true);
  g.traverse((m) => {
    if (!m.isMesh) return;
    const b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3());
    if (s.y < 0.3 || Math.min(s.x, s.z) < 0.4 || b.max.y > 3.2 || b.max.y < 0.3) return;
    b.min.x += s.x * 0.08; b.max.x -= s.x * 0.08; b.min.z += s.z * 0.08; b.max.z -= s.z * 0.08;
    MAP_COLLIDERS[name].push(b); if (activeMapName === name) wallColliders.push(b);
  });
}
// ═══ 🏷️ MAP LOOK — the things that make a place that place ═════════════════════════════════════════════════════════════
// A layout is walls, floors and cover. What makes it a harbour, a supermarket or a fairground is what is lying about in it:
// the lamp posts on the avenue, the forklift in the aisle, the flare stack over the refinery. LOOK[map] = (X) => { ... } is
// run just before the map's gimmick (same one-time upgrade, same finished layout), and puts that in.
//
// Everything here is made of the same flat-shaded boxes as the rest of the game and shares one material per colour, so the
// merge pass (mergeMapStatics) folds it all into a few draw calls. It never goes where X.free says there is something, and
// it keeps 1.4 m clear of whatever is solid -- so a prop can narrow a passage but never close one.
var LOOK = {};
// ═══ ⏱️ WHEN THE UPGRADES RUN ═══════════════════════════════════════════════════════════════════════════════════════
// Depth, the easter eggs and the outskirts are done to a map the first time it is played, not for all forty at load:
// they cost a few hundred milliseconds each and a player only ever sees one. Always in this order -- the stretching has
// to see the layout as it was built, and the outskirts go round whatever the first two leave -- and always from the
// map's own name as the seed, so every player's copy comes out the same.
function mapFeatureSpotFree(name,x,z,half,height=3.5) {
  const bounds=MAP_BOT_BOUNDS[name] || MAP_BOUNDS[name], v=MAP_VOID[name];
  if(!bounds || Math.abs(x)+half>bounds.halfX-7 || Math.abs(z)+half>bounds.halfZ-7)return false;
  if(_mdSpawnRects(name,12).some(r=>x+half>r.x0 && x-half<r.x1 && z+half>r.z0 && z-half<r.z1))return false;
  for(const dx of [-half,0,half])for(const dz of [-half,0,half]){
    if(v && !(v.rects?v.rects.some(r=>x+dx>=r.x0 && x+dx<=r.x1 && z+dz>=r.z0 && z+dz<=r.z1):Math.abs(x+dx)<=v.halfX && Math.abs(z+dz)<=v.halfZ))return false;
  }
  if(MAP_GIMMICKS[name].damageZones.some(r=>r.w?_pointInRotRect(x,z,r,half):Math.hypot(x-r.x,z-r.z)<r.r+half))return false;
  return !MAP_COLLIDERS[name].some(c=>c.max.y>.12 && c.min.y<height && c.min.x<x+half && c.max.x>x-half && c.min.z<z+half && c.max.z>z-half);
}
function addCentralMapStructure(name) {
  if(!['blank','urban','forest','desert','airport','refinery','big_arena','super_arena'].includes(name))return;
  const g=MAP_GROUPS[name], b=MAP_BOT_BOUNDS[name] || MAP_BOUNDS[name],th=MAP_THEMES[name];
  const candidates=[];
  for(let x=-Math.floor(b.halfX*.4/5)*5;x<=b.halfX*.4;x+=5)for(let z=-Math.floor(b.halfZ*.4/5)*5;z<=b.halfZ*.4;z+=5)candidates.push([x,z]);
  candidates.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b));
  const spot=candidates.find(([x,z])=>mapFeatureSpotFree(name,x,z,5.2,21));
  if(!spot)return;
  const [x,z]=spot,K=_bkit(name),first=MAP_COLLIDERS[name].length;
  for(const dx of [-2.7,2.7])for(const dz of [-2.7,2.7]){
    K.box(x+dx,0,z+dz,.5,18,.5,th.w);K.box(x+dx,0,z+dz,.9,.25,.9,th.c);
  }
  for(let level=1;level<=3;level++){
    const y=level*6,side=level%2?1:-1;
    K.box(x,y-.4,z,6.4,.4,6.4,th.d);
    // Opposite ladders between floors; both the centre and the ground floor remain open.
    addGridLadder(name,x+side*3.65,z,side*Math.PI/2,y-6,y,1.25);
    for(const dz of [-3,3])K.box(x,y,z+dz,5.6,1.1,.3,th.w2);
    K.poi('central tower level '+level,x,z,y);
  }
  for(const c of MAP_COLLIDERS[name].slice(first))if(c.max.y>14)c.tall=true;
  g.userData.centralStructure={x,z,height:18,levels:3};
}
function registerMapStructure(name, mesh, colliderRefs, kind, targetCollider = colliderRefs[0]) {
  const hp = {wood:500,support:900,wall:3000}[kind];
  const index = mapDestructibles.filter(d => d.mapName===name && d.structureKind===kind).length;
  mesh.userData.mapStructure=true;
  mesh.updateWorldMatrix(true,true);
  const bounds=new THREE.Box3().setFromObject(mesh), size=bounds.getSize(new THREE.Vector3());
  const points=[];
  for (const side of [-1,1]) for (let i=0;i<6;i++) {
    const t=i/6, next=(i+1)/6;
    const at = f => {
      const q=.25+f*.5+(Math.round(f*6)%2)*.10, y=bounds.min.y+size.y*(.1+f*.8);
      return mesh.worldToLocal(size.x>=size.z
        ? new THREE.Vector3(bounds.min.x+size.x*q,y,side>0?bounds.max.z+.02:bounds.min.z-.02)
        : new THREE.Vector3(side>0?bounds.max.x+.02:bounds.min.x-.02,y,bounds.min.z+size.z*q));
    };
    points.push(at(t),at(next));
  }
  const cracks=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x291b14,transparent:true,opacity:kind==='wall'?.18:0}));
  mesh.add(cracks);
  const dest={mesh,hp,maxHp:hp,type:'structure',structureKind:kind,mapName:name,
    structureId:`${kind}:${index}`,colliderRef:targetCollider,colliderRefs,cracks};
  // DYNAMIC COVER: it does not stand and then vanish. As it takes fire the top of it breaks off in steps (the wall is
  // 100%, then 74%, then 46% as tall, then gone) and the colliders come down with it, so what you could not shoot or
  // see over, you can. The stage comes from the health alone, so every player's wall is at the same stage.
  dest.stage=0; dest.box0=colliderRefs.map(c=>c.clone()); dest.sy0=mesh.scale.y||1; dest.bottom0=bounds.min.y; dest.ly0=(bounds.min.y-mesh.position.y)/dest.sy0;   // (works for a mesh or a group: it squashes about its bottom)
  mapDestructibles.push(dest);
  return dest;
}
const STRUCTURE_STAGE_HEIGHT = [1, 0.74, 0.46];        // how tall it still is at each stage
const STRUCTURE_STAGE_AT = [0.67, 0.34];               // below this share of its health: stage 1, stage 2
function structureStageFor(ratio) { return ratio <= 0 ? 3 : ratio <= STRUCTURE_STAGE_AT[1] ? 2 : ratio <= STRUCTURE_STAGE_AT[0] ? 1 : 0; }
function applyStructureStage(dest, effects=false) {
  if (!dest.box0) return;
  const stage=Math.min(2,structureStageFor(dest.hp/dest.maxHp)), f=STRUCTURE_STAGE_HEIGHT[stage];
  if (stage===dest.stage) return;
  const grew=stage>dest.stage; dest.stage=stage;
  const m=dest.mesh; m.scale.y=dest.sy0*f; m.position.y=dest.bottom0-m.scale.y*dest.ly0;
  dest.colliderRefs.forEach((c,i)=>{const b=dest.box0[i]; c.min.copy(b.min); c.max.copy(b.max); c.max.y=b.min.y+(b.max.y-b.min.y)*f;});
  if (effects && grew) {
    const box=new THREE.Box3().setFromObject(m), center=box.getCenter(new THREE.Vector3()); center.y=box.max.y;
    spawnStructureDebris(center,dest.structureKind);
    playSoundEvent(dest.structureKind==='wood'?'wood_break':'explosion',{position:center,volume:.3,minGap:80});
  }
}
function setMapStructureHP(dest, hp, effects=true) {
  const before=dest.hp;
  dest.hp=Math.max(0,Math.min(dest.maxHp,hp));
  dest.cracks.material.opacity=(dest.structureKind==='wall'?.18:0)+(1-dest.hp/dest.maxHp)*.77;
  dest.mesh.visible=dest.hp>0;
  if (dest.hp>0) applyStructureStage(dest,effects);
  for (const c of dest.colliderRefs) {
    const i=wallColliders.indexOf(c);
    if (dest.hp<=0 && i>=0) wallColliders.splice(i,1);
    else if (dest.hp>0 && i<0) wallColliders.push(c);
  }
  if (effects && before>0 && dest.hp<=0) {
    const box=new THREE.Box3().setFromObject(dest.mesh), center=box.getCenter(new THREE.Vector3());
    spawnStructureDebris(center,dest.structureKind);
    playSoundEvent(dest.structureKind==='wood'?'wood_break':'explosion',{position:center,volume:.55,minGap:80});
  }
}
function spawnStructureDebris(origin, kind) {
  const shards=[], rnd=_thRng(`${origin.x}:${origin.z}:${kind}`);
  for (let i=0;i<18;i++) {
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(.12+rnd()*.20,.08+rnd()*.12,kind==='wood'?.45:.20),
      new THREE.MeshLambertMaterial({color:kind==='wood'?0x765434:0x696963,transparent:true}));
    mesh.position.copy(origin); mesh.rotation.set(rnd()*3,rnd()*3,rnd()*3);scene.add(mesh);
    shards.push({mesh,velocity:new THREE.Vector3((rnd()-.5)*7,2+rnd()*4,(rnd()-.5)*7)});
  }
  const born=performance.now();let prev=born;
  const tick=()=>{
    const now=performance.now(),age=(now-born)/1000,dt=Math.min(.05,(now-prev)/1000);prev=now;
    if(age>1.3){for(const s of shards){scene.remove(s.mesh);s.mesh.geometry.dispose();s.mesh.material.dispose();}return;}
    for(const s of shards){s.velocity.y-=12*dt;s.mesh.position.addScaledVector(s.velocity,dt);s.mesh.rotation.x+=dt*4;s.mesh.material.opacity=Math.min(1,(1.3-age)*3);}
    requestAnimationFrame(tick);
  };requestAnimationFrame(tick);
}
function addBreakableMapWalls(name) {
  if (!['urban','warehouse','airport','refinery','big_arena','super_arena','big_harbor','lockdown','desert','foundry','chernobyl','temple'].includes(name)) return;
  const group=MAP_GROUPS[name];let count=0;
  for (const mesh of group.children.slice()) {
    if (count>=6 || !mesh.isMesh || !['wall','cover'].includes(mesh.userData.thCls)) continue;
    const b=new THREE.Box3().setFromObject(mesh), s=b.getSize(new THREE.Vector3());
    if (b.min.y<-.1 || b.min.y>.3 || s.y<2.2 || s.y>7 || Math.min(s.x,s.z)>1.3 || Math.max(s.x,s.z)<4 || Math.max(s.x,s.z)>14) continue;
    if (_mdSpawnRects(name,18).some(r => b.max.x>r.x0 && b.min.x<r.x1 && b.max.z>r.z0 && b.min.z<r.z1)) continue;
    // No load-bearing walls, perimeter walls or walls touching spawn shielding.
    const cols=MAP_COLLIDERS[name], refs=cols.filter(c => c.min.distanceTo(b.min)<.05 && c.max.distanceTo(b.max)<.05);
    if(refs.length!==1 || cols.some(c=>c!==refs[0] && c.min.y>=b.max.y-.1 && c.max.y>b.max.y+.2 && c.min.x<b.max.x && c.max.x>b.min.x && c.min.z<b.max.z && c.max.z>b.min.z)) continue;
    registerMapStructure(name,mesh,refs,'wall'); count++;
  }
}
function addOpenLaneCover(name) {
  if (!['urban','warehouse','airport','big_arena','super_arena','big_harbor','carrier','refinery','studio','lockdown'].includes(name)) return;
  const group = MAP_GROUPS[name], bounds = MAP_BOT_BOUNDS[name] || MAP_BOUNDS[name], theme = MAP_THEMES[name];
  if (!group || !bounds || !theme) return;
  const placed = group.userData.laneCover = [], K = _bkit(name);
  const floorAt = (x,z) => {
    const v = MAP_VOID[name];
    return !v || (v.rects ? v.rects.some(r => x>=r.x0 && x<=r.x1 && z>=r.z0 && z<=r.z1)
      : Math.abs(x)<=v.halfX && Math.abs(z)<=v.halfZ);
  };
  const available = (x,z,turn) => {
    const hx = turn ? 5.5 : 8, hz = turn ? 8 : 5.5;
    if (Math.abs(x)+hx+3>=bounds.halfX || Math.abs(z)+hz+3>=bounds.halfZ) return false;
    if (Object.values(MAP_SPAWNS[name] || {}).some(r => x+hx>r.x0-12 && x-hx<r.x1+12 && z+hz>r.z0-12 && z-hz<r.z1+12)) return false;
    if ((MAP_LADDERS[name] || []).some(l => { const p=mapLadderPose(l); return Math.abs(p.x-x)<hx+3 && Math.abs(p.z-z)<hz+3; })) return false;
    for (const dx of [-hx,0,hx]) for (const dz of [-hz,0,hz]) if (!floorAt(x+dx,z+dz)) return false;
    if (MAP_COLLIDERS[name].some(c => c.max.y>.55 && c.min.y<4 && c.max.x>x-hx && c.min.x<x+hx && c.max.z>z-hz && c.min.z<z+hz)) return false;
    if (MAP_GIMMICKS[name].damageZones.some(r => r.w ? _pointInRotRect(x,z,r,9) : Math.hypot(x-r.x,z-r.z)<r.r+9)) return false;
    const origin = new THREE.Vector3(x,1.4,z);
    const open = (dx,dz) => {
      const ray = new THREE.Ray(origin,new THREE.Vector3(dx,0,dz)), hit = new THREE.Vector3();
      return !MAP_COLLIDERS[name].some(c => ray.intersectBox(c,hit) && origin.distanceTo(hit)<18);
    };
    return (open(1,0)&&open(-1,0)) || (open(0,1)&&open(0,-1));
  };
  const build = (x,z,turn,side = 1) => {
    const collect = fn => {
      const children=new Set(group.children), start=MAP_COLLIDERS[name].length;
      fn();
      const root=new THREE.Group();group.add(root);
      for (const o of group.children.slice()) if(o!==root && !children.has(o)) root.add(o);
      return {root,refs:MAP_COLLIDERS[name].slice(start)};
    };
    const point = (u,v) => turn ? [x-side*v,z+side*u] : [x+side*u,z+side*v];
    const detail = (u,y,v,w,h,d,c,surface='metal') => {
      const [px,pz]=point(u,v);
      const m=new THREE.Mesh(new THREE.BoxGeometry(turn?d:w,h,turn?w:d),new THREE.MeshLambertMaterial({color:c}));
      m.position.set(px,y,pz); m.userData.mapStatic=true; m.userData.mapSurface=surface; group.add(m);
    };
    const box = (u,v,w,h,d,c) => {
      const [px,pz]=point(u,v), m=K.box(px,0,pz,turn?d:w,h,turn?w:d,c);
      const surface='wood';
      m.userData.mapSurface=surface;
      const trim=_thShade(theme.d,.65);
      // Flush corner guards and straps; no extra collision edges on climbable cover.
      for (const du of [-w/2+.07,w/2-.07]) for (const dv of [-d/2+.07,d/2-.07])
        detail(u+du,h/2,v+dv,.16,h,.16,trim);
      for (const y of [.14,h-.14]) {
        detail(u,y,v,w+.025,.10,d+.025,trim);
      }
      for (const dv of [-d/2-.008,d/2+.008]) {
        detail(u,h*.54,v+dv,w*.30,h*.20,.02,_thShade(c,1.20),surface);
        for (const du of [-w*.3,w*.3]) detail(u+du,h*.55,v+dv,.18,.10,.025,trim);
      }
    };
    for (const spec of [[2,-1.3,3.2,2.3,2.8,theme.c],[3.2,2.8,1.8,1,1.8,theme.c]]) {
      const part=collect(()=>box(...spec));registerMapStructure(name,part.root,part.refs,'wood');
    }
    const platform=collect(()=>{
      const [px,pz]=point(-2.5,2.2);
      K.box(px,1.25,pz,3,.25,3,theme.w2).userData.mapSurface='metal';
      K.box(px,0,pz,.45,1.25,.45,0xb07c28);
      for (const y of [.3,.9]) detail(-2.5,y,2.2,.47,.12,.47,0x292923);
      for (const du of [-1.25,1.25]) for (const dv of [-1.25,1.25]) detail(-2.5+du,.625,2.2+dv,.12,1.25,.12,theme.d);
    });
    registerMapStructure(name,platform.root,platform.refs,'support',platform.refs[platform.refs.length-1]);
    const [rx,rz]=point(-7,2.2);
    addRamp(name,rx,rz,turn?0:side,turn?side:0,{ width:2.5,run:3,rise:1.5,landing:1,color:theme.d,landColor:theme.w2,lipColor:theme.a });
    placed.push({x,z,turn});
  };
  for (const fz of [.25,.5,0]) for (const fx of [-.58,-.3,0,.3,.58]) {
    if (placed.length>=6 || (!fz && fx>=0)) continue;
    const x=Math.round(bounds.halfX*fx), z=Math.round(bounds.halfZ*fz);
    for (const turn of [false,true]) {
      if (!available(x,z,turn) || !available(-x,-z,turn)) continue;
      build(x,z,turn); build(-x,-z,turn,-1); break;
    }
  }
}
function mapRealismTexture(kind) {
  const tex=surfTex('map-realism:'+kind,512,(ctx,s)=>{
    const rnd=_thRng('realism:'+kind);
    ctx.fillStyle=kind==='brick'?'#9b958a':kind==='bark'?'#b5aa98':'#bfc5c8';ctx.fillRect(0,0,s,s);
    if(kind==='brick'){
      const h=32,w=96;
      for(let row=0;row<s/h;row++)for(let x=-w;x<s+w;x+=w){
        const v=150+Math.floor(rnd()*65),xx=x+(row%2)*w/2;
        ctx.fillStyle='rgb('+v+','+(v-8)+','+(v-16)+')';ctx.fillRect(xx+2,row*h+2,w-4,h-4);
        ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(xx+3,row*h+3,w-6,1);
      }
      _grain(ctx,s,rnd,{n:10000,a:.12,r:1});
    }else if(kind==='bark'){
      for(let i=0;i<160;i++){
        const x=rnd()*s;ctx.strokeStyle=i%3?'rgba(40,32,22,.28)':'rgba(245,232,198,.22)';ctx.lineWidth=1+rnd()*4;
        ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x-12,rnd()*s,x+12,rnd()*s,x,s);ctx.stroke();
      }
      _grain(ctx,s,rnd,{n:7000,a:.18,r:2});
    }else{
      for(let y=0;y<s;y+=16){ctx.fillStyle='#8d969b';ctx.fillRect(0,y,s,3);ctx.fillStyle='#e1e5e6';ctx.fillRect(0,y+4,s,2);}
      for(let x=32;x<s;x+=128)for(let y=8;y<s;y+=128){ctx.fillStyle='#626e75';ctx.fillRect(x,y,4,4);}
      _grain(ctx,s,rnd,{n:4000,a:.08,r:1});
    }
  });
  tex.userData.mapSurface=true;return tex;
}
// Detail hugs existing surfaces. It never adds cover, narrows a doorway, or changes a collider.
function addMapRealism(name) {
  if(!['urban','warehouse','forest'].includes(name))return;
  const G=MAP_GROUPS[name];if(!G || G.userData.realism)return;
  const stats=G.userData.realism={surfaces:0,fixtures:0,racks:0,trees:0,drains:0};
  G.updateMatrixWorld(true);
  const detail=_thBuf(),leafPositions=[],leafUV=[],rnd=_thRng(name+':realism');
  const box=(x,y,z,w,h,d,c)=>_thBox(detail,_TH_WORLD,x,y,z,w,h,d,c);
  const surface=(m,kind)=>{
    mapSurfaceUV(m);
    const old=m.material,mat=new THREE.MeshPhongMaterial({color:old.color,side:old.side,vertexColors:!!m.geometry.attributes.color,
      map:mapRealismTexture(kind),bumpMap:mapRealismTexture(kind),bumpScale:kind==='bark'?.09:.035,
      shininess:kind==='sheet'?35:8,specular:kind==='sheet'?0x606970:0x292a25});
    m.material=mat;m.receiveShadow=true;stats.surfaces++;
  };
  const groundFree=(x,z,r)=>!(MAP_COLLIDERS[name]||[]).some(b=>b.min.y<1.8 && b.max.y>.15 && x>b.min.x-r && x<b.max.x+r && z>b.min.z-r && z<b.max.z+r);
  for(const m of G.children.slice()){
    const p=m.userData.thDims;
    if(!m.isMesh || !p || Array.isArray(m.material) || m.material.transparent || m.userData.mapStructure)continue;
    const b=new THREE.Box3().setFromObject(m),sz=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
    const thin=Math.min(sz.x,sz.z),long=Math.max(sz.x,sz.z),alongX=sz.x>sz.z;
    if(name==='urban' && thin<1.3 && long>4 && sz.y>3 && m.userData.thCls!=='perimeter'){
      surface(m,'brick');
      if(stats.fixtures>=28 || b.min.y>10)continue;
      const nx=alongX?0:-Math.sign(c.x||1),nz=alongX?-Math.sign(c.z||1):0;
      const face=thin/2,at=(u,y,v,w,h,d,col)=>box(c.x+(alongX?u:nx*(face+v)),y,c.z+(alongX?nz*(face+v):u),alongX?w:d,h,alongX?d:w,col);
      const y=Math.max(b.min.y+sz.y*.64,2.9);
      at(0,y,.22,1.45,.8,.42,0xb1b6b4);at(0,y,.44,1.16,.57,.025,0x354149);
      for(let k=-3;k<=3;k++)at(k*.15,y,.46,.035,.53,.025,0x7b868b);
      at(-.53,y-.52,.12,.12,.35,.24,0x687478);at(.53,y-.52,.12,.12,.35,.24,0x687478);
      const u=long/2-.3;
      at(u,b.min.y+sz.y/2,.1,.12,sz.y,.12,0x555f61);
      for(let yy=b.min.y+.5;yy<b.max.y;yy+=1.8)at(u,yy,.12,.22,.08,.16,0x919a97);
      stats.fixtures++;
    }
    if(name==='warehouse' && m.userData.thCls==='perimeter')surface(m,'sheet');
    if(name==='warehouse' && m.userData.warehouseRack){
      stats.racks++;
      const x0=b.min.x,x1=b.max.x,z0=b.min.z,z1=b.max.z,h=sz.y;
      m.material=m.material.clone();m.material.color.setHex(0x4f5558);
      for(let z=z0+.15;z<z1;z+=3.2)for(const x of [x0+.08,x1-.08])box(x,b.min.y+h/2,z,.14,h,.14,0x416377);
      for(let level=0;level<3;level++){
        const y=b.min.y+.15+level*h/3;
        for(const x of [x0-.025,x1+.025]){
          box(x,y,(z0+z1)/2,.13,.19,sz.z,0xc18432);
          for(let z=z0+.9;z<z1-.45;z+=1.65){
            const hh=.5+rnd()*.35,col=[0xa98b61,0x8e7659,0xb49a74][Math.floor(rnd()*3)];
            box(x,y+.18+hh/2,z,.17,hh,1.4,col);
            box(x+(x<c.x?-.095:.095),y+.18+hh/2,z,.025,.13,.42,0xd9d2bb);
          }
        }
      }
    }
    if(name==='forest' && m.userData.realTree){
      surface(m,'bark');stats.trees++;
      for(let k=0;k<6;k++){
        const a=k*Math.PI/3,dx=Math.cos(a),dz=Math.sin(a);
        const r=Math.max(sz.x,sz.z)*.44,x=c.x+dx*r,z=c.z+dz*r;
        const points=[new THREE.Vector3(x-dz*.2,.005,z+dx*.2),new THREE.Vector3(x+dz*.2,.005,z-dx*.2),new THREE.Vector3(x+dx*.9,.005,z+dz*.9),new THREE.Vector3(x,.28,z)];
        for(const indices of [[0,1,3],[1,2,3],[2,0,3]]){
          const v=indices.map(i=>points[i]),n=new THREE.Vector3().subVectors(v[1],v[0]).cross(new THREE.Vector3().subVectors(v[2],v[0])).normalize();
          for(const p of v){detail.p.push(p.x,p.y,p.z);detail.n.push(n.x,n.y,n.z);detail.c.push(.27,.23,.16);}
        }
      }
      const r=Math.max(sz.x,sz.z)*1.2;
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        leafPositions.push(c.x+(u-.5)*r*2,.006,c.z+(v-.5)*r*2);leafUV.push(u,v);
      }
    }
  }
  if(name==='urban' || name==='warehouse'){
    const points=name==='urban'?[-48,-30,30,48].flatMap(z=>[[-10.8,z],[10.8,z],[z,-10.8],[z,10.8]]):[-42,0,42].flatMap(z=>[[-22,z],[22,z],[-34,z],[34,z]]);
    for(const [x,z] of points){
      if(!groundFree(x,z,1))continue;stats.drains++;
      box(x,.012,z,1.3,.018,.75,0x666d6b);box(x,.023,z,1.1,.018,.56,0x242d30);
      for(let i=-4;i<=4;i++)box(x+i*.11,.038,z,.045,.025,.55,0x737b78);
      if(name==='warehouse')for(const s of [-1,1])for(let k=0;k<4;k++)box(x+s*.8,.015,z-.4+k*.25,.22,.02,.13,k%2?0x323638:0xbd9c45);
    }
  }
  if(leafPositions.length){
    const tex=surfTex('forest-leaf-litter',256,(ctx,s)=>{
      ctx.clearRect(0,0,s,s);const r=_thRng('leaf-litter');
      for(let i=0;i<1100;i++){
        const x=r()*s,y=r()*s,fade=Math.max(0,1-Math.pow(Math.hypot(x-s/2,y-s/2)/(s*.48),2));
        ctx.globalAlpha=fade*.65;ctx.fillStyle=['#6d6240','#8b764c','#53603c','#a18a58'][i%4];
        ctx.beginPath();ctx.ellipse(x,y,1+r()*3,.6+r()*1.5,r()*Math.PI,0,Math.PI*2);ctx.fill();
      }ctx.globalAlpha=1;
    });
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(leafPositions,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(leafUV,2));geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,new THREE.MeshPhongMaterial({map:tex,transparent:true,opacity:.85,depthWrite:false,side:THREE.DoubleSide,shininess:1,polygonOffset:true,polygonOffsetFactor:-1}));
    m.receiveShadow=true;m.userData.themeDecor=true;G.add(m);
  }
  _thMesh(G,detail,false);
  stats.detailBoxes=detail.boxes;
}
// the land, as rectangles [x0, x1, z0, z1, kind]: sand, or the planks of a pier
const ATOLL_LAND = (() => {
  const half = [   // the half that is z < 0; each is turned through 180 degrees for the other half
    [-70, 84, -84, -70, 'sand'], [-84, 84, -70, -52, 'sand'],                    // the north strip, with the north-west corner bitten off
    [84, 110, -76, -60, 'sand'],                                                 // the spit out of the north-east corner
    [-5, 5, -52, -18, 'wood'],                                                   // the jetty to the islet
    [-34, -28, -52, -40, 'sand'], [-40, -22, -40, -26, 'sand'],                  // the north-west sandbar and the causeway to it
  ];
  const out = [];
  for (const r of half) { out.push(r); out.push([-r[1], -r[0], -r[3], -r[2], r[4]]); }
  out.push([-84, -52, -52, 52, 'sand'], [52, 84, -52, 52, 'sand']);              // west and east strips
  out.push([-18, 18, -18, 18, 'sand']);                                          // the islet
  for (const s of [-1, 1]) { const a = s * 42, b = s * 52, c = s * 34; out.push([Math.min(a, b), Math.max(a, b), -4, 4, 'wood'], [Math.min(c, a), Math.max(c, a), -8, 8, 'wood']); }   // the two docks: the walk out, and the wide end
  return out;
})();

// ── what a theme puts on its walls ──
Object.assign(TH_WALL_MOTIFS, {
  industrial({ at, len, h, thick, th, rnd }) {
    if (len < 8) return;
    const n = Math.floor(len / 9);
    for (let i = 0; i < n; i++) at(-len / 2 + 4 + i * (len - 8) / Math.max(1, n - 1 || 1), h / 2 + 0.9, (rnd() - 0.5) * thick * 0.5, 1.6, 1.0, 1.4, 0x5a5f66);
    at(0, h / 2 + 0.6, thick * 0.3, len * 0.8, 0.32, 0.32, 0xb0452a);
  },
  ice({ at, len, h, thick, th, rnd }) {
    at(0, h / 2 + 0.45, 0, len + 0.5, 0.7, thick + 0.5, 0xffffff);
    const n = Math.min(10, Math.floor(len / 2.4));
    for (let i = 0; i < n; i++) for (const f of [-1, 1]) at(-len / 2 + len * (i + 0.5) / n, h / 2 - 0.5, f * (thick / 2 + 0.25), 0.28, 0.9 + rnd() * 0.9, 0.28, 0xcfe9f7);
  },
  desert({ at, len, h, thick, light, th }) {
    at(0, -h / 2 + h * 0.2, 0, len + 0.1, 0.5, thick + 0.1, _thShade(th.w2, 0.9));
    at(0, -h / 2 + h * 0.8, 0, len + 0.1, 0.5, thick + 0.1, _thShade(th.w2, 0.9));
    const n = Math.floor(len / 2.4);
    for (let i = 0; i < n; i++) if (i % 2 === 0) at(-len / 2 + 1.2 + i * 2.4, h / 2 + 0.7, 0, 1.2, 0.8, thick + 0.2, light);
  },
  fire({ at, len, h, thick, th, rnd }) {
    at(0, -h / 2 + 0.7, 0, len + 0.1, 0.3, thick + 0.1, th.a, true);
    const n = Math.min(12, Math.floor(len / 2.2));
    for (let i = 0; i < n; i++) {
      const f = rnd() < 0.5 ? -1 : 1, ch = 0.7 + rnd() * 2.0;
      at(-len / 2 + len * (i + 0.5) / n, -h / 2 + 1.2 + rnd() * (h - 3), f * (thick / 2 + 0.05), 0.16, ch, 0.08, th.t, true);
    }
  },
  space({ at, len, h, thick, th, rnd }) {
    const n = Math.min(12, Math.floor(len / 2.6));
    for (let i = 0; i < n; i++) for (const f of [-1, 1]) at(-len / 2 + len * (i + 0.5) / n, -h / 2 + h * 0.5, f * (thick / 2 + 0.04), 0.5, 0.5, 0.08, rnd() < 0.5 ? th.t : th.a, true);
    if (len < 40) { at(0, h / 2 + 1.5, 0, 0.14, 2.6, 0.14, 0x8a929c); at(0, h / 2 + 2.9, 0, 0.4, 0.3, 0.4, 0xff4a3a, true); }
  },
  urban({ at, len, h, thick, th, rnd }) {
    if (len < 8) return;
    const n = Math.floor(len / 10);
    for (let i = 0; i < n; i++) at(-len / 2 + 4 + i * (len - 8) / Math.max(1, n - 1 || 1), h / 2 + 0.8, (rnd() - 0.5) * thick * 0.4, 1.8, 1.0, 1.4, 0x7a7f84);
    at(0, -h / 2 + h * 0.3, 0, len + 0.14, 0.18, thick + 0.14, th.a);
  },
  carnival({ at, len, h, thick, th, rnd }) {
    const n = Math.min(22, Math.floor(len / 1.6));
    for (let i = 0; i < n; i += 2) at(-len / 2 + len * (i + 0.5) / n, 0, 0, len / n, h - 0.5, thick + 0.1, th.w2);
    const bulbs = Math.min(16, Math.floor(len / 2));
    for (let i = 0; i < bulbs; i++) at(-len / 2 + len * (i + 0.5) / bulbs, h / 2 - 0.4, thick / 2 + 0.15, 0.3, 0.3, 0.3, i % 2 ? th.a : th.wl, true);
  },
});

// ── music only an old map plays ──
Object.assign(MUSIC_TRACKS, {
  heaven: { bpm: 66, bars: 8, mix: { choir: 1.9, drone: 1.4, pluck: 1.25, bell: 1.25, drums: 0.9 }, send: { choir: 0.85, pluck: 0.6, bell: 0.9 }, bar(b) {
    const R = 50, P = [0, 4, 5, 3, 0, 2, 5, 4], c = P[b], ch = _mChord(R, 'lydian', c, 0), top = _mNote(R, 'lydian', c, 1), ev = [];
    ev.push(_mE(0, 16, 'choir', ch.concat([top]), 0.8)); ev.push(_mE(0, 16, 'drone', [_mNote(R, 'lydian', c, -2)], 0.7));
    const arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, top + 12, ch[2] + 12, ch[1] + 12, ch[0] + 12, ch[1] + 12];
    for (let k = 0; k < 8; k++) ev.push(_mE(k * 2, 2.6, 'pluck', [arp[k]], 0.45));
    if (b % 2 === 0) { ev.push(_mE(0, 8, 'bell', [_mNote(R, 'lydian', c, 2)], 0.5)); ev.push(_mE(8, 8, 'bell', [_mNote(R, 'lydian', c + 2, 2)], 0.45)); }
    else ev.push(_mE(4, 8, 'bell', [_mNote(R, 'lydian', c + 4, 2), _mNote(R, 'lydian', c + 6, 2)], 0.35));
    if (b === 0 || b === 4) ev.push(_mE(0, 1, 'tim', null, 0.55));
    if (b === 7) ev.push(_mE(6, 10, 'riser', null, 0.4));
    return ev;
  } },  sleigh: { bpm: 118, bars: 8, mix: { pad: 0.7, bass: 1.0, pluck: 1.1, bell: 1.6, drums: 0.9 }, send: { pad: 0.4, pluck: 0.3, bell: 0.7 }, bar(b) {                      // a holiday: sleigh bells, an oom-pah, a bright tune
    const R = 57, P = [0, 0, 3, 0, 0, 5, 3, 4], c = P[b], ch = _mChord(R, 'major', c, 0), root = _mNote(R, 'major', c, -1), ev = [];
    ev.push(_mE(0, 16, 'pad', ch, 0.4));
    for (let s = 0; s < 16; s += 2) ev.push(_mE(s, 1, 'hat', null, s % 4 === 0 ? 0.3 : 0.22));                          // the bells on the harness
    for (const s of [0, 8]) ev.push(Object.assign(_mE(s, 3, 'bass', [root], 0.7), { w: 'triangle' }));
    for (const s of [4, 12]) ev.push(_mE(s, 2, 'pluck', [ch[0] + 12, ch[1] + 12, ch[2] + 12], 0.3));
    const T = [[0, 4], [2, 4], [4, 5], [6, 4], [8, 7], [10, 5], [12, 4], [14, 2]], U = [[0, 5], [2, 4], [4, 2], [6, 4], [8, 5], [10, 4], [12, 2], [14, 0]];
    for (const [s, deg] of (b % 2 ? U : T)) ev.push(_mE(s, 2, 'bell', [_mNote(R, 'major', deg + (c ? 0 : 0), 1)], 0.5));
    for (const s of [0, 8]) ev.push(_mE(s, 1, 'kick', null, 0.45));
    return ev;
  } },  lounge: { bpm: 76, bars: 8, mix: { pad: 0.9, bass: 0.9, bell: 1.0, pluck: 0.7, drums: 0.6 }, send: { pad: 0.5, bell: 0.7, pluck: 0.4 }, bar(b) {                                // a hotel bar: seventh chords, a walking bass, a vibraphone
    const R = 48, P = [1, 4, 0, 5, 1, 4, 0, 3], c = P[b], ch = _mChord(R, 'major', c, 0), sev = _mNote(R, 'major', c + 6, 0), ev = [];
    ev.push(_mE(0, 16, 'pad', ch.concat([sev]), 0.55));
    const W = [0, 4, 7, 4]; for (let k = 0; k < 4; k++) ev.push(Object.assign(_mE(k * 4, 3.4, 'bass', [_mNote(R, 'major', c, -1) + W[(k + b) % 4] * (k % 2 ? 1 : 0)], 0.6), { w: 'triangle', cut: 500 }));
    const V = [[2, 6], [5, 8], [8, 7], [11, 9], [14, 6]]; for (const [s, deg] of V) if ((s + b) % 3 !== 1) ev.push(_mE(s, 5, 'bell', [_mNote(R, 'major', c + deg - 6, 1)], 0.42));
    for (const s of [4, 12]) ev.push(_mE(s, 1, 'hat', null, 0.3)); for (const s of [2, 6, 10, 14]) ev.push(_mE(s, 1, 'hat', null, 0.14));
    for (const s of [0, 10]) ev.push(_mE(s, 1, 'kick', null, 0.4));
    return ev;
  } },});

// ── the two passes ──
function themeOldMap(name) {
  const th = MAP_THEMES[name], run = (what, step) => { try { step(name); } catch (e) { console.warn('[theme]', what, name, e); } };
  if (!MAP_GROUPS[name] || !th) return;
  run('layout', () => _BESPOKE[name]?.());
  if (MAP_GROUPS[name].userData.authoredVolcano) { th.customDetail = true; return; }
  run('dress', () => {
    for (const step of [raiseThemedMapBoundaries, addThemedCombatStores, refineMapIdentity, protectThemedMapSpawns, themeHollowBuildings, themePlaceBuildings, themeRecolorMap, themePlaceProps]) step(name);
    if (name === 'volcano') buildVolcanoScenery();
    buildMapScenery(name);
  });
}
// Always in this order: the stretching has to see the layout as it was built, and the outskirts go round whatever the first ones leave.
function upgradeOldMap(name) {
  const g = MAP_GROUPS[name], shape = id => PVP_SHAPES.apply(id);
  if (!g || g._upgraded || !MAP_THEMES[name]) return;
  g._upgraded = true;
  const steps = g.userData.authoredVolcano ? [_gimMap]
    : [_depthMap, addCentralMapStructure, addOpenLaneCover, addBreakableMapWalls, _eggsMap, _outskirtsMap, shape, _gimMap, addMapRealism, addMapWear, shape,
       () => { g._weathered = false; weatherMapGroup(g); }];
  for (const step of steps) try { step(name); } catch (e) { console.warn('[upgrade]', step.name, name, e); }
}
