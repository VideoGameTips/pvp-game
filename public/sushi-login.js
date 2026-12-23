// ── 🍣 Sushi ID on the first screen ─────────────────────────────────────────
// Signed in on sushigamelab.com → the game opens by itself, no nickname, no password. The first time
// there is one question: is the save this browser already has yours, or do you start a new one?
// The server side, and what is stored, is in /sushi-login.js. Not signed in, not on our own site, or
// the account service is down: the nickname form, as always. The look is in start-screen.css.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const screen = $('overlay'), enter = $('sushi-enter'), first = $('sushi-main'), second = $('sushi-other'), back = $('sushi-back');
  if (!first || new URL(SERVER.base, location.href).origin !== location.origin) { document.documentElement.classList.remove('sushi-in'); return; }   // itch.io, file://: the site's cookie is not sent from there

  // Set by LOG OUT, and when this account was opened on another device: this tab then waits for a click,
  // otherwise two devices would keep throwing each other out.
  const WAIT = 'pvp_sushi_wait';
  const waits = () => { try { return sessionStorage.getItem(WAIT) === '1'; } catch (e) { return false; } };
  const setWait = on => { try { on ? sessionStorage.setItem(WAIT, '1') : sessionStorage.removeItem(WAIT); } catch (e) {} };
  const saved = () => { try { const s = JSON.parse(localStorage.getItem('pvp_user') || 'null'); return s && s.username && s.password ? { username: s.username, password: s.password } : null; } catch (e) { return null; } };
  const onFirstScreen = () => document.body.classList.contains('login-open') && screen.style.display !== 'none' && !startGame.busy;
  const ask = body => authRequest('/auth/sushi', body);

  let connecting = false;          // "I played here before": the next password sign-in is connected
  let busy = false;

  function open(r) {
    setWait(false); connecting = false;
    if (r.linked) try { localStorage.removeItem('pvp_user'); } catch (e) {}   // the Sushi ID opens it from now on
    finishLogin(r, { username: r.username, password: r.key, sushi: true });
  }
  // The card: a question or a name, one big button, one way out.
  function card({ question = '', name = '', under = '', art = '', text = '', yes, onYes, no, onNo }) {
    $('sushi-ask').textContent = question; $('sushi-name').textContent = name; $('sushi-sub').textContent = under; $('sushi-text').textContent = text;
    $('sushi-face').innerHTML = art;
    first.textContent = yes; first.onclick = onYes;
    second.textContent = no; second.onclick = onNo;
    screen.dataset.step = 'card';
    setAuthStatus('');
  }
  function form(up = true) {
    screen.dataset.step = 'form';
    enter.hidden = $('sushi-why').hidden = !up || !!window.SushiID?.user || !window.SushiID;
    $('login-toggle').hidden = false; back.hidden = true;
  }
  const sushiFace = name => window.SushiID?.avatar(name) || '';
  async function go(body) {
    if (busy) return;
    busy = true; first.disabled = second.disabled = true;
    setAuthStatus('Signing in…', '#d8cabb');
    try {
      const r = await ask(body);
      if (r && r.ok) open(r);
      else if (r && r.signedIn === false) { await start(); setAuthStatus('You are signed out on sushigamelab.com. Sign in again.', '#ffb29d'); }
      else setAuthStatus(r?.error || 'Login failed', '#ff9b8b');
    } finally { busy = false; first.disabled = second.disabled = false; }
  }
  function another() {              // the form with its password open, and a way back to the card
    form(false); setLoginBoxOpen(true); setAuthStatus('');
    back.hidden = false; $('login-toggle').hidden = true;
    $('name-input').focus();
  }
  back.onclick = () => { connecting = false; setLoginBoxOpen(false); start(); };

  async function start() {
    const mine = saved();
    if (waits()) {
      const me = await fetch('/sushi-api/auth/me').then(x => x.json()).catch(() => null);
      if (!me || !me.user) { setWait(false); return start(); }
      card({ name: me.user.displayName, under: 'Signed in', art: sushiFace(me.user.displayName),
        yes: 'PLAY', onYes: () => go({ saved: mine }).then(() => { if (onFirstScreen()) { setWait(false); start(); } }), no: 'Use another account', onNo: another });
      return;
    }
    const r = await ask({ saved: mine });
    if (!onFirstScreen()) return;
    if (!r || r.error || !r.signedIn && !r.ok) return form(!!r && !r.error && r.up);
    if (r.ok) return open(r);
    if (r.offer) {
      card({ question: 'Is this save yours?', name: r.offer.username, under: `Level ${r.offer.level} · saved in this browser`, art: `<b>${/^\w/.test(r.offer.username) ? r.offer.username[0].toUpperCase() : '★'}</b>`, text: 'If it is, you get into it by yourself from now on.',
        yes: 'Yes, play on', onYes: () => go({ link: mine }), no: 'No, start a new one', onNo: () => go({ create: true }) });
    } else {
      card({ name: r.displayName, under: 'Signed in', art: sushiFace(r.displayName), yes: 'PLAY', onYes: () => go({ create: true }),
        no: 'I played here before, with a password', onNo: () => { connecting = true; another(); setAuthStatus('Sign in once with that nickname and password. From then on you get in by yourself.', '#9fe0bd'); } });
    }
  }

  // The site's own sign-in window (sushi-site.js has brought it in).
  enter.innerHTML = '<img src="/logo.svg" alt=""><span>Sign in with Sushi ID</span>';
  enter.onclick = () => window.SushiID?.open();
  // Signed in there: go on here, once that window is closed (after a one-tap account it has more to say).
  let waiting = null;
  window.addEventListener('sgl:authchange', e => {
    if (screen.dataset.step === 'form' && !e.detail && onFirstScreen()) form();
    if (waiting) return;
    waiting = setInterval(() => {
      const shell = $('sgl-account-modal');
      if (shell && !shell.hidden) return;
      clearInterval(waiting); waiting = null;
      if (window.SushiID?.user && onFirstScreen() && screen.dataset.step === 'form' && !connecting) { setWait(false); start(); }
    }, 250);
  });

  // Matches against waves of zombies are another game: hundreds of kills there, ten in a duel.
  const HORDES = ['laststand', 'dday', 'boss'], PRACTICE = ['range', 'aim_trainer', 'obby', 'wave_dash', 'lobby'];
  window.PVP_SUSHI = {
    wait: () => setWait(true),
    play: () => { if (screen.dataset.step !== 'card') return false; first.click(); return true; },
    // After a password sign-in on this screen: connect it if that is what it was for. Returns what to play with.
    async connect(result, creds) {
      if (!connecting || creds.guest) return null;
      const r = await ask({ link: { username: creds.username, password: creds.password } });
      connecting = false;
      if (!r || !r.ok) { await uiAlert(r?.error || 'Login failed'); return null; }
      try { localStorage.removeItem('pvp_user'); } catch (e) {}
      return { result: r, creds: { username: r.username, password: r.key, sushi: true } };
    },
    // The site's rankings: matches won, and the most kills in one match.
    matchStart(m) { $('match-over-sushi').textContent = ''; if (!PRACTICE.includes(m.type)) window.Sushi?.play('wins', 'kills'); },
    matchOver(m, kills) {
      if (!window.Sushi || PRACTICE.includes(m.type)) return;
      if (currentUser?.isAdmin) { $('match-over-sushi').textContent = 'Admins are not on the rankings.'; return; }
      const wins = window.PVP_PLAYER_RECORD?.snapshot.wins || 0;
      window.Sushi.over(HORDES.includes(m.type) || m.arcade === 'zombie' ? { wins } : { wins, kills }, { into: '#match-over-sushi' });
    },
  };
  if (/[?&]vxplay=/.test(location.search)) return;      // a test run from the map maker goes straight to its map
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
