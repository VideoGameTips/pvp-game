// ── Pointer Lock / ADS / Camera ────────────────────────────────────────────
let pointerLocked = false;
const euler = new THREE.Euler(0,0,0,'YXZ');
const SENS = 0.002;
// 📸 Fire shake: a real camera punch on every shot, not just the viewmodel
// wobble kickWeaponVisual() does. Same decay pattern as the aim-recoil system
// (add, then bleed back the same amount you added) but a much faster recover
// rate — this snaps back almost immediately instead of climbing, so it reads
// as an impact, not a second recoil pattern stacked on the first.
let _shakePitch = 0, _shakeYaw = 0;
const ADS_RECOIL_DAMPING = {
  aimPitch: 0.24,
  aimYaw: 0.42,
  shakePitch: 0.24,
  shakeYaw: 0.42,
  gunUp: 0.18,
  gunBack: 0.30,
  gunTilt: 0.38,
  gunSide: 0.48,
  fov: 0.28,
};
function addFireShake(strength) {
  const mult = gameplaySettingMult('cameraShake');
  if (mult <= 0) return;
  const mag = Math.min(hyperrealisticOn() ? 0.020 : 0.010, (strength || 1) * mult * 0.0034);
  const pitchDamp = isADS ? ADS_RECOIL_DAMPING.shakePitch : 1;
  const yawDamp = isADS ? ADS_RECOIL_DAMPING.shakeYaw : 1;
  // Less of the shot goes UP (was 0.72-1.34 of mag): a real gun shoves back into the
  // shoulder first, and a camera that jumps upward on every round reads as a toy.
  // The push-back itself is the viewmodel's z kick and the small FOV punch.
  // It does not build up: the shake still outstanding plus this shot's is never more than SHAKE_CAP, so a fast
  // gun is a steady small tremble and not a view that climbs.
  const SHAKE_CAP = hyperrealisticOn() ? 0.012 : 0.0065;
  let dp = mag * (0.38 + Math.random() * 0.34) * pitchDamp;
  let dy = (Math.random() - 0.5) * mag * 1.05 * yawDamp;
  dp = Math.max(0, Math.min(dp, SHAKE_CAP - _shakePitch));
  dy = Math.max(-SHAKE_CAP - _shakeYaw, Math.min(SHAKE_CAP - _shakeYaw, dy));
  euler.x += dp; euler.y += dy;
  euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x));
  camera.quaternion.setFromEuler(euler);
  _shakePitch += dp; _shakeYaw += dy;
}
function updateFireShake(dt) {
  if (!_shakePitch && !_shakeYaw) return;
  const k = Math.min(1, 16 * dt);
  const dp = _shakePitch * k, dy = _shakeYaw * k;
  euler.x -= dp; euler.y -= dy;
  _shakePitch -= dp; _shakeYaw -= dy;
  if (Math.abs(_shakePitch) < 1e-5) _shakePitch = 0;
  if (Math.abs(_shakeYaw) < 1e-5) _shakeYaw = 0;
  euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x));
  camera.quaternion.setFromEuler(euler);
}
const ARROW_SENS = 0.03;

document.addEventListener('pointerlockchange', () => {
  pointerLocked = document.pointerLockElement === renderer.domElement;
});
// ── 🔫 Recoil ───────────────────────────────────────────────────────────────
// There was none, anywhere. Every weapon in the game fired perfectly flat, and
// the only thing separating an accurate gun from a sloppy one was its spread
// value — which is a random scatter, not a climb you can learn and pull down
// against. Recoil moves the AIM, not just the picture: the kick goes into the
// same euler the mouse drives, so the rounds go where the muzzle went.
//
// A weapon opts in with recoil: { up, side, climb, max, recover, adsMult }.
//   up      radians of pitch per shot
//   side    random horizontal kick, +/- this
//   climb   how much each consecutive shot adds to the kick (the walk)
//   max     ceiling on that multiplier, so it settles instead of running away
//   recover fraction of the accumulated kick pulled back per second
let _recoilPitch = 0, _recoilYaw = 0, _recoilShots = 0, _recoilLastShot = 0, _recoilRecover = 7;
// Decaying measure of how hard the player is currently dragging the aim
// DOWN (opposite the climb). Fed by real mousemove input, drained fast when
// you stop — so only active, sustained counter-drag earns a discount on the
// next kick, not a one-time flick or a mouse that's merely sitting still.
let _recoilCounterRate = 0;
let _realismLandKick = 0;
let _lastNearMissAt = 0;
let suppressionLevel = 0, suppressionAt = 0;
const SUPPRESSION_PROJECTILES = new Set(['bullet','slug','pellet','stone']);
function suppressionPass(b, x, y, z, dx, dy, dz, wallT) {
  if (b.isOwn || b._suppressed || inLobby || !match?.active || match.over || isDead) return;
  const shooter = b.botId || b.ownerId;
  if (!shooter || shooter === myId || friendlyFireBlocked(myId, shooter) || (b.botId && b.botTeam !== 'enemy')) return;
  const len = dx*dx + dy*dy + dz*dz;
  if (len < 1e-6) return;
  const eye = (window._crouchEye || PLAYER_EYE_HEIGHT);
  const px = camera.position.x, py = camera.position.y - Math.min(.36, eye*.28), pz = camera.position.z;
  const t = ((px-x)*dx+(py-y)*dy+(pz-z)*dz)/len;
  if (t < 0 || t > 1 || t >= wallT) return;
  const distance = (x+t*dx-px)**2+(y+t*dy-py)**2+(z+t*dz-pz)**2;
  if (distance < .28**2 || distance > 1.65**2 || !SUPPRESSION_PROJECTILES.has(projectileKind(b.weaponId))) return;
  b._suppressed = true;
  const now = performance.now();
  suppressionLevel = Math.min(1.8, suppressionLevel * Math.exp(-(now - suppressionAt)/570) + .38);
  suppressionAt = now;
}
function renderSuppression() {
  const el = document.getElementById('suppression-edge');
  if (!el) return;
  const level = inLobby || isDead || !match?.active || match.over ? 0 : suppressionLevel * Math.exp(-(performance.now()-suppressionAt)/570);
  const opacity = Math.min(.34, Math.max(0,level-.52)*.28) * Math.min(1, gameplaySettingMult('screenFx'));
  if (opacity > .004 || el.style.opacity !== '0') el.style.opacity = opacity > .004 ? String(opacity) : '0';
}
const _gunKick = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };

function realisticRecoilProfile(w) {
  if (!w || w.perfectAccuracy || w.noRecoil || w.slot === 'support') return null;
  const base = w.recoil;
  const strength = weaponKickStrength(w, w.pellets || 1);
  const auto = !!w.auto;
  const derived = base || {
    up: 0.0028 + strength * 0.0038,
    side: 0.0016 + strength * 0.0018,
    climb: auto ? 0.030 + strength * 0.014 : 0.075 + strength * 0.024,
    max: auto ? 1.55 + Math.min(0.45, strength * 0.18) : 1.35 + Math.min(0.35, strength * 0.14),
    recover: auto ? 8.5 : 9.5,
    adsMult: auto ? 0.58 : 0.62,
  };
  const realism = hyperrealisticOn() ? 1.08 : 0.92;
  const playableUp = auto ? 0.0075 : 0.014;
  return {
    up: Math.min(playableUp, (derived.up || 0) * realism),
    side: Math.min(auto ? 0.0065 : 0.010, (derived.side || 0) * (hyperrealisticOn() ? 1.20 : 1.05)),
    climb: Math.min(auto ? 0.058 : 0.135, (derived.climb || 0.05) * (hyperrealisticOn() ? 0.92 : 0.82)),
    max: Math.min(auto ? 1.85 : 1.95, derived.max || 1.7),
    recover: Math.max(6.8, derived.recover || (auto ? 8.5 : 9.5)),
    adsMult: Math.min(derived.adsMult != null ? derived.adsMult : (auto ? 0.58 : 0.62), auto ? 0.52 : 0.56),
  };
}

function addRecoil(w) {
  const rc = realisticRecoilProfile(w);
  if (!rc) return;
  const now = performance.now();
  // A pause lets the muzzle settle: the walk restarts rather than continuing
  // from wherever the last burst left off.
  if (now - _recoilLastShot > 260) _recoilShots = 0;
  _recoilLastShot = now;
  const mult = Math.min(rc.max || 2.5, 1 + _recoilShots * (rc.climb || 0));
  _recoilShots++;
  const ads = isADS ? (rc.adsMult != null ? rc.adsMult : 0.6) : 1;
  const adsPitch = isADS ? ads * ADS_RECOIL_DAMPING.aimPitch : 1;
  const adsYaw = isADS ? ads * ADS_RECOIL_DAMPING.aimYaw : 1;
  // Recoil control: actively dragging the aim down earns a real cut on THIS
  // shot's push, not just a position offset the next shot immediately
  // overwrites. Capped well under 1 so it's a skill discount, not a cheat
  // code — you still have to out-drag an escalating climb, just less badly.
  const control = Math.min(0.6, _recoilCounterRate / ((rc.up || 0.001) * 8));
  const up = (rc.up || 0) * mult * adsPitch * (0.8 + Math.random() * 0.4) * (1 - control);
  const side = (rc.side || 0) * mult * adsYaw * (Math.random() * 2 - 1);
  _recoilRecover = rc.recover || 7;
  euler.x += up; euler.y += side;
  euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x));
  camera.quaternion.setFromEuler(euler);
  _recoilPitch += up; _recoilYaw += side;
}

function updateRecoil(dt) {
  // Fast decay so counter-drag credit reflects "right now", not a stale
  // flick from a second ago — runs even with no active recoil so it never
  // lingers into the next fight.
  if (_recoilCounterRate > 0) _recoilCounterRate = Math.max(0, _recoilCounterRate - _recoilCounterRate * Math.min(1, dt * 10));
  if (!_recoilPitch && !_recoilYaw) return;
  // While the trigger is still down (shots landing inside the same window
  // addRecoil uses to keep the climb going), don't settle at all — recoil
  // should climb continuously and only start recovering once you let go.
  if (performance.now() - _recoilLastShot < 260) return;
  const k = Math.min(1, _recoilRecover * dt);
  const dp = _recoilPitch * k, dy = _recoilYaw * k;
  // Subtract what we put in, so pulling down against the climb leaves the aim
  // BELOW where it started rather than snapping back over your correction.
  euler.x -= dp; euler.y -= dy;
  _recoilPitch -= dp; _recoilYaw -= dy;
  if (Math.abs(_recoilPitch) < 1e-5) _recoilPitch = 0;
  if (Math.abs(_recoilYaw)   < 1e-5) _recoilYaw = 0;
  euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x));
  camera.quaternion.setFromEuler(euler);
}

function registerNearMiss(pos, speed = 120) {
  const now = performance.now();
  if (now - _lastNearMissAt < 130) return;
  _lastNearMissAt = now;
  const loudness = Math.min(1.2, 0.55 + speed / 280);
  playSoundEvent('bullet_whiz', { position: pos, volume: loudness, minGap: 80 });
}

// What a shot knocks out of a wall: sparks, and crumbs of the wall.
function spawnImpactDebris(pos, normal, weaponId) {
  const kind = projectileKind(weaponId, WEAPONS.find(w => w.id === weaponId)), hard = kind === 'slug' || kind === 'rocket' || kind === 'grenade';
  const more = hyperrealismFactor('impact'), count = Math.round((hard ? 16 : 8) * more), longer = hyperrealisticOn() ? 1.2 : 1;
  const at = pos.clone().addScaledVector(normal, 0.035);
  for (let i = 0; i < count; i++) {
    const spark = i < count * 0.45, speed = ((spark ? 4.2 : 2.2) + Math.random() * (hard ? 5.8 : 3.8)) * (0.9 + more * 0.16);
    const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5).normalize().addScaledVector(normal, 0.8).normalize().multiplyScalar(speed);
    PVP_SPECKS.add('chip', { at, v, fall: 4.8 * speed, spin: 13,
      ...(spark ? { size: 0.009, streak: 0.022, color: Math.random() < 0.4 ? 0xfff0c0 : 0xffb347, glow: true, life: (0.16 + Math.random() * 0.12) * longer, hold: 0.4 }
        : { size: 0.012 + Math.random() * 0.020, color: normal.y > 0.65 ? 0x8a7861 : 0xc6b18a, alpha: 0.9, life: 0.48 * longer, hold: 0.5 }) });
  }
  const dust = { at, v: normal.clone().multiplyScalar(0.5), color: normal.y > 0.65 ? 0xa39478 : 0xcfc4ae, alpha: 0.42, life: 0.5 * longer, grow: hard ? 4 : 3 };
  PVP_SPECKS.add('puff', { ...dust, size: hard ? 0.14 : 0.07 });
  PVP_SPECKS.add('puff', { at, size: hard ? 0.20 : 0.10, color: 0xffc266, alpha: 0.9, life: 0.09, grow: 1.6, glow: true });
}

// 🔄 FFA Legend SG8: a full forward flip per shot. The angle is added AFTER the recoil spring has
// moved the model and taken off again BEFORE the next pass, so the spring never chases it.
// A flip is fast off the trigger, runs a little past the full turn, and snaps back.
function gunSpinAngle(m) {
  const sp = m._spinFx;
  if (!sp) return 0;
  const t = (performance.now() - sp.t0) / sp.dur;
  if (t >= 1) { m._spinFx = null; return 0; }
  const over = 0.2, full = Math.PI * 2;
  if (t < 0.7) { const k = t / 0.7; return (full + over) * (1 - Math.pow(1 - k, 3)); }
  const k = (t - 0.7) / 0.3;
  return full + over * (1 - k * k * (3 - 2 * k));
}
let heldWalkLean = 0, weaponReadyUntil = 0;
function heldWeaponReady() {
  return shooting || isADS || performance.now() < weaponReadyUntil || (lastShot > 0 && Date.now()-lastShot < 220);
}
// The stride your arms keep, one for both of them: the free hand swings on it and the weapon hand goes half a step behind.
// `air` and `slide` (0..1) are how far a jump or a slide has taken over from the stride.
var armSwing = { phase: 0, move: 0, air: 0, slide: 0 };
// Your hands in a jump hang on a spring. They stay behind when you push off, float up while you are in the air, and drop when your feet hit the ground: the harder you land, the farther. `y`: metres up. The muzzle goes down with it both ways, so that it never comes before the crosshair, and the thing leans over a little.
var airSwing = { y: 0, v: 0, was: 0, much: 1 };
const AIR_SWING = { stiff: 210, rub: 14, float: .038, push: .098, land: .150, most: .085, up: -1.3, down: 2.1, lean: 2.0, steady: .3 };      // (steady: so much of it is left while you shoot. Through a sight there is none of it)
function updateAirSwing(dt, flying) {
  const S = airSwing, K = AIR_SWING, up = !flying ? 0 : slamState ? slamState.vel : playerYVel, jolt = up - S.was; S.was = up;
  S.much += ((isADS || pilotedVehicle ? 0 : heldWeaponReady() ? K.steady : 1) - S.much) * easeBy(20, dt);
  if (Math.abs(jolt) > 3) S.v -= Math.max(-6, Math.min(16, jolt)) * (flying ? K.push : K.land);                       // (gravity alone changes it by less than that in a frame)
  for (let left = Math.min(.1, Math.max(0, dt)); left > 1e-6; left -= 1 / 120) { const t = Math.min(left, 1 / 120); S.v += (((flying ? K.float : 0) - S.y) * K.stiff - S.v * K.rub) * t; S.y = Math.max(-K.most, Math.min(K.most, S.y + S.v * t)); }
}
function updateHeldWalkLean(dt) {
  const speed = gameStarted && !isDead ? Math.hypot(playerVelocity.x, playerVelocity.z) / 5.2 : 0;
  armSwing.move += (Math.min(1.25, speed) - armSwing.move) * (1 - Math.exp(-Math.max(0, dt) * 8));
  if (armSwing.move > 0.02) armSwing.phase = (armSwing.phase + Math.max(0, dt) * 8.2 * Math.max(0.85, Math.min(1.35, speed))) % (Math.PI * 2);
  else armSwing.phase = 0;
  const sliding = !!(window._slideUntil && Date.now() < window._slideUntil), flying = !!(gameStarted && !isDead && !sliding && !isPlayerGrounded());
  armSwing.slide += ((sliding ? 1 : 0) - armSwing.slide) * Math.min(1, Math.max(0, dt) * 12);
  armSwing.air += ((flying ? 1 : 0) - armSwing.air) * Math.min(1, Math.max(0, dt) * 9);
  updateAirSwing(dt, flying);
  const ready = heldWeaponReady();
  const target = gameStarted && !isDead && !ready ? Math.min(1,Math.hypot(playerVelocity.x,playerVelocity.z)/5.2) : 0;
  heldWalkLean += (target-heldWalkLean)*(1-Math.exp(-Math.max(0,dt)*(ready?30:9)));
  if (target === 0 && heldWalkLean < 0.0001) heldWalkLean = 0;
}
function heldWalkPose(t, phase = 0, oneHanded = false) {
  const vx = playerVelocity.x, vz = playerVelocity.z;
  const moving = Math.min(1, Math.hypot(vx, vz) / 5.2) * (1 - armSwing.air);              // (nobody takes steps in the air)
  const strafe = THREE.MathUtils.clamp((vx * Math.cos(euler.y) - vz * Math.sin(euler.y)) / 5.2, -1, 1);
  const forward = THREE.MathUtils.clamp(-(vx * Math.sin(euler.y) + vz * Math.cos(euler.y)) / 5.2, -1, 1);
  const step = t * 8.2 + phase;
  const side = phase === Math.PI ? -1 : 1;
  if (oneHanded) {
    // Carried in one hand it pumps with that arm: well out and up in front, only a little back behind. heldWalkLean dies away the
    // moment you shoot or aim, so the swing does too. The whole stroke rides a touch high: knives and grenades sit low on the screen,
    // and a deep back swing took them off the bottom of it.
    const stride = heldWalkLean * (1 - armSwing.air) * (1 - armSwing.slide);
    const s = -Math.sin(armSwing.phase) * stride, bounce = Math.abs(Math.cos(armSwing.phase)) * stride;
    return {
      x: -strafe * 0.018 - s * 0.018,
      y: (s > 0 ? s * 0.032 : s * 0.002) + bounce * 0.010 - Math.abs(forward) * 0.006 + heldWalkLean * 0.022,
      z: forward * 0.006 - (s > 0 ? s * 0.068 : s * 0.010) - heldWalkLean * 0.012,
      rx: Math.abs(forward) * 0.010 + (s > 0 ? s * 0.15 : s * 0.025),
      ry: -strafe * 0.045 + heldWalkLean * 0.08 + s * 0.05,
      rz: -strafe * 0.065 - s * 0.06,
    };
  }
  return {
    x: Math.sin(step) * 0.012 * moving - strafe * 0.018 - heldWalkLean * 0.045 * side,
    y: Math.cos(step * 2) * 0.010 * moving - Math.abs(forward) * 0.012 - heldWalkLean * 0.045,
    z: forward * 0.012 + Math.sin(step * 2) * 0.004 * moving - heldWalkLean * 0.020,
    rx: Math.sin(step) * 0.025 * moving + Math.abs(forward) * 0.018 - heldWalkLean * 0.10,
    ry: -strafe * 0.045 + heldWalkLean * 0.60 * side,
    rz: -strafe * 0.065 + Math.sin(step) * 0.025 * moving - heldWalkLean * 0.20 * side,
  };
}
function updateRealismFeedback(dt) {
  const model = weaponModels[currentWeaponIdx];
  if (model?._aimOnlySight) model._aimOnlySight.visible=isADS && !reloading && !_equip;
  if (model && model._spinApplied) {
    if (model.visible && !reloading && activeSlot !== 'melee' && activeSlot !== 'support' && !_equip) model.rotation.x -= model._spinApplied;
    model._spinApplied = 0;
  }
  if (model && model.visible && model._homePos && !reloading && activeSlot !== 'melee' && activeSlot !== 'support') {
    const t = performance.now() * 0.001;
    const ads = isADS ? 0.06 : 1;
    const crouch = (window._crouchEye || 1.65) < 1.4 ? 0.55 : 1;
    const amp = 0.0035 * ads * crouch;
    const ready = heldWeaponReady();
    const solo = freeHandItem() === model;
    const walk = heldWalkPose(t, 0, solo), walkScale = (isADS ? 0.008 : ready ? 0.12 : 1) * crouch;
    const follow = solo ? 22 : 7;             // a one-handed swing is followed closely, or it arrives late and half its size
    const readyBlend = 1-Math.exp(-Math.max(0,dt)*38);
    const aimRotation = isADS ? weaponSightPose(model).rotation : _ZERO3;
    const targetX = model._homePos.x + Math.sin(t * 1.8) * amp + walk.x * walkScale + _gunKick.x;
    const targetY = model._homePos.y + Math.cos(t * 2.2) * amp * 0.65 + walk.y * walkScale - _realismLandKick * 0.035 + _gunKick.y;
    const targetZ = model._homePos.z + walk.z * walkScale + _gunKick.z;
    model.position.x += (targetX - model.position.x) * (ready?readyBlend:Math.min(1, dt * follow));
    model.position.y += (targetY - model.position.y) * (ready?readyBlend:Math.min(1, dt * follow));
    model.position.z += (targetZ - model.position.z) * (ready?readyBlend:Math.min(1, dt * 18));
    model.rotation.x += (aimRotation.x + _gunKick.rx + walk.rx * walkScale - model.rotation.x) * (ready?readyBlend:Math.min(1, dt * 22));
    model.rotation.y += (aimRotation.y + _gunKick.ry + walk.ry * walkScale - model.rotation.y) * (ready?readyBlend:Math.min(1, dt * 18));
    model.rotation.z += (aimRotation.z + _gunKick.rz + walk.rz * walkScale - model.rotation.z) * (ready?readyBlend:Math.min(1, dt * 18));
    if (model._spinFx && !isADS && !_equip) { const sa = gunSpinAngle(model); if (sa) { model.rotation.x += sa; model._spinApplied = sa; } }
  }
  const settle = Math.pow(0.018, dt);
  _gunKick.x *= settle; _gunKick.y *= settle; _gunKick.z *= settle;
  _gunKick.rx *= settle; _gunKick.ry *= settle; _gunKick.rz *= settle;
  if (_realismLandKick > 0) _realismLandKick = Math.max(0, _realismLandKick - dt * 5.5);
  renderSuppression();
}

function weaponKickStrength(w, pellets = 1) {
  if (!w) return 1;
  const projectile = (w.damage || 20) * Math.max(1, pellets || w.pellets || 1);
  const rateLift = w.auto ? 0.82 : 1.12;
  const speedLift = Math.max(0.65, Math.min(1.45, (w.bulletSpeed || 120) / 135));
  return Math.max(0.45, Math.min(2.4, (projectile / 35) * rateLift * speedLift));
}

// Each call ADDS to the accumulator with no cap of its own, so a fast
// automatic (P90, minigun...) can add kick faster than updateRealismFeedback's
// per-frame decay bleeds it off — the gun climbs and keeps climbing for as
// long as the trigger is held, with nothing (unlike the real aim-recoil
// system) the player can do to fight it. Clamp the ACCUMULATED total, not
// just each shot's contribution, so sustained fire settles at a fixed kick
// instead of walking off the top of the screen.
// 🔫 The viewmodel kick is small and it does not stack. It used to add a shot's worth on top of what was still
// there, up to a cap of 0.42 m back and 6-11 degrees of twist, so a fast gun walked the whole model into your
// face and off the edge of the screen and you could not see its details. Now a shot SETS the kick (it is never
// added to what is left of the last one), at about a third of the old size, under a cap that keeps the gun in
// frame: a few centimetres back, a couple of degrees of tilt.
const _GUN_KICK_MAX = { x: 0.016, y: 0.006, z: 0.085, rx: 0.022, ry: 0.026, rz: 0.032 };
const _GUN_KICK_HYPER_MAX = { x: 0.026, y: 0.009, z: 0.125, rx: 0.034, ry: 0.040, rz: 0.048 };
const GUN_KICK_SCALE = 0.34;
// kick = what this shot does; hold = keep whichever is bigger of it and what is still left (never their sum)
function _kickHold(key, v) { _gunKick[key] = Math.abs(v) >= Math.abs(_gunKick[key]) || Math.sign(v) !== Math.sign(_gunKick[key]) ? v : _gunKick[key]; }
let _fovPunch = 0;   // degrees of momentary FOV widening per shot: the camera being shoved back
// 🔭 the SR-X and the Crossbow drop out of the scope the moment they fire: aim again for the next shot
const UNSCOPE_ON_SHOT = new Set(['srx', 'crossbow']);
function kickWeaponVisual(w, pellets = 1) {
  if (isADS && w && UNSCOPE_ON_SHOT.has(w.baseId || w.id)) {                       // (a beat later, so this shot still leaves as a scoped one)
    const idx = currentWeaponIdx; setTimeout(() => { if (isADS && currentWeaponIdx === idx) setADS(false); }, 40);
  }
  { const mm = weaponModels[currentWeaponIdx]; if (mm && mm._mech) mm._mech.kick = 1; }   // bolt / slide cycles
  { const mm = weaponModels[currentWeaponIdx]; if (mm && mm._spinOnFire && !isADS) mm._spinFx = { t0: performance.now(), dur: mm._spinOnFire }; }   // legend SG8 flip
  { const mm = weaponModels[currentWeaponIdx]; if (mm && mm._onFire) { try { mm._onFire(); } catch (e) {} } }   // legend AK embers + heat
  // perfectAccuracy (SR-X): skip camera shake AND the viewmodel wobble. This
  // matters more than the weapon's own spread/recoil fields being zero —
  // addFireShake() below nudges euler.x/y (the actual camera aim) BEFORE
  // tryShoot() reads it back out for the bullet's direction, so even a gun
  // with spread:0 and no recoil object was still firing slightly off from
  // wherever the reticle sat the instant the trigger was pulled.
  if (w?.perfectAccuracy || w?.noRecoil) return;
  const strength = weaponKickStrength(w, pellets);
  // Real camera shake — every gun gets this, not just the viewmodel wobble
  // below. Doesn't need the weapon model to exist, so it runs first.
  addFireShake(strength);
  const model = weaponModels[currentWeaponIdx];
  if (!model || !model._homePos) return;
  const shake = gameplaySettingMult('cameraShake');
  if (shake <= 0) return;
  const hyperKick = hyperrealismFactor('kick');
  const s = strength * shake * hyperKick;
  const side = Math.random() < 0.5 ? -1 : 1;
  const adsGunUp = isADS ? ADS_RECOIL_DAMPING.gunUp : 1;
  const adsGunBack = isADS ? ADS_RECOIL_DAMPING.gunBack : 1;
  const adsGunTilt = isADS ? ADS_RECOIL_DAMPING.gunTilt : 1;
  const adsGunSide = isADS ? ADS_RECOIL_DAMPING.gunSide : 1;
  if (w?.id === 'throwing_knives') {
    _kickHold('z', -Math.min(0.32, 0.16 + s * 0.060) * GUN_KICK_SCALE);
    _kickHold('y', Math.min(0.012, 0.004 + s * 0.002) * GUN_KICK_SCALE);
    _gunKick.x = side * Math.min(0.026, 0.004 + s * 0.004) * GUN_KICK_SCALE;
    _kickHold('rx', -Math.min(0.105, 0.045 + s * 0.010) * GUN_KICK_SCALE);
    if (!isADS) {
      _gunKick.ry = side * Math.min(0.050, 0.016 + s * 0.006) * GUN_KICK_SCALE;
      _gunKick.rz = side * Math.min(0.060, 0.018 + s * 0.007) * GUN_KICK_SCALE;
    }
    _fovPunch = Math.max(_fovPunch, Math.min(0.9, 0.35 * Math.sqrt(Math.max(0.3, s))));
    for (const key of ['x', 'y', 'z', 'rx', 'ry', 'rz']) {
      const max = (hyperrealisticOn() ? _GUN_KICK_HYPER_MAX : _GUN_KICK_MAX)[key];
      _gunKick[key] = Math.max(-max, Math.min(max, _gunKick[key]));
    }
    return;
  }
  // Backwards, not upwards: the gun is driven into your shoulder (z, toward the
  // camera) much harder than before, and climbs (y) and muzzle-flips (rx) much less.
  _kickHold('z', Math.min(0.39, (model._kickZ || 0.015) * (9.2 + s * 3.3)) * adsGunBack * GUN_KICK_SCALE);
  _kickHold('y', Math.min(0.017, 0.0022 + s * 0.0044) * adsGunUp * GUN_KICK_SCALE);
  _gunKick.x = side * Math.min(0.066, 0.008 + s * 0.012) * adsGunSide * GUN_KICK_SCALE;
  _kickHold('rx', Math.min(0.092, 0.012 + s * 0.021) * adsGunTilt * GUN_KICK_SCALE);
  _fovPunch = Math.max(_fovPunch, Math.min(1.4, (isADS ? ADS_RECOIL_DAMPING.fov : 0.55) * Math.sqrt(Math.max(0.3, s))));
  // Down the sights the gun stays LEVEL: it still kicks back and up, but it does not twist or roll,
  // because a canted gun is what covers the ring you are trying to see through.
  if (!isADS) {
    _gunKick.ry = side * Math.min(0.102, 0.014 + s * 0.020) * adsGunTilt * GUN_KICK_SCALE;
    _gunKick.rz = -side * Math.min(0.136, 0.020 + s * 0.026) * adsGunTilt * GUN_KICK_SCALE;
  }
  for (const key of ['x', 'y', 'z', 'rx', 'ry', 'rz']) {
    const max = (hyperrealisticOn() ? _GUN_KICK_HYPER_MAX : _GUN_KICK_MAX)[key];
    _gunKick[key] = Math.max(-max, Math.min(max, _gunKick[key]));
  }
}

document.addEventListener('mousemove', e => {
  if (window.PVP_AIMLAB) return;                    // the aim lab has the mouse
  if (SOCIAL_VIEW.mode) {
    if (pointerLocked && SOCIAL_VIEW.mode === 'free') {
      SOCIAL_VIEW.look.y -= e.movementX * SENS * lookSensMult();
      SOCIAL_VIEW.look.x = THREE.MathUtils.clamp(SOCIAL_VIEW.look.x - e.movementY * SENS * lookSensMult(), -1.5, 1.5);
      SOCIAL_VIEW.camera.quaternion.setFromEuler(SOCIAL_VIEW.look);
    }
    return;
  }
  if ((!pointerLocked && !gameStarted) || isDead) return;
  const lookScale = SENS * lookSensMult();
  const yawStep = e.movementX * lookScale;
  recordKillfeedTurn(yawStep);
  euler.y -= yawStep;
  euler.x -= e.movementY * lookScale;
  euler.x = Math.max(-Math.PI/2.2, Math.min(Math.PI/2.2, euler.x));
  camera.quaternion.setFromEuler(euler);
  // 🎯 Manual aim always wins: while you're moving the mouse, the aim aids yield.
  if (e.movementX || e.movementY) _lastManualAimAt = performance.now();
  // Dragging the aim DOWN (screen-space movementY > 0) is fighting recoil's
  // climb — feed that into the counter-rate addRecoil reads for its discount.
  if (e.movementY > 0) _recoilCounterRate += e.movementY * SENS;
});

// ════════════════════════════════════════════════════════════════════════════
// 🎯 AIM ASSIST SUITE — four independently-toggleable aim aids (Settings → AIM
//   ASSIST). All key off the persisted ASSIST flags; none touch the match system.
//     • autoShoot : crosshair directly on an opponent for 0.01s → auto-fires
//     • aimAssist : opponent on screen → camera drifts to their body at 5°/s
//     • aimbot    : opponent on screen for 0.2s → snaps to them at 50°/s
//     • aiAim     : red dot marks where the opponent is predicted to move next
// ════════════════════════════════════════════════════════════════════════════
// What this browser kept under `key`, or null: never a number, a word or a list where settings should be.
function keptObject(key) {
  let was = null; try { was = JSON.parse(localStorage.getItem(key)); } catch (e) {}
  return was && typeof was === 'object' && !Array.isArray(was) ? was : null;
}
// …laid over the usual ones, leaving out whatever is not of the same kind as the usual one.
const keptOver = (was, usual) => ({ ...usual, ...Object.fromEntries(Object.entries(was || {}).filter(([k, v]) => !(k in usual) || typeof v === typeof usual[k] && (typeof v !== 'number' || Number.isFinite(v)))) });
let ASSIST = keptOver(keptObject('pvp_assist'), { autoShoot: false, aimAssist: false, aimbot: false, aiAim: false });
function saveAssist() { try { localStorage.setItem('pvp_assist', JSON.stringify(ASSIST)); } catch (e) {} }
// 🗄️ Archived for everyone but the admin: the Aim Bot (it snaps your view onto people) and, off a phone, Auto Shoot (it pulls the
// trigger for you). A phone keeps Auto Shoot, where aiming with a thumb is hard enough that it is the fair aid. A flag left ON in
// an old save does nothing: this is checked where it is used, not where it is stored.
function assistAvailable(key) {
  if (currentUser?.isAdmin) return true;
  if (key === 'aimbot') return false;
  if (key === 'autoShoot') return isTouchUI();
  return true;
}
const assistOn = key => !!ASSIST[key] && assistAvailable(key);

let GAMEPLAY_SETTINGS = {
  showFPS: false,
  autoReload: false,
  hyperrealistic: false,
  adsMode: 'toggle',
  cameraShake: 1,
  screenFx: 1,
  touchScale: 1,   // ⚙ → 🎮 CONTROLS → BUTTON SIZE on phones: a slider, 0.7–1.5 (#29)
  touchOpacity: 1, // …→ BUTTON OPACITY: how see-through the touch buttons are
  joySize: 1,      // …→ JOYSTICK SIZE: the floating stick's ring and how far a thumb has to travel
  crouchMode: 'toggle', // …→ CROUCH BUTTON: 'toggle' (tap down, tap up) or 'hold' (down only while touched)
  lookSens: 1,     // ⚙ → LOOK / MOUSE SENSITIVITY, a multiplier of the old fixed speed (#45)
  ambient: 1,      // ⚙ → AMBIENT SOUND: the wind, surf, birds and hum of each map (0 = off)
  weatherFx: true, // ⚙ → WEATHER & PARTICLES: blown sand, snow, ash, rain in the air
  customSkins: false, // ⚙ → PLAYER-MADE SKINS: see the skins other players have painted (OFF unless you turn it on: everyone is in the standard skins)
  music: 0.5,      // ⚙ → MUSIC: the lobby's theme and a few maps' own (0 = off)
  enemyFootsteps: true, // ⚙ → ENEMY FOOTSTEPS: hear other people's steps, from the side they are on
  fov: 75, resScale: 1, fpsCap: 0, brightness: 1, shadows: true, masterVol: 1, sfxVol: 1, perfOverlay: false, settingsPreset: 'custom',   // ⚙ → 🎛 PRESETS & DISPLAY (see DISPLAY_DEFAULTS)
};
try {
  const saved = keptObject('pvp_gameplay_settings');
  GAMEPLAY_SETTINGS = keptOver(saved, GAMEPLAY_SETTINGS);
  // Painted skins used to be on for everybody. A skin is a picture anyone with the admin pixelizer chose to paint, so the
  // default is now off, and once, everybody who had it on from before is set to off (turn it on again in the settings).
  if (!saved || !saved.skinsHiddenByDefault) { GAMEPLAY_SETTINGS.customSkins = false; GAMEPLAY_SETTINGS.skinsHiddenByDefault = true; try { localStorage.setItem('pvp_gameplay_settings', JSON.stringify(GAMEPLAY_SETTINGS)); } catch (e) {} }
  // A phone has the least screen to spare, so the FPS readout starts off there — until
  // someone turns it on in ⚙ (#29). So for whoever is new; on a computer it stays on for those who played before.
  if (!saved || saved.showFPS === undefined) {
    GAMEPLAY_SETTINGS.showFPS = !!saved && !(navigator.maxTouchPoints > 0 || 'ontouchstart' in window);
  }
  // …and reloads by itself: with a thumb on FIRE, reaching for ↻ costs the fight (#34).
  if (!saved || saved.autoReload === undefined) {
    GAMEPLAY_SETTINGS.autoReload = (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);
  }
} catch (e) {}
// Aim speed was fixed (SENS for the mouse, TOUCH_SENS for a thumb) — every hand is different (#45).
function lookSensMult() {
  const v = Number(GAMEPLAY_SETTINGS.lookSens);
  return Number.isFinite(v) ? Math.max(0.3, Math.min(2.5, v)) : 1;
}
const _touchNum = (v, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : 1; };
function joySizeMult() { return _touchNum(GAMEPLAY_SETTINGS.joySize, 0.7, 1.6); }
// The three CSS variables the touch layout reads (index.html): --tbs size, --tbo opacity, --tjs joystick.
function applyTouchScale() {
  const root = document.documentElement.style;
  // The button clusters are 250 px tall, so a short screen caps the size instead of pushing buttons off it.
  const room = Math.max(0.7, window.innerHeight * 0.95 / 250);
  root.setProperty('--tbs', Math.min(_touchNum(GAMEPLAY_SETTINGS.touchScale, 0.7, 1.5), room));
  root.setProperty('--tbo', _touchNum(GAMEPLAY_SETTINGS.touchOpacity, 0.3, 1));
  root.setProperty('--tjs', joySizeMult());
}
function saveGameplaySettings() {
  try { localStorage.setItem('pvp_gameplay_settings', JSON.stringify(GAMEPLAY_SETTINGS)); } catch (e) {}
}
function fixedKitModeActive() {
  return !!(selectedModeConfig?.fixedKit || match?.cfg?.fixedKit);
}
function m4TowerModeActive() {
  return selectedModeConfig?.fixedKit === 'm4_tower' || match?.cfg?.fixedKit === 'm4_tower';
}
function hyperrealisticOn() {
  return m4TowerModeActive() || !!GAMEPLAY_SETTINGS.hyperrealistic;
}
function hyperrealismFactor(key = 'all') {
  if (!hyperrealisticOn()) return 1;
  if (key === 'cameraShake') return 2.55;
  if (key === 'screenFx') return 1.85;
  if (key === 'impact') return 1.9;
  if (key === 'audio') return 1.45;
  if (key === 'muzzle') return 1.55;
  if (key === 'kick') return 1.65;
  return 1.6;
}
function gameplaySettingMult(key) {
  const v = Number(GAMEPLAY_SETTINGS[key]);
  const base = Number.isFinite(v) ? Math.max(0, Math.min(1.5, v)) : 1;
  if (key === 'cameraShake' || key === 'screenFx') return base * hyperrealismFactor(key);
  return base;
}
function scaleCssAlpha(cssColor, mult) {
  if (mult >= 0.99) return cssColor;
  if (mult <= 0) return null;
  return String(cssColor).replace(/rgba\(([^,]+),([^,]+),([^,]+),([^)]+)\)/i, (_, r, g, b, a) =>
    `rgba(${r},${g},${b},${Math.max(0, Math.min(1, parseFloat(a) * mult)).toFixed(3)})`);
}

const _assistVel = new Map();   // entityId → { x, z, vx, vz } smoothed velocity (units/s)
let _lastManualAimAt = 0;       // perf.now() of the player's last mouse-look input
let _aimbotTimer = 0;           // seconds an opponent has been on screen (aimbot warm-up)
let _autoShootTimer = 0;        // seconds the crosshair has been on an opponent
let _aiAimDot = null;           // red prediction marker mesh

function _getAiAimDot() {
  if (!_aiAimDot) {
    _aiAimDot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xff2222, depthTest: false, transparent: true, opacity: 0.92 }));
    _aiAimDot.renderOrder = 1000; _aiAimDot.visible = false; scene.add(_aiAimDot);
  }
  return _aiAimDot;
}
// All current opponents (enemy bots + non-teammate humans) with a chest-height aim point.
function _assistEnemies() {
  const out = [];
  for (const bot of gameBots) {
    if (bot.dead || bot.team === 'ally') continue;
    out.push({ id: bot.id, x: bot.x, z: bot.z, botRef: bot, pos: new THREE.Vector3(bot.x, (bot.y || 0) + 1.0, bot.z) });
  }
  const myTeam = players[myId] && players[myId].team;
  for (const id in players) {
    const p = players[id];
    const body = p.isBot && mpGuest() && remoteMeshes[id];                   // (among real players the host moves the bots: a guest aims at them all the same)
    if (id === myId || p.dead || p.isBot && !body?.visible) continue;
    if (myTeam && p.team === myTeam || mpMatch() && p.team === 'ally') continue;
    out.push({ id, x: p.x, z: p.z, pos: body ? new THREE.Vector3(body.position.x, body.position.y + 1.0, body.position.z) : new THREE.Vector3(p.x, (p.y || 1.65) - 0.5, p.z) });
  }
  return out;
}
// 🎯 Auto Shoot asks a different question from the other aids: not "is an
// opponent near my crosshair" but "is my gun actually POINTING AT them". The old
// answer was a 2.2° cone around ONE point at chest height, so a crosshair sitting
// squarely on a head, an arm or a leg counted as a miss.
//
// This raycasts the real body instead. The rig is head + torso + upper arm +
// forearm + thigh + shin + foot per side, so any limb the ray passes through is a
// hit, at whatever pose the character is in — a bot mid-stride with a leg thrown
// forward is hittable on that leg.
const _autoShootRay = new THREE.Raycaster();
const _autoShootFwd = new THREE.Vector3();
const _autoShootTmpA = new THREE.Vector3();
const _autoShootTmpB = new THREE.Vector3();
const _autoShootTmpC = new THREE.Vector3();
function _rayDistanceToSegment(rayOrigin, rayDir, a, b) {
  // Closest distance between the camera ray and a finite body segment. Based on
  // the standard two-line closest-points solve, clamped so the target side stays
  // on the actual body segment and the camera side stays in front of the player.
  const u = rayDir;
  const v = _autoShootTmpA.copy(b).sub(a);
  const w = _autoShootTmpB.copy(rayOrigin).sub(a);
  const vv = v.dot(v) || 0.0001;
  const uv = u.dot(v);
  const uw = u.dot(w);
  const vw = v.dot(w);
  const denom = vv - uv * uv;
  let t = denom > 0.000001 ? (uv * vw - vv * uw) / denom : -uw;
  t = Math.max(0, t);
  let s = (uv * t + vw) / vv;
  s = Math.max(0, Math.min(1, s));
  // Recompute ray t after clamping the segment parameter.
  t = Math.max(0, u.dot(_autoShootTmpC.copy(a).addScaledVector(v, s).sub(rayOrigin)));
  const pRay = _autoShootTmpB.copy(rayOrigin).addScaledVector(u, t);
  const pSeg = _autoShootTmpC.copy(a).addScaledVector(v, s);
  return { dist: pRay.distanceTo(pSeg), along: t, seg: s };
}
function _autoShootCapsuleHit(e, distToTarget) {
  const baseY = Number.isFinite(e.pos.y) ? e.pos.y - 1.0 : 0;
  const bottom = new THREE.Vector3(e.x, baseY + 0.22, e.z);
  const top = new THREE.Vector3(e.x, baseY + 2.03, e.z);
  const hit = _rayDistanceToSegment(camera.position, _autoShootFwd, bottom, top);
  if (hit.along < 0.5 || hit.along > 95) return false;
  // Real blocky bodies are about 0.55 m wide, but net positions and animation
  // poses lag a little. Add a tiny distance-scaled forgiveness, capped low so
  // it still means "crosshair on the player", not "near the player".
  const radius = Math.min(0.46, 0.30 + distToTarget * 0.003);
  return hit.dist <= radius;
}
function _autoShootLeadPoint(e) {
  const w = effectiveGunStats(currentWeapon || {});
  const speed = Math.max(45, w.bulletSpeed || 120);
  const dx = e.x - camera.position.x, dz = e.z - camera.position.z;
  const travel = Math.min(0.32, Math.hypot(dx, dz) / speed);
  const lead = Math.max(0, travel - 0.02);
  return e.pos.clone().add(new THREE.Vector3((e.vx || 0) * lead, 0, (e.vz || 0) * lead));
}
function _pickAutoShootTarget(enemies) {
  _autoShootFwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
  _autoShootRay.set(camera.position, _autoShootFwd);
  _autoShootRay.far = 95;
  let best = null, bestDist = Infinity;
  let bestCapsule = null, bestCapsuleDist = Infinity;
  for (const e of enemies) {
    // Cheap reject before the expensive part: skip anyone nowhere near the
    // crosshair. Generous (~30°) so it never rejects someone the ray would hit.
    const to = e.pos.clone().sub(camera.position);
    const dist = to.length();
    if (dist < 0.5 || dist > 95) continue;
    if (_autoShootFwd.dot(to.divideScalar(dist)) < 0.90) continue;
    if (!assistTargetSight(e).visible) continue;
    if (_autoShootCapsuleHit(e, dist) && autoShootClear(e) && dist < bestCapsuleDist) {
      bestCapsuleDist = dist; bestCapsule = e;
    }
    const mesh = remoteMeshes[e.id];
    if (!mesh || !mesh.visible) continue;
    // Raycast the body parts only, never the whole group. The floating name tag
    // is a Sprite child, and pointing at someone's label is not pointing at
    // them — worse, THREE's Sprite.raycast dereferences raycaster.camera and
    // throws outright when it is unset, which would take auto-shoot down with it.
    const parts = mesh.children.filter(c => !c.isSprite && c.visible);
    if (!parts.length) continue;
    mesh.updateMatrixWorld(true);                                        // (a far King of the Hill body is not kept worked out: public/koth-crowd.js)
    const hits = _autoShootRay.intersectObjects(parts, true);
    const hit = hits.find(h => h.object && !h.object.isSprite && h.object.visible);
    if (!hit || hit.distance >= bestDist || !autoShootClear(e, hit.point)) continue;
    bestDist = hit.distance; best = { ...e, pos: hit.point.clone() };
  }
  // Union, not replacement. The raycast adds the head, shoulders and arms, which
  // the old centre-point cone missed entirely — but the cone still catches cases
  // the ray does not (it was hitting thighs that the ray currently misses), and
  // dropping it would trade one blind spot for another. Whichever says "on
  // target" wins, so this can only ever widen coverage, never narrow it.
  const fallback = !best && !bestCapsule ? _pickAssistTarget(enemies, 3.0) : null;
  return best || bestCapsule || (fallback && autoShootClear(fallback) ? fallback : null);
}
// Nearest-to-crosshair opponent within `coneDeg` of where you're looking + has LOS.
function _pickAssistTarget(enemies, coneDeg) {
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const cosCone = Math.cos(coneDeg * Math.PI / 180);
  let best = null, bestDot = cosCone;
  for (const e of enemies) {
    const dir = e.pos.clone().sub(camera.position);
    const dist = dir.length();
    if (dist < 0.5 || dist > 90) continue;
    dir.divideScalar(dist);
    const d = fwd.dot(dir);
    if (d <= bestDot) continue;
    if (!assistTargetSight(e).visible) continue;
    bestDot = d; best = e;
  }
  return best;
}
function _angleStep(cur, target, maxStep) {
  let diff = target - cur;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) <= maxStep) return target;
  return cur + Math.sign(diff) * maxStep;
}
// Rotate the view toward a world point at up to `degPerSec`.
function _aimToward(pos, degPerSec, dt) {
  const dx = pos.x - camera.position.x, dy = pos.y - camera.position.y, dz = pos.z - camera.position.z;
  const horiz = Math.hypot(dx, dz) || 0.0001;
  const desiredYaw = Math.atan2(-dx, -dz);
  const desiredPitch = Math.atan2(dy, horiz);
  const maxStep = degPerSec * Math.PI / 180 * dt;
  euler.y = _angleStep(euler.y, desiredYaw, maxStep);
  euler.x = _angleStep(euler.x, desiredPitch, maxStep);
  euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x));
  camera.quaternion.setFromEuler(euler);
}
function _resetAssistTimers() { _aimbotTimer = 0; _autoShootTimer = 0; }

function updateAimAssist(dt) {
  const anyOn = assistOn('autoShoot') || assistOn('aimAssist') || assistOn('aimbot') || assistOn('aiAim');
  if (!anyOn) { if (_aiAimDot) _aiAimDot.visible = false; return; }
  if (isDead || !gameStarted || inLobby || countdownActive || KILLCAM.active || SOCIAL_VIEW.mode) {
    _resetAssistTimers(); if (_aiAimDot) _aiAimDot.visible = false; return;
  }
  const enemies = _assistEnemies();
  const live = new Set();
  for (const e of enemies) {
    live.add(e.id);
    const prev = _assistVel.get(e.id);
    if (prev) {
      const vx = (e.x - prev.x) / Math.max(dt, 0.001), vz = (e.z - prev.z) / Math.max(dt, 0.001);
      e.vx = (prev.vx || 0) * 0.7 + vx * 0.3;
      e.vz = (prev.vz || 0) * 0.7 + vz * 0.3;
    } else { e.vx = 0; e.vz = 0; }
    _assistVel.set(e.id, { x: e.x, z: e.z, vx: e.vx, vz: e.vz });
  }
  for (const id of _assistVel.keys()) if (!live.has(id)) _assistVel.delete(id);

  const wide  = (assistOn('aimAssist') || assistOn('aimbot') || assistOn('aiAim')) ? _pickAssistTarget(enemies, 38) : null;
  const tight = assistOn('autoShoot') ? _pickAutoShootTarget(enemies) : null;
  // While you're actively moving the mouse, the view aids step aside so you keep
  // full manual control (they resume ~150ms after you stop).
  const manualAiming = performance.now() - _lastManualAimAt < 150;

  // Aim Assist — gentle magnetism toward the body
  if (assistOn('aimAssist') && wide && !manualAiming) _aimToward(wide.pos, 5, dt);

  // Aim Bot — after 0.2s of the target on screen, snap toward it fast
  if (assistOn('aimbot') && wide) { _aimbotTimer += dt; if (_aimbotTimer >= 0.2 && !manualAiming) _aimToward(wide.pos, 50, dt); }
  else _aimbotTimer = 0;

  // Auto Shoot — fire 0.01s after the crosshair lands on an opponent. Only with a
  // GUN equipped — never auto-fire the last gun while you're holding a melee/utility
  // (that caused "taser shots coming out of the knife").
  // `tight` is now a real body hit rather than a 2.2° cone around the chest, so
  // any limb under the crosshair counts.
  const gunEquipped = (activeSlot === 'primary' || activeSlot === 'secondary');
  if (assistOn('autoShoot') && tight && gunEquipped) {
    _autoShootTimer += dt;
    if (_autoShootTimer >= 0.006) {
      // A tiny aim settle before the trigger press makes auto-shoot feel less
      // "late" on strafing targets, especially with slower projectiles. It is
      // only applied while the auto-shoot detector is already on the body.
      if (!manualAiming) _aimToward(_autoShootLeadPoint(tight), 220, dt);
      if (autoShootClear(tight)) tryShoot();
    }
  }
  else _autoShootTimer = 0;

  // AI Aim — drop a red dot where the opponent is predicted to be ~0.35s from now
  if (assistOn('aiAim') && wide) {
    const lead = 0.35, dot = _getAiAimDot();
    dot.position.set(wide.x + (wide.vx || 0) * lead, wide.pos.y, wide.z + (wide.vz || 0) * lead);
    dot.visible = true;
  } else if (_aiAimDot) { _aiAimDot.visible = false; }
}

