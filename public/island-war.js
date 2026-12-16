// 🏝️ ISLAND WAR: King of the Hill across big mountain islands in a deep open sea. Two military bases with runways, two
// airstrip islands and outposts, scattered at random round a mountain with a fort on top. The water is over your head:
// you sink, you can swim up (Space), and under it you run out of air. Cross by plane, helicopter, hovercraft or submarine.
(() => {
  'use strict';
  if (!window.PVP_CORE_KIT) return;
  const { map } = window.PVP_CORE_KIT;
  const ID = 'island_war', HX = 2100, HZ = 2200;        // the edge of the map
  const SEED = 20;                                       // which random scatter of islands this is (the same for everybody, every match)
  const WATER = 24, FLAT = WATER + 2.5, SHELF = 80;      // the sea's surface (its bed is at 0), the flat ground, how far a shore runs out under water
  const DEEP = WATER - 1.3, AIR = 10;                    // ground lower than this and you are swimming; seconds of breath
  const DIRS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };

  const seeded = n => { let s = n; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ── the islands. An island is a flat part (half width rx, half depth rz) and/or round masses of land, each with its mountains.
  // x, z in PLAN are only where the things on it were drawn (see `from`); where it really stands is drawn by lot ──
  const peak = (dx, dz, rad, h, top) => ({ dx, dz, rad, h, top });
  const mass = (dx, dz, r, peaks) => ({ dx, dz, r, peaks });
  const PLAN = [{ x: 0, z: 0, masses: [mass(0, 0, 300, [peak(0, 0, 240, 120, 46)])] }];      // (the summit is cut flat for the fort)
  const turned = m => ({ ...m, dx: -m.dx, dz: -m.dz, peaks: m.peaks.map(p => ({ ...p, dx: -p.dx, dz: -p.dz })) });
  const both = o => PLAN.push(o, { ...o, x: -o.x, z: -o.z, masses: o.masses.map(turned) });
  both({ x: 0, z: -330, rx: 250, rz: 150, masses: [mass(0, -255, 150, [peak(0, 0, 128, 90)])] });          // the two bases, a mountain behind each
  both({ x: -270, z: 0, rx: 80, rz: 180, masses: [mass(-190, 0, 140, [peak(0, 0, 108, 75)])] });           // the two airstrips
  both({ x: -140, z: -120, masses: [mass(0, 0, 215, [peak(120, 40, 85, 65), peak(-90, -105, 70, 45)])] });  // villages
  both({ x: 140, z: -125, masses: [mass(0, 0, 215, [peak(-125, 30, 80, 75), peak(60, -120, 70, 40)])] });   // lookouts
  both({ x: 250, z: -172, masses: [mass(0, 0, 215, [peak(30, 125, 80, 55), peak(-120, -60, 75, 70)])] });   // supply camps
  const IDX = { base: 1, strip: 3, village: 5, lookout: 7, camp: 9 };
  for (const s of PLAN) {                                                  // how far its land reaches from its middle
    s.ex = Math.max(s.rx || 0, ...s.masses.map(m => Math.abs(m.dx) + m.r * 1.1));
    s.ez = Math.max(s.rz || 0, ...s.masses.map(m => Math.abs(m.dz) + m.r * 1.1));
  }

  // scatter them over the sea: each somewhere with a great stretch of water round it, the two bases far apart. The mountain stays in the middle
  function scatter(seed) {
    const r = seeded(seed), done = [PLAN[0]], XMAX = 1800, ZMAX = 1900;
    for (const s of PLAN.slice(1)) {
      let put = null;
      for (let water = 420; !put && water >= 180; water -= 60) for (let k = 0; !put && k < 800; k++) {
        const x = Math.round((r() * 2 - 1) * (XMAX - s.ex)), z = Math.round((r() * 2 - 1) * (ZMAX - s.ez));
        const free = done.every(o => Math.hypot(Math.max(0, Math.abs(x - o.x) - s.ex - o.ex), Math.max(0, Math.abs(z - o.z) - s.ez - o.ez)) >= water && !(s.rz === 150 && o.rz === 150 && Math.hypot(x - o.x, z - o.z) < 2000));
        if (free) put = { ...s, x, z };
      }
      done.push(put || { ...s });
    }
    return done;
  }
  const ISLES = scatter(SEED);
  // the things drawn for an island (at PLAN's spot; turned half a circle for its twin) travel to where the island landed
  const from = (name, sign) => { const i = IDX[name] + (sign > 0 ? 0 : 1), o = PLAN[i], at = ISLES[i]; return (x, z) => [at.x + sign * x - o.x, at.z + sign * z - o.z]; };

  function height(x, z) {
    let best = 0;
    for (let i = 0; i < ISLES.length; i++) {
      const s = ISLES[i], dx = x - s.x, dz = z - s.z;
      if (Math.abs(dx) > s.ex + SHELF || Math.abs(dz) > s.ez + SHELF) continue;
      if (s.rx) {
        const out = (Math.sqrt(Math.sqrt((dx / s.rx) ** 4 + (dz / s.rz) ** 4)) - 1) * Math.min(s.rx, s.rz);
        const h = out <= 0 ? FLAT : out < SHELF ? FLAT * (1 - out / SHELF) : 0;
        if (h > best) best = h;
      }
      for (const m of s.masses) {
        const mx = dx - m.dx, mz = dz - m.dz, far = Math.hypot(mx, mz);
        if (far > m.r * 1.12 + SHELF) continue;
        const a = Math.atan2(mz, mx), d = far + m.r * (.05 * Math.sin(3 * a + m.r + i) + .03 * Math.sin(7 * a + 2 * i)) * ease(m.r * .45, m.r * .85, far);   // (no island is round)
        let h = 0;
        if (d < m.r) {
          h = WATER + .6 + 3.4 * ease(m.r, m.r - 45, d);
          for (const p of m.peaks) {
            const t = Math.hypot(mx - p.dx, mz - p.dz) / p.rad;
            if (t >= 1) continue;
            const round = Math.atan2(mz - p.dz, mx - p.dx), ridge = 1 + t * (.17 * Math.sin(5 * round + p.rad) + .09 * Math.sin(11 * round + i));   // (spurs and gullies)
            const up = (1 - t * t) ** 2 * p.h * ridge;
            h += p.top ? Math.min(up, (1 - (p.top / p.rad) ** 2) ** 2 * p.h) : up * (1 + .09 * Math.sin(x * .11) * Math.sin(z * .13));
          }
        } else if (d < m.r + SHELF) h = (WATER + .6) * (1 - (d - m.r) / SHELF);
        if (h > best) best = h;
      }
    }
    return best;
  }

  let seaTex = null, said = false, air = AIR, choke = 0, ferryIn = 6, wet = false, dryLook = null, tint = null, meter = null;

  function canvasTexture(repeat, paint) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    paint(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  // pale grain: it only speckles the colours underneath
  const sandTexture = () => canvasTexture(1, g => {
    const r = seeded(31); g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, 256, 256);
    for (const [n, ink, size] of [[2600, ['#ffffff', '#bdbdbd', '#cccccc'], 4], [220, ['#999999', '#adadad'], 8]]) for (let i = 0; i < n; i++) { g.fillStyle = ink[Math.floor(r() * ink.length)]; g.fillRect(r() * 256, r() * 256, 1 + r() * size, 1 + r() * size * .7); }
  });
  const waveTexture = () => canvasTexture(420, g => {
    const r = seeded(8); g.fillStyle = '#2387bb'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round';
    for (const [n, ink, w] of [[60, '#1f7cae', 8], [55, '#35a0c8', 4], [16, '#cbeef7', 2]]) {
      g.strokeStyle = ink; g.lineWidth = w;
      for (let i = 0; i < n; i++) { const x = r() * 256, y = r() * 256, len = 10 + r() * 24; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + len / 2, y + dy - 5, x + dx + len, y + dy); g.stroke(); } }
    }
  });

  function drawLand(group) {
    const CELL = 10, X = HX - 80, Z = HZ - 80, nx = X * 2 / CELL + 1, nz = Z * 2 / CELL + 1, r = seeded(5), c = new THREE.Color(), d = new THREE.Color();
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), ys = new Float32Array(nx * nz), idx = [];
    const bands = [[0, 0x2f4f52], [WATER - 4, 0x9c9470], [WATER, 0xd6c189], [WATER + 1.4, 0xe6d298], [WATER + 4, 0x6f9446], [WATER + 25, 0x46762f], [WATER + 45, 0x6c7a45], [WATER + 62, 0x8a8578], [WATER + 92, 0xc9c6bd], [WATER + 110, 0xeef2f4]];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = -X + i * CELL, z = -Z + j * CELL, y = height(x, z);
      ys[k] = y; pos.set([x, y + .012, z], k * 3); uv.set([x / 9, z / 9], k * 2);
      let b = 0; while (b < bands.length - 2 && y > bands[b + 1][0]) b++;
      c.setHex(bands[b][1]).lerp(d.setHex(bands[b + 1][1]), Math.max(0, Math.min(1, (y - bands[b][0]) / (bands[b + 1][0] - bands[b][0]))));
      c.multiplyScalar(1.05 + r() * .16);
      col.set([c.r, c.g, c.b], k * 3);
    }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, e = a + nx;
      if (ys[a] || ys[b] || ys[e] || ys[e + 1]) idx.push(a, e, b, b, e, e + 1);        // (bare sea bed is drawn by one big plane)
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: sandTexture() })); mesh.userData.themeDecor = true; mesh.receiveShadow = true; group.add(mesh);
  }

  // many copies of one shape, drawn in one go: list of [x, y, z, sx, sy, sz, turn, tilt]
  function crowd(group, geo, colour, list) {
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: colour, flatShading: true }), list.length), o = new THREE.Object3D();
    list.forEach(([x, y, z, sx, sy, sz, ry = 0, rz = 0], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, rz); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
    mesh.userData.themeDecor = true; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
  }

  // where everything with wheels, wings or a gun waits, for the north end; the south gets the same turned round
  const PI = Math.PI;
  const BASE = [
    ['ac130', -178, -362, -PI / 2], ['jet', -178, -332, -PI / 2], ['a10', -178, -302, -PI / 2], ['p51', -178, -272, -PI / 2],
    ['osprey', -20, -384, 0], ['gunheli', 112, -384, PI], ['heli', 142, -384, PI],
    ['jeep', 34, -252, PI], ['jeep', 52, -252, PI], ['bike', -30, -250, PI], ['bike', -38, -250, PI], ['hatch', 16, -250, PI],
    ['tank', 112, -250, PI], ['tank', -112, -250, PI], ['aagun', 172, -252, PI], ['aagun', -150, -246, PI], ['mgnest', 0, -234, PI], ['howitzer', 186, -382, PI],
  ];
  const OUT = [
    ['strip', 'p51', -270, -112, PI], ['strip', 'harrier', -296, -20, -PI / 2], ['strip', 'aagun', -246, 40, -PI / 2], ['strip', 'jeep', -246, -40, PI],
    ['village', 'heli', -172, -112, 0], ['village', 'aagun', -112, -108, PI],
    ['lookout', 'gunheli', 140, -160, PI], ['lookout', 'aagun', 140, -108, PI],
    ['camp', 'heli', 282, -172, PI], ['camp', 'jeep', 250, -150, PI], ['camp', 'bike', 240, -188, PI], ['camp', 'howitzer', 222, -196, PI],
  ];
  const PADS = [];
  for (const sign of [1, -1]) {
    const turn = sign > 0 ? 0 : PI;
    for (const [kind, x, z, yaw] of BASE) PADS.push([kind, ...from('base', sign)(x, z), yaw + turn]);
    for (const [name, kind, x, z, yaw] of OUT) PADS.push([kind, ...from(name, sign)(x, z), yaw + turn]);
  }
  PADS.push(['cannon', 0, -36, 0], ['mgnest', -36, -8, PI / 2], ['aagun', 34, 12, 0]);                  // on the summit
  // a hovercraft and a submarine off every island, on the side that faces the middle (the middle one has them all round)
  ISLES.forEach((s, i) => {
    const far = Math.hypot(s.x, s.z) || 1;
    for (const [ux, uz] of i ? [[-s.x / far, -s.z / far]] : [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      let r = 0; while (r < 900 && height(s.x + ux * r, s.z + uz * r) > WATER - 2) r += 4;           // out to the water
      for (const [kind, out, side] of [['hover', 8, -16], ['sub', 46, 18]]) PADS.push([kind, s.x + ux * (r + out) - uz * side, s.z + uz * (r + out) + ux * side, Math.atan2(-ux, -uz)]);
    }
  });

  map(ID, {
    name: 'Island War', big: true, spawn: 12, sky: 0x93d2f4, zen: 0x3d86d6, music: 'tropic', wall: 1200,
    outline: [[-HX, HZ], [HX, HZ], [HX, -HZ], [-HX, -HZ]], fog: [900, 5500], fx: [], snd: { wind: .12 },
    desc: 'Island War: big mountain islands in a deep sea, with two bases, airstrips, planes, hovercraft and submarines. King of the Hill only.',
    light: () => { mapAmbient.intensity = .6; mapSkyFill.intensity = .65; mapSkyFill.color.setHex(0xe4f4ff); mapSkyFill.groundColor.setHex(0x9a8a60); sun.intensity = 1.55; sun.color.setHex(0xfff2d0); },
    skin: g => { for (const o of g.children) if (o.isMesh && !o.userData.themeDecor && !o.isInstancedMesh) o.visible = false; },
    draw: K => {
      const group = MAP_GROUPS[ID], r = seeded(1944);
      const L = { concrete: [], roof: [], wood: [], sand: [], stone: [], metal: [], red: [], tar: [], stripe: [], rock: [], trunk: [], frond: [], thatch: [], pine: [] };
      MAP_TERRAIN[ID] = (x, z) => height(x, z);
      MAP_TERRAIN[ID].unsafe = (x, z) => height(x, z) < WATER + .5;            // (nobody is put down in the sea: brSpawnSpot)
      MAP_TERRAIN[ID].water = WATER;                                           // (the sea: public/vehicles.js floats and sinks by it)
      MAP_TERRAIN[ID].deep = (x, z) => height(x, z) < DEEP;                    // (bots on foot do not walk in: botFooting)
      // something solid standing on the ground: from just under the lowest ground it covers to `up` above the highest
      const solid = (kind, x, z, w, d, up, turn = 0) => {
        const hs = [height(x, z), height(x - w / 2, z - d / 2), height(x + w / 2, z - d / 2), height(x - w / 2, z + d / 2), height(x + w / 2, z + d / 2)];
        const base = Math.min(...hs) - .3, top = Math.max(...hs) + up;
        K.one(x, z, w, d, top, base, turn);
        if (kind) L[kind].push([x, (top + base) / 2, z, w, top - base, d, turn]);
      };
      const slab = (kind, x, z, w, d, top, base, turn = 0) => { K.one(x, z, w, d, top, base, turn); L[kind].push([x, (top + base) / 2, z, w, top - base, d, turn]); };
      const paint = (kind, x, z, w, d, y, turn = 0) => L[kind].push([x, y, z, w, .06, d, turn]);                 // (flat on the ground: looks only)
      const twice = fn => { fn(1, 0); fn(-1, PI); };                                                            // here, and turned half a circle

      // things that must stay clear: parked vehicles and the runways
      const clear = (x, z, rad) => !PADS.some(p => Math.hypot(p[1] - x, p[2] - z) < rad + 6) && !ISLES.some(s => s.rx && Math.abs(x - s.x) < s.rx && Math.abs(z - s.z) < s.rz);
      const taken = [];
      const room = (x, z, rad) => clear(x, z, rad) && !taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + rad);
      const claim = (x, z, rad) => taken.push([x, z, rad]);

      // a house with a door in one side, under a flat or a pointed roof
      const house = (kind, x, z, w, d, h, door, pointed) => {
        const g = height(x, z), t = .5;
        for (const [side, ox, oz] of [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]]) {
          const cx = x + ox * w / 2, cz = z + oz * d / 2, len = ox ? d : w;
          const piece = (off, long) => slab(kind, cx + (ox ? 0 : off), cz + (ox ? off : 0), ox ? t : long, ox ? long : t, g + h, g - .5);
          if (side !== door) { piece(0, len); continue; }
          for (const k of [-1, 1]) piece(k * (len + 3) / 4, (len - 3) / 2);
        }
        if (pointed) L.thatch.push([x, g + h + 1, z, w * .82, 2, d * .82, .785]);
        else slab('roof', x, z, w + .8, d + .8, g + h + .4, g + h);
        claim(x, z, Math.max(w, d) * .75);
      };
      // a watchtower: a deck on four legs with stairs up one side
      const tower = (x, z, up, dir) => {
        const g = height(x, z), y = g + up, [dx, dz] = DIRS[dir];
        for (const sx of [-2.2, 2.2]) for (const sz of [-2.2, 2.2]) slab('wood', x + sx, z + sz, .5, .5, y - .4, height(x + sx, z + sz) - .4);
        slab('wood', x, z, 6, 6, y, y - .4);
        for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ox !== -dx || oz !== -dz) slab('wood', x + ox * 2.85, z + oz * 2.85, ox ? .3 : 6, oz ? .3 : 6, y + 1.1, y);
        const n = Math.round(up / .25), run = n * .42;
        for (let i = 0; i < n; i++) {                                                                            // climbing toward dir, ending at the deck
          const back = 3 + run - (i + .5) * .42, sx = x - dx * back, sz = z - dz * back, top = g + (i + 1) * .25;
          slab('wood', sx, sz, dx ? .42 : 2.2, dz ? .42 : 2.2, top, top - .5);
        }
        claim(x, z, 6); claim(x - dx * (3 + run / 2), z - dz * (3 + run / 2), run / 2);
      };
      const bags = (x, z, len, turn) => { solid('sand', x, z, len, 1.1, 1.15, turn); claim(x, z, len / 2); };

      // ── the two bases ──
      twice(s => {
        const at = from('base', s);
        const side = d => (s > 0 ? d : { N: 'S', S: 'N', E: 'W', W: 'E' }[d]);
        // the runways: tar with a dashed line down the middle of each lane
        for (const lane of [-362, -332, -302, -272]) {
          paint('tar', ...at(0, lane), 396, 14, FLAT + .03);
          for (let x = -140; x <= 190; x += 22) paint('stripe', ...at(x, lane), 9, .7, FLAT + .07);
        }
        // hangars, open to the runway
        for (const hx of [-132, -68]) {
          slab('metal', ...at(hx, -424), 34, 1, FLAT + 9, FLAT - .3);
          for (const k of [-17, 17]) slab('metal', ...at(hx + k, -413), 1, 23, FLAT + 9, FLAT - .3);
          slab('roof', ...at(hx, -413), 36, 24, FLAT + 9.8, FLAT + 9);
        }
        // the control tower
        slab('concrete', ...at(22, -410), 7, 7, FLAT + 12, FLAT - .3);
        slab('concrete', ...at(22, -410), 13, 13, FLAT + 12.5, FLAT + 12);
        for (const [ox, oz] of [[-1, 0], [0, 1], [0, -1]]) slab('metal', ...at(22 + ox * 6.3, -410 + oz * 6.3), ox ? .4 : 13, oz ? .4 : 13, FLAT + 13.7, FLAT + 12.5);
        for (let i = 0; i < 50; i++) slab('concrete', ...at(28.5 + (49.5 - i) * .44, -410), .44, 2.4, FLAT + (i + 1) * .25, FLAT + (i + 1) * .25 - .6);
        K.flag(...at(22, -410), FLAT + 13.7, s > 0 ? 0x2f6dff : 0xe0343c);
        // barracks, fuel and sandbags
        house('concrete', ...at(84, -412), 16, 10, 4.2, side('S'), false);
        house('concrete', ...at(132, -412), 16, 10, 4.2, side('S'), false);
        for (const x of [164, 176]) slab('red', ...at(x, -414), 7, 7, FLAT + 4.5, FLAT - .3);
        for (const x of [-160, -96, -64, 90, 150]) bags(...at(x, -234), 9, 0);
        for (const x of [-190, 190]) bags(...at(x, -262), 9, PI / 2);
        for (let i = 0; i < 10; i++) if (i % 3) solid('wood', ...at(-25 + (i % 5) * 4.5, -400 + Math.floor(i / 5) * 5), 2, 2, 1.4 + (i % 2));
        K.mark(s > 0 ? 'North base' : 'South base', ...at(0, -330), FLAT);
      });

      // ── the airstrips ──
      twice(s => {
        const at = from('strip', s);
        paint('tar', ...at(-270, 0), 16, 250, FLAT + .03);
        for (let z = -110; z <= 110; z += 22) paint('stripe', ...at(-270, z), .7, 9, FLAT + .07);
        house('wood', ...at(-240, 80), 10, 9, 3.6, s > 0 ? 'W' : 'E', true);
        house('wood', ...at(-240, -80), 10, 9, 3.6, s > 0 ? 'W' : 'E', true);
        tower(...at(-305, 70), 8, s > 0 ? 'E' : 'W');
        for (const z of [-60, 20, 100]) bags(...at(-222, z), 9, PI / 2);
        K.mark(s > 0 ? 'West airstrip' : 'East airstrip', ...at(-270, 0), FLAT);
      });

      // ── the outposts ──
      twice(s => {
        const village = from('village', s), lookout = from('lookout', s), camp = from('camp', s);
        const side = d => (s > 0 ? d : { N: 'S', S: 'N', E: 'W', W: 'E' }[d]);
        // a village
        house('wood', ...village(-150, -132), 8, 8, 3.2, side('S'), true); house('wood', ...village(-128, -126), 8, 7, 3.2, side('W'), true); house('wood', ...village(-142, -102), 7, 7, 3.2, side('N'), true);
        K.mark(s > 0 ? 'North village' : 'South village', ...village(-140, -120), height(...village(-140, -120)));
        // a lookout post with a bunker
        house('concrete', ...lookout(152, -138), 11, 9, 3.6, side('W'), false); tower(...lookout(122, -132), 9, side('S'));
        for (const [x, z, t] of [[140, -94, 0], [172, -116, PI / 2], [112, -112, PI / 2]]) bags(...lookout(x, z), 8, t);
        // the supply camp
        house('wood', ...camp(262, -190), 10, 8, 3.4, side('S'), true);
        for (let i = 0; i < 9; i++) solid('wood', ...camp(232 + (i % 3) * 4, -168 + Math.floor(i / 3) * 4), 2, 2, i % 4 === 0 ? 2.4 : 1.3);
        tower(...camp(272, -140), 8, side('N'));
      });

      // ── the fort on the hill ──
      const top = height(0, 0);
      for (let i = 0; i < 16; i++) {
        if (i % 4 === 0) continue;                                                                             // four ways in
        const a = i / 16 * 6.283, x = Math.cos(a) * 27, z = Math.sin(a) * 27;
        solid('stone', x, z, 10.4, 1.6, i % 2 ? 3 : 2, -a + 1.571);
      }
      for (const [x, z] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) solid('stone', x, z, 4, 4, 4.5);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) slab('stone', sx * 4, sz * 4, 1.4, 1.4, top + 4, top - .5);
      slab('stone', 0, 0, 11, 11, top + 4.5, top + 4);
      for (let i = 0; i < 18; i++) { const y = top + (i + 1) * .25; slab('stone', 5.7 + (17.5 - i) * .42, 0, .42, 2.4, y, y - .5); }
      K.flag(0, 0, top + 4.5, 0xffcc33);
      K.mark('The fort', 0, 0, top);
      claim(0, 0, 34);

      // ── rocks, palms by the shore and pines up the mountains ──
      for (const s of ISLES) for (const m of s.masses) {
        const cx = s.x + m.dx, cz = s.z + m.dz;
        const spot = (rad, low, high) => { for (let k = 0; k < 40; k++) { const a = r() * 6.283, d = m.r * Math.sqrt(.02 + r() * .98), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, y = height(x, z); if (y > low && y < high && room(x, z, rad)) { claim(x, z, rad); return [x, z]; } } return null; };
        for (let k = 0, n = Math.round(m.r / 14); k < n; k++) {
          const w = 2.4 + r() * 4, d = 2.2 + r() * 3.6, p = spot(Math.max(w, d) * .6, WATER + .5, WATER + 90); if (!p) continue;
          const turn = r() * 3.14, up = r() < .7 ? 1 + r() * .6 : 2.2 + r() * 2, [x, z] = p;
          solid(null, x, z, w * .85, d * .85, up, turn);
          L.rock.push([x, height(x, z) + up * .3, z, w * .62, up * .75, d * .62, turn]);
        }
        for (let k = 0, n = Math.round(m.r / 9); k < n; k++) {
          const p = spot(1, WATER + .8, WATER + 8); if (!p) continue;
          const [x, z] = p, y = height(x, z), h = 5.5 + r() * 4;
          solid(null, x, z, .6, .6, h);
          L.trunk.push([x, y + h / 2 - .2, z, 1, h + .4, 1]);
          for (let f = 0; f < 6; f++) { const b = f / 6 * 6.283 + r() * .4; L.frond.push([x + Math.cos(b) * 1.6, y + h - .25, z - Math.sin(b) * 1.6, 3.4, .12, .9, b, -.32]); }
        }
        for (let k = 0, n = Math.round(m.r / 5); k < n; k++) {
          const p = spot(2.2, WATER + 8, WATER + 70); if (!p) continue;
          const [x, z] = p, y = height(x, z), h = 7 + r() * 6;
          solid(null, x, z, .9, .9, h * .8);
          L.trunk.push([x, y + h * .15, z, 1.4, h * .35, 1.4]);
          L.pine.push([x, y + h * .6, z, h * .24, h * .8, h * .24, r() * 3]);
        }
      }

      const cube = new THREE.BoxGeometry(1, 1, 1);
      for (const [kind, colour] of Object.entries({ concrete: 0xaeb0a6, roof: 0x5f6b62, wood: 0x8a6239, sand: 0xc3ad7c, stone: 0xa79d8a, metal: 0x78838c, red: 0xa8503c, tar: 0x4a4d52, stripe: 0xe8e4d0, frond: 0x3f9038 })) if (L[kind].length) crowd(group, cube, colour, L[kind]);
      crowd(group, new THREE.DodecahedronGeometry(1), 0x8b8782, L.rock);
      crowd(group, new THREE.CylinderGeometry(.2, .34, 1, 7), 0x7a5a38, L.trunk);
      crowd(group, new THREE.ConeGeometry(1, 1, 4), 0xc9a24a, L.thatch);
      crowd(group, new THREE.ConeGeometry(1, 1, 7), 0x2f6b34, L.pine);
      drawLand(group);
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000), new THREE.MeshLambertMaterial({ color: 0x2f4f52 }));
      bed.rotation.x = -PI / 2; bed.position.y = -.02; bed.userData.themeDecor = true; group.add(bed);
      seaTex = waveTexture();
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000), new THREE.MeshLambertMaterial({ map: seaTex, transparent: true, opacity: .84, depthWrite: false, side: THREE.DoubleSide }));   // (seen from below too)
      sea.rotation.x = -PI / 2; sea.position.y = WATER; sea.userData.themeDecor = true; group.add(sea);
      for (const col of MAP_COLLIDERS[ID]) col.tall = true;                       // up a hill a floor is still a floor
    },
  });
  const g = MAP_GROUPS[ID];
  g.userData.viewFar = 8000; g.userData.viewNear = .12; g.userData.vast = true;
  g.userData.vehiclePads = kinds => PADS.filter(p => kinds[p[0]]).map(([kind, x, z, yaw]) => [kind, x, z, yaw]);   // (public/vehicles.js)
  MAP_BOT_BOUNDS[ID] = { halfX: 1850, halfZ: 1950 };

  // ── the sea: swimming, breath, what it looks like under there, and keeping the bots in the fight ──
  const swimming = () => {
    if (activeMapName !== ID || pilotedVehicle || isDead) return false;
    const p = camera.position;
    return height(p.x, p.z) < DEEP && p.y - PLAYER_EYE_HEIGHT < WATER - .4;
  };
  function breathBar(show) {
    if (!meter) {
      meter = document.createElement('div');
      meter.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:82;pointer-events:none;text-align:center;font:bold 13px "Courier New",monospace;color:#e6f7ff;text-shadow:0 1px 3px #000;display:none';
      meter.innerHTML = '<div></div><div style="width:220px;height:10px;margin-top:3px;border:2px solid #bfe9ff;border-radius:6px;overflow:hidden;background:rgba(0,20,40,.55)"><div style="height:100%"></div></div>';
      document.body.appendChild(meter);
    }
    meter.style.display = show ? 'block' : 'none';
    if (!show) return;
    meter.firstChild.textContent = air > 0 ? 'AIR · SPACE to swim up' : 'DROWNING';
    const bar = meter.lastChild.firstChild; bar.style.width = (air / AIR * 100) + '%'; bar.style.background = air > 3 ? '#5fd0ff' : '#ff5544';
  }
  function dry() {
    if (!wet) return;
    wet = false;
    if (tint) tint.style.display = 'none';
    if (dryLook && scene.fog) { scene.fog.near = dryLook.near; scene.fog.far = dryLook.far; scene.fog.color.setHex(dryLook.color); scene.background = dryLook.sky; }
  }
  const watch = () => { if (!wet) return; if (activeMapName !== ID || !gameStarted || inLobby) { dry(); breathBar(false); return; } requestAnimationFrame(watch); };
  function look() {
    const eye = pilotedVehicle?.vv && window.PVP_VEHICLES ? window.PVP_VEHICLES.viewCamera() : camera;
    const under = gameStarted && eye.position.y < WATER;
    if (under === wet) return;
    if (!under) { dry(); return; }
    wet = true;
    if (!tint) { tint = document.createElement('div'); tint.style.cssText = 'position:fixed;inset:0;z-index:5;pointer-events:none;background:radial-gradient(ellipse at center,rgba(20,110,150,.18),rgba(4,30,60,.55))'; document.body.appendChild(tint); }
    tint.style.display = 'block';
    if (scene.fog) {
      dryLook = { near: scene.fog.near, far: scene.fog.far, color: scene.fog.color.getHex(), sky: scene.background };
      scene.fog.near = 2; scene.fog.far = 110; scene.fog.color.setHex(0x0c3f5e); scene.background = new THREE.Color(0x0c3f5e);
    }
    requestAnimationFrame(watch);
  }

  // Bots on foot cannot cross the sea. Now and then one with nobody to fight is put ashore on a busier island, far from your eyes
  const isleOf = (x, z) => ISLES.findIndex(s => Math.abs(x - s.x) <= s.ex + 20 && Math.abs(z - s.z) <= s.ez + 20);
  function ashore(s) {
    for (let k = 0; k < 80; k++) {
      const x = s.x + (Math.random() * 2 - 1) * s.ex, z = s.z + (Math.random() * 2 - 1) * s.ez, y = height(x, z);
      if (y > WATER + .6 && y < WATER + 35 && Math.hypot(x - camera.position.x, z - camera.position.z) > 160) return [x, z, y];
    }
    return null;
  }
  function ferry() {
    const idle = gameBots.filter(b => !b.dead && !b._driving), on = idle.map(b => isleOf(b.x, b.z)), count = ISLES.map(() => 0);
    for (const i of on) if (i >= 0) count[i]++;
    const here = isleOf(camera.position.x, camera.position.z), endgame = gameBots.filter(b => !b.dead).length <= 8;
    for (let k = 0, moved = 0; k < idle.length && moved < 3; k++) {
      const b = idle[k], i = on[k];
      if (Math.hypot(b.x - camera.position.x, b.z - camera.position.z) < 500) continue;
      let to = -1;
      if (endgame) { if (here >= 0 && i !== here) to = here; }
      else if (i < 0 || count[i] < 2) { let most = 0; count.forEach((n, j) => { if (j !== i && n > most) { most = n; to = j; } }); }
      const spot = to >= 0 && ashore(ISLES[to]);
      if (!spot) continue;
      [b.x, b.z, b.y] = spot; b.yVel = 0; remoteMeshes[b.id]?.position.set(b.x, b.y, b.z);
      count[to]++; if (i >= 0) count[i]--; moved++;
    }
  }

  if (typeof GIM_LABELS === 'object') GIM_LABELS.drowned = 'drowned';
  MAP_MECH[ID] = {
    swimming,                                                                // (public/game.js: no gravity or jumping while true)
    reset() { dry(); said = false; air = AIR; choke = 0; ferryIn = 6; breathBar(false); _gimSlowState.map = null; },
    update(dt) {
      if (seaTex) { seaTex.offset.x += dt * .012; seaTex.offset.y += dt * .007; }
      look();
      if (!match || match.type !== 'br' || match.over || inLobby || countdownActive) { breathBar(false); return; }
      if (!said) { said = true; showAnnouncement('🏝️ ISLAND WAR', 'Deep water: hold Space to swim · take a plane, boat or submarine', '#5fd0ff', 4200); }
      const p = camera.position, swim = swimming();
      if (swim) {                                                            // you sink; holding Space swims you up until your head is out
        const up = keys['Space'] || window._mobileJump, floor = height(p.x, p.z) + PLAYER_EYE_HEIGHT;
        let y = p.y + (up ? 3.4 : -1.5) * dt;
        if (up) y = Math.min(y, WATER + .45);
        p.y = Math.max(floor, y);
      }
      const under = !isDead && pilotedVehicle?.kind !== 'sub' && p.y < WATER - .05;
      air = under ? Math.max(0, air - dt) : Math.min(AIR, air + dt * 4);
      if (under && air <= 0) { choke += dt; if (choke >= 1) { choke = 0; if (_mechCanHurt()) _mechHurtPlayer(35, 'drowned'); } } else choke = 0;
      breathBar(!isDead && pilotedVehicle?.kind !== 'sub' && (air < AIR || swim));
      _gimSlowState.map = ID; _gimSlowState.v = swim ? .5 : _mechFeetY() < WATER - .35 ? .6 : 1;
      for (const b of gameBots) {
        const low = (b.y || 0) < WATER - .35;
        b._gimSlow = low ? .6 : 1;
        b._wet = !b.dead && !b._driving && low && height(b.x, b.z) < DEEP ? (b._wet || 0) + dt : 0;
        if (b._wet > 12) { b._wet = 0; _mechHurtBot(b, 9999, 'drowned'); }   // knocked in or dropped in: it cannot swim
      }
      if ((ferryIn -= dt) <= 0) { ferryIn = 6; ferry(); }
    },
  };
})();
