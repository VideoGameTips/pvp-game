// ── Things you put down, let loose or call in ───────────────────────────────────────────────────────────────────────
// Mines, charges, the turret, the coil, the decoy, the care package: one table, one way to place them, one step a frame.
// A thing stands on the floor that is really there, never inside or behind a wall, and sees only what it has a clear line to.
// Whoever put it down deals the damage; everybody else in the match is told (as a 'shoot') and sees the same thing stand there.
const DEPLOYED = [];

const matte = (geo, color) => new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
const bright = (geo, color, opacity = 1) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity }));
const cube = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const fit = (g, mesh, x, y, z) => { mesh.position.set(x, y, z); g.add(mesh); return mesh; };
const secs = ms => Math.round(ms / 1000);

// single: only one of yours at a time · r: how near a foe has to come · front: only on that side of it · blast: how far it then reaches (or as it stands in BLAST_SHAPES) · range + every: it shoots by itself
const DEPLOY = {
  tripwire: { ahead: 1.6, color: '#ff3344', r: 1.8, blast: 2.7, say: () => ['TRIPWIRE SET', ''],
    build(g) { fit(g, matte(cube(.16, .08, .16), 0x222222), 0, .04, 0); fit(g, bright(new THREE.CylinderGeometry(.01, .01, 3, 4), 0xff3344, .5), 0, .3, 0).rotation.z = Math.PI / 2; } },
  magnet_mine: { ahead: 1.6, color: '#ff8844', ms: 12000, r: 1, blast: 3, say: i => ['MAGNET MINE', `${i.magnetRadius}m pull radius`], step: bendBullets,
    build(g) { fit(g, matte(new THREE.TorusGeometry(.18, .05, 6, 14, Math.PI), 0xff4444), 0, .18, 0); } },
  land_mine: { ahead: 0, color: '#ff2200', ms: 60000, r: 1.8, one: true, say: i => ['LAND MINE ARMED', `${i.damage} dmg + launch`],
    build(g) { fit(g, matte(new THREE.CylinderGeometry(.20, .22, .05, 12), 0x553322), 0, .03, 0); fit(g, matte(new THREE.SphereGeometry(.04, 6, 5), 0xff2222), 0, .075, 0); } },
  claymore: { ahead: 1.2, color: '#ff4444', ms: 120000, r: 4, front: .2, say: () => ['CLAYMORE ARMED', 'Front-facing trap'],
    build(g) { fit(g, matte(cube(.30, .18, .07), 0x2a3a26), 0, .10, 0); } },
  c4: { ahead: 1.6, color: '#ff4444', say: () => ['C4 PLACED', 'Press E to detonate'],
    build(g) { fit(g, matte(cube(.3, .12, .2), 0xbbaa66), 0, .06, 0); fit(g, bright(new THREE.SphereGeometry(.04, 6, 5), 0xff2222), .1, .14, 0); } },
  antimatter_bomb: { ahead: 1.5, color: '#b48cff', size: 5.2, single: true, say: () => ['ANTIMATTER BOMB IS DOWN', isTouchUI() ? 'Walk away, tap the key button, enter X283K' : 'Walk away, press E, enter X283K'],
    build: () => buildAntimatterPlaced(), step: (d, dt, now) => d.mesh._tick(dt, now / 1000) },
  mini_turret: { ahead: 1.5, color: '#ffaa44', muzzle: .5, lift: .1, size: 2.2, hit: 'mini_turret', bolt: [220, 0xff5533, .045], blink: [.01, 0xff3322, 0x991a11],
    from: i => ({ ms: i.turretDur, range: i.turretRange, every: i.fireRate, hp: i.turretHp }),
    say: i => ['MINI TURRET', `${i.turretHp} HP · zaps nearby enemies`], build: () => buildMiniTurret(), lamp: m => m._lens, step: takeFire },
  tesla_coil: { ahead: 1.2, color: '#66ccff', muzzle: 1, lift: .06, size: 1.4, hit: 'tesla_coil', bolt: [260, 0x99e6ff, .05], blink: [.02, 0x99e6ff, 0x3399ff],
    from: i => ({ ms: i.coilDur, range: i.coilRange, every: i.fireRate }),
    say: i => ['TESLA COIL', `${secs(i.coilDur)}s · zaps nearby enemies`], build: () => buildTeslaCoil(), lamp: m => m.children.find(c => c.material?.color?.getHex() === 0x66ccff) },
  hologram: { ahead: 2, color: '#44ccff', from: i => ({ ms: i.decoyDur || 8000 }), say: i => ['DECOY DEPLOYED', `${secs(i.decoyDur || 8000)}s`],
    build(g) { const blue = new THREE.MeshLambertMaterial({ color: 0x44ccff, transparent: true, opacity: .6 }); fit(g, new THREE.Mesh(cube(.6, .9, .35), blue), 0, 1.05, 0); fit(g, new THREE.Mesh(new THREE.SphereGeometry(.28, 10, 8), blue), 0, 1.78, 0); } },
  care_package: { ahead: 2, color: '#88ff88', ms: 60000, say: () => ['CARE PACKAGE', 'Walk to the box for a random buff'], step: openPackage,
    build(g) { fit(g, matte(cube(.6, .6, .6), 0x336622), 0, .3, 0); fit(g, bright(cube(.62, .10, .62), 0xff2222), 0, .55, 0); } },
};

// ── Placing ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// `ahead` metres in front of your feet, or less when there is a wall or an edge. Null over a hole: there is nothing to put it on.
function spotAhead(ahead) {
  const { x, y, z } = camera.position, fx = -Math.sin(euler.y), fz = -Math.cos(euler.y);
  const floorAt = (px, pz) => getGroundEyeY(px, pz) - PLAYER_EYE_HEIGHT, here = floorAt(x, z);
  for (let d = ahead; d > .2; d -= .3) {
    const px = x + fx * d, pz = z + fz * d, floor = floorAt(px, pz);
    if (Math.abs(floor - here) < 1.2 && hasLineOfSight(x, z, x + fx * (d + .5), z + fz * (d + .5), Math.max(y - 1, here + .4), floor + .4)) return { x: px, y: floor, z: pz, fx, fz };
  }
  return here > -1000 ? { x, y: here, z, fx, fz } : null;
}
function deployItem(item) {
  const spec = DEPLOY[item.id], at = spotAhead(spec.ahead);
  if (!at) { showAnnouncement('NO ROOM HERE', 'Put it on solid ground', '#ffcc66', 900); if (!adminInfiniteAmmoActive()) supportUses[SUPPORT_ITEMS.indexOf(item)]++; updateAmmoHUD(); return; }
  putDown(item, at, myId);
  socket.emit('shoot', { x: at.x, y: at.y, z: at.z, dx: at.fx, dy: 0, dz: at.fz, weapon: item.id });
  showAnnouncement(...spec.say(item), spec.color, 1300);
}
function putDown(item, at, ownerId) {
  const spec = DEPLOY[item.id]; if (spec.single) DEPLOYED.filter(d => d.item === item && d.ownerId === ownerId).forEach(takeAway);
  const g = new THREE.Group(), mesh = spec.build(g) || g, live = { ...spec, ...spec.from?.(item) };
  mesh.scale.setScalar(spec.size || 1);
  mesh.position.set(at.x, at.y + (spec.lift || 0), at.z);
  mesh.rotation.y = Math.atan2(-at.fx, -at.fz);
  window.PVP_BLACKOUT?.deployed(mesh, item.id);
  scene.add(mesh);
  DEPLOYED.push({ ...at, item, spec: live, ownerId, mesh, lamp: spec.lamp?.(mesh), hp: live.hp, until: live.ms ? Date.now() + live.ms : Infinity, lastShot: 0 });
}
function takeAway(d) {
  const i = DEPLOYED.indexOf(d);
  if (i < 0) return;
  DEPLOYED.splice(i, 1);
  scene.remove(d.mesh); disposeBody(d.mesh);
}
function clearDeployed() {               // a match ends: nothing of it lies around in the next one
  while (DEPLOYED.length) takeAway(DEPLOYED[0]);
  window.PVP_ANTIMATTER?.close(); window.PVP_CRACKERS?.clear();
  for (const list of [beeSwarms, guardianDrones, orbitalMarkers]) while (list.length) { const { mesh } = list.pop(); scene.remove(mesh); disposeBody(mesh); }
}

// ── Who is near ─────────────────────────────────────────────────────────────────────────────────────────────────────
// Nothing solid between two points: no wall, no hill, no floor either (hasLineOfSight looks from above and lets a line through a floor).
const _line = new THREE.Ray(), _lineHit = new THREE.Vector3();
function openLine(x1, y1, z1, x2, y2, z2) {
  const hill = MAP_TERRAIN[activeMapName];
  if (hill) { y1 = Math.max(y1, hill(x1, z1) + 1); y2 = Math.max(y2, hill(x2, z2) + 1); if (terrainHit(x1, y1, z1, x2, y2, z2) < .98) return false; }
  const far = _line.direction.set(x2 - x1, y2 - y1, z2 - z1).length();
  if (far < .15) return true;
  _line.origin.set(x1, y1, z1); _line.direction.divideScalar(far);
  return !wallColliders.some(box => _line.intersectBox(box, _lineHit) && _lineHit.distanceTo(_line.origin) < far - .15);
}
const chestOf = mesh => mesh.position.clone().setY(mesh.position.y + 1);
// Everybody `ownerId` may hurt within r of `at` (its height above the floor included), nearest first: { id, x, y, z, d }.
function foesNear(at, r, ownerId = myId, { eye = .5, blind = false, anyHeight = false } = {}) {
  const found = [];
  const look = (id, x, y, z) => {
    const d = Math.hypot(x - at.x, z - at.z);
    if (d <= r && (anyHeight || Math.abs(y - at.y) < Math.max(2, r * .6)) && (blind || openLine(at.x, at.y + eye, at.z, x, y + 1, z))) found.push({ id, x, y, z, d });
  };
  for (const [id, mesh] of Object.entries(remoteMeshes)) {
    if (id !== ownerId && mesh?.visible && !players[id]?.dead && !friendlyFireBlocked(id, ownerId)) look(id, mesh.position.x, mesh.position.y, mesh.position.z);
  }
  if (ownerId !== myId && !isDead && !friendlyFireBlocked(myId, ownerId)) look(myId, camera.position.x, playerFeetY(), camera.position.z);
  return found.sort((a, b) => a.d - b.d);
}
// Does a blast at `pos` reach this body? Not through a wall: the chest or the head has to be in the open.
function blastReaches(pos, mesh) {
  const { x, y, z } = mesh.position;
  return [1, 1.6].some(up => openLine(pos.x, pos.y + .3, pos.z, x, y + up, z));
}
// One hit of mine that is not a bullet, on whoever it is (a training dummy too).
function strikeById(id, weaponId, opts) {
  const mesh = remoteMeshes[id];
  if (!mesh) return null;
  const at = chestOf(mesh), dummy = TRAINING_DUMMIES.find(d => d.id === id);
  if (dummy) handleDummyHit(dummy, mesh, { weaponId, damage: opts?.damageOverride }, at);
  else emitHit(id, `${weaponId}_${myId}_${Date.now()}_${id}`, weaponId, at, false, opts);
  return at;
}

// ── Every frame ─────────────────────────────────────────────────────────────────────────────────────────────────────
function updateDeployed(dt) {
  const now = Date.now();
  for (const d of [...DEPLOYED]) {
    if (now >= d.until) { takeAway(d); continue; }
    const s = d.spec;
    s.step?.(d, dt, now);
    if (s.blink && d.lamp) d.lamp.material.color.setHex(s.blink[Math.sin(now * s.blink[0]) > 0 ? 1 : 2]);
    if (s.r && foesNear(d, s.r, d.ownerId).some(f => inFront(d, f, s.front))) setOff(d);
    else if (s.range && now - d.lastShot >= s.every) shootAtFoe(d, now);
  }
}
const inFront = (d, f, least) => least === undefined || f.d < .1 || ((f.x - d.x) * d.fx + (f.z - d.z) * d.fz) / f.d >= least;
function setOff(d) {
  const s = d.spec, id = d.item.id, shape = BLAST_SHAPES[id], at = new THREE.Vector3(d.x, d.y + .2, d.z), dir = { x: d.fx, z: d.fz }, share = f => shape ? blastShare(id, at, f.x, f.y, f.z, dir) : 1;
  const near = foesNear(d, shape?.r || s.blast, d.ownerId, { anyHeight: !!shape }).filter(share);
  takeAway(d);
  spawnExplosion(at, null, .55, Math.min(1, (shape?.r || s.blast) / 5.5), { kind: id, dir });
  if (d.ownerId !== myId) return;
  near.forEach((f, i) => {
    if (!i || !s.one) { strikeById(f.id, id, { damageOverride: Math.round(d.item.damage * share(f)) }); blastThrows(id, f.id, at, share(f)); }          // (a land mine hurts the one who stepped on it and throws everybody up)
    const bot = d.item.launchVel && resolveBot(f.id);
    if (bot) { bot.yVel = d.item.launchVel; bot.y = bot.y || 0; }
  });
}
function shootAtFoe(d, now) {
  const s = d.spec, foe = foesNear(d, s.range, d.ownerId, { eye: s.muzzle })[0];
  if (!foe) return;
  d.lastShot = now;
  const from = new THREE.Vector3(d.x, d.y + s.muzzle, d.z), to = new THREE.Vector3(foe.x, foe.y + 1, foe.z), [speed, color, size] = s.bolt;
  if (d.ownerId === myId) strikeById(foe.id, s.hit);
  spawnLocalBullet(from, to.clone().sub(from).normalize(), `${s.hit}_b_${now}`, false, speed, color, size, s.hit, { visualOnly: true });
  spawnHitParticle(to);
  playSoundEvent('emp_zap', { position: from, volume: .6, minGap: 100 });
}
// The turret can be shot to pieces by the other side.
function takeFire(d) {
  for (const b of localBullets) {
    if (b.visualOnly || b._cull) continue;
    const shooter = b.isOwn ? myId : b.ownerId || b.botId, p = b.mesh.position;
    if (!shooter || shooter === d.ownerId || friendlyFireBlocked(d.ownerId, shooter)) continue;
    if (Math.hypot(p.x - d.x, p.z - d.z) > .9 || Math.abs(p.y - d.mesh.position.y) > .9) continue;
    d.hp -= getClientWeaponDamage(b.weaponId) || 10;
    spawnHitParticle(p.clone());
    b._cull = true; scene.remove(b.mesh);
  }
  if (d.hp > 0) return;
  spawnAbilityAOEFX(d.mesh.position.clone(), 1.2, 0xff6622);
  playSoundEvent('explosion', { position: d.mesh.position, volume: .7 });
  takeAway(d);
}
function bendBullets(d, dt, now) {
  d.mesh.rotation.y += dt * 4;
  if (now - d.lastShot < 50) return;
  d.lastShot = now;
  for (const b of localBullets) {
    const dx = d.x - b.mesh.position.x, dz = d.z - b.mesh.position.z, far = Math.hypot(dx, dz);
    if (b.isOwn || far > (d.item.magnetRadius || 5) || far < .1) continue;
    b.dir.x += dx / far * .06; b.dir.z += dz / far * .06; b.dir.normalize();
  }
}
const PACKAGE_GIFTS = [
  ['Full Heal', () => healMe(999)],
  ['Adrenaline 10s', () => { adrenalineUntil = Date.now() + 10000; }],
  ['Nano Shield 8s', () => { nanoShieldUntil = Date.now() + 8000; }],
  ['Full Ammo', () => {
    WEAPONS.forEach((w, i) => { if (weaponAmmo[i]) weaponAmmo[i] = { ammo: w.mag, reserve: w.reserve === 0 ? 99999 : w.reserve }; });
    supportUses.forEach((_, i) => { supportUses[i] = SUPPORT_ITEMS[i]?.uses || 1; });
    updateAmmoHUD();
  }],
  ['Mass Frost', () => { for (const bot of gameBots) if (!bot.dead) bot.frostSlow = 30; }],
];
function openPackage(d) {
  if (isDead || d.ownerId !== myId || Math.hypot(camera.position.x - d.x, camera.position.z - d.z) > 1.2) return;
  const [name, give] = PACKAGE_GIFTS[Math.floor(Math.random() * PACKAGE_GIFTS.length)];
  give(); takeAway(d);
  showAnnouncement('CARE PACKAGE', name, '#88ff88', 2000);
}
const myAntimatter = () => DEPLOYED.find(d => d.item.id === 'antimatter_bomb' && d.ownerId === myId);      // (its pad and what it does: antimatter.js)
const myC4s = () => DEPLOYED.filter(d => d.item.id === 'c4' && d.ownerId === myId);
function detonateAllC4() {
  const mine = myC4s(), { x, y, z } = camera.position;
  if (!mine.length) return false;
  mine.forEach(setOff);
  socket.emit('shoot', { x, y, z, dx: 0, dy: 1, dz: 0, weapon: 'c4' });      // (straight up: "mine go off now", see theirItem)
  return true;
}

// ── Thrown ──────────────────────────────────────────────────────────────────────────────────────────────────────────
// up: how far above your aim it leaves the hand · fuse: ms (without one it goes off where it lands) · the rest as game.js moves a grenade.
// The ones without `up` leave your own hand in throwSupportItem; they stand here for how somebody else's flies.
const LOB = {
  molotov: { up: .15, speed: 36 }, acid_grenade: { up: .15, speed: 36 }, thermite: { up: .15, speed: 36 }, air_grenade: { up: .20, speed: 50 },
  stun_grenade: { up: .20, speed: 56, fuse: 1500, bounces: 2 }, moon_mine: { fuse: 4200, gravity: .28 }, rubber_duck: { bounces: 4 },
  smoke: {}, confetti_cannon: {}, glitch_cube: {}, black_hole_seed: {},
};
function lobItem(item, theirs) {
  const how = LOB[item.id], from = theirs ? new THREE.Vector3(theirs.x, theirs.y, theirs.z) : camera.position.clone().add(new THREE.Vector3(.12, -.18, -.30).applyQuaternion(camera.quaternion));
  const dir = theirs ? new THREE.Vector3(theirs.dx, theirs.dy, theirs.dz) : new THREE.Vector3(0, how.up, -1).applyQuaternion(camera.quaternion).normalize();
  if (!theirs && javelinWallDistance(camera.position, from.clone().sub(camera.position).normalize(), .5) < .5) from.copy(camera.position);   // nose to a wall: not from the far side of it
  const skin = theirs ? theirs.skin : wornModelSkin('support', item.id)?.id, neko = skin === 'molotov_neko' && window.PVP_NEKO;      // (neko.js: it flies as it is, and burns pink)
  const mesh = neko ? neko.thrown() : bright(new THREE.SphereGeometry(item.bulletSize || .10, 8, 6), item.bulletColor || 0xffffff), speed = how.speed || item.bulletSpeed * 1.1;
  mesh.position.copy(from); scene.add(mesh);
  activeGrenades.push({ mesh, id: `${item.id}_${Date.now()}`, isOwn: !theirs, visualOnly: !!theirs, ownerId: theirs ? theirs.ownerId : myId, isSupport: true, itemRef: item, skin,
    velX: dir.x * speed, velY: dir.y * speed, velZ: dir.z * speed, gravMult: how.gravity || 1,
    explodeOnImpact: !how.fuse, maxBounces: how.bounces || 0, bounceCount: 0, explodeAt: how.fuse ? Date.now() + how.fuse : null });
  if (theirs) return;
  playSoundEvent('grenade_throw', { volume: .85, minGap: 0 });
  socket.emit('shoot', { x: from.x, y: from.y, z: from.z, dx: dir.x, dy: dir.y, dz: dir.z, weapon: item.id });
}
// Somebody else threw or put down one of these: it is seen here too (their game deals the damage). False: it was something else.
function theirItem(b) {
  if (b.weapon === 'firecracker' || b.weapon === 'firecrackers') { window.PVP_CRACKERS?.theirs(b); return true; }
  const item = SUPPORT_ITEMS.find(s => s.id === b.weapon);
  if (!item || !DEPLOY[item.id] && !LOB[item.id]) return false;
  const theirs = DEPLOYED.filter(d => d.item === item && d.ownerId === b.ownerId);
  if (item.id === 'c4' && b.dy > .9) { theirs.forEach(setOff); return true; }
  if (theirs.length >= 6) takeAway(theirs[0]);
  if (LOB[item.id]) lobItem(item, b); else putDown(item, { x: b.x, y: b.y, z: b.z, fx: b.dx, fz: b.dz }, b.ownerId);
  return true;
}

// ── Let loose: a jar of bees, a drone that circles you ──────────────────────────────────────────────────────────────
function releaseBeeSwarm(item) {
  const at = spotAhead(1) || camera.position, g = new THREE.Group(), yellow = new THREE.MeshBasicMaterial({ color: 0xffcc22 });
  for (let i = 0; i < 12; i++) { const bee = new THREE.Mesh(new THREE.SphereGeometry(.035, 5, 4), yellow); bee.userData.ph = Math.random() * Math.PI * 2; g.add(bee); }
  g.position.set(at.x, camera.position.y - .2, at.z); scene.add(g);
  beeSwarms.push({ mesh: g, until: Date.now() + item.swarmDur, lastSting: 0, item });
  showAnnouncement('BEE JAR', `${secs(item.swarmDur)}s · the bees are angry`, '#ffcc22', 1200);
  playSoundEvent('blackhole_activate', { volume: .5 });
}
function updateBeeSwarms(dt) {
  const now = Date.now(), goal = new THREE.Vector3();
  for (let i = beeSwarms.length - 1; i >= 0; i--) {
    const s = beeSwarms[i], p = s.mesh.position;
    if (now >= s.until) { scene.remove(s.mesh); disposeBody(s.mesh); beeSwarms.splice(i, 1); continue; }
    const foe = foesNear({ x: p.x, y: p.y - 1, z: p.z }, s.item.swarmRange, myId, { blind: true })[0];     // (they smell you: a wall does not hide you, it only keeps them from stinging)
    if (foe) goal.set(foe.x, foe.y + 1.2, foe.z); else goal.copy(camera.position);
    const way = goal.sub(p), far = way.length();
    if (far > .01) p.addScaledVector(way, Math.min(7 * dt, far) / far);
    for (const bee of s.mesh.children) {
      const ph = bee.userData.ph += dt * 14;
      bee.position.set(Math.sin(ph) * .18, Math.cos(ph * 1.3) * .16, Math.sin(ph * .7) * .18);
    }
    if (foe && foe.d < 1.8 && now - s.lastSting >= s.item.fireRate && openLine(p.x, p.y, p.z, foe.x, foe.y + 1, foe.z)) {
      s.lastSting = now;
      const at = strikeById(foe.id, 'bee_sting');
      if (at) spawnHitParticle(at);
    }
  }
}
function deployGuardianDrone(item) {
  const g = new THREE.Group();
  g.add(matte(new THREE.SphereGeometry(.18, 8, 6), 0xddcc66));
  fit(g, bright(new THREE.SphereGeometry(.06, 6, 5), 0xff2200), 0, 0, -.16);
  scene.add(g);
  guardianDrones.push({ mesh: g, until: Date.now() + (item.droneDur || 10000), lastShot: 0, every: item.fireRate || 100, turn: 0 });
  showAnnouncement('GUARDIAN DRONE', `${secs(item.droneDur || 10000)}s`, '#ddcc66', 1200);
}
function updateDrones(dt, now) {
  for (let i = guardianDrones.length - 1; i >= 0; i--) {
    const d = guardianDrones[i], p = d.mesh.position;
    if (now >= d.until) { scene.remove(d.mesh); disposeBody(d.mesh); guardianDrones.splice(i, 1); continue; }
    d.turn += dt * 1.8;
    p.set(camera.position.x + Math.cos(d.turn) * 1.4, camera.position.y + .25 + Math.sin(now * .005) * .1, camera.position.z + Math.sin(d.turn) * 1.4);
    d.mesh.rotation.y = d.turn;
    if (now - d.lastShot < d.every) continue;
    const foe = foesNear({ x: p.x, y: p.y - 1.9, z: p.z }, 20, myId, { eye: 1.9 })[0], at = foe && strikeById(foe.id, 'guardian_drone');
    if (!at) continue;
    d.lastShot = now;
    spawnLocalBullet(p.clone(), at.sub(p).normalize(), `drone_b_${now}`, false, 200, 0xffcc66, .04, 'guardian_drone', { visualOnly: true });
  }
}

// ── Called in from above ────────────────────────────────────────────────────────────────────────────────────────────
function callOrbitalStrike(item) {
  const at = groundAimedAt(2, 40, 40), radius = item.radius || 8, delay = item.delay || 2000;
  orbitalMarkers.push({ mesh: groundRing(at.x, at.z, radius * .9, radius, .6), x: at.x, z: at.z, fireAt: Date.now() + delay, radius });
  showAnnouncement('ORBITAL STRIKE INCOMING', `${secs(delay)}s · ${item.damage} dmg`, '#ff2200', 1500);
}
// The ground you are looking at, kept inside the map; looking at the sky, `sky` metres ahead. (On the hills it is the slope in front of you, not a floor at height 0.)
function groundAimedAt(least, most, sky) {
  const look = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), flat = Math.hypot(look.x, look.z) || 1, bounds = getMapBoundsRect(), me = camera.position, dx = look.x / flat, dz = look.z / flat;
  const slope = terrainHit(me.x, me.y, me.z, me.x + dx * most, me.y + look.y / flat * most, me.z + dz * most) * most, inside = (v, half) => Math.max(-half, Math.min(half, v));
  const away = slope <= most ? Math.max(least, slope) : look.y < -.02 ? Math.max(least, Math.min(most, MAP_TERRAIN[activeMapName] ? most : me.y * flat / -look.y)) : sky;
  return { x: inside(me.x + dx * away, bounds.halfX), z: inside(me.z + dz * away, bounds.halfZ) };
}
// A ring on the ground, up and down the hills where there are any. high: with a wall of light on it, so that it can also be seen from the side.
function groundRing(x, z, inner, outer, opacity, high = 0, color = 0xff2200) {
  const hill = MAP_TERRAIN[activeMapName], round = Math.max(96, Math.round(outer * 1.4)), look = more => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity, ...more }), ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, round), look());
  const p = ring.geometry.attributes.position;
  if (hill) for (let i = 0; i < p.count; i++) p.setZ(i, hill(x + p.getX(i), z - p.getY(i)) + .25);
  ring.rotation.x = -Math.PI / 2; ring.position.set(x, .05, z);
  if (high) {
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(outer, outer, high, round, 1, true).rotateX(Math.PI / 2), look({ vertexColors: true, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false })), w = wall.geometry.attributes.position, tint = [], foot = new THREE.Color(color).lerp(new THREE.Color(0xffffff), .1).toArray();
    for (let i = 0; i < w.count; i++) { const top = w.getZ(i) > 0; w.setZ(i, (hill ? hill(x + w.getX(i), z - w.getY(i)) : 0) + (top ? high : 0)); tint.push(...(top ? [0, 0, 0] : foot)); }
    wall.geometry.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); wall.frustumCulled = false; ring.add(wall);
  }
  scene.add(ring);
  return ring;
}
let nanoTickAt = 0;
function updateCalledIn(dt) {
  const now = Date.now();
  if (now < nanoShieldUntil && now >= nanoTickAt) { nanoTickAt = now + 250; healMe(5); }
  updateDrones(dt, now);
  for (let i = orbitalMarkers.length - 1; i >= 0; i--) {
    const o = orbitalMarkers[i];
    const left = (o.fireAt - now) / 1000, light = .55 + .35 * Math.sin(o.nuke ? 60 / (left + 1.2) : now * .012);      // (a nuke's beats faster and faster)
    o.mesh.material.opacity = light; if (o.mesh.children[0]) o.mesh.children[0].material.opacity = light;
    if (now < o.fireAt) continue;
    scene.remove(o.mesh); disposeBody(o.mesh); orbitalMarkers.splice(i, 1);
    if (o.nuke) { detonateTacNuke(o); continue; }
    window.PVP_TROWEL?.blast(new THREE.Vector3(o.x, 1, o.z), o.radius);
    spawnAbilityAOEFX(new THREE.Vector3(o.x, eyeOnLand(o.x, o.z) - 1.45, o.z), o.radius, 0xff2200);
    flashScreen('rgba(255,34,0,0.4)', 500);
    for (const foe of foesNear({ x: o.x, y: 0, z: o.z }, o.radius, myId, { blind: true, anyHeight: true })) strikeById(foe.id, 'orbital_strike');
    if (Math.hypot(camera.position.x - o.x, camera.position.z - o.z) < o.radius) applyBotDamageToPlayer('orbital_strike', null);     // (yes, you too)
  }
  nukeCountdown(now); nukeWave(now);
}
