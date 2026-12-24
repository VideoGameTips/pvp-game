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
const PACKS = {
  guns: ['equipment-models.js', 'looks-guns.js', 'tether-weapons.js', 'swap-portals.js'],                                                                              // looks.js: both of them right after the first screen
  skins: ['equipment-models.js', 'looks-guns.js', 'looks-skins.js', 'arsenal-remodels.js', 'impossible-round4.js', 'impossible-round5.js', 'hungry-garden.js', 'impossible-skins.js',
    'chronos-engine.js', 'clockwork-requiem.js', 'stealth-series.js'],
  oldMaps: ['volcano-map.js', 'map-shapes.js', 'old-map-dressing.js', 'old-maps.js'],                                          // needMap in game.js
  backrooms: ['equipment-models.js', 'looks-guns.js', 'backrooms.css', 'story-modes-zh.js', 'backrooms-data.js', 'backrooms.js'],                                      // openExtraMode in map-loader.js
  underworld: ['equipment-models.js', 'looks-guns.js', 'underworld.css', 'story-modes-zh.js', 'underworld-data.js', 'underworld.js', 'underworld-adapter.js'],
  battle_simulator: ['equipment-models.js', 'looks-guns.js', 'battle-simulator.css', 'battle-simulator.js'],
  adminMaps: ['admin-maps.js'],                                                                                                // the maps somebody built on this computer (game.js)
  admin: ['admin-maps.js', 'admin-windows.js'],                                                                                // when somebody signs in who is one
  paint: ['pixelizer.js'],                                                                                                     // painting your own skin or wrap
  aimLab: ['aim-lab.js'],
  waveDash: ['wave-dash.js'], obby: ['obby.js'], modeMaps: ['mode-maps.js'],                                                                               // MODE_PACKS, below
  theater: ['kill-theater.js'],                                                                                                // openKillTheater in game.js
  sounds: ['sound-data.js'],                                                                                                   // the recordings, where the page may not fetch sounds/*.mp3 (sound.js)
  // the pictures of the ten drawn characters, each when somebody wears it (game.js)
  ...Object.fromEntries(['vesper', 'nova', 'ember', 'raven', 'pixel', 'cipher', 'frost', 'atlas', 'ace', 'nomad'].map(id => ['face_' + id, [id + '-textures.js']])),
};
const MODE_PACKS = { wave_dash: 'waveDash', obby: 'obby', range: 'modeMaps', aim_trainer: 'modeMaps', m4_tower: 'modeMaps', m4_tower_big: 'modeMaps', m4_tower_super: 'modeMaps', base_raid: 'modeMaps' };                                                                     // the modes with a file of their own: selectMode fetches it first
const fetchedFiles = new Map();                 // file -> true, or the promise while it is on its way
// (The version of this page goes behind the name, so that a new game.js never meets an old file out of the browser's cache.)
function laterURL(file) {
  const v = (document.querySelector('script[src^="game.js"]')?.getAttribute('src') || '').split('?')[1];
  return file + (v ? '?' + v : '');
}
function fetchFile(file) {
  if (fetchedFiles.has(file)) return fetchedFiles.get(file);
  const isLook = file.endsWith('.css'), el = document.createElement(isLook ? 'link' : 'script');
  const coming = new Promise((done, fail) => {
    el.onload = () => { fetchedFiles.set(file, true); done(); };
    el.onerror = () => { fetchedFiles.delete(file); el.remove(); fail(new Error('could not load ' + file)); };
  });
  fetchedFiles.set(file, coming);
  if (isLook) { el.rel = 'stylesheet'; el.href = laterURL(file); } else el.src = laterURL(file);
  document.head.append(el);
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
