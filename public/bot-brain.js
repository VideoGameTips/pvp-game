// HOW A BOT THINKS. Once a frame for each of them: whom it sees, what it makes of that, a step, a shot.
//
//   botFoes(bot)            everybody it may go for, by the mode
//   _getBotTargetBase(bot)  the one it goes for now (asked fifteen times a second by botPerceivedTarget in game.js, which also remembers)
//   updateBotAI(dt, sim)    all of them; `sim`: the battle simulator with a clock of its own
// Where they walk is in bot-ways.js, how well they aim in BOT_DIFFICULTY_TUNING (game.js), what a Nightmare bot does on top in nightmare-ai.js.

// What the numbers of BOT_DIFFICULTY_TUNING (aim, reaction, pauses) do not say about a level:
//   onMe    how many of them may be shooting at YOU at one time; the others look for somebody else, or wait for their turn
//   behind  how long (ms) one waits that comes up behind you; the easy ones never shoot you in the back unless you hurt them
//   wide    how much wilder the first shots are than the later ones (after about a second they are what they will be)
//   cone    how far round they see, as a cosine: 0.5 is 60° to each side, -1 all round. Whoever hits them or fires near them is noticed anyway
//   legs    how readily they slide and jump · look  ms spent looking round where they expected somebody · pace  how fast they walk when they search
const BOT_MANNERS = {
  easy:      { onMe: 1,  behind: Infinity, wide: 1.8, cone: 0.5,  legs: 0.06, look: 2200, pace: 0.72 },
  medium:    { onMe: 2,  behind: 900,      wide: 1.0, cone: 0.1,  legs: 0.3,  look: 1200, pace: 0.9 },
  hard:      { onMe: 3,  behind: 300,      wide: 0.4, cone: -0.3, legs: 0.75, look: 600,  pace: 1 },
  expert:    { onMe: 5,  behind: 0,        wide: 0.1, cone: -0.7, legs: 1,    look: 300,  pace: 1 },
  nightmare: { onMe: 99, behind: 0,        wide: 0,   cone: -1,   legs: 1,    look: 200,  pace: 1 },
};
const botManners = bot => BOT_MANNERS[bot.nightmare ? 'nightmare' : bot.difficulty] || BOT_MANNERS.medium;

// ── Whom ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The other real players, alive and in this match. Only the host moves the bots; everywhere else, and without others, there are none.
function remoteHumanTargets() {
  if (!mpHost()) return [];
  return Object.entries(players).filter(([id, p]) => id !== myId && p && !p.isBot && !p.dead && remoteMeshes[id]?.visible)
    .map(([id, p]) => ({ id, x: p.x, y: p.y, z: p.z, team: p.team }));
}
const meAsFoe = () => ({ x: camera.position.x, z: camera.position.z, isPlayer: true });
const botAsFoe = b => ({ x: b.x, z: b.z, isPlayer: false, botRef: b });
const otherSide = bot => bot.team === 'enemy' ? 'ally' : 'enemy';
function botFoes(bot) {
  const foes = isDead ? [] : [meAsFoe()], add = ok => { for (const o of gameBots) if (!o.dead && o !== bot && ok(o)) foes.push(botAsFoe(o)); return foes; }, J = match?.jugg;
  if (window.PVP_BATTLE_SIM?.active) { foes.length = 0; return add(o => o.team !== bot.team); }
  if (bot.state === 'turret') { foes.length = 0; return add(o => o.marchTo != null); }                             // (the troops of D-Day)
  if (bot.marchTo != null) return add(o => o.team === 'ally');
  if (J?.id) {                                                     // the juggernaut: anybody. A hunter: him, and nobody else
    if (bot.id === J.id) return add(() => true);
    if (J.id === myId) return foes;
    foes.length = 0; return add(o => o.id === J.id);
  }
  if (match?.type === 'br') {                                      // a hundred of them: only as far as a fight reaches, and nobody of your own squad
    if (window.PVP_SQUAD?.same(bot.id, myId)) foes.length = 0;
    return add(o => Math.abs(o.x - bot.x) < 140 && Math.abs(o.z - bot.z) < 140 && !window.PVP_SQUAD?.same(bot.id, o.id));
  }
  if (match?.arcade === 'infect') {                                // the turned go for the others, who keep out of their way (their botGoal, in party-modes.js)
    if (!match.infectedIds[bot.id]) return [];
    return add(o => !match.infectedIds[o.id]);
  }
  if (match?.type === 'ffa' || match?.type === 'arcade') { for (const h of remoteHumanTargets()) foes.push({ x: h.x, z: h.z, isPlayer: false, humanRef: h }); return add(() => true); }
  if (bot.team !== 'enemy') foes.length = 0;
  for (const h of remoteHumanTargets()) if (h.team === otherSide(bot)) foes.push({ x: h.x, z: h.z, isPlayer: false, humanRef: h });
  return add(o => o.team === otherSide(bot));
}
// In the modes that are about you (a raid, the bosses, Last Stand) they come for you, or for another real player, as soon as they see one. In a match
// everybody is somebody to shoot at: when all of them went for you, your team shot them in the back.
const wantsHumans = () => !['race', 'elim', 'frontlines', 'campaign', 'ffa', 'arcade', 'br'].includes(match?.type) && !match?.jugg || match?.cfg?.forcedMap === 'base_raid';
function botNotices(bot, foe, d, now) {
  if (d < 5 || sightTargetId(foe) === bot.currentTargetId || now - (bot._lastHitAt || 0) < 2500) return true;
  const cone = botManners(bot).cone, yaw = bot.rotY || 0;
  return cone <= -1 || (-(foe.x - bot.x) * Math.sin(yaw) - (foe.z - bot.z) * Math.cos(yaw)) / d > cone || botHeard(bot, foe, now);
}
function _getBotTargetBase(bot) {
  if (window.PVP_BATTLE_SIM?.active) return window.PVP_BATTLE_SIM.target(bot);
  if (inLobby) return null;                                        // nobody fights there
  const now = Date.now(), attacker = bot.marchTo != null, human = wantsHumans(), full = !myTurnFree(bot, now), near = [];
  for (const foe of botFoes(bot)) {
    const d = Math.hypot(foe.x - bot.x, foe.z - bot.z);
    if ((attacker && d > 55) || !botNotices(bot, foe, d, now)) continue;
    // The nearest; the one it is at already a little nearer than he is; you last while enough others are at you.
    foe.d = d * (sightTargetId(foe) === bot.currentTargetId ? 0.7 : 1) + (foe.isPlayer && full ? 500 : 0) - (human && (foe.isPlayer || foe.humanRef) ? 1000 : 0);
    near.push(foe);
  }
  near.sort((a, b) => a.d - b.d);
  // The first three are looked at each time, two of the rest in turn (a look is five rays through every wall there is).
  const looks = near.slice(0, 3), rest = near.length - 3;
  for (let i = 0; i < Math.min(2, rest); i++) looks.push(near[3 + (bot._lookTurn = ((bot._lookTurn || 0) + 1) % rest)]);
  for (const foe of looks) if (botCandidateSight(bot, foe)?.visible) { bot.currentTargetId = sightTargetId(foe); return foe; }
  bot.currentTargetId = null;
  return attacker ? { x: bot.x + (Math.random() - 0.5) * 4, z: bot.marchTo, isPlayer: false } : null;      // (up the field, to the bunkers)
}
// Who is shooting at you just now: id -> until when it is still his turn.
const _onMe = new Map();
function myTurnFree(bot, now, take) {
  for (const [id, until] of _onMe) if (until < now) _onMe.delete(id);
  if (!_onMe.has(bot.id) && _onMe.size >= botManners(bot).onMe) return false;
  if (take) _onMe.set(bot.id, now + 1500);
  return true;
}
function botIsBehindMe(bot) {
  const dx = bot.x - camera.position.x, dz = bot.z - camera.position.z;
  return (-dx * Math.sin(euler.y) - dz * Math.cos(euler.y)) / (Math.hypot(dx, dz) || 1) < 0.25;
}

// ── What it holds ─────────────────────────────────────────────────────────────────────────────────────────────────────
function botGun(bot) {                   // its weapon's row, looked up once for each weapon it gets
  if (bot._gunId !== bot.weaponId) {
    const gun = WEAPONS.find(w => w.id === bot.weaponId);
    bot._gunId = bot.weaponId; bot._gunRow = gun || WEAPONS[0]; bot._blade = gun ? null : MELEE_ITEMS.find(m => m.id === bot.weaponId) || null;
    bot._gunPace = gun ? Math.max(0.15, 1 - (gun.weight ?? getDefaultWeaponWeight(gun))) : 1;
  }
  return bot._gunRow;
}
// The sidearm for somebody right in front of it, else the main gun; a Nightmare bot takes whichever is worth more here and now.
function botPicksSlot(bot, target) {
  if (!bot.primaryId) return;
  const dist = target ? Math.hypot(bot.x - target.x, bot.z - target.z) : 999;
  const slot = bot.nightmare && window.NM && bot.secondaryId ? NM.chooseSlot(bot, dist, Date.now()) : dist < 4 && bot.secondaryId ? 'secondary' : 'primary';
  if (slot === bot.activeSlot) return;
  bot.activeSlot = slot;
  const id = slot === 'secondary' ? bot.secondaryId : bot.primaryId;
  if (id === bot.weaponId) return;
  bot.weaponId = id;
  if (players[bot.id]) players[bot.id].weaponId = id;
  const { mag, reserve } = botGun(bot);
  Object.assign(bot, { botMag: mag, botAmmo: mag, botReserve: reserve || 90 });
}
// Now and then something out of its bag, at you, from 5 to 16 m: it has to be thrown, it flies, and you see it coming.
function botThrows(bot, target, now) {
  if (!bot.utilityId || !(bot.utilityUsesLeft > 0) || now < (bot.nextUtilityAt || 0) || (bot.nightmare && window.NM)) return;      // (a Nightmare bot's are NM.utility's)
  if (!target?.isPlayer || bot.team !== 'enemy' || !botShotClear(bot, target, bot.utilityId)) return;
  const d = Math.hypot(bot.x - target.x, bot.z - target.z), item = SUPPORT_ITEMS.find(s => s.id === bot.utilityId);
  if (!item || d > 16 || d < 5) return;
  const from = new THREE.Vector3(bot.x, (bot.y || 0) + 1.3, bot.z), to = new THREE.Vector3(target.x - bot.x, .2 * d, target.z - bot.z).normalize();
  if (item.id === 'flashbang_basic') spawnFlashbang(from, to, 'botflash_' + bot.id + '_' + now, bot.id);
  else if (item.id === 'bounce_pad' || item.id === 'bear_trap') window.PVP_FIELD_UTILITIES?.deployForBot(bot, item);
  else if (item.id === 'frag' || item.damage >= 60) botThrowsFrag(bot, target, from, d);
  else return;
  bot.utilityUsesLeft--;
  bot.nextUtilityAt = now + 10000 + Math.random() * 8000;
}
function botThrowsFrag(bot, target, from, d) {
  const miss = { easy: 4, medium: 2.5, hard: 1.5 }[bot.difficulty] || 1, time = 0.55 + d * 0.035, off = () => (Math.random() - 0.5) * 2 * miss;
  const dir = new THREE.Vector3((target.x - bot.x + off()) / time, GRENADE_GRAVITY * time / 2 - 1.2 / time, (target.z - bot.z + off()) / time).divideScalar(20);      // (spawnFrag throws at 20 m/s)
  spawnFrag(from, dir, 'botfrag_' + bot.id + '_' + Date.now(), false, null, Date.now() + 2300);
  Object.assign(activeGrenades[activeGrenades.length - 1], { ownerId: bot.id, visualOnly: false });
  playSoundEvent('grenade_throw', { position: from, remote: true, volume: .7 });
  if (Math.random() < 0.5) showBotSpeech(bot, 'Grenade!', 1300, '#ffcc66');
}
function botAbilityDecision(bot, w, target, dist, now, ready) {
  const ab = w?.ability;
  if (!ready || !ab || bot.dead || bot.difficulty === 'easy' || now < (bot._flashBlindUntil || 0) || now < (bot.nextAbilityAt || 0) || bot.reloadUntil > now || bot._regularMelee) return null;
  if (target.isPlayer && (isShielded() || ['parry', 'deflect'].includes(meleeAbilityBuff?.type))) return null;
  if (dist > Math.min(36, w.auto ? 34 : 42)) return null;
  if (ab.type === 'flame_airblast' && dist < ab.range) return { kind: 'airblast', ab };
  if (ab.type === 'buff') return { kind: 'buff', ab };
  if (ab.type === 'powershot') return { kind: 'power', ab };
  if (/^(fanfire|fanfire_all|multishot|bulletwave)$/.test(ab.type) && bot.botAmmo > 0) return { kind: 'volley', ab };
  return null;
}
function botUsesAbility(bot, w, target, dist, now, { kind, ab }) {
  bot.nextAbilityAt = now + Math.max(1000, ab.cd || 8000) * (bot.difficulty === 'medium' ? 1.2 : 1);
  const id = ab.weaponAbId || w.id;
  if (kind === 'buff') bot._gunAbilityBuff = { weapon: w.id, until: now + (ab.duration || 3000), rate: ab.rateMult || 1, spread: ab.spreadMult ?? 1, speed: ab.speedMult || 1 };
  if (kind === 'power') bot._gunAbilityPower = { weapon: w.id, id, speed: ab.speedMult || 1, spread: ab.spreadMult ?? 1 };
  if (kind === 'volley') bot._gunAbilityVolley = { weapon: w.id, left: Math.min(bot.botAmmo, ab.count || w.mag || 6), delay: Math.max(30, ab.delay || w.fireRate || 80), id };
  if (kind !== 'airblast') return;
  const to = new THREE.Vector3(target.x - bot.x, 0, target.z - bot.z).normalize(), push = to.clone().multiplyScalar(ab.push * (.4 + .6 * (1 - dist / ab.range)));
  applyFlameAirImpulse(to.multiplyScalar(-ab.impulse), bot);
  if (target.isPlayer) applyFlameAirImpulse(push, null, bot.id);
  else if (target.botRef) applyFlameAirImpulse(push, target.botRef, bot.id);
}
// The ability of its blade: a guard up when it has just been hit, a heal, a lunge, a spin.
function tickBotMeleeAbility(bot, target, dt, now, live) {
  if (now < (bot._flashBlindUntil || 0) || window.PVP_BATTLE_SIM?.active || inLobby || !live || bot.dead) return false;
  let a = bot._regularMelee;
  if (a && now - a.start >= a.duration) { bot._regularMelee = null; armRemoteMesh(remoteMeshes[bot.id], bot.weaponId); a = null; }
  if (!a && target && bot.difficulty !== 'easy' && now >= (bot._meleeAbilityAt || 0)) a = botStartsBladeAbility(bot, target, now);
  if (!a) return false;
  if (now - a.start < a.delay) return true;
  const at = [bot.x, bot.y || 0, bot.z], reaches = v => !a.hits.has(v.id) && Math.hypot(v.x - at[0], v.z - at[2]) <= a.radius && Math.abs(v.y - at[1]) <= 2.5 && hasLineOfSight(at[0], at[2], v.x, v.z);
  for (const v of gameBots) if (!v.dead && v !== bot && !friendlyFireBlocked(v.id, bot.id) && reaches({ id: v.id, x: v.x, y: v.y || 0, z: v.z })) { a.hits.add(v.id); botCutsBot(bot, v, a.id, a.start); }
  if (bot.team === 'enemy' && !isDead && reaches({ id: myId, x: camera.position.x, y: playerFeetY(), z: camera.position.z })) { a.hits.add(myId); botHitsMe(bot.id, a.id, false); }
  return true;
}
function botCutsBot(bot, victim, weaponId, at) {
  victim.hp = Math.max(0, victim.hp - getClientWeaponDamage(weaponId));
  if (victim.hp <= 0 && !victim.dead) { noteKillInfo(victim.id, bot.id, weaponId, false); botFellsBot(victim, bot, weaponId, 'botmelee_' + bot.id + '_' + at); }
}
function botStartsBladeAbility(bot, target, now) {
  const item = MELEE_ITEMS.find(m => m.id === bot.meleeId && !m.archived), ab = item?.ability, mesh = remoteMeshes[bot.id], maxHp = bot.maxHp || 300;
  if (!ab || target._phantom || !target._sight?.visible || (target.isPlayer && (isShielded() || ['parry', 'deflect'].includes(meleeAbilityBuff?.type)))) return null;
  const dx = target.x - bot.x, dz = target.z - bot.z, dist = Math.hypot(dx, dz), len = dist || 1;
  if (ab.type === 'melee_deflect' && now - (bot._lastHitAt || 0) < 1500) {
    const ms = ab.duration || 1000;
    bot._deflectUntil = now + ms; bot._meleeAbilityAt = now + (ab.cd || 4000);
    armRemoteMesh(mesh, item.id); startDeflectGlow(mesh, ms);
    playSoundEvent('katana_deflect', { position: new THREE.Vector3(bot.x, (bot.y || 0) + 1, bot.z), remote: true, minGap: 50 });
    return bot._regularMelee = { guard: true, item: item.id, start: now, duration: ms, delay: Infinity };
  }
  if (ab.heal && bot.hp < maxHp * .55) { bot.hp = Math.min(maxHp, bot.hp + ab.heal); bot._meleeAbilityAt = now + Math.max(1500, ab.cd || 8000); return null; }
  if (dist >= Math.min(8, (ab.distance || 0) + (ab.reach || item.range || 2.5)) || !/spinslash|combo|charge|lunge|pulse|slam/.test(ab.type)) return null;
  const index = bot._meleeCombo || 0, spec = ab.combo?.[index] || ab, aoe = spec.aoe || spec;
  const a = bot._regularMelee = { item: item.id, id: aoe.id || spec.id || (spec.type === 'melee_charge' ? 'shield_charge' : item.id), start: now,
    duration: spec.ms || spec.lock || (spec.dashTime ? spec.dashTime * 1000 : 500), delay: spec.delay ?? 120, radius: aoe.radius || spec.reach || item.range || 2.5,
    dx: dx / len, dz: dz / len, dash: spec.distance || 0, spin: ['whirl', 'spin'].includes(spec.kind) || spec.type === 'melee_spinslash', spins: spec.spins || 1, hits: new Set() };
  bot._meleeCombo = ab.combo ? (index + 1) % ab.combo.length : 0;
  bot._meleeAbilityAt = now + (bot._meleeCombo ? Math.max(400, spec.lock || 500) : Math.max(1500, ab.comboCd || ab.cd || 8000));
  armRemoteMesh(mesh, item.id);
  if (spec.hop || spec.leap) bot.yVel = Math.min(15, spec.hop || spec.leap);
  playSoundEvent(a.spin ? 'melee_whirlwind' : 'melee_heavy', { volume: .65, minGap: 100 });
  if (a.spin) spawnAbilityAOEFX(new THREE.Vector3(bot.x, (bot.y || 0) + .6, bot.z), a.radius, 0xeefaff);
  return a;
}

// ── Its body: falling, being thrown, freezing ─────────────────────────────────────────────────────────────────────────
const botPushedBy = bot => (bot._ringoutKillerUntil || 0) > Date.now() ? bot._ringoutKiller : null;
// False: it is gone (it fell out of the world, or was pushed out of it).
function botBody(bot, dt) {
  const y = bot.y || 0, holds = bot._lobbyVisitor ? botGroundYAt : botSupportY, ground = holds(bot.x, bot.z, y, 1.05, 2.2);
  if ((bot.yVel || 0) !== 0 || y > ground + 0.05) {
    bot.yVel = (bot.yVel || 0) - GRAVITY * dt;
    bot.y = y + bot.yVel * dt;
    const land = holds(bot.x, bot.z, bot.y, bot.y < -0.05 ? 0.35 : 1.2, 6);              // (once below the floor there is no clambering back up)
    if (bot.y <= land && bot.yVel <= 0) { bot.y = land; bot.yVel = 0; bot._airCarryX = 0; bot._airCarryZ = 0; bot._padFlight = false; }
  } else { bot.y = ground; bot.yVel = 0; }
  if (bot.kbVX || bot.kbVZ) {                                                            // a shove that dies away
    bot.x += bot.kbVX * dt; bot.z += bot.kbVZ * dt;
    const left = bot._padFlight ? 1 : Math.max(0, 1 - dt * 6);
    bot.kbVX = Math.abs(bot.kbVX * left) < 0.05 ? 0 : bot.kbVX * left; bot.kbVZ = Math.abs(bot.kbVZ * left) < 0.05 ? 0 : bot.kbVZ * left;
    if (isBotOutOfBoundsXZ(bot.x, bot.z)) { killBotOutOfBounds(bot, botPushedBy(bot)); return false; }
  }
  if (MAP_VOID[activeMapName] && bot.y < MAP_VOID[activeMapName].killY) { killBotOutOfBounds(bot, botPushedBy(bot)); return false; }
  if (bot.frostSlow != null) {                                                           // it thaws; frozen right through it breaks
    bot.frostSlow = Math.min(100, bot.frostSlow + dt * 2);
    if (bot.frostSlow <= 0) {
      bot.frostSlow = 100;
      showAnnouncement('FROZEN', players[bot.id]?.name || 'Bot', '#99eeff', 1400);
      emitHit(bot.id, `frozen_${myId}_${Date.now()}`, currentEquippedId(), new THREE.Vector3(bot.x, (bot.y || 0) + 1, bot.z), false, { damageOverride: 9999 });
      return !bot.dead;
    }
  }
  return true;
}

// ── What it makes of it ───────────────────────────────────────────────────────────────────────────────────────────────
// T is this moment: { target, dx, dz, dist, now, dt, wasHit, prefer (the distance it wants), push (no running away), still (it stands on purpose), sim }
const coinSide = () => Math.random() < 0.5 ? 1 : -1;
function botTurnsSide(bot, least = 1.2) { bot.strafeDir = coinSide(); bot.strafeFlipTimer = least + Math.random() * 1.8; }
function botHides(bot, T, secs) {        // behind something; it looks for a place at most three times a second
  if (bot.state === 'cover') return true;
  if (T.now < (bot._coverAskAt || 0)) return false;
  bot._coverAskAt = T.now + 350;
  const at = findBotCover(bot, T.target);
  if (!at) return false;
  bot.state = 'cover'; bot.coverPt = at; bot.tacTimer = secs;
  return true;
}
function botRepositions(bot, T, side, out, on, ms) {
  const { dx, dz, dist, now } = T, l = dist || 0.01;
  bot.hitAndRunTarget = botMapRepositionPoint(bot, bot.x - dz / l * side * out + dx / l * on, bot.z + dx / l * side * out + dz / l * on);
  bot.hitAndRunUntil = bot.hitAndRunTarget ? now + ms : 0;
}
const botStaysPut = bot => { bot.hitAndRunUntil = 0; bot.hitAndRunTarget = null; };
// A step toward a place, round what is in the way.
function botStep(bot, to, speed, dt, T) {
  const wp = T?.sim ? window.PVP_BATTLE_SIM.navigationPoint(bot, to, () => botNavPoint(bot, to)) : botNavPoint(bot, to), at = wp || to;
  const dx = at.x - bot.x, dz = at.z - bot.z, l = Math.hypot(dx, dz) || 1, far = Math.min(speed * dt, l);
  if (wp) bot._routed = true;
  return { x: dx / l * far, z: dz / l * far };
}
// What you called out on the wheel, and what an ally who agreed does about it: gives the step, or says how it fights and gives nothing.
const orderHide = (bot, T) => { T.push = false; botHides(bot, T, (bot._commandOverride.until - T.now) / 1000); };
const orderPush = (bot, T) => { bot.state = 'chase'; bot.coverPt = null; botStaysPut(bot); T.push = true; };
const orderToMe = near => (bot, T) => {
  bot.state = 'chase'; T.push = true;
  if (Math.hypot(camera.position.x - bot.x, camera.position.z - bot.z) > near) return botStep(bot, camera.position, 11, T.dt);
  bot.state = 'flank';
};
const BOT_ORDERS = {
  run: orderHide, fallback: orderHide, cover_sniper: orderHide, charge: orderPush, group_push: orderPush, spotted: orderPush, cover_player: orderToMe(4), regroup: orderToMe(3),
  hold(bot, T) { bot.state = 'flank'; T.still = true; return { x: 0, z: 0 }; },
  watch_flank(bot, T) { bot.rotY = (bot.rotY || 0) + Math.sin(T.now / 500) * T.dt * 3; },
  scatter(bot, T) {
    const from = bot._commandOverride.coverPos;
    bot._scatter ??= Math.atan2(bot.z - from.z, bot.x - from.x) + (Math.random() - 0.5) * Math.PI;
    bot.state = 'flank';
    return { x: Math.cos(bot._scatter) * 11 * T.dt, z: Math.sin(bot._scatter) * 11 * T.dt };
  },
  flank(bot, T) { if (T.now >= bot.hitAndRunUntil) botRepositions(bot, T, botSideOf(bot), 12, 4, 2500); bot.state = 'flank'; },
  distract(bot, T) { orderPush(bot, T); if (T.dist > 6) return botStep(bot, T.target, 9, T.dt); },
};
function botObeys(bot, T) {
  const order = bot._commandOverride;
  if (!order) return null;
  if (T.now < order.until && bot.team === 'ally') return BOT_ORDERS[order.type]?.(bot, T);
  bot._commandOverride = null; bot._scatter = null;
  return null;
}
const FLEE_FAR = { low_hp: 24, panic: 24, frosted: 22, reloading: 22, outnumbered: 20, last_one: 20 }, FLEE_AT_ONCE = new Set(['low_hp', 'panic', 'frosted', 'scary_close', 'reloading']);
function botSays(bot, why, kind, color, ms) { if (bot[kind] === why) return; bot[kind] = why; const line = pickThought(why); if (line) showBotSpeech(bot, line, ms, color); }
// Sets bot.state: 'chase' (go there), 'flank' (move round them and shoot), 'cover', and the distance it would like to have.
function botMind(bot, T) {
  const { target, dist, now, wasHit } = T, smart = bot.difficulty === 'hard' || bot.difficulty === 'expert', expert = bot.difficulty === 'expert';
  const atMe = target.isPlayer && bot.team === 'enemy' && !isDead, scary = target.isPlayer && playerHasScaryCloseWeapon();
  if (bot.state === 'cover' && target._phantom && bot.hp > (bot.maxHp || 300) * 0.5) bot.tacTimer = Math.min(bot.tacTimer, 1.4);      // nobody came after it: out again
  if (bot.state === 'cover' && bot.tacTimer <= 0) { bot.state = 'flank'; botTurnsSide(bot, 1.5); bot._coverAskAt = now + 4000; }      // (and not straight back into it)
  if (humansOut() && !target._phantom) { bot.state = dist > 6 ? 'chase' : 'flank'; T.prefer = 5; return; }      // nobody is watching a game of hide and seek
  if (target._phantom) { if (bot.state !== 'cover') bot.state = 'chase'; return; }                // go and look
  if (wasHit && bot.state !== 'cover' && !T.push) botHides(bot, T, 2.5 + Math.random() * 2);
  const flee = T.push ? null : botShouldFlee(bot, dist), charge = flee && FLEE_AT_ONCE.has(flee) ? null : botShouldCharge(bot, dist);
  if (flee && bot.state !== 'cover') {
    if (botHides(bot, T, (FLEE_FAR[flee] >= 22 && flee !== 'reloading' ? 5 : 3) + Math.random() * 1.5)) botSays(bot, flee, '_fleeReason', '#ff8888', 2400);
    else if (bot.state !== 'flank') { bot.state = 'flank'; botTurnsSide(bot); }
  }
  if (charge) { botSays(bot, charge, '_chargeReason', '#ffaa44', 2200); bot.state = 'chase'; bot.coverPt = null; bot.tacTimer = 0; }
  if (expert && now >= bot.nextRunCheck) {                         // somewhere else after a few shots, but not so often that it stops being a threat
    bot.nextRunCheck = now + 3200 + Math.random() * 1200;
    if (now > bot.hitAndRunUntil && bot.state !== 'cover' && dist < 24 && Math.random() < bot.tune.hitRunChance) botRepositions(bot, T, coinSide(), 5 + Math.random() * 4, 2, 1500 + Math.random() * 800);
  }
  if (expert && atMe && reloading && dist < 18 && !scary) { bot.state = 'chase'; botStaysPut(bot); }             // while you reload it comes
  // How far away it would like to be.
  let want = { sniper: 22, camper: 14, aggressor: 5, tactician: 11 }[bot.personality] ?? null;
  if (expert && target.isPlayer && currentWeapon) {                 // out of reach of a shotgun, in the face of a sniper
    want = { close: 18, long: 6 }[classifyWeapon(currentWeapon.id)] || 12;
    if ((WEAPON_DPS_CACHE[currentWeapon.id] || 150) > bot.dps * 1.2 && bot.hp < 200) { botHides(bot, T, 2 + Math.random() * 1.5); want = Math.max(want, 16); }
  }
  if (smart && scary) {
    want = Math.max(want || 20, 20);
    if (bot.hitAndRunTarget && Math.hypot(bot.hitAndRunTarget.x - camera.position.x, bot.hitAndRunTarget.z - camera.position.z) < dist) botStaysPut(bot);
  }
  if (flee) { want = Math.max(want || 0, FLEE_FAR[flee] || 16); botStaysPut(bot); }
  if (charge) { want = Math.min(want ?? 9, charge === 'finisher' || charge === 'airborne' ? 3 : 5); botStaysPut(bot); }
  const backOff = atMe && (smart && scary || !hasCloseRangeAdvantage(bot));                                       // it does not brawl unless it would win
  if (backOff && dist < 6) want = Math.max(want || 10, 10);
  T.prefer = want;
  if (bot.state === 'cover') return;
  const was = bot.state;
  bot.state = dist > (want != null ? want + 6 : 20) ? 'chase' : dist > (want != null ? Math.max(3, want - 3) : 5) || backOff || bot.personality === 'sniper' ? 'flank' : 'chase';
  if (bot.state === 'flank' && was !== 'flank') botTurnsSide(bot);
}
// Away from somebody it must not let near: the most open way of sixteen, thought about again four times a second.
function botBacksAway(bot, T) {
  if (T.now > (bot._awayUntil || 0)) {
    const away = Math.atan2(-T.dz, -T.dx);
    let best = -Infinity;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, x = bot.x + Math.cos(a) * 4, z = bot.z + Math.sin(a) * 4;
      const worth = (hasLineOfSight(bot.x, bot.z, x, z) ? 20 : -10) + (Math.hypot(x - T.target.x, z - T.target.z) - T.dist) * 2 + Math.cos(a - away) * 3;
      if (worth > best) { best = worth; bot._away = a; }
    }
    bot._awayUntil = T.now + 250;
  }
  return { x: Math.cos(bot._away) * 12 * T.dt, z: Math.sin(bot._away) * 12 * T.dt };
}
// The step that goes with its state.
function botMoves(bot, T) {
  const { target, dx, dz, dist, dt, now, sim } = T, l = Math.max(dist, 0.01), blade = bot._blade;
  const sideways = speed => ({ x: -dz / l * bot.strafeDir * speed * dt, z: dx / l * bot.strafeDir * speed * dt });
  bot._kiting = false;
  if (target._phantom && !target.bait && bot.state !== 'cover') return botSearches(bot, T);
  if (blade) return dist > (blade.botRange || blade.range || 2) * 0.75 ? botStep(bot, target, 10.5, dt, T) : { x: 0, z: 0 };
  if (bot.state === 'cover') {
    const off = Math.hypot(bot.coverPt.x - bot.x, bot.coverPt.z - bot.z);
    if (off > 0.7) return botStep(bot, bot.coverPt, 10, dt);
    if (bot.tacTimer < 0.8) return sideways(6);                     // out of it again, to shoot
    T.still = true; return { x: 0, z: 0 };
  }
  const plan = sim ? window.PVP_BATTLE_SIM.plannedMove(bot, target, dt, now, () => botStrategy(bot, target, dt, now)) : botStrategy(bot, target, dt, now);
  if (plan) {
    if (!plan.hold) return plan;
    T.still = true;                                                 // up there: never quite still, but never off the edge either
    return { x: -dz / l * Math.sin(now / 600) * 0.7 * dt, z: dx / l * Math.sin(now / 600) * 0.7 * dt };
  }
  if (bot.state === 'flank') {
    if (now < bot.hitAndRunUntil && bot.hitAndRunTarget) {
      if (Math.hypot(bot.hitAndRunTarget.x - bot.x, bot.hitAndRunTarget.z - bot.z) > 0.5) return botStep(bot, bot.hitAndRunTarget, 11, dt);
      bot.hitAndRunUntil = 0;
    }
    if (target.isPlayer && bot.team === 'enemy' && !isDead && dist < (T.prefer || 16) && playerHasScaryCloseWeapon()) { bot._kiting = true; return botBacksAway(bot, T); }
    const want = bot.difficulty === 'expert' && T.prefer != null ? T.prefer : 10, lean = dist > want + 3 ? 3.2 : dist < want - 3 ? -2.8 : 0, side = sideways(6);
    return { x: side.x + dx / l * lean * dt, z: side.z + dz / l * lean * dt };
  }
  if ((bot.stuckTimer || 0) > 0) { bot.stuckTimer -= dt; return { x: Math.sin(bot.wanderAngle) * 7 * dt, z: Math.cos(bot.wanderAngle) * 7 * dt }; }
  return dist > 4 ? botStep(bot, target, 9, dt, T) : sideways(4);
}
// To where somebody was seen last, or may be (botQuest). There, or as soon as the place is in plain sight and empty: forget it.
function botSearches(bot, T) {
  const { target, dist, dt, now } = T;
  const forget = () => { if (target.quest) target.until = 0; else if (bot._vision) { bot._vision.memory = null; bot._vision.target = null; } };
  const y = target.quest ? target.y || 0 : Math.max(0, (target.y || 1.2) - 1.2), level = Math.abs(y - (bot.y || 0)) < 2;      // (a memory is of his chest)
  if (!target.quest && ((dist < 2 && (level || !T.sim && !botHighNav())) || (dist < 7 && level && hasLineOfSight(bot.x, bot.z, target.x, target.z)))) { forget(); bot._lookUntil = now + botManners(bot).look * 0.5; }
  if ((bot.stuckTimer || 0) > 0) { bot.stuckTimer -= dt; return { x: Math.sin(bot.wanderAngle) * 7 * dt, z: Math.cos(bot.wanderAngle) * 7 * dt }; }
  const speed = 9 * (humansOut() ? 1.25 : botManners(bot).pace);
  // Up on something, or he is: by the stairs, once a way has been found; meanwhile, and on the flat, over the floor.
  if (((bot.y || 0) > 0.6 || y > 1.2 || bot._noWay) && !T.sim && gameBots.length < 30 && botHighNav()) {
    let S = bot._stairs;
    if (!S || Math.hypot(S.x - target.x, S.z - target.z) > 3 || Math.abs(S.y - y) > 1.5) {
      const to = { x: target.x, z: target.z, y, way: null };
      S = bot._stairs = askWay(bot, wayTo(bot, to), way => { to.way = way; to.none = !way; }) ? to : null;
    }
    const wp = S?.way && walkWay(bot, S.way, now);
    if (wp === 'there' || S?.none || (S?.way && !wp)) { bot._stairs = null; bot._noWay = false; forget(); }
    else if (wp) { const x = wp.x - bot.x, z = wp.z - bot.z, l = Math.hypot(x, z) || 1; bot._routed = true; return { x: x / l * speed * dt, z: z / l * speed * dt }; }
  }
  return botStep(bot, target, speed, dt, T);
}
// Nobody at all: in the lobby it strolls, anywhere else it stands and looks round for a moment (botQuest sends it on).
function botIdles(bot, T) {
  const { dt, now } = T;
  if (!inLobby) { bot.state = 'wander'; T.still = true; bot.rotY = (bot.rotY || 0) + Math.sin(now / 420 + (bot.wanderAngle || 0)) * 2.6 * dt; return { x: 0, z: 0 }; }
  if (!bot._duelGoto && (!bot._lobbyGoal || Math.hypot(bot.x - bot._lobbyGoal.x, bot.z - bot._lobbyGoal.z) < .5)) {
    bot._lobbyIdleUntil ||= now + 2000 + Math.random() * 4000;
    if (now > bot._lobbyIdleUntil) {
      const points = lobbyNavigation().nodes;
      bot._lobbyGoal = points[Math.floor(Math.random() * points.length)]; bot._lobbyIdleUntil = 0;
      if (bot._lobbyVisitor && Math.random() < .12) showBotSpeech(bot, ['Checking the squad hall.', 'The Admin knows something.', 'One more match, probably.', 'Saving up for a new skin.'][Math.floor(Math.random() * 4)], 2600, '#ade6d2');
    }
  }
  bot.state = bot._duelGoto ? 'duel_stage' : 'wander';
  const goal = bot._duelGoto || bot._lobbyGoal;
  return goal ? lobbyWalk(bot, goal, dt) : { x: 0, z: 0 };
}

// ── Shooting ──────────────────────────────────────────────────────────────────────────────────────────────────────────
// A shot at you is a real bullet: it is aimed, it flies, and whether it hits is seen in updateBullets. One at another bot lands at once.
function botShoots(bot, T, move) {
  const { target, dist, now, dt } = T, w = botGun(bot), tune = bot.tune || botTuning(bot.difficulty), sim = window.PVP_BATTLE_SIM?.active, manners = botManners(bot);
  if (bot._blade) { if (!sim) botSwings(bot, T); return; }
  if (now < (bot._flashBlindUntil || 0) || (sim && !window.PVP_BATTLE_SIM.canFire(bot))) return;
  const sees = !target._phantom && !!target._sight?.visible, id = sightTargetId(target);
  if (sees) {
    if (!bot.firstSeenAt) {
      bot.firstSeenAt = now;
      if (target.isPlayer && bot.team === 'enemy' && Math.random() < 0.25) { const line = pickThought('spotted'); if (line) showBotSpeech(bot, line, 1600, '#ffff88'); }
    } else if (bot._sawId !== id) bot.firstSeenAt = now - (bot.reactionMs || 0) / 2;       // somebody else: half as long again
    bot._sawId = id;
  } else bot.firstSeenAt = 0;
  const seen = sees ? now - bot.firstSeenAt : 0, skill = bot.aimSkill || 1;
  const cross = updateBotAimCrosshair(bot, target, target.x, target.z, dist, w, dt, sees);
  if (sees) bot.rotY = Math.atan2(-(cross.x - bot.x), -(cross.z - bot.z));
  botScopeTell(bot, w, sees && dist > 14, now);                      // a sniper glints as it takes aim
  const guarded = target.isPlayer && !weaponPiercesDefenses(w.id) && ['parry', 'deflect'].includes(meleeAbilityBuff?.type);
  const back = target.isPlayer && manners.behind && now - (bot._lastHitAt || 0) > 4000 && botIsBehindMe(bot) ? manners.behind : 0;
  if (!sees || seen < (bot.reactionMs || 0) + back || (target.isPlayer && !cross.settled) || guarded || bot.diceHold || bot._regularMelee || (bot.reloadUntil && now < bot.reloadUntil)) return;
  const far = dist >= ({ expert: 46, hard: 40 }[bot.difficulty] || 35);                 // (too far to shoot: nor does it take the turn of one who stands before you)
  if (target.isPlayer && !sim && (far || !myTurnFree(bot, now, true))) return;
  if (!sim && !inLobby) { const use = botAbilityDecision(bot, w, target, dist, now, true); if (use) botUsesAbility(bot, w, target, dist, now, use); }
  const buff = bot._gunAbilityBuff?.weapon === w.id && now < bot._gunAbilityBuff.until ? bot._gunAbilityBuff : null;
  const power = bot._gunAbilityPower?.weapon === w.id ? bot._gunAbilityPower : null, volley = bot._gunAbilityVolley?.weapon === w.id ? bot._gunAbilityVolley : null;
  // An automatic fires a burst at its real rate, then pauses; anything else one shot at a time. Backing away it does not wait so long.
  const pause = tune.fireMin + Math.random() * tune.fireRand;
  const every = volley ? volley.delay : (bot.marchTo != null ? Math.max(w.fireRate, 500) + Math.random() * 400
    : bot._kiting ? Math.max(w.fireRate, Math.min(520, tune.fireMin)) + Math.random() * Math.min(260, tune.fireRand)
    : w.auto ? bot.burstLeft > 0 ? Math.max(55, w.fireRate) : pause : Math.max(w.fireRate, pause)) * (buff?.rate || 1);
  const shotId = power?.id || volley?.id || w.id;
  if (far || now - bot.lastShot <= every || !botShotClear(bot, target, shotId)) return;
  const from = botWeaponOrigin(bot), to = target._shotPoint.clone();
  if (target.isPlayer) {
    const drift = botAimProfile(bot.nightmare ? 'nightmare' : bot.difficulty).drift * (0.55 + Math.min(1.25, dist / 34));
    to.x += cross.x - target.x + (Math.random() - 0.5) * drift; to.z += cross.z - target.z + (Math.random() - 0.5) * drift;
    if (target._shotPoint === target._sight.points[1]) {             // at the chest; a duck is followed only in part, the better the bot the further
      const eye = window._crouchEye || 1.65, down = Math.max(0, Math.min(1, (1.65 - eye) / 0.95));
      to.y = camera.position.y - eye + 1.25 - down * 0.55 * Math.min(0.62, 0.20 + skill * 0.26);
    }
    if (!gatecrasherPiercesWalls(shotId) && !sightRayClear(from, to.clone().lerp(from, 0.12))) { bot.lastShot = Math.max(bot.lastShot, now - every + 120); return; }      // his sights are on a wall
  }
  bot.lastShot = now;
  if (power) bot._gunAbilityPower = null;
  if (volley && --volley.left <= 0) bot._gunAbilityVolley = null;
  if (w.auto) { if (!(bot.burstLeft > 0)) bot.burstLeft = 8 + Math.floor(Math.random() * 9); bot.burstLeft--; }
  if (--bot.botAmmo <= 0) {
    Object.assign(bot, { reloadUntil: now + tune.reloadMin + Math.random() * tune.reloadRand, reloadFrom: now, botAmmo: bot.botMag, burstLeft: 0, _gunAbilityVolley: null });
    if (w.ability?.shotsFromMag) bot._gunAbilityBuff = null;
  }
  const victim = target.botRef;
  if (victim && !friendlyFireBlocked(victim.id, bot.id) && Math.random() < (modeRules().amongBots ?? 1)) {
    const near = falloffMultiplier(w.id, dist);
    if (sim) window.PVP_BATTLE_SIM.damage(victim, bot, window.PVP_BATTLE_SIM.shotDamage(bot, w, (w.damage || 25) * near), w.id);
    else victim.hp = Math.max(0, victim.hp - getClientWeaponDamage(shotId) * near * (match?.type === 'br' ? 0.2 : 1));   // (King of the Hill: slowly, or the hundred are gone in two minutes)
    if (victim.hp <= 0 && !victim.dead) {
      if (sim) { victim.dead = true; victim._simKillingWeapon = bot.weaponId; } else botFellsBot(victim, bot, shotId, `bb_${now}`);
    }
  }
  // How far off: about the same angle at any distance; wilder on the move, in the air, in a slide, and in the first moment.
  const speed = Math.hypot(move.x, move.z), wild = 1 + manners.wide * Math.exp(-(seen - (bot.reactionMs || 0)) / 700);
  const off = w.movementSpread ? 0 : ((bot.state === 'cover' ? 0.072 : 0.050) + (speed > 0.015 ? 0.018 : 0) + ((bot.y || 0) > 0.08 && bot.yVel ? 0.060 : 0) + (now < (bot._slideUntil || 0) ? 0.035 : 0) + Math.max(0, dist - 28) / 1200)
    / Math.max(0.55, skill) * Math.max(.15, power?.spread ?? buff?.spread ?? 1) * (target.isPlayer ? wild : 1);
  const len = Math.max(Math.hypot(to.x - from.x, to.z - from.z), 0.01), up = to.y - from.y + (w.holdDraw ? arrowDrop(shotId, len) : 0);      // (an arrow is heavy: over him)
  const dir = new THREE.Vector3((to.x - from.x) / len + (Math.random() - 0.5) * off, up / len + (Math.random() - 0.5) * off * 0.9, (to.z - from.z) / len + (Math.random() - 0.5) * off).normalize();
  if (w.movementSpread) applyMovementWeaponSpread(dir, movementWeaponSpread(w, { grounded: Math.abs((bot.y || 0) - botGroundYAt(bot.x, bot.z, bot.y || 0, 1.05, 2.2)) <= .08 && !bot.yVel, speed: speed / Math.max(dt, .001), sprinting: now < (bot._slideUntil || 0) }));
  const fast = (w.bulletSpeed || 120) * (power?.speed || buff?.speed || 1);
  playWeaponSound(w.id, { baseWeapon: w, remote: true, position: from, source: bot.id });
  kickCharacter(remoteMeshes[bot.id]);
  spawnLocalBullet(from, dir, `bot_${bot.id}_${now}`, false, fast, w.bulletColor, w.bulletSize, shotId, { botId: bot.id, botTeam: bot.team });
  if (mpHost() && mpTeamMatch()) _botShotsOut.push({ id: bot.id, o: from.toArray().map(v => +v.toFixed(2)), d: dir.toArray().map(v => +v.toFixed(4)), w: shotId, s: fast });
}
let _botShotsOut = [];                   // this frame's shots, for the hitboxes of the other real players
// One with nothing but a blade (the last step of Gun Game, the turned of Infection) hits whoever it has reached.
function botSwings(bot, T) {
  const { target, dist, now } = T;
  if (target._phantom || dist > (bot._blade.botRange || bot._blade.range || 2) + 0.3 || now - bot.lastShot < 750 || !botShotClear(bot, target, bot.weaponId)) return;
  bot.lastShot = now;
  kickCharacter(remoteMeshes[bot.id]); playSoundEvent('melee_heavy', { volume: .5, minGap: 100, position: new THREE.Vector3(bot.x, 1, bot.z), remote: true });
  if (target.botRef) botCutsBot(bot, target.botRef, bot.weaponId, now);
  else if (target.isPlayer && !isShielded() && !isRiotShieldBlocking() && !['parry', 'deflect'].includes(meleeAbilityBuff?.type)) botHitsMe(bot.id, bot.weaponId);
}
// A gun nest does not move: it turns and fires through its slit, at what is in front of it.
function botTurret(bot, target, now) {
  if (!target) return;
  bot.rotY = Math.atan2(-(target.x - bot.x), -(target.z - bot.z));
  const dist = Math.hypot(target.x - bot.x, target.z - bot.z), foe = target.botRef;
  if (dist > 50 || target.z > bot.z - 1.5 || now - bot.lastShot < 55 || !botShotClear(bot, target, 'mg42')) return;
  bot.lastShot = now;
  if (foe && !friendlyFireBlocked(foe.id, bot.id)) {
    foe.hp = Math.max(0, foe.hp - 15);
    if (foe.hp <= 0 && !foe.dead) botFellsBot(foe, bot, 'mg42', `trt_${now}`);
    else socket.emit('hitBot', { botId: foe.id, weapon: 'mg42', bulletId: `trt_${now}`, killerId: bot.id, headshot: false });
  }
  const from = botWeaponOrigin(bot);
  spawnLocalBullet(from, target._shotPoint.clone().sub(from).normalize(), `trt_${bot.id}_${now}`, false, 145, 0xffcc55, 0.055, 'mg42');
}

// ── Its feet ──────────────────────────────────────────────────────────────────────────────────────────────────────────
// What it steps out of the way of: zones that hurt, its own people when they stand on its toes.
function botAvoids(bot, move, now) {
  let px = 0, pz = 0;
  if (bot.difficulty !== 'easy') for (const z of [...botHazards(), ...burnZones]) {
    const pad = 2.2;
    if (!inZone(z, bot.x, bot.z, pad) || z.safeRects?.some(r => _pointInRotRect(bot.x, bot.z, r, 0.4))) continue;
    let to = z, away = -1;                                            // out of it; where it has safe islands, to the nearest of them
    if (z.safeRects?.length) { away = 1; to = z.safeRects.reduce((a, r) => Math.hypot(bot.x - r.x, bot.z - r.z) < Math.hypot(bot.x - a.x, bot.z - a.z) ? r : a); }
    else if (z.w && z.d) {                                             // over the nearer edge
      const a = -(z.rot || 0), cs = Math.cos(a), sn = Math.sin(a), lx = (bot.x - z.x) * cs - (bot.z - z.z) * sn, lz = (bot.x - z.x) * sn + (bot.z - z.z) * cs;
      const side = z.w / 2 - Math.abs(lx) < z.d / 2 - Math.abs(lz) ? [Math.sign(lx || 1), 0] : [0, Math.sign(lz || 1)];
      px += side[0] * cs + side[1] * sn; pz += -side[0] * sn + side[1] * cs; continue;
    }
    const dx = (to.x - bot.x) * away, dz = (to.z - bot.z) * away, d = Math.hypot(dx, dz) || 1;
    px += dx / d; pz += dz / d;
  }
  if (px || pz) {
    const l = Math.hypot(px, pz), hard = Math.max(Math.hypot(move.x, move.z), 0.08) * ({ expert: 3.2, hard: 2.4 }[bot.difficulty] || 1.6);
    return { x: move.x + px / l * hard, z: move.z + pz / l * hard };
  }
  if (now >= (bot._roomAt || 0) && gameBots.length < 40) {           // five times a second: is somebody standing on my toes?
    bot._roomAt = now + 200; bot._room = null;
    for (const o of gameBots) {
      const dx = bot.x - o.x, dz = bot.z - o.z, d = Math.hypot(dx, dz);
      if (o === bot || o.dead || d > 1.8 || Math.abs((o.y || 0) - (bot.y || 0)) > 1.5) continue;
      const a = d > 0.05 ? Math.atan2(dz, dx) : Math.random() * 6.3;
      bot._room = { x: (bot._room?.x || 0) + Math.cos(a) * (2 - d), z: (bot._room?.z || 0) + Math.sin(a) * (2 - d) };
    }
  }
  return move;
}
// If the step leads into a wall, along the clearer side of it.
function botFeelsWalls(bot, move) {
  const l = Math.hypot(move.x, move.z), fx = move.x / l, fz = move.z / l, open = (x, z) => hasLineOfSight(bot.x, bot.z, bot.x + x * 3.2, bot.z + z * 3.2);
  if (!(l > 0.001) || open(fx, fz)) return move;
  const left = open(-fz, fx), right = open(fz, -fx), side = left && !right ? 1 : right && !left ? -1 : bot.strafeDir || 1;
  bot.strafeDir = side; bot.strafeFlipTimer = Math.max(bot.strafeFlipTimer || 0, 0.65);
  return { x: (fx * 0.25 - fz * side * 0.95) * l, z: (fz * 0.25 + fx * side * 0.95) * l };
}
// Slides and jumps in a fight: how often is the level's (legs) and its nature's.
function botLegs(bot, T, move) {
  const { target, now, dt, wasHit } = T, dist = target ? T.dist : Infinity, legs = botManners(bot).legs, pushy = bot.personality === 'aggressor', clever = bot.personality === 'tactician';
  const ground = botGroundYAt(bot.x, bot.z, bot.y || 0, 1.05, 2.2), onGround = Math.abs((bot.y || 0) - ground) <= 0.08 && !bot.yVel, engaging = target && !target._phantom && dist < 38;
  const sliding = now < (bot._slideUntil || 0), l = Math.hypot(move.x, move.z);
  if (sliding) { move.x *= 2.05; move.z *= 2.05; }
  else if (engaging && onGround && l > 0.001 && now >= (bot._nextSlideAt || 0)) {
    const slides = (wasHit || bot._kiting || dist < (pushy ? 28 : 20)) && Math.random() < (wasHit ? 0.95 : 0.78) * legs;
    if (slides) bot._slideUntil = now + 850;
    bot._nextSlideAt = now + (slides ? 1000 + Math.random() * 1400 : 450 + Math.random() * 700);
  }
  if (engaging && onGround && now < (bot._slideUntil || 0) && now >= (bot._nextSlideJumpAt || 0)) {              // out of a slide up a ramp, or close to them: a long jump
    const ramp = (MAP_RAMPS[activeMapName] || []).find(r => rampSurfaceAt(r, bot.x, bot.z) != null), rise = ramp && l > 0.001 ? (move.x * ramp.ux + move.z * ramp.uz) / l : 0;
    const jumps = (rise > 0.15 || dist < 24 || wasHit) && Math.random() < (bot.nightmare ? 0.92 : 0.42);
    bot._nextSlideJumpAt = now + (jumps ? 1700 + Math.random() * 1800 : 550 + Math.random() * 900);
    if (jumps) Object.assign(bot, { yVel: 10.8 + Math.max(0, rise) * 3.2, y: Math.max(bot.y || 0, ground + 0.03), _slideUntil: 0, _airCarryUntil: now + 620,
      _airCarryX: (l > 0.001 ? move.x / l : Math.sin(bot.rotY || 0)) * 7.5, _airCarryZ: (l > 0.001 ? move.z / l : Math.cos(bot.rotY || 0)) * 7.5 });
  }
  if (engaging && onGround && now >= (bot._nextJumpAt || 0)) {
    if (Math.random() < (wasHit ? 0.65 : pushy ? 0.7 : clever ? 0.4 : 0.12) * legs) bot.yVel = 13;
    bot._nextJumpAt = now + (pushy ? 1100 : 2200) + Math.random() * 2000;
  }
  return bot.nightmare && target ? nightmareLegs(bot, T, move, { onGround, ground, engaging }) : move;
}
function nightmareLegs(bot, T, move, { onGround, ground, engaging }) {
  const { target, now, dt, wasHit } = T;
  nightmareThink(bot, target, dt, now);
  if (onGround) bot._airJumpUsed = false;
  else if (engaging && !bot._airJumpUsed && (bot.yVel || 0) < 1.5 && (bot.y || 0) > ground + 0.8 && Math.random() < dt * 6) {      // a double jump at the top of the first
    bot.yVel = AIR_JUMP_VEL; bot._airJumpUsed = true;
    const l = Math.hypot(move.x, move.z);
    if (l > 0.001) { bot._airCarryX = move.x / l * 6; bot._airCarryZ = move.z / l * 6; bot._airCarryUntil = now + 500; }
  }
  if (engaging && onGround) {                                        // it keeps moving
    bot._nextJumpAt = Math.min(bot._nextJumpAt || 0, now + 600 + Math.random() * 900);
    if (!(now < (bot._slideUntil || 0))) bot._nextSlideAt = Math.min(bot._nextSlideAt || 0, now + 300 + Math.random() * 500);
  }
  nightmareDash(bot, target, wasHit, now);
  if (window.NM) {
    if (!target._phantom) move = { ...move, ...NM.think(bot, target, move, { dt, now, onGround, wasHit }) };
    NM.deflect(bot, now); NM.reachStrike(bot, target, now); NM.utility(bot, target, now, { onGround, wasHit, dt });
  }
  const high = bot._hgGoal;                                          // for the high ground, sliding into the ramp
  if (!high) return move;
  const gx = high.x - bot.x, gz = high.z - bot.z, d = Math.hypot(gx, gz) || 1, speed = Math.max(Math.hypot(move.x, move.z), 8 * dt);
  if (d < 9 && onGround && now >= (bot._slideUntil || 0)) { bot._slideUntil = now + 850; bot._nextSlideJumpAt = Math.min(bot._nextSlideJumpAt || 0, now); }
  return { x: gx / d * speed, z: gz / d * speed };
}
// Takes the step, as far as walls, edges and the end of the map let it. False: it went out of the map.
function botWalks(bot, T, move) {
  const { dt, now } = T, x0 = bot.x, z0 = bot.z, room = bot._room;
  if (room && !T.still) { move.x += room.x * 2.2 * dt; move.z += room.z * 2.2 * dt; }
  const slow = (bot.frostSlow || 100) / 100 * (Date.now() < (bot._chillUntil || 0) ? CHILL_MULT : 1) * (Date.now() < (bot._rootUntil || 0) ? 0 : 1), pace = BOT_SPEED_MULT * slow;
  const tower = M4_TOWER_MAP_NAMES.has(activeMapName), room2 = tower ? getMapBoundsRect() : MAP_BOT_BOUNDS[activeMapName];      // a closed room, or a map whose outskirts are for players only
  let nx = x0 + move.x * pace, nz = z0 + move.z * pace;
  if (room2) { nx = Math.max(-room2.halfX + 0.9, Math.min(room2.halfX - 0.9, nx)); nz = Math.max(-room2.halfZ + 0.9, Math.min(room2.halfZ - 0.9, nz)); }
  if (isBotOutOfBoundsXZ(nx, nz)) { killBotOutOfBounds(bot, botPushedBy(bot)); return false; }
  const stands = (bot.yVel || 0) === 0;
  [nx, nz] = botFooting(bot, nx, nz, x0, z0);
  const next = botSupportY(nx, nz, bot.y || 0, 1.05, 2.2);
  if (stands && next >= (bot.y || 0) - 0.35) bot.y = next;
  [nx, nz] = resolvePosCollisions(nx, nz, bot.y || 0);
  [bot.x, bot.z] = botFooting(bot, nx, nz, x0, z0);
  if (stands) { const under = botSupportY(bot.x, bot.z, bot.y || 0, 1.05, 2.2); if (under > BOT_NOTHING) bot.y = under; }      // (over nothing: left where it is, and it falls)
  if (T.still) { bot.freezeTimer = 0; bot._slowT = 0; return true; }
  // Did it get anywhere? A brush against something: a moment to the side. Nowhere for a third of a second, or not a metre in one and a half: the most open way.
  const meant = Math.hypot(move.x, move.z) * pace, went = Math.hypot(bot.x - x0, bot.z - z0);
  if (T.target && (bot.stuckTimer || 0) <= 0 && meant > 0.001 && went < meant * 0.2) {
    const to = bot._routed && bot._navWp || T.target;
    bot.wanderAngle = Math.atan2(to.x - bot.x, to.z - bot.z) + (bot._routed ? (Math.random() - 0.5) * 1.6 : coinSide() * Math.PI / 2 + (Math.random() - 0.5) * 0.6);
    bot.stuckTimer = bot._routed ? 0.3 : 0.5;
  }
  bot.freezeTimer = went < 0.003 ? (bot.freezeTimer || 0) + dt : 0;
  bot._slowT = (bot._slowT || 0) + dt;
  let nowhere = false;
  if (bot._slowT >= 1.5) { nowhere = Math.hypot(bot.x - (bot._slowX ?? bot.x), bot.z - (bot._slowZ ?? bot.z)) < 1 && !T.fighting && slow > 0; bot._slowT = 0; bot._slowX = bot.x; bot._slowZ = bot.z; }
  if (slow > 0 && (bot.freezeTimer >= 0.35 || nowhere)) botGetsLoose(bot, T);
  return true;
}
function botGetsLoose(bot, T) {
  const toward = T.target ? Math.atan2(T.target.x - bot.x, T.target.z - bot.z) : null, voids = MAP_VOID[activeMapName];
  let best = -Infinity, way = 0;
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
    let worth = (hasLineOfSight(bot.x, bot.z, bot.x + x * 5, bot.z + z * 5, 0.5) ? 10 : -5) + Math.random() * 3 + (toward != null ? Math.cos(a - toward) * 2 : 0);
    if (voids && botSupportY(bot.x + x * 1.5, bot.z + z * 1.5, bot.y || 0, 1.05, 8) <= BOT_NOTHING) worth -= 20;
    if (worth > best) { best = worth; way = a; }
  }
  if (T.target?.quest) { T.target.until = 0; bot._noWay = !bot._noWay; bot._stairs = null; }       // this way does not work: somewhere else, and by the stairs if it was over the floor
  if (bot.plan) botDropPlan(bot, 4000);
  if (bot.state === 'cover') bot.state = 'chase';
  Object.assign(bot, { coverPt: null, tacTimer: 0, wanderAngle: way, stuckTimer: 0.8, freezeTimer: 0, _navWp: null });
  botStaysPut(bot);
}

// ── One bot, one frame ────────────────────────────────────────────────────────────────────────────────────────────────
function thinkBot(bot, dt, now, live, sim) {
  if (!bot._vision) Object.assign(bot, { _quest: null, _walkedOut: false, _lookUntil: 0, _noWay: false, _stairs: null, _room: null });      // up again
  const sensed = live ? getBotTarget(bot) : null, simulated = window.PVP_BATTLE_SIM?.active;
  botPicksSlot(bot, sensed);
  if (!isDead) botThrows(bot, sensed && !sensed._phantom ? sensed : null, now);
  if (!botBody(bot, dt)) return;
  if (bot._stunUntil && now < bot._stunUntil) { syncBotMesh(bot); return; }      // (stunned, it still falls)
  if (!live || bot.boss) return;                                                  // the countdown; a boss has a mind of its own (updateBoss)
  if (bot.think) { bot.think(bot, dt, now); return; }                             // one with a mind of its own: a zombie, the squad on its way in
  if (bot.state === 'turret') { botTurret(bot, sensed, now); syncBotMesh(bot); return; }
  botGun(bot);
  if (bot.nightmare && window.NM) NM.watch(bot, sensed, now);
  let target = bot._errand && sensed && (sensed._phantom || Math.hypot(sensed.x - bot.x, sensed.z - bot.z) > 25) ? null : sensed;      // (on its way to an airdrop only somebody near holds it up)
  if (!target && (!inLobby || simulated)) target = botQuest(bot, now); else if (target && !target.quest) bot._quest = null;
  bot._looksAt = target && !target._phantom && !target.quest ? target : null;                     // (animateCharacters: up at the roof, down the stairs)
  tickBotMeleeAbility(bot, target, dt, now, live);
  const T = { target, dt, now, sim, wasHit: bot.prevHp !== undefined && bot.hp < bot.prevHp, prefer: null, push: false, still: false, fighting: !!target && !target._phantom };
  if (T.wasHit) bot._lastHitAt = now;
  bot.prevHp = bot.hp; bot._routed = false;
  bot.tacTimer = (bot.tacTimer || 0) - dt; bot.strafeFlipTimer = (bot.strafeFlipTimer || 0) - dt;
  if (bot.strafeFlipTimer <= 0) botTurnsSide(bot);
  let move;
  if (!target) move = botIdles(bot, T);
  else {
    T.dx = target.x - bot.x; T.dz = target.z - bot.z; T.dist = Math.hypot(T.dx, T.dz);
    const told = botObeys(bot, T);
    if (!told) botMind(bot, T);
    move = told || botMoves(bot, T);
    if (!target._phantom) bot.rotY = Math.atan2(-T.dx, -T.dz);
    botShoots(bot, T, move);
  }
  if ((!target || target._phantom) && Math.hypot(move.x, move.z) > 0.001) bot.rotY = Math.atan2(-move.x, -move.z);      // nobody there: it looks where it walks
  const a = bot._regularMelee, danger = target && !target._phantom && bot.difficulty !== 'easy' && (target.botRef?._regularMelee || (target.isPlayer && (meleeDash || meleeSlam || (meleeSwingT < 1 && meleeAbilityBuff))));
  if (!simulated && a) { if (a.dash) move = { x: a.dx * a.dash / (a.duration / 1000) * dt, z: a.dz * a.dash / (a.duration / 1000) * dt }; }
  else if (danger && !bot._blade && T.dist > 0 && T.dist < (danger.radius || 4) + 2) { move = { x: -T.dx / T.dist * 10 * dt, z: -T.dz / T.dist * 10 * dt }; bot.state = 'flank'; }      // back from a blade
  move = botAvoids(bot, move, now);
  const pace = bot._gunPace * (bot.speedMult || 1) * (bot._gimSlow < 1 ? bot._gimSlow : 1);      // a heavy gun; a character's own way of walking; quicksand
  move = { x: move.x * pace, z: move.z * pace };
  if (now < (bot._airCarryUntil || 0)) { move.x += (bot._airCarryX || 0) * dt; move.z += (bot._airCarryZ || 0) * dt; }
  if (target && !bot._routed && !T.still) move = botFeelsWalls(bot, move);
  if (!window.PVP_BATTLE_SIM?.grounded && !T.still && !inLobby) move = botLegs(bot, T, move);
  if (botWalks(bot, T, move)) syncBotMesh(bot);
}
let _botsLookedOver = 0;
function updateBotAI(dt, sim = null) {
  if (_sightDebugOn) drawSightDebug(sim?.now ?? Date.now());
  if (!gameBots.length || match?.type === 'range' || (adminCheats.freezeBots && currentUser?.isAdmin)) return;      // (the range moves its own targets)
  const now = sim?.now ?? Date.now(), live = !match || match.roundActive;
  if (sim) lookAtWalls();
  _navFills = 0; runWays();
  if (M4_TOWER_MAP_NAMES.has(activeMapName)) {                        // closed rooms: never outside the wall, whatever the frame rate
    const { halfX, halfZ } = getMapBoundsRect();
    for (const b of gameBots) { b.x = Math.max(-halfX, Math.min(halfX, b.x)); b.z = Math.max(-halfZ, Math.min(halfZ, b.z)); }
  }
  if (now > _botsLookedOver || now < _botsLookedOver - 5000) { _botsLookedOver = now + 1000; reconcileBotEntities(); }
  window.PVP_CROWD?.tick();
  for (const bot of gameBots) {
    if (bot.dead || remoteMeshes[bot.id]?._ragdoll || bot.state === 'target' || bot._campaignCompanion || bot._driving) continue;      // (at the wheel: vehicles.js)
    const step = window.PVP_CROWD ? window.PVP_CROWD.step(bot, dt) : dt;      // a hundred of them: the far ones take turns
    if (!step) continue;
    try { thinkBot(bot, step, now, live, sim); }                      // one that breaks stops none of the others
    catch (e) { _botDiag.lastError = { id: bot.id, state: bot.state, msg: e?.message, stack: String(e?.stack).split('\n').slice(1, 4) }; botDiag('ai-threw', bot.state + ': ' + e?.message + ' ' + _botDiag.lastError.stack[0]); }
  }
  botMoveTimer += dt;
  if (botMoveTimer >= BOT_MOVE_INTERVAL) {
    botMoveTimer = 0;
    const moves = inLobby || window.PVP_BATTLE_SIM?.active ? [] : gameBots.filter(b => !b.dead).map(b => ({ id: b.id, x: b.x, y: (b.y || 0) + 1.65, z: b.z, rotY: b.rotY }));
    if (moves.length) socket.emit('botMove', moves);
  }
  if (_botShotsOut.length) { if (mpHost()) socket.emit('botShots', _botShotsOut); _botShotsOut = []; }
}

// ── Bookkeeping ───────────────────────────────────────────────────────────────────────────────────────────────────────
// A bot is in three places: gameBots (what thinks and falls and takes damage), remoteMeshes (the body you see) and players (its name). When they do not
// agree it stands there frozen and cannot be hurt; what does not is taken away, and said once (window._botDiag).
const _botDiag = window._botDiag = { counts: {}, seen: new Set(), lastError: null };
function botDiag(kind, detail) {
  _botDiag.counts[kind] = (_botDiag.counts[kind] || 0) + 1;
  if (_botDiag.seen.has(kind + detail)) return;
  _botDiag.seen.add(kind + detail);
  console.warn('[bot] ' + kind + ' — ' + detail);
}
const isMyBot = p => p?.isBot && p.ownerId === myId;
function resolveBot(pid) {
  const bot = gameBots.find(b => b.id === pid);
  if (!bot && remoteMeshes[pid] && isMyBot(players[pid])) botDiag('orphaned-body', pid + ' has a mesh but no gameBots entry: not simulated, cannot take damage');
  return bot;
}
function reconcileBotEntities() {
  for (const pid of Object.keys(remoteMeshes)) {
    const p = players[pid];
    if (pid === myId || (p && !isMyBot(p)) || gameBots.some(b => b.id === pid) || TRAINING_DUMMIES.some(d => d.id === pid)) continue;      // (somebody else's bot is moved by its host)
    botDiag(p ? 'unsimulated-bot' : 'stale-body', pid + ': its body is taken away');
    removeBody(pid);
    if (p) { delete players[pid]; if (socket?.connected) socket.emit('despawnBots', [pid]); }
  }
}
