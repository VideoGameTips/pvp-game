// 🏝️ ISLAND WAR: King of the Hill across islands in the open ocean. Two military bases with runways, two airstrip
// islands and outposts, scattered at random round a fort on a hill in the middle. Cross by plane, helicopter or hovercraft,
// or wade (waist-deep and slow; nobody drowns, so nobody gets stuck).
(() => {
  'use strict';
  if (!window.PVP_CORE_KIT) return;
  const { map } = window.PVP_CORE_KIT;
  const ID = 'island_war', HX = 900, HZ = 920;          // the edge of the map (the planes turn back short of it)
  const SEED = 27;                                       // which random scatter of islands this is (the same for everybody, every match)
  const WATER = 1.1, FLAT = 3;                           // the sea's surface (its bed is at 0), and the height of the flat islands
  const DIRS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };

  const seeded = n => { let s = n; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ── the islands. PLAN is what is on each one and how big it is: round ones have a radius and a hill, flat ones a half width,
  // half depth and a runway. The x, z here are only where things were drawn; where an island really stands is drawn by lot below ──
  const PLAN = [{ x: 0, z: 0, r: 100, h: 26 }];
  const both = o => PLAN.push(o, { ...o, x: -o.x, z: -o.z });
  both({ x: 0, z: -330, rx: 215, rz: 105 });             // the two bases
  both({ x: -270, z: 0, rx: 58, rz: 135 });              // the two airstrips
  for (const [x, z, r, h] of [[-140, -120, 45, 7], [140, -125, 50, 4], [60, -172, 26, 2], [-335, -200, 42, 8], [250, -172, 42, 5], [-158, 6, 30, 3], [-430, -350, 36, 10], [455, -70, 44, 12]]) both({ x, z, r, h });

  // scatter them over the sea: biggest first, each somewhere with open water round it, the two bases well apart. The fort stays in the middle
  function scatter(seed) {
    const r = seeded(seed), done = [PLAN[0]], XMAX = 640, ZMAX = 690;
    const half = s => (s.rx ? [s.rx + 10, s.rz + 10] : [s.r + 10, s.r + 10]);
    for (const s of PLAN.slice(1)) {
      const [w, d] = half(s);
      let put = null;
      for (let water = 90; !put && water >= 30; water -= 20) for (let k = 0; !put && k < 600; k++) {
        const x = Math.round((r() * 2 - 1) * (XMAX - w)), z = Math.round((r() * 2 - 1) * (ZMAX - d));
        const free = done.every(o => { const [u, v] = half(o); return Math.hypot(Math.max(0, Math.abs(x - o.x) - w - u), Math.max(0, Math.abs(z - o.z) - d - v)) >= water && !(s.rz === 105 && o.rz === 105 && Math.hypot(x - o.x, z - o.z) < 750); });
        if (free) put = { ...s, x, z };
      }
      done.push(put || { ...s });
    }
    return done;
  }
  const ISLES = scatter(SEED);
  // where a spot in the plan ends up: it travels with the island it is on (or nearest to)
  function moved(x, z) {
    let i = PLAN.findIndex(s => (s.rx ? Math.sqrt(Math.sqrt(((x - s.x) / s.rx) ** 4 + ((z - s.z) / s.rz) ** 4)) <= 1.15 : Math.hypot(x - s.x, z - s.z) <= s.r + 14));
    if (i < 0) i = PLAN.indexOf(PLAN.reduce((a, b) => (Math.hypot(x - b.x, z - b.z) < Math.hypot(x - a.x, z - a.z) ? b : a)));
    return [x - PLAN[i].x + ISLES[i].x, z - PLAN[i].z + ISLES[i].z];
  }

  function height(x, z) {
    let best = 0;
    for (let i = 0; i < ISLES.length; i++) {
      const s = ISLES[i], dx = x - s.x, dz = z - s.z;
      if (s.rx) {
        if (Math.abs(dx) > s.rx + 12 || Math.abs(dz) > s.rz + 12) continue;
        const q = Math.sqrt(Math.sqrt((dx / s.rx) ** 4 + (dz / s.rz) ** 4));
        const h = q <= 1 ? FLAT : FLAT * Math.max(0, 1 - (q - 1) * Math.min(s.rx, s.rz) / 10);
        if (h > best) best = h;
        continue;
      }
      const far = Math.hypot(dx, dz);
      if (far > s.r + 18) continue;
      const a = Math.atan2(dz, dx), d = far + (3.2 * Math.sin(3 * a + s.r) + 2 * Math.sin(5 * a + s.h)) * ease(5, 20, far);   // (no island is round)
      const h = d < s.r ? WATER + .8 + s.h * ease(1, .3, d / s.r) : (WATER + .8) * Math.max(0, 1 - (d - s.r) / 10);
      if (h > best) best = h;
    }
    return best;
  }

  let seaTex = null, said = false;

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
  const waveTexture = () => canvasTexture(150, g => {
    const r = seeded(8); g.fillStyle = '#2387bb'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round';
    for (const [n, ink, w] of [[60, '#1f7cae', 8], [55, '#35a0c8', 4], [16, '#cbeef7', 2]]) {
      g.strokeStyle = ink; g.lineWidth = w;
      for (let i = 0; i < n; i++) { const x = r() * 256, y = r() * 256, len = 10 + r() * 24; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + len / 2, y + dy - 5, x + dx + len, y + dy); g.stroke(); } }
    }
  });

  function drawLand(group) {
    const CELL = 5, X = 840, Z = 720, nx = X * 2 / CELL + 1, nz = Z * 2 / CELL + 1, r = seeded(5), c = new THREE.Color();
    const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), ys = new Float32Array(nx * nz), idx = [];
    const bands = [[0, 0x55786f], [WATER, 0xd6c189], [2.3, 0xe6d298], [2.8, 0x6f9446], [10, 0x46762f], [20, 0x6c7a45], [30, 0x8a8578]];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = -X + i * CELL, z = -Z + j * CELL, y = height(x, z);
      ys[k] = y; pos.set([x, y + .012, z], k * 3); uv.set([x / 9, z / 9], k * 2);
      let b = 0; while (b < bands.length - 2 && y > bands[b + 1][0]) b++;
      c.setHex(bands[b][1]).lerp(new THREE.Color(bands[b + 1][1]), Math.max(0, Math.min(1, (y - bands[b][0]) / (bands[b + 1][0] - bands[b][0]))));
      c.multiplyScalar(1.05 + r() * .16);
      col.set([c.r, c.g, c.b], k * 3);
    }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, d = a + nx;
      if (ys[a] || ys[b] || ys[d] || ys[d + 1]) idx.push(a, d, b, b, d, d + 1);        // (open sea has no land to draw)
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
    ['hover', -68, -218, PI], ['hover', 68, -218, PI],
  ];
  const OUT = [
    ['p51', -270, -112, PI], ['harrier', -296, -20, -PI / 2], ['aagun', -246, 40, -PI / 2], ['jeep', -246, -40, PI],     // the west airstrip (and its twin)
    ['mgnest', 60, -160, PI], ['aagun', 140, -112, PI], ['mgnest', -158, 6, -PI / 2], ['jeep', 250, -160, PI], ['bike', 240, -180, PI], ['howitzer', -335, -200, PI],
    ['hover', -112, -104, PI / 2], ['hover', -126, 8, PI / 2], ['hover', 210, -168, PI / 2],
    ['cannon', 0, -52, 0], ['mgnest', -52, -8, PI / 2],                                                             // round the fort
    ['hover', 0, -106, 0], ['hover', 92, -125, PI / 2], ['hover', 36, -178, PI / 2], ['hover', -296, -196, -PI / 2], ['hover', -208, 30, -PI / 2],   // a boat off every island
  ];
  const PADS = [];
  for (const [kind, x, z, yaw] of BASE.concat(OUT)) PADS.push([kind, ...moved(x, z), yaw], [kind, ...moved(-x, -z), yaw + PI]);   // (its twin goes where the twin island landed)

  map(ID, {
    name: 'Island War', big: true, spawn: 12, sky: 0x93d2f4, zen: 0x3d86d6, music: 'tropic', wall: 1200,
    outline: [[-HX, HZ], [HX, HZ], [HX, -HZ], [-HX, -HZ]], fog: [700, 3000], fx: [], snd: { wind: .12 },
    desc: 'Island War: islands scattered over the open ocean, with two bases, airstrips, planes and hovercraft. King of the Hill only.',
    light: () => { mapAmbient.intensity = .6; mapSkyFill.intensity = .65; mapSkyFill.color.setHex(0xe4f4ff); mapSkyFill.groundColor.setHex(0x9a8a60); sun.intensity = 1.55; sun.color.setHex(0xfff2d0); },
    skin: g => { for (const o of g.children) if (o.isMesh && !o.userData.themeDecor && !o.isInstancedMesh) o.visible = false; },
    draw: K => {
      const group = MAP_GROUPS[ID], r = seeded(1944);
      const L = { concrete: [], roof: [], wood: [], sand: [], stone: [], metal: [], red: [], tar: [], stripe: [], rock: [], trunk: [], frond: [], thatch: [] };
      MAP_TERRAIN[ID] = (x, z) => height(x, z);
      MAP_TERRAIN[ID].unsafe = (x, z) => height(x, z) < WATER + .3;            // (nobody is put down in the sea: brSpawnSpot)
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
        const at = (x, z) => moved(s * x, s * z);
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
        const at = (x, z) => moved(s * x, s * z);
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
        const at = (x, z) => moved(s * x, s * z);
        const side = d => (s > 0 ? d : { N: 'S', S: 'N', E: 'W', W: 'E' }[d]);
        // a village
        house('wood', ...at(-150, -132), 8, 8, 3.2, side('S'), true); house('wood', ...at(-128, -126), 8, 7, 3.2, side('W'), true); house('wood', ...at(-142, -102), 7, 7, 3.2, side('N'), true);
        // a lookout post with a bunker
        house('concrete', ...at(152, -138), 11, 9, 3.6, side('W'), false); tower(...at(128, -142), 9, side('S'));
        for (const [x, z, t] of [[140, -96, 0], [172, -116, PI / 2], [112, -112, PI / 2]]) bags(...at(x, z), 8, t);
        // a little gun post
        for (const [x, z, t] of [[60, -150, 0], [50, -168, PI / 2], [70, -168, PI / 2]]) bags(...at(x, z), 6, t);
        // the supply camp
        house('wood', ...at(262, -190), 10, 8, 3.4, side('S'), true);
        for (let i = 0; i < 9; i++) solid('wood', ...at(232 + (i % 3) * 4, -160 + Math.floor(i / 3) * 4), 2, 2, i % 4 === 0 ? 2.4 : 1.3);
        tower(...at(-335, -178), 8, side('N'));
        for (const [x, z, t] of [[-158, -14, 0], [-158, 24, 0], [-178, 6, PI / 2]]) bags(...at(x, z), 7, t);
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

      // ── rocks and palms on the hilly islands ──
      for (const s of ISLES) {
        if (s.rx) continue;
        const spot = rad => { for (let k = 0; k < 30; k++) { const a = r() * 6.283, d = s.r * Math.sqrt(.04 + r() * .96), x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d; if (room(x, z, rad) && height(x, z) > WATER + .5) { claim(x, z, rad); return [x, z]; } } return null; };
        for (let k = 0, n = Math.round(s.r * s.r / 130) + 4; k < n; k++) {
          const w = 1.8 + r() * 2.8, d = 1.6 + r() * 2.6, p = spot(Math.max(w, d) * .6); if (!p) continue;
          const turn = r() * 3.14, up = r() < .7 ? 1 + r() * .6 : 2.1 + r() * 1.3, [x, z] = p, base = height(x, z) - .5;
          solid(null, x, z, w * .85, d * .85, up, turn);
          L.rock.push([x, height(x, z) + up * .3, z, w * .62, up * .75, d * .62, turn]);
        }
        for (let k = 0, n = Math.round(s.r / 2.6); k < n; k++) {
          const p = spot(1); if (!p) continue;
          const [x, z] = p, y = height(x, z), h = 5.5 + r() * 4;
          solid(null, x, z, .6, .6, h);
          L.trunk.push([x, y + h / 2 - .2, z, 1, h + .4, 1]);
          for (let f = 0; f < 6; f++) { const b = f / 6 * 6.283 + r() * .4; L.frond.push([x + Math.cos(b) * 1.6, y + h - .25, z - Math.sin(b) * 1.6, 3.4, .12, .9, b, -.32]); }
        }
      }

      const cube = new THREE.BoxGeometry(1, 1, 1);
      for (const [kind, colour] of Object.entries({ concrete: 0xaeb0a6, roof: 0x5f6b62, wood: 0x8a6239, sand: 0xc3ad7c, stone: 0xa79d8a, metal: 0x78838c, red: 0xa8503c, tar: 0x4a4d52, stripe: 0xe8e4d0, frond: 0x3f9038 })) if (L[kind].length) crowd(group, cube, colour, L[kind]);
      crowd(group, new THREE.DodecahedronGeometry(1), 0x8b8782, L.rock);
      crowd(group, new THREE.CylinderGeometry(.2, .34, 1, 7), 0x7a5a38, L.trunk);
      crowd(group, new THREE.ConeGeometry(1, 1, 4), 0xc9a24a, L.thatch);
      drawLand(group);
      const bed = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshLambertMaterial({ color: 0x2b5560 }));
      bed.rotation.x = -PI / 2; bed.position.y = -.02; bed.userData.themeDecor = true; group.add(bed);
      seaTex = waveTexture();
      const sea = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshLambertMaterial({ map: seaTex, transparent: true, opacity: .82, depthWrite: false }));
      sea.rotation.x = -PI / 2; sea.position.y = WATER; sea.userData.themeDecor = true; group.add(sea);
      for (const col of MAP_COLLIDERS[ID]) col.tall = true;                       // up a hill a floor is still a floor
    },
  });
  const g = MAP_GROUPS[ID];
  g.userData.viewFar = 3500; g.userData.viewNear = .12; g.userData.vast = true;
  g.userData.vehiclePads = kinds => PADS.filter(p => kinds[p[0]]).map(([kind, x, z, yaw]) => [kind, x, z, yaw]);   // (public/vehicles.js)
  MAP_BOT_BOUNDS[ID] = { halfX: 650, halfZ: 700 };

  // ── wading ──
  MAP_MECH[ID] = {
    reset() { said = false; _gimSlowState.map = null; },
    update(dt) {
      if (seaTex) { seaTex.offset.x += dt * .012; seaTex.offset.y += dt * .007; }
      if (!match || match.type !== 'br' || match.over || inLobby || countdownActive) return;
      if (!said) { said = true; showAnnouncement('🏝️ ISLAND WAR', 'Take a plane or a hovercraft · wading is slow', '#5fd0ff', 3600); }
      _gimSlowState.map = ID; _gimSlowState.v = _mechFeetY() < WATER - .35 ? .55 : 1;
      for (const b of gameBots) b._gimSlow = (b.y || 0) < WATER - .35 ? .6 : 1;
    },
  };
})();
