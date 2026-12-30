// ── Match system ───────────────────────────────────────────────────────────
// ── 🎮 Arcade mode helpers ──────────────────────────────────────────────

// Override a player's primary weapon (used by sniper-only, gun-game, etc.)
function initMatch() {
  const cfg = selectedModeConfig;
  if (!cfg) return;
  contractState.life = 0;               // a new match is a new life
  myKills = 0; sayKills(); _diedAt.clear(); { const old = document.getElementById('killfeed'); if (old) old.innerHTML = ''; }
  document.getElementById('kill-count').hidden = !!(rulesOf(cfg).noFight || rulesOf(cfg).tallies);
  match = {
    type: cfg.type,                        // 'elim' | 'race' | 'ffa' | 'frontlines' | 'laststand' | 'br'
    cfg,
    // Elimination
    round: 1,
    roundWins: { ally: 0, enemy: 0 },
    roundActive: false,
    aliveAllies:  new Set(),
    aliveEnemies: new Set(),
    playerAlive: true,
    // Race / FFA
    teamKills: { ally: 0, enemy: 0 },
    ffaKills: {},                          // entityId → kills
    timeLeft: cfg.timeLimit || 0,
    // King-of-the-Hill / BR: per-entity lives
    lives: {},                             // entityId → lives remaining
    arcade: cfg.subtype || null,           // which of the small modes (party-modes.js)
    gunTier: {},                           // entityId → step of the ladder (Gun Game)
    infectedIds: {},                       // entityId → true (Infection)
    speedrunStart: 0, speedrunKills: 0,
    // Common
    active: false,
    over: false,
    tiebreaker: null,                      // null: none, false: announced, true: the next death decides
    killsAtStart: myKills,                 // (0: the count starts again with every match)
    deaths: 0,
    startedAt: Date.now(),                 // (the match analysis: how long it ran)
    stats: newMatchStats(),                // shots, hits, headshots, damage, kills, per weapon
  };
  window.PVP_SUSHI?.matchStart(match);
  _barSaid = {}; _diedAt.clear();
  modeRules().init?.();
  takeModeKit();
  window.PVP_PARTY?.dress();
}

// ── The countdown before a round, then fires callback   ─────────────────────
// Helper: true if the loadout screen is currently visible (player is mid-pick)
function isLoadoutOpen() {
  const el = document.getElementById('loadout-screen');
  return el && el.style.display !== 'none' && el.style.display !== '';
}

function liveLoadoutOpen() { return loadoutMode==='live' && isLoadoutOpen(); }
function liveLoadoutAllowed() {
  return inLiveMatch() && !fixedKitModeActive() && !!modeRules().liveLoadout;
}
function openLiveLoadout() {
  if(!liveLoadoutAllowed()||isDead||isLoadoutOpen()||anyDialogOpen()||commsMenuOpen||KILLCAM.active||THEATER.active||pilotedVehicle)return false;
  releaseFragCook(true);
  for(const k of Object.keys(keys))keys[k]=false;
  shooting=false;_touchAbilityDown=false;
  crossbowCharging=false;crossbowChargeStart=0;
  releaseHeldAbility();
  showLoadoutScreen('live');
  return true;
}
function syncLiveLoadoutButton() {
  const button=document.getElementById('match-loadout-btn');
  if(!button)return;
  button.hidden=!liveLoadoutAllowed()||isDead||isLoadoutOpen()||(!countdownActive&&!isTouchUI());
}

let countdownActive = false; // gates firing/abilities during pre-round countdown
let countdownGeneration = 0;
// 🧊 Between putting everyone on their spawns and the countdown showing there is a short wait. Nobody moves in it either: the round counts as counting
// down from now, and anything that was carrying you (a blast, a slide, a jump, a grapple) ends where you spawned.
function holdForRoundStart() {
  if (!match || match.over || modeRules().own) return;
  countdownActive = true;
  slamState = null; playerYVel = 0; _extVel.x = 0; _extVel.z = 0; _grappleRide = null;
  window._slideUntil = 0; window._blastCarry = false;
}
function runCountdown(seconds, onDone) {
  const generation=++countdownGeneration,owner=match,epoch=matchEpoch;
  const overlay = document.getElementById('countdown-overlay');
  const lblEl   = document.getElementById('countdown-label');
  let remaining  = seconds;
  countdownActive = true;

  function tick() {
    if(generation!==countdownGeneration)return;
    if(match!==owner || matchEpoch!==epoch || owner?.over){
      overlay.style.display='none';countdownActive=false;return;
    }
    // PAUSE: while the loadout screen or the cover of a map is up, hide countdown + re-check every 0.5s without ticking down
    if ((isLoadoutOpen() && !liveLoadoutOpen()) || (!mpMatch() && document.getElementById('map-cover'))) {
      overlay.style.display = 'none';
      setTimeout(tick, 500);
      return;
    }
    if (remaining <= 0) {
      countdownActive = false;
      syncLiveLoadoutButton();
      { const st=document.getElementById('live-loadout-status'); if(st)st.textContent='ROUND LIVE'; }
      onDone();
      try { polishCountdownGo(overlay, generation); } catch (e) { overlay.style.display = 'none'; }     // GO! on screen while the round is live
      return;
    }
    overlay.style.display = 'flex';
    if (remaining === seconds) showMatchIntroCard();      // where, and who with: something to read while it counts

    // Re-trigger CSS pop animation by replacing the node each tick
    const parent = document.getElementById('countdown-number').parentNode;
    const oldNum = document.getElementById('countdown-number');
    const newNum = document.createElement('div');
    newNum.id = 'countdown-number';
    newNum.textContent = remaining;
    parent.replaceChild(newNum, oldNum);

    lblEl.textContent = 'GET READY';
    try { polishCountdownNumber(newNum, remaining); } catch (e) {}
    syncLiveLoadoutButton();
    { const st=document.getElementById('live-loadout-status'); if(st)st.textContent='ROUND STARTS IN '+remaining; }
    remaining--;
    setTimeout(tick, 1000);
  }
  tick();
}

function startMatchRound() {
  if (!match || modeRules().own) return;
  const owner=match,epoch=matchEpoch;
  // Show countdown, then actually start
  const doStart = () => {
    if (!match || match.over || match!==owner || matchEpoch!==epoch) return;
    // Hard guard: if loadout opened between countdown end and now, wait for confirm
    if (isLoadoutOpen() && !liveLoadoutOpen()) { setTimeout(doStart, 400); return; }
    // A new round starts clean for everyone: no fire, slow, root or stun carried over from the last one.
    clearPlayerStatusEffects();
    for (const b of gameBots) clearBotStatusEffects(b);
    // For elim rounds: respawn the player now (after countdown)
    if (isDead) {
      exitSpectator();
      document.getElementById('waiting-screen').style.display='none';
      isDead = false; hideDeathCard();
      placePlayerAtTeamSpawn(localPlayerTeam(), 24, 38);
      socket.emit('readyRespawn', { x: camera.position.x, z: camera.position.z, mode: currentModeId() });
      if(!liveLoadoutOpen())requestPointerLockSafe();
    }
    socket.emit('mapStructureSync',{mapName:activeMapName,round:match.round || 1});
    match.roundActive = true;
    match.active = true;
    match.viewClearUntil = performance.now() + 3000;
    if(liveLoadoutAllowed())expireSpawnShield();
    else grantSpawnShield(3000);
    modeRules().start?.();
    updateMatchHUD();
    // 💡 The fun fact used to land 3 s into the fight, across the middle of the screen,
    // where nobody has time to read it. It now shows on the screens where you are
    // waiting anyway — loadout, waiting, end (#29, showFunFact).
  };
  if (modeRules().practice) { countdownActive = false; doStart(); }      // nobody to wait for
  else runCountdown(liveLoadoutAllowed() || !mpMatch() ? 3 : 5, doStart);      // (five seconds are for real people, who are not all here at the same moment)
}

// The handful of announcements that still flash over the world. Everything else —
// pickups, abilities, care packages, kills, tips — is a feed line only (#29).
// Matched on the English text, which is what callers pass before i18n translates it.
// '💀 ELIMINATED' is you being knocked out of the match. (A kill YOU made has the kill list, the marker and the sound: no line.)
const MOMENT_RE = /^(JUGGERNAUT|ROUND |VICTORY|DEFEAT|YOUR TEAM WINS|ENEMY WINS|YOU DIED|💀 ELIMINATED|⚔️ DUEL|TIEBREAKER|WAVE |FINAL WAVE|GET READY|GO!)/;      // (a match that begins has its own big GO! already)
const plainWords = s => String(s ?? '').replace(/^[\p{Extended_Pictographic}\uFE0F\u200D]+\s+/u, '');     // no picture of an emoji in front
function showAnnouncement(text, sub, color, duration) {
  const big = MOMENT_RE.test(String(text || '')); text = plainWords(text);
  pushFeedLine(text, sub, color, big);
  if (!big) return;
  const el = document.getElementById('match-announce');
  const tEl = document.getElementById('announce-text');
  const sEl = document.getElementById('announce-sub');
  tEl.textContent = text; tEl.style.color = color || '#fff';
  sEl.textContent = sub || '';                       // kept for the DOM's sake; the pill hides it
  el.style.display = 'flex'; el.style.opacity = '1';
  clearTimeout(el._t);
  // A moment is a flash, not a read: the wording is still in the feed for 8 s.
  el._t = setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => { el.style.display = 'none'; el.style.opacity = '1'; }, 420);
  }, Math.max(600, Math.min(duration, 1800)) - 420);
}

// ── 📜 Message feed (top-left): newest on top, older ones pushed down ──────────
// The old centre banner showed one message at a time and cleared the previous
// timeout, so a 3 s line could vanish after 0.3 s. Here four lines coexist and
// each gets its full life.
const FEED_MAX = 4;
function pushFeedLine(text, sub, color, big, noI18n) {
  const feed = document.getElementById('msg-feed');
  if (!feed || !text) return;
  if (!noI18n) text = plainWords(text);
  const same = feed.firstElementChild, said = text + '|' + (sub || '');
  if (!noI18n && same?._said === said) { clearTimeout(same._t); feedFades(same, big); return; }      // (said again right after: the line stays longer)
  const row = document.createElement('div');
  row._said = said;
  row.className = 'mf' + (big ? ' mf-big' : '');
  row.style.borderLeftColor = safeColor(color);
  if (noI18n) row.setAttribute('data-no-i18n', '');   // chat: people's own words, never translated
  const t = document.createElement('span');
  t.textContent = text;
  if (big) t.style.color = safeColor(color);
  row.appendChild(t);
  if (sub) {
    const s = document.createElement('span');
    s.className = 'mf-s'; s.textContent = sub;
    row.appendChild(s);
  }
  feed.prepend(row);
  while (feed.children.length > FEED_MAX) {
    const old = feed.lastElementChild;
    clearTimeout(old._t); old.remove();
  }
  feedFades(row, big);
}
function feedFades(row, big) {
  row._t = setTimeout(() => { row._said = null; row.style.opacity = '0'; setTimeout(() => row.remove(), 650); }, big ? 8000 : 6000);
}
function clearFeed() {
  const feed = document.getElementById('msg-feed');
  if (!feed) return;
  for (const row of [...feed.children]) clearTimeout(row._t);
  feed.innerHTML = '';
}

let _barSaid = {};      // what stands there: written (and translated) only when it changes
function sayKills() { document.getElementById('kill-count').textContent = `Kills: ${myKills}`; }
function updateMatchHUD() {
  syncLiveLoadoutButton();
  if (!match) return;
  const words = modeRules().bar?.(), mine = !words || !!modeRules().noFight || /^(YOU|KILLS)\b/.test(words[0]);      // (your own kills stand in the bar already)
  if (_barSaid.mine !== mine) document.getElementById('kill-count').hidden = _barSaid.mine = mine;
  document.getElementById('match-hud').style.display = words ? 'flex' : 'none';
  if (!words) return;
  ['match-left', 'match-center', 'match-right'].forEach((id, i) => {
    if (_barSaid[id] !== words[i]) document.getElementById(id).textContent = _barSaid[id] = words[i];
  });
  if (_barSaid.color !== (words[3] || '')) document.getElementById('match-center').style.color = _barSaid.color = words[3] || '';
}

// 📰 Live kill feed (top right): "killer [weapon icon] [head] victim", newest on
// top, gone after a few seconds. Fed from onEntityDied, the one place every kind
// of death in every mode goes through, so bots, players, hazards and self-kills
// all show up. Names go in as text nodes -- a nickname is user input.
const KILLFEED_MAX = 5, KILLFEED_MS = 5500;
// Deaths with no killer and no weapon: what to say in the feed.
const KILLFEED_HAZARDS = {
  lava: 'burned in lava', lightning_strike: 'was struck by lightning', laser: 'was sliced by a laser',
  chandelier: 'was crushed by a chandelier', debris: 'was hit by falling debris',
  ...GIM_LABELS,
};
const KILLFEED_TURN_WINDOW = 1400;
const KILLFEED_360_RAD = Math.PI * 1.65;
const _killfeedTurnSamples = [];
const _killfeedChains = new Map();
let _killfeedChainMatch = null;
function killfeedChain(targetId, killerId, now = performance.now()) {
  if (_killfeedChainMatch !== match) { _killfeedChains.clear(); _killfeedChainMatch = match; }
  _killfeedChains.delete(targetId);
  if (!killerId || killerId === targetId) return 0;
  const last = _killfeedChains.get(killerId);
  const count = last && now - last.t <= KILL_CHAIN_MS ? last.count + 1 : 1;
  _killfeedChains.set(killerId, { t: now, count });
  return count;
}
function killfeedLaser(weaponId) {
  return weaponId === 'laser' || weaponId === 'laser_pointer' || PROJECTILE_KIND_BY_ID[weaponId] === 'beam';
}
const KILLFEED_LOGOS = { laser: 'Laser sliced face', boom: 'Exploded face', ice: 'Frozen face', electric: 'Electrocuted skeleton', fire: 'Toasted face', fall: 'Upside-down face', ringout: 'Flying face', self: 'Self-own face', fart: 'Gas cloud face', bubble: 'Bubble face', donut: 'Donut face', water: 'Soaked face', void: 'Black-hole face', bonk: 'Flattened face', thrown: 'Knife stuck in face' };
const _killfeedLogoCache = new Map();
function killfeedLogoURL(kind) {
  if (!KILLFEED_LOGOS[kind]) return null;
  if (_killfeedLogoCache.has(kind)) return _killfeedLogoCache.get(kind).url;
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const c = canvas.getContext('2d', { willReadFrequently: true }); c.scale(2, 2);      // (it is read back at once: waiting for the graphics card there took up to 80 ms, in the middle of a fight)
  const ink = '#171923'; c.lineWidth = 2.5; c.lineJoin = c.lineCap = 'round';
  const circle = (x, y, r, color) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = color; c.fill(); c.strokeStyle = ink; c.stroke(); };
  const path = (points, color, closed = true) => { c.beginPath(); points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y)); if (closed) c.closePath(); c.strokeStyle = !closed && color ? color : ink; if (color && closed) { c.fillStyle = color; c.fill(); } c.stroke(); };
  const eyes = (x, y, dead = false) => {
    for (const dx of [-8, 8]) {
      if (dead) { path([[x+dx-3,y-3],[x+dx+3,y+3]], null, false); path([[x+dx+3,y-3],[x+dx-3,y+3]], null, false); }
      else { circle(x+dx,y,5.5,'#fff'); circle(x+dx+(dx<0?1:-1),y+1,1.6,ink); }
    }
    path([[x-6,y+11],[x,y+8],[x+6,y+11]], null, false);
  };
  const face = (color = '#ffd966', dead = false) => { circle(32,34,20,color); eyes(32,30,dead); };
  if (kind === 'laser') {
    for (const [dy, xshift, yshift] of [[0,-3,-4],[32,3,4]]) {
      c.save(); c.beginPath(); c.rect(0,dy,64,32); c.clip(); c.translate(xshift,yshift); face('#ffca8f'); c.restore();
    }
    c.strokeStyle = '#ff527c'; c.lineWidth = 4; c.beginPath(); c.moveTo(5,32); c.lineTo(59,32); c.stroke();
  } else if (kind === 'boom') {
    const points = Array.from({length:20},(_,i) => { const a=i*Math.PI/10, r=i%2?21:30; return [32+Math.cos(a)*r,32+Math.sin(a)*r]; });
    path(points,'#ff8349'); face('#ffe998',true);
  } else if (kind === 'ice') {
    face('#93d2ef'); path([[6,9],[51,6],[58,54],[11,58]],'#5cccf088');
    eyes(32,30); path([[13,17],[23,13],[16,36]],null,false); path([[43,15],[49,45],[41,52]],null,false);
  } else if (kind === 'electric') {
    path([[9,3],[3,23],[14,20],[6,39],[22,15],[12,18]],'#ffe45d');
    path([[54,11],[44,31],[54,27],[46,48],[62,22],[53,25]],'#ffe45d');
    circle(33,27,17,'#e5f5e5'); circle(26,26,5,ink); circle(40,26,5,ink);
    path([[24,42],[42,42],[40,54],[26,54]],'#f5fff1');
    for (const x of [29,35,40]) path([[x,43],[x,52]],null,false);
  } else if (kind === 'fire') {
    path([[7,44],[11,16],[22,24],[32,3],[38,22],[49,12],[58,46]],'#ff7349');
    path([[17,48],[18,21],[46,21],[48,48]],'#815951'); eyes(33,32,true);
    path([[20,53],[42,57]],null,false);
  } else if (kind === 'fall') {
    c.save(); c.translate(64,64); c.rotate(Math.PI); face('#a8bdff'); c.restore();
    path([[7,8],[7,25]],null,false); path([[56,5],[56,19]],null,false);
  } else if (kind === 'ringout') {
    for (const y of [18,30,43]) path([[3,y],[17,y]],null,false);
    c.save(); c.translate(12,-2); c.translate(32,34); c.rotate(.5); c.translate(-32,-34); face('#a8bdff'); c.restore();
  } else if (kind === 'self') {
    face('#ffb7a4',true);
    path([[7,19],[9,5],[32,5],[39,12]],null,false); path([[39,5],[39,14],[30,12]],'#ff7d88');
  } else if (kind === 'fart') {
    for (const [x,y,r] of [[15,32,12],[25,17,12],[43,21,13],[51,39,11],[33,45,14]]) circle(x,y,r,'#98cc5b');
    eyes(33,29,true); path([[25,42],[40,42]],null,false);
  } else if (kind === 'bubble') {
    face('#6cdddb'); circle(32,32,28,'#b7ffff44'); circle(14,12,5,'#fff'); circle(53,8,4,'#7fede5');
  } else if (kind === 'donut') {
    circle(32,32,26,'#d59750'); circle(32,32,22,'#ff8fbf'); circle(32,36,7,'#302632');
    circle(23,25,4,'#fff'); circle(41,25,4,'#fff'); circle(24,26,1.3,ink); circle(40,26,1.3,ink);
    for (const [x,y,color] of [[18,15,'#74f4da'],[42,13,'#fff3a0'],[13,39,'#e5edff'],[48,43,'#74f4da'],[29,52,'#fff3a0']]) path([[x,y],[x+4,y+2]],color,false);
  } else if (kind === 'water') {
    face('#85d6fa'); path([[10,28],[17,35],[10,49],[3,35]],'#44b6ef'); path([[53,11],[60,21],[53,29],[46,21]],'#44b6ef');
    path([[21,48],[27,53],[43,49]],null,false);
  } else if (kind === 'void') {
    circle(32,32,28,'#8956c5'); circle(32,32,23,'#181421');
    c.save(); c.translate(32,32); c.rotate(.7); c.scale(.6,1.1); c.translate(-32,-34); face('#dcc0ff'); c.restore();
    c.strokeStyle='#a586f0'; c.beginPath(); c.arc(32,32,25,.4,4.6); c.stroke();
  } else if (kind === 'bonk') {
    c.save(); c.translate(0,23); c.scale(1,.65); face('#ffdc7b',true); c.restore();
    path([[9,13],[50,13],[48,23],[13,23]],'#9eacbd'); path([[49,16],[60,16]],null,false);
    path([[21,5],[25,10],[29,5]],null,false);
  } else if (kind === 'thrown') {
    face('#e0d7b7',true); path([[29,4],[37,4],[35,23],[32,28]],'#cedee8'); path([[25,4],[41,4]],null,false);
  }
  const url = canvas.toDataURL('image/png');
  _killfeedLogoCache.set(kind, { canvas, url }); return url;
}
function killfeedGagKind(weaponId, info = {}, self = false) {
  if (info.cause === 'fall') return 'fall';
  if (info.cause === 'ringout') return 'ringout';
  if (self && info.cause !== 'hazard') return 'self';
  const look = info.look;
  if (look === 'fart_cloud') return 'fart';
  if (look === 'bubble_shot') return 'bubble';
  if (look === 'donut') return 'donut';
  if (look === 'water_balloon') return 'water';
  if (look === 'void' || weaponId === 'event_horizon') return 'void';
  if (FROST_WEAPONS.has(weaponId)) return 'ice';
  if (killfeedLaser(weaponId) || look === 'beam' || info.label === KILLFEED_HAZARDS.laser) return 'laser';
  const w = projectileWeaponSpec(weaponId), kind = weaponId && projectileKind(weaponId, w);
  if (kind === 'spark' || kind === 'ball_lightning' || weaponId === 'storm_bloom' || info.label === KILLFEED_HAZARDS.lightning_strike) return 'electric';
  if (kind === 'flame' || weaponId === 'flame_burn' || weaponId === 'flare_burn' || look === 'hellfire' || info.label === KILLFEED_HAZARDS.lava) return 'fire';
  if (isExplosiveKill(weaponId, w, SUPPORT_ITEMS.find(s => s.id === weaponId))) return 'boom';
  if (['bat', 'frying_pan', 'sledge', 'baguette', 'tennis_racket', 'shovel'].includes(weaponId) || info.label === KILLFEED_HAZARDS.chandelier) return 'bonk';
  if (['throwing_knives', 'throwing_axes', 'boomerang', 'traffic_cone', 'cream_pie'].includes(weaponId)) return 'thrown';
  return null;
}
function killfeedTagMark(tag) {
  return ({ 'NO SCOPE': ['', 'noscope', 'No scope'], '360': ['360', 'turn', '360-degree shot'], AIR: ['\u2191', 'air', 'Airborne kill'], SLIDE: ['\u21b3', 'slide', 'Sliding kill'], CROUCH: ['\u2193', 'crouch', 'Crouched kill'], ELEVATED: ['\u2303', 'elevated', 'High-ground kill'], COMBO: ['\u21c4', 'combo', 'Weapon-switch combo'] })[tag] || [tag, '', tag];
}

function cleanKillfeedTags(tags) {
  if (!Array.isArray(tags)) tags = tags ? [tags] : [];
  const seen = new Set(), out = [];
  for (const raw of tags) {
    const tag = String(raw || '').toUpperCase().replace(/[^A-Z0-9 !-]/g, '').trim().slice(0, 18);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag); out.push(tag);
    if (out.length >= 3) break;
  }
  return out;
}

function recordKillfeedTurn(deltaYaw) {
  const now = performance.now();
  if (Number.isFinite(deltaYaw) && Math.abs(deltaYaw) > 0.0001) _killfeedTurnSamples.push({ t: now, v: deltaYaw });
  while (_killfeedTurnSamples.length && now - _killfeedTurnSamples[0].t > KILLFEED_TURN_WINDOW) _killfeedTurnSamples.shift();
}

function recentKillfeedTurnRadians(now = performance.now()) {
  while (_killfeedTurnSamples.length && now - _killfeedTurnSamples[0].t > KILLFEED_TURN_WINDOW) _killfeedTurnSamples.shift();
  return Math.abs(_killfeedTurnSamples.reduce((sum, s) => sum + s.v, 0));
}

function killfeedNoScopeWeapon(weaponId) {
  const w = WEAPONS.find(x => x.id === weaponId);
  const type = String(w?.type || '').toLowerCase();
  return weaponId === 'srx' || weaponId === 'amr' || weaponId === 'lever' || weaponId === 'railgun'
    || type.includes('sniper') || type.includes('marksman');
}

function killfeedShotTags(weaponId, opts = {}) {
  const tags = cleanKillfeedTags(opts.tags);
  if (!opts.noTrickshot && !opts.periodic && !opts.reflectedDamage) {
    if (Array.isArray(opts.shotTags)) tags.push(...opts.shotTags);
    else {
      if (killfeedNoScopeWeapon(weaponId) && !isADS) tags.push('NO SCOPE');
      if (recentKillfeedTurnRadians() >= KILLFEED_360_RAD) tags.push('360');
      const ground = getGroundEyeY() + ((window._crouchEye || PLAYER_EYE_HEIGHT) - PLAYER_EYE_HEIGHT);
      if (camera.position.y > ground + .25) tags.push('AIR');
      else if (Date.now() < (window._slideUntil || 0)) tags.push('SLIDE');
      else if ((window._crouchEye || PLAYER_EYE_HEIGHT) < 1.3) tags.push('CROUCH');
      else if (playerFeetY() > 3) tags.push('ELEVATED');
    }
    if (opts.shotDistance >= 35) tags.push('LONG RANGE');
    const previous = _killInfo[opts.targetId];
    if (previous?.killer === myId && previous.weapon && (previous.weapon !== weaponId || previous.tags.includes('COMBO')) && performance.now() - previous.t < 4000) tags.push('COMBO');
  }
  return cleanKillfeedTags(tags);
}

function eliminationCaption({ tags, head }) {
  if (tags.includes('360')) return tags.includes('NO SCOPE') ? '360 NO-SCOPE' : '360 ELIMINATION';
  if (tags.includes('NO SCOPE')) return 'NO-SCOPE';
  if (tags.includes('LONG RANGE')) return head ? 'LONG-RANGE HEADSHOT' : 'LONG-RANGE ELIMINATION';
  if (tags.includes('SLIDE')) return 'SLIDE SHOT';
  if (tags.includes('AIR')) return 'AIRBORNE ELIMINATION';
  if (tags.includes('COMBO')) return 'WEAPON COMBO';
  return head ? 'HEADSHOT' : '';
}

// How each victim was last hit -- who, with what, and whether it was the head --
// noted where the hit is dealt (emitHit, a bot's hit on us, the server's
// playerHit for other real players) so the feed can say more than "X died".
const _killInfo = {};
function noteKillInfo(targetId, killerId, weaponId, head, extra = {}) {
  if (targetId) _killInfo[targetId] = {
    killer: killerId || null,
    weapon: weaponId || null,
    head: !!head,
    cause: extra.cause || null,
    label: extra.label || null,
    look: extra.look || (killerId === myId ? _modelSkinLook[weaponId]?.projectile : null),
    tags: cleanKillfeedTags(extra.tags),
    t: performance.now(),
  };
  try { if (weaponId === 'ak20' && killerId) phoenixKillFlare(targetId, killerId); } catch (e) {}      // PHOENIX REIGN's flare
}
let _botHitHead = false;        // did the bot's shot being resolved right now take our head?
let _botHitTold = false;        // does the server hear of it as a bot's shot? (botHitsMe)

// 🖼️ Weapon icons. The game has no per-weapon art (just four generic slot
// glyphs), so the icon is the weapon itself: its real viewmodel, drawn once side
// on into a small transparent picture and cached. Rendered with the game's own
// renderer into a render target because the models' materials carry an
// environment map that belongs to that GL context.
const _iconCache = {};
let _iconRT = null, _iconScene = null, _iconCam = null, _largeIconRT = null, _tileIconRT = null;
const ICON_W = 240, ICON_H = 96;
function weaponIconURL(id, mine, tile) {
  const at = id && heldItemOf(id);
  if (!at || !havePack('guns')) return null;
  const { kind, i } = at, skin = mine && wornModelSkin(kind, id);
  const key = [id, skin ? skin.id : '', mine && kind === 'gun' ? gunSkinLookFor(id).id : '', tile ? 'tile' : ''].join(':');
  if (key in _iconCache) return _iconCache[key];
  let url = null;
  // A loadout tile: guns and melee are seen three-quarter on and tipped muzzle-up; utilities stand as they are.
  const options = tile ? { tile: true, roll: kind === 'support' ? 0 : TILE_ROLL } : {};
  try { url = withModel(kind, i, mine, m => _renderWeaponIcon(m, options)); } catch (e) { console.warn('[killfeed icon]', id, e); }
  return (_iconCache[key] = url);
}
const TILE_SIZE = 256, TILE_ROLL = 0.66, TILE_VIEW = [0.82, 0.34, -0.46];
// A screenful of tiles is dozens of pictures: they are drawn a few at a time, so the screen opens at once and fills in.
const _tileQueue = [];
let _tilePumping = false;
function pumpTileQueue() {
  const until = performance.now() + 14;
  while (_tileQueue.length && performance.now() < until) { const job = _tileQueue.shift(); job(); }
  if (_tileQueue.length) setTimeout(pumpTileQueue, 0); else _tilePumping = false;
}
let _loadoutIconObserver = null;
function loadoutPreviewHTML(id) {
  const locked=!isOwned(id);
  return `<div class="lc-preview ${locked?'catalog-locked':''}"><img data-loadout-icon="${id}" alt="${locked?'Locked weapon':'Weapon model'}" loading="lazy">${locked?'<span class="catalog-lock" role="img" aria-label="Locked"></span>':''}</div>`;
}
function hydrateLoadoutPreviews(root = document) {
  if (!havePack('guns')) { whenLooks('guns', () => hydrateLoadoutPreviews(root)); return; }
  const imgs = [...root.querySelectorAll('img[data-loadout-icon]:not([src])')];
  if (!imgs.length) return;
  const draw = img => {
    const id = img.dataset.loadoutIcon;
    if (!id) return;
    const src = weaponIconURL(id, true, !!img.closest('#loadout-screen, #shop-screen'));
    if (src) img.src = src;
    else img.closest('.lc-preview')?.classList.add('empty');
    const at = heldItemOf(id);
    if (at && HELD[at.kind].worn[id] && !havePack('skins')) whenLooks('skins', () => { if (img.isConnected) img.src = weaponIconURL(id, true, !!img.closest('#loadout-screen, #shop-screen')) || img.src; });
    img.removeAttribute('data-loadout-icon');
  };
  const fill = img => {
    if (!img.closest('#loadout-screen, #shop-screen')) return draw(img);
    _tileQueue.push(() => draw(img));
    if (!_tilePumping) { _tilePumping = true; setTimeout(pumpTileQueue, 0); }
  };
  if (!('IntersectionObserver' in window)) { imgs.forEach(fill); return; }
  if (!_loadoutIconObserver) {
    _loadoutIconObserver = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        _loadoutIconObserver.unobserve(e.target);
        fill(e.target);
      }
    }, { rootMargin: '120px' });
  }
  imgs.forEach(img => _loadoutIconObserver.observe(img));
}
function _renderWeaponIcon(model,options={}) {
  if (!_iconScene) {
    _iconScene = new THREE.Scene();
    // The weapon materials are metalness 0.82-0.95 now, and metal has no
    // diffuse response — with nothing to reflect, every loadout and kill-feed
    // thumbnail rendered as a near-black silhouette (mean luminance 32/255
    // against 64 with this line). Icons are cached for the session, so they
    // stayed dark once drawn.
    _iconScene.environment = scene.environment;
    _iconScene.add(new THREE.AmbientLight(0xffffff, 2.4));
    const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.position.set(3, 4, 2); _iconScene.add(sun);
    const back = new THREE.DirectionalLight(0xbfd4ff, 1.1); back.position.set(-3, 1, -2); _iconScene.add(back);
    _iconCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 50);
    _iconRT = new THREE.WebGLRenderTarget(ICON_W, ICON_H, { samples: 4 });
  }
  const W=options.tile?TILE_SIZE:options.large?640:ICON_W,H=options.tile?TILE_SIZE:options.large?320:ICON_H;
  const target=options.tile?(_tileIconRT ||= new THREE.WebGLRenderTarget(W,H,{samples:4})):options.large?(_largeIconRT ||= new THREE.WebGLRenderTarget(W,H,{samples:4})):_iconRT;
  const clone = model.clone(true);
  clone.position.set(0, 0, 0); clone.rotation.set(0, options.yaw||0, 0); clone.scale.set(1, 1, 1); clone.visible = true;
  const held = clone.getObjectByName('held-equipment');
  if (held) { held.position.set(0,0,0); held.quaternion.identity(); held.visible = true; }
  const temporaryMaterials=[];
  if(options.locked)clone.traverse(o=>{if(o.isMesh){const m=new THREE.MeshBasicMaterial({color:0x111b1b});temporaryMaterials.push(m);o.material=m;}});
  clone.traverse(o => {                      // hands, effects and the muzzle flash are not the weapon
    if (o.userData && ((o.userData.vmHand && !o.userData.vmFist) || o.userData.eqFx || o.userData.legendFx)) o.visible = false;
    if (model._flash && o.name && o.name === model._flash.name && o !== clone && o.material && o.material.transparent) o.visible = false;
  });
  _iconScene.add(clone);
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3();
  clone.traverse(o => { if (o.isMesh && o.visible && o.geometry) box.expandByObject(o); });
  if (box.isEmpty()) { _iconScene.remove(clone); temporaryMaterials.forEach(m=>m.dispose()); return null; }
  const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  // Viewed from the right, muzzle pointing right (weapons point down -Z).
  // A fixed minimum width keeps a grenade from filling the picture like a rifle.
  const aspect = W / H;
  const dir=new THREE.Vector3(...(model.userData.iconView||(options.tile?TILE_VIEW:[1,0,0]))).normalize();
  const right=new THREE.Vector3(0,1,0).cross(dir).normalize(),up=dir.clone().cross(right);
  const widthOn=axis=>Math.abs(axis.x)*sz.x+Math.abs(axis.y)*sz.y+Math.abs(axis.z)*sz.z;
  let halfW = Math.max(widthOn(right) * 0.5, 0.17) * 1.1;
  halfW = Math.max(halfW, widthOn(up) * 0.5 * aspect * 1.1);
  const halfH = halfW / aspect;
  _iconCam.left = -halfW; _iconCam.right = halfW; _iconCam.top = halfH; _iconCam.bottom = -halfH;
  _iconCam.position.copy(c).addScaledVector(dir,5); _iconCam.up.set(0, 1, 0); _iconCam.lookAt(c);
  if (options.tile) {
    // roll the camera, then frame what is really in view (the box round a tipped gun is mostly empty corners)
    _iconCam.rotateZ(-(options.roll || 0)); _iconCam.updateMatrixWorld(true);
    const toCam = _iconCam.matrixWorld.clone().invert(), m = new THREE.Matrix4(), v = new THREE.Vector3();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    clone.traverseVisible(o => {
      const p = o.isMesh && o.geometry && o.geometry.attributes.position; if (!p) return;
      m.multiplyMatrices(toCam, o.matrixWorld);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y; }
    });
    const half = Math.max((x1 - x0) / 2, (y1 - y0) / 2, 0.075) * 1.08, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    _iconCam.left = mx - half; _iconCam.right = mx + half; _iconCam.top = my + half; _iconCam.bottom = my - half;
  }
  _iconCam.updateProjectionMatrix();
  const prevRT = renderer.getRenderTarget(), prevColor = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
  const buf = new Uint8Array(W * H * 4);
  try {
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(_iconScene, _iconCam);
    renderer.readRenderTargetPixels(target, 0, 0, W, H, buf);
  } finally {
    renderer.setRenderTarget(prevRT); renderer.setClearColor(prevColor, prevAlpha);
    _iconScene.remove(clone);
    temporaryMaterials.forEach(m=>m.dispose());
  }
  // Rendering into a target leaves the pixels linear and premultiplied: undo
  // both, flip (rows come bottom-up) and hand back a PNG.
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), img = g.createImageData(W, H);
  const enc = (v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  let seen = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const s = ((H - 1 - y) * W + x) * 4, d = (y * W + x) * 4, a = buf[s + 3];
    if (a) { seen++; for (let k = 0; k < 3; k++) img.data[d + k] = Math.min(255, enc(Math.min(1, (buf[s + k] / 255) / (a / 255)))); }
    img.data[d + 3] = a;
  }
  if (!seen) return null;
  g.putImageData(img, 0, 0);
  return cv.toDataURL('image/png');
}
// Damage-over-time ids that are not items of their own borrow their gun's icon.
const _KILLFEED_ICON_ALIAS = { rad_pulse_dot:'rad_pulse', flame_burn: 'flamethrower', flare_burn: 'flare', caustic_burn: 'dart_gun', flame: 'flamethrower', gatecrasher_beam: 'gatecrasher', cyroclasm_laser: 'cyroclasm' };
// A small head with a red target on it: this kill was a headshot.
const _HEAD_ICON = 'data:image/svg+xml;utf8,' + encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M4 23c0-5 3.5-7.5 8-7.5s8 2.500 8 7.500z' fill='#7d838c'/>" +
  "<circle cx='12' cy='9' r='6.500' fill='#e8ebef' stroke='#000' stroke-opacity='.6'/>" +
  "<circle cx='12' cy='9' r='4.300' fill='none' stroke='#ff3b3b' stroke-width='1.500'/><circle cx='12' cy='9' r='1.600' fill='#ff3b3b'/></svg>");

// The first icon of each weapon costs ~65ms to draw (shader compile + render),
// which is a visible hitch on the kill that needs it. So the loadout's icons --
// yours, plus the guns bots and other players carry most -- are drawn one at a
// time in idle moments after a weapon is equipped, and every kill after that
// finds its picture already cached.
const _iconWarmed = new Set();
let _iconWarmTimer = null;
function prewarmKillfeedIcons() {
  if (_iconWarmTimer || !havePack('guns')) return;
  const ids = [WEAPONS[selectedPrimaryIdx] && WEAPONS[selectedPrimaryIdx].id, WEAPONS[selectedSecondaryIdx] && WEAPONS[selectedSecondaryIdx].id,
               equippedMeleeItem() && equippedMeleeItem().id, SUPPORT_ITEMS[selectedSupportIdx] && SUPPORT_ITEMS[selectedSupportIdx].id,
               'ak20', 'sg8', 'srx', 'pistol', 'katana'].filter(id => id && !_iconWarmed.has(id));
  if (!ids.length) return;
  const step = () => {
    _iconWarmTimer = null;
    const id = ids.shift();
    if (!id) return;
    _iconWarmed.add(id);
    try { weaponIconURL(id, true); } catch (e) {}
    if (ids.length) _iconWarmTimer = setTimeout(step, 250);
  };
  _iconWarmTimer = setTimeout(step, 1500);
}

function ensureKillfeedStyles() {
  if (document.getElementById('killfeed-style')) return;
  const st = document.createElement('style');
  st.id = 'killfeed-style';
  st.textContent = `
    #killfeed{position:fixed;right:18px;top:92px;z-index:6200;display:flex;flex-direction:column;gap:7px;align-items:flex-end;pointer-events:none;font:700 14px/1.1 var(--w-face)}
    .kf-row{display:flex;align-items:center;gap:7px;min-height:32px;max-width:min(520px,calc(100vw - 32px));padding:6px 9px;background:var(--h-bg);border:1px solid var(--h-line);color:#f4f7fb;transform:translateX(0);opacity:1;transition:opacity .45s ease,transform .45s ease}
    .kf-row{border-radius:8px;border-left:3px solid #8294a8;flex-wrap:wrap;justify-content:flex-end}
    .kf-row.mine{border-left-color:#ffd23f;border-color:rgba(255,210,63,.45);}
    .kf-row.kf-laser{border-left-color:#ff688f;background:rgba(30,8,20,.9)}
    .kf-row.out{opacity:0;transform:translateX(22px)}
    .kf-row{animation:kfIn .18s ease-out;transition:opacity .5s,transform .5s}
    @keyframes kfIn{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:none}}
    .kf-name{max-width:132px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:0 1px 2px #000}
    .kf-action,.kf-wpn{color:#c7d0dc;font-weight:800;white-space:nowrap}
    .kf-icon{width:62px;height:26px;object-fit:contain;filter:brightness(0) drop-shadow(0 0 1px rgba(255,255,255,.95)) drop-shadow(0 0 1px rgba(255,255,255,.75));opacity:1}
    .kf-icon.in-colour{filter:drop-shadow(0 0 1px #000)}
    .kf-head{width:21px;height:21px;object-fit:contain;filter:drop-shadow(0 1px 2px #000)}
    .kf-tag{padding:3px 5px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.12);border-radius:5px;color:#fff;font-size:13px;white-space:nowrap}
    .kf-mark{display:inline-flex;align-items:center;justify-content:center;flex:0 0 22px;height:22px;font-size:19px;color:#91ddff;position:relative}
    .kf-mark.noscope:before{content:'';width:14px;height:14px;border:2px solid currentColor;border-radius:50%;background:linear-gradient(currentColor,currentColor) center/2px 6px no-repeat,linear-gradient(currentColor,currentColor) center/6px 2px no-repeat}
    .kf-mark.noscope:after{content:'';position:absolute;width:23px;height:2px;background:#ff728f;transform:rotate(-45deg);box-shadow:0 0 0 1px #141820}
    .kf-mark.turn{flex-basis:30px;font-size:13px;border:1px dashed #91ddff;border-radius:50%}
    .kf-mark.combo{color:#e4acff}.kf-chain{color:#ffd23f;border-color:#bd983d;background:rgba(255,210,63,.1)}
    .kf-logo{width:40px;height:40px;flex:0 0 40px;object-fit:contain;filter:drop-shadow(0 1px 2px #000);animation:kfLogo .45s ease-out both}
    @keyframes kfLogo{0%{transform:scale(.35) rotate(-20deg)}65%{transform:scale(1.12) rotate(7deg)}100%{transform:none}}
    @media(prefers-reduced-motion:reduce){.kf-row,.kf-logo{animation:none}}
    @media(max-width:700px){.kf-row{flex-wrap:wrap;justify-content:flex-end;max-width:calc(100vw - 16px)}.kf-logo{width:34px;height:34px;flex-basis:34px}.kf-mark{flex-basis:18px;height:18px}}
    @media (max-width:700px){#killfeed{right:8px;top:76px}.kf-row{gap:5px;padding:5px 7px}.kf-name{max-width:86px}.kf-icon{width:48px;height:22px}}
    /* On a phone the weapon icons and ammo live down the top-right, so the feed goes on the left, under the Loadout button. */
    body.touch-ui #killfeed{left:max(8px,env(safe-area-inset-left));right:auto;top:96px;align-items:flex-start;gap:4px;transform:scale(.88);transform-origin:0 0}
    body.touch-ui .kf-row{justify-content:flex-start;gap:5px;padding:4px 7px;min-height:28px;max-width:min(330px,calc(100vw - 60px))} body.touch-ui .kf-logo{width:20px;height:20px;flex-basis:20px}
    body.touch-ui .kf-name{max-width:84px}
    body.touch-ui .kf-icon{width:46px;height:20px}
    @media (orientation:landscape){body.touch-ui #killfeed{top:56px}}
  `;
  document.head.appendChild(st);
}

function ensureKillfeedBox() {
  ensureKillfeedStyles();
  let box = document.getElementById('killfeed');
  if (!box) {
    box = document.createElement('div');
    box.id = 'killfeed';
    box.setAttribute('aria-live', 'polite');
    document.body.appendChild(box);
  }
  return box;
}

function _killfeedWho(id) {
  if (id === myId) return { name: 'You', color: '#ffd23f' };
  const p = players[id], mine = players[myId];
  const ally = p && mine && p.team && p.team === mine.team;
  return { name: (p && p.name) || 'Bot', color: ally ? '#6bff8a' : '#ff6b6b' };
}
function _itemName(id) {
  const it = WEAPONS.find(w => w.id === id) || MELEE_ITEMS.find(w => w.id === id) || SUPPORT_ITEMS.find(w => w.id === id);
  return it ? it.name : '';
}
function pushKillfeed(targetId, killerId) {
  try {
    if (!targetId) return;
    const box = ensureKillfeedBox();
    const now = performance.now();
    if (box._last && box._last[0] === targetId && now - box._last[1] < 1500) return;   // the echo of a death already shown
    box._last = [targetId, now];
    const row = document.createElement('div');
    row.className = 'kf-row' + (killerId === myId || targetId === myId ? ' mine' : '');
    const part = (cls, text, color) => {
      const s = document.createElement('span'); s.className = cls; s.textContent = text;
      if (color) s.style.color = color; row.appendChild(s);
      return s;
    };
    const icon = (src, cls, title) => {
      const im = document.createElement('img'); im.className = cls; im.src = src; im.alt = title || ''; if (title) im.title = title; row.appendChild(im);
    };
    const tags = list => { for (const tag of cleanKillfeedTags(list)) {
      const [symbol, cls, label] = killfeedTagMark(tag);
      const el = part(cls ? 'kf-mark ' + cls : 'kf-tag', symbol);
      el.title = label; el.setAttribute('aria-label', label);
    } };
    const weaponBit = (wid, mine) => {
      wid = _KILLFEED_ICON_ALIAS[wid] || hitBy(wid) || wid;      // (a shell's splash is the gun's)
      const url = weaponIconURL(wid, mine);
      if (url) icon(url, WEAPONS.find(w => w.id === wid)?.type === 'Thrown' ? 'kf-icon in-colour' : 'kf-icon', _itemName(wid));      // (a pie or a cone is nothing but a blob in black)
      else part('kf-wpn', _itemName(wid) ? '[' + _itemName(wid) + ']' : '✖');
    };
    const v = _killfeedWho(targetId);
    const info = _killInfo[targetId];
    const known = info && now - info.t < 4000 && (info.killer === killerId || !killerId) ? info : null;
    const widKnown = known && known.weapon;
    const chain = killfeedChain(targetId, killerId, now);
    const gagWeapon = widKnown || (killerId === myId ? currentEquippedId() : (resolveBot(killerId)?.weaponId || players[killerId]?.weaponId));
    const gagInfo = known || (!killerId ? { cause: 'fall' } : {});
    const gagKind = killfeedGagKind(gagWeapon, gagInfo, killerId === targetId || (!killerId && !!widKnown));
    if (known && known.cause === 'hazard') {
      part('kf-name', v.name, v.color);
      part('kf-action', known.label || 'died');
    } else if ((known && known.cause === 'fall') || (!killerId && !widKnown)) {
      part('kf-name', v.name, v.color);
      part('kf-action', 'fell off');
      tags(((known && known.tags) || []).filter(t => t !== 'FELL'));
    } else if (!killerId || killerId === targetId) {
      part('kf-name', v.name, v.color);
      part('kf-action', v.name === 'You' ? 'eliminated yourself with' : 'eliminated themself with');
      if (widKnown) weaponBit(widKnown, targetId === myId);
      else part('kf-wpn', '☠');
      tags(known && known.tags);
      if (known && known.head) icon(_HEAD_ICON, 'kf-head', 'Headshot');
    } else {
      const k = _killfeedWho(killerId);
      const wid = widKnown || (killerId === myId ? currentEquippedId() : (resolveBot(killerId)?.weaponId || players[killerId]?.weaponId));
      part('kf-name', k.name, k.color);
      weaponBit(wid, killerId === myId);
      tags(known && known.tags);
      if (known && known.head) icon(_HEAD_ICON, 'kf-head', 'Headshot');
      part('kf-name', v.name, v.color);
    }
    if (chain > 1) { const el = part('kf-tag kf-chain', 'x' + chain); el.title = chain + ' eliminations, no more than 10 seconds apart'; }
    const logo = killfeedLogoURL(gagKind);
    if (logo) {
      if (gagKind === 'laser') row.classList.add('kf-laser');
      icon(logo, 'kf-logo kf-logo-' + gagKind, KILLFEED_LOGOS[gagKind]);
    }
    box.insertBefore(row, box.firstChild);
    while (box.children.length > KILLFEED_MAX) box.lastChild.remove();
    setTimeout(() => { row.classList.add('out'); setTimeout(() => row.remove(), 550); }, KILLFEED_MS);
  } catch (e) {}
}

// ═══ ✨ POLISH: reload progress, multi-kill banners, last-hit recap, a proper 3-2-1-GO, and buttons that react ═══════════════════════════════
// All of it is feedback and finish: none of it changes timing, damage or what a weapon does. (The countdown's GO! shows while the round is already live,
// at the same moment onDone ran before.) The styles live here, so the page needs no new markup.
(function injectPolishCss() {
  if (document.getElementById('polish-css')) return;
  const s = document.createElement('style'); s.id = 'polish-css';
  s.textContent = `
    .pol-rp { position: fixed; left: 50%; top: calc(50% + 70px); width: 84px; height: 4px; margin-left: -42px; background: rgba(255,255,255,0.2); border-radius: 2px; z-index: 90; pointer-events: none; opacity: 0; transition: opacity 0.12s; }
    .pol-rp.on { opacity: 1; }
    .pol-rp i { display: block; height: 100%; width: 0; background: #fff; border-radius: 2px; }
    .pol-rp.ready i { background: #7dff9a; box-shadow: 0 0 8px #7dff9a; }
    .pol-mk { position:fixed;left:50%;top:21%;transform:translateX(-50%);z-index:93;pointer-events:none;box-sizing:border-box;width:min(310px,84vw);display:grid;justify-items:center;text-align:center;color:var(--c);font-family:Arial,sans-serif;animation:polMk 2.2s ease-out both; }
    .pol-mk-mark { width:32px;height:27px;display:grid;place-items:center;background:var(--c);color:#14151b;clip-path:polygon(50% 0,100% 24%,93% 69%,50% 100%,7% 69%,0 24%);font-size:13px;font-weight:900; }
    .pol-mk[data-ace] .pol-mk-mark { clip-path:polygon(0 16%,26% 34%,50% 0,74% 34%,100% 16%,86% 80%,50% 100%,14% 80%); }
    .pol-mk-caption { box-sizing:border-box;display:grid;align-content:center;width:100%;min-height:58px;padding:5px 26px 8px;margin-top:2px;border-block:1px solid var(--c);background:linear-gradient(90deg,transparent,#111720 18% 82%,transparent); }
    .pol-mk b { font-size:25px;line-height:1.12;font-weight:900;text-shadow:0 2px 3px #000;overflow-wrap:anywhere; }
    .pol-mk small { color:#f0f1f5;font-size:14px;line-height:1.2;margin-top:3px; }
    @keyframes polMk { 0% { opacity:0;transform:translate(-50%,7px) scale(.94); } 9%,78% { opacity:1;transform:translateX(-50%); } 100% { opacity:0;transform:translate(-50%,-9px); } }
    #countdown-number.cd-go { color: #7dff9a; text-shadow: 0 0 70px #7dff9a, 2px 2px 0 #000; animation: cdGo 0.7s ease-out forwards; }
    @keyframes cdGo { 0% { transform: scale(0.5); opacity: 0; } 25% { transform: scale(1.3); opacity: 1; } 55% { transform: scale(1); opacity: 1; } 100% { transform: scale(1.1); opacity: 0; } }
    #ammo.low #ammo-count { animation: polAmmo 0.55s ease-out 1; display: inline-block; }
    @keyframes polAmmo { 0% { transform: scale(1.35); } 100% { transform: scale(1); } }
    @media (max-width:600px), (max-height:440px) { .pol-mk { top:17%; } .pol-mk b { font-size:19px; } .pol-mk-caption { min-height:45px; } }
    @media (orientation:portrait) { body.touch-ui .pol-mk { top:212px; } }      /* (under the kills and the messages) */
    @media (orientation:portrait) { body.touch-ui:has(.pol-mk) #easy-steps { visibility:hidden; } }      /* (the first steps are right there: they wait) */
    @media (hover: hover) {
      div[id$="-panel"] button, #mode-screen button, #shop-screen button, #match-over-screen button, #death-screen button, #loadout-screen button, #login-screen button, #waiting-screen button { transition: filter 0.12s ease, box-shadow 0.12s ease; }
      div[id$="-panel"] button:hover:not(:disabled), #mode-screen button:hover:not(:disabled), #shop-screen button:hover:not(:disabled), #match-over-screen button:hover:not(:disabled), #death-screen button:hover:not(:disabled), #loadout-screen button:hover:not(:disabled), #login-screen button:hover:not(:disabled), #waiting-screen button:hover:not(:disabled) { filter: brightness(1.2); box-shadow: 0 0 0 1px rgba(136,255,204,0.5), 0 0 12px rgba(136,255,204,0.22); }
      div[id$="-panel"] button:active:not(:disabled), #mode-screen button:active:not(:disabled), #shop-screen button:active:not(:disabled), #match-over-screen button:active:not(:disabled), #loadout-screen button:active:not(:disabled) { filter: brightness(0.9); }
      .skin-card { transition: filter 0.12s ease; } .skin-card:hover { filter: brightness(1.14); }
    }
    @media (prefers-reduced-motion: reduce) { .pol-mk { animation:none; } #countdown-number.cd-go, #ammo.low #ammo-count { animation-duration: 0.01s; } div[id$="-panel"] button { transition: none; } }`;
  document.head.appendChild(s);
})();
const _pol = { mkEl: null, mkTimer: 0, rp: null };
function _polBeep(f0, f1, dur, vol) {                                                  // a short synthetic blip (through the master volume like everything else)
  try {
    const c = getAudioCtx(); if (!c || c.state !== 'running') return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = 'triangle'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (e) {}
}
const _MK_TIERS = { 2: ['DOUBLE KILL', '#ffe66b'], 3: ['TRIPLE KILL', '#ffb347'], 4: ['QUAD KILL', '#ff7a59'], 5: ['PENTA KILL', '#ff4a8a'], 6: ['HEXA KILL', '#c06bff'] };
function clearKillBanner() {
  clearTimeout(_pol.mkTimer); _pol.mkEl?.remove(); _pol.mkEl = null;
}
function resetKillChain() {
  _killChainCount = 0; _killChainAt = 0;
  clearKillBanner();
}
function showKillBanner(count, ace, teamSize) {
  const [title, color] = ace ? ['ACE', '#fff0ae'] : _MK_TIERS[count] || ['UNSTOPPABLE', '#6be6ff'];
  clearKillBanner();
  const el = document.createElement('div'); el.className = 'pol-mk'; el.setAttribute('role', 'status'); el.style.setProperty('--c', color);
  if (ace) el.setAttribute('data-ace', '');
  el.innerHTML = '<div class="pol-mk-mark" aria-hidden="true"></div><div class="pol-mk-caption"><b></b><small></small></div>';
  el.querySelector('.pol-mk-mark').textContent = ace ? 'A' : count <= 99 ? String(count) : '+';
  const symbol = !ace && (count === 2 ? 'double' : count === 3 ? 'triple' : count >= 5 ? 'rampage' : null);
  if (symbol) el.querySelector('.pol-mk-mark').innerHTML = '<span class="ds-icon">' + PVP_DAMAGE_SYMBOLS.svg(symbol) + '</span>';
  el.querySelector('b').textContent = title;
  el.querySelector('small').textContent = ace ? teamSize + ' / ' + teamSize + ' OPPONENTS' : count + ' KILLS IN A ROW';
  document.body.appendChild(el); _pol.mkEl = el;
  _pol.mkTimer = setTimeout(clearKillBanner, 2200);
}
// ⏱ reload progress: a thin bar under the crosshair for every reload; it turns green for the last tenth. (A weapon with an active-reload marker shows that instead.)
function updateReloadProgress() {
  const st = _reloadSt, ar = document.getElementById('active-reload');
  const live = reloading && st && st.dur > 0 && !st.done && !isDead && (activeSlot === 'primary' || activeSlot === 'secondary') && !(ar && ar._shownBar);
  let el = _pol.rp;
  if (!live) { if (el && el._on) { el._on = false; el.classList.remove('on', 'ready'); } return; }
  if (!el) { el = document.createElement('div'); el.className = 'pol-rp'; el.innerHTML = '<i></i>'; document.body.appendChild(el); _pol.rp = el; }
  if (!el._on) { el._on = true; el.classList.add('on'); }
  const p = Math.max(0, Math.min(1, (Date.now() - st.start) / st.dur));
  el.firstChild.style.width = (p * 100).toFixed(1) + '%'; el.classList.toggle('ready', p > 0.9);
}
// 3, 2, 1, GO!
const _CD_COL = { 3: '#ffe66b', 2: '#ffb347', 1: '#ff7a59' };
function polishCountdownNumber(el, n) {
  const c = _CD_COL[n] || '#fff';
  el.style.color = c; el.style.textShadow = '0 0 60px ' + c + ', 2px 2px 0 #000';
  _polBeep(520, 520, 0.09, 0.07);
}
function polishCountdownGo(overlay, generation) {
  const num = document.getElementById('countdown-number'), lbl = document.getElementById('countdown-label');
  overlay.style.display = 'flex'; if (lbl) lbl.textContent = '';
  if (num && num.parentNode) { const n2 = document.createElement('div'); n2.id = 'countdown-number'; n2.className = 'cd-go'; n2.textContent = 'GO!'; num.parentNode.replaceChild(n2, num); }
  _polBeep(780, 1560, 0.22, 0.1);
  setTimeout(() => { if (countdownGeneration === generation) overlay.style.display = 'none'; }, 700);
}

// A death can reach us twice: played out here, then as the server's echo of it. Once is a death; twice would be two kills.
const _diedAt = new Map();
function diedJustNow(id) {
  const now = performance.now(), before = _diedAt.get(id);
  if (before !== undefined && now - before < 2500) return true;
  _diedAt.set(id, now); return false;
}
function onEntityDied(targetId, killerId) {
  if (match && !match.over && diedJustNow(targetId)) return;
  if (targetId===myId) resetFragWindup();
  ragdollDeath(targetId);
  if (!match || match.over) return;
  if (!(players[targetId]?.isBot && ZOMBIE_SKIN_IDS.includes(players[targetId].skin))) pushKillfeed(targetId, killerId);      // (the dead fall by the hundred)
  feelNoteKill(targetId, killerId);
  if (modeRules().own) { modeRules().kill?.(targetId, killerId); return; }
  if (killerId === myId && targetId !== myId) {
    confirmKill(targetId, players[targetId]?.name || resolveBot(targetId)?.name);
    contractsOnKill(targetId);
  }
  if (targetId === myId) { match.deaths++; contractsOnDeath(); }
  if (killerId && killerId !== targetId) matchScore[killerId] = (matchScore[killerId] || 0) + 1;
  if (targetId) matchDeaths[targetId] = (matchDeaths[targetId] || 0) + 1;
  if (match.tiebreaker) {
    // Whoever dies first loses the match
    if (targetId === myId) endMatch('enemy', 'TIEBREAKER — You fell first');
    else endMatch('ally', 'TIEBREAKER — You survived!');
    return;
  }
  modeRules().kill?.(targetId, killerId);
}

function updateMatchTimer(dt) {
  if (match && !match.over && (countdownActive || performance.now() < match.viewClearUntil)) keepViewClear(dt);
  if (!match || !match.active || match.over) return;
  const rules = modeRules();
  if (rules.own) return;
  rules.tick?.(dt);
  if (!match || match.over) return;
  if (match.cfg.timeLimit && !matchTimeUnlimited()) {
    match.timeLeft = Math.max(0, match.timeLeft - dt);
    if (!match.timeLeft && !(mpGuest() && mpTeamMatch())) { if (match.cfg.cup) endMatch(null, ''); else rules.timeUp?.(); if (!match || match.over) return; }      // (with teams of real players the host's clock decides)
  }
  updateMatchHUD();
}

function startTiebreaker() {
  if (match.tiebreaker != null) return;
  match.tiebreaker = false;
  showAnnouncement('TIEBREAKER', 'No respawn · whoever dies first loses', '#ffd700', 3200);
  inMatch(3300, () => {
    // You against the best of them, both on full health; the others leave the field.
    const score = b => match.ffaKills[b.id] || match.gunTier[b.id] || matchScore[b.id] || 0;
    const rival = gameBots.filter(b => b.team === 'enemy').sort((a, b) => score(b) - score(a))[0];
    match.tiebreaker = true;
    for (const bot of gameBots) if (bot !== rival) { bot.dead = true; if (remoteMeshes[bot.id]) remoteMeshes[bot.id].visible = false; }
    if (isDead) comeBack({ place: teamSpawn(24, 38) });
    if (rival) botUp(rival, rival.dead ? botSideSpawn(0, 1, 'enemy') : rival);
  });
}

function winningTeamMvp(winner, hostMvp) {
  const showcase = window.PVP_MATCH_MVP;
  if (!showcase || !winner || match.forfeit || !modeRules().teamMvp) return null;
  if (hostMvp !== undefined) return showcase.snapshot(hostMvp);
  const roster = new Map();
  for (const [id, p] of Object.entries(players)) {
    if (!p?.isBot || (p.matchId && p.matchId !== currentRoom)) continue;
    roster.set(id, { id, isBot: true, name: p.name, team: p.team, weaponId: p.weaponId });
  }
  for (const b of gameBots) roster.set(b.id, { id: b.id, isBot: true, name: players[b.id]?.name || b.name || 'Bot', team: b.team, weaponId: b.weaponId });
  for (const p of pvpMatch?.opponents || []) {
    const info = players[p.socketId];
    const rank = p.mvpRank === undefined && Number.isFinite(p.rating) ? window.PVP_RANK?.tierOf(p.rating).rank : p.mvpRank;
    roster.set(p.socketId, { id: p.socketId, name: info?.name || p.name, team: relTeam(p.team), weaponId: info?.weaponId, rank });
  }
  roster.set(myId, { id: myId, name: players[myId]?.name || currentUser?.username || 'You', team: 'ally', weaponId: heldItemId(),
    rank: pvpMatch?.mvpRank ?? matchMvpRank });
  return showcase.pick(roster.values(), winner, matchScore, matchDeaths);
}

function endMatch(winner, reason, hostMvp) {
  if (!match || match.over) return;
  if (match.cfg.cup) { window.PVP_CUP.gameOver(); return; }      // (one game of the Party Cup: its points, not the results)
  const mvp = winningTeamMvp(winner, hostMvp);
  const rules = modeRules(), scoreText = rules.score?.() || '';
  match.over   = true;
  match.active = false;
  discardLiveLoadout();
  syncLiveLoadoutButton();
  contractsOnMatchEnd(winner);          // a win streak, and the contracts that were waiting on this match
  // The host's result is everyone's (#48). Not when players leaving ended it — they say so themselves.
  if (mpHost() && mpTeamMatch() && !match.forfeit) mpSend({ t: 'end', winner: winner ? absTeam(winner) : null, reason: reason || '',
    scores: matchScore, deaths: matchDeaths, mvp });
  // An FFA win counts toward FFA Legend. Sent before leaveMatch, while the
  // server still knows which match this was; it checks the rest itself.
  if (match.type === 'ffa' && winner === 'ally') socket.emit('ffaWin');
  // 🌐 Hand our match back to the server. Nothing used to send this, so a
  // finished player stayed parked in a dead private match until they closed the
  // tab — invisible to the lobby, and still occupying a match nobody was in.
  if (!match.forfeit) window.PVP_RANKED?.report(winner === 'ally', winner == null);
  socket.emit('leaveMatch');
  cleanMatch();
  const isWin  = winner === 'ally';
  noteMatchEnd(winner);
  releasePointer(); // PLAY AGAIN / CHANGE MODE / BACK TO LOBBY need the cursor
  const el     = document.getElementById('match-over-screen');
  clearFeed();                                      // the fight's messages stop here (#29)
  const rewardRow = document.getElementById('match-over-reward');
  if (rewardRow) rewardRow.style.display = 'none';  // until this match's award lands
  window.PVP_MATCH_MVP?.render(el, mvp, { won: isWin, rankNames: window.PVP_RANK?.RANKS, badge: window.PVP_RANKED?.badge,
    weaponName: _itemName, weaponIcon: id => weaponIconURL(id, mvp?.id === myId) });
  document.getElementById('match-over-more').style.display = rules.noFight ? 'none' : '';      // (the best player, the rivals, a tip on fighting)
  if (!rules.noFight) showFunFact('match-over-more');
  renderMatchRivals();
  const title  = document.getElementById('match-over-title');
  title.textContent = rules.title?.(isWin) || (winner == null ? 'MATCH OVER' : isWin ? 'VICTORY' : 'DEFEAT');
  title.classList.toggle('good', isWin || title.textContent === 'NEW BEST!');
  document.getElementById('match-over-sub').textContent = reason || '';
  document.getElementById('match-over-score').textContent = scoreText;
  document.getElementById('match-over-stats').textContent =
    mvp?.id === myId || rules.noFight || rules.tallies ? '' : `${mvp ? 'Your stats: ' : ''}Kills ${Math.max(0, myKills - match.killsAtStart)}  ·  Deaths ${match.deaths}`;
  // Say what PLAY AGAIN will replay, so nobody has to guess.
  const modeId = currentModeId();
  document.getElementById('play-again-sub').textContent = modeId
    ? modeCardLabel(modeId) + (SELF_KIT_MODES.includes(modeId) || rules.dealt || rules.holds ? '' : ' · same loadout')
    : '';
  window.PVP_FRIENDS?.over();
  hideDeathCard();
  document.getElementById('waiting-screen').style.display = 'none';
  { const freezeMs = feelFinalFreeze(), owner = match;                         // the match's last elimination holds the picture for a beat before the results
    if (freezeMs) { el.style.display = 'none'; setTimeout(() => { if (match === owner && match.over) { el.style.display = 'flex'; feelVictoryConfetti(isWin); } }, freezeMs); }
    else { el.style.display = 'flex'; setTimeout(() => feelVictoryConfetti(isWin), 250); } }

  // ── 🍩 Award shop donuts ─────────────────────────────────────────────
  const playerKills = match.ffaKills?.[myId] ?? matchScore[myId] ?? 0;      // (this match's; players[myId].kills is everything since you came in)
  if (!match.forfeit) awardMatchCredits(playerKills, isWin, winner == null);   // see opponentLeft
  // 🧠 Match-memory: every comic-cast bot remembers whether THEIR team won, and
  // whether they were on your side or against you. (Ally bots win when you win.)
  const memBefore = loadCharMemory();
  for (const b of gameBots) {
    if (!b.charId) continue;
    const prev = memBefore[b.charId] || {};
    const r = matchRivals[b.charId] || {};
    recordCharMemory(b.charId, {
      wonLastMatch: b.team === winner, team: b.team, mode: match.type,
      name: players[b.id]?.name || prev.name,
      // Running record, so the lobby's duel picker can rank by 战绩 (#31)
      matches:       (prev.matches       || 0) + 1,
      wins:          (prev.wins          || 0) + (b.team === winner ? 1 : 0),
      theyKilledYou: (prev.theyKilledYou || 0) + (r.killedYou || 0),
      youKilledThem: (prev.youKilledThem || 0) + (r.youKilled || 0),
      lastKills:     matchScore[b.id]  || 0,
      lastDeaths:    matchDeaths[b.id] || 0,
    });
  }
  // Trials are one-match only — clear them so they re-cost next time.
  trialingThisMatch.clear();
  if (!match.forfeit && !rules.practice) noteLobbyStory('finished');
  // (the replay that used to play here is gone: the results screen is already up.) What it cleared on the way: queued respawn / loadout jobs, any death view, spectating.
  if (!match.forfeit && !rules.practice) {
    matchEpoch++; cancelAutoRespawn(); _pendingDeathJobs.clear(); _afterKillcam.length = 0;
    stopKillcam(); try { stopKillerView(); } catch (e) {} exitSpectator(); resetPlayerView(); stopSocialView();
  }
}

// ── The tally of a match ─────────────────────────────────────────────────────────────────────────────────────────────
// On match.stats: shots (a shotgun blast is its pellets), real hits, headshots, damage dealt and taken, kills, and all of it per weapon.
// When the match is over it is boiled down to one line; match-analysis.js (fetched then) keeps it and draws the report.
const MATCH_NO_ANALYSIS = new Set(['range', 'lobby', 'obby', 'wave_dash', 'builder']);
function newMatchStats() { return { shots: 0, hits: 0, heads: 0, damage: 0, taken: 0, kills: 0, byWeapon: {}, lastHp: null }; }
const _mw = (S, id) => S.byWeapon[id] || (S.byWeapon[id] = { shots: 0, hits: 0, heads: 0, damage: 0, kills: 0 });
function _matchStats() { return match && !match.over && match.stats && !MATCH_NO_ANALYSIS.has(match.type) ? match.stats : null; }
function matchNoteShot(weaponId, pellets = 1) {
  const S = _matchStats(); if (!S || !weaponId) return;
  const n = Math.max(1, Math.round(pellets)); S.shots += n; _mw(S, weaponId).shots += n;
}
function matchNoteHit(weaponId, damage, head) {
  const S = _matchStats(); if (!S || !weaponId || !(damage > 0)) return;
  S.hits++; S.damage += damage; const w = _mw(S, weaponId); w.hits++; w.damage += damage; if (head) { S.heads++; w.heads++; }
}
function matchNoteKill(weaponId) { const S = _matchStats(); if (!S) return; S.kills++; if (weaponId) _mw(S, weaponId).kills++; }
// Health coming off me is damage taken (a respawn or a heal never counts); sampled each frame.
function matchSampleHealth() {
  const S = _matchStats(); if (!S) return;
  const hp = players[myId] && Number.isFinite(players[myId].hp) ? players[myId].hp : null;
  if (hp != null && S.lastHp != null && hp < S.lastHp) S.taken += S.lastHp - hp;
  S.lastHp = hp;
}
// Is this match worth keeping? A few seconds of nothing, or a mode with nothing to aim at, is not.
function matchWorthKeeping(m) { return !!m && m.secs >= 15 && (m.shots >= 5 || m.hits >= 2); }
function matchSummary(winner) {
  const S = match.stats, secs = Math.max(1, Math.round((Date.now() - (match.startedAt || Date.now())) / 1000));
  const top = Object.entries(S.byWeapon).sort((a, b) => b[1].damage - a[1].damage || b[1].shots - a[1].shots).slice(0, 6).map(([id, w]) => [id, w.shots, w.hits, w.heads, Math.round(w.damage), w.kills]);
  return { t: Date.now(), mode: match.cfg?.starter ? 'first matches' : currentModeId() || match.type, map: activeMapName, secs, win: winner === 'ally' ? 1 : winner == null ? null : 0,
    shots: S.shots, hits: S.hits, heads: S.heads, damage: Math.round(S.damage), taken: Math.round(S.taken), kills: Math.max(S.kills, Math.max(0, myKills - (match.killsAtStart || 0))), deaths: match.deaths || 0,
    sens: Number(GAMEPLAY_SETTINGS.lookSens) || 1, fov: Math.round(baseFOV()), top };
}
function noteMatchEnd(winner) {
  const m = match?.stats && !MATCH_NO_ANALYSIS.has(match.type) && matchSummary(winner);
  if (matchWorthKeeping(m)) needPack('analysis').then(() => keepMatch(m), e => console.warn('[analysis]', e));
}

// (How a bot thinks: bot-brain.js; where it walks: bot-ways.js.)

// ── Per-frame character animation pass ──────────────────────────────────────
// Bots drop into a low slide pose while mid-slide; the crouch or slide of another real player
// is read off the height of their eyes (`move` puts it in players[id].y).
function animateCharacters(dt) {
  const bots = new Map(gameBots.map(b => [b.id, b]));
  for (const id in remoteMeshes) {
    const mesh = remoteMeshes[id];
    if (!mesh || !mesh.visible || !mesh._rig) continue;
    turnBody(mesh, dt);
    const step = limbTime(mesh, dt); if (!step) continue;
    let crouchTarget = 0;
    let slideTarget = 0;
    let jumpTarget = 0;
    // Where this character is LOOKING. Positive is down, matching the rig.
    let aimPitch = 0;
    let reloadT = -1;        // -1 = not reloading
    const b = bots.get(id);
    const hp=b?.hp??players[id]?.hp;
    if(Number.isFinite(hp)){
      if(hp<mesh._damageFlashHp&&!damagedCharacterFlashes.has(mesh))flashDamagedCharacter(mesh);
      mesh._damageFlashHp=hp;
    }
    if (!b) {
      const p = players[id];
      // The wire has carried rotX since the first commit and nothing has ever
      // drawn it, so every remote player stood bolt upright while shooting at a
      // roof. Camera pitch is negative looking down; the rig's is positive.
      if (p && typeof p.rotX === 'number') aimPitch = -p.rotX;
      const eyeY = typeof mesh._netEyeY === 'number' ? mesh._netEyeY : p && p.y;
      if (p && typeof eyeY === 'number') {
        const groundY = (typeof botGroundYAt === 'function') ? botGroundYAt(mesh.position.x, mesh.position.z, mesh.position.y || 0, 0.9, 2.4) : 0;
        const eyeAboveGround = eyeY - groundY;
        // 1.65 standing → 0.70 sliding. Use eye height above the local floor, not
        // raw world Y, so second floors do not make everyone look upright.
        crouchTarget = Math.max(0, Math.min(1, (1.65 - eyeAboveGround) / (1.65 - 0.70)));
        slideTarget = crouchTarget > 0.78 ? 1 : 0;
        jumpTarget = eyeAboveGround > 1.82 ? Math.max(0, Math.min(1, (eyeAboveGround - 1.82) / 0.55)) : 0;
      }
    } else {
      const now = window.PVP_BATTLE_SIM?.active?window.PVP_BATTLE_SIM.now:Date.now();
      const groundY = (typeof botGroundYAt === 'function') ? botGroundYAt(b.x || 0, b.z || 0, b.y || 0, 0.9, 2.4) : 0;
      if (b._slideUntil && now < b._slideUntil) {
        crouchTarget = 1; // 🛹 bot is sliding → low profile
        slideTarget = 1;
      }
      jumpTarget = (Math.abs((b.y || 0) - groundY) > 0.12 || Math.abs(b.yVel || 0) > 0.1) ? 1 : 0;
      if (b.reloadUntil && now < b.reloadUntil) {
        const from = b.reloadFrom || (b.reloadUntil - 2000);
        reloadT = Math.max(0, Math.min(1, (now - from) / Math.max(1, b.reloadUntil - from)));
      }
      // It looks up or down at whom it fights: at your eyes, at the chest of another bot. (Those with a mind of their own are after you.)
      const foe = b.think || b._looksAt?.isPlayer ? camera.position : b._looksAt && (b._looksAt.botRef || b._looksAt.humanRef);
      if (foe) {
        const flat = Math.hypot(foe.x - (b.x || 0), foe.z - (b.z || 0));
        if (flat < 60) aimPitch = -Math.atan2((foe.y || 0) + (b._looksAt?.botRef ? 1.35 : 0) - (b.y || 0) - 1.35, Math.max(0.5, flat));
      }
    }
    restoreEmotePose(mesh);
    if (b?.zombie) zombieClaw(mesh, b, Date.now());
    animateCharacterMesh(mesh, step, crouchTarget, slideTarget, jumpTarget, aimPitch, reloadT);
    if(b?._regularMelee){
      const a=b._regularMelee,t=Math.min(1,(Date.now()-a.start)/a.duration),swing=Math.sin(t*Math.PI);
      if(a.spin)mesh.rotation.y=(b.rotY||0)+Math.PI+t*Math.PI*2*a.spins;
      for(const arm of [mesh._rig.armR,mesh._rig.carry==='two'&&mesh._rig.armL])if(arm)arm.rotation.x-=a.guard?.8:swing*1.8;
      if(mesh._gun)mesh._gun.rotation.x=a.guard?-.7:-swing*1.2;
    }
    const p = players[id];
    const emote = EMOTES.find(e => e.id === p?.emote);
    if (!b && emote && Date.now() - p._emoteStarted < emote.duration) poseEmote(mesh, emote.id, (Date.now() - p._emoteStarted) / 1000);
  }
}

// 👑 Crown the match's top fragger ("the strongest person"). Admin meshes keep
// their crown regardless. Best-effort/local: each client crowns whoever it sees
// leading among the meshes it has. Throttled to ~3 Hz.
let _kingId = null, _kingTimer = 0;
function updateKingCrown(dt) {
  _kingTimer += dt;
  if (_kingTimer < 0.33) return;
  _kingTimer = 0;
  const bots = new Map(gameBots.map(b => [b.id, b]));
  let bestId = (myKills || 0) > 0 ? myId : null, bestK = myKills || 0;
  for (const id in remoteMeshes) {
    const k = bots.get(id)?.kills ?? players[id]?.kills ?? 0;
    if (k > bestK) { bestK = k; bestId = id; }
  }
  if (bestId === _kingId) return;
  // Un-crown the previous king (unless they're an admin — admins always wear it)
  if (_kingId && _kingId !== myId && remoteMeshes[_kingId] && !(players[_kingId] && players[_kingId].isAdmin)) {
    setMeshCrown(remoteMeshes[_kingId], false);
  }
  _kingId = bestId;
  if (_kingId && _kingId !== myId && remoteMeshes[_kingId]) setMeshCrown(remoteMeshes[_kingId], true);
}

// ── Every frame ────────────────────────────────────────────────────────────
// frame.js holds the table and does the steps. One loop for as long as the page is open, the lobby and every match: startLoop() a second time does
// nothing (two would run the game at twice its speed).
let lastTime = performance.now();
let loopStarted = false;
function startLoop() { if (loopStarted) return; loopStarted = true; loop(); }
function loop() {
  requestAnimationFrame(loop);
  const now = performance.now();
  if (_fpsCapMs) {                                                           // the FPS limit (🎛 PRESETS & DISPLAY): a time budget, so a 144 Hz screen under a 60 cap really gets 60
    if (now < _lastCapFrame - 0.5) return;
    _lastCapFrame = (now - _lastCapFrame > _fpsCapMs) ? now + _fpsCapMs : _lastCapFrame + _fpsCapMs;
  }
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  runFrame(dt, now, GAMEPLAY_SETTINGS.perfOverlay);
}

// The trigger held down: a gun that fires by itself, or bare fists. Asked every frame, because tryShoot() keeps each gun's own rate.
function updateAutoFire() {
  if (!shooting) return;
  if (activeSlot === 'melee') { if ((equippedMeleeItem()?.baseId || equippedMeleeItem()?.id) === 'fists') tryMelee(); return; }
  if ((activeSlot !== 'primary' && activeSlot !== 'secondary') || !currentWeapon.auto) return;
  tryShoot();
  if (currentWeapon.fireRate < frameGap) tryShoot();   // a gun quicker than the screen: the second round this frame owes you (it is refused if none is due)
}
// What a melee ability goes on doing while it lasts: the spin, the revved saw. (deflect, parry and the next heavy blow only wait for something to happen.)
function updateMeleeAbility(dt) {
  // One that you hold ends with the key, whatever else happens: the key comes up while the window is not looking, the saw goes back in the pocket, you die.
  if (meleeAbilityBuff?.hold && (isDead || activeSlot !== 'melee' || !(keys.KeyE || keys.KeyG || _touchAbilityDown))) releaseHeldAbility();
  const mab = meleeAbilityBuff;
  if (!mab) return;
  const now = Date.now(), item = MELEE_ITEMS[selectedMeleeIdx], model = activeSlot === 'melee' && meleeModels[selectedMeleeIdx];
  if (mab.endTime && now > mab.endTime) {
    if (mab.type === 'spin') for (const m of meleeModels) m.rotation.z = 0;
    if (mab.type === 'deflect' && model?._guardPose) model._park = { t0: performance.now() - 900, p: model.position.clone().sub(MELEE_REST_POS), r: model.rotation.clone() };      // (it was held across the view: it goes home softly)
    else if (mab.type === 'deflect' && model) { model.position.copy(MELEE_REST_POS); model.rotation.set(0, 0, 0); }
    meleeAbilityBuff = null;
    updateAbilityHUD();
  } else if (mab.type === 'spin') {
    if (model) model.rotation.z += 25 * dt;
    const yoyo = item?.id === 'yoyo';
    for (const foe of foesInReach(yoyo ? 3.5 : 5)) {
      if (now - (mab.lastSpinHits[foe.pid] || 0) < 100) continue;
      mab.lastSpinHits[foe.pid] = now;
      strikeFoe(foe, `spin_${myId}_${now}`, item?.id || 'screwdriver', yoyo ? 15 : 18);
    }
  } else if (mab.type === 'revup' && !isDead && activeSlot === 'melee' && item?.ability?.type === 'melee_revup') tryMelee();
}
// The Hatchet and the Tomahawk are back in your hand when the throw's cooldown has ended.
function updateThrownAxe() {
  if (!axeThrown || Date.now() - (abilityCDs[axeThrown.key] || 0) < axeThrown.cd) return;
  const back = axeThrown; axeThrown = null;
  if (activeSlot === 'melee' && selectedMeleeIdx === back.idx && meleeModels[back.idx]) meleeModels[back.idx].visible = true;
}
// Barrels that turn: the minigun's before it fires (held at speed by E), the others' while they do.
function updateBarrels(dt) {
  const model = weaponModels[currentWeaponIdx], gun = currentWeapon?.id;
  if (!model?._barrelCluster || !(shooting || (gun === 'minigun' && minigunBraced()))) return;
  const rate = model._spinRate || 10;
  model._barrelCluster.rotation.z += dt * (gun === 'minigun' ? 4 + rate * 1.8 * minigunWarmth() : gun === 'chain_gun' ? 1.5 + rate * chainGunSpin : rate);
}
// Whose eyes this frame is seen with.
let _viewCamera = camera;
function chooseView(dt) {
  _viewCamera = camera;
  if (!window.PVP_RAGDOLL?.controlling) _viewCamera = updatePlayerView(dt);
  else if (PLAYER_VIEW.actor) PLAYER_VIEW.actor.visible = false;
  _viewCamera = window.PVP_RAGDOLL?.viewCamera() || _viewCamera;
  if (SOCIAL_VIEW.mode) _viewCamera = SOCIAL_VIEW.camera;
  if (MISSILE_CAM.active) _viewCamera = MISSILE_CAM.camera;                   // riding a Javelin
}
// The picture. (While the theater is open theaterTick() draws, also where this loop is not running yet.)
function drawFrame() {
  if (THEATER.active) return;
  const hidden = _atRest || _viewCamera !== camera || pilotedVehicle?.type === 'gunship' || pilotedVehicle?.vv ? camera.children.filter(o => o.visible && !(o instanceof THREE.Light) && o !== KILLREPLAY.gun) : [];
  hidden.forEach(o => { o.visible = false; });
  if (_viewCamera === camera) { try { hidden.push(...(window.PVP_LOBBY_MENU?.beforeRender() || [])); } catch (e) { console.warn('[lobby fists]', e); } }
  try { window.PVP_SWAP_PORTALS?.renderViews(_viewCamera); } catch (e) {}    // what shows through the Swap Gun's portals
  try { window.PVP_CROWD?.beforeRender(_viewCamera); if (!match?.covered) renderer.render(scene, _viewCamera); }      // (covered: a mode draws over the whole page)
  finally { hidden.forEach(o => { o.visible = true; }); window.PVP_CROWD?.afterRender(); }
}

// The steps of the game itself, in their order. (Those of a mode, an event or a weapon in its own file stand there and name the step they come before.)
eachFrame('fps', (dt, now) => updateFPSCounter(now));
eachFrame('costs', (dt, now) => updatePerfOverlay(now));
eachFrame('smoke-blind', updateSmokeBlind);               // ahead of whatever may end the frame, so entering a finale or dying clears it
eachFrame('flashbang-blind', updateFlashBlind);
eachFrame('at-rest', () => atRest());
eachFrame('menu', dt => {                                 // against bots alone the match waits while the menu is open
  if (!inLiveMatch() || mpMatch() || countdownActive || !anyDialogOpen()) return;
  chooseView(0); drawFrame();
  return FRAME_OVER;
});
eachFrame('freeze', (dt, now) => {                        // the final kill: one more picture, without your gun, and that stays
  if (!_feelFreezeUntil || now >= _feelFreezeUntil) return;
  if (_feelFreezeDrawn) return FRAME_OVER;
  _feelFreezeDrawn = true;
});
// you
eachFrame('equipment-sway-reset', resetEquipmentSway);
eachFrame('movement', dt => {
  const { x, z } = camera.position;
  updateMovement(dt);
  weaponMovementSpeed = dt > 0 ? Math.hypot(camera.position.x - x, camera.position.z - z) / dt : 0;
});
eachFrame('player-vel', updatePlayerVel);                 // measured speed, read by applyBlastImpulse's blast surf
eachFrame('walk-lean', updateHeldWalkLean);
eachFrame('melee-strike', updateMeleeStrike); eachFrame('backstab', updateBackstab, 'melee-strike');            // a Frying Pan blow coming down
eachFrame('quick-melee', updateQuickMelee);               // and back to what you were holding
eachFrame('held-item', () => broadcastHeldWeapon());
eachFrame('auto-fire', updateAutoFire);
eachFrame('recoil', updateRecoil);                        // the muzzle settles back between shots
eachFrame('fire-shake', updateFireShake);
eachFrame('slam-shake', updateSlamShake);
eachFrame('view-kick', updateViewKick);
eachFrame('music', updateMusic);
eachFrame('realism-feedback', updateRealismFeedback);
eachFrame('status-reset', watchStatusReset);
// what flies and burns
eachFrame('hammer-sickle', updateHammerSickle);
eachFrame('wrap-sync', () => emitMyWrap());
eachFrame('dots', updateDots);                            // anything set alight keeps taking damage
eachFrame('bullets', updateBullets);
eachFrame('donut-trails', updateDonutMotionTrails);
eachFrame('scythe-afterimages', updateScytheGhosts);
eachFrame('specks', dt => { PVP_BLAST.tick(dt); window.PVP_WATER?.tick(dt); window.PVP_MELON?.tick(dt); window.PVP_NEGATIVE?.tick(dt); window.PVP_CLAWS?.tick(dt); PVP_SPECKS.tick(dt); });
// the others
eachFrame('bot-ai', dt => updateBotAI(dt));
eachFrame('remote-interp', updateRemoteInterp);
eachFrame('characters', dt => animateCharacters(dt));          // (finisher-packs.js adds to it)
eachFrame('team-arrows', updateTeamArrows);
eachFrame('king-crown', updateKingCrown);
eachFrame('burn-zones', updateBurnZones);
eachFrame('black-holes', updateBlackHoles);
eachFrame('deployed', dt => updateDeployed(dt));          // mines, turrets, decoys (deployables.js)
eachFrame('called in', updateCalledIn);                   // strikes, drones, the nano shield
eachFrame('gunslinger-lock', updateGunslingerLock);
eachFrame('taser-wire', updateTaserWire);
eachFrame('javelins', updateJavelins);
eachFrame('chain-gun-spin', updateChainGunSpin);
eachFrame('bee-swarms', updateBeeSwarms);
// the place
eachFrame('map-mechanics', updateMapMechanics);           // lightning, lasers, belts, wind, lava
eachFrame('map-gimmicks', updateMapGimmicks);             // jump pads, low gravity, ice
eachFrame('bot-speech', updateBotSpeech);
eachFrame('weapon-skin-fx', updateWeaponSkinFX);
eachFrame('aim-assist', updateAimAssist);
eachFrame('lobby-interactions', () => { if (inLobby) updateLobbyInteractions(); });
eachFrame('interact-button', syncInteractButton);         // also outside the lobby, so that DUEL goes when you leave it
eachFrame('ability-button', syncAbilityButton);
eachFrame('support-recharge', () => { if (activeSlot === 'support' && SUPPORT_ITEMS[selectedSupportIdx]?.recharge) updateWeaponHUD(); });
eachFrame('lobby-tag', syncLobbyTag);
eachFrame('edge-warning', syncEdgeWarning);
eachFrame('phasevision', updatePhaseVision);
eachFrame('uav', updateUAV);
eachFrame('wrap-anim', updateWrapScroll);
eachFrame('atmosphere', dt => updateAtmosphere(dt));      // wind, weather in the air, the sky, the sound of the place
eachFrame('killcam-sample', (dt, now) => killcamSample(now));
eachFrame('replay-sample', (dt, now) => replaySample(now));
eachFrame('match-stats', matchSampleHealth);
eachFrame('bait', (dt, now) => updateBait(now));
eachFrame('killcam', (dt, now) => updateKillcam(now));
eachFrame('vehicle-piloting', updateVehiclePiloting);
eachFrame('remote-gunships', updateRemoteGunships);
// what you hold
eachFrame('shock', updateShock);                          // a shocked crosshair jitters
eachFrame('mosquito', updateMosquito);
eachFrame('volt', updateVolt);
eachFrame('equip-anim', updateEquipAnim);
eachFrame('legend-fire', updateLegendFire);
eachFrame('reload-fx', updateSkinReloadFx);
eachFrame('skin-ambient', updateSkinAmbient);
eachFrame('cylinders', updateCylinders);
eachFrame('switchblade-hud', updateSwitchbladeHUD);
eachFrame('spectator-camera', updateSpectatorCamera);     // follow teammates while down
eachFrame('killer-view', updateKillerView);               // or, first of all, whoever just got you
eachFrame('view-sync', () => emitMyView());
eachFrame('spectator-hud', () => { if (spectatorState) updateSpectatorHUD(); });
eachFrame('melee-ability', updateMeleeAbility);
eachFrame('thrown-axe', updateThrownAxe);
eachFrame('match', updateMatchTimer);
eachFrame('grenades', updateGrenades);
eachFrame('grenade-preview', updateGrenadePreview);
eachFrame('blink-pearls', updateBlinkPearls);
eachFrame('satchels', updateSatchels);
eachFrame('grenade-windup', updateGrenadeWindup);
eachFrame('use-anim', updateUseAnim);
eachFrame('item-inspect', () => updateItemInspect());
eachFrame('ability-buff', updateAbilityBuff);
eachFrame('bat-crowd', updateBatCrowdClear);
eachFrame('melee-slam', updateMeleeSlam);
eachFrame('melee-dash', updateMeleeDash);
eachFrame('melee-combo', updateMeleeCombo);
eachFrame('scythe-dash', updateScytheDash);
eachFrame('chainsaw', updateChainsawFuel);
eachFrame('auto-lunge', updateAutoLunge);
eachFrame('fan-fire', updatePendingFanFire);
eachFrame('ability-hud', () => updateAbilityHUD());
eachFrame('fist-strike', updateFistStrike);
eachFrame('melee-swing', updateMeleeSwing);
eachFrame('chain-maul', updateChainMaulSwing);
eachFrame('melee-grip', () => updateMeleeGripPose());
eachFrame('equipment-sway', () => updateEquipmentSway());
eachFrame('tall-hands', drawTallHands);
eachFrame('enemy-footsteps', updateEnemyFootsteps);
eachFrame('muzzle-fx', updateMuzzleFx);
eachFrame('equip-bar', () => updateEquipBar());
eachFrame('akimbo-hands', updateAkimboHands);
eachFrame('free-hand', dt => updateFreeHand(dt));
eachFrame('bow-draw', updateBowDraw);
eachFrame('action-wind', updateActionWind);
eachFrame('weapon-selector', () => updateWeaponSelector());
eachFrame('trash-can', updateTrashcanProximity);
eachFrame('damage-numbers', updateDamageNumbers);
eachFrame('scope', (dt, now) => syncScopeState(now));
eachFrame('world-tells', (dt, now) => updateWorldTells(now));
eachFrame('damage-directions', (dt, now) => updateDamageDirections(now));
eachFrame('barrels', updateBarrels);
// and the picture
eachFrame('social-camera', updateSocialView);
eachFrame('view', chooseView);
eachFrame('draw', drawFrame);
eachFrame('programs', keepPrograms);                      // (map-loader.js)

