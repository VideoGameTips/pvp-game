// ══════════════════════════════════════════════════════════════════════════
// ONE OF THREE. A floor of the tower is done, everything stops, and you take one of three cards (tower-perk-cards.js draws them): your bullets burn, a
// head bursts, a little helper flies with you. Most can be taken again and grow. Nothing is kept: every climb begins with none, and every climb is
// another one. What they do goes through the rules of the mode (PERK_RULES, spread into its row of MODE_RULES), so no other mode ever feels them.
// The dead get tougher with every card you could have taken: perkTough (towerStats in mode-zombies.js).
// ══════════════════════════════════════════════════════════════════════════
// rare: 0 white, 1 blue, 2 gold.   by: what it is worth the first, second, third time you take it ({n} in the sentence).   goes: what it does more with.
const PERKS = [
  { id: 'sharp',   rare: 0, by: [15, 30, 45],   name: 'Sharp Rounds',    say: 'All you hit with hurts {n}% more' },
  { id: 'hands',   rare: 0, by: [20, 35, 50],   name: 'Quick Hands',     say: 'You reload {n}% faster' },
  { id: 'feet',    rare: 0, by: [8, 16, 24],    name: 'Light Feet',      say: 'You run {n}% faster' },
  { id: 'coat',    rare: 0, by: [12, 24, 36],   name: 'Thick Coat',      say: 'Claws hurt you {n}% less' },
  { id: 'arms',    rare: 0, by: [60, 120, 200], name: 'Strong Arms',     say: 'Fists and blades hit {n}% harder' },
  { id: 'rest',    rare: 0, by: [25, 50, 75],   name: 'Good Rest',       say: 'A cleared floor gives you {n} more health' },
  { id: 'trigger', rare: 1, by: [12, 24, 36],   name: 'Fast Trigger',    say: 'You shoot and swing {n}% faster' },
  { id: 'pierce',  rare: 1, by: [1, 2, 3],      name: 'Right Through',   say: 'Bullets fly on and hit {n} more behind' },
  { id: 'fire',    rare: 1, by: [30, 60, 90],   name: 'Fire Rounds',     say: 'What you hit burns: {n} damage in 3 seconds', goes: ['blast', 'drone', 'pierce'] },
  { id: 'frost',   rare: 1, by: [1, 2, 3],      name: 'Frost Rounds',    say: 'What you hit is slow for {n} s', goes: ['bolt', 'drone', 'pierce'] },
  { id: 'blast',   rare: 1, by: [50, 90, 130],  name: 'Bursting Heads',  say: 'A headshot kill bursts: {n} damage all around', goes: ['fire'] },
  { id: 'drink',   rare: 1, by: [20, 35, 50],   name: 'Second Wind',     say: 'Every 10 you beat give you {n} health' },
  { id: 'bubble',  rare: 1, by: [2, 4, 6],      name: 'Bubble',          say: 'On every new floor the first {n} claws do nothing' },
  { id: 'bolt',    rare: 2, by: [50, 90],       name: 'Lightning',       say: 'Every 3 s your hit jumps to 3 more: {n} damage each', goes: ['frost', 'fire'] },
  { id: 'drone',   rare: 2, by: [1, 2],         name: 'Little Helper',   say: 'Flies with you and shoots: {n} of them', goes: ['fire', 'frost'] },
  { id: 'last',    rare: 2, by: [1],            name: 'One More Chance', say: 'You would fall, but you stand up with half your health. Once' },
];
const PERK_FIRE_MS = 3000, PERK_BOLT_MS = 3000, PERK_BLAST_R = 3.6;
const perkById = id => PERKS.find(p => p.id === id);
let perkRun = null;                  // what you have taken on this climb, and the clocks of it; null in every other mode
let _perkStrike = '';                // which of them is hitting right now, so that it does not set itself off again

function perksBegin() {
  perksEnd();
  perkRun = { have: {}, order: [], offerAt: 0, offers: 0, soon: [], down: 0, ward: 0, warded: new Set(), safeUntil: 0, boltAt: 0, helpers: [] };
}
function perksEnd() {
  if (!perkRun) return;
  perkCardsShut();
  for (const h of perkRun.helpers) { scene.remove(h.body); disposeBody(h.body); }
  perkRun = null; perkListDraw();
}
const perkHas = id => perkRun?.have[id] || 0;
const perkWorth = id => perkHas(id) ? perkById(id).by[perkHas(id) - 1] : 0;

// ── what they change, asked for by the game where it happens ──
const PERK_RULES = {
  power: () => (1 + perkWorth('sharp') / 100) * (activeSlot === 'melee' && !_perkStrike ? 1 + perkWorth('arms') / 100 : 1),      // what a hit of yours does
  tempo: () => 1 / (1 + perkWorth('trigger') / 100),                         // the time between two shots or two swings
  reloads: () => 1 / (1 + perkWorth('hands') / 100),                         // the time of a reload
  pace: () => 1 + perkWorth('feet') / 100,                                   // how fast you run
  softer: () => 1 - perkWorth('coat') / 100,                                 // what is left of a claw (the server is told the same share)
  wards: () => perkWards(),                                                  // true: this claw does nothing at all
  hit: (weaponId, dealt, head, id) => perkOnHit(dealt, head, id),
};
function perkWards() {
  const run = perkRun, me = players[myId]; if (!run || !me || isDead) return false;
  if (Date.now() < run.safeUntil) return true;
  if (run.ward > 0) {
    run.ward--; perkListDraw(); flashHitIndicator('guard');
    playSoundEvent('hitmarker', { volume: 0.7, minGap: 0, tier: 'blue' });
    return true;
  }
  const claw = Math.max(1, Math.round(getClientWeaponDamage('zombie_claw') * PERK_RULES.softer()));
  if (!perkHas('last') || run.usedLast || me.hp > claw) return false;
  run.usedLast = true; run.safeUntil = Date.now() + 2000;
  healMe(Math.round(matchMaxHp() / 2) - me.hp);
  for (const b of perkNear(camera.position, 7)) { b._windup = 0; b._rootUntil = Date.now() + 1600; const dx = b.x - camera.position.x, dz = b.z - camera.position.z, d = Math.hypot(dx, dz) || 1; b.kbVX = dx / d * 16; b.kbVZ = dz / d * 16; }
  spawnAbilityAOEFX(camera.position.clone().setY(playerFeetY() + 0.2), 6, 0xffd16b); flashScreen('rgba(255,209,107,.35)', 420);
  showAnnouncement('ONE MORE CHANCE', 'Back on your feet', '#ffd16b', 2200); playSoundEvent('hitmarker', { volume: 1, minGap: 0, tier: 'orange' });
  perkListDraw();
  return true;
}
// The living dead near a place, nearest first.
function perkNear(at, r, but) {
  const y = (at.y ?? 0), far = b => Math.hypot(b.x - at.x, b.z - at.z);
  return gameBots.filter(b => b.zombie && !b.dead && b !== but && Math.abs((b.y || 0) + 1 - y) < 3 && far(b) < r).sort((a, b) => far(a) - far(b));
}
const perkChest = b => new THREE.Vector3(b.x, (b.y || 0) + 1.1, b.z);
// One of them hurts one of the dead. It goes the way every hit of yours goes, so both sides count the same health, and the kill is yours.
let _perkShots = 0;
function perkStrikes(kind, bot, damage, weaponId) {
  if (bot.dead || resolveBot(bot.id) !== bot) return;
  _perkStrike = kind;
  try { emitHit(bot.id, `perk_${myId}_${++_perkShots}`, weaponId, perkChest(bot), false, { damageOverride: damage, periodic: true }); } finally { _perkStrike = ''; }
}
function perkOnHit(dealt, head, id) {
  const run = perkRun, bot = run && resolveBot(id); if (!bot?.zombie || dealt <= 0) return;
  bot._headed = head && !_perkStrike;                                         // (asked for when it falls: perksKill)
  if (_perkStrike === 'burn') return;
  const now = Date.now();
  if (perkHas('fire')) { bot._burnNext = now < (bot._burnUntil || 0) ? bot._burnNext : now + 500; bot._burnUntil = now + PERK_FIRE_MS + 20; }
  if (perkHas('frost')) { bot._chillUntil = Math.max(bot._chillUntil || 0, now + perkWorth('frost') * 1000); PVP_SPECKS.add('puff', { at: perkChest(bot), size: 0.55, color: 0xa8e6ff, alpha: 0.5, life: 0.35, grow: 1.5, glow: true }); }
  if (_perkStrike) return;
  if (perkHas('pierce') && activeSlot !== 'melee') {                          // whoever stands behind, in the line of the shot
    const from = camera.position, dx = bot.x - from.x, dz = bot.z - from.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    const behind = perkNear(perkChest(bot), 14, bot).filter(b => { const x = b.x - bot.x, z = b.z - bot.z; return x * ux + z * uz > 0.2 && Math.abs(x * uz - z * ux) < 0.95; }).slice(0, perkWorth('pierce'));
    for (const b of behind) run.soon.push(() => { perkStreak(perkChest(bot), perkChest(b), 0xfff0b0); perkStrikes('pierce', b, dealt * 0.7, 'ak20'); });
  }
  if (perkHas('bolt') && now >= run.boltAt) {
    const near = perkNear(perkChest(bot), 11, bot).slice(0, 3);
    if (near.length) {
      run.boltAt = now + PERK_BOLT_MS; playSoundEvent('laser', { volume: 0.5, minGap: 100 });
      let from = perkChest(bot);
      for (const b of near) { const a = from, to = perkChest(b); from = to; run.soon.push(() => { perkZap(a, to); perkStrikes('bolt', b, perkWorth('bolt'), 'ak20'); }); }
    }
  }
}
// One of the dead has fallen to you.
function perksKill(bot) {
  const run = perkRun; if (!run) return;
  run.down++;
  if (perkHas('drink') && run.down % 10 === 0) { healMe(perkWorth('drink')); flashScreen('rgba(120,255,170,.16)', 260); }
  if (perkHas('blast') && bot._headed) {
    const at = perkChest(bot).setY((bot.y || 0) + 1.5), damage = perkWorth('blast');
    run.soon.push(() => {
      playSoundEvent('explosion', { position: at, remote: true, volume: 0.55, minGap: 90 });
      spawnAbilityAOEFX(at, PERK_BLAST_R * 0.8, 0xff7a2a);
      for (let i = 0; i < 9; i++) PVP_SPECKS.add('puff', { at, v: { x: (Math.random() - .5) * 9, y: Math.random() * 5, z: (Math.random() - .5) * 9 }, size: .4, color: i % 3 ? 0xff7a2a : 0xffe08a, alpha: .9, life: .4, grow: 2, glow: true });
      for (const b of perkNear(at, PERK_BLAST_R)) perkStrikes('blast', b, damage, 'frag');
    });
  }
}
// A new floor: the bubble is whole again (once a floor: going down and up again gives nothing).
function perksFloor(key) {
  const run = perkRun; if (!run || run.warded.has(key)) return;
  run.warded.add(key); run.ward = perkWorth('bubble'); perkListDraw();
}

// ── every frame (not while the tower waits) ──
function perksTick(dt, now) {
  const run = perkRun; if (!run) return;
  for (const go of run.soon.splice(0)) go();
  for (const b of gameBots) {
    if (!b._burnUntil || b.dead) continue;
    if (now > b._burnUntil) { b._burnUntil = 0; continue; }
    if (Math.random() < dt * 16) PVP_SPECKS.add('puff', { at: { x: b.x + (Math.random() - .5) * .5, y: (b.y || 0) + .5 + Math.random() * 1.1, z: b.z + (Math.random() - .5) * .5 }, v: { x: 0, y: 1.6, z: 0 }, size: .2, color: Math.random() < .5 ? 0xff7a1a : 0xffc24a, alpha: .85, life: .4, grow: .3, glow: true });
    if (now >= b._burnNext) { b._burnNext += 500; perkStrikes('burn', b, perkWorth('fire') / 6, 'molotov_fire'); }
  }
  perkHelpers(dt, now);
  if (run.offerAt && now >= run.offerAt && !isDead && !match.over && !window._mapLadder && isPlayerGrounded()) { run.offerAt = 0; run.offers++; perkCardsShow(perkDeal()); }
}
function perkStreak(a, b, color) {
  const v = b.clone().sub(a), far = v.length() || 1; v.multiplyScalar(70 / far);
  PVP_SPECKS.add('chip', { at: a, v, size: 0.035, color, life: Math.max(.04, far / 70), streak: 0.03, glow: true, hold: .9 });
}
function perkZap(a, b) {
  let from = a.clone();
  for (let i = 1; i <= 5; i++) {
    const to = a.clone().lerp(b, i / 5); if (i < 5) to.add(new THREE.Vector3((Math.random() - .5) * .8, (Math.random() - .5) * .8, (Math.random() - .5) * .8));
    for (let k = 0; k < 4; k++) PVP_SPECKS.add('puff', { at: from.clone().lerp(to, k / 4), size: .13, color: k % 2 ? 0xffffff : 0x7fd0ff, alpha: 1, life: .22, grow: .5, glow: true, hold: .4 });
    from = to;
  }
  PVP_SPECKS.add('puff', { at: b, size: .7, color: 0x7fd0ff, alpha: .7, life: .2, grow: 1.4, glow: true });
}
// The little helpers: one at each shoulder, each shoots the nearest of the dead it can see.
function perkHelpers(dt, now) {
  const run = perkRun, many = perkWorth('drone');
  while (run.helpers.length < many) {
    const body = new THREE.Group(), shell = new THREE.Mesh(new THREE.OctahedronGeometry(.13, 1), new THREE.MeshLambertMaterial({ color: 0xf2f4f8, emissive: 0x39424f }));
    const eye = new THREE.Mesh(new THREE.TorusGeometry(.17, .022, 5, 18), new THREE.MeshBasicMaterial({ color: 0xffd16b })); eye.rotation.x = Math.PI / 2; shell.scale.y = .7;
    body.add(shell, eye); body.traverse(o => { o.raycast = () => {}; }); body.position.copy(camera.position); scene.add(body);
    run.helpers.push({ body, side: run.helpers.length ? -1 : 1, next: now + 600 });
  }
  for (const h of run.helpers) {
    const s = Math.sin(euler.y), c = Math.cos(euler.y), to = _perkTo.set(camera.position.x - s * 1.7 + c * h.side * 1.25, camera.position.y + .42 + Math.sin(now / 380 + h.side) * .06, camera.position.z - c * 1.7 - s * h.side * 1.25);
    h.body.position.lerp(to, Math.min(1, dt * 9)); h.body.rotation.y += dt * 3; h.body.visible = !isDead;
    if (isDead || now < h.next) continue;
    const p = h.body.position, foe = perkNear(camera.position, 22).find(b => now > b.risen && hasLineOfSight(camera.position.x, camera.position.z, b.x, b.z, camera.position.y, (b.y || 0) + 1.1));
    h.next = now + (foe ? 1100 : 250);
    if (!foe) continue;
    perkStreak(p.clone(), perkChest(foe), 0xffd16b); playSoundEvent('laser', { volume: 0.22, pitch: 1.5, minGap: 60 });
    perkStrikes('drone', foe, 26, 'ak20');
  }
}
const _perkTo = new THREE.Vector3();

// ── which three ──
// After the lobby and the first floor, then after every second one: a dozen or so on the way up.
const perkFloor = fl => fl === 0 || fl % 2 === 1;
const perkOffersBy = fl => fl <= 0 ? 0 : 1 + (fl >> 1);                       // how many you have been offered before you stand on this floor
// What the dead of a floor get for it: more health, more of them, and quicker feet.
function perkTough(fl) { const n = perkRun ? perkOffersBy(fl) : 0; return { hp: 1 + n * 0.11, more: 1 + n * 0.04, speed: 1 + n * 0.015 }; }
function perksOffer() { if (perkRun) perkRun.offerAt = Date.now() + 900; }
const perkShows = p => ['fire', 'frost', 'pierce', 'blast'].includes(p.id);
function perkDeal() {
  const run = perkRun, open = PERKS.filter(p => perkHas(p.id) < p.by.length), deal = [];
  const weigh = p => [60, 34 + run.offers * 1.5, run.offers < 2 ? 3 : 8 + run.offers * 1.5][p.rare] / PERKS.filter(q => q.rare === p.rare).length
    * (perkHas(p.id) ? 1.5 : 1) * (p.goes?.some(perkHas) ? 1.6 : 1);          // (what you have, and what goes with it, comes a little sooner: that is how a set gets built)
  while (deal.length < 3 && open.length) {
    // never three white ones; and on the first table lies something you see at once
    const from = deal.length < 2 ? open : run.offers < 2 && !deal.some(perkShows) ? open.filter(perkShows) : !deal.some(p => p.rare) && open.some(p => p.rare) ? open.filter(p => p.rare) : open;
    let r = Math.random() * from.reduce((n, p) => n + weigh(p), 0);
    const p = from.find(q => (r -= weigh(q)) <= 0) || from[0];
    deal.push(p); open.splice(open.indexOf(p), 1);
  }
  return deal.sort(() => Math.random() - .5);
}
function perkTake(p) {
  const run = perkRun; if (!run || !p) return;
  run.have[p.id] = perkHas(p.id) + 1;
  if (!run.order.includes(p.id)) run.order.push(p.id);
  if (p.id === 'bubble') run.ward += 2;
  showAnnouncement(p.name, I18N.t(p.say, { n: perkWorth(p.id) }), ['#ffffff', '#7cc4ff', '#ffd16b'][p.rare], 2000);
  playSoundEvent('hitmarker', { volume: 0.9, minGap: 0, tier: p.rare === 2 ? 'orange' : 'blue' });
  perkListDraw();
}
