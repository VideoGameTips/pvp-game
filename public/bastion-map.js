// Bastion Reach: a separate 10v10 valley. Sphere envelopes form the land;
// smoothing drapes the sheet, and warped creases crumple its exposed slopes.
(() => {
  'use strict';
  const ID = 'bastion_reach', HX = 360, HZ = 2500, STEP = 4, NX = 181, NZ = 1251, WALL = 1200;
  const STRETCH = 2.5;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let seed = 91377;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const roadX = z => 32 * Math.sin(z / (155 * STRETCH));
  const hash = (x, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
  const forts = [[-245, 1900, 94], [245, 1900, 106], [245, -1900, 94], [-245, -1900, 106]];
  const routes = [];
  for (const s of [-1, 1]) for (const side of [-1, 1]) {
    const top = side < 0 ? 94 : 106;
    routes.push([[s * side * 130, s * 1425, 0], [s * side * 180, s * 1288, 20],
      [s * side * 305, s * 1438, 48], [s * side * 320, s * 1763, 73], [s * side * 245, s * 1900, top]]);
  }
  function routeAt(x, z) {
    let best = { d: Infinity, h: 0 };
    for (const route of routes) for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i], dx = b[0] - a[0], dz = b[1] - a[1];
      const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
      const d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
      if (d < best.d) best = { d, h: a[2] + t * (b[2] - a[2]) };
    }
    return best;
  }
  let heights = new Float32Array(NX * NZ);
  for (let n = 0; n < 470; n++) {
    const cx = (random() * 2 - 1) * HX, cz = (random() * 2 - 1) * HZ;
    const radius = 24 + random() * 65, high = radius * (.22 + random() * .52);
    for (let j = Math.max(0, Math.floor((cz - radius + HZ) / STEP)); j <= Math.min(NZ - 1, Math.ceil((cz + radius + HZ) / STEP)); j++)
      for (let i = Math.max(0, Math.floor((cx - radius + HX) / STEP)); i <= Math.min(NX - 1, Math.ceil((cx + radius + HX) / STEP)); i++) {
        const q = 1 - ((i * STEP - HX - cx) ** 2 + (j * STEP - HZ - cz) ** 2) / radius ** 2;
        if (q > 0) heights[j * NX + i] = Math.max(heights[j * NX + i], Math.sqrt(q) * high);
      }
  }
  for (let pass = 0; pass < 3; pass++) {
    const next = new Float32Array(heights.length);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      let sum = 0, count = 0;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        sum += heights[clamp(j + dz, 0, NZ - 1) * NX + clamp(i + dx, 0, NX - 1)]; count++;
      }
      next[j * NX + i] = sum / count;
    }
    heights = next;
  }
  const sphereSheet = heights.slice();
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const index = j * NX + i, x = i * STEP - HX, z = j * STEP - HZ;
    const envelope = (sphereSheet[index] + sphereSheet[heights.length - 1 - index]) * .5;
    const folds = Math.abs(Math.sin(x / 17 + 2.6 * noise(x / 45, z / 51))) * 11 + Math.abs(Math.sin(z / 23 + x / 31)) * 5;
    let h = 2 + envelope * smooth(45, 190, Math.abs(x)) + folds * smooth(55, 180, Math.abs(x));
    h += 45 * smooth(235, 360, Math.abs(x));
    for (const [fx, fz, fy] of forts) {
      const distance = Math.hypot(x - fx, z - fz), angle = Math.atan2(z - fz, x - fx);
      const crease = 1 + smooth(40, 100, distance) * (.14 * Math.sin(angle * 7 + distance / 31) + .08 * Math.sin(angle * 11));
      h = Math.max(h, fy * (1 - smooth(30, 175, distance * crease)) + folds * .65);
    }
    const road = Math.abs(x - roadX(z));
    h *= smooth(12, 30, road);
    // Two broad paved base aprons, with no hills beneath parked aircraft.
    h *= 1 - (1 - smooth(145, 185, Math.abs(x))) * smooth(525, 580, Math.abs(z));
    const r = routeAt(x, z);
    h += (r.h - h) * (1 - smooth(9, 23, r.d));
    for (const [fx, fz, fy] of forts) h += (fy - h) * (1 - smooth(36, 51, Math.hypot(x - fx, z - fz)));
    heights[index] = h;
  }
  // Mirror the finished sheet, including its creases and flattened roads.
  for (let i = 0; i < heights.length / 2; i++) heights[heights.length - 1 - i] = heights[i];
  function ground(x, z) {
    const gx = clamp((x + HX) / STEP, 0, NX - 1), gz = clamp((z + HZ) / STEP, 0, NZ - 1);
    const i = Math.min(NX - 2, Math.floor(gx)), j = Math.min(NZ - 2, Math.floor(gz)), u = gx - i, v = gz - j, k = j * NX + i;
    const a = heights[k], b = heights[k + 1], c = heights[k + NX], d = heights[k + NX + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  const surface = document.createElement('canvas'); surface.width = surface.height = 128;
  const ctx = surface.getContext('2d'); ctx.fillStyle = '#dddddd'; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2200; i++) { const v = 155 + Math.floor(random() * 100); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(random() * 128, random() * 128, 1 + random() * 3, 1 + random() * 2); }
  const texture = new THREE.CanvasTexture(surface); texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.anisotropy = 4;
  const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true, map: texture });
  const concrete = new THREE.MeshLambertMaterial({ color: 0x777f79, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x343d3e, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  function terrain(group) {
    const grass = new THREE.Color(0x71854d), rock = new THREE.Color(0x858780), dirt = new THREE.Color(0x9e9474), color = new THREE.Color();
    for (let z0 = 0; z0 < NZ - 1; z0 += 32) for (let x0 = 0; x0 < NX - 1; x0 += 32) {
      const w = Math.min(32, NX - 1 - x0), d = Math.min(32, NZ - 1 - z0), pos = [], colors = [], indices = [], uv = [];
      for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) {
        const x = (x0 + i) * STEP - HX, z = (z0 + j) * STEP - HZ, y = ground(x, z);
        pos.push(x, y, z); uv.push(x / 12, z / 12);
        const slope = Math.hypot(ground(x + 2, z) - ground(x - 2, z), ground(x, z + 2) - ground(x, z - 2)) / 4;
        color.copy(grass).lerp(rock, smooth(.35, 1.1, slope) * .85 + smooth(70, 110, y) * .15);
        if (Math.abs(x - roadX(z)) < 14 || routeAt(x, z).d < 10) color.lerp(dirt, .85);
        color.multiplyScalar(.94 + .08 * Math.sin(x * .14) * Math.sin(z * .11)); colors.push(color.r, color.g, color.b);
      }
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + 1, c = a + w + 1; indices.push(a, c, b, b, c, c + 1); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geo.setIndex(indices); geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, terrainMat); mesh.userData.themeDecor = true; mesh.receiveShadow = true; group.add(mesh);
    }
    // A coarse non-playable mountain skirt hides the edge of the battlefield.
    const rim = [], pos = [], uv = [], colors = [], indices = [];
    for (let x = -HX; x < HX; x += 40) rim.push([x, -HZ]);
    for (let z = -HZ; z < HZ; z += 40) rim.push([HX, z]);
    for (let x = HX; x > -HX; x -= 40) rim.push([x, HZ]);
    for (let z = HZ; z > -HZ; z -= 40) rim.push([-HX, z]);
    for (let ring = 0; ring <= 16; ring++) for (const [rx, rz] of rim) {
      const t = ring / 16, x = rx * (1 + t * 2.5), z = rz * (1 + t * 1.1);
      const rise = (100 + noise(x / 180, z / 180) * 210 + Math.abs(Math.sin(x / 74 + z / 113)) * 30) * smooth(0, .55, t);
      pos.push(x, ground(rx, rz) + rise, z); uv.push(x / 12, z / 12);
      const rock = smooth(60, 200, rise); colors.push(.34 + rock * .13, .43 + rock * .04, .25 + rock * .22);
    }
    for (let r = 0; r < 16; r++) for (let i = 0; i < rim.length; i++) { const a = r * rim.length + i, b = r * rim.length + (i + 1) % rim.length, c = a + rim.length, d = b + rim.length; indices.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geo.setIndex(indices); geo.computeVertexNormals();
    const backdrop = new THREE.Mesh(geo, terrainMat); backdrop.userData.themeDecor = true; backdrop.raycast = () => {}; group.add(backdrop);
  }
  const fixedPads = [];
  sheetMap(ID, {      // (its name, sky, fog and card are in map-list.js)
    spawn: 12, outline: [[-HX, HZ], [HX, HZ], [HX, -HZ], [-HX, -HZ]], wall: WALL,
    light: () => { mapAmbient.intensity = .6; mapSkyFill.intensity = .65; mapSkyFill.color.setHex(0xddeeff); mapSkyFill.groundColor.setHex(0x727f55); sun.intensity = 1.4; sun.color.setHex(0xffedce); },
    skin: group => { for (const o of group.children) {
      if (!o.isMesh) continue;
      if (o.material?.isMeshBasicMaterial && o.userData.themeDecor) { o.material.polygonOffset = true; o.material.polygonOffsetFactor = -2; o.material.polygonOffsetUnits = -6; }
      if (o.userData.themeDecor) continue;
      if (o.userData.floor || o.geometry.parameters?.height === WALL) o.visible = false; else o.material = concrete;
    } },
    draw: K => {
      const group = MAP_GROUPS[ID]; MAP_TERRAIN[ID] = ground; ground.trees = []; terrain(group);
      const slab = (x, z, w, d, y, mat = dark) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .12, d), mat); m.position.set(x, y + .04, z); m.userData.themeDecor = true; group.add(m); };
      for (const s of [1, -1]) {
        const team = s > 0 ? 0x559fc5 : 0xc95942;
        slab(0, s * 775, 286, 390, 0);
        // Long parallel departure lanes: aircraft park at the rear, facing the valley.
        for (const x of [-125, -75, -25, 25, 75, 125]) for (let z = 590; z < 940; z += 28) K.paint(s * x, .14, s * z, .5, .03, 12, 0xc9c8b3);
        for (const x of [-143, 143]) K.paint(x, .15, s * 775, 1.2, .04, 386, team);
        for (const x of [-105, 105]) {
          K.one(s * x, s * 582, 58, 3, 8); K.one(s * x, s * 582, 62, 4, 1.3, 0);
          for (const dx of [-23, 23]) { K.one(s * (x + dx), s * 582, 7, 7, 12); K.flag(s * (x + dx), s * 582, 12, team); }
        }
        // Rear service shelters and protected infantry spawn, outside departure lanes.
        for (const x of [-100, 100]) {
          K.one(s * x, s * 976, 48, 2, 13); K.one(s * (x - 23), s * 963, 2, 28, 13); K.one(s * (x + 23), s * 963, 2, 28, 13); K.one(s * x, s * 963, 48, 28, 14, 13);
          K.paint(s * x, 12, s * 948.8, 44, 1.3, .1, team);
        }
        K.one(s * 98, s * 936, 24, 2, 4); K.mark(s > 0 ? 'Blue vehicle base' : 'Red vehicle base', s * 98, s * 956);
        for (const side of [-1, 1]) {
          const x = s * side * 245, z = s * 760, y = ground(x, z);
          slab(x, z, 54, 54, y, concrete);
          // Low firing parapets, thick rear bunker and an open road entrance.
          const outer = s * side;
          K.one(x - outer * 27, z, 2, 54, y + 1.4, y);
          K.one(x + outer * 27, z + s * 9, 2, 36, y + 1.4, y);
          for (const dx of [-15.5, 15.5]) K.one(x + dx, z - s * 27, 23, 2, y + 1.15, y);
          K.one(x - 19, z + s * 27, 16, 2, y + 2.3, y); K.one(x + 19, z + s * 27, 16, 2, y + 2.3, y);
          K.one(x, z + s * 12, 18, 2, y + 5.5, y); K.one(x - 8, z + s * 6, 2, 12, y + 5.5, y); K.one(x + 8, z + s * 6, 2, 12, y + 5.5, y); K.one(x, z + s * 6, 18, 14, y + 6.3, y + 5.5);
          for (const dx of [-21, 21]) {
            K.one(x + dx, z + s * 19, 8, 8, y + 7.5, y);
            K.one(x + dx, z + s * 19, 10, 10, y + 8, y + 7.5);
            for (const edge of [-4.5, 4.5]) K.one(x + dx + edge, z + s * 19, 1, 10, y + 9.2, y + 8);
            K.paint(x + dx, y + 6.5, z + s * 14.9, 6, 1, .15, 0x252d30);
            K.paint(x + dx, y + 3, z + s * 14.9, 6, .7, .15, team);
          }
          K.paint(x, y + 4.4, z - s * 1.1, 16, .65, .15, team);
          // Stair access to the bunker roof, outside the open gun deck.
          for (let i = 0; i < 21; i++) K.one(x + outer * 10, z + s * (i * .55 - 3), 3, .55, y + (i + 1) * .3, y);
          K.flag(x + 23, z + 23, y, team);
          fixedPads.push(['howitzer', x - 16, z - s * 13, s > 0 ? 0 : Math.PI], ['aagun', x + 16, z - s * 13, s > 0 ? 0 : Math.PI], ['mgnest', x, z - s * 20, s > 0 ? 0 : Math.PI]);
          K.mark('Mountain battery', x, z, y);
        }
      }
      // Mirrored infantry cover and ruined checkpoints along the long approach.
      for (let z = 65; z <= 475; z += 82) for (const side of [-1, 1]) {
        const x = roadX(z) + side * (24 + random() * 12), y = ground(x, z);
        K.b(x, z, 9, 2, y + 2.4, y - 1); K.b(x + side * 4, z + 5, 2, 10, y + 2.4, y - 1);
      }
      K.poi('Valley crossroads', 0, 40); K.poi('Outer flank', 155, 320);
      // Instanced forest clusters keep the distant slopes readable without thousands of draw calls.
      const trees = [];
      for (let n = 0; n < 800; n++) {
        const x = (random() * 2 - 1) * 345, z = random() * 970, y = ground(x, z);
        if (Math.abs(x - roadX(z)) < 45 || (z > 540 && Math.abs(x) < 185) || routeAt(x, z).d < 28 || forts.some(f => Math.hypot(x - f[0], z - f[1]) < 62) || Math.abs(ground(x + 3, z) - ground(x - 3, z)) > 5) continue;
        const h = 7 + random() * 9; trees.push([x, y, z, h], [-x, y, -z, h]);
      }
      const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.35, .6, 1, 5), new THREE.MeshLambertMaterial({ color: 0x5a5847 }), trees.length);
      const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), new THREE.MeshLambertMaterial({ color: 0x374e35 }), trees.length), obj = new THREE.Object3D();
      trees.forEach(([x, y, z, h], i) => { obj.position.set(x, y + h * .3, z); obj.scale.set(1, h * .6, 1); obj.updateMatrix(); trunk.setMatrixAt(i, obj.matrix); obj.position.y = y + h * .65; obj.scale.set(h * .25, h * .8, h * .25); obj.updateMatrix(); crown.setMatrixAt(i, obj.matrix); ground.trees.push([x, y, z, h / 10, 0]); });
      trunk.userData.themeDecor = crown.userData.themeDecor = true; group.add(trunk, crown);
    },
    then: (K, group) => {   // after the pads: Bastion keeps its own spawns, bounds and vehicle lines
    group.userData.viewFar = 3500; group.userData.viewNear = .12;
    MAP_SPAWNS[ID] = { ally: { x0: 86, x1: 110, z0: 951, z1: 969 }, enemy: { x0: -110, x1: -86, z0: -969, z1: -951 } };
      MAP_BOT_BOUNDS[ID] = { halfX: 350, halfZ: 2480 };
    group.userData.vehiclePads = kinds => {
      const pads = [], aircraft = Object.keys(kinds).filter(k => !kinds[k].ground && !kinds[k].fixed), land = Object.keys(kinds).filter(k => kinds[k].ground || kinds[k].fixed);
      for (const s of [1, -1]) {
        // One full-width flight line: no aircraft starts behind another aircraft.
        const widths = aircraft.map(k => Math.max(kinds[k].half[0], k === 'heli' || k === 'gunheli' ? 8 : 5) + 2);
        let cursor = -widths.reduce((sum, w) => sum + w, 0);
        aircraft.forEach((kind, i) => { const x = cursor + widths[i]; cursor += widths[i] * 2; pads.push([kind, s * x, s * 865, s > 0 ? 0 : Math.PI]); });
        land.forEach((kind, i) => pads.push([kind, s * (i % 2 ? 112 : -112), s * (650 + Math.floor(i / 2) * 25), s > 0 ? 0 : Math.PI]));
      }
      return pads.concat(fixedPads);
    };
    },
  });
})();
