// 🗺️ MAPS ARE BUILT WHEN SOMEBODY GOES THERE.
//
// Every map used to be built when the page opened: 46 of them, 24,000 objects and 165 MB of shapes and pictures, for the one you play.
// Now the page only has the list of them (map-list.js). A map's own files are fetched and it is built on the way in, and a map that nobody
// has been on for two changes is taken down again and its graphics memory given back.
//
//   addMap(id, about)             put a map on the list: its name, words, sky and pools
//   planMap(id, ...steps)         in a map's file: the functions that build it, in order
//   dressMapWith(id, step)        its looks, when they are in another file: they come after its own steps, whichever file is here first
//   planOwnMap(id, draw)          the same for a map of the engine's own boxes: its theme, flat faces and stains come straight after them
//   remakeMap(id, ...steps)       another way to build it from now on (a map somebody has just changed in an editor)
//   needMap(id).then(...)         fetch it, and build it a little at a time, so that the page stays alive. It fails when the line is down.
//   withMap(id, go)               the same with a screen meanwhile, that says so and tries again when the line is down
//   fetchSoon(id)                 only its files, quietly, ahead of time: a map that may well be next
//   buildSoon(id)                 the same, and while nobody is playing it is built as well, a few milliseconds at a time
//   finishMap(id)                 build it now, all of it: activateMap does this, so a map can never be seen half built
//
// A step may be a generator: it is paused at every `yield`, and `yield 0.4` says it is 40% done.
// A step may be run again (the map was taken down and somebody comes back), so it has to begin with clean variables of its own.
// What it writes about its map in the tables below, on the group and in mapDestructibles is put back when the map is taken down.
// Loaded before game.js; everything of game.js it names is looked up when a map is built.

const MAP_PLANS = {};            // id -> { steps, dress, last (one more, after the passes below), ready, work, undo }
const HILL_MAPS = new Set(['vastlands', 'volcano_isle', 'island_war', 'hill_country']);
const WAR_MAPS = new Set([...HILL_MAPS, 'bastion_reach']);   // (plus the one team map that has vehicles: it is dealt in the vote, so it is not a hill map)
const MAPS_KEPT = 2;             // the map you are on and the one before it
let recentMaps = [];             // newest first

const mapTables = () => [MAP_COLLIDERS, MAP_BOUNDS, MAP_SPAWNS, MAP_POIS, MAP_LADDERS, MAP_BOT_BOUNDS, MAP_VOID, MAP_RAMPS, MAP_TERRAIN, MAP_GIMMICKS,
  MAP_THEMES, MAP_MECH, MAP_ZOMBIE_WAKE, MAP_ZOMBIE_LAMPS, ATMO_PROFILES, ...(window.OLD_MAP_TABLES || [])];

const WHITE_GRID_LOOK = { floor: '#ffffff', fine: '#dedede', bold: '#9e9e9e', low: '#d6d6d6', tall: '#b4b4b4', accent: '#c2c2c2', wall: '#aaaaaa' };   // the colours of a white grid map's plan in the vote
const CLEAR_AIR = { fog: [260, 1400], zen: 0x2a78dc, gusty: 0.04, snd: {} };                                                                         // a clear blue sky: no clouds, no weather

function addMap(id, about) {                                            // (about: see map-list.js)
  registerMap(id);
  NEW_MAP_IDS.push(id); MAP_IDS.push(id); GRID_MAP_IDS.push(id);
  if (about.pools?.includes('10v10')) BIG_NEW_MAP_IDS.push(id);
  if (about.pools?.includes('5v5')) FIVE_NEW_MAP_IDS.push(id);
  if (about.name) MAP_NAMES[id] = about.name.toUpperCase();
  if (about.desc) MAP_DESCS[id] = about.desc;
  if (about.music) MUSIC_FOR_MAP[id] = about.music;
  _ap(id, about.air || CLEAR_AIR);
  const G = MAP_GROUPS[id];
  if (about.sky != null) G._skyColor = about.sky;
  if (about.cell) G._navCell = about.cell;
  if (about.grid === 'concept') { G._gridConcept = true; G._duelLook = about.look || WHITE_GRID_LOOK; }
  if (about.grid === 'map') G._gridMap = true;
}
const planOf = id => MAP_PLANS[id] ||= { steps: [], dress: [], last: null, ready: false, work: null, undo: null };
function planMap(id, ...steps) { planOf(id).steps.push(...steps); }
function dressMapWith(id, step) { planOf(id).dress.push(step); }
// (its theme, if it has one, flat faces and stains come straight after its own boxes, before anybody dresses it)
function planOwnMap(id, draw = () => {}) {
  planMap(id, draw, () => { if (MAP_THEMES[id]) themeMap(id); }, () => { flatShadeMap(MAP_GROUPS[id]); weatherMapGroup(MAP_GROUPS[id]); });
}

// ── fetching ──
const mapFiles = id => (MAP_LIST[id] || MODE_MAPS[id])?.files || [];    // (map-list.js; none: made in the page, or an old map)
const mapHere = id => mapFiles(id).every(f => fetchedFiles.get(f) === true);
// The maps from before the remake (ARCHIVED_MAP_IDS) are a pack of their own: only the story campaign, the Battle Simulator, an old replay and the
// admin's map builder still ask for one. listMap(id) puts it on the list, without building it.
const listMap = (id, fill) => MAP_GROUPS[id] || !ARCHIVED_MAP_IDS.has(id) ? Promise.resolve() : needPack('oldMaps', fill).then(() => buildOldMap(id));
const fetchMap = (id, fill) => mapHere(id) ? listMap(id, fill) : needFiles(mapFiles(id), fill);
const needMap = id => fetchMap(id).then(() => buildMapSlowly(id));
const fetchSoon = id => { fetchMap(id).catch(() => {}); };             // (when it does not come, whoever goes there says so)
// For whoever put a map up without waiting for it: better a moment of open sky than no map at all.
function comeWhenItIsHere(id) {
  console.warn('[map]', id, 'was asked for before its files were here');
  needMap(id).then(() => { if (activeMapName === id) activateMap(id); }, e => console.warn('[map]', id, e));
}

// ── building ──
// What every map gets once, after its own steps: halos round the lamps, and its boxes baked together. (theme-kit.js puts two more in front.)
const MAP_PASSES = [
  id => window.PVP_SHAPES?.apply(id),                                // the outline of an old map: the dressing may have put something outside it
  id => buildMapGlow(id),
  id => settleFaces(id),                                             // no two sides in one plane: they would flicker
  id => mergeMapOnActivate(id),
];
function* mapWork(id, plan) {
  if (plan) plan.undo = rememberMap(id);
  const own = plan ? [...plan.steps, ...plan.dress] : [], steps = [...own, ...MAP_PASSES, ...(plan?.last ? [plan.last] : [])];
  for (const [done, step] of steps.entries()) {
    try { const more = step(id); if (more?.next) for (const at of more) yield (done + (at || 0)) / steps.length; }
    catch (e) { console.warn('[map]', id, 'step', done, e); }
    if (plan && done + 1 === own.length) plan.drawn = true;
    yield (done + 1) / steps.length;
  }
}
const mapIsReady = id => mapHere(id) && (MAP_PLANS[id] ? MAP_PLANS[id].ready : !!MAP_GROUPS[id]);      // (an old map that has not been downloaded has no plan yet)
function finishMap(id) {
  const plan = MAP_PLANS[id];
  if (!MAP_GROUPS[id] || plan?.ready || !mapHere(id)) return;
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
// The same with what is parked there: a hill map is six tenths land, and the rest of the bar is for its vehicles.
let parking = null;                                                     // { id, cars }: the ones that are being made
function buildSomeOfAll(id, ms) {
  const land = WAR_MAPS.has(id) ? .6 : 1, at = buildSomeOfMap(id, ms);
  if (at < 1 || land === 1) return at * land;
  if (parking?.id !== id) parking = { id, cars: window.PVP_VEHICLES?.stockUp(id) || [].values() };
  for (const end = performance.now() + ms; ;) {
    const { done, value } = parking.cars.next();
    if (done) { parking = null; return 1; }
    if (performance.now() >= end) return land + (1 - land) * value;
  }
}
function buildMapSlowly(id, onProgress) {
  return new Promise(done => {
    const turn = () => { const at = buildSomeOfAll(id, 24); onProgress?.(at); if (at >= 1) done(); else setTimeout(turn, 0); };
    turn();
  });
}
// The first screen and the results have time: whoever presses PLAY a few seconds later goes straight in.
function buildSoon(id) {
  const idle = window.requestIdleCallback || (go => setTimeout(go, 50)), playing = () => match ? !match.over : gameStarted;
  const turn = time => { if (!playing() && buildSomeOfAll(id, Math.min(30, time?.timeRemaining() || 10)) < 1) idle(turn); };
  fetchMap(id).then(() => idle(turn), () => {});
}
// For the tools that look at all of them: every map as its own file draws it (the passes follow when it is activated).
function drawEveryMap() {
  for (const [id, plan] of Object.entries(MAP_PLANS)) {
    if (plan.ready || plan.drawn) continue;
    plan.work ||= mapWork(id, plan);
    while (!plan.drawn && !plan.work.next().done);
  }
}

// A picture painted with code: paint(g, w, h). repeat: how often it is laid side by side (a number, or [across, up]); without it, once.
function paintedTexture(w, h, paint, repeat = 0) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...(repeat.length ? repeat : [repeat, repeat])); }
  return t;
}

// ── faces that fight ──
// Two things run into each other with a side in the same plane (two walls at a corner, a deck on a post): both draw it, and it flickers.
// The smaller of the two draws that side 5 mm further in (3 cm out in the scenery, which is only seen from afar). What you bump into
// and stand on does not change.
function settleFaces(id) {
  const NEAR = 0.0015, things = [], v = new THREE.Vector3(), one = new THREE.Vector3(), axes = ['x', 'y', 'z'];
  MAP_GROUPS[id].updateMatrixWorld(true);
  MAP_GROUPS[id].traverse(mesh => {
    const p = mesh.geometry?.attributes.position;
    if (!mesh.isMesh || mesh.isInstancedMesh || !mesh.visible || p.count > 3000 || p.isInterleavedBufferAttribute) return;
    if ([].concat(mesh.material).some(m => m.transparent || m.polygonOffset || !m.depthWrite)) return;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    things.push({ mesh, box: new THREE.Box3().setFromObject(mesh, true), moved: [0, 0, 0, 0, 0, 0] });
  });
  things.sort((a, b) => a.box.min.x - b.box.min.x);
  const meets = (a, b, axis) => a.box.min[axis] < b.box.max[axis] - NEAR && b.box.min[axis] < a.box.max[axis] - NEAR;
  const face = (a, k) => { const [u, w] = axes.filter((_, i) => i !== k); return (a.box.max[u] - a.box.min[u]) * (a.box.max[w] - a.box.min[w]); };
  const beside = axes.flatMap(() => [new Map(), new Map()]);                          // for each of the six sides: thing -> those it shares the plane with
  const link = (map, a, b) => (map.get(a) || map.set(a, []).get(a)).push(b);
  for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length && things[j].box.min.x < things[i].box.max.x - NEAR; j++) {
    const a = things[i], b = things[j];
    if (!meets(a, b, 'y') || !meets(a, b, 'z')) continue;
    for (let side = 0; side < 6; side++) {
      const end = side & 1 ? 'max' : 'min', axis = axes[side >> 1];
      if (Math.abs(a.box[end][axis] - b.box[end][axis]) < NEAR) { link(beside[side], a, b); link(beside[side], b, a); }
    }
  }
  beside.forEach((map, side) => {                                                    // the largest stays where it is; each of the others takes the first free step in
    const placed = new Set();
    for (const a of [...map.keys()].sort((p, q) => face(q, side >> 1) - face(p, side >> 1))) {
      const taken = map.get(a).filter(b => placed.has(b)).map(b => b.moved[side]);
      while (taken.includes(a.moved[side])) a.moved[side]++;
      placed.add(a);
    }
  });
  const edge = MAP_BOT_BOUNDS[id] || MAP_BOUNDS[id];
  for (const { mesh, box, moved } of things) {
    if (!moved.some(Boolean)) continue;
    const IN = Math.max(box.max.x - edge.halfX, -box.min.x - edge.halfX, box.max.z - edge.halfZ, -box.min.z - edge.halfZ) > 3 ? 0.03 : 0.005;
    const p = (mesh.geometry = mesh.geometry.clone()).attributes.position, back = mesh.matrixWorld.clone().invert();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); one.copy(v);
      moved.forEach((n, side) => { const axis = axes[side >> 1], end = side & 1 ? 'max' : 'min'; if (n && Math.abs(v[axis] - box[end][axis]) < NEAR) one[axis] += (side & 1 ? -IN : IN) * n; });
      if (!one.equals(v)) { one.applyMatrix4(back); p.setXYZ(i, one.x, one.y, one.z); }
    }
  }
}

// ── the screen in between ──
// A name, a line and a bar over the whole page. Returns { fill(0..1), close(), ask(line, choices) }: ask puts buttons where the bar was.
function coverPage(name, line, picture) {
  const cover = document.createElement('div');
  cover.id = 'map-cover'; cover.setAttribute('role', 'status');
  cover.style.cssText = 'position:fixed;inset:0;z-index:320000;background:#05090f;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;text-align:center;font-family:var(--w-face);';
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
// The graphics card gets ready for all that hangs on `root`, hidden or not, so that its first picture does not have to wait.
function readyToDraw(root) {
  const odd = [];
  root.traverse(o => { if (o.material && !o.geometry) { odd.push([o, o.material]); o.material = null; } });      // (a muzzle flash: a group that says which material its parts have)
  try { renderer.compile(root, camera, scene); } finally { for (const [o, material] of odd) o.material = material; }
}
// The graphics card gets ready for everything that is in the scene, hidden or not, and for the vehicles that stand far off as plain ones: all at once and
// while the page goes on.
function warmScene() {
  const away = new THREE.Group(); away.children = window.PVP_VEHICLES?.putAway() || [];
  PVP_SPECKS.ready();
  readyToDraw(scene); readyToDraw(away);
  return new Promise(done => { const look = () => renderer.info.programs.every(p => p.isReady()) ? done() : setTimeout(look, 20); look(); });      // (not compileAsync: it breaks when something is thrown away meanwhile)
}
// What it has made ready stays: three.js throws a program away with the last thing that used it, and the next spark or shell case had to wait for it again.
function keepPrograms() { for (const p of renderer.info.programs) if (!p.kept) { p.kept = true; p.usedTimes++; } }
// The first pictures of a map take longest: the cover stays until three came quickly.
async function closeWhenSmooth(cover) {
  const soon = ms => new Promise(done => setTimeout(done, ms));
  for (let i = 0; i < 2; i++) { try { await Promise.race([warmScene(), soon(4000)]); } catch (e) { console.warn('[map]', e); } await soon(100); }      // (twice: the first picture brings in the crowd and the vehicles)
  const end = performance.now() + 2500; let last = 0, quick = 0;
  const look = () => {
    const now = performance.now(); quick = now - last < 70 ? quick + 1 : 0; last = now;
    if (quick >= 3 || now > end) cover.close(); else requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
// Runs go() when the map is there. A map that takes a blink is built on the spot; for a longer one the player sees its picture and a bar.
// When its files do not come, the player is told, and can try again (it does so by itself when the line is back) or go back to the modes.
function withMap(id, go) {
  if (!gunsReady()) { withGuns(() => withMap(id, go)); return; }      // (looks.js)
  if (!WAR_MAPS.has(id) && mapHere(id) && MAP_GROUPS[id] && (mapIsReady(id) || buildSomeOfMap(id, 60) >= 1)) { go(); return; }   // (on a hill map a hundred fighters come in as well, and that is never a blink)
  const picture = MAP_FEELS[id] || WAR_MAPS.has(id) || id === 'parkour' ? MAP_PREVIEW_DIR + id + '.jpg' : '';       // (those of the vote and of King of the Hill have one)
  const cover = coverPage(mapCardLabel(id), 'Building the map…', picture), coming = mapHere(id) ? 0 : 0.4;      // (how much of the bar is for its files)
  const build = () => fetchMap(id, at => cover.fill(coming * at)).then(() => buildMapSlowly(id, at => cover.fill(coming + (1 - coming) * at)))
    .then(() => { try { go(); } finally { closeWhenSmooth(cover); } }, e => {
      console.warn('[map]', id, e);
      const answer = cover.ask('The map did not come. Check the connection.', [['TRY AGAIN', build], ['BACK', () => { cover.close(); openModeMenu(); }]]);
      window.addEventListener('online', () => answer(build), { once: true });
    });
  requestAnimationFrame(() => setTimeout(build, 0));                  // (after the screen has been drawn once)
}

// ── modes that are not part of the page ──
// Their code and their look are fetched the first time somebody opens one (packs.js).
const EXTRA_MODES = {
  backrooms: { name: 'The Backrooms', page: () => window.PVP_BACKROOMS },
  underworld: { name: 'Underworld Campaign', page: () => window.PVP_UNDERWORLD },
  battle_simulator: { name: 'Battle Simulator', page: () => window.PVP_BATTLE_SIM },
  party_cup: { name: 'PARTY CUP', page: () => window.PVP_CUP },
};
async function openExtraMode(id) {
  const mode = EXTRA_MODES[id];
  if (havePack(id) || await fetchedBehindCover(id, mode.name)) mode.page().open();
}
// The bigger modes of the page itself: their code comes when you pick one (mode_boss and the others in packs.js).
const modePack = id => { const cfg = GAME_MODE_CONFIGS[id]; return 'mode_' + (cfg?.subtype || cfg?.type); }, modeIsHere = id => !PACKS[modePack(id)] || havePack(modePack(id));
async function withMode(id, go) { if (modeIsHere(id) || await fetchedBehindCover(modePack(id), PVP_SETS.label(id))) go(); }
// True when it is here. The cover comes only when it takes longer than a blink; a second press while it is on its way does nothing.
const _onItsWay = new Set();
async function fetchedBehindCover(pack, name) {
  if (havePack(pack)) return true;
  if (_onItsWay.has(pack)) return false;
  _onItsWay.add(pack);
  let cover = null; const slow = setTimeout(() => { cover = coverPage(name, 'Loading…'); }, 150);
  const again = () => new Promise(say => {                                  // it did not come: once more (by itself when the line is back), or leave it
    clearTimeout(slow); cover ||= coverPage(name, 'Loading…');
    const answer = cover.ask('It did not come. Check the connection.', [['TRY AGAIN', () => say(true)], ['BACK', () => say(false)]]);
    window.addEventListener('online', () => answer(() => say(true)), { once: true });
  });
  try {
    for (;;) {
      try { await needPack(pack, at => cover?.fill(at)); return true; }
      catch (e) { console.warn('[mode]', pack, e.message); if (!await again()) return false; }
    }
  } finally { clearTimeout(slow); cover?.close(); _onItsWay.delete(pack); }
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
  window.PVP_VEHICLES?.mapGone(id);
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
