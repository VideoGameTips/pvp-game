// 🗺️ MAPS ARE BUILT WHEN SOMEBODY GOES THERE.
//
// Every map used to be built when the page opened: 46 of them, 24,000 objects and 165 MB of shapes and pictures, for the one you play.
// Now a map file only puts its map on the list (addMap) and says how to build it. Building happens on the way in, and a map that nobody
// has been on for two changes is taken down again and its graphics memory given back.
//
//   addMap(id, about, ...steps)   a new map: its lists, name, words and sky, and the functions that build it, in order
//   planMap(id, ...steps)         more to do when `id` is built (the dressing of a map from another file, for one)
//   planOwnMap(id, draw)          a map drawn in game.js or old-maps.js: its theme, flat faces and stains come straight after its boxes
//   remakeMap(id, ...steps)       another way to build it from now on (a map somebody has just changed in an editor)
//   needMap(id).then(...)         build it a little at a time, so that the page stays alive (withMap shows a screen meanwhile)
//   finishMap(id)                 build it now, all of it: activateMap does this, so a map can never be seen half built
//
// A step may be a generator: it is paused at every `yield`, and `yield 0.4` says it is 40% done.
// A step may be run again (the map was taken down and somebody comes back), so it has to begin with clean variables of its own.
// What it writes about its map in the tables below, on the group and in mapDestructibles is put back when the map is taken down.
// Loaded before game.js; everything of game.js it names is looked up when a map is built.

const MAP_PLANS = {};            // id -> { steps, last (one more, after the passes below), ready, work, undo }
const HILL_MAPS = new Set(['vastlands', 'volcano_isle', 'island_war', 'hill_country']);
const MAPS_KEPT = 2;             // the map you are on and the one before it
let recentMaps = [];             // newest first

const mapTables = () => [MAP_COLLIDERS, MAP_BOUNDS, MAP_SPAWNS, MAP_POIS, MAP_LADDERS, MAP_BOT_BOUNDS, MAP_VOID, MAP_RAMPS, MAP_TERRAIN, MAP_GIMMICKS,
  MAP_THEMES, MAP_MECH, MAP_ZOMBIE_WAKE, MAP_ZOMBIE_LAMPS, ATMO_PROFILES, ...(window.OLD_MAP_TABLES || [])];

const WHITE_GRID_LOOK = { floor: '#ffffff', fine: '#dedede', bold: '#9e9e9e', low: '#d6d6d6', tall: '#b4b4b4', accent: '#c2c2c2', wall: '#aaaaaa' };   // the colours of a white grid map's plan in the vote
const CLEAR_AIR = { fog: [260, 1400], zen: 0x2a78dc, gusty: 0.04, snd: {} };                                                                         // a clear blue sky: no clouds, no weather

// about: name (if it is not simply the id), desc, sky, music, air (see _ap in game.js), cell (metres, for the bots' paths),
//        pools (extra lists the map belongs to: BIG_NEW_MAP_IDS is 10v10, FIVE_NEW_MAP_IDS is 5v5), look (the colours of its plan),
//        grid: 'concept' (a white grid map that is lit as one) or 'map' (it only has the grid on its walls)
function addMap(id, about, ...steps) {
  registerMap(id);
  NEW_MAP_IDS.push(id); MAP_IDS.push(id); GRID_MAP_IDS.push(id);
  for (const list of about.pools || []) list.push(id);
  if (about.name) MAP_NAMES[id] = about.name.toUpperCase();
  if (about.desc) MAP_DESCS[id] = about.desc;
  if (about.music) MUSIC_FOR_MAP[id] = about.music;
  _ap(id, about.air || CLEAR_AIR);
  const G = MAP_GROUPS[id];
  if (about.sky != null) G._skyColor = about.sky;
  if (about.cell) G._navCell = about.cell;
  if (about.grid === 'concept') { G._gridConcept = true; G._duelLook = about.look || WHITE_GRID_LOOK; }
  if (about.grid === 'map') G._gridMap = true;
  planMap(id, ...steps);
}
function planMap(id, ...steps) {
  const plan = MAP_PLANS[id] ||= { steps: [], last: null, ready: false, work: null, undo: null };
  plan.steps.push(...steps);
}
// a map drawn in game.js itself: its theme, flat faces and stains come straight after its own boxes, before anybody dresses it
function planOwnMap(id, draw = () => {}) {
  planMap(id, draw, () => themeMap(id), () => { flatShadeMap(MAP_GROUPS[id]); weatherMapGroup(MAP_GROUPS[id]); });
}

// ── building ──
// What every map gets once, after its own steps: covers and stains, themed details, halos round the lamps, and its boxes baked together.
const MAP_PASSES = [
  id => _upgradeMap(id),
  id => { if (!MAP_THEMES[id]) addMapWear(id); },                    // (a themed map is worn inside its upgrade)
  id => dressThemeMap(id),
  id => window.PVP_SHAPES?.apply(id),                                // the outline of an old map: the dressing may have put something outside it
  id => buildMapGlow(id),
  id => settleFaces(id),                                             // no two sides in one plane: they would flicker
  id => mergeMapOnActivate(id),
];
function* mapWork(id, plan) {
  if (plan) plan.undo = rememberMap(id);
  const steps = [...(plan ? plan.steps : []), ...MAP_PASSES, ...(plan?.last ? [plan.last] : [])];
  for (const [done, step] of steps.entries()) {
    try { const more = step(id); if (more?.next) for (const at of more) yield (done + (at || 0)) / steps.length; }
    catch (e) { console.warn('[map]', id, 'step', done, e); }
    if (plan && done + 1 === plan.steps.length) plan.drawn = true;
    yield (done + 1) / steps.length;
  }
}
const mapIsReady = id => MAP_PLANS[id] ? MAP_PLANS[id].ready : !!MAP_GROUPS[id];      // (an old map that has not been downloaded has no plan yet)
function finishMap(id) {
  const plan = MAP_PLANS[id];
  if (!MAP_GROUPS[id] || plan?.ready) return;
  const work = plan ? plan.work ||= mapWork(id, plan) : mapWork(id);
  while (!work.next().done);
  if (plan) { plan.work = null; plan.ready = true; }
}
// Some of the work, for about `ms` milliseconds. Returns how far it is, 0 to 1 (1: ready).
function buildSomeOfMap(id, ms) {
  const plan = MAP_PLANS[id];
  if (!MAP_GROUPS[id] || !plan || plan.ready) return 1;
  plan.work ||= mapWork(id, plan);
  for (const end = performance.now() + ms; performance.now() < end;) {
    const { done, value } = plan.work.next();
    if (done) { plan.work = null; plan.ready = true; return 1; }
    plan.at = value;
  }
  return Math.min(0.99, plan.at || 0);
}
function buildMapSlowly(id, onProgress) {
  return new Promise(done => {
    const land = HILL_MAPS.has(id) ? .6 : 1; let cars = null;           // (the rest of the bar is for what is parked there)
    const park = () => {
      cars ||= window.PVP_VEHICLES?.stockUp(id) || [].values();
      const end = performance.now() + 24; let next;
      do { next = cars.next(); if (next.done) return 1; } while (performance.now() < end);
      return land + (1 - land) * next.value;
    };
    const turn = () => { let at = buildSomeOfMap(id, 24) * land; if (at >= land && land < 1) at = park(); onProgress?.(at); if (at >= 1) done(); else setTimeout(turn, 0); };
    turn();
  });
}
// For the tools that look at all of them: every map as its own file draws it (the passes follow when it is activated).
function drawEveryMap() {
  for (const [id, plan] of Object.entries(MAP_PLANS)) {
    if (plan.ready || plan.drawn) continue;
    plan.work ||= mapWork(id, plan);
    while (!plan.drawn && !plan.work.next().done);
  }
}

// ── the screen in between ──
// A name, a line and a bar over the whole page. Returns { fill(0..1), close() }.
function coverPage(name, line, picture) {
  const cover = document.createElement('div');
  cover.id = 'map-cover'; cover.setAttribute('role', 'status');
  cover.style.cssText = 'position:fixed;inset:0;z-index:320000;background:#05090f;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;font-family:"Courier New",monospace;';
  cover.innerHTML = `${picture ? `<img alt="" src="${picture}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.35;filter:blur(3px);">` : ''}
    <b style="position:relative;font-size:clamp(24px,6vw,42px);letter-spacing:4px;"></b>
    <span style="position:relative;font-size:18px;"></span>
    <i style="position:relative;display:block;width:min(320px,70vw);height:8px;border-radius:4px;background:#ffffff2e;overflow:hidden;"><u style="display:block;height:100%;width:0;background:#ffaa44;transition:width .15s;"></u></i>`;
  cover.querySelector('b').textContent = name; cover.querySelector('span').textContent = line;
  document.body.append(cover);
  const words = cover.querySelector('span'), bar = cover.querySelector('i');
  return { fill: at => { cover.querySelector('u').style.width = Math.round(at * 100) + '%'; }, close: () => cover.remove(),
    ask(question, choices) {                                          // choices: [label, what it does], the likely one first. Returns what a press does, for whoever answers in the player's place.
      const row = document.createElement('div'); row.style.cssText = 'position:relative;display:flex;gap:12px;';
      const answer = go => { if (!row.isConnected) return; row.remove(); words.textContent = line; bar.style.display = 'block'; go(); };
      choices.forEach(([label, go], i) => { const b = document.createElement('button'); b.className = i ? 'btn' : 'btn main'; b.textContent = label; bindTap(b, () => answer(go)); row.append(b); });
      words.textContent = question; bar.style.display = 'none'; cover.append(row); releasePointer(); row.firstChild.focus();
      return answer;
    } };
}
// The first pictures of a map take longest, everything in them is new to the graphics card: the cover stays until three came quickly.
function closeWhenSmooth(cover) {
  const end = performance.now() + 2500; let last = 0, quick = 0;
  const look = () => {
    const now = performance.now(); quick = now - last < 70 ? quick + 1 : 0; last = now;
    if (quick >= 3 || now > end) cover.close(); else requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
// Runs go() when the map is there. A map that takes a blink is built on the spot; for a longer one the player sees its picture and a bar.
function withMap(id, go) {
  if (!gunsReady()) { withGuns(() => withMap(id, go)); return; }      // (looks.js)
  if (!HILL_MAPS.has(id) && (mapIsReady(id) || buildSomeOfMap(id, 60) >= 1)) { go(); return; }   // (on a hill map a hundred fighters come in as well, and that is never a blink)
  const cover = coverPage(mapCardLabel(id), 'Building the map…', MAP_FEELS[id] || HILL_MAPS.has(id) ? MAP_PREVIEW_DIR + id + '.jpg' : '');   // (those of the vote and of King of the Hill have one)
  requestAnimationFrame(() => setTimeout(() => {                                    // (after the screen has been drawn once)
    buildMapSlowly(id, cover.fill).then(() => { try { go(); } finally { closeWhenSmooth(cover); } });
  }, 0));
}

// ── modes that are not part of the page ──
// Their code and their look are fetched the first time somebody opens one (packs.js).
const EXTRA_MODES = {
  backrooms: { name: 'The Backrooms', page: () => window.PVP_BACKROOMS },
  underworld: { name: 'Underworld Campaign', page: () => window.PVP_UNDERWORLD },
  battle_simulator: { name: 'Battle Simulator', page: () => window.PVP_BATTLE_SIM },
};
async function openExtraMode(id) {
  const mode = EXTRA_MODES[id];
  if (mode.coming) return;
  if (!havePack(id)) {
    mode.coming = true;
    const cover = coverPage(mode.name, 'Loading…');
    try { await needPack(id, cover.fill); }
    catch (e) { console.warn('[mode]', id, e); showAnnouncement('COULD NOT LOAD', 'Check the connection and try again', '#ffcc66', 2600); return; }
    finally { cover.close(); mode.coming = false; }
  }
  mode.page().open();
}

// ── taking a map down ──
function putBack(holder, key) {                       // a function that makes holder[key] what it is now, whatever is done to it later
  const was = holder[key];
  if (Array.isArray(was)) { const list = was.slice(); return () => { was.length = 0; was.push(...list); holder[key] = was; }; }
  if (was && Object.getPrototypeOf(was) === Object.prototype) {
    const parts = new Map(Object.keys(was).map(k => [k, putBack(was, k)]));
    return () => { for (const k of Object.keys(was)) if (!parts.has(k)) delete was[k]; parts.forEach(back => back()); holder[key] = was; };
  }
  return () => { holder[key] = was; };
}
const groupNotes = G => Object.keys(G).filter(k => k[0] === '_' && k !== '_listeners');       // _skyColor, _upgraded, …
function rememberMap(id) {
  const G = MAP_GROUPS[id], back = [putBack(G, 'userData')], notes = new Set(groupNotes(G));
  for (const table of mapTables()) back.push(id in table ? putBack(table, id) : () => { delete table[id]; });
  for (const k of notes) back.push(putBack(G, k));
  return () => { back.forEach(f => f()); for (const k of groupNotes(G)) if (!notes.has(k)) delete G[k]; };
}
function thingsOnCard(group, into = new Set()) {       // every shape, material and picture under a group
  group.traverse(o => {
    if (o.isInstancedMesh || o.isLight) into.add(o);
    if (o.geometry) into.add(o.geometry);
    for (const m of [].concat(o.material || [])) {
      if (into.has(m)) continue;
      into.add(m);
      for (const k in m) if (m[k]?.isTexture) into.add(m[k]);
      for (const u of Object.values(m.uniforms || {})) if (u?.value?.isTexture) into.add(u.value);
    }
  });
  return into;
}
function takeDownMap(id) {
  const plan = MAP_PLANS[id], G = MAP_GROUPS[id];
  if (!plan?.undo) return;
  // (dispose() only frees the graphics card: something shared that is drawn again later is simply sent there again. What a map that
  // stays up is using is left alone, so that it does not have to be.)
  const inUse = new Set();
  for (const [other, group] of Object.entries(MAP_GROUPS)) if (other !== id && group.children.length) thingsOnCard(group, inUse);
  for (const thing of thingsOnCard(G)) if (!inUse.has(thing)) thing.dispose?.();
  for (const [key, material] of _mapMatCache) if (!inUse.has(material)) _mapMatCache.delete(key);
  G.clear();
  for (let i = mapDestructibles.length - 1; i >= 0; i--) if (mapDestructibles[i].mapName === id) mapDestructibles.splice(i, 1);
  plan.undo(); plan.undo = plan.work = null; plan.ready = plan.drawn = false;
}
// Another way to build it from now on (a map somebody has just changed in an editor).
function remakeMap(id, ...steps) {
  takeDownMap(id);
  delete MAP_PLANS[id];
  planMap(id, ...steps);
}
function takeDownOldMaps(now) {                        // called at the end of activateMap
  if (!MAP_PLANS[now]) return;
  recentMaps = [now, ...recentMaps.filter(id => id !== now)].slice(0, MAPS_KEPT);
  for (const id in MAP_PLANS) if (MAP_PLANS[id].ready && !recentMaps.includes(id)) takeDownMap(id);
}
