/* Jointed bodies use the vendored MIT-licensed cannon-es 0.20.0 engine. */
(function () {
  'use strict';
  let C=null,physics=null,map=null,lastBlast=null,accumulator=0,ticks=0;
  const active=[],resting=[],statics=new Map();
  const ready=import('./vendor/cannon-es.js').then(module=>{C=module;}).catch(error=>console.warn('[ragdoll] physics unavailable',error));
  const vec=p=>new C.Vec3(p.x,p.y,p.z);
  function setup(point){
    if(!physics||map!==activeMapName){const latest=lastBlast;clear();lastBlast=latest;map=activeMapName;physics=new C.World({gravity:new C.Vec3(0,-22,0),allowSleep:true});physics.broadphase=new C.SAPBroadphase(physics);physics.solver.iterations=12;
      physics.defaultContactMaterial.friction=.65;physics.defaultContactMaterial.restitution=.08;
      const ground=MAP_VOID[activeMapName];
      if(!ground){const floor=new C.Body({mass:0,collisionFilterGroup:1});floor.addShape(new C.Plane());floor.quaternion.setFromEuler(-Math.PI/2,0,0);physics.addBody(floor);}
      else for(const r of ground.rects||[{x0:-ground.halfX,x1:ground.halfX,z0:-ground.halfZ,z1:ground.halfZ}])staticBox({min:{x:r.x0,y:-.4,z:r.z0},max:{x:r.x1,y:0,z:r.z1}},true);
    }
    for(const box of wallColliders){
      if(statics.has(box)||box.max.x<point.x-24||box.min.x>point.x+24||box.max.z<point.z-24||box.min.z>point.z+24)continue;
      staticBox(box);
    }
  }
  function staticBox(box,terrain=false){
    const size=new C.Vec3((box.max.x-box.min.x)/2,(box.max.y-box.min.y)/2,(box.max.z-box.min.z)/2);
    if(size.x<.005||size.y<.005||size.z<.005)return;
    const body=new C.Body({mass:0,shape:new C.Box(size),collisionFilterGroup:1});body._terrain=terrain;body.position.set((box.max.x+box.min.x)/2,(box.max.y+box.min.y)/2,(box.max.z+box.min.z)/2);physics.addBody(body);statics.set(box,body);
  }
  function release(entry,restore=false){
    const list=entry.settled?resting:active,i=list.indexOf(entry);if(i<0)return;list.splice(i,1);
    scene.remove(entry.visual);if(!entry.settled){for(const joint of entry.joints)physics?.removeConstraint(joint);for(const part of entry.parts)physics?.removeBody(part.body);}
    entry.visual.traverse(node=>{if(node.isSkinnedMesh)node.skeleton.dispose();});
    if(entry.source._ragdoll===entry){entry.source._ragdoll=null;if(restore&&!entry.dead)entry.source.visible=true;}
    if(entry.owned)disposeBody(entry.source);
  }
  function clear(){for(const entry of [...active,...resting])release(entry,!entry.dead);physics=null;map=null;statics.clear();accumulator=0;lastBlast=null;}
  function settle(entry){
    const i=active.indexOf(entry);if(i<0)return;active.splice(i,1);
    for(const joint of entry.joints)physics.removeConstraint(joint);
    for(const part of entry.parts)physics.removeBody(part.body);
    entry.settled=true;resting.push(entry);
  }
  function create(source,id,dead,velocity,persistent=false){
    if(!C||!source?._rig)return null;
    let entry=source._ragdoll;
    if(entry){if(dead){entry.dead=true;entry.life=Math.max(entry.life,entry.age+4);}return entry;}
    setup(source.position);
    // Low Effects keeps articulated hips/shoulders without simulating every
    // finger-sized segment. A single upright box could balance on its feet.
    const simple=persistent&&(window.PVP_BATTLE_SIM?.lowEffects||active.filter(e=>!e.simple).length>=24);
    const limit=persistent?300:8;
    while(active.length>=limit){const oldest=active[0];if(oldest.persistent)settle(oldest);else recover(oldest);}
    source.updateWorldMatrix(true,true);
    const visual=source.clone(true),sourceNodes=[],cloneNodes=[],mapping=new Map();source.traverse(n=>sourceNodes.push(n));visual.traverse(n=>cloneNodes.push(n));sourceNodes.forEach((n,i)=>mapping.set(n,cloneNodes[i]));
    // Three's clone keeps the original skeleton. A ragdoll must follow its own joints.
    for(const n of sourceNodes)if(n.isSkinnedMesh){
      const own=mapping.get(n);own.frustumCulled=false;if(n.userData.outline)own.visible=false;      // (it flies away from where it stood; nobody's side matters now)
      mapping.get(n).bind(new THREE.Skeleton(n.skeleton.bones.map(b=>mapping.get(b)),n.skeleton.boneInverses),n.bindMatrix);
    }
    const rig=source._rig,parts=[],byName={},joints=[];visual.visible=true;visual._ragdollVisual=true;scene.add(visual);visual.updateWorldMatrix(true,true);
    for(const n of [...cloneNodes])if(n.isSprite)n.removeFromParent();
    // Gear follows its existing head/chest instead of being left at the old standing position.
    for(const n of [rig.neck])if(n&&mapping.get(n))mapping.get(rig.torso).attach(mapping.get(n));
    const B=BODY;
    const spin=velocity.length()>3?new C.Vec3((Math.random()<.5?-1:1)*5,(Math.random()-.5)*2,(Math.random()-.5)*5):new C.Vec3(.5,0,.4);
    const defs=[['pelvis',B.pelvisW,B.pelvisH,B.chestD,5,0,0],['torso',B.chestW,B.torsoH,B.chestD,8,0,0],['head',B.headHalfW*2,B.headH,B.headHalfD*2,3,0,0]];
    for(const side of ['L','R'])defs.push(['arm'+side,B.upperArmW,B.upperArm,B.upperArmW,2,-B.upperArm/2,0],['elbow'+side,B.foreArmW,B.foreArm,B.foreArmW,1.5,-B.foreArm/2,0],['wrist'+side,B.handW,B.handH,B.handW,.6,-B.handH/2,0],['leg'+side,B.thighW,B.thigh,B.thighD,3,-B.thigh/2,0],['knee'+side,B.shinW,B.shin,B.shinD,2,-B.shin/2,0],['foot'+side,B.bootW,B.bootH,B.bootD,1,-B.bootH/2,B.bootZ]);
    for(const [name,w,h,d,mass,oy,oz] of defs){
      if(simple&&/^(elbow|wrist|knee|foot)/.test(name))continue;
      const original=rig[name],node=mapping.get(original);if(!node)continue;
      const offset=new THREE.Vector3(0,oy,oz),center=original.localToWorld(offset.clone()),q=original.getWorldQuaternion(new THREE.Quaternion());
      const body=new C.Body({mass,shape:new C.Box(new C.Vec3(w*.48,h*.48,d*.48)),linearDamping:.15,angularDamping:.55,collisionFilterGroup:2,collisionFilterMask:1,sleepSpeedLimit:.18,sleepTimeLimit:.7});
      body.position.copy(vec(center));body.quaternion.set(q.x,q.y,q.z,q.w);body.velocity.copy(vec(velocity));body.angularVelocity.set(spin.x+(Math.random()-.5),spin.y,spin.z+(Math.random()-.5));physics.addBody(body);
      const part={name,node,body,offset};parts.push(part);byName[name]=part;
    }
    if(simple){
      // Keep the original bent limb pose, but fit separate collision shapes to
      // each segment instead of an oversized box spanning empty space.
      for(const [name,w,h,d,mass,oy,oz] of defs){
        const base=name.replace(/^(elbow|wrist)/,'arm').replace(/^(knee|foot)/,'leg');
        if(base===name||!byName[base]||!rig[name])continue;
        const part=byName[base],original=rig[name],center=vec(original.localToWorld(new THREE.Vector3(0,oy,oz))),q=original.getWorldQuaternion(new THREE.Quaternion());
        const rotation=part.body.quaternion.conjugate().mult(new C.Quaternion(q.x,q.y,q.z,q.w));
        part.body.addShape(new C.Box(new C.Vec3(w*.48,h*.48,d*.48)),part.body.pointToLocalFrame(center),rotation);
        part.body.mass+=mass;part.body.updateMassProperties();
      }
    }
    function join(a,b,anchorNode,angle=1.3){
      const A=byName[a]?.body,B=byName[b]?.body;if(!A||!B||!anchorNode)return;
      const p=vec(anchorNode.getWorldPosition(new THREE.Vector3()));
      const joint=new C.ConeTwistConstraint(A,B,{pivotA:A.pointToLocalFrame(p),pivotB:B.pointToLocalFrame(p),axisA:new C.Vec3(0,1,0),axisB:new C.Vec3(0,1,0),angle,twistAngle:.8,maxForce:60000,collideConnected:false});physics.addConstraint(joint);joints.push(joint);
    }
    join('pelvis','torso',rig.pelvis,.5);join('torso','head',rig.neck,.65);
    for(const side of ['L','R']){join('torso','arm'+side,rig['arm'+side],1.8);join('arm'+side,'elbow'+side,rig['elbow'+side],1.7);join('elbow'+side,'wrist'+side,rig['wrist'+side],.7);join('pelvis','leg'+side,rig['leg'+side],1.3);join('leg'+side,'knee'+side,rig['knee'+side],1.5);join('knee'+side,'foot'+side,rig['foot'+side],.55);}
    // Break the balanced standing stance, even for a stationary, non-explosive
    // death. Opposing chest/hip motion starts a fall without launching a body.
    if(dead){
      const fall=new THREE.Vector3(velocity.x,0,velocity.z);
      if(fall.lengthSq()<.01)fall.set(0,0,1).applyQuaternion(source.getWorldQuaternion(new THREE.Quaternion()));
      fall.y=0;fall.normalize();
      byName.torso.body.velocity.x+=fall.x*1.8;byName.torso.body.velocity.z+=fall.z*1.8;
      byName.pelvis.body.velocity.x-=fall.x*.6;byName.pelvis.body.velocity.z-=fall.z*.6;
    }
    entry={id,source,visual,parts,joints,byName,dead,owned:false,age:0,life:persistent?Infinity:dead?5:3.5,persistent,simple};source._ragdoll=entry;source.visible=false;active.push(entry);return entry;
  }
  function sourceFor(id){
    if(id!==myId)return remoteMeshes[id];
    const mesh=makePlayerMesh(currentUser?.username||'You',false,localPlayerTeam(),mySkin||'default',{hair:myHair});
    mesh.position.copy(camera.position);mesh.position.y-=window._crouchEye||1.65;mesh.rotation.y=euler.y+Math.PI;return mesh;
  }
  function death(id,weaponId,opts={}){
    if(!C)return false;
    const previous=[...active,...resting].find(e=>e.id===id);if(previous){previous.dead=true;previous.life=Math.max(previous.life,previous.age+4);return true;}
    const source=sourceFor(id);if(!source||(!source.visible&&id!==myId))return false;
    const bot=resolveBot(id),velocity=new THREE.Vector3(bot?.kbVX||0,Math.max(0,bot?.yVel||0),bot?.kbVZ||0);
    const info=_killInfo[id],weapon=info?.weapon||weaponId||'',base=weapon.replace(/_splash$/,''),explosive=EXPLOSIVE_KINDS.has(projectileKind(base,projectileWeaponSpec(base)))||/^(frag|c4|satchel|explosive_barrel|tac_nuke|antimatter_bomb|mega_nuke|firecracker|airburst|mortar)(_|$)/.test(weapon)||info?.cause==='hazard'&&/bomb|explos|air.?raid|mortar/i.test(info.label||'');
    if(explosive){
      const recent=lastBlast&&performance.now()-lastBlast.time<500&&source.position.distanceTo(lastBlast.pos)<lastBlast.radius;
      const killer=players[info?.killer],origin=recent?lastBlast.pos:new THREE.Vector3(killer?.x??source.position.x-1,source.position.y-.5,killer?.z??source.position.z);
      const kick=impulse(origin,source.position.clone().add(new THREE.Vector3(0,.3,0)),24,recent?lastBlast.radius:100);if(kick)velocity.add(kick);
    }
    if(velocity.length()<.5)velocity.set((Math.random()-.5)*1.8,.7,(Math.random()-.5)*1.8);
    const persistent=!!opts.persistent&&window.PVP_BATTLE_SIM?.active&&id.startsWith('sim_');
    const entry=create(source,id,true,velocity,persistent);if(entry){entry.explosive=!!explosive;if(id===myId){entry.owned=true;exitSpectator();stopSocialView();if(PLAYER_VIEW.actor)PLAYER_VIEW.actor.visible=false;}}return !!entry;
  }
  function impulse(pos,point,power,radius){const away=point.clone().sub(pos),d=away.length();if(d>=radius)return null;away.y=Math.max(.7,away.y);return away.normalize().multiplyScalar(power*(1-d/radius));}
  function blast(pos,radius=BLAST_RADIUS){
    if(!C||!gameStarted||inLobby)return;lastBlast={pos:pos.clone(),radius,time:performance.now()};
    // Surviving a blast keeps ordinary knockback and control, never a knockdown.
    for(const entry of active){if(!entry.dead||!entry.explosive||entry.age>.75)continue;const p=entry.byName.pelvis.body.position,kick=impulse(pos,new THREE.Vector3(p.x,p.y,p.z),24,radius);if(kick)for(const part of entry.parts){part.body.wakeUp();part.body.velocity.vadd(vec(kick),part.body.velocity);const speed=part.body.velocity.length();if(speed>30)part.body.velocity.scale(30/speed,part.body.velocity);}}
  }
  function recover(entry){
    if(entry.dead){release(entry,false);return;}
    const b=entry.byName.pelvis.body,p=new THREE.Vector3(b.position.x,b.position.y,b.position.z);
    const ground=botGroundYAt(p.x,p.z,Math.max(0,p.y-.4),1.2,4),[x,z]=resolvePosCollisions(p.x,p.z,ground);
    const bot=resolveBot(entry.id);
    if(entry.id===myId){camera.position.set(x,ground+1.65,z);playerYVel=0;slamState=null;_extVel.x=_extVel.z=0;window._blastCarry=false;window._crouchEye=1.65;lastPlayerPos.copy(camera.position);}
    else {entry.source.position.set(x,ground,z);if(bot){bot.x=x;bot.z=z;bot.y=ground;bot.yVel=0;bot.kbVX=bot.kbVZ=0;}}
    release(entry,true);
    if(entry.id===myId&&(isOutOfBoundsXZ(x,z)||!floorExistsAt(x,z)))killLocalOutOfBounds();
    else if(bot&&isBotOutOfBoundsXZ(x,z))killBotOutOfBounds(bot);
  }
  // The hills are no walls the physics knows: whatever part would sink into them stays on top, and slides less.
  function onTheLand(){
    const land=MAP_TERRAIN[activeMapName];if(!land)return;
    for(const entry of active)for(const {body:b} of entry.parts){
      const p=b.position,v=b.velocity,y=land(p.x,p.z)+.1;if(p.y>=y||p.y<y-2.5)continue;
      p.y=y;v.y=Math.max(v.y,22/60);v.x*=.86;v.z*=.86;b.angularVelocity.scale(.86,b.angularVelocity);
    }
  }
  function tick(dt){
    if(!physics||!active.length||window.PVP_UNDERWORLD?.paused||window.PVP_BACKROOMS?.paused)return;
    if(++ticks%15===0){const colliders=new Set(wallColliders);for(const [box,body] of statics)if(!body._terrain&&!colliders.has(box)){physics.removeBody(body);statics.delete(box);}}      // (walls that are gone, four times a second)
    accumulator+=Math.min(.05,dt);let steps=0;while(accumulator>=1/60&&steps++<3){physics.step(1/60);onTheLand();accumulator-=1/60;}
    const q=new THREE.Quaternion(),p=new THREE.Vector3(),offset=new THREE.Vector3(),parentQ=new THREE.Quaternion();
    for(const entry of [...active]){
      entry.age+=dt;
      for(const part of entry.parts){
        q.set(part.body.quaternion.x,part.body.quaternion.y,part.body.quaternion.z,part.body.quaternion.w);offset.copy(part.offset).applyQuaternion(q);p.set(part.body.position.x,part.body.position.y,part.body.position.z).sub(offset);
        part.node.parent.updateWorldMatrix(true,false);part.node.position.copy(part.node.parent.worldToLocal(p));part.node.parent.getWorldQuaternion(parentQ);part.node.quaternion.copy(parentQ.invert().multiply(q));part.node.updateWorldMatrix(false,true);
      }
      const root=entry.byName.pelvis.body,bot=resolveBot(entry.id);
      if(entry.id===myId){const eye=viewCamera();if(eye){camera.position.copy(eye.position);camera.quaternion.copy(eye.quaternion);}}
      if(!entry.dead){
        if(entry.id===myId){camera.position.set(root.position.x,root.position.y+.8,root.position.z);shooting=false;}
        else {entry.source.position.set(root.position.x,root.position.y-.8,root.position.z);if(bot){bot.x=root.position.x;bot.z=root.position.z;bot.y=root.position.y-.8;if(players[entry.id])Object.assign(players[entry.id],{x:bot.x,y:bot.y+1.65,z:bot.z});}}
      }
      if(entry.persistent&&entry.age>1.5&&entry.parts.every(p=>p.body.sleepState===C.Body.SLEEPING))settle(entry);
      else if(entry.age>entry.life||root.position.y < -80||!entry.dead&&entry.age>1.2&&entry.parts.every(p=>p.body.sleepState===C.Body.SLEEPING))recover(entry);
    }
  }
  const followCamera=new THREE.PerspectiveCamera(75,1,.04,1000);
  function hit(mesh,start,end,radius=0){
    const entry=mesh?._ragdoll;if(!entry||entry.dead)return null;
    const direction=end.clone().sub(start),length=direction.length();if(length<1e-6)return null;direction.normalize();let best=null;
    for(const part of entry.parts){
      const b=part.body,q=new THREE.Quaternion(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w).invert(),center=new THREE.Vector3(b.position.x,b.position.y,b.position.z),half=b.shapes[0].halfExtents;
      const origin=start.clone().sub(center).applyQuaternion(q),dir=direction.clone().applyQuaternion(q),ray=new THREE.Ray(origin,dir),box=new THREE.Box3(new THREE.Vector3(-half.x-radius,-half.y-radius,-half.z-radius),new THREE.Vector3(half.x+radius,half.y+radius,half.z+radius));
      const p=box.containsPoint(origin)?origin:ray.intersectBox(box,new THREE.Vector3());if(!p)continue;const distance=p.distanceTo(origin);if(distance>length||best&&distance>=best.t*length)continue;
      best={t:distance/length,pos:start.clone().addScaledVector(direction,distance),headshot:part.name==='head',miss:0};
    }return best;
  }
  function viewCamera(){
    const entry=localCameraEntry();if(!entry)return null;
    const head=entry.byName.head,b=head.body;
    if(entry.dead&&entry.age>.35){                                     // down: look at yourself from a few steps off, not into the ground
      const at=entry.byName.torso.body.position,target=new THREE.Vector3(at.x,at.y+.45,at.z),from=turn=>new THREE.Vector3(Math.sin(euler.y+turn)*3.2,1.9,Math.cos(euler.y+turn)*3.2);
      if(!entry.backFrom){entry.backFrom=followCamera.position.clone();let best=0;for(const turn of [0,.8,-.8,1.6,-1.6,2.4,-2.4,3.1]){const room=roomBehind(target,from(turn));if(room>best+.3){best=room;entry.turn=turn;}}}      // (from the side where there is room)
      const offset=from(entry.turn||0),goal=target.clone().add(offset.setLength(roomBehind(target,offset)));
      followCamera.position.copy(entry.backFrom).lerp(goal,THREE.MathUtils.smoothstep(entry.age,.35,.9));followCamera.lookAt(target);head.node.scale.setScalar(1);
      return followCamera;
    }
    const q=new THREE.Quaternion(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w);
    followCamera.position.set(b.position.x,b.position.y,b.position.z).add(new THREE.Vector3(0,.02,BODY.headHalfD+.035).applyQuaternion(q));
    followCamera.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),euler.x));
    head.node.scale.setScalar(.001);followCamera.aspect=camera.aspect;followCamera.fov=camera.fov;followCamera.updateProjectionMatrix();return followCamera;
  }
  function localCameraEntry(){
    if(window.PVP_KILLER_VIEW||match?.over)return null;              // watching whoever killed you, or the last hit of the match (a blast can have thrown you over the roofs)
    const entry=active.find(e=>e.id===myId);if(!entry)return null;
    if(entry.dead && entry.age>=2.8 && (match?.type==='elim' && match.roundActive || match?.cfg?.squad) && !match.over && getLiveAllies().length)return null;
    return entry;
  }
  function knockdown(id){
    if(!C||players[id]?.dead||resolveBot(id)?.boss||active.some(e=>e.id===id))return false;
    const source=sourceFor(id);if(!source||!source.visible)return false;
    const dir=new THREE.Vector3(Math.sin(source.rotation.y)*3,.55,Math.cos(source.rotation.y)*3);
    const entry=create(source,id,false,dir);if(!entry)return false;
    entry.life=1.35;entry.owned=id===myId;return true;
  }
  window.PVP_RAGDOLL={ready,death,knockdown,blast,tick,clear,viewCamera,hit,reset:mesh=>{if(mesh?._ragdoll)release(mesh._ragdoll,false);},resetLocal:()=>{for(const e of [...active])if(e.id===myId)release(e,false);},get entries(){return [...active,...resting];},get controlling(){return !!localCameraEntry();}};
  eachFrame('ragdoll',tick,'equipment-sway-reset');
})();
