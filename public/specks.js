// ── Specks ─────────────────────────────────────────────────────────────────────────────────────────
// Everything small that flies about and is gone in a moment: sparks, chips of wall, dust, the marks shots leave. Each used to be a mesh of its own with a
// timer of its own, 400 of them in a busy fight. Here they are entries in a list and each shape is drawn once, however many there are.
//   PVP_SPECKS.add(shape, { at, v, size, color, alpha, life, fall, spin, turn, grow, glow, hold, streak, floor })
//     shape  'chip' a box | 'bead' a ball | 'gem' an eight-sided stone | 'puff' smoke, dust or a glow, soft at the edge and always facing you | flat ones, facing the +Z of `turn`: 'hole' what a shot leaves in a wall, 'splat' what
//            paint and cream leave there, 'ring' a soft band, 'lit' light on the ground, 'burnt' soot on it
//     size   a number (for all but 'chip' the radius) or [x, y, z], in metres          floor  how high the ground is: there it bounces once or twice and stays
//     v      metres a second         fall  how much of that it loses to the ground every second          spin  turns, in radians a second, about x and z
//     grow   its size at the end (1: stays)   glow  lights up what is behind it      hold  the share of its life before it starts to fade
//     streak it lies along its flight and is as long as the way it makes in so many seconds (a spark)
//     run    its height grows from nothing in so many seconds, fast at first (paint that runs down)          roll  how a flat one is turned (by itself it lies anyhow)
window.PVP_SPECKS = (() => {
  const MOST = 700, SIZE = 64;
  const picture = (draw, size = SIZE) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size / 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const fading = (g, at, r, stops) => { const f = g.createRadialGradient(at[0], at[1], 0, at[0], at[1], r); stops.forEach(([where, color]) => f.addColorStop(where, color)); g.fillStyle = f; g.fillRect(0, 0, SIZE, SIZE); };
  const SHAPES = {
    chip: { shape: () => new THREE.BoxGeometry(1, 1, 1) }, bead: { shape: () => new THREE.SphereGeometry(1, 7, 5) }, gem: { shape: () => new THREE.OctahedronGeometry(1) },
    puff: { shape: () => new THREE.PlaneGeometry(2.6, 2.6), faces: true, look: () => picture((g, m) => fading(g, [m, m], m, [[0, '#fff'], [.35, 'rgba(255,255,255,.8)'], [.7, 'rgba(255,255,255,.25)'], [1, 'rgba(255,255,255,0)']])) },
    ring: { shape: () => new THREE.PlaneGeometry(2.5, 2.5), look: () => picture((g, m) => fading(g, [m, m], m, [[0, 'rgba(255,255,255,0)'], [.5, 'rgba(255,255,255,.05)'], [.74, 'rgba(255,255,255,.4)'], [.8, '#fff'], [.86, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']])) },
    hole: { shape: () => new THREE.PlaneGeometry(3, 3), flat: true, look: () => picture((g, m) => {       // soot, the pale rim where the paint broke off, the hole with a few cracks
      fading(g, [m, m], m, [[0, 'rgba(20,17,15,.85)'], [.45, 'rgba(24,21,18,.4)'], [1, 'rgba(24,21,18,0)']]);
      const ragged = (r, color) => { g.fillStyle = color; g.beginPath(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, k = r * (.8 + .4 * ((i * 7 % 5) / 4)); g.lineTo(m + Math.cos(a) * k, m + Math.sin(a) * k); } g.fill(); };
      ragged(m * .4, 'rgba(178,168,154,.5)'); ragged(m * .28, '#0c0a09');
      g.strokeStyle = 'rgba(12,10,9,.75)'; g.lineWidth = 1.4; for (const a of [.4, 1.7, 2.9, 4.1, 5.3]) { g.beginPath(); g.moveTo(m, m); g.lineTo(m + Math.cos(a) * m * .55, m + Math.sin(a) * m * .55); g.stroke(); }
    }) },
    splat: { shape: () => new THREE.PlaneGeometry(2.6, 2.6), flat: true, look: () => picture((g, m) => {    // tongues thrown out of a thick wet blob, drops beyond them, light on the lumps
      const TONGUES = [.78, .52, .96, .6, .84, .5, .9, .66, .56, .98, .58, .74, .88], step = 6.2832 / TONGUES.length, at = (r, a) => [m + Math.cos(a) * r * m, m + Math.sin(a) * r * m];
      const blob = (k, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(...at(.4 * k, 0)); TONGUES.forEach((r, i) => { const a = i * step; g.bezierCurveTo(...at(r * k, a + step * .12), ...at(r * k, a + step * .72), ...at((.38 + .05 * (i % 3)) * k, a + step)); }); g.fill(); };
      const drop = (r, a, big, color) => { g.fillStyle = color; g.beginPath(); g.arc(...at(r, a), big * m, 0, 7); g.fill(); };
      TONGUES.forEach((r, i) => { if (i % 2) drop(Math.min(.93, r + .22), i * step + .3, .025 + .02 * (i % 3), '#e9e9e9'); });
      blob(1, '#cfcfcf'); blob(.93, '#f2f2f2'); g.globalAlpha = .55; for (const [r, a, big] of [[.2, .6, .2], [.26, 2.6, .16], [.24, 4.5, .19]]) { drop(r, a, big, '#d8d8d8'); drop(r, a - .25, big * .8, '#ffffff'); }
    }, 128) },
  };
  Object.assign(SHAPES, {
    lit: { shape: SHAPES.puff.shape, flat: true, look: SHAPES.puff.look },                                  // a patch of ground with light on it
    burnt: { shape: () => new THREE.PlaneGeometry(2.8, 2.8), flat: true, look: () => picture((g, m) => {    // what a blast leaves on the ground: soot, thrown outwards in streaks, darkest round the middle
      const soot = g.createRadialGradient(m, m, 0, m, m, m * .62); for (const [at, a] of [[0, .82], [.35, .88], [.7, .5], [1, 0]]) soot.addColorStop(at, `rgba(13,10,8,${a})`); g.fillStyle = soot; g.fillRect(0, 0, m * 2, m * 2);
      let r = 7; const some = () => (r = r * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < 90; i++) { const a = some() * 6.283, from = m * (.18 + .3 * some()), to = m * (.55 + .43 * some() ** 1.6), wide = .02 + .06 * some(); g.fillStyle = `rgba(14,11,9,${.12 + .3 * some()})`; g.beginPath(); g.moveTo(m + Math.cos(a - wide) * from, m + Math.sin(a - wide) * from); g.lineTo(m + Math.cos(a) * to, m + Math.sin(a) * to); g.lineTo(m + Math.cos(a + wide) * from, m + Math.sin(a + wide) * from); g.fill(); }
      for (let i = 0; i < 60; i++) { const a = some() * 6.283, d = m * (.1 + .8 * some()); g.fillStyle = `rgba(12,9,7,${.2 + .4 * some()})`; g.beginPath(); g.arc(m + Math.cos(a) * d, m + Math.sin(a) * d, 1 + 2.4 * some(), 0, 7); g.fill(); }
    }, 256) },
  });
  const more = kinds => Object.assign(SHAPES, kinds);                                                     // (what a file fetched later brings along: ice.js)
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
  function add(shape, { at, v = null, size = 0.02, color = 0xffffff, alpha = 1, life = 0.3, fall = 0, spin = 0, turn = null, grow = 1, glow = false, hold = 0, streak = 0, floor = -Infinity, run = 0, roll = null }) {
    if (window.PVP_BATTLE_SIM?.lowEffects) return;
    const { live } = sort(shape, glow); if (live.length >= MOST) live.shift();
    live.push({ x: at.x, y: at.y, z: at.z, vx: v ? v.x : 0, vy: v ? v.y : 0, vz: v ? v.z : 0, size: Array.isArray(size) ? size : [size, size, size],
      color, alpha, life, fall, spin, turn, grow, hold, streak, floor, age: 0, run, rx: Math.random() * 3.14, ry: Math.random() * 3.14, rz: roll ?? Math.random() * 3.14 });
  }
  function tick(dt) {
    camera.getWorldQuaternion(YOU);
    for (const { mesh, fade, live, faces } of sorts.values()) {
      let n = 0;
      for (const p of live) {
        p.age += dt; if (p.age >= p.life) continue;
        const t = p.age / p.life, big = 1 + (p.grow - 1) * t; let long = p.size[2];
        p.vy -= p.fall * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < p.floor) { p.y = p.floor; p.vy *= -.25; p.vx *= .5; p.vz *= .5; p.rx += p.spin * p.age; p.rz += p.spin * p.age * .7; p.spin = 0; }
        if (p.streak) { const speed = way.set(p.vx, p.vy, p.vz).length() || 1; T.setFromUnitVectors(Z, way.divideScalar(speed)); long = Math.max(p.size[0], speed * p.streak); }
        else if (p.turn || faces) T.copy(p.turn || YOU).multiply(ROLL.setFromAxisAngle(Z, p.rz));
        else T.setFromEuler(E.set(p.rx + p.spin * p.age, p.ry, p.rz + p.spin * p.age * 0.7));
        mesh.setMatrixAt(n, M.compose(where.set(p.x, p.y, p.z), T, S.set(p.size[0] * big, p.size[1] * big * (p.run ? Math.min(1, p.age / p.run) ** .45 : 1), long * big)));
        mesh.setColorAt(n, C.set(p.color)); fade.array[n] = p.alpha * (t <= p.hold ? 1 : (1 - t) / (1 - p.hold));
        live[n++] = p;
      }
      live.length = n; mesh.count = n;
      if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = fade.needsUpdate = true;
    }
  }
  const clear = () => { for (const { mesh, live } of sorts.values()) { live.length = 0; mesh.count = 0; } };
  const ready = () => { for (const shape in SHAPES) { sort(shape, false); sort(shape, true); } };       // (there before the first one flies: map-loader.js)
  return { add, more, tick, clear, ready, pictureOf: shape => sort(shape, false).mesh.material.map, count: () => [...sorts.values()].reduce((n, k) => n + k.live.length, 0) };
})();

// ── Wet rounds ───────────────────────────────────────────────────────────────────
// Paint, foam and cream strike no sparks: they burst into drops, and a splat of their own colour stays on the wall or the floor. Paint runs down a wall.
//   burst(b, at)            the drops where round b landed. true: it was a wet one
//   leave(b, at, normal)    the splat it leaves there. true: it was a wet one
window.PVP_SPLATS = (() => {
  const WET = {              // r: how far the splat reaches (m), life: how long it stays (s), of: the colours of its drops (none: the colour it flew in), runs: how many tears run down, shell: it was a ball with a skin
    cream_pie:     { r: .5,  life: 26, color: 0xfffaf0, of: [0xfff6e4, 0xfff6e4, 0xffffff, 0xe2ab5a, 0xc9222e] },
    paintball:     { r: .4,  life: 20, runs: 4, shell: true },
    gravity_paint: { r: .3,  life: 16, runs: 2 },
    foam_cannon:   { r: .3,  life: 16 },
  };
  const Z = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0), some = (a, b) => a + Math.random() * (b - a), mixed = (c, to, k) => new THREE.Color(c).lerp(new THREE.Color(to), k).getHex();
  // One tear of paint: thin where it left the splat, a fat drop at its end, with light on it. It hangs from its upper edge.
  PVP_SPECKS.more({ tear: { shape: () => new THREE.PlaneGeometry(1, 1).translate(0, -.5, 0), flat: true, look: () => {
    const c = document.createElement('canvas'); c.width = 48; c.height = 256; const g = c.getContext('2d'), side = (wide, color) => { g.fillStyle = color; g.beginPath(); g.moveTo(24 - wide * .9, 0); g.bezierCurveTo(24 - wide * .35, 60, 24 - wide * .45, 150, 24 - wide, 222); g.arc(24, 230, wide, Math.PI, 0, true); g.bezierCurveTo(24 + wide * .45, 150, 24 + wide * .35, 60, 24 + wide * .9, 0); g.closePath(); g.fill(); };
    side(21, '#c4c4c4'); side(17, '#efefef'); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(18, 224, 4, 11, .2, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; } } });
  function burst(b, at) {
    const wet = WET[b.weaponId]; if (!wet) return false;
    const color = wet.color ?? b.color ?? 0xffffff, big = wet.r / .5, add = PVP_SPECKS.add, way = (up = -.1) => new THREE.Vector3(some(-1, 1), some(up, 1), some(-1, 1)).normalize();
    const drops = wet.of || [color, color, mixed(color, 0xffffff, .28), mixed(color, 0x000000, .2)];
    for (let i = 0; i < (wet.shell ? 22 : 12); i++) add(wet.shell ? 'bead' : 'chip', { at, size: wet.shell ? some(.012, .042) : some(.03, .075) * Math.max(.5, big), color: drops[i % drops.length], life: some(.4, .8), hold: .75, fall: 11, spin: 8, v: way().multiplyScalar(some(1.6, wet.shell ? 6 : 4.4)) });
    if (wet.shell) for (let i = 0; i < 5; i++) add('chip', { at, size: [some(.05, .09), .008, some(.04, .07)], color: mixed(color, 0xffffff, .4), life: some(.6, 1), hold: .7, fall: 9, spin: 16, v: way(.1).multiplyScalar(some(1.5, 3.6)) });      // (what is left of its skin)
    add('puff', { at, size: .3 * big + .06, color, alpha: wet.shell ? .55 : .75, life: wet.shell ? .3 : .2, grow: 2 });
    playSoundEvent('splat', { position: at, remote: !b.isOwn, minGap: 45 });
    return true;
  }
  function leave(b, at, normal) {
    const wet = WET[b.weaponId]; if (!wet) return false;
    const turn = new THREE.Quaternion().setFromUnitVectors(Z, normal), color = wet.color ?? b.color ?? 0xffffff, add = PVP_SPECKS.add, on = (x = 0, y = 0, off = .014) => new THREE.Vector3(x, y, 0).applyQuaternion(turn).add(at).addScaledVector(normal, off);
    add('splat', { at: on(), turn, size: [wet.r * some(.8, 1.1), wet.r * some(.8, 1.1), 1], color, life: wet.life, hold: .85 });
    if (!wet.runs) return true;
    for (let i = 0; i < 5; i++) { const a = some(0, 6.28), far = wet.r * some(1, 1.9), size = wet.r * some(.08, .24); add('splat', { at: on(Math.cos(a) * far, Math.sin(a) * far, .011), turn, size, color, life: wet.life, hold: .85 }); }      // what flew farther
    if (Math.abs(normal.y) > .5) return true;
    const upright = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(UP, normal).normalize(), UP, normal));      // on a wall it runs: straight down
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(upright);
    for (let i = 0; i < wet.runs; i++) add('tear', { at: at.clone().addScaledVector(normal, .013).addScaledVector(side, wet.r * some(-.62, .62)).addScaledVector(UP, wet.r * some(-.3, .1)), turn: upright, roll: 0, size: [some(.03, .055), wet.r * some(.8, 2.1), 1], run: some(1.4, 4), color, life: wet.life, hold: .85 });
    return true;
  }
  return { burst, leave };
})();
