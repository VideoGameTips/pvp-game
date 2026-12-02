// 🧱 CORE MAPS, from Andy's map sheets, all "minimal / block (no decorative detail)": 🏭 FOUNDRY and ⚓ SKYDOCK (over a drop), 🅰 ALPHA and BIG ALPHA (the training grounds,
// walled), 🗼 ASCEND (a vertical tower over a drop) and 🏰 SIEGE (a fortress with blue and red ends). Blank white grids. All are point-symmetric (turn the map half a circle and it is the same): each layout draws one half and
// the kit adds the other. x runs across, z from spawn to spawn; the main deck is the ground (y 0), overpasses and catwalks are 4.5 m up.
(() => {
  'use strict';
  if (typeof registerMap !== 'function' || typeof CONCEPT_WHITE === 'undefined' || typeof MAP_VOID === 'undefined' || typeof addRamp !== 'function') return;
  const DIRS = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] };
  const inPoly = (p, x, z) => { let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) inside = !inside; } return inside; };

  // ── floor shapes: an outline and its holes (game x z) ──
  const poly = (out, holes = []) => ({ out, holes });
  const rect = (x0, x1, z0, z1) => poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  const strip = (ax, az, bx, bz, w) => { const l = Math.hypot(bx - ax, bz - az), ox = -(bz - az) / l * w / 2, oz = (bx - ax) / l * w / 2; return poly([[ax + ox, az + oz], [bx + ox, bz + oz], [bx - ox, bz - oz], [ax - ox, az - oz]]); };
  const circle = (r, n = 40) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [+(Math.cos(a) * r).toFixed(3), +(Math.sin(a) * r).toFixed(3)]; });
  const turnShape = s => poly(s.out.map(([x, z]) => [-x, -z]), s.holes.map(h => h.map(([x, z]) => [-x, -z])));

  function map(id, spec) {
    registerMap(id);
    const group = MAP_GROUPS[id];
    // the floor: `half` shapes are laid and turned, `mid` shapes are already symmetric
    const floors = spec.outline ? [poly(spec.outline)] : (spec.mid || []).slice();         // a walled ground (outline), or shapes over a drop
    for (const s of spec.half || []) floors.push(s, turnShape(s));
    const hx = Math.max(...floors.flatMap(s => s.out.map(p => Math.abs(p[0])))), hz = Math.max(...floors.flatMap(s => s.out.map(p => Math.abs(p[1]))));
    setMapBounds(id, hx * 2, hz * 2);
    floors.forEach((s, i) => {
      const shape = new THREE.Shape(s.out.map(([x, z]) => new THREE.Vector2(x, -z)));
      for (const h of s.holes) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.2, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2); geo.translate(0, -1.2 - i * 0.0006, 0);                       // (a hair apart, so pieces that overlap do not shimmer)
      const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;     // the grid laid in world metres
      for (let k = 0; k < p.count; k++) { if (Math.abs(n.getY(k)) > 0.5) uv.setXY(k, p.getX(k) / 4, p.getZ(k) / 4); else uv.setXY(k, (p.getX(k) + p.getZ(k)) / 4, p.getY(k) / 4); }
      const m = new THREE.Mesh(geo, CONCEPT_WHITE); m.userData.mapStatic = true; m.userData.floor = true; m.receiveShadow = true; group.add(m);
    });
    const standing = (x, z) => floors.some(s => inPoly(s.out, x, z) && !s.holes.some(h => inPoly(h, x, z)));
    MAP_VOID[id] = { halfX: hx, halfZ: hz, killY: -9, far: 14, inside: standing };

    const pois = (MAP_POIS[id] = []);
    const raw = (x, z, w, d, top, base = 0, angle = 0) => addMapBox(id, x, (top + base) / 2, z, w, top - base, d, 0xffffff, angle);
    const look = (x, z, w, d, top, base = 0, angle = 0, tilt = 0) => {                           // scenery only: no collider
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, top - base, d), CONCEPT_WHITE);
      m.position.set(x, (top + base) / 2, z); m.rotation.set(0, angle, tilt); m.userData.mapStatic = true; group.add(m); return m;
    };
    const pair = (x, z, fn) => { fn(x, z, 1); if (Math.abs(x) > 1e-6 || Math.abs(z) > 1e-6) fn(-x, -z, -1); };
    const slope = (px, pz, ux, uz, rise, run, width) => {
      const next = group.children.length;
      addRamp(id, px, pz, ux, uz, { run, rise, width, landing: 0, color: 0xffffff });
      const mesh = group.children[next], { position, normal, uv } = mesh.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const a = position.getX(i), y = position.getY(i), c = position.getZ(i);
        if (Math.abs(normal.getZ(i)) > 0.5) uv.setXY(i, a / 4, y / 4);
        else if (Math.abs(normal.getX(i)) > 0.95) uv.setXY(i, c / 4, y / 4);
        else uv.setXY(i, a * Math.hypot(1, normal.getY(i) > 0 ? rise / run : 0) / 4, c / 4);
      }
      mesh.material.dispose(); mesh.material = CONCEPT_WHITE;
    };
    const flight = (px, pz, dx, dz, y0, y1, run, width) => { const n = Math.round((y1 - y0) / 0.25);
      for (let i = 0; i < n; i++) { const at = (i + 0.5) * run / n; raw(px + dx * at, pz + dz * at, dx ? run / n : width, dz ? run / n : width, y0 + (i + 1) * 0.25, y0); } };
    const K = {
      b: (x, z, w, d, top, base = 0, angle = 0) => pair(x, z, (px, pz) => raw(px, pz, w, d, top, base, angle)),
      one: raw,
      deck: (x, z, w, d, y) => K.b(x, z, w, d, y, y - 0.5),
      look: (x, z, w, d, top, base = 0, angle = 0, tilt = 0) => pair(x, z, (px, pz, s) => look(px, pz, w, d, top, base, angle, tilt * s)),
      lookOne: look,
      // a ramp whose foot is at x z, climbing toward N / S / E / W -- and its twin
      ramp: (x, z, dir, rise, run, width) => pair(x, z, (px, pz, s) => slope(px, pz, DIRS[dir][0] * s, DIRS[dir][1] * s, rise, run, width)),
      // one ramp on its own (a map that is not the same from both ends)
      slope: (x, z, dir, rise, run, width) => slope(x, z, DIRS[dir][0], DIRS[dir][1], rise, run, width),
      // a block building you walk through: doors on the sides named, a flat roof at h
      room: (x, z, w, d, { h = 4.5, doors = 'NSEW' } = {}) => pair(x, z, (px, pz, s) => {
        const t = 0.8, top = h - 0.5, door = 3.0;
        for (const [side, [ox, oz]] of Object.entries(DIRS)) {
          const cx = px + ox * s * w / 2, cz = pz + oz * s * d / 2, along = ox ? 'z' : 'x', len = ox ? d - t : w + t;
          const piece = (off, long, y1, y0 = 0) => raw(cx + (along === 'x' ? off : 0), cz + (along === 'z' ? off : 0), along === 'x' ? long : t, along === 'z' ? long : t, y1, y0);
          if (!doors.includes(side) || len < door + 1) { piece(0, len, top); continue; }
          const wing = (len - door) / 2;
          for (const k of [-1, 1]) piece(k * (door + wing) / 2, wing, top);
          if (top > 3.1) piece(0, door, top, 3);
        }
        raw(px, pz, w + t, d + t, h, h - 0.5);
      }),
      // a flat ring of floor at height y round the middle, in n straight pieces
      loft: (r, width, y, n) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; raw(Math.cos(a) * r, Math.sin(a) * r, 2 * Math.PI * (r + width / 2) / n * 1.02, width, y, y - 0.4, -a - Math.PI / 2); } },
      // a low lip along both edges of a straight bridge (to see the edge by: not cover, nothing to bump into)
      lips: (ax, az, bx, bz, w) => { const l = Math.hypot(bx - ax, bz - az), ang = -Math.atan2(bz - az, bx - ax), ox = -(bz - az) / l * (w / 2 - 0.14), oz = (bx - ax) / l * (w / 2 - 0.14);
        for (const s of [-1, 1]) K.look((ax + bx) / 2 + ox * s, (az + bz) / 2 + oz * s, l, 0.24, 0.2, 0, ang); },
      // the legs a platform stands on, down into the dark
      leg: (x, z, w, d = w) => K.look(x, z, w, d, -1.2, -34),
      // stairs that start up on something: from height y0 to y1 over `run` metres, climbing toward dir -- and their twin
      steps: (x, z, dir, y0, y1, run, width) => pair(x, z, (px, pz, s) => flight(px, pz, DIRS[dir][0] * s, DIRS[dir][1] * s, y0, y1, run, width)),
      flight: (x, z, dir, y0, y1, run, width) => flight(x, z, DIRS[dir][0], DIRS[dir][1], y0, y1, run, width),
      // battlements along a straight run at height y (looks only: they sit on a wall)
      merlons: (x0, z0, x1, z1, y, deep = 1.2) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 2.6)), ang = -Math.atan2(z1 - z0, x1 - x0);
        for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; look(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 1.3, deep, y + 1, y, ang); } },
      // paint: a flat patch or a flag in a colour of its own (not turned to the other side, and left out of the white grid)
      paint: (x, y, z, w, h, d, color) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); m.userData.themeDecor = true; group.add(m); return m; },
      flag: (x, z, y, color) => { K.paint(x, y + 2.2, z, 0.18, 4.4, 0.18, 0xd8dde6); K.paint(x + 1.1, y + 3.7, z, 2.1, 1.3, 0.08, color); },
      poi: (label, x, z, y = 0) => pair(x, z, (px, pz, s) => pois.push([label + (s < 0 ? ' (far side)' : ''), px, pz, y])),
      mark: (label, x, z, y = 0) => pois.push([label, x, z, y]),
    };
    spec.draw(K);
    if (spec.outline) spec.outline.forEach(([x, z], i) => {                                      // the wall round a walled ground
      const [u, v] = spec.outline[(i + 1) % spec.outline.length], len = Math.hypot(u - x, v - z);
      raw((x + u) / 2, (z + v) / 2, len + 0.75, 1.2, spec.wall || 9, 0, Math.atan2(z - v, u - x));
      if (spec.battlements) K.merlons(x, z, u, v, spec.wall || 9);
    });
    // the pads at each end, and a screen in front of each so nobody is shot from the other one
    const sw = spec.spawn, padZ = hz - 2.6;
    MAP_SPAWNS[id] = { ally: { x0: -sw, x1: sw, z0: padZ - 0.7, z1: padZ + 0.7 }, enemy: { x0: -sw, x1: sw, z0: -padZ - 0.7, z1: -padZ + 0.7 } };
    if (spec.screenW) K.b(0, spec.screenZ, spec.screenW, 1.2, 5.8);                              // (a layout with something solid in front of its pads needs no extra screen)

    if (spec.skin) spec.skin(group); else _gridDress(id, CONCEPT_WHITE);                        // (a map with a look of its own dresses itself: public/story-maps.js)
    for (const m of group.children) if (m.isMesh && m.visible) m.castShadow = m.receiveShadow = true;
    group._gridConcept = true;
    group._skyColor = spec.sky;
    group._duelLook = { floor: '#ffffff', fine: '#dedede', bold: '#9e9e9e', low: '#d6d6d6', tall: '#b4b4b4', accent: '#c2c2c2', wall: '#aaaaaa' };
    group.userData.gridPack = { name: spec.name, pool: spec.big ? '5v5 10v10' : '1v1 2v2 3v3 5v5', levels: 3 };
    MAP_DESCS[id] = spec.desc;
    NEW_MAP_IDS.push(id); MAP_IDS.push(id); GRID_MAP_IDS.push(id);                              // the regular rotation: 1v1 to 5v5 (server.js lists the same ids)
    if (spec.big) { BIG_NEW_MAP_IDS.push(id); FIVE_NEW_MAP_IDS.push(id); }                       // a large map is 10v10's and 5v5's only
    if (spec.light) group.userData.relight = spec.light;
    _ap(id, Object.assign({ fog: spec.fog || [260, 1400], zen: spec.zen, gusty: 0.02, snd: spec.snd || {} }, spec.fx ? { fx: spec.fx } : {}));
    if (typeof MUSIC_FOR_MAP !== 'undefined') MUSIC_FOR_MAP[id] = spec.music;
    const label = mapCardLabel; mapCardLabel = m => m === id ? spec.name.toUpperCase() : label(m);
  }

  // ═══════════════ FOUNDRY: a reactor in the middle, a ring round it over the drop, four approaches, and catwalks round the outside ═══════════════
  map('foundry_core', {
    name: 'Foundry', spawn: 6, screenZ: 39.5, screenW: 13, sky: 0x0d1128, zen: 0x090c22, music: 'forge',
    desc: 'Foundry: an industrial core over the drop. A reactor ringed on two levels, four main approaches, overpasses with underpasses beneath, catwalks round the outside. A fall is instant death.',
    mid: [poly(circle(8)), poly(circle(17), [circle(12)])],                                       // the reactor's floor, and the main ring
    half: [
      rect(-1.8, 1.8, 7, 13), rect(7, 13, -1.8, 1.8),                                             // the short spokes in to the reactor
      rect(-3.2, 3.2, 16, 35), rect(16, 27, -3.2, 3.2),                                           // the four approaches
      rect(-14.5, 14.5, 34, 48), rect(14, 18.5, 36, 43), rect(-18.5, -14, 36, 43),                // the end platform
      rect(26, 40, -13, 13), rect(39.5, 44, -5, 5),                                               // the side platform
      strip(32, 11.5, 16.5, 39, 4.2), strip(-32, 11.5, -16.5, 39, 4.2),                           // the outer catwalks
    ],
    draw: K => {
      // the reactor: a thick column you cannot climb, its drum and cap above
      K.one(0, 0, 7.2, 7.2, 13.6); K.one(0, 0, 10, 4, 13.6); K.one(0, 0, 4, 10, 13.6);
      K.lookOne(0, 0, 8.4, 8.4, 22, 13.6); K.lookOne(0, 0, 6, 6, 24, 22);
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; K.lookOne(Math.cos(a) * 6.2, Math.sin(a) * 6.2, 2.7, 1.2, 10.4, 9.2, -a - Math.PI / 2); }   // the collar
      // the upper ring (4.5 m) on four stilts over the drop, and the overpass out to each side platform's roof
      K.loft(9.6, 3.2, 4.5, 24);
      for (const [x, z] of [[6.8, 6.8], [-6.8, 6.8]]) K.b(x, z, 0.9, 0.9, 4.1, -34);
      K.deck(20.6, 0, 19.4, 3.4, 4.5);
      K.room(33.5, -6.8, 9, 9.4, { h: 4.5, doors: 'NSW' });                                       // the side platform's block house: its roof is the overpass's far end
      K.ramp(33.8, 12.6, 'S', 4.5, 9, 4); K.deck(33.8, 1.4, 4, 4.8, 4.5);                          // up from the platform
      // the end platform: a block house at each corner
      for (const x of [11.4, -11.4]) { K.room(x, 44, 5.4, 6, { h: 4, doors: x > 0 ? 'SW' : 'SE' }); K.look(x, 44, 6.6, 7.2, 5.6, 4); }
      // cover
      for (const x of [2.3, -2.3]) K.b(x, 23, 1.5, 1.7, 1.4);                                     // the two blocks flanking each approach
      K.b(21.5, 2.3, 1.7, 1.5, 1.4); K.b(4.6, 36.2, 2.6, 1.4, 1.4); K.b(-5.2, 36.4, 1.6, 1.6, 2.6);
      K.b(30, 8.6, 2.2, 2.2, 1.4); K.b(38.2, 9.4, 2, 2, 2.6); K.b(42, 0, 1.8, 2.4, 1.4); K.b(28.4, -10.6, 1.2, 2, 1.4);
      K.b(23.4, 26, 1.4, 1.4, 1.2); K.b(-25.1, 23, 1.4, 1.4, 1.2); K.b(9.8, 10.4, 1.6, 1.6, 1.2); K.b(-10.4, 9.8, 1.6, 1.6, 1.2);
      // edges, legs and the great frame round the hall
      K.lips(0, 16.8, 0, 34, 6.4); K.lips(16.8, 0, 26, 0, 6.4); K.lips(32, 11.5, 16.5, 39, 4.2); K.lips(-32, 11.5, -16.5, 39, 4.2);
      for (const [x, z] of [[8, 41], [-8, 41], [33, 7], [33, -7]]) K.leg(x, z, 5);
      for (const [x, z] of [[0, 14.5], [14.5, 0], [10.3, 10.3], [-10.3, 10.3]]) K.leg(x, z, 1.8);
      K.leg(0, 6, 3);
      for (const x of [47, -47]) K.look(x, 46, 2.4, 2.4, 17, -34);                                 // four great posts outside the catwalks, joined overhead
      K.look(0, 46, 94, 1.4, 16.4, 15); K.look(47, 0, 1.4, 92, 16.4, 15);
      K.poi('Reactor floor', 0, 6.4); K.poi('Main ring', 10.4, -10.4); K.poi('Upper ring', 0, 9.6, 4.5); K.poi('End platform', 0, 36.4);
      K.poi('Side platform', 29.4, 6); K.poi('Block house roof', 36, -7, 4.5); K.poi('Outer catwalk', 24.2, 25.2);
    },
  });

  // ═══════════════ SKYDOCK: an octagon hub round a square drop, four bridges to four docks, catwalks round the outside, cranes with cargo hung over the gaps ═══════════════
  map('sky_dockyard', {
    name: 'Skydock', spawn: 6, screenZ: 40, screenW: 15.4, sky: 0x101a36, zen: 0x0c1430, music: 'storm',
    desc: 'Skydock: an aerial dockyard. A central hub, four outer docks, elevated catwalks and side routes, and cranes holding cargo you can fight from. Open edges: a fall is instant death.',
    mid: [poly([[-6, 13], [6, 13], [13, 6], [13, -6], [6, -13], [-6, -13], [-13, -6], [-13, 6]], [[[-3, -3], [3, -3], [3, 3], [-3, 3]]])],   // the hub and the hole in it
    half: [
      rect(-3.2, 3.2, 12.5, 34), rect(12.5, 25, -3.2, 3.2),                                       // the four bridges
      rect(-11.5, 11.5, 33, 50),                                                                  // the end dock
      rect(19, 34, 30, 48), rect(-34, -19, 30, 48),                                               // the corner docks
      rect(11, 19.5, 38, 43), rect(-19.5, -11, 38, 43),                                           // the walkways along the ends
      rect(24, 34.5, -9, 9),                                                                      // the side dock
      rect(26.5, 31.5, 8.5, 30.5), rect(-31.5, -26.5, 8.5, 30.5),                                 // the walkways along the sides
    ],
    draw: K => {
      // the hub: low walls at the hole's ends, crates, and the great gantry arch either side
      K.b(0, 4.4, 4.6, 0.9, 1.4); K.b(8.6, 2.4, 2, 2, 1.4); K.b(-5.4, 6.4, 1.6, 1.6, 2.6); K.b(6.2, -6.8, 1.4, 2.2, 1.4);
      for (const x of [8.7, -8.7]) { K.b(x, 8.7, 1.5, 1.5, 9); K.look(x * 0.78, 8.7, 1.4, 1.4, 13.4, 8.6, 0, x > 0 ? 0.62 : -0.62); }
      K.look(0, 8.7, 11.2, 1.4, 14, 12.6);
      // the north-east dock: a two-storey block, and a catwalk off its roof down the side of the map to the side dock
      K.room(28.6, 41, 8.4, 9.6, { h: 4.5, doors: 'SWN' }); K.look(31.2, 43.6, 3.2, 4.4, 7.6, 4.5);
      K.deck(29, 22.8, 3, 28, 4.5); K.ramp(29, -0.2, 'N', 4.5, 9, 3);
      for (const z of [14, 25]) K.b(30.2, z, 0.6, 0.6, 4, 0);
      // the north-west dock: a container deck you ramp up to, and the tower behind it
      K.b(-23, 43, 5.4, 6, 3); K.ramp(-23, 34, 'N', 3, 6, 3.6);
      K.b(-30.6, 44.6, 5.6, 5.4, 10); K.look(-30.6, 44.6, 4.2, 4, 15, 10); K.look(-25.9, 44.6, 4, 5, 7.9, 7.5); K.look(-24, 44.6, 0.2, 5, 9, 7.9);
      // the cranes: a mast on the side dock, its arm out over the gap, and a container hung beside the bridge -- step up off the crate to ride it
      K.b(33, -7.4, 1.8, 1.8, 13); K.look(25, -6.4, 18, 0.9, 13.8, 12.6, 0.12);
      K.b(18.2, -5, 5, 3.4, 2.5, 0.8); K.look(18.2, -5, 0.18, 0.18, 12.6, 2.5); K.b(18.2, -2.2, 1.5, 1.5, 1.25);
      // cover on the bridges and docks
      for (const x of [2.3, -2.3]) K.b(x, 23.5, 1.5, 1.7, 1.4);
      K.b(1.9, 31.6, 2, 1.6, 2.6); K.b(22, 2.3, 1.7, 1.5, 1.4);
      K.b(4.6, 35.6, 2.4, 1.6, 1.4); K.b(-7.4, 35.8, 2, 2, 2.6); K.b(9.4, 45.4, 2, 3, 1.4);
      K.b(21.4, 32.6, 2.2, 2.2, 1.4); K.b(-31.4, 33.4, 2.6, 2.6, 2.6); K.b(-21.2, 47, 2, 1.6, 1.4);
      K.b(32.4, 6.6, 2.4, 2.4, 2.6); K.b(25.6, 7.4, 1.6, 1.6, 1.4); K.b(15, 41.8, 1.4, 1.4, 1.2); K.b(-15, 39.2, 1.4, 1.4, 1.2);
      // edges, legs and the far gantry
      K.lips(0, 13.2, 0, 33, 6.4); K.lips(13.2, 0, 24, 0, 6.4); K.lips(29, 9, 29, 30, 5); K.lips(-29, 9, -29, 30, 5);
      for (const [x, z] of [[0, 43], [26.5, 39], [-26.5, 39], [29.5, 0]]) K.leg(x, z, 5);
      for (const [x, z] of [[9, 9], [-9, 9], [29, 19], [-29, 19], [0, 23]]) K.leg(x, z, 2.2);
      for (const x of [13, -13]) K.look(x, 58, 2.2, 2.2, 16.4, -34);
      K.look(0, 58, 18.6, 2, 21.2, 19.4);
      for (const sx of [1, -1]) K.look(sx * 11.05, 58, 1.9, 2, 21.4, 14.8, 0, sx * 0.72);           // the corner braces: from the head of each leg in to the beam
      K.poi('Hub', 9.6, -3.6); K.poi('End bridge', 0, 27); K.poi('End dock', 0, 35.6); K.poi('Side dock', 26, -5.4);
      K.poi('Dock block', 28.6, 41); K.poi('Side catwalk', 29, 20, 4.5); K.poi('Container deck', -23, 43, 3); K.poi('Crane cargo', 19.4, -5, 2.5);
    },
  });
  // an outline w across and l long, with a bump ([along, out]) in the middle of the ends (ns) and the sides (ew)
  const bumped = (w, l, ns, ew) => { const hx = w / 2, hz = l / 2; return [[-hx, hz], [-ns[0] / 2, hz], [-ns[0] / 2, hz + ns[1]], [ns[0] / 2, hz + ns[1]], [ns[0] / 2, hz], [hx, hz],
    [hx, ew[0] / 2], [hx + ew[1], ew[0] / 2], [hx + ew[1], -ew[0] / 2], [hx, -ew[0] / 2], [hx, -hz], [ns[0] / 2, -hz], [ns[0] / 2, -hz - ns[1]], [-ns[0] / 2, -hz - ns[1]], [-ns[0] / 2, -hz], [-hx, -hz],
    [-hx, -ew[0] / 2], [-hx - ew[1], -ew[0] / 2], [-hx - ew[1], ew[0] / 2], [-hx, ew[0] / 2]]; };

  // ═══════════════ ALPHA: the standard training ground. A raised gatehouse at each end, a platform with an underpass on each side, a low high ground in the middle ═══════════════
  map('alpha', {
    name: 'Alpha', spawn: 6, outline: bumped(60, 76, [26, 3], [18, 3]), wall: 7.8, sky: 0x0d1128, zen: 0x0a0e24, music: 'storm',
    desc: 'Alpha: an open, balanced training ground. A raised gatehouse at each end, side platforms with underpasses, ramps everywhere and a high ground in the middle.',
    draw: K => {
      // the end gatehouse: a solid platform in front of the pads, a gate arch on it, ramps up from the front and from both ends
      K.b(0, 25, 24, 6, 3); for (const x of [4.5, -4.5]) K.b(x, 25, 3, 5, 6.6, 3); K.b(0, 25, 12, 5, 8.2, 6.2);
      for (const x of [9, -9]) K.ramp(x, 15.5, 'N', 3, 6.5, 4);
      K.ramp(18.5, 25, 'W', 3, 6.5, 4); K.ramp(-18.5, 25, 'E', 3, 6.5, 4);
      K.b(0, 19.2, 8, 3.4, 2.2);                                                                   // the block in front of the gate
      // the side platforms: walk under them or ramp up from either end
      K.deck(25, 0, 10, 18, 3); K.ramp(25, 15.5, 'S', 3, 6.5, 5); K.ramp(25, -15.5, 'N', 3, 6.5, 5);
      for (const [x, z] of [[20.6, 8.4], [20.6, -8.4], [29.4, 8.4], [29.4, -8.4], [29.4, 0]]) K.b(x, z, 0.8, 0.8, 2.5);
      K.b(28.2, -2.4, 2.8, 2.8, 4.4, 3); K.b(22.2, 5, 2, 2, 4.2, 3);
      // the corner ledges, their towers, and the catwalk along the wall to the side platform
      for (const x of [25.5, -25.5]) K.b(x, 33, 9, 10, 3);
      K.ramp(14.6, 34, 'E', 3, 6.4, 4); K.ramp(-14.6, 34, 'W', 3, 6.4, 4);
      for (const x of [27.6, -27.6]) K.b(x, 35.6, 4.4, 4.4, 7.2);
      for (const x of [28.6, -28.6]) { K.deck(x, 18.5, 2.8, 19, 3); K.b(x > 0 ? 29.5 : -29.5, 18.5, 0.8, 0.8, 2.5); }
      // the middle: the high ground and its two ramps, then the blocks of the lanes
      K.one(0, 0, 10, 10, 2.4); K.ramp(9.6, 0, 'W', 2.4, 4.6, 4);
      K.b(0, 10.6, 10, 1.6, 1.4);
      for (const x of [9.6, -9.6]) K.b(x, 9.4, 2.2, 2.2, 1.9);
      for (const x of [15, -15]) K.b(x, 11.6, 2.6, 5, 1.7);
      K.b(17.2, 0, 2.4, 4.6, 1.6);
      for (const x of [7.5, -7.5]) K.b(x, 31.4, 3.2, 1.6, 1.4);
      K.poi('Middle', 0, 6.6); K.poi('High ground', 0, 0, 2.4); K.poi('Gatehouse top', 9, 25, 3); K.poi('Gate', 0, 25, 3);
      K.poi('Side platform', 25, 3, 3); K.poi('Underpass', 24.6, 0); K.poi('Corner ledge', 23, 33, 3); K.poi('Behind the gatehouse', 0, 34);
    },
  });

  // ═══════════════ BIG ALPHA: the same ground, grown for 10v10 (and 5v5): two platforms a side, a bigger high ground with four ramps, more lanes ═══════════════
  map('big_alpha', {
    name: 'Big Alpha', big: true, spawn: 10, outline: bumped(104, 136, [40, 5], [30, 5]), wall: 8, sky: 0x0d1128, zen: 0x0a0e24, music: 'storm',
    desc: 'Big Alpha: the training ground extended for big teams. Wide flanks, two platforms down each side, a raised centre with four ramps, and cover in every lane.',
    draw: K => {
      K.b(0, 50, 36, 8, 3); for (const x of [5.5, -5.5]) K.b(x, 50, 4, 7, 6.6, 3); K.b(0, 50, 15, 7, 8.2, 6.2);
      for (const x of [12, -12]) K.ramp(x, 39.5, 'N', 3, 6.5, 5);
      K.ramp(24.5, 50, 'W', 3, 6.5, 5); K.ramp(-24.5, 50, 'E', 3, 6.5, 5);
      K.b(0, 41.2, 12, 3.4, 2.2);
      // two platforms down each side, joined by a catwalk along the wall
      for (const x of [44, -44]) {
        K.deck(x, 20, 12, 18, 3); const s = Math.sign(x);
        K.ramp(s * 43, 35.5, 'S', 3, 6.5, 5); K.ramp(s * 43, 4.5, 'N', 3, 6.5, 5);
        for (const [ox, z] of [[-5.5, 11.6], [-5.5, 28.4], [5.5, 11.6], [5.5, 28.4], [5.5, 20]]) K.b(x + s * ox, z, 0.9, 0.9, 2.5);
        K.b(x + s * 3.4, 17, 3.2, 3.2, 4.6, 3); K.b(x - s * 3.8, 24, 2.2, 2.2, 4.2, 3);
        K.deck(s * 48.5, 40.5, 3, 23, 3); K.b(s * 49.4, 40.5, 0.8, 0.8, 2.5);                       // on to the corner ledge
      }
      K.deck(51.2, 0, 2.8, 22, 3);                                                                  // the catwalk between the two side platforms
      for (const x of [44, -44]) K.b(x, 60, 14, 16, 3);
      K.ramp(30.6, 62, 'E', 3, 6.4, 5); K.ramp(-30.6, 62, 'W', 3, 6.4, 5);
      for (const x of [48, -48]) K.b(x, 64.4, 6, 6.4, 8.4);
      // the inner platforms either side of the middle: a deck you can pass under, ramped from both ends
      for (const x of [25, -25]) { const s = Math.sign(x); K.deck(x, 0, 7, 10, 3); K.ramp(x, 11.5, 'S', 3, 6.5, 4); for (const z of [4.4, -4.4]) K.b(x + s * 3, z, 0.8, 0.8, 2.5); }
      // the centre: the main control area
      K.one(0, 0, 14, 14, 3); K.ramp(13.5, 0, 'W', 3, 6.5, 5); K.ramp(0, 13.5, 'S', 3, 6.5, 5); K.b(4.6, 4.6, 2.4, 2.4, 4.3, 3);
      // cover down the lanes
      K.b(0, 22, 12, 2.2, 1.4); K.b(0, 32, 14, 2.2, 1.6);
      for (const x of [10.5, -10.5]) K.b(x, 17.6, 2.2, 2.2, 1.9);
      for (const x of [14, -14]) K.b(x, 27.4, 2.4, 2.4, 2.2);
      for (const x of [19, -19]) K.b(x, 38.6, 3, 7, 1.6);
      for (const x of [33, -33]) { K.b(x, 40.4, 5, 3, 2.4); K.b(x, 22, 2.4, 6, 1.5); K.b(x, 55, 3, 3, 1.5); }
      K.b(36, 0, 3, 5, 2.6); K.b(17.6, 8.4, 2, 2, 1.5); K.b(-17.6, 8.4, 2, 2, 1.5);
      for (const x of [6, -6]) K.b(x, 62.4, 3.6, 1.6, 1.4);
      for (const x of [17, -17]) K.b(x, 61, 4, 2, 2.4);
      K.poi('Middle lane', 0, 27); K.poi('Control point', -3, -3, 3); K.poi('Gatehouse top', 12, 50, 3); K.poi('Side platform', 42, 20, 3);
      K.poi('Side flank', 42, 20); K.poi('Inner platform', 25, 2, 3); K.poi('Corner ledge', 40, 58, 3); K.poi('Wall catwalk', 51.2, 0, 3); K.poi('Behind the gatehouse', 0, 66);
    },
  });

  // ═══════════════ ASCEND: vertical combat. A tower core with a ring round it on three levels over an open ground, ramps, bridges, stairs and a jump route ═══════════════
  map('ascend', {
    name: 'Ascend', spawn: 6, screenZ: 28.2, screenW: 15.4, sky: 0x0d1533, zen: 0x0a1028, music: 'forge',
    mid: [rect(-28, 28, -37, 37)],
    desc: 'Ascend: vertical combat round a tower. A core with a ring on three levels above the ground, ramps, bridges, stairs and jump routes. The ground has open edges.',
    draw: K => {
      // the core: a solid column to the top, its four fins, and a plinth round its foot
      K.one(0, 0, 5.6, 5.6, 13.9); for (const x of [3, -3]) K.b(x, 3, 1.3, 1.3, 13.95); K.one(0, 0, 10, 10, 1.2);
      // level one (4 m): a square ring, four bridges in to a landing round the core; ramps up from the ground at the four corners
      K.deck(0, 21.5, 48, 5, 4); K.deck(21.5, 0, 5, 38, 4);
      K.one(0, 0, 12, 12, 4, 3.6); K.deck(0, 12.5, 3.4, 13, 4); K.deck(12.5, 0, 13, 3.4, 4);
      K.ramp(21.5, 32.6, 'S', 4, 8.6, 4.4); K.ramp(-21.5, 32.6, 'S', 4, 8.6, 4.4);
      for (const [x, z] of [[23.4, 23.4], [-23.4, 23.4], [23.4, 0], [10, 23.4], [-10, 23.4]]) K.b(x, z, 1, 1, 3.5);
      // level two (8 m): a smaller ring with a bridge to the core from either side; stairs up from the ring below
      K.deck(0, 13, 30, 4, 8); K.deck(13, 0, 4, 22, 8); K.deck(7, 0, 8, 3.2, 8);
      K.steps(19, 7.6, 'W', 4, 8, 4, 3);
      for (const x of [14.4, -14.4]) K.b(x, 14.4, 0.9, 0.9, 7.5);
      // level three (12 m): the top ring round the core with a pad at each corner; stairs up through the gap
      K.deck(0, 5.5, 16, 5, 12); K.deck(5.5, 0, 5, 6, 12);
      for (const x of [9.5, -9.5]) K.deck(x, 9.5, 5, 5, 12);
      K.deck(-6.75, 9.75, 2.5, 2.9, 8); K.steps(-5.5, 9.75, 'E', 8, 12, 4, 2.9); K.deck(0.5, 9.5, 4, 3.2, 12);
      // the great frame: corner columns up the whole height, the core's spire above the top ring, the crown that ties them together, and a loop on either side
      // (everything above 14 m is looks: nobody can get there)
      for (const x of [26, -26]) K.b(x, 26, 2.4, 2.4, 14);
      for (const x of [26, -26]) K.look(x, 26, 2.2, 2.2, 27, 14);
      K.lookOne(0, 0, 3.6, 3.6, 30, 16.4); for (const x of [2.4, -2.4]) K.look(x, 2.4, 1.1, 1.1, 27, 16.4);
      for (const y of [18.6, 22.8]) K.lookOne(0, 0, 8.4, 8.4, y + 0.7, y);
      K.look(0, 26, 54, 1.8, 28.4, 26.8); K.look(26, 0, 1.8, 54, 28.4, 26.8);
      for (const x of [13, -13]) K.look(x, 13, 37, 1.5, 28, 27, x > 0 ? -Math.PI / 4 : Math.PI / 4);
      K.look(0, 26, 54, 1.4, 18.2, 17.2); K.look(26, 0, 1.4, 54, 18.2, 17.2);
      K.look(27.4, 0, 1.6, 20, 11.6, 10); K.look(27.4, 0, 1.6, 20, 22, 20.6); for (const z of [9.2, -9.2]) K.look(27.4, z, 1.6, 1.6, 22, 4);
      // cover, level by level, and the crate that is a way up without a ramp
      for (const x of [9, -9]) K.b(x, 8.4, 3, 2, 1.6);
      K.b(0, 17, 6, 1.8, 1.4); K.b(14.4, 29.6, 2, 2, 1.4); K.b(-11, 33, 2.4, 1.8, 2.4); K.b(17.7, -14, 2.4, 2.4, 1.6); K.b(24.6, 12, 2, 3, 1.5);
      K.b(21.5, 12.4, 1.8, 1.8, 5.4, 4); K.b(-8.4, 21.6, 2, 2, 5.4, 4); K.b(23, -5, 1.6, 1.6, 6.4, 4);
      K.b(13, -6, 1.4, 1.4, 9.2, 8); K.b(-3.6, 14.2, 1.6, 1.4, 9.2, 8);
      K.b(10.8, 10.8, 1.4, 1.4, 13.2, 12); K.b(7, -1.4, 1.3, 1.3, 13.2, 12);
      K.leg(0, 0, 12); for (const [x, z] of [[24, 33], [-24, 33], [24, 0]]) K.leg(x, z, 4);
      K.poi('Tower foot', 0, 7.5); K.poi('Level one ring', 21.5, 0, 4); K.poi('Core landing', 4.6, 4.8, 4); K.poi('Level two ring', 13, 6, 8);
      K.poi('Level two bridge', 7, 0, 8); K.poi('Top ring', 5.6, -1, 12); K.poi('Top corner pad', 9, 8.4, 12); K.poi('Ground ramp', 21.5, 34);
    },
  });

  // ═══════════════ SIEGE: a fortress. Blue end and red end, a courtyard of blocks between, walkways with a lane under them down both sides, a gatehouse in the middle of each ═══════════════
  map('siege', {
    name: 'Siege', spawn: 6, screenZ: 40, screenW: 16, outline: bumped(60, 96, [22, 4], [18, 1.5]), wall: 9, battlements: true, sky: 0x0e1533, zen: 0x0a1028, music: 'forge',
    desc: 'Siege: a fortress with a blue end and a red end. A courtyard of blocks, wall walks with flanking lanes under them, a gatehouse on each side and watchtowers at the corners.',
    draw: K => {
      // the corner watchtowers, with their battlements
      for (const x of [26.4, -26.4]) { K.b(x, 43.6, 7, 7.4, 11.4);
        for (const s of [1, -1]) { K.merlons(x * s - 3.5, 39.9 * s, x * s + 3.5, 39.9 * s, 11.4, 0.8); K.merlons(x * s - 3.5, 47.3 * s, x * s + 3.5, 47.3 * s, 11.4, 0.8); } }
      // the wall walks (3.5 m) down both sides, the lane under them, a low parapet with gaps, and the ways up
      for (const x of [25, -25]) { const s = Math.sign(x);
        K.deck(x, 20, 9, 24, 3.5);
        for (const z of [9, 20, 31.4]) K.b(s * 21, z, 1, 1, 3);
        K.b(s * 20.7, 14.4, 0.4, 7, 4.3, 3.5); K.b(s * 20.7, 25.4, 0.4, 3, 4.3, 3.5);
        K.ramp(s * 25, 39.2, 'S', 3.5, 7.2, 4); K.b(s * 27.4, 20, 3.4, 4.2, 5, 3.5); }
      K.ramp(14.5, 28.4, 'E', 3.5, 6.1, 3); K.ramp(-14.5, 28.4, 'W', 3.5, 6.1, 3);
      // the gatehouse in the middle of each side: the walk runs through it, a roof over it, and a ramp straight up from the courtyard
      K.deck(25, 0, 9, 16, 3.5); K.ramp(14.2, 0, 'E', 3.5, 6.4, 4);
      for (const z of [5.6, -5.6]) { K.b(21.2, z, 1.4, 3.2, 7.2); K.b(29, z, 1.4, 3.2, 7.2); }
      K.b(25, 0, 9.4, 14.4, 9, 7.2);
      K.look(27, 0, 5.2, 11, 13, 9); for (const s of [1, -1]) { K.merlons(s * 24.4, -5.5, s * 24.4, 5.5, 13, 0.8); for (const z of [-3, 0, 3]) K.paint(s * 24.36, 11.2, z, 0.1, 1.5, 0.9, 0x141a30); }   // its tower above the roof, with windows
      for (const s of [1, -1]) { K.merlons(s * 20.6, -7, s * 20.6, 7, 9, 0.8); for (const z of [-2.8, -1.4, 0, 1.4, 2.8]) K.lookOne(s * 20.6, z, 0.3, 0.45, 7.2, 6.4); }
      // the courtyard: the stacked blocks in the middle, and cover to cross by
      K.one(0, 0, 8.4, 3.2, 1.2); K.one(0, 0, 4.4, 3.2, 2.4); K.one(0, 0, 2, 2, 3.5);
      for (const x of [9, -9]) { K.b(x, 8.6, 4.2, 2, 1.4); K.b(x, 19.4, 2.4, 2.4, 1.8); }
      K.b(0, 12.6, 6, 1.8, 1.4); K.b(0, 23.8, 3.4, 3.4, 2.6);
      for (const x of [14, -14]) K.b(x, 34.6, 3.6, 3.2, 1.6);
      K.b(5.4, 31, 4, 2, 1.4); K.b(-5.4, 32.4, 2.4, 2.4, 2.4); K.b(25.4, 12.6, 2.6, 2, 1.4); K.b(-24.4, 28, 2, 3, 1.4);
      // the base wall in front of the pads gets battlements, with a block house either side of it
      for (const s of [1, -1]) K.merlons(-8, 40 * s, 8, 40 * s, 5.8, 1.2);
      for (const x of [13.4, -13.4]) K.room(x, 44.4, 5.6, 6, { h: 3.6, doors: x > 0 ? 'SWN' : 'SEN' });
      // the colours: blue at your end, red at theirs
      for (const x of [26.4, -26.4]) { K.flag(x, 43.6, 11.4, 0x2f6dff); K.flag(x, -43.6, 11.4, 0xe0343c); for (const s of [1, -1]) K.paint(x, 8.4, s * 39.86, 1.1, 1.5, 0.1, 0x141a30); }
      K.paint(0, 0.012, 45.6, 11, 0.02, 3.4, 0x2f6dff); K.paint(0, 0.012, -45.6, 11, 0.02, 3.4, 0xe0343c);
      K.poi('Courtyard', 0, 6); K.poi('Wall walk', 23.4, 22, 3.5); K.poi('Under the walk', 25, 20); K.poi('Gatehouse', 25, 0, 3.5);
      K.poi('Gate passage', 25, 0); K.poi('Base', 0, 44); K.poi('Block house', 13.4, 44.4);
    },
  });
  window.PVP_CORE_KIT = { map, poly, rect, circle, DIRS };                                         // (public/story-maps.js builds on the same kit)
  // (the 3v3 pack has a small Skydock of its own: say which is which on the cards)
  const label = mapCardLabel; mapCardLabel = m => m === 'v3_skydock' ? 'SKYDOCK 3V3' : label(m);
})();
