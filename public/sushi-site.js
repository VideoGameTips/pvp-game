// 🍣 On sushigamelab.com every game wears the site's bar: the way back, the rankings, the language, the account.
// The bar is the site's own file (/sushi.js, its manual is docs/game-standard.md over there). This file only fetches it
// and tells it what this game is doing. Anywhere else (itch.io, the zip, a server with the game at its root) it does nothing.
(() => {
  'use strict';
  if (!new URL(document.baseURI).pathname.startsWith('/pvp/') || /[?&]vxplay=/.test(location.search)) return;      // (/hill/ and the others say <base href="/pvp/">)
  const page = document.documentElement;
  page.classList.add('sushi-asking');                // the first screen waits a moment for who is there (sushi-login.js)
  page.style.setProperty('--sushi-bar', '48px');     // the room the bar is going to take, so that nothing moves when it comes
  try { window.PVP_SITE_LANG = localStorage.getItem('sglLang'); } catch (e) {}

  // Who is there? Asked before the ninety files of the game are, so that the answer is here when the first screen is.
  // POST /auth/sushi in server.js; without `link` or `create` it only looks. `saved`: the account this browser remembers.
  const saved = () => { try { const { username, password } = JSON.parse(localStorage.getItem('pvp_user')); return username && password ? { username, password } : null; } catch (e) { return null; } };
  const ask = body => fetch('/auth/sushi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(6000) }).then(r => r.json()).catch(() => null);
  window.PVP_SITE = { saved, ask, answer: ask({ saved: saved() }) };

  const bar = document.createElement('script');
  bar.src = '/sushi.js';
  bar.fetchPriority = 'high';                        // small, and at the top of the first screen: before the game's own files
  bar.dataset.game = window.PVP_GAMES[window.PVP_GAME || 'arena'].slug;
  bar.dataset.corner = 'none';                       // in the game its button is on the lobby's bar and in ⚙
  bar.onload = () => { page.classList.add('on-sushi'); follow(true); };
  document.head.appendChild(bar);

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
