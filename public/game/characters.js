// ── Riot Shield blocking helper ───────────────────────────────────────────────
// The riot shield used to block everything forever. It now has 1000 HP of its own:
// every blocked hit spends damage from this pool, and once it's gone the shield stops
// blocking until you respawn (resetCombatResources refills it).
const RIOT_SHIELD_MAX_HP = 1000;
let riotShieldHp = RIOT_SHIELD_MAX_HP;
function isRiotShieldBlocking() {
  if (activeSlot !== 'melee') return false;
  const item = MELEE_ITEMS[selectedMeleeIdx];
  if (!item || !item.shield) return false;
  if (riotShieldHp <= 0) return false;
  // Blocking = shield equipped AND not mid-swing
  return meleeSwingT >= 1;
}
function depleteRiotShield(dmg) {
  if (!(dmg > 0) || riotShieldHp <= 0) return;
  flashHitIndicator('guard');
  riotShieldHp = Math.max(0, riotShieldHp - dmg);
  if (riotShieldHp <= 0) showAnnouncement('SHIELD BROKEN', 'Your riot shield is spent', '#ff8844', 1400);
  updateWeaponHUD();
}

function makeChainMaulCable(count, radius, ballRadius, style) {
  const g = new THREE.Group();
  const bone = style === 'bonebreaker';
  const steel = new THREE.MeshStandardMaterial({ color: 0x666e77, metalness: 0.85, roughness: 0.32 });
  const linkGeo = new THREE.TorusGeometry(radius, radius * 0.25, 5, bone ? 6 : 10);
  g._links = [];
  for (let i = 0; i < count; i++) {
    const link = new THREE.Mesh(linkGeo, steel);
    link.scale.y = 1.45;
    g.add(link); g._links.push(link);
  }
  const ball = bone ? arsenalRemodels.boneHead(ballRadius) : new THREE.Group();
  if (bone) { g._ball=ball;g.add(ball);return g; }
  ball.add(new THREE.Mesh(new THREE.IcosahedronGeometry(ballRadius, 1), steel));
  const spikeGeo = new THREE.ConeGeometry(ballRadius * 0.22, ballRadius * 0.65, 5);
  for (const dir of [new THREE.Vector3(1,0,0), new THREE.Vector3(-1,0,0), new THREE.Vector3(0,1,0),
    new THREE.Vector3(0,-1,0), new THREE.Vector3(0,0,1), new THREE.Vector3(0,0,-1)]) {
    const spike = new THREE.Mesh(spikeGeo, steel);
    spike.position.copy(dir).multiplyScalar(ballRadius * 1.15);
    spike.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), dir);
    ball.add(spike);
  }
  g._ball = ball; g.add(ball);
  return g;
}

function poseChainMaulCable(g, start, end, sag = 0) {
  const dir = end.clone().sub(start).normalize();
  const orientation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), dir);
  g._links.forEach((link, i) => {
    const t = (i + 0.5) / g._links.length;
    link.position.copy(start).lerp(end, t);
    link.position.y -= Math.sin(t * Math.PI) * sag;
    link.quaternion.copy(orientation);
    if (i % 2) link.rotateY(Math.PI / 2);
  });
  g._ball.position.copy(end);
}

const _scytheGhosts=[];
function updateScytheGhosts(dt) {
  for(let i=_scytheGhosts.length-1;i>=0;i--){
    const echo=_scytheGhosts[i];echo.age+=dt;
    if(echo.age>=.31||echo.epoch!==matchEpoch){
      echo.mesh.removeFromParent();echo.mesh.material.dispose();_scytheGhosts.splice(i,1);continue;
    }
    echo.mesh.material.opacity=.32*(1-echo.age/.31)**1.6;
  }
}
// The web it fires: a sticky line (three strands twisting round each other, tied across) and a splat of spokes and rings where it lands.
function spawnWebShot(from, to) {
  const d = to.clone().sub(from), len = d.length();
  if (len < .05) return;
  const dir = d.clone().multiplyScalar(1 / len);
  const side = new THREE.Vector3(0, 1, 0).cross(dir); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize();
  const up = dir.clone().cross(side).normalize();
  const line = [], splat = [];
  const strands = [0, 1, 2].map(k => {
    const pts = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26, a = t * len * 2.2 + k * Math.PI * 2 / 3, r = .05 * Math.sin(Math.PI * t);
      pts.push(from.clone().addScaledVector(dir, len * t).addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r));
    }
    return pts;
  });
  for (const pts of strands) for (let i = 0; i < pts.length - 1; i++) line.push(pts[i], pts[i + 1]);
  for (let i = 3; i < 26; i += 3) line.push(strands[0][i], strands[1][i], strands[1][i], strands[2][i]);
  // the splat faces back down the line, a little short of the surface
  const hub = to.clone().addScaledVector(dir, -.06), spokes = 11;
  const tip = (i, r) => { const a = i / spokes * Math.PI * 2 + Math.sin(i * 7.3) * .12; return hub.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r); };
  for (let i = 0; i < spokes; i++) {
    splat.push(hub, tip(i, .55 + .18 * Math.sin(i * 3.7)));
    for (const r of [.14, .26, .40]) { const a = tip(i, r), b = tip(i + 1, r), mid = a.clone().add(b).multiplyScalar(.5).lerp(hub, .12); splat.push(a, mid, mid, b); }
  }
  const put = (pts, ms, fade) => {
    const mat = new THREE.LineBasicMaterial({ color: 0xf2f7ff, transparent: true, opacity: .95, depthWrite: false });
    const mesh = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mat); mesh.name = 'webShot';
    playFor(ms, p => { mat.opacity = .95 * Math.min(1, (1 - p) * ms / fade); }, mesh);
  };
  put(line, 900, 350);
  put(splat, 2600, 900);
}

const MELEE_BUILDERS = [
  () => buildBatDefault(), () => buildSabreDefault(), () => buildFryingPanDefault(), () => buildSledge(), () => buildSpearDefault(),
  () => buildKatanaDefault(), () => buildBaguetteDefault(), () => buildKnifeDefault(), () => buildChainsawDefault(), () => buildLightsabreDefault(),
  () => buildRiotShield(), () => buildScrewdriverDefault(),
  // New melees (must match MELEE_ITEMS order)
  () => buildCrowbarDefault(), () => buildFireAxeDefault(), () => buildNunchucksDefault(),
  () => buildUmbrella(), () => buildYoyo(),
  // 3rd-batch melees
  () => buildCombatAxeDefault(), () => buildShockBatonDefault(),
  // 😈 P2W melees
  () => buildTitanHammerDefault(), () => buildVampireBladeDefault(),
  // The classic
  () => buildFists(),
  // Batch-4 and sci-fi melees: individually composed silhouettes.
  () => buildBrassKnucklesDefault(), () => buildHatchetDefault(), () => buildMacheteDefault(),
  () => buildCaneDefault(), () => buildCricketBatDefault(), () => buildPipeDefault(),
  () => buildWrenchDefault(), () => buildShovelDefault(), () => buildGolfClubDefault(),
  () => buildTennisRacketDefault(), () => buildFirePokerDefault(), () => buildCleaverDefault(),
  () => buildPhaseBladeDefault(), () => buildGravityHammerDefault(), () => buildVoltWhipDefault(),
  // 🪖 ADMIN melees
  () => buildKarambitDefault(), () => buildBayonetDefault(),
  () => buildTomahawkDefault(), () => buildOts04Default(), () => buildGarroteDefault(),
  () => buildScythe(), // scythe
  () => buildChainHammer(), // chain_hammer
  () => buildTrowelDefault(), // trowel
];
const _baseMeleeModels = modelsOnDemand(MELEE_BUILDERS.length, i => finishStockModel('melee', MELEE_BUILDERS[i](), i));
const meleeModels = modelsOnDemand(MELEE_BUILDERS.length, i => modelInHand('melee', i));

// Dual-wield companion: weapons flagged `dual` in MELEE_ITEMS (fists, brass
// knuckles) get a second, cloned hand attached alongside the first, so
// "alternating punches" is two real objects taking turns rather than one
// box sliding side to side. Object3D.clone() shares geometry/material by
// reference and only duplicates the transform node, so this doesn't double
// any memory. Kept in sync every frame in updateMeleeSwing().
const MELEE_OFFHAND_REST_POS = new THREE.Vector3(-0.115, -0.11, -0.235);

function buildRubberDuck() {
  const g = new THREE.Group();
  const yellowMat = new THREE.MeshLambertMaterial({ color: 0xffdd00 });
  const orangeMat = new THREE.MeshLambertMaterial({ color: 0xff8800 });
  const darkMat   = new THREE.MeshLambertMaterial({ color: 0x111111 });
  // Main body — flattened sphere
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), yellowMat);
  body.scale.y = 0.75; g.add(body);
  // Head sphere
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 6), yellowMat);
  head.position.set(0, 0.040, -0.034); g.add(head);
  // Bill/beak
  const bill = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.014, 0.024), orangeMat);
  bill.position.set(0, 0.038, -0.062); g.add(bill);
  // Eye
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.006, 4, 4), darkMat);
  eye.position.set(0.016, 0.048, -0.056); g.add(eye);
  // Tail nub
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), yellowMat);
  tail.scale.z = 0.6; tail.position.set(0, 0.018, 0.056); g.add(tail);
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildSatchel() {
  const g = new THREE.Group();
  const canvas = new THREE.MeshStandardMaterial({ color: 0x63684c, roughness: 0.95 });
  const strap = new THREE.MeshStandardMaterial({ color: 0x36382d, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x999b91, metalness: 0.65, roughness: 0.4 });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.12, 0.21), canvas));
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.022, 0.13), canvas);
  flap.position.set(0, 0.066, -0.038); g.add(flap);
  for (const x of [-0.10, 0.10]) {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.135, 0.224), strap);
    belt.position.x = x; g.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.029, 0.014), metal);
    buckle.position.set(x, 0.025, 0.115); g.add(buckle);
  }
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.008, 5, 12, Math.PI), strap);
  handle.position.set(0, 0.074, 0); g.add(handle);
  const detonator = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.028, 0.05), metal);
  detonator.position.set(0, 0.085, 0.03); g.add(detonator);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 5), new THREE.MeshBasicMaterial({ color: 0xff5533 }));
  led.position.set(0, 0.103, 0.03); g.add(led); g._led = led;
  g.position.set(0.10, -0.12, -0.28);
  return g;
}

// Generic placeholder support model — used for the batch-4 utilities.
const handcraftedSupport = id => HandcraftedModels.buildSupport(id);
const SUPPORT_BUILDERS = [() => buildDonutFragGrenade(), () => buildMedkit(), () => buildStimDefault(), () => buildSmokeDefault(),
  () => buildBlinkDefault(), () => buildAmmoFountainDefault(), () => buildConfettiCannon(), () => buildMoonMineDefault(),
  () => buildRubberDuck(), () => buildBlackHoleDefault(), () => buildGlitchCube(), () => buildVampireSyringe(),
  // New supports
  () => buildAdrenalineDefault(), () => buildTripwire(), () => buildHologram(), () => buildMagnetMine(), () => buildBouncePad(),
  // 3rd-batch supports
  () => buildHunterDrone(), () => buildEMPGrenade(), () => buildStickyCharge(),
  // 😈 P2W supports
  () => buildOrbitalStrike(), () => buildGuardianDrone(), () => buildNanoShield(),
  // Lazy weapons supports
  () => buildAirGrenade(), () => buildLandMineDefault(), () => buildAirBlasterDefault(), () => buildGrappleDefault(),
  // Batch-4 and sci-fi utilities: individually composed props.
  () => buildFlashbangDefault(), () => handcraftedSupport('proximity_mine'),
  () => handcraftedSupport('dynamite'), () => handcraftedSupport('drone_strike'),
  () => handcraftedSupport('healing_pulse'), () => handcraftedSupport('teleport_beacon'),
  () => handcraftedSupport('cloak'), () => handcraftedSupport('berserker_serum'),
  () => handcraftedSupport('taser_grenade'), () => handcraftedSupport('ink_bomb'),
  () => handcraftedSupport('siren'), () => handcraftedSupport('caltrops'),
  () => handcraftedSupport('nano_swarm'), () => handcraftedSupport('warp_beacon'),
  () => handcraftedSupport('stasis_mine'), () => handcraftedSupport('specter_drone'),
  () => handcraftedSupport('quantum_barrier'),
  // 🍔 Tasty heal
  () => buildHamburger(),                          // hamburger
  // 🔥 Molotov (must align with the SUPPORT_ITEMS 'molotov' slot)
  () => buildMolotovDefault(),                            // molotov
  () => buildHealGun(),                            // heal_gun
  () => buildTeslaCoil(),                          // tesla_coil
  () => buildAcidDefault(),                        // acid_grenade
  () => buildBeeJarDefault(),                             // bee_jar
  () => buildTurretDefault(),                         // mini_turret
  // 🪖 ADMIN supports
  () => buildC4Default(), () => buildClaymoreDefault(), () => buildStunDefault(), () => buildThermiteDefault(),
  () => buildUAVDefault(), () => buildCarePackageDefault(), () => buildTacNukeDefault(), () => buildSatchel(),
  () => buildFrostBlaster(),() => buildBearTrap(), () => buildAntimatterDefault(), () => buildMegaNukeDefault(), () => PVP_CRACKERS.held('firecracker'), () => PVP_CRACKERS.held('firecrackers'), () => buildSewerum()];
const _baseSupportModels = modelsOnDemand(SUPPORT_BUILDERS.length, i => finishStockModel('support', SUPPORT_BUILDERS[i](), i));
const supportModels = modelsOnDemand(SUPPORT_BUILDERS.length, i => modelInHand('support', i));   // freeze_ray, bear_trap, antimatter_bomb, mega_nuke, firecracker, firecrackers

// ── People ──────────────────────────────────────────────────────────────────
// The hair somebody starts with is dealt from their name: the same on every screen, every day.
const HAIR_COLORS  = [0x241a12, 0x4a4640, 0x553318, 0xa9762e, 0xc9a227, 0x8f2f10, 0x8e9098];
const HAIR_STYLES  = ['crop', 'buzz', 'messy', 'swoop', 'curls', 'tail', 'spiky'];
const HAIR_CHOICES=[['pixel_spikes','Pixel Spikes'],['pixel_curtains','Pixel Curtains'],['pixel_afro','Pixel Afro'],['pixel_mohawk','Pixel Mohawk'],['pixel_sidepart','Pixel Side Part'],['spiky','Spiky'],['crop','Short Crop'],['buzz','Buzz Cut'],['messy','Messy'],['swoop','Side Swoop'],['curls','Curls'],['tail','Ponytail'],['none','Bald']];
function cleanHairChoice(v){
  return v && HAIR_CHOICES.some(([id])=>id===v.style) && typeof v.color==='string' && /^[0-9a-f]{6}$/i.test(v.color)
    ? {style:v.style,color:v.color.toLowerCase()}:null;
}
function _mixColor(a, b, t) {
  const ch = s => Math.round((((a >> s) & 255) * (1 - t)) + (((b >> s) & 255) * t));
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

// FNV-1a over the name. The name is already on the wire for everyone (bots ride
// along in botList), so this needs no new network field and no signature change.
function _nameHash(str) {
  let h = 0x811c9dc5;
  const s = String(str == null ? '' : str);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  // FNV's low bits barely move for a one-character change, and every trait below
  // is a modulo of a low bit range — without a finalizer, aaa/aab/aac all come
  // out the same skin tone. MurmurHash3's fmix32 folds the high bits back down.
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
// A different bit range per trait, so a name that lands on brick doesn't also
// always land on the same haircut.
function appearanceFor(name) {
  const h = _nameHash(name);
  return { hair: HAIR_COLORS[(h >>> 5) % HAIR_COLORS.length], style: HAIR_STYLES[(h >>> 17) % HAIR_STYLES.length] };
}

// ── 🎭 Character skins (inspired by the comic crew) ─────────────────────────
// Each skin recolors the blocky body and/or adds accessories. 'crown' is NOT a
// skin — it's an overlay added on top of any skin for the admin / match leader.
// ══════════════════════════════════════════════════════════════════════════
// 🧱 BLOCK PROPORTIONS (#64)
// ══════════════════════════════════════════════════════════════════════════
// This game is semi-blocky, so the body is six boxes again — but it keeps the
// skeleton #53 gave it (a neck, a pelvis, wrists, ankles and a grip in the
// palm), because that is what the gait, the foot planting and the two-hand
// weapon hold are driven through. Blocks for the look, joints for the motion.
//
// The numbers below ARE the shipped blocky model (164941c): a 0.5 m cube head
// at 1.85, a 0.55 x 0.65 x 0.30 torso at 1.20, shoulder joints ±0.39 at 1.50,
// hips ±0.155 at 0.875. That model had one real fault — its boot soles sat
// 0.225 m ABOVE the floor and its crown stood at 2.10 m — so every landmark is
// run through the same map,
//
//     y → (y − 0.225) × 0.94933        0.94933 = 1.78 / 1.875
//
// which keeps the chunky proportions exactly, puts the soles ON y = 0 and the
// crown at 1.78 m. That matters to more than the eye: `cb64b8b`'s foot planting
// solves the ankle against y = 0, and the headshot sphere follows BODY.headY.
//
// Everything else in the file derives from these (arm lengths for the IK, the
// foot-plant trig, head-local gear offsets, the hitbox), so they all follow.
const BODY = (() => {
  const S = 1.78 / 1.875;                    // old blocky metres → grounded metres
  const f = y => +((y - 0.225) * S).toFixed(4);   // an old landmark's new height
  const d = w => +(w * S).toFixed(4);             // an old size's new size
  const B = {
    h: 1.78,
    fitScale: +S.toFixed(5),                 // hair and the crown are laid out in the old metres
    // Chunky head proportions; the render mesh rounds its edges inside these unchanged bounds.
    crown: f(2.100), chin: f(1.600), headY: f(1.850),
    headH: d(0.500), headHalfW: d(0.250), headHalfD: d(0.250),
    // Neck: just enough to close the gap a floating cube head leaves.
    neckH: d(0.150), neckW: d(0.160),
    // Arms, outboard of the chest the way the blocky ones were.
    shoulder: f(1.500), shoulderHalf: d(0.390),
    upperArm: d(0.320), foreArm: d(0.280), handH: d(0.130),
    upperArmW: d(0.220), foreArmW: d(0.205), handW: d(0.150),
    // Legs. hip − thigh − shin − boot lands the sole exactly on the floor.
    hip: f(0.875), hipHalf: d(0.155),
    thigh: d(0.320), shin: d(0.240), bootH: d(0.090),
    thighW: d(0.240), thighD: d(0.260), shinW: d(0.225), shinD: d(0.245),
    bootW: d(0.235), bootD: d(0.330), bootZ: d(0.040),
    // The torso, as one block (0.875 → 1.525 in the old frame). Split below
    // into a chest and a pelvis so the hips can stay put while the chest
    // twists — the one thing the single box could not do.
    chestW: d(0.550), chestD: d(0.300), pelvisW: d(0.500),
  };
  B.elbow  = +(B.shoulder - B.upperArm).toFixed(4);
  B.wrist  = +(B.elbow - B.foreArm).toFixed(4);
  B.knee   = +(B.hip - B.thigh).toFixed(4);
  B.ankle  = +(B.knee - B.shin).toFixed(4);     // = bootH, i.e. sole on the floor
  B.sole   = +(B.ankle - B.bootH).toFixed(4);   // 0
  B.torsoBot = B.hip;                            // bottom of the whole torso block
  B.torsoTop = f(1.525);                         // top of it, under the neck
  B.fitTorsoY = +((B.torsoTop + B.torsoBot) / 2).toFixed(4);  // its centre: the gear anchor
  B.pelvisH  = d(0.180);
  B.pelvisY  = +(B.torsoBot + B.pelvisH / 2).toFixed(4);
  B.waist    = +(B.torsoBot + B.pelvisH).toFixed(4);          // chest / pelvis seam
  B.torsoH   = +(B.torsoTop - B.waist).toFixed(4);            // the CHEST block
  B.torsoY   = +((B.torsoTop + B.waist) / 2).toFixed(4);
  B.neckY    = +((B.torsoTop + B.chin) / 2).toFixed(4);
  return B;
})();

// ══════════════════════════════════════════════════════════════════════════
// 🎽 WHAT PEOPLE WEAR
// ══════════════════════════════════════════════════════════════════════════
// A skin is 24 little pictures, 16 x 16 dots: the six sides of the head, the chest, an arm and a leg. people.js puts them on one sheet and on a body.
//   PIXEL_SKINS   every skin there is, by its id: The Blank in two colours, the ten drawn characters, the cast (cast-art.js), what people painted themselves
//   SKINS         the ones a player can choose
const _solid = col => (p => p(col, 0, 0, 16, 16));
// ── ✏️ A face is a picture, not a list of rectangles ──────────────────────
// Sixteen rows of sixteen characters, plus a key saying what each letter is.
// Edit the picture and the skin changes — there are no coordinates to count
// and nothing to keep in step. A space leaves that pixel alone, so a grid can
// be laid over something already painted underneath.
//
// Letters are conventions, not rules: '.' skin · 's' jaw shade · 'H' hair
// 'W' white of the eye · 'I' iris · 'D' deeper iris · 'K' black · 'G' webbing.
function gridFace(key, rows) {
  return p => {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const col = key[row[x]];
        if (col) p(col, x, y, 1, 1);
      }
    }
  };
}

// The Blank is a futuristic armoured soldier, so its plates get a metal finish on top of the drawn skin: a gradient across every plate, a bright bevel on the
// top and left edge of each panel and a dark one on the bottom and right, a brushed grain, a glossy visor with a lit cyan strip, and the team colour glowing on
// the shoulders and chest bar. It returns the glow map (emissive) and an ORM-style map (green = roughness, blue = metalness) the material reads.
function _blankFinish(ctx, accent, headFront) {
  const N = 64, img = ctx.getImageData(0, 0, N, N), d = img.data, o = new Uint8ClampedArray(d);
  const acc = [1, 3, 5].map(i => parseInt(accent.slice(i, i + 2), 16));
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); return { c, im: x.createImageData(N, N), x }; };
  const G = mk(), M = mk(), g = G.im.data, m = M.im.data;
  const sum = i => o[i] + o[i + 1] + o[i + 2];
  const diff = (i, j) => Math.abs(o[i] - o[j]) + Math.abs(o[i + 1] - o[j + 1]) + Math.abs(o[i + 2] - o[j + 2]);
  const isAcc = i => Math.abs(o[i] - acc[0]) + Math.abs(o[i + 1] - acc[1]) + Math.abs(o[i + 2] - acc[2]) < 60;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    g[i + 3] = 255; m[i + 3] = 255;
    if (!o[i + 3]) { m[i] = 255; m[i + 1] = 128; continue; }
    const a = isAcc(i), s = sum(i), visor = s < 45, joint = !a && !visor && s < 260;
    const U = y > 0 ? i - N * 4 : i, B = y < N - 1 ? i + N * 4 : i, L = x > 0 ? i - 4 : i, R = x < N - 1 ? i + 4 : i;
    const f = 1.13 - 0.27 * (y / (N - 1));                                                          // lit from above: brighter at the top of each face
    let add = 0;
    if (diff(i, U) > 30) add += 40; if (diff(i, L) > 30) add += 26;                                 // a lit edge on the top and left of a panel
    if (diff(i, B) > 30) add -= 40; if (diff(i, R) > 30) add -= 26;                                 // a dark one on the bottom and right
    const grain = (((Math.imul(y + 31, 2246822519) ^ Math.imul((x >> 3) + 7, 3266489917)) >>> 0) % 9) - 4;   // brushed streaks, long across and short down
    if (visor) {                                                                                    // a glossy dark glass: blue-black, a lighter band across the top
      const band = Math.max(0, 1 - (y % 16) / 5);
      d[i] = 9 + band * 18; d[i + 1] = 18 + band * 30; d[i + 2] = 30 + band * 46;
    } else {
      for (let k = 0; k < 3; k++) d[i + k] = Math.max(0, Math.min(255, o[i + k] * f + add + grain * (joint ? 0.5 : 1)));
    }
    if (a) { g[i] = acc[0] * 0.95; g[i + 1] = acc[1] * 0.95; g[i + 2] = acc[2] * 0.95; }              // the team colour glows
    m[i] = 255; m[i + 1] = (visor ? 0.08 : a ? 0.34 : joint ? 0.52 : 0.30) * 255; m[i + 2] = (visor ? 0.85 : a ? 0.30 : joint ? 0.60 : 0.42) * 255;
  }
  if (headFront) {                                                                                  // a lit cyan strip across the visor
    for (let y = 33; y <= 36; y++) for (let x = 12; x <= 51; x++) {
      const i = (y * N + x) * 4, edge = Math.min(x - 12, 51 - x) < 3 ? 0.55 : 1;
      d[i] = 120 * edge; d[i + 1] = 235 * edge; d[i + 2] = 255 * edge;
      g[i] = 80 * edge; g[i + 1] = 220 * edge; g[i + 2] = 255 * edge; m[i + 1] = 0.2 * 255; m[i + 2] = 0.2 * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  G.x.putImageData(G.im, 0, 0); M.x.putImageData(M.im, 0, 0);
  return { glow: G.c, orm: M.c };
}

const BLANK = (() => {
  const head = .45, tw = .45, th = .675, td = .225, aw = .225, ah = .675, ad = .225, lw = .225, lh = .675, ld = .225;
  const torsoBot = lh, torsoTop = lh + th;
  return { head, tw, th, td, aw, ah, ad, lw, lh, ld, torsoBot, torsoTop, headCenter: torsoTop + head / 2 };
})();
const VESPER = { head:.46, tw:.56, th:.56, td:.30, aw:.22, ah:.66, ad:.28,
  lw:.24, lh:.72, ld:.28, torsoBot:.72, torsoTop:1.28, headCenter:1.51 };
const SHEET_CHARACTER_ART = {
  vesper: { dimensions:VESPER, hand:0xe0a4ee, foot:'#dedce6',
    name:'Vesper', desc:'Black hoodie, violet accents and striped trousers.', swatch:['#1f1f2b','#dda8ff'] },
  nova: { dimensions:BLANK, hand:0xe6edf7, foot:'#e6edf7',
    name:'Nova', desc:'White armor, silver hair and cyan accents.', swatch:['#e6edf7','#00e5ff'] },
  ember: { dimensions:BLANK, hand:0x1e1e1e, foot:'#1e1e1e',
    name:'Ember', desc:'Orange jacket, auburn hair and black trousers.', swatch:['#1e1e1e','#ffd24a'] },
  raven: { dimensions:BLANK, hand:0xf9d9c4, foot:'#1f1f23',
    name:'Raven', desc:'Black hoodie, red eyes and red trim.', swatch:['#1f1f23','#d72638'] },
  pixel: { dimensions:BLANK, hand:0xf9d9c4, foot:'#e6e6f2',
    name:'Pixel', desc:'Pink hair, cyan eyes and a white face-print hoodie.', swatch:['#ff85d0','#00e6ff'] },
  cipher: { dimensions:BLANK, hand:0x2d2238, foot:'#2a1b36',
    name:'Cipher', desc:'Dark hood, purple visor and a diamond back emblem.', swatch:['#2a1b36','#c35dff'] },
  frost: { dimensions:BLANK, hand:0xa8dfff, foot:'#eff7ff',
    name:'Frost', desc:'Ice-blue hair and a snowflake jacket.', swatch:['#eff7ff','#1e7fe6'] },
  atlas: { dimensions:BLANK, hand:0x6b6b6b, foot:'#3a3a3a',
    name:'Atlas', desc:'Gray armor plates, orange accents and white cuffs.', swatch:['#a6a6a6','#ff8c00'] },
  ace: { dimensions:BLANK, hand:0xd70000, foot:'#d9d9d9',
    name:'Ace', desc:'Red-streaked hair and a striped red jacket.', swatch:['#1f1f1f','#e10600'] },
  nomad: { dimensions:BLANK, hand:0x8b6a4f, foot:'#4a3327',
    name:'Nomad', desc:'Tan scarf, leather straps and a utility pouch.', swatch:['#3b2a1f','#e6d2b8'] },
};
// A picture file is 768 bytes a side, red green blue, sixteen rows of sixteen. Until it is here somebody is seen in their plain colours.
const _fromFile = base64 => { const rgb = atob(base64); return p => { for (let i = 0; i < 256; i++) p(`rgb(${rgb.charCodeAt(i * 3)},${rgb.charCodeAt(i * 3 + 1)},${rgb.charCodeAt(i * 3 + 2)})`, i & 15, i >> 4); }; };
const _eachSide = (faces, f) => Object.fromEntries(Object.entries(faces).map(([part, sides]) => [part, Object.fromEntries(Object.entries(sides).map(([side, v]) => [side, f(v)]))]));
// ⬜ THE BLANK: the default avatar. White armour, a black visor, charcoal joints, and one team accent (red or blue) on the shoulders and chest bar, drawn in rows
// of letters: W armour, G secondary, D straps, J joints and boots, K visor, A the accent.
function blankSkin(accent) {
  const key = { W: '#c9ccd1', G: '#9aa0ab', D: '#3a3f4b', J: '#1f2430', K: '#0a0a0a', A: accent };   // (the sheet's #e6e6e6 and #b3b9c4, turned down a step to a soft grey)
  const R = (ch, n = 16) => ch.repeat(n), rows = (...runs) => gridFace(key, runs.flatMap(([n, s]) => Array(n).fill(s))), all = ch => _solid(key[ch]);      // [count, row] pairs
  const bar = 'WW' + R('A', 12) + 'WW', flank = rows([11, R('W')], [2, R('D')], [3, R('J')]), chest = rows([3, R('D')], [2, R('W')], [2, bar], [4, R('W')], [2, R('D')], [3, R('J')]);
  const arm = rows([3, R('A')], [5, R('W')], [3, R('D')], [3, R('W')], [2, R('J')]), leg = rows([7, R('W')], [3, R('D')], [4, R('W')], [2, R('J')]);      // shoulder pad, sleeve, elbow, sleeve, wrist · thigh, knee, shin, boot
  return PVP_PEOPLE.person({
    head: { front: rows([6, R('W')], [6, 'WW' + R('K', 12) + 'WW'], [2, R('W')], [2, R('G')]), back: rows([14, R('W')], [2, R('G')]),
      left: rows([6, R('W')], [6, R('W', 12) + R('D', 4)], [4, R('W')]), right: rows([6, R('W')], [6, R('D', 4) + R('W', 12)], [4, R('W')]), top: all('W'), bottom: all('J') },      // (the dark visor wraps round the front edge)
    torso: { front: chest, back: chest, right: flank, left: flank, top: all('W'), bottom: all('J') },
    arm: { front: arm, back: arm, right: all('W'), left: all('W'), top: all('A'), bottom: all('J') },
    leg: { front: leg, back: leg, right: all('W'), left: all('W'), top: all('W'), bottom: all('J') },
  }, { hand: 0xc9ccd1, foot: '#1f2430', fine: true, finish: (ctx, part, side) => _blankFinish(ctx, accent, part === 'head' && side === 'front') });
}
const PIXEL_SKINS = { default: blankSkin('#ff4444'), blank_red: blankSkin('#ff4444'), blank_blue: blankSkin('#3b82ff') };      // (makePlayerMesh gives allies the blue one)
for (const [id, { dimensions, hand, foot, swatch: [body, face] }] of Object.entries(SHEET_CHARACTER_ART)) {
  const more = { sheetDimensions: dimensions, hand, foot }, plain = Object.fromEntries(['head', 'torso', 'arm', 'leg'].map(part => [part, Object.fromEntries(['front', 'back', 'right', 'left', 'top', 'bottom'].map(side => [side, _solid(part === 'head' ? face : body)]))]));
  const art = PIXEL_SKINS[id] = PVP_PEOPLE.person(plain, more);
  art.fetch = () => needPack('face_' + id).then(() => Object.assign(art, PVP_PEOPLE.person(_eachSide(window.PVP_FACES[id], _fromFile), more)));
}
for (const [id, { faces, hand, worn }] of Object.entries(PVP_CAST)) PIXEL_SKINS[id] = PVP_PEOPLE.person(faces, { sheetDimensions: BLANK, hand, foot: '#1f2430', worn });
for (const id in PIXEL_SKINS) PIXEL_SKINS[id]._id = id;
const SKINS = [
  { id: 'default',     name: 'The Blank',     desc: 'White armour, a black visor, and your team\'s colour on the shoulders and chest.' },
  ...Object.entries(SHEET_CHARACTER_ART).map(([id,{name,desc,swatch}])=>({id,name,desc,swatch})),
];

// ══════════════════════════════════════════════════════════════════════════
// 🔧 MODEL FINISHING PASS
// Two problems the hand-built models all share, fixed once here rather than in
// two thousand lines of per-gun construction:
//
//   1. FLOATING PARTS. Scopes, magazines, stocks and grips were positioned by
//      eye, so 61 of 99 guns had geometry that never touched the body — 264
//      pieces hanging in mid-air. weldModelParts finds them by treating each
//      part's bounding box as a node and "touching" as an edge: anything not in
//      the same connected component as the receiver is loose, and gets nudged
//      the shortest distance that makes it touch. Whole clusters move together,
//      so a scope keeps its lens.
//
//   2. NO SHINE. Most parts were MeshLambertMaterial, which has no specular
//      term at all, so guns read as flat paper whatever colour they were.
//      shinifyModel swaps them for Phong. Materials are shared between models,
//      so conversions are memoised — one swap covers every gun using it.
const _shinyCache = new WeakMap();   // (the dull material -> its shiny one, for as long as somebody has the dull one)
function shinifyModel(root) {
  root.traverse(o => {
    if (!o.isMesh || !o.material) return;
    const m = o.material;
    // Glows, reticles and muzzle flashes are MeshBasicMaterial on purpose —
    // they are meant to look self-lit, not polished.
    if (m.type !== 'MeshLambertMaterial' || m.transparent) return;
    let shiny = _shinyCache.get(m);
    if (!shiny) {
      let hex = m.color.getHex();
      let lum = ((hex >> 16 & 255) * 0.299 + (hex >> 8 & 255) * 0.587 + (hex & 255) * 0.114) / 255;
      // Near-black parts cannot show shading — every light level clamps to the
      // same near-zero value, so the gun reads as a silhouette however well it
      // is lit. Lift the darkest materials to a dark GREY, which is what gun
      // metal actually looks like, and let the shading do the rest.
      if (lum < 0.13) {
        const c = new THREE.Color(hex);
        const hsl = { h: 0, s: 0, l: 0 }; c.getHSL(hsl);
        c.setHSL(hsl.h, hsl.s, Math.max(hsl.l, 0.16));
        hex = c.getHex();
        lum = 0.16;
      }
      shiny = new THREE.MeshPhongMaterial({
        color: hex,
        shininess: 110 + lum * 120,
        specular: new THREE.Color().setHSL(0, 0, 0.16 + lum * 0.30).getHex(),
        map: m.map || null,
      });
      _shinyCache.set(m, shiny);
    }
    o.material = shiny;
  });
}

function weldModelParts(root, gap = 0.004, maxPasses = 8) {
  if (root && root._handDetailed) return;   // proud parts are proud on purpose
  const collect = () => {
    root.updateMatrixWorld(true);
    const parts = [];
    root.traverse(o => {
      if (!o.isMesh || !o.geometry) return;
      if (o.material && o.material.transparent) return;   // flashes, glows
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      parts.push({ o, b: o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld) });
    });
    return parts;
  };
  const components = parts => {
    const n = parts.length, adj = Array.from({ length: n }, () => []);
    const grown = parts.map(p => p.b.clone().expandByScalar(gap));
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        if (grown[i].intersectsBox(grown[j])) { adj[i].push(j); adj[j].push(i); }
    const seen = new Array(n).fill(false), comps = [];
    for (let i = 0; i < n; i++) {
      if (seen[i]) continue;
      const st = [i], c = []; seen[i] = true;
      while (st.length) { const k = st.pop(); c.push(k); adj[k].forEach(x => { if (!seen[x]) { seen[x] = true; st.push(x); } }); }
      comps.push(c);
    }
    return comps.sort((a, b) => b.length - a.length);
  };
  for (let pass = 0; pass < maxPasses; pass++) {
    const parts = collect();
    if (parts.length < 2) return;
    const comps = components(parts);
    if (comps.length <= 1) return;                 // everything is attached
    const main = comps[0];
    let movedAny = false;
    for (const comp of comps.slice(1)) {
      let best = null;
      for (const ci of comp) for (const mi of main) {
        const a = parts[ci].b, b = parts[mi].b;
        const dx = Math.max(b.min.x - a.max.x, a.min.x - b.max.x, 0);
        const dy = Math.max(b.min.y - a.max.y, a.min.y - b.max.y, 0);
        const dz = Math.max(b.min.z - a.max.z, a.min.z - b.max.z, 0);
        const d = Math.hypot(dx, dy, dz);
        if (!best || d < best.d) best = { d, ci, mi };
      }
      if (!best) continue;
      const a = parts[best.ci].b, b = parts[best.mi].b;
      const move = new THREE.Vector3();
      if (b.min.x - a.max.x > 0)      move.x =  (b.min.x - a.max.x) + gap;
      else if (a.min.x - b.max.x > 0) move.x = -((a.min.x - b.max.x) + gap);
      if (b.min.y - a.max.y > 0)      move.y =  (b.min.y - a.max.y) + gap;
      else if (a.min.y - b.max.y > 0) move.y = -((a.min.y - b.max.y) + gap);
      if (b.min.z - a.max.z > 0)      move.z =  (b.min.z - a.max.z) + gap;
      else if (a.min.z - b.max.z > 0) move.z = -((a.min.z - b.max.z) + gap);
      if (move.lengthSq() === 0) continue;
      const seenObj = new Set();
      for (const ci of comp) {
        const mesh = parts[ci].o;
        if (seenObj.has(mesh)) continue;
        seenObj.add(mesh);
        const local = move.clone();
        if (mesh.parent) {
          const q = new THREE.Quaternion();
          mesh.parent.getWorldQuaternion(q);
          local.applyQuaternion(q.invert());
        }
        mesh.position.add(local);
      }
      movedAny = true;
    }
    if (!movedAny) return;
  }
}

// ── 🪛 Blending the step where an attachment meets its host ────────────────
// Welding stopped parts floating and greebling stopped a receiver reading as a
// bare cuboid, but a part sitting ON another part still ended in a cliff: a
// square shoulder standing proud of the surface under it with nothing between
// the two faces. That is what reads as a bulge rather than a fitting.
//
// This finds the same thing the harness measures — a part seated on a bigger
// part (over half of it inside that part's footprint on two axes) that steps
// past its surface on the third — and lays a small tapered collar into the
// corner, flaring from the attachment's own cross-section out onto the face it
// stands on. It is a weld fillet: the eye reads a blend instead of an edge.
//
// Two things it deliberately does NOT touch. A part that protrudes along its
// own longest axis is a LIMB — a barrel out of a receiver, a magazine out of a
// magwell — and is meant to stick out. Parts of a similar size are a STACK, not
// an attachment: the AK magazine is five near-equal boxes following the banana
// curve, and collaring every joint would turn a smooth curve into a concertina.
function _collarGeometry(uTop, vTop, uBot, vBot, h) {
  const hy = h / 2;
  const t = [[-uTop / 2, hy, -vTop / 2], [uTop / 2, hy, -vTop / 2], [uTop / 2, hy, vTop / 2], [-uTop / 2, hy, vTop / 2]];
  const b = [[-uBot / 2, -hy, -vBot / 2], [uBot / 2, -hy, -vBot / 2], [uBot / 2, -hy, vBot / 2], [-uBot / 2, -hy, vBot / 2]];
  const pos = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    pos.push(...b[i], ...t[j], ...b[j], ...b[i], ...t[i], ...t[j]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}
// Which world axes the collar's own X and Z map to once it is turned onto the
// axis it blends. The geometry is built about +Y, wide end at -Y.
const _COLLAR_AXES = { x: ['y', 'z'], y: ['x', 'z'], z: ['x', 'y'] };
function blendProudSteps(root, opts = {}) {
  if (!root || root._blended) return;
  root._blended = true;
  const minStep = opts.minStep ?? 0.012, maxStep = opts.maxStep ?? 0.060;
  const maxCollars = opts.max ?? 20;   // a cap, not a budget: the busiest gun needs 18
  root.updateMatrixWorld(true);
  // Everything is measured in the MODEL's own space, not the world's. A model
  // parented to the camera would otherwise be measured against world axes, and
  // the moment the player looked sideways every box would be the wrong shape.
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const parts = [];
  root.traverse(o => {
    if (!o.isMesh || !o.geometry) return;
    if (o.userData.vmHand || o.userData.blendCollar) return;
    if (o.material && o.material.transparent) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const m = new THREE.Matrix4().multiplyMatrices(toRoot, o.matrixWorld);
    const b = o.geometry.boundingBox.clone().applyMatrix4(m);
    const sz = b.getSize(new THREE.Vector3());
    if (![sz.x, sz.y, sz.z].every(Number.isFinite)) return;
    parts.push({ o, b, sz, m, vol: sz.x * sz.y * sz.z });
  });
  if (parts.length < 2) return;
  const AX = ['x', 'y', 'z'];
  const found = [];
  for (const a of parts) {
    let best = null;
    const longest = Math.max(a.sz.x, a.sz.y, a.sz.z);
    // A thin plate standing proud is a rib, a fin or a sight rail — it is meant
    // to stand off the surface, and a fillet round a 6 mm plate reads as a
    // flange. Only chunky parts can be lumps.
    if (Math.min(a.sz.x, a.sz.y, a.sz.z) < 0.011) continue;
    for (const host of parts) {
      if (host === a || host.vol < a.vol * 2.5) continue;
      const inside = AX.map(k => {
        const lo = Math.max(a.b.min[k], host.b.min[k]), hi = Math.min(a.b.max[k], host.b.max[k]);
        return a.sz[k] > 1e-9 ? Math.max(0, hi - lo) / a.sz[k] : 1;
      });
      for (let i = 0; i < 3; i++) {
        const k = AX[i];
        if (inside[(i + 1) % 3] < 0.55 || inside[(i + 2) % 3] < 0.55) continue;
        if (inside[i] < 0.35) continue;
        if (a.sz[k] >= longest - 1e-9) continue;
        const up = a.b.max[k] - host.b.max[k], dn = host.b.min[k] - a.b.min[k];
        const step = Math.max(up, dn);
        if (step < minStep || step > maxStep) continue;
        const plane = up >= dn ? host.b.max[k] : host.b.min[k];
        if (!best || step > best.step) best = { k, dir: up >= dn ? 1 : -1, step, plane };
      }
    }
    if (best) found.push(Object.assign({ a }, best));
  }
  found.sort((p, q) => q.step - p.step);
  for (const f of found.slice(0, maxCollars)) {
    const { a, k, dir, plane } = f;
    const [ax, az] = _COLLAR_AXES[k];
    // A collar is a fitting. Once the face it would run around is this big the
    // step is a ledge, not an edge, and a rim around it reads as a flange bolted
    // to the gun. Those are left alone and the harness keeps reporting them, so
    // they get remodelled rather than papered over.
    if (Math.max(a.sz[ax], a.sz[az]) > 0.10) continue;
    const h = Math.min(f.step * 0.5, 0.010);
    // A 45-degree flare is what a chamfer is; the collar reaches as far across
    // the host's face as it stands tall.
    const uT = a.sz[ax], vT = a.sz[az], uB = uT + h * 2, vB = vT + h * 2;
    const geo = dir > 0 ? _collarGeometry(uT, vT, uB, vB, h) : _collarGeometry(uB, vB, uT, vT, h);
    if (k === 'x') geo.rotateZ(Math.PI / 2);
    else if (k === 'z') geo.rotateX(Math.PI / 2);
    const centre = a.b.getCenter(new THREE.Vector3());
    centre[k] = plane + dir * h / 2;
    const want = new THREE.Matrix4().makeTranslation(centre.x, centre.y, centre.z);
    const local = new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().copy(a.m).invert(), want);
    const collar = new THREE.Mesh(geo, a.o.material);
    local.decompose(collar.position, collar.quaternion, collar.scale);
    collar.castShadow = true;
    collar.userData.blendCollar = true;
    a.o.userData.blended = true;
    // Parented to the attachment itself, so a magazine that drops on a reload
    // takes its collar with it instead of leaving a ring hanging in the air.
    a.o.add(collar);
  }
}

// ── 🔩 Greebling ──────────────────────────────────────────────────────────
// Welding and shine fixed "parts floating" and "nothing catches light", but a
// receiver was still a single bare cuboid — the gun read as a box with a tube.
// Real firearms are covered in edges: panel seams, a side plate, pins, a rail.
// This adds that surface breakup to the biggest one or two parts of each gun,
// procedurally, so all 99 get it rather than any being hand-detailed.
//
// Greebles are parented to the host part and sized from ITS bounding box, so
// they scale with the weapon, inherit its transform, and are attached by
// construction — nothing here can float.
function greebleModel(root, opts = {}) {
  if (!root || root._greebled) return;
  root._greebled = true;
  // Rank parts by volume; only the chassis is worth detailing.
  const parts = [];
  root.traverse(o => {
    if (!o.isMesh || !o.geometry || (o.material && o.material.transparent)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox, sz = new THREE.Vector3();
    b.getSize(sz);
    parts.push({ o, sz, vol: sz.x * sz.y * sz.z, b });
  });
  if (parts.length < 2) return;
  parts.sort((a, b) => b.vol - a.vol);
  const biggest = parts[0].vol;
  const hosts = parts.filter(p => p.vol > biggest * 0.35).slice(0, 2);

  hosts.forEach(host => {
    const { o, sz, b } = host;
    // Only worth detailing something with a real face to detail.
    if (sz.x < 0.012 || sz.y < 0.012) return;
    const base = (o.material && o.material.color) ? o.material.color.getHex() : 0x333333;
    const c = new THREE.Color(base), hsl = { h:0, s:0, l:0 }; c.getHSL(hsl);
    const darker = new THREE.Color().setHSL(hsl.h, hsl.s, Math.max(0.04, hsl.l * 0.55)).getHex();
    const lighter = new THREE.Color().setHSL(hsl.h, hsl.s * 0.7, Math.min(0.72, hsl.l * 1.9 + 0.06)).getHex();
    const seamMat  = new THREE.MeshPhongMaterial({ color: darker,  shininess: 60,  specular: 0x2a2c30 });
    const plateMat = new THREE.MeshPhongMaterial({ color: lighter, shininess: 120, specular: 0x8a9098 });

    const long = Math.max(sz.x, sz.y, sz.z);
    const axis = sz.z >= sz.x && sz.z >= sz.y ? 'z' : (sz.x >= sz.y ? 'x' : 'y');
    const mid = new THREE.Vector3(); b.getCenter(mid);

    // 1. Panel seam along the top, running the length of the part.
    const seam = new THREE.Mesh(new THREE.BoxGeometry(
      axis === 'x' ? long * 0.78 : sz.x * 0.42,
      Math.max(0.0035, sz.y * 0.07),
      axis === 'z' ? long * 0.78 : sz.z * 0.42), seamMat);
    seam.position.set(mid.x, b.max.y - sz.y * 0.03, mid.z);
    o.add(seam);

    // 2. A raised side plate — the single biggest cure for "flat slab".
    const plate = new THREE.Mesh(new THREE.BoxGeometry(
      Math.max(0.003, sz.x * 0.10),
      sz.y * 0.5,
      axis === 'z' ? long * 0.5 : sz.z * 0.5), plateMat);
    plate.position.set(b.max.x - sz.x * 0.02, mid.y + sz.y * 0.04, mid.z - long * 0.05);
    o.add(plate);

    // 3. A row of pins along the flank.
    const pinGeo = new THREE.CylinderGeometry(Math.max(0.0016, sz.y * 0.045), Math.max(0.0016, sz.y * 0.045),
                                              Math.max(0.003, sz.x * 0.07), 6);
    for (let i = 0; i < 3; i++) {
      const pin = new THREE.Mesh(pinGeo, plateMat);
      pin.rotation.z = Math.PI / 2;
      const t = (i - 1) * long * 0.22;
      pin.position.set(b.max.x - sz.x * 0.01,
                       mid.y - sz.y * 0.22,
                       axis === 'z' ? mid.z + t : mid.z);
      o.add(pin);
    }

    // 4. Vent slots cut visually into the underside.
    for (let i = 0; i < 3; i++) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(sz.x * 0.55, Math.max(0.0025, sz.y * 0.05), long * 0.05), seamMat);
      const t = (i - 1) * long * 0.13;
      vent.position.set(mid.x, b.min.y + sz.y * 0.04, axis === 'z' ? mid.z + t : mid.z);
      o.add(vent);
    }
  });
}
// ── 🎽 Flank stripes ───────────────────────────────────────────────────────
// A handful of guns are built from very few parts around one big slab of a
// body, which leaves a whole face with nothing on it. Next to a gun carrying
// rails, vents and a handguard they read as unfinished blockouts rather than
// as clean designs. Two painted stripes — one per flank, never more — is the
// smallest thing that fixes that, and it is what a real polymer or sheet-metal
// body gets: the one surface you can paint without touching anything that moves.
//
// Placed off the model instead of by hand in each builder, because the same
// three numbers would have to be re-derived for every gun. The body is the
// largest part in the model; its thinnest axis is the flank normal (a gun body
// is thin side to side), its longest is the run. Every size is a fraction of
// the body, so this works the same on a derringer and on a shotgun. The stripe
// sinks into the face rather than resting on it, so weldModelParts sees it
// bonded instead of floating beside the gun.
const STRIPE_GUNS = {
  signal_pistol: 0xe08a2a, sawed_off: 0x6f7a86, lever: 0x8a6a3a, dart_gun: 0x4a8a7a,
  duelist_pistol: 0xb08a4a, boomstick: 0x6f7a86, nail_gun: 0xd08a3a, taser: 0x3a7ab0,
  snub_revolver: 0x6f7a86,
};
// The body: the largest SOLID SLAB. Boxes and extruded profiles only, nothing see-through, and never the muzzle flash (a sphere that dwarfs every real
// part of a pistol).
function _slabOf(model, fits = () => true) {
  const skip = new Set(); if (model._flash) model._flash.traverse(o => skip.add(o));
  let body = null, best = 0;
  model.traverse(o => {
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!o.isMesh || skip.has(o) || !mat || mat.transparent || mat.isMeshBasicMaterial || !/^(Box|Extrude)Geometry$/.test(o.geometry?.type)) return;
    o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, x = b.max.x - b.min.x, y = b.max.y - b.min.y, z = b.max.z - b.min.z;
    if (fits(x, y, z) && x * y * z > best) { best = x * y * z; body = o; }
  });
  return body;
}
function addFlankStripes(model, colour) {
  const body = _slabOf(model); if (!body) return 0;
  const bb = body.geometry.boundingBox, sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
  const cx = (bb.max.x + bb.min.x) / 2, cy = (bb.max.y + bb.min.y) / 2, cz = (bb.max.z + bb.min.z) / 2;
  // The axes are not inferred. Every gun in this file is built with z down the
  // barrel and x across, so the stripe runs along z on the +/-x faces, full
  // stop. Picking the body's own longest axis instead ran them vertically down
  // the grip of every pistol, because a pistol frame is taller than it is long.
  if (sx < 0.004 || sz < 0.02) return 0;
  const th = Math.max(0.002, sx * 0.09);
  const h  = Math.max(0.004, Math.min(0.012, sy * 0.16));
  const mat = new THREE.MeshPhongMaterial({ color: colour, shininess: 40, specular: 0x30363c });
  let n = 0;
  for (const sign of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(th, h, sz * 0.55), mat);
    m.position.set(cx + sign * (sx / 2 - th * 0.35), cy + sy * 0.10, cz);   // sunk into the face
    body.add(m); n++;
  }
  return n;
}
function addDefaultAutoAimer(model, weapon) {
  if (!model || !weapon?.auto || model._hasDefaultAimer) return 0;
  let hasOptic = false;
  model.traverse(o => { if (o.userData.weaponOptic) hasOptic = true; });
  if (hasOptic) return 0;
  const skip = new Set(); if (model._flash) model._flash.traverse(o => skip.add(o));
  const body = _slabOf(model, (x, y, z) => x >= 0.018 && y >= 0.020 && z >= 0.070); if (!body) return 0;
  const bb = body.geometry.boundingBox, sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y, sz = bb.max.z - bb.min.z;
  const cx = (bb.max.x + bb.min.x) / 2, cy = (bb.max.y + bb.min.y) / 2, cz = (bb.max.z + bb.min.z) / 2;
  if (sx < 0.018 || sz < 0.080) return 0;

  const railMat = new THREE.MeshPhongMaterial({ color: 0x24282d, shininess: 85, specular: 0x77818c });
  const sightMat = new THREE.MeshPhongMaterial({ color: 0x88939d, shininess: 145, specular: 0xdde7f0 });
  const stripeMat = new THREE.MeshPhongMaterial({ color: 0x6f7a86, shininess: 55, specular: 0xa8b0b8 });
  const topY = bb.max.y - sy * 0.012;
  const railH = Math.max(0.004, Math.min(0.010, sy * 0.10));
  const rail = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.010, sx * 0.38), railH, sz * 0.70), railMat);
  rail.position.set(cx, topY, cz - sz * 0.03);
  body.add(rail);

  const rearZ = Math.min(bb.max.z - sz * 0.12, cz + sz * 0.32);
  const frontZ = Math.max(bb.min.z + sz * 0.12, cz - sz * 0.36);
  // The largest part can be a stock, not the receiver. Clear the actual spine
  // in that part's coordinates so a carry handle cannot plug the aperture.
  const parts = _localPartBoxes(model), bodyMatrix = parts.find(p => p.obj === body)?.m;
  const inverse = (bodyMatrix || new THREE.Matrix4()).clone().invert();
  let spineY = topY;
  for (const p of parts) {
    const mat = Array.isArray(p.obj.material) ? p.obj.material[0] : p.obj.material;
    if (skip.has(p.obj) || !mat || mat.transparent || mat.isMeshBasicMaterial) continue;
    const bounds = p.box.clone().applyMatrix4(inverse);
    if (bounds.min.x <= cx + .003 && bounds.max.x >= cx - .003) spineY = Math.max(spineY, bounds.max.y);
  }
  const deckY = Math.max(topY + railH * .8, spineY + .002);
  const pedestalH = deckY - topY + railH;
  const rearBase = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.018, sx * 0.42), pedestalH, Math.max(0.012, sz * 0.06)), railMat);
  rearBase.position.set(cx, topY + (deckY - topY) / 2, rearZ);
  body.add(rearBase);
  const ringR = Math.max(0.008, Math.min(0.015, sy * 0.17));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, Math.max(0.0018, ringR * 0.22), 7, 16), sightMat);
  ring.position.set(cx, deckY + ringR * 0.95, rearZ);
  ring.castShadow = true;
  body.add(ring);
  const frontBase = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.016, sx * 0.34), pedestalH, Math.max(0.010, sz * 0.05)), railMat);
  frontBase.position.set(cx, topY + (deckY - topY) / 2, frontZ);
  body.add(frontBase);
  const post = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.003, sx * 0.08), ringR * 1.55, Math.max(0.003, sx * 0.08)), sightMat);
  post.position.set(cx, deckY + ringR * .175, frontZ);
  body.add(post);
  model._sightLine = { space: body, rear: ring.position.clone(), front: new THREE.Vector3(cx, deckY + ringR * .95, frontZ) };

  // Same readability language as the AK pass: one long stripe, two broken
  // middle stripes, one long lower stripe per flank, sunk into the side faces.
  const stripeW = Math.max(0.002, sx * 0.055);
  const stripeH = Math.max(0.003, Math.min(0.007, sy * 0.08));
  const stripeX = sx / 2 - stripeW * 0.35;
  const addStripe = (sign, y, z, d) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(stripeW, stripeH, d), stripeMat);
    s.position.set(cx + sign * stripeX, y, z);
    body.add(s);
  };
  for (const sign of [-1, 1]) {
    addStripe(sign, cy + sy * 0.28, cz, sz * 0.64);
    addStripe(sign, cy + sy * 0.02, cz - sz * 0.22, sz * 0.22);
    addStripe(sign, cy + sy * 0.02, cz + sz * 0.22, sz * 0.22);
    addStripe(sign, cy - sy * 0.24, cz, sz * 0.56);
  }
  model._hasDefaultAimer = true;
  return 1;
}

// ── 🫧 Smooth model skins ───────────────────────────────────────────────────────────────────────────────────────────
// The model skins are built from primitives with a handful of facets each: a 7-sided barrel, a 6x5 sphere, a box with
// edges sharp enough to cut. That reads as a pile of parts. Every model skin is passed through this on its way out of
// its builder -- the built-in guns are left exactly as they were -- and comes back with:
//   • every box given rounded edges (a bevel proportional to its smallest side, so a fat grip and a thin rail both get
//     the right amount), with the box's own UVs and per-face groups untouched;
//   • cylinders, cones, spheres, tori, capsules and lathed parts re-cut with enough facets to read as round (shapes that
//     are deliberately angular -- 3, 4 and 5-sided prisms, pyramids -- are left alone);
//   • faceted rocks and gems raised to a smooth detail level, and flat shading switched off.
// Identical parts share one geometry, so a belt of fifty rounds costs one.
const _smoothGeoCache = new Map();
function _roundedBox(w, h, d, radius) {
  const hw = w / 2, hh = h / 2, hd = d / 2;   // (callers pass the size they want, grown or not)
  const m3 = Math.min(w, h, d), r = Math.max(0.0008, Math.min(radius ?? 0.016, m3 * (radius === undefined ? .32 : .45)));
  const g = new THREE.BoxGeometry(w, h, d, 5, 5, 5), pos = g.attributes.position, nor = g.attributes.normal;
  // 6 vertices an axis: the two that end the flat face, the two half-way round the bevel, the two edges.
  const map = (v, a) => { const t = Math.abs(v) / a; return Math.sign(v) * (t < 0.4 ? a - r : t < 0.8 ? a - r / 2 : a); };
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const mx = map(x, hw), my = map(y, hh), mz = map(z, hd);
    const ix = Math.max(-(hw - r), Math.min(hw - r, mx)), iy = Math.max(-(hh - r), Math.min(hh - r, my)), iz = Math.max(-(hd - r), Math.min(hd - r, mz));
    let dx = mx - ix, dy = my - iy, dz = mz - iz; const l = Math.hypot(dx, dy, dz);
    if (l > 1e-9) { dx /= l; dy /= l; dz /= l; pos.setXYZ(i, ix + dx * r, iy + dy * r, iz + dz * r); nor.setXYZ(i, dx, dy, dz); }
    else pos.setXYZ(i, mx, my, mz);
  }
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}
const _characterShapeCache = new Map();
function characterShapeGeo(w,h,d,radius=.025) {
  const key=[w,h,d,radius].join(',');
  let geo=_characterShapeCache.get(key);
  if(!geo){
    geo=_roundedBox(w,h,d,radius);
    // Reproject after beveling: the gun helper preserves old UVs, which pushes eyes off a rounded face.
    const p=geo.attributes.position,uv=geo.attributes.uv;
    for(const group of geo.groups)for(let j=group.start;j<group.start+group.count;j++){
      const i=geo.index?geo.index.getX(j):j,x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const face=group.materialIndex;
      uv.setXY(i,face===0?-z/d+.5:face===1?z/d+.5:face===5?-x/w+.5:x/w+.5,
        face===2?-z/d+.5:face===3?z/d+.5:y/h+.5);
    }
    _characterShapeCache.set(key,geo);
  }
  return geo;
}
const movedOnly = (a, b, by) => { for (let i = 0; i < a.count; i += 3) for (let k = 0; k < 3; k++) if (Math.abs(a.getComponent(i, k) - b.getComponent(i, k) - by[k]) > 1e-4) return false; return true; };
function _smoothGeometry(g, grow = 0) {
  const p = g.parameters; if (!p) return null;
  const at = g.attributes.position, corner = i => [at.getX(i), at.getY(i), at.getZ(i)], first = corner(0), last = corner(at.count - 1);
  const key = g.type + JSON.stringify(p) + '|' + grow + '|' + [...first, ...last].map(v => v.toFixed(5));
  if (_smoothGeoCache.has(key)) return _smoothGeoCache.get(key);
  let out = null;
  const round = (radius, has, most = 32) => Math.max(has, radius < 0.004 ? 12 : radius < 0.010 ? 20 : most);      // as many facets as can be told apart from a circle at arm's length
  switch (g.type) {
    case 'BoxGeometry':
      if (Math.min(p.width, p.height, p.depth) > 0.006 && (p.widthSegments || 1) === 1 && (p.heightSegments || 1) === 1 && (p.depthSegments || 1) === 1)
        out = _roundedBox(p.width + Math.min(grow, p.width * 0.1), p.height + Math.min(grow, p.height * 0.1), p.depth + Math.min(grow, p.depth * 0.1), Math.min(p.width, p.height, p.depth) * .16);
      break;
    case 'CylinderGeometry':
      if (p.radialSegments >= 6 && p.radialSegments < 32) out = new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, round(Math.max(p.radiusTop, p.radiusBottom), p.radialSegments), p.heightSegments, p.openEnded, p.thetaStart, p.thetaLength);
      break;
    case 'ConeGeometry':
      if (p.radialSegments >= 6 && p.radialSegments < 32) out = new THREE.ConeGeometry(p.radius, p.height, round(p.radius, p.radialSegments), p.heightSegments, p.openEnded, p.thetaStart, p.thetaLength);
      break;
    case 'SphereGeometry':
      if (p.widthSegments < 20 || p.heightSegments < 14) out = new THREE.SphereGeometry(p.radius, round(p.radius, p.widthSegments, 24), Math.round(round(p.radius, p.heightSegments, 24) * 2 / 3), p.phiStart, p.phiLength, p.thetaStart, p.thetaLength);
      break;
    case 'TorusGeometry':
      if (p.radialSegments < 12 || p.tubularSegments < 28) out = new THREE.TorusGeometry(p.radius, p.tube, Math.max(8, p.radialSegments), round(p.radius, p.tubularSegments), p.arc);
      break;
    case 'CapsuleGeometry':
      out = new THREE.CapsuleGeometry(p.radius, p.length, Math.max(6, p.capSegments), Math.max(16, p.radialSegments));
      break;
    case 'LatheGeometry':
      if (p.segments < 24) out = new THREE.LatheGeometry(p.points, 32, p.phiStart, p.phiLength);
      break;
    case 'IcosahedronGeometry': case 'DodecahedronGeometry': case 'OctahedronGeometry':
      if ((p.detail || 0) < 2) out = new THREE[g.type](p.radius, 2);
      break;
  }
  // The new shape is made from the numbers alone. One that was moved after it was made (geometry.translate) is moved as well; one that was turned, bent or squeezed stays as it was.
  if (out) {
    const as = THREE[g.type].fromJSON(p).attributes.position, by = first.map((v, k) => v - as.getComponent(0, k));
    if (as.count !== at.count || last.some((v, k) => Math.abs(v - as.getComponent(as.count - 1, k) - by[k]) > 1e-4) || !movedOnly(at, as, by)) out = null;
    else if (by.some(v => Math.abs(v) > 1e-5)) out.translate(...by);
  }
  _smoothGeoCache.set(key, out);
  return out;
}
function _smoothModelSkin(root, grow = 0) {
  if (!root) return root;
  root.traverse(o => {
    if (!o.isMesh || !o.geometry || (o.userData && (o.userData.vmHand || o.userData.noSmooth))) return;
    let sm = null;
    try { sm = _smoothGeometry(o.geometry, grow); } catch (e) { sm = null; }
    if (sm) o.geometry = sm;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) if (m && m.flatShading) { m.flatShading = false; m.needsUpdate = true; }
  });
  return root;
}

// ── 🧱 One casting ───────────────────────────────────────────────────────────────────────────────────────────────────
// The stock guns were built part by part, and showed it: a barrel, a gas tube, a receiver and a handguard each their
// own slightly different dark grey, every edge sharp, every join a visible crack, so a rifle read as plastic and metal
// pieces forced together. _fuseModel makes the model read as one object:
//   • every box is rounded and grown by a couple of millimetres, so neighbours overlap instead of touching edge to edge
//     and the blended corners meet in a soft line instead of a gap;
//   • parts that touch AND are the same family of colour (dark with dark, grey with grey, wood with wood) are given one
//     shared material, so there is no tone change at the join to tell the eye where one piece ends;
//   • smooth shading throughout.
// Different families stay different: wood is still wood, a bright sight is still a bright sight.
function _fuseModel(root) {
  if (!root) return root;
  _smoothModelSkin(root, 0.0025);
  root.updateMatrixWorld(true);
  const parts = [];
  root.traverse(o => {
    if (!o.isMesh || !o.geometry || !o.material || Array.isArray(o.material)) return;
    if (o.userData && (o.userData.vmHand || o.userData.noSmooth)) return;
    const m = o.material;
    if (m.isMeshBasicMaterial || m.transparent || !m.color) return;
    if (m.emissive && m.emissive.getHex() !== 0 && (m.emissiveIntensity || 0) > 0) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld), sz = b.getSize(new THREE.Vector3());
    const hsl = { h: 0, s: 0, l: 0 }; m.color.getHSL(hsl);
    const role=m.userData.weaponMaterial || (m.isMeshStandardMaterial ? (m.metalness>.45?'steel':'polymer') : (m.shininess>=65?'steel':'polymer'));
    const finish=role+'|'+(m.userData.finishVariant||'');
    parts.push({ o, b: b.expandByScalar(0.004), vol: sz.x * sz.y * sz.z, hsl, finish });
  });
  const n = parts.length; if (n < 2) return root;
  const parent = parts.map((_, i) => i), find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
  const near = (a, b) => {
    const dh = Math.min(Math.abs(a.h - b.h), 1 - Math.abs(a.h - b.h));
    const neutral = a.s < 0.2 && b.s < 0.2;
    return Math.abs(a.l - b.l) < (neutral ? 0.2 : 0.14) && (neutral || (dh < 0.07 && Math.abs(a.s - b.s) < 0.3));
  };
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (parts[i].finish===parts[j].finish && parts[i].b.intersectsBox(parts[j].b) && near(parts[i].hsl, parts[j].hsl)) parent[find(i)] = find(j);
  }
  const groups = new Map();
  parts.forEach((p, i) => { const r = find(i); (groups.get(r) || groups.set(r, []).get(r)).push(p); });
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const ref = g.reduce((a, b) => (b.vol > a.vol ? b : a));
    for (const p of g) p.o.material = ref.o.material;
  }
  return root;
}

// A dual-wield off hand is a clone taken when the model was BUILT, so it misses every later pass: one fist was rounded and skin-finished and the other a
// sharp block with a different material. Give it the main hand's geometry and material.
function syncOffHand(m) {
  const off = m._offHand; if (!off || m._distinctHands) return;
  const a = [], b = [];
  m.traverse(o => a.push(o)); off.traverse(o => b.push(o));
  if (a.length !== b.length) return;
  for (let i = 0; i < a.length; i++) if (a[i].isMesh && b[i].isMesh && !a[i].userData.vmHand) { b[i].geometry = a[i].geometry; b[i].material = a[i].material; }
}

const SKIN_IDS = SKINS.map(s => s.id);

// 🧟 The dead of Zombie Survival (cast-art.js draws them). Nobody can wear these.
const ZOMBIE_SKIN_IDS = ['zombie', 'zombie_b', 'zombie_c', 'zombie_d'];

// ═══ 🎨 SKINS PEOPLE PAINTED ═══════════════════════════════════════════════════════════════
// The window they are painted in is pixelizer.js, fetched when somebody opens it. Here is what the game does with a painting. There are two kinds:
//   char   the sides of a body, 16 x 16 dots each (PX_CHAR_PARTS), and the colours of the hands and the boots
//   gun    one picture of 16 x 16 that wraps the weapons, on the list beside Gold and Carbon
// They are kept in this browser and join the game's own skins and wraps.
const CUSTOM_SKINS_KEY = 'pvp_custom_skins';
const PX_CHAR_PARTS = [['head.front', 'Head · front'], ['head.back', 'Head · back'], ['head.side', 'Head · side'], ['head.top', 'Head · top'],
  ['torso.front', 'Torso · front'], ['torso.back', 'Torso · back'], ['torso.side', 'Torso · side'], ['armU', 'Arm · upper'],
  ['armF', 'Arm · forearm'], ['leg', 'Leg · thigh'], ['shin', 'Leg · shin']];
let _pxRev = 0;
const _pxHexOk = c => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c), _pxHexOr = (c, or) => _pxHexOk(c) ? c : or;
const _pxNewId = kind => (kind === 'gun' ? 'pxg_' : 'px_') + Math.random().toString(36).slice(2, 10);
// A painting as it should be, whatever was kept or pasted: every dot a colour, a short name, an id of its kind. Null: that is no painting.
function _pxClean(d, kind) {
  const gun = kind === 'gun', from = gun ? d?.px : d?.parts, dots = a => Array.from({ length: 256 }, (_, i) => _pxHexOr(a?.[i], '#808080'));
  if (!from || typeof from !== 'object') return null;
  const about = { id: (gun ? /^pxg_[a-z0-9]+$/ : /^px_[a-z0-9]+$/).test(d.id) ? d.id : _pxNewId(kind), name: typeof d.name === 'string' && d.name.trim().slice(0, 20) || (gun ? 'My Wrap' : 'My Skin') };
  if (gun) return { ...about, px: dots(from), motion: ['left', 'right', 'up', 'down', 'diag'].includes(d.motion) ? d.motion : null };
  return { ...about, parts: Object.fromEntries(PX_CHAR_PARTS.map(([k]) => [k, dots(from[k])])), hand: _pxHexOr(d.hand, '#f0c8a0'), foot: _pxHexOr(d.foot, '#14161a') };
}
function _pxLoad() {
  let kept = null; try { kept = JSON.parse(localStorage.getItem(CUSTOM_SKINS_KEY)); } catch (e) {}
  const all = kind => (Array.isArray(kept?.[kind]) ? kept[kind] : []).map(d => _pxClean(d, kind)).filter(Boolean);
  return { char: all('char'), gun: all('gun') };
}
const _pxPainter = arr => p => { for (let i = 0; i < 256; i++) p(arr[i] || '#808080', i & 15, i >> 4, 1, 1); };
