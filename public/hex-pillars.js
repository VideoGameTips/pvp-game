// ⬡ GRIDLOCKED (HEX PILLARS), traced from Andy's map sheet: smooth lavender hexagon pillars standing in a black void, no grid and no decoration.
// The top-down layout on the sheet is copied pillar by pillar: a big round centre platform with a raised cap on it, an arm running east and west that
// forks to two pillar heads each, a seven-hex cluster in each corner, sloped bridges between them, and a long four-hex platform at the north and south
// ends where the teams start. The sheet is mirrored left to right and top to bottom, so one quarter is written down and mirrored. A fall is instant death.
// The lowest walkways are at floor level (the floor exists only under them, MAP_VOID.inside); everything higher is a collider: a pillar is four boxes
// stepped to fit inside its hexagon, a slope or raised bridge is a bed of small boxes under a smooth slab.
(() => {
  'use strict';
  if (typeof registerMap !== 'function' || typeof MAP_VOID === 'undefined') return;
  const ID = 'gridlocked';

  // ── the sheet, measured on an enlarged crop of its top-down layout: [px, py, radius, height in metres] for the top-left quarter ──
  const CX = 1337, CY = 1230, S = 0.0227, SWELL = 1.06;                       // the middle of the layout; metres per pixel; pillars swell a little so neighbours meet
  const PILLARS = [
    // the centre platform, and the cap on it (the high ground)
    [1337, 1230, 175, 1.2], [1337, 1230, 150, 2.4], [1337, 880, 118, 1.2], [1150, 950, 108, 1.2], [975, 1085, 128, 1.2], [965, 1230, 122, 1.2], [1170, 1105, 125, 1.2],
    // the arm out from it, its fork, and the pillar head on each prong
    [1337, 720, 92, 1.2], [1337, 575, 95, 1.2], [1140, 545, 112, 0.6], [970, 415, 118, 0], [915, 175, 150, 1.8], [815, 495, 88, 0], [670, 300, 72, 0.6],
    // the corner cluster: one tall pillar to hide behind
    [515, 300, 108, 3.6], [410, 430, 92, 1.2], [525, 430, 82, 0.6], [640, 440, 92, 2.4], [515, 580, 112, 1.2], [325, 590, 96, 0.6], [650, 560, 64, 0],
    // the stepping platform between the corner and the end, and half of the end platform (the start)
    [680, 750, 122, 0], [550, 860, 72, 0], [180, 960, 165, 0], [450, 1060, 150, 0],
  ];
  // bridges: from one pillar to another, [ax, ay, ah, bx, by, bh]; where the heights differ the slab is a slope
  const BRIDGES = [
    [975, 1085, 1.2, 680, 750, 0], [515, 580, 1.2, 680, 750, 0], [325, 590, 0.6, 180, 960, 0],
    [680, 750, 0, 450, 1060, 0], [450, 1060, 0, 450, 1400, 0], [670, 300, 0.6, 915, 175, 1.8],
  ];
  const SUNK = [[820, 790, 95, -2.4], [1130, 700, 80, -2.8], [370, 760, 72, -2.7], [790, 990, 78, -2.8], [760, 230, 62, -2.0], [1180, 260, 90, -2.8],
    [190, 760, 76, -2.3], [215, 1200, 80, -2.0], [1180, 90, 66, -1.3], [760, 1150, 70, -2.8]];          // dim pillars down in the gaps: you can stand on them, and one jump gets you back up

  const wx = py => (py - CY) * S, wz = px => (CX - px) * S;                     // (the sheet's left-to-right is the map's north-to-south, so the teams start at the long platforms)
  const SIGNS = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
  const mirrored = (list, make, keyOf) => { const seen = new Map(); for (const item of list) for (const [sx, sz] of SIGNS) { const m = make(item, sx, sz), k = keyOf(m); if (!seen.has(k)) seen.set(k, m); } return [...seen.values()]; };
  const hexes = list => mirrored(list, ([px, py, r, h], sx, sz) => ({ x: wx(py) * sx, z: wz(px) * sz, r: r * S * SWELL, h }), c => [c.x.toFixed(1), c.z.toFixed(1), c.r.toFixed(2), c.h].join());
  const cells = hexes(PILLARS), sunk = hexes(SUNK);
  const bridges = mirrored(BRIDGES, ([ax, ay, ah, bx, by, bh], sx, sz) => ({ ax: wx(ay) * sx, az: wz(ax) * sz, ah, bx: wx(by) * sx, bz: wz(bx) * sz, bh }),
    b => [(b.ax + b.bx).toFixed(1), (b.az + b.bz).toFixed(1), Math.abs(b.ax - b.bx).toFixed(1), Math.abs(b.az - b.bz).toFixed(1)].join());
  // a bridge runs from well inside one pillar to well inside the other
  for (const b of bridges) {
    const dx = b.bx - b.ax, dz = b.bz - b.az, d = Math.hypot(dx, dz); b.ux = dx / d; b.uz = dz / d;
    const radius = (x, z) => cells.reduce((n, c) => Math.hypot(c.x - x, c.z - z) < 0.2 ? Math.max(n, c.r) : n, 2);
    const from = radius(b.ax, b.az) * 0.7, to = d - radius(b.bx, b.bz) * 0.7;
    b.x0 = b.ax + b.ux * from; b.z0 = b.az + b.uz * from; b.len = Math.max(0.6, to - from); b.w = 2.8;
    b.at = t => b.ah + (b.bh - b.ah) * Math.max(0, Math.min(1, t / b.len));
  }

  // ── looks: flat colours baked into the corners, fading into the dark below ──
  const col = hex => new THREE.Color(hex), TOP = col(0xafacca), LIT = col(0x605e86), SHADE = col(0x2f2f4c), DEEP = col(0x090b17);
  const fade = (c, y) => c.clone().lerp(DEEP, y >= 0 ? 0 : y >= -3 ? -y / 3 * 0.45 : Math.min(1, 0.45 + (-3 - y) / 9 * 0.55));
  const pos = [], rgb = [], lines = [];
  const tri = (a, b, c, ca, cb, cc) => { pos.push(...a, ...b, ...c); rgb.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b); };
  const quad = (a, b, c, d, ca, cb, cc, cd) => { tri(a, b, c, ca, cb, cc); tri(a, c, d, ca, cc, cd); };
  const sideColour = (nx, nz) => SHADE.clone().lerp(LIT, Math.max(0, Math.min(1, 0.5 + 0.62 * (nx * 0.8 + nz * 0.6))));
  let order = 0;
  const pillar = (c, outline) => {
    const lift = (order++ % 7) * 0.0025, top = c.h + lift, ring = [], tone = fade(TOP.clone().multiplyScalar(0.965 + (order * 37 % 9) * 0.008), c.h).lerp(DEEP, outline ? 0 : 0.4);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ring.push([c.x + Math.sin(a) * c.r, c.z + Math.cos(a) * c.r]); }
    for (let i = 0; i < 6; i++) {
      const [x1, z1] = ring[i], [x2, z2] = ring[(i + 1) % 6], mid = (i + 0.5) * Math.PI / 3, side = sideColour(Math.sin(mid), Math.cos(mid));
      tri([c.x, top, c.z], [x1, top, z1], [x2, top, z2], tone, tone, tone);
      const rows = [top, ...[0, -3, -6, -9, -14].filter(y => y < top - 0.05)];
      for (let k = 0; k + 1 < rows.length; k++) { const hi = fade(side, rows[k]).lerp(DEEP, outline ? 0 : 0.4), lo = fade(side, rows[k + 1]).lerp(DEEP, outline ? 0 : 0.4); quad([x1, rows[k], z1], [x1, rows[k + 1], z1], [x2, rows[k + 1], z2], [x2, rows[k], z2], hi, lo, lo, hi); }
      lines.push(x1, top + 0.006, z1, x2, top + 0.006, z2);          // (every top you can stand on has its edge drawn)
    }
  };
  const slab = b => {
    const sx = -b.uz * b.w / 2, sz = b.ux * b.w / 2, ex = b.x0 + b.ux * b.len, ez = b.z0 + b.uz * b.len, y0 = b.ah + 0.022, y1 = b.bh + 0.022, T = 0.45;
    const A = [b.x0 + sx, y0, b.z0 + sz], B = [b.x0 - sx, y0, b.z0 - sz], C = [ex - sx, y1, ez - sz], D = [ex + sx, y1, ez + sz];
    const low = p => [p[0], p[1] - T, p[2]], face = TOP.clone().multiplyScalar(b.ah === b.bh ? 0.98 : 0.93);
    quad(A, D, C, B, face, face, face, face);
    const left = sideColour(sx / (b.w / 2), sz / (b.w / 2)), right = sideColour(-sx / (b.w / 2), -sz / (b.w / 2));
    quad(A, low(A), low(D), D, left, left, left, left); quad(C, low(C), low(B), B, right, right, right, right);
    quad(low(A), low(B), low(C), low(D), SHADE, SHADE, SHADE, SHADE);
    for (const [p, q] of [[A, D], [B, C], [A, B], [D, C]]) lines.push(p[0], p[1] + 0.006, p[2], q[0], q[1] + 0.006, q[2]);
  };

  // ── the map ──
  registerMap(ID);
  const group = MAP_GROUPS[ID], cols = MAP_COLLIDERS[ID];
  const hx = Math.max(...cells.map(c => Math.abs(c.x) + c.r)), hz = Math.max(...cells.map(c => Math.abs(c.z) + c.r));
  setMapBounds(ID, hx * 2, hz * 2);
  for (const c of cells) pillar(c, true);
  for (const c of sunk) pillar(c, false);
  for (const b of bridges) slab(b);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  const body = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, toneMapped: false })); body.name = 'gridlocked-pillars'; group.add(body);
  const seams = new THREE.BufferGeometry(); seams.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  group.add(new THREE.LineSegments(seams, new THREE.LineBasicMaterial({ color: 0x7c79a0, transparent: true, opacity: 0.55, toneMapped: false })));

  // ── what you stand on ──
  const BOXES = [[0.866, 0.5], [0.6495, 0.625], [0.433, 0.75], [0.2165, 0.875]];     // half widths (x, z), in radii, of the boxes inside a hexagon that points north and south
  const box = (x0, y0, z0, x1, y1, z1) => cols.push(new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)));
  for (const c of cells) if (c.h > 0) for (const [w, d] of BOXES) box(c.x - w * c.r, -14, c.z - d * c.r, c.x + w * c.r, c.h, c.z + d * c.r);
  // the lower pillars are ledges below floor level, and the floor pillars are solid underneath, so from down there you cannot walk into one
  for (const c of sunk) for (const [w, d] of BOXES) { box(c.x - w * c.r, -14, c.z - d * c.r, c.x + w * c.r, c.h, c.z + d * c.r); cols[cols.length - 1].sunk = true; /* box.sunk = true */ }
  for (const c of cells) if (c.h === 0) for (const [w, d] of BOXES) { box(c.x - w * c.r, -14, c.z - d * c.r, c.x + w * c.r, -0.02, c.z + d * c.r); cols[cols.length - 1].sunk = true; }
  const CELL = 0.5;
  for (const b of bridges) {
    if (b.ah === 0 && b.bh === 0) continue;                                        // (a floor-level bridge is floor)
    const nt = Math.ceil(b.len / CELL), ns = Math.ceil((b.w - 0.5) / CELL);
    for (let i = 0; i < nt; i++) for (let j = 0; j < ns; j++) {
      const t = (i + 0.5) * b.len / nt, s = -(b.w - 0.5) / 2 + (j + 0.5) * (b.w - 0.5) / ns, x = b.x0 + b.ux * t - b.uz * s, z = b.z0 + b.uz * t + b.ux * s, h = b.at(t);
      if (h > 0.06) box(x - 0.27, h - 0.45, z - 0.27, x + 0.27, h, z + 0.27);
    }
  }
  const floors = cells.filter(c => c.h === 0);
  MAP_VOID[ID] = { halfX: hx, halfZ: hz, killY: -7, far: 14, inside: (x, z) => {                     // floor: the level-0 pillars and bridges, and the foot of a slope
    for (const c of floors) { const dx = Math.abs(x - c.x), dz = Math.abs(z - c.z); if (dx <= 0.866 * c.r && dx / Math.sqrt(3) + dz <= c.r) return true; }
    for (const b of bridges) {
      const t = (x - b.x0) * b.ux + (z - b.z0) * b.uz; if (t < 0 || t > b.len || Math.abs((x - b.x0) * -b.uz + (z - b.z0) * b.ux) > b.w / 2) continue;
      if (b.at(t) < 0.3) return true;
    }
    return false;
  } };
  // the ends: the middle of each long platform (north is the allies'). The cap in the middle of the map keeps the two out of each other's sight.
  const end = wz(450);
  MAP_SPAWNS[ID] = { ally: { x0: -2.2, x1: 2.2, z0: end - 0.8, z1: end + 0.5 }, enemy: { x0: -2.2, x1: 2.2, z0: -end - 0.5, z1: -end + 0.8 } };
  const pois = (MAP_POIS[ID] = []), poi = (name, px, py, h) => pois.push([name, wx(py), wz(px), h]);
  poi('High ground', CX, CY, 2.4); poi('East head', 915, 2 * CY - 175, 1.8); poi('West head', 915, 175, 1.8); poi('North platform', 450, CY, 0); poi('South platform', 2 * CX - 450, CY, 0);
  poi('North-west cluster', 515, 580, 1.2); poi('North-east cluster', 515, 2 * CY - 580, 1.2); poi('South-west cluster', 2 * CX - 515, 580, 1.2); poi('South-east cluster', 2 * CX - 515, 2 * CY - 580, 1.2);
  group._gridConcept = true; group._skyColor = 0x090b17;
  group._duelLook = { floor: '#090b17', fine: '#15172a', bold: '#262842', low: '#aeabc8', tall: '#706e96', accent: '#8d8aad', wall: '#41415f' };
  group.userData.gridPack = { name: 'Gridlocked', pool: '1v1 2v2 3v3 5v5', levels: 4 };
  MAP_DESCS[ID] = 'Gridlocked: smooth hexagon pillars over a black void. A round centre platform with a raised cap, sloped bridges out to the corner clusters, and a long platform at each end. A fall is instant death.';
  NEW_MAP_IDS.push(ID); MAP_IDS.push(ID); GRID_MAP_IDS.push(ID);
  if (typeof MUSIC_FOR_MAP !== 'undefined') MUSIC_FOR_MAP[ID] = 'drift';
  _ap(ID, { fog: [90, 420], zen: 0x05060f, gusty: 0.02, snd: {} });
  const label = mapCardLabel; mapCardLabel = id => id === ID ? 'GRIDLOCKED' : label(id);
  window.PVP_GRIDLOCKED = { cells, bridges, hx, hz };
})();
