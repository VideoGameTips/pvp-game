// 🏃 PARKOUR: a race over the rooftops. No guns. Fetched when somebody opens it (mode_parkour in packs.js); the course is parkour-map.js.
//
// The course is dealt (parkour-stages.js): alone it is the one of your level, against people the one the host sends. This file says how a race goes on it.
//
// The game's own movement does the running, the jumping, the slide, the wall run and the kick off a wall. What is new is here, and only here:
//   over    a hand on it and across (what is up to 1.5 m high), or onto it when it is too deep to cross
//   up      too high to jump onto: hold the edge and pull yourself up (up to 2.7 m above your feet)
//   swing   on a bar, to and fro until you let go: at the front of the swing you fly farthest        wire   down a cable        board   off a springboard
//   roll    coming down hard with crouch held: you keep your speed. Without it you stumble.
//   (and no second jump in the air: what the arena gives to light hands would carry you over everything here)
//   flow    the longer you run without bumping into anything, the faster you get; every move done well adds a little
// moves() is asked once a frame by updateMovement (shooting.js), before anything else: true means that a move has carried you this frame.
(() => {
  'use strict';
  const C = window.PVP_PARKOUR;
  const RUN = { from: 6.4, full: 10.6, best: 11.4, gain: 2.1 }, AIR_CAP = 12.5;      // m/s: the first step, the full run, the most there is; how fast you get there; the most in the air
  const REACH = 2.7, HARD = 18.5, FLOOR = 6, SIDE = 14.5, SOON = .14;                                              // how far above your feet you can hold on; a landing faster than that wants a roll; so far below your roof, or so far beside the course, you are lost; seconds that a key may come too early or too late
  const M = window.PVP_PARKOUR.me = { speed: RUN.from, move: null, clock: 0, going: false, at: -1, fell: 0, air: false, duck: -9, askJump: -9, askSlide: -9, stood: -9, slid: -9, roll: 0, stumble: 0, side: 1, falls: 0, bumped: 0, done: null, splits: [], bars: new Map(), kicked: null, t: 0, phase: 'wait', wait: 3, track: [], on: null, drift: { x: 0, z: 0 }, struck: -9, level: Math.max(1, Math.min(999, parseInt(localStorage.getItem('pvp_parkour_level'), 10) || 1)) };
  const ease = u => u * u * (3 - 2 * u), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const sound = (what, ...how) => C.sound?.(what, ...how);      // (parkour-sounds.js)

  // ── what is ahead ──
  // Is there room for a body at (x, z) between these two heights?
  function free(x, z, low, high, r = .3) {
    for (const b of wallColliders) if (b.min.x < x + r && b.max.x > x - r && b.min.z < z + r && b.max.z > z - r && b.min.y < high && b.max.y > low) return false;
    return true;
  }
  // The nearest thing in the way of `d` (a unit vector along the ground) within `reach`: how far to it (s) and to its far side (e).
  function ahead(d, reach) {
    const p = camera.position, low = playerFeetY(), R = PLAYER_RADIUS; let best = null;
    for (const b of wallColliders) {
      if (b.noVault || b.max.y < low + .66 || b.min.y > low + 1.6) continue;
      let s = -Infinity, e = Infinity, head = 0;
      for (const [o, v, lo, hi] of [[p.x, d.x, b.min.x - R, b.max.x + R], [p.z, d.z, b.min.z - R, b.max.z + R]]) {
        if (Math.abs(v) < 1e-6) { if (o <= lo || o >= hi) s = Infinity; continue; }
        const near = ((v > 0 ? lo : hi) - o) / v, far = ((v > 0 ? hi : lo) - o) / v;
        if (near > s) { s = near; head = Math.abs(v); }
        e = Math.min(e, far);
      }
      if (s > e || s < -.12 || s > reach || head < .5) continue;                          // (head: how squarely you run at it)
      if (!best || s < best.s) best = { b, s: Math.max(0, s), e };
    }
    return best;
  }
  // How high it goes there: a house is a box with a roof on it.
  function topAt(x, z, from) {
    let top = from;
    for (let more = true; more;) { more = false; for (const b of wallColliders) if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && b.min.y <= top + .1 && b.max.y > top + .01) { top = b.max.y; more = true; } }
    return top;
  }

  // ── the moves ──
  const halt = () => { slamState = null; playerYVel = airTime = 0; _extVel.x = _extVel.z = 0; window._blastCarry = false; window._slideUntil = 0; window._wallRun = null; };
  const faster = by => { M.speed = Math.min(RUN.best, M.speed + by); };
  const put = (x, feet, z) => camera.position.set(x, feet + (window._crouchEye || PLAYER_EYE_HEIGHT), z);
  function begin(kind, more) { halt(); M.move = { kind, t: 0, x: camera.position.x, y: playerFeetY(), z: camera.position.z, ...more }; M.last = kind; (M.count ||= {})[kind] = (M.count[kind] || 0) + 1; sound(kind); }
  function launch(up) { halt(); slamState = { vel: up, type: 'jump' }; window._climbArmed = true; wallKickUsed = false; window._wallRunSpent = false; }

  const STEP = {
    // across: up on one hand, over, and down again by itself
    over(m, u) {
      const go = u * m.far, up = u < .45 ? m.y + (m.top + .16 - m.y) * Math.sin(u / .45 * Math.PI / 2) : m.top + .16 - .14 * (u - .45) / .55;
      put(m.x + m.dx * go, up, m.z + m.dz * go);
    },
    onto(m, u) { const k = ease(u); put(m.x + m.dx * m.far * k, m.y + (m.top + .01 - m.y) * Math.sin(Math.min(1, u * 1.35) * Math.PI / 2), m.z + m.dz * m.far * k); },
    // first straight up until the chest is over the edge, then forward onto the roof
    up(m, u) {
      const k = clamp(u / .7, 0, 1), f = clamp((u - .62) / .38, 0, 1), go = m.near * Math.min(1, k * 3) + (m.far - m.near) * ease(f);
      put(m.x + m.dx * go, m.y + (m.top - .28 - m.y) * ease(k) + .29 * ease(f), m.z + m.dz * go);
    },
  };
  const LEAVE = {
    over() { playerYVel = -1.2; faster(.4); },
    onto() { M.speed = Math.max(RUN.from, M.speed * .94); },
    up() { M.speed = Math.max(RUN.from, M.speed * .72); },
    // let go at the front: all of it. Too early or too late: the less
    swing(m) { const q = m.good; launch(3 + 5.4 * q); M.speed = q > .95 ? Math.max(9.2, Math.min(RUN.best, M.speed + .5)) : Math.max(RUN.from * .8, M.speed * (.5 + .5 * q)); sound('off'); },
    wire() { launch(4.6); M.speed = RUN.best; sound('off'); },
  };
  function finishMove() { const m = M.move; M.move = null; LEAVE[m.kind](m); window._launchFeet = null; M.air = true; M.fell = 0; }

  // On a bar: forward to the front in a little under half a second, and from there to and fro.
  const FRONT = 1.05, BACK = -.85, SWAY = .62;
  function swing(m) {
    const onX = m.bar.axis === 'x', F = .46 * Math.sqrt(10 / clamp(m.v, 7, 12)), late = m.t - F, w = late * Math.PI / SWAY, before = m.angle; m.u = Math.min(1, m.t / F);
    m.angle = late < 0 ? m.a0 + (FRONT - m.a0) * Math.sin(m.u * Math.PI / 2) : (FRONT + BACK) / 2 + (FRONT - BACK) / 2 * Math.cos(w); const need = .7 + .15 * (C.course.hot || 0), fro = late < 0 || Math.sin(w) < 0;
    m.good = clamp((m.angle - .05) / (need - .05), 0, 1) * (fro || m.angle > need ? 1 : .5); if (fro && before <= need && m.angle > need) sound('front');
    const along = m.at + m.sign * m.R * Math.sin(m.angle), eye = m.bar.y - m.R * Math.cos(m.angle), k = Math.min(1, m.t / F * 5), x = onX ? m.x : along, z = onX ? along : m.z; camera.position.set(m.x + (x - m.x) * k, m.ey + (eye - m.ey) * k, m.z + (z - m.z) * k);
    if (m.t > .12 && M.askJump === M.t) finishMove();
  }

  // One frame of the move you are in the middle of.
  function carry(dt) {
    const m = M.move, was = { x: camera.position.x, z: camera.position.z }; m.t += dt;
    if (m.kind === 'wire') {
      m.v = Math.min(16, m.v + 6 * dt); m.s += m.v * dt;
      const k = Math.min(1, dt * 14), at = m.a.clone().addScaledVector(m.way, m.s); at.y -= 1.05; camera.position.lerp(at, m.t < .25 ? k : 1);
      if (m.s >= m.long - .5 || (m.t > .2 && M.jumps && !M.space)) finishMove();
    } else if (m.kind === 'swing') swing(m);
    else { const u = Math.min(1, m.t / m.dur); m.u = u; STEP[m.kind](m, u); if (u >= 1) finishMove(); }
    if (dt > .001) playerVelocity.set((camera.position.x - was.x) / dt, 0, (camera.position.z - was.z) / dt);
    lastPlayerPos.copy(camera.position);
  }

  // A springboard always throws you; a steam vent only while it blows. (By the clock of the race: it is the same for everybody, and in every run.)
  const blows = b => !b.steam || (M.clock + b.steam.from) % b.steam.period < b.steam.on;
  // Is there something here to take hold of? True if a move has begun.
  function takeHold(dir) {
    const p = camera.position, feet = playerFeetY(), air = !isPlayerGrounded(), up = slamState ? slamState.vel : playerYVel, sliding = window._slideUntil && Date.now() < window._slideUntil;
    if (window._wallRun) return false;
    if (dir.lengthSq() > .01) {
      const v = Math.max(M.speed, 5), a = ahead(dir, .16 + v * .055);
      if (a) {
        const R = PLAYER_RADIUS, inX = p.x + dir.x * (a.s + R + .12), inZ = p.z + dir.z * (a.s + R + .12), top = topAt(inX, inZ, a.b.max.y), h = top - feet, room = (d, low, high) => free(p.x + dir.x * d, p.z + dir.z * d, low, high);
        if (h >= .66 && h <= 1.5 && up < 7 && room(a.s + .5, top + .05, top + 1.25)) {
          if (a.e - a.s <= 2.7 && room(a.e + .12, top - .25, top + 1.25)) begin('over', { dx: dir.x, dz: dir.z, top, far: a.e + .12, dur: Math.max(.24, (a.e + .12) / Math.max(v, 6.4)), hand: { x: inX, y: top, z: inZ }, side: M.side = -M.side });
          else begin('onto', { dx: dir.x, dz: dir.z, top, far: a.s + .5, dur: .2 + .09 * h, hand: { x: inX, y: top, z: inZ }, side: M.side = -M.side });
          return true;
        }
        if (h > 1.5 && h <= REACH && air && !sliding && a.s < .34 && room(a.s + .55, top + .05, top + 1.25)) {
          begin('up', { dx: dir.x, dz: dir.z, top, near: Math.max(0, a.s - .01), far: a.s + .55, dur: .28 + .16 * h, hand: { x: inX - dir.x * .06, y: top, z: inZ - dir.z * .06 } });
          return true;
        }
      }
    }
    if (!air) {
      for (const b of C.boards) if (Math.abs(p.x - b.x) < b.half && Math.abs(p.z - b.z) < 1 && Math.abs(feet - b.y) < .5 && dir.x * b.dx + dir.z * b.dz > .3 && blows(b)) {
        const push = Math.max(b.push, b.least - M.speed); launch(b.up); _extVel.x = b.dx * push; _extVel.z = b.dz * push;      /* (whoever comes slowly gets across as well) */ window._blastCarry = true; M.air = true; M.thrown = !!b.steam; M.last = 'board'; (M.count ||= {}).board = (M.count.board || 0) + 1; sound('board'); return false;
      }
      return false;
    }
    for (const b of C.bars) {
      const onX = b.axis === 'x', at = onX ? b.z : b.x, mine = onX ? p.z : p.x, sign = Math.sign(onX ? playerVelocity.z : playerVelocity.x), gap = (at - mine) * sign, dy = b.y - p.y;
      if (!sign || gap < -.15 || gap > .95 || dy < -.15 || dy > 1.25 || Math.abs(onX ? p.x - b.x : p.z - b.z) > b.half + .1 || M.t - (M.bars.get(b) ?? -9) < .8) continue;
      M.bars.set(b, M.t); const R = 1.2;
      begin('swing', { bar: b, at, sign, R, ey: p.y, a0: -Math.asin(clamp(gap / R, 0, .85)), angle: -1, v: M.speed, good: 0 }); return true;
    }
    for (const w of C.zips) {
      w.A ||= new THREE.Vector3(...w.a); w.B ||= new THREE.Vector3(...w.b); w.long ||= w.A.distanceTo(w.B); w.way ||= w.B.clone().sub(w.A).normalize();
      const hand = new THREE.Vector3(p.x, p.y + .45, p.z), s = clamp(hand.clone().sub(w.A).dot(w.way), 0, w.long), off = w.A.clone().addScaledVector(w.way, s).distanceTo(hand);
      if (off > .95 || s > w.long * .8 || M.t - (M.wired ?? -9) < 1 || playerVelocity.x * w.way.x + playerVelocity.z * w.way.z < 1) continue;
      M.wired = M.t; begin('wire', { a: w.A, way: w.way, long: w.long, s, v: Math.max(8, M.speed) }); return true;
    }
    return false;
  }

  // ── how fast you are ──
  function flow(dt, dir, air) {
    const v = Math.hypot(playerVelocity.x, playerVelocity.z), wants = dir.lengthSq() > .01;
    if (!wants) M.speed = Math.max(RUN.from, M.speed - 9 * dt);
    else if (v < M.speed * .45 && !air) { M.bumped += dt; if (M.bumped > .12 && M.speed > RUN.from) M.speed = RUN.from; }
    else { M.bumped = 0; if (!air || window._wallRun) M.speed = M.speed < RUN.full ? Math.min(RUN.full, M.speed + RUN.gain * dt) : Math.max(RUN.full, M.speed - .22 * dt); }
  }
  // What the arena's own numbers have to be multiplied with, so that you run M.speed (its fists alone are 1.6 times as quick as its guns).
  function pace() {
    const fists = equippedMeleeItem(), own = SPEED * DEFAULT_MOVE_MULT * equippedMeleeMoveMult(fists) * Math.max(.15, 1 - (fists?.weight ?? getDefaultWeaponWeight(fists))), left = window._slideUntil ? (window._slideUntil - Date.now()) / SLIDE_MS : 0;
    return left > 0 ? M.speed * (.84 + .42 * left) / (own * slideMomentumProfile(left, slideEntryMomentum)) : M.speed / own;
  }
  // The arena lets you fly at twice your run (a slide jump, the end of a wall run). Here the leap goes a little farther than the run, no more.
  function holdTheLeap(dir) {
    if (!(_extVel.x || _extVel.z) || dir.lengthSq() < .01) return;
    const along = _extVel.x * dir.x + _extVel.z * dir.z, most = Math.max(0, AIR_CAP - M.speed); if (along <= most) return;
    _extVel.x -= dir.x * (along - most); _extVel.z -= dir.z * (along - most);
  }

  // ── what moves ── stands where the race's clock says, and whoever stands on it goes with it. Off it with a jump, you keep some of its way for a moment.
  const on = (m, p, feet) => (m.carry || m.stand) && Math.abs(m.box.max.y - feet) < .12 && p.x > m.box.min.x - PLAYER_RADIUS && p.x < m.box.max.x + PLAYER_RADIUS && p.z > m.box.min.z - PLAYER_RADIUS && p.z < m.box.max.z + PLAYER_RADIUS;
  const was = new THREE.Vector3(), step = new THREE.Vector3(), clockNow = () => M.phase === 'wait' ? -Math.min(M.wait, 9) : M.clock + (M.phase === 'over' ? M.after : 0);
  function things(dt, air) {
    const p = camera.position, feet = playerFeetY(), D = M.drift; M.on = air ? null : C.movers.find(m => on(m, p, feet)) || null; M.on?.stand?.(M.clock); if (!air && !M.on) D.x = D.z = 0;
    if (M.on) was.set(M.on.box.min.x, M.on.box.max.y, M.on.box.min.z); const t = clockNow(); for (const m of C.movers) m.at(t);
    if (M.on) { step.set(M.on.box.min.x, M.on.box.max.y, M.on.box.min.z).sub(was); if (step.lengthSq() < 4) { p.add(step); lastPlayerPos.add(step); if (M.on.carry && dt > .001) { D.x = step.x / dt * .6; D.z = step.z / dt * .6; } } }
    else if (D.x || D.z) { p.x += D.x * dt; p.z += D.z * dt; lastPlayerPos.x += D.x * dt; lastPlayerPos.z += D.z * dt; const k = 1 - 1.2 * dt; D.x *= k; D.z *= k; }
  }
  // On the way to a blue wall people look at it, and pressing forward they would cross its line before it begins, and fall down behind it. The line holds them.
  function toTheWall() {
    const p = camera.position, feet = playerFeetY();
    for (const w of C.faces) { const left = p.z - w.from, most = w.x - PLAYER_RADIUS - .06, out = p.x * w.side - most; if (left < 0 || left > 5 || out < 0 || out > .9 || feet < w.low - .5 || feet > w.high - 1.7) continue; p.x = lastPlayerPos.x = most * w.side; if (_extVel.x * w.side > 0) _extVel.x = 0; }
  }
  // Struck by something: off you go, and you have to find your feet again.
  function knock([vx, up, vz]) {
    if (M.t - M.struck < .6) return; M.struck = M.t; M.move = null; halt(); _extVel.x = vx; _extVel.z = vz; window._blastCarry = true; slamState = { vel: up, type: 'jump' }; M.air = M.thrown = true; M.speed = RUN.from; C.dip?.(2.4); sound('hit');
  }

  function moves(dt, dir) {
    M.t += dt; if (!M.going || isDead) return false; window._airJumpsLeft = window._blastJumpsLeft = 0;
    if (M.phase === 'wait') { const t = clockNow(); for (const m of C.movers) m.at(t); halt(); put(C.start.x, C.start.y, C.start.z); lastPlayerPos.copy(camera.position); playerVelocity.set(0, 0, 0); return true; }      // (3, 2, 1: you may look round)
    const duck = !!(keys['ShiftLeft'] || keys['ShiftRight'] || keys['ControlLeft'] || keys['KeyC'] || window._mobileCrouch || window._mobileSlide), jump = !!(keys['Space'] || window._mobileJump);
    if (duck) { M.duck = M.t; if (!M.ducks) M.askSlide = M.t; } M.ducks = duck; if (jump && !M.jumps) M.askJump = M.t; M.jumps = jump;
    if (M.move) { things(dt, true); carry(dt); M.space = M.jumps; return true; }
    const air = !isPlayerGrounded(), up = slamState ? slamState.vel : playerYVel; things(dt, air);
    if (M.air && !air) { landed(M.fell); if (M.t - M.askJump < SOON) doJump(false); else if (M.t - M.askSlide < SOON * 2 && M.fell > -HARD) { window._mobileSlide = true; window._mobileSlideAt = Date.now(); } }      // (asked for a moment too early: it counts)
    const slides = !!window._slideUntil && Date.now() < window._slideUntil; if (slides && !M.slides && M.t - M.slid > 1) M.slid = M.t;
    if (M.slides && !slides && !air && M.t - M.slid < .4 && dir.lengthSq() > .01) { window._mobileSlide = true; window._mobileSlideAt = Date.now(); }      // (late: the head was not down yet when it came to the edge. Down you go)
    M.slides = slides; if (!air) M.stood = M.t; else if (M.askJump === M.t && M.t - M.stood < SOON && !slamState && playerYVel <= 0) { launch(JUMP_VEL); M.stood = -9; sound('late'); }      // (or a moment too late, over the edge already)
    M.air = air; M.fell = air ? up : 0;
    if (air && wallKickUsed) {                                              // from wall to wall: a kick off the other one is a new kick
      const n = wallKickNormal(camera.position, playerFeetY());
      if (!M.kicked) M.kicked = n || { x: 0, z: 0 }; else if (n && (n.x !== M.kicked.x || n.z !== M.kicked.z)) { wallKickUsed = false; window._climbArmed = true; M.kicked = null; }
    } else if (!air) M.kicked = null;
    flow(dt, dir, air);
    if (!air) M.thrown = false; else if (!M.thrown) holdTheLeap(dir); if (air && !window._wallRun) toTheWall();
    const held = takeHold(dir); M.space = M.jumps;
    if (held) carry(dt);
    return held;
  }
  function landed(v) {
    C.dip?.(Math.min(3.4, -v * .15)); if (v > -HARD) { if (v < -8) sound('land', -v); return; }
    if (M.t - M.duck < .5) { M.roll = .5; M.speed = Math.max(M.speed, 9.4); M.last = 'roll'; (M.count ||= {}).roll = (M.count.roll || 0) + 1; sound('roll'); }
    else { M.stumble = .55; M.speed = 3.6; flashScreen('rgba(255,120,60,.18)', 220); sound('stumble'); }
  }

  // ── the race ──
  const spot = () => M.at < 0 ? C.start : C.checkpoints[M.at];
  function backTo(s) {
    halt(); M.move = M.on = null; M.speed = RUN.from; M.air = M.thrown = false; M.fell = M.stumble = M.roll = M.drift.x = M.drift.z = 0; M.bars.clear(); M.wired = -9; window._crouchEye = PLAYER_EYE_HEIGHT; for (const m of C.movers) m.reset?.();
    put(s.x, s.y, s.z); euler.set(0, s.yaw, 0); camera.quaternion.setFromEuler(euler); lastPlayerPos.copy(camera.position); playerVelocity.set(0, 0, 0);
  }
  function fall() { M.falls++; M.here++; M.fellAt = M.clock; flashScreen('rgba(20,24,40,.85)', 260); sound('fall'); backTo(spot()); }
  function begin0() { Object.assign(M, { clock: 0, at: -1, falls: 0, done: null, splits: [], count: {}, side: 1, phase: 'wait', wait: 3, after: 0, here: 0, won: false, track: [] }); for (const m of C.movers) m.at(0); backTo(C.start); }
  // Which course: alone, that of your level (the same for everybody who is there); against people, the one the host has dealt (parkour-online.js).
  const PICKED = 'ZjfxhTSldVaRgfyDqUwu';      // (the first twenty are picked, so that they begin differently and share as little as they can: node tools/parkour-run.js pick)
  const LEVEL = n => ({ seed: 'level ' + n + (PICKED[n - 1] || ''), hot: Math.min(1, .1 + (n - 1) * .1), hard: n < 3 ? [1, 3, 2] : n < 6 ? [1, 4, 2] : n < 9 ? [1, 3, 3] : [0, 4, 4] }), RIVALS = [['TUMBLE', 'ember'], ['DASH', 'pixel'], ['ROOK', 'cipher'], ['BLINK', 'nova']];
  function restart() {
    const net = !!C.net?.on, how = net ? C.net.how || C.course : LEVEL(M.level); if (how && C.course?.seed !== how.seed) { C.build(C.deal(how.seed, how)); C.rival = null; }
    search = !net && !C.rival && M.going ? rivalOf(M.level) : null; begin0(); C.newRun?.();
  }
  // Somebody to race is looked for while you wait for the GO, one run a picture (on a slow phone each of them takes a tenth of a second). all: now, to the end (tools/)
  let search = null;
  C.findRival = all => { while (search) { const { x, y } = euler, left = M.wait, { done, value } = search.next(); if (done) { C.rival = value; search = null; } begin0(); M.wait = left; euler.set(x, y, 0); camera.quaternion.setFromEuler(euler); if (!all) return; } };
  // Alone you run against somebody who has really run this course, on this computer, a moment ago (parkour-robot.js). First it finds out how quickly it can be done; then, among several who
  // run it more or less well, it takes the one who is a quarter slower than that on level 1, and four hundredths slower from level 10 on. (How long a run takes is also a matter of luck: trains
  // do not wait. So nobody can be told beforehand how fast to run.) Before level 10 none of them can roll: they stumble on the last roof, and whoever rolls there may still get past them.
  function* rivalOf(n) {
    const [name, skin] = RIVALS[(n - 1) % RIVALS.length], young = Math.max(0, (10 - n) / 9); let best = 999, got = null; for (const most of [10.2, 10.8, 11.4]) { best = Math.min(best, C.robot.run({ most }).done || 999); yield; }
    const want = best * (1.04 + .22 * young); for (const most of [8.4, 9, 9.6, 10.2, 10.8, 11.4]) { const r = C.robot.run({ most, slow: .15 + .3 * young, rough: 1.1 * young, roll: !young }); if (r.done && r.done > best * 1.03 && (!got || Math.abs(r.done - want) < Math.abs(got.done - want))) got = r; yield; }
    return got && { name, skin, track: got.track, secs: got.done, best };
  }
  function go() { M.phase = 'run'; M.wait = 0; sound('go'); }
  // R: this course from the start again, whenever you like. (While somebody asks for a race, R is the answer: parkour-online.js) · N, at the end: the next level, won or not
  document.addEventListener('keydown', e => { if (e.code === 'KeyN' && !e.repeat && M.phase === 'over' && match?.type === 'parkour' && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) { C.again(true); return; } if (e.code === 'KeyR' && !e.repeat && M.going && match?.type === 'parkour' && !C.net?.on && !C.net?.asked && M.phase !== 'wait' && !anyDialogOpen() && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) restart(); });
  C.again = next => { if (M.phase !== 'over' || M.after < .5 || C.net?.on) return; if (next ?? M.won) { M.level++; keepLevel(M.level); } restart(); };
  const kept = () => parseInt(localStorage.getItem('pvp_parkour_level'), 10) || 1, keepLevel = n => { if (n > kept()) try { localStorage.setItem('pvp_parkour_level', n); } catch (e) {} };

  const DOES = ['ground', 'air', 'slide', 'over', 'up', 'swing', 'wire', 'wall1', 'wall2', 'wall3', 'wall4'];
  const doing = () => M.move ? M.move.kind === 'onto' ? 'over' : M.move.kind : window._wallRun ? 'wall' + wallRunSide() : window._slideUntil && Date.now() < window._slideUntil ? 'slide' : M.air ? 'air' : 'ground';
  function keepTrack() { const p = camera.position; while (M.track.length <= M.clock * 15) M.track.push([Math.round(p.x * 100), Math.round(playerFeetY() * 100), Math.round(p.z * 100), Math.round(Math.atan2(Math.sin(euler.y), Math.cos(euler.y)) * 100), DOES.indexOf(doing())]); }
  // The end of a run alone: your time against the other one's. Whoever wins may go on to the next level.
  C.result = el => {
    const run = C.rival, T = I18N.t, n = M.level, [small, big, about] = el.children, key = 'pvp_parkour_times', keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }; let times = {}; try { times = JSON.parse(localStorage.getItem(key)) || {}; } catch (e) {}
    const was = +times[n] || 0, record = !was || M.done < was; M.won = !run || M.done <= run.secs; if (record) { times[n] = +M.done.toFixed(2); keep(key, JSON.stringify(times)); } if (M.won) keepLevel(n + 1);
    small.textContent = M.won ? T('LEVEL {n} DONE', { n }) : T('{name} WINS', { name: run.name }); big.textContent = M.done.toFixed(2);
    about.textContent = [run && run.name + ' ' + run.secs.toFixed(2), was && (record ? T('Your best time!') : T('Your best: {b}', { b: was.toFixed(2) }))].filter(Boolean).join(' · ');
  };

  // One frame of a run: what strikes you, where you are, whether you are lost, and whether you are there. (The robot uses it too.)
  function advance(dt) {
    M.clock += dt; keepTrack(); M.roll = Math.max(0, M.roll - dt); M.stumble = Math.max(0, M.stumble - dt);
    const p = camera.position, feet = playerFeetY(), head = p.y + .15, { row, tops } = C.course, last = C.checkpoints.length - 1, next = C.checkpoints[M.at + 1];
    if (next && p.x > next.x0 - .3 && p.x < next.x1 + .3 && p.z > next.z0 - .3 && p.z < next.z1 + .3 && Math.abs(feet - next.y) < 3) { M.at++; M.here = 0; M.splits.push(M.clock); C.lampOn?.(M.at); C.passed?.(row[M.at].id); sound('check'); if (M.at === last) sound('cheer', new THREE.Vector3(0, C.finish.y + 2, C.finish.z - 8)); }
    const here = row[M.at + 1], floor = here ? tops[M.at + 1] - (here.floor || FLOOR) : C.finish.y - FLOOR; if (feet < floor || Math.abs(p.x) > SIDE) { fall(); return; }
    if (!M.move || M.move.kind === 'wire') for (const m of C.movers) { const hit = m.touch?.(p, feet, head, M.clock); if (hit) { knock(hit); break; } }
    for (const b of C.boards) if (b.steam) { const on = blows(b); if (on && !b.steam.was) sound('steam', b.at ||= new THREE.Vector3(b.x, b.y, b.z)); b.steam.was = on; }
    const f = C.finish; if (M.at === last && p.z < f.z && p.x > f.x0 && p.x < f.x1 && Math.abs(feet - f.y) < 3) { M.done = M.clock; M.phase = 'over'; M.after = 0; C.passed?.('end'); }
  }
  function tick(dt) {
    C.net?.tick(dt); if (!match || match.over) return;
    C.follow?.(dt); C.hud?.(); C.hear?.();
    if (isDead || !M.going) return;
    if (M.phase === 'wait') { C.findRival(); const was = Math.ceil(M.wait); M.wait -= dt; if (M.wait <= 0) go(); else if (was <= 3 && Math.ceil(M.wait) !== was || was > 3 && Math.ceil(M.wait) === 3) sound('count'); return; }
    if (M.phase === 'over') { M.after += dt; if (keys['Space'] && M.after > .8) C.again(); else if (playerFeetY() < spot().y - 14) backTo(spot()); return; }      // (you may walk about)
    advance(dt); if (M.phase === 'over') { C.confetti?.(); sound('end'); if (C.net?.on) C.net.finished(M.done); }
  }

  const TELLS = { swing: 1, wire: 1, up: 2, over: 3, onto: 3 };                       // (what the others' pages show your body doing)
  MODE_RULES.parkour = {
    get practice() { return !(C.net?.on && match?.over); }, noFight: true, holds: () => ({ melee: 'fists' }), wallRun: { from: 5.5, keep: 4.2, near: .75 },
    enter: () => restart(), init() { restart(); }, start() { M.going = true; grantSpawnShield(0); if (mpMatch()) C.net.begin(); else { restart(); C.net?.look(true); } },
    pace, moves, tick, sounds: { footstep: 'pk_step' }, does: () => TELLS[M.move?.kind] || (M.roll > 0 ? 4 : 0), back: () => ({ ms: 400, place: () => backTo(spot()) }), clean() { M.going = false; C.net?.end(); C.hudOff?.(); C.sunDown?.(); C.silence?.(); },
  };
  Object.assign(C, { RUN, DOES, level: LEVEL, blows, restart, backTo, go, advance, begin: begin0, spot });
})();
