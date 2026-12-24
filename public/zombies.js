// THE DEAD, as Zombie Tower and Hold the Farm both have them: a bot without aim, cover or plan. It walks to whoever is nearest, winds up a claw
// and hits if you have not stepped away. (Fetched with either of them: packs.js.)
function zombieWaveSize(w) { return 5 + Math.floor(w * 2.2); }
function zombieHpFor(w) { return Math.min(420, 55 + w * 13); }
function zombieSpeedFor(w) { return Math.min(6.0, 2.9 + w * 0.2) * (0.9 + Math.random() * 0.2); }
const zombiesUp = () => gameBots.reduce((n, b) => n + (b.zombie && !b.dead ? 1 : 0), 0);

// Somewhere out of reach, on the ground and not in a wall. (A tower says itself where: towerSpawnPoint.)
function zombieSpawnPoint() {
  const b = MAP_BOT_BOUNDS[activeMapName] || getMapBoundsRect();
  const hx = Math.max(6, b.halfX - 4), hz = Math.max(6, b.halfZ - 4);
  const long = Math.max(b.halfX, b.halfZ) > 300;         // a tunnel kilometres long: they come out of the dark ahead of you and behind you, never from the far end
  const minFar = long ? 34 : Math.min(26, Math.min(hx, hz) * 0.5);
  for (let i = 0; i < 60; i++) {
    let x, zz;
    if (long) { x = (Math.random() * 2 - 1) * hx; zz = camera.position.z + (Math.random() < 0.5 ? -1 : 1) * (34 + Math.random() * 56); zz = Math.max(-hz, Math.min(hz, zz)); }
    else { x = (Math.random() * 2 - 1) * hx; zz = (Math.random() * 2 - 1) * hz; }
    const d = Math.hypot(x - camera.position.x, zz - camera.position.z);
    if (d < minFar || (!long && i < 40 && d > 46)) continue;      // (no farther than you would wait for them, if there is such a place)
    if (!floorExistsAt(x, zz)) continue;
    const [rx, rz] = resolvePosCollisions(x, zz, 0);
    if (Math.hypot(rx - x, rz - zz) > 0.05) continue;       // inside a wall
    if (botGroundYAt(x, zz, 0, 1.05, 2.2) > 0.6) continue;  // on top of something
    return { x, z: zz };
  }
  const sp = botSideSpawn(0, 1, 'enemy');
  return { x: sp.x, z: sp.z };
}

// o: { floor, floorY, hp, speed, at } for a tower (the dead stand on one floor and cannot leave it); nothing for the open ground
function zombieSpawn(o = {}) {
  const Z = match.zombie, at = o.at || zombieSpawnPoint(), y = o.floorY ?? at.y ?? 0;
  return newBot({ id: `zombie_${Date.now()}_${Z.n++}`, name: 'Zombie', skin: ZOMBIE_SKIN_IDS[Math.floor(Math.random() * ZOMBIE_SKIN_IDS.length)], team: 'enemy', x: at.x, y, z: at.z,
    hp: o.hp || zombieHpFor(Z.wave), floor: o.floor || 0, floorY: y, zombie: true, risen: Date.now() + 600, think: zombieThink, zSpeed: o.speed || zombieSpeedFor(Z.wave), lastAtk: 0, activeSlot: 'melee' });
}

// The nearest living thing a zombie can go for: you, a friend who holds the farm with you, and there your teammates too (every other one is after you and
// your friends alone: three good shots left you nothing to do).
function zombieTargetFor(bot) {
  let best = null, bd = Infinity;
  const look = (x, y, z, who) => { const d = Math.hypot(x - bot.x, z - bot.z); if (d < bd) { bd = d; best = { x, y, z, isPlayer: false, bot: null, ...who }; } };
  if (!isDead) look(camera.position.x, camera.position.y, camera.position.z, { isPlayer: true });
  for (const h of remoteHumanTargets()) look(h.x, h.y, h.z, { friend: h.id });
  if (match?.type === 'laststand' && !(best && bot.mine)) for (const o of gameBots) if (!o.zombie && !o.dead && o.team === 'ally') look(o.x, (o.y || 0) + 1.65, o.z, { bot: o });
  return best;
}
// Whom it is after stands on another floor, or on top of something. They know no stairs, and a place where they never come is a place to wait in for ever: so
// after a moment it digs itself in and comes up out of the floor beside them, one after the other.
let _nextUp = 0;
function zombieDigs(bot, tgt, dt, now) {
  const feet = tgt.y - 1.65, far = Math.hypot(tgt.x - bot.x, tgt.z - bot.z);
  bot._below = Math.abs(feet - (bot.y || 0)) > 1.6 ? (bot._below || 0) + dt : 0;
  if (bot._below < 1.5 || now < _nextUp || far > 14 && !(bot.y > 0.6)) return;                                  // (on the ground it walks as far as it can first)
  for (const r of [Math.max(4, Math.min(9, far)), 4, 3, 2, 1.3]) for (let k = 0, a = Math.random() * 7; k < 8; k++, a += Math.PI / 4) {
    const x = tgt.x + Math.cos(a) * r, z = tgt.z + Math.sin(a) * r, y = botSupportY(x, z, feet, 0.7, 0.9), [rx, rz] = resolvePosCollisions(x, z, y);
    if (!(Math.abs(y - feet) < 1) || Math.hypot(rx - x, rz - z) > 0.05) continue;
    Object.assign(bot, { x, z, y, risen: now + 600, _below: 0, _windup: 0 });
    _nextUp = now + 700;
    return;
  }
}
let _clawFree = {}, _deadWait = 0;      // (when the next claw may come at whom; _deadWait: since when they stand still, in the tower, because you are looking at something else)
function zombieThink(bot, dt, now) {
  const ls = !!(match && match.type === 'laststand');
  if (!match || match.over || _deadWait || (isDead && !ls)) { syncBotMesh(bot); return; }
  if (now < bot.risen) { syncBotMesh(bot); const m = remoteMeshes[bot.id]; if (m) m.position.y -= (bot.risen - now) / 600 * 1.9 * m.scale.y; return; }      // up out of the floor
  const tgt = zombieTargetFor(bot);
  if (!tgt) { syncBotMesh(bot); return; }
  let spd = bot.zSpeed || 3.4;
  if (Math.hypot(tgt.x - bot.x, tgt.z - bot.z) > 11) spd *= 1.5;      // (from far away they run; near you they shamble)
  if (bot.frostSlow != null) spd *= Math.max(0.15, bot.frostSlow / 100);
  if (now < (bot._chillUntil || 0)) spd *= 0.5;
  if (now < (bot._rootUntil || 0)) spd = 0;
  const me = tgt, tower = !!(match.zombie && match.zombie.tower), fy = bot.floorY || 0;
  if (!tower) { zombieDigs(bot, tgt, dt, now); if (now < bot.risen) return; }
  const dx = me.x - bot.x, dz = me.z - bot.z, dist = Math.hypot(dx, dz) || 0.001;
  bot.rotY = Math.atan2(-dx, -dz);
  if (dist > 1.25 && spd > 0 && !bot.yVel) {                    // (not while it is flung through the air; up on a crate it walks on)
    let tx = me.x, tz = me.z;
    const wp = tower ? towerNavPoint(bot, me.x, me.z) : botNavPoint(bot, { x: me.x, z: me.z, isPlayer: tgt.isPlayer });
    if (wp) { tx = wp.x; tz = wp.z; }
    const ddx = tx - bot.x, ddz = tz - bot.z, dd = Math.hypot(ddx, ddz) || 1;
    let nx = bot.x + ddx / dd * spd * dt, nz = bot.z + ddz / dd * spd * dt;
    for (const o of gameBots) {                              // bodies do not stack: lean off the one in front
      if (o === bot || o.dead || !o.zombie) continue;
      const ox = nx - o.x, oz = nz - o.z, od = Math.hypot(ox, oz);
      if (od < 0.7 && od > 0.001) { nx += ox / od * (0.7 - od) * 0.5; nz += oz / od * (0.7 - od) * 0.5; }
    }
    [nx, nz] = resolvePosCollisions(nx, nz, bot.y || 0);
    if (!tower) {                                          // (up there: along the floor, not over its edge)
      const y = botSupportY(nx, nz, bot.y || 0, 0.5, 0.9);
      if (Math.abs(y - (bot.y || 0)) < 1) bot.y = y; else if (bot.y > 0.6) { nx = bot.x; nz = bot.z; }
    }
    if (tower && botGroundYAt(nx, nz, bot.y || 0, 1.05, 2.2) < fy - 0.2) { nx = bot.x; nz = bot.z; }   // not over the hole
    if (!isBotOutOfBoundsXZ(nx, nz)) { bot.x = nx; bot.z = nz; }
  }
  // a claw: it winds up, and lands only if you are still there
  const sameLevel = Math.abs((me.y - 1.65) - (bot.y || 0)) < 1.6, whom = tgt.isPlayer ? myId : tgt.friend;
  if (!bot._windup && dist < (bot.reach || 1.75) && sameLevel && now - (bot.lastAtk || 0) > 900 && !(now < _clawFree[whom])) {
    bot._windup = now + 320;
    if (whom) _clawFree[whom] = now + 420;      // (a crowd round you takes turns: nine at once were a whole life in a second)
  }
  if (bot._windup && now >= bot._windup) {
    bot._windup = 0; bot.lastAtk = now;
    if (dist < (bot.big ? 2.8 : 2.2) && sameLevel) {
      if (tgt.isPlayer) botHitsMe(bot.id, 'zombie_claw'); else if (tgt.friend) mpSend({ t: 'claw', to: tgt.friend, by: bot.id }); else zombieClawsBot(bot, tgt.bot);
      spawnHitParticle(new THREE.Vector3(bot.x + dx / dist * 0.9, 1.3, bot.z + dz / dist * 0.9));
    }
  }
  syncBotMesh(bot);
}

function zombieClawsBot(z, a) {
  if (!a || a.dead) return;
  a.hp = Math.max(0, a.hp - 30);
  if (a.hp <= 0) {
    a.dead = true;
    socket.emit('hitBot', { botId: a.id, weapon: 'zombie_claw', bulletId: `zc_${Date.now()}`, killerId: z.id, headshot: true, instakill: true });
  }
}
const deadStayDown = bot => { if (bot.zombie) dropBot(bot); return false; };      // (their waves make new ones)
