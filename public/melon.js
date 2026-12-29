// ── Watermelons ────────────────────────────────────────────────────────────────────────────────────
// What the Watermelon Cannon throws, and what is left of it: red flesh, striped rind, black seeds and juice. A melon is painted once (the cut through it, its skin, and the cut along
// it, on one sheet), and everything here and the cannon itself (looks-skins.js) wear that paint. The pieces fall, bounce, lie down flat and stay a while: all of one shape in one draw.
//   PVP_MELON.burst(at, size, floor, lumps)   size 1: a grenade's reach. floor: the height of the ground under it. lumps: where its big slices come down and go off once more (blastLumps)
//   PVP_MELON.round(r)                        one to throw, for whoever makes the rounds (game/bullets.js)
//   PVP_MELON.paint()   .ball()   .slice(angle, radius, thick)   .uv: where on the sheet what is     for building with it
//   PVP_MELON.tick(dt)   .clear()   .ready()   .count
window.PVP_MELON = (() => {
  'use strict';
  const P = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), one = list => list[Math.random() * list.length | 0], TAU = 6.2832, FLAT = new THREE.Quaternion().setFromAxisAngle(P(1, 0, 0), -Math.PI / 2), G = 26;
  let n = 5; const dice = () => (n = n * 16807 % 2147483647) / 2147483647, some = (a, b) => a + dice() * (b - a);

  // ── The sheet, 1024 x 512. Left: the cut across it. Right, above: the skin, from stalk to blossom. Right, below: the cut along it, its rim above. In the corners of the left half plain colours: vine, wood, seed, cream
  const uv = {
    disc: (x, y) => [.25 + .245 * x, .5 + .49 * y], skin: (a, b) => [.503 + .494 * a, .503 + .494 * b], along: (s, d) => [.503 + .494 * s, .497 - .494 * d],
    vine: [.018, .964], wood: [.482, .964], seed: [.018, .036], cream: [.482, .036],
  };
  function sheet() {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1024; c.height = 512; g.fillStyle = '#e8303c'; g.fillRect(0, 0, 1024, 512);
    [['#3f7f2c', 0, 0], ['#a5713d', 474, 0], ['#1a0f0c', 0, 474], ['#f6efd2', 474, 474]].forEach(([color, x, y]) => { g.fillStyle = color; g.fillRect(x, y, 38, 38); });
    const RIM = [[0, '#163f1c'], [.028, '#1f5a27'], [.045, '#8fc66e'], [.075, '#e7f3cf'], [.125, '#fbeedd'], [.17, '#ffb3a6'], [.23, '#f4505a'], [.36, '#e62b39'], [.75, '#ea3541'], [1, '#f55a5c']];      // from the skin inwards
    const seed = (x, y, turn, r, pale) => { g.save(); g.translate(x, y); g.rotate(turn); g.fillStyle = 'rgba(120,6,18,.5)'; g.beginPath(); g.ellipse(0, 1, r * 1.35, r * .85, 0, 0, 7); g.fill(); g.fillStyle = pale ? '#ffdcc4' : '#1b0f0b'; g.beginPath(); g.moveTo(r * 1.2, 0); g.bezierCurveTo(r * .4, -r * .75, -r, -r * .75, -r, 0); g.bezierCurveTo(-r, r * .75, r * .4, r * .75, r * 1.2, 0); g.fill(); if (!pale) { g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-r * .35, -r * .22, r * .3, r * .1, 0, 0, 7); g.fill(); } g.restore(); };
    // across
    g.save(); g.beginPath(); g.arc(256, 256, 251, 0, 7); g.clip(); const f = g.createRadialGradient(256, 256, 0, 256, 256, 251); RIM.forEach(([at, color]) => f.addColorStop(1 - at, color)); g.fillStyle = f; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 520; i++) { const a = some(0, TAU), from = some(8, 175), long = some(8, 44); g.strokeStyle = dice() < .5 ? `rgba(255,150,146,${some(.05, .2)})` : `rgba(176,10,30,${some(.04, .16)})`; g.lineWidth = some(.8, 3); g.beginPath(); g.moveTo(256 + Math.cos(a) * from, 256 + Math.sin(a) * from); g.lineTo(256 + Math.cos(a + some(-.05, .05)) * (from + long), 256 + Math.sin(a) * (from + long)); g.stroke(); }
    for (let i = 0; i < 27; i++) { const a = i / 27 * TAU + some(-.07, .07), r = (i % 3 ? some(150, 178) : some(98, 124)); seed(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, a + some(-.2, .2), some(7.5, 10), i % 9 === 4); } g.restore();
    // the skin: light green, dark stripes with ragged edges from pole to pole, and the pale spot it lay on
    g.save(); g.beginPath(); g.rect(512, 0, 512, 256); g.clip(); g.fillStyle = '#86b551'; g.fillRect(512, 0, 512, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = dice() < .5 ? `rgba(170,205,110,${some(.1, .4)})` : `rgba(70,120,48,${some(.08, .3)})`; g.beginPath(); g.ellipse(512 + dice() * 512, dice() * 256, some(1, 6), some(2, 10), 0, 0, 7); g.fill(); }
    { const spot = g.createRadialGradient(610, 128, 4, 610, 128, 58); spot.addColorStop(0, 'rgba(240,218,130,.95)'); spot.addColorStop(.6, 'rgba(232,206,120,.6)'); spot.addColorStop(1, 'rgba(232,206,120,0)'); g.fillStyle = spot; g.fillRect(540, 60, 140, 140); }
    for (let k = 0; k < 9; k++) for (const [color, more] of [['#4f8a38', 5], ['#1d5526', 0], ['#143f1c', -6]]) {
      let m = 40 + k * 7; const own = () => (m = m * 16807 % 2147483647) / 2147483647; own(); const mid = 512 + (k + .5) / 9 * 512, left = [], right = []; for (let y = -4; y <= 260; y += 8) { const pole = Math.sin(Math.max(.05, Math.min(1, y / 256)) * Math.PI) ** .5, w = Math.max(1.5, (9 + 11 * own()) * pole + more), x = mid + 7 * Math.sin(y * .045 + k) + (own() - .5) * 7; left.push([x - w, y]); right.unshift([x + w, y + 4]); }
      g.fillStyle = color; for (const by of [-512, 0, 512]) { g.beginPath(); [...left, ...right].forEach(([x, y], i) => i ? g.lineTo(x + by, y) : g.moveTo(x + by, y)); g.fill(); } }
    g.restore();
    // along: the rim above, the heart below
    g.save(); g.beginPath(); g.rect(512, 256, 512, 256); g.clip(); const h = g.createLinearGradient(0, 256, 0, 512); RIM.forEach(([at, color]) => h.addColorStop(at, color)); g.fillStyle = h; g.fillRect(512, 256, 512, 256);
    for (let i = 0; i < 300; i++) { const x = 512 + dice() * 512, y = 256 + some(60, 240); g.strokeStyle = dice() < .5 ? `rgba(255,150,146,${some(.05, .2)})` : `rgba(176,10,30,${some(.04, .16)})`; g.lineWidth = some(.8, 3); g.beginPath(); g.moveTo(x, y); g.lineTo(x + some(-6, 6), y + some(8, 34)); g.stroke(); }
    for (let i = 0; i < 26; i++) seed(520 + i * 19.5 + some(-5, 5), 256 + (i % 2 ? some(82, 104) : some(128, 158)), Math.PI / 2 + some(-.3, .3), some(7, 9), i % 9 === 5); g.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  let look = null; const paint = () => look ||= Object.assign(new THREE.MeshStandardMaterial({ map: sheet(), roughness: .4, metalness: 0 }), { userData: { metalDone: true } });

  // ── Shapes. Each is a list of triangles with a place on the sheet for every corner
  function build(fill) {
    const at = [], on = [], tri = (...corners) => { for (const [p, q] of corners) { at.push(...p); on.push(...q); } }, quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); }; fill(tri, quad);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(on, 2)); g.computeVertexNormals(); return g;
  }
  // A whole one, a metre through, a little longer than it is wide, with its curly stalk on top (+Y)
  let whole = null;
  function ball() {
    if (whole) return whole; const g = new THREE.SphereGeometry(.5, 28, 20), u = g.attributes.uv; g.scale(1, 1.1, 1); for (let i = 0; i < u.count; i++) u.setXY(i, ...uv.skin(u.getX(i), u.getY(i)));
    const stalk = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, .53, 0], [.01, .62, .01], [.06, .68, .02], [.13, .66, -.01], [.12, .6, -.05], [.07, .62, -.05]].map(p => P(...p))), 18, .022, 6), s = stalk.attributes.uv; for (let i = 0; i < s.count; i++) s.setXY(i, ...uv.vine);
    return whole = join([g, stalk]);
  }
  function join(list) {
    const at = [], way = [], on = [], ix = []; for (const g of list) { const first = at.length / 3; at.push(...g.attributes.position.array); way.push(...g.attributes.normal.array); on.push(...g.attributes.uv.array); const k = g.index; for (let i = 0, m = k ? k.count : g.attributes.position.count; i < m; i++) ix.push(first + (k ? k.getX(i) : i)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(way, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(on, 2)); g.setIndex(ix); return g;
  }
  // A slice as one eats it: its tip in the middle (0, 0), the rind upwards (+Y), `angle` wide, lying in the plane of x and y. bite: how deep somebody has bitten off its tip
  function slice(angle, R, thick, { bite = 0, sides = 12 } = {}) {
    return build((tri, quad) => { const z = thick / 2, a0 = Math.PI / 2 - angle / 2, from = bite ? r => Math.max(r, bite * (1 + .16 * Math.sin(r * 90))) : r => r;
      const point = (i, r, side) => { const a = a0 + angle * i / sides, x = Math.cos(a) * r, y = Math.sin(a) * r; return [[x, y, side * z], uv.disc(x / R, y / R)]; };
      for (let i = 0; i < sides; i++) { const low = bite ? bite * (1 + .2 * Math.sin(i * 1.9)) : 0, next = bite ? bite * (1 + .2 * Math.sin((i + 1) * 1.9)) : 0;
        quad(point(i, low, 1), point(i, R, 1), point(i + 1, R, 1), point(i + 1, next, 1)); quad(point(i + 1, next, -1), point(i + 1, R, -1), point(i, R, -1), point(i, low, -1));
        const rim = (j, side) => [point(j, R, side)[0], uv.skin((j / sides * angle / TAU + .55) % 1, .5 + side * thick / R * .16)]; quad(rim(i, 1), rim(i, -1), rim(i + 1, -1), rim(i + 1, 1));
        if (bite) { const inner = (j, r, side) => [point(j, r, side)[0], uv.disc(.3, .1 * side)]; quad(inner(i, low, -1), inner(i, low, 1), inner(i + 1, next, 1), inner(i + 1, next, -1)); } }
      for (const [i, s] of [[0, 1], [sides, -1]]) { const edge = (r, side) => [point(i, r, side)[0], uv.along(.2 + .1 * side + (s > 0 ? 0 : .5), 1 - r / R)], low = from(0); if (s > 0) quad(edge(low, -1), edge(R, -1), edge(R, 1), edge(low, 1)); else quad(edge(low, 1), edge(R, 1), edge(R, -1), edge(low, -1)); } });
  }
  // A lump of flesh, no two sides alike; and a piece of skin, bent, with some white and red still on it
  function pulp() {
    const g = new THREE.IcosahedronGeometry(1, 1), at = g.attributes.position, dent = new Map(); for (let i = 0; i < at.count; i++) { const v = P(at.getX(i), at.getY(i), at.getZ(i)), key = v.toArray().map(x => x.toFixed(2)).join(); if (!dent.has(key)) dent.set(key, some(.62, 1.2)); v.multiplyScalar(dent.get(key)); at.setXYZ(i, v.x, v.y * .72, v.z); g.attributes.uv.setXY(i, ...uv.disc(.34 + v.x * .24, .12 + v.z * .24 + v.y * .1)); }
    g.computeVertexNormals(); return g;
  }
  function shard() {
    return build((tri, quad) => { const N = 6, M = 4, wide = 1.25, high = .85, jag = Array.from({ length: 64 }, () => some(.72, 1.12)), point = (i, j, r, q) => { const u = i / N - .5, v = j / M - .5, k = jag[(i * 7 + j * 13) % 64] * (Math.max(Math.abs(u), Math.abs(v)) > .49 ? 1 : 1), a = u * wide * k, b = v * high * k; return [[Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r, (Math.cos(a) * Math.cos(b) - .92) * r], q(u, v)]; };
      const out = (i, j) => point(i, j, 1, (u, v) => uv.skin(.72 + u * .3, .5 + v * .5)), within = (i, j) => point(i, j, .84, (u, v) => uv.along(.4 + u * .4, .13 + .16 * Math.cos(u * 3) * Math.cos(v * 3)));
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { quad(out(i, j), out(i + 1, j), out(i + 1, j + 1), out(i, j + 1)); quad(within(i, j + 1), within(i + 1, j + 1), within(i + 1, j), within(i, j)); }
      const rim = (p, i, j) => [p(i, j)[0], uv.along(.3 + .05 * (i + j), p === out ? .03 : .16)];
      for (let i = 0; i < N; i++) { quad(rim(out, i + 1, 0), rim(out, i, 0), rim(within, i, 0), rim(within, i + 1, 0)); quad(rim(out, i, M), rim(out, i + 1, M), rim(within, i + 1, M), rim(within, i, M)); }
      for (let j = 0; j < M; j++) { quad(rim(out, 0, j), rim(out, 0, j + 1), rim(within, 0, j + 1), rim(within, 0, j)); quad(rim(out, N, j + 1), rim(out, N, j), rim(within, N, j), rim(within, N, j + 1)); } });
  }

  // ── The pieces that lie about. most: how many of them there may be; low: how high its middle lies; way: which side of it lies up or down, up: how often it is that one that lies up (the green one)
  const HEAPS = { pulp: { shape: pulp, most: 260, low: .5, way: P(0, 1, 0) }, shard: { shape: shard, most: 130, low: .1, way: P(0, 0, 1), up: .72 }, slice: { shape: () => slice(1.15, 1, .32), most: 60, low: .17, way: P(0, 0, 1) } };
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = P(0, 0, 0), UP = P(0, 1, 0);
  function heap(kind) {
    const H = HEAPS[kind]; if (H.mesh) return H; H.live = []; H.mesh = new THREE.InstancedMesh(H.shape(), paint(), H.most); H.mesh.count = 0; H.mesh.frustumCulled = false; H.mesh.raycast = () => {}; H.mesh.name = 'melon-' + kind; H.mesh.userData.noSmooth = true; H.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(H.mesh); return H;
  }
  // done: what happens when it comes down (and then it is gone)
  function add(kind, { at, v, size, life, floor, spin = 9, fall = G, done = null }) {
    const H = heap(kind); if (H.live.length >= H.most) H.live.shift(); const big = Array.isArray(size) ? size : [size, size, size];
    H.live.push({ at: at.clone(), v: v.clone(), big, life, floor: floor + H.low * big[1] * .9, fall, done, age: 0, lies: 0, turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, TAU), rnd(0, TAU), rnd(0, TAU))), axis: P(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(), spin: rnd(.5, 1) * spin, down: null, green: Math.random() < H.up });
  }
  function tick(dt) {
    for (const H of Object.values(HEAPS)) { if (!H.mesh) continue; const { mesh, live } = H; let k = 0; if (!live.length && !mesh.count) continue;
      for (const p of live) { p.age += dt; if (p.age >= p.life) continue;
        if (!p.lies) { p.v.y -= p.fall * dt; p.at.addScaledVector(p.v, dt); p.turn.premultiply(Q.setFromAxisAngle(p.axis, p.spin * dt));
          if (p.at.y < p.floor && p.v.y < 0) { if (p.done) { p.done(p); continue; } p.at.y = p.floor;
            if (p.v.y < -4.5) { p.v.y *= -.24; p.v.x *= .5; p.v.z *= .5; p.spin *= .5; } else { p.lies = p.age; V.copy(H.way).applyQuaternion(p.turn); p.down = Q.setFromUnitVectors(V, (H.up ? p.green : V.y >= 0) ? UP : UP.clone().negate()).multiply(p.turn).clone(); } } }
        else if (p.age - p.lies < .3) { p.turn.slerp(p.down, Math.min(1, dt * 16)); const slow = Math.exp(-dt * 9); p.v.multiplyScalar(slow); p.at.x += p.v.x * dt; p.at.z += p.v.z * dt; }
        const left = Math.min(1, (p.life - p.age) * 1.6); mesh.setMatrixAt(k, M.compose(V.copy(p.at).setY(p.at.y - (1 - left) * .06), p.turn, UP.clone().set(...p.big).multiplyScalar(left))); live[k++] = p; }
      live.length = k; mesh.count = k; mesh.instanceMatrix.needsUpdate = true; }
  }

  // What a big slice leaves where it comes down: thin juice, darker at its edge, with splashes round it, a few seeds and shreds in it
  function stain() {
    const c = document.createElement('canvas'), g = c.getContext('2d'), m = 128; c.width = c.height = 256; const blot = (x, y, r, rough, color) => { const k = Array.from({ length: 9 }, () => 1 + some(-rough, rough)); g.fillStyle = color; g.beginPath(); for (let i = 0; i <= 90; i++) { const u = i / 10 % 9, j = Math.floor(u), f = u - j, s = f * f * (3 - 2 * f), R = r * (k[j] * (1 - s) + k[(j + 1) % 9] * s), a = i / 90 * TAU; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } g.fill(); };
    n = 911; const at = n; blot(m, m, 66, .3, 'rgba(250,120,124,.5)'); n = at; blot(m, m, 59, .3, 'rgba(255,186,180,.42)'); for (let i = 0; i < 26; i++) { const a = some(0, TAU), d = some(66, 116), r = some(1.5, 8) * (1.3 - d / 128); blot(m + Math.cos(a) * d, m + Math.sin(a) * d, r, .25, 'rgba(250,128,132,.5)'); }
    for (let i = 0; i < 18; i++) { g.save(); g.translate(m + some(-46, 46), m + some(-46, 46)); g.rotate(some(0, TAU)); g.fillStyle = `rgba(214,44,58,${some(.35, .8)})`; g.beginPath(); g.ellipse(0, 0, some(2, 8), some(1.5, 4), 0, 0, 7); g.fill(); g.restore(); }
    for (let i = 0; i < 9; i++) { g.save(); g.translate(m + some(-60, 60), m + some(-60, 60)); g.rotate(some(0, TAU)); g.fillStyle = '#1b0f0b'; g.beginPath(); g.ellipse(0, 0, 3.6, 2.2, 0, 0, 7); g.fill(); g.restore(); }
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2.4; g.lineCap = 'round'; for (const [x, y, r, a] of [[m - 12, m - 10, 34, 3.6], [m + 16, m + 12, 26, 3.9]]) { g.beginPath(); g.arc(x, y, r, a, a + .7); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  let stains = false; const stainReady = () => { if (!stains) { stains = true; PVP_SPECKS.more({ juice: { shape: () => new THREE.PlaneGeometry(2.6, 2.6), flat: true, look: stain } }); } };

  // ── It bursts
  const RED = [0xff6b74, 0xff5562, 0xffa0a2], ball3 = (a, e, v) => P(Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v);
  function burst(at, size = 1, floor = -1000, lumps = []) {
    if (window.PVP_BATTLE_SIM?.lowEffects) return false; const far = at.distanceTo(camera.position), few = (isTouchUI() ? .6 : 1) * (far > 90 ? .25 : far > 45 ? .6 : 1), much = k => Math.max(1, Math.round(k * few)), speck = PVP_SPECKS.add, mid = P(at.x, Math.max(at.y, floor + .3), at.z);
    // where a wall is near, nothing flies: it comes back from there
    const shut = Array.from({ length: 12 }, (_, i) => !openLine(mid.x, mid.y + .4, mid.z, mid.x + Math.cos(i / 12 * TAU) * 1.8, mid.y + .4, mid.z + Math.sin(i / 12 * TAU) * 1.8)), side = () => { const a = rnd(0, TAU); return shut[Math.round(a / TAU * 12) % 12] ? a + Math.PI : a; };
    speck('puff', { at: mid, size: 1.5 * size, grow: 1.5, life: .07, color: 0xffe6e2, glow: true, hold: .5 });
    for (let i = 0; i < much(30); i++) { const big = (i % 3 ? rnd(.06, .13) : rnd(.15, .25)) * size; add('pulp', { at: mid, v: ball3(side(), rnd(.1, 1.45), rnd(5, 17) * size), size: [big * rnd(.8, 1.4), big, big * rnd(.8, 1.2)], life: rnd(6, 9.5), floor, spin: 14 }); }
    for (let i = 0; i < much(36); i++) { const big = (i < 9 ? rnd(.46, .64) : rnd(.22, .42)) * size; add('shard', { at: mid, v: ball3(side(), rnd(.2, 1.4), rnd(6, 16) * size), size: big, life: rnd(7, 10), floor, spin: 16 }); }
    for (let i = 0; i < much(16); i++) add('slice', { at: mid, v: ball3(side(), rnd(.4, 1.4), rnd(6, 15) * size), size: rnd(.32, .56) * size, life: rnd(7, 10), floor, spin: 12 });
    for (let i = 0; i < much(80); i++) { const v = ball3(side(), rnd(-.05, 1.3), rnd(7, 24) * size); speck('bead', { at: mid, v, size: [.03, .017, .045], color: 0x160c09, life: rnd(4, 7), hold: .85, fall: G, spin: 9, floor: floor + .02 }); }
    for (let i = 0; i < much(12); i++) { const a = rnd(0, TAU), v = rnd(2, 8) * size; speck('puff', { at: P(mid.x + Math.cos(a) * .4, mid.y + rnd(0, .8), mid.z + Math.sin(a) * .4), v: P(Math.cos(a) * v, rnd(2, 8), Math.sin(a) * v), size: rnd(.35, .6) * size, grow: 2.4, life: rnd(.3, .65), color: 0xffb4b4, alpha: .28, fall: 12 }); }
    window.PVP_WATER?.burst(at, size * .72, floor, 'melon');
    for (const l of lumps) add('slice', { at, v: P(l.vx, l.vy, l.vz), size: .62, life: l.secs + .2, floor: l.y - .05, spin: 11, fall: 16, done: () => splat(l) });
    return true;
  }
  // A big slice comes down
  function splat(l) {
    const there = P(l.x, l.y + .12, l.z), speck = PVP_SPECKS.add; playSoundEvent('splat', { position: there, volume: 1.5, minGap: 40 });
    stainReady(); speck('juice', { at: P(l.x, l.y + .035, l.z), turn: FLAT.clone().multiply(Q.setFromAxisAngle(P(0, 0, 1), rnd(0, TAU))), size: [rnd(.75, 1), rnd(.75, 1), 1], life: 9, hold: .8 }); speck('puff', { at: there, size: .5, grow: 1.9, life: .2, color: 0xffb0b0, alpha: .5 });
    for (let i = 0; i < 5; i++) { const big = rnd(.05, .13); add('pulp', { at: there, v: ball3(rnd(0, TAU), rnd(.5, 1.4), rnd(3, 7)), size: [big * 1.2, big, big], life: rnd(5, 8), floor: l.y }); } for (let i = 0; i < 2; i++) add('shard', { at: there, v: ball3(rnd(0, TAU), rnd(.6, 1.4), rnd(3, 6)), size: rnd(.14, .22), life: rnd(5, 8), floor: l.y });
    for (let i = 0; i < 16; i++) speck('bead', { at: there, v: ball3(rnd(0, TAU), rnd(.3, 1.4), rnd(3, 9)), size: rnd(.012, .035), color: one(RED), life: rnd(.3, .6), hold: .8, fall: G, floor: l.y }); for (let i = 0; i < 6; i++) speck('bead', { at: there, v: ball3(rnd(0, TAU), rnd(.3, 1.3), rnd(3, 8)), size: [.02, .012, .03], color: 0x160c09, life: rnd(3, 5), hold: .85, fall: G, spin: 9, floor: l.y + .02 });
  }
  // One in the air, head over heels. r: how big the round is for whoever is hit by it
  function round(r) { const g = new THREE.Group(), m = new THREE.Mesh(ball(), paint()); m.scale.setScalar(Math.max(r * 2.6, .34)); m.rotation.z = .5; m.userData.noSmooth = m.userData.sharedGeo = m.userData.sharedLook = true; g.add(m); g._spin = { x: 11, y: 2, z: 4 }; g._alignToDir = false; return g; }
  const clear = () => { for (const H of Object.values(HEAPS)) if (H.mesh) H.live.length = H.mesh.count = 0; };
  // Made, and known to the graphics card, before the first one bursts
  function ready() { stainReady(); for (const kind in HEAPS) heap(kind); ball(); window.PVP_WATER?.ready(); }
  return { burst, round, paint, ball, slice, join, uv, tick, clear, ready, get count() { return Object.values(HEAPS).reduce((k, H) => k + (H.live?.length || 0), 0); } };
})();
