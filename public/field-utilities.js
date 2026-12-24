(function(){
  const entries=new Map(),flights=[],closing=[];
  const positions=new Map();
  const specs=PVP_FIELD_RULES.specs;
  let serial=0,lastX=0,lastZ=0;
  const online=()=>socket.connected&&!window.PVP_BATTLE_SIM?.active;
  const clock=()=>window.PVP_BATTLE_SIM?.active?window.PVP_BATTLE_SIM.now:Date.now();
  function dispose(mesh){
    scene.remove(mesh);
    const materials=new Set();mesh.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material);});
    materials.forEach(m=>m.dispose());
  }
  function remove(id,snap=false){const e=entries.get(id);if(e){entries.delete(id);if(snap||e.mesh.userData.padBusy?.())closing.push({mesh:e.mesh,t:0});else dispose(e.mesh);}}
  function place(field){
    remove(field.id);const mesh=buildFieldUtilityWorld(field.kind);
    window.PVP_BLACKOUT?.deployed(mesh,field.kind,field.ownerId);
    mesh.name='field-'+field.kind;mesh.userData.fieldId=field.id;
    mesh.position.set(field.x,field.y,field.z);if(field.kind==='bounce_pad')sit(mesh,field);scene.add(mesh);
    entries.set(field.id,{field,mesh,pending:0,cooldown:0,grow:field.kind==='bounce_pad'?0:1});
  }
  const UP=new THREE.Vector3(0,1,0);
  const facing=f=>f.kind==='bounce_pad'?new THREE.Vector3(f.nx??0,f.ny??1,f.nz??0):UP;                 // the way its surface faces
  // A pad's top faces out of its surface. On a wall the arrows point up; on a floor or a ceiling, the way its owner was facing.
  function sit(mesh,f){
    const y=facing(f).clone().normalize();
    const to=Math.abs(y.y)>.5?new THREE.Vector3(-Math.sin(f.yaw||0),0,-Math.cos(f.yaw||0)):new THREE.Vector3(0,1,0);
    const z=to.addScaledVector(y,-to.dot(y)).normalize().negate(),x=new THREE.Vector3().crossVectors(y,z);
    mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
  }
  // The nearest wall, floor or ceiling along `dir`, and the way it faces.
  function surface(origin,dir,range){
    let best=null,near=range;
    const ray=new THREE.Ray(origin,dir),hit=new THREE.Vector3();
    for(const box of wallColliders){
      if(box.containsPoint(origin)||!ray.intersectBox(box,hit))continue;
      const d=hit.distanceTo(origin);
      if(d<near){near=d;best={point:hit.clone(),n:boxFaceNormal(box,hit)};}
    }
    if(dir.y<-.02){                                                  // ground that is not a box: the floor, ramps, raised terrain
      const floorAt=d=>{
        const p=origin.clone().addScaledVector(dir,d),g=getGroundEyeY(p.x,p.z,p.y+PLAYER_EYE_HEIGHT+.25)-PLAYER_EYE_HEIGHT;
        return g>-1000&&p.y<=g+.01&&floorExistsAt(p.x,p.z)?new THREE.Vector3(p.x,g,p.z):null;
      };
      for(let d=.2;d<near+.2;d+=.2){
        if(!floorAt(d))continue;
        let lo=d-.2,hi=d;for(let i=0;i<7;i++){const mid=(lo+hi)/2;if(floorAt(mid))hi=mid;else lo=mid;}
        if(hi<near){near=hi;best={point:floorAt(hi),n:UP.clone()};}
        break;
      }
    }
    if(best&&best.n.dot(dir)>0)best.n.negate();
    return best;
  }
  // The jump pad is not thrown: it goes straight onto what you are looking at. (A bot puts one on the floor just ahead of it.)
  function stick(kind,bot){
    const origin=bot?new THREE.Vector3(bot.x,(bot.y||0)+1.4,bot.z):camera.position.clone();
    const dir=bot?new THREE.Vector3(-Math.sin(bot.rotY||0)*3,-1.4,-Math.cos(bot.rotY||0)*3).normalize():new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).normalize();
    const at=surface(origin,dir,specs[kind].reach);
    if(!at){if(!bot)showAnnouncement('JUMP PAD','Aim at a surface','#39bdff',700);return false;}
    const p=at.point,n=at.n;
    if(Math.abs(n.y)<.5){                                            // on a wall: not half sunk into the floor
      const g=getGroundEyeY(p.x+n.x*.45,p.z+n.z*.45,p.y+PLAYER_EYE_HEIGHT)-PLAYER_EYE_HEIGHT;
      if(g>-1000&&p.y<g+.8)p.y=g+.8;
    }
    const d={kind,x:p.x,y:p.y,z:p.z,nx:n.x,ny:n.y,nz:n.z,yaw:bot?bot.rotY||0:camera.rotation.y};
    if(online())socket.emit('placeFieldUtility',{...d,botId:bot?.id});
    else{
      const ownerId=bot?.id||myId,mine=[...entries.values()].filter(e=>e.field.kind===kind&&e.field.ownerId===ownerId);
      while(mine.length>=specs[kind].active)remove(mine.shift().field.id);
      place({...d,id:'field_'+(++serial),ownerId,remaining:1,hp:0,until:0,ready:clock()+250});
    }
    return true;
  }
  // Is this body on it? (a.y is the feet.)
  function touching(f,s,a){
    const n=facing(f);
    if(n.y>.5)return Math.abs(a.y-f.y)<=.4&&Math.hypot(a.x-f.x,a.z-f.z)<=s.radius;
    if(n.y<-.5){const gap=f.y-(a.y+1.75);return gap>-.35&&gap<.5&&Math.hypot(a.x-f.x,a.z-f.z)<=s.radius;}
    const rx=a.x-f.x,rz=a.z-f.z,out=rx*n.x+rz*n.z,along=Math.abs(rx*n.z-rz*n.x);
    return out>-.15&&out<.8&&along<=s.radius&&Math.abs(a.y+.9-f.y)<=1.35;
  }
  function launch(target,dx,dz,f){
    const n=f?facing(f):UP;
    let up,vx,vz;
    if(n.y>.5){const force=PVP_FIELD_RULES.launch(GRAVITY);up=force.up;vx=dx*force.forward;vz=dz*force.forward;}             // floor: up and onward
    else if(n.y<-.5){up=-PVP_FIELD_RULES.launchDown(GRAVITY);vx=dx*4;vz=dz*4;}                                                // ceiling: down
    else{const force=PVP_FIELD_RULES.launchWall(GRAVITY);up=force.up;vx=n.x*force.out;vz=n.z*force.out;}                      // wall: off it
    if(target.id===myId){
      slamState={vel:up,type:'pad'};playerYVel=0;airTime=0;
      _extVel.x=vx;_extVel.z=vz;
      window._blastCarry=true;window._blastCarryGround=0;
    }else{
      target.yVel=up;target.kbVX=vx;target.kbVZ=vz;target._padFlight=true;
    }
  }
  function effect(d){
    const target=d.targetId===myId?{id:myId}:gameBots.find(b=>b.id===d.targetId);
    if(!target)return;
    if(d.kind==='bounce_pad'){const e=entries.get(d.id);e?.mesh.userData.padBurst?.();launch(target,d.dx,d.dz,e?.field);}
    else if(target.id===myId){
      playerRootedUntil=Math.max(playerRootedUntil,Date.now()+specs.bear_trap.rootMs);
      thornRootedUntil=Math.max(thornRootedUntil,playerRootedUntil);
      _extVel.x=0;_extVel.z=0;
    }else{
      target._rootUntil=Math.max(target._rootUntil||0,(window.PVP_BATTLE_SIM?.active?window.PVP_BATTLE_SIM.now:Date.now())+specs.bear_trap.rootMs);
      target.kbVX=0;target.kbVZ=0;
    }
  }
  function deploy(kind,bot){
    if(!specs[kind])return;
    if(kind==='bounce_pad')return stick(kind,bot);
    const yaw=bot?.rotY??camera.rotation.y,dist=1.1;
    const start=new THREE.Vector3(bot?.x??camera.position.x,bot?bot.y+.7:camera.position.y-.35,bot?.z??camera.position.z);
    const end=start.clone().add(new THREE.Vector3(-Math.sin(yaw)*dist,0,-Math.cos(yaw)*dist));
    const ray=new THREE.Ray(start,end.clone().sub(start).normalize());
    for(const box of wallColliders){
      const hit=ray.intersectBox(box,new THREE.Vector3());
      if(hit&&hit.distanceTo(start)<end.distanceTo(start))end.copy(hit).addScaledVector(ray.direction,-.5);
    }
    if(!floorExistsAt(end.x,end.z))return;
    end.y=getGroundEyeY(end.x,end.z,start.y+PLAYER_EYE_HEIGHT)-PLAYER_EYE_HEIGHT;
    const mesh=buildFieldUtilityWorld(kind);window.PVP_BLACKOUT?.deployed(mesh,kind,bot?.id||myId);mesh.scale.setScalar(.55);scene.add(mesh);
    flights.push({kind,bot,start,end,mesh,t:0,epoch:matchEpoch});
  }
  function enemy(owner,target){
    if(owner===target.id)return false;
    const a=gameBots.find(b=>b.id===owner)||players[owner];
    const b=target.id===myId?players[myId]:target;
    if(!a||!b)return owner!==target.id;
    return !a.team||!b.team||a.team!==b.team;
  }
  function unobstructed(f,a){
    const n=facing(f),start=new THREE.Vector3(f.x,f.y,f.z).addScaledVector(n,.35),end=new THREE.Vector3(a.x,a.y+(n.y>.5?.35:.9),a.z);
    const length=start.distanceTo(end);if(length<.01)return true;
    const ray=new THREE.Ray(start,end.sub(start).normalize());
    return !wallColliders.some(box=>{const hit=ray.intersectBox(box,new THREE.Vector3());return hit&&hit.distanceTo(start)<length;});
  }
  function step(dt){
    if(!entries.size&&!flights.length&&!closing.length){positions.clear();lastX=camera.position.x;lastZ=camera.position.z;return;}
    const now=clock();
    for(let i=closing.length-1;i>=0;i--){
      const c=closing[i];c.t+=dt;
      for(const jaw of c.mesh.children)if(jaw.userData.trapSide)jaw.rotation.z=-jaw.userData.trapSide*Math.min(1,c.t/.12)*1.15;
      c.mesh.userData.padTick?.(dt,false);
      if(c.t>(c.mesh.userData.padTick?.8:.35)){dispose(c.mesh);closing.splice(i,1);}
    }
    for(let i=flights.length-1;i>=0;i--){
      const f=flights[i];f.t+=dt;
      if(f.epoch!==matchEpoch){dispose(f.mesh);flights.splice(i,1);continue;}
      const t=Math.min(1,f.t/.18);
      f.mesh.position.lerpVectors(f.start,f.end,t);f.mesh.position.y+=Math.sin(t*Math.PI)*.8;
      f.mesh.rotation.y=t*Math.PI*2;
      if(t<1)continue;
      dispose(f.mesh);flights.splice(i,1);
      const d={kind:f.kind,x:f.end.x,y:f.end.y,z:f.end.z};
      if(online())socket.emit('placeFieldUtility',{...d,botId:f.bot?.id});
      else place({...d,id:'field_'+(++serial),ownerId:f.bot?.id||myId,remaining:specs[f.kind].launches||1,
        hp:specs[f.kind].hp||0,until:specs[f.kind].lifetime?now+specs[f.kind].lifetime:0,ready:now+250});
    }
    const dx=camera.position.x-lastX,dz=camera.position.z-lastZ;lastX=camera.position.x;lastZ=camera.position.z;
    const actors=gameBots.filter(b=>!b.dead);
    if(!isDead&&!inLobby&&!window.PVP_BATTLE_SIM?.active)actors.push({id:myId,x:camera.position.x,y:playerFeetY(),z:camera.position.z,dx,dz});
    const motion=new Map();
    for(const a of actors){
      const old=positions.get(a.id);
      motion.set(a.id,{x:a.dx??(old?a.x-old.x:0),z:a.dz??(old?a.z-old.z:0)});
      positions.set(a.id,{x:a.x,z:a.z});
    }
    const alive=new Set(actors.map(a=>a.id));
    for(const id of positions.keys())if(!alive.has(id))positions.delete(id);
    for(const [id,e] of entries){
      const f=e.field,s=specs[f.kind];
      if(f.until&&now>=f.until){remove(id);continue;}
      if(e.grow<1){e.grow=Math.min(1,e.grow+dt*6);e.mesh.scale.setScalar(.35+.65*e.grow);}                  // it snaps open where it lands
      e.mesh.userData.padTick?.(dt,actors.some(a=>Math.abs(a.y+.9-f.y)<2.3&&Math.hypot(a.x-f.x,a.z-f.z)<2.6));   // it lights up as somebody comes close
      if(now<f.ready||now<e.cooldown||now<e.pending)continue;
      for(const a of actors){
        if(!touching(f,s,a))continue;
        if(!unobstructed(f,a))continue;
        if(f.kind==='bear_trap'&&!enemy(f.ownerId,a))continue;
        const movement=motion.get(a.id),moving=Math.hypot(movement.x,movement.z)>.001;
        const yaw=a.id===myId?camera.rotation.y:a.rotY||0;
        const vx=moving?movement.x:-Math.sin(yaw),vz=moving?movement.z:-Math.cos(yaw);
        const len=Math.hypot(vx,vz),d={id,kind:f.kind,targetId:a.id,dx:len>.001?vx/len:0,dz:len>.001?vz/len:-1};
        e.pending=now+400;
        if(online())socket.emit('triggerFieldUtility',d);
        else{
          e.cooldown=now+800;if(f.kind!=='bounce_pad'||s.launches)f.remaining--;effect(d);
          if(f.kind==='bear_trap'){
            const owner=gameBots.find(b=>b.id===f.ownerId)||{id:f.ownerId};
            if(a.id===myId)damagePlayerDOT(s.damage,'bear_trap');
            else if(window.PVP_BATTLE_SIM?.active)window.PVP_BATTLE_SIM.damage(a,owner,s.damage,'bear_trap');
            else emitHit(a.id,'trap_'+id,'bear_trap',new THREE.Vector3(a.x,a.y,a.z));
          }
          if(f.remaining<=0)remove(id,f.kind==='bear_trap');
        }
        break;
      }
    }
  }
  function hitBullet(b,x,y,z,dx,dy,dz,stop=1){
    if(!entries.size)return false;
    const length=Math.hypot(dx,dy,dz);if(!length)return false;
    const ray=new THREE.Ray(new THREE.Vector3(x,y,z),new THREE.Vector3(dx,dy,dz).divideScalar(length));
    let nearest=null;
    for(const e of entries.values()){
      const f=e.field;if(f.kind!=='bear_trap')continue;
      const box=new THREE.Box3(new THREE.Vector3(f.x-.57,f.y,f.z-.45),new THREE.Vector3(f.x+.57,f.y+.3,f.z+.45));
      const hit=ray.intersectBox(box,new THREE.Vector3());
      if(hit&&hit.distanceTo(ray.origin)<=length*stop&&(!nearest||hit.distanceTo(ray.origin)<nearest.distance))nearest={e,hit,distance:hit.distanceTo(ray.origin)};
    }
    if(!nearest)return false;
    const f=nearest.e.field;
    if(b.isOwn||gameBots.some(bot=>bot.id===b.botId)){
      if(online())socket.emit('hitFieldUtility',{id:f.id,botId:b.botId,bulletId:b.id,weapon:b.weaponId,x:nearest.hit.x,y:nearest.hit.y,z:nearest.hit.z});
      else{f.hp-=getClientWeaponDamage(b.weaponId);if(f.hp<=0)remove(f.id);}
    }
    return true;
  }
  socket.on('fieldUtility',d=>{
    if(d.action==='place')place(d.field);
    else if(d.action==='remove')remove(d.id,d.snap);
    else if(d.action==='notYours')showAnnouncement('NOT YOURS YET','Get it in the shop first','#ffd24a',1400);
    else if(d.action==='trigger'){
      const e=entries.get(d.id);if(e){e.field.remaining=d.remaining;e.cooldown=Date.now()+800;}
      effect(d);
    }
  });
  function clear(){
    positions.clear();
    for(const id of entries.keys())remove(id);
    for(const f of flights)dispose(f.mesh);flights.length=0;
    for(const c of closing)dispose(c.mesh);closing.length=0;
    if(online())socket.emit('getFieldUtilities');
  }
  window.PVP_FIELD_UTILITIES={deploy,deployForBot:(bot,item)=>deploy(item.id,bot),step,hitBullet,clear};
  eachFrame('field utilities',step,'called in');
})();
