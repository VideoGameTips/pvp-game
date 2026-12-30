// 🏃 PARKOUR: a race over the rooftops. No guns. Fetched when somebody opens it (mode_parkour in packs.js); the course is parkour-map.js.
//
// The game's own movement does the running, the jumping, the slide, the wall run and the kick off a wall. What is new is here, and only here:
//   over    a hand on it and across (what is up to 1.5 m high), or onto it when it is too deep to cross
//   up      too high to jump onto: hold the edge and pull yourself up (up to 2.7 m above your feet)
//   swing   round a bar        wire   down a cable        board   off a springboard
//   roll    coming down hard with crouch held: you keep your speed. Without it you stumble.
//   flow    the longer you run without bumping into anything, the faster you get; every move done well adds a little
// moves() is asked once a frame by updateMovement (shooting.js), before anything else: true means that a move has carried you this frame.
(() => {
  'use strict';
  const C = window.PVP_PARKOUR;
  const RUN = { from: 6.4, full: 10.6, best: 11.4, gain: 2.1 }, AIR_CAP = 12.5;      // m/s: the first step, the full run, the most there is; how fast you get there; the most in the air
  const REACH = 2.7, HARD = 18.5, FLOOR = 6, SOON = .14;                                              // how far above your feet you can hold on; a landing faster than that wants a roll; so far below the next roof you are lost; seconds that a key may come too early or too late
  const M = window.PVP_PARKOUR.me = { speed: RUN.from, move: null, clock: 0, going: false, at: -1, fell: 0, air: false, duck: -9, askJump: -9, askSlide: -9, stood: -9, slid: -9, roll: 0, stumble: 0, side: 1, falls: 0, bumped: 0, done: null, splits: [], bars: new Map(), kicked: null, t: 0, phase: 'wait', wait: 3, best: Number(localStorage.getItem('pvp_parkour_best') || 0), track: [] };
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
    swing(m, u) {
      const a = m.a0 + (m.a1 - m.a0) * (u * .6 + ease(u) * .4), along = m.at + m.sign * m.R * Math.sin(a), eye = m.bar.y - m.R * Math.cos(a), k = Math.min(1, u * 5);
      const x = m.bar.axis === 'x' ? m.x : along, z = m.bar.axis === 'x' ? along : m.z;
      camera.position.set(m.x + (x - m.x) * k, m.ey + (eye - m.ey) * k, m.z + (z - m.z) * k); m.angle = a;
    },
  };
  const LEAVE = {
    over() { playerYVel = -1.2; faster(.4); },
    onto() { M.speed = Math.max(RUN.from, M.speed * .94); },
    up() { M.speed = Math.max(RUN.from, M.speed * .72); },
    swing() { launch(8.4); M.speed = Math.max(9.2, Math.min(RUN.best, M.speed + .5)); sound('off'); },
    wire() { launch(4.6); M.speed = RUN.best; sound('off'); },
  };
  function finishMove() { const m = M.move; M.move = null; LEAVE[m.kind](m); window._launchFeet = null; M.air = true; M.fell = 0; }

  // One frame of the move you are in the middle of.
  function carry(dt) {
    const m = M.move, was = { x: camera.position.x, z: camera.position.z }; m.t += dt;
    if (m.kind === 'wire') {
      m.v = Math.min(16, m.v + 6 * dt); m.s += m.v * dt;
      const k = Math.min(1, dt * 14), at = m.a.clone().addScaledVector(m.way, m.s); at.y -= 1.05; camera.position.lerp(at, m.t < .25 ? k : 1);
      if (m.s >= m.long - .5 || (m.t > .2 && M.jumps && !M.space)) finishMove();
    } else { const u = Math.min(1, m.t / m.dur); m.u = u; STEP[m.kind](m, u); if (u >= 1) finishMove(); }
    if (dt > .001) playerVelocity.set((camera.position.x - was.x) / dt, 0, (camera.position.z - was.z) / dt);
    lastPlayerPos.copy(camera.position);
  }

  // A springboard always throws you; a steam vent only while it blows. (By the clock of the race: it is the same for everybody, and in every run.)
  const blows = b => !b.steam || (M.clock + b.steam.from) % b.steam.period < b.steam.on;
  // Is there something here to take hold of? True if a move has begun.
  function takeHold(dir) {
    const p = camera.position, feet = playerFeetY(), air = !isPlayerGrounded(), up = slamState ? slamState.vel : playerYVel, sliding = window._slideUntil && Date.now() < window._slideUntil;
    if (window._wallRun) return false;
    if (dir.lengthSq() > .01 && !sliding) {
      const v = Math.max(M.speed, 5), a = ahead(dir, .16 + v * .055);
      if (a) {
        const R = PLAYER_RADIUS, inX = p.x + dir.x * (a.s + R + .12), inZ = p.z + dir.z * (a.s + R + .12), top = topAt(inX, inZ, a.b.max.y), h = top - feet, room = (d, low, high) => free(p.x + dir.x * d, p.z + dir.z * d, low, high);
        if (h >= .66 && h <= 1.5 && up < 7 && room(a.s + .5, top + .05, top + 1.25)) {
          if (a.e - a.s <= 2.7 && room(a.e + .12, top - .25, top + 1.25)) begin('over', { dx: dir.x, dz: dir.z, top, far: a.e + .12, dur: Math.max(.24, (a.e + .12) / Math.max(v, 6.4)), hand: { x: inX, y: top, z: inZ }, side: M.side = -M.side });
          else begin('onto', { dx: dir.x, dz: dir.z, top, far: a.s + .5, dur: .2 + .09 * h, hand: { x: inX, y: top, z: inZ }, side: M.side = -M.side });
          return true;
        }
        if (h > 1.5 && h <= REACH && air && a.s < .34 && room(a.s + .55, top + .05, top + 1.25)) {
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
      begin('swing', { bar: b, at, sign, R, ey: p.y, a0: -Math.asin(clamp(gap / R, 0, .85)), a1: 1.05, dur: .46 * Math.sqrt(10 / clamp(M.speed, 7, 12)) }); return true;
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

  function moves(dt, dir) {
    M.t += dt; if (!M.going || isDead) return false;
    if (M.phase === 'wait') { halt(); put(C.start.x, C.start.y, C.start.z); lastPlayerPos.copy(camera.position); playerVelocity.set(0, 0, 0); return true; }      // (3, 2, 1: you may look round)
    const duck = !!(keys['ShiftLeft'] || keys['ShiftRight'] || keys['ControlLeft'] || keys['KeyC'] || window._mobileCrouch || window._mobileSlide), jump = !!(keys['Space'] || window._mobileJump);
    if (duck) { M.duck = M.t; if (!M.ducks) M.askSlide = M.t; } M.ducks = duck; if (jump && !M.jumps) M.askJump = M.t; M.jumps = jump;
    if (M.move) { carry(dt); M.space = M.jumps; return true; }
    const air = !isPlayerGrounded(), up = slamState ? slamState.vel : playerYVel;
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
    if (!air) M.thrown = false; else if (!M.thrown) holdTheLeap(dir);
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
    halt(); M.move = null; M.speed = RUN.from; M.air = false; M.fell = M.stumble = M.roll = 0; M.bars.clear(); M.wired = -9; window._crouchEye = PLAYER_EYE_HEIGHT;
    put(s.x, s.y, s.z); euler.set(0, s.yaw, 0); camera.quaternion.setFromEuler(euler); lastPlayerPos.copy(camera.position); playerVelocity.set(0, 0, 0);
  }
  function fall() { M.falls++; M.fellAt = M.clock; flashScreen('rgba(20,24,40,.85)', 260); sound('fall'); backTo(spot()); C.backOnLine?.(); }
  function restart() { Object.assign(M, { clock: 0, at: -1, falls: 0, done: null, splits: [], count: {}, side: 1, phase: 'wait', wait: 3, after: 0, track: [] }); C.pick = whoIsNext(); backTo(C.start); C.backOnLine?.(); C.lampsOff?.(); }
  function go() { M.phase = 'run'; M.wait = 0; sound('go'); }
  // R: from the start again, whenever you like. (While somebody asks for a race, R is the answer: parkour-online.js)
  document.addEventListener('keydown', e => { if (e.code === 'KeyR' && !e.repeat && M.going && match?.type === 'parkour' && !C.net?.on && !C.net?.asked && M.phase !== 'wait' && !anyDialogOpen() && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) restart(); });
  C.again = () => { if (M.phase === 'over' && M.after > .5 && !C.net?.on) restart(); };

  // Alone you run against the slowest of the three you have not beaten yet, and after them against the best run of your own.
  const OWN = 'pvp_parkour_ghost', secondsOf = run => run.track.length / 15;
  const DOES = ['ground', 'air', 'slide', 'over', 'up', 'swing', 'wire', 'wall1', 'wall2', 'wall3', 'wall4'];
  const doing = () => M.move ? M.move.kind === 'onto' ? 'over' : M.move.kind : window._wallRun ? 'wall' + wallRunSide() : window._slideUntil && Date.now() < window._slideUntil ? 'slide' : M.air ? 'air' : 'ground';
  C.own = (() => { try { const track = JSON.parse(localStorage.getItem(OWN)); return Array.isArray(track) && track.length > 60 && track.every(q => Array.isArray(q) && q.length === 5 && q.every(Number.isFinite)) ? { name: 'YOUR BEST', track } : null; } catch (e) { return null; } })();
  function whoIsNext() { if (C.fixed != null) return C.fixed; const runs = C.rivals || [], i = runs.findIndex(run => !M.best || M.best > secondsOf(run)); return i >= 0 ? i : C.own ? runs.length : runs.length - 1; }
  C.against = () => (C.rivals || [])[C.pick || 0] || C.own || null;
  function keepTrack() { const p = camera.position; while (M.track.length <= M.clock * 15) M.track.push([Math.round(p.x * 100), Math.round(playerFeetY() * 100), Math.round(p.z * 100), Math.round(Math.atan2(Math.sin(euler.y), Math.cos(euler.y)) * 100), DOES.indexOf(doing())]); }
  // The end of a run alone: your time, against the other one's and against your own best.
  C.result = el => {
    const run = C.against(), theirs = !run ? Infinity : run === C.own ? M.best : secondsOf(run), won = M.done <= theirs, record = !M.best || M.done < M.best, [small, big, about] = el.children, was = M.best;
    if (record) { M.best = M.done; C.own = { name: 'YOUR BEST', track: M.track }; try { localStorage.setItem('pvp_parkour_best', M.done.toFixed(2)); localStorage.setItem(OWN, JSON.stringify(M.track)); } catch (e) {} }
    const next = (C.rivals || [])[whoIsNext()]; small.textContent = !run ? 'FINISH' : won ? 'YOU WIN' : run === C.own || run.name === 'YOUR BEST' ? 'FINISH' : run.name + ' WINS'; big.textContent = M.done.toFixed(2);
    const T = I18N.t; about.textContent = [record ? T(was ? 'Your best time!' : 'Your first time!') : T('Your best: {b}', { b: M.best.toFixed(2) }), run && run.name !== 'YOUR BEST' ? run.name + ' ' + theirs.toFixed(2) : '', won && next && next !== run ? T('NEXT: {name}', { name: next.name }) : ''].filter(Boolean).join(' · ');
  };
  function tick(dt) {
    C.net?.tick(dt); if (!match || match.over) return;
    C.follow?.(dt); C.hud?.(); C.hear?.();
    if (isDead || !M.going) return;
    if (M.phase === 'wait') { const was = Math.ceil(M.wait); M.wait -= dt; if (M.wait <= 0) go(); else if (was <= 3 && Math.ceil(M.wait) !== was || was > 3 && Math.ceil(M.wait) === 3) sound('count'); return; }
    if (M.phase === 'over') { M.after += dt; if (keys['Space'] && M.after > .8) C.again(); else if (playerFeetY() < spot().y - 14) backTo(spot()); return; }      // (you may walk about)
    M.clock += dt; keepTrack(); M.roll = Math.max(0, M.roll - dt); M.stumble = Math.max(0, M.stumble - dt);
    const p = camera.position, feet = playerFeetY(), next = C.checkpoints[M.at + 1];
    if (next && p.x > next.x0 - .3 && p.x < next.x1 + .3 && p.z > next.z0 - .3 && p.z < next.z1 + .3 && Math.abs(feet - next.y) < 3) { M.at++; M.splits.push(M.clock); C.lampOn?.(M.at); if (next.train) C.town.trainIn(next.train); sound('check'); if (M.at === C.checkpoints.length - 1) sound('cheer', new THREE.Vector3(C.finish.x0 + 8, C.finish.y + 2, C.finish.z - 8)); }
    const floor = Math.min(spot().y, C.checkpoints[M.at + 1]?.y ?? C.finish.y); if (feet < floor - FLOOR) { fall(); return; }
    for (const b of C.movers) {                                             // what swings across: it sweeps you off
      const beat = M.clock * Math.PI * 2 / b.period + b.from, a = b.swing * Math.sin(beat), z = b.z + Math.sin(a) * b.rope, y = b.y + (1 - Math.cos(a)) * b.rope; b.at = { x: b.x, y, z };
      if (!M.move && Math.hypot(p.x - b.x, p.z - z) < b.r + PLAYER_RADIUS && Math.abs(p.y - .6 - y) < b.r + .8) { const push = Math.sign(Math.cos(beat)) || 1; _extVel.z = push * 11; window._blastCarry = true; if (!slamState) slamState = { vel: 5, type: 'jump' }; M.speed = RUN.from; sound('hit'); }
    }
    for (const b of C.boards) if (b.steam) { const on = blows(b); if (on && !b.steam.was) sound('steam', b.at ||= new THREE.Vector3(b.x, b.y, b.z)); b.steam.was = on; }
    const f = C.finish; if (M.at === C.checkpoints.length - 1 && p.z < f.z && p.x > f.x0 && p.x < f.x1 && Math.abs(feet - f.y) < 3) { M.done = M.clock; M.phase = 'over'; M.after = 0; C.confetti?.(); sound('end'); if (C.net?.on) C.net.finished(M.done); }
  }

  const TELLS = { swing: 1, wire: 1, up: 2, over: 3, onto: 3 };                       // (what the others' pages show your body doing)
  MODE_RULES.parkour = {
    get practice() { return !(C.net?.on && match?.over); }, noFight: true, holds: () => ({ melee: 'fists' }), wallRun: { from: 5.5, keep: 4.2, near: .75 },
    enter: () => restart(), init() { restart(); }, start() { M.going = true; grantSpawnShield(0); if (mpMatch()) C.net.begin(); else { restart(); C.net?.look(true); } },
    pace, moves, tick, sounds: { footstep: 'pk_step' }, does: () => TELLS[M.move?.kind] || (M.roll > 0 ? 4 : 0), back: () => ({ ms: 400, place: () => backTo(spot()) }), clean() { M.going = false; C.net?.end(); C.hudOff?.(); C.sunDown?.(); C.silence?.(); },
  };
  Object.assign(C, { RUN, DOES, blows, moves, tick, restart, backTo, free, ahead, go });
})();
