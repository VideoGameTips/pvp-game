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

  // ── What every window is made of ──
  // open(id, title, what is in it): the window, the only one open. The same one again (a setting was changed) stays where it was scrolled to.
  // row / slide / toggle / seg / link / table give HTML; on() and slides() say what happens. back: the window an arrow leads to.
  const icon = window.PVP_ICON;
  function open(id, title, html, { wide, back, closing, cls = '' } = {}) {
    closeOtherDialogs(id);
    let el = document.getElementById(id);
    if (!el) { el = document.createElement('section'); el.id = id; el.setAttribute('role', 'dialog'); document.body.appendChild(el); }
    const at = visible(el) ? el.scrollTop : 0, close = () => { closing?.(); el.style.display = 'none'; };
    el.className = 'win' + (wide ? ' wide' : '') + (cls ? ' ' + cls : ''); el.setAttribute('aria-label', title); el.style.display = 'block';
    el.innerHTML = `<header class="win-head">${back ? `<button type="button" class="win-back" aria-label="Back">${icon('back')}</button>` : ''}<h2>${title}</h2><button type="button" class="win-x close" aria-label="Close">${icon('close')}</button></header>${html}`;
    el.scrollTop = at;
    el.querySelector('.win-x').onclick = close;
    if (back) el.querySelector('.win-back').onclick = () => { close(); back(); };
    return el;
  }
  const row = (label, control, note = '') => `<div class="set"><span>${label}${note ? `<small>${note}</small>` : ''}</span>${control}</div>`;
  const toggle = (attrs, on) => `<button type="button" class="switch" role="switch" aria-checked="${!!on}" ${attrs}><i></i></button>`;
  const seg = (name, options, now) => `<div class="seg">${options.map(([v, label]) => `<button type="button" data-${name}="${v}"${now === undefined ? '' : ` aria-pressed="${String(v) === String(now)}"`}>${label}</button>`).join('')}</div>`;
  const SHOW = {};                                             // how the number beside a slider is written
  const slide = (key, label, min, max, step, value, show, extra = '') => { SHOW[key] = show; return `<label class="set range"><span>${label}${extra}</span><output data-no-i18n>${show(value)}</output><input type="range" data-slide="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`; };
  const link = (to, ico, label) => `<button type="button" data-go="${to}">${icon(ico)}<span>${label}</span>${icon('open')}</button>`;
  const table = (head, rows, mark = -1) => `<div class="win-table"><table><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map((r, i) => `<tr${i === mark ? ' class="mark"' : ''}>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const on = (el, name, fn) => { for (const b of el.querySelectorAll(`[data-${name}]`)) b.addEventListener('click', () => fn(b.dataset[name], b)); };
  const slides = (el, fn) => { for (const input of el.querySelectorAll('[data-slide]')) { const show = SHOW[input.dataset.slide]; input.addEventListener('input', () => { const v = parseFloat(input.value); input.parentElement.querySelector('output').textContent = show(v); fn(input.dataset.slide, v); }); } };
  window.PVP_UI = { open, icon, row, toggle, seg, slide, link, table, on, slides };

  window.PVP_WINDOWS = { top, close: () => { const el = top(); if (el) (closer(el) || { click() { el.style.display = 'none'; } }).click(); return !!el; } };
})();
