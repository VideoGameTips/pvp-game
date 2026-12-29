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
    // off the top, with what you climbed. (A slide goes on in the air: nothing of its speed is lost)
    const slides = !!window._slideUntil;
    const up = Math.max(0, groundRise); slamState = { vel: up, type: 'jump', slides }; airTime = 0; window._blastCarry = !slides; window._blastCarryGround = 0; gliding = false; groundRise = 0; if (up > 4) { playEquipSound('whoosh'); dustUnderfoot(speed, 6); } return;
  }
  groundRise = climbs; if (gliding && here !== undefined && feet > here) p.y = here + eye;
}
function bumped(vx, vz) { const h = Math.hypot(_extVel.x, _extVel.z), got = h ? (vx * _extVel.x + vz * _extVel.z) / h : 0; if (h && got < h * .6) { const k = Math.min(1, h / (Math.hypot(vx, vz) || 1)); _extVel.x = vx * k; _extVel.z = vz * k; } }

// ── 🛝 A slide is not over before it is over ──
// Once begun it lasts as long as it lasts (SLIDE_MS), and only a jump ends it. What is no higher than a step you slide up on. Off an edge you stay in it: in the air its time stands still (updateMovement), and down on the ground it goes on (touchDown).
// Along anything higher you go with all your speed, round the nearer end of it, or to the side where your keys point, and then on, the way you were going. Out of a dead end you come sliding back.
const slideGoes = { x: 0, z: 0, side: null, way: { x: 0, z: 0 }, from: { x: 0, z: 0 }, want: 0 };      // the way it goes just now. side: along what is in the way, as long as something is. way: where it was to go; from, want: where the last frame began, and how far it was to go
const slideHeading = () => slideGoes.side || window._slideDir;                                        // (along a wall, not into it)
function slideOn(way, dist) {
  const p = camera.position, G = slideGoes; if (!(dist > 0) || thornRooted()) { G.want = 0; return; }
  const n = Math.min(120, Math.ceil(dist / MAX_MOVE_STEP)), d = dist / n, step = (c, enough) => { const { x, y, z } = p; p.x += c.x * d; p.z += c.z * d; resolveWallCollisions(); if ((p.x - x) * c.x + (p.z - z) * c.z > d * enough) return true; p.set(x, y, z); return false; };
  if (Math.abs(way.x - G.way.x) + Math.abs(way.z - G.way.z) > 1e-6) { G.side = null; G.want = 0; G.way.x = way.x; G.way.z = way.z; }      // (another slide, or out of a portal: what was in the way is behind you)
  let held = G.want > .02 && Math.hypot(p.x - G.from.x, p.z - G.from.z) < G.want * .4;      // (what it tried last came to nothing, whatever the reason: so not that again)
  G.from.x = p.x; G.from.z = p.z; G.want = dist;
  for (let i = 0; i < n; i++) {
    if (G.side && wayOpen(way, .6)) G.side = null;
    if (!G.side && !held && step(way, .85)) { G.x = way.x; G.z = way.z; continue; }
    if (G.side && !held && step(G.side, .6)) { G.x = G.side.x; G.z = G.side.z; continue; }
    const c = held && turnFrom(G.side || way, G) || turnFrom(G.side || way, null); held = false; if (!c) return;
    if (c.x * way.x + c.z * way.z < -.8) { way.set(c.x, 0, c.z); window._slideDir.copy(way); G.way.x = c.x; G.way.z = c.z; G.side = null; } else G.side = c;      // (nearly the way you came: that is the way now)
    step(c, .4); G.x = c.x; G.z = c.z;
  }
}
// Can you go that way for so many metres from here? (Slipping round a corner counts, being pushed aside does not.)
function wayOpen(c, far) {
  const p = camera.position, { x, y, z } = p, n = Math.ceil(far / .2); for (let i = 0; i < n; i++) { p.x += c.x * far / n; p.z += c.z * far / n; resolveWallCollisions(); }
  const got = (p.x - x) * c.x + (p.z - z) * c.z; p.set(x, y, z); return got > far * .9;
}
// Going `head` you are stopped. The walls run with the map, or (somebody's own bricks) anyhow: which way along them loses the least? Dead against one there are two: where the keys point; else where its end is nearer; else where you look; else where there is more room.
function turnFrom(head, not) {
  const p = camera.position, { x, y, z } = p, ok = c => wayOpen(c, .25) && !(not && c.x * not.x + c.z * not.z > .9), of = c => c.x * head.x + c.z * head.z, V = (x, z) => ({ x, z });
  p.x += head.x * .3; p.z += head.z * .3; resolveWallCollisions(); const dx = p.x - x, dz = p.z - z, along = Math.hypot(dx, dz); p.set(x, y, z);
  let list = [V(1, 0), V(-1, 0), V(0, 1), V(0, -1)]; if (along > .05) list.push(V(dx / along, dz / along)); list = list.filter(ok);
  if (!list.some(c => of(c) > -.19)) list.push(...[V(-head.z, head.x), V(head.z, -head.x)].filter(ok));
  const floor = MAP_VOID[activeMapName] ? list.filter(c => getGroundEyeY(x + c.x * 1.6, z + c.z * 1.6) > -100) : list; if (floor.length) list = floor;      // (where the map has an edge: not over it, if there is another way)
  list.sort((a, b) => of(b) - of(a)); if (!list.length || of(list[0]) > .12) return list[0] || null;
  const two = list.filter(c => of(c) > -.19); if (two.length < 2) return list[0];
  const keysTo = c => glideWish.x * c.x + glideWish.z * c.z, looksTo = c => -Math.sin(euler.y) * c.x - Math.cos(euler.y) * c.z, [a, b] = two; if (Math.abs(keysTo(a) - keysTo(b)) > .7) return keysTo(a) > keysTo(b) ? a : b;
  const round = c => { let far = 99, room = 0; for (let s = .3; s < 6; s += .3) { p.set(x + c.x * s, y, z + c.z * s); const px = p.x, pz = p.z; resolveWallCollisions(); if (Math.hypot(p.x - px, p.z - pz) > .05) break; room = s; if (wayOpen(head, .4)) { far = s; break; } } p.set(x, y, z); return { far, room }; }, A = round(a), B = round(b);
  if (A.far !== B.far) return A.far < B.far ? a : b; if (Math.abs(looksTo(a) - looksTo(b)) > .16) return looksTo(a) > looksTo(b) ? a : b; return B.room > A.room ? b : a;
}
// A jump in the air ends it as well: what it had more than a run goes with you.
function leaveSlide() {
  const run = SPEED * DEFAULT_MOVE_MULT, own = Math.hypot(ownRun.x, ownRun.z), more = own > run ? 1 - run / own : 0; _extVel.x += ownRun.x * more; _extVel.z += ownRun.z * more; window._slideUntil = 0; window._blastCarry = true; window._blastCarryGround = 0;
}
