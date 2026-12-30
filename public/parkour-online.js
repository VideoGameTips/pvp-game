// 🏃 PARKOUR against real people: rounds over the same course, everybody at once. The first across the line has the round, and whoever has enough rounds has won.
// Each page runs its own runner and times it from its own GO, so a slow line costs nobody the race: the host waits a moment after the first one is in, and then
// the shortest time counts. People meet in a room of theirs (friends.js), or because two run here alone at the same time (race-queue.js asks them both).
//   matchEvent { t: 'pk', … }   here: I stand on the start · go: this round begins · done: my time in this round · won: the host's word on it, with the score
(() => {
  'use strict';
  I18N.add({ 'W · run     SPACE · jump     SHIFT · slide': 'W · 跑     空格 · 跳     Shift · 滑铲', 'Push the stick forward to run': '摇杆往前推就跑', 'R · from the start again': 'R · 从头再来', 'YOU': '你', 'YOU WIN': '你赢了', 'FINISH': '到终点了', 'ROUND {n}': '第 {n} 回合', 'The first to {n} rounds wins': '先赢 {n} 回合的赢', 'Waiting for the others…': '等其他人…', '{name} is running here too': '{name} 也在这里跑', 'RACE!': '比一场！', 'Waiting for {name}…': '等 {name}…',
    '{name} wants to race you!': '{name} 想和你比！', 'NOBODY': '没有人', 'nobody got there': '没有人跑到', '{name} wins {score}': '{name} 赢了，{score}', 'RACE A FRIEND': '和朋友比', 'YOUR BEST': '你最快的一次', 'AGAIN': '再来', 'Your first time!': '第一次跑完！', 'NEXT: {name}': '下一个：{name}',
    'SPACE · jump': '空格 · 跳', 'JUMP · over the gap': '点跳 · 跳过去', 'SHIFT · slide under it': 'Shift · 从下面滑过去', 'SLIDE · under it': '点滑铲 · 从下面过去', 'SPACE · jump along the blue wall': '空格 · 贴着蓝墙跳，会在墙上跑', 'JUMP · along the blue wall': '点跳 · 贴着蓝墙，会在墙上跑', 'SPACE · jump at the wall, you climb by yourself': '空格 · 朝墙跳，会自己爬上去', 'JUMP · at the wall, you climb by yourself': '点跳 · 朝墙跳，会自己爬上去',
    'SPACE · jump to the red bar': '空格 · 跳向红杆，会荡过去', 'JUMP · to the red bar': '点跳 · 跳向红杆，会荡过去', 'Turn right, over the yellow beam. Mind the ball!': '右转，走黄色的梁。小心铁球！', 'SPACE · jump to the red wire': '空格 · 跳起来抓红色的滑索', 'JUMP · to the red wire': '点跳 · 抓红色的滑索', 'Before you land: hold SHIFT, and you roll': '落地前按住 Shift，会翻滚', 'Before you land: SLIDE, and you roll': '落地前点滑铲，会翻滚' });
  const C = window.PVP_PARKOUR, M = C.me, T = I18N.t, COUNT = 3.2, LATER = .7, CARD = 3.4, TOO_LONG = 180;      // seconds: the countdown; how long the host waits for a shorter time; how long a round's card stays; a round nobody finishes
  const N = C.net = { on: false, round: 0, need: 3, ids: [], names: {}, wins: {}, times: {}, card: null };
  const say = more => socket.emit('matchEvent', { t: 'pk', round: N.round, ...more });
  const others = () => pvpMatch?.opponents || [];                                                                       // (somebody who leaves is taken off that list: online.js)
  N.name = id => id === myId ? T('YOU') : players[id]?.name || N.names[id] || '?';

  // ── a match ──
  N.begin = () => {
    N.look(false); const ids = [myId, ...others().map(o => o.socketId)].sort();
    Object.assign(N, { on: true, round: 0, ids, wins: Object.fromEntries(ids.map(id => [id, 0])), times: {}, card: null, need: ids.length > 2 ? 2 : 3, t: 0, tell: 0, close: 0, next: 0, last: 0, here: new Set(N.early?.at > performance.now() - 15000 ? N.early.ids : []), early: null });
    for (const o of others()) N.names[o.socketId] = o.name || players[o.socketId]?.name || '?';
    C.restart(); M.wait = 99;
  };
  N.end = () => { N.look(false); N.on = false; N.card = null; };
  function go(round) { Object.assign(N, { round, times: {}, card: null, close: 0, next: 0 }); C.restart(); M.wait = COUNT; }
  N.finished = time => { N.times[myId] = time; say({ done: time }); if (mpHost()) N.close ||= LATER; };
  function decide() {
    const best = Object.entries(N.times).sort((a, b) => a[1] - b[1])[0]?.[0] || null; if (best) N.wins[best]++;
    say({ won: best, times: N.times, wins: N.wins }); over(best);
  }
  // What the host said about a round (or says).
  function over(best) {
    N.close = 0; N.card = { best, round: N.round, times: { ...N.times } }; if (M.phase === 'run' || M.phase === 'wait') { M.phase = 'over'; M.after = 0; }
    if (best && N.wins[best] >= N.need) N.last = mpHost() ? 3 : 2.4; else N.next = CARD;                               // (each page ends it for itself; the host last, so that nobody hears a stranger's side of it)
  }
  function finish(winner, words) { Object.assign(N, { last: 0, next: 0 }); endMatch(winner, words); }
  N.tick = dt => {
    if (!N.on || !match || match.over) return;
    N.t += dt; const left = others();
    if (!left.length && !(N.last > 0)) { match.forfeit = true; finish('ally', 'Your opponent left · no reward this time'); return; }
    if (N.last > 0) { if ((N.last -= dt) <= 0) { const id = N.card.best, score = N.ids.map(i => N.wins[i]).sort((a, b) => b - a).join(' : '); finish(id === myId ? 'ally' : 'enemy', T('{name} wins {score}', { name: id === myId ? players[myId]?.name || T('YOU') : N.name(id), score })); } return; }
    if (!N.round) {                                                                                                     // everybody says that they are here, until the host has heard it from all
      if ((N.tell -= dt) <= 0) { N.tell = .5; say({ here: true }); }
      if (mpHost() && (left.every(o => N.here.has(o.socketId)) || N.t > 9)) { say({ go: 1 }); go(1); }
      return;
    }
    if (!mpHost()) return;
    if (N.close > 0) { if ((N.close -= dt) <= 0 || left.every(o => N.times[o.socketId]) && N.times[myId]) decide(); }
    else if (N.next > 0) { if ((N.next -= dt) <= 0) { say({ go: N.round + 1 }); go(N.round + 1); } }
    else if (M.phase === 'run' && M.clock > TOO_LONG) decide();
  };
  const time = v => typeof v === 'number' && v > 5 && v < 1000 ? v : null;
  socket.on('matchEvent', ({ from, evt } = {}) => {
    if (evt?.t !== 'pk') return;
    if (evt.here) { if (N.on) N.here.add(from); else { N.early ||= { ids: new Set() }; N.early.ids.add(from); N.early.at = performance.now(); } return; }      // (their page may be quicker than mine)
    if (!N.on || match?.over || !N.ids.includes(from)) return;
    if (time(evt.done) && evt.round === N.round && !N.card) { N.times[from] = evt.done; if (mpHost()) N.close ||= LATER; return; }
    if (from !== pvpMatch?.hostId) return;                                                                              // the rest is the host's word
    if (evt.go > N.round) go(evt.go);
    else if ('won' in evt && evt.round === N.round && !N.card) {
      for (const id of N.ids) { N.wins[id] = Math.min(9, evt.wins?.[id] | 0); if (time(evt.times?.[id])) N.times[id] = evt.times[id]; }
      over(N.ids.includes(evt.won) ? evt.won : null);
    }
  });

  // ── two who run alone ──
  let looking = false, ask = null;                                                                                      // ask: { id, name, until, yes, waits }
  N.look = on => { if (on === looking) return; looking = on; ask = null; pill(); if (socket.connected) socket.emit('raceHere', { on }); };
  socket.on('connect', () => { if (looking) setTimeout(() => socket.emit('raceHere', { on: looking }), 1500); });
  socket.on('raceFound', d => { if (!looking || !d?.id) return; ask = { id: d.id, name: String(d.name || '?').slice(0, 24), until: performance.now() + (d.ms || 20000), yes: false }; pill(); C.sound?.('asked'); });
  socket.on('raceWaits', d => { if (ask?.id === d?.id) { ask.waits = true; pill(); } });
  socket.on('raceGone', d => { if (ask?.id === d?.id) { ask = null; pill(); } });
  function yes() { if (!ask || ask.yes) return; ask.yes = true; socket.emit('raceAnswer', { id: ask.id, yes: true }); pill(); }
  let el = null;
  function pill() {
    N.asked = !!ask; if (!ask) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement('div'); el.id = 'pk-ask'; el.innerHTML = '<span></span><button type="button" class="btn main"></button>'; document.body.append(el); bindTap(el.querySelector('button'), yes); }
    el.hidden = false; el.querySelector('span').textContent = T(ask.yes ? 'Waiting for {name}…' : ask.waits ? '{name} wants to race you!' : '{name} is running here too', { name: ask.name });
    const b = el.querySelector('button'); b.hidden = !!ask.yes; b.textContent = T('RACE!') + (isTouchUI() ? '' : ' (R)');
  }
  document.addEventListener('keydown', e => { if (ask && e.code === 'KeyR' && !e.repeat && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName)) yes(); });
  // Both said yes: straight from the run into the race (lobbyStart, online.js).
  N.meet = data => {
    ask = null; looking = false; pill(); teardownMatchWorld();
    pvpMatch = matchFrom(data); selectedMap = 'parkour'; selectedModeConfig = GAME_MODE_CONFIGS.parkour; document.getElementById('mode-screen').style.display = 'none';
    startOnMap(() => { gameStarted = true; spawnGameBots(); requestPointerLockSafe(); startLoop(); showFloatingSettingsButton(true); });
  };
  N.invite = () => withPack('friends', () => PVP_FRIENDS.enter(null, 'race'));
})();
