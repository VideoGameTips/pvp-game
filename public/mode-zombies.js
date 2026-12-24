// ══════════════════════════════════════════════════════════════════════════
// 🧟 ZOMBIE TOWER (it began as Zombie Survival's endless waves, and the wave director below is still that: it runs on any open map; the tower's
// own mission, with a floor of the dead at a time, a horde and a radio, is THE MISSION further down). Solo, and you begin with your fists and nothing else. Every zombie has a
// small chance to drop ammo or a new weapon, so the kit is whatever the dead give you: slot 1 stays your fists, slot 2 is
// the latest thing you picked up (walk over it; what you were holding disappears). The kit is the same two-slot kit as Dice Duel and Weapon Roulette, held in match.roulette so every rule
// of it (keys 1 and 2, the HUD, getting your own loadout back at the end) is already there.
// A zombie is a bot that skips the whole bot AI: no aim, no cover, no plan. It walks the nav route to you at its wave's
// speed, winds up a claw swing when it is close and hits if you have not stepped away. A wave is bigger, tougher and
// quicker than the last; there is no last one.
// ══════════════════════════════════════════════════════════════════════════
const ZOMBIE_CAP = 26;                  // alive at once, however big the wave
const ZOMBIE_BREAK_MS = 4500, ZOMBIE_WAVE_MAX_MS = 55000;   // the breather, and the longest a wave can hang on before the next one comes anyway
const ZOMBIE_DROP_WEAPON = 0.035, ZOMBIE_DROP_AMMO = 0.06, ZOMBIE_DROP_PITY = 0.0015, ZOMBIE_DROP_MAX = 0.12;   // per zombie; the weapon chance grows with every zombie that gave nothing
const ZOMBIE_PICKUP_LIFE_MS = 30000, ZOMBIE_PICKUP_RADIUS = 1.7;
const ZOMBIE_HEAL = 25;                 // a breath between waves
const zombiePickups = [];
const towerFloorName = fl => fl === 0 ? 'LOBBY' : fl === TOWER_FLOORS - 1 ? 'ROOF' : `FLOOR ${fl}/${TOWER_FLOORS - 2}`;
MODE_RULES.zombie = {
  botBack: deadStayDown,
  use: () => zombieTakeNearby(),
  useWord: () => _zombieNear ? 'TAKE' : '',
  back: () => ({ text: 'The zombies got you' }),
  dealt: true,
  init() {      // dark, and with nothing but your fists, from the first moment on
    zombieDarken(true);
    match.roulette = { kit: rngNewKit(), id: null };      // (the two-slot kit of the dice)
    rngRollIn('m:fists', match.roulette.kit, null, 0);
  },
  start: () => zombieStart(),
  kill: (id, killer) => zombieOnKill(id, killer),
  tick(dt) { if (match.roundActive) updateZombieMode(dt); },
  clean: () => zombieCleanup(),
  bar() {
    const Z = match.zombie, T = Z?.tower, kills = `KILLS ${Z?.kills || 0}`;
    if (!Z || Z.phase === 'story') return ['', modeName(), ''];
    if (!T) return [Z.wave ? `WAVE ${Z.wave}` : 'GET READY', `${zombiesUp() + (Z.toSpawn || 0)} LEFT`, kills];
    const here = zombiesUp() + (T.packs[T.floor]?.toSpawn || 0);
    return [towerFloorName(T.floor), Z.phase === 'outro' ? 'CALLING FOR HELP' : Z.phase === 'horde' ? (T.radioDropped ? 'TAKE THE RADIO' : `${T.hordeLeft + zombiesUp()} LEFT`) : here ? `${here} LEFT` : 'CLIMB THE LADDER', kills];
  },
  score() {
    const Z = match.zombie, T = Z?.tower;
    return !Z ? '' : T ? `Highest floor: ${T.topFloor === 0 ? 'the lobby' : T.topFloor === TOWER_FLOORS - 1 ? 'the roof' : T.topFloor}  ·  Zombies killed: ${Z.kills}`
      : `Waves survived: ${Math.max(0, Z.wave - 1)}  ·  Zombies killed: ${Z.kills}  ·  Best: wave ${Z.best}`;
  },
};
// The whole map goes dark: a night with a thin moon, and a small headlamp of your own for what is right in front of you.
let _zombieLights = null, _zombieLamp = null, _zombiePool = null;
// A tunnel kilometres long cannot have a real light for every lamp, so four are moved along with you: each frame they hang on
// the four lamps nearest to where you are (two ahead, two behind), and everything else is the dark.
function zombieUpdateLamps() {
  if (_zombiePool && activeMapName === ZOMBIE_TOWER_MAP) {         // a tower: the lamps nearest to you, a floor up or down counting three times as far (a light does not need to leak through a slab)
    const p = camera.position, near = MAP_TOWER.lamps.map(l => [Math.hypot(l[0] - p.x, (l[1] - p.y) * 3, l[2] - p.z), l]).sort((a, b) => a[0] - b[0]).slice(0, _zombiePool.length);
    for (let i = 0; i < _zombiePool.length; i++) { const l = _zombiePool[i], n = near[i]; if (n) { l.position.set(n[1][0], n[1][1], n[1][2]); l.intensity = 34; } else l.intensity = 0; }
    return;
  }
  const zs = MAP_ZOMBIE_LAMPS[activeMapName];
  if (!_zombiePool || !zs) return;
  const z = camera.position.z, near = zs.map(v => [Math.abs(v - z), v]).sort((a, b) => a[0] - b[0]).slice(0, _zombiePool.length);
  for (let i = 0; i < _zombiePool.length; i++) { const l = _zombiePool[i], n = near[i]; if (n) { l.position.set(0, 13.5, n[1]); l.intensity = 42; } else l.intensity = 0; }
}
function zombieDarken(on) {
  if (on) {
    if (!_zombieLights) _zombieLights = { bg: scene.background && scene.background.getHex ? scene.background.getHex() : null,
      fog: scene.fog && scene.fog.isFog ? { c: scene.fog.color.getHex(), n: scene.fog.near, f: scene.fog.far } : null, ambCol: mapAmbient.color.getHex(), fog0: typeof ATMO !== 'undefined' && ATMO.fog0 ? ATMO.fog0.slice() : null };
    mapAmbient.intensity = 0.07; mapAmbient.color.setHex(0x8fa0d8);
    mapSkyFill.intensity = 0.03;
    sun.intensity = 0.11; sun.color.setHex(0x8095d0);
    if (scene.background && scene.background.setHex) scene.background.setHex(0x020309);
    if (scene.fog && scene.fog.isFog) { scene.fog.color.setHex(0x020309); scene.fog.near = 6; scene.fog.far = 48; if (typeof ATMO !== 'undefined') ATMO.fog0 = [6, 48]; }
    if (typeof ATMO !== 'undefined' && ATMO.dome) ATMO.dome.visible = false;
    if (!_zombieLamp) { _zombieLamp = new THREE.PointLight(0xdfe8ff, 0, 17, 1.5); _zombieLamp.position.set(0.05, 0.1, -0.6); camera.add(_zombieLamp); }
    _zombieLamp.intensity = 1.25;
    if (!_zombiePool) { _zombiePool = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffc27a, 0, 58, 1.3); scene.add(l); return l; }); }
    zombieUpdateLamps();
  } else if (_zombieLights) {
    try { applyMapLighting(activeMapName); } catch (e) {}
    mapAmbient.color.setHex(_zombieLights.ambCol);
    if (_zombieLights.bg != null && scene.background && scene.background.setHex) scene.background.setHex(_zombieLights.bg);
    if (_zombieLights.fog && scene.fog) { scene.fog.color.setHex(_zombieLights.fog.c); scene.fog.near = _zombieLights.fog.n; scene.fog.far = _zombieLights.fog.f; }
    if (_zombieLights.fog0 && typeof ATMO !== 'undefined') ATMO.fog0 = _zombieLights.fog0;
    if (_zombieLamp) _zombieLamp.intensity = 0;
    if (_zombiePool) for (const l of _zombiePool) l.intensity = 0;
    _zombieLights = null;
  }
}
// What the dead may drop, by type. Not the whole armoury: no gimmick guns, no energy toys, nothing from the archive. Sidearms,
// shotguns, SMGs, rifles, a few heavies and explosives, some melee and a handful of throwables, in four steps of rarity.
const ZOMBIE_DROP_POOL = {
  C: ['pistol', 'machine_pistol', 'tempest', 'snub_revolver', 'twin_burst', 'sawed_off', 'mp40', 'm:bat', 'm:knife', 'm:sabre', 'u:frag', 'u:medkit', 'u:molotov'],
  B: ['revolver', 'mauser', 'duelist_pistol', 'auto_revolver', 'sg8', 'vector', 'bulldog', 'burst', 'ak20', 'lever', 'm:katana', 'm:combat_axe', 'u:stim', 'u:land_mine'],
  A: ['hand_cannon', 'akimbo', 'p90', 'raptor', 'srx', 'rpd', 'grenade_launcher', 'm:chainsaw', 'm:sledge', 'u:mini_turret', 'u:smoke'],
  S: ['minigun', 'chain_gun', 'rpg', 'railgun', 'm:chain_hammer', 'u:satchel'],
};
const ZOMBIE_DROP_TIER_WEIGHT = { C: 52, B: 31, A: 13, S: 4 };
function zombieDropRoll(avoidId, gunsOnly) {
  let r = Math.random() * 100, tier = 'C';
  for (const t of ['C', 'B', 'A', 'S']) { r -= ZOMBIE_DROP_TIER_WEIGHT[t]; if (r < 0) { tier = t; break; } }
  let ids = ZOMBIE_DROP_POOL[tier].filter(id => diceInfo(id) && id !== avoidId && (!gunsOnly || diceInfo(id).kind === 'gun'));
  if (!ids.length) ids = ZOMBIE_DROP_POOL[tier].filter(id => diceInfo(id));
  return { tier, weaponId: ids[Math.floor(Math.random() * ids.length)] };
}
function zombieStart() {
  const bestKey = activeMapName === ZOMBIE_TOWER_MAP ? 'pvp_zombie_tower_best' : 'pvp_zombie_best';
  const best = parseInt((() => { try { return localStorage.getItem(bestKey) || '0'; } catch (e) { return '0'; } })(), 10) || 0;
  const tower = activeMapName === ZOMBIE_TOWER_MAP ? { floor: 0, cand: 0, candT: 0, packs: {}, hordeStarted: false, hordeLeft: 0, hordeNext: 0, radioDropped: false, topFloor: 0 } : null;
  match.zombie = { wave: 0, kills: 0, toSpawn: 0, nextWaveAt: Infinity, waveStartedAt: 0, nextSpawnAt: 0, phase: 'story',
                   sinceDrop: 0, best, bestKey, n: 0, holder: match.roulette, story: null, storyLock: false, tower, outro: null };
  for (const b of gameBots) b.team = 'enemy';
  zombieStoryStart();                                         // the story first; the waves begin when it is over
}
// A place on the floor you are on, a long way from you but a short walk by the route the dead take (so never behind a wall they cannot get round).
function towerSpawnPoint(minFar = 16) {
  const T = match.zombie.tower, fl = T.floor, g = towerGrid(fl), fy = towerFloorTop(fl);
  if (!g) return { x: 0, z: 0 };
  const at = (x, z) => Math.floor((z - g.z0) / g.cell) * g.W + Math.floor((x - g.x0) / g.cell);
  _botNavFill(g, at(camera.position.x, camera.position.z));
  let best = null, bestScore = -1;
  for (let i = 0; i < 80; i++) {
    const x = g.x0 + (Math.random() * g.W | 0) + 0.5, z = g.z0 + (Math.random() * g.H | 0) + 0.5, k = at(x, z);
    if (g.blocked[k] || g.dist[k] < 0) continue;
    const d = Math.hypot(x - camera.position.x, z - camera.position.z);
    if (d < minFar) continue;
    const score = 1 / (1 + Math.abs(d - 26)) + Math.random() * 0.15;                 // somewhere around 26 m is about right
    if (score > bestScore) { bestScore = score; best = { x, z }; }
  }
  if (!best) { for (let k = 0; k < g.W * g.H; k++) if (!g.blocked[k] && g.dist[k] > 12) { best = { x: g.x0 + (k % g.W) + 0.5, z: g.z0 + Math.floor(k / g.W) + 0.5 }; break; } }
  return { ...(best || { x: 0, z: 0 }), y: fy };
}
function zombieSpawnPoint() {
  if (match && match.zombie && match.zombie.tower) return towerSpawnPoint();
  const b = MAP_BOT_BOUNDS[activeMapName] || getMapBoundsRect();
  const hx = Math.max(6, b.halfX - 4), hz = Math.max(6, b.halfZ - 4);
  const long = Math.max(b.halfX, b.halfZ) > 300;         // a tunnel kilometres long: they come out of the dark ahead of you and behind you, never from the far end
  const minFar = long ? 34 : Math.min(26, Math.min(hx, hz) * 0.5);
  for (let i = 0; i < 60; i++) {
    let x, zz;
    if (long) { x = (Math.random() * 2 - 1) * hx; zz = camera.position.z + (Math.random() < 0.5 ? -1 : 1) * (34 + Math.random() * 56); zz = Math.max(-hz, Math.min(hz, zz)); }
    else { x = (Math.random() * 2 - 1) * hx; zz = (Math.random() * 2 - 1) * hz; }
    if (Math.hypot(x - camera.position.x, zz - camera.position.z) < minFar) continue;
    if (!floorExistsAt(x, zz)) continue;
    const [rx, rz] = resolvePosCollisions(x, zz, 0);
    if (Math.hypot(rx - x, rz - zz) > 0.05) continue;       // inside a wall
    if (botGroundYAt(x, zz, 0, 1.05, 2.2) > 0.6) continue;  // on top of something
    return { x, z: zz };
  }
  const sp = botSideSpawn(0, 1, 'enemy');
  return { x: sp.x, z: sp.z };
}
// ══════════════════════════════════════════════════════════════════════════
// 📻 THE STORY. Zombie Survival does not start with zombies. You start with a squad, walking into the place you were sent to
// raid; a few seconds in the floor caves in, the screen goes black, and when the radio crackles on you are the one talking:
// the squad is lying dead around you, something is wrong with this place, and you are the only one left. Then the lights
// come back and the first wave comes. 
// ══════════════════════════════════════════════════════════════════════════
const ZOMBIE_SQUAD = [
  { name: 'Reyes', weapon: 'ak20', skin: 'cc_sharpshooter' }, { name: 'Okafor', weapon: 'mp40', skin: 'cc_engineer' }, { name: 'Brandt', weapon: 'sg8', skin: 'recruit' }, { name: 'Kim', weapon: 'p90', skin: 'cc_medic' },
];
// Under 25 seconds from the first word to your feet, and a click (or Enter, Space, a tap) ends it at any moment.
const ZOMBIE_APPROACH_LINES = [      // [ms into the walk-in, who, what]
  [500,  'Reyes',  'This is the place. Stay close, everybody.'],
  [3200, 'Brandt', 'Nobody here. It is too quiet.'],
  [5900, 'Kim',    'Wait. Is the floor shaking?'],
];
const ZOMBIE_RADIO_LINES = [         // [how long it stays up in ms, what you say]
  [2700, 'Hello? ...Nobody answers.'],
  [2900, 'The floor broke, and my team is down.'],
  [2800, 'Something is moving in the dark.'],
  [3000, 'The radio only works on the roof. I have to climb.'],
];
const ZOMBIE_STORY_WALK_MS = 8500, ZOMBIE_STORY_RUMBLE_MS = 2600, ZOMBIE_STORY_FALL_MS = 1300, ZOMBIE_STORY_WAKE_MS = 1800;
let _storyUi = null, _storyNoiseBuf = null;
function storyAudio(o) {                       // a burst of filtered noise: static, a rumble, a crack, a thud
  const ctx = getAudioCtx(); if (!ctx) return;
  try {
    if (!_storyNoiseBuf || _storyNoiseBuf.sampleRate !== ctx.sampleRate) {
      const len = ctx.sampleRate * 2, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      _storyNoiseBuf = b;
    }
    const src = ctx.createBufferSource(); src.buffer = _storyNoiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass'; f.frequency.value = o.freq || 1800; f.Q.value = o.q || 0.8;
    const g = ctx.createGain(), t0 = ctx.currentTime, t1 = t0 + o.ms / 1000, at = o.attack || 0.02, peak = o.gain || 0.2;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(peak, t0 + at);
    if (o.crackle) for (let t = t0 + at + 0.03; t < t1; t += 0.03 + Math.random() * 0.07) g.gain.setValueAtTime(peak * (Math.random() < o.crackle ? 0.15 + Math.random() * 1.5 : 0.3), t);
    g.gain.linearRampToValueAtTime(0.0001, t1 + (o.release || 0.1));
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(t0, Math.random()); src.stop(t1 + (o.release || 0.1) + 0.05);
  } catch (e) {}
}
function storyUi() {
  if (_storyUi) return _storyUi;
  const el = (tag, cls, into, size) => { const e = document.createElement(tag); e.className = cls; if (size) [e.width, e.height] = size; into.appendChild(e); return e; };
  const root = el('div', '', document.body);
  root.id = 'story-overlay'; root.hidden = true; root.setAttribute('data-no-i18n', '');
  const dark = el('div', 'dark', root), noise = el('canvas', 'snow', root, [96, 54]);
  // The radio: a panel across the top with the face of whoever is talking, and the words beside it.
  const comm = el('div', 'radio', root), frame = el('div', 'face', comm), words = el('div', '', comm);
  _storyUi = { root, dark, noise, comm, face: el('canvas', '', frame, [64, 64]), faceNoise: el('canvas', 'snow', frame, [24, 24]), who: el('b', '', words), text: el('p', '', words), skip: el('small', '', root) };
  // A click skips it wherever it lands. On a phone it has to be a tap: a thumb on the stick is walking.
  let down = 0;
  addEventListener('mousedown', () => zombieStorySkip(), true);
  addEventListener('touchstart', () => { down = performance.now(); }, { capture: true, passive: true });
  addEventListener('touchend', () => { if (performance.now() - down < 220) zombieStorySkip(); }, { capture: true, passive: true });
  return _storyUi;
}
function storyScreen(on) {      // up and empty, or away
  const U = storyUi();
  U.root.hidden = !on;
  U.dark.style.transition = '';
  for (const el of [U.dark, U.noise, U.comm]) el.style.opacity = '0';
  U.text.textContent = ''; U.shownWho = null;
  return U;
}
// A line comes over the radio. The face is the front of the speaker's head (16 x 16 texels); yours is your own skin's.
function storySay(who, text) {
  const U = storyUi();
  if (U.shownWho !== who) {
    U.shownWho = who;
    U.who.textContent = I18N.t(who);
    const c = U.face.getContext('2d'), art = PIXEL_SKINS[who === 'You' ? resolveSkinId(mySkin) : ZOMBIE_SQUAD.find(s => s.name === who)?.skin] || PIXEL_SKINS.default;
    if (c) {
      c.fillStyle = '#16301b'; c.fillRect(0, 0, 64, 64);
      PVP_PEOPLE.painted(art, () => { if (U.shownWho === who) art.head.front((col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x * 4, y * 4, w * 4, h * 4); }); });
    }
  }
  U.text.textContent = I18N.t(text);
  U.comm.style.opacity = '1';
}
function storyNoiseFrame(U, strength, faceStrength) {
  for (const [cv, w, h, st] of [[U.noise, 96, 54, strength], [U.faceNoise, 24, 24, faceStrength]]) {
    const c = cv.getContext && cv.getContext('2d'); if (!c || !c.createImageData) continue;
    const img = c.createImageData(w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = v * 0.6; d[i + 1] = v; d[i + 2] = v * 0.7; d[i + 3] = 255; }
    c.putImageData(img, 0, 0); cv.style.opacity = String(st);
  }
}
// Where each of the squad walks: ahead of you, two on the left and two on the right, and the middle free to look through.
function zombieSquadSpot(i, yaw) {
  const row = i >> 1, a = yaw + (i % 2 ? 1 : -1) * (0.4 + row * 0.2), r = 3.6 + row;
  return resolvePosCollisions(camera.position.x - Math.sin(a) * r, camera.position.z - Math.cos(a) * r, 0);
}
function zombieSpawnSquad(i) {
  const { name, weapon, skin } = ZOMBIE_SQUAD[i], [x, z] = zombieSquadSpot(i, euler.y);
  return newBot({ id: `squad_${Date.now()}_${i}`, name, skin, team: 'ally', weaponId: weapon, x, z, rotY: euler.y, state: 'idle', squad: true, think: zombieSquadThink, squadIdx: i, walkYaw: euler.y });
}
// The squad walks with you: ahead of you, at your pace, facing where you face. When you turn they come round in a curve, not through you.
function zombieSquadThink(bot, dt) {
  if (bot.dead || !match || !match.zombie) { return; }
  const turn = Math.atan2(Math.sin(euler.y - bot.walkYaw), Math.cos(euler.y - bot.walkYaw)), yaw = bot.walkYaw += Math.sign(turn) * Math.min(Math.abs(turn), 1.5 * dt);
  const [tx, tz] = zombieSquadSpot(bot.squadIdx, yaw);
  const dx = tx - bot.x, dz = tz - bot.z, d = Math.hypot(dx, dz);
  if (d > 0.5) {
    const spd = Math.min(7, 1.5 + d * 2.2);
    let nx = bot.x + dx / d * spd * dt, nz = bot.z + dz / d * spd * dt;
    [nx, nz] = resolvePosCollisions(nx, nz, bot.y || 0);
    bot.x = nx; bot.z = nz;
    bot.rotY = d > 1.6 ? Math.atan2(-dx, -dz) : yaw;
  } else bot.rotY = yaw;
  syncBotMesh(bot);
}
function zombieStoryStart() {
  const Z = match.zombie;
  for (let i = 0; i < ZOMBIE_SQUAD.length; i++) zombieSpawnSquad(i);
  Z.story = { phase: 'approach', t: 0, t0: 0, line: 0, props: [], at: null, lineAt: 0, nextCrackle: 0, keyPrev: true, fallV: 0, rumble: false };
  storyScreen(true).skip.textContent = I18N.t(isTouchUI() ? 'Tap to skip' : 'Click to skip');
}
// The nearest spot to (x, z) with nothing solid on it, searched outward.
function zombieFreeSpot(x, z) {
  for (let r = 0; r < 30; r += 1.5) for (let a = 0; a < (r ? 12 : 1); a++) {
    const px = x + Math.cos(a * Math.PI / 6) * r, pz = z + Math.sin(a * Math.PI / 6) * r, [rx, rz] = resolvePosCollisions(px, pz, 0);
    if (Math.hypot(rx - px, rz - pz) < 0.02 && floorExistsAt(px, pz) && botGroundYAt(px, pz, 0, 1.05, 2.2) < 0.4) {
      // and room for a squad around it
      let ok = true; for (let q = 0; q < 8 && ok; q++) { const bx = px + Math.cos(q * Math.PI / 4) * 3, bz = pz + Math.sin(q * Math.PI / 4) * 3, [cx, cz] = resolvePosCollisions(bx, bz, 0); if (Math.hypot(cx - bx, cz - bz) > 0.3) ok = false; }
      if (ok || r > 20) return { x: px, z: pz };
    }
  }
  return { x, z };
}
function zombieStoryBodies() {                   // the squad, on the ground around where you are
  const Z = match.zombie, S = Z.story;
  const at = S.at || { x: camera.position.x, z: camera.position.z };
  gameBots.filter(b => b.squad).forEach((bot, i) => {
    const a = i * (Math.PI * 2 / ZOMBIE_SQUAD.length) + 0.6, r = 2.3 + (i % 2) * 0.8;
    let x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r;
    [x, z] = resolvePosCollisions(x, z, 0);
    bot.x = x; bot.z = z; bot.dead = true; bot.hp = 0;
    if (players[bot.id]) { players[bot.id].dead = true; players[bot.id].hp = 0; }
    const m = remoteMeshes[bot.id];
    if (m) {
      m.visible = true; m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.2); m.position.set(x, 0.2, z);
      m.traverse(o => { if (o.isSprite) o.visible = false; });   // no floating name over a body
      try { setMeshTeamArrow(m, false); } catch (e) {}              // and no blue arrow either
    }
    const pool = new THREE.Mesh(new THREE.CircleGeometry(0.75 + Math.random() * 0.25, 14), new THREE.MeshBasicMaterial({ color: 0x4a0a0a, transparent: true, opacity: 0.6, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(x, 0.035, z); scene.add(pool); S.props.push(pool);
  });
  for (let i = 0; i < 2; i++) { const g = new THREE.Mesh(new THREE.CircleGeometry(0.4, 10), new THREE.MeshBasicMaterial({ color: 0x090909 })); g.rotation.x = -Math.PI / 2; g.position.set(at.x + (Math.random() - 0.5) * 6, 0.03, at.z + (Math.random() - 0.5) * 6); scene.add(g); S.props.push(g); }
}
function zombieStoryEnterBlack() {
  const Z = match.zombie, S = Z.story, U = storyUi();
  S.phase = 'black'; S.t0 = S.t; S.line = 0; S.lineAt = S.t; S.nextCrackle = S.t + 900;
  Z.storyLock = true;
  for (const p of S.props) if (p.userData && p.userData.crack) scene.remove(p);
  S.props = S.props.filter(p => !(p.userData && p.userData.crack));
  if (MAP_ZOMBIE_WAKE[activeMapName]) S.at = zombieFreeSpot(MAP_ZOMBIE_WAKE[activeMapName].x, MAP_ZOMBIE_WAKE[activeMapName].z);   // the fall takes you down into the tunnel
  zombieStoryBodies();
  camera.position.set((S.at || camera.position).x, PLAYER_EYE_HEIGHT, (S.at || camera.position).z);
  window._crouchEye = PLAYER_EYE_HEIGHT; slamState = null; playerYVel = 0; _extVel.x = 0; _extVel.z = 0;
  U.dark.style.opacity = '1'; U.comm.style.opacity = '0'; U.text.textContent = '';
  storyAudio({ ms: 700, freq: 60, type: 'lowpass', gain: 0.7, attack: 0.01, release: 0.4 });          // the landing
}
function zombieStoryFinish() {
  const Z = match.zombie;
  Z.storyLock = false; Z.story = null; Z.phase = Z.tower ? 'climb' : 'break'; Z.nextWaveAt = Date.now() + 2800;
  if (Z.tower) { Z.tower.floor = 0; Z.tower.packs = {}; }
  storyScreen(false);
  const me = players[myId]; if (me && me.hp > 0 && me.hp < 300) { socket.emit('healSelf', { amount: 300 - me.hp }); me.hp = 300; updateHealthHUD(300); }
  if (Z.tower) showAnnouncement('GET TO THE ROOF', 'Clear a floor and its ladder opens', '#ff6666', 3200);
  else showAnnouncement('SURVIVE', 'Fists only. The dead drop the rest.', '#ff6666', 3200);
}
function zombieStorySkip() {
  const S = match?.zombie?.story; if (!S || S.phase === 'wake' || match.over) return;
  if (S.phase !== 'black') { S.at ||= { x: camera.position.x, z: camera.position.z }; zombieStoryEnterBlack(); }
  zombieStoryWake();
}
function zombieStoryWake() {
  const S = match.zombie.story, U = storyUi();
  S.phase = 'wake'; S.t0 = S.t;
  U.skip.textContent = ''; U.comm.style.opacity = '0'; U.noise.style.opacity = '0';
  U.dark.style.transition = `opacity ${ZOMBIE_STORY_WAKE_MS}ms`; U.dark.style.opacity = '0';
}
function updateZombieStory(dt) {
  const Z = match.zombie, S = Z && Z.story; if (!S) { if (Z) { Z.phase = 'break'; Z.nextWaveAt = Date.now() + 1000; } return; }
  const U = storyUi();
  S.t += dt * 1000;
  if (keys['Enter'] || keys['Space']) { if (!S.keyPrev) { S.keyPrev = true; zombieStorySkip(); return; } } else S.keyPrev = false;
  if (S.phase === 'approach') {
    const next = ZOMBIE_APPROACH_LINES[S.line];
    if (next && S.t >= next[0]) { storySay(next[1], next[2]); S.line++; playSoundEvent('hitmarker', { volume: 0.35, minGap: 0, tier: 'white' }); }
    if (S.t >= ZOMBIE_STORY_WALK_MS - ZOMBIE_STORY_RUMBLE_MS && !S.rumble) {                      // the ground starts to shake
      S.rumble = true; S.at = { x: camera.position.x, z: camera.position.z };
      storyAudio({ ms: 2900, freq: 85, type: 'lowpass', gain: 0.55, attack: 1.2, release: 0.5 });
    }
    if (S.rumble) {
      const k = Math.min(1, (S.t - (ZOMBIE_STORY_WALK_MS - ZOMBIE_STORY_RUMBLE_MS)) / ZOMBIE_STORY_RUMBLE_MS);
      _slamShakeT = 0.6; _slamShakeAmp = 0.006 + 0.02 * k;
      if (Math.random() < dt * (2 + k * 8)) {                                    // cracks run out from under your feet
        const len = 1.5 + Math.random() * 3 * (0.5 + k), ang = Math.random() * Math.PI * 2;
        const cr = new THREE.Mesh(new THREE.BoxGeometry(0.07 + k * 0.12, 0.02, len), new THREE.MeshBasicMaterial({ color: 0x050505 }));
        cr.position.set(S.at.x + Math.cos(ang) * len * 0.5, 0.045, S.at.z + Math.sin(ang) * len * 0.5); cr.rotation.y = -ang + Math.PI / 2; cr.userData.crack = true;
        scene.add(cr); S.props.push(cr);
        storyAudio({ ms: 140, freq: 900, q: 1.4, gain: 0.35, release: 0.08 });
        spawnAbilityAOEFX(new THREE.Vector3(S.at.x + Math.cos(ang) * len, 0.2, S.at.z + Math.sin(ang) * len), 0.8 + k, 0x6a5a48);
      }
    }
    if (S.t >= ZOMBIE_STORY_WALK_MS) { S.phase = 'fall'; S.t0 = S.t; S.fallV = 0; Z.storyLock = true; }
    return;
  }
  if (S.phase === 'fall') {
    const f = (S.t - S.t0) / ZOMBIE_STORY_FALL_MS;
    S.fallV += 26 * dt; camera.position.y -= S.fallV * dt;
    _slamShakeT = 0.6; _slamShakeAmp = 0.03;
    U.dark.style.transition = 'opacity 1.2s'; U.dark.style.opacity = String(Math.min(1, f * 1.1));
    if (f >= 1) { U.dark.style.transition = ''; zombieStoryEnterBlack(); }
    return;
  }
  if (S.phase === 'black') {
    const ln = ZOMBIE_RADIO_LINES[S.line];
    if (!ln) { zombieStoryWake(); return; }
    const lt = S.t - S.lineAt;
    if (S.lastLine !== S.line) {                                                 // a new line: a crackle and snow, and then the words
      S.lastLine = S.line; storySay('You', ln[1]);
      storyAudio({ ms: 500, freq: 2300, q: 0.6, gain: 0.22, crackle: 0.5, release: 0.15 });
    }
    storyNoiseFrame(U, lt < 350 ? 0.2 : 0.05 + Math.random() * 0.05, lt < 350 ? 0.8 : (Math.random() < 0.06 ? 0.5 : 0));   // snow on the screen and over the face while it crackles
    if (S.t >= S.nextCrackle) { S.nextCrackle = S.t + 900 + Math.random() * 1700; storyAudio({ ms: 120 + Math.random() * 260, freq: 1500 + Math.random() * 1800, q: 0.7, gain: 0.1 + Math.random() * 0.1, crackle: 0.6, release: 0.05 }); }
    if (lt >= ln[0]) { S.line++; S.lineAt = S.t; }
    return;
  }
  if (S.phase === 'wake' && S.t - S.t0 >= ZOMBIE_STORY_WAKE_MS) zombieStoryFinish();
}
function zombieStoryCleanup() {
  const Z = match && match.zombie;
  if (_storyUi) storyScreen(false);
  if (Z && Z.story) { for (const p of Z.story.props) scene.remove(p); Z.story = null; }
  if (Z) Z.storyLock = false;
  for (const b of gameBots.slice()) if (b.squad) dropBot(b);
}
// Where a zombie on this floor should head to reach (tx, tz): null when it can see it (go straight), or a cell a few steps along the route.
function towerNavPoint(bot, tx, tz) {
  const g = towerGrid(bot.floor || 0); if (!g) return null;
  const nowMs = performance.now();
  if (nowMs >= (bot._losAt || 0)) { bot._losAt = nowMs + 200 + Math.random() * 120; bot._los = hasLineOfSight(bot.x, bot.z, tx, tz, (bot.y || 0) + 0.5); }
  if (bot._los) return null;
  const at = (x, z) => { const i = Math.floor((x - g.x0) / g.cell), j = Math.floor((z - g.z0) / g.cell); return (i < 0 || j < 0 || i >= g.W || j >= g.H) ? -1 : j * g.W + i; };
  const goal = at(tx, tz), here = at(bot.x, bot.z);
  if (goal < 0 || here < 0) return null;
  if (g.goal !== goal || !g.dist || nowMs - g.goalAt > 450) _botNavFill(g, goal);
  const dist = g.dist, W = g.W;
  const cellXZ = (k) => ({ x: g.x0 + ((k % W) + 0.5) * g.cell, z: g.z0 + (Math.floor(k / W) + 0.5) * g.cell });
  let cur = here;
  if (dist[cur] < 0) {                                   // pressed against a wall (the margin shuts the cells beside it): to the nearest open cell
    let found = -1, fd = 1e9; const i0 = here % W, j0 = Math.floor(here / W);
    for (let r = 1; r <= 3 && found < 0; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      const x = i0 + di, y = j0 + dj; if (x < 0 || y < 0 || x >= W || y >= g.H) continue;
      const m = y * W + x; if (dist[m] < 0) continue; const d = di * di + dj * dj; if (d < fd) { fd = d; found = m; }
    }
    return found < 0 ? null : cellXZ(found);
  }
  for (let step = 0; step < 3; step++) {                 // down the gradient, a few cells at a time
    let best = cur, bd = dist[cur]; const i = cur % W, j = Math.floor(cur / W);
    for (const [di, dj] of _NAV_STEPS) {
      const x = i + di, y = j + dj; if (x < 0 || y < 0 || x >= W || y >= g.H) continue;
      const m = y * W + x; if (dist[m] < 0 || dist[m] >= bd) continue;
      if (di && dj && (g.blocked[j * W + x] || g.blocked[y * W + i])) continue;
      bd = dist[m]; best = m;
    }
    if (best === cur) break; cur = best;
  }
  return cur === here ? null : cellXZ(cur);
}

// The wave director: counts down to a wave, trickles its zombies in (never more than ZOMBIE_CAP at once), and when the last
// one is down gives you a breather and a little health.
function updateZombieMode(dt) {
  const Z = match.zombie; if (!Z) return;
  const now = Date.now();
  zombieUpdateLamps();
  updateZombiePickups(dt);
  if (Z.phase === 'story') { updateZombieStory(dt); return; }
  if (Z.phase === 'outro') { updateZombieOutro(dt); return; }
  if (isDead) return;
  if (Z.tower) { updateZombieTower(dt, now); towerGoal(); return; }
  if (Math.max(getMapBoundsRect().halfX, getMapBoundsRect().halfZ) > 300) {                  // the ones you have left far behind are let go
    for (const b of gameBots.slice()) if (b.zombie && !b.dead && Math.hypot(b.x - camera.position.x, b.z - camera.position.z) > 170) dropBot(b);
  }
  const alive = gameBots.filter(b => b.zombie && !b.dead).length;
  if (Z.phase === 'break') {
    if (now >= Z.nextWaveAt) {
      Z.wave++; Z.phase = 'fight'; Z.toSpawn = zombieWaveSize(Z.wave); Z.waveStartedAt = now; Z.nextSpawnAt = now;
      if (Z.wave > Z.best) { Z.best = Z.wave; try { localStorage.setItem('pvp_zombie_best', String(Z.best)); } catch (e) {} }
      showAnnouncement(`WAVE ${Z.wave}`, `${Z.toSpawn} zombies · ${Math.round(zombieHpFor(Z.wave))} HP each`, '#66dd66', 2200);
      playSoundEvent('hitmarker', { volume: 0.8, minGap: 0, tier: 'orange' });
    }
    return;
  }
  if (Z.toSpawn > 0 && alive < ZOMBIE_CAP && now >= Z.nextSpawnAt) {
    zombieSpawn(); Z.toSpawn--;
    Z.nextSpawnAt = now + Math.max(350, 1000 - Z.wave * 40);
  }
  const waveOver = Z.toSpawn === 0 && alive === 0;
  if (waveOver || (Z.toSpawn === 0 && now - Z.waveStartedAt > ZOMBIE_WAVE_MAX_MS)) {
    Z.phase = 'break'; Z.nextWaveAt = now + (waveOver ? ZOMBIE_BREAK_MS : 800);
    if (waveOver) {
      const me = players[myId];
      if (me && me.hp > 0) { const to = Math.min(matchMaxHp(), me.hp + ZOMBIE_HEAL); socket.emit('healSelf', { amount: to - me.hp }); me.hp = to; updateHealthHUD(to); }
      showAnnouncement(`WAVE ${Z.wave} CLEARED`, `+${ZOMBIE_HEAL} HP · next wave coming`, '#aaffaa', 1800);
    }
  }
  updateMatchHUD();
}
// ══════════════════════════════════════════════════════════════════════════
// 🏢 THE MISSION. Twenty-four ladders up to the roof, a pack of the dead on every floor (bigger and tougher the higher you go: they come in
// a trickle, and you may climb at any time, but the dead on a floor cannot climb after you), and on the roof a HORDE: a swarm a hundred and
// thirty strong that comes for you wherever you are. You have to get out, all the way back down; the swarm follows you floor by floor and
// the dead you left behind are put back in it. Kill the very last one and a radio drops from it: take it (F) and call for the way out.
// ══════════════════════════════════════════════════════════════════════════
const TOWER_HORDE = 130, TOWER_HORDE_CAP = 34;
const TOWER_EASY = [2, 2, 3];                                                 // the first floors are for finding your feet: a few at a time, slower and softer
function towerPackSize(fl) { return 3 + Math.floor(fl * 0.85); }              // 3 in the lobby, 22 on the 23rd floor
function towerCap(fl) { return TOWER_EASY[fl] || 8 + Math.floor(fl / 3); }   // alive at once on a floor (up to 15)
function towerStats(fl) { const w = 1 + fl * 0.4; return TOWER_EASY[fl] ? { hp: 45 + fl * 8, speed: 2.3 + fl * 0.25 } : { hp: zombieHpFor(w), speed: zombieSpeedFor(w) }; }
function towerHere(fl) { return gameBots.filter(b => b.zombie && !b.dead && b.floor === fl); }
function towerEnterFloor(fl) {
  const Z = match.zombie, T = Z.tower, before = T.floor;
  T.floor = fl; T.topFloor = Math.max(T.topFloor, fl);
  let sent = 0;
  for (const b of gameBots.slice()) if (b.zombie && b.floor !== fl) { if (!b.dead) sent++; dropBot(b); }      // the dead cannot climb after you...
  if (Z.phase === 'horde') T.hordeLeft += sent;                                                                    // ...but the swarm does: whoever was left behind rejoins it, on your floor
  if (T.topFloor + 1 > Z.best) { Z.best = T.topFloor + 1; try { localStorage.setItem(Z.bestKey, String(Z.best)); } catch (e) {} }
  if (fl !== before) {
    const tag = fl === 0 ? 'THE LOBBY' : fl === TOWER_FLOORS - 1 ? 'THE ROOF' : `FLOOR ${fl}`;
    showAnnouncement(tag, Z.phase === 'horde' ? 'Keep going down' : '', '#aaccff', 1200);
  }
}
// The hatches: while the climb is on, a floor's ladder is shut (a hatch over the hole, a red light round it, and the ladder will not take hold of you)
// until every one of that floor's dead is down. Once the horde is loose they are all open: the way out is down.
function towerSyncLocks(unlockAll) {
  const Z = match && match.zombie, T = Z && Z.tower;
  for (let k = 0; k < TOWER_FLOORS - 1; k++) {
    const F = MAP_TOWER.floors[k]; if (!F || !F.ladder) continue;
    const locked = !unlockAll && !!T && Z.phase === 'climb' && !(T.packs[k] && T.packs[k].cleared);
    if (F.ladder.locked === locked && F.ladder.onBlocked === (locked ? towerLadderBlocked : null)) continue;
    F.ladder.locked = locked; F.ladder.onBlocked = locked ? towerLadderBlocked : null;
    if (F.ring) F.ring.color.setHex(locked ? 0xff3a2a : 0x39ff88);
    if (F.hatch) F.hatch.visible = locked;
  }
}
function towerLadderBlocked() {
  const now = performance.now(); if (now - (towerLadderBlocked._t || 0) < 2200) return; towerLadderBlocked._t = now;
  const Z = match && match.zombie, T = Z && Z.tower; if (!T) return;
  const left = towerHere(T.floor).length + ((T.packs[T.floor] && T.packs[T.floor].toSpawn) || 0);
  showAnnouncement('THE LADDER IS SHUT', left ? `Beat the zombies here first · ${left} LEFT` : 'Beat the zombies here first', '#ff7766', 1800);
  playSoundEvent('hitmarker', { volume: 0.5, minGap: 0, tier: 'white' });
}
function towerFloorCleared() {
  const T = match.zombie.tower, me = players[myId];
  if (me && me.hp > 0) { const to = Math.min(matchMaxHp(), me.hp + ZOMBIE_HEAL); socket.emit('healSelf', { amount: to - me.hp }); me.hp = to; updateHealthHUD(to); }
  showAnnouncement(T.floor === 0 ? 'LOBBY CLEAR' : `FLOOR ${T.floor} CLEAR`, `+${ZOMBIE_HEAL} HP · the ladder is open`, '#aaffaa', 2200);
  playSoundEvent('hitmarker', { volume: 0.8, minGap: 0, tier: 'blue' });
}
function towerStartHorde() {
  const Z = match.zombie, T = Z.tower;
  T.hordeStarted = true; Z.phase = 'horde'; T.hordeLeft = TOWER_HORDE; T.hordeNext = Date.now() + 2600;
  showAnnouncement('THE HORDE', `${TOWER_HORDE} zombies! Run back down · the last one drops the radio`, '#ff5555', 3600);
  playSoundEvent('hitmarker', { volume: 1, minGap: 0, tier: 'orange' });
  flashScreen('rgba(255,40,40,0.25)', 500);
}
function updateZombieTower(dt, now) {
  const Z = match.zombie, T = Z.tower;
  // which floor are you on? the one you have been standing on for a moment (not one you fall or climb past)
  if (isPlayerGrounded() && !window._mapLadder) {
    const c = towerFloorOfY(playerFeetY());
    if (c !== T.floor) { T.candT = (T.cand === c ? T.candT : 0) + dt; T.cand = c; if (T.candT > 0.25) { towerEnterFloor(c); T.candT = 0; } }
    else { T.candT = 0; T.cand = c; }
  }
  towerSyncLocks();
  const here = towerHere(T.floor), fy = towerFloorTop(T.floor);
  if (Z.phase === 'climb') {
    let pack = T.packs[T.floor];
    if (!pack) pack = T.packs[T.floor] = { toSpawn: towerPackSize(T.floor), next: now + (T.floor === 0 ? 2400 : 1400), cleared: false };
    if (!pack.cleared) {
      if (pack.toSpawn > 0 && here.length < towerCap(T.floor) && now >= pack.next) {
        const st = towerStats(T.floor);
        zombieSpawn({ floor: T.floor, floorY: fy, hp: st.hp, speed: st.speed, at: towerSpawnPoint() }); pack.toSpawn--;
        pack.next = now + Math.max(350, 1100 - T.floor * 28);
      }
      if (pack.toSpawn === 0 && here.length === 0) { pack.cleared = true; towerFloorCleared(); towerSyncLocks(); }
      // the hatch only opens when they are all down, so a straggler that cannot get to you must not hold the floor shut: after a while the last few are brought to you
      if (pack.toSpawn === 0 && here.length > 0 && here.length <= 3) {
        if (pack.lastCount !== here.length) { pack.lastCount = here.length; pack.sinceAt = now; }
        else if (now - pack.sinceAt > 45000) { for (const b of here) { const sp = towerSpawnPoint(10); b.x = sp.x; b.z = sp.z; syncBotMesh(b); } pack.sinceAt = now; showAnnouncement('THE LAST ONES', 'They are coming for you', '#ffaa66', 1400); }
      } else pack.lastCount = -1;
    }
    if (T.floor === TOWER_FLOORS - 1 && !T.hordeStarted) towerStartHorde();
  } else if (Z.phase === 'horde') {
    if (T.hordeLeft > 0 && here.length < TOWER_HORDE_CAP && now >= T.hordeNext) {
      zombieSpawn({ floor: T.floor, floorY: fy, hp: 95 + Math.random() * 40, speed: 3.3 + Math.random() * 1.5, at: towerSpawnPoint() }); T.hordeLeft--;
      T.hordeNext = now + 420;
    }
  }
}
// the last of the horde falls: a radio drops from it
function towerAfterKill(bot) {
  const Z = match.zombie, T = Z.tower;
  if (!T || Z.phase !== 'horde' || T.radioDropped || T.hordeLeft > 0) return;
  if (gameBots.some(b => b.zombie && !b.dead && b !== bot)) return;
  T.radioDropped = true;
  zombieDropPickup('radio', bot.x, bot.z, null, null, bot.floorY || 0);
  showAnnouncement('THE RADIO', 'The last one dropped it: take it', '#7affb0', 3200);
}
const ZOMBIE_OUTRO = [   // [ms, who, what]
  [0,    'You',     'Hello, Command? I made it out.'],
  [3200, 'Command', 'We see you! The helicopter is on its way.'],
  [6400, 'You',     'Reyes, Okafor, Brandt, Kim: this one is for you.'],
];
const ZOMBIE_OUTRO_MS = 9600;
function zombieMissionComplete() {
  const Z = match.zombie; if (!Z || Z.phase === 'outro') return;
  Z.phase = 'outro'; Z.outro = { t: 0, line: 0 }; Z.storyLock = true;
  for (const b of gameBots.slice()) if (b.zombie) dropBot(b);
  storyScreen(true).skip.textContent = '';
  playSoundEvent('hitmarker', { volume: 0.9, minGap: 0, tier: 'blue' });
}
function updateZombieOutro(dt) {
  const Z = match.zombie, O = Z.outro; if (!O) return;
  O.t += dt * 1000;
  while (O.line < ZOMBIE_OUTRO.length && O.t >= ZOMBIE_OUTRO[O.line][0]) {
    const [, who, text] = ZOMBIE_OUTRO[O.line++];
    storySay(who, text); storyAudio({ ms: 500, freq: 2300, q: 0.6, gain: 0.2, crackle: 0.5, release: 0.1 });
  }
  if (O.t < ZOMBIE_OUTRO_MS || match.over) return;
  Z.outro = null;
  if (currentUser && !currentUser.isAdmin) socket.emit('zombieTowerWin');
  endMatch('ally', 'You made it out of the tower!');
}
function zombieHoldsAmmoUser() {
  const kit = rngKit(); if (!kit) return false;
  return kit.slots.some(id => { const i = diceInfo(id); return i && (i.kind === 'util' || (i.kind === 'gun' && !i.item.noReload && i.item.mag)); });
}
function zombieOnKill(targetId, killerId) {
  const Z = match.zombie;
  if (targetId === myId) {                                   // you are the one who fell
    endMatch('enemy', 'The zombies got you');
    return;
  }
  const bot = gameBots.find(b => b.id === targetId);
  if (!bot || !bot.zombie) return;
  if (killerId === myId) { Z.kills++; match.ffaKills[myId] = Z.kills; zombieRollDrop(bot); }
  if (Z.tower) towerAfterKill(bot);
  inMatch(2600, () => dropBot(bot));                  // the body lies there a moment
  updateMatchHUD();
}
// Per zombie: a small chance for a new weapon (it grows with every zombie that gave nothing), a smaller one for ammo.
function zombieRollDrop(bot) {
  const Z = match.zombie;
  const kit = rngKit(), haveGun = kit?.slots.some(id => diceInfo(id)?.kind === 'gun'), lying = zombiePickups.some(p => p.kind === 'weapon');
  // In the tower the first one down always leaves you a gun, and so does the next while you have none.
  const wChance = Z.tower && !haveGun && !lying ? 1 : Math.min(ZOMBIE_DROP_MAX, ZOMBIE_DROP_WEAPON + ZOMBIE_DROP_PITY * Z.sinceDrop);
  const r = Math.random();
  if (r < wChance) {
    Z.sinceDrop = 0;
    const roll = zombieDropRoll(kit && kit.slots[1], !haveGun);   // (with no gun yet, the first thing you are given is one)
    zombieDropPickup('weapon', bot.x, bot.z, roll.weaponId, roll.tier, bot.floorY || 0);
  } else {
    Z.sinceDrop++;
    if (r < wChance + ZOMBIE_DROP_AMMO && zombieHoldsAmmoUser()) zombieDropPickup('ammo', bot.x, bot.z, null, null, bot.floorY || 0);
  }
}
function zombieLabelSprite(text, color) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const c = cv.getContext('2d');
  c.font = 'bold 30px Arial, "PingFang SC", "Microsoft YaHei", sans-serif'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = 'rgba(0,0,0,.85)'; c.strokeText(text, 128, 42); c.fillStyle = color; c.fillText(text, 128, 42);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false }));
  sp.scale.set(2.2, 0.55, 1); sp.position.y = 0.85;
  return sp;
}
function zombieDropPickup(kind, x, z, id, tier, fromY = 0) {
  const color = kind === 'ammo' ? '#ffd84a' : kind === 'radio' ? '#7affb0' : (DICE_TIER_COLOR[tier] || '#ffffff');
  const g = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(kind === 'radio' ? 0.6 : 0.42, kind === 'radio' ? 0.4 : 0.42, kind === 'radio' ? 0.3 : 0.42), new THREE.MeshBasicMaterial({ color: new THREE.Color(color) }));
  g.add(box);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 6, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.35, depthWrite: false }));
  beam.position.y = 3; g.add(beam);
  g.add(zombieLabelSprite(I18N.t(kind === 'ammo' ? 'AMMO' : kind === 'radio' ? 'RADIO' : diceName(id)), color));
  const gy = botGroundYAt(x, z, fromY + 0.1, 1.05, 2.2);
  g.position.set(x, gy, z);
  scene.add(g);
  zombiePickups.push({ kind, id, tier, mesh: g, box, born: Date.now(), x, z, y: gy, glow: feelPickupGlow(g, box, color) });
  playSoundEvent('hitmarker', { volume: 0.6, minGap: 0, tier: kind === 'ammo' ? 'orange' : 'blue' });
}
function zombieRemovePickup(i) {
  const pk = zombiePickups[i]; if (!pk) return;
  scene.remove(pk.mesh);
  pk.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
  zombiePickups.splice(i, 1);
}
function zombieClearPickups() { while (zombiePickups.length) zombieRemovePickup(zombiePickups.length - 1); }
function zombieCleanup() {
  _zombieNear = null; zombiePrompt(null);
  towerSyncLocks(true);                                  // every hatch open again for whoever uses the map next
  zombieStoryCleanup();
  zombieDarken(false);
  zombieClearPickups();
  for (const b of gameBots.slice()) if (b.zombie) dropBot(b);
  if (_towerGoal) _towerGoal.hidden = true;
}
// The one you could take right now (F), or null. Set every frame by updateZombiePickups; drawn as a prompt under the crosshair.
let _zombieNear = null, _zombiePromptEl = null;
function zombiePrompt(pk) {
  const el = _zombiePromptEl ||= towerLine('zombie-prompt', document.body);
  el.hidden = !pk;
  if (!pk) return;
  const text = I18N.t(isTouchUI() ? 'Take {name}' : 'Press F: {name}', { name: I18N.t(pk.kind === 'radio' ? 'RADIO' : diceName(pk.id)) });
  if (el.textContent !== text) { el.textContent = text; el.style.color = pk.kind === 'radio' ? '#7affb0' : (DICE_TIER_COLOR[pk.tier] || '#ffffff'); }
}
function towerLine(id, into) {
  const el = document.createElement('div');
  el.id = id; el.hidden = true; el.setAttribute('data-no-i18n', '');
  into.appendChild(el);
  return el;
}
// What to do now, in one line under the bar, with an arrow to where it is.
let _towerGoal = null, _towerGoalAt = 0;
function towerGoal() {
  const Z = match.zombie, T = Z.tower, now = performance.now();
  _towerGoal ||= towerLine('tower-goal', document.getElementById('hud'));
  if (now - _towerGoalAt < 150) return;
  _towerGoalAt = now;
  const holds = rngKit()?.slots.some(id => diceInfo(id)?.kind === 'gun'), gun = !holds && zombiePickups.find(p => p.kind === 'weapon'), radio = zombiePickups.find(p => p.kind === 'radio');
  const ladder = fl => { const l = MAP_TOWER.floors[fl]?.ladder; return l && mapLadderPose(l); };
  let say = '', to = null;
  if (radio) { say = 'Take the radio'; to = radio; }
  else if (gun) { say = isTouchUI() ? 'A weapon! Walk there and tap it' : 'A weapon! Walk there and press F'; to = gun; }
  else if (Z.phase === 'horde') { say = T.floor ? 'Run! Down the ladder' : 'Beat them all: the last one drops a radio'; to = T.floor && ladder(T.floor - 1); }
  else if (T.packs[T.floor]?.cleared) { say = 'The ladder is open: climb up'; to = ladder(T.floor); }
  else if (!holds) say = 'Punch the zombies: they drop weapons';
  _towerGoal.hidden = !say || isDead;
  if (!say) return;
  _towerGoal.textContent = I18N.t(say);
  if (!to) return;
  const dx = to.x - camera.position.x, dz = to.z - camera.position.z, arrow = document.createElement('i');
  arrow.textContent = '⬆'; arrow.style.transform = `rotate(${euler.y - Math.atan2(-dx, -dz)}rad)`;
  _towerGoal.append(arrow, ` ${Math.round(Math.hypot(dx, dz))} m`);
}
function zombieTakeNearby() {
  const pk = _zombieNear; if (!pk || isDead) return false;
  const i = zombiePickups.indexOf(pk); if (i < 0) { _zombieNear = null; return false; }
  zombieRemovePickup(i); _zombieNear = null; zombiePrompt(null);
  zombieTake(pk);
  return true;
}
function updateZombiePickups(dt) {
  const now = Date.now(), t = now / 1000;
  let near = null, nd = Infinity;
  for (let i = zombiePickups.length - 1; i >= 0; i--) {
    const pk = zombiePickups[i], age = now - pk.born, forever = pk.kind === 'radio';
    if (!forever && age > ZOMBIE_PICKUP_LIFE_MS) { zombieRemovePickup(i); continue; }
    pk.box.rotation.y += dt * 2.2; pk.box.position.y = 0.55 + Math.sin(t * 3 + i) * 0.12;
    feelPickupGlowTick(pk.glow, t, i);
    pk.mesh.visible = forever || age < ZOMBIE_PICKUP_LIFE_MS - 6000 || Math.floor(age / 220) % 2 === 0;   // blinks out in its last seconds
    if (isDead) continue;
    const d = Math.hypot(camera.position.x - pk.x, camera.position.z - pk.z);
    if (d > ZOMBIE_PICKUP_RADIUS || Math.abs(camera.position.y - 1.65 - pk.y) > 2.2) continue;
    if (pk.kind === 'ammo') { zombieRemovePickup(i); zombieTake(pk); continue; }                    // ammo fills you up as you pass
    if (d < nd) { nd = d; near = pk; }                                                              // a weapon (or the radio) waits for you to press F
  }
  _zombieNear = near; zombiePrompt(near);
}
function zombieTake(pk) {
  if (pk.kind === 'radio') { zombieMissionComplete(); return; }
  const kit = rngKit(); if (!kit) return;
  if (pk.kind === 'ammo') {
    let any = false;
    for (const id of kit.slots) {
      const info = diceInfo(id); if (!info) continue;
      if (info.kind === 'gun' && info.item.mag) { weaponAmmo[WEAPONS.indexOf(info.item)] = { ammo: info.item.mag, reserve: info.item.reserve }; any = true; }
      else if (info.kind === 'util') { supportUses[SUPPORT_ITEMS.indexOf(info.item)] = info.item.uses || 1; any = true; }
    }
    updateAmmoHUD();
    showAnnouncement('AMMO', any ? 'Everything you carry is full again' : 'Nothing to reload', '#ffd84a', 1300);
    playSoundEvent('reload_finish', { volume: 0.7, minGap: 0 });
    return;
  }
  // What you were holding is gone: it does not drop on the floor, it just disappears (a puff where it left your hands).
  const old = kit.slots[1];
  if (old) spawnAbilityAOEFX(camera.position.clone().setY(Math.max(0.15, camera.position.y - 1.4)), 1.0, DICE_TIER_COLOR[kit.tiers[1]] ? parseInt(DICE_TIER_COLOR[kit.tiers[1]].slice(1), 16) : 0xffffff);
  rngRollIn(pk.id, kit, pk.tier, 1);
  showAnnouncement(diceName(pk.id), 'New weapon', DICE_TIER_COLOR[pk.tier] || '#fff', 1600);
  diceSound(pk.tier);
}
