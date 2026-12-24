#!/usr/bin/env node
// The numbers that both the page and the server know: what a hit does, how it falls off, what things cost, what an ability costs.
// They have to be the same ones.   node tools/verify-tables.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const problems = [], say = (what, id, ...rest) => { if (!away(id)) problems.push([what, id, ...rest].join('  ')); };

// ── the page: the whole game under the stubs of verify-boot.js ──
const boot = fs.readFileSync(path.join(__dirname, 'verify-boot.js'), 'utf8');
const head = boot.slice(boot.indexOf('\n'), boot.indexOf('\nif (ok && process.argv.includes('));
if (!vm.runInThisContext('(function (require, __dirname, process) {' + head + '\nreturn ok;\n})')(require, __dirname, { argv: [], env: process.env, exit: process.exit })) throw new Error('game.js did not boot: run node tools/verify-boot.js');
const page = vm.runInThisContext('({ WEAPONS, MELEE_ITEMS, SUPPORT_ITEMS, WEAPON_COSTS, WEAPON_FALLOFF, ABILITY_OPTIONS, FREE_WEAPONS, WEAPON_PRICE_MULT, CLIENT_WEAPON_DAMAGE, GAME_MODE_CONFIGS, ARCHIVED_ITEM_IDS, ADMIN_ITEM_IDS: typeof ADMIN_ITEM_IDS === "undefined" ? new Set() : ADMIN_ITEM_IDS })');

// ── the server: its tables, without starting it ──
const text = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
const between = (from, to) => { const i = text.indexOf(from), j = text.indexOf(to, i); if (i < 0 || j < 0) throw new Error('server.js has no ' + (i < 0 ? from : to)); return text.slice(i, j + to.length); };
const context = { require: name => require(name.startsWith('.') ? path.join(__dirname, '..', name) : name), console, process: { env: {} }, __dirname: path.join(__dirname, '..') };
const server = vm.runInNewContext([
  between('const WEAPON_COSTS = {', 'SHOP_CATALOG.rebalance(WEAPON_COSTS, FREE_WEAPONS);'), between('const ABILITY_COSTS = {', '\n};'),
  between('const WEAPON_HS_MULT = {', '};'), between('const WEAPON_DAMAGE = {', '\n};'), between('const DAMAGE_OVERRIDE_CAPS', '\n};'), between('const FALLOFF_POINTBLANK', '\n};'),
  between('const PLAYER_MAX_HP', ';'), between('const MODE_HP = {', '};'),
  '({ WEAPON_COSTS, FREE_WEAPONS, ABILITY_COSTS, WEAPON_DAMAGE, WEAPON_HS_MULT, WEAPON_FALLOFF, MODE_HP, PLAYER_MAX_HP })'].join('\n'), context);

const FINE = { railgun: 'the server allows for the charge, the page sends what it came to', lava: 'a map' };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// What nobody can get (put away, or only for an admin) has no row on the server, and needs none.
const away = id => { const w = [...page.WEAPONS, ...page.MELEE_ITEMS, ...page.SUPPORT_ITEMS].find(x => x.id === id); return !w || w.archived || w.adminItem || /^Admin/i.test(w.type || '') || page.ARCHIVED_ITEM_IDS.has(id) || page.ADMIN_ITEM_IDS.has(id); };
const compare = (what, ours, theirs, usual) => { for (const id of new Set([...Object.keys(ours), ...Object.keys(theirs)])) if (!same(ours[id] ?? usual, theirs[id] ?? usual)) say(what, id, 'page ' + JSON.stringify(ours[id]), 'server ' + JSON.stringify(theirs[id])); };

compare('price', page.WEAPON_COSTS, server.WEAPON_COSTS);
compare('ability price', Object.fromEntries(Object.values(page.ABILITY_OPTIONS).flat().map(a => [a.id, a.cost ?? a.price ?? 0])), server.ABILITY_COSTS, 0);
if (!same([...page.FREE_WEAPONS].sort(), [...server.FREE_WEAPONS].sort())) problems.push('the lists of free weapons differ');
// (the backrooms are played without the server, and the underworld's missions bring their own)
for (const [mode, cfg] of Object.entries(page.GAME_MODE_CONFIGS)) if ((cfg.playerHp || server.PLAYER_MAX_HP) !== (server.MODE_HP[mode] || server.PLAYER_MAX_HP)) problems.push(['your health', mode, 'page ' + cfg.playerHp, 'server ' + server.MODE_HP[mode]].join('  '));
const none = { near: 9999, far: 9999, min: 1 }, tidy = f => !f || f.min === 1 ? none : { near: f.near, far: f.far, min: f.min };
const ids = new Set([...Object.keys(server.WEAPON_DAMAGE).filter(id => server.WEAPON_DAMAGE[id] > 1), ...page.WEAPONS.filter(w => w.damage > 1).map(w => w.id)]);
compare('falloff', Object.fromEntries([...ids].map(id => [id, tidy(page.WEAPON_FALLOFF[id])])), Object.fromEntries([...ids].map(id => [id, tidy(server.WEAPON_FALLOFF[id])])));
for (const w of [...page.WEAPONS, ...page.MELEE_ITEMS]) {
  const theirs = server.WEAPON_DAMAGE[w.id];
  // a melee weapon the server has no row for is taken at the page's word, up to 84: enough for it
  const trusted = theirs == null && page.MELEE_ITEMS.includes(w) && w.damage <= 84;
  if (w.damage != null && theirs !== w.damage && !trusted && !(w.id in FINE)) say('damage', w.id, 'page ' + w.damage, 'server ' + theirs);
  if ((w.headshotMult ?? 2) !== (server.WEAPON_HS_MULT[w.id] ?? 2)) say('headshot', w.id, 'page ' + w.headshotMult, 'server ' + server.WEAPON_HS_MULT[w.id]);
}
// What the page takes off you when a bot hits you, until the server has said what it was. (The fire and gas of a map are told to the server as they are.)
for (const [id, n] of Object.entries(page.CLIENT_WEAPON_DAMAGE)) if (server.WEAPON_DAMAGE[id] != null && !(id in FINE) && server.WEAPON_DAMAGE[id] !== n) problems.push(['a bot hits you', id, 'page ' + n, 'server ' + server.WEAPON_DAMAGE[id]].join('  '));
for (const s of page.SUPPORT_ITEMS) if (s.damage > 10 && server.WEAPON_DAMAGE[s.id] !== s.damage) say('support damage', s.id, 'page ' + s.damage, 'server ' + server.WEAPON_DAMAGE[s.id]);

console.log('tables: ' + page.WEAPONS.length + ' guns, ' + page.MELEE_ITEMS.length + ' melee, ' + page.SUPPORT_ITEMS.length + ' support, ' + Object.keys(server.WEAPON_COSTS).length + ' prices, ' + Object.keys(server.ABILITY_COSTS).length + ' ability prices');
console.log(problems.length ? 'DIFFERENT (' + problems.length + '):\n' + problems.map(p => '  ' + p).join('\n') : 'the page and the server say the same');
process.exit(problems.length ? 1 : 0);
