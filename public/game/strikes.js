// 🏹 The pull before an arrow goes: tryShoot starts it. With the trigger held (a `holdDraw` bow) the string stays back until you let go;
// without one (auto-shoot) it looses by itself after `drawMs`. Changing weapon, dying or a menu lets the string down without a shot.
let _bowShot = null;
function looseBow(shot) {
  shot.loose = true; try { tryShoot(); } finally { shot.loose = false; }
  shot.loosedAt = performance.now();
}
function releaseBowDraw() {                                                      // you let go of the trigger
  const shot = _bowShot; if (!shot || !shot.hold || shot.loosedAt || shot.released) return;
  shot.released = true; shot.chargeMs = performance.now() - shot.start;
}
function startBowDraw(ms, hold) {
  if (_bowShot && !_bowShot.loosedAt) return;                                    // already pulling
  const shot = _bowShot = { idx: currentWeaponIdx, slot: activeSlot, model: weaponModels[currentWeaponIdx], start: performance.now(), ms, loose: false, loosedAt: 0, hold: !!hold, released: false, chargeMs: 0, full: false };
  if (hold) return;                                                              // updateBowDraw looses it when you let go
  setTimeout(() => {
    if (_bowShot !== shot) return;
    if (currentWeaponIdx !== shot.idx || activeSlot !== shot.slot || isDead) { endBowDraw(); return; }
    looseBow(shot);
  }, ms);
}
function endBowDraw() {
  const shot = _bowShot; if (!shot) return;
  _bowShot = null;
  shot.model?._bowRig?.set(0);
  const H = shot.model?._hands; if (H && shot.handMoved) H.rear.position.z = H.rearHome.z;
}
// The picture of it: the pull speeding in, the string snapping home and humming, the draw hand coming back with it and then letting go.
function updateBowDraw() {
  // trigger still down when the next arrow is on the string (or the bow finishes coming up): pull again by itself
  if (shooting && (!_bowShot || _bowShot.loosedAt) && (activeSlot === 'primary' || activeSlot === 'secondary') && currentWeapon?.holdDraw
      && !reloading && !isDead && !countdownActive && equipReady() && (weaponAmmo[currentWeaponIdx]?.ammo > 0 || adminInfiniteAmmoActive())) tryShoot();
  const shot = _bowShot; if (!shot) return;
  const model = shot.model, rig = model?._bowRig, now = performance.now();
  if (model !== weaponModels[currentWeaponIdx] || activeSlot !== shot.slot || isDead) { endBowDraw(); return; }
  const fullMs = currentWeapon.holdDraw?.fullMs || shot.ms;
  if (shot.hold && !shot.loosedAt) {
    if (shot.released) { if (now - shot.start >= shot.ms) looseBow(shot); }
    else if (!shooting) { endBowDraw(); return; }                                // a menu or a round reset took the trigger, not you: no arrow
    else if (!shot.full && now - shot.start >= fullMs) { shot.full = true; flashAbilityName('FULL CHARGE!'); }
  }
  const since = shot.loosedAt ? (now - shot.loosedAt) / 1000 : -1;
  if (since > 0.34) { endBowDraw(); return; }
  if (!rig) return;
  let k;
  if (since < 0) {
    const t = Math.min(1, (now - shot.start) / shot.ms); k = 1 - (1 - t) * (1 - t);
    if (shot.hold) {                                                             // most of the way at once, the rest as the charge builds; it trembles at full
      const c = Math.min(1, (now - shot.start) / fullMs); k *= 0.66 + 0.34 * c;
      if (c >= 1) k += Math.sin(now * 0.09) * 0.012;
    }
    shot.k = k;
  } else if (since < 0.035) k = (shot.k ?? 1) * (1 - since / 0.035);
  else k = Math.sin((since - 0.035) * 150) * Math.exp(-(since - 0.035) * 14) * 0.11 * (shot.k ?? 1);
  rig.set(k);
  const H = model._hands;
  if (!H || reloading) return;                                                   // (a reload has the hands)
  const back = rig.travel * (shot.k ?? 1);                                       // where the hand was when it let go
  const hand = since < 0 ? rig.travel * k : since < 0.09 ? back + 0.022 * Math.sin(since / 0.09 * Math.PI / 2) : (back + 0.022) * Math.max(0, 1 - (since - 0.09) / 0.16);
  H.rear.position.z = H.rearHome.z + hand; shot.handMoved = true;
}

let _shotStampAt = 0;
function tryShoot() {
  if (window.PVP_DOMAIN?.editing) return;
  if (inLobby) return;   // 🛋️ the lobby's fists cannot hit, shoot or throw anything
  if (window.PVP_LOBBY_CASE?.active) return;
  if (helpless()) return;
  if (window.PVP_UNDERWORLD?.paused) return;
  if (match && match.dice && match.dice.me && match.dice.me.rolling) return;   // 🎲 the dice are in your hand
  if (!equipReady()) { if (shooting) equipNudge(); return; }                   // ⏱️ it is still coming up
  if(currentWeapon?.prototype && !currentUser?.isAdmin)return;
  if (SOCIAL_VIEW.mode) return;
  if (MISSILE_CAM.active) return;                                                // your hands are on the missile
  if ((!pointerLocked && !gameStarted) || isDead) return;
  if (currentWeapon?.id==='fission_disc') { withPack('disc', () => window.PVP_FISSION_DISC.fire()); return; }
  if (currentWeapon?.id==='supernova') { window.PVP_SUPERNOVA?.startCharge(); return; }
  if (currentWeapon?.id==='harpoon_gun' && window.PVP_TETHER_WEAPONS?.full) { dryFire();return; }
  weaponReadyUntil = performance.now()+220;
  if (reloading) {
    const pool = weaponAmmo[currentWeaponIdx];
    if (pool && pool.ammo > 0) {
      cancelReload();
      playSoundEvent('click', { volume: 0.28, pitch: 1.25, minGap: 45 });
    } else {
      return;
    }
  }
  cancelInspect();
  if (countdownActive) return; // can't fire during pre-round countdown
  if (KILLCAM.active) return;  // killcam playback is locked
  const now = Date.now();
  const wStats = effectiveGunStats(currentWeapon);
  // Switchblade Gun: in knife mode → swing a close-range melee instead of firing
  if (currentWeapon.id === 'switchblade_gun' && !switchbladeCharged && switchbladeMode === 'knife') {
    if (now - lastShot < 280) return; // knife swing CD
    lastShot = now;
    doSwitchbladeKnifeSwing();
    return;
  }
  if (currentWeapon.id === 'javelin_launcher') {
    tryLaunchJavelin(currentWeapon);
    return;
  }
  const activeRateMult = ((abilityBuff?.weaponId === currentWeapon.id && abilityBuff.rateMult) ? abilityBuff.rateMult : 1)
    * (Date.now() < activeReloadBoostUntil ? ACTIVE_RELOAD_RATE : 1) * (modeRules().tempo?.() ?? 1);
  const forcedShot = forcedCycleShot;
  const effectiveFireRate = wStats.id === 'chain_gun' ? chainGunFireInterval() : wStats.fireRate;
  if (!forcedShot && now - lastShot < effectiveFireRate * activeRateMult) return;
  if (!forcedShot && wStats.id === 'minigun' && !minigunReadyToFire(now)) return;
  if (!forcedShot && wStats.cycleBurst && startCycleBurst(wStats)) return;
  let heat = null;
  if (wStats.heatShots) {
    heat = weaponHeatState[currentWeapon.id] || (weaponHeatState[currentWeapon.id] = { shotCount: 0, cooldownUntil: 0 });
    if (now < heat.cooldownUntil) return; // overheated — locked out until cooldown ends
    if (heat.shotCount >= wStats.heatShots) {
      // Safety net: normally the burst self-completes and starts the cooldown
      // below, so this only fires if something reset shotCount unexpectedly.
      heat.cooldownUntil = now + wStats.heatCooldown;
      heat.shotCount = 0;
      flashAbilityName('OVERHEATED');
      return;
    }
  } else if (wStats.heatWindow) {
    if (wStats.heatSkipADS && isADS) {
      // Aiming keeps the barrel spinning — no warm-up needed, and it wipes
      // the heat clock so dropping back to hip-fire afterward starts clean.
      const st = weaponHeatState[currentWeapon.id];
      if (st) { st.windowStart = 0; st.cooldownUntil = 0; }
    } else {
      heat = weaponHeatState[currentWeapon.id] || (weaponHeatState[currentWeapon.id] = { windowStart: 0, lastFireAt: 0, cooldownUntil: 0 });
      if (now < heat.cooldownUntil) return; // overheated — locked out until the warm-up ends
      if (!heat.windowStart || now - heat.lastFireAt > wStats.fireRate * 3) heat.windowStart = now; // trigger released — fresh window
      if (now - heat.windowStart >= wStats.heatWindow) {
        heat.cooldownUntil = now + wStats.heatCooldown;
        heat.windowStart = 0;
        flashAbilityName('OVERHEATED');
        return;
      }
    }
  }
  const pool = weaponAmmo[currentWeaponIdx];
  const adminInfAmmo = (adminInfiniteAmmoActive() && currentWeapon.id!=='omega_pistol') || !!currentWeapon.endless;   // (an endless gun spends nothing)
  if (pool.ammo <= 0 && !adminInfAmmo) { reloadOrClick(pool, wStats); return; }
  if (wStats.drawMs && !forcedShot && !_bowShot?.loose) { startBowDraw(wStats.drawMs, shooting && !!currentWeapon.holdDraw); return; }   // 🏹 pull first; the draw calls back to loose
  const preShotAmmo = pool.ammo;

  const shotStamp = now === _shotStampAt ? `${now}b` : String(now);     // (two rounds in one frame are still two rounds)
  _shotStampAt = now;
  const interval=effectiveFireRate*activeRateMult, late=now-lastShot-interval;
  // With the trigger held, a shot that came due part of the way through a frame counts from when it was due: 60 or 144 frames, the same
  // rounds a minute. (Anything later than one frame was a fresh pull, and counts from now.)
  lastShot = shooting && late >= 0 && late <= frameGap ? now - late : now;
  if (wStats.id === 'chain_gun') chainGunAdvanceSpin();
  // Sustained-fire spread bloom: a weapon can get a little less precise the
  // longer the trigger stays down, on top of its fixed recoil climb. Applies
  // to THIS shot using whatever built up from previous shots, then grows for
  // the next one — so the opening shot of a burst is always clean.
  let bloomAdd = 0;
  if (wStats.spreadBloom) {
    const bloom = wStats.spreadBloom;
    const bs = spreadBloomState[currentWeapon.id] || (spreadBloomState[currentWeapon.id] = { amount: 0, lastShotAt: 0 });
    if (now - bs.lastShotAt > wStats.fireRate * 3) bs.amount = 0; // trigger released — reset
    bloomAdd = bs.amount;
    bs.amount = Math.min(bloom.max, bs.amount + bloom.perShot);
    bs.lastShotAt = now;
  }
  if (heat && wStats.heatShots) {
    heat.shotCount++;
    if (heat.shotCount >= wStats.heatShots) {
      // Burst complete (3rd shot just fired) — start the lockout immediately
      // rather than waiting for a wasted next trigger pull to discover it.
      heat.cooldownUntil = now + wStats.heatCooldown;
      heat.shotCount = 0;
      if (!wStats.quietBurst) flashAbilityName('OVERHEATED');
    } else {
      // Auto-continue the burst: one tap or one auto-fire tick fires all N
      // shots on its own, whether or not the trigger is still held.
      const burstIdx = currentWeaponIdx, burstSlot = activeSlot;
      setTimeout(() => { if (currentWeaponIdx === burstIdx && activeSlot === burstSlot && !isDead) { if (wStats.quietBurst) lastShot = 0; tryShoot(); } }, wStats.fireRate);   // (a committed burst: the rate gate must not eat its second bullet)
    }
  } else if (heat && wStats.heatWindow) {
    heat.lastFireAt = now;
  }
  addRecoil(currentWeapon);
  if (!adminInfAmmo) pool.ammo = Math.max(0, pool.ammo - (wStats.ammoPerShot || 1)); // ⚡ admin infinite ammo: don't decrement   (a volley of spheres costs one round each: ammoPerShot)
  ammo = pool.ammo;
  syncHeldAmmoModelForIndex(currentWeaponIdx);
  updateAmmoHUD();
  autoReloadSoon(pool, wStats);
  expireSpawnShield(); // firing breaks the spawn shield
  try { afterPlayerShot(currentWeapon.id, now); } catch (e) { console.warn('[shot fx]', e); }   // flame jet, water spray
  // the revolver shotgun's kick throws the shooter back from where they aim: a weaker Air Blast, once a pull
  if (wStats.shotBoost && !pilotedVehicle) applyFlameAirImpulse(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(-wStats.shotBoost));
  matchNoteShot(currentWeapon.id, wStats.pellets || 1);            // (the match analysis)
  modeRules().shot?.(currentWeapon.id, wStats.pellets || 1);

  const shotViolence = weaponKickStrength(wStats, wStats.pellets || 1);
  const model = weaponModels[currentWeaponIdx];
  if (model && model._akimbo) akimboFire(model);       // the other hand: its flash, its kick, and the bullet leaves its muzzle
  triggerMuzzleBlast(model, { duration: 92 + shotViolence * 24 * hyperrealismFactor('muzzle'), scale: Math.min(hyperrealisticOn() ? 3.55 : 2.25, 1.05 + shotViolence * 0.34 * hyperrealismFactor('muzzle')), weapon: wStats });
  kickWeaponVisual(wStats, wStats.pellets || 1);

  const muzzleWorld = new THREE.Vector3();
  if (model._stockShotOrigin) model.localToWorld(muzzleWorld.copy(model._stockShotOrigin));
  else model._flash.getWorldPosition(muzzleWorld);
  let baseDir = new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).normalize();
  shockDeflect(baseDir);                                       // ⚡ (shocked: the shot goes where the jittering crosshair is)
  // ⚡ Admin aimbot: a shot fired anywhere inside the red ring, with an enemy inside it, goes to that enemy
  if (adminCheats.aimbot && currentUser?.isAdmin) {
    const lock = adminAimbotTarget();
    if (lock) baseDir = lock.pos.clone().sub(camera.position).normalize();
  }
  aimFromMuzzle(muzzleWorld, baseDir);
  let trickShotTarget = null;

  // Apply ability buff for this shot
  const ab = (abilityBuff && abilityBuff.weaponId === currentWeapon.id) ? abilityBuff : null;
  const shotPellets  = ab?.pellets      ?? wStats.pellets;
  const shotSpread   = (movementWeaponSpread(wStats) + bloomAdd) * (ab?.spreadMult ?? 1) * (forcedShot?.spreadMult ?? 1) * (isADS && wStats.adsSpreadMult != null ? wStats.adsSpreadMult : 1);
  let shotWeaponId   = forcedShot?.weaponId ?? ab?.weaponAbId ?? (wStats.damageId || currentWeapon.id);
  const drawnMs      = currentWeapon.holdDraw && _bowShot?.loose && _bowShot.hold ? _bowShot.chargeMs : 0;      // 🏹 how long the string was held back
  const drawTier     = !drawnMs ? 0 : drawnMs >= currentWeapon.holdDraw.fullMs ? 2 : drawnMs >= currentWeapon.holdDraw.midMs ? 1 : 0;
  const drawSize     = 1 + Math.min(drawnMs, 2000) / 2000 * 0.6;
  if (drawTier && !ab?.weaponAbId && !forcedShot) shotWeaponId = currentWeapon.id + (drawTier === 2 ? '_ab' : '_c1');
  const shotSpeed    = wStats.bulletSpeed * (ab?.speedMult ?? 1) * (wStats.randomSpeed ? wStats.randomSpeed.min + Math.random() * (wStats.randomSpeed.max - wStats.randomSpeed.min) : 1);   // the Potato Cannon: a different speed every shot
  if (wStats.trickShot) {
    const spec = wStats.trickShot;
    const lockedPid = gunslingerLocked ? gunslingerLockTargetId : null;
    const mesh = lockedPid && remoteMeshes[lockedPid];
    if (mesh && mesh.visible && !players[lockedPid]?.dead && !friendlyFireBlocked(lockedPid, myId) && canSeeBody(mesh)) {
      const hitPos = mesh.position.clone().setY(mesh.position.y + 1.05);
      const direct = hitPos.clone().sub(muzzleWorld);
      if (direct.lengthSq() > 0.0001) {
        direct.normalize();
        baseDir.copy(direct).add(new THREE.Vector3(0, spec.lift || 0.42, 0)).normalize();
        trickShotTarget = { pid: lockedPid, delay: spec.delay || 115, stagger: spec.stagger || 0,
                            accuracy: spec.accuracy == null ? 1 : spec.accuracy, count: Math.max(1, shotPellets | 0) };
      }
    } else if (spec.accuracy == null) {
      // (a salvo with no lock just goes out level and wide, through the pellet loop below: no trick to it)
      baseDir.y = Math.max(baseDir.y, spec.lift || 0.42);
      baseDir.normalize();
    }
  }
  if (currentWeapon.id === 'throwing_knives' && _activeModelSkin[currentWeapon.id]?.id === 'throwing_knives_legend' && preShotAmmo <= 1) {
    muzzleWorld.copy(camera.position).addScaledVector(baseDir, 0.64);
    muzzleWorld.y -= 0.16;
  }

  // Switchblade Gun: charged state fires a 100-dmg shot; subsequent shots are 50 dmg until a hit lands
  if (currentWeapon.id === 'switchblade_gun') {
    if (switchbladeCharged) {
      shotWeaponId = 'switchblade_charged';
      switchbladeCharged = false;
      switchbladeMode = 'pistol'; // start split state in pistol mode
      updateSwitchbladeHUD();
    }
    // else stays as 'switchblade_gun' → 50 dmg
  }
  if (ab && ab.shotsLeft !== undefined) {
    ab.shotsLeft--;
    if (ab.shotsLeft <= 0) abilityBuff = null;
  }
  if (ab?.explodeOnHit) {
    // Schedule AOE at muzzle forward ~3 units after a short delay
    setTimeout(() => {
      doAbilityAOE({ radius: 3, damage: 80, color: 0xff8800 });
    }, 300);
  }

  playWeaponSound(shotWeaponId, { baseWeapon: wStats, volume: Math.min(1.55, 1.04 + shotPellets * 0.045), violence: shotViolence * 1.12 });
  if(preShotAmmo===1&&pool.ammo===0)model._onMagazineEmpty?.();
  if(preShotAmmo===1&&_activeModelSkin[currentWeapon.id]?.id==='revolver_final_notice')playFinalNoticeStamp(.075);
  if (shotViolence > 1.45 && gameplaySettingMult('screenFx') > 0) {
    flashScreen('rgba(255,238,190,0.055)', Math.min(115, 52 + shotViolence * 22));
  }

  if (currentWeapon.id === 'taser') {
    socket.emit('shoot', { x: muzzleWorld.x, y: muzzleWorld.y, z: muzzleWorld.z, dx: baseDir.x, dy: baseDir.y, dz: baseDir.z, weapon: shotWeaponId });
    fireTaserWire(muzzleWorld, baseDir);
  } else if (trickShotTarget) {
    const bColor = wStats.randomBulletColor
      ? PAINTBALL_COLORS[Math.floor(Math.random() * PAINTBALL_COLORS.length)]
      : (forcedShot?.bulletColor ?? wStats.bulletColor);
    // One flight per round in the salvo: each its own way (spread), arriving after its own delay, and each only
    // lands `accuracy` of the time (a single trick shot has accuracy 1 and count 1, as it always did).
    const T = trickShotTarget;
    for (let i = 0; i < T.count; i++) {
      const dir = baseDir.clone();
      if (T.count > 1 && shotSpread > 0) {
        dir.x += (Math.random() - 0.5) * shotSpread * 2;
        dir.y += (Math.random() - 0.5) * shotSpread * 2;
        dir.z += (Math.random() - 0.5) * shotSpread * 2;
        dir.normalize();
      }
      const id = `trick_${myId}_${now}_${i}`;
      spawnLocalBullet(muzzleWorld, dir, id, true, shotSpeed, bColor, forcedShot?.bulletSize ?? wStats.bulletSize, shotWeaponId, {
        visualOnly: true,
        maxRange: 90,
      });
      const wait = T.delay + i * T.stagger + (T.count > 1 ? Math.random() * T.stagger : 0);
      setTimeout(() => {
        if (T.accuracy < 1 && Math.random() >= T.accuracy) return;       // this one went wide
        const mesh = remoteMeshes[T.pid];
        if (!mesh || !mesh.visible || players[T.pid]?.dead || friendlyFireBlocked(T.pid, myId)) return;
        const hitPos = mesh.position.clone().setY(mesh.position.y + 1.05);
        if (!canSeeBody(mesh)) return;
        spawnHitParticle(hitPos);
        emitHit(T.pid, id, shotWeaponId, hitPos, false);
      }, wait);
    }
  } else {
    if(shotWeaponId==='harpoon_gun'||shotWeaponId==='swap_gun')broadcastHeldWeapon();
    const bloomPulse = shotWeaponId === 'storm_bloom' ? { spent: false } : null;
    for (let p = 0; p < shotPellets; p++) {
      const spreadDir = baseDir.clone();
      if (wStats.movementSpread && shotSpread > 0) applyMovementWeaponSpread(spreadDir,shotSpread);
      else if (shotSpread > 0) {
        spreadDir.x += (Math.random()-0.5)*shotSpread*2;
        spreadDir.y += (Math.random()-0.5)*shotSpread*2;
        spreadDir.normalize();
      }
      socket.emit('shoot', {
        x: muzzleWorld.x, y: muzzleWorld.y, z: muzzleWorld.z,
        dx: spreadDir.x, dy: spreadDir.y, dz: spreadDir.z,
        weapon: shotWeaponId, projectileId: `local_${myId}_${shotStamp}_${p}`,
        ...(wStats.ammoPerShot ? { volley: `${myId}_${shotStamp}` } : {}),                  // (a volley: the server lets all of it through)
        ...(wStats.voltArc ? { arc: voltPlan(spreadDir) } : {}),                       // (the Volt Arc: the bolt itself, so everybody sees the same one)
      });
      if (wStats.hitscan) {
        fireHitscanShot(muzzleWorld, spreadDir, shotWeaponId, wStats);
        continue;
      }
      const bColor = wStats.randomBulletColor
        ? PAINTBALL_COLORS[Math.floor(Math.random() * PAINTBALL_COLORS.length)]
        : (forcedShot?.bulletColor ?? ab?.bulletColor ?? wStats.bulletColor);
      spawnLocalBullet(muzzleWorld, spreadDir, `local_${myId}_${shotStamp}_${p}`, true, shotSpeed, bColor, (forcedShot?.bulletSize ?? wStats.bulletSize) * drawSize, shotWeaponId);
      if (wStats.echo) _queueEcho(muzzleWorld, spreadDir, `local_${myId}_${shotStamp}_${p}`, true, shotSpeed, bColor, wStats.bulletSize, shotWeaponId, {}, wStats.echo.ms);
    }
  }
}

function tryUseActive() {
  if (window.PVP_DOMAIN?.editing) return;
  if(liveLoadoutOpen()||inLobby)return;
  if (activeSlot === 'melee') return tryMelee();
  if (activeSlot === 'support') return trySupport();
  return tryShoot();
}

let chainMaulSwing = null;

function finishChainMaulSwing() {
  if (!chainMaulSwing) return;
  const s = chainMaulSwing;
  scene.remove(s.cable); disposeBody(s.cable);
  s.model._chain.visible = true;
  chainMaulSwing = null;
}

function startChainMaulSwing(item) {
  finishChainMaulSwing();
  const model = meleeModels[selectedMeleeIdx];
  const cable = makeChainMaulCable(Math.ceil(item.range / 0.105), 0.035, 0.24, model._cableStyle);
  model._chain.visible = false;
  scene.add(cable);
  chainMaulSwing = { item, model, cable, elapsed: 0, duration: meleeSwingDur / 1000,
    epoch: matchEpoch, aim: camera.quaternion.clone(), damaged: new Set(), pulled: new Set(),
    id: `maul_${myId}_${Date.now()}` };
}

// Both hit zones use the rendered cable, sampled along the arc to avoid frame-rate tunnelling.
function chainMaulHitZone(start, head, previousHead, target) {
  const headPath = new THREE.Line3(previousHead, head);
  const cablePath = new THREE.Line3(start, head);
  const closest = new THREE.Vector3();
  let chainHit = false;
  for (const y of [0.45, 0.95, 1.45]) {
    const p = target.clone(); p.y += y;
    const headDistance = previousHead.distanceToSquared(head) < 1e-10 ? head.distanceToSquared(p)
      : headPath.closestPointToPoint(p, true, closest).distanceToSquared(p);
    if (headDistance < 0.65 * 0.65) return 'head';
    if (start.distanceToSquared(head) > 1e-10
        && cablePath.closestPointToPoint(p, true, closest).distanceToSquared(p) < 0.39 * 0.39) chainHit = true;
  }
  return chainHit ? 'chain' : null;
}

function updateChainMaulSwing(dt) {
  const s = chainMaulSwing;
  if (!s) return;
  if (meleeMoveOver(s)) { finishChainMaulSwing(); return; }
  const oldTime = s.elapsed;
  s.elapsed = Math.min(s.duration, s.elapsed + dt);
  camera.updateMatrixWorld(true);
  const start = s.model.localToWorld(s.model._chainAnchor.clone());
  const steps = Math.max(1, Math.ceil((s.elapsed - oldTime) / 0.008));
  let previous = s.previousHead;
  for (let i = 1; i <= steps; i++) {
    const progress = (oldTime + (s.elapsed - oldTime) * i / steps) / s.duration;
    const phase = THREE.MathUtils.clamp((progress - 0.20) / 0.52, 0, 1);
    const angle = -1.05 + phase * 2.10;
    const extension = 0.6 + (s.item.range - 0.6) * Math.sin(phase * Math.PI);
    const offset = new THREE.Vector3(Math.sin(angle) * extension, -0.12, -Math.cos(angle) * extension);
    const head = start.clone().add(offset.applyQuaternion(s.aim));
    const ray = new THREE.Ray(start, head.clone().sub(start).normalize());
    let distance = start.distanceTo(head);
    for (const box of wallColliders) {
      const hit = ray.intersectBox(box, new THREE.Vector3());
      if (hit) distance = Math.min(distance, Math.max(0, start.distanceTo(hit) - 0.25));
    }
    head.copy(ray.at(distance, new THREE.Vector3()));
    if (progress >= 0.20 && progress <= 0.72) {
      for (const [pid, mesh] of Object.entries(remoteMeshes)) {
        if (!mayStrike(pid, mesh) || mesh.position.distanceToSquared(camera.position) > (s.item.range + 2) ** 2) continue;
        const zone = chainMaulHitZone(start, head, previous || head, mesh.position);
        if (!zone) continue;
        const body = mesh.position.clone(); body.y += 0.95;
        if (!hasLineOfSight(start.x, start.z, body.x, body.z, start.y, body.y)) continue;
        if (zone === 'head' && !s.damaged.has(pid)) {
          s.damaged.add(pid);
          strikeFoe({ pid, mesh, at: body }, s.id, s.item.id, undefined, s.item.damage);
          playSoundEvent('melee_impact', { material: 'heavy', volume: 1, minGap: 60 });
        } else if (zone === 'chain' && !s.pulled.has(pid) && !s.damaged.has(pid) && !inLobby) {
          s.pulled.add(pid);
          reelIn(pid, mesh, 26, 2);
          playSoundEvent('deflect_ping', { volume: 0.65, minGap: 120 });
        }
      }
    }
    previous = head;
  }
  s.previousHead = previous;
  poseChainMaulCable(s.cable, start, previous, 0.015);
  if (s.elapsed >= s.duration) finishChainMaulSwing();
}

function startFistStrike(item) {
  const delay=Math.random()<.3?.06:0;
  fistStrike={item,idx:selectedMeleeIdx,epoch:matchEpoch,map:activeMapName,elapsed:0,start:.085+delay,end:.18+delay};
  const model=meleeModels[selectedMeleeIdx];if(model)model._punchDelay=delay;
}
function updateFistStrike(dt) {
  const s=fistStrike;if(!s)return;
  if(isDead || !gameStarted || countdownActive || match?.over || s.epoch!==matchEpoch || s.map!==activeMapName || activeSlot!=='melee' || s.idx!==selectedMeleeIdx || meleeCombo || meleeSlam || meleeDash){fistStrike=null;return;}
  const previous=s.elapsed;s.elapsed+=Math.max(0,dt);
  if(s.elapsed<s.start)return;
  if(previous>s.end){fistStrike=null;return;}
  const origin=camera.position.clone();origin.y-=.2;
  const forward=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).normalize();
  const reach=new THREE.Line3(origin,origin.clone().addScaledVector(forward,s.item.range));
  let best=null,bestDistance=Infinity;
  for(const [pid,mesh]of Object.entries(remoteMeshes)) {
    if (!mayStrike(pid, mesh) || resolveBot(pid)?.dead) continue;
    const scale=mesh._bodyScale || 1;
    const target=mesh.position.clone().add(new THREE.Vector3(0,scale,0));
    const closest=reach.closestPointToPoint(target,true,new THREE.Vector3());
    if(target.clone().sub(origin).dot(forward)<0 || closest.distanceTo(target)>(s.item.hitboxRadius || .65)+.3*scale)continue;
    if(!hasLineOfSight(origin.x,origin.z,target.x,target.z,origin.y,target.y))continue;
    const distance=origin.distanceToSquared(target);if(distance<bestDistance){best={pid,mesh,target};bestDistance=distance;}
  }
  if(best) {
    fistStrike=null;
    strikeFoe({ pid: best.pid, mesh: best.mesh, at: best.target }, `fist_${myId}_${Date.now()}`, 'fists');
    playSoundEvent('melee_impact',{material:'fist',volume:.95,minGap:60});
    if (meleeModels[s.idx]?._gojo) gojoOnFistHit(meleeModels[s.idx], best.target);
  } else if(s.elapsed>=s.end)fistStrike=null;
}
// How long a stroke of each kind takes: this share of its cooldown, and never longer than so many milliseconds.
const SWING_TIME = {
  slam: [0.78, 600], chop: [0.62, 380], bash: [0.70, 440], thrust: [0.58, 380], stab: [0.42, 260], punch: [0.40, 220], spin: [0.85, 500], slash: [0.65, 440],
};
// The stroke itself, and which side it comes from: decided once, here, not frame by frame.
function beginSwingAnim(model, prof, cd, share, longest) {
  meleeSwingType = MELEE_SWING_TYPES[selectedMeleeIdx] || 'slash';
  meleeSwingDur = prof ? Math.min(prof.ms, cd * 0.95) : Math.min(cd * share, longest);
  meleeSwingT = 0;
  if (!model) return;
  if (model._katana) { katanaCuts(model); return; }
  model._swingAs = null;
  if (meleeSwingType === 'punch') model._punchLeft = !model._punchLeft;
  else if (prof?.alt) model._swingSide = (model._swingSide || 1) * -1;
  else if (meleeSwingType === 'slash') model._slashSide = (model._slashSide || 1) * -1;
  else if (meleeSwingType === 'thrust') model._thrustDir = (model._thrustDir || 1) * -1;
}
function tryMelee() {
  if (inLobby) return;   // 🛋️ the lobby's fists cannot hit, shoot or throw anything
  if (helpless()) return;
  if (window.PVP_BACKROOMS?.active && window.PVP_BACKROOMS.paused) return;
  if (batCrowdCharge || meleeSlam || meleeDash) return;
  if (!equipReady()) { equipNudge(); return; }   // ⏱️ it is still coming up
  if (SOCIAL_VIEW.mode) return;
  if (!gameStarted || isDead) return;
  if (countdownActive) return;
  const item = equippedMeleeItem();
  if (!item) return;
  if ((item.baseId || item.id)==='fists' && meleeCombo) return;
  if (spearSpent(item)) return;                 // all five thrown: there is no spear to swing
  const now = Date.now();
  // An auto-swing buff (Slash Combo, Butcher...) used to swing every 15 ms -- one frame -- which restarted the swing
  // animation before it moved. Each ability names its own cadence (autoMs); the chainsaw keeps its chainsaw rate.
  const revving = meleeAbilityBuff?.type === 'revup';
  const isSaw = (item.baseId || item.id) === 'chainsaw';
  const effectiveCooldown = !revving ? item.cooldown * (modeRules().tempo?.() ?? 1) : isSaw ? (item.ability?.autoMs || 15) : (item.ability?.autoMs || 150);
  const late = now - lastMelee - effectiveCooldown;
  if (late < 0 || askedStab(now)) return;
  lastMelee = (shooting || revving) && late <= frameGap ? now - late : now;      // (held down, it keeps time whatever the frame rate: see tryShoot)
  if ((item.baseId || item.id) === 'knife' && isKnifeBackstabTarget(meleeTarget(item)?.mesh)) { startBackstab(item, now, true); return; }      // a back before you: stab it
  window.PVP_BLACKOUT?.slash(item.baseId||item.id);
  // The sound follows the base weapon, not the skin (whose id equippedMeleeItem() hands back): a skin is a new coat of paint, and a chainsaw
  // painted as pruning shears still sounds like a chainsaw.
  const soundId = item.baseId || item.id;
  const sawDry = soundId === 'chainsaw' && chainsawFuel <= 0;
  if (soundId === 'chainsaw' && !sawDry) {
    playSoundEvent(meleeAbilityBuff?.type === 'revup' ? 'chainsaw_rev' : 'chainsaw_idle', { volume: 1.25, minGap: 120 });
    if (meleeAbilityBuff?.type !== 'revup') chainsawFuel = Math.max(0, chainsawFuel - CHAINSAW_SWING_FUEL);
  } else if (sawDry) {
    playSoundEvent('melee_heavy', { volume: 0.7, minGap: 80 });     // a lump of dead iron
    chainsawSputter(false);
  } else {
    // Per-type swing sound for every other melee
    const swingEvent = ['fists', 'brass_knuckles'].includes(soundId) ? 'melee_fist'
      : ['chain_hammer', 'nunchucks', 'garrote'].includes(soundId) ? 'melee_chain'
      : MELEE_SWING_EVENT[MELEE_SWING_SOUND[soundId]] || 'melee_swing';
    playSoundEvent(swingEvent, { volume: 0.95, minGap: 80 });
    if(meleeModels[selectedMeleeIdx]?._noveltySwing)playEquipSound(meleeModels[selectedMeleeIdx]._noveltySwing);
  }

  // Trigger swing animation — each swing type has its own characteristic duration
  const cd = (revving && !isSaw) ? effectiveCooldown : item.cooldown;   // a stroke that is over before the next one starts
  const swingModel = meleeModels[selectedMeleeIdx];
  beginSwingAnim(swingModel, MELEE_SWING[_meleeSwingId(selectedMeleeIdx)], cd, ...(SWING_TIME[MELEE_SWING_TYPES[selectedMeleeIdx]] || SWING_TIME.slash));
  if (soundId === 'fists') meleeSwingDur = item.cooldown * .95;
  if (revving && item.ability?.lunge) startAutoLunge(item.ability.lunge);   // swing forward, and go with it
  swingModel?._onSwing?.({revving,sawDry});                             // cosmetic swing response, separate from the hit test

  window.PVP_TROWEL?.struck(soundId, item.range);   // 🧱 the Trowel knocks a brick wall loose; any swing freezes a moving one
  if (soundId === 'chain_hammer') { startChainMaulSwing(item); return; }
  const forward = new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).normalize();
  if (window.PVP_BACKROOMS?.active) { window.PVP_BACKROOMS.melee(item, forward); return; }
  if (soundId === 'fists') { startFistStrike(item); return; }
  if (item.windupMs) {
    // 🍳 A blow that lands later: the swing starts now (sound, animation, cooldown), the hit is looked for from windupMs on and
    // keeps being looked for for lingerMs, so the strike comes down where you are looking WHEN it lands, and a target that
    // steps into it late still gets hit. One target per swing, as ever. updateMeleeStrike() runs the window.
    meleeStrike = { item, soundId, sawDry, at: now + item.windupMs, until: now + item.windupMs + (item.lingerMs || 0) };
    return;
  }
  meleeStrikeScan(item, soundId, sawDry, now);
}

// Who a swing lands on: of everybody within its reach, in front of you, on your storey and not behind a wall, the one nearest the crosshair.
const meleeTarget = item => meleeFoes(item)[0] || null;
function meleeFoes({ range, arc = .55, high = 1 }) {          // arc: how far to the side of the crosshair (a cosine); high: how much air there may be between you, up or down
  const me = camera.position, forward = new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).normalize(), found = [];
  for (const pid in remoteMeshes) {
    const mesh = remoteMeshes[pid], size = mesh._bodyScale || 1;
    if ((!mesh.visible && !mesh._ragdoll) || players[pid]?.dead || friendlyFireBlocked(pid, myId)) continue;
    const dir = mesh.position.clone().sub(me).setY(0), dist = dir.length();
    if (dist > range + (size - 1) * 0.7 * (mesh._hitMul || 1)) continue;
    const under = me.y - 1.65 - (mesh.position.y + 1.8 * size), over = mesh.position.y - (me.y + 0.15);   // the gap between your feet and their head, their feet and yours
    if (under > high || over > high) continue;
    const dot = dist < 0.05 ? 1 : forward.dot(dir.divideScalar(dist));
    if (dot < arc || !canSeeBody(mesh)) continue;
    found.push({ pid, mesh, dir, dot });
  }
  return found.sort((a, b) => b.dot - a.dot);
}

// ── 🔪 The backstab, the way RIVALS has it ───────────────────────────────────────────────────────────────────
// Not a cut that happens to be worth 999, but a stab of its own: the arm goes out straight and stays out for a blink, and whoever is within its reach by then is stabbed, all of them, each of them once. In the back it is the
// end of them: the knife stays in, they stand there stiff, and when it is drawn out they go down (FINISHER_MOVES.backstab). Anywhere else it does what the blade does. It is what the ability does, and what a click does when
// it finds a back before it. Nobody is moved or turned by it.
const STAB = { out: 60, until: 300, misses: 420, hits: 680 };                    // milliseconds: from when to when it stabs whoever it meets, and how long all of it takes
let backstab = null, stabAsked = 0;                                              // { item, at, until, done: who has had it, id }; and when one was asked for that could not be made yet
const mayStab = (item, now) => equipReady() && now - lastMelee >= item.cooldown && !(meleeSwingT < 1 && meleeModels[selectedMeleeIdx]?._swingAs);
// Asked for in the middle of a cut, it comes right after it
function askedStab(now) {
  if (!stabAsked) return false; const item = equippedMeleeItem();
  if (now - stabAsked > 600 || isDead || activeSlot !== 'melee' || item?.ability?.type !== 'melee_instakill') { stabAsked = 0; return false; }
  if (!mayStab(item, now)) return false; stabAsked = 0; activateAbility(); return true;                                  // (with all that may stand in its way: frozen by now, dead, the match over)
}
function startBackstab(item, now, found = false) {                                // found: a click, and there is a back
  const model = meleeModels[selectedMeleeIdx];
  lastMelee = now + STAB.misses - item.cooldown;                                 // (the next blow when this one is over)
  playSoundEvent('melee_blade', { volume: 1, minGap: 80 });
  beginSwingAnim(model, MELEE_SWING.stab, STAB.misses / .95, 1, STAB.misses); meleeSwingType = 'stab';
  if (model) { model._swingAs = 'stab'; model._onSwing?.({ revving: false, sawDry: false }); }
  backstab = { item, at: found ? now : now + STAB.out, until: now + STAB.until, done: new Set(), id: `melee_${myId}_${now}` };
  window.PVP_BLACKOUT?.slash(item.baseId || item.id); window.PVP_TROWEL?.struck(item.baseId || item.id, item.range);
  updateBackstab();
}
function updateBackstab() {
  const s = backstab, now = Date.now(); if (!s) { askedStab(now); return; }
  if (isDead || activeSlot !== 'melee' || equippedMeleeItem()?.id !== s.item.id || now > s.until) { backstab = null; return; }
  if (now < s.at) return;
  const model = meleeModels[selectedMeleeIdx]; let inBack = false;
  for (const { pid, mesh } of meleeFoes(s.item)) {
    if (s.done.has(pid)) continue; s.done.add(pid);
    const at = mesh.position.clone(), back = isKnifeBackstabTarget(mesh); at.y += (back ? 1.25 : 1) * (mesh._bodyScale || 1); inBack ||= back;
    playSoundEvent('melee_impact', { material: 'blade', volume: back ? 1.15 : .95, minGap: 40 });
    strikeFoe({ pid, mesh, at }, s.id, back ? 'knife_instakill' : (s.item.baseId || s.item.id) === 'knife' ? 'knife' : s.item.id);
  }
  if (!inBack || !model || model._swingAs === 'backstab') return;
  // it stays in: the same stab goes on, only longer
  const gone = Math.min(1, meleeSwingT) * meleeSwingDur; model._swingAs = 'backstab'; meleeSwingDur = STAB.hits; meleeSwingT = Math.min(.9, gone / STAB.hits); lastMelee += STAB.hits - STAB.misses; flashScreen('rgba(255,0,0,0.22)', 220);
}
// The part of a melee swing that finds and hurts the target. Returns where it landed, or null for a miss (which leaves no flash).
function meleeStrikeScan(item, soundId, sawDry, now) {
  const target = meleeTarget(item);
  if (!target) return null;
  const { pid, mesh, dir } = target, model = meleeModels[selectedMeleeIdx], bot = resolveBot(pid);
  const hitPos = mesh.position.clone(); hitPos.y += 1.0 * (mesh._bodyScale || 1);
  const foe = { pid, mesh, at: hitPos }, revving = meleeAbilityBuff?.type === 'revup', saws = soundId === 'chainsaw' && !sawDry;
  const spent = type => meleeAbilityBuff?.type === type && meleeAbilityBuff.usesLeft > 0;           // a blow made ready beforehand...
  const spend = () => { if (--meleeAbilityBuff.usesLeft <= 0) meleeAbilityBuff = null; };           // ...is used up by landing
  model?._onFoundryContact?.(hitPos);
  if (!saws) playSoundEvent('melee_impact', { material: MELEE_SWING_SOUND[soundId], volume: 0.95, minGap: 60 });
  else if (model?._onSawContact) model._onSawContact();
  else playSoundEvent('chainsaw_hit', { volume: 1.35, minGap: 80 });

  const heavy = spent('heavy');
  const weaponId = soundId === 'knife' ? 'knife' : item.id;
  if (heavy) {                                       // twice the damage: it lands twice
    spend();
    for (const n of ['a', 'b']) strikeFoe(foe, `melee_${myId}_${now}_${n}`, item.id);
    return hitPos;
  }
  const weak = sawDry ? Math.round(item.damage * 0.25) : undefined;      // a saw with no fuel is a lump of iron
  strikeFoe(foe, `melee_${myId}_${now}`, weaponId, weak, weak);

  const heal = item.healOnHit || (revving && item.lifestealOnHit) || 0;  // Vampire Blade, Meat Cleaver
  if (heal) { healMe(heal * (meleeAbilityBuff?.lifestealMult || 1)); flashScreen('rgba(136,0,34,0.18)', 200); }
  for (const pool of [item.burnOnHit, revving && item.bleedOnHit])       // 🔥 the poker's fire, 🩸 the machete's cuts
    if (pool) spawnBurnZone(mesh.position.clone(), pool.radius, pool.dps, pool.dur);
  if (bot && item.launchOnHit) { bot.yVel = item.launchOnHit; bot.y = bot.y || 0; }     // ⬆️ up they go (cricket bat, golf club)
  if (bot && item.knockbackOnHit) {                         // 💨 shoved along the swing (bots only: nobody moves another person's body from here)
    bot.kbVX = (bot.kbVX || 0) + dir.x * item.knockbackOnHit;
    bot.kbVZ = (bot.kbVZ || 0) + dir.z * item.knockbackOnHit;
  }
  // 🔗 The pipe's splash, and the Titan Hammer's: everybody beside whoever was struck
  const radius = item.chainOnHit?.radius || item.aoeOnSwing;
  if (radius) for (const [pid2, mesh2] of Object.entries(remoteMeshes)) {
    if (splashes(pid2, mesh2, mesh, radius)) strikeFoe({ pid: pid2, mesh: mesh2, at: mesh2.position.clone().setY(mesh2.position.y + 1) }, `splash_${myId}_${now}`, item.id);
  }
  return hitPos;
}

// Does a blow on `struck` carry over to this one beside them?
function splashes(pid, mesh, struck, radius) {
  return mesh !== struck && mayStrike(pid, mesh) && struck.position.distanceTo(mesh.position) <= radius;
}
let meleeStrike = null;   // { item, soundId, sawDry, at, until }: a blow still on its way down (the Frying Pan)
function updateMeleeStrike() {
  const st = meleeStrike;
  if (!st) return;
  const now = Date.now();
  if (isDead || activeSlot !== 'melee' || equippedMeleeItem()?.id !== st.item.id) { meleeStrike = null; return; }   // put away, or you died: it never lands
  if (now < st.at) return;
  if (meleeStrikeScan(st.item, st.soundId, st.sawDry, now) || now >= st.until) meleeStrike = null;
}

// Map every utility ID to the right sound event name (or null if it has its own already)
const SUPPORT_SOUND = {
  medkit: 'heal', stim: 'heal', healing_pulse: 'heal', nano_swarm: 'heal', hamburger: 'heal', vampire_syringe: 'inject',
  adrenaline: 'inject', berserker_serum: 'inject', cloak: 'inject',
  smoke: 'smoke_hiss', ink_bomb: 'smoke_hiss', siren: 'siren_loop',
  bounce_pad: 'bounce', rubber_duck: 'quack',
  ammo_fountain: 'ammo_refill',
  tripwire: 'mine_arm', magnet_mine: 'mine_arm', proximity_mine: 'mine_arm', land_mine: 'mine_arm',
  stasis_mine: 'mine_arm', caltrops: 'mine_arm', claymore: 'mine_arm', sticky_charge: 'c4_place', c4: 'c4_place', mini_turret: 'mine_arm', antimatter_bomb: 'mine_arm',
  hunter_drone: 'drone_launch', guardian_drone: 'drone_launch', specter_drone: 'drone_launch',
  emp_grenade: 'emp_zap', taser_grenade: 'emp_zap',
  nano_shield: 'shield_up', quantum_barrier: 'shield_up',
  orbital_strike: 'incoming_siren', drone_strike: 'incoming_siren',
  stun_grenade: 'flashbang', flashbang_basic: 'flashbang',
  thermite: 'thermite_ignite', predator_uav: 'radar_ping', warp_beacon: 'radar_ping', teleport_beacon: 'radar_ping',
  care_package: 'air_drop',
  confetti_cannon: 'confetti_blast',
  air_blaster: 'air_burst', grapple_hook: 'air_launch',
  // hologram, glitch_cube, moon_mine, black_hole_seed already use their own sounds or none
};

function cancelMedkitHeal(reason) {
  if (!medkitHealChannel) return false;
  clearTimeout(medkitHealChannel.timer);
  medkitHealChannel = null;
  if (useAnim && useAnim.kind === 'open') cancelUseAnim();
  if (reason) {
    pushFeedLine('MEDKIT CANCELLED', reason, '#ff7777', false);
    flashScreen('rgba(255,80,80,0.14)', 180);
  }
  return true;
}

function startMedkitHeal(item) {
  cancelMedkitHeal();
  const duration = item.healTime || 2500;
  const amount = item.heal || 100;
  const token = Date.now() + Math.random();
  medkitHealChannel = { token, amount, startedAt: performance.now(), duration, timer: null };
  startUseAnim('support', item, 'open', { ms: duration });
  pushFeedLine('MEDKIT', `Healing +${amount} HP...`, '#66ddaa', false);
  flashScreen('rgba(68,255,136,0.10)', 180);
  medkitHealChannel.timer = setTimeout(() => {
    if (!medkitHealChannel || medkitHealChannel.token !== token || isDead) return;
    medkitHealChannel = null;
    socket.emit('healSelf', { amount });
    const me = players[myId];
    if (me) {
      const maxHp = matchMaxHp();
      me.hp = Math.max(1, Math.min(maxHp, me.hp + amount));
      updateHealthHUD(me.hp);
    }
    spawnHitParticle(underfoot(1.4));
    flashScreen('rgba(68,255,136,0.18)', 220);
    pushFeedLine('MEDKIT COMPLETE', `+${amount} HP`, '#66ddaa', false);
  }, duration);
}

function spawnGrappleCable(from, to) {
  const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
  const mat = new THREE.LineBasicMaterial({ color: 0xc7f5ff, transparent: true, opacity: 0.95 });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  setTimeout(() => {
    scene.remove(line);
    geo.dispose?.();
    mat.dispose?.();
  }, 130);
}

function startPlayerGrappleRide(point, incomingDir, kind = 'wall') {
  const dest = point.clone();
  const standOff = incomingDir.clone();
  if (standOff.lengthSq() > 0.0001) {
    standOff.normalize();
    dest.addScaledVector(standOff, -0.92);
  }
  if (kind === 'ground' || dest.y <= GROUND_PLANE_Y + 0.35) {
    dest.y = getGroundEyeY(dest.x, dest.z);
  } else {
    dest.y = Math.max(dest.y, getGroundEyeY(dest.x, dest.z, dest.y));
  }
  const bounds = (!MAP_TERRAIN[activeMapName] && MAP_BOT_BOUNDS[activeMapName]) || getMapBoundsRect();   // the arena, not the scenery out past its wall (rolling country is all walkable)
  dest.x = Math.max(-bounds.halfX + PLAYER_RADIUS, Math.min(bounds.halfX - PLAYER_RADIUS, dest.x));
  dest.z = Math.max(-bounds.halfZ + PLAYER_RADIUS, Math.min(bounds.halfZ - PLAYER_RADIUS, dest.z));
  _extVel.x = 0; _extVel.z = 0; window._blastCarry = false;
  playerYVel = 0;
  slamState = null;
  _grappleRide = { dest, until: Date.now() + 1200 };
}

function firstGrappleSurface(origin, dir, range) {
  let best = null, bestDist = Infinity, kind = 'wall';
  const ray = new THREE.Ray(origin, dir);
  const hit = new THREE.Vector3();
  for (const box of wallColliders) {
    if (!ray.intersectBox(box, hit)) continue;
    const dist = hit.distanceTo(origin);
    if (dist > 0.35 && dist <= range && dist < bestDist) {
      bestDist = dist;
      best = hit.clone();
      kind = 'wall';
    }
  }
  if (dir.y < -0.08 && origin.y > GROUND_PLANE_Y) {
    const t = (origin.y - GROUND_PLANE_Y) / -dir.y;
    if (t > 0.35 && t <= range && t < bestDist && floorExistsAt(origin.x + dir.x * t, origin.z + dir.z * t)) {
      best = origin.clone().addScaledVector(dir, t);
      best.y = GROUND_PLANE_Y + 0.04;
      kind = 'ground';
    }
  }
  return best ? { point: best, kind } : null;
}

function doGrappleHook(item) {
  const origin = camera.position.clone();
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  const range = item.range || 36;
  const enemyHit = _nearestAbilityRayHit(origin, dir, range, 0.9);
  const surfaceHit = firstGrappleSurface(origin, dir, range);
  const enemyDist = enemyHit ? enemyHit.mesh.position.clone().setY(enemyHit.mesh.position.y + 1.0).distanceTo(origin) : Infinity;
  const surfaceDist = surfaceHit ? surfaceHit.point.distanceTo(origin) : Infinity;
  const hitEnemy = enemyHit && enemyDist <= surfaceDist + 1.5;
  const target = hitEnemy ? enemyHit.mesh.position.clone().setY(enemyHit.mesh.position.y + 1.0) : surfaceHit?.point;

  if (!target) {
    showAnnouncement('GRAPPLE', 'No hook point', '#aaccff', 650);
    supportRechargeUntil[item.id] = Date.now() + 400;   // nothing was hooked: only a short fumble, not the full recharge
    playSoundEvent('dry_fire', { volume: 0.55, pitch: 1.25, minGap: 80 });
    return;
  }

  const spider = supportModels[SUPPORT_ITEMS.findIndex(s => s.id === 'grapple_hook')];
  if (spider && spider._webShot) {                                       // the Spider skin fires a web from its spinneret instead of a cable
    spider._webShot();
    spider.updateWorldMatrix(true, false);
    spawnWebShot(spider.localToWorld(new THREE.Vector3(0, -0.0035, -0.055)), target);
  } else spawnGrappleCable(origin.clone().addScaledVector(dir, 0.35), target);
  spawnAbilityAOEFX(target.clone(), hitEnemy ? 0.85 : 0.55, spider && spider._webShot ? 0xf2f7ff : 0x99eeff);
  playSoundEvent('air_launch', { volume: 0.95, minGap: 80 });

  startPlayerGrappleRide(target, dir, hitEnemy ? 'enemy' : (surfaceHit?.kind || 'wall'));

  if (hitEnemy) {
    const towardMe = origin.clone().sub(target);
    towardMe.y = 0;
    if (towardMe.lengthSq() > 0.001) towardMe.normalize();
    const force = item.enemyPull || 16;
    const bot = resolveBot(enemyHit.pid);
    if (bot && !bot.dead) {
      bot.kbVX = (bot.kbVX || 0) + towardMe.x * force;
      bot.kbVZ = (bot.kbVZ || 0) + towardMe.z * force;
      bot.yVel = Math.max(bot.yVel || 0, 3.5);
    } else {
      socket.emit('grapplePull', { targetId: enemyHit.pid, x: towardMe.x, z: towardMe.z, force });
    }
    showAnnouncement('GRAPPLE', 'Hooked target', '#99eeff', 650);
  } else {
    showAnnouncement('GRAPPLE', 'Pulling', '#99eeff', 650);
  }
}

function doAirBlaster(item) {
  const now = Date.now();
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  const flat = _meleeForwardXZ(), origin = camera.position.clone();
  const range = item.range || 13, cone = item.cone || 0.74, up = item.launchVel || 11;
  let hitSomething = false;

  const puffAt = origin.clone().addScaledVector(forward, 1.4);
  spawnAbilityAOEFX(puffAt, 1.15, 0xbfefff);
  flashScreen('rgba(190,235,255,0.13)', 140);

  // Blast-jump if you point it at your own feet/ground. This uses the same
  // external impulse system as explosions, but no damage is involved.
  if (forward.y < -0.35) {
    const groundPos = origin.clone().addScaledVector(forward, Math.min(range, Math.max(1.4, (origin.y - 0.08) / Math.max(0.12, -forward.y))));
    groundPos.y = Math.max(0.05, groundPos.y);
    applyBlastImpulse(groundPos, { radius: 4.2, power: 20 });
    spawnAbilityAOEFX(groundPos, 2.2, 0xbfefff);
    playSoundEvent('air_launch', { volume: 1.0, minGap: 80 });
    hitSomething = true;
  }

  for (const { pid, at, d, dx, dz } of foesInReach(range, { fwd: flat, arc: cone, up: 6, down: 8 })) {
    if (d < 0.05 || TRAINING_DUMMIES.some(x => x.id === pid)) continue;
    const x = dx / d, z = dz / d, dot = flat.x * x + flat.z * z;
    const aimed = Math.max(0, (dot - cone) / (1 - cone)), near = Math.max(0, 1 - d / range);
    const strength = (item.pushVel || 24) * (0.18 + 0.82 * near) * (0.35 + 0.65 * aimed), lift = up * (0.25 + 0.75 * near);
    if (strength < 3.2) continue;
    hitSomething = true;
    spawnAbilityAOEFX(at, 0.9 + strength * 0.035, 0xbfefff);
    playSoundEvent('air_launch', { position: at, remote: true, volume: 0.85, minGap: 80 });
    const bot = resolveBot(pid);
    if (!bot) { socket.emit('airBlast', { targetId: pid, x, z, y: lift, force: strength }); continue; }
    bot.kbVX = (bot.kbVX || 0) + x * strength;
    bot.kbVZ = (bot.kbVZ || 0) + z * strength;
    bot.yVel = Math.max(bot.yVel || 0, lift);
    bot.y = bot.y || 0;
    bot._ringoutKiller = myId;
    bot._ringoutKillerUntil = now + 4500;
  }
  if (!hitSomething) showAnnouncement('AIR BLASTER', 'Too far or not lined up', '#aaccff', 650);
  else showAnnouncement('AIR BLASTER', 'WHOOSH', '#aaccff', 650);
}

function trySupport() {
  if (inLobby) return;   // 🛋️ the lobby's fists cannot hit, shoot or throw anything
  if (helpless()) return;
  if (!gameStarted || isDead) return;
  if (!equipReady()) { equipNudge(); return; }   // ⏱️ it is still coming up
  if (countdownActive) return;
  const item = SUPPORT_ITEMS[selectedSupportIdx];
  const unlimited = adminInfiniteAmmoActive();
  if (item?.id === 'antimatter_bomb' && myAntimatter()) { activateAbility(); return; }      // (it is out: what you hold now is its keypad)
  if (!item || (!item.recharge && !unlimited && supportUses[selectedSupportIdx] <= 0)) return;
  if (item.id === 'satchel' && !unlimited && activeSatchels.filter(s => s.ownerId === myId).length >= item.uses) return;
  if (item.id === 'medkit' && medkitHealChannel) return;
  const now = Date.now();
  if (item.id === 'sewerum') { window.PVP_SEWERUM_UI?.use(item, unlimited); return; }      // (its own doses and wait: sewerum-system.js; the server says yes)
  if (item.recharge ? now < (supportRechargeUntil[item.id] || 0) : now - lastSupport < item.cooldown) return;

  // The press starts the fuse; the release throws with whatever time remains.
  if (item.id === 'frag') {
    if (fragCook || grenadeWindupT < 1) return;
    cancelItemInspect();
    lastSupport = now;
    if (!unlimited) supportUses[selectedSupportIdx]--;
    updateAmmoHUD();
    primeFrag(now);
    return;
  }

  lastSupport = now;
  if (item.recharge) supportRechargeUntil[item.id] = now + item.cooldown;
  else if (!unlimited && !item.infinite) supportUses[selectedSupportIdx]--;
  updateAmmoHUD();
  // 🎵 Per-utility sound (mapped above). Some items override this with their own.
  if (SUPPORT_SOUND[item.id]) playSoundEvent(SUPPORT_SOUND[item.id], { volume: 1.0 });
  if (item.id === 'satchel') { startUseAnim('support', item, 'toss'); throwSatchel(item); return; }
  if (item.id === 'bounce_pad') { startUseAnim('support', item, 'plant'); _trySupportEffect(item, now); return; }   // it goes where you are looking the moment you press

  // 🎬 The item has its own way of being used (see USE ANIMATIONS). A throw lets go at the animation's release, so it happens that much later;
  // a medkit runs its own channel; everything else happens the moment you press.
  const delay = item.id === 'medkit' ? 0 : startUseAnim('support', item, supportUseKind(item));
  if (delay > 0) { const epoch = matchEpoch; setTimeout(() => { if (epoch !== matchEpoch || isDead) return; _trySupportEffect(item, now); }, delay); }
  else _trySupportEffect(item, now);
}
// 🧰 What using each item does. Anything not here heals, refills or blinks if its entry in SUPPORT_ITEMS says so.
const deployField = item => { if (window.PVP_FIELD_UTILITIES?.deploy(item.id) === false) lastSupport = 0; };   // nothing to stick it to: no cooldown spent
const SUPPORT_USES = {
  bounce_pad: deployField, bear_trap: deployField, flashbang_basic: throwFlashbang,
  medkit: startMedkitHeal, adrenaline: applyAdrenaline, nano_shield: activateNanoShield,
  guardian_drone: deployGuardianDrone, bee_jar: releaseBeeSwarm, air_blaster: doAirBlaster, grapple_hook: doGrappleHook, freeze_ray: fireFreezeRay, firecracker: item => PVP_CRACKERS.toss(item.id), firecrackers: item => PVP_CRACKERS.toss(item.id),
  orbital_strike: callOrbitalStrike, predator_uav: activateUAV, tac_nuke: dropTacNuke, mega_nuke: dropTacNuke,
};
for (const id in DEPLOY) SUPPORT_USES[id] = deployItem;                                      // put down, or thrown: deployables.js
for (const id in LOB) SUPPORT_USES[id] = LOB[id].up ? lobItem : throwSupportItem;
function _trySupportEffect(item, now) {
  const use = SUPPORT_USES[item.id];
  if (use) { use(item); return; }
  if (item.heal) {
    socket.emit('healSelf', { amount: item.heal });
    const me = players[myId];
    if (me) {
      me.hp = Math.max(1, Math.min(matchMaxHp(), me.hp + item.heal - (item.selfDamage || 0)));
      updateHealthHUD(me.hp);
    }
    spawnHitParticle(underfoot(1.4));
    // 💚 Heal Gun: also mend nearby ally bots
    if (item.allyHeal) {
      const r = item.allyHealRadius || 12;
      let mended = 0;
      for (const bot of gameBots) {
        if (bot.dead || bot.team !== 'ally') continue;
        if (Math.hypot(bot.x - camera.position.x, bot.z - camera.position.z) > r) continue;
        bot.hp = Math.min(bot.maxHp || 300, bot.hp + item.allyHeal);
        if (players[bot.id]) players[bot.id].hp = bot.hp;
        const mesh = remoteMeshes[bot.id];
        if (mesh) spawnAbilityAOEFX(mesh.position.clone().setY(mesh.position.y + 1.2), 0.7, 0x44ff88);
        mended++;
      }
      flashScreen('rgba(68,255,136,0.14)', 220);
      showAnnouncement('💚 HEAL GUN', mended ? `Mended ${mended} all${mended === 1 ? 'y' : 'ies'}` : '+70 HP', '#44ff88', 1000);
    }
    return;
  }

  if (item.refill) {
    [selectedPrimaryIdx, selectedSecondaryIdx].forEach(idx => {
      const w = WEAPONS[idx];
      const pool = weaponAmmo[idx];
      if (!w || !pool || w.noReload) return;
      pool.ammo = w.mag;
      pool.reserve = Math.min(w.reserve, pool.reserve + Math.ceil(w.reserve * item.refill));
    });
    updateAmmoHUD();
    spawnHitParticle(underfoot(1.4));
    return;
  }

  if (item.blink) {
    throwBlinkPearl(item);   // thrown now, not a fixed hop: you go where it lands
    return;
  }

  // ── Fallback: straight bullet (shouldn't reach here for defined items) ─────
  const origin = new THREE.Vector3();
  camera.getWorldPosition(origin);
  origin.add(new THREE.Vector3(0, -0.12, -0.7).applyQuaternion(camera.quaternion));
  const dir = new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).normalize();
  const shots = item.burst || 1;
  for (let i = 0; i < shots; i++) {
    const shotDir = dir.clone();
    if (item.spread) {
      shotDir.x += (Math.random()-0.5)*item.spread;
      shotDir.y += (Math.random()-0.5)*item.spread;
      shotDir.normalize();
    }
    socket.emit('shoot', { x: origin.x, y: origin.y, z: origin.z, dx: shotDir.x, dy: shotDir.y, dz: shotDir.z, weapon: item.id });
    const color = item.randomBulletColor ? PAINTBALL_COLORS[Math.floor(Math.random()*PAINTBALL_COLORS.length)] : item.bulletColor;
    spawnLocalBullet(origin, shotDir, `support_${myId}_${now}_${i}`, true, item.bulletSpeed, color, item.bulletSize, item.id);
  }
}

const activeSatchels = [];

function clearSatchels(ownerId = null, notify = true) {
  for (let i = activeSatchels.length - 1; i >= 0; i--) {
    const s = activeSatchels[i];
    if (ownerId && s.ownerId !== ownerId) continue;
    scene.remove(s.mesh); disposeBody(s.mesh); activeSatchels.splice(i, 1);
  }
  if (notify && myId) socket.emit('satchelEvent', { action: 'clear' });
}

function spawnSatchel(data, ownerId) {
  if (activeSatchels.some(s => s.id === data.id && s.ownerId === ownerId)) return;
  const mesh = buildSatchel(); mesh.position.set(data.x, data.y, data.z); mesh.scale.setScalar(1.5);
  scene.add(mesh);
  activeSatchels.push({ mesh, id: data.id, ownerId, velocity: new THREE.Vector3(data.dx, data.dy, data.dz).multiplyScalar(18),
    settled: false, attachment: null });
}

function throwSatchel(item) {
  if (inLobby) { noteLobbyHit(); if (!adminInfiniteAmmoActive()) supportUses[selectedSupportIdx]++; updateAmmoHUD(); return; }
  const origin = camera.position.clone().add(new THREE.Vector3(.12,-.18,-.4).applyQuaternion(camera.quaternion));
  const dir = new THREE.Vector3(0,.20,-1).applyQuaternion(camera.quaternion).normalize();
  const data = { action:'throw', id:`satchel_${myId}_${Date.now()}`, x:origin.x,y:origin.y,z:origin.z, dx:dir.x,dy:dir.y,dz:dir.z };
  spawnSatchel(data, myId); socket.emit('satchelEvent', data);
  playSoundEvent('grenade_throw', { volume: .8 });
  updateAmmoHUD();
}

function satchelShieldSurface(id) {
  if (id === myId) {
    if (!isRiotShieldBlocking()) return null;
    const model = meleeModels[selectedMeleeIdx];
    return model._satchelSurface || model;
  }
  const mesh = remoteMeshes[id];
  return mesh?._gunId === 'riot_shield' ? (mesh._gun?._satchelSurface || mesh._gun) : null;
}

function satchelShieldHit(id, ray) {
  const surface = satchelShieldSurface(id);
  if (!surface) return null;
  surface.updateWorldMatrix(true,false);
  const scale = surface.getWorldScale(new THREE.Vector3());
  if (Math.min(Math.abs(scale.x),Math.abs(scale.y),Math.abs(scale.z)) < .0001) return null;
  let box;
  if (surface.geometry) { surface.geometry.computeBoundingBox(); box = surface.geometry.boundingBox.clone(); }
  else box = new THREE.Box3().setFromObject(surface).applyMatrix4(surface.matrixWorld.clone().invert());
  const padding = new THREE.Vector3(.13/Math.abs(scale.x),.13/Math.abs(scale.y),.13/Math.abs(scale.z));
  box.min.sub(padding); box.max.add(padding);
  const localRay = ray.clone().applyMatrix4(surface.matrixWorld.clone().invert());
  const point = localRay.intersectBox(box,new THREE.Vector3());
  if (!point) return null;
  const normal = satchelContactNormal(box,point).applyQuaternion(surface.getWorldQuaternion(new THREE.Quaternion()));
  point.applyMatrix4(surface.matrixWorld);
  return { point, normal, distance:ray.origin.distanceTo(point) };
}

function satchelTargetFrame(id, part = 'body') {
  if (players[id]?.dead || resolveBot(id)?.dead) return null;
  if (part === 'shield') {
    const surface = satchelShieldSurface(id);
    if (!surface) return null;
    surface.updateWorldMatrix(true,false);
    return { position:surface.getWorldPosition(new THREE.Vector3()), quaternion:surface.getWorldQuaternion(new THREE.Quaternion()),
      scale:surface.getWorldScale(new THREE.Vector3()) };
  }
  if (id === myId) {
    if (isDead) return null;
    return { position:new THREE.Vector3(camera.position.x,playerFeetY(),camera.position.z),
      quaternion:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),euler.y + Math.PI) };
  }
  const mesh = remoteMeshes[id];
  if (!mesh?.visible) return null;
  return { position:mesh.position, quaternion:mesh.quaternion };
}

function updateSatchelAttachment(s) {
  if (!s.attachment) return;
  const frame = satchelTargetFrame(s.attachment.targetId,s.attachment.part);
  if (!frame) { s.attachment = null; s.settled = false; s.velocity.set(0,0,0); return; }
  s.mesh.position.copy(s.attachment.offset);
  if (frame.scale) s.mesh.position.multiply(frame.scale);
  s.mesh.position.applyQuaternion(frame.quaternion).add(frame.position);
  s.mesh.quaternion.copy(frame.quaternion).multiply(s.attachment.rotation);
}

function applySatchelStick(s, data) {
  s.settled = true; s.velocity.set(0,0,0);
  s.mesh.position.set(data.x,data.y,data.z);
  s.mesh.quaternion.set(data.rotation.x,data.rotation.y,data.rotation.z,data.rotation.w).normalize();
  s.attachment = data.targetId ? { targetId:data.targetId, part:data.part || 'body',
    offset:new THREE.Vector3(data.offset.x,data.offset.y,data.offset.z), rotation:s.mesh.quaternion.clone() } : null;
  updateSatchelAttachment(s);
}

function stickSatchel(s, position, normal, targetId = null, part = 'body') {
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), normal);
  const data = { action:'stick', id:s.id, x:position.x,y:position.y,z:position.z, targetId:null, part, rotation };
  const frame = targetId && satchelTargetFrame(targetId,part);
  if (frame) {
    const inverse = frame.quaternion.clone().invert();
    data.targetId = targetId;
    data.offset = position.clone().sub(frame.position).applyQuaternion(inverse);
    if (frame.scale) data.offset.divide(frame.scale);
    data.rotation = inverse.multiply(rotation);
  }
  data.rotation = { x:data.rotation.x,y:data.rotation.y,z:data.rotation.z,w:data.rotation.w };
  if (data.offset) data.offset = { x:data.offset.x,y:data.offset.y,z:data.offset.z };
  applySatchelStick(s,data);
  if (s.ownerId === myId) socket.emit('satchelEvent',data);
  playSoundEvent('c4_place', { position, volume:.6, minGap:100 });
}

function satchelContactNormal(box, point) {
  const faces = [[Math.abs(point.x-box.min.x),-1,0,0], [Math.abs(point.x-box.max.x),1,0,0],
    [Math.abs(point.y-box.min.y),0,-1,0], [Math.abs(point.y-box.max.y),0,1,0],
    [Math.abs(point.z-box.min.z),0,0,-1], [Math.abs(point.z-box.max.z),0,0,1]];
  const face = faces.reduce((a,b) => a[0] < b[0] ? a : b);
  return new THREE.Vector3(face[1],face[2],face[3]);
}

function updateSatchels(dt) {
  for (let i = activeSatchels.length - 1; i >= 0; i--) {
    const s = activeSatchels[i];
    s.mesh._led.visible = Math.floor(Date.now() / 450) % 2 === 0;
    updateSatchelAttachment(s);
    if (s.settled) continue;
    const steps = Math.max(1, Math.ceil(dt / .016)), step = dt / steps;
    for (let j = 0; j < steps && !s.settled; j++) {
      s.velocity.y -= GRENADE_GRAVITY * step;
      const before = s.mesh.position.clone(), next = before.clone().addScaledVector(s.velocity, step);
      const distance = before.distanceTo(next);
      const ray = new THREE.Ray(before, next.clone().sub(before).normalize());
      let closest = distance, contact = null, contactBox = null, targetId = null, shieldContact = null;
      for (const box of wallColliders) {
        const expanded = box.clone().expandByScalar(.13);
        const hit = ray.intersectBox(expanded, new THREE.Vector3());
        if (hit && before.distanceTo(hit) <= closest) { closest = before.distanceTo(hit); contact = hit; contactBox = expanded; }
      }
      if (s.ownerId === myId) {
        for (const [pid, mesh] of Object.entries(remoteMeshes)) {
          if (pid === s.ownerId || !mesh.visible || players[pid]?.dead || friendlyFireBlocked(pid,s.ownerId)) continue;
          const box = new THREE.Box3(mesh.position.clone().add(new THREE.Vector3(-.48,.10,-.48)),
            mesh.position.clone().add(new THREE.Vector3(.48,1.85,.48))).expandByScalar(.13);
          const hit = ray.intersectBox(box,new THREE.Vector3());
          const hitDistance = hit && before.distanceTo(hit);
          if (hit && hitDistance < closest) { closest = hitDistance; contact = hit; contactBox = box; targetId = pid; shieldContact = null; }
          const shieldHit = satchelShieldHit(pid,ray);
          if (shieldHit && shieldHit.distance < closest) {
            closest = shieldHit.distance; contact = shieldHit.point; targetId = pid; shieldContact = shieldHit;
          }
        }
      }
      const hill = terrainContact(before, next, .13);
      if (hill && (!contact || distance * hill.t < closest)) { next.copy(hill.point); stickSatchel(s, next, hill.normal); break; }
      if (contact) {
        const normal = shieldContact ? shieldContact.normal : satchelContactNormal(contactBox,contact);
        next.copy(contact).addScaledVector(normal,.01);
        stickSatchel(s,next,normal,targetId,shieldContact ? 'shield' : 'body');
        break;
      }
      if (next.y <= .13) {
        next.y = .13; stickSatchel(s,next,new THREE.Vector3(0,1,0)); break;
      }
      s.mesh.position.copy(next);
      if (s.settled) { s.velocity.set(0,0,0); s.mesh.rotation.set(0,s.mesh.rotation.y,0); }
      else { s.mesh.rotation.x += step * 4; s.mesh.rotation.z += step * 2; }
    }
  }
}

function explodeSatchel(s, dealDamage) {
  updateSatchelAttachment(s);
  const pos = s.mesh.position.clone();
  spawnExplosion(pos, null, 1, 1, { kind: 'satchel' });
  if (dealDamage && !inLobby) {
    blastHits('satchel', pos, 'satchel', { shot: `${s.id}_blast` });
  }
  scene.remove(s.mesh); disposeBody(s.mesh);
}

function detonateSatchels() {
  if (!gameStarted || isDead || countdownActive || SOCIAL_VIEW.mode || inLobby) return false;
  const own = activeSatchels.filter(s => s.ownerId === myId);
  if (!own.length) return false;
  socket.emit('satchelEvent', { action:'detonate' });
  for (const s of own) { explodeSatchel(s, true); activeSatchels.splice(activeSatchels.indexOf(s), 1); }
  playSoundEvent('c4_place', { volume:.7 });
  updateAmmoHUD(); return true;
}

socket.on('tacNuke', data => {                                            // somebody else's nuke, or Antimatter Bomb: the warning and the cloud (the hits come from them)
  if (!inLobby && data && Number.isFinite(data.x) && Number.isFinite(data.z)) warnTacNuke(data.x, data.z, Number(data.delay) || 5000, 0, data.ownerId, Object.hasOwn(BIG_BOMBS, data.weapon) ? data.weapon : undefined);
});
socket.on('satchelEvent', data => {
  if (!gameStarted || !data || data.ownerId === myId) return;
  if (data.action === 'throw') spawnSatchel(data, data.ownerId);
  else if (data.action === 'stick') {
    const s = activeSatchels.find(s => s.id === data.id && s.ownerId === data.ownerId);
    if (s) applySatchelStick(s,data);
  }
  else if (data.action === 'clear') clearSatchels(data.ownerId, false);
  else if (data.action === 'detonate') {
    for (let i = activeSatchels.length - 1; i >= 0; i--) {
      const s = activeSatchels[i];
      if (s.ownerId === data.ownerId) { explodeSatchel(s, false); activeSatchels.splice(i, 1); }
    }
  }
});
socket.on('playerLeft', id => clearSatchels(id, false));
socket.on('playerDied', data => {
  for (const s of activeSatchels) if (s.attachment?.targetId === data?.targetId) {
    s.attachment = null; s.settled = false; s.velocity.set(0,0,0);
  }
});

// 🔮 Blink Pearl. It used to hop you a fixed distance the instant you pressed the key. It is a
// thrown stone now: it flies in an arc, stops on the first wall, body or floor it meets, and you
// are teleported to that spot. Aim up for distance, aim down to land at your feet; it will not
// carry you off the map or into a wall, and a pearl that falls into the void fizzles.
const activePearls = [];
const PEARL_GRAVITY = 20;
const PEARL_LIFE_MS = 4500;
function _pearlBlocker(x, y, z) {
  for (const b of wallColliders) {
    if (x > b.min.x && x < b.max.x && z > b.min.z && z < b.max.z && y > b.min.y && y < b.max.y) return b;
  }
  return null;
}
// The edge of the map is a wall to a pearl. It used to be checked only against the far backstop (90 m out under a void
// map) and the colliders, so an arc over a perimeter wall landed you on top of it, or out on the scenery that stands past
// a void edge, which nobody can walk to. Like the grapple, a teleport can only take you where your feet could be.
const PEARL_EDGE_MARGIN = 1.5;
function pearlLimits() {
  if (M4_TOWER_MAP_NAMES.has(activeMapName)) return null;   // walled, roofed rooms: the colliders are the edge
  // MAP_BOUNDS of a themed map includes its outskirts (scenery past the perimeter wall that nobody can walk to);
  // MAP_BOT_BOUNDS is the arena itself, which is where a body can really be.
  const b = (!MAP_TERRAIN[activeMapName] && MAP_BOT_BOUNDS[activeMapName]) || getMapBoundsRect();
  return { x: Math.max(1, b.halfX - PEARL_EDGE_MARGIN), z: Math.max(1, b.halfZ - PEARL_EDGE_MARGIN) };
}
function throwBlinkPearl(item) {
  const origin = new THREE.Vector3();
  camera.getWorldPosition(origin);
  origin.add(new THREE.Vector3(0.12, -0.18, -0.30).applyQuaternion(camera.quaternion));
  const aim = new THREE.Vector3(0, 0.14, -1).applyQuaternion(camera.quaternion).normalize();
  const speed = 22 + (item.blink || 10);              // the item's old hop distance is now how hard it is thrown
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xc08cff }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x7a4cff, transparent: true, opacity: 0.35, depthWrite: false }));
  mesh.add(halo);
  mesh.position.copy(origin);
  scene.add(mesh);
  activePearls.push({ mesh, born: Date.now(), vx: aim.x * speed, vy: aim.y * speed, vz: aim.z * speed, trailAt: 0, item });
  playSoundEvent('grenade_throw', { volume: 0.85 });
}
function _blinkPearlLand(pl, x, y, z) {
  const eye = getGroundEyeY(x, z, y + PLAYER_EYE_HEIGHT);
  if (eye < -9000) {                                   // nothing to stand on: it fizzles instead of dropping you into the void
    spawnAbilityAOEFX(new THREE.Vector3(x, Math.max(0.2, y), z), 1.0, 0x7a4cff);
    playSoundEvent('dry_fire', { volume: 0.8, minGap: 0 });
    showAnnouncement('🔮 PEARL LOST', 'It fell into the void', '#c08cff', 900);
    return;
  }
  const lim = pearlLimits();
  if (lim) { x = Math.max(-lim.x, Math.min(lim.x, x)); z = Math.max(-lim.z, Math.min(lim.z, z)); }
  const from = camera.position.clone();
  spawnAbilityAOEFX(from.clone().setY(Math.max(0.2, from.y - 1.4)), 1.4, 0xc08cff);   // where you left
  camera.position.set(x, eye, z);
  window._crouchEye = PLAYER_EYE_HEIGHT;
  slamState = null; playerYVel = 0;
  _extVel.x = 0; _extVel.z = 0; window._blastCarry = false; window._slideUntil = 0;
  resolveWallCollisions();
  if (lim) { camera.position.x = Math.max(-lim.x, Math.min(lim.x, camera.position.x)); camera.position.z = Math.max(-lim.z, Math.min(lim.z, camera.position.z)); }
  spawnAbilityAOEFX(camera.position.clone().setY(Math.max(0.2, camera.position.y - 1.4)), 1.6, 0xc08cff);   // where you arrive
  playSoundEvent('blink', { volume: 1.15 });
  flashScreen('rgba(176,120,255,0.22)', 200);
  _fovPunch = Math.max(_fovPunch, 5);
}
function updateBlinkPearls(dt) {
  for (let i = activePearls.length - 1; i >= 0; i--) {
    const pl = activePearls[i];
    if (isDead || !gameStarted) { scene.remove(pl.mesh); activePearls.splice(i, 1); continue; }
    const vyWas = pl.vy; pl.vy -= PEARL_GRAVITY * dt;
    const drop = fallStep(vyWas, pl.vy, dt) / dt;                  // how fast it comes down through this frame
    // Small sub-steps so a fast pearl cannot skip through a thin wall.
    const steps = Math.max(1, Math.ceil(Math.hypot(pl.vx, drop, pl.vz) * dt / 0.25));
    const sdt = dt / steps;
    let px = pl.mesh.position.x, py = pl.mesh.position.y, pz = pl.mesh.position.z;
    let land = null;
    for (let s = 0; s < steps && !land; s++) {
      let nx = px + pl.vx * sdt, ny = py + drop * sdt, nz = pz + pl.vz * sdt;
      const lim = pearlLimits();
      if (lim) {   // the edge of the map: the pearl slides down it instead of flying over
        if (Math.abs(nx) > lim.x) { nx = Math.sign(nx) * lim.x; pl.vx = 0; }
        if (Math.abs(nz) > lim.z) { nz = Math.sign(nz) * lim.z; pl.vz = 0; }
      }
      if (isOutOfBoundsXZ(nx, nz)) { land = { x: px, y: py, z: pz }; break; }
      const blocker = _pearlBlocker(nx, ny, nz);
      if (blocker) {
        // Came down onto the top of something: land on it. Otherwise it hit a side, so land where it was.
        land = (pl.vy < 0 && py >= blocker.max.y - 0.02) ? { x: nx, y: blocker.max.y, z: nz } : { x: px, y: py, z: pz };
        break;
      }
      if (ny <= 0.1 && pl.vy < 0) { land = { x: nx, y: 0, z: nz }; break; }
      const ground = MAP_TERRAIN[activeMapName]?.(nx, nz);
      if (ground > 0 && ny <= ground + 0.1) { land = { x: nx, y: ground, z: nz }; break; }   // a hillside
      // A body stops it too (you would otherwise arrive standing inside them).
      for (const mesh of Object.values(remoteMeshes)) {
        if (!mesh.visible) continue;
        if (Math.hypot(mesh.position.x - nx, mesh.position.z - nz) < 0.75 && ny > mesh.position.y && ny < mesh.position.y + 1.9) { land = { x: px, y: py, z: pz }; break; }
      }
      if (land) break;
      px = nx; py = ny; pz = nz;
    }
    if (!land && Date.now() - pl.born > PEARL_LIFE_MS) land = { x: px, y: py, z: pz };   // timed out in the air: it comes down where it is
    if (land) {
      scene.remove(pl.mesh); activePearls.splice(i, 1);
      _blinkPearlLand(pl, land.x, land.y, land.z);
      continue;
    }
    pl.mesh.position.set(px, py, pz);
    pl.mesh.rotation.x += dt * 9; pl.mesh.rotation.y += dt * 7;
    if (Date.now() >= pl.trailAt) { pl.trailAt = Date.now() + 70; spawnAbilityAOEFX(pl.mesh.position.clone(), 0.28, 0xc08cff); }
  }
}
function clearBlinkPearls() {
  for (const pl of activePearls) scene.remove(pl.mesh);
  activePearls.length = 0;
}

function throwSupportItem(item) {
  const blackout=WEAPON_SKINS_BY_ID[wrapIdFor(item.id)]?.blackout;
  const origin = new THREE.Vector3();
  camera.getWorldPosition(origin);
  origin.add(new THREE.Vector3(0.12, -0.18, -0.30).applyQuaternion(camera.quaternion));
  playSoundEvent('grenade_throw', { volume: 0.85, minGap: 0 });
  if (javelinWallDistance(camera.position, origin.clone().sub(camera.position).normalize(), 0.5) < 0.5) origin.copy(camera.position);   // nose to a wall: not from the far side of it
  if (item.id === 'black_hole_seed') playSoundEvent('blackhole_activate', { volume: 1.05 });

  // Arc: slightly upward from aim direction
  const aimDir = new THREE.Vector3(0, 0.18, -1).applyQuaternion(camera.quaternion).normalize();
  const speed  = (item.bulletSpeed || 20) * 1.1;

  // Build a simple sphere mesh for the projectile
  const color = item.randomBulletColor
    ? PAINTBALL_COLORS[Math.floor(Math.random() * PAINTBALL_COLORS.length)]
    : (item.bulletColor || 0xffffff);
  const size = item.bulletSize || 0.12;
  const mat  = blackout ? new THREE.MeshLambertMaterial({color:0x0b0d10}) : new THREE.MeshBasicMaterial({ color });
  let mesh = new THREE.Mesh(new THREE.SphereGeometry(size, 7, 5), mat);
  if (item.id === 'black_hole_seed' && equippedSupportModelSkins.black_hole_seed === 'black_hole_sputnik' && ownsSkin('black_hole_sputnik')) {
    mesh = _buildSputnikFlight();                                                          // the Sputnik skin: a satellite in flight, antennas trailing
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), aimDir.clone().negate());
  }
  if (item.id === 'moon_mine' && equippedSupportModelSkins.moon_mine === 'moon_mine_eclipse' && ownsSkin('moon_mine_eclipse')) { mesh = _eclipseWorld(); mesh.scale.setScalar(2.6); }   // the Eclipse Engine
  if(item.id==='moon_mine'&&havePack('skins')&&equippedSupportModelSkins.moon_mine==='moon_mine_tactical_potato'&&ownsSkin('moon_mine_tactical_potato'))mesh=buildTacticalPotato(true);
  if(blackout)applyWeaponSkin(mesh,WEAPON_SKINS_BY_ID[wrapIdFor(item.id)]);
  mesh.position.copy(origin);
  scene.add(mesh);

  const id = `supp_${myId}_${Date.now()}`;
  socket.emit('shoot', { x: origin.x, y: origin.y, z: origin.z, dx: aimDir.x, dy: aimDir.y, dz: aimDir.z, weapon: item.id });

  // Per-item physics config
  const gravMult      = item.id === 'moon_mine' ? 0.28 : 1.0;
  const fuseDur       = item.id === 'moon_mine' ? 4200 : null; // ms fuse, null = impact
  const explodeOnImpact = fuseDur === null; // everything else explodes on ground touch
  const maxBounces    = item.id === 'rubber_duck' ? 4 : 0;

  activeGrenades.push({
    mesh, id, isOwn: true, isSupport: true, itemRef: item,blackout,
    velX: aimDir.x * speed,
    velY: aimDir.y * speed,
    velZ: aimDir.z * speed,
    gravMult,
    explodeOnImpact,
    maxBounces,
    bounceCount: 0,
    eclipse: !!mesh._eclipse,
    explodeAt: fuseDur ? Date.now() + fuseDur : null,
  });
}

// A reload belongs to the weapon that began it, so changing weapon cancels it: otherwise it would finish on the next one and fill the wrong
// magazine.
let _reloadToken = 0;

