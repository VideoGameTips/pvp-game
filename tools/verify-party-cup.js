#!/usr/bin/env node
// The Party Cup counts right: the points, the table, five different games, one win a cup; and it lets go when somebody leaves. No browser, under a second.
const fs = require('fs'), path = require('path'), vm = require('vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', 'public', file), 'utf8');
const bad = [], is = (ok, what) => { if (!ok) bad.push(what); };

const page = { MUSIC_TRACKS: {}, I18N: { t: s => s, add: table => { page.words = table; } }, shuffled: list => [...list].sort(() => Math.random() - .5), document: { getElementById: () => null }, console };
page.window = page; vm.createContext(page); vm.runInContext(read('party-cup-zh.js'), page); vm.runInContext(read('party-cup.js'), page);
const { countGame, table, deal } = page.PVP_CUP;

// one game
const who = (name, count, falls, me) => ({ name, count, falls, me, total: 0, firsts: 0, place: 0, got: 0 });
const people = [who('you', 3, 2, true), who('a', 5, 9), who('b', 3, 1), who('c', 0, 4), who('d', 3, 2), who('e', 0, 0)];
is(countGame(people).map(p => p.name).join() === 'a,b,you,d,e,c', 'the order of a game: most first, then fewer falls, then you');
is(people.map(p => p.got).join() === '3,6,4,0,2,1', 'the points of a game are not 6 4 3 2 1 0');
// the table: as many points → who won more games, then who did better in the last one
for (const p of people) p.count = p.name === 'c' ? 9 : 0, p.falls = 0;
countGame(people);
is(people.reduce((sum, p) => sum + p.total, 0) === 32, 'two games do not give out 32 points');
is(table([{ total: 9, firsts: 0, place: 0, n: 1 }, { total: 9, firsts: 1, place: 5, n: 2 }, { total: 12, firsts: 0, place: 3, n: 3 }, { total: 9, firsts: 0, place: 2, n: 4 }]).map(p => p.n).join() === '3,2,1,4', 'the table is in the wrong order');

// what is played, and where
const PARTY = [...read('party-modes.js').matchAll(/^MODE_RULES\.(\w+)/gm)].map(m => m[1]);
is(PARTY.length > 3, 'no rules found in party-modes.js');
const modes = ['piefight', 'roulette', 'rocket_rumble', 'sniper_only', 'oitc', 'gungame'];
for (let n = 0; n < 200; n++) {
  const games = deal(modes, ['m1', 'm2', 'm3'], 'm2'), ids = games.map(x => x.mode);
  if (ids.length !== 5 || ids[0] !== 'piefight' || games[0].map !== 'm2' || new Set(ids).size !== 5 || games.some((x, i) => i && x.map === games[i - 1].map)) { is(false, 'a cup of the wrong games or the same map twice in a row: ' + JSON.stringify(games)); break; }
}

// the places where the rest of the game knows of it
const hook = (file, text, what) => is(read(file).includes(text), `${file}: ${what}`);
hook('game/match.js', 'if (match.cfg.cup) { window.PVP_CUP.gameOver(); return; }', 'a game of the cup ends in the ordinary results (and is paid for by itself)');
hook('game/match.js', "if (match.cfg.cup) endMatch(null, ''); else rules.timeUp?.()", 'a draw in the cup goes into a tiebreaker');
hook('game/start.js', 'window.PVP_CUP?.left();', 'the cup goes on after somebody left');
hook('sushi-login.js', 'if (m.cfg.cup?.n) return;', 'the rankings hear of every game of a cup, not of the cup');
const cup = read('party-cup.js');
is(cup.split('awardMatchCredits(').length === 2 && cup.split('contractsOnMatchEnd(').length === 2, 'a cup is paid for more than once');
// every sentence it says has its Chinese
for (const [, words] of cup.matchAll(/\bt\('([^']+)'/g)) is(words in page.words || words === 'You', 'no Chinese for: ' + words);

if (bad.length) { console.error('✗ ' + bad.join('\n✗ ')); process.exit(1); }
console.log('party cup OK: points, table, games, one win a cup');
