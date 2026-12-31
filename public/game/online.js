// ── Socket events ──────────────────────────────────────────────────────────
const WEAPON_DAMAGE = Object.fromEntries(WEAPONS.map(w=>[w.id, w.damage]));

socket.on('init', data => {
  pendingEnvironmentDamage.length = 0; environmentDamageSeq = 0; environmentDamageAck = 0;
  const oldId = myId, was = players;
  myId = data.id; players = data.players;
  Object.entries(players).forEach(([pid,p]) => { if(pid!==myId) spawnRemotePlayer(p); });
  const me = players[myId];
  if (oldId) lineIsBack(oldId, was);      // (line-cut.js)
  if (!(oldId && gameStarted) && me) camera.position.set(me.x, me.y+0.65, me.z);
  if (me) updateHealthHUD(me.hp);
});
// The banner used to latch: connect_error was the only thing that touched #err,
// so a one-second blip during a server restart left a permanent "server is down"
// bar over a game that had already reconnected. Clear it when we're back.
socket.on('connect_error', () => {
  const el = document.getElementById('err');
  el.style.display = 'block';
  el.textContent = I18N.t(IS_LOCAL_DEV ? 'Cannot reach the game server. Start it, then open http://localhost:3001' : 'No connection. Trying again…');
});
socket.on('connect', () => {
  const el = document.getElementById('err');
  el.style.display = 'none';
  el.textContent = '';
  endDuelUi();   // a reconnect is a new socket: any challenge in flight died with the old one (#46)
});
// Staging-lobby socket events
socket.on('lobbyState', data => {
  stagingLobbyState = data;
  data._searchEnd = data.searchLeft ? performance.now() + data.searchLeft : 0;   // 1v1 search (#46)
  if (stagingLobbyMode === data.mode) renderStagingLobby();
});
// What lobbyStart says about the match, as the game keeps it (pvpMatch).
const matchFrom = data => ({
  mode: data.mode,
  team: data.team,
  mvpRank: data.mvpRank,
  opponents: data.opponents || [],
  isHost: !!data.isHost,
  allyBotsToSpawn: data.allyBots || 0,
  enemyBotsToSpawn: data.enemyBots || 0,
  mapId: data.mapId || null, // 🗺️ server-picked map; overrides client's random pick
  hostId: data.hostId || (data.isHost ? myId : null),   // whose word the match is (#48)
  matchId: data.room ? data.matchId : null,             // (friends in a room of their own: friends.js)
});
socket.on('lobbyStart', data => {
  if (data.room) { withPack('friends', () => PVP_FRIENDS.begin(data)); return; }
  if (data.race) { withPack('mode_parkour', () => PVP_PARKOUR.net.meet(data)); return; }      // (two who ran alone: parkour-online.js)
  // Server says: time to start the match. Set up pvpMatch + spawn flow.
  hideStagingLobby();
  stagingLobbyMode = null;
  stagingLobbyState = null;
  pvpMatch = matchFrom(data);
  // Force every paired client to use the same map
  if (data.mapId) selectedMap = data.mapId;
  endDuelUi();
  // A challenge accepted in The Nexus (#46): the hub world is still running, so this goes
  // through the duel start rather than the first-match start below.
  if (data.duel) {
    startDuel('1v1', null, { map: data.mapId, vs: (data.opponents || []).map(o => o.name).filter(Boolean) });
    return;
  }
  showAnnouncement('MATCH FOUND',
    `${data.opponents.length + 1} player(s) · You are ${data.team.toUpperCase()}${pvpMatch.isHost ? ' (HOST)' : ''}`,
    '#44ff66', 2200);
  // Now spawn the game (will use pvpMatch.isHost to decide bot spawning)
  if (!gameStarted) startOnMap(() => {          // (you come into the room in spawnGameBots: nothing happens to you there before your map is here)
    if (gameStarted) return;
    gameStarted = true;
    spawnGameBots();
    requestPointerLockSafe();
    startLoop();
  });
});
socket.on('chatLine', data => {
  // From another player
  if (data.id === myId) return;
  const name = players[data.id]?.name || 'Player';
  pushChatLine(`${name}: ${data.emoji || '💬'} ${I18N.exact(data.text)}`, data.color || '#fff'); // exact phrases only: canned comms lines translate, typed chat doesn't
  showPlayerSpeech(data.id, `${data.emoji || '💬'} ${I18N.exact(data.text)}`, data.color || '#fff');
});
socket.on('playerJoined', p => {
  if (p.id === myId || p.ownerId === myId) return;            // (the server's word that you came in: 'init' said more; or that your bots did, some of which may be gone again)
  p = fromWire(p);
  players[p.id] = p;
  if (!remoteMeshes[p.id]) spawnRemotePlayer(p);
});
socket.on('playerLeft',   id => {
  delete players[id];
  removeBody(id);
  opponentLeft(id);
});
// A real opponent who leaves an elimination match — quits, closes the tab, drops — used to
// stay "alive" in it: the round could only end on its 60 s timer and every new round counted
// them in again, so whoever was left sat through minutes of empty rounds (#46). Now they're
// out, and with nobody left to fight (no enemy players, no bots) the match ends at once — a
// win, but an unpaid one (below).
function opponentLeft(id) {
  if (!pvpMatch || !(pvpMatch.opponents || []).some(o => o.socketId === id)) return;
  // playerLeft only says someone left the room *we* are in. Until our roster for the match
  // arrives that room is still Lobby 13 — and the opponent walking out of it into the duel
  // is not them leaving the duel. (Events on one socket arrive in order, so this is exact.)
  if (!pvpMatch.room || currentRoom !== pvpMatch.room) return;
  const leaver = pvpMatch.opponents.find(o => o.socketId === id);
  pvpMatch.opponents = pvpMatch.opponents.filter(o => o.socketId !== id);
  if (!match || match.over) return;
  // The host ran the match (and the bots, if any); nobody else can carry it on (#48). And
  // leaving is losing (#49): the host's team loses, the other team wins — still unpaid.
  // Sides come from lobbyStart (opponents' teams), not from `players`: leaving through the
  // match menu takes the host's bots out BEFORE the host, closing the tab after.
  if (id === pvpMatch.hostId && !pvpMatch.isHost) {
    match.roundActive = false;
    match.forfeit = true;
    if (match.type !== 'elim' && (match.type !== 'race' || match.cfg.friends)) { endMatch(null, 'The host left · no reward this time'); return; }   // FFA and co. have no sides, and among friends nobody loses by it
    if (relTeam(leaver.team) === 'ally') endMatch('enemy', 'Your host left — your team loses · no reward this time');
    else endMatch('ally', currentModeId() === '1v1' ? 'Your opponent left · no reward this time'
                                                   : 'The host left — you win · no reward this time');
    return;
  }
  if (match.type !== 'elim') return;
  match.aliveAllies.delete(id);
  match.aliveEnemies.delete(id);
  const enemyPlayers = pvpMatch.opponents.some(o => o.team !== pvpMatch.team);
  const anyBots = Object.values(players).some(p => p && p.isBot);
  if (!enemyPlayers && !anyBots) {
    // A win nobody played for pays nothing — or two tabs could challenge each other, close one
    // and collect a match win (and its chest roll) every few seconds.
    match.roundActive = false;
    match.forfeit = true;
    endMatch('ally', 'Your opponent left · no reward this time');
    return;
  }
  checkElimRound();
}
// The host's call on an elimination round, for the other real players to play out (#48)
function mpSendRound(winner, timeoutSub = null) {
  if (!mpHost()) return;
  mpSend({ t: 'round', winner: winner ? absTeam(winner) : null, wins: absPair(match.roundWins), timeoutSub,
           final: !!winner && match.roundWins[winner] >= match.cfg.winsNeeded });
}
function scheduleElimRestart(winner) {
  const owner=match,epoch=matchEpoch;
  const delay=match?.cfg.allies===0 && match?.cfg.enemies===1 ? 6000 : 2600;
  setTimeout(()=>{if(match===owner && matchEpoch===epoch && !match.over)restartElimRound(winner);},delay);
}
// …and a guest playing it out, from our side.
function mpApplyRound(e) {
  match.roundActive = false;
  match.roundWins = relPair(e.wins);
  elimRoundShow(e.winner ? relTeam(e.winner) : null, e.timeoutSub, 4000);      // (at the end the host's word normally beats this)
}
socket.on('matchEvent', ({ from, evt } = {}) => {
  if (!mpGuest() || !mpTeamMatch() || !evt || from !== pvpMatch.hostId || match.over) return;
  if (evt.t === 'score' && match.type === 'race') { match.teamKills = relPair(evt.kills); updateMatchHUD(); }
  else if (evt.t === 'round' && match.type === 'elim') mpApplyRound(evt);
  else if (evt.t === 'end') {
    if (evt.scores && typeof evt.scores === 'object') matchScore = { ...evt.scores };
    if (evt.deaths && typeof evt.deaths === 'object') matchDeaths = { ...evt.deaths };
    endMatch(evt.winner ? relTeam(evt.winner) : null, evt.reason || '', evt.mvp);
  }
});
// The host's bots' shots: flown here through our own hitbox test (updateBullets), so a
// dodge counts on our screen and a hit is ours to report (botHitsMe) — as the host does (#48).
socket.on('botShots', shots => {
  if (!mpGuest() || !mpTeamMatch() || !Array.isArray(shots)) return;
  for (const sh of shots) {
    if (!players[sh.id]) continue;   // not ours to guess at: an unknown bot could be a teammate
    const w = WEAPONS.find(x => x.id === sh.w) || WEAPONS[0];
    const origin = new THREE.Vector3(sh.o[0], sh.o[1], sh.o[2]);
    const dir = new THREE.Vector3(sh.d[0], sh.d[1], sh.d[2]);
    playWeaponSound(w.id, { baseWeapon: w, remote: true, position: origin });
    kickCharacter(remoteMeshes[sh.id]);
    spawnLocalBullet(origin, dir, `rb_${sh.id}_${performance.now()}`, false, sh.s || w.bulletSpeed || 120,
                     w.bulletColor, w.bulletSize, w.id, { botId: sh.id, botTeam: players[sh.id].team });
  }
});
// 🌐 Authoritative "who is actually in your match" list, sent whenever the
// server moves you between matches. Anyone not on it gets dropped.
//
// Without this, changing match was silent: you kept every body you'd already
// been told about, so the lobby crowd — and players from whatever match you were
// in before — walked into your game with you and stood there frozen, because
// position updates are match-scoped and never reached them again.
let currentRoom = null;   // the server room we're in — every move between rooms ends with this roster
let matchMvpRank = null;
socket.on('matchRoster', ({ matchId, players: roster, mvpRank }) => {
  roster = roster || {};
  currentRoom = matchId || null;
  matchMvpRank = mvpRank ?? null;
  // A real opponent who dropped before we got here never arrives: after 20 s, count them gone (#46). (Their map may still be on its way to them.)
  const pm = pvpMatch;
  if (pm && pm.room && pm.room === currentRoom) {
    clearTimeout(pm._arriveT);
    pm._arriveT = setTimeout(() => {
      if (pvpMatch !== pm || currentRoom !== pm.room) return;
      for (const o of pm.opponents.slice()) if (!players[o.socketId]) opponentLeft(o.socketId);
    }, 20000);
  }
  // Client-side-only entities are not in the server's player table and must
  // survive this pass: training dummies are purely local, and the host's own
  // bots are simulated here.
  const localOnly = new Set();
  if (typeof TRAINING_DUMMIES !== 'undefined') for (const d of TRAINING_DUMMIES) localOnly.add(d.id);
  for (const b of gameBots) localOnly.add(b.id);
  for (const pid of Object.keys(remoteMeshes)) {
    if (pid === myId || roster[pid] || localOnly.has(pid)) continue;
    removeBody(pid);
    delete players[pid];
  }
  // And pick up anyone already in the match we just walked into.
  for (const [pid, wire] of Object.entries(roster)) {
    if (pid === myId) continue;
    const p = fromWire(wire);
    players[pid] = p;
    const old = remoteMeshes[pid];
    if (!old) { spawnRemotePlayer(p); continue; }
    // Someone who came along from Lobby 13 still wears the hub's green tag (#47)
    if (!p.isBot && old._tagKind !== humanTagKind(p)) {
      scene.remove(old);
      spawnRemotePlayer(p);
      remoteMeshes[pid].position.copy(old.position); remoteMeshes[pid].rotation.y = old.rotation.y;
    }
  }
});
// 🎭 A player changed skin (or their admin flag arrived) — rebuild their mesh
socket.on('weaponChanged', ({ id, weaponId, skin }) => {
  if (id === myId) return;                   // the local player sees a viewmodel, not a body
  if (players[id]) { players[id].weaponId = weaponId; players[id].weaponSkin = skin || null; }   // the skin on it, so the gun in their hands is the one they see
  const m = remoteMeshes[id];
  if (m) armRemoteMesh(m, armableWeaponOf(players[id] || { weaponId }), skin || null);
});
// Somebody raised a scope (a glint everyone else sees), somebody's katana started guarding (a flash and a halo on the blade).
function onScopeStateMsg({ id, on } = {}) {
  const mesh = remoteMeshes[id];
  if (id === myId || !mesh) return;
  if (!on) { dropScopeGlint(mesh); return; }
  const aim = () => {
    const p = players[id];
    if (!p || !Number.isFinite(p.rotY)) return null;
    const pitch = p.rotX || 0;
    return { x: -Math.sin(p.rotY) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(p.rotY) * Math.cos(pitch) };
  };
  if (!_worldTells.some(f => f.kind === 'scope' && f.mesh === mesh)) scopeGlint(mesh, aim);   // the first flash as they raise it
  holdScopeGlint(mesh, 1800, aim);
}
function onDeflectStateMsg({ id, weapon, ms } = {}) { if (id !== myId && DEFLECT_GLOW_WEAPONS.has(weapon)) startDeflectGlow(remoteMeshes[id], ms); }
socket.on('scopeState', onScopeStateMsg);
socket.on('soundBait', onSoundBaitMsg);
socket.on('deflectState', onDeflectStateMsg);
socket.on('skinChanged', ({ id, skin, isAdmin, skinData, hair, finisher }) => {
  if (players[id]) players[id].finisher = FINISHER_IDS.includes(finisher) ? finisher : 'auto';   // how this player finishes people
  if (id === myId) return; // local player has no body mesh
  if (players[id]) { players[id].skin = skin; players[id].isAdmin = isAdmin; players[id].skinData = skinData || null; players[id].hair=cleanHairChoice(hair); }
  const old = remoteMeshes[id];
  if (!old) return;
  const wasVisible = old.visible;
  scene.remove(old);
  const p = players[id] || { name: '', isBot: false, team: 'enemy', x: old.position.x, z: old.position.z, skinData: skinData || null };
  disposeBody(old);           // the rebuild throws this whole body away, gun included
  const mesh = makePlayerMesh(p.name, p.isBot, p.team || 'enemy',
                              renderedSkinForPlayer(p, skin), { crown: !!isAdmin, tag: humanTagKind(p), hair });
  mesh.position.copy(old.position); mesh.rotation.y = old.rotation.y; mesh.visible = wasVisible;
  mesh._ownerId = id;
  armRemoteMesh(mesh, armableWeaponOf(p), p.weaponSkin);
  setMeshTeamArrow(mesh, shouldShowTeamArrow(id, p));
  scene.add(mesh); remoteMeshes[id] = mesh;
});
socket.on('bulletFired', b => {
  if(b.weapon==='flashbang_basic'){
    if(b.ownerId!==myId)spawnFlashbang(new THREE.Vector3(b.x,b.y,b.z),new THREE.Vector3(b.dx,b.dy,b.dz),b.id,b.ownerId);
    return;
  }
  if(b.weapon==='fission_disc'){window.PVP_FISSION_DISC?.receive(b);return;}
  if (b.ownerId && b.ownerId !== myId) KILLREPLAY.firedAt[b.ownerId] = performance.now();   // (the replay shows their shots)
  if (b.ownerId===myId) return;
  if (theirItem(b)) return;
  const w = projectileWeaponSpec(b.weapon) || WEAPONS[0];
  const origin = new THREE.Vector3(b.x,b.y,b.z);
  if (b.weapon==='frag') {
    const fuseMs = Number.isFinite(b.fragFuseMs) ? Math.max(0, Math.min(GRENADE_FUSE, b.fragFuseMs)) : GRENADE_FUSE;
    spawnFrag(origin,new THREE.Vector3(b.dx,b.dy,b.dz),b.id,false,b.skin,Date.now()+fuseMs);
    return;
  }
  if(b.weapon==='hellfire'){
    fireHellfireBeam(origin,new THREE.Vector3(b.dx,b.dy,b.dz));
    playWeaponSound('hellfire',{baseWeapon:w,remote:true,position:origin});return;
  }
  playWeaponSound(b.weapon || w.id, { baseWeapon: w, remote: true, position: origin, source: b.ownerId, skinId:b.skin });
  kickCharacter(remoteMeshes[b.ownerId]);
  if (b.weapon === 'volt_arc') {                                                    // their lightning, bending where theirs bends (it is their own client that decides hits)
    const strike = fireVoltArc(origin, new THREE.Vector3(b.dx, b.dy, b.dz), b.arc, false);
    if (!isDead && !inLobby && !(b.ownerId && friendlyFireBlocked(myId, b.ownerId)) && strike.paths.some(voltNearMe)) voltShockTick();
    return;
  }
  if (b.weapon === 'javelin_launcher' && b.id.startsWith(`local_${b.ownerId}_javelin_`)) {
    spawnJavelin(b.id, origin, b.skin, true);
    return;
  }
  if (b.weapon==='railgun'&&skinLookById(b.skin)?.beam==='crimson') {
    spawnCrimsonRailBeam(origin,new THREE.Vector3(b.dx,b.dy,b.dz).normalize(),90);
    return;
  }
  if (b.weapon==='storm_bloom_ball') spawnElectricDischarge(origin,0x75dfff,.73);
  const opts = b.weapon === 'storm_bloom_ball'
    ? { ballLightning: true, auraRadius: 3.0, auraCooldown: 1000, directRootMs: 3000, auraRootMs: 1000, maxRange: 42 }
    : {};
  opts.ownerId = b.ownerId;
  if (b.skin) opts.skinId = b.skin;
  if (b.weapon === 'boombow' && String(b.id).includes('_hw')) Object.assign(opts, hwachaFlight());   // somebody else's Hwacha
  spawnLocalBullet(origin, new THREE.Vector3(b.dx,b.dy,b.dz), b.id, false, w.bulletSpeed, w.bulletColor, w.bulletSize, b.weapon || w.id, opts);
  if (w.echo) _queueEcho(origin, new THREE.Vector3(b.dx,b.dy,b.dz), b.id, false, w.bulletSpeed, w.bulletColor, w.bulletSize, w.id, opts, w.echo.ms);
});
socket.on('javelinFlight', data => {
  const index = javelins.findIndex(j => j.remote && j.id === data.id && j.epoch === matchEpoch && j.map === activeMapName);
  if (index < 0) return;
  const j = javelins[index];
  j.pos.set(data.x, data.y, data.z);
  if (data.exploded) {
    rocketExplode(j.pos, 'javelin_launcher', null, { damageRemotes: false, skinLook: skinLookById(j.skinId) });
    removeJavelin(index);
  } else {
    j.dir.set(data.dx, data.dy, data.dz).normalize();
    j.speed = data.speed;
    j.lastNetAt = Date.now();
  }
});
socket.on('projectileIntercept', data => {
  if (!data || ![data.x, data.y, data.z].every(Number.isFinite)) return;
  for (const b of localBullets) if (b.id === data.rocketId || b.id === data.coneId) {
    b._cull = true; scene.remove(b.mesh);
  }
  rocketExplode(new THREE.Vector3(data.x, data.y, data.z), 'rpg', null, {
    damageRemotes: data.ownerId === myId,
    damagePlayer: data.ownerId !== myId, by: data.ownerId
  });
});
socket.on('mapPropDestroyed', data => {
  if (!data || data.mapName !== activeMapName) return;
  const dest = mapDestructibles.find(d => d.mapName === activeMapName && d.propId === data.propId);
  if (dest) damageDestructible(dest, dest.maxHp, { remote: true, ownerId: data.ownerId });
});
socket.on('mapStructureState', data => {
  if (!data || data.mapName!==activeMapName || data.round!==(match?.round || 1)) return;
  for (const [id,hp] of Object.entries(data.hp || {})) {
    const d=mapDestructibles.find(d=>d.mapName===activeMapName && d.structureId===id);
    if (d && Number.isFinite(hp)) setMapStructureHP(d,hp,!data.reset);
  }
  if (data.reset) for (const d of mapDestructibles) {
    if(d.mapName===activeMapName && d.structureKind && !(d.structureId in (data.hp || {}))) setMapStructureHP(d,d.maxHp,false);
  }
});
// 🔥 FFA Legend progress, sent as it is earned: every few seconds of FFA
// damage, and after every FFA win the server accepts.
socket.on('ffaProgress', data => {
  if (!currentUser || !data) return;
  currentUser.ffaDamage = data.ffaDamage; currentUser.ffaWins = data.ffaWins;
  if (data.ffaLegend) currentUser.ffaLegend = true;
});
socket.on('towerSkinUnlocked', data => {
  if (!currentUser || !data) return;
  if (Array.isArray(data.skinInventory)) currentUser.skinInventory = data.skinInventory;
  if (data.isNew && skinIsLive(data.skinId)) {
    pushFeedLine('ZOMBIE TOWER ESCAPED — new skin unlocked', 'Equip it in the weapon skins panel', '#9fd07a', false);
    try { playEquipSound('fireup'); } catch (e) {}
  }
});
socket.on('ffaLegendUnlocked', data => {
  if (!currentUser) return;
  if (data) { currentUser.ffaDamage = data.ffaDamage; currentUser.ffaWins = data.ffaWins; }
  currentUser.ffaLegend = true;
  refreshLegendSkins();
  pushFeedLine('FFA LEGEND UNLOCKED — the Legend skins are yours', '', '#ff5a2a', false);
  playEquipSound('fireup');
});

socket.on('sessionReplaced', async () => {
  await uiAlert('This account just signed in on another device, so this one has been signed out.');
  location.reload();
});
socket.on('nameRefused', () => console.warn('[auth] the server refused this name — sign in again'));

socket.on('projectileDeflected', data => {
  for (const b of localBullets) if (b.id === data.bulletId) { b._cull = true; b.mesh.visible = false; }
  const defender = players[data.defenderId], shooter = players[data.shooterId];
  if (!defender || !shooter) return;
  const start = data.defenderId === myId ? camera.position.clone().add(new THREE.Vector3(0,-.35,0))
    : (remoteMeshes[data.defenderId]?.position.clone().add(new THREE.Vector3(0,1.15,0)) || new THREE.Vector3(defender.x,defender.y-.35,defender.z));
  const end = data.shooterId === myId ? camera.position.clone().add(new THREE.Vector3(0,-.35,0))
    : (remoteMeshes[data.shooterId]?.position.clone().add(new THREE.Vector3(0,1.15,0)) || new THREE.Vector3(shooter.x,shooter.y-.35,shooter.z));
  if (data.defenderId === myId) {
    flashHitIndicator('guard');triggerDeflectImpact(start, { from: data.shooterId });
    if (meleeAbilityBuff?.type === 'deflect' && Number.isFinite(data.remainingMs)) {
      meleeAbilityBuff.endTime=Date.now()+data.remainingMs;meleeAbilityBuff.extendLeft=data.extendLeft;
    }
  } else {
    spawnHitParticle(start);playSoundEvent('deflect_ping',{position:start,remote:true,minGap:18});
    if (Number.isFinite(data.remainingMs)) startDeflectGlow(remoteMeshes[data.defenderId], data.remainingMs);   // each return holds the guard open a little longer: the halo keeps up
  }
  const w = projectileWeaponSpec(data.weapon);
  if (w) spawnLocalBullet(start,end.sub(start).normalize(),`reflected_${data.bulletId}`,false,w.bulletSpeed,w.bulletColor,w.bulletSize,w.id,{visualOnly:true,_arc:0});
});
socket.on('damageGuarded', data => {
  if (inLobby || !data?.targetId || !remoteMeshes[data.targetId]) return;
  const key = 'shield|' + data.bulletId;
  if (!_hmFirstTime(data.targetId,key)) return;
  floatDamage(data.targetId,remoteMeshes[data.targetId],0,0,false,false,{shield:true,blocked:true});
});
socket.on('playerHit', data => {
  if(['flamethrower','flame_burn','flare_burn','molotov_burn','molotov_fire'].includes(data.weapon)&&!data.reflected)window.PVP_FLAMES?.show(data.targetId,data.weapon==='flamethrower'?8000:1000);
  if(data.targetId!==myId&&data.healthEvent!=='heal'&&((data.dealt||0)>0||data.hp<(players[data.targetId]?.hp??data.hp)))flashDamagedCharacter(remoteMeshes[data.targetId]);
  const healthOnly = data.healthEvent === 'environment' || data.healthEvent === 'heal' || data.periodic === true;
  if (data.shooterId && data.weapon) noteKillInfo(data.targetId, data.shooterId, data.weapon, data.headshot, { tags: data.tags });   // for the kill feed
  _othersSkinHit(data);                                                // a hit look's flash on the victim (the Hacker, X!@&!@ and Midas skins), for everyone who is not the shooter
  if (data.shooterId === myId) hitConfirmFromServer(data, players[data.targetId]?.hp);   // my hit took health off someone: the marker, the click and the number
  // Range mode: player is invincible — just ignore any damage (no healSelf to avoid server loop)
  if (data.targetId === myId && match?.type === 'range') {
    updateHealthHUD(300);
    if (players[myId]) players[myId].hp = 300;
    return;
  }
  // If it's us and we have spawn shield, absorb the hit visually but ignore HP change
  if (data.targetId === myId && !healthOnly && !data.reflected && !holdingReflectKatana() && isShielded()) {
    const lost = Math.max(0, (players[myId]?.hp ?? data.hp) - data.hp);
    if (lost > 0) socket.emit('healSelf', { amount: lost });   // give it back: the server took it before the shield could say no
    flashHitIndicator('guard'); // shield absorbed it; no health-damage flash
    if (data.bulletId) {
      for (let i=localBullets.length-1; i>=0; i--) {
        if (localBullets[i].id===data.bulletId) { scene.remove(localBullets[i].mesh); localBullets.splice(i,1); break; }
      }
    }
    return; // don't apply HP loss
  }
  const incomingPiercesDefense = data.targetId === myId && (weaponPiercesDefenses(data.weapon) || !!data.reflected);
  if (data.targetId === myId && !isDead) {
    if (data.weapon === 'storm_bloom_ball') playerRootedUntil = Math.max(playerRootedUntil, Date.now() + 3000);
    else if (data.weapon === 'storm_bloom_aura') playerRootedUntil = Math.max(playerRootedUntil, Date.now() + 1000);
    else if (projectileWeaponSpec(data.weapon)?.iceBall) chillPlayer(projectileWeaponSpec(data.weapon).iceBall.slow);
  }
  if (data.shooterId !== myId) iceHits(data.targetId, data.weapon);                // somebody else's ice: it shows on whoever it hit
  if (data.shattered) iceIsHit(data.targetId);
  if (data.shooterId === myId && data.shattered) {                   // you hit something frozen with something heavier than the ray
    showAnnouncement('SHATTER', '+50% damage', '#bdf3ff', 500);
    playSoundEvent('freeze_shatter', { volume: 0.7, minGap: 120 });
  }
  // Lightsabre parry: absorb incoming damage
  if (data.targetId === myId && !healthOnly && !incomingPiercesDefense && meleeAbilityBuff?.type === 'parry') {
    const oldHp = players[myId]?.hp ?? data.hp;
    const dmgAbsorbed = Math.max(0, oldHp - data.hp);
    flashHitIndicator('guard');
    if (dmgAbsorbed > 0) socket.emit('healSelf', { amount: dmgAbsorbed });
    if (data.bulletId) {
      for (let i=localBullets.length-1; i>=0; i--) {
        if (localBullets[i].id===data.bulletId) { scene.remove(localBullets[i].mesh); localBullets.splice(i,1); break; }
      }
    }
    return;
  }
  // Katana deflect: absorb AND reflect damage back to nearest enemy
  if (data.targetId === myId && !healthOnly && !data.reflected && (holdingReflectKatana() || !incomingPiercesDefense && meleeAbilityBuff?.type === 'deflect')) {
    const oldHp = players[myId]?.hp ?? data.hp;
    const dmgAbsorbed = Math.max(0, oldHp - data.hp);
    flashHitIndicator('guard');
    triggerDeflectImpact(_bulletWorldPosById(data.bulletId) || _fallbackDeflectWorldPos(), { from: data.shooterId });
    if (dmgAbsorbed > 0) socket.emit('healSelf', { amount: dmgAbsorbed });
    reflectDamageToShooter(data.shooterId, data.weapon, data.bulletId, data.damage??dmgAbsorbed);
    if (data.bulletId) {
      for (let i=localBullets.length-1; i>=0; i--) {
        if (localBullets[i].id===data.bulletId) { scene.remove(localBullets[i].mesh); localBullets.splice(i,1); break; }
      }
    }
    return;
  }
  // Riot shield blocks frontal hits when not swinging
  if (data.targetId === myId && !healthOnly && !incomingPiercesDefense && isRiotShieldBlocking()) {
    const oldHp = players[myId]?.hp ?? data.hp;
    const dmgAbsorbed = Math.max(0, oldHp - data.hp);
    depleteRiotShield(dmgAbsorbed);
    if (dmgAbsorbed > 0) socket.emit('healSelf', { amount: dmgAbsorbed });
    if (data.bulletId) {
      for (let i=localBullets.length-1; i>=0; i--) {
        if (localBullets[i].id===data.bulletId) { scene.remove(localBullets[i].mesh); localBullets.splice(i,1); break; }
      }
    }
    return;
  }
  const hpBeforeServerHit = data.targetId === myId ? (players[myId]?.hp ?? 300) : null;
  if (data.targetId === myId) data = { ...data, hp: reconcileEnvironmentHealth(data,hpBeforeServerHit) };
  if (data.targetId === myId && hpBeforeServerHit != null && data.hp < hpBeforeServerHit) {
    cancelMedkitHeal('interrupted by damage');
  }
  if (players[data.targetId]) {
    const tgt = players[data.targetId];
    if (tgt.isBot) {
      // Bot HP: never let server-reported HP raise local value (in-flight hits)
      const curHp = tgt.hp ?? data.hp;
      if (data.hp < curHp) tgt.hp = data.hp;
    } else {
      tgt.hp = data.hp; // player: trust server (heals/damage both valid)
    }
    if ((tgt.hp ?? 0) <= 0) tgt.dead = true;
  }
  const hitBot = resolveBot(data.targetId);
  if (hitBot && !hitBot.dead) {
    // Only sync HP from server if it would LOWER our local HP (avoid race where in-flight
    // local hits put us below the server's view, and a stale server message bumps us back up)
    if (data.hp < hitBot.hp) hitBot.hp = data.hp;
    hitBot.prevHp = hitBot.hp;
    if (hitBot.hp <= 0 && data.shooterId && data.shooterId !== myId) {
      // Somebody else's kill — another real player's, or one of our bots' (#48). The body
      // falls here; the credit comes with the server's playerDied, which names the killer.
      hitBot.dead = true;
      if (players[data.targetId]) players[data.targetId].dead = true;
      if (finisherChoiceOf(data.shooterId) || _hasSkinFinisher(data.skin) || data.weapon === 'knife_instakill') triggerFinisher(data.targetId, data.weapon, data.shooterId, data.skin);
      dropBody(data.targetId);
    } else if (hitBot.hp <= 0) {
      hitBot.dead = true;
      if (players[data.targetId]) players[data.targetId].dead = true;
      triggerFinisher(data.targetId, data.weapon || currentEquippedId(),myId,data.skin);
      dropBody(data.targetId);   // tips over, then hides (#34)
      myKills++;
      creditWeaponKill(currentEquippedId());
      saveKillReplay(data.targetId, currentEquippedId());
      sayKills();
      const botName = players[data.targetId]?.name || 'Bot';
      confirmKill(data.targetId, botName);
      onEntityDied(data.targetId, myId);
    }
  }
  if (data.targetId===myId) {
    updateHealthHUD(data.hp);
    if (hpBeforeServerHit != null && data.hp < hpBeforeServerHit) flashDamageScreen(hpBeforeServerHit - data.hp);
    if (!healthOnly) { if (data.shooterId) showDamageDirection(data.shooterId); else flashHitIndicator(); }
    const _vfx = WEAPONS.find(w => w.id === data.weapon)?.visionHit;
    if (_vfx) applyVisionHitEffect(_vfx);
  }
  if (data.bulletId) {
    for (let i=localBullets.length-1; i>=0; i--) {
      if (localBullets[i].id===data.bulletId) { scene.remove(localBullets[i].mesh); localBullets.splice(i,1); break; }
    }
  }
});
socket.on('airBlasted', data => {
  if(data?.flameImpulse){
    const v=data.flameImpulse;if(![v.x,v.y,v.z].every(Number.isFinite))return;
    const force=new THREE.Vector3(v.x,v.y,v.z).clampLength(0,34);
    if(data.botId){const bot=resolveBot(data.botId);if(bot&&!bot.dead)applyFlameAirImpulse(force,bot,data.shooterId);}
    else if(!isDead&&match?.type!=='range')applyFlameAirImpulse(force,null,data.shooterId);
    return;
  }
  if (data?.botId) {
    const bot = resolveBot(data.botId);
    if (!bot || bot.dead) return;
    const direction = new THREE.Vector3(Number(data.x)||0,0,Number(data.z)||0).normalize();
    const force = Math.max(0,Math.min(data.big ? 46 : 34,Number(data.force)||0));
    bot.kbVX = direction.x * force; bot.kbVZ = direction.z * force;
    bot.yVel = Math.max(bot.yVel||0,Math.max(0,Math.min(data.big ? 24 : 14,Number(data.y)||0)));
    return;
  }
  if (isDead || match?.type === 'range') return;
  const dx = Number(data?.x) || 0;
  const dz = Number(data?.z) || 0;
  const force = Math.max(0, Math.min(data?.big ? 46 : 34, Number(data?.force) || 0));
  const len = Math.hypot(dx, dz) || 1;
  _extVel.x += (dx / len) * force;
  _extVel.z += (dz / len) * force;
  const lift = Math.max(0, Math.min(data?.big ? 24 : 14, Number(data?.y) || 0));
  if (lift > 0) {
    if (slamState) slamState.vel = Math.max(slamState.vel || 0, lift);
    else slamState = { vel: lift, type: 'jump' };
  }
  window._lastAirBlastBy = data?.shooterId || null;
  clearTimeout(window._lastAirBlastTimer);
  window._lastAirBlastTimer = setTimeout(() => { window._lastAirBlastBy = null; }, 4500);
  spawnAbilityAOEFX(camera.position.clone().setY(camera.position.y - 0.9), 1.25, 0xbfefff);
  playSoundEvent('air_launch', { volume: 1.0, minGap: 80 });
  flashScreen('rgba(190,235,255,0.16)', 180);
});
socket.on('grapplePulled', data => {
  if (data?.botId) {
    const bot = resolveBot(data.botId);
    if (!bot || bot.dead) return;
    const direction = new THREE.Vector3(Number(data.x) || 0, 0, Number(data.z) || 0).normalize();
    const force = Math.max(0, Math.min(data.harpoon ? 34 : 26, Number(data.force) || 0));
    bot.kbVX = direction.x * force; bot.kbVZ = direction.z * force;
    bot.yVel = Math.max(bot.yVel || 0, 2);
    return;
  }
  if (isDead || match?.type === 'range') return;
  const dx = Number(data?.x) || 0;
  const dz = Number(data?.z) || 0;
  const force = Math.max(0, Math.min(data?.harpoon ? 34 : 26, Number(data?.force) || 0));
  const len = Math.hypot(dx, dz) || 1;
  _extVel.x += (dx / len) * force;
  _extVel.z += (dz / len) * force;
  if (slamState) { slamState.vel = Math.max(slamState.vel || 0, 3.5); slamState.type = 'jump'; }
  else slamState = { vel: 3.5, type: 'jump' };
  spawnAbilityAOEFX(camera.position.clone().setY(camera.position.y - 0.5), 0.85, 0x99eeff);
  playSoundEvent('air_launch', { volume: 0.85, minGap: 80 });
});
socket.on('playerDied', data => {
  if (data.told && data.targetId === myId) return;      // only the server's word for what I told it myself; on a slow line it comes when I am back already, and killed me a second time
  if (data.targetId && (data.weapon || data.cause || data.headshot || (Array.isArray(data.tags) && data.tags.length) || !_killInfo[data.targetId])) {
    noteKillInfo(data.targetId, data.killerId || data.targetId, data.weapon || null, data.headshot, {
      cause: data.cause || null,
      tags: data.tags,
    });
  }
  if (players[data.targetId]) { players[data.targetId].hp = 0; players[data.targetId].dead = true; }
  // Only count kill if playerHit didn't already count it (check if bot.dead was already set)
  const _alreadyDead = gameBots.find(b => b.id === data.targetId)?.dead;
  if (data.killerId===myId && !_alreadyDead) { const killWeapon = data.weapon || currentEquippedId(); myKills++; creditWeaponKill(killWeapon); saveKillReplay(data.targetId, killWeapon); sayKills(); }
  // Our own death, already played out here (a bot, a hazard — tellServerIDied, #48): the
  // server's echo must not run the death screens a second time.
  const echoOfMine = data.targetId === myId && isDead && (match?.type === 'br' || performance.now() - _localDeathAt < 4000);
  if (data.targetId===myId && !echoOfMine) {
    isDead=true; lowerSights(); targetFOV=baseFOV(); shooting=false;
    cancelReload();
    // Clear lingering buffs so bots resume normal AI
    abilityBuff=null; meleeAbilityBuff=null; pendingFanFire=null;
    document.getElementById('scope-overlay').style.display='none';
  }
  if (remoteMeshes[data.targetId]) {
    if (data.killerId === myId && data.targetId !== myId) triggerFinisher(data.targetId, data.weapon || currentEquippedId(),myId,data.skin);
    else if (data.killerId && data.killerId !== myId && data.targetId !== myId && (finisherChoiceOf(data.killerId) || _hasSkinFinisher(data.skin) || data.weapon === 'knife_instakill')) triggerFinisher(data.targetId, data.weapon, data.killerId, data.skin);
    dropBody(data.targetId);   // falls, then hides (#34)
  }
  const bot = resolveBot(data.targetId);
  if (bot) { bot.dead = true; bot.hp = 0; }
  if (players[data.targetId]) players[data.targetId].dead = true;
  // Show kill feed
  if (data.killerId === myId && data.targetId !== myId) {
    const botName = players[data.targetId]?.name || 'Bot';
    // The local hit path usually got here first; the echo must not say it twice (#34).
    confirmKill(data.targetId, botName);
  }
  onEntityDied(data.targetId, data.killerId);
  if (data.targetId === myId && !echoOfMine) afterMyDeath(data.killerId, data.weapon || resolveBot(data.killerId)?.weaponId);
});
socket.on('playerRespawned', p => {
  p = fromWire(p);
  _diedAt.delete(p.id);   // (alive again: the next death counts, however soon)
  _radLocal.delete(p.id);
  const exposure=_radVisual.get(p.id);if(exposure)exposure.until=0;
  if (p.autoRespawn && match?.type === 'campaign' && resolveBot(p.id)?.campaignActor) return;
  if (p.autoRespawn && p.isBot && modeRules().botBack?.(resolveBot(p.id) || p) === false) return;   // (this mode brings its bots back itself, or not at all)
  if (players[p.id]?.dead) _killConfirms.delete(p.id);
  _diedAt.delete(p.id);   // (alive again: the next death counts, however soon)
  players[p.id]=p;
  if (p.id===myId) {
    updateHealthHUD(p.hp || 300);
    // You are back already (comeBack): this is only the server's word for it. It used to pull you back to the spot, some steps later.
    if (p.clientSpawn && !isDead && performance.now() - cameBackAt < 3000) return;
    isDead = false; hideDeathCard();
    resetCombatResources();
    {
      // Always teleport to the player's team side — never trust server's center-ish spawn.
      if ((p.clientSpawn || p.forcedReset) && match?.type === 'br') { /* you are already where brSpawnSpot put you, on the ground */ }
      else if (p.forcedReset || p.clientSpawn) {
        if (inLobby && window.PVP_NEXUS) { const home = window.PVP_NEXUS.spawn; camera.position.set(home.x, home.y, home.z); }   // (the lobby's way in is upstairs; the server only knows the ground)
        else camera.position.set(p.x, eyeOnLand(p.x, p.z), p.z);
        if (inLobby) faceToward(0, 0); else faceTheOpen();
      } else {
        placePlayerAtTeamSpawn(localPlayerTeam(), 24, 38);
      }
      camera.quaternion.setFromEuler(euler);
    }
  } else if (remoteMeshes[p.id]) {
    const bot = gameBots.find(b => b.id === p.id);
    if (bot) {
      // Respawn bot on its correct side, not the server's center spawn point
      const idx = gameBots.filter(b => b.team === bot.team).indexOf(bot);
      const totalOnTeam = gameBots.filter(b => b.team === bot.team).length;
      const sp = botSideSpawn(idx, totalOnTeam, bot.team);
      bot.x = sp.x; bot.z = sp.z; if (match?.type === 'br') bot.y = sp.y;
      bot.hp = p.hp || 300; bot.dead = false;
      if (bot.state !== 'turret') { bot.state = 'chase'; }
      bot.stuckTimer = 0;
      syncBotMesh(bot, { visible: true, resetPose: true });
    } else {
      remoteMeshes[p.id].position.set(p.x, 0, p.z);
    }
    remoteMeshes[p.id].visible = true;
    resetDeathPose(remoteMeshes[p.id]);
    players[p.id].hp = p.hp || 300;
    players[p.id].dead = false;
  }
});

// Where a real player stands, for their name tag (#47): in The Nexus, or with / against you.
function humanTagKind(p) {
  if (!p || p.isBot) return null;
  if (inLobby) return 'hub';
  if (pvpMatch && p.team) return p.team === 'ally' ? 'ally' : 'enemy';   // teams arrive as my side / theirs (#48)
  return null;
}
function renderedSkinForPlayer(p, skin = p && p.skin) {
  if (p && p.isBot && selectedModeConfig?.type !== 'lobby') return PIXEL_SKINS[p.skin] ? p.skin : 'default';      // (everybody comes as themselves)
  const rc = _remoteCustomSkin(p, skin);
  if (rc) return rc;
  return resolveSkinId(skin);
}
// ── 🔫 What to put in another body's hands ──────────────────────────────────
// Our own bots are armed by makeBot, so skip those; everyone else — another
// player's bots (#48) and, since the wire carries weaponId, real people — is
// armed from here. A human used to come out empty-handed in the two-handed
// carry pose, which is the one thing the pose cannot survive.
function armableWeaponOf(p) {
  if (!p || !p.weaponId) return null;
  if (p.isBot && p.ownerId === myId) return null;
  return p.weaponId;
}
// The one place a body gets a weapon put in its hands: both bot spawns, first
// sight of a remote player, a mid-match swap, and the mesh rebuild inside
// skinChanged. It was four near-identical copies of the same six lines, and the
// two bot copies did not record mesh._gun — so anything that later re-armed one
// of those bodies would have hung a second gun off the first.
// Everything a discarded body owns. scene.remove() only unlinks it: the
// geometries and materials stay on the GPU until the page is closed, and a
// character is about 35 meshes.
function removeBody(id) {                           // somebody is gone: out of the scene, and out of the graphics memory
  const m = remoteMeshes[id]; if (!m) return;
  scene.remove(m); disposeBody(m); delete remoteMeshes[id];
}
function disposeBody(obj) {
  if (!obj || !obj.traverse) return;
  obj.traverse(o => {
    if (o.isSkinnedMesh) o.skeleton.dispose();
    if (o.geometry && !(o.userData && o.userData.sharedGeo)) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    if (!o.userData.sharedLook) for (const m of ms) m.dispose();
  });
}
function armRemoteMesh(mesh, weaponId, skinId) {
  if (!mesh) return;
  skinId = skinId || null;
  const wrap = wrapInHand(mesh), looks = skinId ? 'skins' : 'guns', waits = weaponId && !havePack(looks) ? weaponId + '|' + skinId : null;
  if (waits !== mesh._waitsFor) {                             // its drawing is on the way: the plain one, or nothing, until then
    mesh._waitsFor = waits;
    if (waits) whenLooks(looks, () => { if (mesh._waitsFor === waits && mesh.parent) { mesh._gunId = null; armRemoteMesh(mesh, weaponId, skinId); } });
  }
  // Re-sending the same weapon is common (a reconnect replays it), and tearing
  // the prop down to build an identical one is pure churn.
  if (mesh._gun && mesh._gunId === weaponId && (mesh._gunSkin || null) === skinId && mesh._gunWrap === wrap.id) return;
  if (mesh._gun?._pair) { mesh._gun._pair.removeFromParent(); mesh._rig.gripR.rotation.set(...HOLDS.long.ready.grip); }
  if (mesh._gun) { mesh._gun.removeFromParent(); disposeBody(mesh._gun); mesh._gun = mesh._gunId = mesh._gunSkin = mesh._gunWrap = null; }
  if (mesh._pack) wearFlamePack(mesh, false);
  if (mesh._rig) mesh._rig.holdsGun = false;
  const gun = weaponId ? makeRealWorldGun(weaponId, skinId, wrap) : null;
  if (!gun) return;                                          // (bare fists are no model)
  if (!gun.userData.gripCentered) gun.position.set(0, -0.02, 0.055);
  gun.rotation.y = Math.PI;
  (mesh._rig?.gripR || mesh).add(gun);
  mesh._gun = gun; mesh._gunId = weaponId; mesh._gunSkin = skinId; mesh._gunWrap = wrap.id;
  if (gun.userData.pair && mesh._rig) {                        // one on each hand, along the arm: the other is its mirror image
    const other = gun._pair = new THREE.Object3D(), r = mesh._rig; other.add(gun.clone()); other.scale.x = -1; other.rotation.x = Math.PI / 2; r.handL.add(other); r.gripR.rotation.set(Math.PI / 2, 0, 0);
  }
  if (weaponId === 'flamethrower' && !skinId) { try { wearFlamePack(mesh, true); } catch (e) { console.warn('[flame pack]', e); } }   // the tanks on their back
  if (mesh._rig) { mesh._rig.holdsGun = true; try { mesh._rig.carry = handsNeeded(weaponId); } catch (e) { mesh._rig.carry = 'two'; } holdWeapon(mesh, gun); }
}
function spawnRemotePlayer(p) {
  const skinId = renderedSkinForPlayer(p);
  const mesh = makePlayerMesh(p.name, p.isBot, p.team || 'enemy', skinId, { crown: !!p.isAdmin, tag: humanTagKind(p), hair:p.hair });
  mesh.position.set(p.x,0,p.z);
  mesh._ownerId = p.id;
  armRemoteMesh(mesh, armableWeaponOf(p), p.weaponSkin);
  setMeshTeamArrow(mesh, shouldShowTeamArrow(p.id, p));
  scene.add(mesh); remoteMeshes[p.id]=mesh;
}

// ── 👥 Several real players in one match (#48) ──────────────────────────────
// The host (first in the match lobby) simulates the bots and runs the match — rounds,
// timeouts, team kills, the end — and tells everyone (matchEvent). Guests play themselves,
// take bot fire through their own hitbox test (botShots) and follow the host's calls.
// Teams travel absolute ('ally' = the lobby's first team) and live relative here:
// 'ally' always means MY side, the way all the match code reads it.
const OTHER_TEAM = t => (t === 'enemy' ? 'ally' : 'enemy');
function relTeam(abs) {
  if (!pvpMatch || !pvpMatch.team || !abs) return abs;
  return abs === pvpMatch.team ? 'ally' : 'enemy';
}
function absTeam(rel) {
  if (!pvpMatch || !pvpMatch.team || !rel) return rel;
  return rel === 'ally' ? pvpMatch.team : OTHER_TEAM(pvpMatch.team);
}
// A player object off the network, seen from my side (a copy: never touch the server's)
function fromWire(p) { return p && p.team ? { ...p, team: relTeam(p.team) } : p; }
const relPair = a => ({ ally: (a && a[pvpMatch.team]) || 0, enemy: (a && a[OTHER_TEAM(pvpMatch.team)]) || 0 });
const absPair = r => ({ [pvpMatch.team]: r.ally || 0, [OTHER_TEAM(pvpMatch.team)]: r.enemy || 0 });
// Is another real player in this match? Every #48 path is off without one, so single-player
// and matches against bots only run exactly as they always have.
function mpMatch() { return !!(pvpMatch && pvpMatch.opponents && pvpMatch.opponents.length && !inLobby); }
function mpHost()  { return mpMatch() && !!pvpMatch.isHost; }
function mpGuest() { return mpMatch() && !pvpMatch.isHost; }
function mpSend(evt) { if (mpHost()) socket.emit('matchEvent', evt); }
// The host's word covers elimination rounds and the team kill race — 1v1 through 10v10 — and whatever
// friends play in a room of their own (friends.js). Among strangers FFA, KOTH and the arcade modes are
// still decided on each client, as they always were.
function mpTeamMatch() { return mpMatch() && !!match && (match.type === 'elim' || match.type === 'race' || !!match.cfg.friends); }

// Position sync — the server relays every player's position ~30 times a second, and we play it back
// as an INTERPOLATED timeline. This used to nudge the mesh 35% of the way to the newest position
// inside this handler, which meant a remote body moved only when a packet arrived (20 times a second),
// froze on the frames in between, and trailed its real position by a couple of packets. On a 60 fps
// screen that is one frame in three; the walk cycle measures distance per frame, so it stuttered too.
// Now each packet is a keyframe, and every frame we show where the player was NET_INTERP_MS ago.
const NET_SEND_MS = 33;          // how often this client reports its own position (matches the server relay)
const NET_INTERP_MS = 70;        // how far behind real time remote bodies are drawn — about two packets of cushion (the old nudge trailed ~110 ms)
const NET_EXTRAP_MS = 90;        // if the cushion runs dry (a dropped packet) keep gliding this long before holding still
const NET_SNAP_DIST = 7;         // a jump bigger than this between two packets is a teleport (respawn), not a sprint
const NET_SNAP_KEEP = 14;        // keyframes remembered per player
let _netOffset = null;           // (my clock) minus (server clock) as of the quickest packet lately
function netPushSnapshot(pid, pos, arrival) {
  const p = players[pid];
  if (!p) return;
  // A position the server never stamped (an older server, or a body that has not moved yet) is dated by
  // its arrival, converted into the stamped clock so the two kinds can share one timeline.
  const at = (typeof pos.at === 'number') ? pos.at : arrival - (_netOffset || 0);
  const snaps = p._snaps || (p._snaps = []);
  const last = snaps[snaps.length - 1];
  if (last && at <= last.at) return;                                 // the same keyframe re-sent (the two 30 Hz clocks beat)
  if (typeof pos.at === 'number') {
    const sample = arrival - at;
    if (_netOffset === null || sample < _netOffset) _netOffset = sample;
    else _netOffset += (sample - _netOffset) * 0.01;                 // drift back up slowly so a better route can't lock in forever
  }
  snaps.push({ at, x: pos.x, y: pos.y, z: pos.z, rotY: pos.rotY, wall: pos.wall });
  if (snaps.length > NET_SNAP_KEEP) snaps.shift();
}
function netAngleLerp(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
// Called every frame (before the walk cycle reads the body's movement).
function updateRemoteInterp() {
  const now = performance.now();
  const renderAt = now - (_netOffset || 0) - NET_INTERP_MS;
  for (const pid in remoteMeshes) {
    const p = players[pid];
    const snaps = p && p._snaps;
    if (!snaps || !snaps.length || p.isBot && gameBots.some(b => b.id === pid)) continue;
    const mesh = remoteMeshes[pid];
    if (mesh?._ragdoll || mesh?._finisher) continue;      // a ragdoll or a finisher is moving this body
    let x, y, z, rot, wall;
    const first = snaps[0], last = snaps[snaps.length - 1];
    if (renderAt <= first.at) { x = first.x; y = first.y; z = first.z; rot = first.rotY; wall = first.wall; }
    else if (renderAt >= last.at) {
      // Out of keyframes: carry on at the last observed velocity for a moment, then hold.
      x = last.x; y = last.y; z = last.z; rot = last.rotY; wall = last.wall;
      const prev = snaps[snaps.length - 2];
      if (prev && Math.hypot(last.x - prev.x, last.z - prev.z) < NET_SNAP_DIST) {
        const span = Math.max(1, last.at - prev.at), ahead = Math.min(NET_EXTRAP_MS, renderAt - last.at);
        const k = ahead / span;
        x += (last.x - prev.x) * k; z += (last.z - prev.z) * k;
        if (typeof last.y === 'number' && typeof prev.y === 'number') y += (last.y - prev.y) * k;
      }
    } else {
      let i = snaps.length - 2;
      while (i > 0 && snaps[i].at > renderAt) i--;
      const a = snaps[i], b = snaps[i + 1]; wall = a.wall;
      if (Math.hypot(b.x - a.x, b.z - a.z) > NET_SNAP_DIST) { x = b.x; y = b.y; z = b.z; rot = b.rotY; }   // teleport: don't slide across the map
      else {
        const t = (renderAt - a.at) / Math.max(1, b.at - a.at);
        x = a.x + (b.x - a.x) * t; z = a.z + (b.z - a.z) * t;
        y = (typeof a.y === 'number' && typeof b.y === 'number') ? a.y + (b.y - a.y) * t : b.y;
        rot = netAngleLerp(a.rotY, b.rotY, t);
      }
    }
    mesh.position.x = x; mesh.position.z = z;
    mesh._onWall = WALL_SIDES[wall] || null;                  // running along a wall: people-moves.js lays them out sideways
    mesh._netEyeY = y;
    if (typeof y === 'number') {
      const groundY = (typeof botGroundYAt === 'function') ? botGroundYAt(x, z, mesh.position.y || 0, 0.9, 2.4) : 0;
      const eyeAboveGround = y - groundY;
      const poseEye = Math.max(0.70, Math.min(1.65, eyeAboveGround));
      const airborne = Math.max(0, eyeAboveGround - poseEye);
      mesh.position.y = groundY + airborne;
    }
    if (!mesh._ice?.block) mesh.rotation.y = rot + Math.PI;                              // (whoever stands in the ice may look round: the block does not turn)
  }
}
socket.on('posUpdate', positions => {
  const arrival = performance.now();
  for (const [pid, pos] of Object.entries(positions)) {
    if (pid === myId) continue;
    // Skip bots we own — the bot AI drives their mesh directly; server data always lags
    if (gameBots.some(b => b.id === pid)) continue;
    if (players[pid]) {
      players[pid].x = pos.x; players[pid].y = pos.y; players[pid].z = pos.z;
      players[pid].rotY = pos.rotY; players[pid].rotX = pos.rotX;
      if (players[pid].emote !== pos.emote) { players[pid]._emoteStarted = Date.now(); if (pos.emote) fetchEmotes(); }
      players[pid].emote = EMOTES_ARCHIVED ? null : (pos.emote || null); players[pid].does = pos.does || 0;
    }
    const mesh = remoteMeshes[pid];
    if (!mesh) continue;
    netPushSnapshot(pid, pos, arrival);
  }
});

setInterval(()=>{
  if (!myId || isDead) return;
  socket.emit('move',{ x:camera.position.x, y:camera.position.y, z:camera.position.z, rotY:euler.y, rotX:euler.x,
    emote: SOCIAL_VIEW.mode === 'emote' ? SOCIAL_VIEW.emote : null, wall: wallRunSide(), does: modeRules().does?.() });
},NET_SEND_MS);

// Auto-fire now polls every render frame inside loop() — see the 'auto-fire'
// safeLoopStep — instead of this fixed 50ms interval, which silently capped
// every auto weapon faster than 20 shots/sec below its real fire rate.

// Cycler ammo regen (and any future ammoRegen weapons)
let _regenLast = performance.now();
setInterval(() => {
  const now = performance.now();
  const dt = (now - _regenLast) / 1000;
  _regenLast = now;
  WEAPONS.forEach((w, i) => {
    if (!w.ammoRegen) return;
    const pool = weaponAmmo[i];
    if (pool.ammo >= w.mag) return;
    pool._accum = (pool._accum || 0) + w.ammoRegen * dt;
    const gain = Math.floor(pool._accum);
    if (gain > 0) {
      pool.ammo = Math.min(w.mag, pool.ammo + gain);
      pool._accum -= gain;
      if (i === currentWeaponIdx) { ammo = pool.ammo; updateAmmoHUD(); }
    }
  });
}, 200);

// ── Trashcan proximity check ──────────────────────────────────────────────
function updateTrashcanProximity() {
  // The bins are in the Shooting Range: not in the lobby, and not in a match, so nobody can change weapons mid-game.
  const show = !inLobby && match?.type === 'range' && !match.cfg?.domain;
  for (const m of trashcanMeshes) if (m.visible !== show) m.visible = show;
  if (!gameStarted || isDead || !show) {
    if (nearTrashcan) { nearTrashcan = false; setInteractVisible(false); }
    return;
  }
  const px = camera.position.x, pz = camera.position.z;
  let wasNear = nearTrashcan;
  nearTrashcan = TRASHCAN_POSITIONS.some(pos => {
    const dx = px - pos.x, dz = pz - pos.z;
    return Math.sqrt(dx*dx + dz*dz) < 2.4;
  });
  if (nearTrashcan !== wasNear) setInteractVisible(nearTrashcan);
}

function setInteractVisible(v) {
  const hint = document.getElementById('interact-hint');
  if (!hint) return;
  hint.style.display = v ? 'flex' : 'none';
  if (v) hint.innerHTML = `<kbd data-no-i18n>${keyLabel(keyBoundTo('interact'))}</kbd><span>Change your weapons</span>`;
}
// The on-screen stand-in for F (runs every frame; writes only on change): SWAP at a
// trashcan, DUEL in The Nexus wherever F would start a duel. Phones had no way to duel.
// What the interact button would do about vehicles: board the one next to you, or get out (#23).
function pilotableHere() {
  if (pilotedVehicle) return 'exit';
  if (isDead || !gameStarted) return null;
  if (window.PVP_VEHICLES?.near()) return 'veh';
  return null;
}
function syncInteractButton() {
  const btn = document.getElementById('btn-interact');
  if (!btn) return;
  if (window.PVP_BACKROOMS?.active) {
    btn.textContent = I18N.t('INTERACT');
    btn.style.display = isTouchUI() && gameStarted ? 'flex' : 'none';
    return;
  }
  const pilot = pilotableHere();
  const service=inLobby && !nearTrashcan && lobbyServiceHere;
  const duel = !pilot && inLobby && !nearTrashcan && !!lobbyPadHere;
  const word = modeRules().useWord?.();
  const label = I18N.t(word ? word : pilot === 'exit' ? 'EXIT' : (pilot && !nearTrashcan) ? 'PILOT' : service ? 'OPEN' : duel ? 'START' : 'SWAP');
  const display = (nearTrashcan || duel || pilot || service || word) ? 'flex' : 'none';
  if (btn.textContent !== label) btn.textContent = label;
  if (btn.style.display !== display) btn.style.display = display;
}
// ⚡ The ability button appears only when it has something to do, with a ring that
// fills as the cooldown runs out — the touch counterpart of the [E] hint (#30).
function syncAbilityButton() {
  const btn = document.getElementById('btn-ability');
  if (!btn) return;
  const c4Ready = myC4s().length > 0 && activeSlot === 'support' && SUPPORT_ITEMS[selectedSupportIdx]?.id === 'c4';
  const held = heldItem();
  const on = isTouchUI() && gameStarted && !isDead && !emptyHands() && (c4Ready || hasAbility(held) || held?.id==='harpoon_gun'&&window.PVP_TETHER_WEAPONS?.latched);
  btn.classList.toggle('ready', !!on);
  if (!on) return;
  let pct = 1;
  if (!c4Ready && held) {
    const ab = equippedAbility(held) || held.ability;
    const cd = abilityCooldownFor(held, ab);
    if (ab && cd > 0) pct = Math.min(1, (Date.now() - (abilityCDs[held.id] || 0)) / cd);
  }
  btn.classList.toggle('cooling', pct < 1);
  const ring = document.getElementById('ability-ring');
  if (ring) ring.style.setProperty('--cd', Math.round(pct * 100) + '%');
}
const isTouchUI = () => document.body.classList.contains('touch-ui');
const fKeyHint = cap => isTouchUI() ? (cap ? 'Tap START' : 'tap START') : (cap ? 'Press ' : 'press ') + keyLabel(keyBoundTo('interact'));

