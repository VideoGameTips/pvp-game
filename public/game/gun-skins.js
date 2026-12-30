// ── 🧰 Models are built when somebody needs one ─────────────────────────────
// There are 250 weapons, melee weapons and utilities, and you carry four. They were all built at every start: 17,000 parts and 50 MB. Now a table
// holds how each one is built, and `list[i]` builds model i the first time it is asked for. forEach, for…of and indexOf see only the models there are:
// putting everything away must not build anything.
function modelsOnDemand(count, build) {
  const list = [], there = new Set(), standIn = new THREE.Group();      // (standIn: an empty hand, while the drawings are still on their way, see looks.js)
  standIn.visible = false; standIn.add(standIn._flash = new THREE.Group());      // (a shot leaves it all the same)
  const keep = (i, value) => { there.add(i); Object.defineProperty(list, i, { value, writable: true, enumerable: true, configurable: true }); };
  const forget = i => { there.delete(i); Object.defineProperty(list, i, { enumerable: true, configurable: true, set: m => keep(i, m),
    get() {
      if (!havePack('guns')) return standIn;
      let m; try { m = build(i); } catch (e) { console.error('[model]', i, e); }
      keep(i, m || new THREE.Group());                 // (one that cannot be built is an empty hand, not a game that stops)
      return list[i];
    } }); };
  for (let i = 0; i < count; i++) forget(i);
  for (const [name, value] of [['standIn', standIn], ['has', i => there.has(i)], ['forget', forget], ['forEach', fn => { for (const i of there) fn(list[i], i, list); }],
    ['indexOf', m => { for (const i of there) if (list[i] === m) return i; return -1; }],
    [Symbol.iterator, function* () { for (const i of there) yield list[i]; }]]) Object.defineProperty(list, name, { value });
  return list;
}

// Order must match the WEAPONS array.
const GUN_BUILDERS = [
  () => buildAK20Default(),  // ak20
  () => buildSG8Default(),  // sg8
  () => buildSRXDefault(),  // srx
  () => buildRPDDefault(),  // rpd
  () => buildMP40Default(),  // mp40
  () => buildP90Default(),  // p90
  () => buildPaintballDefault(),  // paintball
  () => buildBurstDefault(),  // burst
  () => buildM4A1Default(),  // m4a1_arena
  () => buildLeverDefault(),  // lever
  () => buildVectorDefault(),  // vector
  () => buildCrossbowDefault(),  // crossbow
  () => buildFlamethrowerDefault(),  // flamethrower
  () => buildGrenadeDefault(),  // grenade_launcher
  () => buildRailgunDefault(),  // railgun
  () => buildMinigunDefault(),  // minigun
  () => buildFreezeGunDefault(),  // freeze_gun
  () => buildBoombowDefault(),  // boombow
  () => buildRevolverDefault(),  // revolver
  () => buildFlareDefault(),  // flare
  () => buildPistolDefault(),  // pistol
  () => buildShorty(),  // shorty
  () => buildCyclerDefault(),  // cycler
  () => buildHandCannonDefault(),  // hand_cannon
  () => buildThrowingKnives(),  // throwing_knives
  () => buildTaserDefault(),  // taser
  () => buildM1Garand(),  // m1_garand
  () => buildPlasmaCarbine(),  // plasma_carbine
  () => buildArcRifle(),  // arc_rifle
  () => buildGravityDefault(),  // gravity_launcher
  () => buildPotatoDefault(),  // potato_cannon
  () => buildStickerBlaster(),  // sticker_blaster
  () => buildHarpoonDefault(),  // harpoon_gun
  () => buildMortarDefault(),  // mortar_rifle
  () => buildArcTorrent(),  // arc_torrent
  () => buildFireworkLauncher(),  // firework_launcher
  () => buildSwitchbladeGun(),  // switchblade_gun
  // ── 3rd-batch primaries ──────────────────────────────────────────────────
  () => buildFlechette(),  // flechette
  () => buildBurstCannon(),  // burst_cannon
  () => buildCoilgun(),  // coilgun
  () => buildSmartSMG(),  // smart_smg
  () => buildAMRDefault(),  // amr
  () => buildAirRifleDefault(),  // air_rifle
  () => buildShockwaveLauncher(),  // shockwave_launcher
  () => buildTwinARDefault(),  // twin_ar
  // ── 😈 P2W primaries ─────────────────────────────────────────────────────
  () => buildSwarmDefault(),  // swarm_rifle
  () => buildStormCannon(),  // storm_cannon
  // ── 🔬 Tech / Physics primaries ──────────────────────────────────────────
  () => buildPrismLauncher(),  // prism_launcher
  () => buildFoamDefault(),  // foam_cannon
  () => buildAirburstProjector(),  // airburst_projector
  () => buildGlassmaker(),  // glassmaker
  () => buildSeismicHammer(),  // seismic_hammer
  () => buildPainterBeam(),  // painter_beam
  () => buildPortalLauncher(),  // portal_launcher
  () => buildGravityPaint(),  // gravity_paint
  () => buildTrafficController(),  // traffic_controller
  () => buildPinballLauncher(),  // pinball_launcher
  // ── New secondaries ────────────────────────────────────────────────────
  () => buildMachinePistolDefault(),  // machine_pistol
  () => buildGatecrasherDefault(),  // gatecrasher
  () => buildSawedOffDefault(),  // sawed_off
  () => buildDartGunDefault(),  // dart_gun
  () => buildLaserPointerDefault(),  // laser_pointer
  // ── 3rd-batch secondaries ─────────────────────────────────────────────────
  () => buildMachineRevolverDefault(),  // machine_revolver
  () => buildAutoRevolverDefault(),  // auto_revolver
  () => buildFrostBlaster(),  // frost_blaster
  // ── 🆕 Batch-4 secondaries (must match WEAPONS order) ──────────────────
  () => buildSnubRevolverDefault(),  // snub_revolver
  () => buildDuelistDefault(),  // duelist_pistol
  () => buildMauserDefault(),  // mauser
  () => buildNailGunDefault(),  // nail_gun
  () => buildBoomstick(),  // boomstick
  () => buildSignalPistol(),  // signal_pistol
  () => buildThrowingAxes(),  // throwing_axes
  () => buildFissionDisc(),   // fission_disc
  () => buildBoomerang(),  // boomerang
  () => buildSlingshotDefault(),  // slingshot
  // ── 🌌 SCI-FI P2W primaries ─────────────────────────────────────────────
  () => buildEventHorizon(),  // event_horizon
  () => buildStormCore(),  // storm_core
  () => buildAbsZero(),  // abs_zero
  () => buildSolarLance(),  // solar_lance
  () => buildQuantumRepeater(),  // quantum_repeater
  () => buildMagnetar(),  // magnetar
  () => buildNebulaMortar(),  // nebula_mortar
  () => buildPrismEngine(),  // prism_engine
  () => buildVoidHarvester(),  // void_harvester
  // ── 🌌 SCI-FI P2W secondaries ───────────────────────────────────────────
  () => buildPulseNeedle(),  // pulse_needle
  // ── 🪖 ADMIN primaries ───────────────────────────────────────────────────
  () => buildGAU19Default(),  // gau19
  () => buildMK44Default(),  // mk44
  () => buildXM7Default(),  // xm7
  () => buildBarrettDefault(),  // barrett
  () => buildM134Default(),  // m134
  () => buildMP7Default(),  // hkmp7
  () => buildP90SpecDefault(),  // p90_spec
  // ── 🪖 ADMIN secondaries ─────────────────────────────────────────────────
  () => buildDesertEagleDefault(),  // desert_eagle
  () => buildM1911Default(),  // m1911
  () => buildGlock18Default(),  // glock18
  () => buildFiveSevenDefault(),  // five_seven
  () => buildMG42Default(),  // mg42
  // 🚀 Rocket launchers (must align with the 'rpg'/'bazooka' WEAPONS slots)
  () => buildRPGDefault(),  // rpg
  () => buildBazookaDefault(),  // bazooka
  // ⚔️ Lancer (must align with the 'lancer' WEAPONS slot — right before the cone/pie)
  () => buildLancer(),  // lancer
  // ── 🚧 / 🥧 must mirror the two trailing WEAPONS entries ──
  () => buildTrafficConeDefault(),  // traffic_cone
  () => buildCreamPieDefault(),  // cream_pie
  () => buildCyroclasm(),  // cyroclasm
  () => buildContinuumDefault(),  // continuum
  () => buildStormBloom(),  // storm_bloom
  () => buildChainGunDefault(),  // chain_gun
  () => buildGunslingerDefault(),  // gunslinger
  () => buildJavelinDefault(),  // javelin_launcher
  () => buildAkimbo(),  // akimbo
  () => buildHellfireDefault(),  // hellfire
  () => buildOmegaDefault(),  // omega_pistol
  () => buildSwapGun(),   // swap_gun
  () => buildPhaseRifleDefault(),  // phase_rifle
  () => buildChronoDefault(),  // chrono_pistol
  () => buildTwinBurstDefault(),  // twin_burst
  () => buildEnergyRifle(),  // energy_rifle
  () => buildGravityCannonDefault(),  // gravity_cannon
  () => buildMosquito(),  // mosquito
  () => buildVoltArc(),  // volt_arc
  () => buildCorkscrew(),  // corkscrew
  () => buildThorncaster(),  // thorncaster
  () => buildRiftmaker(),  // riftmaker
  () => buildResonator(),  // resonator
  () => buildAfterimage(),  // afterimage
  () => buildM4Commando(),  // m4_commando
  () => buildM12Default(),  // m12
  () => buildMMGDefault(),  // mmg
  () => buildRadPulse(),   // rad_pulse
  () => buildASMG9Default(),  // asmg9
  () => buildRaptor(),  // raptor
  () => buildBulldog(),  // bulldog
  () => buildTempest(),  // tempest
  () => buildGunVanguard(),  // vanguard
  () => buildGunSentinel(),  // sentinel
  () => buildGunEnforcer(),  // enforcer
  () => buildGunWarden(),  // warden
  () => buildGunLongbow(),  // longbow
  () => buildGunSpectre(),  // spectre
  () => buildGunOutlaw(),  // outlaw
  () => buildGunBreach(),  // breach
  () => buildGunGuardian(),  // guardian
  () => buildGunIronclad(),  // ironclad
  () => buildGunSidewinder(),  // sidewinder
  () => buildGunPhantom(),  // phantom
  () => buildSupernova(),   // supernova
];
const _baseWeaponModels = modelsOnDemand(GUN_BUILDERS.length, i => finishStockModel('gun', GUN_BUILDERS[i](), i));   // as they come
const weaponModels = modelsOnDemand(GUN_BUILDERS.length, i => modelInHand('gun', i));                                // as you hold them: your skin, your wrap
// 🏹 HWACHA: a war cart. The rack's back faces you, a red-fletched tail in every hole; it empties as you fire.
function buildHwacha() {
  const g = new THREE.Group(), wood = _skM(0x8a5a30, 26), dark = _skM(0x5a3818, 20), iron = _skM(0x34363c, 90), red = _skM(0xc02a20, 40), gold = _skM(0xe0ac3c, 130), pale = _skM(0xe6d6a8, 18), blue = _skM(0x2a5a9a, 40);
  // ── the rack: a box full of holes, banded in iron, painted trim
  gpBox(g, wood, 0.168, 0.104, 0.124, 0, 0.004, -0.050);
  gpBox(g, dark, 0.160, 0.096, 0.004, 0, 0.004, 0.014); gpBox(g, dark, 0.160, 0.096, 0.004, 0, 0.004, -0.114);
  for (const z of [-0.100, -0.002]) { gpBox(g, iron, 0.174, 0.010, 0.010, 0, 0.058, z); gpBox(g, iron, 0.174, 0.010, 0.010, 0, -0.050, z); for (const s of [-1, 1]) gpBox(g, iron, 0.010, 0.112, 0.010, s * 0.086, 0.004, z); }
  for (const s of [-1, 1]) { gpBox(g, red, 0.002, 0.060, 0.086, s * 0.0848, 0.004, -0.051); gpCyl(g, gold, 0.016, 0.016, 0.003, 16, s * 0.0862, 0.004, -0.051, 0, Math.PI / 2); gpCyl(g, blue, 0.008, 0.008, 0.004, 16, s * 0.0866, 0.004, -0.051, 0, Math.PI / 2); }
  const arrows = [];
  for (let row = 0; row < 5; row++) for (let col = 0; col < 8; col++) {
    const x = -0.066 + col * 0.0189, y = -0.032 + row * 0.018, a = new THREE.Group(); a.position.set(x, y, 0);
    gpCyl(a, pale, 0.0024, 0.0024, 0.060, 5, 0, 0, 0.040);                                          // tail out the back
    for (const [w, h] of [[0.0090, 0.0014], [0.0014, 0.0090]]) gpBox(a, red, w, h, 0.022, 0, 0, 0.056);
    gpCyl(a, pale, 0.0024, 0.0024, 0.036, 5, 0, 0, -0.132);                                          // and the business end out the front
    gpMesh(a, new THREE.ConeGeometry(0.0055, 0.016, 5), iron, 0, 0, -0.156, -Math.PI / 2);
    gpCyl(a, dark, 0.0048, 0.0048, 0.018, 7, 0, 0, -0.130);                                           // the powder tube
    g.add(a); arrows.push(a);
  }
  arrows.sort(() => Math.random() - 0.5);                                                             // they leave from all over the rack
  // ── the cart: axle, two big spoked wheels, two push handles
  gpCyl(g, dark, 0.008, 0.008, 0.226, 8, 0, -0.062, -0.040, 0, Math.PI / 2);
  const wheels = [-1, 1].map(s => {
    const w = new THREE.Group(); w.position.set(s * 0.112, -0.062, -0.040); g.add(w);
    gpMesh(w, new THREE.TorusGeometry(0.060, 0.0085, 6, 20), dark, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 4; i++) gpBox(w, wood, 0.008, 0.118, 0.008, 0, 0, 0, i * Math.PI / 4);
    gpCyl(w, gold, 0.014, 0.014, 0.022, 10, 0, 0, 0, 0, Math.PI / 2); return w;
  });
  for (const s of [-1, 1]) { gpBox(g, wood, 0.016, 0.016, 0.250, s * 0.074, -0.052, 0.030, -0.04); gpCyl(g, red, 0.0105, 0.0105, 0.044, 8, s * 0.074, -0.057, 0.142); gpCyl(g, gold, 0.012, 0.012, 0.006, 8, s * 0.074, -0.0575, 0.166); }
  gpBox(g, wood, 0.150, 0.012, 0.016, 0, -0.050, 0.010);
  // ── the fuse, and the sparks that crawl down it
  gpCyl(g, pale, 0.0018, 0.0018, 0.046, 5, 0.060, 0.062, 0.022, 0.7);
  const sparkM = new THREE.MeshBasicMaterial({ color: 0xffd040 }), sparks = [];
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.0055), sparkM); m.visible = false; g.add(m); sparks.push(m); }
  g._rack = { arrows, sparks, wheels };
  return g;
}
// ── the structure: summoned with ;hwacha (admin), set off by shooting it. 200 Bow arrows (explosive, 200 damage) leave the rack.
// The owner's client fires them as its own Bow shots, so hits and blasts are the ordinary ones; everybody else just sees the cart and the arrows.
const HWACHA_SIZE = 8, HWACHA_ARROWS = 200, HWACHA_GAP = 24, HWACHA_FUSE = 700;
const _hwachas = new Map(), _hwRay = new THREE.Ray(), _hwHit = new THREE.Vector3();
function removeHwacha(owner, tell = true) {
  const h = _hwachas.get(owner); if (!h) return;
  scene.remove(h.mesh); _hwachas.delete(owner);
  if (tell && owner === myId) socket.emit('hwacha', { on: false });
}
function placeHwacha(owner, at, yaw) {
  removeHwacha(owner, false);
  const mesh = buildHwacha(); mesh.scale.setScalar(HWACHA_SIZE); mesh.position.copy(at); mesh.rotation.y = yaw; scene.add(mesh); mesh.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(0, 0, -0.05).applyMatrix4(mesh.matrixWorld), new THREE.Vector3(1.6, 1.4, 1.6));
  _hwachas.set(owner, { mesh, box, litAt: 0, fired: 0, doneAt: 0, map: activeMapName, epoch: matchEpoch });
}
function summonHwacha() {
  if (!currentUser?.isAdmin) return;
  if (!gameStarted || isDead || inLobby) { showAnnouncement('🏹 NO HWACHA', 'Get into a match first', '#ff8866', 1800); return; }
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); fwd.y = 0; fwd.normalize();
  const at = camera.position.clone().addScaledVector(fwd, 4);
  const ground = getGroundEyeY(at.x, at.z, camera.position.y) - PLAYER_EYE_HEIGHT;
  at.y = (ground > -1000 ? ground : camera.position.y - PLAYER_EYE_HEIGHT) + 0.131 * HWACHA_SIZE;   // on its wheels
  const yaw = Math.atan2(-fwd.x, -fwd.z);
  placeHwacha(myId, at, yaw); socket.emit('hwacha', { on: true, x: at.x, y: at.y, z: at.z, yaw });
  showAnnouncement('🏹 HWACHA', 'Shoot it to light the fuse', '#ffb060', 2200);
}
// one of my bolts moved from `from` to `to`: did it strike my cart?
function _hwachaShot(from, to) {
  const h = _hwachas.get(myId); if (!h || h.litAt) return;
  const len = from.distanceTo(to);
  if (!h.box.containsPoint(to)) {
    _hwRay.origin.copy(from); _hwRay.direction.copy(to).sub(from).normalize();
    if (!_hwRay.intersectBox(h.box, _hwHit) || _hwHit.distanceTo(from) > len) return;
  }
  h.litAt = performance.now(); flashAbilityName('FUSE LIT');
  playSoundEvent('air_burst', { volume: 0.7, pitch: 1.9, minGap: 0 });
}
function hwachaFlight() {                                                        // as fast and as flat as a Bow arrow used to be
  const bow = WEAPONS.find(w => w.id === 'boombow');
  return { speed: projectileBaseSpeed('boombow', bow, bow.bulletSpeed) * BULLET_SPEED_MULTIPLIER * bow.bulletSpeedMult, _arcG: 0.65 };
}
function _hwachaArrow(h) {
  const q = h.mesh.quaternion;
  const from = new THREE.Vector3((Math.random() - 0.5) * 0.14, -0.03 + Math.random() * 0.08, -0.18).applyMatrix4(h.mesh.matrixWorld);
  const dir = new THREE.Vector3((Math.random() - 0.5) * 0.34, 0.10 + (Math.random() - 0.4) * 0.22, -1).normalize().applyQuaternion(q);
  const bow = WEAPONS.find(w => w.id === 'boombow'), id = `local_${myId}_hw${Date.now()}_${h.fired}`;
  socket.emit('shoot', { x: from.x, y: from.y, z: from.z, dx: dir.x, dy: dir.y, dz: dir.z, weapon: 'boombow', projectileId: id });
  spawnLocalBullet(from, dir, id, true, bow.bulletSpeed, bow.bulletColor, bow.bulletSize, 'boombow', hwachaFlight());
}
function _hwachaTick() {
  if (!_hwachas.size) return;
  const now = performance.now();
  for (const [owner, h] of _hwachas) {
    if (h.map !== activeMapName || h.epoch !== matchEpoch) { removeHwacha(owner, false); continue; }
    if (owner !== myId || !h.litAt) continue;
    const R = h.mesh._rack, t = now - h.litAt - HWACHA_FUSE;
    R.sparks.forEach(s => { s.visible = !h.doneAt; s.position.set(0.060 + (Math.random() - 0.5) * 0.034, 0.078 + Math.random() * 0.026, 0.038 + (Math.random() - 0.5) * 0.030); });
    if (t < 0) continue;
    for (let n = 0; n < 3 && h.fired < Math.min(HWACHA_ARROWS, Math.floor(t / HWACHA_GAP) + 1); n++, h.fired++) _hwachaArrow(h);
    const left = Math.ceil(R.arrows.length * (1 - h.fired / HWACHA_ARROWS));
    R.arrows.forEach((a, i) => { a.visible = i < left; });
    if (h.fired >= HWACHA_ARROWS) { if (!h.doneAt) h.doneAt = now; else if (now - h.doneAt > 2500) removeHwacha(owner); }
  }
}
socket.on('hwacha', d => {
  if (d.id === myId) return;
  if (d.on) placeHwacha(d.id, new THREE.Vector3(d.x, d.y, d.z), d.yaw); else removeHwacha(d.id, false);
});
function paradoxEngineEvent(event,skinId) {
  if(event!=='swap-complete'&&skinId!=='swap_gun_paradox')return;
  if(WEAPONS[currentWeaponIdx]?.id!=='swap_gun'||!['primary','secondary'].includes(activeSlot))return;
  weaponModels[currentWeaponIdx]?._paradoxEvent?.(event);
}

// ════════════════════════════════════════════════════════════════════════════
// 🎨 WEAPON SKINS — recolor your gun + an optional flag/emblem decal. One global
//   pick applies to every gun. Country themes use real national flags; the
//   German theme uses the Iron Cross (Balkenkreuz — a legitimate military mark,
//   NOT a Nazi symbol) and deliberately includes no hate imagery.
// ════════════════════════════════════════════════════════════════════════════
function _flagCanvas(draw) {
  const c = document.createElement('canvas'); c.width = 96; c.height = 64;
  const ctx = c.getContext('2d');
  draw(ctx, 96, 64);
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}
const _star = (ctx, cx, cy, r, color, rot = -Math.PI / 2) => {
  ctx.fillStyle = color; ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = rot + i * 4 * Math.PI / 5;
    ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  ctx.closePath(); ctx.fill();
};
const FLAG_DRAW = {
  japan: (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#bc002d'; x.beginPath(); x.arc(w/2, h/2, h*0.28, 0, 7); x.fill(); },
  rising_sun: (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#bc002d'; x.save(); x.translate(w/2, h/2); for (let i = 0; i < 16; i++) { x.rotate(Math.PI/8); x.beginPath(); x.moveTo(0,0); x.lineTo(w, -6); x.lineTo(w, 6); x.fill(); } x.restore(); x.beginPath(); x.arc(w/2, h/2, h*0.22, 0, 7); x.fill(); },
  soviet: (x, w, h) => { x.fillStyle = '#c8102e'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffd700'; x.font = 'bold 30px serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('☭', w*0.28, h*0.42); _star(x, w*0.28, h*0.18, 7, '#ffd700'); },
  china: (x, w, h) => { x.fillStyle = '#de2910'; x.fillRect(0, 0, w, h); _star(x, w*0.18, h*0.3, 11, '#ffde00'); [[0.34,0.12],[0.40,0.24],[0.40,0.40],[0.34,0.52]].forEach(([px,py]) => _star(x, w*px, h*py, 4, '#ffde00')); },
  vietnam: (x, w, h) => { x.fillStyle = '#da251d'; x.fillRect(0, 0, w, h); _star(x, w/2, h/2, h*0.32, '#ffff00'); },
  north_korea: (x, w, h) => { x.fillStyle = '#024fa2'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(0, h*0.17, w, h*0.66); x.fillStyle = '#ed1c27'; x.fillRect(0, h*0.20, w, h*0.60); x.fillStyle = '#fff'; x.beginPath(); x.arc(w*0.33, h/2, h*0.19, 0, 7); x.fill(); _star(x, w*0.33, h/2, h*0.13, '#ed1c27'); },
  israel: (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#0038b8'; x.fillRect(0, h*0.12, w, h*0.12); x.fillRect(0, h*0.76, w, h*0.12); x.strokeStyle = '#0038b8'; x.lineWidth = 4; const r = h*0.22, cx = w/2, cy = h/2; for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI/2 + k*Math.PI + i*2*Math.PI/3; x[i?'lineTo':'moveTo'](cx+Math.cos(a)*r, cy+Math.sin(a)*r); } x.closePath(); x.stroke(); } },
  usa: (x, w, h) => { for (let i = 0; i < 13; i++) { x.fillStyle = i%2 ? '#fff' : '#b22234'; x.fillRect(0, i*h/13, w, h/13); } x.fillStyle = '#3c3b6e'; x.fillRect(0, 0, w*0.42, h*7/13); x.fillStyle = '#fff'; for (let r = 0; r < 5; r++) for (let cc = 0; cc < 5; cc++) { const px = w*0.04 + cc*w*0.085 + (r%2)*w*0.042, py = h*0.05 + r*h*0.095; x.beginPath(); x.arc(px, py, 1.6, 0, 7); x.fill(); } },
  // 🇩🇪 German military Iron Cross (Balkenkreuz) — field-grey panel, white-edged black cross. No Nazi imagery.
  iron_cross: (x, w, h) => { x.fillStyle = '#5a5f54'; x.fillRect(0, 0, w, h); const cx=w/2, cy=h/2; x.fillStyle = '#f0f0f0'; x.fillRect(cx-22, cy-9, 44, 18); x.fillRect(cx-9, cy-22, 18, 44); x.fillStyle = '#111'; x.fillRect(cx-18, cy-6, 36, 12); x.fillRect(cx-6, cy-18, 12, 36); },
};
// id, name, body color, accent color, flag-draw key (or null), swatch colors
const WEAPON_SKINS = [
  { id: 'default',   name: 'Stock',        body: null,     accent: null,     flag: null,         sw: ['#2a2a2a', '#666'] },
  { id: 'gold',      name: 'Midas Gold',   body: 0xc8a020, accent: 0xffe070, flag: null,         sw: ['#c8a020', '#ffe070'] },
  { id: 'crimson',   name: 'Crimson',      body: 0x7a1010, accent: 0xe04444, flag: null,         sw: ['#7a1010', '#e04444'] },
  { id: 'arctic',    name: 'Arctic',       body: 0xdfe6ee, accent: 0x9fb6c8, flag: null,         sw: ['#dfe6ee', '#9fb6c8'] },
  { id: 'neon',      name: 'Neon',         body: 0x141425, accent: 0x33ffcc, flag: null,         sw: ['#141425', '#33ffcc'] },
  { id: 'woodland',  name: 'Woodland',     body: 0x4a5320, accent: 0x2e3618, flag: null,         sw: ['#4a5320', '#2e3618'] },
  { id: 'urban',     name: 'Urban Camo',   body: 0x6a6f76, accent: 0x3a3d42, flag: null,         sw: ['#6a6f76', '#3a3d42'] },
  { id: 'outlaw',    name: 'Outlaw Tan',   body: 0x8a7038, accent: 0x4a3a1c, flag: null,         sw: ['#8a7038', '#4a3a1c'] },
  { id: 'obsidian',  name: 'Obsidian',     body: 0x08090c, accent: 0x8a2cff, flag: null, wrap: 'obsidian', sw: ['#08090c', '#8a2cff'] },
  { id: 'glass', name: 'Clear Glass', body: 0xf3fffb, accent: 0xf3fffb, glassFinish: 'clear', sw: ['#d9efea', '#ffffff'] },
  { id: 'obsidian_glass', name: 'Obsidian Glass', body: 0x08090b, accent: 0x08090b, glassFinish: 'obsidian', sw: ['#08090b', '#555b63'] },
  { id: 'toxic',     name: 'Toxic Slime',  body: 0x203a12, accent: 0x8cff2a, flag: null,         sw: ['#203a12', '#8cff2a'] },
  { id: 'bubblegum', name: 'Bubblegum',    body: 0xff7ab8, accent: 0x74d7ff, flag: null,         sw: ['#ff7ab8', '#74d7ff'] },
  { id: 'carbon',    name: 'Carbon Fiber', body: 0x1a1d22, accent: 0x9aa3ad, flag: null, wrap: 'carbon', sw: ['#1a1d22', '#9aa3ad'] },
  { id: 'wood', name: 'Walnut Wood', body: 0x774723, accent: 0x30251d, flag: null, wrap: 'wood', sw: ['#774723', '#30251d'] },
  { id: 'fire', name: 'Flames', body: 0x25100b, accent: 0xff671c, flag: null, wrap: 'fire', sw: ['#25100b', '#ff671c'] },
  { id: 'ultraviolet', name: 'Ultraviolet', body: 0x241039, accent: 0xc84eff, flag: null, wrap: 'ultraviolet', sw: ['#241039', '#c84eff'] },
  { id: 'cyber', name: 'Cyber', body: 0x101b24, accent: 0x48ffd8, flag: null, wrap: 'cyber', sw: ['#101b24', '#48ffd8'] },
  { id: 'royal',     name: 'Royal Purple', body: 0x3b1466, accent: 0xffd227, flag: null,         sw: ['#3b1466', '#ffd227'] },
  { id: 'sunset',    name: 'Sunset',       body: 0xff6a2a, accent: 0xffd15c, flag: null,         sw: ['#ff6a2a', '#ffd15c'] },
  { id: 'ocean',     name: 'Deep Ocean',   body: 0x0b335f, accent: 0x36d1dc, flag: null,         sw: ['#0b335f', '#36d1dc'] },
  { id: 'candycane', name: 'Candy Cane',   body: 0xf5f2e8, accent: 0xd92828, flag: null,         sw: ['#f5f2e8', '#d92828'] },
  { id: 'hazard',    name: 'Hazard',       body: 0x1b1b1b, accent: 0xffc400, flag: null,         sw: ['#1b1b1b', '#ffc400'] },
  { id: 'copper',    name: 'Copper',       body: 0xb46a2d, accent: 0x5f351d, flag: null,         sw: ['#b46a2d', '#5f351d'] },
  // ── Country themes ──
  { id: 'japan',      name: 'Japan',        body: 0xe8e8e8, accent: 0xbc002d, flag: 'japan',      sw: ['#fff', '#bc002d'] },
  { id: 'rising_sun', name: 'Rising Sun',   body: 0xdedede, accent: 0xcc2222, flag: 'rising_sun', sw: ['#fff', '#cc2222'] },
  { id: 'soviet',     name: 'Soviet · CCCP',body: 0x7a1414, accent: 0xd4af37, flag: 'soviet',     sw: ['#c8102e', '#ffd700'] },
  { id: 'china',      name: 'China',        body: 0x8a1414, accent: 0xffd700, flag: 'china',      sw: ['#de2910', '#ffde00'] },
  { id: 'vietnam',    name: 'Vietnam',      body: 0x8a1414, accent: 0xffd700, flag: 'vietnam',    sw: ['#da251d', '#ffff00'] },
  { id: 'north_korea',name: 'North Korea',  body: 0x024fa2, accent: 0xed1c27, flag: 'north_korea',sw: ['#ed1c27', '#024fa2'] },
  { id: 'israel',     name: 'Israel',       body: 0xe8eef5, accent: 0x0038b8, flag: 'israel',     sw: ['#fff', '#0038b8'] },
  { id: 'usa',        name: 'USA',          body: 0x20305f, accent: 0xb22234, flag: 'usa',        sw: ['#3c3b6e', '#b22234'] },
  { id: 'iron_cross', name: 'Iron Cross',   body: 0x5a5f54, accent: 0x222222, flag: 'iron_cross', sw: ['#5a5f54', '#111'] },
  // ── ✨ FX skins (animated / structural) ──
  { id: 'p2w_gold', name: '💰 P2W Gold',   body: 0xffcc00, accent: 0xfff0a0, flag: null, fx: 'gold_money', sw: ['#ffcc00', '#fff0a0'] },
  { id: 'broke',    name: 'Broke',          body: 0x6b6256, accent: 0x3a342c, flag: null, fx: 'smoke',      sw: ['#6b6256', '#3a342c'] },
  { id: 'crystal',  name: 'Crystal',        body: 0x55cfe6, accent: 0xbff6ff, flag: null, fx: 'crystal',    sw: ['#55cfe6', '#bff6ff'] },
  { id: 'rock',     name: 'Rock',           body: 0x6a6258, accent: 0x4a443c, flag: null, fx: 'rock',       sw: ['#6a6258', '#4a443c'] },
  { id: 'data',     name: 'Data',           body: 0x0a0a12, accent: 0x2266ff, flag: null, fx: 'data',       sw: ['#0a0a12', '#2266ff'] },
  { id: 'glacier',  name: 'Glacier',        body: 0x9be8ff, accent: 0xffffff, flag: null, fx: 'crystal',    sw: ['#9be8ff', '#ffffff'] },
  { id: 'meteor',   name: 'Meteor',         body: 0x2a201a, accent: 0xff5a1f, flag: null, fx: 'rock',       sw: ['#2a201a', '#ff5a1f'] },
  { id: 'matrix',   name: 'Matrix',         body: 0x050805, accent: 0x00ff66, flag: null, fx: 'data',       sw: ['#050805', '#00ff66'] },
  { id: 'smog',     name: 'Smog',           body: 0x383a3d, accent: 0x777b80, flag: null, fx: 'smoke',      sw: ['#383a3d', '#777b80'] },
  // ── 🌊 Moving & patterned wraps, batch two ──
  { id: 'magma',     name: 'Magma Flow',    body: 0x1a0a06, accent: 0xff5a10, flag: null, sw: ['#1a0a06', '#ff5a10'] },
  { id: 'nebula',    name: 'Nebula',        body: 0x070718, accent: 0x8a5aff, flag: null, sw: ['#070718', '#8a5aff'] },
  { id: 'storm',     name: 'Storm Front',   body: 0x141a26, accent: 0x9fd8ff, flag: null, sw: ['#141a26', '#9fd8ff'] },
  { id: 'dragon',    name: 'Dragon Scale',  body: 0x0a2416, accent: 0x7fe0a0, flag: null, sw: ['#0a2416', '#7fe0a0'] },
  { id: 'rainbow',   name: 'Rainbow',       body: 0xff4d4d, accent: 0x4d9dff, flag: null, sw: ['#ff4d4d', '#4d9dff'] },
  { id: 'holo',      name: 'Hologram',      body: 0x9ad7ff, accent: 0xffb6f0, flag: null, sw: ['#9ad7ff', '#ffb6f0'] },
  { id: 'checkered', name: 'Checkered',     body: 0x101010, accent: 0xf2f2f2, flag: null, sw: ['#101010', '#f2f2f2'] },
  { id: 'hexarmor',  name: 'Hex Armor',     body: 0x0e141a, accent: 0x3ad6ff, flag: null, sw: ['#0e141a', '#3ad6ff'] },
  { id: 'circuit',   name: 'Circuit Board', body: 0x0b3d1e, accent: 0xd8b04a, flag: null, sw: ['#0b3d1e', '#d8b04a'] },
  { id: 'digicam',   name: 'Digital Camo',  body: 0x4b5a3c, accent: 0x2a3424, flag: null, sw: ['#4b5a3c', '#2a3424'] },
  { id: 'tiger',     name: 'Tiger Stripe',  body: 0xe8801a, accent: 0x16100a, flag: null, sw: ['#e8801a', '#16100a'] },
  { id: 'dazzle',    name: 'Razzle Dazzle', body: 0x0e0e10, accent: 0xe8e8e8, flag: null, sw: ['#0e0e10', '#e8e8e8'] },
  { id: 'glitch',    name: 'Glitch',        body: 0x0a0a14, accent: 0xff2ad4, flag: null, sw: ['#0a0a14', '#ff2ad4'] },
  { id: 'skulls',    name: 'Skulls',        body: 0x100608, accent: 0xe9dfc8, flag: null, sw: ['#100608', '#e9dfc8'] },
  { id: 'hearts',    name: 'Hearts',        body: 0x8a1038, accent: 0xff6b9a, flag: null, sw: ['#8a1038', '#ff6b9a'] },
  { id: 'superstar', name: 'Superstar',     body: 0x14206a, accent: 0xffd23a, flag: null, sw: ['#14206a', '#ffd23a'] },
  { id: 'bubbles',   name: 'Bubbles',       body: 0x0a5a7a, accent: 0xbff6ff, flag: null, sw: ['#0a5a7a', '#bff6ff'] },
  { id: 'error',     name: 'Error',         body: 0x040000, accent: 0xff2a2a, flag: null, sw: ['#040000', '#ff2a2a'] },
  // ── 🪞 Metal that moves, and one thing that should not be ──
  { id: 'mercury',    name: 'Liquid Mercury',  body: 0xd6dce4, accent: 0x6a7482, flag: null, sw: ['#d6dce4', '#6a7482'] },
  { id: 'titanium',   name: 'Torched Titanium', body: 0xe0b85a, accent: 0x2f6fe3, flag: null, sw: ['#e0b85a', '#2f6fe3'] },
  { id: 'tesseract',  name: 'Tesseract',       body: 0x03050c, accent: 0x9ff2ff, flag: null, sw: ['#03050c', '#9ff2ff'] },
  // ── 🏛 Stone, nights, plans and camo ──
  { id: 'marble',       name: 'Marble',          body: 0xeceae4, accent: 0xc9a24a, flag: null, sw: ['#eceae4', '#8b8f98'] },
  { id: 'terrazzo',     name: 'Terrazzo',        body: 0xe3dccf, accent: 0xc8553d, flag: null, sw: ['#e3dccf', '#c8553d'] },
  { id: 'synthwave',    name: 'Synthwave',       body: 0x120626, accent: 0xff3da6, flag: null, sw: ['#120626', '#ff3da6'] },
  { id: 'blueprint',    name: 'Blueprint',       body: 0x1b4a8c, accent: 0xe6f1ff, flag: null, sw: ['#1b4a8c', '#e6f1ff'] },
  { id: 'desertstorm',  name: 'Desert Storm',    body: 0xc9b48a, accent: 0x6e5a3a, flag: null, sw: ['#c9b48a', '#6e5a3a'] },
  { id: 'midnightdigi', name: 'Midnight Digital', body: 0x1c2638, accent: 0x0a0f1a, flag: null, sw: ['#1c2638', '#0a0f1a'] },
  { id: 'oil_spill', name: 'Oil Spill', rarity: 'epic', body: 0x100e18, accent: 0x39aea3, sw: ['#100e18', '#39aea3'] },
  { id: 'porcelain', name: 'Porcelain', rarity: 'legendary', body: 0xf8f7ef, accent: 0x204b99, sw: ['#f8f7ef', '#204b99'] },
  { id: 'contour', name: 'Contour', rarity: 'rare', body: 0x313c2e, accent: 0xbe825a, sw: ['#313c2e', '#be825a'] },
  { id: 'counterfeit', name: 'Counterfeit', rarity: 'legendary', body: 0x687787, accent: 0xc4e5da, sw: ['#687787', '#c4e5da'] },
  { id: 'drought', name: 'Drought', rarity: 'epic', body: 0xd19d62, accent: 0x573322, sw: ['#d19d62', '#573322'] },
  { id: 'packet_loss', name: 'Packet Loss', rarity: 'epic', body: 0x151623, accent: 0x22dfee, sw: ['#22dfee', '#ed36ac'] },
  { id: 'celestial_atlas', name: 'Celestial Atlas', rarity: 'legendary', body: 0x101b38, accent: 0xe3ba64, sw: ['#101b38', '#e3ba64'] },
  { id: 'cathedral', name: 'Cathedral', rarity: 'legendary', body: 0x691a37, accent: 0x286fa0, sw: ['#691a37', '#286fa0'] },
    { id: 'crimson_fracture', name: 'CRIMSON FRACTURE', rarity: 'legendary', body: 0x090909, accent: 0xff1a2e, shopWrap: 7500, sw: ['#090909', '#ff1a2e'] },
  ...(window.PVP_COLLECTION_WRAPS?.catalog || []),
  ...(window.PVP_BLACKOUT?.catalog([['gun',WEAPONS],['melee',MELEE_ITEMS],['support',SUPPORT_ITEMS]]) || []),
  // ── 🎖 Contract wraps: not in the shop, each earned by a contract (CONTRACTS, below) ──
  { id: 'darkmatter',   name: 'Dark Matter',   body: 0x05030f, accent: 0xb36bff, flag: null, contract: true, sw: ['#05030f', '#b36bff'] },
  { id: 'singularity',  name: 'Singularity',   body: 0x000000, accent: 0xffd9a0, flag: null, contract: true, sw: ['#000000', '#ff8a2a'] },
  { id: 'aurora',       name: 'Aurora',        body: 0x04101c, accent: 0x5dffb4, flag: null, contract: true, sw: ['#04101c', '#5dffb4'] },
  { id: 'plasma',       name: 'Plasma Storm',  body: 0x0a0620, accent: 0x7fe9ff, flag: null, contract: true, sw: ['#0a0620', '#7fe9ff'] },
  { id: 'absolutezero', name: 'Absolute Zero', body: 0x07213a, accent: 0xe8fbff, flag: null, contract: true, sw: ['#07213a', '#e8fbff'] },
  { id: 'reaper',       name: 'Reaper',        body: 0x060104, accent: 0xff2a3a, flag: null, contract: true, sw: ['#060104', '#ff2a3a'] },
  { id: 'prismatic',    name: 'Prismatic',     body: 0x1a1a22, accent: 0xffffff, flag: null, contract: true, sw: ['#ff4d6d', '#4dd2ff'] },
  { id: 'warpdrive',    name: 'Warp Drive',    body: 0x02040e, accent: 0x9fe2ff, flag: null, contract: true, sw: ['#02040e', '#9fe2ff'] },
  { id: 'xpert',        name: 'Xpert',         body: 0x0b0b0e, accent: 0xffc83a, flag: null, contract: true, sw: ['#0b0b0e', '#ffc83a'] },
];
const WEAPON_SKINS_BY_ID = Object.fromEntries(WEAPON_SKINS.map(s => [s.id, s]));
let selectedWeaponSkin = 'default';
try { selectedWeaponSkin = localStorage.getItem('pvp_weapon_skin') || 'default'; } catch (e) {}
// 🎨 A wrap belongs to a WEAPON: every gun, melee and utility can wear its own at the same time (picked in that
// weapon's SKINS screen). selectedWeaponSkin is only the default, for a weapon that has none of its own.
let equippedWraps = {};
try { equippedWraps = JSON.parse(localStorage.getItem('pvp_item_wraps') || '{}') || {}; } catch (e) { equippedWraps = {}; }
function saveItemWraps() { try { localStorage.setItem('pvp_item_wraps', JSON.stringify(equippedWraps)); } catch (e) {} }
function wrapIdFor(itemId) {
  const own = itemId && equippedWraps[itemId];
  if (own && WEAPON_SKINS_BY_ID[own] && (!WEAPON_SKINS_BY_ID[own].targetItem || WEAPON_SKINS_BY_ID[own].targetItem===itemId)) {
    let ok = false; try { ok = wrapUnlocked(own, itemId); } catch (e) { ok = false; }   // (also runs at load, before the account is known)
    if (ok) return own;
  }
  if (WEAPON_SKINS_BY_ID[selectedWeaponSkin]?.blackout) return 'default';
  if (window.PVP_WRAP_BOX?.isBoxWrap(selectedWeaponSkin)) {   // a box wrap is one weapon's: the old pick-for-everything only shows where you have it
    try { return wrapUnlocked(selectedWeaponSkin, itemId) ? selectedWeaponSkin : 'default'; } catch (e) { return 'default'; }
  }
  if (WEAPON_SKINS_BY_ID[selectedWeaponSkin]?.prestige) {
    try { if (wrapUnlocked(selectedWeaponSkin)) return selectedWeaponSkin; } catch (e) {}
    return 'default';
  }
  return selectedWeaponSkin;
}

const _weaponWrapSurfaces = new Map();
function getWeaponWrapSurface(kind) {
  if (_weaponWrapSurfaces.has(kind)) return _weaponWrapSurfaces.get(kind);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const glow = document.createElement('canvas'); glow.width = glow.height = 256;
  const c = canvas.getContext('2d'), e = glow.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, 256, 256);
  let seed = 1741;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return (seed >>> 0) / 4294967296; };
  const stroke = (ctx, pts, color, width) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath();
    pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  };
  let roughness = .3, metalness = .15, bumpScale = .00018, intensity = 0;
  c.fillStyle = '#171b20'; c.fillRect(0, 0, 256, 256);
  if (kind === 'carbon') {
    for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) {
      const horizontal = ((x / 16 + y / 16) % 4) < 2;
      c.fillStyle = horizontal ? '#384048' : '#15191e'; c.fillRect(x, y, 16, 16);
      for (let i = 2; i < 16; i += 3) stroke(c, horizontal ? [[x, y + i], [x + 15, y + i]] : [[x + i, y], [x + i, y + 15]], i % 2 ? '#4a5158' : '#272d34', 1);
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x, y + 14, 16, 2); c.fillRect(x + 14, y, 2, 16);
    }
    roughness = .26;
  } else if (kind === 'wood') {
    c.fillStyle = '#80502d'; c.fillRect(0, 0, 256, 256);
    for (let y = -20; y < 280; y += 2) {
      const pts = [];
      for (let x = 0; x <= 256; x += 4) pts.push([x, y + Math.sin(x * Math.PI / 128 + y * .08) * 5 + Math.sin(x * Math.PI / 64) * 2]);
      stroke(c, pts, rnd() > .5 ? '#5e381f' : '#a27345', .5 + rnd() * 1.3);
    }
    for (let r = 24; r > 2; r -= 2) { c.strokeStyle = r % 4 ? '#a07245' : '#4d2a18'; c.lineWidth = 1; c.beginPath(); c.ellipse(150, 115, r * 1.8, r * .4, -.08, 0, Math.PI * 2); c.stroke(); }
    roughness = .42; metalness = 0; bumpScale = .00012;
  } else if (kind === 'obsidian' || kind === 'fire') {
    for (let y = -32; y < 256; y += 32) for (let x = -32; x < 256; x += 32) {
      c.fillStyle = `hsl(${kind === 'fire' ? 12 : 252},${kind === 'fire' ? 18 : 12}%,${5 + rnd() * 12}%)`;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 44, y + 3); c.lineTo(x + 18 + rnd() * 20, y + 46); c.closePath(); c.fill();
      stroke(c, [[x, y], [x + 44, y + 3]], '#35353e', .7);
    }
    roughness = .16; metalness = .08; bumpScale = .0003;
    if (kind === 'fire') {
      for (let i = 0; i < 10; i++) {
        const x = i * 28, pts = [];
        for (let y = -16; y <= 272; y += 16) pts.push([x + Math.sin(y * .055 + i) * 12, y]);
        stroke(c, pts, '#7e1e08', 6); stroke(c, pts, '#ff641a', 2.8); stroke(c, pts, '#ffdc7a', .8);
        stroke(e, pts, '#ff6314', 3); stroke(e, pts, '#ffcc66', .8);
      }
      intensity = .85; roughness = .62;
    }
  } else if (kind === 'ultraviolet') {
    for (let y = 0; y < 256; y++) {
      c.fillStyle = `hsl(${245 + Math.sin(y * Math.PI / 128) * 45},65%,${18 + Math.sin(y * Math.PI / 64) * 6}%)`;
      c.fillRect(0, y, 256, 1);
    }
    for (let x = -128; x < 300; x += 32) { stroke(c, [[x, 0], [x + 128, 256]], '#9e41c6', 1.5); stroke(e, [[x, 0], [x + 128, 256]], '#ad3cff', 1); }
    roughness = .2; metalness = .72; intensity = .3;
  } else if (kind === 'cyber') {
    c.fillStyle = '#13232c'; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) for (let x = 0; x < 256; x += 32) {
      c.fillStyle = '#09151d'; c.fillRect(x + 5, y + 7, 13, 13);
      const pts = [[x + 8, y + 28], [x + 23, y + 28], [x + 28, y + 23], [x + 28, y]];
      stroke(c, pts, '#3ccab4', 2); stroke(e, pts, '#35e5ca', 1.5);
      c.fillStyle = '#bac7c6'; c.fillRect(x + 26, y + 20, 4, 4);
      for (let i = 0; i < 3; i++) { c.fillStyle = '#53646a'; c.fillRect(x + 5 + i * 4, y + 3, 2, 3); }
    }
    roughness = .38; metalness = .55; intensity = .42;
  }
  const texture = image => {
    const t = new THREE.CanvasTexture(image); t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1); return t;
  };
  const map = texture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = texture(canvas), emissiveMap = intensity ? texture(glow) : null;
  if (emissiveMap) emissiveMap.colorSpace = THREE.SRGBColorSpace;
  const surface = { map, bumpMap, emissiveMap, roughness, metalness, bumpScale, intensity, canvas };
  _weaponWrapSurfaces.set(kind, surface); return surface;
}

// ── ✨ Weapon-skin FX: particles ($ money, smoke) + structural extras
//    (crystal shards, rock chunks, flickering data streaks). ──
let _moneyTex = null, _smokeTex = null;
function _getMoneyTex() {
  if (_moneyTex) return _moneyTex;
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  x.font = 'bold 26px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#1faa3a'; x.fillText('$', 16, 17); x.lineWidth = 1.5; x.strokeStyle = '#0a5a1a'; x.strokeText('$', 16, 17);
  _moneyTex = new THREE.CanvasTexture(c); return _moneyTex;
}
function _getSmokeTex() {
  if (_smokeTex) return _smokeTex;
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  const g = x.createRadialGradient(16, 16, 1, 16, 16, 15);
  g.addColorStop(0, 'rgba(190,190,190,0.9)'); g.addColorStop(1, 'rgba(120,120,120,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  _smokeTex = new THREE.CanvasTexture(c); return _smokeTex;
}
const _skinParticles = [];
let _skinFXTimer = 0;
function _spawnSkinParticle(model, kind) {
  const mat = new THREE.SpriteMaterial({ map: kind === 'money' ? _getMoneyTex() : _getSmokeTex(), transparent: true, depthTest: false });
  const spr = new THREE.Sprite(mat);
  spr.scale.setScalar(kind === 'money' ? 0.05 : 0.06);
  spr.position.set((Math.random() - 0.5) * 0.05, 0.02 + Math.random() * 0.02, -0.05 - Math.random() * 0.1);
  spr.renderOrder = 998; model.add(spr);
  _skinParticles.push({ spr, model, kind, life: 0, max: kind === 'money' ? 0.9 : 0.7,
    vx: (Math.random() - 0.5) * 0.06, vy: 0.12 + Math.random() * 0.08, vz: (Math.random() - 0.5) * 0.04,
    rot: (Math.random() - 0.5) * 4 });
}
function _updateSkinParticles(dt) {
  for (let i = _skinParticles.length - 1; i >= 0; i--) {
    const p = _skinParticles[i]; p.life += dt; const t = p.life / p.max;
    if (t >= 1) { try { p.model.remove(p.spr); } catch (e) {} p.spr.material.dispose(); _skinParticles.splice(i, 1); continue; }
    p.spr.position.x += p.vx * dt; p.spr.position.y += p.vy * dt; p.spr.position.z += p.vz * dt;
    if (p.kind === 'smoke') { const s = 0.06 + t * 0.12; p.spr.scale.setScalar(s); p.spr.material.opacity = 0.8 * (1 - t); }
    else { p.spr.material.opacity = 1 - t * t; p.spr.material.rotation += p.rot * dt; }
  }
}
function _clearModelParticles(model) {
  for (let i = _skinParticles.length - 1; i >= 0; i--) if (_skinParticles[i].model === model) { const { spr } = _skinParticles[i]; model.remove(spr); spr.material.dispose(); _skinParticles.splice(i, 1); }
}
function _buildSkinExtra(model, fx) {
  const grp = new THREE.Group();
  if (fx === 'crystal') {
    const mat = new THREE.MeshBasicMaterial({ color: 0xbff6ff, transparent: true, opacity: 0.6 });
    [[0.02,0.03,-0.05],[-0.02,0.022,0],[0.012,0.035,0.06],[-0.016,0.026,-0.1]].forEach(p => {
      gpMesh(grp, new THREE.ConeGeometry(0.013, 0.045, 5), mat.clone(), p[0], p[1], p[2], Math.random(), Math.random(), Math.random());
    });
  } else if (fx === 'rock') {
    const mat = new THREE.MeshLambertMaterial({ color: 0x57514a });
    [[0.022,0.022,-0.04],[-0.02,0.026,0.02],[0,0.03,0.08],[0.016,0.016,-0.1]].forEach(p => {
      gpMesh(grp, new THREE.DodecahedronGeometry(0.018), mat, p[0], p[1], p[2], Math.random(), Math.random(), Math.random());
    });
  } else if (fx === 'data') {
    for (let i = 0; i < 6; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0022, 0.10 + Math.random() * 0.08),
        new THREE.MeshBasicMaterial({ color: 0x3399ff, transparent: true, opacity: 0.8 }));
      strip.position.set((Math.random() - 0.5) * 0.055, 0.005 + (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.2);
      grp.add(strip);
    }
  }
  model.add(grp); model._skinExtra = grp;
}
function updateWeaponSkinFX(dt) {
  _updateSkinParticles(dt);
  const gunSlot = (activeSlot === 'primary' || activeSlot === 'secondary');
  const model = gunSlot ? weaponModels[currentWeaponIdx] : null;
  if (!model || !model.visible || !model._fx) return;
  const fx = model._fx;
  if (fx === 'gold_money' || fx === 'smoke') {
    _skinFXTimer += dt;
    const gap = fx === 'gold_money' ? 0.11 : 0.18;
    if (_skinFXTimer >= gap) { _skinFXTimer = 0; _spawnSkinParticle(model, fx === 'gold_money' ? 'money' : 'smoke'); }
  } else if (fx === 'data' && model._skinExtra) {
    const beat = performance.now() / 90 | 0;                        // the streaks change eleven times a second, however fast the screen is
    if (beat !== model._skinExtra._beat) {
      const flash = Math.random() < 0.12; model._skinExtra._beat = beat;
      for (const s of model._skinExtra.children) s.material.opacity = flash ? 1 : 0.2 + Math.random() * 0.6;
    }
  } else if (fx === 'crystal' && model._skinExtra) {
    const o = 0.45 + 0.25 * Math.sin(performance.now() * 0.005);
    for (const s of model._skinExtra.children) s.material.opacity = o;
  }
}

// ── 🎨 Wrap skins, upgraded ────────────────────────────────────────────────────────────────────────────────────────
// A wrap skin used to be one colour poured over every part of the gun: "Woodland" was an olive gun, "Carbon" a dark
// grey one. They are surface treatments now -- a pattern painted on the part (camo blotches, twill weave, hazard
// stripes, filigree, cracks, code rain...), the finish that goes with it (polished metal, matte, glassy), and for the
// ones that glow, an emissive layer drawn separately so the light sits in the pattern and not on the whole gun.
// Everything is a small tileable canvas, built the first time a skin is worn and cached after.
const _wsCache = new Map(), _wsBase = new WeakMap();
const _wsScrollers = [];   // textures of wraps that move, and how fast (UV units a second)
function _wsRng(seed) { let h = 2166136261; for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const _wsCss = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
// How each is painted stands in wrap-drawings.js, which comes with the guns.
const WS_PATTERNS = { ...window.PVP_BLACKOUT?.patterns };
// id -> how it is painted and finished. `glow`: which of the pattern's colours also lights up (an emissive layer).
const WS_LOOKS = {
  ...window.PVP_COLLECTION_WRAPS?.looks,
  ...window.PVP_BLACKOUT?.looks,
  crimson_fracture: { pat: 'crimsonFracture', c: [0x090909, 0xff1a2e, 0x5c0a12], metal: 0.08, rough: 0.92, noSwap: true, glow: 1, pulse: [0.25, 0.32, 1.35, 3, 1] },   // matte, so only the cracks shine: one slow beat every 4 s
  oil_spill: { pat: 'oilFilm', c: [0x6a459e,0x30aca2,0x285eaf,0xc29943,0x171126], metal: .56, rough: .24, noSwap: true, foil: 'oil' },
  porcelain: { pat: 'porcelainInk', c: [0xf8f7ef,0x1b4289,0xc39949,0x5984b6], metal: .06, rough: .19, noSwap: true },
  contour: { pat: 'terrainInk', c: [0x303a2c,0x9a9d74,0xc18657], metal: .08, rough: .69, noSwap: true },
  counterfeit: { pat: 'securityFoil', c: [0xa5afa9,0xc1d6cc,0xb5b6d7,0xabbea9,0xbba7bf,0xa5afa9], metal: .56, rough: .26, noSwap: true, foil: 'security' },
  drought: { pat: 'sunbaked', c: [0xd09a64,0x573322,0xf0c990,0xe5ae73,0xa96940,0xc08956], metal: .02, rough: .88, noSwap: true, bump: {amount: .00055, du: 0, dv: 0} },
  packet_loss: { pat: 'packetError', c: [0x171725,0x20cfdf,0xe133a2,0x333251], metal: .17, rough: .48, noSwap: true, sway: [.018,0,.35] },
  celestial_atlas: { pat: 'starChart', c: [0x121f40,0xe2b65e,0x6e644a,0xffdc91], metal: .32, rough: .27, noSwap: true },
  cathedral: { pat: 'leadedGlass', c: [0x101018,0xaa1d4c,0x1d64b2,0x19855b,0xe3a338,0xdccaa0], metal: .25, rough: .22, noSwap: true },
  gold:      { pat: 'filigree', c: [0xc8a020, 0xffe070], metal: 0.95, rough: 0.26 },
  crimson:   { pat: 'bands', c: [0x4a0808, 0x9a1414, 0xe04444], metal: 0.45, rough: 0.4, scroll: [0, 0.16] },
  arctic:    { pat: 'camo', c: [0xdfe6ee, 0x9fb6c8, 0xc8d6e2, 0xffffff], metal: 0.15, rough: 0.55 },
  neon:      { pat: 'grid', c: [0x141425, 0x33ffcc], metal: 0.6, rough: 0.3, glow: 1, scroll: [0, -0.14] },
  woodland:  { pat: 'camo', c: [0x4a5320, 0x2e3618, 0x6b6a2a, 0x1c2210], metal: 0.1, rough: 0.85 },
  urban:     { pat: 'camo', c: [0x6a6f76, 0x3a3d42, 0x9a9fa6, 0x22252a], metal: 0.15, rough: 0.8 },
  outlaw:    { pat: 'camo', c: [0x8a7038, 0x4a3a1c, 0xb09858, 0x2f2412], metal: 0.1, rough: 0.8 },
  obsidian:  { pat: 'cracks', c: [0x08090c, 0x8a2cff], metal: 0.55, rough: 0.1, glow: 1 },
  toxic:     { pat: 'camo', c: [0x203a12, 0x8cff2a, 0x3f6a1c, 0x5aa81c], metal: 0.1, rough: 0.35, glow: 1 },
  bubblegum: { pat: 'dots', c: [0xff7ab8, 0x74d7ff], metal: 0.05, rough: 0.35, scroll: [0.07, 0.07] },
  carbon:    { pat: 'weave', c: [0x14171b, 0x4a5058], metal: 0.7, rough: 0.22 },
  royal:     { pat: 'lattice', c: [0x3b1466, 0xffd227], metal: 0.55, rough: 0.3, scroll: [0.05, 0.05] },
  sunset:    { pat: 'bands', c: [0xe0306a, 0xff6a2a, 0xffd15c], metal: 0.2, rough: 0.4, scroll: [0, 0.14] },
  ocean:     { pat: 'waves', c: [0x0b335f, 0x36d1dc, 0x1a6aa8], metal: 0.35, rough: 0.2, scroll: [0.05, 0.10] },
  candycane: { pat: 'stripes', c: [0xf5f2e8, 0xd92828], metal: 0.05, rough: 0.35, scroll: [0.16, 0] },
  hazard:    { pat: 'stripes', c: [0x1b1b1b, 0xffc400], metal: 0.1, rough: 0.6, scroll: [0.20, 0] },
  copper:    { pat: 'hammered', c: [0xb46a2d, 0xe0a060, 0x3f9a7a], metal: 0.9, rough: 0.4 },
  p2w_gold:  { pat: 'filigree', c: [0xffcc00, 0xfff0a0], metal: 1.0, rough: 0.14 },
  broke:     { pat: 'speckle', c: [0x6b6256, 0x3a342c, 0x8a4a28], metal: 0.05, rough: 0.95 },
  crystal:   { pat: 'facets', c: [0x55cfe6, 0xbff6ff], metal: 0.2, rough: 0.08 },
  rock:      { pat: 'speckle', c: [0x6a6258, 0x4a443c, 0x8a8478], metal: 0.0, rough: 1.0 },
  data:      { pat: 'code', c: [0x0a0a12, 0x2266ff], metal: 0.5, rough: 0.3, glow: 1, scroll: [0, -0.30] },
  glacier:   { pat: 'facets', c: [0x9be8ff, 0xffffff], metal: 0.15, rough: 0.1 },
  meteor:    { pat: 'cracks', c: [0x2a201a, 0xff5a1f], metal: 0.2, rough: 0.8, glow: 1 },
  matrix:    { pat: 'code', c: [0x050805, 0x00ff66], metal: 0.5, rough: 0.3, glow: 1, scroll: [0, -0.30] },
  smog:      { pat: 'speckle', c: [0x383a3d, 0x777b80, 0x55585c], metal: 0.0, rough: 0.9 },
  // second batch -- most of them move
  magma:     { pat: 'lava', c: [0x1a0a06, 0xff5a10, 0xa02008], metal: 0.15, rough: 0.7, glow: 1, scroll: [0.08, 0] },
  nebula:    { pat: 'galaxy', c: [0x070718, 0xffffff, 0x5a2a9a, 0x1a3a8a, 0xa02a7a], metal: 0.3, rough: 0.35, glow: 1, scroll: [0.02, 0.012] },
  storm:     { pat: 'lightning', c: [0x141a26, 0x9fd8ff, 0x2a3a58], metal: 0.5, rough: 0.35, glow: 1, scroll: [0.18, 0] },
  dragon:    { pat: 'scales', c: [0x0a2416, 0x7fe0a0, 0x1c6a3e], metal: 0.7, rough: 0.3 },
  rainbow:   { pat: 'spectrum', c: [0xff0000, 0x0000ff], sat: 100, lit: 55, metal: 0.1, rough: 0.35, scroll: [0.10, 0.10] },
  holo:      { pat: 'spectrum', c: [0xffffff, 0xffffff], sat: 85, lit: 74, metal: 0.8, rough: 0.12, scroll: [0.06, 0.03] },
  checkered: { pat: 'checker', c: [0x101010, 0xf2f2f2], metal: 0.2, rough: 0.4, scroll: [0.15, 0] },
  hexarmor:  { pat: 'hex', c: [0x0e141a, 0x3ad6ff, 0x1c2a36], metal: 0.65, rough: 0.28, glow: 1 },
  circuit:   { pat: 'circuit', c: [0x0b3d1e, 0xd8b04a, 0x072612], metal: 0.55, rough: 0.35, scroll: [0.10, 0] },
  digicam:   { pat: 'digicam', c: [0x4b5a3c, 0x2a3424, 0x8a9a70, 0x1c2218], metal: 0.05, rough: 0.9 },
  tiger:     { pat: 'tiger', c: [0xe8801a, 0x16100a, 0xf6e2b0], metal: 0.1, rough: 0.7 },
  dazzle:    { pat: 'dazzle', c: [0x0e0e10, 0xe8e8e8, 0x6f8294], metal: 0.15, rough: 0.5, scroll: [0.12, 0] },
  glitch:    { pat: 'glitch', c: [0x0a0a14, 0xff2ad4, 0x00e5ff], metal: 0.4, rough: 0.3, glow: 1, scroll: [0.45, 0] },
  skulls:    { pat: 'skulls', c: [0x100608, 0xe9dfc8], metal: 0.1, rough: 0.7 },
  hearts:    { pat: 'hearts', c: [0x8a1038, 0xff6b9a, 0xffc2d6], metal: 0.05, rough: 0.4, scroll: [0, 0.10] },
  superstar: { pat: 'stars', c: [0x14206a, 0xffd23a, 0xfff4b0], metal: 0.5, rough: 0.3, scroll: [0.10, 0] },
  bubbles:   { pat: 'bubbles', c: [0x0a5a7a, 0xbff6ff, 0x1fa0c0], metal: 0.1, rough: 0.15, scroll: [0, 0.12] },
  // `flicker`: seconds between repaints, each a new scatter (the shared texture is redrawn, so every gun wearing it changes at once).
  // `noSwap`: the second material does not get the two colours swapped -- a black wrap with red text is not red with black text.
  error:     { pat: 'error', c: [0x040000, 0xff2a2a, 0x7a0c10], metal: 0.3, rough: 0.5, glow: 1, flicker: 0.14, noSwap: true },
  // contract wraps -- all of them glow, all of them move
  darkmatter:   { pat: 'darkmatter', c: [0x03020a, 0xb36bff, 0x2a0b5c, 0x0a2a6a], metal: 0.4, rough: 0.22, glow: 1, scroll: [0.012, 0.006] },
  singularity:  { pat: 'accretion',  c: [0x000000, 0xffe3b0, 0xff7a22, 0x6a1a00], metal: 0.5, rough: 0.3, glow: 1, scroll: [0.03, 0] },
  aurora:       { pat: 'aurora',     c: [0x04101c, 0x5dffb4, 0xb050ff, 0x2a8fff], metal: 0.3, rough: 0.25, glow: 1, scroll: [0.045, 0] },
  plasma:       { pat: 'plasma',     c: [0x0a0620, 0x7fe9ff, 0xb04bff, 0xff4fd8], metal: 0.45, rough: 0.12, glow: 1, flicker: 0.11 },
  absolutezero: { pat: 'frost',      c: [0x06203a, 0xe8fbff, 0x2f8fd0, 0x9be8ff], metal: 0.25, rough: 0.1, glow: 1, scroll: [0.0, -0.02] },
  reaper:       { pat: 'runes',      c: [0x060104, 0xff2a3a, 0x3a0610, 0x8a1020], metal: 0.5, rough: 0.35, glow: 1, scroll: [0, -0.05] },
  prismatic:    { pat: 'prism',      c: [0x1a1a22, 0xffffff], sat: 88, metal: 0.85, rough: 0.1, scroll: [0.05, 0.03] },
  warpdrive:    { pat: 'warp',       c: [0x02040e, 0x9fe2ff, 0x1a3a8a, 0xffffff], metal: 0.4, rough: 0.3, glow: 1, scroll: [0.9, 0] },
  xpert:        { pat: 'xpert',      c: [0x0b0b0e, 0xffc83a, 0x7a5a0c, 0xfff2b0], metal: 1.0, rough: 0.14, glow: 1, scroll: [0.02, 0.02] },  // ── metal that moves, and the thing that should not be ──
  // New kinds of motion, beyond `scroll` (one way, forever) and `flicker` (repaint):
  //   bump   { amount, du, dv }   a height map made from the pattern's own light and dark, scrolled on its OWN clock, so the
  //                               reflections ripple against the colour underneath instead of sliding with it
  //   sway   [du, dv, hz]         the colour swings back and forth about where it is, instead of running one way
  //   spin   rad/s                the colour and the light turn about the centre of the part's texture
  //   pulse  [hz, lo, hi]         how bright the light is breathes between lo and hi
  //   env    n                    how hard it picks up the sky (envMapIntensity): the chrome look is mostly this
  mercury:   { pat: 'mercury',   c: [0xc4ccd6, 0xffffff, 0x2e3540], metal: 1.0, rough: 0.035, env: 1.7, noSwap: true, scroll: [-0.022, 0.012], bump: { amount: 3, du: 0.06, dv: -0.035 } },
  titanium:  { pat: 'heat',      c: [0x7a8089, 0xe3bc5a], metal: 1.0, rough: 0.2, env: 1.35, noSwap: true, sway: [0.28, 0, 0.07] },
  tesseract: { pat: 'tesseract', c: [0x03050c, 0x9ff2ff, 0x2a1a6a, 0x0b1a3a], metal: 0.85, rough: 0.14, env: 1.2, glow: 1, noSwap: true, spin: 0.33, pulse: [0.45, 0.7, 1.55] },
  marble:       { pat: 'marble',     c: [0xeceae4, 0x9aa0aa, 0x5a5f69, 0xc9a24a], metal: 0.25, rough: 0.12, env: 1.2, noSwap: true },
  terrazzo:     { pat: 'terrazzo',   c: [0xe3dccf, 0xc8553d, 0x3d6b8c, 0x2f2a28, 0xd9b04a, 0x7f9a6b], metal: 0.08, rough: 0.5, noSwap: true },
  synthwave:    { pat: 'synthwave',  c: [0x120626, 0xff3da6, 0x2ad4ff, 0xffb347], metal: 0.5, rough: 0.28, glow: 1, noSwap: true, scroll: [0.04, 0], pulse: [0.3, 0.8, 1.25] },
  blueprint:    { pat: 'blueprint',  c: [0x1b4a8c, 0xe6f1ff, 0x5d8fd0, 0xff8a7a], metal: 0.1, rough: 0.55, noSwap: true, scroll: [0, 0.03] },
  desertstorm:  { pat: 'camo',       c: [0xc9b48a, 0x9a7f52, 0x6e5a3a, 0xe0d2a8], metal: 0.08, rough: 0.85 },
  midnightdigi: { pat: 'digicam',    c: [0x1c2638, 0x0a0f1a, 0x3a4a68, 0x05080f], metal: 0.12, rough: 0.8 },
};

// ── 🎖 Contracts ────────────────────────────────────────────────────────────────────────────────────────
// The wraps above cannot be bought. Each one is a contract: do the thing, and it is yours for good. They count in
// real matches (not the range, the obby or the lobby), and the numbers live in this browser, next to your other
// settings.
//   weaponKills  n kills with one weapon          headshots   n kills that were head hits
//   tag          n kills with a killfeed tag      lifeStreak  n kills in a single life
//   winStreak    n matches won in a row (a loss ends it; a draw does not)
const CONTRACTS = [
  // `rank` is only a label: HARD, BRUTAL, LEGENDARY. These are meant to take weeks, not an evening.
  { id: 'ct_aurora', wrap: 'aurora',       kind: 'weaponKills', weapon: 'vector',     n: 500,  rank: 'HARD',      text: 'Get 500 kills with the Vector SMG' },
  { id: 'ct_warp',   wrap: 'warpdrive',    kind: 'tag',         tag: 'AIR',          n: 250,  rank: 'HARD',      text: 'Get 250 kills while airborne' },
  { id: 'ct_plasma', wrap: 'plasma',       kind: 'weaponKills', weapon: 'railgun',    n: 300,  rank: 'BRUTAL',    text: 'Get 300 kills with the Railgun' },
  { id: 'ct_zero',   wrap: 'absolutezero', kind: 'weaponKills', weapon: 'freeze_gun', n: 300,  rank: 'BRUTAL',    text: 'Get 300 kills with the Freeze Gun' },
  { id: 'ct_reaper', wrap: 'reaper',       kind: 'headshots',                         n: 1000, rank: 'BRUTAL',    text: 'Land 1,000 headshot kills' },
  { id: 'ct_sing',   wrap: 'singularity',  kind: 'lifeStreak',                        n: 50,   rank: 'BRUTAL',    text: 'Get 50 kills in a single life' },
  { id: 'ct_prism',  wrap: 'prismatic',    kind: 'winStreak',                         n: 100,  rank: 'BRUTAL',    text: 'Win 100 matches in a row' },
  { id: 'ct_dark',   wrap: 'darkmatter',   kind: 'winStreak',                         n: 500,  rank: 'LEGENDARY', text: 'Win 500 matches in a row' },
  { id: 'ct_xpert',  wrap: 'xpert',        kind: 'everyWeapon',                       n: 100,  rank: 'LEGENDARY', text: 'Get 100 kills with every single weapon' },
];
const CONTRACT_KEY = 'pvp_contracts_v1';
function _contractFresh() { return { wk: {}, heads: 0, tags: {}, kills: 0, life: 0, bestLife: 0, streak: 0, bestStreak: 0, done: {} }; }
let contractState = _contractFresh();
try {
  const raw = JSON.parse(localStorage.getItem(CONTRACT_KEY) || 'null');
  if (raw && typeof raw === 'object') contractState = Object.assign(_contractFresh(), raw);
} catch (e) {}
function contractsSave() { try { localStorage.setItem(CONTRACT_KEY, JSON.stringify(contractState)); } catch (e) {} }
// The first version of these contracts was far easier. Anything unlocked under it that the new numbers do not
// support is taken back (the counts themselves are kept, so real progress carries over).
function contractsRevalidate() {
  for (const c of CONTRACTS) if (contractState.done[c.id] && contractRaw(c) < contractNeed(c)) delete contractState.done[c.id];
}
function contractFor(wrapId) { return CONTRACTS.find(c => c.wrap === wrapId) || null; }
// A wrap that is not behind a contract is always open; one that is, is open once its contract is done (admins see all).
// 🛒 A shop wrap (look.shopWrap = its price in donuts): bought once, then it is the account's, for every weapon. Admins have them all.
async function buyShopWrap(skin) {
  if (!currentUser || currentUser.guest) { alert('Log in first.'); return false; }
  if (!await uiConfirm('Unlock ' + skin.name + ' for ' + skin.shopWrap.toLocaleString() + ' donuts? It can be worn on every weapon.')) return false;
  const r = await authRequest('/shop/wrap', { username: currentUser.username, password: currentUser.password, itemId: skin.id });
  if (!r || r.error) { alert((r && r.error) || 'Purchase failed.'); return false; }
  currentUser.skinInventory = r.skinInventory; currentUser.credits = r.credits; try { updateUserInfoBar(); } catch (e) {}
  return true;
}
function wrapUnlocked(id, itemId) {
  let me = null; try { me = currentUser; } catch (e) { me = null; }       // declared further down the file: not there yet at load
  const admin = !!(me && me.isAdmin);
  const sk = WEAPON_SKINS_BY_ID[id];
  if(sk?.blackout)return admin||!!me?.skinInventory?.includes(id);
  if (window.PVP_WRAP_BOX?.isBoxWrap(id)) return admin || !!(itemId && me?.skinInventory?.includes(PVP_WRAP_BOX.entry(id, itemId)));
  if (sk?.prestige) return !sk.unavailable && !!me?.skinInventory?.includes(id);
  if (sk?.shopWrap) return admin || !!me?.skinInventory?.includes(id);
  if (sk && sk.approvedBy) return admin || !!(me && me.username === sk.approvedBy);   // an approved wrap is its author's
  if (sk && sk.custom) return admin;                                            // one you painted: a draft until an admin says yes
  const c = contractFor(id);
  if (!c) return true;
  return !!contractState.done[c.id] || admin;
}
// Every weapon you could actually pick up and kill with: the guns and melees that are in play (the ones the bots
// are allowed to carry), minus a gun that does no damage at all.
function contractWeaponIds() {
  return [...WEAPONS.filter(w => botLegalGun(w) && w.damage > 0), ...MELEE_ITEMS.filter(botLegalMelee)].map(w => w.id);
}
// An ability shot is the weapon's kill: srx_ab, lever_ab, boombow_c1...
function contractWeaponKey(id) {
  if (!id) return null;
  if (WEAPONS.some(w => w.id === id) || MELEE_ITEMS.some(m => m.id === id)) return id;
  const base = String(id).replace(/_(ab|c\d)$/, '');
  return base !== id && (WEAPONS.some(w => w.id === base) || MELEE_ITEMS.some(m => m.id === base)) ? base : id;
}
// What the bar fills against. For 'every weapon' that is how many weapons there are.
function contractNeed(c) { return c.kind === 'everyWeapon' ? contractWeaponIds().length : c.n; }
// Progress without the 'already done' shortcut: used both for the bar and to re-check old unlocks.
function contractRaw(c) {
  const s = contractState;
  if (c.kind === 'weaponKills') return s.wk[c.weapon] || 0;
  if (c.kind === 'headshots')   return s.heads;
  if (c.kind === 'tag')         return s.tags[c.tag] || 0;
  if (c.kind === 'lifeStreak')  return s.bestLife;
  if (c.kind === 'winStreak')   return s.bestStreak;
  if (c.kind === 'everyWeapon') return contractWeaponIds().filter(id => (s.wk[id] || 0) >= c.n).length;
  return 0;
}
function contractProgress(c) {
  if (c.kind === 'winStreak') return Math.max(contractState.streak, contractState.done[c.id] ? c.n : 0);
  return contractRaw(c);
}
function contractToast(title, sub, color) {                   // something was won: over everything, for four seconds
  const el = document.createElement('div');
  el.className = 'won'; el.style.setProperty('--tint', color);
  el.append(Object.assign(document.createElement('small'), { textContent: title }), Object.assign(document.createElement('b'), { textContent: sub }));
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('gone'), 3600);
  setTimeout(() => el.remove(), 4200);
}
socket.on('prestigeWrapUnlocked', id => {
  const skin = WEAPON_SKINS_BY_ID[id];
  if (!skin?.prestige || skin.unavailable || !currentUser || currentUser.guest) return;
  const inventory = currentUser.skinInventory ||= [];
  if (inventory.includes(id)) return;
  inventory.push(id);
  contractToast('PRESTIGE WRAP UNLOCKED', skin.name, '#ffdb84');
});
function contractsCheck() {
  let any = false;
  for (const c of CONTRACTS) {
    if (contractState.done[c.id] || contractRaw(c) < contractNeed(c)) continue;
    if (c.kind === 'winStreak' && contractState.streak < c.n) continue;   // a streak is the one you are on now, not your best
    contractState.done[c.id] = true; any = true;
    const sk = WEAPON_SKINS_BY_ID[c.wrap];
    try {
      contractToast('CONTRACT COMPLETE', (sk ? sk.name : c.wrap) + ' wrap unlocked', '#7fe0a0');
      playSoundEvent('headshot', { volume: 1.1, minGap: 0, tier: 'blue' });
      pushFeedLine('Contract complete: ' + (sk ? sk.name : c.wrap) + ' wrap unlocked', '', '#7fe0a0', true);
    } catch (e) {}
  }
  if (any) contractsSave();
}
let _ctLast = { id: null, t: 0 };
function _contractsCount() {
  const t = match && match.type;
  return !!match && !inLobby && t !== 'range' && t !== 'obby' && t !== 'parkour' && t !== 'wave_dash' && t !== 'lobby' && t !== 'builder';
}
// One kill of yours. The weapon, the head and the tags come from the same record the killfeed reads.
function contractsOnKill(targetId) {
  if (!_contractsCount()) return;
  const now = performance.now();
  if (_ctLast.id === targetId && now - _ctLast.t < 1500) return;      // the echo of a kill already counted
  _ctLast = { id: targetId, t: now };
  const s = contractState, info = _killInfo[targetId];
  const fresh = info && now - info.t < 4000 && info.killer === myId ? info : null;
  window.PVP_DAILY?.kill(fresh ? fresh.weapon : heldItemId());
  s.kills++; s.life++; s.bestLife = Math.max(s.bestLife, s.life);
  if (fresh) {
    const wkey = contractWeaponKey(fresh.weapon);
    if (wkey) s.wk[wkey] = (s.wk[wkey] || 0) + 1;
    if (fresh.head) s.heads++;
    for (const t of (fresh.tags || [])) s.tags[t] = (s.tags[t] || 0) + 1;
  }
  contractsSave();
  contractsCheck();
}
function contractsOnDeath() { if (contractState.life) { contractState.life = 0; contractsSave(); } }
function contractsOnMatchEnd(winner) {
  if (!_contractsCount()) return;
  const s = contractState;
  if (winner === 'ally') { s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); }
  else if (winner === 'enemy') s.streak = 0;
  contractsSave();
  contractsCheck();
}

contractsRevalidate();
// a contract wrap that is still locked cannot be the one you are wearing (an old save, a hand-edited storage key)
if (contractFor(selectedWeaponSkin) && !contractState.done[contractFor(selectedWeaponSkin).id]) selectedWeaponSkin = 'default';
// A small picture of the wrap itself for the picker, so you choose by what it looks like and not by two colour chips.
const _wsSwatchCache = new Map();
function _wsSwatchURL(id) {
  let u = _wsSwatchCache.get(id); if (u !== undefined) return u;
  u = '';
  try {
    const look = WS_LOOKS[id];
    if (look && !WS_PATTERNS[look.pat]) return '';            // still on its way (wrap-drawings.js): two colours stand in for it
    if (look) {
      const N = 256, big = document.createElement('canvas'); big.width = big.height = N;
      WS_PATTERNS[look.pat](big.getContext('2d'), N, look.c.map(_wsCss), _wsRng(id + ':0'), look);
      const small = document.createElement('canvas'); small.width = small.height = 128;
      small.getContext('2d').drawImage(big, 0, 0, 128, 128);
      u = small.toDataURL('image/jpeg', 0.85);
    }
  } catch (e) { u = ''; }
  _wsSwatchCache.set(id, u);
  return u;
}
const _wsFlickers = [];   // wraps that repaint themselves: { id, every, t, n, repaint(n) }
const _wsMovers = [];    // wraps with motion beyond a straight scroll: { id, look, maps, bump }
const _wsPulseMats = new Set();   // materials whose light is currently breathing (see look.pulse)
function _wsGrey(css) { const n = parseInt(css.slice(1), 16), y = Math.round(0.3 * (n >> 16 & 255) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255)); return '#' + (y * 0x10101).toString(16).padStart(6, '0'); }
function _wsTextures(id, variant) {
  if (WS_LOOKS[id] && WS_LOOKS[id].noSwap) variant = 0;
  const key = id + ':' + variant;
  let t = _wsCache.get(key); if (t) return t;
  const look = WS_LOOKS[id], N = 256;
  // a fresh generator every time, so the glow layer lays its pattern down exactly where the painted one went
  const paint = (cv, colors, frame) => WS_PATTERNS[look.pat](cv.getContext('2d'), N, colors, _wsRng(frame ? key + '#' + frame : key), look);
  const draw = (colors, linear) => {
    const c = document.createElement('canvas'); c.width = c.height = N;
    paint(c, colors, 0);
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    if (linear) return tx;   // a height map is data, not a picture: no colour space
    if (look.pat === 'pixels') { tx.magFilter = THREE.NearestFilter; tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; }
    // painted in sRGB, so it has to say so: left untagged it reads as linear and every colour comes out pale
    if ('colorSpace' in tx && THREE.SRGBColorSpace !== undefined) tx.colorSpace = THREE.SRGBColorSpace;
    else if (THREE.sRGBEncoding !== undefined) tx.encoding = THREE.sRGBEncoding;
    return tx;
  };
  const cols = look.c.map(_wsCss);
  // the second variant swaps the two main colours, so a two-tone gun's body and accent parts do not match
  const v = variant ? [cols[1] || cols[0], cols[0], ...cols.slice(2)] : cols;
  t = { map: draw(v) };
  if (look.glow) {   // the light: only the pattern's bright colour, on black
    const glow = [ '#000000', cols[1] || cols[0], ...cols.slice(2).map(() => '#000000') ];
    t.glow = draw(glow);
    t._glowCols = glow;
  }
  t._cols = v;
  if (look.bump) t.bump = draw(v.map(_wsGrey), true);   // the same picture in greys: bright is high, dark is low
  _wsCache.set(key, t);
  const kept = new Set(Array.from(_wsCache.keys(), k => k.split(':')[0]));   // (oldest first)
  if (kept.size > 8) dropWrap([...kept].find(old => old !== id && old !== selectedWeaponSkin));   // you can try a hundred wraps on: the last few are kept
  if (look.bump || look.sway || look.spin) {
    const maps = [t.map, t.glow].filter(Boolean);
    if (look.spin) for (const m of maps) m.center.set(0.5, 0.5);
    _wsMovers.push({ id, look, maps, bump: t.bump || null });
  }
  if (look.scroll) _wsScrollers.push({ id, du: look.scroll[0], dv: look.scroll[1], maps: [t.map, t.glow].filter(Boolean) });
  if (look.flicker) _wsFlickers.push({ id, every: look.flicker, t: 0, n: 0, repaint: (n) => {
    paint(t.map.image, t._cols, n); t.map.needsUpdate = true;
    if (t.glow) { paint(t.glow.image, t._glowCols, n); t.glow.needsUpdate = true; }
  } });
  return t;
}
// Forget a wrap's pictures, and stop moving them. A gun that still wears it only needs them sent to the graphics card again.
function dropWrap(id) {
  for (const [key, t] of _wsCache) if (key.startsWith(id + ':')) {
    for (const map of [t.map, t.glow, t.bump]) map?.dispose();
    _wsCache.delete(key);
  }
  for (const moving of [_wsScrollers, _wsMovers, _wsFlickers])
    for (let i = moving.length - 1; i >= 0; i--) if (moving[i].id === id) moving.splice(i, 1);
}
// The wraps that move: every frame their textures slide along by their own speed. A texture is shared by every gun
// wearing that wrap, so one nudge moves them all; the offset wraps at 1 so it never grows.
// 🩸 A wrap whose light brightens on a reload (look.pulse's fifth number): up over a quarter of a second as the reload starts, then back to its normal glow over about a second.
let _wsWasReloading = false, _wsReloadAt = -9;
function _wsReloadGlow(T) {
  const now = typeof reloading !== 'undefined' && reloading;
  if (now && !_wsWasReloading) _wsReloadAt = T;
  _wsWasReloading = now;
  const s = T - _wsReloadAt;
  return s < 0 || s > 2.6 ? 0 : s < 0.25 ? s / 0.25 : Math.exp(-(s - 0.25) / 0.7);
}
function updateWrapScroll(dt) {
  for (const sc of _wsScrollers) for (const m of sc.maps) {
    m.offset.x = (m.offset.x + sc.du * dt) % 1; m.offset.y = (m.offset.y + sc.dv * dt) % 1;
  }
  // sway / spin / the rippling bump layer, and the breathing light
  const T = performance.now() / 1000;
  for (const mv of _wsMovers) {
    const L = mv.look;
    if (L.sway) { const w = Math.sin(T * 6.2832 * L.sway[2]); for (const m of mv.maps) m.offset.set(L.sway[0] * w, L.sway[1] * w); }
    if (L.spin) for (const m of mv.maps) m.rotation = (T * L.spin) % 6.2832;
    if (mv.bump && L.bump) { mv.bump.offset.x = (mv.bump.offset.x + L.bump.du * dt) % 1; mv.bump.offset.y = (mv.bump.offset.y + L.bump.dv * dt) % 1; }
  }
  for (const m of _wsPulseMats) {
    const q = m.userData && m.userData.wsPulse;
    if (!q) { _wsPulseMats.delete(m); continue; }
    let w = 0.5 + 0.5 * Math.sin(T * 6.2832 * q[0]); if (q[3]) w = Math.pow(w, q[3]);                  // (a fourth number sharpens the swell into a beat)
    m.emissiveIntensity = (q[1] + (q[2] - q[1]) * w) * (q[4] ? 1 + 1.6 * _wsReloadGlow(T) : 1);
  }
  // The ones that repaint: only while somebody is wearing it, since the texture is redrawn from scratch each time.
  for (const f of _wsFlickers) {
    if (selectedWeaponSkin !== f.id) continue;
    f.t += dt; if (f.t < f.every) continue;
    f.t = 0; f.repaint(++f.n);
  }
}
// Unmapped and extruded parts need a usable texture span on each face, not one corner of the wrap.
function _wsUVMode(model, on, meshes) {
  if (!model._wsUVParts) {
    model._wsUVParts = [];
    model._wsUVSeen = new WeakSet();
  }
  {
    model.traverse(o => {
      if (!o.isMesh || !o.geometry || (meshes && !meshes.has(o)) || !o.geometry.attributes.position) return;
      if (model._wsUVSeen.has(o)) return;
      model._wsUVSeen.add(o);
      let g = o.geometry; const uv = g.attributes.uv;
      if (g.userData._wsUV) { model._wsUVParts.push(g); return; }
      let project = !uv || g.type === 'ExtrudeGeometry';
      if (uv && !project) {
        let lo = Infinity, hi = -Infinity, lv = Infinity, hv = -Infinity;
        for (let k = 0; k < uv.count; k++) { const u = uv.getX(k), v = uv.getY(k); lo = Math.min(lo,u); hi = Math.max(hi,u); lv = Math.min(lv,v); hv = Math.max(hv,v); }
        project = hi - lo < .5 && hv - lv < .5 && g.type !== 'BoxGeometry';
      }
      if (project) {
        // UV edits belong to this weapon, never to a hand or another model sharing its geometry.
        g = o.geometry = g.clone();
        g.userData = { ...g.userData };
        g.computeBoundingBox(); const b = g.boundingBox, size = b.getSize(new THREE.Vector3());
        const pos = g.attributes.position; let nor = g.attributes.normal;
        if (!nor) { const tmp = g.clone(); tmp.computeVertexNormals(); nor = tmp.attributes.normal; tmp.dispose(); }
        const alt = new Float32Array(pos.count * 2);
        const coord = (value, axis) => (value - b.min[axis]) / Math.max(.00001, size[axis]);
        for (let k = 0; k < pos.count; k++) {
          const x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k);
          const nx = nor ? Math.abs(nor.getX(k)) : 0, ny = nor ? Math.abs(nor.getY(k)) : 1, nz = nor ? Math.abs(nor.getZ(k)) : 0;
          if (nx >= ny && nx >= nz) { alt[k * 2] = coord(z,'z'); alt[k * 2 + 1] = coord(y,'y'); }
          else if (ny >= nz) { alt[k * 2] = coord(x,'x'); alt[k * 2 + 1] = coord(z,'z'); }
          else { alt[k * 2] = coord(x,'x'); alt[k * 2 + 1] = coord(y,'y'); }
        }
        g.userData._wsUV = { orig: uv ? uv.array.slice() : null, alt };
      } else g.userData._wsUV = { skip: true };
      model._wsUVParts.push(g);
    });
  }
  for (const g of model._wsUVParts) {
    const d = g.userData._wsUV; if (!d || d.skip) continue;
    if (d.orig === null) {   // had no UVs: add them, or take them away again
      if (on) g.setAttribute('uv', new THREE.BufferAttribute(d.alt, 2)); else g.deleteAttribute('uv');
    } else {
      g.attributes.uv.array.set(on ? d.alt : d.orig); g.attributes.uv.needsUpdate = true;
    }
  }
}
// Dress (or undress) each material. The original map / finish is kept the first time a part is touched and restored
// whenever the skin changes, so going back to Stock gives back exactly the gun that came out of the box.
const _wsCollectionFoil = {
  monarch: `
    float wing = smoothstep(.10, .76, wrapAngle);
    outgoingLight *= mix(vec3(.81, 1.0, 1.26), vec3(1.61, .56, 1.27), wing * smoothstep(.025, .29, diffuseColor.b));`,
  opal: `
    float fleck = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b) - min(min(diffuseColor.r, diffuseColor.g), diffuseColor.b);
    vec3 pearl = vec3(.99) + .31 * cos(vec3(0., 2.1, 4.2) + 7.5 * wrapAngle + 3.5 * diffuseColor.r);
    outgoingLight *= mix(vec3(1.), pearl, smoothstep(.035, .29, fleck) * smoothstep(.08, .50, wrapAngle));`,
  prism: `
    float shift = smoothstep(.14, .70, wrapAngle);
    float facet = smoothstep(.13, .65, diffuseColor.g);
    vec3 face = mix(vec3(1.40, .75, 1.04), vec3(1.24, 1.10, .60), facet);
    vec3 edge = mix(vec3(.72, .65, 1.59), vec3(.45, 1.42, 1.62), facet);
    outgoingLight *= mix(face, edge, shift);`,
  twill: `
    #ifdef USE_MAP
      vec3 weaveTangent = normalize(dFdx(vViewPosition) * dFdy(vMapUv.y) - dFdy(vViewPosition) * dFdx(vMapUv.y) + vec3(1e-9, 0., 0.));
      float directional = pow(abs(dot(normalize(vViewPosition), weaveTangent)), 3.0);
      outgoingLight *= .79 + .77 * directional * (1.0 - .36 * wrapAngle);
    #endif`,
};
function _wsFoil(m, base, foil) {
  if (!m.isMeshStandardMaterial || base.foil === foil) return;
  base.foil = foil;
  m.onBeforeCompile = base.compile;
  m.customProgramCacheKey = base.cacheKey;
  if (foil) {
    const security = foil === 'security';
    m.onBeforeCompile = function (shader, renderer) {
      base.compile.call(this, shader, renderer);
      const collection = _wsCollectionFoil[foil];
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', collection ?
        'float wrapAngle = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);' + collection + '\n#include <opaque_fragment>' : [
        'float foilAngle = 1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);',
        'float foilPhase = foilAngle * ' + (security ? '9.0' : '5.0') + ' + diffuseColor.g * 2.8;',
        'vec3 foilHue = 0.50 + 0.34 * cos(vec3(0.0, 2.1, 4.2) + foilPhase);',
        'outgoingLight += foilHue * smoothstep(0.05, 0.95, foilAngle) * ' + (security ? '0.12' : '(0.035 + 0.14 * max(diffuseColor.b, diffuseColor.g))') + ';',
        '#include <opaque_fragment>',
      ].join('\n'));
    };
    m.customProgramCacheKey = () => base.programKey + ':wrap-foil:' + foil;
  }
  m.needsUpdate = true;
}
function _wsApplyLook(skin, mats, wrapMats = mats) {
  const look = skin && WS_LOOKS[skin.id];
  mats.forEach((m, i) => {
    if (!m || !m.isMaterial) return;
    let base = _wsBase.get(m);
    if (!base) {
      base = { map: m.map || null, metalness: m.metalness, roughness: m.roughness, emissive: m.emissive ? m.emissive.getHex() : null,
               emissiveIntensity: m.emissiveIntensity, emissiveMap: m.emissiveMap || null,
               bumpMap: m.bumpMap, bumpScale: m.bumpScale, roughnessMap: m.roughnessMap, env: m.envMapIntensity,
               compile: m.onBeforeCompile, cacheKey: m.customProgramCacheKey, programKey: m.customProgramCacheKey() };
      _wsBase.set(m, base);
    }
    if (m.userData) delete m.userData.wsPulse;
    _wsFoil(m, base, look?.foil);
    if ('envMapIntensity' in m && base.env !== undefined) m.envMapIntensity = base.env;
    const had = m.map !== base.map || m.emissiveMap !== base.emissiveMap;
    m.map = base.map;
    m.bumpMap = base.bumpMap; m.bumpScale = base.bumpScale; m.roughnessMap = base.roughnessMap;
    if ('metalness' in m && base.metalness !== undefined) { m.metalness = base.metalness; m.roughness = base.roughness; }
    if (m.emissive && base.emissive !== null) { m.emissive.setHex(base.emissive); m.emissiveIntensity = base.emissiveIntensity; m.emissiveMap = base.emissiveMap; }
    if (skin?.wrap && wrapMats.includes(m)) {
      const s = getWeaponWrapSurface(skin.wrap);
      m.color.setHex(0xffffff); m.map = s.map; m.bumpMap = s.bumpMap; m.bumpScale = s.bumpScale;
      if ('metalness' in m) { m.roughness = s.roughness; m.metalness = s.metalness; m.roughnessMap = null; }
      if (m.emissive) { m.emissive.setHex(s.intensity ? 0xffffff : 0); m.emissiveMap = s.emissiveMap; m.emissiveIntensity = s.intensity; }
    } else if (look && !skin?.wrap) {
      const t = _wsTextures(skin.id, i & 1);
      m.map = t.map; m.color.setHex(0xffffff);
      if ('metalness' in m) { m.metalness = look.metal; m.roughness = look.rough; }
      if (look.glow && m.emissive && t.glow) { m.emissive.setHex(0xffffff); m.emissiveMap = t.glow; m.emissiveIntensity = 1.1; }
      if (look.env && 'envMapIntensity' in m) m.envMapIntensity = look.env;
      if (look.bump && t.bump) { m.bumpMap = t.bump; m.bumpScale = look.bump.amount; }
      if (look.pulse && m.emissive && t.glow) { (m.userData = m.userData || {}).wsPulse = look.pulse; if (!_wsPulseMats.has(m)) { _wsPulseMats.add(m); m.addEventListener('dispose', () => _wsPulseMats.delete(m)); } }
    }
    if (look || skin?.wrap || had) m.needsUpdate = true;
  });
}
function _restoreGlassWrap(model) {
  const originals = model._glassWrapOriginals;
  if (!originals?.size) return;
  model.traverse(o => {
    if (!o.isMesh || !o.material) return;
    const restore = m => originals.get(m) || m;
    o.material = Array.isArray(o.material) ? o.material.map(restore) : restore(o.material);
  });
}
function _applyGlassWrap(model, finish, entries) {
  const opaque = finish === 'obsidian';
  const materials = model._glassWrapMaterials || (model._glassWrapMaterials = new Map());
  const originals = model._glassWrapOriginals || (model._glassWrapOriginals = new Map());
  const active = new Set(entries.map(e => e.mat));
  for (const base of active) {
    let glass = materials.get(base);
    if (!glass) {
      glass = new THREE.MeshPhysicalMaterial({
        name: 'Weapon glass', metalness: 0, roughness: .065, ior: 1.52,
        clearcoat: 1, clearcoatRoughness: .035, specularIntensity: 1,
        side: base.side, flatShading: !!base.flatShading,
        depthTest: base.depthTest, depthWrite: base.depthWrite,
        polygonOffset: base.polygonOffset, polygonOffsetFactor: base.polygonOffsetFactor,
        polygonOffsetUnits: base.polygonOffsetUnits,
      });
      materials.set(base, glass); originals.set(glass, base);
      // Either material can be attached when a temporary weapon is discarded.
      let disposed = false;
      const disposeOther = other => {
        if (disposed) return;
        disposed = true; other.dispose();
      };
      base.addEventListener('dispose', () => disposeOther(glass));
      glass.addEventListener('dispose', () => disposeOther(base));
    }
    glass.color.setHex(opaque ? 0x08090b : 0xf3fffb);
    glass.metalness = opaque ? 1 : 0;
    glass.roughness = opaque ? 0 : .065;
    glass.clearcoatRoughness = opaque ? 0 : .035;
    // Transmission keeps opacity at one: the renderer refracts the scene,
    // rather than alpha-fading the weapon into a ghost.
    glass.transmission = opaque ? 0 : .98;
    glass.thickness = opaque ? 0 : .018;
    glass.attenuationColor.setHex(0x9edcc9); glass.attenuationDistance = .45;
    glass.envMap = base.envMap || null;
    glass.envMapIntensity = opaque ? 1.2 : 1.05;
    glass.transparent = false; glass.opacity = 1;
    glass.needsUpdate = true;
  }
  model.traverse(o => {
    if (!o.isMesh || !o.material) return;
    const dress = m => active.has(m) ? materials.get(m) : m;
    o.material = Array.isArray(o.material) ? o.material.map(dress) : dress(o.material);
  });
}
function applyWeaponSkin(model, skin) {
  if (!model) return;
  model._wrapKey = skin ? skin.id : 'default';
  _restoreGlassWrap(model);
  if (!model._skinMats) {
    model._skinMats = [];
    model._skinMeshes = new Set();
    model._skinClones = new Map();
  }
  {
    // Fittings can be added after the first paint pass; collect those without recloning existing parts.
    const clones = model._skinClones, body = model._bodyMat, accent = model._accentMat;
    model.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const blackoutFist=skin?.blackout&&skin.targetItem==='fists'&&o.userData?.vmFist;
      for (let p = o; p; p = p.parent) if (p.userData?.vmHand&&!blackoutFist) return;
      if (o.userData?.wrapLock) return;
      const dress = original => {
        if (!original?.color || original.isMeshBasicMaterial || original.userData?.skinLock || original.userData?.wrapLock || (original.userData?.skinTone && !(skin?.blackout && skin.targetItem==='fists'))
            || (original.transparent && original.opacity < .95) || original.transmission > 0) return original;
        model._skinMeshes.add(o);
        if (clones.has(original)) return clones.get(original);
        const mat = original.clone(); clones.set(original, mat); clones.set(mat, mat);
        model._skinMats.push({ mat, orig: mat.color.getHex(), mesh: o,
          tone: original === body ? 'body' : original === accent ? 'accent' : null,
          paintable: !original.map || !!original.userData?.surfaceMap });
        return mat;
      };
      o.material = Array.isArray(o.material) ? o.material.map(dress) : dress(o.material);
    });
    if (body && clones.has(body)) model._bodyMat = clones.get(body);
    if (accent && clones.has(accent)) model._accentMat = clones.get(accent);
  }
  const activeEntries = [];
  for (const e of model._skinMats) {
    if(e.mesh.userData?.vmFist&&!skin?.blackout){
      e.mat.color.setHex(0xffffff);_wsApplyLook(null,[e.mat]);continue;
    }
    const eligible = skin?.blackout || skin?.wrap || skin?.glassFinish || e.paintable || e.tone;
    const tint = e.tone === 'accent' ? skin?.accent : skin?.body;
    e.mat.color.setHex(eligible && tint != null ? tint : e.orig);
    if (eligible) activeEntries.push(e);
    else _wsApplyLook(null, [e.mat]);
  }
  // ── ✨ FX cleanup + setup ──
  _clearModelParticles(model);
  if (model._skinExtra) { model.remove(model._skinExtra); model._skinExtra.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); model._skinExtra = null; }
  const bodyMats = activeEntries.map(e => e.mat);
  bodyMats.forEach(m => { m.transparent = false; m.opacity = 1; });
  _wsUVMode(model, !!(skin && (skin.wrap || WS_LOOKS[skin.id])), model._skinMeshes);
  _wsApplyLook(skin, bodyMats);
  if (skin?.glassFinish) _applyGlassWrap(model, skin.glassFinish, activeEntries);
  model._fx = (skin && skin.fx) || null;
  if (model._fx === 'crystal') { bodyMats.forEach(m => { m.transparent = true; m.opacity = 0.72; }); _buildSkinExtra(model, 'crystal'); }
  else if (model._fx === 'rock') { _buildSkinExtra(model, 'rock'); }
  else if (model._fx === 'data') { _buildSkinExtra(model, 'data'); }

  if (model._skinDecal) { model.remove(model._skinDecal); if (model._skinDecal.material.map) model._skinDecal.material.map.dispose(); model._skinDecal.geometry.dispose(); model._skinDecal = null; }
  window.PVP_BLACKOUT?.finish(model,skin);
  if (skin && skin.flag && FLAG_DRAW[skin.flag]) {
    const tex = _flagCanvas((ctx, w, h) => FLAG_DRAW[skin.flag](ctx, w, h));
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.033),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    decal.rotation.x = -Math.PI / 2;        // lie flat on top of the receiver, readable when looking down
    decal.position.set(0, 0.036, 0.03);
    model.add(decal); model._skinDecal = decal;
  }
}
// A gun wearing its own skin keeps it; the global pick dresses everything else.
// Without this a per-weapon skin was invisible — the only ones that changed
// anything you could see were the handful that swapped the whole model.
function gunSkinLookFor(weaponId) {
  const own=WEAPON_SKINS_BY_ID[wrapIdFor(weaponId)];
  if(own?.blackout||own?.glassFinish)return own;
  // This runs during module evaluation (applySelectedWeaponSkinToAll is called
  // at load), and gunStatSkinFor -> ownsSkin reads `currentUser`, which is a
  // `let` declared FIFTEEN THOUSAND LINES further down. Touching it that early
  // throws a temporal-dead-zone ReferenceError, evaluation stops dead, and the
  // rest of the game never loads — the page comes up and nothing works.
  // A `typeof` guard on the function is not enough: the function exists (they
  // hoist), it is the variable inside it that is not ready.
  let skin = null;
  try { skin = (typeof gunStatSkinFor === 'function') ? gunStatSkinFor(weaponId) : null; }
  catch (e) { skin = null; }   // too early to know — the global look will do
  if (skin && skin.body != null) return skin;
  return WEAPON_SKINS_BY_ID[wrapIdFor(weaponId)] || WEAPON_SKINS_BY_ID.default;
}
function applyGunSkinLook(weaponId) {
  const i = WEAPONS.findIndex(w => w.id === weaponId);
  if (weaponModels.has(i)) applyWeaponSkin(weaponModels[i], gunSkinLookFor(weaponId));      // (one that nobody has held yet is painted when it is built)
}
function applySelectedWeaponSkinToAll() {
  weaponModels.forEach((m, i) => applyWeaponSkin(m, gunSkinLookFor(WEAPONS[i].id)));
  for (const list of [meleeModels, supportModels]) list.forEach(m => { if (m.visible) ensureHeldWrap(m); });   // what is in your hand now; the rest when it is
}
// A gun that comes into your hand wears what you picked for it. A skin that is its own model keeps its own colours, unless you gave this gun a wrap of its own.
function dressGun(m, weaponId) {
  if (_activeModelSkin[weaponId] && !equippedWraps[weaponId]) return;
  const look = gunSkinLookFor(weaponId);
  if ((m._wrapKey || 'default') !== look.id) applyWeaponSkin(m, look);
}
// 🔪🧪 The wrap you picked goes on melees and utilities too, not only guns. They are dressed when they are first held
// (and again if the wrap changes while they are put away), so nothing is done for the ninety models you never carry.
// Skin-tone parts (the fists' hands) are left as they are.
function _itemIdOfModel(model) {
  let i = meleeModels.indexOf(model); if (i >= 0) return MELEE_ITEMS[i] && MELEE_ITEMS[i].id;
  i = supportModels.indexOf(model); if (i >= 0) return SUPPORT_ITEMS[i] && SUPPORT_ITEMS[i].id;
  return null;
}
function ensureHeldWrap(model) {
  if (!model || (model.userData && model.userData.noWrap)) return;
  let itemId = null; try { itemId = _itemIdOfModel(model); } catch (e) {}
  const skin = WEAPON_SKINS_BY_ID[wrapIdFor(itemId)] || WEAPON_SKINS_BY_ID.default;
  if ((model._wrapKey || 'default') === skin.id) return;     // already wearing it; stock and never touched counts too
  try { applyWeaponSkin(model, skin); } catch (e) { console.warn('[wrap]', e); }
  try { syncOffHand(model); } catch (e) {}                    // a dual-wield off hand follows its main hand
}
scene.add(camera);

