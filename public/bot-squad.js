// WHO PLAYS BESIDE YOU AND AGAINST YOU: the bots of a match, their names and clothes, where they start, what they remember of you.
//
//   spawnGameBots()        puts a match together: its map, you at your place, the bots; then the countdown
//   newBot({…})            one bot, complete: its entry in `players`, its body, its mind, and the server is told
//   restartElimRound(…)    everybody up again for the next round
// How they think is in bot-brain.js.

// ── Where they start ──────────────────────────────────────────────────────────────────────────────────────────────────
// 👑 King of the Hill: a hundred fighters, so nobody has a side. Each spawn tries thirty open spots anywhere in the
// valley and takes the one farthest from everybody already standing. Open means: no trunk, rock or wall within four metres, nothing overhead.
let _brTaken = [];
const TREE_CROWN = 4.8;                                               // metres round the trunk of a tree of size 1 (public/tree-prop.js)
// the trees and rocks of a map that nobody bumps into, so they are not among the wallColliders: [x, z, how far they reach]
function looseThings(land, b) {
  return (land?.trees || []).map(t => [t[0], t[2], t[3] * TREE_CROWN]).concat((land?.rocks || []).filter(t => t[3][1] > 0.6).map(t => [t[0], t[2], Math.max(t[3][0], t[3][2])]))
    .filter(([x, z]) => Math.abs(x) < b.halfX + 60 && Math.abs(z) < b.halfZ + 60);
}
function brSpawnSpot() {
  const b = MAP_BOT_BOUNDS[activeMapName] || getMapBoundsRect(), land = MAP_TERRAIN[activeMapName];
  const now = Date.now(); _brTaken = _brTaken.filter(t => now - t.at < 8000);
  const others = _brTaken.concat(gameBots.filter(o => !o.dead));
  if (!isDead && match?.type === 'br') others.push(camera.position);
  let best = null, far = -1;
  const loose = land ? land.loose ||= looseThings(land, b) : [];
  for (let tries = 0, found = 0; tries < 600 && found < 30; tries++) {
    const room = tries < 400 ? 4 : 0.8;                               // (a map with hardly any open ground)
    const x = (Math.random() * 2 - 1) * (b.halfX - 12), z = (Math.random() * 2 - 1) * (b.halfZ - 12), y = land ? land(x, z) : 0;
    if (!floorExistsAt(x, z) || land?.unsafe?.(x, z) || wallColliders.some(c => x > c.min.x - room && x < c.max.x + room && z > c.min.z - room && z < c.max.z + room && c.max.y > y + 0.6 && c.min.y < y + 12)) continue;
    if (loose.some(([tx, tz, r]) => Math.hypot(x - tx, z - tz) < r + 2)) continue;
    found++;
    let near = Infinity;
    for (const o of others) near = Math.min(near, Math.hypot(x - o.x, z - o.z));
    if (near > far) { far = near; best = { x, z, y }; }
  }
  best = best || { x: 0, z: 0, y: land ? land(0, 0) : 0 };
  _brTaken.push({ x: best.x, z: best.z, at: now });
  return best;
}
// You stand on such a spot and look where there is most open ground (the sea does not count); of several such ways, the one nearest to the middle of the map.
function standInTheOpen(at) {
  camera.position.set(at.x, at.y + PLAYER_EYE_HEIGHT, at.z);
  const land = MAP_TERRAIN[activeMapName] || (() => 0), eye = camera.position.y, WAYS = 24, REACH = 60, turn = i => i / WAYS * Math.PI * 2;
  const loose = (land.loose || []).filter(([x, z, r]) => Math.hypot(x - at.x, z - at.z) < REACH + r);
  const walls = wallColliders.filter(c => c.max.y > eye && c.min.y < eye && c.max.x > at.x - REACH && c.min.x < at.x + REACH && c.max.z > at.z - REACH && c.min.z < at.z + REACH);
  const open = Array.from({ length: WAYS }, (_, i) => {
    for (let d = 2; d < REACH; d += 2) {
      const x = at.x + Math.sin(turn(i)) * d, z = at.z + Math.cos(turn(i)) * d;
      if (land(x, z) > eye || land.unsafe?.(x, z) || loose.some(([tx, tz, r]) => Math.hypot(x - tx, z - tz) < r) || walls.some(c => x > c.min.x && x < c.max.x && z > c.min.z && z < c.max.z)) return d;
    }
    return REACH;
  });
  const middle = Math.atan2(-at.x, -at.z), side = (i, k) => open[(i + k + WAYS) % WAYS];
  const good = i => side(i, 0) + side(i, 1) + side(i, -1) + (side(i, 2) + side(i, -2)) / 2 + 20 * Math.cos(turn(i) - middle);
  const best = open.map((_, i) => i).sort((a, b) => good(b) - good(a))[0];
  faceToward(at.x + Math.sin(turn(best)), at.z + Math.cos(turn(best)));
}
const RAID_START = [-16, -8, 8, 16, 0, -22, 22];
const RAID_POSTS = [[-32, -34], [-18, -34], [0, -34], [18, -34], [32, -34], [-34, -12], [34, -12], [-33, 18], [33, 18],
  [-20, 10], [20, 10], [-14, 28], [14, 28], [-8, -20], [8, -20], [0, -8], [0, 22], [-36, 35], [36, 35]];
function botSideSpawn(idx, count, team) {
  const cfg = selectedModeConfig || {}, near = (x, z, dx, dz) => ({ x: x + (Math.random() - 0.5) * dx, z: z + (Math.random() - 0.5) * dz }), ours = absTeam(team) === 'ally';      // sides are absolute (#48)
  const own = rulesOf(cfg).botSpot?.(idx, team);                     // the mode has places of its own
  if (own) return own;
  if (cfg.type === 'lobby') return lobbySpawnPoint(idx);
  if (cfg.type === 'br') return brSpawnSpot();
  if (ffaMode()) { const s = ffaPickSpawn(); if (s) return s; }      // free for all: everybody scatters
  const S = MAP_SPAWNS[activeMapName];
  if (S) {                                                           // a hand-built map names where each side starts
    const r = ours ? S.ally : S.enemy, f = count <= 1 ? Math.random() : idx / (count - 1);
    return { x: r.x0 + (r.x1 - r.x0) * (0.1 + 0.8 * f) + (Math.random() - 0.5) * 2, z: r.z0 + Math.random() * (r.z1 - r.z0) };
  }
  if (cfg.forcedMap === 'base_raid') {
    if (ours) return near(RAID_START[idx % RAID_START.length], 55, 3, 10);
    const [x, z] = RAID_POSTS[idx % RAID_POSTS.length];
    return near(x, z, 4, 4);
  }
  // In a row behind you, or facing you, close enough to be found soon; one alone stands anywhere along it.
  const wide = Math.min(36, Math.max(14, count * 4)), along = count <= 1 ? Math.random() - 0.5 : idx / (count - 1) - 0.5;
  return near(along * 2 * wide, ours ? 32 : -20, 6, 6);
}

// ── What they are like ──────────────────────────────────────────────────────────────────────────────────────────────
// 🎭 Per-character teammate PLAY STYLES. When you draft a comic-cast character via
// the Character Chat, their ally bot fights in their signature style. Every
// character shares the SAME default stat block (hp/speed/aim from
// DEFAULT_TEAMMATE_PLAYSTYLE) — they are balanced, NOT stronger/weaker. The only
// difference is PLAY STYLE: preferred weapons (primary/secondary/melee) + behavior
// (personality ∈ aggressor|camper|sniper|tactician). Add only those fields here;
// stats are inherited from the default so no character is objectively OP.
const TEAMMATE_PLAYSTYLES = {
  // — Main heroes —
  kingchaos:   { primary:'minigun',     personality:'aggressor', style:'Chaotic spray-and-pray' },
  luckylarry:  { primary:'auto_revolver',     personality:'tactician', style:'Accidental clutch' },
  grandmaster: { primary:'srx',               personality:'sniper',    style:'Calculated picks' },
  mirage:      { primary:'smart_smg', melee:'katana', personality:'aggressor', style:'Fast hit-and-run' },
  // — Fan favorites —
  bot47:       { primary:'arc_rifle',         personality:'tactician', style:'Cold precision' },
  rager:       { primary:'sg8',      personality:'aggressor', style:'Reckless rusher' },
  duckguy:     { primary:'potato_cannon',     personality:'aggressor', style:'Quacks & chaos' },
  combatmedic: { primary:'glassmaker', secondary:'pistol', personality:'tactician', style:'Support' },
  // — Girls squad —
  sharpshooter:{ primary:'railgun',           personality:'sniper',    style:'One-shot sniper' },
  ladymayhem:  { primary:'firework_launcher', personality:'aggressor', style:'Explosive comedian' },
  jinx:        { primary:'pinball_launcher',  personality:'tactician', style:'Unpredictable bounce' },
  pandora:     { primary:'grenade_launcher',  personality:'aggressor', style:'Press every button' },
  wildfire:    { primary:'sg8',personality:'aggressor', style:'Burn it down' },
  anarchy:     { primary:'storm_cannon',      personality:'aggressor', style:'Burn the meta' },
  // — Specialists —
  professional:{ primary:'srx',               personality:'sniper',    style:'Executes, never plays' },
  afkguy:      { primary:'smart_smg',         personality:'camper',    style:'AFK but somehow cracked' },
  ragebaiter:  { primary:'sawed_off',         personality:'camper',    style:'Says no, holds angle' },
  noskill:     { primary:'minigun',           personality:'aggressor', style:'More bullets = more skill' },
  pyromaniac:  { primary:'flamethrower',      personality:'aggressor', style:'MORE FIRE' },
  engineer:    { primary:'foam_cannon',       personality:'tactician', style:'Fix it or break it' },
  // — Bots —
  bot604:      { primary:'arc_rifle',         personality:'sniper',    style:'Probability engine' },
  juicebox:    { primary:'glassmaker', secondary:'pistol', personality:'tactician', style:'Hydration support' },
  // — Weird department —
  ghost:       { primary:'glassmaker', melee:'knife', personality:'tactician', style:'Silent flanker' },
  nucleardave: { primary:'mortar_rifle',      personality:'aggressor', style:'Watch this' },
  lorekeeper:  { primary:'freeze_gun',      personality:'camper',    style:'Prophesied control' },
  tankturtle:  { primary:'rpd',       personality:'camper',    style:'Slow but unstoppable' },
  casualbob:   { primary:'ak20',              personality:'tactician', style:'Just here for fun' },
  goat:        { primary:'lever', melee:'katana', personality:'aggressor', style:'Actual GOAT' },
  mrsuspicious:{ primary:'auto_revolver',     personality:'sniper',    style:'Definitely-not-aimbot' },
  thesweat:    { primary:'ak20',              personality:'aggressor', style:'Tryhard sweat' },
  // — Miscellaneous —
  janitor:     { primary:'foam_cannon', melee:'bat', personality:'tactician', style:'Cleans up messes' },
  timekeeper:  { primary:'railgun',           personality:'sniper',    style:'Never-miss timing' },
  wildcard:    { primary:'portal_launcher',   personality:'aggressor', style:'Total chaos' },
  panicpanda:  { primary:'sg8',      personality:'aggressor', style:'Panic-clutch sprint' },
  dramaqueen:  { primary:'firework_launcher', personality:'aggressor', style:'Dramatic flair' },
  shadow:      { primary:'glassmaker', melee:'knife', personality:'tactician', style:'Menacing lurker' },
  pixelboy:    { primary:'smart_smg',         personality:'aggressor', style:'Retro tryhard' },
};
// Shared default stat block — every drafted teammate uses these numbers; only the
// play-style fields above differ. (aim 0..1; speedMult scales movement; hp = health.)
const DEFAULT_TEAMMATE_PLAYSTYLE = { personality:'tactician', speedMult:1.0, aim:0.7, hp:300, style:'Balanced' };

// 🎭 Which skin each drafted comic-cast character wears. Marquee AIs get a unique
// signature skin (cc_*); the rest map to a fitting stock skin. Keeps every teammate
// visually distinct and recognizable as their character.
const TEAMMATE_SKINS = {
  kingchaos:'cc_kingchaos', luckylarry:'cc_lucky', grandmaster:'cc_grandmaster', mirage:'cc_mirage',
  bot47:'cc_bot', bot604:'cc_bot604', rager:'cc_rager', duckguy:'cc_duck',
  combatmedic:'cc_medic', juicebox:'cc_juicebox', sharpshooter:'cc_sharpshooter', ladymayhem:'cc_ladymayhem',
  jinx:'cc_jinx', pandora:'cc_pandora', wildfire:'cc_wildfire', anarchy:'cc_anarchy',
  professional:'cc_professional', afkguy:'cc_afk', ragebaiter:'cc_ragebaiter', noskill:'cc_noskill',
  pyromaniac:'cc_pyro', engineer:'cc_engineer', ghost:'cc_ghost', nucleardave:'cc_nucleardave',
  lorekeeper:'cc_lorekeeper', tankturtle:'cc_turtle', casualbob:'cc_casual', goat:'cc_goat',
  mrsuspicious:'cc_suspicious', thesweat:'cc_sweat', janitor:'cc_janitor', timekeeper:'cc_timekeeper',
  wildcard:'cc_wildcard', panicpanda:'cc_panic', dramaqueen:'cc_drama', shadow:'shadow', pixelboy:'cc_pixel',
};
const DRAWN_LOOKS = Object.keys(SHEET_CHARACTER_ART).filter(id => PIXEL_SKINS[id]);      // Nova, Ember, Raven and the rest: for whoever has no name of the cast

// ── 🧠 Character match-memory ───────────────────────────────────────────────
// After a real match, each comic-cast bot (one with a `charId`) remembers how the
// fight went: what they killed YOU with, what YOU killed THEM with, and whether
// their team won. chat.js reads `localStorage['pvp_char_memory']` so the character
// can bring it up when you talk to them ("still salty you railgunned me last game").
const CHAR_MEMORY_KEY = 'pvp_char_memory';
function loadCharMemory() {
  try { return JSON.parse(localStorage.getItem(CHAR_MEMORY_KEY) || '{}') || {}; } catch (e) { return {}; }
}
function recordCharMemory(charId, patch) {
  if (!charId) return;
  try {
    const m = loadCharMemory();
    m[charId] = { ...(m[charId] || {}), ...patch, ts: Date.now() };
    localStorage.setItem(CHAR_MEMORY_KEY, JSON.stringify(m));
  } catch (e) {}
}
// ── ⚔️ Rivalries (#31) ───────────────────────────────────────────────────────
// Who you traded kills with this match, and who did best in it — the end screen
// turns both into "刚才交过手 / 本局最强" rows you can challenge in one tap.
let matchRivals = {};   // charId → { charId, name, youKilled, killedYou }
let matchScore  = {};   // entityId → kills this match (every mode; ffaKills only counts FFA)
let matchDeaths = {};   // entityId → deaths this match
function resetMatchRivals() { matchRivals = {}; matchScore = {}; matchDeaths = {}; KILLCAM.buf.length = 0; }
function noteRival(bot, field) {
  if (!bot || !bot.charId) return;
  const r = matchRivals[bot.charId]
    || (matchRivals[bot.charId] = { charId: bot.charId, name: players[bot.id]?.name || bot.charId, youKilled: 0, killedYou: 0 });
  r.name = players[bot.id]?.name || r.name;
  r[field]++;
}
// Best of the match, whichever side they were on.
function matchTopBot() {
  let best = null;
  for (const b of gameBots) {
    if (!b.charId || !(matchScore[b.id] > 0)) continue;
    if (!best || matchScore[b.id] > matchScore[best.id]) best = b;
  }
  return best;
}

// Friendly weapon name for the memory blurb (falls back to the id).
function weaponDisplayName(id) {
  const w = WEAPONS.find(ww => ww.id === id) || MELEE_ITEMS.find(mm => mm.id === id);
  return (w && w.name) || _itemName(hitBy(id)) || window.PVP_VEHICLES?.weaponName(id) || 'something';
}

// ── What they are called ──────────────────────────────────────────────────────────────────────────────────────────────
// First come the characters of the chat, then the drawn ones, each once and as themselves. A hundred on a hill need more: names a player might
// have picked, and then two words put together (576 pairs). Nobody has the same name as somebody else in the match.
const NAME_FRONTS = ['Turbo', 'Sneaky', 'Cosmic', 'Mighty', 'Rocket', 'Sleepy', 'Lucky', 'Thunder', 'Banana', 'Frosty', 'Jelly', 'Iron',
  'Speedy', 'Wobbly', 'Golden', 'Midnight', 'Crunchy', 'Electric', 'Tiny', 'Grumpy', 'Neon', 'Captain', 'Silent', 'Spicy'];
const NAME_BACKS = ['Panda', 'Falcon', 'Waffle', 'Otter', 'Wizard', 'Pickle', 'Tiger', 'Penguin', 'Ninja', 'Cactus', 'Dragon', 'Muffin',
  'Badger', 'Comet', 'Gecko', 'Yeti', 'Raccoon', 'Shark', 'Noodle', 'Moose', 'Fox', 'Walrus', 'Toast', 'Hamster'];
const shuffled = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function nameDealer() {                  // a function that gives another name each time it is asked
  const taken = new Set(Object.values(players).map(p => p.name)), fans = shuffled(LOBBY_VISITOR_NAMES), pairs = shuffled(NAME_FRONTS.flatMap(a => NAME_BACKS.map(b => a + b)));
  return wanted => {
    let name = wanted;
    while (!name || taken.has(name)) name = fans.pop() || pairs.pop() || 'Player' + taken.size;
    taken.add(name);
    return name;
  };
}

// ── One bot ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// Needs id, team, x, z and a name; everything else has a usual value, and what is given on top belongs to that bot alone.
// tell: false when a whole team is made at once and told of together (tellOfBots).
function newBot({ name, skin = 'default', body = null, tell = true, ...own }) {
  const { id, team, weaponId = null, x, y = 0, z, hp = 300, rotY = 0 } = own;
  const entry = players[id] = { id, name, team, weaponId, skin, isBot: true, ownerId: myId, x, y: y + 1, z, rotY, rotX: 0, hp, maxHp: hp, dead: false, kills: 0, deaths: 0 };
  if (body) scene.add(remoteMeshes[id] = body);        // (a target of the range)
  else { spawnRemotePlayer(entry); if (weaponId) armRemoteMesh(remoteMeshes[id], weaponId); }
  remoteMeshes[id].position.set(x, y, z);
  const bot = { y, yVel: 0, rotY, hp, maxHp: hp, prevHp: hp, dead: false, state: 'chase', activeSlot: 'primary', speedMult: 1, frostSlow: 100, kbVX: 0, kbVZ: 0, lastShot: 0,
    wanderAngle: Math.random() * Math.PI * 2, stuckTimer: 0, strafeDir: Math.random() < 0.5 ? 1 : -1, strafeFlipTimer: 0, tacTimer: 0, coverPt: null, skin,
    difficulty: aiDifficulty(selectedDifficulty), nightmare: selectedDifficulty === 'nightmare', tune: botTuning(selectedDifficulty), ...own, weaponId };
  gameBots.push(bot);
  if (tell) tellOfBots([bot]);
  return bot;
}
function tellOfBots(bots) {              // (the server takes 64 at a time)
  const say = bots.map(b => ({ id: b.id, name: players[b.id].name, team: absTeam(b.team), weaponId: b.weaponId, spawnX: b.x, spawnZ: b.z, hp: b.hp, skin: players[b.id].skin, boss: b.boss }));
  for (let i = 0; i < say.length; i += 60) socket.emit('spawnBots', say.slice(i, i + 60));
}
function dropBot(bot, tell = true) {     // gone for good, body and all
  if (!bot) return;
  const i = gameBots.indexOf(bot);
  if (i >= 0) gameBots.splice(i, 1);
  bot._bubble?.remove(); bot._bubble = null;
  removeBody(bot.id);
  delete players[bot.id];
  if (tell && socket.connected) socket.emit('despawnBots', [bot.id]);
}
// The mind and the kit of one that fights in a match. A drafted character brings its own way of playing and its own weapons, at the same strength as everybody.
function fighter(style, fixedKit) {
  const nightmare = selectedDifficulty === 'nightmare' && !fixedKit && !style, tune = botTuning(selectedDifficulty), now = Date.now();
  const kit = nightmare && window.NM ? NM.kit() : fixedKit ? { primary: 'm4a1_arena', secondary: null, melee: null, utility: 'frag' }
    : { primary: chooseBotPrimaryId(style?.primary), secondary: chooseBotSecondaryId(style?.secondary), melee: chooseBotMeleeId(style?.melee), utility: chooseBotSupportId(style?.utility) };
  const weaponId = kit.primary, w = WEAPONS.find(g => g.id === weaponId) || WEAPONS[0], mag = w.mag || 30;
  return { weaponId, spawnWeaponId: weaponId, primaryId: weaponId, secondaryId: kit.secondary, meleeId: kit.melee, utilityId: kit.utility, utilityUsesLeft: 2,
    nextUtilityAt: now + 6000 + Math.random() * 6000, nextAbilityAt: now + 5000 + Math.random() * 8000, lastShot: now + Math.random() * tune.initialShotDelay,
    playstyle: style, speedMult: style?.speedMult || 1, personality: style?.personality || rollPersonality(weaponId, aiDifficulty(selectedDifficulty)),
    aimSkill: Math.max(tune.aimMin + Math.random() * tune.aimRand, style?.aim || 0), reactionMs: tune.reactMin + Math.random() * tune.reactRand, dps: WEAPON_DPS_CACHE[weaponId] || 150,
    botAmmo: mag, botMag: mag, botReserve: (w.reserve === 0 ? 99999 : w.reserve) || 90, reloadUntil: 0, firstSeenAt: 0, lastSeenAt: 0, currentTargetId: null, hitAndRunUntil: 0, hitAndRunTarget: null, nextRunCheck: 0 };
}

// ── The match ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// Its map. A random one is drawn once: startOnMap asks first, spawnGameBots plays it. (As in server.js: a pick that the mode does not deal counts as random.)
let _drawnMap = null;
// The map a mode is always on; most have none.
const ownMapOf = cfg => cfg.type === 'br' ? cfg.brMap || 'vastlands' : cfg.type === 'lobby' ? 'lobby13' : MAP_GROUPS[cfg.forcedMap] ? cfg.forcedMap : rulesOf(cfg).map;
function mapOfMatch() {
  const own = ownMapOf(selectedModeConfig);
  if (own) return own;
  if (_drawnMap) return _drawnMap;
  const picked = effectivePickedMap(currentModeId(), selectedMap);
  return _drawnMap = picked === 'auto' || !MAP_GROUPS[picked] ? randomMapForMode(currentModeId()) : picked;
}
// Begins a match that waits for nobody else: its map is built first, behind a screen if that takes a moment.
function startOnMap(begin) { _drawnMap = null; withMatchPacks(() => withMap(mapOfMatch(), begin)); }

// The characters you asked for in the chat, for your side and for the other.
function draftOf(key, saved, oneBefore) {
  const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  let list = window[key];
  if (!Array.isArray(list)) { try { list = JSON.parse(read(saved) || '[]'); } catch (e) { list = []; } }
  if (!Array.isArray(list)) list = [];
  const one = !list.length && oneBefore && (window.PVP_TEAMMATE || read(oneBefore));      // (it used to be a single one)
  return (one ? [one] : list).filter(Boolean);
}
// A private match on the server, so that nobody else's bots stand in it. The lobby is one room for everybody (#46).
function enterMatchRoom() {
  const others = pvpMatch?.mode && (pvpMatch.opponents || []).map(o => o.socketId);
  const matchId = selectedModeConfig.type === 'lobby' ? 'hub' : others ? pvpMatch.matchId || 'pvp-' + [myId, ...others].sort().join('-') : `match-${myId}-${Date.now()}`;
  if (pvpMatch) pvpMatch.room = matchId.slice(0, 64);      // (the server keeps 64 characters of it; see opponentLeft)
  socket.emit('enterMatch', { matchId, mode: currentModeId() });
}
function spawnGameBots() {
  const cfg = selectedModeConfig;
  if (!cfg) return;
  if (!modeIsHere(currentModeId())) { withMode(currentModeId(), spawnGameBots); return; }      // (against real players nobody picked it on this page)
  const rules = rulesOf(cfg), lobby = cfg.type === 'lobby', now = Date.now();
  cleanMatch();                          // whatever the last one left standing
  resetMatchRivals(); matchMvpRank = null; clearFeed();
  enterMatchRoom();
  if (gameBots.length && socket.connected) socket.emit('despawnBots', gameBots.map(b => b.id));      // (the server keeps an entry for each until it is told)
  for (const bot of [...gameBots]) dropBot(bot, false);
  for (const d of mapDestructibles) { d.hp = d.maxHp; if (d.mesh) d.mesh.visible = true; }
  if (pilotedVehicle) exitVehicle();
  const mapId = mapOfMatch();
  _drawnMap = null;
  activateMap(mapId);
  const sky = MAP_GROUPS[mapId]?._skyColor;
  if (sky != null) scene.background?.setHex?.(sky);

  _ffaTaken = []; _brTaken = [];
  if (lobby) { const home = window.PVP_NEXUS?.spawn || { x: 0, y: 1.65, z: 18 }; camera.position.set(home.x, home.y, home.z); faceToward(0, -31); }      // the main entrance
  else if (rules.enter) rules.enter();   // (the mode has a place for you)
  else placePlayerAtTeamSpawn();
  socket.emit('resetSelf', { x: camera.position.x, z: camera.position.z, mode: currentModeId() });
  if (cfg.playerHp && players[myId]) { Object.assign(players[myId], { hp: cfg.playerHp, dead: false }); updateHealthHUD(cfg.playerHp); }

  // How many on each side: the mode says, or among real players the server, and then the host makes them. (`team` is seen from this player: 'ally' is his own side.)
  let { allies, enemies } = cfg;
  if (pvpMatch && (pvpMatch.allyBotsToSpawn != null || pvpMatch.enemyBotsToSpawn != null)) {
    const all = pvpMatch.isHost ? [pvpMatch.allyBotsToSpawn || 0, pvpMatch.enemyBotsToSpawn || 0] : [0, 0];
    [allies, enemies] = pvpMatch.team === 'enemy' ? all.reverse() : all;
  }
  const drafts = { ally: draftOf('PVP_TEAMMATES', 'pvp_teammates', 'pvp_teammate'), enemy: draftOf('PVP_OPPONENTS', 'pvp_opponents') }, cast = window.CHAT_CAST || {};
  if (lobby) { drafts.ally = LOBBY_CAST ? Object.keys(cast) : []; allies = drafts.ally.length + LOBBY_VISITOR_NAMES.length; enemies = 0; }      // nobody to fight: they stroll about
  // Whoever was not asked for borrows a character of the chat, its name and its clothes but not its way of playing (#31); then the drawn ones; then anybody.
  const spare = lobby ? [] : shuffled(Object.keys(cast).filter(id => !drafts.ally.includes(id) && !drafts.enemy.includes(id))), dealName = nameDealer(), arrivals = [];
  let looks = shuffled(DRAWN_LOOKS), fresh = looks.length;
  const makeBot = (idx, team) => {
    const at = botSideSpawn(idx, team === 'ally' ? allies : enemies, team), drafted = drafts[team][idx], visitor = lobby && idx >= drafts.ally.length ? LOBBY_VISITOR_NAMES[idx - drafts.ally.length] : null;
    const pick = window.PVP_LOBBY_DRAFT?.[team]?.[idx], charId = pick ? pick.charId || null : drafted || spare.pop() || null, who = cast[charId];
    const style = who && drafted && !pick ? { ...DEFAULT_TEAMMATE_PLAYSTYLE, ...TEAMMATE_PLAYSTYLES[charId] } : null;
    let name = visitor || (pick?.isVisitor ? pick.name : who?.name), skin = who && TEAMMATE_SKINS[charId];
    if (!skin) {
      if (!looks.length) looks = shuffled(DRAWN_LOOKS);
      skin = looks.pop();
      if (!name && fresh-- > 0) name = SKINS.find(s => s.id === skin).name;
    }
    if (style && !lobby) arrivals.push([`${who.name} ${team === 'ally' ? 'JOINED' : 'INCOMING'}`, team === 'ally' ? style.style : `Enemy · ${style.style}`, team === 'ally' ? who.color || '#88ddaa' : '#ff6677', 2400]);
    return newBot({ id: `bot_${team}_${now}_${idx}`, team, name: dealName(name), skin, x: at.x, y: lobby ? window.PVP_NEXUS?.floor || 0 : at.y || 0, z: at.z, hp: cfg.botHp || style?.hp || 300,
      charId, _lobbyVisitor: !!visitor, _wantsDuel: lobby, ...fighter(style, cfg.fixedKit === 'm4_tower'), tell: false });
  };
  const bots = [...Array.from({ length: allies }, (_, i) => makeBot(i, 'ally')), ...Array.from({ length: enemies }, (_, i) => makeBot(i, 'enemy'))];
  if (lobby) {                           // no match, no score. (Its people stay on this screen: everybody in the room would send his own twelve, #46)
    match = null; inLobby = true;
    document.getElementById('match-hud').style.display = 'none';
    updateLobbyServices();
    for (const b of bots) if (b._lobbyVisitor) nameOverHead(b);
    setTimeout(() => { if (inLobby) showAnnouncement('Elevators on both sides', 'Training downstairs · Sky Deck upstairs', '#55c8ff', 3200); }, 600);
    grantSpawnShield(0);
    return;
  }
  const armed = !!rules.holds;           // (the mode gives them their weapons, in initMatch: whoever hears of them hears of those)
  if (!armed) { tellOfBots(bots); makeBotGuns(); }
  inLobby = false;
  initMatch();
  if (selectedModeConfig.domain) { match.roundActive = true; countdownActive = false; grantSpawnShield(0); return; }      // (the Domain has no round)
  if (armed) { tellOfBots(bots); makeBotGuns(); }
  arrivals.forEach((words, i) => inMatch(1200 + i * 700, () => showAnnouncement(...words)));
  holdForRoundStart();
  inMatch(Math.min(1200, 400 + bots.length * 40), startMatchRound);
}
function nameOverHead(bot) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
  const c = cv.getContext('2d'); c.textAlign = 'center';
  for (const [text, font, color, y] of [[players[bot.id].name, 'bold 32px Arial', '#f2fffa', 37], [I18N.t('NPC VISITOR'), '20px Arial', '#82c9b5', 72]]) { c.font = font; c.fillStyle = color; c.fillText(text, 256, y); }
  const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }));
  tag.scale.set(3, .56, 1); tag.position.y = 2.4;
  remoteMeshes[bot.id]?.add(tag);
}

// Rounds: everybody up again at the edge of his side, with full health and what he came with.
function restartElimRound(lastWinner) {
  if (!match || match.over) return;      // (it can end while this waits: an opponent left, #46)
  if (lastWinner !== null) match.round++;
  clearRadiation();
  resetMapStructures(activeMapName);
  resetPlayerForRound();
  holdForRoundStart();
  grantSpawnShield(3000);
  requestPointerLockSafe();
  for (const team of ['ally', 'enemy']) gameBots.filter(b => b.team === team).forEach((bot, i, side) => {
    Object.assign(bot, { weaponId: bot.spawnWeaponId || bot.weaponId, activeSlot: 'primary', state: 'chase', plan: null, lastShot: Date.now() + Math.random() * 1500 });
    botUp(bot, botSideSpawn(i, side.length, team), bot.maxHp || 300);
  });
  inMatch(1200, startMatchRound);
}
