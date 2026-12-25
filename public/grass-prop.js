// 🌾 GRASS, FLOWERS AND CORN that stand up out of the ground: only round you, growing out of nothing at the rim of what you see of them, and moving in the
// wind. All of it is one picture on one shape, drawn in one go. Used by Hill Country and Vastlands. It stops nobody and hides nobody.
//
//   PVP_GRASS.grow(group, ground, what)
//     ground(x, z)   the height of the land
//     what(x, z)     what grows there: null, or [kind, how many to the square metre (round your feet; fewer farther off), how tall]
(() => {
  'use strict';
  const KINDS = { meadow: 0, dry: 1, daisies: 2, poppies: 3, corn: 4 }, MANY = 5;
  const REACH = 44, CLOSE = 13, SQUARE = 3, MOST = 4200;                        // metres (every tuft has a reach of its own between the two: the nearer, the thicker), metres, tufts at one time

  function picture() {                                                          // five tufts beside each other, each with its foot at the bottom
    const W = 128, H = 128, r = seeded(19), any = list => list[Math.floor(r() * list.length)];
    const map = paintedTexture(W * MANY, H, g => {
      const blade = (x, tall, lean, wide, ink) => { g.fillStyle = ink; g.beginPath(); g.moveTo(x - wide, H); g.quadraticCurveTo(x + lean * .3 - wide * .6, H - tall * .6, x + lean, H - tall); g.quadraticCurveTo(x + lean * .3 + wide * .8, H - tall * .5, x + wide, H); g.fill(); };
      const tuft = (at, n, inks, low, high) => { for (let i = 0; i < n; i++) { const x = 22 + r() * 84; blade(at * W + x, low + r() * (high - low), (x - 64) * .35 + (r() - .5) * 26, 3 + r() * 2.5, any(inks)); } };
      const heads = (at, n, inks, middle, size) => { for (let i = 0; i < n; i++) { const x = at * W + 20 + r() * 88, y = 16 + r() * 48; g.strokeStyle = '#4f7030'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(at * W + 64 + (x - at * W - 64) * .4, H); g.lineTo(x, y); g.stroke();
        g.fillStyle = any(inks); for (let k = 0; k < 6; k++) { const a = k * 1.047; g.beginPath(); g.arc(x + Math.cos(a) * size * .62, y + Math.sin(a) * size * .62, size * .55, 0, 7); g.fill(); } g.fillStyle = middle; g.beginPath(); g.arc(x, y, size * .42, 0, 7); g.fill(); } };
      const green = ['#7c9a4a', '#8aa856', '#6d8b41', '#9ab765', '#76954a'], pale = ['#b3a863', '#c2b672', '#a49c58', '#cfc383'], gold = ['#cfa63d', '#dcb64c', '#bd9331', '#e3c261'];
      tuft(0, 30, green, 48, 122); tuft(1, 30, pale, 44, 120); tuft(2, 22, green, 34, 84); heads(2, 7, ['#ffffff', '#fff6da'], '#f2b92c', 9); tuft(3, 22, green, 34, 84); heads(3, 6, ['#d8402f', '#e2553a', '#5f73d6'], '#2a2320', 10);
      for (let i = 0; i < 34; i++) {                                              // stalks, each with a slender ear and its bristles
        const x = 4 * W + 14 + r() * 100, top = 10 + r() * 34, lean = (r() - .5) * 18, ink = any(gold); g.strokeStyle = any(['#b9953f', '#a88a3c', '#c7a64c']); g.lineWidth = 2; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x, 70, x + lean, top + 20); g.stroke();
        g.fillStyle = ink; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + lean + (k % 2 ? 1.8 : -1.8), top + k * 4.2, 2.3, 3.8, k % 2 ? .4 : -.4, 0, 7); g.fill(); } g.strokeStyle = ink; g.lineWidth = 1; for (const s of [-4, 0, 4]) { g.beginPath(); g.moveTo(x + lean, top + 6); g.lineTo(x + lean + s, top - 8); g.stroke(); }
      }
    });
    map.minFilter = THREE.LinearMipmapLinearFilter;
    return map;
  }
  // two pictures crossed, seen from both sides and lit like the ground they stand on
  function tuftShape() {
    const pos = [], uv = [], up = [], idx = [];
    for (const [x, z] of [[.5, 0], [0, .5]]) for (const turned of [0, 1]) {
      const n = pos.length / 3; pos.push(-x, 0, -z, x, 0, z, x, 1, z, -x, 1, -z); uv.push(.02, 0, .98, 0, .98, 1, .02, 1); for (let i = 0; i < 4; i++) up.push(0, 1, 0);
      idx.push(...(turned ? [n, n + 2, n + 1, n, n + 3, n + 2] : [n, n + 1, n + 2, n, n + 2, n + 3]));
    }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(up, 3));
    return g;
  }
  let paint = null;
  const wind = { value: new THREE.Vector3() };                                  // where you are, and the time
  function material() {
    if (paint) return paint;
    paint = new THREE.MeshLambertMaterial({ map: picture(), alphaTest: .4 });
    paint.onBeforeCompile = s => {
      s.uniforms.uWind = wind;
      s.vertexShader = 'attribute vec2 kind; uniform vec3 uWind;\n' + s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv.x = (vMapUv.x + kind.x) / ${MANY}.;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvec2 stands = instanceMatrix[3].xz; transformed *= 1. - smoothstep(kind.y * .7, kind.y, distance(stands, uWind.xy));`)
        .replace('#include <project_vertex>', `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.);
          float gust = sin(uWind.z * 1.7 + stands.x * .21 + stands.y * .13) + .4 * sin(uWind.z * 4.3 + stands.x * 1.7 + stands.y);
          mvPosition.xz += vec2(.13, .06) * gust * (mvPosition.y - instanceMatrix[3].y);
          mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`);
    };
    return window.PVP_BLAST?.bows(paint, .9) || paint;
  }
  function grow(group, ground, what) {
    const shape = tuftShape(), kinds = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2), 2), mesh = new THREE.InstancedMesh(shape, material(), MOST), squares = new Map(), o = new THREE.Object3D(), c = new THREE.Color();
    kinds.setUsage(THREE.DynamicDrawUsage); shape.setAttribute('kind', kinds); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.setColorAt(0, c.setHex(0xffffff));
    mesh.count = 0; mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.receiveShadow = true; Object.assign(mesh.userData, { themeDecor: true, mover: true }); group.add(mesh);
    // what stands in one square of the land: worked out the first time you come near it, and always the same
    const square = (i, j) => {
      const key = i + ',' + j, had = squares.get(key); if (had) return had;
      if (squares.size > 4000) squares.clear();
      const list = [], rnd = seeded(landHash(i, j) * 1e9 | 0), at = what((i + .5) * SQUARE, (j + .5) * SQUARE), n = at ? at[1] * SQUARE * SQUARE : 0;
      for (let k = 0; k < n; k++) {
        const x = (i + rnd()) * SQUARE, z = (j + rnd()) * SQUARE, here = what(x, z), size = .75 + rnd() * .5, turn = rnd() * Math.PI, light = .82 + rnd() * .3;
        if (!here || n - k < 1 && rnd() > n - k) continue;
        const y = ground(x, z), wide = here[2] * size * (here[0] === KINDS.corn ? 1.05 : 1.9);
        if (wallsAt(x, z).some(w => w.max.y > y + .6 && x > w.min.x - .2 && x < w.max.x + .2 && z > w.min.z - .2 && z < w.max.z + .2)) continue;      // (in a wall, or under a roof)
        o.position.set(x, y - .05, z); o.rotation.set(0, turn, 0); o.scale.set(wide, here[2] * size, wide); o.updateMatrix();
        list.push({ m: o.matrix.clone(), x, z, kind: here[0], light, reach: CLOSE + (REACH - CLOSE) * rnd() });
      }
      squares.set(key, list); return list;
    };
    let ax = 1e9, az = 1e9;
    beforePicture(group, cam => {
      const { x, z } = cam.position; wind.value.set(x, z, performance.now() / 1000 % 3600);
      if (window.PVP_COMBAT_FX?.quality === 'low') { mesh.visible = false; ax = 1e9; return; }      // (the setting for slow computers)
      if (Math.hypot(x - ax, z - az) < 2.5) return;
      ax = x; az = z; let n = 0; const ci = Math.floor(x / SQUARE), cj = Math.floor(z / SQUARE), R = Math.ceil(REACH / SQUARE);
      for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) if ((i - ci) ** 2 + (j - cj) ** 2 <= R * R) for (const t of square(i, j)) {
        if (n >= MOST) break;
        if (Math.hypot(t.x - x, t.z - z) > t.reach + 3) continue;
        mesh.setMatrixAt(n, t.m); kinds.setXY(n, t.kind, t.reach); mesh.setColorAt(n++, c.setScalar(t.light));
      }
      mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = kinds.needsUpdate = true;
    });
  }
  window.PVP_GRASS = { grow, KINDS };
})();
