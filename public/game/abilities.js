// ── Melee swing animation state ────────────────────────────────────────────
let meleeSwingT    = 1;       // 1 = idle/done, 0 = just started
let fistStrike = null;
// ⛽ The chainsaw runs on fuel and the tank is the weapon's limit: sawing costs a little per swing, Rev Up costs a lot --
// a burst to start it and a drain for as long as it runs. It is refilled when you respawn, and not before.
const CHAINSAW_FUEL_MAX = 120, CHAINSAW_SWING_FUEL = 1;
let chainsawFuel = CHAINSAW_FUEL_MAX, _chainsawDryAt = 0, _fuelHud = { last: -1, shown: null };
let meleeAbilityBuff = null; // { type, endTime?, usesLeft?, lastSpinHits? }
let slamState = null;        // { vel } — for sledge ground slam animation
// Throw Spear: five per life. Each one that lands stays (plantedSpears, below) and is solid. `spearThrown` is the spent state:
// true once the fifth has gone, and the spear can't be swung, thrown or shown again until the next life.
const SPEAR_THROWS = 5;
let spearsLeft = SPEAR_THROWS;
let spearThrown = false;
let axeThrown = null;        // Hatchet / Tomahawk: { idx, key, cd } while the one you threw is "in the air" (back in hand when its cooldown ends)
const plantedSpears = [];    // the ones that have landed: { id, ownerId, mesh, boxes } (up here because activateMap clears them while the page is still starting)
function spearSpent(item) { return spearThrown && (item?.baseId || item?.id) === 'spear'; }
let meleeSwingDur  = 400;     // ms for full swing arc
let meleeDeflectDir = 1;      // resting guard side; impacts add a randomized pose
let meleeDeflectPulseAt = 0;  // short extra twitch layered on the held deflect pose
let meleeDeflectKick = null;
let meleeSwingType = 'slash'; // 'slash' | 'slam' | 'thrust' | 'spin' | 'stab' | 'bash' | 'chop'
// How each melee is swung, and what the swing sounds like: a blade, something heavy, or a plain swish. (tools/verify-weapons.js: none may be missing)
const MELEE_SWINGS = {
  bat: ['slash', 'heavy'], cricket_bat: ['slash', 'heavy'], chain_hammer: ['slash', 'heavy'],
  sabre: ['slash', 'blade'], katana: ['slash', 'blade'], lightsabre: ['slash', 'blade'], vampire_blade: ['slash', 'blade'],
  machete: ['slash', 'blade'], phase_blade: ['slash', 'blade'], scythe: ['slash', 'blade'],
  frying_pan: ['slam', 'heavy'], sledge: ['slam', 'heavy'], titan_hammer: ['slam', 'heavy'], shovel: ['slam', 'heavy'],
  gravity_hammer: ['slam', 'heavy'],
  spear: ['thrust', 'blade'], bayonet: ['thrust', 'blade'], garrote: ['thrust', 'blade'],
  baguette: ['slash', 'generic'], golf_club: ['slash', 'generic'],
  knife: ['stab', 'blade'], karambit: ['stab', 'blade'], ots04: ['stab', 'blade'],
  chainsaw: ['spin', 'heavy'], nunchucks: ['spin', 'heavy'],
  riot_shield: ['bash', 'heavy'], pipe: ['bash', 'heavy'], wrench: ['bash', 'heavy'],
  screwdriver: ['spin', 'generic'], yoyo: ['spin', 'generic'], volt_whip: ['spin', 'generic'],
  crowbar: ['chop', 'heavy'], fire_axe: ['chop', 'heavy'], combat_axe: ['chop', 'heavy'],
  umbrella: ['bash', 'generic'], cane: ['bash', 'generic'], tennis_racket: ['bash', 'generic'],
  shock_baton: ['stab', 'heavy'],
  fists: ['punch', 'heavy'], brass_knuckles: ['punch', 'heavy'],
  hatchet: ['chop', 'blade'], meat_cleaver: ['chop', 'blade'], tomahawk: ['chop', 'blade'], trowel: ['chop', 'blade'],
  fire_poker: ['thrust', 'heavy'],
};
const MELEE_SWING_TYPES = MELEE_ITEMS.map(m => MELEE_SWINGS[m.id][0]);
const MELEE_SWING_SOUND = Object.fromEntries(Object.entries(MELEE_SWINGS).map(([id, how]) => [id, how[1]]));
const MELEE_SWING_EVENT = { blade: 'melee_blade', heavy: 'melee_heavy', generic: 'melee_swing' };

// ── Weapon ability system ──────────────────────────────────────────────────
const abilityCDs = {};           // weaponId → timestamp of last use
let abilityBuff = null;          // active stat-override buff
/* abilityBuff shape:
   { weaponId, endTime, spreadMult?, dmgMult?, rateMult?,
     shotsLeft?,           // for powershot/multishot (consumed per shot)
     weaponAbId?,          // override weapon ID sent to server for damage
     explodeOnHit?         // crossbow AOE
   }
*/
let pendingFanFire = null;       // { shots remaining, delay, weaponRef }
let forcedCycleShot = null;      // internal shot override for tap-fired burst-cycle weapons
const cycleBurstLocks = {};      // weaponId -> timestamp while a burst sequence is self-firing
let revealActive   = false;
let revealEndTime  = 0;
const burnZones    = [];          // { x, z, radius, dps, until, mesh, lastTick }
let adrenalineUntil = 0;          // timestamp player adrenaline buff expires
let nanoShieldUntil = 0;          // timestamp Nano Shield expires (heal-over-time)
const guardianDrones = [];        // {mesh, until, lastShot}
let gunslingerLockTargetId = null;
let gunslingerLockStartedAt = 0;
let gunslingerLocked = false;
const javelins = [];
const beeSwarms      = [];        // (deployables.js)
const orbitalMarkers = [];        // {mesh, x, z, fireAt, radius}
let playerFrostSlow = 100;        // 100 = full speed, 0 = frozen + dead. Frost Blaster reduces this on hit.
let playerRootedUntil = 0;        // timestamp: movement locked, shooting/look still allowed
let thornRootedUntil = 0;
function thornRooted() { return Date.now()<thornRootedUntil; }
let playerChillUntil = 0;         // Cyroclasm's slow: a timed 40% off that does NOT stack, only stays alive
let playerRootImmuneUntil = 0;    // after a Cyroclasm root, a short grace: it cannot be chained
const CHILL_MULT = 0.6, CHILL_MS = 1500;
function chillPlayer(ms = CHILL_MS) { if (!isDead) playerChillUntil = Date.now() + ms; }
function rootPlayer(ms) {
  const now = Date.now();
  if (now < playerRootImmuneUntil) return;                 // just came out of one: no second helping
  playerRootedUntil = Math.max(playerRootedUntil, now + ms);
  playerRootImmuneUntil = now + ms + 2000;
}
// Everything that was done to you, undone. A round, a respawn and a death all call this: you do not carry the
// last round's fire, slow, root or buffs into the next one.
function clearPlayerStatusEffects() {
  playerFrostSlow = 100; playerChillUntil = 0;
  playerRootedUntil = 0; playerRootImmuneUntil = 0; thornRootedUntil=0;
  adrenalineUntil = 0; nanoShieldUntil = 0;
  try { playerFireUntil = 0; _playerDot = null; playerWetUntil = 0; _flameFuel = FLAME_JET.fuelMs; } catch (e) {}   // declared further down the file
  try { cancelMedkitHeal(); } catch (e) {}
}
function clearBotStatusEffects(bot) {
  if (!bot) return;
  bot.frostSlow = 100; bot._chillUntil = 0; bot._fireUntil = 0; bot._stunUntil = 0; bot._rootUntil = 0; bot._flashBlindUntil=0;
  bot.kbVX = 0; bot.kbVZ = 0;
  try { delete _dotTargets[bot.id]; } catch (e) {}
}
let _fxWasDead = false;
function watchStatusReset() {
  if (isDead && !_fxWasDead) clearPlayerStatusEffects();   // dying ends it all, so nothing is waiting for you when you come back
  _fxWasDead = isDead;
  if (isDead) _ssWasDead = true;
  // and the bots, the moment they go down: no fire, slow, root, stun or burn carried into the next life
  for (const b of gameBots) {
    if (b.dead && !b._fxDead) { b._fxDead = true; clearBotStatusEffects(b); }
    else if (!b.dead && b._fxDead) b._fxDead = false;
  }
}
let playerYVel = 0;               // Player vertical velocity (for air grenades launching the player)

// ── 🏃 Movement tuning ──────────────────────────────────────────────────────
// A jump is v²/2g high and hangs 2v/g: at 33 m/s² and 13.8 m/s that is 2.9 m and 0.84 s (the second one, in the air: 2.3 m and 0.75 s).
// The obstacle course has a lighter pull: its gaps were built for the long jump (applyJumpTuning, called from selectMode).
const JUMP_TUNING = { normal: { g: 33, jump: 13.8, air: 12.3 }, obby: { g: 24, jump: 13.8, air: 12.3 } };
let GRAVITY = JUMP_TUNING.normal.g;     // m/s²
// Extra pull builds during one uninterrupted stretch in the air. Contact resets it
// immediately so a jump on the very next frame starts with ordinary gravity.
const AIR_PULL = { grace: 1.5, doubleEvery: 1.0, max: 64 };
let airTime = 0;
function airPull(dt) {
  airTime += dt;
  return airTime <= AIR_PULL.grace ? 1 : Math.min(AIR_PULL.max, 2 ** ((airTime - AIR_PULL.grace) / AIR_PULL.doubleEvery));
}
let JUMP_VEL      = JUMP_TUNING.normal.jump;   // m/s standing jump
let AIR_JUMP_VEL  = JUMP_TUNING.normal.air;    // m/s mid-air second jump
function applyJumpTuning(obby) { const k = obby ? JUMP_TUNING.obby : JUMP_TUNING.normal; GRAVITY = k.g; JUMP_VEL = k.jump; AIR_JUMP_VEL = k.air; }
const DEFAULT_MOVE_MULT = 0.65; // calmer default player/bot ground speed
const BOT_SPEED_MULT = 1.5 * DEFAULT_MOVE_MULT * 0.65;  // NPCs move 35% slower than the previous bot pace
const SLIDE_MS      = 1250;  // slide duration (was 800)
const SLIDE_BOOST   = 2.6;   // slide speed at its start, decaying to 1.0 (was 2.0)
const SLIDE_JUMP_CARRY = 11; // m/s of the slide carried into a slide jump
let slideEntryMomentum = 0, wallKickUsed = false;
function slideMomentumProfile(remaining, momentum) {
  const t = Math.max(0, Math.min(1, remaining));
  // A late slide has a short recovery instead of turning into another full-speed run.
  return .76 + .24 * Math.min(1, t * 5) + (SLIDE_BOOST - 1) * momentum * t;
}
const SLIDE_JUMP_LIFT  = 0.88; // slide jumps go farther, so they go a little lower
// The ground covered is v / ln(1 / BLAST_DECAY): 17 m/s is a lunge of about 7.4 m, 26 would be a flight of 11.
const DASH_SPEED    = 17;    // m/s horizontal impulse for the blade dash
const BLAST_RADIUS  = 7.5;   // m — how far an explosion can still shove you
// Rocket jumping is a ride, not a hop: a blast at your feet carries you about power / 2.3 metres along the ground.
const BLAST_POWER   = 49.9;  // impulse at the very centre of the blast: 75% of the original 66.5
const BOSS_SHOVE    = .35;   // of it, when a boss throws six at you in a second
const SLIDE_BLAST_BOOST = 1.5;  // a blast you slide into drives you on, faster
// 🌊 Blast surf: moving faster than a run (about 7.3 m/s) into a blast that is ahead of you, you are thrown the way you were going:
// BOOST x what the blast would have pushed, and never slower than CARRY x your own speed.
const BLAST_SURF_MIN_SPEED = 9;
const BLAST_SURF_CONE  = 0.45;  // cos of the half-angle that counts as "in front" (~63 deg)
const BLAST_SURF_BOOST = 1.6;
const BLAST_SURF_CARRY = 1.3;
const BULLET_GRAVITY = 26;   // m/s^2 on arcing shots, scaled by their speed
const BLAST_DECAY   = 0.10;  // fraction of horizontal blast speed left after 1 s (only applies on the ground: a blast carries you undiminished through the air)
const BLAST_AIRJUMP_BOOST = 1.12;   // an air jump while a blast is carrying you adds this much horizontal speed
// An air jump mid-blast-flight: keep going, a little faster.
function boostBlastCarryOnAirJump() {
  if (!window._blastCarry) return;
  const hz = Math.hypot(_extVel.x, _extVel.z);
  if (hz < 1) return;
  const k = Math.min(BLAST_AIRJUMP_BOOST, (BLAST_MAX_HORIZ * 1.25) / hz);
  // The jump also re-aims the flight at once: you are thrown the way you are steering
  // (movement keys / stick), or the way you are looking if you are not steering.
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); fwd.y = 0;
  if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
  fwd.normalize();
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion); right.y = 0; right.normalize();
  const want = new THREE.Vector3();
  if (keys['KeyW'] || joyDir.y < -0.15) want.add(fwd);
  if (keys['KeyS'] || joyDir.y >  0.15) want.sub(fwd);
  if (keys['KeyA'] || joyDir.x < -0.15) want.sub(right);
  if (keys['KeyD'] || joyDir.x >  0.15) want.add(right);
  if (want.lengthSq() < 0.01) want.copy(fwd);
  want.normalize();
  _extVel.x = want.x * hz * k; _extVel.z = want.z * hz * k;
}
// How high is capped, so that the arc is something you can learn and aim; how far is generous: crossing a gap is the interesting trick.
const BLAST_MAX_UP    = 24;   // m/s -> about 12 m apex (back to the original height; sideways stays at 75%)
const BLAST_JUMP_VEL_MULT = Math.sqrt(1.5);   // a grenade / blast jump goes 1.5x as HIGH as it did (1.22x the upward speed; the cap above scales with it)
const BLAST_MAX_HORIZ = 34.5; // m/s (was 46 originally; 75%)
const BLAST_UP_BIAS   = 0.55; // minimum upward share (was 0.32): the push goes up more than out, so a blast lifts you higher without sending you further

// ── 🎛️ Abilities you can buy ────────────────────────────────────────────────
// An ordinary gun has none until you buy one, and wears ONE of those you own; what is not a gun has its own for free and can buy others. All are made of
// what the game can do anyway: charge (hold it), buff (for a while), powershot (the next shot), fanfire (many, fast), multishot (many at once), aoe (around you).
// What each ability is, once. The id a player owns is <gun>_<ability> (up to the dot).
const ABILITIES = {
  charge: { name: 'Charge Shot', type: 'charge', desc: 'Hold to draw · longer hold = faster arrow + more damage' },
  quickdraw: { name: 'Quick Draw', type: 'buff', cd: 9000, duration: 4000, rateMult: .45, dmgMult: .7, desc: '4 s · fire twice as fast for 70% damage' },
  firework: { name: 'Firework Arrow', type: 'powershot', cd: 12000, pellets: 1, spreadMult: 0, dmgMult: 1.3, explodeOnHit: true, desc: 'Next arrow detonates on impact · 1.3x damage' },
  'cluster.boombow': { name: 'Cluster Arrow', type: 'multishot', cd: 13000, count: 3, spread: .1, desc: 'Three arrows in a spread' },
  focus: { name: 'Focus Fire', type: 'buff', cd: 10000, duration: 4000, spreadMult: .25, dmgMult: 1.15, desc: '4 s · near-zero spread · +15% damage' },
  slug: { name: 'Slug Round', type: 'powershot', cd: 11000, pellets: 1, spreadMult: 0, dmgMult: 2.4, desc: 'Next shot · 2.4x damage, pinpoint' },
  dragon: { name: 'Dragon\'s Breath', type: 'powershot', cd: 12000, pellets: 8, spreadMult: 1.2, dmgMult: 1.4, explodeOnHit: true, desc: 'Next shell burns and bursts on impact' },
  'slug.sg8': { name: 'Slug Shell', type: 'powershot', cd: 10000, pellets: 1, spreadMult: 0, dmgMult: 3.5, desc: 'Next shell · one heavy slug instead of pellets' },
  hold: { name: 'Hold Breath', type: 'buff', cd: 12000, duration: 5000, spreadMult: .1, dmgMult: 1.2, desc: '5 s · steadied aim · +20% damage' },
  pierce: { name: 'Piercing Shot', type: 'powershot', cd: 13000, pellets: 1, spreadMult: 0, dmgMult: 2, speedMult: 1.8, desc: 'Next shot · 2x damage at 1.8x velocity' },
  akimbo: { name: 'Rapid Fan', type: 'fanfire', cd: 8000, count: 5, delay: 70, desc: 'Five shots as fast as the hammer falls' },
  quick: { name: 'Quick Draw', type: 'buff', cd: 8000, duration: 4000, rateMult: .5, dmgMult: .85, desc: '4 s · double fire rate for 85% damage' },
  'spin.minigun': { name: 'Spin Up', type: 'buff', cd: 14000, duration: 5000, rateMult: .6, spreadMult: .6, spinBoost: true, desc: '5 s · barrels wound up · faster and tighter' },
  trigger: { name: 'Hair Trigger', type: 'buff', cd: 9000, duration: 4000, rateMult: .55, dmgMult: .9, desc: '4 s · much faster fire for 90% damage' },
  control: { name: 'Spray Control', type: 'buff', cd: 10000, duration: 5000, spreadMult: .2, dmgMult: 1.1, desc: '5 s · tight spray · +10% damage' },
  suppress: { name: 'Suppressing Fire', type: 'buff', cd: 12000, duration: 5000, rateMult: .7, spreadMult: .5, desc: '5 s · faster and tighter sustained fire' },
  spin: { name: 'Spin Up', type: 'buff', cd: 14000, duration: 5000, rateMult: .6, spreadMult: .6, spinBoost: true, desc: '5 s · barrels wound up' },
  cluster: { name: 'Cluster Shot', type: 'multishot', cd: 13000, count: 3, spread: .12, desc: 'Three rounds in a spread' },
  airburst: { name: 'Airburst', type: 'powershot', cd: 12000, pellets: 1, spreadMult: 0, dmgMult: 1.6, explodeOnHit: true, desc: 'Next round · 1.6x damage, bursts on contact' },
  salvo: { name: 'Salvo', type: 'multishot', cd: 15000, count: 2, spread: .08, desc: 'Two rockets at once' },
  shaped: { name: 'Shaped Charge', type: 'powershot', cd: 14000, pellets: 1, spreadMult: 0, dmgMult: 2, explodeOnHit: true, desc: 'Next rocket · 2x damage' },
  'fan.revolver': { name: 'Rapid Fan', type: 'fanfire', cd: 8000, count: 5, delay: 70, fanSpread: .09, desc: 'Five shots as fast as the hammer falls · wild' },
  fan: { name: 'Rapid Fan', type: 'fanfire', cd: 8000, count: 5, delay: 70, desc: 'Five shots as fast as the hammer falls' },
  dump: { name: 'Mag Dump', type: 'fanfire_all', cd: 11000, delay: 60, desc: 'Empty the magazine as fast as it will go' },
  wild_spin: { name: 'Wild Spin', cd: 11000, desc: 'Fan-fire all rounds instantly · wild', type: 'fanfire_all', delay: 35, fanSpread: .1 },
  'dump.auto_revolver': { name: 'Mag Dump', type: 'fanfire_all', cd: 11000, delay: 60, fanSpread: .09, desc: 'Empty the magazine as fast as it will go · wild' },
  double: { name: 'Double Tap', type: 'fanfire', cd: 8000, count: 2, delay: 110, desc: 'Both barrels, back to back' },
  'slug.shorty': { name: 'Slug Shell', type: 'powershot', cd: 10000, pellets: 1, spreadMult: 0, dmgMult: 3, desc: 'Next shell · one heavy slug' },
  triple: { name: 'Triple Throw', type: 'multishot', cd: 9000, count: 3, spread: .14, desc: 'Three at once, fanned out' },
  heavy: { name: 'Heavy Throw', type: 'powershot', cd: 9000, pellets: 1, spreadMult: 0, dmgMult: 2.2, speedMult: 1.4, desc: 'Next throw · 2.2x damage, thrown harder' },
  'charge.dart_gun': { name: 'Charge Shot', type: 'charge', desc: 'Hold to draw · longer hold = faster bolt + more damage' },
  'quick.dart_gun': { name: 'Quick Draw', type: 'buff', cd: 9000, duration: 4000, rateMult: .45, dmgMult: .7, desc: '4 s · fire twice as fast for 70% damage' },
  over: { name: 'Overcharge', type: 'buff', cd: 11000, duration: 4500, dmgMult: 1.5, rateMult: .85, desc: '4.5 s · +50% damage' },
  lens: { name: 'Focus Lens', type: 'powershot', cd: 12000, pellets: 1, spreadMult: 0, dmgMult: 2.2, speedMult: 1.6, desc: 'Next shot · 2.2x damage at 1.6x velocity' },
  overload: { name: 'Overload', type: 'aoe', cd: 13000, radius: 5, damage: 55, color: 0x99eaff, desc: '5 m discharge around you' },
  chain: { name: 'Chain Bolt', type: 'multishot', cd: 10000, count: 3, spread: .16, desc: 'Three forking bolts' },
  splatter: { name: 'Splatter', type: 'multishot', cd: 9000, count: 4, spread: .18, desc: 'Four blobs in a wide arc' },
  sticky: { name: 'Sticky Shot', type: 'powershot', cd: 11000, pellets: 1, spreadMult: 0, dmgMult: 1.8, explodeOnHit: true, desc: 'Next blob · 1.8x damage, bursts on contact' },
  deep: { name: 'Deep Freeze', type: 'buff', cd: 12000, duration: 5000, dmgMult: 1.4, rateMult: .8, desc: '5 s · +40% damage, faster' },
  nova: { name: 'Frost Nova', type: 'aoe', cd: 14000, radius: 6, damage: 40, color: 0x9fe8ff, desc: '6 m freezing burst around you' },
  backdraft: { name: 'Backdraft', type: 'aoe', cd: 13000, radius: 5, damage: 60, color: 0xff7722, desc: '5 m ignition around you' },
  pressure: { name: 'Pressure Tank', type: 'buff', cd: 11000, duration: 5000, dmgMult: 1.5, rateMult: .8, desc: '5 s · +50% damage' },
  'heavy.slingshot': { name: 'Heavy Stone', type: 'powershot', cd: 9000, pellets: 1, spreadMult: 0, dmgMult: 2.5, speedMult: 1.4, desc: 'Next stone · 2.5x damage' },
  'triple.slingshot': { name: 'Triple Shot', type: 'multishot', cd: 10000, count: 3, spread: .14, desc: 'Three stones at once' },
  'splatter.paintball': { name: 'Splatter', type: 'multishot', cd: 9000, count: 4, spread: .18, desc: 'Four shells in a wide arc' },
  'sticky.paintball': { name: 'Sticky Shot', type: 'powershot', cd: 11000, pellets: 1, spreadMult: 0, dmgMult: 1.8, explodeOnHit: true, desc: 'Next shell · 1.8x damage, bursts on contact' },
};
// Which gun can have which, and for how many credits. (server.js ABILITY_COSTS has the same prices: tools/verify-tables.js)
const ABILITY_PRICES = {
  crossbow: { charge: 220, quickdraw: 180, firework: 300 },
  boombow: { quickdraw: 200, 'cluster.boombow': 340 },
  ak20: { focus: 200, slug: 260 },
  sg8: { dragon: 280, 'slug.sg8': 220 },
  srx: { hold: 240, pierce: 320 },
  pistol: { akimbo: 120, quick: 100 },
  minigun: { 'spin.minigun': 300 },
  // Assault rifles & marksman
  burst: { focus: 150, slug: 200 },
  lever: { focus: 200, slug: 250 },
  railgun: { focus: 330, slug: 420 },
  m1_garand: { focus: 210, slug: 270 },
  switchblade_gun: { focus: 230, slug: 290 },
  flechette: { focus: 210, slug: 270 },
  coilgun: { focus: 250, slug: 320 },
  air_rifle: { focus: 180, slug: 220 },
  twin_ar: { focus: 240, slug: 310 },
  swarm_rifle: { focus: 250, slug: 320 },
  airburst_projector: { focus: 200, slug: 250 },
  seismic_hammer: { focus: 260, slug: 340 },
  event_horizon: { focus: 900, slug: 900 },
  quantum_repeater: { focus: 900, slug: 900 },
  xm7: { focus: 140, slug: 180 },
  lancer: { focus: 250, slug: 320 },
  // SMGs
  mp40: { trigger: 110, control: 120 },
  p90: { trigger: 190, control: 210 },
  vector: { trigger: 170, control: 180 },
  smart_smg: { trigger: 210, control: 230 },
  hkmp7: { trigger: 140, control: 150 },
  p90_spec: { trigger: 140, control: 150 },
  // Snipers
  amr: { hold: 900, pierce: 900 },
  barrett: { hold: 130, pierce: 180 },
  // Machine guns
  rpd: { suppress: 250, spin: 320 },
  burst_cannon: { suppress: 260, spin: 340 },
  magnetar: { suppress: 900, spin: 900 },
  gau19: { suppress: 140, spin: 180 },
  mk44: { suppress: 140, spin: 180 },
  m134: { suppress: 140, spin: 180 },
  mg42: { suppress: 140, spin: 180 },
  // Grenade launchers
  grenade_launcher: { cluster: 350, airburst: 380 },
  gravity_launcher: { cluster: 340, airburst: 360 },
  potato_cannon: { cluster: 150, airburst: 170 },
  mortar_rifle: { cluster: 340, airburst: 360 },
  firework_launcher: { cluster: 250, airburst: 270 },
  shockwave_launcher: { cluster: 320, airburst: 350 },
  storm_cannon: { cluster: 380, airburst: 410 },
  pinball_launcher: { cluster: 310, airburst: 330 },
  nebula_mortar: { cluster: 900, airburst: 900 },
  // Rocket launchers
  rpg: { salvo: 360, shaped: 390 },
  bazooka: { salvo: 430, shaped: 470 },
  // Sidearms
  revolver: { 'fan.revolver': 90, quick: 80 },
  flare: { fan: 80, quick: 80 },
  hand_cannon: { fan: 160, quick: 130 },
  snub_revolver: { fan: 80, quick: 80 },
  duelist_pistol: { fan: 170, quick: 140 },
  mauser: { fan: 120, quick: 100 },
  signal_pistol: { fan: 120, quick: 100 },
  desert_eagle: { fan: 150, quick: 130 },
  m1911: { fan: 150, quick: 130 },
  five_seven: { fan: 150, quick: 130 },
  // Automatic sidearms
  cycler: { trigger: 80, dump: 80 },
  machine_pistol: { trigger: 120, dump: 130 },
  laser_pointer: { trigger: 80, dump: 80 },
  auto_revolver: { wild_spin: 0, trigger: 120, 'dump.auto_revolver': 130 },
  nail_gun: { trigger: 100, dump: 110 },
  pulse_needle: { trigger: 900, dump: 900 },
  glock18: { trigger: 140, dump: 150 },
  // Pellet sidearms
  shorty: { double: 100, 'slug.shorty': 120 },
  sawed_off: { double: 140, 'slug.shorty': 170 },
  boomstick: { double: 120, 'slug.shorty': 140 },
  // Thrown weapons
  throwing_knives: { triple: 80, heavy: 80 },
  throwing_axes: { triple: 140, heavy: 130 },
  boomerang: { triple: 110, heavy: 100 },
  traffic_cone: { triple: 100, heavy: 90 },
  cream_pie: { triple: 80, heavy: 80 },
  // Bows & bolt throwers
  dart_gun: { 'charge.dart_gun': 110, 'quick.dart_gun': 90 },
  // Energy weapons
  plasma_carbine: { over: 250, lens: 290 },
  prism_launcher: { over: 250, lens: 290 },
  painter_beam: { over: 180, lens: 210 },
  portal_launcher: { over: 280, lens: 320 },
  traffic_controller: { over: 190, lens: 220 },
  solar_lance: { over: 900, lens: 900 },
  prism_engine: { over: 900, lens: 900 },
  void_harvester: { over: 900, lens: 900 },
  // Electric weapons
  taser: { overload: 130, chain: 120 },
  arc_rifle: { overload: 260, chain: 240 },
  arc_torrent: { overload: 300, chain: 280 },
  storm_core: { overload: 900, chain: 900 },
  // Paint & goo
  sticker_blaster: { splatter: 150, sticky: 180 },
  foam_cannon: { splatter: 150, sticky: 180 },
  glassmaker: { splatter: 210, sticky: 250 },
  gravity_paint: { splatter: 220, sticky: 260 },
  // Cryo weapons
  freeze_gun: { deep: 210, nova: 240 },
  frost_blaster: { deep: 140, nova: 170 },
  abs_zero: { deep: 900, nova: 900 },
  // Flame weapons
  flamethrower: { backdraft: 270, pressure: 250 },
  // Slings
  slingshot: { 'heavy.slingshot': 80, 'triple.slingshot': 80 },
  // Markers
  paintball: { 'splatter.paintball': 80, 'sticky.paintball': 80 },
};
const ABILITY_OPTIONS = Object.fromEntries(Object.entries(ABILITY_PRICES).map(([gun, prices]) => [gun, Object.entries(prices).map(([ability, price]) => {
  const { name, ...does } = ABILITIES[ability];
  return { id: gun + '_' + ability.split('.')[0], name, price, ...does };
})]));

// The player's equipped choice per weapon, persisted locally. Ownership itself
// lives on the server in u.purchased, alongside weapons.
let equippedAbilities = {};
try { equippedAbilities = JSON.parse(localStorage.getItem('pvp_abilities') || '{}') || {}; } catch (e) {}
function saveEquippedAbilities() {
  try { localStorage.setItem('pvp_abilities', JSON.stringify(equippedAbilities)); } catch (e) {}
}
if(equippedAbilities.machine_revolver){
  const legacy={machine_revolver_default:'auto_revolver_wild_spin',machine_revolver_trigger:'auto_revolver_trigger',machine_revolver_dump:'auto_revolver_dump'};
  const next=legacy[equippedAbilities.machine_revolver];
  if(next&&!equippedAbilities.auto_revolver)equippedAbilities.auto_revolver=next;
  delete equippedAbilities.machine_revolver;
  saveEquippedAbilities();
}
// Does this item carry an ability of its own, for free? (the pre-marketplace rule)
function hasBuiltInAbility(w) {
  if (!w || !w.ability) return false;
  if (ABILITY_GUNS.has(w.id)) return true;
  return (typeof MELEE_ITEMS !== 'undefined' && MELEE_ITEMS.includes(w))
      || (typeof SUPPORT_ITEMS !== 'undefined' && SUPPORT_ITEMS.includes(w));
}
// Everything this weapon could equip: its free default first, then the shop.
function abilityOptionsFor(w) {
  if (!w) return [];
  const extra = ABILITY_OPTIONS[w.id] || [];
  const base = hasBuiltInAbility(w)
    ? [{ id: w.id + '_default', name: w.ability.name, price: 0,
         desc: w.ability.desc || '', ...w.ability }]
    : [{ id: w.id + '_none', name: 'No ability', price: 0, none: true,
         desc: 'This weapon aims and shoots. That is the whole trick.' }];
  return base.concat(extra);
}
function ownsAbility(opt) {
  if (!opt || opt.price === 0) return true;
  return !!(currentUser && (currentUser.purchased || []).includes(opt.id));
}
function equippedAbility(w) {
  if (w?.id==='harpoon_gun') return null;
  const opts = abilityOptionsFor(w);
  if (!opts.length) return null;
  const chosen = opts.find(o => o.id === equippedAbilities[w.id] && ownsAbility(o));
  const opt = chosen || opts[0];
  return opt.none ? null : opt;
}

// 🦘 A second jump in the air is for whoever is unburdened: bare fists, and what is not a firearm. Items can also say doubleJump themselves.
const DOUBLE_JUMP_IDS = new Set(['fists','air_rifle','dart_gun']);

// ── 🅴 Abilities ────────────────────────────────────────────────────────────
// Every melee and utility has one of its own. Of the guns only these do: they cannot simply aim and shoot, or are one of a kind. The others can buy one.
const ABILITY_GUNS = new Set(['flamethrower','paintball', 'revolver', 'cyroclasm', 'storm_bloom', 'javelin_launcher', 'railgun', 'hellfire', 'phase_rifle', 'chrono_pistol', 'riftmaker']);
function hasAbility(w) {
  if (!w) return false;
  // A marketplace ability counts even on a gun that has none of its own — that
  // is the entire point of buying one.
  if (equippedAbility(w)) return true;
  if (!w.ability) return false;
  if (ABILITY_GUNS.has(w.id)) return true;
  // Not a gun: only WEAPONS have a `slot`, so what is in the other two tables is known by being there.
  return (typeof MELEE_ITEMS !== 'undefined' && MELEE_ITEMS.includes(w))
      || (typeof SUPPORT_ITEMS !== 'undefined' && SUPPORT_ITEMS.includes(w));
}

function grantsDoubleJump(w) {
  if (!w) return false;
  // An item may ask for it itself (doubleJump), and three of them promise it in their ability's text.
  if (w.doubleJump) return true;
  return DOUBLE_JUMP_IDS.has(w.id);
}
// 🗡️ Anything with an edge or a point gives an air dash: by id where the name does not say it, else by its name.
const SHARP_IDS = new Set(['screwdriver', 'lancer', 'spear', 'chainsaw']);
function grantsDash(w) {
  if (!w) return false;
  if (w.dash) return true;                    // explicit opt-in on the item
  if (SHARP_IDS.has(w.id)) return true;
  // kni(f|v)e catches the plural "throwing knives", which /knife/ missed.
  return /blade|kni(f|v)e|katana|sabre|sword|axe|machete|karambit|bayonet|tomahawk|shuriken|glaive|scythe|dagger|cleaver/i
    .test(`${w.id} ${w.name} ${w.type}`);
}
// One more jump in the air for every carried item that grants one (then the ground again).
function loadoutAirJumps() {
  let n = 0;
  const gear = [WEAPONS[selectedPrimaryIdx], WEAPONS[selectedSecondaryIdx], MELEE_ITEMS[selectedMeleeIdx], SUPPORT_ITEMS[selectedSupportIdx]];
  for (const it of gear) if (grantsDoubleJump(it)) n++;
  return n;
}
const MAX_BLAST_JUMPS = 3;   // explosions you ride each bank an air jump, up to this many
function heldItem() {
  return activeSlot === 'primary'   ? WEAPONS[selectedPrimaryIdx]
       : activeSlot === 'secondary' ? WEAPONS[selectedSecondaryIdx]
       : activeSlot === 'melee'     ? MELEE_ITEMS[selectedMeleeIdx]
       : activeSlot === 'support'   ? SUPPORT_ITEMS[selectedSupportIdx]
       : currentWeapon;
}
// Horizontal momentum that isn't from the movement keys — explosions and dashes.
// Decays and is resolved against walls along with normal movement.
const _extVel = { x: 0, z: 0 };
let _grappleRide = null; // { dest, until } — Grapple Hook zip movement to a latched point
let switchbladeCharged = true;    // Switchblade Gun: true → next shot is 100 dmg
let switchbladeMode = 'pistol';   // When !charged: 'pistol' (ranged 50 dmg) or 'knife' (melee 50 dmg) — toggle with E
let lastPlayerPos = new THREE.Vector3();    // For computing player velocity (bots use this for bullet leading)
let playerVelocity = new THREE.Vector3();   // Smoothed
// EXPERT: track recent player positions to predict trajectory (last 8 samples)
const playerPosHistory = [];                // [{x, z, t}, …]
// EXPERT: precomputed weapon DPS lookup
const WEAPON_DPS_CACHE = (() => {
  const out = {};
  for (const w of WEAPONS) {
    out[w.id] = (w.damage || 0) * (w.pellets || 1) * (1000 / Math.max(20, w.fireRate || 200));
  }
  return out;
})();
// EXPERT: weapon "class" — used for engagement-distance decisions
function classifyWeapon(weaponId) {
  const w = WEAPONS.find(x => x.id === weaponId);
  if (!w) return 'unknown';
  if (w.type === 'Sniper' || w.type === 'Marksman' || w.type === 'Charge' || w.type === 'Explosive Bow') return 'long';
  if (w.type?.includes('Shotgun') || w.type === 'Area' || w.type === 'Beam') return 'close';
  if (w.type === 'Heavy' || w.type === 'LMG' || w.type === 'MG') return 'medium';
  return 'medium';
}

// Weapon → preferred personality. Bots usually but not always pick the matching one.
function preferredPersonalityFor(weaponId) {
  const w = WEAPONS.find(x => x.id === weaponId);
  if (!w) return 'balanced';
  // Long-range tools want distance
  if (w.type === 'Sniper' || w.type === 'Marksman' || w.type === 'Marksman Rifle' || w.type === 'Heavy Sniper' || w.type === 'Charge' || w.type === 'Explosive Bow') return 'sniper';
  // Close-range demolishers want to push
  if (w.type?.includes('Shotgun') || w.type === 'Beam' || w.id === 'flamethrower' || w.id === 'arc_torrent') return 'aggressor';
  // Heavy suppression weapons want to hold from cover
  if (w.type === 'Heavy' || w.type === 'LMG' || w.type === 'MG') return 'camper';
  // Slow heavy projectiles want angles, not pushes
  if (w.type === 'Explosive' || w.type === 'Indirect Explosive' || w.type === 'Heavy Projectile' || w.id === 'gravity_launcher') return 'camper';
  // Standard ARs and middle-range stuff
  return 'tactician';
}
// Pick the spawn personality for a bot, with weighted variance.
// At higher difficulties, bots are more likely to pick the "correct" personality but never 100%.
function rollPersonality(weaponId, difficulty) {
  if (difficulty === 'easy' || difficulty === 'medium') return 'balanced';
  const preferred = preferredPersonalityFor(weaponId);
  const all = ['aggressor', 'camper', 'sniper', 'tactician'];
  // Match probability: hard 70%, expert 80%. Otherwise pick a random alternative.
  const matchChance = difficulty === 'expert' ? 0.80 : 0.70;
  if (Math.random() < matchChance) return preferred;
  // Off-roll: pick something else, but bias slightly toward the "neutral" tactician
  const alternatives = all.filter(p => p !== preferred);
  // 35% chance the off-roll is specifically tactician (less extreme than aggressor/sniper)
  if (Math.random() < 0.35) return 'tactician';
  return alternatives[Math.floor(Math.random() * alternatives.length)];
}

// Weapons that demolish anyone within ~10 m. Hard/expert bots will refuse to close on these.
const SCARY_CLOSE_WEAPONS = new Set(['outlaw','breach','sg8','shorty','sawed_off','flamethrower','arc_torrent','chainsaw','lightsabre','katana','fire_axe','sledge','knife']);

const BOT_DIFFICULTY_TUNING = {
  easy:   { aimMin: 0.50, aimRand: 0.18, reactMin: 500, reactRand: 380, fireMin: 1380, fireRand: 780, reloadMin: 2400, reloadRand: 900, hitRunChance: 0.00, initialShotDelay: 2000 },
  medium: { aimMin: 0.68, aimRand: 0.24, reactMin: 360, reactRand: 320, fireMin: 1080, fireRand: 680, reloadMin: 2050, reloadRand: 800, hitRunChance: 0.00, initialShotDelay: 1450 },
  hard:   { aimMin: 0.92, aimRand: 0.30, reactMin: 220, reactRand: 260, fireMin: 780,  fireRand: 460, reloadMin: 1450, reloadRand: 550, hitRunChance: 0.14, initialShotDelay: 950 },
  expert: { aimMin: 1.14, aimRand: 0.30, reactMin: 130, reactRand: 160, fireMin: 560,  fireRand: 300, reloadMin: 900,  reloadRand: 330, hitRunChance: 0.16, initialShotDelay: 560 },
  nightmare: { aimMin: 1.5, aimRand: 0.25, reactMin: 105, reactRand: 55, fireMin: 330, fireRand: 170, reloadMin: 650, reloadRand: 200, hitRunChance: 0.22, initialShotDelay: 380 },   // 😈 (reaction 105-160 ms: human-like)
};

// ═══ 😈 NIGHTMARE ═══════════════════════════════════════════════════════════════════════════════════════
// The tier above Expert. Mechanically it IS Expert (difficulty 'expert' plus bot.nightmare), so every Expert behaviour applies, with: faster and tighter aim (but a reaction
// time of 105-160 ms: human-like, never an instant lock-on), aim only with a line of sight (a bot that has lost you aims at where it LAST saw you, never through a wall),
// a Crossbow / Revolver / Scythe loadout, double jumps, a scythe dash to dodge when it is hit or you are aiming at it, a hunt for HIGH GROUND (a ramp top above you with a
// line of sight to you), an early retreat when it is losing, and a read of how you move: if you keep strafing one way it leads that way; if you stand still it goes for height.
// Priorities, in order: damage, high ground, staying alive.
function aiDifficulty(d) { return d === 'nightmare' ? 'expert' : d; }
function nightmareThink(bot, target, dt, now) {
  if (target._phantom) { bot._hgGoal = null; return; }                    // blind (no line of sight): no plan that needs to know where they are
  const A = bot._nm || (bot._nm = { bias: 0, still: 0, nextHg: 0 });
  const tz = target.isPlayer ? camera.position.z : target.z, dx = target.x - bot.x, dz = tz - bot.z, dist = Math.hypot(dx, dz) || 1;
  if (target.isPlayer) {                                                                   // how the player moves, seen from the bot
    const vx = playerVelocity.x, vz = playerVelocity.z, sp = Math.hypot(vx, vz);
    if (sp > 2) { const lateral = Math.max(-1, Math.min(1, (vx * dz - vz * dx) / dist / 6)); A.bias += (lateral - A.bias) * Math.min(1, dt * 0.35); A.still = 0; }
    else A.still += dt;
  }
  bot._nmLeadBias = A.bias;
  // high ground: the nearest ramp top above the target, close enough, with a line of sight to it
  if (!bot._hgGoal && now >= A.nextHg && bot.state !== 'cover' && bot.state !== 'melee_charge' && bot.hp > bot.maxHp * 0.45) {
    A.nextHg = now + (A.still > 3 ? 500 : 1200);
    const ty = target.isPlayer ? Math.max(0, camera.position.y - PLAYER_EYE_HEIGHT) : (target.y || 0);
    if ((bot.y || 0) < ty + 1.2) {
      let best = null, bs = -1e9;
      for (const r of (MAP_RAMPS[activeMapName] || [])) {
        if (r.rise < ty + 1.5) continue;
        const px = r.x0 + r.ux * r.run, pz = r.z0 + r.uz * r.run, db = Math.hypot(px - bot.x, pz - bot.z), dt2 = Math.hypot(target.x - px, tz - pz);
        if (db > 22 || dt2 > 38 || dt2 < 6) continue;
        if (!hasLineOfSight(px, pz, target.x, tz)) continue;
        const s = (r.rise - ty) * 3 - db * 0.4 - Math.abs(dt2 - 20) * 0.2 + (A.still > 3 ? 4 : 0);
        if (s > bs) { bs = s; best = { x: px, z: pz, y: r.rise, until: now + 4500 }; }
      }
      if (best) bot._hgGoal = best;
    }
  }
  const g = bot._hgGoal;
  if (g && (now > g.until || (bot.y || 0) >= g.y - 0.3 || bot.state === 'cover' || bot.hp <= bot.maxHp * 0.45)) bot._hgGoal = null;
}
// the dash: a quick sideways burst (the scythe's), used when hit or when the player's crosshair is on the bot
function nightmareDash(bot, target, wasHit, now) {
  if (now < (bot._nextDashAt || 0) || bot.meleeId !== 'scythe' || !target) return;
  let aimed = false;
  if (target.isPlayer && !isDead) {
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    const dx = bot.x - camera.position.x, dz = bot.z - camera.position.z, d = Math.hypot(dx, dz) || 1;
    aimed = d < 35 && (f.x * dx + f.z * dz) / (d * Math.hypot(f.x, f.z) || 1) > 0.9945 && hasLineOfSight(bot.x, bot.z, camera.position.x, camera.position.z);
  }
  if (!(wasHit || aimed) || Math.random() > 0.8) return;
  const tz = target.isPlayer ? camera.position.z : target.z, dx = target.x - bot.x, dz = tz - bot.z, d = Math.hypot(dx, dz) || 1;
  const side = bot.strafeDir || 1;
  bot.kbVX = (bot.kbVX || 0) + (-dz / d) * side * DASH_SPEED * 1.7;
  bot.kbVZ = (bot.kbVZ || 0) + (dx / d) * side * DASH_SPEED * 1.7;
  bot._nextDashAt = now + 4500 + Math.random() * 2000;
  bot.strafeDir = -side;
  try { spawnAbilityAOEFX(new THREE.Vector3(bot.x, 0.3, bot.z), 1.2, 0x9966ff); } catch (e) {}
}

function botTuning(diff) {
  return BOT_DIFFICULTY_TUNING[diff] || BOT_DIFFICULTY_TUNING.medium;
}

function botAimProfile(diff) {
  if (diff === 'nightmare') return { follow: 15, drift: 0.08, settle: 0.55 };
  if (diff === 'expert') return { follow: 11.5, drift: 0.16, settle: 0.88 };
  if (diff === 'hard') return { follow: 8.8, drift: 0.24, settle: 1.05 };
  if (diff === 'medium') return { follow: 6.6, drift: 0.34, settle: 1.28 };
  return { follow: 4.5, drift: 0.48, settle: 1.55 };
}

function updateBotAimCrosshair(bot, target, tx, tz, dist, weapon, dt, hasLOS) {
  const skill = bot.aimSkill || 1;
  let goalX = tx, goalZ = tz;
  if (target.isPlayer && bot.difficulty && bot.difficulty !== 'easy') {
    const bulletSpeed = weapon.bulletSpeed || 120;
    const travelTime = dist / bulletSpeed;
    const leadScale = Math.min(0.58, 0.16 + skill * 0.34);
    goalX = tx + playerVelocity.x * travelTime * leadScale;
    goalZ = tz + playerVelocity.z * travelTime * leadScale;
    if (bot.difficulty === 'expert' && playerPosHistory.length >= 4) {
      const recent = playerPosHistory.slice(-4);
      const oldest = recent[0], newest = recent[recent.length - 1];
      const dtH = Math.max(0.05, (newest.t - oldest.t) / 1000);
      const lead = bot.nightmare ? 0.95 : 0.55;
      goalX = tx + ((newest.x - oldest.x) / dtH) * travelTime * lead;
      goalZ = tz + ((newest.z - oldest.z) / dtH) * travelTime * lead;
      if (bot.nightmare && bot._nmLeadBias) {                       // you keep strafing one way: lead that way a little more
        const d2 = Math.hypot(tx - bot.x, tz - bot.z) || 1, k = bot._nmLeadBias * travelTime * 2.2;
        goalX += (-(tz - bot.z) / d2) * k; goalZ += ((tx - bot.x) / d2) * k;
      }
    }
  }
  const prof = botAimProfile(bot.nightmare ? 'nightmare' : bot.difficulty);
  if (!bot._aimCrosshair || !hasLOS) bot._aimCrosshair = { x: goalX, z: goalZ, err: Infinity };
  const follow = 1 - Math.exp(-prof.follow * Math.max(0, dt));
  bot._aimCrosshair.x += (goalX - bot._aimCrosshair.x) * follow;
  bot._aimCrosshair.z += (goalZ - bot._aimCrosshair.z) * follow;
  bot._aimCrosshair.err = Math.hypot(goalX - bot._aimCrosshair.x, goalZ - bot._aimCrosshair.z);
  bot._aimCrosshair.settled = bot._aimCrosshair.err <= prof.settle || dist < 7;
  bot._aimCrosshair.goalX = goalX;
  bot._aimCrosshair.goalZ = goalZ;
  return bot._aimCrosshair;
}

// Returns true if the player currently has a scary close-range weapon equipped/active OR a chainsaw-tier melee selected.
function playerHasScaryCloseWeapon() {
  if (typeof currentWeapon !== 'undefined' && currentWeapon && SCARY_CLOSE_WEAPONS.has(currentWeapon.id)) return true;
  // Also check what's in the player's melee slot, even if not currently active (they can swap fast)
  if (typeof selectedMeleeIdx === 'number') {
    const m = MELEE_ITEMS[selectedMeleeIdx];
    if (m && SCARY_CLOSE_WEAPONS.has(m.id)) return true;
  }
  return false;
}

// ── Player communication wheels (Z = primary, X = secondary) ──────────────
let commsMenuOpen = false;
let commsMenuKind = 'z'; // 'z' = primary, 'x' = secondary
const COMMS_LINES_PRIMARY = [
  { txt: 'Run!',           color: '#ff8866', emoji: '🏃' },
  { txt: 'Charge!',        color: '#ff4444', emoji: '⚔️' },
  { txt: 'Cover me!',      color: '#ffcc44', emoji: '🛡️' },
  { txt: 'Enemy spotted!', color: '#ff6666', emoji: '👁️' },
  { txt: 'Push together!', color: '#44ff66', emoji: '👊' },
  { txt: 'Fall back!',     color: '#ff8866', emoji: '⬅️' },
  { txt: 'Sorry!',         color: '#aaaaff', emoji: '🙏' },
  { txt: 'Nice shot!',     color: '#44ddff', emoji: '👍' },
  { txt: 'Scatter!',       color: '#ffaa66', emoji: '💨' },
];
const COMMS_LINES_SECONDARY = [
  { txt: "We need to break the deadlock!", color: '#ff44aa', emoji: '🤔' },
  { txt: 'Hold position!',                 color: '#ffaa44', emoji: '🛑' },
  { txt: 'Regroup on me!',                 color: '#44aaff', emoji: '🎯' },
  { txt: 'Sniper!',                        color: '#ff2222', emoji: '🔭' },
  { txt: 'Watch your flank!',              color: '#ffcc22', emoji: '⚠️' },
  { txt: 'Low HP!',                        color: '#ff4444', emoji: '❤️' },
  { txt: 'Thanks!',                        color: '#88ff88', emoji: '🙌' },
  { txt: 'GG!',                            color: '#cc88ff', emoji: '🏆' },
  { txt: 'Distract them!',                 color: '#ff66cc', emoji: '🎭' },
];
function getActiveCommsLines() {
  return commsMenuKind === 'x' ? COMMS_LINES_SECONDARY : COMMS_LINES_PRIMARY;
}
function openCommsMenu(kind = 'z') {
  commsMenuKind = kind;
  let menu = document.getElementById('comms-menu');
  if (!menu) { menu = document.createElement('div'); menu.id = 'comms-menu'; menu.className = 'hud-menu'; document.body.appendChild(menu); }
  const other = keyLabel(keyBoundTo(kind === 'x' ? 'comms1' : 'comms2'));
  menu.innerHTML = `<header><b>QUICK CHAT</b><button type="button" class="round" aria-label="Close">${PVP_ICON('close')}</button></header>
    <div class="hud-picks">${getActiveCommsLines().map((l, i) => `<button type="button" data-idx="${i}"><kbd data-no-i18n>${i + 1}</kbd><span>${l.txt}</span></button>`).join('')}</div>
    <button type="button" class="hud-more"><kbd data-no-i18n>${other}</kbd><span>More lines</span></button>`;
  menu.style.display = 'block';
  menu.querySelectorAll('[data-idx]').forEach(el => bindTap(el, () => pickCommsLine(+el.dataset.idx)));
  bindTap(menu.querySelector('.round'), closeCommsMenu);
  bindTap(menu.querySelector('.hud-more'), () => openCommsMenu(kind === 'x' ? 'z' : 'x'));
  commsMenuOpen = true;
}
function closeCommsMenu() {
  const menu = document.getElementById('comms-menu');
  if (menu) menu.style.display = 'none';
  commsMenuOpen = false;
}
function pickCommsLine(idx) {
  const lines = getActiveCommsLines();
  const line = lines[idx];
  if (!line) return;
  closeCommsMenu();
  // Show in chat feed
  pushChatLine(`${I18N.exact('You')}: ${line.emoji} ${I18N.exact(line.txt)}`, line.color);
  // Show speech bubble over the player's own mesh (other players will see this; locally we still get the feed)
  socket.emit('chatLine', { text: line.txt, color: line.color, emoji: line.emoji });
  // Have nearby ally bots react with a follow-up thought
  reactAllyBotsToComms(line.txt);
}
// What an order makes your bots do, for how long (ms), and how much health a bot needs to say yes. (no type: they only answer)
const COMMAND_PHYSICAL = {
  'Run!': { type: 'run', duration: 6000 },
  'Charge!': { type: 'charge', duration: 6000, hp: 120 },
  'Cover me!': { type: 'cover_player', duration: 7000, hp: 90 },
  'Enemy spotted!': { type: 'spotted', duration: 4000 },
  'Push together!': { type: 'group_push', duration: 6000, hp: 110 },
  'We need to break the deadlock!': { type: 'flank', duration: 8000, hp: 80 },
  'Fall back!': { type: 'fallback', duration: 8000 },
  'Nice shot!': {},
  'Sorry!': {},
  'Hold position!': { type: 'hold', duration: 8000, hp: 70 },
  'Regroup on me!': { type: 'regroup', duration: 6000 },
  'Sniper!': { type: 'cover_sniper', duration: 5000 },
  'Watch your flank!': { type: 'watch_flank', duration: 4000 },
  'Low HP!': { type: 'cover_player', duration: 6000, hp: 90 },
  'Thanks!': {},
  'GG!': {},
  'Scatter!': { type: 'scatter', duration: 5000 },
  'Distract them!': { type: 'distract', duration: 6000, hp: 100 },
};

// 🎭 Each personality refuses the orders that clash with how it plays (a camper hates to charge), and answers in its own voice.
const PERSONALITY_COMMS = {
  aggressor: {
    refuseTypes: ['hold', 'fallback', 'run', 'cover_sniper'],
    ok:   ['CHARGING!', 'Yeah, LET\'S GO!', 'On it — rushing!', 'Finally, ACTION!'],
    nope: ['Heck no, I\'m pushing!', 'Nah — CHARGE!', 'Boring! I attack!', 'No way, going IN!'],
  },
  camper: {
    refuseTypes: ['charge', 'group_push', 'flank', 'distract'],
    ok:   ['Holding my spot.', 'Locked down.', 'Watching this angle.', 'Got it, camping.'],
    nope: ['Nope, holding here.', 'I\'m not leaving cover.', 'You go — I\'ll watch.', 'Nah, staying put.'],
  },
  sniper: {
    refuseTypes: ['charge', 'group_push', 'scatter'],
    ok:   ['Lining up the shot.', 'Overwatch set.', 'Copy — eyes up.', 'On the glass.'],
    nope: ['Negative, holding the lane.', 'I\'m better at range.', 'No — I cover from here.'],
  },
  tactician: {
    refuseTypes: [],
    ok:   ['Understood.', 'Makes sense — moving.', 'Copy that.', 'Smart call, on it.'],
    nope: ['Not optimal, but okay.', 'Risky... fine.'],
  },
};
// Marquee characters get their own unmistakable one-liners (overrides personality).
const CHAR_COMMS_FLAVOR = {
  rager:    { ok: ['FINE! WHATEVER!', 'UGH, OKAY!'], nope: ['HECK NO!', 'ARE YOU KIDDING ME?!', 'NO! IT\'S THE LAG!'] },
  duckguy:  { ok: ['Quack!', 'Quack quack!'],         nope: ['Quack.', '...quack?'] },
  bot47:    { ok: ['Affirmative.', 'Executing.', 'Beep. Compliance.'], nope: ['Negative.', 'Command rejected.'] },
  bot604:   { ok: ['Probability favorable. Moving.', 'Acknowledged.'], nope: ['Probability unfavorable.', 'Computing... no.'] },
  goat:     { ok: ['ez', 'watch the GOAT'],           nope: ['lol no, skill issue', 'nah, I carry'] },
  ghost:    { ok: ['...moving.', '...'],              nope: ['...no.', '...'] },
  shadow:   { ok: ['...on it.', '...'],               nope: ['...no.'] },
  kingchaos:{ ok: ['BOW, then YES!', 'A KINGLY yes!'], nope: ['A king obeys NO ONE!', 'No. I do as I please.'] },
  ragebaiter:{ ok: ['...fine.'],                      nope: ['No.', 'No.', 'Hard no.'] },
  panicpanda:{ ok: ['OKAY OKAY OKAY!', 'AAAH FINE!'], nope: ['I CAN\'T! TOO SCARY!', 'NO NO NO!'] },
  professional:{ ok: ['Copy. Executing.', 'Affirmative.'], nope: ['Negative.'] },
  thesweat: { ok: ['Already warmed up. Go.', 'Locked in.'], nope: ['That\'s griefing, no.'] },
  dramaqueen:{ ok: ['For YOU, anything!', 'The DRAMA — fine!'], nope: ['How DARE you ask!', 'Absolutely NOT!'] },
};
function pickComms(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function reactAllyBotsToComms(playerSaid) {
  const cmd = COMMAND_PHYSICAL[playerSaid];
  if (!cmd) return;
  const nearbyAllies = gameBots
    .filter(b => !b.dead && b.team === 'ally')
    .map(b => ({ b, d: Math.hypot(b.x - camera.position.x, b.z - camera.position.z) }))
    .filter(x => x.d < 30)
    .sort((a,b) => a.d - b.d);
  nearbyAllies.forEach((x, i) => {
    setTimeout(() => {
      const flavor = PERSONALITY_COMMS[x.b.personality] || PERSONALITY_COMMS.tactician;
      const charF  = x.b.charId && CHAR_COMMS_FLAVOR[x.b.charId];
      // Comply if the HP gate passes AND their personality doesn't refuse this order.
      let willComply = x.b.hp >= (cmd.hp || 0);
      if (willComply && cmd.type && flavor.refuseTypes.includes(cmd.type) && Math.random() < 0.7) {
        willComply = false; // in-character refusal
      }
      const reply = pickComms((charF || flavor)[willComply ? 'ok' : 'nope']);
      showBotSpeech(x.b, reply, 2000, willComply ? '#88ccff' : '#ffaa66', true);
      pushChatLine(`${players[x.b.id]?.name || 'Ally'}: ${reply}`, willComply ? '#88ccff' : '#ffaa66');
      // Physical reaction: set command override only if they actually agreed.
      if (willComply && cmd.type) {
        x.b._commandOverride = {
          type: cmd.type,
          until: Date.now() + cmd.duration,
          // For cover_player + fallback we need the target position
          coverPos: { x: camera.position.x, z: camera.position.z },
        };
      }
    }, 400 + i * 250);
  });
}

// 🛡️ XSS defense: escape HTML before any user-controlled string hits innerHTML,
// and only accept a real hex color (otherwise it could break out of a style attr).
function escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function safeColor(c) {
  return (typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c)) ? c : '#ffffff';
}
// Comms and character chat land in the same left-hand feed as everything else (#29).
function pushChatLine(text, color) {
  pushFeedLine(text, '', color || '#fff', false, true);
}
function reactAllyBotsToFreeChat(playerSaid) {
  if (!playerSaid || !gameStarted) return;
  const nearbyAllies = gameBots
    .filter(b => !b.dead && b.team === 'ally')
    .map(b => ({ b, d: Math.hypot(b.x - camera.position.x, b.z - camera.position.z) }))
    .filter(x => x.d < 24)
    .sort((a,b) => a.d - b.d)
    .slice(0, 2);
  if (!nearbyAllies.length) return;
  const text = String(playerSaid).toLowerCase();
  let pool = ['Copy.', 'Got it.', 'I am with you.', 'On it.'];
  if (/\b(help|backup|cover|save|heal)\b/.test(text)) pool = ['Coming!', 'Hold on!', 'Covering you!', 'I got you.'];
  else if (/\b(push|rush|attack|go)\b/.test(text)) pool = ['Pushing!', 'Right behind you.', 'Taking space.', 'Let us go.'];
  else if (/\b(run|retreat|fall back|hide)\b/.test(text)) pool = ['Falling back.', 'Good call.', 'Resetting.', 'Backing up.'];
  else if (/\b(no|stop|wait|stay)\b/.test(text)) pool = ['Holding.', 'Waiting.', 'Stopping.', 'Okay, okay.'];
  nearbyAllies.forEach((x, i) => {
    setTimeout(() => {
      if (!x.b || x.b.dead) return;
      const reply = pickComms(pool);
      showBotSpeech(x.b, reply, 1800, '#88ccff', true);
      pushChatLine(`${players[x.b.id]?.name || 'Ally'}: ${reply}`, '#88ccff');
    }, 350 + i * 280);
  });
}
// ── Bot speech bubbles: bots say what they're thinking ───────────────────
// Lines library per reason. Each picks a random variation.
const BOT_THOUGHTS = {
  // Flee reasons
  low_hp:       ["I'm hurt!", "Need to retreat!", "Falling back!", "I'm dying!"],
  reloading:    ["Reloading!", "Cover me!", "One sec!"],
  frosted:      ["I'm freezing!", "Can't move!", "Cold!!"],
  panic:        ["Where'd that come from?!", "Get me outta here!", "AAAAH!"],
  outnumbered:  ["Too many of them!", "Need backup!", "Outnumbered!"],
  last_one:     ["Need backup...", "Just me left...", "This is bad."],
  player_buffed:["He's buffed up!", "Wait for it to wear off!", "Don't engage!"],
  scary_close:  ["Stay back from that!", "Keep distance!", "That'll shred me!"],
  losing_trade: ["He's better than me!", "Reset, reset!", "Bad trade!"],
  outmatched:   ["He's full HP!", "Bad fight!", "Need to reset!"],
  // Charge reasons
  finisher:     ["GOING FOR THE KILL!", "He's almost dead!", "Finish him!"],
  punish_reload:["He's reloading!", "ATTACK NOW!", "Free kill!"],
  slowed_target:["He's frozen!", "Easy target!", "Get him while he's slow!"],
  airborne:     ["He's in the air!", "Sitting duck!", "Catch him mid-air!"],
  team_advantage:["Push together!", "Team push!", "We got him!"],
  dps_lead:     ["I outgun him!", "Rush him!", "I got the better gun!"],
  aggressor_push:["Push!", "Get close!", "In your face!"],
  opportunistic:["Got him on the ropes!", "Pressing the advantage!", "Now's the time!"],
  // States
  melee_charge: ["MELEE!", "RAAAH!", "INCOMING!"],
  cover:        ["Behind cover!", "Hiding!", "Wait..."],
  spotted:      ["I see him!", "Target!", "There!"],
  killed_enemy: ["GOT ONE!", "Down!", "Kill confirmed!"],
  // Personality flavor
  sniper_idle:  ["Holding position", "Long range", "Scoping in"],
  camper_idle:  ["Holding here", "Defensive"],
  aggressor_idle:["Where are you...", "Hunting", "Come out!"],
};

// Show a speech bubble over a bot for `duration` ms with the given text
function showBotSpeech(bot, text, duration = 2200, color = '#fff', force = false) {
  if (!bot || bot.dead) return;
  // Throttle: don't replace if same text shown recently, and rate-limit per bot
  const now = Date.now();
  if (!force && bot._lastSpeechAt && now - bot._lastSpeechAt < 1800) return;
  bot._lastSpeechAt = now;
  // Create or reuse the bubble div
  if (!bot._bubble) {
    const div = document.createElement('div');
    div.className = 'bot-speech';
    div.style.cssText = 'position:fixed;pointer-events:none;user-select:none;z-index:9500;'
      + 'background:rgba(20,20,20,0.85);color:#fff;font-family:Arial,sans-serif;font-size:13px;'
      + 'padding:5px 10px;border-radius:10px;border:2px solid #fff;white-space:nowrap;'
      + 'transform:translate(-50%,-100%);transition:opacity 0.25s;text-shadow:none;'
      + 'box-shadow:0 2px 6px rgba(0,0,0,0.4);';
    document.body.appendChild(div);
    bot._bubble = div;
  }
  bot._bubble.textContent = text;
  bot._bubble.style.color = color;
  bot._bubble.style.opacity = '1';
  bot._bubble.style.display = 'block';
  bot._bubbleHideAt = now + duration;
}

// Pick a random thought line for a reason key
function pickThought(key) {
  const lines = BOT_THOUGHTS[key];
  if (!lines || !lines.length) return null;
  return lines[Math.floor(Math.random() * lines.length)];
}

// A real player's chat, as a bubble over their head (both teams, and the lobby). Unlike a bot's line it is not drawn through
// walls: saying something must not show the other team where you are hiding.
const PLAYER_SPEECH = new Map();                             // id -> { id, _bubble, _bubbleHideAt }
function showPlayerSpeech(id, text, color) {
  if (!id || id === myId || !remoteMeshes[id]) return;
  let who = PLAYER_SPEECH.get(id);
  if (!who) { who = { id, person: true }; PLAYER_SPEECH.set(id, who); }
  showBotSpeech(who, text, 6000, color, true);
  if (who._bubble) who._bubble.setAttribute('data-no-i18n', '');          // their own words, never translated
}
function speechHidden(head) {                                // is there a wall between the camera and that head?
  const way = head.clone().sub(camera.position), far = way.length(), ray = new THREE.Ray(camera.position, way.normalize()), hit = new THREE.Vector3();
  return wallColliders.some(box => ray.intersectBox(box, hit) && hit.distanceTo(camera.position) < far - 0.4);
}
// Update bubble positions + hide expired ones
const _speechAt = new THREE.Vector3();
function updateBotSpeech(dt) {
  const now = Date.now();
  for (const [id, who] of PLAYER_SPEECH) {
    if (remoteMeshes[id] && (who._bubbleHideAt || who._bubble?.style.opacity !== '0')) continue;
    who._bubble?.remove(); PLAYER_SPEECH.delete(id);                       // gone, or done talking
  }
  const keep = bot => {
    if (!bot._bubble) return;
    if (bot.dead || (bot._bubbleHideAt && now >= bot._bubbleHideAt)) {
      bot._bubble.style.opacity = '0';
      bot._bubbleHideAt = 0;
      // Fully hide after fade
      setTimeout(() => { if (bot._bubble && (!bot._bubbleHideAt || Date.now() >= bot._bubbleHideAt - 1)) bot._bubble.style.display = 'none'; }, 250);
      return;
    }
    // Position over the bot's head
    const mesh = remoteMeshes[bot.id];
    if (!mesh) { bot._bubble.style.display = 'none'; return; }
    _speechAt.copy(mesh.position).y += 2.05;   // crown is 1.78 (#53)
    const sc = worldToScreen(_speechAt);
    if (!sc || (bot.person && (!mesh.visible || speechHidden(_speechAt)))) { bot._bubble.style.display = 'none'; return; }
    bot._bubble.style.display = 'block';
    bot._bubble.style.left = sc.x + 'px';
    bot._bubble.style.top  = sc.y + 'px';
  };
  gameBots.forEach(keep); PLAYER_SPEECH.forEach(keep);
}

// Comprehensive "should this bot flee?" check — returns null OR a reason string.
// Applies to hard/expert. Multiple conditions trigger retreat.
function botShouldFlee(bot, dist) {
  if (!bot.difficulty || (bot.difficulty !== 'hard' && bot.difficulty !== 'expert')) return null;
  const playerHp = players[myId]?.hp ?? 300;
  const targetingPlayer = !isDead;
  // EXPERT bots are confident — much stricter flee thresholds. They want to fight, not run.
  const expert = bot.difficulty === 'expert', nm = !!bot.nightmare;      // 😈 a Nightmare bot values staying alive: it retreats earlier
  if (nm && window.NM) { const f = NM.fleeDecision(bot, dist); if (f !== undefined) return f; }   // 😈 finish a weak enemy; do not turn back on a runner
  const lowHpThresh    = nm ? 100 : expert ? 45  : 75;   // sub-15% expert / sub-25% hard
  const panicDmg       = nm ? 70 : expert ? 100 : 40;   // huge burst required for expert panic
  const outnumThresh   = expert ? 3   : 2;    // need 3 enemies close before expert flees
  const outnumHp       = expert ? 110 : 180;
  const lastOneHp      = expert ? 90  : 200;
  const losingHits     = nm ? 3 : expert ? 5   : 3;
  const outmatchedHp   = nm ? 120 : expert ? 80  : 130;
  // 1. Critical HP
  if (bot.hp < lowHpThresh) return 'low_hp';
  // 2. Reloading → seek cover
  if (bot.reloadUntil && Date.now() < bot.reloadUntil && !nm) return 'reloading';   // (a Nightmare bot swaps guns instead of hiding to reload)
  // 3. Frost-slowed badly
  if ((bot.frostSlow || 100) < 60) return 'frosted';
  // 4. Heavy damage spike
  if (bot._recentDmg && (Date.now() - bot._lastBigHit < 1500) && bot._recentDmg > panicDmg) return 'panic';
  // 5. Genuinely outnumbered (3+ for expert, 2+ for hard)
  let enemiesNearMe = 0;
  for (const ob of gameBots) {
    if (ob.dead || ob.team === bot.team || ob.id === bot.id) continue;
    const d = Math.hypot(ob.x - bot.x, ob.z - bot.z);
    if (d < 18) enemiesNearMe++;
  }
  if (enemiesNearMe >= outnumThresh && bot.hp < outnumHp) return 'outnumbered';
  // 6. Last one standing — expert only flees if also low HP
  const livingAllies = gameBots.filter(b => b.team === bot.team && !b.dead && b.id !== bot.id);
  if (livingAllies.length === 0 && bot.hp < lastOneHp && bot.team === 'enemy') return 'last_one';
  // 7. Player buffed — only HARD bots flee from this; EXPERT plays around it
  if (!expert && targetingPlayer && typeof abilityBuff !== 'undefined' && abilityBuff && (abilityBuff.dmgMult > 1.2 || abilityBuff.trackingBoost)) return 'player_buffed';
  // 8. Scary close weapon at close range — still applies to expert (chainsaw really would kill them)
  if (targetingPlayer && dist < 10 && typeof playerHasScaryCloseWeapon === 'function' && playerHasScaryCloseWeapon()) return 'scary_close';
  // 9. Losing trade — requires more consecutive hits for expert
  if (targetingPlayer && bot._consecutiveHits >= losingHits) return 'losing_trade';
  // 10. Outmatched — only matters at very low HP for expert
  if (targetingPlayer && playerHp >= 280 && bot.hp < outmatchedHp) return 'outmatched';
  return null;
}

// Inverse of botShouldFlee — bot has a clear advantage and should aggressively close the distance.
// Returns null OR a reason string. Hard/expert only.
function botShouldCharge(bot, dist) {
  if (!bot.difficulty || (bot.difficulty !== 'hard' && bot.difficulty !== 'expert')) return null;
  const playerHp = players[myId]?.hp ?? 300;
  const expert = bot.difficulty === 'expert';
  // Hard veto: never charge into a scary close weapon (chainsaw, flamethrower, shotgun, etc.)
  if (typeof playerHasScaryCloseWeapon === 'function' && playerHasScaryCloseWeapon()) return null;
  // Expert is willing to commit at lower HP (90 vs 130)
  const minChargeHp = expert ? 90 : 130;
  if (bot.hp < minChargeHp) return null;
  // 1. Player critically low HP — expert pushes at 90, hard at 60
  if ((expert ? playerHp < 90 : playerHp < 60) && !isDead) return 'finisher';
  // 2. Player is reloading — punish (expert has slightly more lenient ammo check)
  if (typeof reloading !== 'undefined' && reloading && bot.botAmmo > (expert ? 1 : 3)) return 'punish_reload';
  // 3. Player is frost-slowed
  if (playerFrostSlow < (expert ? 80 : 70)) return 'slowed_target';
  // 4. Airborne
  if (typeof slamState !== 'undefined' && slamState && slamState.vel > 3) return 'airborne';
  // 5. Numbers advantage — for expert, 2+ allies near is enough even with player allies alive
  let alliesNearMe = 0;
  for (const ob of gameBots) {
    if (ob.dead || ob.team !== bot.team || ob.id === bot.id) continue;
    if (Math.hypot(ob.x - bot.x, ob.z - bot.z) < 20) alliesNearMe++;
  }
  const playerAlliesAlive = gameBots.filter(b => b.team !== bot.team && !b.dead).length;
  if (alliesNearMe >= 2 && (expert ? playerAlliesAlive <= alliesNearMe : playerAlliesAlive === 0)) return 'team_advantage';
  // 6. DPS lead — expert pushes at 1.2x, hard at 1.5x
  if (typeof currentWeapon !== 'undefined' && currentWeapon && bot.hp >= (expert ? 160 : 200)) {
    const playerDPS = WEAPON_DPS_CACHE[currentWeapon.id] || 150;
    if (bot.dps > playerDPS * (expert ? 1.2 : 1.5)) return 'dps_lead';
  }
  // 7. Aggressor personality push — expert lowers HP requirement
  if (bot.personality === 'aggressor' && bot.hp >= (expert ? 140 : 180) && dist < 18 && dist > 3) return 'aggressor_push';
  // 8. EXPERT-ONLY: opportunistic push when player is at < 200 HP and we have >220 HP
  if (expert && !isDead && playerHp < 200 && bot.hp > 220 && dist < 20 && dist > 4) return 'opportunistic';
  return null;
}

// Does this bot have a clear advantage to win a close-range brawl with the player?
// Requires multiple criteria to all favor the bot — otherwise it should back away.
function hasCloseRangeAdvantage(bot) {
  if (typeof currentWeapon === 'undefined' || !currentWeapon) return true; // no player weapon → no risk
  const playerDPS = WEAPON_DPS_CACHE[currentWeapon.id] || 150;
  const playerHp = players[myId]?.hp ?? 300;
  const botClass = classifyWeapon(bot.weaponId);
  const playerClass = classifyWeapon(currentWeapon.id);
  // Strong DPS lead OR a close-range weapon advantage AND not at a HP disadvantage
  const dpsLead   = bot.dps > playerDPS * 1.2;
  const classLead = botClass === 'close' && playerClass !== 'close';
  const hpLead    = bot.hp >= playerHp;
  return (dpsLead || classLead) && hpLead;
}

// ── Crossbow hold-charge state ─────────────────────────────────────────────
let crossbowCharging   = false;
let crossbowChargeStart = 0;

// ── Grenade wind-up & throw state ─────────────────────────────────────────
let grenadeWindupT = 1;       // 1 = idle
let grenadeWindupModel = null;
let fragCook = null;
const GRENADE_WINDUP_DUR = 620; // ms of animation, excluding the held pose

// World-space grenades (physics objects, not camera-children)
const activeGrenades = [];
const GRENADE_GRAVITY = 16; // m/s²
const GRENADE_FUSE    = 3000; // ms before detonation

// Mobile joystick direction (-1..1), read by updateMovement
let joyDir = { x: 0, y: 0 }, joyActive = false;

// Per-weapon ammo pools (so switching preserves ammo)
const weaponAmmo = WEAPONS.map(w => ({ ammo: w.mag, reserve: w.reserve }));
const supportUses = SUPPORT_ITEMS.map(s => s.uses);
const supportRechargeUntil = {};

// ── Three.js setup ─────────────────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
// At the screen's real sharpness, up to 2: a 3x phone would paint more than twice as much for nothing you can see.
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.domElement.classList.add('game-view');
document.body.appendChild(renderer.domElement);
renderer.domElement.style.touchAction = 'none'; // prevent iOS scroll/zoom on canvas

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 40, 120);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 200);
camera.position.set(0, 1.65, 0);

const _mHSL = { h: 0, s: 0, l: 0 }, _mSpec = { h: 0, s: 0, l: 0 };
