// ── The line was cut, and is back ───────────────────────────────────────────────────────────────────────────────────
// The game server knows this page as somebody new then: not the account, not the room, not the bots. (Every restart of the server does this
// to everybody.) So: sign in again, go back where you were. Against bots the match simply goes on; one against people is over.
function lineIsBack(oldId, was) {
  if (currentUser) { if (players[myId]) players[myId].name = currentUser.username; socket.emit('setName', { username: currentUser.username, password: currentUser.password }); emitMySkin(); }
  if (stagingLobbyMode) {                                    // waiting for a match, or voting on its map: in again, and ready again for whoever was
    const ready = !!_mapPick || !!stagingLobbyState?.players.find(p => p.socketId === oldId)?.ready;
    hideMapPick(); stagingLobbyState = null;
    gatherFor(stagingLobbyMode, ready);
  }
  if (!gameStarted) return;
  if (inLobby) {                                             // whoever strolls about there lives on this page only
    for (const id of [...gameBots.map(b => b.id), ...TRAINING_DUMMIES.map(d => d.id)]) if (was[id]) players[id] = was[id];
    socket.emit('enterMatch', { matchId: 'hub', mode: currentModeId() });
    if (isDead) socket.emit('resetSelf', { x: camera.position.x, z: camera.position.z, mode: currentModeId() });      // (the answer to that was lost)
    return;
  }
  if (!match || match.over) return;
  if (mpMatch()) { match.forfeit = true; endMatch(null, 'You lost the connection · no reward this time'); return; }
  const me = players[myId], mine = was[oldId] || {};
  Object.assign(me, { team: mine.team, kills: mine.kills, deaths: mine.deaths, dead: isDead });
  for (const list of [match, matchScore, matchDeaths, DEPLOYED, activeGrenades]) callMe(list, oldId, myId);
  for (const bot of gameBots) if (was[bot.id]) players[bot.id] = Object.assign(was[bot.id], { ownerId: myId });
  socket.emit('enterMatch', { matchId: `match-${myId}-${Date.now()}`, mode: currentModeId() });
  const bots = gameBots.filter(b => !b.dead).map(b => ({ id: b.id, name: players[b.id]?.name, team: absTeam(b.team), weaponId: b.weaponId, spawnX: b.x, spawnZ: b.z, hp: b.hp, skin: players[b.id]?.skin, boss: b === match.boss?.bot }));
  for (let i = 0; i < bots.length; i += 60) socket.emit('spawnBots', bots.slice(i, i + 60));      // (the server takes 64 at a time)
}
// Every place in the match's own notes that says `from` says `to`: scores, lives, who is the juggernaut.
function callMe(notes, from, to, seen = new Set()) {
  if (!notes || typeof notes !== 'object' || seen.has(notes)) return;
  seen.add(notes);
  if (notes instanceof Set) { if (notes.delete(from)) notes.add(to); return; }
  if (notes instanceof Map) { if (notes.has(from)) { notes.set(to, notes.get(from)); notes.delete(from); } return; }
  if (!Array.isArray(notes) && Object.getPrototypeOf(notes) !== Object.prototype) return;      // (a mesh, a vector)
  if (from in notes) { notes[to] = notes[from]; delete notes[from]; }
  for (const [key, value] of Object.entries(notes)) if (value === from) notes[key] = to; else callMe(value, from, to, seen);
}
