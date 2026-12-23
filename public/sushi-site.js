// 🍣 On sushigamelab.com every game wears the site's bar: the way back, the rankings, the language, the account.
// The bar is the site's own file (/sushi.js, its manual is docs/game-standard.md over there). This file only fetches it
// and tells it what this game is doing. Anywhere else (itch.io, the zip, a server with the game at its root) it does nothing.
(() => {
  'use strict';
  if (!location.pathname.startsWith('/pvp/') || /[?&]vxplay=/.test(location.search)) return;
  const page = document.documentElement;
  try { window.PVP_SITE_LANG = localStorage.getItem('sglLang'); } catch (e) {}

  const bar = document.createElement('script');
  bar.src = '/sushi.js';
  bar.dataset.game = 'pvp';
  bar.dataset.corner = 'none';                       // in the game its button is on the lobby's bar and in ⚙
  bar.onload = () => { page.classList.add('on-sushi'); follow(true); };
  document.head.appendChild(bar);

  // Signed in over there: the first screen does not show the nickname form at all (start-screen.css).
  window.addEventListener('sgl:authchange', e => page.classList.toggle('sushi-in', !!e.detail));

  // One language for the site and all its games, whichever side changes it.
  window.addEventListener('sgl:langchange', e => { window.PVP_SITE_LANG = e.detail; window.I18N?.setLang(e.detail); });
  document.addEventListener('langchange', e => window.Sushi?.setLang(e.detail));

  // On the first screen the bar is there; in the game it is put away until somebody asks for it.
  let onStart = null;
  function follow(again) {
    if (!document.body || !window.Sushi) return;
    const now = document.body.classList.contains('login-open');
    if (now !== onStart || again === true) { onStart = now; now ? window.Sushi.show() : window.Sushi.hide(); }
  }
  document.addEventListener('DOMContentLoaded', () => { follow(); new MutationObserver(follow).observe(document.body, { attributes: true, attributeFilter: ['class'] }); });
})();
