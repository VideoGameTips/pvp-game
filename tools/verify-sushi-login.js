#!/usr/bin/env node
// Signed in on sushigamelab.com = signed in here (sushi-login.js). Starts its own server and a stand-in for the site's
// account service on spare ports. Checks: who gets in and who does not, an old account keeps everything when it is
// connected, one Sushi ID = one account, keys work where a password goes (shop, socket) and nowhere they should not,
// a restart keeps people signed in, and nothing but the anonymous id is stored. ~6 s.
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const assert = require('assert/strict');
const io = require('../public/socket.io.min.js');      // the game's own copy: it runs in Node 22 as well
const PORT = 4100 + Math.floor(Math.random() * 90), SITE = PORT + 100;
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'pvp-sushi-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const seen = [];
const PEOPLE = { a: { id: 'id-a', username: 'private-a', displayName: 'Flying Whale 21746' }, b: { id: 'id-b', username: 'private-b', displayName: 'Flying Whale 21746' }, c: { id: 'id-c', username: 'private-c', displayName: '寿司' }, d: { id: 'id-d', username: 'private-d', displayName: 'x' } };
const site = http.createServer((req, res) => {
  seen.push(req.headers.cookie || '');
  const m = /^sgl_session=(\w+)$/.exec(req.headers.cookie || '');
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify({ user: (m && PEOPLE[m[1]]) || null, csrfToken: '' }));
});
let server;
async function boot() {
  server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: String(PORT), DATA_DIR: DATA, ADMIN_MASTER_PASS: 'test-admin-pass', SUSHI_ID_URL: 'http://127.0.0.1:' + SITE }, stdio: 'ignore' });
  for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/status`); return; } catch (e) { await sleep(100); } }
  throw new Error('the server did not start');
}
const stop = () => new Promise(r => { server.once('exit', r); server.kill(); });
const post = (p, body, who, headers = {}) => fetch(`http://127.0.0.1:${PORT}${p}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(who ? { cookie: `other=1; sgl_session=${who}; more=2` } : {}), ...headers }, body: JSON.stringify(body || {}) }).then(async r => ({ status: r.status, ...(await r.json()) }));
const setName = creds => new Promise(async done => {
  const s = io(`http://127.0.0.1:${PORT}`, { transports: ['websocket'], forceNew: true });
  let refused = false; s.on('nameRefused', () => { refused = true; });
  s.on('init', async () => { s.emit('setName', creds); await sleep(200); s.close(); done(!refused); });
});
const disk = () => JSON.parse(fs.readFileSync(path.join(DATA, 'users.json'), 'utf8'));
(async () => {
  await new Promise(r => site.listen(SITE, '127.0.0.1', r));
  await boot();
  // nobody signed in, a made-up session
  assert.deepEqual(await post('/auth/sushi', { create: true }), { status: 200, ok: false, up: true, signedIn: false });
  assert.equal((await post('/auth/sushi', { create: true }, 'nobody')).signedIn, false);
  assert.equal((await post('/auth/sushi', { create: true }, 'a', { 'sec-fetch-site': 'cross-site' })).status, 403);
  // an old account with progress
  const old = { username: 'Trash123', password: 'a-fine-password-1' };
  assert.equal((await post('/auth/register', old)).ok, true);
  assert.equal((await post('/shop/spin-wheel', old)).ok, true);
  const before = disk().Trash123;
  // the first visit only asks
  let r = await post('/auth/sushi', { saved: old }, 'a');
  assert.deepEqual([r.ok, r.signedIn, r.account, r.offer, r.displayName], [false, true, null, { username: 'Trash123', level: 1 }, 'Flying Whale 21746']);
  assert.equal((await post('/auth/sushi', { saved: { ...old, password: 'wrong-password' } }, 'a')).offer, null);
  assert.equal(disk().Trash123.sushiId, undefined);
  for (const link of [{ ...old, password: 'wrong-password' }, { username: 'Trash123', password: 'test-admin-pass' }, { username: '__proto__', password: 'x' }, { username: ['Trash123'], password: old.password }, 'Trash123', {}])
    assert.equal((await post('/auth/sushi', { link }, 'a')).status, 409);
  // connected: everything is still there
  r = await post('/auth/sushi', { link: old }, 'a');
  assert.deepEqual([r.ok, r.username, r.linked], [true, 'Trash123', true]);
  const after = disk().Trash123;
  for (const k of Object.keys(before)) assert.deepEqual(after[k], before[k], k);
  assert.equal((await post('/auth/login', old)).ok, true, 'the old password keeps working');
  const key = r.key, me = { username: 'Trash123', password: key };
  // from now on without a question. Asking alone opens nothing and changes nothing: only PLAY goes in
  const asleep = fs.readFileSync(path.join(DATA, 'users.json'), 'utf8');
  r = await post('/auth/sushi', { saved: old }, 'a');
  assert.deepEqual([r.ok, r.account, r.offer, r.key], [false, { username: 'Trash123', level: 1 }, null, undefined]);
  assert.equal(fs.readFileSync(path.join(DATA, 'users.json'), 'utf8'), asleep);
  r = await post('/auth/sushi', { create: true }, 'a');
  assert.deepEqual([r.ok, r.username, r.linked], [true, 'Trash123', false]);
  // and nobody else can take it
  assert.equal((await post('/auth/sushi', { link: old }, 'b')).status, 409);
  assert.equal((await post('/auth/sushi', { saved: old }, 'b')).offer, null);
  // the key works where a password goes, for this account only
  assert.equal((await post('/shop/inventory', me)).status, 200);
  assert.equal(await setName(me), true);
  assert.equal(await setName({ ...me, password: key + 'x' }), false);
  assert.equal((await post('/auth/change-password', { ...me, newPassword: 'another-fine-one-2' })).status, 401);
  // new ones: same nickname twice, a name in Chinese, a name that is too short
  const made = await Promise.all(['b', 'b', 'c', 'd'].map(who => post('/auth/sushi', { create: true }, who)));
  assert.equal(made[0].username, 'FlyingWhale21746'); assert.equal(made[1].username, made[0].username, 'two requests at once make one account');
  assert.equal(made[2].username, '寿司'); assert.match(made[3].username, /^Player\d{4}$/);
  assert.equal((await post('/auth/login', { username: made[0].username, password: key })).status, 401);
  assert.equal((await post('/auth/login', { username: made[0].username, password: 'undefined' })).status, 401);
  assert.equal(made[0].credits, before.credits === undefined ? made[0].credits : made[2].credits);
  // a password that looks like a key is still a password
  const odd = { username: 'Odd', password: 'sushi_lover_77' };
  assert.equal((await post('/auth/register', odd)).ok, true);
  assert.equal((await post('/auth/change-password', { ...odd, newPassword: 'another-fine-one-2' })).ok, true);
  // what is stored, and what the site was sent
  const text = fs.readFileSync(path.join(DATA, 'users.json'), 'utf8');
  assert.ok(!text.includes(key) && !/private-|Flying Whale/.test(text));
  assert.ok(seen.every(c => c === '' || /^sgl_session=\w+$/.test(c)));
  // a restart does not sign anybody out; keys do end
  await stop(); await boot();
  assert.equal((await post('/shop/inventory', me)).status, 200);
  for (let i = 0; i < 9; i++) await post('/auth/sushi', { create: true }, 'a');
  assert.equal(disk().Trash123.sushiKeys.length, 8);
  assert.notEqual((await post('/shop/inventory', me)).status, 200);
  await stop();
  const old31 = disk(); const last = (old31.Odd.sushiId = 'id-z', old31.Odd.sushiKeys = [{ k: require('crypto').createHash('sha256').update('sushi_old').digest('hex'), at: Date.now() - 31 * 864e5 }], old31);
  fs.writeFileSync(path.join(DATA, 'users.json'), JSON.stringify(last));
  await boot();
  assert.equal((await post('/auth/login', { username: 'Odd', password: 'sushi_old' })).status, 401);
  // the account service is away: the old way in still works
  await new Promise(r => { site.close(r); site.closeAllConnections(); });
  assert.deepEqual(await post('/auth/sushi', {}, 'a'), { status: 200, ok: false, up: false, signedIn: false });
  assert.equal((await post('/auth/login', old)).ok, true);
  console.log('PASS  sushi login');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(async () => { try { await stop(); } catch (e) {} fs.rmSync(DATA, { recursive: true, force: true }); process.exit(); });
