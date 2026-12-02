// ⬡ GRIDLOCKED (HEX PILLARS), from Andy's map sheet: a field of hexagon pillars standing in a void, in five heights (H0 is the void, H1 to H4 are
// 1.2 to 4.8 m), with a high central objective, six arms of stepped pillars running out to six clusters, and loose pillars between them.
// A fall is instant death. Blank grid, no decoration. The whole field is point-symmetric (turn it half a circle and it is the same), the two teams
// start on flat clusters at the north and south ends, and every pillar can be reached from there by walking up in steps of 0.6 m or jumping up
// 1.2 m. Pillars are drawn as hexagons and collide as four boxes, stepped, that fit inside them (the floor is only where those boxes are, so there is no ledge to stand on beside a pillar).
(() => {
  'use strict';
  if (typeof registerMap !== 'function' || typeof CONCEPT_WHITE === 'undefined' || typeof MAP_VOID === 'undefined') return;
  const ID = 'gridlocked', R = 2.6, STEP = 0.6, SQ3 = Math.sqrt(3);
  const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];          // flat-top hexagons: (0, 1) runs north, the others every 60 degrees
  const key = (q, r) => q + ',' + r, centre = (q, r) => [1.5 * R * q, SQ3 * R * (r + q / 2)], dist = (q, r) => (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2;
  const snap = h => Math.max(0, Math.round(h / STEP) * STEP);
  let seed = 90177; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ── the field: heights by cell, laid for one half and turned for the other ──
  const H = new Map(), put = (q, r, h) => { H.set(key(q, r), snap(h)); H.set(key(-q, -r), snap(h)); };
  const has = (q, r) => H.has(key(q, r)), get = (q, r) => H.get(key(q, r));
  put(0, 0, 4.8);                                                              // the high ground
  [4.2, 3.6, 4.2].forEach((h, i) => put(DIRS[i][0], DIRS[i][1], h));           // ring one: two steps up and one jump
  DIRS.slice(0, 3).forEach(([q, r], i) => {                                    // ring two: the twelve round the base
    put(2 * q, 2 * r, 3.0);
    const [a, b] = DIRS[(i + 1) % 6]; put(q + a, r + b, 3.6);
  });
  const SPAWN = [[0, 6], [0, -6]];                                            // north and south: flat ground, the same height as the floor
  DIRS.slice(0, 3).forEach(([q, r], arm) => {
    const spawnArm = arm === 1, cq = 6 * q, cr = 6 * r;                       // the cluster at the end of the arm; the arm up the north-south line starts the allies
    put(cq, cr, spawnArm ? 0 : 0.6);
    DIRS.forEach(([a, b], i) => put(cq + a, cr + b, spawnArm ? 0 : [1.2, 1.8, 1.2, 0.6, 1.2, 1.8][i]));
    (spawnArm ? [1.8, 1.2, 0.6] : [2.4, 1.8, 1.2]).forEach((h, k) => put(q * (k + 3), r * (k + 3), h));   // out along the arm, a step at a time
  });
  // flanking pillars on the arms, and loose ones in the gaps between them; each grows out of what is already there
  for (let pass = 0; pass < 3; pass++) {
    for (let q = -7; q <= 7; q++) for (let r = -7; r <= 7; r++) {
      if (q < 0 || (q === 0 && r <= 0) || dist(q, r) > 7 || dist(q, r) < 3 || has(q, r)) continue;     // (half of the map: the other half is its turn)
      const near = DIRS.map(([a, b]) => [q + a, r + b]).filter(([x, y]) => has(x, y));
      const near2 = DIRS.some(([a, b]) => DIRS.some(([c, d]) => has(q + a + c, r + b + d)));
      if (!near.length && !(pass === 2 && near2)) continue;
      if (rnd() > (pass === 0 ? 0.36 : pass === 1 ? 0.2 : 0.1)) continue;
      const base = near.length ? near.reduce((n, [x, y]) => n + get(x, y), 0) / near.length : 1.8, drift = (rnd() - 0.5) * 2.4;
      const cluster = SPAWN.some(([x, y]) => dist(q - x, r - y) <= 2) || SPAWN.some(([x, y]) => dist(q + x, r + y) <= 2);
      if (cluster) continue;                                                   // (the spawn clusters stay clear)
      put(q, r, Math.min(3.6, Math.max(0.6, base + drift)));
    }
  }
  // what cannot be reached on foot (up at most 1.2 m, down at most 3.6 m) from the spawns is dropped, together with its twin
  const reach = new Set(), queue = [key(...SPAWN[0])];
  while (queue.length) {
    const k = queue.pop(); if (reach.has(k)) continue; reach.add(k);
    const [q, r] = k.split(',').map(Number);
    for (const [a, b] of DIRS) { const n = key(q + a, r + b); if (has(q + a, r + b) && !reach.has(n) && get(q + a, r + b) - H.get(k) <= 1.2 + 1e-6 && H.get(k) - get(q + a, r + b) <= 3.6) queue.push(n); }
  }
  for (const k of [...H.keys()]) if (!reach.has(k)) H.delete(k);
  for (const k of [...H.keys()]) { const [q, r] = k.split(',').map(Number); if (!H.has(key(-q, -r))) H.delete(k); }
  const cells = [...H.entries()].map(([k, h]) => { const [q, r] = k.split(',').map(Number), [x, z] = centre(q, r); return { q, r, x, z, h }; });

  // ── the map ──
  registerMap(ID);
  const group = MAP_GROUPS[ID], hx = Math.max(...cells.map(c => Math.abs(c.x))) + R, hz = Math.max(...cells.map(c => Math.abs(c.z))) + R;
  setMapBounds(ID, hx * 2, hz * 2);
  const mat = new THREE.MeshLambertMaterial({ map: CONCEPT_WHITE.map, color: 0xd6d4ee });     // the blank grid, a little violet
  const ink = R * 0.985, cols = MAP_COLLIDERS[ID], BOXES = [[R * 0.5, R * 0.866], [R * 0.625, R * 0.6495], [R * 0.75, R * 0.433], [R * 0.875, R * 0.2165]];   // half widths (x, z) of the three boxes in a pillar
  for (const c of cells) {
    const top = c.h, geo = new THREE.CylinderGeometry(ink, ink, top + 6, 6); geo.rotateY(Math.PI / 2); geo.translate(c.x, (top - 6) / 2, c.z);
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;           // the grid laid in world metres
    for (let i = 0; i < p.count; i++) { if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); else uv.setXY(i, (p.getX(i) * n.getZ(i) - p.getZ(i) * n.getX(i)) / 4, p.getY(i) / 4); }
    const mesh = new THREE.Mesh(geo, mat); mesh.userData.mapStatic = true; mesh.receiveShadow = mesh.castShadow = true; group.add(mesh);
    if (top <= 0) continue;                                                    // (the flat ground needs no box: the floor is there)
    for (const [w, d] of BOXES) cols.push(new THREE.Box3(new THREE.Vector3(c.x - w * 0.985, -6, c.z - d * 0.985), new THREE.Vector3(c.x + w * 0.985, top, c.z + d * 0.985)));
  }
  const at = new Map(cells.map(c => [key(c.q, c.r), c]));
  MAP_VOID[ID] = { halfX: hx, halfZ: hz, killY: -7, far: 14, inside: (x, z) => {           // the footprint of any pillar
    const fq = 2 / 3 * x / R, fr = (-1 / 3 * x + SQ3 / 3 * z) / R; let q = Math.round(fq), r = Math.round(fr), s = Math.round(-fq - fr);
    const dq = Math.abs(q - fq), dr = Math.abs(r - fr), ds = Math.abs(s + fq + fr); if (dq > dr && dq > ds) q = -r - s; else if (dr > ds) r = -q - s;
    const c = at.get(key(q, r)); if (!c) return false;
    const dx = Math.abs(x - c.x), dz = Math.abs(z - c.z);
    if (c.h <= 0) return dz <= SQ3 / 2 * R && SQ3 * dx + dz <= SQ3 * R;           // the flat ground: all of the hexagon
    return BOXES.some(([w, d]) => dx <= w * 0.985 && dz <= d * 0.985);              // a pillar: where its boxes are
  } };
  // the two ends: a pad in the middle of each flat cluster (north is the allies'), and the tall middle between them keeps them out of each other's sight
  const [, northZ] = centre(...SPAWN[0]);
  MAP_SPAWNS[ID] = { ally: { x0: -3.4, x1: 3.4, z0: northZ - 0.7, z1: northZ + 0.7 }, enemy: { x0: -3.4, x1: 3.4, z0: -northZ - 0.7, z1: -northZ + 0.7 } };
  const pois = (MAP_POIS[ID] = []), top = (q, r) => get(q, r) || 0;
  pois.push(['High ground', 0, 0, top(0, 0)]);
  for (const [q, r] of [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]]) { const [x, z] = centre(6 * q, 6 * r); pois.push([(q === 0 ? (r > 0 ? 'North' : 'South') : (q > 0 ? 'East' : 'West')) + ' cluster', x, z, top(6 * q, 6 * r)]); }
  for (const [q, r] of [[2, 0], [0, 2], [-2, 2], [-2, 0], [0, -2], [2, -2]]) { const [x, z] = centre(q, r); pois.push(['Base ring', x, z, top(q, r)]); }
  group._gridConcept = true; group._skyColor = 0x0e1430;
  group._duelLook = { floor: '#ffffff', fine: '#dedede', bold: '#9e9e9e', low: '#d6d6d6', tall: '#b4b4b4', accent: '#c2c2c2', wall: '#aaaaaa' };
  group.userData.gridPack = { name: 'Gridlocked', pool: '1v1 2v2 3v3 5v5', levels: 4 };
  MAP_DESCS[ID] = 'Gridlocked: a hexagon pillar field over a void. Stepped arms run out from a high central objective to six clusters; between them, loose pillars to jump across. A fall is instant death.';
  NEW_MAP_IDS.push(ID); MAP_IDS.push(ID); GRID_MAP_IDS.push(ID);
  _ap(ID, { fog: [260, 1400], zen: 0x0b1030, gusty: 0.02, snd: {} });
  const label = mapCardLabel; mapCardLabel = id => id === ID ? 'GRIDLOCKED' : label(id);
  window.PVP_GRIDLOCKED = { cells: cells.length, height: Math.max(...cells.map(c => c.h)) };
})();
