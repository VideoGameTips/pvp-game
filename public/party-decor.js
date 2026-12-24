// ── The party games' own dress ──────────────────────────────────────────────────
// Strings of flags carried by balloons, more balloons that burst when a shot goes through them, confetti in the air and on the floor. It is hung
// on whichever hall the match is in and comes down when something else is played. LOOKS ONLY: nothing of it stops a step or a shot, and it hangs
// higher than a head. The balloons a map gets are always the same ones, for everybody in the match.
//   PVP_PARTY.dress()      (activateMap, initMatch) puts it up or takes it down, as the mode asks
window.PVP_PARTY = (() => {
  const COLORS = [0xff4f6d, 0xffc53d, 0x3da9fc, 0x4fd18b, 0xb06cff, 0xff8a3d], BUNCH = 5, R = .34;
  const clock = { value: 0 }, M = new THREE.Matrix4(), UP = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(), C = new THREE.Color();
  let hung = null;

  const wanted = () => {
    const cfg = selectedModeConfig, id = cfg && currentModeId();
    if (!id || cfg.forcedMap || rulesOf(cfg).map || !PVP_SETS.isParty(id)) return null;
    return activeMapName === 'lobby13' || HILL_MAPS.has(activeMapName) || !MAP_BOUNDS[activeMapName] ? null : activeMapName;
  };
  // The top of what stands at a spot, and how much air is over it.
  function standsAt(x, z) {
    let top = !MAP_VOID[activeMapName] || floorExistsAt(x, z) ? 0 : -Infinity;
    const here = wallColliders.filter(b => x > b.min.x - .5 && x < b.max.x + .5 && z > b.min.z - .5 && z < b.max.z + .5).sort((a, b) => a.min.y - b.min.y);
    for (const b of here) if (b.min.y <= Math.max(top, 0) + .3) top = Math.max(top, b.max.y);
    const roof = Math.min(Infinity, ...here.filter(b => b.min.y > top + .3).map(b => b.min.y));
    return { top, air: roof - top };
  }
  const colored = (points, colors) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); return g; };
  const swaying = (material, how) => { material.onBeforeCompile = s => { s.uniforms.clock = clock; s.vertexShader = 'uniform float clock;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + how); }; material.customProgramCacheKey = () => how; return material; };

  function build(id) {
    const dice = _thRng('party:' + id), { halfX, halfZ } = MAP_BOUNDS[id], group = new THREE.Group(), pick = () => COLORS[dice() * COLORS.length | 0];
    const balloons = [], cords = [];
    const bunch = (x, y, z, down) => {                                        // five of them, their cords tied together `down` metres below
      for (let i = 0; i < BUNCH; i++) {
        const a = i / BUNCH * 6.283 + dice(), far = i ? .42 : 0;
        balloons.push({ x: x + Math.cos(a) * far, y: y + (i ? dice() * .5 : .75), z: z + Math.sin(a) * far, color: pick(), back: 0, big: 1 });
        const b = balloons.at(-1); cords.push(b.x, b.y - R * 1.2, b.z, x, y - down, z);
      }
    };
    // the strings go across the shorter way, each a little askew and at its own height
    const flags = [], tints = [], long = halfZ > halfX, wide = Math.min(halfX, halfZ) * .96, way = Math.max(halfX, halfZ) * .84, strings = Math.max(4, Math.min(8, Math.round(way / 6)));
    for (let s = 0; s < strings; s++) {
      const along = -way + (s + .5) * 2 * way / strings, off = (dice() - .5) * 7, y = 9 + (s % 2) * 1.6 + dice(), sag = 1.2 + wide * .045, n = Math.round(wide * 2 / .8);
      const spot = t => { const u = -wide + 2 * wide * t, v = along + off * (t - .5) * 2; return [long ? u : v, y - sag * 4 * t * (1 - t), long ? v : u]; };
      for (let i = 0; i < n; i++) {
        const [ax, ay, az] = spot(i / n), [bx, by, bz] = spot((i + 1) / n), k = .12;
        C.set(COLORS[(i + s) % COLORS.length]).multiplyScalar(.86 + .14 * (i % 2));
        flags.push(ax + (bx - ax) * k, ay, az + (bz - az) * k, bx - (bx - ax) * k, by, bz - (bz - az) * k, (ax + bx) / 2, (ay + by) / 2 - .74, (az + bz) / 2);
        for (let c = 0; c < 3; c++) tints.push(C.r, C.g, C.b);
        cords.push(ax, ay, az, bx, by, bz);
      }
      for (const t of [0, 1]) bunch(...spot(t).map((v, i) => v + (i === 1 ? .9 : 0)), .9);
    }
    // and bunches here and there, over the floor or over what stands on it
    const taken = [], room = halfX * halfZ * 4, most = Math.max(12, Math.min(30, room / 260));
    for (let i = 0; i < 500 && taken.length < most; i++) {
      const x = (dice() * 2 - 1) * halfX * .9, z = (dice() * 2 - 1) * halfZ * .9, { top, air } = standsAt(x, z);
      if (top < -5 || air < 4.6 || taken.some(p => Math.hypot(p.x - x, p.z - z) < 9)) continue;
      taken.push({ x, z }); bunch(x, top + 2.7, z, 2.7);
    }
    const bits = [], paint = [];
    for (let i = 0; i < Math.min(1600, room / 5); i++) {                                           // confetti that has come down
      const x = (dice() * 2 - 1) * halfX * .95, z = (dice() * 2 - 1) * halfZ * .95, { top, air } = standsAt(x, z), a = dice() * 6.283, w = .05 + dice() * .05, h = w * .55;
      if (top < -5 || air < 3) continue;
      const cx = Math.cos(a), sx = Math.sin(a), y = top + .018 + dice() * .01, p = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => [x + u * cx - v * sx, y, z + u * sx + v * cx]);
      bits.push(...p[0], ...p[2], ...p[1], ...p[0], ...p[3], ...p[2]); C.set(pick()); for (let c = 0; c < 6; c++) paint.push(C.r, C.g, C.b);
    }
    const flat = (points, colors, sway) => new THREE.Mesh(colored(points, colors), swaying(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), sway));
    group.add(flat(flags, tints, 'if (gl_VertexID % 3 == 2) transformed.xz += sin(clock * 2.3 + position.x * .7 + position.z * .9) * vec2(.16, .22);'), flat(bits, paint, ''),
      new THREE.LineSegments(colored(cords), new THREE.LineBasicMaterial({ color: 0xf2f2f2, transparent: true, opacity: .55 })));
    // one balloon: a drop with its knot
    const round = [[0, -1.32], [.13, -1.3], [.05, -1.2], [.3, -.98], [.66, -.62], [.92, -.16], [1, .22], [.88, .66], [.56, .96], [0, 1.08]].map(([x, y]) => new THREE.Vector2(x * R, y * R));
    const mesh = new THREE.InstancedMesh(new THREE.LatheGeometry(round, 12), swaying(new THREE.MeshPhongMaterial({ shininess: 70, specular: 0x777777 }), 'transformed.xz += sin(clock * 1.3 + vec2(instanceMatrix[3].x * 3., instanceMatrix[3].z * 2.) + vec2(0., 1.6)) * .05;'), balloons.length);
    balloons.forEach((b, i) => { mesh.setColorAt(i, C.set(b.color)); place(mesh, i, b); });
    mesh.frustumCulled = false; mesh.userData.noSmooth = true; group.add(mesh);
    group.traverse(o => { o.raycast = () => {}; });
    scene.add(group);
    return { id, group, mesh, balloons, air: _atmoMakeFx('confetti') };
  }
  function place(mesh, i, b) { mesh.setMatrixAt(i, M.compose(at.set(b.x, b.y, b.z), UP, size.setScalar(b.big))); mesh.instanceMatrix.needsUpdate = true; }
  function dress() {
    const id = wanted();
    if (hung && hung.id !== id) {
      scene.remove(hung.group); hung.group.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); hung.mesh.dispose(); hung = null;
    }
    if (id && !hung) hung = build(id);
    if (hung?.air && !ATMO.fx.includes(hung.air)) ATMO.fx.push(hung.air = _atmoMakeFx('confetti'));      // (a map put up again has cleared the air)
  }

  function burst(i, own) {
    const b = hung.balloons[i]; b.big = 0; b.back = 18 + Math.random() * 14; place(hung.mesh, i, b);
    for (let k = 0; k < 16; k++) PVP_SPECKS.add('chip', { at: b, size: [.05, .008, .035], color: k % 3 ? COLORS[k % COLORS.length] : b.color, life: 1.1 + Math.random() * .9, hold: .7, fall: 2.6, spin: 7,
      v: at.set(Math.random() - .5, Math.random() * .8 - .1, Math.random() - .5).multiplyScalar(3.4) });
    PVP_SPECKS.add('puff', { at: b, size: .3, color: b.color, alpha: .8, life: .14, grow: 2.2 });
    playSoundEvent('balloon', { position: at.set(b.x, b.y, b.z).clone(), remote: !own, minGap: 30 });
  }
  // How near the way a round made in this frame comes to a balloon.
  function through(p, q, b) {
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, long = dx * dx + dy * dy + dz * dz;
    const t = long ? Math.max(0, Math.min(1, ((b.x - p.x) * dx + (b.y - p.y) * dy + (b.z - p.z) * dz) / long)) : 0;
    return (p.x + dx * t - b.x) ** 2 + (p.y + dy * t - b.y) ** 2 + (p.z + dz * t - b.z) ** 2 < .16;
  }
  function tick(dt) {
    if (!hung) return;
    clock.value += dt;
    for (const shot of localBullets) {
      const now = shot.mesh.position, was = shot._ball ||= shot.isOwn ? camera.position.clone() : now.clone();
      hung.balloons.forEach((b, i) => { if (b.big === 1 && through(was, now, b)) burst(i, shot.isOwn); });
      was.copy(now);
    }
    hung.balloons.forEach((b, i) => {                                         // blown up again after a while
      if (b.big === 1) return;
      if (b.back > 0) { b.back -= dt; return; }
      b.big = Math.min(1, b.big + dt * 2.5); place(hung.mesh, i, b);
    });
  }
  eachFrame('party dress', tick, 'specks');
  return { dress, up: () => hung };
})();
