// ⛰️ HILL COUNTRY: the second Vastlands, for King of the Hill. Just as large, but gentler: low rounded hills dropped at
// random, no central valley. Hamlets with their fields, woods, earth tracks from one to the next; ground vehicles all over it,
// two helicopters, no planes. The land is seeded, so everybody sees the same country.
(() => {
  'use strict';
  const ID = 'hill_country', HX = 560, HZ = 640, CELL = 8, PI = Math.PI;      // (Vastlands' size)
  const NX = HX * 2 / CELL + 1, NZ = HZ * 2 / CELL + 1;

  let H = null, PADS = null, PARKS = null;               // the land's heights, where the vehicles wait and the parks they wait in: worked out when the map is built
  function* shapeLand() {
    const r = seeded(2026);

    // ── the hills: one somewhere in every 112 m square (so none of it is left bare and flat), and some more anywhere ──
    const HILLS = [];
    const hill = (x, z) => { const rad = 34 + r() * 52; HILLS.push([x, z, rad, Math.min(3 + r() * r() * 15 + r() * 4, rad * .28)]); };
    for (let x = -HX; x < HX; x += 112) for (let z = -HZ; z < HZ; z += 107) hill(x + r() * 112, z + r() * 107);
    for (let i = 0; i < 60; i++) hill((r() * 2 - 1) * HX, (r() * 2 - 1) * HZ);

    // ── where the vehicles wait: a park somewhere in every part of the map, on levelled ground ──
    PARKS = []; PADS = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) PARKS.push([-420 + i * 280 + (r() - .5) * 130, -480 + j * 240 + (r() - .5) * 120]);
    const LOADS = [['jeep', 'bike'], ['tank', 'jeep'], ['hatch', 'bike'], ['jeep', 'jeep'], ['tank', 'bike'], ['howitzer', 'jeep'], ['aagun', 'hatch'], ['mgnest', 'bike'], ['cannon', 'jeep'], ['tank', 'hatch']];
    PARKS.forEach(([x, z], i) => LOADS[i % LOADS.length].forEach((kind, k) => PADS.push([kind, x + (k ? 7 : -7), z, r() * PI * 2])));
    for (const i of [6, 13]) PADS.push(['heli', PARKS[i][0], PARKS[i][1] + 12, r() * PI * 2]);      // (the only two things that fly)

    // ── the land, worked out once on a grid; feet and the drawn mesh use the same triangles ──
    H = new Float32Array(NX * NZ);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      if (!i && j % 40 === 39) yield .5 * j / NZ;
      const x = i * CELL - HX, z = j * CELL - HZ;
      let h = 0;
      for (const [hx, hz, rad, high] of HILLS) {
        const d = Math.hypot(x - hx, z - hz) / rad;
        if (d < 1) h = Math.hypot(h, high * (1 - d * d) ** 2);                  // (hills that meet join, without piling up)
      }
      h += .7 * (1 + Math.sin(x * .061 + z * .023) * Math.sin(z * .057 - x * .019));
      H[j * NX + i] = h;
    }
    yield .5;
    for (const [px, pz] of PARKS) {
      const at = (Math.round((pz + HZ) / CELL)) * NX + Math.round((px + HX) / CELL), level = H[at];
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
        const k = j * NX + i, keep = softStep(18, 46, Math.hypot(i * CELL - HX - px, j * CELL - HZ - pz));
        if (keep < 1) H[k] = level + (H[k] - level) * keep;
      }
    }
  }
  function height(x, z) {
    const fx = Math.max(0, Math.min(NX - 1.001, (x + HX) / CELL)), fz = Math.max(0, Math.min(NZ - 1.001, (z + HZ) / CELL));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, a = j * NX + i, b = a + 1, c = a + NX, d = c + 1;
    return u + v <= 1 ? H[a] + (H[b] - H[a]) * u + (H[c] - H[a]) * v : H[d] + (H[c] - H[d]) * (1 - u) + (H[b] - H[d]) * (1 - v);
  }

  // The country goes on past the edge of the map, higher towards the horizon. (Only to look at: nobody gets there.)
  const EDGE = 40;                                        // so far out it is still drawn as finely as the map
  const inside = (x, z) => x >= -HX && x <= HX && z >= -HZ && z <= HZ;
  function beyond(x, z) {
    if (inside(x, z)) return height(x, z);
    const cx = Math.max(-HX, Math.min(HX, x)), cz = Math.max(-HZ, Math.min(HZ, z)), off = Math.hypot(x - cx, z - cz);
    const low = 2.5 + 3 * landNoise(x / 160, z / 160) + Math.max(0, landWaves(x / 330, z / 330) + .42) * 175 * softStep(EDGE, 700, off), t = softStep(0, EDGE, off);
    return height(cx, cz) * (1 - t) + low * t;
  }

  // ── what the ground looks like ──
  const MEADOW = [.35, .50, .19], DRY = [.60, .57, .27], WOOD = [.20, .31, .14], EARTH = [.47, .37, .24];
  const mix = (a, b, t) => t <= 0 ? a : t >= 1 ? b : [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  let shade = null;                                       // for every point of the land: how much of a wood stands over it
  const under = (x, z) => { const i = Math.round((x + HX) / CELL), j = Math.round((z + HZ) / CELL); return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : shade[j * NX + i]; };
  const slopeAt = (x, z) => Math.hypot(height(x + 4, z) - height(x - 4, z), height(x, z + 4) - height(x, z - 4)) / 8;
  const dryness = (x, z) => softStep(-.12, .42, landWaves(x / 190, z / 190) + .5 * landNoise(x / 47, z / 47));      // (hay on one hillside, green grass on the next)
  function paintLand(c, x, z) {
    const fine = landNoise(x / 13, z / 13);
    let is = mix(MEADOW, DRY, dryness(x, z) + fine * .1); if (inside(x, z)) is = mix(mix(is, WOOD, under(x, z) * .85), EARTH, .7 * softStep(.38, .56, slopeAt(x, z) + fine * .08));
    c.setRGB(is[0], is[1], is[2]);
  }

  // ── what stands on it: worked out with the walls you bump into, drawn when they are all there ──
  const L = {}, TREES = [], ROCKS = [];
  let TRACKS = [], YARDS = [], FIELDS = [], HOUSES = [], beaten = null;
  const onTrack = (x, z) => beaten.has(Math.floor(x / 5) + ',' + Math.floor(z / 5));
  const inField = (x, z, more = 0) => FIELDS.find(f => Math.abs(x - f.x) < f.w / 2 + more && Math.abs(z - f.z) < f.d / 2 + more);
  // From every hamlet and every park of vehicles a track to the nearest other one, until all hang together; and some more, so that there is a way round.
  function layOutTracks(places) {
    const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), joined = [places[0]], loose = places.slice(1), ways = [];
    while (loose.length) {
      let best = null; for (const a of joined) for (const b of loose) if (!best || far(a, b) < best[2]) best = [a, b, far(a, b)];
      ways.push(best); joined.push(best[1]); loose.splice(loose.indexOf(best[1]), 1);
    }
    for (const a of places) { const b = places.filter(q => q !== a && !ways.some(w => w.includes(a) && w.includes(q))).sort((p, q) => far(a, p) - far(a, q))[0]; if (b && far(a, b) < 190) ways.push([a, b, far(a, b)]); }
    // between two places the track looks for the low ground: at each halfway point it moves to whichever side is lower
    const bend = (a, b, n) => {
      if (!n) return [];
      const dx = b[0] - a[0], dz = b[1] - a[1]; let mid = null, least = Infinity;
      for (let k = -3; k <= 3; k++) { const x = (a[0] + b[0]) / 2 - dz * k * .07, z = (a[1] + b[1]) / 2 + dx * k * .07, cost = height(x, z) + Math.abs(k) * .5 + 1.6 * landNoise(x / 31, z / 31); if (cost < least) { least = cost; mid = [x, z]; } }
      return [...bend(a, mid, n - 1), mid, ...bend(mid, b, n - 1)];
    };
    TRACKS = ways.map(([a, b]) => softLine([a.slice(0, 2), ...bend(a, b, 3), b.slice(0, 2)], 1.8))      // (close together: the land under it has corners)
     .filter(line => line.length > 3);
    beaten = new Set(); for (const line of TRACKS) for (const [x, z] of line) for (const dx of [-3, 0, 3]) for (const dz of [-3, 0, 3]) beaten.add(Math.floor((x + dx) / 5) + ',' + Math.floor((z + dz) / 5));
  }

  // A house with a doorway at both ends: four walls and a roof to bump into; plaster, stone foot, windows, a pitched roof and a chimney to look at.
  const PLASTER = [0xeee2c6, 0xe0bd8c, 0xd8d2c6, 0xcf9a78], TILES = [0x9c4a34, 0x7d4133, 0x6b5a4c, 0xa85f3c], BEAM = 0x5b4330, STONE = 0x8d867a, PANE = 0x2c3946, FRAME = 0xf2ede0;
  function house(x, z, w, d, q) {
    const g = height(x, z), t = .5, h = 3.6, wall = PLASTER[Math.floor(q() * 4)], tile = TILES[Math.floor(q() * 4)], box = (...b) => L.box.push(b), high = Math.min(3.1, w * .36);
    const hard = (cx, cz, sx, sz, top, base) => MAP_COLLIDERS[ID].push(new THREE.Box3(new THREE.Vector3(cx - sx / 2, base, cz - sz / 2), new THREE.Vector3(cx + sx / 2, top, cz + sz / 2)));
    const piece = (cx, cz, sx, sz) => {
      hard(cx, cz, sx, sz, g + h, g - 1.5); box(cx, g + h / 2 - .75, cz, sx, h + 1.5, sz, 0, 0, wall); box(cx, g - .5, cz, sx + .16, 2, sz + .16, 0, 0, STONE);
      const long = sx > sz ? sx : sz, along = sx > sz; if (long < 1.7) return;
      for (const off of long > 4 ? [-long * .25, long * .25] : [0]) {                              // a window in its frame, with a board under it, on both sides of the wall
        const at = (wide, up, deep, y, hex) => box(cx + (along ? off : 0), g + y, cz + (along ? 0 : off), along ? wide : t + deep, up, along ? t + deep : wide, 0, 0, hex);
        at(1.24, 1.34, .1, 1.95, FRAME); at(1, 1.1, .16, 1.95, PANE); at(.08, 1.1, .2, 1.95, FRAME); at(1.4, .12, .4, 1.24, BEAM);
      }
    };
    for (const s of [-1, 1]) {
      piece(x + s * w / 2, z, t, d);
      for (const k of [-1, 1]) piece(x + k * (w + 3) / 4, z + s * d / 2, (w - 3) / 2, t);
      const door = z + s * d / 2, over = Math.max(2.6, height(x, door) - g + 2.35);              // (how high the doorway is: on a slope its sill may lie higher than the middle of the house)
      if (over < h - .3) { hard(x, door, 3, t, g + h, g + over); box(x, g + (h + over) / 2, door, 3, h - over, t, 0, 0, wall); }
      box(x, g + Math.min(over, h - .1), door, 3.3, .2, t + .14, 0, 0, BEAM); for (const k of [-1, 1]) box(x + k * 1.5, g + over / 2 - .1, door, .2, over + .1, t + .14, 0, 0, BEAM);
      const run = w / 2 + .55, pitch = Math.atan2(high, w / 2);
      L.roof.push([x + s * run / 2, g + h + high - Math.tan(pitch) * run / 2 + .12, z, run / Math.cos(pitch) + .1, .2, d + 1.3, 0, -s * pitch, tile]);
    }
    hard(x, z, w + .6, d + .6, g + h + .35, g + h); L.gable.push([x, g + h, z, w + .1, high, d - .02, 0, 0, wall]);
    box(x + w * .2, g + h + high * .75, z + d * .24, .75, high + .5, .75, 0, 0, 0x8a5a48); box(x + w * .2, g + h + high * 1.25 + .3, z + d * .24, .92, .16, .92, 0, 0, STONE);
    HOUSES.push([x, z, w / 2 + .3, d / 2 + .3]);
  }
  // A field beside the hamlet, corn or vegetables in rows, with a low fence along two of its sides and bales on the stubble.
  function field(solid, x, z, w, d, q) {
    const kind = q() < .62 ? 'corn' : q() < .5 ? 'greens' : 'stubble'; FIELDS.push({ x, z, w, d, kind });
    const post = (px, pz) => L.box.push([px, height(px, pz) + .45, pz, .16, 1.3, .16, 0, 0, BEAM]);
    const fence = (ax, az, bx, bz) => {
      const n = Math.round(Math.hypot(bx - ax, bz - az) / 3), at = i => [ax + (bx - ax) * i / n, az + (bz - az) * i / n];
      for (let i = 0; i < n; i++) {
        const [x0, z0] = at(i), [x1, z1] = at(i + 1), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y0 = height(x0, z0), y1 = height(x1, z1); if (onTrack(cx, cz) || i === n >> 1) continue;      // (a gap to walk in by)
        const long = Math.hypot(x1 - x0, z1 - z0), flat = Math.abs(x1 - x0) > Math.abs(z1 - z0); post(x0, z0); post(x1, z1);
        for (const up of [.42, .86]) L.box.push([cx, (y0 + y1) / 2 + up, cz, Math.hypot(long, y1 - y0), .12, .07, flat ? 0 : -PI / 2, Math.atan2(y1 - y0, long), 0x7a5d42]);
        solid(null, cx, cz, flat ? long : .2, flat ? .2 : long, .72);                              // (you jump it, a car rolls over it)
      }
    };
    fence(x - w / 2 - 1, z - d / 2 - 1, x + w / 2 + 1, z - d / 2 - 1); fence(x - w / 2 - 1, z - d / 2 - 1, x - w / 2 - 1, z + d / 2 + 1);
    if (kind === 'stubble') for (let i = 0; i < 6; i++) { const bx = x + (q() - .5) * (w - 4), bz = z + (q() - .5) * (d - 4), turn = q() * PI; solid(null, bx, bz, 1.5, 1.5, 1.35); L.bale.push([bx, height(bx, bz) + .75, bz, 1.6, 1.5, 1.5, turn]); }
  }

  function* drawAll() {
    const group = MAP_GROUPS[ID], cube = new THREE.BoxGeometry(1, 1, 1), grain = (base, dark) => speckledTile(base, [[1500, [dark, 'rgba(255,255,255,.22)'], 4]], 61);
    terrainMesh(group, { X: HX + EDGE, Z: HZ + EDGE, cell: CELL, height: beyond, bright: .95, uneven: .1, bands: [[0, 0xffffff], [1, 0xffffff]], map: landTile(), paint: paintLand }); yield .62;
    drawBeyond(group); yield .68;
    layTracks(group, TRACKS, height, 4.6, { yards: YARDS, there: (x, z) => inField(x, z, 1) ? 0 : 1, squares: 0 }); yield .74;
    drawFields(group);
    drawCrowd(group, cube, inMetres(new THREE.MeshLambertMaterial({ map: grain('#f1f1f1', 'rgba(60,50,40,.13)') }), 3), L.box);
    drawCrowd(group, cube, inMetres(new THREE.MeshLambertMaterial({ map: paintedTexture(128, 128, g => { g.fillStyle = '#eee'; g.fillRect(0, 0, 128, 128); for (let row = 0; row < 4; row++) for (let i = -1; i < 4; i++) { const at = i * 32 + row % 2 * 16; g.fillStyle = `rgba(0,0,0,${.05 + landHash(i, row) * .16})`; g.fillRect(at, row * 32, 31, 32); g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(at, row * 32 + 28, 32, 4); g.fillRect(at + 30, row * 32, 2, 32); } }, 1) }), 1.6), L.roof);
    const gable = new THREE.BufferGeometry(); gable.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, .5, .5, 0, .5, 0, 1, .5, .5, 0, -.5, -.5, 0, -.5, 0, 1, -.5, -.5, 0, -.5, .5, 0, -.5, .5, 0, .5, -.5, 0, -.5, .5, 0, .5, -.5, 0, .5], 3)); gable.computeVertexNormals();
    drawCrowd(group, gable, new THREE.MeshLambertMaterial(), L.gable);
    drawCrowd(group, cube, laidStone(), L.wall);
    drawCrowd(group, new THREE.CylinderGeometry(.5, .5, 1, 14).rotateZ(PI / 2), new THREE.MeshLambertMaterial({ map: speckledTile('#c9a654', [[900, ['rgba(90,60,10,.28)', 'rgba(255,235,160,.3)'], 7]], 9) }), L.bale); yield .8;
    yield* plantProps(group, TREES, ROCKS, .9, 0);
    PVP_GRASS.grow(group, beyond, whatGrows);
    // the plain boxes are only there to bump into: what is not seen is not kept (the colliders are elsewhere)
    group.children = group.children.filter(o => { if (!o.isMesh || o.visible || o.isInstancedMesh || o.userData.mover) return true; o.parent = null; return false; });
  }
  // The rest of it, coarser, with woods on it. It begins under the rim of the fine part, so that no light comes through where they meet.
  function drawBeyond(group) {
    const STEP = 40, far = 1400, n = far * 2 / STEP + 1, pos = [], col = [], uv = [], idx = [], c = new THREE.Color(), out = (x, z) => Math.abs(x) > HX + EDGE || Math.abs(z) > HZ + EDGE;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i * STEP - far, z = j * STEP - far, woods = softStep(-.05, .2, landNoise(x / 120, z / 120)), light = .85 + landHash(i, j) * .12;
      pos.push(x, beyond(x, z) - (out(x, z) ? .3 : Math.abs(x) < HX + EDGE && Math.abs(z) < HZ + EDGE ? 6 : .8), z); uv.push(x / 9, z / 9);
      paintLand(c, x, z); const is = mix([c.r, c.g, c.b], WOOD, woods * .8); col.push(is[0] * light, is[1] * light, is[2] * light);
      if (woods > .5 && out(x, z) && Math.abs(x) + Math.abs(z) < 1900) for (let k = 0; k < 2; k++) { const tx = x + (landHash(i, j + k * 91) - .5) * 38, tz = z + (landHash(i + 57, j + k * 13) - .5) * 38; TREES.push([tx, beyond(tx, tz) - .4, tz, .9 + landHash(j, i + k) * .7, k ? 0 : 1]); }
      if (i < n - 1 && j < n - 1 && !(x >= -HX && x + STEP <= HX && z >= -HZ && z + STEP <= HZ)) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    }
    const geo = new THREE.BufferGeometry(); geo.setIndex(idx); for (const [name, list, size] of [['position', pos, 3], ['color', col, 3], ['uv', uv, 2]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: landTile() })); mesh.userData.themeDecor = true; group.add(mesh);
  }
  // all fields in one: rows, in the colour of what stands on them
  function drawFields(group) {
    const pos = [], col = [], uv = [], idx = [], INK = { corn: [.62, .46, .13], greens: [.24, .34, .12], stubble: [.62, .52, .27] };
    for (const { x, z, w, d, kind } of FIELDS) {
      const nx = Math.ceil(w / 3), nz = Math.ceil(d / 3), base = pos.length / 3;
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const px = x + (i / nx - .5) * w, pz = z + (j / nz - .5) * d; pos.push(px, height(px, pz) + .16, pz); col.push(...INK[kind]); uv.push(px / 3, pz / 3); if (i < nx && j < nz) { const a = base + j * (nx + 1) + i; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } }
    }
    const geo = new THREE.BufferGeometry(); geo.setIndex(idx); for (const [name, list, size] of [['position', pos, 3], ['color', col, 3], ['uv', uv, 2]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); geo.computeVertexNormals();
    const rows = paintedTexture(128, 128, g => { const r = seeded(4); g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 128, 128); for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(40,20,0,.38)'; g.fillRect(k * 32, 0, 12, 128); } paintSpecks(g, r, 128, 700, ['rgba(0,0,0,.16)', 'rgba(255,255,255,.3)'], 4); }, 1);
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: rows, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); mesh.userData.themeDecor = mesh.receiveShadow = true; group.add(mesh);
  }
  function whatGrows(x, z) {
    const { meadow, dry, daisies, poppies, corn } = PVP_GRASS.KINDS, f = inField(x, z);
    if (f) return f.kind === 'corn' ? [corn, 4.4, .95] : f.kind === 'stubble' ? [dry, .9, .2] : Math.abs(x / .75 % 1) < .5 ? [meadow, 3, .34] : null;      // (greens stand in rows)
    if (onTrack(x, z) || YARDS.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r * .8)) return null;
    const bloom = landNoise(x / 17 + 40, z / 17), thick = 1.15 + .6 * landNoise(x / 9, z / 9);
    return under(x, z) > .5 ? [meadow, .5, .3] : dryness(x, z) > .55 ? [dry, thick, .46] : bloom > .35 ? [bloom > .62 ? poppies : daisies, thick, .4] : [meadow, thick, .36];
  }

  sheetMap(ID, {
    spawn: 12, wall: 1200,
    outline: [[-HX, HZ], [HX, HZ], [HX, -HZ], [-HX, -HZ]],
    light: () => { mapAmbient.intensity = .58; mapSkyFill.intensity = .62; mapSkyFill.color.setHex(0xdcecff); mapSkyFill.groundColor.setHex(0x78885a); sun.intensity = 1.5; sun.color.setHex(0xfff0d4); },
    skin: onlyScenery, last: drawAll,
    draw: function* (K) {
      yield* shapeLand();
      const p = seeded(77), q = seeded(78);
      for (const kind of ['wall', 'box', 'roof', 'gable', 'bale']) L[kind] = [];
      for (const list of [TREES, ROCKS, FIELDS, HOUSES]) list.length = 0;                            // (it may have been built before)
      MAP_TERRAIN[ID] = (x, z) => height(x, z);
      Object.assign(MAP_TERRAIN[ID], { trees: TREES, rocks: ROCKS });                                 // (aircraft crash into these, nobody starts among them)
      // something solid standing on the ground: from just under the lowest ground it covers to `up` above the highest
      const solid = (kind, x, z, w, d, up, turn = 0) => {
        const { base, top } = onLand(K, height, x, z, w, d, up, turn, ID);
        if (kind) L[kind].push([x, (top + base) / 2, z, w, top - base, d, turn]);
        return top;
      };
      const taken = PARKS.map(([x, z]) => [x, z, 22]);
      const free = (x, z, rad) => !taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + rad);
      const room = (rad, keep = 0) => {
        for (let k = 0; k < 40; k++) {
          const x = (p() * 2 - 1) * (HX - 20 - keep), z = (p() * 2 - 1) * (HZ - 20 - keep);
          if (!free(x, z, rad)) continue;
          taken.push([x, z, rad]);
          return [x, z];
        }
        return null;
      };

      // hamlets: up to three houses round a yard, a field or two beside it
      const hamlets = [];
      for (let n = 0; n < 16; n++) {
        const at = room(26, 30); if (!at) continue;
        for (const [dx, dz] of [[-9, -6], [10, -2], [-2, 11]]) if (p() < .8) house(at[0] + dx, at[1] + dz, 7 + p() * 3, 7 + p() * 2, q);
        hamlets.push(at); K.mark('Hamlet', at[0], at[1], height(at[0], at[1]));
      }
      yield .52;
      YARDS = [...PARKS.map(([x, z]) => [x, z, 17]), ...hamlets.map(([x, z]) => [x, z, 15])];
      layOutTracks([...hamlets, ...PARKS]);
      for (const [x, z] of hamlets) {
        let made = 0;
        for (const turn of [0, 1, 2, 3].sort((a, b) => landHash(a, x | 0) - landHash(b, x | 0))) {
          const w = 20 + q() * 10, d = 16 + q() * 9, fx = x + [1, 0, -1, 0][turn] * (24 + w / 2), fz = z + [0, 1, 0, -1][turn] * (22 + d / 2);
          if (made > 1 || Math.abs(fx) > HX - 30 || Math.abs(fz) > HZ - 30 || [[0, 0], [-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]].some(([a, b]) => slopeAt(fx + a * w, fz + b * d) > .15) || !free(fx, fz, Math.max(w, d) / 2 - 26 * (Math.hypot(fx - x, fz - z) < 60 ? 1 : 0)) && taken.some(t => t[0] !== x && Math.hypot(t[0] - fx, t[1] - fz) < t[2] + w / 2)) continue;
          if (TRACKS.some(line => line.some(([tx, tz]) => Math.abs(tx - fx) < w / 2 + 2 && Math.abs(tz - fz) < d / 2 + 2))) continue;
          made++; field(solid, fx, fz, w, d, q); taken.push([fx, fz, Math.max(w, d) * .6]);
        }
      }
      yield .55;
      // cover: broken walls, boulders and woods, none of them on a track
      for (let n = 0; n < 70; n++) { const at = room(7); if (!at) continue; const size = 6 + p() * 7, up = 1.3 + p() * .9, turn = p() * PI; if (!onTrack(...at)) solid('wall', at[0], at[1], size, 1.2, up, turn); }
      const boulder = (x, z, w, up, turn, kind) => { solid(null, x, z, w * .85, w * .85, up); ROCKS.push([x, height(x, z) + up * .3, z, [boulderReach(w), up * .75, boulderReach(w)], kind, turn]); };
      const pebble = (x, z) => { const size = .16 + q() * q() * .4; if (!onTrack(x, z)) ROCKS.push([x, height(x, z) + size * .15, z, [size, size * .6, size * .85], 0, q() * 6]); };
      for (let n = 0; n < 220; n++) {
        const at = room(4); if (!at) continue;
        const w = 1.8 + p() * 3.6, up = .9 + p() * p() * 2.4, turn = Math.floor(p() * 4) * PI / 2; if (onTrack(...at)) continue;      // (square on: a turned box costs four, and every car looks through all of them)
        boulder(at[0], at[1], w, up, turn, up > 1.6 ? 0 : 1);
        for (let k = 0; k < 2; k++) { const a = q() * 6.28, far = w * .6 + .4 + q() * 2.5; pebble(at[0] + Math.cos(a) * far, at[1] + Math.sin(a) * far); }
      }
      yield .58;
      shade = new Float32Array(NX * NZ);
      const tree = (x, z, h, kind) => { if (onTrack(x, z) || inField(x, z, 2)) return; solid(null, x, z, .8, .8, h * .8); TREES.push([x, height(x, z) - .1, z, h / (kind === 2 ? 10.5 : 12.5), kind]); };
      for (let n = 0; n < 60; n++) {
        const at = room(18); if (!at) continue;
        const leafy = q() < .4, sort = () => q() < .15 ? (leafy ? 1 : 2) : leafy ? 2 : q() < .5 ? 0 : 1;
        for (let k = 0; k < 6; k++) { const a = p() * 2 * PI, far = Math.sqrt(p()) * 16, h = 6 + p() * 6; tree(at[0] + Math.cos(a) * far, at[1] + Math.sin(a) * far, h, sort()); p(); }
        for (let k = 0; k < 6; k++) { const a = q() * 2 * PI, far = Math.sqrt(q()) * 21; tree(at[0] + Math.cos(a) * far, at[1] + Math.sin(a) * far, 7 + q() * 6, sort()); }
        const ci = Math.round((at[0] + HX) / CELL), cj = Math.round((at[1] + HZ) / CELL);
        for (let j = Math.max(0, cj - 4); j <= Math.min(NZ - 1, cj + 4); j++) for (let i = Math.max(0, ci - 4); i <= Math.min(NX - 1, ci + 4); i++) shade[j * NX + i] = Math.max(shade[j * NX + i], 1 - softStep(14, 30, Math.hypot(i * CELL - HX - at[0], j * CELL - HZ - at[1])));
      }
      // single oaks where people go: beside the tracks and round the hamlets
      const clear = (x, z) => !HOUSES.some(([a, b, w, d]) => Math.abs(x - a) < w + 3.5 && Math.abs(z - b) < d + 3.5) && !YARDS.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 2);
      TRACKS.forEach((line, n) => { for (let i = 17 + n * 5 % 21; i < line.length - 11; i += 32) { const [x, z] = line[i], [u, v] = line[i + 1], l = Math.hypot(u - x, v - z), side = (i + n) % 2 ? 7.5 : -7.5, tx = x - (v - z) / l * side, tz = z + (u - x) / l * side; if (clear(tx, tz) && q() < .7) tree(tx, tz, 7 + q() * 4, 2); } });
      for (let n = 0; n < 170; n++) pebble((q() * 2 - 1) * (HX - 20), (q() * 2 - 1) * (HZ - 20));
      for (const col of MAP_COLLIDERS[ID]) col.tall = true;                       // up a hill a floor is still a floor
    },
    then: (K, g) => {
      g.userData.viewFar = 3000; g.userData.viewNear = .12; g.userData.vast = true;
      g.userData.vehiclePads = kinds => PADS.filter(q => kinds[q[0]]).map(([kind, x, z, yaw]) => [kind, x, z, yaw]);   // (public/vehicles.js)
      MAP_BOT_BOUNDS[ID] = { halfX: 400, halfZ: 470 };
    },
  });
})();
