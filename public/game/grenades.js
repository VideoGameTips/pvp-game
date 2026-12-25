// ── Grenade functions ──────────────────────────────────────────────────────
function makeWorldGrenadeMesh() {
  const g = new THREE.Group();
  const oliveMat = new THREE.MeshLambertMaterial({ color: 0x4a5a28 });
  const darkMat  = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), oliveMat);
  g.add(body);
  // Segmentation band
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.009, 4, 10), darkMat);
  band.rotation.x = Math.PI / 2; g.add(band);
  // Safety lever strip
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.004, 0.09), darkMat);
  lever.position.set(0, 0.042, 0); g.add(lever);
  // Fuse cap on top
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, 0.022, 6), darkMat);
  cap.position.y = 0.075; g.add(cap);
  return g;
}

function makeHackerWorldGrenade() {                                           // the Hacker Grenade in the air: a black ball in a green wire cage, a halo, a lamp on the fuse
  const kit = _hackKit(), g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), kit.black); body.add(new THREE.LineSegments(_hackLines(body.geometry), kit.edge)); g.add(body);
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0x2dff6a, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })));
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: 0x2dff6a })); lamp.position.y = 0.078; g.add(lamp); g._lamp = lamp;
  return g;
}

let _stopwatchWorldModel;
function spawnFrag(origin,dir,id,isOwn,skin,explodeAt,inHand=false) {
  const g = {id,isOwn,visualOnly:!isOwn,explodeAt,inHand,
    spider:skin==='frag_spider',stopwatch:skin==='frag_stopwatch',hack:skin==='frag_hacker',
    velX:dir.x*20,velY:dir.y*20,velZ:dir.z*20};
  if (explodeAt <= Date.now()) {
    g.mesh = {position:origin};
    explodeGrenade(g);
    return;
  }
  const drawn = havePack('skins');                                   // (not here yet: it flies as a plain grenade)
  if (g.stopwatch && drawn) {
    _stopwatchWorldModel ||= buildStopwatch();
    g.mesh=_stopwatchWorldModel.clone();
    g.mesh.rotation.set(0,0,0);g.mesh.scale.setScalar(1.4);
  } else if (g.spider) g.mesh=_spiderWorld();
  else if (skin==='frag_tactical_quack' && drawn) g.mesh=buildTacticalDuck(true);
  else g.mesh=g.hack?makeHackerWorldGrenade():makeWorldGrenadeMesh();
  if(window.PVP_BLACKOUT?.valid.has(skin))applyWeaponSkin(g.mesh,WEAPON_SKINS_BY_ID[skin]);
  g.mesh.position.copy(origin);scene.add(g.mesh);activeGrenades.push(g);
}
function primeFrag(now) {
  const wrap=wrapIdFor('frag');
  const skin = WEAPON_SKINS_BY_ID[wrap]?.blackout ? wrap : equippedSupportModelSkins.frag;
  const cook = fragCook = {
    idx:selectedSupportIdx, id:`gren_${myId}_${now}`, skin:skin && (WEAPON_SKINS_BY_ID[skin]?.blackout?wrapUnlocked(skin):ownsSkin(skin)) ? skin : undefined,
    explodeAt:now+GRENADE_FUSE, timer:null,
  };
  grenadeWindupModel = supportModels[selectedSupportIdx];
  grenadeWindupT = 0;
  const expire = () => {
    if (fragCook!==cook) return;
    const left = cook.explodeAt-Date.now();
    if (left>0) cook.timer = setTimeout(expire,left);
    else releaseFragCook();
  };
  cook.timer = setTimeout(expire,GRENADE_FUSE);
  updateFragFuseHUD(GRENADE_FUSE);
  playSoundEvent('mine_arm', { volume:0.65, minGap:0 });
}
function clearFragCook() {
  if (fragCook) clearTimeout(fragCook.timer);
  fragCook = null;
  updateFragFuseHUD();
}
function releaseFragCook(drop=false) {
  const cook = fragCook;
  if (!cook) return;
  clearFragCook();
  if (!gameStarted || isDead || match?.over || countdownActive) { resetFragWindup(); return; }
  const now = Date.now(), fuseMs = Math.max(0, cook.explodeAt-now);
  const inHand = fuseMs===0;
  if (drop || inHand) shooting = false;
  grenadeWindupT = .52;
  if (grenadeWindupModel?._heldItem) grenadeWindupModel._heldItem.visible = false;
  else if (grenadeWindupModel) grenadeWindupModel.visible = false;
  const origin = new THREE.Vector3();
  camera.getWorldPosition(origin);
  origin.add(new THREE.Vector3(0.12, -0.18, -0.30).applyQuaternion(camera.quaternion));
  const aimDir = drop || inHand ? new THREE.Vector3() : new THREE.Vector3(0,0.18,-1).applyQuaternion(camera.quaternion).normalize();
  if (!drop && !inHand) playSoundEvent('grenade_throw', { volume:0.85 });
  socket.emit('shoot', {
    x: origin.x, y: origin.y, z: origin.z,
    dx: aimDir.x, dy: aimDir.y, dz: aimDir.z,
    weapon:'frag', skin:cook.skin, fragFuseMs:fuseMs,
  });
  spawnFrag(origin,aimDir,cook.id,true,cook.skin,cook.explodeAt,inHand);
}

function sweepGrenadeContact(start, delta, radius) {
  const length=delta.length();
  if(length<1e-7)return null;
  const ray=new THREE.Ray(start,delta.clone().divideScalar(length)), hit=new THREE.Vector3(),end=start.clone().add(delta);
  let best=null;
  for(const collider of wallColliders){
    if(Math.min(start.x,end.x)-radius>collider.max.x || Math.max(start.x,end.x)+radius<collider.min.x ||
       Math.min(start.y,end.y)-radius>collider.max.y || Math.max(start.y,end.y)+radius<collider.min.y ||
       Math.min(start.z,end.z)-radius>collider.max.z || Math.max(start.z,end.z)+radius<collider.min.z)continue;
    const box=collider.clone().expandByScalar(radius);
    if(box.containsPoint(start)){
      const faces=[['x',box.min.x,-1],['x',box.max.x,1],['y',box.min.y,-1],['y',box.max.y,1],['z',box.min.z,-1],['z',box.max.z,1]];
      faces.sort((a,b)=>Math.abs(start[a[0]]-a[1])-Math.abs(start[b[0]]-b[1]));
      const [axis,edge,sign]=faces[0],normal=new THREE.Vector3();normal[axis]=sign;
      if(delta.dot(normal)>=0)continue;
      const point=start.clone();point[axis]=edge;
      best={t:0,point,normal};break;
    }
    if(!ray.intersectBox(box,hit))continue;
    const t=start.distanceTo(hit)/length;
    if(t<=1 && (!best || t<best.t))best={t,point:hit.clone(),normal:boxFaceNormal(box,hit)};
  }
  if(delta.y<0 && start.y>=radius){
    const t=(radius-start.y)/delta.y;
    if(t>=0 && t<=1 && (!best || t<best.t)){
      const point=start.clone().addScaledVector(delta,t);
      if(floorExistsAt(point.x,point.z))best={t,point,normal:new THREE.Vector3(0,1,0)};
    }
  }
  const hill=terrainContact(start,end,radius);
  if(hill && (!best || hill.t<best.t))best=hill;
  return best;
}
const burstsNow = g => g.maxBounces ? g.bounceCount > g.maxBounces : g.explodeOnImpact;
function moveGrenadeWithCollision(g, dt) {
  const radius=Math.max(.06,Math.min(.35,g.itemRef?.bulletSize || .10));
  let remaining=Math.min(dt,.1);
  const T=MAP_TERRAIN[activeMapName];
  if(T){ const x=g.mesh.position.x,z=g.mesh.position.z,floor=T(x,z)+radius;
    if(floor>radius+.02 && g.mesh.position.y<floor){                        // a grenade on a hillside: it bounces off the slope and rolls
      g.mesh.position.y=floor; g.bounceCount=(g.bounceCount || 0)+1;
      if(burstsNow(g))return true;
      const n=new THREE.Vector3(T(x-1,z)-T(x+1,z),2,T(x,z-1)-T(x,z+1)).normalize(),v=new THREE.Vector3(g.velX,g.velY,g.velZ),into=v.dot(n);
      if(into<0)v.addScaledVector(n,-1.38*into); v.multiplyScalar(.8); g.velX=v.x;g.velY=v.y;g.velZ=v.z;
    } }
  for(let step=0;step<5 && remaining>1e-6;step++){
    const velocity=new THREE.Vector3(g.velX,g.velY,g.velZ),delta=velocity.clone().multiplyScalar(remaining);
    const contact=sweepGrenadeContact(g.mesh.position,delta,radius);
    if(!contact){g.mesh.position.add(delta);return false;}
    g.mesh.position.copy(contact.point).addScaledVector(contact.normal,.002);
    g.bounceCount=(g.bounceCount || 0)+1;
    if(burstsNow(g))return true;
    const incoming=velocity.dot(contact.normal);
    if(incoming<0)velocity.addScaledVector(contact.normal,-1.38*incoming);
    // Lose tangential energy too, so a grenade comes to rest on roofs/ledges.
    const normalPart=contact.normal.clone().multiplyScalar(velocity.dot(contact.normal));
    velocity.sub(normalPart).multiplyScalar(.70).add(normalPart);
    if(contact.normal.y>.5 && Math.abs(velocity.y)<.6){velocity.y=0;if(velocity.length()<.35)velocity.set(0,0,0);}
    g.velX=velocity.x;g.velY=velocity.y;g.velZ=velocity.z;
    remaining*=1-contact.t;
    if(velocity.lengthSq()<1e-6)return !!(g.explodeOnImpact && g.maxBounces);      // (a duck that lies still has bounced enough)
  }
  return false;
}
function updateGrenades(dt) {
  dt=Math.min(dt,.1);
  const now = Date.now();
  for (let i = activeGrenades.length - 1; i >= 0; i--) {
    const g = activeGrenades[i];
    const bounced = g.bounceCount, sense = g.itemRef?.proximityRadius, was = sense && g.mesh.position.clone();
    const grav = GRENADE_GRAVITY * (g.gravMult ?? 1);
    const flightDt = !g.isSupport && g.explodeAt ? Math.max(0, Math.min(dt, dt+(g.explodeAt-now)/1000)) : dt;
    // Gravity
    g.velY -= grav * flightDt;
    if (moveGrenadeWithCollision(g,flightDt)) {
      explodeSupport(g);scene.remove(g.mesh);activeGrenades.splice(i,1);continue;
    }
    if(g.mesh.position.y < -100){scene.remove(g.mesh);activeGrenades.splice(i,1);continue;}
    // A Moon Mine goes off beside somebody; a rubber duck when it lands beside one (else it bounces on).
    const p = g.mesh.position, near = sense || (g.maxBounces && g.bounceCount > bounced ? 2.2 : 0);
    const beside = at => foesNear({ x: at.x, y: at.y - 1, z: at.z }, near, g.ownerId || myId, { eye: 1 }).some(f => !players[f.id]?.isDummy);
    const half = was && was.distanceTo(p) > near ? was.lerp(p, .5) : null;      // (a fast one: nobody it passed between two frames is missed)
    if (near && (half && beside(half) && p.copy(half) || beside(p))) {
      explodeSupport(g);scene.remove(g.mesh);activeGrenades.splice(i,1);continue;
    }

    if (g.hack) {                                                           // the Hacker Grenade: a trail of 1s and 0s, and a lamp that blinks
      if (now - (g._trailAt || 0) > 45) { g._trailAt = now; _hackDigits(g.mesh.position, 1, 0.5, 0.2, 520, 0.15); }
      if (g.mesh._lamp) g.mesh._lamp.material.color.setHex(Math.floor(now / 110) % 2 ? 0xd4ffe0 : 0x14a043);
    }
    // Tumble spin (the Spider Mine keeps its own: it stops tumbling when it lands and plants its feet)
    if (g.spider) _spiderGrenadeTick(g, dt, now);
    else {
      g.mesh.rotation.x += dt * 5;
      g.mesh.rotation.z += dt * 3;
    }

    if (g.eclipse) _eclipseGrenadeTick(g, dt, now);
    // Fuse blink (frag and moon_mine)
    if (g.explodeAt) {
      const timeLeft = g.explodeAt - now;
      if (timeLeft < 1200 && !g.isSupport && !g.stopwatch && !g.spider) {
        // Only blink cap for frag (which has structured children)
        const blink = Math.floor(timeLeft / 180) % 2 === 0;
        const cap = g.mesh.children[4];
        if (cap && cap.material) cap.material.color.setHex(blink ? 0xff2200 : 0x1a1a1a);
      }
      if (now >= g.explodeAt) {
        if (g.isSupport) explodeSupport(g);
        else explodeGrenade(g);
        scene.remove(g.mesh);
        activeGrenades.splice(i, 1);
      }
    }
  }
}

function damageStructuresInBlast(pos,weaponId,radius) {
  for(const d of mapDestructibles){
    if(!d.structureKind || d.mapName!==activeMapName || d.hp<=0)continue;
    const target=d.colliderRef.clampPoint(pos,new THREE.Vector3()),distance=pos.distanceTo(target);
    if(distance<=radius && mapBlastDamage(pos,target,d.colliderRef)){
      damageDestructible(d,getClientWeaponDamage(weaponId)*(1-distance/radius),{ownerId:myId,weaponId});
    }
  }
}
function explodeGrenade(g) {
  const pos = g.mesh.position.clone();
  if (g.spider) {                                                        // the Spider Mine: the legs spring outward; somebody else's is only drawn (its thrower's client does the damage)
    _spiderBurst(pos);
    if (g.visualOnly) { playSoundEvent('explosion', { position: pos, remote: true, volume: 1.1, minGap: 80 }); spawnExplosion(pos, null); return; }
  }
  if(g.visualOnly){
    playSoundEvent('explosion',{position:pos,remote:true,volume:1.1,minGap:80});
    if(g.stopwatch)spawnStopwatchBlast(pos);else spawnExplosion(pos,null);
    return;
  }
  spawnExplosion(pos, g.stopwatch ? {stopwatch:true} : g.hack ? BOOM_THEMES.hacker : null);
  if (g.hack) { skinHitFX('hack', pos, false); _hackDigits(pos, 34, 7.5, 4, 820, 0.32); }   // the Hacker Grenade bursts in green and throws code
  const RADIUS = 5.5;
  if (g.isOwn) {
    damageStructuresInBlast(pos,'frag',RADIUS);
    for (const [pid, mesh] of Object.entries(remoteMeshes)) {
      const target = mesh.position.clone(); target.y += 1.0;
      if (pos.distanceTo(target) < RADIUS && blastReaches(pos, mesh)) {
        // Route through emitHit so damage applies locally + shows numbers + handles death
        emitHit(pid, g.id + '_x', 'frag', target);
        spawnHitParticle(target);
      }
    }
    if (g.inHand) applyBotDamageToPlayer('frag',null,undefined,false,true);
    return;
  }
  // A locally simulated enemy grenade can hurt you.
  if (camera.position.distanceTo(pos.clone().setY(camera.position.y)) < RADIUS && hasLineOfSight(pos.x, pos.z, camera.position.x, camera.position.z, pos.y + 0.3, camera.position.y)) {
    applyBotDamageToPlayer('frag', g.ownerId || null);
  }
}

function spawnBottleBreak(pos) {            // green glass flung outward, falling and gone in under a second
  if (window.PVP_BATTLE_SIM?.lowEffects) return;
  const mat = new THREE.MeshBasicMaterial({ color: 0x7fd09a, transparent: true, opacity: 0.9 });
  const geo = new THREE.TetrahedronGeometry(0.06), group = new THREE.Group(), bits = [];
  for (let i = 0; i < 14; i++) {
    const bit = new THREE.Mesh(geo, mat), a = i * 2.39996, out = 1.2 + Math.random() * 2.2;
    bit.position.copy(pos); bit.scale.setScalar(0.5 + Math.random() * 0.8); group.add(bit);
    bits.push({ bit, vx: Math.cos(a) * out, vy: 1.2 + Math.random() * 2.4, vz: Math.sin(a) * out });
  }
  playFor(800, (age, t, step) => {
    for (const b of bits) {
      b.vy -= 12 * step;
      b.bit.position.x += b.vx * step; b.bit.position.z += b.vz * step;
      b.bit.position.y = Math.max(pos.y - 0.05, b.bit.position.y + b.vy * step);
      b.bit.rotation.x += step * 9; b.bit.rotation.y += step * 7;
    }
    mat.opacity = 0.9 * (1 - age * age);
  }, group);
}
function explodeSupport(g) {
  if (!g.isSupport) { explodeGrenade(g); return; }
  const item = g.itemRef;
  if (!item) return;
  const pos = g.mesh.position.clone();
  if(item.damage>0)window.PVP_TROWEL?.blast(pos);
  if(item.id==='flashbang_basic'){window.PVP_TROWEL?.blast(pos);detonateFlashbang(pos);return;}
  if(item.id==='rift_core'){
    const ground=getGroundEyeY(pos.x,pos.z,pos.y+PLAYER_EYE_HEIGHT)-PLAYER_EYE_HEIGHT;
    if(ground > -1000)openRift(pos.setY(ground),g.isOwn?myId:g.ownerId);
    return;
  }
  if(item.id==='hellfire_core'){
    const ground=getGroundEyeY(pos.x,pos.z,pos.y+PLAYER_EYE_HEIGHT)-PLAYER_EYE_HEIGHT;
    if(ground < -1000)return;
    pos.y=ground;
    spawnAbilityAOEFX(pos,3.2,0xff5a18);
    spawnBurnZone(pos,3.2,10,5000,{hellfire:true,ownerId:g.ownerId,tickMs:200});return;
  }
  if (item.blackHole) { if (!g.visualOnly) openBlackHole(pos, g.isOwn); return; }   // the seed does not explode: it opens (see BLACK HOLE SEED)
  if(g.isOwn && item.damage>0)damageStructuresInBlast(pos,item.id,item.explosionRadius || item.radius || 5.5);

  // 🪖 Admin stun grenade — flash + temporarily stop bot AI in radius
  if (item.id === 'stun_grenade') {
    spawnAbilityAOEFX(pos, item.stunRadius || 8, 0xffffff);
    if (camera.position.distanceTo(pos) < (item.stunRadius || 8) * 1.5) flashScreen('rgba(255,255,255,0.75)', 600);
    if (g.isOwn) for (const foe of foesNear(pos, item.stunRadius || 8)) {
      const bot = resolveBot(foe.id);
      if (bot) bot._stunUntil = Date.now() + (item.stunDur || 4000);
      strikeById(foe.id, 'stun_grenade');
    }
    return;
  }
  // 🔥 Thermite / Molotov — burning zone DOT (reuses firework burn-zone system)
  if (item.id === 'thermite' || item.id === 'molotov') {
    if (item.id === 'molotov') {
      // A bottle, not a bomb: the glass breaks and the fire spreads. No blast, no blast ball.
      spawnBottleBreak(pos);
      playSoundEvent('glass_shatter', { position: pos, volume: 0.9, minGap: 80 });
      playSoundEvent('fire_sizzle', { position: pos, volume: 1.0 });
      // Inside the flames: 10 dmg every 0.2s. Touch them → "on fire" 5/sec for 10s after leaving.
      spawnBurnZone(pos, item.burnRadius || 3.2, 10, item.burnDur || 5000, { tickMs: 200, molotov: true, igniteDur: 10000, ownerId: g.ownerId, theirs: g.visualOnly });
    } else {
      spawnAbilityAOEFX(pos, item.burnRadius || 3.5, 0xff6622);
      spawnBurnZone(pos, item.burnRadius || 3.5, item.burnDps || 8, item.burnDur || 12000, { tickWeapon: 'thermite', ownerId: g.ownerId, theirs: g.visualOnly });
    }
    return;
  }
  // 🧪 Acid Grenade — green goo pool: slows + light damage (reuses burn-zone + frost)
  if (item.id === 'acid_grenade') {
    spawnAbilityAOEFX(pos, item.burnRadius || 3.2, 0x88dd33);
    playSoundEvent('blackhole_collapse', { position: pos, volume: 0.7, minGap: 120 });
    spawnBurnZone(pos, item.burnRadius || 3.2, 6, item.burnDur || 6000,
      { color: 0x88dd33, acid: true, slowFloor: 40, acidRate: 70, tickWeapon: 'acid_pool', silent: true, ownerId: g.ownerId, theirs: g.visualOnly });
    return;
  }

  // Visual effect
  if (item.id === 'smoke') {
    spawnSmokeCloud(pos,g.blackout?0xad989e:undefined);
  } else {
    const color = item.randomBulletColor ? 0xffaa00 : (item.bulletColor || 0xff7700);
    spawnAbilityAOEFX(pos, getSupportRadius(item), color);
    if (item.id === 'black_hole_seed') playSoundEvent('blackhole_collapse', { position: pos, volume: 1.15 });
    else if (item.id === 'air_grenade') playSoundEvent('air_burst', { position: pos, volume: 1.15 });
    spawnExplosion(pos, g.eclipse ? BOOM_THEMES.eclipse : null);
    if (g.eclipse) _eclipseBurst(pos);
  }

  if (!item.damage) return;

  const radius = getSupportRadius(item);
  if (!g.isOwn) {
    if (camera.position.distanceTo(pos.clone().setY(camera.position.y)) < radius) {
      if (item.id === 'air_grenade') {
        slamState = { vel: item.launchVel || 14 };
        playSoundEvent('air_launch', { volume: 1.0, minGap: 90 });
        flashScreen('rgba(170,204,255,0.2)', 250);
      }
      if (!g.visualOnly) applyBotDamageToPlayer(item.id, g.ownerId || null);
    }
    return;
  }

  // Burst items: fire projectiles radially from explosion point
  if (item.burst && item.burst > 1) {
    const now2 = Date.now();
    for (let b = 0; b < item.burst; b++) {
      const d = new THREE.Vector3(
        (Math.random()-0.5)*2, (Math.random()-0.5)*0.6, (Math.random()-0.5)*2
      ).normalize();
      if (item.spread) {
        d.x += (Math.random()-0.5)*item.spread;
        d.z += (Math.random()-0.5)*item.spread;
        d.normalize();
      }
      const bcolor = item.randomBulletColor
        ? PAINTBALL_COLORS[Math.floor(Math.random()*PAINTBALL_COLORS.length)]
        : (item.bulletColor || 0xffffff);
      spawnLocalBullet(pos.clone(), d, `supp_b_${myId}_${now2}_${b}`, true, (item.bulletSpeed || 20) * 1.4, bcolor, item.bulletSize, item.id);
    }
    return;
  }

  // Damage players in radius (route through emitHit for client-side damage + UI)
  for (const [pid, mesh] of Object.entries(remoteMeshes)) {
    const target = mesh.position.clone(); target.y += 1.0;
    if (pos.distanceTo(target) < radius && blastReaches(pos, mesh)) {
      emitHit(pid, g.id + '_x', item.id, target);
      // Air Grenade: launch each hit bot upward
      if (item.id === 'air_grenade') {
        const bot = resolveBot(pid);
        if (bot) { bot.yVel = item.launchVel || 14; bot.y = bot.y || 0; }
        playSoundEvent('air_launch', { position: target, remote: true, volume: 0.9, minGap: 90 });
      }
      spawnHitParticle(target);
    }
  }
}

// ── 🕳️ BLACK HOLE SEED ──────────────────────────────────────────────────────────────────────────────────────────────────
// The seed used to burst into six purple bolts. Now it lands and a real singularity opens: it swells for under a second,
// pulls everything within eleven metres toward its middle -- gently at the rim, hard at the core -- for about two and a half more,
// then collapses on itself and goes off. Standing at the edge costs you nothing but ground; the core takes you apart.
// The thrower is pulled like everyone else but is never hurt by their own hole. Damage is dealt by the thrower's client
// (like every area weapon here); every other client just draws it and is pulled, which is why the server relays a
// 'blackHole' event.
const blackHoles = [];
const BH = { grow: 0.8, life: 3.5, collapse: 0.7, pullR: 11, dmgR: 4.5, tickMs: 250, tickMin: 4, tickMax: 15, finaleR: 7, finaleDmg: 52 };
let _bhDiscTex = null;
function _blackHoleDiscTex() {
  if (_bhDiscTex) return _bhDiscTex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0.00, 'rgba(255,255,255,0)'); gr.addColorStop(0.30, 'rgba(255,240,200,0)');
  gr.addColorStop(0.34, 'rgba(255,236,190,0.95)'); gr.addColorStop(0.46, 'rgba(255,150,60,0.85)');
  gr.addColorStop(0.64, 'rgba(190,70,230,0.55)'); gr.addColorStop(0.84, 'rgba(90,40,200,0.22)'); gr.addColorStop(1.00, 'rgba(60,20,160,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = 'destination-out';      // dark streaks, so the disc reads as spinning rather than a flat ring
  for (let i = 0; i < 26; i++) { const a = i * 0.9, r0 = 40 + (i * 37) % 80; g.strokeStyle = 'rgba(0,0,0,' + (0.18 + (i % 3) * 0.1) + ')'; g.lineWidth = 2 + i % 4; g.beginPath(); g.arc(128, 128, r0, a, a + 0.7 + (i % 5) * 0.2); g.stroke(); }
  _bhDiscTex = new THREE.CanvasTexture(c);
  return _bhDiscTex;
}

let _bhDustTex = null;
function _blackHoleDustTex() {                      // a soft round dot: a Points sprite is a square without one
  if (_bhDustTex) return _bhDustTex;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  return (_bhDustTex = new THREE.CanvasTexture(c));
}

function openBlackHole(pos, own, ownerId) {
  const sputnik = !!own && equippedSupportModelSkins.black_hole_seed === 'black_hole_sputnik' && ownsSkin('black_hole_sputnik');
  if (own) { try { socket.emit('blackHole', { x: pos.x, y: pos.y, z: pos.z, sputnik }); } catch (e) {} }
  spawnBlackHole(pos, own, ownerId || (own ? myId : null), sputnik);
}

function spawnBlackHole(pos, own, ownerId, sputnik = false) {
  const floorY = pos.y, cy = floorY + 1.5;
  const g = new THREE.Group(); g.position.set(pos.x, cy, pos.z); g.scale.setScalar(0.001); scene.add(g);
  const additive = (color, opacity, extra) => new THREE.MeshBasicMaterial(Object.assign({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }, extra || {}));
  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
  mesh(new THREE.SphereGeometry(0.85, 22, 16), new THREE.MeshBasicMaterial({ color: 0x000000 }));                                  // the hole itself
  const halo = mesh(new THREE.SphereGeometry(1.7, 18, 12), additive(0x6a30ff, 0.20, { side: THREE.BackSide }));
  const tilt = new THREE.Group(); tilt.rotation.x = 0.34; tilt.rotation.z = 0.18; g.add(tilt);                                       // the accretion disc, tipped so you see it from the side
  const disc = new THREE.Mesh(new THREE.RingGeometry(0.9, 4.2, 56, 1), additive(0xffffff, 1, { map: _blackHoleDiscTex(), side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; tilt.add(disc);
  const lens = mesh(new THREE.TorusGeometry(1.02, 0.045, 8, 48), additive(0xfff0d0, 0.9));                                           // the photon ring, always facing you
  const floorRing = new THREE.Mesh(new THREE.RingGeometry(BH.pullR - 0.25, BH.pullR, 64), additive(0x8a4cff, 0.28, { side: THREE.DoubleSide }));
  const floorCore = new THREE.Mesh(new THREE.CircleGeometry(BH.dmgR, 40), additive(0x5a1cc8, 0.16, { side: THREE.DoubleSide }));
  for (const f of [floorRing, floorCore]) { f.rotation.x = -Math.PI / 2; f.position.set(pos.x, floorY + 0.06, pos.z); f.scale.setScalar(0.001); scene.add(f); }
  // dust falling in along spirals
  const N = 70, arr = new Float32Array(N * 3), P = [];
  for (let i = 0; i < N; i++) P.push({ a: Math.random() * 6.283, r: 1.2 + Math.random() * 9, y: (Math.random() - 0.5) * 1.6, sp: 0.8 + Math.random() * 1.2 });
  const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const pts = new THREE.Points(pgeo, new THREE.PointsMaterial({ color: 0xd2b0ff, size: 0.2, map: _blackHoleDustTex(), alphaTest: 0.02, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  pts.frustumCulled = false; g.add(pts);
  const h = { g, halo, tilt, disc, lens, floorRing, floorCore, pgeo, pts, P, arr, t: 0, x: pos.x, y: cy, z: pos.z, floorY, own, ownerId, nextTick: 0, tickN: 0, mats: [halo.material, disc.material, lens.material, floorRing.material, floorCore.material, pts.material] };
  if (sputnik) {                                                                                           // Sputnik: three red radio pulses, on the floor and facing you, while the hole swells
    const redAdd = () => new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    h.rings = [];
    for (let i = 0; i < 3; i++) {
      const flat = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 56), redAdd()); flat.rotation.x = -Math.PI / 2; flat.position.set(pos.x, floorY + 0.07, pos.z); flat.visible = false; scene.add(flat);
      const fan = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 56), redAdd()); fan.position.set(pos.x, cy, pos.z); fan.visible = false; scene.add(fan);
      h.rings.push({ m: flat, i, face: false }, { m: fan, i, face: true });
    }
  }
  blackHoles.push(h);
  if (!own) playSoundEvent('blackhole_activate', { position: new THREE.Vector3(pos.x, cy, pos.z), remote: true, volume: 0.8, minGap: 0 });   // (the thrower already heard it leave their hand)
  return h;
}

function _disposeBlackHole(h) {
  if (h.rings) for (const r of h.rings) { scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); }
  scene.remove(h.g); scene.remove(h.floorRing); scene.remove(h.floorCore);
  h.g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  h.floorRing.geometry.dispose(); h.floorCore.geometry.dispose();
  for (const m of h.mats) m.dispose();   // (the shared textures stay)
}

function updateBlackHoles(dt) {
  if (!blackHoles.length) return;
  dt = Math.min(dt, 0.1);
  const tNow = performance.now() / 1000;
  for (let i = blackHoles.length - 1; i >= 0; i--) {
    const h = blackHoles[i]; h.t += dt;
    const left = BH.life - h.t;
    if (left <= 0) { _blackHoleFinale(h); _disposeBlackHole(h); blackHoles.splice(i, 1); continue; }
    const gk = Math.min(1, h.t / BH.grow), grow = gk * gk * (3 - 2 * gk);
    const shr = left < BH.collapse ? left / BH.collapse : 1;                          // 1 -> 0 over the last 0.7 s
    const size = grow * shr * shr;                                                    // the whole thing swells, then is crushed to a point
    const strength = grow * (1 + (1 - shr) * 1.2);                                    // and pulls hardest as it dies
    h.g.scale.setScalar(Math.max(0.001, size)); h.floorRing.scale.setScalar(Math.max(0.001, grow * (0.4 + 0.6 * shr))); h.floorCore.scale.setScalar(Math.max(0.001, grow * shr));
    h.disc.rotation.z += dt * (2.0 + (1 - shr) * 9);
    h.lens.lookAt(camera.position);
    if (h.rings) for (const r of h.rings) {                                                              // the Sputnik's radio pulses
      const tt = h.t - r.i * 0.16, p = tt / 0.8;
      if (tt < 0 || p >= 1) { r.m.visible = false; continue; }
      r.m.visible = true; r.m.scale.setScalar(0.6 + p * 9); r.m.material.opacity = 0.8 * Math.pow(1 - p, 1.3);
      if (r.face) r.m.lookAt(camera.position);
    }
    h.halo.material.opacity = 0.2 + 0.07 * Math.sin(tNow * 5 + h.x);
    h.floorRing.material.opacity = 0.2 + 0.1 * Math.sin(tNow * 3);
    for (let k = 0; k < h.P.length; k++) {                                            // dust: spiral inward, faster as it nears, then start again at the rim
      const p = h.P[k];
      p.r -= dt * (0.9 + 7 / (p.r + 0.4)) * p.sp; p.a += dt * (1.6 + 5 / (p.r + 0.6));
      if (p.r < 0.9) { p.r = 6 + Math.random() * 5; p.a = Math.random() * 6.283; p.y = (Math.random() - 0.5) * 1.8; }
      h.arr[k * 3] = Math.cos(p.a) * p.r; h.arr[k * 3 + 1] = p.y * (p.r / 8) + Math.sin(p.a) * p.r * 0.1; h.arr[k * 3 + 2] = Math.sin(p.a) * p.r;
    }
    h.pgeo.attributes.position.needsUpdate = true;

    // you, and every real player on their own screen: dragged toward the middle. (Only the thrower's client can hurt anyone.)
    if (!isDead && !pilotedVehicle && !inLobby) {
      const dx = h.x - camera.position.x, dz = h.z - camera.position.z, d = Math.hypot(dx, dz);
      if (d < BH.pullR && d > 0.2 && Math.abs(h.y - camera.position.y) < 8) {
        const f = 1 - d / BH.pullR, acc = (3 + 24 * f * f) * strength;
        _extVel.x += dx / d * acc * dt; _extVel.z += dz / d * acc * dt;
        const sp = Math.hypot(_extVel.x, _extVel.z); if (sp > 14) { _extVel.x *= 14 / sp; _extVel.z *= 14 / sp; }
        window._blastCarry = false;
      }
    }
    if (!h.own) continue;
    // bots are dragged in the same way
    for (const bot of gameBots) {
      if (bot.dead) continue;
      const dx = h.x - bot.x, dz = h.z - bot.z, d = Math.hypot(dx, dz);
      if (d > BH.pullR || d < 0.3) continue;
      const f = 1 - d / BH.pullR, acc = (18 + 150 * f * f) * strength * 0.5;
      bot.kbVX = Math.max(-16, Math.min(16, (bot.kbVX || 0) + dx / d * acc * dt));
      bot.kbVZ = Math.max(-16, Math.min(16, (bot.kbVZ || 0) + dz / d * acc * dt));
    }
    // ...and what is near the middle is hurt, four times a second, harder the closer it is
    h.nextTick -= dt;
    if (h.nextTick <= 0 && grow >= 1 && shr >= 1) {
      h.nextTick = BH.tickMs / 1000; h.tickN++;
      for (const [pid, m] of Object.entries(remoteMeshes)) {
        if (!m.visible || players[pid]?.dead) continue;
        const at = m.position.clone(); at.y += 1.0;
        const d = Math.hypot(at.x - h.x, at.z - h.z);
        if (d > BH.dmgR || Math.abs(at.y - h.y) > BH.dmgR) continue;
        if (!hasLineOfSight(h.x, h.z, at.x, at.z, h.y, at.y)) continue;
        const dmg = Math.round(BH.tickMin + (BH.tickMax - BH.tickMin) * (1 - d / BH.dmgR));
        const dummy = TRAINING_DUMMIES.find(x => x.id === pid);
        if (dummy) handleDummyHit(dummy, m, { damage: dmg }, at);
        else { emitHit(pid, `bh_${myId}_${h.tickN}_${pid}`, 'black_hole_seed', at, false, { damageOverride: dmg }); }
        spawnHitParticle(at);
      }
    }
  }
}

// The end: the hole folds in on itself, and everything near it is thrown outward.
function _blackHoleFinale(h) {
  const c = new THREE.Vector3(h.x, h.y, h.z);
  playSoundEvent('blackhole_collapse', { position: c, remote: !h.own, volume: 1.15, minGap: 0 });
  window.PVP_RAGDOLL?.blast(c);
  applyBlastImpulse(c, { radius: BH.finaleR + 1 });
  spawnAbilityAOEFX(c, BH.finaleR, 0xb78cff); spawnAbilityAOEFX(c, BH.finaleR * 0.55, 0xffffff);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }));
  flash.position.copy(c);
  playFor(370, k => { flash.scale.setScalar(1 + k * 9); flash.material.opacity = 0.95 * (1 - k); }, flash);
  if (camera.position.distanceTo(c) < BH.finaleR + 3) flashScreen('rgba(190,150,255,0.35)', 350);
  if (!h.own) return;
  damageStructuresInBlast(c, 'black_hole_seed', BH.finaleR);
  for (const [pid, m] of Object.entries(remoteMeshes)) {
    if (!m.visible || players[pid]?.dead) continue;
    const at = m.position.clone(); at.y += 1.0;
    const d = c.distanceTo(at);
    if (d > BH.finaleR || !hasLineOfSight(h.x, h.z, at.x, at.z, h.y, at.y)) continue;
    const dmg = Math.round(BH.finaleDmg * (1 - 0.6 * d / BH.finaleR));
    const dummy = TRAINING_DUMMIES.find(x => x.id === pid);
    if (dummy) handleDummyHit(dummy, m, { damage: dmg }, at);
    else emitHit(pid, `bh_end_${myId}_${pid}`, 'black_hole_seed', at, false, { damageOverride: dmg });
    const bot = resolveBot(pid);
    if (bot && !bot.dead) { const dx = bot.x - h.x, dz = bot.z - h.z, l = Math.hypot(dx, dz) || 1; bot.kbVX = dx / l * 16; bot.kbVZ = dz / l * 16; }
    spawnHitParticle(at);
  }
}
socket.on('blackHole', data => {
  if (!data || data.ownerId === myId || inLobby) return;
  spawnBlackHole(new THREE.Vector3(data.x, data.y, data.z), false, data.ownerId, data.sputnik === true);
});

// ── 🧊 FROZEN (the Freeze Ray) ──────────────────────────────────────────────────────────────────────────────────────────
// The server counts the cold and says when someone freezes. Frozen: rooted for the duration (they can still turn and
// shoot), sealed in a block of ice everyone can see, and -- the point of it -- the server deals +50% to them from
// every other weapon until it thaws. The block cracks and shatters when it ends.
function showIceBlock(pid, ms) {
  const mesh = remoteMeshes[pid];
  if (!mesh) return;
  if (mesh._iceBlock) { mesh.remove(mesh._iceBlock); mesh._iceBlock.geometry.dispose(); mesh._iceBlock.material.dispose(); }
  const ice = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.0, 1.0),
    new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending }));
  ice.position.y = 1.0; mesh.add(ice); mesh._iceBlock = ice;
  spawnAbilityAOEFX(mesh.position.clone().setY(mesh.position.y + 0.9), 1.1, 0xbdf3ff);
  setTimeout(() => {
    if (mesh._iceBlock !== ice) return;
    mesh.remove(ice); ice.geometry.dispose(); ice.material.dispose(); mesh._iceBlock = null;
    spawnAbilityAOEFX(mesh.position.clone().setY(mesh.position.y + 0.9), 1.6, 0xffffff);
    playSoundEvent('freeze_shatter', { position: mesh.position.clone(), volume: 0.8, minGap: 100 });
  }, ms);
}
socket.on('frozen', data => {
  if (!data || inLobby || !(data.ms > 0)) return;
  const ms = Math.min(5000, data.ms), now = Date.now();
  if (data.targetId === myId) {
    if (isDead) return;
    playerRootedUntil = Math.max(playerRootedUntil, now + ms);
    chillPlayer(ms + 800);                                          // and a slow after the thaw: it does not release you at full speed
    flashScreen('rgba(170,225,255,0.5)', 600);
    showAnnouncement('FROZEN', 'You are an ice block: heavy hits shatter you', '#bdf3ff', Math.max(600, ms - 200));
    playSoundEvent('freeze_shatter', { volume: 0.6, minGap: 100 });
    return;
  }
  const bot = resolveBot(data.targetId);
  if (bot && !bot.dead) bot._rootUntil = Math.max(bot._rootUntil || 0, now + ms);
  showIceBlock(data.targetId, ms);
  if (data.shooterId === myId) showAnnouncement('FROZEN', 'Hit it hard: +50% damage', '#bdf3ff', 900);
});

function getSupportRadius(item) {
  const radii = { smoke: 9, confetti_cannon: 3, moon_mine: 5.5, rubber_duck: 3.5, black_hole_seed: 7, glitch_cube: 4 };
  return radii[item.id] || 4;
}

function spawnSmokeCloud(pos,color=0xb0b0b0) {
  smokeClouds.push({ x: pos.x, z: pos.z, r: 4.5, until: Date.now() + 1400 + 7000 });   // fire cannot live in it (updateSmokeDouse)
  // Eighteen puffs on a spiral, evenly spaced without a die: tight in the middle, wider outside. They swell for 1.4 s, hang and drift for 7, and are gone 2 s later.
  const puffs = Array.from({ length: 18 }, (_, i) => {
    const turn = i * 2.3999632, out = 1.73 + i / 18 * 3.46;
    const puff = new THREE.Mesh(new THREE.SphereGeometry([3.2, 3.75, 4.3, 4.9][i % 4], 8, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0 }));
    puff.position.set(pos.x + Math.cos(turn) * out, pos.y + 0.4 + (i % 5) * 0.65, pos.z + Math.sin(turn) * out);
    puff.userData.thick = 0.58 + (i % 3) * 0.06;
    return puff;
  });
  const volume = { meshes: puffs.map(mesh => ({ mesh, mat: mesh.material, maxOp: mesh.userData.thick })) };
  smokeVolumes.push(volume);
  playFor(10400, (p, t) => {
    const grow = Math.min(1, t / 1.4), hang = Math.max(0, Math.min(1, (t - 1.4) / 7)), fade = Math.max(0, (t - 8.4) / 2);
    for (const puff of puffs) {
      puff.scale.setScalar(0.3 + grow * 0.7 + hang * 0.18 + fade * 0.10);
      puff.material.opacity = puff.userData.thick * grow * (1 - fade);
    }
  }, ...puffs).then(() => { const i = smokeVolumes.indexOf(volume); if (i >= 0) smokeVolumes.splice(i, 1); });
}

// Draws something for `ms`, then takes it away and gives its memory back. A match that ends takes it along.
// draw(how far 0..1, seconds so far, seconds since the last time). The promise is kept when it is gone.
function playFor(ms, draw, ...things) {
  const born = performance.now(), epoch = matchEpoch;
  let last = born;
  for (const o of things) scene.add(o);
  return new Promise(gone => {
    const tick = () => {
      const now = performance.now(), p = (now - born) / ms;
      if (p >= 1 || epoch !== matchEpoch) { for (const o of things) { scene.remove(o); disposeBody(o); } gone(); return; }
      draw(p, (now - born) / 1000, Math.min(0.05, (now - last) / 1000)); last = now;
      requestAnimationFrame(tick);
    };
    tick();
  });
}

// 💥 Every explosion shoves the player. Under your feet that's a rocket jump;
// off to one side it's a shove that can be ridden. Deliberately hung off
// spawnExplosion because that is the single place every blast in the game passes
// through — grenades, rockets, launchers and map events all land here — so
// nothing can explode without pushing you.
// Horizontal speed of the player in m/s, measured from how far the camera actually moved
// (so walking, slides, dashes and blasts in flight all count). A jump bigger than anything
// movement can produce — respawn, blink pearl, map change — reads as a teleport, not speed.
let _playerVel = { x: 0, z: 0 };
let _playerVelPrev = null;
function updatePlayerVel(dt) {
  const px = camera.position.x, pz = camera.position.z;
  if (_playerVelPrev && dt > 0) {
    const vx = (px - _playerVelPrev.x) / dt, vz = (pz - _playerVelPrev.z) / dt;
    if (Math.hypot(vx, vz) > 70 || isDead) { _playerVel.x = 0; _playerVel.z = 0; }
    else { _playerVel.x = _playerVel.x * 0.4 + vx * 0.6; _playerVel.z = _playerVel.z * 0.4 + vz * 0.6; }
  }
  _playerVelPrev = { x: px, z: pz };
}
function applyBlastImpulse(pos, opts = {}) {
  if (isDead || pilotedVehicle) return;
  const radius = opts.radius ?? BLAST_RADIUS;
  // Measure from the feet, not the eyes: a charge at your feet should throw you
  // up, and from the eyes it would read as being above you and push you down.
  const feet = camera.position.clone(); feet.y -= 1.4;
  const away = feet.clone().sub(pos);
  const dist = away.length();
  if (dist > radius) return;
  const falloff = 1 - dist / radius;                  // linear, 1 at the centre
  if (dist < 0.001) away.set(0, 1, 0); else away.normalize();
  // Bias upward. Pure radial push from a blast level with your feet is almost
  // horizontal, which just scrapes you along the floor; the lift is what makes
  // rocket jumping work.
  away.y = Math.max(away.y, BLAST_UP_BIAS);
  away.normalize();
  const power = (opts.power ?? BLAST_POWER) * falloff;
  // Vertical rides the same slamState the jump uses. Add to any climb already in
  // progress but never subtract from it, so a blast can only ever help you up --
  // but cap the total, or two charges stack into the same orbit the single one
  // used to reach.
  const up = Math.min(away.y * power, BLAST_MAX_UP) * BLAST_JUMP_VEL_MULT;
  const before = slamState ? Math.max(slamState.vel, 0) : 0;
  const climb = Math.min(before + up, BLAST_MAX_UP * BLAST_JUMP_VEL_MULT);
  if (slamState) slamState.vel = climb;
  else slamState = { vel: climb, type: 'jump' };
  // 🛹 Slide into a blast and it carries you. Normally a charge shoves you away
  // from itself, which means one going off ahead of you stops a slide dead and
  // throws you back the way you came. While sliding, a blast in FRONT of you is
  // redirected along the slide instead — you duck under it and get fired down
  // the lane. Behind you it still shoves you forward, as it always did.
  let px = away.x * power, pz = away.z * power;
  let surfed = false;
  const slidingNow = !!(window._slideUntil && Date.now() < window._slideUntil && window._slideDir);
  if (slidingNow) {
    const f = window._slideDir;
    const toBlast = { x: pos.x - feet.x, z: pos.z - feet.z };
    const ahead = toBlast.x * f.x + toBlast.z * f.z;      // >0 means it went off in front
    if (ahead > 0) {
      const mag = Math.hypot(px, pz) * SLIDE_BLAST_BOOST;
      px = f.x * mag; pz = f.z * mag;
      surfed = true;
    }
  }
  // 🌊 Same idea without needing a slide: fast enough and the blast ahead of you throws
  // you the way you were already going, faster. _extVel is REPLACED, not added to —
  // _playerVel already contains any blast speed still in flight, so adding would count it twice.
  if (!surfed) {
    const spd = Math.hypot(_playerVel.x, _playerVel.z);
    if (spd >= BLAST_SURF_MIN_SPEED) {
      const fx = _playerVel.x / spd, fz = _playerVel.z / spd;
      const tx = pos.x - feet.x, tz = pos.z - feet.z;
      const th = Math.hypot(tx, tz);
      if (th > 0.5 && (tx * fx + tz * fz) / th >= BLAST_SURF_CONE) {
        const mag = Math.max(Math.hypot(px, pz) * BLAST_SURF_BOOST, spd * BLAST_SURF_CARRY);
        _extVel.x = fx * mag; _extVel.z = fz * mag;
        px = 0; pz = 0;
        surfed = true;
      }
    }
  }
  if (surfed) pushFeedLine('BLAST SURF', '', '#7fe8ff', false);
  _extVel.x += px;
  _extVel.z += pz;
  const hz = Math.hypot(_extVel.x, _extVel.z);
  if (hz > BLAST_MAX_HORIZ) { const k = BLAST_MAX_HORIZ / hz; _extVel.x *= k; _extVel.z *= k; }
  window._blastCarry = true; window._blastCarryGround = 0;   // no drag until you land
  // A blast you rode is a fresh air state: you get your dash back, and an air
  // jump you can use whatever you are holding. This one is counted separately
  // from the light-weapon double jump, so riding a blast while carrying a
  // weapon that already grants one leaves you BOTH -- they stack.
  window._airJumpsLeft = Math.max(window._airJumpsLeft || 0, loadoutAirJumps());
  window._blastJumpsLeft = Math.min(MAX_BLAST_JUMPS, (window._blastJumpsLeft || 0) + 1);   // explosions stack
  window._dashLeft = 1;
  airTime = 0;   // fly tech: a blast you ride starts your air gravity over
}

const _boomBits = {};
function _boomBitGeo(kind) {                                                  // what a bit of a themed burst is (shared: a burst throws fourteen of them)
  return _boomBits[kind] || (_boomBits[kind] = kind === 'sprinkle' ? new THREE.BoxGeometry(0.095, 0.022, 0.022)
    : kind === 'ball' ? new THREE.SphereGeometry(0.05, 7, 5) : kind === 'drop' ? new THREE.SphereGeometry(0.042, 7, 5)
    : kind === 'flake' ? new THREE.BoxGeometry(0.10, 0.012, 0.10) : kind === 'cube' ? new THREE.BoxGeometry(0.065, 0.065, 0.065)
    : kind === 'shard' ? new THREE.OctahedronGeometry(0.06) : new THREE.BoxGeometry(0.055, 0.055, 0.055));
}
// ☢️ The Nuke Launcher's blast (a skin's look only: the same radius and damage as any rocket). A stem climbs, a cap swells on top of it and
// rolls out into a skirt, and the whole thing goes from orange to ash and fades. About two seconds.
function spawnMushroomCloud(pos) {
  const g = new THREE.Group(); g.position.copy(pos);
  const mk = (geo, color, op) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false })); g.add(m); return m; };
  const stem = mk(new THREE.CylinderGeometry(0.55, 1.0, 1, 14, 1, true), 0xa86a30, 0.8);
  const cap = mk(new THREE.SphereGeometry(1, 16, 12), 0xff7a1a, 0.9); cap.scale.y = 0.62;
  const crown = mk(new THREE.SphereGeometry(0.72, 12, 8), 0x5a524a, 0.75);
  const core = mk(new THREE.SphereGeometry(0.6, 10, 8), 0xfff0b0, 0.9);
  const skirt = mk(new THREE.TorusGeometry(1, 0.26, 8, 20), 0xc8d0d8, 0.55); skirt.rotation.x = Math.PI / 2;
  const hot = new THREE.Color(0xff7a1a), ash = new THREE.Color(0x5a5650);
  playFor(2300, p => {
    const e = 1 - Math.pow(1 - p, 2), grow = 1 - Math.pow(1 - Math.min(1, p * 1.5), 3);
    const H = 8 * e, R = 1.1 + 3.6 * grow;
    stem.scale.set(1 + 0.5 * grow, Math.max(0.01, H), 1 + 0.5 * grow); stem.position.y = H / 2;
    cap.position.y = H + R * 0.25; cap.scale.set(R, R * 0.62, R);
    crown.position.y = H + R * 0.62; crown.scale.setScalar(R * 0.8);
    core.position.y = H + R * 0.2; core.scale.setScalar(Math.max(0.01, R * 0.55 * (1 - p)));
    skirt.position.y = H * 0.9; skirt.scale.setScalar(R * 0.88);
    cap.material.color.copy(hot).lerp(ash, Math.min(1, p * 1.3));
    const fade = p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35;
    stem.material.opacity = 0.8 * fade; cap.material.opacity = 0.9 * fade; crown.material.opacity = 0.75 * fade; skirt.material.opacity = 0.55 * fade; core.material.opacity = 0.9 * fade;
  }, g);
}
// 💦 The Water Balloon Launchers' blast (a skin's look only): a dome of water thrown up with a column in the middle that rises and falls, a crown of
// droplets flung out in arcs, and a ring and a puddle spreading across the floor. About a second and a half.
function spawnWaterSplash(pos) {
  const g = new THREE.Group(); g.position.copy(pos);
  const mat = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x7ad0ff, 0.5)); g.add(dome);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 1, 14, 1, true), mat(0xaee4ff, 0.6)); g.add(col);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.0, 48), mat(0x9adfff, 0.8)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; g.add(ring);
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 30), mat(0x6ac0f0, 0.35)); puddle.rotation.x = -Math.PI / 2; puddle.position.y = 0.04; g.add(puddle);
  const drops = [];
  for (let i = 0; i < 30; i++) {
    const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 6, m = new THREE.Mesh(new THREE.SphereGeometry(0.07 + Math.random() * 0.07, 6, 5), mat(0xdff4ff, 0.9));
    g.add(m); drops.push({ m, vx: Math.cos(a) * sp, vy: 6 + Math.random() * 7, vz: Math.sin(a) * sp });
  }
  playFor(1500, (p, t, dt) => {
    const e = 1 - Math.pow(1 - Math.min(1, t / 0.5), 3);
    dome.scale.setScalar(0.3 + 4.2 * e); dome.material.opacity = Math.max(0, 0.5 * (1 - Math.max(0, t - 0.25) / 0.55));
    const H = 7 * Math.sin(Math.min(1, t / 0.8) * Math.PI); col.scale.set(1 + 0.6 * e, Math.max(0.01, H), 1 + 0.6 * e); col.position.y = H / 2; col.material.opacity = 0.6 * Math.max(0, 1 - p * 1.3);
    ring.scale.setScalar(0.5 + 8 * (1 - Math.pow(1 - Math.min(1, t / 0.9), 2))); ring.material.opacity = 0.8 * Math.max(0, 1 - t / 0.9);
    puddle.scale.setScalar(0.5 + 4.5 * e); puddle.material.opacity = 0.35 * (t < 1.0 ? 1 : Math.max(0, 1 - (t - 1.0) / 0.5));
    for (const d of drops) { d.vy -= 22 * dt; d.m.position.x += d.vx * dt; d.m.position.y = Math.max(0.05, d.m.position.y + d.vy * dt); d.m.position.z += d.vz * dt; if (d.m.position.y <= 0.05) { d.vx *= 0.5; d.vz *= 0.5; d.vy = 0; d.m.material.opacity *= 0.93; } }
  }, g);
}
const _stopwatchBlastTextures=new Map();
function stopwatchBlastTexture(glyph) {
  if(_stopwatchBlastTextures.has(glyph))return _stopwatchBlastTextures.get(glyph);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=glyph?96:512;
  const c=canvas.getContext('2d'),mid=canvas.width/2;
  c.translate(mid,mid);c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  const chrome=c.createLinearGradient(-mid,-mid,mid,mid);
  for(const [at,color] of [[0,'#6b819f'],[.25,'#f4fcff'],[.44,'#a9c8e3'],[.64,'#fff8dd'],[.82,'#789cbf'],[1,'#f2fbff']])chrome.addColorStop(at,color);
  c.shadowColor='#9dd8ff';c.shadowBlur=glyph?8:12;c.fillStyle=chrome;c.strokeStyle=chrome;
  if(glyph){
    c.font='900 56px monospace';c.fillText(glyph,0,2);
  }else{
    c.lineWidth=7;
    c.beginPath();c.arc(0,15,195,0,Math.PI*2);c.stroke();
    c.lineWidth=2;c.beginPath();c.arc(0,15,183,0,Math.PI*2);c.stroke();
    c.lineWidth=6;c.strokeRect(-26,-210,52,15);c.strokeRect(-11,-195,22,15);
    c.save();c.translate(145,-127);c.rotate(Math.PI/4);c.strokeRect(-9,-18,18,16);c.restore();
    for(let i=0;i<60;i++){
      c.save();c.translate(0,15);c.rotate(i*Math.PI/30);
      c.fillRect(i%5===0?-2.5:-1,-173,i%5===0?5:2,i%5===0?16:7);c.restore();
    }
    c.font='900 30px monospace';
    for(let i=1;i<=12;i++){const a=i*Math.PI/6;c.fillText(String(i),Math.sin(a)*138,15-Math.cos(a)*138);}
  }
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  _stopwatchBlastTextures.set(glyph,tex);return tex;
}
function spawnStopwatchBlast(pos) {
  const root=new THREE.Group();root.name='stopwatch-blast';root.position.copy(pos).add(new THREE.Vector3(0,1.45,0));
  const dialMat=new THREE.MeshBasicMaterial({map:stopwatchBlastTexture(''),transparent:true,depthWrite:false,toneMapped:false});
  const dial=new THREE.Mesh(new THREE.PlaneGeometry(6.5,6.5),dialMat);root.add(dial);
  const handMat=new THREE.MeshBasicMaterial({color:0xff454e,transparent:true,depthWrite:false,toneMapped:false});
  const hands=[1.81,1.16].map((length,i)=>{
    const pivot=new THREE.Group();pivot.position.set(0,-.19,.02+i*.01);dial.add(pivot);
    const blade=new THREE.Mesh(new THREE.PlaneGeometry(i?.11:.057,length),handMat);
    blade.position.y=length*.41;pivot.add(blade);return pivot;
  });
  const glint=new THREE.Sprite(new THREE.SpriteMaterial({map:_getGlowPuffTex(),color:0xb5e5ff,transparent:true,
    blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
  glint.scale.setScalar(.67);glint.userData.sharedGeo=true;dial.add(glint);
  root.quaternion.copy(camera.quaternion);
  const inverse=root.quaternion.clone().invert(),symbols=[];
  for(let i=0;i<30;i++){
    const glyph=i<12?String(i+1):[':','+','*','-'][i%4];
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:stopwatchBlastTexture(glyph),transparent:true,depthWrite:false,toneMapped:false}));
    const angle=i*Math.PI/15,r=1.52+(i%3)*.24;
    const start=new THREE.Vector3(Math.sin(angle)*r,Math.cos(angle)*r,.08).applyQuaternion(root.quaternion);
    const vel=start.clone().normalize().multiplyScalar(3+Math.random()*5);vel.y+=2;vel.z+=(Math.random()-.5)*4;
    sprite.scale.setScalar(.30+Math.random()*.26);sprite.visible=false;sprite.userData.sharedGeo=true;root.add(sprite);
    symbols.push({sprite,start,vel,delay:.10+(i%5)*.021,spin:(Math.random()-.5)*7});
  }
  playFor(1020,(p,t)=>{
    const alpha=Math.min(1,Math.max(0,(.72-t)/.39)),sweep=1+t*16;
    dial.quaternion.copy(inverse).multiply(camera.quaternion);
    dial.scale.setScalar(.12+.88*(1-Math.exp(-t*22))+.22*t);
    dialMat.opacity=handMat.opacity=alpha;
    glint.position.set(Math.cos(sweep)*2.48,Math.sin(sweep)*2.48-.19,.08);
    glint.material.opacity=alpha*(.65+.35*Math.cos(sweep*2));
    hands[0].rotation.z=-t*23;hands[1].rotation.z=1-t*8;
    for(const {sprite,start,vel,delay,spin} of symbols){
      const age=t-delay;sprite.visible=age>=0;
      if(!sprite.visible)continue;
      sprite.position.copy(start).addScaledVector(vel,age);sprite.position.y-=5*age*age;sprite.position.applyQuaternion(inverse);
      sprite.material.opacity=Math.min(1,(1.02-t)*2.7);sprite.material.rotation=age*spin;
    }
  },root);
}
let _industrialBlastTexture;
function spawnIndustrialGearBlast(pos) {
  if(!_industrialBlastTexture){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
    const c=canvas.getContext('2d');c.translate(256,256);c.lineJoin='round';
    c.beginPath();
    for(let i=0;i<12;i++){
      for(const [j,r] of [[0,171],[.20,171],[.29,210],[.71,210],[.80,171],[1,171]]){
        const a=(i+j)*Math.PI/6,x=Math.cos(a)*r,y=Math.sin(a)*r;
        if(i===0&&j===0)c.moveTo(x,y);else c.lineTo(x,y);
      }
    }
    c.closePath();c.moveTo(68,0);c.arc(0,0,68,0,Math.PI*2);
    c.shadowColor='#ff7c14';c.shadowBlur=25;c.strokeStyle='#ff901f';c.lineWidth=17;c.stroke();
    c.shadowBlur=10;c.strokeStyle='#ffcc6e';c.lineWidth=8;c.stroke();
    c.shadowBlur=0;c.strokeStyle='#fff2c9';c.lineWidth=3;c.stroke();
    _industrialBlastTexture=new THREE.CanvasTexture(canvas);_industrialBlastTexture.colorSpace=THREE.SRGBColorSpace;
  }
  const mat=new THREE.MeshBasicMaterial({map:_industrialBlastTexture,transparent:true,depthWrite:false,
    toneMapped:false,blending:THREE.AdditiveBlending});
  const gear=new THREE.Mesh(new THREE.PlaneGeometry(7,7),mat);gear.name='industrial-gear-blast';
  const toward=camera.position.clone().sub(pos).normalize();
  gear.position.copy(pos).addScaledVector(toward,.14);gear.position.y+=.32;
  playFor(630,t=>{
    gear.quaternion.copy(camera.quaternion);gear.rotateZ(-t*2.25);
    gear.scale.setScalar(.12+1.05*(1-Math.exp(-t*5.5)));
    mat.opacity=(1-t)**1.25;
  },gear);
}
function spawnExplosion(pos, boom = null, shove = 1, size = 1) {
  // 💥 Boom — positional volume based on distance from camera. `boom` (BOOM_THEMES, or a tint of a skin) changes only the colours and what the bits are:
  // the blast, the damage and the sound are the same for every skin.
  playSoundEvent('explosion', { position: pos, remote: pos.distanceTo(camera.position) > 5, volume: (boom && boom.splash) ? 0.5 : 1.1, minGap: 80 });   // (a balloon: a thump, not a bang)
  applyBlastImpulse(pos, { power: BLAST_POWER * shove });
  window.PVP_RAGDOLL?.blast(pos);
  window.PVP_TROWEL?.blast(pos);   // 🧱 any explosion blows bricks away
  if(boom?.stopwatch){spawnStopwatchBlast(pos);return;}
  if(boom?.gear){spawnIndustrialGearBlast(pos);return;}
  const under = getGroundEyeY(pos.x, pos.z, pos.y + PLAYER_EYE_HEIGHT) - PLAYER_EYE_HEIGHT, floor = under > -1000 ? under : -1000;
  blastFlash(pos, boom);
  if (!boom && PVP_BLAST.burst(pos, size, floor)) return;             // the real one (blast.js). A skin with a burst of its own has that:
  // The fireball swells and fades, a white core pops inside it, smoke drifts up.
  const ball = (r, color, opacity) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color, transparent: true, opacity })); m.position.copy(pos); return m; };
  const fire = ball(0.30, boom ? boom.fire : 0xff7700, 0.92), core = ball(0.18, boom ? boom.core : 0xffffff, 1), smoke = ball(0.22, boom ? boom.smoke : 0x444444, 0.55);
  playFor(700, t => {
    const out = 1 - (1 - t) ** 2;
    fire.scale.setScalar(1 + out * 14); fire.material.opacity = 0.92 * (1 - t);
    core.scale.setScalar(1 + out * 8); core.material.opacity = Math.max(0, 1 - t * 4);
    smoke.position.y = pos.y + 0.3 + out * 2.5; smoke.scale.setScalar(1 + out * 6); smoke.material.opacity = 0.55 * (1 - t * 0.8);
  }, fire, core, smoke);
  if (boom && boom.mushroom) spawnMushroomCloud(pos);
  if (boom && boom.orbital) spawnOrbitalBeam(pos);
  if (boom && boom.eclipse) spawnEclipseFlash(pos);
  if (boom && boom.splash) spawnWaterSplash(pos);

  // Fourteen bits fly out, fall, and bounce once or twice on the floor under the blast. (Far away nobody sees them, and a hundred fighters throw a lot.)
  const chunks = Array.from({ length: pos.distanceTo(camera.position) < 60 ? 14 : 0 }, (_, i) => {
    const m = new THREE.Mesh(_boomBitGeo(boom?.bit), new THREE.MeshBasicMaterial({ color: boom?.bits ? boom.bits[i % boom.bits.length] : [0xff4400, 0xffaa22, 0x888888][i % 3] }));
    m.position.copy(pos); m.userData.sharedGeo = true;
    m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 18, Math.random() * 12 + 4, (Math.random() - 0.5) * 18);
    return m;
  });
  playFor(1200, (p, t, dt) => {
    for (const m of chunks) {
      const v = m.userData.v; v.y -= 18 * dt; m.position.addScaledVector(v, dt);
      if (m.position.y < floor + 0.05) { m.position.y = floor + 0.05; v.y *= -0.25; v.x *= 0.5; v.z *= 0.5; }
      m.rotation.x += 0.18; m.rotation.z += 0.13;
    }
  }, ...chunks);

  // ── A themed burst also throws a flat ring across the floor, in its own colour ──
  if (boom) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 36), new THREE.MeshBasicMaterial({ color: boom.ring, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(pos).setY(Math.max(floor, pos.y - 2) + 0.06);
    playFor(480, t => { ring.scale.setScalar(0.4 + t * 6.5); ring.material.opacity = 0.8 * (1 - t); }, ring);
  }
}
// The whole screen lights up for a moment when it is close.
function blastFlash(pos, boom) {
  if (camera.position.distanceTo(pos) < 9) {
    const alpha = Math.max(0, 0.65 - camera.position.distanceTo(pos) / 9 * 0.65);
    const fl = document.createElement('div');
    const fc = boom && boom.flash ? boom.flash : [255, 160, 30];
    fl.style.cssText = `position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(${fc[0]},${fc[1]},${fc[2]},${alpha.toFixed(2)});pointer-events:none;z-index:89;transition:opacity 0.18s`;
    document.body.appendChild(fl);
    requestAnimationFrame(() => { fl.style.opacity = '0'; setTimeout(() => fl.remove(), 200); });
  }
}

// ── Grenade wind-up animation ──────────────────────────────────────────────
function updateFragFuseHUD(timeLeft = 0) {
  const meter = document.getElementById('frag-fuse');
  if (!meter) return;
  meter.hidden = !fragCook;
  if (fragCook) {
    meter.value = timeLeft;
    meter.classList.toggle('urgent', timeLeft<=700);
  }
}
function resetFragWindup() {
  clearFragCook();
  grenadeWindupT = 1;
  const model = grenadeWindupModel;
  grenadeWindupModel = null;
  if (!model) return;
  if (model._heldItem) model._heldItem.visible = true;
  if (activeSlot==='support' && supportModels[selectedSupportIdx]===model) model.visible = true;
  model.position.set(.10,-.12,-.20);
  model.rotation.set(0,0,0);
}
function updateGrenadeWindup(dt) {
  if (grenadeWindupT >= 1) return;
  if (!gameStarted || isDead || match?.over || countdownActive) { resetFragWindup(); return; }
  if (fragCook) {
    const left = fragCook.explodeAt-Date.now();
    if (left<=0) releaseFragCook();
    else updateFragFuseHUD(left);
  }
  const model = grenadeWindupModel;
  if (!model || activeSlot!=='support' || supportModels[selectedSupportIdx]!==model) { resetFragWindup(); return; }
  grenadeWindupT = Math.min(fragCook ? .38 : 1, grenadeWindupT + dt * 1000 / GRENADE_WINDUP_DUR);
  const t = grenadeWindupT;
  const lerp = (a, b, s) => a + (b - a) * s;
  let px, py, pz, rx, rz;

  if (t < 0.38) {
    // Pull arm back-up (wind-up)
    const s = t / 0.38, e = s * s;
    px = lerp(0.10, 0.17, e);
    py = lerp(-0.12, -0.02, e); // raise
    pz = lerp(-0.20, -0.10, e); // pull back
    rx = lerp(0, -0.55, e);
    rz = lerp(0, 0.38, e);
  } else if (t < 0.52) {
    // Hold + slight shake (tension before throw)
    const shake = Math.sin(performance.now() * .025) * .006;
    px = 0.17 + shake; py = -0.02; pz = -0.10;
    rx = -0.55; rz = 0.38;
  } else if (t < 0.80) {
    // Fast throw forward
    const s = (t - 0.52) / 0.28, e = 1 - Math.pow(1 - s, 3); // cubic ease-out
    px = lerp(0.17, 0.03, e);
    py = lerp(-0.02, -0.20, e);
    pz = lerp(-0.10, -0.40, e); // extend forward
    rx = lerp(-0.55, 0.90, e);
    rz = lerp(0.38, -0.18, e);
  } else {
    // Return to rest (empty hand)
    const s = (t - 0.80) / 0.20, e = s * (2 - s);
    px = lerp(0.03, 0.10, e);
    py = lerp(-0.20, -0.12, e);
    pz = lerp(-0.40, -0.20, e);
    rx = lerp(0.90, 0, e);
    rz = lerp(-0.18, 0, e);
    if (!model.visible) model.visible = true;
  }

  if (model.visible) {
    model.position.set(px, py, pz);
    model.rotation.set(rx, 0, rz);
  }
  if (t >= 1) resetFragWindup();
}

// ── Melee swing animation ──────────────────────────────────────────────────
const MELEE_REST_POS = new THREE.Vector3(0.10, -0.12, -0.20);

function applyMeleeDeflectPose(model) {
  if (!model) return;
  const age = Math.max(0, performance.now() - (meleeDeflectPulseAt || 0));
  const pulse = age < 180 ? (1 - age / 180) : 0;
  const side = meleeDeflectDir || 1;
  if(model._fangDeflect){
    model._park=null;
    const fan=model._fangFrame(performance.now());
    const halfView=Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV()/2))*Math.min(1,camera.aspect);
    const depth=.16+.49*Math.max(model.scale.x,model.scale.y,model.scale.z)/Math.max(.1,halfView*.84);
    model.position.set(.045*side*(1-fan),-.075+.045*fan,-.315+(.315-depth)*fan);
    model.rotation.set(-.32,.20*side,side*Math.PI/4);
    return;
  }
  if(meleeDeflectKick && age<260){
    const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
    const recovery=age>105,s=recovery?smooth((age-105)/155):smooth(age/45);
    const a=recovery?meleeDeflectKick.target:meleeDeflectKick.from;
    const b=recovery?[0.045*side,-0.075,-0.315,-0.32,0.20*side,side*Math.PI/4]:meleeDeflectKick.target;
    const pose=a.map((v,i)=>v+(b[i]-v)*s);
    model.position.set(...pose.slice(0,3));model.rotation.set(...pose.slice(3));return;
  }
  meleeDeflectKick=null;
  model.position.set(0.045 * side, -0.075 - pulse * 0.018, -0.315 - pulse * 0.055);
  model.rotation.set(
    -0.32 - pulse * 0.18,
    0.20 * side,
    side * (Math.PI / 4 + pulse * 0.35)
  );
}

