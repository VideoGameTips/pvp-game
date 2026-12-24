// 🕺 THE EMOTES: how each one moves (which there are, and the keys for them, is EMOTES in game.js).
//
//   emotePose(mesh, def, seconds)   puts a body into the emote `def`, `seconds` after it began; restoreEmotePose(mesh) in game.js takes it out again
//
// A pack of its own (packs.js): fetched when somebody opens the wheel, when somebody else begins one, and with the finishers, some of which dance.

// 🕺 TAKE THE L, from Andy's "Emote Analysis" sheet: one hand makes the L at the forehead the whole time, the other arm stays bent across
// the chest, and the legs take turns kicking out, one second for both. It is ONE continuous swing, never holding a pose: as one leg comes
// down the other is already on its way up. The body rises with each kick and gives at the knees between them, and the upper body tips away
// from the kicking leg. The first half kicks the leg on the screen's left (armL / legL), the second half the other.
const TAKE_L = {
  up:     [-1.92,  1.13, -0.30, -1.15],     // left shoulder x y z, elbow: the L hand at the forehead
  across: [-0.88, -1.00, -0.32, -1.40],     // right shoulder x y z, elbow: the free arm across the chest
  lean:   0.17,                             // about 10 degrees
  rise:   0.23,                             // metres the body lifts at the top of each kick
  raise:  0.25,                             // seconds to get the hands up; the beat starts after that
};
// a leg: [thigh out, up, forward,  shin out, up, forward]
const TAKE_L_LEGS = {
  stand: [0.25, -0.97, 0.03,  0.17, -0.985, -0.03],    // the wide stance
  plant: [0.07, -1.00, 0.00,  0.05, -1.00,   0.00],    // carrying the weight
  up:    [0.46, -0.20, 0.86,  0.30, -0.95,   0.05],    // knee up in front, half way
  kick:  [0.72, -0.04, 0.69,  0.98,  0.02,   0.18],    // the peak: out to the side, shin level
  dip:   [0.32, -0.80, 0.50,  0.14, -0.90,  -0.40],    // knees giving between kicks
};
// the kicking leg: stance -> knee up -> kick (and back the same way), one smooth curve through all three
const takeLPath = w => TAKE_L_LEGS.stand.map((rest, j) => rest * 2 * (w - 0.5) * (w - 1) - TAKE_L_LEGS.up[j] * 4 * w * (w - 1) + TAKE_L_LEGS.kick[j] * 2 * w * (w - 0.5));
let takeLLengths = null;                                    // how far the foot has travelled at 40 points along that curve
function takeLAlong(s) {                                    // the point on the curve that is `s` (0..1) of the foot's way: even speed
  if (!takeLLengths) {
    const foot = w => { const a = takeLPath(w); return new THREE.Vector3(a[0], a[1], a[2]).normalize().multiplyScalar(BODY.thigh).add(new THREE.Vector3(a[3], a[4], a[5]).normalize().multiplyScalar(BODY.shin)); };
    takeLLengths = [0]; for (let i = 1, last = foot(0); i <= 40; i++) { const now = foot(i / 40); takeLLengths.push(takeLLengths[i - 1] + now.distanceTo(last)); last = now; }
  }
  const D = takeLLengths, want = s * D[40]; let i = 1; while (i < 40 && D[i] < want) i++;
  return (i - 1 + (want - D[i - 1]) / (D[i] - D[i - 1])) / 40;
}
function takeLAt(seconds) {                                  // the pose `seconds` into the emote
  const L = TAKE_L_LEGS, lerp = THREE.MathUtils.lerp, hands = THREE.MathUtils.smoothstep(seconds / TAKE_L.raise, 0, 1);
  const beat = Math.max(0, seconds - TAKE_L.raise), swing = Math.sin(beat * Math.PI * 2);   // + first leg, - second
  const p = (beat % 0.5) / 0.5, size = takeLAlong(0.9 * (1 - Math.abs(2 * p - 1)) + 0.1 * Math.sin(Math.PI * p));   // out and back, barely slowing at the top
  const first = beat % 1 < 0.5, kl = first ? size : 0, kr = first ? 0 : size, give = 0.3 * (1 - Math.abs(swing));
  const leg = (own, other) => L.stand.map((rest, j) => {   // kicking: along the curve; standing: in under the body
    return lerp(own > 0 ? takeLPath(own)[j] : lerp(rest, L.plant[j], other), L.dip[j], give * (1 - own));
  }).concat(Math.min(1, own * 3));                           // (last: how far the foot is off the floor)
  return { hands, left: leg(kl, kr), right: leg(kr, kl), lean: swing, rise: TAKE_L.rise * Math.abs(swing) };
}
function poseTakeL(mesh, root, seconds) {
  const r = mesh._rig, P = takeLAt(seconds), lerp = THREE.MathUtils.lerp;
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), down = new THREE.Vector3(0, -1, 0);
  // start from a body standing straight, whatever the walk or the weapon stance left
  for (const part of root.children) { if (part._baseY !== undefined) part.position.y = part._baseY; if (part._stanceBaseZ !== undefined) part.position.z = part._stanceBaseZ; }
  for (const j of [r.torso, r.neck, r.head, r.pelvis, r.wristL, r.wristR]) j?.rotation.set(0, 0, 0);
  let reach = 0;                                             // how far below the hips the lower foot hangs
  for (const [s, arm, elbow, leg, knee, foot, pose] of [[-1, r.armL, r.elbowL, r.legL, r.kneeL, r.footL, P.left], [1, r.armR, r.elbowR, r.legR, r.kneeR, r.footR, P.right]]) {
    const held = s < 0 ? TAKE_L.up : TAKE_L.across;
    arm.quaternion.setFromEuler(E.set(0, 0, s * 0.08)).slerp(Q.setFromEuler(E.set(held[0], held[1], held[2])), P.hands);   // up they go, and there they stay
    elbow.rotation.set(lerp(-0.18, held[3], P.hands), 0, 0);
    const thigh = new THREE.Vector3(s * pose[0], pose[1], pose[2]).normalize(), shin = new THREE.Vector3(s * pose[3], pose[4], pose[5]).normalize();
    thigh.lerp(down, 1 - P.hands).normalize(); shin.lerp(down, 1 - P.hands).normalize();      // into the stance as the hands go up
    const hipTurn = new THREE.Quaternion().setFromUnitVectors(down, thigh);
    const shinTurn = new THREE.Quaternion().setFromUnitVectors(thigh, shin).multiply(hipTurn);
    leg.quaternion.copy(hipTurn);
    knee.quaternion.copy(hipTurn).invert().multiply(shinTurn);
    foot.quaternion.copy(shinTurn).invert().slerp(Q.identity(), pose[6]);                     // flat on the floor; in the air it goes with the shin
    reach = Math.max(reach, -thigh.y * BODY.thigh - shin.y * BODY.shin);
  }
  root.position.y = reach - (BODY.thigh + BODY.shin) + P.rise * P.hands;   // the legs set the height, plus the lift of the kick
  emoteUpperBody(mesh, root, 0, -TAKE_L.lean * P.lean * P.hands, BODY.waist);
  // the L itself: a finger and thumb at the end of the left forearm (the sharp-edged skins hide their hands), upright and the right way
  // round to whoever is watching
  if (!mesh._emoteLs) {
    const prop = new THREE.Group(), material = new THREE.MeshLambertMaterial({ color: r.handColor });          // the character's own hand colour
    for (const [w, h, x, y] of [[0.075, 0.28, -0.045, 0.13], [0.18, 0.075, 0.008, 0.012]]) {
      const finger = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.075), material); finger.position.set(x, y, 0); finger.userData.noSmooth = true; prop.add(finger);
    }
    r.elbowL.add(prop); mesh._emoteLs = [prop]; mesh._emoteL = prop;
  }
  const prop = mesh._emoteLs[0]; prop.visible = P.hands > 0.45; if (!prop.visible) return;
  const undo = r.elbowL.getWorldQuaternion(new THREE.Quaternion()).premultiply(mesh.getWorldQuaternion(new THREE.Quaternion()).invert()).invert();
  prop.quaternion.copy(undo); prop.position.set(0, 0.09, 0.06).applyQuaternion(undo).add(new THREE.Vector3(0.03, -0.26, 0));
  prop.scale.setScalar(Math.min(1, (P.hands - 0.45) / 0.4 + 0.2));
}
// 🕺 EMOTE PACK 1, from Andy's guide: a pose for the signature moment, eased in from standing, looped, and eased back out. Arms are
// placed by where the hand has to be (two-bone reach), so every skin's arm gets there whatever its length. Body space: feet at 0,
// facing +Z, side -1 is the arm on the viewer's left.
function emoteArm(r, side, hand, pole, k) {
  const arm = side < 0 ? r.armL : r.armR, elbow = side < 0 ? r.elbowL : r.elbowR, upperLen = BODY.upperArm, foreLen = r.foreReach || 0.3;
  const to = new THREE.Vector3(hand[0] - side * BODY.shoulderHalf, hand[1] - BODY.shoulder, hand[2]);
  const d = THREE.MathUtils.clamp(to.length(), Math.abs(upperLen - foreLen) + 0.001, upperLen + foreLen - 0.001), dir = to.normalize();
  const out = new THREE.Vector3(...pole).addScaledVector(dir, -new THREE.Vector3(...pole).dot(dir)).normalize();   // where the elbow goes
  const a = Math.acos(THREE.MathUtils.clamp((upperLen * upperLen + d * d - foreLen * foreLen) / (2 * upperLen * d), -1, 1));
  const upper = dir.clone().multiplyScalar(Math.cos(a)).addScaledVector(out, Math.sin(a));
  const fore = dir.clone().multiplyScalar(d).addScaledVector(upper, -upperLen).normalize();
  const z = fore.clone().addScaledVector(upper, -fore.dot(upper));
  if (z.lengthSq() < 1e-6) z.copy(out).negate();
  z.normalize();
  const y = upper.clone().negate(), x = new THREE.Vector3().crossVectors(y, z);
  const reach = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  arm.quaternion.setFromEuler(new THREE.Euler(0, 0, side * 0.06)).slerp(reach, k);
  elbow.rotation.set(-THREE.MathUtils.lerp(0.1, upper.angleTo(fore), k), 0, 0);
}
function emoteTurnAbout(part, q, y) {                         // turn a part (and what hangs on it) about a point on the body's middle line
  const c = new THREE.Vector3(0, y, 0); part.position.sub(c).applyQuaternion(q).add(c); part.quaternion.premultiply(q);
}
function emoteUpperBody(mesh, root, pitch, roll, y) {         // chest, head and arms together: a bend or a lean that cannot come apart
  const r = mesh._rig, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, 0, roll));
  const named = [r.torso, r.neck, r.head, r.armL, r.armR], legs = [r.legL, r.legR, r.pelvis];
  const worn = root.children.filter(c => !named.includes(c) && !legs.includes(c) && !c.isSprite && !c.isSkinnedMesh && c.position.y > BODY.waist + 0.05);
  for (const part of [...named, ...worn]) if (part) emoteTurnAbout(part, q, y);
}
// 🌀 BREAKDANCE (WINDMILL), from Andy's colour-coded "Emote Analysis" sheet, copied frame by frame: for each of the 36 frames, where the
// body, the head, both feet and both hands are as you look at it (metres: x to the right, y up). The emote glides from frame to frame and
// works out the 3D pose that puts every part on its spot: crouch, hand plant, round on the hands with the legs wide, back to standing.
const WINDMILL = { step: 0.18, end: 6.45, headClear: 0.16, legs: 1.28 };  // seconds per sheet frame, when it is standing again, the gap under the chin (m), how big the legs grow in the spin
// [body x y, head x y, left leg x y, right leg x y, left hand x y, right hand x y, head toward you (1) or behind (-1), straight spinning legs]
const WM_STAND = [0, 1.01, 0, 1.54, -0.15, -0.02, 0.15, -0.02, -0.43, 0.68, 0.43, 0.68, 0, 0];
const WM_FRAMES = [
  WM_STAND,                                                                // 1
  [-0.128, 0.57, -0.1, 0.969, -0.413, 0.057, 0.014, 0.057, -0.698, 0.086, 0.385, 0.057, 0.6, 0],   // 2
  [-0.171, 0.541, -0.028, 0.827, -0.656, 0.228, -0.086, 0.228, -0.599, 0.057, 0.57, 0.143, 0.6, 0],   // 3
  [-0.057, 0.593, 0.086, 0.992, -0.684, 0.148, 0.029, 0.051, -0.656, 0.165, 0.53, 0.108, 0.6, 0],   // 4
  [0, 0.678, 0.314, 0.764, -0.941, 0.935, -0.171, 0.336, 0.2, 0.034, 0.541, 0.479, 1, 1],   // 5
  [-0.128, 0.707, -0.328, 0.45, -1.04, 1.163, 0.784, 0.707, -0.043, 0.023, 0.214, 0.764, 1, 1],   // 6
  [0, 0.673, 0.427, 0.872, -1.083, 1.1, -0.998, 0.958, 0.228, 0.029, 0.57, 0.502, 1, 1],   // 7
  [0.014, 0.73, -0.356, 0.473, 0.299, 1.585, -0.841, 0.616, 0.47, 0.017, 0.299, 0.445, 1, 1],   // 8
  [0.029, 0.73, 0.257, 0.473, 0.798, 1.442, -1.083, 1.072, -0.086, 0.046, 0, 0.131, 1, 1],   // 9
  [0.014, 0.684, 0.47, 0.416, 0.271, 1.539, -0.983, 0.684, 0.185, 0.074, -0.356, 0.485, 1, 1],   // 10
  [-0.057, 0.684, -0.2, 0.741, 0.912, 0.644, -0.484, 1.51, 0, 0.074, -0.542, 0.285, -1, 1],   // 11
  [0.029, 0.684, 0.285, 0.416, 0.741, 1.311, -0.969, 0.713, 0.114, 0.074, 0, 0.2, 1, 1],   // 12
  [0, 0.678, -0.314, 0.507, 0.77, 1.305, -0.77, 0.849, 0.114, 0.023, 0.057, 0.393, 1, 1],   // 13
  [0.014, 0.678, -0.014, 0.849, 0.071, 1.505, -0.784, 0.832, 0.071, 0.023, 0.841, 0.479, -1, 1],   // 14
  [0, 0.678, -0.399, 0.65, 0.798, 1.191, -0.599, 1.22, 0.057, 0.023, -0.029, 0.707, 1, 1],   // 15
  [0.014, 0.644, 0.47, 0.713, -0.185, 1.556, -0.784, 0.302, 0.128, 0.046, 0.299, 0.388, 1, 1],   // 16
  [0, 0.73, 0.2, 0.502, 0.855, 1.214, -0.969, 1.214, 0.171, 0.017, 0.057, 0.673, 1, 1],   // 17
  [0, 0.673, 0.399, 0.73, -0.029, 1.385, -0.941, 0.388, -0.086, 0.046, -0.029, 0.131, 1, 1],   // 18
  [-0.228, 0.798, -0.171, 1.214, 0.798, 0.827, -1.054, 0.285, 0.057, 0.941, -0.171, 0.416, 1, 1],   // 19
  [-0.057, 0.827, -0.114, 0.541, 0.598, 1.425, -1.111, 1.054, 0, 0.171, -0.171, 0.627, 1, 1],   // 20
  [0.014, 0.798, 0.499, 0.998, -0.698, 0.884, -0.983, 1.14, 0.299, 0.171, 0.385, 0.684, 1, 1],   // 21
  [0.014, 0.707, 0.47, 0.536, 0.271, 1.562, -0.983, 0.707, 0.1, 0.125, -0.271, 0.564, 1, 1],   // 22
  [0.029, 0.678, 0, 0.564, 0.57, 1.419, -0.827, 0.764, 0.228, 0.194, 0.143, 0.137, 1, 1],   // 23
  [0.071, 0.707, 0.413, 0.507, 0.499, 1.562, -0.841, 0.878, 0.1, 0.148, -0.328, 0.593, 1, 1],   // 24
  [-0.057, 0.758, -0.285, 0.473, 0.912, 0.587, -0.171, 1.585, -0.057, 0.16, -0.427, 0.234, 1, 1],   // 25
  [0.014, 0.844, -0.128, 0.502, 0.755, 1.385, -0.955, 1.1, 0.043, 0.257, 0.1, 0.143, 1, 1],   // 26
  [-0.086, 0.844, -0.485, 0.958, 0.941, 1.129, -0.029, 0.131, -0.029, 0.302, 0.057, 0.73, 1, 1],   // 27
  [0.043, 0.827, 0.47, 0.884, -0.185, 1.596, -0.698, 0.257, 0.271, 0.644, -0.043, 0.285, 1, 1],   // 28
  [-0.043, 0.827, -0.1, 1.197, 0.898, 0.884, -0.755, 0.228, 0.242, 0.986, -0.128, 0.416, 1, 1],   // 29
  [0.1, 0.77, 0.527, 0.627, 0.738, 0.684, -0.926, 0.912, 0.282, 0.171, 0.299, 0.969, 1, 1],   // 30
  [0.043, 0.593, 0.071, 0.992, -0.214, 0.205, 0.242, 0.205, -0.385, 0.194, 0.738, 0.251, 0.6, 0],   // 31
  [0.057, 0.593, 0.057, 0.992, -0.2, 0.165, 0.257, 0.194, -0.456, 0.222, 0.667, 0.222, 0.6, 0],   // 32
  [0.071, 0.593, 0.185, 0.935, -0.128, 0.194, 0.271, 0.194, -0.356, 0.222, 0.641, 0.194, 0.6, 0],   // 33
  [0.128, 0.673, 0.185, 0.872, -0.1, 0.131, 0.311, 0.16, -0.47, 0.302, 0.71, 0.188, 0.6, 0],   // 34
  [0.143, 0.73, 0.143, 1.243, -0.085, 0.103, 0.371, 0.103, -0.484, 0.616, 0.638, 0.445, 0.3, 0],   // 35
  WM_STAND,                                                                // 36
];
function wmAt(t) {                                           // the numbers at time t: a smooth curve through the frames
  const n = WM_FRAMES.length, last = (n - 1) * WINDMILL.step, at = i => WM_FRAMES[THREE.MathUtils.clamp(i, 0, n - 1)];
  const i = Math.floor(Math.min(t, last) / WINDMILL.step), k = Math.min(t, last) / WINDMILL.step - i, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
  return b.map((v, j) => 0.5 * (2 * v + (c[j] - a[j]) * k + (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * k * k + (3 * v - a[j] - 3 * c[j] + d[j]) * k * k * k));
}
function emoteLowest(mesh, objects) {                        // the lowest point of everything that shows in `objects`, from the actor's feet
  mesh.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(mesh.matrixWorld).invert(), m = new THREE.Matrix4(), box = new THREE.Box3(); let low = Infinity;
  for (const part of objects) part.traverseVisible(o => { if (!o.isMesh) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    low = Math.min(low, box.copy(o.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld)).min.y); });
  return Number.isFinite(low) ? low : 0;
}
function emoteReach(from, to, first, second, pole) {          // a two-part limb from `from` to `to`, its middle joint pushed toward `pole`: [first part's direction, second's]
  const way = to.clone().sub(from), d = THREE.MathUtils.clamp(way.length(), Math.abs(first - second) + 0.001, first + second - 0.001), dir = way.normalize();
  const out = pole.addScaledVector(dir, -pole.dot(dir)).normalize(), bend = Math.acos(THREE.MathUtils.clamp((first * first + d * d - second * second) / (2 * first * d), -1, 1));
  const u = dir.clone().multiplyScalar(Math.cos(bend)).addScaledVector(out, Math.sin(bend));
  return [u, dir.clone().multiplyScalar(d).addScaledVector(u, -first).normalize()];
}
function poseWindmill(mesh, root, t) {
  const r = mesh._rig, P = wmAt(t), clamp = THREE.MathUtils.clamp, V = (x, y, z) => new THREE.Vector3(x, y, z), down = V(0, -1, 0);
  const [cx, cy, hx, hy, , , , , , , , , side, spinning] = P, wide = clamp(spinning, 0, 1);
  // the body points from its middle to the head; whatever of that distance the picture does not show goes toward you (or away)
  const head = V(hx - cx, hy - cy, 0), seen = Math.hypot(head.x, head.y);
  if (seen > 0.68) head.multiplyScalar(0.68 / seen); else head.z = clamp(side, -1, 1) * Math.sqrt(Math.max(0, 0.53 * 0.53 - seen * seen));
  const spine = head.clone().normalize(), turn = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), spine), middle = V(cx, cy, 0);
  const hips = middle.clone().addScaledVector(spine, -0.39), onTorso = p => p.clone().sub(V(0, BODY.hip, 0)).applyQuaternion(turn).add(hips);
  const limbs = [r.head, r.armL, r.armR, r.legL, r.legR];
  for (const part of root.children) if (!limbs.includes(part)) { part.position.copy(onTorso(part.position)); part.quaternion.premultiply(turn); }
  const grow = 1 + (WINDMILL.legs - 1) * wide;                // (the sheet's legs are long: they are the show)
  mesh._emoteScaled = [r.legL, r.legR];
  for (const [s, leg, knee, foot, j] of [[-1, r.legL, r.kneeL, r.footL, 4], [1, r.legR, r.kneeR, r.footR, 6]]) {
    // spinning, each leg sprouts from the middle of the body, straight toward where the picture has its foot
    const away = V(P[j] - cx, P[j + 1] - cy, 0), far = away.length(); away.normalize();
    leg.position.copy(onTorso(leg.position)).lerp(middle.clone().addScaledVector(away, 0.12), wide); leg.scale.setScalar(grow);
    const to = V(P[j], P[j + 1] + 0.05, clamp(leg.position.z, -0.15, 0.15));
    const [bentThigh, bentShin] = emoteReach(leg.position, to, BODY.thigh, BODY.shin + BODY.bootH, V(s * 0.35, 0, 1));
    // what the picture does not show of the straight leg's length comes toward you
    const long = 0.76, shown = Math.max(0, far - 0.12), out = away.clone().multiplyScalar(shown);
    out.z = Math.min(0.45, Math.sqrt(Math.max(0, long * long - shown * shown))); out.normalize();
    const turnTo = (a, b) => a.applyQuaternion(new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(a.clone(), b), wide));
    const thigh = turnTo(bentThigh, out), shin = turnTo(bentShin, out);
    const hip = new THREE.Quaternion().setFromUnitVectors(down, thigh), low = new THREE.Quaternion().setFromUnitVectors(thigh, shin).multiply(hip);
    leg.quaternion.copy(hip); knee.quaternion.copy(hip).invert().multiply(low); foot.rotation.set(0, 0, 0);
  }
  for (const [s, arm, elbow, j] of [[-1, r.armL, r.elbowL, 8], [1, r.armR, r.elbowR, 10]]) {
    const toward = V(P[j] - cx, P[j + 1] - cy, 0);           // (never a full step out from a hand that is right by the middle: it would jump across)
    arm.position.copy(onTorso(arm.position)).lerp(middle.clone().addScaledVector(toward, Math.min(0.25, 0.17 / (toward.length() + 1e-6))), wide);
    const [u, f] = emoteReach(arm.position, V(P[j], P[j + 1] + 0.03, THREE.MathUtils.lerp(0.2 * Math.min(1, t * 8, (WINDMILL.end - t) * 4), -0.24, wide)), BODY.upperArm, r.foreReach || 0.3, V(s, 0, -0.3).lerp(V(0, 0, -1), wide));   // (spinning, elbows bend away from you: that never flips)
    const z = f.clone().addScaledVector(u, -f.dot(u)); if (z.lengthSq() < 1e-6) z.set(0, 0, 1); z.normalize();
    const y = u.clone().negate();
    arm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
    elbow.rotation.set(-u.angleTo(f), 0, 0);
  }
  r.head.position.copy(middle).add(head);
  r.head.quaternion.setFromAxisAngle(V(0, 0, 1), clamp(Math.atan2(-head.x, Math.abs(head.y) + 0.25) * 0.5, -0.6, 0.6));   // it looks out at you, tipped the way it hangs
  // whatever holds the body up touches the floor, and the head is kept clear of it
  root.position.set(0, 0, 0);
  root.position.y = -emoteLowest(mesh, root.children.filter(c => c !== r.head));
  const gap = emoteLowest(mesh, [r.head]), held = THREE.MathUtils.smoothstep(t, 0, 0.1) * (1 - THREE.MathUtils.smoothstep(t, WINDMILL.end - 0.35, WINDMILL.end - 0.1));
  if (gap < WINDMILL.headClear) r.head.position.y += (WINDMILL.headClear - gap) * held;
  r.hitHeadOff = r.head.position.y + root.position.y; r.hitHeadZ = r.head.position.z;                      // shots meet the body where it is drawn
  r.hitBodyOff = middle.y + root.position.y; r.hitBodyZ = middle.z;
}
// ⚔️ KATANA COMBO, from Andy's "Aerial Katana Combo" analysis sheet: draw, crouch and load, leap, a turn with three slashes in the air,
// a spinning finisher, and a one-knee landing. Times below are the SHEET's seconds; the emote plays them slower so each move can be seen.
// Every number glides from one key to the next (no snapping, no stop at a key); a key only lists what changes there.
const KATANA = { slow: 1.8, pivot: 0.9 };
// lift: metres off the floor; yaw: degrees turned; pitch/roll: the whole body's tip; lean/twist: the trunk; Lh Lk Lz / Rh Rk Rz: each leg's
// swing (negative = forward), knee, spread; hand: the sword hand (x to the actor's left is negative, y up, z forward); blade: which way it
// points; other: the free hand; two: 0..1 both hands on the grip; head: nod
const KATANA_KEYS = [
  [0.00, { lift: 0, yaw: 0, pitch: 0, roll: 0, lean: 0, twist: 0, Lh: 0, Lk: 0, Lz: 0.05, Rh: 0, Rk: 0, Rz: 0.05, hand: [-0.50, 0.74, 0.10], blade: [-0.2, -0.75, 0.62], other: [0.45, 0.68, 0.02], two: 0, head: 0 }],
  [0.06, { Lh: -0.1, Lk: 1.7, Lz: 0.3, Rh: -1.35, Rk: 1.65, Rz: 0.35, lean: 0.45, hand: [-0.58, 0.85, 0.22], blade: [-0.92, -0.1, 0.38], other: [0.32, 0.82, 0.32] }],
  [0.13, { Lh: -1.05, Lk: 1.8, Rh: -1.0, Rk: 1.75, lean: 0.4, twist: -0.5, hand: [-0.52, 0.82, -0.1], blade: [-0.5, 0.0, -0.86], two: 0.6 }],
  [0.16, { hand: [-0.8, 1.3, 0.38], blade: [-0.55, 0.65, 0.5] }],
  [0.19, { Lh: -0.3, Lk: 0.5, Rh: -0.2, Rk: 0.4, lean: -0.05, twist: 0, hand: [-0.22, 1.78, 0.18], blade: [-0.15, 0.95, -0.28], two: 1, head: -0.15 }],
  [0.25, { Lh: -1.5, Lk: 2.35, Lz: 0.45, Rh: -1.45, Rk: 2.25, Rz: 0.45, lean: 0.55, hand: [-0.36, 0.86, 0.38], blade: [0.9, 0.05, 0.42], two: 0.4, head: 0 }],
  [0.31, { Lh: -1.6, Lk: 2.1, Rh: 0.1, Rk: 1.8, lean: 0.7, twist: -0.6, hand: [-0.58, 0.8, -0.15], blade: [-0.35, 0.08, -0.93], other: [0.35, 0.75, 0.45], two: 0 }],
  [0.38, { lift: 0.04, Lh: -1.0, Lk: 1.2, Rh: 0.35, Rk: 0.3, lean: 0.25, twist: -0.35, hand: [-0.6, 0.95, -0.15], blade: [-0.4, 0.2, -0.9], other: [0.42, 1.35, 0.35] }],
  [0.44, { lift: 0.36, pitch: 0.2, Lh: -1.3, Lk: 1.7, Rh: 0.2, Rk: 1.1 }],
  [0.50, { lift: 0.66, yaw: 0, Lh: -1.4, Lk: 1.8, Rh: -0.4, Rk: 1.4, hand: [-0.6, 1.2, -0.1] }],
  [0.56, { lift: 0.86, yaw: 20, twist: 0, hand: [-0.82, 1.3, 0.18], blade: [-1, 0.05, 0.12], other: [0.68, 1.15, 0.1] }],
  [0.63, { yaw: 80, hand: [-0.52, 1.55, 0.22], blade: [-0.5, 0.82, 0.15], two: 0.5 }],
  [0.69, { lift: 1.1, yaw: 130, lean: 0.32, pitch: 0.18, hand: [-0.12, 1.08, 0.5], blade: [0.42, -0.62, 0.66], two: 1 }],            // slash 1, downward
  [0.75, { hand: [-0.26, 1.72, 0.15], blade: [0, 1, -0.1], two: 0.3, lean: 0.1 }],
  [0.81, { lift: 1.15, yaw: 190, twist: -0.45, Lh: -0.9, Lk: 0.7, Rh: 0.4, Rk: 1.4, hand: [-0.78, 1.15, 0.25], blade: [-0.96, 0, 0.28], lean: 0.05, two: 0 }],
  [0.88, { twist: 0.6, hand: [0.05, 1.16, 0.52], blade: [0.95, 0.05, 0.3], two: 0.6 }],                                             // slash 2, across
  [0.94, { yaw: 250, twist: 0.2, hand: [-0.22, 0.85, 0.36], blade: [0.62, -0.6, 0.5] }],
  [1.00, { lift: 1.3, twist: -0.15, lean: -0.18, hand: [-0.46, 1.74, 0.3], blade: [-0.5, 0.85, 0.2], two: 1, head: -0.15 }],       // slash 3, upward
  [1.06, { hand: [-0.72, 1.48, 0], blade: [-0.8, 0.5, -0.32], two: 0.2, lean: 0 }],
  [1.13, { yaw: 335, pitch: 0.1, Lh: -1.2, Lk: 1.9, Rh: -1.0, Rk: 1.8, hand: [-0.82, 1.2, 0.12], blade: [-1, 0, 0.02], two: 0, head: 0 }],
  [1.19, { lift: 1.4, yaw: 350, hand: [-0.66, 1.42, -0.15], blade: [-0.7, 0.35, -0.62] }],
  [1.25, { Lh: -0.8, Lk: 1.0, Rh: -0.2, Rk: 1.4 }],
  [1.31, { yaw: 360, Lh: -0.9, Lk: 1.2, Lz: 0.6, Rh: -0.9, Rk: 1.2, Rz: 0.6, hand: [-0.72, 0.95, 0.22], blade: [-0.8, -0.36, 0.5] }],
  [1.38, { lift: 1.26, two: 0.3 }],
  [1.44, { twist: -0.7, hand: [-0.56, 1.1, -0.2], blade: [-0.5, 0.2, -0.85], two: 0.6 }],
  [1.50, { lift: 1.15, yaw: 375, roll: -0.12, twist: -0.8, hand: [-0.76, 1.25, -0.15], blade: [-0.76, 0.15, -0.64] }],
  [1.56, { yaw: 435, twist: 0, pitch: 0.25, roll: -0.28, hand: [-0.82, 1.1, 0.2], blade: [-1, -0.05, 0.15], other: [0.7, 1.3, -0.1], two: 0 }],   // the spinning finisher
  [1.63, { yaw: 525, roll: -0.4, lean: 0.2, Lh: -1.1, Lk: 0.9, Rh: -0.2, Rk: 1.3 }],
  [1.69, { lift: 0.95, yaw: 615, roll: -0.36 }],
  [1.75, { yaw: 678, roll: -0.12, hand: [-0.86, 1.2, 0.25], blade: [-0.9, 0.3, 0.36], lean: 0.1 }],
  [1.81, { lift: 0.66, roll: 0, pitch: 0.1 }],
  [1.88, { yaw: 718, lean: 0.3, hand: [-0.56, 0.96, 0.3], blade: [-0.52, -0.3, 0.8] }],
  [1.94, { lift: 0.36, yaw: 720, pitch: 0, Lz: 0.35, Rz: 0.35 }],
  [2.06, { lift: 0.16, hand: [-0.36, 1.62, 0.26], blade: [-0.2, 0.8, -0.56], two: 0.8 }],
  [2.13, { Lh: -0.8, Lk: 1.4, Rh: -0.9, Rk: 1.2, hand: [-0.56, 1.0, 0.36], blade: [-0.72, -0.2, 0.66], two: 0 }],
  [2.19, { lift: 0, Lh: 0.12, Lk: 1.75, Lz: 0.38, Rh: -1.62, Rk: 1.75, Rz: 0.55, lean: 0.6, hand: [-0.7, 0.6, 0.38], blade: [-0.96, -0.1, 0.27], other: [0.26, 0.55, 0.46], head: 0.2 }],   // touch down on one knee
  [2.25, { lean: 0.75, head: 0.35 }],
  [2.31, { lean: 0.74, head: 0.35 }],
  [2.38, { lean: 0.5, head: -0.15 }],
  [2.50, { lean: 0.36, head: -0.25, hand: [-0.84, 0.66, 0.3], blade: [-1, -0.03, 0.1] }],                                          // the finishing pose
  [2.68, { yaw: 720, lift: 0, lean: 0.36, twist: 0, Lh: 0.12, Lk: 1.75, Lz: 0.38, Rh: -1.62, Rk: 1.75, Rz: 0.55, hand: [-0.84, 0.66, 0.3], blade: [-1, -0.03, 0.1], other: [0.26, 0.55, 0.46], head: -0.25, pitch: 0, roll: 0, two: 0 }],
  [2.89, { yaw: 720, lift: 0, lean: 0, twist: 0, Lh: 0, Lk: 0, Lz: 0.05, Rh: 0, Rk: 0, Rz: 0.05, hand: [-0.50, 0.74, 0.10], blade: [-0.2, -0.75, 0.62], other: [0.45, 0.68, 0.02], head: 0, pitch: 0, roll: 0, two: 0 }],
];
// the purple arcs: [from, to (sheet s), how the ring lies (x, z tilt), where its head starts and how far it sweeps (radians), size]
const KATANA_TRAILS = [
  [0.64, 0.79, 0.15, 0, 2.7, -3.4, 1.0],                  // down across the front
  [0.79, 0.94, -1.42, 0, 2.2, 3.8, 1.05],                 // flat, around
  [0.95, 1.10, 0.1, 0, -2.3, 3.4, 1.0],                   // up
  [1.09, 1.22, -1.5, 0.1, 0.4, 4.2, 0.95],                // the ring at the top
  [1.54, 1.80, -1.38, -0.22, 2.6, 10.5, 1.3],             // the finisher: nearly two turns
];
const katanaAt = s => emoteKeys(KATANA_KEYS, s);          // every number at sheet time s
function katanaTrail(span = 2.6) {                                     // a crescent that fades to nothing along its tail (additive, so dark is invisible)
  const steps = 60, position = [], color = [], index = [], purple = new THREE.Color(0xb455ff);
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, a = -span * (1 - u), wide = 0.04 + 0.4 * u * (1 - 0.65 * Math.max(0, u - 0.85) / 0.15), light = Math.pow(u, 1.6);
    for (const [rad, dim] of [[1.3 - wide, 0.25], [1.3, 1]]) { position.push(Math.cos(a) * rad, Math.sin(a) * rad, 0); color.push(purple.r * light * dim, purple.g * light * dim, purple.b * light * dim); }
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); geo.setIndex(index);
  const arc = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  arc.raycast = () => {}; arc.userData.noSmooth = true; return arc;
}
function poseKatanaCombo(mesh, root, t) {
  const r = mesh._rig, s = t / KATANA.slow, P = katanaAt(s), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp;
  // the sword: the real katana, in the right hand; the arcs: made once
  if (!mesh._emoteKatana) {
    const sword = makeRealWorldGun('katana') || new THREE.Group(); mesh._emoteKatana = sword; r.elbowL.add(sword);
    mesh._emoteArcs = KATANA_TRAILS.map((cut, i) => { const arc = katanaTrail(i === KATANA_TRAILS.length - 1 ? 5.2 : 2.6); mesh.add(arc); return arc; });
  }
  emoteLegs(r, P, [0, 0], [0, 0], 0.6, 1);
  emoteUpperBody(mesh, root, P.lean, 0, BODY.waist);
  const twist = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), P.twist * 0.6);
  for (const part of [r.torso, r.neck, r.armL, r.armR]) if (part) emoteTurnAbout(part, twist, BODY.waist);
  emoteTurnAbout(r.head, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), P.head), r.headPivot || BODY.torsoTop);
  const blade = V(P.blade0, P.blade1, P.blade2).normalize(), grip = V(P.hand0, P.hand1, P.hand2);
  const free = V(P.other0, P.other1, P.other2).lerp(grip.clone().addScaledVector(blade, -0.13), clamp(P.two, 0, 1));
  emoteArmTo(r, -1, grip, V(-1, -0.5, -0.5)); emoteArmTo(r, 1, free, V(1, -0.5, -0.5));
  // the whole body turns and tips about its middle, and stands on the floor unless it is in the air
  const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(P.pitch, THREE.MathUtils.degToRad(P.yaw), P.roll, 'YXZ')), middle = V(0, KATANA.pivot, 0);
  root.quaternion.copy(turn); root.position.copy(middle).sub(middle.clone().applyQuaternion(turn));
  const grounded = 1 - THREE.MathUtils.smoothstep(P.lift, 0, 0.3);
  const low = grounded > 0 ? emoteLowest(mesh, [r.legL, r.legR, r.torso]) : 0;
  root.position.y += P.lift - low * grounded;
  // the sword lies along `blade` whatever the arm is doing
  const sword = mesh._emoteKatana; sword.visible = true;
  const undo = r.armL.quaternion.clone().multiply(r.elbowL.quaternion).invert();
  sword.quaternion.copy(undo).multiply(new THREE.Quaternion().setFromUnitVectors(V(0, 0, -1), blade));
  sword.position.set(0, -(r.foreReach || 0.3) + 0.02, 0);
  KATANA_TRAILS.forEach(([from, to, tiltX, tiltZ, start, sweep, size], i) => {
    const arc = mesh._emoteArcs[i], k = (s - from) / (to - from);
    arc.visible = k > 0 && k < 1; if (!arc.visible) return;
    arc.material.opacity = Math.sin(Math.PI * clamp(k, 0, 1)) ** 0.5;
    arc.position.set(0, root.position.y + (Math.abs(tiltX) > 1 ? 1.1 : 1.15), Math.abs(tiltX) > 1 ? 0 : 0.35); arc.scale.set(size, size, size);
    arc.rotation.set(tiltX, tiltZ, 0, 'XYZ'); arc.rotateZ(start + sweep * THREE.MathUtils.smoothstep(k, 0, 1)); if (sweep < 0) arc.scale.y = -size;   // (a clockwise cut: the tail on the other side)
  });
  emoteHits(r, root);
}
// the numbers of a keyed emote at time `s`: each channel glides through the keys that name it, on a curve that never overshoots them
const emoteTrackCache = new WeakMap();
function emoteKeys(keys, s) {
  let tracks = emoteTrackCache.get(keys);
  if (!tracks) {
    tracks = {}; emoteTrackCache.set(keys, tracks);
    for (const [at, values] of keys) for (const [name, value] of Object.entries(values)) [].concat(value).forEach((v, i) => { const key = Array.isArray(value) ? name + i : name; (tracks[key] ||= []).push([at, v]); });
    for (const track of Object.values(tracks)) {             // slopes (Fritsch-Carlson): level at a peak, even through a run
      const slope = i => (track[i + 1][1] - track[i][1]) / (track[i + 1][0] - track[i][0]);
      track.forEach((p, i) => { if (!i || i === track.length - 1) { p[2] = 0; return; } const a = slope(i - 1), b = slope(i); if (a * b <= 0) { p[2] = 0; return; }
        const h0 = p[0] - track[i - 1][0], h1 = track[i + 1][0] - p[0], w0 = 2 * h1 + h0, w1 = h1 + 2 * h0; p[2] = (w0 + w1) / (w0 / a + w1 / b); });
    }
  }
  const out = {};
  for (const [key, track] of Object.entries(tracks)) {
    let i = 0; while (i < track.length - 2 && s >= track[i + 1][0]) i++;
    const [t0, v0, m0] = track[i], [t1, v1, m1] = track[Math.min(i + 1, track.length - 1)], h = t1 - t0 || 1, k = THREE.MathUtils.clamp((s - t0) / h, 0, 1), k2 = k * k, k3 = k2 * k;
    out[key] = v0 * (2 * k3 - 3 * k2 + 1) + m0 * h * (k3 - 2 * k2 + k) + v1 * (-2 * k3 + 3 * k2) + m1 * h * (k3 - k2);
  }
  return out;
}
// 😂 EMO MODE (LAUGHTER), from Andy's colour-coded sheet: covers their face and points, folds up laughing, drops to the floor, rolls onto
// their back kicking, crawls up, shakes their head, and stands there still amused. Times are the SHEET's seconds; it plays slower, and the
// floor part slowest of all.
// yaw: degrees turned (negative = facing your left); tip: the whole body pitched forward; roll: degrees rolled about its own spine;
// lean/bend: the trunk forward / sideways; head nod, turn: head side to side; laugh, kick: how hard it shakes / kicks; legs: swing, knee,
// spread; red, blue: where the right and left hands go; face / point / hip / plant: the right hand over the face / pointing, the left on the
// hip, both reaching for the floor
const LAUGH_KEYS = [
  [0.00, { yaw: 0, tip: 0, roll: 0, lean: 0, bend: 0, head: 0, turn: 0, laugh: 0, kick: 0, Lh: 0, Lk: 0, Lz: 0.06, Rh: 0, Rk: 0, Rz: 0.06, red: [-0.45, 0.68, 0.04], blue: [0.45, 0.68, 0.02], face: 0, point: 0, hip: 0, plant: 0, splay: 0 }],
  [0.06, { yaw: -22, face: 0.85, hip: 1, lean: 0.05 }],
  [0.13, { yaw: -38, face: 1, lean: 0.16, Lh: -0.2, Lk: 0.3 }],
  [0.19, { yaw: -50, lean: 0.28, Lh: -0.35, Lk: 0.55, Rh: 0.15, Rk: 0.35, laugh: 0.6, point: 0 }],
  [0.25, { yaw: -66, face: 0, point: 1, lean: 0.42, head: -0.28, Lh: -0.75, Lk: 1.0, Lz: 0.1, Rh: 0.2, Rk: 0.9, Rz: 0.1, laugh: 0.3 }],
  [0.31, { yaw: -62, face: 1, point: 0, lean: 0.52, head: 0, laugh: 1 }],
  [0.38, { face: 0.8, lean: 0.66, red: [-0.34, 0.9, 0.5] }],
  [0.44, { splay: 0, face: 0, plant: 0.35, lean: 0.8, red: [-0.3, 0.7, 0.55], Lh: -0.9, Lk: 1.2, Rh: 0.45, Rk: 0.9 }],
  [0.50, { yaw: -58, lean: 0.92, plant: 0.7, laugh: 0.45 }],
  [0.56, { yaw: -8, lean: 0.32, plant: 0, hip: 0.7, head: 0.05, splay: 1.25, Lh: -1.5, Lk: 0.3, Lz: 0.15, Rh: -1.45, Rk: 0.55, Rz: 0.15, red: [-0.6, 0.34, 0.4] }],
  [0.63, { yaw: -8, lean: 0.4, Lh: -1.5, Lk: 0.35, Rh: -1.45, Rk: 0.6, red: [-0.62, 0.5, 0.35], laugh: 0.7 }],
  [0.69, { yaw: -26, lean: 0.62, splay: 0.9, red: [-0.55, 0.3, 0.5] }],
  [0.75, { splay: 0, yaw: -66, tip: 0.95, lean: 0.12, hip: 0, plant: 1, head: -0.75, Lh: -1.5, Lk: 1.8, Lz: 0.2, Rh: -1.2, Rk: 1.9, Rz: 0.2 }],
  [0.81, { yaw: -76, tip: 1.5, plant: 0.5, head: -0.5, Lh: -0.15, Lk: 0.6, Rh: -0.35, Rk: 0.9, red: [-0.5, 1.5, 0.4], blue: [0.5, 1.45, 0.35], laugh: 1 }],
  [0.88, { yaw: -82, tip: 1.57, roll: 90, plant: 0, head: 0.1, kick: 0.4 }],
  [0.94, { roll: 178, head: 0.5, kick: 1, splay: 0.35, Lh: -1.7, Lk: 0.35, Rh: -0.8, Rk: 0.6, Lz: 0.4, Rz: 0.4, red: [-0.62, 1.55, 0.55], blue: [0.62, 1.5, 0.5] }],
  [1.06, { roll: 186, face: 0.7, Lh: -0.85, Rh: -1.7, kick: 1 }],
  [1.13, { roll: 128, face: 0, kick: 0.4, red: [-0.5, 1.2, 0.55] }],
  [1.19, { roll: 172, kick: 0.25, laugh: 1, head: 0.45 }],
  [1.25, { splay: 0, yaw: -72, roll: 8, tip: 1.36, kick: 0, plant: 1, head: -0.75, laugh: 0.25, Lh: -1.35, Lk: 1.8, Lz: 0.15, Rh: -1.1, Rk: 1.8, Rz: 0.15 }],
  [1.31, { roll: 0, tip: 1.1, plant: 1 }],
  [1.38, { yaw: -14, tip: 0, lean: 0.45, plant: 0, head: 0.05, Lh: -1.35, Lk: 1.9, Lz: 0.65, Rh: -0.4, Rk: 1.9, Rz: 0.45, red: [-0.5, 0.55, 0.36], blue: [0.45, 0.7, 0.2] }],
  [1.44, { yaw: 0, lean: 0.04, turn: 0, Lh: -0.1, Lk: 0.2, Lz: 0.15, Rh: 0, Rk: 0.1, Rz: 0.15, red: [-0.45, 0.74, 0.14], blue: [0.46, 0.72, 0.08], face: 0 }],
  [1.50, { turn: -0.62 }],
  [1.56, { face: 0.9, turn: 0.62 }],
  [1.63, { turn: -0.8, face: 0.9 }],
  [1.63, { yaw: -32, hip: 0.6, lean: 0.35, laugh: 0.7, Lh: -0.5, Lk: 0.8, Rh: -0.1, Rk: 0.7 }],
  [1.69, { yaw: -40, turn: 0.4, lean: 0.55, face: 0.9, Lh: -1.25, Lk: 1.75, Lz: 0.45, Rh: 0.2, Rk: 1.75, Rz: 0.3 }],
  [1.81, { yaw: -4, turn: 0, face: 0, hip: 0, lean: 0.08, laugh: 0.2, Lh: -0.15, Lk: 0.3, Lz: 0.2, Rh: 0.05, Rk: 0.15, Rz: 0.2, red: [-0.52, 0.8, 0.2], blue: [0.55, 0.8, 0.15] }],
  [1.88, { red: [-0.8, 1.0, 0.25], blue: [0.8, 1.0, 0.2] }],
  [1.94, { red: [-0.55, 0.76, 0.15], blue: [0.55, 0.76, 0.1] }],
  [1.99, { yaw: 0, lean: 0, laugh: 0, bend: 0, red: [-0.45, 0.68, 0.04], blue: [0.45, 0.68, 0.02], Lh: 0, Lk: 0, Rh: 0, Rk: 0, Rz: 0.12, Lz: 0.12 }],
  [2.10, { yaw: -10, bend: 0.36, lean: 0.2, laugh: 0.6, red: [-0.7, 0.78, 0.22], blue: [0.98, 1.36, 0.05], Lh: -0.35, Lk: 0.6, Rz: 0.45 }],
  [2.25, { yaw: 0, bend: 0, lean: 0, laugh: 0.15, red: [-0.45, 0.68, 0.04], blue: [0.45, 0.68, 0.02], Lh: 0, Lk: 0, Rz: 0.06, Lz: 0.06 }],
  [2.50, { yaw: 0, tip: 0, roll: 0, lean: 0, bend: 0, head: 0, turn: 0, laugh: 0, kick: 0, Lh: 0, Lk: 0, Lz: 0.06, Rh: 0, Rk: 0, Rz: 0.06, red: [-0.45, 0.68, 0.04], blue: [0.45, 0.68, 0.02], face: 0, point: 0, hip: 0, plant: 0, splay: 0 }],
];
const laughSheetTime = t => t < 1.62 ? t / 2 : t < 3.116 ? 0.81 + (t - 1.62) / 3.4 : Math.min(2.5, 1.25 + (t - 3.116) / 1.8);
function emoteLegs(r, P, swing = [0, 0], bend = [0, 0], toe = 0.7, flat = 0.7) {     // the legs as the keys have them, the soles as level as the ankles allow
  for (const [i, side, S] of [[0, -1, 'L'], [1, 1, 'R']]) {
    const hip = P[S + 'h'] + swing[i], knee = P[S + 'k'] + bend[i], out = side * P[S + 'z'];
    r['leg' + S].rotation.set(hip, 0, out); r['knee' + S].rotation.set(Math.max(0, knee), 0, 0); r['foot' + S].rotation.set(THREE.MathUtils.clamp(-hip - knee, -0.9, toe), 0, -out * flat);
  }
}
function emoteHits(r, root) {                                 // shots meet the body where it is drawn
  const head = r.head.position.clone().applyQuaternion(root.quaternion).add(root.position), chest = r.torso.position.clone().applyQuaternion(root.quaternion).add(root.position);
  r.hitHeadOff = head.y; r.hitHeadZ = head.z; r.hitBodyOff = chest.y; r.hitBodyZ = chest.z; return head;
}
function emoteArmTo(r, side, target, pole) {                  // put that hand on a spot (body space), the elbow toward `pole`
  const arm = side < 0 ? r.armL : r.armR, elbow = side < 0 ? r.elbowL : r.elbowR;
  const [u, f] = emoteReach(arm.position, target.clone(), BODY.upperArm, r.foreReach || 0.3, pole);
  const z = f.clone().addScaledVector(u, -f.dot(u)); if (z.lengthSq() < 1e-6) z.set(0, 0, 1); z.normalize();
  const y = u.clone().negate();
  arm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
  elbow.rotation.set(-u.angleTo(f), 0, 0);
}
function laughWord() {                                       // a little purple "HA" that floats by the head
  const c = document.createElement('canvas'); c.width = 128; c.height = 96; const g = c.getContext('2d');
  g.font = '900 64px "Arial Black", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 10; g.strokeStyle = '#2a0a44'; g.strokeText('HA', 64, 50); g.fillStyle = '#d27bff'; g.fillText('HA', 64, 50);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const word = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })); word.userData.sharedGeo = true; word.raycast = () => {}; return word;
}
function poseLaugh(mesh, root, seconds) {
  const t = seconds / 1.5;                                    // (all of it, the shaking and kicking too, one and a half times slower than first built)
  const r = mesh._rig, P = emoteKeys(LAUGH_KEYS, laughSheetTime(t)), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, TAU = Math.PI * 2;
  const ha = Math.sin(t * TAU * 4.6), kick = P.kick * Math.sin(t * TAU * 2.6);
  const kneeKick = 0.35 * P.kick * Math.sin(t * TAU * 2.6 + 1.3);
  emoteLegs(r, P, [0.45 * kick, -0.45 * kick], [kneeKick, -kneeKick], 0.6);
  for (const [side, leg, foot] of [[-1, r.legL, r.footL], [1, r.legR, r.footR]]) { leg.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), side * P.splay)); foot.rotation.x *= 1 - clamp(P.tip, 0, 1); }
  emoteUpperBody(mesh, root, P.lean + 0.075 * P.laugh * ha, P.bend + 0.03 * P.laugh * Math.sin(t * TAU * 1.7), BODY.waist);
  emoteTurnAbout(r.head, new THREE.Quaternion().setFromEuler(new THREE.Euler(P.head - 0.13 * P.laugh * Math.sin(t * TAU * 4.6 + 1), P.turn, 0, 'YXZ')), r.headPivot || BODY.torsoTop);
  const turn = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), THREE.MathUtils.degToRad(P.yaw))
    .multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), P.tip)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), THREE.MathUtils.degToRad(P.roll)));
  // the hands: where the keys say, unless they are over the face, pointing, on the hip or feeling for the floor
  const down = V(0, -1, 0).applyQuaternion(turn.clone().invert()), faceAt = V(-0.05, -0.1, 0.34).applyQuaternion(r.head.quaternion).add(r.head.position);
  const right = V(P.red0, P.red1, P.red2).lerp(r.armL.position.clone().addScaledVector(down, 0.55).add(V(0, 0.12, 0.12)), clamp(P.plant, 0, 1)).lerp(faceAt, clamp(P.face, 0, 1))
    .lerp(r.armL.position.clone().add(V(0.02, 0.06, 0.9)), clamp(P.point, 0, 1));
  const left = V(P.blue0, P.blue1, P.blue2).lerp(r.armR.position.clone().addScaledVector(down, 0.55).add(V(0, 0.12, 0.12)), clamp(P.plant, 0, 1)).lerp(V(0.3, 0.76, 0.03), clamp(P.hip, 0, 1) * (1 - clamp(P.plant, 0, 1)));
  emoteArmTo(r, -1, right, V(-1, -0.55, -0.15)); emoteArmTo(r, 1, left, V(1, -0.2, -0.45));
  if (!mesh._emoteFinger) {
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.17, 0.065), new THREE.MeshLambertMaterial({ color: r.handColor })); finger.userData.noSmooth = true; r.elbowL.add(finger); mesh._emoteFinger = finger;
    mesh._emoteHaHa = [0, 1, 2].map(() => { const word = laughWord(); mesh.add(word); return word; });
  }
  mesh._emoteFinger.visible = P.point > 0.55; mesh._emoteFinger.position.set(0, -(r.foreReach || 0.3) - 0.1, 0);
  // the whole body turns, tips and rolls about its middle, and whatever is lowest rests on the floor
  const middle = V(0, 0.9, 0);
  root.quaternion.copy(turn); root.position.copy(middle).sub(middle.clone().applyQuaternion(turn)); root.position.y = 0;
  root.position.y = -emoteLowest(mesh, [root]) + 0.012 * P.laugh * Math.abs(ha);
  const head = emoteHits(r, root);
  mesh._emoteHaHa.forEach((word, i) => {
    const beat = (t * 1.5 + i / 3) % 1; word.visible = P.laugh > 0.45;
    word.position.set(head.x + [-0.62, 0.66, -0.2][i], head.y + 0.2 + 0.32 * beat, head.z + 0.1); word.scale.setScalar(0.2 + 0.14 * beat); word.scale.y *= 0.75;
    word.material.opacity = clamp((P.laugh - 0.45) * 3, 0, 1) * Math.sin(Math.PI * beat);
  });
}
// ⛈️ DEPRESSION STORM, from Andy's "Extreme Depression" sheet: sags into a hunched heap, a rain cloud gathers over them and lifts them up,
// lightning strikes (a blink of skeleton), the cloud fades and they sink back, shake their head and stay slumped. Times are the SHEET's
// seconds; the emote plays 2.8 times slower.
// sink and lean: how folded the body is; legs swing, knee, spread; plant: hands to the floor, reach: how far out; red/blue: where the hands
// go otherwise; lift: metres up; cloud/fade: the cloud's size and how solid; raft: the puff under them; rain, dark, strike: the weather
const STORM = { slow: 2.8, middle: [0.88, 1.94, 4.6], bones: [1.553, 1.582], strikes: [1.49, 1.63] };   // (the cloud and the lightning, sheet 0.88-1.94, play 4.6 times slower than the sheet, the rest 2.8)
const stormSheetTime = t => { const [from, to, pace] = STORM.middle, a = from * STORM.slow, b = a + (to - from) * pace; return t < a ? t / STORM.slow : t < b ? from + (t - a) / pace : to + (t - b) / STORM.slow; };
const STORM_DOWN = { Lh: -1.85, Lk: 1.35, Lz: 0.32, Rh: -1.75, Rk: 1.25, Rz: 0.32 };       // sitting, feet out in front
const STORM_UP = { Lh: 0, Lk: 0, Lz: 0.06, Rh: 0, Rk: 0, Rz: 0.06 };
const STORM_KEYS = [
  [0.00, Object.assign({ yaw: 0, lean: 0, head: 0, turn: 0, plant: 0, reach: 0, red: [-0.45, 0.68, 0.04], blue: [0.45, 0.68, 0.02], lift: 0, shake: 0 }, STORM_UP)],
  [0.06, { yaw: -5, lean: 0.12, head: 0.2 }],
  [0.13, { lean: 0.3, head: 0.35, Lh: -0.55, Lk: 0.85, Rh: -0.45, Rk: 0.75, plant: 0.25 }],
  [0.19, { yaw: -28, head: 0.5, Lh: -1.3, Lk: 1.35, Rh: -1.2, Rk: 1.25, plant: 0.65 }],
  [0.28, Object.assign({ lean: 0.5, plant: 1, reach: 0.18 }, STORM_DOWN)],
  [0.44, { yaw: -42, lean: 0.8, head: 0.55, reach: 0.35 }],
  [0.52, { lean: 0.42, head: 0.5, reach: 0.12 }],                                                                  // gathers up for a moment...
  [0.63, { lean: 0.85, head: 0.6, reach: 0.3 }],
  [0.73, { lean: 1.28, head: 0.45, reach: 0.5, Lz: 0.42, Rz: 0.42 }],                                              // ...and goes all the way down
  [0.90, { lean: 1.24, head: 0.45 }],
  [1.06, { yaw: -26, lean: 0.9, head: 0.55, reach: 0.3, lift: 0 }],
  [1.28, { yaw: 0, lean: 0.55, head: 0.5, lift: 0.72, plant: 0.9 }],                                               // up on the cloud
  [1.40, { lean: 0.35, head: 0.2, lift: 0.6, plant: 0.4, red: [-0.68, 0.74, 0.22], blue: [0.68, 0.74, 0.22], Lh: -1.1, Lk: 1.4, Rh: -1.0, Rk: 1.3, shake: 0 }],
  [1.50, { lean: -0.16, head: -0.35, lift: 0.5, plant: 0, red: [-0.9, 0.95, 0.12], blue: [0.9, 0.95, 0.12], Lh: -0.2, Lk: 0.35, Lz: 0.25, Rh: 0.1, Rk: 0.2, Rz: 0.25, shake: 1 }],
  [1.57, { lean: 0, head: 0, red: [-0.78, 0.8, 0.08], blue: [0.78, 0.8, 0.08], Lh: 0, Lk: 0, Lz: 0.12, Rh: 0, Rk: 0, Rz: 0.12 }],
  [1.63, { lean: -0.38, head: -0.3, red: [-0.85, 1.2, 0.0], blue: [0.75, 0.7, 0.3], Lh: -0.9, Lk: 1.0, Rh: -0.3, Rk: 0.9, shake: 1 }],
  [1.75, { lean: 0.35, head: 0.35, lift: 0.4, plant: 0.4, shake: 0.35 }],
  [1.94, Object.assign({ yaw: -28, lean: 0.6, head: 0.55, lift: 0, plant: 1, reach: 0.2, shake: 0 }, STORM_DOWN)],
  [2.06, { yaw: -46, lean: 1.2, head: 0.5, reach: 0.48, Lz: 0.42, Rz: 0.42 }],
  [2.19, { lean: 1.22, head: 0.5 }],
  [2.31, { lean: 0.48, head: 0.5, reach: 0.15, Lz: 0.32, Rz: 0.32 }],                                              // a slow push up
  [2.38, { turn: -0.5 }],
  [2.44, { turn: 0.5 }],
  [2.50, { turn: -0.32, head: 0.65, lean: 0.55 }],
  [2.62, { yaw: -48, turn: 0, lean: 1.02, head: 0.55, reach: 0.42 }],
  [2.78, { lean: 0.98 }],
  [2.86, { yaw: -48, lean: 1.12, head: 0.5 }],                                                                              // a long sigh
  [3.00, { yaw: -36, lean: 0.75, head: 0.65, reach: 0.22, lift: 0 }],
  [3.14, Object.assign({ yaw: 0, lean: 0, head: 0, turn: 0, plant: 0, reach: 0, red: [-0.45, 0.68, 0.04], blue: [0.45, 0.68, 0.02], lift: 0, shake: 0 }, STORM_UP)],
];
const STORM_SKY = [                                          // the weather, on its own track
  [0.00, { cloud: 0, fade: 1, raft: 0, rain: 0, dark: 0, strike: 0 }],
  [0.78, { cloud: 0 }], [0.86, { rain: 0 }], [0.96, { cloud: 1 }], [1.04, { rain: 0.6 }], [1.10, { raft: 0 }], [1.18, { dark: 0 }], [1.26, { raft: 1, rain: 1 }],
  [1.38, { dark: 1, strike: 0 }], [1.45, { strike: 0.45 }], [1.50, { strike: 1 }], [1.55, { strike: 0.15 }], [1.63, { strike: 1 }], [1.70, { strike: 0.2, raft: 1 }], [1.76, { strike: 0, rain: 0.9 }],
  [1.84, { fade: 1, dark: 0.55 }], [1.92, { raft: 0 }], [2.04, { fade: 0, rain: 0.35 }], [2.24, { rain: 0 }],
  [3.14, { cloud: 1, fade: 0, raft: 0, rain: 0, dark: 0.5, strike: 0 }],
];
const stormNoise = n => { const x = Math.sin(n * 127.1 + 31.7) * 43758.5453; return x - Math.floor(x); };    // the same weather on every screen
function buildStorm(mesh) {
  const S = { cloudMat: new THREE.MeshLambertMaterial({ color: 0x9a90c8, transparent: true, flatShading: true }), glow: [] };
  const puff = (group, mat, x, y, z, r, flat = 0.72) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat); m.position.set(x, y, z); m.scale.y = flat; m.raycast = () => {}; group.add(m); };
  S.cloud = new THREE.Group(); S.raft = new THREE.Group();
  for (const [x, y, z, r] of [[0, 0.12, 0, 0.55], [-0.6, 0, 0.08, 0.42], [0.62, 0.02, -0.05, 0.44], [-1.02, -0.08, -0.05, 0.28], [1.04, -0.08, 0.06, 0.28], [-0.28, 0.3, -0.1, 0.36], [0.34, 0.28, 0.12, 0.34], [0, -0.05, 0.36, 0.34], [0.1, 0, -0.38, 0.34]]) puff(S.cloud, S.cloudMat, x, y, z, r);
  for (const [x, z, r] of [[0, 0, 0.5], [-0.52, 0.05, 0.34], [0.54, -0.03, 0.34], [-0.2, 0.34, 0.28], [0.24, -0.34, 0.28]]) puff(S.raft, S.cloudMat, x, 0, z, r, 0.5);
  S.rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.014, 0.26, 0.014), new THREE.MeshBasicMaterial({ color: 0xb8c4ff, transparent: true, opacity: 0.6, depthWrite: false }), 130);
  S.rain.frustumCulled = false; S.rain.raycast = () => {};
  const lit = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const rod = new THREE.BoxGeometry(1, 1, 1), violet = lit(0xa44cff, 0.95), white = lit(0xf4e4ff, 1);
  S.bolts = [0, 1, 2].map(() => Array.from({ length: 7 }, () => { const a = new THREE.Mesh(rod, violet), b = new THREE.Mesh(rod, white); a.raycast = b.raycast = () => {}; a.add(b); b.scale.set(0.36, 1, 0.36); return a; }));
  S.halo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 2), lit(0x8a2cff, 0.4)); S.pool = new THREE.Mesh(new THREE.CircleGeometry(1.35, 32), lit(0x7a24e8, 0.5)); S.pool.rotation.x = -Math.PI / 2;
  S.halo.raycast = S.pool.raycast = () => {};
  // the skeleton: a ghost of each body part with its bones in it, laid over the body for the blink the lightning lets you see through them
  const r = mesh._rig, ghost = lit(0x2a8cff, 0.35), bone = new THREE.MeshBasicMaterial({ color: 0xeafaff }), socket = new THREE.MeshBasicMaterial({ color: 0x06263c });
  const box = (group, mat, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.raycast = () => {}; m.userData.noSmooth = true; group.add(m); };
  const upper = BODY.upperArm, fore = r.foreReach || 0.3, thigh = BODY.thigh, shin = BODY.shin + BODY.bootH;
  const limb = (part, long, wide) => { const g = new THREE.Group(); box(g, ghost, wide, long, wide, 0, -long / 2, 0); box(g, bone, 0.045, long * 0.86, 0.045, 0, -long / 2, 0.01); for (const y of [-0.03, -long + 0.03]) box(g, bone, 0.1, 0.065, 0.075, 0, y, 0.01); return [part, g]; };
  const skull = new THREE.Group(); box(skull, ghost, 0.47, 0.47, 0.47, 0, 0, 0); box(skull, bone, 0.3, 0.26, 0.28, 0, 0.04, 0); box(skull, bone, 0.2, 0.09, 0.22, 0, -0.14, 0.02); for (const x of [-0.07, 0.07]) box(skull, socket, 0.08, 0.075, 0.02, x, 0.04, 0.15);
  const cage = new THREE.Group(); box(cage, ghost, 0.55, 0.66, 0.3, 0, 0, 0); box(cage, bone, 0.05, 0.64, 0.05, 0, 0, 0.02); for (let i = 0; i < 4; i++) box(cage, bone, 0.42 - i * 0.045, 0.036, 0.2, 0, 0.23 - i * 0.12, 0.03); box(cage, bone, 0.32, 0.08, 0.14, 0, -0.29, 0.02);
  S.skeleton = [[r.head, skull], [r.torso, cage], limb(r.armL, upper, 0.2), limb(r.elbowL, fore, 0.18), limb(r.armR, upper, 0.2), limb(r.elbowR, fore, 0.18), limb(r.legL, thigh, 0.22), limb(r.kneeL, shin, 0.21), limb(r.legR, thigh, 0.22), limb(r.kneeR, shin, 0.21)];
  S.all = [S.cloud, S.raft, S.rain, S.halo, S.pool, ...S.bolts.flat(), ...S.skeleton.map(p => p[1])];
  for (const o of S.all) { o.visible = false; mesh.add(o); }
  return S;
}
function poseStorm(mesh, root, seconds) {
  const r = mesh._rig, s = stormSheetTime(seconds), P = emoteKeys(STORM_KEYS, s), W = emoteKeys(STORM_SKY, s), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp;
  const S = mesh._emoteStorm || (mesh._emoteStorm = buildStorm(mesh));
  const jolt = n => (stormNoise(Math.floor(seconds * 24) + n) - 0.5) * P.shake;
  emoteLegs(r, P);
  r.legL.rotation.x += 0.12 * jolt(2); r.legR.rotation.x += 0.12 * jolt(4);
  const breath = 0.018 * Math.sin(seconds * 2.4);
  emoteUpperBody(mesh, root, P.lean + breath + 0.1 * jolt(1), 0.1 * jolt(2), BODY.waist);
  emoteTurnAbout(r.head, new THREE.Quaternion().setFromEuler(new THREE.Euler(P.head, P.turn, 0, 'YXZ')), r.headPivot || BODY.torsoTop);
  for (const [side, arm, spot] of [[-1, r.armL, V(P.red0, P.red1, P.red2)], [1, r.armR, V(P.blue0, P.blue1, P.blue2)]]) {
    const floor = V(arm.position.x * 0.85, arm.position.y - 0.56 + P.reach * 0.35, arm.position.z + 0.14 + P.reach * 0.7);
    emoteArmTo(r, side, spot.lerp(floor, clamp(P.plant, 0, 1)).add(V(0.08 * jolt(side + 7), 0.08 * jolt(side + 9), 0)), V(side * 0.45, -0.25, -1));
  }
  root.rotation.y = THREE.MathUtils.degToRad(P.yaw); root.position.set(0.05 * jolt(11), 0, 0.05 * jolt(12));
  const feetDown = -emoteLowest(mesh, [root]), up = P.lift + (P.lift > 0.2 ? 0.04 * Math.sin(seconds * 3.1) : 0);
  root.position.y = feetDown + up;
  // the weather
  const high = 2.55 + up * 0.7, size = clamp(W.cloud, 0, 1), solid = clamp(W.fade, 0, 1), strike = clamp(W.strike, 0, 1), flick = strike > 0.35 && stormNoise(Math.floor(seconds * 18)) > 0.25;
  const tint = new THREE.Color(0xa49ad4).lerp(new THREE.Color(0x3e3a5c), clamp(W.dark, 0, 1));
  S.cloudMat.color.copy(tint); S.cloudMat.emissive.setHex(0x6a1ec8).multiplyScalar(flick ? strike * 0.8 : 0.08 * W.dark); S.cloudMat.opacity = solid * clamp(size * 3, 0, 1);
  S.cloud.visible = size > 0.02 && solid > 0.02; S.cloud.position.set(0, high, 0); S.cloud.scale.setScalar((0.2 + 0.8 * size) * (1 + 0.025 * Math.sin(seconds * 2)));
  const raft = clamp(W.raft, 0, 1) * solid; S.raft.visible = raft > 0.02; S.raft.position.set(0, Math.max(0.16, up - 0.14), 0); S.raft.scale.setScalar(0.3 + 0.7 * raft);
  S.rain.visible = W.rain > 0.02;
  if (S.rain.visible) {
    const drop = new THREE.Object3D(), many = Math.round(S.rain.instanceMatrix.count * clamp(W.rain, 0, 1));
    for (let i = 0; i < S.rain.instanceMatrix.count; i++) {
      const a = stormNoise(i) * Math.PI * 2, far = 0.25 + Math.sqrt(stormNoise(i + 200)) * 1.0, fall = (seconds * (1.5 + stormNoise(i + 400) * 0.6) + stormNoise(i + 600)) % 1;
      drop.position.set(Math.cos(a) * far, 0.13 + (high - 0.45) * (1 - fall), Math.sin(a) * far * 0.6); drop.scale.setScalar(i < many ? 1 : 0); drop.updateMatrix(); S.rain.setMatrixAt(i, drop.matrix);
    }
    S.rain.instanceMatrix.needsUpdate = true;
  }
  // bolts: two flickering at the cloud's edges once it is dark, and the big one onto them at each strike
  const beat = Math.floor(seconds * 14);
  S.bolts.forEach((pieces, b) => {
    const onThem = b === 2, shown = onThem ? flick : S.cloud.visible && W.rain > 0.5 && (flick || stormNoise(beat * 3 + b) > 0.84);
    const top = V(onThem ? 0 : (b ? 0.8 : -0.8), high - 0.3, onThem ? 0.1 : 0.15), end = onThem ? V(0, up + 0.75, 0.15) : V((b ? 1.05 : -1.05), 0.5 + stormNoise(beat + b) * 0.5, 0.2);
    let last = top.clone();
    pieces.forEach((piece, i) => {
      const k = (i + 1) / pieces.length, next = top.clone().lerp(end, k);
      if (i < pieces.length - 1) next.add(V((stormNoise(beat * 11 + b * 7 + i) - 0.5) * 0.46, (stormNoise(beat * 13 + i) - 0.5) * 0.1, (stormNoise(beat * 17 + i) - 0.5) * 0.2));
      const along = next.clone().sub(last), wide = (onThem ? 0.085 : 0.045) * (1 - 0.55 * k);
      piece.visible = shown; piece.position.copy(last).addScaledVector(along, 0.5); piece.scale.set(wide, along.length() * 1.06, wide); piece.quaternion.setFromUnitVectors(V(0, 1, 0), along.normalize()); last = next;
    });
  });
  S.halo.visible = strike > 0.3; S.halo.position.set(0, up + 0.65, 0); S.halo.material.opacity = 0.34 * strike * (flick ? 1 : 0.55); S.halo.scale.set(1, 1.15, 0.9);
  S.pool.visible = strike > 0.1; S.pool.position.set(0, 0.025, 0); S.pool.material.opacity = 0.4 * strike;
  const bones = s >= STORM.bones[0] && s < STORM.bones[1];
  if (bones) { mesh.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(mesh.matrixWorld).invert(); for (const [part, group] of S.skeleton) { new THREE.Matrix4().multiplyMatrices(inv, part.matrixWorld).decompose(group.position, group.quaternion, group.scale); group.visible = true; } }
  else for (const [, group] of S.skeleton) group.visible = false;
  root.visible = !bones;
  // the thunder, once for each strike, for the one doing it
  const before = mesh._stormAt ?? s; mesh._stormAt = s;
  if (mesh === SOCIAL_VIEW.actor && STORM.strikes.some(at => before < at && s >= at)) playEquipSound('thunder');
  emoteHits(r, root);
}
// 🌀 VOID PORTAL ESCAPE, from Andy's analysis sheet: raise a hand, summon, a purple ring opens behind them and pulls the loose rocks in,
// they turn and walk into it, it collapses into sparks, and they land back where they started in a crouch, stand, turn and fold their
// arms. Built the way Andy asked: the sheet's 13 key poses (every 0.5 s) first, then the poses half way between them, and again half way
// between those wherever the motion is busy. Times are the SHEET's seconds; it plays 1.6 times slower.
const VOID = { slow: 1.6, center: [0, 1.46, -0.85], hidden: [3.03, 4.49] };
const VOID_KEYS = [
  [0.00, { yaw: 0, z: 0, lean: 0, head: 0, walk: 0, plant: 0, Lh: 0, Lk: 0, Lz: 0.06, Rh: 0, Rk: 0, Rz: 0.06, red: [-0.45, 0.68, 0.04], blue: [0.45, 0.68, 0.02] }],      // 1 idle
  [0.25, { red: [-0.5, 1.02, 0.12], head: -0.04 }],
  [0.50, { yaw: -6, lean: -0.03, head: -0.08, red: [-0.5, 1.42, 0.22] }],                                                                                               // 2 raise a hand
  [0.75, { red: [-0.48, 1.34, 0.2], blue: [0.5, 0.86, 0.1] }],
  [1.00, { yaw: 8, lean: -0.05, head: -0.05, red: [-0.45, 0.72, 0.05], blue: [0.78, 1.28, 0.55] }],                                                                      // 3 summon
  [1.25, { blue: [0.82, 1.26, 0.5], yaw: 11 }],
  [1.50, { yaw: 14, lean: 0.02, Lz: 0.2, Rz: 0.2, red: [-0.5, 0.75, 0.12], blue: [0.86, 1.22, 0.45] }],                                                                 // 4 the portal forms
  [1.75, { yaw: 8 }],
  [2.00, { yaw: 0, head: -0.1, Lz: 0.12, Rz: 0.12, red: [-0.5, 1.4, 0.18], blue: [0.45, 0.7, 0.04] }],                                                                  // 5 open
  [2.25, { yaw: -5, red: [-0.32, 0.78, 0.04], blue: [0.8, 1.18, 0.5] }],                                                                                                // 5' pulling the rocks in
  [2.50, { yaw: 40, head: 0, red: [-0.5, 0.72, 0.06], blue: [0.55, 1.0, 0.35] }],                                                                                       // 6 turns to the ring
  [2.62, { yaw: 112 }],
  [2.72, { yaw: 180, z: 0, walk: 0, blue: [0.5, 0.74, 0.05] }],
  [2.82, { walk: 1 }],
  [3.05, { z: -1.75, walk: 1 }],                                                                                                                                        // 7 gone through
  [4.40, { z: -1.75, yaw: 180, walk: 1 }],
  [4.42, { z: 0, yaw: 20, walk: 0, lean: 0, plant: 0 }],
  [4.50, { yaw: 20, lean: 0.55, head: 0.3, plant: 0.7, Lh: -1.3, Lk: 2.0, Lz: 0.3, Rh: -1.25, Rk: 1.95, Rz: 0.3 }],                                                     // 10 lands crouched
  [4.75, { yaw: -10, lean: 0.4, head: 0.15, plant: 0.4, Lh: -0.9, Lk: 1.4, Rh: -0.85, Rk: 1.3 }],
  [5.00, { yaw: -35, lean: 0, head: 0, plant: 0, Lh: -0.12, Lk: 0.22, Lz: 0.12, Rh: 0.05, Rk: 0.1, Rz: 0.12, red: [-0.6, 0.95, 0.3], blue: [0.45, 0.7, 0.04] }],         // 11 stands and turns
  [5.25, { yaw: -46, red: [-0.72, 1.05, 0.42] }],
  [5.50, { yaw: -20, head: -0.05, red: [-0.55, 0.85, 0.2] }],
  [5.75, { yaw: -6, red: [0.15, 1.05, 0.3], blue: [-0.15, 1.1, 0.34] }],
  [6.00, { yaw: 0, head: 0, red: [0.2, 1.05, 0.3], blue: [-0.2, 1.1, 0.34], Lz: 0.12, Rz: 0.12 }],                                                                       // 12 arms folded
  [6.30, { red: [0.2, 1.05, 0.3], blue: [-0.2, 1.1, 0.34] }],
  [6.70, { yaw: 0, head: 0, lean: 0, red: [-0.45, 0.68, 0.04], blue: [0.45, 0.68, 0.02], Lh: 0, Lk: 0, Lz: 0.06, Rh: 0, Rk: 0, Rz: 0.06 }],
];
const VOID_FX = [                                            // the effects, on their own track
  [0.00, { portal: 0, floor: 0, rocks: 0, pull: 0, sparks: 0, burst: 0, blue: 0, red: 0 }],
  [0.85, { blue: 0 }], [1.00, { blue: 1 }], [1.70, { blue: 0.8 }], [2.00, { blue: 0 }],
  [1.40, { portal: 0 }], [1.55, { portal: 0.25 }], [1.80, { portal: 0.7 }], [2.00, { portal: 1 }], [3.00, { portal: 1.05 }], [3.30, { portal: 1 }], [3.50, { portal: 0.6 }], [3.90, { portal: 0.14 }], [4.20, { portal: 0 }],
  [1.70, { floor: 0 }], [2.00, { floor: 0.7 }], [3.20, { floor: 0.7 }], [3.80, { floor: 0 }],
  [1.85, { rocks: 0 }], [2.20, { rocks: 1 }], [3.20, { rocks: 1 }], [3.40, { rocks: 0 }],
  [2.20, { pull: 0 }], [3.15, { pull: 1 }],
  [3.30, { sparks: 0 }], [3.55, { sparks: 1 }], [4.40, { sparks: 0.6 }], [4.80, { sparks: 0 }],
  [4.44, { burst: 0 }], [4.52, { burst: 1 }], [5.0, { burst: 0 }],
  [4.85, { red: 0 }], [5.00, { red: 1 }], [5.60, { red: 0.7 }], [5.85, { red: 0 }],
  [6.70, { portal: 0, floor: 0, rocks: 0, pull: 0, sparks: 0, burst: 0, blue: 0, red: 0 }],
];
function voidTexture() {                                     // streaks of light swirling round a ring, drawn once
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256);
  const rnd = n => { const x = Math.sin(n * 91.7 + 13.3) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < 120; i++) {
    const rad = 150 + rnd(i) * 100, start = rnd(i + 300) * 6.283, span = 0.25 + rnd(i + 600) * 0.9, hot = rnd(i + 900) > 0.6;
    g.beginPath(); g.arc(0, 0, rad, start, start + span); g.lineWidth = 2 + rnd(i + 1200) * (hot ? 9 : 5); g.lineCap = 'round';
    g.strokeStyle = hot ? 'rgba(235,205,255,' + (0.45 + rnd(i) * 0.5) + ')' : 'rgba(170,80,255,' + (0.3 + rnd(i) * 0.5) + ')'; g.stroke();
  }
  const fade = g.createRadialGradient(0, 0, 120, 0, 0, 256); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.15, 'rgba(0,0,0,0)'); fade.addColorStop(0.85, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(-256, -256, 512, 512);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return map;
}
function voidGlow() {                                        // a soft purple-white spot, for the hand
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,245,255,1)'); grad.addColorStop(0.25, 'rgba(210,130,255,0.85)'); grad.addColorStop(1, 'rgba(120,30,220,0)'); g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const spot = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); spot.userData.sharedGeo = true; spot.raycast = () => {}; return spot;
}
function buildVoid(mesh) {
  const lit = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const F = { portal: new THREE.Group(), debris: [], hands: [voidGlow(), voidGlow()] };
  F.hole = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), new THREE.MeshBasicMaterial({ color: 0x0a0418, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  F.swirl = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: voidTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  F.rim = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.055, 8, 72), lit(0xcf8bff, 0.95)); F.rim2 = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.022, 6, 72), lit(0x9a46ff, 0.8));
  F.portal.add(F.hole, F.swirl, F.rim, F.rim2);
  F.pool = new THREE.Group(); for (const [a, b, o] of [[0.55, 0.6, 0.9], [0.95, 1.0, 0.7], [1.3, 1.34, 0.45]]) { const ring = new THREE.Mesh(new THREE.RingGeometry(a, b, 48), lit(0xa44cff, o)); ring.rotation.x = -Math.PI / 2; F.pool.add(ring); }
  const glowDisc = new THREE.Mesh(new THREE.CircleGeometry(1.3, 48), lit(0x6a20d8, 0.22)); glowDisc.rotation.x = -Math.PI / 2; F.pool.add(glowDisc);
  F.burst = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 56), lit(0xd9a0ff, 0.9)); F.burst.rotation.x = -Math.PI / 2;
  const shard = new THREE.MeshLambertMaterial({ color: 0x6a52a8, emissive: 0x2a1060, flatShading: true });
  for (let i = 0; i < 10; i++) { const r = 0.12 + (Math.sin(i * 12.9) * 0.5 + 0.5) * 0.12, rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), shard); rock.scale.set(1, 1.4, 0.8); rock.raycast = () => {}; F.debris.push(rock); }
  F.sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.032, 0.032, 0.12), lit(0x9b4dff, 0.7), 80); F.sparks.frustumCulled = false; F.sparks.raycast = () => {};
  F.all = [F.portal, F.pool, F.burst, ...F.debris, F.sparks, ...F.hands];
  for (const o of F.all) { o.visible = false; mesh.add(o); }
  return F;
}
function poseVoidEscape(mesh, root, seconds) {
  const r = mesh._rig, s = seconds / VOID.slow, P = emoteKeys(VOID_KEYS, s), W = emoteKeys(VOID_FX, s), V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp, TAU = Math.PI * 2;
  const F = mesh._emoteVoid || (mesh._emoteVoid = buildVoid(mesh)), here = V(...VOID.center);
  const walkPhase = clamp(-P.z, 0, 3) / 0.5 * Math.PI, step = Math.sin(walkPhase) * P.walk;
  emoteLegs(r, P, [0.55 * step, -0.55 * step], [0.7 * Math.max(0, -step) * P.walk, 0.7 * Math.max(0, step) * P.walk]);
  emoteUpperBody(mesh, root, P.lean, 0, BODY.waist);
  emoteTurnAbout(r.head, new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), P.head), r.headPivot || BODY.torsoTop);
  const reach = (side, arm, spot) => { const floor = V(arm.position.x * 1.15, arm.position.y - 0.56, arm.position.z + 0.2); return spot.lerp(floor, clamp(P.plant, 0, 1)); };
  const swing = P.walk * 0.24 * Math.sin(walkPhase);
  emoteArmTo(r, -1, reach(-1, r.armL, V(P.red0, P.red1, P.red2 - swing * (P.red1 < 0.8 ? 1 : 0))), V(-1, -0.2, -0.5));
  emoteArmTo(r, 1, reach(1, r.armR, V(P.blue0, P.blue1, P.blue2 + swing * (P.blue1 < 0.8 ? 1 : 0))), V(1, -0.2, -0.5));
  root.rotation.y = THREE.MathUtils.degToRad(P.yaw); root.position.set(0, 0, P.z);
  root.position.y = -emoteLowest(mesh, [root]);
  const shown = !(s >= VOID.hidden[0] && s < VOID.hidden[1]); root.visible = shown;
  // the effects: the ring behind them, the circle on the floor, the rocks and sparks, and a spot of light on the hand that is working
  const size = clamp(W.portal, 0, 1.15), spin = s * 2.2;
  F.portal.visible = size > 0.02; F.portal.position.copy(here); F.portal.scale.setScalar(Math.max(0.01, size));
  F.swirl.rotation.z = -spin * 1.4; F.rim.rotation.z = spin; F.rim2.rotation.z = -spin * 0.6; F.rim.material.opacity = 0.7 + 0.25 * Math.sin(s * 14); F.hole.material.opacity = 0.9 * clamp(size * 1.4, 0, 1);
  F.pool.visible = W.floor > 0.02; F.pool.position.set(0, 0.025, P.z * 0 - 0.05); F.pool.scale.setScalar(0.85 + 0.15 * Math.sin(s * 6)); F.pool.children.forEach((c, i) => { c.material.opacity = clamp(W.floor, 0, 1) * [0.9, 0.7, 0.45, 0.22][i]; });
  const out = (s - 4.45) / 0.55; F.burst.visible = W.burst > 0.02; F.burst.position.set(0, 0.03, 0); F.burst.scale.setScalar(0.6 + 2.6 * clamp(out, 0, 1)); F.burst.material.opacity = clamp(W.burst, 0, 1) * (1 - clamp(out, 0, 1) * 0.6);
  const pull = clamp(W.pull, 0, 1), many = F.debris.length;
  F.debris.forEach((rock, i) => {
    const a = i / many * TAU + 0.6 * Math.sin(i), far = 1.5 + 0.9 * ((i * 37) % 10) / 10, high = 0.45 + 1.7 * ((i * 53) % 10) / 10, drift = Math.sin(s * 1.3 + i) * 0.06;
    const turn = a + s * (0.35 + 0.1 * (i % 3)) + pull * 3.2, reachIn = far * (1 - pull) + 0.1;
    rock.visible = W.rocks > 0.02 && pull < 0.99;
    rock.position.set(here.x + Math.cos(turn) * reachIn, here.y + (high - here.y) * (1 - pull) + drift, here.z + Math.sin(turn) * reachIn * 0.7 - 0.2 * (1 - pull));
    rock.rotation.set(s * (1.2 + i * 0.1), s * (0.9 + i * 0.13), i); rock.scale.setScalar(clamp(W.rocks, 0, 1) * (1 - 0.75 * pull));
  });
  F.sparks.visible = W.sparks > 0.02 || W.burst > 0.02;
  if (F.sparks.visible) {
    const one = new THREE.Object3D(), floorMode = s >= 4.44;
    for (let i = 0; i < 80; i++) {
      const a = stormNoise(i) * TAU, v = 0.5 + stormNoise(i + 100) * 1.2, up = (stormNoise(i + 200) - 0.5);
      const grow = floorMode ? (s - 4.44) : (s - 3.3);
      if (floorMode) one.position.set(Math.cos(a) * v * grow * 2.0, 0.06 + Math.abs(up) * 0.9 * grow * 1.6, Math.sin(a) * v * grow * 2.0);
      else one.position.set(here.x + Math.cos(a) * (0.3 + v * grow * 0.9), here.y + Math.sin(a) * (0.3 + v * grow * 0.9) + 0.2 * grow, here.z + up * 0.5);
      one.lookAt(one.position.x + Math.cos(a), one.position.y + up, one.position.z + Math.sin(a)); one.scale.setScalar(clamp(floorMode ? W.burst * 1.4 : W.sparks, 0, 1) * (0.6 + stormNoise(i + 300) * 0.8)); one.updateMatrix(); F.sparks.setMatrixAt(i, one.matrix);
    }
    F.sparks.instanceMatrix.needsUpdate = true;
  }
  mesh.updateWorldMatrix(true, true);
  [[r.elbowR, W.blue, F.hands[0]], [r.elbowL, W.red, F.hands[1]]].forEach(([elbow, power, spot]) => {
    spot.visible = power > 0.03 && shown;
    if (spot.visible) { spot.position.copy(mesh.worldToLocal(elbow.localToWorld(V(0, -(r.foreReach || 0.3) - 0.06, 0)))); spot.scale.setScalar(clamp(power, 0, 1) * (0.34 + 0.08 * Math.sin(s * 30))); }
  });
  const sound = (mesh._voidAt ?? s); mesh._voidAt = s;
  if (mesh === SOCIAL_VIEW.actor && [1.55, 3.05].some(at => sound < at && s >= at)) playEquipSound('warp');
  emoteHits(r, root);
}
function poseEmotePack(mesh, root, def, t) {
  const r = mesh._rig, S = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp, TAU = Math.PI * 2, sin = Math.sin;
  const ease = def.ease || 0.28, k = S(t, 0, ease) * S(def.duration / 1000 - t, 0, ease);     // in from standing, and back to it
  // start from a body standing straight, whatever the walk or the weapon stance left
  for (const part of root.children) { if (part._baseY !== undefined) part.position.y = part._baseY; if (part._stanceBaseZ !== undefined) part.position.z = part._stanceBaseZ; }
  for (const j of [r.torso, r.neck, r.head, r.pelvis, r.legL, r.legR, r.kneeL, r.kneeR, r.footL, r.footR, r.wristL, r.wristR]) j?.rotation.set(0, 0, 0);
  for (const [s, arm, elbow] of [[-1, r.armL, r.elbowL], [1, r.armR, r.elbowR]]) { arm.rotation.set(0, 0, s * 0.06); elbow.rotation.set(-0.1, 0, 0); }
  const head = (pitch, yaw = 0, roll = 0) => emoteTurnAbout(r.head, new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')), r.headPivot || BODY.torsoTop);
  const arm = (s, hand, pole, w = k) => emoteArm(r, s, hand, pole, w);
  const dipLegs = dip => {                                    // knees give, feet stay flat and under the hips
    const bend = Math.acos(1 - Math.min(0.2, Math.max(0, dip)) / 0.53);
    for (const [leg, knee, foot] of [[r.legL, r.kneeL, r.footL], [r.legR, r.kneeR, r.footR]]) { leg.rotation.x = -bend; knee.rotation.x = 2 * bend; foot.rotation.x = -bend; }
    root.position.y -= Math.max(0, dip);
  };
  if (def.id === 'wave') {
    arm(1, [0.60 + 0.15 * sin(t * TAU * 1.8), 1.72, 0.08], [0.6, -1, 0]);
    head(0, 0, -0.1 * k); emoteUpperBody(mesh, root, 0, -0.04 * k, BODY.waist);
  } else if (def.id === 'nod') {
    head(0.46 * k * (0.5 - 0.5 * Math.cos(t * TAU * 1.5)));
  } else if (def.id === 'shake') {
    head(0, 0.7 * k * sin(t * TAU * 1.3));
  } else if (def.id === 'salute') {
    arm(-1, [-0.25, 1.66, 0.22], [-1, 0, 0.1]);
    emoteUpperBody(mesh, root, -0.05 * k, 0, BODY.waist);
  } else if (def.id === 'point') {
    const jab = 0.06 * Math.max(0, sin(t * TAU * 1.4));
    arm(1, [0.82 + jab, 1.23 + 0.3 * jab, 0.26], [0, -1, 0]);
    head(0, 0.5 * k);
  } else if (def.id === 'shrug') {
    const lift = 0.5 - 0.5 * Math.cos(t * TAU * 0.9);
    for (const s of [-1, 1]) arm(s, [s * 0.68, 1.28 + 0.12 * lift, 0.18], [s * 0.2, -1, -0.1]);
    r.armL.position.y += 0.05 * lift * k; r.armR.position.y += 0.05 * lift * k;
    head(0, 0, 0.17 * k);
  } else if (def.id === 'clap') {
    const open = Math.pow(Math.abs(sin(t * Math.PI * 2.8)), 0.6);
    for (const s of [-1, 1]) arm(s, [s * (0.10 + 0.2 * open), 1.12, 0.40], [s, -0.7, 0]);
    head(0.09 * k * (1 - open));
  } else if (def.id === 'cheer') {
    const hop = Math.abs(sin(t * Math.PI * 2.2));
    for (const s of [-1, 1]) arm(s, [s * (0.68 - 0.07 * hop), 1.66 + 0.08 * hop, 0.06], [s, -0.3, 0]);
    head(-0.16 * k);
    dipLegs(0.09 * k * Math.pow(1 - hop, 2));
    root.position.y += 0.2 * k * Math.max(0, hop - 0.4);
  } else if (def.id === 'laugh') {
    const shake = sin(t * TAU * 3.2);
    for (const s of [-1, 1]) arm(s, [s * 0.13, 0.94, 0.31], [s, 0, -0.2]);
    head((0.08 - 0.14 * shake) * k);
    emoteUpperBody(mesh, root, (0.46 + 0.09 * shake) * k, 0.03 * sin(t * TAU * 0.8) * k, BODY.waist);
    dipLegs((0.025 + 0.012 * shake) * k);
  } else if (def.id === 'thumbs_up') {
    const pump = Math.max(0, sin(t * TAU * 1.5));
    arm(1, [0.70, 1.20 + 0.06 * pump, 0.30], [0.2, -1, 0]);
    head(0.14 * pump * k); emoteUpperBody(mesh, root, 0, -0.03 * k, BODY.waist);
  } else if (def.id === 'sit') {
    const seat = 0.12, drop = (BODY.hip - seat) * k;           // the hip's height with a thigh lying on the floor
    for (const [leg, knee, foot, hip, bend] of [[r.legL, r.kneeL, r.footL, -1.92, 0.80], [r.legR, r.kneeR, r.footR, -1.82, 0.62]]) {
      leg.rotation.set(hip * k, 0, 0); knee.rotation.x = bend * k; foot.rotation.x = -0.6 * (hip + bend) * k;
    }
    for (const s of [-1, 1]) arm(s, [s * 0.47, 0.70, -0.08], [s, 0, -0.5]);
    head(0, 0.28 * sin(t * 0.9) * k);
    emoteUpperBody(mesh, root, (-0.14 + 0.015 * sin(t * 2)) * k, 0, BODY.hip);
    root.position.y -= drop;
    r.hitHeadOff -= drop; r.hitBodyOff -= drop; r.hitHeadZ = L(r.hitHeadZ || 0, -0.13, k); r.hitBodyZ = L(r.hitBodyZ || 0, -0.06, k);   // shots meet the body where it is drawn
  } else if (def.id === 'lie_down') {
    const half = r.halfDepth || 0.12;                         // on its back, head behind, centred where it stood
    for (const [s, a] of [[-1, r.armL], [1, r.armR]]) a.rotation.set(0, 0, s * L(0.06, 0.13, k));
    r.head.position.z += Math.max(0, (r.headHalf || 0.23) - half) * k;       // the head is deeper than the chest: it rests on the floor, not in it
    root.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2 * k, 0, 0));
    root.position.set(0, half * k + 0.006 * sin(t * 2.2) * k, 0.9 * k);
    r.hitHeadOff = L(r.hitHeadOff, 0.2, k); r.hitBodyOff = L(r.hitBodyOff, 0.15, k); r.hitHeadZ = L(r.hitHeadZ || 0, -0.66, k); r.hitBodyZ = L(r.hitBodyZ || 0, -0.12, k);
  } else if (def.id === 'backflip') {
    // Andy's guide: crouch, spring, one even turn backward (about the middle of the body), land in a crouch, stand up.
    const air = THREE.MathUtils.clamp((t - 0.34) / 0.68, 0, 1), lift = 4.4 * air * (1 - air), spin = TAU * L(air, S(air, 0, 1), 0.2);
    const tuck = S(air, 0.08, 0.34) * (1 - S(air, 0.66, 0.92)), crouch = S(t, 0.04, 0.26) * (1 - S(t, 0.30, 0.42)), land = S(t, 0.94, 1.03) * (1 - S(t, 1.12, 1.45));
    // the arms: back in the crouch, thrown up for the jump, in to the knees, then out in front to catch the landing  [time, shoulder, elbow]
    const KEYS = [[0, 0, -0.1], [0.26, 0.95, -0.5], [0.42, -2.85, -0.15], [0.60, -1.15, -1.15], [0.78, -1.05, -1.15], [0.96, -1.7, -0.35], [1.10, -1.2, -0.3], [1.45, 0, -0.1], [9, 0, -0.1]];
    let i = 0; while (t > KEYS[i + 1][0]) i++;
    const u = S(t, KEYS[i][0], KEYS[i + 1][0]), shoulder = L(KEYS[i][1], KEYS[i + 1][1], u), bent = L(KEYS[i][2], KEYS[i + 1][2], u);
    for (const [s, a, e] of [[-1, r.armL, r.elbowL], [1, r.armR, r.elbowR]]) { a.rotation.set(shoulder, 0, s * 0.1); e.rotation.set(bent, 0, 0); }
    dipLegs(0.19 * crouch + 0.16 * land);
    for (const [leg, knee, foot] of [[r.legL, r.kneeL, r.footL], [r.legR, r.kneeR, r.footR]]) { leg.rotation.x -= 1.7 * tuck; knee.rotation.x += 2.05 * tuck; foot.rotation.x -= 0.25 * tuck; }
    head((-0.3 * S(air, 0, 0.15) * (1 - tuck) * (1 - S(air, 0.5, 0.7)) + 0.25 * tuck) * k);
    emoteUpperBody(mesh, root, 0.45 * crouch + 0.35 * land + 0.3 * tuck, 0, BODY.waist);
    const mid = BODY.hip + 0.1;
    root.quaternion.setFromEuler(new THREE.Euler(-spin, 0, 0));
    root.position.set(0, root.position.y + mid * (1 - Math.cos(spin)) + lift, mid * Math.sin(spin));
    if (air > 0 && air < 1) for (const [off, z] of [['hitHeadOff', 'hitHeadZ'], ['hitBodyOff', 'hitBodyZ']]) {   // shots meet the body where it is drawn
      const above = r[off] - mid; r[off] = mid + above * Math.cos(spin) + lift; r[z] = -above * Math.sin(spin);
    }
  } else if (def.id === 'dab') {
    const bounce = Math.max(0, sin(t * TAU * 2));
    arm(1, [0.88, 1.74 + 0.03 * bounce, 0.02], [0.2, -1, 0]);            // one arm straight out and up
    arm(-1, [0.16, 1.50, 0.36], [-1, 0.35, 0.1]);                       // the other folded across the face, pointing the same way
    head(0.42 * k, -0.35 * k, 0.12 * k);
    emoteUpperBody(mesh, root, 0.12 * k, -0.1 * k, BODY.waist);
    dipLegs((0.05 + 0.015 * bounce) * k);
  } else if (def.id === 'facepalm') {
    const sway = sin(t * TAU * 0.55);
    arm(1, [-0.05 + 0.03 * sway, 1.50, 0.37], [0.7, -1, 0.25]);
    head(0.34 * k, 0.13 * sway * k);
    emoteUpperBody(mesh, root, 0.12 * k, 0, BODY.waist);
  } else if (def.id === 'bow') {
    const down = S(t, 0.2, 0.95) * (1 - S(t, 1.9, 2.65)), pitch = 0.9 * down;
    arm(1, [0.02, 0.98, 0.30], [1, 0, 0]);                               // a hand across the middle, the other behind the back
    arm(-1, [-0.12, 0.92, -0.27], [-1, 0, -0.4]);
    head(0.18 * down);
    emoteUpperBody(mesh, root, pitch, 0, BODY.waist);
    for (const [off, z] of [['hitHeadOff', 'hitHeadZ'], ['hitBodyOff', 'hitBodyZ']]) {
      const above = r[off] - BODY.waist; if (above <= 0) continue; r[off] = BODY.waist + above * Math.cos(pitch); r[z] = (r[z] || 0) + above * Math.sin(pitch);
    }
  } else if (def.id === 'heart') {
    const beat = Math.pow(Math.max(0, sin(t * TAU * 1.4)), 3);
    for (const s of [-1, 1]) arm(s, [s * 0.11, 1.02, 0.42], [s, -0.45, 0]);
    head(0, 0, 0.16 * k * sin(t * TAU * 0.5));
    if (!mesh._emoteHeart) {
      const line = new THREE.Shape(); line.moveTo(0, -0.17); line.bezierCurveTo(-0.28, 0.0, -0.2, 0.2, 0, 0.08); line.bezierCurveTo(0.2, 0.2, 0.28, 0.0, 0, -0.17);
      const heart = new THREE.Mesh(new THREE.ExtrudeGeometry(line, { depth: 0.06, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: 0xff2f6a }));
      heart.userData.noSmooth = true; heart.raycast = () => {}; mesh.add(heart); mesh._emoteHeart = heart;
    }
    const heart = mesh._emoteHeart; heart.visible = k > 0.4; heart.position.set(0, 1.12 + 0.02 * sin(t * 4), 0.52); heart.scale.setScalar((0.85 + 0.28 * beat) * k);
  } else if (def.id === 'jumping_jacks') {
    const open = (0.5 - 0.5 * Math.cos(t * TAU * 1.5)) * k;
    for (const [s, a, e, leg, foot] of [[-1, r.armL, r.elbowL, r.legL, r.footL], [1, r.armR, r.elbowR, r.legR, r.footR]]) {
      a.rotation.set(0, 0, s * (0.06 + 2.7 * open)); e.rotation.set(-0.1, 0, 0); leg.rotation.z = s * 0.34 * open; foot.rotation.z = -s * 0.34 * open;
    }
    root.position.y += k * (0.17 * Math.abs(sin(t * TAU * 1.5)) - 0.04 * open);
  } else if (def.id === 'windmill') {
    poseWindmill(mesh, root, t);
  } else if (def.id === 'katana_combo') {
    poseKatanaCombo(mesh, root, t);
  } else if (def.id === 'emo_laugh') {
    poseLaugh(mesh, root, t);
  } else if (def.id === 'storm') {
    poseStorm(mesh, root, t);
  } else if (def.id === 'void_portal') {
    poseVoidEscape(mesh, root, t);
  }
  // The hand: a closed fist with the fingers' creases to the front, and a short thumb on the INNER edge of its top. (A lone upright
  // block in the middle of the arm's end read as a different finger altogether.) It stays upright whatever the arm does.
  if (def.id === 'thumbs_up') {
    if (!mesh._emoteThumb) {
      const tone = new THREE.Color(r.handColor);
      const skin = new THREE.MeshLambertMaterial({ color: tone }), crease = new THREE.MeshLambertMaterial({ color: tone.clone().multiplyScalar(0.35) });
      const fist = new THREE.Group();
      const block = (material, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); m.position.set(x, y, z); m.userData.noSmooth = true; fist.add(m); return m; };
      block(skin, 0.26, 0.22, 0.26, 0, 0, 0);
      for (const y of [-0.055, 0, 0.055]) block(crease, 0.18, 0.013, 0.008, 0.03, y, 0.132);   // four curled fingers
      block(skin, 0.095, 0.13, 0.11, -0.08, 0.165, 0.02).rotation.z = 0.12;                     // the thumb
      mesh._emoteThumb = fist; r.elbowR.add(fist);
    }
    const fist = mesh._emoteThumb; fist.visible = k > 0.5;
    const undo = r.elbowR.getWorldQuaternion(new THREE.Quaternion()).premultiply(mesh.getWorldQuaternion(new THREE.Quaternion()).invert()).invert();
    fist.quaternion.copy(undo); fist.position.set(0, -(r.foreReach || 0.3) + 0.04, 0).add(new THREE.Vector3(0, 0, 0.03).applyQuaternion(undo));
  }
}
function emotePose(mesh, def, seconds) {
  const r = mesh._rig;
  // The rig's shoulders, hips and head are siblings, not torso children.
  // Turn their shared visual parent so a body lean cannot detach its limbs.
  if (!mesh._emoteRoot) {
    const root = new THREE.Group();
    for (const child of [...mesh.children]) if (child !== mesh._teamArrow) root.add(child);
    mesh.add(root); mesh._emoteRoot = root;
  }
  const root = mesh._emoteRoot;
  const moved = new Set([root, ...root.children, r.elbowL, r.elbowR, r.wristL, r.wristR, r.kneeL, r.kneeR, r.footL, r.footR].filter(Boolean));
  mesh._emotePose = [...moved].map(part => [part, part.position.clone(), part.rotation.clone()]);
  if (mesh._gun) mesh._gun.visible = false;
  if (def.rarity) { poseEmotePack(mesh, root, def, seconds); return; }
  const beat = Math.sin(seconds * 9);
  r.torso.rotation.set(0, 0, 0);
  r.armL.rotation.set(0, 0, 0); r.armR.rotation.set(0, 0, 0);
  r.elbowL.rotation.x = r.elbowR.rotation.x = -0.2;
  if (def.id === 'take_l') {
    poseTakeL(mesh, root, seconds);
  } else if (def.id === 'victory') {
    r.armL.rotation.z = -2.55; r.armR.rotation.z = 2.55;
    r.elbowL.rotation.x = r.elbowR.rotation.x = -0.4;
    root.position.y = Math.abs(beat) * 0.08;
  } else {
    r.legL.rotation.x = beat * 0.7; r.legR.rotation.x = -beat * 0.7;
    r.kneeL.rotation.x = Math.max(0, -beat) * 0.7; r.kneeR.rotation.x = Math.max(0, beat) * 0.7;
    r.armL.rotation.x = -beat * 0.9; r.armR.rotation.x = beat * 0.9;
    root.rotation.y = beat * 0.25;
  }
}
