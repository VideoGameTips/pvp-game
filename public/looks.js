// 🎨 WHAT WEAPONS AND SKINS LOOK LIKE COMES A MOMENT AFTER THE PAGE.
//
// The 250 stock models are drawn in looks-guns.js, the skins in looks-skins.js: two packs (packs.js). They set out as soon as the first screen can
// be used, guns first. The tables in game.js (names, prices, which builder) are there from the start.
//
//   whenLooks('guns' | 'skins', go)     go now if they are here, or as soon as they are. For a picture, a body, a window that shows a skin.
//   withGuns(go)                        for whatever begins a match: a waiting screen until the guns are here, then go
//   havePack('skins')                   are they here this very moment? (Until then a skin you wear looks like the plain weapon.)
//
// When the line is down nothing breaks and nobody is told off: hands are empty or hold the plain weapon, it is tried again and again, and what
// comes late is put on by itself (looksCame, below).
// A new skin or weapon: its table row in game.js says `build: () => buildX()`, buildX goes into one of the two files, and that is all.
const LOOKS = { guns: { wait: [], coming: null, failed: 0 }, skins: { wait: [], coming: null, failed: 0 } };
function fetchLooks(pack) {
  const L = LOOKS[pack];
  return L.coming ||= (async () => {
    for (let pause = 1500; !havePack(pack); pause = Math.min(30000, pause * 2)) {
      try { await needPack(pack); }
      catch (e) {
        L.failed++; console.warn('[looks]', pack, e.message);
        await new Promise(again => { setTimeout(again, pause); window.addEventListener('online', again, { once: true }); });
      }
    }
    for (const go of L.wait.splice(0)) try { go(); } catch (e) { console.warn('[looks]', pack, e); }
  })();
}
function whenLooks(pack, go) {
  if (havePack(pack)) { go(); return; }
  LOOKS[pack].wait.push(go); fetchLooks(pack);
}
// A match may begin: the guns are here, or two tries went wrong and waiting any longer helps nobody.
const gunsReady = () => havePack('guns') || LOOKS.guns.failed > 1;
let _gunCover = null;
function withGuns(go) {
  if (gunsReady()) { go(); return; }
  if (_gunCover) return;                                   // (pressed twice)
  fetchLooks('guns');
  _gunCover = coverPage('WEAPONS', 'Getting your weapons ready…');
  const since = performance.now(), look = setInterval(() => {
    const s = (performance.now() - since) / 1000;
    _gunCover.fill(0.92 * (1 - Math.exp(-s / 2)));         // (a script does not tell how much of it has come)
    if (!gunsReady() && s < 20) return;
    if (!gunsReady()) LOOKS.guns.failed = 2;
    clearInterval(look); const cover = _gunCover; _gunCover = null;
    try { go(); } finally { cover.close(); }
  }, 60);
}

// ── what was shown without them is put right ──
function gunsCame() {
  const at = { gun: currentWeaponIdx, melee: selectedMeleeIdx, support: selectedSupportIdx };
  for (const kind in HELD) {
    const { models } = HELD[kind], i = at[kind];
    if (!models.standIn.visible || i == null || i < 0) continue;
    models.standIn.visible = false; models[i].visible = true;
    if (kind !== 'gun') ensureHeldWrap(models[i]);
  }
}
function skinsCame() {
  for (const kind in HELD) for (const id of Object.keys(HELD[kind].worn)) wearWhenFree(kind, id);
}
function wearWhenFree(kind, id) {                          // not in the middle of a reload or while it is being drawn
  const { models, items } = HELD[kind], i = items.findIndex(x => x.id === id);
  if (i >= 0 && models.has(i) && models[i].visible && (reloading || _equip)) { setTimeout(() => wearWhenFree(kind, id), 300); return; }
  applyModelSkin(kind, id);
}
LOOKS.guns.wait.push(() => gunsCame());
LOOKS.skins.wait.push(() => skinsCame());
window.addEventListener('load', () => fetchLooks('guns').then(() => { needPack('daily').catch(e => console.warn('[daily]', e.message)); return fetchLooks('skins'); }));       // (any earlier and the page itself would count as still loading)

// The four things you carry are built, and drawn once behind your back, while nothing else goes on: the first time you take one up the game does not
// hold its breath.
function warmKit() {
  const kit = [['gun', selectedPrimaryIdx], ['gun', selectedSecondaryIdx], ['melee', selectedMeleeIdx], ['support', selectedSupportIdx]].filter(([, i]) => i != null && i >= 0);
  for (const [kind, i] of kit) fetchForWeapon(HELD[kind].items[i].id);      // (packs.js)
  const whenIdle = window.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: 3000 }) : fn => setTimeout(fn, 200);
  const next = () => { drawBehindYou(...kit.shift()); if (kit.length) whenIdle(next); };
  whenLooks('guns', () => { if (kit.length) whenIdle(next); });
}
const _drawnOnce = new WeakSet();
function drawBehindYou(kind, i) {                          // the graphics card meets its materials and pictures now
  const m = HELD[kind].models[i];
  if (!m || m.visible || _drawnOnce.has(m)) return;
  _drawnOnce.add(m);
  if (kind !== 'gun') ensureHeldWrap(m);
  const z = m.position.z, culled = [];
  m.traverse(o => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
  m.position.z = z + 30; m.visible = true;
  const inHand = () => kind === 'gun' ? (activeSlot === 'primary' || activeSlot === 'secondary') && currentWeaponIdx === i
    : activeSlot === kind && (kind === 'melee' ? selectedMeleeIdx : selectedSupportIdx) === i;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    for (const o of culled) o.frustumCulled = true;
    if (m.position.z === z + 30) m.position.z = z;
    if (!inHand()) m.visible = false;                      // (you may have taken it up in this very moment)
  }));
}
