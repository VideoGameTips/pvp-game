// A game server of its own for a check: a free port, an empty folder for its accounts, only on this computer.
//   const { boot, stop, post, join, disk, said, shared, run } = require('./own-server');
//   run('what is checked', async () => { await boot(); … });      // prints PASS or FAIL, stops the server, clears the folder
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict');
const io = require('../public/socket.io.min.js');      // the game's own copy: it runs in Node 22 as well
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), SOURCE = read('server.js');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'pvp-check-')), sleep = ms => new Promise(r => setTimeout(r, ms));
const freePort = () => new Promise(r => { const s = require('net').createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });

// The server tells when something has crept into what all objects have in common: a word written there is true of every account at once.
const WATCH = path.join(DATA, 'watch.js');
fs.writeFileSync(WATCH, `setInterval(() => { const odd = [Object, Array, Function, String].flatMap(k => Object.keys(k.prototype).map(n => k.name + '.' + n)); if (odd.length) console.log('[shared] ' + odd.join(' ')); }, 40).unref();`);

let server, log = '', port, url;
async function boot() {
  port ||= await freePort(); url = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, ['-r', WATCH, path.join(__dirname, '..', 'server.js')], { env: { ...process.env, PORT: String(port), DATA_DIR: DATA, ADMIN_MASTER_PASS: 'test-admin-pass' }, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const out of [server.stdout, server.stderr]) out.on('data', d => { log += d; });
  for (let i = 0; i < 100; i++) { try { await fetch(url + '/status'); return; } catch (e) { await sleep(100); } }
  throw new Error('the server did not start');
}
const stop = () => new Promise(r => { if (server.exitCode !== null) return r(); server.once('exit', r); server.kill(); });
const disk = () => JSON.parse(fs.readFileSync(path.join(DATA, 'users.json'), 'utf8'));
const said = what => log.split('\n').filter(line => line.includes(what));
const shared = () => [...new Set(said('[shared]'))];
async function post(where, body, headers = {}) {
  const r = await fetch(url + where, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }), text = await r.text();
  assert.ok(!/node_modules|\/server\.js|<html/i.test(text), `${where} answers with a page of its insides: ${text.slice(0, 120)}`);
  return { status: r.status, ...JSON.parse(text) };
}
// Somebody in the game, signed in; s.got.<message> is everything they were told.
const people = [];
const join = who => new Promise(done => {
  const s = io(url, { transports: ['websocket'], forceNew: true, reconnection: false }); people.push(s);
  s.got = {}; s.onAny((name, d) => { (s.got[name] ||= []).push(d); if (s.got[name].length > 2000) s.got[name].shift(); });
  s.on('init', () => { s.emit('setName', who); setTimeout(done, 250, s); });
});
const run = (name, check) => check().then(() => console.log('PASS  ' + name), e => { console.error('FAIL', e.message || e); if (!e.message) console.error(e); process.exitCode = 1; })
  .finally(async () => { people.forEach(s => s.close()); try { await stop(); } catch (e) {} fs.rmSync(DATA, { recursive: true, force: true }); process.exit(); });
module.exports = { SOURCE, read, sleep, boot, stop, disk, said, shared, post, join, run };
