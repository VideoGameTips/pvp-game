// 🧱 GRID PACK: white-grid blockouts from Andy's map sheets — the 24 maps of the "3v3 Map Pack (V2)" (its first twelve are the
// V1 sheet) and the six "Map Concepts". Blank grids first: shape, routes, cover and height; the places get dressed later.
// Every map is point-symmetric: a layout draws one side and the kit turns it half a circle for the other. x runs across, z from
// spawn to spawn. The sheets' rule holds: the longer the sightlines, the less cover.
(() => {
  'use strict';
  if (typeof buildWhiteConcept !== 'function') return;
  const LABELS = {}, THREE_V = [], FIVE_V = [], TEN_V = [];
  const DIRS = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] };

  // ── outlines (corner lists, x z) ──
  // a rectangle w x l with its corners cut off, and bumps ("tabs", [along, out]) in the middle of the sides ('ew') and ends ('ns')
  const box = (w, l, cut = 0, tabs = {}) => {
    const hx = w / 2, hz = l / 2, c = Math.max(cut, 0.01), p = [];
    const ns = tabs.ns, ew = tabs.ew;
    p.push([-hx + c, hz]); if (ns) p.push([-ns[0] / 2, hz], [-ns[0] / 2, hz + ns[1]], [ns[0] / 2, hz + ns[1]], [ns[0] / 2, hz]);
    p.push([hx - c, hz], [hx, hz - c]); if (ew) p.push([hx, ew[0] / 2], [hx + ew[1], ew[0] / 2], [hx + ew[1], -ew[0] / 2], [hx, -ew[0] / 2]);
    p.push([hx, -hz + c], [hx - c, -hz]); if (ns) p.push([ns[0] / 2, -hz], [ns[0] / 2, -hz - ns[1]], [-ns[0] / 2, -hz - ns[1]], [-ns[0] / 2, -hz]);
    p.push([-hx + c, -hz], [-hx, -hz + c]); if (ew) p.push([-hx, -ew[0] / 2], [-hx - ew[1], -ew[0] / 2], [-hx - ew[1], ew[0] / 2], [-hx, ew[0] / 2]);
    p.push([-hx, hz - c]);
    return p;
  };
  const oval = (w, l, n = 20) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2; return [+(Math.cos(a) * w / 2).toFixed(2), +(Math.sin(a) * l / 2).toFixed(2)]; });
  const cross = (w, l, armX, armZ, c = 3) => {                // a plus: the side arms are armZ long, the end arms armX wide
    const hx = w / 2, hz = l / 2, a = armX / 2, b = armZ / 2;
    return [[-a, hz], [a, hz], [a, b + c], [a + c, b], [hx, b], [hx, -b], [a + c, -b], [a, -b - c], [a, -hz], [-a, -hz], [-a, -b - c], [-a - c, -b], [-hx, -b], [-hx, b], [-a - c, b], [-a, b + c]];
  };
  const turned = half => half.concat(half.map(([x, z]) => [-x, -z]));   // half an outline, and the same turned round
  const inPoly = (p, x, z) => { let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) inside = !inside; } return inside; };

  // ── one map ──
  // spec: name, w, l (or outline), spawn (half width), floors (rectangles [x0,x1,z0,z1] instead of a solid floor: the rest is a drop),
  // wall (height), screen (distance of the spawn screen in front of the pads), desc, zh, draw(kit)
  function map(id, pool, spec) {
    registerMap(id);
    const group = MAP_GROUPS[id], outline = spec.outline;
    const hx = Math.max(...outline.map(p => Math.abs(p[0]))), hz = Math.max(...outline.map(p => Math.abs(p[1])));
    setMapBounds(id, hx * 2, hz * 2);
    const raw = (x, z, w, d, top, base = 0, angle = 0) => addMapBox(id, x, (top + base) / 2, z, w, top - base, d, 0xffffff, angle);
    const flat = geo => {                                       // a floor piece, its grid laid in world metres
      const p = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4);
      const m = new THREE.Mesh(geo, CONCEPT_WHITE); m.receiveShadow = true; group.add(m); return m;
    };
    let floors = null;
    if (spec.floors) {                                          // islands and bridges, and the same turned round
      floors = [];
      for (const [x0, x1, z0, z1] of spec.floors) {
        floors.push({ x0, x1, z0, z1 });
        if (!(x0 === -x1 && z0 === -z1)) floors.push({ x0: -x1, x1: -x0, z0: -z1, z1: -z0 });
      }
      floors.forEach((f, i) => {
        flat(new THREE.PlaneGeometry(f.x1 - f.x0, f.z1 - f.z0).rotateX(-Math.PI / 2).translate((f.x0 + f.x1) / 2, -i * 0.0004, (f.z0 + f.z1) / 2));
        raw((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, f.x1 - f.x0 - 0.1, f.z1 - f.z0 - 0.1, -0.05 - i * 0.001, -1.2);   // the island's thickness, to see the drop by
      });
    } else flat(new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2));
    MAP_VOID[id] = { halfX: hx, halfZ: hz, killY: -9, far: 12,
      inside: floors ? (x, z) => floors.some(f => x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1) : (x, z) => inPoly(outline, x, z) };
    outline.forEach(([x, z], i) => {                            // the wall round it
      const [u, v] = outline[(i + 1) % outline.length], len = Math.hypot(u - x, v - z);
      if (len > 0.05) raw((x + u) / 2, (z + v) / 2, len + 0.75, 1.2, spec.wall || 9, floors ? -1.2 : 0, Math.atan2(z - v, u - x));
    });

    const pois = (MAP_POIS[id] = []);
    const pair = (x, z, fn) => { fn(x, z, 1); if (Math.abs(x) > 1e-6 || Math.abs(z) > 1e-6) fn(-x, -z, -1); };
    const K = {
      // a block from `base` to `top`, w across and d long; `angle` turns it
      b: (x, z, w, d, top, base = 0, angle = 0) => pair(x, z, (px, pz) => raw(px, pz, w, d, top, base, angle)),
      one: raw,                                                  // (only for what is already symmetric, at the middle)
      deck: (x, z, w, d, y) => K.b(x, z, w, d, y, y - 0.5),      // a floor at height y with room to walk under
      post: (x, z, y) => K.b(x, z, 0.8, 0.8, y - 0.5),
      // a ramp whose foot is at x z, climbing toward N / S / E / W
      ramp: (x, z, dir, rise, run, width) => pair(x, z, (px, pz, s) => {
        const next = group.children.length;
        addRamp(id, px, pz, DIRS[dir][0] * s, DIRS[dir][1] * s, { run, rise, width, landing: 0, color: 0xffffff });
        const mesh = group.children[next], { position, normal, uv } = mesh.geometry.attributes;
        for (let i = 0; i < position.count; i++) {
          const a = position.getX(i), y = position.getY(i), c = position.getZ(i);
          if (Math.abs(normal.getZ(i)) > 0.5) uv.setXY(i, a / 4, y / 4);
          else if (Math.abs(normal.getX(i)) > 0.95) uv.setXY(i, c / 4, y / 4);
          else uv.setXY(i, a * Math.hypot(1, normal.getY(i) > 0 ? rise / run : 0) / 4, c / 4);
        }
        mesh.material.dispose(); mesh.material = CONCEPT_WHITE;
      }),
      // stairs that start up on something: from height y0 to y1 over `run` metres
      steps: (x, z, dir, y0, y1, run, width) => pair(x, z, (px, pz, s) => {
        const [dx, dz] = DIRS[dir], n = Math.round((y1 - y0) / 0.25);
        for (let i = 0; i < n; i++) {
          const at = (i + 0.5) * run / n;
          raw(px + dx * s * at, pz + dz * s * at, dx ? run / n : width, dz ? run / n : width, y0 + (i + 1) * 0.25, y0);
        }
      }),
      // a wall along 'x' or 'z', optionally with a doorway in its middle
      wall: (x, z, len, axis, h, door = 0) => {
        if (!door) return K.b(x, z, axis === 'x' ? len : 0.9, axis === 'x' ? 0.9 : len, h);
        const wing = (len - door) / 2, off = (door + wing) / 2;
        for (const s of [-1, 1]) K.b(x + (axis === 'x' ? s * off : 0), z + (axis === 'z' ? s * off : 0), axis === 'x' ? wing : 0.9, axis === 'z' ? wing : 0.9, h);
        if (h > 3.1) K.b(x, z, axis === 'x' ? door : 0.9, axis === 'z' ? door : 0.9, h, 3);
      },
      // a building you walk through: doors on the sides named, a flat roof at h you can stand on (if there is a way up)
      room: (x, z, w, d, { h = 4, doors = 'NSEW', roof = true } = {}) => pair(x, z, (px, pz, s) => {
        const t = 0.8, top = roof ? h - 0.5 : h, door = 3.4;
        for (const [side, [ox, oz]] of Object.entries(DIRS)) {
          const cx = px + ox * s * w / 2, cz = pz + oz * s * d / 2, along = ox ? 'z' : 'x', len = ox ? d - t : w + t;
          const piece = (off, long, y1, y0 = 0) => raw(cx + (along === 'x' ? off : 0), cz + (along === 'z' ? off : 0), along === 'x' ? long : t, along === 'z' ? long : t, y1, y0);
          if (!doors.includes(side) || len < door + 1) { piece(0, len, top); continue; }
          const wing = (len - door) / 2;
          for (const k of [-1, 1]) piece(k * (door + wing) / 2, wing, top);
          if (top > 3.1) piece(0, door, top, 3);
        }
        if (roof) raw(px, pz, w + t, d + t, h, h - 0.5);
      }),
      arch: (x, z, axis, span, h) => pair(x, z, (px, pz) => {
        for (const s of [-1, 1]) raw(px + (axis === 'x' ? s * span / 2 : 0), pz + (axis === 'z' ? s * span / 2 : 0), 1.4, 1.4, h);
        raw(px, pz, axis === 'x' ? span + 1.4 : 1.2, axis === 'z' ? span + 1.4 : 1.2, h, h - 1);
      }),
      // a round column, near enough: a square with a bar each way
      round: (x, z, r, h, base = 0) => { K.b(x, z, r * 1.45, r * 1.45, h, base); K.b(x, z, r * 2, r * 0.8, h, base); K.b(x, z, r * 0.8, r * 2, h, base); },
      // a broken circle of wall round the middle: n pieces, the ones numbered in `gaps` left out (give both of a pair)
      ring: (r, h, n, gaps = [], thick = 0.9, base = 0) => {
        for (let i = 0; i < n; i++) {
          if (gaps.includes(i)) continue;
          const a = i / n * Math.PI * 2;
          raw(Math.cos(a) * r, Math.sin(a) * r, 2 * Math.PI * r / n * 1.04, thick, h, base, -a - Math.PI / 2);
        }
      },
      poi: (label, x, z, y = 0) => pair(x, z, (px, pz, s) => pois.push([label + (s < 0 ? ' (far side)' : ''), px, pz, y])),
    };
    spec.draw(K);

    // the pads at each end, and a screen in front of each so nobody is shot from the other one
    const tab = spec.tab || 0, sw = spec.spawn, padZ = hz - 2.4, screenZ = hz - tab - (tab ? 3 : (spec.screen || 7));
    MAP_SPAWNS[id] = { ally: { x0: -sw, x1: sw, z0: padZ - 0.7, z1: padZ + 0.7 }, enemy: { x0: -sw, x1: sw, z0: -padZ - 0.7, z1: -padZ + 0.7 } };
    K.b(0, screenZ, sw * 2 + (spec.screenPad || 3.5), 1.2, 5.8);

    _gridDress(id, CONCEPT_WHITE);
    for (const m of group.children) if (m.isMesh && m.visible) m.castShadow = m.receiveShadow = true;
    group._gridConcept = true;
    group._skyColor = 0xc4d6e5;
    group._duelLook = { floor: '#ffffff', fine: '#dedede', bold: '#9e9e9e', low: '#d6d6d6', tall: '#b4b4b4', accent: '#c2c2c2', wall: '#aaaaaa' };
    group.userData.gridPack = { name: spec.name, pool, levels: spec.levels || 1 };
    LABELS[id] = spec.name.toUpperCase();
    MAP_DESCS[id] = spec.desc;
    NEW_MAP_IDS.push(id); MAP_IDS.push(id); GRID_MAP_IDS.push(id);
    _ap(id, { fog: [260, 1400], zen: 0x2a78dc, gusty: 0.04, snd: {} });
    for (const p of pool.split(' ')) ({ '3v3': THREE_V, '5v5': FIVE_V, '10v10': TEN_V })[p].push(id);
  }

  // ═════════════════════════════════════════════ 3v3: THE TWENTY-FOUR ═════════════════════════════════════════════
  // LONG RANGE: big, open, little cover
  map('v3_skydock', '3v3', { name: 'Skydock', outline: box(62, 98, 13, { ew: [22, 5] }), spawn: 5, levels: 2,
    desc: 'Skydock: long range. A wide open deck with clear lanes, two raised platforms and very little cover.',
    draw: K => {
      K.deck(-23, 15, 11, 11, 3.5); K.ramp(-23, 27.5, 'S', 3.5, 7, 4); K.post(-18.5, 10.5, 3.5); K.post(-27.5, 19.5, 3.5);
      K.round(24, 27, 1.3, 11);                                  // the mast
      K.b(0, 9, 4.5, 3, 1.4); K.b(13, 22, 3, 3, 2.6); K.b(-10, 33, 4, 2, 1.4); K.b(31, 3, 2.4, 4, 1.4);
      K.poi('Middle', 0, 3); K.poi('Control deck', -23, 15, 3.5); K.poi('Outer walkway', 33, -6);
    } });
  map('v3_observatory', '3v3', { name: 'Observatory', outline: oval(72, 96, 24), spawn: 5, screen: 11, levels: 2,
    desc: 'Observatory: long range. A round summit with the dome platform in the middle and sparse cover around it.',
    draw: K => {
      K.one(0, 0, 14, 14, 3.5, 3.0); K.one(0, 0, 4, 4, 11, 3.5); // the dome's floor and the telescope pier
      K.ramp(14, 0, 'W', 3.5, 7, 5);
      K.b(5.5, 5.5, 1.1, 1.1, 3); K.b(-5.5, 5.5, 1.1, 1.1, 3); K.b(0, 3.6, 5, 1, 2.4);
      K.b(19, 18, 3, 3, 1.4); K.b(-22, 9, 2, 5, 2.6); K.b(-9, 27, 5, 2, 1.2); K.b(12, 33, 2.4, 2.4, 2.6);
      K.poi('Dome floor', 3.5, 0, 3.5); K.poi('Rim path', 30, 0); K.poi('Under the dome', 0, 6);
    } });
  map('v3_cliffside', '3v3', { name: 'Cliffside', spawn: 5, screen: 8, levels: 2,
    outline: turned([[-26, 21], [-26, 47], [-21, 52], [21, 52], [26, 47], [26, 21], [22, 17], [14, 17], [14, -17], [22, -17]]),
    floors: [[-26, 26, 17, 52], [-4, 4, -17, 17], [10.5, 14, -17, 17]],
    desc: 'Cliffside: long range. Two clifftops with a canyon between: one wide bridge, two narrow ledges, and a long way down.',
    draw: K => {
      K.deck(-18, 28, 9, 9, 3.5); K.ramp(-18, 39.5, 'S', 3.5, 7, 3.6); K.post(-14.2, 24.2, 3.5); K.post(-21.8, 24.2, 3.5);
      K.b(11, 25, 4, 3, 2.6); K.b(19, 35, 3, 3, 1.4); K.b(3, 31, 5, 1.4, 1.4); K.b(1.8, 7, 2.2, 2, 1.2); K.b(-14, 42, 3, 2, 1.4);
      K.round(22, 47, 2, 8);
      K.poi('Main bridge', 0, 0); K.poi('Ledge', 12.2, 0); K.poi('Lookout', -18, 28, 3.5);
    } });
  map('v3_orbital', '3v3', { name: 'Orbital Ring', outline: oval(68, 96, 20), spawn: 5, screen: 11,
    desc: 'Orbital Ring: long range. A wide station deck circling a central core, with minimal cover.',
    draw: K => {
      K.round(0, 0, 5, 9);
      K.ring(15, 1.3, 16, [0, 1, 4, 8, 9, 12]);
      K.b(23, 8, 2, 5, 2.6); K.b(-19, 26, 4, 3, 1.4); K.b(9, 30, 3, 3, 2.6); K.b(-28, 0, 2.4, 2.4, 1.4);
      K.poi('Inner ring', 10, 0); K.poi('Outer deck', 28, -6);
    } });

  // MID TO LONG
  map('v3_canal', '3v3', { name: 'Canal', outline: box(52, 96, 3), spawn: 5, screen: 8, levels: 2,
    floors: [[-26, -5, -48, 48], [-5, 5, 30, 48], [-5, 5, -3.5, 3.5], [-5, 5, 15, 19]],
    desc: 'Canal: mid to long range. A water channel down the middle with three crossings, flanked by quays and townhouses.',
    draw: K => {
      K.room(19, 21, 9, 14, { h: 4.2, doors: 'NSW' }); K.ramp(19, 36.6, 'S', 4.2, 8.4, 4);
      K.b(4.6, 0, 0.5, 4.5, 1.1); K.b(9, 8, 2.4, 3, 1.4); K.b(-9, 28, 3, 2.4, 2.6); K.b(10, 33, 2, 2, 1.4); K.b(-19, 6, 3, 4, 2.6);
      K.b(0, 36, 4, 2, 1.4);
      K.poi('Middle bridge', 0, 0); K.poi('Side bridge', 0, 17); K.poi('Roofs', 19, 21, 4.2); K.poi('Quay', 10, -10);
    } });
  map('v3_tundra', '3v3', { name: 'Tundra Outpost', outline: box(60, 92, 14, { ew: [20, 5] }), spawn: 5, levels: 2,
    desc: 'Tundra Outpost: mid to long range. Four huts with rooftops around a radar block, open snow between them.',
    draw: K => {
      K.room(18, 18, 9, 9, { h: 4, doors: 'SWN' }); K.ramp(18, 30.8, 'S', 4, 8, 3.6);
      K.room(-18, 20, 8, 8, { h: 3.6, doors: 'SEW' });
      K.one(0, 0, 6, 6, 2.6); K.one(0, 0, 2.4, 2.4, 8, 2.6);
      K.b(8, 12, 3, 2, 1.4); K.b(-9, 8, 2, 3, 2.6); K.b(2, 30, 5, 1.6, 1.4); K.b(30, -4, 3, 3, 1.4); K.b(-23, 4, 4, 2, 1.4);
      K.poi('Radar', 0, 6); K.poi('Hut roof', 18, 18, 4); K.poi('West snowfield', -28, 10);
    } });
  map('v3_harbor', '3v3', { name: 'Harbor Pier', outline: box(62, 96, 21), spawn: 5, levels: 2,
    desc: 'Harbor Pier: mid to long range. Open lanes between container stacks you can climb, under two crane legs.',
    draw: K => {
      K.b(11, 17, 4, 9, 3); K.b(11, 15, 4, 4.5, 6, 3); K.ramp(11, 27.5, 'S', 3, 6, 3.6);
      K.b(-12, 8, 9, 4, 3); K.b(-14, 29, 4, 7, 3); K.b(22, 4, 4, 7, 3);
      K.b(0, 0, 3, 3, 1.4); K.b(3, 34, 3, 2, 1.4); K.b(-22, 18, 2.4, 2.4, 1.4);
      K.b(25, 18, 1.4, 1.4, 10); K.b(25, 28, 1.4, 1.4, 10); K.b(25, 23, 1.2, 12, 10.8, 10);
      K.poi('Pier middle', 0, 6); K.poi('Container top', 11, 20, 3); K.poi('Outer lane', 27, -8);
    } });
  map('v3_citadel', '3v3', { name: 'Citadel Walls', outline: box(60, 90, 4), spawn: 5, screen: 8, levels: 2,
    desc: 'Citadel Walls: mid to long range. Wide lanes under two wall walks, with gatehouses and corner towers.',
    draw: K => {
      K.deck(25, 0, 6, 36, 4.5); K.ramp(25, 27, 'S', 4.5, 9, 4); for (const z of [-10, 10]) K.post(22.5, z, 4.5);
      for (let z = -14; z <= 14; z += 7) K.b(22.3, z, 0.6, 3, 5.7, 4.5);        // merlons to shoot between
      K.wall(0, 14, 22, 'x', 5, 7); K.b(26, 40, 7, 7, 9); K.b(-26, 40, 7, 7, 9);
      K.b(0, 0, 5, 2, 2.6); K.b(-12, 28, 4, 3, 1.4); K.b(13, 6, 2.4, 2.4, 1.4); K.b(-18, 4, 2, 5, 2.6);
      K.poi('Gate yard', 0, 6); K.poi('Wall walk', 25, 0, 4.5); K.poi('Outer lane', -25, -4);
    } });
  map('v3_skybridge', '3v3', { name: 'Skybridge', outline: box(56, 96, 3), spawn: 5, screen: 8, levels: 2, wall: 7,
    floors: [[-22, 22, 29, 48], [-8, 8, -8, 8], [-3, 3, 8, 29], [16, 23, -29, 29], [8, 16, -2.5, 2.5]],
    desc: 'Skybridge: mid to long range. Girder platforms over a drop: a risky middle, two outer walkways and a raised centre.',
    draw: K => {
      K.deck(0, 0, 10, 10, 4); K.ramp(0, 13, 'S', 4, 8, 3.2); K.post(4.4, 4.4, 4); K.post(-4.4, 4.4, 4);
      K.b(19.5, 8, 2.4, 3, 1.4); K.b(21.5, 21, 2, 3, 2.6); K.b(-1.5, 21, 1.6, 1.6, 1.2); K.b(10, 35, 4, 2.4, 2.6); K.b(-13, 40, 3, 3, 1.4);
      K.b(-6.5, 6.5, 1.2, 1.2, 8); K.b(23, 29.5, 1.2, 1.2, 9);
      K.poi('Centre platform', 3, -6); K.poi('Top deck', 0, 0, 4); K.poi('East walkway', 19.5, 0);
    } });
  map('v3_vertex', '3v3', { name: 'Vertex', outline: box(56, 88, 5, { ew: [18, 4] }), spawn: 5, screen: 8, levels: 3,
    desc: 'Vertex: mid to long range. A construction site with a two-storey tower in the middle and scaffolds at the sides.',
    draw: K => {
      K.deck(0, 0, 14, 14, 3.5); K.ramp(0, 14, 'S', 3.5, 7, 4);
      K.one(0, 0, 6, 6, 7, 6.5); K.steps(6.5, -1.4, 'W', 3.5, 7, 3.5, 2.4);
      for (const [x, z] of [[6.4, 6.4], [-6.4, 6.4]]) K.post(x, z, 3.5);
      K.b(2.6, 2.6, 0.5, 0.5, 6.5, 3.5); K.b(-2.6, 2.6, 0.5, 0.5, 6.5, 3.5);
      K.deck(-21, 18, 7, 14, 3.5); K.ramp(-21, 32, 'S', 3.5, 7, 3.6); K.post(-18, 12, 3.5); K.post(-18, 24, 3.5);
      K.b(15, 20, 1.4, 1.4, 13);                                 // the crane
      K.b(13, 8, 4, 2, 1.4); K.b(7, 28, 2.4, 4, 2.6); K.b(24, 6, 3, 3, 1.4);
      K.poi('First floor', 4, -4, 3.5); K.poi('Top floor', 0, 0, 7); K.poi('Scaffold', -21, 18, 3.5);
    } });

  // MID RANGE
  map('v3_trainyard', '3v3', { name: 'Trainyard', outline: box(44, 90, 3), spawn: 5, screen: 8, levels: 2,
    desc: 'Trainyard: mid range. Lanes between stopped trains, a footbridge across the middle.',
    draw: K => {
      K.deck(0, 0, 42, 3.6, 4.5); K.ramp(18.5, 10.8, 'S', 4.5, 9, 3.4); K.post(7, 1.2, 4.5); K.post(-7, 1.2, 4.5);
      K.b(9, 18, 3.4, 14, 3.4); K.b(-9, 27, 3.4, 12, 3.4); K.b(-9, 12, 3.4, 7, 1.2); K.b(0, 24, 3.4, 6, 1.2); K.b(9, 32, 3.4, 6, 1.2);
      K.b(-17, 21, 2.4, 3, 2.6); K.b(16, 25, 2, 2, 1.4); K.b(1.5, 8, 2, 2, 1.4);
      K.poi('Middle track', 0, 4); K.poi('Footbridge', 0, 0, 4.5); K.poi('East siding', 15, 14);
    } });
  map('v3_ruins', '3v3', { name: 'Ruins', outline: box(54, 76, 6, { ew: [18, 4] }), spawn: 5, levels: 2,
    desc: 'Ruins: mid range. A raised altar among broken walls, columns and standing arches.',
    draw: K => {
      K.one(0, 0, 12, 10, 2.2); K.ramp(0, 10, 'S', 2.2, 5, 5); K.b(0, 0.5, 3, 1.2, 4.2, 2.2);
      K.arch(13, 4, 'z', 7, 5); K.arch(-7, 20, 'x', 7, 5);
      K.b(-17, 12, 7, 1.2, 3); K.b(19, 22, 1.2, 7, 2.4); K.b(8, 18, 1.4, 1.4, 4.5); K.b(14, 28, 1.4, 1.4, 2.2);
      K.b(-20, 25, 4, 3, 1.4); K.b(-13, 1, 2.4, 2.4, 1.4); K.b(4, 28, 4, 1.4, 1.4);
      K.poi('Altar', 3, 0, 2.2); K.poi('East arch', 13, 4); K.poi('West walls', -22, 5);
    } });
  map('v3_factory', '3v3', { name: 'Factory Core', outline: cross(58, 80, 30, 30, 4), spawn: 5, screen: 8, levels: 2,
    desc: 'Factory Core: mid range. A symmetric works around a furnace you can fight over from four sides.',
    draw: K => {
      K.round(0, 0, 2.6, 8);
      K.ring(8.5, 1.3, 12, [0, 3, 6, 9]);
      K.deck(22, 0, 8, 9, 3.5); K.ramp(22, 11.5, 'S', 3.5, 7, 4); K.post(18.4, -3.6, 3.5);
      K.b(9, 17, 6, 1.2, 3); K.b(-9, 24, 2.4, 5, 2.6); K.b(6, 29, 3, 2, 1.4); K.b(15, -9, 2.4, 2.4, 1.4); K.b(-16, 7, 2, 4, 2.6); K.b(-3, 14, 2, 2, 1.4);
      K.poi('Core ring', 5.5, 0); K.poi('Side gallery', 22, 0, 3.5); K.poi('End hall', 11, 32);
    } });
  map('v3_depot', '3v3', { name: 'Desert Depot', outline: box(54, 80, 3, { ew: [24, 4] }), spawn: 5, screen: 8, levels: 2,
    desc: 'Desert Depot: mid range. Storage silos, two sheds and loose cargo on open ground.',
    draw: K => {
      K.round(14, 14, 3.6, 8); K.round(-6, 3, 1.8, 6);
      K.room(-17, 19, 9, 12, { h: 4, doors: 'NSE' }); K.ramp(-17, 33, 'S', 4, 7.4, 3.6);
      K.b(2, 17, 5, 2.4, 2.6); K.b(18, 28, 3, 3, 1.4); K.b(24, 3, 2.4, 5, 2.6); K.b(8, 31, 2, 2, 1.4); K.b(-24, 3, 3, 3, 1.4); K.b(-5, 28, 3, 1.4, 1.4);
      K.poi('Yard', 2, 8); K.poi('Shed roof', -17, 19, 4); K.poi('Behind the silo', 21, 16);
    } });
  map('v3_datacenter', '3v3', { name: 'Data Center', outline: box(50, 72, 2), spawn: 5, levels: 2,
    desc: 'Data Center: mid range. Rows of server racks around a raised control floor.',
    draw: K => {
      K.deck(0, 0, 12, 9, 3.5); K.ramp(13, 0, 'W', 3.5, 7, 4); for (const x of [-5.4, 5.4]) K.post(x, 3.9, 3.5);
      K.b(0, 4.2, 6, 0.6, 4.6, 3.5);
      for (const x of [-19, -12, 12, 19]) K.b(x, 15, 1.4, 11, 3);
      K.b(6, 14, 1.4, 8, 3); K.b(-6, 21, 1.4, 6, 3); K.b(0, 11, 4, 1.4, 1.4); K.b(15.5, 26, 6, 1.4, 3); K.b(-16, 4, 5, 1.4, 1.4);
      K.poi('Control floor', 0, -2, 3.5); K.poi('East rows', 15.5, 8); K.poi('Under the floor', 0, -2);
    } });
  map('v3_overgrowth', '3v3', { name: 'Overgrowth', outline: box(54, 80, 8, { ew: [20, 4] }), spawn: 5, screen: 8, levels: 2,
    desc: 'Overgrowth: mid range. Open courtyards, covered walks along the sides and old trunks for cover.',
    draw: K => {
      K.deck(19, 14, 8, 20, 3.8); K.ramp(19, 31.6, 'S', 3.8, 7.6, 3.6);   // the covered walk, and its roof
      for (const z of [6, 14, 22]) K.post(15.6, z, 3.8);
      K.wall(-14, 14, 14, 'z', 3.6, 3.4); K.wall(-19, 22, 10, 'x', 3.6);
      K.round(5, 8, 1.3, 7); K.round(-4, 24, 1.1, 6); K.b(0, 0, 7, 2, 1.4); K.b(8, 22, 5, 1.2, 1.4); K.b(-24, 5, 3, 3, 1.4); K.b(-8, 33, 3, 2, 1.4);
      K.poi('Courtyard', 0, 5); K.poi('Walk roof', 19, 14, 3.8); K.poi('Under the walk', 21, 6);
    } });

  // SHORT TO MID
  map('v3_market', '3v3', { name: 'Market Alley', outline: box(48, 72, 2, { ew: [16, 3] }), spawn: 5,
    desc: 'Market Alley: short to mid range. Narrow lanes of shops and stalls full of corners.',
    draw: K => {
      K.room(16, 9, 8, 9, { h: 3.8, doors: 'NSW' }); K.room(-15, 22, 9, 8, { h: 3.8, doors: 'ESW' });
      K.wall(-7, 11, 9, 'z', 3.6); K.wall(8, 24, 8, 'x', 3.6); K.wall(-19, 6, 7, 'x', 3.6);
      K.b(0, 0, 6, 5, 3); K.b(3.5, 13, 3, 1.6, 1.2); K.b(-2.5, 20, 3, 1.6, 1.2); K.b(10, 17, 1.6, 3, 1.2); K.b(20, 22, 2, 3, 1.4); K.b(7, -7, 1.6, 3, 1.2);
      K.b(0, 13, 6, 2.4, 3.9, 3.4); K.b(-12, 3, 4, 2.4, 3.9, 3.4);   // awnings
      K.poi('Square', 0, 6); K.poi('East shops', 21, 0); K.poi('West shops', -20, 13);
    } });
  map('v3_garden', '3v3', { name: 'Garden Court', outline: box(50, 66, 7, { ew: [18, 4] }), spawn: 5, levels: 2,
    desc: 'Garden Court: short to mid range. A courtyard with corner pavilions, hedges, rocks and plenty of angles.',
    draw: K => {
      K.room(16, 17, 8, 9, { h: 3.8, doors: 'SWN' }); K.ramp(16, 29.4, 'S', 3.8, 7.5, 3.2);
      K.room(-17, 18, 8, 8, { h: 3.6, doors: 'SEN' });
      K.one(0, 0, 5, 5, 1.2); K.one(0, 0, 1.6, 1.6, 5.5, 1.2);   // the tree
      K.b(7, 7, 6, 1.2, 1.4); K.b(-9, 6, 1.2, 6, 1.4); K.b(-5, 16, 6, 1.2, 1.4); K.b(4, 21, 2.4, 2.4, 2.4); K.b(19, 2, 2, 3, 2.4); K.b(-21, 2, 3, 2, 1.4); K.b(9, -14, 1.6, 1.6, 2.8);
      K.poi('Under the tree', 0, 5); K.poi('Pavilion roof', 16, 17, 3.8); K.poi('West garden', -17, -2);
    } });
  map('v3_biolab', '3v3', { name: 'Biolab', outline: box(46, 68, 3, { ew: [18, 3] }), spawn: 5,
    desc: 'Biolab: short to mid range. Linked lab rooms, crossing corridors and specimen tanks.',
    draw: K => {
      K.wall(-12, 8, 22, 'x', 4, 3.4); K.wall(12, 18, 22, 'x', 4, 3.4);
      K.wall(8, 6, 12, 'z', 4, 3.4); K.wall(-8, 20, 12, 'z', 4);
      K.wall(15, 27, 10, 'z', 4, 3.4);
      for (const [x, z] of [[0, 14], [-15, 17], [16, 7], [-17, 1], [3, 24]]) K.round(x, z, 1.1, 3.4);
      K.b(0, 0, 4.5, 3, 1.4); K.b(-3, 8, 0.9, 4, 2.4); K.b(19, 23, 3, 2, 1.4); K.b(-16, 27, 4, 1.4, 1.4);
      K.poi('Central lab', 0, 4); K.poi('East lab', 19, 0); K.poi('West lab', -15, 12);
    } });
  map('v3_temple', '3v3', { name: 'Temple', outline: box(46, 66, 4, { ew: [16, 4] }), spawn: 5, levels: 2,
    desc: 'Temple: short to mid range. A tight hall of pillars round a stepped shrine, built for three against three.',
    draw: K => {
      K.one(0, 0, 10, 8, 1.5); K.ramp(0, 7, 'S', 1.5, 3, 5); K.ramp(8.6, 0, 'W', 1.5, 3.6, 4); K.b(0, 0.7, 3.4, 1, 4, 1.5);
      for (const x of [-9, 9]) for (const z of [7, 13, 19]) K.b(x, z, 1.6, 1.6, 6);
      K.wall(-16, 9, 14, 'x', 4, 3.4); K.wall(16, 22, 12, 'x', 4, 3.4); K.wall(15, 11, 8, 'z', 4);
      K.b(0, 16, 5, 1.6, 1.4); K.b(-17, 21, 2.4, 2.4, 2.4); K.b(19, 4, 2, 2, 1.4); K.b(-3, 24, 2, 2, 1.4);
      K.poi('Shrine', 3, -1.5, 1.5); K.poi('East aisle', 19, -4); K.poi('West aisle', -17, 4);
    } });
  map('v3_icecavern', '3v3', { name: 'Ice Cavern', spawn: 5, screen: 8,
    outline: turned([[24, -6], [20, 4], [25, 13], [22, 22], [14, 27], [16, 35], [9, 38], [-10, 38], [-13, 31], [-22, 28], [-19, 18], [-25, 10], [-21, 0]]),
    desc: 'Ice Cavern: short to mid range. A winding cave of ice walls and boulders.',
    draw: K => {
      K.b(-7, 9, 12, 3, 5, 0, 0.55); K.b(11, 17, 10, 2.6, 5, 0, -0.7); K.b(0, 0, 5, 5, 4, 0, Math.PI / 4);
      K.b(-14, 19, 4, 4, 3.4, 0, 0.3); K.b(2, 22, 3.4, 3, 2.6, 0, -0.4); K.b(15, 4, 3, 5, 3.4, 0, 0.25); K.b(-17, -3, 2.4, 2.4, 1.4, 0, 0.8);
      K.b(7, 8, 2, 2, 1.4, 0, 0.4); K.b(-4, 29, 3, 2, 1.4, 0, 0.2); K.b(19, 19, 1.6, 1.6, 6); K.b(-9, -14, 1.4, 1.4, 6);
      K.poi('Middle passage', 0, 6); K.poi('East tunnel', 20, 0); K.poi('West tunnel', -19, 8);
    } });

  // SHORT RANGE
  map('v3_warehouse', '3v3', { name: 'Warehouse', outline: box(44, 60, 4, { ew: [16, 3] }), spawn: 5, levels: 2,
    desc: 'Warehouse: short range. A packed storehouse of racks and crates with a gallery down each side.',
    draw: K => {
      K.room(0, 0, 8, 8, { h: 3.6, roof: false });
      K.deck(19, 0, 5, 18, 3.5); K.ramp(19, 16, 'S', 3.5, 7, 4); K.post(16.8, -5, 3.5); K.post(16.8, 5, 3.5);
      K.b(9, 10, 1.4, 9, 3); K.b(13, 19, 7, 1.4, 3); K.b(-3, 10, 3, 3, 1.4); K.b(-12, 14, 2.6, 2.6, 2.6); K.b(-9, 2, 3, 2, 1.4); K.b(2, 17, 6, 1.4, 3);
      K.b(-17, 21, 4, 2, 2.6); K.b(11, -2, 2, 2, 1.4); K.b(-6, 23, 2, 2, 1.4); K.b(-14.6, 14, 2.4, 2.6, 1.4);
      K.poi('Office', 0, 0); K.poi('Gallery', 19, 0, 3.5); K.poi('West racks', -17, 3);
    } });
  map('v3_sublevel', '3v3', { name: 'Sublevel', outline: box(46, 58, 8, { ns: [18, 0.01] }), spawn: 5, levels: 2,
    desc: 'Sublevel: short range. A basement of low walls and containers with catwalks above two sides.',
    draw: K => {
      K.deck(-18, 0, 5, 20, 3.5); K.ramp(-18, 17, 'S', 3.5, 7, 3.8); K.deck(-12, 0, 7, 3.4, 3.5); K.post(-9, 1.4, 3.5); K.post(-15.8, -8, 3.5); K.post(-15.8, 8, 3.5);
      K.wall(0, 8, 14, 'x', 3.4, 3.4); K.wall(11, 4, 9, 'z', 3.4); K.wall(14, 15, 11, 'x', 3.4, 3.4); K.wall(-9, 16, 8, 'z', 3.4);
      K.b(0, 0, 4, 4, 2.6); K.b(5, 15, 2.6, 2.6, 2.6); K.b(-3, 17, 2, 3, 1.4); K.b(17, 6, 3, 2, 1.4); K.b(-14, 22, 4, 2, 2.4); K.b(12, 21, 2, 2, 1.4); K.b(6, -3, 2, 2, 1.4);
      K.poi('Middle room', 0, 4); K.poi('Catwalk', -18, 0, 3.5); K.poi('East corridor', 17, 0);
    } });
  map('v3_metro', '3v3', { name: 'Metro', outline: box(46, 64, 8), spawn: 5,
    desc: 'Metro: short range. A station with two stopped carriages you can walk through, pillars and kiosks.',
    draw: K => {
      K.room(12, 6, 4.4, 17, { h: 3.4, doors: 'NSEW' });         // a carriage
      for (const z of [4, 11, 18]) K.b(4.5, z, 1.2, 1.2, 5);
      K.room(-14, 17, 7, 6, { h: 3.4, doors: 'SE', roof: false });
      K.b(0, 0, 3, 5, 2.6); K.b(-4, 22, 5, 1.4, 1.4); K.b(-12, 5, 2, 5, 1.4); K.b(-19, 8, 2.4, 2.4, 2.6); K.b(19, 19, 3, 2, 2.4); K.b(-2, 12, 2.4, 1.2, 1.4); K.b(11, 22, 5, 1.2, 3);
      K.poi('Platform', 0, 7); K.poi('East track side', 19, 0); K.poi('In the carriage', 12, 6);
    } });

  // ═════════════════════════════════════════════ THE SIX CONCEPTS ═════════════════════════════════════════════
  map('dockyard', '10v10', { name: 'Dockyard', outline: box(100, 150, 6, { ew: [56, 5] }), spawn: 12, screen: 11, levels: 2,
    desc: 'Dockyard: a three-lane industrial harbor with walk-through warehouses, container yards and a central crane.',
    draw: K => {
      for (const x of [19, -19]) { K.room(x, 38, 16, 22, { h: 5, doors: 'NSEW' }); K.b(x, 38, 1.4, 8, 3); }   // three blocks along, two across
      K.ramp(19, 59.6, 'S', 5, 10, 4.5);
      K.b(22, 5, 4, 11, 3); K.b(15, -6, 4, 9, 3); K.b(15, -7, 4, 4, 6, 3); K.ramp(22, 17.1, 'S', 3, 6, 3.6);   // the container yards
      for (const x of [-7, 7]) for (const z of [7]) K.b(x, z, 1.6, 1.6, 12);                                   // the crane's legs
      K.b(0, 7, 15.6, 1.6, 13.4, 12); K.one(0, 0, 2, 15.6, 13.4, 12); K.one(0, 0, 4, 8, 6.4, 3.8);            // gantry and the hanging container
      K.b(0, 22, 7, 3, 3); K.b(-5, 50, 3, 7, 3); K.b(6, 62, 5, 2.4, 1.4);
      K.b(38, 14, 4, 10, 3); K.b(41, 40, 8, 4, 3); K.b(34, 56, 4, 8, 3); K.b(44, -4, 4, 4, 1.4); K.b(36, 28, 3, 3, 1.4); K.b(33, -26, 4, 6, 3);
      K.b(-40, 62, 7, 3, 1.4); K.b(-12, 23, 3, 3, 1.4);
      K.poi('Crane', 0, 0); K.poi('Warehouse roof', 19, 38, 5); K.poi('Outer lane', 44, 20); K.poi('Containers', 22, 8, 3);
    } });
  map('summit', '10v10', { name: 'Summit', outline: box(100, 148, 10), spawn: 12, screen: 12, levels: 3,
    floors: [[-44, 44, 40, 74], [-22, 22, -17, 17], [-5, 5, 17, 40], [30, 46, -40, 40], [22, 30, -4, 4]],
    desc: 'Summit: a mountain research base on cliffs: an indoor facility in the middle, bridges, ledges and a long drop.',
    draw: K => {
      K.room(0, 0, 28, 20, { h: 5, doors: 'NSEW' }); K.wall(7, 0, 12, 'z', 4.5, 3.4); K.b(0, 4, 5, 1.4, 1.4);
      K.ramp(18, 15, 'S', 5, 10, 3.6); K.deck(16.2, 2.6, 4, 5, 5);   // up onto the facility roof
      K.one(0, 0, 8, 8, 8.5, 8);  K.b(3.6, 3.6, 0.8, 0.8, 8, 5); K.b(-3.6, 3.6, 0.8, 0.8, 8, 5);               // the dome's deck
      K.steps(9, 0, 'W', 5, 8.5, 5, 3);
      K.deck(38, 0, 10, 16, 4.5); K.ramp(38, 17, 'S', 4.5, 9, 4.5); for (const z of [-7, 7]) K.post(33.8, z, 4.5);   // the ledge lookouts
      K.room(22, 52, 12, 10, { h: 4.5, doors: 'SWE' }); K.ramp(33, 66, 'S', 4.5, 9, 3.6); K.deck(30.6, 54.4, 4.8, 5.2, 4.5);
      K.room(-24, 50, 14, 11, { h: 4.5, doors: 'SEW' });
      K.round(-37, 66, 3, 12);                                    // the mast
      K.b(0, 28, 2.4, 2.4, 1.4); K.b(6, 47, 5, 2, 2.6); K.b(-8, 44, 3, 3, 1.4); K.b(43, 30, 3, 3, 2.6); K.b(34, -30, 4, 2, 1.4); K.b(14, 12.5, 2, 2, 1.4);
      K.poi('Facility', 0, -7.5); K.poi('Facility roof', -10, 0, 5); K.poi('Dome', 0, 0, 8.5); K.poi('East ledge', 38, -28); K.poi('Lookout', 38, 0, 4.5);
    } });
  map('neon_core', '10v10 5v5', { name: 'Neon Core', outline: box(72, 108, 4, { ew: [40, 5] }), spawn: 10, screen: 10, levels: 2,
    desc: 'Neon Core: a close to mid range cyber city block: tight corners, walk-through buildings and linked rooftops.',
    draw: K => {
      K.room(18, 13, 13, 14, { h: 4.5, doors: 'NSEW' }); K.b(18, 13, 1.4, 6, 2.4);
      K.room(-19, 31, 12, 12, { h: 4.5, doors: 'NSE' });
      K.room(14, 34, 9, 9, { h: 4.5, doors: 'SWN' });
      K.ramp(31, 29.5, 'S', 4.5, 9, 4); K.deck(27.2, 17, 5, 7, 4.5);      // up to the east roofs
      K.ramp(-31, 17, 'N', 4.5, 8, 4); K.deck(-28.6, 28, 6.8, 6, 4.5);
      K.deck(0, 13, 23, 3.2, 4.5);                                  // the bridge over the street
      K.deck(15.5, 25, 3.2, 10, 4.5);
      K.wall(-7, 4, 10, 'z', 4, 3.4); K.wall(-18, 17, 12, 'x', 4, 3.4); K.wall(4, 25, 9, 'x', 3.6); K.wall(28, 38, 10, 'z', 3.6);
      K.b(0, 0, 6, 6, 1.4); K.b(0, 0, 2.4, 2.4, 4, 1.4); K.b(-6, 37, 3, 2, 1.4); K.b(31, 3, 3, 4, 2.6); K.b(-29, 4, 4, 3, 1.4); K.b(5, 45, 4, 1.4, 1.4); K.b(-16, 46, 5, 1.4, 3);
      K.poi('Plaza', 0, 7); K.poi('Street bridge', 0, 13, 4.5); K.poi('East roofs', 21, 9, 4.5); K.poi('West alley', -32, -8);
    } });
  map('ruins', '10v10', { name: 'Ruins', outline: cross(96, 138, 60, 52, 8), spawn: 12, screen: 11, levels: 2,
    desc: 'Ruins: an open jungle temple: a raised sanctuary in a ringed court, broken arches and wide flanking wings.',
    draw: K => {
      K.one(0, 0, 18, 14, 2.5); K.ramp(0, 13, 'S', 2.5, 6, 7); K.ramp(15, 0, 'W', 2.5, 6, 6);
      K.arch(0, 4.5, 'x', 8, 7.5); K.b(7.6, 5.8, 1.6, 1.6, 6.5);
      K.ring(24, 3.2, 20, [0, 4, 5, 6, 10, 14, 15, 16], 1.4);
      K.arch(38, 8, 'z', 9, 6); K.arch(-14, 37, 'x', 9, 6); K.arch(15, 50, 'x', 8, 5);
      K.deck(-37, 0, 10, 18, 4); K.ramp(-37, 17, 'S', 4, 8, 4.5); for (const z of [-8, 8]) K.post(-32.8, z, 4);
      K.wall(30, 20, 12, 'x', 3.6, 3.4); K.wall(-24, 49, 14, 'x', 3, 0); K.wall(24, 36, 10, 'z', 3);
      K.b(-8, 30, 5, 2, 1.4); K.b(10, 31, 2, 2, 3); K.b(42, -14, 3, 3, 1.4); K.b(-41, 21, 3, 4, 2.6); K.b(0, 47, 6, 1.6, 1.4); K.b(-5, 59, 2, 2, 5); K.b(33, 6, 3, 2, 1.4); K.b(22, 60, 4, 3, 2.6);
      K.poi('Sanctuary', 5, -3, 2.5); K.poi('Court', 0, 19); K.poi('East wing', 42, 4); K.poi('West gallery', -37, 0, 4);
    } });
  map('orbital', '5v5', { name: 'Orbital', outline: oval(76, 86, 24), spawn: 5, screen: 10, levels: 2,
    desc: 'Orbital: a compact space station: a ring of bays around the reactor column, with a catwalk above.',
    draw: K => {
      K.round(0, 0, 4, 12);
      K.deck(0, 13, 30, 3.6, 4); K.deck(13.2, 0, 3.6, 22.4, 4); K.ramp(23, 0, 'W', 4, 8.2, 3.8);   // the catwalk square
      for (const x of [-9, 9]) K.post(x, 14.4, 4);
      K.b(25, 14, 10, 1.2, 4, 0, -0.5); K.b(-25, 14, 10, 1.2, 4, 0, 0.5);                           // the walls between the bays
      K.b(30, 4, 1.2, 5, 4); K.b(14, 28, 1.2, 8, 4); K.b(-14, 28, 1.2, 8, 4);
      K.b(5, 23, 3, 2, 1.4); K.b(-22, 5, 2.4, 3, 2.6); K.b(22, 23, 2.4, 2.4, 1.4); K.b(-6, 8, 2, 2, 1.4); K.b(0, 22, 4, 1.4, 2.6);
      K.poi('Reactor floor', 8, 0); K.poi('Catwalk', 0, 13, 4); K.poi('Outer bay', 30, -8);
    } });
  map('wasteland', '10v10', { name: 'Wasteland', spawn: 14, screen: 12, levels: 2, wall: 10,
    outline: turned([[62, -20], [66, 6], [56, 22], [64, 44], [50, 58], [48, 76], [30, 86], [22, 92], [-22, 92], [-34, 80], [-54, 72], [-50, 52], [-66, 36], [-58, 14]]),
    desc: 'Wasteland: a large desert outpost with long sightlines: a great rock arch, shanty outposts and natural cover.',
    draw: K => {
      K.b(15, 0, 7, 8, 12, 0, 0.25); K.b(10, 0, 4, 6, 12, 8, 0.25); K.one(0, 0, 18, 5, 14, 11);       // the arch
      K.room(36, 28, 12, 10, { h: 4.5, doors: 'SWNE' }); K.ramp(36, 42.4, 'S', 4.5, 9, 4);
      K.room(-34, 40, 10, 10, { h: 4.2, doors: 'SEN' });
      K.room(-42, 6, 11, 12, { h: 4.5, doors: 'NSE' }); K.ramp(-42, 21.4, 'S', 4.5, 9, 4);
      K.deck(26, -6, 8, 8, 6); K.steps(26, -17.5, 'N', 0, 6, 7.5, 3.4); for (const [x, z] of [[22.4, -9.6], [29.6, -9.6], [22.4, -2.4], [29.6, -2.4]]) K.post(x, z, 6);   // the radio tower's deck
      K.b(26, -6, 1.4, 1.4, 20, 6);
      K.b(0, 36, 8, 4, 3, 0, 0.35); K.b(12, 54, 5, 5, 2.6, 0, -0.5); K.b(-14, 62, 9, 3, 3, 0, 0.2); K.b(48, 8, 4, 8, 3.4, 0, 0.6);
      K.b(-16, 22, 4, 4, 1.4, 0, 0.8); K.b(22, 18, 3, 3, 1.4); K.b(38, 62, 6, 3, 2.6, 0, -0.3); K.b(-48, 56, 4, 4, 3.4, 0, 0.5); K.b(54, 34, 3, 3, 1.4);
      K.b(-24, -6, 5, 3, 2.6, 0, -0.4); K.b(2, 72, 6, 2, 1.4); K.b(-5, 12, 3, 2, 1.4);
      K.poi('Under the arch', 0, 7); K.poi('Tower deck', 26, -6, 6); K.poi('Outpost roof', 36, 28, 4.5); K.poi('East flats', 52, -10);
    } });

  // ── names, rotation ──
  const baseLabel = mapCardLabel;
  mapCardLabel = id => LABELS[id] || baseLabel(id);
  THREE_NEW_MAP_IDS.push(...THREE_V);
  BIG_NEW_MAP_IDS.push(...TEN_V);
  // 5v5 also plays the three small maps built earlier from the same sheets (Zen Garden, Shipbreak, Reactor)
  const small = V1_MAP_IDS.filter(id => MAP_GROUPS[id]);
  for (const id of small) { NEW_MAP_IDS.push(id); ARCHIVED_MAP_IDS.delete(id); }
  FIVE_NEW_MAP_IDS.push(...small, ...FIVE_V);
  window.PVP_GRID_PACK = { three: THREE_V, five: FIVE_NEW_MAP_IDS, ten: TEN_V, labels: LABELS };
})();
