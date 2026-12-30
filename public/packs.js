// 📦 WHAT IS FETCHED WHEN SOMEBODY NEEDS IT.
//
// The page itself carries what a first match needs. The rest are packs: files that belong together, fetched once, in order.
//
//   needPack('oldMaps', fill).then(…)   fetch it; `fill(0..1)`, if you give one, draws a bar. Nothing is fetched twice. It fails when the
//                                       line is down, and can simply be asked for again.
//   havePack('oldMaps')                 is all of it here?
//   needFiles([…], fill)                the same for files that are not a pack of their own (a map's, for one)
//   withPack('aimLab', () => openAimLab())   for a button: fetch, then do it; when the line is down, say so
//
// A file fetched later shares the page's global names like any other, so what stays in the page may only name them inside a function that runs
// after the pack is here. tools/page-files.js reads PACKS: the itch bundle and the checks know every file from it.
// What a hand needs in any match: the utilities, the guns and how they are loaded, and what shooting them does to people and to the ground.
const IN_HAND = ['wrap-drawings.js', 'equipment-models.js', 'reloads.js', 'sheet-anims.js', 'looks-guns.js', 'radiation.js', 'flame-rules.js', 'flame-effects.js',
  'field-utility-rules.js', 'field-utilities.js', 'ragdoll.js', 'ice.js', 'sparks.js', 'arcs.js', 'firecracker.js', 'blast-kinds.js', 'water.js', 'melon.js', 'negative.js'];
const PACKS = {
  guns: IN_HAND,                                                                                                               // looks.js: right after the first screen
  skins: [...IN_HAND, 'looks-skins.js', 'looks-melee-skins.js', 'balisong.js', 'cat-claws.js', 'neko.js', 'finishers.js', 'arsenal-remodels.js', 'impossible-round4.js', 'impossible-round5.js', 'hungry-garden.js', 'impossible-skins.js',
    'chronos-engine.js', 'clockwork-requiem.js', 'stealth-series.js', 'emotes.js', 'finisher-packs.js'],                                    // looks.js: and these after them
  // what one kind of match needs (MATCH_PACKS, below)
  war: ['vehicle-hud.css', 'vehicle-models.js', 'aircraft-models.js', 'emplacement-models.js', 'artillery-cannon.js',
    'vehicle-blasts.js', 'vehicle-ride.js', 'vehicles.js', 'air-wing.js', 'koth-crowd.js', 'airdrop.css', 'airdrop.js'],
  squads: ['squad-mode.js'],
  friends: ['friends.css', 'friends.js'],                                                                                      // a room, and a link that leads into it (friends-door.js)
  nightmare: ['nightmare-ai.js'],
  party: ['party-decor.js'],
  // what one weapon needs (WEAPON_PACKS, below)
  harpoon: ['tether-weapons.js'],
  swapGun: ['tether-weapons.js', 'swap-portals.js'],
  disc: ['fission-disc.js'],
  trowel: ['trowel-wall.js'],
  antimatter: ['antimatter.css', 'antimatter.js'],
  oldMaps: ['map-kit.js', 'theme-kit.js', 'volcano-map.js', 'map-shapes.js', 'old-map-dressing.js', 'old-maps.js'],                                          // listMap in map-loader.js
  backrooms: [...IN_HAND, 'backrooms.css', 'story-modes-zh.js', 'backrooms-data.js', 'backrooms.js'],                                      // openExtraMode in map-loader.js
  underworld: [...IN_HAND, 'underworld.css', 'story-modes-zh.js', 'underworld-data.js', 'underworld.js', 'underworld-adapter.js'],
  battle_simulator: [...IN_HAND, 'battle-simulator.css', 'battle-simulator.js'],
  party_cup: ['party-cup.css', 'party-cup-zh.js', 'party-cup.js'],
  // a mode, by its kind: withMode in map-loader.js fetches it when you pick it
  mode_boss: ['boss-bar.js', 'mode-boss.js', 'boss-arsenal.js'],
  mode_jugg: ['boss-bar.js', 'mode-jugg.js'],
  mode_zombie: ['mode-dice.js', 'zombies.js', 'tower-perks.css', 'tower-perks.js', 'tower-perk-cards.js', 'mode-zombies.js'],
  mode_dice: ['mode-dice.js'],
  mode_roulette: ['mode-dice.js'],
  mode_laststand: ['zombies.js', 'mode-laststand.js'],
  mode_dday: ['mode-dday.js'],
  mode_frontlines: ['mode-frontlines.js'],
  mode_range: ['mode-range.js'],
  mode_obby: ['obby.js'],
  mode_parkour: ['parkour.css', 'parkour-kit.js', 'parkour-town.js', 'parkour-things.js', 'parkour-stages.js', 'parkour-map.js', 'parkour.js', 'parkour-robot.js', 'parkour-sounds.js', 'parkour-look.js', 'parkour-online.js'],
  mode_wave_dash: ['wave-dash.js'],
  daily: ['daily.css', 'daily-goals.js', 'daily.js'],                                                                          // today's three goals: right after the guns (looks.js)
  analysis: ['match-analysis.js'],                                                                                             // at the end of a match, or from the settings
  adminMaps: ['admin-maps.js'],                                                                                                // the maps somebody built on this computer (map-list.js)
  admin: ['admin-maps.js', 'admin-windows.js'],                                                                                                 // when somebody signs in who is one
  paint: ['wrap-drawings.js', 'pixelizer.js'],                                                                                                     // painting your own skin or wrap
  emotes: ['emotes.js'],                                                                                                       // the wheel on Q, somebody else's dance (game.js)
  aimLab: ['aim-lab.js'],
  theater: ['kill-theater.js'],                                                                                                // watching one of your kills again
  sounds: ['sound-data.js'],                                                                                                   // the recordings, where the page may not fetch sounds/*.mp3 (sound.js)
  // the pictures of the ten drawn characters, each when somebody wears it (game.js)
  ...Object.fromEntries(['vesper', 'nova', 'ember', 'raven', 'pixel', 'cipher', 'frost', 'atlas', 'ace', 'nomad'].map(id => ['face_' + id, [id + '-textures.js']])),
};
const fetchedFiles = new Map();                 // file -> true, or the promise while it is on its way
// (The version of this page goes behind the name, so that a new game.js never meets an old file out of the browser's cache.)
function laterURL(file) {
  const v = (document.querySelector('script[src^="game.js"]')?.getAttribute('src') || '').split('?')[1];
  return file + (v ? '?' + v : '');
}
function fetchFile(file) {
  if (fetchedFiles.has(file)) return fetchedFiles.get(file);
  const isLook = file.endsWith('.css'), once = () => new Promise((done, fail) => {
    const el = document.createElement(isLook ? 'link' : 'script');
    el.onload = done;
    el.onerror = () => { el.remove(); fail(new Error('could not load ' + file)); };
    if (isLook) { el.rel = 'stylesheet'; el.href = laterURL(file); } else el.src = laterURL(file);
    document.head.append(el);
  });
  // (one more try by itself: a hiccup on the line is not worth a question to the player)
  const coming = once().catch(() => new Promise(go => setTimeout(go, 700)).then(once)).then(() => { fetchedFiles.set(file, true); }, e => { fetchedFiles.delete(file); throw e; });
  fetchedFiles.set(file, coming);
  return coming;
}
async function needFiles(files, fill) {
  const missing = files.filter(f => fetchedFiles.get(f) !== true);
  // All of them set out at once, but each runs only when the one before it is there: a file that names something of a missing one would break.
  for (const file of missing.slice(1)) {
    if (fetchedFiles.has(file) || file.endsWith('.css')) continue;
    const hint = document.createElement('link');
    Object.assign(hint, { rel: 'preload', as: 'script', href: laterURL(file), onload: () => hint.remove(), onerror: () => hint.remove() });
    document.head.append(hint);
  }
  for (const [i, file] of missing.entries()) { await fetchFile(file); fill?.((i + 1) / missing.length); }
}
const needPack = (name, fill) => needFiles(PACKS[name], fill);
const havePack = name => PACKS[name].every(f => fetchedFiles.get(f) === true);
async function fetchedOrSaid(name) {              // true when it is here; false when it would not come, and the player has been told
  try { if (!havePack(name)) await needPack(name); return true; }
  catch (e) { console.warn('[pack]', name, e); showAnnouncement('COULD NOT LOAD', 'Check the connection and try again', '#ffcc66', 2600); return false; }
}
function withPack(name, go) {
  if (havePack(name)) go(); else fetchedOrSaid(name).then(here => { if (here) go(); });
}

// ── what a match needs before it begins ──
const MATCH_PACKS = {
  war: () => HILL_MAPS.has(mapOfMatch()),                                       // vehicles, aircraft, manned guns, and a hundred people at once: only the big open maps have them
  squads: () => !!selectedModeConfig.squad,
  nightmare: () => selectedDifficulty === 'nightmare',
  party: () => PVP_SETS.isParty(currentModeId()),
};
// Runs go() when all of it is here. When it does not come the player is told, and tries again (it does so by itself when the line is back) or goes back.
function withMatchPacks(go) {
  const missing = Object.keys(MATCH_PACKS).filter(name => MATCH_PACKS[name]() && !havePack(name));
  if (!missing.length) { go(); return; }
  const files = [...new Set(missing.flatMap(name => PACKS[name]))], cover = coverPage('GETTING READY', 'Fetching what this match needs…');
  const fetchAll = () => needFiles(files, cover.fill).then(() => { cover.close(); go(); }, e => {
    console.warn('[pack]', e.message);
    const answer = cover.ask('It did not come. Check the connection.', [['TRY AGAIN', fetchAll], ['BACK', () => { cover.close(); openModeMenu(); }]]);
    window.addEventListener('online', () => answer(fetchAll), { once: true });
  });
  fetchAll();
}

// ── weapons with a working part of their own ──
// Asked for as soon as one is picked, or seen in somebody's hands: it is here long before the first shot, and until then it is held like any other.
const WEAPON_PACKS = { harpoon_gun: 'harpoon', swap_gun: 'swapGun', fission_disc: 'disc', trowel: 'trowel', antimatter_bomb: 'antimatter' };
function fetchForWeapon(id) {
  const pack = WEAPON_PACKS[id];
  if (pack && !havePack(pack)) needPack(pack).catch(e => console.warn('[pack]', pack, e.message));      // (using it asks again, and then says so)
}
