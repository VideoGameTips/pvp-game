// Every window of the game behaves alike: Esc closes the one on top, exactly as its ✕ does.
// (One window at a time is closeOtherDialogs in game.js; how big the words in them are is windows.css.)
//
// Loaded last on purpose. Whoever listens for Esc itself hears it first: a key being changed, the
// ranked panel, the stealth collection, the menus of the boss runs.
(() => {
  'use strict';
  // Besides the dialogs of game.js. The loadout screen after a death is no window: its button there leaves the match.
  const SCREENS = ['loadout-screen', 'shop-screen', 'battle-sim', 'theater-overlay'];
  // These have a way of their own with Esc, or must be answered.
  const OWN = '.ui-dialog-wrap, dialog[open], #vchat-box, #skin-case-opening, #map-pick, #pvp-searching';

  const visible = el => !!el && !el.hidden && getComputedStyle(el).display !== 'none';
  const closer = el => [...el.querySelectorAll('button')].find(b =>
    /-(close|exit|exit-btn)$/.test(b.id) || /(^|[\s-])close(\s|$)|(^|\s)rk-x(\s|$)/.test(b.className) || /^[✕×✖]$/.test(b.textContent.trim()));

  // The window you see: the highest one, and of two equally high ones the later.
  function top() {
    let best = null, bestZ = -Infinity;
    for (const id of [...DIALOG_IDS, ...SCREENS]) {
      const el = document.getElementById(id);
      if (!visible(el) || (id === 'loadout-screen' && loadoutMode === 'death')) continue;
      const z = Number(getComputedStyle(el).zIndex) || 0;
      if (z >= bestZ) { best = el; bestZ = z; }
    }
    return best;
  }

  addEventListener('keydown', e => {
    if (e.code !== 'Escape' || e.repeat || e.defaultPrevented || e.isComposing) return;
    if (document.body.classList.contains('killcam-on') || window.PVP_LOBBY_CASE?.active) return;
    if ([...document.querySelectorAll(OWN)].some(visible)) return;
    const el = top();
    if (!el) return;
    if (el.id === 'battle-sim' && ['running', 'paused'].includes(el.dataset.phase)) return;   // there Esc is the pause key
    e.preventDefault(); e.stopImmediatePropagation();                                         // on the mode screen below, Esc means "back to the lobby"
    const button = closer(el);
    if (button) button.click(); else el.style.display = 'none';
  }, true);

  window.PVP_WINDOWS = { top, close: () => { const el = top(); if (el) (closer(el) || { click() { el.style.display = 'none'; } }).click(); return !!el; } };
})();
