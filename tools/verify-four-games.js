#!/usr/bin/env node
// One page, four games (public/which-game.js): each has its own address, name and tab, they share the arena's files, the arena's menu leads
// into the other three, and every game counts its own wins. Also: which files may be kept. Starts its own server on a spare port. ~4 s.
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..'), PORT = 4900 + Math.floor(Math.random() * 90), DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'pvp-four-')), URL = 'http://127.0.0.1:' + PORT, issues = [];
const is = (ok, what) => { if (!ok) issues.push(what); };
const read = file => fs.readFileSync(path.join(root, 'public', file), 'utf8');

// Which game an address means, as the page itself decides it.
function gameAt(pathname, search = '') {
  const html = { dataset: {} }, window = {}, location = { pathname, search }, box = { window, location, document: { documentElement: html }, URLSearchParams };
  vm.runInNewContext(read('which-game.js'), box); return [window.PVP_GAME, html.dataset.game, window.PVP_GAMES];
}
const GAMES = gameAt('/pvp/')[2], ids = Object.keys(GAMES);
is(ids.join() === 'arena,hill,zombies,party', 'the four games are ' + ids.join());
for (const [at, search, want] of [['/pvp/', '', 'arena'], ['/outblast/', '', 'arena'], ['/hill/', '', 'hill'], ['/zombies/', '', 'zombies'], ['/party/', '', 'party'], ['/arena/', '', null], ['/', '?game=hill', 'hill'], ['/', '', null], ['/pvp/', '?game=all', null], ['/pvp/', '?game=__proto__', null], ['/constructor/', '', null]]) {      // null: everything in one game
  const [id, mark = null] = gameAt(at, search); is(id === want && mark === want, `${at}${search} should be ${want}, it is ${id} / ${mark}`);
}
for (const id of ids) is(fs.existsSync(path.join(root, 'public', `start-${id}.webp`)), `the first screen of ${id} has no picture`);

// The arena has everything in its menu, the other three have their own part of it, and a mode counts for the game it belongs to (game-sets.js).
function setsAt(game) {
  const box = { window: { PVP_GAME: game, PVP_GAMES: GAMES }, document: { baseURI: URL + '/pvp/', getElementById: () => null }, URL: globalThis.URL }; vm.runInNewContext(read('game-sets.js'), box); return box.window.PVP_SETS;
}
const menu = setsAt('arena'), listed = menu.groups.flatMap(g => g.modes);
is(menu.groups.length === 5 && setsAt(null).groups.length === 5, 'the menu of the arena has ' + menu.groups.map(g => g.id)); is(menu.arena === '/outblast/', 'the way to the arena is ' + menu.arena);
is(listed.length === new Set(listed).size && listed.length === Object.keys(menu.modes).length, 'modes that are in no group, or in two: ' + Object.keys(menu.modes).filter(id => listed.filter(x => x === id).length !== 1));
for (const g of menu.groups) is(g.name && g.about && g.modes.includes(g.quick.mode) && (!g.quick.first || g.modes.includes(g.quick.first)), `PLAY of ${g.id} starts something of another group`);
for (const game of ids.slice(1)) { const own = setsAt(game).groups; is(own.length === 1 && own[0].game === game, `/${game}/ has the groups ${own.map(g => g.id)}`); is(own[0].modes.every(id => menu.gameOf(id) === game), `the modes of ${game} count for another game`); }
is(menu.gameOf('5v5') === 'arena' && menu.gameOf('range') === 'arena' && menu.gameOf(null) === 'arena', 'a match of the arena counts for another game');
const pictures = [...read('index.html').match(/<nav id="start-menu"[\s\S]*?<\/nav>/)[0].matchAll(/data-want="modes:(\w+)" data-group="(\w+)"><b>([^<]+)</g)];
is(JSON.stringify(pictures.map(m => [m[1], m[2], m[3]])) === JSON.stringify(menu.groups.map(g => [g.id, g.id, g.name])), 'the pictures of the first screen are not the menu: ' + pictures.map(m => m[1] + ' ' + m[3]));
is(fs.existsSync(path.join(root, 'public', 'menu.webp')), 'the menu has no pictures');

const server = spawn(process.execPath, [path.join(root, 'server.js')], { env: { ...process.env, PORT: String(PORT), DATA_DIR: DATA }, stdio: 'ignore' });
const post = (p, body) => fetch(URL + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async r => ({ status: r.status, body: await r.json().catch(() => ({})) }));
(async () => {
  for (let i = 0; i < 60; i++) { if (await fetch(URL + '/health').then(() => true, () => false)) break; await new Promise(r => setTimeout(r, 150)); }
  const head = html => ({ title: html.match(/<title>([^<]*)/)?.[1], canonical: html.match(/rel="canonical" href="([^"]*)/)?.[1], base: html.match(/<base href="([^"]*)/)?.[1], og: html.match(/property="og:title" content="([^"]*)/)?.[1] });
  const pages = {}; for (const id of ids) pages[id] = head(await fetch(URL + (id === 'arena' ? '/' : `/${id}/`)).then(r => r.text()));
  for (const id of ids) {
    const p = pages[id]; is(p.title && p.og, `${id} has no name in its tab or its shared link`);
    is(p.canonical === `https://sushigamelab.com/${GAMES[id].at || GAMES[id].slug}/`, `${id} says its address is ${p.canonical}`);
    is(id === 'arena' ? !p.base : p.base === '/pvp/', `${id} takes its files from ${p.base || 'its own folder'}`);
  }
  is(new Set(ids.map(id => pages[id].title)).size === ids.length, 'two games have the same name in the tab');
  const named = head(await fetch(URL + '/outblast/').then(r => r.text())); is(named.base === '/pvp/' && named.title === pages.arena.title && named.canonical === pages.arena.canonical, 'the arena at its own address is not the arena: ' + JSON.stringify(named));

  // What is asked for by today's version may be kept for good; everything else is asked about each time (keep() in server.js).
  const page = await fetch(URL + '/').then(r => r.text()), files = [...page.matchAll(/(?:src|href)="([^":]+\.(?:js|css))(\?v=[\w-]+)?"/g)], kept = async where => (await fetch(URL + '/' + where)).headers.get('cache-control');
  is(files.length > 60 && files.every(f => f[2]), 'files without a version: ' + files.filter(f => !f[2]).map(f => f[1]));
  for (const [, file, v] of files) is(/immutable/.test(await kept(file + v)), `${file} is asked about each time`);
  for (const where of ['', 'index.html', 'game.js', 'game.js?v=tomorrow', 'three.min.js', 'three.min.js?v=1', 'match.css?v=1']) is(await kept(where) === 'no-cache', `/${where} would be kept: ${await kept(where)}`);
  is(/max-age=14400/.test(await kept('start-arena.webp')), 'pictures are asked about each time');
  // Whoever reads Chinese waits for these before anything can be shown: asked for at the top of the page, and nothing is put in a queue (index.html says why).
  const words = /const WORDS = \[([^\]]*)\]/.exec(read('i18n.js'))[1].match(/[\w-]+\.js/g); is(words.length > 2 && words.every(w => page.includes(`'${w}'`)), 'the Chinese words are not asked for first: ' + words);
  is(!/fetchpriority="low"/.test(page), 'files are put behind the others again');

  // Wins are counted for each game and each browser; an older page that knows nothing of the four games takes nothing away.
  const me = { username: 'FourGames', password: 'a-fine-password-1' }; is((await post('/auth/register', me)).status === 200, 'no account for the test');
  const [desk, phone] = ['a', 'b'].map(c => c.repeat(32)), save = (device, record) => post('/profile/career', { ...me, device, record: { since: 1, weapons: {}, ...record } }).then(r => (is(r.status === 200, 'a record was refused: ' + r.status), r.body.others));
  await save(desk, { wins: 9, hillWins: 4, zombiesWins: 2, partyWins: 1, kills: 50 });
  let others = await save(phone, { wins: 3, hillWins: 1 });
  is(others?.wins === 9 && others.hillWins === 4 && others.zombiesWins === 2 && others.partyWins === 1, 'the phone does not see what was won at the desk: ' + JSON.stringify(others));
  await save(desk, { wins: 10, kills: 51 });
  others = await save(phone, { wins: 3, hillWins: 1 });
  is(others?.wins === 10 && others.hillWins === 4 && others.partyWins === 1, 'an older page took wins away: ' + JSON.stringify(others));
  others = await save(desk, { wins: 'x', hillWins: -5, partyWins: Infinity }); is(others?.wins === 3 && others.hillWins === 1 && others.partyWins === 0, 'nonsense was counted: ' + JSON.stringify(others));
})().catch(e => issues.push(e.message)).finally(() => {
  server.kill(); fs.rmSync(DATA, { recursive: true, force: true });
  console.log(issues.length ? 'FOUR GAMES FAILED\n  ' + issues.join('\n  ') : 'four games OK — addresses, names, shared files that may be kept, and wins of their own'); process.exit(issues.length ? 1 : 0);
});
