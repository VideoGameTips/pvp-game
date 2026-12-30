// ── ⚔️ The katana, moved the way RIVALS moves it ────────────────────────────────────────────────────────────────────────
// Both hands on the grip and the blade up. A click draws it across, from the right to the left; the next one goes back to the right and out of the picture, and it comes up again from below. Deflect: the hilt goes up beside your
// right eye, the blade lies across the picture, and a star of light runs along it to the tip. Every shot it meets throws it into another guard, at once, and sparks burst out of the blade where the two touch; there it stays, until
// the next one. Every katana moves like this, whatever its skin: its model stays where it always was, and the sword is turned within it (holdLikeKatana, moveKatana).
// What it does are places, gone through without a stop, and whatever begins takes over from wherever the sword is just then. A place: [when, where the guard is (metres: to the right, up, and ahead is negative), which way the blade
// points, which way its back looks, the left hand: 1 on the grip, 0 away, 2 behind the blade]
const KATANA_REST = [[.122, -.088, -.42], [.23, .85, -.47], [.84, .04, .54], 1];
const KATANA_MOVES = (() => {
  // Looking at it (T): held up in one hand, pushed away, turned on edge; three times round, as quick as a wheel; away, and drawn again
  const wheel = [[4.02, -90], [4.10, -150], [4.20, -245], [4.30, -365], [4.40, -450], [4.50, -485], [4.60, -550], [4.70, -640], [4.80, -725], [4.90, -810], [5.00, -845], [5.10, -900], [5.20, -930], [5.30, -960]];
  const round = Array.from({ length: 33 }, (_, i) => { const t = 4.02 + i * .04, a = _glide(wheel, t) / 180 * Math.PI, x = Math.cos(a), y = Math.sin(a); return [t, [.080 + .012 * x, -.112 + .010 * y, -.43], [x * .97, y * .97, -.24], [y, -x, 0], 0]; });
  const list = {
    draw: [[0, [.42, -.27, -.34], [.95, -.22, .22], [.1, .3, .95], 0], [.07, [.35, -.17, -.38], [.97, -.12, -.20], [0, .2, .98], 0], [.15, [.27, -.12, -.41], [.93, .22, -.30], [.1, .1, .98], .4], [.23, [.17, -.085, -.42], [.62, .68, -.38], [.4, 0, .9], 1],
      [.31, [.115, -.084, -.42], [.55, .72, -.42], [.80, -.20, .56], 1], [.41, [.110, -.086, -.42], [.55, .72, -.42], [.80, -.20, .56], 1], [.60, ...KATANA_REST]],
    left: [[0, [.180, -.120, -.42], [.24, .90, -.36], [.45, .10, .89], .7], [.045, [.273, -.190, -.40], [.25, .95, -.20], [.25, .10, .96], .2], [.085, [.373, -.131, -.38], [.97, .15, -.20], [.1, .1, .99], 0], [.125, [.126, -.106, -.46], [.80, .12, -.58], [.58, 0, .81], 0],
      [.165, [-.138, -.085, -.46], [.45, .08, -.89], [.89, 0, .45], 0], [.21, [-.229, -.092, -.40], [.42, .10, -.90], [.90, 0, .42], 0], [.28, [-.246, -.116, -.36], [.50, .16, -.85], [.85, .05, .50], 0], [.45, [-.229, -.084, -.42], [.50, .09, -.86], [.86, 0, .50], 0],
      [.70, [-.216, -.068, -.44], [.50, .09, -.86], [.86, 0, .50], 0], [.88, [-.060, -.120, -.43], [.35, .50, -.79], [.75, .20, .62], .5], [1.06, ...KATANA_REST]],
    right: [[0, [-.250, -.090, -.40], [.20, .10, -.97], [.60, .40, .60], 0], [.035, [-.270, -.097, -.36], [-.20, .10, -.97], [.10, .50, .85], 0], [.075, [-.063, -.035, -.46], [-.80, .10, -.60], [-.60, 0, .80], 0], [.11, [.220, -.042, -.46], [-.55, .12, -.82], [-.82, 0, .55], 0],
      [.15, [.464, -.077, -.40], [-.05, .10, -.99], [-1, 0, .05], 0], [.19, [.680, -.110, -.36], [.74, .06, -.67], [-.67, 0, -.74], 0], [.40, [.740, -.190, -.34], [.90, -.16, -.40], [-.40, 0, -.90], 0], [.50, [.467, -.193, -.36], [-.45, .50, -.74], [0, .80, .55], 0],
      [.58, [.338, -.141, -.40], [-.42, .64, -.64], [.10, .60, .75], 0], [.66, [.195, -.065, -.42], [.42, .82, -.38], [.50, .10, .85], .3], [.76, [.138, -.077, -.42], [.36, .85, -.38], [.60, 0, .80], 1], [.92, ...KATANA_REST]],
    look: [[0, ...KATANA_REST], [.22, [.108, -.088, -.42], [.24, .86, -.45], [.66, .05, .75], .2], [.42, [.030, -.075, -.46], [.45, .86, -.22], [.82, -.40, .40], 0], [1.00, [.024, -.070, -.465], [.43, .88, -.20], [.84, -.38, .38], 0], [1.55, [.022, -.066, -.47], [.41, .89, -.19], [.86, -.37, .36], 0],
      [1.75, [.018, -.040, -.56], [.46, .86, -.22], [.84, -.40, .36], 0], [2.45, [.020, -.036, -.57], [.45, .87, -.22], [.85, -.39, .35], 0], [2.75, [0, -.030, -.52], [.02, .80, -.60], [.30, .55, .78], 0], [3.00, [-.020, -.020, -.50], [-.16, .62, -.77], [.10, .75, .65], 0],
      [3.60, [.010, -.050, -.48], [-.10, .50, -.86], [.10, .85, .50], 0], [3.95, [.050, -.110, -.45], [0, .25, -.97], [0, .97, .25], 0], ...round, [5.42, [.090, -.340, -.36], [-.30, .60, -.74], [.70, .40, .50], 0], [5.70, [.100, -.400, -.38], [-.20, .85, -.48], [.20, .45, .87], 0],
      [5.80, [.102, -.300, -.42], [-.12, .92, -.38], [.10, .40, .91], .3], [5.94, [.110, -.150, -.43], [.02, .93, -.36], [.35, .30, .88], .9], [6.10, ...KATANA_REST]],
  };
  // each number of a place on its own: ten lists of [when, how much]
  return Object.fromEntries(Object.entries(list).map(([name, keys]) => [name, { secs: keys[keys.length - 1][0], ways: Array.from({ length: 10 }, (_, i) => keys.map(k => [k[0], i < 9 ? k[1 + (i / 3 | 0)][i % 3] : k[4]])) }]));
})();
// Deflect: how it is held, and where a shot throws it. The blade to the left, up, or to the right; low before you with the left hand behind it
const KATANA_GUARD = [[.128, .072, -.36], [-.963, -.264, .04], [.25, -.90, .36], 1];
const KATANA_BLOCKS = [
  [[.129, -.165, -.43], [-.33, .93, -.17], [.66, .23, .70], 0], [[-.082, -.190, -.50], [-.065, .97, -.20], [.60, .10, .78], 0], [[.030, -.110, -.42], [-.79, .60, .02], [-.30, -.42, .86], 2], [[.039, -.108, -.47], [.53, .83, -.18], [.55, -.35, .76], 0],
  [[.050, -.092, -.42], [-.95, .30, .03], [-.16, -.50, .85], 2], [[-.073, .012, -.38], [.99, -.02, .04], [0, -.60, .80], 1], [[.092, -.214, -.45], [-.10, .985, -.14], [.84, .04, .54], 1],
];
// What the sparks are like at their rims, where a skin has a light of its own (else gold)
const KATANA_SPARKS = { katana_neko: 0xff4fa6, katana_event_horizon: 0xb477ff, katana_tidal_fang: 0x3fb4ff, katana_laser: 0xff3ac8, katana_lightsaber: 0x2f9bff, katana_legend: 0xff3a1a, katana_sakura: 0xff86bd, katana_donut: 0xff6fb8, katana_glass_fang: 0x7fe0ff };
ITEM_INSPECT.katana = { ms: KATANA_MOVES.look.secs * 1000, beats: [], keys: [_MS(.5, [0, 0, 0], [0, 0, 0]), _MS(.999, [0, 0, 0], [0, 0, 0])] };
const KATANA_LOOK_SOUNDS = [[.24, 'rustle'], [4.02, 'whoosh'], [4.42, 'whoosh'], [4.82, 'whoosh'], [5.84, 'shing']], KATANA_DRAW = { equip: 'own', equipMs: KATANA_MOVES.draw.secs * 1000, equipBeats: [[.12, 'whoosh'], [.44, 'shing']] };

// Through all the places of a list, without a corner and never past one of them (a cubic with the slopes held back)
function _glide(keys, t) {
  const n = keys.length; if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1]; let i = 0; while (keys[i + 1][0] < t) i++;
  const slope = k => { if (k <= 0 || k >= n - 1) return 0; const h0 = keys[k][0] - keys[k - 1][0], h1 = keys[k + 1][0] - keys[k][0], d0 = (keys[k][1] - keys[k - 1][1]) / h0, d1 = (keys[k + 1][1] - keys[k][1]) / h1; return d0 * d1 <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1); };
  const [ta, a] = keys[i], [tb, b] = keys[i + 1], h = tb - ta, u = (t - ta) / h, u2 = u * u, u3 = u2 * u; return a * (2 * u3 - 3 * u2 + 1) + slope(i) * h * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + slope(i + 1) * h * (u3 - u2);
}

// ── holding it ──
// Where the guard, the grip and the blade of a model are. Its widest place near the hands is the guard; behind that the grip, before it the blade, whose middle is written down from the guard to the tip
function katanaShape(held) {
  const at = new THREE.Vector3(), M = new THREE.Matrix4(), rows = new Map(); held.updateMatrixWorld(true); const inv = held.matrixWorld.clone().invert();
  held.traverse(o => {
    if (!o.isMesh || !o.geometry?.attributes.position || o.userData.each) return; for (let p = o; p && p !== held; p = p.parent) if (!p.visible || p.userData.eqFx || p.userData.noWorld || p.userData.vmHand) return;
    const P = o.geometry.attributes.position; M.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < P.count; i++) { at.fromBufferAttribute(P, i).applyMatrix4(M); const k = Math.round(at.z / .01), r = rows.get(k); if (!r) rows.set(k, { lo: at.y, hi: at.y, wide: Math.hypot(at.x, at.y) }); else { r.lo = Math.min(r.lo, at.y); r.hi = Math.max(r.hi, at.y); r.wide = Math.max(r.wide, Math.hypot(at.x, at.y)); } }
  });
  const all = [...rows.keys()].sort((a, b) => a - b), near = all.filter(k => k >= -7 && k <= 9), widest = Math.max(...near.map(k => rows.get(k).wide)), end = all[all.length - 1] * .01, said = held.parent?.userData.gripAt, guard = said ? said[0] : near.filter(k => rows.get(k).wide >= widest * .92).pop() * .01, right = said ? said[1] : guard + .050, left = said ? said[2] : Math.max(right + .066, Math.min(right + .080, end - .035));      // (gripAt: a model that says where its guard is, and each hand)
  const mid = k => (rows.get(k).lo + rows.get(k).hi) / 2, grip = all.filter(k => k * .01 > right - .025 && k * .01 < right + .025), y = grip.length ? grip.reduce((s, k) => s + mid(k), 0) / grip.length : 0, tip = Math.min(guard - .25, all[0] * .01);
  const blade = Array.from({ length: 9 }, (_, i) => { const z = guard - .02 + (tip - guard + .02) * i / 8, k = all.reduce((b, q) => Math.abs(q * .01 - z) < Math.abs(b * .01 - z) ? q : b); return new THREE.Vector3(0, i === 0 ? y : Math.abs(k * .01 - z) < .03 ? mid(k) : y, z); });
  return { pivot: new THREE.Vector3(0, y, guard), right: new THREE.Vector3(0, y, right), left: new THREE.Vector3(0, y, left), blade };
}
// The parts of a finished model go into a group that can be turned; the hands stay outside it, and take hold of the grip in every picture anew
function holdLikeKatana(model, held) {
  const S = katanaShape(held), turn = new THREE.Group(), hand = left => { const h = _makeViewHand(left ? -1 : 1, 'hilt'); model.add(h); return h; }, own = model.userData.handAt, middle = own ? new THREE.Vector3(...own) : S.right.clone().lerp(S.left, .5);
  turn.name = 'katana-turn'; model.add(turn); turn.add(held); const rear = hand(false), front = hand(true);
  // (rearHome is where whoever sees it in somebody else's hands sees it held)
  model._hands = { rear, front, rearHome: middle, frontHome: middle.clone(), rearRot: new THREE.Euler(), frontRot: new THREE.Euler(), gripAt: S.right.clone(), single: false, pistolish: false, elbows: { rear: [.95, -1.75, .24], front: [-.20, -1.95, .30] } };
  model._katana = { ...S, turn, does: 'rest', cut: '', side: '', last: -1e9, t: 0, since: 9, blend: 0, block: -1, hit: 9, knock: 1, star: 9, seen: 0, p: new THREE.Vector3(), q: new THREE.Quaternion(), l: 1, from: { p: new THREE.Vector3(), q: new THREE.Quaternion(), l: 1 } };
  model._own = [new THREE.Object3D()]; model._draw = () => {}; model._itemInspectKind ||= 'katana'; restKatana(model);
}
const _kA = new THREE.Vector3(), _kB = new THREE.Vector3(), _kC = new THREE.Vector3(), _kD = new THREE.Vector3(), _kU = new THREE.Vector3(), _kM = new THREE.Matrix4(), _kQ = new THREE.Quaternion(), KATANA_AWAY = new THREE.Vector3(-.120, -.200, -.40);
// The blade along d, its back toward u
const katanaTurn = (d, u, out) => { _kC.copy(d).normalize().negate(); _kB.copy(u).addScaledVector(_kC, -u.dot(_kC)).normalize(); _kA.crossVectors(_kB, _kC); return out.setFromRotationMatrix(_kM.makeBasis(_kA, _kB, _kC)); };
const katanaPlace = ([at, d, u, l], K) => { K.p.set(...at); katanaTurn(_kD.set(...d), _kU.set(...u), K.q); K.l = l; };
const katanaTrack = (M, t, K) => { const v = i => _glide(M.ways[i], t); K.p.set(v(0), v(1), v(2)); katanaTurn(_kD.set(v(3), v(4), v(5)), _kU.set(v(6), v(7), v(8)), K.q); K.l = v(9); };
function restKatana(model) { const K = model._katana; Object.assign(K, { does: 'rest', cut: '', since: 9, block: -1, hit: 9, star: 9 }); katanaPlace(KATANA_REST, K); layKatana(model); }
// Puts the sword and both hands where K says
function layKatana(model) {
  const K = model._katana, { turn, q } = K, H = model._hands, narrow = Math.min(1, (camera.aspect || 1.6) / 1.25), home = MELEE_REST_POS;
  turn.quaternion.copy(q); turn.position.set(K.p.x * narrow, K.p.y, K.p.z).sub(home).sub(_kA.copy(K.pivot).applyQuaternion(q));
  const d = _kD.set(0, 0, -1).applyQuaternion(q), u = _kU.set(0, 1, 0).applyQuaternion(q), tan = _armTan(), wide = Math.min(1.9, camera.aspect || 1.6);
  // a hand round the grip: its thumb toward the guard, its wrist at the back of the blade, and a little toward its elbow
  const hold = (hand, elbow, along, wrist) => { const y = _kC.copy(along), z = new THREE.Vector3(elbow[0] * elbow[2] * tan * wide, elbow[1] * elbow[2] * tan, -elbow[2]).sub(home).sub(hand.position).normalize().addScaledVector(wrist, .9); z.addScaledVector(y, -z.dot(y)).normalize(); return _kQ.setFromRotationMatrix(_kM.makeBasis(_kA.crossVectors(y, z), y, z)); };
  H.rear.position.copy(K.right).applyQuaternion(q).add(turn.position); H.rear.quaternion.copy(hold(H.rear, H.elbows.rear, d, u));
  const on = Math.min(1, K.l), behind = Math.max(0, K.l - 1), f = H.front; H.elbows.front[0] = Math.max(-.9, Math.min(.62, (K.p.x * narrow) / (-K.p.z * tan * wide) - .42 + (d.x < -.6 && behind === 0 ? .60 : 0)));
  f.position.copy(K.left).applyQuaternion(q).add(turn.position); if (behind > 0) f.position.lerp(_kA.copy(K.blade[4]).applyQuaternion(q).add(turn.position).addScaledVector(u, .040), behind);
  f.quaternion.copy(hold(f, H.elbows.front, d, u));
  if (on < 1) { const free = _kB.copy(KATANA_AWAY).sub(home), e = on * on * (3 - 2 * on), was = f.quaternion.clone(); f.position.lerpVectors(free, f.position.clone(), e); f.quaternion.copy(hold(f, H.elbows.front, new THREE.Vector3(.12, .93, -.34), new THREE.Vector3(0, 0, 1))).slerp(was, e); }
}
// A place on the blade, in your view: 0 at the guard, 1 the tip
function katanaBlade(model, s, out = new THREE.Vector3()) { const { blade, turn } = model._katana, i = Math.min(7, Math.max(0, Math.floor(s * 8))); return out.lerpVectors(blade[i], blade[i + 1], s * 8 - i).applyQuaternion(turn.quaternion).add(turn.position).add(model.position); }

// ── moving it ──
function katanaTakesOver(K, blend) { K.from.p.copy(K.p); K.from.q.copy(K.q); K.from.l = K.l; K.since = 0; K.blend = blend; }
// A click (tryMelee, by way of beginSwingAnim): to the left, and if the next one comes soon, back to the right
function katanaCuts(model) { const K = model._katana, now = performance.now(); K.side = K.side === 'left' && now - K.last < 1300 ? 'right' : 'left'; K.last = K.seen = now; katanaTakesOver(K, .035); K.cut = K.does = K.side; K.t = 0; }
function moveKatana(dt) {
  const model = activeSlot === 'melee' && selectedMeleeIdx !== null && meleeModels[selectedMeleeIdx], K = model?._katana; if (!K) return;
  const now = performance.now(), first = now - K.seen > 400; if (!model.visible) return; K.seen = now; if (first) restKatana(model);      // (it was in your pocket)
  const guards = meleeAbilityBuff?.type === 'deflect' && Date.now() < meleeAbilityBuff.endTime, does = _equip?.model === model && _equip.type === 'own' ? 'draw' : itemInspect?.model === model ? 'look' : guards ? 'guard' : K.cut || 'rest';
  if (does !== K.does) { K.looked = 0; katanaTakesOver(K, does === 'draw' ? 0 : does === 'look' ? .12 : does === 'guard' ? .10 : K.does === 'guard' ? .36 : .26); if (does === 'guard') { K.block = -1; K.star = 0; K.hit = 9; K.cut = ''; } K.does = does; }
  K.since += dt; K.hit += dt; K.star += dt;
  if (does === 'draw') katanaTrack(KATANA_MOVES.draw, (now - _equip.t0) / 1000, K); else if (does === 'look') { const t = (now - itemInspect.t0) / 1000; katanaTrack(KATANA_MOVES.look, t, K); for (const [at, name] of KATANA_LOOK_SOUNDS) if (at > (K.looked || 0) && at <= t) playEquipSound(name); K.looked = t; }
  else if (does === 'left' || does === 'right') { K.t += dt; katanaTrack(KATANA_MOVES[does], K.t, K); if (K.t >= KATANA_MOVES[does].secs) K.cut = ''; }
  else if (does === 'guard' && model._fangDeflect) { K.p.copy(MELEE_REST_POS).add(K.pivot); K.q.identity(); K.l = 0; }      // (Tidal Fang goes round like a fan instead)
  else katanaPlace(does !== 'guard' ? KATANA_REST : K.block < 0 ? KATANA_GUARD : KATANA_BLOCKS[K.block], K);
  if (does === 'guard') { const w = now / 1000; K.p.y += .003 * Math.sin(w * 2.1); K.p.x += .002 * Math.sin(w * 1.3); }
  if (K.since < K.blend) { const k = K.since / K.blend, e = does === 'guard' && K.block >= 0 ? 1 - (1 - k) ** 3 : k * k * (3 - 2 * k); K.p.lerpVectors(K.from.p, _kA.copy(K.p), e); K.q.copy(_kQ.copy(K.from.q).slerp(K.q, e)); K.l = K.from.l + (K.l - K.from.l) * e; }
  if (K.hit < .5) { const r = Math.exp(-K.hit * 15); K.p.z += .030 * r; K.p.y -= .010 * r; K.q.premultiply(_kQ.setFromAxisAngle(_kA.set(0, 0, 1), K.knock * .085 * r * Math.cos(K.hit * 42))); }      // the blow: it gives, and trembles
  layKatana(model);
}

// ── meeting a shot ──
// Sparks, light and the shot on its way back: all of it in one draw, in your view. Kinds: 0 a flame that flies out of the blow, 1 a spark, 2 the shot, 3 a star with four points, 4 a glow, 5 a ring that breaks up
const CLASH = (() => {
  const MOST = 208, one = new THREE.PlaneGeometry(2, 2), geo = new THREE.InstancedBufferGeometry(), set = () => new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4).setUsage(THREE.DynamicDrawUsage), A = { a: set(), b: set(), c: set(), d: set() }, u = { now: { value: 0 } };
  geo.setAttribute('position', one.attributes.position); geo.setIndex(one.index); for (const k in A) geo.setAttribute(k, A[k]); geo.instanceCount = MOST; for (let i = 0; i < MOST; i++) { A.a.setW(i, -1e6); A.b.setW(i, 1); }
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 a,b,c,d;uniform float now;varying vec2 q;varying vec3 tint;varying float age,kind;
      void main(){float t=now-a.w;age=t/b.w;kind=floor(c.z+.5);q=position.xy;tint=d.rgb;if(age<0.||age>=1.){gl_Position=vec4(0.,0.,-9.,1.);return;}vec3 p=a.xyz;
        if(kind<2.5){float drag=kind<.5?11.:kind<1.5?4.:.01,len=c.x*(kind<.5?.55+.45*sin(min(1.,age*2.2)*1.57)-.45*age:1.),wide=c.y*(kind<.5?1.-.7*age*age:1.);vec3 v=b.xyz;p+=v*(1.-exp(-t*drag))/drag;if(kind>.5&&kind<1.5){p.y-=5.*t*t;v.y-=10.*t;}
          vec3 way=normalize(v),e=p-way*len;vec2 s0=e.xy/max(.02,-e.z),s1=p.xy/max(.02,-p.z),along=s1-s0;float n=length(along);along=n>1e-5?along/n:vec2(1.,0.);vec3 m=mix(e,p,q.x*.5+.5);m.xy+=(vec2(-along.y,along.x)*q.y+along*q.x*.6)*wide*.5*(kind>1.5?max(1.,-m.z*.9):1.);gl_Position=projectionMatrix*vec4(m,1.);}
        else{float turn=c.w,k=kind<3.5?1.-.55*age*step(.02,b.x):kind<4.5?1.:1.;vec2 r=q*c.xy*.5*k;p.xy+=vec2(cos(turn)*r.x-sin(turn)*r.y,sin(turn)*r.x+cos(turn)*r.y);gl_Position=projectionMatrix*vec4(p,1.);}}`,
    fragmentShader: `varying vec2 q;varying vec3 tint;varying float age,kind;float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
      void main(){vec3 col=vec3(1.);float al=0.,solid=1.;
        if(kind<.5){float x=q.x*.5+.5,w=pow(max(0.,sin(3.1416*pow(x,.75))),.8),f=1.-abs(q.y)/max(w,.001);if(f<=0.)discard;float core=ss(.22,.52,f);col=mix(tint,vec3(1.),core);al=max(core,.62*ss(0.,.45,f))*(1.-ss(.55,1.,age));solid=.10+.90*core;}
        else if(kind<1.5){float f=(1.-abs(q.y))*(1.-abs(q.x));al=ss(0.,.45,f)*(1.-age*age);col=mix(tint,vec3(1.),ss(.3,.9,f));solid=.4;}
        else if(kind<2.5){float x=q.x*.5+.5,f=1.-abs(q.y);al=f*x*x*(1.-.5*age);col=mix(tint,vec3(1.),ss(.45,1.,f)*x);solid=.5;}
        else if(kind<3.5){vec2 p=abs(q);float f=1.-pow(p.x,.42)-pow(p.y,.42),r=length(q),fade=1.-ss(.45,1.,age);float core=ss(-.05,.06,f),glow=.62*exp(-5.2*r)*(1.-ss(.7,1.,r));al=max(core,glow)*fade;col=mix(tint,vec3(1.),max(core,ss(.25,.6,glow)));solid=.35+.65*core;}
        else if(kind<4.5){float r=length(q);al=pow(max(0.,1.-r),1.9)*(1.-ss(.25,1.,age));col=tint;solid=tint.b<.5?.55:0.;}
        else{float r=length(q),w=mix(.15,.020,ss(0.,.55,age)),k=atan(q.y,q.x),gap=ss(.50,1.,age),cut=ss(gap*2.1-1.05,gap*2.1-.75,sin(k*3.+age*5.)+.35*sin(k*7.)),d=abs(r-.80);al=max(ss(w,w*.35,d),.45*exp(-d*14.)*(1.-age))*(gap>0.?cut:1.)*(1.-ss(.88,1.,age))*(1.-ss(.93,1.,r));col=mix(tint,vec3(1.),.88);solid=.6;}
        if(al<.004)discard;gl_FragColor=vec4(col*al,al*solid);}` }));
  mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.renderOrder = 1002; mesh.name = 'clash'; mesh.visible = false; mesh.userData.eqFx = mesh.userData.noWorld = true; camera.add(mesh);
  const rnd = (a, b) => a + Math.random() * (b - a), C = new THREE.Color(), NONE = new THREE.Vector3(), KEY = _vmKey.intensity, P = new THREE.Vector3(), W = new THREE.Vector3(); let next = 3, glare = 0, until = 0, last = -9;      // (0, 1 and 2 are the star, its ring and the hot steel: they go along with the blade)
  const put = (i, kind, at, v, life, long, wide, tint, late = 0, turn = 0) => { A.a.setXYZW(i, at.x, at.y, at.z, u.now.value + late); A.b.setXYZW(i, v.x, v.y, v.z, life); A.c.setXYZW(i, long, wide, kind, turn); C.setHex(tint).convertLinearToSRGB(); A.d.setXYZW(i, C.r, C.g, C.b, 0); for (const k in A) A[k].needsUpdate = true; until = Math.max(until, u.now.value + late + life); };
  const add = (...a) => { put(next, ...a); next = 3 + (next - 2) % (MOST - 3); };
  return { mesh, A, u, get glare() { return glare; },
    // at: where on the blade, along: which way that lies on the screen (an angle), to: where the shot goes back to (in your view), more: only a few sparks more (the other pellets of a shot)
    burst(at, along, tint, to, more = false) {
      const n = more ? 3 : 10, off = rnd(0, 6.28); NONE.set(0, 0, 0);
      if (!more) { const big = Math.min(1, .55 + (u.now.value - last) * 1.6); last = u.now.value; glare = Math.max(glare, big); P.set(1, 0, 0); add(3, at, P, .11, .46 * big, .46 * big, tint, 0, along + .5); add(3, at, P, .08, .26 * big, .26 * big, tint, 0, along + 1.3); add(4, at, NONE, .13, .34 * big, .34 * big, 0xffffff); }      // (one after the other, their light is smaller: it is not to blind you)
      for (let i = 0; i < n; i++) { const a = off + (i + rnd(-.32, .32)) / n * 6.283, far = rnd(2.0, 4.2) * (i % 3 ? 1 : 1.25); W.set(Math.cos(a), Math.sin(a), rnd(-.35, .15)).multiplyScalar(far); add(0, P.copy(at).addScaledVector(W, .012), W, rnd(.15, .25), rnd(.10, .215), rnd(.024, .046), tint, rnd(.030, .045)); }
      for (let i = 0; i < n + 2; i++) { const a = rnd(0, 6.283), far = rnd(.7, 2.6); W.set(Math.cos(a) * far, Math.sin(a) * far + .5, rnd(-.8, .3)); add(1, at, W, rnd(.24, .50), rnd(.018, .045), rnd(.0022, .0038), tint, rnd(.02, .05)); }
      if (to) { W.copy(to).sub(at); const far = W.length(); W.multiplyScalar(80 / far); add(2, at, W, Math.max(.06, Math.min(.24, far / 80)), 2.2, .034, more ? 0xffffff : tint, .035); }
    },
    // the star that runs along the blade, and the ring round it as it sets out (k: 0..1; null: gone)
    glint(at, k, tint) { if (k == null) { for (const i of [0, 1]) A.a.setW(i, -1e6); A.a.needsUpdate = true; return; } NONE.set(0, 0, 0); put(0, 3, at, NONE, 9, .150 * (1 + .9 * Math.exp(-k * 22)), .150 * (1 + .9 * Math.exp(-k * 22)), tint, 0, Math.min(1, k / .45) * .785); if (k < .56) put(1, 5, at, NONE, 1, .118 * (1 + .25 * k), .118 * (1 + .25 * k), tint, -k / .56 * .999); else A.a.setW(1, -1e6); },
    // steel that has just been struck: red hot there, and cold again (k: 0..1)
    heat(at, along, k) { if (k == null) { A.a.setW(2, -1e6); A.a.needsUpdate = true; return; } NONE.set(0, 0, 0); put(2, 4, at, NONE, 1, .34 - .08 * k, .054, 0xff3d08, -k * .999, along); },
    tick(dt) { u.now.value += dt; if (glare > 0) { glare = glare < .02 ? 0 : glare * Math.exp(-dt * 17); _vmKey.intensity = KEY * (1 + 5.5 * glare); } mesh.visible = u.now.value < until && activeSlot === 'melee' && !SOCIAL_VIEW.mode; },
  };
})();
eachFrame('clash', dt => {
  CLASH.tick(dt); const model = activeSlot === 'melee' && meleeModels[selectedMeleeIdx], K = model?._katana, hot = K && model.visible && K.block >= 0 && K.hit < .26 && !model._fangDeflect;
  if (hot) { const a = katanaBlade(model, Math.max(0, K.met - .1)), b = katanaBlade(model, Math.min(1, K.met + .1)); CLASH.heat(katanaBlade(model, K.met), Math.atan2(b.y / -b.z - a.y / -a.z, b.x / -b.z - a.x / -a.z), K.hit / .26); } else if (CLASH.hot) CLASH.heat(null); CLASH.hot = hot;
  const runs = K && model.visible && K.does === 'guard' && !model._fangDeflect && K.star < .98; if (!runs) { if (CLASH.on) { CLASH.glint(null, null); CLASH.on = false; } return; }
  CLASH.on = true; CLASH.glint(katanaBlade(model, .06 + .92 * _eqSm(Math.min(1, K.star / .95))), K.star / .98, katanaTint());
});
const katanaTint = () => KATANA_SPARKS[wornModelSkin('melee', 'katana')?.id] || 0xffa62e;
const katanaCovers = i => { const [at, d] = KATANA_BLOCKS[i]; return Math.sign(at[0] + d[0] * .3); };      // the side of the picture where the middle of the blade is: 1 the right, -1 the left
// A shot has met the blade. from: who shot it (it goes back there). It throws the sword into another guard, never the same one twice, on the side the shot came from if that is far from where you look
function katanaMeets(model, from) {
  const K = model._katana, now = performance.now(), more = now - (K.metAt || 0) < 45, foe = from && remoteMeshes[from], to = foe ? camera.worldToLocal(foe.position.clone().add(new THREE.Vector3(0, 1.15 * (foe._bodyScale || 1), 0))) : null, ahead = to && to.z < -1, tan = _armTan(); if (!more) K.metAt = now;
  if (!more && !model._fangDeflect) {
    const side = ahead ? to.x / -to.z / (tan * camera.aspect) : 0, fits = KATANA_BLOCKS.map((_, i) => i).filter(i => i !== K.block && i !== K.before && (Math.abs(side) < .45 || katanaCovers(i) === Math.sign(side)));
    K.before = K.block; katanaTakesOver(K, .038); K.block = fits[Math.random() * fits.length | 0]; K.does = 'guard'; K.hit = 0; K.knock = Math.random() < .5 ? -1 : 1;
  }
  // where on the blade: as near as it comes to the line of the shot, once it is there
  const P = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, s = new THREE.Vector3(), best = new THREE.Vector3(), aim = ahead ? [to.x / -to.z, to.y / -to.z] : [0, 0]; if (model._fangDeflect || K.block < 0) { P.p.copy(K.p); P.q.copy(K.q); } else katanaPlace(KATANA_BLOCKS[K.block], P);
  const on = f => { const i = Math.min(7, Math.floor(f * 8)); return s.lerpVectors(K.blade[i], K.blade[i + 1], f * 8 - i).sub(K.pivot).applyQuaternion(P.q).add(P.p); }; let least = 1e9; for (let f = .34; f <= .80; f += .046) { on(f); const far = Math.hypot(s.x / -s.z - aim[0] * .5, s.y / -s.z - aim[1] * .5 - .06); if (far < least) { least = far; best.copy(s); if (!more) K.met = f; } }
  const b = on(.8).clone(), a = on(.3); CLASH.burst(best, Math.atan2(b.y - a.y, b.x - a.x), katanaTint(), ahead ? to : null, more); if (!more) model._onBlock?.(); return best;
}
