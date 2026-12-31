// ── Loadout screen ─────────────────────────────────────────────────────────
function catalogSkin(id){return MODEL_SKINS.find(s=>s.id===id)||MELEE_MODEL_SKINS.find(s=>s.id===id)||SUPPORT_MODEL_SKINS.find(s=>s.id===id);}
const catalogSkinArt={};
function catalogSkinImage(id){
  if(catalogSkinArt[id])return catalogSkinArt[id];
  const def=catalogSkin(id);if(!def)return '';
  const model=def.build();
  try{return (catalogSkinArt[id]=_renderWeaponIcon(model));}finally{disposeBody(model);}
}
function hydrateSkinPicker(panel) {
  panel._skinPreviewCleanup?.();
  if (!havePack('skins')) { whenLooks('skins', () => { if (panel.isConnected && panel.style.display !== 'none') hydrateSkinPicker(panel); }); return; }
  let frame=0,stopped=false;
  const queue=[];
  const drain=()=>{
    frame=0;
    if(stopped||!panel.isConnected||panel.style.display==='none'){queue.length=0;return;}
    const img=queue.shift();
    if(img?.isConnected){
      try{const src=catalogSkinImage(img.dataset.skinPreview);if(src)img.src=src;}
      catch(e){img.style.visibility='hidden';}
    }
    if(queue.length)frame=requestAnimationFrame(drain);
  };
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      observer.unobserve(entry.target);queue.push(entry.target);
    }
    if(queue.length&&!frame)frame=requestAnimationFrame(drain);
  },{root:panel,rootMargin:'80px'});
  panel._skinPreviewCleanup=()=>{stopped=true;observer.disconnect();cancelAnimationFrame(frame);queue.length=0;};
  for(const cell of panel.querySelectorAll('[data-preview-skin]:not([data-preview-skin=""])')){
    const id=cell.dataset.previewSkin,skin=catalogSkin(id);if(!skin)continue;
    const img=document.createElement('img');img.alt=skin.name;img.dataset.skinPreview=id;img.draggable=false;
    cell.firstElementChild.replaceWith(img);observer.observe(img);
  }
}
function findWeaponIdx(id) { return WEAPONS.findIndex(w => w.id === id); }
function findMeleeIdx(id)  { return MELEE_ITEMS.findIndex(m => m.id === id); }
function findUtilIdx(id)   { return SUPPORT_ITEMS.findIndex(s => s.id === id); }
function resolveWeaponLoadoutId(id) {
  if(id==='machine_revolver')return {id:'auto_revolver',skin:null};
  if (id === 'twin_ar') return { id: 'ak20', skin: 'ak20_twin_barrel' };
  if (id === 'swarm_rifle') return { id: 'ak20', skin: 'ak20_swarm_rifle' };
  return { id, skin: null };
}
function resolveMeleeLoadoutId(id) {
  const skin = BASIC_MELEE_SKINS.find(s => s.id === id);
  return skin ? { id: skin.skinFor, skin: skin.id } : { id, skin: null };
}

let loadoutBefore = null; // the picks when the loadout opened — ← BACK puts them back
let liveLoadoutDraft = null;
function selectedLoadoutKit() {
  return liveLoadoutDraft || {p:selectedPrimaryIdx,s:selectedSecondaryIdx,m:selectedMeleeIdx,u:selectedSupportIdx};
}
function discardLiveLoadout() {
  if(!liveLoadoutOpen())return;
  liveLoadoutDraft=null;
  document.getElementById('loadout-screen').style.display='none';
}
// ── After a death in a match against real players (#20) ───────────────────────
// (Against bots you are back after three seconds: backInThree, mode-rules.js.)
// The loadout opens, but READY counts down and respawns you with the kit you had, so a
// death costs a few seconds instead of a full-screen menu and a tap. Touching the screen at all
// (to pick something else) stops the countdown and it's the old manual READY again.
const AUTO_RESPAWN_SECS = 8; // long enough to read the loadout and decide to change it (#20)
let autoRespawn = null;
function startAutoRespawn() {
  cancelAutoRespawn();
  const btn = document.getElementById('loadout-ready-btn');
  const screen = document.getElementById('loadout-screen');
  const st = { left: AUTO_RESPAWN_SECS, btn, screen, stop: () => cancelAutoRespawn() };
  const tick = () => {
    if (!isLoadoutOpen() || loadoutMode !== 'death' || !match || match.over) { cancelAutoRespawn(); return; }
    if (st.left <= 0) { cancelAutoRespawn(); confirmLoadout(); return; }
    // READY stays the label (tapping it still goes at once); the line under it says what happens
    // on its own and how to stop it — nothing told players a touch stops the clock.
    btn.textContent = 'READY';
    const sub = document.createElement('span');
    sub.className = 'auto-respawn-sub';
    sub.textContent = `Auto in ${st.left}s · ${isTouchUI() ? 'tap' : 'click'} any item to stay`;
    btn.appendChild(sub);
    if (!KILLCAM.active) st.left--; // the clock starts once the killcam is over
  };
  for (const ev of ['pointerdown', 'touchstart', 'wheel']) screen.addEventListener(ev, st.stop, true);
  document.addEventListener('keydown', st.stop, true);
  st.timer = setInterval(tick, 1000);
  autoRespawn = st;
  tick();
}
function cancelAutoRespawn() {
  const st = autoRespawn;
  if (!st) return;
  autoRespawn = null;
  clearInterval(st.timer);
  st.btn.textContent = 'READY';
  for (const ev of ['pointerdown', 'touchstart', 'wheel']) st.screen.removeEventListener(ev, st.stop, true);
  document.removeEventListener('keydown', st.stop, true);
}

// ── 🌐 PvP match state (assigned by the server when matchmaking succeeds) ─
// pvpMatch: null = solo with bots (current behavior)
//           { mode, team, opponents: [{socketId, team}], isHost }
let pvpMatch = null;

// ── 💡 Fun facts shown in lobby + at match start ─────────────────────
// Short, true, and useful in the next match. (Chinese: i18n-texts.js)
const FUN_FACTS = [
  'Aim before you shoot: every gun hits better that way.',
  'Out of bullets with somebody in front of you? Your pistol is quicker than a new magazine.',
  'A hit on the head does more damage.',
  'Hurt? Get behind a wall, take the medkit, then fight on.',
  'The ones with a blue arrow are on your team. Stay near them.',
  'You can try most weapons in the Shooting Range. Nobody shoots back there.',
  'A Trial costs 1/20 of the price: one match with a weapon before you buy it.',
  'You get donuts for every match, and more when you win.',
  'The wheel in the shop is free once a day.',
  'Upgrades cost fragments. Chests have them.',
  'Standing still makes you easy to hit. Keep moving, even while you reload.',
  'A shotgun is best right in front of somebody. From far away it does very little.',
  'Every key can be changed: Settings, then Controls.',
  'The Frying Pan does not stop bullets. Many have tried.',
  'Fists are free. They have always been free. They will always be free.',
];
function pickFunFact() { return FUN_FACTS[Math.floor(Math.random() * FUN_FACTS.length)]; }
// Show one at the bottom of a screen you are already sitting on — loadout, waiting,
// match over — instead of across the middle of a firefight (#29).
function showFunFact(screenId) {
  const host = document.getElementById(screenId);
  if (!host) return;
  let el = host.querySelector('.fun-fact');
  if (!el) { el = document.createElement('div'); el.className = 'fun-fact'; host.appendChild(el); }
  el.textContent = pickFunFact();
}

let stagingLobbyMode = null; // mode ID we're currently waiting in, or null
let stagingLobbyState = null; // last received state from server

// 🔎 The 1v1 search countdown (#46). The server sends how long is left; this only counts it down.
let _lobbySearchTick = null;
function hideStagingLobby() {
  const el = document.getElementById('staging-lobby');
  if (el) el.style.display = 'none';
  clearInterval(_lobbySearchTick); _lobbySearchTick = null;
}
function lobbySearchText() {
  const s = stagingLobbyState;
  const left = s && s._searchEnd ? Math.ceil((s._searchEnd - performance.now()) / 1000) : 0;
  if (left <= 0) return '';
  return s.mode === '1v1' ? I18N.t('Looking for a real opponent · {n}s', { n: left }) : I18N.t('Looking for more real players · {n}s', { n: left });   // team modes too (#48)
}
function tickLobbySearch() {
  clearInterval(_lobbySearchTick);
  _lobbySearchTick = setInterval(() => {
    const el = document.getElementById('lobby-search');
    if (el) el.textContent = lobbySearchText();
  }, 500);
}
// ── 🖼️ The 1v1 map vote ────────────────────────────────────────────────────────
// After the opponent is found (a person, or a bot), both sides vote for a map from a PICTURE of each one: a top-down
// plan drawn from the map's real colliders and spawns. The picture is a plain grid of cells first, and the canvas is
// only that grid painted, so a bot can "look at" exactly what the player looks at: it reads the same grid, works out
// how much cover there is, how long the sightlines run, whether there is high ground, and picks the map its taste
// likes. The server settles two different votes with a coin flip (see beginMapPick in server.js).
function mapPictureGrid(mapId, W, H) {
  const b = MAP_BOUNDS[mapId], cols = MAP_COLLIDERS[mapId];
  if (!b || !cols) return null;
  W = W || Math.round(b.halfX * 2); H = H || Math.round(b.halfZ * 2);        // a cell is about a metre
  // 0 floor · 1 low cover · 2 tall cover · 3 ramp · 4 ally pad · 5 enemy pad · 6 raised deck (a landing, a plateau, a tower)
  const cells = new Uint8Array(W * H);
  const cw = b.halfX * 2 / W, ch = b.halfZ * 2 / H;
  for (const c of cols) {
    // the border walls stand just outside the bounds and are not part of the plan
    if (c.min.x < -b.halfX - 0.01 || c.max.x > b.halfX + 0.01 || c.min.z < -b.halfZ - 0.01 || c.max.z > b.halfZ + 0.01) continue;
    if (c.max.y < 0.3) continue;
    // a block you can stand on top of (a landing, a plateau, a tower: 6+ m each way and 2 to 4 m high, from the
    // floor up) is a deck; otherwise you can hop or crouch behind a 1, and a 2 you have to go round
    const wide = c.max.x - c.min.x >= 6 && c.max.z - c.min.z >= 5;
    const code = (wide && c.min.y < 0.1 && c.max.y >= 2 && c.max.y <= 4) ? 6 : c.max.y > 1.8 ? 2 : 1;
    const i0 = Math.max(0, Math.floor((c.min.x + b.halfX) / cw + 1e-6)), i1 = Math.min(W - 1, Math.ceil((c.max.x + b.halfX) / cw - 1e-6) - 1);
    const j0 = Math.max(0, Math.floor((c.min.z + b.halfZ) / ch + 1e-6)), j1 = Math.min(H - 1, Math.ceil((c.max.z + b.halfZ) / ch - 1e-6) - 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (code > cells[j * W + i]) cells[j * W + i] = code;
  }
  // ramps go on top of their own hidden steps (which were drawn as cover)
  for (const r of MAP_RAMPS[mapId] || []) {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = -b.halfX + (i + 0.5) * cw, z = -b.halfZ + (j + 0.5) * ch;
      if (rampSurfaceAt(r, x, z) != null) cells[j * W + i] = 3;
    }
  }
  const sp = MAP_SPAWNS[mapId];
  if (sp) for (const [rect, code] of [[sp.ally, 4], [sp.enemy, 5]]) {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = -b.halfX + (i + 0.5) * cw, z = -b.halfZ + (j + 0.5) * ch;
      if (x >= rect.x0 && x <= rect.x1 && z >= rect.z0 && z <= rect.z1 && cells[j * W + i] === 0) cells[j * W + i] = code;
    }
  }
  const g = typeof MAP_GROUPS !== 'undefined' ? MAP_GROUPS[mapId] : null;
  return { w: W, h: H, cells, look: (g && g._duelLook) || null };
}
// What a bot (or a person) can read off the picture, each 0..1: how much of the plan is cover, how much of that is
// tall, how long the clear lanes run, how far a spot in the open is from anything to stand behind, and how much of
// it is high ground (ramps and the decks they climb to).
function mapPictureFeel(grid) {
  const { w, h, cells } = grid, n = w * h;
  let low = 0, tall = 0, high = 0;
  for (let k = 0; k < n; k++) { const c = cells[k]; if (c === 1) low++; else if (c === 2) tall++; else if (c === 3 || c === 6) high++; }
  let laneSum = 0;                                          // per column, the longest run with nothing tall in it
  for (let i = 0; i < w; i++) {
    let run = 0, best = 0;
    for (let j = 0; j < h; j++) { const c = cells[j * w + i]; if (c === 2 || c === 6) run = 0; else { run++; if (run > best) best = run; } }
    laneSum += best / h;
  }
  const solid = c => c === 1 || c === 2 || c === 6;
  const dist = new Int16Array(n).fill(-1), q = [];          // steps from each open cell to the nearest cover
  for (let k = 0; k < n; k++) if (solid(cells[k])) { dist[k] = 0; q.push(k); }
  for (let qi = 0; qi < q.length; qi++) {
    const k = q[qi], i = k % w, j = (k - i) / w;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = i + di, y = j + dj;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const m = y * w + x;
      if (dist[m] < 0) { dist[m] = dist[k] + 1; q.push(m); }
    }
  }
  let dSum = 0, dN = 0;
  for (let k = 0; k < n; k++) if (!solid(cells[k]) && dist[k] >= 0) { dSum += Math.min(dist[k], 12); dN++; }
  return {
    cover: (low + tall) / n, tall: tall / n, lanes: laneSum / w,
    exposure: dN ? dSum / dN / 12 : 1, platform: Math.min(1, high / (n * 0.05)),
  };
}
// The same numbers for the maps in the vote, written down so that a card can be shown before its map is built
// (cover, tall, lanes, exposure, platform). tools/verify-boot.js works them out again and says when a line is out of date.
const MAP_FEELS = {
  fresh_grid: [0.076, 0.054, 0.605, 0.445, 1],
  forge: [0.484, 0.484, 0.281, 0.174, 1],
  alleys: [0.471, 0.457, 0.346, 0.233, 0.571],
  citadel: [0.441, 0.424, 0.31, 0.17, 0.896],
  rail_yard: [0.415, 0.415, 0.301, 0.222, 0.937],
  gridlocked: [0.373, 0.065, 0.779, 0.346, 0],
  foundry_core: [0.152, 0.136, 0.472, 0.583, 0.189],
  sky_dockyard: [0.153, 0.12, 0.647, 0.41, 0.261],
  alpha: [0.211, 0.165, 0.45, 0.249, 1],
  ascend: [0.478, 0.462, 0.232, 0.261, 0.869],
  siege: [0.392, 0.351, 0.447, 0.246, 0.794],
  octagon: [0.463, 0.431, 0.375, 0.327, 0.238],
  octagon_fort: [0.592, 0.48, 0.383, 0.159, 0],
  crossshift_v2: [0.493, 0.422, 0.183, 0.162, 0.455],
  crossshift_s2: [0.531, 0.473, 0.173, 0.15, 0.698],
  super_flank: [0.479, 0.455, 0.204, 0.183, 0.646],
  big_alpha: [0.183, 0.149, 0.396, 0.309, 1],
  aftermath: [0.284, 0.233, 0.406, 0.313, 0.565],
  infinity: [0.073, 0.057, 0.638, 0.67, 0.207],
  trench_network: [1, 1, 0, 1, 0],
  highland_ridge: [0.331, 0.323, 0.206, 0.293, 1],
  scrapyard: [0.551, 0.515, 0.154, 0.189, 0.896],
  colosseum: [0.526, 0.514, 0.325, 0.479, 0.413],
  nexus: [0.476, 0.443, 0.191, 0.263, 1],
  downtown: [0.376, 0.372, 0.215, 0.422, 1],
  warfield: [0.69, 0.689, 0.156, 0.199, 0.496],
  fortress: [0.193, 0.189, 0.393, 0.793, 0.467],
  legion: [0.301, 0.294, 0.421, 0.572, 0.711],
  dockyard: [0.191, 0.179, 0.536, 0.44, 0.155],
  summit: [0.156, 0.149, 0.501, 0.568, 0.303],
  ruins: [0.106, 0.099, 0.409, 0.512, 0.731],
  wasteland: [0.161, 0.154, 0.348, 0.516, 0.119],
};
function mapFeel(id) {
  const known = MAP_FEELS[id];
  if (known) { const [cover, tall, lanes, exposure, platform] = known; return { cover, tall, lanes, exposure, platform }; }
  const plan = MAP_PLANS[id], grid = mapHere(id) && (!plan || plan.ready || plan.drawn) ? mapPictureGrid(id) : null;   // (an old map, or one made in the map maker)
  return grid ? mapPictureFeel(grid) : null;
}
// Four tastes a bot can have, as weights on the features above.
const MAP_BOT_TASTES = {
  rusher:  { text: 'likes to fight close, in the tangle',   w: { cover: 1.4, exposure: -1.2, lanes: -2.5 } },   // (the duel maps are twice the size now and every one has long lanes: a rusher wants the one with the shortest)
  sniper:  { text: 'wants long sightlines',                 w: { lanes: 1.6, exposure: 0.5, cover: -0.8 } },
  climber: { text: 'wants the high ground',                 w: { platform: 1.7, cover: 0.3 } },
  brawler: { text: 'likes tall walls to break up the lines', w: { tall: 1.5, lanes: -0.8 } },
};
// Look at every option's picture and choose one. `noise` is how much the bot's mind wanders: more on easy, almost
// none on hard. Returns the choice and the reason it would give.
function botPickMap(options, tasteId, difficulty = 'medium', rng = Math.random) {
  const taste = MAP_BOT_TASTES[tasteId] || MAP_BOT_TASTES.rusher;
  const feels = options.map(mapFeel);
  const keys = ['cover', 'tall', 'lanes', 'exposure', 'platform'];
  const range = {};
  for (const k of keys) {
    const vs = feels.filter(Boolean).map(f => f[k]);
    range[k] = { lo: Math.min(...vs), span: (Math.max(...vs) - Math.min(...vs)) || 1 };
  }
  const amp = difficulty === 'easy' ? 1.1 : difficulty === 'hard' || difficulty === 'expert' ? 0.05 : 0.35;
  let best = null;
  options.forEach((id, i) => {
    const f = feels[i]; if (!f) return;
    let score = 0;
    for (const [k, wt] of Object.entries(taste.w)) score += wt * (f[k] - range[k].lo) / range[k].span;
    score += (rng() - 0.5) * 2 * amp;
    if (!best || score > best.score) best = { mapId: id, score };
  });
  return best ? { mapId: best.mapId, why: taste.text, taste: tasteId } : { mapId: options[0], why: 'no preference', taste: tasteId };
}
// A few words a person can use to compare the pictures.
function mapPictureBlurb(feel) {
  const bits = [];
  bits.push(feel.platform >= 0.55 ? 'lots of high ground' : feel.platform >= 0.3 ? 'ramps and decks' : 'mostly ground level');
  bits.push(feel.lanes >= 0.62 ? 'long lanes' : feel.lanes >= 0.52 ? 'open lanes' : 'broken lanes');
  return bits.join(' · ');
}
function drawMapPicture(canvas, grid, opts = {}) {
  if (!canvas || !grid) return;
  const g = canvas.getContext('2d'); if (!g) return;
  const look = grid.look || { floor: '#222a40', fine: '#39466a', bold: '#6a80bc', low: '#77839e', tall: '#5a6688', accent: '#6aa0ff', wall: '#3a4466' };
  const W = canvas.width, H = canvas.height, sx = W / grid.w, sy = H / grid.h;
  g.save();
  if (opts.flip) { g.translate(W, H); g.rotate(Math.PI); }   // your own side is always the bottom of the picture
  g.fillStyle = look.floor; g.fillRect(0, 0, W, H);
  g.strokeStyle = look.fine; g.lineWidth = 1;
  for (let i = 0; i <= grid.w; i += 4) { g.beginPath(); g.moveTo(i * sx, 0); g.lineTo(i * sx, H); g.stroke(); }
  for (let j = 0; j <= grid.h; j += 4) { g.beginPath(); g.moveTo(0, j * sy); g.lineTo(W, j * sy); g.stroke(); }
  for (let j = 0; j < grid.h; j++) for (let i = 0; i < grid.w; i++) {
    const c = grid.cells[j * grid.w + i];
    if (!c) continue;
    g.fillStyle = c === 1 ? look.low : c === 2 ? look.tall : c === 3 ? look.accent : c === 6 ? look.wall
      : c === 4 ? 'rgba(58,106,255,0.55)' : 'rgba(255,74,74,0.55)';
    g.fillRect(i * sx, j * sy, sx + 0.5, sy + 0.5);
  }
  g.strokeStyle = look.bold; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3);
  g.restore();
}
// One card of the vote: a screenshot of the map (public/map-previews, made by tools/render-map-previews.js), its name,
// and, when there are only a few to choose between, what the plan says about it. A map with no screenshot yet (a new
// one) falls back to the plan drawn from its colliders.
const MAP_PREVIEW_DIR = 'map-previews/';
// A mode with nobody to vote with (it is you and bots, in a private match) asks the same way: a picture of each map,
// one tap, or RANDOM. It replaces the MAP button that used to sit on the mode screen before anything had started.
function modeUsesMapChoice(cfg) {
  return !!cfg && !['br', 'lobby', 'dday', 'range', 'obby'].includes(cfg.type) && !cfg.forcedMap;
}

// Into the room where the players of a match are gathered, to wait until everybody is ready. 1v1 has no teams to sort out, so READY on the loadout is the
// ready (#46): the server looks for a real opponent for a few seconds, then gives you a bot.
function gatherFor(modeId, ready = modeId === '1v1') {
  stagingLobbyMode = modeId;
  socket.emit('joinStagingLobby', { mode: modeId, map: lobbyPrePick(modeId, pickedMap) }); // the server honours it (#17)
  if (ready) socket.emit('setLobbyReady', { ready: true, fillBots: true });
  showStagingLobby(modeId);
}
function confirmLoadout() {
  cancelAutoRespawn();
  if(liveLoadoutOpen()){
    const kit=liveLoadoutDraft,previous=loadoutBefore;
    discardLiveLoadout();syncLiveLoadoutButton();
    if(!liveLoadoutAllowed()||!kit)return;
    const used=match.liveKitUses ||= {guns:new Set([previous.p,previous.s]),utilities:new Set([previous.u])};
    for(const idx of [kit.p,kit.s]){
      if(used.guns.has(idx))continue;
      const w=applyUpgrades(WEAPONS[idx]);
      if(w.id==='fission_disc')weaponAmmo[idx]={ammo:window.PVP_FISSION_DISC?.available?1:0,reserve:0};
      else if(w.id!=='harpoon_gun'||!window.PVP_TETHER_WEAPONS?.deployed)weaponAmmo[idx]={ammo:w.mag,reserve:w.reserve};
      used.guns.add(idx);
    }
    if(!used.utilities.has(kit.u)){supportUses[kit.u]=SUPPORT_ITEMS[kit.u].uses;used.utilities.add(kit.u);}
    ({p:selectedPrimaryIdx,s:selectedSecondaryIdx,m:selectedMeleeIdx,u:selectedSupportIdx}=kit);
    if(isDead){if(match.type==='elim')watchEliminationRound();return;}
    equipActiveSlot();broadcastHeldWeapon();requestPointerLockSafe();
    return;
  }
  // Guard: both slots must be chosen (belt-and-suspenders against spurious mobile touch events)
  if (!loadoutReady()) return;
  sanitizeLoadoutSlots();       // and the right kind in each: a primary in the secondary slot is put right here

  document.getElementById('loadout-screen').style.display = 'none';
  if (loadoutMode === 'own') { window.PVP_EASY.keepHeld(); window.PVP_EASY.playChosen(); return; }      // the loadout you just picked: into the match with it
  if(gameStarted&&isDead&&match?.type==='elim'&&!match.over){
    watchEliminationRound();
    showAnnouncement('LOADOUT UPDATED','Active next round','#4cf',1400);return;
  }
  if(gameStarted&&!isDead){
    exitSpectator();
    for(const id of ['death-screen','waiting-screen'])document.getElementById(id).style.display='none';
  }
  resetCombatResources();
  warmKit();                                      // (looks.js: build the four while there is time)

  if (!gameStarted) {
    // ── Find the mode ID and decide whether to route through the staging lobby ──
    const modeId = currentModeId();
    // Lobby-eligible modes: 1v1/2v2/3v3 (elim) + 5v5/10v10 (race) + FFA + KOTH
    const lobbyEligible = ['1v1','2v2','3v3','5v5','10v10','ffa5','ffa15',
                            'gungame','oitc','juggernaut','infection','sniper_only','speedrun'];
    if (modeId && lobbyEligible.includes(modeId)) {
      gatherFor(modeId);
      return;
    }
    // Non-lobby modes (frontlines, dday, laststand, range, etc.): spawn bots immediately
    const startSolo = () => { gameStarted = true; spawnGameBots(); requestPointerLockSafe(); startLoop(); };
    if (modeUsesMapChoice(selectedModeConfig) && mapPoolForMode(modeId).length > 1) pickMapSolo(modeId, () => startOnMap(startSolo));   // nobody to vote with: you pick alone
    else startOnMap(startSolo);
  } else if (loadoutMode === 'swap' || loadoutMode === 'waiting') {
    // Mid-game swap via trashcan — player is still alive, no respawn needed
    requestPointerLockSafe();
  } else {
    // Respawn after death on this player's team side, don't rely on the server's center spawn.
    resetPlayerForRound();
    grantSpawnShield(3000);
    requestPointerLockSafe();
  }
}

// A screen that needs the mouse opened mid-game: give the cursor back. While the pointer is locked
// the browser sends every click to the canvas, so on desktop the loadout, the end screen and the
// elimination waiting screen could not be clicked until the player found Esc (#25) — not even to
// stop the respawn countdown. READY / PLAY AGAIN re-lock as before.
function releasePointer() {
  if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
}
function requestPointerLockSafe() {
  if (window.PVP_BATTLE_SIM?.active || window.PVP_DOMAIN?.editing || liveLoadoutOpen()) return;
  if (!renderer.domElement.requestPointerLock) return;
  try {
    const lock = renderer.domElement.requestPointerLock();
    if (lock && typeof lock.catch === 'function') lock.catch(() => {});
  } catch (e) {}
}

// ── Start ──────────────────────────────────────────────────────────────────
// ── User accounts + admin item unlocks ────────────────────────────────────
let currentUser = null; // { username, password, unlocks: [], isAdmin: false }
// 🎭 Locally-chosen character skin (others see it via setSkin broadcast)
let mySkin = (() => { try { const s = localStorage.getItem('pvp_skin'); return SKIN_IDS.includes(s) ? s : 'default'; } catch(e){ return 'default'; } })();
let myHair=(()=>{try{return cleanHairChoice(JSON.parse(localStorage.getItem('pvp_hair')||'null'));}catch(e){return null;}})();
let _hairSyncTimer=null;
function setMyHair(choice){
  myHair=cleanHairChoice(choice);
  try{localStorage.setItem('pvp_hair',JSON.stringify(myHair));}catch(e){}
  if(PLAYER_VIEW.actor){scene.remove(PLAYER_VIEW.actor);disposeBody(PLAYER_VIEW.actor);PLAYER_VIEW.actor=null;}
  if(SOCIAL_VIEW.mode)stopSocialView();
  clearTimeout(_hairSyncTimer);_hairSyncTimer=setTimeout(()=>emitMySkin(),350);
}
try { refreshViewArms(); } catch (e) {}   // now that the skin is known, the arms take its colours
function emitMySkin() {
  try { refreshViewArms(); } catch (e) {}   // your own sleeves follow the skin you are wearing
  if (!socket) return;
  socket.emit('setSkin', { skin: mySkin, isAdmin: !!(currentUser && currentUser.isAdmin), skinData: _pxWireFor(mySkin), hair:myHair, finisher: myFinisher });
  syncAdminTestSettings();
  _sentWeaponId = null; broadcastHeldWeapon();   // a reconnect or room change clears what the server knew
  _sentWrapId = undefined; try { emitMyWrap(); } catch (e) {}
  _sentViewMode = undefined;
  try { socket.emit('getWraps'); } catch (e) {}
}
// Admin cheat toggles — only active when currentUser.isAdmin
const adminCheats = {
  fly: false,
  killAura: false,
  infiniteAmmo: false,
  unlimitedTime: false,
  godMode: false,
  aimbot: false,
  speed: false,
  freezeBots: false,
  explosive: false,
  octoMode: false,
};
// How strong each hack is: the sliders in the admin panel (hp 0 = the mode's own health).
const ADMIN_DEFAULTS = { flyUp: 6, flyForward: 1, speed: 3, hp: 0, ring: 25 };
const adminSettings = Object.assign({}, ADMIN_DEFAULTS);
try { const sv = JSON.parse(localStorage.getItem('pvp_admin_settings') || 'null'); if (sv) for (const k in ADMIN_DEFAULTS) if (Number.isFinite(sv[k])) adminSettings[k] = sv[k]; } catch (e) {}
function saveAdminSettings() { try { localStorage.setItem('pvp_admin_settings', JSON.stringify(adminSettings)); } catch (e) {} }
function adminFlyActive() { return !!(adminCheats.fly && currentUser?.isAdmin && !isDead); }
let serverUnlimitedMatchTime = false;
function adminInfiniteAmmoActive() { return !!(currentUser?.isAdmin && adminCheats.infiniteAmmo && match?.type !== 'range'); }
function matchTimeUnlimited() { return serverUnlimitedMatchTime || !!(currentUser?.isAdmin && adminCheats.unlimitedTime); }
function syncAdminTestSettings() {
  if (currentUser?.isAdmin) socket.emit('adminTestSettings', { infiniteAmmo:!!adminCheats.infiniteAmmo, unlimitedTime:!!adminCheats.unlimitedTime });
}
socket.on('matchTimeSetting', data => {
  serverUnlimitedMatchTime = !!data?.unlimited;
  if (gameStarted && match) updateMatchHUD();
});

// The account as the server sends it.
function userFrom(r, password) {
  return { username: r.username, password, unlocks: r.unlocks || [], purchased: r.purchased || [], credits: r.credits ?? 0, fragments: r.fragments ?? 0, chests: r.chests || { common: 0, rare: 0 }, upgrades: r.upgrades || {}, 
    skinCases: r.skinCases || [], skinCasePacks: r.skinCasePacks || {}, skinInventory: r.skinInventory || [], freeSpinAvailable: !!r.freeSpinAvailable, 
    adminPassExpiresAt: r.adminPassExpiresAt || 0, ffaDamage: r.ffaDamage || 0, ffaWins: r.ffaWins || 0, ffaLegend: !!r.ffaLegend, isAdmin: !!r.isAdmin };
}
// On page load: try to auto-login with stored credentials. Deferred a tick: called inline it ran
// before `const AUTH_BASE` below was initialised, so authRequest threw (twice — its catch reads
// AUTH_BASE too), the rejection was swallowed and returning players never got signed in early.
setTimeout(function tryAutoLogin() {
  try {
    const saved = JSON.parse(localStorage.getItem('pvp_user') || 'null');
    if (saved && saved.username && saved.password) {
      const nameEl = document.getElementById('name-input');
      const passEl = document.getElementById('pass-input');
      if (nameEl) nameEl.value = saved.username;
      // A guest's secret stays out of the password box; a real account shows its (filled) box.
      if (passEl && !saved.guest) { passEl.value = saved.password; setLoginBoxOpen(true); }
      // Silently try to log in — populate currentUser if successful
      authRequest('/auth/login', saved).then(r => {
        if (r && r.ok && !currentUser) {   // (somebody quicker, or a Sushi ID, may be in already)
          currentUser = userFrom(r, saved.password);
          applyProgress(currentUser, r);
          refreshLegendSkins();
          const wb = document.getElementById('welcome-back');
          if (wb) {
            const extra = (r.unlocks || []).length;
            wb.textContent = r.isAdmin ? `ADMIN · ${r.username}` : `Welcome back, ${r.username}` + (extra && !saved.guest ? ` · ${extra} admin items unlocked` : '');
            wb.style.color = r.isAdmin ? '#ff4444' : '#88ccff';
            wb.style.display = 'block';
          }
        }
      }).catch(()=>{});
    }
  } catch (e) {}
}, 0);

// Resolved once at the top of this file — see the SERVER block. Must NOT be ''
// on sushigamelab.com: the game is proxied under /pvp/ there.
// 🔐 Mirrors passwordProblem() in server.js (gotcha #4). The server decides;
// this copy only means the form can answer before the round trip. Keep the
// two lists the same or a password accepted here is refused there.
const WORST_PASSWORDS = new Set([
  'password', 'password1', 'password123', '12345678', '123456789', '1234567890',
  'qwertyui', 'qwerty123', 'iloveyou', 'princess', 'football', 'baseball',
  'letmein1', 'welcome1', 'monkey12', 'dragon12', 'sunshine', 'superman',
  'trustno1', 'starwars', 'whatever', 'computer', 'minecraft', 'fortnite',
  'roblox12', 'pokemon1', 'abcd1234', 'abc12345', 'admin123', 'administrator',
]);
function isKeyboardRun(p) {
  if (p.length < 4) return false;
  const step = p.charCodeAt(1) - p.charCodeAt(0);
  if (step !== 1 && step !== -1) return false;
  for (let i = 2; i < p.length; i++) if (p.charCodeAt(i) - p.charCodeAt(i - 1) !== step) return false;
  return true;
}
function passwordProblem(pw, username) {
  const p = String(pw == null ? '' : pw);
  if (p.length < 8) return 'Password needs at least 8 characters.';
  if (p.length > 200) return 'Password is too long (200 characters max).';
  if (/^\s|\s$/.test(p)) return 'Password cannot start or end with a space.';
  if (WORST_PASSWORDS.has(p.toLowerCase())) return 'That is one of the most guessed passwords in the world. Pick another.';
  if (/^(.)\1+$/.test(p)) return 'That is one character held down. Pick something else.';
  if (isKeyboardRun(p)) return 'That is a straight run across the keyboard. Pick something else.';
  if (username && p.toLowerCase().includes(String(username).toLowerCase())) return 'Password cannot contain your username.';
  return null;
}

const AUTH_BASE = SERVER.base;
async function authRequest(url, body, method = 'POST', options = {}) {
  try {
    const r = await fetch(AUTH_BASE + url, method === 'GET' ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: !!options.keepalive,
    });
    return await r.json();
  } catch (e) {
    console.warn('[auth] network error:', e?.message || e, '(base:', AUTH_BASE + ')');
    return { error: IS_LOCAL_DEV
      ? 'The game server is not running on this computer.'
      : 'cannot reach the server right now — check your connection and try again' };
  }
}

function setAuthStatus(text, color) {
  const el = document.getElementById('auth-status');
  if (el) { el.textContent = text; el.style.color = color || '#ccc'; }
}

// ── Login (#11) ──────────────────────────────────────────────────────────────
// A nickname is enough. With a password it's the old flow: log in, or create that account.
// Without one you play as a guest — a real account whose password is a random secret kept on
// this device (localStorage `pvp_user.guest`), so the shop, skins and rewards need no guest mode.
function setLoginBoxOpen(open) {
  const box = document.getElementById('login-box'), btn = document.getElementById('login-toggle');
  if (box) box.hidden = !open;
  if (btn) btn.setAttribute('aria-expanded', String(open));
}
function randomDigits(n) { let s = ''; for (let i = 0; i < n; i++) s += Math.floor(Math.random() * 10); return s; }
function guestSecret() {
  const b = new Uint8Array(18); crypto.getRandomValues(b);
  return Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
}
async function registerGuest(nick) {
  const password = guestSecret();
  let username = nick || ('Player' + randomDigits(4));
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await authRequest('/auth/register', { username, password });
    if (r && r.ok) return { result: r, creds: { username: r.username, password, guest: true } };
    if (r?.error !== 'username taken' || nick) return { error: r?.error || 'Login failed' };   // a typed one is never renamed (#38)
    username = 'Player' + randomDigits(4);   // no nickname given: another random one
  }
  return { error: 'username taken' };
}
async function startGame() {
  if (gameStarted || startGame.busy) return;
  if (window.PVP_SUSHI?.play()) return;      // the Sushi ID card is up: PLAY means its button (STEALTH COLLECTION presses PLAY too)
  startGame.busy = true; // a double tap must not create two guest accounts
  try { await login(); } finally { startGame.busy = false; }
}
async function login() {
  const name = document.getElementById('name-input').value.trim();
  const pass = document.getElementById('pass-input').value;
  if (name && (name.length < 2 || name.length > 16)) { setAuthStatus('Nicknames need 2–16 characters', '#ff6666'); return; }

  if (pass) {
    if (!name) { setAuthStatus('Enter the nickname of your account', '#ff6666'); return; }
    setAuthStatus('Signing in…', '#cccccc');
    // Try login first; if user doesn't exist, fall through to register
    let result = await authRequest('/auth/login', { username: name, password: pass });
    if (result.error === 'user not found') {
      const weak = passwordProblem(pass, name);
      if (weak) { setLoginBoxOpen(true); setAuthStatus(weak, '#ff6666'); return; }
      setAuthStatus(`Creating new account "${name}"…`, '#88ccff');
      result = await authRequest('/auth/register', { username: name, password: pass });
    }
    if (!result || result.error) { setAuthStatus(result?.error || 'Login failed', '#ff6666'); return; }
    const creds = { username: result.username, password: pass, guest: false };
    const sushi = await window.PVP_SUSHI?.connect(result, creds);      // "I already have a PVP account" (sushi-login.js)
    finishLogin(sushi ? sushi.result : result, sushi ? sushi.creds : creds);
    return;
  }

  // Nickname only. Same device, same nickname (or none typed) → back into your guest profile.
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem('pvp_user') || 'null'); } catch (e) {}
  if (saved && !saved.guest && name === saved.username) {
    // Their own account, password box cleared: don't quietly turn them into "name1234".
    setLoginBoxOpen(true);
    setAuthStatus('That nickname has a password — enter it above, or pick another nickname', '#ffcc66');
    return;
  }
  setAuthStatus('Joining…', '#cccccc');
  if (saved && saved.guest && (!name || name === saved.username)) {
    const r = await authRequest('/auth/login', { username: saved.username, password: saved.password });
    if (r && r.ok) { finishLogin(r, saved); return; }
    if (r?.error !== 'user not found') { setAuthStatus(r?.error || 'Could not reopen your guest account. Try again.', '#ff6666'); return; }
    // (the server lost it — fall through and make a fresh guest with the same nickname)
  }
  // A nickname you typed is yours or nobody's: taken → say so, offer a free one, stay here. It used
  // to become "name1234" on the way into the lobby, so two players could look alike (#38).
  if (name && !(saved && saved.guest && name === saved.username)) {
    const av = await authRequest('/auth/available?username=' + encodeURIComponent(name), null, 'GET');
    if (av && av.available === false) {
      const input = document.getElementById('name-input');
      if (av.suggestion && input) input.value = av.suggestion;
      setAuthStatus(av.error ? av.error : av.suggestion ? `"${name}" is taken — try ${av.suggestion}, or type another` : `"${name}" is taken — pick another nickname`, '#ffcc66');
      return;
    }
  }
  const g = await registerGuest(name || (saved && saved.guest ? saved.username : ''));
  if (g.error) { setAuthStatus(g.error === 'username taken' ? `"${name}" is taken — pick another nickname` : g.error, '#ff6666'); return; }
  finishLogin(g.result, g.creds);
}
function finishLogin(result, creds) {
  currentUser = Object.assign(userFrom(result, creds.password), { guest: !!creds.guest, sushi: !!creds.sushi });
  applyProgress(currentUser, result);
  refreshLegendSkins();
  // A Sushi ID leaves nothing behind here: signed out on the site means signed out in the game.
  if (!creds.sushi) try { localStorage.setItem('pvp_user', JSON.stringify({ username: result.username, password: creds.password, ...(creds.guest ? { guest: true } : {}) })); } catch (e) {}
  if (result.weakPassword && !creds.guest) nudgeWeakPassword();
  collectPaidDonuts();                       // came back from Stripe? pick up the donuts
  setAuthStatus(result.isAdmin ? `ADMIN ACCESS GRANTED · ${result.username}` : `Logged in as ${result.username}`, result.isAdmin ? '#ff4444' : '#88ff88');

  const name = result.username;
  players[myId] && (players[myId].name = name);
  socket.emit('setName', { username: name, password: creds.password });   // the server checks it's really this account (#38)
  emitMySkin();
  document.getElementById('overlay').style.display = 'none';
  document.body.classList.remove('login-open');
  // Let go of the nickname/password field. Chrome already drops focus once the overlay hides; this
  // covers engines that don't, where a focused field keeps a phone's keyboard up over the game and
  // switches off the V / T / melee keys on desktop.
  if (document.activeElement) document.activeElement.blur();
  stopOnlineCount();
  updateUserInfoBar(); // populate user info for the mode screen
  // 🥚 Easter eggs on login (cursed password / secret name)
  try { checkLoginEggs(name, creds.guest || creds.sushi ? '' : creds.password); } catch (e) {}
  // PLAY, MODES, WEAPONS or SHOP was pressed on the first screen (easy-start.js); without that, the lobby.
  if (!window.PVP_EASY?.arrive()) selectMode('lobby13');
}

// "N online" on the login screen, so nobody walks into an empty game unwarned (#11).
let _onlineTimer = null;
async function refreshOnlineCount() {
  const el = document.getElementById('online-count');
  if (!el) return;
  try {
    const { online } = await (await fetch(SERVER.base + '/status')).json();
    el.textContent = online > 1 ? `${online} players online` : 'You are the first one here. Bots fill every match.';
  } catch (e) { el.textContent = ''; }
}
function stopOnlineCount() { clearInterval(_onlineTimer); _onlineTimer = null; }
refreshOnlineCount();
_onlineTimer = setInterval(refreshOnlineCount, 15000);
document.getElementById('login-toggle').addEventListener('click', () => setLoginBoxOpen(document.getElementById('login-box').hidden));

// ════════════════════════════════════════════════════════════════════════════
// 💬 CUSTOM CHAT (press V) — sends a plain chat line and lets nearby ally bots
//    toss back short squad replies after the cheeky filter.
// ════════════════════════════════════════════════════════════════════════════
//   • virus-y / code-y input → "I love donuts"
//   • swearing             → "what just happened?"
//   • mean / toxic         → "you're so good"
//   • anything else        → sent as typed
function filterVChat(raw) {
  const t = (raw || '').trim();
  if (!t) return null;
  if (/[<>{}]|<\/|script|onerror|onload|javascript:|eval\(|function\s*\(|https?:\/\/|drop\s+table|select\s+\*|\brm\s+-rf\b|\.exe\b|powershell|\bsudo\b|\bimport\b|\bcmd\b/i.test(t)) return "I love donuts";
  if (/\b(f+u+c+k+\w*|f\*+c?k|sh[i1!]t+|b[i1!]tch|assh[o0]le|bastard|d[i1]ck|cunt|cock|crap|d[a@]mn|piss|slut|whore|wtf|stfu|fck|fk|n[i1]gg\w*|f[a@]g\w*|retard\w*)\b/i.test(t)) return "what just happened?";
  // 💸 Protect the paying customers: P2W slander becomes praise.
  if (/\b(p2w|p\s*2\s*w|pay\s*(2|to)\s*win|no\s*skill|skill\s*less|zero\s*skill)\b/i.test(t)) return "amazing weapon";
  if (/\b(noob|trash|garbage|loser|idiots?|stupid|dumb|sucks?|ugly|kys|kill\s+yourself|\bez\b|get\s+good|gtfo|hate\s+you|bad\s+player|(ur|you'?re)\s+(so\s+)?bad|cringe|clown|uninstall|cry\s+about\s+it|skill\s+issue)\b/i.test(t)) return "you're so good";
  return t;
}
function openVChat() {
  if (!gameStarted) return;
  let box = document.getElementById('vchat-box');
  if (!box) {
    box = document.createElement('div'); box.id = 'vchat-box';
    const inp = document.createElement('input');
    inp.id = 'vchat-input'; inp.type = 'text'; inp.maxLength = 80; inp.autocomplete = 'off';
    inp.className = 'field'; inp.placeholder = 'Say something. Enter sends it.';
    box.appendChild(inp); document.body.appendChild(box);
    inp.addEventListener('keydown', ev => {
      ev.stopPropagation(); // don't leak typing into gameplay keybinds
      if (ev.code === 'Enter')       { sendVChat(inp.value); inp.value = ''; closeVChat(); }
      else if (ev.code === 'Escape') { inp.value = ''; closeVChat(); }
    });
  }
  box.style.display = 'block';
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  const inp = document.getElementById('vchat-input'); inp.value = '';
  setTimeout(() => inp.focus(), 0);
}
function closeVChat() {
  const box = document.getElementById('vchat-box'); if (box) box.style.display = 'none';
  try { requestPointerLockSafe(); } catch (e) {}
}
// "/adminpanel @me <password>" — asks the server to make this account an admin; the password never goes into chat.
function handleClaimAdminCommand(raw) {
  const m = String(raw || '').trim().match(/^\/adminpanel\s+@me(?:\s+(\S+))?$/i);
  if (!m) return false;
  if (!currentUser || currentUser.guest) { pushChatLine('Log in to an account first.', '#ff7777'); return true; }
  if (!m[1]) { pushChatLine('Admin: type /adminpanel @me <password>', '#ff8888'); return true; }
  authRequest('/auth/claim-admin', { username: currentUser.username, password: currentUser.password, adminPass: m[1] }).then(r => {
    if (!r || r.error) { pushChatLine('Admin: ' + (r?.error || 'no answer'), '#ff7777'); return; }
    currentUser.isAdmin = true;
    currentUser.unlocks = r.unlocks || currentUser.unlocks;
    currentUser.credits = r.credits ?? currentUser.credits;
    currentUser.skinInventory = r.skinInventory || currentUser.skinInventory;
    try { updateUserInfoBar(); } catch (e) {}
    pushChatLine('Admin: you are an admin now.', '#ff8888');
    withPack('admin', () => openAdminPanel());
  });
  return true;
}
function sendVChat(raw) {
  if (handleClaimAdminCommand(raw)) return;
  if (String(raw || '').trim()[0] === ';') {      // an admin's command
    if (currentUser?.isAdmin) withPack('admin', () => handleAdminChatCommand(raw));
    else pushChatLine('Admin: semicolon commands are admin-only.', '#ff7777');
    return;
  }
  const msg = filterVChat(raw);
  if (!msg) return;
  pushChatLine(`You: 💬 ${msg}`, '#66ccff');                 // local echo (escaped on render)
  try { socket.emit('chatLine', { text: msg, color: '#66ccff', emoji: '💬' }); } catch (e) {}
  reactAllyBotsToFreeChat(msg);
}

// ════════════════════════════════════════════════════════════════════════════
// 🥚 EASTER EGGS — harmless cosmetic gags. Purely client-side.
// ════════════════════════════════════════════════════════════════════════════
// The screen blacks out for a beat, leaves you on a confused face, then snaps
// back to "normal" as if nothing happened. (Triggered by the cursed password.)
function eggBlackout() {
  const o = document.createElement('div');
  o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;opacity:0;transition:opacity .55s;display:flex;align-items:center;justify-content:center;font-size:90px;color:#1a1a1a;pointer-events:none;';
  document.body.appendChild(o);
  requestAnimationFrame(() => { o.style.opacity = '1'; });
  setTimeout(() => { o.textContent = '😕'; }, 1500);
  setTimeout(() => { o.style.opacity = '0'; }, 2700);
  setTimeout(() => o.remove(), 3400);
}
// A shower of a single emoji drifting down the screen, then fading.
function eggEmojiRain(emoji, count = 40, durMs = 4200) {
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.textContent = emoji;
    const size = 18 + Math.random() * 34;
    el.style.cssText = `position:fixed;top:-60px;left:${Math.random() * 100}vw;z-index:99998;font-size:${size}px;pointer-events:none;will-change:transform,opacity;`;
    document.body.appendChild(el);
    const fall = (innerHeight + 120) * (0.7 + Math.random() * 0.5);
    const drift = (Math.random() - 0.5) * 160;
    const spin = (Math.random() - 0.5) * 720;
    const delay = Math.random() * 900;
    el.animate(
      [{ transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
       { transform: `translate(${drift}px,${fall}px) rotate(${spin}deg)`, opacity: 0.9 }],
      { duration: durMs, delay, easing: 'cubic-bezier(.3,.1,.6,1)', fill: 'forwards' });
    setTimeout(() => el.remove(), durMs + delay + 200);
  }
}
function eggFlash(color, ms = 400) {
  const o = document.createElement('div');
  o.style.cssText = `position:fixed;inset:0;z-index:99997;background:${color};opacity:.55;pointer-events:none;transition:opacity ${ms}ms;`;
  document.body.appendChild(o);
  requestAnimationFrame(() => { o.style.opacity = '0'; });
  setTimeout(() => o.remove(), ms + 60);
}
// Login-time eggs: the cursed password + a couple of secret names.
function checkLoginEggs(name, pass) {
  if (pass === '&*14_303.#.') { eggBlackout(); return; }            // 👁️ the cursed password
  const n = (name || '').trim().toLowerCase();
  if (n === 'moai' || name === '🗿') { setTimeout(() => { eggEmojiRain('🗿', 50); showAnnouncement && showAnnouncement('🗿', 'they walk among us', '#9aa', 2600); }, 600); }
  else if (n === 'kingchaos') { setTimeout(() => { eggFlash('#7a1ea0'); eggEmojiRain('🚧', 45); showAnnouncement && showAnnouncement('👑 THE CHAOS EMPEROR', 'Traffic Cone Republic salutes you', '#cc66ff', 2800); }, 600); }
}
// 🎮 Konami code (↑↑↓↓←→←→ B A) — anywhere, anytime → chaos shower.
(function () {
  const SEQ = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','KeyB','KeyA'];
  let idx = 0;
  window.addEventListener('keydown', (e) => {
    idx = (e.code === SEQ[idx]) ? idx + 1 : (e.code === SEQ[0] ? 1 : 0);
    if (idx === SEQ.length) {
      idx = 0;
      eggFlash('#ffcc22', 500);
      eggEmojiRain('🗿', 60, 5000);
      try { showAnnouncement && showAnnouncement('↑↑↓↓←→←→BA', 'CHAOS UNLEASHED', '#ffcc22', 3200); } catch (e) {}
      try { const c = getAudioCtx && getAudioCtx(); if (c) playSoundEvent && playSoundEvent('kill', { volume: 1.0 }); } catch (e) {}
    }
  }, true);
})();

// What a death schedules — the death loadout, spectating, the D-Day respawn — runs on a timer.
// PLAY AGAIN / CHANGE MODE / BACK TO LOBBY now leave a match without reloading the page, so a timer
// from the old match must not fire into whatever comes next: every teardown starts a new epoch.
let matchEpoch = 0;
// …and never on top of the killcam: the loadout used to cover it after 1.5 s (#42). When the
// killcam ends (or is skipped) whatever was still counting down runs at once — the killcam already
// was the pause these delays gave you.
const _pendingDeathJobs = new Set();
// Everything a finished match (or Lobby 13) leaves behind that the next start must not
// inherit. Shared by the mode menu and the end-of-match buttons so they can't drift apart.
function teardownMatchWorld() {
  window.PVP_DOMAIN?.stop();
  resetFragWindup();
  discardLiveLoadout();
  { const mb=document.getElementById('match-loadout-btn'); if(mb)mb.hidden=true; }
  window.PVP_BATTLE_SIM?.stop();
  window.PVP_RAGDOLL?.clear();
  window.NM?.clear();
  window.PVP_BACKROOMS?.stop();
  window.PVP_UNDERWORLD?.stop();
  window.PVP_CUP?.left();
  clearCombatFeedback();
  _killConfirms.clear();
  clearActionWind();
  countdownGeneration++;countdownActive=false;
  const countdown=document.getElementById('countdown-overlay');if(countdown)countdown.style.display='none';
  window._mapLadder = null;
  serverUnlimitedMatchTime = false;
  finishBatCrowdClear();
  clearSatchels();
  clearPlantedSpears();
  finishChainMaulSwing();
  resetPlayerView();
  stopSocialView();
  matchEpoch++;
  // Tell the server too (#46). This only ever cleared the bots here, so the server kept
  // them — and moved them into the next match, where they stood frozen for everyone. It
  // also takes you out of the shared Lobby 13, where your body would otherwise stay put.
  if (socket.connected) socket.emit('leaveMatch');
  endDuelUi();
  clearFeed();
  resetMatchRivals();     // messages from the match that just ended don't belong on the next screen (#29)
  window.PVP_MATCH_MVP?.render(document.getElementById('match-over-screen'), null);
  stopKillcam();   // restores the camera; may re-show the death screen, hidden again below
  exitSpectator();
  gameStarted = false;
  inLobby = false;
  cleanMatch();
  if (match) modeRules().gone?.();       // (what a mode left standing behind the results)
  match = null;
  pvpMatch = null; // else the next non-lobby mode spawns the previous lobby's bot counts
  try { document.exitPointerLock && document.exitPointerLock(); } catch (e) {}
  for (const bot of gameBots) {
    removeBody(bot.id);
    if (bot._bubble) { bot._bubble.remove(); bot._bubble = null; }
    delete players[bot.id];
  }
  gameBots.length = 0;
  // The loadout too: a match that ends on your death leaves the death loadout open behind the end
  // screen, and it resurfaced over Lobby 13 covering every button.
  cancelAutoRespawn();
  for (const id of ['match-hud', 'match-over-screen', 'waiting-screen', 'death-screen', 'loadout-screen']) {
    const el = document.getElementById(id); if (el) el.style.display = 'none';
  }
  showLobbyModesButton(false);
  showFloatingSettingsButton(false);
  showLobbyPrompt(null);
}
// 🛋️ Leave Lobby 13 (or a finished match) → open the mode-select menu to pick a real
// match / shop. The teardown resets the "in-game" state so the normal first-match flow
// runs cleanly, and clears the lobby cast so they don't linger behind the menu.
function openModeMenu() {
  teardownMatchWorld();
  selectedMap = pickedMap; // a lobby match overwrote it with its own map; the picker decides again
  closeOtherDialogs(); setMoreMenu(false); // nothing left open from last time
  showModeGroup(modeGroup);
  window.PVP_EASY?.paint();
  const ms = document.getElementById('mode-screen');
  ms.style.display = 'flex';
  ms.scrollTop = 0; // it used to reopen wherever it had last been scrolled to
  updateUserInfoBar();
  window.PVP_FRIENDS?.shown();      // (in a room with friends: that is where you are)
}

// Modes whose kit is built inside selectMode() (forced weapons / infinite ammo) replay
// through it; every other mode keeps the loadout you just played with.
const SELF_KIT_MODES = ['dday', 'range', 'domain', 'aim_trainer', 'obby', 'parkour', 'wave_dash', 'lobby13', 'm4_tower', 'm4_tower_big', 'm4_tower_super'];
// The GAME_MODE_CONFIGS key being played (configs are shared objects: match by identity).
function currentModeId() {
  if (selectedModeConfig?.of) return selectedModeConfig.of;            // the mode with other numbers in it (easy-start.js)
  const hit = Object.entries(GAME_MODE_CONFIGS).find(([, cfg]) => cfg === selectedModeConfig);
  return hit ? hit[0] : null;
}
// The name a map card shows ("VOLCANO"); 'auto' / unknown → RANDOM.
const MAP_NAMES = {};   // only where the name is not simply the id (old-maps.js has some)
function mapCardLabel(mapId) {
  if (!mapId || mapId === 'auto') return 'RANDOM';
  return MAP_NAMES[mapId] || MAP_GROUPS[mapId]?._customLabel || String(mapId).replace(/_/g, ' ').toUpperCase();
}
// The name its card shows ("1v1", "FFA · 5 Bots"): game-sets.js.
function modeCardLabel(modeId) { return PVP_SETS.label(modeId); }
// 🔁 PLAY AGAIN: same mode, same loadout, no page reload. It used to be location.reload(),
// which sent you back through login → Lobby 13 → MODES → loadout → READY UP.
function rematchSameMode() {
  if (window.PVP_FRIENDS?.again()) return;
  if (selectedModeConfig?.quick) { window.PVP_EASY.play(); return; }
  const modeId = currentModeId();
  teardownMatchWorld();
  if (!modeId || SELF_KIT_MODES.includes(modeId)) { selectMode(modeId || 'lobby13'); return; }
  showFloatingSettingsButton(true);
  confirmLoadout();
  // They already asked to play again — don't make them press READY UP a second time.
  if (stagingLobbyMode) socket.emit('setLobbyReady', { ready: true, fillBots: true });
}
// Floating "MODES" button — only visible while you're chilling in The Nexus.
function showLobbyModesButton(show) {
  const bar = document.getElementById('lobby-top');
  window.PVP_PLAYER_RECORD?.showLobbyButton(show);
  const stats = document.getElementById('lobby-record-btn');   // (made by player-record.js)
  if (stats && stats.parentElement !== bar) { stats.className = 'hud-btn'; stats.innerHTML = PVP_ICON('stats') + '<span>STATS</span>'; bar.append(stats); }
  bar.hidden = !show;
}
bindTap(document.getElementById('lobby-modes-btn'), openModeMenu);
bindTap(document.getElementById('lobby-duel-btn'), () => openDuelPicker());     // (lobby-windows.js)
// Characters you have met, newest first, with what happened.
function duelRecentRivals(limit = 4) {
  const mem = loadCharMemory();
  return Object.entries(mem)
    .filter(([id]) => window.CHAT_CAST && window.CHAT_CAST[id])
    .sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0))
    .slice(0, limit)
    .map(([id, e]) => ({ id, e }));
}
// 战绩最好的: ranked by how the fights actually went — their kills on you, minus yours
// on them, then match wins.
function duelBestRecords(limit = 4, skip = new Set()) {
  const mem = loadCharMemory();
  return Object.entries(mem)
    .filter(([id, e]) => window.CHAT_CAST && window.CHAT_CAST[id] && !skip.has(id)
      && ((e.theyKilledYou || 0) + (e.youKilledThem || 0) + (e.matches || 0)) > 0)
    .map(([id, e]) => ({ id, e, score: (e.theyKilledYou || 0) - (e.youKilledThem || 0) + (e.wins || 0) * 2 }))
    .sort((a, b) => b.score - a.score || (b.e.theyKilledYou || 0) - (a.e.theyKilledYou || 0))
    .slice(0, limit);
}
function castName(id) {
  return window.CHAT_CAST?.[id]?.name || id;
}
// "12 kills on you · 4 back · 3 wins" — whichever parts of it exist.
function duelRecordLine(e) {
  const bits = [];
  if (e.theyKilledYou) bits.push(`${e.theyKilledYou} kills on you`);
  if (e.youKilledThem) bits.push(`you got them ${e.youKilledThem}`);
  if (e.wins)          bits.push(`${e.wins} wins`);
  if (!bits.length && e.mode) bits.push('played with you');
  return bits.join(' · ');
}
function startDuelWith(charId) {
  if (!charId) return;
  closeDialog('duel-panel');
  startDuel('1v1', { enemies: [charId] });
}
// ⚔️ "JUST FOUGHT" on the end screen (#31): the characters you traded kills with this
// match, plus whoever had the best match, each one tap away from a 1V1. This is the
// moment people actually want a rematch — not while a stranger walks past you in the lobby.
function renderMatchRivals() {
  const box = document.getElementById('match-over-rivals'), top = matchTopBot(), topId = top?.charId;
  const row = (id, line, tag) => `<div class="set"><span><b data-no-i18n>${escHtml(castName(id))}</b><small>${escHtml([tag, line].filter(Boolean).join(' · '))}</small></span><button class="btn" data-duel="${escHtml(id)}">DUEL</button></div>`;
  const rivals = Object.values(matchRivals).filter(r => r.youKilled || r.killedYou)
    .sort((a, b) => (b.killedYou - a.killedYou) || (b.youKilled - a.youKilled)).slice(0, 3);
  const rows = rivals.map((r, i) => row(r.charId, [r.killedYou && `killed you ${r.killedYou}x`, r.youKilled && `you killed them ${r.youKilled}x`].filter(Boolean).join(' · '),
    r.charId === topId ? 'top of the match' : i === 0 && r.killedYou ? 'nemesis' : ''));
  if (topId && !rivals.some(r => r.charId === topId)) rows.push(row(topId, `${matchScore[top.id] || 0} kills this match`, 'top of the match'));
  box.innerHTML = rows.length ? `<h3>ONE AGAINST ONE?</h3>${rows.join('')}` : '';
  box.querySelectorAll('[data-duel]').forEach(b => bindTap(b, () => { teardownMatchWorld(); startDuel('1v1', { enemies: [b.dataset.duel] }); }));
}

// ── ⚔️ Challenging a real player (#46) ──────────────────────────────────────
// The server holds the challenge; these just show it. One out and one in at a time.
let duelOut = null;   // { inviteId, toName } — ours, waiting for an answer
let duelIn  = null;   // { inviteId, control } — theirs, on our screen
function challengePlayer(id) {
  if (duelOut || !players[id]) return;
  closeDialog('duel-panel');
  duelOut = { inviteId: null, toName: players[id].name || 'Player' };
  socket.emit('duelInvite', { targetId: id });
}
// "Waiting for Tom… 18s  [CANCEL]" across the top while ours is out.
function showDuelWait(name, ms) {
  let el = document.getElementById('duel-wait');
  if (!el) {
    el = document.createElement('div');
    el.id = 'duel-wait';
    el.className = 'hud-say';
    el.innerHTML = '<span class="dw-text"></span><button type="button" class="btn dw-cancel">CANCEL</button>';
    bindTap(el.querySelector('.dw-cancel'), () => socket.emit('duelCancel'));
    document.body.appendChild(el);
  }
  const end = performance.now() + ms;
  const text = el.querySelector('.dw-text');
  const tick = () => { text.textContent = `Waiting for ${name} · ${Math.max(0, Math.ceil((end - performance.now()) / 1000))}s`; };
  tick();
  clearInterval(el._t); el._t = setInterval(tick, 500);
  el.style.display = 'flex';
}
function hideDuelWait() {
  const el = document.getElementById('duel-wait');
  if (el) { clearInterval(el._t); el.style.display = 'none'; }
}
// Everything challenge-shaped off the screen: a match is starting, or the world is being torn down.
function endDuelUi() {
  duelOut = null;
  hideDuelWait();
  if (duelIn) { const c = duelIn.control; duelIn = null; if (c.close) c.close(false); }
}
socket.on('duelPending', ({ inviteId, toName, expiresIn }) => {
  duelOut = { inviteId, toName: toName || (duelOut && duelOut.toName) || 'Player' };
  showDuelWait(duelOut.toName, expiresIn || 20000);
});
socket.on('duelInvited', async ({ inviteId, fromName, expiresIn }) => {
  if (duelIn || duelOut || !inLobby) { socket.emit('duelAnswer', { inviteId, accept: false }); return; }
  const control = {};
  duelIn = { inviteId, control };
  const timer = setTimeout(() => { if (control.close) control.close(false); }, expiresIn || 20000);
  const yes = await uiDialog({ message: `${fromName || 'Player'} challenges you to a 1V1`, okText: 'ACCEPT', cancelText: 'DECLINE', control });
  clearTimeout(timer);
  if (!duelIn || duelIn.inviteId !== inviteId) return;    // withdrawn while it was open
  duelIn = null;
  socket.emit('duelAnswer', { inviteId, accept: !!yes });
});
socket.on('duelClosed', ({ inviteId, reason }) => {
  // Ours: refused before it existed (inviteId null), or answered / expired / withdrawn.
  if (duelOut && (inviteId == null || duelOut.inviteId === inviteId)) {
    const name = duelOut.toName;
    duelOut = null;
    hideDuelWait();
    const why = { declined: `${name} said no`, timeout: `${name} didn't answer`,
                  gone: `${name} left The Nexus`, busy: `${name} is already in a challenge` }[reason];
    if (why) showAnnouncement('⚔️ NO DUEL', why, '#ffaa66', 2400);
    return;
  }
  // Theirs, taken back before we answered.
  if (duelIn && duelIn.inviteId === inviteId) {
    const c = duelIn.control;
    duelIn = null;
    if (c.close) c.close(false);
    if (reason === 'cancelled' || reason === 'gone') showAnnouncement('⚔️ CHALLENGE WITHDRAWN', '', '#aaaaaa', 1600);
  }
});

// Switching language re-renders the settings panel (its EN/中文 buttons carry the state).
document.addEventListener('langchange', () => {
  const p = document.getElementById('settings-hub-panel');
  if (p && p.style.display === 'block') openSettingsHub();
});
// One dialog at a time (#21): each of these used to open on top of whatever was already open, all in
// different sizes. Closing is only hiding — every dialog rebuilds from current state when it opens.
// index.html gives them one shared frame.
const DIALOG_IDS = ['player-record-panel', 'kits-panel', 'stealth-panel', 'settings-hub-panel', 'controls-panel', 'touch-controls-panel', 'crosshair-panel', 'display-settings-panel', 'aimlab-overlay', 'hitmarker-panel', 'range-panel', 'match-analysis-panel', 'shoot-fx-panel', 'aim-assist-panel', 'weapon-skins-panel', 'item-skins-panel',
                    'skins-panel', 'kill-log-panel', 'char-chat-panel', 'diff-dialog', 'duel-panel', 'lobby-service-panel', 'backpack-panel','weapon-inspect-panel', 'floatdmg-panel', 'pixelizer-panel', 'idea-dialog', 'wrapq-panel', 'rk-panel', 'best-loadouts-panel', 'friends-panel'];
function anyDialogOpen() {
  return DIALOG_IDS.some(id => { const el = document.getElementById(id); return el && getComputedStyle(el).display !== 'none'; });
}
function closeDialog(id) { const el = document.getElementById(id); if (el) el.style.display = 'none'; }
function closeOtherDialogs(keepId) {
  for (const id of DIALOG_IDS) {
    const el = id !== keepId && document.getElementById(id);
    if (el) el.style.display = 'none';
  }
}
// A match that is still being played (not Lobby 13, not the end screen).
function inLiveMatch() { return gameStarted && !inLobby && !!match && !match.over; }
// Leave before the end (#26): ask once, tell the server as endMatch does, then go to one of the two
// places the end screen offers.
async function leaveMatch(to) {
  // With other real players leaving is losing (#49); against bots nothing is recorded either way.
  if (inLiveMatch() && !await uiConfirm(mpMatch() ? 'Leave this match? It counts as a loss.' : "Leave this match? It won't count.")) return;
  if (match && !match.over) socket.emit('leaveMatch');
  closeOtherDialogs();
  if (to === 'lobby') { teardownMatchWorld(); selectMode('lobby13'); } else openModeMenu();
}
