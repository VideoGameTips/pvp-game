#!/usr/bin/env node
// The three cards of Zombie Tower (public/tower-perks.js, tower-perk-cards.js): what is dealt, what each of them does, that health only ever changes the way
// both sides hear of, and that every word and every sign is there. No browser.
//   node tools/verify-tower-perks.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'public', f), 'utf8');
const rules = read('tower-perks.js'), cards = read('tower-perk-cards.js'), tower = read('mode-zombies.js'), game = require('../game-source').join();
const code = s => s.replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
class V3 { constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); } clone() { return new V3(this.x, this.y, this.z); } setY(y) { this.y = y; return this; } sub() { return this; } add() { return this; } lerp() { return this; } length() { return 1; } multiplyScalar() { return this; } }
const hits = [], heals = [], zh = {}, no = () => {};
const w = { console, Math, Date, Set, setTimeout, window: { addEventListener: no, removeEventListener: no }, document: {}, myId: 'me', activeSlot: 'primary', isDead: false, gameBots: [], players: { me: { hp: 300 } }, match: { zombie: {} },
  camera: { position: new V3(0, 1.65, 0) }, euler: { y: 0 }, THREE: { Vector3: V3 }, PVP_SPECKS: { add: no }, I18N: { t: s => s, add: t => Object.assign(zh, t) },
  matchMaxHp: () => 300, getClientWeaponDamage: () => 30, resolveBot: id => w.gameBots.find(b => b.id === id), healMe(n) { heals.push(n); w.players.me.hp = Math.min(300, w.players.me.hp + n); }, playerFeetY: () => 0, isPlayerGrounded: () => false,
  emitHit(id, _, weapon, at, head, o) { const b = w.resolveBot(id); hits.push([id, o.damageOverride]); b.hp -= o.damageOverride; if (b.hp <= 0) b.dead = true; vm.runInContext('PERK_RULES', w).hit(weapon, o.damageOverride, head, id); },
  scene: { add: no, remove: no }, disposeBody: no, playSoundEvent: no, spawnAbilityAOEFX: no, flashScreen: no, flashHitIndicator: no, showAnnouncement: no, hasLineOfSight: () => true };
vm.createContext(w); vm.runInContext(rules + '\n' + cards + '\nperkListDraw = () => {}; perkHelpers = () => {};', w);
const run = s => vm.runInContext(s, w), plain = s => JSON.parse(run(`JSON.stringify(${s})`));

const all = plain('PERKS');
assert(all.length >= 14 && all.length <= 16, 'between 14 and 16 of them');
assert.equal(new Set(all.map(p => p.id)).size, all.length); assert.deepEqual([...new Set(all.map(p => p.rare))].sort(), [0, 1, 2]);
for (const p of all) {
  assert(p.by.every((n, i) => n > 0 && (!i || n > p.by[i - 1])), `${p.id}: taken again it has to give more`);
  assert(zh[p.name] && zh[p.say], `${p.id}: no Chinese`); assert(run(`PERK_SIGNS['${p.id}']`), `${p.id}: no sign`);
  assert.equal(p.say.includes('{n}'), zh[p.say].includes('{n}'), `${p.id}: the number is missing in one of the two languages`); assert(p.by.length < 2 || p.say.includes('{n}'), `${p.id}: does not say how much`);
  for (const id of p.goes || []) assert(all.some(q => q.id === id), `${p.id} goes with ${id}, which is not there`);
}
for (const [, key] of cards.matchAll(/I18N\.t\((?:touch \? )?'([^']+)'/g)) assert(zh[key], `no Chinese: ${key}`);

// nothing taken: nothing changes (and in a mode without cards perkRun is null)
const now = () => plain('[PERK_RULES.power(), PERK_RULES.tempo(), PERK_RULES.reloads(), PERK_RULES.pace(), PERK_RULES.softer(), PERK_RULES.wards()]');
assert.deepEqual(now(), [1, 1, 1, 1, 1, false]); run('perksBegin()'); assert.deepEqual(now(), [1, 1, 1, 1, 1, false]);

// a thousand climbs: three different ones, never one that is full, never three white ones
const seen = {};
for (let climb = 0; climb < 1000; climb++) {
  run('perksBegin()');
  for (let k = 0; k < 14; k++) {
    const deal = plain('(perkRun.offers++, _d = perkDeal())');
    assert.equal(new Set(deal.map(p => p.id)).size, 3); assert(deal.some(p => p.rare), 'three white ones'); 
    for (const p of deal) { assert((plain('perkRun.have')[p.id] || 0) < p.by.length, `${p.id} is full and was dealt again`); seen[p.id] = (seen[p.id] || 0) + 1; }
    run(`perkTake(perkById('${deal[climb % 3].id}'))`);
  }
}
for (const p of all) assert(seen[p.id] > 300, `${p.id} hardly ever comes (${seen[p.id]})`);

// everything taken: strong, but every number stays sane, and a claw always hurts
run('perksBegin(); for (const p of PERKS) for (const _ of p.by) perkTake(p); perkRun.ward = 0;');
const [power, tempo, reloads, pace, softer] = now().slice(0, 5);
assert(power <= 1.5 && tempo >= .7 && reloads >= .6 && pace <= 1.25 && softer >= .6 && softer < 1);
const crowd = () => { w.gameBots = [0, 1, 2, 3, 4].map(i => ({ id: 'z' + i, zombie: true, x: 0, y: 0, z: -4 - i, hp: 1000 })); hits.length = 0; };
crowd(); run("emitHit('z0', 'x', 'ak20', null, false, { damageOverride: 20 }); perksTick(.016, Date.now())");
assert.deepEqual(hits.filter(h => h[1] === 14).map(h => h[0]), ['z1', 'z2', 'z3'], 'the shot goes on to the three behind'); assert.equal(hits.filter(h => h[1] === 90).length, 3, 'lightning jumps to three');
assert(w.gameBots[0]._burnUntil && w.gameBots[0]._chillUntil, 'burns and is slow');
crowd(); w.gameBots[0].hp = 5; run("emitHit('z0', 'x', 'ak20', null, true, { damageOverride: 20 }); perksKill(gameBots[0]); perksTick(.016, Date.now())"); assert(hits.filter(h => h[1] === 130).length >= 2, 'a head bursts');
crowd(); run('perkRun.soon.length = 0'); w.gameBots[0]._burnUntil = Date.now() + 3000; w.gameBots[0]._burnNext = 0; run('perksTick(.016, Date.now())'); const until = w.gameBots[0]._burnUntil; assert.equal(hits[0][1], 15); assert.equal(w.gameBots[0]._burnUntil, until, 'a fire does not feed itself');
// the bubble: once a floor; the last chance: once, half your health
run("perkRun.ward = 0; perksFloor('climb3')"); for (let i = 0; i < 6; i++) assert.equal(run('PERK_RULES.wards()'), true); assert.equal(run('PERK_RULES.wards()'), false);
run("perksFloor('climb3')"); assert.equal(run('PERK_RULES.wards()'), false, 'down and up again gives no new bubble');
w.players.me.hp = 12; assert.equal(run('PERK_RULES.wards()'), true); assert.equal(w.players.me.hp, 150); run('perkRun.safeUntil = 0'); w.players.me.hp = 12; assert.equal(run('PERK_RULES.wards()'), false);
assert(heals.length > 0);

// health only goes through emitHit and healMe; the game asks for each of the rules; the tower waits while you choose
assert(!/\bhp\s*[-+]?=[^=]/.test(code(rules + cards)), 'health is written directly'); assert(!/requestAnimationFrame|setInterval/.test(code(rules + cards)));
for (const rule of ['power', 'tempo', 'reloads', 'pace', 'softer', 'wards', 'hit']) assert(game.includes(`modeRules().${rule}?.(`), `nobody asks for ${rule}`);
assert(/anyDialogOpen\(\) \|\| perkCardsOpen\(\)/.test(tower) && tower.includes('...PERK_RULES') && tower.includes('perksEnd()'));
console.log(`tower perks OK — ${all.length} of them, 14000 deals, what each does, and both languages`);
process.exit(0);
