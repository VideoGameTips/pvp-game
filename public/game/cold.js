// ── 🧊 COLD: what the Freeze Ray and the Cyroclasm do ───────────────────────────────────────────────
// Both throw a ball of ice, slow enough to be walked away from. It goes off on whatever it meets, or at the end of its way, and reaches everybody round it who is not behind something.
// `iceBall` of a weapon (weapons.js, SPECIAL_PROJECTILE_SPECS in bullets.js) says what it does to them:
//   radius  how far it reaches, in metres      splash  what those are hit by whom it did not strike itself (left out: the same)
//   cold    how much of it goes into them: at 100 they freeze. It leaves them again, 20 a second
//   freeze  for how many ms                    slow    for how many ms they are slow       ground  for how many ms the ground there stays icy: whoever walks on it is slow
//   near    whoever it flies past that close is slow for a moment
// Frozen: a block of ice. You cannot walk, shoot or use anything, and everything but the Freeze Ray hits you half as hard again. Tapping JUMP breaks it sooner. Then nobody can freeze you for 5 seconds.
// The server counts the cold and says who is frozen (COLD in server.js, the same numbers). It is counted here too, so that whoever threw the ball sees the ice at once and not when the word has gone round.
// Each player slows down only themselves; bots are slowed by whoever sees them hit. What it all looks like: ice.js.
const ICE = { thaws: 20, immune: 5000, tap: 230, least: 1100 };      // tap: ms that one press of JUMP takes off; least: nobody is out sooner
const chilled = new Map();                       // everybody but you: id -> { cold, at, slow, until, immune, cracks }
const icyGround = [], iceGone = new Map();       // iceGone: other players' balls that went off on this screen, by their id
let frozenFrom = 0, frozenUntil = 0, frozenTaps = 0, _iceTapAt = 0, _frostMuch = 0, _frozeNow = 0;
const iceHolds = () => frozenUntil > 0;
const helpless = () => !!window.PVP_RAGDOLL?.controlling || iceHolds();         // you lie on the ground, or stand in the ice: nothing you press does anything
const coldIn = (c, now) => Math.max(0, c.cold - (now - c.at) * ICE.thaws / 1000);
const iceFloor = p => Math.max(-1000, getGroundEyeY(p.x, p.z, p.y + PLAYER_EYE_HEIGHT) - PLAYER_EYE_HEIGHT);
function chillOf(id) { let c = chilled.get(id); if (!c) chilled.set(id, c = { cold: 0, at: 0, slow: 0, until: 0, immune: 0, cracks: 0 }); return c; }

// ── the ball ──
// `more`: what else its bullet is told (iceDamage: another damage than the weapon's own).
function throwIce(origin, dir, weaponId, more = {}) {
  const w = projectileWeaponSpec(weaponId), id = `local_${myId}_${Date.now()}_ice`;
  socket.emit('shoot', { x: origin.x, y: origin.y, z: origin.z, dx: dir.x, dy: dir.y, dz: dir.z, weapon: weaponId, projectileId: id });
  playWeaponSound(weaponId, { baseWeapon: w }); spawnLocalBullet(origin, dir, id, true, w.bulletSpeed, w.bulletColor, w.bulletSize, weaponId, more);
}
function fireFreezeRay(item) {
  const model = supportModels[selectedSupportIdx], origin = camera.position.clone(), dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  model?._cryoShot?.(); if (model?._flash) model._flash.getWorldPosition(origin); aimFromMuzzle(origin, dir); throwIce(origin, dir, 'frost_blaster');
}
// Cryo Dump: what is left in the magazine, all in one ball
function doCyroclasmLaser(w) {
  const pool = weaponAmmo[currentWeaponIdx]; if (!pool || pool.ammo <= 0 || reloading) { abilityCDs[w.id] = 0; dryFire(); return; }
  const damage = Math.max(20, Math.min(200, pool.ammo * 20)); pool.ammo = ammo = 0; updateAmmoHUD();
  const origin = _abilityMuzzleOrigin(new THREE.Vector3(0, -.05, -.55)), dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  aimFromMuzzle(origin, dir); kickWeaponVisual(w, 2.4); throwIce(origin, dir, 'cyroclasm_laser', { iceDamage: damage });
  setTimeout(() => { if (!reloading && pool.reserve > 0 && currentWeapon?.id === 'cyroclasm') startReload(); }, 160);
}
// Every frame of its way: cold comes off it.
function iceFlies(b, from) {
  const to = b.mesh.position, I = b._ice, now = Date.now(); if (window.PVP_BATTLE_SIM?.active) return; window.PVP_ICE?.flies(b.mesh, from, to, b.size, iceFloor(to));
  if (!I.near || b.visualOnly || now < (b._nearAt || 0)) return; b._nearAt = now + 120;
  if (!b.isOwn && !isDead && !pilotedVehicle && !friendlyFireBlocked(myId, b.ownerId) && to.distanceTo(camera.position) < I.near) chillPlayer(700);
  if (b.isOwn || b.botId) for (const bot of gameBots) if (bot.id !== b.ownerId && !bot.dead && !friendlyFireBlocked(bot.id, b.ownerId) && Math.hypot(bot.x - to.x, (bot.y || 0) + 1 - to.y, bot.z - to.z) < I.near) iceSlows(bot, 700);
}
// Somebody else's ball: who threw it decides whom it hits, but it does not fly through people on this screen until the word is here.
function iceTouches(b) {
  const at = b.mesh.position, near = .7 + b.size, meets = (x, y, z) => Math.hypot(x - at.x, z - at.z) < near && Math.abs(y - at.y) < near + .35;
  if (!b.botId && !isDead && !friendlyFireBlocked(myId, b.ownerId) && meets(camera.position.x, camera.position.y - .6, camera.position.z)) return true;
  for (const id in remoteMeshes) { const m = remoteMeshes[id]; if (id !== b.ownerId && m.visible && !players[id]?.dead && !friendlyFireBlocked(id, b.ownerId) && meets(m.position.x, m.position.y + (m._bodyScale || 1), m.position.z)) return true; }
  return false;
}
// It goes off at `at`, just off the wall or floor with this normal, or in the air. struck: whom it ran into.
function iceBursts(b, at, normal = null, struck = null) {
  const spec = projectileWeaponSpec(b.weaponId), I = spec.iceBall, floor = iceFloor(at); if (b.visualOnly) return;
  if (!b.isOwn && !b.botId) { iceGone.set(b.id, { b, at }); if (iceGone.size > 40) iceGone.delete(iceGone.keys().next().value); }
  if (window.PVP_BATTLE_SIM?.active) { _gravPop(at, I.radius, 0xbfeaff, 380); return; }      // (the simulator does the sums itself, and draws little)
  iceGoesOff(b, at, normal, I, floor);
  if (b.isOwn) {
    socket.emit('iceBurst', { id: b.id, x: at.x, y: at.y, z: at.z, n: normal ? [normal.x, normal.y, normal.z] : undefined });
    window.PVP_VEHICLES?.blast(at, I.radius, b.weaponId); damageStructuresInBlast(at, b.weaponId, I.radius);
    for (const [pid, mesh] of Object.entries(remoteMeshes)) {
      if (!mayStrike(pid, mesh) || resolveBot(pid)?.dead) continue;
      const k = mesh._bodyScale || 1, chest = mesh.position.clone(); chest.y += k;
      if (pid !== struck && !(at.distanceTo(chest) <= I.radius + (k - 1) * .5 && (openLine(at.x, at.y, at.z, chest.x, chest.y, chest.z) || openLine(at.x, at.y, at.z, chest.x, chest.y + .6 * k, chest.z)))) continue;
      const id = pid === struck || !I.splash ? b.weaponId : I.splash; hurtFoe(pid, mesh, `${b.id}#${pid}`, id, chest, getClientWeaponDamage(id), b.iceDamage);
    }
  } else if (b.botId && b.botTeam === 'enemy' && !isDead && !pilotedVehicle) {
    const me = camera.position, chest = me.y - .6; if (struck !== myId && !(Math.hypot(me.x - at.x, chest - at.y, me.z - at.z) <= I.radius && (openLine(at.x, at.y, at.z, me.x, chest, me.z) || openLine(at.x, at.y, at.z, me.x, me.y, me.z)))) return;
    const hp = players[myId]?.hp; botHitsMe(b.botId, struck === myId || !I.splash ? b.weaponId : I.splash, false); if (players[myId]?.hp < hp) chillPlayer(I.slow);
  }
}
// ...what everybody sees and hears of it, the ice it leaves on the ground, and any fire there goes out
function iceGoesOff(b, at, normal, I, floor) {
  window.PVP_ICE?.burst(at, I.radius, { floor, normal, lasts: I.ground }); playSoundEvent('ice_burst', { position: at, volume: .55 + I.radius * .09, pitch: 1.25 - I.radius * .05, minGap: 45 });
  const high = at.y - floor; smokeClouds.push({ x: at.x, z: at.z, r: I.radius, until: Date.now() + 400 }); if (!(high < I.radius) || !b.ownerId) return;
  icyGround.push({ x: at.x, y: floor, z: at.z, r: Math.sqrt(I.radius ** 2 - high ** 2) * .95, until: Date.now() + I.ground, by: b.ownerId, epoch: matchEpoch }); if (icyGround.length > 40) icyGround.shift();
}
socket.on('iceBurst', d => {
  if (!d || inLobby || ![d.x, d.y, d.z].every(Number.isFinite)) return;
  const at = new THREE.Vector3(d.x, d.y, d.z), normal = Array.isArray(d.n) && d.n.length === 3 && d.n.every(Number.isFinite) ? new THREE.Vector3(...d.n) : null, b = localBullets.find(x => x.id === d.id && !x._cull), was = iceGone.get(d.id);
  if (b) { b._cull = true; b.mesh.visible = false; iceBursts(b, at, normal); }
  else if (was && was.at.distanceTo(at) > 2.5) iceBursts(was.b, at, normal);      // (here it went off somewhere else)
});

// ── on others ──
function iceSlows(bot, ms) { const now = Date.now(), c = chillOf(bot.id); bot._chillUntil = Math.max(bot._chillUntil || 0, now + ms); c.slow = Math.max(c.slow, now + ms); }
function iceHits(id, weaponId) {
  const I = projectileWeaponSpec(weaponId)?.iceBall, now = Date.now(), bot = resolveBot(id); if (!I || id === myId || players[id]?.dead) return;
  const c = chillOf(id); if (now < c.until) return;
  c.cold = Math.min(100, coldIn(c, now) + I.cold); c.at = now; c.slow = Math.max(c.slow, now + I.slow); if (bot && !bot.dead) bot._chillUntil = Math.max(bot._chillUntil || 0, now + I.slow);
  if (c.cold >= 100 && now >= c.immune) freezeBody(id, I.freeze);
}
function freezeBody(id, ms) {
  const mesh = remoteMeshes[id], bot = resolveBot(id), now = Date.now(), c = chillOf(id), known = now < c.until;
  if (bot?.boss) { Object.assign(c, { cold: 95, at: now, slow: now + ms, immune: now + ms + ICE.immune }); return; }      // (no ice holds a boss: it gets cold, and is hit half as hard again all the same)
  c.until = Math.max(c.until, now + ms); c.immune = c.until + ICE.immune; c.cold = 0;
  if (bot && !bot.dead) { bot._stunUntil = Math.max(bot._stunUntil || 0, c.until); bot._rootUntil = Math.max(bot._rootUntil || 0, c.until); bot._chillUntil = c.until + 900; bot.kbVX = bot.kbVZ = 0; }
  if (known || !mesh?.visible) return;
  window.PVP_ICE?.on(mesh, 1); playSoundEvent('ice_freeze', { position: mesh.position.clone(), volume: 1, minGap: 70 });
}
function breakIce(id, early = false) {
  const mesh = remoteMeshes[id], c = chilled.get(id), bot = resolveBot(id), now = Date.now(); if (!c?.until) return; c.until = 0;
  if (early && bot) bot._stunUntil = bot._rootUntil = now; if (!mesh) return;
  window.PVP_ICE?.off(mesh, early ? .5 : .15); playSoundEvent('freeze_shatter', { position: mesh.position.clone(), volume: .8, minGap: 60 });
}
// Something hard meets the ice somebody stands in.
function iceIsHit(id, at = null) {
  if (id === myId) { if (iceHolds()) { window.PVP_ICE?.meCracks(.55); playSoundEvent('ice_crack', { volume: 1, minGap: 60 }); } return; }
  const mesh = remoteMeshes[id]; if (mesh) window.PVP_ICE?.crack(mesh, at || mesh.position.clone().setY(mesh.position.y + 1.1), .22);
}
socket.on('frozen', d => {
  if (!d || inLobby || !(d.ms > 0)) return; const ms = Math.min(5000, d.ms);
  if (d.targetId === myId) { freezeMe(ms); return; }
  freezeBody(d.targetId, ms); if (d.shooterId !== myId || _frozeNow++) return;
  setTimeout(() => { const n = _frozeNow; _frozeNow = 0; showAnnouncement(I18N.t('FROZEN') + (n > 1 ? ' ×' + n : ''), 'Hit it hard: +50% damage', '#bdf3ff', 900); }, 90);      // (one ball, one line)
});
socket.on('thawed', d => { if (d && d.targetId !== myId) breakIce(d.targetId, true); });

// ── on you ──
function freezeMe(ms) {
  if (isDead || pilotedVehicle || iceHolds() || adminCheats.godMode && currentUser?.isAdmin) return; const now = Date.now(); frozenFrom = now; frozenUntil = now + ms; frozenTaps = 0;
  shooting = false; lowerSights(); _grappleRide = null; window._slideUntil = 0; window.PVP_ICE?.me(1); playSoundEvent('ice_freeze', { volume: 1.1, minGap: 0 });
}
function tapIce() {                              // JUMP while you stand in the ice
  const now = Date.now(); if (now - _iceTapAt < 60) return; _iceTapAt = now; frozenTaps++; frozenUntil = Math.max(frozenFrom + ICE.least, frozenUntil - ICE.tap);
  window.PVP_ICE?.meCracks(Math.min(1, frozenTaps * .13)); playSoundEvent('ice_crack', { volume: .75, pitch: .9 + Math.random() * .35, minGap: 0 }); _slamShakeT = .16; _slamShakeAmp = .006;
}
function freeMe(quiet = false) {
  if (!iceHolds()) return; frozenUntil = 0; window.PVP_ICE?.meFree(); document.getElementById('ice-free')?.remove(); document.body.classList.remove('iced'); if (quiet) return;
  if (frozenTaps) socket.emit('iceBreak'); chillPlayer(900); playSoundEvent('freeze_shatter', { volume: .9, minGap: 0 });
}
function iceNotice(now) {
  let box = document.getElementById('ice-free');
  if (!box) { box = document.createElement('div'); box.id = 'ice-free'; for (const name of ['b', 'span', 'kbd', 'i']) box.append(document.createElement(name)); const [title, does, key] = box.children; title.textContent = 'FROZEN'; does.textContent = 'Keep tapping to break the ice'; key.textContent = isTouchUI() ? 'JUMP' : 'SPACE'; document.body.appendChild(box); }
  box.lastChild.style.width = Math.max(0, frozenUntil - now) / 3000 * 100 + '%'; box.classList.toggle('tap', now - _iceTapAt < 90); document.body.classList.add('iced');
}

eachFrame('cold', () => {
  const now = Date.now(), ice = window.PVP_ICE; if (ice && !inLobby && (SUPPORT_ITEMS[selectedSupportIdx]?.id === 'freeze_ray' || WEAPONS[selectedPrimaryIdx]?.id === 'cyroclasm')) ice.ready();
  for (const [id, c] of chilled) {
    const mesh = remoteMeshes[id], fell = !mesh || !!players[id]?.dead;
    if (c.until) {
      if (fell) { c.until = c.cold = c.slow = 0; if (mesh) playSoundEvent('freeze_shatter', { position: mesh.position.clone(), volume: 1.1, minGap: 60 }); }      // (what was on it, ice.js breaks when the body falls)
      else if (now >= c.until) breakIce(id);
      else if (c.until - now < 650 && now > c.cracks) { c.cracks = now + 200; ice?.crack(mesh, null, .3); playSoundEvent('ice_crack', { position: mesh.position.clone(), volume: .45, minGap: 120 }); }
      continue;
    }
    const cold = fell ? 0 : coldIn(c, now), slow = !fell && now < c.slow; if (mesh) ice?.on(mesh, Math.max(cold / 105, slow ? .34 : 0));
    if (!cold && !slow && now > c.immune) chilled.delete(id);
  }
  for (let i = icyGround.length - 1; i >= 0; i--) {
    const g = icyGround[i], on = (x, y, z) => Math.hypot(x - g.x, z - g.z) < g.r && Math.abs(y - g.y) < 1.2 && openLine(g.x, g.y + .5, g.z, x, y + .5, z);      // (not through a wall)
    if (now > g.until || g.epoch !== matchEpoch) { icyGround.splice(i, 1); continue; }
    if (g.by !== myId && !isDead && !pilotedVehicle && !friendlyFireBlocked(myId, g.by) && on(camera.position.x, camera.position.y - (window._crouchEye || PLAYER_EYE_HEIGHT), camera.position.z)) chillPlayer(300);
    for (const bot of gameBots) if (bot.id !== g.by && !bot.dead && !friendlyFireBlocked(bot.id, g.by) && on(bot.x, bot.y || 0, bot.z)) iceSlows(bot, 300);
  }
  if (iceHolds()) { if (isDead || inLobby || !gameStarted) freeMe(true); else if (now >= frozenUntil) freeMe(); else { shooting = false; iceNotice(now); if (frozenUntil - now < 450) ice?.meCracks(1); } }
  const much = isDead || inLobby ? 0 : iceHolds() ? 1 : now < playerChillUntil ? .5 : 0; if (much !== _frostMuch) { _frostMuch = much; frostPane(much, much ? 130 : 800); }
});
