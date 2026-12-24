(() => {
  'use strict';
  const remotes=new Map(), up=new THREE.Vector3(0,1,0), line=new THREE.Line3(), closest=new THREE.Vector3(), foot=new THREE.Vector3();
  const ropeGeometry=new THREE.CylinderGeometry(.014,.014,1,6);
  const ropeMaterial=new THREE.MeshBasicMaterial({color:0xd8ba72});
  const recallSpeed=105;
  const bolts=new Map(), capacity=()=>projectileWeaponSpec('harpoon_gun').mag;
  const held=()=>activeSlot==='primary'&&currentWeapon?.id==='harpoon_gun';
  const live=()=>gameStarted&&!inLobby&&!isDead&&!countdownActive&&!match?.over;
  const v=p=>new THREE.Vector3(p.x,p.y,p.z);
  // The Octopus skin: the line is a tentacle (thick at the gun, thin at the hit, wriggling) and the bolt that stays in a wall is a tentacle tip.
  const tentacleGeometry=new THREE.CylinderGeometry(.012,.04,1,10);
  const tentacleMaterial=new THREE.MeshPhongMaterial({color:0x8a2f8f,shininess:70,specular:0xe0a0e8,emissive:0x2a0830});
  const isTentacle=skin=>skin==='harpoon_octopus';
  const myHarpoonSkin=()=>typeof heldSkinId==='function'?heldSkinId('harpoon_gun')||null:null;
  function rope(skin){const t=isTentacle(skin),m=new THREE.Mesh(t?tentacleGeometry:ropeGeometry,t?tentacleMaterial:ropeMaterial);m.userData.tentacle=t;scene.add(m);return m;}
  function remove(s){if(s){s.line.removeFromParent();s.bolt?.removeFromParent();if(s.flight)s.flight._cull=true;}}
  function setBoltAmmo(n){
    const idx=WEAPONS.findIndex(w=>w.id==='harpoon_gun');weaponAmmo[idx]={ammo:n,reserve:0};
    syncHeldAmmoModelForIndex(idx);
    if(held()){ammo=n;reserve=0;updateAmmoHUD();}
  }
  function clear(notify=false){
    for(const bolt of bolts.values()){
      if(notify)socket.emit('harpoonRecall',{id:bolt.id});
      remove(bolt);
    }
    bolts.clear();winch=false;hauls.clear();
    for(const s of remotes.values())remove(s);remotes.clear();
  }
  function fired(b){
    if(bolts.size>=capacity()){b._cull=true;return;}
    const skin=myHarpoonSkin();
    bolts.set(b.id,{id:b.id,epoch:matchEpoch,phase:'flight',flight:b,skin,line:rope(skin),point:b.mesh.position.clone(),direction:b.dir.clone(),tripped:new Set()});
    setBoltAmmo(capacity()-bolts.size);
  }
  function makeBolt(point,dir,skin){
    const look=isTentacle(skin)&&typeof skinLookById==='function'?skinLookById(skin):null;
    const m=makeBulletMesh(0xb8b8b8,.08,'harpoon_gun',false,look);m.position.copy(point);
    if(m._alignToDir)m.quaternion.setFromUnitVectors(up,dir);scene.add(m);return m;
  }
  function latch(b,point,id){
    const own=bolts.get(b.id);
    if(!own||own.phase!=='flight')return;
    own.phase='latched';own.flight=null;own.point.copy(point);
    const target=id&&remoteMeshes[id]&&players[id]&&!players[id].dead&&!players[id].isDummy&&!friendlyFireBlocked(id)&&!resolveBot(id)?.boss;
    own.target=target?id:null;
    own.offset=own.target?point.clone().sub(remoteMeshes[id].position):null;
    own.bolt=makeBolt(own.point,own.direction,own.skin);
    socket.emit('harpoonLatch',{id:b.id,targetId:own.target,x:point.x,y:point.y,z:point.z});
    if(own.target){
      own.nextReel=performance.now()+450;
      if(!socket.connected)pullLocalBot(own);
    }
  }
  function muzzle(){
    if(held()&&weaponModels[currentWeaponIdx]?._flash)return weaponModels[currentWeaponIdx]._flash.getWorldPosition(new THREE.Vector3());
    return camera.position.clone().add(new THREE.Vector3(0,-.4,0));
  }
  function recallBolt(own){
    if(own.flight){own.point.copy(own.flight.mesh.position);own.flight._cull=true;own.flight=null;}
    own.target=null;own.phase='return';own.bolt ||= makeBolt(own.point,own.direction,own.skin);
    socket.emit('harpoonRecall',{id:own.id});
  }
  function recall(){
    if(!held()||!live())return;
    let recalled=false;winch=false;
    for(const own of bolts.values()){
      if(own.phase==='return')continue;
      recallBolt(own);recalled=true;
    }
    if(recalled)playSoundEvent('click',{volume:.7,minGap:90});
  }
  function pullLocalBot(own){
    const bot=resolveBot(own.target);
    if(!bot||bot.dead)return;
    const d=camera.position.clone().sub(own.point).setY(0).normalize();
    bot.kbVX=d.x*34;bot.kbVZ=d.z*34;bot.yVel=Math.max(bot.yVel||0,2);
  }
  // Reeling: one press of R (E, or the phone's reload button) starts the winch and it runs until the line is all the way in; press again to let go.
  // Bolts in walls pull ME right up to them and hold me there (jump lets go). Several of them add up: it hauls harder and settles between them.
  // A bolt stuck in an enemy drags THEM all the way to me.
  let winch=false, keyDown=false, jumpWas=false, clickAt=0;
  const PULL_SPEED=18, PULL_MAX_SPEED=30, HAUL_SPEED=22;
  const HANG=.35;                     // the gun sits below your eyes: this brings the muzzle, not your eyes, to the bolt
  const GAP=1.2;                      // two bodies cannot share a spot: "all the way in" for an enemy is right in front of you
  const jumpDown=()=>!!(keys.Space||window._mobileJump);
  function reel(){
    if(!live()||!held())return;
    if(winch){winch=false;return;}
    let pulls=false,back=false;
    for(const own of bolts.values()){
      if(own.phase==='flight'||own.phase==='latched')pulls=true;
      else if(own.phase==='loose'){recallBolt(own);back=true;}       // nothing to pull against: the line just comes home
    }
    winch=pulls;jumpWas=jumpDown();
    if(pulls||back)playSoundEvent('click',{volume:.7,minGap:90});
  }
  function reelHold(on){if(on&&!keyDown)reel();keyDown=!!on;}       // the R key itself: holding it (key repeat) must not switch it off again
  function applyWinch(dt){
    const now=performance.now(), eye=camera.position, aim=new THREE.Vector3();
    let anchors=0, busy=false;
    for(const own of bolts.values()){
      if(own.phase==='flight'){busy=true;continue;}
      if(own.phase!=='latched')continue;
      if(own.target){
        const m=remoteMeshes[own.target];
        if(!m||players[own.target]?.dead)continue;
        if(Math.hypot(m.position.x-eye.x,m.position.z-eye.z)<=GAP+.5&&Math.abs(m.position.y-(eye.y-PLAYER_EYE_HEIGHT))<1.5)continue;   // they are here
        busy=true;
        if(now<(own.nextReel||0))continue;
        own.nextReel=now+420;
        if(socket.connected)socket.emit('harpoonReel',{id:own.id});
        else haul(own.target,{x:eye.x,y:eye.y-PLAYER_EYE_HEIGHT,z:eye.z});
        continue;
      }
      aim.add(own.point);anchors++;
    }
    const jump=jumpDown(), pressed=jump&&!jumpWas;jumpWas=jump;
    if(!anchors){if(!busy)winch=false;return;}
    const grounded=!slamState&&isPlayerGrounded();
    if(pressed){                                                      // hop off the line
      winch=false;
      if(!grounded){slamState={vel:9,type:'jump'};playerYVel=0;airTime=0;window._prevSpaceDown=true;window._mobileJump=false;}
      return;
    }
    const want=aim.divideScalar(anchors);want.y+=HANG;want.sub(eye);
    if(grounded&&want.y<.5)want.y=0;                                 // standing, and the bolt is no higher than you: nothing to climb
    const dist=want.length(), top=Math.min(PULL_MAX_SPEED,PULL_SPEED*(1+.35*(anchors-1)));
    if(dist>1e-4)want.multiplyScalar(Math.min(top,dist*6)/dist);     // full speed, easing in over the last few metres, then holding
    const k=Math.min(1,dt*14);
    _extVel.x+=(want.x-_extVel.x)*k;_extVel.z+=(want.z-_extVel.z)*k;
    window._blastCarry=true;                                          // no ground drag while it is hauling you
    if(!grounded||want.y>0){
      const vy=slamState?slamState.vel:playerYVel;
      slamState={vel:vy+(want.y-vy)*k+GRAVITY*dt,type:'jump'};       // (+ the gravity the next movement step takes off again)
      playerYVel=0;airTime=0;
    }
    if(dist>1&&now>clickAt){clickAt=now+320;playSoundEvent('click',{volume:.5,minGap:100});}
  }
  // The other end: somebody's winch is dragging me, or one of the bots this screen runs. Each message keeps it going a little longer.
  const hauls=new Map();              // '' = me, otherwise a bot id
  function haul(botId,to){
    if(![to.x,to.y,to.z].every(Number.isFinite))return;
    hauls.set(botId||'',{x:to.x,y:to.y,z:to.z,epoch:matchEpoch,until:performance.now()+600});
  }
  function applyHauls(dt){
    for(const [id,h] of hauls){
      const bot=id?resolveBot(id):null;
      if(performance.now()>h.until||h.epoch!==matchEpoch||(id?!bot||bot.dead:isDead||match?.type==='range')){hauls.delete(id);continue;}
      const at=bot||camera.position, feet=bot?bot.y||0:camera.position.y-PLAYER_EYE_HEIGHT;
      const dx=h.x-at.x,dz=h.z-at.z,flat=Math.hypot(dx,dz)||1,reach=Math.max(0,flat-GAP),climb=h.y-feet;
      const speed=Math.min(HAUL_SPEED,reach*8),vx=dx/flat*speed,vz=dz/flat*speed;
      const lift=climb>.6?Math.min(12,climb*4)+GRAVITY*dt:0;       // I am higher up than they are: haul them up too
      if(bot){bot.kbVX=vx;bot.kbVZ=vz;if(lift)bot.yVel=lift;}
      else{
        _extVel.x=vx;_extVel.z=vz;window._blastCarry=true;
        if(lift){slamState={vel:lift,type:'jump'};playerYVel=0;airTime=0;}
      }
      if(reach<.15&&!lift)hauls.delete(id);
    }
  }
  function draw(s,start){
    const d=s.point.clone().sub(start),len=d.length();s.line.visible=len>.03;
    s.line.position.copy(start).addScaledVector(d,.5);s.line.scale.y=len;
    if(s.line.userData.tentacle)s.line.scale.x=s.line.scale.z=1+.10*Math.sin(performance.now()/90+s.point.x);   // it wriggles
    if(len>.001)s.line.quaternion.setFromUnitVectors(up,d.divideScalar(len));
    if(s.bolt)s.bolt.position.copy(s.point);
  }
  function step(dt){
    if(winch&&!(bolts.size&&live()&&held()))winch=false;
    if(winch)applyWinch(dt);
    if(hauls.size)applyHauls(dt);
    if(bolts.size&&(!live()||bolts.values().next().value.epoch!==matchEpoch)){clear(true);setBoltAmmo(capacity());return;}
    const start=bolts.size?muzzle():null;
    for(const own of bolts.values()){
      if(own.flight){
        own.point.copy(own.flight.mesh.position);
        if(!localBullets.includes(own.flight)){own.flight=null;own.phase='loose';own.bolt=makeBolt(own.point,own.direction,own.skin);}
      }
      if(own.target){const m=remoteMeshes[own.target];if(m&&!players[own.target]?.dead)own.point.copy(m.position).add(own.offset);else own.target=null;}
      if(own.phase==='return'){
        const d=start.clone().sub(own.point),dist=d.length();
        if(dist<=Math.max(.12,dt*recallSpeed)){remove(own);bolts.delete(own.id);setBoltAmmo(capacity()-bolts.size);continue;}
        own.point.addScaledVector(d,dt*recallSpeed/dist);
        if(own.bolt?._alignToDir)own.bolt.quaternion.setFromUnitVectors(up,d.normalize());
      }
      draw(own,start);
      if(own.phase==='latched'&&start.distanceToSquared(own.point)>.04){
        line.set(start,own.point);
        for(const [id,m] of Object.entries(remoteMeshes)){
          const p=players[id];
          if(!m.visible||!p||p.dead||p.isDummy||id===own.target||own.tripped.has(id)||friendlyFireBlocked(id)||resolveBot(id)?.boss)continue;
          foot.copy(m.position);foot.y+=.65;line.closestPointToPoint(foot,true,closest);
          if(closest.distanceToSquared(foot)>.65**2||!hasLineOfSight(start.x,start.z,closest.x,closest.z,start.y,closest.y))continue;
          own.tripped.add(id);
          if(socket.connected)socket.emit('harpoonTrip',{id:own.id,targetId:id});
          else window.PVP_RAGDOLL?.knockdown(id);
        }
      }
    }
    for(const [id,s] of remotes){
      const source=remoteMeshes[s.ownerId];
      if(!source||players[s.ownerId]?.dead||s.epoch!==matchEpoch){remove(s);remotes.delete(id);continue;}
      const target=s.target&&remoteMeshes[s.target];if(target&&!players[s.target]?.dead)s.point.copy(target.position).add(s.offset);
      draw(s,source.position.clone().add(new THREE.Vector3(0,1.1,0)));
    }
  }
  function place(entry){
    const p=players[entry.id];if(!p)return;
    const eyeY=entry.y+(entry.fromBot ? .65 : 0), feetY=eyeY-1.65;
    Object.assign(p,{x:entry.x,y:p.isBot?feetY+1:eyeY,z:entry.z,_snaps:[]});
    if(entry.id===myId){
      window.PVP_RAGDOLL?.resetLocal();camera.position.set(entry.x,eyeY,entry.z);
      playerYVel=0;slamState=null;_extVel.x=_extVel.z=0;lastPlayerPos.copy(camera.position);
      playSoundEvent('air_launch',{volume:.7,minGap:90});flashScreen('rgba(112,233,219,.35)',180);
    }else{
      const bot=resolveBot(entry.id),mesh=remoteMeshes[entry.id];
      if(mesh){window.PVP_RAGDOLL?.reset(mesh);mesh.visible=true;mesh.position.set(entry.x,feetY,entry.z);}
      if(bot)Object.assign(bot,{x:entry.x,y:feetY,z:entry.z,yVel:0,kbVX:0,kbVZ:0});
    }
  }
  function swap(b,hit){
    const p=players[hit.pid];
    if(!live()||!p||p.dead||p.isDummy||friendlyFireBlocked(hit.pid)||resolveBot(hit.pid)?.boss)return;
    paradoxEngineEvent('swap-start',b.skinLook?.skinId);
    if(socket.connected)socket.emit('swapGunHit',{id:b.id,targetId:hit.pid});
    else {
      const dest={id:myId,x:hit.mesh.position.x,y:hit.mesh.position.y+1.65,z:hit.mesh.position.z};
      place({id:hit.pid,x:camera.position.x,y:camera.position.y,z:camera.position.z});place(dest);
      paradoxEngineEvent('swap-complete',b.skinLook?.skinId);
    }
  }
  socket.on('harpoonState',data=>{
    if(data.ownerId===myId)return;
    const key=data.ownerId+'|'+data.id;
    remove(remotes.get(key));remotes.delete(key);
    if(!data.point||!remoteMeshes[data.ownerId])return;
    const point=v(data.point),target=remoteMeshes[data.targetId],dir=point.clone().sub(remoteMeshes[data.ownerId].position).normalize();
    const skin=players[data.ownerId]?.weaponSkin||null;
    remotes.set(key,{ownerId:data.ownerId,epoch:matchEpoch,point,line:rope(skin),bolt:makeBolt(point,dir,skin),target:data.targetId,offset:target?point.clone().sub(target.position):null});
  });
  socket.on('harpoonHaul',data=>{if(data)haul(data.botId,data);});
  socket.on('harpoonTripped',({id})=>{if(!players[id]?.dead)window.PVP_RAGDOLL?.knockdown(id);});
  socket.on('weaponSwap',({positions})=>{
    if(!gameStarted||inLobby||!Array.isArray(positions))return;
    positions.forEach(place);
    if(positions[0]?.id===myId)paradoxEngineEvent('swap-complete');
  });
  window.PVP_TETHER_WEAPONS={fired,latch,recall,reel,reelHold,step,swap,clear,get winching(){return winch;},get deployed(){return bolts.size>0;},get full(){return bolts.size>=capacity();},get latched(){return [...bolts.values()].some(b=>b.phase==='latched');}};
  eachFrame('tether weapons',step,'fission discs');
})();
