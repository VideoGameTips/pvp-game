// 🏘️ THEMED MAPS: how a map with an entry in MAP_THEMES (game.js) is built, detailed and worn. Only D-Day's battlefield, the towers, the Warden's pit and
// the maps from before the remake have one, so this is fetched with them (map-list.js, packs.js) and is not part of the page.
//
//   _bkBegin, _bkit …      the kit those layouts are written with (_BESPOKE: id -> its layout)
//   themeMap(id)           the layout, clear starts, and what each box is (planOwnMap in map-loader.js)
//   _depthMap, _eggsMap    taller buildings and raised decks; things to find
//   addMapWear(id)         stains, cracks, scorch marks and rubble
//   _upgradeMap(id)        those three, in that order, and dressThemeMap(id): windows, trims, signs

// Empties a map so a layout can be built on top of it: every child out of the
// group, every collider and gimmick dropped. _bkBegin starts here, so all 42
// _BESPOKE layouts go through it, and so do the generated-layout maps. (It used
// to be named for the generator and to live down inside it, which read as if
// the generator were its only caller.)
function resetMapContents(name) {
  if (isArchivedLobbyMap(name)) return;
  const group = MAP_GROUPS[name];
  if (!group) return;
  while (group.children.length) {
    const child = group.children.pop();
    if (child.parent) child.parent.remove(child);
  }
  MAP_COLLIDERS[name] = [];
  MAP_LADDERS[name] = [];
  MAP_GIMMICKS[name] = { damageZones: [], jumpPads: [], iceZones: [], oilZones: [], lowGravZones: [] };
}
function addMapMesh(mapName, mesh, collide = false) {
  MAP_GROUPS[mapName].add(mesh);
  if (collide) {
    mesh.updateMatrixWorld(true);
    pushMeshColliders(MAP_COLLIDERS[mapName], mesh);
  }
}
// 🪜 A wall-mounted ladder: a safety-yellow climb strip (the actual collider —
// any tall wall is already climbable via the wall-scramble move, this just
// marks WHERE so it reads as a real route instead of an accidental exploit)
// plus dark rung lines purely for silhouette. x/z/fromY/toY are world units
// (already s-scaled by the caller, matching addGridStairs' convention).
function addGridLadder(name, x, z, rotY, fromY, toY, width = 1.15) {
  const height = toY - fromY;
  if (height <= 0.5) return;
  const anchor = new THREE.Mesh(new THREE.BoxGeometry(width,height,.14),new THREE.MeshBasicMaterial({ visible:false }));
  anchor.visible = false;
  anchor.userData.mapStatic = true;
  anchor.position.set(x,fromY+height/2,z); anchor.rotation.y = rotY;
  addMapMesh(name,anchor,false);
  const ladder = { anchor, width };
  (MAP_LADDERS[name] ||= []).push(ladder);
  const sinR = Math.sin(rotY), cosR = Math.cos(rotY);
  for (const side of [-1,1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(.08,height+.65,.09),new THREE.MeshLambertMaterial({ color:0xffcc33 }));
    rail.position.set(x+side*cosR*width/2,fromY+(height+.65)/2,z-side*sinR*width/2);
    rail.userData.mapStatic = true;
    rail.rotation.y = rotY; addMapMesh(name,rail,false);
  }
  const rungCount = Math.max(3, Math.floor(height / 0.5));
  for (let i = 1; i < rungCount; i++) {
    const ry = fromY + i * (height / rungCount);
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.82, 0.06, 0.05),
      new THREE.MeshLambertMaterial({ color: 0x2a2a2a })
    );
    mesh.position.set(x + sinR * 0.1, ry, z + cosR * 0.1);
    mesh.userData.mapStatic = true;
    mesh.rotation.y = rotY;
    addMapMesh(name, mesh, false);
  }
  return ladder;
}
const _thMix = (a, b, f) => {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * f) << 16) | (Math.round(ag + (bg - ag) * f) << 8) | Math.round(bb * f + ab * (1 - f));
};
// What a box in a grid map is, from its size and where it sits.
function _thClass(m) {
  const g = m.geometry, p = g && g.parameters;
  if (!g || g.type !== 'BoxGeometry' || !p) return null;
  const w = p.width, h = p.height, d = p.depth, len = Math.max(w, d), y = m.position.y;
  if (len >= 90 && h >= 3) return 'perimeter';
  if (len >= 60 && h < 1.2 && y > 6) return 'roof';
  if (h < 0.7 && y < 1) return 'floor';
  if (h < 0.7) return 'deck';
  if (h >= 5.5) return 'wall';
  if (h < 0.06 || (w < 0.4 && d < 0.4)) return null;
  return 'cover';
}
// What each box of a themed map is, noted before the surface pass rebuilds every geometry: a rebuilt one no longer remembers its own size.
function noteMapBoxes(name) {
  for (const m of MAP_GROUPS[name].children) {
    const p = m.geometry?.type === 'BoxGeometry' && m.isMesh && m.geometry.parameters;
    if (!p) continue;
    m.userData.thDims = { w: p.width, h: p.height, d: p.depth };
    m.userData.thCls = _thClass(m);
  }
  if (MAP_THEMES[name].sky != null) MAP_GROUPS[name]._skyColor = MAP_THEMES[name].sky;
}
const _TH_WORLD = { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } };
// What a theme puts on its walls (old-map-dressing.js adds those of the old maps).
const TH_WALL_MOTIFS = {
  nature({ at, len, h, thick, th, rnd }) {
    const n = Math.min(10, Math.floor(len / 3));
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + len * (i + 0.5) / n, f = rnd() < 0.5 ? -1 : 1, vh = h * (0.25 + rnd() * 0.4);
      at(u, h / 2 - vh / 2, f * (thick / 2 + 0.07), 0.3, vh, 0.14, _thMix(0x3f7a30, th.g, 0.2));
      at(u + (rnd() - 0.5) * len / n, h / 2 + 0.45, (rnd() - 0.5) * thick * 0.6, 1.1 + rnd() * 1.4, 0.9 + rnd() * 0.8, 1.1 + rnd(), _thMix(0x4a8a38, th.g, 0.2));
    }
  },
  neon({ at, len, h, thick, th }) {
    for (const su of [-1, 1]) for (const sv of [-1, 1]) at(su * len / 2, 0, sv * thick / 2, 0.16, h - 0.3, 0.16, th.t, true);
    for (const f of [-1, 1]) at(0, -h / 2 + h * 0.22, f * (thick / 2 + 0.05), len * 0.92, 0.12, 0.1, th.a, true);
  },
};
function _thDecorBox(S, G, m, cls, th, rnd) {
  const p = m.userData.thDims, w = p.w, h = p.h, d = p.d;
  const alongX = w >= d, len = alongX ? w : d, thick = alongX ? d : w;
  // A box addressed along its own length: u runs along the long axis, v across it.
  const at = (u, y, v, su, sy, sv, hex, glow) => {
    const lx = alongX ? u : v, lz = alongX ? v : u, sx = alongX ? su : sv, sz = alongX ? sv : su;
    _thBox(glow ? G : S, m, lx, y, lz, sx, sy, sz, hex);
  };
  const wallCol = m.material.color.getHex(), dark = _thShade(wallCol, 0.55), light = _thShade(wallCol, 1.18);
  const motif = th.motif;
  if (cls === 'wall' || cls === 'perimeter') {
    const big = cls === 'perimeter';
    at(0, -h / 2 + 0.3, 0, len + 0.12, 0.6, thick + 0.12, dark);                       // base band
    at(0, h / 2 + 0.15, 0, len + 0.3, 0.3, thick + 0.3, big ? _thShade(th.t, 0.85) : th.t);   // cap
    if (big) at(0, h * 0.08, 0, len + 0.08, 0.45, thick + 0.08, th.a);                 // accent stripe
    const pil = Math.min(big ? 14 : 8, Math.floor(len / (big ? 12 : 6)));
    for (let i = 1; i <= pil; i++) {
      const u = -len / 2 + len * i / (pil + 1);
      at(u, 0, 0, big ? 1.6 : 0.8, h - 0.7, thick + (big ? 0.7 : 0.24), _thShade(wallCol, 0.86));
    }
    if (len >= 8 && !big) {                                                              // windows, both long faces
      const rows = h >= 9 ? [0.36, 0.68] : [0.62], cols = Math.min(9, Math.floor(len / 3.2));
      for (const f of [-1, 1]) for (const rr of rows) for (let i = 0; i < cols; i++) {
        const u = -len / 2 + len * (i + 0.5) / cols, lit = rnd() < 0.34;
        at(u, -h / 2 + h * rr, f * (thick / 2 + 0.04), 1.4, 1.15, 0.1, lit ? th.wl : 0x1c232b, lit);
      }
    }
    if (big) {                                                                           // lamps along the top
      const n = Math.floor(len / 11);
      for (let i = 0; i <= n; i++) at(-len / 2 + 5 + i * (len - 10) / Math.max(1, n), h / 2 + 0.8, 0, 0.8, 0.7, 0.8, th.wl, true);
    }
    TH_WALL_MOTIFS[motif]?.({ at, len, h, thick, light, th, rnd });
  } else if (cls === 'cover') {
    at(0, h / 2 + 0.12, 0, len + 0.1, 0.24, thick + 0.1, th.t);
    at(0, -h / 2 + h * 0.34, 0, len + 0.06, Math.min(0.5, h * 0.18), thick + 0.06, th.a);
    if (motif === 'industrial' || motif === 'urban') at(0, h / 2 + 0.5, 0, len * 0.5, 0.5, thick * 0.4, 0x5a5f66);
    else if (motif === 'nature') at((rnd() - 0.5) * len * 0.4, h / 2 + 0.55, 0, 1.2, 0.9, 1.2, _thMix(0x4a8a38, th.g, 0.2));
    else if (motif === 'ice') at(0, h / 2 + 0.3, 0, len + 0.3, 0.5, thick + 0.3, 0xffffff);
    else if (motif === 'neon' || motif === 'space') at(0, h / 2 + 0.28, 0, len * 0.8, 0.06, thick * 0.3, th.t, true);
    else if (motif === 'fire') at(0, h / 2 + 0.26, 0, len * 0.8, 0.08, thick * 0.4, th.a, true);
  } else if (cls === 'deck') {
    for (const f of [-1, 1]) at(0, -h / 2 - 0.05, f * (thick / 2 - 0.5), len * 0.92, 0.08, 0.3, th.t, true);   // lit strips under the edges
    for (const f of [-1, 1]) at(0, h / 2 + 0.55, f * (thick / 2 - 0.08), len, 0.1, 0.1, th.t);   // rails
    for (const f of [-1, 1]) at(0, h / 2 + 0.2, f * (thick / 2 - 0.08), len, 0.1, 0.1, th.t);
    for (const f of [-1, 1]) at(f * (len / 2 - 0.08), h / 2 + 0.4, 0, 0.1, 0.8, thick, _thShade(th.t, 0.8));
    const n = Math.floor(len / 3);
    for (let i = 0; i <= n; i++) for (const f of [-1, 1]) at(-len / 2 + i * len / Math.max(1, n), h / 2 + 0.4, f * (thick / 2 - 0.08), 0.12, 0.8, 0.12, _thShade(th.t, 0.8));
  } else if (cls === 'roof') {
    const n = Math.floor(len / 8);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const u = -len / 2 + len * (i + 0.5) / n, v = -len / 2 + len * (j + 0.5) / n;
      at(u, -h / 2 - 0.04, v, 3.2, 0.06, 1.1, th.wl, true);
    }
  }
}
function dressThemeMap(name) {
  const group = MAP_GROUPS[name], th = MAP_THEMES[name];
  if (!group || !th || group._themeDressed || th.customDetail) return;
  group._themeDressed = true;
  const S = _thBuf(), G = _thBuf(), rnd = _thRng(name + ':dress');
  const hosts = group.children.filter(m => m.isMesh && !m.userData.themeDecor && !m.userData.mapStructure && m.visible !== false && m.userData.thCls);
  for (const m of hosts) {
    const cls = m.userData.thCls;
    if (cls === 'floor') continue;
    if (S.boxes + G.boxes > 9000) break;
    _thDecorBox(S, G, m, cls, th, rnd);
  }
  if (!th.keep) _thFloorDecals(S, G, name, th);                      // (an old map)
  _thMesh(group, S, false); _thMesh(group, G, true);
}
// 🧱 HAND-BUILT LAYOUTS. The archetype maps share a dozen layouts. These are built for the place they are: real
// structures with an outside and an inside -- decks and corridors, rooms and halls, stairs between floors -- so a
// match has close quarters and long sight lines in the same map. They replace the archetype layout outright.
// Teams spawn at the two ends along z (allies +z, enemies -z), in the rectangles MAP_SPAWNS names.
// MAP_SPAWNS / MAP_POIS are declared up with MAP_GROUPS: the map builders run
// long before this point and fill them in, and a `var ... = {}` here would both
// throw on the way up (TDZ-like: hoisted but undefined) and reset the table.
function _bkit(name) {
  const K = { name };
  K.box = (x, y0, z, w, h, d, c, rot) => addMapBox(name, x, y0 + h / 2, z, w, h, d, c, rot || 0);
  // A slab whose TOP is at `top`.
  K.slab = (x0, x1, z0, z1, top, th, c) => K.box((x0 + x1) / 2, top - th, (z0 + z1) / 2, x1 - x0, th, z1 - z0, c);
  // A wall along x (at z) or along z (at x), with openings [{at, w, sill, top}] cut through it.
  const run = (a0, a1, t, y0, h, c, open, put) => {
    const piece = (p, q, b0, b1) => { if (q - p > 0.05 && b1 - b0 > 0.05) put((p + q) / 2, q - p, b0, b1 - b0); };
    let cur = a0;
    for (const o of (open || []).slice().sort((u, v) => u.at - v.at)) {
      const lo = o.at - o.w / 2, hi = o.at + o.w / 2, sill = o.sill || 0, top = o.top ?? 3.6;
      piece(cur, lo, y0, y0 + h); piece(lo, hi, y0, y0 + sill); piece(lo, hi, y0 + top, y0 + h); cur = hi;
    }
    piece(cur, a1, y0, y0 + h);
  };
  K.wx = (x0, x1, z, t, y0, h, c, open) => run(x0, x1, t, y0, h, c, open, (mid, len, b0, bh) => K.box(mid, b0, z, len, bh, t, c));
  K.wz = (z0, z1, x, t, y0, h, c, open) => run(z0, z1, t, y0, h, c, open, (mid, len, b0, bh) => K.box(x, b0, mid, t, bh, len, c));
  K.door = (at, w = 3.4, top = 3.6) => ({ at, w, sill: 0, top });
  K.win = (at, w = 2.4, sill = 1.3, top = 2.7) => ({ at, w, sill, top });
  // Four walls round a room; doors: { n: [...], s: [...], w: [...], e: [...] } (n is the -z side, w the -x side).
  K.room = (x0, x1, z0, z1, y0, h, c, d = {}, t = 0.8) => {
    K.wx(x0, x1, z0 + t / 2, t, y0, h, c, d.n); K.wx(x0, x1, z1 - t / 2, t, y0, h, c, d.s);
    K.wz(z0 + t, z1 - t, x0 + t / 2, t, y0, h, c, d.w); K.wz(z0 + t, z1 - t, x1 - t / 2, t, y0, h, c, d.e);
  };
  // Stairs: (x, z) is the foot, the middle of the first step. dir is the way you climb: N = -z, S = +z, E = +x, W = -x.
  K.stairs = (x, z, dir, rise, width, c, y0 = 0, depth = 1.1, stepH = 0.4) => {
    const n = Math.max(2, Math.round(rise / stepH)), sh = rise / n;
    const dx = dir === 'E' ? 1 : dir === 'W' ? -1 : 0, dz = dir === 'S' ? 1 : dir === 'N' ? -1 : 0;
    for (let i = 0; i < n; i++) {
      const top = (i + 1) * sh, cx = x + dx * i * depth, cz = z + dz * i * depth;
      K.box(cx, y0, cz, dx ? depth : width, top, dz ? depth : width, c);
    }
    return { run: n * depth, n };
  };
  K.ground = (w, d, color) => {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color }));
    g.rotation.x = -Math.PI / 2; MAP_GROUPS[name].add(g); setMapBounds(name, w, d);
    K.hx = w / 2; K.hz = d / 2;
  };
  K.perim = (h, c, t = 0.8) => { K.wx(-K.hx, K.hx, -K.hz + t / 2, t, 0, h, c); K.wx(-K.hx, K.hx, K.hz - t / 2, t, 0, h, c); K.wz(-K.hz, K.hz, -K.hx + t / 2, t, 0, h, c); K.wz(-K.hz, K.hz, K.hx - t / 2, t, 0, h, c); };
  // Spots every map must let you reach, noted for the walkability check (and the foot-of-the-stairs ones automatically).
  K.poi = (label, x, z, h = 0) => { (MAP_POIS[name] = MAP_POIS[name] || []).push([label, x, z, h]); };
  const rawStairs = K.stairs;
  K.stairs = (x, z, dir, rise, width, c, y0 = 0, depth = 1.1, stepH = 0.4) => {
    const r = rawStairs(x, z, dir, rise, width, c, y0, depth, stepH);
    const dx = dir === 'E' ? 1 : dir === 'W' ? -1 : 0, dz = dir === 'S' ? 1 : dir === 'N' ? -1 : 0;
    K.poi('stairs top', x + dx * (r.n - 1) * depth, z + dz * (r.n - 1) * depth, y0 + rise);
    return r;
  };
  // A solid raised block with a stair up each side asked for ('n' -z, 's' +z, 'w' -x, 'e' +x).
  K.mound = (x0, x1, z0, z1, top, c, sides = [], stepH = 0.4, depth = 1.0, width = 3) => {
    K.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, top, z1 - z0, c);
    const n = Math.max(2, Math.round(top / stepH)), L = (n - 1) * depth + depth / 2, sh = top / n;
    for (const s of sides) {
      if (s === 's') K.stairs((x0 + x1) / 2, z1 + L, 'N', top, width, c, 0, depth, sh);
      else if (s === 'n') K.stairs((x0 + x1) / 2, z0 - L, 'S', top, width, c, 0, depth, sh);
      else if (s === 'e') K.stairs(x1 + L, (z0 + z1) / 2, 'W', top, width, c, 0, depth, sh);
      else if (s === 'w') K.stairs(x0 - L, (z0 + z1) / 2, 'E', top, width, c, 0, depth, sh);
    }
  };
  // A one-room hut with a roof slab; `door` is the sides that get a door ('ew' = both), the others get a window.
  K.hut = (x0, x1, z0, z1, c, door = 's', h = 3.4, roof = 0x6a5a48) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, o = { n: [], s: [], e: [], w: [] };
    for (const side of ['n', 's', 'e', 'w']) { const along = side === 'n' || side === 's' ? cx : cz; o[side] = door.includes(side) ? [K.door(along, 3, h - 0.5)] : [K.win(along)]; }
    K.room(x0, x1, z0, z1, 0, h, c, o);
    K.slab(x0, x1, z0, z1, h + 0.4, 0.4, roof);
    K.poi('hut', cx, cz, 0);
  };
  K.sandbags = (x, z, w, rot = 0) => { K.box(x, 0, z, w, 1.3, 1.2, 0xb9a57a, rot); };
  K.crate = (x, z, c = 0x8a6a3a, rot = 0) => { K.box(x, 0, z, 2.2, 2.0, 2.2, c, rot); };
  // A pool of lava, acid or the like: lit on the floor, and it hurts.
  K.pool = (x, z, r, type = 'lava', color = 0xff5a12) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, 0.06, r * 1.9), new THREE.MeshBasicMaterial({ color }));
    m.position.set(x, 0.05, z); m.rotation.y = 0.5; MAP_GROUPS[name].add(m);
    const m2 = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, 0.06, r * 1.9), new THREE.MeshBasicMaterial({ color })); m2.position.set(x, 0.05, z); MAP_GROUPS[name].add(m2);
    MAP_GIMMICKS[name].damageZones.push({ x, z, r, dps: type === 'lava' ? 18 : 4, type });
  };
  K.lavaPaint = (x, z, w, d, color = 0xff5a12, rot = 0, opacity = 1) => {
    const a = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), new THREE.MeshBasicMaterial({ color }));
    a.position.set(x, 0.045, z); a.rotation.y = rot; a.material.transparent = opacity < 1; a.material.opacity = opacity; MAP_GROUPS[name].add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.065, d * 0.96), new THREE.MeshBasicMaterial({ color: 0xff8a1a, transparent: true, opacity: Math.min(0.72, opacity * 0.62) }));
    b.position.set(x, 0.055, z); b.rotation.y = rot + 0.03; MAP_GROUPS[name].add(b);
  };
  K.lavaRect = (x, z, w, d, dps = 22, color = 0xff5a12, rot = 0) => {
    K.lavaPaint(x, z, w, d, color, rot);
    MAP_GIMMICKS[name].damageZones.push({ x, z, w, d, rot, dps, type: 'lava' });
  };
  K.lavaSheet = (x, z, w, d, dps = 26, safeRects = [], color = 0xff4a12) => {
    K.lavaPaint(x, z, w, d, color, 0, 0.92);
    MAP_GIMMICKS[name].damageZones.push({ x, z, w, d, rot: 0, dps, type: 'lava', safeRects });
  };
  K.spawn = (ally, enemy) => { MAP_SPAWNS[name] = { ally, enemy }; };
  return K;
}
function _bkBegin(name, w, d, groundColor) {
  resetMapContents(name);
  const K = _bkit(name); K.ground(w, d, groundColor); return K;
}
var _BESPOKE = { };
// A slab with a rectangular hole in it (a stairwell): four pieces round the hole.
function _bkSlabHole(K, x0, x1, z0, z1, top, th, c, h) {
  K.slab(x0, h.x0, z0, z1, top, th, c); K.slab(h.x1, x1, z0, z1, top, th, c);
  K.slab(h.x0, h.x1, z0, h.z0, top, th, c); K.slab(h.x0, h.x1, h.z1, z1, top, th, c);
}
// A building: walls with a door (ground floor, on the sides asked for) and windows, floors and a roof of slabs, a
// staircase between each pair of levels (alternating sides) up to the roof, a parapet, a little furniture.
//   o.base   lifts the whole building (on a ship's deck, say)       o.gaps  { n: [x..], s: [x..], w: [z..], e: [z..] }
//   leaves the parapet open there (where a bridge comes in)
function _bkBuilding(K, x0, x1, z0, z1, o = {}) {
  const floors = o.floors || 1, TOPH = 4.6, WH = 4.2, c = o.color || 0xd8d0bc, rc = o.roof || 0x8a8478, doors = o.doors || ['s'], B = o.base || 0, gaps = o.gaps || {};
  const W = x1 - x0, D = z1 - z0, steps = 12, d = Math.min(1.1, (D - 4) / steps);
  // The stairs go on the west wall, or the east one when the door is on the west: a stair in front of a door is a wall.
  const west0 = !(doors.includes('w') && !doors.includes('e'));
  for (let f = 0; f < floors; f++) {
    const y0 = B + f * TOPH;
    const along = (len, lo, door) => door ? [K.door(lo + len / 2, 3.4, 3.4), K.win(lo + len * 0.2), K.win(lo + len * 0.8)] : [K.win(lo + len * 0.25), K.win(lo + len * 0.75)];
    K.wx(x0, x1, z0 + 0.4, 0.8, y0, WH, c, along(W, x0, f === 0 && doors.includes('n')));
    K.wx(x0, x1, z1 - 0.4, 0.8, y0, WH, c, along(W, x0, f === 0 && doors.includes('s')));
    K.wz(z0 + 0.8, z1 - 0.8, x0 + 0.4, 0.8, y0, WH, c, along(D - 1.6, z0 + 0.8, f === 0 && doors.includes('w') && !west0));
    K.wz(z0 + 0.8, z1 - 0.8, x1 - 0.4, 0.8, y0, WH, c, along(D - 1.6, z0 + 0.8, f === 0 && doors.includes('e')));
    // the stairs up from this level
    const west = (f % 2 === 0) === west0, sx = west ? x0 + 2.6 : x1 - 2.6, foot = west ? z0 + 3.2 : z1 - 3.2, dir = west ? 'S' : 'N';
    K.stairs(sx, foot, dir, TOPH, 3.2, 0x6a5a48, y0, d, TOPH / steps);
    const run = (steps - 1) * d + 0.6;
    const hole = { x0: sx - 1.7, x1: sx + 1.7, z0: west ? foot - 0.55 : foot - run, z1: west ? foot + run : foot + 0.55 };
    _bkSlabHole(K, x0, x1, z0, z1, B + (f + 1) * TOPH, 0.4, f === floors - 1 ? rc : 0x9a8a72, hole);
    K.box(x0 + W * 0.6, y0, (z0 + z1) / 2, 2.6, 1.0, 1.2, 0x7a5a38);
    K.box(x0 + W * 0.45, y0, z0 + D * 0.3, 1.4, 1.4, 1.4, 0x8a6a3a, 0.3);
  }
  const top = B + floors * TOPH, gap = (list) => (list || []).map(v => ({ at: v, w: 4, sill: 0, top: 9 }));
  K.wx(x0, x1, z0 + 0.15, 0.3, top, 1.0, rc, gap(gaps.n)); K.wx(x0, x1, z1 - 0.15, 0.3, top, 1.0, rc, gap(gaps.s));
  K.wz(z0, z1, x0 + 0.15, 0.3, top, 1.0, rc, gap(gaps.w)); K.wz(z0, z1, x1 - 0.15, 0.3, top, 1.0, rc, gap(gaps.e));
}

// ── Batch A: the open-air maps ────────────────────────────────────────────────────────────────
// A scatter helper: places `fn(x, z, i)` up to `count` times at seeded random spots in the rect, clear of keep-out rects.
function _bkScatter(name, count, rect, keep, fn) {
  const rnd = _thRng(name + ':scatter' + (rect.salt || 0));
  let placed = 0;
  for (let i = 0; i < count * 12 && placed < count; i++) {
    const x = rect.x0 + rnd() * (rect.x1 - rect.x0), z = rect.z0 + rnd() * (rect.z1 - rect.z0);
    if (keep.some(k => x > k[0] && x < k[1] && z > k[2] && z < k[3])) continue;
    keep.push([x - (rect.gap || 5), x + (rect.gap || 5), z - (rect.gap || 5), z + (rect.gap || 5)]);
    fn(x, z, placed++, rnd);
  }
}
function protectThemedMapSpawns(name) {
  const spawns = MAP_SPAWNS[name];
  if ((!_BESPOKE[name] && !MAP_THEMES[name]?.tower) || !spawns || name === ZOMBIE_TOWER_MAP) return;      // (nobody starts on the other side of the Zombie Tower)
  const K = _bkit(name), color = name === 'volcano' ? 0x111010 : MAP_THEMES[name].w;
  const samples = mapSpawnSightlineSamples;
  const allies = samples(spawns.ally), enemies = samples(spawns.enemy);
  const exposed = allies.some(a => enemies.some(b => {
    const dir = b.clone().sub(a), distance = dir.length(), ray = new THREE.Ray(a, dir.normalize()), hit = new THREE.Vector3();
    return !MAP_COLLIDERS[name].some(c => ray.intersectBox(c, hit) && hit.distanceTo(a) < distance);
  }));
  if (!exposed) return;
  for (const r of [spawns.ally, spawns.enemy]) {
    const tower = MAP_THEMES[name]?.tower, tall = tower ? 3 : 8;      // (in a tower as much as hides you from the other side: you start looking at it)
    const centerZ = (r.z0 + r.z1) / 2, side = Math.sign(centerZ), width = Math.min(MAP_BOUNDS[name].halfX * 2 - 12, r.x1 - r.x0 + (tower ? 2 : 8));
    if (width < 4) continue;
    const z = (side > 0 ? r.z0 : r.z1) - side * 5, x = (r.x0 + r.x1) / 2;
    K.box(x, 0, z, width, tall, 1.4, color);
    K.box(x, tall, z, width, 0.4, 1.6, _thShade(color, 0.85));
  }
}
function mapSpawnSightlineSamples(r) {
  const result = [];
  for (const fx of [0.01, 0.25, 0.5, 0.75, 0.99]) for (const fz of [0.01, 0.5, 0.99]) {
    result.push(new THREE.Vector3(r.x0 + (r.x1 - r.x0) * fx, 1.65, r.z0 + (r.z1 - r.z0) * fz));
  }
  return result;
}
// A frame of reference for one landmark: u runs from its middle toward the middle of the map, v is 90 degrees round,
// both axis-aligned so every piece is an ordinary box. box() is solid, deco() is for the eye only.
function _osFrame(K, X, Z, ux, uz) {
  const vx = -uz, vz = ux, name = K.name, alongX = Math.abs(ux) > 0.5;
  const W = (u, v) => [X + ux * u + vx * v, Z + uz * u + vz * v];
  const dirOf = (a) => {
    const s = a[1] === '+' ? 1 : -1, wx = a[0] === 'u' ? ux * s : vx * s, wz = a[0] === 'u' ? uz * s : vz * s;
    return wx > 0.5 ? 'E' : wx < -0.5 ? 'W' : wz > 0.5 ? 'S' : 'N';
  };
  const vec = (a) => { const s = a[1] === '+' ? 1 : -1; return a[0] === 'u' ? [ux * s, uz * s] : [vx * s, vz * s]; };
  const dims = (u0, u1, v0, v1) => { const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, [cx, cz] = W(cu, cv); return alongX ? [cx, cz, u1 - u0, v1 - v0] : [cx, cz, v1 - v0, u1 - u0]; };
  const F = {
    W, vec, X, Z, ux, uz, name,
    box(u0, u1, v0, v1, y0, h, c) { const [cx, cz, w, d] = dims(u0, u1, v0, v1); return K.box(cx, y0, cz, w, h, d, c); },
    deco(u0, u1, v0, v1, y0, h, c) {
      const [cx, cz, w, d] = dims(u0, u1, v0, v1);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c }));
      m.position.set(cx, y0 + h / 2, cz); m.userData.mapStatic = true; MAP_GROUPS[name].add(m); return m;
    },
    // a thin bar from (u0, y0) to (u1, y1) at v, turned in the plane of u and up: a cable or a brace
    bar(u0, y0, u1, y1, v, t, c) {
      const L = Math.hypot(u1 - u0, y1 - y0), [cx, cz] = W((u0 + u1) / 2, v);
      const m = new THREE.Mesh(new THREE.BoxGeometry(alongX ? L : t, t, alongX ? t : L), new THREE.MeshLambertMaterial({ color: c }));
      m.position.set(cx, (y0 + y1) / 2, cz); m.userData.mapStatic = true;
      const a = Math.atan2(y1 - y0, u1 - u0);
      m.rotation.order = 'YXZ';
      if (alongX) m.rotation.z = ux > 0 ? a : -a; else m.rotation.x = uz > 0 ? -a : a;
      MAP_GROUPS[name].add(m); return m;
    },
    stairs(u, v, a, rise, width, c, y0, depth, step) { const [x, z] = W(u, v); return K.stairs(x, z, dirOf(a), rise, width, c, y0, depth, step); },
  };
  return F;
}
// One direct ladder replaces the winding flights; each landing still connects to its original floor.
function _osClimb(F, o) {
  const lane = o.lane || 2.2;
  const landings = [];
  const u = o.u0, outerV = o.v0 + 2*lane, ladderV = outerV+.6;
  const height = o.levels*o.rise;
  for (const edge of [u-1.4,u+1.4]) {
    for (const v of [o.v0,outerV-.18]) {
      F.deco(edge-.09,edge+.09,v-.09,v+.09,0,height-.4,o.c);
      F.deco(edge-.22,edge+.22,v-.22,v+.22,0,.16,o.lc);
    }
  }
  for (let k = 0; k < o.levels; k++) {
    const level = (k+1)*o.rise, a = u-1.5, b = u+1.5;
    const at = o.attach ? o.attach(k) : null;
    const lv0 = at ? at.vEdge - 1.6 : o.v0 - 0.3, lv1 = o.v0 + 2 * lane;
    F.box(a, b, lv0, lv1, level - 0.4, 0.4, o.lc);
    // Braced side frames support the landings without crossing the ladder opening.
    for (const v of [o.v0,outerV-.18]) {
      F.bar(a+.1,k*o.rise+.2,b-.1,level-.45,v,.1,o.c);
      F.deco(a,b,v-.1,v+.1,level-.55,.15,o.c);
    }
    if (at) {
      if (b < at.u0) F.box(b - 0.1, at.u0 + 0.3, lv0, at.vEdge + 0.2, level - 0.4, 0.4, o.lc);
      else if (a > at.u1) F.box(at.u1 - 0.3, a + 0.1, lv0, at.vEdge + 0.2, level - 0.4, 0.4, o.lc);
    }
    landings.push({ u0: a, u1: b, v0: lv0, v1: lv1, y: level });
  }
  const [x,z] = F.W(u,ladderV), [nx,nz] = F.vec('v+');
  addGridLadder(F.name,x,z,Math.atan2(nx,nz),0,o.levels*o.rise,1.25);
  return { landings, top: landings[landings.length - 1], foot: { u, v:ladderV } };
}
function themeMap(name) {
  if (!MAP_GROUPS[name] || !MAP_THEMES[name]) return;
  if (MAP_THEMES[name].tower) {
    const b = MAP_BOUNDS[name], scale = (b.halfX + 1.5) / 50;
    MAP_SPAWNS[name] = {
      ally: { x0: -14 * scale, x1: -4 * scale, z0: b.halfZ - 7, z1: b.halfZ - 3 },
      enemy: { x0: -14 * scale, x1: -4 * scale, z0: -b.halfZ + 3, z1: -b.halfZ + 7 },
    };
  }
  _BESPOKE[name]?.();
  if (name === 'battlefield') trimBattlefield();
  protectThemedMapSpawns(name);
  noteMapBoxes(name);
}

// ═══ 🥚 EASTER EGGS ═══════════════════════════════════════════════════════════════════════════════════════════════
// Things to find, as dressing on finished maps (nothing here moves a spawn or a route; skipped where it does not fit;
// seeded from the map's name so it is the same on every machine). Three kinds:
//   • marks -- a line of someone's handwriting, or a small drawing -- put where nobody is sent: low on a wall that
//     faces away from both spawns, in a nook between cover, behind a pillar. Small, low contrast, and every map has
//     its own (EGG_LINES), so there is nothing to recognise from one map to the next;
//   • a SLIDE-JUMP ROUTE: four blocks in a line 15 m apart, rising 0.6 m each. A run-up jump carries about 8 m and a
//     double jump about 14, a slide jump 16-21, so only sliding into the jump crosses the gaps. The only hint is a
//     pair of skid marks on the floor leading up to the first block; the last block has a drawing on its top;
//   • a FLOATING CHAIN, in a few old maps instead (old-map-dressing.js).
// '@name' in a list is a drawing (tally, arrow, smile, star, heart, cat, x, crown, stick, cone), anything else is text.
const EGG_LINES = {
  battlefield: ['day 41. still no relief', '@tally', 'dig here (do not)'],
};
const EGG_CRANE = ['nice view', "don't look down", 'rope: 4 left', 'ahoy', 'tired of climbing', 'hi', 'shift ends at 5', 'hard hat: lost'];
const EGG_SKIP = new Set(['blank', 'range', 'obby', 'm4_tower', 'm4_tower_big', 'm4_tower_super', 'big_harbor', 'storm_pier', 'pinball_arcade',
  'laser_vault', 'cargo_belts', 'gale_peaks', 'magma_rise', 'base_raid', 'neon_tokyo', 'sky_arena', 'shipyard', 'battleground', 'atoll', 'zombie_tower', 'boss_arena']);
// Hand-drawn glyphs: a few wobbly strokes in a 256 square.
function _eggGlyph(g, kind, rnd) {
  const w = (a) => a + (rnd() - 0.5) * 7;   // wobble
  g.lineCap = 'round'; g.lineJoin = 'round';
  const L = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(w(x0), w(y0)); g.lineTo(w(x1), w(y1)); g.stroke(); };
  const C = (x, y, r) => { g.beginPath(); g.arc(w(x), w(y), r, 0, 6.3); g.stroke(); };
  if (kind === 'tally') { const n = 7 + ((rnd() * 8) | 0); for (let k = 0; k < n; k++) { const gx = 30 + (k % 5 === 4 ? 0 : 0) + Math.floor(k / 5) * 100, i = k % 5; if (i < 4) L(gx + i * 18, 70, gx + i * 18 + 2, 170); else L(gx - 6, 160, gx + 66, 80); } }
  else if (kind === 'arrow') { g.beginPath(); g.moveTo(30, 170); g.quadraticCurveTo(120, 60, 215, 128); g.stroke(); L(215, 128, 178, 100); L(215, 128, 170, 150); }
  else if (kind === 'smile') { C(128, 128, 86); C(98, 104, 6); C(158, 104, 6); g.beginPath(); g.arc(128, 138, 44, 0.25, 2.9); g.stroke(); }
  else if (kind === 'star') { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 40 : 92; const x = 128 + Math.cos(a) * r, y = 132 + Math.sin(a) * r; k ? g.lineTo(w(x), w(y)) : g.moveTo(w(x), w(y)); } g.closePath(); g.stroke(); }
  else if (kind === 'heart') { g.beginPath(); g.moveTo(128, 200); g.bezierCurveTo(10, 120, 60, 30, 128, 90); g.bezierCurveTo(196, 30, 246, 120, 128, 200); g.stroke(); }
  else if (kind === 'cat') { C(128, 140, 70); L(66, 110, 62, 44); L(62, 44, 104, 78); L(190, 110, 194, 44); L(194, 44, 152, 78); C(104, 132, 5); C(152, 132, 5); L(128, 146, 128, 156); L(40, 140, 88, 148); L(40, 168, 88, 156); L(216, 140, 168, 148); L(216, 168, 168, 156); }
  else if (kind === 'x') { C(128, 128, 90); L(70, 70, 186, 186); L(186, 70, 70, 186); }
  else if (kind === 'crown') { g.beginPath(); g.moveTo(40, 190); g.lineTo(30, 80); g.lineTo(84, 130); g.lineTo(128, 50); g.lineTo(172, 130); g.lineTo(226, 80); g.lineTo(216, 190); g.closePath(); g.stroke(); }
  else if (kind === 'stick') { C(128, 60, 28); L(128, 88, 128, 160); L(128, 110, 84, 140); L(128, 110, 172, 90); L(128, 160, 96, 220); L(128, 160, 164, 220); }
  else if (kind === 'cone') { g.beginPath(); g.moveTo(128, 30); g.lineTo(196, 200); g.lineTo(60, 200); g.closePath(); g.stroke(); L(100, 110, 156, 110); L(84, 156, 172, 156); L(36, 214, 220, 214); }
  else { C(128, 128, 80); }
}
// A mark: text or a drawing, small, in whatever a person would have had to hand. `flat` lays it on a surface that faces up.
function _eggMark(name, spec, x, y, z, ry, o = {}) {
  const rnd = _thRng(name + ':mark:' + spec + ':' + x.toFixed(1));
  const isGlyph = spec[0] === '@', th = MAP_THEMES[name];
  const wallLum = th ? (((th.w >> 16) & 255) * 0.3 + ((th.w >> 8) & 255) * 0.59 + (th.w & 255) * 0.11) / 255 : 0.5;
  const dark = o.surfaceLum != null ? o.surfaceLum < 0.5 : wallLum < 0.5;
  const ink = rnd() < 0.25 ? ['rgba(206,86,80,0.8)', 'rgba(96,142,210,0.8)', 'rgba(224,190,84,0.8)'][(rnd() * 3) | 0]
                           : dark ? 'rgba(236,236,226,0.72)' : 'rgba(26,26,26,0.78)';
  const c = document.createElement('canvas'), g = (c.width = isGlyph ? 256 : 512, c.height = isGlyph ? 256 : 128, c.getContext('2d'));
  g.strokeStyle = ink; g.fillStyle = ink;
  if (isGlyph) { g.lineWidth = 11; _eggGlyph(g, spec.slice(1), rnd); }
  else {
    g.font = (rnd() < 0.5 ? 'italic ' : '') + 'bold 64px "Marker Felt","Bradley Hand","Chalkboard SE","Comic Sans MS",cursive';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(256, 64); g.rotate((rnd() - 0.5) * 0.09); g.fillText(spec, 0, 0, 480); g.restore();
  }
  const width = o.width || (isGlyph ? 0.42 + rnd() * 0.2 : 0.62 + rnd() * 0.3), height = isGlyph ? width : width / 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.set(x, y, z);
  if (o.flat) { m.rotation.x = -Math.PI / 2; m.rotation.z = ry; } else m.rotation.y = ry;
  m.raycast = () => {}; m.userData.eggSign = true;
  MAP_GROUPS[name].add(m);
  return m;
}
// Is this box of space empty of every collider (to within `pad`), inside the map, and clear of the spawn rectangles?
function _eggFree(name, x0, x1, z0, z1, y0, y1, pad = 0.6) {
  const b = MAP_BOUNDS[name], sp = MAP_SPAWNS[name];
  if (!b || x0 < -b.halfX + 2.5 || x1 > b.halfX - 2.5 || z0 < -b.halfZ + 2.5 || z1 > b.halfZ - 2.5) return false;
  if (sp) for (const r of [sp.ally, sp.enemy]) if (r && x1 > r.x0 - 5 && x0 < r.x1 + 5 && z1 > r.z0 - 5 && z0 < r.z1 + 5) return false;
  for (const c of MAP_COLLIDERS[name] || []) {
    if (c.max.x > x0 - pad && c.min.x < x1 + pad && c.max.z > z0 - pad && c.min.z < z1 + pad && c.max.y > y0 && c.min.y < y1) return false;
  }
  return true;
}
// Where a mark would be seen least: faces turned away from both spawns, with something beside them, a long way from the
// middle, low down. Ranked, not random, so the good hiding places are the ones used.
function _eggMessages(name, rnd) {
  const boxes = MAP_COLLIDERS[name] || [], b = MAP_BOUNDS[name], sp = MAP_SPAWNS[name];
  const centres = sp ? [sp.ally, sp.enemy].filter(Boolean).map(r => [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2]) : [[0, b.halfZ], [0, -b.halfZ]];
  const lines = (EGG_LINES[name] || ['was here']).slice();
  const blocked = (x, z, y0, y1) => boxes.some(c => x > c.min.x && x < c.max.x && z > c.min.z && z < c.max.z && c.max.y > y0 && c.min.y < y1);
  const cands = [];
  for (const c of boxes) {
    const h = c.max.y - c.min.y; if (c.min.y > 0.6 || h < 1.3) continue;
    const cx = (c.min.x + c.max.x) / 2, cz = (c.min.z + c.max.z) / 2, lx = c.max.x - c.min.x, lz = c.max.z - c.min.z;
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const len = nx ? lz : lx; if (len < 1.4) continue;
      const fx = cx + nx * (lx / 2), fz = cz + nz * (lz / 2);
      const px = fx + nx * 0.9, pz = fz + nz * 0.9;
      if (Math.abs(px) > b.halfX - 3 || Math.abs(pz) > b.halfZ - 3 || blocked(px, pz, 0.3, 1.7)) continue;
      let score = rnd() * 0.5;
      if (centres.every(([sx, sz]) => nx * (sx - fx) + nz * (sz - fz) < 0)) score += 1.5;          // faces away from both spawns
      const tx = nz, tz = nx;                                                                        // along the face
      if (blocked(px + tx * 1.5, pz + tz * 1.5, 0.3, 1.7) || blocked(px - tx * 1.5, pz - tz * 1.5, 0.3, 1.7)) score += 1.0;   // a nook
      if (Math.min(...centres.map(([sx, sz]) => Math.hypot(sx - fx, sz - fz))) > 40) score += 0.8;
      if (Math.hypot(fx, fz) > Math.min(b.halfX, b.halfZ) * 0.6) score += 0.6;
      if (Math.hypot(fx, fz) < 8) score -= 1.0;
      cands.push({ x: fx + nx * 0.04, z: fz + nz * 0.04, y: Math.min(0.55 + rnd() * 0.95, c.max.y - 0.35), ry: Math.atan2(nx, nz), score, w: Math.min(1.0, len - 0.3), tall: h });
    }
  }
  cands.sort((p, q) => q.score - p.score);
  const placed = []; let n = 0;
  // the top of anything crane-shaped gets a line of its own
  const cranes = boxes.filter(c => c.min.y < 0.5 && c.max.y - c.min.y >= 8 && c.max.x - c.min.x <= 2.4 && c.max.z - c.min.z <= 2.4);
  if (cranes.length) {
    const c = cranes[Math.floor(rnd() * cranes.length)], cx = (c.min.x + c.max.x) / 2, cz = (c.min.z + c.max.z) / 2;
    const l = Math.hypot(cx, cz) || 1, nx = -cx / l, nz = -cz / l;
    _eggMark(name, EGG_CRANE[Math.floor(rnd() * EGG_CRANE.length)], cx + nx * 0.8, c.max.y - 0.8, cz + nz * 0.8, Math.atan2(nx, nz), { width: 0.9 });
    placed.push([cx, cz]);
  }
  for (const c of cands) {
    if (n >= Math.min(3, lines.length)) break;
    if (placed.some(p => Math.hypot(p[0] - c.x, p[1] - c.z) < 16)) continue;
    _eggMark(name, lines[n], c.x, c.y, c.z, c.ry, { width: lines[n][0] === '@' ? 0.5 : Math.max(0.5, c.w) });
    placed.push([c.x, c.z]); n++;
  }
}
// Four blocks 15 m apart in a straight line, rising 0.6 m each: the slide-jump line. Edges first, where a route like
// this belongs, then anywhere the map has a free corridor.
function _eggSlideRoute(name, rnd) {
  const b = MAP_BOUNDS[name], PITCH = 19, SZ = 4, tops = [3.0, 3.6, 4.2, 4.8], span = 3 * PITCH + SZ;
  const th = MAP_THEMES[name], color = th ? th.c : 0x8a8f94;
  for (let tr = 0; tr < 120; tr++) {
    const alongX = rnd() < 0.5, longH = alongX ? b.halfX : b.halfZ, crossH = alongX ? b.halfZ : b.halfX;
    if (longH * 2 - 10 < span) continue;
    const cross = tr < 40 ? (rnd() < 0.5 ? 1 : -1) * (crossH - 6.5 - rnd() * 4) : (rnd() * 2 - 1) * (crossH - 7);
    const start = -longH + 5 + rnd() * (longH * 2 - 10 - span), dir = rnd() < 0.5 ? 1 : -1;
    const pads = []; let ok = true;
    for (let k = 0; k < 4 && ok; k++) {
      const along = dir > 0 ? start + k * PITCH + SZ / 2 : -(start + k * PITCH + SZ / 2);
      const cx = alongX ? along : cross, cz = alongX ? cross : along;
      if (!_eggFree(name, cx - SZ / 2, cx + SZ / 2, cz - SZ / 2, cz + SZ / 2, 0, tops[k] + 2.2, 0.8)) ok = false;
      pads.push([cx, cz]);
    }
    if (!ok) continue;
    pads.forEach(([cx, cz], k) => { addMapBox(name, cx, tops[k] / 2, cz, SZ, tops[k], SZ, color).userData.egg = 'route'; });
    // the only hint: two skid marks on the floor, running up to the first block
    const [sx, sz] = pads[0], fx = alongX ? -dir : 0, fz = alongX ? 0 : -dir;
    for (const off of [-0.45, 0.45]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 4.5), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = alongX ? Math.PI / 2 : 0;
      m.position.set(sx + fx * (SZ / 2 + 3.2) + (alongX ? 0 : off), 0.03, sz + fz * (SZ / 2 + 3.2) + (alongX ? off : 0));
      m.raycast = () => {}; MAP_GROUPS[name].add(m);
    }
    // the prize: a little drawing on the top of the last block
    const [ex, ez] = pads[3];
    _eggMark(name, ['@crown', '@star', '@cat', '@smile'][(rnd() * 4) | 0], ex, tops[3] + 0.02, ez, rnd() * 6, { flat: true, width: 0.9, surfaceLum: 0.7 });
    return true;
  }
  return false;
}
function _eggsMap(name) {
  if (EGG_SKIP.has(name) || !MAP_GROUPS[name] || !MAP_BOUNDS[name] || !MAP_COLLIDERS[name]) return;
  const rnd = _thRng(name + ':eggs');
  try { _eggMessages(name, rnd); } catch (e) { console.warn('[eggs]', name, e); }
  try { (typeof EGG_FLOATING !== 'undefined' && EGG_FLOATING.has(name) ? _eggFloatingChain : _eggSlideRoute)(name, rnd); } catch (e) { console.warn('[eggs]', name, e); }
}

// ═══ 🏛️ MAP DEPTH ═════════════════════════════════════════════════════════════════════════════════════════════════
// Three complaints about the arenas, one pass each. Run once per map, the first time it is played (_upgradeMap), before
// the easter eggs and the outskirts, on the finished layout of every map that is not a mechanic or a closed set.
//
//   1. THE CEILINGS WERE LOW. A two-storey building was 4.2 m floor to floor, which is 3.8 m of air under a roof you
//      can jump into at 3 m. A building is whatever is joined together -- walls, stair, roof, what stands on the roof --
//      so each one is stretched upward as a whole (never past 1.55x: the 0.4 m steps have to stay under the 0.65 m
//      auto-step), enough to give any low ceiling at least 5.9 m. Matching buildings on opposite sides of the map get the
//      same stretch, so nobody's side is taller than the other's; the rest are all different.
//   2. IT WAS ALL ONE FLOOR. Open maps get raised decks: 18 m long, 5-6 m up, a stair to each, cover along the edge,
//      room underneath -- set down in opposite pairs where the ground is free.
//   3. SIXTEEN OF THE SAME THING. Where a map repeats one block (or one tree, or one cone) six or more times, no two
//      stay alike: some go, the rest change height, width and turn, a few become a two-step stack, none the same shade.
//
// Standing above 14 m only works for colliders marked .tall, so anything that was standable and ends up higher is.
const MD_SKIP = new Set([...EGG_SKIP, 'labyrinth', 'titanic', 'carrier', 'flying_moai']);
function _mdBox(m) { m.updateMatrixWorld(true); return new THREE.Box3().setFromObject(m); }
function _mdSpawnRects(name, pad) {
  const sp = MAP_SPAWNS[name], out = [];
  for (const side of ['ally', 'enemy']) { const r = sp && sp[side]; if (r) out.push({ x0: r.x0 - pad, x1: r.x1 + pad, z0: r.z0 - pad, z1: r.z1 + pad }); }
  return out;
}
const _mdHits = (b, r) => b.max.x > r.x0 && b.min.x < r.x1 && b.max.z > r.z0 && b.min.z < r.z1;
// What a person can WALK to from the spawns, as the cells (1.5 m) that have a reachable surface 2 m or more up. The
// stretching and the changes below are only kept if they do not lose any of it: a roof that moved 1.4 m up while its
// stair stayed put is the one thing this whole pass must not do.
function _mdReach(name) {
  const b = MAP_BOUNDS[name], R = 0.38, CELL = 1.5, STEP = 0.65, HEAD = 1.8, cols = MAP_COLLIDERS[name].filter(c => !(c.max.y - c.min.y > 11 && Math.max(c.max.x - c.min.x, c.max.z - c.min.z) > 100));
  const nx = Math.ceil(2 * b.halfX / CELL), nz = Math.ceil(2 * b.halfZ / CELL), x0 = -b.halfX, z0 = -b.halfZ;
  const surf = new Array(nx * nz), idx = new Array(nx * nz);
  for (let i = 0; i < nx * nz; i++) { surf[i] = [0]; idx[i] = []; }
  for (const c of cols) {
    const i0 = Math.max(0, Math.floor((c.min.x - R - x0) / CELL)), i1 = Math.min(nx - 1, Math.floor((c.max.x + R - x0) / CELL));
    const j0 = Math.max(0, Math.floor((c.min.z - R - z0) / CELL)), j1 = Math.min(nz - 1, Math.floor((c.max.z + R - z0) / CELL));
    const stand = c.max.y > 0.05 && (c.max.y <= 14 || c.tall === true);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { idx[i * nz + j].push(c); if (stand) surf[i * nz + j].push(c.max.y); }
  }
  const clear = (i, j, y) => {
    const x = x0 + (i + 0.5) * CELL, z = z0 + (j + 0.5) * CELL;
    for (const c of idx[i * nz + j]) { if (x < c.min.x - R || x > c.max.x + R || z < c.min.z - R || z > c.max.z + R) continue; if (c.max.y > y + 0.05 && c.min.y < y + HEAD) return false; }
    return true;
  };
  const seen = new Set(), q = [], up = new Set(), all = new Set(), sp = MAP_SPAWNS[name];
  for (const side of ['ally', 'enemy']) { const r = sp && sp[side]; if (!r) continue;
    for (let x = r.x0; x <= r.x1; x += CELL) for (let z = r.z0; z <= r.z1; z += CELL) {
      const i = Math.floor((x - x0) / CELL), j = Math.floor((z - z0) / CELL);
      if (i >= 0 && j >= 0 && i < nx && j < nz && clear(i, j, 0)) { const k = (i * nz + j) * 1000; if (!seen.has(k)) { seen.add(k); q.push([i, j, 0]); } }
    } }
  if (!q.length) {            // a map that names no way in: any open ground will do
    for (let i = 0; i < nx; i += 4) for (let j = 0; j < nz; j += 4) if (clear(i, j, 0)) { const k = (i * nz + j) * 1000; seen.add(k); q.push([i, j, 0]); }
  }
  while (q.length) {
    const [i, j, y] = q.pop();
    all.add(i * 1000 + j);
    if (y >= 2) up.add(i * 1000 + j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
      for (const sf of surf[ni * nz + nj]) {
        if (sf > y + STEP + 1e-6) continue;
        const k = (ni * nz + nj) * 1000 + Math.round(sf * 10); if (seen.has(k)) continue;
        if (!clear(ni, nj, sf)) continue;
        seen.add(k); q.push([ni, nj, sf]);
      }
    }
  }
  return { up, all, x0, z0, CELL, nz };
}
// How many of the straight lines from one team's spawn to the other's have nothing in the way. Took away cover that was
// hiding the spawns from each other, and the first thing anyone does is stand there and shoot.
function _mdExposed(name) {
  const sp = MAP_SPAWNS[name]; if (!sp || !sp.ally || !sp.enemy) return 0;
  const cols = MAP_COLLIDERS[name], A = mapSpawnSightlineSamples(sp.ally), B = mapSpawnSightlineSamples(sp.enemy), hit = new THREE.Vector3();
  let n = 0;
  for (const a of A) for (const e of B) {
    const d = e.clone().sub(a), len = d.length(), ray = new THREE.Ray(a, d.normalize());
    let blocked = false;
    for (const c of cols) if (c.max.y > 0.3 && ray.intersectBox(c, hit) && hit.distanceTo(a) < len) { blocked = true; break; }
    if (!blocked) n++;
  }
  return n;
}
// Lost, in cells: ways up that went, and ground that can no longer be reached (a prop grown across a passage).
const _mdLost = (before, after) => { let n = 0; for (const k of before.up) if (!after.up.has(k)) n++; return n; };
const _mdBroke = (before, after) => _mdLost(before, after) > before.up.size * 0.02 || after.all.size < before.all.size * 0.97;
// Union-find over boxes that touch (within E metres), found through an 8 m grid rather than every pair against every pair.
function _mdUnion(items, E) {
  const par = items.map((_, i) => i), find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  const G = 8, grid = new Map(), key = (i, j) => i * 100003 + j;
  items.forEach((it, n) => {
    const b = it.b, i0 = Math.floor((b.min.x - E) / G), i1 = Math.floor((b.max.x + E) / G), j0 = Math.floor((b.min.z - E) / G), j1 = Math.floor((b.max.z + E) / G);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = key(i, j); (grid.get(k) || grid.set(k, []).get(k)).push(n); }
  });
  for (const list of grid.values()) {
    for (let x = 0; x < list.length; x++) for (let y = x + 1; y < list.length; y++) {
      const a = items[list[x]].b, c = items[list[y]].b;
      if (a.min.x > c.max.x + E || c.min.x > a.max.x + E || a.min.z > c.max.z + E || c.min.z > a.max.z + E || a.min.y > c.max.y + E || c.min.y > a.max.y + E) continue;
      const ra = find(list[x]), rc = find(list[y]); if (ra !== rc) par[ra] = rc;
    }
  }
  return find;
}
// 1) buildings, stretched
// What rests on what, in one map: every solid binned by the height of its top and of its bottom (5 cm bins), so a
// pass can ask "what is under this underside" or "what sits on this top" without testing every pair (#80).
function _mdSolids(group) {
  const byTop = new Map(), byBot = new Map(), bin = y => Math.round(y * 20);
  const shown = o => { for (let p = o; p && p !== group; p = p.parent) if (p.visible === false) return false; return true; };
  group.traverse(o => {
    if (!o.isMesh || !o.geometry || o.geometry.type === 'PlaneGeometry' || !shown(o)) return;
    // the theme pass's trim and window lights are one mesh for the whole map: its box tops out at the highest roof
    // by accident and holds nothing up (it is left out of the buildings for the same reason)
    if (o.userData && (o.userData.themeDecor || o.userData.eggSign)) return;
    const b = _mdBox(o); if (b.isEmpty()) return;
    const e = { m: o, b: b.clone() };
    for (const [map, y] of [[byTop, b.max.y], [byBot, b.min.y]]) { const k = bin(y); (map.get(k) || map.set(k, []).get(k)).push(e); }
  });
  const near = (map, y) => { const k = bin(y), out = []; for (let d = -2; d <= 2; d++) { const l = map.get(k + d); if (l) out.push(...l); } return out; };
  return { under: y => near(byTop, y), over: y => near(byBot, y) };
}
const _mdOverXZ = (a, b) => Math.max(0, Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x)) * Math.max(0, Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z));
// A piece of a building that rests on something the stretch leaves where it is stays on it. The 76 m wall round
// super_arena is too long to count as a building, but the coping along its top is thin and off the ground, so it
// counted as a roof, joined the building beside the wall and went up with it: 4.4 m over the wall it caps. The same
// for rails along a long quay and roofs whose walls are theme decor (#80). A member resting more on things outside the
// building than on the building stays put, and so does anything that then rests only on what stayed.
function _mdKeepSupported(group, comps) {
  const S = _mdSolids(group);
  // what moves is any member of ANY building being stretched -- a piece resting on the building next door goes up with
  // its own building as before; only something resting on what no stretch touches is held back
  const moving = new Set(); for (const c of comps) for (const it of c.members) moving.add(it.m);
  for (let changed = true; changed; ) {
    changed = false;
    for (const c of comps) for (const it of c.members) {
      if (!moving.has(it.m) || it.b.min.y <= 0.4) continue;
      let aIn = 0, aOut = 0;
      for (const q of S.under(it.b.min.y)) {
        if (q.m === it.m || Math.abs(q.b.max.y - it.b.min.y) > 0.06) continue;
        const a = _mdOverXZ(q.b, it.b); if (a <= 0.01) continue;
        if (moving.has(q.m)) aIn += a; else aOut += a;
      }
      if (aOut > aIn) { moving.delete(it.m); changed = true; }
    }
  }
  for (const c of comps) if (c.members.some(it => !moving.has(it.m))) c.members = c.members.filter(it => moving.has(it.m));
}
function _mdStructures(name, rnd) {
  const group = MAP_GROUPS[name], cols = MAP_COLLIDERS[name], v = new THREE.Vector3();
  const spawns = _mdSpawnRects(name, 2.5), dest = new Set();
  try { for (const d of mapDestructibles) if (d.mapName === name && d.mesh) dest.add(d.mesh); } catch (e) {}
  const items = [];
  for (const m of group.children) {
    if (!m.isMesh || !m.geometry || (m.userData && (m.userData.themeDecor || m.userData.eggSign)) || dest.has(m)) continue;
    if (m.geometry.type === 'PlaneGeometry') continue;
    const b = _mdBox(m); if (b.isEmpty()) continue;
    const s = b.getSize(v);
    // floors and kerbs are not part of a building -- but the first step of its stair is low and long, and is
    if (s.y < 0.25 || (b.max.y < 0.6 && Math.min(s.x, s.z) > 12)) continue;
    const roof = s.y <= 1.6 && b.min.y >= 3.0;                      // a slab in the air: a roof, or a floor above
    if (!roof && Math.max(s.x, s.z) > 45) continue;
    if (roof && Math.max(s.x, s.z) > 170) continue;
    if (s.y < 0.3 && s.x * s.z > 120) continue;
    items.push({ m, b: b.clone(), roof });
  }
  const find = _mdUnion(items, 0.9);
  const comps = new Map();
  items.forEach((it, i) => { const r = find(i); (comps.get(r) || comps.set(r, []).get(r)).push(it); });
  const ramps = MAP_RAMPS[name] || [], list = [];
  for (const members of comps.values()) {
    const bb = new THREE.Box3(); members.forEach(it => bb.union(it.b));
    const s = bb.getSize(v), top = bb.max.y, area = s.x * s.z;
    if (!(top >= 3.0 && area >= 12 && (members.length >= 2 || (top >= 4 && area >= 20)))) continue;
    if (bb.min.y > 0.4) continue;                                   // a bridge or a floating piece: it is hung off its neighbours' heights
    if (spawns.some(r => _mdHits(bb, r))) continue;
    if (ramps.some(r => r.x0 > bb.min.x - 3 && r.x0 < bb.max.x + 3 && r.z0 > bb.min.z - 3 && r.z0 < bb.max.z + 3)) continue;
    const lows = members.filter(it => it.roof && it.b.min.y >= 2.0 && it.b.min.y <= 5.4).map(it => it.b.min.y);
    if (s.x > 60 && s.z > 60 && !lows.length) continue;           // a whole map held together by one lid: leave it
    list.push({ members, bb, top, w: s.x, d: s.z, cx: (bb.min.x + bb.max.x) / 2, cz: (bb.min.z + bb.max.z) / 2, low: lows.length ? Math.min(...lows) : 0, f: 1 });
  }
  // a factor for each: the same one for the building on the far side of the map, different ones among its own kind
  const FS = [1.0, 1.35, 1.1, 1.2, 1.5, 1.05, 1.45];
  const sig = c => Math.round(c.w / 3) + 'x' + Math.round(c.d / 3) + 'x' + Math.round(c.top / 2);
  const bySig = new Map();
  for (const c of list) (bySig.get(sig(c)) || bySig.set(sig(c), []).get(sig(c))).push(c);
  for (const g of bySig.values()) {
    const done = new Set(); let k = Math.floor(rnd() * FS.length);
    for (const c of g) {
      if (done.has(c)) continue;
      const mate = g.find(o => o !== c && !done.has(o) && Math.hypot(o.cx + c.cx, o.cz + c.cz) < 2.5);
      c.f = FS[k++ % FS.length]; done.add(c);
      if (mate) { mate.f = c.f; done.add(mate); }
    }
  }
  // what a stair in it asks of the stretch: its steps get taller by the same factor, and 0.65 m is as far as a step goes
  const own = (b, cs) => { for (const c of cs) for (const it of c.members) {
    const q = it.b; if (b.min.x >= q.min.x - 0.06 && b.max.x <= q.max.x + 0.06 && b.min.z >= q.min.z - 0.06 && b.max.z <= q.max.z + 0.06 && b.min.y >= q.min.y - 0.06 && b.max.y <= q.max.y + 0.06) return c; } return null; };
  const groupsOf = new Map();                                     // comp -> { min.y rounded -> [tops] }
  for (const col of cols) {
    const c = own(col, list); if (!c) continue;
    const g = groupsOf.get(c) || groupsOf.set(c, new Map()).get(c), k = Math.round(col.min.y * 10);
    (g.get(k) || g.set(k, []).get(k)).push(col.max.y);
  }
  for (const c of list) {
    let riser = 0;
    const g = groupsOf.get(c);
    if (g) for (const [k, tops] of g) {
      const t = [...new Set(tops.map(v => Math.round(v * 20) / 20))].sort((p, q) => p - q), base = k / 10;
      if (base < 0.15 && t[0] - base < 1.0) riser = Math.max(riser, t[0] - base);        // the first step off the ground
      for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] <= 1.0) riser = Math.max(riser, t[i] - t[i - 1]);
    }
    c.fmax = riser > 0.05 ? Math.min(1.55, 0.62 / riser) : 2.1;
  }
  const done = [];
  for (const c of list) {
    if (c.low) c.f = Math.max(c.f, Math.min(c.fmax, 5.9 / c.low));
    c.f = Math.max(1, Math.min(c.fmax, c.f));              // never shrunk: that takes headroom away
    if (c.top * c.f > 24) c.f = Math.max(1, 24 / c.top);
    if (Math.abs(c.f - 1) < 0.04) continue;
    done.push(c);
  }
  if (!done.length) return 0;
  _mdKeepSupported(group, done);
  const owner = (b) => own(b, done);
  const before = _mdReach(name);
  for (const c of done) c.undo = [];
  // colliders first (the boxes below still carry their old sizes)
  for (const col of cols) {
    const c = owner(col); if (!c) continue;
    const was = [col.min.y, col.max.y, col.tall];
    col.min.y *= c.f; col.max.y *= c.f;
    if (was[1] <= 14 && col.max.y > 14) col.tall = true;
    c.undo.push(() => { col.min.y = was[0]; col.max.y = was[1]; if (was[2] === undefined) delete col.tall; else col.tall = was[2]; });
  }
  for (const c of done) for (const it of c.members) {
    const m = it.m, py = m.position.y, sy = m.scale.y, dh = m.userData.thDims ? m.userData.thDims.h : null;
    m.position.y *= c.f; m.scale.y *= c.f;
    if (m.userData.thDims) m.userData.thDims.h *= c.f;
    m.updateMatrixWorld(true);
    c.undo.push(() => { m.position.y = py; m.scale.y = sy; if (dh !== null) m.userData.thDims.h = dh; m.updateMatrixWorld(true); });
  }
  // what the theme pass had already merged onto them (trim, window lights) goes up with them
  for (const dm of group.children) {
    if (!dm.isMesh || !dm.userData || !dm.userData.themeDecor || !dm.geometry || !dm.geometry.attributes.position) continue;
    const pos = dm.geometry.attributes.position, orig = new Float32Array(pos.array);
    const owned = new Map();                                          // vertex -> comp
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k);
      for (const c of done) {
        if (x < c.bb.min.x - 0.5 || x > c.bb.max.x + 0.5 || z < c.bb.min.z - 0.5 || z > c.bb.max.z + 0.5 || y < -0.1 || y > c.top + 1.6) continue;
        if (c.members.some(it => x >= it.b.min.x - 0.5 && x <= it.b.max.x + 0.5 && z >= it.b.min.z - 0.5 && z <= it.b.max.z + 0.5)) { pos.setY(k, y * c.f); owned.set(k, c); break; }
      }
    }
    pos.needsUpdate = true; dm.geometry.computeBoundingSphere(); dm.geometry.computeBoundingBox();
    const byComp = new Map();
    for (const [k, c] of owned) (byComp.get(c) || byComp.set(c, []).get(c)).push(k);
    for (const [c, ks] of byComp) c.undo.push(() => { for (const k of ks) pos.setY(k, orig[k * 3 + 1]); pos.needsUpdate = true; dm.geometry.computeBoundingSphere(); dm.geometry.computeBoundingBox(); });
  }
  // keep what keeps the ways up: any building whose stretch lost some of what could be walked to is put back
  let kept = done.slice();
  const dbg = group.userData.structDbg = { base: before.up.size, passes: [] };
  for (let pass = 0; pass < 3; pass++) {
    const now = _mdReach(name), lost = [...before.up].filter(k => !now.up.has(k));
    dbg.passes.push({ now: now.up.size, lost: lost.length, kept: kept.length, ground: now.all.size, was: before.all.size });
    if (!_mdBroke(before, now)) break;
    const bad = new Set();
    for (const k of lost) {
      const x = before.x0 + (Math.floor(k / 1000) + 0.5) * before.CELL, z = before.z0 + (k % 1000 + 0.5) * before.CELL;
      for (const c of kept) if (x > c.bb.min.x - 3 && x < c.bb.max.x + 3 && z > c.bb.min.z - 3 && z < c.bb.max.z + 3) bad.add(c);
    }
    if (!bad.size) { for (const c of kept) for (const u of c.undo.reverse()) u(); kept = []; break; }    // (it lost ground, not a way up: all of it goes back)
    for (const c of bad) for (const u of c.undo.reverse()) u();
    kept = kept.filter(c => !bad.has(c));
  }
  group.userData.stretched = kept.map(c => ({ x: Math.round(c.cx), z: Math.round(c.cz), w: Math.round(c.w), d: Math.round(c.d), top: +c.top.toFixed(1), f: +c.f.toFixed(2), low: c.low }));
  return kept.length;
}
// 3) sixteen of the same, no longer. A "prop" is a small joined-up thing standing on the ground: a crate, a tree
// (trunk and the cones on it, which are a group), a pillar, a cone. Where five or more of one rough size stand about,
// no two stay alike: some go, the rest change height, width and turn, and none keeps the same shade.
function _mdVariety(name, rnd) {
  const group = MAP_GROUPS[name], cols = MAP_COLLIDERS[name], v = new THREE.Vector3(), spawns = _mdSpawnRects(name, 3);
  const dest = new Set(); try { for (const d of mapDestructibles) if (d.mapName === name && d.mesh) dest.add(d.mesh); } catch (e) {}
  const meshesOf = (o) => { const out = []; o.traverse(c => { if (c.isMesh && c.geometry && c.geometry.type !== 'PlaneGeometry') out.push(c); }); return out; };
  const items = [];
  for (const o of group.children) {
    if (!(o.isMesh || o.isGroup) || !o.visible || (o.userData && (o.userData.themeDecor || o.userData.eggSign)) || dest.has(o)) continue;
    if (o.isMesh && (!o.geometry || o.geometry.type === 'PlaneGeometry')) continue;
    const ms = meshesOf(o); if (!ms.length || ms.some(m => dest.has(m) || (m.userData && m.userData.themeDecor))) continue;
    const b = _mdBox(o); if (b.isEmpty()) continue;
    const s = b.getSize(v);
    if (s.y < 0.25 || Math.max(s.x, s.z) > 16 || b.max.y > 15) continue;
    items.push({ o, b: b.clone(), parts: ms.map(m => ({ m, box: _mdBox(m).clone() })) });
  }
  const find = _mdUnion(items, 0.2);
  const comps = new Map();
  items.forEach((it, i) => { const r = find(i); (comps.get(r) || comps.set(r, []).get(r)).push(it); });
  const props = [], S = _mdSolids(group);
  for (const members of comps.values()) {
    const bb = new THREE.Box3(); members.forEach(it => bb.union(it.b));
    const s = bb.getSize(v);
    if (members.length > 9 || bb.min.y > 0.3 || s.y < 0.9 || s.y > 14 || Math.max(s.x, s.z) > 14 || Math.min(s.x, s.z) < 0.5) continue;
    if (spawns.some(r => _mdHits(bb, r))) continue;
    // load-bearing: something that is not part of it sits on one of its tops (the temple's columns under its roof)
    const mine = new Set(); members.forEach(it => it.parts.forEach(pt => mine.add(pt.m)));
    const carries = members.some(it => it.parts.some(pt => S.over(pt.box.max.y).some(q =>
      !mine.has(q.m) && Math.abs(q.b.min.y - pt.box.max.y) <= 0.06 && _mdOverXZ(q.b, pt.box) > 0.01)));
    props.push({ carries, members, bb, w: s.x, d: s.z, h: s.y, cx: (bb.min.x + bb.max.x) / 2, cz: (bb.min.z + bb.max.z) / 2,
                 key: Math.round(s.x) + 'x' + Math.round(s.z) + 'x' + Math.round(s.y / 1.5) });
  }
  const groups = new Map();
  for (const p of props) (groups.get(p.key) || groups.set(p.key, []).get(p.key)).push(p);
  const before = _mdReach(name), undo = [], exposed0 = _mdExposed(name);
  let changed = 0;
  const inBox = (c, b) => c.min.x >= b.min.x - 0.06 && c.max.x <= b.max.x + 0.06 && c.min.z >= b.min.z - 0.06 && c.max.z <= b.max.z + 0.06 && c.min.y >= b.min.y - 0.06 && c.max.y <= b.max.y + 0.06;
  for (const g of groups.values()) {
    if (g.length < 5) continue;
    let removed = 0;
    for (const p of g) {
      const r = rnd();
      const parts = [].concat(...p.members.map(it => it.parts));
      const own = cols.filter(c => parts.some(pt => inBox(c, pt.box)));
      const ownedParts = parts.filter(pt => cols.some(c => inBox(c, pt.box)));
      const dropCols = () => { for (const c of own) { const i = cols.indexOf(c); if (i >= 0) cols.splice(i, 1); } };
      if (r < 0.16 && removed < g.length * 0.3) {
        if (p.carries) { removed++; continue; }     // (it keeps its turn at being removed, so the count after it is as it was)
        for (const it of p.members) group.remove(it.o);
        dropCols(); removed++; changed++;
        undo.push(() => { for (const it of p.members) group.add(it.o); for (const c of own) cols.push(c); });
        continue;
      }
      const sx = 0.8 + rnd() * 0.55, sz = 0.8 + rnd() * 0.55, sy = Math.min(0.7 + rnd() * 0.85, 8 / p.h);
      const yaw = rnd() < 0.4 ? (rnd() < 0.5 ? -1 : 1) * (0.15 + rnd() * 0.55) : 0, cs = Math.cos(yaw), sn = Math.sin(yaw);
      const k = 0.88 + rnd() * 0.26;
      if (p.carries) continue;                     // load-bearing: every draw made, nothing changed (#80)
      // each object about the middle of the prop's footprint, and up from the ground
      const saved = p.members.map(it => { const o = it.o; return { o, px: o.position.x, py: o.position.y, pz: o.position.z, sx: o.scale.x, sy: o.scale.y, sz: o.scale.z, ry: o.rotation.y }; });
      for (const it of p.members) {
        const o = it.o, dx = (o.position.x - p.cx) * sx, dz = (o.position.z - p.cz) * sz;
        o.position.x = p.cx + dx * cs + dz * sn; o.position.z = p.cz - dx * sn + dz * cs;
        o.position.y = p.bb.min.y + (o.position.y - p.bb.min.y) * sy;
        o.scale.set(o.scale.x * sx, o.scale.y * sy, o.scale.z * sz);
        o.rotation.y += yaw;
        if (o.userData.thDims) { o.userData.thDims.w *= sx; o.userData.thDims.d *= sz; o.userData.thDims.h *= sy; }
        o.updateMatrixWorld(true);
      }
      const nb = new THREE.Box3(); p.members.forEach(it => nb.union(_mdBox(it.o)));
      // it may not grow into anything else
      const blocked = cols.some(c => c.max.y > 0.35 && !own.includes(c) && nb.min.x < c.max.x - 0.2 && nb.max.x > c.min.x + 0.2 && nb.min.z < c.max.z - 0.2 && nb.max.z > c.min.z + 0.2 && nb.min.y < c.max.y - 0.2 && nb.max.y > c.min.y + 0.2);
      const dims = p.members.map(it => (it.o.userData.thDims ? { ...it.o.userData.thDims } : null));
      const restore = () => { saved.forEach((o, i) => { o.o.position.set(o.px, o.py, o.pz); o.o.scale.set(o.sx, o.sy, o.sz); o.o.rotation.y = o.ry; o.o.updateMatrixWorld(true); });
        p.members.forEach((it, i) => { if (dims[i] && it.o.userData.thDims) Object.assign(it.o.userData.thDims, dims[i]); }); };
      if (blocked || spawns.some(sp => _mdHits(nb, sp))) { restore(); continue; }
      dropCols();
      const n0 = cols.length, mats = [];
      for (const pt of ownedParts) cols.push(new THREE.Box3().setFromObject(pt.m));
      const added = cols.slice(n0);
      for (const pt of parts) {
        const m = pt.m;
        if (m.material && m.material.color) {
          mats.push([m, m.material]);
          m.material = m.material.clone();
          m.material.color.setRGB(Math.min(1, m.material.color.r * k), Math.min(1, m.material.color.g * k), Math.min(1, m.material.color.b * k));
        }
      }
      undo.push(() => { for (const c of added) { const i = cols.indexOf(c); if (i >= 0) cols.splice(i, 1); } for (const c of own) cols.push(c); restore(); for (const [m, mat] of mats) m.material = mat; });
      changed++;
    }
  }
  // and if it cost a way up anywhere, none of it is kept
  const after = changed ? _mdReach(name) : before, lostN = _mdLost(before, after);
  group.userData.varietyDbg = { base: before.up.size, lost: lostN, ground: [before.all.size, after.all.size], changed, props: props.length, loadBearing: props.filter(p => p.carries).length, groups: [...groups.values()].filter(g => g.length >= 5).length };
  if (changed && (_mdBroke(before, after) || _mdExposed(name) > exposed0)) { for (const u of undo.reverse()) u(); return 0; }
  return changed;
}
// 2) a second floor, where there is room for one
function _mdDeck(K, X, Z, ux, uz, H, P, L = 9) {
  const W = 3.6, F = _osFrame(K, X, Z, ux, uz), F2 = _osFrame(K, X, Z, -ux, -uz);
  F.box(-L, L, -W, W, H - 0.5, 0.5, P.conc);
  for (const a of [-L + 1, 0, L - 1]) for (const b of [-W + 0.8, W - 0.8]) F.box(a - 0.45, a + 0.45, b - 0.45, b + 0.45, 0, H - 0.5, P.dark);
  const o = { u0: -L + 0.5, v0: W + 0.3, levels: 2, rise: H / 2, c: P.dark, lc: P.main, attach: k => (k === 1 ? { u0: -L, u1: L, vEdge: W } : null) };
  const a = _osClimb(F, o), b = _osClimb(F2, o);
  // cover along the long edges, with a gap where each stair comes up
  const gap = (side) => side > 0 ? [-L, -L + 3.6] : [L - 3.6, L];
  for (const side of [-1, 1]) {
    const g = gap(side), segs = [[-L, g[0]], [g[1], L]].filter(s => s[1] - s[0] > 1.2);
    for (const [u0, u1] of segs) {
      const m = (u0 + u1) / 2, half = (u1 - u0) / 2;
      // a gap in the middle of each run, so the edge is cover and not a wall
      const cut = (u0 + u1) / 2;
      F.box(u0, cut - 1.6, side * (W - 0.3), side * W, H, 1.1, P.acc);
      F.box(cut + 1.6, u1, side * (W - 0.3), side * W, H, 1.1, P.acc);
    }
  }
  F.box(-L, -L + 0.3, -W, W, H, 1.1, P.acc);   // the closed ends: the stairs come up the sides
  F.box(L - 0.3, L, -W, W, H, 1.1, P.acc);
  return { pois: [{ u: 0, v: 0, y: H }, { u: 6, v: 2, y: H }, { u: -6, v: -2, y: H }], F };
}
function _mdDecks(name, rnd) {
  const cols = MAP_COLLIDERS[name], b = MAP_BOUNDS[name], K = _bkit(name), th = MAP_THEMES[name];
  const P = th ? { main: th.t, acc: th.a, conc: _thShade(th.d, 0.95), dark: _thShade(th.w2, 0.55), rock: th.c }
               : { main: 0x8a8f98, acc: 0xb0b4ba, conc: 0x9a9ea6, dark: 0x4a4e56, rock: 0x7a7e86 };
  const spawns = _mdSpawnRects(name, 6), area = 4 * b.halfX * b.halfZ;
  const zones = (MAP_GIMMICKS[name] && [].concat(...Object.values(MAP_GIMMICKS[name]))) || [];
  // anything solid between the floor and a deck's ceiling clearance, on a 2 m grid
  const GC = 2, gx = Math.ceil(2 * b.halfX / GC) + 2, gz = Math.ceil(2 * b.halfZ / GC) + 2, occ = new Uint8Array(gx * gz);
  for (const c of cols) {
    if (!(c.max.y > 0.35 && c.min.y < 11)) continue;
    const i0 = Math.max(0, Math.floor((c.min.x + b.halfX) / GC)), i1 = Math.min(gx - 1, Math.floor((c.max.x + b.halfX) / GC));
    const j0 = Math.max(0, Math.floor((c.min.z + b.halfZ) / GC)), j1 = Math.min(gz - 1, Math.floor((c.max.z + b.halfZ) / GC));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) occ[i * gz + j] = 1;
  }
  const free = (cx, cz, ux, H, L) => {
    // the deck, both stairs and a metre round them
    const along = ux !== 0, hu = L + 1.6, hv = 9.2;
    const r = along ? { x0: cx - hu, x1: cx + hu, z0: cz - hv, z1: cz + hv } : { x0: cx - hv, x1: cx + hv, z0: cz - hu, z1: cz + hu };
    if (r.x0 < -b.halfX + 4 || r.x1 > b.halfX - 4 || r.z0 < -b.halfZ + 4 || r.z1 > b.halfZ - 4) return false;
    if (spawns.some(s => r.x1 > s.x0 && r.x0 < s.x1 && r.z1 > s.z0 && r.z0 < s.z1)) return false;
    for (const z of zones) { const zx = z.x, zz = z.z, rad = z.r || Math.max(z.w || 0, z.d || 0) / 2 + 2; if (zx > r.x0 - rad && zx < r.x1 + rad && zz > r.z0 - rad && zz < r.z1 + rad) return false; }
    const i0 = Math.max(0, Math.floor((r.x0 + b.halfX) / GC)), i1 = Math.min(gx - 1, Math.floor((r.x1 + b.halfX) / GC));
    const j0 = Math.max(0, Math.floor((r.z0 + b.halfZ) / GC)), j1 = Math.min(gz - 1, Math.floor((r.z1 + b.halfZ) / GC));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (occ[i * gz + j]) return false;
    return true;
  };
  const want = area > 40000 ? 3 : area > 15000 ? 2 : 1, placed = [];
  const heights = [5.2, 6.2, 5.6];
  for (let pair = 0; pair < want; pair++) {
    const H = heights[pair % heights.length];
    let best = null, bestScore = Infinity;
    for (const L of [9, 6]) {
      for (let x = -b.halfX + 12; x <= b.halfX - 12; x += 4) for (let z = 0; z <= b.halfZ - 12; z += 4) {
        for (const ux of [1, 0]) {
          if (Math.hypot(x, z) < 12) continue;
          if (placed.some(p => Math.hypot(p.x - x, p.z - z) < 24 || Math.hypot(p.x + x, p.z + z) < 24)) continue;
          if (!free(x, z, ux, H, L) || !free(-x, -z, ux, H, L)) continue;
          // not hard against the middle and not hard against the edge: a third of the way out
          const score = Math.abs(Math.hypot(x, z) - 0.34 * Math.min(b.halfX, b.halfZ) * 1.6) + rnd() * 6;
          if (score < bestScore) { bestScore = score; best = { x, z, ux, L }; }
        }
      }
      if (best) break;
    }
    if (!best) continue;
    for (const s of [1, -1]) {
      const X = best.x * s, Z = best.z * s, ux = best.ux ? s : 0, uz = best.ux ? 0 : s;
      const r = _mdDeck(K, X, Z, ux, uz, H, P, best.L);
      const F = _osFrame(K, X, Z, ux, uz);
      for (const p of r.pois) { const [wx, wz] = F.W(p.u, p.v); K.poi('deck', wx, wz, p.y); (MAP_GROUPS[name].userData.deckPois = MAP_GROUPS[name].userData.deckPois || []).push({ wx, wz, y: p.y }); }
    }
    placed.push(best);
  }
  return placed.length * 2;
}
function _depthMap(name) {
  if (MD_SKIP.has(name) || !MAP_GROUPS[name] || !MAP_BOUNDS[name] || !MAP_COLLIDERS[name]) return;
  const rnd = _thRng(name + ':depth'), got = {};
  try { got.structures = _mdStructures(name, rnd); } catch (e) { console.warn('[depth]', name, 'structures', e); }
  try { got.varied = _mdVariety(name, rnd); } catch (e) { console.warn('[depth]', name, 'variety', e); }
  try { got.decks = _mdDecks(name, rnd); } catch (e) { console.warn('[depth]', name, 'decks', e); }
  MAP_GROUPS[name].userData.depth = got;
}

// ═══ 🧱 WEAR ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// The maps were too perfect: every surface one flat colour. This is the pass that wears them down, done to a map the first time it
// is played (after its dressing, with the other upgrades): stains, cracks, scorch marks, scuffs and big faint blotches on the ground and
// on raised floors, dirt along the foot of the walls, and loose rubble. (The marks on the walls themselves were too much detail.)
// All of it is visual only: no collider, nothing you can stand on or shoot, no change to any route. The decals are
// one batch per map (one draw call, drawn before everything else that is see-through) and the rubble another, from
// the map's own name as the seed, so everybody's copy is worn the same way. How much, and in what dirt, depends on
// the place: a trench is filthy, a space station is scuffed, a duel arena (plain grid, flat colours) is left alone.
var _wearAtlasTex = null;
function _wearAtlas() {
  if (_wearAtlasTex) return _wearAtlasTex;
  const S = 256, N = 4, cv = document.createElement('canvas');
  cv.width = cv.height = S * N;
  const g = cv.getContext('2d'), rnd = _thRng('wear-atlas');
  const R = (a, b) => a + rnd() * (b - a);
  const W = a => 'rgba(255,255,255,' + a + ')';
  const cell = (i, fn) => { g.save(); g.beginPath(); g.rect((i % N) * S, Math.floor(i / N) * S, S, S); g.clip(); g.translate((i % N) * S, Math.floor(i / N) * S); fn(); g.restore(); };
  const blob = (x, y, r, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, W(a)); gr.addColorStop(0.55, W(a * 0.55)); gr.addColorStop(1, W(0));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
  };
  const dot = (x, y, r, a) => { g.fillStyle = W(a); g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
  // 0-2 cracks: a hairline that wanders and forks, with a soft lip either side of it
  for (let k = 0; k < 3; k++) cell(k, () => {
    g.lineCap = 'round'; g.lineJoin = 'round';
    const branch = (x, y, ang, len, w, depth) => {
      let px = x, py = y;
      const steps = Math.max(3, Math.floor(len / 9));
      for (let s = 0; s < steps; s++) {
        ang += R(-0.5, 0.5);
        const nx = px + Math.cos(ang) * R(5, 12), ny = py + Math.sin(ang) * R(5, 12);
        g.strokeStyle = W(0.28); g.lineWidth = w * 2.6; g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
        g.strokeStyle = W(0.95); g.lineWidth = Math.max(0.8, w); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
        px = nx; py = ny;
        if (depth < 2 && rnd() < 0.2) branch(px, py, ang + R(0.5, 1.2) * (rnd() < 0.5 ? -1 : 1), len * R(0.3, 0.55), w * 0.7, depth + 1);
        if (px < 8 || px > S - 8 || py < 8 || py > S - 8) break;
      }
    };
    for (let i = 0; i < 1 + (k % 2); i++) branch(R(40, 215), R(40, 215), R(0, 6.28), R(90, 150), R(1.6, 2.6), 0);
  });
  // 3-4 scorch: a soot bloom with a ragged edge and a spatter of flecks
  for (let k = 0; k < 2; k++) cell(3 + k, () => {
    blob(128, 128, 112, 0.5);
    for (let i = 0; i < 70; i++) { const a = R(0, 6.28), d = R(10, 85); blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, R(10, 34), R(0.1, 0.34)); }
    blob(128, 128, 54, 0.62);
    for (let i = 0; i < 40; i++) { const a = R(0, 6.28), d = R(80, 118); dot(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, R(1.2, 3.2), R(0.3, 0.8)); }
  });
  // 5-7 stains: several soft lobes and a dried edge
  for (let k = 0; k < 3; k++) cell(5 + k, () => {
    for (let i = 0; i < 5 + k * 2; i++) { const a = R(0, 6.28), d = R(0, 60); blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, R(26, 62), R(0.35, 0.65)); }
    g.strokeStyle = W(0.3); g.lineWidth = 2; g.beginPath(); g.ellipse(128 + R(-12, 12), 128 + R(-12, 12), R(46, 64), R(36, 54), R(0, 3), 0, 6.28); g.stroke();
  });
  // 10 a patch where the paint or plaster has come away: ragged edge, mottled inside, a few flakes round it
  cell(10, () => {
    const pts = [], n = Math.floor(R(10, 15));
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.28, r = R(52, 112); pts.push([128 + Math.cos(a) * r * R(0.9, 1.2), 128 + Math.sin(a) * r * R(0.7, 1)]); }
    g.fillStyle = W(0.92); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 60; i++) dot(R(30, 226), R(30, 226), R(1.5, 7), R(0.25, 0.8));
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 12; i++) { const a = R(0, 6.28); dot(128 + Math.cos(a) * R(95, 120), 128 + Math.sin(a) * R(80, 108), R(3, 9), 0.85); }
  });
  // 11 a repair: a square-ish patch of different material, rough at the edges
  cell(11, () => {
    const x0 = R(22, 40), y0 = R(26, 46), x1 = R(216, 234), y1 = R(210, 230);
    g.fillStyle = W(0.9); g.beginPath(); g.moveTo(x0, y0);
    const edge = (xa, ya, xb, yb) => { for (let i = 0; i <= 12; i++) { const t = i / 12; g.lineTo(xa + (xb - xa) * t + R(-4, 4), ya + (yb - ya) * t + R(-4, 4)); } };
    edge(x0, y0, x1, y0); edge(x1, y0, x1, y1); edge(x1, y1, x0, y1); edge(x0, y1, x0, y0);
    g.closePath(); g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 40; i++) dot(R(30, 226), R(30, 226), R(1, 5), R(0.15, 0.55));
    g.globalCompositeOperation = 'source-over';
  });
  // 14 scuffs and scratches, all running one way
  cell(14, () => {
    g.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const x = R(20, 236), y = R(20, 236), a = -0.5 + R(-0.18, 0.18), l = R(25, 120);
      g.strokeStyle = W(R(0.25, 0.7)); g.lineWidth = R(0.8, 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });
  // 15 a long soft smear (dust, a damp patch, a faint blotch of a different shade)
  cell(15, () => {
    g.save(); g.translate(128, 128); g.scale(1, 0.42);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 120);
    gr.addColorStop(0, W(0.85)); gr.addColorStop(0.6, W(0.42)); gr.addColorStop(1, W(0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 120, 0, 6.28); g.fill(); g.restore();
    for (let i = 0; i < 40; i++) blob(R(20, 236), R(88, 168), R(6, 16), R(0.05, 0.15));
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.anisotropy = Math.min(4, (typeof renderer !== 'undefined' && renderer.capabilities.getMaxAnisotropy) ? renderer.capabilities.getMaxAnisotropy() : 1);
  if ('colorSpace' in tex && THREE.SRGBColorSpace !== undefined) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  _wearAtlasTex = tex;
  return tex;
}
const WEAR_CELL = { crack: [0, 1, 2], scorch: [3, 4], stain: [5, 6, 7], chip: 10, patch: 11, scuff: 14, smear: 15 };      // (where each is on the atlas)
// How worn, and in what dirt, by the kind of place (MAP_THEMES motif), then adjusted for the war-torn and the sterile.
// grime: dirt along the foot of walls · crack · stain · scorch: blast marks · rubble: loose chunks · tint: what the dirt is
const WEAR_PROFILE = {
  urban:      { grime: .8,  crack: .8,   stain: .85, scorch: .35, rubble: .8,  tint: 'soot' },
  industrial: { grime: .85, crack: .65,  stain: .95, scorch: .2,  rubble: .65, tint: 'rust' },
  nature:     { grime: .6,  crack: .4,   stain: .65, scorch: .2,  rubble: .55, tint: 'moss' },
  desert:     { grime: .55, crack: .75,  stain: .45, scorch: .15, rubble: .85, tint: 'dust' },
  fire:       { grime: .95, crack: .75,  stain: .75, scorch: .55, rubble: .75, tint: 'soot' },
  ice:        { grime: .4,  crack: .55,  stain: .35, scorch: .05, rubble: .4,  tint: 'slush' },
};
const WEAR_MAP_TWEAK = { battlefield: { scorch: 2, rubble: 1.3 } };
const WEAR_TINT = {
  soot:  { dirt: 0x14110e, run: 0x2a241d, light: 0xcfc6b4 },
  rust:  { dirt: 0x1c1712, run: 0x6a3a1c, light: 0xcdc6b6 },
  moss:  { dirt: 0x233420, run: 0x3a5a2b, light: 0xc4bea6 },
  dust:  { dirt: 0x8a7550, run: 0x9c8660, light: 0xe6d8b0 },
  slush: { dirt: 0x55595c, run: 0x6a7074, light: 0xf2f6f8 },
  grey:  { dirt: 0x15171b, run: 0x2a2e36, light: 0xc8ccd4 },
};
function _wearProfileFor(name, th) {
  const base = WEAR_PROFILE[th.motif] || WEAR_PROFILE.industrial, tw = WEAR_MAP_TWEAK[name] || {};
  const p = { ...base, tint: tw.tint || base.tint };
  for (const k of ['grime', 'crack', 'stain', 'scorch', 'rubble']) p[k] = Math.max(0, Math.min(1.6, base[k] * (tw[k] != null ? tw[k] : 1)));
  return p;
}
var WEAR_GAIN = 1.5;   // how strong every mark is, overall: the knob to turn if the maps come out too clean or too grubby
const WEAR_MAX_QUADS = 17000;      // for a whole map
// The maps built since the theme table that have none of their own: how worn they are, and the colour of their floor
const WEAR_UNTHEMED = { };
// Places that are not meant to look used: the neon and sci-fi maps (Cyber City, the station, the labs), the fairground
// ones, an opera house and a shop. Rust, soot and grime on a hard-light city read as a different map; they get no wear.
const WEAR_CLEAN_MOTIFS = new Set(['space', 'neon', 'carnival']);
const WEAR_CLEAN_MAPS = new Set(['opera', 'supermarket', 'sky_arena', 'battleground', 'atoll', 'zombie_tower', 'boss_arena']);   // (the tower dresses itself: stains, numbers, hazard stripes)
function wearIsClean(name) {
  const th = MAP_THEMES[name];
  return WEAR_CLEAN_MAPS.has(name) || WEAR_CLEAN_MOTIFS.has(th ? th.motif : WEAR_UNTHEMED[name]);
}
function addMapWear(name) {
  const G = MAP_GROUPS[name];
  if (!G || G.userData.mapWear || DUEL_ONLY_MAPS.has(name) || wearIsClean(name) || ['range', 'lobby13', 'obby', 'pinball_arcade', 'neon_tokyo'].includes(name)) return;
  let th = MAP_THEMES[name];
  if (!th) {
    if (!WEAR_UNTHEMED[name]) return;
    let floorCol = 0x585d63, best = 0;
    G.updateMatrixWorld(true);
    G.traverse(m => {   // the biggest flat slab is the floor
      if (!m.isMesh || !m.geometry || !m.material || Array.isArray(m.material) || !m.material.color || m.material.transparent) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const sz = m.geometry.boundingBox.getSize(new THREE.Vector3());
      if (sz.y < 0.8 && sz.x * sz.z > best && m.geometry.attributes.position.count <= 36) { best = sz.x * sz.z; floorCol = m.material.color.getHex(); }
    });
    th = { g: floorCol, motif: WEAR_UNTHEMED[name] };
  }
  const prof = _wearProfileFor(name, th);
  const bounds = MAP_BOUNDS[name]; if (!bounds) return;
  const rnd = _thRng(name + ':wear'), R = (a, b) => a + rnd() * (b - a), pick = arr => arr[Math.floor(rnd() * arr.length)];
  const tint = WEAR_TINT[prof.tint] || WEAR_TINT.soot;
  const rgb = hex => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
  const D = { p: [], n: [], uv: [], c: [], q: 0 };
  const cellUV = i => { const col = i % 4, row = Math.floor(i / 4), e = 0.006; return [col / 4 + e, 1 - (row + 1) / 4 + e, (col + 1) / 4 - e, 1 - row / 4 - e]; };
  // One quad: centre, the two axes it spans (u across, v up the face), half sizes, the face normal, which cell of the atlas,
  // a colour and an alpha, and whether to mirror it (so one picture is not obviously the same picture).
  const emit = (cx, cy, cz, ux, uy, uz, vx, vy, vz, hu, hv, nx, ny, nz, cellId, col, a, fu, fv) => {
    if (D.q >= WEAR_MAX_QUADS || a < 0.02) return false;
    a = Math.min(0.95, a * WEAR_GAIN);
    const [u0, v0, u1, v1] = cellUV(cellId), ua = fu ? u1 : u0, ub = fu ? u0 : u1, va = fv ? v1 : v0, vb = fv ? v0 : v1;
    const K = [[-1, -1, ua, va], [1, -1, ub, va], [1, 1, ub, vb], [-1, 1, ua, vb]];
    const P = K.map(([su, sv, tu, tv]) => [cx + ux * hu * su + vx * hv * sv, cy + uy * hu * su + vy * hv * sv, cz + uz * hu * su + vz * hv * sv, tu, tv]);
    for (const i of [0, 1, 2, 0, 2, 3]) { D.p.push(P[i][0], P[i][1], P[i][2]); D.n.push(nx, ny, nz); D.uv.push(P[i][3], P[i][4]); D.c.push(col[0], col[1], col[2], a); }
    D.q++;
    return true;
  };
  const shade = (hex, f) => rgb(_thShade(hex, f)), mix = (a, b, f) => rgb(_thMix(a, b, f));
  const lum = hex => (((hex >> 16) & 255) * 0.299 + ((hex >> 8) & 255) * 0.587 + (hex & 255) * 0.114) / 255;
  // dirt on a dark surface does not show: there the wear is the pale kind (dust, lime, scuffed paint)
  const dirtOn = (hex, f) => lum(hex) < 0.4 ? mix(hex, 0xc4bcad, 0.6 * f + 0.2) : mix(_thShade(hex, 0.3), tint.dirt, 0.55);
  // ── every box that is a real, opaque, upright surface
  G.updateMatrixWorld(true);
  const boxes = [];
  G.traverse(m => {
    if (!m.isMesh || !m.geometry || m.userData.themeDecor || m.userData.mapWear || m.userData.mapGlow || m.visible === false) return;
    // a box's size is its geometry's bounds (times its scale): the sizes the theme pass noted (thDims) go stale when a later pass
    // resizes the geometry and scales the mesh to make up the difference, and a decal sized from them floats off the face
    let P = null;
    const pc = m.geometry.attributes && m.geometry.attributes.position ? m.geometry.attributes.position.count : 0;
    if (m.geometry.type === 'BoxGeometry' || pc === 24 || pc === 36) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox, sz = bb.getSize(new THREE.Vector3());
      // only a box about its own centre: the face positions assume it
      if (Math.abs((bb.max.x + bb.min.x) / 2) < 0.01 && Math.abs((bb.max.y + bb.min.y) / 2) < 0.01 && Math.abs((bb.max.z + bb.min.z) / 2) < 0.01) P = { width: sz.x, height: sz.y, depth: sz.z };
    }
    const mat = m.material;
    // nothing you cannot see: a box can be invisible through its material (the height limits, the walls round the edge of the sky),
    // and a decal laid on one would float in mid-air
    if (!P || !mat || Array.isArray(mat) || mat.transparent || mat.visible === false || mat.colorWrite === false || mat.alphaTest > 0 || (mat.opacity != null && mat.opacity < 0.98)) return;
    if (mat.isMeshBasicMaterial || (mat.emissive && mat.emissive.getHex()) || !mat.color) return;
    const e = m.matrixWorld.elements;
    if (Math.abs(e[5]) < 0.99) return;
    const sx = Math.hypot(e[0], e[1], e[2]) || 1, sy = Math.hypot(e[4], e[5], e[6]) || 1, sz = Math.hypot(e[8], e[9], e[10]) || 1;
    // scenery is not a wall: the clouds and floating islands high above the map, and the mountains and far buildings beyond its edge
    if (e[13] - P.height * sy / 2 > 28 || Math.abs(e[12]) > bounds.halfX + 2 || Math.abs(e[14]) > bounds.halfZ + 2) return;
    boxes.push({ x: e[12], y: e[13], z: e[14], w: P.width * sx, h: P.height * sy, d: P.depth * sz, ax: [e[0] / sx, e[2] / sx], az: [e[8] / sz, e[10] / sz], col: mat.color.getHex(), cls: m.userData.thCls || null });
  });
  const inside = (x, z, m = 0) => Math.abs(x) <= bounds.halfX - m && Math.abs(z) <= bounds.halfZ - m;
  // ── 1. WALLS: the four sides of everything that stands up
  const faces = [];
  for (const b of boxes) {
    if (b.h < 1.3) continue;
    for (const [axis, sgn] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) {
      const dir = axis === 'x' ? b.ax : b.az, half = (axis === 'x' ? b.w : b.d) / 2, len = axis === 'x' ? b.d : b.w;
      const nx = dir[0] * sgn, nz = dir[1] * sgn;
      const fx = b.x + nx * half, fz = b.z + nz * half;
      if (!inside(fx + nx * 0.6, fz + nz * 0.6, -0.5)) continue;          // the outside of a perimeter wall
      if (len < 0.9) continue;
      faces.push({ b, nx, nz, fx, fz, len, ux: nz, uz: -nx });              // u runs along the face: cross(up, n), so u x up = n and the quad faces out
    }
  }
  // ── 2. FLOORS: the open ground, and the tops of decks and roofs you can see from the ground
  const colliders = (MAP_COLLIDERS[name] || []).filter(c => c.max.y > 0.18 && c.min.y < 1.9 && (c.max.x - c.min.x) * (c.max.z - c.min.z) > 0.04);
  const inVoid = (x, z) => {
    const v = MAP_VOID[name];
    if (v && (v.rects ? v.rects.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) : Math.abs(x) <= v.halfX && Math.abs(z) <= v.halfZ)) return true;
    const gz = MAP_GIMMICKS[name] && MAP_GIMMICKS[name].damageZones;
    return !!(gz && gz.some(r => r.w ? _pointInRotRect(x, z, r, 1) : Math.hypot(x - r.x, z - r.z) < r.r + 1));
  };
  // the ground's height at a point: the thin floor slabs a map lays over y = 0 raise it
  const slabs = (MAP_COLLIDERS[name] || []).filter(c => c.max.y > 0.01 && c.max.y < 0.8 && c.min.y < 0.25 && (c.max.x - c.min.x) >= 3 && (c.max.z - c.min.z) >= 3);
  const groundAt = (x, z) => { let y = 0; for (const c of slabs) if (x > c.min.x && x < c.max.x && z > c.min.z && z < c.max.z && c.max.y > y) y = c.max.y; return y; };
  const clear = (x, z, r) => {
    const gy = groundAt(x, z) + 0.3;
    for (const c of colliders) if (c.max.y > gy && x > c.min.x - r && x < c.max.x + r && z > c.min.z - r && z < c.max.z + r) return false;
    return true;
  };
  const floor = (x, y, z, size, cellId, col, a, layer = 0, yaw = null) => {
    const t = yaw == null ? R(0, 6.28) : yaw, c = Math.cos(t), s = Math.sin(t);
    return emit(x, y + 0.012 + layer * 0.003, z, c, 0, s, s, 0, -c, size / 2, size / 2 * R(0.75, 1), 0, 1, 0, cellId, col, a, rnd() < 0.5, rnd() < 0.5);
  };
  const groundCol = th.g;
  const area = bounds.halfX * bounds.halfZ * 4;
  // Spread over the whole floor on a jittered grid (about one cell in 6.5 m), a mark or two in every cell, so no big stretch of
  // ground is left clean and none is heaped: random points leave bald patches and clumps.
  const cellS = Math.max(5.5, Math.min(9, 6.5 / Math.sqrt(0.55 + prof.stain * 0.5)));
  for (let gx = -bounds.halfX + 2; gx < bounds.halfX - 2 && D.q < WEAR_MAX_QUADS - 700; gx += cellS) for (let gz = -bounds.halfZ + 2; gz < bounds.halfZ - 2 && D.q < WEAR_MAX_QUADS - 700; gz += cellS) {
    for (let k = rnd() < 0.55 ? 2 : 1; k > 0; k--) {
      const x = gx + R(0, cellS), z = gz + R(0, cellS);
      if (Math.abs(x) > bounds.halfX - 2.5 || Math.abs(z) > bounds.halfZ - 2.5 || inVoid(x, z)) continue;
      const roll = rnd(), size0 = R(1.2, 3.8);
      if (!clear(x, z, size0 * 0.3)) continue;
      const y = groundAt(x, z);
      if (roll < 0.24)      floor(x, y, z, size0, pick(WEAR_CELL.stain), rnd() < 0.25 ? rgb(tint.run) : dirtOn(groundCol, 0.9), R(0.38, 0.62) * Math.min(1, 0.5 + prof.stain));
      else if (roll < 0.42) floor(x, y, z, size0 * 1.4, pick(WEAR_CELL.crack), rgb(_thShade(groundCol, 0.1)), R(0.7, 0.92) * Math.min(1, 0.5 + prof.crack));
      else if (roll < 0.58) floor(x, y, z, R(6, 14), WEAR_CELL.smear, rnd() < 0.55 ? shade(groundCol, 0.55) : mix(groundCol, tint.light, 0.3), R(0.2, 0.36));    // a big blotch
      else if (roll < 0.68) floor(x, y, z, size0 * 1.2, WEAR_CELL.scuff, dirtOn(groundCol, 0.8), R(0.4, 0.65));                                                      // scuffs, all one way
      else if (roll < 0.8)  floor(x, y, z, size0 * 1.3, rnd() < 0.55 ? WEAR_CELL.patch : WEAR_CELL.chip, shade(groundCol, rnd() < 0.5 ? R(0.6, 0.85) : R(1.2, 1.5)), R(0.6, 0.9));        // a patched bit of floor
      else if (roll < 0.92) floor(x, y, z, size0 * 1.1, WEAR_CELL.smear, mix(groundCol, 0x20262c, 0.6), R(0.4, 0.65));                                               // damp
      else if (prof.scorch > 0.1) floor(x, y, z, size0 * 0.9, pick(WEAR_CELL.scorch), rgb(0x0e0c0a), R(0.4, 0.65) * Math.min(1, prof.scorch + 0.3));
    }
  }
  // dirt against the foot of a wall on the floor side too, and the odd crack running along it
  for (const f of faces.slice().sort(() => rnd() - 0.5).slice(0, 160)) {
    if (D.q >= WEAR_MAX_QUADS) break;
    if (f.b.h < 2 || f.len < 3 || rnd() > 0.6 * prof.grime + 0.15) continue;
    const gy = groundAt(f.fx + f.nx * 0.4, f.fz + f.nz * 0.4), u = R(-f.len / 2 + 1, f.len / 2 - 1);
    if (!clear(f.fx + f.nx * 0.7 + f.ux * u, f.fz + f.nz * 0.7 + f.uz * u, 0.2)) continue;
    const ang = Math.atan2(f.uz, f.ux);
    floor(f.fx + f.nx * 0.55 + f.ux * u, gy, f.fz + f.nz * 0.55 + f.uz * u, R(2, 4.5), WEAR_CELL.smear, prof.tint === 'dust' ? mix(groundCol, tint.light, 0.5) : shade(groundCol, 0.5), R(0.25, 0.5), 1, ang);
  }
  // raised floors that can be seen from the ground: decks, platforms, flat roofs below five metres
  for (const b of boxes) {
    if (D.q >= WEAR_MAX_QUADS) break;
    const top = b.y + b.h / 2;
    if (b.h > 1.6 || top > 5 || top < 0.5 || b.w * b.d < 10 || Math.min(b.w, b.d) < 2.4 || rnd() > 0.7) continue;
    for (let i = 0; i < Math.min(5, Math.floor(b.w * b.d / 40) + 1); i++) {
      const lu = R(-b.w / 2 + 0.8, b.w / 2 - 0.8), lv = R(-b.d / 2 + 0.8, b.d / 2 - 0.8);
      const px = b.x + b.ax[0] * lu + b.az[0] * lv, pz = b.z + b.ax[1] * lu + b.az[1] * lv;
      const roll = rnd();
      floor(px, top, pz, R(1.2, 3), roll < 0.4 ? pick(WEAR_CELL.stain) : roll < 0.75 ? pick(WEAR_CELL.crack) : WEAR_CELL.scuff, shade(b.col, roll < 0.75 ? 0.25 : 0.4), R(0.3, 0.6), 2);
    }
  }
  // ── 3. RUBBLE: loose chunks heaped at the foot of walls and scattered about (small boxes, no colliders)
  const rub = _thBuf(), nRub = Math.round(Math.min(760, 140 + area / 40) * prof.rubble);
  const piece = (x, y, z, hex) => {
    const sx = R(0.03, 0.13), sz = R(0.03, 0.13), sy = R(0.02, 0.08);
    _thBox(rub, { position: { x, y: y + sy / 2, z }, rotation: { y: R(0, 6.28) } }, 0, 0, 0, sx, sy, sz, _thShade(hex, R(0.7, 1.2)));
  };
  let heaps = 0;
  for (const f of faces.slice().sort(() => rnd() - 0.5)) {
    if (heaps * 5 > nRub * 0.7) break;
    if (f.b.h < 1.8 || f.len < 2.5 || rnd() > 0.5) continue;
    const u = R(-f.len / 2 + 0.4, f.len / 2 - 0.4), cx = f.fx + f.nx * 0.2 + f.ux * u, cz = f.fz + f.nz * 0.2 + f.uz * u;
    if (!clear(cx + f.nx * 0.4, cz + f.nz * 0.4, 0.15)) continue;
    const gy = groundAt(cx, cz), n = 4 + Math.floor(rnd() * 5);
    for (let i = 0; i < n; i++) piece(cx + f.nx * R(0, 0.55) + f.ux * R(-0.4, 0.4), gy, cz + f.nz * R(0, 0.55) + f.uz * R(-0.4, 0.4), rnd() < 0.55 ? f.b.col : groundCol);
    heaps++;
  }
  for (let i = 0, t = 0; i < nRub * 0.3 && t < nRub * 4; t++) {
    const x = R(-bounds.halfX + 2, bounds.halfX - 2), z = R(-bounds.halfZ + 2, bounds.halfZ - 2);
    if (inVoid(x, z) || !clear(x, z, 0.2)) continue;
    piece(x, groundAt(x, z), z, rnd() < 0.5 ? groundCol : tint.run);
    i++;
  }
  // ── build
  G.userData.mapWear = { quads: D.q, rubble: rub.boxes, faces: faces.length };
  if (D.q) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(D.p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(D.n, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(D.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(D.c, 4));
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: _wearAtlas(), vertexColors: true, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    mesh.renderOrder = -1; mesh.receiveShadow = true; mesh.castShadow = false;
    mesh.userData.themeDecor = true; mesh.userData.mapWear = true;
    mesh.raycast = () => {};            // a stain is not a wall: nothing aims at, or is blocked by, a decal
    G.add(mesh);
  }
  _thMesh(G, rub, false);
  const last = G.children[G.children.length - 1];
  if (rub.p.length && last) { last.userData.mapWear = true; last.raycast = () => {}; }
}
// Taller buildings, raised decks, the easter eggs and the wear are done to a themed map the first time it is played, in this order (the
// stretching has to see the layout as it was built), always from the map's own name as the seed: every player's copy comes out the same.
function _upgradeMap(name) {
  const g = MAP_GROUPS[name];
  if (g?._old) { upgradeOldMap(name); return; }                                // (old-map-dressing.js)
  if (name === 'range' || !g || g._upgraded || !MAP_THEMES[name]) return;      // (training lanes stay clear)
  g._upgraded = true;
  _depthMap(name);
  _eggsMap(name);
  addMapWear(name);
  g._weathered = false; weatherMapGroup(g);                                    // what was just added gets the same surface as the rest
}

// What a themed map gets on the way in, ahead of what every map gets (map-loader.js).
MAP_PASSES.unshift(_upgradeMap, dressThemeMap);
