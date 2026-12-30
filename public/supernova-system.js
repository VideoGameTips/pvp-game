(()=>{
  'use strict';
  const R=window.PVP_SUPERNOVA_RULES,stars=new Map(),pending=new Map(),sparks=[];
  const sphere=new THREE.IcosahedronGeometry(1,2),ring=new THREE.TorusGeometry(1,.025,4,40),small=new THREE.IcosahedronGeometry(.10,0);
  const zero=new THREE.Vector3(),hit=new THREE.Vector3(),ray=new THREE.Ray();
  let epoch=matchEpoch,charge=null,hud=null,fill=null,label=null,hudReady=false;
  const surface=new THREE.ShaderMaterial({toneMapped:false,
    uniforms:{time:{value:0}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 p;uniform float time;
      float hash(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}
      float noise(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){vec3 q=p*5.+vec3(time*.25,-time*.32,time*.18);
        float n=noise(q+noise(q*1.7)*2.)*.65+noise(q*3.1+time*.25)*.35;
        vec3 c=mix(vec3(1.1,.18,.015),vec3(2.3,2.0,1.25),smoothstep(.28,.70,n));gl_FragColor=vec4(c,1.);}`} );
  function starMesh(){
    const g=new THREE.Group();g.name='supernova-star';
    const core=new THREE.Mesh(sphere,surface.clone());g.add(core);g.userData.core=core;
    const halo=new THREE.Mesh(sphere,new THREE.MeshBasicMaterial({color:0xff7839,transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));halo.scale.setScalar(1.45);g.add(halo);g.userData.halo=halo;
    for(let i=0;i<3;i++){
      const loop=new THREE.Mesh(ring,new THREE.MeshBasicMaterial({color:i===1?0xffe79a:0xff693b,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
      loop.scale.setScalar(1.2+i*.17);loop.rotation.set(i*.9,.6+i*.6,i);g.add(loop);
    }
    return g;
  }
  function waveMesh(){
    const g=new THREE.Group();g.name='supernova-expanding-blast';
    const body=new THREE.Mesh(sphere,new THREE.MeshBasicMaterial({color:0xff914a,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));g.add(body);
    for(let i=0;i<2;i++){const m=new THREE.Mesh(ring,new THREE.MeshBasicMaterial({color:i?0xffd98a:0xff5b43,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));m.rotation.x=i*Math.PI/2;g.add(m);}
    return g;
  }
  function dispose(g){g.removeFromParent();const mats=new Set();g.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m));});mats.forEach(m=>m.dispose());}
  function fizzle(at){
    const mesh=new THREE.Group(),mat=new THREE.MeshBasicMaterial({color:0xffba67,transparent:true,opacity:.9,toneMapped:false});
    for(let i=0;i<8;i++){const m=new THREE.Mesh(small,mat);m.userData.velocity=new THREE.Vector3(Math.cos(i*2.4),Math.sin(i*1.3),Math.sin(i*2.4)).multiplyScalar(3);mesh.add(m);}
    mesh.position.copy(at);scene.add(mesh);sparks.push({mesh,at:performance.now(),mat});
  }
  function chargeHud(k){
    if(!hud){
      hud=document.createElement('div');hud.id='supernova-charge';hud.style.cssText='position:fixed;left:50%;top:62%;transform:translateX(-50%);width:176px;text-align:center;color:#ffe0b0;font:12px monospace;pointer-events:none;z-index:100;';
      label=document.createElement('div');label.textContent='CHARGING STAR';fill=document.createElement('progress');fill.max=1;fill.style.cssText='width:176px;height:8px;accent-color:#ed6943;';hud.append(label,fill);document.body.appendChild(hud);
    }
    hud.style.display=k==null?'none':'block';if(k!=null){fill.value=k;if(hudReady!==(k>=1)){hudReady=k>=1;label.textContent=hudReady?'STAR READY':'CHARGING STAR';}}
  }
  function request(action,data={}){if(socket.connected)socket.emit('supernovaEvent',{action,...data});}
  function validCharge(c){return c.epoch===matchEpoch&&gameStarted&&match?.roundActive!==false&&!isDead&&!inLobby&&!KILLCAM.active&&!countdownActive&&!spectatorState&&!reloading&&activeSlot==='primary'&&currentWeaponIdx===c.idx&&weaponModels[c.idx]===c.model&&equipReady();}
  function cancel(){if(charge){request('cancel');charge=null;}if(hud)hud.style.display='none';}
  function release(cancelled=false){
    if(!charge)return;
    if(cancelled||!validCharge(charge)||performance.now()<charge.readyAt){cancel();return;}
    launch(charge);
  }
  function startCharge(){
    if(charge||pending.size||!socket.connected||!gameStarted||isDead||inLobby||reloading||currentWeapon.id!=='supernova')return;
    const pool=weaponAmmo[currentWeaponIdx];
    if(pool.ammo<=0){if(pool.reserve>0)startReload();else dryFire();return;}
    if(Date.now()-lastShot<R.reloadMs)return;
    broadcastHeldWeapon();cancelInspect();
    const id='nova_'+myId+'_'+Date.now();
    charge={id,idx:currentWeaponIdx,model:weaponModels[currentWeaponIdx],epoch:matchEpoch,start:performance.now(),readyAt:Infinity};
    request('charge',{id});chargeHud(0);playSoundEvent('blackhole_activate',{volume:.25,minGap:200});
  }
  function launch(c){
    const at=new THREE.Vector3();c.model.updateWorldMatrix(true,true);c.model._flash.getWorldPosition(at);
    if(!hasLineOfSight(camera.position.x,camera.position.z,at.x,at.z,camera.position.y,at.y)){cancel();dryFire();return;}
    const dir=camera.getWorldDirection(new THREE.Vector3()).normalize();
    pending.set(c.id,{idx:c.idx,epoch:c.epoch,at:performance.now()});
    request('launch',{id:c.id,x:at.x,y:at.y,z:at.z,dx:dir.x,dy:dir.y,dz:dir.z});
    charge=null;if(hud)hud.style.display='none';
  }
  function receive(d){
    if(!d||typeof d.phase!=='string')return;
    if(d.phase==='charging'){if(charge?.id===d.requestId)charge.readyAt=performance.now()+Math.max(0,d.readyIn||R.chargeMs);return;}
    if(d.phase==='denied'){if(charge?.id===d.requestId)cancel();pending.delete(d.requestId);return;}
    if(![d.x,d.y,d.z].every(Number.isFinite))return;
    if(d.phase==='flight'){
      if(stars.has(d.id))return;
      const receipt=pending.get(d.requestId);
      if(d.ownerId===myId&&receipt&&receipt.epoch===matchEpoch){
        const w=WEAPONS[receipt.idx],pool=weaponAmmo[receipt.idx];
        if(!adminInfiniteAmmoActive())pool.ammo=Math.max(0,pool.ammo-1);
        lastShot=Date.now();syncHeldAmmoModelForIndex(receipt.idx);matchNoteShot(w.id,1);expireSpawnShield();
        if(receipt.idx===currentWeaponIdx){ammo=pool.ammo;updateAmmoHUD();addRecoil(w);kickWeaponVisual(w,1);triggerMuzzleBlast(weaponModels[receipt.idx],{weapon:w,duration:160,scale:1.3});}
        if(match?.type==='range'){rangeNoteShot(w.id,1);updateMatchHUD();}
        pending.delete(d.requestId);
        if(GAMEPLAY_SETTINGS.autoReload&&pool.ammo<=0&&pool.reserve>0)setTimeout(()=>{if(receipt.idx===currentWeaponIdx&&!reloading&&weaponAmmo[receipt.idx].ammo===0)startReload();},160);
      }
      playSoundEvent('blackhole_activate',{position:new THREE.Vector3(d.x,d.y,d.z),volume:.55,minGap:0});
      const mesh=starMesh();mesh.position.set(d.x,d.y,d.z);mesh.scale.setScalar(R.starRadius);scene.add(mesh);
      stars.set(d.id,{...d,origin:{x:d.x,y:d.y,z:d.z},mesh,pos:mesh.position.clone(),prev:mesh.position.clone(),at:performance.now(),phase:'flight',hits:new Set(),epoch:matchEpoch});return;
    }
    const s=stars.get(d.id);if(!s)return;
    if(d.phase==='clear'||d.phase==='destroyed'){if(d.phase==='destroyed')fizzle(s.pos);dispose(s.mesh);stars.delete(d.id);return;}
    if(d.phase==='damaged'){s.hp=d.hp;s.mesh.userData.halo.material.opacity=.08+.10*Math.max(0,d.hp/R.starHp);return;}
    if(d.phase==='collapse'&&s.phase==='flight'){
      s.phase='collapse';s.at=performance.now();s.pos.set(d.x,d.y,d.z);s.mesh.position.copy(s.pos);playSoundEvent('blackhole_collapse',{position:s.pos,volume:.5,minGap:0});return;
    }
    if(d.phase==='wave'&&s.phase!=='wave'){
      dispose(s.mesh);s.phase='wave';s.at=performance.now();s.pos.set(d.x,d.y,d.z);s.mesh=waveMesh();s.mesh.position.copy(s.pos);scene.add(s.mesh);
      playSoundEvent('explosion',{position:s.pos,volume:.65,minGap:0});
    }
  }
  function candidate(from,to,sourceId,size=0){
    let best=null;
    for(const s of stars.values()){
      if(s.phase!=='flight'||s.ownerId===sourceId||friendlyFireBlocked(sourceId,s.ownerId))continue;
      const a=from.clone().sub(s.prev),b=to.clone().sub(s.pos),t=R.contact(a,b,zero,R.starRadius+Math.min(.25,size));
      if(t==null||best&&t>=best.t)continue;
      const at=from.clone().lerp(to,t);
      if(!hasLineOfSight(from.x,from.z,at.x,at.z,from.y,at.y))continue;
      best={s,t,at};
    }
    return best;
  }
  function intercept(b,from,to){
    if(!b.isOwn||b.visualOnly||b._cull||!stars.size)return false;
    const found=candidate(from,to,myId,b.size||0);if(!found)return false;
    request('intercept',{id:found.s.id,shotId:b.id,weapon:b.weaponId,x:found.at.x,y:found.at.y,z:found.at.z});
    spawnHitParticle(found.at);return true;
  }
  function rayShot(origin,dir,length,weapon){
    if(!stars.size)return false;
    const to=origin.clone().addScaledVector(dir,length),found=candidate(origin,to,myId);if(!found)return false;
    request('intercept',{id:found.s.id,weapon,x:found.at.x,y:found.at.y,z:found.at.z});
    _spawnAbilityBeam(origin,found.at,0xffd38a,.015,100);spawnHitParticle(found.at);return true;
  }
  function waveTargets(s,age){
    const radius=R.radius(age);
    function caught(id,at){
      if(s.hits.has(id)||id===s.ownerId||friendlyFireBlocked(id,s.ownerId)||at.distanceTo(s.pos)>radius+.5)return false;
      if(!hasLineOfSight(s.pos.x,s.pos.z,at.x,at.z,s.pos.y,at.y))return false;
      s.hits.add(id);return true;
    }
    if(!isDead&&caught(myId,camera.position.clone().add(new THREE.Vector3(0,-.6,0))))request('waveHit',{id:s.id,targetId:myId});
    for(const bot of gameBots){
      if(bot.dead||players[bot.id]?.isRangeTarget||players[bot.id]?.ownerId!==myId)continue;
      if(caught(bot.id,new THREE.Vector3(bot.x,(bot.y||0)+.9,bot.z)))request('waveHit',{id:s.id,targetId:bot.id});
    }
    if(s.ownerId===myId)for(const dummy of TRAINING_DUMMIES){
      const m=remoteMeshes[dummy.id];if(!m?.visible)continue;
      const at=m.position.clone().add(new THREE.Vector3(0,1,0));
      if(caught(dummy.id,at))handleDummyHit(dummy,m,{weaponId:'supernova',damage:R.damageAt(at.distanceTo(s.pos)),headshot:false},at);
    }
  }
  function step(dt){
    const time=performance.now();
    if(epoch!==matchEpoch){clear();return;}
    if(charge){
      if(!validCharge(charge)||!shooting||(!Number.isFinite(charge.readyAt)&&time-charge.start>6500))cancel();
      else chargeHud(Math.min(1,Math.max(0,1-(charge.readyAt-time)/R.chargeMs)));
    }
    for(const [id,p]of pending)if(time-p.at>5000)pending.delete(id);
    const model=currentWeapon?.id==='supernova'?weaponModels[currentWeaponIdx]:null;
    if(model?._novaCore){
      const k=charge?Math.min(1,(time-charge.start)/R.chargeMs):0;
      model._novaCore.scale.setScalar(.35+k*.8);model._novaCore.rotation.y=time*.001;
      model._novaHalo.rotation.z=time*.002*(1+k*2);model._novaHalo.material.opacity=.08+k*.3;
    }
    for(const s of stars.values()){
      const age=time-s.at;
      if(s.phase==='flight'){
        s.prev.copy(s.pos);
        const next=new THREE.Vector3().copy(R.position({...s.origin,dx:s.dx,dy:s.dy,dz:s.dz},age));
        const delta=next.clone().sub(s.pos),length=delta.length();let wall=null,near=length;
        if(length>.0001){ray.set(s.pos,delta.divideScalar(length));for(const box of wallColliders)if(ray.intersectBox(box,hit)){const d=hit.distanceTo(s.pos);if(d<=near){near=d;wall=hit.clone();}}}
        if(next.y<=GROUND_PLANE_Y+.08&&s.pos.y>GROUND_PLANE_Y+.08){
          const t=(s.pos.y-GROUND_PLANE_Y-.08)/(s.pos.y-next.y),floor=s.pos.clone().lerp(next,t);
          if(floorExistsAt(floor.x,floor.z)&&floor.distanceTo(s.pos)<near)wall=floor;
        }
        if(wall){
          s.pos.copy(wall).addScaledVector(delta,-.05);s.wallBlocked=true;
          if(s.ownerId===myId&&!s.impactSent){s.impactSent=true;request('impact',{id:s.id,x:s.pos.x,y:s.pos.y,z:s.pos.z});}
        }else if(!s.wallBlocked)s.pos.copy(next);
        s.mesh.position.copy(s.pos);
      }
      if(s.phase==='collapse')s.mesh.scale.setScalar(R.starRadius*Math.max(.05,1-age/R.collapseMs));
      if(s.phase==='wave'){
        s.mesh.scale.setScalar(Math.max(.03,R.radius(age)));s.mesh.visible=age<=R.waveMs;
        const opacity=Math.max(0,1-age/R.waveMs);s.mesh.children.forEach((m,i)=>m.material.opacity=(i?.8:.18)*opacity);
        if(age<=R.waveMs&&gameStarted&&!inLobby&&match?.roundActive!==false)waveTargets(s,age);
      }else{
        s.mesh.userData.core.material.uniforms.time.value=time*.001;
        s.mesh.rotation.y+=dt*(s.phase==='collapse'?7:1.4);
        for(let i=2;i<s.mesh.children.length;i++)s.mesh.children[i].rotation.z+=dt*(1+i*.4);
      }
    }
    for(let i=sparks.length-1;i>=0;i--){const p=sparks[i],age=(time-p.at)/500;p.mat.opacity=.9*(1-age);p.mesh.children.forEach(m=>m.position.addScaledVector(m.userData.velocity,dt));if(age>=1){dispose(p.mesh);sparks.splice(i,1);}}
  }
  function clear(ownOnly=false){cancel();request('reset');for(const [id,s]of stars)if(!ownOnly||s.ownerId===myId){dispose(s.mesh);stars.delete(id);}pending.clear();for(const p of sparks)dispose(p.mesh);sparks.length=0;epoch=matchEpoch;}
  socket.on('supernovaState',receive);socket.on('disconnect',()=>clear());
  window.addEventListener('blur',cancel);
  eachFrame('supernova',step,'swap portals');
  window.PVP_SUPERNOVA={startCharge,release,step,clear,intercept,rayShot,stars,receive,get charging(){return !!charge;},get pending(){return pending.size;}};
})();
