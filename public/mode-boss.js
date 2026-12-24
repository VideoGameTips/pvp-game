// ═════════════════════════════════════════════════════════════════════
// 🤖 BOSS FIGHT: THE WARDEN. One against one: you, and a giant stationary robot that is every weapon at once. It cannot move, so the fight is
// about where YOU stand: a minigun arm (a long stream you can strafe), a missile pod (arcing salvos that land where you were), a mortar (red
// circles on the floor, then shells) and a chest laser (a line, then a sweep). Three phases by its health: the first is the minigun and the
// missiles, the second adds the mortar and the laser, the third does it all with hardly a pause. Each phase change refills your ammo and gives
// back some health. It is simulated on this machine like every bot, and it is a bot to the server (a flag keeps it from being one-shot).
// ═════════════════════════════════════════════════════════════════════
const BOSS = { pos: [0, 0], player: [0, 52] };     // the arena's middle, and where you start (the far side of the ring)
// The level you picked: its share of the boss's health, and of what its hits take from you. (Hard is as each boss was made.)
const BOSS_LEVELS = { easy: [.45, .5], medium: [.65, .75], hard: [1, 1], expert: [1.1, 1], nightmare: [1.25, 1] };
const bossLevel = (D = match?.boss?.def) => D?.levels?.[selectedDifficulty] || BOSS_LEVELS[selectedDifficulty] || BOSS_LEVELS.hard;
// ── what each boss is: its body, its size, its attacks by phase, and how it moves ─────────────────────────────────────────────────
const BOSS_DEFS = {};
function bossDef() { return BOSS_DEFS[(match && match.cfg && match.cfg.bossId) || 'warden']; }
function buildWarden() {
  const g = new THREE.Group();
  const steel = new THREE.MeshPhongMaterial({ color: 0x3d4450, shininess: 60, specular: 0x8a94a4 });
  const dark  = new THREE.MeshPhongMaterial({ color: 0x1c2027, shininess: 40, specular: 0x505866 });
  const orange = new THREE.MeshPhongMaterial({ color: 0xff8a1a, shininess: 80, specular: 0xffd090 });
  const redGlow = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const box = (w, h, d, x, y, z, m, par) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); (par || g).add(o); return o; };
  const cyl = (r0, r1, h, x, y, z, m, par, rx = 0, rz = 0, seg = 14) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); (par || g).add(o); return o; };
  cyl(1.2, 1.3, 0.14, 0, 0.07, 0, dark);                                                           // the pedestal it is bolted to
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.05, 6, 32), orange); ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; g.add(ring);
  for (const sx of [-1, 1]) { box(0.62, 0.22, 0.72, sx * 0.55, 0.25, 0, steel); box(0.66, 0.08, 0.76, sx * 0.55, 0.37, 0, orange); }   // stubby legs, with guards
  box(1.55, 0.22, 1.05, 0, 0.44, 0, dark);                                                          // pelvis
  const T = new THREE.Group(); T.position.y = 0.52; g.add(T);                                       // the torso: the part that turns (its middle is at 1.0, where the hit sphere is)
  box(1.5, 1.05, 1.0, 0, 0.5, 0, steel, T);
  box(1.2, 0.7, 0.06, 0, 0.5, 0.52, dark, T);
  for (let i = 0; i < 4; i++) box(0.9, 0.05, 0.04, 0, 0.25 + i * 0.14, 0.56, orange, T);          // chest vents
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), redGlow); lens.position.set(0, 0.62, 0.58); T.add(lens);   // the laser
  const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 24), dark); lensRing.position.set(0, 0.62, 0.55); T.add(lensRing);
  box(0.58, 0.42, 0.5, 0, 1.15, 0.04, dark, T);                                                     // the head (its middle at 1.67)
  const eye = box(0.5, 0.1, 0.05, 0, 1.18, 0.3, redGlow, T);
  cyl(0.02, 0.02, 0.5, 0.2, 1.5, 0, steel, T); cyl(0.02, 0.02, 0.35, -0.2, 1.45, 0, steel, T);       // antennae
  for (const sx of [-1, 1]) { const sh = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), orange); sh.position.set(sx * 0.98, 0.88, 0); T.add(sh); }
  // left arm: the minigun
  box(0.32, 0.6, 0.32, -1.0, 0.45, 0.05, steel, T);
  const MG = new THREE.Group(); MG.position.set(-1.05, 0.2, 0.45); T.add(MG);
  cyl(0.17, 0.17, 0.55, 0, 0, 0, dark, MG, Math.PI / 2);
  const barrels = new THREE.Group(); barrels.position.z = 0.5; MG.add(barrels);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; cyl(0.035, 0.035, 1.0, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0.1, steel, barrels, Math.PI / 2, 0, 8); }
  const mgMuzzle = new THREE.Object3D(); mgMuzzle.position.set(0, 0, 1.15); MG.add(mgMuzzle);
  // right arm: the missile pod
  box(0.32, 0.6, 0.32, 1.0, 0.45, 0.05, steel, T);
  const POD = new THREE.Group(); POD.position.set(1.08, 0.25, 0.5); T.add(POD);
  box(0.62, 0.58, 0.9, 0, 0, 0, orange, POD);
  const podMuzzles = [];
  for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 0.18, y = (i < 3 ? 0.14 : -0.14); cyl(0.085, 0.085, 0.2, x, y, 0.46, dark, POD, Math.PI / 2, 0, 10); const m = new THREE.Object3D(); m.position.set(x, y, 0.58); POD.add(m); podMuzzles.push(m); }
  // on the shoulder: the mortar, tilted up and back
  cyl(0.15, 0.17, 0.85, 0.55, 1.2, -0.3, dark, T, -0.5, 0);
  const mortarMuzzle = new THREE.Object3D(); mortarMuzzle.position.set(0.55, 1.6, -0.45); T.add(mortarMuzzle);
  g.userData = { torso: T, lens, eye, barrels, mgMuzzle, podMuzzles, mortarMuzzle, redGlow };
  return g;
}

function buildCore() {
  // 🔷 THE CORE: a caged star. A white-hot heart inside a lattice shell, three gimbal rings turning round it, four pylons in orbit, on a round plinth.
  const g = new THREE.Group();
  const dark = new THREE.MeshPhongMaterial({ color: 0x1c2027, shininess: 50, specular: 0x505866 });
  const add = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.22, 24), dark); plinth.position.y = 0.11; g.add(plinth);
  const mid = new THREE.Group(); mid.position.y = 1.05; g.add(mid);
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 16), add(0xb77aff, 0.95)); mid.add(heart);
  const hot = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), add(0xffffff, 0.95)); mid.add(hot);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 14), add(0x7a3aff, 0.2)); mid.add(halo);
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.86, 1), new THREE.MeshBasicMaterial({ color: 0x9ad8ff, wireframe: true, transparent: true, opacity: 0.7 })); mid.add(shell);
  const rings = [];
  for (const [r, rx, rz] of [[1.15, 0, 0], [1.35, 1.0, 0.4], [1.55, -0.7, 1.1]]) { const holder = new THREE.Group(); holder.rotation.set(rx, 0, rz); mid.add(holder); const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 8, 48), dark); holder.add(ring); const bead = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), add(0x4ad8ff, 1)); bead.position.x = r; holder.add(bead); rings.push(holder); }
  const pylons = new THREE.Group(); mid.add(pylons);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2, py = new THREE.Group(); py.position.set(Math.cos(a) * 1.75, 0, Math.sin(a) * 1.75); const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.2), dark); py.add(b); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), add(0xff4ad8, 1)); tip.position.y = 0.42; py.add(tip); pylons.add(py); }
  const muzzle = new THREE.Object3D(); mid.add(muzzle);
  g.userData = { mid, heart, hot, halo, shell, rings, pylons, muzzle, color: heart.material };
  return g;
}
function buildHydra() {
  // 🐍 THE HYDRA: a squat armoured body with three heads on curving necks. The left head spits acid, the middle one breathes ice, the right one calls lightning.
  const g = new THREE.Group();
  const hide = new THREE.MeshPhongMaterial({ color: 0x2f4a36, shininess: 40, specular: 0x6a8a70 });
  const belly = new THREE.MeshPhongMaterial({ color: 0x6a7a4a, shininess: 20 });
  const bone = new THREE.MeshPhongMaterial({ color: 0xe8e0c8, shininess: 60 });
  const glow = c => new THREE.MeshBasicMaterial({ color: c });
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), hide); body.scale.set(1.5, 0.75, 1.25); body.position.y = 0.62; g.add(body);
  const under = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), belly); under.scale.set(1.2, 0.5, 1.05); under.position.set(0, 0.42, 0.18); g.add(under);
  for (let i = 0; i < 7; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 6), bone); sp.position.set((i - 3) * 0.32, 1.28 - Math.abs(i - 3) * 0.06, -0.3); g.add(sp); }   // spines
  const heads = [];
  for (const [x, y, z, col, kind] of [[-0.85, 1.5, 0.35, 0x66ff44, 'acid'], [0, 1.72, 0.5, 0x66ddff, 'ice'], [0.85, 1.5, 0.35, 0xffee44, 'bolt']]) {
    const H = new THREE.Group(); H.position.set(x, y, z); g.add(H);
    const neckSteps = 5;                                                                                    // the neck: spheres from the body up to the head
    for (let k = 0; k < neckSteps; k++) { const t = k / neckSteps, n = new THREE.Mesh(new THREE.SphereGeometry(0.22 - 0.02 * k, 10, 8), hide); n.position.set(-x * (1 - t) * 0.0 + x * -0.0, -(1 - t) * 0.75, -(1 - t) * 0.3); H.add(n); }
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.3, 0.6), hide); skull.position.set(0, 0.06, 0.2); H.add(skull);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.5), belly); jaw.position.set(0, -0.12, 0.24); H.add(jaw);
    for (const sx of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), glow(col)); eye.position.set(sx * 0.15, 0.13, 0.35); H.add(eye); const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 6), bone); horn.position.set(sx * 0.18, 0.28, 0.0); horn.rotation.x = -0.4; H.add(horn); }
    const mouth = new THREE.Object3D(); mouth.position.set(0, -0.02, 0.55); H.add(mouth);
    heads.push({ group: H, mouth, kind, color: col, baseY: y });
  }
  g.userData = { heads };
  return g;
}

function bossBarUi() {
  const B = match && match.boss; if (!B) return;
  if (B.bot.dead) bossBar(); else bossBar(`${B.def.name} · PHASE ${B.phase}/3${B.shield ? ' · DEFLECTING' : ''}`, B.bot.hp, B.bot.maxHp);
}
MODE_RULES.boss = {
  enter() { camera.position.set(BOSS.player[0], 1.65, BOSS.player[1]); faceToward(BOSS.pos[0], BOSS.pos[1]); },      // the far end, facing it
  botBack: () => false,
  back: () => ({ text: 'The boss still stands' }),
  start: () => startBossFight(),
  blocks: (id, at, weaponId, opts) => id === match.boss?.bot.id && bossOnHit(at, weaponId, opts),
  kill: (id, killer) => onBossKill(killer, id),
  tick(dt) { if (match.roundActive) updateBoss(dt); },
  clean: () => bossCleanup(),
  bar: () => null,                                                             // (its own long bar says it all: bossBarUi)
  endless: true,                                                               // a fight about where you stand, not about the last magazine
  softer: () => bossLevel()[1],
  score: () => match.boss ? `${match.boss.def.name}: ${bossLeft(match.boss)}% left  ·  Phase ${match.boss.phase}/3` : '',
};
const bossLeft = B => Math.max(0, Math.ceil(B.bot.hp / B.bot.maxHp * 100));
function startBossFight() {
  const D = bossDef(), [x, z] = BOSS.pos;
  if (mapHere('boss_arena')) BOSS_HALL.paint(D.color);                                                    // (the hall's lamps, its light band and its banners)
  const bot = newBot({ id: `boss_${D.id}_${Date.now()}`, name: D.name, team: 'enemy', x, z, hp: Math.round(D.hp * bossLevel(D)[0] / 50) * 50, state: 'boss', boss: true, floor: 0, floorY: 0 });
  const mesh = remoteMeshes[bot.id];
  mesh.rotation.y = 0;                                                         // (a bot's body faces -z at 0; the robot is built facing +z, and turns its own torso)
  mesh.traverse(o => { if (o !== mesh) o.visible = false; });                    // the human body it was made with: gone
  const robot = D.build(); mesh.add(robot);
  mesh.scale.setScalar(D.scale); mesh._bodyScale = D.scale; mesh._hitMul = D.hitMul;   // (the hit spheres follow the scale, as the juggernaut's do, and a little more: it is wide)
  match.boss = { def: D, bot, robot, mesh, phase: 1, atk: null, nextAt: Date.now() + 3500, nextShield: Date.now() + 8000, shield: false, shieldUntil: 0, rate: 1, lastReflect: 0, proj: [], marks: [], waves: [], pools: [], beam: null, yaw: 0, spin: 0, t: 0, started: Date.now(), done: false };
  showAnnouncement(D.name, D.intro, D.color, 3200);
  bossBarUi();
}
// Everything it has in the air and on the floor.
function bossPutAway(B) {
  B.def.cleanup?.(B);
  const beam = B.beam;
  for (const o of [...B.proj, ...B.marks, ...B.waves, ...B.pools, ...(beam ? [beam] : [])]) scene.remove(o.mesh);
  for (const m of beam ? [beam.core, ...(beam.extra || [])] : []) if (m) scene.remove(m);
  for (const list of [B.proj, B.marks, B.waves, B.pools]) list.length = 0;
  B.beam = null;
}
function bossCleanup() {
  const B = match && match.boss; if (!B) return;
  bossPutAway(B);
  bossBar();
  dropBot(B.bot);
  match.boss = null;
}
const _bossBulletGeo = new THREE.SphereGeometry(0.13, 8, 6), _bossBulletMat = new THREE.MeshBasicMaterial({ color: 0xffb23a });
function _bossSegHitsWall(a, b) {
  const d = b.clone().sub(a), len = d.length(); if (len < 1e-4) return false;
  const ray = new THREE.Ray(a, d.multiplyScalar(1 / len)), hit = new THREE.Vector3();
  for (const box of wallsAlong(a.x, a.z, b.x, b.z)) if (ray.intersectBox(box, hit) && hit.distanceTo(a) <= len) return true;
  return false;
}
function _bossBoom(pos, radius, dmg, weapon) {
  spawnExplosion(pos, null, BOSS_SHOVE);
  const c = camera.position, d = Math.hypot(c.x - pos.x, c.z - pos.z, (c.y - 0.8) - pos.y);
  if (d < radius && !isDead) applyBotDamageToPlayer(weapon, match.boss.bot.id, Math.round(dmg * (1 - 0.6 * d / radius)));
}
// A shot: kind 'bullet' | 'missile' | 'acid' (lands as a pool of acid). opts: g, life, color, size, weapon (the damage table key), chill.
function bossShoot(kind, origin, vel, opts = {}) {
  const B = match.boss, col = opts.color != null ? opts.color : 0xffb23a;
  let mesh;
  if (kind === 'missile') { mesh = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 8), new THREE.MeshBasicMaterial({ color: 0xffd8a0 })); b.rotation.x = Math.PI / 2; mesh.add(b);
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 8), new THREE.MeshBasicMaterial({ color: 0xff5a1a })); f.rotation.x = -Math.PI / 2; f.position.z = -0.7; mesh.add(f); }
  else if (opts.size || opts.color != null) { mesh = new THREE.Mesh(new THREE.SphereGeometry(opts.size || 0.13, 10, 8), new THREE.MeshBasicMaterial({ color: col })); }
  else mesh = new THREE.Mesh(_bossBulletGeo, _bossBulletMat);
  mesh.position.copy(origin); scene.add(mesh);
  B.proj.push({ kind, mesh, pos: origin.clone(), vel: vel.clone(), g: opts.g || 0, life: opts.life || 4, weapon: opts.weapon || 'boss_minigun', chill: !!opts.chill, hr: opts.hr || 0.55 });
}
function _bossAcidPool(B, x, z) {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(3.2, 28), new THREE.MeshBasicMaterial({ color: 0x66ff33, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, 0.08, z); scene.add(mesh);
  B.pools.push({ mesh, x, z, r: 3.2, t: 0, life: 5, tick: 0 });
}
function _bossUpdateProj(B, dt) {
  const c = camera.position;
  for (let i = B.proj.length - 1; i >= 0; i--) {
    const q = B.proj[i]; q.life -= dt;
    const prev = q.pos.clone(); q.vel.y -= q.g * dt; q.pos.addScaledVector(q.vel, dt); q.mesh.position.copy(q.pos);
    if (q.kind === 'missile') q.mesh.lookAt(q.pos.clone().add(q.vel));
    let dead = q.life <= 0, boom = false;
    if (!dead && (q.pos.y <= 0.15 || _bossSegHitsWall(prev, q.pos))) { dead = true; boom = true; }
    let hitMe = false;
    if (!dead && !isDead) {
      const dx = c.x - q.pos.x, dz = c.z - q.pos.z, dy = (c.y - 0.7) - q.pos.y, near = Math.hypot(dx, dz);
      if (q.kind === 'missile') { if (Math.hypot(dx, dy, dz) < 1.6) { dead = true; boom = true; } }
      else if (near < q.hr && dy > -1.0 && dy < 1.1) { dead = true; hitMe = true; }
    }
    if (dead) {
      if (q.kind === 'missile') { if (boom) _bossBoom(q.pos, 4.6, 55, 'boss_missile'); }
      else if (q.kind === 'acid') { if (boom) _bossAcidPool(B, q.pos.x, q.pos.z); }
      else if (hitMe && !isDead) { applyBotDamageToPlayer(q.weapon, B.bot.id); if (q.chill) chillPlayer(1400); }
      scene.remove(q.mesh); B.proj.splice(i, 1);
    }
  }
  for (let i = B.pools.length - 1; i >= 0; i--) {                                                // acid on the floor: it eats whoever stands in it
    const w = B.pools[i]; w.t += dt; w.tick += dt; w.mesh.material.opacity = 0.45 * Math.min(1, (w.life - w.t) / 1.2 + 0.05);
    if (w.tick >= 0.3 && !isDead && Math.hypot(c.x - w.x, c.z - w.z) < w.r && c.y < 2.3) { w.tick = 0; applyBotDamageToPlayer('boss_acid', B.bot.id); }
    if (w.t >= w.life) { scene.remove(w.mesh); B.pools.splice(i, 1); }
  }
  for (let i = B.waves.length - 1; i >= 0; i--) {                                                // a ring along the floor: jump it
    const w = B.waves[i]; w.r += w.speed * dt; w.mesh.scale.setScalar(w.r); w.mesh.material.opacity = Math.max(0, 0.9 - w.r / 90);
    if (!w.hit && !isDead && c.y < 2.15 && Math.abs(Math.hypot(c.x - BOSS.pos[0], c.z - BOSS.pos[1]) - w.r) < 1.5) { w.hit = true; applyBotDamageToPlayer('boss_shock', B.bot.id); flashScreen('rgba(180,120,255,0.35)', 260); }
    if (w.r > 70) { scene.remove(w.mesh); B.waves.splice(i, 1); }
  }
}
// ── the attacks: each is { name, tick(dt) -> true when finished } ──────────────────────────────────────────────────────────────────
function _bossWorld(obj) { const v = new THREE.Vector3(); obj.getWorldPosition(v); return v; }
function bossAtkMinigun(B) {
  const U = B.robot.userData, dur = 2.2 + 0.4 * B.phase; let t = 0, next = 0.7;
  return { name: 'minigun', tick(dt) {
    t += dt; B.spin = Math.min(1, t / 0.7);
    while (t >= next && t < dur) {
      next += 0.075;
      const o = _bossWorld(U.mgMuzzle), target = camera.position.clone(); target.y -= 0.4;
      const dir = target.sub(o).normalize(); dir.x += (Math.random() - 0.5) * 0.07; dir.y += (Math.random() - 0.5) * 0.05; dir.z += (Math.random() - 0.5) * 0.07; dir.normalize();
      bossShoot('bullet', o, dir.multiplyScalar(78), { life: 2.6 });
    }
    if (Math.floor(t * 13) !== Math.floor((t - dt) * 13) && t > 0.7 && t < dur) { try { playWeaponSound('minigun', { remote: true, position: _bossWorld(U.mgMuzzle), volume: 0.8, minGap: 30 }); } catch (e) {} }
    if (t >= dur) { B.spin = 0; return true; }
    return false;
  } };
}
function bossAtkMissiles(B) {
  const U = B.robot.userData, n = B.phase === 3 ? 8 : 6; let t = 0, fired = 0;
  return { name: 'missiles', tick(dt) {
    t += dt;
    while (fired < n && t >= 0.5 + fired * 0.22) {
      const o = _bossWorld(U.podMuzzles[fired % 6]), T = 1.55, g = 16;
      const tg = camera.position.clone(); tg.x += (Math.random() - 0.5) * 7; tg.z += (Math.random() - 0.5) * 7; tg.y = 0.3;
      const v = new THREE.Vector3((tg.x - o.x) / T, (tg.y - o.y + 0.5 * g * T * T) / T, (tg.z - o.z) / T);
      bossShoot('missile', o, v, { g, life: 4, weapon: 'boss_missile' });
      try { playSoundEvent('air_burst', { position: o, remote: true, volume: 0.8, minGap: 60 }); } catch (e) {}
      fired++;
    }
    return fired >= n && t > 0.5 + n * 0.22 + 1.9;
  } };
}
// Marks on the floor: circles that fill, then something lands. o: { n, color, radius, fuse, spread, dmg, weapon, bolt }
function bossAtkMarks(B, o) {
  let t = 0, made = 0;
  return { name: o.name, tick(dt) {
    t += dt;
    while (made < o.n && t >= 0.3 + made * o.gap) {
      const a = Math.random() * Math.PI * 2, r = made === 0 ? 0 : 3 + Math.random() * o.spread;
      const x = camera.position.x + Math.cos(a) * r, z = camera.position.z + Math.sin(a) * r;
      const mesh = new THREE.Group();
      const ring = new THREE.Mesh(new THREE.RingGeometry(o.radius - 0.5, o.radius + 0.1, 40), new THREE.MeshBasicMaterial({ color: o.color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; mesh.add(ring);
      const fill = new THREE.Mesh(new THREE.CircleGeometry(o.radius - 0.5, 40), new THREE.MeshBasicMaterial({ color: o.color, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })); fill.rotation.x = -Math.PI / 2; fill.scale.setScalar(0.05); mesh.add(fill);
      mesh.position.set(x, 0.12, z); scene.add(mesh);
      B.marks.push({ mesh, fill, x, z, t: 0, fuse: o.fuse, radius: o.radius, dmg: o.dmg, weapon: o.weapon, bolt: !!o.bolt });
      try { playSoundEvent('air_burst', { position: new THREE.Vector3(BOSS.pos[0], 6, BOSS.pos[1]), remote: true, volume: 0.9, minGap: 0 }); } catch (e) {}
      made++;
    }
    return made >= o.n && t > 0.3 + o.n * o.gap + o.fuse + 0.1;
  } };
}
function bossAtkMortar(B) { return bossAtkMarks(B, { name: 'mortar', n: B.phase === 3 ? 7 : 5, gap: 0.28, color: 0xff3a2a, radius: 3.8, fuse: 1.5, spread: 8, dmg: 70, weapon: 'boss_mortar' }); }
function bossAtkBolts(B) { return bossAtkMarks(B, { name: 'bolts', n: B.phase === 3 ? 9 : 6, gap: 0.22, color: 0xffee44, radius: 2.7, fuse: 0.9, spread: 9, dmg: 55, weapon: 'boss_mortar', bolt: true }); }
function bossAtkLaser(B) {
  const U = B.robot.userData, bot = B.bot, o0 = _bossWorld(U.lens);
  const dx = camera.position.x - bot.x, dz = camera.position.z - bot.z, R = Math.max(25, Math.min(100, Math.hypot(dx, dz)));
  const a0 = Math.atan2(dx, dz), side = Math.random() < 0.5 ? -1 : 1, span = 24 / R;               // a 24 m sweep, however far away you are
  let t = 0, tick = 0; const charge = B.phase === 3 ? 0.8 : 1.1, sweep = B.phase === 3 ? 1.9 : 2.4;
  const mk = (color, op, w) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w, 1, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(m); return m; };
  const beam = mk(0xff4a3a, 0.35, 0.12), core = mk(0xffffff, 0.9, 0.05); core.visible = false;
  B.beam = { mesh: beam, core };
  const aim = (ang) => { const gx = bot.x + Math.sin(ang) * R, gz = bot.z + Math.cos(ang) * R, a = new THREE.Vector3(gx, 0.4, gz), mid = a.clone().add(o0).multiplyScalar(0.5), len = o0.distanceTo(a);
    for (const m of [beam, core]) { m.position.copy(mid); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(o0).normalize()); } return a; };
  return { name: 'laser', tick(dt) {
    t += dt;
    if (t < charge) { aim(a0 - side * span / 2); beam.material.opacity = 0.18 + 0.3 * (t / charge); beam.scale.x = 0.4; }       // a thin line first: where it will start
    else {
      const k = Math.min(1, (t - charge) / sweep), ang = a0 + side * (-span / 2 + span * k), end = aim(ang);
      core.visible = true; beam.material.opacity = 0.55; beam.scale.x = 1; B.yaw = ang;
      tick += dt;
      if (tick >= 0.12 && !isDead) {
        tick = 0;
        const c = camera.position, ab = end.clone().sub(o0), ap = new THREE.Vector3(c.x, c.y - 0.7, c.z).sub(o0), tt = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq()));
        if (o0.clone().addScaledVector(ab, tt).distanceTo(new THREE.Vector3(c.x, c.y - 0.7, c.z)) < 1.3) applyBotDamageToPlayer('boss_laser', bot.id);
      }
      if (k >= 1) { scene.remove(beam); scene.remove(core); B.beam = null; return true; }
    }
    return false;
  } };
}
// ── THE CORE's attacks ──
function bossAtkRing(B) {                                                                                  // a ring of orbs with one gap, at chest height: step through the gap, or jump it
  let t = 0, fired = 0; const rings = B.phase === 3 ? 4 : 3;
  return { name: 'ring', tick(dt) {
    t += dt;
    while (fired < rings && t >= 0.6 + fired * 1.0) {
      const o = _bossWorld(B.robot.userData.muzzle), n = 34, gap = Math.random() * Math.PI * 2, y = camera.position.y - 0.7;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2 + fired * 0.07; let d = Math.abs(Math.atan2(Math.sin(a - gap), Math.cos(a - gap))); if (d < 0.22) continue;
        bossShoot('bullet', new THREE.Vector3(o.x, y, o.z), new THREE.Vector3(Math.sin(a) * 25, 0, Math.cos(a) * 25), { life: 4, color: 0xd88aff, size: 0.34, weapon: 'boss_orb', hr: 0.75 });
      }
      try { playSoundEvent('air_burst', { position: o, remote: true, volume: 0.9, minGap: 0 }); } catch (e) {}
      fired++;
    }
    return fired >= rings && t > 0.6 + rings + 2.2;
  } };
}
function bossAtkShock(B) {                                                                                  // expanding rings along the floor: jump each one
  let t = 0, fired = 0; const n = B.phase === 3 ? 4 : 3;
  return { name: 'shock', tick(dt) {
    t += dt;
    while (fired < n && t >= 0.7 + fired * 1.1) {
      const mesh = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.0, 72), new THREE.MeshBasicMaterial({ color: 0xcc88ff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
      mesh.rotation.x = -Math.PI / 2; mesh.position.set(BOSS.pos[0], 0.15, BOSS.pos[1]); mesh.scale.setScalar(4); scene.add(mesh);
      B.waves.push({ mesh, r: 4, speed: 21, hit: false });
      try { playSoundEvent('slam_boom', { position: new THREE.Vector3(BOSS.pos[0], 0, BOSS.pos[1]), remote: true, volume: 1.0, minGap: 0 }); } catch (e) {}
      fired++;
    }
    return fired >= n && t > 0.7 + n * 1.1 + 2.6;
  } };
}
function bossAtkSpokes(B) {                                                                                 // four beams along the floor, turning: step over them, or jump
  let t = 0, tick = 0; const charge = 1.1, dur = charge + (B.phase === 3 ? 4.2 : 3.6), spd = (B.phase === 3 ? 0.95 : 0.75) * (Math.random() < 0.5 ? -1 : 1), a0 = Math.random() * 6.28;
  const beams = [];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 62), new THREE.MeshBasicMaterial({ color: 0xff44ff, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.y = 0.9; scene.add(m); beams.push(m); }
  B.beam = { mesh: beams[0], extra: beams.slice(1) };
  return { name: 'spokes', tick(dt) {
    t += dt; const live = t >= charge, ang = a0 + (live ? (t - charge) * spd : 0);
    beams.forEach((m, i) => { const a = ang + i * Math.PI / 2; m.position.set(BOSS.pos[0] + Math.sin(a) * 31, 0.9, BOSS.pos[1] + Math.cos(a) * 31); m.rotation.y = a; m.material.opacity = live ? 0.75 : 0.15 + 0.3 * (t / charge); m.scale.x = live ? 1 : 0.3; });
    tick += dt;
    if (live && tick >= 0.12 && !isDead && camera.position.y < 2.3) {
      tick = 0;
      const dx = camera.position.x - BOSS.pos[0], dz = camera.position.z - BOSS.pos[1];
      for (let i = 0; i < 4; i++) { const a = ang + i * Math.PI / 2, ux = Math.sin(a), uz = Math.cos(a), along = dx * ux + dz * uz, perp = Math.abs(dx * uz - dz * ux); if (along > 3 && along < 62 && perp < 1.3) { applyBotDamageToPlayer('boss_laser', B.bot.id); break; } }
    }
    if (t >= dur) { for (const m of beams) scene.remove(m); B.beam = null; return true; }
    return false;
  } };
}
// ── THE HYDRA's attacks ──
function bossHeadOf(B, kind) { return B.robot.userData.heads.find(h => h.kind === kind); }
function bossAtkAcid(B) {
  const H = bossHeadOf(B, 'acid'); let t = 0, fired = 0; const n = B.phase === 3 ? 6 : 4;
  return { name: 'acid', tick(dt) {
    t += dt; H.open = Math.min(1, t * 3);
    while (fired < n && t >= 0.5 + fired * 0.35) {
      const o = _bossWorld(H.mouth), T = 1.7, g = 16, tg = camera.position.clone(); tg.x += (Math.random() - 0.5) * 6; tg.z += (Math.random() - 0.5) * 6; tg.y = 0.3;
      bossShoot('acid', o, new THREE.Vector3((tg.x - o.x) / T, (tg.y - o.y + 0.5 * g * T * T) / T, (tg.z - o.z) / T), { g, life: 4, color: 0x66ff33, size: 0.4 });
      fired++;
    }
    if (t > 0.5 + n * 0.35 + 1.6) { H.open = 0; return true; }
    return false;
  } };
}
function bossAtkIce(B) {
  const H = bossHeadOf(B, 'ice'); let t = 0, fired = 0; const volleys = B.phase === 3 ? 4 : 3;
  return { name: 'ice', tick(dt) {
    t += dt; H.open = 1;
    while (fired < volleys && t >= 0.7 + fired * 0.7) {
      const o = _bossWorld(H.mouth), aim = camera.position.clone(); aim.y -= 0.4; const base = aim.sub(o).normalize();
      for (let k = -3; k <= 3; k++) { const d = base.clone(); const yaw = k * 0.075, cs = Math.cos(yaw), sn = Math.sin(yaw); const x = d.x * cs - d.z * sn, z = d.x * sn + d.z * cs; d.x = x; d.z = z; bossShoot('bullet', o, d.multiplyScalar(58), { life: 2.4, color: 0x9ae8ff, size: 0.2, weapon: 'boss_minigun', chill: true }); }
      try { playSoundEvent('air_burst', { position: o, remote: true, volume: 0.8, minGap: 0 }); } catch (e) {}
      fired++;
    }
    if (t > 0.7 + volleys * 0.7 + 1.5) { H.open = 0; return true; }
    return false;
  } };
}
// ── the extra weapons: an uzi (short, fast bursts that lead you) and a railgun (a line, a held breath, then one hit) ──────────────────
function bossAtkSpray(B, muzzleOf, color) {
  let t = 0, fired = 0, burst = 0; const bursts = B.phase === 3 ? 4 : 3, per = 9, gap = 0.06, pause = 0.55;
  return { name: 'spray', tick(dt) {
    t += dt;
    while (burst < bursts && t >= 0.4 + burst * (per * gap + pause) + fired * gap) {
      const o = muzzleOf(B), lead = camera.position.clone().addScaledVector(B.pv || new THREE.Vector3(), 0.25); lead.y -= 0.4;      // aimed a little ahead of where you are going
      const dir = lead.sub(o).normalize(); dir.x += (Math.random() - 0.5) * 0.1; dir.y += (Math.random() - 0.5) * 0.06; dir.z += (Math.random() - 0.5) * 0.1; dir.normalize();
      bossShoot('bullet', o, dir.multiplyScalar(95), { life: 2.2, color, size: 0.17, weapon: 'boss_uzi' });
      if (fired % 3 === 0) { try { playWeaponSound('mp40', { remote: true, position: o, volume: 0.7, minGap: 40 }); } catch (e) {} }
      if (++fired >= per) { fired = 0; burst++; }
    }
    return burst >= bursts && t > 0.4 + bursts * (per * gap + pause) + 0.8;
  } };
}
function bossAtkRail(B, originOf, color) {
  const o0 = originOf(B); let t = 0, fired = false, lock = null; const charge = B.phase === 3 ? 1.0 : 1.3;
  const mk = (c, op, w) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w, 1, 8), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(m); return m; };
  const tele = mk(color, 0.3, 0.07); B.beam = { mesh: tele, track: true };
  const line = (a, b, m) => { const d = b.clone().sub(a), len = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  return { name: 'rail', tick(dt) {
    t += dt;
    const me = new THREE.Vector3(camera.position.x, camera.position.y - 0.6, camera.position.z);
    if (t < charge) {
      if (t < charge - 0.35) lock = me.clone();                                                            // it tracks you, then holds the last place it saw you
      const end = lock.clone().sub(o0).normalize().multiplyScalar(130).add(o0);
      line(o0, end, tele); tele.material.opacity = 0.15 + 0.5 * (t / charge);
    } else if (!fired) {
      fired = true;
      const dir = lock.clone().sub(o0).normalize(), end = o0.clone().addScaledVector(dir, 130);
      const bolt = mk(0xffffff, 0.95, 0.22), glow = mk(color, 0.6, 0.6); line(o0, end, bolt); line(o0, end, glow);
      setTimeout(() => { scene.remove(bolt); scene.remove(glow); }, 200);
      const ab = end.clone().sub(o0), ap = me.clone().sub(o0), tt = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq()));
      const near = o0.clone().addScaledVector(ab, tt);
      if (!isDead && near.distanceTo(me) < 1.1 && !_bossSegHitsWall(o0.clone().add(me.clone().sub(o0).setLength(7)), me)) { applyBotDamageToPlayer('boss_rail', B.bot.id); flashScreen('rgba(255,255,255,0.4)', 220); }
      try { playSoundEvent('explosion', { position: o0, remote: true, volume: 1.0, minGap: 0 }); } catch (e) {}
      scene.remove(tele); B.beam = null;
    }
    return fired && t > charge + 0.5;
  } };
}
BOSS_DEFS.warden = { id: 'warden', name: 'THE WARDEN', icon: '🤖', color: '#ff6a2a', hp: 6000, scale: 4.5, hitMul: 1.85, build: () => buildWarden(), win: 'THE WARDEN HAS FALLEN',
  intro: 'A giant robot, and every weapon it owns · 3 phases',
  phaseText: { 2: 'The Warden opens the mortar and the laser', 3: 'The Warden is enraged' },
  pools: { 1: [['minigun', 3], ['missiles', 2], ['spray', 2]], 2: [['minigun', 2], ['missiles', 2], ['spray', 2], ['mortar', 2], ['laser', 1.5], ['rail', 1.5]], 3: [['minigun', 2], ['missiles', 2], ['spray', 2], ['mortar', 2], ['laser', 2], ['rail', 2]] },
  attacks: { minigun: bossAtkMinigun, missiles: bossAtkMissiles, mortar: bossAtkMortar, laser: bossAtkLaser,
    spray: B => bossAtkSpray(B, b => _bossWorld(b.robot.userData.podMuzzles[Math.floor(Math.random() * 6)]), 0xffc24a),          // the uzi, out of the missile pod's tubes
    rail: B => bossAtkRail(B, b => _bossWorld(b.robot.userData.lens), 0xff5a3a) },                                                      // the railgun, out of the chest lens
  onPhase(B, ph) { B.robot.userData.redGlow.color.setHex(ph === 2 ? 0xffa21a : 0xff00aa); },
  anim(B, dt, now) {
    const U = B.robot.userData, bot = B.bot;
    U.barrels.rotation.z += dt * 30 * B.spin; U.lens.scale.setScalar(1 + 0.15 * Math.sin(now / 120));
    if (!B.beam || B.beam.track) { const want = Math.atan2(camera.position.x - bot.x, camera.position.z - bot.z); let d = want - B.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); B.yaw += d * Math.min(1, dt * (B.phase === 3 ? 3.2 : 2)); }
    U.torso.rotation.y = B.yaw;
  } };
BOSS_DEFS.core = { id: 'core', name: 'THE CORE', icon: '🔷', color: '#b77aff', hp: 5000, scale: 4, hitMul: 1.45, build: () => buildCore(), win: 'THE CORE HAS GONE DARK',
  intro: 'A caged star · rings to jump, gaps to find, beams to step over',
  phaseText: { 2: 'The Core spins up its beams', 3: 'The Core goes critical' },
  pools: { 1: [['ring', 3], ['shock', 2], ['spray', 2]], 2: [['ring', 2], ['shock', 2], ['spray', 2], ['spokes', 2], ['mortar', 1.5], ['rail', 1.5]], 3: [['ring', 2], ['shock', 2], ['spray', 2], ['spokes', 2], ['mortar', 2], ['rail', 2]] },
  attacks: { ring: bossAtkRing, shock: bossAtkShock, spokes: bossAtkSpokes, mortar: bossAtkMortar,
    spray: B => bossAtkSpray(B, b => _bossWorld(b.robot.userData.muzzle), 0xff7ae8),                                                    // an uzi of violet bolts out of the heart
    rail: B => bossAtkRail(B, b => _bossWorld(b.robot.userData.muzzle), 0xb77aff) },
  onPhase(B, ph) { B.robot.userData.color.color.setHex(ph === 2 ? 0xff7ac8 : 0xff4a4a); },
  anim(B, dt, now) {
    const U = B.robot.userData, k = B.phase;
    U.rings.forEach((r, i) => { r.rotation.y += dt * (0.8 + i * 0.5) * (1 + 0.4 * k); r.rotation.z += dt * 0.3 * (i + 1); });
    U.pylons.rotation.y += dt * (0.5 + 0.3 * k); U.shell.rotation.y -= dt * 0.4; U.shell.rotation.x += dt * 0.2;
    const pulse = 1 + 0.08 * Math.sin(now / (200 - 40 * k)); U.heart.scale.setScalar(pulse); U.halo.scale.setScalar(1 + 0.1 * Math.sin(now / 300));
  } };
BOSS_DEFS.hydra = { id: 'hydra', name: 'THE HYDRA', icon: '🐍', color: '#66ff66', hp: 5500, scale: 4.5, hitMul: 1.7, build: () => buildHydra(), win: 'THE HYDRA IS SLAIN',
  intro: 'Three heads: acid, ice and lightning',
  phaseText: { 2: 'The Hydra rears up: lightning joins the fight', 3: 'All three heads strike at once' },
  pools: { 1: [['acid', 3], ['ice', 2], ['spray', 2]], 2: [['acid', 2], ['ice', 2], ['spray', 2], ['bolts', 2.5]], 3: [['acid', 2], ['ice', 2], ['spray', 2.5], ['bolts', 2.5]] },
  attacks: { acid: bossAtkAcid, ice: bossAtkIce, bolts: bossAtkBolts,
    spray: B => bossAtkSpray(B, b => _bossWorld(bossHeadOf(b, 'bolt').mouth), 0xfff04a) },                                               // an uzi of sparks out of the lightning head
  onPhase() {},
  anim(B, dt, now) {
    const U = B.robot.userData;
    for (const H of U.heads) {                                                                              // each head turns to look at you, and breathes
      const g = H.group, w = _bossWorld(g), want = Math.atan2(camera.position.x - w.x, camera.position.z - w.z);
      let d = want - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * Math.min(1, dt * 4);
      g.position.y = H.baseY + 0.05 * Math.sin(now / 400 + H.baseY * 7) + (H.open || 0) * 0.08;
    }
  } };
// 🛡️ DEFLECT (the katana's idea): now and then the boss throws up a shield. While it is up shots bounce off (and some are sent back at you) and
// almost no damage lands: the server cuts it to 5%. It comes rarely in the second phase and often, and for long, in the third.
const BOSS_SHIELD = { 1: { gap: [9000, 12000], ms: 2200 }, 2: { gap: [15000, 19000], ms: 1500 }, 3: { gap: [4500, 6500], ms: 3200 } };
function bossShieldOn(B, now) {
  const S = BOSS_SHIELD[B.phase] || BOSS_SHIELD[3];
  const ms = B.def.shieldMs || S.ms;
  B.shield = true; B.shieldUntil = now + ms;
  // Reactive katana hits are rejected before emitHit sends damage. Do not
  // also suppress explosions/burn damage with the old all-purpose shield.
  if (!B.def.reactiveShield) try { socket.emit('bossShield', { id: B.bot.id, ms: ms + 150 }); } catch (e) {}
  if (!B.def.reactiveShield && !B.shieldMesh) {
    B.shieldMesh = new THREE.Mesh(new THREE.SphereGeometry(2.0, 24, 18), new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
    B.shieldMesh.position.y = 1.0; B.mesh.add(B.shieldMesh);
  }
  if (B.shieldMesh) B.shieldMesh.visible = true;
  showAnnouncement('DEFLECT', 'Shots bounce back: wait it out', '#9ad8ff', 1100);
  try { playSoundEvent('katana_deflect', { volume: 1.0, minGap: 0 }); } catch (e) {}
}
function bossShieldOff(B, now) {
  B.shield = false; if (B.shieldMesh) B.shieldMesh.visible = false;
  const S = BOSS_SHIELD[B.phase] || BOSS_SHIELD[3];
  B.nextShield = now + S.gap[0] + Math.random() * (S.gap[1] - S.gap[0]);
}
function bossOnHit(pos, weaponId, opts = {}) {                                                        // called for every hit you land on the boss (see emitHit)
  const B = match && match.boss; if (!B || !B.shield || !pos) return;
  if (B.def.blockHit) return B.def.blockHit(B, pos, weaponId, opts);
  const now = performance.now(); if (now - B.lastReflect < 140) return; B.lastReflect = now;
  const o = pos.clone(), dir = camera.position.clone(); dir.y -= 0.5; dir.sub(o).normalize();
  bossShoot('bullet', o, dir.multiplyScalar(70), { life: 2, color: 0x9ad8ff, size: 0.2, weapon: 'boss_uzi' });   // a little of it is sent back
  spawnAbilityAOEFX(o, 1.0, 0x9ad8ff);
}
function bossPickAttack(B) {
  const pool = B.def.pools[B.phase] || B.def.pools[3];
  let r = Math.random() * pool.reduce((a, x) => a + x[1], 0);
  for (const [n, w] of pool) { r -= w; if (r < 0) { if (n === B.last && Math.random() < 0.7) return bossPickAttack(B); return n; } }
  return pool[0][0];
}
function bossPhaseUp(B, phase) {
  B.phase = phase;
  showAnnouncement(`PHASE ${phase}`, B.def.phaseText[phase] || '', B.def.color, 2600);
  flashScreen('rgba(255,120,40,0.4)', 500); try { viewKick(0, 0.05, 500); } catch (e) {}
  try { B.def.onPhase(B, phase); } catch (e) {}
  const me = players[myId];
  if (me && !isDead) {
    if (B.def.healOnPhase !== false) healMe(100);
    try { if (B.def.refillAmmo) B.def.refillAmmo(); else resetCombatResources(); } catch (e) {}
  }
  B.nextAt = Date.now() + 2200; B.atk = null; B.nextShield = Date.now() + 3500;
}
function updateBoss(dt) {
  const B = match.boss; if (!B || match.over || B.done) return;
  const bot = B.bot, now = Date.now();
  B.t += dt;
  { const c = camera.position; if (B.lastPos && dt > 0) { B.pv = c.clone().sub(B.lastPos).multiplyScalar(1 / dt); B.pv.y = 0; } B.lastPos = c.clone(); }     // where you are going, for the uzi
  _bossUpdateProj(B, dt);
  for (let i = B.marks.length - 1; i >= 0; i--) {                                                // the circles fill, then it lands
    const m = B.marks[i]; m.t += dt; const k = Math.min(1, m.t / m.fuse);
    m.fill.scale.setScalar(Math.max(0.05, k)); m.fill.material.opacity = 0.2 + 0.4 * k; m.mesh.children[0].material.opacity = 0.5 + 0.5 * Math.abs(Math.sin(m.t * 12));
    if (m.t >= m.fuse) {
      if (m.bolt) {                                                                               // lightning: a column of light, and a hit if you are in the circle
        const col = new THREE.Mesh(new THREE.CylinderGeometry(m.radius * 0.45, m.radius * 0.45, 40, 10), new THREE.MeshBasicMaterial({ color: 0xfff6a0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
        col.position.set(m.x, 20, m.z); scene.add(col); setTimeout(() => scene.remove(col), 180);
        const c = camera.position; if (!isDead && Math.hypot(c.x - m.x, c.z - m.z) < m.radius) applyBotDamageToPlayer(m.weapon, bot.id, 55);
        try { playSoundEvent('explosion', { position: new THREE.Vector3(m.x, 1, m.z), remote: true, volume: 0.8, minGap: 30 }); } catch (e) {}
      } else _bossBoom(new THREE.Vector3(m.x, 0.3, m.z), m.radius, m.dmg, m.weapon);
      scene.remove(m.mesh); B.marks.splice(i, 1);
    }
  }
  if (bot.dead) return;
  const frac = bot.hp / bot.maxHp, ph = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
  if (ph > B.phase) bossPhaseUp(B, ph);
  B.rate = B.def.nativeWeapons ? 1 : 1 + 2.2 * (1 - frac);
  if (B.def.updateDefense) B.def.updateDefense(B, now);
  else if (!B.shield && now >= B.nextShield && !isDead) bossShieldOn(B, now);
  else if (B.shield) { if (now >= B.shieldUntil) bossShieldOff(B, now); else if (B.shieldMesh) B.shieldMesh.material.opacity = 0.22 + 0.12 * Math.sin(now / 90); }
  B.def.anim(B, dt, now);
  if (B.def.updateWeapons) { if (!isDead) B.def.updateWeapons(B,dt); }
  else if (B.atk) {
    const calm = B.atk.name === 'laser' || B.atk.name === 'rail' || B.atk.name === 'spokes' || B.atk.name === 'shock';   // (a warning line or a ring does not get faster: it must stay readable)
    if (B.atk.tick(dt * (calm ? Math.min(1.5, B.rate) : B.rate))) { B.last = B.atk.name; B.atk = null; B.nextAt = now + (B.phase === 1 ? 1700 : B.phase === 2 ? 1200 : 700) / B.rate; }
  }
  else if (now >= B.nextAt && !isDead) B.atk = B.def.attacks[bossPickAttack(B)](B);
  bossBarUi();
  updateMatchHUD();
}
function onBossKill(killerId, targetId) {
  const B = match && match.boss; if (!B || B.done) return;
  const { def } = B, won = targetId === B.bot.id;
  if (!won && targetId !== myId) return;
  B.done = true;
  if (!won) {
    def.cleanup?.(B);
    showAnnouncement('DEFEAT', `${def.name} stands`, '#ff4444', 2600);
    inMatch(1800, () => endMatch('enemy', `${def.name} stands · it was down to ${bossLeft(B)}%`));
    return;
  }
  const at = _bossWorld(B.mesh), secs = Math.round((Date.now() - B.started) / 1000);
  bossPutAway(B);
  showAnnouncement('VICTORY', def.win, '#4cff4c', 3200);
  for (let i = 0; i < 9; i++) inMatch(i * 260, () => spawnExplosion(new THREE.Vector3(at.x + (Math.random() - 0.5) * 8, 2 + Math.random() * 9, at.z + (Math.random() - 0.5) * 6)));
  inMatch(3400, () => endMatch('ally', `${def.win} · ${formatMatchTime(secs)}`));
}
