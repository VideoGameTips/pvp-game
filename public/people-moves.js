'use strict';
// How a person moves: walking, running, crouching, sliding, jumping, holding and firing a weapon, being hit. Works the same for bots,
// for the other players and for yourself from outside. The body itself is in people.js, the joints are made in makePlayerMesh (game.js).
// Angles are in radians. The legs and arms hang down, so a minus swings them forward; the chest and the head stand up, so a plus leans them forward.

// ── Holding a weapon ────────────────────────────────────────────────────────
// Both hands on it, for something long and for something short. `ready` is the carry, across the chest with the muzzle up; `aim` is what it comes up to
// when it is used: level and pointing where the eyes look. arm and sup: how the arm with the grip and the other one turn at the shoulder (x, y, z)
// and bend at the elbow. mag: where the other hand goes for a new magazine. grip: what turns the weapon straight in the hand.
// (Worked out once so that both palms touch the weapon; change one number and a hand lets go.)
const HOLDS = {
  long: {
    ready: { arm: [-0.21, -1.09, 0.20, -1.67], sup: [-0.74, 0.07, 0.75, -0.40], mag: [-1.06, 0.46, 0.91, -0.10], grip: [1.64, 0.33, -0.33] },
    aim:   { arm: [-1.19, -0.90, -0.46, -1.91], sup: [-1.76, 0.40, 0.91, -0.13], mag: [-1.16, 0.40, 0.97, -0.63], grip: [3.12, 0.71, -0.69] },
  },
  short: {
    ready: { arm: [-0.97, -1.03, -0.43, -1.27], sup: [-0.35, -0.31, 0.88, -0.09], mag: [-0.66, 0.02, 0.74, -0.09], grip: [1.70, 0.69, -0.30] },
    aim:   { arm: [-1.72, -0.74, -0.56, -0.83], sup: [-1.48, 0.34, 0.76, -0.54], mag: [-1.29, 0.24, 0.75, -0.45], grip: [2.52, 0.46, -0.80] },
  },
};
const SHOULDERS_IN = { arm: [-0.040, 0.04], sup: [0.070, 0.07] };       // and the shoulders come in and forward that much (metres): the arms are short
// Somebody stabs a back (FINISHER_MOVES.backstab): the arm with the knife goes out straight, stays in for as long as the body stands, and comes back. In seconds; arm and grip as above
const STAB_ARM = { secs: .66, out: .07, back: .24, arm: [-1.50, -0.38, 0, -0.10], grip: [1.60, 0.03, -0.38], reach: .10 };
const _gunBox = new THREE.Box3();
function holdWeapon(mesh, gun) {
  gun.updateMatrixWorld(true); _gunBox.setFromObject(gun);
  const s = _gunBox.getSize(new THREE.Vector3()); mesh._rig.hold = HOLDS[Math.max(s.x, s.y, s.z) > 0.4 && !MELEE_ITEMS.some(m => m.id === mesh._gunId) ? 'long' : 'short'];       // (a blade is held out in front)
}

// Which hands a carried thing needs. 'two': both stay on it. 'one': the other hand is free to swing (pistols, one-handed melee, most utilities).
// 'fists': nothing in either, so both swing.
const BOTH_HANDS_SECONDARIES = new Set(['shorty', 'sawed_off', 'boomstick', 'cycler', 'gatecrasher', 'asmg9', 'swap_gun', 'continuum', 'hand_cannon', 'slingshot', 'gunslinger', 'akimbo']);
function handsNeeded(id) {
  if (id === 'fists' || id === 'brass_knuckles') return 'fists';
  const w = WEAPONS.find(x => x.id === id);
  if (w) return w.slot === 'primary' || BOTH_HANDS_SECONDARIES.has(id) || /akimbo|dual/i.test(id + ' ' + (w.type || '')) ? 'two' : 'one';
  const mi = MELEE_ITEMS.findIndex(x => x.id === id), si = SUPPORT_ITEMS.findIndex(x => x.id === id);
  const model = mi >= 0 ? _baseMeleeModels[mi] : si >= 0 ? _baseSupportModels[si] : null;
  return (mi < 0 && si < 0) || (model && model._hands && !model._hands.single) ? 'two' : 'one';
}

// A shot leaves somebody's gun: a shove, and the gun stays up for a moment.
function kickCharacter(mesh, power = 1) { const r = mesh && mesh._rig; if (r) { r.kick = Math.min(1, r.kick * 0.5 + 0.8 * power); r.aimHold = 1.4; } }
// A hit lands on somebody: (dx, dz) is the way the round was travelling, `damage` sets how hard it jolts.
function flinchCharacter(mesh, damage, dx, dz) {
  const r = mesh && mesh._rig; if (!r) return;
  let l = Math.hypot(dx, dz); if (l < 1e-4) { dx = Math.random() - 0.5; dz = Math.random() - 0.5; l = Math.hypot(dx, dz) || 1; }
  const s = Math.sin(mesh.rotation.y), c = Math.cos(mesh.rotation.y);
  r.hitFz = (dx * s + dz * c) / l; r.hitFx = (dx * c - dz * s) / l;
  r.hitK = Math.min(1, Math.max(r.hitK, Math.min(1, 0.35 + damage / 70)) + 0.15 * r.hitK);
}

// ── The poses, off Andy's V2 sheets ─────────────────────────────────────────
// A stride is two steps in eight keys, for one leg and the arm on the same side; the other side is half a stride behind.
//   hip  - forward, + back        knee  how far the shin folds back        sole  the boot's pitch against the floor (+ toe down)
//   arm  - forward, + back        elbow - folds the forearm forward        air   (run) how high the hips ride when the feet are off the floor
// WALK, the sheet's trot: contact, down, passing, up, then the same on the other leg. Shorter stride, upright, easy arm swing.
const GAIT_WALK = {
  hip:   [-0.52, -0.38,  0.00,  0.22,  0.52,  0.32,  0.02, -0.28],
  knee:  [ 0.05,  0.52,  0.05,  0.03,  0.22,  0.72,  0.95,  0.95],
  sole:  [-0.26,  0.00,  0.00,  0.00,  0.30,  0.48,  0.22,  0.00],
  arm:   [ 0.52,  0.40,  0.02, -0.34, -0.52, -0.40,  0.00,  0.36],
  elbow: [-0.26, -0.30, -0.34, -0.52, -0.68, -0.56, -0.38, -0.30],
  stride: 2.6, lean: 0.09, head: 0.02,
};
// RUN, the sheet's sprint: land, pass, push off, fly (the long split), then the heel kicks up behind and the knee drives through. Thrown forward, elbows bent and pumping.
const GAIT_RUN = {
  hip:   [-0.60, -0.08,  0.50,  0.98,  0.60, -0.20, -0.95, -1.15],
  knee:  [ 0.42,  0.52,  0.28,  0.70,  1.80,  1.90,  1.35,  0.32],
  sole:  [-0.08,  0.00,  0.42,  0.62,  0.55,  0.30,  0.00, -0.24],
  arm:   [ 0.80,  0.28, -0.40, -0.78, -0.60,  0.00,  0.72,  1.08],
  elbow: [-1.40, -1.28, -1.42, -1.62, -1.60, -1.42, -1.28, -1.20],
  air:   [-0.085, -0.100, -0.040,  0.050, -0.085, -0.100, -0.040,  0.050],
  stride: 4.3, lean: 0.38, head: 0.09,
};
// CROUCH: one knee forward (shin upright, thigh level), the other down by the floor with its shin laid back, the chest a little forward.
// Going down takes 0.2 s through `lower`, and coming up takes 0.2 s back through it. The left leg leads.
const CROUCH_S = 0.2;
const CROUCH_POSES = {
  lower: { hip: [-1.00, 0.41], knee: [1.10, 0.82], sole: [0, 0.15], arm: [-0.35, -0.15], elbow: [-0.35, -0.35], torso: 0.20, head: 0.06 },
  hold:  { hip: [-1.45, 0.65], knee: [1.50, 0.92], sole: [0, 0.10], arm: [-0.60, -0.28], elbow: [-0.45, -0.45], torso: 0.27, head: 0.10 },
};
// CROUCH WALK: contact (this foot planted in front), push, passing, contact (the other foot; this leg trails), push (this leg lifts), passing.
const CROUCH_WALK = {
  hip:   [-1.20, -1.10, -0.80,  0.42, -0.20, -0.95],
  knee:  [ 1.15,  1.60,  1.75,  1.05,  1.75,  2.00],
  sole:  [ 0.00,  0.00,  0.00,  0.22,  0.35,  0.00],
  arm:   [-0.28, -0.36, -0.58, -0.80, -0.70, -0.46],
  elbow: [-0.50, -0.44, -0.44, -0.52, -0.64, -0.60],
  stride: 2.4, torso: 0.46, head: 0.12,                 // 2.4 m a loop: 0.6 s at the crouched pace of about 4 m/s
};
// SLIDE: run, lower, lean back, down on the floor (held for as long as the slide lasts), sit up, recover, stand.
// Poses at a third, two thirds and all the way in, one set going down and one coming back up.
const SLIDE_IN_S = 0.19, SLIDE_OUT_S = 0.24;
const SLIDE_FLAT = { hip: [-1.47, -1.80], knee: [0.04, 0.52], sole: [-1.30, -1.16], torso: -1.02, head: -0.36 };
const SLIDE_POSES = {
  down: [{ hip: [-0.85,  0.15], knee: [0.55, 1.20], sole: [ 0.00,  0.20], torso:  0.14, head:  0.05 },
         { hip: [-1.35, -1.20], knee: [0.22, 0.92], sole: [-0.75, -0.25], torso: -0.55, head: -0.24 }, SLIDE_FLAT],
  up:   [{ hip: [-0.88,  0.30], knee: [1.30, 1.35], sole: [ 0.00,  0.30], torso:  0.46, head:  0.12 },
         { hip: [-1.30, -1.55], knee: [0.38, 1.10], sole: [-0.80, -0.45], torso: -0.55, head: -0.18 }, SLIDE_FLAT],
};
// JUMP. Nobody goes up like a pole: one leg is in front (r.lead), and every pose has two sides, that leg's and the other one's.
//   leap  out of a run. The knee that was coming through drives up, the other leg pushes off and stays behind, the arms go against the legs; over the top both fold, and on the way down the front foot reaches for the floor
//   hop   from standing, or going backwards. Up off the toes, both knees to the chest, the arms out to the sides on the way down
// `arm` is the upper arm's swing from hanging (- is forward), `out` how far it leans out, `lift` raises the shoulder; `gun` is how both arms go up (-) and down with something that needs two hands. `land`: the knees take it.
const JUMP_POSES = {
  leap: {
    push: { hip: [-1.15,  0.85], knee: [1.45, 0.10], sole: [ 0.10, 0.95], arm: [ 0.85, -1.20], elbow: [-1.10, -1.45], out: [0.20, 0.14], lift: [0.00, 0.02], torso: 0.32, gun:  0.10 },
    rise: { hip: [-1.65,  0.88], knee: [1.45, 0.50], sole: [ 0.10, 1.25], arm: [ 0.80, -1.55], elbow: [-0.95, -1.20], out: [0.32, 0.18], lift: [0.00, 0.05], torso: 0.28, gun: -0.06 },
    apex: { hip: [-1.42,  0.62], knee: [0.95, 1.05], sole: [-0.10, 1.35], arm: [ 0.25, -1.20], elbow: [-0.80, -1.00], out: [0.62, 0.42], lift: [0.03, 0.05], torso: 0.22, gun: -0.17 },
    fall: { hip: [-0.98,  0.22], knee: [0.42, 0.72], sole: [-0.28, 0.75], arm: [-0.20, -0.60], elbow: [-0.60, -0.70], out: [1.02, 0.90], lift: [0.05, 0.05], torso: 0.13, gun: -0.12 },
    land: { hip: [-1.18,  0.10], knee: [1.45, 1.15], sole: [ 0.00, 0.50], arm: [ 0.20, -0.60], elbow: [-0.70, -0.85], out: [0.42, 0.34], lift: [0.00, 0.00], torso: 0.44, gun:  0.20 },
  },
  hop: {
    push: { hip: [-0.12,  0.06], knee: [0.14, 0.12], sole: [ 0.60, 0.65], arm: [-0.90, -0.90], elbow: [-0.95, -0.95], out: [0.24, 0.24], lift: [0.02, 0.02], torso: -0.03, gun: 0.10 },
    rise: { hip: [-0.85, -0.50], knee: [1.30, 1.10], sole: [ 0.60, 0.75], arm: [-1.30, -1.30], elbow: [-1.05, -1.05], out: [0.40, 0.40], lift: [0.05, 0.05], torso: 0.05, gun: -0.06 },
    apex: { hip: [-1.62, -1.30], knee: [1.85, 1.80], sole: [ 0.40, 0.65], arm: [-0.85, -0.85], elbow: [-0.95, -0.95], out: [0.80, 0.80], lift: [0.05, 0.05], torso: 0.26, gun: -0.17 },
    fall: { hip: [-0.55, -0.26], knee: [0.55, 0.52], sole: [ 0.18, 0.28], arm: [-0.38, -0.38], elbow: [-0.60, -0.60], out: [1.02, 1.02], lift: [0.05, 0.05], torso: 0.07, gun: -0.12 },
    land: { hip: [-1.10, -0.82], knee: [1.65, 1.58], sole: [ 0.00, 0.06], arm: [-0.45, -0.30], elbow: [-0.70, -0.70], out: [0.40, 0.40], lift: [0.00, 0.00], torso: 0.42, gun:  0.20 },
  },
};
// A zombie's arms: straight out in front, one a little higher than the other.
const ZOMBIE_REACH = [-1.42, -1.22];

const _in01 = v => v < 0 ? 0 : v > 1 ? 1 : v, _mix = (a, b, k) => a + (b - a) * k;
// A smooth loop through the keys (t: 0..1 round the stride).
function gaitKey(row, t) {
  const n = row.length, x = (t - Math.floor(t)) * n, i = Math.floor(x) % n, f = x - Math.floor(x);
  const a = row[(i + n - 1) % n], b = row[i], c = row[(i + 1) % n], d = row[(i + 2) % n];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}
const _gently = v => { const k = _in01(v); return k * k * (3 - 2 * k); };
// The pose in the air (_air) and the one of the landing (_down), for the body as it is: how fast it goes up or down, how long ago it pushed off (if it did), and how much of a leap it was.
const JUMP_PAIRS = ['hip', 'knee', 'sole', 'arm', 'elbow', 'out', 'lift'], _air = { torso: 0, gun: 0 }, _down = { torso: 0, gun: 0 }; for (const key of JUMP_PAIRS) { _air[key] = [0, 0]; _down[key] = [0, 0]; }
function jumpPoses(r) {
  const { leap, hop } = JUMP_POSES, up = r.vy >= 0, a = up ? 'rise' : 'apex', b = up ? 'apex' : 'fall', k = _gently(up ? 1 - r.vy / 7.5 : -r.vy / 8.5), off = r.pushed ? 1 - _gently((r.airAge - 0.06) / 0.13) : 0;
  const now = (P, key, i) => i === undefined ? _mix(_mix(P[a][key], P[b][key], k), P.push[key], off) : _mix(_mix(P[a][key][i], P[b][key][i], k), P.push[key][i], off);
  for (const key of ['torso', 'gun']) { _air[key] = _mix(now(hop, key), now(leap, key), r.leap); _down[key] = _mix(hop.land[key], leap.land[key], r.leap); }
  for (const key of JUMP_PAIRS) for (let i = 0; i < 2; i++) { _air[key][i] = _mix(now(hop, key, i), now(leap, key, i), r.leap); _down[key][i] = _mix(hop.land[key][i], leap.land[key][i], r.leap); }
}

// What a body remembers from one frame to the next, at rest. (makePlayerMesh starts with it, resetDeathPose goes back to it.)
const BODY_AT_REST = {
  prevX: null, prevZ: null, prevY: null, speedSmooth: 0, blend: 0, rw: 0, gaitDir: 1, fwd: 1, hipYaw: 0,      // walking: how fast, how much of a walk, of a run, which way
  crouch: 0, ck: 0, slide: 0, slideRising: false, claw: 0,
  jump: 0, jumpPeak: 0, land: 0, vy: 0, sank: 0, airAge: 0, pushed: false, lead: 0, leap: 0,               // in the air: pushed off or only fallen, which leg is in front, how much of a leap
  aim: 0, aimHold: 0, up: 0, reloadK: 0, breathe: 0, kick: 0, hitK: 0, hitT: 0, hitFx: 0, hitFz: 0,
  wallK: 0,                                                                                                  // running along a wall: how far over
};

// ── Along a wall ──
// Somebody who runs on a wall lies out sideways from it: the feet on the bricks, the head over the lane, the legs running. mesh._onWall says which wall (the way it
// faces: { nx, nz }), or nothing. The whole body hangs on one node for that (the one an emote turns), so mesh.rotation.y stays the way they look.
const WALL_LIE = 1.22, WALL_IN_S = 0.16, WALL_OUT_S = 0.20;        // 70 degrees over; there and back in so many seconds
const WALL_SIDES = [null, { nx: 1, nz: 0 }, { nx: -1, nz: 0 }, { nx: 0, nz: 1 }, { nx: 0, nz: -1 }];      // (which way the wall faces, as a number: that is what goes over the wire)
const WALL_FEET = 1.02, WALL_GAP = 0.40;                          // the feet are that high above where they would stand, so that the head stays as high as the eyes; how far the wall is from the middle of them
const _wallUp = new THREE.Vector3(0, 1, 0), _wallN = new THREE.Vector3(), _wallWay = new THREE.Vector3(), _wallLook = new THREE.Vector3(), _wallAxis = new THREE.Vector3(), _wallLie = new THREE.Quaternion(), _wallTurn = new THREE.Quaternion(), _straight = new THREE.Quaternion();
function bodyRoot(mesh) {                       // everything of the body on one node, so that it can be turned as a whole and nothing comes off
  if (!mesh._emoteRoot) {
    const root = new THREE.Group();
    for (const child of [...mesh.children]) if (child !== mesh._teamArrow) root.add(child);
    mesh.add(root); mesh._emoteRoot = root;
  }
  return mesh._emoteRoot;
}
// Turns the body over (r.wallK of the way) and says how the look goes on, seen from the body as it lies: { pitch (+ down), yaw }. vx, vz: which way it is going.
function lieOnWall(mesh, dt, vx, vz, aimPitch) {
  const r = mesh._rig, on = mesh._onWall;
  if (on && !(r.wall && r.wall.nx === on.nx && r.wall.nz === on.nz)) { const s = Math.sin(mesh.rotation.y), c = Math.cos(mesh.rotation.y); r.wall = { nx: on.nx, nz: on.nz, way: Math.sign(vz * on.nx - vx * on.nz || c * on.nx - s * on.nz) || 1 }; }      // (which way along it: the way they are going)
  r.wallK = on ? Math.min(1, r.wallK + dt / WALL_IN_S) : Math.max(0, r.wallK - dt / WALL_OUT_S);
  if (!r.wallK) { if (r.wall) { r.wall = null; mesh._emoteRoot?.position.set(0, 0, 0); mesh._emoteRoot?.quaternion.identity(); } return null; }
  const s = Math.sin(mesh.rotation.y), c = Math.cos(mesh.rotation.y), k = r.wallK * r.wallK * (3 - 2 * r.wallK), { nx, nz, way } = r.wall, root = bodyRoot(mesh);
  _wallN.set(nx * c - nz * s, 0, nx * s + nz * c);                                                           // the wall's normal and the way along it, seen from the mesh
  const tx = -nz * way, tz = nx * way; _wallWay.set(tx * c - tz * s, 0, tx * s + tz * c);
  _wallTurn.setFromAxisAngle(_wallUp, Math.atan2(_wallWay.x, _wallWay.z)); _wallLie.setFromAxisAngle(_wallAxis.crossVectors(_wallUp, _wallN), WALL_LIE).multiply(_wallTurn);
  root.quaternion.copy(_straight).slerp(_wallLie, k); root.position.copy(_wallN).multiplyScalar(-WALL_GAP * k); root.position.y = WALL_FEET * k;
  _wallLook.set(0, -Math.sin(aimPitch), Math.cos(aimPitch)).applyQuaternion(_wallTurn.copy(root.quaternion).invert());
  return { k, side: Math.sign(_wallAxis.dot(_wallWay)), pitch: Math.atan2(-_wallLook.y, Math.hypot(_wallLook.x, _wallLook.z)), yaw: Math.atan2(_wallLook.x, _wallLook.z) };
}
// Where a bullet meets somebody: the middle of the head or of the chest, where the body was drawn last (crouched, sliding, lying along a wall).
function bodySpot(mesh, head, out) {
  const r = mesh._rig || {}, k = mesh._bodyScale || 1, s = Math.sin(mesh.rotation.y), c = Math.cos(mesh.rotation.y);
  const x = (head ? r.hitHeadX : r.hitBodyX) || 0, up = head ? r.hitHeadOff ?? 1.65 : r.hitBodyOff ?? 1, z = (head ? r.hitHeadZ : r.hitBodyZ) || 0;
  return out.set(mesh.position.x + (c * x + s * z) * k, mesh.position.y + up * k, mesh.position.z + (c * z - s * x) * k);
}

// How somebody stood in a replay. All it kept is how high their eyes were, less the height of a standing body: so they were in the air, on the floor, or lower than that (crouched, sliding).
function stanceAt(x, feetY, z) {
  const floor = botGroundYAt(x, z, Math.max(0, feetY), 0.9, 2.4), low = floor - feetY > 1.05 ? 0 : _in01((floor - feetY) / 0.95);
  return { y: floor - feetY > 1.05 ? feetY : Math.max(floor, feetY), crouch: low, slide: low > 0.78 ? 1 : 0, jump: Math.abs(feetY - floor) > 1.05 || feetY - floor > 0.15 ? 1 : 0 };
}

// Which people move their limbs this frame: everybody near and in front of you does; somebody far off, or behind you, every third frame.
// Gives the time since they last did, or 0 for not now. (Where they stand is not decided here, so nobody jumps.)
const _toThem = new THREE.Vector3(), _ahead = new THREE.Vector3();
let _personTurn = 0;
function limbTime(mesh, dt) {
  if (mesh._ice?.block) return 0;                                                          // (in a block of ice nobody moves: ice.js)
  mesh._limbDt = (mesh._limbDt || 0) + dt; mesh._limbTurn ??= _personTurn++ % 3;
  _toThem.subVectors(mesh.position, camera.position); const far = _toThem.length();
  gunFromAfar(mesh, far > (mesh._gun?._isFar ? FAR_GUN_FROM - 3 : FAR_GUN_FROM));
  const often = far < 10 || (far < 45 && _toThem.dot(camera.getWorldDirection(_ahead)) > 0);
  if (!often && (mesh._limbTurn = (mesh._limbTurn + 1) % 3)) return 0;
  const t = mesh._limbDt; mesh._limbDt = 0; return t;
}
// A bot makes up its mind in an instant; its body takes a moment to come round (half a turn in about a third of a second).
function turnBody(mesh, dt) {
  if (mesh._turnTo === undefined || mesh._ragdoll || mesh._finisher || mesh._ice?.block) return;
  const d = mesh._turnTo - mesh.rotation.y, left = Math.atan2(Math.sin(d), Math.cos(d)), most = Math.min(14, Math.abs(left) * 12 + 2) * dt;
  mesh.rotation.y += Math.max(-most, Math.min(most, left));
}
// A zombie's claw: the arms go up while it winds up (the 0.32 s before it lands) and come down hard after. -1 is up, + is down.
function zombieClaw(mesh, bot, now) { mesh._rig.claw = bot._windup ? -Math.min(1, Math.max(0, 1 - (bot._windup - now) / 320)) : Math.max(0, 1 - (now - (bot.lastAtk || 0)) / 300); }

// dt in seconds; crouch, slide, jump 0..1; aimPitch where they look (+ down); reloadT 0..1 through a reload, -1 when not reloading.
function animateCharacterMesh(mesh, dt, crouchTo = 0, slideTo = 0, jumpTo = 0, aimPitch = 0, reloadT = -1) {
  const r = mesh && mesh._rig; if (!r) return;
  const ease = (key, to, rate) => (r[key] += (to - r[key]) * Math.min(1, dt * rate)), { torso, head, neck, armL, armR } = r;

  // ── How fast, and which way ──
  const at = mesh.position, dx = r.prevX === null ? 0 : at.x - r.prevX, dz = r.prevX === null ? 0 : at.z - r.prevZ, dist = Math.sqrt(dx * dx + dz * dz);
  r.prevX = at.x; r.prevZ = at.z;
  const speed = ease('speedSmooth', dt > 0 ? dist / dt : 0, 12), moving = speed > 0.6, run = _in01((speed - 3.5) / 7.5);
  const rw = ease('rw', _in01((speed - 4.2) / 2.2), 8);                                  // a trot up to about 4 m/s, a sprint from 6.5 (the ordinary pace in a match is 7.3)
  const wall = mesh._onWall || r.wall ? lieOnWall(mesh, dt, dx, dz, aimPitch) : null, off = wall ? 1 - wall.k : 1;      // (off: how little of them is on a wall)
  const s = Math.sin(mesh.rotation.y), c = Math.cos(mesh.rotation.y), along = wall ? 1 : dist > 0 ? (dx * s + dz * c) / dist : 0;
  if (Math.abs(along) > 0.35) r.gaitDir = along > 0 ? 1 : -1;                            // (going backwards the legs run backwards; a sidestep keeps whichever it was)
  // The legs turn over by distance, so the feet do not skate, and the hips turn towards where the body is going.
  r.phase += (wall ? Math.min(dist, 9 * dt) : dist * (1 - r.jump)) * (Math.PI * 2 / _mix(_mix(GAIT_WALK.stride, GAIT_RUN.stride, rw), CROUCH_WALK.stride, r.ck)) * r.gaitStride * r.gaitDir;
  ease('fwd', r.gaitDir > 0 ? 1 : 0, 6);                                                 // (backing away, nobody throws their chest forward)
  const aside = !wall && moving && dist > 0 ? Math.atan2((dx * c - dz * s) * r.gaitDir, (dx * s + dz * c) * r.gaitDir) : 0;
  ease('hipYaw', Math.max(-1, Math.min(1, aside)), 9);
  if (!moving) { r.gaitDir = 1; r.phase += (Math.round(r.phase / Math.PI) * Math.PI - r.phase) * Math.min(1, dt * 8); }
  const blend = ease('blend', moving ? 1 : 0, 6), stride = (r.phase + r.gaitOffset) / (Math.PI * 2), swing = 0.5 + 0.5 * r.gaitAmp;

  // ── Crouch, slide, jump, landing: how far into each ──
  const base = crouchTo || 0, low = r.tacticalAdvance && r.holdsGun;
  const crouch = ease('crouch', Math.max(base, low ? (moving ? 0.42 + run * 0.12 : 0.24) : moving ? 0.26 + run * 0.14 : 0.10), 8);
  if (slideTo !== r.slide) { r.slideRising = slideTo > r.slide; r.slide = r.slideRising ? Math.min(slideTo, r.slide + dt / SLIDE_IN_S) : Math.max(slideTo, r.slide - dt / SLIDE_OUT_S); }
  const ckTo = _in01(base / 0.58), ck = r.ck = ckTo > r.ck ? Math.min(ckTo, r.ck + dt / CROUCH_S) : Math.max(ckTo, r.ck - dt / CROUCH_S);
  const climbs = dt > 0 && r.prevY !== null ? Math.max(-14, Math.min(14, (at.y - r.prevY) / dt)) : 0, inAir = _in01(jumpTo || 0) * off; r.prevY = at.y;
  // Off the floor, or once more in the air (a second jump, a hop on the spot where they landed): the leg that was coming through goes in front; from standing they take turns.
  if (inAir > 0.5 && (r.airAge === 0 || climbs > 4 && climbs - r.vy > 6 && r.airAge > 0.1)) {
    r.pushed = climbs > 2.5; r.lead = r.airAge > 0 || !moving ? 1 - r.lead : stride - Math.floor(stride) >= 0.5 ? 0 : 1; r.airAge = r.sank = 0; if (r.pushed) r.vy = climbs;
  }
  ease('vy', climbs, 14); ease('leap', _in01((speed - 1.5) / 3) * r.fwd, r.jump > 0.05 ? 2 : 30);
  r.airAge = inAir > 0.5 ? r.airAge + dt : r.jump > 0.05 ? r.airAge : 0; r.sank = Math.min(r.sank, r.vy);
  const sl = _in01(r.slide), jumpIn = inAir * (r.pushed ? 1 : _in01(r.airAge / 0.22)), jump = ease('jump', jumpIn, 22), jj = jump * (1 - r.slide * 0.35);      // (off a kerb nobody throws their arms about: a fall takes its time to show)
  if (jumpIn > r.jumpPeak) r.jumpPeak = jumpIn;
  if (wall) r.jumpPeak = 0;                                                               // (stepping onto a wall is no landing)
  if (jump > 0.97) r.phase = r.lead * Math.PI - r.gaitOffset;                             // (nothing is to be seen of the stride now: they will run on from the foot that comes down first)
  if (jumpIn < 0.06) {                                                                    // (a longer drop lands harder)
    if (r.jumpPeak > 0.12) r.land = r.jumpPeak * Math.max(0.35, Math.min(1, -r.sank / 12));
    r.jumpPeak = 0;
  }
  r.land = Math.max(0, r.land - dt * (3.4 + 1.4 * r.blend));
  const landing = _in01(r.land * 1.5) * (1 - jump) * (1 - sl), side = i => i === r.lead ? 0 : 1; if (jj > 0 || landing > 0) jumpPoses(r);
  const slideAt = Math.max(1, Math.min(3, sl * 3)), slideI = Math.min(1, Math.floor(slideAt) - 1), slideF = slideAt - 1 - slideI, slideSet = SLIDE_POSES[r.slideRising ? 'down' : 'up'];
  const sw = _in01(sl * 3) * (1 - jump), slideKey = (key, i) => { const a = slideSet[slideI][key], b = slideSet[slideI + 1][key]; return i === undefined ? _mix(a, b, slideF) : _mix(a[i], b[i], slideF); };
  const crouched = _in01(ck * 2 - 1), crc = _in01(ck * 2) * (1 - _in01(sl * 3)), crouchKey = (key, i) => {
    const a = CROUCH_POSES.lower[key], b = CROUCH_POSES.hold[key];
    return i === undefined ? _mix(_mix(a, b, crouched), CROUCH_WALK[key], blend) : _mix(_mix(a[i], b[i], crouched), blend > 0.001 ? gaitKey(CROUCH_WALK[key], stride + i * 0.5) : 0, blend);
  };
  // Side `i` (0 left, 1 right) of a pose: the walk, then the crouch, the slide, the landing and the air over it, each as far as it has come.
  const limb = (key, i, walk, slide) => {
    let v = walk;
    if (crc > 0) v = _mix(v, crouchKey(key, i), crc);
    if (sw > 0) v = _mix(v, slide, sw);
    if (landing > 0) v = _mix(v, _down[key][side(i)], landing);
    return jj > 0 ? _mix(v, _air[key][side(i)], jj) : v;
  };
  const gait = (key, i) => blend > 0.001 ? _mix(gaitKey(GAIT_WALK[key], stride + i * 0.5), gaitKey(GAIT_RUN[key], stride + i * 0.5), rw) * blend : 0;

  // ── Aiming, reloading, breathing ──
  const aim = ease('aim', Math.max(-0.95, Math.min(0.95, (wall ? wall.pitch : aimPitch) || 0)), 10);
  r.aimHold = Math.max(0, r.aimHold - dt);
  const rk = ease('reloadK', reloadT >= 0 ? Math.min(1, 1.6 * Math.sin(Math.PI * Math.min(1, reloadT))) : 0, 14);      // (there quickly, stays while the magazine is changed, back quickly)
  r.breathe += dt * (1.05 + run * 0.9);
  const idle = (1 - blend) * (1 - sl), br = Math.sin(r.breathe) * idle;

  // ── Chest and head ──
  const w = Math.max(crouch, ck, sl), gw = blend * (1 - ck) * (1 - sl) * (1 - jump);
  let tx = _mix(w * (0.22 + run * 0.16 + (low ? 0.04 : 0)) * (1 - ck), _mix(GAIT_WALK.lean, GAIT_RUN.lean, rw) * (0.15 + 0.85 * r.fwd) * r.gaitLean, gw);      // a trot is nearly upright, a sprint is thrown forward
  let hx = _mix(w * _mix(_mix(-0.12, -0.10, ck), 0.02, sl), _mix(GAIT_WALK.head, GAIT_RUN.head, rw), gw), tz = 0, ty = 0, hy = 0, hz = 0, arms = 0, joltL = 0, joltR = 0;
  if (crc > 0 && jump < 1) { tx = _mix(tx, crouchKey('torso'), crc * (1 - jump)); hx = _mix(hx, crouchKey('head'), crc * (1 - jump)); }
  if (sw > 0) { tx = _mix(tx, slideKey('torso'), sw); hx = _mix(hx, slideKey('head'), sw); }          // a slide lays the chest back; the eyes stay on the way ahead
  if (landing > 0) tx = _mix(tx, _down.torso, landing);
  if (jj > 0) tx = _mix(tx, _air.torso, jj);
  tx += aim * 0.26 + rk * 0.10 + (r.holdsGun ? idle * 0.06 * (1 - sl) * (1 - ck) * (1 - jump) : 0);
  hx = Math.max(-1, Math.min(1, hx + aim * 0.62 * (1 - sw * 0.35)));
  if (r.kick > 0.003) {                                                                                // every shot is felt: the chest rocks back, the muzzle climbs
    const k = Math.min(1, r.kick); tx -= 0.10 * k; hx -= 0.05 * k; tz += 0.025 * k * Math.sin((r.hitT += dt) * 60); arms -= 0.10 * k; r.kick *= Math.exp(-dt * 13);
  } else r.kick = 0;
  if (r.hitK > 0.003) {                                                                                // hit: shoved the way the round was going, the head snaps, the weapon wobbles
    const e = Math.min(1, r.hitK), t = r.hitT += dt, sh = Math.sin(t * 52 + r.gaitOffset), sh2 = Math.sin(t * 37 + 1.7);
    tx += 0.30 * e * r.hitFz + 0.035 * e * sh; tz += -0.22 * e * r.hitFx + 0.04 * e * sh2; ty = 0.05 * e * sh2;
    hx += 0.45 * e * r.hitFz + 0.06 * e * sh2; hy = 0.10 * e * sh; hz = -0.12 * e * r.hitFx;
    joltL = 0.18 * e * Math.sin(t * 44 + 1); joltR = 0.18 * e * Math.sin(t * 41 + 2.4); r.hitK *= Math.exp(-dt * 7);
  } else if (r.hitK) r.hitK = r.hitT = 0;
  if (r.zombie) { tz += Math.sin(stride * Math.PI * 2) * 0.08 * blend * (1 - rw); hz += r.gaitOffset > Math.PI ? 0.16 : -0.16; tx += 0.10 * rw; }       // a dead one rolls from side to side with its head on one shoulder, and a fast one throws itself forward
  if (wall) { const turn = Math.max(-1, Math.min(1, wall.yaw)); ty += turn * 0.55; hy += turn * 0.45; hz -= wall.side * wall.k * 0.50; }                        // (lying sideways, the chest and the head turn to where they look, and the head stays half upright)
  torso.rotation.set(tx, ty, tz); head.rotation.set(hx, hy, hz); r.pelvis.rotation.set(0, 0, 0);
  torso.scale.set(1 + br * 0.016, 1 + br * 0.011, 1 + br * 0.028);                                     // (a ribcage expands up and forward, not sideways)

  // ── Legs ──
  let plant = Infinity;
  for (let i = 0; i < 2; i++) {
    const S = i ? 'R' : 'L', leg = r['leg' + S];
    const drag = r.zombie && !i ? _mix(0.4, 1, rw) : 1;                                                // (a slow zombie drags one leg)
    const hip = limb('hip', i, drag * gait('hip', i) * (0.5 + 0.5 * r.gaitAmp * (i ? r.gaitAsym : 1)), sw > 0 ? slideKey('hip', i) : 0);
    const knee = limb('knee', i, drag * gait('knee', i), sw > 0 ? slideKey('knee', i) : 0), sole = limb('sole', i, gait('sole', i), sw > 0 ? slideKey('sole', i) : 0);
    leg.rotation.order = 'YXZ'; leg.rotation.set(hip, r.hipYaw * blend * (1 - sw) * (1 - jj * (1 - r.leap)), 0);              // (a leap goes the way they are going, also to the side)
    r['knee' + S].rotation.x = knee; r['foot' + S].rotation.x = sole - hip - knee;                     // (the ankle is local: the boot's pitch on the floor is the whole chain)
    // Where this foot's lowest corner is with the hips at their standing height: the boot's toe or heel, or the bottom of the box leg.
    const B = BODY, sn = Math.sin(sole), kneeY = B.hip - B.thigh * Math.cos(hip), shin = hip + knee, bootLow = -B.bootH * Math.cos(sole);
    plant = Math.min(plant, kneeY - B.shin * Math.cos(shin) + Math.min(bootLow - (B.bootZ + B.bootD / 2) * sn, bootLow - (B.bootZ - B.bootD / 2) * sn),
      kneeY + Math.min(0, -B.knee * Math.cos(shin)) - r.legHalf * Math.abs(Math.sin(shin)));
  }

  // ── Arms ──
  // Something that needs two hands keeps both on it. Something held in one leaves the other free to swing, go up in a jump and balance a slide.
  const carry = r.holdsGun ? r.carry || 'two' : 'none', using = Math.max(rk, _in01(r.aimHold * 2.5)), up = ease('up', r.holdsGun && r.aimHold > 0 ? 1 - rk : 0, 16);
  let liftL = 0, liftR = 0, inL = 0, inR = 0, thrust = 0;
  const free = (arm, elbow, i, mix) => {
    const out = i ? 1 : -1, a = limb('arm', i, gait('arm', i) * swing, i ? -0.62 : gait('arm', i) * swing), e = limb('elbow', i, gait('elbow', i), i ? -0.95 : gait('elbow', i));
    let z = _mix(out * (0.04 + 0.08 * rw) * blend, out * 0.14, crc);
    if (i) z = _mix(z, 1.12, sw);                                                                      // (sliding, that arm comes up and out for balance; the other hand is on the floor)
    z = _mix(_mix(z, out * _down.out[side(i)], landing), out * _air.out[side(i)], jj);
    arm.rotation.set(_mix(arm.rotation.x, a, mix), arm.rotation.y * (1 - mix), _mix(arm.rotation.z, z, mix)); elbow.rotation.set(_mix(elbow.rotation.x, e, mix), 0, 0);
    return _air.lift[side(i)] * jj * mix;
  };
  if (r.zombie) {                                                                                      // arms out in front, swaying, the hands hanging a little
    const claw = r.claw < 0 ? r.claw * 0.95 : r.claw * 0.75, slow = Math.sin(r.breathe * 1.7 + r.gaitOffset), shake = Math.sin(stride * Math.PI * 4) * 0.10 * blend;
    armL.rotation.set(ZOMBIE_REACH[0] + slow * 0.07 + shake + aim * 0.5 + joltL + claw, 0, 0.10); armR.rotation.set(ZOMBIE_REACH[1] - slow * 0.09 - shake + aim * 0.5 + joltR + claw, 0, -0.10);
    r.elbowL.rotation.set(-0.10 + slow * 0.05, 0, 0); r.elbowR.rotation.set(-0.22 - slow * 0.05, 0, 0);
  } else if (carry === 'none' || carry === 'fists') { liftL = free(armL, r.elbowL, 0, 1); liftR = free(armR, r.elbowR, 1, 1); }
  else {
    // Turning both arms by the same angle keeps both hands where they are on the weapon: that is how it follows the eyes, the stride and the kick.
    const H = r.hold || HOLDS.long, A = H.ready, Z = H.aim, k = (key, j) => _mix(A[key][j], Z[key][j], up), sup = j => _mix(k('sup', j), k('mag', j), rk);
    arms += aim * _mix(0.55, 1, up) - Math.sin(stride * Math.PI * 2 + Math.PI) * 0.06 * blend * (1 - up) * (1 - w) * (1 - jump) + (_air.gun * jj + _down.gun * landing) * (1 - up * 0.75);      // (it floats up in the air and drops when they land)
    armR.rotation.set(k('arm', 0) + arms + joltR, k('arm', 1), k('arm', 2)); r.elbowR.rotation.set(k('arm', 3), 0, 0);
    armL.rotation.set(sup(0) + arms + joltL, sup(1), sup(2)); r.elbowL.rotation.set(sup(3), 0, 0);
    r.gripR.rotation.set(k('grip', 0), k('grip', 1), k('grip', 2)); inL = inR = 1;
    if (r.stab > 0) {
      const S = STAB_ARM, n = Math.min(_in01((S.secs - r.stab) / S.out), _in01(r.stab / S.back)), to = (o, [x, y, z]) => o.rotation.set(_mix(o.rotation.x, x, n), _mix(o.rotation.y, y, n), _mix(o.rotation.z, z, n));
      to(armR, S.arm); to(r.gripR, S.grip); r.elbowR.rotation.x = _mix(r.elbowR.rotation.x, S.arm[3], n); thrust = n * S.reach; r.stab -= dt;
    }
    if (carry === 'one') {
      const mix = Math.max(blend * (1 - ck), jj, landing, crc) * (1 - rk);
      liftL = free(armL, r.elbowL, 0, mix); inL -= mix;
      armR.rotation.x += gait('arm', 1) * 0.45 * (1 - ck) * (1 - sl) * (1 - jj) * (1 - using);
    }
  }

  // ── How high the hips ride: down until the lower foot stands on the floor, which is also where the bob of a walk comes from ──
  // A sprint leaves the floor between steps, and in a slide the hips rest on it by their thighs.
  plant = -plant; const ground = _mix(plant, Math.max(plant, BODY.thighD / 2 + 0.002 - BODY.hip), sl), flight = gw * rw > 0 ? Math.max(ground, gaitKey(GAIT_RUN.air, stride)) : ground;
  const bob = _mix(ground, flight, gw * rw) * (1 - jump * 0.9) - 0.035 * jump + br * 0.005;
  // A lean carries the head, the neck and the arms with the chest. The bullet spheres go where the head and the chest are drawn.
  const lean = tx * Math.max(ck, sl, blend * (1 - ck) * (1 - sl), landing) * (1 - jump) + _air.torso * jj, cos = Math.cos(lean), sin = Math.sin(lean), waist = BODY.waist, leant = y => waist + (y - waist) * cos + bob;
  neck.rotation.x = aim * 0.18 + lean;
  r.hitHeadOff = leant(BODY.headY); r.hitHeadZ = (BODY.headY - waist) * sin;
  r.hitBodyOff = leant(1.02); r.hitBodyZ = (1.02 - waist) * sin; r.hitHeadX = r.hitBodyX = 0;
  if (wall) for (const part of ['Head', 'Body']) { _wallLook.set(0, r[`hit${part}Off`], r[`hit${part}Z`]).applyQuaternion(mesh._emoteRoot.quaternion).add(mesh._emoteRoot.position); r[`hit${part}X`] = _wallLook.x; r[`hit${part}Off`] = _wallLook.y; r[`hit${part}Z`] = _wallLook.z; }
  // Everything on the body moves with it, so whatever is added later (an arrow, a crown) is picked up on the way.
  for (const list of mesh._emoteRoot ? [mesh._emoteRoot.children, mesh.children] : [mesh.children]) for (const child of list) {
    if (child.isSprite || child === mesh._emoteRoot) continue;
    if (child._baseY === undefined) { child._baseY = child.position.y; child._stanceBaseZ = child.position.z; }
    const upper = child === torso || child === head || child === neck || child === armL || child === armR;
    child.position.y = upper ? leant(child._baseY) : child._baseY + bob;
    if (upper) child.position.z = child._stanceBaseZ + (child._baseY - waist) * sin;
  }
  armL.position.y += liftL; armR.position.y += liftR;
  armL.position.x = -BODY.shoulderHalf + SHOULDERS_IN.sup[0] * inL; armL.position.z += SHOULDERS_IN.sup[1] * inL;
  armR.position.x = BODY.shoulderHalf + SHOULDERS_IN.arm[0] * inR; armR.position.z += SHOULDERS_IN.arm[1] * inR + thrust;
  const headUp = sl * (1 - jump);
  if (headUp > 0.001) clearSlideHead(r, headUp);
  if (sl > 0.4) slideHand(r, _in01((sl - 0.4) / 0.6) * (1 - jump) * (r.holdsGun && carry !== 'fists' ? 1 - rk : 1));
  if (sl > 0.75 && moving && mesh.visible && dt > 0 && (r.fxT = (r.fxT || 0) + dt) > 0.045) {          // dust off the heels and sparks off the hand
    r.fxT = 0; mesh.updateMatrixWorld(true);
    const p = new THREE.Vector3(), vx = dx / dt, vz = dz / dt;
    r.footL.getWorldPosition(p); p.y = at.y; emitSlideFx(p, false, vx, vz);
    r.handL.getWorldPosition(p); p.y = at.y; emitSlideFx(p, false, vx, vz); emitSlideFx(p, true, vx, vz); emitSlideFx(p, true, vx, vz);
  }
}

// The hand on the floor behind a slide: the arm swings back just far enough for its end to touch the ground from wherever the shoulder is.
// An armed body keeps the gun in its firing hand and puts the other one down (and takes it back to change a magazine).
function slideHand(r, k) {
  if (!(k > 0.001)) return;
  const out = 0.34, floor = (r.armL.position.y - 0.035) / ((BODY.upperArm + r.foreReach) * Math.cos(out));
  r.armL.rotation.x = _mix(r.armL.rotation.x, floor < 1 ? Math.acos(Math.max(0, floor)) : 0.3, k);
  r.armL.rotation.z = _mix(r.armL.rotation.z, -out, k); r.elbowL.rotation.x = _mix(r.elbowL.rotation.x, 0, k);
}
// Lying back in a slide, the head would sit inside the chest: it is pushed out along the chest until only the chin rests in the collar.
const _chestUp = new THREE.Vector3(), _upInHead = new THREE.Vector3(), _headBack = new THREE.Quaternion();
function clearSlideHead(r, weight) {
  const { head, torso, neck } = r, axis = _upInHead.copy(_chestUp.set(0, 1, 0).applyQuaternion(torso.quaternion)).applyQuaternion(_headBack.copy(head.quaternion).invert());
  const corner = axis.y * r.headUp - (Math.abs(axis.x) + Math.abs(axis.y) + Math.abs(axis.z)) * r.headHalf;      // the corner of the skull nearest the chest
  const by = -(_chestUp.dot(head.position) - _chestUp.dot(torso.position) + corner - r.chestTop * torso.scale.y) - 0.075;
  if (by <= 0) return;
  head.position.addScaledVector(_chestUp, by * Math.min(1, weight * 2)); neck.position.addScaledVector(_chestUp, by * Math.min(1, weight * 2));
  r.hitHeadOff = head.position.y; r.hitHeadZ = head.position.z;                                        // (the bullet sphere goes where the skull is drawn)
}
// What a slide throws up: dust off the heels and sparks off the hand on the floor.
function emitSlideFx(at, spark, vx, vz) {
  const r = () => Math.random() - 0.5, back = spark ? -0.35 : -0.12, wild = spark ? 2.2 : 0.5;
  PVP_SPECKS.add(spark ? 'chip' : 'puff', { at: { x: at.x + r() * 0.14, y: at.y + 0.04, z: at.z + r() * 0.14 },
    v: { x: vx * back + r() * wild, y: spark ? 0.8 + Math.random() * 1.8 : 0.25 + Math.random() * 0.35, z: vz * back + r() * wild },
    ...(spark ? { size: 0.010, streak: 0.03, color: Math.random() < 0.5 ? 0xffd27a : 0xff9a3c, life: 0.18 + Math.random() * 0.14, fall: 9, glow: true }
      : { size: 0.038 + Math.random() * 0.032, color: 0xc9cede, alpha: 0.4, life: 0.42 + Math.random() * 0.2, grow: 2.5 }) });
}
