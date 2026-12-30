// ── Mobile controls ────────────────────────────────────────────────────────
const joystickBase  = document.getElementById('joystick-base');
const joystickThumb = document.getElementById('joystick-thumb');
const JOYSTICK_RADIUS = 48;
const TOUCH_SENS = 0.006;

// Show mobile UI immediately on touch devices
if (navigator.maxTouchPoints > 0 || 'ontouchstart' in window) {
  document.getElementById('mobile-controls').classList.add('active');
  document.body.classList.add('touch-ui'); // the phone HUD layout in index.html
  document.getElementById('controls-hint').style.display = 'none';
  applyTouchScale();                       // ⚙ → BUTTON SIZE (#29)
}

// Button IDs that should NOT trigger look/joystick. Jump / slide / crouch were missing,
// so pressing them on a phone also swung the camera.
const BTN_IDS = new Set(['btn-fire','btn-ads','btn-reload-mobile','btn-interact','btn-jump','btn-slide','btn-crouch','btn-ability','btn-dice']);

let joyTouchId  = null, joyOrigin = { x: 0, y: 0 };
let lookTouchId = null, lastLookPos = null;

function isButton(el) {
  while (el) { if (BTN_IDS.has(el.id)) return true; el = el.parentElement; }
  return false;
}

// Only a touch that starts on the game view — the 3D canvas or the touch controls — steers and
// has its default cancelled. One that starts on a menu, panel or dialog is left alone so the
// tap becomes a click: cancelling every touch mid-match is what left in-match menus dead on
// phones (the ⚙ panel couldn't even be closed, #19; the end screen, #13).
function onGameView(el) {
  return el === renderer.domElement || !!(el && el.closest && el.closest('#mobile-controls'));
}

document.addEventListener('touchstart', e => {
  if (!gameStarted || !onGameView(e.target)) return;
  e.preventDefault();
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (isButton(e.target)) continue;           // buttons handle themselves
    const leftSide = t.clientX < window.innerWidth * 0.45;
    if (leftSide && joyTouchId === null) {
      joyTouchId = t.identifier;
      joyActive  = true;
      joyOrigin  = { x: t.clientX, y: t.clientY };
      joystickBase.style.left    = t.clientX + 'px';
      joystickBase.style.top     = t.clientY + 'px';
      joystickBase.style.display = 'block';
    } else if (!leftSide && lookTouchId === null) {
      lookTouchId = t.identifier;
      lastLookPos = { x: t.clientX, y: t.clientY };
    }
  }
}, { passive: false });

document.addEventListener('touchmove', e => {
  if (!gameStarted || !onGameView(e.target)) return; // a drag inside a panel scrolls the panel
  e.preventDefault();
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (t.identifier === joyTouchId) {
      let dx = t.clientX - joyOrigin.x;
      let dy = t.clientY - joyOrigin.y;
      const dist = Math.sqrt(dx*dx + dy*dy);
      const R = JOYSTICK_RADIUS * joySizeMult();     // ⚙ → 🎮 CONTROLS → JOYSTICK SIZE
      if (dist > R) { dx *= R/dist; dy *= R/dist; }
      joyDir.x = dx / R;
      joyDir.y = dy / R;
      joystickThumb.style.left = (50 + joyDir.x * 50) + '%';
      joystickThumb.style.top  = (50 + joyDir.y * 50) + '%';
    } else if (t.identifier === lookTouchId) {
      euler.y -= (t.clientX - lastLookPos.x) * TOUCH_SENS * lookSensMult();
      euler.x -= (t.clientY - lastLookPos.y) * TOUCH_SENS * lookSensMult();
      euler.x  = Math.max(-Math.PI/2.2, Math.min(Math.PI/2.2, euler.x));
      camera.quaternion.setFromEuler(euler);
      lastLookPos = { x: t.clientX, y: t.clientY };
    }
  }
}, { passive: false });

function endStickOrLook(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) {
      joyTouchId = null; joyActive = false; joyDir = { x: 0, y: 0 };
      joystickBase.style.display = 'none';
      joystickThumb.style.left = '50%'; joystickThumb.style.top = '50%';
    }
    if (t.identifier === lookTouchId) { lookTouchId = null; lastLookPos = null; }
  }
}
document.addEventListener('touchend', endStickOrLook);
document.addEventListener('touchcancel', endStickOrLook);

// ── Buttons ────────────────────────────────────────────────────────────────
const btnFire = document.getElementById('btn-fire');
let fireTouchId = null;
btnFire.addEventListener('touchstart', e => {
  e.stopPropagation(); e.preventDefault();
  if (fireTouchId!==null || !e.changedTouches.length) return;
  fireTouchId = e.changedTouches[0].identifier;
  btnFire.classList.add('pressed');
  if (pilotedVehicle) fireVehicleGun();           // piloting: FIRE is the vehicle's gun / the mortar, like LMB (#23)
  else { shooting = true; tryUseActive(); }
  // 🔫 Let the firing thumb ALSO aim: register this touch as the look touch
  // (if no other finger is already looking) so the player can drag straight
  // off the fire button to track a target while holding fire. Touchmove/cancel
  // bubble to the document look handlers; touchend below releases it.
  if (lookTouchId === null && e.changedTouches.length) {
    const t = e.changedTouches[0];
    lookTouchId = t.identifier;
    lastLookPos = { x: t.clientX, y: t.clientY };
  }
}, { passive:false });
function endFireTouch(e) {
  e.stopPropagation();
  if (!Array.from(e.changedTouches).some(t=>t.identifier===fireTouchId)) return;
  fireTouchId = null;
  shooting = false; btnFire.classList.remove('pressed');
  window.PVP_SUPERNOVA?.release(e.type==='touchcancel');
  if (e.type !== 'touchcancel') releaseBowDraw();
  resetMinigunSpool();
  releaseFragCook(e.type==='touchcancel');
  // Release the look touch if it was the firing thumb (document touchend never
  // sees this touch because of stopPropagation, so clear it here).
  for (let i = 0; i < e.changedTouches.length; i++) {
    if (e.changedTouches[i].identifier === lookTouchId) { lookTouchId = null; lastLookPos = null; }
  }
}
btnFire.addEventListener('touchend', endFireTouch, { passive:false });
btnFire.addEventListener('touchcancel', endFireTouch, { passive:false });
window.addEventListener('blur', () => {
  if (fireTouchId===null) return;
  if (lookTouchId===fireTouchId) { lookTouchId=null; lastLookPos=null; }
  fireTouchId=null; shooting=false; btnFire.classList.remove('pressed'); resetMinigunSpool();
});

document.getElementById('btn-ads').addEventListener('touchstart', e => {
  e.stopPropagation(); e.preventDefault();
  toggleADS();
  document.getElementById('btn-ads').classList.toggle('active-ads', isADS);
}, { passive:false });

document.getElementById('btn-reload-mobile').addEventListener('touchstart', e => {
  e.stopPropagation(); e.preventDefault();
  if (activeSlot !== 'primary' && activeSlot !== 'secondary') return;
  if (currentWeapon?.id==='harpoon_gun') { window.PVP_TETHER_WEAPONS?.reel();return; }
  const pool = weaponAmmo[currentWeaponIdx];
  if (reloading) tryActiveReload();
  else if(currentWeapon.noReload)weaponModels[currentWeaponIdx]?._cosmeticReload?.();
  else if (!currentWeapon.noReload && pool.ammo < currentWeapon.mag && pool.reserve > 0) startReload();
}, { passive:false });

// In-game slot taps
['ws-primary','ws-secondary','ws-melee','ws-support'].forEach((id, slotIdx) => {
  const el = document.getElementById(id);
  if (!el) return;
  const handler = e => {
    e.stopPropagation(); e.preventDefault();
    if (!gameStarted || !loadoutReady()) return;
    if (rngKit()) { if (slotIdx < 2) rngSwitchHand(slotIdx); return; }   // 🎲 the two things the dice gave you
    takeSlot(HELD_SLOTS[slotIdx]);
  };
  el.addEventListener('click', handler);
  el.addEventListener('touchstart', handler, { passive: false });
});

// Trashcan interact button (mobile)
const btnInteract = document.getElementById('btn-interact');
if (btnInteract) {
  // Same two jobs as the F key: swap loadout at a trashcan, or start / accept a lobby duel.
  const interact = () => {
    if (window.PVP_BACKROOMS?.active) { window.PVP_BACKROOMS.interact(); return; }
    if (modeRules().use?.()) return;
    const pilot = pilotableHere();
    if (pilot === 'exit') exitVehicle();
    else if (nearTrashcan && !isDead && gameStarted && !fixedKitModeActive()) showLoadoutScreen('swap');
    else if (pilot === 'veh') window.PVP_VEHICLES.interact();
    else if (inLobby && (lobbyPadHere || lobbyServiceHere)) lobbyInteract();
  };
  btnInteract.addEventListener('touchstart', e => { e.stopPropagation(); e.preventDefault(); interact(); }, { passive: false });
  btnInteract.addEventListener('click', interact);
}

// ⚡ The E key, as a button. Touch had no way to fire an item's ability or blow placed
// C4 at all — 143 items carry one (#30). Same two jobs, same order as the keydown.
const btnAbility = document.getElementById('btn-ability');
if (btnAbility) {
  const useAbility = () => {
    if (!gameStarted || isDead) return;
    if (myC4s().length > 0 && activeSlot === 'support' && SUPPORT_ITEMS[selectedSupportIdx]?.id === 'c4') detonateAllC4();
    else activateAbility();
  };
  btnAbility.addEventListener('touchstart', e => { e.stopPropagation(); e.preventDefault(); _touchAbilityDown = true; useAbility(); }, { passive: false });
  const letGo = () => { _touchAbilityDown = false; releaseHeldAbility(); };
  btnAbility.addEventListener('touchend', letGo); btnAbility.addEventListener('touchcancel', letGo);
  btnAbility.addEventListener('click', useAbility);
}

// 🎲 The dice button (Dice Duel only; index.html shows it while body.dice-on).
const btnDice = document.getElementById('btn-dice');
if (btnDice) {
  const roll = e => { e?.preventDefault?.(); e?.stopPropagation?.(); btnDice.classList.add('pressed'); setTimeout(() => btnDice.classList.remove('pressed'), 140); diceRollMe(); };
  btnDice.addEventListener('touchstart', roll, { passive: false });
  btnDice.addEventListener('click', roll);
}

// ── ✋ Touch control layout ──────────────────────────────────────────────────────────
// Every button can be dragged somewhere else (⚙ → 🎮 CONTROLS → MOVE BUTTONS). A move is stored as an
// offset from the button's own default place, in cluster pixels (the unit --tbs scales), once for
// landscape ('l') and once for portrait ('p') — the two layouts have different thumb room.
const TC_BTN_IDS = ['btn-fire', 'btn-ads', 'btn-reload-mobile', 'btn-jump', 'btn-slide', 'btn-crouch', 'btn-interact', 'btn-ability', 'btn-dice'];
let TOUCH_LAYOUT = { l: {}, p: {} };
try {
  const saved = JSON.parse(localStorage.getItem('pvp_touch_layout') || 'null');
  if (saved && typeof saved === 'object') TOUCH_LAYOUT = { l: saved.l || {}, p: saved.p || {} };
} catch (e) {}
function saveTouchLayout() { try { localStorage.setItem('pvp_touch_layout', JSON.stringify(TOUCH_LAYOUT)); } catch (e) {} }
const tcOrient = () => window.innerWidth >= window.innerHeight ? 'l' : 'p';
const tcScale = () => parseFloat(document.documentElement.style.getPropertyValue('--tbs')) || 1;
const tcEditing = () => document.body.classList.contains('tc-editing');
// How far (screen px) a button sticks out past the screen edge, as the shift that would bring it back.
function tcClamp(el) {
  const r = el.getBoundingClientRect();
  if (!r.width) return null;                       // not shown right now (⚡ / SWAP between uses)
  const m = 4, vw = window.innerWidth, vh = window.innerHeight;
  let dx = 0, dy = 0;
  if (r.left < m) dx = m - r.left; else if (r.right > vw - m) dx = vw - m - r.right;
  if (r.top < m) dy = m - r.top; else if (r.bottom > vh - m) dy = vh - m - r.bottom;
  return dx || dy ? { dx, dy } : null;
}
// Put the saved offset on a button, pulling it back on screen if this screen is smaller than the one it was set on.
function tcPlace(el, off) {
  const k = tcScale();
  let x = off ? off.x : 0, y = off ? off.y : 0;
  el.style.translate = off ? `${x}px ${y}px` : '';
  const c = tcClamp(el);
  if (c) { x += c.dx / k; y += c.dy / k; el.style.translate = `${x}px ${y}px`; }
  return { x, y };
}
function applyTouchLayout() {
  if (!isTouchUI()) return;
  const lay = TOUCH_LAYOUT[tcOrient()] || {};
  for (const id of TC_BTN_IDS) { const el = document.getElementById(id); if (el) tcPlace(el, lay[id]); }
}
if (isTouchUI()) {
  applyTouchLayout();
  window.addEventListener('resize', () => { applyTouchScale(); applyTouchLayout(); });
  window.addEventListener('orientationchange', () => setTimeout(() => { applyTouchScale(); applyTouchLayout(); }, 120));
}

// Dragging. Everything is caught in the capture phase on #mobile-controls while editing, so no button
// fires (FIRE would shoot, JUMP would jump) and the stick / look handlers on the document never see it.
(function wireTouchLayoutEdit() {
  const root = document.getElementById('mobile-controls');
  if (!root) return;
  let drag = null;
  const pt = (e, id) => {
    if (!e.changedTouches) return e;
    for (const t of e.changedTouches) if (id === undefined || t.identifier === id) return t;
    return null;
  };
  const down = e => {
    if (!tcEditing()) return;
    e.stopPropagation(); e.preventDefault();
    if (drag) return;
    const el = e.target.closest && e.target.closest('#mobile-controls .tc > div');
    if (!el || !TC_BTN_IDS.includes(el.id)) return;
    const p = pt(e); if (!p) return;
    const o = (TOUCH_LAYOUT[tcOrient()] || {})[el.id] || { x: 0, y: 0 };
    drag = { el, id: el.id, sx: p.clientX, sy: p.clientY, ox: o.x, oy: o.y, tid: p.identifier, cur: null };
    el.classList.add('tc-grab');
  };
  const move = e => {
    if (!tcEditing()) return;
    e.stopPropagation(); e.preventDefault();
    if (!drag) return;
    const p = pt(e, drag.tid); if (!p) return;
    const k = tcScale();
    drag.cur = tcPlace(drag.el, { x: drag.ox + (p.clientX - drag.sx) / k, y: drag.oy + (p.clientY - drag.sy) / k });
  };
  const up = e => {
    if (!tcEditing()) return;
    e.stopPropagation(); if (e.cancelable) e.preventDefault();
    if (!drag || (e.changedTouches && !pt(e, drag.tid))) return;
    if (drag.cur) {
      (TOUCH_LAYOUT[tcOrient()] || (TOUCH_LAYOUT[tcOrient()] = {}))[drag.id] = { x: Math.round(drag.cur.x * 10) / 10, y: Math.round(drag.cur.y * 10) / 10 };
      saveTouchLayout();
    }
    drag.el.classList.remove('tc-grab'); drag = null;
  };
  for (const [ev, fn] of [['touchstart', down], ['touchmove', move], ['touchend', up], ['touchcancel', up], ['mousedown', down]]) {
    root.addEventListener(ev, fn, { capture: true, passive: false });
  }
  root.addEventListener('click', e => { if (tcEditing()) { e.stopPropagation(); e.preventDefault(); } }, true);
  window.addEventListener('mousemove', e => { if (drag) move(e); });   // a mouse keeps dragging off the button
  window.addEventListener('mouseup', e => { if (drag) up(e); });
})();

function enterTouchEdit() {
  closeOtherDialogs();
  document.body.classList.add('tc-editing');
  let bar = document.getElementById('tc-edit-bar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'tc-edit-bar'; document.body.appendChild(bar); }
  bar.style.display = 'flex';
  bar.innerHTML = `<b class="tc-edit-hint">DRAG A BUTTON TO MOVE IT</b>
    <label>SIZE <input id="tc-edit-size" type="range" min="0.7" max="1.5" step="0.05" value="${_touchNum(GAMEPLAY_SETTINGS.touchScale, 0.7, 1.5)}"></label>
    <button id="tc-edit-reset" class="btn" type="button">RESET</button><button id="tc-edit-done" class="btn main" type="button">DONE</button>`;
  document.getElementById('tc-edit-size').addEventListener('input', e => {
    GAMEPLAY_SETTINGS.touchScale = parseFloat(e.target.value);
    saveGameplaySettings(); applyTouchScale(); applyTouchLayout();
  });
  document.getElementById('tc-edit-reset').addEventListener('click', () => {
    TOUCH_LAYOUT[tcOrient()] = {}; saveTouchLayout(); applyTouchLayout();
  });
  document.getElementById('tc-edit-done').addEventListener('click', exitTouchEdit);
}
function exitTouchEdit() {
  document.body.classList.remove('tc-editing');
  const bar = document.getElementById('tc-edit-bar');
  if (bar) bar.style.display = 'none';
  applyTouchLayout();
  openTouchControlsPanel();
}

// CROUCH: tap to go down, tap again to stand. The left thumb is on the stick, so a button that only works
// while it is held could never be used on the move; ⚙ → 🎮 CONTROLS can turn it back into hold-to-crouch.
const _crouchBtn = document.getElementById('btn-crouch');
function setMobileCrouch(on) {
  window._mobileCrouch = !!on;
  if (_crouchBtn) _crouchBtn.classList.toggle('latched', !!on);
}
window._setMobileCrouch = setMobileCrouch;
if (_crouchBtn) {
  const down = e => {
    e?.preventDefault?.(); e?.stopPropagation?.();
    if (GAMEPLAY_SETTINGS.crouchMode === 'hold') { _crouchBtn.classList.add('pressed'); setMobileCrouch(true); return; }
    setMobileCrouch(!window._mobileCrouch);
    _crouchBtn.classList.add('pressed');
    setTimeout(() => _crouchBtn.classList.remove('pressed'), 120);
  };
  const up = e => {
    e?.preventDefault?.();
    if (GAMEPLAY_SETTINGS.crouchMode !== 'hold') return;
    _crouchBtn.classList.remove('pressed'); setMobileCrouch(false);
  };
  _crouchBtn.addEventListener('touchstart', down, { passive: false });
  _crouchBtn.addEventListener('touchend', up, { passive: false });
  _crouchBtn.addEventListener('touchcancel', up, { passive: false });
  _crouchBtn.addEventListener('mousedown', down);
  _crouchBtn.addEventListener('mouseup', up);
  _crouchBtn.addEventListener('mouseleave', up);
}
// Slide is a tap = one slide burst. It latches (see updateMovement) rather than pulsing for 100 ms.
const _slideBtn = document.getElementById('btn-slide');
if (_slideBtn) {
  const trigger = e => {
    e?.preventDefault?.(); e?.stopPropagation?.();
    _slideBtn.classList.add('pressed');
    window._mobileSlide = true;
    window._mobileSlideAt = Date.now();
    setTimeout(() => _slideBtn.classList.remove('pressed'), 160);
  };
  _slideBtn.addEventListener('touchstart', trigger, { passive: false });
  _slideBtn.addEventListener('mousedown',  trigger);
}
// Jump is edge-triggered, not held — single tap = single jump
const _jumpBtn = document.getElementById('btn-jump');
if (_jumpBtn) {
  const trigger = e => {
    e?.preventDefault?.(); e?.stopPropagation?.();
    _jumpBtn.classList.add('pressed');
    // JUMP stands you up first: a jump is refused while crouched, so a latched crouch would swallow the tap.
    if (window._mobileCrouch && GAMEPLAY_SETTINGS.crouchMode !== 'hold') setMobileCrouch(false);
    window._mobileJump = true;
    if (gameStarted && !pilotedVehicle) doJump(false);   // (in a helicopter JUMP climbs instead: _mobileUp)
    // …and the tap expires: it used to stay queued if it could not be used (in the air), and then jump on landing.
    clearTimeout(window._mobileJumpT);
    window._mobileJumpT = setTimeout(() => { window._mobileJump = false; }, 180);
    setTimeout(() => _jumpBtn.classList.remove('pressed'), 120);
  };
  _jumpBtn.addEventListener('touchstart', trigger, { passive: false });
  _jumpBtn.addEventListener('mousedown',  trigger);
  // …and a held state: holding JUMP climbs in the helicopter (#23)
  const hold = on => e => { window._mobileUp = on; };
  _jumpBtn.addEventListener('touchstart', hold(true), { passive: true });
  _jumpBtn.addEventListener('mousedown', hold(true)); // the release side listens for mouseup too
  for (const ev of ['touchend', 'touchcancel', 'mouseup', 'mouseleave']) _jumpBtn.addEventListener(ev, hold(false));
}

document.addEventListener('contextmenu', e => e.preventDefault());
