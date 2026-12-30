// 🏃 PARKOUR: what you see. Your two hands (on the wall, on the edge, round the bar), the way the view moves with the body, those who run with you, the clock,
// the line that says who is in front, and the score. Nothing in here moves you: that is parkour.js.
(() => {
  'use strict';
  const C = window.PVP_PARKOUR, M = C.me, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;

  // ── the hands ──
  // An open hand, palm down, the fingers ahead. (arms.js has the fist.)
  HAND_POSES.flat ||= () => [armBlock([0, 0, 8], [54, 20, 58], 'back'), ...[-20, -6.7, 6.7, 20].map(x => armBlock([x, 0, -38 + Math.abs(x - 4) * .22], [12, 15, 40], 'finger')), armBlock([-33, -2, 2], [13, 15, 38], 'finger', [0, .55, 0])];
  let hands = null; const zAxis = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3(), elbow = new THREE.Vector3(), turn = new THREE.Quaternion(), back = new THREE.Quaternion(), tilt = new THREE.Euler();
  function makeHands() {
    hands = [-1, 1].map(side => {
      const g = _makeViewHand(side, 'fist'), open = _makeViewHand(side, 'flat').children[0]; g.add(open); addSleeve(g, zAxis); camera.add(g);
      g.children[0].name = 'fist'; open.name = 'open'; g.visible = false; return Object.assign(g, { _side: side, _open: open, _fist: g.children[0], _at: new THREE.Vector3(side * .3, -.4, -.45), _q: new THREE.Quaternion() });
    });
    refreshViewArms();
  }
  // Hand i: where it goes (seen from the camera), how it is turned, open or closed. world: that place is one in the world, and the hand stays on it.
  function hold(i, x, y, z, { open = false, rx = 0, ry = 0, rz = 0, rate = 16, hang = false } = {}, dt) {
    const g = hands[i], k = 1 - Math.exp(-dt * rate); g._at.lerp(v.set(x, y, z), k); g._q.slerp(turn.setFromEuler(tilt.set(rx, ry, rz)), k);
    g.position.copy(g._at); g.quaternion.copy(g._q); g._open.visible = open; g._fist.visible = !open; g.visible = true;
    (hang ? elbow.set(g._side * .95, .02, .12) : elbow.set(g._side * .46, -.62, .10)).sub(g._at).applyQuaternion(back.copy(g._q).invert()).normalize(); g._arm.quaternion.setFromUnitVectors(zAxis, elbow);      // (the sleeve runs back to the elbow, wherever the hand is)
  }
  const seen = (x, y, z) => camera.worldToLocal(new THREE.Vector3(x, y, z));
  let phase = 0;
  function poseHands(dt) {
    if (!hands) makeHands();
    const m = M.move, w = window._wallRun, sliding = window._slideUntil && Date.now() < window._slideUntil, speed = Math.hypot(playerVelocity.x, playerVelocity.z), quick = clamp((speed - 2) / 8, 0, 1);
    if (!M.air && !m) phase += speed * dt / 5.4 * Math.PI * 2; if (w) phase += dt * 15;
    const wide = Math.min(1, (camera.aspect || 1.6) / 1.6);
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, swing = Math.sin(phase + (i ? 0 : Math.PI));
      if (m?.kind === 'up') { const e = seen(m.hand.x - m.dz * s * .24, m.hand.y + .02, m.hand.z + m.dx * s * .24); hold(i, clamp(e.x, -.5, .5), clamp(e.y, -.62, .5), clamp(e.z, -.75, -.28), { open: true, rx: .15, rate: 34 }, dt); continue; }
      if (m?.kind === 'swing' || m?.kind === 'wire') {
        const b = m.kind === 'swing' ? (m.bar.axis === 'x' ? seen(m.x + s * .24 * -Math.sign(m.sign) * -1, m.bar.y, m.bar.z) : seen(m.bar.x, m.bar.y, m.z + s * .24)) : seen(camera.position.x + Math.cos(euler.y) * s * .13, camera.position.y + 1.0, camera.position.z - Math.sin(euler.y) * s * .13);
        hold(i, clamp(b.x, -.5, .5), clamp(b.y, -.3, .43), clamp(b.z, -.66, -.42), { rx: -1.2, rate: 34, hang: true }, dt); continue;
      }
      if ((m?.kind === 'over' || m?.kind === 'onto') && s === m.side) { const e = seen(m.hand.x - m.dz * s * .26, m.hand.y + .03, m.hand.z + m.dx * s * .26); if (e.z < -.2 && m.u < .8) { hold(i, clamp(e.x, -.6, .6), clamp(e.y, -.62, .1), clamp(e.z, -.8, -.25), { open: true, rx: .1, rate: 40 }, dt); continue; } hold(i, s * .42 * wide, -.62, -.3, { open: true, rate: 12 }, dt); continue; }
      if (m) { hold(i, s * .46 * wide, -.16, -.5, { open: true, rx: .5, rz: -s * .5, rate: 14 }, dt); continue; }
      if (w && w.side === s) { hold(i, s * .31 * wide, -.10 + Math.sin(phase) * .03, -.46, { open: true, rx: .5, rz: s * 1.25, rate: 20 }, dt); continue; }
      if (w) { hold(i, s * .44 * wide, -.24 + swing * .05, -.5, { open: true, rx: .35, rz: -s * .4 }, dt); continue; }
      if (M.roll > 0) { hold(i, s * .16, -.24, -.36, { open: true, rx: .7, rate: 24 }, dt); continue; }
      if (sliding) { hold(i, s * (s < 0 ? .5 : .3) * wide, s < 0 ? -.38 : -.2, s < 0 ? -.34 : -.55, { open: s < 0, rx: s < 0 ? -.2 : .5, rz: -s * .3 }, dt); continue; }
      if (M.air) { const up = slamState ? clamp(slamState.vel / 14, -1, 1) : -.6; hold(i, s * (.38 - up * .04) * wide, -.27 - up * .10, -.5, { open: up < -.35, rx: .5, rz: -s * .35, rate: 9 }, dt); continue; }
      hold(i, s * (.30 - quick * .03) * wide, -.36 + quick * .06 + swing * .055 * quick, -.46 - swing * .12 * quick, { rx: .55 + swing * .5 * quick, ry: s * .25, rate: 26 }, dt);
    }
  }

  // ── the view ──
  // Only the picture: put on just before it is drawn and taken off right after, so that aiming, bumping and the net never hear of it.
  const V = { y: 0, pitch: 0, roll: 0, fov: 0, dip: 0, dipV: 0, on: false, was: new THREE.Vector3(), q: new THREE.Quaternion(), f: 75 };
  C.dip = by => { V.dipV -= by; };
  function look(dt) {
    if (match?.type !== 'parkour' || _viewCamera !== camera || isDead) { for (const h of hands || []) h.visible = false; return; }
    const m = M.move, u = m?.u ?? 0, arc = Math.sin(Math.PI * u); let y = 0, pitch = 0, roll = 0;
    if (m?.kind === 'over') { y = -.34 * arc; roll = m.side * .13 * arc; pitch = -.07 * arc; } else if (m?.kind === 'onto') { y = -.16 * arc; roll = m.side * .06 * arc; }
    else if (m?.kind === 'up') { pitch = .20 * (1 - u) - .16 * arc; roll = .035 * Math.sin(u * 9); } else if (m?.kind === 'swing') { pitch = .24 * Math.cos(m.angle) - .10 + m.angle * .12; }
    else if (m?.kind === 'wire') { roll = Math.sin(m.t * 2.3) * .035; pitch = .05; }
    if (M.roll > 0) { const r = 1 - M.roll / .5, a = Math.sin(Math.PI * r); y -= .85 * a; pitch -= .75 * a; roll += .22 * a; }
    if (M.stumble > 0) { const s = M.stumble / .55; y -= .30 * s; pitch -= .20 * s; roll += Math.sin(s * 11) * .06 * s; }
    const speed = Math.hypot(playerVelocity.x, playerVelocity.z), quick = clamp((speed - 5) / 6, 0, 1); if (!M.air && !m && !window._slideUntil) { y += Math.abs(Math.sin(phase)) * .055 * quick - .02 * quick; roll += Math.sin(phase) * .009 * quick; }
    V.dipV += (-V.dip * 190 - V.dipV * 17) * dt; V.dip += V.dipV * dt;                       // (a spring: the knees)
    const k = 1 - Math.exp(-dt * 18); V.y = mix(V.y, y, k); V.pitch = mix(V.pitch, pitch, k); V.roll = mix(V.roll, roll, k); V.fov = mix(V.fov, m?.kind === 'wire' ? 13 : quick * 9, 1 - Math.exp(-dt * 5));
    V.on = true; V.was.copy(camera.position); V.q.copy(camera.quaternion); V.f = camera.fov;
    camera.position.y += V.y + V.dip; camera.quaternion.multiply(turn.setFromEuler(tilt.set(V.pitch, 0, V.roll))); camera.fov += V.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    poseHands(dt);
    V.hidden = camera.children.filter(o => o.visible && !(o instanceof THREE.Light) && !hands.includes(o)); for (const o of V.hidden) o.visible = false;
    moveThings(); others();
  }
  function lookOff() { if (!V.on) return; V.on = false; camera.position.copy(V.was); camera.quaternion.copy(V.q); camera.fov = V.f; camera.updateProjectionMatrix(); for (const o of V.hidden) o.visible = true; }
  eachFrame('parkour-look', look, 'draw'); eachFrame('parkour-look-off', lookOff);

  // ── what moves on the course ──
  let ball = null, paper = null;
  function moveThings() {
    const b = C.movers[0]; if (!b?.at) return;
    if (!ball || ball.parent !== MAP_GROUPS.parkour) {
      ball = new THREE.Group(); const iron = new THREE.MeshLambertMaterial({ color: 0x2c3342 }), red = new THREE.MeshLambertMaterial({ color: 0xf0473a }), wire = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 6), iron); ball._wire = wire;
      ball._ball = new THREE.Group(); for (const [geo, mat] of [[new THREE.SphereGeometry(b.r, 20, 14), iron], [new THREE.CylinderGeometry(b.r * 1.012, b.r * 1.012, b.r * .42, 20, 1, true), red], [new THREE.CylinderGeometry(.16, .2, .34, 8).translate(0, b.r + .08, 0), iron]]) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; ball._ball.add(m); }
      ball.add(ball._ball, wire); MAP_GROUPS.parkour.add(ball);
    }
    const top = new THREE.Vector3(b.x, b.y + b.rope, b.z), at = new THREE.Vector3(b.at.x, b.at.y, b.at.z); ball._ball.position.copy(at); ball._wire.position.copy(top).add(at).multiplyScalar(.5); ball._wire.scale.y = top.distanceTo(at); ball._ball.quaternion.copy(ball._wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.copy(top).sub(at).normalize()));
  }
  // The steam vents: a white column while they blow, a little beforehand.
  let puffs = 0;
  function steamRises(dt) {
    puffs += dt; if (puffs < .035) return; puffs = 0;
    for (const b of C.boards) if (b.steam && Math.abs(b.z - camera.position.z) < 45) { const on = C.blows(b), soon = !on && (M.clock + b.steam.from) % b.steam.period > b.steam.period - .5; if (on || soon && Math.random() < .3) for (let i = 0; i < (on ? 3 : 1); i++) PVP_SPECKS.add('puff', { at: { x: b.x + (Math.random() - .5) * 1.3, y: b.y + .1, z: b.z + (Math.random() - .5) * 1.3 }, v: { x: (Math.random() - .5) * .8, y: on ? 7 + Math.random() * 6 : 1.2, z: (Math.random() - .5) * .8 }, size: on ? .5 : .25, color: 0xffffff, alpha: on ? .5 : .25, life: on ? .6 : .5, grow: 3 }); }
  }
  // The lamps of a checkpoint: green and bright once you are across.
  const lamp = (c, on) => c.lamps?.forEach((m, i) => { m.material.color.setHex(on ? 0x5cff9a : 0x2f9c57); if (!i) m.material.opacity = on ? .85 : .5; });
  C.lampOn = i => { if (C.checkpoints[i]) lamp(C.checkpoints[i], true); };
  C.lampsOff = () => C.checkpoints.forEach(c => lamp(c, false));
  // Across the line: paper flies, from both sides and a little ahead of you (you are still running).
  C.confetti = () => {
    if (paper?.parent) paper.removeFromParent(); const n = 220, geo = new THREE.PlaneGeometry(.16, .11); paper = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n); paper.frustumCulled = false; const colour = new THREE.Color(), f = C.finish;
    paper._bits = Array.from({ length: n }, (_, i) => { const s = i % 2 ? 1 : -1; paper.setColorAt(i, colour.set([0xffc21f, 0xf7f4ee, 0x3f8f8b, 0xf0473a, 0x4fb4ff][i % 5])); return { p: new THREE.Vector3((f.x0 + f.x1) / 2 + s * 6.4, f.y + .8, Math.min(f.z, camera.position.z) - 8), v: new THREE.Vector3(-s * (2 + Math.random() * 7), 6 + Math.random() * 6, -4 + Math.random() * 9), t: Math.random() * 9 }; }); paper._t = 0; MAP_GROUPS.parkour.add(paper);
  };
  const bit = new THREE.Matrix4(), flip = new THREE.Quaternion(), flat = new THREE.Vector3(1, 1, 1);
  function paperFalls(dt) {
    if (!paper?.parent) return; if ((paper._t += dt) > 6) { paper.removeFromParent(); paper.geometry.dispose(); paper = null; return; }
    paper._bits.forEach((b, i) => { b.v.y -= 9 * dt; if (b.v.y < -1.6) b.v.y = -1.6; b.v.x *= 1 - 1.4 * dt; b.v.z *= 1 - 1.4 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < C.finish.y + .03) { b.p.y = C.finish.y + .03; b.v.set(0, 0, 0); } else b.t += dt * 6; paper.setMatrixAt(i, bit.compose(b.p, flip.setFromEuler(tilt.set(b.t, b.t * .7, b.t * .4)), flat)); }); paper.instanceMatrix.needsUpdate = true;
  }

  // ── the others ──
  // Alone: somebody who runs a run that was really done on this course (tools/parkour-rivals.js writes them; the last one is your own): 15 places a second, in centimetres, and what the body is doing there.
  let other = null, line = null; const DOES = C.DOES;
  const onAWall = does => /^wall/.test(does) ? WALL_SIDES[+does[4]] : null;
  function rivalAt(run, t) { const f = clamp(t * 15, 0, run.track.length - 1.001), i = Math.floor(f), k = f - i, a = run.track[i], b = run.track[i + 1]; let turned = b[3] - a[3]; if (turned > 314) turned -= 628; if (turned < -314) turned += 628; if (Math.hypot(b[0] - a[0], b[2] - a[2]) > 300) { a[3] = b[3]; return { x: b[0] / 100, y: b[1] / 100, z: b[2] / 100, yaw: b[3] / 100, does: DOES[b[4]] }; } return { x: mix(a[0], b[0], k) / 100, y: mix(a[1], b[1], k) / 100, z: mix(a[2], b[2], k) / 100, yaw: (a[3] + turned * k) / 100, does: DOES[a[4]] }; }
  // both hands up (on a bar, on the wire), or on an edge
  const handsUp = (mesh, does) => { if (mesh?._rig) for (const [arm, side] of [[mesh._rig.armL, 1], [mesh._rig.armR, -1]]) arm?.rotation.set(does === 'up' ? -2.5 : -3.02, 0, side * .12); };
  function tag(name, colour) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), font = '700 44px Arial, sans-serif'; c.font = font; const w = Math.min(460, c.measureText(name).width + 40); cv.width = w; cv.height = 64; c.fillStyle = 'rgba(12,18,34,.72)'; c.fillRect(0, 0, w, 64); c.fillStyle = colour; c.fillRect(0, 58, w, 6); c.font = font; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(name, w / 2, 46, w - 20);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, fog: false })); s.position.y = 2.25; s.renderOrder = 20; s._wide = w / 64; return s;
  }
  C.follow = function (dt) {
    paperFalls(dt); if (M.phase === 'run') steamRises(dt); const net = C.net?.on, run = net ? null : C.against(); line = (C.rivals || [])[1]?.track || null;
    if (net) { if (other) other.visible = false; for (const o of pvpMatch?.opponents || []) { const mesh = remoteMeshes[o.socketId]; if (mesh && !mesh._pkTag) mesh.add(mesh._pkTag = tag(C.net.name(o.socketId), colourOf(o.socketId))); } return; }
    if (!run) { if (other) other.visible = false; return; }
    if (other?._run !== run) { if (other) { scene.remove(other); disposeBody(other); } other = makePlayerMesh(run.name, false, 'enemy', run.skin || mySkin || 'default'); other._run = run; other.add(other._pkTag = tag(I18N.t(run.name), '#ff4a55')); scene.add(other); }
    const s = rivalAt(run, M.phase === 'run' || M.phase === 'over' ? M.clock + (M.after || 0) : 0); other.position.set(s.x, s.y, s.z); other.visible = true; other.rotation.y = s.yaw + Math.PI; other._onWall = onAWall(s.does);
    animateCharacterMesh(other, dt, s.does === 'over' ? .5 : 0, s.does === 'slide' ? 1 : 0, ['air', 'swing', 'wire', 'over'].includes(s.does) ? 1 : 0, 0); if (['swing', 'wire', 'up'].includes(s.does)) handsUp(other, s.does);
  };
  // Just before the picture: names as large as they can be read, the arms of the real ones, and nobody is seen from inside their head.
  const sized = (t, body) => { if (!t) return; const h = clamp(camera.position.distanceTo(body.position) * .045, .17, 1.9); t.scale.set(h * t._wide, h, 1); t.position.y = 2.05 + h * .75; };
  function others() {
    if (other) sized(other._pkTag, other);
    const near = m => m.visible && camera.position.distanceTo(v.set(m.position.x, m.position.y + 1.2, m.position.z)) < 1.55; if (other && near(other)) { other.visible = false; V.hidden.push(other); }
    if (C.net?.on) for (const o of pvpMatch?.opponents || []) { const mesh = remoteMeshes[o.socketId], does = players[o.socketId]?.does; if (!mesh) continue; sized(mesh._pkTag, mesh); if (does === 1 || does === 2) handsUp(mesh, does === 2 ? 'up' : 'wire'); if (near(mesh)) { mesh.visible = false; V.hidden.push(mesh); } }
  }

  // ── who is where ── how far along the course somebody is (a place on the line of a recorded run), and when they were at each place
  const along = new Map(), fresh = () => ({ at: 0, when: [0] });
  function follows(id, x, feet, z) {
    const w = along.get(id) || along.set(id, fresh()).get(id); if (!line) return w; let best = w.at, d = Infinity;
    const look = (from, to, high) => { for (let i = Math.max(0, from); i < Math.min(line.length, to); i++) { const q = line[i], e = Math.hypot(q[0] / 100 - x, q[2] / 100 - z, high ? (q[1] / 100 - feet) * .5 : 0); if (e < d) { d = e; best = i; } } };
    look(w.at - 14, w.at + 44); if (d > 11) { d = Infinity; look(0, line.length, true); }
    w.at = best; for (let i = w.when.length; i <= best; i++) w.when[i] = M.clock; return w;
  }
  C.backOnLine = () => { if (M.phase === 'wait') along.clear(); };
  const COLOURS = ['#ff4a55', '#4fb4ff', '#8be36f', '#c58bff', '#ff9d4a'], colourOf = id => id === myId ? '#ffc21f' : COLOURS[(C.net.ids.filter(i => i !== myId).indexOf(id) + COLOURS.length) % COLOURS.length];
  // Everybody who runs with you: { id, name, colour, w }
  function runners() {
    if (C.net?.on) return (pvpMatch?.opponents || []).map(o => { const p = players[o.socketId]; return { id: o.socketId, colour: colourOf(o.socketId), w: p ? follows(o.socketId, p.x, p.y - 1.65, p.z) : fresh() }; });
    const run = C.against(); if (!run) return []; const s = rivalAt(run, M.phase === 'wait' ? 0 : M.clock); return [{ id: 'rival', colour: '#ff4a55', w: follows('rival', s.x, s.y, s.z) }];
  }

  // ── a word of help ── until you have come through once: what this place wants from you. [x from, to, z from, to, with keys, with a thumb]
  const PLACES = [[-9, 9, 85, 91.5, 'SPACE · jump', 'JUMP · over the gap'], [-9, 9, 61, 70, 'SHIFT · slide under it', 'SLIDE · under it'], [-9, 9, 27, 32.5, 'SPACE · jump along the blue wall', 'JUMP · along the blue wall'], [-9, 9, -5, 2, 'SPACE · jump at the wall, you climb by yourself', 'JUMP · at the wall, you climb by yourself'],
    [-9, 9, -27, -20.5, 'SPACE · jump to the red bar', 'JUMP · to the red bar'], [-9, 10, -60, -50.5, 'Turn right, over the yellow beam. Mind the ball!', 'Turn right, over the yellow beam. Mind the ball!'], [30, 36.6, -62, -46, 'SHIFT · slide under it', 'SLIDE · under it'], [38.4, 48, -62, -48, 'SPACE · jump to the red wire', 'JUMP · to the red wire'],
    [34, 52, -122, -119.8, 'SPACE · jump', 'JUMP · over the gap'], [36, 50, -137, -131.5, 'Before you land: hold SHIFT, and you roll', 'Before you land: SLIDE, and you roll']];
  C.hint = () => {
    if (C.net?.on) return ''; if (M.phase === 'wait') return M.best ? '' : I18N.t(isTouchUI() ? 'Push the stick forward to run' : 'W · run     SPACE · jump     SHIFT · slide'); if (M.phase !== 'run') return ''; if (M.falls && M.clock - M.fellAt < 2.6) return isTouchUI() ? '' : I18N.t('R · from the start again'); if (M.best) return '';
    const p = camera.position, h = PLACES.find(([x0, x1, z0, z1]) => p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1); return h ? I18N.t(h[isTouchUI() ? 5 : 4]) : '';
  };

  // ── the clock, the line, the end ──
  let hud = null, said = {}; const ORDER = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH'];
  function makeHud() {
    hud = document.createElement('div'); hud.id = 'pk';
    hud.innerHTML = '<div id="pk-top"><b id="pk-time">0.00</b><span id="pk-gap"></span><div id="pk-line"></div></div><div id="pk-score"></div><div id="pk-note"></div><div id="pk-speed"><i></i><span></span></div><div id="pk-count"></div><div id="pk-end" hidden><small></small><b></b><p></p><div><button type="button" class="btn main"></button><button type="button" class="btn"></button></div></div>';
    document.body.append(hud); const [again, friend] = hud.querySelectorAll('button'); bindTap(again, () => C.again()); bindTap(friend, () => { releasePointer(); C.net.invite(); });
  }
  const say = (id, text, prop = 'textContent') => { if (said[id + prop] === text) return; said[id + prop] = text; const el = hud.querySelector(id); if (el) el[prop] = text; };
  const dots = new Map();
  function dot(id, colour, k) { let d = dots.get(id); if (!d) { d = document.createElement('i'); d.style.background = colour; if (id === myId) d.className = 'you'; hud.querySelector('#pk-line').append(d); dots.set(id, d); } const at = (k * 100).toFixed(1) + '%'; if (d._at !== at) d.style.left = d._at = at; }
  // The score of a race with real people: who, and a mark for every round they have.
  function score() {
    const N = C.net, el = hud.querySelector('#pk-score'); if (!N?.on) { if (said.score !== '') { said.score = ''; el.replaceChildren(); } return; }
    const rows = N.ids.map(id => [id, N.wins[id] || 0]).sort((a, b) => (b[0] === myId) - (a[0] === myId)), now = N.need + JSON.stringify(rows) + N.round; if (said.score === now) return; said.score = now;
    const head = document.createElement('small'); head.textContent = N.round ? I18N.t('ROUND {n}', { n: N.round }) : ''; el.replaceChildren(head, ...rows.map(([id, n]) => { const row = document.createElement('div'), name = document.createElement('span'), marks = document.createElement('u'); row.style.setProperty('--c', colourOf(id)); name.textContent = N.name(id); if (id !== myId) name.setAttribute('data-no-i18n', ''); for (let i = 0; i < N.need; i++) { const m = document.createElement('i'); if (i < n) m.className = 'on'; marks.append(m); } row.append(name, marks); return row; }));
  }
  function card(el) {      // the end of a round against real people
    const { best, times, round } = C.net.card, [small, big, about] = el.children; el.children[3].hidden = true; small.textContent = I18N.t('ROUND {n}', { n: round }); big.textContent = best === myId ? I18N.t('YOU WIN') : best ? I18N.t('{name} WINS', { name: C.net.name(best) }) : I18N.t('NOBODY'); big.className = 'name';
    about.textContent = Object.entries(times).sort((a, b) => a[1] - b[1]).map(([id, t]) => C.net.name(id) + ' ' + t.toFixed(2)).join(' · ') || I18N.t('nobody got there'); if (best !== myId) C.sound?.('lost');
  }
  C.hud = function () {
    if (!hud) makeHud(); if (!said.on) { said = { on: true }; for (const d of dots.values()) d.remove(); dots.clear(); hud.style.display = ''; document.body.classList.add('parkour'); }
    const total = line?.length || 1, me = follows(myId, camera.position.x, playerFeetY(), camera.position.z), them = runners(); let place = 0, gap = null;
    for (const o of them) { const g = o.w.at >= me.at ? M.clock - (o.w.when[me.at] ?? M.clock) : (me.when[o.w.at] ?? M.clock) - M.clock; if (o.w.at > me.at || o.w.at === me.at && g > .02) place++; if (gap === null || Math.abs(g) < Math.abs(gap)) gap = g; dot(o.id, o.colour, o.w.at / total); }
    dot(myId, '#ffc21f', me.at / total); say('#pk-time', (M.done ?? M.clock).toFixed(2));
    say('#pk-gap', M.phase === 'run' && me.at > 8 && gap !== null ? ORDER[place] + '  ' + (gap <= 0 ? '−' : '+') + Math.abs(gap).toFixed(1) + ' s' : ''); say('#pk-gap', M.phase === 'run' && place ? 'behind' : '', 'className');
    const k = clamp((M.speed - C.RUN.from) / (C.RUN.best - C.RUN.from), 0, 1); hud.querySelector('#pk-speed i').style.width = (12 + k * 88).toFixed(0) + '%'; say('#pk-speed span', Math.round(Math.max(M.speed, M.move?.v || 0) * 3.6) + ' km/h'); say('#pk-speed', k > .93 ? 'full' : '', 'className');
    const left = Math.ceil(M.wait || 0), N = C.net; say('#pk-count', M.phase === 'wait' ? left <= 3 ? String(left) : '' : M.phase === 'run' && M.clock < .7 ? 'GO!' : ''); score();
    say('#pk-note', M.phase === 'wait' && N?.on ? N.round ? N.round === 1 ? I18N.t('The first to {n} rounds wins', { n: N.need }) : '' : I18N.t('Waiting for the others…') : C.hint());
    const end = hud.querySelector('#pk-end'), net = N?.on, over = net ? !!N.card : M.phase === 'over'; if (end.hidden === over) { end.hidden = !over; if (over) { end.children[1].className = ''; end.children[3].hidden = false; if (net) card(end); else { const [again, friend] = end.querySelectorAll('button'); C.result(end); friend.textContent = 'RACE A FRIEND'; again.textContent = isTouchUI() ? 'AGAIN' : 'AGAIN (SPACE)'; } } }
  };
  C.hudOff = () => { said = {}; document.body.classList.remove('parkour'); if (hud) { hud.style.display = 'none'; hud.querySelector('#pk-end').hidden = true; } if (other) { scene.remove(other); disposeBody(other); other = null; } for (const m of Object.values(remoteMeshes)) if (m?._pkTag) { m._pkTag.removeFromParent(); m._pkTag = null; } for (const h of hands || []) h.visible = false; if (paper?.parent) { paper.removeFromParent(); paper = null; } };
})();
