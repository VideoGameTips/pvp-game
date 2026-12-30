(()=>{
  'use strict';
  const grounds=new Map(),dummyBurns=new Map(),lights=[],pools=[];
  const ray=new THREE.Ray(),hit=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  let epoch=matchEpoch;
  let starGeometry;
  function dangerSmoke(at){
    if(!starGeometry)starGeometry=new THREE.PlaneGeometry(3.6,3.6);
    const group=new THREE.Group();group.name='flare-burning-star';group.position.copy(at);
    // One continuous gradient keeps the white core and four red rays seamless.
    const star=new THREE.Mesh(starGeometry,new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,
      uniforms:{fade:{value:1}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);p.z+=.26;gl_Position=projectionMatrix*p;}',
      fragmentShader:`varying vec2 vUv;uniform float fade;
        void main(){
          vec2 p=(vUv-.5)*2.;float r=length(p);
          float crossShape=pow(abs(p.x),.55)+pow(abs(p.y),.55);
          float rays=1.-smoothstep(.92,1.04,crossShape);
          float halo=exp(-r*r*10.)*(1.-smoothstep(.65,1.,r));
          float core=1.-smoothstep(.045,.24,r);
          vec3 color=mix(vec3(1.,.025,.08),vec3(1.,.36,.43),1.-smoothstep(.08,.55,r));
          color=mix(color,vec3(1.,.84,.87),1.-smoothstep(.04,.22,r));
          color=mix(color,vec3(1.),1.-smoothstep(.055,.14,r));
          float alpha=max(max(rays,core),halo*.58)*fade;
          if(alpha<.005)discard;gl_FragColor=vec4(color,alpha);
        }`
    }));group.add(star);
    group.traverse(o=>{o.raycast=()=>{};});group.userData={star};scene.add(group);return group;
  }
  function removeWarning(g){
    if(!g.warning)return;g.warning.removeFromParent();g.warning.traverse(o=>{o.material?.dispose();if(o.geometry&&o.geometry!==starGeometry)o.geometry.dispose();});
  }
  function pool(count,smoke){
    const pos=new Float32Array(count*3),color=new Float32Array(count*3),size=new Float32Array(count),alpha=new Float32Array(count);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(color,3));
    geo.setAttribute('size',new THREE.BufferAttribute(size,1));geo.setAttribute('alpha',new THREE.BufferAttribute(alpha,1));
    const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:smoke?THREE.NormalBlending:THREE.AdditiveBlending,
      uniforms:{scale:{value:820},smoke:{value:smoke?1:0}},
      vertexShader:'attribute float size,alpha;attribute vec3 color;varying vec3 c;varying float a;uniform float scale;void main(){c=color;a=alpha;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(160.,size*scale/max(.1,-p.z));gl_Position=projectionMatrix*p;}',
      fragmentShader:'varying vec3 c;varying float a;uniform float smoke;void main(){vec2 p=gl_PointCoord-.5;float r=length(p);float n=sin(p.x*39.+sin(p.y*33.)*2.)*.04+sin(p.y*47.+p.x*19.)*.025;float edge=1.-smoothstep(.13,.49+n*smoke,r);float o=a*edge;if(o<.015)discard;gl_FragColor=vec4(c,o);}'});
    const mesh=new THREE.Points(geo,mat);mesh.frustumCulled=false;mesh.name=smoke?'flare-smoke-pool':'flare-spark-pool';scene.add(mesh);
    const p={count,smoke,pos,color,size,alpha,mesh,cursor:0,items:Array(count)};pools.push(p);return p;
  }
  const smoke=pool(512,true),sparks=pool(2048,false);
  // A fixed light count avoids recompiling every map material whenever a flare lands.
  for(let i=0;i<4;i++){const light=new THREE.PointLight(0xff3214,0,15,2);scene.add(light);lights.push(light);}
  function particle(p,at,dir,final=false){
    const i=p.cursor++%p.count,life=p.smoke?(final?3:4.5+Math.random()*1.5):.35+Math.random()*.45;
    p.items[i]={age:0,life,x:at.x,y:at.y,z:at.z,vx:(Math.random()-.5)*(p.smoke?.35:3)-dir.x*.8,
      vy:p.smoke?1.25+Math.random()*.7:Math.random()*2-dir.y*.7,vz:(Math.random()-.5)*(p.smoke?.35:3)-dir.z*.8,seed:Math.random()};
  }
  function burst(at,dir,dt,final=false){
    const low=window.PVP_BATTLE_SIM?.lowEffects;
    for(let i=0;i<(final?12:low?1:2);i++)particle(smoke,at,dir,final);
    if(!final)for(let i=0;i<(low?3:10);i++)particle(sparks,at,dir);
  }
  function source(b){return b.isOwn?myId:b.botId||b.ownerId;}
  function owns(b){return b.isOwn||!!b.botId&&players[b.botId]?.ownerId===myId;}
  function report(b,action,at,targetId){if(!owns(b)||inLobby)return;socket.emit('flareEvent',{action,id:b.id,sourceId:source(b),x:at.x,y:at.y,z:at.z,targetId});}
  function ground(id,sourceId,at,duration=8000){
    const key=sourceId+':'+id;if(grounds.has(key))return grounds.get(key);
    if(grounds.size>=32){const oldest=grounds.keys().next().value;removeGround(oldest);}
    const mesh=_buildFlare(0xff551a,.22);mesh.position.copy(at);mesh.rotation.z=Math.PI/2;if(mesh._flareGlow)mesh._flareGlow.visible=false;scene.add(mesh);
    const g={id,sourceId,mesh,warning:dangerSmoke(at),at:at.clone(),until:Date.now()+duration,next:0,epoch:matchEpoch};grounds.set(key,g);return g;
  }
  function removeGround(key){const g=grounds.get(key);if(!g)return;burst(g.at,up,0,true);scene.remove(g.mesh);removeWarning(g);grounds.delete(key);}
  function dummyTouch(id,b,time){
    const d=TRAINING_DUMMIES.find(d=>d.id===id);if(!d)return;
    let state=dummyBurns.get(id);if(!state){state={dummy:d,next:time+1000,left:5};dummyBurns.set(id,state);}state.left=5;state.until=time+5000;
    window.PVP_FLAMES?.show(id,5000);
  }
  function ignite(b,a,z,time){
    b._flareHits ||= new Set();const v=z.clone().sub(a),len=v.lengthSq();
    for(const [id,mesh] of Object.entries(remoteMeshes)){
      if(!mesh.visible||players[id]?.dead||b._flareHits.has(id)||id===source(b))continue;
      const center=mesh.position.clone().add(new THREE.Vector3(0,1*(mesh._bodyScale||1),0));
      const t=len?THREE.MathUtils.clamp(center.clone().sub(a).dot(v)/len,0,1):0,q=a.clone().addScaledVector(v,t);
      if(center.distanceToSquared(q)>Math.pow(.65+(b.size||.22),2)||!hasLineOfSight(q.x,q.z,center.x,center.z,q.y,center.y))continue;
      b._flareHits.add(id);if(!owns(b))continue;
      if(TRAINING_DUMMIES.some(d=>d.id===id))dummyTouch(id,b,time);else report(b,'contact',center,id);
    }
    if(owns(b)&&source(b)!==myId&&!isDead&&!b._flareHits.has(myId)){
      const center=camera.position.clone().add(new THREE.Vector3(0,-.6,0));
      const t=len?THREE.MathUtils.clamp(center.clone().sub(a).dot(v)/len,0,1):0;
      if(a.clone().addScaledVector(v,t).distanceToSquared(center)<.9*.9){b._flareHits.add(myId);report(b,'contact',center,myId);}
    }
  }
  function fly(b,dt,time){
    if(!b._flare){
      b._flare={vel:b.dir.clone().multiplyScalar(b.speed),next:0,start:time,bounces:0};report(b,'start',b.mesh.position);
      burst(b.mesh.position,b.dir,0);if(b.mesh._flareGlow)b.mesh._flareGlow.scale.multiplyScalar(1.8);
    }
    const f=b._flare;if(time-f.start>5500){burst(b.mesh.position,b.dir,0,true);return false;}
    const a=b.mesh.position.clone();f.vel.y-=9.8*dt;const end=a.clone().addScaledVector(f.vel,dt),delta=end.clone().sub(a),length=delta.length();
    let at=null,normal=null,distance=length;
    if(length>.0001){ray.set(a,delta.clone().divideScalar(length));for(const box of wallColliders){
      if(ray.intersectBox(box,hit)){const d=hit.distanceTo(a);if(d<=distance){distance=d;at=hit.clone();normal=boxFaceNormal(box,at);}}
    }}
    if(end.y<GROUND_PLANE_Y+.05&&a.y>=GROUND_PLANE_Y+.05){const t=(a.y-GROUND_PLANE_Y-.05)/(a.y-end.y),pt=a.clone().lerp(end,t);
      if(floorExistsAt(pt.x,pt.z)&&a.distanceTo(pt)<=distance){at=pt;normal=up.clone();}}
    const hill=terrainContact(a,end,.05);if(hill&&hill.t*length<=distance){at=hill.point;normal=hill.normal;}
    const dest=at||end;ignite(b,a,dest,time);b.mesh.position.copy(dest);
    if(at){
      b.mesh.position.addScaledVector(normal,.055);const speed=f.vel.length();f.vel.reflect(normal).multiplyScalar(normal.y<-.5?.35:.25);f.bounces++;
      if(normal.y>.5&&(f.bounces>=2||speed<3)){if(owns(b)){ground(b.id,source(b),b.mesh.position);report(b,'land',b.mesh.position);}return false;}
    }
    if(f.vel.lengthSq()>.001){b.dir.copy(f.vel).normalize();b.mesh.quaternion.setFromUnitVectors(up,b.dir);}
    if(time>=f.next){
      const low=window.PVP_BATTLE_SIM?.lowEffects;f.next=time+(low?100:45);
      const previous=f.smokeAt||a,n=low?1:Math.min(6,Math.max(2,Math.ceil(previous.distanceTo(b.mesh.position)/.35)));
      for(let i=1;i<=n;i++)particle(smoke,previous.clone().lerp(b.mesh.position,i/n),b.dir);
      for(let i=0;i<(low?3:10);i++)particle(sparks,b.mesh.position,b.dir);
      f.smokeAt=b.mesh.position.clone();
    }
    flicker(b.mesh,time);if(b.mesh._flareGlow&&time-f.start<100)b.mesh._flareGlow.scale.multiplyScalar(1+1.5*(1-(time-f.start)/100));return true;
  }
  function flicker(mesh,time){if(mesh._flareGlow){const k=.8+.15*Math.sin(time*.039)+.12*Math.sin(time*.087+1.3);mesh._flareGlow.scale.setScalar(k*.8);}}
  function clear(){for(const g of grounds.values()){scene.remove(g.mesh);removeWarning(g);}grounds.clear();dummyBurns.clear();for(const p of pools){p.items.fill(null);p.size.fill(0);p.alpha.fill(0);p.mesh.geometry.attributes.size.needsUpdate=true;p.mesh.geometry.attributes.alpha.needsUpdate=true;}for(const l of lights)l.intensity=0;epoch=matchEpoch;}
  function step(dt){
    if(epoch!==matchEpoch){clear();return;}const time=Date.now(),emitters=[];
    for(const b of localBullets)if(b.weaponId==='flare')emitters.push({at:b.mesh.position,fade:1});
    for(const [key,g] of grounds){
      if(time>=g.until||g.epoch!==matchEpoch){removeGround(key);continue;}
      const visual=g.warning.userData,fadeStar=Math.min(1,(g.until-time)/1000),pulse=1+.08*Math.sin(time*.021);
      visual.star.quaternion.copy(camera.quaternion);visual.star.scale.setScalar(pulse);
      visual.star.material.uniforms.fade.value=fadeStar;
      const fade=Math.min(1,(g.until-time)/1000);emitters.push({at:g.at,fade});flicker(g.mesh,time);if(g.mesh._flareGlow)g.mesh._flareGlow.scale.multiplyScalar(fade);
      if(time>=g.next){const low=window.PVP_BATTLE_SIM?.lowEffects;g.next=time+(low?150:75);
        const at=g.at.clone().addScaledVector(up,.3);
        for(let i=0;i<(low?1:3);i++){const slot=smoke.cursor%smoke.count;particle(smoke,at,up);const p=smoke.items[slot];p.plume=true;p.vx=(Math.random()-.5)*.3;p.vz=(Math.random()-.5)*.3;p.vy=1.5+Math.random()*.65;}
        for(let i=0;i<(low?2:5);i++)particle(sparks,at,up);
      }
      for(const [id,mesh]of Object.entries(remoteMeshes)){
        if(!mesh.visible||players[id]?.dead)continue;const d=mesh.position.distanceTo(g.at);
        if(d<8&&sourceEnemy(g.sourceId,id)){
          if(!mesh._flareReveal){const ring=new THREE.Mesh(new THREE.TorusGeometry(.55,.025,4,16),new THREE.MeshBasicMaterial({color:0xff9c65,transparent:true,opacity:.8,depthTest:false,depthWrite:false}));
            ring.rotation.x=Math.PI/2;ring.position.y=.08;ring.raycast=()=>{};mesh.add(ring);mesh._flareReveal=ring;}
          mesh._flareReveal.visible=true;mesh._flareRevealUntil=time+150;
        }
        if(d<=WEAPONS.find(w=>w.id==='flare').flareBurn.zoneRadius&&Math.abs(mesh.position.y-g.at.y)<2&&g.sourceId===myId&&TRAINING_DUMMIES.some(d=>d.id===id)){
          dummyTouch(id,null,time);const s=dummyBurns.get(id);s.inside=time+120;s.next=time+1000;
        }
      }
    }
    for(const mesh of Object.values(remoteMeshes))if(mesh._flareReveal&&time>mesh._flareRevealUntil)mesh._flareReveal.visible=false;
    for(const [id,b]of dummyBurns){
      const mesh=remoteMeshes[id];if(!mesh||time>b.until+1000||b.left<=0){dummyBurns.delete(id);continue;}
      if(time<b.inside){
        b.zoneNext ||= time+100;
        if(time>=b.zoneNext){const ticks=Math.min(5,Math.floor((time-b.zoneNext)/100)+1);b.zoneNext+=ticks*100;
          handleDummyHit(b.dummy,mesh,{damage:10*ticks,weaponId:'flare_burn',headshot:false},mesh.position.clone().add(up));}
      }else{b.zoneNext=time+100;if(time>=b.next){b.next+=1000;b.left--;
        handleDummyHit(b.dummy,mesh,{damage:10,weaponId:'flare_burn',headshot:false},mesh.position.clone().add(up));}}
    }
    emitters.sort((a,b)=>a.at.distanceToSquared(camera.position)-b.at.distanceToSquared(camera.position));
    lights.forEach((l,i)=>{const e=emitters[i];l.intensity=e?3.5*e.fade*(.9+.1*Math.sin(time*.033+i)):0;if(e)l.position.copy(e.at).addScaledVector(up,.12);});
    for(const p of pools){for(let i=0;i<p.count;i++){
      const s=p.items[i];if(!s)continue;s.age+=dt;if(s.age>=s.life){p.items[i]=null;p.size[i]=0;p.alpha[i]=0;continue;}
      s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;if(!p.smoke)s.vy-=3*dt;const t=s.age/s.life,k=i*3;
      p.pos[k]=s.x;p.pos[k+1]=s.y;p.pos[k+2]=s.z;
      if(p.smoke){const hot=Math.max(0,1-t*4);p.color[k]=.53+.37*hot;p.color[k+1]=.54-.39*hot;p.color[k+2]=.56-.38*hot;p.size[i]=s.plume?.75+s.age*.65:.4+s.age*.65;p.alpha[i]=.78*Math.pow(1-t,.65)*Math.min(1,s.age*12);if(s.plume){s.vx+=Math.sin(s.age*1.8+s.seed*6)*dt*.12;s.vz+=Math.cos(s.age*1.4+s.seed*6)*dt*.12;}}
      else{p.color[k]=1;p.color[k+1]=.12+.6*(1-t);p.color[k+2]=.015;p.size[i]=.018+.022*(1-t);p.alpha[i]=1-t;}
    }for(const attr of Object.values(p.mesh.geometry.attributes))attr.needsUpdate=true;p.mesh.material.uniforms.scale.value=innerHeight/(2*Math.tan(camera.fov*Math.PI/360));}
  }
  function sourceEnemy(sourceId,id){return id!==myId&&id!==sourceId&&!friendlyFireBlocked(id,sourceId);}
  socket.on('flareGround',d=>{if([d.x,d.y,d.z].every(Number.isFinite))ground(d.id,d.sourceId,new THREE.Vector3(d.x,d.y,d.z),Math.min(8000,d.duration||8000));});
  socket.on('flareBurn',d=>window.PVP_FLAMES?.show(d.targetId,d.duration));
  window.PVP_FLARES={fly,step,clear,grounds,lights,pools,ground};
  eachFrame('flares',step,'swap portals');
})();
