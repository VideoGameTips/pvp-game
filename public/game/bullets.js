// ── Bullet visuals ─────────────────────────────────────────────────────────
const PAINTBALL_COLORS = [
  0xff2244, 0x00ccff, 0x22ee44, 0xff8800,
  0xff00ee, 0xffee00, 0x00ffcc, 0xaa00ff,
];

// Projectiles that are genuinely objects rather than rounds in flight. These
// keep the old ball; a thrown pickle should not leave a tracer trail.
const SOLID_PROJECTILES = new Set(['pickle', 'spear_throw']);  // paintball gets the paint blob

// Bullets are spawned continuously — a minigun makes a lot of them — so the
// geometry and materials are shared per (colour, size) instead of allocating a
// fresh set for every round. Nothing ever mutates a bullet's material, so
// sharing is safe, and it also means removing a bullet leaks nothing.
// 🔫 A round in flight is drawn as the cartridge it is (brass case, copper nose; a rifle round is long, bottle-necked and
// sharp with a red tip, a pistol round short and blunt) and drags a long thin afterburn behind it: a tapered sheath that goes
// from white-hot at the bullet to orange to nothing, never wider than the bullet itself. Slow motion showed the old
// translucent beads for what they were; a round at 100+ m/s covers metres between two frames, so the trail is what reads.
const _bulletParts = new Map();
function _bulletFor(tint, r, rifle) {
  const key = tint + '|' + r + '|' + (rifle ? 'r' : 'p');
  let p = _bulletParts.get(key);
  if (p) return p;
  const R = Math.min(0.04, Math.max(0.02, r * 0.5));           // the bullet's radius (a little over scale: it has to be seen)
  const Lc = R * (rifle ? 7.2 : 3.2), Lb = R * (rifle ? 6.0 : 2.6);          // case length, bullet (nose) length
  const caseProfile = rifle
    ? [[R*0.95, 0], [R*1.08, 0], [R*1.08, R*0.35], [R*0.95, R*0.4], [R*0.95, Lc*0.78], [R*0.62, Lc*0.93], [R*0.58, Lc]]   // bottle neck
    : [[R*0.92, 0], [R*1.06, 0], [R*1.06, R*0.3], [R*0.92, R*0.36], [R*0.92, Lc]];
  const noseR = rifle ? R*0.58 : R*0.92;
  const nose = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    nose.push([Math.max(0.0005, noseR * (rifle ? Math.pow(1 - t, 0.72) : Math.sqrt(Math.max(0, 1 - t * t * 0.92)))), Lb * t]);
  }
  const lathe = pts => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 10);
  const trailLen = rifle ? 8 : 6;
  const mkTrail = (radius, len, white) => {
    const g = new THREE.CylinderGeometry(radius, 0.003, len, 8, 8, true);
    g.translate(0, -len / 2, 0);                                // the head sits at the origin, the trail runs back from it
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(tint);
    for (let i = 0; i < pos.count; i++) {
      const t = Math.max(0, Math.min(1, 1 + pos.getY(i) / len));  // 0 at the tail, 1 at the bullet
      const k = Math.pow(t, 1.6), hot = Math.max(0, (t - 0.55) / 0.45);
      const m = white ? 1 : 0.9;
      col[i*3]   = Math.min(1, (c.r * (1 - hot) + hot) * k * m + (white ? hot * 0.2 : 0));
      col[i*3+1] = Math.min(1, (c.g * (1 - hot) + hot * 0.96) * k * m + (white ? hot * 0.2 : 0));
      col[i*3+2] = Math.min(1, (c.b * (1 - hot) + hot * 0.85) * k * m + (white ? hot * 0.2 : 0));
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  };
  const trailMat = () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  p = {
    caseGeo: lathe(caseProfile), caseMat: new THREE.MeshLambertMaterial({ color: 0xd9a63e, emissive: 0x6a4a10 }),
    noseGeo: lathe(nose),        noseMat: new THREE.MeshLambertMaterial({ color: 0xb8622e, emissive: 0x4a2208 }),
    tipMat:  new THREE.MeshLambertMaterial({ color: 0xd8301f, emissive: 0x701008 }),
    tipGeo:  new THREE.ConeGeometry(R*0.17, R*1.5, 8),
    outerGeo: mkTrail(R * 0.92, trailLen), coreGeo: mkTrail(R * 0.36, trailLen * 0.55, true),
    outerMat: trailMat(), coreMat: trailMat(),
    Lc, Lb, R,
  };
  _bulletParts.set(key, p);
  return p;
}

// ── 🚀 Projectile kinds ────────────────────────────────────────────────────
// Only guns that fire solid metal rounds get the tracer. A grenade launcher
// should visibly lob a grenade, an RPG should fly a rocket with an exhaust
// plume, a flamethrower should not be spitting rifle tracers. Kind is resolved
// from the weapon's own id first, then its type label, so a new weapon inherits
// something sensible instead of silently defaulting to a bullet.
const PROJECTILE_KIND_BY_ID = {
  rpg:'rocket', bazooka:'rocket',
  grenade_launcher:'grenade', firework_launcher:'grenade', mortar_rifle:'grenade',
  nebula_mortar:'grenade', pinball_launcher:'grenade', shockwave_launcher:'grenade',
  storm_cannon:'grenade', gravity_launcher:'grenade', potato_cannon:'grenade',
  energy_rifle:'energy_beam', gravity_cannon:'gravity_sphere', thorncaster:'thorn', riftmaker:'energy', resonator:'wave', corkscrew:'corkscrew', mosquito:'mosquito',
  crossbow:'bolt', boombow:'bolt', boombow_ab:'bolt', boombow_c1:'bolt', dart_gun:'bolt', harpoon_gun:'bolt',
  slingshot:'stone', air_rifle:'bullet',
  // These five used to share the generic 'solid' ball, so a thrown knife flew
  // as a sphere. Each has its own shape and its own tumble now.
  throwing_knives:'knife', throwing_axes:'axe', boomerang:'boomerang',
  traffic_cone:'cone', cream_pie:'pie',
  flamethrower:'flame', hellfire:'flame', hellfire_burn:'flame', hellfire_pool:'flame',
  freeze_gun:'ice', abs_zero:'ice', frost_blaster:'iceball', cyroclasm_laser:'iceball',
  paintball:'paintball', glassmaker:'blob', gravity_paint:'blob',
  foam_cannon:'blob', sticker_blaster:'blob',
  taser:'spark', arc_rifle:'spark', arc_torrent:'spark', storm_core:'spark',
  railgun:'slug', coilgun:'slug', magnetar:'slug',
  // Twelve weapons used to fall through to the plain metal tracer despite not
  // firing metal. A flare gun is not a rifle; a nail gun fires nails; the
  // Swarm Rifle literally launches drones.
  flare:'flare', signal_pistol:'flare',
  sg8:'pellet', sawed_off:'pellet', boomstick:'pellet', outlaw:'pellet', breach:'pellet',
  nail_gun:'nail', pulse_needle:'nail', flechette:'bolt',
  swarm_rifle:'drone',
  seismic_hammer:'shock',
  event_horizon:'void',
  quantum_repeater:'phase',
  cycler:'energy', laser_pointer:'energy', gatecrasher_beam:'beam',
  storm_bloom_ball:'ball_lightning', storm_bloom_aura:'spark',
  airburst_projector:'grenade',
};
const SPECIAL_PROJECTILE_SPECS = {
  gatecrasher_beam: { id: 'gatecrasher_beam', type: 'Beam', bulletSpeed: 220, bulletColor: 0x88ccff, bulletSize: 0.07, bounce: { maxBounces: 1, speedMult: 1.0 } },
  cyroclasm_laser: { id: 'cyroclasm_laser', type: 'Cryo Launcher', bulletSpeed: 17, maxRange: 60, flightMs: 4600, bulletColor: 0xbdf3ff, bulletSize: 0.72, iceBall: { radius: 8, freeze: 2500, slow: 3400, ground: 6000, near: 4 } },      // (Cryo Dump, cold.js)
  storm_bloom_ball: { id: 'storm_bloom_ball', type: 'Ball Lightning', bulletSpeed: 18, bulletColor: 0x9fe8ff, bulletSize: 0.22, maxRange: 42 },
  storm_bloom_aura: { id: 'storm_bloom_aura', type: 'Static Field', bulletSpeed: 0, bulletColor: 0x9fe8ff, bulletSize: 0.12 },
};
// How fast each kind flies, relative to a metal round. A bullet is supersonic;
// a lobbed grenade, a rocket building thrust and a gout of flame are not, and
// they should be readable in the air rather than teleporting to the target.
// Applied on top of the weapon's own bulletSpeed, so the per-weapon tuning
// underneath still counts.
const PROJECTILE_SPEED_SCALE = {
  bullet: 1.00,   // reference
  pellet: 0.95,   // buckshot — nearly a bullet's speed, bleeds off a hair faster
  slug:   1.00,   // railgun/coilgun — the fastest things in the game already
  energy: 0.80,
  spark:  0.80,
  ice:    0.70,
  paintball: 0.85, // a marker shell is slower than a rifle round, but not by much
  bolt:   0.98,   // arrows and bolts fly nearly flat
  blob:   0.55,
  solid:  0.55,   // thrown objects
  stone:  0.55,
  flame:  0.50,
  rocket: 0.50,   // visibly climbs away from the muzzle
  grenade:0.50,   // lobbed, not shot
  nail:   0.92,   // short and heavy — quick, but no rifle round
  phase:  0.95,
  drone:  0.62,   // it flies itself there, it does not get thrown
  void:   0.58,
  shock:  0.55,   // a wave through the ground
  flare:  0.45,   // you are meant to watch it arc
  iceball: 1 / BULLET_SPEED_MULTIPLIER,      // (its bulletSpeed is what it is, in metres a second)
};
// Kinds that detonate on impact rather than simply hitting.
const EXPLOSIVE_KINDS = new Set(['rocket', 'grenade', 'iceball']);
// Some kinds were specified relative to A BULLET rather than to their own
// bulletSpeed — "arrows fly at 0.98x" means 0.98x of a rifle round, not 0.98x of
// whatever the crossbow happened to be tuned to (68, which would have left the
// arrow at less than half a bullet's speed). For these, the weapon's own
// bulletSpeed is replaced by a fraction of the bullet baseline.
const BULLET_REF_SPEED = 155;   // mean bulletSpeed across the metal-round weapons
const BULLET_RELATIVE_KINDS = { bolt: 0.98, paintball: 0.90 };
// Final muzzle speed for a projectile, before the global multiplier.
function projectileBaseSpeed(weaponId, weapon, declaredSpeed) {
  if (weaponId === 'rad_pulse') return 140;
  if (weaponId === 'harpoon_gun') return declaredSpeed || weapon?.bulletSpeed || 220;
  const kind = projectileKind(weaponId, weapon);
  const rel = BULLET_RELATIVE_KINDS[kind];
  if (rel != null) return BULLET_REF_SPEED * rel;
  return (declaredSpeed || 120) * (PROJECTILE_SPEED_SCALE[kind] ?? 1);
}
// 🏹 A hold-to-draw bow's arrow by its id: '_ab' is a full draw, '_c1' a half, anything else a quick one.
function drawSpeedScale(weaponId, spec) {
  const s = spec?.holdDraw?.speed;
  return !s ? 1 : s[String(weaponId).endsWith('_ab') ? 2 : String(weaponId).endsWith('_c1') ? 1 : 0];
}
// How far a falling projectile has sunk by the time it has gone `dist` metres (bots aim that much over you).
function arrowDrop(weaponId, dist) {
  const spec = projectileWeaponSpec(weaponId);
  const v = projectileBaseSpeed(weaponId, spec, spec.bulletSpeed) * BULLET_SPEED_MULTIPLIER * (spec.bulletSpeedMult || 1) * drawSpeedScale(weaponId, spec);
  const t = dist / v;
  return 0.5 * BULLET_GRAVITY * (spec.arcGravity ?? 1) * t * t;
}
function projectileWeaponSpec(weaponId) {
  if (!weaponId) return null;
  return SPECIAL_PROJECTILE_SPECS[weaponId]
      || WEAPONS.find(w => w.id === weaponId)
      || WEAPONS.find(w => weaponId === `${w.id}_ab` || weaponId === `${w.id}_c1` || weaponId === `${w.id}_splash`)
      || null;
}
function projectileKind(weaponId, weapon) {
  weapon = weapon || projectileWeaponSpec(weaponId);
  if (SOLID_PROJECTILES.has(weaponId)) return 'solid';
  const k = PROJECTILE_KIND_BY_ID[weaponId];
  if (k) return k;
  const t = (weapon && weapon.type) || '';
  if (/Rocket/i.test(t))                                            return 'rocket';
  if (/Explosive|Indirect|Mortar|Launcher/i.test(t))                return 'grenade';
  if (/Beam|Energy|Plasma|Lightning|Refract|Painter|Light|Void|Spatial/i.test(t)) return 'energy';
  if (/Cryo/i.test(t))                                              return 'ice';
  if (/Projectile/i.test(t))                                        return 'bolt';
  if (/Paint/i.test(t))                                             return 'blob';
  if (/Thrown/i.test(t))                                            return 'solid';
  return 'bullet';                                                  // metal rounds
}

// Geometry and materials are shared per (kind, colour, size). Projectiles are
// created constantly — a minigun makes a lot of them — and nothing ever mutates
// a projectile's material, so sharing is safe and removing one leaks nothing.
const _projParts = new Map();
function _projCache(key, build) {
  let v = _projParts.get(key);
  if (!v) { v = build(); _projParts.set(key, v); }
  return v;
}
const _glow = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.6,
  blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });

// 🌀 The Corkscrew's flight. The round's `dir` stays the line through the crosshair; where it IS is that line plus a circle round it, which turns once every `pitch` metres and opens
// over the first `ramp`. It depends only on how far it has gone, so every shot flies the same path whatever the frame rate.
const _CORK_UP = new THREE.Vector3(0, 1, 0), _CORK_OLD = new THREE.Vector3(), _CORK_T = new THREE.Vector3();
function _corkOffset(C, s) { const r = C.radius * Math.min(1, s / C.ramp), a = s / C.pitch * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }   // [right of the line, above it]
function _corkStep(b, dt) {
  if (!b._o) {
    b._o = b.mesh.position.clone(); b._s = 0; b._axis = b.dir.clone().normalize();
    b._u = new THREE.Vector3().crossVectors(b._axis, _CORK_UP); if (b._u.lengthSq() < 1e-6) b._u.set(1, 0, 0); b._u.normalize();
    b._v = new THREE.Vector3().crossVectors(b._u, b._axis).normalize();
  }
  _CORK_OLD.copy(b.mesh.position);
  b._s += b.speed * dt;
  const [x, y] = _corkOffset(b._cork, b._s);
  b.mesh.position.copy(b._o).addScaledVector(b._axis, b._s).addScaledVector(b._u, x).addScaledVector(b._v, y);
  _CORK_T.copy(b.mesh.position).sub(_CORK_OLD);
  if (b.mesh._alignToDir && _CORK_T.lengthSq() > 1e-8) b.mesh.quaternion.setFromUnitVectors(_CORK_UP, _CORK_T.normalize());
}
// near: it thins out in front of your own eyes (a bolt that flies past them was one flat pane across the screen)
function _energyGlow(color, opacity, { soft = 2, near = false } = {}) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  // Fade the silhouette into a soft corona without a full-screen bloom pass.
  m.onBeforeCompile = shader => {
    const varyings = 'varying vec3 vEnergyNormal; varying vec3 vEnergyView;\n';
    shader.vertexShader = varyings + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvEnergyNormal = normalMatrix * normal; vEnergyView = -(modelViewMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = varyings + shader.fragmentShader.replace('#include <alphamap_fragment>',
      '#include <alphamap_fragment>\ndiffuseColor.a *= pow(abs(dot(normalize(vEnergyNormal), normalize(vEnergyView))), ' + soft.toFixed(2) + ')' + (near ? ' * smoothstep(1.0, 4.5, length(vEnergyView));' : ';'));
  };
  m.customProgramCacheKey = () => 'energy-soft-corona' + soft + near;
  return m;
}
// ── 🍩 Donut trail ─────────────────────────────────────────────────────────
// The glow streak behind a donut round lies along the flight path, which is
// exactly the line you are looking down when you fire it -- so from behind the
// gun it collapsed to a dot. A trail you can see from behind has to be left in
// the WORLD: soft glowing puffs dropped along the path that fade where they
// were left, so the round paints a line you can watch it draw.
let _glowPuffTex = null;
function _getGlowPuffTex() {
  if (_glowPuffTex) return _glowPuffTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (_glowPuffTex = new THREE.CanvasTexture(c));
}
const _bulletPrevTrail = new THREE.Vector3(), _bulletHead = new THREE.Vector3(), _bulletChest = new THREE.Vector3();
const _apexTrails = [];
const _apexTrailUp = new THREE.Vector3(0,1,0), _apexTrailDelta = new THREE.Vector3();
let _apexTrailTube;
function _buildApexTrailSegment() {
  _apexTrailTube ||= new THREE.CylinderGeometry(1,1,1,8);
  const dark=new THREE.Mesh(_apexTrailTube,new THREE.MeshBasicMaterial({
    color:0x010102,transparent:true,depthWrite:false,toneMapped:false,
  }));
  const geo=new THREE.BufferGeometry(), pos=[], colors=[];
  for(let i=0;i<14;i++){
    const angle=i*2.399963, radius=.64*Math.sqrt((i%5+1)/5), hot=i%4===0;
    pos.push(Math.cos(angle)*radius,(i+.5)/14-.5,Math.sin(angle)*radius);
    colors.push(1,hot?.22:.014,hot?.28:.046);
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const sparks=new THREE.Points(geo,new THREE.PointsMaterial({
    size:.17,map:_getGlowPuffTex(),vertexColors:true,transparent:true,toneMapped:false,
    blending:THREE.AdditiveBlending,depthWrite:false,
  }));
  const group=new THREE.Group();dark.renderOrder=3;sparks.renderOrder=4;group.add(dark,sparks);
  return {group,dark,sparks,age:1,epoch:-1};
}
function _emitApexTrail(from,to) {
  const delta=_apexTrailDelta.subVectors(to,from), length=delta.length();
  if(length<.015||length>80)return;
  const life=.25;
  let trail=_apexTrails.find(t=>!t.group.visible);
  if(!trail){
    if(_apexTrails.length>=128)trail=_apexTrails.reduce((a,b)=>a.age>b.age?a:b);
    else{trail=_buildApexTrailSegment();_apexTrails.push(trail);}
  }
  if(!trail.group.parent)scene.add(trail.group);
  const {group,dark,sparks}=trail;
  trail.age=0;trail.epoch=matchEpoch;group.visible=true;
  group.position.copy(from).lerp(to,.5);
  group.quaternion.setFromUnitVectors(_apexTrailUp,delta.divideScalar(length));
  group.scale.set(.095,length,.095);
  dark.material.opacity=.97;sparks.material.opacity=1;
  sparks.rotation.y=length*2;
  trail.life=life;
}
function _updateApexTrails(dt) {
  for(const t of _apexTrails){
    if(!t.group.visible)continue;
    t.age+=dt;
    const left=1-t.age/t.life;
    if(left<=0||t.epoch!==matchEpoch){t.group.visible=false;continue;}
    t.dark.material.opacity=.97*left;
    t.sparks.material.opacity=Math.min(1,left*1.5);
    t.sparks.rotation.y+=dt*12;
  }
}
const _trailWay = new THREE.Vector3(), _TRAIL_Z = new THREE.Vector3(0, 0, 1);
function _emitDonutTrail(tint, r, from, to) {                // a gold line with a white-hot middle, left in the air where the round went
  const length = _trailWay.subVectors(to, from).length(); if (length < .001 || length > 80) return;
  const w = Math.max(.0024, Math.min(.024, r * .17)), at = from.clone().lerp(to, .5), turn = new THREE.Quaternion().setFromUnitVectors(_TRAIL_Z, _trailWay.divideScalar(length));
  PVP_SPECKS.add('chip', { at, turn, size: [w, w, length], color: 0xffce54, alpha: .92, life: .28 });
  PVP_SPECKS.add('chip', { at, turn, size: [w * .46, w * .46, length], color: 0xffffff, life: .28, glow: true });
}
function _emitBloodTrail(tint, r, from, to) {                // soft glowing puffs along the way
  const dist = from.distanceTo(to); if (dist < .001) return;
  for (let i = 1, n = Math.min(18, Math.floor(dist / Math.max(.10, r * 1.65)) + 1); i <= n; i++) PVP_SPECKS.add('puff', { at: _trailWay.lerpVectors(from, to, i / n), size: r * (i % 2 ? 1.6 : 1.25), color: tint || 0xff1a12, life: .34, grow: .45, glow: true });
}

// ── 🍩 Afterimage trails ────────────────────────────────────────────────────
// Moving with a donut gun in your hands leaves a sharp golden trail
// behind you; swinging the Ring King draws its blade through the air. Both
// reuse the bullet trail's tapered world-space segments (_emitDonutTrail), so they are
// visible from any angle and fade where they were left. Only YOUR held gear
// can do this: other players' skins are never sent over the wire.
const _dmTmp = new THREE.Vector3();
const _dmMeleePrev = [new THREE.Vector3(), new THREE.Vector3()];
const _DM_BLADE_PTS = [new THREE.Vector3(0, 0.036, -0.22), new THREE.Vector3(0, 0.036, -0.38)];
let _dmMeleeHave = false;
function _donutGunHeld() {
  if (activeSlot !== 'primary' && activeSlot !== 'secondary') return false;
  const w = WEAPONS[currentWeaponIdx], m = weaponModels[currentWeaponIdx];
  const sk = w && _activeModelSkin[w.id];
  return !!(sk && sk.rarity === 'donut' && m && m.visible);
}
function _donutMeleeHeld() {
  if (activeSlot !== 'melee' || selectedMeleeIdx == null || selectedMeleeIdx < 0) return null;
  const base = MELEE_ITEMS[selectedMeleeIdx], m = meleeModels[selectedMeleeIdx];
  const want = base && equippedMeleeModelSkins[base.id];
  const sk = want && MELEE_MODEL_SKINS.find(s => s.id === want && s.melee === base.id);
  return (sk && sk.rarity === 'donut' && sk._model === m && m.visible) ? m : null;
}
// The trail is the WEAPON's: it is laid down from the doughnut ring and the muzzle of the gun in your hands, wherever
// they go -- walking, whipping the view round, the recoil, a reload -- not from a spot behind the player. (It used to
// drop puffs half a metre behind your hip, which is where YOU had been, and said nothing about the gun.)
const _dmGunPrev = [new THREE.Vector3(), new THREE.Vector3()], _dmGunNow = new THREE.Vector3();
let _dmGunHave = false, _dmGunModel = null;
function _donutGunAnchors(m) {
  if (!m._dmAnchors) {
    let ring = null;
    m.traverse(o => { if (!ring && o.userData && o.userData.donutMain) ring = o; });
    m._dmAnchors = [ring, m._flash].filter(Boolean);
  }
  return m._dmAnchors;
}
function updateDonutMotionTrails(dt) {
  if (dt > 0 && _donutGunHeld()) {
    const m = weaponModels[currentWeaponIdx], anchors = _donutGunAnchors(m);
    camera.updateMatrixWorld();
    m.updateMatrixWorld(true);
    if (_dmGunModel !== m) { _dmGunModel = m; _dmGunHave = false; }
    for (let i = 0; i < anchors.length; i++) {
      anchors[i].getWorldPosition(_dmGunNow);
      if (_dmGunHave) {
        const d = _dmGunNow.distanceTo(_dmGunPrev[i]);
        if (d > 0.012 && d < 3) _emitDonutTrail(i ? 0xffb070 : 0xff4fa8, i ? 0.026 : 0.036, _dmGunPrev[i], _dmGunNow);   // a respawn teleport is not a trail
      }
      _dmGunPrev[i].copy(_dmGunNow);
    }
    _dmGunHave = true;
  } else _dmGunHave = false;

  const mm = meleeSwingT < 1 ? _donutMeleeHeld() : null;
  if (mm) {
    mm.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) {
      _dmTmp.copy(_DM_BLADE_PTS[i]); mm.localToWorld(_dmTmp);
      if (_dmMeleeHave) _emitDonutTrail(i ? 0xffb3dc : 0xff78bd, 0.028, _dmMeleePrev[i], _dmTmp);
      _dmMeleePrev[i].copy(_dmTmp);
    }
    _dmMeleeHave = true;
  } else _dmMeleeHave = false;
}

const SPEAR_LENGTH = 2.0;                        // (its look, and the trident's: SHOT_LOOKS)
// 🔱 Spears that have landed. A spear that lands STAYS, and it is solid: a row of short boxes down the shaft in wallColliders, so
// players (and bots) walk into it instead of through it. Bullets stop on it too, as on any collider. Five per thrower at a time (a
// sixth landing takes that thrower's oldest out). They go with the map (activateMap) and with the match (leaving it).
const SPEAR_BOX_HALF = 0.12;                     // each box is a cube this far out from its centre; the player's own radius comes on top
const SPEAR_BOX_STEP = 0.24;                      // = the cube's width, so the row has no gaps
const SPEAR_BLOCK_FROM = 0.75;                    // nothing lower than this above the floor: that would be a kerb to step up on, not a thing in the way
function removePlantedSpear(s) {
  scene.remove(s.mesh);
  for (const box of s.boxes) { const i = wallColliders.indexOf(box); if (i >= 0) wallColliders.splice(i, 1); }
  const i = plantedSpears.indexOf(s); if (i >= 0) plantedSpears.splice(i, 1);
}
function clearPlantedSpears(ownerId = null) {
  for (let i = plantedSpears.length - 1; i >= 0; i--) if (ownerId == null || plantedSpears[i].ownerId === ownerId) removePlantedSpear(plantedSpears[i]);
}
// `tip` is where the point ended up (already sunk into whatever took it), `dir` the way it points, `floorY` the floor under it.
function plantSpear(id, ownerId, tip, dir, floorY = 0, trident = false) {
  if (plantedSpears.some(s => s.id === id)) return;
  const d = dir.clone().normalize();
  const mesh = _shotLook(trident ? 'trident' : 'spear');
  mesh._alignToDir = false;
  mesh.position.copy(tip);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  scene.add(mesh);
  const boxes = [], H = SPEAR_BOX_HALF;
  for (let k = 0; ; k++) {
    const back = 0.22 + SPEAR_BOX_STEP * (k + 0.5);              // the first 0.22 m is in the wall or the floor
    if (back > SPEAR_LENGTH) break;
    const c = tip.clone().addScaledVector(d, -back);
    const box = new THREE.Box3(new THREE.Vector3(c.x - H, c.y - H, c.z - H), new THREE.Vector3(c.x + H, c.y + H, c.z + H));
    if (box.max.y < floorY + SPEAR_BLOCK_FROM) continue;
    boxes.push(box); wallColliders.push(box);
  }
  plantedSpears.push({ id, ownerId, mesh, boxes });
  const mine = plantedSpears.filter(p => p.ownerId === ownerId);
  if (mine.length > SPEAR_THROWS) removePlantedSpear(mine[0]);
  if (plantedSpears.length > 60) removePlantedSpear(plantedSpears[0]);
  playSoundEvent('melee_heavy', { position: tip, volume: 0.8, pitch: 0.55, minGap: 0 });
}
// Where your own thrown spear ended. `hit` is the point it struck and `normal` the face (up for the floor), or null when it went into
// somebody: it drops and stands at their feet. A wall takes it as it flew (point in, shaft out). The floor takes it leaning back
// toward you, never flatter than 60 degrees: a spear lying down is stepped over, one standing in the ground is in the way.
function landThrownSpear(b, hit, normal) {
  const dir = b.dir.clone().normalize();
  const tip = hit.clone();
  let floorY = 0;
  if (!normal || normal.y > 0.5) {
    const flat = Math.hypot(dir.x, dir.z), down = Math.max(-dir.y, 0.866), run = Math.sqrt(Math.max(0, 1 - down * down));
    if (flat > 1e-4) dir.set(dir.x / flat * run, -down, dir.z / flat * run); else dir.set(0, -1, 0);
    floorY = tip.y;
  }
  tip.addScaledVector(dir, 0.22);
  plantSpear(b.id, myId, tip, dir, floorY, !!b.trident);
  socket.emit('spearPlant', { id: b.id, x: tip.x, y: tip.y, z: tip.z, dx: dir.x, dy: dir.y, dz: dir.z, floorY, trident: !!b.trident });
}
socket.on('spearPlant', d => {
  if (!gameStarted || !d || d.ownerId === myId) return;
  const v = [d.x, d.y, d.z, d.dx, d.dy, d.dz, d.floorY];
  if (!v.every(Number.isFinite) || typeof d.id !== 'string') return;
  plantSpear(d.id, d.ownerId, new THREE.Vector3(d.x, d.y, d.z), new THREE.Vector3(d.dx, d.dy, d.dz), d.floorY, d.trident === true);
});

// ── 🎯 Skin shots ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// A gun skin changes what the gun SHOOTS, as well as what it looks like (Andy: "each skin should also affect the projectile: the Glaze Launcher
// should launch doughnuts instead of grenades, the explosion should look different and have the same effect"). The round is built from the skin:
// `shot` is a shape and two colours (see SKIN_SHAPES), `boom` a burst for the explosive guns (see BOOM_THEMES). It is the LOOK and nothing else:
// the speed, the hit size, the damage and the splash radius all still come from the weapon, so no skin is a balance change in a costume. A skin
// with nothing written for it still gets a round tinted from its own swatch, and an explosive one a burst in the same colour; the realistic ones
// get the tracer of their cartridge and keep the ordinary fire. Everybody sees it: the shot carries the skin's id (see the socket.emit wrapper).
const { SKIN_SHAPES, SHOT_LOOKS } = (() => {
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d), Cy = (r1, r2, h, n = 12) => new THREE.CylinderGeometry(r1, r2, h, n), Sp = (r) => new THREE.SphereGeometry(r, 10, 8);
  const L = (c) => new THREE.MeshPhongMaterial({ color: c, shininess: 70, specular: 0xffffff }), K = (c) => new THREE.MeshBasicMaterial({ color: c });
  const T = (c, o = 0.75) => new THREE.MeshPhongMaterial({ color: c, shininess: 150, specular: 0xffffff, transparent: true, opacity: o });
  const part = (geo, mat, pos, rot, scale) => ({ geo, mat, pos, rot, scale });
  const SKIN_SHAPES = {
    ball:   (a, b, R) => ({ parts: [part(Sp(R), L(a)), part(Sp(R * 0.4), K(b), [R * 0.35, R * 0.35, R * 0.45])] }),
    cube:   (a, b, R) => ({ parts: [part(B(R * 1.5, R * 1.5, R * 1.5), L(a)), part(B(R * 0.8, R * 0.8, R * 0.8), K(b), [0, R * 0.9, 0])], spin: { x: 9, y: 7, z: 0 } }),
    disc:   (a, b, R) => ({ parts: [part(Cy(R * 1.7, R * 1.7, R * 0.35, 18), L(a)), part(Cy(R * 1.1, R * 1.1, R * 0.42, 14), L(b))], spin: { x: 0, y: 12, z: 0 } }),
    can:    (a, b, R) => ({ parts: [part(Cy(R * 0.85, R * 0.85, R * 2.6, 14), L(a)), part(Cy(R * 0.92, R * 0.92, R * 0.22, 14), L(b), [0, R * 1.3, 0]), part(Cy(R * 0.92, R * 0.92, R * 0.22, 14), L(b), [0, -R * 1.3, 0])], spin: { x: 0, y: 8, z: 0 } }),
    slice:  (a, b, R) => ({ parts: [part(Cy(R * 1.9, R * 1.9, R * 0.45, 3), L(a)), part(Cy(R * 2.05, R * 2.05, R * 0.3, 3), L(b), [0, -R * 0.3, 0]),
                                   ...[[0.5, 0.4], [-0.6, 0.1], [0.1, -0.6]].map(([x, z]) => part(Cy(R * 0.42, R * 0.42, R * 0.1, 10), L(0xb32020), [x * R, R * 0.26, z * R]))], spin: { x: 0, y: 9, z: 0 } }),
    banana: (a, b, R) => ({ parts: [[-1.5, 0.30, 0.38], [-0.5, 0.06, 0.13], [0.5, 0.06, -0.13], [1.5, 0.30, -0.38]].map(([y, z, rx], i) => part(B(R * 0.85, R * 1.1, R * 0.8), L(a), [0, y * R, z * R], [rx, 0, 0])).concat(
                                   [part(B(R * 0.5, R * 0.4, R * 0.5), L(b), [0, -2.2 * R, 0.55 * R]), part(B(R * 0.42, R * 0.4, R * 0.42), L(b), [0, 2.2 * R, 0.55 * R])]), spin: { x: 0, y: 6, z: 0 } }),
    staple: (a, b, R) => ({ parts: [part(B(R * 2.4, R * 0.3, R * 0.3), L(a), [0, -R, 0]), part(B(R * 0.3, R * 1.6, R * 0.3), L(a), [R * 1.05, -R * 0.2, 0]), part(B(R * 0.3, R * 1.6, R * 0.3), L(a), [-R * 1.05, -R * 0.2, 0])] }),
    dart:   (a, b, R) => ({ parts: [part(Cy(R * 0.4, R * 0.4, R * 3.2, 10), L(a)), part(Sp(R * 0.6), L(b), [0, R * 1.8, 0]), part(Cy(R * 0.55, R * 0.55, R * 0.3, 10), L(b), [0, -R * 1.5, 0])] }),
    note:   (a, b, R) => ({ parts: [part(Sp(R * 0.8), L(a), [0, -R * 0.9, 0], null, [1.2, 0.9, 0.9]), part(B(R * 0.2, R * 2.2, R * 0.2), L(a), [R * 0.8, R * 0.3, 0]), part(B(R * 0.8, R * 0.28, R * 0.14), L(b), [R * 1.1, R * 1.3, 0], [0, 0, -0.5])], spin: { x: 0, y: 6, z: 0 } }),
    gear:   (a, b, R) => ({ parts: [part(Cy(R * 1.4, R * 1.4, R * 0.5, 14), L(a)), part(Cy(R * 0.5, R * 0.5, R * 0.56, 10), K(0x1a1a1a)),
                                   ...Array.from({ length: 8 }, (_, i) => { const t = i / 8 * Math.PI * 2; return part(B(R * 0.5, R * 0.5, R * 0.5), L(b), [Math.cos(t) * R * 1.55, 0, Math.sin(t) * R * 1.55], [0, -t, 0]); })], spin: { x: 0, y: 7, z: 0 } }),
    star:   (a, b, R) => ({ parts: [0, 1, 2].map(k => part(B(R * 3.2, R * 0.5, R * 0.5), L(a), null, [0, k * Math.PI / 3, 0])).concat([part(Sp(R * 0.6), K(b))]), spin: { x: 0, y: 10, z: 0 } }),
    brick:  (a, b, R) => ({ parts: [part(B(R * 2.2, R * 1.2, R * 1.2), L(a)), part(Cy(R * 0.4, R * 0.4, R * 0.35, 10), L(b), [R * 0.55, R * 0.75, 0], [0, 0, 0]), part(Cy(R * 0.4, R * 0.4, R * 0.35, 10), L(b), [-R * 0.55, R * 0.75, 0], [0, 0, 0])], spin: { x: 8, y: 0, z: 0 } }),
    plane:  (a, b, R) => ({ parts: [part(new THREE.ConeGeometry(R * 1.2, R * 3.6, 3), L(a), null, null, [1, 1, 0.3]), part(B(R * 0.1, R * 3.0, R * 0.5), L(b), [0, -R * 0.1, R * 0.1])] }),
    drop:   (a, b, R) => ({ parts: [part(Sp(R * 0.9), T(a, 0.8), null, null, [1, 1.5, 1]), part(Sp(R * 0.3), K(b), [R * 0.3, R * 0.4, R * 0.4])], wake: a }),
    cork:   (a, b, R) => ({ parts: [part(Cy(R * 0.7, R * 0.8, R * 1.5, 12), L(a)), part(Cy(R * 0.86, R * 0.86, R * 0.6, 12), L(b), [0, R * 0.9, 0])], spin: { x: 0, y: 8, z: 0 } }),
    needle: (a, b, R) => ({ parts: [part(Cy(R * 0.18, R * 0.18, R * 4.2, 8), L(a)), part(Cy(R * 0.06, R * 0.06, R * 3.0, 6), K(b), [0, -R * 3.0, 0])] }),
    leaf:   (a, b, R) => ({ parts: [part(Sp(R), L(a), null, null, [1.6, 0.25, 0.9]), part(B(R * 2.4, R * 0.08, R * 0.12), L(b))], spin: { x: 0, y: 10, z: 0 } }),
    garden_thorn: (a,b,R) => ({ parts:[part(new THREE.ConeGeometry(R*.61,R*5.9,5),L(a)),
      part(new THREE.ConeGeometry(R*.43,R*2.2,5),L(b),[0,R*1.68,0]),
      part(new THREE.ConeGeometry(R*.39,R*1.25,5),L(a),[R*.48,-R*.97,0],[0,0,-.91])],wake:b,wakeLen:6 }),
    shard:  (a, b, R) => ({ parts: [part(new THREE.OctahedronGeometry(R * 1.2), L(a), null, null, [1, 1.9, 1])], wake: b, spin: { x: 0, y: 8, z: 0 } }),
    orb:    (a, b, R) => ({ parts: [part(Sp(R * 0.8), K(a)), part(Sp(R * 1.5), new THREE.MeshBasicMaterial({ color: b, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }))] }),
    bolt:   (a, b, R) => ({ parts: [part(Cy(R * 0.22, R * 0.22, R * 4.6, 8), K(a)), part(Cy(R * 0.1, R * 0.1, R * 4.7, 6), K(0xffffff))], wake: b }),
    bill:   (a, b, R) => ({ parts: [part(B(R * 2.6, R * 0.10, R * 1.2), L(a)), part(B(R * 2.0, R * 0.13, R * 0.8), L(b)), part(Cy(R * 0.30, R * 0.30, R * 0.16, 12), L(a))], spin: { x: 5, y: 13, z: 0 } }),
    hackbullet: (a, b, R) => ({ parts: [part(Cy(R * 0.26, R * 0.26, R * 1.3, 8), L(0x0a0a0a)), part(new THREE.ConeGeometry(R * 0.26, R * 0.7, 8), L(0x0a0a0a), [0, R * 1.0, 0]), part(Cy(R * 0.3, R * 0.3, R * 0.22, 8), K(b), [0, -R * 0.55, 0])], wake: b, wakeLen: 16 }),
    goldbullet: (a, b, R) => ({ parts: [part(Cy(R * 0.3, R * 0.3, R * 1.4, 10), K(a)), part(new THREE.ConeGeometry(R * 0.3, R * 0.8, 10), K(b), [0, R * 1.1, 0]), part(Cy(R * 0.36, R * 0.36, R * 0.2, 10), K(b), [0, -R * 0.6, 0])], wake: a, wakeLen: 12, spin: { x: 0, y: 6, z: 0 } }),
    voidbolt: (a, b, R) => ({ parts: [part(Cy(R * 0.16, R * 0.16, R * 1.5, 8), K(b)), part(new THREE.ConeGeometry(R * 0.16, R * 0.7, 8), K(b), [0, R * 1.1, 0]), part(Sp(R * 0.5), new THREE.MeshBasicMaterial({ color: b, transparent: true, opacity: 0.30, blending: THREE.AdditiveBlending, depthWrite: false }))], wakeDark: true, wakeLen: 30 }),
    tentacle: (a, b, R) => {                                                    // a wavy tentacle tip, suckers down the side, the point leading, turning as it flies
      const parts = [];
      for (let i = 0; i < 6; i++) {
        const r = R * (0.55 - i * 0.07), y = R * 1.2 - R * 0.9 * i, x = Math.sin(i * 1.25) * R * 0.28;
        parts.push(part(Cy(r * 0.8, r, R * 1.0, 8), L(a), [x, y, 0]));
        if (i % 2 === 0) parts.push(part(Sp(r * 0.45), L(b), [x + r * 0.9, y, 0]));
      }
      parts.push(part(new THREE.ConeGeometry(R * 0.5, R * 1.4, 8), L(a), [0, R * 2.0, 0]));
      return { parts, spin: { x: 0, y: 8, z: 0 } };
    },
    gravarrow: (a, b, R) => {                                                   // a dark arrow in a nest of distorted violet rings, turning as it flies
      const parts = [part(Cy(R * 0.22, R * 0.22, R * 3.6, 6), L(0x0c0c12)), part(new THREE.ConeGeometry(R * 0.4, R * 1.1, 6), L(0x2a1c44), [0, R * 2.2, 0])];
      [-0.9, 0.2, 1.3].forEach((y, i) => parts.push(part(new THREE.TorusGeometry(R * (0.9 + i * 0.35), R * 0.07, 4, 14), new THREE.MeshBasicMaterial({ color: i === 1 ? 0xd05aff : b, transparent: true, opacity: 0.85 }), [0, R * y, 0], [Math.PI / 2 + (i - 1) * 0.35, 0, i * 0.5])));
      return { parts, wake: b, wakeLen: 10, spin: { x: 0, y: 6, z: 0 } };
    },
    tooth: (a, b, R) => ({ parts: [part(new THREE.ConeGeometry(R * 0.55, R * 2.8, 5), L(a), [0, R * 0.9, 0]), part(Sp(R * 0.55), K(b), [0, -R * 0.7, 0], null, [1, 1.4, 1])], wake: b, wakeLen: 8, spin: { x: 0, y: 12, z: 0 } }),   // a spectral fang, point first, with a glow at its root
    card: (a, b, R) => {                                                        // a razor-edged playing card: dark steel, a silver border, a glowing red diamond; it spins about its line of flight
      const w = R * 2.6, h = R * 3.6, t = R * 0.10;
      const parts = [part(B(w, h, t), L(0x15151c))];
      for (const sx of [-1, 1]) parts.push(part(B(R * 0.14, h, t * 1.4), L(0xc4cad4), [sx * (w / 2 - R * 0.07), 0, 0]));
      for (const sy of [-1, 1]) parts.push(part(B(w, R * 0.14, t * 1.4), L(0xc4cad4), [0, sy * (h / 2 - R * 0.07), 0]));
      parts.push(part(B(R * 0.9, R * 0.9, t * 1.6), K(b), [0, 0, 0], [0, 0, Math.PI / 4]));
      return { parts, wake: b, wakeLen: 6, spin: { x: 0, y: 26, z: 0 } };
    },
    pixeltrail: (a, b, R) => {                                                  // a neon block with a tail of smaller and smaller blocks, strewn a little, on a glowing streak
      const parts = [part(B(R * 1.3, R * 1.3, R * 1.3), K(a)), part(B(R * 0.6, R * 0.6, R * 0.6), K(0xffffff))];
      for (let i = 0; i < 8; i++) {
        const sz = R * (1.0 - i * 0.09);
        parts.push(part(B(sz, sz, sz), K(i % 2 ? b : a), [((i * 37) % 5 - 2) * R * 0.3, -R * (1.7 + i * 1.5), ((i * 53) % 5 - 2) * R * 0.3]));
      }
      return { parts, wake: b, wakeLen: 14 };
    },
    hackball: (a, b, R) => ({ parts: [part(Sp(R), L(0x0a0a0a)), part(new THREE.TorusGeometry(R * 1.08, R * 0.13, 5, 14), K(b), null, [Math.PI / 2, 0, 0])], wake: b, wakeLen: 7 }),
    carrot: (a, b, R) => ({ parts: [part(new THREE.ConeGeometry(R * 1.0, R * 4, 10), L(a), [0, R * 0.2, 0]), part(new THREE.ConeGeometry(R * 0.3, R * 1.1, 6), L(b), [R * 0.3, -R * 2.2, 0], [0, 0, 0.3]), part(new THREE.ConeGeometry(R * 0.3, R * 1.1, 6), L(b), [-R * 0.3, -R * 2.2, 0], [0, 0, -0.3])] }),
    slipper: (a,b,R)=>({parts:[part(Sp(R),L(b),[0,0,0],null,[.67,.14,1.65]),
      part(Sp(R),L(0xefe3cb),[0,R*.115,0],null,[.63,.07,1.57]),
      part(new THREE.TorusGeometry(R*.55,R*.16,5,12,Math.PI),L(a),[0,R*.11,-R*.64]),
      part(B(R*1.05,R*.13,R*.64),L(a),[0,R*.60,-R*.63])],spin:{x:3,y:5,z:1}}),
    googly_potato: (a,b,R)=>({parts:[part(Sp(R),L(a),null,null,[.82,.78,1.21]),
      ...[-1,1].flatMap(s=>[part(Sp(R*.21),L(b),[s*R*.23,R*.22,R*.90]),part(Sp(R*.088),K(0x19191a),[s*R*.23,R*.18,R*1.08])])],spin:{x:1,y:4,z:2}}),
  };
  // The guns' own rounds, by kind (projectileKind): [the colour if the gun names none, what it is made of, no smaller than]. Everything is in the round's own
  // size, +Y is the way it flies and its tip is near the middle; `level` keeps it from turning to where it is going.
  const PI = Math.PI, W = 0xffffff, around = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * PI * 2, i));
  const Co = (r, h, n = 8, open = false) => new THREE.ConeGeometry(r, h, n, 1, open), Tu = (r1, r2, h, n = 8) => new THREE.CylinderGeometry(r1, r2, h, n, 1, true), Bl = (r, n = 8, m = 6) => new THREE.SphereGeometry(r, n, m), Ri = (r, t, n = 6, m = 24) => new THREE.TorusGeometry(r, t, n, m);
  const D = c => new THREE.MeshLambertMaterial({ color: c }), Sh = (c, s, specular = W, o = 1) => new THREE.MeshPhongMaterial({ color: c, shininess: s, specular, transparent: o < 1, opacity: o, depthWrite: o > 0.5 });
  const See = (c, o, more) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, ...more }), Lit = (c, o, more) => See(c, o, { blending: THREE.AdditiveBlending, ...more });
  const G = _glow, HOT = { toneMapped: false, side: THREE.DoubleSide }, back = y => [0, -y, 0], flip = [PI, 0, 0], flat = [PI / 2, 0, 0];
  const Vane = (n, w, h, d, r, y, m) => around(n, a => part(B(w, h, d), m, [Math.cos(a) * r, y, Math.sin(a) * r], [0, -a, 0]));
  const SHOT_LOOKS = {
    solid: [0xffee44, c => ({ level: true, parts: [part(Bl(1, 6, 6), K(c))] })],
    rocket: [0xffaa33, c => ({ parts: [part(Co(.8, 2.2), D(0x8a3a1a), back(1.1)), part(Cy(.8, .8, 6, 8), D(0x4a5230), back(5.2)), part(Cy(.9, .9, .5, 8), D(0x8a3a1a), back(3)), ...Vane(4, .14, 1.5, 1, .8, -7.8, D(0x2e3416)), part(Co(1, 4.5, 8, true), G(c), back(10.5), flip)] })],
    grenade: [0x9a8a4a, c => ({ level: true, spin: { x: 7.5, y: 3, z: 1.5 }, parts: [part(Bl(1.5, 8, 7), D(0x3d4a2a), null, null, [1, 1.15, 1]), part(Cy(.6, .7, .7, 7), D(0x6a6a6a), [0, 1.7, 0]), part(B(.22, 1.3, .18), D(0x6a6a6a), [.7, 1.4, 0]), part(Ri(1.5, .16, 5, 10), D(c), null, flat)] })],
    bolt: [0xcc3333, c => ({ parts: [part(Co(.55, 1.8, 6), D(0xb8bec4), back(.9)), part(Cy(.22, .22, 9, 6), D(0x6b4a28), back(6.3)), ...Vane(3, .05, 1.2, .9, .3, -10.2, D(c))] })],
    energy: [0x66ddff, c => ({ parts: [part(Bl(.8), K(W), null, null, [1, 1.9, 1]), part(Bl(1.7), G(c), null, null, [1, 1.7, 1]), part(Co(1.2, 5, 7, true), G(c), back(3.2), flip)] })],
    corkscrew: [0xffa21f, c => ({ parts: [part(Co(.95, 3.4), K(0xfff1cf), [0, .7, 0]), ...[0, 1, 2].map(i => part(Ri(.78, .16, 5, 14), K(c), back(.5 + i * .75), [PI / 2 + .45, 0, i * 2.1], Array(3).fill(1 - i * .14))), part(Bl(1.9, 10, 8), G(c))] })],      // a fat drill bit with a thread round it
    mosquito: [0xffd27a, c => ({ parts: [part(Bl(.55), K(0xfff6e0)), part(Bl(1.1), G(c)), part(Tu(.4, .05, 7, 6), G(c), back(3.6))] })],
    thorn: [0xa6e85a, c => ({ parts: [part(Co(.9, 8, 6), K(0xece6b8), [0, 1, 0]), part(Tu(.18, .9, 6, 6), G(c), back(3.8))] })],
    gravity_sphere: [0xa77bff, c => ({ level: true, spin: { x: 2.6, y: 3.4, z: 1.1 }, parts: [part(null, _soft(c, .6), null, null, [5.6, 5.6, 1]), part(Bl(1.02, 20, 14), new THREE.MeshPhongMaterial({ color: 0x12092a, emissive: 0x1c0d40, specular: 0xcbb0ff, shininess: 60 })), part(Ri(1.5, .06, 6, 36), Lit(c, .95), null, flat), part(Ri(1.62, .05, 6, 36), Lit(0xd9c6ff, .9), null, [.9, 0, .6]), part(Ri(1.38, .04, 6, 36), Lit(c, .8), null, [-.5, .8, 0])] }), .2],      // a dark ball that swallows the light, with rings of it running round
    // unlit, untonemapped layers keep the white-hot core bright even in a dark room
    energy_beam: [0x00e5ff, (c, r) => { const len = Math.max(2.2 / r, 9), at = back(len / 2); return { parts: [part(Bl(.26, 12, 9), Lit(W, 1, HOT), null, null, [1, 5, 1]), part(Tu(.5, .1, len, 12), _energyGlow(c, .7, { near: true }), at), part(Tu(.17, .03, len, 10), _energyGlow(W, 1, { soft: .5, near: true }), at),
      part(null, _soft(c, .5), null, null, [3.6, 3.6, 1]), part(null, _soft(W, .95), null, null, [1.1, 1.1, 1])] }; }],      // a lance of light: its band is laid down behind it (_trailSeg)
    spark: [0x99eaff, c => ({ spin: { x: 0, y: 14, z: 0 }, parts: [0, 1, 2, 3].map(k => { const side = k % 2 ? 1 : -1; return part(k % 2 ? B(.22, 1.5, .22) : B(.3, 2.2, .3), k % 2 ? G(c) : K(W), [side * .45, -k * 1.6, 0], [0, 0, side * .45]); }) })],      // a zig-zag: electricity is angular
    flame: [0xff7722, c => ({ level: true, spin: { x: 3, y: 5, z: 2 }, parts: [part(Bl(.9, 7, 6), K(0xffdd66)), part(Bl(1.8, 7, 6), G(c), null, null, [1, 1.3, 1])] })],
    ice: [0x9fe8ff, c => ({ spin: { x: 0, y: 9, z: 4 }, parts: [part(new THREE.OctahedronGeometry(1.5), new THREE.MeshLambertMaterial({ color: c, transparent: true, opacity: .85 }), null, null, [1, 2, 1]), part(new THREE.OctahedronGeometry(.7), K(W))] })],
    blob: [0x66cc44, c => ({ level: true, spin: { x: 4, y: 6, z: 3 }, parts: [part(Bl(1.3, 8, 7), D(c), null, null, [1.1, .85, 1.1]), part(Bl(.5, 6, 5), D(c), [.6, -.7, .3]), part(Bl(.35, 6, 5), D(c), [-.7, .4, -.4])] })],
    bubble_shot: [0x9ffcff, c => ({ spin: { x: 1.2, y: 1.8, z: 2.4 }, parts: [part(Bl(1.3, 14, 10), Sh(c, 240, W, .38)), part(Ri(1.05, .055, 6, 22), See(W, .55), null, flat), part(Tu(.9, .05, 8), Lit(c, .24), back(4.2))] }), .055],
    fart_cloud: [0x9ad84a, c => ({ spin: { x: .8, y: 2.2, z: 1.6 }, parts: [part(Tu(.75, .08, 8.5, 7), Lit(c, .3), back(4.2)), ...[[0, 0, 0, 1.2], [.7, .1, .15, .78], [-.6, -.25, -.1, .72], [.12, .62, -.2, .64]].map(([x, y, z, s], i) => part(Bl(1), i % 2 ? See(0x6b7a2a, .36) : See(c, .58), [x, y, z], null, [s * 1.2, s * .82, s]))] }), .055],
    // two halves of a shiny skin, one a little darker, with the seam where they were welded together, and full of paint
    paintball: [0xff2299, c => { const skin = (k, to, glow = .3) => { const hue = new THREE.Color(c).lerp(new THREE.Color(to), k); return new THREE.MeshPhongMaterial({ color: hue, emissive: hue.clone().multiplyScalar(glow), specular: W, shininess: 140 }); };
      return { level: true, spin: { x: 5, y: 7, z: 3 }, parts: [...[0, 1].map(half => part(new THREE.SphereGeometry(.68, 26, 9, 0, PI * 2, half * PI / 2, PI / 2), skin(half * .2, 0))), part(Ri(.68, .034, 6, 36), skin(.42, W), null, flat)] }; }, .15],
    knife: [0, () => ({ spin: { x: 26, y: 0, z: 0 }, parts: [part(B(.3, .12, 2.6), D(0xc8ced6), [0, 0, -.9]), part(B(.85, .16, .16), D(0x23262b), [0, 0, .42]), part(B(.34, .34, 1), D(0x23262b), [0, 0, 1])] })],
    blood_dagger: [0xff1a12, (c, r) => ({ spin: { x: 19, y: 0, z: 5 }, more: { _bloodTrail: { tint: c, r } }, parts: [part(Tu(.86, .05, 12, 6), Lit(c, .58), back(6.1)), part(B(.42, .12, 3.3), Sh(0x12070a, 190, 0xaa2222), back(1.3)), ...[-1, 1].map(s => part(B(.08, .14, 3.35), K(c), [s * .2, 0, -1.3])),
      part(Co(.22, .78, 4), K(c), back(3.35), [0, 0, PI / 4]), part(B(1, .15, .16), Sh(0x0a0607, 80, 0x661818), [0, .65, 0]), part(B(.34, .3, 1), Sh(0x0a0607, 80, 0x661818), [0, 1.15, 0])] }), .052],
    axe: [0, () => ({ spin: { x: 19, y: 0, z: 0 }, parts: [part(B(.22, .22, 2.2), D(0x6b4a2c)), part(B(1.1, .28, .7), D(0xb9c0c8), [.42, 0, -.85]), part(B(.3, .3, .72), D(0xe4e9ee), [.94, 0, -.85])] })],
    boomerang: [0, () => ({ level: true, spin: { x: 0, y: 24, z: 0 }, parts: [1, -1].flatMap(s => [part(B(.34, .16, 1.9), D(0x8a5a2e), [s * -.5, 0, 0], [0, s * .5, 0]), part(B(.36, .18, .22), D(0xe8d8a8), [s * -.825, 0, s * -.44], [0, s * .5, 0])]) })],
    cone: [0, () => ({ level: true, spin: { x: 11, y: 4, z: 7 }, parts: [part(Co(.78, 2.1, 10), D(0xe8631c)), part(B(1.7, .22, 1.7), D(0xe8631c), back(1)), part(Cy(.56, .62, .34, 10), D(0xf2f2ee), [0, .16, 0])] })],
    pie: [0, () => ({ level: true, spin: { x: 2, y: 17, z: 2 }, parts: [part(Cy(1.25, 1, .42, 12), D(0xb9bcc2)), part(new THREE.SphereGeometry(1.05, 10, 6, 0, PI * 2, 0, PI / 2), D(0xfbf6e6), [0, .16, 0])] })],
    pellet: [0, (c, r) => { const len = Math.max(.24 / r, 4.4); return { parts: [part(Bl(.55, 6, 5), Sh(0x2b2b2e, 30, 0x555555)), part(Tu(.275, .0275, len, 5), See(0x4a4a4a, .3, { side: THREE.DoubleSide }), back(len / 2))] }; }],      // buckshot: small dull lead, a short dim streak
    stone: [0, () => ({ level: true, spin: { x: 8, y: 5, z: 6 }, parts: [part(new THREE.DodecahedronGeometry(1.2), D(0x7a7268), null, null, [1, .85, 1.1])] })],
    flare: [0xff5522, (c, r) => ({ level: true, more: { _flare: { tint: c, r, way: 0, gone: 0 } }, parts: flareStarParts(c).map(([mat, size]) => part(null, mat, null, null, [size * 25, size * 25, 1])) })],      // a star too bright to look at
    nail: [0xc8ccd2, c => ({ spin: { x: 0, y: 22, z: 0 }, parts: [part(Cy(.1, .24, 4.2, 6), Sh(0xb8bec6, 140)), part(Cy(.62, .62, .3, 8), Sh(0x9aa2ac, 120), back(2.1)), part(Cy(.36, .36, 4.4, 6), G(c))] })],
    drone: [0xffb43a, c => ({ spin: { x: 0, y: 14, z: 0 }, parts: [part(Cy(.7, .7, 2, 8), Sh(0x3c4a44, 90, 0xa2bab2)), part(Bl(.34, 7, 6), K(c), [0, 1, 0]), ...around(4, a => part(Cy(.62, .62, .1, 8), See(0x8a949c, .45, { side: THREE.DoubleSide }), [Math.cos(a) * 1.1, .5, Math.sin(a) * 1.1])), part(Bl(1.5, 7, 6), G(c))] })],
    shock: [0xd8c8a0, c => ({ parts: [part(Ri(1.7, .28, 6, 16), G(c), null, flat), part(Ri(1.1, .2, 6, 14), G(c), back(.9), flat), part(Bl(.8, 7, 6), See(c, .75))] })],
    void: [0xa46cff, c => ({ level: true, spin: { x: 0, y: 9, z: 4 }, parts: [part(Bl(.9, 10, 8), K(0x0e0b16)), part(Ri(1.6, .26, 6, 18), G(c), null, [1.2, .3, 0]), part(Bl(2, 8, 7), G(c))] })],
    phase: [0x5ce0c8, c => ({ parts: [part(Cy(.3, .18, 3, 7), K(c)), ...[0, 1].map(i => part(Cy(.34, .2, 3, 7), G(c), [i ? .5 : -.4, -2 - i * 2, 0], null, Array(3).fill(1 - i * .22)))] })],      // the shot, and two faint echoes behind it
    dash: [0xf6f6f6, c => ({ level: true, parts: [part(B(5.6, 1.5, .6), K(0x0d0d0d)), part(B(5, .9, .9), K(c))] })],      // the character "-": it never turns, or it would stop being one
    hellfire: [0xff2a1a, c => ({ parts: [part(Tu(1.6, .4, 16, 6), See(0x0a0405, .55), back(11)), part(Tu(1.2, .2, 9, 6), Lit(0xff5a1a, .55), back(5)), part(Cy(.55, .35, 5, 6), K(c), back(1.5))] })],
    slug: [0xaaddff, c => ({ parts: [part(Cy(.7, .5, 3.2, 8), Sh(0xc8ccd2, 90), back(1.6)), part(Tu(.9, .1, 12), G(c), back(6.5))] })],
    beam: [0x88ccff, (c, r) => { const len = Math.max(1.1 / r, 24); return { parts: [part(Tu(1.35, .72, len * 1.2, 12), Lit(c, .55), back(len * .44)), part(Tu(.38, .38, len, 10), Lit(W, .95), back(len * .42))] }; }],
    ball_lightning: [0x9fe8ff, c => ({ level: true, spin: { x: 2.5, y: 4.8, z: 3.3 }, parts: [part(null, _soft(c, .95), null, null, [5.2, 5.2, 1]), part(Bl(.83, 14, 10), new THREE.MeshBasicMaterial({ color: 0xf0fcff, toneMapped: false })), ...[0, 1, 2].map(i => part(Ri(1.15, .07, 6, 28), Lit(c, .87, { toneMapped: false }), null, [i * .75, i * 1.15, i * .45])),
      ...around(6, (a, i) => part(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([.5, 0, 0, 1.09, .21, 0, 1.09, .21, 0, 1.37, -.22, 0, 1.37, -.22, 0, 2.12, .22, 0, 1.37, -.22, 0, 1.84, -.58, 0, 1.09, .21, 0, 1.34, .7, 0], 3)),
        new THREE.LineBasicMaterial({ color: 0xbbf3ff, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }), null, [i * .83, i * 1.17, i * 2.4]))] }), .18],
    toy_brick: [0, c => ({ level: true, spin: { x: 7, y: 5, z: 3 }, parts: [part(B(1.2, .8, 2), D(c)), ...[-.5, .5].map(z => part(Cy(.32, .32, .3, 8), D(c), [0, .5, z]))] }), .06],
    popcorn: [0, () => ({ level: true, spin: { x: 9, y: 7, z: 5 }, parts: [[0, 0, 0], [.7, .4, 0], [-.6, .2, .3], [.1, -.5, -.4], [-.2, .6, -.2]].map(at => part(Bl(.75, 6, 5), K(0xfff1bb), at)) }), .05],
    fireball: [0, () => ({ parts: [[.8, 0xfff0a0, 1, 0], [1.35, 0xff8a1a, .7, .5], [1, 0xe83a12, .5, 1.9]].map(([r, c, o, y]) => part(Bl(r, 8, 7), See(c, o), back(y), null, [1, 1.5, 1])) }), .07],
    // a doughnut IS its round: a small glazed ring flying hole first, with a pink streak behind it
    donut: [0xff78bd, (c, r) => ({ more: { _donutTrail: { tint: c, r } }, parts: [part(Ri(1, .14), Sh(0xe8bc54, 180), null, flat), part(Ri(1, .08), Sh(c, 120), back(.28), flat), ...[0xffd27a, 0xffeab0, 0xffc34a, W].map((s, i) => { const a = i * PI / 2 + .5; return part(B(.25, .06, .06), K(s), [Math.cos(a), -.16, Math.sin(a)], [PI / 2, 0, a + .9]); }),
      part(Cy(.12, 0, 10, 4), G(0xffce54), back(6.8))] }), .06],
    // thrown, and left standing where they land: the tip is the middle and the shaft runs back from it. In metres.
    spear: [0, () => ({ parts: [part(Co(.045, .3, 4), D(0xc8d0d6), back(.15)), part(Cy(.021, .021, SPEAR_LENGTH - .3, 6), D(0x7a4f28), back(SPEAR_LENGTH / 2 + .15)), part(Cy(.027, .027, .07, 6), D(0x3a2a18), back(.34)), part(Cy(.03, .024, .06, 6), D(0xc8d0d6), back(SPEAR_LENGTH))] })],
    trident: [0, () => {
      const gold = D(0xd4a935), V = (x, y) => new THREE.Vector3(x, y, 0);
      return { parts: [part(Co(.04, .15, 4), gold, back(.075)), part(Cy(.018, .022, .32, 8), gold, back(.31)), part(Cy(.042, .03, .06, 10), gold, back(.51)), part(Bl(.04, 10, 8), gold, back(.48), null, [1, .8, 1]),
        ...[-1, 1].flatMap(s => [part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, -.5), V(s * .05, -.485), V(s * .105, -.435), V(s * .15, -.35), V(s * .158, -.2)]), 18, .014, 8), gold), part(Co(.026, .11, 4), gold, [s * .158, -.145, 0]), part(Co(.012, .06, 5), gold, [s * .188, -.24, 0], [0, 0, s * 2.3])]),
        part(Cy(.021, .021, SPEAR_LENGTH - .52, 8), D(0x1f9fae), back(SPEAR_LENGTH / 2 + .26)), ...[.8, .98, 1.16].map(y => part(Cy(.027, .027, .03, 8), gold, back(y))), part(Co(.03, .07, 8), gold, back(SPEAR_LENGTH + .02), [0, 0, PI])] };
    }],
  };
  return { SKIN_SHAPES, SHOT_LOOKS };
})();
// ✦ The burning star of a signal flare: a red glow, long thin rays, and a white-hot middle; each is one picture that always faces you. It flickers (flareFlicker).
let _flareStarTex = null;
function _getFlareStarTex() {
  if (_flareStarTex) return _flareStarTex;
  const S = 256, m = S / 2, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'); x.globalCompositeOperation = 'lighter'; x.translate(m, m);
  const ray = (turn, long, wide, light) => {                                    // from the middle outwards on both sides, to nothing
    x.save(); x.rotate(turn); const g = x.createLinearGradient(-long, 0, long, 0);
    for (const [at, a] of [[0, 0], [.3, .16], [.5, 1], [.7, .16], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a * light})`);
    x.fillStyle = g; x.beginPath(); x.moveTo(-long, 0); x.lineTo(0, -wide); x.lineTo(long, 0); x.lineTo(0, wide); x.closePath(); x.fill(); x.restore();
  };
  for (let i = 0; i < 2; i++) { ray(i * Math.PI / 2, m, 12, 1); ray(i * Math.PI / 2, m * .8, 28, .5); ray(Math.PI / 4 + i * Math.PI / 2, m * .68, 10, .95); }
  for (let i = 0; i < 4; i++) ray(Math.PI / 8 + i * Math.PI / 4, m * .46, 7, .7);
  const g = x.createRadialGradient(0, 0, 1, 0, 0, m * .34); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(-m, -m, S, S);
  return (_flareStarTex = new THREE.CanvasTexture(c));
}
// The red light it stands in: laid over what is behind it, not added to it, so that it is red in front of a bright sky too. Hardly anything of it reaches its edge.
let _flareHalo = null;
function _redLight(color) {
  if (!_flareHalo) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [at, a] of [[0, 1], [.18, .82], [.36, .42], [.56, .16], [.78, .04], [1, 0]]) g.addColorStop(at, `rgba(255,255,255,${a})`);
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); _flareHalo = new THREE.CanvasTexture(c);
  }
  return new THREE.SpriteMaterial({ map: _flareHalo, color, transparent: true, opacity: .8, depthWrite: false, toneMapped: false });
}
// The ground it lights up, flat. Under a star in the air it moves along (four of them go round); so there is no edge either where the red light meets the floor.
function flareGround() {
  _flareGeo ??= new THREE.PlaneGeometry(1, 1);
  const m = new THREE.Mesh(_flareGeo, new THREE.MeshBasicMaterial({ map: _getGlowPuffTex(), color: 0xff8b52, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  m.renderOrder = -1; return m;
}
let _flareGeo = null, _flareTurn = 0; const _flareLights = [];
function flareLights(star, at, open) {
  const f = star._flare;
  if (!f.ground) { const i = _flareTurn++ % 4; f.ground = _flareLights[i] ??= flareGround(); f.ground.rotation.x = -Math.PI / 2; star.add(f.ground); }
  if (f.ground.parent !== star) return;                                          // (a newer one has it)
  const high = at.y - getGroundEyeY(at.x, at.z, at.y + PLAYER_EYE_HEIGHT) + PLAYER_EYE_HEIGHT, near = high >= 0 && high < 14 ? 1 - high / 14 : 0;
  f.ground.visible = near > 0; f.ground.position.y = .06 - high; f.ground.scale.setScalar(5 + 17 * open * near); f.ground.material.opacity = .62 * near;
}
const _starRays = (color, opacity, turn = 0) => new THREE.SpriteMaterial({ map: _getFlareStarTex(), color, rotation: turn, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const flareStarParts = c => [[_redLight(c), 1.7], [_starRays(c, 1, .32), 1.45], [_starRays(0xfff1e0, 1), 1.3], [_soft(0xffffff, 1), .46], [_soft(0xffd2a6, .6), .95], [_soft(c, .34), 2.3]];      // what of, and how big: the red light it stands in, red and white rays, the white-hot middle, a warm ring of light round it, the red light far around
const flareFar = at => Math.min(2.2, Math.max(1, camera.position.distanceTo(at) / 26));      // so bright that it does not get small far away
function flareStar(color, size) {
  const g = new THREE.Group(); g.name = 'flare-star';
  for (const [mat, s] of flareStarParts(color || 0xff5522)) { const m = new THREE.Sprite(mat); m.scale.setScalar(s * size); g.add(m); }
  return g;
}
// In the air: it flickers, and leaves a thin red line of sparks (thin, or whoever fired it sees the line and not the star).
function flareFlies(star, now, from, to) {
  const f = star._flare, went = from.distanceTo(to), open = Math.min(1, .22 + (f.gone += went) / 16); f.way += went;
  flareLights(star, to, open); flareFlicker(star, now, open * flareFar(to));      // (it opens on its way, or it would cover the whole screen of whoever fired it)
  if (f.way > .55) { f.way = 0; PVP_SPECKS.add('puff', { at: _trailWay.copy(from), size: f.r * .34, color: f.tint, alpha: .7, life: .4, glow: true }); }
}
function flareFlicker(star, now, fade = 1) {
  const quick = Math.sin(now * .047) * .5 + Math.sin(now * .031 + 1.7) * .3 + Math.sin(now * .113) * .2;
  star.children.forEach((m, i) => {
    if (m === star._flare?.ground) return;
    m.userData.size ??= m.scale.x; if (m.isMesh) { m.scale.setScalar(m.userData.size * Math.min(1, fade) * (1 + quick * .06)); return; }      // (the lit ground does not grow with the distance)
    m.scale.setScalar(m.userData.size * fade * (1 + quick * (i === 2 ? .3 : i === 1 ? -.22 : .1))); });
}
const _soft = (color, opacity) => new THREE.SpriteMaterial({ map: _getGlowPuffTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });      // a round glow that always faces you
// One round, put together from its parts. What it is made of is shared by all rounds of the kind, colour and size.
function _shotMesh(P) {
  const g = new THREE.Group();
  for (const { geo, mat, pos, rot, scale } of P.parts) {
    const m = mat.isSpriteMaterial ? new THREE.Sprite(mat) : mat.isLineBasicMaterial ? new THREE.LineSegments(geo, mat) : new THREE.Mesh(geo, mat);
    if (pos) m.position.fromArray(pos); if (rot) m.rotation.fromArray(rot); if (scale) m.scale.fromArray(scale);
    g.add(m);
  }
  if (P.spin) g._spin = P.spin;
  g._alignToDir = !P.level;
  Object.assign(g, P.more); if (g._flare) g._flare = { ...g._flare };
  return g;
}
function _shotLook(kind, color, r = 1) {
  const [usual, make, least = 0] = SHOT_LOOKS[kind], c = color || usual, R = Math.max(r, least);
  return _shotMesh(_projCache(`${kind}|${c}|${R}`, () => {
    const P = make(c, R);
    for (const p of P.parts) { p.geo?.scale(R, R, R); if (p.pos) p.pos = p.pos.map(v => v * R); if (!p.geo) p.scale = p.scale.map(v => v * R); }
    return P;
  }));
}
// The round of a skin: shared geometry and materials per (shape, colours, size), so a minigun's worth of them costs nothing.
function _skinShotMesh(spec, r) {
  const R = Math.max(r * (spec.k || 1.4), spec.min || 0.06), c1 = spec.c[0], c2 = spec.c.length > 1 ? spec.c[1] : spec.c[0];
  const P = _projCache('skinshot|' + spec.shape + '|' + c1 + '|' + c2 + '|' + R.toFixed(3), () => SKIN_SHAPES[spec.shape](c1, c2, R));
  const g = _shotMesh(P);
  if (P.wake || P.wakeDark) {                                              // a soft streak behind it, along the way it came (wakeDark: pure black, normal blending: it blots the world out instead of lighting it)
    const wl = P.wakeLen || 9, dk = !!P.wakeDark, w = _projCache('skinshot-wake|' + (dk ? 'dark' : P.wake) + '|' + R.toFixed(3) + '|' + wl, () => ({ geo: new THREE.CylinderGeometry(R * (dk ? 1.1 : 0.8), R * 0.08, R * wl, 8, 1, true), mat: dk ? new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }) : _glow(P.wake) }));
    const m = new THREE.Mesh(w.geo, w.mat); m.position.y = -R * (0.5 + wl / 2); g.add(m);
  }
  return g;
}
// 💥 The bursts: colours for the fireball, the white core, the smoke and the bits that fly, and what a bit is. The ring is the flat shockwave on the floor.
const BOOM_THEMES = {
  glaze:    { fire: 0xff78bd, core: 0xfff0f8, smoke: 0xe8a0c0, bits: [0xff78bd, 0xffd27a, 0xc8844a, 0xffffff, 0xff9ac8], bit: 'sprinkle', ring: 0xff9ad0, flash: [255, 120, 190] },
  hacker:   { fire: 0x1fdc55, core: 0xd4ffe0, smoke: 0x061a0c, bits: [0x2dff6a, 0x0a0a0a, 0x7dffa6], bit: 'cube', ring: 0x2dff6a, flash: [70, 255, 140] },
  crumbs:   { fire: 0xe8a838, core: 0xfff0c0, smoke: 0xb8935a, bits: [0xe8a838, 0xc0392b, 0xf2c14e, 0x8a5a2a], bit: 'chunk', ring: 0xf2c14e, flash: [255, 200, 90] },
  soda:     { fire: 0xe8dcc0, core: 0xffffff, smoke: 0xf4f4f4, bits: [0xffffff, 0xcfe8ff, 0xe8c07a], bit: 'ball', ring: 0xffffff, flash: [255, 255, 255] },
  splash:   { fire: 0x55bbff, core: 0xe8f8ff, smoke: 0xcfeeff, bits: [0x55bbff, 0xaadcff, 0xffffff], bit: 'drop', ring: 0x66ccff, flash: [90, 170, 255], splash: true, sound: 'water_burst' },   // a water balloon bursts: real water instead of all this (water.js)
  melon:    { fire: 0xff4d5c, core: 0xffe0dc, smoke: 0xff9aa4, bits: [0xf23a4a, 0x1d5526, 0x160c09], bit: 'chunk', ring: 0xff8088, flash: [255, 120, 130], melon: true, sound: 'melon_burst' },   // and a watermelon: flesh, rind, seeds and juice (melon.js)
  water:    { fire: 0x55bbff, core: 0xe8f8ff, smoke: 0xcfeeff, bits: [0x55bbff, 0xaadcff, 0xffffff], bit: 'drop', ring: 0x66ccff, flash: [90, 170, 255] },
  confetti: { fire: 0xff6ab8, core: 0xffffff, smoke: 0xfff0a0, bits: [0xff4fa8, 0x4ad8ff, 0xffe14a, 0x7aff7a, 0xff8a3a], bit: 'flake', ring: 0xffe14a, flash: [255, 230, 120] },
  foam:     { fire: 0xf4f8ff, core: 0xffffff, smoke: 0xe0eaf4, bits: [0xffffff, 0xdbe8f5], bit: 'ball', ring: 0xdbe8f5, flash: [230, 240, 255] },
  ink:      { fire: 0x7a2a8a, core: 0xf0d0f8, smoke: 0x1a0a22, bits: [0x8a2f8f, 0xb04aa0, 0x2a1236, 0xf2c6e8], bit: 'drop', ring: 0xb04aa0, flash: [160, 70, 170] },
  gravity:  { fire: 0x6a2ac8, core: 0xf0e0ff, smoke: 0x120820, bits: [0x8a4aff, 0x1a0a2a, 0xd0b0ff, 0xd05aff], bit: 'shard', ring: 0x8a4aff, flash: [140, 80, 255] },
  cards:    { fire: 0xff2a3a, core: 0xffffff, smoke: 0x15151c, bits: [0xff2a3a, 0xf0f2f8, 0x15151c, 0xc4cad4], bit: 'flake', ring: 0xff2a3a, flash: [255, 60, 70] },
  paint:    { fire: 0xff4fa8, core: 0xffffff, smoke: 0xaa44cc, bits: [0xff4fa8, 0x4ad8ff, 0xffe14a, 0x7aff7a], bit: 'drop', ring: 0xff4fa8, flash: [255, 90, 190] },
  cyber:    { fire: 0x00f0ff, core: 0xffffff, smoke: 0x2a1a5a, bits: [0x00f0ff, 0xff2bd6, 0xffffff], bit: 'cube', ring: 0xff2bd6, flash: [0, 220, 255] },
  pixel:    { fire: 0x58d85a, core: 0xffffff, smoke: 0x1a3a1a, bits: [0x58d85a, 0xffffff, 0x2a8a3a, 0xf0e050], bit: 'cube', ring: 0x58d85a, flash: [110, 255, 120] },
  gears:    { fire: 0xc8a030, core: 0xfff0b0, smoke: 0x6b4a2c, bits: [0xc8a030, 0x8a6a2a, 0xb0b8c0], bit: 'flake', ring: 0xc8a030, flash: [255, 210, 90] },
  paper:    { fire: 0xf2efe6, core: 0xffffff, smoke: 0xd8d4c8, bits: [0xf2efe6, 0xe74c3c, 0xffffff], bit: 'flake', ring: 0xf2efe6, flash: [255, 250, 235] },
  music:    { fire: 0xb08aff, core: 0xffffff, smoke: 0x4a3a7a, bits: [0xb08aff, 0xffd24a, 0xffffff], bit: 'ball', ring: 0xffd24a, flash: [190, 150, 255] },
  ice:      { fire: 0xbdf3ff, core: 0xffffff, smoke: 0xe8fbff, bits: [0xbdf3ff, 0xffffff], bit: 'shard', ring: 0x9ae8ff, flash: [170, 235, 255] },
  cash:     { fire: 0xe0303a, core: 0xffe8e8, smoke: 0xb87074, bits: [0xe0303a, 0xf08a92, 0xe6d27a, 0xffffff], bit: 'flake', ring: 0xff6666, flash: [255, 90, 90] },
  orbital:  { fire: 0xff7a1a, core: 0xfff0d0, smoke: 0x34363c, bits: [0xff7a1a, 0xffffff, 0x2a2c32], bit: 'chunk', ring: 0xff9a2a, flash: [255, 150, 60], orbital: true },   // the Orbital Strike launcher: a beam from the sky and a target ring
  eclipse:  { fire: 0xff2030, core: 0xffd0d4, smoke: 0x0a0406, bits: [0x8c9096, 0x0c0c0e, 0xff2030], bit: 'chunk', ring: 0xff3040, flash: [255, 40, 60], eclipse: true },   // the Eclipse Engine: a black disc and a crimson corona
  nuke:     { fire: 0xff7a1a, core: 0xfff4c8, smoke: 0x4a4540, bits: [0xff8a2a, 0xffd24a, 0x555048, 0xffffff], bit: 'chunk', ring: 0xff9a2a, flash: [255, 170, 70], mushroom: true },
  clock:    { fire: 0x2f78d0, core: 0xeaf7ff, smoke: 0x1a2740, ring: 0x9dd8ff, stopwatch: true },   // the stopwatch grenade: its dial, with numbers flying off it
  star:     { fire: 0xfff0a0, core: 0xffffff, smoke: 0x4a5a9a, bits: [0xfff0a0, 0x8ab4ff, 0xffffff], bit: 'shard', ring: 0x8ab4ff, flash: [255, 245, 170] },
};
function _boomFromTint(c) {                                                  // a burst in the colour of the skin, for a skin that has none of its own
  const col = new THREE.Color(c), dark = col.clone().multiplyScalar(0.45), light = col.clone().lerp(new THREE.Color(0xffffff), 0.6);
  return { fire: col.getHex(), core: 0xffffff, smoke: dark.getHex(), bits: [col.getHex(), light.getHex(), 0xffffff], bit: 'chunk', ring: col.getHex(), flash: [Math.round(col.r * 255), Math.round(col.g * 255), Math.round(col.b * 255)] };
}
function _skinTintOf(skin) {                                                 // the livelier of the two swatch colours
  let best = 0x9aa4aa, bs = -1;
  for (const hex of (skin.sw || [])) { const c = new THREE.Color(hex), hsl = { h: 0, s: 0, l: 0 }; c.getHSL(hsl); const score = hsl.s * (0.25 + Math.min(hsl.l, 1 - hsl.l)); if (score > bs) { bs = score; best = c.getHex(); } }
  return best;
}
// What each skin shoots: [shape + two colours (+ size), burst, skin ids]. A skin not listed gets the default below.
const SKIN_SHOT = {};
(() => {
  const G = (shot, boom, ids, tint) => { for (const id of ids) SKIN_SHOT[id] = { shot, boom, tint }; };
  G({ shape:'googly_potato',c:[0xa87848,0xf4efe3],min:.08 },null,['moon_mine_tactical_potato']);
  G({ shape: 'bill', c: [0xe0303a, 0xffc8c8], min: 0.07 }, 'cash', ['machine_pistol_money_gun']);
  // the neon, the pixels, the clockwork, the stars
  G({ shape: 'bolt', c: [0x00f0ff, 0xff2bd6] }, 'cyber', ['pistol_electron']);
  G({ shape: 'cube', c: [0x58d85a, 0xffffff] }, 'pixel', ['srx_8bit', 'ak20_8bit', 'sg8_8bit', 'revolver_8bit', 'vector_8bit']);
  G({ shape: 'bolt', c: [0x4aa8ff, 0xffffff] }, 'cyber', ['ak20_blueprint']);
  G({ shape: 'hackbullet', c: [0x0a0a0a, 0x2dff6a], k: 1.5 }, null, ['pistol_hacker', 'ak20_hacker']);
  G({ shape: 'pixeltrail', c: [0xff2bd6, 0x2bf0ff], min: 0.06 }, 'cyber', ['vector_glitch_exe']);
  G({ shape: 'bolt', c: [0xff1030, 0xff2bd6] }, 'cyber', ['vector_neon_anarchy']);
  G({ shape: 'bolt', c: [0x40f0ff, 0xffffff], k: 1.0 }, null, ['mauser_phantom_circuit']);                                  // PHANTOM CIRCUIT: a cyan bolt
  G({ shape: 'bolt', c: [0xff3a1a, 0xffb060], k: 1.2 }, null, ['vector_deadlock']);                                       // DEADLOCK: a red-hot round
  G(null, null, ['flamethrower_disco_inferno'], 0xff4fd8);   // the ordinary flames, with a pink glow round the yellow
  G({ shape: 'card', c: [0x15151c, 0xff2a3a], min: 0.05, k: 1.2 }, 'cards', ['throwing_knives_house_of_cards']);
  G({ shape: 'gravarrow', c: [0x0c0c12, 0x9a4aff], min: 0.07, k: 1.3 }, 'gravity', ['boombow_gravity_end']);
  G({ shape: 'hackbullet', c: [0x0a0a0a, 0x2dff6a], k: 1.5 }, 'hacker', ['grenade_launcher_hacker']);   // a black round on a green trail that bursts in green code
  G(null, 'nuke', ['rpg_nuke'], 0xff8a2a);                                                                 // the ordinary rocket, and a mushroom cloud where it lands   // the Hacker Pistol and AK: a black round on a green glowing trail
  G({ shape: 'hackball', c: [0x0a0a0a, 0x2dff6a], k: 1.3 }, 'hacker', ['frag_hacker']);
  G({ shape: 'shard', c: [0xcff4ff, 0x7fd8ff], k: 1.5 }, 'ice', ['pistol_frost']);                            // the Frost Pistol: an icicle on a pale-blue trail
  G({ shape: 'goldbullet', c: [0xffc83d, 0xfff2b8], k: 1.6 }, null, ['revolver_midas']);                       // the Midas Revolver: a gold round on a gold trail
  G({ shape: 'bolt', c: [0x35e8ff, 0xffffff], k: 1.2 }, null, ['machine_pistol_overclocked']);
  G({ shape: 'bolt', c: [0xd2842a, 0xffe3b0], k: 1.1 }, null, ['p90_ironclad']);
  G({ shape: 'tooth', c: [0xe8f4ee, 0x4af0d8], min: 0.07, k: 1.3 }, null, ['sg8_abyssal_sovereign']);   // spectral teeth
  G({ shape: 'ball', c: [0xff7a1a, 0xfff0d0], k: 1.5 }, 'orbital', ['grenade_launcher_orbital']);                        // Orbital Strike: a glowing orange grenade
  G({ shape: 'ball', c: [0x2a2a30, 0xffb04a], k: 1.8 }, null, ['hand_cannon_broadside']);                                // Broadside: a cannonball on a fiery trail
  G({ shape: 'goldbullet', c: [0xff7a1a, 0xffd08a], k: 1.5 }, null, ['hand_cannon_iron_judge']);                  // The Iron Judge: a molten round                    // Overclocked: a cyan bolt
  G({ shape: 'hackbullet', c: [0x0a0a0a, 0xff2a3d], k: 1.8 }, null, ['ak20_xerror']);                       // X!@&!@: the hacker round in red, and a size bigger               // the Hacker Grenade: a black ball in a green ring, trailing code
  G(null, 'splash', ['rpg_water_balloon']); G(null, 'melon', ['grenade_launcher_watermelon']);      // (their rounds are a balloon and a melon: makeBulletMesh)
  G({ shape: 'star', c: [0xd8c8a0, 0xc8a030] }, 'star', ['shorty_outlaw']);
  // the realistic ones: the tracer of their cartridge, and the ordinary fire (boom: null)
  G(null, null, ['ak20_aug'], 0xffa83a);
  G(null, null, ['burst_g11', 'burst_scar_h'], 0xff5a3a);
  G(null, null, ['srx_light50'], 0xffc060);
})();
const _skinLookCache = {};
const _SKIN_EXPLOSIVE = new Set(['rocket', 'grenade']);
function skinLookFor(skin) {                                                // the whole look of a skin's shots: what skin.look says, then the table above, then the default
  if (!skin || skin.finishOnly) return null;
  if (skin.stockHandling) return skin.finisher || skin.stockShot ? { skinId: skin.id, finisher: skin.finisher, shot:skin.stockShot } : null;
  if (_skinLookCache[skin.id]) return _skinLookCache[skin.id];
  const T = SKIN_SHOT[skin.id] || null, tint = (T && T.tint) || (T && T.shot && T.shot.c[0]) || _skinTintOf(skin);
  const look = Object.assign({ bulletColor: tint, skinId: skin.id }, skin.look || {});
  if (T && T.shot && !(skin.look && skin.look.projectile)) look.shot = T.shot;
  let boom = null;
  if (look.gearBlast) boom = { gear: true, ring: 0xffba48 };
  else if (skin.look && skin.look.projectile === 'donut') boom = BOOM_THEMES.glaze;
  else if (T && T.boom) boom = BOOM_THEMES[T.boom] || null;
  else if (!T) {                                                              // nothing written for it: an explosive gun bursts in the colour of the skin
    const w = WEAPONS.find(x => x.id === skin.weapon);
    if (w && _SKIN_EXPLOSIVE.has(projectileKind(w.id, w))) boom = _boomFromTint(tint);
  }
  look.boom = boom;
  return _skinLookCache[skin.id] = look;
}
let _skinById = null;
function skinLookById(id) {                                                 // for somebody else's shot: the skin id they sent
  if (typeof id !== 'string') return null;
  if(window.PVP_BLACKOUT?.valid.has(id))return {blackout:true,bulletColor:0xcb2140,skinId:id};
  if (id === 'scythe_bloodstorm') return { finisher: 'bloodstorm' };
  try { if (!_skinById) _skinById = new Map([...MODEL_SKINS, ...SUPPORT_MODEL_SKINS].map(m => [m.id, m])); return skinLookFor(_skinById.get(id)); } catch (e) { return null; }
}
// The skin you wear rides on every shot you take, so the others see the same round and the same burst (server.js checks it is a plain id and passes it on).
{
  const _emit = socket.emit.bind(socket);
  socket.emit = function (ev, d, ...rest) {
    if (ev === 'shoot' && d && typeof d === 'object' && d.weapon && d.skin === undefined) {
      try { const wrap=wrapIdFor(d.weapon);const sk = _activeModelSkin[d.weapon]; if(WEAPON_SKINS_BY_ID[wrap]?.blackout)d.skin=wrap;else if (sk) d.skin = sk.id; else { const ss = SUPPORT_MODEL_SKINS.find(m => m.id === equippedSupportModelSkins[d.weapon]); if (ss && ss.look) d.skin = ss.id; } } catch (e) {}     // (_activeModelSkin is declared far below); a grenade skin with a look of its own (the Hacker Grenade) rides along too
    }
    if (ev === 'shoot' && d && typeof d === 'object' && d.weapon === 'spear_throw' && d.skin === undefined) { try { if (equippedMeleeModelSkins.spear === 'spear_trident') d.skin = 'spear_trident'; } catch (e) {} }   // everybody sees a trident, not a spear
    return _emit(ev, d, ...rest);
  };
}

// 🟩 What the Hacker Pistol's rounds do where they land (a skin's look.hit = 'hack'): a bright green flash, and a spray of 1s and 0s that flicker as they fly.
// On a target it is bigger and the screen blinks green; on a wall it is a small puff. The same 1s and 0s come out of a body as it crashes (see FINISHER_MOVES.glitch).
// 🎨 What a skin's rounds do where they land (a skin's look.hit names a style from this table): a flash, a spray of glyphs (or coins), a tint on the screen, and the colour of the damage counter, which
// scrambles before it settles. hack = the Hacker skins' green 1s and 0s. error = X!@&!@'s red glitch glyphs. gold = the Midas Revolver's coins and a cash-register counter. The same styles carry the
// crash of a kill (FINISHER_MOVES.glitch / .gold) and, because the skin id rides on the hit, show on everybody's screen.
const HIT_STYLES = {
  hack:  { chars: '01',       glow: '#00ff55', fill: '#7dffa6', hit: 0xd4ffe0, miss: 0x7dffa6, screen: 'rgba(70,255,140,0.16)', num: '#39ff6a', numShadow: '0 0 8px #00ff55, 0 0 2px #003a14, -1px -1px 0 #021a0a, 1px 1px 0 #021a0a', scramble: '0123456789' },
  error: { chars: 'X!@&#?%$', glow: '#ff1030', fill: '#ff8a96', hit: 0xffd0d6, miss: 0xff6a78, screen: 'rgba(255,30,60,0.18)',  num: '#ff2a3d', numShadow: '0 0 8px #ff1030, 0 0 2px #3a0008, -1px -1px 0 #1a0004, 1px 1px 0 #1a0004', scramble: 'X!@&#?%$0123' },
  void:  { void: true, glow: '#ffffff', fill: '#dfe8ff', hit: 0x000000, miss: 0x000000, screen: 'rgba(0,0,0,0.30)', num: '#f2f6ff', numShadow: '0 0 6px #000, 0 0 12px #000, -1px -1px 0 #000, 1px 1px 0 #000', scramble: '0123456789' },
  frost: { shards: true,       glow: '#7fd8ff', fill: '#e8fbff', hit: 0xe8fbff, miss: 0xa8e8ff, screen: 'rgba(160,230,255,0.16)', num: '#9fe8ff', numShadow: '0 0 8px #3aa8ff, 0 0 2px #04344f, -1px -1px 0 #04344f, 1px 1px 0 #04344f', scramble: null },
  gold:  { coins: true,        glow: '#ff9a00', fill: '#ffd24a', hit: 0xfff0b0, miss: 0xffd24a, screen: 'rgba(255,205,70,0.14)', num: '#ffd24a', numShadow: '0 0 8px #ff9a00, 0 0 2px #4a2a00, -1px -1px 0 #3a2200, 1px 1px 0 #3a2200', scramble: '0123456789' },
  shatter: { shards: true,     glow: '#4aa8ff', fill: '#d8f0ff', hit: 0xd8f0ff, miss: 0x6ac4ff, screen: 'rgba(74,168,255,0.16)', num: '#7ac8ff', numShadow: '0 0 8px #2a7fff, 0 0 2px #04204f, -1px -1px 0 #04204f, 1px 1px 0 #04204f', scramble: null },
  pixel: { chars: '▓▒░█■',  glow: '#ff2bd6', fill: '#2bf0ff', hit: 0xffd0f6, miss: 0x2bf0ff, screen: 'rgba(255,43,214,0.16)', num: '#2bf0ff', numShadow: '0 0 8px #ff2bd6, 0 0 2px #2a0030, -1px -1px 0 #14001a, 1px 1px 0 #14001a', scramble: '▓▒░█■01' },
  web:   { chars: '╳✕+',   glow: '#ff2020', fill: '#ff8a8a', hit: 0xffc0c0, miss: 0xff4040, screen: 'rgba(255,30,30,0.16)', num: '#ff4040', numShadow: '0 0 8px #ff1010, 0 0 2px #3a0000, -1px -1px 0 #1a0000, 1px 1px 0 #1a0000', scramble: '╳✕+0123' },
  card:  { chars: '♠♥♣♦', glow: '#ff2020', fill: '#ff8a8a', hit: 0xffd0d0, miss: 0xff6a78, screen: 'rgba(255,40,50,0.16)', num: '#ff4a56', numShadow: '0 0 8px #ff1010, 0 0 2px #3a0000, -1px -1px 0 #1a0000, 1px 1px 0 #1a0000', scramble: '♠♥♣♦A' },
  angler: { chars: '◦°○', glow: '#4af0d8', fill: '#c8fff6', hit: 0xc8fff6, miss: 0x4af0d8, screen: 'rgba(74,240,216,0.14)', num: '#8afff0', numShadow: '0 0 8px #1ac8b0, 0 0 2px #00302c, -1px -1px 0 #001a18, 1px 1px 0 #001a18', scramble: '◦°○01' },
  thorn: { chars: '✦✧+', glow: '#5aff3a', fill: '#c8ff9a', hit: 0xd8ffb0, miss: 0x7ad04a, screen: 'rgba(90,255,60,0.14)', num: '#9aff6a', numShadow: '0 0 8px #3aff1a, 0 0 2px #0a3a00, -1px -1px 0 #021a00, 1px 1px 0 #021a00', scramble: '✦✧+0123' },
  origami: { chars: '◇◆△▲', glow: '#9ad0ff', fill: '#ffffff', hit: 0xeaf4ff, miss: 0x9ad0ff, screen: 'rgba(160,210,255,0.16)', num: '#e8f4ff', numShadow: '0 0 8px #4a90ff, 0 0 2px #06163a, -1px -1px 0 #06163a, 1px 1px 0 #06163a', scramble: '◇◆△▲0123' },
  glitchcube: { chars: '▓▒░█■', glow: '#a04bff', fill: '#2bf0ff', hit: 0xe0d0ff, miss: 0x2bf0ff, screen: 'rgba(160,75,255,0.16)', num: '#c7a0ff', numShadow: '0 0 8px #a04bff, 0 0 2px #1a0040, -1px -1px 0 #0a0020, 1px 1px 0 #0a0020', scramble: '▓▒░█■0123' },
};
const _hackGlyphs = {};
function _hackGlyph(ch, S) {
  const key = S.glow + S.fill + ch; if (_hackGlyphs[key]) return _hackGlyphs[key];
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.font = 'bold 54px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = S.glow; x.shadowBlur = 10; x.fillStyle = S.fill; x.fillText(ch, 32, 36); x.fillText(ch, 32, 36);
  return _hackGlyphs[key] = new THREE.CanvasTexture(c);
}
let _coinTex = null;
function _coinTexture() {                                                                // a gold coin with a $ on it, face on
  if (_coinTex) return _coinTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(24, 22, 4, 32, 32, 30); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.55, '#ffc928'); g.addColorStop(1, '#a86a00');
  x.fillStyle = g; x.beginPath(); x.arc(32, 32, 29, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#7a4a00'; x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 24, 0, Math.PI * 2); x.stroke();
  x.font = 'bold 34px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#8a5200'; x.fillText('$', 33, 35);
  return _coinTex = new THREE.CanvasTexture(c);
}
// Pictures that fly out of a hit, fall, and fade: coins (they flip: the width shuts and opens), ice (it turns), the letters of a skin (they change as they fly).
// One list, moved with the match. up, sized and lasts are [at least, and up to so much more]; `slows` is what the air takes a second, `solid` the share of its life before it fades.
const SPRAYS = {
  coins: { picture: () => _coinTexture(), up: [.7, .8], sized: [.75, .5], lasts: [.8, .5], falls: 10, slows: .9, solid: .7, flips: true },
  ice: { picture: () => _iceTexture(), up: [.5, .9], sized: [.6, .9], lasts: [.7, .6], falls: 11, slows: .6, solid: .65, turns: 14, wide: .55 },
  letters: { picture: S => _hackGlyph(S.chars[Math.floor(Math.random() * S.chars.length)], S), up: [.4, 1], sized: [.7, .6], lasts: [.7, .6], falls: 1.2, slows: 2.4, solid: .55, changes: true },
};
const _sprays = [], _some = ([least, more]) => least + Math.random() * more;
function _sprayOut(kind, pos, n, spread, up, life, size, style) {
  if (window.PVP_BATTLE_SIM?.lowEffects) return;
  const K = SPRAYS[kind];
  for (let i = 0; i < n; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.picture(style), transparent: true, depthWrite: false, rotation: K.turns ? Math.random() * 6.28 : 0 })), tall = size * _some(K.sized), wide = tall * (K.wide || 1);
    sp.scale.set(wide, tall, 1); sp.position.copy(pos); scene.add(sp);
    _sprays.push({ K, sp, wide, style, age: 0, life: life / 1000 * _some(K.lasts), v: new THREE.Vector3((Math.random() - .5) * spread, up * _some(K.up), (Math.random() - .5) * spread), turn: (Math.random() - .5) * (K.turns || 0), beat: 14 + Math.random() * 10, next: 0 });
  }
  while (_sprays.length > 220) _dropSpray(_sprays.shift());
}
function _dropSpray(p) { scene.remove(p.sp); p.sp.material.dispose(); }
function _updateSprays(dt) {
  for (let i = _sprays.length - 1; i >= 0; i--) {
    const p = _sprays[i], { K, sp, v } = p, t = (p.age += dt) / p.life;
    if (t >= 1) { _dropSpray(p); _sprays.splice(i, 1); continue; }
    v.multiplyScalar(Math.exp(-K.slows * dt)); v.y -= K.falls * dt; sp.position.addScaledVector(v, dt); sp.material.rotation += p.turn * dt;
    if (K.flips) sp.scale.x = p.wide * Math.max(.08, Math.abs(Math.cos(t * p.beat)));
    if (K.changes && p.age > p.next) { p.next = p.age + .066; sp.material.map = K.picture(p.style); }
    sp.material.opacity = t < K.solid ? 1 : (1 - t) / (1 - K.solid);
  }
}
function _coinBurst(pos, ...how) { _sprayOut('coins', pos, ...how); }
function _iceBurst(pos, ...how) { _sprayOut('ice', pos, ...how); }
let _iceTex = null;
function _iceTexture() {                                                                 // a cut ice shard (a long diamond with a bright facet), face on
  if (_iceTex) return _iceTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.beginPath(); x.moveTo(32, 2); x.lineTo(46, 32); x.lineTo(32, 62); x.lineTo(18, 32); x.closePath();
  const g = x.createLinearGradient(18, 0, 46, 0); g.addColorStop(0, 'rgba(120,205,255,0.95)'); g.addColorStop(0.5, 'rgba(235,252,255,1)'); g.addColorStop(1, 'rgba(150,220,255,0.9)');
  x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 2; x.stroke();
  x.beginPath(); x.moveTo(32, 2); x.lineTo(32, 62); x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 1; x.stroke();
  return _iceTex = new THREE.CanvasTexture(c);
}
let _frostEl = null, _frostTex = null, _frostTimer = 0;
function _frostTexture() {                                                              // a window in winter: white at the rim, grown inwards in needles and feathers, clear in the middle
  if (_frostTex) return _frostTex;
  const W = 960, H = 540, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), some = (a, b) => a + Math.random() * (b - a);
  const g = x.createRadialGradient(W / 2, H / 2, H * .34, W / 2, H / 2, W * .6);
  g.addColorStop(0, 'rgba(214,240,255,0)'); g.addColorStop(.5, 'rgba(220,242,255,.2)'); g.addColorStop(.78, 'rgba(232,248,255,.6)'); g.addColorStop(1, 'rgba(250,254,255,.96)');
  x.fillStyle = g; x.fillRect(0, 0, W, H); x.lineCap = 'round';
  const needle = (px, py, a, long, wide, o) => { x.lineWidth = wide; x.strokeStyle = `rgba(255,255,255,${o})`; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * long, py + Math.sin(a) * long); x.stroke(); };
  for (let i = 0; i < 900; i++) {
    const t = some(0, 6.2832), k = Math.min(W / 2 / Math.max(1e-6, Math.abs(Math.cos(t))), H / 2 / Math.max(1e-6, Math.abs(Math.sin(t)))) * (1 - Math.random() ** 2.2 * .34), px = W / 2 + Math.cos(t) * k, py = H / 2 + Math.sin(t) * k;
    const a = t + Math.PI + some(-.5, .5), long = some(10, 46), o = some(.12, .5); needle(px, py, a, long, some(.5, 1.5), o);
    if (i % 2) for (let n = 0; n < 6; n++) { const u = some(.2, 1); needle(px + Math.cos(a) * long * u, py + Math.sin(a) * long * u, a + (n % 2 ? 1 : -1) * some(.7, 1.1), long * some(.12, .3), .6, o); }
  }
  _frostTex = c.toDataURL('image/png');
  return _frostTex;
}
function frostPane(much, ms) {                                                           // ...over the edge of YOUR screen: how much of it (0 to 1), and how long it takes to come or go
  const k = much * Math.min(1, typeof gameplaySettingMult === 'function' ? gameplaySettingMult('screenFx') : 1); clearTimeout(_frostTimer);
  if (!_frostEl) {
    if (!(k > 0)) return;
    _frostEl = document.createElement('div'); _frostEl.id = 'frost-edge';
    _frostEl.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:7;opacity:0;background:url(${_frostTexture()}) center/100% 100% no-repeat;`;
    document.body.appendChild(_frostEl);
  }
  _frostEl.style.transition = `opacity ${Math.round(ms)}ms ease-${k > 0 ? 'out' : 'in'}`; _frostEl.style.opacity = String(k);
}
function _frostEdge(ms = 1300) {                                                        // for a moment (when somebody's Frost skin hits you): in fast, out slow; nothing more, it does not slow you
  frostPane(1, 120); _frostTimer = setTimeout(() => frostPane(_frostMuch, ms * .7), Math.round(ms * .3));
}
function _hackDigits(pos, n, spread, up, life, size, style = 'hack') {
  const S = HIT_STYLES[style] || HIT_STYLES.hack;
  if (S.coins) return _coinBurst(pos, n, spread, up, life, size);
  if (S.void) return;
  if (S.shards) return _iceBurst(pos, n, spread, up, life, size);
  _sprayOut('letters', pos, n, spread, up, life, size, S);
}
let _hackFxAt = 0; const _hackFxPos = new THREE.Vector3();
// 🕳️ A hit by the Oblivion Railgun: a black ball that closes in on itself at the point of impact, a white ring that is drawn in after it, and specks pulled into the middle.
function _voidHit(pos, onTarget) {
  const R = onTarget ? .30 : .14, life = onTarget ? .3 : .2, turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, 0)), way = new THREE.Vector3();
  PVP_SPECKS.add('puff', { at: pos, size: R * 1.5, color: 0x000000, life, grow: .06, hold: .6 }); PVP_SPECKS.add('puff', { at: pos, size: R, color: 0x000000, life, grow: .06, hold: .6 });
  PVP_SPECKS.add('ring', { at: pos, turn, size: R * 2.5, color: 0xeef4ff, alpha: .9, life, grow: .04, glow: true });
  for (let i = 0; i < (onTarget ? 9 : 4); i++) { way.randomDirection().multiplyScalar(R * (2.2 + Math.random() * 1.6)); PVP_SPECKS.add('chip', { at: pos.clone().add(way), v: way.clone().multiplyScalar(-1 / life), size: .03, life, hold: .9 }); }
}
function skinHitFX(kind, pos, onTarget, normal = null, b = null) {            // normal: of the wall it struck; b: the round
  const S = HIT_STYLES[kind];
  if (!S || !pos) return;
  if (onTarget) { const t = performance.now(); if (t - _hackFxAt < 60 && _hackFxPos.distanceToSquared(pos) < 0.25) return; _hackFxAt = t; _hackFxPos.copy(pos); }   // a hit reaches here from the round and from the damage number: one burst
  if (S.hits) { S.hits(pos, onTarget, normal, b); if (onTarget) flashScreen(S.screen, 110); return; }      // (one that brings its own: negative.js)
  if (S.void) { _voidHit(pos, onTarget); if (onTarget) { try { flashScreen(S.screen, 130); } catch (e) {} } return; }
  PVP_SPECKS.add('puff', { at: pos, size: onTarget ? .22 : .1, color: onTarget ? S.hit : S.miss, alpha: onTarget ? .95 : .55, life: onTarget ? .19 : .12, grow: 4, glow: true });
  if (onTarget) { try { flashScreen(S.screen, 110); } catch (e) {} }
  if (S.coins) _coinBurst(pos, onTarget ? 9 : 4, onTarget ? 3.4 : 2.2, onTarget ? 3.0 : 1.8, onTarget ? 760 : 520, onTarget ? 0.2 : 0.14);
  else if (S.shards) _iceBurst(pos, onTarget ? 14 : 6, onTarget ? 3.6 : 2.2, onTarget ? 2.4 : 1.4, onTarget ? 720 : 480, onTarget ? 0.2 : 0.14);
  else _hackDigits(pos, onTarget ? 16 : 7, onTarget ? 4.2 : 2.6, onTarget ? 2.6 : 1.4, onTarget ? 620 : 420, onTarget ? 0.26 : 0.18, kind);
}
// ...and the damage counter of a Hacker Pistol hit: green, scrambling digits for a quarter of a second, then the real number.
// Whatever carries a hit look (a gun's skin, the grenade's, the axe's): its entry in _modelSkinLook, by the id the hit is reported under. The axe's combo moves are the axe's.
const _LOOK_OF = { axe_upper: 'combat_axe', axe_airwhirl: 'combat_axe', axe_chop: 'combat_axe', fists_uppercut: 'fists', fists_cross: 'fists' };
// The style (a HIT_STYLES key) of the hit look the thing in your hand wears, or null; the skin id behind it; and the style of a skin id somebody else sent.
function _hitKind(weaponId) { try { const L = weaponId && (_modelSkinLook[weaponId] || _modelSkinLook[_LOOK_OF[weaponId]]); return (L && HIT_STYLES[L.hit] && L.hit) || null; } catch (e) { return null; } }
function _skinHitId(weaponId) { try { const wrap=wrapIdFor(weaponId);if(WEAPON_SKINS_BY_ID[wrap]?.blackout)return wrap;const L = weaponId && (_modelSkinLook[weaponId] || _modelSkinLook[_LOOK_OF[weaponId]]); return (L && (HIT_STYLES[L.hit] || L.finisher) && L.skinId) || null; } catch (e) { return null; } }
function _hasSkinFinisher(id) { return !!(_hitKindOfSkin(id)||skinLookById(id)?.finisher); }
let _hitKindById = null;
function _hitKindOfSkin(id) {
  if (typeof id !== 'string') return null;
  try {
    if (!_hitKindById) { _hitKindById = new Map(); for (const m of [...MODEL_SKINS, ...SUPPORT_MODEL_SKINS, ...MELEE_MODEL_SKINS]) if (m.look?.hit) _hitKindById.set(m.id, m.look.hit); }
    const kind = _hitKindById.get(id); return HIT_STYLES[kind] ? kind : null;      // (a style may come with the skins, later: clockwork-requiem.js)
  } catch (e) { return null; }
}
function _othersSkinHit(data) {                                            // somebody else's hit with a skin that has a hit look: the flash on the victim (the shooter's own screen does its own, see hitFeedback)
  const kind = data && data.shooterId && data.shooterId !== myId ? _hitKindOfSkin(data.skin) : null;
  if (!kind) return;
  // What this hit took off, from the health the victim had a moment ago: the same scrambling number the shooter sees over the victim.
  const prevHp = players[data.targetId]?.hp ?? (typeof gameBots !== 'undefined' ? gameBots.find(b => b.id === data.targetId)?.hp : undefined);
  const dmg = Number.isFinite(prevHp) && Number.isFinite(data.hp) ? Math.round(prevHp - data.hp) : 0;
  if (data.targetId === myId) {                                                                              // it is you they hit: a blink of its colour, and the number on you
    try { if (kind === 'frost') _frostEdge(); else flashScreen(HIT_STYLES[kind].screen, 110); } catch (e) {}          // (frost grows over the screen edge for a moment instead of a blink)
    try { _selfSkinDamage(kind, dmg); } catch (e) {}
    return;
  }
  const mesh = remoteMeshes[data.targetId]; if (!mesh || !mesh.visible) return;
  skinHitFX(kind, mesh.position.clone().setY(mesh.position.y + 1.2), true);
  if (dmg > 0) { try { trackTotalDamage('o_' + data.targetId, dmg, mesh, null, null, kind); } catch (e) {} }   // a bystander sees the damage counter too (own tracker: it never mixes with the one for my own shots)
}
// The counter on the one who is being hit: a running total in the hit look's colour that scrambles before it settles, under the crosshair.
let _selfDmg = { total: 0, last: 0, el: null };
function _selfSkinDamage(kind, dmg) {
  if (!(dmg > 0)) return;
  const now = performance.now();
  if (now - _selfDmg.last > 3000) _selfDmg.total = 0;
  _selfDmg.total += dmg; _selfDmg.last = now;
  if (!_selfDmg.el || !_selfDmg.el.isConnected) {
    const el = document.createElement('div');
    el.setAttribute('style', DMG_TOTAL_STYLE.replace('transform:translate(-50%,-100%)', 'transform:translate(-50%,0)') + ';left:50%;top:58%');
    document.body.appendChild(el);
    _selfDmg.el = el;
  }
  const el = _selfDmg.el, total = _selfDmg.total;
  el.style.opacity = '1';
  _hackFlicker(el, () => '-' + total, kind);
  clearTimeout(_selfDmg.t);
  _selfDmg.t = setTimeout(() => { if (el.isConnected) el.remove(); _selfDmg.el = null; }, 3000);
}
function _hackFlicker(el, real, style = 'hack') {                // real: a string, or a function giving it (a running total may have moved on)
  const S = HIT_STYLES[style] || HIT_STYLES.hack;
  const ms = 220 + Math.random() * 90, t0 = performance.now(), final = () => String(typeof real === 'function' ? real() : real);
  el.style.color = S.num; el.style.textShadow = S.numShadow;
  if (!S.scramble) return;                                       // (frost: the number is the number, in ice)
  const token = el._hackToken = {};
  const step = () => {
    if (el._hackToken !== token || !el.isConnected) return;
    if (performance.now() - t0 >= ms) { el.textContent = final(); return; }
    let t = ''; const n = Math.max(2, final().length); for (let i = 0; i < n; i++) t += S.scramble[Math.floor(Math.random() * S.scramble.length)];
    el.textContent = t; setTimeout(step, 40);
  };
  step();
}
function _buildFlare(tint, r) {                                  // a burning flare: a red body, a white-hot tip and a glow
  const P=_projCache('burning-flare',()=>({
    body:new THREE.CylinderGeometry(.047,.047,.20,10),tip:new THREE.CylinderGeometry(.049,.047,.042,10),
    shell:new THREE.MeshPhongMaterial({color:0x953420,shininess:65}),hot:new THREE.MeshBasicMaterial({color:0xfff3d2,toneMapped:false}),
    glow:new THREE.SpriteMaterial({map:_glowSpriteTex(),color:0xff4a14,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false})}));
  const g=new THREE.Group(),body=new THREE.Mesh(P.body,P.shell),tip=new THREE.Mesh(P.tip,P.hot);tip.position.y=.12;g.add(body,tip);
  const glow=new THREE.Sprite(P.glow);glow.position.y=.14;glow.scale.setScalar(.8);g.add(glow);g._flareGlow=glow;
  g._alignToDir=true;g.userData.burningFlare=true;return g;
}
function makeBulletMesh(color, size, weaponId, own, lookArg) {
  if (weaponId === 'flare') return _buildFlare(color, size);
  if (weaponId === 'spear_throw') return _shotLook('spear');
  const r = size || 0.04;
  const weapon = (typeof WEAPONS !== 'undefined') ? WEAPONS.find(w => w.id === weaponId) : null;
  // A model skin can say what its rounds look like. Only for bullets YOU fire:
  // an enemy carrying the same weapon is carrying THEIR skin, not yours, and
  // the server never hears about any of this.
  const look = lookArg || (own && typeof _modelSkinLook !== 'undefined' ? _modelSkinLook[weaponId] : null);
  if (look && look.bulletColor !== undefined) color = look.bulletColor;
  if (look && look.shot) return _skinShotMesh(look.shot, r);               // a skin with a round of its own (SKIN_SHOT)
  if (look && look.rainbow) color = new THREE.Color().setHSL(Math.floor(((performance.now() / 1000) * 0.6 % 1) * 24) / 24, 1, 0.55).getHex();
  const kind = (look && look.projectile) || projectileKind(weaponId, weapon);
  if (kind === 'apex_dark_matter') { const g = new THREE.Group(); g._apexTrail = true; return g; }
  if (kind === 'wave') return _buildWaveShot(color, r);
  if (kind === 'legend_arrow') return _buildLegendArrow(color, r);
  if (kind === 'water_balloon' && window.PVP_WATER) return PVP_WATER.round(r, own);
  if (kind === 'melon' && window.PVP_MELON) return PVP_MELON.round(r);
  if (kind === 'antimatter' && window.PVP_NEGATIVE) return PVP_NEGATIVE.round(r);
  if (kind === 'neko' && window.PVP_NEKO) return PVP_NEKO.round(weaponId);
  if (kind === 'iceball') return window.PVP_ICE?.ball(r, color) || _shotLook('ice', color, r * .5);
  if (kind === 'toy_brick') color = [0xd62b2b, 0x1f63c9, 0xf6c71d, 0x2e9e46][Math.floor(Math.random() * 4)];
  if (kind === 'bolt' && weaponId === 'harpoon_gun' && !look) color = 0xf5801a;                       // the harpoon's arrows have the orange vanes of the ones on the rack
  if (SHOT_LOOKS[kind]) return _shotLook(kind, color, r);
  // 'bullet' — a metal round: the cartridge itself, trailing its afterburn (see _bulletFor).
  const tint = color || 0xff8a1e;
  const rifle = /\bAR\b|Rifle|Sniper|Marksman|LMG|\bMG\b|Gatling|Anti-Materiel|Chain Gun|Mounted|Battle|Heavy/i.test((weapon && weapon.type) || '');
  if (window.PVP_COMBAT_FX && window.PVP_COMBAT_FX.tracer === 'streak' && window.PVP_COMBAT_FX.buildStreak) return window.PVP_COMBAT_FX.buildStreak(tint, r, rifle, window.PVP_COMBAT_FX.hot(weaponId));   // the thin warm-white tracer (combat-visuals.js); 'classic' keeps the cartridge below
  const p = _bulletFor(tint, r, rifle);
  const g = new THREE.Group();
  // local +Y is the flight direction (spawnLocalBullet turns it); the bullet's base sits behind the origin, its tip ahead
  const trail = new THREE.Group();
  trail.add(new THREE.Mesh(p.outerGeo, p.outerMat), new THREE.Mesh(p.coreGeo, p.coreMat));
  trail.position.y = -(p.Lc + 0.0);
  g.add(trail);
  const casing = new THREE.Mesh(p.caseGeo, p.caseMat); casing.position.y = -p.Lc; g.add(casing);
  const nose = new THREE.Mesh(p.noseGeo, p.noseMat); g.add(nose);
  if (rifle) { const tip = new THREE.Mesh(p.tipGeo, p.tipMat); tip.position.y = p.Lb - p.R * 0.55; g.add(tip); }
  g._alignToDir = true;
  g._growTrail = trail;   // the afterburn lengthens out of the muzzle (see updateBullets) instead of starting as a rod pointing back at you
  return g;
}

