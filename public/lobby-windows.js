// The windows around a match: whom to duel, the room you wait in, the vote on the map, the kills you kept, and the plain window the
// people and places of The Nexus talk through. Who is in a room, whose vote counts and what is recorded is decided in game.js and on the server.

// ── DUEL: pick somebody to fight one against one ──
function openDuelPicker() {
  const recent = duelRecentRivals(), known = new Set(recent.map(r => r.id)), best = duelBestRecords(4, known);
  const keen = gameBots.filter(b => b.charId && b._wantsDuel && !b.dead && !known.has(b.charId)).slice(0, 6), all = Object.keys(window.CHAT_CAST || {});
  const humans = inLobby ? Object.values(players).filter(p => p && !p.isBot && !p.isDummy && p.id !== myId && remoteMeshes[p.id]) : [];   // the real people in The Nexus with you
  const person = (name, line, button) => `<div class="set"><span><b data-no-i18n>${escHtml(name)}</b>${line ? `<small>${escHtml(line)}</small>` : ''}</span>${button}</div>`;
  const known2 = (r, more) => person(castName(r.id), [duelRecordLine(r.e), more].filter(Boolean).join(' · '), `<button class="btn" data-duel="${escHtml(r.id)}">DUEL</button>`);
  const chips = ids => `<div class="seg">${ids.map(id => `<button data-duel="${escHtml(id)}" data-no-i18n>${escHtml(castName(id))}</button>`).join('')}</div>`, part = (title, html) => html ? `<h3>${title}</h3>${html}` : '';
  const panel = PVP_UI.open('duel-panel', 'DUEL 1V1', `<p class="win-note">1V1 · random arena · your current difficulty and loadout</p>
    ${part(`REAL PLAYERS HERE (${humans.length})`, humans.map(p => person(p.name || 'Player', '', `<button class="btn main" data-challenge="${escHtml(p.id)}">CHALLENGE</button>`)).join('') || '<p class="win-note">Nobody else is in The Nexus right now — send a friend the link.</p>')}
    ${part('UP FOR A FIGHT', keen.length ? chips(keen.map(b => b.charId)) : '')}
    ${part('RECENTLY FOUGHT', recent.map(r => known2(r, r.e.wonLastMatch ? 'beat you last time' : '')).join(''))}${part('BEST RECORD', best.map(r => known2(r)).join(''))}
    ${part(`EVERYONE (${all.length})`, chips(all))}`);
  PVP_UI.on(panel, 'duel', id => startDuelWith(id)); PVP_UI.on(panel, 'challenge', id => challengePlayer(id));
}

// ── The kills you kept: watch one again in the theater ──
function openKillLogList() {
  const how = k => [k.slide && 'Slide kill', k.kind === 'melee' && 'Blade kill', k.kind === 'explosive' && 'Explosive kill'].filter(Boolean);
  const { icon } = PVP_UI, mark = (name, ico, label, i, on) => `<button class="round${on ? ' on' : ''}" data-${name}="${i}" aria-label="${label}" title="${label}" aria-pressed="${!!on}">${icon(ico)}</button>`;
  const panel = PVP_UI.open('kill-log-panel', 'KILL LOG', `<p class="win-note" data-no-i18n>${I18N.t('{n}/{m} · Press a kill to watch it. A star keeps it when the list is full, a pin puts it on top.', { n: killLog.length, m: KILL_LOG_CAP })}</p>
    ${killLog.map((k, i) => `<div class="set kill"><button class="kl-watch" data-watch="${i}">${icon(k.kind === 'melee' ? 'knife' : k.kind === 'explosive' ? 'grenade' : 'gun')}<span><b data-no-i18n>${escHtml(k.victim)}</b><small>${[escHtml(k.weapon), new Date(k.ts).toLocaleTimeString(I18N.lang === 'zh' ? 'zh-CN' : 'en', { hour: '2-digit', minute: '2-digit' }), ...how(k)].join(' · ')}</small></span></button>
      ${mark('keep', 'star', 'Favorite', i, k.favorite)}${mark('pin', 'pin', 'Pin', i, k.pinned)}${mark('drop', 'trash', 'Delete', i)}</div>`).join('') || '<p class="win-note">No kills recorded yet — go get some!</p>'}`);
  const done = () => { saveKillLogToDisk(); openKillLogList(); };
  PVP_UI.on(panel, 'watch', i => { withPack('theater', () => { closeDialog('kill-log-panel'); openKillTheater(+i); }); });
  PVP_UI.on(panel, 'keep', i => { killLog[i].favorite = !killLog[i].favorite; done(); });
  PVP_UI.on(panel, 'pin', i => { killLog[i].pinned = !killLog[i].pinned; autoCleanupKillLog(); done(); });
  PVP_UI.on(panel, 'drop', async i => { if (killLog[i].favorite && !await uiConfirm('This replay is favorited. Delete anyway?')) return; killLog.splice(i, 1); done(); });
}

// ── A plain window for The Nexus: a title, and what the place puts in ──
function lobbyPanel(title) {
  releasePointer();
  const panel = PVP_UI.open('lobby-service-panel', title, '<div class="lobby-panel-content"></div>', { closing: () => { if (inLobby) requestPointerLockSafe(); } });
  panel.querySelector('.win-x').focus();
  return panel.querySelector('.lobby-panel-content');
}
function lobbyPanelChoice(host, label, fn) { const b = document.createElement('button'); b.className = 'btn choice'; b.textContent = label; b.onclick = fn; host.appendChild(b); }

// ── Which map: everybody in the room votes, or you alone choose ──
let _mapPick = null;   // { pickId, options, mine, bot, until, timer, el, vsBot }
function hideMapPick() { clearInterval(_mapPick?.timer); document.getElementById('map-pick')?.remove(); _mapPick = null; }
function _mapScreen(options, { who = '', note = '', flip, random, pick }) {
  hideMapPick();
  const el = document.createElement('div'), few = options.length <= 8; el.id = 'map-pick';
  el.innerHTML = `<h2>PICK THE MAP</h2>${who ? `<p>${who}</p>` : ''}<p id="mp-status" role="status"></p><div id="mp-cards" class="${few ? 'few' : ''}"></div>${note ? `<p class="win-note">${note}</p>` : ''}
    <div class="win-foot">${random ? '<button id="mp-random" class="btn main">RANDOM</button>' : ''}<button id="mp-leave" class="btn">${random ? 'BACK' : 'LEAVE'}</button></div>`;
  for (const id of options) {
    const card = document.createElement('button'), feel = few && mapFeel(id); card.type = 'button'; card.className = 'tile map'; card.dataset.mpMap = id;
    card.innerHTML = `<span class="mp-pic"><img alt="" loading="lazy" draggable="false" src="${MAP_PREVIEW_DIR}${id}.jpg"></span><b>${escHtml(mapCardLabel(id))}</b>${feel ? `<small>${mapPictureBlurb(feel)}</small>` : ''}<span class="mp-tags"></span>`;
    card.querySelector('img').addEventListener('error', e => {                    // no photo of this one: its plan from above
      const c = document.createElement('canvas'); c.width = 144; c.height = 224; e.target.replaceWith(c);
      needMap(id).then(() => drawMapPicture(c, mapPictureGrid(id), { flip }), () => {});
    }, { once: true });
    card.addEventListener('click', () => pick(id)); el.querySelector('#mp-cards').appendChild(card);
  }
  document.body.appendChild(el); _uiStopKeys(el);
  el.querySelector('#mp-leave').addEventListener('click', () => { if (!random) { socket.emit('leaveMapPick'); stagingLobbyMode = stagingLobbyState = null; } hideMapPick(); document.getElementById('mode-screen').style.display = 'flex'; });
  el.querySelector('#mp-random')?.addEventListener('click', () => pick('auto'));
  return el;
}
const _mapCard = id => _mapPick?.el.querySelector(`[data-mp-map="${id}"]`), _mapSay = (text, vars) => { _mapPick.el.querySelector('#mp-status').textContent = I18N.t(text, vars); };
function _mapTag(id, who, icon) { const tags = _mapCard(id)?.querySelector('.mp-tags'); if (tags) tags.insertAdjacentHTML('beforeend', `<span class="${icon}">${PVP_ICON(icon)}<span data-no-i18n>${escHtml(who)}</span></span>`); }
function showMapPick(d) {
  releasePointer(); hideStagingLobby();
  const options = (d.options || []).filter(id => MAP_GROUPS[id]); if (!options.length) return hideMapPick();
  const others = d.others || (d.vs ? [d.vs.name] : []), vsBot = d.vsBot !== undefined ? !!d.vsBot : !d.vs, tastes = Object.keys(MAP_BOT_TASTES), duel = d.mode === '1v1';
  const el = _mapScreen(options, { flip: d.team === 'enemy', pick: voteMapPick,
    who: duel ? `<span data-no-i18n>${I18N.t('YOU')} — ${vsBot ? I18N.t('BOT') : escHtml(others[0] || '?')}</span>` : others.length ? `<span data-no-i18n>${I18N.t('You and {n} others vote', { n: others.length })}</span>` : '',
    note: duel ? 'Same pick: that map. Different picks: a coin flip decides.' : others.length ? 'The map with the most votes plays; a tie is a coin flip.' : '' });
  _mapPick = { pickId: d.pickId, options, mine: null, vsBot, until: performance.now() + (d.ms || 15000), el,
    bot: vsBot ? botPickMap(options, tastes[Math.floor(Math.random() * tastes.length)], aiDifficulty(selectedDifficulty)) : null };
  const tick = () => { if (_mapPick && !_mapPick.mine) _mapSay('Pick a map · {n}s', { n: Math.max(0, Math.ceil((_mapPick.until - performance.now()) / 1000)) }); };
  for (const id of options.length > 3 ? [_mapPick.bot?.mapId] : options) if (id) fetchSoon(id);      // (map-loader.js: whichever wins is then here already)
  tick(); _mapPick.timer = setInterval(tick, 250);
}
function voteMapPick(id) {
  const mp = _mapPick; if (!mp || mp.mine || mp.result || !mp.options.includes(id)) return;
  mp.mine = id; fetchSoon(id); clearInterval(mp.timer); socket.emit('mapPickVote', { pickId: mp.pickId, mapId: id, botMapId: mp.bot ? mp.bot.mapId : null });
  _mapTag(id, I18N.t('YOU'), 'check'); _mapCard(id)?.classList.add('on');
  _mapSay(mp.vsBot ? 'The bot is looking at the maps…' : 'Locked in · waiting for the others…');
  if (mp.vsBot) setTimeout(() => {
    if (_mapPick !== mp || mp.result) return;
    _mapTag(mp.bot.mapId, I18N.t('BOT'), 'robot'); _mapSay('The bot picked {map}: it {why}', { map: I18N.t(mapCardLabel(mp.bot.mapId)), why: I18N.t(mp.bot.why) });
  }, 700);
}
socket.on('mapPickStart', showMapPick);
socket.on('mapPickLocked', () => { if (_mapPick && !_mapPick.result && !_mapPick.vsBot && _mapPick.mine) _mapSay('Both locked in…'); });
socket.on('mapPickResult', d => {
  const mp = _mapPick; if (!mp) return;
  mp.result = d; mp.mine ||= '?'; clearInterval(mp.timer);
  needMap(d.mapId).catch(() => {});              // built while the result is on show (if it does not come, the start of the match says so)
  for (const tags of mp.el.querySelectorAll('.mp-tags')) tags.textContent = '';
  for (const p of d.picks || []) _mapTag(p.mapId, p.bot ? I18N.t('BOT') : p.name, p.bot ? 'robot' : 'check');
  for (const card of mp.el.querySelectorAll('[data-mp-map]')) card.classList.toggle('won', card.dataset.mpMap === d.mapId); mp.el.classList.add('over');
  _mapCard(d.mapId)?.scrollIntoView({ block: 'center' });
  const n = (d.picks || []).length; _mapSay(d.coin ? 'Coin flip: {map}' : n > 1 ? 'Most votes: {map}' : n ? 'Your pick: {map}' : 'Nobody picked: {map}', { map: I18N.t(mapCardLabel(d.mapId)) });
});
socket.on('lobbyStart', hideMapPick);
// A match with bots only has nobody to vote with: you choose, and it starts.
function pickMapSolo(modeId, done) {
  const options = mapPoolForMode(modeId).filter(id => MAP_GROUPS[id]);
  const el = _mapScreen(options, { random: true, pick: id => { hideMapPick(); selectedMap = pickedMap = id; done(); } });
  _mapPick = { solo: true, options, el };
}

// ── The room a match with real people is gathered in ──
function showStagingLobby(mode) {
  let el = document.getElementById('staging-lobby');
  if (!el) { el = document.createElement('div'); el.id = 'staging-lobby'; document.body.appendChild(el); }
  el.style.display = 'flex'; renderStagingLobby();
}
function renderStagingLobby() {
  const el = document.getElementById('staging-lobby'), s = stagingLobbyState, mode = stagingLobbyMode || s?.mode; if (!el || !mode) return;
  const cfg = GAME_MODE_CONFIGS[mode] || {}, me = s?.players.find(p => p.socketId === myId), bots = me?.fillBots !== false, search = lobbySearchText();
  const solo = mode === '1v1';                          // one a side: no teams to change; it looks for a real opponent and offers the bot at once
  const team = (side, title, size) => { const list = s ? s.players.filter(p => p.team === side) : []; return `<section class="${side}"><h3>${title} (${list.length}/${size ?? '?'})</h3>${list.map(p => `<p>${PVP_ICON(p.ready ? 'check' : 'timer')}<b data-no-i18n>${escHtml(p.name)}</b>${p.socketId === myId ? '<small>YOU</small>' : ''}</p>`).join('') || '<p class="none">empty</p>'}</section>`; };
  const fact = el.querySelector('.lobby-fact')?.dataset.fact || pickFunFact();      // (the same one as long as you are here)
  el.innerHTML = `<div class="room"><header><h2>MATCH LOBBY</h2><p><b>${modeCardLabel(mode)}</b> · <span>WAITING FOR PLAYERS</span></p></header>
    <div class="teams">${team('ally', 'YOUR TEAM', cfg.allies != null ? cfg.allies + 1 : null)}${team('enemy', 'OPPONENTS', cfg.enemies)}</div>
    <p id="lobby-search" role="status">${search}</p>
    ${solo ? '' : PVP_UI.row('Fill missing slots with bots', PVP_UI.toggle('id="lobby-fillbots"', bots))}
    <div class="win-foot lobby-actions">${solo && me?.ready ? '<button id="lobby-bot-now" class="btn main">PLAY A BOT NOW</button>' : `<button id="lobby-ready" class="btn main">${me?.ready ? PVP_ICON('check') : ''}<span>${me?.ready ? 'READY!' : 'READY UP'}</span></button>`}${!solo && search ? '<button id="lobby-bot-now" class="btn">START WITH BOTS NOW</button>' : ''}${solo ? '' : '<button id="lobby-team-switch" class="btn">SWITCH TEAM</button>'}<button id="lobby-leave" class="btn">LEAVE LOBBY</button></div>
    <p class="win-note">${solo ? 'The first real player to pick 1v1 plays you — or a bot does' : bots ? 'It starts when everybody is ready. Bots fill the empty places.' : 'It starts when everybody is ready.'} <span>Then everybody votes on the map.</span></p>
    <p class="lobby-fact" data-fact="${escHtml(fact)}">${fact}</p></div>`;
  const ready = more => socket.emit('setLobbyReady', { ready: !!me?.ready, fillBots: bots, ...more }), press = (id, fn) => el.querySelector('#' + id)?.addEventListener('click', fn);
  press('lobby-fillbots', () => ready({ fillBots: !bots })); press('lobby-ready', () => ready({ ready: !me?.ready })); press('lobby-bot-now', () => ready({ ready: true, fillBots: true, now: true }));
  press('lobby-team-switch', () => socket.emit('switchLobbyTeam'));
  press('lobby-leave', () => { socket.emit('leaveStagingLobby'); hideStagingLobby(); stagingLobbyMode = stagingLobbyState = null; document.getElementById('mode-screen').style.display = 'flex'; });
  tickLobbySearch();
}

document.getElementById('kill-log-btn')?.addEventListener('click', () => openKillLogList());
