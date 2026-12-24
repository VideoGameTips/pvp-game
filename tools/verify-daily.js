#!/usr/bin/env node
// Today's three goals: which come on which day, what counts for them, that every mode they name can be played, and that the server pays each of them once
// a day and nothing else. Its own server on a spare port, only this computer, no browser. ~3 s.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict');
const G = require('../public/daily-goals.js'), all = G.LISTS.flat();

// ── the table ──
assert.equal(new Set(all.map(g => g.id)).size, all.length, 'an id twice');
const sets = fs.readFileSync(path.join(__dirname, '../public/game-sets.js'), 'utf8');
for (const g of all) {
  assert.ok(g.n > 0 && g.pay > 0 && /[A-Za-z]/.test(g.en) && /[\u4e00-\u9fff]/.test(g.zh), g.id);
  for (const mode of [...g.in || [], ...g.go ? [g.go] : []]) assert.ok(new RegExp(`^ .*(^|[\\s{,'])'?${mode}'?: \\[`, 'm').test(sets), `${g.id}: there is no mode ${mode}`);
  assert.ok(!g.go || g.in.includes(g.go), g.id + ': its button starts something that does not count');
}
// ── the days ──
const at = text => G.dayOf(Date.parse(text));
assert.equal(at('2026-12-25T00:00:00+08:00') - at('2026-12-24T23:59:59+08:00'), 1, 'a day begins at midnight in Beijing');
assert.equal(at('2026-12-25T00:00:00+08:00'), at('2026-12-25T23:59:59+08:00'));
assert.equal(G.nextDayAt(Date.parse('2026-12-25T13:00:00+08:00')), Date.parse('2026-12-26T00:00:00+08:00'));
const seen = new Set();
for (let day = Math.ceil(at('2026-12-25T12:00:00+08:00') / 8) * 8, i = 0; i < 400; i++, day++) {
  const three = G.today(day), before = G.today(day - 1);
  assert.equal(three.length, 3); assert.deepEqual(three, G.today(day));
  three.forEach((g, k) => { assert.ok(G.LISTS[k].includes(g)); assert.notEqual(g, before[k], 'the same goal two days in a row'); if (i < 8) seen.add(g.id); });
}
assert.equal(seen.size, all.length, 'eight days (from one that eight goes into) bring every goal once');
// ── what counts ──
const play = (id, ...events) => { const g = all.find(x => x.id === id); return G.have(events.reduce((n, e) => G.count(g, n, e), undefined)); };
const kill = (more = {}) => ({ type: 'kill', mode: 'ffa5', weapon: 'ak20', slot: 'primary', one: 1, life: 1, ...more }), over = (mode, won = false) => ({ type: 'over', mode, won }), live = more => ({ type: 'live', mode: 'ffa5', minutes: 0, hits: 0, heads: 0, ...more });
assert.equal(play('play2', over('ffa5'), kill(), live({ hits: 9 })), 1); assert.equal(play('play2', over('ffa5'), over('ffa5'), over('ffa5')), 2, 'never more than it needs');
assert.equal(play('modes2', over('ffa5'), over('ffa5')), 1); assert.equal(play('modes2', over('ffa5'), over('5v5')), 2);
assert.equal(play('team1', over('ffa5')), 0); assert.equal(play('team1', over('5v5')), 1);
assert.equal(play('weapons2', kill(), kill(), kill({ weapon: 'fists' })), 2);
assert.equal(play('second3', kill(), kill({ slot: 'secondary' })), 1); assert.equal(play('melee2', kill({ slot: 'melee' }), kill({ slot: 'support' })), 1);
assert.equal(play('one8', kill({ one: 5 }), kill({ one: 2 })), 5, 'the best match counts'); assert.equal(play('life3', kill({ life: 2 }), kill({ life: 1 })), 2);
assert.equal(play('win1', over('ffa5')), 0); assert.equal(play('win1', over('ffa5', true)), 1);
assert.equal(play('hits30', live({ hits: 12 }), live({ hits: -4 }), live({ hits: 3 })), 15); assert.equal(play('heads5', live({ heads: 2 })), 2);
assert.equal(play('minutes5', ...Array(120).fill(live({ minutes: 1 / 60 }))), 2);
assert.equal(play('floor5', live({ mode: 'zombies', floor: 3 }), live({ mode: 'zombies', floor: 1 }), live({ floor: 9 })), 3);
assert.equal(play('hill50', live({ mode: 'koth', left: 51 })), 0); assert.equal(play('hill50', live({ mode: 'koth' })), 0, 'out: it does not count'); assert.equal(play('hill50', live({ mode: 'koth', left: 50 })), 50);
assert.equal(play('party1', over('ffa5', true)), 0); assert.equal(play('party1', over('piefight', true)), 1);
assert.equal(play('farm5', live({ mode: 'laststand', waves: -1 }), live({ mode: 'laststand', waves: 1 })), 1); assert.equal(play('gun5', live({ mode: 'gungame', gun: 6 })), 5);

// ── the server ──
(async () => {
  const freePort = () => new Promise(r => { const s = require('net').createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
  const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'pvp-daily-')), PORT = await freePort(), URL = `http://127.0.0.1:${PORT}`;
  const server = spawn(process.execPath, [path.join(__dirname, '../server.js')], { env: { ...process.env, PORT: String(PORT), DATA_DIR: DATA }, stdio: 'ignore' });
  try {
    for (let i = 0; i < 100; i++) try { await fetch(URL + '/status'); break; } catch (e) { await new Promise(r => setTimeout(r, 100)); }
    const post = async (where, body) => { const r = await fetch(URL + where, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, ...await r.json() }; };
    const A = { username: 'DailyOne', password: 'long-Pass-81723' }, B = { username: 'DailyTwo', password: 'long-Pass-99123' };
    for (const who of [A, B]) assert.equal((await post('/auth/register', who)).ok, true);
    const first = await post('/shop/daily', A), three = G.today(first.day);
    assert.equal(first.day, G.dayOf(Date.now())); assert.deepEqual(first.paid, []); assert.equal(first.awarded, 0);
    const got = await Promise.all([1, 2, 3].map(() => post('/shop/daily', { ...A, goal: three[0].id })));
    assert.equal(got.reduce((n, r) => n + r.awarded, 0), three[0].pay, 'asked three times at once: paid once');
    for (const g of three) await post('/shop/daily', { ...A, goal: g.id });
    const end = await post('/shop/daily', A);
    assert.equal(end.credits, first.credits + three.reduce((n, g) => n + g.pay, 0)); assert.equal(end.paid.length, 3);
    const other = all.find(g => !three.includes(g)).id;
    for (const goal of [other, '', '__proto__', 'constructor', 5, true, 'x'.repeat(5000), ['kills5'], { a: 1 }]) assert.equal((await post('/shop/daily', { ...B, goal })).status, 400, 'a goal of another day, or none at all: ' + JSON.stringify(goal).slice(0, 20));
    assert.equal((await post('/shop/daily', { ...A, password: 'wrong' })).status, 401); assert.equal((await post('/shop/daily', {})).status, 401);
    assert.equal((await post('/shop/daily', B)).credits, first.credits, 'nothing of that paid anything');
    const users = path.join(DATA, 'users.json');
    assert.deepEqual(JSON.parse(fs.readFileSync(users)).DailyOne.daily, { day: first.day, paid: three.map(g => g.id) }, 'and it is kept');
    let last; for (let i = 0; i < 31; i++) last = await post('/shop/daily', B);
    assert.equal(last.status, 429, 'not a hundred times a minute');
  } finally { server.kill(); fs.rmSync(DATA, { recursive: true, force: true }); }
  console.log(`daily goals OK — ${all.length} of them, three a day, each paid once`);
})().catch(e => { console.error(e); process.exit(1); });
