// ── Input ──────────────────────────────────────────────────────────────────
// ═════════════════════════════════════════════════════════════════════════════
// 🎮 CUSTOM CONTROLS + 🎯 CUSTOM CROSSHAIR  (⚙ Settings → Controls / Crosshair)
//
// Controls: the game reads dozens of hard-coded e.code / keys['KeyX'] checks. Rather
// than rewrite them, a capture listener on window translates the key you PRESS into
// the default key of the action you bound it to, before any other listener sees the
// event. Bind Reload to G and pressing G reaches the game as KeyR; R itself goes dead.
// Typing in a text box is never touched.
// ═════════════════════════════════════════════════════════════════════════════
// 🗄️ ARCHIVED (the owner's call, kept in the code so it can come back): the emote wheel. King of the Hill is back (2026-11-02).
const EMOTES_ARCHIVED = false;                // the emote wheel is on Q; what is on it: see EMOTES
const ARCHIVED_MODES = new Set(['boss_hydra']); // Preserved in code, retired from the mode picker.
const KEY_ACTIONS = [
  ['forward', 'Move forward', 'KeyW'], ['back', 'Move back', 'KeyS'],
  ['left', 'Move left', 'KeyA'], ['right', 'Move right', 'KeyD'],
  ['jump', 'Jump', 'Space'], ['slide', 'Slide', 'ShiftLeft'], ['crouch', 'Crouch', 'ControlLeft'],
  ['reload', 'Reload', 'KeyR'], ['ability', 'Ability / aim', 'KeyE'], ['interact', 'Interact / swap gear', 'KeyF'], ['missilecam', 'Missile camera (Javelin)', 'KeyJ'],
  ...(EMOTES_ARCHIVED ? [] : [['emotes', 'Emotes', 'KeyQ']]), ['freecam', 'Free camera', 'Digit0'], ['slot1', 'Primary weapon', 'Digit1'], ['slot2', 'Secondary weapon', 'Digit2'],
  ['perspective', 'Camera perspective', 'Digit9'],
  ['slot3', 'Melee', 'Digit3'], ['slot4', 'Support item', 'Digit4'],
  ['inspect', 'Inspect weapon or item', 'KeyT'], ['comboMode', 'Melee: combo / default mode', 'KeyH'], ['melee', 'Quick melee', 'KeyB'], ['chat', 'Quick chat', 'KeyV'],
  ['comms1', 'Comms wheel 1', 'KeyZ'], ['comms2', 'Comms wheel 2', 'KeyX'], ['scoreboard', 'Scoreboard', 'Tab'], ['bait', 'Sound bait (fake steps or gunfire)', 'KeyN'],
];
const KEY_RESERVED = new Set(['Escape', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'Enter', 'MetaLeft', 'MetaRight']);
let KEYBINDS = keptObject('pvp_keybinds') || {};                       // action -> code, only where it differs from the default
let _kbRev = new Map(), _kbDefaults = new Set(), _kbListening = null;
function keyBoundTo(action) {
  const a = KEY_ACTIONS.find(x => x[0] === action);
  return a ? (KEYBINDS[action] || a[2]) : null;
}
function _kbRebuild() {
  // Only real actions that are not on their usual key, and one action to a key: what somebody chose wins, and an action whose key is gone says so ("—").
  const chose = KEYBINDS, taken = new Set(); KEYBINDS = {};
  for (const [id, , usual] of KEY_ACTIONS) {
    const code = chose[id]; if (!code || typeof code !== 'string' || code === usual || KEY_RESERVED.has(code)) continue;
    KEYBINDS[id] = taken.has(code) ? 'Unbound' : code; if (code !== 'Unbound') taken.add(code);
  }
  for (const [id, , usual] of KEY_ACTIONS) if (!KEYBINDS[id] && taken.has(usual)) KEYBINDS[id] = 'Unbound';
  _kbRev = new Map(); _kbDefaults = new Set();
  if (!Object.keys(KEYBINDS).length) return;        // nothing custom: events pass straight through
  for (const [id, , def] of KEY_ACTIONS) { _kbDefaults.add(def); _kbRev.set(keyBoundTo(id), def); }
}
function _kbSave() {
  _kbRebuild();
  try { localStorage.setItem('pvp_keybinds', JSON.stringify(KEYBINDS)); } catch (e) {}
}
function setKeyBind(action, code) {
  const a = KEY_ACTIONS.find(x => x[0] === action);
  if (!a || !code || KEY_RESERVED.has(code)) return false;
  const old = keyBoundTo(action);
  const other = KEY_ACTIONS.find(x => x[0] !== action && keyBoundTo(x[0]) === code);
  KEYBINDS[action] = code;
  if (other) KEYBINDS[other[0]] = old;               // taking a key in use swaps the two actions
  _kbSave();
  return other ? other[1] : true;
}
function keyLabel(code) {
  if (!code || code === 'Unbound') return '—';
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad/.test(code)) return 'NUM ' + code.slice(6);
  const map = { Space: 'SPACE', ShiftLeft: 'L-SHIFT', ShiftRight: 'R-SHIFT', ControlLeft: 'L-CTRL', ControlRight: 'R-CTRL',
    AltLeft: 'L-ALT', AltRight: 'R-ALT', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Tab: 'TAB',
    Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'",
    Comma: ',', Period: '.', Slash: '/', Backslash: '\\', CapsLock: 'CAPS', Backspace: 'BKSP' };
  return map[code] || code.toUpperCase();
}
function _kbCapture(e) {
  if (_kbListening) {
    if (e.type === 'keydown' && !e.repeat) {
      const act = _kbListening; _kbListening = null;
      if (e.code !== 'Escape') {
        const r = setKeyBind(act, e.code);
        _kbNote = r === false ? 'That key is reserved.' : (typeof r === 'string' ? `Swapped with “${r}”.` : '');
      } else _kbNote = '';
      if (typeof openControlsPanel === 'function') openControlsPanel();
    }
    e.preventDefault(); e.stopImmediatePropagation();
    return;
  }
  if (!_kbRev.size) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  const to = _kbRev.get(e.code);
  const out = to !== undefined ? to : (_kbDefaults.has(e.code) ? 'Unbound' : e.code);
  if (out !== e.code) { try { Object.defineProperty(e, 'code', { value: out }); } catch (err) {} }
}
let _kbNote = '';
_kbRebuild();
window.addEventListener('keydown', _kbCapture, true);
window.addEventListener('keyup', _kbCapture, true);

// ── 🎯 Crosshair ────────────────────────────────────────────────────────────
const CROSSHAIR_DEFAULT = { shape: 'cross', color: '#ffffff', opacity: 0.85, size: 10, thickness: 2, gap: 0, dot: 0, outline: false };
let CROSSHAIR = keptOver(keptObject('pvp_crosshair'), CROSSHAIR_DEFAULT);      // (kept inside its limits where they are: _saneCrosshair)
const CROSSHAIR_PRESETS = [
  ['Classic', { ...CROSSHAIR_DEFAULT }],
  ['Gap', { shape: 'cross', color: '#00ff88', opacity: 1, size: 7, thickness: 2, gap: 5, dot: 0, outline: true }],
  ['Dot', { shape: 'dot', color: '#ff3b3b', opacity: 1, size: 8, thickness: 2, gap: 0, dot: 4, outline: true }],
  ['Ring', { shape: 'circle', color: '#66ccff', opacity: 0.95, size: 9, thickness: 2, gap: 0, dot: 2, outline: true }],
  ['Cross+Dot', { shape: 'crossdot', color: '#ffee44', opacity: 1, size: 8, thickness: 2, gap: 4, dot: 2, outline: true }],
  ['T', { shape: 'tee', color: '#ffffff', opacity: 1, size: 8, thickness: 2, gap: 3, dot: 0, outline: true }],
];
// Builds the parts of a crosshair centred on (0,0) inside `host`.
function buildCrosshairParts(host, c) {
  host.innerHTML = '';
  const col = c.color || '#ffffff', t = Math.max(1, +c.thickness || 2), len = Math.max(1, +c.size || 10), gap = Math.max(0, +c.gap || 0);
  const op = Math.max(0.15, Math.min(1, +c.opacity || 1));
  const part = (css) => {
    const d = document.createElement('div');
    d.className = 'ch-part';
    d.style.cssText = `position:absolute;background:${col};opacity:${op};${css}` + (c.outline ? ';box-shadow:0 0 0 1px rgba(0,0,0,.85)' : '');
    host.appendChild(d); return d;
  };
  const arms = (skipTop) => {
    if (!skipTop) part(`left:${-t / 2}px;top:${-(gap + len)}px;width:${t}px;height:${len}px`);
    part(`left:${-t / 2}px;top:${gap}px;width:${t}px;height:${len}px`);
    part(`top:${-t / 2}px;left:${-(gap + len)}px;height:${t}px;width:${len}px`);
    part(`top:${-t / 2}px;left:${gap}px;height:${t}px;width:${len}px`);
  };
  const dot = (r) => { if (r > 0) part(`left:${-r}px;top:${-r}px;width:${r * 2}px;height:${r * 2}px;border-radius:50%`); };
  switch (c.shape) {
    case 'dot': dot(Math.max(1, +c.dot || 3)); break;
    case 'circle': {
      const d = document.createElement('div'); d.className = 'ch-part ch-ring';
      d.style.cssText = `position:absolute;left:${-len}px;top:${-len}px;width:${len * 2 - t * 2}px;height:${len * 2 - t * 2}px;border:${t}px solid ${col};border-radius:50%;opacity:${op};background:transparent` + (c.outline ? ';box-shadow:0 0 0 1px rgba(0,0,0,.85),inset 0 0 0 1px rgba(0,0,0,.85)' : '');
      host.appendChild(d); dot(+c.dot || 0); break; }
    case 'tee': arms(true); dot(+c.dot || 0); break;
    case 'crossdot': arms(false); dot(Math.max(1, +c.dot || 2)); break;
    default: arms(false); dot(+c.dot || 0);
  }
}
function applyCrosshair() {
  const el = document.getElementById('crosshair');
  if (el) buildCrosshairParts(el, CROSSHAIR);
}
function saveCrosshair() {
  try { localStorage.setItem('pvp_crosshair', JSON.stringify(CROSSHAIR)); } catch (e) {}
  applyCrosshair();
}
applyCrosshair();

const keys = {};
// Emote Pack 1 (Andy's guide), in the guide's order and with its rarities; `key` picks it in the wheel. `ease` is the time in and out,
// `view` how the camera stands for it (turned round the body, and lowered).
const EMOTES = [
  { id: 'wave',      name: 'Wave',       duration: 3500,  rarity: 'Common', key: 'Digit1' },
  { id: 'nod',       name: 'Nod',        duration: 3000,  rarity: 'Common', key: 'Digit2' },
  { id: 'shake',     name: 'Shake Head', duration: 3000,  rarity: 'Common', key: 'Digit3' },
  { id: 'salute',    name: 'Salute',     duration: 2500,  rarity: 'Common', key: 'Digit4', ease: 0.18 },
  { id: 'point',     name: 'Point',      duration: 3500,  rarity: 'Common', key: 'Digit5' },
  { id: 'shrug',     name: 'Shrug',      duration: 3500,  rarity: 'Common', key: 'Digit6' },
  { id: 'clap',      name: 'Clap',       duration: 3500,  rarity: 'Common', key: 'Digit7' },
  { id: 'sit',       name: 'Sit',        duration: 20000, rarity: 'Rare',   key: 'Digit8', ease: 0.5,  view: { turn: 0.6, drop: 0.45 } },
  { id: 'lie_down',  name: 'Lie Down',   duration: 20000, rarity: 'Rare',   key: 'Digit9', ease: 0.65, view: { turn: 1.25, drop: 0.7 } },
  { id: 'cheer',     name: 'Cheer',      duration: 4000,  rarity: 'Rare',   key: 'Digit0' },
  { id: 'laugh',     name: 'Laugh',      duration: 4000,  rarity: 'Rare',   key: 'Minus' },
  { id: 'thumbs_up', name: 'Thumbs Up',  duration: 3000,  rarity: 'Rare',   key: 'Equal' },
  { id: 'take_l',    name: 'Take the L', duration: 6000,  key: 'KeyL' },
  { id: 'victory', name: 'Victory', duration: 4500, key: 'KeyV' },
  { id: 'shuffle', name: 'Shuffle', duration: 6000, key: 'KeyU' },
  { id: 'backflip',  name: 'Backflip',      duration: 1600, rarity: 'Rare',   key: 'KeyB', ease: 0.12, view: { turn: 1.3, drop: 0 } },
  { id: 'dab',       name: 'Dab',           duration: 2500, rarity: 'Common', key: 'KeyG', ease: 0.16 },
  { id: 'facepalm',  name: 'Facepalm',      duration: 3500, rarity: 'Common', key: 'KeyF' },
  { id: 'bow',       name: 'Bow',           duration: 3000, rarity: 'Common', key: 'KeyO', view: { turn: 0.9, drop: 0.1 } },
  { id: 'heart',     name: 'Heart Hands',   duration: 3500, rarity: 'Rare',   key: 'KeyH' },
  { id: 'jumping_jacks', name: 'Jumping Jacks', duration: 5000, rarity: 'Common', key: 'KeyK' },
  { id: 'windmill',  name: 'Breakdance',    duration: 6600, rarity: 'Rare',   key: 'KeyM', view: { turn: 0, drop: 0.35 }, archived: true },   // (Andy: still not right)
  { id: 'katana_combo', name: 'Katana Combo', duration: 5200, rarity: 'Rare', key: 'KeyC', view: { turn: 0.25, drop: -0.25 } },
  { id: 'emo_laugh', name: 'Emo Mode', duration: 8100, rarity: 'Rare', key: 'KeyE', view: { turn: 0, drop: 0.25 } },
  { id: 'storm', name: 'Depression Storm', duration: 10700, rarity: 'Rare', key: 'KeyT', view: { turn: 0, drop: -0.35 } },
  { id: 'void_portal', name: 'Void Portal', duration: 10900, rarity: 'Rare', key: 'KeyP', view: { turn: 0, drop: -0.1 } },
];
const EMOTE_WHEEL = EMOTES.filter(e => !e.archived);     // what a player can pick (server.js lists the same ones)
// This camera never becomes the gameplay camera: physics, hits and network sync
// continue to use the player's real position while their view is detached.
const SOCIAL_VIEW = { mode: null, camera: null, look: new THREE.Euler(0, 0, 0, 'YXZ'), actor: null, menu: null, emote: null, started: 0 };
const PLAYER_VIEW = { mode: 'first', camera: null, actor: null, lastShot: 0 };
function resetPlayerView() {
  if (PLAYER_VIEW.actor) { scene.remove(PLAYER_VIEW.actor); disposeBody(PLAYER_VIEW.actor); }
  PLAYER_VIEW.actor = null;
  PLAYER_VIEW.camera = null;
  PLAYER_VIEW.lastShot = 0;
  PLAYER_VIEW.mode = 'first';
}
function cyclePlayerView() {
  if (!gameStarted || isDead || KILLCAM.active || spectatorState || THEATER.active
      || selectedModeConfig?.type === 'builder' || anyDialogOpen() || isLoadoutOpen()) return;
  if (SOCIAL_VIEW.mode) stopSocialView();
  const modes = ['first', 'third', 'second'];
  PLAYER_VIEW.mode = modes[(modes.indexOf(PLAYER_VIEW.mode) + 1) % modes.length];
  showAnnouncement(PLAYER_VIEW.mode.toUpperCase() + ' PERSON', '', '#a8d9ff', 1000);
}
// How far a camera can stand from the target in that direction before a wall or the ground is in its way (m).
function roomBehind(target, offset, but = null) {
  const way = offset.clone().normalize(), ray = new THREE.Ray(target, way), at = new THREE.Vector3(), land = MAP_TERRAIN[activeMapName] || (() => MAP_VOID[activeMapName] ? -1e9 : 0);
  let distance = offset.length();
  for (const box of wallColliders) if (box !== but && ray.intersectBox(box, at)) distance = Math.min(distance, Math.max(.15, at.distanceTo(target) - .25));
  for (let d = .4; d < distance; d += .4) if (target.y + way.y * d < land(target.x + way.x * d, target.z + way.z * d) + .3) return Math.max(.15, d - .4);
  return distance;
}
// Behind somebody else, for whoever watches them: over the shoulder, or behind what they drive. → where the eyes are, the way they look, how far back there is room
function behindThem(id, x, y, z) {
  const v = gameBots.find(b => b.id === id)?._driving, yaw = v ? v.yaw + (v.mount?.yaw.rotation.y || 0) : (remoteMeshes[id]?.rotation.y || 0) - Math.PI, [far, up] = v ? window.PVP_VEHICLES.KINDS[v.kind].cam : [3.4, .7];
  const eye = v ? new THREE.Vector3(v.x, v.y + 2, v.z) : new THREE.Vector3(x, y, z), back = new THREE.Vector3(Math.sin(yaw) * far, up, Math.cos(yaw) * far), room = roomBehind(eye, back, v?.box);
  return { eye, yaw, room, riding: !!v, at: eye.clone().add(back.setLength(room)) };
}
function updatePlayerView(dt) {
  if (PLAYER_VIEW.actor) PLAYER_VIEW.actor.visible = false;
  if (pilotedVehicle?.vv) return window.PVP_VEHICLES.viewCamera();
  if (PLAYER_VIEW.mode === 'first' || !gameStarted || isDead || SOCIAL_VIEW.mode || KILLCAM.active
      || spectatorState || THEATER.active || pilotedVehicle || isADS
      || selectedModeConfig?.type === 'builder' || isLoadoutOpen() || anyDialogOpen()) return camera;
  const skin = mySkin || 'default';
  if (PLAYER_VIEW.actor && PLAYER_VIEW.actor._skinId !== skin) {
    scene.remove(PLAYER_VIEW.actor); disposeBody(PLAYER_VIEW.actor); PLAYER_VIEW.actor = null;
  }
  if (!PLAYER_VIEW.actor) {
    PLAYER_VIEW.actor = makePlayerMesh(currentUser?.username || 'You', false, 'ally', skin, {hair:myHair});
    scene.add(PLAYER_VIEW.actor);
  }
  const actor = PLAYER_VIEW.actor;
  actor.visible = true;
  actor.position.copy(camera.position); actor.position.y -= window._crouchEye ?? 1.65;
  actor.rotation.y = euler.y + Math.PI; actor._onWall = window._wallRun;
  armSelfActor(actor);
  const crouch = THREE.MathUtils.clamp((1.65 - (window._crouchEye ?? 1.65)) / .95, 0, 1);
  const sliding = !!(window._slideUntil && Date.now() < window._slideUntil);
  if (lastShot !== PLAYER_VIEW.lastShot) {
    if (Date.now() - lastShot < 150) kickCharacter(actor);
    PLAYER_VIEW.lastShot = lastShot;
  }
  animateCharacterMesh(actor, dt, crouch, sliding ? 1 : 0, sliding || isPlayerGrounded() ? 0 : 1, -euler.x,
    reloading && _reloadSt ? THREE.MathUtils.clamp((Date.now() - _reloadSt.start) / _reloadSt.dur, 0, 1) : -1);
  if (!PLAYER_VIEW.camera) PLAYER_VIEW.camera = new THREE.PerspectiveCamera(70, camera.aspect, camera.near, camera.far);
  const c = PLAYER_VIEW.camera;
  if (c.aspect !== camera.aspect) { c.aspect = camera.aspect; c.updateProjectionMatrix(); }
  const forward = camera.getWorldDirection(new THREE.Vector3());
  const target = camera.position.clone().add(new THREE.Vector3(0, -.55 * Math.min(1, (window._crouchEye ?? 1.65) / 1.65), 0));      // (in a slide that would be on the floor, with no room behind it)
  const offset = PLAYER_VIEW.mode === 'third'
    ? forward.clone().multiplyScalar(-3.6).add(new THREE.Vector3(Math.cos(euler.y) * .65, .9, -Math.sin(euler.y) * .65))
    : new THREE.Vector3(-Math.sin(euler.y) * 4, 1.1, -Math.cos(euler.y) * 4);
  const distance = roomBehind(target, offset);
  if (distance < .75) { actor.visible = false; return camera; }
  c.position.copy(target).add(offset.setLength(distance));
  if (PLAYER_VIEW.mode === 'second') c.lookAt(target);
  else {
    // Centre the shoulder camera on the same target the eye-origin shot hits.
    const aimRay = new THREE.Ray(camera.position.clone(), forward), point = new THREE.Vector3();
    let aimDistance = 300;
    for (const box of wallColliders) if (aimRay.intersectBox(box, point)) aimDistance = Math.min(aimDistance, point.distanceTo(camera.position));
    for (const [id, mesh] of Object.entries(remoteMeshes)) {
      if (!mesh.visible || players[id]?.dead) continue;
      const sphere = new THREE.Sphere(mesh.position.clone().add(new THREE.Vector3(0, 1.1, 0)), .5);
      if (aimRay.intersectSphere(sphere, point)) aimDistance = Math.min(aimDistance, point.distanceTo(camera.position));
    }
    c.lookAt(camera.position.clone().addScaledVector(forward, Math.max(.2, aimDistance)));
  }
  return c;
}
function stopSocialView() {
  SOCIAL_VIEW.mode = null;
  SOCIAL_VIEW.emote = null;
  if (SOCIAL_VIEW.menu) SOCIAL_VIEW.menu.style.display = 'none';
  if (SOCIAL_VIEW.actor) { scene.remove(SOCIAL_VIEW.actor); disposeBody(SOCIAL_VIEW.actor); SOCIAL_VIEW.actor = null; }
  shooting = false;
  for (const k of Object.keys(keys)) keys[k] = false;
}
function beginSocialView(mode) {
  if (!gameStarted || isDead || countdownActive || KILLCAM.active || spectatorState || pilotedVehicle
      || selectedModeConfig?.type === 'builder' || THEATER.active) return false;
  stopSocialView();
  cancelInspect();
  setADS(false);
  minigunBraceHeld = false;
  SOCIAL_VIEW.mode = mode;
  SOCIAL_VIEW.camera = new THREE.PerspectiveCamera(70, camera.aspect, camera.near, camera.far);
  SOCIAL_VIEW.actor = makePlayerMesh(currentUser?.username || 'You', false, 'ally', mySkin || 'default', {hair:myHair});
  if (mode === 'free') armSelfActor(SOCIAL_VIEW.actor);
  scene.add(SOCIAL_VIEW.actor);
  const yaw = euler.y;
  SOCIAL_VIEW.camera.position.copy(camera.position).add(new THREE.Vector3(-Math.sin(yaw) * 4, 1.2, -Math.cos(yaw) * 4));
  SOCIAL_VIEW.camera.lookAt(camera.position.clone().add(new THREE.Vector3(0, -0.5, 0)));
  SOCIAL_VIEW.look.setFromQuaternion(SOCIAL_VIEW.camera.quaternion, 'YXZ');
  return true;
}
function openEmotes() {
  if (EMOTES_ARCHIVED) return;
  if (SOCIAL_VIEW.mode === 'picker') { stopSocialView(); requestPointerLockSafe(); return; }
  if (!beginSocialView('picker')) return;
  fetchEmotes();
  if (!SOCIAL_VIEW.menu) {
    const menu = document.createElement('div');
    menu.id = 'emote-picker'; menu.className = 'hud-menu wide';
    const keyName = code => ({ Minus: '-', Equal: '=' }[code] || code.replace(/^(Digit|Key)/, '')), word = n => I18N.exact('Emote: ' + n).replace('Emote: ', '');
    menu.innerHTML = `<header><b>EMOTES</b><button type="button" class="round" data-close aria-label="Close emotes">${PVP_ICON('close')}</button></header>
      <div class="hud-picks">${EMOTE_WHEEL.map(e => `<button type="button" data-emote="${e.id}"><kbd data-no-i18n>${keyName(e.key)}</kbd><span data-no-i18n>${word(e.name)}</span></button>`).join('')}</div>`;
    menu.querySelector('[data-close]').addEventListener('click', () => { stopSocialView(); requestPointerLockSafe(); });
    menu.querySelectorAll('[data-emote]').forEach(b => b.addEventListener('click', () => startEmote(b.dataset.emote)));
    document.body.appendChild(menu);
    SOCIAL_VIEW.menu = menu;
  }
  SOCIAL_VIEW.menu.style.display = 'block';
  document.exitPointerLock?.();
}
function startEmote(id) {
  if (EMOTES_ARCHIVED) return;
  const def = EMOTE_WHEEL.find(e => e.id === id);
  if (!def || !beginSocialView('emote')) return;
  SOCIAL_VIEW.emote = id;
  SOCIAL_VIEW.started = Date.now();
  requestPointerLockSafe();
}
// The emote key: opens the wheel; during an emote it stops it.
function playEmoteKey() {
  if (SOCIAL_VIEW.mode === 'emote') { stopSocialView(); requestPointerLockSafe(); }
  else openEmotes();
}
function restoreEmotePose(mesh) {
  if (!mesh?._emotePose) return;
  for (const [joint, pos, rot] of mesh._emotePose) { joint.position.copy(pos); joint.rotation.copy(rot); }
  mesh._emotePose = null;
  if (mesh._gun) mesh._gun.visible = true;
  for (const prop of mesh._emoteLs || []) prop.visible = false;
  if (mesh._emoteThumb) mesh._emoteThumb.visible = false;
  if (mesh._emoteHeart) mesh._emoteHeart.visible = false;
  for (const part of mesh._emoteScaled || []) part.scale.setScalar(1);
  for (const prop of [mesh._emoteKatana, ...(mesh._emoteArcs || []), mesh._emoteFinger, ...(mesh._emoteHaHa || []), ...(mesh._emoteStorm?.all || []), ...(mesh._emoteVoid?.all || [])]) if (prop) prop.visible = false;
  if (mesh._emoteRoot) mesh._emoteRoot.visible = true;                // (the skeleton blink hides the body)
}
// How each of them moves is in emotes.js, fetched when the wheel opens or somebody begins one; until it is here the body just stands.
function poseEmote(mesh, id, seconds) {
  const def = mesh?._rig && havePack('emotes') && EMOTES.find(e => e.id === id);
  if (def) emotePose(mesh, def, seconds);
}
const fetchEmotes = () => { if (!havePack('emotes')) needPack('emotes').catch(e => console.warn('[pack] emotes', e.message)); };
function updateSocialView(dt) {
  if (!SOCIAL_VIEW.mode) return;
  if (!gameStarted || isDead || countdownActive || match?.over || KILLCAM.active || THEATER.active || isLoadoutOpen() || anyDialogOpen()) { stopSocialView(); return; }
  const c = SOCIAL_VIEW.camera, actor = SOCIAL_VIEW.actor;
  if (c.aspect !== camera.aspect) { c.aspect = camera.aspect; c.updateProjectionMatrix(); }
  restoreEmotePose(actor);
  actor.position.copy(camera.position); actor.position.y -= window._crouchEye ?? 1.65;
  actor.rotation.y = euler.y + Math.PI;
  animateCharacterMesh(actor, dt, 0);
  if (SOCIAL_VIEW.mode === 'free') {
    armSelfActor(actor);
    SOCIAL_VIEW.look.y += ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)) * dt * 1.8;
    SOCIAL_VIEW.look.x = THREE.MathUtils.clamp(SOCIAL_VIEW.look.x + ((keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0)) * dt * 1.8, -1.5, 1.5);
    c.quaternion.setFromEuler(SOCIAL_VIEW.look);
    const v = new THREE.Vector3((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), 0, (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0));
    v.applyQuaternion(c.quaternion);
    v.y += (keys.Space ? 1 : 0) - (keys.ControlLeft || keys.ControlRight ? 1 : 0);
    if (v.lengthSq()) c.position.addScaledVector(v.normalize(), dt * (keys.ShiftLeft || keys.ShiftRight ? 22 : 9));
  } else {
    const elapsed = Date.now() - SOCIAL_VIEW.started;
    if (SOCIAL_VIEW.emote && elapsed >= EMOTES.find(e => e.id === SOCIAL_VIEW.emote).duration) { stopSocialView(); return; }
    if (SOCIAL_VIEW.emote) poseEmote(actor, SOCIAL_VIEW.emote, elapsed / 1000);
    const view = EMOTES.find(e => e.id === SOCIAL_VIEW.emote)?.view;
    const yaw = euler.y + (view?.turn || 0);
    const target = camera.position.clone().add(new THREE.Vector3(0, -0.55 - (view?.drop || 0), 0));
    const offset = new THREE.Vector3(-Math.sin(yaw) * 4, 1, -Math.cos(yaw) * 4);
    const ray = new THREE.Ray(target, offset.clone().normalize());
    let distance = offset.length();
    for (const box of wallColliders) {
      const hit = ray.intersectBox(box, new THREE.Vector3());
      if (hit) distance = Math.min(distance, Math.max(0.3, hit.distanceTo(target) - 0.25));
    }
    offset.setLength(distance);
    c.position.copy(target).add(offset); c.lookAt(target);
  }
}
window.addEventListener('keydown', e => {
  if (window.PVP_ANTIMATTER?.key(e)) return;                    // a code is being typed: letters and numbers are for the pad (you can still walk)
  if (e.target.closest?.('#loadout-screen, #best-loadouts-panel') || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || !gameStarted) return;
  if (SOCIAL_VIEW.mode === 'picker') {
    const pick = EMOTE_WHEEL.find(m => m.key === e.code);
    if (pick) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) startEmote(pick.id); return; }
  }
  if (e.code === 'Digit9' && !commsMenuOpen) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) { if (pilotedVehicle?.vv) window.PVP_VEHICLES.toggleView(); else cyclePlayerView(); }
    return;
  }
  if (e.code === 'Digit0' || (e.code === 'KeyQ' && !EMOTES_ARCHIVED && !MISSILE_CAM.active)) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.code === 'KeyQ') playEmoteKey();
    else if (SOCIAL_VIEW.mode) stopSocialView();
    else if (beginSocialView('free')) requestPointerLockSafe();
    return;
  }
  if (!SOCIAL_VIEW.mode) return;
  if (e.code === 'Escape') { stopSocialView(); return; }
  if (SOCIAL_VIEW.mode === 'emote' && !e.repeat && ['KeyW','KeyA','KeyS','KeyD','Space','KeyE','KeyB','KeyR','Digit1','Digit2','Digit3','Digit4'].includes(e.code)) { stopSocialView(); return; }
  keys[e.code] = true;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
// The jump itself, for the Space key and the touch JUMP button alike. The button used to only set a flag
// that the retired jump code in updateMovement read, and that code can no longer launch anyone — so on a
// phone JUMP did nothing at all.
function doJump(repeat) {
  if (iceHolds()) { if (!repeat) tapIce(); return; }                         // 🧊 it breaks the ice you stand in
  if(thornRooted())return;
  if (match && !match.roundActive && countdownActive) return;   // (a jump pressed during the countdown used to wait and go off at GO)
  if (window.PVP_RAGDOLL?.controlling) return;
  if (window.PVP_BACKROOMS?.swimming || MAP_MECH[activeMapName]?.swimming?.()) return;
  if (adminMapBuilderOpen && selectedModeConfig?.type === 'builder') return;
  if (!isDead && isPlayerGrounded()) {
    airTime = 0;
    playerYVel = 0;
    window._launchFeet = { y: playerFeetY(), at: Date.now() };   // before the eye is stood back up below -- see playerFeetY
    // 🛹 Slide jump: leaving the ground out of a slide trades a little height
    // for the slide's speed carried into the air. The slide ends on the jump,
    // so you cannot hold the boost and hop repeatedly on it.
    const slidingNow = !!(window._slideUntil && Date.now() < window._slideUntil);
    wallKickUsed = false;
    if (slidingNow && window._slideDir) {
      const t = (window._slideUntil - Date.now()) / SLIDE_MS;   // 1 -> 0
      const carry = SLIDE_JUMP_CARRY * slideEntryMomentum * (0.30 + 0.70 * Math.max(0, t));
      const way = slideHeading(); _extVel.x += way.x * carry; _extVel.z += way.z * carry;
      window._slideUntil = 0;
      // You are 0.95 m lower than standing when you push off, so the eye has
      // that to climb before it is even level with where a normal jump
      // STARTS. Pay for it in the launch, or the apex lands barely above your
      // own head and the whole thing reads as standing up.
      const standGap = Math.max(0, PLAYER_EYE_HEIGHT - (window._crouchEye ?? PLAYER_EYE_HEIGHT));
      const base = JUMP_VEL * SLIDE_JUMP_LIFT;
      slamState = { vel: Math.sqrt(base * base + 2 * GRAVITY * standGap), type: 'jump' };
      // 🚀 Climbing a ramp when you jump out of the slide turns the slide's
      // speed into height, as if launched off it: the faster the slide and the
      // steeper the slope, the higher. Downhill, or off a ramp, nothing changes.
      const ramp = rampUnderPlayer();
      const up = ramp ? way.x * ramp.ux + way.z * ramp.uz : 0;
      if (ramp && up > 0.25) {
        const h = Math.hypot(playerVelocity.x, playerVelocity.z);
        slamState.vel += Math.min(RAMP_LAUNCH_MAX, h * ramp.tan * up * 0.3);
        slamState.vel *= RAMP_JUMP_VEL_MULT;                                           // twice the height of a ramp jump
        spawnAbilityAOEFX(camera.position.clone().setY(camera.position.y - 1.4), 1.6, 0xffcc66);
        playEquipSound('whoosh');
      }
      window._crouchEye = Math.min(PLAYER_EYE_HEIGHT, playerHeadroomEye());          // you stand up as you leave the ground (as far as the ceiling lets you)
      playSoundEvent('footstep', { volume: 0.5, pitch: 1.3, minGap: 60 });
    } else {
      // Same debt for a crouch jump, which had the same problem more quietly.
      const standGap = Math.max(0, PLAYER_EYE_HEIGHT - (window._crouchEye ?? PLAYER_EYE_HEIGHT));
      slamState = { vel: Math.sqrt(JUMP_VEL * JUMP_VEL + 2 * GRAVITY * standGap), type: 'jump' };
      window._crouchEye = Math.min(PLAYER_EYE_HEIGHT, playerHeadroomEye());
    }
    // A light weapon buys one extra jump in the air. Charge it here, on the
    // jump itself, so walking off a ledge doesn't hand you a free one.
    if (gliding && groundRise > 0) slamState.vel += groundRise * .5;      // (uphill, some of the climb goes into it)
    window._airJumpsLeft = loadoutAirJumps();
    window._blastJumpsLeft = 0;
    window._climbArmed = true;
  } else if (!repeat && tryPlayerWallKick()) {
    return;
  } else if (!isDead && !repeat
             && ((window._airJumpsLeft || 0) > 0 || (window._blastJumpsLeft || 0) > 0)) {
    // 🦘 Second jump. Replace vertical velocity outright instead of adding to
    // it, so the kick feels identical whether you tap it at the top of the arc
    // or halfway back down.
    if (window._slideUntil) leaveSlide();
    if (slamState && !slamState.slides) slamState.vel = AIR_JUMP_VEL;
    else slamState = { vel: AIR_JUMP_VEL, type: 'jump' };
    airTime = 0;   // a double jump starts your air gravity over (it used to keep building: after 1.5 s up the pull doubles every second)
    // Spend the weapon's jump first and keep the blast one in reserve, so
    // riding a charge while holding a light weapon really does leave you two.
    if ((window._airJumpsLeft || 0) > 0) window._airJumpsLeft--;
    else window._blastJumpsLeft--;
    boostBlastCarryOnAirJump();
    spawnAbilityAOEFX(camera.position.clone().setY(camera.position.y - 1.4), 1.2, 0xaaccff);
    playSoundEvent('footstep', { volume: 0.5, pitch: 1.6, minGap: 60 });
  }
}
document.addEventListener('keydown', e => {
  if (liveLoadoutOpen() || e.target.closest?.('#loadout-screen button, #loadout-screen input, #loadout-screen select')) return;
  if (e.code === 'KeyL' && !e.repeat && !e.target.closest?.('input,textarea,select,[contenteditable]') && (openLiveLoadout() || changeGearFirst())) {
    e.preventDefault();return;
  }
  keys[e.code] = true;
  if (!gameStarted) return;
  if (window.PVP_VEHICLES?.key(e)) return;   // F in and out of a vehicle or gun; the foot soldier's keys rest while you're in one
  if (e.code === 'KeyN' && !e.repeat && !commsMenuOpen && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); useBait(); return; }   // a sound thrown to where you look
  if (e.code === 'KeyP' && !e.repeat && modeRules().panel && !isDead && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); modeRules().panel(); return; }   // the mode's own controls (the range)
  // Spectator cycling while dead
  if (spectatorState) {
    if (e.code === 'ArrowLeft')  { spectatorCycle(-1); e.preventDefault(); return; }
    if (e.code === 'ArrowRight') { spectatorCycle( 1); e.preventDefault(); return; }
  }
  // 💬 V — open the custom chat box (filtered; bots never react to it)
  if (e.code === 'KeyV' && !e.repeat && !commsMenuOpen && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); openVChat(); return; }
  if (e.code==='KeyR' && !e.repeat && reloading && (activeSlot === 'primary' || activeSlot === 'secondary')) tryActiveReload();
  if (e.code==='KeyR' && activeSlot==='primary' && currentWeapon?.id==='harpoon_gun') window.PVP_TETHER_WEAPONS?.reelHold(true);   // press R: winch the line right in, press again to stop (right-click recalls)
  if(e.code==='KeyR'&&!e.repeat&&!reloading&&(activeSlot==='primary'||activeSlot==='secondary')&&currentWeapon.noReload)
    weaponModels[currentWeaponIdx]?._cosmeticReload?.();
  if (e.code==='KeyR' && (activeSlot === 'primary' || activeSlot === 'secondary') && !reloading && !currentWeapon.noReload && weaponAmmo[currentWeaponIdx].ammo < currentWeapon.mag && weaponAmmo[currentWeaponIdx].reserve > 0) startReload();
  // 🔎 T — look the gun over. Cancelled by anything that needs the weapon.
  if (e.code === 'KeyT' && !e.repeat && !isDead && document.activeElement?.tagName !== 'INPUT'
      && (activeSlot === 'primary' || activeSlot === 'secondary')) { e.preventDefault(); if (havePack('guns')) startInspect(); return; }
  // ...and a melee or a utility gets its own (startItemInspect: one flourish per kind of item)
  if (e.code === 'KeyT' && !e.repeat && !isDead && document.activeElement?.tagName !== 'INPUT'
      && (activeSlot === 'melee' || activeSlot === 'support')) { e.preventDefault(); startItemInspect(); return; }
  // 🥊 H — combo mode / default mode for the Sledge, Fists and Battle Axe
  if (e.code === 'KeyH' && !e.repeat && !isDead && document.activeElement?.tagName !== 'INPUT') { toggleMeleeComboMode(); return; }
  // Spacebar — jump (only when on the ground)
  if (e.code === 'Space') {
    e.preventDefault();
    doJump(e.repeat);
  }
  // ── Admin panel shortcut (cheats are typed in V chat: ;help) ─────────────
  if (currentUser?.isAdmin && !e.repeat && !commsMenuOpen) {
    if (document.activeElement?.tagName !== 'INPUT') {
      if (e.code === 'F2') { e.preventDefault(); withPack('admin', () => toggleAdminPanel()); return; }
    }
  }
  // ── Z key: primary comms wheel ───────────────────────────────────────────
  if (e.code === 'KeyZ' && !e.repeat) {
    e.preventDefault();
    if (commsMenuOpen && commsMenuKind === 'z') closeCommsMenu();
    else openCommsMenu('z');
  }
  // ── X key: secondary comms wheel ─────────────────────────────────────────
  if (e.code === 'KeyX' && !e.repeat) {
    e.preventDefault();
    if (commsMenuOpen && commsMenuKind === 'x') closeCommsMenu();
    else openCommsMenu('x');
  }
  // Number keys 1-9 while comms menu is open: pick a phrase
  if (commsMenuOpen) {
    const num = ['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9'].indexOf(e.code);
    if (num >= 0) { e.preventDefault(); pickCommsLine(num); return; }
    if (e.code === 'Escape') { e.preventDefault(); closeCommsMenu(); return; }
  }
  if (e.code==='Tab') { e.preventDefault(); showScoreboard(true); }
  if (e.code==='KeyE') {
    if (isMinigunHeld() && !isDead) {
      e.preventDefault();
      if (!minigunBraceHeld) { minigunBraceHeld = true; minigunBraceStartedAt = Date.now(); }      // (not on key repeat: the warm-up counts from the first press)
      resetMinigunSpool();
      return;
    }
    // 🅴 One key, two jobs, and they never collide: if what you're holding has an
    // ability it fires that, otherwise E aims down sights as it always did.
    // Abilities only exist on things that can't aim anyway (see hasAbility), so
    // no weapon ever wants both from this key.
    const _held = heldItem();
    if (hasAbility(_held) && !isDead) {
      // C4 keeps its special case: if charges are out, E blows them.
      if (myC4s().length > 0 && activeSlot === 'support'
          && SUPPORT_ITEMS[selectedSupportIdx]?.id === 'c4') detonateAllC4();
      else activateAbility();
      return;
    }
    if (e.repeat) return;   // held down, the key goes on repeating: what follows goes back and forth
    // Switchblade Gun: in split state, E toggles pistol ↔ knife instead of ADS
    if (activeSlot === 'primary' && currentWeapon?.id === 'switchblade_gun' && !switchbladeCharged) {
      switchbladeMode = (switchbladeMode === 'pistol') ? 'knife' : 'pistol';
      showAnnouncement(switchbladeMode.toUpperCase(), switchbladeMode === 'knife' ? 'Melee · 50 dmg' : 'Ranged · 50 dmg', '#cc66ff', 900);
      updateSwitchbladeHUD();
    } else {
      if (GAMEPLAY_SETTINGS.adsMode === 'hold') setADS(true);
      else toggleADS();
    }
  }
  // 🛋️ F in the lobby: start the duel pad you're on, or challenge the nearest cast
  // member to a 1V1 — BUT the trashcan (weapon swap) always takes priority when near it.
  if (e.code==='KeyF' && !e.repeat && !isDead && modeRules().use?.()) { e.preventDefault(); return; }   // what the mode has lying or standing there
  if (e.code==='KeyF' && inLobby && !nearTrashcan && !e.repeat) { e.preventDefault(); lobbyInteract(); return; }
  if (e.code==='KeyF' && nearTrashcan && !isDead && !fixedKitModeActive()) { showLoadoutScreen('swap'); }   // (a bin in the range: never in a match)
  // F = leave the admin's gunship
  if (e.code === 'KeyF' && !nearTrashcan && !isDead && pilotedVehicle?.type === 'gunship' && !e.repeat) { e.preventDefault(); exitVehicle(); }
  if (e.code === 'KeyG') {
    // Legacy alias — E is the documented key now, but G still works.
    // C4: if any are placed, G detonates them all instead of triggering ability
    if (myC4s().length > 0 && activeSlot === 'support' && SUPPORT_ITEMS[selectedSupportIdx]?.id === 'c4') {
      detonateAllC4();
    } else {
      activateAbility();
    }
  }
  // 🔪 B — quick melee. Also on the middle mouse button, below.
  if (e.code === 'KeyB' && !e.repeat && !isDead
      && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); quickMelee(); return; }
  if (e.code==='Digit1' || e.code==='Digit2' || e.code==='Digit3' || e.code==='Digit4') {
    if (window.PVP_LOBBY_MENU?.key(e.code)) return;   // 🛋️ in the lobby 1 2 3 are the bottom bar
    // Choosing a slot yourself cancels a quick-melee return — you meant it.
    _quickMeleeReturn = null;
    // 🎲 Dice Duel / Weapon Roulette: 1 and 2 are the two things the dice gave you; 3 and 4 are nothing.
    if (rngKit()) { if (e.code === 'Digit1') rngSwitchHand(0); else if (e.code === 'Digit2') rngSwitchHand(1); return; }
    if (!loadoutReady()) return;
    takeSlot(HELD_SLOTS[e.code.slice(-1) - 1]);
  }
});
document.addEventListener('keyup', e => {
  keys[e.code] = false;
  if (e.code==='Tab') showScoreboard(false);
  if (e.code === 'KeyE') minigunBraceHeld = false;
  if (e.code === 'KeyR') window.PVP_TETHER_WEAPONS?.reelHold(false);
  if (e.code === 'KeyE' || e.code === 'KeyG') releaseHeldAbility();           // the instant you let go, a rev stops
  if (e.code === 'KeyE' && GAMEPLAY_SETTINGS.adsMode === 'hold'
      && isADS && activeSlot !== 'melee' && activeSlot !== 'support') {
    setADS(false);
  }
});
// A key or button that comes up while the window is not looking never says so: leaving lets go of all of them. (You used to come back
// to find yourself still running, still firing.)
function letGoOfEverything() {
  for (const code in keys) keys[code] = false;
  shooting = false; crossbowCharging = false; _touchAbilityDown = false; minigunBraceHeld = false;
  resetMinigunSpool(); releaseHeldAbility(); releaseFragCook(true);
  if (_bowShot?.hold && !_bowShot.loosedAt) endBowDraw();
  if (isADS && GAMEPLAY_SETTINGS.adsMode === 'hold') setADS(false);
}
window.addEventListener('blur', letGoOfEverything);
document.addEventListener('visibilitychange', () => { if (document.hidden) letGoOfEverything(); });
document.addEventListener('mousedown', e => {
  if(liveLoadoutOpen())return;
  if (SOCIAL_VIEW.mode) {
    if (SOCIAL_VIEW.mode === 'emote') stopSocialView();
    return;
  }
  if (inLobby && !spectatorState && !pilotedVehicle) return;   // 🛋️ no weapon to click with
  // Spectator: any click cycles to next ally
  // Middle mouse is quick melee, which is where most shooters put it.
  // With the cursor free, a click on UI (a loadout card, ⚙) is not a shot: only the game view, or
  // anything while the pointer is locked (then every click lands on the canvas anyway) (#25).
  const aimed = pointerLocked || onGameView(e.target);
  if (e.button === 1 && !isDead && gameStarted && aimed) { e.preventDefault(); quickMelee(); return; }
  if (spectatorState && aimed && e.button === 0) { spectatorCycle(1); return; }
  // Mortar: LMB fires a grenade instead of the equipped weapon
  // Vehicle: LMB fires the vehicle's gun
  if (pilotedVehicle?.vv) return;   // (public/vehicles.js listens for its own two triggers)
  if (pilotedVehicle && e.button === 0) { fireVehicleGun(); return; }
  if (spectatorState && aimed && e.button === 2) { spectatorCycle(-1); return; }
  if (e.button===2 && aimed && activeSlot==='primary' && currentWeapon?.id==='harpoon_gun') {
    e.preventDefault();window.PVP_TETHER_WEAPONS?.recall();return;
  }
  if(e.button===2&&aimed&&activeSlot==='primary'&&currentWeapon?.id==='hellfire'){
    e.preventDefault();fireHellfireCore();return;
  }
  if (e.button !== 0 || !aimed) return;
  shooting = true;
  // Crossbow charge: start charging instead of shooting
  // Any weapon whose EQUIPPED ability is a charge draws instead of firing — the
  // crossbow was hardcoded here, which meant the marketplace's Charge Shot could
  // never work on anything else, and could never be turned OFF on the crossbow.
  if (activeSlot === 'primary' && !isDead && gameStarted
      && equippedAbility(currentWeapon)?.type === 'charge') {
    crossbowCharging    = true;
    crossbowChargeStart = Date.now();
    return; // don't fire yet
  }
  tryUseActive();
});
document.addEventListener('mouseup', e => {
  if (e.button === 0) releaseFragCook();
}, true);
document.addEventListener('mouseup', e => {
  if (e.button !== 0) return;
  shooting = false;
  window.PVP_SUPERNOVA?.release();
  releaseBowDraw();
  resetMinigunSpool();
  if (crossbowCharging) {
    crossbowCharging = false;
    if (currentWeapon?.id === 'railgun') fireRailgunCharge();
    else fireCrossbowCharge();
  }
});

