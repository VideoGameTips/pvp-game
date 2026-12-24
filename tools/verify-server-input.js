#!/usr/bin/env node
// What the server does with things the game never sends: names it does not know, lists and objects where a word belongs, half a message, far too much of
// everything. Whatever it is, it gets a short answer or none, it changes nothing, it reaches nobody else, and the server stays up. Also here: how often a
// password may be guessed, what other players are told about you, and that a stop loses nothing. Its own server on a spare port, only this computer. ~12 s.
const assert = require('assert/strict');
const { SOURCE, read, sleep, boot, stop, disk, said, shared, post, join, run } = require('./own-server');
const A = { username: 'TesterOne', password: 'long-Pass-81723' }, B = { username: 'TesterTwo', password: 'long-Pass-99123' }, C = { username: 'TesterThree', password: 'long-Pass-55512' };
const ODD = ['__proto__', 'constructor', 'toString', 'hasOwnProperty', '', 'x'.repeat(5000), 5, -1, null, true, ['ak20'], { a: 1 }];

run('server input', async () => {
  await boot();
  for (const who of [A, B, C]) assert.equal((await post('/auth/register', who)).ok, true);

  // every address: a name nobody sells, in every field there is
  const fields = [...new Set([...SOURCE.matchAll(/const \{([^}]*)\} = req\.body/g)].flatMap(m => m[1].split(',').map(f => f.split('=')[0].trim())).concat('itemId', 'packId'))].filter(f => !['username', 'password'].includes(f));
  const addresses = [...SOURCE.matchAll(/app\.post\('([^']+)'/g)].map(m => m[1]).filter(a => !/webhook|spin-wheel|award|admin-pass|trial|change-password|\/auth\/register|\/api\/chat/.test(a));
  assert.ok(fields.length > 8 && addresses.length > 15, 'the list of addresses is read from server.js');
  const purse = u => JSON.stringify([u.credits, u.purchased, u.chests, u.wraps, u.fragments]);
  const before = purse(disk().TesterOne);
  for (const where of addresses) for (const odd of ODD) {
    const r = await post(where, { ...A, ...Object.fromEntries(fields.map(f => [f, odd])) });
    assert.ok(r.status < 500 || r.status === 503, `${where} with ${JSON.stringify(odd)?.slice(0, 30)}: ${r.status}`);
  }
  assert.equal(purse(disk().TesterOne), before, 'none of that buys, opens or takes anything');
  for (const odd of [[A.username], { a: A.username }]) for (const where of ['/shop/award', '/shop/inventory', '/auth/login', '/auth/register', '/auth/change-password'])
    assert.equal((await post(where, { ...A, username: odd, kills: 5, won: true })).status, 400, where + ': a name is a word');
  for (const body of ['{bad', '[]', '"x"', '']) assert.ok((await post('/auth/login', body)).status >= 400);

  // rooms and bots are called what a client says; other people and the next account are not changed by it
  const a = await join(A), b = await join(B);
  for (const odd of ODD) { a.emit('enterMatch', { matchId: odd, mode: odd }); a.emit('spawnBots', ['isAdmin', 'x', 'hp', odd].map(id => ({ id, name: 'Bot', team: 'enemy', hp: odd }))); await sleep(45); }
  assert.equal((await post('/auth/login', B)).isAdmin, false); assert.equal((await post('/auth/login', C)).isAdmin, false);
  assert.equal({}.isAdmin, undefined);
  const room = async () => { for (const s of [a, b]) s.emit('enterMatch', { matchId: 'room-1', mode: 'ffa5' }); await sleep(200); for (const s of [a, b]) { s.got = {}; s.emit('readyRespawn', { x: 0, z: 0 }); } await sleep(120); };
  await room();
  a.emit('spawnBots', [{ id: 'bot_enemy_1_0', name: 'sh1t', team: 'enemy' }, { id: 'bot_enemy_1_1', name: '👑 King Chaos', team: 'enemy', hp: 100 }, { id: 'bot_enemy_1_2', name: '<b>x', team: 'enemy', hp: 'x', spawnX: 'x', spawnZ: {} }]);
  for (let i = 0; i < 12; i++) a.emit('spawnBots', Array.from({ length: 64 }, (_, k) => ({ id: `bot_enemy_2_${i}_${k}`, name: 'Bot', team: 'enemy' })));
  await sleep(500);
  const seen = b.got.playerJoined.filter(p => p.isBot), last = b.got.posUpdate.at(-1);
  assert.ok(!seen.some(p => /sh1t|</.test(p.name)) && seen.some(p => p.name === '👑 King Chaos'), 'a name everybody reads is a decent one: ' + seen.slice(0, 3).map(p => p.name));
  assert.ok(seen.every(p => Number.isFinite(p.hp) && Number.isFinite(p.x) && Number.isFinite(p.z)));
  assert.ok(seen.length > 300 && seen.length <= 400, 'bots of one player: ' + seen.length);
  assert.ok(Object.keys(last).length > 300 && last[a.id] && !last[b.id], 'everybody else is told where they are');
  assert.deepEqual(Object.keys((a.got.posUpdate || [{}]).at(-1)), [b.id], 'and their owner is not: only where the other person is');

  // what other people are told about you
  for (const p of [...b.got.playerJoined, ...b.got.playerRespawned || [], ...Object.values(b.got.matchRoster?.at(-1)?.players || {})])
    assert.ok(!Object.keys(p).some(k => k === 'account' || k[0] === '_') && !JSON.stringify(p).includes(A.username) === !JSON.stringify(p.name).includes(A.username), 'the account is nobody\'s business: ' + Object.keys(p));

  // every message there is, with everything that is not one
  const events = [...new Set([...(SOURCE + read('friend-rooms.js')).matchAll(/\bon\('(\w+)'/g)].map(m => m[1]))].filter(n => n !== 'disconnect' && n !== 'connection');
  assert.ok(events.includes('roomJoin') && events.includes('hitBot'), 'also those of the rooms for friends');
  assert.ok(events.length > 60, 'the list of messages is read from server.js');
  const odd = [undefined, null, 5, 'x', [], [null, 5, 'x', {}], {}, ...ODD.map(v => Object.fromEntries(['id', 'targetId', 'botId', 'shooterId', 'weapon', 'bulletId', 'mode', 'matchId', 'type', 'kind', 'x', 'y', 'z', 'rotY', 'rotX', 'dx', 'dy', 'dz', 'hp', 'team', 'skin', 'name', 'text', 'map', 'to'].map(k => [k, v]))),
    { targetId: b.id, weapon: 'constructor', damageOverride: 'x', bulletId: ['q'] }, { targetId: b.id, weapon: ['ak20'], headshot: {} }, { x: 'NaN', y: null, z: 1e300, rotY: {}, rotX: [] }, { x: 1e300, y: 0, z: 0, rotY: 0, rotX: 0 }];
  for (const name of events) for (const what of odd) a.emit(name, what);
  await sleep(1500); await room(); await sleep(150);
  const hits = [...b.got.playerHit || [], ...a.got.playerHit || []];
  assert.ok(hits.every(h => Number.isFinite(h.hp)));
  a.emit('move', { x: 'NaN', y: null, z: 1e300, rotY: {}, rotX: [] }); a.emit('move', { x: 3, y: 1, z: 4, rotY: .5, rotX: 0 }); a.emit('move', { x: 9, y: 1 }); await sleep(150);
  const at = b.got.posUpdate.at(-1)[a.id];
  assert.deepEqual([at.x, at.y, at.z, at.rotY], [3, 1, 4, .5], 'the last move that made sense is where they are');
  a.emit('enterMatch', {}); b.emit('enterMatch', null); await sleep(150); assert.equal((b.got.matchRoster || []).at(-1)?.players?.[a.id], undefined, 'without a name of a room: one of their own');
  assert.deepEqual(said('[fatal]').slice(0, 3), []);
  assert.deepEqual(shared(), [], 'nothing is written into what all objects have in common');
  assert.equal((await post('/auth/login', B)).isAdmin, false);
  assert.equal((await post('/auth/login', C)).ok, true);

  // guessing passwords. (This computer itself is not counted, so these say they come through the proxy.)
  const from = (address, first = '198.51.100.9') => ({ 'x-forwarded-for': `${first}, ${address}` });
  for (let i = 0; i < 40; i++) await post('/auth/login', { username: 'Nobody' + i, password: 'x' }, from('203.0.113.5', '198.51.100.' + i));
  const D = { username: 'TesterFour', password: 'long-Pass-31337' }; assert.equal((await post('/auth/register', D)).ok, true);
  await stop(); await boot();                                                                             // (a new server knows nobody's password yet)
  for (let i = 0; i < 40; i++) await post('/auth/login', { username: 'Nobody' + i, password: 'x' }, from('203.0.113.5', '198.51.100.' + i));
  assert.equal((await post('/auth/login', D, from('203.0.113.5'))).status, 429, 'forty wrong ones: this address waits');
  assert.equal((await post('/shop/inventory', D, from('203.0.113.5'))).status, 401, 'on every address that asks for a password');
  assert.equal((await post('/auth/login', D, from('203.0.113.6'))).ok, true, 'the others do not');
  assert.equal((await post('/auth/login', D, from('203.0.113.5'))).ok, true, 'and whoever is known by now gets in from there too');
  const slow = Date.now(); for (let i = 0; i < 30; i++) await post('/shop/inventory', { ...D, password: 'my-old-Password-1' }, from('203.0.113.7'));
  assert.equal((await post('/auth/login', C, from('203.0.113.7'))).ok, true, 'the same old password again and again is one wrong one (' + (Date.now() - slow) + ' ms)');

  // told to stop: what was going to be written "soon" is written
  const c = await join(A), d = await join(B); for (const s of [c, d]) { s.emit('enterMatch', { matchId: 'room-2', mode: 'ffa5' }); } await sleep(200); for (const s of [c, d]) s.emit('readyRespawn', { x: 0, z: 0 });
  await sleep(300); const was = JSON.stringify(disk().TesterOne);
  const hurt = () => (d.got.playerHit || []).some(h => h.hp < 300);
  for (let i = 0; i < 40 && !hurt(); i++) { c.emit('hit', { targetId: d.id, weapon: 'ak20', bulletId: 'shot' + i }); await sleep(150); }      // (nobody can be hurt for a moment after coming back)
  assert.ok(hurt(), 'a shot that counts');
  assert.equal(JSON.stringify(disk().TesterOne), was, 'not written yet');
  await stop(); assert.notEqual(JSON.stringify(disk().TesterOne), was, 'written on the way out');
});
