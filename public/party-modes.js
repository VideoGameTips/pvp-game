// The small modes: everybody against everybody, a few seconds and you are back. Their rows in MODE_RULES (mode-rules.js says what each word means).
const PARTY = {
  back: () => ({ ms: 2500, place: teamSpawn(24, 38), shield: 2000 }),
  kill(id, killer) { countKill(id, killer); partyBotBack(id); updateMatchHUD(); },
  timeUp: () => MODE_RULES.ffa.timeUp(),
  bar: () => [`KILLS: ${match.ffaKills[myId] || 0}`, modeName(), matchClock()],
  score: () => MODE_RULES.ffa.score(),
};
// The bots come back where nobody is; on a map too tight for that, on a ring round the middle.
function partyBotBack(id) {
  if (id !== myId) botUpIn(2500, id, () => {
    const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 15;
    return ffaPickSpawn() || { x: Math.cos(a) * r, z: Math.sin(a) * r };
  });
}
function giveBot(bot, weaponId) {
  Object.assign(bot, { weaponId, primaryId: weaponId, secondaryId: weaponId, activeSlot: 'primary', team: 'enemy' });
  if (players[bot.id]) players[bot.id].weaponId = weaponId;
}

// ── Everybody has the same weapon ───────────────────────────────────────────────────────────────────────────────────
const sameWeapon = (weaponId, slot, title, sub, color) => ({ ...PARTY,
  holds: () => ({ [slot]: weaponId }),
  init() { for (const b of gameBots) giveBot(b, weaponId); },
  start() { showAnnouncement(title, sub, color, 3000); },
});
MODE_RULES.sniper = sameWeapon('srx', 'primary', 'SNIPER ONLY', 'One rifle for everybody · keep your distance', '#aaeeff');
MODE_RULES.piefight = sameWeapon('cream_pie', 'secondary', 'PIE FIGHT', 'Nothing but cream pies · most hits wins', '#ffcc66');
MODE_RULES.rumble = sameWeapon('rpg', 'primary', 'ROCKET RUMBLE', 'Rockets only · jump on your own blast · most kills wins', '#ff7733');

// ── One in the Chamber: one bullet, any hit kills, and a kill gives the bullet back ─────────────────────────────────
const oitcBullet = () => { weaponAmmo[WEAPONS.findIndex(w => w.id === 'pistol')] = { ammo: 1, reserve: 0 }; updateAmmoHUD(); };
MODE_RULES.oitc = { ...PARTY,
  holds: () => ({ primary: 'pistol' }),
  init() { for (const b of gameBots) giveBot(b, 'pistol'); },
  back: () => ({ ...PARTY.back(), refit: oitcBullet }),
  start() {
    const pistol = WEAPONS.find(w => w.id === 'pistol');
    match._oitcOrigDmg = pistol.damage;
    pistol.damage = 999;
    oitcBullet();
    showAnnouncement('ONE IN THE CHAMBER', 'One bullet · one hit · a kill gives it back', '#ffcc22', 3000);
  },
  kill(id, killer) { if (killer === myId && id !== myId) oitcBullet(); PARTY.kill(id, killer); },
  clean() { if (match._oitcOrigDmg != null) WEAPONS.find(w => w.id === 'pistol').damage = match._oitcOrigDmg; },
  bar: () => [`BULLETS: ${weaponAmmo[WEAPONS.findIndex(w => w.id === 'pistol')]?.ammo || 0}`, modeName(), `KILLS: ${match.ffaKills[myId] || 0}`],
};

// ── Gun Game: every kill hands you the next weapon of the ladder; the last kill is with the knife ───────────────────
const GUN_GAME_TIERS = [
  'pistol', 'cycler', 'machine_pistol', 'sg8', 'mp40',
  'ak20', 'sg8', 'srx', 'rpd', 'paintball',
  'burst', 'flamethrower', 'vector', 'crossbow', 'lever',
  'minigun', 'railgun', 'boombow', 'sg8', 'hand_cannon',
  'knife',
];
MODE_RULES.gungame = { ...PARTY,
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
    const step = id => match.gunTier[id] || 0, best = Math.max(0, ...gameBots.map(b => step(b.id)));
    if (step(myId) === best) startTiebreaker();
    else endMatch(step(myId) > best ? 'ally' : 'enemy', step(myId) > best ? 'TIME UP · You climbed the highest' : 'TIME UP · Somebody climbed higher');
  },
  score: () => `Your step: ${Math.min(GUN_GAME_TIERS.length, (match.gunTier[myId] || 0) + 1)}/${GUN_GAME_TIERS.length}`,
  bar: () => [`TIER ${(match.gunTier[myId] || 0) + 1}/${GUN_GAME_TIERS.length}`, modeName(), _itemName(GUN_GAME_TIERS[match.gunTier[myId] || 0])],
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
MODE_RULES.infect = { ...PARTY,
  botSpot: () => ffaPickSpawn(),         // all over the map: in one heap the first bite was over in a second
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
  botGoal(bot) {                         // whoever has not turned keeps away: of eight ways to run, the one that ends farthest from all who have
    const turned = gameBots.filter(b => !b.dead && match.infectedIds[b.id]), bb = MAP_BOT_BOUNDS[activeMapName] || getMapBoundsRect(), edge = (v, half) => THREE.MathUtils.clamp(v, 3 - half, half - 3);
    if (!turned.length || match.infectedIds[bot.id]) return null;
    const ways = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({ x: edge(bot.x + 18 * Math.sin(k * Math.PI / 4), bb.halfX), z: edge(bot.z + 18 * Math.cos(k * Math.PI / 4), bb.halfZ) }));
    for (const w of ways) w.safe = Math.min(...turned.map(b => Math.hypot(b.x - w.x, b.z - w.z))) + (hasLineOfSight(bot.x, bot.z, w.x, w.z, 0.6) ? 4 : 0);
    return ways.reduce((a, b) => b.safe > a.safe ? b : a);
  },
  timeUp: () => endMatch('ally', 'TIME UP · They never got you'),
  score: () => `${Object.keys(match.infectedIds).length} INFECTED`,
  bar: () => [`${Object.keys(match.infectedIds).length} INFECTED`, modeName(), matchClock()],
};
function infect(bot) { match.infectedIds[bot.id] = true; giveBot(bot, 'knife'); }

// ── Speedrun: twenty kills against the clock, on one life ───────────────────────────────────────────────────────────
const SPEEDRUN_KILL_GOAL = 20;
const speedrunBest = () => { try { return parseFloat(localStorage.getItem('pvp_speedrun_pb')) || 0; } catch (e) { return 0; } };
const speedrunSecs = () => match.speedrunStart ? (Date.now() - match.speedrunStart) / 1000 : 0;
MODE_RULES.speedrun = { ...PARTY,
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
