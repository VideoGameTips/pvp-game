// 🌋 VOLCANO ISLAND: King of the Hill on one big volcano in a sea of lava. After a minute the lava starts to rise, so all
// hundred fighters are pushed up the mountain until the last fight is round the crater. No vehicles: a helicopter could
// hover over the lava for ever.
(() => {
  'use strict';
  if (!window.PVP_CORE_KIT) return;
  const { map } = window.PVP_CORE_KIT;
  const ID = 'volcano_isle', HALF = 210, CELL = 3.5;
  const SEA = .6, TOP = 36, WAIT = 60, RISE = 420;          // lava height at the start and at the end (m), quiet time and climbing time (s)

  const seeded = n => { let s = n; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ── the land, from the middle out: [distance, height] ──
  const PROFILE = [[0, 40], [15, 40], [27, 48], [40, 46.5], [60, 36], [95, 20], [122, 10], [158, 5], [174, 0], [400, 0]];
  function height(x, z) {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    const coast = (9 * Math.sin(3 * a + 1) + 5 * Math.sin(7 * a + 2)) * ease(30, 90, r);      // (no mountain is round)
    const d = r + coast;
    let i = 0;
    while (i < PROFILE.length - 2 && d > PROFILE[i + 1][0]) i++;
    const [r0, h0] = PROFILE[i], [r1, h1] = PROFILE[i + 1];
    let h = h0 + (h1 - h0) * Math.max(0, Math.min(1, (d - r0) / (r1 - r0)));
    const slopes = ease(34, 55, r) * (1 - ease(120, 150, r));
    h += Math.sin(a * 9 + r * .03) * 2.1 * slopes + Math.sin(x * .11) * Math.sin(z * .13) * 1.1 * ease(20, 45, r) * (1 - ease(150, 168, r));
    return Math.max(0, h);
  }

  let lava = null, lavaTex = null;
  const S = { t: 0, lava: SEA, tick: 0, said: 0 };

  function lavaTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), r = seeded(99);
    g.fillStyle = '#ff5a12'; g.fillRect(0, 0, 256, 256);
    for (const [n, colour, size] of [[90, '#ffa21f', 22], [40, '#ffd84a', 9], [120, '#5a1608', 24], [70, '#2a0d08', 15]]) {
      g.fillStyle = colour;
      for (let i = 0; i < n; i++) { const x = r() * 256, y = r() * 256, w = size * (.4 + r()); for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { g.beginPath(); g.ellipse(x + dx, y + dy, w, w * .6, r() * 3.14, 0, 7); g.fill(); } }
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(36, 36); if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  // pale gravel, 9 m to a tile: it only darkens and speckles the colours underneath
  function gravelTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), r = seeded(31);
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 256, 256);
    for (const [n, ink, size] of [[2600, ['#ffffff', '#b4b4b4', '#c8c8c8'], 4], [260, ['#8c8c8c', '#a2a2a2'], 8]]) for (let i = 0; i < n; i++) { g.fillStyle = ink[Math.floor(r() * ink.length)]; g.fillRect(r() * 256, r() * 256, 1 + r() * size, 1 + r() * size * .7); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function drawLand(group) {
    const n = Math.round(HALF * 2 / CELL) + 1, pos = [], col = [], uv = [], idx = [], r = seeded(5), c = new THREE.Color();
    const bands = [[0, 0x2b2320], [2.5, 0x6b5a45], [7, 0x4d6b34], [18, 0x5b6236], [26, 0x574a41], [40, 0x3b332f], [50, 0x4a2a22]];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = -HALF + i * CELL, z = -HALF + j * CELL, y = height(x, z);
      pos.push(x, y + .012, z); uv.push(x / 9, z / 9);
      let k = 0; while (k < bands.length - 2 && y > bands[k + 1][0]) k++;
      c.setHex(bands[k][1]).lerp(new THREE.Color(bands[k + 1][1]), Math.max(0, Math.min(1, (y - bands[k][0]) / (bands[k + 1][0] - bands[k][0]))));
      if (Math.hypot(x, z) < 17) c.setHex(0x8a3418);                              // the crater floor still glows
      c.multiplyScalar(1.15 + r() * .2);
      col.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, d = a + n; idx.push(a, d, b, b, d, d + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, map: gravelTexture() })); mesh.userData.themeDecor = true; mesh.receiveShadow = true; group.add(mesh);
  }

  // many copies of one shape, drawn in one go
  function crowd(group, geo, mat, list) {
    const mesh = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
    list.forEach(([x, y, z, sx, sy, sz, ry = 0, rz = 0], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, rz); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
    mesh.userData.themeDecor = true; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
  }

  map(ID, {
    name: 'Volcano Island', big: true, spawn: 12, sky: 0xc9785a, zen: 0x4a2b46, music: 'forge', wall: 220,
    outline: [[-HALF, HALF], [HALF, HALF], [HALF, -HALF], [-HALF, -HALF]], fog: [180, 800], fx: [], snd: { wind: .12 },
    desc: 'Volcano Island: one great volcano in a sea of lava that slowly rises. King of the Hill only.',
    light: () => { mapAmbient.intensity = .6; mapSkyFill.intensity = .6; mapSkyFill.color.setHex(0xffd9c0); mapSkyFill.groundColor.setHex(0xaa4422); sun.intensity = 1.35; sun.color.setHex(0xffd0a0); },
    skin: g => { for (const o of g.children) if (o.isMesh && !o.userData.themeDecor && !o.isInstancedMesh) o.visible = false; },   // the land and the rocks below are what you see
    draw: K => {
      const group = MAP_GROUPS[ID], r = seeded(777), rocks = [], trunks = [], fronds = [], pillars = [];
      MAP_TERRAIN[ID] = (x, z) => height(x, z);
      MAP_TERRAIN[ID].unsafe = (x, z) => height(x, z) < S.lava + 2.5;           // (nobody is put down in the lava: brSpawnSpot)
      // something solid standing on the slope: from just under the lowest ground it covers to `up` above the highest
      const solid = (x, z, w, d, up, turn = 0) => {
        const hs = [height(x, z), height(x - w / 2, z - d / 2), height(x + w / 2, z - d / 2), height(x - w / 2, z + d / 2), height(x + w / 2, z + d / 2)];
        const base = Math.min(...hs) - .3, top = Math.max(...hs) + up;
        K.one(x, z, w, d, top, base, turn);
        return { base, top };
      };
      // boulders: the cover
      for (let i = 0, placed = 0; i < 4000 && placed < 330; i++) {
        const a = r() * 6.283, d = 20 + Math.sqrt(r()) * 148, x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (height(x, z) < 2) continue;
        const w = 1.6 + r() * 3.2, deep = 1.6 + r() * 3, h = r() < .65 ? 1 + r() * .6 : 2.1 + r() * 1.4, turn = r() * 3.14;
        const { base, top } = solid(x, z, w * .85, deep * .85, h, turn);
        rocks.push([x, (top + base) / 2, z, w * .62, (top - base) * .62, deep * .62, turn]); placed++;
      }
      // the broken ring of a temple round the crater, for the last fight
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * 6.283 + .1, x = Math.cos(a) * 33, z = Math.sin(a) * 33, h = i % 3 === 0 ? 1.3 : 3 + r() * 2;
        const { base, top } = solid(x, z, 1.8, 1.8, h);
        pillars.push([x, (top + base) / 2, z, 1, top - base, 1]);
      }
      // old walls on the slopes, long enough to fight along
      for (let i = 0; i < 46; i++) {
        const a = i / 46 * 6.283 + r() * .1, d = [58, 92, 128][i % 3] + r() * 9, x = Math.cos(a) * d, z = Math.sin(a) * d, len = 6 + r() * 5, turn = -a + 1.571;
        const { base, top } = solid(x, z, len, 1.2, 1.5 + r() * .7, turn);
        pillars.push([x, (top + base) / 2, z, len / 1.8, top - base, .7, turn]);
      }
      // palms on the shore
      for (let i = 0, placed = 0; i < 1500 && placed < 130; i++) {
        const a = r() * 6.283, d = 112 + r() * 56, x = Math.cos(a) * d, z = Math.sin(a) * d, y = height(x, z);
        if (y < 2.5) continue;
        const h = 5 + r() * 3.5;
        solid(x, z, .6, .6, h);
        trunks.push([x, y + h / 2 - .2, z, 1, h + .4, 1]);
        for (let k = 0; k < 6; k++) { const b = k / 6 * 6.283 + r() * .4; fronds.push([x + Math.cos(b) * 1.5, y + h - .25, z - Math.sin(b) * 1.5, 3.2, .12, .8, b, -.32]); }
        placed++;
      }
      const flat = colour => new THREE.MeshLambertMaterial({ color: colour, flatShading: true });
      crowd(group, new THREE.DodecahedronGeometry(1), flat(0x4b423d), rocks);
      crowd(group, new THREE.BoxGeometry(1.8, 1, 1.8), flat(0x8d7f70), pillars);
      crowd(group, new THREE.CylinderGeometry(.2, .32, 1, 7), flat(0x6a4b30), trunks);
      crowd(group, new THREE.BoxGeometry(1, 1, 1), flat(0x3f7a32), fronds);
      drawLand(group);
      lavaTex = lavaTexture();
      lava = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshBasicMaterial({ map: lavaTex }));
      lava.rotation.x = -Math.PI / 2; lava.position.y = SEA; lava.userData.themeDecor = true; group.add(lava);
      for (const col of MAP_COLLIDERS[ID]) col.tall = true;                       // up a mountain a floor is still a floor
      K.mark('Crater', 0, 0, height(0, 0));
    },
  });
  const g = MAP_GROUPS[ID];
  g.userData.viewFar = 1800; g.userData.vast = true;
  MAP_BOT_BOUNDS[ID] = { halfX: 180, halfZ: 180 };

  // ── the rising lava ──
  const SAYS = [
    [3, '🌋 VOLCANO ISLAND', 'The lava starts to rise in one minute', '#ffaa44'],
    [WAIT, '🌋 THE LAVA IS RISING', 'Get to higher ground', '#ff6a22'],
    [WAIT + RISE / 2, '🌋 HALFWAY UP', 'The island is shrinking', '#ff6a22'],
    [WAIT + RISE, '👑 FIGHT FOR THE SUMMIT', 'The lava has stopped', '#ffcc44'],
  ];
  MAP_MECH[ID] = {
    reset() { S.t = 0; S.lava = SEA; S.tick = 0; S.said = 0; if (lava) lava.position.y = SEA; },
    update(dt) {
      if (lavaTex) { lavaTex.offset.x += dt * .006; lavaTex.offset.y += dt * .004; }
      if (!match || match.type !== 'br' || match.over || inLobby || countdownActive) return;
      S.t += dt;
      while (S.said < SAYS.length && S.t >= SAYS[S.said][0]) { const [, a, b, c] = SAYS[S.said++]; showAnnouncement(a, b, c, 3200); }
      S.lava = SEA + (TOP - SEA) * Math.max(0, Math.min(1, (S.t - WAIT) / RISE));
      lava.position.y = S.lava;
      // bots whose ground is about to go under walk uphill, whatever else they were doing
      for (const bot of gameBots) {
        if (bot.dead || height(bot.x, bot.z) > S.lava + 4) continue;
        const d = Math.hypot(bot.x, bot.z) || 1, step = 5.5 * dt;
        bot.x -= bot.x / d * step; bot.z -= bot.z / d * step;
        bot.y = Math.max(bot.y || 0, height(bot.x, bot.z));
      }
      S.tick += dt;
      if (S.tick < .25) return;
      S.tick = 0;
      if (_mechCanHurt() && _mechFeetY() < S.lava + .05) _mechHurtPlayer(15, 'lava');
      for (const bot of gameBots) if (!bot.dead && (bot.y || 0) < S.lava - .05) _mechHurtBot(bot, 15, 'lava');
    },
  };
})();
