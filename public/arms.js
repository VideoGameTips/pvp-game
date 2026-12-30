// ── 💪 Your own two arms ─────────────────────────────────────────────────────────────────────────────────────────────
// What you see of yourself: two gloves holding whatever you carry, and a sleeve out of each. Both are cut from the same shapes and painted
// from one picture, and that picture is drawn from the skin you wear: the bands of its arm run round the sleeve, its hand colour is the
// glove. A change of skin paints the same picture over, so there is nothing to throw away. A hand is one draw and its sleeve another.
//
// Every frame a sleeve is turned from its wrist to where that elbow is: below the picture, the left one toward the left corner and the
// right one toward the right (aimArms). Whatever a gun does (a reload, a look at it, a sprint), the cut end stays out of sight.
const ARM_PICTURE = { w: 128, h: 256, side: 32, fore: 112, upper: 48, cuff: 16 };        // sleeve: four sides, 32 wide each; the forearm, then the upper arm, then the cuff
const ARM_TILES = { back: [0, 176, 32, 32], finger: [32, 176, 16, 16], tip: [48, 176, 16, 16], palm: [64, 176, 32, 32], wrist: [96, 176, 32, 32] };
const ARM_WRIST = 0.034;                       // how far behind the middle of the hand its wrist is
let _armPaint = null, _armPainted = '';
const _armShapes = {};

// ── the shapes ──
// A block of the hand, in millimetres from its middle (x right, y up, z toward you), wearing one tile of the picture.
function armBlock([x, y, z], [w, h, d], tile, [rx, ry, rz] = [0, 0, 0]) {
  const geometry = new THREE.BoxGeometry(w / 1000, h / 1000, d / 1000), uv = geometry.attributes.uv, [tx, ty, tw, th] = ARM_TILES[tile];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (tx + 0.5 + uv.getX(i) * (tw - 1)) / ARM_PICTURE.w, 1 - (ty + 0.5 + (1 - uv.getY(i)) * (th - 1)) / ARM_PICTURE.h);
  const matrix = new THREE.Matrix4().compose(new THREE.Vector3(x / 1000, y / 1000, z / 1000), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  return { geometry, matrix };
}
// How a right hand holds things. (The left hand is its mirror image.)
const HAND_POSES = {
  // round something upright, a pistol grip: three fingers across the front, the first one along the trigger, the thumb over the top
  grip: () => [
    armBlock([23, -2, 4], [15, 54, 54], 'back'), armBlock([3, 0, 27], [44, 46, 15], 'back'),
    ...[7, -8, -22].flatMap(y => [armBlock([0, y, -31], [58, 13.5, 14], 'finger'), armBlock([-24, y, -14], [12, 13.5, 26], 'tip')]),
    armBlock([25, 21, -28], [12, 13, 44], 'finger'), armBlock([-21, 21, 6], [14, 14, 42], 'finger', [0.15, -0.12, 0]),
  ],
  // under something long, a forend: it lies in the palm, the thumb up one side and the fingers up the other
  under: () => [
    armBlock([2, 17, 0], [54, 20, 64], 'palm'), armBlock([10, 8, 28], [40, 34, 16], 'back'), armBlock([24, 20, 4], [16, 30, 54], 'back'),
    ...[-25, -9, 7, 23].flatMap(z => [armBlock([-24, 14, z], [18, 15, 14.5], 'finger'), armBlock([-31, 34, z], [12, 32, 14.5], 'tip')]),
    armBlock([31, 40, -12], [13, 15, 44], 'finger', [0.35, 0, 0]),
  ],
  // round a handle that points ahead, a bat or a knife: the fingers come round from below, the thumb lies over it
  wrap: () => [
    armBlock([21, -2, 0], [14, 46, 66], 'back'), armBlock([14, -5, 29], [32, 38, 14], 'back'),
    ...[-25.5, -8.5, 8.5, 25.5].flatMap(z => [armBlock([0, -21, z], [50, 13, 15.5], 'finger'), armBlock([-22, -6, z], [12, 28, 15.5], 'tip')]),
    armBlock([0, 20, -10], [44, 13, 16], 'finger', [0, 0.30, -0.10]),
  ],
  // round a grip that stands up, all four fingers, the thumb over them: a sword
  hilt: () => [
    armBlock([21, 0, -2], [14, 70, 44], 'back'), armBlock([6, 0, 25], [36, 68, 16], 'back'),
    ...[25.5, 8.5, -8.5, -25.5].flatMap(y => [armBlock([0, y, -25], [50, 15.5, 14], 'finger'), armBlock([-20, y, -8], [13, 15, 27], 'tip')]),
    armBlock([-19, 24, 14], [13, 14, 34], 'finger', [0.10, -0.20, 0]),
  ],
  // closed on nothing
  fist: () => [
    armBlock([1, 0, 6], [52, 46, 56], 'back'),
    ...[-19.5, -6.5, 6.5, 19.5].flatMap(x => [armBlock([x, 1, -28], [12, 40 - Math.abs(x - 6.5) * 0.25, 18], 'finger'), armBlock([x, -21, -14], [12, 12, 30], 'tip')]),
    armBlock([-28, -8, -10], [12, 16, 40], 'finger', [0.25, 0, 0]),
  ],
};
// A tube with its corners taken off, through rings of [z, width, height, row of the picture]; the picture goes once round it.
function armTube(rings) {
  const cut = 0.26, ring = [[-1, 1 - 2 * cut], [-1 + 2 * cut, 1], [1 - 2 * cut, 1], [1, 1 - 2 * cut], [1, -1 + 2 * cut], [1 - 2 * cut, -1], [-1 + 2 * cut, -1], [-1, -1 + 2 * cut]];
  const pos = [], uv = [], at = (i, [z, w, h]) => [ring[i % 8][0] * w / 2, ring[i % 8][1] * h / 2, z];
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < 8; i++) {
    const a = rings[r], b = rings[r + 1], u = k => ((k - 1) >> 1) / 4 + (k & 1 ? 0.03 : 0.22), put = (k, s) => { pos.push(...at(k, s)); uv.push(u(k), 1 - s[3] / ARM_PICTURE.h); };
    put(i, a); put(i + 1, b); put(i + 1, a); put(i, a); put(i, b); put(i + 1, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return { geometry: g, matrix: new THREE.Matrix4() };
}
// From the wrist (0) back past the elbow: the wrist itself, the cuff standing out over it, the forearm, the upper arm.
function sleeveShape() {
  const { fore, upper } = ARM_PICTURE, cuff = fore + upper;
  return _armShapes.sleeve ||= PVP_DRAW.join([
    armBlock([0, 0, 3], [38, 36, 28], 'wrist'),
    armTube([[0.006, 0.040, 0.038, cuff + 1], [0.006, 0.074, 0.070, cuff + 1], [0.040, 0.079, 0.075, cuff + 15], [0.040, 0.060, 0.058, cuff + 15]]),
    armTube([[0.034, 0.066, 0.063, fore - 1], [0.120, 0.086, 0.081, fore * 0.70], [0.220, 0.104, 0.097, fore * 0.36], [0.310, 0.108, 0.101, 1]]),
    armTube([[0.310, 0.108, 0.101, cuff - 1], [0.900, 0.118, 0.110, fore + 1]]),
  ], { uv: true });
}
function handShape(pose, left) {
  return _armShapes[pose + left] ||= PVP_DRAW.join(HAND_POSES[pose]().map(b => { if (left) b.matrix.premultiply(new THREE.Matrix4().makeScale(-1, 1, 1)); return b; }), { uv: true });
}

// ── the picture ──
function armPaint() {
  if (_armPaint) return _armPaint;
  const canvas = document.createElement('canvas'); canvas.width = ARM_PICTURE.w; canvas.height = ARM_PICTURE.h;
  const map = new THREE.CanvasTexture(canvas); map.wrapS = THREE.RepeatWrapping; map.magFilter = THREE.NearestFilter; map.minFilter = THREE.LinearMipmapLinearFilter;
  return _armPaint = { canvas, map, material: new THREE.MeshLambertMaterial({ map, color: 0xd2d2d2 }) };        // (so near by, a white sleeve in full sun would glare)
}
// (Called whenever the skin may have changed; it paints only if it has.)
function refreshViewArms() {
  let id = 'default';
  try { id = mySkin; } catch (e) {}            // mySkin is declared much later; at load there is only the default
  if (id === 'default') id = 'blank_blue';     // (what your own side sees: makePlayerMesh)
  const art = PIXEL_SKINS[id] || PIXEL_SKINS.default;
  if (!art || _armPainted === art._id) return;
  _armPainted = art._id;
  PVP_PEOPLE.painted(art, () => { if (_armPainted === art._id) paintArms(art); });      // (a drawn character's pictures may still be on their way)
}
function paintArms(art) {
  const { canvas, map } = armPaint();
  const ctx = canvas.getContext('2d', { willReadFrequently: true }), { w, h, side, fore, upper, cuff } = ARM_PICTURE;
  const paint = (draw, x0, y0, width, height) => draw((color, x, y, a = 1, b = 1) => {
    const l = Math.round(x * width / 16), t = Math.round(y * height / 16);
    ctx.fillStyle = color; ctx.fillRect(x0 + l, y0 + t, Math.round((x + a) * width / 16) - l, Math.round((y + b) * height / 16) - t);
  });
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    paint(art.armF, i * side, 0, side, fore);
    paint(art.armU, i * side, fore, side, upper);
  }
  const img = ctx.getImageData(0, 0, w, h), d = img?.data;
  if (!d?.length) { map.needsUpdate = true; return; }                                  // (no canvas to read: the checks that run without a page)
  const get = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; }, set = (x, y, c) => { const i = (y * w + x) * 4; for (let k = 0; k < 3; k++) d[i + k] = c[k]; d[i + 3] = 255; };
  const light = c => (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) / 255;
  // Lighter or darker by a share; black cloth is lifted a little too, or its folds would not show.
  const lit = (c, by) => c.map(v => Math.max(0, Math.min(255, v * (1 + by) + by * 26)));
  const grain = (x, y) => (((Math.imul(x + 11, 374761393) ^ Math.imul(y + 17, 668265263)) >>> 0) % 7 - 3) / 90;
  // the sleeve: cloth that creases toward the elbow and the wrist, with a seam down each side
  for (let y = 0; y < fore + upper; y++) for (let x = 0; x < w; x++) {
    const bend = y < fore ? Math.max(0, 1 - y / 42) + Math.max(0, 1 - (fore - y) / 30) * 0.7 : 0.8, crease = Math.sin(y * 0.62 + Math.sin(x * Math.PI / 32 + y * 0.05) * 2.1);
    const seam = x % 64 === 47 ? -0.22 : x % 64 === 48 ? 0.10 : 0;
    set(x, y, lit(get(x, y), grain(x, y) + seam + bend * (crease > 0.55 ? 0.10 : crease < -0.6 ? -0.15 : 0)));
  }
  // the cuff: a turn of the colour at the wrist, set off from the sleeve, with a line in the skin's brightest colour
  const all = []; for (let y = 2; y < fore + upper; y += 3) all.push(get(8, y));
  const vivid = c => Math.max(...c) - Math.min(...c), accent = all.reduce((a, b) => vivid(b) > vivid(a) + 8 ? b : a), end = get(8, fore - 4), base = lit(end, light(end) > 0.22 ? -0.42 : 0.55);
  for (let y = 0; y < cuff; y++) for (let x = 0; x < w; x++) {
    const edge = y < 2 ? 0.30 : y > cuff - 3 ? -0.35 : 0, line = y > 5 && y < 9;
    set(x, fore + upper + y, lit(line ? accent : base, edge + grain(x, y) + (x % 32 === 0 ? -0.2 : 0)));
  }
  // the glove
  const glove = typeof art.hand === 'number' ? [art.hand >> 16, art.hand >> 8 & 255, art.hand & 255] : [220, 174, 134], dark = lit(glove, light(glove) > 0.22 ? -0.34 : 0.22);
  const tile = (name, color) => { const [tx, ty, tw, th] = ARM_TILES[name]; for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) set(tx + x, ty + y, color(x, y, Math.min(x, y, tw - 1 - x, th - 1 - y))); };
  tile('back', (x, y, rim) => lit(glove, grain(x, y) + (rim < 2 ? -0.24 : rim === 2 ? 0.12 : rim > 8 && rim < 11 ? -0.10 : 0)));
  tile('finger', (x, y, rim) => lit(glove, grain(x, y) + (rim < 1 ? -0.42 : rim < 2 ? -0.10 : 0.10)));
  tile('tip', (x, y, rim) => lit(glove, grain(x, y) + (rim < 1 ? -0.46 : rim < 2 ? -0.16 : 0.02)));
  tile('palm', (x, y, rim) => lit(dark, grain(x, y) + (rim < 2 ? -0.2 : 0)));
  tile('wrist', (x, y) => lit(dark, grain(x, y) - (y % 6 < 2 ? 0.16 : 0)));
  ctx.putImageData(img, 0, 0); map.needsUpdate = true;
}

// ── hands on things ──
// Tagged vmHand, so that a gold skin gilds the gun and not the hand on it.
// A left hand under a forend comes at it from below and from the left, the side you see; it is put right below, and turned round the forend from there.
const FOREND_TURN = 1.1, FOREND_REACH = 0.046;
function handUnderForend(hand) {
  hand.position.x -= FOREND_REACH * Math.sin(FOREND_TURN); hand.position.y += FOREND_REACH * (1 - Math.cos(FOREND_TURN));
  hand.rotation.set(0.10, 0, -FOREND_TURN);
}
function _makeViewHand(side, pose = 'grip') {
  const h = new THREE.Group(), left = side < 0, hand = new THREE.Mesh(handShape(pose, left), armPaint().material);
  hand.castShadow = false; hand.userData.vmHand = hand.userData.sharedGeo = true;
  h.add(hand);
  return h;
}
const _armZ = new THREE.Vector3(0, 0, 1);
function addSleeve(hand, dir) {
  const pivot = new THREE.Group(), sleeve = new THREE.Mesh(sleeveShape(), armPaint().material);
  pivot.userData.vmHand = sleeve.userData.vmHand = sleeve.userData.sharedGeo = true; sleeve.castShadow = false;
  pivot.position.set(0, 0, ARM_WRIST); pivot.quaternion.setFromUnitVectors(_armZ, dir);
  pivot.add(sleeve); hand.add(pivot);
  return hand._arm = pivot;
}
// Until a frame has turned them (aimArms), the sleeves run back and down from the hands, away from each other.
function addViewArms(root) {
  const H = root && root._hands;
  if (!H || root._throwable || root._armsDone) return;
  root._armsDone = true;
  for (const [hand, x, y, z] of [[H.rear, 0.30, -0.55, 0.78], [H.front, -0.50, -0.40, 0.77]]) {
    if (!hand || hand._armed) continue;
    hand._armed = true;
    addSleeve(hand, new THREE.Vector3(x, y, z).applyQuaternion(hand.quaternion.clone().invert()).divide(hand.scale).normalize());
  }
  refreshViewArms();
}
// What is thrown from the hand itself (a pie, a cone) has no trigger and no reload, so no `_hands` either: one right hand, under it or round its
// handle. Places are parts of the thing's own size, from its middle.
const THROW_HOLDS = { slingshot: ['grip', 0, -0.34, 0], throwing_knives: ['under', 0.10, -0.62, 0.22], cream_pie: ['under', 0.06, -0.42, 0.20], traffic_cone: ['under', 0, -0.50, 0.05], fission_disc: ['under', 0.10, -0.50, 0.30] };
function holdThrowable(root, weaponId) {
  const [pose, x, y, z] = THROW_HOLDS[weaponId] || ['under', 0, -0.5, 0.1], box = new THREE.Box3();
  for (const part of _localPartBoxes(root)) box.union(part.box);
  const size = box.getSize(new THREE.Vector3()), hand = root._soloHand = _makeViewHand(1, pose);
  box.getCenter(hand.position).add(size.multiply(new THREE.Vector3(x, y, z)));
  if (pose === 'under') hand.position.y -= 0.022;
  hand.rotation.set(0.12, 0, 0.12); hand.scale.setScalar(1 / (root.scale.x || 1));
  root.add(hand); addSleeve(hand, _armZ); refreshViewArms();
}
// Where the elbows are: on the screen (x to the side and y, 1 being its edge), then metres ahead.
// `out`: the right elbow behind a long gun, lifted to the side, so that the arm shows beside the stock.
const ELBOW = { left: [-0.92, -1.95, 0.24], right: [1.25, -1.60, 0.22], out: [1.55, -0.95, 0.24] };
const _armTo = new THREE.Vector3(), _armUp = new THREE.Vector3(), _armSide = new THREE.Vector3(), _armIn = new THREE.Matrix4(), _armTurn = new THREE.Matrix4();
const _armTan = () => Math.tan(THREE.MathUtils.degToRad(camera.fov || 75) / 2);
function aimArm(hand, elbow) {
  if (!hand?._arm || !hand.visible) return;
  _armIn.identity();
  for (let o = hand; o && o !== camera; o = o.parent) { o.updateMatrix(); _armIn.premultiply(o.matrix); }
  _armUp.setFromMatrixPosition(_armIn); _armIn.invert();
  const [x, y, d] = elbow, tan = _armTan(), wide = Math.min(1.9, camera.aspect || 1.6);      // (a very wide window does not stretch the arms)
  // However near the hand comes (a bat held low, a swing), its elbow stays below and behind it: the arm never points into the picture.
  _armTo.set(x * d * tan * wide, Math.min(y * d * tan, _armUp.y - 0.10), Math.max(-d, _armUp.z + 0.18)).applyMatrix4(_armIn).sub(hand._arm.position).normalize();
  _armUp.set(0, 1, 0).transformDirection(_armIn);
  _armSide.crossVectors(_armUp, _armTo).normalize(); _armUp.crossVectors(_armTo, _armSide);
  hand._arm.quaternion.setFromRotationMatrix(_armTurn.makeBasis(_armSide, _armUp, _armTo));
  if (!hand.children[0].userData.vmFist) return;                    // an empty fist goes along with its arm, most of the way; one round a handle cannot
  hand.children[0].quaternion.identity().slerp(hand._arm.quaternion, 0.6);
  hand._arm.position.set(0, 0, ARM_WRIST).applyQuaternion(hand.children[0].quaternion);
}
function aimArms() {
  const model = activeSlot === 'melee' ? meleeModels[selectedMeleeIdx] : activeSlot === 'support' ? supportModels[selectedSupportIdx] : weaponModels[currentWeaponIdx];
  for (const [m, off] of [[model, false], [model?._offHand, true]]) {
    if (!m?.visible) continue;
    if (m._soloHand) aimArm(m._soloHand, ELBOW.right);
    if (!m._hands) continue;
    const own = m._hands.elbows;                                     // (a sword held in both hands: its elbows are nearer together)
    aimArm(m._hands.rear, own?.rear || (off ? ELBOW.left : activeSlot === 'primary' && !m._akimbo ? ELBOW.out : ELBOW.right));
    if (m._hands.front !== m._hands.rear) aimArm(m._hands.front, own?.front || ELBOW.left);
  }
}

// ── ✋ The free hand ────────────────────────────────────────────────────────
// Something carried in one hand (a pistol, a knife, a bat, most utilities) leaves the other one off it. In your own view that
// arm hangs low on the left and swings with your stride: forward and up, back and down; it goes up and out in a jump and holds out in a
// slide. It goes away when that hand has work to do (aiming, reloading, inspecting, using something, bringing a weapon out).
// Places are given on the screen (x, y from -1 to 1 about the middle, then metres ahead), so it stays in the picture whatever the
// window's shape or the field of view.
const FREE_HAND = {
  rest: [-0.60, -0.76, 0.52], fore: [-0.40, -0.40, 0.66], back: [-0.74, -0.86, 0.45], air: [-0.74, -0.50, 0.54], slide: [-0.76, -0.52, 0.50],
  max: [-0.28, -0.22], size: 0.047,                      // how close to the middle it may come, and how far the fist reaches from its own centre
  elbow: [-1.10, -1.95, 0.34],
};
var _freeHand = null;
function holdInOneHand(model, weaponId) {
  const H = model && model._hands;
  if (!H || !weaponId || H.front === H.rear || (model.userData.hands && model.userData.hands.both)) return;
  const w = WEAPONS.find(x => x.id === weaponId);
  if (!w || w.slot !== 'secondary' || handsNeeded(weaponId) !== 'one') return;
  H.hideFront = true; H.front.visible = false;            // (a reload still brings the second hand in, and puts it away again)
}
// What you hold, if it leaves a hand free; null if it takes both.
function freeHandItem() {
  if (activeSlot === 'primary' || activeSlot === 'secondary') {
    const w = currentWeapon, m = weaponModels[currentWeaponIdx];
    if (!w || !m || handsNeeded(w.id) !== 'one') return null;
    if (m._throwable) return m;
    const H = m._hands;
    return H && (H.front === H.rear || H.hideFront) ? m : null;
  }
  const melee = activeSlot === 'melee';
  if (!melee && activeSlot !== 'support') return null;
  const idx = melee ? selectedMeleeIdx : selectedSupportIdx;
  const item = (melee ? MELEE_ITEMS : SUPPORT_ITEMS)[idx], m = (melee ? meleeModels : supportModels)[idx];
  if (!item || !m || m._offHand || !m._hands || !m._hands.single) return null;
  return handsNeeded(item.id) === 'one' ? m : null;
}
// Is the second hand of this model out on it right now (a reload, an inspect)?
function _secondHandOut(m) { const H = m && m._hands; return !!(H && H.front !== H.rear && H.front.visible); }
function freeHandWanted(m) {
  if (!m || !m.visible || !gameStarted || isDead || SOCIAL_VIEW.mode || KILLCAM.active || pilotedVehicle) return false;
  if (isADS || reloading || _equip || itemInspect || useAnim || medkitHealChannel) return false;
  return !_secondHandOut(m);
}
function _freeHandMesh() {
  if (_freeHand) return _freeHand;
  const g = _makeViewHand(-1, 'fist');
  addSleeve(g, _armZ);
  g.name = 'free-hand'; g.visible = false;
  camera.add(g);
  _freeHand = { g, present: 0, at: [0, 0, 0] };
  refreshViewArms();
  return _freeHand;
}
const _freeElbow = new THREE.Vector3(), _freeZ = new THREE.Vector3(0, 0, 1);
function updateFreeHand(dt) {
  aimArms();
  const m = freeHandItem(), want = freeHandWanted(m);
  if (!want && !_freeHand) return;
  const F = _freeHandMesh();
  dt = Math.max(0, Math.min(0.1, dt || 0));
  if (m && _secondHandOut(m)) F.present = 0;                                             // never two left hands at once
  else F.present += ((want ? 1 : 0) - F.present) * easeBy(want ? 9 : 18, dt);
  if (!want && F.present < 0.03) { F.present = 0; F.g.visible = false; return; }
  const crouch = (window._crouchEye || 1.65) < 1.4 ? 0.55 : 1;
  const amp = Math.min(1, armSwing.move) * crouch * (1 - armSwing.air) * (1 - armSwing.slide);
  const s = Math.sin(armSwing.phase), k = Math.abs(s) * amp, R = FREE_HAND.rest, to = s >= 0 ? FREE_HAND.fore : FREE_HAND.back;
  const at = F.at;
  for (let i = 0; i < 3; i++) {
    at[i] = R[i] + (to[i] - R[i]) * k;
    at[i] += (FREE_HAND.air[i] - at[i]) * armSwing.air;
    at[i] += (FREE_HAND.slide[i] - at[i]) * armSwing.slide;
  }
  const t = performance.now() * 0.001;
  at[1] += Math.abs(Math.cos(armSwing.phase)) * 0.08 * amp + Math.sin(t * 1.8 + 1.3) * 0.012 * (1 - amp);    // the bounce of a step; breathing when still
  at[1] += airSwing.y * 2.2;                                                              // a jump: it lags, floats, and drops as you land
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov || 75) / 2), aspect = camera.aspect || 1.6;
  const reach = FREE_HAND.size / at[2], edge = reach / tan;                              // how far the fist reaches: toward you, and across the picture
  at[0] = Math.max(-(1 - reach - edge / aspect), Math.min(FREE_HAND.max[0], at[0]));     // it never swings out of the picture
  at[1] = Math.max(-(1 - reach - edge), Math.min(FREE_HAND.max[1], at[1]));
  const rise = 1 - (1 - F.present) * (1 - F.present);
  const place = (v, x, y, d) => v.set(x * d * tan * aspect, y * d * tan, -d);
  place(F.g.position, at[0], at[1] - (1 - rise) * 0.9, at[2]);                            // (coming in, it rises from below the screen)
  const E = FREE_HAND.elbow;
  place(_freeElbow, E[0] - s * amp * 0.10, E[1] - (1 - rise) * 0.9, E[2]);
  F.g.quaternion.setFromUnitVectors(_freeZ, _freeElbow.sub(F.g.position).normalize());
  F.g.visible = true;
}
