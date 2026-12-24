// ══════════════════════════════════════════════════════════════════════════
// 🛡️ JUGGERNAUT. Eleven fighters, and each round ONE of them is the juggernaut: a bot, or you. He is twice the size, has
// 15,000 health and his own ordinary weapons; the other ten are the hunters, 300 health each, no respawns inside a round.
// The hunters win the round when he falls; he wins it when the last hunter does, or when the clock runs out. First side to
// four rounds takes the match. Everybody's turn comes round (the juggernaut is dealt from a shuffled bag of all eleven), and
// his health is a boss bar across the top of everyone's screen.
// You are always the 'ally' team in the code; the hunters are your team when the juggernaut is a bot, and the enemy when it
// is you. The match type stays 'arcade' so the lobby, the server and the rest of the arcade plumbing are untouched.
// ══════════════════════════════════════════════════════════════════════════
MODE_RULES.jugg = {
  botBack: () => false,
  back: () => ({ nextRound: true }),
  init() { match.jugg = { id: null, round: 0, wins: { hunters: 0, jugg: 0 }, bag: [], phase: 'wait', left: 0 }; },
  start: () => juggStartRound(),
  kill: (id, killer) => juggOnKill(id, killer),
  tick: dt => updateJugg(dt),
  clean: () => juggCleanup(),
  bar() {
    const J = match.jugg, goal = match.cfg.winsNeeded;
    return [`HUNTERS ${J.wins.hunters}/${goal}`, J.phase === 'fight' ? `ROUND ${J.round} · ${formatMatchTime(matchTimeUnlimited() ? Infinity : J.left)}` : modeName(), `${J.wins.jugg}/${goal} JUGGERNAUT`];
  },
  score: () => `Rounds  Hunters ${match.jugg.wins.hunters} – ${match.jugg.wins.jugg} Juggernaut`,
};
function juggHpOf(id) {
  if (id === myId) return isDead ? 0 : (players[myId] ? players[myId].hp : 0);
  const b = gameBots.find(x => x.id === id);
  return b && !b.dead ? Math.max(0, b.hp) : 0;
}
function updateJuggBoss() {
  const J = match && match.jugg;
  const U = bossBar();
  if (!J || !J.id || match.over) { U.root.style.display = 'none'; return; }
  const max = match.cfg.juggHp, hp = Math.min(max, juggHpOf(J.id));
  U.root.style.display = 'block';
  const nm = J.id === myId ? 'YOU' : ((players[J.id] && players[J.id].name) || 'JUGGERNAUT');
  const label = `JUGGERNAUT · ${nm}`;
  if (U.name.textContent !== label) U.name.textContent = label;
  const pct = (hp / max * 100).toFixed(2) + '%';
  U.fill.style.width = pct; U.ghost.style.width = pct;
  U.num.textContent = Math.ceil(hp).toLocaleString('en-US') + ' / ' + max.toLocaleString('en-US');
  U.num.style.textAlign = 'center';
}
function juggDressBot(bot, isJugg) {            // his plate and his size, or an ordinary hunter's body: the mesh is rebuilt each round
  const p = players[bot.id]; if (!p) return;
  p.skin = isJugg ? 'jugger' : bot.skin || 'default';
  const old = remoteMeshes[bot.id];
  if (old) { scene.remove(old); try { disposeBody(old); } catch (e) {} }
  spawnRemotePlayer({ ...p, team: bot.team, x: bot.x, z: bot.z });
  const mesh = remoteMeshes[bot.id];
  if (!mesh) return;
  armRemoteMesh(mesh, bot.weaponId);
  const s = isJugg ? match.cfg.juggScale : 1;
  mesh.scale.setScalar(s); mesh._bodyScale = s;
}
function juggAliveHunters() {
  const J = match.jugg; let n = (J.id !== myId && !isDead) ? 1 : 0;
  for (const b of gameBots) if (b.id !== J.id && !b.dead) n++;
  return n;
}
function juggAlive() { const id = match.jugg.id; if (id === myId) return !isDead; const b = gameBots.find(x => x.id === id); return !!b && !b.dead; }
function juggPick() {
  const J = match.jugg;
  if (!J.bag.length) {
    const ids = [myId, ...gameBots.map(b => b.id)];
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    if (ids.length > 1 && ids[ids.length - 1] === J.id) { [ids[0], ids[ids.length - 1]] = [ids[ids.length - 1], ids[0]]; }   // never the same one twice running (the bag is dealt from its end)
    J.bag = ids;
  }
  return J.bag.pop();
}
function juggStartRound() {
  const J = match.jugg, cfg = match.cfg; if (!J || match.over) return;
  J.round++; J.id = juggPick(); J.phase = 'fight';
  const human = J.id === myId;
  clearPlayerStatusEffects();
  for (const b of gameBots) clearBotStatusEffects(b);
  const hunterTeam = human ? 'enemy' : 'ally', juggTeam = human ? 'ally' : 'enemy';
  const hunters = gameBots.filter(b => b.id !== J.id);
  let hi = 0;
  const t0 = Date.now();
  for (const bot of gameBots) {
    const isJ = bot.id === J.id, hp = isJ ? cfg.juggHp : 300;
    const own = bot.spawnWeaponId || bot.weaponId, { mag = 30, reserve } = WEAPONS.find(w => w.id === own) || WEAPONS[0];
    Object.assign(bot, { team: isJ ? juggTeam : hunterTeam, maxHp: hp, weaponId: own, activeSlot: 'primary', state: 'chase', currentTargetId: null, lastShot: t0 + Math.random() * 1500,
      botAmmo: mag, botMag: mag, botReserve: (reserve === 0 ? 99999 : reserve) || 90, reloadUntil: 0, wanderAngle: Math.random() * Math.PI * 2 });
    if (players[bot.id]) Object.assign(players[bot.id], { team: bot.team, maxHp: hp });
    juggDressBot(bot, isJ);
    botUp(bot, botSideSpawn(isJ ? 0 : hi++, isJ ? 1 : hunters.length, bot.team), hp);
  }
  setPlayerBodyScale(human ? cfg.juggScale : 1);
  resetPlayerForRound();                         // health (15,000 if it is you), place, loadout, the server told
  socket.emit('setBossHp', { hp: human ? cfg.juggHp : 0 });
  camera.position.y = PLAYER_EYE_HEIGHT; window._crouchEye = PLAYER_EYE_HEIGHT; playerYVel = 0; slamState = null;
  match.roundActive = true; match.active = true;
  J.left = cfg.roundTimeLimit;
  grantSpawnShield(3000);
  requestPointerLockSafe();
  const who = human ? 'YOU' : ((players[J.id] && players[J.id].name) || 'A bot');
  showAnnouncement(`ROUND ${J.round}`, `First to ${cfg.winsNeeded} round wins`, '#ffffff', 2400);
  showAnnouncement('JUGGERNAUT', human ? `YOU are the juggernaut · ${cfg.juggHp.toLocaleString('en-US')} HP, twice the size · ten hunters are coming` : `${who} is the juggernaut · bring him down`, '#ff2222', 3200);
  updateMatchHUD(); updateJuggBoss();
}
function juggCheckRound() {
  const J = match && match.jugg; if (!J || J.phase !== 'fight' || !match.roundActive || match.over) return;
  if (!juggAlive()) juggEndRound('hunters', 'The juggernaut is down');
  else if (juggAliveHunters() === 0) juggEndRound('jugg', 'No hunters left');
}
function juggEndRound(winner, why) {
  const J = match.jugg, cfg = match.cfg;
  if (J.phase !== 'fight') return;
  J.phase = 'between'; match.roundActive = false; J.wins[winner]++;
  const humanIsJ = J.id === myId, humanWon = (winner === 'jugg') === humanIsJ;
  const score = `HUNTERS ${J.wins.hunters} – ${J.wins.jugg} JUGGERNAUT`;
  updateMatchHUD();
  if (J.wins[winner] >= cfg.winsNeeded) {
    showAnnouncement(humanWon ? 'VICTORY' : 'DEFEAT', `${why} · ${score}`, humanWon ? '#4cff4c' : '#ff5555', 3000);
    inMatch(3100, () => endMatch(humanWon ? 'ally' : 'enemy', `${winner === 'hunters' ? 'THE HUNTERS' : 'THE JUGGERNAUT'} TAKE IT ${J.wins.hunters} – ${J.wins.jugg}`));
    return;
  }
  showAnnouncement(humanWon ? 'ROUND WIN!' : 'ROUND LOST', `${why} · ${score}`, humanWon ? '#4cff4c' : '#ff5555', 2500);
  inMatch(4200, juggNextRound);
}
function juggNextRound() {
  resetMapStructures(activeMapName);
  socket.emit('mapStructureSync', { mapName: activeMapName, round: match.jugg.round + 1 });
  runCountdown(3, () => { if (match?.jugg && !match.over) juggStartRound(); });
}
function juggOnKill(targetId, killerId) {
  if (killerId && killerId !== targetId) match.ffaKills[killerId] = (match.ffaKills[killerId] || 0) + 1;
  updateMatchHUD(); juggCheckRound();
}
function updateJugg(dt) {
  const J = match.jugg; if (!J) return;
  updateJuggBoss();
  if (J.phase !== 'fight' || !match.roundActive) return;
  if (!matchTimeUnlimited()) { J.left -= dt; if (J.left <= 0) { J.left = 0; juggEndRound('jugg', 'Time ran out'); return; } }
  juggCheckRound();
  const sec = Math.ceil(J.left);
  if (sec !== J._hudSec) { J._hudSec = sec; updateMatchHUD(); }
}
function juggCleanup() {
  setPlayerBodyScale(1);
  if (_bossBar) _bossBar.root.style.display = 'none';
  try { socket.emit('setBossHp', { hp: 0 }); } catch (e) {}
}
