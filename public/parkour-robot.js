// 🏃 PARKOUR: somebody who runs a course by themselves, in no time and unseen: the game's own movement, with a clock and keys of their own. PVP_PARKOUR.robot.run()
// gives you the one you race against when you are alone, and it proves that a course that has been dealt can be run at all. (The checks in tools/ use it as well.)
//   run({ most, slow, rough, grip, roll, dt, max, log })  ->  { done, falls, fell: [[stage, x, f] …], at, count, track }
//     most: never faster than that (m/s) · slow: so long until they see that the way is free · rough: 0 to 1, how badly they aim and time it · grip: how far in front (radians) they let go of a bar · roll: false, and they land hard at the end, and stumble · dt(n): how long picture n takes (1/60) · log(what): is told what happens
// The way is a list the stages have written (parkour-stages.js): { x, z, act, when, stage, arm, dodge }; x may be a function of the clock.
(() => {
  'use strict';
  const C = window.PVP_PARKOUR, M = C.me, val = (v, t) => typeof v === 'function' ? v(t) : v;

  function brain(road, slow, rough, say, front = .86) {
    let dice = 7; const press = (k, on) => { keys[k] = on; }, r = () => (dice = dice * 16807 % 2147483647) / 2147483647 * 2 - 1, wobble = w => { const off = r() * rough * .4; return { ...w, z: w.z + (w.act === 'stop' || w.arm ? 0 : r() * rough * 1.1), x: t => val(w.x, t) + off }; }, way = rough ? road.map(wobble) : road;
    let i = 0, yaw = 0, shift = 0, falls = 0, waited = 0, held = -1, stuck = 0, stood = 0, grip = null;
    return (dt = 1 / 60) => {
      if (M.move?.kind === 'swing') { grip ??= rough ? Math.min(1, front + r() * rough * .3) : front; const now = M.move.angle > grip && !keys['Space']; if (now) say?.('lets go'); press('Space', now); return; } grip = null; press('Space', false);
      const p = camera.position, t = M.clock, air = !isPlayerGrounded(), v = Math.max(M.speed, 5); let go = true, back = false;
      if (M.falls !== falls) { falls = M.falls; i = Math.max(0, way.findIndex(w => w.stage === M.at + 1)); if (rough) for (let k = i; k < way.length && (k === i || way[k].stage === undefined); k++) way[k] = wobble(road[k]); waited = 0; held = -1; say?.('FELL'); }
      for (let w = way[i]; w; w = way[i]) {
        if (w.act === 'stop') {                                              // a small top: let go of forward right above it
          const dz = p.z - w.z, off = Math.hypot(dz, val(w.x, t) - p.x); if (!air && dz < 1.6) { i++; continue; } if (air && !window._wallRun) { if (dz < -.35) back = true; else if (dz < .3 && off < .6) go = false; } break;
        }
        if (w.arm) {                                                         // an arm comes round: over it, or under it, at the last moment
          if (p.z <= w.z) { i++; continue; }
          if (!air && !(window._slideUntil > Date.now())) for (const a of w.arm.arms) for (const k of [.1, .2, .3]) { const c = w.arm.comes(p.x, p.z - v * k, a); if (c !== undefined && Math.abs(c - k) < .11) { if (w.dodge === 'jump') { doJump(false); say?.('over the arm'); } else shift = .07; break; } }
          break;
        }
        if (p.z > w.z + .02) break;
        if (w.when && held !== i) { held = i; waited = w.when(t, p) ? 0 : slow; }                                                  // (the way is shut: somebody slow looks at it for a moment first)
        if (w.when && (waited > 0 || !w.when(t, p))) { waited -= dt; go = false; break; }
        if (w.act === 'jump' && air && !window._wallRun) break;                 // (flew farther than meant: the leap comes when the feet are down)
        if (w.act) say?.(w.act); if (w.act === 'jump') doJump(false); else if (w.act === 'slide') shift = .07; else if (w.act === 'duck') shift = 1.5; i++; waited = 0;
      }
      if (go && !air && Math.abs(p.z - stood) < .02) { const was = stuck; stuck += dt; if (was % .4 < .2 && stuck % .4 >= .2) { if (was % .8 < .4) shift = .07; else doJump(false); } } else stuck = 0; stood = p.z;      // (it does not go on: down, or up)
      const w = way[Math.min(i, way.length - 1)]; let d = Math.atan2(-(val(w.x, t) - p.x), Math.max(.4, p.z - w.z)) - yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; yaw += Math.max(-.16, Math.min(.16, d)); if (M.move?.kind !== 'up') { euler.set(0, yaw, 0); camera.quaternion.setFromEuler(euler); }
      const side = !go && M.on?.carry ? val(w.x, t) - p.x : 0; if (Math.abs(side) > .5) yaw = 0;                       // (waiting on something that carries you off: run against it)
      press('KeyD', side > .5); press('KeyA', side < -.5); press('KeyW', go && !back); press('KeyS', back); press('ShiftLeft', shift > 0); shift -= dt;
    };
  }

  // Everything the movement would tell the world is held back meanwhile (sounds, sparks, words to the server), and the clocks are ours.
  function run({ most = C.RUN.best, slow = 0, rough = 0, grip = undefined, roll = true, dt = () => 1 / 60, max = 150, log = null, way = C.course.way } = {}) {
    const usual = { ...C.RUN }, kept = { match, keys: { ...keys }, now: Date.now, perf: performance.now, going: M.going, dead: isDead, down: countdownActive, joy: joyActive, sound: C.sound, dip: C.dip, lampOn: C.lampOn, passed: C.passed }, perf = Object.getOwnPropertyDescriptor(performance, 'now'), line = Object.getOwnPropertyDescriptor(socket, 'emit'), quiet = [playSoundEvent, playEquipSound, flashScreen, spawnHitParticle, spawnAbilityAOEFX, dustUnderfoot], none = () => {};
    let T = kept.now.call(Date), n = 0; const start = T, fell = []; let falls = 0, seen = '';
    try {
      Date.now = () => T; Object.defineProperty(performance, 'now', { value: () => T, configurable: true, writable: true }); [playSoundEvent, playEquipSound, flashScreen, spawnHitParticle, spawnAbilityAOEFX, dustUnderfoot] = Array(6).fill(none); socket.emit = () => socket; C.sound = C.dip = C.lampOn = C.passed = null;
      match = { type: 'parkour', cfg: GAME_MODE_CONFIGS.parkour, active: true, roundActive: true, ffaKills: {} }; isDead = countdownActive = joyActive = false; M.going = true; for (const k of Object.keys(keys)) keys[k] = false;
      Object.assign(C.RUN, { full: Math.min(usual.full, most), best: most }); C.begin(); M.phase = 'run'; const say = log && (what => log(M.clock, what, camera.position, playerFeetY(), M)), think = brain(roll ? way : way.map(w => w.act === 'duck' ? { ...w, act: '' } : w), slow, rough, say, grip); let where = { x: 0, z: 0 };
      while (M.phase === 'run' && M.clock < max && M.falls < (rough ? 60 : 12)) {
        const s = Math.min(.1, dt(n++)); think(s); where.x = camera.position.x; where.z = camera.position.z; T += s * 1000; updateMovement(s); C.advance(s);
        if (say) { const now = M.move?.kind || (window._wallRun ? 'wall' : ''); if (now && now !== seen) say(now.toUpperCase()); seen = now; } if (M.falls !== falls) { falls = M.falls; fell.push([C.course.row[M.at + 1]?.id || 'finish', Math.round(where.x * 10) / 10, Math.round(((C.course.starts[M.at + 1] ?? 0) - where.z) * 10) / 10]); }
      }
      return { done: M.done, falls: M.falls, fell, at: M.at, count: { ...M.count }, track: M.track, splits: [...M.splits], ms: kept.now.call(Date) - start };
    } finally {
      Date.now = kept.now; if (perf) Object.defineProperty(performance, 'now', perf); else delete performance.now; [playSoundEvent, playEquipSound, flashScreen, spawnHitParticle, spawnAbilityAOEFX, dustUnderfoot] = quiet; if (line) Object.defineProperty(socket, 'emit', line); else delete socket.emit; C.sound = kept.sound; C.dip = kept.dip; C.lampOn = kept.lampOn; C.passed = kept.passed;
      match = kept.match; isDead = kept.dead; countdownActive = kept.down; joyActive = kept.joy; M.going = kept.going; Object.assign(C.RUN, usual); for (const k of Object.keys(keys)) keys[k] = false; Object.assign(keys, kept.keys); window._slideUntil = 0; window._mobileSlide = false;
    }
  }
  C.robot = { run, brain };
})();
