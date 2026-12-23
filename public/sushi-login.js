// ── 🍣 Sushi ID on the login screen ─────────────────────────────────────────
// Signed in on sushigamelab.com → the game opens by itself, no nickname, no password. The first time
// there is one question: bring the account this browser already has, or start a new one.
// The server side, and what is stored, is in /sushi-login.js. Not signed in, not on our own site, or
// the account service is down: the login screen works as it always did.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const card = $('sushi-card'), text = $('sushi-text'), main = $('sushi-main'), other = $('sushi-other'), enter = $('sushi-enter');
  if (!card || new URL(SERVER.base, location.href).origin !== location.origin) return;   // itch.io, file://: the site's cookie is not sent from there

  // Set by LOG OUT, and when this account was opened on another device: this tab then waits for a click,
  // otherwise two devices would keep throwing each other out.
  const WAIT = 'pvp_sushi_wait';
  const waits = () => { try { return sessionStorage.getItem(WAIT) === '1'; } catch (e) { return false; } };
  const setWait = on => { try { on ? sessionStorage.setItem(WAIT, '1') : sessionStorage.removeItem(WAIT); } catch (e) {} };
  const saved = () => { try { const s = JSON.parse(localStorage.getItem('pvp_user') || 'null'); return s && s.username && s.password ? { username: s.username, password: s.password } : null; } catch (e) { return null; } };
  const onLoginScreen = () => document.body.classList.contains('login-open') && $('overlay').style.display !== 'none' && !startGame.busy;
  const ask = body => authRequest('/auth/sushi', body);

  let connecting = false;          // "I already have a PVP account": the next password sign-in is connected
  let busy = false;

  function open(r) {
    setWait(false); connecting = false; hide();
    if (r.linked) try { localStorage.removeItem('pvp_user'); } catch (e) {}   // the Sushi ID opens it from now on
    finishLogin(r, { username: r.username, password: r.key, sushi: true });
  }
  function hide() { card.hidden = true; document.body.classList.remove('sushi-choice'); }
  function show(line, first, onFirst, second, onSecond) {
    text.textContent = line; main.textContent = first; other.textContent = second;
    main.onclick = onFirst; other.onclick = onSecond;
    enter.hidden = true; card.hidden = false; document.body.classList.add('sushi-choice');
    setAuthStatus('');
  }
  async function go(body) {
    if (busy) return;
    busy = true; main.disabled = other.disabled = true;
    setAuthStatus('Signing in…', '#cccccc');
    try {
      const r = await ask(body);
      if (r && r.ok) open(r);
      else if (r && r.signedIn === false) { hide(); start(); setAuthStatus('Login failed', '#ff6666'); }
      else setAuthStatus(r?.error || 'Login failed', '#ff6666');
    } finally { busy = false; main.disabled = other.disabled = false; }
  }
  function ownForm() {             // back to nickname and password
    hide(); setLoginBoxOpen(true); setAuthStatus('');
    $('name-input').focus();
  }

  async function start() {
    const mine = saved();
    if (waits()) {
      show('You are signed in with your Sushi ID.', 'PLAY', () => go({ saved: mine }).then(() => { if (onLoginScreen()) { setWait(false); start(); } }), 'Use another account', ownForm);
      const r = await fetch('/sushi-api/auth/me').then(x => x.json()).catch(() => null);
      if (!r || !r.user) { setWait(false); hide(); start(); }
      return;
    }
    const r = await ask({ saved: mine });
    if (!r || r.error || !onLoginScreen()) return;
    if (r.ok) { open(r); return; }
    if (!r.signedIn) { enter.hidden = !r.up; return; }
    const connect = () => { connecting = true; ownForm(); setAuthStatus('Log in once with your PVP account. After that your Sushi ID opens it.', '#88ccff'); };
    if (r.offer) show(`Hi, ${r.displayName}! Keep playing as ${r.offer}? Your Sushi ID will open it from now on.`, `PLAY AS ${r.offer}`, () => go({ link: mine }), 'Start a new account', () => go({ create: true }));
    else show(`Hi, ${r.displayName}! You are signed in with your Sushi ID.`, 'PLAY', () => go({ create: true }), 'I already have a PVP account', connect);
  }

  // The site's own sign-in window, loaded only when somebody asks for it. It lives at the root of the
  // site, not under /pvp/ — the one address here that is meant to start with a slash.
  enter.onclick = () => {
    const openIt = () => { try { window.SushiID.setLang(window.I18N?.lang === 'zh' ? 'zh' : 'en'); } catch (e) {} window.SushiID.open(); };
    if (window.SushiID) { openIt(); return; }
    enter.disabled = true;
    const s = document.createElement('script');
    s.src = '/account.js';
    s.onload = () => { enter.disabled = false; openIt(); };
    s.onerror = () => { enter.disabled = false; s.remove(); setAuthStatus('cannot reach the server right now — check your connection and try again', '#ff6666'); };
    document.head.appendChild(s);
  };
  // Signed in there: go on here, once that window is closed (after a one-tap account it has more to say).
  let waiting = null;
  window.addEventListener('sgl:authchange', () => {
    if (waiting) return;
    waiting = setInterval(() => {
      const shell = $('sgl-account-modal');
      if (shell && !shell.hidden) return;
      clearInterval(waiting); waiting = null;
      if (window.SushiID?.user && onLoginScreen() && card.hidden && !connecting) { setWait(false); start(); }
    }, 250);
  });

  window.PVP_SUSHI = {
    wait: () => setWait(true),
    play: () => { if (card.hidden) return false; main.click(); return true; },
    // After a password sign-in on this screen: connect it if that is what it was for. Returns what to play with.
    async connect(result, creds) {
      if (!connecting || creds.guest) return null;
      const r = await ask({ link: { username: creds.username, password: creds.password } });
      connecting = false;
      if (!r || !r.ok) { await uiAlert(r?.error || 'Login failed'); return null; }
      try { localStorage.removeItem('pvp_user'); } catch (e) {}
      return { result: r, creds: { username: r.username, password: r.key, sushi: true } };
    },
  };
  if (/[?&]vxplay=/.test(location.search)) return;      // a test run from the map maker goes straight to its map
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
