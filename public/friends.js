// WITH FRIENDS: a room of four letters and a link that leads into it. The host chooses what is played and starts; everybody goes into the same match, and
// afterwards they are all still in the room. The server's side, and what its messages mean: friend-rooms.js.
// Fetched when somebody presses the button or comes in by a link (easy-start.js).
(() => {
  'use strict';
  I18N.add({
    'WITH FRIENDS': '和朋友玩', 'ROOM': '房间', 'Whoever opens the link is in. Nobody has to sign up.': '朋友点开链接就进来了，不用注册。',
    'SEND THE LINK': '把链接发给朋友', 'COPY THE LINK': '复制链接', 'Copied. Send it to your friends!': '复制好了，发给朋友吧！', 'Copy this link:': '复制这个链接：', 'Come and play with me!': '来和我一起玩！',
    "A friend's letters": '朋友的房号', 'GO IN': '进去', 'There is no such room. Look at the letters again': '没有这个房间，再看看字母对不对', 'Waiting for friends…': '等朋友来…', 'Play a match while you wait': '边打边等', 'PLAY ON': '接着打', 'HOST': '房主', 'YOU': '你', 'in a match': '正在打', 'Send away': '请出去',
    'WHAT DO YOU PLAY?': '玩什么？', 'ONE AGAINST ONE': '一对一', 'Just the two of you': '就你们两个打', 'ONE TEAM': '一队', 'All of you together against 5 bots': '你们一队，打 5 个机器人',
    'All of you against waves of zombies': '一起挡住一波一波的丧尸', 'EVERYONE FOR THEMSELVES': '混战', 'The most kills wins': '各打各的，打倒最多的赢', 'You': '你', 'PLACE {n}': '第 {n} 名', 'TIME UP · {name} had the most kills': '时间到 · {name} 打倒的最多',
    'TWO TEAMS': '分两队', 'Friends against friends. Bots fill up the teams': '朋友打朋友，人不够机器人补',
    'Only for two': '两个人才能玩', 'For {n} people at most': '最多 {n} 个人',
    'Friends against friends: this one is not on the rankings.': '朋友之间对打，不算排行榜。', 'START': '开始', 'Waiting for {name} to start': '等 {name} 点开始', 'LEAVE THE ROOM': '离开房间', 'BACK TO THE ROOM': '回房间', 'The host starts the next one': '等房主开下一局',
    '{name} is here': '{name} 来了', '{name} left': '{name} 走了', '{name} lost the connection': '{name} 断线了', '{name} was sent away': '{name} 被请出去了',
    '{gone} left. {name} is the host now': '{gone} 走了，现在 {name} 是房主', '{gone} left. You are the host now': '{gone} 走了，现在你是房主',
    'Waiting for your friends…': '等朋友准备好…', 'Somebody is missing. Try again': '少了一个人，再开一次',
    'This room is gone. Open a new one': '这个房间没有了，再开一个吧', 'This room is full': '房间满了', 'The host sent you away': '房主请你离开了', 'Too many tries. Wait a few minutes': '试得太多了，过几分钟再来',
    'Wait until a friend is here': '等朋友来了再开始', 'It is only just beginning': '马上就开始了', 'No connection. Try again': '没连上，再试一次', 'Open a new room': '再开一个房间',
    'invites you to play': '请你一起玩', 'Your room is still there': '你的房间还在', '{n} inside': '里面有 {n} 个人',
  });
  const $ = id => document.getElementById(id), UI = window.PVP_UI, icon = window.PVP_ICON, T = I18N.t, PANEL = 'friends-panel';
  const PLAYS = {      // (which there are, and for how many: PLAYS in friend-rooms.js)
    duel: ['ONE AGAINST ONE', 'Just the two of you', 'duel', 2, 2],
    team: ['ONE TEAM', 'All of you together against 5 bots', 'team', 2, 5],
    sides: ['TWO TEAMS', 'Friends against friends. Bots fill up the teams', 'flag', 2, 10],
    race: ['PARKOUR', 'Race over the rooftops. No guns', 'climb', 2, 6],
    farm: ['HOLD THE FARM', 'All of you against waves of zombies', 'farm', 2, 4],
    ffa: ['EVERYONE FOR THEMSELVES', 'The most kills wins', 'ffa', 2, 10],
    pies: ['PIE FIGHT', 'Nothing but cream pies', 'pie', 2, 10],
    rockets: ['ROCKET RUMBLE', 'Rockets only. Fly on your own blast', 'rocket', 2, 8],
    snipers: ['SNIPER ONLY', 'Everyone has the same sniper rifle', 'scope', 2, 10],
  };
  const FIRST = { zombies: ['farm', 'team'], party: ['pies', 'rockets', 'snipers', 'ffa'], hill: ['ffa', 'sides'] }[window.PVP_GAME] || [], ORDER = [...new Set([...FIRST, ...Object.keys(PLAYS)])];      // (what this game is about comes first)
  const WHY = { gone: 'This room is gone. Open a new one', full: 'This room is full', out: 'The host sent you away', often: 'Too many tries. Wait a few minutes',
    few: 'Wait until a friend is here', many: 'Too many people for this one', host: 'Only the host can do that', soon: 'It is only just beginning', line: 'No connection. Try again' };
  const NEWS = { came: '{name} is here', went: '{name} left', cut: '{name} lost the connection', out: '{name} was sent away', host: '{gone} left. {name} is the host now' };
  let room = null, says = '', saidAt = -1e9;            // what the server said last (null: in no room), and the line under it
  let title = null; document.addEventListener('visibilitychange', () => { if (!document.hidden && title !== null) { document.title = title; title = null; } });
  const hosting = () => room?.host === myId, visible = el => !!el && getComputedStyle(el).display !== 'none', open = () => visible($(PANEL));
  // A question to the server, and its answer: { ok, … } or { why }.
  const ask = (name, data = {}) => new Promise(done => { const late = setTimeout(done, 7000, { why: 'line' }); socket.emit(name, data, r => { clearTimeout(late); done(r || {}); }); });

  // ── The link ──
  // The address of this page with ?room=. (On itch.io and in a file: the page on the site.)
  function linkOf(code) {
    const { protocol, origin, pathname, search } = location, home = SERVER.socketUrl === origin && protocol !== 'file:', game = new URLSearchParams(search).get('game'), mine = window.PVP_GAMES[window.PVP_GAME || 'arena'];
    return (home ? origin + pathname : `${PUBLIC_ORIGIN}/${mine.at || mine.slug}/`) + '?' + (home && game ? `game=${game}&` : '') + 'room=' + code;
  }
  // While you are in a room its link is the address of the page, so that a page loaded again finds its way back.
  function address(code) {
    const q = new URLSearchParams(location.search);
    if (code) q.set('room', code); else q.delete('room');
    try { history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '')); } catch (e) {}
  }
  async function send() {
    const url = linkOf(room.code);
    if (isTouchUI() && navigator.share) { try { await navigator.share({ title: document.title, text: T('Come and play with me!'), url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); say('Copied. Send it to your friends!'); }
    catch (e) { await uiDialog({ message: 'Copy this link:', input: url }); }      // (a browser that does not let a page copy)
  }

  // ── In and out ──
  function say(words, vars) { says = words ? T(words, vars) : ''; saidAt = performance.now(); const line = $('fr-say'); if (line) line.textContent = says; }
  const sayWhy = why => say(WHY[why] || WHY.line);
  async function make(play = ORDER[0]) {
    const r = await ask('roomMake', { play });
    if (r.why) sayWhy(r.why);
    draw();
  }
  async function join(code) {
    const r = await ask('roomJoin', { code });
    if (r.why) { room = null; address(null); sayWhy(r.why); }
    draw();
  }
  async function joinTyped(code) {                      // (somebody read them out to you; you stay in your own room when they are wrong)
    if (code.length !== 4 || code.toUpperCase() === room?.code) return;
    const r = await ask('roomJoin', { code });
    if (r.why === 'gone') say('There is no such room. Look at the letters again'); else if (r.why) sayWhy(r.why); else say('');
  }
  function leave() { socket.emit('roomLeave'); out(''); closeDialog(PANEL); }
  function out(why) { room = null; address(null); says = why ? T(WHY[why]) : ''; chip(); }
  // From the button, or from the first screen of somebody who came by a link.
  function enter(code, play) {                          // (play: what the room begins with)
    say('');
    if (room) draw(); else if (code) join(code); else make(play);
  }
  socket.on('roomState', data => {
    const first = !room, { what, name, gone } = data.news || {};
    room = data;
    address(room.code);
    if (what && !(what === 'came' && first)) {
      const words = what === 'host' && hosting() ? '{gone} left. You are the host now' : NEWS[what];
      say(words, { name, gone });
      if (what === 'came' && hosting() && inLiveMatch() && !match.cfg.friends) friendWaits(name); else if (!open()) showAnnouncement(T(words, { name, gone }), '', '#8fe3ae', 2600);
      if (document.hidden) { title ??= document.title; document.title = says; }      // (you are looking at another page while you wait)
    }
    if (open()) draw(); else chip();
  });
  // You were playing against bots while you waited, and now somebody is waiting for you.
  let asked = false;
  async function friendWaits(name) {
    if (asked) return;
    asked = true;
    const yes = await uiDialog({ message: T('{name} is here', { name }), okText: 'BACK TO THE ROOM', cancelText: 'PLAY ON' });
    asked = false;
    if (yes && room && !match?.cfg.friends) show();
  }
  socket.on('roomOver', ({ why } = {}) => { out(why); if (open()) draw(); else showAnnouncement(T(WHY[why] || WHY.gone), '', '#ffb29d', 2600); });
  // The line was cut and is back: the server knows this page as somebody new (line-cut.js signs in again first).
  socket.on('init', () => { if (room) setTimeout(() => join(room.code), 400); });

  // ── The room ──
  function person(p) {
    const tags = [p.id === room.host && 'HOST', p.id === myId && 'YOU', p.busy && 'in a match'].filter(Boolean);
    return `<li><b data-no-i18n>${escHtml(p.name)}</b>${tags.map(t => `<small>${t}</small>`).join('')}${hosting() && p.id !== myId ? `<button type="button" class="win-x" data-out="${escHtml(p.id)}" aria-label="Send away" title="Send away">${icon('close')}</button>` : ''}</li>`;
  }
  function wrong(id, n = room.people.length) {            // why this cannot be played now, or ''
    const [, , , from, to] = PLAYS[id];
    return n > to ? to === 2 ? 'Only for two' : T('For {n} people at most', { n: to }) : n < from ? 'Wait until a friend is here' : '';
  }
  function card(id) {
    const [name, about, ico] = PLAYS[id], no = wrong(id), many = room.people.length > PLAYS[id][4];
    return `<button type="button" class="mode-card" data-play="${id}" aria-pressed="${room.play === id}" ${hosting() ? '' : 'disabled'}>${icon(ico)}<b>${name}</b><span>${many ? no : about}</span></button>`;
  }
  function draw() {
    if (!room) {
      const el = UI.open(PANEL, 'WITH FRIENDS', `<p class="win-say" id="fr-say" data-no-i18n></p><footer class="win-foot"><button type="button" class="btn main" data-do="make">Open a new room</button></footer>`);
      el.querySelector('#fr-say').textContent = says;
      UI.on(el, 'do', make);
      return;
    }
    const alone = room.people.length < 2, host = room.people.find(p => p.id === room.host)?.name || '', no = wrong(room.play), share = isTouchUI() && navigator.share;
    const el = UI.open(PANEL, 'WITH FRIENDS', `<div class="fr">
      <section><div class="fr-code"><small>ROOM</small><b data-no-i18n>${room.code}</b></div>
        <button type="button" class="btn ${alone ? 'main' : ''} wide" data-do="send">${icon('link')}<span>${share ? 'SEND THE LINK' : 'COPY THE LINK'}</span></button>
        <p class="win-note">Whoever opens the link is in. Nobody has to sign up.</p>
        <ul class="fr-people${room.people.length > 4 ? ' many' : ''}">${room.people.map(person).join('')}${alone ? '<li class="fr-empty">Waiting for friends…</li>' : ''}</ul>
        ${alone ? `<form class="fr-in"><input maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="A friend's letters" aria-label="A friend's letters"><button class="btn">GO IN</button></form>` : ''}</section>
      <section><h3>WHAT DO YOU PLAY?</h3><div class="fr-plays">${ORDER.map(card).join('')}</div></section></div>
      <p class="win-say" id="fr-say" data-no-i18n></p>
      <footer class="win-foot">${alone ? `<button type="button" class="btn" data-do="wait">${icon('robot')}<span>Play a match while you wait</span></button>`
        : hosting() ? `<button type="button" class="btn main" data-do="start" ${no ? 'disabled' : ''}>${icon('play')}<span>START</span></button>`
        : `<p class="fr-wait" data-no-i18n>${escHtml(T('Waiting for {name} to start', { name: host }))}</p>`}
        <button type="button" class="btn" data-do="kit">${icon('gun')}<span>WEAPONS</span></button><button type="button" class="btn" data-do="leave">${icon('leave')}<span>LEAVE THE ROOM</span></button></footer>`, { wide: true, closing: () => setTimeout(chip) });
    el.querySelector('#fr-say').textContent = says;
    UI.on(el, 'do', what => ({ send, start, leave, kit: () => PVP_EASY.openKits(draw), wait: () => PVP_EASY.play() })[what]());
    const typed = el.querySelector('.fr-in'); if (typed) typed.onsubmit = e => { e.preventDefault(); joinTyped(typed.firstChild.value.trim()); };
    UI.on(el, 'play', play => { say(''); room.play = play; draw(); socket.emit('roomPlay', { play }); });
    UI.on(el, 'out', id => socket.emit('roomOut', { id }));
    chip();
  }
  // In a room, but the window is closed: a button leads back to it, and says for a moment who came or went. (In the lobby the one that is there already.)
  function chip() {
    let el = $('friends-chip'); const hall = $('lobby-friends-btn')?.querySelector('span'), here = room ? `${T('ROOM')} ${room.code} · ${room.people.length}` : '';
    if (!el) {
      el = document.createElement('button'); el.id = 'friends-chip'; el.type = 'button'; el.className = 'hud-btn'; el.hidden = true;
      document.body.append(el); bindTap(el, draw);
    }
    el.hidden = !room || open() || !visible($('mode-screen'));
    if (!el.hidden) el.innerHTML = `${icon('team')}<span data-no-i18n>${performance.now() < saidAt + 5000 && says ? escHtml(says) + ' · ' : ''}${here}</span>`;
    if (hall && hall.textContent !== (here || T('WITH FRIENDS'))) hall.textContent = here || 'WITH FRIENDS';
  }
  setInterval(() => { if (room || $('friends-chip')?.hidden === false) chip(); }, 500);
  document.addEventListener('langchange', () => { if (open()) draw(); });

  // ── The match ──
  async function start() {
    const r = await ask('roomStart');
    if (r.why) { if (!open()) show(); sayWhy(r.why); }
    return !r.why;
  }
  let go = null;                                        // what happens when the server says that everybody is ready
  socket.on('roomGo', said => go?.(said));
  // Everybody's page hears it at the same time (lobbyStart, online.js), whatever they are doing: the map first, then together.
  function begin(data) {
    if (!gunsReady()) { withGuns(() => begin(data)); return; }
    say('');
    if (match || gameStarted || inLobby) teardownMatchWorld();
    closeOtherDialogs(); chip();
    for (const id of ['overlay', 'mode-screen', 'loadout-screen', 'shop-screen']) { const el = $(id); if (el) el.style.display = 'none'; }
    const base = GAME_MODE_CONFIGS[data.mode], solo = base.type === 'ffa' || base.arcade;
    selectedModeConfig = { ...base, of: data.mode, friends: data.play, friendly: !['team', 'farm'].includes(data.play), label: PLAYS[data.play][0], ...(solo && { subtype: 'friends' }) };
    if (solo) SOLO.of = base.subtype || base.type;
    withMode(data.mode, () => onItsMap(data));
  }
  function onItsMap(data) {
    applyJumpTuning(false);
    pvpMatch = matchFrom(data);
    selectedMap = data.mapId;
    PVP_EASY.holdMine();
    startOnMap(() => {
      const cover = coverPage(T(PLAYS[data.play][0]), T('Waiting for your friends…')), late = setTimeout(() => go?.({}), 20000);
      go = ({ off, people }) => {
        go = null; clearTimeout(late); cover.close();
        if (off) { pvpMatch = null; openModeMenu(); say('Somebody is missing. Try again'); return; }
        if (people) pvpMatch.opponents = pvpMatch.opponents.filter(o => people.includes(o.socketId));
        gameStarted = true;
        spawnGameBots();
        requestPointerLockSafe();
        startLoop();
        showFloatingSettingsButton(true);
      };
      socket.emit('roomReady');
    });
  }
  // Everybody for themselves, among friends: the host counts for all of them and says so. (Against bots alone, and among strangers, every page counts for itself.)
  // The rules are those of the mode, with another way to keep the score.
  const standings = () => Object.entries(match.ffaKills).sort((a, b) => b[1] - a[1] || (matchDeaths[a[0]] || 0) - (matchDeaths[b[0]] || 0));
  const nameOf = id => id === myId ? T('You') : players[id]?.name || '?';
  const SOLO = {
    of: 'ffa',
    kill(id, killer) {
      const { ffaKills } = match, had = ffaKills[killer] || 0;
      MODE_RULES[SOLO.of].kill(id, killer);
      if (killer && killer !== id && (ffaKills[killer] || 0) === had) countKill(id, killer);      // (somebody else's kill)
      mpSend({ t: 'solo', kills: ffaKills });
      updateMatchHUD();
    },
    timeUp() {                                            // (the guests wait for the host's word)
      const [first, second] = standings(), best = first && (!second || second[1] < first[1] || (matchDeaths[second[0]] || 0) > (matchDeaths[first[0]] || 0)) ? first[0] : null;
      mpSend({ t: 'solo', kills: match.ffaKills, deaths: matchDeaths, best });
      soloOver(best);
    },
    bar() { const other = standings().find(([id]) => id !== myId); return [T('YOU: {n} kills', { n: match.ffaKills[myId] || 0 }), matchClock(), other ? `${nameOf(other[0])}: ${other[1]}` : modeName()]; },
    title(won) { const at = standings().findIndex(([id]) => id === myId); return won || at < 1 ? '' : `PLACE ${at + 1}`; },
    score: () => standings().slice(0, 3).map(([id, n], i) => `${i + 1}. ${nameOf(id)} ${n}`).join(' · '),
  };
  MODE_RULES.friends = new Proxy(SOLO, { get: (own, key) => key in own ? own[key] : MODE_RULES[own.of][key] });
  function soloOver(best) { endMatch(best === myId ? 'ally' : best ? 'enemy' : null, best === myId ? 'TIME UP · You had the most kills!' : best ? T('TIME UP · {name} had the most kills', { name: nameOf(best) }) : 'TIME UP · a draw'); }
  socket.on('matchEvent', ({ from, evt } = {}) => {
    if (evt?.t !== 'solo' || !mpGuest() || !mpTeamMatch() || from !== pvpMatch.hostId || match.over || !evt.kills || typeof evt.kills !== 'object') return;
    match.ffaKills = { ...evt.kills };
    if ('best' in evt) { matchDeaths = { ...evt.deaths }; soloOver(evt.best); } else updateMatchHUD();
  });
  // Where they begin: round the middle, each on a side of their own. (Everybody works it out alone, and comes to the same places.) Later the place that is
  // farthest from everybody, but only on a map too small for the usual way (ffaPickSpawn), which would put all of them on one line.
  function spot() {
    const { halfX, halfZ } = MAP_BOT_BOUNDS[activeMapName] || getMapBoundsRect(), free = ffaCandidates(), tight = free.length < 6;
    if (!pvpMatch?.matchId || match && !tight) return null;
    const round = (i, n, taken = []) => {
      const a = i / n * Math.PI * 2 + .6, x = Math.cos(a) * halfX * .75, z = Math.sin(a) * halfZ * .75, far = c => Math.hypot(c.x - x, c.z - z);
      if (tight) { const [rx, rz] = resolvePosCollisions(x, z, 0); return { x: rx, z: rz }; }
      return free.filter(c => !taken.some(t => Math.hypot(c.x - t.x, c.z - t.z) < 5)).reduce((best, c) => far(c) < far(best) ? c : best);
    };
    if (match) {
      const others = Object.entries(remoteMeshes).filter(([id, m]) => id !== myId && m.visible && !players[id]?.dead).map(([, m]) => m.position), room = p => Math.min(99, ...others.map(o => Math.hypot(o.x - p.x, o.z - p.z)));
      return Array.from({ length: 8 }, (_, i) => round(i, 8)).reduce((best, p) => room(p) > room(best) ? p : best);
    }
    const all = [myId, ...pvpMatch.opponents.map(o => o.socketId)].sort(), at = []; for (const i of all.keys()) at.push(round(i, all.length, at));
    for (const p of at) _ffaTaken.push({ ...p, at: Date.now() });      // (the bots begin somewhere else)
    return at[all.indexOf(myId)];
  }
  const ofRoom = () => !!match?.cfg.friends && !!room;
  // The end of a match of the room: the host starts the next one with the big button, everybody else goes back and waits there.
  function over() {
    const mine = ofRoom(), b = $('play-again-btn').querySelector('b');
    b.textContent = mine && !hosting() ? 'BACK TO THE ROOM' : 'PLAY AGAIN';
    if (match?.cfg.friendly && window.Sushi) $('match-over-sushi').textContent = 'Friends against friends: this one is not on the rankings.';
    if (match?.cfg.friends) $('play-again-sub').textContent = !mine ? '' : hosting() ? PLAYS[match.cfg.friends][0] : 'The host starts the next one';
  }
  function again() {
    if (!match?.cfg.friends) return false;
    if (!room) PVP_EASY.play(); else if (hosting()) start(); else show();      // (no room any more: a match against bots)
    return true;
  }
  function show() { if (match || gameStarted || inLobby) teardownMatchWorld(); openModeMenu(); }
  window.PVP_FRIENDS = { enter, begin, over, again, spot, shown: () => { if (room) draw(); }, get code() { return room?.code; } };
})();
