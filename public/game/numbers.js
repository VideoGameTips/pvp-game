// ── Damage drop-off by range ────────────────────────────────────────────────
// Full damage up to `near` metres, then a straight line down to `min` at `far`. server.js decides, and holds the same curves (tools/verify-tables.js).
const FALLOFF_POINTBLANK = { near: 7,  far: 18,  min: 0.02 };
const FALLOFF_FLAME      = { near: 5,  far: 13,  min: 0.08 };
const FALLOFF_SMG        = { near: 11, far: 36,  min: 0.24 };
const FALLOFF_MACHINEPISTOL = { near: 8, far: 28, min: 0.18 };
const FALLOFF_AKIMBO = { near: 10, far: 32, min: 0.30 };   // two pistols: better than a machine pistol at range, nowhere near a rifle
const FALLOFF_AR         = { near: 28, far: 70,  min: 0.55 };
const FALLOFF_ARENA_AR   = { near: 34, far: 82,  min: 0.78 };
const FALLOFF_LMG        = { near: 22, far: 65,  min: 0.48 };
const FALLOFF_MINIGUN    = { near: 12, far: 40,  min: 0.25 };
const FALLOFF_SIDEARM    = { near: 18, far: 50,  min: 0.45 };
const FALLOFF_HEAVY_PISTOL = { near: 32, far: 82, min: 0.70 };
const FALLOFF_MARKSMAN   = { near: 42, far: 100, min: 0.78 };
const FALLOFF_SNIPER     = { near: 60, far: 135, min: 0.92 };
const FALLOFF_ENERGY     = { near: 24, far: 64,  min: 0.58 };
const FALLOFF_PAINT      = { near: 14, far: 34,  min: 0.25 };
const FALLOFF_NONE       = { near: 9999, far: 9999, min: 1 };
function computeWeaponFalloff(w) {
  const pellets = w.pellets || 1;
  const speed = w.bulletSpeed || 100;
  const dmg = w.damage || 0;
  const mag = w.mag || 1;
  const auto = !!w.auto;
  const rate = w.fireRate || 100;
  let f;
  if (w.maxRange && w.maxRange <= 14) f = FALLOFF_FLAME;
  else if (pellets >= 4) f = FALLOFF_POINTBLANK;
  else if (speed <= 75 && !auto && dmg >= 45) f = FALLOFF_NONE;
  else if (!auto && speed >= 185 && mag <= 10 && dmg >= 80) f = FALLOFF_SNIPER;
  else if (!auto && speed >= 145 && dmg >= 55) f = FALLOFF_MARKSMAN;
  else if (auto && mag >= 100) f = FALLOFF_LMG;
  else if (auto && rate <= 80 && speed < 170) f = FALLOFF_SMG;
  else if (!auto && dmg >= 70) f = FALLOFF_HEAVY_PISTOL;
  else if (!auto) f = FALLOFF_SIDEARM;
  else f = FALLOFF_AR;
  if (w.falloffLift) f = { ...f, min: Math.min(1, f.min + w.falloffLift) };
  return f;
}
const WEAPON_FALLOFF = Object.fromEntries(WEAPONS.map(w => [w.id, computeWeaponFalloff(w)]));
Object.assign(WEAPON_FALLOFF, {
  sg8: FALLOFF_POINTBLANK, shorty: FALLOFF_POINTBLANK, sawed_off: FALLOFF_POINTBLANK,
  boomstick: FALLOFF_POINTBLANK, storm_bloom: FALLOFF_POINTBLANK,
  flamethrower: FALLOFF_NONE,
  mp40: FALLOFF_SMG, p90: { ...FALLOFF_SMG, min: 0.50 }, vector: { near: 14, far: 44, min: 0.32 }, smart_smg: FALLOFF_SMG,
  swarm_rifle: FALLOFF_SMG, painter_beam: FALLOFF_SMG, prism_engine: FALLOFF_SMG, p90_spec: FALLOFF_SMG,
  vanguard: FALLOFF_AR, sentinel: FALLOFF_MARKSMAN, enforcer: { near: 32, far: 78, min: 0.65 }, warden: FALLOFF_LMG, longbow: FALLOFF_SNIPER,
  spectre: { near: 12, far: 40, min: 0.28 }, outlaw: FALLOFF_POINTBLANK, breach: FALLOFF_POINTBLANK,
  guardian: FALLOFF_SIDEARM, ironclad: FALLOFF_HEAVY_PISTOL, sidewinder: FALLOFF_SIDEARM, phantom: FALLOFF_SIDEARM,
  raptor: { near: 10, far: 34, min: 0.22 }, bulldog: { near: 34, far: 80, min: 0.72 }, tempest: FALLOFF_MACHINEPISTOL,
  machine_pistol: FALLOFF_MACHINEPISTOL, asmg9: FALLOFF_MACHINEPISTOL, glock18: FALLOFF_MACHINEPISTOL, machine_revolver: FALLOFF_MACHINEPISTOL,
  rpd: FALLOFF_LMG, mg42: FALLOFF_LMG, chain_gun: FALLOFF_LMG, gau19: FALLOFF_LMG, mk44: FALLOFF_LMG,
  minigun: FALLOFF_MINIGUN, m134: FALLOFF_MINIGUN,
  ak20: FALLOFF_AR, burst: { near: 31, far: 76, min: 0.68 }, cyroclasm: FALLOFF_AR,
  freeze_gun: FALLOFF_AR, plasma_carbine: FALLOFF_AR, arc_rifle: FALLOFF_AR, flechette: FALLOFF_AR,
  burst_cannon: FALLOFF_AR, twin_ar: FALLOFF_AR, m4_commando: FALLOFF_AR, m12: { near: 5, far: 15, min: 0.02 }, energy_rifle: FALLOFF_NONE, mosquito: FALLOFF_NONE, riftmaker: FALLOFF_NONE, resonator: { near: 8, far: 24, min: 0.25 }, afterimage: FALLOFF_NONE, volt_arc: FALLOFF_NONE, corkscrew: FALLOFF_NONE, thorncaster: FALLOFF_NONE, gravity_cannon: FALLOFF_NONE, glassmaker: FALLOFF_AR, auto_revolver: FALLOFF_AR,
  xm7: { near: 38, far: 96, min: 0.72 }, hkmp7: FALLOFF_SMG, m4a1_arena: FALLOFF_ARENA_AR,
  paintball: FALLOFF_PAINT, nail_gun: FALLOFF_PAINT, sticker_blaster: FALLOFF_PAINT,
  srx: FALLOFF_SNIPER, railgun: FALLOFF_SNIPER, coilgun: FALLOFF_SNIPER, amr: FALLOFF_SNIPER, barrett: FALLOFF_SNIPER,
  lever: FALLOFF_MARKSMAN, m1_garand: FALLOFF_MARKSMAN, air_rifle: FALLOFF_MARKSMAN, harpoon_gun: FALLOFF_SNIPER,
  revolver: FALLOFF_HEAVY_PISTOL, hand_cannon: FALLOFF_HEAVY_PISTOL, duelist_pistol: FALLOFF_HEAVY_PISTOL,
  desert_eagle: FALLOFF_HEAVY_PISTOL, m1911: FALLOFF_HEAVY_PISTOL, gunslinger: FALLOFF_POINTBLANK, akimbo: FALLOFF_AKIMBO,
  pistol: FALLOFF_SIDEARM, five_seven: FALLOFF_SIDEARM, twin_burst: FALLOFF_SIDEARM, mauser: FALLOFF_SIDEARM, snub_revolver: FALLOFF_SIDEARM,
  throwing_knives: FALLOFF_SIDEARM, taser: FALLOFF_SIDEARM, gatecrasher: FALLOFF_SIDEARM,
  gatecrasher_slug: FALLOFF_MARKSMAN, gatecrasher_beam: FALLOFF_NONE, continuum: FALLOFF_HEAVY_PISTOL,
  phase_rifle: FALLOFF_AR, phase_rifle_ph: FALLOFF_AR, chrono_pistol: FALLOFF_SIDEARM,
  lancer: FALLOFF_MARKSMAN, laser_pointer: { near: 20, far: 90, min: 0.85 },
  event_horizon: FALLOFF_ENERGY, storm_core: FALLOFF_ENERGY, abs_zero: FALLOFF_ENERGY,
  quantum_repeater: FALLOFF_ENERGY, pulse_needle: FALLOFF_ENERGY, magnetar: FALLOFF_MARKSMAN,
  void_harvester: FALLOFF_MARKSMAN, solar_lance: FALLOFF_LMG, arc_torrent: FALLOFF_LMG, slingshot: FALLOFF_LMG,
  crossbow: FALLOFF_NONE, grenade_launcher: FALLOFF_NONE, boombow: FALLOFF_NONE, flare: FALLOFF_NONE,
  gravity_launcher: FALLOFF_NONE, potato_cannon: FALLOFF_NONE, mortar_rifle: FALLOFF_NONE,
  firework_launcher: FALLOFF_NONE, seismic_hammer: FALLOFF_NONE, signal_pistol: FALLOFF_NONE,
  throwing_axes: FALLOFF_NONE, nebula_mortar: FALLOFF_NONE, rpg: FALLOFF_NONE, bazooka: FALLOFF_NONE,
  javelin_launcher: FALLOFF_NONE, cyroclasm_laser: FALLOFF_NONE, frost_blaster: FALLOFF_NONE, storm_bloom_ball: FALLOFF_NONE,
  storm_bloom_aura: FALLOFF_NONE, rad_pulse:FALLOFF_NONE, fission_disc:FALLOFF_NONE,
});
function falloffMultiplier(weaponId, dist) {
  if(weaponId==='rad_pulse'||weaponId==='rad_pulse_dot')return 1;
  const f = WEAPON_FALLOFF[weaponId];
  if (!f || dist == null) return 1;
  if (dist <= f.near) return 1;
  if (dist >= f.far) return f.min;
  const t = (dist - f.near) / (f.far - f.near);
  return 1 - t * (1 - f.min);
}

// 🥊 COMBO MODE / DEFAULT MODE. In combo mode the Sledge, Fists, Battle Axe, Sabre, Bat, Frying Pan, Riot Shield and Spear turn E into a chain (hop → spin → slam, ...).
// In default mode they keep the one regular ability they always had. Each of the eight carries both: `ability` answers with
// whichever the mode picks (see the loop under the table), so the HUD, the shop and the cooldowns all follow without knowing.
let MELEE_COMBO_MODE = true;
try { MELEE_COMBO_MODE = localStorage.getItem('pvp_melee_combo') !== '0'; } catch (e) {}
// 🗄️ ARCHIVED (the owner's call, for now): the combos are switched off for everyone but admin accounts, who still have them (and the mode switch);
// everyone else has each weapon's regular ability, as before. Everything stays in the code: set this to false to give the combos back to everybody.
const COMBOS_ARCHIVED = true;
function combosAvailable() { if (!COMBOS_ARCHIVED) return true; try { return !!(currentUser && currentUser.isAdmin); } catch (e) { return false; } }   // (currentUser is declared far below: this can run before it exists)

const MELEE_ITEMS = [
  { id: 'bat',        name: 'Bat',        type: 'Melee',       damage: 50, range: 2.1, cooldown: 520,
    knockbackOnHit: 6, // every swing shoves the target back, not just the ability
    ability: { name: 'Bat Combo', cd: 1500, desc: 'E swing · E backswing · E home run', type: 'melee_combo',
      comboCd: 1500, comboWindow: 1200, comboPartialCd: 700,
      combo: [
        { name: 'SWING', kind: 'swing', lock: 300, ms: 300, anim: 'sweep', fwd: 2.5, power: 1.25, whip: 0.07, whoosh: 0.85, slash: { roll: 0.35, dir: 1, size: 1.1 }, aoe: { id: 'bat_swing', radius: 3.0, arc: 0.15, damage: 32, knock: 6, launch: 1, color: 0xffe0b0 } },
        { name: 'BACKSWING', kind: 'swing', lock: 300, ms: 300, anim: 'sweepL', fwd: 2.5, power: 1.35, whip: -0.08, whoosh: 0.8, slash: { roll: -0.35, dir: -1, size: 1.1 }, aoe: { id: 'bat_back', radius: 3.0, arc: 0.15, damage: 38, knock: 7, launch: 1, color: 0xffe0b0 } },
        { name: 'HOME RUN', kind: 'swing', lock: 560, ms: 640, anim: 'homerun', delay: 300, fwd: 3, power: 2.2, whip: 0.2, kick: 0.06, kickMs: 480, whoosh: 0.6, impact: 'heavy', slash: { roll: 0.1, dir: 1, size: 1.8, ms: 280 }, aoe: { id: 'bat_homerun', radius: 3.8, arc: 0, damage: 70, knock: 26, launch: 9, color: 0xffffff } },
      ] },
    plainAbility: { name: 'Crowd Clear', cd: 9000, desc: 'Forward charge · rising swing · 100 dmg · massive knockback', type: 'bat_crowd_clear', damage: 100, speed: 22, launchVel: 14, knockback: 34 } },
  { id: 'sabre',      name: 'Sabre',      type: 'Melee',       damage: 45, range: 2.4, cooldown: 620,
    ability: { name: 'Sabre Combo', cd: 1500, desc: 'E lunge · E cross slash · E rising slash', type: 'melee_combo',
      comboCd: 1500, comboWindow: 1200, comboPartialCd: 700,
      combo: [
        { name: 'LUNGE', kind: 'dash', lock: 340, distance: 6, dashTime: 0.2 },
        { name: 'CROSS SLASH', kind: 'swing', lock: 340, ms: 380, anim: 'slashX', delay: 90, fwd: 4, sound: 'melee_blade', power: 1.4, whip: 0.09, whoosh: 1.5, slash: { roll: 0.75, dir: 1, size: 1.3 }, aoe: { id: 'sabre_slash', radius: 3.2, arc: 0.2, damage: 40, knock: 3, launch: 2, color: 0xcfe8ff } },
        { name: 'RISING SLASH', kind: 'uppercut', anim: 'slashUp', lock: 360, ms: 420, id: 'sabre_rise', damage: 55, up: 8, hop: 2.5, reach: 3.0, popVel: 9, color: 0xe0f0ff, power: 1.5, whip: -0.05, kick: 0.07, kickMs: 360, whoosh: 1.6, slash: { roll: -0.75, dir: -1, size: 1.3 } },
      ] },
    plainAbility: { name: 'Lunge',        cd: 7000,  desc: 'Dash forward · hit all in path', type: 'melee_lunge', distance: 6 } },
  { id: 'frying_pan', name: 'Frying Pan', type: 'Melee',       damage: 100, range: 1.8, cooldown: 900, windupMs: 300, lingerMs: 200,   // one swing is a third of a life: it comes down 0.3 s after you click and stays dangerous for 0.2 s more (see meleeStrike)
    ability: { name: 'Pan Combo', cd: 1500, desc: 'E clang · E clang · E DONG (the last one pops them up)', type: 'melee_combo',
      comboCd: 1500, comboWindow: 1200, comboPartialCd: 700,
      combo: [
        { name: 'CLANG', kind: 'swing', lock: 280, ms: 280, anim: 'sweep', power: 1.2, whip: 0.06, whoosh: 1.25, impact: 'heavy', slash: { roll: 0.3, dir: 1, size: 1.0 }, aoe: { id: 'pan_clang', radius: 2.8, arc: 0.2, damage: 18, knock: 2, launch: 1.5, color: 0xffffaa } },
        { name: 'CLANG', kind: 'swing', lock: 280, ms: 280, anim: 'sweepL', power: 1.3, whip: -0.07, whoosh: 1.3, impact: 'heavy', slash: { roll: -0.3, dir: -1, size: 1.0 }, aoe: { id: 'pan_clang', radius: 2.8, arc: 0.2, damage: 22, knock: 2, launch: 1.5, color: 0xffffaa } },
        { name: 'DONG', kind: 'chop', anim: 'dong', ms: 620, lock: 560, delay: 250, power: 1.9, kick: -0.14, kickMs: 420, whoosh: 1.0, impact: 'heavy', slash: { roll: 1.57, dir: 1, size: 1.4 }, aoe: { id: 'pan_dong', radius: 3.4, arc: 0, damage: 50, knock: 5, launch: 9, color: 0xffffaa } },
      ] },
    plainAbility: { name: 'Pan Clang', cd: 8500,  desc: 'AOE clang · 3 m · 28 dmg · pop-up', type: 'melee_pulse', radius: 3.0, damage: 28, knockback: 2.2, launchVel: 7, color: 0xffffaa } },
  { id: 'sledge',     name: 'Sledge',     type: 'Heavy Melee', damage: 70, range: 1.9, cooldown: 900,
    ability: { name: 'Sledge Combo', cd: 1500, desc: 'E hop · E 360° spin · E backflip slam (110, more from higher up) · already in the air: E slams down', type: 'melee_slam', radius: 5, damage: 110, slamDamage: 110, leap: 16.5, leapForward: 4.5, dive: 32,
      heightScale: { ref: 2.4, perM: 0.12, min: 0.5, max: 2 },      // the damage grows with the drop: ×1 at a hop's height (the combo's own), up to ×2 from ~11 m
      airSlam: true,                                                // pressed in the air with no chain going: straight down, as it always was
      comboCd: 1500, comboWindow: 1200, comboPartialCd: 700,
      combo: [
        { name: 'HOP', kind: 'hop', ms: 420, lock: 320, hop: 10.5, fwd: 3, aoe: { id: 'sledge_hop', radius: 2.6, damage: 20, knock: 2, launch: 4, color: 0xffcc88 } },
        { name: '360° SPIN', kind: 'spin', ms: 460, lock: 400, hang: 280, aoe: { id: 'sledge_spin', radius: 3.8, damage: 40, knock: 4, launch: 6, color: 0xffaa55 } },
        { name: 'BACKFLIP SLAM', kind: 'slam', flip: true, dive: 32 },
      ] },
    plainAbility: { name: 'Ground Slam', cd: 12000, desc: 'Leap 10 m up · hang · slam down · AOE 4m · about 120 dmg from the top (80 from 5.7 m)', type: 'melee_slam', radius: 4, damage: 80, slamDamage: 80, leap: 24.7, leapForward: 4.5, dive: 30,   // 24.7 m/s up at GRAVITY 30 peaks at 10 m (it was 22.1 for GRAVITY 24; change it with gravity)
      heightScale: { ref: 5.7, perM: 0.12, min: 0.5, max: 2 } } },   // the height rule is as it was, so the higher leap is a harder slam: 80 x (1 + 0.12 x 4.3) = about 121
  { id: 'spear',      name: 'Spear',      type: 'Reach Melee', damage: 50, range: 3.0, cooldown: 760,
    ability: { name: 'Spear Combo', cd: 1500, desc: 'E thrust · E sweep · E skewer', type: 'melee_combo',
      comboCd: 1500, comboWindow: 1200, comboPartialCd: 700,
      combo: [
        { name: 'THRUST', kind: 'swing', lock: 340, ms: 360, anim: 'thrust', delay: 100, fwd: 5, sound: 'melee_blade', power: 1.5, whoosh: 1.4, aoe: { id: 'spear_thrust', radius: 3.8, arc: 0.8, damage: 40, knock: 4, launch: 1, color: 0xdde6ee } },
        { name: 'SWEEP', kind: 'spin', ms: 460, lock: 400, hang: 0, aoe: { id: 'spear_sweep', radius: 3.6, damage: 38, knock: 4, launch: 3, color: 0xdde6ee, power: 1.4 } },
        { name: 'SKEWER', kind: 'chop', anim: 'skewer', ms: 620, lock: 560, delay: 260, power: 1.9, kick: -0.12, kickMs: 400, whoosh: 1.3, impact: 'heavy', aoe: { id: 'spear_skewer', radius: 3.6, arc: 0.3, damage: 65, knock: 5, launch: 5, color: 0xffffff } },
      ] },
    plainAbility: { name: 'Throw Spear',  cd: 700, desc: 'Hurl a spear · 85 dmg · 5 a life · each one stays where it lands and blocks the way', type: 'melee_throw' } },
  { id: 'katana',     name: 'Katana',     type: 'Melee',       damage: 65, range: 2.8, cooldown: 480,
    ability: { name: 'Deflect',      cd: 4000, desc: '1s · reflect bullets · every hit blocked adds 0.1s', type: 'melee_deflect', duration: 1000, extendPerHit: 100, maxExtend: 2000 } },
  { id: 'baguette',   name: 'Baguette',   type: 'Melee',       damage: 28, range: 2.0, cooldown: 300,
    ability: { name: 'Eat It',       cd: 10000, desc: 'Munch the baguette · restore 40 HP', type: 'melee_eat', heal: 40 } },
  { id: 'knife',      name: 'Knife',      type: 'Melee',       damage: 80, range: 4, arc: .15, high: 2, botRange: 1.6, cooldown: 380,      // it reaches very far, to nearly either side of you and well above and below; in a bot's hand it is as it was (botRange)
    ability: { name: 'Backstab',  cd: 1250, desc: 'In the back: out at once, several at a time · elsewhere: a normal blow', type: 'melee_instakill' } },
  { id: 'chainsaw',   name: 'Chainsaw',   type: 'Heavy Melee', damage: 45, range: 1.9, cooldown: 150,
    ability: { name: 'Rev Up',       cd: 0, desc: 'HOLD E · +50% movement speed · 2.5× auto-swings · burns fuel', type: 'melee_revup', hold: true, autoMs: 60, fuelDrain: 12, moveBoost: 1.5 } },
  { id: 'lightsabre', archived: true, name: 'Lightsabre', type: 'Melee · Jedi',  damage: 72, range: 2.5, cooldown: 420, doubleJump: true,
    ability: { name: 'Parry',        cd: 10000, desc: '1.5s · absorb all incoming bullets · DOUBLE JUMP', type: 'melee_parry', duration: 1500 } },
  { id: 'riot_shield',name: 'Riot Shield',type: 'Shield',      damage: 18, range: 1.7, cooldown: 700, shield: true,
    ability: { name: 'Shield Combo', cd: 1500, desc: 'E bash · E charge · E shield slam', type: 'melee_combo', radius: 3.4, damage: 50, slamDamage: 50, leap: 11, leapForward: 3, dive: 28,
      comboCd: 1500, comboWindow: 1200, comboPartialCd: 700,
      combo: [
        { name: 'BASH', kind: 'swing', lock: 320, ms: 340, anim: 'bash', delay: 80, fwd: 4, sound: 'melee_heavy', power: 1.6, kick: -0.04, kickMs: 300, whoosh: 0.7, impact: 'heavy', aoe: { id: 'shield_bash', radius: 2.8, arc: 0.3, damage: 25, knock: 9, launch: 1, color: 0xaaccff } },
        { name: 'CHARGE', kind: 'dash', lock: 380, type: 'melee_charge', weaponId: 'shield_charge', distance: 6, dashTime: 0.2 },
        { name: 'SHIELD SLAM', kind: 'slam', dive: 28 },
      ] },
    plainAbility: { name: 'Shield Charge',cd: 9000,  desc: 'Charge forward · ram enemies · 60 dmg', type: 'melee_charge', distance: 7, damage: 60 } },
  { id: 'screwdriver', archived: true,name: 'Screwdriver',type: 'Melee',       damage: 20, range: 1.5, cooldown: 220,
    ability: { name: 'Spin Mode',    cd: 15000, desc: '3s · auto-damage nearby foes · 180 dmg/s', type: 'melee_spin', duration: 3000 } },
  // ── New melees ───────────────────────────────────────────────────────────
  { id: 'crowbar', archived: true,    name: 'Crowbar',    type: 'Utility Melee', damage: 32, range: 1.8, cooldown: 320,
    ability: { name: 'Vault Pry',    cd: 7000,  desc: 'Movement only · vault forward and up', type: 'melee_mobility', speed: 18, up: 8, color: 0xccaa66 } },
  { id: 'fire_axe', archived: true,   name: 'Fire Axe',   type: 'Heavy Melee',   damage: 85, range: 2.0, cooldown: 950,
    ability: { name: 'Hellfire Swing', cd: 13000, desc: 'AOE flame swing · 4 m · 90 dmg + burn', type: 'melee_slam', radius: 4, damage: 90, leap: 13, leapForward: 4, dive: 28 } },
  { id: 'nunchucks', archived: true,  name: 'Nunchucks',  type: 'Melee',         damage: 22, range: 1.9, cooldown: 180,
    ability: { name: 'Combo Frenzy', cd: 10000, desc: '2 s · ×2 swing speed · ×1.5 dmg', type: 'melee_revup', duration: 2000, autoMs: 100, lunge: 0.7 } },
  { id: 'umbrella', archived: true,   name: 'Umbrella',   type: 'Shield',        damage: 18, range: 1.8, cooldown: 600, shield: true,
    ability: { name: 'Gust Hop', cd: 9000,  desc: 'Movement only · floaty hop + side drift', type: 'melee_mobility', speed: 12, side: 8, up: 10, color: 0xaaccff } },
  { id: 'yoyo', archived: true,       name: 'Yo-Yo',      type: 'Reach Melee',   damage: 30, range: 3.5, cooldown: 500,
    ability: { name: 'Loop the World', cd: 11000, desc: '3 m spin · auto-hit nearby foes · 150 dmg/s', type: 'melee_spin', duration: 2500 } },
  // The Battle Axe: E spins a full circle as you rush forward, taking everyone around you with it.
  { id: 'combat_axe', name: 'Battle Axe', type: 'Heavy Melee',   damage: 78, range: 2.2, cooldown: 820,
    ability: { name: 'Axe Combo', cd: 1500, desc: 'E whirlwind · E upper cut · E hop & whirl · E final slash', type: 'melee_spinslash', distance: 6, dashTime: 0.30, damage: 55, reach: 2.8, spins: 1,
      comboCd: 1500, comboWindow: 1200, comboPartialCd: 700,
      combo: [
        { name: 'WHIRLWIND', kind: 'whirl', lock: 520, distance: 6, dashTime: 0.30, damage: 55, reach: 2.8, spins: 1 },
        { name: 'UPPER CUT', kind: 'uppercut', lock: 380, ms: 420, id: 'axe_upper', damage: 45, up: 8, hop: 2.5, reach: 3.2, popVel: 10, color: 0xddeeff },
        { name: 'HOP & WHIRL', kind: 'spin', ms: 520, lock: 460, hop: 7.5, hang: 300, aoe: { id: 'axe_airwhirl', radius: 3.4, damage: 50, knock: 3.5, launch: 5, color: 0xddeeff } },
        { name: 'FINAL SLASH', kind: 'chop', ms: 520, lock: 520, delay: 170, aoe: { id: 'axe_chop', radius: 3.6, arc: 0.1, damage: 70, knock: 5, launch: 4, color: 0xffffff } },
      ] },
    plainAbility: { name: 'Whirlwind', cd: 11000, desc: 'Spin 720° and dash 10 m · hits everyone around you · 85 dmg', type: 'melee_spinslash', distance: 10, dashTime: 0.34, damage: 85, reach: 2.8, spins: 2 } },
  { id: 'shock_baton', archived: true,name: 'Shock Baton',type: 'Melee',         damage: 32, range: 2.0, cooldown: 300,
    ability: { name: 'Static Burst', cd: 9000,  desc: 'AOE zap · 3.4 m · 30 dmg · pop-up', type: 'melee_pulse', radius: 3.4, damage: 30, knockback: 1.8, launchVel: 5, color: 0xffff44 } },
  // ── 😈 P2W melees ────────────────────────────────────────────────────────
  { id: 'titan_hammer', archived: true, name: 'Titan Hammer', type: 'Heavy AOE',  damage: 95, range: 2.3, cooldown: 700,
    aoeOnSwing: 3, // every swing hits in 3m AOE
    ability: { name: 'Earthquake',   cd: 14000, desc: 'Knock down all enemies in 6 m · 120 dmg', type: 'melee_slam', radius: 6, damage: 120, leap: 15, leapForward: 4, dive: 32 } },
  { id: 'vampire_blade', archived: true,name: 'Vampire Blade', type: 'Lifesteal Melee', damage: 52, range: 2.2, cooldown: 480,
    healOnHit: 20, // heals 20 HP per landed swing
    ability: { name: 'Blood Frenzy', cd: 12000, desc: '4 s · double lifesteal (40/hit)', type: 'melee_revup', duration: 4000, lifestealMult: 2, autoMs: 150, lunge: 0.9 } },
  // ── The Classic ──────────────────────────────────────────────────────────
  { id: 'fists',      name: 'Fists',      type: 'Boxing', damage: 50, range: 2.2, cooldown: 1000 / 3, hitboxRadius: .65,
    dual: true, // two separate fists, thrown alternately — not one box sliding sideways
    ability: { name: 'Boxing Combo', cd: 1500, desc: 'E uppercut · E rising cross · E ground pound', type: 'melee_uppercut', damage: 50, up: 8.5, hop: 3.5, reach: 2.6, popVel: 9, color: 0xffd9a0,
      radius: 3.4, slamDamage: 60, leap: 12, leapForward: 3, dive: 28,
      comboCd: 1500, comboWindow: 1200, comboPartialCd: 700,
      combo: [
        { name: 'UPPERCUT', kind: 'uppercut', lock: 300, ms: 400, damage: 50, up: 8.5, hop: 3.5, reach: 2.6, popVel: 9, color: 0xffd9a0 },
        { name: 'RISING CROSS', kind: 'cross', lock: 300, ms: 320, lift: 4.5, fwd: 4, aoe: { id: 'fists_cross', radius: 3, arc: 0.3, damage: 35, knock: 4, launch: 3, color: 0xffe0b0 } },
        { name: 'GROUND POUND', kind: 'slam', dive: 28 },
      ] },
    plainAbility: { name: 'Uppercut', cd: 6000, desc: 'Rising punch · launches you up · 50 dmg and a pop-up if it lands', type: 'melee_uppercut', damage: 50, up: 8.5, hop: 3.5, reach: 2.6, popVel: 9, color: 0xffd9a0 } },
  // ── 🪖 ADMIN MELEES (locked behind unlock codes) ─────────────────────────
  // ── 🆕 More melees — batch 4 ─────────────────────────────────────────────
  { id: 'brass_knuckles', name: 'Brass Knuckles', type: 'Punch',     damage: 28, range: 1.5, cooldown: 200,
    dual: true,
    ability: { name: 'Shoulder Rush', cd: 8000, desc: 'Dash ram · 4.5 m · 45 dmg', type: 'melee_charge', distance: 4.5, damage: 45 } },
  { id: 'hatchet',        name: 'Hatchet',        type: 'Throwable Melee', damage: 50, range: 1.9, cooldown: 480,
    ability: { name: 'Throw Hatchet', cd: 11000, desc: 'Hurl · 90 dmg · weapon gone until CD', type: 'melee_throw' } },
  { id: 'machete',        name: 'Machete',        type: 'Bleed Melee', damage: 56, range: 2.4, cooldown: 520,
    bleedOnHit: { dps: 8, dur: 4000, radius: 0.8, color: 0xaa0000 },
    ability: { name: 'Slash Combo',cd: 10000, desc: '2.5 s · auto-slash, lunging forward · every hit bleeds', type: 'melee_revup', duration: 2500, autoMs: 170, lunge: 1.1 } },
  { id: 'cane',           name: 'Walking Cane',   type: 'Reach Melee', damage: 30, range: 2.2, cooldown: 440,
    ability: { name: 'Yank',       cd: 8000,  desc: 'Pull target 4 m toward you + 30 dmg', type: 'melee_pull', distance: 4, damage: 30 } },
  { id: 'cricket_bat',    name: 'Launching Melee', type: 'Melee', damage: 42, range: 2.3, cooldown: 540,
    launchOnHit: 8, // every hit pops target up
    ability: { name: 'Homerun',    cd: 9500,  desc: 'AOE launch · 3.6 m · 42 dmg', type: 'melee_pulse', radius: 3.6, damage: 42, knockback: 3.5, launchVel: 12, color: 0xffee88 } },
  { id: 'pipe',           name: 'Lead Pipe',      type: 'Chain Melee', damage: 44, range: 2.0, cooldown: 500,
    chainOnHit: { radius: 2.5, mult: 0.5 }, // splash damages nearby
    ability: { name: 'Bonk',       cd: 8000,  desc: 'Next hit deals 2× dmg + chains',    type: 'melee_heavy' } },
  { id: 'wrench',         name: 'Wrench',         type: 'Utility Melee', damage: 36, range: 1.8, cooldown: 380,
    ability: { name: 'Quick Fix', cd: 8000, desc: 'Movement only · repair-hop backward', type: 'melee_mobility', speed: -14, up: 7, color: 0xffdd88 } },
  { id: 'shovel',         name: 'Shovel',         type: 'AOE Melee', damage: 55, range: 2.2, cooldown: 620,
    ability: { name: 'Ground Slam',cd: 11000, desc: 'Leap · slam · 4 m AOE knockback · 65 dmg', type: 'melee_slam', radius: 4, damage: 65, leap: 12.5, leapForward: 4, dive: 28 } },
  { id: 'golf_club',      name: 'Golf Club',      type: 'Launching Melee', damage: 40, range: 2.4, cooldown: 500,
    launchOnHit: 6,
    ability: { name: 'Fore!',      cd: 9000,  desc: 'AOE drive · 3.4 m · 40 dmg · huge launch', type: 'melee_pulse', radius: 3.4, damage: 40, knockback: 4.5, launchVel: 15, color: 0xffffff } },
  { id: 'tennis_racket',  name: 'Tennis Racket',  type: 'Reflect Melee', damage: 26, range: 2.2, cooldown: 360,
    ability: { name: 'Backhand',   cd: 8000,  desc: '2 s · deflect incoming bullets',    type: 'melee_deflect', duration: 2000 } },
  { id: 'fire_poker',     name: 'Fire Poker',     type: 'Burn Melee', damage: 38, range: 2.6, cooldown: 460,
    burnOnHit: { dps: 7, dur: 4000, radius: 1.2, color: 0xff6622 },
    ability: { name: 'Fire Sweep', cd: 9500,  desc: 'AOE flame sweep · 3.5 m · 38 dmg', type: 'melee_pulse', radius: 3.5, damage: 38, knockback: 2.4, launchVel: 4, color: 0xff6622 } },
  { id: 'meat_cleaver',   name: 'Meat Cleaver',   type: 'Vampiric Melee', damage: 60, range: 1.7, cooldown: 540,
    lifestealOnHit: 10,
    ability: { name: 'Butcher',    cd: 10000, desc: '3 s · auto-chop, charging forward · double lifesteal', type: 'melee_revup', duration: 3000, lifestealMult: 2, autoMs: 190, lunge: 1.3 } },
  // ── 🌌 SCI-FI P2W MELEES ──────────────────────────────────────────────────
  { id: 'phase_blade', archived: true,   name: 'Phase Blade',     type: 'Phasing Melee',  damage: 90, range: 2.6, cooldown: 380, doubleJump: true,
    ability: { name: 'Ghost Dash', cd: 9000,  desc: 'Dash 7 m through enemies · 110 dmg', type: 'melee_lunge', distance: 7, damage: 110 } },
  { id: 'gravity_hammer', archived: true,name: 'Gravity Hammer',  type: 'Heavy AOE',      damage: 110, range: 2.3, cooldown: 700, doubleJump: true,
    aoeOnSwing: 3.5,
    ability: { name: 'Singularity Slam', cd: 14000, desc: 'Slam · 6 m AOE · 130 dmg · huge launch', type: 'melee_slam', radius: 6, damage: 130, knockback: 5, launchVel: 14, color: 0xaa88ff, leap: 17.5, leapForward: 3, dive: 34 } },
  { id: 'volt_whip', archived: true,     name: 'Volt Whip',       type: 'Long Electric',  damage: 50, range: 4.0, cooldown: 420,
    chainOnHit: { radius: 3.0, mult: 0.6 },
    ability: { name: 'Thunder Lash', cd: 11000, desc: '3 s spin · chain electric hits', type: 'melee_spin', duration: 3000 } },
  { id: 'karambit',   name: 'Karambit',     type: 'Admin · Combat Knife', damage: 80, range: 1.6, cooldown: 200,
    adminItem: true,
    ability: { name: 'Stealth Stab', cd: 1250,  desc: 'In the back: out at once, several at a time · elsewhere: a normal blow', type: 'melee_instakill' } },
  { id: 'bayonet',    name: 'Trench Bayonet', type: 'Admin · Reach Knife', damage: 100, range: 3.0, cooldown: 320,
    adminItem: true,
    ability: { name: 'Charge!',      cd: 8000,  desc: 'Dash 7 m + 130 dmg ram', type: 'melee_charge', distance: 7, damage: 130 } },
  { id: 'tomahawk',   name: 'Tactical Tomahawk', type: 'Admin · Throwable Axe', damage: 120, range: 2.0, cooldown: 700,
    adminItem: true,
    ability: { name: 'Throw Tomahawk', cd: 11000, desc: 'Hurl · 180 dmg · weapon gone until CD', type: 'melee_throw' } },
  { id: 'ots04',      name: 'OTs-04 Bayonet', type: 'Admin · Spetsnaz Blade', damage: 90, range: 1.8, cooldown: 240,
    adminItem: true,
    ability: { name: 'Spetsnaz Combo', cd: 8000,  desc: '3 s · auto-stab combo, lunging forward', type: 'melee_revup', duration: 3000, autoMs: 120, lunge: 0.8 } },
  { id: 'garrote',    name: 'Spec-Ops Garrote', type: 'Admin · Silent Kill', damage: 9999, range: 1.5, cooldown: 1200,
    adminItem: true,
    ability: { name: 'Lights Out',   cd: 16000, desc: '5 s · all hits instakill', type: 'melee_revup', duration: 5000, autoMs: 240, lunge: 0.8 } },
  { id: 'scythe', name: 'Scythe', type: 'Movement Reaper', damage: 58, range: 2.7, cooldown: 560,
    // Reap Dash goes where you are pointing, up and down included, and covers twice what it did (about 13 m, now 26).
    ability: { name: 'Reap Dash', cd: 4200, desc: 'Movement dash · twice as far · goes where you aim, up included', type: 'melee_mobility', speed: 30, side: 0, up: 3.5, color: 0x99ffe8, aimDash: true, distance: 26, dashTime: 0.42 } },
  // Meteor Hammer: the weighted-chain weapon of old China, flung rather than swung. At a person it wraps and reels
  // them in; at a wall, a ceiling or the floor it bites, and the chain hauls YOU there.
  { id: 'chain_hammer', name: 'Chain Maul', type: 'Chain Melee', damage: 85, range: 10, cooldown: 1100,
    ability: { name: 'Meteor Hammer', cd: 7000, desc: 'Fling the weight 12 m: hit a person and they are reeled in (60 dmg); hit a surface and the chain hauls you there', type: 'melee_meteor', range: 12, damage: 60, pull: 24, root: 900, color: 0xffcc66 } },
  // Trowel: a light chop, and one ability: a line of bricks (public/trowel-wall.js). Cover, a climb, a blocked doorway, an escape.
  { id: 'trowel', name: 'Trowel', type: 'Builder Melee', damage: 40, range: 1.8, cooldown: 420,
    ability: { name: 'Brick Wall', cd: 9000, desc: 'Throw up a line of bricks in front of you: cover, something to climb on, a blocked doorway, an escape', type: 'melee_wall' } },
];
// The eight with a chain: `ability` is the combo while combo mode is on, and `plainAbility` (what they had before) when it is off.
for (const _it of MELEE_ITEMS) {
  if (!_it.plainAbility) continue;
  const _chain = _it.ability;
  Object.defineProperty(_it, 'ability', { enumerable: true, configurable: true, get() { return (MELEE_COMBO_MODE && combosAvailable()) ? _chain : this.plainAbility; } });
}
// Switch the mode. Refused in the middle of a move (a combo chain, a slam, a dash), so it can't be used to dodge a cooldown.
function setMeleeComboMode(on) {
  on = !!on;
  if (on === MELEE_COMBO_MODE) return true;
  if (!combosAvailable()) return false;                          // archived: only admin accounts may switch
  if (meleeCombo || meleeSlam || meleeDash || batCrowdCharge) return false;
  MELEE_COMBO_MODE = on;
  try { localStorage.setItem('pvp_melee_combo', on ? '1' : '0'); } catch (e) {}
  return true;
}
function toggleMeleeComboMode() {
  if (!combosAvailable()) { pushFeedLine('Combos are archived', 'for now: every melee has its regular ability', '#ffcc66', false); return false; }
  const to = !MELEE_COMBO_MODE;
  if (!setMeleeComboMode(to)) { pushFeedLine('Finish the move first', 'then switch combo / default mode', '#ffcc66', false); return false; }
  pushFeedLine(to ? 'COMBO MODE' : 'DEFAULT MODE', to ? 'Sledge · Fists · Axe · Sabre · Bat · Pan · Shield · Spear: E chains a combo' : 'E is each melee\'s regular ability', '#ffcc66', false);
  try { updateAbilityHUD(); } catch (e) {}
  return true;
}
// A slam hits harder the further you fall to it: ×1 at the ability's own reference drop, +12% per metre above it, −12% per metre below,
// held between `min` and `max` (the server allows a sledge override up to 228, and ×2 of the combo's 110 is 220).
function slamHeightMult(ab, drop) {
  const hs = ab && ab.heightScale;
  if (!hs) return 1;
  return Math.max(hs.min ?? 0.5, Math.min(hs.max ?? 2, 1 + (drop - hs.ref) * hs.perM));
}

// ── 📦 What the skin cases cost ─────────────────────────────────────────────
const SKIN_ONLY_WEAPON_IDS = new Set(['twin_ar', 'swarm_rifle']);
const SKIN_ONLY_MELEE_IDS = new Set([
  'brass_knuckles', 'hatchet', 'machete', 'cane', 'cricket_bat', 'pipe',
  'wrench', 'shovel', 'golf_club', 'tennis_racket', 'fire_poker', 'meat_cleaver',
]);
for (const w of WEAPONS) if (SKIN_ONLY_WEAPON_IDS.has(w.id)) w.skinOnly = true;
// Archived: out of the shop, the loadout, the rankings, the bundles and the bots' hands. Its row, model, skins and code stay: take the flag away and it is back.
for (const m of MELEE_ITEMS) if (SKIN_ONLY_MELEE_IDS.has(m.id)) m.skinOnly = true;

// 🎨 Skins change how a weapon LOOKS, never what it does. Real ones are models of their own (MODEL_SKINS). These two tables are what is left of the
// first, painted ones: the picker, the cases and the kill feed still read them, and what players own stays theirs.
// 🗄️ Skins made before the Light 50 are archived (shop-catalog.js): they leave the picker and the cases, and a gun that wore one goes back to stock.
const skinIsLive = id => PVP_SHOP_CATALOG.skinLive(id);
function dropArchivedEquips(map) { for (const k of Object.keys(map)) if (!skinIsLive(map[k])) delete map[k]; return map; }
const BASIC_GUN_STAT_SKINS = [
  { id: 'stock', weapon: 'ak20', name: 'Stock', rarity: 'stock', sw: ['#282b33', '#b08964'],
    blurb: 'However it left the factory.', stats: {} },
];

const BASIC_MELEE_SKINS = [];

const GUN_STAT_SKINS_BY_WEAPON = {};
for (const s of BASIC_GUN_STAT_SKINS) if (skinIsLive(s.id)) (GUN_STAT_SKINS_BY_WEAPON[s.weapon] ||= []).push(s);
const MELEE_SKINS_BY_BASE = {};
for (const s of BASIC_MELEE_SKINS) if (skinIsLive(s.id)) (MELEE_SKINS_BY_BASE[s.skinFor] ||= []).push(s);
const GEN1_SKIN_DEFS = [
  ...BASIC_GUN_STAT_SKINS.filter(s => s.id !== 'stock'),
  ...BASIC_MELEE_SKINS,
];
const GEN1_SKIN_BY_ID = Object.fromEntries(GEN1_SKIN_DEFS.map(s => [s.id, s]));

let equippedGunStatSkins = (() => {
  try { return dropArchivedEquips(JSON.parse(localStorage.getItem('pvp_gun_stat_skins') || '{}') || {}); } catch (e) { return {}; }
})();
let equippedMeleeSkins = (() => {
  try { return dropArchivedEquips(JSON.parse(localStorage.getItem('pvp_melee_skins') || '{}') || {}); } catch (e) { return {}; }
})();
function saveSkinEquips() {
  try { localStorage.setItem('pvp_gun_stat_skins', JSON.stringify(equippedGunStatSkins)); } catch (e) {}
  try { localStorage.setItem('pvp_melee_skins', JSON.stringify(equippedMeleeSkins)); } catch (e) {}
}
function ownedSkinIds() {
  if (currentUser?.isAdmin) return new Set(GEN1_SKIN_DEFS.map(s => s.id));
  return new Set(currentUser?.skinInventory || []);
}
function ownedSkinCountFor(defs) {
  if (currentUser?.isAdmin) return defs.length;
  const owned = ownedSkinIds();
  return defs.filter(s => owned.has(s.id)).length;
}
function ownsSkin(id) {
  return !id || id === 'stock' || currentUser?.isAdmin || ownedSkinIds().has(id);
}
function gunStatSkinFor(weaponId) {
  const want = equippedGunStatSkins[weaponId];
  if (!ownsSkin(want)) return null;
  return BASIC_GUN_STAT_SKINS.find(s => s.weapon === weaponId && s.id === want) || null;
}
// Only these keys of a skin's stats count: no skin can ever be a balance change.
const COSMETIC_SKIN_KEYS = ['bulletColor', 'bulletSize', 'randomBulletColor', 'tracerStyle'];
function cosmeticOnly(stats) {
  const out = {};
  if (stats) for (const k of COSMETIC_SKIN_KEYS) if (stats[k] !== undefined) out[k] = stats[k];
  return out;
}
function effectiveGunStats(w) {
  const skin = w && gunStatSkinFor(w.id);
  if (!skin) return w;
  return Object.assign({}, w, cosmeticOnly(skin.stats), {
    baseId: w.id,
    skinId: skin.id,
    skinName: skin.name,
    // NOT skin.damageId: routing a skin to its own server damage entry is
    // exactly how a cosmetic becomes a stat change.
    damageId: w.id,
  });
}
function meleeSkinFor(baseId) {
  const want = equippedMeleeSkins[baseId];
  if (!ownsSkin(want)) return null;
  return BASIC_MELEE_SKINS.find(s => s.skinFor === baseId && s.id === want) || null;
}
function effectiveMeleeItem(base) {
  const skin = base && meleeSkinFor(base.id);
  if (!skin) return base;
  // Melee skins are cosmetic too: a new name and look, never a new weapon.
  return Object.assign({}, base, cosmeticOnly(skin.stats), {
    id: skin.id,
    baseId: base.id,
    skinId: skin.id,
    name: skin.name,
    type: skin.type || base.type,
    ability: base.ability,
  });
}
function equippedMeleeItem() {
  return effectiveMeleeItem(MELEE_ITEMS[selectedMeleeIdx]);
}
function displayWeaponName(w) {
  const skin = w && gunStatSkinFor(w.id);
  return skin && skin.id !== 'stock' ? `${w.name} · ${skin.name}` : (w ? w.name : '—');
}
function displayMeleeName(m) {
  const skin = m && meleeSkinFor(m.id);
  return skin ? `${m.name} · ${skin.name}` : (m ? m.name : '—');
}

const SUPPORT_ITEMS = [
  { id: 'frag', name: 'Frag Grenade', type: 'Explosive', uses: 2, damage: 80, cooldown: 900, bulletSpeed: 56, bulletColor: 0x4d7f36, bulletSize: 0.14 },
  { id: 'medkit', name: 'Medkit', type: 'Rechargeable Heal', uses: 1, recharge: true, heal: 100, healTime: 2500, cooldown: 35000 },
  { id: 'stim', name: 'Stim Shot', type: 'Quick Heal', uses: 2, heal: 22, cooldown: 650 },
  { id: 'smoke', name: 'Smoke Bomb', type: 'Utility', uses: 2, damage: 0, cooldown: 700, bulletSpeed: 48, bulletColor: 0xcccccc, bulletSize: 0.18 },
  { id: 'blink_pearl', name: 'Blink Pearl', type: 'Teleport', uses: 2, blink: 10, cooldown: 900 },
  { id: 'ammo_fountain', name: 'Ammo Fountain', type: 'Resupply', uses: 1, refill: 0.65, cooldown: 1000 },
  { id: 'confetti_cannon', archived: true, name: 'Confetti Cannon', type: 'Chaos', uses: 3, damage: 8, burst: 14, spread: 0.85, cooldown: 520, bulletSpeed: 76, randomBulletColor: true, bulletSize: 0.055 },
  { id: 'moon_mine', name: 'Moon Mine', type: 'Floaty Bomb', uses: 2, damage: 65, cooldown: 800, bulletSpeed: 32, bulletColor: 0xbca7ff, bulletSize: 0.16, proximityRadius: 4 },
  { id: 'rubber_duck', name: 'Rubber Duck', type: 'Bouncer', uses: 7, damage: 18, cooldown: 360, bulletSpeed: 68, bulletColor: 0xffe55c, bulletSize: 0.12 },
  { id: 'black_hole_seed', name: 'Black Hole Seed', type: 'Void', uses: 1, damage: 52, blackHole: true, cooldown: 1300, bulletSpeed: 36, bulletColor: 0x4b0082, bulletSize: 0.20 },
  { id: 'glitch_cube', archived: true, name: 'Glitch Cube', type: 'Wild Card', uses: 2, damage: 42, burst: 5, spread: 0.55, cooldown: 780, bulletSpeed: 92, randomBulletColor: true, bulletSize: 0.10 },
  { id: 'vampire_syringe', archived: true, name: 'Vampire Syringe', type: 'Risk Heal', uses: 2, heal: 35, selfDamage: 10, cooldown: 700 },
  // ── New supports ─────────────────────────────────────────────────────────
  { id: 'adrenaline', name: 'Adrenaline Pack', type: 'Buff', uses: 1, cooldown: 1500, speedBuff: 1.6, reloadBuff: 0.5, buffDur: 5000 },
  { id: 'tripwire', archived: true, name: 'Tripwire', type: 'Trap', uses: 2, damage: 60, cooldown: 1100, bulletSpeed: 30, bulletColor: 0xff3344, bulletSize: 0.05, isTripwire: true },
  { id: 'hologram', archived: true, name: 'Hologram Decoy', type: 'Decoy', uses: 1, cooldown: 2000, decoyDur: 8000 },
  { id: 'magnet_mine', archived: true, name: 'Magnet Mine', type: 'Magnet', uses: 2, damage: 40, cooldown: 900, bulletSpeed: 36, bulletColor: 0xff8844, bulletSize: 0.12, magnetRadius: 5 },
  { id:'bounce_pad',name:'Jump Pad',type:'Mobility',uses:2,infinite:true,cooldown:900,damage:0,      // never runs out: stuck to whatever you aim at (field-utilities.js)
    launchHeight:18,launchForward:12 },
  // ── 3rd-batch supports ───────────────────────────────────────────────────
  { id: 'hunter_drone', archived: true, name: 'Hunter Drone', type: 'Drone', uses: 1, damage: 100, cooldown: 1200, droneDur: 10000, droneRange: 25 },
  { id: 'emp_grenade', archived: true, name: 'EMP Grenade', type: 'Disable', uses: 2, damage: 25, cooldown: 950, bulletSpeed: 50, bulletColor: 0x66ccff, bulletSize: 0.12, empRadius: 6, empDur: 4000 },
  { id: 'sticky_charge', archived: true, name: 'Sticky Charge', type: 'Explosive', uses: 2, damage: 120, cooldown: 850, bulletSpeed: 40, bulletColor: 0xff5555, bulletSize: 0.10, stickyFuse: 1500 },
  // ── 😈 P2W supports ──────────────────────────────────────────────────────
  { id: 'orbital_strike', archived: true, name: 'Orbital Strike', type: 'Doom', uses: 1, damage: 250, radius: 8, cooldown: 2000, delay: 2000 },
  { id: 'guardian_drone', archived: true, name: 'Guardian Drone', type: 'Auto Turret', uses: 1, damage: 14, fireRate: 100, droneDur: 10000, cooldown: 1500 },
  { id: 'nano_shield', archived: true, name: 'Nano Shield', type: 'Auto Heal', uses: 1, healPerSec: 20, shieldDur: 6000, cooldown: 1800 },
  // ── 😈 Lazy weapons batch ─────────────────────────────────────────────────
  { id: 'air_grenade', archived: true, name: 'Air Grenade', type: 'Launch', uses: 2, damage: 15, cooldown: 950, bulletSpeed: 50, bulletColor: 0xaaccff, bulletSize: 0.11, launchVel: 14, launchRadius: 4 },
  { id: 'land_mine', name: 'Land Mine', type: 'Trap', uses: 2, damage: 298, cooldown: 1100, mineRadius: 1.8, launchVel: 16 },
  { id: 'air_blaster', name: 'Air Blaster', type: 'Knockback · No Damage', uses: 5, damage: 0, cooldown: 750, airBlast: true, range: 13, cone: 0.74, launchVel: 11, pushVel: 24 },
  { id: 'grapple_hook', name: 'Grapple Hook', type: 'Movement · Pull', uses: 1, recharge: true, damage: 0, cooldown: 3500, grapple: true, range: 36, pullVel: 34, liftVel: 7, enemyPull: 16 },
  // ── 🪖 ADMIN UTILITIES (locked behind unlock codes) ──────────────────────
  // ── 🆕 More utilities — batch 4 ──────────────────────────────────────────
  { id:'flashbang_basic',name:'Flashbang',type:'Flash',uses:2,damage:0,cooldown:900,
    bulletSpeed:22,bulletColor:0xffffff,bulletSize:.10,blindDur:5000,stunRadius:28,fuseMs:1500 },
  { id: 'proximity_mine', archived: true,  name: 'Proximity Mine', type: 'Trap',     uses: 2, damage: 70, cooldown: 1100, bulletSpeed: 30, bulletColor: 0xff5555, bulletSize: 0.06, isTripwire: true },
  { id: 'dynamite', archived: true,        name: 'Dynamite Bundle', type: 'Explosive', uses: 2, damage: 120, cooldown: 1200, bulletSpeed: 48, bulletColor: 0xdd4422, bulletSize: 0.13 },
  { id: 'drone_strike', archived: true,    name: 'Mini Drone Strike', type: 'Doom',  uses: 1, damage: 140, radius: 5, cooldown: 1800, delay: 1500 },
  { id: 'healing_pulse', archived: true,   name: 'Healing Pulse', type: 'Heal',      uses: 1, heal: 60, cooldown: 1500 },
  { id: 'teleport_beacon', archived: true, name: 'Teleport Beacon', type: 'Teleport', uses: 1, blink: 12, cooldown: 1200 },
  { id: 'cloak', archived: true,           name: 'Cloak',         type: 'Buff',      uses: 1, cooldown: 1800, speedBuff: 1.3, buffDur: 4000 },
  { id: 'berserker_serum', archived: true, name: 'Berserker Serum', type: 'Buff',    uses: 1, cooldown: 1800, speedBuff: 1.4, reloadBuff: 0.6, buffDur: 4000 },
  { id: 'taser_grenade', archived: true,   name: 'Taser Grenade', type: 'Disable',   uses: 2, damage: 15, cooldown: 950, bulletSpeed: 50, bulletColor: 0x66ccff, bulletSize: 0.10, empRadius: 5, empDur: 3000 },
  { id: 'ink_bomb', archived: true,        name: 'Ink Bomb',      type: 'Utility',   uses: 2, damage: 0, cooldown: 800, bulletSpeed: 48, bulletColor: 0x111111, bulletSize: 0.18 },
  { id: 'siren', archived: true,           name: 'Distraction Siren', type: 'Decoy', uses: 1, cooldown: 2000, decoyDur: 6000 },
  { id: 'caltrops', archived: true,        name: 'Caltrops',      type: 'Trap',      uses: 3, damage: 30, cooldown: 700, bulletSpeed: 28, bulletColor: 0x888888, bulletSize: 0.05, isTripwire: true },

  // ── 🌌 SCI-FI P2W UTILITIES ─────────────────────────────────────────────
  { id: 'nano_swarm', archived: true,     name: 'Nano Swarm',     type: 'Heal Drone',   uses: 1, heal: 120, cooldown: 1800 },
  { id: 'warp_beacon', archived: true,    name: 'Warp Beacon',    type: 'Teleport',     uses: 2, blink: 20, cooldown: 1500 },
  { id: 'stasis_mine', archived: true,    name: 'Stasis Mine',    type: 'Time Trap',    uses: 2, damage: 20, cooldown: 1200, bulletSpeed: 30, bulletColor: 0x66ccff, bulletSize: 0.07, isTripwire: true, stunDur: 4000 },
  { id: 'specter_drone', archived: true,  name: 'Specter Drone',  type: 'Stealth Drone', uses: 1, damage: 160, cooldown: 1800, droneDur: 14000, droneRange: 32 },
  { id: 'quantum_barrier', archived: true,name: 'Quantum Barrier',type: 'Shield',       uses: 1, healPerSec: 12, shieldDur: 9000, cooldown: 2000 },

  // 🍔🇺🇸 Tasty heal
  { id: 'hamburger', archived: true,      name: 'All-American Burger', type: 'Heal · Tasty', uses: 2, heal: 75, cooldown: 1300 },

  // 🔥 Molotov — shatters into a lingering fire pool (reuses the burn-zone DOT)
  { id: 'molotov', name: 'Molotov Cocktail', type: 'Fire · Burn Zone', uses: 2, damage: 0, cooldown: 1100, bulletSpeed: 36, bulletColor: 0xff7722, bulletSize: 0.11, burnDps: 12, burnDur: 5000, burnRadius: 3.2 },
  // 💚 Heal Gun — heals you + mends nearby allies
  { id: 'heal_gun', archived: true, name: 'Heal Gun', type: 'Heal · Beam', uses: 2, heal: 70, cooldown: 1200, allyHeal: 50, allyHealRadius: 12 },
  // ⚡ Tesla Coil — stationary coil that zaps the nearest enemy on a timer
  { id: 'tesla_coil', archived: true, name: 'Tesla Coil', type: 'Deployable · Shock', uses: 1, damage: 16, cooldown: 1800, coilDur: 10000, coilRange: 8, fireRate: 450 },
  // 🧪 Acid Grenade — green goo pool that slows + lightly damages whoever stands in it
  { id: 'acid_grenade', name: 'Acid Grenade', type: 'Goo · Slow Pool', uses: 2, damage: 0, cooldown: 1100, bulletSpeed: 38, bulletColor: 0x88dd33, bulletSize: 0.12, burnDur: 6000, burnRadius: 3.2 },
  // 🐝 Bee Jar — release a swarm that homes the nearest enemy and stings repeatedly
  { id: 'bee_jar', name: 'Bee Jar', type: 'Swarm', uses: 1, damage: 5, cooldown: 1400, swarmDur: 8000, swarmRange: 30, fireRate: 320 },
  // 🔧 Mini Turret: a placed sentry that auto-zaps any enemy that wanders into range
  // (30 dps: 15 dmg every 500ms). It has its own HP and can be shot down — see
  // updateMiniTurrets, which checks the player's own bullets against it each frame.
  { id: 'mini_turret', name: 'Mini Turret', type: 'Deployable · Sentry', uses: 1, damage: 15, cooldown: 1800, turretDur: 30000, turretRange: 7, fireRate: 500, turretHp: 100 },

  { id: 'c4', name: 'C4 Charge', type: 'Admin · Explosive', uses: 2, damage: 200, cooldown: 1200, bulletSpeed: 40, bulletColor: 0x664433, bulletSize: 0.11, c4Detonate: true, adminItem: true },
  { id: 'claymore', name: 'Claymore Mine', type: 'Admin · Directional Mine', uses: 2, damage: 250, cooldown: 1100, claymoreRadius: 4, claymoreArc: 1.2, adminItem: true },
  { id: 'stun_grenade', name: 'M84 Stun Grenade', type: 'Admin · Flashbang', uses: 3, damage: 10, cooldown: 800, bulletSpeed: 56, bulletColor: 0xffffff, bulletSize: 0.10, stunDur: 4000, stunRadius: 8, adminItem: true },
  { id: 'thermite', name: 'Thermite Charge', type: 'Admin · Burn Zone', uses: 2, damage: 8, cooldown: 1000, bulletSpeed: 36, bulletColor: 0xff8822, bulletSize: 0.11, burnDps: 8, burnDur: 12000, burnRadius: 3.5, adminItem: true },
  { id: 'predator_uav', name: 'Predator UAV', type: 'Admin · Recon', uses: 1, cooldown: 2000, uavDur: 10000, adminItem: true },
  { id: 'care_package', name: 'Care Package', type: 'Admin · Random Drop', uses: 1, cooldown: 1500, adminItem: true },
  { id: 'tac_nuke', name: 'Tactical Nuke', type: 'Admin · Nuclear Strike', uses: 1, damage: 500, cooldown: 3000, nukeRadius: 25, nukeDelay: 5000, adminItem: true },   // (nukeRadius: dead inside it; farther out is the shock wave, radiation and half a flashbang. server.js mirrors it)
  { id: 'satchel', name: 'Satchel Charge', type: 'Remote Explosive', uses: 3, damage: 140, radius: 6, cooldown: 900, playerOnly: true,   // three charges, three out at a time (it was five, then two; server.js holds the same cap)
    ability: { name: 'Detonate', type: 'satchel_detonate', cd: 0 } },
  // The Freeze Ray used to be a secondary. It is a utility now: one ball of ice that freezes everybody within 5 m of where it goes off, for 3 s, and the next one 6 s later.
  // It is thrown as the old weapon's, so its hits still go out as 'frost_blaster' (cold.js).
  { id: 'freeze_ray', name: 'Freeze Ray', type: 'Cryo Launcher', uses: 1, recharge: true, damage: 25, cooldown: 6000, range: 48, radius: 5, playerOnly: true },
  { id:'bear_trap',name:'Bear Trap',type:'Trap',uses:2,damage:35,cooldown:1000,
    triggerRadius:2,rootMs:800,durability:30 },
  // Put it down, walk away, enter the code: antimatter.js. (nukeRadius: nothing is left inside it, you neither; farther out is the shock wave: BIG_BOMBS)
  { id: 'antimatter_bomb', name: 'Antimatter Bomb', type: 'Admin · Annihilation', uses: 1, damage: 999, cooldown: 1500, nukeRadius: 35, nukeDelay: 3000, adminItem: true,
    ability: { name: 'Keypad', type: 'antimatter_pad', cd: 0 } },
  { id: 'mega_nuke', name: 'Mega Nuke', type: 'Admin · Nuclear Strike', uses: 1, damage: 999, cooldown: 3000, nukeRadius: 250, nukeDelay: 5000, adminItem: true },   // (the Tactical Nuke, ten times as large in every direction)
  // One fat one with a fuse: it throws whoever is near into the air. And a string of them: `bangs` small ones, each hurts whoever is within `radius` and makes them jump, and a thick one at the end
  // (`last`, within `lastRadius`). firecracker.js. (launchVel, burn…: what the battle simulator makes of them)
  { id: 'firecracker', name: 'Firecracker', type: 'One Big Bang · Throws Them Up', uses: 3, damage: 75, cooldown: 900, bulletSpeed: 20, bulletColor: 0xd8261a, bulletSize: 0.12, radius: 5.5, launchVel: 11 },
  { id: 'firecrackers', name: 'Firecrackers', type: '36 Bangs · Makes Them Jump', uses: 3, damage: 5, cooldown: 900, bulletSpeed: 20, bulletColor: 0xd8261a, bulletSize: 0.1, radius: 3, bangs: 36, last: 40, lastRadius: 4, burnDps: 40, burnDur: 3000, burnRadius: 3 },
  // A shot of green: a shield that comes back. 200 for three seconds, three doses, eight seconds apart (public/sewerum-rules.js; the server has the same rules).
  { id: 'sewerum', name: 'Sewerum', type: 'Regenerating Shield', uses: 3, cooldown: 8000, shieldHp: 200, shieldDur: 3000, shieldRegen: 100, playerOnly: true },
];
const ARCHIVED_ITEM_IDS = new Set([...WEAPONS, ...MELEE_ITEMS, ...SUPPORT_ITEMS].filter(x => x.archived).map(x => x.id));

// ── State ──────────────────────────────────────────────────────────────────
let myId = null;
let players = {};
let remoteMeshes = {};
let localBullets = [];
const BULLET_SPEED_MULTIPLIER = 2.3;

let currentWeaponIdx = 0;
let currentWeapon = WEAPONS[0];
let ammo = currentWeapon.mag;
let reserve = currentWeapon.reserve;
let reloading = false, lastShot = 0, shooting = false;
let minigunTriggerStartedAt = 0, minigunBraceHeld = false, minigunLastSpoolNotice = 0, minigunBraceStartedAt = 0;
// 🔫 Minigun: 18 damage at 31 a second = 563 DPS once warm, and warm takes 2 s from the trigger. Hold E to brace: warm-up drops to 0.75 s (from the moment you press E), at the price of moving at half speed.
const MINIGUN_WARMUP_MS = 2000, MINIGUN_BRACE_WARMUP_MS = 750, MINIGUN_BRACE_MOVE = 0.5;
let chainGunSpin = 0, chainGunLastShotAt = 0;   // 0 = cold (1/s), 1 = fully spun (14/s, unstable)
const weaponHeatState = {}; // per-weapon-id { shotCount, cooldownUntil } for heatShots, or { windowStart, lastFireAt, cooldownUntil } for heatWindow weapons
const spreadBloomState = {}; // per-weapon-id { amount, lastShotAt } for spreadBloom weapons
let isADS = false, targetFOV = 75;

let myKills = 0, isDead = false, gameStarted = false;
// 🛋️ Lobby 13 is a standalone social hub — NOT a match. When inLobby is true there
// is intentionally no `match` object: no scoring, no rounds, no win/lose, no combat.
// All lobby behavior keys off this flag, never off match.type.
let inLobby = false;
// 3D duel-slot pads on the lobby floor (1V1 / 2V2 / 3V3). Stepping onto one and
// pressing F starts that mode (bots fill the empty slots). Populated in buildLobby13Map.
const LOBBY_DUEL_PADS = [];
let lobbyPadHere = null;        // the duel area the player is currently standing on
let lobbyActiveArea = null;     // duel area currently being staged (player on one of its pads)
let lobbyPlayerSide = null;     // which pad the player chose: 'blue' or 'red'
let spawnShieldUntil = 0; // timestamp: player is invincible until this time
let spectatorState = null; // { idx, lastSwitch } — set when dead and watching teammates
let spectatorDeathAt = null;

// Protection while you come back, whichever way brought you back: a shot on the first frame, a hazard you spawned in, a burn from the last life or a
// bullet already in flight takes nothing off you. It ends the moment you fire (expireSpawnShield), so it is no way to fight.
const RESPAWN_SHIELD_MS = 2500;
function grantSpawnShield(ms) {
  const cap = Math.min(ms, 3000);
  spawnShieldUntil = Math.max(spawnShieldUntil, performance.now() + cap);   // never cut short a longer one
  const el = document.getElementById('spawn-shield');
  if (el) el.style.display = 'block';
  setTimeout(() => {
    if (performance.now() >= spawnShieldUntil - 50) {
      spawnShieldUntil = 0;
      if (el) el.style.display = 'none';
    }
  }, cap);
}
function expireSpawnShield() {
  if (spawnShieldUntil === 0) return;
  spawnShieldUntil = 0;
  const el = document.getElementById('spawn-shield');
  if (el) el.style.display = 'none';
}

let _ssWasDead = false;
function isShielded() {
  // The first time anything asks after you have come back from being dead, you are given the respawn shield.
  // Every damage path asks before it does anything, so there is no frame in which a hit can get in first.
  if (isDead) _ssWasDead = true;
  else if (_ssWasDead) { _ssWasDead = false; grantSpawnShield(RESPAWN_SHIELD_MS); }
  return performance.now() < spawnShieldUntil;
}

// ── Game mode / bot system ─────────────────────────────────────────────────
const GAME_MODE_CONFIGS = {
  'underworld': { type: 'campaign', allies: 0, enemies: 0, playerHp: 300 },
  // Elimination: no respawn, rounds, first to winsNeeded rounds wins
  '1v1':   { type: 'elim', allies: 0, enemies: 1,  winsNeeded: 4, roundTimeLimit: 60 },
  '2v2':   { type: 'elim', allies: 1, enemies: 2,  winsNeeded: 4, roundTimeLimit: 60 },
  '3v3':   { type: 'elim', allies: 2, enemies: 3,  winsNeeded: 4, roundTimeLimit: 60 },
  // Race: respawn, first to killGoal wins or most kills when timer ends
  '5v5':   { type: 'race', allies: 4, enemies: 5,  killGoal: 150, timeLimit: 300 },
  '10v10': { type: 'race', allies: 9, enemies: 10, killGoal: 150, timeLimit: 300 },
  'm4_tower': { type: 'race', allies: 4, enemies: 5, killGoal: 99, timeLimit: 300,
    fixedKit: 'm4_tower', forcedMap: 'm4_tower', playerHp: 100, botHp: 100, autoRespawn: true },
  // The kit and rules of m4_tower (fixedKit stays 'm4_tower' on purpose: isM4Tower asks for that word), another arena.
  'm4_tower_big':   { type: 'race', allies: 4, enemies: 5, killGoal: 99, timeLimit: 300,
    fixedKit: 'm4_tower', forcedMap: 'm4_tower_big', playerHp: 100, botHp: 100, autoRespawn: true },
  'm4_tower_super': { type: 'race', allies: 4, enemies: 5, killGoal: 99, timeLimit: 300,
    fixedKit: 'm4_tower', forcedMap: 'm4_tower_super', playerHp: 100, botHp: 100, autoRespawn: true },
  // FFA: respawn, most kills when timer ends
  'ffa5':  { type: 'ffa',  allies: 0, enemies: 5,  timeLimit: 300 },
  'ffa15': { type: 'ffa',  allies: 0, enemies: 15, timeLimit: 300 },
  // Special modes
  'frontlines': { type: 'frontlines', allies: 4, enemies: 5 },
  'boss':       { type: 'boss',       bossId: 'warden', allies: 0, enemies: 0, forcedMap: 'boss_arena', playerHp: 400 },   // 🤖 1v1 against THE WARDEN, a giant stationary robot
  'boss_core':  { type: 'boss',       bossId: 'core',   allies: 0, enemies: 0, forcedMap: 'boss_arena', playerHp: 400 },   // 🔷 THE CORE: rings, shockwaves, beams
  'boss_hydra': { type: 'boss',       bossId: 'hydra',  allies: 0, enemies: 0, forcedMap: 'boss_arena', playerHp: 400 },   // 🐍 THE HYDRA: acid, ice, lightning   // 🤖 1v1 against THE WARDEN, a giant stationary robot
  'boss_arsenal': { type: 'boss', bossId: 'arsenal', allies: 0, enemies: 0, forcedMap: 'boss_arena', playerHp: 400 },
  'laststand':  { type: 'laststand',  allies: 3, enemies: 0, forcedMap: 'battlefield', playerHp: 300 },   // 🧟 zombie waves, three teammates, the Battlefield's farmhouse
  'dday':       { type: 'dday',       allies: 3, enemies: 0 },
  'base_raid':  { type: 'race',       allies: 4, enemies: 16, killGoal: 16, timeLimit: 420,
    forcedMap: 'base_raid', botHp: 220, playerHp: 300 },
  'range':      { type: 'range',      allies: 0, enemies: 0 },
  'domain':     { type: 'range',      allies: 0, enemies: 0, domain: true, forcedMap: 'domain', rangeTitle: 'DOMAIN', rangeSub: '' },      // an admin's sandbox: public/domain.js
  'aim_trainer':{ type: 'range',      allies: 0, enemies: 0, rangeTitle: 'AIM TRAINER', rangeSub: 'Moving targets · reload practice' },
  'obby':       { type: 'obby',       allies: 0, enemies: 0, forcedMap: 'obby', fixedKit: 'obby_doublejump', playerHp: 300 },
  'parkour':    { type: 'parkour',    allies: 0, enemies: 0, forcedMap: 'parkour', playerHp: 300 },
  'wave_dash':  { type: 'wave_dash',  allies: 0, enemies: 0 },
  // 🛋️ Lobby 13: a chill social hub (no enemies, no scoring) where players hang
  // out and organize their own 1v1s instead of jumping straight into a map.
  'lobby13':    { type: 'lobby',      allies: 0, enemies: 0 },
  // King of the Hill / Battle Royale: massive map, 10 players FFA, 3 lives each, last alive wins
  'koth':       { type: 'br',         allies: 0, enemies: 99, livesPerPlayer: 3, mapSize: 440 },   // 100 fighters across Vastlands' middle valley
  'koth_volcano': { type: 'br',       allies: 0, enemies: 99, livesPerPlayer: 3, mapSize: 440, brMap: 'volcano_isle' },   // rising lava (public/volcano-isle.js)
  'koth_islands': { type: 'br',       allies: 0, enemies: 99, livesPerPlayer: 3, mapSize: 440, brMap: 'island_war' },   // islands, planes, bases (public/island-war.js)
  'koth_hills':   { type: 'br',         allies: 0, enemies: 99, livesPerPlayer: 3, mapSize: 440, brMap: 'hill_country' },   // Vastlands 2 (public/hill-country.js)
  // the same in squads: public/squad-mode.js (a pack) deals them out and brings you back while a mate lives
  'squad3':     { type: 'br', squad: 3, squads: 33, allies: 2, enemies: 96, mapSize: 440 },
  'squad4':     { type: 'br', squad: 4, squads: 25, allies: 3, enemies: 96, mapSize: 440 },
  // 🎮 ARCADE MODES — fast & gimmicky FFA variants
  'gungame':    { type: 'arcade', subtype: 'gungame',  allies: 0, enemies: 7, timeLimit: 300, arcade: true },
  'oitc':       { type: 'arcade', subtype: 'oitc',     allies: 0, enemies: 5, timeLimit: 240, arcade: true }, // One in the Chamber
  'juggernaut': { type: 'arcade', subtype: 'jugg',     allies: 0, enemies: 10, timeLimit: 0, arcade: true, winsNeeded: 4, roundTimeLimit: 150, juggHp: 15000, juggScale: 2 }, // 🛡️ one juggernaut (a bot, or you) against ten hunters, first side to four rounds
  'infection':  { type: 'arcade', subtype: 'infect',   allies: 0, enemies: 5, timeLimit: 180, arcade: true },
  'sniper_only':{ type: 'arcade', subtype: 'sniper',   allies: 0, enemies: 5, timeLimit: 240, arcade: true },
  'speedrun':   { type: 'arcade', subtype: 'speedrun', allies: 0, enemies: 20,timeLimit: 0,   arcade: true }, // solo
  'piefight':   { type: 'arcade', subtype: 'piefight', allies: 0, enemies: 7, timeLimit: 240, arcade: true }, // 🥧 everyone throws pies
  'dice_duel':  { type: 'arcade', subtype: 'dice',     allies: 0, enemies: 1, timeLimit: 0,   arcade: true }, // 🎲 roll a weapon, re-roll at a price
  'roulette':   { type: 'arcade', subtype: 'roulette', allies: 0, enemies: 5, timeLimit: 240, arcade: true }, // 🔄 a new random gun every 20 s
  'rocket_rumble': { type: 'arcade', subtype: 'rumble', allies: 0, enemies: 5, timeLimit: 240, arcade: true }, // 💥 rockets only
  'zombies':    { type: 'arcade', subtype: 'zombie',  allies: 0, enemies: 0, timeLimit: 0,   arcade: true, playerHp: 300, forcedMap: 'zombie_tower' }, // 🧟 ZOMBIE TOWER: climb 24 floors in the dark with your fists, the dead drop the rest; a horde waits on the roof, and a radio at the end
};
let selectedModeConfig = null;
const gameBots = [];       // {id, team, weaponId, x, z, rotY, hp, dead, state, wanderAngle, wanderTimer, lastShot, lastBotMove}
let botMoveTimer = 0;
const BOT_MOVE_INTERVAL = 0.033; // send position updates every 33ms (30 Hz, like the players' own)

// ── 🛒 Shop: weapon cost table (mirrors server.js WEAPON_COSTS) ────────────
// Admin items are NOT priced — they're claimed via promo codes only.
const WEAPON_COSTS = {
  bear_trap:320, sewerum:450,
  vanguard:320, sentinel:540, enforcer:480, warden:650, longbow:950, spectre:420, outlaw:580, breach:380, guardian:85, ironclad:550, sidewinder:240, phantom:180,
  raptor:380, bulldog:300, tempest:220,
  asmg9:320,
  rad_pulse:600,
  // Primaries — ARs / SMGs
  ak20: 250, m4_commando: 400, m12: 500, energy_rifle: 440, mosquito: 300, riftmaker: 900, resonator: 280, afterimage: 220, volt_arc: 600, corkscrew: 560, thorncaster: 460, gravity_cannon: 520, mmg: 300, mp40: 200, p90: 350, vector: 300, burst: 280,
  // Primaries — Shotguns
  sg8: 220,
  // Primaries — Snipers / Marksman
  srx: 500, lever: 370,
  lancer: 460, rpg: 520, bazooka: 620,
  // Primaries — Special
  rpd: 450, paintball: 120, crossbow: 280,
  // Primaries — Heavy
  minigun: 600, grenade_launcher: 500, flamethrower: 420, chain_gun: 560,
  // Primaries — Sci-fi / energy
  railgun: 600, freeze_gun: 350, plasma_carbine: 420, arc_rifle: 400,
  arc_torrent: 460, prism_launcher: 420,  storm_cannon: 540, cyroclasm: 480,
  storm_bloom: 520,
  coilgun: 460,  painter_beam: 300, gravity_paint: 400,
  portal_launcher: 460,  traffic_controller: 320,
  // Primaries — Explosive / projectile
  boombow: 500, gravity_launcher: 480, harpoon_gun: 440, mortar_rifle: 480, swap_gun: 600, twin_burst: 240,
  firework_launcher: 360, shockwave_launcher: 460, airburst_projector: 360,
  pinball_launcher: 440, seismic_hammer: 480, glassmaker: 380,
  // Primaries — Tactical / precision / battle rifle
    m1_garand: 380, flechette: 380,
  burst_cannon: 480,  amr: 2000, air_rifle: 320,
  twin_ar: 440, swarm_rifle: 460, smart_smg: 380, switchblade_gun: 420,
  // Primaries — Joke / chaos
  potato_cannon: 220, sticker_blaster: 280, foam_cannon: 280,
  // Premium / P2W — ridiculously expensive on purpose

  // 🌌 Sci-fi P2W primaries
  event_horizon: 24000, storm_core: 20000, abs_zero: 22000, solar_lance: 26000, javelin_launcher: 32000,
   quantum_repeater: 28000, magnetar: 25000,
  nebula_mortar: 35000, prism_engine: 27000, void_harvester: 40000,
  // Secondaries
  revolver: 150, flare: 80, pistol: 60, shorty: 180, cycler: 140,
  hand_cannon: 260, throwing_knives: 120, taser: 200, traffic_cone: 160, cream_pie: 140, gunslinger: 220, akimbo: 280,
  machine_pistol: 220, gatecrasher: 280, sawed_off: 260, machine_revolver: 240,
  dart_gun: 160, laser_pointer: 120, continuum: 600,
  auto_revolver: 220, frost_blaster: 240, freeze_ray: 240,
  // Batch-4 secondaries
  snub_revolver: 140, duelist_pistol: 280, mauser: 200,
  nail_gun: 180, boomstick: 220, signal_pistol: 200, throwing_axes: 240,
   boomerang: 180, slingshot: 100, fission_disc: 480, supernova:150000,
  // 🌌 Sci-fi P2W secondaries
  pulse_needle: 12000,
  // Melees
  bat: 80, sabre: 140, frying_pan: 60, sledge: 360, spear: 200,
  katana: 360, baguette: 50, knife: 280, chainsaw: 1400, lightsabre: 1800,
  riot_shield: 220, screwdriver: 60, crowbar: 110, fire_axe: 420,
  nunchucks: 160, umbrella: 140, yoyo: 180, combat_axe: 380,
  shock_baton: 220, titan_hammer: 2400, vampire_blade: 2000, fists: 0,
  // Batch-4 melees
  brass_knuckles: 200, hatchet: 220, machete: 260, cane: 140, cricket_bat: 200,
  pipe: 160, wrench: 180, shovel: 280, golf_club: 200, tennis_racket: 100,
  trowel: 220, fire_poker: 200, meat_cleaver: 260, scythe: 420, chain_hammer: 300,
  // 🌌 Sci-fi P2W melees
  phase_blade: 18000, gravity_hammer: 22000, volt_whip: 17000,
  // Support / Utility
  frag: 120, medkit: 80, stim: 60, smoke: 70, blink_pearl: 280,
  ammo_fountain: 180, confetti_cannon: 100, moon_mine: 220, rubber_duck: 90,
  black_hole_seed: 2200, glitch_cube: 240, vampire_syringe: 200,
  adrenaline: 220, tripwire: 200, hologram: 240, magnet_mine: 220,
  bounce_pad: 140, hunter_drone: 460, emp_grenade: 240, sticky_charge: 320, satchel: 320,
  orbital_strike: 2500, guardian_drone: 380, nano_shield: 320, mini_turret: 340,
  air_grenade: 160, land_mine: 380, air_blaster: 260, grapple_hook: 300,
  // Batch-4 utilities
  flashbang_basic: 200, proximity_mine: 220, dynamite: 280, drone_strike: 340,
  healing_pulse: 200, teleport_beacon: 260, cloak: 280, berserker_serum: 240,
  taser_grenade: 220, ink_bomb: 140, siren: 200, caltrops: 180,
  // 🌌 Sci-fi P2W utilities
  nano_swarm: 20000, warp_beacon: 25000, stasis_mine: 18000,
  specter_drone: 30000, quantum_barrier: 21000,
  // 🍔 Tasty heal
  hamburger: 300,
  // 🔥 Molotov
  molotov: 180,
  // 💚 Heal Gun · ⚡ Tesla Coil · 🧪 Acid · 🐝 Bees
  heal_gun: 220, tesla_coil: 360, acid_grenade: 200, bee_jar: 240, firecracker: 90, firecrackers: 120,
};
const CURRENCY_NAME = 'donuts';
const CURRENCY_ICON = '🍩';
// 💰 A match pays 20-250 donuts: 5 a kill, 50 for a win or 20 for a loss, about 85 in an ordinary one. Every price is written in the same unit and
// scaled by the two numbers below, bundles too. Andy's target, in ordinary matches: easy weapons about 10, Chainsaw / AMR / Titan Hammer 50-200,
// P2W 1,000-3,000 (out of reach on purpose). server.js charges, this only shows.
const WEAPON_PRICE_MULT = 7;            // P2W items
const NORMAL_WEAPON_PRICE_MULT = 4;
const SKIN_CASE_GEN1_COST = 1500;
const SKIN_CASE_GEN2_COST = 5000;       // cosmetic gacha, well under any P2W weapon now
const SKIN_CASE_GEN3_COST = 8000;       // the newest skins; mirrors server.js
const P2W_ITEM_IDS = new Set([
  'javelin_launcher',
  'event_horizon', 'storm_core', 'abs_zero', 'solar_lance', 'quantum_repeater',
  'magnetar', 'nebula_mortar', 'prism_engine', 'void_harvester',
  'pulse_needle', 'phase_blade', 'gravity_hammer', 'volt_whip',
  'nano_swarm', 'warp_beacon', 'stasis_mine', 'specter_drone', 'quantum_barrier',
]);
for (const id of Object.keys(WEAPON_COSTS)) {
  if (WEAPON_COSTS[id] > 0) WEAPON_COSTS[id] *= P2W_ITEM_IDS.has(id) ? WEAPON_PRICE_MULT : NORMAL_WEAPON_PRICE_MULT;
}
function money(n) { return `${n}${CURRENCY_ICON}`; }
const FREE_WEAPONS = new Set([
  'ak20','sg8','pistol','flare','fists','frying_pan','frag','medkit',
]);
// Shared final prices also drive server purchases, trials, fragments and bundles.
PVP_SHOP_CATALOG.rebalance(WEAPON_COSTS, FREE_WEAPONS);
const TRIAL_DIVISOR = 20;
const trialingThisMatch = new Set(); // ids the player paid a trial for this match

// Shared catalog; the server remains authoritative on purchases and cosmetic grants.
const BUNDLES = PVP_SHOP_CATALOG.bundles.map(b => ({...b,price:PVP_SHOP_CATALOG.price(b,WEAPON_COSTS,FREE_WEAPONS)}));

function shopCost(id)      { return WEAPON_COSTS[id]; }
function shopTrialCost(id) { const c = WEAPON_COSTS[id]; return c == null ? null : Math.max(1, Math.ceil(c / TRIAL_DIVISOR)); }
function isOwned(id) {
  if (id === 'hellfire' || id === 'omega_pistol') return !!currentUser?.isAdmin;
  if (!id) return true;
  if (FREE_WEAPONS.has(id)) return true;
  if (trialingThisMatch.has(id)) return true;
  if (!currentUser) return false;
  if (currentUser.isAdmin) return true;
  if (adminPassActive()) return true; // 10-min trial-everything pass
  if (currentUser.purchased && currentUser.purchased.includes(id)) return true;
  if (currentUser.unlocks && currentUser.unlocks.includes(id)) return true; // admin items
  return false;
}
function adminPassActive() {
  if (!currentUser) return false;
  if (currentUser.isAdmin) return true;
  return (currentUser.adminPassExpiresAt || 0) > Date.now();
}
function adminPassMsLeft() {
  if (!currentUser) return 0;
  return Math.max(0, (currentUser.adminPassExpiresAt || 0) - Date.now());
}

function botLegalGun(w, slot = null) {
  return !!w
    && (!slot || w.slot === slot)
    && !w.adminItem && !w.archived && !w.skinOnly && !w.modeOnly && !w.ddayOnly && !w.playerOnly;
}
function botLegalMelee(m) {
  return !!m && !m.adminItem && !m.archived && !m.skinOnly;
}
function botLegalSupport(s) {
  return !!s && !s.adminItem && !s.archived && !s.playerOnly;
}
const BOT_PRIMARY_WEAPONS = WEAPONS.filter(w => botLegalGun(w, 'primary'));
const BOT_SECONDARY_WEAPONS = WEAPONS.filter(w => botLegalGun(w, 'secondary'));
const BOT_MELEE_ITEMS = MELEE_ITEMS.filter(botLegalMelee);
const BOT_SUPPORT_ITEMS = SUPPORT_ITEMS.filter(botLegalSupport);
const PRIMARY_WEAPON_IDS = BOT_PRIMARY_WEAPONS.map(w => w.id);
function randomPrimaryId() { return PRIMARY_WEAPON_IDS[Math.floor(Math.random() * PRIMARY_WEAPON_IDS.length)] || 'ak20'; }
function chooseBotPrimaryId(id) {
  return botLegalGun(WEAPONS.find(w => w.id === id), 'primary') ? id : randomPrimaryId();
}
function chooseBotSecondaryId(id) {
  return botLegalGun(WEAPONS.find(w => w.id === id), 'secondary') ? id : (BOT_SECONDARY_WEAPONS[Math.floor(Math.random() * BOT_SECONDARY_WEAPONS.length)]?.id || 'pistol');
}
function chooseBotMeleeId(id) {
  return botLegalMelee(MELEE_ITEMS.find(m => m.id === id)) ? id : (BOT_MELEE_ITEMS[Math.floor(Math.random() * BOT_MELEE_ITEMS.length)]?.id || 'bat');
}
function chooseBotSupportId(id) {
  return botLegalSupport(SUPPORT_ITEMS.find(s => s.id === id)) ? id : (BOT_SUPPORT_ITEMS[Math.floor(Math.random() * BOT_SUPPORT_ITEMS.length)]?.id || 'frag');
}

let match = null; // active match state (see initMatch)

function formatMatchTime(secs) {
  if (secs === Infinity) return 'UNLIMITED';
  const s = Math.max(0, Math.ceil(secs));
  return `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`;
}

// ── Loadout state ──────────────────────────────────────────────────────────
let selectedDifficulty = 'medium'; // 'easy' | 'medium' | 'hard' | 'expert' — gates bot AI features
let selectedMap = 'auto'; // 'auto' = random | specific map name from MAP_GROUPS
let pickedMap = 'auto';   // what the player chose on the picker — selectedMap is what loads next,
                          // and a matchmade lobby overwrites it with the map it started on
let selectedPrimaryIdx   = null;
let selectedSecondaryIdx = null;
let selectedMeleeIdx     = null;
let selectedSupportIdx   = null;
let activeSlot = 'primary'; // 'primary' | 'secondary' | 'melee' | 'support'
let loadoutMode = 'death';  // 'death' | 'swap' (swap = mid-game trashcan)
let lastMelee = 0, lastSupport = 0;
let medkitHealChannel = null; // { token, timer, amount, startedAt, duration }

