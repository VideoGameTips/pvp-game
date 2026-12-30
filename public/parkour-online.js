// 🏃 PARKOUR against real people: rounds, everybody at once, and every round on a course nobody has seen: the host deals a number, and each page builds the same course from it. The first across the line has the round, and whoever has enough rounds has won.
// Each page runs its own runner and times it from its own GO, so a slow line costs nobody the race: the host waits a moment after the first one is in, and then
// the shortest time counts. People meet in a room of theirs (friends.js), or because two run here alone at the same time (race-queue.js asks them both).
//   matchEvent { t: 'pk', … }   here: I stand on the start · go: this round begins, on this course (seed) · done: my time in this round · won: the host's word on it, with the score
(() => {
  'use strict';
  I18N.add({ 'W · run     SPACE · jump     SHIFT · slide': 'W · 跑     空格 · 跳     Shift · 滑铲', 'Push the stick forward to run': '摇杆往前推就跑', 'R · from the start again': 'R · 从头再来', 'R · this course again': 'R · 再跑这一条', 'YOU': '你', 'YOU WIN': '你赢了', 'FINISH': '终点', 'ROUND {n}': '第 {n} 回合', 'The first to {n} rounds wins': '先赢 {n} 回合的赢', 'Waiting for the others…': '等其他人…',
    '{name} is running here too': '{name} 也在这里跑', 'RACE!': '比一场！', 'Waiting for {name}…': '等 {name}…', '{name} wants to race you!': '{name} 想和你比！', 'NOBODY': '没有人', 'nobody got there': '没有人跑到', '{name} wins {score}': '{name} 赢了，{score}', '{name} WINS': '{name} 赢了', 'RACE A FRIEND': '和朋友比',
    'AGAIN': '再来', ' (SPACE)': '（空格）', 'LEVEL {n}': '第 {n} 关', 'LEVEL {n} DONE': '第 {n} 关过了', 'Your best time!': '你最快的一次！', 'Your best: {b}': '你最快：{b}', 'Before you land: hold SHIFT, and you roll': '落地前按住 Shift，会翻滚', 'Before you land: SLIDE, and you roll': '落地前点滑铲，会翻滚',
    'VENTS': '通风管', 'UP AND UP': '一层一层爬', 'BARS': '单杠', 'WALL AND BAR': '墙和杠', 'THREE BALLS': '三个铁球', 'CHIMNEYS': '烟囱', 'LOOSE BOARDS': '会掉的木板', 'ZIGZAG': '左墙右墙', 'TURNING ARMS': '转杆', 'STEAM': '蒸汽', 'CRANES': '吊车', 'TWO TRAINS': '两列火车', 'DRAWERS': '会推人的抽屉', 'WIRE TO WIRE': '滑索接滑索', 'THE WALLS': '最后的墙',
    'SPACE over it, SHIFT under it': '空格翻过去，Shift 滑过去', 'JUMP over it, SLIDE under it': '点跳翻过去，点滑铲滑过去', 'SPACE at the wall, you climb by yourself': '朝墙按空格，会自己爬上去', 'JUMP at the wall, you climb by yourself': '朝墙点跳，会自己爬上去', 'SPACE to the red bar. SPACE lets go: at the front of the swing': '跳起来抓红杠。荡到最前面，按空格松手', 'JUMP to the red bar. JUMP lets go: at the front of the swing': '跳起来抓红杠。荡到最前面，点跳松手',
    'From the blue wall to the red bar. SPACE lets go: at the front': '从蓝墙跳去抓红杠。荡到最前面，按空格松手', 'From the blue wall to the red bar. JUMP lets go: at the front': '从蓝墙跳去抓红杠。荡到最前面，点跳松手', 'Wait for the ball, then run': '等铁球荡开，再跑', 'SPACE from one to the next. Let go of W above it': '空格一个一个跳，到了上面松开 W', 'JUMP from one to the next. Let go of the stick above it': '点跳一个一个跳，到了上面松开摇杆', 'Keep running: they fall': '别停：踩过的会掉下去',
    'SPACE from wall to wall': '按空格，从这面墙跳到那面墙', 'JUMP from wall to wall': '点跳，从这面墙跳到那面墙', 'SPACE over the red one, SHIFT under the orange one': '红的按空格跳过去，橙的按 Shift 滑过去', 'JUMP over the red one, SLIDE under the orange one': '红的点跳，橙的点滑铲', 'Run over the red grating while it blows': '趁喷气的时候踩上红格子',
    'Jump when it comes towards you': '等它朝你过来再跳', 'Down onto the train, over to the other one': '跳到火车顶上，再跳到另一列', 'Run while they are shut': '趁它们缩回去的时候跑', 'At the end of the wire: over to the other one': '滑到头，跳去抓另一根', 'SPACE from wall to wall, all the way to the end': '按空格，一面墙接一面墙，一直到头', 'JUMP from wall to wall, all the way to the end': '点跳，一面墙接一面墙，一直到头' });
  const C = window.PVP_PARKOUR, M = C.me, T = I18N.t, COUNT = 3.4, LATER = .7, CARD = 3.4, TOO_LONG = 180;      // seconds: the countdown; how long the host waits for a shorter time; how long a round's card stays; a round nobody finishes
  const N = C.net = { on: false, round: 0, need: 3, ids: [], names: {}, wins: {}, times: {}, card: null, how: null };
  const HOW = round => ({ hot: Math.min(1, .15 + round * .15), hard: round < 3 ? [1, 3, 1] : [1, 2, 2] });      // five stages and the walls; hotter from round to round
  N.HOW = HOW;
  const say = more => socket.emit('matchEvent', { t: 'pk', round: N.round, ...more });
  const others = () => pvpMatch?.opponents || [];                                                                       // (somebody who leaves is taken off that list: online.js)
  N.name = id => id === myId ? T('YOU') : players[id]?.name || N.names[id] || '?';

  // ── a match ──
  N.begin = () => {
    N.look(false); const ids = [myId, ...others().map(o => o.socketId)].sort();
    Object.assign(N, { on: true, round: 0, ids, wins: Object.fromEntries(ids.map(id => [id, 0])), times: {}, card: null, need: ids.length > 2 ? 2 : 3, t: 0, tell: 0, close: 0, next: 0, last: 0, here: new Set(N.early?.at > performance.now() - 15000 ? N.early.ids : []), early: null, how: null });
    for (const o of others()) N.names[o.socketId] = o.name || players[o.socketId]?.name || '?';
    C.restart(); M.wait = 99;
  };
  N.end = () => { N.look(false); N.on = false; N.card = N.how = null; };
  function go(round, seed) { Object.assign(N, { round, times: {}, card: null, close: 0, next: 0, how: { seed, ...HOW(round) } }); C.restart(); M.wait = COUNT; }
  // The host deals. The robot has to come through first: nobody gets a course that cannot be run.
  function deal(round) {
    let seed; for (let i = 0; i < 6; i++) { seed = Math.random().toString(36).slice(2, 10) || 'a'; C.build(C.deal(seed, HOW(round))); if (C.robot.run({ most: 10 }).done) break; }
    say({ go: round, seed }); go(round, seed);
  }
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
      if (mpHost() && (left.every(o => N.here.has(o.socketId)) || N.t > 9)) deal(1);
      return;
    }
    if (!mpHost()) return;
    if (N.close > 0) { if ((N.close -= dt) <= 0 || left.every(o => N.times[o.socketId]) && N.times[myId]) decide(); }
    else if (N.next > 0) { if ((N.next -= dt) <= 0) deal(N.round + 1); }
    else if (M.phase === 'run' && M.clock > TOO_LONG) decide();
  };
  const time = v => typeof v === 'number' && v > 5 && v < 1000 ? v : null;
  socket.on('matchEvent', ({ from, evt } = {}) => {
    if (evt?.t !== 'pk') return;
    if (evt.here) { if (N.on) N.here.add(from); else { N.early ||= { ids: new Set() }; N.early.ids.add(from); N.early.at = performance.now(); } return; }      // (their page may be quicker than mine)
    if (!N.on || match?.over || !N.ids.includes(from)) return;
    if (time(evt.done) && evt.round === N.round && !N.card) { N.times[from] = evt.done; if (mpHost()) N.close ||= LATER; return; }
    if (from !== pvpMatch?.hostId) return;                                                                              // the rest is the host's word
    if (evt.go > N.round && evt.go < 40 && /^[a-z0-9]{1,12}$/.test(evt.seed)) go(evt.go, evt.seed);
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
