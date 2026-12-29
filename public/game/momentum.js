// ── 🛷 Momentum ─────────────────────────────────────────────────────────────────────────────────────────
// Whoever comes down on the ground or on a ramp faster along it than into it keeps going: they glide, and only the rubbing of their soles takes the speed from them, little by little. Come down steeper than that and gravity has won: you
// stand, as ever. On a slope gravity goes on pulling. Downhill it drives you on; uphill it takes your speed, and if you have enough of it to reach the top, you leave the ground there, the way you were going. Your own feet do that too,
// if they are fast enough (a slide up a ramp).
// What is kept is the push everybody has already (_extVel: from blasts, dashes, jumps out of a slide). Your own run comes on top of it, and with the same keys you turn it, or hold against it; crouched, you glide farther.
//   landWithMomentum(fell, how)   you touch down (touchDown): `fell` metres a second downwards. What is kept of the push, laid along the ground
//   glideOn(dt)                   a frame of gliding: rubbing, the slope, steering. False: this push is no momentum (a dash of a few metres, a shove) and dies away as it always did
//   followGround(dt, vx, vz)      after a step: down with the ground, or off it, if it falls away faster than gravity can pull
//   bumped(vx, vz)                a wall has stopped some of it
const MOMENTUM = {
  least: 7,                 // m/s: with less than that nobody glides on (a run is 7.3); and they stand again below `ends`
  ends: 2.5,
  rub: 5, drag: .011,       // m/s² that soles take away, and more the faster you are: 20 m/s are gone after two seconds and a half
  low: .5,                  // crouched, only half of it
  uphill: .6,               // gravity is three times what it is on earth here, so that jumps are quick: uphill that would be the end of every glide after a few metres. This much of it counts there
  steer: 1.8, brake: 24,    // rad/s that the keys can turn it; m/s² when you hold against it
  most: 38,
  lift: 4.6, fastLift: 1.4, fast: 12,      // m/s that gravity would have to take from your climb at once, for the ground to lose you; less if you are faster than `fast`
  dropLift: 4, ahead: .35,                 // and when you do not climb: a dip in a hillside does not throw anybody. How far ahead the ground is looked at, in metres
};
let gliding = false, groundRise = 0, glideDust = 0;      // groundRise: how fast you climbed (or sank) along the ground in the last frame, m/s
const ownRun = { x: 0, z: 0 }, glideWish = { x: 0, z: 0 };      // what your own feet do just now, and where the keys point

// How the ground lies at a place: how much it rises for every metre to +x and to +z. (A floor, a roof, a crate: flat)
function groundSlope(x, z, feet) {
  const h = .3, at = (a, b) => rampFloorAt(a, b, feet)?.y, here = at(x, z); if (here === undefined) return { x: 0, z: 0 };
  const way = (a, b) => a === undefined ? b === undefined ? 0 : (here - b) / h : b === undefined ? (a - here) / h : (a - b) / (2 * h); return { x: way(at(x + h, z), at(x - h, z)), z: way(at(x, z + h), at(x, z - h)) };
}
function landWithMomentum(fell, how) {
  const wall = window._wallRun, more = wall ? Math.max(0, wall.speed - SPEED * DEFAULT_MOVE_MULT) : 0; if (wall) { _extVel.x = wall.tx * more; _extVel.z = wall.tz * more; }      // (down from a wall you ran along: what you had there more than a run)
  const lies = groundSlope(camera.position.x, camera.position.z, playerFeetY()), long = Math.hypot(1, lies.x, lies.z), nx = -lies.x / long, ny = 1 / long, nz = -lies.z / long;
  // everything you come with, your own run as well: how much of it goes along the ground, and how much into it
  const vx = _extVel.x + ownRun.x, vz = _extVel.z + ownRun.z, into = Math.max(.01, fell * ny - vx * nx - vz * nz), along = Math.sqrt(Math.max(0, vx * vx + fell * fell + vz * vz - into * into));
  const wins = how === 'pad' || how === 'slam' ? 0 : Math.max(0, Math.min(1, (along / into - .35) / .65)) * (1 - .22 * Math.min(1, into / 14));      // (1: along it at least as fast as into it. A pad puts you down where it was built to)
  const p = _extVel.x * nx - fell * ny + _extVel.z * nz, lx = _extVel.x - p * nx, lz = _extVel.z - p * nz, laid = Math.hypot(lx, lz), came = Math.hypot(_extVel.x, _extVel.z);
  const speed = (laid + Math.max(0, came - laid) * .7 * wins) * wins, ex = laid > .01 ? lx / laid * speed : 0, ez = laid > .01 ? lz / laid * speed : 0;      // (against a slope most of what it would cost is given back: a ramp turns you upwards, it does not stop you)
  gliding = speed >= (wall ? MOMENTUM.ends : MOMENTUM.least); groundRise = 0; if (!gliding) { _extVel.x *= .2; _extVel.z *= .2; return; }
  const k = Math.min(1, MOMENTUM.most / speed); _extVel.x = ex * k; _extVel.z = ez * k; playSoundEvent('slide', { volume: Math.min(.9, .3 + speed / 40), minGap: 250 }); glideDust = 0; dustUnderfoot(speed, 7);
}
function glideOn(dt) {
  if (!gliding) return false;
  if (slamState || playerYVel !== 0) { gliding = false; window._blastCarry = true; window._blastCarryGround = 0; return true; }      // (over an edge: in the air nothing rubs)
  const M = MOMENTUM, lies = groundSlope(camera.position.x, camera.position.z, playerFeetY()), steep = 1 + lies.x * lies.x + lies.z * lies.z, was = { ..._extVel }, before = Math.hypot(was.x, was.z);
  const pull = GRAVITY / steep * dt * (lies.x * was.x + lies.z * was.z > 0 ? M.uphill : 1); _extVel.x -= lies.x * pull; _extVel.z -= lies.z * pull;      // gravity, as much of it as runs along the slope
  let speed = Math.hypot(_extVel.x, _extVel.z); if (speed < M.ends || before < M.ends || was.x * _extVel.x + was.z * _extVel.z <= 0) { gliding = false; if (speed < M.ends) return false; _extVel.x = _extVel.z = 0; return true; }      // it has won
  let ux = _extVel.x / speed, uz = _extVel.z / speed; const wish = Math.hypot(glideWish.x, glideWish.z), towards = wish ? (ux * glideWish.x + uz * glideWish.z) / wish : 1, low = keys['ControlLeft'] || keys['ControlRight'] || keys['KeyC'] || keys['ShiftLeft'] || keys['ShiftRight'] || window._mobileCrouch;
  speed = Math.min(M.most, Math.max(0, speed - ((M.rub / Math.sqrt(steep) + M.drag * speed * speed) * (low ? M.low : 1) + (towards < -.35 ? M.brake : 0)) * dt));
  if (wish && towards > -.35) { const side = Math.sign(ux * glideWish.z - uz * glideWish.x), a = side * Math.min(M.steer * dt, Math.acos(Math.max(-1, Math.min(1, towards)))), c = Math.cos(a), s = Math.sin(a); [ux, uz] = [ux * c - uz * s, ux * s + uz * c]; }
  _extVel.x = ux * speed; _extVel.z = uz * speed; if ((glideDust += dt) > .07 && speed > 6) { glideDust = 0; dustUnderfoot(speed, 1); }
  return true;
}
function dustUnderfoot(speed, n) {
  const at = camera.position, y = playerFeetY() + .06; for (let i = 0; i < n; i++) PVP_SPECKS.add('puff', { at: { x: at.x + (Math.random() - .5) * .5, y, z: at.z + (Math.random() - .5) * .5 }, v: { x: _extVel.x * .18 + (Math.random() - .5) * 1.2, y: .5 + Math.random() * .7, z: _extVel.z * .18 + (Math.random() - .5) * 1.2 }, size: .20, color: 0xc4b9a6, alpha: Math.min(.55, .20 + speed / 60), life: .6, grow: 3.4 });
}
function followGround(dt, vx, vz) {
  const M = MOMENTUM, speed = Math.hypot(vx, vz), p = camera.position; if (slamState || playerYVel !== 0 || window._wallRun || !(speed > .5 && speed < 90)) { groundRise = 0; return; }      // (faster than that is no speed: put down somewhere else)
  const eye = window._crouchEye || PLAYER_EYE_HEIGHT, feet = p.y - eye, near = (x, z) => (rampFloorAt(x, z, feet) || rampFloorAt(x, z, feet - .8))?.y, here = near(p.x, p.z), ahead = near(p.x + vx / speed * M.ahead, p.z + vz / speed * M.ahead), climbs = here === undefined || ahead === undefined ? 0 : speed * (ahead - here) / M.ahead;
  if ((groundRise > 2.5 || gliding) && groundRise - GRAVITY * dt - climbs > (groundRise <= 2.5 ? M.dropLift : speed > M.fast ? M.fastLift : M.lift)) {
    // off the top: with what you climbed, and with what a slide had more than a run
    if (window._slideUntil) { const run = SPEED * DEFAULT_MOVE_MULT, own = Math.hypot(ownRun.x, ownRun.z), more = own > run ? 1 - run / own : 0; _extVel.x += ownRun.x * more; _extVel.z += ownRun.z * more; window._slideUntil = 0; }
    const up = Math.max(0, groundRise); slamState = { vel: up, type: 'jump' }; airTime = 0; window._blastCarry = true; window._blastCarryGround = 0; gliding = false; groundRise = 0; if (up > 4) { playEquipSound('whoosh'); dustUnderfoot(speed, 6); } return;
  }
  groundRise = climbs; if (gliding && here !== undefined && feet > here) p.y = here + eye;
}
function bumped(vx, vz) { const h = Math.hypot(_extVel.x, _extVel.z), got = h ? (vx * _extVel.x + vz * _extVel.z) / h : 0; if (h && got < h * .6) { const k = Math.min(1, h / (Math.hypot(vx, vz) || 1)); _extVel.x = vx * k; _extVel.z = vz * k; } }
