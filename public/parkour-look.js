// 🏃 PARKOUR: what you see. Your two hands (on the wall, on the edge, round the bar), the way the view moves with the body, the clock and the line
// that says who is in front, and the one you run against. Nothing in here moves you: that is parkour.js.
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
    moveThings();
  }
  function lookOff() { if (!V.on) return; V.on = false; camera.position.copy(V.was); camera.quaternion.copy(V.q); camera.fov = V.f; camera.updateProjectionMatrix(); for (const o of V.hidden) o.visible = true; }
  eachFrame('parkour-look', look, 'draw'); eachFrame('parkour-look-off', lookOff);

  // ── what moves on the course ──
  let ball = null;
  function moveThings() {
    const b = C.movers[0]; if (!b?.at) return;
    if (!ball) {
      ball = new THREE.Group(); const iron = new THREE.MeshLambertMaterial({ color: 0x2c3342 }), wire = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 6), iron); ball._wire = wire;
      ball._ball = new THREE.Mesh(new THREE.SphereGeometry(b.r, 18, 14), iron); ball._ball.castShadow = true; ball.add(ball._ball, wire); MAP_GROUPS.parkour.add(ball);
    }
    const top = new THREE.Vector3(b.x, b.y + b.rope, b.z), at = new THREE.Vector3(b.at.x, b.at.y, b.at.z); ball._ball.position.copy(at); ball._wire.position.copy(top).add(at).multiplyScalar(.5); ball._wire.scale.y = top.distanceTo(at); ball._wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.copy(top).sub(at).normalize());
  }

  // ── the one you run against ──
  // A run somebody has really done on this course (tools/parkour-rivals.js writes them): 15 places a second, in centimetres, and what the body is doing there.
  const DOES = ['ground', 'air', 'slide', 'over', 'up', 'swing', 'wire', 'wall1', 'wall2', 'wall3', 'wall4']; let other = null, line = null;
  const R = C.rival = { at: 0, name: '' };
  function rivalAt(run, t) { const f = clamp(t * 15, 0, run.track.length - 1.001), i = Math.floor(f), k = f - i, a = run.track[i], b = run.track[i + 1]; let turned = b[3] - a[3]; if (turned > 314) turned -= 628; if (turned < -314) turned += 628; return { x: mix(a[0], b[0], k) / 100, y: mix(a[1], b[1], k) / 100, z: mix(a[2], b[2], k) / 100, yaw: (a[3] + turned * k) / 100, does: DOES[a[4]], end: f >= run.track.length - 1.01 }; }
  C.follow = function (dt) {
    const run = C.rivals?.[C.pick || 0]; if (!run) return;
    if (line !== run.track) { line = run.track; if (other) { scene.remove(other); disposeBody(other); } other = makePlayerMesh(run.name, false, 'enemy', run.skin || 'default'); scene.add(other); C.backOnLine(); }
    const s = rivalAt(run, M.phase === 'run' || M.phase === 'over' ? M.clock + (M.after || 0) : 0); other.position.set(s.x, s.y, s.z); other.visible = camera.position.distanceTo(other.position) > 1.9;      /* (nobody wants to look at the inside of a head) */ other.rotation.y = s.yaw + Math.PI; other._onWall = /^wall/.test(s.does) ? WALL_SIDES[+s.does[4]] : null;
    animateCharacterMesh(other, dt, s.does === 'over' ? .5 : 0, s.does === 'slide' ? 1 : 0, ['air', 'swing', 'wire', 'over'].includes(s.does) ? 1 : 0, 0);
    if (['swing', 'wire', 'up'].includes(s.does)) for (const [arm, side] of [[other._rig.armL, 1], [other._rig.armR, -1]]) arm.rotation.set(s.does === 'up' ? -2.5 : -3.02, 0, side * .12);
    R.at = run.track.length; R.done = s.end; R.name = run.name;
  };
  // How far along the course a place is (0 to 1), measured on the rival's own line, and when the rival was there.
  let near = 0;
  function along() {
    if (!line) return null; const p = camera.position; let best = near, d = Infinity;
    for (let i = Math.max(0, near - 12); i < Math.min(line.length, near + 40); i++) { const q = line[i], e = Math.hypot(q[0] / 100 - p.x, q[2] / 100 - p.z); if (e < d) { d = e; best = i; } }
    return near = best;
  }
  C.backOnLine = () => { near = 0; if (!line) return; const p = camera.position; let d = Infinity; line.forEach((q, i) => { const e = Math.hypot(q[0] / 100 - p.x, q[2] / 100 - p.z, q[1] / 100 - playerFeetY()); if (e < d) { d = e; near = i; } }); };

  // ── the clock, the line, the end ──
  let hud = null, said = {};
  function makeHud() {
    hud = document.createElement('div'); hud.id = 'pk';
    hud.innerHTML = '<div id="pk-top"><b id="pk-time">0.00</b><span id="pk-gap"></span><div id="pk-line"><i id="pk-them"></i><i id="pk-you"></i></div></div><div id="pk-speed"><i></i><span></span></div><div id="pk-count"></div><div id="pk-end" hidden><small></small><b></b><p></p><button type="button" class="btn"></button></div>';
    document.body.append(hud); hud.querySelector('button').onclick = () => C.again();
  }
  const say = (id, text, prop = 'textContent') => { if (said[id + prop] === text) return; said[id + prop] = text; const el = hud.querySelector(id); if (el) el[prop] = text; };
  const place = (id, k) => { const el = hud.querySelector(id), at = (k * 100).toFixed(1) + '%'; if (said[id] !== at) { said[id] = at; el.style.left = at; } };
  C.hud = function () {
    if (!hud) makeHud(); if (!said.on) { said.on = true; hud.style.display = ''; document.body.classList.add('parkour'); }
    const mine = along(), total = line?.length || 1, theirs = Math.min(total - 1, (M.phase === 'wait' ? 0 : M.clock) * 15), gap = mine == null ? 0 : M.clock - mine / 15;
    say('#pk-time', (M.done ?? M.clock).toFixed(2)); place('#pk-you', (mine || 0) / total); place('#pk-them', theirs / total);
    say('#pk-gap', M.phase === 'run' && mine > 8 ? (gap <= 0 ? '1ST  ' : '2ND  ') + (gap <= 0 ? '−' : '+') + Math.abs(gap).toFixed(1) + ' s' : ''); say('#pk-gap', M.phase === 'run' && gap > 0 ? 'behind' : '', 'className');
    const k = clamp((M.speed - C.RUN.from) / (C.RUN.best - C.RUN.from), 0, 1); hud.querySelector('#pk-speed i').style.width = (12 + k * 88).toFixed(0) + '%'; say('#pk-speed span', Math.round(Math.max(M.speed, M.move?.v || 0) * 3.6) + ' km/h'); say('#pk-speed', k > .93 ? 'full' : '', 'className');
    const left = Math.ceil(M.wait || 0); say('#pk-count', M.phase === 'wait' ? String(left) : M.phase === 'run' && M.clock < .7 ? 'GO!' : '');
    const end = hud.querySelector('#pk-end'), over = M.phase === 'over'; if (end.hidden === over) { end.hidden = !over; if (over) C.result(end); }
  };
  C.hudOff = () => { said.on = false; document.body.classList.remove('parkour'); if (hud) hud.style.display = 'none'; if (other) other.visible = false; for (const h of hands || []) h.visible = false; };
})();
