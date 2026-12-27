// ── Firecrackers ─────────────────────────────────────────────────────────────────────────────────
// Two of them. The Firecracker is one fat red one: its fuse spits for a second and a half, and it goes off with a bang that throws everybody near it into the air: a flower of sparks (sparks.js), a ring
// of white smoke and a rain of red paper. The Firecrackers are a string of small ones with a thick one at its end: it lies down where it falls and goes off from one end to the other, every bang throws the rest of it
// about, and whoever stands beside it is hurt a little by each of them, and jumps.
// Everybody sees the same one jump the same way: it is moved in steps of one length, and its dice are thrown from where and how it left the hand. The hits are the thrower's, as with
// every grenade here; the jumps are made by whoever moves that body.
//   PVP_CRACKERS.toss(id)       you throw one            .theirs(shot)   somebody else did ('bulletFired')
//   PVP_CRACKERS.held(id)       what it is in your hand  .ready()        everything is made, and known to the graphics card
//   PVP_CRACKERS.bang(at, floor, big, boxes)              what one looks and sounds like. big: 0 one of the string, 1 its last, 2 the fat one. boxes: what paper may lie on
//   PVP_CRACKERS.show(id, at)   one goes off there and does nothing to anybody (the battle simulator)
//   PVP_CRACKERS.tick(dt)       .clear()                 .live           those that are about
window.PVP_CRACKERS = (() => {
  'use strict';
  const P = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), one = list => list[Math.random() * list.length | 0], UP = P(0, 1, 0), FLAT = new THREE.Quaternion().setFromAxisAngle(P(1, 0, 0), -Math.PI / 2);
  const add = (...a) => PVP_SPECKS.add(...a), plain = () => !!window.PVP_BATTLE_SIM?.lowEffects, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), V = P(0, 0, 0), W = P(0, 0, 0), S = P(1, 1, 1), DIR = P(0, 0, 0), SIDE = P(0, 0, 0);
  const itemOf = id => SUPPORT_ITEMS.find(s => s.id === id), STRING = itemOf('firecrackers').bangs / 2 + 1;      // knots in the string: a pair of crackers at each, the thick one at the last
  // n: knots, gap: how far apart, high: how high it lies, bounce, drag: what the ground leaves of its speed at every step. fuse: it goes off so many seconds after the throw (the string: when it has come down)
  const KINDS = { firecrackers: { n: STRING, gap: .092, high: .021, bounce: .12, drag: .62, turns: 13 }, firecracker: { n: 2, gap: .25, high: .058, bounce: .42, drag: .9, turns: 17, rod: true, fuse: 1.5 } };
  const LONG = .118, THICK = .0185, FAT = [.37, .058], STEP = 1 / 60, FALL = 16, SPEED = 20, FEW = 12, PAPER = 2000, live = [], later = [];

  // ── what it is made of ──
  const kept = {}, once = (key, make) => kept[key] ||= make();
  // Red paper round a tube, a gold label, clay in both ends. The fuse end is at -.5.
  const tube = () => once('tube', () => {
    const red = [.80, .045, .03], dark = [.45, .02, .015], gold = [.95, .66, .16], clay = [.62, .55, .47], rows = [[0, -.5, clay], [.86, -.5, clay], [.86, -.5, dark], [1, -.455, red], [1, -.17, red], [1.035, -.17, gold], [1.035, .10, gold], [1, .10, red], [1, .455, red], [.86, .5, dark], [.86, .5, clay], [0, .5, clay]];
    const g = new THREE.LatheGeometry(rows.map(([r, y]) => new THREE.Vector2(r, y)), 9), paint = []; for (let i = 0; i <= 9; i++) for (const [, , c] of rows) paint.push(...c); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); return g;
  });
  const paper = () => once('paper', () => new THREE.MeshLambertMaterial({ vertexColors: true })), cord = () => once('cord', () => new THREE.CylinderGeometry(1, 1, 1, 5)), thread = () => once('thread', () => new THREE.MeshLambertMaterial({ color: 0x7d8a63 }));
  // A scrap of paper, a little curled
  const scrap = () => once('scrap', () => { const g = new THREE.PlaneGeometry(1, 1, 3, 1).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, .34 * (p.getX(i) * p.getX(i) * 4 - .5) + .1 * p.getZ(i)); g.computeVertexNormals(); return g; });
  function many(key, shape, look, most, dyed) {
    return once(key, () => { const m = new THREE.InstancedMesh(shape, look, most); m.count = 0; m.frustumCulled = false; m.raycast = () => {}; m.userData.noSmooth = true; m.name = 'firecracker-' + key; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (dyed) m.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(m); return m; });
  }
  const tubes = () => many('tubes', tube(), paper(), FEW * STRING * 2), cords = () => many('cords', cord(), thread(), FEW * STRING), scraps = () => many('scraps', scrap(), once('red', () => new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), PAPER, true);
  // One cracker into a list of many: from the knot at `foot` along `way`
  const lay = (into, foot, way, long, thick) => into.setMatrixAt(into.count++, M4.compose(W.copy(foot).addScaledVector(way, long / 2), Q.setFromUnitVectors(UP, way), S.set(thick, long, thick)));
  const tie = (into, a, b, thick) => { const far = DIR.subVectors(b, a).length(); if (far > 1e-4) into.setMatrixAt(into.count++, M4.compose(W.addVectors(a, b).multiplyScalar(.5), Q.setFromUnitVectors(UP, DIR.divideScalar(far)), S.set(thick, far, thick))); };

  // ── how it flies and lies ──
  // Dice that fall the same way on every screen (mulberry32)
  function dice(...from) { let n = from.reduce((h, v) => Math.imul(h ^ Math.round(v * 1000), 0x01000193) >>> 0, 0x811c9dc5); return () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // Its sounds are made while the fuse burns, one after the other, not when it goes off
  let sounds = false;
  function cookSounds() { if (sounds || !getAudioCtx()) return; sounds = true; [...[0, 1, 2, 3].map(k => ['cracker', k]), ['cracker_fat', ''], ['cracker_last', '']].forEach(([name, kind], i) => setTimeout(() => cooked(`event ${name} ${kind}`, s => EVENT_SOUNDS[name].make(s, {}), { v: SOUND_MIX }), 40 + i * 50)); }
  function start(id, from, dir, ownerId, hurts) {
    cookSounds(); const kind = KINDS[id], LINKS = kind.n, d = dice(from.x, from.y, from.z, dir.x, dir.y, dir.z), s = { id, kind, ownerId, hurts, d, epoch: matchEpoch, map: activeMapName, first: 0, half: 0, bangs: 0, age: 0, spare: 0, next: kind.fuse || Infinity, down: 0, near: [], nearAt: null, had: new Map() }, across = P(dir.z, 0, -dir.x).normalize(), spin = across.clone().multiplyScalar(-kind.turns).add(P(d() * 8 - 4, d() * 10 - 5, d() * 8 - 4));
    for (const k of ['at', 'was', 'v']) s[k] = new Float64Array(LINKS * 3); s.on = new Uint8Array(LINKS); s.lean = Float32Array.from({ length: LINKS * 2 }, () => d());
    for (let i = 0; i < LINKS; i++) {      // (the string is folded up in the hand, and it opens as it turns over in the air)
      const u = i / (LINKS - 1) - .5, r = kind.rod ? P(0, -u * kind.gap, 0) : across.clone().multiplyScalar(.05 * Math.cos(i * 2.1)).add(P(0, u * .5, 0)).addScaledVector(dir, .05 * Math.sin(i * 2.1)), v = spin.clone().cross(r).addScaledVector(dir, SPEED);
      [r.x + from.x, r.y + from.y, r.z + from.z].forEach((n, k) => { s.at[i * 3 + k] = s.was[i * 3 + k] = n; }); [v.x, v.y, v.z].forEach((n, k) => { s.v[i * 3 + k] = n; });
    }
    live.push(s); if (live.length > 24) live.shift(); return s;
  }
  const knot = (s, i, to = P(0, 0, 0)) => to.fromArray(s.at, i * 3);

  // How high the ground is at x, z for something at height y; boxes are not asked, the string runs into those (below)
  function floorAt(x, y, z) { let h = y > -.6 && floorExistsAt(x, z) ? 0 : -1e4; const hill = MAP_TERRAIN[activeMapName], ramp = rampFloorAt(x, z, y); if (hill) h = Math.max(h, hill(x, z)); if (ramp) h = Math.max(h, ramp.y); return h; }
  function boxesNear(s) {
    const [x, y, z] = [0, 1, 2].map(k => s.at[(s.first + s.kind.n - 1 >> 1) * 3 + k]); if (s.nearAt && Math.hypot(x - s.nearAt[0], y - s.nearAt[1], z - s.nearAt[2]) < 2) return s.near;
    const hill = MAP_TERRAIN[activeMapName], r = 5; s.nearAt = [x, y, z];
    return s.near = wallColliders.filter(({ min, max, rampStair }) => !rampStair && max.x > x - r && min.x < x + r && max.z > z - r && min.z < z + r && max.y > y - r && min.y < y + r && !(hill && max.y < hill((min.x + max.x) / 2, (min.z + max.z) / 2) + .3));
  }
  // The first box on the way from a to b: { t: how far along, k: which axis, side }. Null: the way is free. (Whatever begins inside a box may leave it.)
  const LOW = ['x', 'y', 'z'];
  function meets(boxes, a, b, R) {
    let best = null;
    for (const box of boxes) {
      let from = -Infinity, to = Infinity, k = -1, side = 0;
      for (let j = 0; j < 3 && from <= to; j++) {
        const lo = box.min[LOW[j]] - R, hi = box.max[LOW[j]] + R, way = b[j] - a[j]; if (Math.abs(way) < 1e-9) { if (a[j] <= lo || a[j] >= hi) to = -Infinity; continue; }
        const t0 = (way > 0 ? lo : hi) - a[j], t1 = (way > 0 ? hi : lo) - a[j]; if (t0 / way > from) { from = t0 / way; k = j; side = way > 0 ? -1 : 1; } to = Math.min(to, t1 / way);
      }
      if (from <= to && k >= 0 && from >= 0 && from <= 1 && (!best || from < best.t)) best = { t: from, k, side };
    }
    return best;
  }
  const A = [0, 0, 0], B = [0, 0, 0];
  function step(s) {
    const { at, was, v, on, first, kind: { n: LINKS, gap, high, bounce: back, drag, rod } } = s, end = LINKS - 1; s.age += STEP;
    for (let i = first; i < LINKS; i++) { const n = i * 3; v[n + 1] -= FALL * STEP; for (let k = 0; k < 3; k++) { was[n + k] = at[n + k]; v[n + k] *= .992; at[n + k] += v[n + k] * STEP; } }
    // a string: no knot farther from the next than it is long, and it does not fold flat. (The fat one is stiff.)
    const hold = (i, j, far, tight) => { const a = i * 3, b = j * 3, dx = at[b] - at[a], dy = at[b + 1] - at[a + 1], dz = at[b + 2] - at[a + 2], d = Math.hypot(dx, dy, dz) || 1e-6; if (tight ? d <= far : d >= far) return;
      const heavy = j === end && !rod ? .25 : .5, k = (d - far) / d; for (const [n, share] of [[a, 1 - heavy], [b, -heavy]]) { at[n] += dx * k * share; at[n + 1] += dy * k * share; at[n + 2] += dz * k * share; } };
    for (let turn = 0; turn < 5; turn++) { for (let i = first; i < end; i++) hold(i, i + 1, gap, true); if (rod) hold(0, 1, gap, false); for (let i = first; i < end - 1; i++) hold(i, i + 2, gap * 1.3, false); }
    const boxes = boxesNear(s);
    for (let i = first; i < LINKS; i++) {
      const n = i * 3; let lies = false; const bounce = [0, 0, 0]; for (let k = 0; k < 3; k++) { A[k] = was[n + k]; B[k] = at[n + k]; }
      for (let more = 0; more < 3; more++) { const hit = meets(boxes, A, B, high); if (!hit) break; const into = (B[hit.k] - A[hit.k]) / STEP; B[hit.k] = A[hit.k] + (B[hit.k] - A[hit.k]) * hit.t + hit.side * .002; if (Math.abs(into) > 1.5) bounce[hit.k] = -back * into; if (hit.k === 1 && hit.side > 0) lies = true; }
      const ground = floorAt(B[0], B[1], B[2]) + high; if (B[1] < ground) { const into = (B[1] - A[1]) / STEP; B[1] = ground; if (into < -1.5) bounce[1] = -back * into; lies = true; }
      for (let k = 0; k < 3; k++) { at[n + k] = B[k]; v[n + k] = bounce[k] || (B[k] - A[k]) / STEP * (k === 1 || !lies ? 1 : drag); }
      on[i] = lies ? 1 : 0; if (lies && !s.down) { s.down = s.age; if (!rod) s.next = s.age + .14; }
    }
    if (!s.down && s.age > 2.2 && s.next === Infinity) s.next = s.age;                                        // (it never came down: it goes off in the air)
    while (s.age >= s.next && !s.over) bang(s);
  }

  // ── a bang ──
  function bang(s) {
    const { d, v, id, kind: { n: LINKS, rod } } = s, i = s.first, at = rod ? knot(s, 0).lerp(knot(s, 1), .5) : knot(s, i), floor = floorNear(at, s.near), use = itemOf(id); s.bangs++;
    if (rod) { s.over = true; looks(at, floor, 2, s.near); hits(s, at, use.radius, use.damage, 2); return; }
    if (i === LINKS - 1) { s.over = true; looks(at, floor, 1, s.near); hits(s, at, use.lastRadius, use.last, 1); return; }
    s.half ^= 1; if (!s.half) s.first++;
    // the rest of the string is thrown about: up, and to any side, the near end most
    for (let j = s.first; j < Math.min(LINKS, i + 8); j++) { const k = .72 ** (j - i) * (j === LINKS - 1 ? .5 : 1), n = j * 3; v[n] += (d() - .5) * 9 * k; v[n + 1] += (1.3 + 3.4 * d()) * k; v[n + 2] += (d() - .5) * 9 * k; }
    s.next = s.age + (s.first === LINKS - 1 ? .42 : s.bangs < 4 ? .13 : .035 + .115 * d() * d() + .02 * d());      // (rattling, never even; the thick one keeps you waiting)
    looks(at, floor, 0, s.near); hits(s, at, use.radius, use.damage, 0);
  }
  const floorNear = (at, boxes) => { let h = floorAt(at.x, at.y, at.z); for (const b of boxes) if (b.max.y > h && b.max.y < at.y + .05 && at.x > b.min.x && at.x < b.max.x && at.z > b.min.z && at.z < b.max.z) h = b.max.y; return h; };
  function hits(s, at, r, damage, big) {
    if (inLobby || !gameStarted || window.PVP_BATTLE_SIM?.active) return;                                    // (the simulator reckons for itself)
    const now = performance.now(), up = high => Math.sqrt(2 * GRAVITY * high), near = (x, y, z) => { const d = Math.hypot(x - at.x, z - at.z); return Math.abs(y - at.y) < (big ? 2.2 : 1.3) && d < r + .3 ? 1 - d / (r + .3) : 0; }, may = id => id !== s.ownerId && !friendlyFireBlocked(id, s.ownerId) && now >= (s.had.get(id) || 0);
    if (big === 2) { applyBlastImpulse(at, { radius: r, power: BLAST_POWER * .62 }); window.PVP_RAGDOLL?.blast(at, r + 1); window.PVP_TROWEL?.blast(at); if (s.hurts) damageStructuresInBlast(at, s.id, r); }      // (that far it is a grenade like the others)
    // Up they go, everybody who is near and can: my bots here, somebody else's on their screen, and I. (Before they are hurt: whoever falls, falls the way the bang threw them.)
    for (const bot of gameBots) {
      const k = bot.dead || bot.boss || bot._driving || bot.yVel && !big ? 0 : near(bot.x, bot.y || 0, bot.z); if (!k || !may(bot.id) || remoteMeshes[bot.id]?._ice?.block || !openLine(at.x, at.y + .5, at.z, bot.x, (bot.y || 0) + 1, bot.z)) continue;
      s.had.set(bot.id, now + rnd(210, 330)); const away = Math.hypot(bot.x - at.x, bot.z - at.z) || 1, push = [2.4, 7, 6 + 14 * k][big]; bot.y = bot.y || 0; bot.yVel = up([rnd(.22, .5), 1, .8 + 2.6 * k][big]); bot.kbVX = (bot.kbVX || 0) + (bot.x - at.x) / away * push; bot.kbVZ = (bot.kbVZ || 0) + (bot.z - at.z) / away * push;
      if (big) { bot._ringoutKiller = s.ownerId; bot._ringoutKillerUntil = Date.now() + 4500; }                  // (and if that takes it over the edge, it is the thrower's)
    }
    if (s.hurts) for (const foe of foesNear({ x: at.x, y: at.y - .1, z: at.z }, r, s.ownerId)) if (foe.id !== myId) strikeById(foe.id, s.id, { damageOverride: big ? Math.round(damage * (1 - .55 * foe.d / r)) : damage, periodic: !big });
    const me = camera.position; if (big === 2 || isDead || pilotedVehicle || iceHolds() || !near(me.x, playerFeetY(), me.z) || !may(myId) || slamState || !isPlayerGrounded() || !openLine(at.x, at.y + .5, at.z, me.x, me.y - .4, me.z)) return;
    s.had.set(myId, now + 380); slamState = { vel: up(big ? .8 : .28), type: 'jump' };
  }

  // ── what a bang looks and sounds like ──
  const daylight = () => Math.max(.26, Math.min(1, sun.intensity * .42 + mapAmbient.intensity * .5 + mapSkyFill.intensity * .4)), grey = (r, g, b) => { const k = daylight(); return Math.round(r * k) << 16 | Math.round(g * k) << 8 | Math.round(b * k); };
  const ball = (a, e, v) => P(Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v, Math.sin(a) * Math.cos(e) * v);
  const HOT = [0xffffff, 0xfff0b8, 0xffd060, 0xffa030];
  // Nothing burns here as it does in every other explosion: no ball of fire, no black smoke. A light that blinds, and out of it a flower of sparks, gold outside, red inside, that opens, hangs, sinks
  // and crackles; white smoke; and paper.
  // One layer of it. n: how many, v: how fast [from, to], up: how steep [from, to] (1.57: straight up), and what PVP_SPARKS wants to know: life, tail, thick, drag, fall, pop [from, to] and the two colours
  const GOLD = { hot: [0xffd050, 0xffbf2e, 0xffe27c], cold: [0xff8208, 0xff6204] }, RED = { hot: [0xff4a2c, 0xff3320, 0xff7048], cold: [0xd0100a, 0xa80a06] }, WHITE = { hot: [0xffffff], cold: [0xffdc8c] };
  const FLOWERS = [
    [{ n: 18, v: [10, 19], up: [-.1, 1.5], life: [.24, .52], tail: .1, thick: .026, drag: 6, ...GOLD }, { n: 7, v: [7, 12], up: [-.1, 1.5], life: [.2, .42], tail: .09, thick: .024, drag: 6, ...RED }, { n: 5, v: [24, 36], up: [.1, 1.5], life: [.1, .16], tail: .05, thick: .028, drag: 9, ...WHITE }],
    [{ n: 90, v: [16, 19], up: [-.1, 1.5], life: [.7, 1.25], tail: .24, thick: .038, drag: 3.5, pop: [.35, .7], ...GOLD }, { n: 55, v: [9, 12], up: [-.1, 1.5], life: [.6, 1.05], tail: .22, thick: .038, drag: 3.5, pop: [.2, .35], ...RED }, { n: 24, v: [36, 52], up: [.05, 1.5], life: [.15, .24], tail: .07, thick: .045, drag: 8, ...WHITE }],
    [{ n: 210, v: [25, 29], up: [-.08, 1.5], life: [1, 1.75], tail: .34, thick: .055, drag: 3.4, pop: [.5, 1.1], ...GOLD }, { n: 150, v: [15, 19], up: [-.08, 1.5], life: [.9, 1.5], tail: .32, thick: .055, drag: 3.4, pop: [.3, .55], ...RED },
      { n: 70, v: [50, 82], up: [.03, 1.5], life: [.2, .34], tail: .09, thick: .06, drag: 7, ...WHITE }, { n: 64, v: [24, 38], up: [.75, 1.55], life: [1.6, 2.6], tail: .55, thick: .046, drag: 2.4, pop: [.5, 1], ...GOLD }],
  ];
  // Nothing flies through a wall. How much of its way (v / drag metres, then the air has stopped it) something thrown from `at` has: 1, all of it
  // (floor: what is thrown down skids along it, and does not slip through under a wall)
  const room = (walls, at, v, drag, floor = -1e4) => meets(walls, [at.x, at.y, at.z], [at.x + v.x / drag, Math.max(floor + .02, at.y + v.y / drag), at.z + v.z / drag], .03)?.t ?? 1;
  function flower(at, floor, big, few, walls) {
    for (const { n, v, up, life, pop, hot, cold, ...more } of FLOWERS[big]) for (let i = 0, m = Math.round(n * few), turn = rnd(0, 6.28); i < m; i++) { const low = Math.sin(up[0]), e = Math.asin(low + (Math.sin(up[1]) - low) * (i + Math.random()) / m);      // (as many on every piece of the dome)
      const way = ball(turn + i * 2.39996 + rnd(-.12, .12), e, rnd(...v)), share = room(walls, at, way, more.drag, floor); PVP_SPARKS.add({ at, v: way, life: Math.min(rnd(...life), share < 1 ? -Math.log(1 - share) / more.drag : 9), pop: pop ? rnd(...pop) : 0, hot: one(hot), cold: one(cold), floor, ...more }); }      // (one that meets a wall cracks there)
  }
  function looks(at, floor, big, boxes) {
    const far = at.distanceTo(camera.position), onGround = at.y - floor < .6, few = isTouchUI() ? .6 : 1, close = Math.max(0, 1 - far / [9, 9, 22][big]), sort = list => list[big], ground = P(at.x, floor + .04, at.z);
    playSoundEvent(['cracker', 'cracker_last', 'cracker_fat'][big], { position: at.clone(), kind: Math.random() * 4 | 0, volume: big ? 1.1 : rnd(.62, 1), pitch: big ? 1 : rnd(.82, 1.28), minGap: 0 });
    if (close > 0) { _slamShakeT = Math.max(_slamShakeT, sort([.12, .34, .55])); _slamShakeAmp = Math.max(_slamShakeAmp, sort([.011, .024, .036]) * close); }      // (a gentle one)
    blowPaper(at, sort([1.1, 2.6, 5]), sort([2.6, 5, 9]));
    if (plain()) return;
    const glare = sort([rnd(.8, 1.25), 2.6, 6]), mid = P(at.x, at.y + sort([.05, .3, .8]), at.z);
    add('glint', { at: mid, size: 1.2 * glare, life: sort([.075, .11, .17]), color: 0xfff6dc, glow: true, hold: .45 }); add('puff', { at: mid, size: .4 * glare, life: sort([.06, .08, .12]), color: 0xffffff, glow: true, hold: .6 }); add('puff', { at: mid, size: 1.05 * glare, grow: 1.3, life: sort([.13, .18, .34]), color: 0xffd9a0, alpha: .6, glow: true });
    if (onGround) add('lit', { at: ground, turn: FLAT, size: 2.2 * glare, life: sort([.15, .24, .5]), color: 0xffdca8, alpha: .8, glow: true });
    if (far > 160) return;
    const reach = sort([3.5, 6, 11]), walls = wallColliders.filter(({ min, max }) => max.x > at.x - reach && min.x < at.x + reach && max.z > at.z - reach && min.z < at.z + reach && max.y > at.y - 1 && min.y < at.y + reach); flower(mid, floor, big, few, walls);
    const puff = (from, v, size, life, floor, how) => PVP_BLAST.gas(from, v.multiplyScalar(room(walls, from, v, how.drag)), size, life, floor, white, how);
    // its smoke is white, and hangs about: after a whole string you can hardly see the ground
    const white = [0xdedad2, 0xffffff, 0xefebe4].map(c => grey(c >> 16, c >> 8 & 255, c & 255)); white.push(2);
    for (let i = 0, n = sort([1, 5, 9]), a = rnd(0, 6.28); i < n; i++) { const out = sort([0, 3, 5.5]), b = a + i / n * 6.2832; puff(P(at.x + Math.cos(b) * out * .08, at.y + .15, at.z + Math.sin(b) * out * .08), P(Math.cos(b) * out + rnd(-.6, .6), rnd(.7, 1.5), Math.sin(b) * out + rnd(-.6, .6)), rnd(.55, .85) * sort([1, 1.5, 1.9]), rnd(.45, .75) * sort([1, 1.3, 1.5]), floor, { wait: sort([.03, .05, .06]), drag: 2 }); }
    for (let i = 0, n = sort([1, 6, 9]); i < n; i++) add('puff', { at: P(at.x + rnd(-.1, .1), at.y + .1, at.z + rnd(-.1, .1)), v: P(rnd(-.5, .5) * (big ? 2.4 : 1), rnd(.35, .95), rnd(-.5, .5) * (big ? 2.4 : 1)), size: rnd(.18, .3) * (big ? 1.7 : 1), grow: 4.2, life: rnd(1.6, 2.8), color: grey(222, 218, 210), alpha: .2 });
    if (onGround) add('burnt', { at: P(at.x, floor + .03 + Math.random() * .006, at.z), turn: FLAT.clone().multiply(new THREE.Quaternion().setFromAxisAngle(P(0, 0, 1), rnd(0, 6.28))), size: sort([rnd(.07, .13), .4, .6]), life: 13, alpha: sort([.5, .6, .6]), hold: .75 });
    tear(at, floor, Math.round(sort([10, 190, 620]) * few), big, boxes, walls);
    // while the stars crack the ground flickers under them
    if (big && onGround) for (let i = 0, n = sort([0, 9, 24]); i < n; i++) later.push([sort([0, .6, .85]) + rnd(0, sort([0, .55, .8])), () => { const a = rnd(0, 6.28), r = rnd(0, sort([0, 3.4, 6])); add('lit', { at: P(at.x + Math.cos(a) * r, floor + .045, at.z + Math.sin(a) * r), turn: FLAT, size: rnd(1.4, 2.8), life: .09, color: 0xffe2ae, alpha: .4, glow: true }); }]);
    // The fat one blows a ring of smoke, which rolls outwards and climbs
    if (big === 2) for (let i = 0, n = 26; i < n; i++) { const a = (i + rnd(-.3, .3)) / n * 6.2832; puff(P(at.x + Math.cos(a) * 1.4, at.y + 1.1, at.z + Math.sin(a) * 1.4), P(Math.cos(a) * 8.4, 7, Math.sin(a) * 8.4), rnd(1.5, 2.2), rnd(1.4, 1.9), -1000, { drag: 2, wait: .12, rise: .5 }); }
  }
  // The end that burns: a bead of light that spits, and a thread of smoke
  function hiss(s, dt) {
    if (plain()) return; const k_ = s.kind.rod ? 1.9 : 1, at = fuseEnd(s, V).clone(); if (at.distanceToSquared(camera.position) > 3600) return;
    add('puff', { at, size: rnd(.035, .075) * k_, life: .05, color: 0xffd890, glow: true }); if (Math.random() < .5) add('glint', { at, size: rnd(.1, .19) * k_, life: .045, color: 0xffe6b0, glow: true }); add('puff', { at, size: rnd(.12, .2) * k_, life: .05, color: 0xff8a2a, alpha: .5, glow: true });
    for (let k = Math.round((1 + rnd(0, 1.4)) * k_); k--;) add('chip', { at, v: ball(rnd(0, 6.28), rnd(-1.2, 1.5), rnd(1, 4.2) * Math.sqrt(k_)), size: [.006 * k_, .006 * k_, .04], streak: .02, color: one(HOT), life: rnd(.08, .3), fall: 9, glow: true });
    if ((s.puffs = (s.puffs || 0) + dt) > .045) { s.puffs = 0; add('puff', { at, v: P(0, rnd(.2, .5), 0), size: .035 * k_, grow: 4.5, life: rnd(.5, .9), color: grey(210, 206, 198), alpha: .26 }); }
  }

  // ── paper ──
  // Torn off, it is thrown out hard and stops at once in the air, sails down from side to side, and lies there. The next bang beside it throws it up again.
  const REDS = [0xc9140c, 0xa80f0a, 0xd8261a, 0xb8160e, 0xe03a2a, 0xe6b13a, 0xd9b9a8], bits = Array(PAPER), E = new THREE.Euler(), C = new THREE.Color(); let nextBit = 0, moving = new Set();
  const place = b => { scraps().setMatrixAt(b.i, M4.compose(V.set(b.x, b.y, b.z), T.setFromEuler(E.set(b.rx, b.ry, b.rz)), S.set(b.w * b.k, Math.min(b.w, b.l) * b.k, b.l * b.k))); };
  function tear(at, floor, n, big, boxes, walls) {
    const mesh = scraps(), from = P(at.x, at.y + .1, at.z);
    for (let i = 0; i < n; i++) {
      const v = ball(rnd(0, 6.28), rnd(.1, 1.5), rnd(3, [10, 17, 30][big])); v.multiplyScalar(room(walls, from, v, 3.1) * .97); const k = nextBit++ % PAPER, whole = Math.random() < .12, b = { i: k, x: at.x, y: from.y, z: at.z, vx: v.x, vy: v.y, vz: v.z, rx: rnd(0, 6), ry: rnd(0, 6), rz: rnd(0, 6), sx: rnd(-16, 16), sz: rnd(-16, 16), sinks: big === 2 ? rnd(.7, 2.2) : rnd(.8, 1.9), sways: rnd(.4, 1.2), beat: rnd(4, 8), w: (whole ? rnd(.07, .1) : rnd(.03, .07)) * [1, 1.1, 1.55][big], l: (whole ? rnd(.1, .16) : rnd(.035, .1)) * [1, 1.1, 1.55][big], k: 1, age: 0, life: rnd(12, 19), floor, boxes, sunk: Math.random() * .012 };
      bits[k] = b; moving.add(b); mesh.setColorAt(k, C.set(one(REDS)));
    }
    mesh.count = Math.min(PAPER, nextBit); mesh.instanceColor.needsUpdate = true;
  }
  function blowPaper(at, r, hard) {
    for (const b of bits) { if (!b || moving.has(b)) continue; const dx = b.x - at.x, dz = b.z - at.z, d = Math.hypot(dx, dz); if (d > r || Math.abs(b.y - at.y) > .5 || Math.random() < .35) continue;
      const k = hard * (1 - d / r); b.vx = dx / (d || 1) * k * rnd(.5, 1.4); b.vz = dz / (d || 1) * k * rnd(.5, 1.4); b.vy = k * rnd(.6, 1.6); b.sx = rnd(-14, 14); b.sz = rnd(-14, 14); moving.add(b); }
  }
  let lookAt = 0;
  function movePaper(dt) {
    if (!moving.size && !nextBit) return; const slow = Math.exp(-3.1 * dt); let drawn = false;
    for (const b of moving) {
      if (bits[b.i] !== b) { moving.delete(b); continue; }                                       // (its place went to a newer one)
      b.age += dt; b.vx *= slow; b.vz *= slow; b.vy = -b.sinks + (b.vy + b.sinks) * slow; const sway = Math.sin(b.age * b.beat + b.i) * b.sways;
      b.x += (b.vx + sway * Math.cos(b.i)) * dt; b.y += b.vy * dt; b.z += (b.vz + sway * Math.sin(b.i)) * dt; b.rx += b.sx * dt; b.rz += b.sz * dt; b.sx *= 1 - .6 * dt; b.sz *= 1 - .6 * dt; b.floor = Math.abs(b.x - (b.fx ?? 1e9)) + Math.abs(b.z - (b.fz ?? 1e9)) > .5 ? floorNear(V.set(b.fx = b.x, b.y + .02, b.fz = b.z), b.boxes) : b.floor;
      if (b.y <= b.floor + .012 + b.sunk && b.vy < 0) { b.y = b.floor + .012 + b.sunk; b.rx = rnd(-.16, .16) + (Math.random() < .5 ? Math.PI : 0); b.rz = rnd(-.16, .16); moving.delete(b); } else if (b.y < -40) { b.k = 0; moving.delete(b); }
      place(b); drawn = true;
    }
    // now and then: what has lain there long enough shrinks away
    if ((lookAt += dt) > .1) { for (const b of bits) if (b && b.k > 0) { if (!moving.has(b)) b.age += lookAt; if (b.age > b.life) { b.k = Math.max(0, b.k - lookAt * 1.6); place(b); drawn = true; } } lookAt = 0; }
    if (drawn) scraps().instanceMatrix.needsUpdate = true;
  }

  // ── every frame ──
  const between = (s, i, to) => { const n = i * 3, k = s.spare / STEP; return to.set(s.was[n] + (s.at[n] - s.was[n]) * k, s.was[n + 1] + (s.at[n + 1] - s.was[n + 1]) * k, s.was[n + 2] + (s.at[n + 2] - s.was[n + 2]) * k); };
  const K = Array.from({ length: STRING }, () => P(0, 0, 0)), WAY = P(0, 0, 0), OUT = P(0, 0, 0);
  // Where the fuse burns: it gets shorter as it does
  const fuseEnd = (s, to) => { const i = s.first, { rod, fuse } = s.kind; between(s, i, to); if (rod) { between(s, 1, WAY); WAY.sub(to).normalize(); return to.addScaledVector(WAY, s.kind.gap / 2 - FAT[0] / 2 - .02 - .2 * Math.max(0, 1 - s.age / fuse)); } if (i < STRING - 1) { between(s, i + 1, WAY); WAY.sub(to).normalize(); to.addScaledVector(WAY, -.075); } to.y += .012; return to; };
  function draw() {
    const t = tubes(), c = cords(); t.count = c.count = 0;
    for (const s of live.slice(-FEW)) {
      const { first, kind } = s, LINKS = kind.n; for (let i = first; i < LINKS; i++) between(s, i, K[i]);
      if (kind.rod) { WAY.subVectors(K[1], K[0]).normalize(); K[0].lerp(K[1], .5).addScaledVector(WAY, -FAT[0] / 2); lay(t, K[0], WAY, ...FAT); tie(c, fuseEnd(s, V).clone(), K[0], .008); continue; }
      tie(c, fuseEnd(s, V).clone(), K[first], .006);
      for (let i = first; i < LINKS; i++) {
        WAY.subVectors(K[Math.min(LINKS - 1, i + 1)], K[Math.max(first, i - 1)]); if (WAY.lengthSq() < 1e-8) WAY.set(1, 0, 0); WAY.normalize(); if (i < LINKS - 1) tie(c, K[i], K[i + 1], .006); else { lay(t, K[i], WAY, LONG * 1.75, THICK * 2.1); continue; }
        SIDE.crossVectors(WAY, UP); if (SIDE.lengthSq() < .06) SIDE.set(1, 0, 0); SIDE.normalize();
        for (const k of [0, 1]) { if (i === first && s.half && !k) continue; OUT.copy(SIDE).multiplyScalar(k ? 1 : -1).addScaledVector(WAY, .45 + .5 * s.lean[i * 2 + k]); if (!s.on[i]) OUT.y -= .35; lay(t, K[i], OUT.normalize(), LONG, THICK); }
      }
    }
    t.instanceMatrix.needsUpdate = c.instanceMatrix.needsUpdate = true;
  }
  let shown = false;
  function tick(dt) {
    for (let i = later.length - 1; i >= 0; i--) if ((later[i][0] -= dt) <= 0) later.splice(i, 1)[0][1]();
    movePaper(dt);
    if (!live.length) { if (shown) { shown = false; tubes().count = cords().count = 0; } return; }
    for (let i = live.length - 1; i >= 0; i--) {
      const s = live[i]; if (s.epoch !== matchEpoch || s.map !== activeMapName) { live.splice(i, 1); continue; }
      s.spare += Math.min(dt, .1); while (s.spare >= STEP && !s.over) { s.spare -= STEP; step(s); }
      if (s.over || s.at[(s.kind.n - 1) * 3 + 1] < -40) { live.splice(i, 1); continue; }
      hiss(s, dt);
    }
    shown = true; draw();
  }
  function clear() { live.length = later.length = 0; PVP_SPARKS.clear(); moving.clear(); bits.fill(undefined); nextBit = 0; for (const key of ['tubes', 'cords', 'scraps']) if (kept[key]) kept[key].count = 0; }

  // ── thrown ──
  function toss(id) {
    ready(); const from = P(.12, -.18, -.30).applyQuaternion(camera.quaternion).add(camera.position), dir = P(0, .16, -1).applyQuaternion(camera.quaternion).normalize();
    if (javelinWallDistance(camera.position, from.clone().sub(camera.position).normalize(), .5) < .5) from.copy(camera.position);      // nose to a wall: not from the far side of it
    start(id, from, dir, myId, true); playSoundEvent('grenade_throw', { volume: .7, minGap: 0 }); playSoundEvent('cracker_fuse', { volume: 1, minGap: 0 });
    socket.emit('shoot', { x: from.x, y: from.y, z: from.z, dx: dir.x, dy: dir.y, dz: dir.z, weapon: id });
  }
  function theirs(b) {
    const from = P(b.x, b.y, b.z), dir = P(b.dx, b.dy, b.dz); if (![...from, ...dir].every(Number.isFinite) || dir.length() > 1.2 || inLobby) return;
    ready(); start(b.weapon, from, dir, b.ownerId, false); playSoundEvent('grenade_throw', { position: from, remote: true, volume: .7 }); playSoundEvent('cracker_fuse', { position: from, remote: true, minGap: 0 });
  }
  function show(id, at) { if (KINDS[id].rod) looks(at, floorNear(at, []), 2, []); else start(id, P(at.x, at.y + .35, at.z), P(0, -.1, 0), null, false); }
  // In your hand: the fat one, or a string of them, tied up; the fuse sticks out on top. (One mesh for each paint, and `_blended`: nobody adds slopes between the tubes and their labels.)
  function held(id) {
    const { g, M, paint, end } = lpProp(), red = [paint(0xc4160d, .62, .04), paint(0xae100a, .62, .04)], gold = paint(0xe8b23a, .4, .35), clay = paint(0x9b8c78, .9, 0), round = new THREE.CylinderGeometry(1, 1, 1, 14).toNonIndexed(), body = new THREE.CylinderGeometry(1, 1, 1, 8).toNonIndexed(), heaps = new Map(), down = P(0, -1, 0);
    const part = (look, foot, way, from, to, thick, shape = body) => { if (!heaps.has(look)) heaps.set(look, []); heaps.get(look).push(shape.clone().applyMatrix4(M4.compose(W.copy(foot).addScaledVector(way, (from + to) / 2), Q.setFromUnitVectors(UP, way), S.set(thick, to - from, thick)))); };
    const fuse = (at, k) => { for (const [x, up, z] of [[.006, .016, .002], [.013, .010, .004], [.015, -.001, .003], [.010, -.010, 0]]) { const way = P(x, up, z).multiplyScalar(k), far = way.length(); part(thread(), at, way.clone().normalize(), 0, far, .0018 * k); at = at.clone().add(way); } part(M.dark, at, P(.6, -.8, 0).normalize(), 0, .005 * k, .0024 * k); };
    if (id === 'firecracker') {
      const top = P(0, .082, 0), bit = (look, from, to, thick) => part(look, top, down, from, to, thick, round);
      bit(clay, -.001, .163, .0226); bit(red[1], .002, .160, .0258); bit(red[0], .006, .156, .0268); for (const y of [.013, .143]) bit(gold, y, y + .005, .0275); bit(gold, .026, .080, .0274); bit(red[1], .030, .033, .0277); bit(red[1], .073, .076, .0277);
      for (const a of [0, 2.0944, 4.1888]) { const g_ = new THREE.BoxGeometry(.017, .017, .0016).toNonIndexed(), m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, .029, .0272)).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 4)); heaps.get(red[0]).push(g_.applyMatrix4(m)); }      // (a red diamond on the label, on three sides)
      fuse(top, 1.55);
    } else {
      const cracker = (foot, way, long, thick, look) => { part(look, foot, way, 0, long, thick); part(gold, foot, way, long * .34, long * .62, thick * 1.05); part(clay, foot, way, long * .97, long * 1.012, thick * .84); };
      part(thread(), P(0, .079, 0), down, 0, .15, .0022); let y = .066; for (let i = 0; i < 8; i++, y -= .0165) for (const k of [0, 1, 2]) { const a = i * 1.05 + k * 2.0944; cracker(P(0, y, 0), P(Math.cos(a), -.95, Math.sin(a)).normalize(), .043, .0074, red[(i + k) % 2]); }
      fuse(P(0, .078, 0), 1);
    }
    for (const [look, list] of heaps) { const all = new THREE.BufferGeometry(); for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) all.setAttribute(name, new THREE.Float32BufferAttribute(list.flatMap(p => [...p.attributes[name].array]), size)); const m = new THREE.Mesh(all, look); m.castShadow = true; g.add(m); }
    g._blended = true; g.rotation.set(-.22, 0, -.12); ready(); return end(-.108, -.215, .095);
  }
  let warm = false;
  function ready() { if (warm) return; warm = true; PVP_SPARKS.ready(); for (const glow of [true, false]) add('glint', { at: P(0, -90, 0), size: .001, life: .001, glow }); const g = new THREE.Group(); for (const m of [tubes(), cords(), scraps()]) { const twin = new THREE.InstancedMesh(m.geometry, m.material, 1); if (m.instanceColor) twin.setColorAt(0, C.set(0xffffff)); g.add(twin); } renderer.compile(g, camera, scene); }
  eachFrame('crackers', tick, 'specks');
  return { toss, theirs, held, show, bang: looks, ready, tick, clear, start, live, get paper() { return bits.filter(b => b && b.k > 0).length; }, get moving() { return moving.size; } };
})();
