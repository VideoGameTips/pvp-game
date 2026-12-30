(()=>{
  'use strict';
  function create({scene,getTurret,getBlockers,onAmmo=()=>{},onHit=()=>{}}){
    const effects=new THREE.Group();effects.name='turret-projectiles';scene.add(effects);
    const targets=[],bullets=[],shells=[],sparks=[];
    const tracerGeo=new THREE.CylinderGeometry(.012,.012,.6,5);tracerGeo.rotateX(Math.PI/2);
    const tracerMat=new THREE.MeshBasicMaterial({color:0xffd375});
    const shellGeo=new THREE.CylinderGeometry(.014,.014,.065,6),shellMat=new THREE.MeshStandardMaterial({color:0xb99947,metalness:.5,roughness:.35});
    const sparkGeo=new THREE.OctahedronGeometry(.028),sparkMat=new THREE.MeshBasicMaterial({color:0xffc66a});
    const pool=(list,count,geometry,material)=>{for(let i=0;i<count;i++){const mesh=new THREE.Mesh(geometry,material);mesh.visible=false;effects.add(mesh);list.push({mesh,velocity:new THREE.Vector3(),life:0});}};
    pool(bullets,24,tracerGeo,tracerMat);pool(shells,40,shellGeo,shellMat);pool(sparks,24,sparkGeo,sparkMat);
    const targetGroup=new THREE.Group();targetGroup.name='turret-targets';scene.add(targetGroup);
    for(const x of [-2,0,2]){
      const plate=new THREE.Mesh(new THREE.BoxGeometry(.85,1.6,.12),new THREE.MeshStandardMaterial({color:0xb64532,roughness:.7}));
      plate.position.set(x,2.25,-7);plate.castShadow=true;plate.userData.hits=0;targetGroup.add(plate);targets.push(plate);
      const post=new THREE.Mesh(new THREE.BoxGeometry(.08,1.45,.1),shellMat);post.position.set(x,.725,-7);targetGroup.add(post);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.22,.035,5,16),tracerMat);ring.position.set(x,2.25,-6.93);targetGroup.add(ring);
    }
    const ray=new THREE.Raycaster(),delta=new THREE.Vector3(),previous=new THREE.Vector3(),q=new THREE.Quaternion();
    let held=false,ammo=100,reload=0,cooldown=0,flashTime=0,recoil=0,shots=0,hits=0,disposed=false;
    let audio;
    function unlockAudio(){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});}catch{}}
    function sound(){
      if(!audio||audio.state!=='running')return;
      const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
      osc.type='sawtooth';osc.frequency.setValueAtTime(130,now);osc.frequency.exponentialRampToValueAtTime(36,now+.065);
      gain.gain.setValueAtTime(.035,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.08);
      osc.connect(gain);gain.connect(audio.destination);osc.start(now);osc.stop(now+.085);osc.onended=()=>{osc.disconnect();gain.disconnect();};
    }
    const notify=()=>onAmmo(ammo,reload>0);
    function trigger(value){held=!!value&&!disposed;}
    function stop(){held=false;}
    function reloadAmmo(){if(reload||ammo===100)return;stop();reload=2;notify();}
    function impact(at,object){
      if(targets.includes(object)){object.userData.hits++;object.material.emissive.setHex(0xffcc66);object.userData.flash=.12;hits++;onHit(hits);}
      for(let i=0;i<4;i++){const s=sparks.find(s=>s.life<=0);if(!s)break;s.life=.2;s.mesh.visible=true;s.mesh.position.copy(at);s.velocity.set((Math.random()-.5)*3,Math.random()*2,(Math.random()-.5)*3);}
    }
    function shoot(t){
      const b=bullets.find(b=>b.life<=0);if(!b)return;
      t.root.updateWorldMatrix(true,true);t.muzzle.getWorldPosition(b.mesh.position);t.muzzle.getWorldQuaternion(q);
      b.velocity.set(0,0,-100).applyQuaternion(q);b.mesh.quaternion.copy(q);b.life=1.5;b.mesh.visible=true;
      const s=shells.find(s=>s.life<=0);if(s){s.life=2;s.mesh.visible=true;t.eject.getWorldPosition(s.mesh.position);s.velocity.set(1.6,1.5,.25).applyQuaternion(q);}
      flashTime=.055;recoil=.035;ammo--;shots++;notify();sound();
    }
    function update(dt){
      if(disposed)return;dt=Math.min(.05,Math.max(0,dt));
      const t=getTurret();
      if(reload>0){reload=Math.max(0,reload-dt);if(!reload){ammo=100;notify();}}
      cooldown=Math.max(0,cooldown-dt);
      if(held&&t.root.visible&&!reload&&ammo>0&&cooldown<=0){shoot(t);cooldown=.1;}
      flashTime=Math.max(0,flashTime-dt);recoil*=Math.exp(-dt*28);t.flash.visible=t.root.visible&&flashTime>0;t.pitch.position.z=recoil;
      scene.updateMatrixWorld(true);
      const blockers=[...targets,...getBlockers()];
      for(const b of bullets){if(b.life<=0)continue;previous.copy(b.mesh.position);b.velocity.y-=2*dt;delta.copy(b.velocity).multiplyScalar(dt);
        ray.set(previous,delta.clone().normalize());ray.far=delta.length();
        const hit=ray.intersectObjects(blockers,true).find(h=>h.object.isMesh&&h.object.visible);
        b.mesh.position.add(delta);b.life-=dt;
        if(hit){impact(hit.point,hit.object);b.life=0;}
        else if(b.mesh.position.y<=.015){impact(b.mesh.position.clone().setY(.015),null);b.life=0;}
        b.mesh.visible=b.life>0;
      }
      for(const s of [...shells,...sparks]){if(s.life<=0)continue;s.velocity.y-=9.8*dt;s.mesh.position.addScaledVector(s.velocity,dt);s.mesh.rotation.x+=dt*9;s.mesh.rotation.z+=dt*5;s.life-=dt;if(s.mesh.position.y<.03){s.mesh.position.y=.03;s.velocity.set(0,0,0);}s.mesh.visible=s.life>0;}
      for(const target of targets)if(target.userData.flash>0){target.userData.flash-=dt;if(target.userData.flash<=0)target.material.emissive.setHex(0);}
    }
    function dispose(){disposed=true;stop();effects.removeFromParent();targetGroup.removeFromParent();const geometries=new Set(),materials=new Set();for(const g of [effects,targetGroup])g.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());if(audio)audio.close().catch(()=>{});}
    notify();return {update,trigger,stop,reload:reloadAmmo,unlockAudio,dispose,targets,get ammo(){return ammo;},get shots(){return shots;},get hits(){return hits;},get reloading(){return reload>0;}};
  }
  window.PVP_TURRET_RANGE={create};
})();
