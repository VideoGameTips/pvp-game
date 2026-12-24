(() => {
  'use strict';
  // Swap Gun portals: a shot that lands on a wall, a floor, a roof or a ceiling opens a portal there. Two portals from the same
  // shooter are linked, so going into one comes out of the other. A third shot replaces the oldest. Every client draws them (the
  // shooter relays each one as 'swapPortal') and moves only its own player and, on the host, the bots.
  //   wall    an upright oval you walk into; you come out of the other one facing away from its wall
  //   floor   a round hole you walk or fall onto; you come out of it flung upwards
  //   ceiling a round hole you jump into; you come out of it dropping
  const LIFE = 25000, HALF_W = 0.58, HALF_H = 1.05, FLAT_R = 0.85, EXIT_GAP = 0.85;
  // Two bugs kept on purpose: every trip through a portal makes you a little faster (stacking, for BOOST_HOLD ms after the last one), and
  // going through one while sliding starts the slide's clock again, so a slide can be kept going for as long as there are portals to run through.
  const BOOST_STEP = 1.1, BOOST_MAX = 8, BOOST_HOLD = 8000, BOOST_FADE = 2000;
  // ...but the speed ends on its own: 0.9 s after the last portal, if you are standing on the ground, it is over.
  const GROUND_END = 900;
  let boost = 1, boostUntil = 0, lastHop = 0;
  const EYE = 1.65;                                            // the eye is this far above the feet
  const COLORS = [0xff8f1c, 0x179bff];
  const owners = new Map();                                    // ownerId -> [portal, portal], oldest first
  let exitLock = null, lockUntil = 0;                          // the portal I just came out of: it cannot send me straight back
  const live = () => gameStarted && !isDead && !countdownActive && !match?.over;
  const ang = v => Math.atan2(v.x, v.z);                       // the yaw convention: facing a direction has yaw = ang(dir) - PI
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Drawn over whatever it lies on: pulled forward in depth, so the painted floors, rugs and road strips some maps lay a few
  // centimetres above the ground cannot swallow a portal; and drawn late, after the other see-through things.
  const glow = (color, opacity, extra) => new THREE.MeshBasicMaterial(Object.assign({
    color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }, extra));
  // The throat: dark streaks winding inward, and in the middle the view out of the other portal.
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const throat = () => new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    uniforms: { tint: { value: new THREE.Color() }, time: { value: 0 }, fade: { value: 1 }, paired: { value: 0 }, through: { value: 0 }, view: { value: blank }, screen: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 tint; uniform float time, fade, paired, through; uniform sampler2D view; uniform vec2 screen; varying vec2 vAt;
      void main() {
        float r = length(vAt), a = atan(vAt.y, vAt.x);
        float swirl = 0.5 + 0.5 * sin(a * 3.0 + r * 7.0 - time * 2.2) * sin(a * 5.0 - r * 11.0 + time * 1.3);
        float streak = pow(0.5 + 0.5 * sin(a * 6.0 + r * 13.0 - time * 3.1), 5.0);
        float rim = smoothstep(0.34, 0.90, r);
        vec3 wall = tint * (0.025 + 0.34 * swirl * rim + 0.85 * streak * rim * rim);
        vec3 beyond = through > 0.5 ? texture2D(view, gl_FragCoord.xy / screen).rgb : tint * (0.03 + 0.12 * swirl);
        float hole = 1.0 - smoothstep(0.40, 0.74, r + 0.08 * sin(a * 4.0 - time * 1.7 + r * 9.0));
        vec3 col = mix(wall, beyond + tint * 0.55 * streak * smoothstep(0.24, 0.62, r), hole);
        gl_FragColor = vec4(col, fade * mix(0.72, 1.0, paired));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  // A ragged ring of facets, each its own brightness.
  function facets(n, inner, outer, jitter, low, high, seed) {
    let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const A = [], B = [], pos = [], col = [];
    for (let i = 0; i < n; i++) {
      const a = (i + rnd() * 0.5) / n * Math.PI * 2, b = a + (rnd() - 0.5) * 0.22, ri = inner + (rnd() - 0.5) * jitter, ro = outer + (rnd() - 0.5) * jitter;
      A.push([Math.cos(a) * ri, Math.sin(a) * ri]); B.push([Math.cos(b) * ro, Math.sin(b) * ro]);
    }
    const tri = (...points) => { const k = low + rnd() * (high - low); for (const p of points) { pos.push(p[0], p[1], 0); col.push(k, k, k); } };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], B[i], B[j]); tri(A[i], B[j], A[j]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geo;
  }
  // light that fades from the middle band to nothing
  function haze(r0, r1, strength, inside) {
    const geo = new THREE.RingGeometry(r0, r1, 36, 1), at = geo.attributes.position, col = [];
    for (let i = 0; i < at.count; i++) { const r = Math.hypot(at.getX(i), at.getY(i)), k = (Math.abs(r - (inside ? r1 : r0)) < 0.01 ? strength : 0); col.push(k, k, k); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geo;
  }
  function build(color, flat) {
    const g = new THREE.Group();
    const seed = 1 + Math.floor(Math.random() * 100000);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.93, 40), throat()); disc.renderOrder = 996; g.add(disc);
    const parts = [];
    const layer = (geo, z, opacity, white = 0) => { const m = new THREE.Mesh(geo, glow(color, opacity, { vertexColors: true })); m.position.z = z; m.renderOrder = 998; m.userData.white = white; m.userData.base = opacity; g.add(m); parts.push(m); return m; };
    g._outer = layer(facets(18, 0.86, 1.01, 0.10, 0.55, 1.15, seed), 0.012, 0.95);
    g._under = layer(facets(15, 0.74, 0.95, 0.19, 0.08, 0.42, seed + 7), 0.008, 0.75);
    g._hot = layer(facets(20, 0.905, 0.955, 0.075, 0.40, 0.95, seed + 19), 0.016, 0.75, 0.34);
    layer(haze(0.97, 1.24, 0.30), 0.004, 0.70); layer(haze(0.62, 0.92, 0.28, true), 0.006, 0.75);
    // diamonds thrown off the edge
    const diamond = new THREE.BufferGeometry(); diamond.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 0, -0.7, 0, 0, 0, -1, 0, 0, 1, 0, 0, -1, 0, 0.7, 0, 0], 3));
    const bits = new THREE.Group(); g.add(bits);
    g._bits = [...Array(14)].map((_, i) => {
      const m = new THREE.Mesh(diamond, glow(color, 1)); m.renderOrder = 998; m.userData.white = 0.06; m.userData.base = 1;
      m.userData.at = [i / 14 * Math.PI * 2 + Math.random() * 0.35, 1.14 + Math.random() * 0.24, 0.040 + Math.random() * 0.060, Math.random() * 6.3];
      bits.add(m); parts.push(m); return m;
    });
    if (flat) {                                               // a hole in the floor is hard to see edge-on and from far away: it gets a beam of light
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.8, 28, 1, true), glow(color, 0.12));
      beam.rotation.x = Math.PI / 2; beam.position.z = 0.9; beam.renderOrder = 997;
      g.add(beam); g._beam = beam;
      g.scale.set(FLAT_R, FLAT_R, 1);
    } else g.scale.set(HALF_W, HALF_H, 1);
    g._disc = disc; g._parts = parts;
    return g;
  }
  // The light a wall portal spills onto the floor in front of it.
  function spill(p) {
    let ground = NaN;
    try { ground = getGroundEyeY(p.pos.x + p.n.x * 0.6, p.pos.z + p.n.z * 0.6, p.pos.y + 0.4) - PLAYER_EYE_HEIGHT; } catch (e) {}
    if (!(ground > -1000) || p.pos.y - HALF_H - ground > 0.9) return null;
    const geo = new THREE.CircleGeometry(1, 28), col = [];
    for (let i = 0; i < geo.attributes.position.count; i++) { const k = i ? 0 : 1; col.push(k, k, k); }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(geo, glow(0xffffff, 0.5, { vertexColors: true }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(p.n.x, p.n.z); m.scale.set(HALF_W * 1.7, 1.15, 1);
    m.position.set(p.pos.x + p.n.x * 0.55, ground + 0.025, p.pos.z + p.n.z * 0.55); m.renderOrder = 997; scene.add(m); return m;
  }
  const WHITE = new THREE.Color(0xffffff);
  function paint(p, i) {
    const tint = new THREE.Color(COLORS[i]);
    p.group._disc.material.uniforms.tint.value.copy(tint);
    for (const m of p.group._parts) m.material.color.copy(tint).lerp(WHITE, m.userData.white || 0);
    if (p.group._beam) p.group._beam.material.color.copy(tint);
    if (p.spill) p.spill.material.color.copy(tint);
  }
  function animate(p, now, fade, paired) {
    const g = p.group, t = now / 1000 + (p.born % 1000) / 160, live = paired ? 1 : 0.55, u = g._disc.material.uniforms;
    u.time.value = t; u.fade.value = fade; u.paired.value = paired ? 1 : 0;
    g._outer.rotation.z = t * 0.35; g._under.rotation.z = -t * 0.62; g._hot.rotation.z = t * 0.55;
    const pulse = 0.88 + 0.12 * Math.sin(t * 5.5);
    for (const m of g._parts) m.material.opacity = m.userData.base * fade * live * pulse;
    for (const m of g._bits) {
      const [a, r, size, phase] = m.userData.at, turn = a + t * 0.22, out = r + 0.07 * Math.sin(t * 1.7 + phase);
      m.position.set(Math.cos(turn) * out, Math.sin(turn) * out, 0.02 + 0.03 * Math.sin(t * 2 + phase));
      m.rotation.z = turn - Math.PI / 2 + 0.5; m.scale.setScalar(size * (0.65 + 0.35 * Math.sin(t * 3.2 + phase)));
    }
    if (g._beam) g._beam.material.opacity = (paired ? 0.13 : 0.06) * fade;
    if (p.spill) p.spill.material.opacity = 0.30 * fade * live * pulse;
  }
  function dispose(p) {
    if (exitLock === p) exitLock = null;
    p.group.removeFromParent();
    p.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    if (p.spill) { p.spill.removeFromParent(); p.spill.geometry.dispose(); p.spill.material.dispose(); p.spill = null; }
  }
  function drop(ownerId) {
    for (const p of owners.get(ownerId) || []) dispose(p);
    owners.delete(ownerId);
  }
  function clear() { for (const id of [...owners.keys()]) drop(id); }

  // The portal sits on its surface, its middle at (x, y, z), facing along n (out of the surface).
  function open(ownerId, x, y, z, nx, ny, nz) {
    const n = new THREE.Vector3(nx, ny || 0, nz);
    if (n.lengthSq() < 0.01) return null;
    n.normalize();
    const kind = n.y > 0.5 ? 'floor' : n.y < -0.5 ? 'ceiling' : 'wall';
    if (kind === 'wall') { n.y = 0; n.normalize(); } else n.set(0, n.y > 0 ? 1 : -1, 0);
    const flat = kind !== 'wall';
    const list = owners.get(ownerId) || [];
    if (list.length >= 2) dispose(list.shift());
    const group = build(COLORS[0], flat);
    const lift = flat ? 0.06 : 0.03;
    group.position.set(x + n.x * lift, y + n.y * lift, z + n.z * lift);
    group.up.set(flat ? 0 : 0, flat ? 0 : 1, flat ? 1 : 0);
    group.lookAt(x + n.x, y + n.y, z + n.z);
    scene.add(group);
    const p = { owner: ownerId, kind, pos: new THREE.Vector3(x, y, z), n, t: flat ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-n.z, 0, n.x),
      born: performance.now(), epoch: matchEpoch, group };
    if (!flat) p.spill = spill(p);
    list.push(p);
    list.forEach(paint);
    owners.set(ownerId, list);
    try { playSoundEvent('air_launch', { volume: 0.5, minGap: 120, position: p.pos }); } catch (e) {}
    return p;
  }

  // Called by the bullet code when MY swap shot lands on something solid.
  function place(pt, normal, dir) {
    if (!pt || !normal) return;
    let nx = normal.x, ny = normal.y, nz = normal.z;
    if (dir && nx * dir.x + ny * dir.y + nz * dir.z > 0) { nx = -nx; ny = -ny; nz = -nz; }   // the face has to look back at the shooter
    let p;
    if (Math.abs(ny) > 0.5) {
      // A floor portal sits on the surface a person would stand on there (a ramp or a raised patch is a little above where the
      // shot happened to land), never under it.
      let y = pt.y;
      if (ny > 0) {
        let g = NaN;
        try { g = getGroundEyeY(pt.x, pt.z, pt.y + PLAYER_EYE_HEIGHT + 0.3) - PLAYER_EYE_HEIGHT; } catch (e) {}
        if (g > -1000 && g > y && g - y < 0.7) y = g;
      }
      p = open(myId, pt.x, y, pt.z, 0, ny > 0 ? 1 : -1, 0);
    } else {
      const len = Math.hypot(nx, nz) || 1;
      // The floor is read in FRONT of the wall: on the wall itself it can be the top of that wall, which put portals out of reach.
      // And the portal always sits where a person can walk into it, however high up the wall the shot landed.
      const fx = pt.x + (nx / len) * 0.7, fz = pt.z + (nz / len) * 0.7;
      let ground = getGroundEyeY(fx, fz, pt.y + PLAYER_EYE_HEIGHT) - PLAYER_EYE_HEIGHT;
      if (!(ground > -1000)) ground = 0;
      const y = Math.min(Math.max(pt.y, ground + HALF_H), ground + HALF_H + 0.6);
      p = open(myId, pt.x, y, pt.z, nx, 0, nz);
    }
    if (p && socket.connected) socket.emit('swapPortal', { x: p.pos.x, y: p.pos.y, z: p.pos.z, nx: p.n.x, ny: p.n.y, nz: p.n.z });
    return p;
  }

  function partner(p) {
    const list = owners.get(p.owner);
    return list && list.length === 2 ? (list[0] === p ? list[1] : list[0]) : null;
  }

  // Is a body whose head is at (x, y, z) touching this portal? The body is a post 0.38 m wide, feet 1.65 m below the head.
  function inside(p, x, y, z) {
    const rx = x - p.pos.x, rz = z - p.pos.z;
    if (p.kind === 'wall') {
      const d = rx * p.n.x + rz * p.n.z, lat = rx * p.t.x + rz * p.t.z;
      if (d < -0.3 || d > 0.8) return false;
      const off = Math.max(0, Math.abs(lat) - HALF_W);
      if (Math.hypot(d, off) > 0.8) return false;
      return y - EYE - 0.05 < p.pos.y + HALF_H && y + 0.15 > p.pos.y - HALF_H;
    }
    if (Math.hypot(rx, rz) > FLAT_R - 0.05) return false;
    if (p.kind === 'floor') { const feet = y - EYE; return feet < p.pos.y + 0.3 && feet > p.pos.y - 2.2; }
    return y + 0.15 > p.pos.y - 0.3 && y < p.pos.y + 1.4;           // ceiling: the head reaches it
  }

  // Take a body (head at x, y, z; moving at `speed`, with vertical speed vy) from portal `from` out of `to`.
  function carry(from, to, x, y, z, speed, vy) {
    const out = { x: to.pos.x, y: to.pos.y, z: to.pos.z, turn: 0, yaw: null, vy: null, ext: null };
    if (to.kind === 'wall') {
      out.x += to.n.x * EXIT_GAP; out.z += to.n.z * EXIT_GAP;
      if (from.kind === 'wall') {
        const lat = (x - from.pos.x) * from.t.x + (z - from.pos.z) * from.t.z;
        out.x -= to.t.x * lat; out.z -= to.t.z * lat;
        out.y = to.pos.y + (y - from.pos.y);
        out.turn = ang(to.n) - ang(from.n.clone().negate());
      } else {                                                       // fell or jumped in: leaves the wall at that speed, facing out
        let ge = NaN;
        try { ge = getGroundEyeY(out.x, out.z, to.pos.y + 0.6); } catch (e) {}
        out.y = ge > -1000 ? ge + 0.05 : to.pos.y + 0.6;              // on the floor in front of it, not hanging off the portal's height
        out.yaw = Math.atan2(-to.n.x, -to.n.z);
        const s = clamp(speed, 6, 22);
        out.ext = { x: to.n.x * s, z: to.n.z * s };
        out.vy = 0;
      }
    } else if (to.kind === 'floor') {                                // out of the floor, thrown up
      out.y = to.pos.y + EYE + 0.05;
      out.vy = clamp(Math.max(speed, -vy), 7, 24);
      out.ext = { x: 0, z: 0 };
    } else {                                                         // out of the ceiling, dropping
      out.y = to.pos.y - 0.25;
      out.vy = -clamp(Math.max(speed, vy), 3, 20);
      out.ext = { x: 0, z: 0 };
    }
    return out;
  }

  const prev = new THREE.Vector3();
  let havePrev = false, peak = 0;                                  // peak: how fast I have been going lately (a wall stops you, the speed before it still counts)
  function hopPlayer(now, dt) {
    const cam = camera.position;
    let mx = havePrev ? cam.x - prev.x : 0, my = havePrev ? cam.y - prev.y : 0, mz = havePrev ? cam.z - prev.z : 0;
    if (Math.hypot(mx, my, mz) > 3) { mx = my = mz = 0; peak = 0; }       // I was moved (a swap, a respawn): not a stride
    prev.copy(cam); havePrev = true;
    if (dt > 0) peak = Math.max(Math.hypot(mx, mz) / dt, peak * Math.exp(-dt * 6));
    if (exitLock && (now > lockUntil || !inside(exitLock, cam.x, cam.y, cam.z))) exitLock = null;
    for (const list of owners.values()) for (const p of list) {
      if (p === exitLock) continue;
      const to = partner(p);
      if (!to || !inside(p, cam.x, cam.y, cam.z)) continue;
      if (p.kind === 'wall' && mx * p.n.x + mz * p.n.z > 0.02) continue;     // moving away from it: not going in
      if (p.kind === 'floor' && my > 0.02) continue;
      if (p.kind === 'ceiling' && my < -0.02) continue;
      const speed = Math.max(peak, Math.hypot(_extVel.x, _extVel.z));
      const c = carry(p, to, cam.x, cam.y, cam.z, speed, playerYVel);
      cam.set(c.x, c.y, c.z);
      if (c.yaw !== null) euler.y = c.yaw; else euler.y += c.turn;
      if (c.ext) { _extVel.x = c.ext.x; _extVel.z = c.ext.z; }
      else {
        const s = Math.sin(c.turn), k = Math.cos(c.turn), vx = _extVel.x, vz = _extVel.z;
        _extVel.x = vx * k + vz * s; _extVel.z = vz * k - vx * s;
      }
      if (c.vy !== null) { playerYVel = c.vy; slamState = null; }
      lastPlayerPos.copy(cam); prev.copy(cam);
      try { resolveWallCollisions(); } catch (e) {}
      boost = Math.min(BOOST_MAX, boost * BOOST_STEP); boostUntil = now + BOOST_HOLD; lastHop = now;
      try { flashAbilityName('PORTAL SPEED x' + boost.toFixed(2)); } catch (e) {}
      if (to.kind === 'wall' && window._slideUntil && Date.now() < window._slideUntil) {          // sliding when I went in: the slide starts over, pointing out of the exit
        window._slideUntil = Date.now() + SLIDE_MS;
        if (window._slideDir) {
          if (c.yaw !== null) window._slideDir.set(to.n.x, 0, to.n.z);
          else { const s2 = Math.sin(c.turn), k2 = Math.cos(c.turn), dx = window._slideDir.x, dz = window._slideDir.z; window._slideDir.set(dx * k2 + dz * s2, 0, dz * k2 - dx * s2); }
        }
      }
      exitLock = to; lockUntil = now + 1500;                          // the way out cannot send me back until I have stepped clear of it
      peak = Math.max(speed, 0);                                      // and the speed goes with me, into the next portal if it is right there
      try { playSoundEvent('air_launch', { volume: 0.7, minGap: 90 }); flashScreen('rgba(120,200,255,.28)', 160); } catch (e) {}
      return;
    }
  }
  function hopBots(now) {
    if (typeof gameBots === 'undefined' || (typeof mpGuest === 'function' && mpGuest())) return;
    for (const bot of gameBots) {
      if (bot.dead || now < (bot._portalUntil || 0)) continue;
      const head = (bot.y || 0) + EYE;
      for (const list of owners.values()) for (const p of list) {
        const to = partner(p);
        if (!to || !inside(p, bot.x, head, bot.z)) continue;
        const c = carry(p, to, bot.x, head, bot.z, 0, 0);
        bot.x = c.x; bot.z = c.z; bot.y = Math.max(0, c.y - EYE); bot.yVel = 0; bot.kbVX = bot.kbVZ = 0;
        bot._portalUntil = now + 800;
        return;
      }
    }
  }

  // 1 normally; more for a while after each portal. Read by the movement code.
  function speedMult() {
    const now = performance.now();
    if (boost <= 1 || now < boostUntil) return boost;
    const k = 1 - (now - boostUntil) / BOOST_FADE;
    if (k <= 0) { boost = 1; return 1; }
    return 1 + (boost - 1) * k;
  }
  function step(dt) {
    if (!owners.size) { havePrev = false; if (performance.now() > boostUntil + BOOST_FADE) boost = 1; return; }
    const now = performance.now();
    for (const [id, list] of [...owners]) {
      for (const p of list.slice()) {
        if (p.epoch !== matchEpoch || now - p.born > LIFE) { dispose(p); list.splice(list.indexOf(p), 1); continue; }
        const left = LIFE - (now - p.born), fade = left < 3000 ? left / 3000 : 1;
        animate(p, now, fade, !!partner(p));                                  // a portal with no partner yet is dim
      }
      if (!list.length) owners.delete(id); else list.forEach(paint);
    }
    if (live()) {
      hopPlayer(now, dt || 0.016);
      if (boost > 1 && lastHop && now - lastHop >= GROUND_END && window._pvpGrounded) {      // back on the ground 0.9 s after the portal: the speed is gone
        boost = 1; boostUntil = 0; lastHop = 0; _extVel.x = _extVel.z = 0; peak = 0;
      }
    } else { havePrev = false; boost = 1; }
    hopBots(now);
  }

  // ── Seeing through ────────────────────────────────────────────────────────
  // Before the frame is drawn, the world is drawn again from behind the other portal, into a half-size picture that the throat shows. Only the two
  // nearest linked portals you can actually see get one, and when both do they take turns, so it costs one extra, smaller view a frame.
  const views = [], eyeCam = new THREE.PerspectiveCamera(), flip = new THREE.Matrix4().makeRotationY(Math.PI), UNIT = new THREE.Vector3(1, 1, 1);
  eyeCam.matrixAutoUpdate = false;
  const frustum = new THREE.Frustum(), clipTo = new THREE.Plane(), screen = new THREE.Vector2();
  let frames = 0, lastCall = 0, pace = 16;                    // pace: how long frames have been taking, in ms
  function drawView(cam, from, to, target) {
    const A = new THREE.Matrix4().compose(from.pos, from.group.quaternion, UNIT), B = new THREE.Matrix4().compose(to.pos, to.group.quaternion, UNIT);
    eyeCam.matrix.copy(B).multiply(flip).multiply(A.invert()).multiply(cam.matrixWorld);          // where I would be, if the other portal were this one
    eyeCam.matrixWorld.copy(eyeCam.matrix); eyeCam.matrixWorldInverse.copy(eyeCam.matrix).invert();
    eyeCam.projectionMatrix.copy(cam.projectionMatrix);
    // cut away everything behind the far portal (the wall it is on, and what is behind that): the near plane is tilted to lie on it
    clipTo.setFromNormalAndCoplanarPoint(to.n, to.pos.clone().addScaledVector(to.n, 0.05)).applyMatrix4(eyeCam.matrixWorldInverse);
    if (clipTo.constant < 0) {
      const P = eyeCam.projectionMatrix.elements, c = new THREE.Vector4(clipTo.normal.x, clipTo.normal.y, clipTo.normal.z, clipTo.constant);
      const q = new THREE.Vector4((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
      c.multiplyScalar(2 / c.dot(q)); P[2] = c.x; P[6] = c.y; P[10] = c.z + 1; P[14] = c.w;
    }
    eyeCam.projectionMatrixInverse.copy(eyeCam.projectionMatrix).invert();
    const hidden = [];
    for (const list of owners.values()) for (const p of list) for (const o of [p.group, p.spill]) if (o && o.visible) { o.visible = false; hidden.push(o); }   // (a portal cannot be drawn into its own picture)
    const held = camera.visible, shadows = renderer.shadowMap.autoUpdate, was = renderer.getRenderTarget();
    camera.visible = false; renderer.shadowMap.autoUpdate = false;                                // not my gun, and the shadows are already made
    try { renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, eyeCam); }
    finally { renderer.setRenderTarget(was); camera.visible = held; renderer.shadowMap.autoUpdate = shadows; for (const o of hidden) o.visible = true; }
  }
  function renderViews(cam) {
    if (!owners.size || !gameStarted || (typeof KILLCAM !== 'undefined' && KILLCAM.active)) return;
    cam.updateMatrixWorld();
    frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const eye = cam.getWorldPosition(new THREE.Vector3()), wanted = [];
    renderer.getDrawingBufferSize(screen);
    for (const list of owners.values()) for (const p of list) {
      const u = p.group._disc.material.uniforms, to = partner(p);
      u.through.value = 0; u.view.value = blank; u.screen.value.copy(screen);
      const far = eye.distanceTo(p.pos);
      if (to && far < 40 && eye.clone().sub(p.pos).dot(p.n) > 0.02 && frustum.intersectsSphere(new THREE.Sphere(p.pos, 1.3))) wanted.push({ far, p, to });
    }
    wanted.sort((a, b) => a.far - b.far); wanted.length = Math.min(wanted.length, 2);
    frames++;
    const now = performance.now();
    if (lastCall && now - lastCall < 200) pace += (now - lastCall - pace) * 0.05;
    lastCall = now;
    const every = pace > 30 ? 3 : pace > 22 ? 2 : 1;                                             // a machine that is struggling redraws the view less often
    const scale = Math.min('ontouchstart' in window ? 0.35 : 0.5, 960 / Math.max(1, screen.x));
    const w = Math.max(2, Math.round(screen.x * scale)), h = Math.max(2, Math.round(screen.y * scale));
    wanted.forEach(({ p, to }, i) => {
      let target = views[i];
      if (!target) { target = views[i] = new THREE.WebGLRenderTarget(w, h); target.texture.colorSpace = THREE.SRGBColorSpace; }
      if (target.width !== w || target.height !== h) { target.setSize(w, h); target.shows = null; }
      const due = frames % every === 0 && (wanted.length === 1 || Math.floor(frames / every) % 2 === i);
      if (target.shows !== p || due) { drawView(cam, p, to, target); target.shows = p; }
      const u = p.group._disc.material.uniforms; u.view.value = target.texture; u.through.value = 1;
    });
  }

  socket.on('swapPortal', d => {
    if (!d || d.ownerId === myId || !gameStarted) return;
    if (![d.x, d.y, d.z, d.nx, d.nz].every(Number.isFinite)) return;
    open(d.ownerId, d.x, d.y, d.z, d.nx, Number.isFinite(d.ny) ? d.ny : 0, d.nz);
  });
  socket.on('playerLeft', id => drop(id));
  window.PVP_SWAP_PORTALS = { place, step, clear, speedMult, renderViews };
  eachFrame('swap portals', step, 'donut-trails');
})();
