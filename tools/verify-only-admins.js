#!/usr/bin/env node
// Nobody is an admin but an admin. An ordinary player sends everything only an admin may send: nothing happens, while the same works for an admin.
// Then rooms, bots and whatever else a player may name are called by the words every object knows: all accounts are as ordinary as before. ~5 s.
const assert = require('assert/strict'), { SOURCE, read, sleep, boot, disk, said, shared, post, join, run } = require('./own-server');
const BOSS = { username: 'TheBoss', password: 'test-admin-pass' }, A = { username: 'OrdinaryOne', password: 'long-Pass-81723' }, B = { username: 'OrdinaryTwo', password: 'long-Pass-99123' };

run('only admins are admins', async () => {
  await boot();
  for (const who of [A, B]) assert.equal((await post('/auth/register', { ...who, isAdmin: true, admin: true, credits: 9e9 })).ok, true);
  assert.equal((await post('/auth/login', BOSS)).isAdmin, true, 'the admin password makes one');
  let count = 0;
  const ordinary = async when => {
    const fresh = { username: 'Newcomer' + ++count, password: 'long-Pass-' + count + '5512' }; assert.equal((await post('/auth/register', fresh)).ok, true);
    for (const who of [A, B, fresh]) {
      assert.equal((await post('/auth/login', { ...who, isAdmin: true })).isAdmin, false, `${who.username} is an admin ${when}`);
      assert.equal((await post('/rank/season/close', who)).status, 403, `${who.username} may close a season ${when}`);
    }
    assert.equal((await post('/auth/claim-admin', { ...A, adminPass: 'a guess' })).status, 403, 'a wrong word makes no admin');
    assert.deepEqual(Object.keys(disk()).filter(name => disk()[name].isAdmin), [BOSS.username], 'one admin is written down ' + when);
    assert.deepEqual(shared(), [], 'what is written into all objects at once ' + when);
  };
  await ordinary('to begin with');

  // every message of server.js that asks for an admin first
  const boss = await join(BOSS), a = await join(A), b = await join(B), all = [boss, a, b];
  for (const s of all) s.emit('enterMatch', { matchId: 'room-1', mode: 'ffa5' });
  b.emit('submitConcept', { title: 'A boot that kicks', text: 'It kicks whoever stands in front of it.' }); await sleep(200);
  const idea = () => boss.got.wrapQueue?.at(-1)?.concepts?.[0];
  boss.emit('adminWrapQueue'); await sleep(150); assert.ok(idea()?.id, 'an idea waits for the admin');
  const ONLY = {
    adminWrapQueue: undefined, adminWrapDecision: { id: idea().id, approve: true }, adminConceptDone: { id: idea().id }, adminTestSettings: { infiniteAmmo: true, unlimitedTime: true },
    hwacha: { on: true, x: 1, y: 1, z: 1, yaw: 0 }, heliState: { on: true },
  };
  const asks = [...SOURCE.matchAll(/socket\.on\('(\w+)', [^\n]*\n\s*const p = players\[socket\.id\];\n[^\n]*!users\[p\.account\]\?\.isAdmin/g)].map(m => m[1]);
  assert.deepEqual(asks.sort(), Object.keys(ONLY).sort(), 'every message for admins is tried here');
  const tryAll = async s => {
    for (const o of all) o.got = {};
    for (const [name, what] of Object.entries(ONLY)) s.emit(name, what);
    s.emit('setSkin', { skin: 'default', isAdmin: true }); await sleep(350);
    return { queue: !!s.got.wrapQueue, hwacha: !!b.got.hwacha, heli: !!b.got.heliState, time: !!b.got.matchTimeSetting?.some(t => t.unlimited), crown: !!b.got.skinChanged?.find(c => c.id === s.id)?.isAdmin };
  };
  assert.deepEqual(await tryAll(a), { queue: false, hwacha: false, heli: false, time: false, crown: false }, 'from an ordinary player the server takes none of them');
  boss.emit('adminWrapQueue'); await sleep(150); assert.ok(idea(), 'and the idea still waits');
  assert.deepEqual(await tryAll(boss), { queue: true, hwacha: true, heli: true, time: true, crown: true }, 'from an admin it takes them all');

  // the words every object knows, as the name of a room, a bot, a weapon: in each place of each message in turn
  const KNOWN = ['__proto__', 'constructor', 'prototype', 'hasOwnProperty'], handlers = (SOURCE + read('friend-rooms.js')).split(/(?=\bon\('\w+')/).slice(1);
  for (const word of KNOWN) {
    a.emit('enterMatch', { matchId: word, mode: word }); a.emit('spawnBots', ['isAdmin', 'credits', word].map(id => ({ id, name: 'Bot', team: 'enemy' })));
    a.emit('move', { x: 1, y: 1, z: 1, rotY: 0, rotX: 0 }); await sleep(250);                       // (long enough for the server to tell a room where everybody is)
    for (const handler of handlers) {
      const name = /'(\w+)'/.exec(handler)[1]; if (/^(connection|disconnect)$/.test(name)) continue;
      const places = [...new Set([...handler.matchAll(/\b(?:data|d|b|evt|e|m)\??\.(\w+)/g)].map(m => m[1]))];
      for (const place of places) { const what = { ...Object.fromEntries(places.map(p => [p, 'isAdmin'])), [place]: word }; a.emit(name, what); a.emit(name, [what]); }
    }
    await sleep(120);
  }
  await sleep(300);
  await ordinary('after rooms and bots with odd names');
  assert.deepEqual(said('[fatal]'), []);
});
