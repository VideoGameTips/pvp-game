// ▶ The short way in. PLAY on the first screen starts a match against bots at once, with a kit that is ready: no lobby, no vote.
// Somebody's first matches are smaller and gentler (game-sets.js says how), five controls are all they need, any other key is
// named on the screen when it is of use, a few times, and then no more. After that PLAY is the normal match with your own kit.
// Here too: the mouse wheel changes the weapon and the right button aims.
//
// What is remembered (localStorage 'pvp_easy'): matches played and won this way, the kit you chose, how often a key was named.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), icon = window.PVP_ICON, SETS = window.PVP_SETS;
  let QUICK = SETS.groups[0].quick, STARTER = QUICK.starter;      // what PLAY starts: it belongs to the group that is open on the mode screen
  const LISTS = { p: () => WEAPONS, s: () => WEAPONS, m: () => MELEE_ITEMS, u: () => SUPPORT_ITEMS };
  const KEY = 'pvp_easy';
  let mine = { games: 0, wins: 0, kit: null, named: {} }, known = false;
  try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved && typeof saved === 'object') { mine = { ...mine, ...saved }; known = true; } } catch (e) {}
  const save = () => { known = true; try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) {} };

  // ── Who is new here ──
  function played() {                                     // somebody who has played before this file existed, or on another computer
    const s = window.PVP_PLAYER_RECORD?.snapshot;
    return !!currentUser?.isAdmin || (currentUser?.xp || 0) > 0 || (s?.wins || 0) + (s?.losses || 0) > 0;
  }
  function meet() {
    if (known) return;
    if (played()) mine.games = 99;
    else { GAMEPLAY_SETTINGS.autoReload = true; saveGameplaySettings(); }       // an empty gun reloads by itself (⚙ has the switch)
    save();
  }
  const isNew = () => !!STARTER && mine.games < STARTER.matches;

  // ── Kits ──
  const usable = (item, slot) => !!item && !item.archived && !item.skinOnly && !item.modeOnly && !item.ddayOnly && isOwned(item.id)
    && (slot !== 'p' || item.slot !== 'secondary') && (slot !== 's' || item.slot === 'secondary');
  // { p, s, m, u } as ids → as places in the lists, or null when something of it is not yours (any more)
  function places(kit) {
    const at = {};
    for (const slot in LISTS) { const list = LISTS[slot](), i = list.findIndex(x => x.id === kit?.[slot]); if (!usable(list[i], slot)) return null; at[slot] = i; }
    return at;
  }
  function readyKit(k) {                                  // a line of the table → ids, or null
    const kit = {};
    for (const slot in LISTS) { const id = k[slot].find(id => usable(LISTS[slot]().find(x => x.id === id), slot)); if (!id) return null; kit[slot] = id; }
    return kit;
  }
  const same = (a, b) => !!a && !!b && ['p', 's', 'm', 'u'].every(slot => a[slot] === b[slot]);
  const readyKits = () => SETS.kits.map(k => ({ ...k, kit: readyKit(k) })).filter(k => k.kit);
  const chosen = () => places(mine.kit) ? mine.kit : readyKits()[0].kit;
  function hold(kit) { const at = places(kit); if (at) ({ p: selectedPrimaryIdx, s: selectedSecondaryIdx, m: selectedMeleeIdx, u: selectedSupportIdx } = at); }
  function holdMine() { hold(chosen()); sanitizeLoadoutSlots(); resetCombatResources(); activeSlot = 'primary'; equipActiveSlot(); warmKit(); }      // your kit in your hands, loaded
  function keepHeld() {                                   // what you hold now is your kit from now on
    if (!loadoutReady()) return;
    const kit = { p: WEAPONS[selectedPrimaryIdx].id, s: WEAPONS[selectedSecondaryIdx].id, m: MELEE_ITEMS[selectedMeleeIdx].id, u: SUPPORT_ITEMS[selectedSupportIdx].id };
    if (places(kit) && !same(kit, mine.kit)) { mine.kit = kit; save(); }
  }
  const kitName = () => { const kit = chosen(); return readyKits().find(k => same(k.kit, kit))?.name || 'YOUR OWN'; };

  // ── Starting ──
  // The mode itself with a few numbers changed. `of` says which mode it is (currentModeId), so everything that asks gets an answer.
  function config() {
    const base = GAME_MODE_CONFIGS[QUICK.mode], cfg = { ...base, of: QUICK.mode, quick: true };
    if (isNew()) { const { matches, difficulty, ...numbers } = STARTER; Object.assign(cfg, numbers, { starter: true }); }
    return cfg;
  }
  const label = cfg => cfg.starter ? `${I18N.t('FIRST MATCHES')} · ${cfg.allies + 1}v${cfg.enemies}` : SETS.label(cfg.of);
  let lastMap = '', nextMap = '';
  const myMaps = cfg => (cfg.starter ? QUICK.starterMaps : mapPoolForMode(QUICK.mode)).filter(m => MAP_GROUPS[m]);
  function drawNext() {                                   // the map of the next PLAY, not the one before
    const maps = myMaps(config()), fresh = maps.filter(m => m !== lastMap), from = fresh.length ? fresh : maps;
    nextMap = from[Math.floor(Math.random() * from.length)] || 'auto';
    getReady();
  }
  // Everything PLAY needs, ahead of time: its files, and as long as nobody plays the map as well. Not the big maps, for somebody who only looks at their
  // picture in the menu: built, they are 100 MB.
  function getReady() {
    const map = ownMapOf(config()) || nextMap, packs = [QUICK.first, modePack(QUICK.mode), SETS.isParty(QUICK.mode) && 'party', WAR_MAPS.has(map) && 'war'].filter(name => PACKS[name]);
    packs.reduce((before, name) => before.then(() => needPack(name)), Promise.resolve()).then(() => { if (map !== 'auto') (SETS.groups.length > 1 && HILL_MAPS.has(map) ? fetchSoon : buildSoon)(map); }, () => {});      // (when the line is down, PLAY asks again and says so)
  }
  // Another group of the menu is open. Its map and files are not fetched for somebody who only looks through the pictures.
  let lookedAt = 0;
  function turnTo(id) {
    const { quick } = SETS.groups.find(g => g.id === id);
    if (quick === QUICK) return;
    QUICK = quick; STARTER = quick.starter; nextMap = ''; paint();
    clearTimeout(lookedAt); lookedAt = setTimeout(prepare, 900);
  }
  // Every match starts with the loadout screen: you pick (or keep) your weapons, press READY, and only then does it begin (confirmLoadout in start.js
  // calls playChosen). PLAY, PLAY AGAIN and a room's "play against bots" all come through here.
  function play() {
    if (QUICK.first) { selectMode(QUICK.first); return; }
    if (!gunsReady()) { withGuns(play); return; }                                   // (looks.js: they are a moment behind the page)
    if (match || gameStarted || inLobby) teardownMatchWorld();
    closeOtherDialogs();
    for (const id of ['overlay', 'mode-screen', 'kits-panel', 'shop-screen']) { const el = $(id); if (el) el.style.display = 'none'; }
    selectedModeConfig = config(); hold(chosen());
    showLoadoutScreen('own');
  }
  function playChosen() {
    if (QUICK.first) { selectMode(QUICK.first); return; }
    if (!gunsReady()) { withGuns(playChosen); return; }
    if (match || gameStarted || inLobby) teardownMatchWorld();
    closeOtherDialogs();
    for (const id of ['overlay', 'mode-screen', 'loadout-screen', 'shop-screen']) { const el = $(id); if (el) el.style.display = 'none'; }
    const cfg = selectedModeConfig = config();
    applyJumpTuning(false);
    pvpMatch = null;
    if (!myMaps(cfg).includes(nextMap)) drawNext();                                 // (the first matches are over: other maps now)
    selectedMap = lastMap = nextMap;
    holdMine();
    startOnMap(() => {
      gameStarted = true;
      const picked = selectedDifficulty;
      if (cfg.starter) selectedDifficulty = STARTER.difficulty;                     // (the bots keep what they are made with)
      try { spawnGameBots(); } finally { selectedDifficulty = picked; }
      requestPointerLockSafe();
      startLoop();
      showFloatingSettingsButton(true);
      drawNext();
    });
  }

  // Where the first screen leads to. window.PVP_WANT is what was pressed there (sushi-login.js); nothing: the lobby.
  function arrive() {
    const [want, group] = (window.PVP_WANT || '').split(':'); window.PVP_WANT = null;      // 'modes:big': that group of the menu
    meet(); paint();
    const code = window.PVP_INVITED; window.PVP_INVITED = null;
    if (want === 'friends' || code) { openModeMenu(); withPack('friends', () => PVP_FRIENDS.enter(code)); return true; }
    if (!want) return false;
    if (want === 'play') play();
    else { if (group) showModeGroup(group); openModeMenu(); if (want === 'kits') openKits(); else if (want === 'shop') openShop(); }
    return true;
  }
  function paint() {                                      // the row on top of the mode screen
    const cfg = config(), sub = $('quick-play-sub'), name = $('kit-btn-name');
    if (sub) sub.textContent = cfg.starter ? 'You and 3 teammates against 3 bots' : QUICK.first ? SETS.modes[QUICK.first][1] : `${SETS.label(QUICK.mode)} against bots`;
    $('quick-play').querySelector('b').textContent = QUICK.first ? SETS.label(QUICK.first) : 'PLAY';
    if (name) name.textContent = kitName();
  }

  // ── Weapons: the ready kits, then "build your own" ──
  let kitsDone = null;                                    // (opened from a room of friends: what comes after it, instead of PLAY)
  function openKits(done = null) {
    kitsDone = done;
    let panel = $('kits-panel');
    if (!panel) {
      panel = document.createElement('section'); panel.id = 'kits-panel'; panel.className = 'win'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'WEAPONS');
      document.body.appendChild(panel);
      panel.addEventListener('click', e => {
        const card = e.target.closest('[data-kit]'), act = e.target.closest('[data-do]')?.dataset.do;
        if (card) { mine.kit = readyKits()[+card.dataset.kit].kit; save(); draw(); paint(); }
        else if (act === 'close' || act === 'play' && kitsDone) { panel.style.display = 'none'; kitsDone?.(); }
        else if (act === 'play') play();
        else if (act === 'own') { panel.style.display = 'none'; selectedModeConfig = config(); hold(chosen()); showLoadoutScreen('own'); }
      });
    }
    const draw = () => {
      const now = chosen(), kits = readyKits(), own = !kits.some(k => same(k.kit, now));
      const thing = (slot, id) => { const item = LISTS[slot]().find(x => x.id === id), url = weaponIconURL(id, true, true); return `<li>${url ? `<img src="${url}" alt="">` : ''}<span>${escHtml(item.name)}</span></li>`; };
      const things = kit => `<ul>${Object.keys(LISTS).map(slot => thing(slot, kit[slot])).join('')}</ul>`;
      panel.innerHTML = `<header class="win-head"><h2>WEAPONS</h2><button type="button" class="win-x" id="kits-close" data-do="close" aria-label="Close">${icon('close')}</button></header>
        <div class="kit-cards">${kits.map((k, i) => `<button type="button" class="kit-card" data-kit="${i}" aria-pressed="${same(k.kit, now)}"><b>${icon(k.icon)}<span>${k.name}</span></b><small>${k.about}</small>${things(k.kit)}</button>`).join('')}
        ${own ? `<div class="kit-card" aria-current="true"><b>${icon('pack')}<span>YOUR OWN</span></b><small>What you chose yourself</small>${things(now)}</div>` : ''}</div>
        <footer class="win-foot"><button type="button" class="btn main" data-do="play">${icon(kitsDone ? 'check' : 'play')}<span>${kitsDone ? 'OK' : 'PLAY'}</span></button><button type="button" class="btn" data-do="own">${icon('settings')}<span>Build your own</span></button></footer>`;
    };
    closeOtherDialogs('kits-panel');
    draw(); panel.style.display = 'flex';
    if (!havePack('guns')) whenLooks('guns', draw);
  }

  // ── The end of a match ──
  // Won: say so. Lost: one thing to do better, the one this match shows most.
  function advice(m) {
    const s = m.stats || {}, touch = isTouchUI();
    if ((s.shots || 0) < 40) return touch ? 'Hold FIRE: the rifle keeps shooting as long as you do.' : 'Hold the left button: the rifle keeps shooting as long as you do.';
    if (m.deaths >= 6) return 'Stay near your team, the ones with a blue arrow. Together you win more fights.';
    if (s.hits / s.shots < 0.2) return touch ? 'Press ADS before you shoot: it is easier to hit.' : 'Hold the right button to aim before you shoot: it is easier to hit.';
    return 'Hurt? Get behind a wall first, then fight on.';
  }
  function over(m, won, draw) {
    const line = $('match-over-easy'); if (line) line.textContent = '';
    if (!m?.cfg?.quick) return;
    getReady();                                           // (while you look at the results)
    if (m.cfg.starter) {
      mine.games++; if (won) mine.wins++; save();
      const last = mine.games >= STARTER.matches;
      if (line) line.textContent = last ? 'You know how it works now. From here on it is 5 against 5.' : won ? (mine.wins === 1 ? 'Your first win!' : 'Won again. You are getting good at this.') : draw ? '' : advice(m);
      $('play-again-sub').textContent = label(config()) + ' · same loadout';      // (what the next one is, now that this one counts)
    }
  }

  // ── The hints in a match ──
  const bar = document.createElement('div'); bar.id = 'easy-hud'; bar.innerHTML = '<div id="easy-steps" hidden></div><div id="easy-hint" hidden></div>'; document.body.appendChild(bar);
  const rest = document.createElement('div'); rest.id = 'resume-hint'; rest.hidden = true; rest.textContent = 'Click the picture to play on'; document.body.appendChild(rest);
  const steps = $('easy-steps'), hint = $('easy-hint');
  const STEPS = {
    mouse: [
      ['walk', () => ['forward', 'left', 'back', 'right'].map(a => keyLabel(keyBoundTo(a))).join(' '), 'Walk', () => keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD],
      ['jump', () => I18N.t(keyLabel(keyBoundTo('jump'))), 'Jump', () => keys.Space],
      ['shoot', () => icon('mouseleft'), 'Shoot', () => shooting],
      ['aim', () => icon('mouseright'), 'Aim', () => isADS],
      ['swap', () => icon('mousewheel'), 'Next weapon', now => now.slot !== activeSlot],
    ],
    touch: [
      ['walk', () => icon('hand'), 'Left thumb: walk', now => now.moved > 3], ['look', () => icon('hand'), 'Right thumb: look around', now => Math.abs(euler.y - now.turn) > 0.6], ['shoot', () => icon('target'), 'Red button: shoot', () => shooting],
    ],
  };
  let now = null;                                         // of this match: what has been done, where you stood
  function begin() { now = { owner: match, done: {}, slot: activeSlot, turn: euler.y, moved: 0, at: camera.position.clone(), since: performance.now(), hintAt: 0, hint: '', left: 0, said: {} }; steps.hidden = hint.hidden = true; }
  function drawSteps() {
    const list = STEPS[isTouchUI() ? 'touch' : 'mouse'];
    steps.innerHTML = list.map(([id, key, words]) => `<span class="${now.done[id] ? 'done' : ''}"><kbd data-no-i18n>${now.done[id] ? icon('check') : key()}</kbd><em>${words}</em></span>`).join('');
  }
  // A key is named where it helps, once in a match and in three matches at most; using it counts as knowing it.
  const HINTS = [
    ['reload', 'reload', 'Reload', () => !GAMEPLAY_SETTINGS.autoReload && !reloading && ['primary', 'secondary'].includes(activeSlot) && !currentWeapon.noReload && weaponAmmo[currentWeaponIdx]?.reserve > 0 && weaponAmmo[currentWeaponIdx].ammo <= currentWeapon.mag * .3, () => reloading],
    ['heal', 'slot4', 'Medkit: heals you', () => slotOpen('support') && SUPPORT_ITEMS[selectedSupportIdx]?.id === 'medkit' && activeSlot !== 'support' && supportUses[selectedSupportIdx] > 0 && (players[myId]?.hp ?? 300) < matchMaxHp() * .5 && !((supportRechargeUntil.medkit || 0) > Date.now()), () => activeSlot === 'support'],
    ['throw', 'slot4', 'Grenade: hold the button, let go to throw', () => slotOpen('support') && SUPPORT_ITEMS[selectedSupportIdx]?.id === 'frag' && activeSlot !== 'support' && supportUses[selectedSupportIdx] > 0 && performance.now() - now.since > 20_000 && near(6, 26), () => activeSlot === 'support'],
    ['melee', 'melee', 'Hit them', () => slotOpen('melee') && activeSlot !== 'melee' && near(0, 3), () => activeSlot === 'melee'],
    ['loadout', '', 'Change your weapons', () => liveLoadoutAllowed() && match.deaths >= 2 && performance.now() - now.since > 45_000, () => isLoadoutOpen()],
  ];
  const near = (from, to) => gameBots.some(b => { if (b.dead || b.team === 'ally') return false; const d = Math.hypot(b.x - camera.position.x, b.z - camera.position.z); return d >= from && d <= to && hasLineOfSight(camera.position.x, camera.position.z, b.x, b.z); });
  function hints(t) {
    if (now.hint) {
      const [id, , , , used] = HINTS.find(h => h[0] === now.hint);
      if (used()) { mine.named[id] = 3; save(); } else if (t < now.left) return;
      now.hint = ''; hint.hidden = true; now.hintAt = t + 9000;
      return;
    }
    if (t < now.hintAt) return;
    const h = HINTS.find(([id, , , when]) => !now.said[id] && (mine.named[id] || 0) < 3 && when());
    if (!h) return;
    now.hint = h[0]; now.left = t + 5000; now.said[h[0]] = true; mine.named[h[0]] = (mine.named[h[0]] || 0) + 1; save();
    hint.innerHTML = `<kbd data-no-i18n>${h[1] ? keyLabel(keyBoundTo(h[1])) : 'L'}</kbd><em>${h[2]}</em>`; hint.hidden = false;
  }
  const busy = () => isLoadoutOpen() || anyDialogOpen() || commsMenuOpen || !!pilotedVehicle || !!spectatorState || !!SOCIAL_VIEW.mode || KILLCAM.active;
  function tick() {
    const live = inLiveMatch() && match.active && !isDead, free = live && !busy();
    // The mouse is loose in the middle of a match: say how to go on. (Not over a window, and never on a touch screen.)
    const loose = free && !modeRules().noFight && !isTouchUI() && !pointerLocked && !window.PVP_BATTLE_SIM?.active && !adminMapBuilderOpen && $('vchat-box')?.style.display !== 'block' && !document.querySelector('.ui-dialog-wrap, dialog[open]');
    if (rest.hidden === loose) rest.hidden = !loose;
    if (!inLiveMatch()) { if (now) { now = null; steps.hidden = hint.hidden = true; } return; }
    if (now?.owner !== match) { begin(); if (['race', 'ffa', 'elim'].includes(match.type) && !fixedKitModeActive()) keepHeld(); }
    if (!free || countdownActive) { if (!hint.hidden) hint.hidden = true; now.hint = ''; if (!live && !steps.hidden) steps.hidden = true; return; }
    const t = performance.now();
    if (match.cfg.starter && mine.games < 2 && !now.finished) {
      const list = STEPS[isTouchUI() ? 'touch' : 'mouse']; let changed = steps.hidden;
      now.moved = Math.hypot(camera.position.x - now.at.x, camera.position.z - now.at.z);
      for (const [id, , , did] of list) if (!now.done[id] && did(now)) { now.done[id] = true; changed = true; }
      if (changed) { steps.hidden = false; drawSteps(); }
      if (list.every(([id]) => now.done[id]) || t - now.since > 75_000) { now.finished = true; setTimeout(() => { steps.hidden = true; }, 1200); }
      return;                                            // one thing at a time
    }
    if (!isTouchUI() && mine.games < 12) hints(t);
  }
  setInterval(() => { try { tick(); } catch (e) { console.warn('[easy]', e); } }, 150);

  // ── The wheel and the right button ──
  // Both press the key that does it already, whatever key that is (⚙ Controls), so every weapon and every mode answers as it does to the key.
  const press = (action, type) => { const code = keyBoundTo(action); if (code && code !== 'Unbound') document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true })); };
  const ready = () => gameStarted && !inLobby && !isDead && pointerLocked && !busy() && !window.PVP_BATTLE_SIM?.active && !window.PVP_AIMLAB && !adminMapBuilderOpen;
  let turnedAt = 0;
  addEventListener('wheel', e => {
    if (!ready() || Math.abs(e.deltaY) < 3) return;
    const t = performance.now(); if (t - turnedAt < 140) return;
    turnedAt = t;
    const dice = rngKit();                               // (Dice Fight: two things, the other one of them)
    if (dice) { const other = 'slot' + (2 - dice.hand); press(other, 'keydown'); press(other, 'keyup'); return; }
    const from = activeSlot, way = e.deltaY > 0 ? 1 : 3;
    for (let i = HELD_SLOTS.indexOf(from), tries = 0; tries < 3 && activeSlot === from; tries++) { i = (i + way) % 4; press('slot' + (i + 1), 'keydown'); press('slot' + (i + 1), 'keyup'); }
  }, { passive: true });
  let held = null;                                       // the right button: hold it to aim for as long as you hold, tap it to stay aiming
  addEventListener('mousedown', e => {
    if (e.button !== 2 || !ready() || activeSlot === 'primary' && ['harpoon_gun', 'hellfire'].includes(currentWeapon?.id)) return;      // (theirs is in game.js)
    held = { at: performance.now(), aimed: isADS }; press('ability', 'keydown');
  });
  addEventListener('mouseup', e => {
    if (e.button !== 2 || !held) return;
    const { at, aimed } = held; held = null; press('ability', 'keyup');
    if (isADS && !aimed && performance.now() - at > 250) setADS(false);
  });

  bindTap($('quick-play'), play);
  LOOKS.skins.wait.push(() => { if (!nextMap) drawNext(); });      // (after the first screen, the weapons and the clothes)
  $('kit-btn')?.addEventListener('click', () => openKits());
  // For what begins with QUICK.first and starts its matches itself: the map that is ready, and one more for the next time.
  const takeMap = () => { const id = nextMap; nextMap = ''; return id; }, prepare = () => { if (!nextMap) drawNext(); };
  window.PVP_EASY = { takeMap, prepare, turnTo, label, arrive, play, playChosen, over, openKits, paint, keepHeld, holdMine, get newcomer() { return isNew(); } };
})();
