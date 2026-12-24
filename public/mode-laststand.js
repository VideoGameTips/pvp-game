// ═════════════════════════════════════════════════════════════════════
// 🧟 LAST STAND. Endless waves of the dead (the same zombies as Zombie Tower: they skip the bot AI, walk the route to whatever is
// nearest and claw it) against you and three teammates, who are bots with ordinary guns and fight back. You hold the Battlefield's
// farmhouse. The dead go for whichever of you is closest, so the team is a wall, not a crowd of targets. A teammate who falls stays
// down until the wave is over, then comes back ("reinforcements"), and you come back 6 s after you fall as long as one of them is
// still up; the match is lost when you are down and nobody is left to stand. Between waves: a little health, and a full magazine.
// ═════════════════════════════════════════════════════════════════════
const LS_PLAYER = [0, 0], LS_ALLIES = [[-6, -3], [6, -3], [0, 5]];
const LS_FIRST_MS = 5000, LS_BREAK_MS = 7000, LS_CAP = 30, LS_HEAL = 60, LS_RESPAWN_MS = 6000, LS_MAX_MS = 75000;
let lastStandState = null;
MODE_RULES.laststand = {
  botBack: deadStayDown,      // (your teammates come back when the wave is over)
  back: () => lsAlliesUp() ? { ms: LS_RESPAWN_MS, place: MODE_RULES.laststand.enter, shield: 3000 } : { text: 'Your whole team is down' },
  enter() { camera.position.set(LS_PLAYER[0], 1.65, LS_PLAYER[1]); faceToward(0, -30); },      // in the farmhouse
  botSpot(i, team) { const [x, z] = LS_ALLIES[i % LS_ALLIES.length]; return team === 'ally' && { x, z }; },
  init: () => initLastStand(),
  kill: (id, killer) => onLastStandKill(killer, id),
  tick(dt) { if (match.roundActive) updateLastStand(dt); },
  clean: () => lsCleanup(),
  bar() {
    const L = lastStandState, team = gameBots.filter(b => !b.zombie && b.team === 'ally'), next = Math.max(0, Math.ceil((L.nextWaveAt - Date.now()) / 1000));
    return [L.wave ? `WAVE ${L.wave}` : modeName(), L.phase === 'fight' ? `${zombiesUp() + L.toSpawn} LEFT` : L.started ? `NEXT WAVE ${next}s` : 'GET READY', `TEAM ${team.filter(b => !b.dead).length + (isDead ? 0 : 1)}/${team.length + 1}`];
  },
  score: () => `Waves survived: ${Math.max(0, lastStandState.wave - 1)}  ·  Zombies killed: ${lastStandState.kills}  ·  Best: wave ${lastStandState.best}`,
};
function lsWaveSize(w) { return Math.round(zombieWaveSize(w) * 1.5); }       // four of you: more of them
function initLastStand() {
  let best = 0; try { best = parseInt(localStorage.getItem('pvp_laststand_best') || '0', 10) || 0; } catch (e) {}
  lastStandState = { wave: 0, phase: 'break', started: false, nextWaveAt: 0, toSpawn: 0, nextSpawnAt: 0, waveStartedAt: 0, kills: 0, best };
  match.zombie = { wave: 0, kills: 0, n: 0, tower: null, storyLock: false };   // (zombieSpawn counts its zombies on this)
}
function lsAlliesUp() { return gameBots.some(b => !b.zombie && b.team === 'ally' && !b.dead); }
function lsCleanup() { for (const b of gameBots.slice()) if (b.zombie) dropBot(b); }      // (the state stays: the rankings read the wave from it after the match)
function lsWipeCheck() {
  const L = lastStandState;
  if (!L || !match || match.over || L.wiped || !isDead || lsAlliesUp()) return;
  L.wiped = true;
  inMatch(900, () => {
    showAnnouncement('OVERRUN', `Your team is down · wave ${L.wave}`, '#ff2222', 3000);
    inMatch(1600, () => endMatch('enemy', `OVERRUN on wave ${L.wave} · ${L.kills} zombies killed`));
  });
}
function onLastStandKill(killerId, targetId) {
  const L = lastStandState; if (!L || !match) return;
  const bot = gameBots.find(b => b.id === targetId);
  if (bot && bot.zombie) {
    L.kills++; match.zombie.kills = L.kills;
    if (killerId === myId) match.ffaKills[myId] = (match.ffaKills[myId] || 0) + 1;
    inMatch(2600, () => dropBot(bot));                  // the body lies there a moment
    updateMatchHUD();
    return;
  }
  lsWipeCheck();
}
function lsRevive() {                                                  // reinforcements: the fallen come back at the farmhouse
  let i = 0;
  for (const bot of gameBots) {
    if (bot.zombie || bot.team !== 'ally') continue;
    const sp = LS_ALLIES[(i++) % LS_ALLIES.length];
    const was = bot.dead;
    bot.hp = Math.min(bot.maxHp || 300, was ? (bot.maxHp || 300) : bot.hp + LS_HEAL * 2);
    if (!was) { if (players[bot.id]) players[bot.id].hp = bot.hp; continue; }
    bot.dead = false; bot.prevHp = bot.hp; bot.stuckTimer = 0; bot.state = 'chase'; bot.x = sp[0]; bot.z = sp[1];
    if (players[bot.id]) { players[bot.id].hp = bot.hp; players[bot.id].dead = false; }
    syncBotMesh(bot, { visible: true, resetPose: true });
    socket.emit('forceRespawnBot', { id: bot.id, x: bot.x, z: bot.z, weaponId: bot.weaponId });
  }
}
function updateLastStand(dt) {
  const L = lastStandState; if (!L || !match || match.over) return;
  const now = Date.now();
  if (!L.started) {
    L.started = true; L.nextWaveAt = now + LS_FIRST_MS;
    showAnnouncement('LAST STAND', 'Hold the farmhouse · your team is with you', '#ff9944', 2800);
  }
  lsWipeCheck();
  const alive = zombiesUp();
  if (L.phase === 'break') {
    if (now >= L.nextWaveAt) {
      L.wave++; L.phase = 'fight'; L.toSpawn = lsWaveSize(L.wave); L.waveStartedAt = now; L.nextSpawnAt = now; match.zombie.wave = L.wave;
      if (L.wave > L.best) { L.best = L.wave; try { localStorage.setItem('pvp_laststand_best', String(L.best)); } catch (e) {} }
      showAnnouncement(`WAVE ${L.wave}`, `${L.toSpawn} zombies · ${Math.round(zombieHpFor(L.wave))} HP each`, '#66dd66', 2200);
      playSoundEvent('hitmarker', { volume: 0.8, minGap: 0, tier: 'orange' });
    }
    updateMatchHUD();
    return;
  }
  if (L.toSpawn > 0 && alive < LS_CAP && now >= L.nextSpawnAt) {
    zombieSpawn(); L.toSpawn--;
    L.nextSpawnAt = now + Math.max(300, 900 - L.wave * 35);
  }
  const waveOver = L.toSpawn === 0 && alive === 0;
  if (waveOver || (L.toSpawn === 0 && now - L.waveStartedAt > LS_MAX_MS)) {
    L.phase = 'break'; L.nextWaveAt = now + (waveOver ? LS_BREAK_MS : 800);
    if (waveOver) {
      const me = players[myId];
      if (me && me.hp > 0 && !isDead) { const to = Math.min(matchMaxHp(), me.hp + LS_HEAL); socket.emit('healSelf', { amount: to - me.hp }); me.hp = to; updateHealthHUD(to); }
      lsRevive();
      if (!isDead) { try { resetCombatResources(); } catch (e) {} }                        // a full magazine, and the pockets filled
      showAnnouncement(`WAVE ${L.wave} CLEARED`, `+${LS_HEAL} HP · full ammo · teammates back on their feet`, '#aaffaa', 2200);
    }
  }
  updateMatchHUD();
}
