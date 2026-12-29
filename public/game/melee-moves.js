// ══════════════════════════════════════════════════════════════════════════
// 🥊 MELEE COMBOS. Some melees' E is not one move but a chain: press E, and E again inside the window, and again. Each press is the next
// step (a hop, a spin, a slam...), the pips under the ability name show where you are, and you hold the full cooldown only once the
// last step is thrown. Let the window run out half way and you get a short cooldown instead, so a bad chain costs you less than a good one.
//   Sledge     HOP  → 360° SPIN → BACKFLIP SLAM          Fists     UPPERCUT → RISING CROSS → GROUND POUND
//   Battle Axe WHIRLWIND → UPPER CUT → HOP & WHIRL → FINAL SLASH
// A press that comes while a step is still playing is remembered and fires the moment the step lets go (no mashing needed).
// ══════════════════════════════════════════════════════════════════════════
let meleeCombo = null;      // { itemId, step, lockUntil, windowUntil, final, queued, anim, hangUntil, epoch }
function comboAnim(kind, ms) { if (meleeCombo) { meleeCombo.anim = { kind, t: 0, ms: Math.max(0.1, ms / 1000) }; meleeModels[selectedMeleeIdx]?._comboFrame?.(kind, 0); } }
function comboRestModel() {
  const m = (selectedMeleeIdx !== null && selectedMeleeIdx >= 0) ? meleeModels[selectedMeleeIdx] : null;
  if (m && !meleeSlam && !meleeDash) restMeleeModel(m);
}
// Everything within reach takes a hit and is shoved: o = { id, radius, damage, knock, launch, arc (cos of the half-cone; leave out for all round), color }
// 💢 How hard a blow FEELS. A step may carry: power (1 = the old feel; the big finishers are ~2), whip (the view turns along the swing, radians, signed),
// kick (the view pitches, signed), whoosh (pitch of the swish), slash { roll, dir, size, ms } (a bright crescent across the screen), impact (hit-sound material).
const _easeK = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
let _viewKick = null;
function viewKick(yaw, pitch, ms) { _viewKick = { t: 0, dur: Math.max(0.1, (ms || 300) / 1000), yaw: yaw || 0, pitch: pitch || 0, py: 0, pp: 0 }; }
function updateViewKick(dt) {                                   // snaps out fast and eases back, and ends exactly where it began
  const A = _comboAim;
  if (A) {                                                       // turning to face the one a combo is going after
    if (isDead || !gameStarted) _comboAim = null;
    else { A.t += dt; euler.y = A.from + A.d * _easeK(A.t / A.dur); camera.quaternion.setFromEuler(euler); if (A.t >= A.dur) _comboAim = null; }
  }
  const K = _viewKick; if (!K) return;
  if (isDead || !gameStarted) { _viewKick = null; return; }
  K.t += dt;
  const k = Math.min(1, K.t / K.dur), f = k < 0.2 ? _easeK(k / 0.2) : _easeK(1 - (k - 0.2) / 0.8);
  const mult = gameplaySettingMult('cameraShake');
  const ty = K.yaw * f * mult, tp = K.pitch * f * mult, dy = ty - K.py, dp = tp - K.pp;
  K.py = ty; K.pp = tp;
  euler.y += dy; euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x + dp));
  camera.quaternion.setFromEuler(euler);
  if (k >= 1) _viewKick = null;
}
function comboSlashArc(color, sl, pw) {                         // a crescent that sweeps across the view in a flash; returns { step(k) } so it can be looked at
  const mat = new THREE.MeshBasicMaterial({ color: color || 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const geo = new THREE.RingGeometry(0.78, 1.0, 40, 1, 0, Math.PI * 0.8);
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 1002; scene.add(m);
  const dir = sl.dir || 1, roll = sl.roll || 0, size = (sl.size || 1) * (0.9 + 0.15 * (pw || 1)), life = sl.ms || 210, fwd = new THREE.Vector3();
  const step = (k) => {
    fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    m.position.copy(camera.position).addScaledVector(fwd, 1.5);
    m.quaternion.copy(camera.quaternion); m.rotateZ(roll + dir * (k - 0.5) * 1.7);
    m.scale.setScalar(size * (0.85 + k * 0.45));
    mat.opacity = 0.95 * (1 - k) * (1 - k * 0.3);
  };
  const born = performance.now(), epoch = matchEpoch;
  const tick = () => {
    const k = Math.min(1, (performance.now() - born) / life);
    step(k);
    if (k < 1 && epoch === matchEpoch) requestAnimationFrame(tick); else { scene.remove(m); geo.dispose(); mat.dispose(); }
  };
  step(0); requestAnimationFrame(tick);
  return { step, mesh: m };
}
function comboHitSparks(pos, color, pw, fwd) {                  // sparks thrown on along the blow
  const n = Math.round(6 + 5 * pw);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(fwd.x * (3 + Math.random() * 7 * pw) + (Math.random() - 0.5) * 5, 1 + Math.random() * 4, fwd.z * (3 + Math.random() * 7 * pw) + (Math.random() - 0.5) * 5);
    _spawnFinisherSpark(pos, i % 3 ? 0xffffff : (color || 0xffcc66), { size: 0.03 + Math.random() * 0.03, life: 260 + Math.random() * 300, opacity: 1, vel: v });
  }
}
function comboFlair(st) {                                       // the parts of a blow that are not damage: the crescent, the view kick, the swish
  if (!st) return;
  const pw = st.power || 1;
  if (st.slash) comboSlashArc(st.aoe ? st.aoe.color : st.color, st.slash, pw);
  if (st.whip || st.kick) viewKick(st.whip || 0, st.kick || 0, st.kickMs || 300);
  if (st.whoosh) playSoundEvent('melee_whirlwind', { volume: Math.min(1.2, 0.5 + 0.25 * pw), pitch: st.whoosh, minGap: 0 });
}
function comboAoe(item, now, o) {
  const origin = camera.position.clone(), fwd = _meleeForwardXZ(), r = o.radius || 3, pw = o.power || 1;
  const foes = foesInReach(r, { fwd, arc: o.arc ?? null, high: 1.2 }), landed = foes.length;
  for (const foe of foes) {
    const { pid, mesh, dx, dz } = foe;
    strikeFoe(foe, `combo_${o.id}_${myId}_${now}`, o.id, o.damage, o.damage);
    if (o.shove) {
      const S = o.shove, mode = S.mode || 'radial', og = meleeCombo && meleeCombo.origin;
      let ux = dx, uz = dz;
      if (mode === 'fwd') { ux = fwd.x; uz = fwd.z; }
      else if (mode === 'toward') { ux = origin.x - mesh.position.x; uz = origin.z - mesh.position.z; }
      else if (mode === 'origin' && og) { ux = og.x - mesh.position.x; uz = og.z - mesh.position.z; }
      comboShove(pid, mesh, ux, uz, S.force || 0, S.up || 0);
    } else _nudgeBotFromPoint(pid, mesh, origin, o.knock || 0, o.launch || 0);
    if (pw > 1) comboHitSparks(foe.at, o.color, pw, fwd);
  }
  if (meleeCombo && landed) meleeCombo.victim = foes[0].pid;     // the next press goes after the nearest one
  if(landed&&activeSlot==='melee')meleeModels[selectedMeleeIdx]?._onFoundryImpact?.(origin.clone().addScaledVector(fwd,.8));
  spawnAbilityAOEFX(origin.clone().setY(Math.max(0.15, origin.y - 1.5)), Math.min(r, 4.6), o.color || 0xffcc66);
  flashScreen(landed ? 'rgba(255,220,150,' + Math.min(0.5, 0.26 * pw).toFixed(2) + ')' : 'rgba(255,230,190,0.10)', landed ? 220 + 60 * (pw - 1) : 120);
  _fovPunch = Math.max(_fovPunch, (landed ? 7 : 4) + (pw - 1) * 4);
  if (pw > 1) { _slamShakeT = Math.max(_slamShakeT, 0.22 + 0.1 * pw); _slamShakeAmp = Math.max(_slamShakeAmp, 0.014 * pw * (landed ? 1.5 : 0.7)); }
  playSoundEvent(landed ? 'melee_heavy' : 'footstep', { volume: landed ? 1.0 : 0.6, pitch: landed ? 0.9 : 1.6, minGap: 40 });
  if (landed && pw > 1) playSoundEvent('melee_impact', { material: o.impact || (pw >= 1.7 ? 'heavy' : (MELEE_SWING_SOUND[item.baseId || item.id] || 'blade')), volume: Math.min(1.2, 0.8 + 0.15 * pw), minGap: 40 });
  return landed;
}
function _comboLift(vel) {
  const lift = Math.max(slamState?.vel || 0, vel);
  if (slamState) { slamState.vel = lift; slamState.type = slamState.type === 'slam' ? 'slam' : 'jump'; } else slamState = { vel: lift, type: 'jump' };
  window._slideUntil = 0;
}
// 🧭 CHAIN CHOREOGRAPHY. A combo is one move told in several presses, so each press picks up where the last one left them: the first blow SENDS the
// opponent somewhere and the next takes YOU there (comboChase: a dash at them, the view turned to face them), a launch carries you both up (the
// sledge's spin), and the last blow lands ON them (the slam homes in on where they are, the skewer runs them through). A step's `shove` is what its
// blow does to whoever it hits: { mode: 'fwd' (the way you face) | 'radial' (away from you) | 'toward' (at you) | 'origin' (back to where the combo
// began), force (m/s: a bot goes about force / 6 metres), up (m/s: a rise of up^2 / 48 metres; below zero drives them down) }.
function comboVictim() {
  const C = meleeCombo; if (!C || !C.victim) return null;
  const mesh = remoteMeshes[C.victim], p = players[C.victim];
  if (!mesh || !mesh.visible || (p && p.dead)) { C.victim = null; return null; }
  return { pid: C.victim, mesh };
}
function comboPickTarget() {                                    // before anyone has been hit: the nearest enemy ahead of you
  const C = meleeCombo; if (!C) return null;
  const me = camera.position, f = _meleeForwardXZ(); let best = null, bd = 13;
  for (const [pid, mesh] of Object.entries(remoteMeshes)) {
    if (pid === myId || !mesh.visible || players[pid]?.dead) continue;
    const p = players[pid], dummy = TRAINING_DUMMIES.find(d => d.id === pid);
    if (!dummy && p && p.team && players[myId]?.team && p.team === players[myId].team) continue;
    if (!dummy && friendlyFireBlocked(pid, myId)) continue;
    const dx = mesh.position.x - me.x, dz = mesh.position.z - me.z, d = Math.hypot(dx, dz);
    if (d > bd || d < 0.5 || (dx * f.x + dz * f.z) / d < 0.35) continue;
    best = pid; bd = d;
  }
  if (best) C.victim = best;
  return best ? comboVictim() : null;
}
let _comboAim = null;
function comboAim(dx, dz, ms) {                                 // turn the view to face them (not if they are behind you: then just go the way you look)
  const to = Math.atan2(-dx, -dz); let d = to - euler.y; d = Math.atan2(Math.sin(d), Math.cos(d));
  if (Math.abs(d) > 1.3) return false;
  _comboAim = { t: 0, dur: Math.max(0.06, ms / 1000), from: euler.y, d };
  return true;
}
function comboShove(pid, mesh, ux, uz, force, up) {             // a bot takes it as a velocity, a real player through the server
  const len = Math.hypot(ux, uz) || 1; ux /= len; uz /= len;
  const bot = resolveBot(pid);
  if (bot) {
    if (bot.dead) return;
    if (force) { bot.kbVX = ux * force; bot.kbVZ = uz * force; }
    if (up > 0) { bot.y = Math.max(0, bot.y || 0); bot.yVel = Math.max(bot.yVel || 0, up); } else if (up < 0) bot.yVel = Math.min(bot.yVel || 0, up);
    return;
  }
  if (TRAINING_DUMMIES.some(d => d.id === pid)) return;
  if (players[pid] && !players[pid].dead) socket.emit('airBlast', { targetId: pid, weapon: 'combo_launch', x: ux, z: uz, y: Math.max(0, up), force });
}
function comboSpike() { const v = comboVictim(); if (v) comboShove(v.pid, v.mesh, 0, 0, 0, -18); }     // drive them down with you as you dive
// Go to them: a dash at them (the view turned to face them) that ends within `stop` metres, and up after them if they are in the air. Returns how long it takes.
function comboChase(item, st, now) {
  const C = meleeCombo, ch = st.chase; if (!C || !ch) return 0;
  const v = comboVictim() || comboPickTarget(); if (!v) return 0;
  const me = camera.position, mp = v.mesh.position, dx = mp.x - me.x, dz = mp.z - me.z, d = Math.hypot(dx, dz);
  let ms = 0;
  const gap = d - (ch.stop ?? 1.6);
  if (gap > 0.35 && d > 0.01) {
    const dist = Math.min(gap, ch.max ?? 8);
    ms = Math.round(Math.max(110, Math.min(300, dist / 42 * 1000)));
    const aimed = comboAim(dx, dz, ms * 0.8);
    startMeleeDash(item, { type: 'melee_lunge', distance: dist, dashTime: ms / 1000, quiet: true, noHit: true }, item.id, now, null, aimed ? new THREE.Vector3(dx / d, 0, dz / d) : null);
  }
  const dy = mp.y - playerFeetY();
  if (ch.climb !== false && dy > 1.2) _comboLift(Math.max(6, Math.min(21, dy / 0.38 + 4.6)));       // they are up in the air: so are you
  return ms;
}
// A dash step that takes aim: toward them if there is someone ahead (and far enough to reach them, plus a little past)
function comboAimDash(st) {
  if (!st.aim) return null;
  const v = comboVictim() || comboPickTarget(); if (!v) return null;
  const me = camera.position, mp = v.mesh.position, dx = mp.x - me.x, dz = mp.z - me.z, d = Math.hypot(dx, dz);
  if (d < 0.4 || !comboAim(dx, dz, 110)) return null;
  const distance = Math.max(3, Math.min(st.distance * 1.3, d + (st.overshoot ?? 2)));
  return { dir: new THREE.Vector3(dx / d, 0, dz / d), distance, dashTime: st.dashTime * distance / st.distance };
}
// does the next press have to wait for the top of a launch? (the sledge's slam: from the apex, not from half way up)
function _comboWaits(ab, C) { const nx = ab.combo[C.step + 1]; return !!(nx && nx.waitApex && slamState && slamState.vel > 4); }
const COMBO_RUN = {
  hop(item, ab, st, now) {                      // a jump up and a little forward, with a small shock at take-off
    _comboLift(st.hop || 10);
    const f = _meleeForwardXZ(); _extVel.x += f.x * (st.fwd || 0); _extVel.z += f.z * (st.fwd || 0);
    comboAnim('raise', st.ms || 420);
    playSoundEvent('air_launch', { volume: 0.8, pitch: 0.95, minGap: 0 });
    if (st.aoe) comboAoe(item, now, st.aoe);
  },
  spin(item, ab, st, now) {                     // a full circle all round you (in the air it holds you there a beat)
    if (st.hop) _comboLift(st.hop);
    meleeCombo.hangUntil = now + (st.hang ?? 260);
    comboAnim('spin', st.ms || 460);
    playSoundEvent('melee_whirlwind', { volume: 1.0, minGap: 0 });
    comboAoe(item, now, st.aoe);
  },
  uppercut(item, ab, st, now) {                 // a rising blow in front of you: it throws you up and pops them
    comboAnim(st.anim || 'upper', st.ms || 420);
    comboFlair(st);
    doUppercutAbility(item, st, now);
  },
  cross(item, ab, st, now) {                    // a lunging blow in the air
    _comboLift(st.lift ?? 4.5);
    const f = _meleeForwardXZ(); _extVel.x += f.x * (st.fwd ?? 4); _extVel.z += f.z * (st.fwd ?? 4);
    comboAnim('cross', st.ms || 320);
    playSoundEvent('melee_blade', { volume: 0.9, pitch: 1.1, minGap: 0 });
    comboAoe(item, now, st.aoe);
  },
  chop(item, ab, st, now) {                     // the big overhead finish: it lands a beat after the wind-up, with a shockwave
    comboAnim(st.anim || 'chop', st.ms || 520);
    const epoch = matchEpoch;
    setTimeout(() => {
      if (epoch !== matchEpoch || isDead) return;
      const f = _meleeForwardXZ();
      meleeSlamImpact(camera.position.clone().addScaledVector(new THREE.Vector3(f.x, 0, f.z), 1.8).setY(0), st.aoe.radius, st.aoe.color || 0xffffff, 30);
      comboFlair(st);
      if (st.plunge && slamState) slamState.vel = Math.min(slamState.vel, -st.plunge);                  // and you come down with it
      comboAoe(item, Date.now(), st.power ? { ...st.aoe, power: st.power, impact: st.impact } : st.aoe);
    }, st.delay ?? 170);
  },
  slam(item, ab, st, now) { startMeleeSlam(item, { ...ab, dive: st.dive ?? ab.dive }, { flip: !!st.flip, home: !!st.home }); },   // the existing leap, hang and slam (a backflip first, if asked)
  swing(item, ab, st, now) {                    // a flat blow in front of you, no jump: a shove forward and an arc of damage (a wind-up first, if `delay`)
    const f = _meleeForwardXZ(); _extVel.x += f.x * (st.fwd || 0); _extVel.z += f.z * (st.fwd || 0);
    comboAnim(st.anim || 'sweep', st.ms || 320);
    playSoundEvent(st.sound || 'melee_heavy', { volume: 1.0, minGap: 0 });
    const strike = (t) => { comboFlair(st); comboAoe(item, t, { ...st.aoe, power: st.power, impact: st.impact }); };
    if (!st.delay) { strike(now); return; }
    const epoch = matchEpoch;
    setTimeout(() => { if (epoch !== matchEpoch || isDead) return; strike(Date.now()); }, st.delay);
  },
  dash(item, ab, st, now) {                     // a rush forward that hits everything on the way (the sabre's lunge, the shield's charge, the spear's skewer)
    const aim = comboAimDash(st);
    comboFlair(st);
    startMeleeDash(item, { type: st.type || 'melee_lunge', distance: aim ? aim.distance : st.distance, dashTime: aim ? aim.dashTime : st.dashTime, reach: st.reach,
      damage: st.damage, override: !!st.override, shove: st.shove, carry: !!st.carry, fling: st.fling, pose: st.pose }, st.weaponId || item.id, now, null, aim && aim.dir);
  },
  whirl(item, ab, st, now) {                    // the axe's spinning dash
    const aim = comboAimDash(st);
    startMeleeDash(item, { type: 'melee_spinslash', distance: aim ? aim.distance : st.distance, dashTime: aim ? aim.dashTime : st.dashTime, damage: st.damage, reach: st.reach, spins: st.spins, shove: st.shove },
      item.id, now, null, aim && aim.dir);
  },
};
function comboFire(item, ab, idx, now, stepOverride) {
  if (meleeSlam || meleeDash || batCrowdCharge) { if (meleeCombo && meleeCombo.itemId === item.id) meleeCombo.queued = true; return true; }
  const st = stepOverride || ab.combo[idx], n = ab.combo.length, final = idx === n - 1;
  const lock = st.lock ?? 380, prev = (meleeCombo && meleeCombo.itemId === item.id) ? meleeCombo : null;
  meleeCombo = { itemId: item.id, step: idx, lockUntil: now + lock, windowUntil: now + lock + (final ? 0 : (ab.comboWindow ?? 1200)), final, queued: false, anim: null, hangUntil: 0, epoch: matchEpoch,
                 victim: (idx > 0 && prev) ? prev.victim : null, origin: (idx > 0 && prev && prev.origin) ? prev.origin : { x: camera.position.x, z: camera.position.z } };
  flashAbilityName(stepOverride ? `${ab.name} · ${st.name}` : `${ab.name} ${idx + 1}/${n} · ${st.name}`);
  const lead = st.chase ? comboChase(item, st, now) : 0;                  // first go to them...
  meleeCombo.lockUntil += lead; meleeCombo.windowUntil += lead;
  if (lead > 0) {                                                          // ...then the blow
    const ep = matchEpoch, C = meleeCombo;
    setTimeout(() => { if (ep !== matchEpoch || isDead || meleeCombo !== C) return; COMBO_RUN[st.kind](item, ab, st, Date.now()); }, lead);
  } else COMBO_RUN[st.kind](item, ab, st, now);
  if (final) abilityCDs[item.id] = now;               // the full cooldown starts with the finishing blow
  return true;
}
// E on a combo weapon. Always handles the press (returns true).
function activateMeleeCombo(item, ab, now) {
  const C = meleeCombo;
  if (C && C.itemId === item.id) {
    if (C.final) return true;                                   // the finishing blow is still playing
    if (now < C.windowUntil) {
      if (now < C.lockUntil || meleeSlam || meleeDash || _comboWaits(ab, C)) { C.queued = true; return true; }   // too early (or still on the way up): remembered
      return comboFire(item, ab, C.step + 1, now);
    }
  }
  if (now - (abilityCDs[item.id] || 0) < abilityCooldownFor(item, ab)) return true;       // on cooldown
  if (batCrowdCharge || meleeSlam || meleeDash) return true;
  // 🦅 Already in the air (a jump, a launch pad, a fall) with no chain going? The Sledge does not start a hop from there: it slams straight down,
  // as it always did. It counts as the finishing blow (the full cooldown), and skips the backflip so it is quick.
  if (ab.airSlam && slamState && !pilotedVehicle) {
    const last = ab.combo.length - 1;
    return comboFire(item, ab, last, now, { ...ab.combo[last], name: 'AIR SLAM', flip: false });
  }
  return comboFire(item, ab, 0, now);
}
function comboAbort(C, hard) {
  const item = MELEE_ITEMS.find(m => m.id === C.itemId), ab = item && item.ability;
  if (!C.final && ab) abilityCDs[item.id] = Date.now() - abilityCooldownFor(item, ab) + (ab.comboPartialCd ?? 1500);   // a half-thrown combo: a short cooldown
  meleeCombo = null;
  if (hard) comboRestModel();
}
function updateMeleeCombo(dt) {
  const C = meleeCombo; if (!C) return;
  const now = Date.now(), item = equippedMeleeItem();
  if (isDead || !gameStarted || C.epoch !== matchEpoch || activeSlot !== 'melee' || !item || item.id !== C.itemId) { comboAbort(C, true); return; }
  if (C.anim) { C.anim.t += dt; if (C.anim.t >= C.anim.ms) { C.anim = null; comboRestModel(); } }
  if (C.hangUntil && now < C.hangUntil && slamState && slamState.type !== 'slam' && slamState.vel < 0.3) slamState.vel = 0.3;   // gravity is switched off for the beat
  if (C.queued && !C.final && now >= C.lockUntil && now < C.windowUntil && !meleeSlam && !meleeDash && !_comboWaits(item.ability, C)) { C.queued = false; comboFire(item, item.ability, C.step + 1, now); return; }
  if (now >= C.windowUntil && now >= C.lockUntil) { if (C.final) meleeCombo = null; else comboAbort(C, false); }
}
// 🎞️ Keyframed poses for the swings, [t, px, py, pz, rx, ry, rz]: offsets from the rest pose, first and last frame ARE the rest pose.
// The viewmodel sits ~0.2 m from the eye, so offsets stay small and the weapon is TURNED instead: +rx lifts the tip, -rx drives it
// forward into the view, ry swings the tip across the screen (about ±0.9 is edge to edge). Eased between frames.
const COMBO_POSES = {
  raise:   [[0, 0,0,0, 0,0,0], [0.45, 0,0.16,-0.10, 1.3,0,0], [0.55, 0,0.16,-0.10, 1.3,0,0], [1, 0,0,0, 0,0,0]],
  upper:   [[0, 0,0,0, 0,0,0], [0.3, 0,-0.22,-0.38, -0.95,0,0], [0.55, 0,0.16,-0.10, 1.35,0,0], [1, 0,0,0, 0,0,0]],
  chop:    [[0, 0,0,0, 0,0,0], [0.4, 0,0.16,-0.10, 1.38,0,0], [0.55, 0,-0.22,-0.38, -0.95,0,0], [0.8, 0,-0.22,-0.38, -0.95,0,0], [1, 0,0,0, 0,0,0]],
  cross:   [[0, 0,0,0, 0,0,0], [0.35, 0,0.03,-0.36, -0.2,0,0], [1, 0,0,0, 0,0,0]],
  sweep:   [[0, 0,0,0, 0,0,0], [0.2, 0.10,0.10,0, 0.8,-0.9,0], [0.38, 0,0.12,0, 0.75,0,0], [0.55, -0.10,0.10,-0.06, 0.55,0.95,0], [0.75, -0.10,0.10,-0.06, 0.55,0.95,0], [1, 0,0,0, 0,0,0]],
  sweepL:  [[0, 0,0,0, 0,0,0], [0.2, -0.10,0.10,0, 0.8,0.9,0], [0.38, 0,0.12,0, 0.75,0,0], [0.55, 0.10,0.10,-0.06, 0.55,-0.95,0], [0.75, 0.10,0.10,-0.06, 0.55,-0.95,0], [1, 0,0,0, 0,0,0]],
  homerun: [[0, 0,0,0, 0,0,0], [0.35, 0.12,0.10,0, 0.9,-0.9,0], [0.46, 0.12,0.10,0, 0.9,-0.9,0], [0.53, 0,0.12,0, 0.85,0,0], [0.62, -0.14,0.20,-0.10, 1.0,1.1,0.3], [0.80, -0.14,0.20,-0.10, 1.0,1.1,0.3], [1, 0,0,0, 0,0,0]],
  dong:    [[0, 0,0,0, 0,0,0], [0.36, 0,0.20,0.04, 1.5,0,0], [0.5, 0,-0.02,0, 1.1,0,0], [0.58, 0,0,0, 1.25,0,0.1], [0.64, 0,-0.01,0, 1.05,0,-0.1], [0.70, 0,0,0, 1.15,0,0.04], [0.8, 0,0,0, 1.1,0,0], [1, 0,0,0, 0,0,0]],
  skewer:  [[0, 0,0,0, 0,0,0], [0.36, 0,0.12,0, 1.4,0,0], [0.5, 0,-0.10,-0.20, -0.4,0,0], [0.72, 0,-0.10,-0.20, -0.4,0,0], [1, 0,0,0, 0,0,0]],
  thrust:  [[0, 0,0,0, 0,0,0], [0.3, 0.03,0,0.14, 0.3,0,0], [0.42, 0,0.02,-0.30, -0.2,0,0], [0.62, 0,0.02,-0.30, -0.2,0,0], [1, 0,0,0, 0,0,0]],
  bash:    [[0, 0,0,0, 0,0,0], [0.26, 0.02,-0.06,0.08, 0.15,-0.2,0], [0.4, 0,0.10,0.06, 0.2,0.1,0], [0.62, 0,0.10,0.06, 0.2,0.1,0], [1, 0,0,0, 0,0,0]],
  slashX:  [[0, 0,0,0, 0,0,0], [0.22, 0.08,0.10,0.04, 0.9,-0.7,0], [0.42, -0.10,0.06,-0.04, 0.4,0.8,0], [0.62, -0.10,0.06,-0.04, 0.4,0.8,0], [1, 0,0,0, 0,0,0]],
  slashUp: [[0, 0,0,0, 0,0,0], [0.22, -0.10,-0.04,0, 0.2,0.7,0], [0.44, 0.10,0.10,0.04, 1.0,-0.6,0], [0.64, 0.10,0.10,0.04, 1.0,-0.6,0], [1, 0,0,0, 0,0,0]],
};
function _comboPoseAt(kf, p) {
  if (p <= 0) return kf[0].slice(1);
  for (let i = 1; i < kf.length; i++) {
    if (p <= kf[i][0]) {
      const a = kf[i - 1], b = kf[i], t = _easeK((p - a[0]) / (b[0] - a[0])), out = [];
      for (let j = 1; j <= 6; j++) out.push(a[j] + (b[j] - a[j]) * t);
      return out;
    }
  }
  return kf[kf.length - 1].slice(1);
}

function poseMeleeComboAnim() {
  const C = meleeCombo, a = C && C.anim;
  const m = (activeSlot === 'melee' && selectedMeleeIdx !== null && selectedMeleeIdx >= 0) ? meleeModels[selectedMeleeIdx] : null;
  if (!a || !m) return;
  const p = Math.min(1, a.t / a.ms), R = MELEE_REST_POS;
  if (m._comboFrame) { m._comboFrame(a.kind, p); return; }              // (both hands do it, each in its own way: cat-claws.js)
  let px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0;
  m.rotation.order = 'YXZ';
  if (a.kind === 'spin') {                     // the weapon circles you once, blade out, like the axe's whirlwind
    const w = Math.sqrt(Math.sin(p * Math.PI)), th = 1.05 - _easeK(p) * Math.PI * 2, r = 0.42, cy = -0.17, cz = -0.12;
    px = (r * Math.sin(th) - R.x) * w; py = (cy - R.y) * w; pz = (cz - r * Math.cos(th) - R.z) * w;
    ry = -th * w; rx = 0.15 * w; rz = 1.15 * w;
  } else if (COMBO_POSES[a.kind]) [px, py, pz, rx, ry, rz] = _comboPoseAt(COMBO_POSES[a.kind], p);
  m.position.set(R.x + px, R.y + py, R.z + pz); m.rotation.set(rx, ry, rz);
}

// 🗡️ What each kind of melee ability does. A move that finds nothing to do returns false and costs nothing; true means it has said
// its own piece; a string is shown in place of the ability's name; nothing at all shows the name.
const MELEE_ABILITIES = {
  bat_crowd_clear: startBatCrowdClear,
  melee_heavy(item) {
    playAbilitySwing(item);
    meleeAbilityBuff = { type: 'heavy', usesLeft: 1 };
    playSoundEvent('heavy_buff', { volume: 0.9 });
  },
  melee_lunge: (item, ab, now) => startMeleeDash(item, ab, item.id, now) && undefined,
  melee_charge: (item, ab, now) => startMeleeDash(item, ab, 'shield_charge', now) && undefined,
  // 🌀 Battle Axe: the whole axe goes round once while you rush forward. It is a dash that hits in a full circle.
  melee_spinslash(item, ab, now) {
    if (!startMeleeDash(item, ab, item.id, now)) return false;
    playSoundEvent('melee_heavy', { volume: 0.9, pitch: 1.35, minGap: 0 });
  },
  melee_wall(item) {                                       // 🧱 Trowel: no room for a wall means nothing spent
    if (!window.PVP_TROWEL) { fetchedOrSaid('trowel'); return false; }
    if (!window.PVP_TROWEL.build()) return false;
    playAbilitySwing(item);
  },
  melee_meteor(item, ab, now) {                            // 🌠 Meteor Hammer: nothing to hook means nothing spent
    if (!doMeteorHammer(item, ab, now)) return false;
    playAbilitySwing(item);
  },
  melee_mobility(item, ab) {
    playAbilitySwing(item);                                // Reap Dash slashes through the space, Slip Step throws a punch
    _fovPunch = Math.max(_fovPunch, 4);
    doMeleeMovementAbility(item, ab);
  },
  melee_uppercut(item, ab, now) { playAbilitySwing(item, 'upper'); doUppercutAbility(item, ab, now); },
  melee_pulse(item, ab, now) { playAbilitySwing(item); doMeleePulseAbility(item, ab, now); },
  melee_slam(item, ab) { startMeleeSlam(item, ab); },
  melee_throw: throwMeleeWeapon,
  melee_deflect(item, ab, now) {
    meleeAbilityBuff = { type: 'deflect', endTime: now + (ab.duration || 2000), extendPer: ab.extendPerHit || 0, extendLeft: ab.maxExtend || 0 };
    broadcastHeldWeapon();
    socket.emit('deflectGuard', { weapon: item.id });
    meleeDeflectDir = 1;
    meleeDeflectKick = null;
    meleeDeflectPulseAt = performance.now() - 220;
    meleeSwingT = 1;
    const model = meleeModels[selectedMeleeIdx];
    if (model) { applyMeleeDeflectPose(model); model._fangDeflect?.(false); }
    flashScreen('rgba(200,220,255,0.18)', 300);
    playSoundEvent(item.id === 'riot_shield' ? 'parry_deflect' : 'katana_deflect', { volume: 1.0 });   // a bright "shiing", or a heavy parry
  },
  melee_eat(item, ab) {
    healMe(ab.heal || 40);
    spawnHitParticle(underfoot(1.3));
    startUseAnim('melee', item, 'eat');                    // lifted to the mouth, bitten down
  },
  melee_instakill(item, ab, now) {                            // the backstab: strikes.js
    if (window.PVP_BACKROOMS?.active) return false; if (!mayStab(item, now)) { stabAsked = now; return false; }
    cancelInspect(); startBackstab(item, now); return true;
  },
  melee_revup: revUp,
  melee_parry(item, ab, now) {
    meleeAbilityBuff = { type: 'parry', endTime: now + (ab.duration || 1500) };
    flashScreen('rgba(0,200,255,0.20)', 300);
  },
  melee_spin(item, ab, now) {
    meleeAbilityBuff = { type: 'spin', endTime: now + (ab.duration || 3000), lastSpinHits: {} };
    flashScreen('rgba(255,255,0,0.15)', 300);
  },
  // Walking Cane "Yank": the nearest enemy in front is pulled to almost touching, and then the cane lands.
  melee_pull(item, ab, now) {
    playAbilitySwing(item);
    playSoundEvent('pull_yank', { volume: 1.0 });
    flashScreen('rgba(220,200,140,0.18)', 250);
    const foe = foesInReach(item.range * 2.5, { fwd: _meleeForwardXZ(), arc: 0.5 }).find(f => resolveBot(f.pid));
    if (!foe) return;                                      // (only the server moves another person)
    const bot = resolveBot(foe.pid), d = Math.hypot(foe.dx, foe.dz) || 1, step = Math.max(0, Math.min(ab.distance || 4, d - 0.6));
    bot.x -= foe.dx / d * step;
    bot.z -= foe.dz / d * step;
    foe.mesh.position.set(bot.x, foe.mesh.position.y, bot.z);
    foe.at.set(bot.x, foe.at.y, bot.z);
    if (ab.damage) strikeFoe(foe, `pull_${myId}_${now}`, item.id, ab.damage);
  },
};
function activateMeleeAbility() {
  const item = equippedMeleeItem(), ab = item?.ability;
  if (!ab || countdownActive) return;
  const now = Date.now();
  if (spearSpent(item)) { flashAbilityName('NO SPEARS LEFT'); return; }
  if (ab.combo) { activateMeleeCombo(item, ab, now); return; }   // a chain of presses, not one move
  if (now - (abilityCDs[item.id] || 0) < abilityCooldownFor(item, ab)) return;
  if (batCrowdCharge || meleeSlam || meleeDash) return;          // one sequence at a time
  abilityCDs[item.id] = now;
  const said = MELEE_ABILITIES[ab.type]?.(item, ab, now);
  if (said === false) abilityCDs[item.id] = 0;
  else if (said !== true) flashAbilityName(said || ab.name);
  updateAbilityHUD();
}
// Health back from something you did yourself: the server is told, and the bar moves at once.
function healMe(amount) {
  const me = players[myId], gain = me ? Math.min(amount, matchMaxHp() - me.hp) : 0;
  if (gain <= 0 || isDead) return;
  me.hp += gain; updateHealthHUD(me.hp);
  socket.emit('healSelf', { amount: gain });
}
// The Spear is five throws a life, and each one stays where it lands. The Hatchet and the Tomahawk keep what they had: one
// throw, then gone until the cooldown ends.
function throwMeleeWeapon(item, ab, now) {
  const isSpear = (item.baseId || item.id) === 'spear';
  if (isSpear && spearsLeft <= 0) { flashAbilityName('NO SPEARS LEFT'); return false; }
  if (!isSpear && axeThrown) return true;
  playSoundEvent('grenade_throw', { volume: 0.9 });
  const origin = camera.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.10, -0.10, -0.35).applyQuaternion(camera.quaternion));
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  socket.emit('shoot', { x: origin.x, y: origin.y, z: origin.z, dx: dir.x, dy: dir.y, dz: dir.z, weapon: 'spear_throw', spear: isSpear });
  spawnLocalBullet(origin, dir, `spear_${myId}_${now}`, true, 110, 0xccaa66, 0.09, 'spear_throw', isSpear ? { plantsSpear: true, trident: equippedMeleeModelSkins.spear === 'spear_trident' } : {});
  // The arm draws back and drives forward; the weapon stays in hand through the release, then goes.
  startUseAnim('melee', item, 'throw');
  const thrown = meleeModels[selectedMeleeIdx], ep = matchEpoch;
  const later = (ms, fn) => setTimeout(() => { if (thrown && ep === matchEpoch) fn(activeSlot === 'melee' && meleeModels[selectedMeleeIdx] === thrown); }, ms);
  later(240, () => { thrown.visible = false; });
  if (!isSpear) { axeThrown = { idx: selectedMeleeIdx, key: item.id, cd: ab.cd }; return; }
  // With spears left, the next one is in hand a beat later; after the fifth the spear is gone, and you are handed your gun.
  spearsLeft--;
  if (spearsLeft > 0) {
    later(560, held => { if (held && !spearThrown) thrown.visible = true; });
    return `${ab.name} · ${spearsLeft} left`;
  }
  spearThrown = true;
  later(520, held => { if (held && !isDead) { activeSlot = 'primary'; equipActiveSlot(); } });
  return `${ab.name} · that was the last`;
}
const REV_SOUND = { vampire_blade: 'vampire_slash', garrote: 'silent_kill' };
function revUp(item, ab, now) {
  if (ab.hold) {
    // 🪚 Hold E: the saw revs for exactly as long as the key is down (releaseHeldAbility, and the per-frame check beside the buff updates),
    // swinging by itself at the item's autoMs and burning fuel the whole time (updateChainsawFuel). No fuel, no rev: the pull-cord and nothing else.
    if (chainsawFuel <= 0) chainsawSputter(true);
    else if (!meleeAbilityBuff?.hold) {
      meleeAbilityBuff = { type: 'revup', hold: true };
      playSoundEvent('chainsaw_rev', { volume: 1.1, minGap: 0 });
    }
    return true;
  }
  meleeAbilityBuff = { type: 'revup', endTime: now + (ab.duration || 2000) };
  flashScreen('rgba(255,150,0,0.18)', 300);
  playSoundEvent(REV_SOUND[item.id] || 'spin_revup', { volume: 0.9 });
}

// 🔫 ...and each kind of gun ability. true: it has said its own piece (or could not be done), so its name is not shown.
const fanFire = all => (w, ab) => {
  const count = all ? weaponAmmo[currentWeaponIdx].ammo : ab.count;
  if (count > 0) pendingFanFire = { count, total: count, delay: ab.delay || (all ? 80 : 60), timer: 0, w, spread: ab.fanSpread || 0 };
};
const GUN_ABILITIES = {
  buff(w, ab) {
    abilityBuff = {
      weaponId: w.id,
      endTime:  Date.now() + (ab.duration || 3000),
      spreadMult: ab.spreadMult ?? 1,
      dmgMult:    ab.dmgMult    ?? 1,
      rateMult:   ab.rateMult   ?? 1,
      speedMult:  ab.speedMult  ?? 1,
      spinBoost:  ab.spinBoost  || false,
      ...(ab.shotsFromMag ? { shotsLeft: weaponAmmo[currentWeaponIdx].ammo } : {}),
      ...(ab.weaponAbId ? { weaponAbId: ab.weaponAbId } : {}),
      ...(ab.bulletColor != null ? { bulletColor: ab.bulletColor } : {}),
      ...(ab.vision ? { vision: true } : {}),
    };
    if (ab.vision) { flashScreen('rgba(196,123,255,0.16)', 320); playSoundEvent('blink', { volume: 0.55 }); }
    if (ab.spinBoost && weaponModels[currentWeaponIdx]?._barrelCluster) weaponModels[currentWeaponIdx]._spinRate = 22;
  },
  powershot(w, ab) {
    abilityBuff = {
      weaponId:     w.id,
      endTime:      Date.now() + 8000,
      shotsLeft:    1,
      pellets:      ab.pellets      ?? w.pellets,
      spreadMult:   ab.spreadMult   ?? 1,
      dmgMult:      ab.dmgMult      ?? 1,
      speedMult:    ab.speedMult    ?? 1,
      weaponAbId:   ab.weaponAbId   || null,
      explodeOnHit: ab.explodeOnHit || false,
    };
  },
  fanfire: fanFire(false),
  fanfire_all: fanFire(true),                    // everything left in the gun, as fast as the hammer goes
  rewind: (w, ab) => !doRewind(w, ab),
  bulletwave(w) { doBulletWave(w); },
  throwbomb(w, ab) { doThrowBomb(w, ab); },
  multishot(w, ab) { doMultishot(w, ab); },
  aoe(w, ab) {
    doAbilityAOE(ab);
    if (ab.reveal) { revealActive = true; revealEndTime = Date.now() + (ab.revealDur || 3000); }
  },
  cyro_laser(w, ab) { doCyroclasmLaser(w, ab); },
  ball_lightning(w, ab) { doBallLightning(w, ab); },
  hellfire_core() { fireHellfireCore(); return true; },
  rift_zone() { throwRiftCore(); },
  javelin_launch(w) { tryLaunchJavelin(w); return true; },
  flame_airblast(w, ab) { flameAirBlast(ab); },
  blade_charge(w, ab) { doBladeCharge(ab); },
  switchblade_reset() {                          // Switchblade Gun: back to its charged form
    switchbladeCharged = true;
    switchbladeMode = 'pistol';
    showAnnouncement('RECOMBINED', 'Next shot: 100 dmg', '#cc66ff', 1200);
    updateSwitchbladeHUD();
  },
};
function activateAbility() {
  if (inLobby) return;   // 🛋️ the lobby's fists cannot hit, shoot or throw anything
  if (helpless()) return;
  if (SOCIAL_VIEW.mode) return;
  if (!equipReady()) return;   // ⏱️ it is still coming up
  if (activeSlot==='primary' && currentWeapon?.id==='harpoon_gun') { window.PVP_TETHER_WEAPONS?.reel();return; }
  if (activeSlot === 'support' && SUPPORT_ITEMS[selectedSupportIdx]?.id === 'satchel') {
    detonateSatchels(); return;
  }
  if (activeSlot === 'support' && heldItem()?.id === 'antimatter_bomb') { if (gameStarted && !isDead && !countdownActive) withPack('antimatter', () => PVP_ANTIMATTER.pad()); return; }
  if (activeSlot === 'support') return;
  const w = currentWeapon;
  // Whatever the player has equipped for this weapon — which may be a bought
  // ability rather than the one baked into the roster entry.
  const ab = equippedAbility(w);
  if (!gameStarted || isDead) return;
  if (countdownActive) return; // ability locked during pre-round countdown
  // Ordinary guns no longer have abilities at all — see hasAbility. This also
  // gates the legacy G key, so the two keys can never disagree.
  if (!hasAbility(heldItem())) return;
  if (activeSlot === 'melee') { activateMeleeAbility(); return; }
  if (!ab || ab.type === 'charge') return; // crossbow charge: no key activation
  // The old ADS requirement is gone. It cannot survive the move to E: E used to
  // BE the aim key, so on the very weapons that still have abilities, demanding
  // ADS first would make the ability permanently unreachable.
  if (!abilityReady(w)) return;
  abilityCDs[w.id] = Date.now();
  // Pressing the ability key should DO something you can see. The abilities that arm a buff or a power shot (Focus Fire,
  // Overclock, Deadeye...) change numbers and fire nothing, so nothing moved on the gun: it now flips it over in the
  // hand -- the same spin the legend skins use -- and the dash kicks the view. The ones that shoot already kick.
  { const fm = weaponModels[currentWeaponIdx];
    if (fm && !isADS && !reloading && (ab.type === 'buff' || ab.type === 'powershot')) fm._spinFx = { t0: performance.now(), dur: 400 };
  }

  if (GUN_ABILITIES[ab.type]?.(w, ab) !== true) flashAbilityName(ab.name);
  updateAbilityHUD();
}

function _abilityMuzzleOrigin(offset = new THREE.Vector3(0, -0.12, -0.62)) {
  const origin = new THREE.Vector3();
  const model = weaponModels[currentWeaponIdx];
  if (model && model._flash) model._flash.getWorldPosition(origin);
  else camera.getWorldPosition(origin);
  return origin.add(offset.clone().applyQuaternion(camera.quaternion));
}

function _applyRootToTarget(pid, ms, color = 0x9fe8ff) {
  const bot = resolveBot(pid);
  const mesh = remoteMeshes[pid];
  if (bot && !bot.dead) bot._rootUntil = Math.max(bot._rootUntil || 0, Date.now() + ms);
  if (mesh) spawnAbilityAOEFX(mesh.position.clone().setY(mesh.position.y + 0.9), 0.75, color);
}

// Who a straight beam strikes first (a head and a body each), unless a wall, the floor or a hill is struck before them.
const _rayRel = new THREE.Vector3();
function _nearestAbilityRayHit(origin, dir, range, radius = 0.65) {
  let best = null, wall = -1;
  for (const pid in remoteMeshes) {
    const mesh = remoteMeshes[pid];
    if (!mesh.visible || players[pid]?.dead || friendlyFireBlocked(pid, myId)) continue;
    const sc = mesh._bodyScale || 1, hm = mesh._hitMul || 1;                    // (a giant's spheres are as big as it is)
    const rig = mesh._rig, sin = Math.sin(mesh.rotation.y), cos = Math.cos(mesh.rotation.y);
    for (const head of [true, false]) {                                        // (where they are drawn: crouched, sliding, lying down)
      const r = (head ? 0.32 : radius) * sc * hm, up = (head ? rig?.hitHeadOff ?? 1.55 : rig?.hitBodyOff ?? 0.95) * sc, fwd = ((head ? rig?.hitHeadZ : rig?.hitBodyZ) || 0) * sc;
      _rayRel.set(mesh.position.x + sin * fwd, mesh.position.y + up, mesh.position.z + cos * fwd).sub(origin);
      const t = _rayRel.dot(dir), off2 = _rayRel.lengthSq() - t * t;
      if (t < 0 || t > range || off2 > r * r || best && t >= best.t) continue;
      if (wall < 0) wall = surfaceDistance(origin, dir, range);
      if (sc === 1 && t - Math.sqrt(r * r - off2) > wall) continue;
      best = { pid, mesh, t, pos: origin.clone().addScaledVector(dir, t), headshot: head, miss: head ? Math.sqrt(Math.max(0, off2)) : null };
    }
  }
  return best;
}

let _crossLocked = false;
function syncGunslingerCrosshair() {
  if (_crossLocked === !!gunslingerLockTargetId) return;
  _crossLocked = !!gunslingerLockTargetId;
  document.getElementById('crosshair')?.classList.toggle('locked', _crossLocked);
}
function updateGunslingerLock() {
  if (!(currentWeapon?.trickShot && activeSlot === 'secondary')) {
    gunslingerLockTargetId = null; gunslingerLockStartedAt = 0; gunslingerLocked = false;
    syncGunslingerCrosshair();
    return;
  }
  const spec = currentWeapon.trickShot || {};
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  const hit = _nearestAbilityRayHit(camera.position, dir, spec.range || 72, spec.radius || 0.95);
  const now = Date.now();
  if (!hit) {
    gunslingerLockTargetId = null; gunslingerLockStartedAt = 0; gunslingerLocked = false;
    syncGunslingerCrosshair();
    return;
  }
  if (gunslingerLockTargetId !== hit.pid) {
    gunslingerLockTargetId = hit.pid;
    gunslingerLockStartedAt = now;
    gunslingerLocked = false;
    syncGunslingerCrosshair();
    return;
  }
  if (!gunslingerLocked && now - gunslingerLockStartedAt >= (spec.lockTime || 90)) {
    gunslingerLocked = true;
    playSoundEvent('radar_ping', { volume: 0.42, pitch: 1.35, minGap: 120 });
  }
  syncGunslingerCrosshair();
}
