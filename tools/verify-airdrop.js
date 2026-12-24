#!/usr/bin/env node
// Airdrops (public/airdrop.js) on a made-up piece of land with a sea, lava that creeps in, a cliff, a bunker and a tree: when they come, where they may lie, who opens them, what
// is in them, and that your own gun comes back. No browser: the page round it is a stand-in.
//   node tools/verify-airdrop.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const THREE = require('../public/three.min.js'), PUBLIC = path.join(__dirname, '..', 'public');

// ── the stand-in ──
const HALF = 200, BUNKER = { min: { x: 20, y: 0, z: 20 }, max: { x: 34, y: 5, z: 34 } };
const land = Object.assign((x, z) => x < -90 ? -3 : z > 120 ? (z - 120) * 1.5 : 0, { deep: x => x < -90, unsafe: (x, z, soon = 0) => x < -85 || z < -170 + soon * .5, trees: [] });
const element = () => ({ style: { setProperty() {} }, children: [], hidden: false, append(...more) { this.children.push(...more); }, setAttribute() {}, get lastChild() { return element(); }, set innerHTML(html) { this.children = [...html.matchAll(/<(p|span|i|svg)\b/g)].map(element); } });
const guns = ['ak20', 'pistol', 'minigun', 'm4a1_arena', 'rpg', 'grenade_launcher', 'storm_bloom'].map((id, i) => ({ id, name: id, mag: [30, 15, 180, 250, 1, 6, 99][i], reserve: 90 }));
const said = [], sounds = [], steps = {};
const page = {
  THREE, Math, performance: { now: () => page.clock * 1000 }, clock: 0, setTimeout: () => 0, console,
  I18N: { add() {}, t: (s, v = {}) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m) }, EVENT_SOUNDS: {}, paintedTexture: () => Object.assign(new THREE.Texture()), PVP_ICON: name => `<svg ${name}>`,
  scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), euler: new THREE.Euler(), document: { createElement: element, getElementById: element }, PVP_SPECKS: { add() {} },
  MAP_TERRAIN: { made_up: land }, MAP_BOT_BOUNDS: {}, activeMapName: 'made_up', getMapBoundsRect: () => ({ halfX: HALF, halfZ: HALF }), floorExistsAt: () => true, looseThings: () => [[-40, -40, 5]],
  wallsAt: (x, z) => Math.abs(x - 27) < 14 && Math.abs(z - 27) < 14 ? [BUNKER] : [], playerFeetY: () => page.camera.position.y - 1.7,
  match: null, countdownActive: false, isDead: false, spectatorState: null, pilotedVehicle: null, mpMatch: () => page.others, others: false, myId: 'me', players: { me: { hp: 120 } }, gameBots: [], shooting: false, lastShot: -1e9,
  WEAPONS: guns, weaponAmmo: guns.map(w => ({ ammo: w.mag, reserve: w.reserve })), selectedPrimaryIdx: 0, selectedSecondaryIdx: 1, selectedMeleeIdx: 0, selectedSupportIdx: 0, activeSlot: 'primary', remoteMeshes: {},
  takeSlot: slot => { page.activeSlot = slot; }, updateWeaponSelector() {}, displayWeaponName: w => w.name, matchMaxHp: () => 300, healMe: n => { page.players.me.hp = Math.min(300, page.players.me.hp + n); }, flashHitIndicator() {},
  showAnnouncement: text => { said.push(text); }, playSoundEvent: name => { sounds.push(name); }, shuffled: list => [...list], makeBotGuns() {}, whenLooks() {}, inMatch: () => 0, modelSeen() {}, armRemoteMesh() {},
  giveBot: (bot, weaponId) => Object.assign(bot, { weaponId, primaryId: weaponId, secondaryId: weaponId }), eachFrame: (name, step) => { steps[name] = step; },
};
page.window = page; vm.createContext(page);
for (const file of ['draw-less.js', 'airdrop.js']) vm.runInContext(fs.readFileSync(path.join(PUBLIC, file), 'utf8'), page, { filename: file });
const { PVP_AIRDROP } = page, now = () => PVP_AIRDROP.now(), run = (secs, each) => { for (let t = 0; t < secs; t += 1 / 30) { page.clock += 1 / 30; steps.airdrops(1 / 30); each?.(); } };
const you = (x, z) => page.camera.position.set(x, land(x, z) + 1.7, z), begin = () => { page.match = { type: 'br', roundActive: true, cfg: {} }; page.isDead = false; you(0, 0); run(.1); };
const bot = (id, x, z) => Object.assign({ id, x, z, hp: 90, maxHp: 300, dead: false, weaponId: 'ak20', primaryId: 'ak20', secondaryId: 'pistol' }, page.players[id] = { name: id, hp: 90 });

// ── when ──
begin(); run(21); assert.equal(now().crates.length, 0, 'nothing in the first seconds');
run(2); assert.equal(now().crates.length, 1, 'the first is announced 22 s after GO!, and leaves the plane at 25'); assert.equal(now().crates[0].name, 'gun', 'and it is a gun');
assert(said.includes('AIRDROP') && sounds.includes('plane_over'), 'you are told, and hear the plane');
run(12); assert(now().crates[0].landed, 'it is down within fifteen seconds'); assert.equal(now().crates[0].m.g.position.y, now().crates[0].y);
let most = 0; run(300, () => { most = Math.max(most, now().crates.filter(c => !c.opened).length); }); assert.equal(most, 2, 'never more than two at a time');
begin(); PVP_AIRDROP.send(); PVP_AIRDROP.send(); run(30); assert.equal(now().crates.length, 2, 'two lie there: the third waits');
page.others = true; begin(); run(60); assert.equal(now().crates.length, 0, 'none where other real players are in the match'); page.others = false;
page.match = { type: 'race', roundActive: true, cfg: {} }; run(60); assert.equal(now().crates.length, 0, 'and none in another mode');
assert(page.scene.children.every(o => !o.visible), 'what the last match left is put away');

// ── where: 400 of them, asked from everywhere ──
begin();
for (let i = 0; i < 400; i++) {
  const x = -80 + Math.random() * 260, z = -180 + Math.random() * 290; you(x, z); now().sent = Array(i % 12).fill('gun');
  const p = PVP_AIRDROP.pickSpot(), far = p && Math.hypot(p.x - x, p.z - z), at = p && `${p.x.toFixed()} ${p.z.toFixed()}`;
  assert(p, 'there is always room for one'); assert(far > 44 && far < 136, `${at}: not where you stand, and no journey (${far.toFixed()} m)`);
  assert(p.x > -85, `${at}: not in the sea`); assert(p.z > -133, `${at}: nor where the lava will be in a minute`); assert(p.z < 122, `${at}: not on the cliff`); assert(Math.abs(p.x) < HALF - 13 && Math.abs(p.z) < HALF - 13, `${at}: not at the edge`);
  assert(!(p.x > 18 && p.x < 36 && p.z > 18 && p.z < 36), `${at}: not on the roof`); assert(Math.hypot(p.x + 40, p.z + 40) > 6, `${at}: not in the tree`);
}

// ── you open it ──
const drop = name => { assert(PVP_AIRDROP.send(name)); return now().crates.at(-1); };
begin(); now().next = 1e9; let c = drop('gun'); you(c.x + 1, c.z); run(5); assert(!c.opened, 'not while it is in the air');
page.weaponAmmo[0] = { ammo: 7, reserve: 11 }; run(7.5); assert(c.opened, 'whoever stands there when it lands has it');
const held = guns[page.selectedPrimaryIdx].id, rounds = PVP_AIRDROP.GUNS[held], { ammo, reserve } = page.weaponAmmo[page.selectedPrimaryIdx];
assert(rounds && ammo + reserve === rounds && ammo <= guns[page.selectedPrimaryIdx].mag, `a gun with its rounds: ${held} ${ammo}/${reserve}`); assert.equal(page.match.broughtKit.primary, 0, 'and what you brought goes home with you');
page.activeSlot = 'secondary'; run(.1); page.activeSlot = 'primary'; run(.1); Object.assign(page.weaponAmmo[page.selectedPrimaryIdx], { ammo: 0, reserve: 0 }); page.activeSlot = 'secondary'; run(.5); assert.equal(page.activeSlot, 'primary', 'and in your hands, not the pistol'); assert.equal(page.selectedPrimaryIdx, 0, 'its last round gone: your own again'); assert.deepEqual({ ...page.weaponAmmo[0] }, { ammo: 7, reserve: 11 }, 'as you left it');
run(7); assert(!now().crates.includes(c), 'the open box does not stay'); assert(!c.m.g.visible && !c.m.smoke.visible);
c = drop('gun'); you(c.x, c.z); run(12); const first = page.selectedPrimaryIdx; c = drop('gun'); you(c.x, c.z); run(12); assert.notEqual(page.selectedPrimaryIdx, first, 'the next one brings another gun');
page.isDead = true; run(.1); assert.equal(page.selectedPrimaryIdx, 0, 'down: you come back with your own'); page.isDead = false;

c = drop('armour'); you(c.x, c.z); run(12); assert.equal(page.players.me.hp, 300, 'blue: full health'); assert.equal(now().armour, 300, 'and as much armour'); assert.equal(page.selectedPrimaryIdx, 0, 'and no gun');
assert(PVP_AIRDROP.absorb(250) && now().armour === 50, 'the armour takes the hits'); assert(PVP_AIRDROP.absorb(80), 'also the one that breaks it'); assert(!PVP_AIRDROP.absorb(10), 'and then no more');
c = drop('armour'); you(c.x, c.z); run(12); page.isDead = true; run(.1); assert.equal(now().armour, 0, 'it does not outlast you'); page.isDead = false;
c = drop('gold'); you(c.x, c.z); run(12); assert(now().armour === 300 && page.selectedPrimaryIdx !== 0, 'gold: both'); page.pilotedVehicle = {}; c = drop('gun'); you(c.x, c.z); run(12); assert(!c.opened, 'not from a car'); page.pilotedVehicle = null; run(.1); assert(c.opened, 'but as soon as you get out');

// ── a bot opens it ──
begin(); now().next = 1e9; c = drop('gun'); you(c.x + 100, c.z);
page.gameBots = [bot('near', c.x + 20, c.z), bot('far', c.x + 95, c.z), bot('driver', c.x + 10, c.z), ...[1, 2, 3, 4, 5].map(i => bot('b' + i, c.x + 30 + i, c.z))]; page.gameBots[2]._driving = true;
run(9); const going = page.gameBots.filter(b => b._errand).map(b => b.id); assert.deepEqual(going, ['near', 'b1', 'b2', 'b3', 'b4'], 'the nearest five set out, nobody at a wheel and nobody from far');
const near = page.gameBots[0]; Object.assign(near, { x: c.x + 2, z: c.z }); run(3.5); assert(!c.opened, 'one that got there needs a moment'); run(2.5); assert(c.opened, 'and then has it');
assert(near.weaponId === 'm4a1_arena' && near.hp === 300, 'a better gun, and it is well again'); assert(page.gameBots.every(b => !b._errand), 'the others go back to the fight'); assert(said.includes('near got the airdrop'));
near.dead = true; run(.1); assert.deepEqual([near.weaponId, near.primaryId, near.secondaryId], ['ak20', 'ak20', 'pistol'], 'its own gun when it comes back');

// ── what comes ──
const kinds = []; for (let i = 0; i < 300; i++) { begin(); const list = []; for (let k = 0; k < 9; k++) { PVP_AIRDROP.send(); list.push(now().crates.pop().name); } kinds.push(list); }
assert(kinds.every(l => l[0] === 'gun' && l.slice(0, 8).includes('gold') && l.includes('armour') && l[1] !== 'gold'), 'a gun first, some armour, and gold by the eighth');
assert(kinds.every(l => l.every((k, i) => i < 2 || k !== l[i - 1] || k !== l[i - 2])), 'never three alike in a row');
const golds = kinds.flat().filter(k => k === 'gold').length / kinds.flat().length; assert(golds > .08 && golds < .3, `gold stays rare: ${(golds * 100).toFixed()} in a hundred`);
console.log(`airdrops OK — 400 landing places, ${Object.keys(PVP_AIRDROP.GUNS).length} guns, gold ${(golds * 100).toFixed()} in a hundred`);
