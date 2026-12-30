// ── 🍣 Sushi ID on the first screen ─────────────────────────────────────────
// Signed in on sushigamelab.com → no nickname and no password here: this screen shows your name and waits for PLAY.
// It never goes on by itself. The first time there is one question: is the save this browser already has yours, or do
// you start a new one? The server side, and what is stored, is in /sushi-login.js. Not signed in, not on our own site,
// or the account service is down: the nickname form, as always. The look is in start-screen.css.
// This file runs long before game.js is there (index.html), so that the screen is right at once. Only PLAY needs the game.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const screen = $('overlay'), enter = $('sushi-enter'), first = $('sushi-main'), second = $('sushi-other'), back = $('sushi-back');
  const { saved, ask } = window.PVP_SITE || {};         // (sushi-site.js) itch.io, file://, a test map: not there, only the form
  const ready = new Promise(done => { if (document.readyState !== 'loading') done(); else document.addEventListener('DOMContentLoaded', done); });
  const inTheGame = () => !document.body.classList.contains('login-open') || typeof startGame === 'function' && !!startGame.busy;
  const say = (text, color) => { $('auth-status').textContent = text; $('auth-status').style.color = color || ''; };
  const OPENING = 'Opening the game…', go_ = () => window.PVP_GO || 'PLAY';      // (JOIN for somebody with a friend's link: friends-door.js)

  // Which of the four games this is (which-game.js).
  const GAME = window.PVP_GAME || 'arena', { name: TITLE, line: LINE } = window.PVP_GAMES[GAME];
  if (GAME !== 'arena') screen.querySelector('h1').textContent = TITLE;      // (the arena has its logo there)
  $('tagline').textContent = LINE;

  let who;                         // the name on sushigamelab.com the screen was drawn for; null: nobody, undefined: not known yet
  let connecting = false;          // "I played here before": the next password sign-in is connected
  let busy = false;

  // The card: a question or a name, one big button, one way out.
  function card({ question = '', name = '', under = '', letter = '', text = '', yes, onYes, no, onNo }) {
    $('sushi-ask').textContent = question; $('sushi-name').textContent = name; $('sushi-sub').textContent = under; $('sushi-text').textContent = text;
    $('sushi-face').innerHTML = letter ? `<b>${letter}</b>` : '<i></i>';
    if (!letter) face();
    first.textContent = first.dataset.yes = yes; first.onclick = onYes;
    second.textContent = no; second.onclick = onNo;
    screen.dataset.step = 'card';
    say('');
  }
  // The rice ball is drawn by the account window's script, which comes a moment later.
  function face() { const place = $('sushi-face').querySelector('i'); if (place && who && window.SushiID) place.outerHTML = window.SushiID.avatar(who); }
  function form(up = true) {
    screen.dataset.step = 'form';
    enter.hidden = $('sushi-why').hidden = !up || !!who;
    $('login-toggle').hidden = false; back.hidden = true;
  }
  function passwordBox(open) { $('login-box').hidden = !open; $('login-toggle').setAttribute('aria-expanded', String(open)); }

  async function go(body) {
    if (busy) return;
    busy = true; first.disabled = second.disabled = true; first.textContent = OPENING; say('');
    try {
      const r = await ask(body);
      if (r && r.ok) {
        await ready;
        if (r.linked) try { localStorage.removeItem('pvp_user'); } catch (e) {}   // the Sushi ID opens it from now on
        finishLogin(r, { username: r.username, password: r.key, sushi: true });
      } else if (r && r.signedIn === false) { await start(); say('You are signed out on sushigamelab.com. Sign in again.', '#ffb29d'); }
      else say(r?.error || 'Login failed', '#ff9b8b');
    } finally { busy = false; first.disabled = second.disabled = false; first.textContent = first.dataset.yes; }
  }
  function another() {              // the form with its password open, and a way back to the card
    form(false); passwordBox(true); say('');
    back.hidden = false; $('login-toggle').hidden = true;
    $('name-input').focus();
  }
  back.onclick = () => { connecting = false; passwordBox(false); start(); };

  async function start() {
    const mine = saved(), r = await (window.PVP_SITE.answer || ask({ saved: mine }));
    window.PVP_SITE.answer = null;       // (only good for the first time)
    if (inTheGame()) return;
    who = r && r.signedIn ? r.displayName : null;
    if (!who) return form(!!r && !!r.up);
    const play = () => go({ create: true });
    if (r.account) card({ name: r.account.username, under: `Level ${r.account.level}`, yes: go_(), onYes: play, no: 'Use another account', onNo: another });
    else if (r.offer) {
      card({ question: 'Is this save yours?', name: r.offer.username, under: `Level ${r.offer.level} · saved in this browser`, letter: /^\w/.test(r.offer.username) ? r.offer.username[0].toUpperCase() : '★', text: 'If it is, you never need its password again.',
        yes: 'Yes, play on', onYes: () => go({ link: mine }), no: 'No, start a new one', onNo: play });
    } else {
      card({ name: who, under: 'Signed in', yes: go_(), onYes: play,
        no: 'I played here before, with a password', onNo: () => { connecting = true; another(); say('Sign in once with that nickname and password. After that you never need them again.', '#9fe0bd'); } });
    }
  }

  // What was pressed: PLAY goes straight into a match, the small ones to the modes, the weapons, the shop. finishLogin asks for it
  // (PVP_EASY.arrive, easy-start.js). Whatever else signs you in leads to the lobby.
  const want = what => () => { window.PVP_WANT = what; };
  for (const type of ['click', 'touchstart']) for (const b of [$('play-btn'), first]) b.addEventListener(type, want('play'), { capture: true, passive: true });
  for (const b of [...$('start-more').children, ...$('start-menu').children]) b.addEventListener('click', () => { (screen.dataset.step === 'card' ? first : $('play-btn')).click(); window.PVP_WANT = b.dataset.want; });

  // PLAY pressed before the game has arrived is not lost.
  const early = e => {
    if (typeof startGame === 'function') return;
    e.preventDefault(); const play = e.currentTarget;
    if (play.disabled) return;
    play.disabled = true; play.textContent = OPENING;
    ready.then(() => { play.disabled = false; play.textContent = go_(); startGame(); });
  };
  for (const type of ['click', 'touchstart']) $('play-btn').addEventListener(type, early, { passive: false });

  // The site's own sign-in window (sushi-site.js has brought it in).
  enter.innerHTML = '<img src="/logo.svg" alt=""><span>Sign in with Sushi ID</span>';
  enter.onclick = () => { if (window.SushiID) window.SushiID.open(); else window.addEventListener('sgl:authchange', () => window.SushiID.open(), { once: true }); };
  window.addEventListener('load', () => setTimeout(() => { if (!window.SushiID) enter.hidden = $('sushi-why').hidden = true; }, 3000));
  // Somebody signed in, out or changed the name there: this screen follows, once that window is closed (after a one-tap account it has more to say).
  let waiting = null;
  window.addEventListener('sgl:authchange', () => {
    face();
    if (waiting) return;
    waiting = setInterval(() => {
      const shell = $('sgl-account-modal');
      if (who === undefined || shell && !shell.hidden) return;
      clearInterval(waiting); waiting = null;
      if ((window.SushiID?.user?.displayName || null) !== who && !connecting && !inTheGame()) start();
    }, 250);
  });

  // The site's rankings: every game has boards of its own (api/config.js over there). What a match is worth on them; null: nothing.
  // Matches against waves of soldiers or zombies have no place on the board of kills: hundreds of them there, ten in a duel.
  const HORDES = ['laststand', 'dday', 'boss'], PRACTICE = ['range', 'aim_trainer', 'obby', 'parkour', 'wave_dash', 'lobby'];
  const wins = game => ({ wins: window.PVP_PLAYER_RECORD?.winsOf(game) || 0 }), fights = game => (m, kills) => HORDES.includes(m.type) || m.arcade === 'zombie' ? wins(game) : { ...wins(game), kills };
  const WORTH = {
    arena: fights('arena'), hill: fights('hill'), party: () => wins('party'),
    zombies: m => m.cfg.forcedMap === 'zombie_tower' ? { floor: m.zombie?.tower?.topFloor || 0 } : m.type === 'laststand' ? { waves: Math.max(0, (lastStandState?.wave || 0) - 1) } : null,
  };
  // A match in the arena's menu counts for the game it belongs to: its boards are called 'hill/wins' here (sushi.js of the site).
  const onBoards = (game, m, kills) => { const scores = WORTH[game](m, kills); return scores && game !== GAME ? Object.fromEntries(Object.entries(scores).map(([board, n]) => [`${window.PVP_GAMES[game].slug}/${board}`, n])) : scores; };
  const worth = (m, kills = 0) => PRACTICE.includes(m.type) || m.cfg.starter || m.cfg.friendly ? null : onBoards(PVP_SETS.gameOf(currentModeId()), m, kills);      // (somebody's first, easier matches are no ranking matches, nor are those of friends against each other: one could stand still for the other)
  window.PVP_SUSHI = {
    play: () => { if (screen.dataset.step !== 'card') return false; first.click(); return true; },
    // After a password sign-in on this screen: connect it if that is what it was for. Returns what to play with.
    async connect(result, creds) {
      if (!connecting || creds.guest) return null;
      const r = await ask({ link: { username: creds.username, password: creds.password } });
      connecting = false;
      if (!r || !r.ok) { await uiAlert(r?.error || 'Login failed'); return null; }      // (in with the password, not connected)
      try { localStorage.removeItem('pvp_user'); } catch (e) {}
      return { result: r, creds: { username: r.username, password: r.key, sushi: true } };
    },
    matchStart(m) { if (m.cfg.cup?.n) return; $('match-over-sushi').textContent = ''; const scores = worth(m); if (scores) window.Sushi?.play(...Object.keys(scores)); },
    matchOver(m, kills) {
      const scores = window.Sushi && worth(m, kills); if (!scores) return;
      if (currentUser?.isAdmin) { $('match-over-sushi').textContent = 'Admins are not on the rankings.'; return; }
      window.Sushi.over(scores, { into: m.cfg.cup ? '#cup-sushi' : '#match-over-sushi' });      // (a cup is one result, after its fifth game)
    },
  };
  if (window.PVP_SITE) start(); else form(false);
})();
