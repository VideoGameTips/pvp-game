// 🌄 VASTLANDS: a huge open country, built for a long run. The two spawn pads are about 435 m apart, which is close to a minute of running flat out (7.3 m/s), with a
// road down the middle, a hill in the heart of it, villages, farms, woods and lookouts to fight over on the way. Large: 5v5 and 10v10. It stands on the same kit as
// the blockouts (public/core-maps.js) and is point-symmetric like them (turn it half a circle and it is the same), so neither end has the better country.
// What can be touched is a collider; what is only looked at (road, dashes, tree tops, hay) is not.
(() => {
  'use strict';
  if (!window.PVP_CORE_KIT) return;
  const { map } = window.PVP_CORE_KIT;
  const ID = 'vastlands', HX = 200, HZ = 220;

  // ── surfaces, drawn once, 4 m to a tile ──
  const seeded = n => { let s = n; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function surface(base, specks, seed, seam = 0, seamInk = 'rgba(0,0,0,.2)') {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = seeded(seed);
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (const [n, ink, big] of specks) for (let i = 0; i < n; i++) { g.fillStyle = ink[Math.floor(r() * ink.length)]; g.fillRect(r() * 256, r() * 256, 1 + r() * big, 1 + r() * big * 0.7); }
    if (seam) { g.strokeStyle = seamInk; g.lineWidth = 3; for (let k = 0; k <= 256; k += seam) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const lit = tex => new THREE.MeshLambertMaterial({ map: tex });
  const flat = color => new THREE.MeshLambertMaterial({ color });
  let M = null;
  const mats = () => M || (M = {
    grass: lit(surface('#6f8f4a', [[2600, ['rgba(40,70,20,.22)', 'rgba(150,185,90,.2)', 'rgba(95,120,55,.2)'], 3], [160, ['rgba(120,100,60,.25)'], 5]], 7)),
    stone: lit(surface('#a39c8c', [[1400, ['rgba(40,36,30,.12)', 'rgba(255,255,255,.1)'], 4]], 13, 128, 'rgba(60,54,44,.25)')),
    wood: lit(surface('#9a7248', [[900, ['rgba(50,30,10,.2)', 'rgba(210,170,110,.15)'], 6]], 29, 64, 'rgba(50,30,10,.3)')),
    rock: lit(surface('#85817a', [[1800, ['rgba(30,30,30,.18)', 'rgba(255,255,255,.1)'], 5]], 31)),
    hill: lit(surface('#8fa65a', [[2400, ['rgba(60,80,25,.2)', 'rgba(190,200,110,.22)', 'rgba(120,140,60,.2)'], 3], [200, ['rgba(150,125,70,.28)'], 5]], 17)),
    leaf: flat(0x3f6f35), leaf2: flat(0x56853c), bark: flat(0x5a4330), hay: flat(0xd1b45a), road: flat(0x5b5e64), line: flat(0xe8e4d0),
  });
  const retile = m => {                                                                                   // a box's pattern laid in world metres, whatever its size
    const gp = m.geometry && m.geometry.type === 'BoxGeometry' && m.geometry.parameters; if (!gp) return;
    const geo = m.geometry.clone(), uv = geo.attributes.uv, d = [[gp.depth, gp.height], [gp.depth, gp.height], [gp.width, gp.depth], [gp.width, gp.depth], [gp.width, gp.height], [gp.width, gp.height]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * d[f][0] / 4, uv.getY(i) * d[f][1] / 4); }
    m.geometry = geo;
  };
  const group = () => MAP_GROUPS[ID];
  const decor = (geo, mat, x, y, z, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.userData.themeDecor = true; m.userData.mapStatic = true; m.castShadow = true; group().add(m); return m; };
  const coneGeo = new THREE.ConeGeometry(2.6, 5.6, 7), coneGeo2 = new THREE.ConeGeometry(1.9, 4.4, 7), ballGeo = new THREE.IcosahedronGeometry(3, 0);

  map(ID, {
    name: 'Vastlands', big: true, spawn: 12, screenZ: 198, screenW: 34, outline: [[-HX, HZ], [HX, HZ], [HX, -HZ], [-HX, -HZ]], wall: 9, sky: 0x86b6ea, zen: 0x4a82cc, music: 'forge',
    fog: [220, 760], fx: [], snd: { wind: 0.1 },
    desc: 'Vastlands: a huge open country, nearly a minute of running from one end to the other. A road, a hill in the middle, villages, farms, woods and lookouts. Large: 5v5 and 10v10.',
    light: () => { mapAmbient.intensity = 0.7; mapSkyFill.intensity = 0.75; mapSkyFill.color.setHex(0xdcecff); mapSkyFill.groundColor.setHex(0x78885a); sun.intensity = 1.35; sun.color.setHex(0xfff0d4); },
    skin: g => {                                                                                          // the ground its own grass, everything solid in stone, wood or rock
      const m = mats();
      for (const o of g.children) {
        if (!o.isMesh || !o.visible || o.userData.themeDecor) continue;
        if (o.userData.floor) { o.material = m.grass; continue; }
        retile(o); o.material = o.userData.mat || m.stone;
      }
    },
    draw: K => {
      const r = seeded(4242), m = mats(), taken = [];
      const free = (x, z, rad) => !taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + rad);
      const claim = (x, z, rad) => { taken.push([x, z, rad]); taken.push([-x, -z, rad]); };
      const inPad = (x, z) => Math.abs(z) > HZ - 36 && Math.abs(x) < 30;                                  // the pads and their screens stay clear
      // the road from end to end (looks only), with a dashed line
      K.paint(0, 0.025, 0, 8, 0.05, 2 * HZ - 2, 0x5b5e64);
      for (let z = -HZ + 12; z < HZ - 8; z += 14) K.paint(0, 0.06, z, 0.3, 0.04, 6, 0xe8e4d0);
      // the great hill in the heart of it: three terraces of stone with a ramp up each side
      K.one(0, 0, 46, 46, 1.4); K.one(0, 0, 32, 32, 2.8); K.one(0, 0, 18, 18, 4.5);
      K.steps(-3, 31, 'S', 0, 1.4, 8, 6); K.steps(31, -3, 'W', 0, 1.4, 8, 6);                              // a stair up each terrace, on two sides (and the twins on the others)
      K.steps(-3, 23, 'S', 1.4, 2.8, 7, 5); K.steps(23, -3, 'W', 1.4, 2.8, 7, 5);
      K.steps(-3, 16, 'S', 2.8, 4.5, 7, 4); K.steps(16, -3, 'W', 2.8, 4.5, 7, 4);
      K.look(0, 0, 8, 8, 7.2, 4.5);
      K.poi('The hill', 0, 0, 4.5); claim(0, 0, 36);
      // rises: gentle swells in the ground. A flat top with a long slope down on all four sides (about 1 in 12, you walk up it; the ramps are real slopes), so the
      // open country is not flat. Four of them, and their twins across the map
      const rise = (cx, cz, P, H, L) => {
        const before = group().children.length;
        K.b(cx, cz, P, P, H);
        K.ramp(cx, cz + P / 2 + L, 'S', H, L, P); K.ramp(cx, cz - P / 2 - L, 'N', H, L, P);
        K.ramp(cx + P / 2 + L, cz, 'W', H, L, P); K.ramp(cx - P / 2 - L, cz, 'E', H, L, P);
        for (let i = before; i < group().children.length; i++) group().children[i].userData.mat = m.hill;      // paler grass, not stone
        claim(cx, cz, P / 2 + L + 4); K.poi('The rise', cx, cz, H);
      };
      rise(-150, 140, 18, 2.2, 26); rise(150, 85, 18, 2.0, 24); rise(36, 150, 16, 2.0, 24); rise(-165, 5, 18, 2.4, 26);
      // villages: a ring of walk-through houses round a square, with cover in the lanes. Three, and their twins across the map
      const village = (cx, cz, name) => {
        const houses = [[-16, -12, 9, 8], [0, -17, 10, 7], [17, -11, 8, 9], [-18, 8, 8, 10], [18, 10, 10, 8], [-2, 17, 9, 8]];
        houses.forEach(([dx, dz, w, d], i) => {
          const doors = ['NSEW', 'EW', 'NS', 'SW', 'NE', 'NSE'][i % 6];
          K.room(cx + dx, cz + dz, w, d, { h: i % 3 === 1 ? 7 : 4.5, doors });
          if (i % 3 === 1) K.look(cx + dx, cz + dz, w + 1, d + 1, 8.4, 7.4);                                  // a taller house (its roof is a look, not a floor)
        });
        for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 5 + r() * 12; K.b(cx + Math.cos(a) * d, cz + Math.sin(a) * d, 1.6 + r() * 1.6, 1.4 + r() * 1.6, 1.2 + r() * 1.4); }
        K.b(cx, cz, 3.2, 3.2, 1.0); K.look(cx, cz, 1, 1, 3.4, 1.0);                                           // the well
        claim(cx, cz, 30); K.poi(name, cx, cz);
      };
      village(-95, 85, 'The village'); village(105, 150, 'The river village'); village(-120, -25, 'The west village');
      // farms: a field of hay bales and a barn you can walk through, two of them
      const farm = (cx, cz, name) => {
        K.room(cx, cz, 18, 11, { h: 6, doors: 'NS' }); K.look(cx, cz, 19, 12, 7.6, 6);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = cx + 16 + j * 5, z = cz - 8 + i * 5; K.b(x, z, 2.6, 1.8, 1.5); K.look(x, z, 2.6, 1.8, 2.1, 1.5); }
        for (let i = 0; i < 5; i++) K.b(cx - 14 + i * 3, cz + 9, 0.4, 0.4, 1.2);                              // fence posts
        claim(cx, cz, 26); K.poi(name, cx, cz);
      };
      farm(70, 40, 'The farm'); farm(-65, 175, 'The far farm');
      // lookouts: a platform on legs with a stair up, to see down the road from
      const lookout = (x, z, name) => { K.deck(x, z, 7, 7, 6); for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.b(x + sx * 3, z + sz * 3, 0.7, 0.7, 5.6); K.steps(x + 5, z - 3, 'N', 0, 6, 12, 2.6); K.b(x, z - 3.3, 7, 0.5, 7.2, 6); claim(x, z, 14); K.poi(name, x, z, 6); };
      lookout(35, 110, 'The lookout'); lookout(-45, 20, 'The far lookout');
      // the stone ridge: a long broken wall to fight along, in three runs with gaps
      for (const [x0, z0, x1, z1] of [[-150, 45, -100, 70], [-70, 120, -30, 125], [20, -60, 55, -85]]) {
        const n = 6; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 0.7) / n, ax = x0 + (x1 - x0) * t0, az = z0 + (z1 - z0) * t0, bx = x0 + (x1 - x0) * t1, bz = z0 + (z1 - z0) * t1;
          const len = Math.hypot(bx - ax, bz - az); K.b((ax + bx) / 2, (az + bz) / 2, len, 1.6, 2.4 + (i % 3) * 0.2, 0, -Math.atan2(bz - az, bx - ax)); }
        claim((x0 + x1) / 2, (z0 + z1) / 2, 40);
      }
      // woods: trunks you can hide behind, with a crown above that is only a look. Clumps of them over the whole country
      const wood = (cx, cz, rad, count) => {
        for (let i = 0; i < count; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
          if (inPad(x, z) || Math.abs(x) > HX - 6 || Math.abs(z) > HZ - 8 || !free(x, z, 3) || Math.abs(x) < 6) continue;
          const h = 6 + r() * 4; K.b(x, z, 1.1, 1.1, h);
          for (const [px, pz, s] of [[x, z, 1], [-x, -z, -1]]) { const k = 0.8 + r() * 0.6;
            const c1 = decor(coneGeo, r() < 0.5 ? m.leaf : m.leaf2, px, h + 1.2, pz); c1.scale.setScalar(k); const c2 = decor(coneGeo2, m.leaf2, px, h + 4.2 * k, pz); c2.scale.setScalar(k); }
          taken.push([x, z, 2.4], [-x, -z, 2.4]); }
      };
      for (const [x, z, rad] of [[-150, 150, 20], [45, 190, 16], [150, 70, 22], [-35, 115, 16], [110, -45, 20], [-155, -85, 18], [30, -125, 18], [160, 190, 16]]) wood(x, z, rad, 24);
      // boulders and low cover scattered over the open ground, so no run across it is free
      for (let i = 0, placed = 0; i < 900 && placed < 110; i++) {
        const x = (r() - 0.5) * 2 * (HX - 12), z = (r() * 2 - 1) * (HZ - 10);
        if (inPad(x, z) || Math.abs(x) < 7 || !free(x, z, 9)) continue;
        const kind = r(), w = 2 + r() * 3.4, d = 2 + r() * 3.2, h = kind < 0.6 ? 1.2 + r() * 0.5 : 2.2 + r() * 1.2;
        K.b(x, z, w, d, h, 0, r() * 3.14); if (kind > 0.8) K.look(x + 0.2, z, w * 0.6, d * 0.6, h + 1.1, h, 0, 0.1);
        taken.push([x, z, 5], [-x, -z, 5]); placed++;
      }
      // the camps beside the pads, so the first stretch has something to run between
      for (const [x, z] of [[-26, 170], [28, 168], [-12, 150], [14, 148]]) K.b(x, z, 3 + r() * 2, 2.2, 1.4 + r() * 0.8);
      K.poi('Home camp', 0, 190); K.poi('The road', 4, 100); K.poi('Middle of the map', 6, 6, 0);
    },
  });
  const g = group();
  g.userData.viewFar = 720;                                                                                // the camera sees across all of it
  g.userData.vast = true;
})();
