// ── Specks ─────────────────────────────────────────────────────────────────────────────────────────
// Everything small that flies about and is gone in a moment: sparks, chips of wall, dust, the marks shots leave. Each used to be a mesh of its own with a
// timer of its own, 400 of them in a busy fight. Here they are entries in a list and each shape is drawn once, however many there are.
//   PVP_SPECKS.add(shape, { at, v, size, color, alpha, life, fall, spin, turn, grow, glow, hold, streak })
//     shape  'chip' a box | 'puff' smoke, dust or a glow, soft at the edge and always facing you | 'hole' what a shot leaves in a wall | 'ring' a soft band (both flat, facing the +Z of `turn`)
//     size   a number (for 'puff', 'ring' and 'hole' the radius) or [x, y, z], in metres
//     v      metres a second         fall  how much of that it loses to the ground every second          spin  turns, in radians a second, about x and z
//     grow   its size at the end (1: stays)   glow  lights up what is behind it      hold  the share of its life before it starts to fade
//     streak it lies along its flight and is as long as the way it makes in so many seconds (a spark)
window.PVP_SPECKS = (() => {
  const MOST = 700, SIZE = 64;
  const picture = draw => { const c = document.createElement('canvas'); c.width = c.height = SIZE; draw(c.getContext('2d'), SIZE / 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const fading = (g, at, r, stops) => { const f = g.createRadialGradient(at[0], at[1], 0, at[0], at[1], r); stops.forEach(([where, color]) => f.addColorStop(where, color)); g.fillStyle = f; g.fillRect(0, 0, SIZE, SIZE); };
  const SHAPES = {
    chip: { shape: () => new THREE.BoxGeometry(1, 1, 1) },
    puff: { shape: () => new THREE.PlaneGeometry(2.6, 2.6), faces: true, look: () => picture((g, m) => fading(g, [m, m], m, [[0, '#fff'], [.35, 'rgba(255,255,255,.8)'], [.7, 'rgba(255,255,255,.25)'], [1, 'rgba(255,255,255,0)']])) },
    ring: { shape: () => new THREE.PlaneGeometry(2.5, 2.5), look: () => picture((g, m) => fading(g, [m, m], m, [[0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,.05)'], [.74, 'rgba(255,255,255,.4)'], [.8, '#fff'], [.86, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']])) },
    hole: { shape: () => new THREE.PlaneGeometry(3, 3), flat: true, look: () => picture((g, m) => {       // soot, the pale rim where the paint broke off, the hole with a few cracks
      fading(g, [m, m], m, [[0, 'rgba(20,17,15,.85)'], [.45, 'rgba(24,21,18,.4)'], [1, 'rgba(24,21,18,0)']]);
      const ragged = (r, color) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, k = r * (.8 + .4 * ((i * 7 % 5) / 4)); g.lineTo(m + Math.cos(a) * k, m + Math.sin(a) * k); } g.fill(); };
      ragged(m * .4, 'rgba(178,168,154,.5)'); ragged(m * .28, '#0c0a09');
      g.strokeStyle = 'rgba(12,10,9,.75)'; g.lineWidth = 1.4; for (const a of [.4, 1.7, 2.9, 4.1, 5.3]) { g.beginPath(); g.moveTo(m, m); g.lineTo(m + Math.cos(a) * m * .55, m + Math.sin(a) * m * .55); g.stroke(); }
    }) },
  };
  const sorts = new Map(), M = new THREE.Matrix4(), T = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), where = new THREE.Vector3(), way = new THREE.Vector3(), C = new THREE.Color();
  const Z = new THREE.Vector3(0, 0, 1), ROLL = new THREE.Quaternion(), YOU = new THREE.Quaternion();
  function sort(shape, glow) {
    const key = shape + (glow ? '+' : ''); let k = sorts.get(key); if (k) return k;
    const kind = SHAPES[shape], geometry = kind.shape(), fade = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1); geometry.setAttribute('fade', fade);
    const material = new THREE.MeshBasicMaterial({ map: kind.look?.() || null, transparent: true, depthWrite: false, fog: !glow, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
      polygonOffset: !!kind.flat, polygonOffsetFactor: -2 });          // (a mark lies on the wall: a little nearer, or the two fight for the same pixels)
    material.onBeforeCompile = s => {
      s.vertexShader = 'attribute float fade; varying float vFade;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = fade;');
      s.fragmentShader = 'varying float vFade;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vFade;');
    };
    const mesh = new THREE.InstancedMesh(geometry, material, MOST); mesh.setColorAt(0, C.set(0xffffff));
    mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.userData.noSmooth = true; mesh.count = 0; scene.add(mesh);
    sorts.set(key, k = { mesh, fade, live: [], faces: kind.faces }); return k;
  }
  function add(shape, { at, v = null, size = 0.02, color = 0xffffff, alpha = 1, life = 0.3, fall = 0, spin = 0, turn = null, grow = 1, glow = false, hold = 0, streak = 0 }) {
    if (window.PVP_BATTLE_SIM?.lowEffects) return;
    const { live } = sort(shape, glow); if (live.length >= MOST) live.shift();
    live.push({ x: at.x, y: at.y, z: at.z, vx: v ? v.x : 0, vy: v ? v.y : 0, vz: v ? v.z : 0, size: Array.isArray(size) ? size : [size, size, size],
      color, alpha, life, fall, spin, turn, grow, hold, streak, age: 0, rx: Math.random() * 3.14, ry: Math.random() * 3.14, rz: Math.random() * 3.14 });
  }
  function tick(dt) {
    camera.getWorldQuaternion(YOU);
    for (const { mesh, fade, live, faces } of sorts.values()) {
      let n = 0;
      for (const p of live) {
        p.age += dt; if (p.age >= p.life) continue;
        const t = p.age / p.life, big = 1 + (p.grow - 1) * t; let long = p.size[2];
        p.vy -= p.fall * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.streak) { const speed = way.set(p.vx, p.vy, p.vz).length() || 1; T.setFromUnitVectors(Z, way.divideScalar(speed)); long = Math.max(p.size[0], speed * p.streak); }
        else if (p.turn || faces) T.copy(p.turn || YOU).multiply(ROLL.setFromAxisAngle(Z, p.rz));
        else T.setFromEuler(E.set(p.rx + p.spin * p.age, p.ry, p.rz + p.spin * p.age * 0.7));
        mesh.setMatrixAt(n, M.compose(where.set(p.x, p.y, p.z), T, S.set(p.size[0] * big, p.size[1] * big, long * big)));
        mesh.setColorAt(n, C.set(p.color)); fade.array[n] = p.alpha * (t <= p.hold ? 1 : (1 - t) / (1 - p.hold));
        live[n++] = p;
      }
      live.length = n; mesh.count = n;
      if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = fade.needsUpdate = true;
    }
  }
  const clear = () => { for (const { mesh, live } of sorts.values()) { live.length = 0; mesh.count = 0; } };
  const ready = () => { for (const shape in SHAPES) { sort(shape, false); sort(shape, true); } };       // (there before the first one flies: map-loader.js)
  return { add, tick, clear, ready, count: () => [...sorts.values()].reduce((n, k) => n + k.live.length, 0) };
})();
