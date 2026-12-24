// SQUAD KING OF THE HILL: 33 squads of three or 25 squads of four on Vastlands. No lives to count: you come back
// after a wait that grows each time you die (10 s, 20 s, ... at most 60 s), beside a squadmate, but only while
// somebody in your squad stays alive. A whole squad down at once is wiped and out. The last squad standing wins.
//
// It is King of the Hill (type 'br') with squads on top. game.js asks this file who is in whose squad (bot targets)
// and leaves deaths to it. Solo against bots. Loads after game.js.
window.PVP_SQUAD = (() => {
  for (const [id, size, squads] of [['squad3', 3, 33], ['squad4', 4, 25]]) {
    GAME_MODE_CONFIGS[id] = { type: 'br', squad: size, squads, allies: size - 1, enemies: size * squads - size, mapSize: 440 };
  }
  const STEP = 10, MOST = 60;   // seconds

  let owner = null, of = new Map(), deaths = new Map(), due = new Map(), spots = new Map(), diedAt = 0, hud = null, announced = false;
  const on = () => !!(match && match.cfg && match.cfg.squad);
  const same = (a, b) => on() && a !== b && of.has(a) && of.get(a) === of.get(b);

  // Squadmates can't hurt each other.
  const baseBlocked = friendlyFireBlocked;
  friendlyFireBlocked = function (targetId, shooterId = myId) {
    return same(targetId, shooterId) || baseBlocked(targetId, shooterId);
  };

  const squadsLeft = () => new Set([...of].filter(([id]) => match.lives[id] > 0).map(([, n]) => n)).size;

  const baseHud = updateMatchHUD;
  updateMatchHUD = function () {
    baseHud.apply(this, arguments);
    if (!on() || !of.size) return;
    const mates = [...of].filter(([id, n]) => n === 0 && id !== myId);
    const up = mates.filter(([id]) => !gameBots.find(b => b.id === id)?.dead).length + (isDead ? 0 : 1);
    document.getElementById('match-left').textContent = `SQUAD ${up}/${match.cfg.squad} UP`;
    document.getElementById('match-center').textContent = 'SQUAD KING OF THE HILL';
    document.getElementById('match-right').textContent = `${squadsLeft()} SQUADS LEFT`;
  };

  // A patch of ground beside (x, z) that a fighter can stand on.
  function beside(x, z, y) {
    const land = MAP_TERRAIN[activeMapName];
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 8;
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, py = land ? land(px, pz) : 0;
      if (!floorExistsAt(px, pz) || land?.unsafe?.(px, pz)) continue;
      if (wallColliders.some(c => px > c.min.x - 0.8 && px < c.max.x + 0.8 && pz > c.min.z - 0.8 && pz < c.max.z + 0.8 && c.max.y > py + 0.6 && c.min.y < py + 2.2)) continue;
      return { x: px, y: py, z: pz };
    }
    return { x, y, z };
  }

  function moveBot(bot, at) {
    bot.x = at.x; bot.z = at.z; bot.y = at.y;
    syncBotMesh(bot, { visible: true, resetPose: true });
  }

  // Deal everybody into squads (you and your allies first) and stand each squad together.
  function form() {
    const size = match.cfg.squad;
    owner = match; of = new Map([[myId, 0]]); deaths = new Map(); due = new Map(); spots = new Map(); announced = false;
    gameBots.forEach((bot, i) => of.set(bot.id, Math.floor((i + 1) / size)));
    for (const id of of.keys()) match.lives[id] = 1;   // 1 = still in the match
    const leaders = new Map([[0, { x: camera.position.x, y: camera.position.y - PLAYER_EYE_HEIGHT, z: camera.position.z }]]);
    for (const bot of gameBots) {
      const n = of.get(bot.id), lead = leaders.get(n);
      if (lead) moveBot(bot, beside(lead.x, lead.z, lead.y));
      else leaders.set(n, { x: bot.x, y: bot.y || 0, z: bot.z });
    }
  }

  // Where to come back: beside a living squadmate.
  function spotFor(id) {
    for (const [other, n] of of) {
      if (other === id || n !== of.get(id)) continue;
      if (other === myId) { if (!isDead) return beside(camera.position.x, camera.position.z, camera.position.y - PLAYER_EYE_HEIGHT); continue; }
      const bot = gameBots.find(b => b.id === other);
      if (bot && !bot.dead) return beside(bot.x, bot.z, bot.y || 0);
    }
    return brSpawnSpot();
  }

  function revive(id) {
    const at = spotFor(id);
    spots.set(id, at);
    if (id === myId) {
      exitSpectator();
      isDead = false;
      if (players[myId]) Object.assign(players[myId], { hp: 300, dead: false });
      updateHealthHUD(300);
      resetCombatResources();
      camera.position.set(at.x, at.y + PLAYER_EYE_HEIGHT, at.z);
      for (const screen of ['death-screen', 'waiting-screen']) document.getElementById(screen).style.display = 'none';
      grantSpawnShield(3000);
      socket.emit('readyRespawn', { x: at.x, z: at.z, mode: currentModeId() });
      requestPointerLockSafe();
      return;
    }
    const bot = gameBots.find(b => b.id === id);
    if (!bot) return;
    Object.assign(bot, { hp: 300, prevHp: 300, dead: false, stuckTimer: 0, state: 'chase', weaponId: bot.spawnWeaponId || bot.weaponId,
                         lastShot: Date.now() + 800 + Math.random() * 1000 });
    if (players[id]) Object.assign(players[id], { hp: 300, dead: false, weaponId: bot.weaponId });
    moveBot(bot, at);
    socket.emit('forceRespawnBot', { id, x: at.x, z: at.z, weaponId: bot.weaponId });
  }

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

  function tick() {
    if (!on() || match.over) { setHud(''); if (!on()) owner = null; return; }
    if (owner !== match) {
      if (gameBots.length < match.cfg.allies + match.cfg.enemies) return;   // still being spawned
      form();
    }
    if (!match.roundActive) return;
    if (!announced) {
      announced = true;
      showAnnouncement('SQUAD KING OF THE HILL', `${match.cfg.squads} squads of ${match.cfg.squad} · a wiped squad is out`, '#ffaa44', 3200);
      updateMatchHUD();
    }
    const now = Date.now();
    const squads = new Map();
    for (const [id, n] of of) {
      if (match.lives[id] <= 0) continue;
      const dead = id === myId ? isDead : !!gameBots.find(b => b.id === id)?.dead;
      const s = squads.get(n) || squads.set(n, { ids: [], up: 0 }).get(n);
      s.ids.push({ id, dead });
      if (!dead) s.up++;
    }
    let changed = false;
    for (const [n, s] of squads) {
      if (!s.up) {   // wiped: out for good
        for (const f of s.ids) { match.lives[f.id] = 0; due.delete(f.id); }
        changed = true;
        if (n === 0) { setHud(''); endMatch('enemy', 'YOUR SQUAD WAS WIPED'); return; }
        continue;
      }
      for (const f of s.ids) {
        if (!f.dead) { due.delete(f.id); continue; }
        const at = due.get(f.id);
        if (at == null) {
          const times = (deaths.get(f.id) || 0) + 1;
          deaths.set(f.id, times);
          due.set(f.id, now + Math.min(MOST, STEP * times) * 1000);
          if (f.id === myId) diedAt = now;
          changed = true;
        } else if (now >= at) {
          due.delete(f.id);
          revive(f.id);
          changed = true;
        }
      }
    }
    if (changed) updateMatchHUD();
    if (squadsLeft() === 1 && match.lives[myId] > 0) { setHud(''); endMatch('ally', 'LAST SQUAD STANDING!'); return; }
    if (isDead && due.has(myId) && now - diedAt > 1500 && !spectatorState) { enterSpectator(); releasePointer(); }
    setHud(isDead && due.has(myId) ? I18N.t('Back in {n} s', { n: Math.max(1, Math.ceil((due.get(myId) - now) / 1000)) }) + '\n' + I18N.t('if your squad survives') : '');
  }
  setInterval(tick, 200);

  // The game's own respawn handler picks a spot of its own: put them back where the squad wants them.
  socket.on('playerRespawned', p => {
    const at = on() && p && !p.autoRespawn && spots.get(p.id);
    if (!at) return;
    spots.delete(p.id);
    if (p.id === myId) camera.position.set(at.x, at.y + PLAYER_EYE_HEIGHT, at.z);
    else { const bot = gameBots.find(b => b.id === p.id); if (bot) moveBot(bot, at); }
  });

  return { same, on };
})();
