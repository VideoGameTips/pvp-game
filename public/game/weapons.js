// ── Where does the server live? ─────────────────────────────────────────────
//   file://            the local dev server on :3001
//   a foreign origin   the public deploy: itch.io serves the game from its own host, where there is no server
//   our own host       the page's own DIRECTORY, which is not always the site's root (sushigamelab.com has the game under /pvp/)
const PUBLIC_ORIGIN = 'https://sushigamelab.com';
const PUBLIC_PREFIX = '/pvp';
const SERVER = (() => {
  const { protocol, hostname, origin } = window.location;
  if (protocol === 'file:') {
    return { base: 'http://localhost:3001', socketUrl: 'http://localhost:3001', socketPath: '/socket.io' };
  }
  const ownHost = ['localhost', '127.0.0.1'].includes(hostname)
    || hostname === 'sushigamelab.com' || hostname.endsWith('.sushigamelab.com');
  if (!ownHost) {
    return { base: PUBLIC_ORIGIN + PUBLIC_PREFIX, socketUrl: PUBLIC_ORIGIN, socketPath: PUBLIC_PREFIX + '/socket.io' };
  }
  // The folder the page's files come from: '/' → '', '/pvp/index.html' → '/pvp', and '/pvp' for /hill/ too (which-game.js: <base>).
  const dir = new URL('.', document.baseURI).pathname.replace(/\/$/, '');
  return { base: origin + dir, socketUrl: origin, socketPath: dir + '/socket.io' };
})();
// chat.js loads after this file and reads the base off the window.
window.SERVER_BASE = SERVER.base;
// Dev-only copy ("start the server on :3001") is useless to a player on the
// web, who can't start anything. Gate those messages on this.
const IS_LOCAL_DEV = window.location.protocol === 'file:'
  || ['localhost', '127.0.0.1'].includes(window.location.hostname);
const socket = io(SERVER.socketUrl, { path: SERVER.socketPath });

// ── Weapon definitions ─────────────────────────────────────────────────────
const WEAPONS = [
  {
    id: 'ak20',  name: 'AK20',  type: 'AR', slot: 'primary',
    // 12 a second, 241 a second; no spread, no falloff to 28 m; a headshot is 20 x 2.33 = 47.
    // (83 and not 83.3: five 60 fps frames are 83.3 ms, and the shot gate must clear on the fifth.)
    mag: 30,  reserve: 90,  damage: 20, fireRate: 83,  reloadTime: 2000,
    headshotMult: 2.333,
    auto: true,  pellets: 1, spread: 0,    adsZoom: 45, bulletSpeed: 120, noReload: false,
    ability: { name: 'Focus Fire', cd: 8000, desc: '3s · laser-accurate · +40% dmg', type: 'buff', duration: 3000, spreadMult: 0, dmgMult: 1.4 },
  },
  {
    id: 'sg8',   name: 'SG-8',  type: 'Shotgun', slot: 'primary',
    pierce: { extra: 1, keep: 0.5 },   // 🎯 goes through 1 more enemy, each taking 50% of the last one's damage (client: the bullet loop; published as a trait)
    mag: 8,   reserve: 32,  damage: 24, fireRate: 400,  reloadTime: 2500, reloadStyle: 'shell',
    auto: false, pellets: 8, spread: 0.06, adsZoom: 55, bulletSpeed: 110, noReload: false,
    ability: { name: 'Bullet Wave', cd: 12000, desc: '6×6 grid · 36 bullets · 20 dmg each', type: 'bulletwave', noADS: true },
  },
  {
    id: 'srx', activeReload: true,   name: 'SR-X',  type: 'Sniper', slot: 'primary',
    pierce: { extra: 1, keep: 0.7 },   // 🎯 goes through 1 more enemy, each taking 70% of the last one's damage (client: the bullet loop; published as a trait)
    mag: 7,   reserve: 20,  damage: 120, fireRate: 800, reloadTime: 2500,
    auto: false, pellets: 1, spread: 0,    adsZoom: 15, bulletSpeed: 260, bulletSpeedMult: 10, noReload: false,
    // perfectAccuracy: no camera kick either (every gun has one when it fires), so the shot goes exactly where the scope's dot was.
    perfectAccuracy: true,
    ability: { name: 'Light Speed', cd: 16000, desc: 'Next bullet at 10× speed', type: 'powershot', pellets: 1, spreadMult: 0, speedMult: 10 },
  },
  {
    id: 'rpd',   name: 'RPD',   type: 'LMG', slot: 'primary',
    mag: 300, reserve: 0,   damage: 10, fireRate: 60,   reloadTime: 99999,
    auto: true,  pellets: 1, spread: 0.012, adsZoom: 48, bulletSpeed: 130, noReload: true,
    ability: { name: 'Overclock', cd: 12000, desc: '5s · fire rate ×2', type: 'buff', duration: 5000, rateMult: 0.5 },
  },
  {
    id: 'mp40', killReload: 0.4,  name: 'MP-40', type: 'SMG', slot: 'primary',
    // 15 a hit was too weak to matter (a full mag barely took 50 off a player at
    // range). 20 at 13 a second is 260 DPS and a mag that can almost kill.
    mag: 40,  reserve: 120, damage: 20, fireRate: 77,   reloadTime: 1600,
    auto: true,  pellets: 1, spread: 0.01, adsZoom: 50, bulletSpeed: 116, noReload: false,
    ability: { name: 'Piercing Round', cd: 7000, desc: 'Entire magazine fires at 3× bullet speed', type: 'buff', duration: 99999, speedMult: 3, shotsFromMag: true },
  },
  {
    id: 'p90', killReload: 0.4,   name: 'P90',   type: 'SMG+', slot: 'primary',
    // The fastest-firing gun, 350 a second: a kill takes about one. (29 ms is two 60 fps frames: on a 60 Hz screen it is 30 shots a second.)
    mag: 50,  reserve: 150, damage: 10,  fireRate: 29,   reloadTime: 1400,
    auto: true,  pellets: 1, spread: 0.005,
    // The whole magazine is gone in a second and a half: a tiny kick per shot, a climb you feel, and spreadBloom loosens it a little on top.
    recoil: { up: 0.0022, side: 0.0011, climb: 0.045, max: 2.6, recover: 7, adsMult: 0.55 }, adsZoom: 50, bulletSpeed: 140, noReload: false,
    spreadBloom: { perShot: 0.00015, max: 0.006 },
    ability: { name: 'Hyperspin', cd: 15000, desc: '3s · fire rate ×4', type: 'buff', duration: 3000, rateMult: 0.25 },
  },
  {
    id: 'paintball', name: 'Paintball', type: 'Paintball', slot: 'primary',
    mag: 16,  reserve: 16,  damage: 60, fireRate: 125,  reloadTime: 1600,
    headshotMult: 1,   // (a splat is a splat: a head hit does the same 60)
    auto: true,  pellets: 1, spread: 0.018, adsZoom: 52, bulletSpeed: 50, noReload: false,
    randomBulletColor: true, bulletSize: 0.2, afterTrailMs: 90, trailScale: 0.42,
    visionHit: { duration: 3000 }, // a splotch of paint left on the screen (color, most: see applyVisionHitEffect)
    ability: { name: 'Splat Bomb', cd: 5000, desc: 'Launch a paint bomb · explodes on impact · 4m AOE', type: 'throwbomb', radius: 4, color: 0xff44ff, noADS: true },
  },
  {
    id: 'burst', name: 'Burst Rifle', type: 'Burst AR', slot: 'primary',
    mag: 21, reserve: 63, damage: 47, fireRate: 47, reloadTime: 1900,
    auto: true, pellets: 1, spread: 0.006, adsZoom: 43, bulletSpeed: 136, noReload: false,
    bulletColor: 0xffdd66, heatShots: 3, heatCooldown: 500, falloffLift: 0.13,
    ability: { name: 'Triple Burst', cd: 9000, desc: 'Fire 3 rapid bursts instantly', type: 'fanfire', count: 9, delay: 40, noADS: true },
  },
  {
    id: 'm4a1_arena', name: 'M4A1', type: 'Arena AR', slot: 'primary',
    mag: 250, reserve: 250, damage: 50, fireRate: 82, reloadTime: 1900,
    headshotMult: 1,
    modeOnly: true,
    auto: true, pellets: 1, spread: 0.003, adsZoom: 44, bulletSpeed: 150, noReload: false,
    bulletColor: 0xffe0aa, bulletSize: 0.055, falloffLift: 0.22,
    recoil: { up: 0.004, side: 0.002, climb: 0.065, max: 1.8, recover: 9, adsMult: 0.58 },
  },
  {
    id: 'lever', name: 'Lever Rifle', type: 'Marksman', slot: 'primary',
    // The Lever Rifle and the M1 Garand are one weapon now: these are the two averaged (117 / 93 damage, 400 / 520 ms, 32 / 40 reserve...). The Garand's 'ping' on the last round is kept at half strength.
    mag: 8, reserve: 36, damage: 105, fireRate: 460, reloadTime: 2250,
    auto: false, pellets: 1, spread: 0.0025, adsZoom: 34, bulletSpeed: 186, noReload: false,
    recoil: { up: 0.015, side: 0.0065, climb: 0.155, max: 1.85, recover: 7.75, adsMult: 0.55 },
    lastBulletBonus: 30,
    ability: { name: 'Deadeye', cd: 16000, desc: 'Next shot deals 150 dmg', type: 'powershot', pellets: 1, spreadMult: 0, weaponAbId: 'lever_ab' },
  },
  {
    id: 'vector', killReload: 0.5, name: 'Vector SMG', type: 'SMG', slot: 'primary',
    // A full magazine is 480 damage: one kill and a bit.
    mag: 32, reserve: 160, damage: 15, fireRate: 45, reloadTime: 1500,
    auto: true, pellets: 1, spread: 0.012, adsZoom: 50, bulletSpeed: 128, noReload: false,
    ability: { name: 'Overdrive', cd: 13000, desc: '2s · fire rate ×5', type: 'buff', duration: 2000, rateMult: 0.2 },
  },
  {
    id: 'crossbow', name: 'Crossbow', type: 'Projectile', slot: 'primary',
    // One bolt, 100 damage, three to the body. Semi, 2 a second as far as the
    // trigger goes; the 1.2 s reload is what really sets the pace.
    mag: 1, reserve: 18, damage: 100, fireRate: 500, reloadTime: 1200,
    // adsZoom 42 -> 30: it has a SCOPE now (SCOPED_WEAPONS), so aiming looks down the glass at about 2.5x.
    auto: false, pellets: 1, spread: 0.001, adsZoom: 30, bulletSpeed: 72, noReload: false,
    bulletColor: 0x8b5a2b, bulletSize: 0.09, arcShot: true,
    ability: { name: 'Power Charge', cd: 0, type: 'charge', desc: 'Hold fire · release to shoot · longer = more dmg' },
  },
  {
    id: 'flamethrower', name: 'Flamethrower', type: 'Area', slot: 'primary', archived:false,
    mag: 80, reserve: 160, damage: 10, headshotMult:1, fireRate: 50, reloadTime: 3200,
    auto: true, pellets: 1, spread: 0.012, adsZoom: 60, bulletSpeed: 14, noReload: false,flightMs:2200,
    bulletColor: 0xff6600, bulletSize: 0.11,
    // Contact: at most 20 x 10/sec. After contact: 5 x 3/sec for eight seconds.
    flameStream:true,burnOnHit: { dps:15, dur:8000, tickMs:200,damage:3 },
    maxRange: 24,heldMoveBoost:1.35,
    ability: { name: 'Air Blast', cd: 4000, desc: 'Push a forward area and recoil opposite your aim; no surface needed', type:'flame_airblast', impulse:24, push:28, range:9, cone:.65, maxSpeed:42, noADS:true },
  },
  {
    id: 'grenade_launcher', name: 'Grenade Launcher', type: 'Explosive', slot: 'primary',
    // One of the dearest guns, so it has to be worth it: three on the body or four beside somebody are enough (300 health). Its own blast does not hurt whoever fired it.
    mag: 6, reserve: 30, damage: 120, fireRate: 550, reloadTime: 1500,
    auto: false, pellets: 1, spread: 0.006, adsZoom: 52, bulletSpeed: 74, noReload: false,
    bulletColor: 0x2f8f2f, bulletSize: 0.14, splashRadius: 6,
    ability: { name: 'Cluster', cd: 15000, desc: 'Fire 3 grenades in a spread', type: 'multishot', count: 3, spread: 0.12, noADS: true },
  },
  {
    id: 'railgun', name: 'Railgun', type: 'Charge', slot: 'primary',
    mag: 3, reserve: 12, damage: 100, fireRate: 1400, reloadTime: 3000,
    auto: false, pellets: 1, spread: 0, adsZoom: 25, bulletSpeed: 280, noReload: false,
    bulletColor: 0x66ccff, bulletSize: 0.055,
    // Hold to charge, release for an instant beam — see fireRailgunCharge.
    chargeDamage: { min: 100, max: 299, maxChargeMs: 1500 },
    ability: { name: 'Charge Shot', cd: 0, type: 'charge', desc: 'Hold fire · release for a 100-299 dmg beam' },
  },
  {
    id: 'minigun', name: 'Minigun', type: 'Heavy', slot: 'primary',
    mag: 180, reserve: 360, damage: 18, fireRate: 32, reloadTime: 4200,
    auto: true, pellets: 1, spread: 0.026, adsZoom: 55, bulletSpeed: 144, noReload: false,
    noRecoil: true,   // firing never moves the aim, the camera or the gun (its scatter is `spread`, untouched)
    weight: 0.30, adsWeight: 0.50, heatWindow: 10000, heatCooldown: 2000, heatSkipADS: true,
    // (E is the brace, handled in the key handler: hold it for a 0.75 s warm-up instead of 2 s, moving at 50% speed. It never doubled the fire rate.)
    ability: { name: 'Brace', cd: 0, desc: 'Hold E · warm-up 0.75 s instead of 2 s · move at 50% speed', type: 'buff', duration: 0 },
  },
  {
    id: 'freeze_gun', name: 'Freeze Gun', type: 'Control', slot: 'primary',
    mag: 30, reserve: 90, damage: 13, fireRate: 110, reloadTime: 2100,
    auto: true, pellets: 1, spread: 0.01, adsZoom: 48, bulletSpeed: 116, noReload: false,
    bulletColor: 0x99ddff,
    ability: { name: 'Cryo Nova', cd: 14000, desc: 'AOE freeze blast 4 m · 50 dmg each', type: 'aoe', radius: 4, damage: 50, color: 0x99ddff },
  },
  {
    id: 'boombow', name: 'Bow', type: 'Explosive Bow', slot: 'primary', doubleJump: true,
    mag: 1, reserve: 42, damage: 200, fireRate: 188, reloadTime: 525, drawMs: 130, holdDraw: { midMs: 400, fullMs: 1200, speed: [0.5, 0.75, 1] },   // (press to draw, let go to shoot; drawMs is the quickest pull, holdDraw the two stronger arrows)
    // A heavy arrow: it drops, and drops sooner the less the string was drawn (holdDraw.speed: click / half / full, as a share of a full draw).
    auto: false, pellets: 1, spread: 0.004, adsZoom: 42, bulletSpeed: 34, bulletSpeedMult: .54, noReload: false,
    bulletColor: 0xffaa22, bulletSize: 0.10, splashRadius: 4.5, arcShot: true, arcGravity: 1.8,
    ability: { name: 'Power Draw', cd: 17000, desc: 'Next arrow · 252 dmg', type: 'powershot', pellets: 1, spreadMult: 0, weaponAbId: 'boombow_ab' },
  },
  {
    id: 'revolver', activeReload: true, name: 'Revolver', type: 'Secondary', slot: 'secondary',
    mag: 6,   reserve: 18,  damage: 83, fireRate: 350,  reloadTime: 2200,
    auto: false, pellets: 1, spread: 0.004, adsZoom: 48, bulletSpeed: 170, noReload: false,
    recoil: { up: 0.012, side: 0.006, climb: 0.15, max: 1.8, recover: 9, adsMult: 0.6 },
    // fanSpread: fanning is fast and wild, 2.5 degrees at first and 5 by the sixth: point blank only.
    ability: { name: 'Fan Hammer', cd: 9000, desc: 'Rapidly fire all chambers · wild', type: 'fanfire', count: 6, delay: 70, fanSpread: 0.09 },
  },
  {
    id: 'flare',    name: 'Flare',    type: 'Secondary', slot: 'secondary',
    mag: 1,   reserve: 6,   damage: 85, fireRate: 200,  reloadTime: 2500,
    // A flare you can see coming: slow, almost flat, a big glowing body (its size is also its hit radius), alive for five seconds.
    auto: false, pellets: 1, spread: 0,    adsZoom: 55, bulletSpeed: 38, noReload: false,
    bulletColor: 0xff5500, bulletSize: 0.22, arcShot: true, arcGravity: 0.18, flightMs: 5000, // lobs and falls, doesn't fly flat like a bullet
    // It burns on where it lands. In the flames: ten times a second. Whoever has touched them, or was hit by it: one and a half times a second for six seconds
    // more, counted from the moment they are out (nine times). Each time 5.
    fire: { radius: 4.2, dur: 10000, tickMs: 100, damage: 5 },
    burnOnHit: { dps: 5, dur: 6000, every: 2000 / 3, as: 'flare_burn' },
    ability: { name: 'Signal Flare', cd: 22000, desc: 'Reveal all enemies 4 s + AOE 50 dmg', type: 'aoe', radius: 8, damage: 50, color: 0xff5500, reveal: true, revealDur: 4000 },
  },
  {
    id: 'pistol', killReload: 0.5,   name: 'Pistol',   type: 'Secondary', slot: 'secondary',
    // One click, one round, as fast as you can click. fireRate is only the ceiling (an auto-clicker, the auto-shoot assist): full-auto would be 240 a second.
    mag: 15,  reserve: 45,  damage: 20, fireRate: 83,  reloadTime: 1400,
    auto: false, pellets: 1, spread: 0.005, adsZoom: 52, bulletSpeed: 150, noReload: false,
    ability: { name: 'Rapid Fire', cd: 8000, desc: '1 s burst · shoot 8 times fast', type: 'fanfire', count: 8, delay: 55 },
  },
  {
    id: 'shorty',   name: 'Shorty',   type: 'Secondary', slot: 'secondary', archived: true,   // merged into the Sawed-Off, which is called Shorty now; this pump is its 'Classic Shorty' skin. Kept here so the weapon indices do not shift.
    mag: 2,   reserve: 10,  damage: 30, fireRate: 700,  reloadTime: 2250, reloadStyle: 'shell',
    auto: false, pellets: 4, spread: 0.10,  adsZoom: 58, bulletSpeed: 96, noReload: false,
    ability: { name: 'Point Blank', cd: 12000, desc: 'Next shot · 10 pellets · max spread', type: 'powershot', pellets: 10, spreadMult: 0.01, dmgMult: 1.3 },
  },
  {
    id: 'cycler',   name: 'Cycler',   type: 'Secondary', slot: 'secondary',
    mag: 100, reserve: 0,   damage: 8,  fireRate: 50,   reloadTime: 99999,
    auto: true,  pellets: 1, spread: 0,    adsZoom: 48, bulletSpeed: 160, noReload: true,
    ammoRegen: 3, bulletColor: 0x00ffee,
    ability: { name: 'Surge', cd: 12000, desc: 'Fire 4 large energy balls', type: 'multishot', count: 4, spread: 0.06, weaponAbId: 'cycler_ab' },
  },
  {
    id: 'hand_cannon', activeReload: true, name: 'Hand Cannon', type: 'Secondary+', slot: 'secondary',
    mag: 5, reserve: 20, damage: 105, fireRate: 520, reloadTime: 2400,
    auto: false, pellets: 1, spread: 0.014, adsZoom: 48, bulletSpeed: 164, noReload: false,
    recoil: { up: 0.018, side: 0.008, climb: 0.18, max: 1.9, recover: 8, adsMult: 0.6 },
    ability: { name: 'Execution', cd: 16000, desc: 'Next shot · 175 dmg', type: 'powershot', pellets: 1, spreadMult: 0, weaponAbId: 'hand_cannon_ab' },
  },
  {
    id: 'throwing_knives', name: 'Throwing Knives', type: 'Thrown', slot: 'secondary', doubleJump: true,
    mag: 3, reserve: 18, damage: 45, fireRate: 240, reloadTime: 1200,
    auto: false, pellets: 1, spread: 0.006, adsZoom: 55, bulletSpeed: 88, noReload: false,
    bulletColor: 0xd8d8d8, bulletSize: 0.045,
    ability: { name: 'Volley', cd: 9000, desc: 'Throw 3 knives simultaneously', type: 'multishot', count: 3, spread: 0.08 },
  },
  {
    id: 'taser', name: 'Taser', type: 'Control', slot: 'secondary',
    // Reload 1300 -> 2600: two wires and then a long fumble with the cartridge,
    // so the player who gets wired has a real window to answer.
    mag: 2, reserve: 16, damage: 10, fireRate: 450, reloadTime: 2600,
    auto: false, pellets: 1, spread: 0.004, adsZoom: 52, bulletSpeed: 92, noReload: false,
    recoil: { up: 0.007, side: 0.004, climb: 0.12, max: 1.6, recover: 9, adsMult: 0.6 },
    bulletColor: 0xffff55, bulletSize: 0.06,
    // `damage` is per tick: six of them, 60 in all. `stun` means planted: no walking, but turning and shooting back.
    wireOnHit: { dur: 1800, tickMs: 300, tickDmg: 10, stun: true },
    ability: { name: 'Discharge', cd: 11000, desc: 'AOE electric burst 2.5 m · 70 dmg', type: 'aoe', radius: 2.5, damage: 70, color: 0xffff44 },
  },
  {
    id: 'm1_garand', name: 'M1 Garand', type: 'Battle Rifle', slot: 'primary', archived: true,   // merged into the Lever Rifle; this is its 'Classic Garand' skin. Kept here so the weapon indices do not shift.
    mag: 8, reserve: 32, damage: 117, fireRate: 400, reloadTime: 2200,
    auto: false, pellets: 1, spread: 0.003, adsZoom: 35, bulletSpeed: 188, noReload: false,
    recoil: { up: 0.014, side: 0.006, climb: 0.15, max: 1.8, recover: 8, adsMult: 0.55 },
    lastBulletBonus: 60, // last bullet of mag deals +60 dmg with a "PING" sound
    bulletColor: 0xddc066,
    ability: { name: 'Last Ping', cd: 14000, desc: 'Instantly empty to last round · 150 dmg', type: 'powershot', pellets: 1, spreadMult: 0, weaponAbId: 'm1_garand_ab' },
  },
  {
    id: 'plasma_carbine', archived: true, name: 'Plasma Carbine', type: 'Energy Rifle', slot: 'primary',
    mag: 25, reserve: 100, damage: 18, fireRate: 140, reloadTime: 2300,
    auto: true, pellets: 1, spread: 0.008, adsZoom: 46, bulletSpeed: 96, noReload: false,
    bulletColor: 0x66ff99, bulletSize: 0.07,
    plasmaGrows: true, // damage scales 1× → 2.2× over 0–30m flight
    ability: { name: 'Plasma Storm', cd: 13000, desc: 'Fire 8 exploding plasma bolts', type: 'multishot', count: 8, spread: 0.10, noADS: true, weaponAbId: 'plasma_storm' },
  },
  {
    id: 'arc_rifle', archived: true, name: 'Arc Rifle', type: 'Lightning', slot: 'primary',
    mag: 20, reserve: 80, damage: 22, fireRate: 220, reloadTime: 2400,
    auto: true, pellets: 1, spread: 0.005, adsZoom: 48, bulletSpeed: 200, noReload: false,
    bulletColor: 0xaaeeff, bulletSize: 0.06,
    chainLightning: { chains: 2, range: 6, falloff: 0.6 }, // hit then chain to up to 2 nearby enemies
    ability: { name: 'Overload', cd: 16000, desc: 'Massive chain lightning · all enemies in 12 m', type: 'aoe', radius: 12, damage: 70, color: 0xaaeeff, weaponAbId: 'arc_overload' },
  },
  {
    id: 'gravity_launcher', archived: true, name: 'Gravity Launcher', type: 'Heavy', slot: 'primary',
    mag: 2, reserve: 10, damage: 75, fireRate: 850, reloadTime: 2800,
    auto: false, pellets: 1, spread: 0.005, adsZoom: 50, bulletSpeed: 60, noReload: false,
    bulletColor: 0x7744cc, bulletSize: 0.16, doubleJump: true,
    gravityPull: 6, // pulls enemies 6m radius toward impact point
    ability: { name: 'Singularity', cd: 20000, desc: 'Mini black hole · 8 m pull · 90 dmg', type: 'aoe', radius: 8, damage: 90, color: 0x4400aa, weaponAbId: 'singularity' },
  },
  {
    id: 'potato_cannon', archived: true, name: 'Potato Cannon', type: 'Joke Launcher', slot: 'primary',
    mag: 1, reserve: 10, damage: 60, fireRate: 750, reloadTime: 1800,
    auto: false, pellets: 1, spread: 0.012, adsZoom: 50, bulletSpeed: 70, noReload: false,
    bulletColor: 0xc89060, bulletSize: 0.14,
    randomSpeed: { min: 0.5, max: 1.8 }, // multiplier on bulletSpeed per shot
    ability: { name: 'Rotten Potato', cd: 12000, desc: 'Toxic cloud · 5 m · 40 dmg', type: 'aoe', radius: 5, damage: 40, color: 0x88aa44, weaponAbId: 'rotten_potato' },
  },
  {
    id: 'sticker_blaster', archived: true, name: 'Sticker Blaster', type: 'SMG', slot: 'primary',
    mag: 50, reserve: 200, damage: 8, fireRate: 60, reloadTime: 1700,
    auto: true, pellets: 1, spread: 0.018, adsZoom: 52, bulletSpeed: 110, noReload: false,
    randomBulletColor: true, bulletSize: 0.055,
    slowOnHit: { factor: 0.7, dur: 1000 }, // slow target 30%
    ability: { name: 'Sticker Bomb', cd: 11000, desc: 'Throw sticker · 1 s immobilize · 35 dmg', type: 'throwbomb', radius: 3, color: 0xff44ff, weaponAbId: 'sticker_bomb' },
  },
  {
    id: 'harpoon_gun', name: 'Harpoon Gun', type: 'Heavy Projectile', slot: 'primary', playerOnly:true,
    mag: 3, reserve: 0, damage: 95, fireRate: 650, reloadTime: 600,
    auto: false, pellets: 1, spread: 0, adsZoom: 40, bulletSpeed: 220, noReload: true,
    bulletColor: 0xb8b8b8, bulletSize: 0.08, maxRange:60,
  },
  {
    id: 'mortar_rifle', name: 'Mortar Rifle', type: 'Indirect Explosive', slot: 'primary',
    mag: 3, reserve: 12, damage: 270, headshotMult: 1, fireRate: 1200, reloadTime: 2800,
    auto: false, pellets: 1, spread: 0.006, adsZoom: 48, bulletSpeed: 60, noReload: false,
    bulletColor: 0x445533, bulletSize: 0.13, splashRadius: 8, splashDamage: 60,
    arcShot: true, // gravity-affected trajectory. A shell that lands ON somebody is 270 (no headshot bonus); the blast round it is 60 within 8 m
    ability: { name: 'Airburst', cd: 14000, desc: 'Shell explodes above target · 8 m AOE · 60 dmg', type: 'aoe', radius: 8, damage: 60, color: 0xffaa55, weaponAbId: 'airburst' },
  },
  {
    id: 'arc_torrent', archived: true, name: 'Arc Torrent', type: 'Beam', slot: 'primary',
    mag: 100, reserve: 200, damage: 5, fireRate: 100, reloadTime: 2400,
    auto: true, pellets: 1, spread: 0.006, adsZoom: 50, bulletSpeed: 240, noReload: false,
    bulletColor: 0xaaeeff, bulletSize: 0.045,
    maxRange: 5, // bullets vanish past 5 m → effective short range
    disableOnHit: 2000, // 2 s bot weapon disable
    ability: { name: 'Surge', cd: 12000, desc: '5 m AOE shock · 80 dmg · 3 s disable', type: 'aoe', radius: 5, damage: 80, color: 0xaaeeff },
  },
  {
    id: 'firework_launcher', archived: true, name: 'Firework Launcher', type: 'Explosive', slot: 'primary',
    mag: 2, reserve: 10, damage: 50, fireRate: 850, reloadTime: 2400,
    auto: false, pellets: 1, spread: 0.008, adsZoom: 48, bulletSpeed: 58, noReload: false,
    bulletColor: 0xff44aa, bulletSize: 0.13,
    leaveBurnZone: { radius: 3, dps: 3, dur: 10000 }, // walk-through DOT
    ability: { name: 'Grand Finale', cd: 14000, desc: 'Fire 5 fireworks in a spread', type: 'multishot', count: 5, spread: 0.14, noADS: true },
  },
  {
    id: 'switchblade_gun', archived: true, name: 'Switchblade Gun', type: 'Adaptive', slot: 'primary',
    mag: 12, reserve: 36, damage: 50, fireRate: 350, reloadTime: 2000,
    auto: false, pellets: 1, spread: 0.004, adsZoom: 48, bulletSpeed: 160, noReload: false,
    bulletColor: 0xcc66ff, bulletSize: 0.06,
    splitMechanic: true, // first shot of "cycle" = 100 dmg; lands hit → resets to charged
    ability: { name: 'Recombine', cd: 9000, desc: 'Instantly reset to charged form', type: 'switchblade_reset' },
  },
  {
    id: 'flechette', archived: true, name: 'Flechette Rifle', type: 'Precision AR', slot: 'primary',
    mag: 40, reserve: 120, damage: 16, fireRate: 70, reloadTime: 2000,
    auto: true, pellets: 1, spread: 0.003, adsZoom: 44, bulletSpeed: 175, noReload: false,
    bulletColor: 0xcccccc, bulletSize: 0.04,
    headshotMult: 4, // now genuinely read — see headshotMultFor()
    ability: { name: 'Needle Storm', cd: 9000, desc: 'Fire 12 flechettes instantly', type: 'fanfire', count: 12, delay: 22 },
  },
  {
    id: 'burst_cannon', archived: true, name: 'Burst Cannon', type: 'Heavy Burst Rifle', slot: 'primary',
    mag: 24, reserve: 72, damage: 40, fireRate: 420, reloadTime: 2200,
    auto: true, pellets: 1, spread: 0.007, adsZoom: 42, bulletSpeed: 155, noReload: false,
    bulletColor: 0xffaa22, bulletSize: 0.05,
    burstSize: 3, burstDelay: 65, // 3-round bursts
    ability: { name: 'Stabilizer', cd: 10000, desc: '4 s · zero recoil + tight spread', type: 'buff', duration: 4000, spreadMult: 0.1 },
  },
  {
    id: 'coilgun', archived: true, name: 'Coilgun', type: 'Electromagnetic Rifle', slot: 'primary',
    mag: 5, reserve: 20, damage: 92, fireRate: 900, reloadTime: 2800,
    auto: false, pellets: 1, spread: 0, adsZoom: 30, bulletSpeed: 320, noReload: false,
    bulletColor: 0x66ddff, bulletSize: 0.055,
    ability: { name: 'Overcharge', cd: 17000, desc: 'Piercing 220 dmg shot', type: 'powershot', pellets: 1, spreadMult: 0, weaponAbId: 'coilgun_ab' },
  },
  {
    id: 'smart_smg', archived: true, name: 'Smart SMG', type: 'Tracking SMG', slot: 'primary',
    mag: 36, reserve: 144, damage: 9, fireRate: 45, reloadTime: 1700,
    auto: true, pellets: 1, spread: 0.015, adsZoom: 50, bulletSpeed: 140, noReload: false,
    bulletColor: 0x99ff99, bulletSize: 0.05,
    tracking: 0.15, // slight magnetism toward nearest target (stub)
    ability: { name: 'Target Link', cd: 13000, desc: '3 s · enhanced bullet tracking', type: 'buff', duration: 3000, spreadMult: 0.3, trackingBoost: true },
  },
  {
    id: 'amr', archived: true, activeReload: true, name: 'Anti-Materiel Rifle', type: 'Heavy Sniper', slot: 'primary',
    pierce: { extra: 2, keep: 0.8 },   // 🎯 goes through 2 more enemies, each taking 80% of the last one's damage (client: the bullet loop; published as a trait)
    mag: 3, reserve: 12, damage: 180, fireRate: 1600, reloadTime: 3400,
    auto: false, pellets: 1, spread: 0, adsZoom: 14, bulletSpeed: 260, bulletSpeedMult: 10, noReload: false,
    bulletColor: 0xddaa44, bulletSize: 0.075,
    ignoreDefenses: true, // bypasses parry/deflect/spawn shield/riot shield
    ability: { name: 'Armor Break', cd: 18000, desc: 'Next shot ignores all armor', type: 'powershot', pellets: 1, spreadMult: 0, weaponAbId: 'amr' },
  },
  {
    id: 'air_rifle', name: 'Compressed Air Rifle', type: 'Silent Rifle', slot: 'primary',
    mag: 20, reserve: 80, damage: 51, fireRate: 180, reloadTime: 2000,
    auto: false, pellets: 1, spread: 0.004, adsZoom: 38, bulletSpeed: 145, noReload: false,
    recoil: { up: 0.006, side: 0.003, climb: 0.1, max: 1.6, recover: 9, adsMult: 0.55 },
    bulletColor: 0xaaccff, bulletSize: 0.04,
    silentShots: true, // bots can't "hear" gunfire (stub — bots don't track audio yet)
    ability: { name: 'Silent Step', cd: 11000, desc: '5 s · reduced footstep noise', type: 'buff', duration: 5000, stealth: true },
  },
  {
    id: 'shockwave_launcher', archived: true, name: 'Shockwave Launcher', type: 'Knockback Heavy', slot: 'primary',
    mag: 4, reserve: 16, damage: 48, fireRate: 950, reloadTime: 2600,
    auto: false, pellets: 1, spread: 0.005, adsZoom: 48, bulletSpeed: 80, noReload: false,
    bulletColor: 0xddddff, bulletSize: 0.13,
    knockback: 8, // pushes target 8 units away on hit (stub)
    ability: { name: 'Concussion Blast', cd: 13000, desc: 'Huge knockback pulse · 5 m AOE', type: 'aoe', radius: 5, damage: 48, color: 0xddddff },
  },
  {
    id: 'twin_ar', name: 'Twin Barrel AR', type: 'Dual Rifle', slot: 'primary',
    mag: 32, reserve: 96, damage: 20, fireRate: 150, reloadTime: 2200,
    auto: true, pellets: 2, spread: 0.012, adsZoom: 44, bulletSpeed: 150, noReload: false,
    bulletColor: 0xffcc66, bulletSize: 0.04,
    ability: { name: 'Dual Burst', cd: 9000, desc: 'Fire both barrels at once · heavy recoil', type: 'fanfire', count: 4, delay: 30 },
  },
  {
    id: 'swarm_rifle', name: 'Swarm Rifle', type: 'Tracking AR', slot: 'primary',
    mag: 60, reserve: 180, damage: 11, fireRate: 45, reloadTime: 2300,
    auto: true, pellets: 1, spread: 0.018, adsZoom: 50, bulletSpeed: 110, noReload: false,
    bulletColor: 0xff00ff, bulletSize: 0.05,
    tracking: 0.45, // STRONG bullet magnetism (much higher than smart_smg's 0.15)
    ability: { name: 'Hive Mode', cd: 11000, desc: 'Bullets split into 3 tracking rounds for 3 s', type: 'buff', duration: 3000, pelletsAdd: 2, trackingBoost: true },
  },
  {
    id: 'storm_cannon', archived: true, name: 'Storm Cannon', type: 'Lightning Explosive', slot: 'primary',
    mag: 4, reserve: 16, damage: 70, fireRate: 600, reloadTime: 2400,
    auto: false, pellets: 1, spread: 0.005, adsZoom: 46, bulletSpeed: 90, noReload: false,
    bulletColor: 0xaaeeff, bulletSize: 0.14,
    splashRadius: 4, splashDamage: 50,
    ability: { name: 'Thunderstorm', cd: 15000, desc: 'Random lightning strikes · 5 bolts · 60 dmg ea.', type: 'aoe', radius: 10, damage: 60, color: 0xaaeeff, weaponAbId: 'thunderstorm' },
  },
  {
    id: 'prism_launcher', archived: true, name: 'Prism Launcher', type: 'Bouncing Light', slot: 'primary',
    mag: 12, reserve: 36, damage: 38, fireRate: 380, reloadTime: 2200,
    auto: false, pellets: 1, spread: 0.004, adsZoom: 46, bulletSpeed: 100, noReload: false,
    bulletColor: 0xffaaff, bulletSize: 0.08,
    bounce: { maxBounces: 4, speedMult: 1.2 }, // each bounce speeds up
    ability: { name: 'Rainbow Split', cd: 12000, desc: 'Fire 5 prisms in a spread', type: 'multishot', count: 5, spread: 0.18, noADS: true },
  },
  {
    id: 'foam_cannon', archived: true, name: 'Foam Cannon', type: 'Industrial Utility', slot: 'primary',
    mag: 6, reserve: 24, damage: 18, fireRate: 700, reloadTime: 2200,
    auto: false, pellets: 1, spread: 0.008, adsZoom: 50, bulletSpeed: 70, noReload: false,
    bulletColor: 0xddddee, bulletSize: 0.12,
    foamWall: true, slowOnHit: { factor: 0.5, dur: 2000 },
    ability: { name: 'Foam Fortress', cd: 14000, desc: 'Wall of foam in front · blocks shots', type: 'aoe', radius: 4, damage: 0, color: 0xddddee, foamFortress: true },
  },
  {
    id: 'airburst_projector', archived: true, name: 'Airburst Projector', type: 'Knockback Tech', slot: 'primary',
    mag: 8, reserve: 32, damage: 22, fireRate: 500, reloadTime: 2000,
    auto: true, pellets: 1, spread: 0.006, adsZoom: 48, bulletSpeed: 200, noReload: false,
    bulletColor: 0xaaffff, bulletSize: 0.07,
    knockback: 5, // pushes target on hit
    ability: { name: 'Cyclone Pulse', cd: 11000, desc: 'AOE 5 m · launch all hit enemies up', type: 'aoe', radius: 5, damage: 30, color: 0xaaffff, launchVel: 12 },
  },
  {
    id: 'glassmaker', archived: true, name: 'Glassmaker', type: 'Caustic Projectile', slot: 'primary',
    mag: 10, reserve: 40, damage: 28, fireRate: 320, reloadTime: 2200,
    auto: true, pellets: 1, spread: 0.005, adsZoom: 48, bulletSpeed: 95, noReload: false,
    bulletColor: 0xccffee, bulletSize: 0.07,
    leaveShards: { dur: 5000, dps: 6 }, // leaves a sharp glass field (DOT)
    ability: { name: 'Crystal Rain', cd: 13000, desc: 'Fire 6 glass blobs · sharp field everywhere', type: 'multishot', count: 6, spread: 0.14, noADS: true },
  },
  {
    id: 'seismic_hammer', archived: true, name: 'Seismic Hammer', type: 'Ground Shockwave', slot: 'primary',
    mag: 4, reserve: 16, damage: 70, fireRate: 950, reloadTime: 2600,
    auto: false, pellets: 1, spread: 0.003, adsZoom: 46, bulletSpeed: 65, noReload: false,
    bulletColor: 0x885522, bulletSize: 0.12,
    groundWave: true, launchOnHit: 10,
    ability: { name: 'Earthbreaker', cd: 16000, desc: 'Massive ground slam · 8 m · launch all', type: 'aoe', radius: 8, damage: 80, color: 0x885522, launchVel: 14 },
  },
  {
    id: 'painter_beam', archived: true, name: 'Painter Beam', type: 'Effect Painter', slot: 'primary',
    mag: 60, reserve: 180, damage: 6, fireRate: 80, reloadTime: 2400,
    auto: true, pellets: 1, spread: 0.012, adsZoom: 50, bulletSpeed: 145, noReload: false,
    bulletColor: 0xffff44, bulletSize: 0.06,
    paintEffect: true, // cycles colors → various ground effects (stub)
    ability: { name: 'Spectrum Blast', cd: 12000, desc: 'All 4 paint effects at once · 6 m AOE', type: 'aoe', radius: 6, damage: 0, color: 0xffff44, spectrumBlast: true },
  },
  {
    id: 'portal_launcher', archived: true, name: 'Portal Launcher', type: 'Spatial', slot: 'primary',
    mag: 6, reserve: 12, damage: 10, fireRate: 500, reloadTime: 2400,
    auto: false, pellets: 1, spread: 0.005, adsZoom: 50, bulletSpeed: 95, noReload: false,
    bulletColor: 0x66ccff, bulletSize: 0.10,
    portal: true, portalDur: 4000,
    ability: { name: 'Portal Storm', cd: 18000, desc: '3 portals at random spots', type: 'multishot', count: 3, spread: 0.20, noADS: true },
  },
  {
    id: 'gravity_paint', archived: true, name: 'Gravity Paint', type: 'Reality Paint', slot: 'primary',
    mag: 30, reserve: 90, damage: 4, fireRate: 120, reloadTime: 2500,
    auto: true, pellets: 1, spread: 0.01, adsZoom: 50, bulletSpeed: 110, noReload: false,
    bulletColor: 0xaa44ff, bulletSize: 0.06,
    gravityZone: true, // paints altered-gravity zones (stub)
    ability: { name: 'Anti-Grav Field', cd: 15000, desc: '5 m zone · low gravity · 8 s', type: 'aoe', radius: 5, damage: 0, color: 0xaa44ff, antiGrav: true },
  },
  {
    id: 'traffic_controller', archived: true, name: 'Traffic Controller', type: 'Signal Painter', slot: 'primary',
    mag: 18, reserve: 54, damage: 4, fireRate: 200, reloadTime: 2000,
    auto: false, pellets: 1, spread: 0.005, adsZoom: 50, bulletSpeed: 130, noReload: false,
    bulletColor: 0xff2200, bulletSize: 0.07,
    trafficCycle: ['red','yellow','green'], // sign color cycles per shot
    ability: { name: 'Gridlock', cd: 13000, desc: 'AOE red sign · 4 m · freeze 2 s', type: 'aoe', radius: 4, damage: 0, color: 0xff2200, trafficStop: true },
  },
  {
    id: 'pinball_launcher', archived: true, name: 'Pinball Launcher', type: 'Chaos Heavy', slot: 'primary',
    mag: 3, reserve: 12, damage: 60, fireRate: 900, reloadTime: 2800,
    auto: false, pellets: 1, spread: 0.004, adsZoom: 46, bulletSpeed: 90, noReload: false,
    bulletColor: 0xffaa44, bulletSize: 0.14,
    bounce: { maxBounces: 10, speedMult: 1.4 }, // most bounces, biggest accel
    ability: { name: 'Multiball', cd: 14000, desc: 'Fire 3 pinballs in a cone', type: 'multishot', count: 3, spread: 0.12, noADS: true },
  },
  {
    id: 'machine_pistol', killReload: 0.5, name: 'Machine Pistol', type: 'Secondary', slot: 'secondary',
    mag: 24, reserve: 96, damage: 20, fireRate: 70, reloadTime: 1500,   // 14 -> 20
    auto: true, pellets: 1, spread: 0.013, adsZoom: 50, bulletSpeed: 130, noReload: false,
    // Barely kicks: about a quarter of what a gun like it gets by itself. The easy one to hold on somebody; its short range is the price.
    recoil: { up: 0.0011, side: 0.0006, climb: 0.018, max: 1.3, recover: 10, adsMult: 0.52 },
    ability: { name: 'Akimbo', cd: 8000, desc: 'Dual-wield · 2 shots per trigger for 4 s', type: 'buff', duration: 4000, rateMult: 0.5, akimbo: true },
  },
  {
    id: 'gatecrasher', name: 'Gatecrasher', type: 'Secondary · Piercer Burst', slot: 'secondary',
    mag: 36, reserve: 108, damage: 5, fireRate: 260, reloadTime: 1650,
    auto: false, pellets: 1, spread: 0.007, adsZoom: 50, bulletSpeed: 168, noReload: false,
    bulletColor: 0x9fd7ff, bulletSize: 0.036,
    recoil: { up: 0.005, side: 0.003, climb: 0.06, max: 1.45, recover: 10, adsMult: 0.45 },
    cycleBurst: { shots: 5, delay: 45, finisherDelay: 70, finisherWeaponId: 'gatecrasher_beam', finisherSpreadMult: 0, finisherColor: 0x88ccff, finisherSize: 0.07 },
  },
  {
    id: 'sawed_off', name: 'Shorty', type: 'Secondary', slot: 'secondary',   // (the Sawed-Off, renamed: the old Shorty was merged into it)
    mag: 2, reserve: 8, damage: 35, fireRate: 750, reloadTime: 2500, reloadStyle: 'shell',
    auto: false, pellets: 5, spread: 0.13, adsZoom: 58, bulletSpeed: 88, noReload: false,
    ability: { name: 'Double Barrel', cd: 11000, desc: 'Fire both barrels at once · 10 pellets', type: 'powershot', pellets: 10, spreadMult: 1.2, dmgMult: 1.1 },
  },
  {
    id: 'dart_gun', name: 'Dart Gun', type: 'Secondary', slot: 'secondary',
    mag: 6, reserve: 18, damage: 38, fireRate: 350, reloadTime: 1600,
    auto: false, pellets: 1, spread: 0.004, adsZoom: 50, bulletSpeed: 92, noReload: false,
    recoil: { up: 0.005, side: 0.003, climb: 0.1, max: 1.5, recover: 9, adsMult: 0.6 },
    bulletColor: 0x44ff66, bulletSize: 0.04,
    poisonOnHit: { dps: 12, dur: 4000 }, // 48 dmg over 4 s
    ability: { name: 'Toxin Dart', cd: 12000, desc: 'Next dart · poison DOT 80 dmg over 4 s', type: 'powershot', pellets: 1, spreadMult: 0, weaponAbId: 'toxin_dart' },
  },
  {
    id: 'laser_pointer', name: 'Laser Pointer', type: 'Secondary', slot: 'secondary',
    mag: 50, reserve: 0, damage: 6, fireRate: 80, reloadTime: 99999,
    auto: true, pellets: 1, spread: 0, adsZoom: 50, bulletSpeed: 240, noReload: true,
    bulletColor: 0xff2222, bulletSize: 0.03,
    hitscan: true, hitscanRange: 70, // instant beam — see fireHitscanShot
    ammoRegen: 6,
    blindOnHit: { dur: 800 }, // brief screen flash on player hit
    ability: { name: 'Blinding Flash', cd: 12000, desc: 'Strobe enemies in front · blinds 2 s', type: 'aoe', radius: 8, damage: 0, color: 0xffffff, weaponAbId: 'blind_flash' },
  },
  {
    id: 'machine_revolver', name: 'Machine Revolver', type: 'Secondary', slot: 'secondary', archived:true,
    mag: 8, reserve: 24, damage: 36, fireRate: 75, reloadTime: 2000,
    // Spray weapon: 0.03 -> 0.04 base, then it loosens another 0.007 a shot (up
    // to 0.04 more), so the back half of the mag goes everywhere.
    auto: true, pellets: 1, spread: 0.04, adsZoom: 50, bulletSpeed: 165, noReload: false,
    spreadBloom: { perShot: 0.007, max: 0.04 },
    recoil: { up: 0.006, side: 0.003, climb: 0.05, max: 2.2, recover: 8, adsMult: 0.55 },
    ability: { name: 'Wild Spin', cd: 11000, desc: 'Fan-fire all rounds instantly · wild', type: 'fanfire_all', delay: 35, fanSpread: 0.10 },
  },
  {
    id: 'auto_revolver', name: 'Auto Revolver', type: 'Secondary', slot: 'secondary',
    mag: 6, reserve: 24, damage: 42, fireRate: 120, reloadTime: 2000,
    // Wild by default (0.02, and 0.006 more with every shot): that is what makes Deadeye (spread x0.1) worth reaching for.
    auto: true, pellets: 1, spread: 0.02, adsZoom: 50, bulletSpeed: 175, noReload: false,
    spreadBloom: { perShot: 0.006, max: 0.035 },
    tracking: 0.10, // mild aim assist
    ability: { name: 'Deadeye', cd: 11000, desc: '3 s · strong aim assist', type: 'buff', duration: 3000, spreadMult: 0.1, trackingBoost: true },
  },
  {
    id: 'frost_blaster', name: 'Freeze Ray', type: 'Cryo Launcher', slot: 'secondary', archived: true,   // now the utility `freeze_ray`; kept here so weapon indices do not shift and the hit id stays 'frost_blaster'
    // One ball of ice, not much quicker than somebody running. Where it goes off everybody within 5 m is frozen for 3 s, and every other weapon hits them for +50% (cold.js; server: COLD).
    mag: 1, reserve: 0, damage: 25, headshotMult: 1, fireRate: 700, reloadTime: 99999,
    auto: false, pellets: 1, spread: 0, adsZoom: 50, bulletSpeed: 15, maxRange: 48, flightMs: 4200, noReload: true,
    bulletColor: 0x9fe4ff, bulletSize: 0.4, iceBall: { radius: 5, freeze: 3000, slow: 3900, ground: 5000, near: 3 },
    ammoRegen: 1 / 6, // the one shot comes back in 6 s
    ability: { name: 'Cryo Burst', cd: 12000, desc: 'Frost AOE · -25 speed all targets in 5 m', type: 'aoe', radius: 5, damage: 0, color: 0x99eeff, frostBurst: 25 },
  },
  { id: 'snub_revolver', name: 'Snubnose', type: 'Secondary', slot: 'secondary',
    mag: 6, reserve: 18, damage: 48, fireRate: 280, reloadTime: 1800,
    auto: false, pellets: 1, spread: 0.008, adsZoom: 50, bulletSpeed: 160, noReload: false,
    recoil: { up: 0.009, side: 0.005, climb: 0.15, max: 1.7, recover: 9, adsMult: 0.6 },
    ability: { name: 'Fan', cd: 7000, desc: 'Empty cylinder fast', type: 'fanfire', count: 6, delay: 60 } },
  { id: 'duelist_pistol', name: 'Duelist', type: 'Secondary', slot: 'secondary',
    mag: 1, reserve: 8, damage: 90, fireRate: 350, reloadTime: 1600,
    auto: false, pellets: 1, spread: 0.001, adsZoom: 44, bulletSpeed: 200, noReload: false,
    bulletColor: 0xddccaa,
    ability: { name: 'Honor Shot', cd: 12000, desc: 'Next shot · 180 dmg', type: 'powershot', pellets: 1, spreadMult: 0, dmgMult: 2.0 } },
  { id: 'mauser', name: 'Mauser C96', type: 'Secondary', slot: 'secondary',
    mag: 10, reserve: 30, damage: 36, fireRate: 150, reloadTime: 1800,
    auto: false, pellets: 1, spread: 0.006, adsZoom: 50, bulletSpeed: 150, noReload: false,
    recoil: { up: 0.008, side: 0.005, climb: 0.12, max: 1.8, recover: 8.5, adsMult: 0.6 },
    ability: { name: 'Rapid Strip', cd: 9000, desc: 'Empty mag at 2× rate', type: 'fanfire', count: 10, delay: 60 } },
  { id: 'nail_gun', name: 'Nail Gun', type: 'Secondary', slot: 'secondary',
    mag: 20, reserve: 60, damage: 27, fireRate: 110, reloadTime: 1600,
    auto: true, pellets: 1, spread: 0.005, adsZoom: 48, bulletSpeed: 140, noReload: false,
    recoil: { up: 0.007, side: 0.004, climb: 0.06, max: 2.0, recover: 8, adsMult: 0.55 },
    bulletColor: 0xccccaa, bulletSize: 0.03,
    ability: { name: 'Pin Down', cd: 8000, desc: 'Next shot deals 3× damage', type: 'powershot', pellets: 1, spreadMult: 0, dmgMult: 3 } },
  { id: 'boomstick', archived: true, name: 'Boomstick', type: 'Secondary', slot: 'secondary',
    mag: 2, reserve: 12, damage: 35, fireRate: 600, reloadTime: 2500, reloadStyle: 'shell',
    auto: false, pellets: 5, spread: 0.12, adsZoom: 56, bulletSpeed: 100, noReload: false,
    ability: { name: 'Both Barrels', cd: 11000, desc: 'Empty both at once', type: 'fanfire', count: 2, delay: 40 } },
  { id: 'signal_pistol', archived: true, name: 'Signal Pistol', type: 'Secondary', slot: 'secondary',
    mag: 1, reserve: 5, damage: 70, fireRate: 250, reloadTime: 2400,
    auto: false, pellets: 1, spread: 0, adsZoom: 54, bulletSpeed: 60, noReload: false,
    bulletColor: 0xffaa44, arcShot: true, // lobs and falls, doesn't fly flat like a bullet
    ability: { name: 'Beacon', cd: 18000, desc: 'Reveal enemies 3 s + 40 dmg AOE', type: 'aoe', radius: 6, damage: 40, color: 0xffaa44, reveal: true, revealDur: 3000 } },
  { id: 'throwing_axes', archived: true, name: 'Throwing Axes', type: 'Thrown', slot: 'secondary',
    mag: 1, reserve: 5, damage: 70, fireRate: 700, reloadTime: 1400,
    auto: false, pellets: 1, spread: 0.01, adsZoom: 50, bulletSpeed: 70, noReload: false,
    bulletColor: 0x8a5a2a, bulletSize: 0.10,
    ability: { name: 'Triple Toss', cd: 11000, desc: 'Throw 3 axes in a spread', type: 'multishot', count: 3, spread: 0.12 } },
  { id:'fission_disc', name:'Fission Disc', type:'Thrown', slot:'secondary', playerOnly:true, returningDisc:true,
    mag:1,reserve:0,damage:65,headshotMult:1,fireRate:300,reloadTime:0,
    auto:false,pellets:1,spread:0,adsZoom:60,bulletSpeed:90,maxRange:35,noReload:true,
    bulletColor:0xa5f542,desc:'Reusable disc. 65 damage per pass. Returns automatically; 0.3s catch recovery.' },
  { id: 'boomerang', archived: true, name: 'Boomerang', type: 'Thrown', slot: 'secondary',
    mag: 1, reserve: 4, damage: 35, fireRate: 800, reloadTime: 1200,
    auto: false, pellets: 1, spread: 0, adsZoom: 50, bulletSpeed: 80, noReload: false,
    bulletColor: 0xcc8855,
    ability: { name: 'Trick Shot', cd: 9000, desc: 'Next throw deals 2× damage', type: 'powershot', pellets: 1, spreadMult: 0, dmgMult: 2 } },
  {
    id: 'slingshot',  name: 'Slingshot',  type: 'Secondary', slot: 'secondary',
    // A firehose of gravel: 9 a hit, twenty a second, and it never runs dry in a fight. The pellets fall and bounce: lob them at range.
    mag: 999,  reserve: 0,  damage: 9,  fireRate: 50,  reloadTime: 700,
    auto: true,  pellets: 1, spread: 0.020, adsZoom: 48, bulletSpeed: 80, noReload: true,
    arcShot: true, bounce: { maxBounces: 99, speedMult: 0.55 },
    // Pellets don't vanish on a miss: they bounce until they run out of energy,
    // then lie where they landed, and only go away 5 s after they were fired.
    linger: { ms: 5000, restSpeed: 14, maxResting: 120 },
    bulletColor: 0x9a8c72, bulletSize: 0.045,
    ability: { name: 'Volley', cd: 8000, desc: 'Loose 5 pellets in a spread', type: 'multishot', count: 5, spread: 0.18 },
  },
  { id: 'event_horizon', archived: true, name: 'Event Horizon Rifle', type: 'Gravity AR', slot: 'primary',
    mag: 18, reserve: 54, damage: 75, fireRate: 280, reloadTime: 2400,
    auto: true, pellets: 1, spread: 0.005, adsZoom: 46, bulletSpeed: 140, noReload: false,
    bulletColor: 0x6633ff, bulletSize: 0.07,
    ability: { name: 'Collapse', cd: 14000, desc: 'Gravity field · 8 m AOE 80 dmg · slows', type: 'aoe', radius: 8, damage: 80, color: 0x6633ff, frostBurst: 30 } },
  { id: 'storm_core', archived: true, name: 'Storm Core', type: 'Plasma Heavy', slot: 'primary',
    mag: 24, reserve: 72, damage: 55, fireRate: 220, reloadTime: 2300,
    auto: true, pellets: 1, spread: 0.008, adsZoom: 50, bulletSpeed: 130, noReload: false,
    bulletColor: 0x88ddff, bulletSize: 0.08, emissive: true,
    ability: { name: 'Supercell', cd: 16000, desc: 'Lightning storm · 10 m AOE 100 dmg', type: 'aoe', radius: 10, damage: 100, color: 0xaaeeff, launchVel: 6 } },
  { id: 'abs_zero', archived: true, name: 'Absolute Zero Projector', type: 'Cryo', slot: 'primary',
    mag: 30, reserve: 90, damage: 35, fireRate: 100, reloadTime: 2400,
    auto: true, pellets: 1, spread: 0.010, adsZoom: 48, bulletSpeed: 120, noReload: false,
    bulletColor: 0x99eeff, bulletSize: 0.06,
    ability: { name: 'Cryostasis', cd: 18000, desc: 'Freeze 9 m AOE · slows all', type: 'aoe', radius: 9, damage: 30, color: 0x99eeff, frostBurst: 60 } },
  { id: 'solar_lance', archived: true, name: 'Solar Lance', type: 'Beam', slot: 'primary',
    mag: 200, reserve: 0, damage: 12, fireRate: 40, reloadTime: 99999,
    auto: true, pellets: 1, spread: 0.002, adsZoom: 44, bulletSpeed: 220, noReload: true, ammoRegen: 2,
    bulletColor: 0xffee44, bulletSize: 0.05, emissive: true,
    ability: { name: 'Solar Flare', cd: 14000, desc: 'Blinding beam burst · 7 m AOE 90 dmg', type: 'aoe', radius: 7, damage: 90, color: 0xffee44, reveal: true, revealDur: 3000 } },
  { id: 'quantum_repeater', archived: true, name: 'Quantum Repeater', type: 'Time-Shift AR', slot: 'primary',
    mag: 22, reserve: 66, damage: 50, fireRate: 200, reloadTime: 2300,
    auto: true, pellets: 1, spread: 0.005, adsZoom: 48, bulletSpeed: 150, noReload: false,
    bulletColor: 0x66ffcc, bulletSize: 0.06,
    ability: { name: 'Timeline Break', cd: 15000, desc: 'Replay last mag instantly · 12 shots fast', type: 'fanfire', count: 12, delay: 40 } },
  { id: 'magnetar', archived: true, name: 'Magnetar Cannon', type: 'Magnetic Heavy', slot: 'primary',
    mag: 12, reserve: 36, damage: 90, fireRate: 500, reloadTime: 2600,
    auto: false, pellets: 1, spread: 0.003, adsZoom: 44, bulletSpeed: 140, noReload: false,
    bulletColor: 0xff77cc, bulletSize: 0.09,
    ability: { name: 'Polar Collapse', cd: 16000, desc: 'Magnetic implosion · 8 m AOE 120 dmg', type: 'aoe', radius: 8, damage: 120, color: 0xff77cc, launchVel: 14 } },
  { id: 'nebula_mortar', archived: true, name: 'Nebula Mortar', type: 'Cosmic Indirect', slot: 'primary',
    mag: 4, reserve: 16, damage: 110, fireRate: 800, reloadTime: 3000,
    auto: false, pellets: 1, spread: 0.002, adsZoom: 38, bulletSpeed: 70, noReload: false,
    bulletColor: 0x9966ff, bulletSize: 0.14,
    ability: { name: 'Starfall', cd: 20000, desc: 'Meteor shower · 12 m AOE 180 dmg', type: 'aoe', radius: 12, damage: 180, color: 0xaa88ff, launchVel: 8 } },
  { id: 'prism_engine', archived: true, name: 'Prism Engine', type: 'Refractive Beam', slot: 'primary',
    mag: 50, reserve: 150, damage: 22, fireRate: 70, reloadTime: 2200,
    auto: true, pellets: 1, spread: 0.004, adsZoom: 48, bulletSpeed: 160, noReload: false,
    bulletColor: 0xffaaff, bulletSize: 0.05, emissive: true,
    ability: { name: 'Refraction Overload', cd: 14000, desc: 'Fire 14 split-beams', type: 'multishot', count: 14, spread: 0.20 } },
  { id: 'void_harvester', archived: true, name: 'Void Harvester', type: 'Void Heavy', slot: 'primary',
    mag: 6, reserve: 24, damage: 130, fireRate: 700, reloadTime: 3000,
    auto: false, pellets: 1, spread: 0.002, adsZoom: 42, bulletSpeed: 120, noReload: false,
    bulletColor: 0x220033, bulletSize: 0.11, emissive: true,
    ability: { name: 'Consume', cd: 22000, desc: 'Detonate all remnants · 15 m AOE 250 dmg', type: 'aoe', radius: 15, damage: 250, color: 0x440066, frostBurst: 40 } },
  { id: 'pulse_needle', archived: true, name: 'Pulse Needle', type: 'Tracking Secondary', slot: 'secondary',
    mag: 12, reserve: 36, damage: 14, fireRate: 110, reloadTime: 1500,
    auto: true, pellets: 1, spread: 0.003, adsZoom: 50, bulletSpeed: 160, noReload: false,
    bulletColor: 0xff66cc, bulletSize: 0.03,
    ability: { name: 'Detonate', cd: 10000, desc: 'All pulse marks explode · 12-shot burst', type: 'fanfire', count: 12, delay: 30 } },
  {
    id: 'gau19', name: 'GAU-19 Heavy', type: 'Admin · Mounted MG', slot: 'primary',
    mag: 500, reserve: 1000, damage: 50, fireRate: 18, reloadTime: 4000,
    auto: true, pellets: 1, spread: 0.01, adsZoom: 50, bulletSpeed: 180, noReload: false,
    bulletColor: 0xffaa22, bulletSize: 0.06, adminItem: true,
    ability: { name: 'Sustained Fire', cd: 18000, desc: '8 s · double fire rate', type: 'buff', duration: 8000, rateMult: 0.5 },
  },
  {
    id: 'mk44', name: 'MK-44 Bushmaster', type: 'Admin · Chain Gun', slot: 'primary',
    mag: 360, reserve: 720, damage: 25, fireRate: 40, reloadTime: 3500,
    auto: true, pellets: 1, spread: 0.015, adsZoom: 48, bulletSpeed: 160, noReload: false,
    bulletColor: 0xddcc44, bulletSize: 0.055, adminItem: true,
    ability: { name: 'Saturation', cd: 14000, desc: '4 s · zero spread + fire rate', type: 'buff', duration: 4000, spreadMult: 0, rateMult: 0.6 },
  },
  {
    id: 'xm7', name: 'XM7 Service Rifle', type: 'Admin · Battle AR', slot: 'primary',
    mag: 40, reserve: 120, damage: 60, fireRate: 80, reloadTime: 1800,
    auto: true, pellets: 1, spread: 0, adsZoom: 42, bulletSpeed: 180, noReload: false,
    adminItem: true,
    ability: { name: 'Precision Fire', cd: 10000, desc: '5 s · perfect accuracy · +30% dmg', type: 'buff', duration: 5000, spreadMult: 0, dmgMult: 1.3 },
  },
  {
    id: 'barrett', activeReload: true, name: 'Barrett M82', type: 'Admin · Anti-Materiel', slot: 'primary',
    pierce: { extra: 2, keep: 0.8 },   // 🎯 goes through 2 more enemies, each taking 80% of the last one's damage (client: the bullet loop; published as a trait)
    mag: 5, reserve: 15, damage: 250, fireRate: 1100, reloadTime: 3200,
    auto: false, pellets: 1, spread: 0, adsZoom: 12, bulletSpeed: 320, bulletSpeedMult: 10, noReload: false,
    bulletColor: 0xffcc66, bulletSize: 0.08, adminItem: true,
    ability: { name: '.50 BMG Overload', cd: 16000, desc: 'Next shot · 600 dmg · pierces walls', type: 'powershot', pellets: 1, spreadMult: 0, weaponAbId: 'barrett_ab' },
  },
  {
    id: 'm134', name: 'M134 Minigun', type: 'Admin · Gatling', slot: 'primary',
    mag: 800, reserve: 0, damage: 15, fireRate: 25, reloadTime: 99999,
    auto: true, pellets: 1, spread: 0.018, adsZoom: 50, bulletSpeed: 170, noReload: true,
    bulletColor: 0xffaa44, bulletSize: 0.05, adminItem: true,
    ability: { name: 'Brrrrt!', cd: 15000, desc: '6 s · fire rate ×2', type: 'buff', duration: 6000, rateMult: 0.5 },
  },
  {
    id: 'hkmp7', killReload: 0.5, name: 'HK-MP7 Operator', type: 'Admin · PDW', slot: 'primary',
    mag: 60, reserve: 240, damage: 30, fireRate: 50, reloadTime: 1400,
    auto: true, pellets: 1, spread: 0, adsZoom: 50, bulletSpeed: 175, noReload: false,
    adminItem: true,
    ability: { name: 'Silenced Burst', cd: 9000, desc: '3 s · silent + ×0 spread', type: 'buff', duration: 3000, spreadMult: 0, stealth: true },
  },
  {
    id: 'p90_spec', killReload: 0.4, name: 'FN P-90 Special', type: 'Admin · Bullpup SMG', slot: 'primary',
    mag: 80, reserve: 240, damage: 22, fireRate: 60, reloadTime: 1500,
    auto: true, pellets: 1, spread: 0, adsZoom: 50, bulletSpeed: 165, noReload: false,
    adminItem: true,
    ability: { name: 'Spec Ops Drill', cd: 11000, desc: '4 s · piercing rounds', type: 'buff', duration: 4000, dmgMult: 1.5 },
  },
  {
    id: 'desert_eagle', activeReload: true, name: 'Desert Eagle', type: 'Admin · Hand Cannon', slot: 'secondary',
    mag: 7, reserve: 28, damage: 65, fireRate: 200, reloadTime: 1900,
    auto: false, pellets: 1, spread: 0.003, adsZoom: 48, bulletSpeed: 180, noReload: false,
    adminItem: true,
    ability: { name: 'Hand Cannon', cd: 10000, desc: 'Next shot · 195 dmg', type: 'powershot', pellets: 1, spreadMult: 0, weaponAbId: 'desert_eagle_ab' },
  },
  {
    id: 'm1911', name: 'M1911 Match', type: 'Admin · Match Pistol', slot: 'secondary',
    mag: 8, reserve: 32, damage: 50, fireRate: 120, reloadTime: 1300,
    auto: false, pellets: 1, spread: 0, adsZoom: 50, bulletSpeed: 175, noReload: false,
    adminItem: true,
    ability: { name: 'Mozambique', cd: 7000, desc: 'Triple-tap · 3 shots in 90ms', type: 'fanfire', count: 3, delay: 30 },
  },
  {
    id: 'glock18', killReload: 0.5, name: 'Glock-18 Auto', type: 'Admin · Full-Auto Pistol', slot: 'secondary',
    mag: 33, reserve: 99, damage: 30, fireRate: 70, reloadTime: 1500,
    auto: true, pellets: 1, spread: 0.008, adsZoom: 50, bulletSpeed: 160, noReload: false,
    adminItem: true,
    ability: { name: 'Mag Dump', cd: 8000, desc: 'Empty 12 rounds instantly', type: 'fanfire', count: 12, delay: 30 },
  },
  {
    id: 'five_seven', killReload: 0.5, name: 'Five-seveN', type: 'Admin · Armor Piercer', slot: 'secondary',
    mag: 20, reserve: 60, damage: 40, fireRate: 130, reloadTime: 1400,
    auto: false, pellets: 1, spread: 0.003, adsZoom: 50, bulletSpeed: 200, noReload: false,
    bulletColor: 0xddddff, bulletSize: 0.035, adminItem: true,
    ignoreDefenses: true,
    ability: { name: 'AP Burst', cd: 12000, desc: '3 s · all shots pierce defenses', type: 'buff', duration: 3000, dmgMult: 1.3 },
  },
  {
    id: 'mg42', name: 'MG-42', type: 'MG', slot: 'primary',
    mag: 5000, reserve: 0, damage: 15, fireRate: 50, reloadTime: 99999,
    auto: true, pellets: 1, spread: 0.06, adsZoom: 55, bulletSpeed: 145, noReload: true,
    bulletColor: 0xffcc55, bulletSize: 0.055,
    ddayOnly: true,
    ability: null,
  },
  {
    id: 'rpg', name: 'RPG-7', type: 'Rocket', slot: 'primary',
    mag: 1, reserve: 9, damage: 180, fireRate: 1000, reloadTime: 2000,
    auto: false, pellets: 1, spread: 0.006, adsZoom: 48, bulletSpeed: 70, noReload: false,
    bulletColor: 0xff7722, bulletSize: 0.15, splashRadius: 5,
    ability: { name: 'Triple Warhead', cd: 16000, desc: 'Fire 3 rockets in a spread', type: 'multishot', count: 3, spread: 0.10, noADS: true },
  },
  {
    id: 'bazooka', name: 'Bazooka', type: 'Rocket', slot: 'primary', archived: true,
    mag: 1, reserve: 8, damage: 140, fireRate: 1100, reloadTime: 2600,
    auto: false, pellets: 1, spread: 0.005, adsZoom: 48, bulletSpeed: 64, noReload: false,
    bulletColor: 0xffaa33, bulletSize: 0.17, splashRadius: 6,
    ability: { name: 'Barrage', cd: 18000, desc: 'Unleash 4 rockets in a spread', type: 'multishot', count: 4, spread: 0.12, noADS: true },
  },
  {
    id: 'lancer', archived: true, name: 'Lancer', type: 'Blade Rifle', slot: 'primary',
    mag: 1, reserve: 24, damage: 95, fireRate: 900, reloadTime: 1700,
    auto: false, pellets: 1, spread: 0.004, adsZoom: 50, bulletSpeed: 150, noReload: false,
    ability: { name: 'Bayonet Charge', cd: 9000, type: 'blade_charge', distance: 8, bladeDamage: 50, noADS: true, desc: 'Lunge forward · blade contact deals 50' },
  },
  {
    id: 'traffic_cone', name: 'Traffic Cone', type: 'Thrown', slot: 'secondary',
    mag: 4, reserve: 16, damage: 38, fireRate: 320, reloadTime: 1400,
    auto: false, pellets: 1, spread: 0.010, adsZoom: 50, bulletSpeed: 62, noReload: false,
    bulletColor: 0xff6a00, bulletSize: 0.12,
    ability: { name: 'Cone Barrage', cd: 10000, desc: 'Hurl 4 cones in a spread', type: 'multishot', count: 4, spread: 0.12 },
  },
  {
    id: 'cream_pie', name: 'Cream Pie', type: 'Thrown', slot: 'secondary',
    mag: 5, reserve: 20, damage: 34, fireRate: 280, reloadTime: 1200,
    auto: false, pellets: 1, spread: 0.012, adsZoom: 50, bulletSpeed: 56, noReload: false,
    bulletColor: 0xfff4d8, bulletSize: 0.13, visionHit: { duration: 2000, color: '#fff4dc', most: 4 },   // a pie in the face
    ability: { name: 'Pie Platter', cd: 8000, desc: 'Fling 5 pies at once', type: 'multishot', count: 5, spread: 0.14 },
  },
  {
    id: 'cyroclasm', name: 'Cyroclasm', type: 'Cryo Burst', slot: 'primary',
    mag: 40, reserve: 200, damage: 20, fireRate: 60, reloadTime: 2400,
    auto: true, pellets: 1, spread: 0.012, adsZoom: 45, bulletSpeed: 130, noReload: false,
    bulletColor: 0xbdf3ff, bulletSize: 0.05,
    heatShots: 5, heatCooldown: 200,
    ability: { name: 'Cryo Dump', cd: 9000, desc: 'Whole magazine in one huge ice ball · ammo ×5 damage · freezes 2.5 s', type: 'cyro_laser', noADS: true },   // (cold.js)
  },
  {
    id: 'continuum', name: 'Continuum', type: 'Secondary', slot: 'secondary',
    mag: 5, reserve: 999999, damage: 30, fireRate: 250, reloadTime: 500,
    auto: true, pellets: 1, spread: 0.008, adsZoom: 50, bulletSpeed: 150, noReload: false,
    bulletColor: 0x8a5cff, bulletSize: 0.05,
    ability: { name: 'Overcharge', cd: 10000, desc: '3s · fire rate doubled', type: 'buff', duration: 3000, rateMult: 0.5 },
  },
  {
    id: 'storm_bloom', name: 'Storm Bloom', type: 'Lightning Shotgun', slot: 'primary',
    // 🌩️ Twenty pellets of 10 a blast (200 up close, 400 DPS), every one bursting where it lands. 99 blasts in the gun and no reload: when they are gone, they are gone.
    // No falloff: a pellet does its 10 wherever it lands; far away it is the spread that costs you.
    mag: 99, reserve: 0, damage: 10, fireRate: 500, reloadTime: 2400,
    auto: false, pellets: 20, spread: 0.052, fixedPelletPattern: 'ring',
    headshotMult: 1, // all 10 pellets land on a head at close range; x2 each was a 100-dmg one-shot
    adsZoom: 48, bulletSpeed: 138, noReload: true,
    bulletColor: 0x9fe8ff, bulletSize: 0.038,
    ability: { name: 'Ball Lightning', cd: 15000, desc: 'Slow orb · aura roots 1s · direct roots 3s', type: 'ball_lightning', noADS: true },
  },
  {
    // ⛓️ It climbs from 1 shot a second (cold: the fireRate below) to 14 while the trigger is down, and stutters past 72% (chainGunFireInterval).
    id: 'chain_gun', name: 'Chain Gun', type: 'Spin-Up LMG', slot: 'primary',
    mag: 100, reserve: 200, damage: 25, fireRate: 1000, reloadTime: 3200,
    auto: true, pellets: 1, spread: 0.022, adsZoom: 46, bulletSpeed: 140, noReload: false,
    bulletColor: 0xffbb55, bulletSize: 0.05,
    spinUp: { minInterval: 1000, maxInterval: 1000 / 14, spinPerShot: 0.35, idleDecayPerSec: 1.2,
              jitterStart: 0.72, maxJitter: 0.65 },
  },
  {
    // 🤠 Gunslinger: a revolver shotgun. Every pull sprays eight pellets wildly about the crosshair and kicks YOU the
    // other way (`shotBoost`, m/s: the Flamethrower's Air Blast is 24), so it is a mobility tool as much as a gun:
    // shoot at your feet to hop, shoot behind you to chase. Six shells in the cylinder.
    id: 'gunslinger', name: 'Gunslinger', type: 'Shotgun', slot: 'secondary',
    mag: 6, reserve: 24, damage: 14, fireRate: 600, reloadTime: 1800,
    auto: false, pellets: 8, spread: 0.13, adsZoom: 56, bulletSpeed: 140, noReload: false,
    bulletColor: 0xffcc44, bulletSize: 0.045, shotBoost: 9,
  },
  {
    // One vertical launch per shot; the missile has its own forward seeker.
    // Strictly P2W: see P2W_ITEM_IDS and the WEAPON_PRICE_MULT tier in WEAPON_COSTS.
    id: 'javelin_launcher', name: 'Javelin Launcher', type: 'Guided Launcher', slot: 'primary',
    mag: 6, reserve: 36, damage: 90, headshotMult: 1, fireRate: 1400, reloadTime: 3200,
    auto: false, pellets: 1, spread: 0, adsZoom: 40, bulletSpeed: 55, noReload: false,
    bulletColor: 0xffaa33, bulletSize: 0.12, splashRadius: 5, splashDamage: 70, tracking: true,
    lockOn: { climbHeight: 12, homingSpeed: 55, turnRate: 8, turnAccel: 48, hitRadius: 1.15, range: 70, coneDot: Math.cos(Math.PI / 4) },
    ability: { name: 'Skystrike', cd: 1400, desc: 'Launch one missile. It climbs, then locks onto enemies it can see.', type: 'javelin_launch', noADS: true },
  },
  {
    // 🔫🔫 Two pistols firing in turn: about 190 a second, true at first and looser as you hold on (spreadBloom), nearly nothing past 32 m.
    // CROSSFIRE empties all twenty forward in two thirds of a second, in a wild cone.
    id: 'akimbo', name: 'Akimbo', type: 'Dual Pistols', slot: 'secondary',
    mag: 20, reserve: 60, damage: 24, fireRate: 125, reloadTime: 1800,
    auto: true, pellets: 1, spread: 0.009, adsZoom: 55, bulletSpeed: 150, noReload: false,
    bulletColor: 0xffaa44, bulletSize: 0.04, moveBoost: 1.05,
    spreadBloom: { perShot: 0.0012, max: 0.012 },
    recoil: { up: 0.008, side: 0.006, climb: 0.12, max: 1.6, recover: 9, adsMult: 0.6 },
    ability: { name: 'Crossfire', cd: 14000, desc: 'Empty both guns forward · a wild spray', type: 'fanfire', count: 20, delay: 32, fanSpread: 0.20, noADS: true },
  },
  { id:'hellfire', name:'Hellfire', type:'Admin Prototype · Fire Beam', slot:'primary',
    adminItem:true, prototype:true, mag:120, reserve:240, damage:8, fireRate:75, reloadTime:2600,
    auto:true, pellets:1, spread:0, adsZoom:75, bulletSpeed:260, bulletColor:0xff5418, bulletSize:0.06,
    hitscan:true, hitscanRange:28, burnOnHit:{dps:7,dur:4000},
    ability:{name:'Hellfire Core',type:'hellfire_core',cd:0,noADS:true,desc:'Aim / E · 3 incendiary cores per life · no cooldown'} },
  { id:'omega_pistol', name:'Omega Pistol', type:'Admin · One-Shot Pistol', slot:'secondary',
    adminItem:true,prototype:true,damageLabel:'\u03a9',mag:1,reserve:0,damage:9999,fireRate:900,reloadTime:0,
    auto:false,pellets:1,spread:0,adsZoom:45,bulletSpeed:300,bulletColor:0xffffff,bulletSize:.06,
    noReload:true,hitscan:true,hitscanRange:100 },
  { id:'swap_gun', name:'Swap Gun', type:'Position Swap', slot:'secondary', playerOnly:true,
    mag:3,reserve:9,damage:0,fireRate:1250,reloadTime:1850,auto:false,pellets:1,spread:0,
    adsZoom:55,bulletSpeed:140,bulletColor:0x70e9db,bulletSize:.055,maxRange:42 },
  { id: 'phase_rifle', name: 'Phase Rifle', type: 'Admin · Sci-Fi Rifle', slot: 'primary',
    mag: 30, reserve: 90, damage: 22, fireRate: 90, reloadTime: 2000, headshotMult: 2.2,
    auto: true, pellets: 1, spread: 0.002, adsZoom: 50, bulletSpeed: 135, noReload: false,
    bulletColor: 0x66f0ff, bulletSize: 0.04, adminItem: true,
    // Rounds go through walls and cover for half damage while it lasts, and every enemy glows through them (see PHASE_FX).
    ability: { name: 'Phase Shift', cd: 18000, desc: '4s · rounds pass through walls for half damage · enemies glow through cover', type: 'buff', duration: 4000, weaponAbId: 'phase_rifle_ph', bulletColor: 0xc47bff, vision: true },
  },
  { id: 'chrono_pistol', name: 'Chrono Pistol', type: 'Admin · Time Pistol', slot: 'secondary',
    mag: 12, reserve: 48, damage: 34, fireRate: 140, reloadTime: 1300,
    auto: false, pellets: 1, spread: 0.004, adsZoom: 50, bulletSpeed: 170, noReload: false,
    bulletColor: 0x7af4ff, bulletSize: 0.04, adminItem: true,
    ability: { name: 'Rewind', cd: 22000, desc: 'Snap back to where you were 3 s ago, with the health you had then', type: 'rewind', rewindMs: 3000 },
  },
  // 🔫 Twin Burst: a semi shotgun. One pull fires two 48s 0.08 s apart and you are committed to both (the second goes whether or not you let go); then a full second before the next burst.
  // From the hip every bullet scatters; aiming down the sights removes the spread altogether. Strictly a secondary: 96 a burst, about 96 a second.
  { id: 'twin_burst', name: 'Twin Burst', type: 'Burst Pistol', slot: 'secondary',
    mag: 12, reserve: 36, damage: 48, fireRate: 80, reloadTime: 1800,
    auto: false, pellets: 1, spread: 0.07, adsSpreadMult: 0, adsZoom: 50, bulletSpeed: 150, noReload: false,
    heatShots: 2, heatCooldown: 920, quietBurst: true, bulletColor: 0xffa03a, falloffLift: 0.05,
    recoil: { up: 0.010, side: 0.006, climb: 0.18, max: 1.8, recover: 8, adsMult: 0.55 } },
  // ⚡ Energy Rifle: a slow, fat bolt of energy that bounces. Nothing about it is hitscan: it travels at 100, so it can be seen coming and dodged, and it is wide --
  // anyone within beamRadius (1.4) of its path takes the whole 45, whether it passed through them or only close by (a wall in between stops it), once per pass.
  // It rebounds off walls, floors and ceilings up to 4 times, and every rebound is a fresh pass. 3 a second, 12 in the magazine: seven body hits to drop 300.
  { id: 'energy_rifle', name: 'Energy Rifle', type: 'Energy Rifle', slot: 'primary',
    mag: 12, reserve: 36, damage: 45, fireRate: 333, reloadTime: 2000,
    headshotMult: 1, auto: true, pellets: 1, spread: 0.004, adsZoom: 46, bulletSpeed: 100, bulletSpeedMult: 0.4348, noReload: false,   // (every round flies 2.3x its listed speed, so this one is slowed to fly its own 100)
    bulletColor: 0x00e5ff, bulletSize: 0.30, beamRadius: 1.4, afterTrailMs: 800, bounce: { maxBounces: 4, speedMult: 1.0 }, flightMs: 3400,
    recoil: { up: 0.012, side: 0.006, climb: 0.20, max: 2.0, recover: 8, adsMult: 0.55 } },
  // 🌀 Gravity Cannon: one pull sends five slow spheres out together (and costs five rounds: 7 volleys a magazine). Each pulls everyone within 5 toward it as it flies -- a pull, never
  // a hold: you can still move, aim and shoot -- and goes through whoever it touches for 13. It goes off on a solid surface or at the end of its range, 20 to everyone within 4;
  // whoever the same sphere already hit takes only the 7 that tops them up to the higher of the two (it never stacks).
  { id: 'gravity_cannon', name: 'Gravity Cannon', type: 'Experimental', slot: 'primary',
    mag: 35, reserve: 105, damage: 13, fireRate: 1000, reloadTime: 2800, headshotMult: 1,
    auto: true, pellets: 5, ammoPerShot: 5, spread: 0.05, adsSpreadMult: 0.4, adsZoom: 46, bulletSpeed: 65, bulletSpeedMult: 0.4348, noReload: false,   // (every round flies 2.3x its listed speed, so these are slowed to fly their own 65)
    bulletColor: 0xa77bff, bulletSize: 0.22, maxRange: 55, pierce: { extra: 99, keep: 1 },
    gravSphere: { pullR: 5, boomR: 4, boom: 20, topup: 7 },
    recoil: { up: 0.016, side: 0.008, climb: 0.22, max: 2.0, recover: 7, adsMult: 0.55 } },
  // 🦟 THE MOSQUITO (a nickname: it is an ordinary-looking Uzi-style submachine gun): 12 a hit and 15 to the head, sixteen a second (192 DPS), 64 in the magazine. No recoil or spread; its
  // little rounds fly dead straight at 180.
  // MAGNETIC DRIFT: while it is firing, and only then, your CROSSHAIR is drawn gently toward whoever is nearest it (within `cone`, never through a wall). Let go and nothing moves.
  { id: 'mosquito', name: 'The Mosquito', type: 'Experimental', slot: 'primary', playerOnly: true,
    mag: 64, reserve: 256, damage: 12, fireRate: 62.5, reloadTime: 1800, headshotMult: 1.25,
    auto: true, pellets: 1, spread: 0, adsZoom: 52, bulletSpeed: 180, bulletSpeedMult: 0.4348, noReload: false,
    bulletColor: 0xffd27a, bulletSize: 0.07, flightMs: 1600,
    magnet: { cone: 0.24, range: 60, pull: 3.4, pullMax: 0.75 },
    recoil: { up: 0, side: 0, climb: 0, max: 0, recover: 10, adsMult: 0 } },
  // ⚡ VOLT ARC (Adaptive Discharge): lightning that picks its own way through the map -- see voltDischarge. Ten discharges a second,
  // 18 on the main arc (6 on a fork), once per opponent per discharge. No sights, no homing.
  { id: 'volt_arc', name: 'Volt Arc', type: 'Experimental', slot: 'primary', playerOnly: true,
    mag: 100, reserve: 200, damage: 18, fireRate: 100, reloadTime: 2000, headshotMult: 1,
    auto: true, pellets: 1, spread: 0, adsZoom: 50, bulletSpeed: 200, noReload: false, hitscan: true,
    bulletColor: 0x6fe9ff, bulletSize: 0.08, voltArc: true,
    recoil: { up: 0, side: 0, climb: 0, max: 0, recover: 10, adsMult: 0 } },
  // 🌀 THE CORKSCREW: one stupid mechanic. Its round does not fly straight: it corkscrews round the line through your crosshair, 0.9 out from it (it was 2.5: half of every turn went into the floor), one full turn every 18 m, the
  // same way every single shot (it leaves to the right and goes round anticlockwise; the circle opens over the first 5 m). Dead centre aim misses: you aim off to put a turn on them.
  // No spread, no recoil, no bloom: nothing random. 50 a hit, nine a second, 27 in the magazine, 2.8 s reload, flying at 60.
  { id: 'corkscrew', name: 'The Corkscrew', type: 'Experimental', slot: 'primary',
    mag: 27, reserve: 81, damage: 50, fireRate: 111, reloadTime: 2800, headshotMult: 1,
    auto: true, pellets: 1, spread: 0, adsZoom: 50, bulletSpeed: 60, bulletSpeedMult: 0.4348, noReload: false,   // (every round flies 2.3x its listed speed, so this one is slowed to fly its own 60)
    bulletColor: 0xffa21f, bulletSize: 0.12, corkscrew: { radius: 0.9, pitch: 18, ramp: 5 }, afterTrailMs: 420, trailScale: 0.42, flightMs: 2200,
    recoil: { up: 0, side: 0, climb: 0, max: 0, recover: 10, adsMult: 0 } },
  // 🌵 Thorncaster: an automatic thorn launcher. 32 a thorn, nine a second, 24 in the magazine. THORNBURST: every thorn that lands on someone stays in them for 3 s; the fourth
  // to land on the same person (all four still in) goes off for 40 more, and the count starts again. Direct hits only. 8 thorns drop 300: 7 x 32 = 224, + 40 for the burst at 4, + 40 more at 8.
  { id: 'thorncaster', name: 'Thorncaster', type: 'Thorn Launcher', slot: 'primary',
    mag: 24, reserve: 72, damage: 32, fireRate: 111, reloadTime: 2200, headshotMult: 1,
    auto: true, pellets: 1, spread: 0.012, adsZoom: 50, bulletSpeed: 140, bulletSpeedMult: 0.4348, noReload: false,   // (every round flies 2.3x its listed speed, so this one is slowed to fly its own 140)
    bulletColor: 0xa6e85a, bulletSize: 0.045, thornburst: { hits: 4, ms: 3000, bonus: 40 },
    recoil: { up: 0.012, side: 0.008, climb: 0.20, max: 2.2, recover: 8, adsMult: 0.55 } },
  // 🌀 RIFTMAKER: plain bolts; E throws a core that opens a rift (a dome) where it lands. Inside it you heal, and your shots through it hit 1.5x.
  { id: 'riftmaker', name: 'Riftmaker', type: 'Experimental', slot: 'primary', playerOnly: true,
    mag: 24, reserve: 72, damage: 34, fireRate: 250, reloadTime: 2200, headshotMult: 1.5,
    auto: true, pellets: 1, spread: 0, adsZoom: 50, bulletSpeed: 60, bulletSpeedMult: 0.4348, noReload: false,
    bulletColor: 0xc46bff, bulletSize: 0.14, flightMs: 2400, rift: { ms: 8000, radius: 3.2, damage: 1.5, heal: 6, healEvery: 500 },
    ability: { name: 'Open Rift', type: 'rift_zone', cd: 18000, noADS: true, desc: 'Throw a rift · heal inside · your shots through it hit 1.5x' },
    recoil: { up: 0.012, side: 0.006, climb: 0.18, max: 1.8, recover: 8, adsMult: 0.55 } },
  // 〰️ RESONATOR: a wave that grows as it goes, passes through people, bounces off walls three times (0.7x each bounce) and dies about 27 m out.
  { id: 'resonator', name: 'Resonator', type: 'Experimental', slot: 'primary', playerOnly: true,
    mag: 12, reserve: 48, damage: 55, fireRate: 500, reloadTime: 2000, headshotMult: 1,
    auto: true, pellets: 1, spread: 0, adsZoom: 55, bulletSpeed: 32, bulletSpeedMult: 0.4348, noReload: false,
    bulletColor: 0x53ffd8, bulletSize: 0.25, flightMs: 850, bounce: { maxBounces: 3, speedMult: 1 }, pierce: { extra: 99, keep: 1 }, wave: { grow: 1.25, keep: 0.7 },
    recoil: { up: 0.02, side: 0.008, climb: 0.12, max: 1.6, recover: 7, adsMult: 0.55 } },
  // 👥 AFTERIMAGE: every shot happens again half a second later, from the same spot along the same line.
  { id: 'afterimage', name: 'Afterimage', type: 'Secondary', slot: 'secondary', playerOnly: true,
    mag: 15, reserve: 60, damage: 28, fireRate: 240, reloadTime: 1400, headshotMult: 1.5,   // afterimage buff: the echo hits for double (28 then 56), comes in 0.35 s, no falloff, 15 rounds
    auto: false, pellets: 1, spread: 0.006, adsZoom: 55, bulletSpeed: 110, bulletSpeedMult: 0.4348, noReload: false,
    bulletColor: 0x9fd8ff, bulletSize: 0.07, echo: { ms: 350, dmgMult: 2 },
    recoil: { up: 0.016, side: 0.007, climb: 0.15, max: 1.6, recover: 9, adsMult: 0.55 } },
  { id: 'm4_commando', name: 'M4 Commando', type: 'AR', slot: 'primary',
    // 🎖️ Mobile precision: the AK20's lighter, quicker-handling cousin. 28 a shot at 10 a second is 280 DPS (the AK20's 241), a 24-round magazine,
    // and you carry it 5% faster (moveMult: only while it is in your hands). Bullets fly dead straight, like the AK20's.
    mag: 24, reserve: 72, damage: 28, fireRate: 100, reloadTime: 1900, headshotMult: 2,
    auto: true, pellets: 1, spread: 0, adsZoom: 48, bulletSpeed: 130, noReload: false, moveMult: 1.05 },
  { id: 'm12', name: 'M12 Machine Shotgun', type: 'Shotgun', slot: 'primary',
    // 🔫 A magazine-fed, fully automatic shotgun: ten 15-damage pellets a shot (150 up close), five shots a second, twelve shells, and it empties
    // them in under three seconds. Brutal inside ~15 m and useless past it (falloff 5-15 m), a very wide spread, the hardest recoil there is, and
    // no headshot bonus (a pellet is a pellet). Reload is a 3.2 s magazine change, not shell by shell.
    mag: 12, reserve: 48, damage: 15, fireRate: 200, reloadTime: 3200, headshotMult: 1,
    auto: true, pellets: 10, spread: 0.085, adsZoom: 55, bulletSpeed: 110, noReload: false,
    recoil: { up: 0.0075, side: 0.0065, climb: 0.058, max: 1.85, recover: 6.8, adsMult: 0.52 } },
  { id: 'mmg', name: 'MMG', type: 'Compact SMG', slot: 'primary',
    mag: 40, reserve: 160, damage: 20, headshotMult: 1.5, fireRate: 1000 / 22, reloadTime: 1500, weight: 0, moveMult: 1.05,
    auto: true, pellets: 1, spread: .011, adsZoom: 51, bulletSpeed: 130,
    recoil: { up: .012, side: .005, climb: .11, max: 2, recover: 9, adsMult: .58 } },
  { id:'rad_pulse', name:'Rad Pulse', type:'Energy Rifle', slot:'primary',
    mag:36,reserve:144,damage:18,headshotMult:1,fireRate:1000/6,reloadTime:2400,
    auto:true,pellets:1,spread:.004,adsZoom:48,bulletSpeed:140,bulletSpeedMult:1/2.3,noReload:false,
    bulletColor:0x92ff39,bulletSize:.065,radiationOnHit:{dps:2,permanent:true,maxStacks:3},
    recoil:{up:.005,side:.002,climb:.07,max:1.4,recover:9,adsMult:.5} },
  { id:'asmg9', name:'ASMG-9', type:'Secondary SMG', slot:'secondary',
    mag:40, reserve:120, damage:16, fireRate:1000/24, reloadTime:2000,
    auto:true, pellets:1, spread:Math.tan(Math.PI/180), adsZoom:52, bulletSpeed:130,
    movementSpread:{standing:1,walking:5,sprinting:9,jumping:12},
    recoil:{up:.006,side:.003,climb:.06,max:1.5,recover:10,adsMult:.55} },
  // 🦖 RAPTOR: a compact SMG between the Vector and the P90. Very quick to carry and a lot of damage up close; it fades hard with range.
  { id: 'raptor', name: 'Raptor', type: 'Compact SMG', slot: 'primary',
    mag: 36, reserve: 144, damage: 13, fireRate: 1000 / 26, reloadTime: 1600,
    auto: true, pellets: 1, spread: 0.012, adsZoom: 52, bulletSpeed: 126, noReload: false, weight: 0.02, moveMult: 1.05,
    recoil: { up: 0.0030, side: 0.0017, climb: 0.050, max: 2.1, recover: 8, adsMult: 0.55 } },
  // 🐂 BULLDOG: a bullpup rifle for people who aim. Slower than the AK20 and harder hitting, nearly straight, and it keeps its damage a long way out. 25 rounds and a slow reload are the price.
  { id: 'bulldog', name: 'Bulldog', type: 'Bullpup Rifle', slot: 'primary',
    mag: 25, reserve: 100, damage: 34, fireRate: 1000 / 9, reloadTime: 2200,
    auto: true, pellets: 1, spread: 0.001, adsZoom: 40, bulletSpeed: 152, noReload: false, weight: 0.15,
    recoil: { up: 0.0036, side: 0.0010, climb: 0.034, max: 1.3, recover: 10, adsMult: 0.45 } },
  // 🌩️ TEMPEST: a machine pistol that sprays. Quicker than the Machine Pistol and quick to reload; it kicks, it scatters and it holds 24. No falloff: 15 at any distance, if you can land it.
  { id: 'tempest', name: 'Tempest', type: 'Secondary · Machine Pistol', slot: 'secondary',
    mag: 24, reserve: 120, damage: 15, fireRate: 1000 / 18, reloadTime: 1400,
    auto: true, pellets: 1, spread: 0.024, adsZoom: 52, bulletSpeed: 122, noReload: false, weight: 0.03,
    recoil: { up: 0.0078, side: 0.0050, climb: 0.115, max: 2.8, recover: 7, adsMult: 0.65 } },
  // ── The conventional arsenal (twelve guns off one sheet). Archived 2026-12-04 until their balance is sorted out ──
  { id: 'vanguard', archived: true, name: 'Vanguard', type: 'Assault Rifle', slot: 'primary',
    mag: 30, reserve: 120, damage: 32, fireRate: 100, reloadTime: 2000,
    auto: true, pellets: 1, spread: 0.0035, adsZoom: 44, bulletSpeed: 140, noReload: false, weight: 0.14,
    recoil: { up: 0.0050, side: 0.0022, climb: 0.065, max: 1.7, recover: 9, adsMult: 0.55 } },
  { id: 'sentinel', archived: true, name: 'Sentinel', type: 'Marksman Rifle', slot: 'primary',
    mag: 12, reserve: 48, damage: 85, fireRate: 1000 / 3, reloadTime: 2300,
    auto: false, pellets: 1, spread: 0.0006, adsZoom: 28, bulletSpeed: 190, noReload: false, weight: 0.18,
    recoil: { up: 0.012, side: 0.0040, climb: 0.12, max: 1.7, recover: 8, adsMult: 0.55 } },
  { id: 'enforcer', archived: true, name: 'Enforcer', type: 'Battle Rifle', slot: 'primary',
    mag: 20, reserve: 80, damage: 56, fireRate: 200, reloadTime: 2300,
    auto: true, pellets: 1, spread: 0.0025, adsZoom: 42, bulletSpeed: 146, noReload: false, weight: 0.18,
    recoil: { up: 0.011, side: 0.0040, climb: 0.10, max: 1.7, recover: 8, adsMult: 0.55 } },
  { id: 'warden', archived: true, name: 'Warden', type: 'Light Machine Gun', slot: 'primary',
    mag: 100, reserve: 200, damage: 23, fireRate: 1000 / 14, reloadTime: 4200,
    auto: true, pellets: 1, spread: 0.013, adsSpreadMult: 0.55, adsZoom: 48, bulletSpeed: 132, noReload: false, weight: 0.30,
    recoil: { up: 0.0044, side: 0.0024, climb: 0.050, max: 2.2, recover: 7, adsMult: 0.5 } },
  { id: 'longbow', archived: true, name: 'Longbow', type: 'Heavy Sniper', slot: 'primary', activeReload: true,
    mag: 4, reserve: 20, damage: 165, fireRate: 1000 / 0.65, reloadTime: 3000,
    auto: false, pellets: 1, spread: 0, adsZoom: 13, bulletSpeed: 260, bulletSpeedMult: 8, noReload: false, weight: 0.36,
    recoil: { up: 0.034, side: 0.0090, climb: 0.30, max: 1.6, recover: 5, adsMult: 0.7 } },
  { id: 'spectre', archived: true, name: 'Spectre', type: 'Suppressed SMG', slot: 'primary',
    mag: 32, reserve: 160, damage: 21, fireRate: 1000 / 17, reloadTime: 1700,
    auto: true, pellets: 1, spread: 0.008, adsZoom: 50, bulletSpeed: 118, noReload: false, weight: 0.04, moveMult: 1.04,
    recoil: { up: 0.0030, side: 0.0015, climb: 0.045, max: 1.9, recover: 9, adsMult: 0.55 } },
  { id: 'outlaw', archived: true, name: 'Outlaw', type: 'Double-Barrel Shotgun', slot: 'primary',
    mag: 2, reserve: 24, damage: 28, fireRate: 1000 / 3, reloadTime: 2200, reloadStyle: 'shell',
    auto: false, pellets: 10, spread: 0.058, adsSpreadMult: 0.75, adsZoom: 55, bulletSpeed: 108, noReload: false, weight: 0.12,
    recoil: { up: 0.022, side: 0.010, climb: 0.22, max: 1.8, recover: 7, adsMult: 0.6 } },
  { id: 'breach', archived: true, name: 'Breach', type: 'Pump-Action Shotgun', slot: 'primary',
    mag: 6, reserve: 36, damage: 22, fireRate: 1000 / 1.5, reloadTime: 3000, reloadStyle: 'shell',
    auto: false, pellets: 12, spread: 0.066, adsSpreadMult: 0.75, adsZoom: 55, bulletSpeed: 108, noReload: false, weight: 0.15,
    recoil: { up: 0.020, side: 0.0085, climb: 0.20, max: 1.8, recover: 8, adsMult: 0.6 } },
  { id: 'guardian', archived: true, name: 'Guardian', type: 'Secondary · Service Pistol', slot: 'secondary',
    mag: 17, reserve: 68, damage: 42, fireRate: 1000 / 6, reloadTime: 1500,
    auto: false, pellets: 1, spread: 0.004, adsZoom: 52, bulletSpeed: 130, noReload: false, weight: 0.04,
    recoil: { up: 0.0080, side: 0.0030, climb: 0.10, max: 1.6, recover: 10, adsMult: 0.5 } },
  { id: 'ironclad', archived: true, name: 'Ironclad', type: 'Secondary · Heavy Revolver', slot: 'secondary',
    mag: 5, reserve: 25, damage: 125, fireRate: 1000 / 1.5, reloadTime: 2600,
    auto: false, pellets: 1, spread: 0.002, adsZoom: 46, bulletSpeed: 142, noReload: false, weight: 0.10,
    recoil: { up: 0.026, side: 0.0080, climb: 0.26, max: 1.7, recover: 6, adsMult: 0.65 } },
  { id: 'sidewinder', archived: true, name: 'Sidewinder', type: 'Secondary · Burst Pistol', slot: 'secondary',
    // three rounds 0.06 s apart, then a breath: a quarter of a second a burst, twelve rounds a second while held
    mag: 18, reserve: 90, damage: 26, fireRate: 60, reloadTime: 1500, heatShots: 3, heatCooldown: 130, quietBurst: true,
    auto: true, pellets: 1, spread: 0.007, adsZoom: 52, bulletSpeed: 128, noReload: false, weight: 0.04,
    recoil: { up: 0.0062, side: 0.0028, climb: 0.10, max: 1.8, recover: 9, adsMult: 0.55 } },
  { id: 'phantom', archived: true, name: 'Phantom', type: 'Secondary · Suppressed Pistol', slot: 'secondary',
    mag: 12, reserve: 60, damage: 35, fireRate: 125, reloadTime: 1300,
    auto: false, pellets: 1, spread: 0.003, adsZoom: 52, bulletSpeed: 122, noReload: false, weight: 0.03,
    recoil: { up: 0.0054, side: 0.0022, climb: 0.075, max: 1.5, recover: 11, adsMult: 0.5 } },
  { id:'supernova',name:'Supernova',type:'Stellar Launcher',slot:'primary',playerOnly:true,
    mag:1,reserve:3,damage:480,headshotMult:1,fireRate:3200,reloadTime:3200,auto:false,pellets:1,spread:0,adsZoom:50,
    bulletSpeed:6,bulletColor:0xff9b45,bulletSize:.65,noReload:false,weight:.16,
    desc:'Charge a miniature star. It drifts forward, collapses, then releases an expanding blast. Shoot the star to destroy it.',
    supernova:true,chargeMs:2600,
    recoil:{up:.018,side:.005,climb:.10,max:1.5,recover:5,adsMult:.6} },
];

