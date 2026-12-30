// ── 🚁 Admin gunship: a helicopter with a GAU-19 under each wing, 999 rounds apiece ───────────────────────────────────
// Called from the admin panel on any map. It turns with your look (so the guns are always in front), WASD slides it
// about, Space / Ctrl climb and drop, hold fire for both guns (they take turns). The others in the match get
// 'heliState' and draw a helicopter round the pilot; the pilot's position is already on the wire.
const GUNSHIP = { ammo: 999, interval: 25, speed: 22, climb: 12, top: 45, eye: 1.4, rearmMs: 4000 };   // 25 ms between rounds = 20 a second per gun
let _gunshipShot = 0;
function buildGunshipMesh() {
  const g = new THREE.Group(); g.name = 'gunship';
  const body = new THREE.Group(); g.add(body);                   // everything the pilot sits inside (hidden from them)
  const box = (parent, color, w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z); parent.add(m); return m;
  };
  const olive = 0x46553a, dark = 0x20251f, steel = 0x5c646a, glass = 0x35586c;
  // Forward is -z, so the tail goes out along +z
  box(body, olive, 1.8, 1.3, 2.8, 0, 1.35, 0.2);                 // cabin
  box(body, olive, 1.4, 0.8, 1.0, 0, 1.1, -1.7);                 // nose
  box(body, glass, 1.3, 0.6, 0.9, 0, 1.7, -1.45).rotation.x = 0.45;
  for (const sx of [-0.92, 0.92]) box(body, glass, 0.04, 0.5, 1.2, sx, 1.65, -0.2);
  box(body, olive, 0.45, 0.5, 3.2, 0, 1.6, 3.1);                 // tail boom
  box(body, 0xd0a72e, 0.47, 0.52, 0.2, 0, 1.6, 3.9);
  box(body, olive, 0.12, 1.2, 0.6, 0, 2.1, 4.6);                 // fin
  box(body, olive, 1.5, 0.08, 0.45, 0, 1.7, 4.2);                // tailplane
  box(body, dark, 1.0, 0.35, 1.5, 0, 2.15, 0.3);                 // engines
  box(body, dark, 0.18, 0.45, 0.18, 0, 2.5, 0.2);                // mast
  for (const sx of [-0.85, 0.85]) {
    box(body, dark, 0.1, 0.1, 3.0, sx, 0.08, 0);                 // skids
    for (const sz of [-0.8, 0.9]) box(body, dark, 0.08, 0.65, 0.08, sx * 0.94, 0.42, sz);
  }
  const rotor = new THREE.Group(); rotor.position.set(0, 2.76, 0.2); g.add(rotor);
  box(rotor, dark, 7.4, 0.05, 0.3, 0, 0, 0); box(rotor, dark, 0.3, 0.05, 7.4, 0, 0, 0);
  const tailRotor = new THREE.Group(); tailRotor.position.set(0.14, 2.1, 4.65); g.add(tailRotor);
  box(tailRotor, dark, 0.05, 1.4, 0.14, 0, 0, 0); box(tailRotor, dark, 0.05, 0.14, 1.4, 0, 0, 0);
  const guns = [-1, 1].map(side => {
    box(g, olive, 0.9, 0.12, 0.6, side * 1.25, 0.95, -0.5);      // stub wing
    box(g, dark, 0.14, 0.3, 0.3, side * 1.55, 0.82, -0.55);      // pylon
    const pivot = new THREE.Group(); pivot.position.set(side * 1.55, 0.68, -0.65); g.add(pivot);
    box(pivot, steel, 0.3, 0.3, 0.75, 0, 0, 0);                  // GAU-19 receiver
    box(pivot, dark, 0.34, 0.1, 0.3, 0, 0.18, 0.1);
    box(pivot, 0x4d5a34, 0.26, 0.28, 0.42, side * 0.28, -0.04, 0.12);   // ammo can, outboard
    box(pivot, 0xd0a72e, 0.265, 0.06, 0.425, side * 0.28, 0.04, 0.12);
    const spin = new THREE.Group(); spin.position.z = -0.9; pivot.add(spin);
    for (let i = 0; i < 3; i++) {                                // its three barrels
      const a = i * Math.PI * 2 / 3;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.15, 8), new THREE.MeshLambertMaterial({ color: dark }));
      b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0); spin.add(b);
    }
    box(spin, steel, 0.22, 0.22, 0.07, 0, 0, -0.45); box(spin, steel, 0.22, 0.22, 0.07, 0, 0, 0.15);
    const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.09), new THREE.MeshBasicMaterial({ color: 0xffc24a }));
    flash.position.z = -1.62; flash.scale.z = 2.2; flash.visible = false; pivot.add(flash);
    const muzzle = new THREE.Object3D(); muzzle.position.z = -1.55; pivot.add(muzzle);
    return { pivot, spin, flash, muzzle, flashFor: 0 };
  });
  g.userData = { body, rotor, tailRotor, guns };
  return g;
}
function removeGunshipMesh(mesh) {
  scene.remove(mesh);
  mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
}
function gunshipHud(v) {
  let el = document.getElementById('gunship-hud');
  if (!v) { if (el) el.style.display = 'none'; return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'gunship-hud';
    el.style.cssText = 'position:fixed;bottom:130px;left:50%;transform:translateX(-50%);z-index:80;pointer-events:none;white-space:nowrap;'
      + 'color:#ffcc66;font-family:var(--w-face);font-size:18px;font-weight:bold;letter-spacing:2px;'
      + 'background:rgba(0,0,0,0.6);padding:6px 16px;border:2px solid #ffcc66;border-radius:6px;';
    document.body.appendChild(el);
  }
  const text = v.rearmAt ? 'REARMING…' : `L ${v.ammo[0]} · R ${v.ammo[1]}`;
  if (el._text !== text) { el._text = text; el.textContent = text; }
  el.style.display = 'block';
}
function callGunship() {
  if (!currentUser?.isAdmin) return;
  if (pilotedVehicle?.type === 'gunship') { exitVehicle(); return; }
  if (!gameStarted || isDead) { showAnnouncement('NO HELICOPTER', 'Get into a match first', '#ff8866', 1800); return; }
  exitVehicle();
  const mesh = buildGunshipMesh(); scene.add(mesh);
  mesh.userData.body.visible = false;
  pilotedVehicle = { type: 'gunship', mesh, x: camera.position.x, y: Math.max(0, camera.position.y - PLAYER_EYE_HEIGHT) + 2, z: camera.position.z,
    rotY: euler.y, hp: 1, maxHp: 1, pilotedBy: 'player', mapName: activeMapName,
    ammo: [GUNSHIP.ammo, GUNSHIP.ammo], gun: 0, acc: 0, trigger: false, rearmAt: 0, sentAt: 0 };
  shooting = false;
  showAnnouncement('ATTACK HELICOPTER', isTouchUI() ? 'Hold FIRE for both guns · stick to fly · JUMP up · CROUCH down · EXIT to leave'
    : 'Hold click for both guns · WASD fly · Space up · Ctrl down · F exit', '#ffcc66', 3200);
}
function dismissGunship(v) {
  v.trigger = false;
  removeGunshipMesh(v.mesh);
  gunshipHud(null);
  if (!inLobby) socket.emit('heliState', { on: false });
}
function fireGunshipRound(v) {
  let side = v.gun ^= 1;
  if (v.ammo[side] <= 0) side ^= 1;
  if (v.ammo[side] <= 0) { v.rearmAt = performance.now() + GUNSHIP.rearmMs; return; }
  if (!adminInfiniteAmmoActive()) v.ammo[side]--;
  const gun = v.mesh.userData.guns[side];
  const origin = gun.muzzle.getWorldPosition(new THREE.Vector3());
  // The two guns cross on whatever is under the crosshair, near or far
  const look = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  let reach = 40;
  const to = new THREE.Vector3();
  let best = Infinity;
  for (const m of Object.values(remoteMeshes)) {
    if (!m.visible) continue;
    to.copy(m.position); to.y += 1.1; to.sub(camera.position);
    const along = to.dot(look);
    if (along > 2 && along < best && to.lengthSq() - along * along < 2.25) best = along;
  }
  if (best < Infinity) reach = best;
  const dir = look.multiplyScalar(reach).add(camera.position).sub(origin).normalize();
  dir.x += (Math.random() - 0.5) * 0.012; dir.y += (Math.random() - 0.5) * 0.012; dir.z += (Math.random() - 0.5) * 0.012;
  dir.normalize();
  spawnLocalBullet(origin, dir, `local_${myId}_gunship_${Date.now()}_${_gunshipShot++}`, true, 180, 0xffaa22, 0.06, 'gau19');
  if (!inLobby) socket.emit('shoot', { x: origin.x, y: origin.y, z: origin.z, dx: dir.x, dy: dir.y, dz: dir.z, weapon: 'gau19' });
  if (_gunshipShot % 3 === 0) playWeaponSound('gau19');
  gun.flash.visible = true; gun.flash.rotation.z = Math.random() * 3; gun.flashFor = 0.035;
}
function updateGunship(v, dt) {
  if (isDead || !gameStarted || v.mapName !== activeMapName) { exitVehicle(); return; }
  const joy = a => (joyActive && Math.abs(a) > 0.15 ? a : 0);
  const clamp1 = x => Math.max(-1, Math.min(1, x));
  const fwd = clamp1((keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0) - joy(joyDir.y));
  const side = clamp1((keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0) + joy(joyDir.x));
  v.rotY = euler.y;
  const sin = Math.sin(v.rotY), cos = Math.cos(v.rotY);
  v.x += (-sin * fwd + cos * side) * GUNSHIP.speed * dt;
  v.z += (-cos * fwd - sin * side) * GUNSHIP.speed * dt;
  const bounds = MAP_BOUNDS[activeMapName];
  const hx = (bounds?.halfX || 60) - 1, hz = (bounds?.halfZ || 60) - 1;
  v.x = Math.max(-hx, Math.min(hx, v.x));
  v.z = Math.max(-hz, Math.min(hz, v.z));
  if (keys['Space'] || window._mobileUp) v.y += GUNSHIP.climb * dt;
  if (keys['ControlLeft'] || keys['ControlRight'] || keys['ShiftLeft'] || window._mobileCrouch) v.y -= GUNSHIP.climb * dt;
  const floor = Math.max(0, getGroundEyeY(v.x, v.z, v.y + GUNSHIP.eye) - PLAYER_EYE_HEIGHT);
  v.y = Math.max(floor, Math.min(GUNSHIP.top, v.y));
  v.mesh.position.set(v.x, v.y, v.z);
  v.mesh.rotation.y = v.rotY;
  camera.position.set(v.x, v.y + GUNSHIP.eye, v.z);
  const parts = v.mesh.userData;
  parts.rotor.rotation.y += 25 * dt;
  parts.tailRotor.rotation.x += 25 * dt;
  const pitch = Math.max(-0.9, Math.min(0.6, euler.x));
  for (const gun of parts.guns) {
    gun.pivot.rotation.x = pitch;
    if (v.trigger && !v.rearmAt) gun.spin.rotation.z += 30 * dt;
    if (gun.flashFor > 0 && (gun.flashFor -= dt) <= 0) gun.flash.visible = false;
  }
  v.mesh.updateMatrixWorld(true);
  const now = performance.now();
  if (v.rearmAt && now >= v.rearmAt) { v.rearmAt = 0; v.ammo = [GUNSHIP.ammo, GUNSHIP.ammo]; }
  if (v.trigger && !v.rearmAt) {
    v.acc += dt * 1000;
    for (let n = 0; n < 3 && v.acc >= GUNSHIP.interval && !v.rearmAt; n++) { v.acc -= GUNSHIP.interval; fireGunshipRound(v); }
    v.acc = Math.min(v.acc, GUNSHIP.interval * 2);
  } else v.acc = GUNSHIP.interval;
  gunshipHud(v);
  if (!inLobby && now - v.sentAt > 1500) { v.sentAt = now; socket.emit('heliState', { on: true }); }   // repeated, so late joiners see it too
}
function releaseGunshipTrigger() { if (pilotedVehicle?.type === 'gunship') pilotedVehicle.trigger = false; }
document.addEventListener('mouseup', e => { if (e.button === 0) releaseGunshipTrigger(); }, true);
for (const ev of ['touchend', 'touchcancel']) document.addEventListener(ev, e => { if (e.target?.id === 'btn-fire') releaseGunshipTrigger(); }, true);
window.addEventListener('blur', releaseGunshipTrigger);
// Other people's gunships
const remoteGunships = {};
function removeRemoteGunship(id) {
  if (!remoteGunships[id]) return;
  removeGunshipMesh(remoteGunships[id].mesh);
  delete remoteGunships[id];
}
socket.on('heliState', data => {
  if (!data?.id) return;
  if (!data.on) { removeRemoteGunship(data.id); return; }
  if (!remoteGunships[data.id]) { const mesh = buildGunshipMesh(); mesh.visible = false; scene.add(mesh); remoteGunships[data.id] = { mesh }; }
  remoteGunships[data.id].seen = performance.now();
});
function updateRemoteGunships(dt) {
  for (const id in remoteGunships) {
    const h = remoteGunships[id], body = remoteMeshes[id], p = players[id];
    if (!body || !p || p.dead || performance.now() - h.seen > 5000) { removeRemoteGunship(id); continue; }
    h.mesh.visible = body.visible;
    h.mesh.position.set(body.position.x, body.position.y + 1.6 - GUNSHIP.eye, body.position.z);
    h.mesh.rotation.y = p.rotY || 0;
    h.mesh.userData.rotor.rotation.y += 25 * dt;
    h.mesh.userData.tailRotor.rotation.x += 25 * dt;
    for (const gun of h.mesh.userData.guns) gun.pivot.rotation.x = Math.max(-0.9, Math.min(0.6, p.rotX || 0));
  }
}

let flashBlindUntil=0,flashBlindStarted=0,flashBlindClears=.4,flashBlindElement=null;      // (clears: the share of it in which you slowly see again)
// Caught by a flash: every other sound is cut (no gunfire, no footsteps) and only a ring is left. `peak` is before the volume setting.
// It hurt at 6300 Hz, so the pitch came down; 2000 Hz is Andy's pick, with the peak trimmed because the ear hears it louder than the old 1200.
// Don't push either one further up: this goes into real ears.
const FLASH_RING = { hz: [2000], peak: 0.055, muffleDb: -30, duck: 0,       // duck 0 = the rest of the game is silent
  backAt: 0.8, backMs: 3500 };   // sound starts creeping back 80% of the way through the blind, and is only normal again 3.5 s after it ends
let flashRing = null;
function stopFlashDeafen(){
  const ring = flashRing; if (!ring) return; flashRing = null;
  try {
    const t = ring.ctx.currentTime;
    for (const [param, rest] of ring.params) { param.cancelScheduledValues(t); param.setTargetAtTime(rest, t, 0.03); }
    ring.gain.gain.cancelScheduledValues(t); ring.gain.gain.setTargetAtTime(0, t, 0.02);
    ring.tones.forEach(o => o.stop(t + 0.15));
  } catch (e) {}
}
function flashDeafen(ms){
  const ctx = getAudioCtx(), deaf = ctx && ctx.__deaf; if (!deaf) return;
  stopFlashDeafen();
  try {
    const t = ctx.currentTime, hold = t + ms * 0.0006, end = t + ms * 0.001, level = masterVolume() * FLASH_RING.peak;
    const gain = ctx.createGain(); gain.connect(deaf.out);                        // past the muffle, so only the ring stays sharp
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(level, t + 0.08);
    gain.gain.setValueAtTime(level, hold); gain.gain.linearRampToValueAtTime(0, end);
    const tones = FLASH_RING.hz.map(hz => { const o = ctx.createOscillator(); o.frequency.value = hz; o.connect(gain); o.start(t); o.stop(end); return o; });
    const params = [[deaf.muffle.gain, 0, FLASH_RING.muffleDb], [deaf.duck.gain, 1, FLASH_RING.duck]];
    const back = t + ms * 0.001 * FLASH_RING.backAt, heard = end + FLASH_RING.backMs * 0.001;
    for (const [param, rest, low] of params) {
      param.cancelScheduledValues(t); param.setValueAtTime(rest, t + 0.12);       // the bang itself is heard in full
      param.linearRampToValueAtTime(low, t + 0.2); param.setValueAtTime(low, back);
      param.linearRampToValueAtTime(low + (rest - low) * 0.15, (back + heard) / 2);   // very faint for the first half of the way back
      param.linearRampToValueAtTime(rest, heard);
    }
    flashRing = { ctx, gain, tones, params };
  } catch (e) {}
}
function hideFlashBlind(){
  flashBlindUntil=flashBlindStarted=0;
  if(flashBlindElement)flashBlindElement.style.display='none';
}
function clearFlashBlind(){      // everything at once: death, lobby, a new round
  stopFlashDeafen();
  hideFlashBlind();
}
const FLASH_STARE={facing:.8,range:60};   // looking right at it (within about 37°), in plain sight: the full flash, even past its normal reach
function flashbangExposure(pos,eye,forward,radius=28){
  const delta=pos.clone().sub(eye),distance=delta.length();
  const facing=distance>.01?forward.dot(delta.divideScalar(distance)):1;
  const staring=facing>FLASH_STARE.facing&&distance<FLASH_STARE.range;
  if(distance>=radius&&!staring)return 0;
  // Looked for from just above the can and from a bit higher, so one half sunk in a floor or a ledge still counts
  const seen=[.04,.35].some(lift=>{
    const start=pos.clone().add(new THREE.Vector3(0,lift,0)),direction=eye.clone().sub(start),length=direction.length();
    if(length<=.01)return true;
    const ray=new THREE.Ray(start,direction.divideScalar(length));
    return !wallColliders.some(box=>{const hit=ray.intersectBox(box,new THREE.Vector3());return hit&&hit.distanceTo(start)<length-.02;});
  });
  if(!seen)return 0;
  if(staring)return 1;
  return Math.max(.4,1-distance/radius*.7)*(facing>.2?1:facing>-.4?.8:.5);   // 28 m, a long blind even far away, and looking away still costs you
}
function updateFlashBlind(){
  const live=gameStarted&&!isDead&&!inLobby&&!KILLCAM.active&&!spectatorState&&!THEATER.active&&!window.PVP_BATTLE_SIM?.active;
  const now=Date.now();
  if(!live){clearFlashBlind();return;}
  if(now>=flashBlindUntil){hideFlashBlind();return;}      // the eyes are back; the ears take longer
  if(!flashBlindElement){
    flashBlindElement=document.createElement('div');flashBlindElement.id='flashbang-blind';
    flashBlindElement.style.cssText='position:fixed;inset:0;z-index:8900;pointer-events:none;background:#fff;';   // pure white over the whole HUD, still under the menus
    document.body.appendChild(flashBlindElement);
  }
  const duration=flashBlindUntil-flashBlindStarted,remaining=(flashBlindUntil-now)/duration;
  flashBlindElement.style.display='block';
  flashBlindElement.style.opacity=String(Math.min(1,remaining/flashBlindClears));   // solid white at first, then it clears
}
function detonateFlashbang(pos){
  const item=SUPPORT_ITEMS.find(s=>s.id==='flashbang_basic'),sim=window.PVP_BATTLE_SIM;
  spawnAbilityAOEFX(pos,.65,0xf5f4dd);
  playSoundEvent('flashbang',{position:pos,volume:.8,minGap:0});
  if(!sim?.active&&gameStarted&&!isDead&&!inLobby){
    const strength=flashbangExposure(pos,camera.position,camera.getWorldDirection(new THREE.Vector3()),item.stunRadius);
    if(strength>0){
      const now=Date.now(),end=now+item.blindDur*strength;
      if(end>flashBlindUntil){flashBlindStarted=now;flashBlindUntil=end;flashBlindClears=.4;flashDeafen(end-now);}
      updateFlashBlind();
    }
  }
  const now=sim?.active?sim.now:Date.now();
  for(const bot of gameBots){
    if(bot.dead)continue;
    const eye=new THREE.Vector3(bot.x,(bot.y||0)+1.4,bot.z),yaw=bot.rotY||0;
    const strength=flashbangExposure(pos,eye,new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),item.stunRadius);
    if(strength>0)bot._flashBlindUntil=Math.max(bot._flashBlindUntil||0,now+item.blindDur*strength);
  }
}
function spawnFlashbang(origin,direction,id,ownerId){
  const item=SUPPORT_ITEMS.find(s=>s.id==='flashbang_basic'),mesh=handcraftedSupport(item.id);
  mesh.scale.setScalar(2);mesh.rotation.set(0,0,0);mesh.position.copy(origin);scene.add(mesh);
  activeGrenades.push({mesh,id,ownerId,isOwn:ownerId===myId,isSupport:true,itemRef:item,
    velX:direction.x*item.bulletSpeed,velY:direction.y*item.bulletSpeed,velZ:direction.z*item.bulletSpeed,
    gravMult:1,explodeOnImpact:false,maxBounces:0,bounceCount:0,explodeAt:Date.now()+item.fuseMs});
}
function throwFlashbang(item){
  const origin=camera.position.clone().add(new THREE.Vector3(.12,-.18,-.30).applyQuaternion(camera.quaternion));
  const dir=new THREE.Vector3(0,.20,-1).applyQuaternion(camera.quaternion).normalize();
  spawnFlashbang(origin,dir,'flash_'+myId+'_'+Date.now(),myId);
  socket.emit('shoot',{x:origin.x,y:origin.y,z:origin.z,dx:dir.x,dy:dir.y,dz:dir.z,weapon:item.id});
  playSoundEvent('grenade_throw',{volume:.75,minGap:0});
}
let uavUntil = 0; // recon overlay timer
function activateUAV(item) {
  uavUntil = Date.now() + (item.uavDur || 10000);
  showAnnouncement('PREDATOR UAV', `${(item.uavDur || 10000)/1000}s · enemies revealed`, '#44ff66', 1800);
  // Create or show the overhead minimap-style overlay
  let mm = document.getElementById('uav-overlay');
  if (!mm) {
    mm = document.createElement('div');
    mm.id = 'uav-overlay';
    mm.style.cssText = 'position:fixed;top:80px;right:20px;width:200px;height:200px;'
      + 'border:2px solid #44ff66;background:rgba(0,40,20,0.7);z-index:9700;'
      + 'border-radius:8px;overflow:hidden;';
    document.body.appendChild(mm);
  }
  mm.style.display = 'block';
}
// 🌀 Phase Shift's see-through-cover: while the buff has `vision`, every enemy gets a cyan silhouette that draws over walls.
const _phaseGhosts = {};
function updatePhaseVision(dt) {
  const on = !!abilityBuff && abilityBuff.vision && Date.now() < abilityBuff.endTime && !isDead;
  if (!on) { for (const k of Object.keys(_phaseGhosts)) { scene.remove(_phaseGhosts[k]); delete _phaseGhosts[k]; } return; }
  const t = performance.now() / 1000, seen = new Set();
  for (const [pid, mesh] of Object.entries(remoteMeshes)) {
    if (!mesh || !mesh.visible || players[pid]?.dead || friendlyFireBlocked(pid, myId)) continue;
    seen.add(pid);
    let gh = _phaseGhosts[pid];
    if (!gh) {
      gh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.30, 1.75, 10), new THREE.MeshBasicMaterial({ color: 0x7af4ff, transparent: true, opacity: 0.3, depthTest: false, depthWrite: false }));
      gh.renderOrder = 999; gh.frustumCulled = false; scene.add(gh); _phaseGhosts[pid] = gh;
    }
    gh.position.set(mesh.position.x, mesh.position.y + 0.9, mesh.position.z);
    gh.material.opacity = 0.22 + 0.1 * Math.sin(t * 8 + pid.length);
  }
  for (const k of Object.keys(_phaseGhosts)) if (!seen.has(k)) { scene.remove(_phaseGhosts[k]); delete _phaseGhosts[k]; }
}
// ⏳ Chrono Pistol: where you were, and how healthy, every tenth of a second for the last few seconds.
const _rwHist = [];
function _rewindSample() {
  const now = Date.now();
  if (isDead || !gameStarted) { _rwHist.length = 0; return; }
  const last = _rwHist[_rwHist.length - 1];
  if (last && now - last.t < 100) return;
  _rwHist.push({ t: now, x: camera.position.x, y: camera.position.y, z: camera.position.z, hp: players[myId]?.hp ?? 100 });
  while (_rwHist.length && now - _rwHist[0].t > 3600) _rwHist.shift();
}
function doRewind(w, ab) {
  const now = Date.now(), want = now - (ab.rewindMs || 3000);
  let best = null;
  for (const s of _rwHist) if (!best || Math.abs(s.t - want) < Math.abs(best.t - want)) best = s;
  if (!best || now - best.t < 1200) { delete abilityCDs[w.id]; return false; }       // nothing to go back to yet: no cooldown spent
  spawnAbilityAOEFX(camera.position.clone().setY(Math.max(0.2, camera.position.y - 1.4)), 1.4, 0x7af4ff);   // where you left
  camera.position.set(best.x, best.y, best.z);
  slamState = null; playerYVel = 0; _extVel.x = 0; _extVel.z = 0; window._blastCarry = false; window._slideUntil = 0;
  resolveWallCollisions();
  const me = players[myId];
  const gain = me ? Math.max(0, Math.min(150, Math.round(best.hp - me.hp))) : 0;
  if (gain > 0) { socket.emit('healSelf', { amount: gain }); me.hp += gain; updateHealthHUD(me.hp); }
  spawnAbilityAOEFX(camera.position.clone().setY(Math.max(0.2, camera.position.y - 1.4)), 1.6, 0x7af4ff);   // where you arrive
  playSoundEvent('blink', { volume: 1.05 });
  flashScreen('rgba(122,244,255,0.22)', 280);
  _fovPunch = Math.max(_fovPunch, 6);
  _rwHist.length = 0;
  return true;
}
function updateUAV(dt) {
  const mm = document.getElementById('uav-overlay');
  if (!mm) return;
  if (Date.now() >= uavUntil) { mm.style.display = 'none'; return; }
  if (mm.style.display === 'none') return;
  // Render dots: player center, enemies red, allies green
  const scale = 3.5; // px per meter (200px / ~56m visible)
  let html = '<div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);'
    + 'width:8px;height:8px;background:#44ff66;border-radius:50%;"></div>';
  for (const bot of gameBots) {
    if (bot.dead) continue;
    const dx = (bot.x - camera.position.x) * scale + 100;
    const dz = (bot.z - camera.position.z) * scale + 100;
    if (dx < 0 || dx > 200 || dz < 0 || dz > 200) continue;
    const color = bot.team === 'enemy' ? '#ff4444' : '#44aaff';
    html += `<div style="position:absolute;left:${dx}px;top:${dz}px;width:6px;height:6px;background:${color};border-radius:50%;transform:translate(-50%,-50%);"></div>`;
  }
  mm.innerHTML = html;
}
// ☢️ The Tactical Nuke. It comes down where you are looking. Everybody in the match sees the ring (its kill zone: a wall of red light), hears the siren, reads the seconds and sees the bomb fall.
function dropTacNuke(item) {
  const { x, z } = groundAimedAt(...BIG_BOMBS[item.id].aim), delay = item.nukeDelay || 5000;
  warnTacNuke(x, z, delay, item.damage || 500, myId, item.id);
  if (!inLobby) socket.emit('tacNuke', { x, z, delay, weapon: item.id });
}
// The three that a whole match sees. size: so many times the Tactical Nuke. aim: how near and how far it can come down, and how far when you look at the sky. reach, speed: how far and how fast its shock wave runs; hurt: what that costs where it ends, and at the ring. look: what is seen, from (o.x, o.z) at `at`; ground: how high the land is.
// hot: what the white of its flash turns into. boom: its sound. self: it kills whoever set it off too. (Their numbers inside the ring stand with the items: nukeRadius, damage.)
const BIG_BOMBS = {
  tac_nuke: { size: 1, aim: [12, 90, 45], boom: 'nuke_boom', ring: 0xff2200, hot: [255, 167, 80], reach: 75, speed: 40, hurt: [20, 160], say: 'TACTICAL NUKE INBOUND', where: 'get out of the red ring',
    look: (o, ground, at) => { if (!PVP_BLAST.nuke(o.x, o.z, ground)) spawnMushroomCloud(at, 3.6); } },
  mega_nuke: { size: 10, aim: [150, 900, 500], boom: 'mega_boom', ring: 0xff2200, hot: [255, 167, 80], reach: 750, speed: 200, hurt: [20, 200], say: 'MEGA NUKE INBOUND', where: 'get out of the red ring',
    look: (o, ground, at) => { if (!PVP_BLAST.nuke(o.x, o.z, ground, { size: 10, slow: 2.2, speed: 200 })) spawnMushroomCloud(at, 36); } },
  antimatter_bomb: { size: 1.4, boom: 'antimatter_boom', ring: 0xa066ff, hot: [170, 130, 255], reach: 110, speed: 60, hurt: [25, 200], self: true, say: 'ANTIMATTER IS LOOSE', where: 'get out of the purple ring',
    look: (o, ground, at) => { if (!window.PVP_ANTIMATTER?.boom(o.x, o.z, ground)) BIG_BOMBS.tac_nuke.look(o, ground, at); } },
};
// `damage` is only given on the screen of whoever dropped it: that one deals the hits.
function warnTacNuke(x, z, delay, damage = 0, ownerId = myId, weapon = 'tac_nuke') {
  const kind = BIG_BOMBS[weapon], item = SUPPORT_ITEMS.find(s => s.id === weapon), radius = item?.nukeRadius || 25, large = Math.max(1, kind.size * .7);
  orbitalMarkers.push({ mesh: groundRing(x, z, radius - .9 * large, radius, .7, 3.6 * large, kind.ring), x, z, fireAt: Date.now() + delay, damage, radius, nuke: true, weapon, kind, name: item?.name, ownerId });
  PVP_BLAST.brace();
  showAnnouncement(kind.say, `${delay/1000}s · ${kind.where}`, '#' + kind.ring.toString(16).padStart(6, '0'), 2200);
  flashScreen(kind.self ? 'rgba(140,80,255,0.25)' : 'rgba(255,30,0,0.25)', 600);
}
const nukeSpares = o => o.ownerId === myId ? !o.kind?.self : friendlyFireBlocked(myId, o.ownerId);      // whoever dropped it (but see `self`), and their team
// The seconds that are left, big, until the last one is gone; under them RUN for whoever stands in the ring. The siren sounds with every other second, and the bomb takes the last one and a half to fall.
let _nukeSaid = '';
function nukeCountdown(now) {
  const next = orbitalMarkers.filter(o => o.nuke).sort((a, b) => a.fireAt - b.fireAt)[0];
  let box = document.getElementById('nuke-count');
  if (!next) { box?.remove(); _nukeSaid = ''; return; }
  const left = (next.fireAt - now) / 1000, n = Math.max(1, Math.ceil(left)), run = !nukeSpares(next) && !isDead && Math.hypot(camera.position.x - next.x, camera.position.z - next.z) <= next.radius, say = `${n}|${run}|${I18N.lang}`;
  if (!next.falls && (next.kind.self || left <= 1.5)) { next.falls = true; if (next.kind.self) window.PVP_ANTIMATTER?.collapse(next, left); else nukeFalls(next, left); }
  if (say === _nukeSaid) return;
  if (!box) { box = document.createElement('div'); box.id = 'nuke-count'; document.body.appendChild(box); }
  if (n + '' !== _nukeSaid.split('|')[0]) { if (n % 2) playSoundEvent('nuke_siren', { volume: 1, minGap: 400 }); box.classList.remove('beat'); void box.offsetWidth; box.classList.add('beat'); }
  _nukeSaid = say; box.classList.toggle('run', run);
  box.innerHTML = `<b>${n}</b><span>${I18N.t(!run ? next.name : next.kind.self ? 'RUN OUT OF THE PURPLE RING' : 'RUN OUT OF THE RED RING')}</span>`;
}
// Fins, a yellow band, a thin trail: a hundred metres a second, so it is seen for a moment only.
function nukeFalls(o, left) {
  const g = new THREE.Group(), y = eyeOnLand(o.x, o.z) - PLAYER_EYE_HEIGHT, from = Math.random() * 6.28, add = (geo, color, at = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); m.position.y = at; g.add(m); return m; };
  add(new THREE.CylinderGeometry(.75, .75, 2.4, 16), 0x4e5a44); add(new THREE.SphereGeometry(.75, 16, 10).scale(1, 1.35, 1), 0x3d4636, -1.2); add(new THREE.CylinderGeometry(.34, .75, 1.7, 16), 0x4e5a44, 2.05); add(new THREE.CylinderGeometry(.77, .77, .3, 16), 0xf0c020, -.5);
  for (let i = 0; i < 4; i++) { const fin = add(new THREE.BoxGeometry(1.1, 1.2, .07), 0x2d332a, 2.5); fin.rotation.y = i * Math.PI / 2; fin.position.x = Math.cos(i * Math.PI / 2) * .62; fin.position.z = -Math.sin(i * Math.PI / 2) * .62; }
  const { size } = o.kind, sky = 150 * Math.sqrt(size), wide = 26 * Math.sqrt(size); g.scale.setScalar(Math.max(1, size * .8)); g.name = 'nuke-bomb'; playSoundEvent('nuke_fall', { volume: 1, minGap: 400 });
  playFor(Math.max(50, left * 1000), p => {
    const high = 1 - p; g.position.set(o.x + Math.cos(from) * wide * high, y + 1.5 + sky * high, o.z + Math.sin(from) * wide * high); g.rotation.set(Math.sin(from) * .17, 0, -Math.cos(from) * .17);
    PVP_SPECKS.add('puff', { at: { x: g.position.x, y: g.position.y + 3.4 * g.scale.x, z: g.position.z }, size: .5 * g.scale.x, grow: 3, life: .8, color: 0xf4f1ea, alpha: .5 });
  }, g);
}
// The flash: once, as white as a screen can be; then it takes on colour and lets you see. (One, never a flicker. The screen effects setting turns it down, and so does a long way: weaker from a hundred metres on. hot: the colour it goes through on its way.)
function nukeFlash(far = 0, { hot, size } = BIG_BOMBS.tac_nuke) {
  const most = Math.min(1, gameplaySettingMult('screenFx')) * PVP_BLAST.seenFrom(far, size), white = size > 3 ? .7 : .3; if (!(most > 0)) return;
  document.getElementById('nuke-flash')?.remove(); const el = document.createElement('div'); el.id = 'nuke-flash'; document.body.appendChild(el);
  let t = 0; playFor(2100 + white * 1000, (p, secs, dt) => { t += dt; const cools = Math.min(1, Math.max(0, t - white) / 1.1); el.style.opacity = most * (t < white ? 1 : Math.max(0, 1 - (t - white) / 2) ** 4);      // (counted in pictures: a computer that has to think at that moment does not miss it)
    el.style.background = `rgb(${hot.map(c => Math.round(255 - (255 - c) * cools))})`; }).then(() => el.remove());
}
// Its shock wave (what it looks like: blast.js), out to kind.reach metres. Whoever it reaches is thrown back, the less the farther out; behind a wall or a hill it is a third of that. The side that dropped it is shaken, not hurt.
// Barrels go off, light vehicles are thrown over. Throwing is everybody's own screen's business; the hurt is dealt by whoever dropped it.
const nukeWaves = [];
// Inside its ring nobody is left, whatever is in the way: from the middle outwards, and so fast that it is over before the white is. (Fifty people in one picture would make the picture stand still.)
function nukeBurns(w, now) {
  if (w.burnt === w.radius) return;
  const out = w.burnt = Math.min(w.radius, 40 + 600 * (now - w.from) / 1000);
  window.PVP_VEHICLES?.blast(new THREE.Vector3(w.x, w.y, w.z), out, w.weapon, true);
  for (const [pid, mesh] of Object.entries(remoteMeshes)) {
    if (pid === myId || players[pid]?.dead || w.had.has('burnt ' + pid) || friendlyFireBlocked(pid, myId) || Math.hypot(mesh.position.x - w.x, mesh.position.z - w.z) > out) continue;
    w.had.add('burnt ' + pid);
    const chest = mesh.position.clone(), dummy = TRAINING_DUMMIES.find(d => d.id === pid); chest.y += 1;
    if (dummy) handleDummyHit(dummy, mesh, { weaponId: w.weapon, damage: w.damage }, chest);
    else emitHit(pid, `nuke_${myId}_${w.from}_${pid}`, w.weapon, chest);
  }
}
function nukeWave(now) {
  for (let i = nukeWaves.length - 1; i >= 0; i--) {
    const w = nukeWaves[i], { size, reach, speed, hurt: [least, most] } = w.kind, r = PVP_BLAST.front((now - w.from) / 1000, speed);
    if (r > reach + 65 || w.epoch !== matchEpoch || inLobby) { nukeWaves.splice(i, 1); continue; }
    // null: it is not there yet, or has been. Otherwise how hard it is there: 1 at the ring, 0 where it ends
    const meets = (who, x, y, z) => { const d = Math.hypot(x - w.x, y - w.y, z - w.z); if (d > r || w.had.has(who)) return null; w.had.add(who); return Math.max(0, Math.min(1, (reach - d) / (reach - w.radius))); };
    const shelter = (x, y, z) => openLine(w.x, w.y + 8 * size, w.z, x, y, z) ? 1 : .35, side = id => id === w.ownerId || friendlyFireBlocked(id, w.ownerId) ? .4 : 1, away = (x, z) => { const d = Math.hypot(x - w.x, z - w.z) || 1; return [(x - w.x) / d, (z - w.z) / d]; };
    const me = camera.position, mine = gameStarted ? meets(myId, me.x, me.y, me.z) : null;
    if (mine !== null) {
      const [dx, dz] = away(me.x, me.z), hard = mine * shelter(me.x, me.y, me.z) * side(myId);
      playSoundEvent('nuke_wave', { volume: .4 + .8 * mine, minGap: 0 }); _slamShakeT = .9; _slamShakeAmp = .003 + .011 * mine; _fovPunch = Math.max(_fovPunch, 9 * mine); PVP_BLAST.gale(dx, dz, .3 + mine);
      if (hard > 0 && !isDead && !pilotedVehicle) {
        _extVel.x += dx * (3 + 30 * hard); _extVel.z += dz * (3 + 30 * hard); window._blastCarry = true; window._blastCarryGround = 0;
        const up = 1.5 + 10.5 * hard; if (slamState) slamState.vel = Math.max(slamState.vel || 0, up); else slamState = { vel: up, type: 'jump' };
      }
    }
    for (const bot of gameBots) {
      if (bot.dead || bot._driving) continue;
      const k = meets('throw ' + bot.id, bot.x, bot.y || 0, bot.z); if (!k) continue;
      const [dx, dz] = away(bot.x, bot.z), hard = k * shelter(bot.x, (bot.y || 0) + 1, bot.z) * side(bot.id);
      bot.kbVX = dx * (6 + 44 * hard); bot.kbVZ = dz * (6 + 44 * hard); bot.yVel = Math.max(bot.yVel || 0, 2 + 11 * hard); if (side(bot.id) === 1) { bot._ringoutKiller = w.ownerId; bot._ringoutKillerUntil = now + 4500; }
    }
    window.PVP_VEHICLES?.wave(w, meets);
    if (!w.damage) continue;
    nukeBurns(w, now);
    const at = new THREE.Vector3(); let flung = false;
    for (const [pid, mesh] of Object.entries(remoteMeshes)) {
      if (pid === myId || players[pid]?.dead || resolveBot(pid)?._driving || friendlyFireBlocked(pid, myId)) continue;
      const k = meets('hurt ' + pid, mesh.position.x, mesh.position.y, mesh.position.z); if (!k) continue;
      at.copy(mesh.position); at.y += 1; const hurt = Math.round((least + (most - least) * k) * shelter(at.x, at.y, at.z)), dummy = TRAINING_DUMMIES.find(d => d.id === pid);
      if (!flung) { flung = true; window.PVP_RAGDOLL?.blast(new THREE.Vector3(w.x, w.y, w.z), reach * 1.5); }                       // (whoever dies of it flies)
      if (dummy) handleDummyHit(dummy, mesh, { weaponId: w.weapon, damage: hurt }, at.clone());
      else emitHit(pid, `nukewave_${myId}_${w.from}_${pid}`, w.weapon, at.clone(), false, { damageOverride: hurt });
    }
    for (const thing of mapDestructibles) {
      if (thing.mapName !== activeMapName || thing.hp <= 0 || !thing.structureKind && thing.type !== 'explosive_barrel') continue;
      if (thing.colliderRef) thing.colliderRef.getCenter(at); else at.copy(thing.mesh.position);
      const k = meets(thing, at.x, at.y, at.z);
      if (k) damageDestructible(thing, thing.structureKind ? 500 * k : 60, { ownerId: myId, weaponId: w.weapon });
    }
  }
}
// It goes off. Inside the ring: dead, whatever is in the way, also in a tank. Everyone farther out: the shock wave and half a flashbang (a nuke's: a dose of radiation too).
function detonateTacNuke(o) {
  const { weapon = 'tac_nuke', kind = BIG_BOMBS.tac_nuke } = o;
  const ground = (x, z) => eyeOnLand(x, z) - PLAYER_EYE_HEIGHT, at = new THREE.Vector3(o.x, ground(o.x, o.z) + .5, o.z), far = camera.position.distanceTo(at);
  kind.look(o, ground, at);
  window.PVP_TROWEL?.blast(new THREE.Vector3(o.x, 1, o.z), Math.max(60, o.radius || 0));
  window.PVP_RAGDOLL?.blast(at, o.radius * 2.4);                       // (before the hits: whoever dies now flies)
  const epoch = matchEpoch, heard = (wait, what) => setTimeout(() => { if (epoch === matchEpoch) what(); }, wait + Math.min(500 * Math.sqrt(kind.size), far * 2.9));      // (sound takes its time. Also when this was the last kill of the match)
  for (const [wait, volume] of [[0, 2], [220, 1.5], [520, 1]]) heard(wait, () => playSoundEvent('explosion', { volume, minGap: 0 }));
  heard(0, () => { playSoundEvent(kind.boom, { volume: 1 }); _slamShakeT = 1.5 * Math.sqrt(Math.sqrt(kind.size)); _slamShakeAmp = .006 * Math.max(.25, 1 - far / 160 / kind.size); });
  nukeWaves.push({ x: o.x, y: at.y, z: o.z, from: Date.now(), radius: o.radius, ownerId: o.ownerId, damage: o.damage, weapon, kind, epoch, had: new Set() });
  const inside = at => Math.hypot(at.x - o.x, at.z - o.z) <= o.radius;
  const now = Date.now(), half = (SUPPORT_ITEMS.find(s => s.id === 'flashbang_basic')?.blindDur || 5000) / 2;
  if (!nukeSpares(o) && o.ownerId !== myId && !inside(camera.position) && gameStarted && !isDead && !inLobby) {
    if (now + half > flashBlindUntil) { flashBlindStarted = now; flashBlindUntil = now + half; flashBlindClears = .62; flashDeafen(half); }
    updateFlashBlind();
  }
  nukeFlash(far, kind);
  for (const bot of gameBots) {
    if (bot.dead || bot.id === o.ownerId || friendlyFireBlocked(bot.id, o.ownerId) || inside(bot)) continue;
    bot._flashBlindUntil = Math.max(bot._flashBlindUntil || 0, now + half);
  }
  if (kind.self && o.ownerId === myId && inside(camera.position) && !isDead) for (let i = 0; i < 2; i++) applyBotDamageToPlayer(weapon, null, 99999);      // (you too. Twice: the first one is for what you sit in)
  if (!o.damage) return;
  if (!kind.self) for (const [pid, mesh] of Object.entries(remoteMeshes)) {      // fallout. In a connected match the server hands it out; dummies and offline play are ours
    if (pid !== myId && !players[pid]?.dead && !friendlyFireBlocked(pid, myId) && !inside(mesh.position) && (!socket.connected || TRAINING_DUMMIES.some(d => d.id === pid))) applyLocalRadiation(pid);
  }
  nukeBurns(nukeWaves[nukeWaves.length - 1], now);
}

function activateNanoShield(item) {
  nanoShieldUntil = Date.now() + (item.shieldDur || 6000);
  showAnnouncement('NANO SHIELD', `+${item.healPerSec} HP/s · ${(item.shieldDur||6000)/1000}s`, '#66ddaa', 1400);
  flashScreen('rgba(102,221,170,0.2)', 320);
}
// ── Switchblade Gun: knife-mode melee swing ───────────────────────────────
function doSwitchbladeKnifeSwing() {
  // Range ≈ 2 m close-range melee. Hit nearest enemy in front.
  const RANGE = 2.2;
  const camPos = camera.position.clone();
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  let best = null, bestDot = -1;
  for (const [pid, mesh] of Object.entries(remoteMeshes)) {
    if (!mesh.visible) continue;
    if (players[pid]?.dead) continue;
    const toTarget = mesh.position.clone().setY(camPos.y).sub(camPos);
    const dist = toTarget.length();
    if (dist > RANGE) continue;
    toTarget.normalize();
    const d = fwd.dot(toTarget);
    if (d > 0.6 && d > bestDot) { bestDot = d; best = { pid, mesh, dist }; }
  }
  // Swing animation: nudge weapon model forward briefly
  const model = weaponModels[currentWeaponIdx];
  if (model) { model.position.z += 0.06; setTimeout(() => model.position.z -= 0.06, 110); }
  if (best) {
    const hitPos = best.mesh.position.clone().setY(1.0);
    emitHit(best.pid, `swkn_${myId}_${Date.now()}`, 'switchblade_gun', hitPos);
    spawnHitParticle(hitPos);
    // emitHit already calls switchbladeCharged = true via its hook
  } else {
    // Whiff: small particle in front
    spawnHitParticle(camPos.clone().addScaledVector(fwd, 1.5).setY(1.4));
  }
}

function updateSwitchbladeHUD() {
  let hud = document.getElementById('switchblade-hud');
  if (!hud) {
    hud = document.createElement('div');
    hud.id = 'switchblade-hud';
    hud.style.cssText = 'position:fixed;right:18px;top:50%;transform:translateY(-50%);z-index:80;' // under the overlays (#27)
      + 'background:rgba(0,0,0,0.6);border:2px solid #cc66ff;color:#fff;font-family:var(--w-face);'
      + 'padding:8px 14px;border-radius:6px;text-align:center;pointer-events:none;font-size:13px;';
    document.body.appendChild(hud);
  }
  const showIt = activeSlot === 'primary' && currentWeapon?.id === 'switchblade_gun';
  hud.style.display = showIt ? 'block' : 'none';
  if (!showIt) return;
  const state = switchbladeCharged ? 'CHARGED · 100 dmg'
              : switchbladeMode === 'knife' ? 'KNIFE · melee · 50 dmg'
              : 'PISTOL · ranged · 50 dmg';
  hud.innerHTML = `<div style="font-size:11px;opacity:0.7;letter-spacing:2px;">SWITCHBLADE</div>`
    + `<div style="font-size:16px;color:#cc66ff;font-weight:bold;margin:3px 0;">${state}</div>`
    + (!switchbladeCharged ? `<div style="font-size:10px;opacity:0.7;">[E] swap mode</div>` : '');
}

// How far above or below its middle a fire burns (as foesNear has it for the others).
const fireReach = radius => Math.max(2, radius * .6);
// ── Firework Launcher: burn-zone system ────────────────────────────────────
function spawnBurnZone(pos, radius, dps, durationMs, opts = {}) {
  const ringGeo = new THREE.RingGeometry(radius * 0.85, radius, 24);
  const ringMat = new THREE.MeshBasicMaterial({ color: opts.color || 0xff5522, side: THREE.DoubleSide, transparent: true, opacity: 0.55 });
  const floor = getGroundEyeY(pos.x, pos.z, pos.y + PLAYER_EYE_HEIGHT) - PLAYER_EYE_HEIGHT, y = floor > -1000 ? floor : pos.y;      // it lies on the floor it fell on, upstairs too
  // A wide fire burns where it can be seen from its middle: no flames behind a wall, and round a crate they stand on the ground. How much higher the floor is there; null: none.
  const lies = opts.star && ((dx, dz) => {
    const x = pos.x + dx, z = pos.z + dz, up = getGroundEyeY(x, z, y + PLAYER_EYE_HEIGHT + .6) - PLAYER_EYE_HEIGHT - y;
    return Math.abs(up) < fireReach(radius) && openLine(pos.x, y + .5, pos.z, x, y + up + .6, z) ? up : null;
  });
  const ring = opts.acid || !window.PVP_FLAMES ? new THREE.Mesh(ringGeo, ringMat) : window.PVP_FLAMES.ground(radius,opts.color,lies,opts.tint);
  if(!opts.acid){ringGeo.dispose();ringMat.dispose();}
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(pos.x, y + 0.04, pos.z);
  scene.add(ring);
  if (!opts.silent) playSoundEvent('fire_sizzle', { position: pos, volume: 0.85, minGap: 180 });
  burnZones.push({ x: pos.x, z: pos.z, radius, dps, until: Date.now() + durationMs, mesh: ring, lastTick: 0,
    tickMs: opts.tickMs || 1000, molotov: !!opts.molotov, igniteDur: opts.igniteDur || 0,
    acid: !!opts.acid, slowFloor: opts.slowFloor || 40, acidRate: opts.acidRate || 70, tickWeapon: opts.tickWeapon || null,
    hellfire:!!opts.hellfire,ownerId:opts.ownerId,theirs:!!opts.theirs,leaves:opts.leaves||null,y });      // leaves: the weapon whose burn goes on after somebody has touched these flames
  if (opts.star) {      // it burns over the flames and lights up the ground far around (the ground lies flat: its z is up)
    const star = flareStar(opts.color, 5.8), lit = flareGround();
    const free = (dx, dz) => { let d = 0; while (d < 1.8 && openLine(pos.x, y + 1.4, pos.z, pos.x + dx * (d + .3), y + 1.4, pos.z + dz * (d + .3))) d += .3; return d; };      // (a wall beside it would cut it in two: that much further away)
    star.position.set(free(1, 0) - free(-1, 0), free(0, -1) - free(0, 1), 1.4); lit.position.z = -1.36; lit.scale.setScalar(radius * 3.6); star.add(lit); ring.add(star); ring._star = star;
  }
  if(opts.hellfire){
    for(let i=0;i<10;i++){
      const angle=i*Math.PI/5,r=radius*(i%2?.7:.35);
      const flame=new THREE.Mesh(new THREE.ConeGeometry(.13,.65,5),new THREE.MeshBasicMaterial({color:i%2?0xff6b16:0xffba37,transparent:true,opacity:.75,depthWrite:false,blending:THREE.AdditiveBlending}));
      flame.rotation.x=Math.PI/2;flame.position.set(Math.cos(angle)*r,Math.sin(angle)*r,.30);ring.add(flame);
    }
  }
}
// The flare burns on where it lands, a star in the middle of the flames. (No light of its own: one more in the scene has every material made anew, and the
// screen stood still for a moment.) Mine burns whoever I may hurt, and me; another player's is only seen here, their own screen deals the burns.
function flareLands(b, at) {
  const w = WEAPONS.find(x => x.id === b.weaponId), f = w.fire || { radius: 2.4, dur: 10000, tickMs: 1000, damage: 5 };
  spawnBurnZone(at, f.radius, f.damage, f.dur, { color: w.bulletColor || 0xff5500, tickMs: f.tickMs, tickWeapon: w.burnOnHit?.as || w.id, leaves: w.burnOnHit ? w.id : null, ownerId: b.isOwn ? myId : null, theirs: !b.isOwn, star: true });
}
// 🔥 Lingering "on fire" status — Molotov sets this when you touch the flames; it
// keeps ticking after you leave (5/sec for ~10s). Player + per-bot timers.
// ── 👣 Hearing other people ────────────────────────────────────────────────────────────────────────────────
// Only your OWN footsteps were ever played, so the one sound that finds an opponent in a real shooter was missing and
// a 72 x 112 m duel map was a long silent walk (Andy: "one of the reasons I cannot find my opponents"). Every other
// body now steps out loud, and what you hear is what a person would:
//   · a step every 2.8 m walked (so a runner is quick and a creeper slow), at the speed it is actually moving;
//   · louder near, gone past ENEMY_STEPS.range, and from the side it is on (a stereo pan from where it is relative
//     to where you face), duller from behind you, and muffled and quieter through a wall;
//   · crouched is a third as loud, a slide makes no step, and a drop is heard as a thud when it lands;
//   · teammates are quiet company and not announced: only the other team (everyone, in a free-for-all) is heard.
// It is a setting (⚙ → ENEMY FOOTSTEPS) for anyone who finds it busy.
const ENEMY_STEPS = { range: 34, stride: 2.8, crouchStride: 3.6, minSpeed: 1.8, maxPerFrame: 4, base: 0.9 };
const _stepState = new Map();          // body id -> { x, z, acc, air }
const _stepFwd = new THREE.Vector3();
// How a step at (x, z) sounds from where the camera is: { gain, pan, lowpass }, or null if it is out of earshot.
function enemyStepSound(x, z, opts = {}) {
  const dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz);
  if (d > ENEMY_STEPS.range) return null;
  camera.getWorldDirection(_stepFwd);
  const fl = Math.hypot(_stepFwd.x, _stepFwd.z) || 1, fx = _stepFwd.x / fl, fz = _stepFwd.z / fl;
  const ux = d > 0.001 ? dx / d : 0, uz = d > 0.001 ? dz / d : 0;
  const right = ux * -fz + uz * fx;                       // +1 on your right, -1 on your left
  const ahead = ux * fx + uz * fz;                        // +1 straight ahead, -1 right behind you
  const occluded = opts.occluded === undefined ? !hasLineOfSight(camera.position.x, camera.position.z, x, z, 1.0) : opts.occluded;
  let gain = Math.pow(1 - d / ENEMY_STEPS.range, 1.4) * (occluded ? 0.5 : 1);
  if (d < 1.2) gain = Math.max(gain, 0.8);
  return { gain, pan: Math.max(-0.9, Math.min(0.9, right)), lowpass: occluded ? 650 : ahead < -0.25 ? 2600 : 9000, dist: d, occluded };
}
function playEnemyFootstep(x, y, z, snd, vol = 1, pitch = 1) { playStepSound(snd, vol, pitch); }
function updateEnemyFootsteps(dt) {
  if (!(dt > 0) || GAMEPLAY_SETTINGS.enemyFootsteps === false) return;
  if (inLobby || isDead || !gameStarted || SOCIAL_VIEW.mode) { _stepState.clear(); return; }
  const myTeam = localEntityTeam(myId);
  let played = 0;
  const live = new Set();
  for (const [id, mesh] of Object.entries(remoteMeshes)) {
    if (!mesh || id === myId) continue;
    live.add(id);
    const p = players[id];
    if (!p || p.dead || !mesh.visible) { _stepState.delete(id); continue; }
    const theirTeam = localEntityTeam(id);
    if (myTeam && theirTeam && myTeam === theirTeam) { _stepState.delete(id); continue; }
    const x = mesh.position.x, z = mesh.position.z;
    let st = _stepState.get(id);
    if (!st) { _stepState.set(id, { x, z, acc: 0, air: false }); continue; }
    const moved = Math.hypot(x - st.x, z - st.z);
    st.x = x; st.z = z;
    const rig = mesh._rig;
    const airborne = !!(rig && rig.jump > 0.35);
    const sliding = !!(rig && rig.slide > 0.4);
    const crouched = !!(rig && rig.ck > 0.5);
    // a landing: heard as a thud (once, a little louder than a step)
    if (st.air && !airborne && played < ENEMY_STEPS.maxPerFrame) {
      const snd = enemyStepSound(x, z);
      if (snd) { playEnemyFootstep(x, mesh.position.y, z, snd, 1.4, 0.72); played++; }
    }
    st.air = airborne;
    if (moved > 3 || airborne || sliding) { st.acc = 0; continue; }       // a respawn or a teleport; in the air; sliding
    if (moved / dt < ENEMY_STEPS.minSpeed) continue;                       // standing, or just shuffling
    st.acc += moved;
    const stride = crouched ? ENEMY_STEPS.crouchStride : ENEMY_STEPS.stride;
    if (st.acc >= stride) {
      st.acc -= stride;
      if (played >= ENEMY_STEPS.maxPerFrame) continue;
      const snd = enemyStepSound(x, z);
      if (!snd) continue;
      st.alt = !st.alt;
      playEnemyFootstep(x, mesh.position.y, z, snd, crouched ? 0.3 : 1, st.alt ? 1.0 : 1.15);
      played++;
    }
  }
  for (const id of _stepState.keys()) if (!live.has(id)) _stepState.delete(id);
}

// ── 🎭 SOUND DECEPTION ───────────────────────────────────────────────────────────────────────────────────────────────
// Press N (Settings -> Controls: "Sound bait") to throw a sound to a spot you are looking at (up to 40 m): holding a GUN it
// is a burst of your weapon's own gunfire from there, holding anything else it is a run of footsteps there. Whoever is
// against you hears it exactly as they would hear the real thing (the server hands it to your opponents, not your team);
// enemy bots that cannot see anybody go and look. It costs three baits a life and a five second wait, so it is a
// decision, not noise. Footsteps follow the "enemy footsteps" setting. Your own screen only says BAIT SET.
const BAIT = { maxCharges: 3, charges: 3, cooldownMs: 5000, readyAt: 0, range: 40, botRange: 55, botMs: 6000, active: [] };
function _baitPoint() {
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
  let p = null;
  try {
    const g = MAP_GROUPS[activeMapName];
    const hit = g ? new THREE.Raycaster(camera.position.clone(), dir, 0.5, BAIT.range).intersectObject(g, true)[0] : null;
    if (hit) p = hit.point.clone().addScaledVector(dir, -0.4);
  } catch (e) {}
  if (!p) p = camera.position.clone().addScaledVector(dir, Math.min(BAIT.range, 22));
  p.y = Math.max(0, Math.min(p.y, camera.position.y));
  return p;
}
function _baitKind() { return (activeSlot === 'primary' || activeSlot === 'secondary') ? 'shot' : 'steps'; }
// Your own bait: charges, cooldown, the throw, and the bots.
function useBait(now = performance.now()) {
  if (isDead || !gameStarted || inLobby || !match || match.over || countdownActive) return false;
  if (BAIT.charges <= 0) { showAnnouncement('NO BAIT LEFT', 'You get them back when you respawn', '#aaaaaa', 900); return false; }
  if (now < BAIT.readyAt) return false;
  const at = _baitPoint(), kind = _baitKind(), weapon = heldItemId() || 'ak20', ang = Math.random() * Math.PI * 2;
  BAIT.charges--; BAIT.readyAt = now + BAIT.cooldownMs;
  const data = { from: myId, kind, weapon, x: at.x, y: at.y, z: at.z, ang };
  try { socket.emit('soundBait', { kind, weapon, x: at.x, y: at.y, z: at.z, ang }); } catch (e) {}
  baitBots(localEntityTeam(myId), at.x, at.z);
  showAnnouncement('BAIT SET', (kind === 'shot' ? 'fake gunfire' : 'fake footsteps') + ' · ' + BAIT.charges + ' left', '#ffcc66', 900);
  return data;
}
// Something that sounds like a person is over there: opposing bots with nobody in sight go and look.
function baitBots(ownerTeam, x, z, now = Date.now()) {
  let n = 0;
  for (const bot of gameBots) {
    if (!bot || bot.dead || bot.zombie || bot.campaignActor) continue;
    if (match?.type !== 'ffa' && ownerTeam && bot.team === ownerTeam) continue;           // your own side is not fooled
    if (Math.hypot(bot.x - x, bot.z - z) > BAIT.botRange) continue;
    bot._bait = { x, z, until: now + BAIT.botMs }; n++;
  }
  return n;
}
// The sound itself, as the other side hears it: a timeline of events from `at` (ms): nine steps along a short walk, or a burst of the weapon's own shots.
function playBait(d, now = performance.now()) {
  if (!d || ![d.x, d.y, d.z].every(Number.isFinite)) return false;
  const ev = [];
  if (d.kind === 'shot') {
    const w = WEAPONS.find(x => x.id === d.weapon) || WEAPONS.find(x => x.id === 'ak20') || WEAPONS[0];
    const gap = Math.max(70, Math.min(420, Number(w.fireRate) || 110)), n = w.auto ? 7 : 4;
    for (let i = 0; i < n; i++) ev.push([i * gap * (w.auto ? 1 : 2.3) + (i % 2) * 18, () => { try { playWeaponSound(w.id, { baseWeapon: w, remote: true, position: new THREE.Vector3(d.x, d.y + 1.4, d.z), source: d.from || 'bait' }); } catch (e) {} }]);
  } else {
    if (GAMEPLAY_SETTINGS.enemyFootsteps === false) return false;
    const ang = Number.isFinite(d.ang) ? d.ang : 0, sx = Math.sin(ang), sz = Math.cos(ang);
    for (let i = 0; i < 9; i++) ev.push([i * 330, () => {
      const px = d.x + sx * 0.95 * i, pz = d.z + sz * 0.95 * i, snd = enemyStepSound(px, pz);
      if (snd) playEnemyFootstep(px, d.y, pz, snd, 1, i % 2 ? 1.15 : 1.0);
    }]);
  }
  BAIT.active.push({ t0: now, ev });
  return true;
}
function updateBait(now = performance.now()) {
  if (isDead) { BAIT.charges = BAIT.maxCharges; }
  for (let i = BAIT.active.length - 1; i >= 0; i--) {
    const b = BAIT.active[i];
    while (b.ev.length && now - b.t0 >= b.ev[0][0]) { const e = b.ev.shift(); try { e[1](); } catch (err) {} }
    if (!b.ev.length) BAIT.active.splice(i, 1);
  }
}
function onSoundBaitMsg(d) {
  if (!d || d.from === myId || isDead || !gameStarted || inLobby) return;
  playBait(d);
  baitBots(localEntityTeam(d.from), d.x, d.z);
}
// A bot with nobody in sight goes and looks at a sound it heard (and shoots at what is there): it never overrides a target it can see.
function getBotTarget(bot) {
  const t = botPerceivedTarget(bot), b = bot._bait;
  if (!b || bot.dead) return t;
  if (Date.now() >= b.until) { bot._bait = null; return t; }
  if (t && !t._phantom && t._sight?.visible) return t;
  const dt = t ? Math.hypot(t.x - bot.x, t.z - bot.z) : Infinity, db = Math.hypot(b.x - bot.x, b.z - bot.z);
  if (db < 3) { bot._bait = null; return t; }                                    // got there: nothing, and back to what it was doing
  return db < dt * 0.9 ? { x: b.x, z: b.z, isPlayer: false, bait: true, _phantom: true } : t;
}

// ── 🔥💧 Fire against water, and the flame jet ─────────────────────────────────────────────────────────────────
// Water puts fire out. Two things count as water: a water gun (the Foam Cannon, and any gun wearing a skin that
// squirts or sprinkles: water pistol, fire extinguisher, lawn sprinkler, soap, slush) and a smoke cloud. Each does
// three things: it extinguishes burn zones and ground flares it touches, it takes the fire off anyone burning in it
// (a bot's burn too), and it leaves YOU wet for a few seconds, which cannot catch fire and takes only a third of the
// heat of a burn zone. Spraying yourself down is a real defence against the Flamethrower and a Molotov.
//   And the other way round: the Flamethrower, fired at the ground under you, is a jet. Each round shoves you up a
// little, up to a cap, for as long as the fuel lasts (about two seconds of fire in the air; the ground refills it).
// It has to be the flames reaching the floor, so the steeper you aim the higher you can hover.
let playerWetUntil = 0;
function applyFlameAirImpulse(velocity,bot=null,sourceId=null) {
  if(bot){
    bot.kbVX=(bot.kbVX||0)+velocity.x;bot.kbVZ=(bot.kbVZ||0)+velocity.z;
    bot.yVel=THREE.MathUtils.clamp((bot.yVel||0)+velocity.y,-30,24);
    const speed=Math.hypot(bot.kbVX,bot.kbVZ);
    if(speed>42){bot.kbVX*=42/speed;bot.kbVZ*=42/speed;}
    if(sourceId){bot._ringoutKiller=sourceId;bot._ringoutKillerUntil=Date.now()+4500;}
    return;
  }
  _extVel.x+=velocity.x;_extVel.z+=velocity.z;
  const speed=Math.hypot(_extVel.x,_extVel.z);
  if(speed>42){_extVel.x*=42/speed;_extVel.z*=42/speed;}
  const rise=THREE.MathUtils.clamp((slamState?.vel??playerYVel??0)+velocity.y,-30,24);
  slamState={vel:rise,type:rise>0?'jump':'fall'};playerYVel=0;
  window._slideUntil=0;window._blastCarry=true;window._blastCarryGround=0;
  if(sourceId){window._lastAirBlastBy=sourceId;clearTimeout(window._lastAirBlastTimer);
    window._lastAirBlastTimer=setTimeout(()=>{window._lastAirBlastBy=null;},4500);}
}
function flameAirBlast(ab=WEAPONS.find(w=>w.id==='flamethrower').ability) {
  if(isDead||pilotedVehicle)return false;
  const forward=camera.getWorldDirection(new THREE.Vector3()).normalize(),origin=camera.position.clone();
  applyFlameAirImpulse(forward.clone().multiplyScalar(-ab.impulse));
  const targets=[];
  for(const [id,mesh] of Object.entries(remoteMeshes)){
    const p=players[id];
    if(id===myId||!p||p.dead||p.isDummy||!mesh.visible||friendlyFireBlocked(id,myId))continue;
    const center=mesh.position.clone().add(new THREE.Vector3(0,1,0)),to=center.clone().sub(origin),dist=to.length();
    if(dist<.05||dist>ab.range||to.divideScalar(dist).dot(forward)<ab.cone)continue;
    if(!hasLineOfSight(origin.x,origin.z,center.x,center.z,origin.y,center.y))continue;
    targets.push(id);
    if(!socket.connected||window.PVP_BATTLE_SIM?.active){const bot=resolveBot(id);
      if(bot)applyFlameAirImpulse(forward.clone().multiplyScalar(ab.push*(.4+.6*(1-dist/ab.range))),bot,myId);}
  }
  if(socket.connected&&!window.PVP_BATTLE_SIM?.active)socket.emit('flameAirBlast',{dx:forward.x,dy:forward.y,dz:forward.z,targets});
  window.PVP_FLAMES?.airBlast?.(origin,forward);
  _fovPunch=Math.max(_fovPunch,4);
  return true;
}
const FLAME_JET = { pitch: -0.5, reach: 4.6, perShot: 1.5, cap: 5.6, fuelMs: 2200, refill: 2.5 };
let _flameFuel = FLAME_JET.fuelMs, _flameFuelAt = 0;
const _jetDir = new THREE.Vector3();
function flameJetShot(now) {
  const dt = _flameFuelAt ? Math.min(250, now - _flameFuelAt) : 0;
  _flameFuelAt = now;
  if (isDead || pilotedVehicle) return false;
  if (isPlayerGrounded()) _flameFuel = Math.min(FLAME_JET.fuelMs, _flameFuel + dt * FLAME_JET.refill);
  camera.getWorldDirection(_jetDir);
  if (_jetDir.y > FLAME_JET.pitch) return false;              // not aimed down
  const h = camera.position.y - (getGroundEyeY() - PLAYER_EYE_HEIGHT);
  if (h / -_jetDir.y > FLAME_JET.reach) return false;         // the flames do not reach the floor from here
  if (_flameFuel <= 0) return false;
  if (slamState && slamState.type && slamState.type !== 'jump' && slamState.type !== 'fall') return false;   // a slam, a dash...
  const v0 = slamState ? slamState.vel : 0;
  if (v0 >= FLAME_JET.cap) return false;
  _flameFuel = Math.max(0, _flameFuel - Math.max(dt, 20));
  slamState = { vel: Math.min(FLAME_JET.cap, v0 + FLAME_JET.perShot), type: 'jump' };
  window._slideUntil = 0;
  return true;
}
const WATER_WEAPONS = new Set(['foam_cannon']);
function isWaterWeapon(weaponId) {
  if (WATER_WEAPONS.has(weaponId)) return true;
  let fx = null;
  try { fx = _skinFxFor(weaponId); } catch (e) {}
  return !!(fx && fx.sound && (fx.sound.kind === 'squirt' || fx.sound.kind === 'sprinkle'));
}
function dousePlayer(ms) {
  if(window.PVP_FLAMES?.douse(myId))socket.emit('flameDouse',{targetId:myId});
  const now = Date.now();
  const dot = _playerDot && DOT_FIRES.has(_playerDot.weaponId), burning = playerFireUntil > now || dot;
  playerFireUntil = 0;
  if (dot) _playerDot = null;
  playerWetUntil = Math.max(playerWetUntil, now + ms);
  if (burning) { try { flashAbilityName('FIRE PUT OUT'); } catch (e) {} }
}
function douseBot(bot) {
  if (!bot) return;
  if(window.PVP_FLAMES?.douse(bot.id))socket.emit('flameDouse',{targetId:bot.id});
  bot._fireUntil = 0;
  try { delete _dotTargets[bot.id]; } catch (e) {}
}
// Put out every burn zone (not acid: that is not fire) and ground flare within r of (x, z).
function extinguishAt(x, z, r) {
  let n = 0;
  for (let i = burnZones.length - 1; i >= 0; i--) {
    const bz = burnZones[i];
    if (bz.acid) continue;
    const d = Math.hypot(bz.x - x, bz.z - z);
    if (d < bz.radius + r) { scene.remove(bz.mesh); disposeBody(bz.mesh); burnZones.splice(i, 1); n++; }
  }
  if (n) playSoundEvent('fire_sizzle', { position: new THREE.Vector3(x, 0, z), volume: 0.9, pitch: 1.6, minGap: 120 });
  return n;
}
const _spray = new THREE.Vector3();
function waterSpray() {
  dousePlayer(3000);                                           // you are wet the moment you fire it
  camera.getWorldDirection(_spray);
  let t = 14;                                                  // the stream lands on the floor along your aim
  if (_spray.y < -0.05) t = Math.min(t, (camera.position.y - (getGroundEyeY() - PLAYER_EYE_HEIGHT)) / -_spray.y);
  extinguishAt(camera.position.x + _spray.x * t, camera.position.z + _spray.z * t, 2.4);
  const hl = Math.hypot(_spray.x, _spray.z) || 1;
  for (const bot of gameBots) {                                // and whoever is in the stream
    if (bot.dead) continue;
    const dx = bot.x - camera.position.x, dz = bot.z - camera.position.z, d = Math.hypot(dx, dz);
    if (d < 0.01 || d > 14) continue;
    if ((dx * _spray.x + dz * _spray.z) / (d * hl) > 0.93) douseBot(bot);
  }
}
// 🌫️ Standing in smoke blinds you.
// The cloud is 18 translucent spheres, and a sphere is only drawn from the OUTSIDE:
// the camera inside one is looking at back faces, which are culled, so each puff
// simply vanished as you walked into it and the middle of the cloud was the one
// place you could see perfectly. So the blindness is not left to the spheres. It is
// measured: how deep the eye is inside each puff, as it is drawn right now (its
// current size and its current opacity), combined across every puff it is inside.
// That is what lets a cloud still growing, or fading out, blind you only as much as
// it is actually there.
// This is a list of its own and not smokeClouds, because smokeClouds is dropped at
// 8.4 s for the fire-dousing and the smoke is still on screen until 10.4 s.
const smokeVolumes = [];      // { meshes: [{ mesh, mat, maxOp }] }, one per cloud, for as long as it is visible
let _smokeBlind = 0, _smokeBlindEl = null;
function smokeDensityAt(p) {
  let seen = 0;                                               // how much of the view the smoke has taken
  for (const v of smokeVolumes) for (const { mesh, mat, maxOp } of v.meshes) {
    const R = mesh.geometry.parameters.radius * mesh.scale.x;
    const d = mesh.position.distanceTo(p);
    if (d >= R) continue;
    const k = Math.min(1, (1 - d / R) / 0.3);                  // 0 at the surface, whole by 30% of the way in
    const c = (mat.opacity / maxOp) * k * k * (3 - 2 * k);     // a soft edge instead of a wall
    seen = 1 - (1 - seen) * (1 - c);                           // two puffs hide more than one
  }
  return seen;
}
function _smokeBlindOverlay() {
  if (_smokeBlindEl) return _smokeBlindEl;
  const el = document.createElement('div');
  el.id = 'smoke-blind';
  el.style.cssText = 'position:fixed;inset:0;pointer-events:none;background:#b0b0b0;opacity:0;display:none';   // the puffs' own grey
  // No z-index on purpose. A fixed element with none paints in document order, so
  // directly before #hud it is over the canvas and under every piece of the HUD:
  // the smoke takes the world, not your health and ammo.
  const hud = document.getElementById('hud');
  if (hud && hud.parentNode) hud.parentNode.insertBefore(el, hud); else document.body.appendChild(el);
  return (_smokeBlindEl = el);
}
function updateSmokeBlind(dt) {
  // Only the live first-person view. A killcam, the theater, a spectator and the lobby are not
  // somewhere the player is standing in the cloud, and the finale has its own camera.
  const live = gameStarted && !inLobby && !isDead && !KILLCAM.active && !spectatorState && !THEATER.active;
  const target = live && smokeVolumes.length ? smokeDensityAt(camera.position) : 0;
  // Quick in, slower out: walking into it takes the view at once, walking out lets it clear.
  _smokeBlind += (target - _smokeBlind) * Math.min(1, dt * (target > _smokeBlind ? 14 : 3.5));
  if (target === 0 && _smokeBlind < 0.01) {
    _smokeBlind = 0;
    if (_smokeBlindEl && _smokeBlindEl.style.display !== 'none') _smokeBlindEl.style.display = 'none';
    return;
  }
  const el = _smokeBlindOverlay();
  if (el.style.display === 'none') el.style.display = 'block';
  el.style.opacity = String(_smokeBlind);
}
const smokeClouds = [];       // { x, z, r, until }: where smoke is right now (spawnSmokeCloud registers each one)
function updateSmokeDouse() {
  if (!smokeClouds.length) return;
  const now = Date.now();
  for (let i = smokeClouds.length - 1; i >= 0; i--) {
    const c = smokeClouds[i];
    if (now >= c.until) { smokeClouds.splice(i, 1); continue; }
    extinguishAt(c.x, c.z, c.r);
    if (!isDead && Math.hypot(camera.position.x - c.x, camera.position.z - c.z) < c.r) dousePlayer(2500);
    for (const bot of gameBots) if (!bot.dead && Math.hypot(bot.x - c.x, bot.z - c.z) < c.r) douseBot(bot);
  }
}
// Called once for every round the player fires.
function afterPlayerShot(weaponId, now) {
  if (weaponId === 'flamethrower') flameJetShot(now);
  if (isWaterWeapon(weaponId)) waterSpray();
}
let playerFireUntil = 0;
let _lastFireTick = 0;
let environmentDamageSeq = 0, environmentDamageAck = 0;
const pendingEnvironmentDamage = [];
function reportEnvironmentDamage(amount, source) {
  if (!(amount > 0) || !Number.isFinite(amount)) return;
  const seq = ++environmentDamageSeq;
  pendingEnvironmentDamage.push({ seq, amount });
  socket.emit('environmentDamage', { seq, amount, source: String(source || 'hazard').slice(0,64),
    matchId: currentRoom || players[myId]?.matchId });
}
function applyEnvironmentDamage(amount, source) {
  const me = players[myId];
  if (!me || !Number.isFinite(amount) || amount <= 0) return 0;
  const before = me.hp;
  me.hp = Math.max(0, before-amount);
  const lost = before-me.hp;
  if (lost > 0) { cancelMedkitHeal('interrupted by damage'); reportEnvironmentDamage(lost, source); }
  return lost;
}
function reconcileEnvironmentHealth(data, currentHp) {
  const ack = Number.isSafeInteger(data.environmentSeq) ? data.environmentSeq : environmentDamageAck;
  if (ack < environmentDamageAck) return currentHp;
  environmentDamageAck = ack;
  for (let i=pendingEnvironmentDamage.length-1;i>=0;i--) {
    if (pendingEnvironmentDamage[i].seq <= ack) pendingEnvironmentDamage.splice(i,1);
  }
  const pending = pendingEnvironmentDamage.reduce((sum,x) => sum+x.amount,0);
  const hp = Math.max(0,data.hp-pending);
  return data.healthEvent === 'heal' ? hp : Math.min(currentHp,hp);
}
function damagePlayerDOT(amount, deathWeapon, by = null) {      // by: whose fire or poison it is
  const me = players[myId];
  if (!me || isDead || isShielded() || isRiotShieldBlocking() || match?.type === 'range') return;
  const share = modeRules().softer?.();      // (a boss on an easy level)
  applyEnvironmentDamage(share ? Math.max(1, Math.round(amount * share)) : amount, deathWeapon || 'firework_launcher');
  updateHealthHUD(me.hp);
  flashHitIndicator();
  if (me.hp <= 0 && !isDead) applyBotDamageToPlayer(deathWeapon || 'firework_launcher', by && by !== myId && !friendlyFireBlocked(myId, by) ? by : null);
}
const _burntBy = {};                               // by whose fire you were burnt last, and when
function updateBurnZones(dt) {
  const now = Date.now();
  updateSmokeDouse();
  let playerInMolotov = false;
  for (let i = burnZones.length - 1; i >= 0; i--) {
    const z = burnZones[i];
    if (!z) break;                                 // (the one before it ended the match, and every fire with it)
    if (now >= z.until) { scene.remove(z.mesh); z.mesh.traverse(_disposeFinisherObject);burnZones.splice(i, 1); continue; }
    z.mesh.material.opacity = 0.35 + 0.2 * Math.sin(now * 0.008);
    if (z.mesh._star) flareFlicker(z.mesh._star, now, Math.min(1, (z.until - now) / 600) * flareFar(z.mesh.position));
    if (z.mesh.userData.firePatch) window.PVP_FLAMES?.groundStep(z.mesh, now, Math.min(1, (z.until - now) / 600));
    if(z.hellfire){
      z.mesh.children.forEach((flame,i)=>{flame.scale.y=.75+Math.sin(now*.018+i*2.1)*.25;});
      if(z.ownerId===myId&&currentUser?.isAdmin&&now-z.lastTick>=200){
        z.lastTick=now;
        for(const [pid,mesh] of Object.entries(remoteMeshes)){
          if(!mesh.visible||players[pid]?.dead||friendlyFireBlocked(pid,myId)||Math.abs(mesh.position.y-z.y)>2)continue;
          if(Math.hypot(mesh.position.x-z.x,mesh.position.z-z.z)>z.radius)continue;
          const at=mesh.position.clone().setY(mesh.position.y+1);
          if(!hasLineOfSight(z.x,z.z,at.x,at.z,z.y+.4,at.y))continue;
          const dummy=TRAINING_DUMMIES.find(d=>d.id===pid);
          if(dummy)handleDummyHit(dummy,mesh,{damage:10},at);
          else {emitHit(pid,`hellfire_pool_${now}_${pid}`,'hellfire_pool',at,false,{damageOverride:10});applyDotOnHit('hellfire',pid);}
        }
      }
      continue;
    }
    const inside = (x, y, zz) => Math.hypot(x - z.x, zz - z.z) < z.radius && y > z.y - 1 && y < z.y + 2.2;      // (not the people a floor above it)
    const pInside = inside(camera.position.x, playerFeetY(), camera.position.z) && !(z.theirs && friendlyFireBlocked(myId, z.ownerId));
    if (z.molotov && pInside) playerInMolotov = true;
    // 🧪 Acid pool: continuously slow everyone standing in the goo (floored so it
    // slows but never freeze-kills; the frost system regens it once they leave).
    if (z.acid) {
      if (pInside) playerFrostSlow = Math.max(z.slowFloor, playerFrostSlow - dt * z.acidRate);
      for (const bot of gameBots) if (!bot.dead && bot.frostSlow != null && inside(bot.x, bot.y || 0, bot.z)) bot.frostSlow = Math.max(z.slowFloor, bot.frostSlow - dt * z.acidRate);
    }
    // Inside-the-pool damage tick (Molotov: every 200ms; thermite/firework/acid: 1s)
    if (now - z.lastTick < z.tickMs) continue;
    z.lastTick = now - z.lastTick < z.tickMs * 2 ? z.lastTick + z.tickMs : now;             // (from when it was due, not from this frame: as often as it says, at 60 frames and at 144)
    if (!z.acid) playSoundEvent('fire_sizzle', { position: new THREE.Vector3(z.x, z.y, z.z), remote: true, volume: 0.55, minGap: 260 });
    const tickWeapon = z.tickWeapon || (z.molotov ? 'molotov_burn' : 'firework_launcher');
    // (a wide one, as for everybody else: higher and lower as well, but not through a wall)
    const burnsMe = z.leaves ? Math.hypot(camera.position.x - z.x, camera.position.z - z.z) < z.radius && Math.abs(playerFeetY() - z.y) < fireReach(z.radius) && openLine(z.x, z.y + .5, z.z, camera.position.x, playerFeetY() + 1, camera.position.z) : pInside;
    if (burnsMe) {
      const wet = now < playerWetUntil && !z.acid;             // wet: a third of the heat, and nothing to catch
      const again = z.molotov && now - (_burntBy[z.ownerId] || 0) < z.tickMs * .9;            // (where one thrower's fires lie on top of each other it is one fire)
      if (z.molotov && !again) _burntBy[z.ownerId] = now;
      if (!z.theirs && !again) damagePlayerDOT(wet ? z.dps / 3 : z.dps, tickWeapon, z.ownerId);      // (whoever threw it deals the hits: theirs arrive as theirs)
      if (z.molotov && !wet) { playerFireUntil = now + (z.igniteDur || 10000); playerFireBy = z.ownerId; } // catch fire
      if (z.leaves && !z.theirs) applyDotToPlayer(z.leaves, z.ownerId);
    }
    if (z.theirs) continue;
    for (const foe of foesNear(z, z.radius, z.ownerId || myId)) {
      if (foe.id === myId) continue;
      strikeById(foe.id, tickWeapon, { damageOverride: z.dps, periodic: true });
      const bot = z.molotov && resolveBot(foe.id);
      if (bot) bot._fireUntil = now + (z.igniteDur || 10000);
      if (z.leaves) applyDotOnHit(z.leaves, foe.id);
    }
  }
  // 🔥 Lingering fire DOT — 5/sec while "on fire" and OUTSIDE the flames (so it
  // doesn't double-dip with the heavy inside tick).
  if (now - _lastFireTick >= 1000) {
    _lastFireTick = now;
    if (!playerInMolotov && playerFireUntil > now) damagePlayerDOT(5, 'molotov_fire', playerFireBy);
    for (const bot of gameBots) {
      if (bot.dead || !(bot._fireUntil > now) || burnZones.some(z => z.molotov && Math.hypot(bot.x - z.x, bot.z - z.z) < z.radius)) continue;
      strikeById(bot.id, 'molotov_fire', { periodic: true });
    }
  }
}

// 🔥 Damage over time from a hit, rather than from standing in a puddle. Burn
// does NOT stack: touching a target again refreshes its ten seconds instead of
// adding a second burn, so holding the trigger on one person is no better than
// tagging them once and moving on.
const _dotTargets = {};        // botId/pid -> { until, dps, weaponId, every, next }
const DOT_FIRES = new Set(['flame_burn', 'flare_burn']);      // (water puts these out; poison it does not)
let playerFireBy = null, _playerDot = null;         // the same, for you

function applyDotOnHit(weaponId, targetPid) {
  if(weaponId==='flamethrower')return;
  const w = WEAPONS.find(x => x.id === weaponId);
  const d = w && (w.burnOnHit || w.poisonOnHit);
  if (!d) return;
  // Refresh, never add. A longer burn already running is left alone.
  _dotTargets[targetPid] = dotOf(d, _dotTargets[targetPid], weaponId==='hellfire'?'hellfire_burn':w.burnOnHit ? 'flame_burn' : 'caustic_burn');
}
// `every`: the burn has a pace of its own, and begins once they are out: in the flames the flames count (the flare).
function dotOf(d, had, usual, by) {
  const now = Date.now(), as = d.as || usual;
  return { by, dps: d.dps, weaponId: as, every: d.every || 1000, next: had && !d.every ? had.next : now + (d.every || 1000), until: Math.max(now + d.dur, had && !d.every ? had.until : 0) };
}
function applyDotToPlayer(weaponId, by) {
  if(weaponId==='flamethrower')return;
  const w = WEAPONS.find(x => x.id === weaponId);
  const d = w && (w.burnOnHit || w.poisonOnHit);
  if (!d) return;
  if (w.burnOnHit && Date.now() < playerWetUntil) return;       // wet: fire does not take
  _playerDot = dotOf(d, _playerDot, w.burnOnHit ? 'flame_burn' : 'caustic_burn', by);
}
// Each on its own clock, the last time at its very end: 4 seconds once a second are four times.
function updateDots() {
  updateRadiation();
  const now = Date.now(), over = d => d.next > d.until + 1 || now > d.until + d.every;
  const due = d => { if (now < d.next) return false; d.next = Math.max(d.next, now - d.every) + d.every; return true; };
  for (const pid of Object.keys(_dotTargets)) {
    const d = _dotTargets[pid], mesh = remoteMeshes[pid];
    if (!d) continue;                              // (the hit before this one ended the match, and every fire with it)
    if (!mesh || over(d)) { delete _dotTargets[pid]; continue; }
    if (!due(d)) continue;
    const dummy = TRAINING_DUMMIES.find(t => t.id === pid);
    if (dummy) handleDummyHit(dummy, mesh, { weaponId: d.weaponId, damage: d.dps, periodic: true }, chestOf(mesh));
    else emitHit(pid, `dot_${myId}_${now}_${pid}`, d.weaponId, chestOf(mesh));
  }
  if (!_playerDot) return;
  if (over(_playerDot)) _playerDot = null;
  else if (due(_playerDot)) damagePlayerDOT(_playerDot.dps, _playerDot.weaponId, _playerDot.by);
}

const _radLocal=new Map(), _radVisual=new Map();
function showRadiation(id,stacks,duration=Infinity){
  const old=_radVisual.get(id);
  if(old){old.stacks=stacks;old.until=Date.now()+duration;return;}
  _radVisual.set(id,{stacks,until:Date.now()+duration,epoch:matchEpoch,fx:null});
}
function applyLocalRadiation(id){
  const prev=_radLocal.get(id);
  const state=window.PVP_RADIATION.expose(prev,Date.now());
  _radLocal.set(id,state);showRadiation(id,state.stacks);
}
// A new life or a new round starts clean: forget the dose (and the haze and the HUD line go with it).
function clearRadiation(id){
  if(id===undefined){_radLocal.clear();for(const v of _radVisual.values())v.until=0;return;}
  _radLocal.delete(id);const v=_radVisual.get(id);if(v)v.until=0;
}
socket.on('radiationExposure',d=>{
  if(!d||!Number.isInteger(d.stacks)||d.stacks<1||d.stacks>3)return;
  showRadiation(d.targetId,d.stacks);
});
function updateRadiation(){
  const now=Date.now();
  for(const [id,state] of _radLocal){
    const dummy=TRAINING_DUMMIES.find(d=>d.id===id);
    const bot=resolveBot(id), mesh=remoteMeshes[id];
    if(!mesh||(dummy?activeMapName!=='lobby13'||!dummy.infinite&&dummy.hp<=0:!bot||bot.dead||inLobby)){_radLocal.delete(id);continue;}
    const damage=window.PVP_RADIATION.tick(state,now);
    if(damage){
      if(dummy)handleDummyHit(dummy,mesh,{weaponId:'rad_pulse_dot',damage,periodic:true},mesh.position.clone());
      else emitHit(id,'rad_local_'+now+'_'+id,'rad_pulse_dot',mesh.position.clone(),false,{damageOverride:damage,periodic:true});
    }
    if(now>=state.until)_radLocal.delete(id);
  }
  for(const [id,state] of _radVisual){
    const mesh=remoteMeshes[id];
    const own=id===myId;
    const dummy=TRAINING_DUMMIES.find(d=>d.id===id);
    if(now>=state.until||state.epoch!==matchEpoch||players[id]?.dead||(own?isDead:!mesh?.visible)||(inLobby&&!dummy)){
      state.fx?.removeFromParent();
      if(state.fx)state.fx.traverse(_disposeFinisherObject);
      _radVisual.delete(id);continue;
    }
    if(!own&&!state.fx&&!window.PVP_BATTLE_SIM?.lowEffects){
      const fx=new THREE.Group();fx.name='radiation-haze';
      for(let i=0;i<6;i++){
        const m=new THREE.Mesh(new THREE.IcosahedronGeometry(.14,0),
          new THREE.MeshBasicMaterial({color:0x9ccc48,transparent:true,opacity:.045,depthWrite:false}));
        fx.add(m);
      }
      mesh.add(fx);state.fx=fx;
    }
    state.fx?.children.forEach((m,i)=>{
      const a=now*.0007+i*2.4, u=(now*.00023+i/6)%1;
      m.position.set(Math.cos(a)*.27,.5+u*.9,Math.sin(a)*.19);
      m.scale.set(.7,1.5,.7);m.material.opacity=(.022+state.stacks*.012)*Math.sin(u*Math.PI);
    });
  }
  let hud=document.getElementById('radiation-status');
  const mine=_radVisual.get(myId);
  if(mine&&!hud){hud=document.createElement('div');hud.id='radiation-status';
    hud.style.cssText='position:fixed;left:50%;bottom:128px;transform:translateX(-50%);color:#ccf882;font:600 13px var(--w-face);text-shadow:0 1px 3px #000;pointer-events:none;z-index:100';
    document.body.appendChild(hud);}
  if(hud){hud.hidden=!mine;if(mine)hud.textContent='RADIATION '+mine.stacks+'/3 · '+mine.stacks*window.PVP_RADIATION.dps+' HP/s';}
}

function triggerPaintExplosion(pos, b) {
  window.PVP_TROWEL?.blast(pos);
  const radius = b.paintRadius || 4;
  const color  = b.paintColor  || 0xff44ff;
  spawnAbilityAOEFX(pos.clone().setY(0.15), radius, color);
  spawnSplatBombFX(pos.clone().setY(0.15));
  flashScreen('rgba(255,68,255,0.22)', 320);
  if (!b.isOwn) return;
  for (const [pid, mesh] of Object.entries(remoteMeshes)) {
    const target = mesh.position.clone(); target.y += 1.0;
    if (pos.distanceTo(target) < radius) {
      const dummy = TRAINING_DUMMIES.find(d => d.id === pid);
      if (dummy) { handleDummyHit(dummy, mesh, { weaponId: b.weaponId }, target); spawnHitParticle(target); continue; }
      emitHit(pid, b.id + '_paint', b.weaponId, target);
      spawnHitParticle(target);
    }
  }
}

function spawnHitParticle(pos) {
  PVP_SPECKS.add('puff', { at: pos, size: 0.16, color: 0xffd98a, life: 0.14, grow: 2.2, glow: true });
  for (let i = 0; i < 11; i++) PVP_SPECKS.add('chip', { at: pos, size: 0.013, streak: 0.026, color: i % 3 ? 0xff5a1e : 0xffd98a, life: 0.2 + Math.random() * 0.12, hold: 0.4, glow: true,
    v: new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.7 + 0.15, Math.random() - 0.5).normalize().multiplyScalar(2.5 + Math.random() * 5), fall: 9 });
}

function _fallbackDeflectWorldPos() {
  const pos = camera.position.clone();
  const fwd = new THREE.Vector3(0, -0.10, -1).applyQuaternion(camera.quaternion).normalize();
  return pos.addScaledVector(fwd, 0.85);
}

function _bulletWorldPosById(bulletId) {
  if (!bulletId) return null;
  const b = localBullets.find(x => x.id === bulletId);
  return b ? b.mesh.position.clone() : null;
}

// The katana returns fire ONLY while its Deflect ability is on (E: a 1 s window, +0.1 s for every block, then 4 s to wait). Held and idle it is a blade and nothing more: a shot that finds you
// then is an ordinary hit. (It used to return everything the whole time it was in your hand.) While it IS on, the katana's return is the blunt one it always was: it sends back everything that is not an explosion, even a round that ignores defences.
function holdingReflectKatana() { return activeSlot === 'melee' && equippedMeleeItem()?.id === 'katana' && meleeAbilityBuff?.type === 'deflect' && Date.now() < meleeAbilityBuff.endTime; }
function reflectDamageToShooter(shooterId, weaponId, bulletId, damage) {
  const shooter = players[shooterId];
  if (!shooter || shooterId === myId || shooter.dead || friendlyFireBlocked(shooterId) || EXPLOSIVE_KINDS.has(projectileKind(weaponId))) return false;
  const mesh = remoteMeshes[shooterId];
  const point = mesh ? mesh.position.clone().add(new THREE.Vector3(0, (mesh._bodyScale || 1), 0))
    : new THREE.Vector3(shooter.x, (shooter.y || 1.65) - .48, shooter.z);
  emitHit(shooterId, `deflect_${myId}_${bulletId || Date.now()}`, weaponId, point, false, {damageOverride:damage??getClientWeaponDamage(weaponId),reflectedDamage:true,periodic:true});
  spawnHitParticle(point);
  return true;
}
function reflectBotShotAtPlayer(botId, weaponId, origin, damage) {
  const w = projectileWeaponSpec(weaponId);
  if (!w || isDead || inLobby || friendlyFireBlocked(myId, botId)) return;
  const direction = camera.position.clone().add(new THREE.Vector3(0,-.48,0)).sub(origin).normalize();
  // The return damage is resolved once, like PvP deflection. The native round
  // shows the ricochet; it must not deliver a second collision hit afterward.
  spawnLocalBullet(origin,direction,`deflect_${botId}_${Date.now()}`,false,w.bulletSpeed,w.bulletColor,w.bulletSize,w.id,{visualOnly:true,_arc:0,botId,botTeam:'enemy',bossOwner:botId});
  botHitsMe(botId,weaponId,false,false,damage??getClientWeaponDamage(weaponId));
}

// Every deflected hit buys the window a little more time (the katana: +0.1 s, up to +2 s), and a shotgun's pellets count once.
function _deflectExtend() {
  const b = meleeAbilityBuff, now = Date.now();
  if (!b || b.type !== 'deflect' || !(b.extendPer > 0) || !(b.extendLeft > 0) || now >= b.endTime) return false;
  if (now - (b._lastExt || 0) < 60) return false;
  b._lastExt = now; b.endTime += b.extendPer; b.extendLeft -= b.extendPer;
  return true;
}
// Where the shot came from, as one of eight directions round the screen (0 right, 1 upper right, 2 above ... 7 lower right).
function _deflectSector(at) {
  camera.updateMatrixWorld();
  const l = at.clone().applyMatrix4(camera.matrixWorldInverse);
  return ((Math.round(Math.atan2(l.y, l.x) / (Math.PI / 4)) % 8) + 8) % 8;
}
// The blade meets the shot from its own side: eight guards, each [x, y, z, pitch, yaw, roll] from the camera (instead of one guard and a random flick).
const DEFLECT_POSES = [
  [ 0.20, -0.04, -0.32, -0.20, -0.55,  1.25],   // from the right: the blade up, across the right side
  [ 0.16,  0.03, -0.30, -0.55, -0.30,  0.55],   // upper right: a high diagonal
  [ 0.02,  0.10, -0.30, -1.05,  0.00,  0.00],   // from above: the blade raised over the head
  [-0.10,  0.03, -0.30, -0.55,  0.35, -0.60],   // upper left
  [-0.18, -0.04, -0.32, -0.20,  0.60, -1.30],   // from the left
  [-0.12, -0.16, -0.30,  0.25,  0.30, -2.30],   // lower left: a low sweep
  [ 0.00, -0.22, -0.30,  0.55,  0.00,  1.57],   // from below: flat and low
  [ 0.12, -0.16, -0.30,  0.25, -0.30,  2.30],   // lower right
];
// The katana's block: a white-out flash, crossed slash flares along the blade, sparks thrown both ways, a camera knock.
function _katanaDeflectFx(at, sector, violet = false) {
  flashScreen(violet?'rgba(171,95,255,0.38)':'rgba(235,248,255,0.34)', 120);
  _fovPunch = Math.max(_fovPunch, 4.5);
  _slamShakeT = Math.max(_slamShakeT, 0.2); _slamShakeAmp = Math.max(_slamShakeAmp, 0.014);
  const ang = sector * Math.PI / 4 + Math.PI / 2;                                 // along the blade: across the way the shot came from
  const along = new THREE.Vector3(Math.cos(ang), Math.sin(ang), 0).applyQuaternion(camera.quaternion);
  for (const [len, wid, a, op] of [[1.7, 0.07, ang, 1], [0.7, 0.045, ang + Math.PI / 2, 0.8]]) {
    const mat = new THREE.MeshBasicMaterial({ color: violet?0xb477ff:0xe8f6ff, transparent: true, opacity: op, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(len, wid), mat);
    m.position.copy(at); m.quaternion.copy(camera.quaternion); m.rotateZ(a); m.renderOrder = 1003;
    playFor(190, t => { m.scale.set(1 + t * 0.9, 1 + (1 - t) * 1.5, 1); mat.opacity = op * (1 - t) * (1 - t); }, m);
  }
  for (let i = 0; i < 18; i++) {
    const sp = (i % 2 ? 1 : -1) * (3 + Math.random() * 8);
    _spawnFinisherSpark(at, violet?(i%3?0xc18bff:0xf4ddff):(i%3?0xffffff:0x9fe8ff), { size: 0.028 + Math.random() * 0.02, life: 240 + Math.random() * 260, opacity: 1,
      vel: along.clone().multiplyScalar(sp).add(new THREE.Vector3((Math.random() - 0.5) * 2, Math.random() * 2, (Math.random() - 0.5) * 2)) });
  }
  playSoundEvent('katana_deflect', { volume: 0.9, pitch: 0.95 + Math.random() * 0.3, minGap: 0 });
}
function triggerDeflectImpact(pos, opts = {}) {
  const at = (pos && [pos.x,pos.y,pos.z].every(Number.isFinite)) ? pos.clone() : _fallbackDeflectWorldPos();
  const katana = !opts.shield && activeSlot === 'melee' && equippedMeleeItem()?.id === 'katana';
  const violet=katana&&meleeModels[selectedMeleeIdx]?.userData.eventHorizonBlade;
  let sector = 0;
  if (!opts.shield) {
    _deflectExtend();
    const model=activeSlot==='melee'?meleeModels[selectedMeleeIdx]:null;
    sector = (pos && [pos.x,pos.y,pos.z].every(Number.isFinite)) ? _deflectSector(at) : Math.floor(Math.random() * 8);   // a shot with no known origin comes from anywhere
    const P = DEFLECT_POSES[sector], j = () => (Math.random() - 0.5) * 0.14;
    meleeDeflectKick=katana&&model?._fangDeflect?null:{
      from:model?[model.position.x,model.position.y,model.position.z,model.rotation.x,model.rotation.y,model.rotation.z]
        :[...MELEE_GUARD],
      target:[P[0] + j(), P[1] + j() * 0.5, P[2], P[3] + j(), P[4] + j(), P[5] + j()].map((v, i) => model?._guardPose ? v + model._guardPose[i] - MELEE_GUARD[i] : v),
      sector
    };
    meleeDeflectPulseAt = performance.now();
  }
  playSoundEvent(opts.shield ? 'parry_deflect' : 'deflect_ping', { volume: opts.shield ? 0.85 : 1.05, minGap: 18 });
  spawnHitParticle(at);
  if (katana) {
    _katanaDeflectFx(at, sector, violet);
    const tape=meleeModels[selectedMeleeIdx];
    tape?._fangDeflect?.();   // Tidal Fang: the blade flicks round and leaves a ribbon
    if(tape?._tapeDeflect){
      tape._tapeDeflect(at);
      const ctx=getAudioCtx();
      if(ctx)playTone(ctx,ctx.currentTime,.14,ctx.destination,1160,315,.12,'triangle');
    }
  }

  const lit = color => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.135, 0.16, 24), lit(violet ? 0x9753ff : opts.shield ? 0xaaccff : 0xf5fbff));
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), lit(violet ? 0xd4a4ff : opts.shield ? 0x99ddff : 0xffffff));
  const shape=new THREE.Shape();
  for(let i=0;i<16;i++){
    const angle=i*Math.PI/8,r=i%2?0.035:(i%4===0?0.27:0.15);
    if(i===0)shape.moveTo(Math.cos(angle)*r,Math.sin(angle)*r);
    else shape.lineTo(Math.cos(angle)*r,Math.sin(angle)*r);
  }
  shape.closePath();
  const flare = new THREE.Mesh(new THREE.ShapeGeometry(shape), spark.material.clone());
  [ring, spark, flare].forEach((m, i) => { m.position.copy(at); m.quaternion.copy(camera.quaternion); m.renderOrder = 1000 + i; });
  playFor(180, t => {
    ring.scale.setScalar(1 + t * (katana ? 5.4 : 2.6)); ring.rotation.z += 0.34; ring.material.opacity = 0.92 * (1 - t);
    spark.scale.setScalar(1 + t * 3.2); spark.material.opacity = 0.95 * (1 - t);
    flare.scale.setScalar(1 + t * (katana ? 3.2 : 1.4)); flare.material.opacity = (1 - t) ** 2;
  }, ring, spark, flare);
}

