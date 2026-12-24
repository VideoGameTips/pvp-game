// THE HALL OF THE BOSS FIGHTS: a round arena at night. Plates in the shape of cake slices on the floor, a wall of armour with a running light band, full
// stands behind it, floodlights over everything. The lamps take the colour of the boss you came for: BOSS_HALL.paint(color).
// What is solid: the wall, six pillars, six low walls, and the block the boss stands on. All the rest is looks.
const BOSS_HALL = (() => {
  'use strict';
  const { seeded, fill, pick, rivet, speckle } = DECOR, ID = 'boss_arena', R = 62, N = 56, TURN = Math.PI * 2, HALF = TURN / N / 2;
  const solid = { wall: [], gate: [], pillar: [], low: [] };
  const lamp = new THREE.MeshBasicMaterial(), tinted = [lamp];                        // everything that shines in the colour of the boss
  const paint = color => { for (const m of tinted) m.color.set(color).lerp(new THREE.Color('#ffffff'), .12); };
  const at = (a, r, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r];

  _BESPOKE[ID] = () => {
    const K = _bkBegin(ID, R * 2 + 16, R * 2 + 16, 0x2a2d34), put = (kind, a, r, w, h, d) => solid[kind].push(K.box(Math.sin(a) * r, 0, Math.cos(a) * r, w, h, d, 0x59626e, a));
    for (const list of Object.values(solid)) list.length = 0;
    for (let i = 0; i < N; i++) put(i % 7 ? 'wall' : 'gate', i / N * TURN, R, TURN * R / N + .8, 11, 2.4);      // straight pieces round a circle
    for (let i = 0; i < 6; i++) { put('pillar', (i + .5) / 6 * TURN, 27, 3.4, 7, 3.4); put('low', i / 6 * TURN, 44, 7, 1.7, 1.6); }
    for (const c of MAP_COLLIDERS[ID]) if (c.max.y > 10) c.max.y = 90;                                           // (no blast throws you over the wall: out there nobody could end the fight)
    K.box(0, 0, 0, 7, 2.6, 7, 0x1c2027);                                                                         // under the boss: you cannot walk through it, and it is low enough for everything it fires
    MAP_GROUPS[ID]._skyColor = 0x141b33;
  };
  planOwnMap(ID);

  // ── the pictures ──
  const plate = (g, r, x, y, w, h, tones, bolts = true) => {
    fill(g, '#1f242b', x, y, w, h); fill(g, pick(r, tones), x + 2, y + 2, w - 4, h - 4); fill(g, 'rgba(255,255,255,.16)', x + 2, y + 2, w - 4, 2); fill(g, 'rgba(0,0,0,.25)', x + 2, y + h - 5, w - 4, 3);
    if (bolts) for (const [a, b] of [[9, 9], [w - 11, 9], [9, h - 11], [w - 11, h - 11]]) rivet(g, x + a, y + b);
  };
  const stripes = (g, x, y, w, h, step = h) => {                                    // black and yellow
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fill(g, '#e8b52a', x, y, w, h); g.fillStyle = '#20242a';
    for (let i = -1; i * step < w + h; i += 2) { g.beginPath(); g.moveTo(x + i * step, y + h); g.lineTo(x + (i + 1) * step, y + h); g.lineTo(x + (i + 1) * step + h, y); g.lineTo(x + i * step + h, y); g.fill(); }
    g.restore();
  };
  const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
  const rust = (g, r, w, h, n) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h * .8, l = 30 + r() * 90, k = g.createLinearGradient(0, y, 0, y + l); k.addColorStop(0, 'rgba(20,16,14,.32)'); k.addColorStop(1, 'rgba(20,16,14,0)'); g.fillStyle = k; g.fillRect(x, y, 2 + r() * 7, l); } };
  const STEEL = ['#6d7885', '#66717e', '#75808d', '#606b77'], DARK = ['#434c57', '#3d4650', '#48525d'];
  const PICTURES = {
    floor: [1024, 1024, (g, r, w, h) => {                                             // a twelfth of the round floor, 31 m deep: it narrows towards the middle, as the plates do
      for (let row = 0; row < 5; row++) for (let i = 0; i < 4; i++) plate(g, r, i * w / 4, row * h / 5, w / 4, h / 5, ['#5b6572', '#626c79', '#56606c', '#687380']);
      speckle(g, r, w, 1600);
      for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 90, k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, 'rgba(18,20,26,.30)'); k.addColorStop(1, 'rgba(18,20,26,0)'); g.fillStyle = k; g.fillRect(x - q, y - q, q * 2, q * 2); }
      g.strokeStyle = 'rgba(210,220,235,.20)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 60); g.stroke(); }
    }],
    wall: [512, 720, (g, r, w, h) => {
      fill(g, '#2b3139', 0, 0, w, h);
      for (const i of [0, 1]) { plate(g, r, i * w / 2, 150, w / 2, 170, STEEL); plate(g, r, i * w / 2, 320, w / 2, 210, STEEL); }
      plate(g, r, 0, 530, w, 60, DARK, false); stripes(g, 0, 590, w, 34); plate(g, r, 0, 624, w, 96, DARK);
      plate(g, r, 0, 0, w, 40, DARK, false); fill(g, '#14181d', 0, 40, w, 110);       // (the light band hangs in front of this)
      for (let i = 0; i < 7; i++) { fill(g, '#1c2127', 300, 360 + i * 20, 170, 11); fill(g, 'rgba(255,255,255,.12)', 300, 371 + i * 20, 170, 2); }      // an air vent
      rust(g, r, w, h, 26); speckle(g, r, w, 500);
    }],
    gate: [512, 720, (g, r, w, h) => {
      PICTURES.wall[2](g, r, w, h); fill(g, '#20252b', 40, 190, 432, 530); stripes(g, 40, 190, 432, 530, 40); fill(g, '#15191e', 70, 220, 372, 500);
      for (let y = 226; y < h; y += 26) { fill(g, '#7b8794', 74, y, 364, 22); fill(g, 'rgba(255,255,255,.20)', 74, y, 364, 3); fill(g, 'rgba(0,0,0,.30)', 74, y + 17, 364, 5); }
      g.fillStyle = 'rgba(232,181,42,.92)'; star(g, 256, 450, 104); g.fillStyle = 'rgba(32,36,42,.95)'; star(g, 256, 450, 66); rust(g, r, w, h, 14);
    }],
    pillar: [256, 512, (g, r, w, h) => { plate(g, r, 0, 0, w, 90, DARK); plate(g, r, 0, 90, w, 150, STEEL); plate(g, r, 0, 240, w, 150, STEEL); stripes(g, 0, 390, w, 34); plate(g, r, 0, 424, w, 88, DARK); rust(g, r, w, h, 12); speckle(g, r, w, 300); }],
    low: [512, 128, (g, r, w, h) => { for (const i of [0, 1, 2]) plate(g, r, i * w / 3, 0, w / 3, h, ['#8b929b', '#828a93', '#959ca5']); stripes(g, 0, 12, w, 30); speckle(g, r, w, 260); rust(g, r, w, h, 10); }],
    banner: [256, 512, (g, r, w, h) => {
      const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, '#ffffff'); k.addColorStop(1, '#c4c4c4'); g.fillStyle = k; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++) fill(g, 'rgba(0,0,0,.08)', i * w / 6, 0, w / 14, h); fill(g, '#20242a', 0, 0, w, 16); fill(g, '#20242a', 0, h - 40, w, 10);
      g.fillStyle = '#20242a'; star(g, 128, 100, 44); g.fillRect(58, 190, 140, 104); g.fillRect(84, 294, 88, 40); fill(g, '#ffffff', 78, 222, 38, 30); fill(g, '#ffffff', 140, 222, 38, 30);      // a star and the head of a robot
      for (let i = 0; i < 4; i++) fill(g, '#ffffff', 92 + i * 20, 304, 10, 30); fill(g, '#20242a', 122, 160, 12, 32);
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(68, 370 + i * 26); g.lineTo(128, 396 + i * 26); g.lineTo(188, 370 + i * 26); g.lineTo(188, 382 + i * 26); g.lineTo(128, 408 + i * 26); g.lineTo(68, 382 + i * 26); g.fill(); }
    }],
    band: [1024, 64, (g, r, w, h) => {                                                 // the running lights: arrows, a star, arrows, a piece of sushi
      fill(g, '#0c0f14', 0, 0, w, h); g.fillStyle = '#ffffff';
      const arrows = (x, n) => { for (let i = 0; i < n; i++) { const p = x + i * 40; g.globalAlpha = .35 + .65 * i / n; g.beginPath(); g.moveTo(p, 12); g.lineTo(p + 16, 12); g.lineTo(p + 32, 32); g.lineTo(p + 16, 52); g.lineTo(p, 52); g.lineTo(p + 16, 32); g.fill(); } g.globalAlpha = 1; };
      arrows(20, 10); star(g, 470, 34, 25); arrows(540, 10); g.beginPath(); g.roundRect(962, 32, 52, 20, 8); g.fill(); fill(g, '#ff7a5a', 958, 16, 60, 18); fill(g, '#ffd2c4', 972, 16, 6, 18); fill(g, '#ffd2c4', 992, 16, 6, 18);
    }],
    crowd: [1024, 512, (g, r, w, h) => {
      fill(g, '#0d1120', 0, 0, w, h);
      for (let row = 0; row < 15; row++) {
        const y = 26 + row * 33; fill(g, '#1b2136', 0, y + 14, w, 20); fill(g, '#2a3350', 0, y + 14, w, 2);
        for (let x = (row % 2) * 11; x < w; x += 22) {
          if (r() < .07) continue; const c = pick(r, ['#5a3a48', '#36507a', '#6a5a34', '#3a6656', '#5a4a80', '#74443a', '#4a5064', '#80704a']), px = x + r() * 5, up = r() < .2 ? 5 : 0;
          g.fillStyle = c; g.beginPath(); g.roundRect(px, y - up, 15, 18 + up, 5); g.fill(); g.fillStyle = pick(r, ['#a8795a', '#8a5e44', '#c49a78', '#6a4a38']); g.beginPath(); g.arc(px + 7.5, y - 5 - up, 5, 0, 7); g.fill();
          if (up) { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(px + 1, y); g.lineTo(px - 3, y - 15); g.moveTo(px + 14, y); g.lineTo(px + 18, y - 15); g.stroke(); }
          if (r() < .05) { g.fillStyle = pick(r, ['#ffffff', '#bfe6ff', '#ffe08a', '#ff9ad0']); g.fillRect(px + 5, y - 16 - up, 5, 6); }
        }
      }
    }],
    flood: [256, 128, (g, r, w, h) => { fill(g, '#2a2f38', 0, 0, w, h); for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) { const cx = 32 + x * 64, cy = 32 + y * 64, k = g.createRadialGradient(cx, cy, 4, cx, cy, 30); k.addColorStop(0, '#ffffff'); k.addColorStop(.7, '#fff3d0'); k.addColorStop(1, '#7a6a48'); g.fillStyle = k; g.beginPath(); g.arc(cx, cy, 28, 0, 7); g.fill(); } }],
  };
  const picture = (name, repeat) => { const [w, h, draw] = PICTURES[name], t = paintedTexture(w, h, g => draw(g, seeded(name.length * 977 + 31), w, h), repeat); t.anisotropy = 8; t.userData.mapSurface = true; return t; };

  // a round strip seen from inside: `r0` below, `r1` above; its picture goes `times` round
  const round = (mat, r0, r1, y, h, times, group, seg = N) => {
    const geo = new THREE.CylinderGeometry(r1, r0, h, seg, 1, true, HALF), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * times);
    const m = new THREE.Mesh(geo, mat); m.position.y = y + h / 2; mat.side = THREE.BackSide; group.add(m); return m;
  };
  dressMapWith(ID, function* () {
    const G = MAP_GROUPS[ID];
    // what is solid gets its picture
    for (const [kind, list] of Object.entries(solid)) {
      const mat = new THREE.MeshLambertMaterial({ map: picture(kind) }), [w, h, d] = { wall: [TURN * R / N + .8, 11, 2.4], gate: [TURN * R / N + .8, 11, 2.4], pillar: [3.4, 7, 3.4], low: [7, 1.7, 1.6] }[kind];
      for (const m of list) { m.geometry = new THREE.BoxGeometry(w, h, d); m.material = mat; m.receiveShadow = true; }
      yield;
    }
    // the floor: rings of plates, their picture running from the wall to the middle
    const p = [], uv = [], rings = [0, 6, 12, 18, 24, 31, 38, 46, 54, R + .5], S = 96;
    const corner = (i, k) => { const a = i / S * TURN; p.push(Math.sin(a) * rings[k], 0, Math.cos(a) * rings[k]); uv.push(i / S * 12, rings[k] / 31); };
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < S; i++) for (const [a, b] of [[i, k], [i, k + 1], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i + 1, k]]) corner(a, b);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals();
    const floor = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: picture('floor', 1) })); floor.position.y = .02; floor.receiveShadow = true; G.add(floor);
    const flat = (r0, r1, mat, y = .04) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 96), mat); m.rotation.x = -Math.PI / 2; m.position.y = y; m.userData.mapGlow = true; G.add(m); };
    const line = new THREE.MeshBasicMaterial({ color: 0xb8c4d4, transparent: true, opacity: .5, depthWrite: false });
    flat(9.7, 10.2, lamp); flat(57.8, 58.2, lamp); for (const r of [22, 34, 46]) flat(r - .12, r + .12, line);
    yield;
    // the wall: a band of running light, a lit line under it and one along the top, banners between the gates
    const inner = R - 1.2, near = q => (inner - q) / Math.cos(HALF), band = new THREE.MeshBasicMaterial({ map: picture('band', 1) });
    round(band, near(.08), near(.08), 8.95, 1.25, 10, G).onBeforeRender = () => { band.map.offset.x = performance.now() / 14000 % 1; };
    round(lamp, near(.06), near(.06), 8.5, .14, 1, G); round(lamp, near(.02), near(.02), 10.86, .14, 1, G); lamp.side = THREE.DoubleSide;
    const cloth = new THREE.MeshLambertMaterial({ map: picture('banner'), side: THREE.DoubleSide, emissive: 0x181818 });
    tinted.push(band, cloth);
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TURN, m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), cloth); m.position.set(...at(a, inner - .25, 5.6)); m.rotation.y = a + Math.PI; m.userData.mapStatic = true; G.add(m); }
    // lit edges on the pillars
    for (let i = 0; i < 6; i++) for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const a = (i + .5) / 6 * TURN, m = new THREE.Mesh(new THREE.BoxGeometry(.16, 4.1, .16), lamp), x = sx * 1.7, z = sz * 1.7, [cx, , cz] = at(a, 27);
      m.position.set(cx + x * Math.cos(a) + z * Math.sin(a), 3.7, cz - x * Math.sin(a) + z * Math.cos(a)); m.rotation.y = a; m.userData.mapStatic = m.userData.mapGlow = true; G.add(m);
    }
    yield;
    // behind the wall: the stands, their roof, the floodlights and two crossing beams
    round(new THREE.MeshBasicMaterial({ map: picture('crowd', 1), fog: false }), R + 1, R + 25, 11, 15, 14, G); round(new THREE.MeshBasicMaterial({ color: 0x0a0d18, fog: false }), R + 25, R + 16, 26, 4, 1, G);
    round(new THREE.MeshBasicMaterial({ color: 0x39456a, fog: false }), R + 16, R + 16, 29.4, .7, 1, G);
    const lights = new THREE.MeshBasicMaterial({ map: picture('flood'), fog: false }); lights.map.userData.mapSurface = true;
    const beam = new THREE.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: .05, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) / 8 * TURN, m = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), lights); m.position.set(...at(a, R + 14, 33)); m.lookAt(0, 0, 0); m.userData.mapStatic = true; G.add(m);
      if (i % 2) continue;
      const from = new THREE.Vector3(...at(a, R + 13, 33)), to = new THREE.Vector3(0, 0, 0), len = from.distanceTo(to), cone = new THREE.Mesh(new THREE.ConeGeometry(9, len, 20, 1, true), beam);
      cone.position.copy(from).lerp(to, .5); cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), from.clone().sub(to).normalize()); cone.userData.mapGlow = true; cone.raycast = () => {}; G.add(cone);
    }
    G.userData.relight = () => { mapAmbient.intensity = .62; mapSkyFill.intensity = .75; mapSkyFill.color.setHex(0xdfe8ff); mapSkyFill.groundColor.setHex(0x6a5c50); sun.intensity = 1.2; sun.color.setHex(0xfff4e2); };
    _ap(ID, { fog: [110, 330], zen: 0x04060f, gusty: 0, fx: ['dustgold'], snd: { crowd: .1, hum: [60, .02], ev: [] } });
    paint('#ffa03a');
  });
  return { paint };
})();
