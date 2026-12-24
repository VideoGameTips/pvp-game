// The small modes: everybody against everybody, a few seconds and you are back. Their rows in MODE_RULES (mode-rules.js says what each word means).
const PARTY = { amongBots: .22, scatter: true,
  back: () => ({ ms: 2500, place: () => placePlayerAtTeamSpawn(), shield: 2000 }),
  kill(id, killer) { countKill(id, killer); partyBotBack(id); updateMatchHUD(); },
  timeUp: () => MODE_RULES.ffa.timeUp(),
  bar: () => MODE_RULES.ffa.bar(),
  score: () => MODE_RULES.ffa.score(),
};
// The bots come back where nobody is; on a map too tight for that, on a ring round the middle.
function partyBotSpot() {
  const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 15;
  return ffaPickSpawn() || { x: Math.cos(a) * r, z: Math.sin(a) * r };
}
function partyBotBack(id) { if (id !== myId) botUpIn(2500, id, partyBotSpot); }
// A bot gets this weapon and nothing else, loaded: the magazine is this gun's (or `mag`), not the one it had before.
function giveBot(bot, weaponId, mag = 0) {
  const gun = WEAPONS.find(w => w.id === weaponId);
  mag ||= gun?.mag || 30;
  Object.assign(bot, { weaponId, primaryId: weaponId, secondaryId: weaponId, activeSlot: 'primary', team: 'enemy',
    botMag: mag, botAmmo: mag, botReserve: gun?.reserve || 90, reloadUntil: 0, burstLeft: 0 });
  if (players[bot.id]) players[bot.id].weaponId = weaponId;
}

// ── Everybody has the same weapon ───────────────────────────────────────────────────────────────────────────────────
const sameWeapon = (weaponId, slot, title, sub, color) => ({ ...PARTY, endless: true,
  holds: () => ({ [slot]: weaponId }),
  init() { for (const b of gameBots) giveBot(b, weaponId); },
  start() { showAnnouncement(title, sub, color, 3000); },
});
MODE_RULES.sniper = sameWeapon('srx', 'primary', 'SNIPER ONLY', 'One rifle for everybody · keep your distance', '#aaeeff');
MODE_RULES.piefight = sameWeapon('cream_pie', 'secondary', 'PIE FIGHT', 'Nothing but cream pies · most hits wins', '#ffcc66');
MODE_RULES.rumble = { ...sameWeapon('rpg', 'primary', 'ROCKET RUMBLE', 'Rockets only · jump on your own blast · most kills wins', '#ff7733'), amongBots: .1 };

// ── One in the Chamber: one bullet, any hit kills, and a kill gives the bullet back. Missed: there is the knife ─────────────────────────────────
MODE_RULES.oitc = { ...PARTY, rounds: 1,
  holds: () => ({ primary: 'pistol', melee: 'knife' }),
  init() { for (const b of gameBots) giveBot(b, 'pistol', 1); },      // (one bullet for them too: a shot, then a pause)
  start() {
    match.oneHit = [WEAPONS.find(w => w.id === 'pistol'), MELEE_ITEMS.find(m => m.id === 'knife')].map(item => ({ item, damage: item.damage }));
    for (const { item } of match.oneHit) item.damage = 999;
    showAnnouncement('ONE IN THE CHAMBER', 'One bullet, one hit · missed? the knife · a kill gives it back', '#ffcc22', 3000);
  },
  kill(id, killer) {
    if (killer === myId && id !== myId && !isDead) takeModeKit('primary');      // (loaded again: the knife goes away)
    PARTY.kill(id, killer);
  },
  clean() { for (const { item, damage } of match.oneHit || []) item.damage = damage; },
};

// ── Gun Game: every kill hands you the next weapon of the ladder; the last kill is with the knife ───────────────────
const GUN_GAME_TIERS = [
  'pistol', 'cycler', 'machine_pistol', 'sg8', 'mp40',
  'ak20', 'sg8', 'srx', 'rpd', 'paintball',
  'burst', 'flamethrower', 'vector', 'crossbow', 'lever',
  'minigun', 'railgun', 'boombow', 'sg8', 'hand_cannon',
  'knife',
];
const gunStep = id => match.gunTier[id] || 0, bestBotStep = () => Math.max(0, ...gameBots.map(b => gunStep(b.id)));
MODE_RULES.gungame = { ...PARTY, endless: true, amongBots: .3,
  holds() {      // what your step of the ladder says
    const id = GUN_GAME_TIERS[match.gunTier[myId] || 0];
    return id === 'knife' ? { melee: id } : { primary: id };
  },
  init() { for (const b of gameBots) { match.gunTier[b.id] = 0; giveBot(b, GUN_GAME_TIERS[0]); } },
  start() {
    showAnnouncement('GUN GAME', `${GUN_GAME_TIERS.length} weapons, a kill for each · the knife comes last`, '#ff44ff', 3000);
  },
  kill(id, killer) {
    if (killer && killer !== id) gunGameStep(killer);
    if (!match.over) { partyBotBack(id); updateMatchHUD(); }
  },
  timeUp() {
    const best = bestBotStep();
    if (gunStep(myId) === best) startTiebreaker();
    else endMatch(gunStep(myId) > best ? 'ally' : 'enemy', gunStep(myId) > best ? 'TIME UP · You climbed the highest' : 'TIME UP · Somebody climbed higher');
  },
  score: () => `Your step: ${Math.min(GUN_GAME_TIERS.length, (match.gunTier[myId] || 0) + 1)}/${GUN_GAME_TIERS.length}`,
  bar: () => [`TIER ${gunStep(myId) + 1}/${GUN_GAME_TIERS.length}`, matchClock(), `TOP BOT: TIER ${bestBotStep() + 1}`],
};
function gunGameStep(id) {
  const step = match.gunTier[id] = (match.gunTier[id] || 0) + 1, bot = id !== myId && gameBots.find(b => b.id === id), name = players[id]?.name || 'A bot';
  if (step >= GUN_GAME_TIERS.length) { endMatch(bot ? 'enemy' : 'ally', bot ? `${name} climbed the ladder first!` : 'You climbed the whole ladder!'); return; }
  const weapon = GUN_GAME_TIERS[step];
  if (bot) {
    giveBot(bot, weapon);
    if (step >= 15) showAnnouncement('CLOSE BEHIND', `${name} has reached step ${step + 1}!`, '#ff8844', 1400);
  } else {
    if (!isDead) takeModeKit();
    if (weapon === 'knife') showAnnouncement('LAST STEP', 'Get a kill with the knife to win!', '#ff44ff', 2500);
    else showAnnouncement(`TIER ${step + 1}/${GUN_GAME_TIERS.length}`, _itemName(weapon), '#ff44ff', 1800);
    updateMatchHUD();
  }
}

// ── Infection: one of them is a zombie with a knife; whoever it gets is one too. Beat them all or outlast the clock ──────
MODE_RULES.infect = { ...PARTY, amongBots: 1,
  start() {
    const first = gameBots[Math.floor(Math.random() * gameBots.length)];
    if (first) infect(first);
    showAnnouncement('INFECTION', 'One hit and you turn · beat all the zombies, or hold out until time is up', '#44ff44', 3000);
  },
  kill(id, killer) {
    if (match.infectedIds[killer]) {
      if (id === myId) { endMatch('enemy', 'They got you: you are a zombie now'); return; }
      const bot = resolveBot(id);
      if (bot) infect(bot);
      showAnnouncement('INFECTED', `${players[id]?.name || 'Someone'} turned!`, '#44ff44', 1600);
    }
    const up = gameBots.filter(b => !b.dead);
    if (up.every(b => match.infectedIds[b.id]) && !isDead) { endMatch('enemy', 'Everybody else has turned: the zombies win'); return; }
    if (up.every(b => !match.infectedIds[b.id])) { endMatch('ally', 'All the zombies are gone'); return; }
    partyBotBack(id);
    updateMatchHUD();
  },
  botGoal: bot => match.infectedIds[bot.id] ? null : botKeepsAway(bot, b => match.infectedIds[b.id]),
  timeUp: () => endMatch('ally', 'TIME UP · They never got you'),
  score: () => `${Object.keys(match.infectedIds).length} INFECTED`,
  bar: () => [`${Object.keys(match.infectedIds).length} INFECTED`, modeName(), matchClock()],
};
function infect(bot) { match.infectedIds[bot.id] = true; giveBot(bot, 'knife'); }

// ── Speedrun: twenty kills against the clock, on one life ───────────────────────────────────────────────────────────
const SPEEDRUN_KILL_GOAL = 20;
const speedrunBest = () => { try { return parseFloat(localStorage.getItem('pvp_speedrun_pb')) || 0; } catch (e) { return 0; } };
const speedrunSecs = () => match.speedrunStart ? (Date.now() - match.speedrunStart) / 1000 : 0;
MODE_RULES.speedrun = { ...PARTY, amongBots: 1,
  back: () => ({ text: 'One life in a speedrun' }),
  start() {
    match.speedrunBest = speedrunBest();
    showAnnouncement('SPEEDRUN', `${SPEEDRUN_KILL_GOAL} kills as fast as you can · the clock starts with the first`, '#ff8844', 3000);
  },
  kill(id, killer) {
    if (id === myId) { endMatch('enemy', `You got ${match.speedrunKills} of ${SPEEDRUN_KILL_GOAL}`); return; }
    if (killer === myId) {
      match.speedrunStart ||= Date.now();
      if (++match.speedrunKills >= SPEEDRUN_KILL_GOAL) {
        const secs = speedrunSecs(), best = match.speedrunBest, record = !best || secs < best;
        if (record) try { localStorage.setItem('pvp_speedrun_pb', secs.toFixed(2)); } catch (e) {}
        endMatch('ally', record ? `${secs.toFixed(1)} s · your best time yet!` : `${secs.toFixed(1)} s · your best is ${best.toFixed(1)} s`);
        return;
      }
    }
    partyBotBack(id);
    updateMatchHUD();
  },
  bar: () => [`KILLS ${match.speedrunKills}/${SPEEDRUN_KILL_GOAL}`, `${speedrunSecs().toFixed(1)} s`, match.speedrunBest ? `BEST ${match.speedrunBest.toFixed(1)} s` : modeName()],
  score: () => `Kills ${match.speedrunKills}/${SPEEDRUN_KILL_GOAL}`,
};
