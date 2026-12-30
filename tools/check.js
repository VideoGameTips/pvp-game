#!/usr/bin/env node
// Every check of the game (tools/verify-*.js) with one command. It starts a server of its own on a free port, with an empty data folder, and stops it again.
//
//   npm test                         all of them
//   npm test -- --only shop,ranked   only those with one of these words in their name (what they print is shown)
//   npm test -- --changed            only those that speak of what you have changed (against what is live; --changed HEAD: against the last commit)
//   npm test -- --quick              only those that need no browser
//   npm test -- --list               says which it would be, and runs none (together with any of these)
//   npm test -- --jobs 3             so many at once. One, if you say nothing: somebody works on this computer. And all of them stand back behind whatever else runs
//
// First the ones that need no browser, then the others; what failed gets a second try by itself at the end, for a busy computer (it says so when that helped). A check passes when it ends with exit code 0; what it needs from here it reads from
// PVP_TEST_URL (the page) and PVP_URL (the same without the last slash). The browser ones want Playwright: npm install, npx playwright install chromium.
const fs = require('fs'), net = require('net'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const ROOT = path.join(__dirname, '..'), LIMIT = 150_000;                                  // a check that takes longer than this is stuck
const option = name => { const i = process.argv.indexOf('--' + name); return i < 0 ? '' : process.argv[i + 1] || ''; };
const only = option('only').split(',').filter(Boolean), jobs = Number(option('jobs')) || 1, quick = process.argv.includes('--quick');

// verify-boot is many checks in one file: every switch it knows is a run of its own. Left out: one that writes a file, one that only leaves the archive out.
const NOT_CHECKS = ['--dump-stats', '--only-living'];
const SWITCHES = [...new Set([...fs.readFileSync(path.join(__dirname, 'verify-boot.js'), 'utf8').matchAll(/includes\('(--[a-z0-9-]+)'\)/g)].map(m => m[1]))];
const BOOT = [[], ...SWITCHES.filter(s => !NOT_CHECKS.includes(s)).flatMap(s => ['--gimmicks', '--maps'].includes(s) ? [1, 2, 3].map(k => [s, '--part', k + '/3']) : [[s]])];
const SLOW = ['arsenal-remodels', 'art-wraps', 'modes', 'map-floaters', 'loadout-hub', 'sheet-characters', 'prestige'];         // these first, so that nobody waits for one of them at the end

const PARTS = { 'verify-modes.js': [1, 2, 3, 4, 5, 6].map(k => ['--part', k + '/6']) };   // too long for one run: its parts, side by side

const files = fs.readdirSync(__dirname).filter(f => /^verify-.*\.js$/.test(f)).sort();
const text = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const checks = files.flatMap(file => (file === 'verify-boot.js' ? BOOT : PARTS[file] || [[]]).map(args => ({ file, args, name: [file.slice(7, -3), ...args].join(' '), browser: /playwright/i.test(text(file)) })))
  .filter(c => !quick || !c.browser)
  .filter((c, _, all) => !only.length || only.some(word => all.some(o => o.name === word) ? c.name === word : c.name.includes(word)));      // a whole name is that one only

// --changed: which checks speak of what is different? By the names of the functions and constants that were touched, the files, and the checks themselves. A name that every third check knows (camera, scene) says nothing.
function changed() {
  const git = (...a) => require('child_process').execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }), given = option('changed'), base = given && !given.startsWith('--') ? given : git('merge-base', 'HEAD', 'origin/main').trim();
  const names = new Set(), files = new Set([...git('diff', '--name-only', base).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')].filter(Boolean)), code = f => /\.js$/.test(f) && !/three\.min|socket\.io|^tools\//.test(f);
  // what a changed line stands in: a function, a constant, or what the server does when it is told something (socket.on). Some checks cut just that piece out of the file and run it by itself
  const lines = new Map(), within = (f, n) => { if (!lines.has(f)) lines.set(f, fs.existsSync(path.join(ROOT, f)) ? fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n') : []); for (let l = lines.get(f), i = Math.min(n, l.length) - 1; i >= 0; i--) { const m = l[i].match(/^(?: {0,4}socket\.on\('(\w+)'|(?:async )?function ([\w$]+)|(?:const|let|var) ([\w$]+) = )/); if (m) return m[1] || m[2] || m[3]; } return ''; };
  const touched = [...files].filter(code), add = n => { if (n && n.length > 3) names.add(n); }; let file = '';
  for (const line of touched.length ? git('diff', '-U0', base, '--', ...touched).split('\n') : []) { if (line.startsWith('+++ ')) file = line.slice(6); else if (line.startsWith('@@')) add(within(file, Number(line.match(/\+(\d+)/)[1]))); else if (/^[-+][^-+]/.test(line)) add((line.match(/^[-+](?:async )?(?:function|const|let|var|class) ([\w$]+)/) || [])[1]); }
  for (const f of files) { if (code(f)) names.add(path.basename(f)); if (/^public\/[\w-]+\.js$/.test(f) && !fs.existsSync(path.join(ROOT, f))) names.delete(path.basename(f)); }
  const boot = text('verify-boot.js'), parts = boot.split(/\nif \(ok && process\.argv\.includes\('/).slice(1).reduce((m, s) => m.set(s.slice(0, s.indexOf("'")), (m.get(s.slice(0, s.indexOf("'"))) || '') + s), new Map()), of = c => c.file !== 'verify-boot.js' ? text(c.file) : parts.get(c.args[0]) || '';
  const words = new Map(checks.map(c => [c, new Set(of(c).match(/[\w$.-]*[\w$]/g))])), said = [...names].filter(n => { const k = checks.filter(c => words.get(c).has(n)).length; return k && k <= checks.length / 9; });
  const list = checks.filter(c => c.name === 'boot' || files.has('tools/' + c.file) && c.file !== 'verify-boot.js' || said.some(n => words.get(c).has(n)));
  console.log(`${files.size} files are different from ${base.slice(0, 9)}: ${list.length} of ${checks.length} checks speak of that.`); return list;
}
if (process.argv.includes('--changed')) checks.splice(0, checks.length, ...changed());
if (process.argv.includes('--list')) { console.log(checks.map(c => c.name + (c.browser ? '  (browser)' : '')).join('\n')); process.exit(0); }

const freePort = () => new Promise((done, fail) => { const s = net.createServer().once('error', fail).listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); }); });
const wait = ms => new Promise(done => setTimeout(done, ms));

const running = new Set();
const stopAll = () => { for (const child of running) { try { process.kill(-child.pid, 'SIGKILL'); } catch {} } };
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(130));
process.on('exit', stopAll);
function start(args, env, heard) {                       // in a group of its own: a check that is stuck goes away together with its browser
  const child = spawn(process.execPath, args, { cwd: ROOT, env: { ...process.env, ...env }, detached: true });
  try { os.setPriority(child.pid, 12); } catch {}                                          // (its browser inherits that)
  running.add(child); child.on('close', () => running.delete(child));
  for (const stream of [child.stdout, child.stderr]) stream.on('data', heard);
  return child;
}

// One line that says why: the first that looks like a complaint, else the last one
function reason(said) {
  const lines = said.split('\n').map(l => l.trim()).filter(l => l && !/^at |^Scripts "build|^node:|^Node\.js|^\^|^[{}\]]/.test(l));
  return (lines.find(l => /Error\b|FAIL|✗|TOO SLOW/.test(l)) || lines.at(-1) || 'it said nothing').slice(0, 220);
}

function run(check, env) {
  return new Promise(done => {
    const from = Date.now(); let said = '';
    const child = start([path.join('tools', check.file), ...check.args], env, d => { said += d; if (only.length) process.stdout.write(d); });
    const late = setTimeout(() => { said = `TOO SLOW: stopped after ${LIMIT / 1000} s\n` + said; try { process.kill(-child.pid, 'SIGKILL'); } catch {} }, LIMIT);
    child.on('close', code => {
      clearTimeout(late);
      Object.assign(check, { ok: code === 0, tries: (check.tries || 0) + 1, seconds: (Date.now() - from) / 1000, why: code === 0 ? '' : reason(said) });
      console.log(`${check.ok ? '✓' : '✗'} ${check.name} (${check.seconds.toFixed(0)} s)${check.why ? '  ' + check.why : ''}`);
      done();
    });
  });
}
async function several(list, n, env) { const left = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (left.length) await run(left.shift(), env); })); }

(async () => {
  if (!checks.length) { console.log('No check has that in its name.'); process.exit(1); }
  const from = Date.now(), port = await freePort(), data = fs.mkdtempSync(path.join(os.tmpdir(), 'pvp-check-'));
  let heard = '', gone = false;
  const server = start(['server.js'], { PORT: String(port), DATA_DIR: data }, d => { heard = (heard + d).slice(-4000); });
  server.on('close', () => { gone = true; });
  const url = `http://localhost:${port}`;
  for (let i = 0; ; i++) {
    if (gone || i > 100) { console.log('The server did not start:\n' + heard); process.exit(1); }
    try { await fetch(url + '/'); break; } catch { await wait(200); }
  }
  const env = { PVP_TEST_URL: url + '/', PVP_URL: url }, slow = c => SLOW.findIndex(s => c.name.includes(s)) >>> 0;
  await several(checks.filter(c => !c.browser), jobs, env);
  await several(checks.filter(c => c.browser).sort((a, b) => slow(a) - slow(b)), jobs, env);
  const again = checks.filter(c => !c.ok);
  if (again.length && !only.length && !gone) { console.log('\nOnce more, one by one:'); await several(again, 1, env); }
  if (gone) console.log('✗ the server stopped on the way:\n' + heard);
  const bad = checks.filter(c => !c.ok), time = Math.round((Date.now() - from) / 1000);
  console.log(`\n${checks.length} checks, ${checks.length - bad.length} pass, ${Math.floor(time / 60)} min ${time % 60} s.` + (bad.length ? `\nNot: ${bad.map(c => c.name).join(', ')}` : ' All green.'));
  const second = checks.filter(c => c.ok && c.tries > 1);
  if (second.length) console.log('Only on the second try: ' + second.map(c => c.name).join(', '));
  const lost = gone; stopAll(); await wait(200); fs.rmSync(data, { recursive: true, force: true });      // (gone after that: it was sent away)
  process.exit(bad.length || lost ? 1 : 0);
})();
