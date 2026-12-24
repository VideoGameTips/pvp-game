// GRID PACK: DOCKYARD, SUMMIT, RUINS and WASTELAND, four white grid maps for 10v10.
// Every map is point-symmetric: a layout draws one side and the kit turns it half a circle for the other. x runs across, z from
// spawn to spawn. The sheets' rule holds: the longer the sightlines, the less cover.
(() => {
  'use strict';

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
  // ── one map ──
  // spec: name, w, l (or outline), spawn (half width), floors (rectangles [x0,x1,z0,z1] instead of a solid floor: the rest is a drop),
  // wall (height), screen (distance of the spawn screen in front of the pads), desc, zh, draw(kit)
  function map(id, spec) {
    addMap(id, { name: spec.name, desc: spec.desc, sky: 0xc4d6e5, grid: 'concept', pools: [BIG_NEW_MAP_IDS] }, () => layOut(id, spec));
  }
  function layOut(id, spec) {
    const group = MAP_GROUPS[id], outline = spec.outline;
    const hx = Math.max(...outline.map(p => Math.abs(p[0]))), hz = Math.max(...outline.map(p => Math.abs(p[1])));
    setMapBounds(id, hx * 2, hz * 2);
    const K = layoutTools(id, 3.4), raw = K.one;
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

    spec.draw(K);

    // the pads at each end, and a screen in front of each so nobody is shot from the other one
    const tab = spec.tab || 0, sw = spec.spawn, padZ = hz - 2.4, screenZ = hz - tab - (tab ? 3 : (spec.screen || 7));
    MAP_SPAWNS[id] = { ally: { x0: -sw, x1: sw, z0: padZ - 0.7, z1: padZ + 0.7 }, enemy: { x0: -sw, x1: sw, z0: -padZ - 0.7, z1: -padZ + 0.7 } };
    K.b(0, screenZ, sw * 2 + (spec.screenPad || 3.5), 1.2, 5.8);

    _gridDress(id, CONCEPT_WHITE);
    for (const m of group.children) if (m.isMesh && m.visible) m.castShadow = m.receiveShadow = true;
  }

  // ═════════════════════════════════════════════ THE FOUR MAPS ═════════════════════════════════════════════
  map('dockyard', { name: 'Dockyard', outline: box(100, 150, 6, { ew: [56, 5] }), spawn: 12, screen: 11,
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
  map('summit', { name: 'Summit', outline: box(100, 148, 10), spawn: 12, screen: 12,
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
  map('ruins', { name: 'Ruins', outline: cross(96, 138, 60, 52, 8), spawn: 12, screen: 11,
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
  map('wasteland', { name: 'Wasteland', spawn: 14, screen: 12, wall: 10,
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

})();
