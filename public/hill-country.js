// ⛰️ HILL COUNTRY: the second Vastlands, for King of the Hill. Just as large, but gentler: low rounded hills dropped at
// random, no central valley and no road to follow. Ground vehicles all over it, two helicopters, no planes.
// The land is seeded, so everybody sees the same country.
(() => {
  'use strict';
  if (!window.PVP_CORE_KIT) return;
  const { map } = window.PVP_CORE_KIT;
  const ID = 'hill_country', HX = 560, HZ = 640, CELL = 8, PI = Math.PI;      // (Vastlands' size)
  const NX = HX * 2 / CELL + 1, NZ = HZ * 2 / CELL + 1;

  const seeded = n => { let s = n; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const ease = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const r = seeded(2026);

  // ── the hills: one somewhere in every 112 m square (so none of it is left bare and flat), and some more anywhere ──
  const HILLS = [];
  const hill = (x, z) => { const rad = 34 + r() * 52; HILLS.push([x, z, rad, Math.min(3 + r() * r() * 15 + r() * 4, rad * .28)]); };
  for (let x = -HX; x < HX; x += 112) for (let z = -HZ; z < HZ; z += 107) hill(x + r() * 112, z + r() * 107);
  for (let i = 0; i < 60; i++) hill((r() * 2 - 1) * HX, (r() * 2 - 1) * HZ);

  // ── where the vehicles wait: a park somewhere in every part of the map, on levelled ground ──
  const PARKS = [], PADS = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) PARKS.push([-420 + i * 280 + (r() - .5) * 130, -480 + j * 240 + (r() - .5) * 120]);
  const LOADS = [['jeep', 'bike'], ['tank', 'jeep'], ['hatch', 'bike'], ['jeep', 'jeep'], ['tank', 'bike'], ['howitzer', 'jeep'], ['aagun', 'hatch'], ['mgnest', 'bike'], ['cannon', 'jeep'], ['tank', 'hatch']];
  PARKS.forEach(([x, z], i) => LOADS[i % LOADS.length].forEach((kind, k) => PADS.push([kind, x + (k ? 7 : -7), z, r() * PI * 2])));
  for (const i of [6, 13]) PADS.push(['heli', PARKS[i][0], PARKS[i][1] + 12, r() * PI * 2]);      // (the only two things that fly)

  // ── the land, worked out once on a grid; feet and the drawn mesh use the same triangles ──
  const H = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = i * CELL - HX, z = j * CELL - HZ;
    let h = 0;
    for (const [hx, hz, rad, high] of HILLS) {
      const d = Math.hypot(x - hx, z - hz) / rad;
      if (d < 1) h = Math.hypot(h, high * (1 - d * d) ** 2);                  // (hills that meet join, without piling up)
    }
    h += .7 * (1 + Math.sin(x * .061 + z * .023) * Math.sin(z * .057 - x * .019));
    H[j * NX + i] = h;
  }
  for (const [px, pz] of PARKS) {
    const at = (Math.round((pz + HZ) / CELL)) * NX + Math.round((px + HX) / CELL), level = H[at];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, keep = ease(18, 46, Math.hypot(i * CELL - HX - px, j * CELL - HZ - pz));
      if (keep < 1) H[k] = level + (H[k] - level) * keep;
    }
  }
  function height(x, z) {
    const fx = Math.max(0, Math.min(NX - 1.001, (x + HX) / CELL)), fz = Math.max(0, Math.min(NZ - 1.001, (z + HZ) / CELL));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, a = j * NX + i, b = a + 1, c = a + NX, d = c + 1;
    return u + v <= 1 ? H[a] + (H[b] - H[a]) * u + (H[c] - H[a]) * v : H[d] + (H[c] - H[d]) * (1 - u) + (H[b] - H[d]) * (1 - v);
  }

  function drawLand(group) {
    const pos = new Float32Array(NX * NZ * 3), col = new Float32Array(NX * NZ * 3), idx = [], shade = seeded(5), c = new THREE.Color(), d = new THREE.Color();
    const bands = [[0, 0x6d8c46], [5, 0x7f9a4c], [10, 0x9a9a55], [16, 0x93855e], [26, 0x9b9488]];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const k = j * NX + i, y = H[k];
      pos.set([i * CELL - HX, y + .012, j * CELL - HZ], k * 3);
      let b = 0; while (b < bands.length - 2 && y > bands[b + 1][0]) b++;
      c.setHex(bands[b][1]).lerp(d.setHex(bands[b + 1][1]), Math.max(0, Math.min(1, (y - bands[b][0]) / (bands[b + 1][0] - bands[b][0]))));
      c.multiplyScalar(.93 + shade() * .14);
      col.set([c.r, c.g, c.b], k * 3);
    }
    for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, b = a + 1, e = a + NX; idx.push(a, e, b, b, e, e + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); mesh.userData.themeDecor = true; mesh.receiveShadow = true; group.add(mesh);
  }

  // many copies of one shape, drawn in one go: list of [x, y, z, sx, sy, sz, turn]
  function crowd(group, geo, colour, list) {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: colour, flatShading: true }), list.length), o = new THREE.Object3D();
    list.forEach(([x, y, z, sx, sy, sz, ry = 0], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, 0); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
    mesh.userData.themeDecor = true; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
  }

  map(ID, {
    name: 'Hill Country', big: true, spawn: 12, sky: 0x8fbdea, zen: 0x4a82cc, music: 'forge', wall: 1200,
    outline: [[-HX, HZ], [HX, HZ], [HX, -HZ], [-HX, -HZ]], fog: [300, 1500], fx: [], snd: { wind: .14 },
    desc: 'Hill Country: a second Vastlands of low hills scattered at random. Jeeps, tanks and bikes, two helicopters, no planes. King of the Hill only.',
    light: () => { mapAmbient.intensity = .58; mapSkyFill.intensity = .62; mapSkyFill.color.setHex(0xdcecff); mapSkyFill.groundColor.setHex(0x78885a); sun.intensity = 1.5; sun.color.setHex(0xfff0d4); },
    skin: g => { for (const o of g.children) if (o.isMesh && !o.userData.themeDecor && !o.isInstancedMesh) o.visible = false; },
    draw: K => {
      const group = MAP_GROUPS[ID], p = seeded(77);
      const L = { wall: [], wood: [], roof: [], rock: [], trunk: [], pine: [] };
      MAP_TERRAIN[ID] = (x, z) => height(x, z);
      // something solid standing on the ground: from just under the lowest ground it covers to `up` above the highest
      const solid = (kind, x, z, w, d, up, turn = 0) => {
        const hs = [height(x, z), height(x - w / 2, z - d / 2), height(x + w / 2, z - d / 2), height(x - w / 2, z + d / 2), height(x + w / 2, z + d / 2)];
        const base = Math.min(...hs) - .3, top = Math.max(...hs) + up;
        K.one(x, z, w, d, top, base, turn);
        if (kind) L[kind].push([x, (top + base) / 2, z, w, top - base, d, turn]);
        return top;
      };
      const taken = PARKS.map(([x, z]) => [x, z, 22]);
      const room = (rad, keep = 0) => {
        for (let k = 0; k < 40; k++) {
          const x = (p() * 2 - 1) * (HX - 20 - keep), z = (p() * 2 - 1) * (HZ - 20 - keep);
          if (taken.some(t => Math.hypot(t[0] - x, t[1] - z) < t[2] + rad)) continue;
          taken.push([x, z, rad]);
          return [x, z];
        }
        return null;
      };

      // hamlets: houses with a doorway on two sides
      const house = (x, z, w, d) => {
        const g = height(x, z), t = .5, h = 3.6;
        const piece = (cx, cz, sx, sz) => { K.one(cx, cz, sx, sz, g + h, g - 1.5); L.wall.push([cx, g + h / 2 - .75, cz, sx, h + 1.5, sz]); };
        for (const side of [-1, 1]) {
          piece(x + side * w / 2, z, t, d);
          for (const k of [-1, 1]) piece(x + k * (w + 3) / 4, z + side * d / 2, (w - 3) / 2, t);
        }
        L.roof.push([x, g + h + .2, z, w + .8, .35, d + .8]);
      };
      for (let n = 0; n < 24; n++) {
        const at = room(26, 30); if (!at) continue;
        for (const [dx, dz] of [[-9, -6], [10, -2], [-2, 11]]) if (p() < .8) house(at[0] + dx, at[1] + dz, 7 + p() * 3, 7 + p() * 2);
        K.mark('Hamlet', at[0], at[1], height(at[0], at[1]));
      }
      // cover: broken walls, boulders and woods
      for (let n = 0; n < 130; n++) { const at = room(7); if (at) solid('wall', at[0], at[1], 6 + p() * 7, 1.2, 1.3 + p() * .9, p() * PI); }
      for (let n = 0; n < 380; n++) {
        const at = room(4); if (!at) continue;
        const [x, z] = at, w = 1.8 + p() * 3.6, up = .9 + p() * p() * 2.4, turn = p() * PI;
        solid(null, x, z, w * .85, w * .85, up, turn);
        L.rock.push([x, height(x, z) + up * .3, z, w * .62, up * .75, w * .62, turn]);
      }
      for (let n = 0; n < 90; n++) {
        const at = room(18); if (!at) continue;
        for (let k = 0; k < 8; k++) {
          const a = p() * 2 * PI, far = Math.sqrt(p()) * 16, x = at[0] + Math.cos(a) * far, z = at[1] + Math.sin(a) * far, y = height(x, z), h = 6 + p() * 6;
          solid(null, x, z, .8, .8, h * .8);
          L.trunk.push([x, y + h * .15, z, 1.3, h * .35, 1.3]);
          L.pine.push([x, y + h * .6, z, h * .24, h * .8, h * .24, p() * 3]);
        }
      }

      const cube = new THREE.BoxGeometry(1, 1, 1);
      crowd(group, cube, 0xb3a892, L.wall);
      crowd(group, cube, 0x8d4f3d, L.roof);
      crowd(group, new THREE.DodecahedronGeometry(1), 0x8b8782, L.rock);
      crowd(group, new THREE.CylinderGeometry(.2, .34, 1, 7), 0x7a5a38, L.trunk);
      crowd(group, new THREE.ConeGeometry(1, 1, 7), 0x39703a, L.pine);
      drawLand(group);
      for (const col of MAP_COLLIDERS[ID]) col.tall = true;                       // up a hill a floor is still a floor
    },
  });
  const g = MAP_GROUPS[ID];
  g.userData.viewFar = 3000; g.userData.viewNear = .12; g.userData.vast = true;
  g.userData.vehiclePads = kinds => PADS.filter(q => kinds[q[0]]).map(([kind, x, z, yaw]) => [kind, x, z, yaw]);   // (public/vehicles.js)
  MAP_BOT_BOUNDS[ID] = { halfX: 400, halfZ: 470 };
})();
