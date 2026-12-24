// 🏆 THE PARTY CUP: five small games in a row against the same five rivals, points after each, a podium at the end.
// Fetched when somebody opens it (party_cup in packs.js, openExtraMode in map-loader.js). It has no rules of its own: each game is a mode of
// party-modes.js or mode-dice.js with a shorter clock and `cup: { n }` in its numbers. What the rest of the game asks it for:
//   open()       from the card, or PLAY on the page of Party Brawl
//   gameOver()   endMatch and the match clock: a game of the cup is over, so there are points and the next one, not the results
//   left()       teardownMatchWorld: somebody went to the menu or the lobby, so the cup is over, wherever it was
//   song         musicWanted: the tune of the podium
(() => {
  'use strict';
  const POINTS = [6, 4, 3, 2, 1, 0], SECONDS = 60, RIVALS = 5, GAMES = 5, FIRST = 'piefight';
  const HOW = {
    piefight: 'Throw pies. Knock down the most!',
    roulette: 'A new gun every 20 seconds. Knock down the most!',
    rocket_rumble: 'Rockets only. Blow up the most!',
    sniper_only: 'One sniper rifle each. Hit the most!',
    oitc: 'One bullet, one hit. Missed? Use the knife!',
    gungame: 'Every hit that counts gives you the next gun. Get the furthest!',
  };
  I18N.add?.({
    'GAME {n} OF {all}': '第 {n} 个，一共 {all} 个', 'Throw pies. Knock down the most!': '扔派砸人，打倒最多的赢！', 'A new gun every 20 seconds. Knock down the most!': '每 20 秒换一把枪，打倒最多的赢！',
    'Rockets only. Blow up the most!': '只有火箭，炸倒最多的赢！', 'One sniper rifle each. Hit the most!': '每人一把狙击枪，打倒最多的赢！', 'One bullet, one hit. Missed? Use the knife!': '一发子弹，打中就倒。没打中？用刀！',
    'Every hit that counts gives you the next gun. Get the furthest!': '打倒一个，换下一把枪。走得最远的赢！', 'TIME!': '时间到！', 'Next: {game}': '下一个：{game}', 'Next: the winners': '接下来：领奖！', 'GO ON': '继续', 'LEAVE': '不玩了',
    'YOU WIN THE CUP!': '你赢了派对杯！', '{name} WINS THE CUP': '{name} 赢了派对杯', 'You came {place} of 6 · {n} points': '你是第 {place} 名，一共 {n} 分', '{n} points': '{n} 分', 'ANOTHER CUP': '再来一杯', 'BACK TO THE LOBBY': '回大厅', 'CUP TABLE': '积分表', 'CUP RESULT': '派对杯结果',
  });
  const $ = id => document.getElementById(id), t = (s, o) => I18N.t(s, o);
  let cup = null, turning = false, stage = null;

  // ── counting (tools/verify-party-cup.js) ──
  // One game: most first; as many: fewer falls first; still the same: you. Gives everybody `place`, `got` and a new `total`.
  function countGame(people) {
    const row = [...people].sort((a, b) => b.count - a.count || a.falls - b.falls || !!b.me - !!a.me);
    row.forEach((p, i) => { p.place = i; p.got = POINTS[i]; p.total += p.got; if (!i) p.firsts++; });
    return row;
  }
  // The table: most points; as many: more games won, then the better last game.
  const table = people => [...people].sort((a, b) => b.total - a.total || b.firsts - a.firsts || a.place - b.place);
  function deal(modes, maps) {      // which games, where: pies first, none twice, never the same map twice in a row
    const list = [FIRST, ...shuffled(modes.filter(id => id !== FIRST)).slice(0, GAMES - 1)], places = shuffled(maps);
    return list.map((mode, i) => ({ mode, map: places[i % places.length] }));
  }

  // Later, if this cup is still going on. A window that is open (the settings) is waited for.
  function after(ms, go) {
    const mine = cup, wait = () => { if (cup !== mine) return; if (anyDialogOpen()) setTimeout(wait, 400); else go(); };
    return setTimeout(wait, ms);
  }

  // ── from game to game ──
  function open() {
    if (!gunsReady()) { withGuns(open); return; }
    quit();
    const cast = shuffled(Object.keys(window.CHAT_CAST || {}).filter(id => TEAMMATE_SKINS[id])).slice(0, RIVALS);
    const person = more => ({ total: 0, firsts: 0, place: 0, got: 0, count: 0, falls: 0, ...more });
    cup = { n: 0, kills: 0, games: deal(Object.keys(HOW), mapPoolForMode(FIRST)), people: [person({ me: true, name: 'You' }), ...cast.map(charId => person({ charId, name: CHAT_CAST[charId].name, skin: TEAMMATE_SKINS[charId] }))] };
    eachFrame('party cup', tick, 'draw');
    play();
  }
  function play() {
    const mine = cup, { mode, map } = cup.games[cup.n];
    fetchedBehindCover(modeIsHere(mode) ? 'party' : modePack(mode), PVP_SETS.label(mode)).then(here => {
      if (cup !== mine) return;
      if (!here) { openModeMenu(); return; }
      if (match || gameStarted || inLobby) { turning = true; try { teardownMatchWorld(); } finally { turning = false; } }
      closeOtherDialogs();
      for (const id of ['overlay', 'mode-screen', 'loadout-screen', 'shop-screen']) { const el = $(id); if (el) el.style.display = 'none'; }
      selectedModeConfig = { ...GAME_MODE_CONFIGS[mode], of: mode, enemies: RIVALS, timeLimit: SECONDS, cup: { n: cup.n } };
      applyJumpTuning(false);
      selectedMap = map;
      keepOrDefaultKit(); sanitizeLoadoutSlots(); resetCombatResources();
      activeSlot = 'primary'; equipActiveSlot(); warmKit();
      startOnMap(() => {
        if (cup !== mine) return;
        gameStarted = true;
        const draft = window.PVP_LOBBY_DRAFT;
        window.PVP_LOBBY_DRAFT = { enemy: cup.people.filter(p => p.charId).map(({ charId }) => ({ charId })) };
        try { spawnGameBots(); } finally { window.PVP_LOBBY_DRAFT = draft; }
        gameBots.forEach((bot, i) => { cup.people[i + 1].id = bot.id; });
        requestPointerLockSafe(); startLoop(); showFloatingSettingsButton(true);
        $('cup-table')?.remove();
        card(t('GAME {n} OF {all}', { n: cup.n + 1, all: GAMES }), t(PVP_SETS.label(mode)), t(HOW[mode]));
      });
    });
  }
  function card(small, big, line) {
    $('cup-card')?.remove();
    const el = document.createElement('div'); el.id = 'cup-card'; el.dataset.noI18n = '';
    for (const [tag, words] of [['small', small], ['b', big], ['span', line]]) if (words) el.append(Object.assign(document.createElement(tag), { textContent: words }));
    document.body.append(el);
  }
  function gameOver() {
    if (!cup || !match || match.over) return;
    match.over = true; match.active = false;
    const steps = match.arcade === 'gungame';
    cup.kills += matchScore[myId] || 0;
    for (const p of cup.people) { const id = p.me ? myId : p.id; p.count = (steps ? match.gunTier : match.ffaKills)[id] || 0; p.falls = matchDeaths[id] || 0; }
    const before = table(cup.people);
    countGame(cup.people);
    socket.emit('leaveMatch');
    cleanMatch();
    matchEpoch++; cancelAutoRespawn(); _pendingDeathJobs.clear(); _afterKillcam.length = 0;      // (nobody comes back into this one)
    stopKillcam(); stopKillerView(); exitSpectator(); resetPlayerView(); stopSocialView(); hideDeathCard(); clearFeed();
    for (const id of ['waiting-screen', 'death-screen', 'match-hud']) $(id).style.display = 'none';
    card('', t('TIME!'), '');
    jingle([[0, 79, .12], [.14, 79, .12], [.28, 84, .5]]);
    if (cup.n + 1 < GAMES) getReady(cup.games[cup.n + 1]);
    after(1300, () => { $('cup-card')?.remove(); showTable(before); });
  }
  // The next game is fetched and built while everybody looks at the points. When it does not come, play() asks again and says so.
  function getReady({ mode, map }) {
    (modeIsHere(mode) ? Promise.resolve() : needPack(modePack(mode))).then(() => needMap(map)).catch(e => console.warn('[cup]', e.message));
  }

  // ── the points ──
  const face = (p, size) => { const pic = p.charId && window.CHAT_AVATAR?.(p.charId, size); if (pic) return pic; const i = document.createElement('i'); i.innerHTML = PVP_ICON('star'); return i; };
  function showTable(before) {
    const last = cup.n + 1 === GAMES, now = table(cup.people), el = document.createElement('section');
    releasePointer();
    el.id = 'cup-table'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'CUP TABLE');
    el.innerHTML = `<h2>${PVP_ICON('crown')}<span>PARTY CUP</span></h2><p data-no-i18n></p><ol data-no-i18n></ol><footer><span data-no-i18n></span><button type="button" class="btn main">GO ON</button><button type="button" class="btn">LEAVE</button></footer>`;
    el.querySelector('p').textContent = t('GAME {n} OF {all}', { n: cup.n + 1, all: GAMES }) + ' · ' + t(PVP_SETS.label(cup.games[cup.n].mode));
    const list = el.querySelector('ol'), rows = new Map();
    for (const p of before) {
      const li = document.createElement('li'); if (p.me) li.className = 'me';
      li.append(document.createElement('em'), face(p, 40), Object.assign(document.createElement('b'), { textContent: p.me ? t('You') : p.name }), Object.assign(document.createElement('u'), { textContent: '+' + p.got }),
        Object.assign(document.createElement('strong'), { textContent: p.total - p.got }));
      rows.set(p, li); list.append(li);
    }
    const number = () => [...list.children].forEach((li, i) => { li.firstChild.textContent = i + 1; });
    number(); document.body.append(el);
    const [go, leave] = el.querySelectorAll('button'), next = el.querySelector('footer span');
    next.textContent = last ? t('Next: the winners') : t('Next: {game}', { game: t(PVP_SETS.label(cup.games[cup.n + 1].mode)) });
    let gone = false;
    const onwards = () => { if (gone || !el.isConnected) return; gone = true; go.disabled = true; if (last) podium(); else { cup.n++; play(); } };
    bindTap(go, onwards); bindTap(leave, openModeMenu);
    if (last) after(100, prepareStage);
    after(700, () => {                                      // what this game was worth
      el.classList.add('got');
      const mine = cup.people[0]; jingle(mine.place === 0 ? [[0, 72, .12], [.12, 76, .12], [.24, 79, .12], [.36, 84, .6]] : [[0, 72, .14], [.16, 76, .4]]);
    });
    after(1700, () => {                                     // and where everybody stands now: the rows change places
      const was = new Map([...list.children].map(li => [li, li.offsetTop]));
      for (const p of now) { const li = rows.get(p); li.lastChild.textContent = p.total; list.append(li); }
      number();
      for (const li of list.children) { const by = was.get(li) - li.offsetTop; if (by) li.animate([{ transform: `translateY(${by}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3,1.3,.5,1)' }); }
      playSoundEvent('radar_ping', { volume: .5, pitch: 1.2 });
      go.focus({ preventScroll: true });
    });
    const count = left => { if (gone) return; go.textContent = t('GO ON') + (left ? ` · ${left}` : ''); if (left) { if (left < 3) playSoundEvent('radar_ping', { volume: .3, pitch: .9 }); after(1000, () => count(left - 1)); } else onwards(); };
    go.dataset.noI18n = ''; go.textContent = t('GO ON');
    after(2600, () => count(3));
  }

  // ── the podium: a small stage of its own, away from every map ──
  const GOLD = [0xffc53d, 0xc9d3dd, 0xd98a4a], PARTY_COLORS = [0xff4f6d, 0xffc53d, 0x3da9fc, 0x4fd18b, 0xb06cff, 0xff8a3d];
  const SPOTS = [{ x: 0, high: 1.5 }, { x: -1.75, high: 1.0 }, { x: 1.75, high: .7 }];
  const ACTS = [['shuffle', 'victory', 'backflip', 'cheer'], ['clap', 'thumbs_up'], ['wave', 'clap']];
  function prepareStage() {
    if (stage) return;
    needPack('emotes').catch(() => {});                     // (without them they simply stand there)
    const S = new THREE.Scene(), eye = new THREE.PerspectiveCamera(40, 1, .1, 60), mine = [];
    const make = (geometry, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geometry, material); m.position.set(x, y, z); S.add(m); mine.push(geometry, material); return m; };
    S.background = paintedTexture(8, 256, (g, w, h) => { const c = g.createLinearGradient(0, 0, 0, h); [[0, '#2b1650'], [.6, '#7a2f86'], [1, '#ff8a5c']].forEach(([at, tint]) => c.addColorStop(at, tint)); g.fillStyle = c; g.fillRect(0, 0, w, h); });
    mine.push(S.background);
    S.add(new THREE.HemisphereLight(0xffffff, 0x8a5a78, 1.5));
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.1); sun.position.set(2.5, 5, 6); S.add(sun);
    const rays = make(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: paintedTexture(512, 512, (g, w) => {
      for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(w / 2, w / 2); g.arc(w / 2, w / 2, w / 2, i * .6283, i * .6283 + .314); g.closePath(); g.fillStyle = 'rgba(255,214,120,.28)'; g.fill(); }
    }) }), 0, 2.4, -3);
    mine.push(rays.material.map);
    make(new THREE.CylinderGeometry(4.6, 4.9, .3, 48), new THREE.MeshLambertMaterial({ color: 0x4a2466 }), 0, -.15, 0);
    make(new THREE.TorusGeometry(4.62, .06, 8, 64), new THREE.MeshBasicMaterial({ color: 0xffc53d }), 0, .0, 0).rotation.x = Math.PI / 2;
    const three = table(cup.people).slice(0, 3), bodies = three.map((p, i) => {
      const { x, high } = SPOTS[i], name = p.me ? t('You') : p.name;
      const front = paintedTexture(256, Math.round(256 * high / 1.6), (g, w, h) => {
        g.fillStyle = '#' + GOLD[i].toString(16).padStart(6, '0'); g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,18,50,.88)'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = `900 ${Math.min(104, h * .56)}px system-ui, sans-serif`; g.fillText(i + 1, w / 2, h * .36);
        let size = 30; do g.font = `800 ${size}px system-ui, sans-serif`; while (g.measureText(name).width > w - 18 && --size > 14);
        g.fillText(name, w / 2, h * .8);
      });
      const side = new THREE.MeshLambertMaterial({ color: GOLD[i] }), face = new THREE.MeshLambertMaterial({ map: front }); mine.push(front, side, face);
      const block = new THREE.Mesh(new THREE.BoxGeometry(1.6, high, 1.4), [side, side, side, side, face, side]); block.position.set(x, high / 2, 0); S.add(block); mine.push(block.geometry);
      const body = p.me ? makePlayerMesh('You', false, 'ally', mySkin || 'default', { hair: myHair, crown: !i }) : makePlayerMesh(p.name, false, 'ally', p.skin, { crown: !i });
      body.position.set(x, high, 0); body.rotation.y = -x * .12; S.add(body);
      return body;
    });
    // balloons at the sides, confetti over everything: one shape each, drawn many times
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(), turn = new THREE.Euler(), C = new THREE.Color();
    const many = (geometry, material, n, one) => { const m = new THREE.InstancedMesh(geometry, material, n), list = Array.from({ length: n }, (_, i) => { m.setColorAt(i, C.set(PARTY_COLORS[i % 6])); return one(i); }); m.frustumCulled = false; S.add(m); mine.push(geometry, material, m); return { m, list }; };
    const balloons = many(new THREE.SphereGeometry(.34, 14, 10), new THREE.MeshPhongMaterial({ shininess: 70, specular: 0x777777 }), 26, i => ({ x: (i % 2 ? 1 : -1) * (3 + Math.random() * 2.6), y: .6 + Math.random() * 4.4, z: -2 + Math.random() * 1.6, p: Math.random() * 6 }));
    const bits = many(new THREE.PlaneGeometry(.1, .06), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 170, () => ({ x: (Math.random() - .5) * 9, y: Math.random() * 6, z: -2 + Math.random() * 4.5, v: .7 + Math.random() * .8, p: Math.random() * 6, w: 2 + Math.random() * 4 }));
    const put = ({ m }, i, x, y, z, rx, ry, rz, k = 1) => m.setMatrixAt(i, M.compose(at.set(x, y, z), Q.setFromEuler(turn.set(rx, ry, rz)), size.set(k, k * (m === balloons.m ? 1.15 : 1), k)));
    stage = { S, eye, bodies, seconds: 0,
      tick(dt) {
        const s = stage.seconds += dt, wide = innerWidth / innerHeight, back = Math.max(9.2, 3.1 / (.364 * wide) + .7);      // (all three blocks, also on a phone that stands)
        eye.aspect = wide; eye.position.set(Math.sin(s * .28) * 1.1, 2.7, back + Math.max(0, 1 - s) * 3); eye.lookAt(0, wide < .8 ? 1.5 : innerHeight < 480 ? 1.05 : 1.3, 0); eye.updateProjectionMatrix();
        rays.rotation.z = s * .12;
        bodies.forEach((body, i) => {
          restoreEmotePose(body); animateCharacterMesh(body, dt);
          const acts = ACTS[i], def = EMOTES.find(e => e.id === acts[Math.floor(s / 5 + i * .3) % acts.length]), into = (s + i * 1.5) % 5;
          if (into * 1000 < def.duration) poseEmote(body, def.id, into);
        });
        balloons.list.forEach((b, i) => put(balloons, i, b.x + Math.sin(s * .8 + b.p) * .1, b.y + Math.sin(s * 1.1 + b.p) * .14, b.z, 0, 0, Math.sin(s + b.p) * .1));
        bits.list.forEach((b, i) => { b.y -= b.v * dt; if (b.y < 0) b.y = 5.6; put(bits, i, b.x + Math.sin(s * 1.3 + b.p) * .25, b.y, b.z, s * b.w, b.p + s, 0); });
        balloons.m.instanceMatrix.needsUpdate = bits.m.instanceMatrix.needsUpdate = true;
      },
      clear() { bodies.forEach(disposeBody); mine.forEach(x => x.dispose?.()); } };
    stage.tick(0);
    try { renderer.compile(S, eye); } catch (e) { console.warn('[cup]', e); }
  }
  function podium() {
    prepareStage();
    $('cup-table')?.remove();
    const row = table(cup.people), me = cup.people[0], won = row[0] === me, el = document.createElement('section');
    stage.seconds = 0; stage.on = true;
    el.id = 'cup-podium'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'CUP RESULT');
    el.innerHTML = `<header data-no-i18n><h2></h2><p></p></header><footer><ol data-no-i18n></ol><div id="cup-reward" style="display:none"></div><div id="cup-sushi"></div><div class="cup-go"><button type="button" class="btn main">ANOTHER CUP</button><button type="button" class="btn">BACK TO THE LOBBY</button></div></footer>`;
    el.querySelector('h2').textContent = won ? t('YOU WIN THE CUP!') : t('{name} WINS THE CUP', { name: row[0].name });
    el.querySelector('p').textContent = won ? t('{n} points', { n: me.total }) : t('You came {place} of 6 · {n} points', { place: row.indexOf(me) + 1, n: me.total });
    for (const [i, p] of row.entries()) { const li = document.createElement('li'); if (p.me) li.className = 'me'; li.append(`${i + 1} `, Object.assign(document.createElement('b'), { textContent: p.me ? t('You') : p.name }), ` ${p.total}`); el.querySelector('ol').append(li); }
    document.body.append(el);
    const [again, home] = el.querySelectorAll('button');
    bindTap(again, open); bindTap(home, () => { teardownMatchWorld(); selectMode('lobby13'); });
    releasePointer(); again.focus({ preventScroll: true });
    jingle([[0, 67, .13], [.16, 67, .13], [.32, 67, .13], [.48, 72, .5], [1, 67, .2], [1.22, 76, .9]], 1);
    after(1500, () => { PVP_CUP.song = 'podium'; });
    // the whole cup is one match: one win or one loss, one reward, one result for the rankings
    contractsOnMatchEnd(won ? 'ally' : 'enemy');
    awardMatchCredits(cup.kills, won, false);
  }

  // ── sounds ──
  // [when, note, how long]: a little brass, with the bass an octave and a half below.
  function jingle(notes, loud = .8) {
    const ctx = getAudioCtx(); if (!ctx) return;
    const out = ctx.createGain(), from = ctx.currentTime + .03; out.gain.value = .5 * loud; out.connect(ctx.destination);
    for (const [at, note, long] of notes) { _MV.stab(ctx, from + at, out, [note, note + 7], long + .25, 1); _MV.pluck(ctx, from + at, out, [note, note + 12], long + .3, .8, { w: 'square' }); }
    _MV.bass(ctx, from, out, [notes[0][1] - 24], .3, .8);
  }
  // The podium: C, G, a minor, F, and a tune that goes up.
  const TUNE = [
    [[0, 2, 4], [2, 1, 4], [3, 1, 4], [4, 6, 7], [10, 2, 4], [12, 4, 9]], [[0, 6, 8], [6, 2, 7], [8, 4, 6], [12, 4, 4]], [[0, 2, 5], [2, 1, 5], [3, 1, 5], [4, 6, 9], [10, 2, 7], [12, 4, 9]], [[0, 6, 10], [6, 2, 9], [8, 8, 7]],
    [[0, 2, 4], [2, 1, 4], [3, 1, 4], [4, 6, 7], [10, 2, 4], [12, 4, 9]], [[0, 6, 8], [6, 2, 9], [8, 4, 8], [12, 4, 6]], [[0, 3, 7], [3, 3, 9], [6, 2, 10], [8, 3, 9], [11, 3, 10], [14, 2, 11]], [[0, 8, 11], [8, 2, 8], [10, 2, 9], [12, 4, 11]]];
  MUSIC_TRACKS.podium = { bpm: 126, bars: 8, mix: { bass: 1, stab: .8, pluck: 1.1, bell: .8, drums: .9, pad: .5 }, send: { stab: .2, pluck: .25, bell: .45, pad: .3 }, bar(b) {
    const R = 60, c = [0, 4, 5, 3, 0, 4, 3, 4][b], root = _mNote(R, 'major', c, -2), ev = [_mE(0, 16, 'pad', _mChord(R, 'major', c, 0), .4)];
    for (let s = 0; s < 16; s += 2) ev.push(_mE(s, 1.6, 'bass', [root + (s % 8 === 6 ? 12 : 0)], s % 4 ? .6 : .9), _mE(s, 1, s % 4 ? 'ohat' : 'hat', null, .2));
    for (const s of [0, 4, 8, 12]) ev.push(_mE(s, 1, 'kick', null, .8)); for (const s of [4, 12]) ev.push(_mE(s, 1, 'clap', null, .5));
    for (const s of [0, 3, 6, 10]) ev.push(_mE(s, 2, 'stab', _mChord(R, 'major', c, 0), .5));
    for (const [s, d, deg] of TUNE[b]) ev.push(Object.assign(_mE(s, d * 1.1, 'pluck', [_mNote(R, 'major', deg, 1)], .75), { w: 'square' }));
    if (b % 4 === 0) ev.push(_mE(0, 8, 'bell', [_mNote(R, 'major', 4, 2)], .4));
    if (b === 7) for (const s of [12, 13, 14, 15]) ev.push(_mE(s, 1, 'snare', null, .3 + (s - 12) * .12));
    return ev;
  } };

  // ── every frame ──
  function tick(dt) {
    if (match?.roundActive && !match.over && match.cfg.cup) {
      const left = Math.ceil(match.timeLeft);
      if (left <= SECONDS - 2) $('cup-card')?.remove();
      if (left !== cup.said && left <= 5 && left > 0) playSoundEvent('radar_ping', { volume: .45, pitch: 1 + (5 - left) * .08 });
      cup.said = left;
    }
    if (!stage?.on) return;
    stage.tick(dt);
    renderer.render(stage.S, stage.eye);
    return FRAME_OVER;
  }
  function quit() {
    cup = null; PVP_CUP.song = null; offFrame('party cup');
    for (const id of ['cup-card', 'cup-table', 'cup-podium']) $(id)?.remove();
    stage?.clear(); stage = null;
  }
  window.PVP_CUP = { open, gameOver, left() { if (!turning && cup) quit(); }, song: null, countGame, table, deal, get now() { return cup; } };
})();
