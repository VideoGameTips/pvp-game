#!/usr/bin/env node
// Races between real people, as the server sees them (race-queue.js, and the room of friends): two who run alone are asked, only two yeses make a race, a no is
// kept, whoever leaves is not waited for, a third one waits for the next; and what one body does (on a bar, on the wire) reaches the others. Own server, ~4 s.
const assert = require('assert/strict'), own = require('./own-server'), { PLAYS } = require('../friend-rooms'), { sleep } = own;
const last = (s, what) => s.got[what]?.at(-1), count = (s, what) => s.got[what]?.length || 0;

own.run('races between real people', async () => {
  await own.boot(); const [a, b, c, d] = await Promise.all(['Anna', 'Ben', 'Cleo', 'Dan'].map(username => own.join({ username, password: 'a-fine-Word-7' })));
  a.emit('raceHere', { on: true }); a.emit('raceHere', { on: true }); await sleep(120); assert.equal(count(a, 'raceFound'), 0, 'alone: nobody is asked');
  b.emit('raceHere', { on: true }); await sleep(120); assert.equal(last(a, 'raceFound')?.id, b.id); assert.equal(last(b, 'raceFound')?.id, a.id); assert.equal(count(a, 'raceFound'), 1);
  c.emit('raceHere', { on: true }); await sleep(120); assert.equal(count(c, 'raceFound'), 0, 'the third one waits');
  // nonsense, and an answer about somebody else, change nothing
  for (const odd of [null, 7, 'yes', { yes: true }, { id: c.id, yes: true }, { id: { toString: 'x' }, yes: true }]) a.emit('raceAnswer', odd); for (const odd of [null, [], { on: 'true' }]) d.emit('raceHere', odd); await sleep(120); assert.equal(count(a, 'lobbyStart') + count(b, 'raceWaits'), 0);
  // one yes is not enough; a no ends it and is kept, and whoever is free is asked about the third one at once
  a.emit('raceAnswer', { id: b.id, yes: true }); await sleep(120); assert.equal(last(b, 'raceWaits')?.id, a.id); assert.equal(count(a, 'lobbyStart'), 0);
  b.emit('raceAnswer', { id: a.id, yes: false }); await sleep(120); assert.equal(last(a, 'raceGone')?.id, b.id); assert.equal(last(b, 'raceGone')?.id, a.id); assert.equal(last(a, 'raceFound')?.id, c.id); assert.equal(last(c, 'raceFound')?.id, a.id); assert.equal(count(b, 'raceFound'), 1);
  // whoever leaves is not waited for
  a.emit('raceHere', { on: false }); await sleep(120); assert.equal(last(c, 'raceGone')?.id, a.id); assert.equal(last(c, 'raceFound')?.id, b.id); assert.equal(last(b, 'raceFound')?.id, c.id);
  // two yeses: a race of their own, for both the same, whoever said it first is the host
  c.emit('raceAnswer', { id: b.id, yes: true }); await sleep(60); b.emit('raceAnswer', { id: c.id, yes: true }); await sleep(200);
  const [B, C] = [last(b, 'lobbyStart'), last(c, 'lobbyStart')]; assert.ok(B?.race && C?.race && B.mode === 'parkour' && B.mapId === 'parkour' && B.matchId === C.matchId, JSON.stringify(B)); assert.deepEqual([C.isHost, B.isHost, B.hostId, B.allyBots + B.enemyBots], [true, false, c.id, 0]); assert.equal(B.opponents[0].socketId, c.id); assert.equal(count(d, 'lobbyStart'), 0);
  a.emit('raceHere', { on: true }); await sleep(150); assert.equal(count(a, 'raceFound'), 2, 'those two are gone: nobody is there to ask about');
  // in the match: words and moves reach the other one, and only what is allowed
  const room = 'race-check'; for (const s of [b, c]) s.emit('enterMatch', { matchId: room, mode: 'parkour' }); await sleep(100); c.emit('matchEvent', { t: 'pk', go: 1, round: 0 }); for (const does of [1, 9, 'x']) { b.emit('move', { x: 0, y: 25, z: -31, rotY: 0, rotX: 0, does }); await sleep(90); if (does === 1) assert.equal(Object.values(last(c, 'posUpdate') || {})[0]?.does, 1, 'hands on a bar'); }
  assert.deepEqual(last(b, 'matchEvent')?.evt, { t: 'pk', go: 1, round: 0 }); assert.equal(Object.values(last(c, 'posUpdate'))[0].does, undefined, 'nothing the game does not know');
  assert.deepEqual([PLAYS.race.mode, PLAYS.race.map, PLAYS.race.bots(4)], ['parkour', 'parkour', [0, 0]]);
});
