// ── what you guide through the air yourself: the javelin's missile, beams, and other long shots ──
function makeJavelinMesh() {
  const g = new THREE.Group();
  const skin = new THREE.MeshLambertMaterial({ color: 0x3c4438 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x222222 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.5, 8), skin);
  body.rotation.x = Math.PI / 2; g.add(body);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 8), dark);
  tip.rotation.x = -Math.PI / 2; tip.position.z = -0.31; g.add(tip);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.018, 0.09), dark);
  fin.position.z = 0.22; g.add(fin);
  const fin2 = fin.clone(); fin2.rotation.z = Math.PI / 2; g.add(fin2);
  return g;
}
function spawnJavelin(id, origin, skinId, remote = false) {
  const mesh = skinId === 'javelin_origami_emperor' ? _orMissile() : makeJavelinMesh();      // (the Origami Emperor's missile is a silver paper crane)
  const dir = new THREE.Vector3(0, 1, 0);
  mesh.position.copy(origin);
  mesh.quaternion.setFromUnitVectors(_jvFwd, dir);
  scene.add(mesh);
  const j = {
    id, mesh, pos: origin.clone(), dir, omega: new THREE.Vector3(), launchY: origin.y,
    epoch: matchEpoch, map: activeMapName, bornAt: Date.now(), skinId, remote,
    speed: projectileWeaponSpec('javelin_launcher').lockOn.homingSpeed, targetId: null, searchIn: 0, netIn: 0,
  };
  javelins.push(j);
  return j;
}
function tryLaunchJavelin(w) {
  const now = Date.now();
  if (MISSILE_CAM.active || reloading || now - lastShot < w.fireRate) return;
  if (javelins.some(j => !j.remote && j.epoch === matchEpoch && j.map === activeMapName)) return;
  const pool = weaponAmmo[currentWeaponIdx];
  const infinite = adminInfiniteAmmoActive();
  if (!pool || pool.ammo <= 0 && !infinite) {
    if (pool?.reserve > 0) startReload();
    else dryFire();
    return;
  }
  lastShot = now;
  const origin = _abilityMuzzleOrigin(new THREE.Vector3(0, -0.10, -0.30));
  const skinId = _activeModelSkin[w.id]?.id;
  const j = spawnJavelin(`local_${myId}_javelin_${now}`, origin, skinId);
  j.cruise = new THREE.Vector3(-Math.sin(euler.y), -.5, -Math.cos(euler.y)).normalize();
  if (socket.connected) socket.emit('shoot', { projectileId: j.id, x: origin.x, y: origin.y, z: origin.z,
    dx: 0, dy: 1, dz: 0, weapon: w.id, skin: skinId });
  weaponModels[currentWeaponIdx]?._javelinLaunchPose?.();
  playWeaponSound(w.id, { baseWeapon: w, skinId, volume: 1.2 });
  if (!infinite) pool.ammo--;
  ammo = pool.ammo;
  syncHeldAmmoModelForIndex(currentWeaponIdx);
  updateAmmoHUD();
  if (!infinite && !ammo && pool.reserve > 0) startReload();
}
const _javelinRay = new THREE.Ray();
const _javelinHitPt = new THREE.Vector3();
// Use the same 3D segment test for the seeker and the missile's flight.
function javelinWallDistance(origin, dir, limit) {
  _javelinRay.origin.copy(origin);
  _javelinRay.direction.copy(dir);
  let nearest = Infinity;
  for (const box of wallColliders) {
    if (box.containsPoint(origin)) return 0;
    if (!_javelinRay.intersectBox(box, _javelinHitPt)) continue;
    const d = origin.distanceTo(_javelinHitPt);
    if (d <= limit && d < nearest) nearest = d;
  }
  return nearest;
}
// How far along a ray the level itself is: a wall, the floor or a hillside. Infinity if nothing is within `limit`.
function surfaceDistance(origin, dir, limit) {
  let d = javelinWallDistance(origin, dir, limit);
  const end = Math.min(d, limit), hill = terrainHit(origin.x, origin.y, origin.z, origin.x + dir.x * end, origin.y + dir.y * end, origin.z + dir.z * end);
  if (hill <= 1) d = hill * end;
  if (dir.y < 0 && origin.y > GROUND_PLANE_Y) {
    const floor = (GROUND_PLANE_Y - origin.y) / dir.y;
    if (floor < d && floor <= limit && floorExistsAt(origin.x + dir.x * floor, origin.z + dir.z * floor)) d = floor;
  }
  return d;
}
// 🎯 A round leaves the muzzle, a hand's width below and to the right of your eye. Fired straight ahead from there it always landed that
// far off the crosshair. This turns `dir` so the round crosses the crosshair at whatever is under it. With somebody (or a wall) closer
// than the end of the barrel, the round starts at the eye instead: a muzzle poking through a wall or a body neither shoots through the
// one nor misses the other.
const _aimLine = new THREE.Vector3();
function aimFromMuzzle(muzzle, dir) {
  const eye = camera.position, reach = _aimLine.copy(muzzle).sub(eye).length();
  const wall = surfaceDistance(eye, dir, 90), body = _nearestAbilityRayHit(eye, dir, Math.min(90, wall), 0.65);
  const at = Math.min(90, wall, body ? body.t : Infinity);
  if (at < reach + 0.35 || reach > 0.01 && javelinWallDistance(eye, _aimLine.divideScalar(reach), reach) <= reach) muzzle.copy(eye);
  else dir.multiplyScalar(at).add(eye).sub(muzzle).normalize();
}
function javelinEnemyPosition(pid, mesh, out) {
  if (pid === myId || !mesh?.visible || players[pid]?.dead || friendlyFireBlocked(pid, myId)) return null;
  if (inLobby && !players[pid]?.isDummy) return null;
  const rig = mesh._rig, z = rig?.hitBodyZ || 0;
  return out.copy(mesh.position).add(_jvOffset.set(Math.sin(mesh.rotation.y) * z, rig?.hitBodyOff ?? 1, Math.cos(mesh.rotation.y) * z));
}
const _jvWant = new THREE.Vector3(), _jvAxis = new THREE.Vector3(), _jvTmp = new THREE.Vector3(), _jvQ = new THREE.Quaternion(), _jvFwd = new THREE.Vector3(0, 0, -1);
const _jvTarget = new THREE.Vector3(), _jvSight = new THREE.Vector3(), _jvOffset = new THREE.Vector3();
function removeJavelin(index) {
  const j=javelins[index];scene.remove(j.mesh);
  const geometries=new Set(),materials=new Set();j.mesh.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());javelins.splice(index,1);
}
function acquireJavelinEnemy(j, spec) {
  let best = null, nearest = spec.range;
  for (const pid in remoteMeshes) {
    if (!javelinEnemyPosition(pid, remoteMeshes[pid], _jvTarget)) continue;
    const sight = _jvSight.copy(_jvTarget).sub(j.pos), distance = sight.length();
    if (distance < .01 || distance >= nearest) continue;
    sight.divideScalar(distance);
    if (j.dir.dot(sight) < spec.coneDot || javelinWallDistance(j.pos, sight, distance) !== Infinity) continue;
    best = pid; nearest = distance;
  }
  return best;
}
// turn j.dir toward `want` with inertia: ask for an angular velocity that eases in as the angle closes, but let the real one change only so fast, and never exceed the cap
function _javelinSteer(j, want, dt, spec) {
  const d = j.dir, w = j.omega;
  const dot = Math.max(-1, Math.min(1, d.dot(want)));
  const ang = Math.acos(dot);
  _jvAxis.crossVectors(d, want);
  let len = _jvAxis.length();
  if (len < 1e-5) { if (dot < 0) _jvAxis.set(d.y, -d.x, 0).normalize(); else _jvAxis.set(0, 0, 0); } else _jvAxis.divideScalar(len);
  _jvTmp.copy(_jvAxis).multiplyScalar(Math.min(spec.turnRate, ang * 5));                // ease the turn as it approaches the desired heading
  _jvTmp.sub(w); const dl = _jvTmp.length(), cap = spec.turnAccel * dt;                   // ...and how fast it can actually change
  if (dl > cap) _jvTmp.multiplyScalar(cap / dl);
  w.add(_jvTmp);
}
function _javelinSpin(j, dt, spec) {
  const w = j.omega;
  w.addScaledVector(j.dir, -w.dot(j.dir));                                                // only turning that bends the flight path counts
  const rate = w.length();
  if (rate > spec.turnRate) { w.multiplyScalar(spec.turnRate / rate); }
  const a = Math.min(rate, spec.turnRate) * dt;
  if (a > 1e-6) { _jvTmp.copy(w).normalize(); j.dir.applyAxisAngle(_jvTmp, a).normalize(); }
}
function _javelinHome(j, dt, spec) {
  // A locked seeker reacts faster than manual steering and brakes for tight turns.
  const angle = j.dir.angleTo(_jvWant);
  _jvAxis.crossVectors(j.dir, _jvWant);
  if (_jvAxis.lengthSq() > 1e-10) j.dir.applyAxisAngle(_jvAxis.normalize(), Math.min(angle, spec.turnRate * dt));
  j.omega.set(0, 0, 0);
  return Math.max(.35, Math.cos(angle));
}
// A lick of flame and the smoke it leaves: they outlive the missile, so a flight leaves a trail you can read.
function _javelinPuff(x, y, z) {
  const at = { x, y, z }, drift = () => (Math.random() - 0.5) * 0.4;
  PVP_SPECKS.add('puff', { at, size: 0.14, color: 0xff9a3a, alpha: 0.9, life: 0.24, grow: 1.8, glow: true });
  PVP_SPECKS.add('puff', { at, v: { x: drift(), y: 0.15, z: drift() }, size: 0.13, color: 0xc8beb4, alpha: 0.5, life: 0.9, grow: 3.2 });
}
// 🎥 Missile cam: J rides a Javelin you have in the air. The mouse points it, W flies it faster and S slower; J again (or the missile hitting something) brings you back.
// It uses its own camera (the loop already renders whichever camera the view asks for), so your body, your aim and your position are untouched underneath.
const JAVELIN_AIM_RANGE = 70;     // m: how far along the sights the Javelin Launcher's head looks for somebody to open its beak at (its lock-on range)
const MISSILE_CAM = { active: false, id: null, speed: 1, pos: new THREE.Vector3(), yaw: 0, pitch: 0, endAt: 0, saved: null, xhair: null, hudEl: null, camera: new THREE.PerspectiveCamera(82, 16 / 9, 0.05, 1500) };
const MISSILE_CAM_SPEC = { turnRate: 3.4, turnAccel: 16 };
const _mcE = new THREE.Euler(0, 0, 0, 'YXZ');
function _missileCamHeading(dir) {                                      // face the look direction along the missile's heading, so the mouse starts where it points
  MISSILE_CAM.yaw = Math.atan2(-dir.x, -dir.z);
  MISSILE_CAM.pitch = Math.asin(Math.max(-1, Math.min(1, dir.y)));
  euler.y = MISSILE_CAM.yaw; euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, MISSILE_CAM.pitch));
  camera.quaternion.setFromEuler(euler);
}
function missileCamStart() {
  if (MISSILE_CAM.active || isDead || !gameStarted) return false;
  const j = javelins.find(q => !q.remote && q.epoch === matchEpoch && q.map === activeMapName);
  if (!j) { if (currentWeapon?.id === 'javelin_launcher') showAnnouncement('NO MISSILE IN THE AIR', 'Launch a missile first', '#ffaa33', 1400); return false; }
  MISSILE_CAM.active = true; MISSILE_CAM.id = j.id; MISSILE_CAM.speed = 1; MISSILE_CAM.endAt = 0;
  MISSILE_CAM.saved = { x: euler.x, y: euler.y };
  _missileCamHeading(j.homing ? j.dir : j.cruise);
  MISSILE_CAM.pos.copy(j.pos).addScaledVector(j.dir, 0.4);
  MISSILE_CAM.camera.position.copy(MISSILE_CAM.pos);
  const ch = document.getElementById('crosshair'); if (ch) { MISSILE_CAM.xhair = ch.style.display; ch.style.display = 'none'; }
  try { playSoundEvent('click', { volume: 0.4, pitch: 0.8, minGap: 40 }); } catch (e) {}
  return true;
}
function missileCamEnd() {
  if (!MISSILE_CAM.active) return;
  MISSILE_CAM.active = false; MISSILE_CAM.id = null; MISSILE_CAM.endAt = 0;
  if (MISSILE_CAM.saved) { euler.x = MISSILE_CAM.saved.x; euler.y = MISSILE_CAM.saved.y; camera.quaternion.setFromEuler(euler); MISSILE_CAM.saved = null; }
  const ch = document.getElementById('crosshair'); if (ch) ch.style.display = MISSILE_CAM.xhair || 'block';
  if (MISSILE_CAM.hudEl) MISSILE_CAM.hudEl.style.display = 'none';
}
function _missileCamPick(now) {                                         // which missile I am riding; the next one if it is gone, and out again once none is left
  if (!MISSILE_CAM.active) return null;
  if (isDead || !gameStarted) { missileCamEnd(); return null; }
  const mine = javelins.find(q => q.id === MISSILE_CAM.id && q.epoch === matchEpoch && q.map === activeMapName);
  if (mine) return mine;
  const next = javelins.find(q => !q.remote && q.epoch === matchEpoch && q.map === activeMapName);
  if (next) { MISSILE_CAM.id = next.id; MISSILE_CAM.speed = 1; MISSILE_CAM.endAt = 0; _missileCamHeading(next.homing ? next.dir : next.cruise); return next; }
  if (!MISSILE_CAM.endAt) MISSILE_CAM.endAt = now + 800;                 // hold the last picture for a moment: that was the blast
  if (now >= MISSILE_CAM.endAt) missileCamEnd();
  return null;
}
function _missileCamFollow(j, dt) {
  const want = keys['KeyW'] ? 1.7 : keys['KeyS'] ? 0.45 : 1;
  MISSILE_CAM.speed += (want - MISSILE_CAM.speed) * easeBy(3, dt);
  MISSILE_CAM.pos.copy(j.pos).addScaledVector(j.dir, 0.4);
  const ty = Math.atan2(-j.dir.x, -j.dir.z), tp = Math.asin(Math.max(-1, Math.min(1, j.dir.y)));
  let dy = ty - MISSILE_CAM.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  const k = easeBy(14, dt);
  MISSILE_CAM.yaw += dy * k; MISSILE_CAM.pitch += (tp - MISSILE_CAM.pitch) * k;
  _mcE.set(Math.max(-1.52, Math.min(1.52, MISSILE_CAM.pitch)), MISSILE_CAM.yaw, 0, 'YXZ');
  const c = MISSILE_CAM.camera;
  c.position.copy(MISSILE_CAM.pos); c.quaternion.setFromEuler(_mcE);
  const aspect = (window.innerWidth || 1920) / (window.innerHeight || 1080), fov = 82 + 14 * Math.max(-0.5, MISSILE_CAM.speed - 1);
  if (Math.abs(c.aspect - aspect) > 1e-3 || Math.abs(c.fov - fov) > 0.05) { c.aspect = aspect; c.fov = fov; c.updateProjectionMatrix(); }
}
function _missileCamHud(j) {
  let el = MISSILE_CAM.hudEl;
  if (!MISSILE_CAM.active) { if (el) el.style.display = 'none'; return; }
  if (!el) {
    el = MISSILE_CAM.hudEl = document.createElement('div'); el.id = 'missile-cam-hud';
    el.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:8990;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 52%,rgba(0,0,0,0.62) 100%);font:700 13px var(--w-face);letter-spacing:2px;color:#ffaa33;text-shadow:0 0 6px #000;';
    el.innerHTML = '<div class="mc-top" style="position:absolute;top:18px;left:0;right:0;text-align:center"></div>'
      + '<div style="position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border:2px solid #ffaa33;border-radius:50%;box-shadow:0 0 8px #ffaa33"></div>'
      + '<div style="position:absolute;bottom:26px;left:0;right:0;text-align:center;color:#ffd9a0">MOUSE steer · W faster · S slower · J back</div>';
    document.body.appendChild(el);
  }
  el.style.display = 'block';
  el.querySelector('.mc-top').textContent = j ? `MISSILE CAM · ${j.targetId ? 'TARGET LOCKED' : j.homing ? 'SEEKING' : 'CLIMBING'} · ${Math.round(j.speed)} m/s` : 'SIGNAL LOST';
}
document.addEventListener('keydown', e => {
  if (e.code !== 'KeyJ' || e.repeat) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (MISSILE_CAM.active) { missileCamEnd(); return; }
  if (!gameStarted || isDead || SOCIAL_VIEW.mode) return;
  missileCamStart();
});
function updateJavelins(dt) {
  const now = Date.now();
  if (!javelins.length) { _missileCamPick(now); _missileCamHud(null); return; }
  const spec = projectileWeaponSpec('javelin_launcher').lockOn;
  dt = Math.min(dt, 0.05);
  const camJ = _missileCamPick(now);
  for (let i = javelins.length - 1; i >= 0; i--) {
    const j = javelins[i];
    if (now - j.bornAt > 8000 || j.epoch!==matchEpoch || j.map!==activeMapName) { removeJavelin(i); continue; }
    const camMine = camJ === j, pos = j.pos;
    if (j.remote) {
      // Other clients render the shooter's missile, but never apply damage from it.
      if (!j.lastNetAt || now - j.lastNetAt < 220) pos.addScaledVector(j.dir, dt * j.speed);
    } else {
      if (!j.homing && pos.y - j.launchY >= spec.climbHeight) j.homing = true;
      if (j.homing) {
        j.searchIn -= dt;
        if (j.searchIn <= 0) {
          j.searchIn = .08;
          const target = j.targetId && javelinEnemyPosition(j.targetId, remoteMeshes[j.targetId], _jvTarget);
          const sight = target && _jvSight.copy(target).sub(pos);
          const distance = sight ? sight.length() : 0;
          if (!sight || distance < .01 || distance > spec.range ||
              javelinWallDistance(pos, sight.divideScalar(distance), distance) !== Infinity) {
            const next = acquireJavelinEnemy(j, spec);
            if (next && next !== j.targetId && camMine) playSoundEvent('radar_ping', { volume: .5 });
            j.targetId = next;
          }
        }
        const target = j.targetId && javelinEnemyPosition(j.targetId, remoteMeshes[j.targetId], _jvTarget);
        const speed = spec.homingSpeed * (camMine ? MISSILE_CAM.speed : 1);
        if (target) {
          _jvWant.copy(target).sub(pos).normalize();
          j.speed = speed * _javelinHome(j, dt, spec);
        } else {
          if (camMine) camera.getWorldDirection(_jvWant);
          else _jvWant.copy(j.cruise);
          const turningOver = j.dir.y > -.14;
          const control = camMine && !turningOver ? MISSILE_CAM_SPEC : spec;
          _javelinSteer(j, _jvWant, dt, control);
          _javelinSpin(j, dt, control);
          j.speed = turningOver ? speed * .28 : speed;
        }
      }
      const step = j.speed * dt;
      const floor = j.dir.y < 0 ? Math.max(0, (pos.y - .05) / -j.dir.y) : Infinity;
      const stop = Math.min(javelinWallDistance(pos, j.dir, step), floor);
      let direct = null, travel = Math.min(step, stop);
      for (const pid in remoteMeshes) {
        if (!javelinEnemyPosition(pid, remoteMeshes[pid], _jvTarget)) continue;
        const delta = _jvSight.copy(_jvTarget).sub(pos);
        const along = delta.dot(j.dir);
        const radial2 = delta.lengthSq() - along * along, r2 = spec.hitRadius ** 2;
        if (radial2 >= r2) continue;
        const span = Math.sqrt(r2 - radial2), entry = Math.max(0, along - span);
        if (along + span < 0 || entry > travel || entry >= stop) continue;
        const distance = delta.length();
        if (distance > .01 && javelinWallDistance(pos, delta.divideScalar(distance), distance) !== Infinity) continue;
        direct = pid; travel = entry;
      }
      if (direct || stop <= step) {
        pos.addScaledVector(j.dir, direct ? travel : Math.max(0, stop - .035));
        if (camMine) _missileCamFollow(j, dt);
        detonateJavelin(j, direct);
        removeJavelin(i);
        continue;
      }
      pos.addScaledVector(j.dir, step);
      j.netIn -= dt;
      if (socket.connected && j.netIn <= 0) {
        j.netIn = .075;
        socket.emit('javelinFlight', { id: j.id, x: pos.x, y: pos.y, z: pos.z,
          dx: j.dir.x, dy: j.dir.y, dz: j.dir.z, speed: j.speed });
      }
    }
    j.mesh.position.copy(pos);
    _jvQ.setFromUnitVectors(_jvFwd, j.dir); j.mesh.quaternion.slerp(_jvQ, easeBy(18, dt));     // the body follows the flight path smoothly
    if (camMine) _missileCamFollow(j, dt);
    j.puffAcc = (j.puffAcc || 0) + dt;
    if (j.puffAcc >= 0.02) { j.puffAcc = 0; _javelinPuff(pos.x - j.dir.x * 0.3, pos.y - j.dir.y * 0.3, pos.z - j.dir.z * 0.3); }
  }
  _missileCamHud(camJ && javelins.includes(camJ) ? camJ : null);
}
function detonateJavelin(j, direct) {
  const weaponId = 'javelin_launcher';
  if (socket.connected) socket.emit('javelinFlight', { id: j.id, x: j.pos.x, y: j.pos.y, z: j.pos.z, exploded: true });
  if (direct) {
    const dummy = TRAINING_DUMMIES.find(d => d.id === direct);
    if (dummy) handleDummyHit(dummy, remoteMeshes[direct], { weaponId }, j.pos);
    else emitHit(direct, j.id, weaponId, j.pos, false, { skinId: j.skinId });
  }
  rocketExplode(j.pos, weaponId, direct, { skinLook: skinLookById(j.skinId), skinId: j.skinId, javelinId: j.id });
}
// ⚫ The Oblivion Railgun's shot (a skin's look.beam = 'void'): the beam is a tube of pure black, normal blending, so it blots out whatever it crosses instead of lighting it, and it
// hangs there and thins away for a second and a half. A hair of white runs down the middle of it for the first instant: that is the only light in it.
function _spawnVoidBeam(from, to, radius = 0.05) {
  const dir = to.clone().sub(from), len = Math.max(0.1, dir.length()), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const mid = from.clone().add(to).multiplyScalar(0.5);
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.97, depthWrite: false });
  const dark = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.6, radius * 1.6, len, 14), darkMat); dark.position.copy(mid); dark.quaternion.copy(q); scene.add(dark);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, len, 8), coreMat); core.position.copy(mid); core.quaternion.copy(q); scene.add(core);
  const born = performance.now(), life = 1500;
  const tick = () => {
    const t = (performance.now() - born) / life;
    if (t >= 1) { scene.remove(dark, core); dark.geometry.dispose(); darkMat.dispose(); core.geometry.dispose(); coreMat.dispose(); return; }
    const k = t < 0.25 ? 1 : 1 - (t - 0.25) / 0.75;                          // full black for a quarter of a second, then it thins and goes
    darkMat.opacity = 0.97 * k; dark.scale.set(0.35 + 0.65 * k, 1, 0.35 + 0.65 * k);
    coreMat.opacity = Math.max(0, 0.95 * (1 - t / 0.08)); core.visible = coreMat.opacity > 0.01;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function _spawnAbilityBeam(from, to, color = 0x9fe8ff, radius = 0.04, life = 160) {
  const way = to.clone().sub(from), long = Math.max(0.1, way.length());
  PVP_SPECKS.add('chip', { at: from.clone().add(to).multiplyScalar(0.5), turn: new THREE.Quaternion().setFromUnitVectors(_UNIT_Z, way.normalize()),
    size: [radius * 1.8, radius * 1.8, long], color, alpha: 0.9, life: life / 1000, hold: 0.45, glow: true });
}
function spawnCrimsonRailBeam(origin, dir, range, charge = .5) {
  const ray = new THREE.Ray(origin,dir), point = new THREE.Vector3();
  for (const box of wallColliders) if (ray.intersectBox(box,point)) range=Math.min(range,origin.distanceTo(point));
  if (range<.01) return;
  const end=ray.at(range,point);
  _spawnAbilityBeam(origin,end,0xf20828,.081+charge*.065,185);
  _spawnAbilityBeam(origin,end,0xff304d,.046+charge*.039,135);
  _spawnAbilityBeam(origin,end,0xffe5e9,.021+charge*.015,95);
  if (range<89.99) spawnElectricDischarge(end.clone().addScaledVector(dir,-.06),0xff2343,.55+charge*.26);
}
// Generic instant hitscan: any weapon flagged `hitscan: true` (Laser Pointer) resolves
// the moment it's fired instead of spawning a travelling bullet. Reusable by future
// hitscan weapons without touching tryShoot() again.
let hellfireCores=3;
function hellfireTrace(origin,dir) {
  const ray=new THREE.Ray(origin,dir),point=new THREE.Vector3();let range=28,wall=null;
  for(const box of wallColliders)if(ray.intersectBox(box,point)){
    const distance=origin.distanceTo(point);if(distance<range){range=distance;wall=box;}
  }
  return {range,wall,end:origin.clone().addScaledVector(dir,range)};
}
function fireHellfireBeam(origin,dir,damage=false) {
  const trace=hellfireTrace(origin,dir);
  _spawnAbilityBeam(origin,trace.end,0xff3810,.13,105);
  _spawnAbilityBeam(origin,trace.end,0xffab26,.065,95);
  _spawnAbilityBeam(origin,trace.end,0xfff3bd,.023,85);
  if(!damage||!currentUser?.isAdmin||inLobby)return;
  for(const [pid,mesh] of Object.entries(remoteMeshes)){
    if(!mesh.visible||players[pid]?.dead||friendlyFireBlocked(pid,myId))continue;
    let body=null;
    for(const [height,radius] of [[mesh._rig?.hitBodyOff??1.0,.48],[mesh._rig?.hitHeadOff??1.6,.32]]){
      const center=mesh.position.clone().setY(mesh.position.y+height),t=center.clone().sub(origin).dot(dir);
      const closest=origin.clone().addScaledVector(dir,t);
      if(t>=0&&t<trace.range&&closest.distanceTo(center)<=radius){body=closest;break;}
    }
    if(!body)continue;
    if (hurtFoe(pid, mesh, `hellfire_${myId}_${Date.now()}_${pid}`, 'hellfire', body, 8, 8)) applyDotOnHit('hellfire', pid);
  }
  const dest=trace.wall&&mapDestructibles.find(d=>d.hp>0&&(d.colliderRef===trace.wall||d.colliderRefs?.includes(trace.wall)));
  if(dest)damageDestructible(dest,8,{ownerId:myId,weaponId:'hellfire'});
}
function spawnHellfireCore(origin,dir,ownerId) {
  const mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(.14,1),new THREE.MeshBasicMaterial({color:0xffa322}));
  const halo=new THREE.Mesh(new THREE.SphereGeometry(.21,12,8),new THREE.MeshBasicMaterial({color:0xff3810,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending}));
  mesh.add(halo);mesh.position.copy(origin);scene.add(mesh);
  activeGrenades.push({mesh,id:`hellfire_core_${ownerId}_${Date.now()}`,ownerId,isOwn:ownerId===myId,isSupport:true,
    itemRef:{id:'hellfire_core',damage:0,burnRadius:3.2,burnDur:5000},velX:dir.x*30,velY:dir.y*30,velZ:dir.z*30,
    gravMult:1,explodeOnImpact:true,maxBounces:0,bounceCount:0,explodeAt:Date.now()+3500});
}
function fireHellfireCore() {
  if(!currentUser?.isAdmin||currentWeapon?.id!=='hellfire'||activeSlot!=='primary'||!gameStarted||isDead||countdownActive||inLobby||SOCIAL_VIEW.mode||KILLCAM.active||reloading)return false;
  if(hellfireCores<=0){flashAbilityName('NO CORES LEFT');return false;}
  cancelInspect();hellfireCores--;
  const origin=_abilityMuzzleOrigin(new THREE.Vector3(0,-.08,-.42));
  const dir=new THREE.Vector3(0,.12,-1).applyQuaternion(camera.quaternion).normalize();
  spawnHellfireCore(origin,dir,myId);
  socket.emit('hellfireCore',{x:origin.x,y:origin.y,z:origin.z,dx:dir.x,dy:dir.y,dz:dir.z});
  playSoundEvent('air_burst',{volume:1,minGap:0});kickWeaponVisual(currentWeapon,1.1);
  flashAbilityName(`HELLFIRE CORE · ${hellfireCores}/3`);updateAbilityHUD();return true;
}
socket.on('hellfireCore',data=>{
  if(data.ownerId===myId){hellfireCores=Math.min(hellfireCores,data.remaining);updateAbilityHUD();return;}
  spawnHellfireCore(new THREE.Vector3(data.x,data.y,data.z),new THREE.Vector3(data.dx,data.dy,data.dz),data.ownerId);
});
// ⚡ VOLT ARC -- ADAPTIVE DISCHARGE. It leaves along your crosshair and then the map has a say: every 2-4 m it looks round and
// either bends toward a structure, crawls along it (round its corners), leaps to another, lets go into the air, forks, or now
// and then goes straight through a thin wall. Metal pulls hardest, then concrete, then wood; glass it ignores. With nothing
// round it, it just jumps about, now and then turning round in mid-air. Anybody in plain sight within `enemyJump` of the
// BOLT (not of you) can pull it off a wall or out of the air onto them, backwards too, and from them it leaps to a wall or
// the next one. One discharge per tick (ten a second): 18 to whoever the main arc touches, 6 for a fork, once each.
const VOLT = { reach: 80, stepMin: 2, stepMax: 4, attract: 8, jump: 12, enemyJump: 7, forkEnemyJump: 4, branches: 3, branchDamage: 6, memoryMs: 600,
  backfireDamage: 8 };   // once it has hit a wall, you are fair game: it leaps onto you at the same reach and odds as onto an enemy
const VOLT_PULL = { metal: 1, concrete: 0.55, wood: 0.25, glass: 0 };
const _VOLT = { bolts: [], beam: null, ticks: 0, plan: null, planAt: 0, show: null, showAt: 0, memory: null, memoryAt: 0 };
// What a wall is made of, for the lightning: what the map says it is, else a guess from how it was built (tagged by pushMeshColliders).
function voltMaterialOf(mesh, surface) {
  if (surface === 'metal' || surface === 'wood' || surface === 'glass') return surface;
  const m = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  if (!m || !m.color) return 'concrete';
  if (m.transparent && m.opacity < 0.7) return 'glass';
  const hex = m.color.getHex(), r = (hex >> 16 & 255) / 255, g = (hex >> 8 & 255) / 255, b = (hex & 255) / 255;
  const hi = Math.max(r, g, b), lo = Math.min(r, g, b), l = (hi + lo) / 2, s = hi === lo ? 0 : (hi - lo) / (1 - Math.abs(2 * l - 1));
  const hue = hi === lo ? 0 : (hi === r ? ((g - b) / (hi - lo) + 6) % 6 : hi === g ? (b - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4) * 60;
  if (hue > 12 && hue < 45 && s > 0.25 && l > 0.1 && l < 0.62) return 'wood';
  const p = (mesh.geometry && mesh.geometry.parameters) || {};
  const beam = p.width !== undefined && [p.width, p.height, p.depth].sort((x, y) => x - y)[1] <= 0.5;   // two thin sides: a girder, a rail
  const pipe = p.radiusTop !== undefined && p.radiusTop <= 0.6;
  const steel = l < 0.42 && (s < 0.18 || (hue > 180 && hue < 250 && s < 0.4));
  return beam || pipe || steel ? 'metal' : 'concrete';
}
function voltMaterial(box) { return box.voltMat || (VOLT_PULL[box.surfaceKind] !== undefined ? box.surfaceKind : 'concrete'); }
const _voltRay = new THREE.Ray(), _voltHit = new THREE.Vector3(), _voltC = new THREE.Vector3(), _voltV = new THREE.Vector3(), _voltP = new THREE.Vector3();
// How far along the segment a..b a ball is first touched (0..1), or null.
function _voltTouch(a, b, c, r) {
  const sx = b.x - a.x, sy = b.y - a.y, sz = b.z - a.z, L2 = sx * sx + sy * sy + sz * sz;
  const t = L2 > 1e-9 ? Math.max(0, Math.min(1, ((c.x - a.x) * sx + (c.y - a.y) * sy + (c.z - a.z) * sz) / L2)) : 0;
  const dx = a.x + sx * t - c.x, dy = a.y + sy * t - c.y, dz = a.z + sz * t - c.z;
  return dx * dx + dy * dy + dz * dz <= r * r ? t : null;
}
function voltRandomDir() {
  const v = new THREE.Vector3();
  do { v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1); } while (v.lengthSq() > 1 || v.lengthSq() < 0.01);
  return v.normalize();
}
function voltFaceNormal(box, p) {                                    // the face of the box that point is on
  const d = [Math.abs(p.x - box.min.x), Math.abs(p.x - box.max.x), Math.abs(p.y - box.min.y), Math.abs(p.y - box.max.y), Math.abs(p.z - box.min.z), Math.abs(p.z - box.max.z)];
  if (box.min.y <= 0.15) d[2] = Infinity;                           // never the face lying on the floor
  const i = d.indexOf(Math.min(...d)), n = new THREE.Vector3();
  n.setComponent(i >> 1, i & 1 ? 1 : -1);
  return n;
}
// The first wall between a and b: { box, point, normal } or null.
function voltWall(a, b, boxes) {
  const len = a.distanceTo(b); if (len < 1e-5) return null;
  _voltRay.set(a, _voltV.copy(b).sub(a).divideScalar(len));
  let best = null, bd = len;
  for (const box of boxes) {
    if (box.containsPoint(a) || !_voltRay.intersectBox(box, _voltHit)) continue;
    const d = _voltHit.distanceTo(a);
    if (d <= bd) { bd = d; best = { box, point: _voltHit.clone() }; }
  }
  if (best) best.normal = voltFaceNormal(best.box, best.point);
  return best;
}
// What pulls from here: material, nearness, how far it is the way you aim, a bit of luck, and where the last discharge went.
function voltAttractor(pos, want, radius, boxes, skip, memory, minAhead) {
  let best = null, top = 0;
  for (const box of boxes) {
    if (box === skip) continue;
    const pull = VOLT_PULL[voltMaterial(box)] || 0.55;
    box.clampPoint(pos, _voltP);
    const d = _voltP.distanceTo(pos);
    if (d > radius || d < 0.15) continue;
    const ahead = _voltV.copy(_voltP).sub(pos).dot(want) / d;
    if (ahead < minAhead) continue;
    let score = pull * (1 - d / (radius * 1.15)) * (0.6 + 0.4 * ahead) * (0.6 + Math.random() * 0.8);
    if (memory && memory.some(m => m.distanceToSquared(_voltP) < 4)) score *= 1.35;
    if (score > top) { top = score; best = { box, point: _voltP.clone(), d, pull }; }
  }
  return best;
}
function _voltThickness(box, normal) { return Math.abs(normal.x) > 0.5 ? box.max.x - box.min.x : Math.abs(normal.y) > 0.5 ? box.max.y - box.min.y : box.max.z - box.min.z; }
// Who is in reach of the bolt from here: the nearest body in plain sight within `radius` that this discharge has not touched.
function voltPrey(pos, prey, boxes, radius) {
  let best = null, bd = radius;
  for (const e of prey) {
    if (e.done) continue;
    const d = e.at.distanceTo(pos);
    if (d < bd && !voltWall(pos, e.at, boxes)) { bd = d; best = e; }
  }
  return best && { body: best, d: bd };
}
// One fork: a short ragged offshoot that still feels the walls.
function _voltFork(from, heading, boxes, length, prey = []) {
  const path = [from.clone()];
  let pos = from.clone(), dir = heading.clone().multiplyScalar(0.4).add(voltRandomDir()).normalize(), left = length;
  while (left > 0.5) {
    const step = Math.min(left, 1.5 + Math.random() * 1.5);
    const found = voltPrey(pos, prey, boxes, VOLT.forkEnemyJump);
    if (found && Math.random() < 0.5) { path.push(found.body.at.clone()); break; }
    const near = voltAttractor(pos, dir, VOLT.attract * 0.6, boxes, null, null, -0.2);
    if (near) dir.multiplyScalar(0.6).add(near.point.clone().sub(pos).normalize().multiplyScalar(near.pull)).normalize();
    dir.add(voltRandomDir().multiplyScalar(0.7)).normalize();
    const next = pos.clone().addScaledVector(dir, step);
    if (next.y < 0.08 && floorExistsAt(next.x, next.z)) next.y = 0.08;
    const wall = voltWall(pos, next, boxes);
    if (wall) { path.push(wall.point.addScaledVector(wall.normal, 0.08)); break; }
    path.push(next); pos = next; left -= step;
  }
  return path;
}
// One whole discharge from `eye` along `aim`: [main, fork, fork...], each a list of points. All of it together is at most VOLT.reach long.
function voltDischarge(eye, aim) {
  const forward = aim.clone().normalize(), far = eye.clone().addScaledVector(forward, 40);
  const glassCounts = Math.random() < 0.08;                          // glass is usually ignored
  const boxes = wallColliders.filter(b => b.distanceToPoint(eye) < 55 && (glassCounts || voltMaterial(b) !== 'glass'));
  const memory = performance.now() - _VOLT.memoryAt < VOLT.memoryMs ? _VOLT.memory : null;
  const main = [eye.clone()], forks = [];
  const prey = voltTargets().map(([pid, m]) => ({ pid, at: new THREE.Vector3(m.position.x, m.position.y + 1.05 * (m._bodyScale || 1), m.position.z), done: false }));
  let pos = eye.clone(), heading = forward.clone(), on = null, left = VOLT.reach, onBody = false;
  const self = { at: new THREE.Vector3(eye.x, eye.y - 0.55, eye.z), done: false, self: true };   // your own chest
  for (let n = 0; n < 40 && left > 0.4; n++) {
    const step = Math.min(left, VOLT.stepMin + Math.random() * (VOLT.stepMax - VOLT.stepMin));
    const want = far.clone().sub(pos); if (want.dot(forward) < 4) want.copy(forward); want.normalize();   // the crosshair keeps tugging
    let next = null, corner = null, penetrating = false;
    const stuck = on && on.box;
    const found = n > 0 ? voltPrey(pos, prey, boxes, VOLT.enemyJump) : null;
    const zap = found && Math.random() < 0.95 - 0.45 * found.d / VOLT.enemyJump ? found.body : null;   // the closer, the surer
    const leaving = onBody; onBody = false;
    if (n === 0) next = pos.clone().addScaledVector(forward, step);                                    // it leaves along your aim
    else if (zap) {                                                                                    // onto somebody, whichever way they are
      next = zap.at.clone(); heading = next.clone().sub(pos).normalize(); on = null;
      if (found.d > 3 && Math.random() < 0.35) {                                                       // ...with a kink on the way
        const kink = pos.clone().lerp(next, 0.5).add(voltRandomDir().multiplyScalar(found.d * 0.35));
        if (kink.y > 0.1 && !voltWall(pos, kink, boxes) && !voltWall(kink, next, boxes)) { main.push(kink.clone()); left -= pos.distanceTo(kink); pos = kink; }
      }
    } else if (leaving) {                                                                              // off them, onto a wall
      const off = voltAttractor(pos, want, VOLT.jump, boxes, null, memory, -1);
      if (off && Math.random() < 0.85) { next = off.point; heading = next.clone().sub(pos).normalize(); }
      else { heading = voltRandomDir(); next = pos.clone().addScaledVector(heading, step); }
      on = null;
    } else if (on) {
      const box = on.box, normal = on.normal, thick = _voltThickness(box, normal), roll = Math.random();
      const leap = roll < 0.25 ? voltAttractor(pos, want, VOLT.jump, boxes, box, memory, -0.5) : null;   // wall to wall, even back
      if (thick <= 0.6 && want.dot(normal) < -0.5 && Math.random() < 0.2) {                            // through a thin wall
        next = pos.clone().addScaledVector(normal, -(thick + 0.3)); penetrating = true; heading = want.clone(); on = null;
      } else if (leap) {                                                                               // arc to another structure
        next = leap.point; heading = next.clone().sub(pos).normalize(); on = null;
      } else if (roll < 0.35) {                                                                        // let go
        heading = want.clone().multiplyScalar(0.8).addScaledVector(normal, 0.7).add(voltRandomDir().multiplyScalar(0.5)).normalize();
        next = pos.clone().addScaledVector(heading, step); on = null;
      } else {                                                                                         // crawl along the face
        let t = on.carry ? on.carry.clone() : want.clone().add(voltRandomDir().multiplyScalar(0.35));
        on.carry = null;
        t.addScaledVector(normal, -t.dot(normal));
        if (t.lengthSq() < 0.02) { t = voltRandomDir(); t.addScaledVector(normal, -t.dot(normal)); }
        t.normalize();
        let f = 1, edge = -1;                                                                          // does the face run out first?
        for (let k = 0; k < 3; k++) {
          const v = t.getComponent(k);
          if (Math.abs(normal.getComponent(k)) > 0.5 || Math.abs(v) < 1e-4) continue;
          const room = ((v > 0 ? box.max.getComponent(k) + 0.08 : box.min.getComponent(k) - 0.08) - pos.getComponent(k)) / (v * step);
          if (room < f) { f = Math.max(0, room); edge = k; }
        }
        next = pos.clone().addScaledVector(t, step * f); heading = t;
        if (edge >= 0) { const over = new THREE.Vector3(); over.setComponent(edge, Math.sign(t.getComponent(edge))); corner = { box, normal, over }; }
      }
    } else {
      const near = voltAttractor(pos, want, VOLT.attract, boxes, null, memory, -0.35);
      if (near && Math.random() < 0.9 * Math.pow(near.pull, 1.6)) {                                    // seek the surface
        if (near.d <= step * 1.2) next = near.point;
        else {
          heading = near.point.clone().sub(pos).normalize().multiplyScalar(0.5 + near.pull).addScaledVector(want, 0.45).add(heading.multiplyScalar(0.2)).add(voltRandomDir().multiplyScalar(0.25)).normalize();
          next = pos.clone().addScaledVector(heading, step);
        }
      } else {
        const leap = voltAttractor(pos, want, VOLT.jump, boxes, null, memory, 0.55);
        if (leap && Math.random() < 0.45 * Math.pow(leap.pull, 1.6)) next = leap.point;              // jump a gap
        else {                                                                                         // open air: all over the place
          if (Math.random() < 0.12) heading = voltRandomDir().addScaledVector(heading, -0.9).normalize();   // snaps round in mid-air
          else heading = want.clone().multiplyScalar(0.55).add(heading.multiplyScalar(0.2)).add(voltRandomDir()).normalize();
          next = pos.clone().addScaledVector(heading, step);
          if (memory && memory[n] && memory[n].distanceToSquared(next) < 6 && Math.random() < 0.5) next.lerp(memory[n], 0.5);
        }
      }
    }
    let floored = false;
    if (next.y < 0.08 && floorExistsAt(next.x, next.z)) { next.y = 0.08; heading.y = Math.abs(heading.y) + 0.2; heading.normalize(); on = null; corner = null; floored = forward.y < -0.35; }
    // the way there: a wall catches it (and it holds on), unless it is going through one on purpose
    if (!penetrating) {
      const wall = voltWall(pos, next, boxes);
      if (wall) {
        if (_voltThickness(wall.box, wall.normal) <= 0.6 && Math.random() < 0.2) next.copy(wall.point).addScaledVector(wall.normal, -(_voltThickness(wall.box, wall.normal) + 0.3));
        else { next = wall.point.addScaledVector(wall.normal, 0.08); on = { box: wall.box, normal: wall.normal }; corner = null; }
      }
    }
    // never end up inside something (it would carry straight on through it)
    if (!penetrating && boxes.some(box => box.containsPoint(next))) next.copy(pos);
    // arrived on something it was reaching for
    if (!on && !penetrating && n > 0) {
      for (const box of boxes) {
        if (box === stuck || box.distanceToPoint(next) > 0.05) continue;
        const normal = voltFaceNormal(box, next); next.addScaledVector(normal, 0.08); on = { box, normal }; break;
      }
    }
    main.push(next.clone());
    for (const e of prey) if (!e.done && _voltTouch(pos, next, e.at, 0.65) !== null) { e.done = true; if (e.self) main.backfire = true; if (e.at.distanceToSquared(next) < 0.8) { onBody = true; on = null; corner = null; } }
    left -= Math.max(0.5, pos.distanceTo(next));
    pos = next;
    if ((on || floored) && !prey.includes(self)) prey.push(self);     // it has hit something: from here on you are fair game, like anybody
    let forking = n > 1 && Math.random() < 0.06;
    if (corner) {                                                       // a sharp edge: round it, or off it, and often a fork
      const r = Math.random();
      if (r < 0.25) { on = null; heading = heading.clone().add(voltRandomDir().multiplyScalar(0.7)).addScaledVector(want, 0.4).normalize(); }
      else { on = { box: corner.box, normal: corner.over, carry: corner.normal.clone().negate() }; pos = pos.clone().addScaledVector(corner.over, 0.05); }
      if (r > 0.6) forking = true;
    }
    if (forking && forks.length < VOLT.branches && left > 9) {
      const fork = _voltFork(pos, heading, boxes, Math.min(left - 5, 4 + Math.random() * 8), prey);
      for (let i = 1; i < fork.length; i++) left -= fork[i].distanceTo(fork[i - 1]);
      if (prey.includes(self) && fork[fork.length - 1].distanceToSquared(self.at) < 0.01) fork.backfire = true;
      forks.push(fork);
    }
  }
  _VOLT.memory = main; _VOLT.memoryAt = performance.now();
  return [main, ...forks];
}
function voltTargets() { return Object.entries(remoteMeshes).filter(([pid, m]) => m.visible && !players[pid]?.dead && !friendlyFireBlocked(pid, myId)); }
// Who a discharge touches, once each; the main arc is looked at first, so it wins over a fork.
function voltHits(paths, targets) {
  const hits = new Map();
  paths.forEach((path, k) => {
    for (let i = 1; i < path.length; i++) for (const [pid, mesh] of targets) {
      if (hits.has(pid)) continue;
      const s = mesh._bodyScale || 1;
      for (const [off, r] of [[1.0, 0.7], [1.65, 0.32]]) {
        const t = _voltTouch(path[i - 1], path[i], _voltC.set(mesh.position.x, mesh.position.y + off * s, mesh.position.z), r * s);
        if (t !== null) { hits.set(pid, { pid, mesh, branch: k > 0, at: path[i - 1].clone().lerp(path[i], t) }); break; }
      }
    }
  });
  return [...hits.values()];
}
function voltHeld() { return (activeSlot === 'primary' || activeSlot === 'secondary') && !!currentWeapon?.voltArc; }
// Everybody else draws the very same bolt: it is made once, as the shot goes out, and sent with it.
function voltPack(paths) { return paths.slice(0, 1 + VOLT.branches).map(p => p.slice(0, 60).flatMap(v => [v.x, v.y, v.z].map(n => Math.round(n * 100) / 100))); }
function voltUnpack(arc) {
  if (!Array.isArray(arc) || !arc.length) return null;
  const paths = arc.slice(0, 1 + VOLT.branches).filter(Array.isArray).map(f => { const p = []; for (let i = 0; i + 2 < f.length; i += 3) p.push(new THREE.Vector3(f[i], f[i + 1], f[i + 2])); return p; }).filter(p => p.length > 1);
  return paths.length ? paths : null;
}
function voltPlan(dir) {
  _VOLT.plan = voltDischarge(camera.position, dir); _VOLT.planAt = performance.now();
  return voltPack(_VOLT.plan);
}
// The look: a white core in a cyan glow, jagged along every stretch. One instanced mesh each for the core and the glow.
const _voltSegGeo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), _VOLT_Y = new THREE.Vector3(0, 1, 0), _VOLT_MAX = 420;
const _voltM = new THREE.Matrix4(), _voltQ = new THREE.Quaternion(), _voltS = new THREE.Vector3(), _voltMid = new THREE.Vector3(), _voltD = new THREE.Vector3();
function voltBeamMake() {
  const group = new THREE.Group();
  const core = new THREE.MeshBasicMaterial({ color: 0xf2feff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
  const glow = new THREE.MeshBasicMaterial({ color: 0x2fb8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const meshes = [core, glow].map(m => { const mesh = new THREE.InstancedMesh(_voltSegGeo, m, _VOLT_MAX); mesh.frustumCulled = false; mesh.count = 0; group.add(mesh); return mesh; });
  scene.add(group);
  return { group, core, glow, meshes, count: 0 };
}
function voltBeamDraw(beam, paths, muzzleOff) {
  let n = 0;
  paths.forEach((path, k) => {
    let prev = path[0].clone(), run = 0;
    if (!k && muzzleOff) prev.add(muzzleOff);
    for (let i = 1; i < path.length && n < _VOLT_MAX; i++) {
      const a = path[i - 1], b = path[i], len = a.distanceTo(b), parts = Math.max(1, Math.ceil(len / 0.7));
      for (let j = 1; j <= parts && n < _VOLT_MAX; j++) {
        const p = a.clone().lerp(b, j / parts);
        run += len / parts;
        if (!k && muzzleOff) p.addScaledVector(muzzleOff, Math.max(0, 1 - run / 3));
        if (j < parts || i < path.length - 1) { const amp = 0.17 * Math.min(1, run / 4); p.x += (Math.random() - 0.5) * 2 * amp; p.y += (Math.random() - 0.5) * 2 * amp; p.z += (Math.random() - 0.5) * 2 * amp; }
        _voltD.copy(p).sub(prev); const l = _voltD.length() || 0.001;
        _voltQ.setFromUnitVectors(_VOLT_Y, _voltD.divideScalar(l)); _voltMid.copy(prev).add(p).multiplyScalar(0.5);
        beam.meshes[0].setMatrixAt(n, _voltM.compose(_voltMid, _voltQ, _voltS.set(k ? 0.011 : 0.022, l * 1.06, k ? 0.011 : 0.022)));
        beam.meshes[1].setMatrixAt(n, _voltM.compose(_voltMid, _voltQ, _voltS.set(k ? 0.042 : 0.085, l * 1.06, k ? 0.042 : 0.085)));
        n++; prev = p;
      }
    }
  });
  for (const mesh of beam.meshes) { mesh.count = n; mesh.instanceMatrix.needsUpdate = true; }
  beam.count = n;
}
function voltBeamRemove(beam) { scene.remove(beam.group); for (const m of beam.meshes) m.dispose?.(); beam.core.dispose(); beam.glow.dispose(); }
function voltBolt(paths, ms = 130) {                           // somebody else's: a short-lived stroke each tick runs together into their beam
  const beam = voltBeamMake();
  voltBeamDraw(beam, paths, null);
  _VOLT.bolts.push({ beam, born: Date.now(), ms });
}
function voltSparks(at, n = 18) {
  for (let i = 0; i < n; i++) _spawnFinisherSpark(at.clone(), i % 3 ? 0x6fe9ff : 0xf2feff, { size: 0.035, life: 360, vel: new THREE.Vector3((Math.random() - 0.5) * 7, Math.random() * 4, (Math.random() - 0.5) * 7) });
  spawnHitParticle(at);
}
function fireVoltArc(muzzle, dir, arc, mine) {                 // one discharge; `arc` is the bolt somebody else sent
  if (!mine) {
    const paths = voltUnpack(arc) || [[muzzle.clone(), muzzle.clone().addScaledVector(dir.clone().normalize(), 4)]];
    voltBolt(paths);
    const end = paths[0][paths[0].length - 1];
    if (Math.random() < 0.3) voltSparks(end, 5);
    return { paths, end };
  }
  const paths = _VOLT.plan && performance.now() - _VOLT.planAt < 90 ? _VOLT.plan : voltDischarge(camera.position, dir);
  _VOLT.plan = null; _VOLT.show = paths; _VOLT.showAt = performance.now();
  const n = _VOLT.ticks++, hits = voltHits(paths, voltTargets());
  for (const hit of hits) {
    const damage = hit.branch ? VOLT.branchDamage : undefined;
    hurtFoe(hit.pid, hit.mesh, `volt_${myId}_${Date.now()}_${n}_${hit.pid}`, 'volt_arc', hit.at.clone(), damage, damage);
    if (n % 2 === 0) voltSparks(hit.at, 7);
  }
  const end = paths[0][paths[0].length - 1];
  if (paths.some(p => p.backfire)) { voltShockTick(); damagePlayerDOT(paths[0].backfire ? VOLT.backfireDamage : VOLT.branchDamage, 'volt_backfire'); }
  if (n % 3 === 0) voltSparks(end, 5);
  return { paths, hits, end };
}
// Your own, redrawn every frame while the trigger is held so it crackles.
function voltFiring() { return shooting && voltHeld() && gameStarted && !isDead && !countdownActive && !reloading && equipReady(); }
function updateVoltBeam() {
  if (!voltFiring() || !_VOLT.show || performance.now() - _VOLT.showAt > 220) { if (_VOLT.beam) _VOLT.beam.group.visible = false; return; }
  if (!_VOLT.beam) _VOLT.beam = voltBeamMake();
  const muzzle = new THREE.Vector3(), flash = weaponModels[currentWeaponIdx]?._flash;
  if (flash) flash.getWorldPosition(muzzle); else muzzle.copy(camera.position);
  const off = muzzle.sub(_VOLT.show[0][0]);
  if (off.lengthSq() > 9) off.set(0, 0, 0);
  _VOLT.beam.group.visible = true;
  voltBeamDraw(_VOLT.beam, _VOLT.show, off);
  _VOLT.beam.glow.opacity = 0.38 + Math.random() * 0.24;
}
function updateVolt() {
  const now = Date.now();
  for (let i = _VOLT.bolts.length - 1; i >= 0; i--) {
    const b = _VOLT.bolts[i], u = (now - b.born) / b.ms;
    if (u >= 1) { voltBeamRemove(b.beam); _VOLT.bolts.splice(i, 1); continue; }
    b.beam.core.opacity = 1 - u; b.beam.glow.opacity = 0.55 * (1 - u);
  }
  updateVoltBeam();
}
// ⚡ SHOCKED. Somebody else's Volt Arc that strikes you, or crackles past within VOLT_SHOCK_NEAR, leaves your crosshair jittering -- and your shots go where the crosshair is, so it
// is not just for show. Shocked again before it wears off and it gets worse and lasts longer (up to three deep).
const VOLT_SHOCK_NEAR = 1.8;
const _SHOCK = { until: 0, level: 0, x: 0, y: 0, shown: false };
function voltShocked() {
  const now = Date.now();
  _SHOCK.level = now < _SHOCK.until ? Math.min(3, _SHOCK.level + 1) : 1;
  _SHOCK.until = now + 1600 + 900 * (_SHOCK.level - 1);
  flashScreen('rgba(120,225,255,0.28)', 220);
  flashAbilityName(_SHOCK.level > 1 ? 'SHOCKED ×' + _SHOCK.level : 'SHOCKED');
  playSoundEvent('emp_zap', { volume: 0.55, minGap: 150 });
}
function voltShockTick() {                                     // the beam is on you: each half second more of it shocks you again (so it builds up to the worst)
  const now = Date.now();
  if (now - (_SHOCK.hitAt || 0) < 500 && now < _SHOCK.until) { _SHOCK.until = Math.max(_SHOCK.until, now + 900); return; }
  _SHOCK.hitAt = now; voltShocked();
}
function voltNearMe(points) {                                 // did the strike pass close to my body?
  const me = _voltC.set(camera.position.x, camera.position.y - 0.55, camera.position.z).clone();
  for (let i = 1; i < points.length; i++) if (_voltTouch(points[i - 1], points[i], me, VOLT_SHOCK_NEAR) !== null) return true;
  return false;
}
function _voltCross(x, y) {
  for (const id of ['crosshair', 'scope-overlay']) { const el = document.getElementById(id); if (el && el.style) el.style.translate = x || y ? x.toFixed(1) + 'px ' + y.toFixed(1) + 'px' : ''; }
}
function updateShock() {
  const now = Date.now();
  if (isDead || now >= _SHOCK.until) { _SHOCK.x = _SHOCK.y = 0; _SHOCK.level = 0; if (isDead) _SHOCK.until = 0; if (_SHOCK.shown) { _SHOCK.shown = false; _voltCross(0, 0); } return; }
  const amp = 11 * _SHOCK.level * Math.min(1, (_SHOCK.until - now) / 500);           // eases off at the end
  _SHOCK.x = amp * (Math.sin(now * 0.047) * 0.55 + (Math.random() - 0.5) * 0.9);
  _SHOCK.y = amp * (Math.cos(now * 0.061) * 0.55 + (Math.random() - 0.5) * 0.9);
  _SHOCK.shown = true; _voltCross(_SHOCK.x, _SHOCK.y);
}
function shockDeflect(dir) {                                  // a shot leaves for wherever the jittering crosshair is
  if (!_SHOCK.x && !_SHOCK.y) return dir;
  const per = Math.tan(camera.fov * Math.PI / 360) / ((window.innerHeight || 800) / 2);   // screen pixels to the slope of the ray
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  return dir.addScaledVector(right, _SHOCK.x * per).addScaledVector(up, -_SHOCK.y * per).normalize();
}
// 🦟 THE MOSQUITO. Who is nearest the line `dir` from `from`, within `cone` (radians) and `range`, in plain sight of it? `shooter` picks the sides: never the shooter or a friend.
function _magnetPoint(pid) {                                   // the middle of that body, wherever it has jumped or slid to (null if it is gone)
  if (pid === myId) return isDead ? null : camera.position.clone().setY(camera.position.y - 0.6);
  const mesh = remoteMeshes[pid]; if (!mesh || !mesh.visible || players[pid]?.dead) return null;
  const off = (mesh._rig && mesh._rig.hitBodyOff !== undefined ? mesh._rig.hitBodyOff : 1.0) * (mesh._bodyScale || 1);
  return new THREE.Vector3(mesh.position.x, mesh.position.y + off, mesh.position.z);
}
function _magnetTarget(from, dir, cone, range, shooter) {
  let best = null, bd = cone;
  const ids = Object.keys(remoteMeshes); if (shooter && shooter !== myId) ids.push(myId);
  for (const pid of ids) {
    if (pid === shooter || friendlyFireBlocked(pid, shooter || myId)) continue;
    const p = _magnetPoint(pid); if (!p) continue;
    const v = p.clone().sub(from), d = v.length(); if (d < 0.6 || d > range) continue;
    const ang = dir.angleTo(v); if (ang >= bd || !hasLineOfSight(from.x, from.z, p.x, p.z, from.y, p.y)) continue;
    bd = ang; best = { pid, point: p, angle: ang };
  }
  return best;
}
// MAGNETIC DRIFT. Only while the Mosquito is actually firing: the aim is drawn toward them, gently (never faster than pullMax), and not a hair once the trigger is up.
function updateMosquito(dt) {
  if (!shooting || !gameStarted || isDead || reloading || inLobby || countdownActive || activeSlot !== 'primary' || currentWeapon?.id !== 'mosquito') return;
  const pool = weaponAmmo[currentWeaponIdx]; if (!pool || pool.ammo <= 0) return;
  const M = currentWeapon.magnet, fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const t = _magnetTarget(camera.position, fwd, M.cone, M.range, myId); if (!t || t.angle < 0.006) return;
  const v = t.point.sub(camera.position);
  let yaw = Math.atan2(-v.x, -v.z) - euler.y; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  const pitch = Math.atan2(v.y, Math.hypot(v.x, v.z)) - euler.x;
  const len = Math.hypot(yaw, pitch); if (len < 1e-5) return;
  const step = Math.min(len * Math.min(1, M.pull * dt), M.pullMax * dt) / len;
  euler.y += yaw * step; euler.x = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, euler.x + pitch * step));
  camera.quaternion.setFromEuler(euler);
}
// Where a beam stops: in whoever it struck, on the wall behind, or at the end of its reach.
function beamEnd(hit, origin, dir, range) {
  return hit ? hit.pos.clone() : origin.clone().addScaledVector(dir, Math.min(range, surfaceDistance(origin, dir, range)));
}
function fireHitscanShot(origin, dir, weaponId, wStats) {
  if(weaponId==='hellfire'){fireHellfireBeam(origin,dir,true);return;}
  if (weaponId === 'volt_arc') { fireVoltArc(origin, dir, null, true); return; }
  const range = wStats.hitscanRange || 70;
  const hit = _nearestAbilityRayHit(origin, dir, range, 0.6);
  const end = beamEnd(hit, origin, dir, range);
  if (weaponId === 'frost_blaster') {                           // the Freeze Ray: a wide pale bolt, it only fires once
    _spawnAbilityBeam(origin, end, 0x9fe8ff, 0.06, 260);
    _spawnAbilityBeam(origin, end, 0xffffff, 0.020, 200);
  } else _spawnAbilityBeam(origin, end, wStats.bulletColor || 0xff3333, 0.016, 90);
  if (hit) {
    hurtFoe(hit.pid, hit.mesh, `hitscan_${myId}_${Date.now()}`, weaponId, hit.pos.clone(), undefined, undefined, hit);
    spawnHitParticle(hit.pos.clone());
  }
}
// 🔌 Taser wire: one active connection at a time. A hit roots the target in place
// (bot._rootUntil: it cannot walk, but it still turns and shoots) and ticks
// damage for the duration instead of landing one lump sum.
let taserWire = null; // { targetId, until, lastTickAt, tickMs, tickDmg }
function fireTaserWire(origin, dir) {
  const spec = currentWeapon.wireOnHit || { dur: 2000, tickMs: 200, tickDmg: 10, stun: true };
  const hit = _nearestAbilityRayHit(origin, dir, 55, 0.7);
  if (!hit) {
    _spawnAbilityBeam(origin, beamEnd(null, origin, dir, 55), 0xffff55, 0.010, 140);
    return;
  }
  taserWire = { targetId: hit.pid, until: Date.now() + spec.dur, lastTickAt: 0, tickMs: spec.tickMs, tickDmg: spec.tickDmg };
  if (spec.stun) {
    const bot = resolveBot(hit.pid);
    if (bot && !bot.dead) bot._rootUntil = Math.max(bot._rootUntil || 0, Date.now() + spec.dur);
  }
  flashAbilityName('WIRED');
}
// Redraws the wire beam every frame (both ends can move) and ticks damage on its
// own clock. Breaks early if the weapon's put away or the target dies — a wall in
// the way does NOT break it, same as Tesla Coil/Mini Turret's zap.
function updateTaserWire() {
  if (!taserWire) return;
  const now = Date.now();
  if (now >= taserWire.until || currentWeapon?.id !== 'taser' || activeSlot !== 'secondary') { taserWire = null; return; }
  const bot = resolveBot(taserWire.targetId);
  const mesh = remoteMeshes[taserWire.targetId];
  if (!bot || bot.dead || !mesh) { taserWire = null; return; }
  const model = weaponModels[currentWeaponIdx];
  const muz = new THREE.Vector3();
  if (model?._flash) model._flash.getWorldPosition(muz); else muz.copy(camera.position);
  const targetPos = mesh.position.clone().setY(mesh.position.y + 1.0);
  _spawnAbilityBeam(muz, targetPos, 0xffff55, 0.013, 90);
  if (now - taserWire.lastTickAt >= taserWire.tickMs) {
    taserWire.lastTickAt = now;
    hurtFoe(taserWire.targetId, mesh, `taser_tick_${myId}_${now}`, 'taser', targetPos, taserWire.tickDmg, taserWire.tickDmg);
    spawnHitParticle(targetPos);
  }
}
// The magazine is empty: the next one goes in, or the gun clicks.
function reloadOrClick(pool, weapon) {
  if (pool.reserve > 0 && !weapon.noReload) startReload(); else dryFire();
}
// ...and a moment after the last round without being asked, if the player wants that.
function autoReloadSoon(pool, weapon) {
  if (!GAMEPLAY_SETTINGS.autoReload || pool.ammo > 0 || pool.reserve <= 0 || weapon.noReload) return;
  setTimeout(() => {
    const latest = weaponAmmo[currentWeaponIdx];
    if (!reloading && latest && latest.ammo <= 0 && latest.reserve > 0) startReload();
  }, 120);
}
// A charged shot let go (railgun, crossbow): one round out of the gun, and the time it went; 0 if it cannot fire now.
function spendChargedRound() {
  if (!gameStarted || isDead || activeSlot !== 'primary' || equippedAbility(currentWeapon)?.type !== 'charge') return 0;
  const pool = weaponAmmo[currentWeaponIdx], now = Date.now();
  if (pool.ammo <= 0) { reloadOrClick(pool, currentWeapon); return 0; }
  if (reloading || now - lastShot < currentWeapon.fireRate) return 0;
  lastShot = now;
  ammo = --pool.ammo;
  syncHeldAmmoModelForIndex(currentWeaponIdx);
  updateAmmoHUD();
  autoReloadSoon(pool, currentWeapon);
  return now;
}
// ⚡ Railgun release: fires an instant beam, damage scaling continuously from
// chargeDamage.min (tap) to chargeDamage.max (held chargeDamage.maxChargeMs or
// longer). A headshot still instakills (INSTAKILL_HS_WEAPONS) — damageOverride
// otherwise bypasses emitHit's own headshot math entirely, so that has to be
// applied here explicitly.
function fireRailgunCharge() {
  if (currentWeapon.id !== 'railgun') return;
  const now = spendChargedRound();
  if (!now) return;
  const spec = currentWeapon.chargeDamage || { min: 100, max: 299, maxChargeMs: 1500 };
  const t = Math.min(1, (now - crossbowChargeStart) / spec.maxChargeMs);
  const chargeDmg = Math.round(spec.min + (spec.max - spec.min) * t);
  const model = weaponModels[currentWeaponIdx];
  const crimson = _modelSkinLook.railgun?.beam === 'crimson';
  triggerMuzzleBlast(model, { duration: 120 + t * 80, scale: 1.4 + t * 1.6, weapon: currentWeapon, color:crimson?0xff2646:undefined });
  kickWeaponVisual(currentWeapon, 1 + t * 2);
  const muzzleWorld = new THREE.Vector3();
  model._flash.getWorldPosition(muzzleWorld);
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  aimFromMuzzle(muzzleWorld, dir);
  socket.emit('shoot', { x: muzzleWorld.x, y: muzzleWorld.y, z: muzzleWorld.z, dx: dir.x, dy: dir.y, dz: dir.z, weapon: 'railgun' });
  playWeaponSound('railgun', { baseWeapon: currentWeapon, volume: 1.1 + t * 0.4 });
  const range = 90;
  const hit = _nearestAbilityRayHit(muzzleWorld, dir, range, 0.65);
  const end = beamEnd(hit, muzzleWorld, dir, range);
  if (_modelSkinLook.railgun && _modelSkinLook.railgun.beam === 'void') _spawnVoidBeam(muzzleWorld, end, 0.025 + t * 0.05);
  else if (crimson) spawnCrimsonRailBeam(muzzleWorld, dir, muzzleWorld.distanceTo(end), t);
  else {
    _spawnAbilityBeam(muzzleWorld, end, 0x66ccff, 0.025 + t * 0.05, 160);
    _spawnAbilityBeam(muzzleWorld, end, 0xffffff, 0.010, 130);
  }
  if (hit) {
    const finalDmg = (hit.headshot && INSTAKILL_HS_WEAPONS.has('railgun')) ? 999 : chargeDmg;
    hurtFoe(hit.pid, hit.mesh, `railgun_${myId}_${now}`, 'railgun', hit.pos.clone(), finalDmg, finalDmg, hit);
    spawnHitParticle(hit.pos.clone());
  }
  flashAbilityName(`${Math.round(t * 100)}% CHARGE · ${chargeDmg} DMG`);
  crossbowChargeStart = 0;
}

function doCyroclasmLaser(w, ab) {
  const pool = weaponAmmo[currentWeaponIdx];
  if (!pool || pool.ammo <= 0 || reloading) { abilityCDs[w.id] = 0; dryFire(); return; }
  const spent = pool.ammo;
  const dmg = Math.max(10, Math.min(300, spent * 10));
  pool.ammo = 0; ammo = 0; updateAmmoHUD();
  const origin = _abilityMuzzleOrigin(new THREE.Vector3(0, -0.08, -0.42));
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  aimFromMuzzle(origin, dir);
  const range = 72;
  const hit = _nearestAbilityRayHit(origin, dir, range, 0.72);
  const end = beamEnd(hit, origin, dir, range);
  _spawnAbilityBeam(origin, end, 0xbdf3ff, 0.055, 220);
  _spawnAbilityBeam(origin, end, 0xffffff, 0.018, 180);
  spawnAbilityAOEFX(end.clone(), hit ? 1.2 : 0.55, 0xbdf3ff);
  playWeaponSound('cyroclasm_laser', { baseWeapon: w, volume: 1.25 });
  flashScreen('rgba(190,245,255,0.16)', 160);
  kickWeaponVisual(w, 2);
  socket.emit('shoot', { x: origin.x, y: origin.y, z: origin.z, dx: dir.x, dy: dir.y, dz: dir.z, weapon: 'cyroclasm_laser' });
  if (hit) {
    emitHit(hit.pid, `cyro_${myId}_${Date.now()}`, 'cyroclasm_laser', hit.pos, hit.headshot, { damageOverride: dmg, headMiss: hit.miss });
    _applyRootToTarget(hit.pid, 3000, 0xbdf3ff);
  }
  setTimeout(() => { if (!reloading && pool.reserve > 0 && currentWeaponIdx >= 0 && currentWeapon?.id === 'cyroclasm') startReload(); }, 160);
}

function doBallLightning(w, ab) {
  if (reloading) return;
  const origin = _abilityMuzzleOrigin(new THREE.Vector3(0, -0.05, -0.55));
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  aimFromMuzzle(origin, dir);
  const id = `ball_lightning_${myId}_${Date.now()}`;
  playWeaponSound('storm_bloom_ball', { baseWeapon: w, volume: 1.22 });
  spawnElectricDischarge(origin,0x75dfff,.73);
  socket.emit('shoot', { x: origin.x, y: origin.y, z: origin.z, dx: dir.x, dy: dir.y, dz: dir.z, weapon: 'storm_bloom_ball' });
  spawnLocalBullet(origin, dir, id, true, 18, 0x9fe8ff, 0.22, 'storm_bloom_ball',
    { ballLightning: true, auraRadius: 3.0, auraCooldown: 1000, directRootMs: 3000, auraRootMs: 1000, maxRange: 42 });
}

// ⚔️ Bayonet Charge — lunge forward; if the blade reaches an opponent, deal bladeDamage.
function doBladeCharge(ab) {
  const dist = ab.distance || 8;
  const fwd = new THREE.Vector3(-Math.sin(euler.y), 0, -Math.cos(euler.y)).normalize();
  const foe = foesInReach(dist + 2, { fwd, arc: 0.45 })[0];                 // the nearest one ahead

  // Lunge: stop just short of the target, else charge the full distance.
  const moveDist = foe ? Math.max(0, Math.min(dist, foe.d - 1.1)) : dist;
  moveWithWalls(fwd, moveDist);
  if (isOutOfBoundsXZ(camera.position.x, camera.position.z)) { killLocalOutOfBounds(); return; }
  resolveWallCollisions();
  flashScreen('rgba(200,60,60,0.16)', 200);
  playSoundEvent('melee_blade', { volume: 1.0 });

  if (foe && Math.hypot(foe.mesh.position.x - camera.position.x, foe.mesh.position.z - camera.position.z) < 2.6) {
    strikeFoe(foe, `blade_${myId}_${Date.now()}`, 'lancer_blade', ab.bladeDamage || 50);
    showAnnouncement('⚔️ SKEWERED', '', '#ff7755', 700);
  }
}

function doBulletWave(w) {
  const GRID = 6;
  const STEP = 0.038; // radian spacing between bullets
  const origin = new THREE.Vector3();
  camera.getWorldPosition(origin);
  origin.add(new THREE.Vector3(0, -0.12, -0.5).applyQuaternion(camera.quaternion));
  const fwd   = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  const right = new THREE.Vector3(1, 0,  0).applyQuaternion(camera.quaternion).normalize();
  const up    = new THREE.Vector3(0, 1,  0).applyQuaternion(camera.quaternion).normalize();
  const now   = Date.now();
  playWeaponSound('sg8_wave', { baseWeapon: w, volume: 1.1 });
  if(weaponModels[currentWeaponIdx]?._ironMaiden)triggerMuzzleBlast(weaponModels[currentWeaponIdx],{weapon:w});
  for (let row = 0; row < GRID; row++) {
    for (let col = 0; col < GRID; col++) {
      const oH = (col - (GRID - 1) / 2) * STEP;
      const oV = (row - (GRID - 1) / 2) * STEP;
      const d = fwd.clone().addScaledVector(right, oH).addScaledVector(up, oV).normalize();
      const bid = `wave_${myId}_${now}_${row * GRID + col}`;
      socket.emit('shoot', { x: origin.x, y: origin.y, z: origin.z, dx: d.x, dy: d.y, dz: d.z, weapon: 'sg8_wave' });
      spawnLocalBullet(origin.clone(), d, bid, true, w.bulletSpeed, w.bulletColor, w.bulletSize, 'sg8_wave');
    }
  }
}

function doThrowBomb(w, ab) {
  const origin = new THREE.Vector3();
  camera.getWorldPosition(origin);
  origin.add(new THREE.Vector3(0.10, -0.10, -0.40).applyQuaternion(camera.quaternion));
  const dir = new THREE.Vector3(0, 0.08, -1).applyQuaternion(camera.quaternion).normalize();
  const id  = `paintbomb_${myId}_${Date.now()}`;
  const color = ab.color || 0xff44ff;
  playSoundEvent('grenade_throw', { volume: 0.9 });
  spawnLocalBullet(origin, dir, id, true, 22, color, 0.13, w.id,
    { isPaintBomb: true, paintRadius: ab.radius || 4, paintColor: color });
}

const CROSSBOW_TIERS = [{ from: 1200, id: '_ab', speed: 2.5, name: 'FULL CHARGE!' }, { from: 400, id: '_c1', speed: 1.6, name: 'MEDIUM CHARGE' }, { from: -Infinity, id: '', speed: 1, name: 'TAP' }];
function fireCrossbowCharge() {
  const now = spendChargedRound();
  if (!now) return;
  const chargeMs = Math.min(now - crossbowChargeStart, 2000);
  const tier = CROSSBOW_TIERS.find(x => chargeMs >= x.from), weaponId = currentWeapon.id + tier.id;
  const model = weaponModels[currentWeaponIdx];
  triggerMuzzleBlast(model, { weapon: currentWeapon });
  kickWeaponVisual(currentWeapon, 1 + chargeMs / 900);
  const muzzleWorld = model._flash.getWorldPosition(new THREE.Vector3());
  const d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  aimFromMuzzle(muzzleWorld, d);
  socket.emit('shoot', { x: muzzleWorld.x, y: muzzleWorld.y, z: muzzleWorld.z, dx: d.x, dy: d.y, dz: d.z, weapon: weaponId });
  playWeaponSound(weaponId, { baseWeapon: currentWeapon, volume: 1 + chargeMs / 3500 });
  spawnLocalBullet(muzzleWorld, d, `cb_${myId}_${now}`, true, currentWeapon.bulletSpeed * tier.speed, currentWeapon.bulletColor, currentWeapon.bulletSize * (1 + chargeMs / 2000 * 0.6), weaponId);
  flashAbilityName(tier.name);
  crossbowChargeStart = 0;
}

function doAbilityAOE(ab) {
  // Place the visual at ground level so it's visible from first-person
  const groundPos = underfoot(0.15);
  spawnAbilityAOEFX(groundPos, ab.radius, ab.color || 0xff8800);

  // Paintball Splat Bomb: extra paint burst FX + screen flash
  if (ab.color === 0xff44ff) {
    spawnSplatBombFX(groundPos);
    flashScreen('rgba(255,68,255,0.30)', 350);
  }

  for (const foe of foesInReach(ab.radius || 3)) strikeFoe(foe, `aoe_${myId}_${Date.now()}`, currentWeapon.id, ab.damage || currentWeapon.damage);
}

function spawnSplatBombFX(origin) {
  const paint = () => PAINTBALL_COLORS[Math.floor(Math.random() * PAINTBALL_COLORS.length)];
  for (let i = 0; i < 28; i++) {                             // drops thrown outward, and a cloud of the finest of them
    const angle = i / 28 * Math.PI * 2, speed = 5 + Math.random() * 8, drop = i % 4 !== 0;
    const v = new THREE.Vector3(Math.cos(angle), 0.25 + Math.random() * 0.6, Math.sin(angle)).normalize().multiplyScalar(drop ? speed : speed * 0.35);
    PVP_SPECKS.add(drop ? 'chip' : 'puff', { at: origin, v, color: paint(), ...(drop ? { size: 0.05 + Math.random() * 0.06, life: 0.7, fall: 14, spin: 9, hold: 0.7 }
      : { size: 0.35, alpha: 0.5, life: 0.6, grow: 2.2 }) });
  }
}

// 🎨 Colour washed over the screen for a moment. It gathers at the edges, so whoever you are fighting stays as clear as before; only what
// is meant to blind you (0.6 and up: a nuke, a warp) still covers everything. There is one sheet for all of them, and a faint wash never
// cuts a stronger one short.
const _wash = { el: null, run: null, alpha: 0, at: 0, ms: 1 };
function flashScreen(cssColor, durationMs) {
  cssColor = scaleCssAlpha(cssColor, gameplaySettingMult('screenFx'));
  if (!cssColor) return;
  const now = performance.now(), alpha = parseFloat(cssColor.split(',')[3] ?? 1);
  if (alpha < _wash.alpha * (1 - (now - _wash.at) / _wash.ms)) return;
  if (!_wash.el) {
    _wash.el = document.createElement('div'); _wash.el.id = 'screen-wash';
    document.body.appendChild(_wash.el);
  }
  _wash.el.style.background = alpha >= 0.6 ? cssColor : `radial-gradient(ellipse at center, transparent 46%, ${cssColor} 100%)`;
  _wash.run?.cancel();
  _wash.run = _wash.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: durationMs, easing: 'ease-out' });
  _wash.alpha = alpha; _wash.at = now; _wash.ms = durationMs;
}

// 🎨 Getting hit by paint (any weapon with a `visionHit: {duration}` field) leaves a splotch on your screen: its own shape, colour, size and place each time.
// It sits there, then fades over the last third. At most eight at once (`most`), so a whole magazine cannot black you out.
function _paintSplotchSvg(colour, random = Math.random) {
  const TAU = Math.PI * 2, at = (r, a) => `${(100 + Math.cos(a) * r).toFixed(1)} ${(100 + Math.sin(a) * r).toFixed(1)}`;
  const points = 11 + Math.floor(random() * 6), step = TAU / points;
  let d = `M ${at(40, 0)}`, dots = '';
  for (let i = 0; i < points; i++) {                                                     // the body: tongues of paint thrown out between shallow bays
    const a = i * step, reach = 48 + random() * 30;
    d += ` Q ${at(reach, a + step * .2)} ${at(reach * .92, a + step * .5)} Q ${at(reach * .8, a + step * .72)} ${at(36 + random() * 10, a + step)}`;
    if (random() < .55) dots += `<circle cx="${at(reach + 8 + random() * 12, a + step * .5).replace(' ', '" cy="')}" r="${(2.5 + random() * 5).toFixed(1)}"/>`;
  }
  for (let i = 1 + Math.floor(random() * 3); i > 0; i--) {                                // and a drip or two running down
    const x = 70 + random() * 60, w = 5 + random() * 6, long = 30 + random() * 45;
    dots += `<rect x="${(x - w / 2).toFixed(1)}" y="110" width="${w.toFixed(1)}" height="${long.toFixed(1)}" rx="${(w / 2).toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${(110 + long).toFixed(1)}" r="${(w * .7).toFixed(1)}"/>`;
  }
  return `<svg viewBox="-10 -10 220 220" width="100%" height="100%" fill="${colour}"><path d="${d} Z"/>${dots}<ellipse cx="82" cy="78" rx="12" ry="7" fill="#fff" opacity=".28"/></svg>`;
}
function applyVisionHitEffect(vfx) {
  const fx = gameplaySettingMult('screenFx');
  if (fx <= 0 || !vfx) return;
  const dur = vfx.duration || 3000, fade = Math.round(dur / 3);
  const old = document.querySelectorAll('.paint-splat');
  if (old.length >= (vfx.most || 8)) old[0].remove();
  const colour = vfx.color || '#' + PAINTBALL_COLORS[Math.floor(Math.random() * PAINTBALL_COLORS.length)].toString(16).padStart(6, '0');
  const size = 22 + Math.random() * 18;                                                   // in vmin
  const div = document.createElement('div');
  div.className = 'paint-splat';
  div.style.cssText = [
    'position:fixed', 'pointer-events:none', 'z-index:1001',
    `width:${size}vmin`, `height:${size}vmin`,
    `left:${12 + Math.random() * 76}%`, `top:${12 + Math.random() * 70}%`,
    `transform:translate(-50%,-50%) rotate(${Math.round(Math.random() * 50 - 25)}deg)`,   // (only a little: the drips have to keep running downwards)
    `transition:opacity ${fade}ms ease-in`,
  ].join(';');
  div.style.opacity = String(Math.min(1, .93 * fx));
  div.innerHTML = _paintSplotchSvg(colour);
  document.body.appendChild(div);
  setTimeout(() => { div.style.opacity = '0'; }, dur - fade);
  setTimeout(() => div.remove(), dur + 80);
}
function flashDamageScreen(amount = 20) {
  const fx = gameplaySettingMult('screenFx');
  if (fx <= 0) return;
  edgePulse('damage', Math.min(1, (0.55 + amount / 100) * fx), 220 + Math.min(260, amount * 3));
  playSoundEvent('hurt', { volume: Math.min(1, 0.55 + amount / 120), pitch: 0.94 + Math.random() * 0.12, minGap: 70 });
}

const fpsCounter = document.createElement('div');
fpsCounter.id = 'fps-counter';
fpsCounter.textContent = 'FPS: --';
fpsCounter.style.cssText = [
  'position:fixed',
  'top:8px',
  'left:8px',
  'z-index:65',
  'padding:3px 7px',
  'border-radius:4px',
  'background:rgba(0,0,0,0.45)',
  'color:#8dff9a',
  'font:700 13px/1.1 var(--w-face)',
  'text-shadow:0 1px 2px #000',
  'pointer-events:none',
  'user-select:none'
].join(';');
document.body.appendChild(fpsCounter);

let fpsFrameCount = 0;
let fpsLastSample = performance.now();
function updateFPSCounter(now) {
  fpsCounter.style.display = GAMEPLAY_SETTINGS.showFPS ? 'block' : 'none';
  if (!GAMEPLAY_SETTINGS.showFPS) return;
  fpsFrameCount++;
  const elapsed = now - fpsLastSample;
  if (elapsed < 250) return;
  fpsCounter.textContent = `FPS: ${Math.round((fpsFrameCount * 1000) / elapsed)}`;
  fpsFrameCount = 0;
  fpsLastSample = now;
}

// How far something reached: a soft ring that runs out along the floor to exactly that far, over a low bank of haze in its colour.
const _FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
function spawnAbilityAOEFX(pos, radius, color) {
  if (radius < 0.5) { PVP_SPECKS.add('puff', { at: pos, size: radius, color, alpha: 0.5, life: 0.4, grow: 0.3, glow: true }); return; }      // (a trail, a small pop)
  const start = radius * 0.2;
  PVP_SPECKS.add('ring', { at: pos, turn: _FLAT, size: start, color, alpha: 0.95, life: 0.45, grow: radius / start, hold: 0.35, glow: true });
  PVP_SPECKS.add('ring', { at: pos, turn: _FLAT, size: start, color, alpha: 0.35, life: 0.6, grow: radius * 0.8 / start, glow: true });
  const near = pos.distanceTo(camera.position) < radius + 0.5, puffs = Math.min(14, Math.round(5 + radius * 1.5));
  for (let i = 0; i < puffs; i++) {
    const a = (i + Math.random() * 0.6) / puffs * Math.PI * 2, out = radius * (1.1 + Math.random() * 0.5);
    PVP_SPECKS.add('puff', { at: { x: pos.x + Math.cos(a) * start, y: pos.y + 0.05, z: pos.z + Math.sin(a) * start }, v: { x: Math.cos(a) * out, y: 0.25, z: Math.sin(a) * out },
      size: Math.min(0.5, 0.1 + radius * 0.06), color, alpha: near ? 0.16 : 0.3, life: 0.5, grow: 1.8 });
  }
  if (!near) PVP_SPECKS.add('puff', { at: pos, size: Math.min(1.2, radius * 0.35), color, alpha: 0.7, life: 0.18, grow: 1.6, glow: true });     // the pop itself (from inside it would only be a veil over your eyes)
}

function doMultishot(w, ab) {
  const origin = new THREE.Vector3();
  camera.getWorldPosition(origin);
  origin.add(new THREE.Vector3(0, -0.12, -0.7).applyQuaternion(camera.quaternion));
  const base = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  const now = Date.now();
  const pool = weaponAmmo[currentWeaponIdx];
  // Draw from mag first, then reserve — so low-mag weapons (GL: mag 1) still fire full count
  const totalAvail = pool.ammo + pool.reserve;
  const shots = Math.min(ab.count || 3, totalAvail);
  if (shots > 0) playWeaponSound(ab.weaponAbId || w.id, { baseWeapon: w, volume: Math.min(1.25, 0.85 + shots * 0.02) });
  if(shots>0&&weaponModels[currentWeaponIdx]?._sandstorm)triggerMuzzleBlast(weaponModels[currentWeaponIdx],{weapon:w});
  for (let i = 0; i < shots; i++) {
    const d = base.clone();
    d.x += (Math.random() - 0.5) * (ab.spread || 0.08);
    d.y += (Math.random() - 0.5) * (ab.spread || 0.08);
    d.normalize();
    const batchId = `local_${myId}_${now}_cone_barrage`;
    const bid = w.id === 'traffic_cone' ? `${batchId}_${i}` : `mshot_${myId}_${now}_${i}`;
    const wid = ab.weaponAbId || w.id;
    socket.emit('shoot', { x: origin.x, y: origin.y, z: origin.z, dx: d.x, dy: d.y, dz: d.z, weapon: wid,
      projectileId: bid, coneBatch: w.id === 'traffic_cone' ? { id: batchId, index: i, count: shots } : undefined });
    spawnLocalBullet(origin.clone(), d, bid, true, w.bulletSpeed, w.bulletColor, w.bulletSize, wid);
  }
  // Deduct from mag first, overflow into reserve
  const fromMag = Math.min(shots, pool.ammo);
  const fromReserve = shots - fromMag;
  pool.ammo    = Math.max(0, pool.ammo    - fromMag);
  pool.reserve = Math.max(0, pool.reserve - fromReserve);
  ammo = pool.ammo; updateAmmoHUD();
}

function updatePendingFanFire(dt) {
  if (!pendingFanFire) return;
  pendingFanFire.timer -= dt * 1000;
  if (pendingFanFire.timer > 0) return;
  const { w } = pendingFanFire;
  const pool = weaponAmmo[currentWeaponIdx];
  if (pendingFanFire.count > 0 && pool.ammo > 0) {
    // fire one shot
    const origin = new THREE.Vector3(); camera.getWorldPosition(origin);
    origin.add(new THREE.Vector3(0, -0.12, -0.7).applyQuaternion(camera.quaternion));
    const d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    // Wild fanning: the cone opens from half to full fanSpread as the hammer keeps
    // falling, and the muzzle drifts up a little with each one.
    if (pendingFanFire.spread > 0) {
      const prog = 1 - pendingFanFire.count / Math.max(1, pendingFanFire.total || pendingFanFire.count);
      const s = pendingFanFire.spread * (0.5 + 0.5 * prog);
      d.set((Math.random() * 2 - 1) * s, (Math.random() * 2 - 1) * s + prog * pendingFanFire.spread * 0.35, -1)
        .normalize().applyQuaternion(camera.quaternion);
    }
    const now2 = Date.now();
    const bid = `fan_${myId}_${now2}_${pendingFanFire.count}`;
    socket.emit('shoot', { x: origin.x, y: origin.y, z: origin.z, dx: d.x, dy: d.y, dz: d.z, weapon: w.id });
    const violence = weaponKickStrength(w, w.pellets || 1);
    playWeaponSound(w.id, { baseWeapon: w, minGap: 25, violence });
    spawnLocalBullet(origin, d, bid, true, w.bulletSpeed, w.bulletColor, w.bulletSize, w.id);
    const model = weaponModels[currentWeaponIdx];
    if (model && model._akimbo) akimboFire(model);
    if (model) triggerMuzzleBlast(model, { duration: 78 + violence * 18 * hyperrealismFactor('muzzle'), scale: Math.min(hyperrealisticOn() ? 3.1 : 1.9, 0.92 + violence * 0.28 * hyperrealismFactor('muzzle')), weapon: w });
    kickWeaponVisual(w, w.pellets || 1);
    pool.ammo--; ammo = pool.ammo; updateAmmoHUD();
    pendingFanFire.count--;
    pendingFanFire.timer = pendingFanFire.delay;
  } else {
    pendingFanFire = null;
  }
}

function updateAbilityBuff(dt) {
  _rewindSample();
  if (!abilityBuff) return;
  const now = Date.now();
  if (now > abilityBuff.endTime && abilityBuff.shotsLeft === undefined) {
    // buff expired — restore spinRate
    if (abilityBuff.spinBoost && weaponModels[currentWeaponIdx]?._barrelCluster)
      weaponModels[currentWeaponIdx]._spinRate = 10;
    abilityBuff = null;
  }
  if (revealActive && now > revealEndTime) revealActive = false;
  updateAbilityHUD();
}

// The ability you just fired used to shout its name across the middle of the screen;
// it is a feed line now like every other message (#29).
function flashAbilityName(name) {
  pushFeedLine(I18N.lang === 'zh' ? I18N.ability(String(name || '')) : String(name || '').toUpperCase(), '', '#c9a4ff', false);
}

// The [E] box, there only when there is something to press E for (#37). abilityBox() says what it should show: the name, what it does,
// the key, how full the bar is (0..1) and its colour, and whether pressing would do anything; updateAbilityHUD runs every frame and
// writes only what is different. (Writing the same words again each time had them laid out, and translated, again each time.)
const _abilityBoxNow = {};
function updateAbilityHUD() {
  const want = abilityBox(), was = _abilityBoxNow, $ = id => document.getElementById(id);
  if (!!want !== was.on) { was.on = !!want; const box = $('ability-hud'); if (box) box.style.display = want ? '' : 'none'; }
  if (!want) return;
  const { name, desc = '', key = '[E]', full = 1, ready = true, color = ready ? '#4caf50' : '#e74c3c' } = want;
  if (was.name !== name) $('ability-name').textContent = was.name = name;
  if (was.desc !== desc) $('ability-desc').textContent = was.desc = desc;
  if (was.key !== key) $('ability-key-hint').textContent = was.key = key;
  if (was.full !== full) { was.full = full; $('ability-cd-fill').style.width = full * 100 + '%'; }
  if (was.color !== color) $('ability-cd-fill').style.background = was.color = color;
  if (was.ready !== ready) { was.ready = ready; $('ability-key-hint').style.opacity = ready ? '1' : '0.4'; }
}
function abilityBox() {
  if (emptyHands()) return null;
  const grey = '#555', share = (part, whole) => Math.max(0, Math.min(1, part / whole));
  const cooling = (item, ab) => { const cd = abilityCooldownFor(item, ab), full = cd <= 0 ? 1 : share(Date.now() - (abilityCDs[item.id] || 0), cd); return { name: ab.name, desc: ab.desc, full, ready: full >= 1 }; };
  if (activeSlot === 'primary' && currentWeapon?.id === 'harpoon_gun') {
    const ready = !!window.PVP_TETHER_WEAPONS?.latched;
    return { name: 'Reel', desc: 'R winches the line all the way in: walls pull you right up to the bolt (jump lets go), enemies get dragged to you · Right-click recalls all bolts', key: '[R]', ready, color: ready ? undefined : grey };
  }
  if (activeSlot === 'primary' && currentWeapon?.id === 'hellfire')
    return { name: `Hellfire Core · ${hellfireCores}/3`, desc: 'Three cores per life · no cooldown', key: '[AIM / E]', full: hellfireCores / 3, color: hellfireCores ? '#ff7527' : grey };
  if (activeSlot === 'support' && SUPPORT_ITEMS[selectedSupportIdx]?.id === 'satchel') {
    let count = 0; for (const s of activeSatchels) if (s.ownerId === myId) count++;
    return { name: 'Detonate', desc: `${count} deployed`, ready: count > 0, color: count ? undefined : grey };
  }
  if (activeSlot === 'support' && heldItem()?.id === 'antimatter_bomb') { const out = !!myAntimatter(); if (!out && supportUses[selectedSupportIdx] <= 0 && !adminInfiniteAmmoActive()) return null; return { name: 'Keypad', desc: out ? 'Enter X283K' : 'Put the bomb down first', ready: out, color: out ? '#b48cff' : grey }; }
  if (activeSlot === 'support') return null;      // (E is for what is in your hand)
  if (activeSlot === 'melee' && selectedMeleeIdx !== null && selectedMeleeIdx >= 0) {
    const item = equippedMeleeItem(), ab = item?.ability;
    if (!ab) return null;
    if (ab.hold) {                                         // the chainsaw: hold the key, the saw revs; the fuel gauge is the row under this box
      const on = !!meleeAbilityBuff?.hold, fuel = chainsawFuel > 0;
      return { name: on ? ab.name + ' · REVVING' : ab.name, desc: ab.desc, key: '[HOLD E]', ready: fuel, color: on ? '#ff9a2a' : fuel ? undefined : grey };
    }
    const box = cooling(item, ab);
    if (ab.type === 'melee_throw' && (item.baseId || item.id) === 'spear') {   // Throw Spear: the spears you have left
      box.name = `${ab.name} · ${spearsLeft}/${SPEAR_THROWS}`;
      if (!spearsLeft) return { name: box.name, desc: 'No spears left this life', ready: false, color: grey };
    }
    if (ab.combo) {                                        // a combo: the pips of the chain, and the window left to press E again
      const C = meleeCombo && meleeCombo.itemId === item.id ? meleeCombo : null, left = C ? C.windowUntil - Date.now() : 0;
      box.name = `${ab.name}  ${ab.combo.map((s, i) => (C && i <= C.step) ? '●' : '○').join(' ')}`;
      if (C && !C.final && left > 0) return { name: box.name, desc: `NEXT [E]: ${ab.combo[C.step + 1].name}`, full: share(left, ab.comboWindow || 1200), color: '#ffcc33' };
    }
    return box;
  }
  const ab = equippedAbility(currentWeapon);
  if (!ab) return null;
  return ab.type === 'charge' ? { name: ab.name, desc: ab.desc, key: '[HOLD]' } : cooling(currentWeapon, ab);
}

function startCycleBurst(wStats) {
  const cfg = wStats?.cycleBurst;
  if (!cfg) return false;
  const now = Date.now();
  if (cycleBurstLocks[wStats.id] && now < cycleBurstLocks[wStats.id]) return true;
  const burstIdx = currentWeaponIdx;
  const weaponId = currentWeapon.id;
  const smallShots = Math.max(0, cfg.shots || 0);
  const delay = cfg.delay || wStats.fireRate || 60;
  const finisherAt = smallShots * delay + (cfg.finisherDelay ?? delay);
  cycleBurstLocks[wStats.id] = now + finisherAt + Math.max(wStats.fireRate || 0, 80);
  for (let i = 0; i <= smallShots; i++) {
    const isFinisher = i === smallShots;
    const shotAt = isFinisher ? finisherAt : i * delay;
    setTimeout(() => {
      if (currentWeaponIdx !== burstIdx || currentWeapon.id !== weaponId || (activeSlot !== 'primary' && activeSlot !== 'secondary')) return;
      if (isDead || countdownActive || KILLCAM.active) return;
      forcedCycleShot = {
        weaponId: isFinisher ? (cfg.finisherWeaponId || weaponId) : weaponId,
        spreadMult: isFinisher ? (cfg.finisherSpreadMult ?? 0.35) : 1,
        bulletColor: isFinisher ? (cfg.finisherColor ?? 0xffffff) : null,
        bulletSize: isFinisher ? (cfg.finisherSize ?? 0.055) : null,
      };
      try { tryShoot(); }
      finally { forcedCycleShot = null; }
    }, shotAt);
  }
  return true;
}

let weaponMovementSpeed=0;
function weaponMovementState(w, motion) {
  const moving=motion || {
    grounded:isPlayerGrounded(), speed:weaponMovementSpeed,
    sprinting:Date.now()<(window._slideUntil||0),
  };
  if (!moving.grounded) return 'jumping';
  if (moving.speed < .15) return 'standing';
  const weight=w.weight ?? getDefaultWeaponWeight(w);
  const walkingSpeed=moving.walkingSpeed ?? SPEED*DEFAULT_MOVE_MULT*(1-weight)*(w.moveMult||1);
  return moving.sprinting || moving.speed > walkingSpeed*1.2 ? 'sprinting' : 'walking';
}
function movementWeaponSpread(w, motion) {
  return w.movementSpread ? Math.tan(w.movementSpread[weaponMovementState(w,motion)]*Math.PI/180) : w.spread;
}
const _movementSpreadRight=new THREE.Vector3(), _movementSpreadUp=new THREE.Vector3();
function applyMovementWeaponSpread(direction, spread, random=Math.random) {
  const cos=1-random()*(1-1/Math.sqrt(1+spread*spread)), sin=Math.sqrt(Math.max(0,1-cos*cos)), angle=random()*Math.PI*2;
  _movementSpreadRight.set(-direction.z,0,direction.x);
  if (_movementSpreadRight.lengthSq()<.000001) _movementSpreadRight.set(1,0,0);
  else _movementSpreadRight.normalize();
  _movementSpreadUp.crossVectors(_movementSpreadRight,direction).normalize();
  return direction.multiplyScalar(cos).addScaledVector(_movementSpreadRight,sin*Math.cos(angle))
    .addScaledVector(_movementSpreadUp,sin*Math.sin(angle)).normalize();
}

