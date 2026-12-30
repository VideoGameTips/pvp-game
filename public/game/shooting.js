// ── ⏱️ The same game at 30, 60 and 144 frames a second ──
const underfoot = h => camera.position.clone().setY(playerFeetY() + h);        // a spot on the floor you stand on (or are over), h above it
// How far to ease toward a target in a frame `dt` long, `rate` being the share of the gap closed per second of 60 frames.
function easeBy(rate, dt) { return rate >= 60 ? 1 : 1 - Math.pow(1 - rate / 60, dt * 60); }
// How far something falls in a frame that took its speed from `was` to `now`. The jumps were tuned at 60 frames a second by adding
// the speed at the END of each frame; this gives that same arc whatever the frame is (a 144 Hz screen used to jump 7% higher than a 30 fps one).
function fallStep(was, now, dt) { return now * dt + (was - now) * (dt - 1 / 60) / 2; }
// Out of the air and onto the floor: the fall is over, and so is a slide or most of a shove that carried you here.
function touchDown(eyeY) {
  const fell = Math.max(0, -(slamState ? slamState.vel : playerYVel)), how = slamState?.type;
  camera.position.y = eyeY;
  playerYVel = airTime = 0;
  landWithMomentum(fell, how);              // (what you keep of the speed you came with: momentum.js)
  if (gliding || how === 'slam') window._slideUntil = 0; else if (window._slideUntil && fell > 6) playSoundEvent('slide', { volume: 0.45, minGap: 200 });      // (a slide goes on where it comes down)
  wallRunLand();
  window._blastCarry = false;
}
let slideClock = 0;              // when updateMovement last looked at the time of a slide
let frameGap = 17;               // how long the last frame was, in ms, and a little over: see tryShoot
function updateMovement(dt, socialBlocked = false) {
  frameGap = dt * 1000 + 2;
  if (window.PVP_LOBBY_CASE?.active) return;
  if (window.PVP_RAGDOLL?.controlling) return;
  if ((SOCIAL_VIEW.mode || liveLoadoutOpen() || MISSILE_CAM.active) && !socialBlocked) {
    const held = { ...keys };
    for (const k of Object.keys(keys)) keys[k] = false;
    const joystick = joyDir;
    const slide = window._mobileSlide, crouch = window._mobileCrouch;
    joyDir = { x: 0, y: 0 };
    window._mobileSlide = window._mobileCrouch = false;
    try { updateMovement(dt, true); }
    finally { Object.assign(keys, held); joyDir = joystick; window._mobileSlide = slide; window._mobileCrouch = crouch; }
    return;
  }
  if (isDead) { window._setMobileCrouch?.(false); return; }   // a latched touch crouch does not outlive you
  const aquatic = !!window.PVP_BACKROOMS?.swimming || !!MAP_MECH[activeMapName]?.swimming?.();
  if (aquatic) { slamState = null; playerYVel = 0; }
  if (match && match.zombie && match.zombie.storyLock) return; // Zombie Survival's opening: the floor has gone and you are on the ground
  if (match && !match.roundActive && countdownActive) return; // frozen only during countdown
  if (pilotedVehicle) return; // piloting handles its own movement
  if (window.PVP_VEHICLES?.chuteStep(dt)) return; // 🪂 coming down under a parachute (public/vehicles.js)

  // Arrow key look
  const turn = (keys['ArrowLeft'] ? 1 : 0) - (keys['ArrowRight'] ? 1 : 0), tilt = (keys['ArrowUp'] ? 1 : 0) - (keys['ArrowDown'] ? 1 : 0);
  if (turn || tilt) {
    const by = ARROW_SENS * dt * 60;
    euler.y += turn * by;
    euler.x = Math.max(-Math.PI/2.2, Math.min(Math.PI/2.2, euler.x + tilt * by));
    camera.quaternion.setFromEuler(euler);
  }

  if (adminMapBuilderOpen && selectedModeConfig?.type === 'builder') {
    updateAdminBuilderFreeCam(dt);
    return;
  }
  if (updateGrappleRide(dt)) return;

  // WASD movement
  const fwd   = moveFwd.set(-Math.sin(euler.y), 0, -Math.cos(euler.y));
  const right = moveRight.set(Math.cos(euler.y), 0, -Math.sin(euler.y));
  dir.set(0,0,0);
  if (keys['KeyW'] || joyDir.y < -0.15) dir.add(fwd);
  if (keys['KeyS'] || joyDir.y >  0.15) dir.sub(fwd);
  if (keys['KeyA'] || joyDir.x < -0.15) dir.sub(right);
  if (keys['KeyD'] || joyDir.x >  0.15) dir.add(right);
  if (dir.lengthSq()>0) dir.normalize();
  glideWish.x = dir.x; glideWish.z = dir.z;
  const startX = camera.position.x, startZ = camera.position.z;
  // Remember where the stick last pointed, so a SLIDE tap a moment after letting go still knows where to go.
  if (joyActive && dir.lengthSq() > 0) window._joyRecent = { x: joyDir.x, y: joyDir.y, t: Date.now() };
  if (updateMapLadderMove(dt,dir) || modeRules().moves?.(dt, dir)) return;      // (moves: parkour.js has some of its own)
  const joyMag = joyActive ? Math.max(0.3, Math.min(1, Math.sqrt(joyDir.x**2+joyDir.y**2))) : 1;
  // 🏋️ Weapon-weight slow: heavier guns drop your move speed. Computed
  // from each item's `weight` (0 = no penalty, 1 = -100%). Defaults below.
  const equippedItem = activeSlot === 'primary'   ? effectiveGunStats(WEAPONS[selectedPrimaryIdx])
                     : activeSlot === 'secondary' ? effectiveGunStats(WEAPONS[selectedSecondaryIdx])
                     : activeSlot === 'melee'     ? equippedMeleeItem()
                     : activeSlot === 'support'   ? SUPPORT_ITEMS[selectedSupportIdx]
                     : null;
  const weight = (isADS && equippedItem && equippedItem.adsWeight != null) ? equippedItem.adsWeight
               : (equippedItem && equippedItem.weight != null) ? equippedItem.weight : getDefaultWeaponWeight(equippedItem);
  const weightMult = Math.max(0.15, 1 - weight); // floor at 15% so you're never frozen
  const baseSpeedMult = (activeSlot === 'melee' ? equippedMeleeMoveMult(equippedItem) : 1) * weightMult * (((activeSlot === 'primary' || activeSlot === 'secondary') && currentWeapon?.moveMult) || 1);      // a gun can be carried quicker (the M4 Commando: +5%)
  const adrenalineActive = Date.now() < adrenalineUntil;
  // Frost slow: 100 = normal, 0 = frozen. Linear scale.
  const frostMult = Math.max(0, playerFrostSlow) / 100 * (Date.now() < playerChillUntil ? CHILL_MULT : 1);
  // ⚡ Admin speed boost: 3× speed
  const adminSpeedMult = ((adminCheats.speed && currentUser?.isAdmin) ? adminSettings.speed : 1) * (adminFlyActive() ? adminSettings.flyForward : 1);
  // 🏃 Sprint (Shift): +50% speed.  🦆 Crouch (Ctrl/C): -45% speed.
  // Mobile mirrors via mobileSprintHeld / mobileCrouchHeld toggles.
  const crouchHeld = !!(keys['ControlLeft'] || keys['ControlRight'] || keys['KeyC'] || window._mobileCrouch);
  // 🛹 Slide: one press of SHIFT while moving is one 0.8 s burst; there is no sprint. The mobile button is a tap that latches `_mobileSlide`
  // (with a time) and is read once, and works without the stick held: the thumb on the stick is not the one that reaches the button.
  const shiftHeld = !!(keys['ShiftLeft'] || keys['ShiftRight']);
  const nowMs = Date.now(), sinceMs = Math.max(0, Math.min(250, nowMs - (slideClock || nowMs))); slideClock = nowMs;
  const slideTap = !!window._mobileSlide && nowMs - (window._mobileSlideAt || 0) < 300;
  window._mobileSlide = false;
  const shiftEdge = (shiftHeld && !window._prevShiftHeld) || slideTap;
  window._prevShiftHeld = shiftHeld;
  if (slideTap && dir.lengthSq() < 0.001) {
    // Nothing is held: slide the way the stick was last pushed (if that was just now), else straight ahead.
    const j = window._joyRecent && nowMs - window._joyRecent.t < 700 ? window._joyRecent : null;
    if (j) { dir.addScaledVector(fwd, -j.y).addScaledVector(right, j.x); if (dir.lengthSq() < 0.001) dir.copy(fwd); }
    else dir.copy(fwd);
    dir.normalize();
  }
  const groundedNow = !aquatic && isPlayerGrounded();
  if (groundedNow) window._dashLeft = 1;    // dash recharges on landing
  // 🛹 Easy slide: crouch WHILE MOVING slides, exactly as Shift does. Standing
  // still it still just crouches, so nothing is taken away — you get the slide
  // without having to learn that it lives on a different key.
  const crouchEdge = crouchHeld && !window._prevCrouchHeld;
  window._prevCrouchHeld = crouchHeld;
  const slideEdge = shiftEdge || (crouchEdge && dir.lengthSq() > 0.001);
  if (slideEdge && groundedNow && dir.lengthSq() > 0.001 && !window._slideUntil && !(gliding && Math.hypot(_extVel.x, _extVel.z) > MOMENTUM.least)) {      // (gliding fast, the same key only bends your knees: momentum.js)
    gliding = false;
    window._slideUntil = nowMs + SLIDE_MS;
    playSoundEvent('slide', { volume: 0.7, minGap: 200 });
    const stride = Math.hypot(playerVelocity.x, playerVelocity.z);
    const along = Math.max(0, dir.x * playerVelocity.x + dir.z * playerVelocity.z);
    const runSpeed = Math.max(1, SPEED * DEFAULT_MOVE_MULT * baseSpeedMult * frostMult);
    slideEntryMomentum = .28 + .72 * Math.min(1, along / runSpeed);
    window._slideDir = dir.clone();
    if (stride > .25 && along > 0) window._slideDir.addScaledVector(playerVelocity, .75 / stride).setY(0).normalize();
    slideGoes.side = null; slideGoes.want = 0;
  } else if (shiftEdge && !groundedNow && (window._dashLeft || 0) > 0
             && grantsDash(heldItem())) {
    // 🗡️ Air dash — bladed weapons only, one per airborne stretch. Shift on the
    // ground is already the slide, so the dash lives on the same key in the air
    // rather than claiming a new binding: every letter key is spoken for.
    const d = dir.lengthSq() > 0.001
      ? dir.clone()
      : new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    d.y = 0;
    if (d.lengthSq() > 0.000001) {
      d.normalize();
      _extVel.x += d.x * DASH_SPEED;
      _extVel.z += d.z * DASH_SPEED;
      window._dashLeft = 0;
      // Take some of the fall out so the dash reads as a lunge, not a stumble.
      if (slamState && slamState.vel < 0) slamState.vel *= 0.35;
      spawnAbilityAOEFX(camera.position.clone().setY(camera.position.y - 1.2), 1.0, 0x99ffee);
      playSoundEvent('footstep', { volume: 0.45, pitch: 0.8, minGap: 60 });
    }
  }
  // Nothing in its way ends a slide, only a jump (slideOn). Off an edge or off the top of a ramp its time stands still until you are down again; what throws you (a blast, a pad) does not wait for it.
  if (window._slideUntil && !groundedNow && !window._blastCarry && (!slamState || slamState.type === 'fall' || slamState.slides)) window._slideUntil += sinceMs;
  const sliding = window._slideUntil && nowMs < window._slideUntil;
  if (sliding) {
    // Lock direction to the slide vector + force crouch posture
    dir.copy(window._slideDir);
  } else if (window._slideUntil) {
    window._slideUntil = 0; // ended
  }
  const crouchMult = (crouchHeld && !sliding) ? 0.55 : 1;
  let slideMult = 1;
  if (sliding) {
    const t = (window._slideUntil - nowMs) / SLIDE_MS; // 1 → 0
    slideMult = slideMomentumProfile(t, slideEntryMomentum);
  }
  // 📐 On a ramp a slide follows the slope: downhill it gains speed and does not
  // run out (you keep sliding for as long as it goes down), uphill it costs you
  // speed. rampUp > 0 means the slide is climbing.
  const ramp = rampUnderPlayer();
  const rampUp = ramp ? dir.x * ramp.ux + dir.z * ramp.uz : 0;
  if (sliding && ramp) {
    if (rampUp < -0.2) {
      slideMult = Math.max(slideMult, 1 + (SLIDE_BOOST - 1) * 0.5) * (1 + 0.8 * -rampUp * ramp.tan);
      window._slideUntil = Math.max(window._slideUntil, nowMs + 200);
    } else if (rampUp > 0.2) {
      slideMult *= 1 - 0.3 * rampUp * ramp.tan;
    }
  }
  // A weapon can make you quicker while you are actually firing it — the
  // flamethrower wants you closing the distance, not backing off.
  const fireBoost = (activeSlot==='primary'||activeSlot==='secondary')&&currentWeapon?.heldMoveBoost ? currentWeapon.heldMoveBoost : (shooting && currentWeapon && currentWeapon.moveBoost
                     && (activeSlot === 'primary' || activeSlot === 'secondary'))
                    ? currentWeapon.moveBoost : 1;
  const rootMult = Date.now() < playerRootedUntil || iceHolds() ? 0 : 1;
  const minigunBraceMult = minigunBraced() ? MINIGUN_BRACE_MOVE : 1;                   // braced: half speed (it used to be rooted)
  const speedMult = baseSpeedMult * (adrenalineActive ? 1.6 : 1) * frostMult * rootMult * minigunBraceMult * adminSpeedMult * crouchMult * slideMult * fireBoost * _gimSlowNow() * (window.PVP_SWAP_PORTALS?.speedMult?.() ?? 1) * (modeRules().pace?.() ?? 1);
  // Drop the camera when crouching / sliding (eased)
  if (!window._crouchEye) window._crouchEye = PLAYER_EYE_HEIGHT;
  // Slide drops the eye to 0.70 m so the view clearly dips below normal
  const targetEye = Math.min(playerBodyScale * (sliding ? 0.70 : gliding ? (crouchHeld || shiftHeld ? 0.75 : 1.42) : (crouchHeld ? 1.10 : 1.65)), playerHeadroomEye());   // (no standing up into a ceiling)
  // Slide transitions faster (~25/sec rate) so the drop is snappy at start of slide
  const easeRate = sliding || gliding ? 25 : 12;
  window._crouchEye += (targetEye - window._crouchEye) * easeBy(easeRate, dt);
  // 🦘 Jump physics — Space (or mobile button). Skip in slam/heli/mortar states.
  // ✨ Some weapons grant a mid-air double jump (sci-fi / gravity / jedi).
  // 🪂 Admin fly: no gravity (not the growing air pull, a slam, a launch or a well either); the panel's sliders say how fast you go
  const _adminFly = adminFlyActive();
  if (_adminFly) { slamState = null; playerYVel = 0; airTime = 0; window._pvpGrounded = false; }
  if (!_adminFly && !aquatic && !slamState && !pilotedVehicle) {
    const groundEyeY = getGroundEyeY() + (window._crouchEye - PLAYER_EYE_HEIGHT);
    const isGrounded = camera.position.y <= groundEyeY + (gliding ? 0.5 : sliding && groundedNow ? 1 : 0.05) && playerYVel <= 0;      // (gliding or going down into a slide you bend your knees at once: that is no fall)
    window._pvpGrounded = isGrounded;   // (the portal speed boost reads this: it ends if you are back on the ground)
    if (isGrounded) {
      wallKickUsed = false;
      window._airJumpsLeft = loadoutAirJumps();
      window._climbArmed = false;   // wall-climb only after an actual jump
      window._climbBudget = 1.4;    // refill ~1.4s of climb stamina on landing
      wallRunLand();
      window._climbing = false;
    }
    // Space still held as you touch down: up you go again, the same jump every time. (It used to wait for the keyboard's own
    // key repeat, which stops the moment any other key is pressed, so hopping along died as soon as you turned with A or D.)
    if (isGrounded && keys['Space'] && !crouchHeld) doJump(true);
    // 🧗 Wall-climb — airborne, you jumped (armed), you're pressing into a tall
    // wall, and you still have climb stamina. Negates gravity and scrambles up.
    let climbing = false;          // (now: wall running: gravity all but lets go of you)
    if (!isGrounded && !thornRooted() && wallRunStep(dt, dir)) {
      climbing = true;
      playerYVel += (WALLRUN_SINK - playerYVel) * easeBy(6, dt);
    }
    if (!climbing) window._climbing = false;
    if (slamState) { /* that jump: the airborne step further down carries it */ }
    else if (!isGrounded) {
      const prevEyeY = camera.position.y, was = playerYVel;
      if (!climbing) playerYVel -= GRAVITY * dt * airPull(dt); // gravity (suspended while climbing), harder the longer you are up
      camera.position.y += climbing ? playerYVel * dt : fallStep(was, playerYVel, dt);
      resolvePlayerCeiling(prevEyeY);
      const landingEyeY = getLandingEyeY(prevEyeY) + (window._crouchEye - PLAYER_EYE_HEIGHT);
      if (playerYVel <= 0 && camera.position.y <= Math.max(groundEyeY, landingEyeY)) {
        touchDown(Math.max(groundEyeY, landingEyeY));
      }
    } else {
      // glue to ground when not jumping
      camera.position.y = groundEyeY;
      playerYVel = 0;
      airTime = 0;
    }
  }
  // Ice: blend current input direction with last frame's direction for a slide feel
  if (typeof playerOnIce !== 'undefined' && playerOnIce() && !sliding) {      // (a slide has its direction)
    if (!window._iceDir) window._iceDir = new THREE.Vector3();
    window._iceDir.lerp(dir, easeBy(6, dt)); // very slow to change direction
    dir.copy(window._iceDir);
  } else if (window._iceDir) {
    window._iceDir.copy(dir); // off ice = instant follow
  }
  // Frost regen +2/sec (capped at 100)
  playerFrostSlow = Math.min(100, playerFrostSlow + dt * 2);
  // Trigger death if completely frozen
  if (playerFrostSlow <= 0 && !isDead) {
    playerFrostSlow = 0;
    applyBotDamageToPlayer('frost_freeze', null); // routes through death handler
  }
  // How fast you go (smoothed): bots aim ahead of you by it, the gun sways with it, white lines rush past when it is a lot.
  if (dt > 0.001) {
    const vx = (camera.position.x - lastPlayerPos.x) / dt;
    const vz = (camera.position.z - lastPlayerPos.z) / dt;
    if (Math.hypot(vx, vz) > 120) { playerVelocity.set(0, 0, 0); playerPosHistory.length = 0; }      // put down somewhere else (a new round, a blink): that is not running
    else {
      const k = easeBy(18, dt);
      playerVelocity.x += (vx - playerVelocity.x) * k;
      playerVelocity.z += (vz - playerVelocity.z) * k;
    }
  }
  // EXPERT: keep a rolling history of player positions for trajectory prediction
  const spot = playerPosHistory.length >= 8 ? playerPosHistory.shift() : {};
  spot.x = camera.position.x; spot.z = camera.position.z; spot.t = Date.now(); playerPosHistory.push(spot);
  lastPlayerPos.copy(camera.position);
  const moveDist = SPEED * DEFAULT_MOVE_MULT * speedMult * joyMag * dt;
  ownRun.x = window._wallRun || !(dt > 0) ? 0 : dir.x * moveDist / dt; ownRun.z = window._wallRun || !(dt > 0) ? 0 : dir.z * moveDist / dt;
  if (!window._wallRun) {                                              // (a wall run moves you itself, along the wall)
    if (sliding) { slideOn(dir, moveDist); if (dt > 0) { ownRun.x = slideGoes.x * moveDist / dt; ownRun.z = slideGoes.z * moveDist / dt; } } else moveWithWalls(dir, moveDist);
  }
  { const T = MAP_TERRAIN[activeMapName];                                  // 🌄 and on rolling ground the same way
    if (T && !_adminFly && playerYVel <= 0.01 && (!slamState || slamState.type === 'fall')) {
      const on = rampFloorAt(camera.position.x, camera.position.z, camera.position.y - (window._crouchEye || PLAYER_EYE_HEIGHT));   // (a tall ramp over the hillside wins)
      const sfc = Math.max(T(camera.position.x, camera.position.z), on ? on.y : 0);
      if (sfc > 0.02) { const want = sfc + (window._crouchEye || PLAYER_EYE_HEIGHT), gap = camera.position.y - want;
        if (gap > 0 && gap < 1.2) { camera.position.y = want; slamState = null; playerYVel = 0; airTime = 0; } }
    } }
  // 📐 Stay on the slope. Ground height is looked up once a frame, from where you were, so without this a slide down a ramp hangs in the air
  // and stepping off the top arcs over it like a cliff. Whoever is on the ground, or just walked off it, within reach of the ramp at the new
  // spot is put back on it. A jump (slamState 'jump', or any upward speed) is left alone.
  if (!_adminFly && playerYVel <= 0.01 && (!slamState || slamState.type === 'fall')) {
    for (const r of MAP_RAMPS[activeMapName] || []) {
      const sfc = rampSurfaceAt(r, camera.position.x, camera.position.z);
      if (sfc == null) continue;
      const want = sfc + (window._crouchEye || PLAYER_EYE_HEIGHT), gap = camera.position.y - want;
      if (gap > 0 && gap < (ramp === r ? 1.6 : 0.6)) {
        camera.position.y = want; slamState = null; playerYVel = 0; airTime = 0; break;
      }
    }
  }
  if (isOutOfBoundsXZ(camera.position.x, camera.position.z) || isPlayerFallenOff()) {
    killLocalOutOfBounds(window._lastAirBlastBy || null);
    return;
  }
  // 🦶 Footsteps — accumulate distance, fire on every ~2.8 m of grounded travel
  if (dir.lengthSq() > 0.001 && !slamState && !pilotedVehicle && !isDead) {
    window._stepDist = (window._stepDist || 0) + moveDist;
    const stride = sliding ? 0.0 : (crouchHeld ? 3.6 : 2.8); // no steps during slide (twice the old 1.8 / 1.4 m: half as many)
    if (stride > 0 && window._stepDist >= stride) {
      window._stepDist = 0;
      window._stepAlt = !window._stepAlt;
      playSoundEvent('footstep', { volume: crouchHeld ? 0.4 : 0.7, pitch: window._stepAlt ? 1.0 : 1.15, minGap: 120 });
    }
  } else {
    window._stepDist = 0;
  }
  if (slamState) {
    // Low-grav zones reduce gravity to 1/3
    const gravMult = (typeof _playerInLowGrav !== 'undefined' && _playerInLowGrav) ? 0.33 : 1;
    const prevEyeY = camera.position.y;
    const _velBeforeGravity = slamState.vel;
    slamState.vel -= GRAVITY * dt * (slamState.type==='pad'?1:gravMult) * (slamState.type === 'slam'||slamState.type==='pad' ? 1 : airPull(dt));
    if (slamState.type !== 'slam' && slamState.type!=='pad' && wallRunStep(dt, dir)) {
      slamState.vel = _velBeforeGravity + (WALLRUN_SINK - _velBeforeGravity) * easeBy(6, dt);        // (gravity is taken back: it only sinks)
      slamState.type = 'jump';
    }
    camera.position.y += slamState.type==='pad' ? (_velBeforeGravity + slamState.vel) * .5 * dt : window._wallRun ? slamState.vel * dt : fallStep(_velBeforeGravity, slamState.vel, dt);
    if (slamState.type === 'slam') slamState.peakY = Math.max(slamState.peakY ?? camera.position.y, camera.position.y);   // how far up it started from: the slam hits harder the further it falls
    resolvePlayerCeiling(prevEyeY);
    // Land at the eye height you are actually going to stand at. This branch
    // used to ignore the crouch/slide offset the grounded branch applies, so
    // touching down mid-slide snapped the camera from 0.70 up to 1.65 and then
    // dropped it back the next frame.
    const airCrouchDelta = (window._crouchEye != null) ? (window._crouchEye - PLAYER_EYE_HEIGHT) : 0;
    const groundEyeY = Math.max(getLandingEyeY(prevEyeY) + airCrouchDelta, getGroundEyeY() + airCrouchDelta);
    // ...and only on the way DOWN. A jump out of a slide starts the eye at 0.70 while this reference races back up to 1.65: without the test it
    // can catch the jump on its first frame and cancel it.
    if (camera.position.y <= groundEyeY && slamState.vel <= 0) {
      const landingHardness = Math.min(1.2, Math.abs(slamState.vel || 0) / 12);
      touchDown(groundEyeY);
      if (landingHardness > 0.18) {
        _realismLandKick = Math.max(_realismLandKick, landingHardness);
        playSoundEvent('footstep', { volume: Math.min(1, 0.35 + landingHardness * 0.45), pitch: 0.72, minGap: 80 });
      }
      if (slamState.type === 'slam') {
        // Slam AOE inline (can't use doAbilityAOE since it uses currentWeapon.id).
        // Used to hardcode 'sledge'/radius 4/80 dmg for EVERY melee_slam weapon
        // (Fire Axe, Titan Hammer, Gravity Hammer, Shovel too) — so they all
        // silently dealt Sledge's damage no matter what their own ability
        // claimed. Read the actually-equipped item instead.
        const slamItem = equippedMeleeItem();
        const slamAb = slamItem?.ability;
        const slamOrigin = camera.position.clone();
        const slamRadius = slamAb?.radius || 4, slamColor = slamAb?.color || 0xff6600;
        // How far it fell (eye to eye): the highest point of the slam, down to where you stand now.
        const slamDrop = Math.max(0, (slamState.peakY ?? camera.position.y) - camera.position.y);
        const slamMult = slamHeightMult(slamAb, slamDrop);
        const slamDummyDamage = Math.round((slamAb?.damage ?? slamItem?.damage ?? 80) * slamMult);
        const slamHitDamage = slamAb?.slamDamage != null ? Math.round(slamAb.slamDamage * slamMult) : null;
        // The base weapon, not a skin: the damage entry the server holds is the weapon's, and a skinned sledge (the Shovel, the Gold Brick)
        // has an id the server does not know, which would have clipped this hit to the 25-damage default.
        const slamWeaponId = slamItem?.baseId || slamItem?.id || 'sledge';
        if (slamAb?.heightScale && Math.abs(slamMult - 1) >= 0.1) flashAbilityName(`${slamMult > 1 ? 'HEIGHT SLAM' : 'LOW SLAM'} ×${slamMult.toFixed(1)} · ${Math.round(slamDrop)} m`);
        spawnAbilityAOEFX(underfoot(0.15), slamRadius, slamColor);
        meleeSlamImpact(slamOrigin, slamRadius, slamColor, slamState.vel);
        flashScreen('rgba(255,100,0,0.30)', 350);
        for (const foe of foesInReach(slamRadius)) {
          strikeFoe(foe, `slam_${myId}_${Date.now()}`, slamWeaponId, slamDummyDamage, slamHitDamage);
          _nudgeBotFromPoint(foe.pid, foe.mesh, slamOrigin, slamAb?.knockback || 0, slamAb?.launchVel || 0);
        }
      }
      slamState = null;
    }
  } else if (!aquatic && !_adminFly) {
    // Crouch / slide eye-height delta. window._crouchEye is the *target* eye
    // height (1.65 standing, 1.10 crouched, 0.95 sliding); subtract from
    // 1.65 to get the y offset to apply on top of the ground.
    const crouchDelta = (window._crouchEye != null) ? (window._crouchEye - PLAYER_EYE_HEIGHT) : 0;
    const groundEyeY = getGroundEyeY() + crouchDelta;
    if (camera.position.y > groundEyeY + 0.04 && (window._playerYVel || playerYVel) === 0) {
      // We're somehow above ground without active jump velocity — drop us
      slamState = { vel: 0, type: 'fall' };
    } else if (Math.abs(camera.position.y - groundEyeY) < 0.5) {
      // Standing on (or just above) ground — snap to crouch-adjusted height
      camera.position.y = groundEyeY;
    }
  }
  // 💥🗡️ External horizontal momentum (explosion shoves, blade dashes). Applied
  // just before the wall pass so a blast can't punt you through geometry, and
  // decayed exponentially so it's frame-rate independent.
  if (Math.abs(_extVel.x) > 0.02 || Math.abs(_extVel.z) > 0.02) {
    // At blast speeds one frame's travel is metres, which would sail clean
    // through a wall before the collision pass ever sees it. Walk the shove in
    // sub-steps of at most ~0.35 m and resolve walls after each one, so you get
    // slammed *against* the geometry instead of through it.
    const speed = Math.hypot(_extVel.x, _extVel.z);
    // The shove dies away as it goes, so a long frame carries you less far than its length says (one at 60 fps is the measure).
    const span = window._blastCarry || gliding ? dt : (1 - Math.pow(BLAST_DECAY, dt)) / (1 - Math.pow(BLAST_DECAY, 1 / 60)) / 60;
    const steps = Math.min(16, Math.max(1, Math.ceil(speed * span / 0.35)));
    const sdt = span / steps, fromX = camera.position.x, fromZ = camera.position.z;
    for (let i = 0; i < steps; i++) {
      camera.position.x += _extVel.x * sdt;
      camera.position.z += _extVel.z * sdt;
      if (window._blastCarry || gliding) {
        // A blast flight has no drag, so it would carry you clean out of the arena and
        // into the ring-out. The edge of the map stops you instead, and you drop from there.
        const bb = getMapBoundsRect(), mx = bb.halfX - PLAYER_RADIUS, mz = bb.halfZ - PLAYER_RADIUS;
        if (Math.abs(camera.position.x) > mx) { camera.position.x = Math.sign(camera.position.x) * mx; _extVel.x = 0; }
        if (Math.abs(camera.position.z) > mz) { camera.position.z = Math.sign(camera.position.z) * mz; _extVel.z = 0; }
      }
      if (steps > 1) resolveWallCollisions();
    }
    // 💥 An explosion's push does not fade while you are in the air: you keep the speed
    // it gave you until you come down (the landing code below bleeds it off).
    // The flag clears itself if you somehow stand on the ground for a moment without
    // a landing, so a stuck state can never leave you gliding on the floor.
    if (window._blastCarry) {
      const gEye = getGroundEyeY() + (window._crouchEye - PLAYER_EYE_HEIGHT);
      const onGroundNow = camera.position.y <= gEye + 0.06 && !(slamState && slamState.vel > 0);
      window._blastCarryGround = onGroundNow ? (window._blastCarryGround || 0) + dt : 0;
      if (window._blastCarryGround > 0.25) window._blastCarry = false;
    }
    if (gliding && span > 0) { resolveWallCollisions(); bumped((camera.position.x - fromX) / span, (camera.position.z - fromZ) / span); }
    if (!window._blastCarry && !glideOn(dt)) {
      const keep = Math.pow(BLAST_DECAY, dt);
      _extVel.x *= keep; _extVel.z *= keep;
    }
  } else {
    _extVel.x = 0; _extVel.z = 0; window._blastCarry = false; gliding = false;
  }

  resolveWallCollisions();
  if (dt > 0 && !aquatic && !_adminFly && !pilotedVehicle) followGround(dt, (camera.position.x - startX) / dt, (camera.position.z - startZ) / dt);
  if (isOutOfBoundsXZ(camera.position.x, camera.position.z) || isPlayerFallenOff()) {
    killLocalOutOfBounds(window._lastAirBlastBy || null);
    return;
  }

  // 🛹 First-person slide feedback — only while in normal first-person control
  // (skip during killcam / theater / piloted camera overrides, which own the camera).
  const fpControl = !KILLCAM.active && !THEATER.active && !pilotedVehicle && !isDead;
  if (fpControl) {
    // Camera lean (roll about the view axis) — doesn't affect aim direction.
    const rollTarget = (sliding ? 0.14 : 0) + _gimRollNow() + wallRunRoll();
    window._viewRoll = (window._viewRoll || 0) + (rollTarget - (window._viewRoll || 0)) * easeBy(10, dt);
    if (Math.abs(window._viewRoll) > 0.0005 || euler.z !== 0) {
      euler.z = Math.abs(window._viewRoll) < 0.0005 ? 0 : window._viewRoll;
      camera.quaternion.setFromEuler(euler);
    }
    // Slide FOV kick for a sense of speed (don't fight ADS zoom).
    if (!isADS) targetFOV = sliding ? baseFOV() + 9 : window._wallRun ? baseFOV() + 6 : baseFOV();
  }

  // Smooth FOV for ADS / slide kick, plus the little widening each shot adds (the
  // camera being pushed back). Eased by elapsed time, not by a fixed fraction per
  // frame, so it takes as long on a 144 Hz screen as on a 30 fps one.
  _fovPunch *= Math.exp(-dt * 13);
  if (_fovPunch < 0.01) _fovPunch = 0;
  const wantFOV = targetFOV + _fovPunch;
  if (Math.abs(camera.fov - wantFOV) > (_fovPunch ? 0.02 : 0.5)) {
    camera.fov += (wantFOV - camera.fov) * (1 - Math.exp(-dt * 11));
    camera.updateProjectionMatrix();
  }
}

// ── Shooting ───────────────────────────────────────────────────────────────
// ── Ability helpers ────────────────────────────────────────────────────────
function abilityReady(w) {
  const ab = equippedAbility(w);
  if (!ab) return false;
  return Date.now() - (abilityCDs[w.id] || 0) >= abilityCooldownFor(w, ab);
}

function abilityCooldownFor(item, ab = equippedAbility(item) || item?.ability) {
  if (!ab) return 0;
  if (ab.hold) return 0;                                   // a held ability (the chainsaw's rev) lasts as long as the key does: nothing to wait for
  if (ab.comboCd) return ab.comboCd;                       // a combo: the full cooldown after the finishing blow
  if (item?.id === 'baguette') return 10000;
  if (item?.id === 'chainsaw') return 10000;
  if (item?.id === 'katana') return ab.cd || 4000;
  if (item?.id === 'lightsabre') return 6200;
  if (MELEE_ITEMS.some(m => m.id === item?.id)) return 1500;
  if (item?.id === 'riftmaker') return ab.cd || 18000;
  if (item?.id === 'paintball') return ab.cd || 5000;
  if (item?.id === 'storm_bloom') return ab.cd || 15000;
  if (item?.id === 'flamethrower') return ab.cd || 4000;
  return 0;
}

function chainGunFireInterval() {
  const spec = WEAPONS.find(w => w.id === 'chain_gun').spinUp;
  const t = chainGunSpin;
  let interval = spec.minInterval + (spec.maxInterval - spec.minInterval) * t;
  if (t > spec.jitterStart) {
    const jitter = (t - spec.jitterStart) / (1 - spec.jitterStart) * spec.maxJitter;
    interval *= 1 + (Math.random() * 2 - 1) * jitter;
  }
  return Math.max(30, interval);
}
// Decay is real-time and runs every frame (see loop()), gated on NOT currently firing —
// not on time-since-last-shot. That gap grows every frame while the trigger is held and
// the gun is just waiting out its own fire-rate interval, so decaying off of it was
// undoing almost the whole ramp-up between every single shot (#chaingun-warmup).
function updateChainGunSpin(dt) {
  if (chainGunSpin <= 0) return;
  const firing = shooting && currentWeapon?.id === 'chain_gun' && (activeSlot === 'primary' || activeSlot === 'secondary');
  if (firing) return;
  const spec = WEAPONS.find(w => w.id === 'chain_gun')?.spinUp;
  if (!spec) return;
  chainGunSpin = Math.max(0, chainGunSpin - spec.idleDecayPerSec * dt);
}
function chainGunAdvanceSpin() {
  const spec = WEAPONS.find(w => w.id === 'chain_gun').spinUp;
  chainGunSpin = Math.min(1, chainGunSpin + spec.spinPerShot);
  chainGunLastShotAt = Date.now();
}
function isMinigunHeld() {
  return (activeSlot === 'primary' || activeSlot === 'secondary') && currentWeapon?.id === 'minigun';
}
function minigunBraced() {
  return isMinigunHeld() && minigunBraceHeld;
}
function resetMinigunSpool() {
  minigunTriggerStartedAt = 0;
  minigunLastSpoolNotice = 0;
}
// 0..1: how far the barrels have spun up. Braced (hold E) it runs from the moment you pressed E over 0.75 s; unbraced from the trigger over 2 s.
function minigunWarmth(now = Date.now()) {
  if (minigunBraced()) return Math.min(1, Math.max(0, (now - (minigunBraceStartedAt || now)) / MINIGUN_BRACE_WARMUP_MS));
  return Math.min(1, Math.max(0, (now - (minigunTriggerStartedAt || now)) / MINIGUN_WARMUP_MS));
}
function minigunReadyToFire(now = Date.now()) {
  if (!isMinigunHeld()) return true;
  if (minigunBraced()) {
    const warm = now - (minigunBraceStartedAt || now) >= MINIGUN_BRACE_WARMUP_MS;
    if (!warm && shooting && now - minigunLastSpoolNotice > 650) { minigunLastSpoolNotice = now; flashAbilityName('SPINNING UP'); }
    return warm;
  }
  if (!shooting) return false;
  if (!minigunTriggerStartedAt) minigunTriggerStartedAt = now;
  const ready = now - minigunTriggerStartedAt >= MINIGUN_WARMUP_MS;
  if (!ready && now - minigunLastSpoolNotice > 650) {
    minigunLastSpoolNotice = now;
    flashAbilityName('SPINNING UP');
  }
  return ready;
}

function _meleeForwardXZ() { return new THREE.Vector3(-Math.sin(euler.y), 0, -Math.cos(euler.y)); }

// Is there a clear line from your chest to theirs? (Heights count: a crate between you does, a crate below you does not.)
function canSeeBody(mesh) {
  const at = mesh.position;
  return hasLineOfSight(camera.position.x, camera.position.z, at.x, at.z, camera.position.y - 0.4, at.y + (mesh._bodyScale || 1));
}
// Everybody a blow of yours may land on within `radius` of you, nearest first: alive, not on your side, in front of you if there is an
// `arc` (the least cosine with `fwd`), on your own storey, and with no wall in between. Each comes as { pid, mesh, at, d, dx, dz }.
function foesInReach(radius, { fwd = null, arc = null, up = 2.4, down = 3.4, high = 1, walls = true } = {}) {
  const me = camera.position, found = [];
  for (const pid in remoteMeshes) {
    const mesh = remoteMeshes[pid], size = mesh._bodyScale || 1;
    if (!mayStrike(pid, mesh)) continue;
    const dx = mesh.position.x - me.x, dz = mesh.position.z - me.z, d = Math.hypot(dx, dz), dy = mesh.position.y + 1 - me.y;
    if (d > radius + (size - 1) * 0.7 || dy > up || dy < -down - (size - 1) * 2) continue;
    if (arc !== null && d > 0.5 && (dx * fwd.x + dz * fwd.z) / d < arc) continue;
    if (walls && !canSeeBody(mesh)) continue;
    found.push({ pid, mesh, d, dx, dz, at: new THREE.Vector3(mesh.position.x, mesh.position.y + high * size, mesh.position.z) });
  }
  return found.sort((a, b) => a.d - b.d);
}
// ...and landing it. `practice` is what a training dummy takes, `damage` what anyone else does (left out: the weapon's own).
function strikeFoe({ pid, mesh, at }, id, weaponId, practice, damage) {
  hurtFoe(pid, mesh, `${id}_${pid}`, weaponId, at, practice, damage);
  spawnHitParticle(at);
}
// The bare hit, dummy or not. `head` is { headshot, miss } from a ray that found them. True if it was somebody real.
function hurtFoe(pid, mesh, id, weaponId, at, practice, damage, head = null) {
  const dummy = TRAINING_DUMMIES.find(d => d.id === pid), extra = damage != null ? { damageOverride: damage } : {};
  if (head) extra.headMiss = head.miss;
  if (dummy) handleDummyHit(dummy, mesh, { damage: practice, weaponId, headshot: !!head?.headshot, headMiss: head?.miss }, at);
  else emitHit(pid, id, weaponId, at, !!head?.headshot, extra);
  return !dummy;
}
function _nudgeBotFromPoint(pid, mesh, origin, knockback = 0, launchVel = 0) {
  const bot = resolveBot(pid);
  if (!bot) return;
  if (knockback) {
    const dx = bot.x - origin.x;
    const dz = bot.z - origin.z;
    const d = Math.hypot(dx, dz) || 1;
    bot.x += (dx / d) * knockback;
    bot.z += (dz / d) * knockback;
    if (mesh) mesh.position.set(bot.x, mesh.position.y, bot.z);
  }
  if (launchVel) {
    bot.y = Math.max(0, bot.y || 0);
    bot.yVel = Math.max(bot.yVel || 0, launchVel);
  }
}

function isKnifeBackstabTarget(mesh) {
  if (!mesh) return false;
  const toAttacker = camera.position.clone().sub(mesh.position);
  toAttacker.y = 0;
  if (toAttacker.lengthSq() < 0.0001) return false;
  toAttacker.normalize();
  const targetForward = new THREE.Vector3(Math.sin(mesh.rotation.y), 0, Math.cos(mesh.rotation.y)).normalize();
  return targetForward.dot(toAttacker) < -0.45;
}

// 🌀 A dash along the look direction, not along the ground: pointing up carries you up, pointing down drives you into
// the floor, level stays level. A straight line at a fixed speed for a fixed distance (gravity is held off while it
// lasts), stopped early by a wall, and it hands back a little momentum when it ends so it does not stop dead.
let scytheDash = null;   // { dir, left, speed, epoch }
function startScytheDash(item, ab) {
  const look = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  const dist = ab.distance || 26, time = ab.dashTime || 0.42;
  scytheDash = { dir: look, left: dist, speed: dist / time, epoch: matchEpoch };
  if (!slamState) slamState = { vel: Math.max(0, look.y) * 4, type: 'jump' };   // off the ground
  slamState.type = 'jump';
  _fovPunch = Math.max(_fovPunch, 8);
}
function finishScytheDash(carry = true) {
  const s = scytheDash; scytheDash = null;
  if (!s || !carry) return;
  const h = Math.hypot(s.dir.x, s.dir.z);
  if (h > 0.01) { _extVel.x += (s.dir.x / h) * 9; _extVel.z += (s.dir.z / h) * 9; }
  if (slamState) slamState.vel = Math.max(-6, Math.min(10, s.dir.y * 12));
}
function updateScytheDash(dt) {
  const s = scytheDash;
  if (!s) return;
  if (isDead || thornRooted() || !gameStarted || SOCIAL_VIEW.mode || s.epoch !== matchEpoch) { scytheDash = null; return; }
  const step = Math.min(s.left, s.speed * dt);
  const h = Math.hypot(s.dir.x, s.dir.z);
  let blocked = false;
  if (h > 0.001) {
    const before = camera.position.clone();
    moveWithWalls(new THREE.Vector3(s.dir.x / h, 0, s.dir.z / h), step * h);
    resolveWallCollisions();
    const movedH = Math.hypot(camera.position.x - before.x, camera.position.z - before.z);
    if (h > 0.5 && movedH < step * h * 0.25) blocked = true;      // ran into something
    if (isOutOfBoundsXZ(camera.position.x, camera.position.z)) { killLocalOutOfBounds(); scytheDash = null; return; }
  }
  if (!slamState) slamState = { vel: 0, type: 'jump' };
  slamState.type = 'jump';
  slamState.vel = s.dir.y * s.speed;                             // the physics step carries it, and the ceiling stops it
  s.left -= step;
  if (s.left <= 0.001 || blocked) finishScytheDash(true);
}
// 🌠 The weight goes out along the look direction. A person in the way is hit, wrapped and reeled in; a surface
// takes the hook and the chain pulls you along it (the same ride the Grapple Hook uses).
// A hook or a chain drags them to you: a bot at once (it is returned), a person through the server.
function reelIn(pid, mesh, force, up) {
  const dx = camera.position.x - mesh.position.x, dz = camera.position.z - mesh.position.z, d = Math.hypot(dx, dz);
  if (d < 0.1 || TRAINING_DUMMIES.some(x => x.id === pid)) return null;
  const bot = resolveBot(pid);
  if (!bot || bot.dead) { socket.emit('grapplePull', { targetId: pid, weapon: 'chain_hammer', x: dx / d, z: dz / d, force: Math.min(26, force) }); return null; }
  bot.kbVX = dx / d * force; bot.kbVZ = dz / d * force;
  bot.yVel = Math.max(bot.yVel || 0, up);
  return bot;
}
function doMeteorHammer(item, ab, now) {
  const origin = camera.position.clone();
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  const range = ab.range || 12;
  const enemyHit = _nearestAbilityRayHit(origin, dir, range, 0.9);
  const surfaceHit = firstGrappleSurface(origin, dir, range);
  const body = enemyHit ? enemyHit.mesh.position.clone().setY(enemyHit.mesh.position.y + 1.0) : null;
  const enemyDist = body ? body.distanceTo(origin) : Infinity;
  const surfaceDist = surfaceHit ? surfaceHit.point.distanceTo(origin) : Infinity;
  const hitEnemy = !!enemyHit && enemyDist <= surfaceDist + 1.0;
  if (!hitEnemy && !surfaceHit) {
    showAnnouncement('METEOR HAMMER', 'Nothing in reach', '#ffcc66', 650);
    playSoundEvent('dry_fire', { volume: 0.6, minGap: 80 });
    return false;
  }
  const target = hitEnemy ? body : surfaceHit.point.clone();
  spawnGrappleCable(origin.clone().addScaledVector(dir, 0.35), target);
  spawnAbilityAOEFX(target.clone(), hitEnemy ? 0.9 : 0.6, ab.color || 0xffcc66);
  playSoundEvent('melee_heavy', { volume: 0.95, pitch: 1.1, minGap: 0 });
  _fovPunch = Math.max(_fovPunch, 4);
  if (hitEnemy) {
    const pid = enemyHit.pid, mesh = enemyHit.mesh;
    strikeFoe({ pid, mesh, at: body }, `meteor_${myId}_${now}`, item.id, ab.damage, ab.damage);
    const bot = reelIn(pid, mesh, ab.pull || 24, 2.5);         // reeled in, and held a moment
    if (bot) bot._rootUntil = Math.max(bot._rootUntil || 0, Date.now() + (ab.root || 900));
    showAnnouncement('METEOR HAMMER', 'Reeled in', '#ffcc66', 650);
  } else {
    startPlayerGrappleRide(target, dir, surfaceHit.kind || 'wall');
    showAnnouncement('METEOR HAMMER', 'Hauling', '#ffcc66', 650);
  }
  return true;
}
function doMeleeMovementAbility(item, ab) {
  if (ab.aimDash) {
    startScytheDash(item, ab);
    spawnAbilityAOEFX(camera.position.clone().setY(Math.max(0.15, camera.position.y - 1.5)), 1.4, ab.color || 0xaaccff);
    flashScreen('rgba(180,255,235,0.20)', 200);
    playSoundEvent('footstep', { volume: 0.8, pitch: 1.7, minGap: 40 });
    return;
  }
  const fwd = _meleeForwardXZ();
  const side = new THREE.Vector3(fwd.z, 0, -fwd.x);
  const speed = ab.speed ?? 18;
  const sideSpeed = ab.side || 0;
  _extVel.x += fwd.x * speed + side.x * sideSpeed;
  _extVel.z += fwd.z * speed + side.z * sideSpeed;
  const hz = Math.hypot(_extVel.x, _extVel.z);
  if (hz > BLAST_MAX_HORIZ) {
    const k = BLAST_MAX_HORIZ / hz;
    _extVel.x *= k;
    _extVel.z *= k;
  }
  if (ab.up) {
    const lift = Math.max(slamState?.vel || 0, ab.up);
    if (slamState) { slamState.vel = lift; slamState.type = 'jump'; }
    else slamState = { vel: lift, type: 'jump' };
  }
  spawnAbilityAOEFX(underfoot(0.15), 1.2, ab.color || 0xaaccff);
  flashScreen('rgba(180,230,255,0.18)', 180);
  playSoundEvent(item.id === 'knife' ? 'instakill_zip' : 'footstep', { volume: 0.75, pitch: 1.55, minGap: 40 });
}

// 🥊 Uppercut (the Fists' ability): a rising punch. It throws YOU up and a little forward, and whoever is in front of you,
// close, takes a flat 50 and is popped into the air. Nothing in front of you and it is a hop with a swing.
function doUppercutAbility(item, ab, now) {
  const fwd = _meleeForwardXZ();
  const origin = camera.position.clone();
  // you rise: up like a short jump, a lunge forward into the punch
  _extVel.x += fwd.x * (ab.hop || 0); _extVel.z += fwd.z * (ab.hop || 0);
  const lift = Math.max(slamState?.vel || 0, ab.up || 8);
  if (slamState) { slamState.vel = lift; slamState.type = 'jump'; } else slamState = { vel: lift, type: 'jump' };
  window._slideUntil = 0;
  const reach = ab.reach || 2.6;
  let landed = 0;
  if (window.PVP_BACKROOMS?.active) landed = window.PVP_BACKROOMS.melee({ ...item, damage: ab.damage, range: reach }, fwd) ? 1 : 0;
  for (const foe of foesInReach(reach, { fwd, arc: 0.35, up: 2, down: 2.2, high: 1.2 })) {          // in front of you, not behind
    strikeFoe(foe, `uppercut_${myId}_${now}`, ab.id || 'fists_uppercut', ab.damage, ab.damage);
    const radial = ab.shove?.mode === 'radial';
    if (ab.shove) comboShove(foe.pid, foe.mesh, radial ? foe.dx : fwd.x, radial ? foe.dz : fwd.z, ab.shove.force || 0, ab.shove.up ?? (ab.popVel || 9));
    else _nudgeBotFromPoint(foe.pid, foe.mesh, origin, 1.2, ab.popVel || 9);
    if (meleeCombo && !landed) meleeCombo.victim = foe.pid;
    landed++;
  }
  spawnAbilityAOEFX(origin.clone().setY(Math.max(0.15, origin.y - 1.5)), landed ? 1.8 : 1.1, ab.color || 0xffd9a0);
  flashScreen(landed ? 'rgba(255,200,120,0.28)' : 'rgba(255,230,190,0.14)', landed ? 260 : 160);
  _fovPunch = Math.max(_fovPunch, landed ? 7 : 4);
  playSoundEvent(landed ? 'melee_heavy' : 'footstep', { volume: landed ? 1.0 : 0.7, pitch: landed ? 0.85 : 1.6, minGap: 40 });
  return landed;
}

function doMeleePulseAbility(item, ab, now) {
  const origin = camera.position.clone();
  const radius = ab.radius || 3.5;
  const damage = ab.damage ?? item.damage;
  const color = ab.color || 0xffcc66;
  spawnAbilityAOEFX(underfoot(0.15), radius, color);
  flashScreen('rgba(255,220,120,0.24)', 240);
  playSoundEvent(item.id === 'shock_baton' ? 'deflect_ping' : item.id === 'frying_pan' ? 'parry_deflect' : 'melee_heavy', { volume: 1.0 });
  for (const foe of foesInReach(radius)) {
    strikeFoe(foe, `mpulse_${myId}_${now}`, item.id, damage);
    _nudgeBotFromPoint(foe.pid, foe.mesh, origin, ab.knockback || 0, ab.launchVel || 0);
  }
}

let batCrowdCharge = null;

// The weapon back where it is held, as if nothing had happened.
function restMeleeModel(m) {
  m.position.copy(MELEE_REST_POS); m.rotation.set(0, 0, 0); m.rotation.order = 'XYZ';
  meleeSwingT = 1;
}
// A move in progress ends when you die, the round stops, or that weapon is no longer the one in your hands.
function meleeMoveOver(move) {
  return isDead || !gameStarted || countdownActive || SOCIAL_VIEW.mode || move.epoch !== matchEpoch
      || activeSlot !== 'melee' || meleeModels[selectedMeleeIdx] !== move.model;
}
// Somebody a blow of yours may land on: there to be seen, alive, and not on your side.
function mayStrike(pid, mesh) {
  return pid !== myId && mesh.visible && !players[pid]?.dead && !friendlyFireBlocked(pid, myId);
}

function finishBatCrowdClear() {
  if (batCrowdCharge) restMeleeModel(batCrowdCharge.model);
  batCrowdCharge = null;
}

function startBatCrowdClear(item, ab) {
  if (inLobby) { noteLobbyHit(); return; }
  cancelInspect();
  const direction = new THREE.Vector3(-Math.sin(euler.y), 0, -Math.cos(euler.y));
  const model = meleeModels[selectedMeleeIdx];
  batCrowdCharge = { item, ab, model, direction, elapsed: 0, epoch: matchEpoch, hit: new Set(), stopped: false,
    id: `bat_charge_${myId}_${Date.now()}` };
  meleeSwingT = 1;
  lastMelee = Date.now();
  playSoundEvent('melee_heavy', { volume: 1.2 });
}

function updateBatCrowdClear(dt) {
  const s = batCrowdCharge;
  if (!s) return;
  if (meleeMoveOver(s)) { finishBatCrowdClear(); return; }
  const steps = Math.max(1, Math.ceil(dt / .01)), step = dt / steps;
  for (let i = 0; i < steps; i++) {
    s.elapsed += step;
    if (s.elapsed < .12 || s.elapsed > .42) continue;
    if (!s.stopped) {
      const before = camera.position.clone(), distance = (s.ab.speed || 22) * step;
      moveWithWalls(s.direction, distance); resolveWallCollisions();
      if (camera.position.distanceTo(before) < distance * .2) s.stopped = true;
      if (isOutOfBoundsXZ(camera.position.x, camera.position.z)) { killLocalOutOfBounds(); finishBatCrowdClear(); return; }
    }
    for (const [pid, mesh] of Object.entries(remoteMeshes)) {
      if (s.hit.has(pid) || !mayStrike(pid, mesh)) continue;
      const body = mesh.position.clone(); body.y += .95;
      const offset = body.clone().sub(camera.position), along = offset.dot(s.direction);
      const lateral = Math.abs(offset.x * s.direction.z - offset.z * s.direction.x);
      if (along < 0 || along > 2.3 || lateral > 1.15 || Math.abs(offset.y) > 1.5) continue;
      if (!hasLineOfSight(camera.position.x,camera.position.z,body.x,body.z,camera.position.y,body.y)) continue;
      s.hit.add(pid);
      if (hurtFoe(pid, mesh, `${s.id}_${pid}`, 'bat_crowd_clear', body, 100, 100)) {
        const bot = resolveBot(pid);
        if (bot && !bot.dead) {
          bot.kbVX = s.direction.x * 34; bot.kbVZ = s.direction.z * 34;
          bot.yVel = Math.max(bot.yVel || 0, 14);
        } else if (!bot) socket.emit('airBlast', { targetId:pid, weapon:'bat_crowd_clear', x:s.direction.x,z:s.direction.z,y:14,force:34 });
      }
      spawnHitParticle(body);
      playSoundEvent('air_launch', { volume:1.1, minGap:80 });
    }
  }
  if (s.elapsed >= .68) finishBatCrowdClear();
}

function poseBatCrowdClear() {
  const s = batCrowdCharge;
  if (!s) return;
  const rise = THREE.MathUtils.clamp((s.elapsed - .12) / .30, 0, 1);
  const recover = THREE.MathUtils.clamp((s.elapsed - .46) / .22, 0, 1);
  const weight = 1 - recover * recover * (3 - 2 * recover);
  s.model.position.copy(MELEE_REST_POS).add(new THREE.Vector3(.10 * (1-rise), -.17 + .33*rise, -.10 - .12*Math.sin(rise*Math.PI)).multiplyScalar(weight));
  s.model.rotation.set((-.85 + 2.05*rise)*weight, -.20*(1-rise)*weight, (-.35 + .5*rise)*weight);
}

// ── 🔨 Ground Slam: leap, hang, drive down ────────────────────────────────────────────────────────────────────────────
// The slam family (sledge, shovel, the hammers) was one line -- slamState = { vel: 9.5 }: a 1.9 m hop, the hammer
// staying at your side, and a footstep on the way down. It is a sequence now: a crouch, a leap that clears five
// metres and carries forward, a beat at the top with the hammer held over the head, then the whole body driven into
// the floor -- and the floor answers (slam_boom, a shockwave, dust, the camera). The damage is still the landing code's
// (updateMovement, the `slamState.type === 'slam'` branch); this drives the body there and shows it.
let meleeSlam = null;
let _slamShakeT = 0, _slamShakeAmp = 0;

function finishMeleeSlam() {
  if (meleeSlam) restMeleeModel(meleeSlam.model);
  meleeSlam = null;
}

function startMeleeSlam(item, ab, opts = {}) {
  if (inLobby) { noteLobbyHit(); return; }
  cancelInspect();
  const model = meleeModels[selectedMeleeIdx];
  if (!model) return;
  // Already in the air (a jump, a launch pad)? Skip the crouch and the climb: hang, then drive down from here.
  const airborne = !!slamState && !pilotedVehicle;
  meleeSlam = { item, ab, model, dir: _meleeForwardXZ(), phase: airborne ? 'hang' : 'crouch', t: 0, epoch: matchEpoch, flip: !!opts.flip, home: !!opts.home };
  if (airborne) slamState.type = 'slam';
  meleeSwingT = 1;
  lastMelee = Date.now();
  playSoundEvent('melee_heavy', { volume: 1.1 });
}

function updateMeleeSlam(dt) {
  const s = meleeSlam;
  if (!s) return;
  if (meleeMoveOver(s)) { finishMeleeSlam(); return; }
  s.t += dt;
  const ab = s.ab, LEAP = ab.leap ?? 16.5, FWD = ab.leapForward ?? 4.5, DIVE = ab.dive ?? 30;
  // forward drift: through moveWithWalls, so a wall stops it, and a void ends the run like it does anywhere else
  const drift = (k) => {
    moveWithWalls(s.dir, FWD * k * dt); resolveWallCollisions();
    if (isOutOfBoundsXZ(camera.position.x, camera.position.z)) { killLocalOutOfBounds(); finishMeleeSlam(); return true; }
    return false;
  };
  const stillSlam = () => !!slamState && slamState.type === 'slam';
  const dive = (volume, pitch, fov) => {
    s.phase = 'dive'; s.t = 0;
    slamState.vel = -DIVE;
    if (s.home) comboSpike();
    playSoundEvent('air_launch', { volume, pitch, minGap: 0 });
    _fovPunch = Math.max(_fovPunch, fov);
  };
  if (s.phase === 'crouch') {
    if (s.t >= 0.13) {
      s.phase = 'rise'; s.t = 0;
      slamState = { vel: LEAP, type: 'slam' };
      playSoundEvent('air_launch', { volume: 0.75, pitch: 0.85, minGap: 0 });
    }
  } else if (s.phase === 'rise') {
    if (!stillSlam()) { finishMeleeSlam(); return; }          // wall-climbed, caught by a launch pad, or landed early
    if (drift(1)) return;
    if (slamState.vel <= 1.4 || s.t > 1.6) { s.phase = 'hang'; s.t = 0; }
  } else if (s.phase === 'hang') {
    if (!stillSlam()) { finishMeleeSlam(); return; }
    slamState.vel = Math.max(slamState.vel, 0.2);             // gravity is switched off for the beat at the top
    if (s.t >= 0.11) {
      if (s.flip && !s.flipped) {                              // a backflip first: the weapon turns end over end and the view tips back over it
        s.flipped = true; s.phase = 'flip'; s.t = 0; s.prevOff = 0;
        playSoundEvent('air_launch', { volume: 0.8, pitch: 1.3, minGap: 0 });
        _fovPunch = Math.max(_fovPunch, 6);
      } else {
        dive(0.9, 0.55, 5);
      }
    }
  } else if (s.phase === 'flip') {
    if (!stillSlam()) { finishMeleeSlam(); return; }
    slamState.vel = Math.max(slamState.vel, 0.2);
    const k = Math.min(1, s.t / 0.36), off = Math.sin(k * Math.PI) * 0.85, dp = off - (s.prevOff || 0);
    s.prevOff = off;
    euler.x = Math.min(Math.PI / 2.2, euler.x + dp); camera.quaternion.setFromEuler(euler); _shakePitch += dp;   // the view tips back and settles
    if (s.t >= 0.36) {
      dive(0.95, 0.5, 7);
    }
  } else if (s.phase === 'dive') {
    if (!slamState) { s.phase = 'recover'; s.t = 0; return; } // the landing code has run: it hit, it boomed, it cleared slamState
    if (slamState.type !== 'slam') { finishMeleeSlam(); return; }
    if (slamState.vel > -DIVE * 0.6) slamState.vel = -DIVE * 0.6;
    if (drift(0.3)) return;
    if (s.home) {                                                 // on the way down you steer at them, so the slam lands where they are
      const v = comboVictim();
      if (v) { const dx = v.mesh.position.x - camera.position.x, dz = v.mesh.position.z - camera.position.z, d = Math.hypot(dx, dz); if (d > 0.5) { moveWithWalls(new THREE.Vector3(dx / d, 0, dz / d), Math.min(d, 18 * dt)); resolveWallCollisions(); } }
    }
  } else if (s.t >= 0.46) {
    finishMeleeSlam();
  }
}

function poseMeleeSlam() {
  const s = meleeSlam;
  if (!s) return;
  if (s.model._slamFrame) { s.model._slamFrame(s.phase, s.t); return; }
  const ease = _easeK;
  const HI = { py: 0.16, pz: -0.10, rx: 1.38 }, LO = { py: -0.22, pz: -0.38, rx: -0.95 };
  let py = 0, pz = 0, rx = 0;
  if (s.phase === 'crouch') { const k = ease(s.t / 0.13); py = -0.07 * k; pz = 0.05 * k; rx = 0.55 * k; }
  else if (s.phase === 'rise') { const k = ease(s.t / 0.42); py = -0.07 + (HI.py + 0.07) * k; pz = 0.05 + (HI.pz - 0.05) * k; rx = 0.55 + (HI.rx - 0.55) * k; }
  else if (s.phase === 'hang') { py = HI.py; pz = HI.pz; rx = HI.rx + Math.sin(s.t * 80) * 0.035; }
  else if (s.phase === 'flip') { py = HI.py; pz = HI.pz; rx = HI.rx - Math.PI * 2 * ease(s.t / 0.36); }
  else if (s.phase === 'dive') { const k = ease(s.t / 0.09); py = HI.py + (LO.py - HI.py) * k; pz = HI.pz + (LO.pz - HI.pz) * k; rx = HI.rx + (LO.rx - HI.rx) * k; }
  else { const k = ease((s.t - 0.12) / 0.32); py = LO.py * (1 - k); pz = LO.pz * (1 - k); rx = LO.rx * (1 - k); }
  const m = s.model;
  m.rotation.order = 'YXZ';
  m.position.set(MELEE_REST_POS.x, MELEE_REST_POS.y + py, MELEE_REST_POS.z + pz);
  m.rotation.set(rx, 0, 0);
}

// What landing a slam does to the room: the boom, a ring of shockwave along the floor, dust thrown up, the camera.
// (The damage is in the landing code that calls this.) `speed` is how hard you came down.
function meleeSlamImpact(origin, radius, color, speed) {
  if(activeSlot==='melee')meleeModels[selectedMeleeIdx]?._onFoundryImpact?.(origin);
  const power = Math.min(1.4, 0.65 + Math.abs(speed || 0) / 40);
  playSoundEvent('slam_boom', { volume: Math.min(1.3, 0.85 + power * 0.3), minGap: 0 });
  spawnAbilityAOEFX(new THREE.Vector3(origin.x, 0.1, origin.z), 0.95 * (1 + radius * 1.1), color);
  for (let k = 0; k < 24; k++) {                                // dust and chips off the floor
    const a = k / 24 * Math.PI * 2 + Math.random() * 0.2, r = radius * (0.2 + Math.random() * 0.3), dust = k % 2 === 0, out = (dust ? 2 : 3.2) * power;
    PVP_SPECKS.add(dust ? 'puff' : 'chip', { at: { x: origin.x + Math.cos(a) * r, y: 0.12, z: origin.z + Math.sin(a) * r },
      v: { x: Math.cos(a) * out, y: dust ? 0.5 : 2.5 + Math.random() * 2.5, z: Math.sin(a) * out },
      ...(dust ? { size: 0.2, color: 0xb9ad98, alpha: 0.4, life: 0.8, grow: 3 } : { size: 0.025 + Math.random() * 0.035, color: 0x8a7861, life: 0.6, fall: 13, spin: 12, hold: 0.6 }) });
  }
  _slamShakeT = 0.6; _slamShakeAmp = 0.045 * power;
  _realismLandKick = Math.max(_realismLandKick, 1.2);
}
function updateSlamShake(dt) {
  if (_slamShakeT <= 0) return;
  _slamShakeT = Math.max(0, _slamShakeT - dt);
  const mult = gameplaySettingMult('cameraShake');
  if (mult <= 0) return;
  const a = _slamShakeAmp * (_slamShakeT / 0.6) * mult;
  const dp = (Math.random() - 0.5) * 2 * a, dy = (Math.random() - 0.5) * 2 * a * 0.7;
  euler.x += dp; euler.y += dy;
  euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x));
  camera.quaternion.setFromEuler(euler);
  _shakePitch += dp; _shakeYaw += dy;                       // the same bookkeeping a gunshot uses, so it settles back
}

const actionWind = { canvas: null, points: [], model: null, speed: 0, broken: true };
function clearActionWind() {
  actionWind.points.length = 0; actionWind.model = null; actionWind.speed = 0; actionWind.broken = true;
  if (actionWind.canvas) actionWind.canvas.style.display = 'none';
}
const lessMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
function updateActionWind(dt) {
  if (!gameStarted || isDead || SOCIAL_VIEW.mode || match?.type === 'wave_dash' || pilotedVehicle?.vv) {
    clearActionWind(); return;
  }
  const now = performance.now(), reduced = lessMotion?.matches;
  const model = activeSlot === 'melee' ? meleeModels[selectedMeleeIdx] : null;
  const swinging = PLAYER_VIEW.mode === 'first' && model?.visible && (meleeDash || batCrowdCharge || meleeSlam || chainMaulSwing
    || (meleeSwingT < 1 && ['revup', 'spin'].includes(meleeAbilityBuff?.type)));
  if (model !== actionWind.model) { actionWind.points.length = 0; actionWind.model = model; actionWind.broken = true; }
  if (swinging) {
    if (!model._windTipLocal) {
      const box = new THREE.Box3(); _mechAllParts(model).forEach(p => box.union(p.box));
      if (!box.isEmpty()) {
        model._windTipLocal = box.getCenter(new THREE.Vector3());
        model._windTipLocal.z = box.min.z + Math.min(0.04, (box.max.z-box.min.z)*0.12);
      }
    }
    if (model._windTipLocal) {
      model.updateWorldMatrix(true, true);
      const world = model.localToWorld(model._windTipLocal.clone());
      const local = camera.worldToLocal(world.clone()), p = world.project(camera);
      if (local.z < -0.035 && Math.abs(p.x) < 1.6 && Math.abs(p.y) < 1.6) {
        actionWind.points.push({ x: p.x, y: p.y, t: now, start: actionWind.broken });
        actionWind.broken = false;
      } else actionWind.broken = true;
    }
  } else actionWind.broken = true;
  while (actionWind.points.length && (now-actionWind.points[0].t >= 260 || actionWind.points.length > 48)) actionWind.points.shift();
  const speed = Math.hypot(playerVelocity.x, playerVelocity.z);
  const target = THREE.MathUtils.clamp((speed-Math.max(9,SPEED*DEFAULT_MOVE_MULT*1.25))/10,0,1);
  actionWind.speed += (target-actionWind.speed)*easeBy(10,dt);
  if (actionWind.points.length < 2 && actionWind.speed < 0.01) {
    if (actionWind.canvas) actionWind.canvas.style.display = 'none';
    return;
  }
  if (!actionWind.canvas) {
    const canvas = document.createElement('canvas'); canvas.id = 'action-wind';
    canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:70';
    document.body.appendChild(canvas); actionWind.canvas = canvas;
  }
  const canvas = actionWind.canvas, w = window.innerWidth, h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1,1.5);
  if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
    canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
  }
  canvas.style.display = 'block';
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,w,h);
  ctx.fillStyle = '#ffffff';
  const points = actionWind.points;
  for (let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i]; if (b.start) continue;
    const life=1-(now-b.t)/260, x=(a.x+1)*w/2, y=(1-a.y)*h/2, bx=(b.x+1)*w/2, by=(1-b.y)*h/2;
    const distance=Math.hypot(bx-x,by-y);
    if (distance<0.5 || distance>Math.max(w,h)*0.65) continue;
    const nx=-(by-y)/distance, ny=(bx-x)/distance;
    const tail=a.start?0:Math.max(0,1-(now-a.t)/260);
    for (const [width,alpha] of [[82,0.12],[42,0.40],[18,0.94]]) {
      const scale=width*0.5*Math.min(1,h/800), wa=scale*tail*tail, wb=scale*life*life;
      ctx.globalAlpha=alpha*life*(reduced?0.5:1);
      // A broad blade ribbon with a pointed tail, not a round-ended light tube.
      ctx.beginPath(); ctx.moveTo(x+nx*wa,y+ny*wa); ctx.lineTo(bx+nx*wb,by+ny*wb);
      ctx.lineTo(bx-nx*wb,by-ny*wb); ctx.lineTo(x-nx*wa,y-ny*wa); ctx.closePath(); ctx.fill();
    }
  }
  const power=actionWind.speed;
  if (power>0.01) {
    ctx.globalAlpha=power*(reduced?0.18:0.48);
    // A peripheral, broken white ring: the crosshair and target area stay clear.
    for (let i=0;i<4;i++) {
      const a=i*Math.PI/2+0.22;
      ctx.beginPath();
      for (const side of [1,-1]) for (let j=0;j<=16;j++) {
        const t=side===1?j/16:1-j/16, angle=a+t*0.85;
        const thickness=Math.sin(t*Math.PI)*7*Math.min(1,h/800)*power*side;
        const x=w/2+Math.cos(angle)*(w*0.47+thickness), y=h/2+Math.sin(angle)*(h*0.46+thickness);
        if(side===1&&j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.closePath();ctx.fill();
    }
    if (!reduced) for (let i=0;i<32;i++) {
      const a=i/32*Math.PI*2, pulse=(now*0.001*(1.8+power)+i*0.618)%1;
      const r=0.84+pulse*0.40, length=0.06+power*0.14;
      ctx.globalAlpha=power*(1-pulse)*0.80;
      const tx=w/2+Math.cos(a)*w*0.48*r, ty=h/2+Math.sin(a)*h*0.48*r;
      const bx=w/2+Math.cos(a)*w*0.48*(r+length), by=h/2+Math.sin(a)*h*0.48*(r+length);
      const size=(6+(i%3)*3)*Math.min(1,h/800)*(0.5+power*0.5);
      const dx=bx-tx,dy=by-ty,distance=Math.hypot(dx,dy),nx=-dy/distance,ny=dx/distance;
      ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(bx+nx*size,by+ny*size);
      ctx.lineTo(bx-nx*size,by-ny*size);ctx.closePath();ctx.fill();
    }
  }
  ctx.globalAlpha=1;
}

// ── 🗡️ Dash abilities: a real dash, not a teleport ────────────────────────────────────────────────────────────────────
// Sabre Lunge, Shield Charge, Shoulder Rush, Charge!, Ghost Dash all moved you the whole distance inside one frame
// and looked at whoever was nearest afterwards -- nothing on screen between the key press and the arrival. Now the
// body covers the ground in a fifth of a second with the weapon thrust out in front, and everything it passes
// through is hit once.
let meleeDash = null;

function finishMeleeDash() {
  if (meleeDash) restMeleeModel(meleeDash.model);
  meleeDash = null;
}

function startMeleeDash(item, ab, weaponId, now, skip, dirOverride) {
  cancelInspect();
  const model = meleeModels[selectedMeleeIdx];
  if (!model) return false;
  const dist = ab.distance || 6;
  meleeDash = { item, ab, model, weaponId, dir: dirOverride || _meleeForwardXZ(), left: dist, speed: dist / (ab.dashTime || 0.2),
    elapsed: 0, hit: new Set(skip || []), stopped: false, epoch: matchEpoch, now, carried: [], flung: false };
  meleeSwingT = 1;
  lastMelee = Date.now();
  _fovPunch = Math.max(_fovPunch, 6);
  if (!ab.quiet) playSoundEvent(ab.type === 'melee_spinslash' ? 'melee_whirlwind' : ab.type === 'melee_charge' ? 'melee_heavy' : 'melee_blade', { volume: 1.0, minGap: 0 });
  return true;
}

function updateMeleeDash(dt) {
  const s = meleeDash;
  if (!s) return;
  if (meleeMoveOver(s)) { finishMeleeDash(); return; }
  s.elapsed += dt;
  if (s.left > 0 && !s.stopped) {
    const step = Math.min(s.left, s.speed * dt), before = camera.position.clone();
    moveWithWalls(s.dir, step); resolveWallCollisions();
    if (camera.position.distanceTo(before) < step * 0.25) s.stopped = true;
    s.left -= step;
    if (isOutOfBoundsXZ(camera.position.x, camera.position.z)) { killLocalOutOfBounds(); finishMeleeDash(); return; }
    const charge = s.ab.type === 'melee_charge';
    for (const pid of s.carried) { const cb = resolveBot(pid); if (cb && !cb.dead) { cb.kbVX = s.dir.x * s.speed; cb.kbVZ = s.dir.z * s.speed; } }       // skewered: they are carried along with you
    if (!s.ab.noHit) for (const [pid, mesh] of Object.entries(remoteMeshes)) {
      if (s.hit.has(pid) || !mayStrike(pid, mesh)) continue;
      const body = mesh.position.clone(); body.y += 0.95;
      const off = body.clone().sub(camera.position);
      if (Math.hypot(off.x, off.z) > (s.ab.reach || 2.1) || Math.abs(off.y) > 1.7) continue;
      s.hit.add(pid);
      // The spin-slash has its own number (the axe's own table value is the plain swing's).
      const own = s.ab.type === 'melee_spinslash' || s.ab.override ? s.ab.damage : undefined;
      if (hurtFoe(pid, mesh, `lunge_${myId}_${s.now}_${pid}`, s.weaponId, body, s.ab.damage || s.item.damage, own)) {
        if (s.ab.shove) comboShove(pid, mesh, s.dir.x, s.dir.z, s.ab.shove.force || 0, s.ab.shove.up || 0);
        if (s.ab.carry) s.carried.push(pid);
        if (meleeCombo) meleeCombo.victim = pid;
        if (charge) {                                          // a charge rams: the target is driven ahead of you
          const bot = resolveBot(pid);
          if (bot && !bot.dead) { bot.kbVX = (bot.kbVX || 0) + s.dir.x * 14; bot.kbVZ = (bot.kbVZ || 0) + s.dir.z * 14; }
        }
      }
      spawnHitParticle(body);
      playSoundEvent('melee_impact', { material: charge ? 'heavy' : (MELEE_SWING_SOUND[s.item.baseId || s.item.id] || 'blade'), volume: 0.9, minGap: 40 });
    }
  }
  if (s.ab.carry && !s.flung && (s.left <= 0 || s.stopped)) {                  // the end of the run: they are thrown off the spear
    s.flung = true;
    const F = s.ab.fling || { force: 30, up: 8 };
    for (const pid of s.carried) { const fm = remoteMeshes[pid]; if (fm) comboShove(pid, fm, s.dir.x, s.dir.z, F.force, F.up); }
    if (s.carried.length) { _fovPunch = Math.max(_fovPunch, 9); _slamShakeT = Math.max(_slamShakeT, 0.4); _slamShakeAmp = Math.max(_slamShakeAmp, 0.03); }
  }
  const run = (s.ab.distance || 6) / s.speed;
  if (s.elapsed >= run + 0.2) finishMeleeDash();
}

function poseMeleeDash() {
  const s = meleeDash;
  if (!s) return;
  const run = (s.ab.distance || 6) / s.speed;
  const ease = _easeK;
  const into = ease(s.elapsed / 0.07), out = ease((s.elapsed - run) / 0.2), w = into * (1 - out);
  const shield = !!s.item.shield;
  const m = s.model;
  m.rotation.order = 'YXZ';
  if (s.ab.pose && COMBO_POSES[s.ab.pose]) {                // a dash with a motion of its own (the skewer: the spear driven out and held)
    const v = _comboPoseAt(COMBO_POSES[s.ab.pose], Math.min(1, s.elapsed / (run + 0.2)));
    m.position.set(MELEE_REST_POS.x + v[0], MELEE_REST_POS.y + v[1], MELEE_REST_POS.z + v[2]); m.rotation.set(v[3], v[4], v[5]);
    return;
  }
  if (s.ab.type === 'melee_spinslash') {
    // 🌀 The axe circles the player (right, across the front, left, behind,
    // and back to the right), blade out, laid flat. It eases into the circle and out to rest.
    const p = Math.max(0, Math.min(1, s.elapsed / run));
    const th = 1.05 - ease(p) * Math.PI * 2 * (s.ab.spins || 1);
    const r = 0.42, cy = -0.17, cz = -0.12;
    const o = out;                                    // 0 -> 1 over the recovery
    const blend = (a, b) => a + (b - a) * o;
    const into2 = ease(s.elapsed / 0.08);
    const px = r * Math.sin(th), pz = cz - r * Math.cos(th);
    m.position.set(
      MELEE_REST_POS.x + (blend(px, MELEE_REST_POS.x) - MELEE_REST_POS.x) * into2,
      MELEE_REST_POS.y + (cy - MELEE_REST_POS.y) * into2 * (1 - o),
      MELEE_REST_POS.z + (blend(pz, MELEE_REST_POS.z) - MELEE_REST_POS.z) * into2);
    // Recover by the shortest angle, rather than unwinding both turns backwards.
    const yaw = s.elapsed > run ? Math.atan2(Math.sin(-th), Math.cos(-th)) * (1 - o) : -th;
    m.rotation.set(0.15 * into2 * (1 - o), yaw, 1.15 * into2 * (1 - o));
    return;
  }
  m.position.set(MELEE_REST_POS.x - 0.04 * w, MELEE_REST_POS.y + 0.02 * w, MELEE_REST_POS.z + (shield ? -0.20 : -0.30) * w);
  m.rotation.set(shield ? 0.05 * w : -0.12 * w, 0.10 * w, 0);
}

// ── 🪓 Auto-swing abilities: swing forward, and go with it ────────────────────────────────────────────────────────────
// Rev Up / Slash Combo / Butcher / Spetsnaz Combo swing on their own while the buff lasts. They used to retrigger
// the swing every frame, so its animation was restarted before it moved and the weapon sat frozen at the start of
// its wind-up while the hits landed. Each auto swing now runs its whole stroke, and carries you forward a metre
// or two as it goes (stopping short of whoever is in front -- it closes the gap, it does not run through them).
let autoLunge = null;

function startAutoLunge(dist) {
  if (!(dist > 0)) return;
  const dir = _meleeForwardXZ();
  autoLunge = { dir, left: Math.min(dist * 1.5, (autoLunge ? autoLunge.left : 0) + dist), speed: dist / 0.12, epoch: matchEpoch };
}

function updateAutoLunge(dt) {
  const s = autoLunge;
  if (!s) return;
  if (isDead || !gameStarted || SOCIAL_VIEW.mode || s.epoch !== matchEpoch || meleeAbilityBuff?.type !== 'revup' || activeSlot !== 'melee') { autoLunge = null; return; }
  for (const [pid, mesh] of Object.entries(remoteMeshes)) {
    if (!mayStrike(pid, mesh)) continue;
    const off = mesh.position.clone().sub(camera.position); off.y = 0;
    const along = off.dot(s.dir), lateral = Math.abs(off.x * s.dir.z - off.z * s.dir.x);
    if (along > 0 && along < 1.15 && lateral < 0.9) { autoLunge = null; return; }
  }
  const step = Math.min(s.left, s.speed * dt), before = camera.position.clone();
  moveWithWalls(s.dir, step); resolveWallCollisions();
  if (isOutOfBoundsXZ(camera.position.x, camera.position.z)) { autoLunge = null; killLocalOutOfBounds(); return; }
  s.left -= step;
  if (s.left <= 0.001 || camera.position.distanceTo(before) < step * 0.3) autoLunge = null;
}

// ⛽ The saw coughing: the message, once every couple of seconds, and a dry-fire click.
// 🪚 A held ability (the chainsaw's Rev Up) lasts exactly as long as the key does: the instant E, G or the touch button comes up it stops.
let _touchAbilityDown = false;
function releaseHeldAbility() {
  if (meleeAbilityBuff && meleeAbilityBuff.hold) { meleeAbilityBuff = null; updateAbilityHUD(); }
}
function chainsawSputter(pressed) {
  const now = performance.now();
  if (now - _chainsawDryAt < 2200) return;
  _chainsawDryAt = now;
  playSoundEvent('dry_fire', { volume: 0.8, minGap: 0 });
  flashAbilityName(pressed ? 'OUT OF FUEL — RESPAWN TO REFILL' : 'OUT OF FUEL');
}

// Runs every frame: the rev burns fuel for as long as it lasts, and the saw dies in the middle of it if the tank does;
// then the gauge under the ability box (only while a chainsaw is in hand).
function updateChainsawFuel(dt) {
  const it = (activeSlot === 'melee') ? equippedMeleeItem() : null;
  const saw = !!it && (it.baseId || it.id) === 'chainsaw';
  if (saw && meleeAbilityBuff?.type === 'revup' && !isDead) {
    chainsawFuel = Math.max(0, chainsawFuel - (it.ability?.fuelDrain || 12) * dt);
    if (chainsawFuel <= 0) {
      meleeAbilityBuff = null;                                    // it coughs, and it is just a lump of iron now
      playSoundEvent('dry_fire', { volume: 0.9, minGap: 0 });
      showAnnouncement('OUT OF FUEL', 'The saw is dead until you respawn', '#ff9a2a', 1600);
      updateAbilityHUD();
    }
  }
  if (!saw && !_fuelHud.shown) return;
  let row = document.getElementById('fuel-row');
  _fuelHud.shown = saw;
  if (!saw) { if (row) row.style.display = 'none'; return; }
  const hud = document.getElementById('ability-hud');
  if (!row) {
    if (!hud) return;
    row = document.createElement('div');
    row.id = 'fuel-row';
    row.style.cssText = 'margin-top:6px;font-size:11px;letter-spacing:1px;color:#ffb347;';
    row.innerHTML = '<span id="fuel-label">\u26fd FUEL</span><div style="width:100%;height:6px;background:#333;border-radius:3px;overflow:hidden;margin-top:2px;">'
      + '<div id="fuel-fill" style="height:100%;width:100%;background:#ff9a2a;border-radius:3px;transition:width .1s,background .2s"></div></div>';
    hud.appendChild(row);
  }
  if (row.style.display === 'none') row.style.display = '';
  const f = Math.max(0, Math.min(1, chainsawFuel / CHAINSAW_FUEL_MAX)), shown = Math.ceil(chainsawFuel);
  if (shown !== _fuelHud.last) {
    _fuelHud.last = shown;
    const fill = document.getElementById('fuel-fill'), label = document.getElementById('fuel-label');
    if (fill) { fill.style.width = (f * 100).toFixed(1) + '%'; fill.style.background = f > 0.5 ? '#ff9a2a' : f > 0.2 ? '#ffd23a' : '#ff3a2a'; }
    if (label) label.textContent = chainsawFuel <= 0 ? '\u26fd OUT OF FUEL' : '\u26fd FUEL ' + shown;
  }
}

// Plays the item's own swing animation (the one tryMelee runs) without a hit test: an ability that should LOOK like
// something being swung -- Pan Clang, Homerun, Bonk, the cane's Yank, a knife's Backstab -- and had no animation.
function playAbilitySwing(item, as) {                        // as: the name of the blow, for hands that have a move of their own for it (cat-claws.js)
  if (activeSlot !== 'melee' || selectedMeleeIdx === null || batCrowdCharge || meleeSlam || meleeDash) return;
  const model = meleeModels[selectedMeleeIdx];
  if (!model || !model.visible) return;
  beginSwingAnim(model, MELEE_SWING[_meleeSwingId(selectedMeleeIdx)], item.cooldown, 0.7, 460);
  if (as && model._comboFrame) { model._swingAs = as; meleeSwingDur = 400; model._comboFrame(as, 0); }
}

