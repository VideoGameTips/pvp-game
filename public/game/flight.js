// ── Line-of-sight check (bots) — 2D segment-AABB test ────────────────────
// Returns false if any wall box's XZ footprint intersects the segment from
// (x1,z1) to (x2,z2). Parametric slab method, without the metre next to
// either end: whoever leans on a wall is still seen.
function hasLineOfSight(x1, z1, x2, z2, y1 = 1.0, y2 = y1) {
  const dx = x2 - x1, dz = z2 - z1;
  if (dx === 0 && dz === 0) return true;
  const T = MAP_TERRAIN[activeMapName];
  if (T) { y1 = Math.max(y1, T(x1, z1) + 1.0); y2 = Math.max(y2, T(x2, z2) + 1.0); if (terrainHit(x1, y1, z1, x2, y2, z2) < 0.98) return false; }   // a hill in the way
  const skip = Math.min(0.08, 1 / Math.hypot(dx, dz));                // (only a share of the way, and a bot 80 m off saw through 6 m of walls)
  for (const box of wallsAlong(x1, z1, x2, z2)) {
    // Height counts: a roof above the line, a kerb below it, or low cover the line passes over, do not block it.
    if (box.min.y > Math.max(y1, y2) + 0.05 || box.max.y < Math.min(y1, y2) - 0.05) continue;
    let tmin = skip, tmax = 1 - skip;
    // X slab
    if (Math.abs(dx) < 1e-9) {
      if (x1 < box.min.x || x1 > box.max.x) continue;
    } else {
      const inv = 1 / dx;
      let t1 = (box.min.x - x1) * inv, t2 = (box.max.x - x1) * inv;
      if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    // Z slab
    if (Math.abs(dz) < 1e-9) {
      if (z1 < box.min.z || z1 > box.max.z) continue;
    } else {
      const inv = 1 / dz;
      let t1 = (box.min.z - z1) * inv, t2 = (box.max.z - z1) * inv;
      if (t1 > t2) { const s = t1; t1 = t2; t2 = s; }
      tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }
    if (y1 !== y2) { const yAt = y1 + (y2 - y1) * tmin; if (yAt > box.max.y + 0.05 || yAt < box.min.y - 0.05) continue; }   // passes over or under it
    return false; // wall blocks the segment
  }
  return true;
}

// Perception uses full 3D collision rays, not the navigation helper above.
// Only the physics collider list participates: props, tags and FX cannot hide a player.
const SIGHT_INTERVAL = 1000 / 15;
const _sightRay = new THREE.Ray(), _sightDelta = new THREE.Vector3(), _sightHit = new THREE.Vector3();
const _sightAssist = new Map(), _sightDebug = new Map();
let _sightDebugLines = null, _sightDebugOn = false, _sightEpoch = 0, _sightMap = '', _sightColliderCount = -1;
function sightEpoch() {
  if (_sightMap !== activeMapName || _sightColliderCount !== wallColliders.length) {
    _sightMap = activeMapName; _sightColliderCount = wallColliders.length; _sightEpoch++;
    _sightAssist.clear(); _sightDebug.clear();
  }
  return _sightEpoch;
}
function sightPhase(id) {
  let h = 0;
  for (const c of String(id)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h ^= h >>> 16;
  return ((h >>> 0) % 1009) / 1009 * SIGHT_INTERVAL;
}
function sightNext(now, id) {
  return now + SIGHT_INTERVAL - ((now + sightPhase(id)) % SIGHT_INTERVAL);
}
function sightRayClear(from, to) {
  const distance = _sightDelta.copy(to).sub(from).length();
  if (distance < .00001) return !wallColliders.some(b => b.containsPoint(from));
  if (terrainHit(from.x, from.y, from.z, to.x, to.y, to.z) < 0.995) return false;
  _sightRay.set(from, _sightDelta.divideScalar(distance));
  for (const box of wallsAlong(from.x, from.z, to.x, to.z)) {
    if (box.max.x < Math.min(from.x, to.x) || box.min.x > Math.max(from.x, to.x)
        || box.max.z < Math.min(from.z, to.z) || box.min.z > Math.max(from.z, to.z)
        || box.max.y < Math.min(from.y, to.y) || box.min.y > Math.max(from.y, to.y)) continue;
    if (box.containsPoint(from)) return false;
    const hit = _sightRay.intersectBox(box, _sightHit);
    // A fixed millimetre tolerance, never a percentage of the ray length.
    if (hit && from.distanceToSquared(hit) < (distance - .001) ** 2) return false;
  }
  return true;
}
function sightTargetId(target) {
  return target?.isPlayer ? myId || 'local-player' : target?.botRef?.id ?? target?.humanRef?.id ?? target?.id;   // (no server, no id: bots must still see you)
}
function sightTargetPoints(target) {
  const id = sightTargetId(target), local = target.isPlayer;
  const mesh = local ? null : remoteMeshes[id], rig = mesh?._rig;
  if (rig?.head && rig.torso && rig.armL && rig.armR && rig.pelvis) {
    return [rig.head, rig.torso, rig.armL, rig.armR, rig.pelvis].map(part => part.getWorldPosition(new THREE.Vector3()));
  }
  // The local first-person body is hidden; derive its pose from the same eye
  // height used by its hitboxes. Arm pivots above are the actual shoulders.
  const body = target.botRef || target.humanRef || players[id];
  const x = local ? camera.position.x : target.x, z = local ? camera.position.z : target.z;
  const eyeHeight = local ? (window._crouchEye || 1.65) : 1.65;
  const feet = local ? camera.position.y - eyeHeight : target.botRef ? (body.y || 0) : (target.y ?? body?.y ?? 1.65) - 1.65;
  const crouch = local ? THREE.MathUtils.clamp((1.65 - eyeHeight) / .95, 0, 1) : 0;
  const yaw = local ? euler.y : (body?.rotY || 0), rx = Math.cos(yaw) * .29, rz = -Math.sin(yaw) * .29;
  const point = (y, dx = 0, dz = 0) => new THREE.Vector3(x + dx, feet + y, z + dz);
  return [point(1.62 - crouch * .74), point(1.16 - crouch * .52),
    point(1.4 - crouch * .6, -rx, -rz), point(1.4 - crouch * .6, rx, rz), point(.62 - crouch * .28)];
}
function botSightEye(bot) {
  const mesh = remoteMeshes[bot.id];
  if (mesh?._rig?.head) return mesh._rig.head.getWorldPosition(new THREE.Vector3());
  return new THREE.Vector3(bot.x, (bot.y || 0) + 1.65, bot.z);
}
function botWeaponOrigin(bot) {
  return new THREE.Vector3(bot.x - Math.sin(bot.rotY || 0) * .4, (bot.y || 0) + (bot.state === 'turret' ? 1.6 : 1.35), bot.z - Math.cos(bot.rotY || 0) * .4);
}
function sampleTargetSight(eye, target, debugId, now) {
  const points = sightTargetPoints(target), clear = points.map(p => sightRayClear(eye, p));
  // Prefer the torso, then head, then exposed shoulders/lower body.
  const index = [1, 0, 2, 3, 4].find(i => clear[i]);
  const result = { visible: index !== undefined, point: index !== undefined ? points[index] : null, points, clear, eye, at: now };
  if (_sightDebugOn) { _sightDebug.set(debugId, result); drawSightDebug(now); }
  return result;
}
function botCandidateSight(bot, target) {
  const state = bot._vision, id = sightTargetId(target);
  if (!state || id == null || target._phantom) return null;
  if (!state.samples.has(id)) state.samples.set(id, sampleTargetSight(botSightEye(bot), target, 'bot:' + bot.id + ':' + id, state.at));
  return state.samples.get(id);
}
function botPerceivedTarget(bot) {
  const now = window.PVP_BATTLE_SIM?.active ? window.PVP_BATTLE_SIM.now : Date.now(), epoch = sightEpoch();
  let s = bot._vision;
  if (!s || s.map !== activeMapName) {
    s = bot._vision = { epoch, map: activeMapName, at: now, next: sightNext(now, bot.id), samples: new Map(), target: null, memory: null };
    bot.firstSeenAt = 0; bot.lastSeenPos = null; bot.lastSeenAt = 0;
  }
  // Destructible cover must not synchronize every bot or erase its memory.
  // The next scheduled sweep reads the live colliders; muzzle checks do so on every shot.
  if (s.target?.botRef?.dead || s.target?.isPlayer && isDead || s.target?.humanRef && players[s.target.humanRef.id]?.dead) {
    s.target = null; s.memory = null; s.next = 0;
  }
  if (now < s.next) return s.target;
  s.at = now; s.next = sightNext(now, bot.id); s.samples.clear();
  const target = _getBotTargetBase(bot), sight = target && botCandidateSight(bot, target);
  if (target && sight?.visible) {
    // Snapshot positions: navigation and aiming never receive a hidden entity's live coordinates.
    s.target = { ...target, x: target.x, z: target.z, _sight: sight };
    s.memory = { x: target.x, y: sight.point.y, z: target.z, at: now };
    bot.lastSeenPos = { x: target.x, z: target.z }; bot.lastSeenAt = now;
  } else {
    bot.currentTargetId = null; bot.firstSeenAt = 0;
    const m = s.memory;
    s.target = m && now - m.at < 8000 ? { x: m.x, y: m.y, z: m.z, isPlayer: false, _phantom: true } : null;
    // Scripted destinations (e.g. D-Day's bunker) are not sensed enemies.
    if (!s.target && target && sightTargetId(target) == null) s.target = { ...target, _phantom: true };
  }
  return s.target;
}
function sightWeaponClear(eye, origin, point, weaponId) {
  if (!point || wallsAt(origin.x, origin.z).some(box => box.containsPoint(origin))) return false;
  // Penetrating rounds retain their existing collision/damage rules, but still
  // require visual acquisition. This is not permission to see through a wall.
  return gatecrasherPiercesWalls(weaponId) || (sightRayClear(eye, origin) && sightRayClear(origin, point));
}
function botShotClear(bot, target, weaponId) {
  const sight = target?._sight;
  if (!target || target._phantom || !sight?.visible) return false;
  const eye = botSightEye(bot), origin = botWeaponOrigin(bot);
  target._shotPoint = null;
  for (const i of [1, 0, 2, 3, 4]) {
    if (sight.clear[i] && sightWeaponClear(eye, origin, sight.points[i], weaponId)) {
      target._shotPoint = sight.points[i]; return true;
    }
  }
  return false;
}
function assistTargetSight(target) {
  const now = Date.now(), epoch = sightEpoch(), id = target.id;
  let s = _sightAssist.get(id);
  if (!s || now >= s.next || s.epoch !== epoch) {
    s = sampleTargetSight(camera.position.clone(), target, 'auto:' + id, now);
    s.next = sightNext(now, 'auto:' + id); s.epoch = epoch; _sightAssist.set(id, s);
    for (const [key, value] of _sightAssist) if (now - value.at > 1000) _sightAssist.delete(key);
  }
  return s;
}
function autoShootClear(target, point = target.pos) {
  if (!assistTargetSight(target).visible) return false;
  const model = weaponModels[currentWeaponIdx], origin = new THREE.Vector3();
  if (!model?._flash) return false;
  model.updateWorldMatrix(true, true);
  if (model._stockShotOrigin) model.localToWorld(origin.copy(model._stockShotOrigin));
  else (model._akimbo ? model._akimbo.flashes[1 - model._akimbo.hand] : model._flash).getWorldPosition(origin);
  if (currentWeapon.id === 'javelin_launcher') origin.add(new THREE.Vector3(0, -.10, -.30).applyQuaternion(camera.quaternion));
  const weaponId = forcedCycleShot?.weaponId ?? (abilityBuff?.weaponId === currentWeapon.id ? abilityBuff.weaponAbId : null) ?? effectiveGunStats(currentWeapon).damageId ?? currentWeapon.id;
  return sightWeaponClear(camera.position, origin, point, weaponId)
    && (gatecrasherPiercesWalls(weaponId) || sightRayClear(camera.position, point));
}
function drawSightDebug(now = Date.now()) {
  if (!_sightDebugOn) return;
  if (!_sightDebugLines) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(256 * 5 * 6), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(256 * 5 * 6), 3));
    _sightDebugLines = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, toneMapped: false }));
    _sightDebugLines.frustumCulled = false; _sightDebugLines.renderOrder = 1001; scene.add(_sightDebugLines);
  }
  const geometry = _sightDebugLines.geometry, positions = geometry.attributes.position, colors = geometry.attributes.color;
  let n = 0;
  for (const [id, sight] of _sightDebug) {
    if (now - sight.at > 180) { _sightDebug.delete(id); continue; }
    for (let i = 0; i < 5 && n < positions.count; i++) {
      for (const p of [sight.eye, sight.points[i]]) {
        positions.setXYZ(n, p.x, p.y, p.z); colors.setXYZ(n++, sight.clear[i] ? 0 : 1, sight.clear[i] ? 1 : 0, 0);
      }
    }
  }
  geometry.setDrawRange(0, n); positions.needsUpdate = true; colors.needsUpdate = true;
}
window.PVP_SIGHT = { setDebug(enabled) {
  _sightDebugOn = !!enabled; _sightDebug.clear();
  if (!enabled && _sightDebugLines) {
    scene.remove(_sightDebugLines); _sightDebugLines.geometry.dispose(); _sightDebugLines.material.dispose(); _sightDebugLines = null;
  }
} };

const GROUND_PLANE_Y = 0;
const _UNIT_Z = new THREE.Vector3(0, 0, 1);
const SLING_RICOCHET = {
  metal:[.83,.95], concrete:[.48,.76], wood:[.26,.57], glass:[.21,.50],
  rock:[.52,.68], grass:[.16,.52], mud:[.12,.43],
};
const _bounceUp = new THREE.Vector3(0,1,0);
function bounceSlingshot(b, surfaceNormal, collider, point) {
  const surface = collider?.surfaceKind || (!collider && MAP_GROUPS[activeMapName]?.children.find(m=>m.userData.surfaceKind && m.geometry?.type==='PlaneGeometry')?.userData.surfaceKind);
  const [normal,tangent]=SLING_RICOCHET[surface] || SLING_RICOCHET.concrete;
  const dn=b.dir.dot(surfaceNormal);
  b.dir.multiplyScalar(tangent).addScaledVector(surfaceNormal,-dn*(normal+tangent));
  b.speed *= b.dir.length(); b.dir.normalize();
  b.mesh.position.copy(point).addScaledVector(surfaceNormal,.045).addScaledVector(b.dir,.040);
  if (b.mesh._alignToDir) b.mesh.quaternion.setFromUnitVectors(_bounceUp,b.dir);
}

// 💢 A round that hits something leaves evidence it hit it: a dark spot for twelve seconds, flat on the surface and lifted just clear of it.
function spawnImpactMark(pos, normal, b) {
  if (isIcicle(b)) { PVP_ICE.mark(pos, normal); return; }
  if (PVP_SPLATS.leave(b, pos, normal)) return;                      // (paint and cream: specks.js)
  const size = Math.max(0.05, Math.min(0.26, (WEAPONS.find(x => x.id === b.weaponId)?.bulletSize || 0.041) * 2.2));
  PVP_SPECKS.add('hole', { at: pos.clone().addScaledVector(normal, 0.012), turn: new THREE.Quaternion().setFromUnitVectors(_UNIT_Z, normal), size, life: 12, hold: 0.82 });
  spawnImpactDebris(pos, normal, b.weaponId);
}
// What flies off where a round lands: sparks, or drops of what it is made of.
const isIcicle = b => !!window.PVP_ICE && !b.skinLook?.hit && projectileKind(b.weaponId) === 'ice';      // (the Freeze Gun's)
function roundBursts(b, at) { if (isIcicle(b)) PVP_ICE.strike(at, null, .55); else if (!PVP_SPLATS.burst(b, at)) spawnHitParticle(at); }

// Which face of a box a point landed on, so a mark lies flat against it
// instead of standing at whatever angle the bullet happened to arrive.
const _bnC = new THREE.Vector3(), _bnS = new THREE.Vector3();
function boxFaceNormal(box, p) {
  box.getCenter(_bnC); box.getSize(_bnS);
  const dx = Math.abs(p.x - _bnC.x) / (_bnS.x || 1e-6);
  const dy = Math.abs(p.y - _bnC.y) / (_bnS.y || 1e-6);
  const dz = Math.abs(p.z - _bnC.z) / (_bnS.z || 1e-6);
  if (dx >= dy && dx >= dz) return new THREE.Vector3(Math.sign(p.x - _bnC.x) || 1, 0, 0);
  if (dy >= dz) return new THREE.Vector3(0, Math.sign(p.y - _bnC.y) || 1, 0);
  return new THREE.Vector3(0, 0, Math.sign(p.z - _bnC.z) || 1);
}

// 🚀 Rocket detonation — direct hit aside, splash everyone else in radius.
function rocketExplode(pos, weaponId, excludePid, opts = {}) {
  const w = projectileWeaponSpec(weaponId) || {};
  const shape = BLAST_SHAPES[weaponId], radius = shape?.r || w.splashRadius || 5, splashId = weaponId + '_splash', damageRemotes = opts.damageRemotes !== false, damagePlayer = !!opts.damagePlayer, lumps = blastLumps(weaponId, pos);
  const boom = (opts.skinLook && opts.skinLook.boom) || null;               // the burst of the skin that fired it: what it LOOKS like, not what it does (same radius, same damage)
  spawnExplosion(pos, boom, opts.bossOwner ? BOSS_SHOVE : 1, Math.min(1.7, Math.max(.6, radius / 5.5)), { kind: weaponId, lumps });
  if (w.bigBoom) window.PVP_VEHICLES?.bigBoom(pos, radius);
  if (opts.damageRemotes !== false) window.PVP_VEHICLES?.blast(pos, radius, weaponId);
  if (opts.skinLook && opts.skinLook.hit === 'hack') { skinHitFX('hack', pos, false); _hackDigits(pos, 34, 7.5, 4, 820, 0.32); }   // a hacker round that bursts (the Hacker Launcher's, or somebody else's Hacker Grenade; your own grenade bursts in explodeGrenade) throws its code
  if(!boom?.gear&&!PVP_BLAST.ready)spawnAbilityAOEFX(pos.clone().setY(0.2), radius, boom ? boom.ring : 0xff7722);
  if (!boom?.sound) playSoundEvent('explosion', { position: pos, volume: 1.1, minGap: 60 });
  // Not through a wall, as with grenades: the chest or the head has to be in the open.
  const reaches = (x, chest, z) => openLine(pos.x, pos.y, pos.z, x, chest, z) || openLine(pos.x, pos.y, pos.z, x, chest + .6, z);
  if (damageRemotes) for (const dest of mapDestructibles) {
    if (dest.mapName !== activeMapName || dest.hp <= 0 || (!dest.structureKind && dest.type !== 'explosive_barrel')) continue;
    const target = dest.colliderRef ? dest.colliderRef.clampPoint(pos,new THREE.Vector3()) : dest.mesh.position.clone().add(new THREE.Vector3(0,.8,0));
    const distance=pos.distanceTo(target);
    if (distance <= radius && mapBlastDamage(pos, target, dest.colliderRef)) {
      damageDestructible(dest,dest.structureKind?getClientWeaponDamage(weaponId)*(.4+.6*(1-distance/radius)):60,{ownerId:myId,weaponId});
    }
  }
  if (damageRemotes && shape && !opts.javelinId) blastHits(weaponId, pos, splashId, { skip: excludePid, shot: `rocket_${myId}_${Date.now()}`, skinId: opts.skinId, clear: (at, mesh) => reaches(mesh.position.x, mesh.position.y + 1, mesh.position.z) });
  else if (damageRemotes) {
    for (const [pid, mesh] of Object.entries(remoteMeshes)) {
      if (pid === excludePid) continue;
      const target = mesh.position.clone();
      if (opts.javelinId) {
        if (!javelinEnemyPosition(pid, mesh, target)) continue;
        const direction = target.clone().sub(pos), distance = direction.length();
        if (distance > radius || distance > .01 && javelinWallDistance(pos, direction.divideScalar(distance), distance) !== Infinity) continue;
        const dummy = TRAINING_DUMMIES.find(d => d.id === pid);
        if (dummy) handleDummyHit(dummy, mesh, { weaponId: splashId }, target);
        else emitHit(pid, opts.javelinId, splashId, target, false, { skinId: opts.skinId });
        spawnHitParticle(target);
        continue;
      }
      target.y += 1.0;
      if (pos.distanceTo(target) <= radius && reaches(target.x, target.y, target.z)) {
        emitHit(pid, `rocket_${myId}_${Date.now()}_${pid}`, splashId, target);
        spawnHitParticle(target);
      }
    }
  }
  if (damagePlayer) {
    const share = shape ? blastShare(weaponId, pos, camera.position.x, playerFeetY(), camera.position.z) : camera.position.distanceTo(pos.clone().setY(camera.position.y)) <= radius ? 1 : 0;
    if (share && reaches(camera.position.x, camera.position.y - .6, camera.position.z)) botHitsMe(opts.by || null, splashId, false, false, undefined, share);
  }
  // Its lumps come down a moment later and go off once more. (Whoever fired it reckons for them as well.)
  for (const l of lumps) inMatch(l.secs * 1000, () => {
    const { r, share } = shape.lumps, near = (x, y, z) => Math.hypot(x - l.x, z - l.z) < r && Math.abs(y - l.y) < 1.6;
    if (damageRemotes) for (const [pid, mesh] of Object.entries(remoteMeshes)) { const { x, y, z } = mesh.position; if (pid === myId || !mesh.visible || players[pid]?.dead || friendlyFireBlocked(pid, myId) || !near(x, y, z)) continue; const damage = Math.round(getClientWeaponDamage(splashId) * share); hurtFoe(pid, mesh, `lump_${myId}_${Date.now()}_${pid}`, splashId, new THREE.Vector3(x, y + 1, z), damage, damage); }
    if (damagePlayer && near(camera.position.x, playerFeetY(), camera.position.z)) botHitsMe(opts.by || null, splashId, false, false, undefined, share);
  });
}
// Relative-motion CCD catches two fast projectiles crossing between frames.
function coneRocketContact(cone, rocket, dt) {
  const start = cone.mesh.position.clone().sub(rocket.mesh.position);
  const motion = cone.dir.clone().multiplyScalar(cone.speed * dt).addScaledVector(rocket.dir, -rocket.speed * dt);
  const radius = Math.max(.12, cone.size || 0) + Math.max(.10, rocket.size || 0);
  const c = start.lengthSq() - radius * radius;
  if (c <= 0) return 0;
  const a = motion.lengthSq(), b = 2 * start.dot(motion), disc = b * b - 4 * a * c;
  if (a < 1e-10 || disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t >= 0 && t <= 1 ? t : null;
}
function interceptConeRockets(dt) {
  const cones = localBullets.filter(b => b.weaponId === 'traffic_cone' && b.isOwn && !b._cull);
  if (!cones.length) return;
  for (const cone of cones) {
    let best = null;
    for (const rocket of localBullets) {
      if (rocket.weaponId !== 'rpg' || rocket._cull) continue;
      const t = coneRocketContact(cone, rocket, dt);
      if (t == null || best && t >= best.t) continue;
      const cp = cone.mesh.position.clone().addScaledVector(cone.dir, cone.speed * dt * t);
      const rp = rocket.mesh.position.clone().addScaledVector(rocket.dir, rocket.speed * dt * t);
      const clear = (a, b) => hasLineOfSight(a.x, a.z, b.x, b.z, a.y, b.y);
      if (!clear(cone.mesh.position, cp) || !clear(rocket.mesh.position, rp) || !clear(cp, rp)) continue;
      best = { rocket, t, pos: rp };
    }
    if (!best) continue;
    const { rocket, pos } = best;
    cone._cull = rocket._cull = true;
    scene.remove(cone.mesh); scene.remove(rocket.mesh);
    if (rocket.botId || !socket.connected) {
      rocketExplode(pos, 'rpg', null, { damageRemotes: rocket.isOwn,
        damagePlayer: !!rocket.botId, by: rocket.botId });
    } else {
      socket.emit('projectileIntercept', { coneId: cone.id, rocketId: rocket.id, rocketOwnerId: rocket.ownerId,
        x: pos.x, y: pos.y, z: pos.z });
    }
  }
}
// 🌩️ STORM BLOOM: every pellet goes off where it lands, in a tiny green and purple burst (radius 0.4 m, twice a paintball's blob). The burst catches whoever the pellet itself
// did not hit, for one pellet's damage. Only the shooter's own pellets hurt; everybody else's just flash.
const STORM_BLOOM_PULSE = { radius: .4, body: .35, color: '#52f29a', color2: '#7b2fd1' };
const _bloomPool = [];
let _bloomBurstTex = null;
function _getBloomBurstTexture() {                                                     // a spiky purple pop with a green heart: drawn solid, so it reads against a white floor
  if (_bloomBurstTex) return _bloomBurstTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const star = (points, outer, inner, fill, turn) => {
    x.beginPath();
    for (let i = 0; i < points * 2; i++) { const r = i % 2 ? inner : outer, a = turn + i * Math.PI / points; x[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
    x.closePath(); x.fillStyle = fill; x.fill();
  };
  star(9, 62, 34, STORM_BLOOM_PULSE.color2, 0);
  star(7, 44, 24, STORM_BLOOM_PULSE.color, .35);
  x.beginPath(); x.arc(64, 64, 13, 0, Math.PI * 2); x.fillStyle = '#e6ffd6'; x.fill();
  _bloomBurstTex = new THREE.CanvasTexture(c);
  return _bloomBurstTex;
}
function pulseStormBloom(bullet, directId, at) {
  const spec = STORM_BLOOM_PULSE;
  if (bullet.burst) return;
  bullet.burst = true;
  const from = at.clone().addScaledVector(bullet.dir, -.05);                            // a hair back off the surface, so the wall it burst on does not hide it from itself
  if (!window.PVP_BATTLE_SIM?.lowEffects) {
    const sprite = _fxSprite(_bloomPool, 60, _getBloomBurstTexture());
    // pulled a little toward the eye, so the floor or body it burst on does not swallow half of it
    sprite.visible = true; sprite.position.copy(from).addScaledVector(camera.position.clone().sub(from).normalize(), spec.radius * .6); sprite.scale.setScalar(.3);
    sprite.material.blending = THREE.NormalBlending; sprite.material.color.setHex(0xffffff); sprite.material.opacity = 1; sprite.material.rotation = Math.random() * Math.PI * 2; sprite.userData.fxAge = 0;
    _muzzleFx.push({ sprite, kind: 'burst', age: 0, life: .45, v: new THREE.Vector3(), size0: .3, size1: spec.radius * 2.2, op: 1 });
  }
  if (!bullet.isOwn || inLobby) return;
  const damage = Math.max(1, Math.round(getClientWeaponDamage('storm_bloom') * falloffMultiplier('storm_bloom', camera.position.distanceTo(at))));
  for (const [id, mesh] of Object.entries(remoteMeshes)) {
    if (id === directId || id === myId || !mesh.visible || players[id]?.dead || friendlyFireBlocked(id,myId)) continue;
    const target = mesh.position.clone();
    const middle = mesh._rig?.hitBodyOff ?? 1.05;
    target.y = Math.max(target.y + .2, Math.min(target.y + middle + .7, from.y));       // the nearest height on their body, feet to head
    if (target.distanceTo(from) > spec.radius + spec.body ||
        !hasLineOfSight(from.x,from.z,target.x,target.z,from.y,target.y)) continue;
    const dummy = TRAINING_DUMMIES.find(d => d.id === id);
    if (dummy) handleDummyHit(dummy,mesh,{weaponId:'storm_bloom',damage},target);
    else emitHit(id,`${bullet.id}_bloom_pulse`,'storm_bloom',target,false,{damageOverride:damage});
  }
}

// 🌵 THORNBURST (the Thorncaster). Each thorn that lands on someone stays in them for 3 s -- drawn, so you can count them. The fourth on the same person, with the other three
// still in, goes off: 40 more (its own hit, weapon 'thorncaster_ab'), the thorns are gone and the count starts again. Direct hits only; only the shooter's own screen keeps count.
const _THORNS = new Map();                                                         // target id -> [{ t, mesh, host }]
let _thornGeo = null, _thornMat = null;
function _thornDrop(rec) { try { rec.host.remove(rec.mesh); } catch (e) {} }
function _thornClear(pid) { const L = _THORNS.get(pid); if (L) for (const r of L) _thornDrop(r); _THORNS.delete(pid); }
function _updateThorns(now) {
  for (const [pid, L] of _THORNS) {
    const dead = players[pid]?.dead || !remoteMeshes[pid];
    for (let i = L.length - 1; i >= 0; i--) if (dead || now - L[i].t > 3000) { _thornDrop(L[i]); L.splice(i, 1); }
    if (!L.length) _THORNS.delete(pid);
  }
}
function _thornHit(pid, tmesh, at, dir) {
  const spec = WEAPONS.find(w => w.id === 'thorncaster')?.thornburst; if (!spec || !tmesh) return;
  const now = Date.now();
  _updateThorns(now);
  const L = _THORNS.get(pid) || []; _THORNS.set(pid, L);
  if (!_thornGeo) { _thornGeo = new THREE.ConeGeometry(0.035, 0.30, 6); _thornMat = new THREE.MeshBasicMaterial({ color: 0xece6b8 }); }
  const mesh = new THREE.Mesh(_thornGeo, _thornMat);                                // stuck in them, pointing the way it went in
  try {
    tmesh.updateWorldMatrix(true, false);
    const local = tmesh.worldToLocal(at.clone()); mesh.position.copy(local);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()), qw = new THREE.Quaternion();
    tmesh.getWorldQuaternion(qw); mesh.quaternion.copy(qw.invert().multiply(q));
    tmesh.add(mesh);
  } catch (e) {}
  L.push({ t: now, mesh, host: tmesh });
  if (L.length < spec.hits) return;
  _thornClear(pid);                                                                // the fourth: all of them go off
  const hp = at.clone();
  for (let k = 0; k < 14; k++) _spawnFinisherSpark(hp, k % 3 ? 0xa6e85a : 0xece6b8, { size: 0.05, life: 420, vel: new THREE.Vector3((Math.random() - 0.5) * 7, Math.random() * 4 + 1, (Math.random() - 0.5) * 7) });
  _gravPop(hp, 1.3, 0xa6e85a, 280);
  playSoundEvent('explosion', { position: hp, volume: 0.35, minGap: 60 });
  flashAbilityName('THORNBURST! +' + spec.bonus);
  const dummy = TRAINING_DUMMIES.find(d => d.id === pid);
  if (dummy) handleDummyHit(dummy, tmesh, { damage: spec.bonus, headshot: false, falloff: 1, headMiss: null, weaponId: 'thorncaster_ab' }, hp);
  else emitHit(pid, `thornburst_${myId}_${now}_${pid}`, 'thorncaster_ab', hp, false, {});
}
// 🌀 The Gravity Cannon's spheres. A sphere in flight drags what is near it toward itself -- you, if it is somebody else's (each player moves only themselves), and the bots of whoever
// fired it -- but only a drag: it adds a little speed toward the sphere, capped well under a run, and you steer, aim and shoot throughout. It goes off on a surface or at the end of its range.
const GRAV_PULL_CAP = 5;      // (was 9: the pull was far too strong; a sphere now only nudges you, a little under a walk)
function _gravPull(b, dt) {
  const G = b._grav, p = b.mesh.position;
  if (!b.isOwn && !isDead && !pilotedVehicle && !inLobby && !(b.ownerId && friendlyFireBlocked(myId, b.ownerId))) {
    const dx = p.x - camera.position.x, dy = p.y - camera.position.y, dz = p.z - camera.position.z, d3 = Math.sqrt(dx * dx + dy * dy + dz * dz), hd = Math.hypot(dx, dz);
    if (d3 < G.pullR && hd > 0.2) {
      const acc = 20 * (1 - d3 / G.pullR), before = Math.hypot(_extVel.x, _extVel.z);
      _extVel.x += dx / hd * acc * dt; _extVel.z += dz / hd * acc * dt;
      const sp = Math.hypot(_extVel.x, _extVel.z), cap = Math.max(before, GRAV_PULL_CAP);
      if (sp > cap) { _extVel.x *= cap / sp; _extVel.z *= cap / sp; }
      window._blastCarry = false;
    }
  }
  if (b.isOwn) for (const bot of gameBots) {
    if (bot.dead || friendlyFireBlocked(bot.id, myId)) continue;
    const dx = p.x - bot.x, dz = p.z - bot.z, d = Math.hypot(dx, dz);
    if (d > G.pullR || d < 0.3 || Math.abs(p.y - 1.0) > G.pullR) continue;
    const acc = 60 * (1 - d / G.pullR);      // (was 138, capped at 16: bots were dragged about three times as hard as a player, and far too hard)
    bot.kbVX = Math.max(-7, Math.min(7, (bot.kbVX || 0) + dx / d * acc * dt));
    bot.kbVZ = Math.max(-7, Math.min(7, (bot.kbVZ || 0) + dz / d * acc * dt));
  }
}
const _GRAV_FX = [], _GRAV_POP_GEO = new THREE.SphereGeometry(1, 14, 10);
function _gravPop(pos, r, color, ms) {
  const m = new THREE.Mesh(_GRAV_POP_GEO, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.copy(pos); m.scale.setScalar(0.2); scene.add(m);
  _GRAV_FX.push({ m, born: Date.now(), ms, r });
}
function _updateGravFx(now) {
  for (let i = _GRAV_FX.length - 1; i >= 0; i--) {
    const f = _GRAV_FX[i], u = (now - f.born) / f.ms;
    if (u >= 1) { scene.remove(f.m); f.m.material.dispose(); _GRAV_FX.splice(i, 1); continue; }
    f.m.scale.setScalar(Math.max(0.05, f.r * (1 - Math.pow(1 - u, 2)))); f.m.material.opacity = 0.55 * (1 - u);
  }
}
function _gravBoom(b, pos) {                                                       // a sphere goes off: everybody sees it, only the one who fired it hurts anyone
  const G = projectileWeaponSpec(b.weaponId)?.gravSphere; if (!G) return;
  window.PVP_TROWEL?.blast(pos, G.boomR);
  _gravPop(pos, G.boomR, 0xa77bff, 420); _gravPop(pos, G.boomR * 0.45, 0xf1eaff, 240);
  spawnAbilityAOEFX(pos.clone().setY(0.2), G.boomR, 0xa77bff);
  playSoundEvent('explosion', { position: pos, volume: 0.6, minGap: 40 });
  if (!b.isOwn) return;
  for (const [pid, mesh] of Object.entries(remoteMeshes)) {
    if (!mesh.visible || players[pid]?.dead || (mesh._ragdoll && !players[pid]?.dead)) continue;
    const at = mesh.position.clone(); at.y += 1.0 * (mesh._bodyScale || 1);
    if (pos.distanceTo(at) > G.boomR || !hasLineOfSight(pos.x, pos.z, at.x, at.z, pos.y, at.y)) continue;
    const had = !!(b._pierced && b._pierced.has(pid));                             // already hit by this sphere: only what tops it up to the explosion's 20
    const dummy = TRAINING_DUMMIES.find(d => d.id === pid);
    if (dummy) handleDummyHit(dummy, mesh, { damage: had ? G.topup : G.boom, headshot: false, falloff: 1, headMiss: null, weaponId: b.weaponId }, at.clone());
    else emitHit(pid, `${b.id}_boom_${pid}`, had ? 'gravity_cannon_c1' : 'gravity_cannon_splash', at, false, {});
    spawnHitParticle(at);
  }
}
// ⚡ The Energy Rifle's afterglow: behind the bolt a thick ribbon of light is laid down and stays for afterTrailMs (0.8 s), shrinking and fading as it goes. It is cut in
// short capsules, one per frame, from where the bolt was to where it is; a rebound ends one run and starts another at the wall.
const _TRAIL = { segs: [], sets: new Map(), glowGeo: new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), coreGeo: new THREE.CylinderGeometry(1, 1, 1, 8, 1, true) };
const _TRAIL_MAX = 220;
function _trailInit(color) {                                    // the ten fade steps for a colour (made once for each)
  let L = _TRAIL.sets.get(color); if (L) return L;
  L = [];
  for (let i = 0; i < 10; i++) {
    const k = 1 - i / 10, f = Math.pow(k, 1.4);
    L.push({
      glow: _energyGlow(color, 0.85 * f),
      core: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: f, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }),
    });
  }
  _TRAIL.sets.set(color, L);
  return L;
}
const _TRAIL_Y = new THREE.Vector3(0, 1, 0), _TRAIL_D = new THREE.Vector3();
function _trailSeg(b, a, c) {
  const spec = projectileWeaponSpec(b.weaponId); if (!spec || !spec.afterTrailMs) return;
  const dx = c.x - a.x, dy = c.y - a.y, dz = c.z - a.z, len = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (len < 0.02) return;
  const L = _trailInit(spec.bulletColor || 0x00e5ff), k = spec.trailScale || 1;
  const group = new THREE.Group();
  const glow = new THREE.Mesh(_TRAIL.glowGeo, L[0].glow), core = new THREE.Mesh(_TRAIL.coreGeo, L[0].core);
  group.add(glow); group.add(core);
  group.position.set((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
  group.quaternion.setFromUnitVectors(_TRAIL_Y, _TRAIL_D.set(dx / len, dy / len, dz / len));
  group.scale.set(1, len * 1.15, 1);                                               // (a little overlap, so a turn does not leave a gap)
  glow.scale.set(0.62 * k, 1, 0.62 * k); core.scale.set(0.14 * k, 1, 0.14 * k);
  scene.add(group);
  _TRAIL.segs.push({ group, glow, core, born: Date.now(), ms: spec.afterTrailMs, L, k });
  if (_TRAIL.segs.length > _TRAIL_MAX) { const old = _TRAIL.segs.shift(); scene.remove(old.group); }
}
function _updateTrails(now) {
  const segs = _TRAIL.segs;
  for (let i = segs.length - 1; i >= 0; i--) {
    const s = segs[i], u = (now - s.born) / s.ms;
    if (u >= 1) { scene.remove(s.group); segs.splice(i, 1); continue; }
    const lv = s.L[Math.max(0, Math.min(9, Math.floor(u * 10)))];
    s.glow.material = lv.glow; s.core.material = lv.core;
    const r = (1 - 0.7 * u) * s.k;                                                 // it thins as it fades
    s.glow.scale.set(0.62 * r, 1, 0.62 * r); s.core.scale.set(0.14 * r, 1, 0.14 * r);
  }
}
// ⚡ The Energy Rifle's bolt is wide: whoever is within its radius of the path it swept this frame takes the hit, once per pass (a rebound starts a new pass),
// unless a wall stands between. The bolt itself flies on, through them.
function _beamSweep(b, x0, y0, z0, wallPt) {
  const R = b._beamR; if (!R) return;
  const end = wallPt || _bpos;
  const sx = end.x - x0, sy = end.y - y0, sz = end.z - z0, L2 = sx * sx + sy * sy + sz * sz;
  if (!b._beamHit) b._beamHit = new Set();
  for (const [pid, mesh] of Object.entries(remoteMeshes)) {
    if (b._beamHit.has(pid) || !mesh.visible || players[pid]?.dead || (mesh._ragdoll && !players[pid]?.dead)) continue;
    const cx = mesh.position.x, cz = mesh.position.z, cy = mesh.position.y + 1.0 * (mesh._bodyScale || 1);
    const t = L2 > 1e-6 ? Math.max(0, Math.min(1, ((cx - x0) * sx + (cy - y0) * sy + (cz - z0) * sz) / L2)) : 0;
    const qx = x0 + t * sx, qy = y0 + t * sy, qz = z0 + t * sz;
    const dx = qx - cx, dy = qy - cy, dz = qz - cz;
    if (dx * dx + dy * dy + dz * dz > R * R) continue;
    if (!hasLineOfSight(qx, qz, cx, cz, qy, cy)) continue;                         // a wall between the bolt and the body
    b._beamHit.add(pid);
    const at = new THREE.Vector3(cx, cy, cz);
    spawnHitParticle(at);
    const dummy = TRAINING_DUMMIES.find(d => d.id === pid);
    if (dummy) handleDummyHit(dummy, mesh, { damage: Math.round(getClientWeaponDamage(b.weaponId)), headshot: false, falloff: 1, headMiss: null, weaponId: b.weaponId }, at.clone());
    else emitHit(pid, `${b.id}_${b._beamN || 0}_${pid}`, b.weaponId, at, false, {});
  }
}
function _beamBounce(b, normal, pt, spec) {
  if (b._trailP) { _trailSeg(b, b._trailP, pt); b._trailP = null; }                  // the run ends at the wall
  const dn = b.dir.x * normal.x + b.dir.y * normal.y + b.dir.z * normal.z;
  b.dir.x -= 2 * dn * normal.x; b.dir.y -= 2 * dn * normal.y; b.dir.z -= 2 * dn * normal.z;
  b.dir.normalize();
  b.mesh.position.copy(pt).addScaledVector(b.dir, 0.15);
  if (b.mesh._alignToDir) b.mesh.quaternion.setFromUnitVectors(_BEAM_Y, b.dir);
  b.speed *= spec.bounce.speedMult || 1;
  b._beamHit = null; b._beamN = (b._beamN || 0) + 1;                                 // a rebound is a fresh pass
}
const _BEAM_Y = new THREE.Vector3(0, 1, 0);
// 🌀 RIFT (Riftmaker, E): a thrown core opens a dome where it lands. Its owner heals inside it, and any shot of theirs that passes through it hits harder.
// Everybody's client opens the same dome from the same throw; healing and the extra damage are worked out only on the owner's.
const _rifts = [], _riftA = new THREE.Vector3(), _riftB = new THREE.Vector3();
let _riftParts = null;
function _riftSpec() { return WEAPONS.find(w => w.id === 'riftmaker').rift; }
function _riftShared() {
  if (_riftParts) return _riftParts;
  const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });   // (not additive: that washes out on a bright map)
  return _riftParts = {
    dome: new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), ring: new THREE.TorusGeometry(1, 0.035, 6, 48), floor: new THREE.CircleGeometry(1, 40),
    mote: new THREE.OctahedronGeometry(0.045), shell: glow(0x8a2ff0, 0.2), edge: glow(0xb347ff, 0.95), pool: glow(0x7a22e0, 0.3), spark: glow(0xc77bff, 0.9),
  };
}
function openRift(pos, owner) {
  const spec = _riftSpec(), P = _riftShared(), mesh = new THREE.Group(), motes = [], now = Date.now();
  mesh.add(new THREE.Mesh(P.dome, P.shell));
  const ring = new THREE.Mesh(P.ring, P.edge); ring.rotation.x = Math.PI / 2; ring.position.y = 0.012; mesh.add(ring);
  const pool = new THREE.Mesh(P.floor, P.pool); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.008; mesh.add(pool);
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(P.mote, P.spark); m.scale.setScalar(1 / spec.radius); motes.push(m); mesh.add(m); }
  mesh.position.copy(pos); scene.add(mesh);
  for (const r of _rifts) if (r.owner === owner) r.until = 0;                     // one rift each: a new one closes the old
  _rifts.push({ owner, pos: pos.clone(), born: now, until: now + spec.ms, mesh, motes, map: activeMapName, epoch: matchEpoch, nextHeal: now + spec.healEvery });
  playSoundEvent('blink', { position: pos, volume: 0.9, minGap: 0 });
}
function clearRifts() { for (const r of _rifts) scene.remove(r.mesh); _rifts.length = 0; }
function _updateRifts(now) {
  if (!_rifts.length) return;
  const spec = _riftSpec();
  for (let i = _rifts.length - 1; i >= 0; i--) {
    const r = _rifts[i];
    if (now >= r.until || r.map !== activeMapName || r.epoch !== matchEpoch) { scene.remove(r.mesh); _rifts.splice(i, 1); continue; }
    r.mesh.scale.setScalar(Math.max(0.01, spec.radius * Math.min(1, (now - r.born) / 220, (r.until - now) / 400)));
    r.motes.forEach((m, k) => {
      const t = (now * 0.00042 + k / r.motes.length) % 1, a = k * 2.4 + now * 0.0016, d = Math.cos(t * 1.35) * 0.9;
      m.position.set(Math.cos(a) * d, t * 0.85, Math.sin(a) * d); m.rotation.y = a;
    });
    // the owner, standing in it, heals
    if (r.owner !== myId || now < r.nextHeal || isDead) continue;
    r.nextHeal = now + spec.healEvery;
    const feet = camera.position.y - PLAYER_EYE_HEIGHT, me = players[myId];
    if (!me || Math.hypot(camera.position.x - r.pos.x, camera.position.z - r.pos.z) > spec.radius || feet < r.pos.y - 0.6 || feet > r.pos.y + spec.radius) continue;
    const gain = Math.max(0, Math.min(spec.heal, Math.round(matchMaxHp() - me.hp)));
    if (gain > 0) { socket.emit('healSelf', { amount: gain }); me.hp += gain; updateHealthHUD(me.hp); }
  }
}
// One frame of a bolt from `from` to where it is now: if that crossed its owner's rift (or started inside it), it hits harder from here on.
function _riftStep(b, from) {
  const spec = _riftSpec(), owner = b.isOwn ? myId : b.ownerId, to = b.mesh.position, seg = _riftB.copy(to).sub(from), len2 = seg.lengthSq() || 1e-9;
  for (const r of _rifts) {
    if (r.owner !== owner) continue;
    const t = Math.max(0, Math.min(1, _riftA.copy(r.pos).sub(from).dot(seg) / len2));
    _riftA.copy(from).addScaledVector(seg, t);
    if (_riftA.y < r.pos.y - 0.3 || _riftA.distanceTo(r.pos) > spec.radius) continue;
    b._boosted = true; b._pierceScale = (b._pierceScale || 1) * spec.damage; b.mesh.scale.multiplyScalar(1.5);
    return;
  }
}
// E on the Riftmaker: lob the core, like a Hellfire core.
function spawnRiftCore(origin, dir, ownerId) {
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(.13, 1), new THREE.MeshBasicMaterial({ color: 0xf0d0ff }));
  mesh.add(new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 8), new THREE.MeshBasicMaterial({ color: 0x8a3ae8, transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending })));
  mesh.position.copy(origin); scene.add(mesh);
  activeGrenades.push({ mesh, id: `rift_core_${ownerId}_${Date.now()}`, ownerId, isOwn: ownerId === myId, isSupport: true,
    itemRef: { id: 'rift_core', damage: 0 }, velX: dir.x * 26, velY: dir.y * 26, velZ: dir.z * 26,
    gravMult: 1, explodeOnImpact: true, maxBounces: 0, bounceCount: 0, explodeAt: Date.now() + 2500 });
}
function throwRiftCore() {
  const origin = _abilityMuzzleOrigin(new THREE.Vector3(0, -.08, -.42));
  const dir = new THREE.Vector3(0, .12, -1).applyQuaternion(camera.quaternion).normalize();
  cancelInspect(); spawnRiftCore(origin, dir, myId);
  socket.emit('riftCore', { x: origin.x, y: origin.y, z: origin.z, dx: dir.x, dy: dir.y, dz: dir.z });
  playSoundEvent('air_burst', { volume: .9, minGap: 0 }); kickWeaponVisual(currentWeapon, 1.1);
}
socket.on('riftCore', data => {
  if (data.ownerId !== myId) spawnRiftCore(new THREE.Vector3(data.x, data.y, data.z), new THREE.Vector3(data.dx, data.dy, data.dz), data.ownerId);
});
// 〰️ A WAVE (Resonator): a curved front that widens as it travels; what it can hit widens with it.
function _buildWaveShot(color, r) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: color || 0x53ffd8, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (const [rad, z, tube] of [[1, 0, 0.07], [0.68, 0.22, 0.045], [0.36, 0.38, 0.03]]) { const m = new THREE.Mesh(new THREE.TorusGeometry(rad, tube, 5, 22), mat); m.position.z = z; g.add(m); }
  g._waveMat = mat; g._alignToDir = false; g.scale.setScalar(r || 0.25);
  return g;
}
const _WAVE_Z = new THREE.Vector3(0, 0, 1);
function _waveStep(b, spec, now) {
  if (b._waveR0 === undefined) b._waveR0 = b.size || 0.25;
  const u = Math.min(1, (now - b.createdAt) / (b._flightMs || 850));
  b.size = b._waveR0 + (spec.grow - b._waveR0) * u;
  b.mesh.scale.setScalar(b.size);
  b.mesh.quaternion.setFromUnitVectors(_WAVE_Z, b.dir);
  if (b.mesh._waveMat) b.mesh._waveMat.opacity = 0.8 * (b._pierceScale || 1) * (1 - u * 0.6);
}
// 👥 AFTERIMAGE: the same shot again a moment later.
function _queueEcho(origin, dir, id, isOwn, speed, color, size, weaponId, opts, ms) {
  const from = origin.clone(), way = dir.clone(), epoch = matchEpoch, map = activeMapName;
  setTimeout(() => {
    if (matchEpoch !== epoch || activeMapName !== map) return;
    spawnLocalBullet(from, way, `${id}_echo`, isOwn, speed, 0x4d6bff, size * 1.35, weaponId, { ...opts, _echoScale: projectileWeaponSpec(weaponId)?.echo?.dmgMult || 1 });
    playWeaponSound(weaponId, { remote: true, position: from, volume: 0.55 });
  }, ms);
}
function updateBullets(dt) {
  const now = Date.now();
  _updateTrails(now); _updateGravFx(now); _updateThorns(now); _updateRifts(now); _hwachaTick();
  _updateSprays(dt);
  _updateApexTrails(dt);
  _updateLegendEmbers(dt);
  interceptConeRockets(dt);
  for (let i = localBullets.length-1; i>=0; i--) {
    const b = localBullets[i];
    const removeBullet = () => {
      scene.remove(b.mesh);
      localBullets.splice(i, 1);
    };
    // What kind of round this is: looked up once, on its first frame.
    const spec = b._spec || (b._spec = projectileWeaponSpec(b.weaponId) || {});
    if (b._booms === undefined) b._booms = EXPLOSIVE_KINDS.has(projectileKind(b.weaponId, WEAPONS.find(w => w.id === b.weaponId)));
    if (b._wave === undefined) { b._wave = spec.wave || null; b._grav = spec.gravSphere || null; b._ice = spec.iceBall || null; b._cork = spec.corkscrew || null; b._beamR = spec.beamRadius || 0; }
    const maxAge = spec.linger?.ms || b._flightMs || spec.flightMs || (b.weaponId === 'frag' ? 3500 : b.ballLightning ? 4200 : 1800);
    if (b._cull) { removeBullet(); continue; }
    if (now - b.createdAt > maxAge) {
      if (b.isPaintBomb) triggerPaintExplosion(b.mesh.position.clone(), b);
      if (b._ice) iceBursts(b, b.mesh.position.clone());
      removeBullet(); continue;
    }
    if (b.rest) continue;        // a pellet lying where it landed: nothing left to simulate
    // Save start position for swept (CCD) hit detection
    const px0 = b.mesh.position.x, py0 = b.mesh.position.y, pz0 = b.mesh.position.z;
    if (spec.afterTrailMs) { const tp = _bulletPrevTrail.set(px0, py0, pz0); if (b._trailP) _trailSeg(b, b._trailP, tp); (b._trailP || (b._trailP = new THREE.Vector3())).copy(tp); }
    // Projectiles that fall. Apply before moving so the swept collision segment
    // includes this frame's drop instead of letting arcing shots skim through
    // the floor for one frame.
    if ((b._arc ?? spec.arcShot) && !b.isPaintBomb) {
      if (b._arcG === undefined) b._arcG = spec.arcGravity ?? 1;   // a weapon can fall slower than the rest
      b.dir.y -= (BULLET_GRAVITY * b._arcG / Math.max(20, b.speed)) * dt;
      if (spec.id === 'boombow' && b.mesh._alignToDir) {
        b.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.dir.clone().normalize());
      }
    }
    if (b._cork) _corkStep(b, dt); else b.mesh.position.addScaledVector(b.dir, b.speed * dt);   // (the Corkscrew goes round its line instead of along it)
    if (b.mesh._negative) PVP_NEGATIVE.flies(b, _bulletPrevTrail.set(px0, py0, pz0), b.mesh.position);
    if (!b.isOwn && b.mesh.visible && !b._lingerMs) { const past = _trailWay.subVectors(b.mesh.position, camera.position).dot(b.dir); if (past > 0 && _trailWay.lengthSq() - past * past < .16) b.mesh.visible = false; }      // it went by your ear: from that close its tail would fill the screen
    if (b.mesh._growTrail) b.mesh._growTrail.scale.y = 0.08 + 0.92 * Math.min(1, (now - b.createdAt) / 90);
    if (b.mesh._donutTrail) _emitDonutTrail(b.mesh._donutTrail.tint, b.mesh._donutTrail.r, _bulletPrevTrail.set(px0, py0, pz0), b.mesh.position);
    if (b.mesh._flare) flareFlies(b.mesh, now, _bulletPrevTrail.set(px0, py0, pz0), b.mesh.position);
    if (b.mesh._bloodTrail) _emitBloodTrail(b.mesh._bloodTrail.tint, b.mesh._bloodTrail.r, _bulletPrevTrail.set(px0, py0, pz0), b.mesh.position);
    // Grenades, blobs and shards tumble; tracers and rockets hold their line.
    if (b.mesh._spin) {
      b.mesh.rotation.x += b.mesh._spin.x * dt;
      b.mesh.rotation.y += b.mesh._spin.y * dt;
      b.mesh.rotation.z += b.mesh._spin.z * dt;
    }
    if (_rifts.length && !b._boosted) _riftStep(b, _bulletPrevTrail.set(px0, py0, pz0));
    if (b.isOwn && _hwachas.size) _hwachaShot(_bulletPrevTrail.set(px0, py0, pz0), b.mesh.position);
    if (b._wave) _waveStep(b, b._wave, now);
    _bpos.copy(b.mesh.position);
    if (b._grav) _gravPull(b, dt);                                                      // (the Gravity Cannon: it drags what is near it)
    if (b._ice) iceFlies(b, _bulletPrevTrail.set(px0, py0, pz0));                       // (a ball of ice: cold comes off it, cold.js)
    if (b.visualOnly) {
      if(b.mesh._apexTrail)_emitApexTrail(_bulletPrevTrail.set(px0,py0,pz0),_bpos);
      continue;
    }

    if (b.ballLightning) {
      const pulseDue = !b._nextAuraAt || now >= b._nextAuraAt;
      const auraR = b.auraRadius || 3;
      if (pulseDue) {
        b._nextAuraAt = now + (b.auraCooldown || 1000);
        spawnAbilityAOEFX(_bpos.clone(), auraR, 0x9fe8ff);
        playSoundEvent('emp_zap', { position: _bpos, volume: 0.45, minGap: 180 });
      }
      if (b.isOwn) {
        if (!b._auraHits) b._auraHits = {};
        for (const [pid, mesh] of Object.entries(remoteMeshes)) {
          if (!mesh.visible || players[pid]?.dead || friendlyFireBlocked(pid, myId)) continue;
          const target = mesh.position.clone().setY(mesh.position.y + 1.0);
          if (_bpos.distanceTo(target) > auraR) continue;
          if ((b._auraHits[pid] || 0) > now) continue;
          b._auraHits[pid] = now + (b.auraCooldown || 1000);
          emitHit(pid, `${b.id}_aura_${now}_${pid}`, 'storm_bloom_aura', target, false);
          _applyRootToTarget(pid, b.auraRootMs || 1000, 0x9fe8ff);
        }
      } else if (!isDead && _bpos.distanceTo(camera.position) <= auraR && (!b._nextPlayerAuraAt || now >= b._nextPlayerAuraAt)) {
        b._nextPlayerAuraAt = now + (b.auraCooldown || 1000);
        playerRootedUntil = Math.max(playerRootedUntil, now + (b.auraRootMs || 1000));
        applyBotDamageToPlayer('storm_bloom_aura', null);
        spawnAbilityAOEFX(camera.position.clone().setY(camera.position.y - 0.5), 1.0, 0x9fe8ff);
      }
    }

    // ── Wall collision (swept ray vs all wall AABBs) ─────────────────────
    let wallHitPt = null;
    let wallHitCollider = null;
    let wallHitT = Infinity;
    const wallHitNormal = new THREE.Vector3(0, 1, 0);
    b._wallEntryT = Infinity;
    if (!b.isPaintBomb) {
      const tDx = _bpos.x - px0, tDy = _bpos.y - py0, tDz = _bpos.z - pz0;
      const travelDist = Math.sqrt(tDx*tDx + tDy*tDy + tDz*tDz);
      if (travelDist > 0.001) {
        _bulletPrev.set(px0, py0, pz0);
        _bulletRayDir.set(tDx / travelDist, tDy / travelDist, tDz / travelDist);
        _bulletRay.set(_bulletPrev, _bulletRayDir);
        let wallHit = false;
        for (const box of wallsAlong(px0, pz0, _bpos.x, _bpos.z)) {
          if (_bulletRay.intersectBox(box, _wallHitPt)) {
            // intersectBox gives closest entry; accept if within travel distance
            const hitDistSq = _wallHitPt.distanceToSquared(_bulletPrev);
            if (hitDistSq <= (travelDist + 0.1) * (travelDist + 0.1) || gatecrasherPiercesWalls(b.weaponId) && box.containsPoint(_bulletPrev)) {
              const hitT = Math.sqrt(hitDistSq) / travelDist;
              if (gatecrasherPiercesWalls(b.weaponId)) {
                b._wallEntryT = Math.min(b._wallEntryT, box.containsPoint(_bulletPrev) ? 0 : hitT);
                continue;
              }
              if (hitT < wallHitT) {
                wallHitT = hitT;
                wallHitPt = _wallHitPt.clone();
                wallHitCollider = box;
                wallHitNormal.copy(boxFaceNormal(box, wallHitPt));
                wallHit = true;
              }
            }
          }
        }
        // ── The ground is a wall ──────────────────────────────────────
        // It had no collider of any kind, so every round that missed simply
        // flew through the floor and out of the level, silently. Folding it
        // into the same wallHitPt the boxes use means marks, bounces and
        // explosions all come out of one path instead of three.
        { const hT = terrainHit(px0, py0, pz0, _bpos.x, _bpos.y, _bpos.z);       // and so is a hillside
          if (hT <= 1 && hT < wallHitT) {
            wallHitT = hT; wallHitCollider = null; wallHit = true;
            wallHitPt = new THREE.Vector3(px0 + tDx * hT, py0 + tDy * hT, pz0 + tDz * hT);
            const T = MAP_TERRAIN[activeMapName];
            wallHitNormal.set(T(wallHitPt.x - 1, wallHitPt.z) - T(wallHitPt.x + 1, wallHitPt.z), 2, T(wallHitPt.x, wallHitPt.z - 1) - T(wallHitPt.x, wallHitPt.z + 1)).normalize();
          } }
        if (tDy < 0 && py0 > GROUND_PLANE_Y) {
          const gT = (py0 - GROUND_PLANE_Y) / (py0 - _bpos.y);
          if (gT >= 0 && gT <= 1 && gT < wallHitT && floorExistsAt(px0 + tDx * gT, pz0 + tDz * gT)) {
            wallHitT = gT;
            wallHitCollider = null;
            wallHitPt = new THREE.Vector3(px0 + tDx * gT, GROUND_PLANE_Y, pz0 + tDz * gT);
            wallHitNormal.set(0, 1, 0);
            wallHit = true;
          }
        }
        // ── A bot's bullet against your own hitbox ────────────────────
        // Bot fire used to be decided by a dice roll at the trigger while this
        // bullet flew past as decoration -- so a shot you had plainly dodged
        // still took health off you. The bullet is the hit now. Tested as three
        // spheres down your middle, dropped as you crouch, the same way your own
        // shots are tested against everyone else.
        if(!b.isOwn&&window.PVP_FIELD_UTILITIES?.hitBullet(b,px0,py0,pz0,tDx,tDy,tDz,wallHitT)){removeBullet();continue;}
        if (!b.isOwn && b.botId && !isDead && b.botTeam === 'enemy') {
          const curEye = window._crouchEye || 1.65;
          const feetY = camera.position.y - curEye;
          const crouch = Math.max(0, Math.min(1, (1.65 - curEye) / (1.65 - 0.70)));
          const px = camera.position.x, pz = camera.position.z;
          // head, chest, pelvis — each sinks as you go down
          const spheres = [
            { y: feetY + (1.62 - crouch * 0.74), r: 0.26, head: true },
            { y: feetY + (1.16 - crouch * 0.52), r: 0.40, head: false },
            { y: feetY + (0.62 - crouch * 0.28), r: 0.36, head: false },
          ];
          let bestT = Infinity, wasHead = false;
          let closestT = 0, closestD2 = Infinity;
          for (const sp of spheres) {
            // closest approach of this frame's travel to the sphere centre
            let t = travelDist > 0.0001
              ? ((px - px0) * tDx + (sp.y - py0) * tDy + (pz - pz0) * tDz) / (travelDist * travelDist)
              : 0;
            t = Math.max(0, Math.min(1, t));
            const cx = px0 + tDx * t - px, cy = py0 + tDy * t - sp.y, cz = pz0 + tDz * t - pz;
            const d2 = cx * cx + cy * cy + cz * cz;
            if (d2 < closestD2) { closestD2 = d2; closestT = t; }
            if (d2 < sp.r * sp.r && t < bestT) { bestT = t; wasHead = sp.head; }
          }
          if (bestT < Infinity && bestT <= wallHitT) {
            const at = new THREE.Vector3(px0 + tDx * bestT, py0 + tDy * bestT, pz0 + tDz * bestT);
            if(b.mesh._apexTrail)_emitApexTrail(_bulletPrevTrail.set(px0,py0,pz0),at);
            roundBursts(b, at);
            // Shields and parry are judged HERE, when the round actually
            // arrives, so raising one mid-flight genuinely saves you.
            const piercesDefense = weaponPiercesDefenses(b.weaponId);
            if ((!isShielded() || holdingReflectKatana()) && (piercesDefense || !isRiotShieldBlocking())) {
              const _mp = meleeAbilityBuff?.type;
              if ((holdingReflectKatana() || !piercesDefense && _mp === 'deflect') && !b._booms) {
                flashHitIndicator('guard');
                triggerDeflectImpact(at);
                const damage = Math.round(getClientWeaponDamage(b.weaponId) * (b.preciseHeadshot && wasHead ? headshotMultFor(b.weaponId) : 1) * projectileWallDamageScale(b,bestT));
                reflectDamageToShooter(b.botId, b.weaponId, b.id, damage);
              } else if (piercesDefense || _mp !== 'parry') {
                applyDotToPlayer(b.weaponId, b.botId);
                // wasHead is known here, but bot damage is not scaled by
                // location yet, so it is deliberately not passed as if it were.
                botHitsMe(b.botId, b.weaponId, !!b.preciseHeadshot && wasHead, projectileWallDamageScale(b, bestT) < 1);
              } else flashHitIndicator('guard');
            } else if (!isShielded() && !piercesDefense && isRiotShieldBlocking()) {
              depleteRiotShield(CLIENT_WEAPON_DAMAGE[b.weaponId] || 25);
            }
            if (b.bossOwner && b._booms) {
              // The direct hit already dealt damage; keep the real explosion
              // without charging the same player for a second splash hit.
              rocketExplode(at, b.weaponId, null, { damageRemotes: false, damagePlayer: false });
            }
            removeBullet();
            continue;
          }
          if (closestD2 < 1.35 * 1.35 && closestT <= wallHitT) {
            registerNearMiss(new THREE.Vector3(px0 + tDx * closestT, py0 + tDy * closestT, pz0 + tDz * closestT), b.speed);
          }
        }
        suppressionPass(b,px0,py0,pz0,tDx,tDy,tDz,wallHitT);
        if (!b.isOwn && b._ice && iceTouches(b)) { iceBursts(b, _bpos.clone()); removeBullet(); continue; }
        if (wallHit && !b.isOwn) {
          if (b._ice) { iceBursts(b, wallHitPt.clone().addScaledVector(wallHitNormal, .3), wallHitNormal.clone()); removeBullet(); continue; }
          if (b._grav && !b.botId) { _gravBoom(b, wallHitPt.clone().addScaledVector(wallHitNormal, 0.3)); removeBullet(); continue; }   // somebody else's sphere: you see it go off
          if (b._beamR && !b.botId) {                                              // somebody else's Energy Rifle: it rebounds on your screen too
            if (spec.bounce && (b.bouncesLeft == null ? spec.bounce.maxBounces : b.bouncesLeft) > 0) {
              if (b.bouncesLeft == null) b.bouncesLeft = spec.bounce.maxBounces;
              b.bouncesLeft--;
              spawnHitParticle(wallHitPt);
              _beamBounce(b, wallHitNormal, wallHitPt, spec);
              continue;
            }
          }
          if(b.mesh._apexTrail)_emitApexTrail(_bulletPrevTrail.set(px0,py0,pz0),wallHitPt);
          if (b.skinLook && b.skinLook.hit && wallHitPt.distanceToSquared(camera.position) < 3600) skinHitFX(b.skinLook.hit, wallHitPt.clone(), false, wallHitNormal, b);   // their Hacker rounds puff on the wall too (close enough to see)
          roundBursts(b, wallHitPt);
          if (b.weaponId === 'flare' && !b.botId) flareLands(b, wallHitPt.clone().addScaledVector(wallHitNormal, .3));              // somebody else's: you see what burns you
          if (b._booms) {
            rocketExplode(wallHitPt.clone().addScaledVector(wallHitNormal, .25), b.weaponId, null, { damageRemotes: false, damagePlayer: !!b.botId, skinLook: b.skinLook, by: b.botId });      // (a real player's burst is dealt by whoever shot it)
          } else {
            spawnImpactMark(wallHitPt, wallHitNormal, b);
          }
          const sling = b.weaponId==='slingshot' ? spec : null;
          if (sling?.bounce && b.speed >= (sling.linger?.restSpeed ?? 14) && (b.bouncesLeft ?? sling.bounce.maxBounces)>0) {
            b.bouncesLeft=(b.bouncesLeft ?? sling.bounce.maxBounces)-1;
            bounceSlingshot(b,wallHitNormal,wallHitCollider,wallHitPt);
            continue;
          }
          removeBullet();
          continue;
        }
      }
    }

    // Paint bomb: gravity + ground impact
    if (b.isPaintBomb) {
      b.dir.y -= 9.8 * dt; // arc gravity
      if (_bpos.y < 0.25) {
        triggerPaintExplosion(_bpos.clone(), b);
        removeBullet(); continue;
      }
    }

    if (b.isOwn) {
      // Segment vector for this frame's bullet travel
      const sx = _bpos.x - px0, sy = _bpos.y - py0, sz = _bpos.z - pz0;
      const segLenSq = sx*sx + sy*sy + sz*sz;
      let bestHit = null;
      // A bullet has its own physical size — it doesn't need to reach the
      // target's center to land, just close enough that the two spheres
      // touch. Padding the target radius by the bullet's radius is the
      // standard way to test sphere-vs-sphere with a point-vs-sphere check.
      const bulletR = b.size || 0;
      if (b._beamR) _beamSweep(b, px0, py0, pz0, wallHitPt);                       // a wide bolt: everyone near its path, not whoever it touches

      for (const [pid, mesh] of Object.entries(remoteMeshes)) {
        if (b._beamR) break;
        if (b._pierced && b._pierced.has(pid)) continue;                     // a round that has already gone through this one does not hit it twice
        if (b._ice && friendlyFireBlocked(pid, myId)) continue;               // (a ball of ice goes past your own side: it would go off in their faces)
        if (mesh._ragdoll && !players[pid]?.dead) {
          const hit = window.PVP_RAGDOLL?.hit(mesh, new THREE.Vector3(px0,py0,pz0), _bpos, bulletR);
          if (hit && (!bestHit || hit.t < bestHit.t)) bestHit = { pid, mesh, ...hit };
          continue;
        }
        if (!mesh.visible) continue;           // skip dead/hidden entities
        if (players[pid]?.dead) continue;      // skip server-confirmed dead
        // ── Swept sphere-segment test (CCD) ──────────────────────────────
        // Returns t ∈ [0,1] of closest approach on segment to sphere center,
        // then tests distance. Falls back to point-test if bullet didn't move.
        // 🛹 Both heights are published every frame by animateCharacterMesh from
        // the pose it just applied, so the spheres sit where the body is drawn.
        // The fallbacks are the old standing numbers, for a mesh that has not
        // been animated yet.
        const _rg = mesh._rig;
        const bsc = mesh._bodyScale || 1;     // 🛡️ the juggernaut's spheres are as big as he is
        const hm = mesh._hitMul || 1;
        const headR = 0.28 * bsc * hm + bulletR, bodyR = 0.65 * bsc * hm + bulletR;
        const headOff = ((_rg && _rg.hitHeadOff !== undefined) ? _rg.hitHeadOff : 1.65) * bsc;
        const bodyOff = ((_rg && _rg.hitBodyOff !== undefined) ? _rg.hitBodyOff : 1.0) * bsc;
        const headZ = (_rg?.hitHeadZ || 0) * bsc, bodyZ = (_rg?.hitBodyZ || 0) * bsc;
        const hx = mesh.position.x+Math.sin(mesh.rotation.y)*headZ, hz = mesh.position.z+Math.cos(mesh.rotation.y)*headZ;
        const bx = mesh.position.x+Math.sin(mesh.rotation.y)*bodyZ, bz = mesh.position.z+Math.cos(mesh.rotation.y)*bodyZ;

        // Where along this frame's flight (0 to 1) the round goes INTO a sphere, not where it passes closest to its middle: for a giant (the
        // Warden) those are metres apart, and a wall between them must not win over a hit that happened first. `off`: how far it passed from the middle.
        const into = (x, y, z, r) => {
          const t = segLenSq > 0.0001 ? Math.max(0, Math.min(1, ((x - px0) * sx + (y - py0) * sy + (z - pz0) * sz) / segLenSq)) : 1;
          const dx = px0 + t * sx - x, dy = py0 + t * sy - y, dz = pz0 + t * sz - z, d2 = dx * dx + dy * dy + dz * dz;
          return d2 < r * r ? { t: segLenSq > 0.0001 ? Math.max(0, t - Math.sqrt(r * r - d2) / Math.sqrt(segLenSq)) : 1, off: Math.sqrt(d2) } : null;
        };
        const head = into(hx, mesh.position.y + headOff, hz, headR), hit = head || into(bx, mesh.position.y + bodyOff, bz, bodyR);
        if (hit && (!bestHit || hit.t < bestHit.t))
          bestHit = { pid, mesh, t: hit.t, pos: new THREE.Vector3(px0 + hit.t * sx, py0 + hit.t * sy, pz0 + hit.t * sz), headshot: !!head, miss: head ? head.off : null };
      }

      if(window.PVP_FIELD_UTILITIES?.hitBullet(b,px0,py0,pz0,sx,sy,sz,Math.min(wallHitT,bestHit?.t??1))){removeBullet();continue;}
      if (wallHitPt && (!bestHit || wallHitT <= bestHit.t)) {
        if (b._ice) { iceBursts(b, wallHitPt.clone().addScaledVector(wallHitNormal, .3), wallHitNormal.clone()); removeBullet(); continue; }
        if (b.isOwn && wallHitCollider?._vehicle) window.PVP_VEHICLES?.struck(wallHitCollider, b, wallHitPt);
        if(b.mesh._apexTrail)_emitApexTrail(_bulletPrevTrail.set(px0,py0,pz0),wallHitPt);
        if (b.weaponId==='harpoon_gun') window.PVP_TETHER_WEAPONS?.latch(b,wallHitPt);
        if (wallHitCollider?._brick) window.PVP_TROWEL?.hit(wallHitCollider, b, wallHitPt);
        roundBursts(b, wallHitPt);
        // a Riftmaker bolt that meets a wall before it has opened its rift opens it just short of the wall
        if (b._grav) { _gravBoom(b, wallHitPt.clone().addScaledVector(wallHitNormal, 0.3)); removeBullet(); continue; }   // (a Gravity Cannon sphere goes off on a surface)
        if(b.weaponId==='swap_gun'){
          if(b.isOwn&&window.PVP_SWAP_PORTALS?.place(wallHitPt,wallHitNormal,b.dir))paradoxEngineEvent('portal',b.skinLook?.skinId);
          removeBullet();continue;
        }
        if (!b._booms)
          spawnImpactMark(wallHitPt, wallHitNormal, b);
        if (b.skinLook && b.skinLook.hit) skinHitFX(b.skinLook.hit, wallHitPt.clone(), false, wallHitNormal, b);
        if (b.plantsSpear) landThrownSpear(b, wallHitPt, wallHitNormal);                      // it stays where it struck
        // ── Check if a destructible (glass, light, reactor) was hit ──
        const destDmg = getClientWeaponDamage(b.weaponId) || 25;
        for (const dest of mapDestructibles) {
          if (dest.mapName !== activeMapName) continue;
          if (!dest.mesh || dest.hp <= 0 || !b.isOwn) continue;
          const dpos = new THREE.Vector3();
          dest.mesh.getWorldPosition(dpos);
          if (dest.structureKind ? (dest.hitColliders || [dest.colliderRef]).includes(wallHitCollider) : dest.colliderRef ? dest.colliderRef.clone().expandByScalar(0.08).containsPoint(wallHitPt) : dpos.distanceTo(wallHitPt) < (dest.type === 'reactor' ? 4 : dest.type === 'glass' ? 6 : 1.5)) {
            damageDestructible(dest, destDmg, { ownerId: myId, weaponId:b.weaponId });
            break;
          }
        }
        // Firework Launcher: leave a burn zone where it lands
        if (b.weaponId === 'firework_launcher') {
          spawnBurnZone(wallHitPt, 3, 3, 10000);
        }
        if (b.weaponId === 'flare' || b.weaponId === 'signal_pistol') flareLands(b, wallHitPt.clone().addScaledVector(wallHitNormal, .3));      // (off the wall: from inside it a fire reaches nobody)
        // 🚀💣 Rockets AND grenades detonate on terrain impact. Keyed off the
        // projectile kind rather than two hardcoded ids, so every launcher in
        // the roster explodes instead of only the two rockets.
        if (b._booms || adminExplosiveShot(b)) {
          rocketExplode(wallHitPt.clone().addScaledVector(wallHitNormal, .25), adminBoomId(b), null, { damagePlayer: false, skinLook: b.skinLook });      // (off the wall: this side of it is what it reaches)
          removeBullet(); continue;
        }
        // Bouncing weapons (prism, pulse disc, pinball): reflect off wall and speed up
        if (spec.bounce && (b.bouncesLeft == null ? spec.bounce.maxBounces : b.bouncesLeft) > 0) {
          // Initialize bounces remaining
          if (b.bouncesLeft == null) b.bouncesLeft = spec.bounce.maxBounces;
          b.bouncesLeft--;
          if (b._wave) { b._pierceScale = (b._pierceScale || 1) * b._wave.keep; b._pierced = null; }   // weaker off every wall, and it may catch somebody again
          if (b._beamR) { b._beamHit = null; b._beamN = (b._beamN || 0) + 1; if (b._trailP) { _trailSeg(b, b._trailP, wallHitPt); b._trailP = null; } }   // (the Energy Rifle: a rebound is a fresh pass, and the trail turns with it)
          // Reflect off the surface that was actually hit: d' = d - 2(d.n)n.
          // This used to re-walk wallColliders to find the box and flip either X
          // or Z, whichever face was nearer. That could not bounce off the FLOOR
          // at all — the ground is a plane test, not a box, so the search found
          // nothing and the pellet carried straight on through its own bounce —
          // and a shot into the top of a crate flipped sideways instead of up.
          // The normal is already worked out when the hit is found.
          if (b.weaponId==='slingshot') bounceSlingshot(b,wallHitNormal,wallHitCollider,wallHitPt);
          else {
            const dn=b.dir.dot(wallHitNormal);
            b.dir.addScaledVector(wallHitNormal,-2*dn).normalize();
            b.mesh.position.copy(wallHitPt).addScaledVector(b.dir,.15);
            b.speed *= spec.bounce.speedMult || 1.2;
          if (b._beamR && b.mesh._alignToDir) b.mesh.quaternion.setFromUnitVectors(_BEAM_Y, b.dir);
          }
          // Out of energy on a floor or ledge: it stops and lies there until it expires.
          if (spec.linger && wallHitNormal.y > 0.5 && b.speed < (spec.linger.restSpeed || 14)) {
            b.rest = true; b.speed = 0;
            b.mesh.position.copy(wallHitPt).addScaledVector(wallHitNormal, 0.04);
            const cap = spec.linger.maxResting || 120;
            let resting = 0;
            for (const o of localBullets) if (o.rest && !o._cull) resting++;
            if (resting > cap) {              // keep the floor from filling up: the oldest ones go first
              for (const o of localBullets) if (o.rest && !o._cull) { o._cull = true; if (--resting <= cap) break; }
            }
            continue;
          }
          // Reset spawn position for max-range checks (so each bounce gets its full range)
          b.spawnX = b.mesh.position.x; b.spawnY = b.mesh.position.y; b.spawnZ = b.mesh.position.z;
          continue; // keep the bullet alive
        }
        if (b.weaponId === 'storm_bloom') pulseStormBloom(b, null, wallHitPt);
        removeBullet();
        continue;
      }

      // Secondary 2D LOS check: catches bullets that arced OVER short walls (e.g. flamethrower's vertical spread)
      if (bestHit && !gatecrasherPiercesWalls(b.weaponId) && !hasLineOfSight(px0, pz0, bestHit.pos.x, bestHit.pos.z, py0, bestHit.pos.y)) {
        // There's a wall between the bullet origin and the target in 2D — reject the hit
        if (b._wave) continue;                                                // (a wide wave rolls on past somebody tucked round a corner)
        if (b._ice) { iceBursts(b, new THREE.Vector3(px0, py0, pz0)); removeBullet(); continue; }
        roundBursts(b, _bpos);
        removeBullet();
        continue;
      }

      if (bestHit) {
        if (b._ice) { iceBursts(b, bestHit.pos, null, bestHit.pid); removeBullet(); continue; }
        if (b._wave) bestHit.headshot = false;
        if(b.mesh._apexTrail)_emitApexTrail(_bulletPrevTrail.set(px0,py0,pz0),bestHit.pos);
        _bpos.copy(bestHit.pos); // use actual contact point
        if (b.weaponId==='swap_gun') { window.PVP_TETHER_WEAPONS?.swap(b,bestHit);removeBullet();continue; }
        if (b.weaponId==='harpoon_gun') window.PVP_TETHER_WEAPONS?.latch(b,bestHit.pos,bestHit.pid);
        const dummy = TRAINING_DUMMIES.find(d => d.id === bestHit.pid);
        if (dummy) {
          if (b.isPaintBomb) triggerPaintExplosion(_bpos.clone(), b);
          else {
            const baseDmg = getClientWeaponDamage(b.weaponId);
            // The range's dummies take what a player would: the same falloff, and they are graded the same.
            const dFall = falloffMultiplier(b.weaponId, camera.position.distanceTo(_bpos));
            const dmg = Math.round((bestHit.headshot ? baseDmg * headshotMultFor(b.weaponId) : baseDmg) * dFall * projectileWallDamageScale(b, bestHit.t) * (b._pierceScale || 1) * (b._echoScale || 1));
            handleDummyHit(dummy, bestHit.mesh, { damage: dmg, headshot: bestHit.headshot, falloff: dFall, headMiss: bestHit.miss, weaponId: b.weaponId }, _bpos.clone());
          }
        } else if (b.isPaintBomb) {
          triggerPaintExplosion(_bpos.clone(), b);
        } else {
          emitHit(bestHit.pid, b.id, b.weaponId || currentWeapon.id, _bpos.clone(), bestHit.headshot, {
            headMiss: bestHit.miss,
            wallPenetrated: projectileWallDamageScale(b, bestHit.t) < 1, damageScale: b._echoScale ? (b._pierceScale || 1) * b._echoScale : b._pierceScale,
            skinId: b.skinLook?.finisher ? b.skinLook.skinId : undefined,
            shotTags: b.shotTags,
            ricochet: b.bouncesLeft != null && b.bouncesLeft < (spec.bounce?.maxBounces || 0),
            pierced: (b._pierceN || 0) > 0,
            shotDistance: Math.hypot(_bpos.x-b.spawnX, _bpos.y-b.spawnY, _bpos.z-b.spawnZ),
          });
          applyDotOnHit(b.weaponId || currentWeapon.id, bestHit.pid);
        }
        if (b.weaponId === 'storm_bloom') pulseStormBloom(b,bestHit.pid,_bpos);
        if (b.weaponId === 'thorncaster') _thornHit(bestHit.pid, bestHit.mesh, _bpos, b.dir);                // (THORNBURST: the thorn stays in them, and the fourth sets them all off)
        if (b.skinLook && b.skinLook.hit) skinHitFX(b.skinLook.hit, _bpos.clone(), true, null, b);                  // the skin's own hit: the Hacker Pistol's flash and code
        // Firework Launcher: also spawn burn zone on direct hit
        if (b.weaponId === 'firework_launcher') {
          spawnBurnZone(_bpos.clone(), 3, 3, 10000);
        }
        // 🚀💣 Direct target took the main hit; splash everyone else nearby.
        if (b._booms || adminExplosiveShot(b)) {
          // an admin's explosive round blasts the one it hit as well (a real launcher's direct hit already did its damage)
          rocketExplode(_bpos.clone(), adminBoomId(b), b._booms ? bestHit.pid : null, { damagePlayer: false, skinLook: b.skinLook });
        }
        if (b.plantsSpear) landThrownSpear(b, bestHit.mesh.position, null);                   // it drops and stands at their feet
        // 🎯 Piercing rounds (sniper rifles, the SG-8's pellets): the round goes on through, and whoever it meets next takes a share of the damage
        { const PR = b._pr !== undefined ? b._pr : (b._pr = WEAPONS.find(w => w.id === b.weaponId)?.pierce || null);
          if (PR && !b.isPaintBomb && !b.plantsSpear && (b._pierceN || 0) < PR.extra) {
            (b._pierced || (b._pierced = new Set())).add(bestHit.pid); b._pierceN = (b._pierceN || 0) + 1; b._pierceScale = (b._pierceScale || 1) * PR.keep;
            spawnHitParticle(_bpos);
            b.mesh.position.copy(bestHit.pos).addScaledVector(b.dir, 0.02);           // carry on from the body it went through: the rest of this frame's flight (a sniper round covers dozens of metres a frame) is flown again, so whoever stands behind is found
            continue;
          } }
        removeBullet();
        roundBursts(b, _bpos);
        continue;
      }
    }
    if (Number.isFinite(b._wallEntryT)) b.wallPenetrated = true;
    if(b.mesh._apexTrail)_emitApexTrail(_bulletPrevTrail.set(px0,py0,pz0),_bpos);
    // Short-range weapons (Arc Torrent): cull bullet past maxRange
    if (b.maxRange) {
      const dx = _bpos.x - b.spawnX, dy = _bpos.y - b.spawnY, dz = _bpos.z - b.spawnZ;
      if (dx*dx + dy*dy + dz*dz > b.maxRange * b.maxRange) {
        if (b._grav) _gravBoom(b, b.mesh.position.clone());                           // a sphere at the end of its range goes off
        if (b._ice) iceBursts(b, b.mesh.position.clone());
        removeBullet(); continue;
      }
    }
    // Gone when it has gone a long way past the map, up into the sky, or under the floor -- and the floor only
    // counts where there is one: past the edge of a void map a round keeps going down. (This was a flat 50 m box
    // round the origin, so every shot on a bigger map vanished halfway to where it was going.)
    {
      const mb = getMapBoundsRect(), lim = 150;
      const under = floorExistsAt(_bpos.x, _bpos.z) ? 0 : -150;
      if (Math.abs(_bpos.x) > mb.halfX + lim || Math.abs(_bpos.z) > mb.halfZ + lim || _bpos.y < under || _bpos.y > (MAP_TERRAIN[activeMapName] ? 1100 : 220)) {
        if (b.isPaintBomb) triggerPaintExplosion(_bpos.clone(), b);
        removeBullet();
      }
    }
  }
}

// ── New support items ─────────────────────────────────────────────────────
function applyAdrenaline(item) {
  adrenalineUntil = Date.now() + (item.buffDur || 5000);
  showAnnouncement('ADRENALINE', `${(item.speedBuff||1.6).toFixed(1)}× speed · faster reload`, '#ee2244', 1400);
  flashScreen('rgba(255,40,80,0.18)', 240);
}
// ── Destructible map objects (glass, lights, reactors) ───────────────────
function damageDestructible(dest, dmg, opts = {}) {
  if (!Number.isFinite(dmg) || dmg<=0) return;
  if (dest.hp <= 0) return;
  if (dest.structureKind) {
    if (!opts.remote && socket?.connected) {
      socket.emit('mapStructureHit',{mapName:dest.mapName,structureId:dest.structureId,
        round:match?.round || 1,damage:dmg,weaponId:opts.weaponId || 'explosive_barrel'});
    } else setMapStructureHP(dest,dest.hp-dmg);
    return;
  }
  dest.hp = Math.max(0, dest.hp - dmg);
  // Show damage number above the object
  const dpos = new THREE.Vector3();
  dest.mesh.getWorldPosition(dpos);
  dpos.y += dest.type === 'reactor' ? 8 : 1;
  showDamageNumber(dpos, dmg, false);
  if (dest.hp <= 0) {
    // Visual destruction: hide mesh, remove collider
    dest.mesh.visible = false;
    if (dest.colliderRef && wallColliders.includes(dest.colliderRef)) {
      const idx = wallColliders.indexOf(dest.colliderRef);
      if (idx >= 0) wallColliders.splice(idx, 1);
    }
    // Particle burst at the object's position
    spawnHitParticle(dpos.clone().setY(dpos.y - 0.5));
    if (dest.propId && !opts.remote && socket?.connected) socket.emit('mapPropDestroyed', { mapName: dest.mapName, propId: dest.propId });
    if (dest.onDestroy) dest.onDestroy(opts);
    if (dest.type === 'glass') showAnnouncement('GLASS BROKEN', '', '#88ccee', 700);
    if (dest.type === 'airport_light') showAnnouncement('LIGHT OUT', `${Math.round(airportLightLevel * 100)}% brightness`, '#888888', 700);
    if (dest.type === 'reactor') showAnnouncement('REACTOR DESTROYED', '12 m AOE explosion!', '#ffaa22', 2400);
    if (dest.type === 'explosive_barrel') showAnnouncement('BARREL BOOM', '7 m AOE explosion!', '#ff7722', 1400);
  }
}

// ── 🪖 ADMIN utility implementations ──────────────────────────────────────
// ── Vehicle piloting (BR arena: jeeps + helicopters) ─────────────────────
let pilotedVehicle = null;   // what you drive or fly: one of public/vehicles.js (it has .vv), or the admin's gunship
function exitVehicle() {
  if (!pilotedVehicle) return;
  if (pilotedVehicle.vv) { window.PVP_VEHICLES.leave(); return; }
  if (pilotedVehicle.type === 'gunship') dismissGunship(pilotedVehicle);
  pilotedVehicle.pilotedBy = null;
  pilotedVehicle = null;
}
function updateVehiclePiloting(dt) {
  if (!pilotedVehicle) return;
  window._mobileJump = false; // a JUMP tap flies the helicopter up; it must not leave a jump queued for later
  const v = pilotedVehicle;
  if (v.vv) { window.PVP_VEHICLES.drive(v, dt); return; }
  if (v.type === 'gunship') { updateGunship(v, dt); return; }
}
function fireVehicleGun() {
  if (!pilotedVehicle) return;
  const v = pilotedVehicle;
  if (v.vv) { window.PVP_VEHICLES.fire(); return; }
  if (v.type === 'gunship') { v.trigger = true; return; }     // held, not clicked: updateGunship does the firing
}

