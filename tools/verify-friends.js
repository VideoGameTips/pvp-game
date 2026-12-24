#!/usr/bin/env node
// A room of friends (friend-rooms.js): opened, found by its four letters, full, left, handed on when the host goes, somebody sent away, a match that everybody
// begins together, and what happens to nonsense and to letters tried at random. Its own server on a spare port, no browser. ~6 s.
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict');
const io = require('../public/socket.io.min.js'), { PLAYS } = require('../friend-rooms');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'pvp-friends-')), sleep = ms => new Promise(r => setTimeout(r, ms));
let server, URL, log = '';
const freePort = () => new Promise(r => { const s = require('net').createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const everybody = [];
// Somebody at a computer: say() asks and waits for the answer, room is what the server said last about theirs, news all that was told.
const come = name => new Promise(done => {
  const s = io(URL, { transports: ['websocket'], forceNew: true, reconnection: false });
  Object.assign(s, { news: [], got: {}, room: null, say: (what, data) => new Promise(r => { const late = setTimeout(() => r({ why: 'NO ANSWER' }), 1500); s.emit(what, data, a => { clearTimeout(late); r(a); }); }) });
  s.onAny((what, data) => { (s.got[what] ||= []).push(data); if (what === 'roomState') { s.room = data; if (data.news) s.news.push(data.news); } if (what === 'roomOver') s.room = null; });
  s.on('init', async () => {
    everybody.push(s);
    const me = { username: name, password: 'a-fine-Word-' + name.length + name.charCodeAt(0) };
    const made = await fetch(URL + '/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(me) }).then(r => r.json());
    if (!made.ok) throw new Error(name + ': ' + JSON.stringify(made));
    s.emit('setName', me); s.emit('pingCheck', () => done(s));      // (answered after the name, which takes a moment)
  });
});
const names = s => s.room.people.map(p => p.name).join(), hostOf = s => s.room.people.find(p => p.id === s.room.host)?.name;

(async () => {
  const port = await freePort(); URL = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: String(port), DATA_DIR: DATA }, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const out of [server.stdout, server.stderr]) out.on('data', d => { log += d; });
  for (let i = 0; i < 100; i++) { try { await fetch(URL + '/status'); break; } catch (e) { await sleep(100); } }
  const [a, b, c] = await Promise.all(['Anna', 'Ben', 'Cleo'].map(n => come(n)));

  // opened and found
  const { code } = await a.say('roomMake', { play: 'duel' });
  assert.match(code, /^[BCDFGHJKMNPQRSTVWXYZ]{4}$/, 'four letters nobody mixes up: ' + code);
  assert.equal((await a.say('roomMake')).code, code, 'pressed twice: the same room');
  assert.deepEqual(await b.say('roomPeek', { code: code.toLowerCase() }), { ok: true, code, host: 'Anna', people: 1, full: false });
  assert.equal((await a.say('roomStart')).why, 'few', 'nobody to play with yet');
  assert.equal((await b.say('roomJoin', { code })).ok, true); await sleep(60);
  assert.equal(names(a), 'Anna,Ben'); assert.equal(names(b), 'Anna,Ben'); assert.deepEqual(a.news.at(-1), { what: 'came', name: 'Ben' });
  for (const [what, data] of [['roomPlay', { play: 'team' }], ['roomOut', { id: a.id }], ['roomStart']]) assert.equal((await b.say(what, data)).why, 'host', what + ' is for the host');
  await c.say('roomJoin', { code }); await sleep(60);
  assert.equal((await a.say('roomStart')).why, 'many', 'a duel is for two');
  await a.say('roomPlay', { play: 'sides' }); await sleep(60); assert.equal(c.room.play, 'sides');
  for (const play of ['constructor', '', 5, null, { a: 1 }]) await a.say('roomPlay', { play }); assert.equal(a.room.play, 'sides', 'only what there is');

  // a match: everybody in it, together, never a ranked one
  assert.equal((await a.say('roomStart')).ok, true); await sleep(100);
  const start = [a, b, c].map(s => s.got.lobbyStart.at(-1));
  assert.equal(new Set(start.map(m => m.matchId + m.mapId)).size, 1, 'one match on one map');
  assert.ok(start.every(m => m.room === code && m.mode === '5v5' && m.hostId === a.id && !m.ranked && m.opponents.length === 2)); assert.equal(start.filter(m => m.isHost).length, 1);
  assert.equal(start[0].allyBots + start[0].enemyBots + 3, 10); assert.equal(start.filter(m => m.team === 'ally').length, 2);
  assert.equal((await a.say('roomStart')).why, 'soon');
  a.emit('roomReady'); b.emit('roomReady'); await sleep(80); assert.ok(!a.got.roomGo, 'one map is not there yet');
  c.emit('roomReady'); await sleep(80); assert.deepEqual([a, b, c].map(s => s.got.roomGo.length), [1, 1, 1]); assert.equal(a.got.roomGo[0].people.length, 3);
  for (const s of [a, b, c]) s.emit('enterMatch', { matchId: start[0].matchId, mode: '5v5' }); await sleep(100);
  assert.ok(b.room.people.every(p => p.busy), 'they are playing');
  for (const s of [a, b, c]) s.emit('leaveMatch'); await sleep(100); assert.ok(b.room.people.every(p => !p.busy) && names(b) === 'Anna,Ben,Cleo', 'and all of them are back');

  // the host goes, somebody is sent away, the room is still there when it is empty
  a.close(); await sleep(120);
  assert.equal(hostOf(b), 'Ben'); assert.deepEqual(c.news.at(-1), { what: 'host', name: 'Ben', gone: 'Anna', how: 'cut' });
  await b.say('roomOut', { id: c.id }); await sleep(60);
  assert.equal(c.room, null); assert.equal(c.got.roomOver.at(-1).why, 'out'); assert.equal((await c.say('roomJoin', { code })).why, 'out', 'sent away is sent away'); assert.equal(names(b), 'Ben');
  await b.say('roomLeave'); const d = await come('Dan'); assert.deepEqual(await d.say('roomPeek', { code }), { ok: true, code, host: null, people: 0, full: false }, 'the link still works');
  await d.say('roomJoin', { code }); await sleep(50); assert.equal(hostOf(d), 'Dan');

  // the match does not begin when the other one is gone before the map is there
  const other = (await b.say('roomMake', { play: 'duel' })).code; await d.say('roomJoin', { code: other }); assert.equal((await b.say('roomStart')).ok, true); b.emit('roomReady'); await d.say('roomLeave'); await sleep(80);
  assert.deepEqual(b.got.roomGo.at(-1), { off: true }); await d.say('roomJoin', { code });

  // every play has its numbers in order; ten people and no more
  for (const [id, p] of Object.entries(PLAYS)) for (let n = p.from; n <= p.to; n++) {
    const sides = Array.from({ length: n }, (_, i) => p.team(i)), bots = p.bots(n); assert.ok(bots.every(x => Number.isInteger(x) && x >= 0 && x < 16), `${id} with ${n}: ${bots}`);
    if (p.mode === '5v5') assert.deepEqual([sides.filter(t => t === 'ally').length + bots[0], sides.filter(t => t === 'enemy').length + bots[1]], [5, 5], `${id} with ${n}: five on each side`);
  }
  // the page knows the same plays, for as many people
  const page = Object.fromEntries([...fs.readFileSync(path.join(__dirname, '..', 'public', 'friends.js'), 'utf8').matchAll(/^    (\w+): \['[^']+', '[^']+', '\w+', (\d+), (\d+)\],$/gm)].map(m => [m[1], [+m[2], +m[3]]]));
  assert.deepEqual(page, Object.fromEntries(Object.entries(PLAYS).map(([id, p]) => [id, [p.from, p.to]])), 'friends.js and friend-rooms.js speak of the same plays');
  const shared = await (await fetch(`${URL}/zombies/?room=${code}`)).text(); assert.match(shared, /og:title" content="[^"]*Come and play with me! · Zombie Tower/); assert.doesNotMatch(await (await fetch(`${URL}/?room=%22%3E%3Cb%3E`)).text(), /Come and play/);
  const crowd = await Promise.all(Array.from({ length: 10 }, (_, i) => come('Guest' + i))), into = []; for (const s of crowd) into.push(await s.say('roomJoin', { code }));
  assert.equal(into.filter(r => r.ok).length, 9); assert.equal(into.at(-1).why, 'full');

  // nonsense, and letters tried at random
  for (const odd of [undefined, null, 5, 'x', [], {}, { code: 5 }, { code: ['A'] }, { code: 'constructor' }, { code: '__proto__' }, { code: { toString: 1 } }, { id: {}, play: [] }])
    for (const what of ['roomPeek', 'roomMake', 'roomJoin', 'roomPlay', 'roomOut', 'roomStart', 'roomReady', 'roomLeave']) { crowd[9].emit(what, odd); crowd[9].emit(what, odd, 'not a function'); }
  // (the server's part by itself: this client cannot say that it comes through the proxy)
  const tries = {}, alone = require('../friend-rooms')({ io: { to: () => ({ emit() {} }) }, players: { t: { name: 'T' } }, start() {}, isIdle: () => true, addressOf: h => h.from,
    triesOf: (what, who) => ({ n: tries[what + who] || 0 }), countTry: (what, who) => { tries[what + who] = (tries[what + who] || 0) + 1; } });
  const from = address => { const hear = {}; alone.attach({ id: 't', handshake: { headers: { from: address } }, on: (what, fn) => { hear[what] = fn; } }); return (what, data) => { let said; hear[what](data, r => { said = r; }); return said; }; };
  const thief = from('203.0.113.9'), friend = from('203.0.113.10'), right = friend('roomMake', {}).code;
  for (let i = 0; i < 60; i++) assert.equal(thief('roomPeek', { code: 'ZZZZ' }).why, 'gone');
  assert.equal(thief('roomPeek', { code: right }).why, 'often', 'sixty wrong ones: this address waits, even for the right one'); assert.equal(friend('roomPeek', { code: right }).ok, true, 'the others do not');
  for (let i = 0; i < 70; i++) { friend('roomLeave'); friend('roomMake', {}); } friend('roomLeave'); assert.equal(friend('roomMake', {}).why, 'often', 'and nobody opens rooms without end');
  assert.ok(!/\[fatal\]|could not be read/.test(log), log.split('\n').filter(l => /fatal|could not/.test(l)).slice(0, 3).join('\n'));
  console.log('friends OK — a room, its link, its host, and matches that begin together');
})().catch(e => { console.error('FAIL', e.message || e, (e.stack || '').split('\n').find(l => /verify-friends/.test(l)) || ''); process.exitCode = 1; })
  .finally(() => { everybody.forEach(s => s.close()); server?.kill(); fs.rmSync(DATA, { recursive: true, force: true }); setTimeout(() => process.exit(), 200); });
