// SQUAD WIPE (3v3 and 4v4). You come back after a wait that grows each time you die (10 s, 20 s, ... at most 60 s),
// but only while somebody on your team stays alive. A whole team down at once is wiped, and that ends the match.
//
// It is an elimination match (one round to win, no round clock) with respawns added, so dying, spectating a
// teammate and "that team has nobody left" all come from game.js. Loads after game.js.
(() => {
  for (const [id, mates] of [['squad3', 3], ['squad4', 4]]) {
    GAME_MODE_CONFIGS[id] = { type: 'elim', squad: true, allies: mates - 1, enemies: mates, winsNeeded: 1, roundTimeLimit: 0 };
  }
  const STEP = 10, MOST = 60;   // seconds

  let owner = null, round = 0, deaths, due, hud = null, announced = false;
  function reset() { owner = match; round = match.round || 1; deaths = new Map(); due = new Map(); announced = false; }

  function setHud(text) {
    if (!hud) {
      if (!text) return;
      hud = document.createElement('div');
      hud.style.cssText = 'position:fixed;left:50%;top:22%;transform:translateX(-50%);z-index:60;pointer-events:none;'
        + 'font:bold 20px monospace;color:#fff;text-align:center;white-space:pre;text-shadow:0 2px 6px #000;';
      document.body.appendChild(hud);
    }
    hud.textContent = text;
    hud.style.display = text ? 'block' : 'none';
  }

  function reviveMe() {
    resetPlayerForRound();   // (also tells the server you are alive again)
    match.playerAlive = true;
    grantSpawnShield(3000);
    requestPointerLockSafe();
  }

  function reviveBot(bot) {
    const side = gameBots.filter(b => b.team === bot.team);
    const at = botSideSpawn(side.indexOf(bot), side.length, bot.team);
    bot.x = at.x; bot.z = at.z;
    bot.dead = false; bot.hp = 300; bot.prevHp = 300; bot.stuckTimer = 0; bot.state = 'chase';
    bot.weaponId = bot.spawnWeaponId || bot.weaponId;
    bot.lastShot = Date.now() + 800 + Math.random() * 1000;
    if (players[bot.id]) Object.assign(players[bot.id], { hp: 300, dead: false, weaponId: bot.weaponId });
    syncBotMesh(bot, { visible: true, resetPose: true });
    (bot.team === 'ally' ? match.aliveAllies : match.aliveEnemies).add(bot.id);
    socket.emit('forceRespawnBot', { id: bot.id, x: bot.x, z: bot.z, weaponId: bot.weaponId });
  }

  function tick() {
    if (!match || !match.cfg.squad || match.over) { owner = null; setHud(''); return; }
    if (owner !== match || round !== (match.round || 1)) reset();
    if (!match.roundActive) { due.clear(); setHud(''); return; }   // countdown, or a team has just been wiped
    if (!announced) {
      announced = true;
      showAnnouncement('SQUAD WIPE', 'Stay alive: a wiped team loses', '#ffffff', 2800);
    }
    // Each machine brings back only who it runs: you, and (for the host, or against bots) the bots.
    const mine = [{ id: myId, dead: isDead, revive: reviveMe }];
    if (!mpGuest()) for (const bot of gameBots) mine.push({ id: bot.id, dead: bot.dead, revive: () => reviveBot(bot) });
    const now = Date.now();
    for (const f of mine) {
      if (!f.dead) { due.delete(f.id); continue; }
      const at = due.get(f.id);
      if (at == null) {
        const n = (deaths.get(f.id) || 0) + 1;
        deaths.set(f.id, n);
        due.set(f.id, now + Math.min(MOST, STEP * n) * 1000);
      } else if (now >= at) {
        due.delete(f.id);
        f.revive();
      }
    }
    setHud(isDead && due.has(myId)
      ? `BACK IN ${Math.max(1, Math.ceil((due.get(myId) - now) / 1000))}\nif your team survives` : '');
  }
  setInterval(tick, 200);

  // Somebody revived on another machine counts as alive again here.
  socket.on('playerRespawned', p => {
    if (!match || !match.cfg.squad || !match.aliveAllies || !p || p.autoRespawn || p.id === myId) return;
    const team = gameBots.find(b => b.id === p.id)?.team || players[p.id]?.team;
    if (team) (team === 'ally' ? match.aliveAllies : match.aliveEnemies).add(p.id);
  });
})();
