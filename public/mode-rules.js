// What each mode does at the moments of a match. game.js runs the match (countdown, every frame, a death, the end) and asks this table:
// it knows no mode by name. A mode's row stands beside the mode's own code; here are the rounds, the races and King of the Hill,
// party-modes.js has the small ones, and dice, zombies, juggernaut, frontlines, bosses, Hold the Farm and D-Day are in game.js.
//   map, enter(), botSpot(i, team)   its own map; puts you in your place; where bot number i of a side begins ({ x, z })
//   init()               the match has just been made, the countdown is still to come
//   start()              the countdown is over
//   kill(id, killer)     somebody died
//   tick(dt)             every frame of the match
//   timeUp()             the match clock ran out
//   bar()                the words at the top: [left, middle, right, colour of the middle]
//   back()               after your own death: { ms, place, shield, refit } back by itself (change: true, with a button to swap your gear first) |
//                        { pick: ms } the loadout first |
//                        { nextRound } wait and watch | { watch: ms } out for good | { text } the match is ending
//   botBack(bot)         false: a fallen bot stays down until the mode says otherwise
//   holds()              what is in your hands, { slot: id }, and nothing else of yours | dealt: the two things the mode gives you
//   score()              the line under the result
//   clean()              puts away everything the mode made
//   own                  the mode tells its own story: no bar, no death card, no countdown
//   practice, teamMvp, liveLoadout: nothing is won here | the winners' best player is shown | the kit can be changed at the start
const MODE_RULES = { campaign: { own: true, kill: id => window.PVP_UNDERWORLD?.death(id) }, backrooms: { own: true, holds: () => ({ melee: 'fists' }) } }, NO_RULES = {};
function modeRules() { return (match && MODE_RULES[match.arcade || match.type]) || NO_RULES; }
const rulesOf = cfg => MODE_RULES[cfg?.subtype || cfg?.type] || NO_RULES;      // (before there is a match)
function modeName() { return PVP_SETS.label(currentModeId()); }

// A timer that belongs to this match: once it is over, left or played again, nothing happens.
function inMatch(ms, fn) {
  const owner = match, epoch = matchEpoch;
  return setTimeout(() => { if (owner && match === owner && matchEpoch === epoch && !owner.over) fn(); }, ms);
}
// At the end, or when you walk out of it: once.
function cleanMatch() {
  if (!match || match.cleaned) return;
  match.cleaned = true;
  clearDeployed();
  try { modeRules().clean?.(); } catch (e) { console.error('[match] tidying up', e); }
  rngRestore(match.dice); rngRestore(match.roulette);      // your own things are back in your bag
  if (match.broughtKit) ({ primary: selectedPrimaryIdx, secondary: selectedSecondaryIdx, melee: selectedMeleeIdx, support: selectedSupportIdx } = match.broughtKit);
}
function matchClock() { return formatMatchTime(matchTimeUnlimited() ? Infinity : match.timeLeft); }
const countKill = (id, killer) => { if (killer && killer !== id) match.ffaKills[killer] = (match.ffaKills[killer] || 0) + 1; };
const topBotKills = () => Math.max(0, ...gameBots.map(b => match.ffaKills[b.id] || 0));
const teamSpawn = (spread, depth) => () => placePlayerAtTeamSpawn(localPlayerTeam(), spread, depth);

// ── What you may hold ──────────────────────────────────────────────────────────────────────────────────────────────────
// The slots on the screen, the keys 1-4, the wheel, the touch buttons, quick melee and the hints all ask slotOpen. Whatever puts something in
// your hands (a new life, a key, the end of a quick melee) goes through equipActiveSlot, and that through holdOnlyWhatFits.
const HELD_SLOTS = ['primary', 'secondary', 'melee', 'support'];
const HOLDS_OF_KIT = { m4_tower: { primary: 'm4a1_arena', support: 'frag' }, obby_doublejump: { melee: 'lightsabre' } };
function modeHolds() {      // { slot: id }, or null: whatever you brought
  if (match?.over || match?.cleaned) return null;
  return match && modeRules().holds?.() || HOLDS_OF_KIT[(match?.cfg || selectedModeConfig)?.fixedKit] || null;
}
function slotOpen(slot) {
  const kit = rngKit(), holds = modeHolds();
  if (kit) return !!kit.slots[HELD_SLOTS.indexOf(slot)];      // (two things, once the mode has given them to you)
  return !holds || slot in holds;
}
function takeSlot(slot) {
  if (!slotOpen(slot)) return;
  activeSlot = slot;
  equipActiveSlot();
}
function holdOnlyWhatFits() {
  const holds = modeHolds(), at = (list, id) => list.findIndex(x => x.id === id);
  if (!holds) return;
  if (match) match.broughtKit ||= { primary: selectedPrimaryIdx, secondary: selectedSecondaryIdx, melee: selectedMeleeIdx, support: selectedSupportIdx };
  if (!(activeSlot in holds)) activeSlot = Object.keys(holds)[0];
  if (holds.primary) selectedPrimaryIdx = at(WEAPONS, holds.primary);
  if (holds.secondary) selectedSecondaryIdx = at(WEAPONS, holds.secondary);
  if (holds.melee) selectedMeleeIdx = at(MELEE_ITEMS, holds.melee);
  if (holds.support) selectedSupportIdx = at(SUPPORT_ITEMS, holds.support);
}
// What the mode gives you, loaded and in your hand at once: when the countdown begins, and whenever it becomes something else.
function takeModeKit() {
  const { dealt, holds } = modeRules();
  if (!dealt && !holds) return;
  if (holds) holdOnlyWhatFits();
  for (const id of holds ? Object.values(holds()) : []) {
    const i = WEAPONS.findIndex(w => w.id === id);
    if (i >= 0) weaponAmmo[i] = { ammo: WEAPONS[i].mag, reserve: WEAPONS[i].reserve };
  }
  _equipInstant = true;
  try { equipActiveSlot(); } finally { _equipInstant = false; }
}

// While the match is about to begin, and in its first three seconds, no teammate stands right in front of your eyes: they step aside.
function keepViewClear(dt) {
  const fx = -Math.sin(euler.y), fz = -Math.cos(euler.y), me = camera.position, feet = playerFeetY();
  for (const b of gameBots) {
    if (b.dead || b.team !== 'ally' || b.squad || Math.abs((b.y || 0) - feet) > 2) continue;
    const dx = b.x - me.x, dz = b.z - me.z, ahead = dx * fx + dz * fz, side = dx * -fz + dz * fx;
    if (ahead < -.8 || ahead > 4.5 || Math.abs(side) > 3.2) continue;
    const step = 8 * dt, way = side < 0 ? -1 : 1;
    for (const to of [way, -way]) {      // (the other way round when there is a wall)
      const [x, z] = resolvePosCollisions(b.x - fz * to * step, b.z + fx * to * step, b.y || 0);
      if (Math.hypot(x - b.x, z - b.z) < step * .5) continue;
      b.x = x; b.z = z;
      break;
    }
    syncBotMesh(b);
  }
}

// ── After your own death ────────────────────────────────────────────────────────────────────────────────────────────
// Every way to die ends up here (a bot, another player, a fall, the map), once the mode has counted it.
let deathsOfMine = 0;
function afterMyDeath(killerId, weaponId) {
  const rules = modeRules();
  if (!match || match.over || rules.own) return;
  const way = (!match.tiebreaker && rules.back?.()) || {}, mine = ++deathsOfMine;
  // (a replay somebody asked for in the settings is seen to its end; the look through the killer's eyes is not waited for)
  const then = (ms, fn) => inMatch(ms, () => runAfterReplay(() => { if (isDead && mine === deathsOfMine && !match?.over) fn(); }));
  startKillcam(killerId, weaponId);
  showDeathCard(killerId, way);
  if (way.ms) then(way.ms, () => comeBack(way));
  else if (way.pick) then(way.pick, () => { stopKillerView(); hideDeathCard(); showLoadoutScreen('death'); });
  else if (way.watch) then(way.watch, () => { stopKillerView(); enterSpectator(); });
  else if (way.nextRound) watchEliminationRound();
}
// The card's button, or L: choose something else first. From then on only READY brings you back.
function changeGearFirst() {
  if (!isDead || !match || match.over || isLoadoutOpen() || match.tiebreaker || !modeRules().back?.().change) return false;
  deathsOfMine++;
  stopKillcam(); stopKillerView(); hideDeathCard();
  showLoadoutScreen('death');
  return true;
}
// 5v5, 10v10 and free for all: three seconds, then in again with what you had. (Against real players: the page and its clock.)
const backInThree = () => mpMatch() ? { pick: 2500 } : { ms: 3000, place: () => placePlayerAtTeamSpawn(), shield: 3000, change: true };
function runAfterReplay(fn) { if (KILLCAM.active) _afterKillcam.push(fn); else fn(); }
let cameBackAt = -1e9;
function comeBack({ place, shield = 2000, refit }) {
  isDead = false; _diedAt.delete(myId);
  stopKillerView(); exitSpectator(); hideDeathCard();
  const me = players[myId], hp = matchMaxHp();
  if (me) { me.hp = hp; me.dead = false; }
  updateHealthHUD(hp);
  resetCombatResources();
  place();
  refit?.();
  cameBackAt = performance.now();
  document.getElementById('waiting-screen').style.display = 'none';
  socket.emit('readyRespawn', { x: camera.position.x, z: camera.position.z, mode: currentModeId() });
  grantSpawnShield(shield);
  if (!isLoadoutOpen()) requestPointerLockSafe();
}
// A fallen bot is back on its feet at { x, z, y? }.
function botUp(bot, at, hp = 300) {
  Object.assign(bot, { x: at.x, z: at.z, hp, prevHp: hp, dead: false, stuckTimer: 0, weaponId: bot.weaponId });
  if (at.y != null) bot.y = at.y;
  _diedAt.delete(bot.id);
  if (players[bot.id]) Object.assign(players[bot.id], { hp, dead: false, weaponId: bot.weaponId });
  syncBotMesh(bot, { visible: true, resetPose: true });
  socket.emit('forceRespawnBot', { id: bot.id, x: bot.x, z: bot.z, hp, weaponId: bot.weaponId });
}
function botUpIn(ms, id, spot) {
  const bot = resolveBot(id);
  if (bot) inMatch(ms, () => { if (bot.dead) botUp(bot, spot(bot)); });
}

// ── Rounds: 1v1, 2v2, 3v3. Nobody comes back inside a round; the first to winsNeeded of them wins ───────────────────
MODE_RULES.elim = {
  teamMvp: true, liveLoadout: true,
  botBack: () => false,
  back: () => ({ nextRound: true }),
  start() {
    const up = team => new Set(gameBots.filter(b => b.team === team && !b.dead).map(b => b.id));
    match.aliveAllies = up('ally'); match.aliveEnemies = up('enemy'); match.playerAlive = !isDead;
    // The other real players are not in gameBots, and neither are the bots of a guest: the host's stand in `players`.
    for (const o of pvpMatch?.opponents || []) if (o.socketId) (o.team === pvpMatch.team ? match.aliveAllies : match.aliveEnemies).add(o.socketId);
    if (mpGuest()) for (const [id, p] of Object.entries(players)) if (p?.isBot && !p.dead) (p.team === 'ally' ? match.aliveAllies : match.aliveEnemies).add(id);
    resetKillChain();
    _killfeedChains.clear();
    match._aceRound = { remaining: new Set(match.aliveEnemies), total: match.aliveEnemies.size };
    match.roundTimeLeft = match.cfg.roundTimeLimit || 0;
    showAnnouncement(`ROUND ${match.round}`, `First to ${match.cfg.winsNeeded} round wins`, '#ffffff', 2800);
  },
  kill(id) {
    if (id === myId) match.playerAlive = false;
    match.aliveAllies.delete(id); match.aliveEnemies.delete(id);
    checkElimRound();
  },
  tick(dt) {
    if (!match.roundActive || matchTimeUnlimited() || !(match.roundTimeLeft > 0)) return;
    match.roundTimeLeft = Math.max(0, match.roundTimeLeft - dt);
    if (!match.roundTimeLeft && !mpGuest()) elimRoundTimeUp();      // (with other real players the host calls it)
  },
  bar() {
    const { roundWins: w, cfg, round, roundTimeLeft: t } = match, live = match.roundActive && t > 0, free = matchTimeUnlimited();
    return [`YOUR TEAM  ${w.ally}/${cfg.winsNeeded}`, live ? `R${round}  ·  ${formatMatchTime(free ? Infinity : t)}` : `R${round}`, `${w.enemy}/${cfg.winsNeeded}  ENEMY`, live && !free && t < 10 ? '#ff5555' : ''];
  },
  score: () => `Rounds  ${match.roundWins.ally} – ${match.roundWins.enemy}`,
};
function checkElimRound() {
  if (!match?.roundActive || mpGuest()) return;
  const we = match.playerAlive || match.aliveAllies.size > 0, they = match.aliveEnemies.size > 0;
  if (!we || !they) elimRoundOver(we ? 'ally' : they ? 'enemy' : null);
}
// The clock ran out: the side with more health left takes the round.
function elimRoundTimeUp() {
  const hp = { ally: isDead ? 0 : players[myId]?.hp ?? 0, enemy: 0 };
  for (const b of gameBots) if (!b.dead && b.team in hp) hp[b.team] += b.hp;
  if (mpMatch()) for (const [id, p] of Object.entries(players)) if (id !== myId && p && !p.isBot && !p.dead && p.team in hp) hp[p.team] += p.hp || 0;
  const a = Math.round(hp.ally), e = Math.round(hp.enemy), winner = hp.ally > hp.enemy ? 'ally' : hp.enemy > hp.ally ? 'enemy' : null;
  elimRoundOver(winner, !winner ? `TIMEOUT · Both at ${a} HP` : winner === 'ally' ? `TIMEOUT · HP ${a} vs ${e}` : `TIMEOUT · HP ${e} vs ${a}`);
}
function elimRoundOver(winner, note = null) {      // winner: null for a draw, and the round is played again
  match.roundActive = false;
  if (winner) match.roundWins[winner]++;
  mpSendRound(winner, note);
  elimRoundShow(winner, note);
}
function elimRoundShow(winner, note, wait = 3100) {
  updateMatchHUD();
  if (!winner) { showAnnouncement('DRAW', note || 'Round replayed', '#aaaaaa', 2500); scheduleElimRestart(null); return; }
  const w = match.roundWins, won = winner === 'ally', last = w[winner] >= match.cfg.winsNeeded, score = `${w.ally} – ${w.enemy}`;
  showAnnouncement(last ? won ? 'YOUR TEAM WINS!' : 'ENEMY WINS!' : won ? 'ROUND WIN!' : 'ROUND LOST', note || (last ? score : `Score ${score}`), won ? '#4cff4c' : '#ff5555', last ? 3000 : 2500);
  if (last) inMatch(wait, () => endMatch(winner)); else scheduleElimRestart(winner);
}

// ── Teams race to a number of kills: 5v5, 10v10, the towers, Base Raid ──────────────────────────────────────────────
const isRaid = () => match.cfg.forcedMap === 'base_raid';
MODE_RULES.race = {
  teamMvp: true, liveLoadout: true,
  back: () => match.cfg.autoRespawn
    ? { ms: 1600, place: teamSpawn(28, 40), shield: 1800, refit: () => { if (match.cfg.fixedKit === 'm4_tower') applyM4TowerKit(); } }
    : backInThree(),
  start() {
    const { killGoal, timeLimit } = match.cfg;
    if (isRaid()) showAnnouncement('BASE RAID', `Storm the compound · clear ${killGoal} guards`, '#55ffaa', 3200);
    else showAnnouncement('MATCH START', `First to ${killGoal} kills · ${formatMatchTime(timeLimit)}`, '#ffffff', 2800);
  },
  kill(id, killer) {
    if (mpGuest()) return;      // the host keeps the score and sends it
    const team = killer === id ? null : killer === myId ? 'ally' : (gameBots.find(b => b.id === killer) || (players[killer]?.isBot ? null : players[killer]))?.team;
    if (team) match.teamKills[team === 'ally' ? 'ally' : 'enemy']++;
    if (mpHost()) mpSend({ t: 'score', kills: absPair(match.teamKills) });
    for (const side of ['ally', 'enemy']) if (match.teamKills[side] >= match.cfg.killGoal) { endMatch(side, 'KILL GOAL REACHED'); return; }
    updateMatchHUD();
  },
  timeUp() {
    const { ally, enemy } = match.teamKills;
    if (ally !== enemy) endMatch(ally > enemy ? 'ally' : 'enemy', 'TIME UP · Most kills wins');
    else if (mpMatch()) endMatch(null, 'TIME UP · a draw');      // (the tiebreaker is you against one bot: no shape for teams of real players)
    else startTiebreaker();
  },
  bar: () => [`ALLY  ${match.teamKills.ally}/${match.cfg.killGoal}`, matchClock(), `${match.teamKills.enemy}/${match.cfg.killGoal}  ENEMY`],
  score() {
    const { ally, enemy } = match.teamKills, goal = match.cfg.killGoal;
    return isRaid() ? `Raid progress  Guards cleared ${ally}/${goal}  ·  Team losses ${enemy}` : `Kills  Your Team ${ally}  ·  Enemy ${enemy}  (goal ${goal})`;
  },
};

// ── Everybody for themselves: the most kills when the time is up ────────────────────────────────────────────────────
MODE_RULES.ffa = {
  liveLoadout: true,
  back: backInThree,
  start() { showAnnouncement('MATCH START', `Most kills in ${formatMatchTime(match.cfg.timeLimit)}`, '#ffffff', 2800); },
  kill(id, killer) { if (killer === myId || gameBots.some(b => b.id === killer)) countKill(id, killer); updateMatchHUD(); },
  timeUp() {
    const mine = match.ffaKills[myId] || 0, bot = topBotKills();
    if (mine === bot) startTiebreaker();
    else endMatch(mine > bot ? 'ally' : 'enemy', mine > bot ? 'TIME UP · You had the most kills!' : 'TIME UP · Bot had more kills');
  },
  bar: () => [`YOU: ${match.ffaKills[myId] || 0} kills`, matchClock(), `TOP BOT: ${topBotKills()}`],
  score: () => `Your kills: ${match.ffaKills[myId] || 0}  ·  Top bot: ${topBotKills()}`,
};

// ── King of the Hill: a few lives each, the last one standing wins. (Squads count their own dead: squad-mode.js) ────
MODE_RULES.br = {
  enter() { const at = brSpawnSpot(); camera.position.set(at.x, at.y + PLAYER_EYE_HEIGHT, at.z); faceToward(0, 0); },
  botBack: () => false,
  back: () => match.cfg.squad ? null : match.lives[myId] > 0
    ? { ms: 4000, lives: match.lives[myId], shield: 3000, place: MODE_RULES.br.enter }
    : { watch: 3000 },
  init() { match.lives[myId] = match.cfg.livesPerPlayer || 3; },
  start() {
    const lives = match.cfg.livesPerPlayer || 3;
    for (const b of gameBots) match.lives[b.id] = lives;
    showAnnouncement('KING OF THE HILL', `${gameBots.length + 1} players · ${lives} lives each · last alive wins`, '#ffaa44', 3200);
  },
  kill(id) {
    if (match.cfg.squad) return;
    const left = match.lives[id] = Math.max(0, (match.lives[id] || 0) - 1);
    if (left && id !== myId) botUpIn(4000, id, brSpawnSpot);
    updateMatchHUD();
    const up = Object.keys(match.lives).filter(k => match.lives[k] > 0);
    if (up.length <= 1) endMatch(up[0] === myId ? 'ally' : 'enemy', up[0] === myId ? 'LAST ONE STANDING!' : 'BETTER LUCK NEXT TIME');
  },
  bar: () => [`${match.lives[myId] ?? 0}/${match.cfg.livesPerPlayer || 3} LIVES`, modeName(), `${match.roundActive ? Object.values(match.lives).filter(n => n > 0).length : gameBots.length + 1} PLAYERS ALIVE`],      // (the lives are handed out when the countdown ends)
  score: () => `Your kills: ${Math.max(0, myKills - match.killsAtStart)}`,
};

// ── Places to practise ──────────────────────────────────────────────────────────────────────────────────────────────
MODE_RULES.range = {
  practice: true,
  map: 'range',
  enter() { camera.position.set(0, 1.65, 38); faceToward(0, 0); },
  init: () => initRange(),
  clean() { rangeTargets = []; document.getElementById('range-hud').style.display = 'none'; },
  start() { showAnnouncement(match.cfg.rangeTitle || 'SHOOTING RANGE', match.cfg.rangeSub || 'Hit the targets · No enemies!', '#44ddff', 2800); grantSpawnShield(0); },
  back: () => ({ ms: 1, place: MODE_RULES.range.enter }),
  kill(id) {
    if (id === myId) return;
    RANGE_SESSION.kills++;
    updateRangeHUD(); updateMatchHUD();
    const target = rangeTargets.find(r => r.id === id), bot = resolveBot(id), mesh = remoteMeshes[id];
    if (!target) return;
    target.respawnAt = Date.now() + 2000;
    if (bot) bot.dead = true;
    if (players[id]) players[id].dead = true;
    if (mesh) mesh.rotation.x = Math.PI / 2;      // the target tips over
  },
  bar: () => [`SHOTS ${rangeStats.shots}`, match.cfg.rangeTitle || 'SHOOTING RANGE', `ACC ${rangeStats.shots > 0 ? Math.round(rangeStats.hits / rangeStats.shots * 100) : 0}%`],
};
MODE_RULES.obby = {
  practice: true,
  enter() { setObbyStage(obbyStageIndex, false); resetObbyPlayer(false); },
  start() { showAnnouncement('OBBY', '10 stages · double jump · lasers · floor kills', '#88ff99', 2800); grantSpawnShield(0); },
  back: () => ({ ms: 1000, place: () => resetObbyPlayer(false) }),
  bar: () => [`STAGE ${obbyStageIndex + 1}/${OBBY_STAGES.length || 10}`, 'OBBY', OBBY_STAGES[obbyStageIndex]?.name?.replace(/^\d+\/\d+\s+/, '') || ''],
};
MODE_RULES.wave_dash = {
  practice: true,
  init: () => resetWaveDash(),
  start() { startWaveDash(); grantSpawnShield(0); },
  clean: () => stopWaveDash(),
  bar: () => [`SCORE ${match.waveScore || 0}`, 'WAVE DASH', `BEST ${Math.max(waveDash.best, match.waveScore || 0)}`],
  score: () => `Wave Dash score: ${match.waveScore || 0}  ·  Best: ${match.waveBest || waveDash.best || 0}`,
};
