(() => {
  'use strict';
  const flights = new Map();
  let readyAt = 0, initialized = false, serial = 0, template = null;
  function model() {
    if(template)return template.clone();
    // A low-poly armoured disc: four steel quarters with lit arcs, a stud between each, a dark plated deck round a ring of light, and a ribbed back.
    const g = new THREE.Group();
    const flat = (color, rough, metal, own = 0.08) => new THREE.MeshStandardMaterial({color, roughness: rough, metalness: metal, emissive: color, emissiveIntensity: own, flatShading: true});
    const armour = flat(0xaaa8b4, 0.40, 0.55, 0.05), cap = flat(0x87848f, 0.42, 0.58, 0.05), dark = flat(0x35333c, 0.50, 0.45), deck = flat(0x4c4956, 0.46, 0.48), black = flat(0x201e26, 0.62, 0.30);
    const glow = new THREE.MeshBasicMaterial({color: 0xff981c});
    const bloom = new THREE.MeshBasicMaterial({color: 0xff981c, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false});
    const add = (geo, mat, y = 0) => {const m = new THREE.Mesh(geo, mat); m.position.y = y; m.userData.noSmooth = true; g.add(m); return m;};
    // a flat outline stood up from y0 to y1, its edges cut
    const stand = (mat, shape, y0, y1, bevel = 0.005) => {
      const b = Math.min(bevel, (y1 - y0) * 0.3);
      const geo = new THREE.ExtrudeGeometry(shape, {depth: y1 - y0 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 8});
      geo.rotateX(-Math.PI / 2); return add(geo, mat, y0 + b);
    };
    const arc = (mat, r0, r1, mid, half, y0, y1, steps = 5, bevel = 0.005) => {
      const shape = new THREE.Shape(), at = (r, i) => {const a = mid - half + 2 * half * i / steps; return [Math.cos(a) * r, Math.sin(a) * r];};
      for (let i = 0; i <= steps; i++) {const [x, y] = at(r1, i); if (i) shape.lineTo(x, y); else shape.moveTo(x, y);}
      for (let i = steps; i >= 0; i--) shape.lineTo(...at(r0, i));
      return stand(mat, shape, y0, y1, bevel);
    };
    const ring = (mat, r0, r1, y0, y1, sides = 24, bevel = 0.003) => {
      const shape = new THREE.Shape(), hole = new THREE.Path();
      for (let i = 0; i <= sides; i++) {const a = i / sides * Math.PI * 2; if (i) {shape.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); hole.lineTo(Math.cos(-a) * r0, Math.sin(-a) * r0);} else {shape.moveTo(r1, 0); hole.moveTo(r0, 0);}}
      shape.holes = [hole]; return stand(mat, shape, y0, y1, bevel);
    };
    const stud = (r, a, y) => {const m = add(new THREE.CylinderGeometry(0.0062, 0.0062, 0.004, 8), black, y); m.position.x = Math.cos(a) * r; m.position.z = Math.sin(a) * r;};
    add(new THREE.CylinderGeometry(0.196, 0.196, 0.040, 16), dark);
    ring(black, 0.178, 0.232, -0.022, 0.022);
    for (let i = 0; i < 4; i++) {
      const q = Math.PI / 4 + i * Math.PI / 2, c = i * Math.PI / 2;
      arc(armour, 0.180, 0.256, q, 0.57, -0.035, 0.035, 6, 0.007);
      for (const s of [-1, 1]) {
        arc(glow, 0.214, 0.237, q, 0.40, s * 0.0356 - 0.0016, s * 0.0356 + 0.0016, 6, 0.0006);
        arc(bloom, 0.208, 0.243, q, 0.43, s * 0.0368 - 0.0020, s * 0.0368 + 0.0020, 6, 0.0006);
        for (const t of [-0.47, 0.47]) stud(0.199, q + t, s * 0.036);
        stud(0.224, c - 0.09, s * 0.042); stud(0.224, c + 0.09, s * 0.042);
      }
      arc(glow, 0.253, 0.2595, q, 0.42, -0.010, 0.010, 6, 0.001);
      arc(cap, 0.174, 0.262, c, 0.185, -0.041, 0.041, 3, 0.008);
    }
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + Math.PI / 8;
      arc(deck, 0.119, 0.176, a, 0.355, 0.019, 0.031, 2, 0.004);
      const rib = add(new THREE.BoxGeometry(0.118, 0.013, 0.022), i % 2 ? deck : black, -0.026); rib.position.x = Math.cos(a) * 0.120; rib.position.z = Math.sin(a) * 0.120; rib.rotation.y = -a;
      if (i % 2 === 0) {const slit = add(new THREE.BoxGeometry(0.030, 0.004, 0.007), glow, -0.0335); slit.position.x = Math.cos(a) * 0.150; slit.position.z = Math.sin(a) * 0.150; slit.rotation.y = -a;}
    }
    ring(black, 0.102, 0.119, 0.018, 0.035);
    ring(glow, 0.077, 0.100, 0.026, 0.038);
    ring(bloom, 0.071, 0.108, 0.026, 0.041);
    add(new THREE.CylinderGeometry(0.070, 0.077, 0.014, 16), deck, 0.031);
    add(new THREE.CylinderGeometry(0.082, 0.082, 0.012, 16), black, -0.027);
    add(new THREE.CylinderGeometry(0.052, 0.046, 0.018, 12), cap, -0.034);
    template=g;return g.clone();
  }
  function setAmmo(n) {
    const idx=WEAPONS.findIndex(w=>w.id==='fission_disc');
    if(idx<0)return;
    weaponAmmo[idx]={ammo:n,reserve:0};
    if(weaponModels.has(idx)&&weaponModels[idx]._disc)weaponModels[idx]._disc.visible=!!n;
    if(currentWeapon?.id==='fission_disc') {ammo=n;reserve=0;updateAmmoHUD();}
  }
  function remove(f) {f.mesh.removeFromParent();flights.delete(f.id);}
  function clear() {
    for(const f of flights.values())remove(f);
    readyAt=0;setAmmo(1);
  }
  function receive(b) {
    if(b.ownerId===myId||flights.has(b.id))return;
    const f=spawn(b.id,b.ownerId,new THREE.Vector3(b.x,b.y,b.z),new THREE.Vector3(b.dx,b.dy,b.dz),false);
    if(window.PVP_BLACKOUT?.valid.has(b.skin))applyWeaponSkin(f.mesh,WEAPON_SKINS_BY_ID[b.skin]);
  }
  function init() {
    if(initialized)return;initialized=true;
    socket.on('fissionFlight',data=>{
      const f=flights.get(data.id);if(!f||f.own)return;
      if(data.caught){remove(f);return;}
      f.mesh.position.set(data.x,data.y,data.z);
      f.dir.set(data.dx,data.dy,data.dz);f.returning=!!data.returning;
    });
  }
  function spawn(id,owner,origin,dir,own) {
    const mesh=model();mesh.position.copy(origin);scene.add(mesh);
    if(own&&WEAPON_SKINS_BY_ID[wrapIdFor('fission_disc')]?.blackout)applyWeaponSkin(mesh,WEAPON_SKINS_BY_ID[wrapIdFor('fission_disc')]);
    const f={id,owner,own,mesh,dir:dir.clone().normalize(),distance:0,returning:false,
      hits:new Set(),born:performance.now(),epoch:matchEpoch,lastWire:0};
    flights.set(id,f);return f;
  }
  function fire() {
    init();
    if(performance.now()<readyAt||[...flights.values()].some(f=>f.own))return;
    if(!gameStarted||isDead||countdownActive||KILLCAM.active)return;
    const dir=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
    const origin=camera.position.clone().addScaledVector(dir,.35);
    const id=`local_${myId}_fission_${++serial}_${Date.now()}`;
    spawn(id,myId,origin,dir,true);setAmmo(0);lastShot=Date.now();cancelInspect();
    socket.emit('shoot',{weapon:'fission_disc',projectileId:id,x:origin.x,y:origin.y,z:origin.z,dx:dir.x,dy:dir.y,dz:dir.z});
  }
  function wire(f,caught=false) {
    const p=f.mesh.position;
    socket.emit('fissionFlight',{id:f.id,x:p.x,y:p.y,z:p.z,dx:f.dir.x,dy:f.dir.y,dz:f.dir.z,returning:f.returning,caught});
    f.lastWire=performance.now();
  }
  function turn(f) {if(!f.returning){f.returning=true;f.hits.clear();}}
  function step(dt) {
    init();
    const now=performance.now();
    if(readyAt&&now>=readyAt){readyAt=0;setAmmo(1);}
    for(const f of flights.values()) {
      if(f.epoch!==matchEpoch||now-f.born>8000||f.own&&isDead||players[f.owner]?.dead){remove(f);if(f.own){readyAt=now+300;setAmmo(0);}continue;}
      const start=f.mesh.position.clone();
      const owner=f.own?camera.position:remoteMeshes[f.owner]?.position.clone().add(new THREE.Vector3(0,1.5,0));
      if(!owner){remove(f);continue;}
      if(f.returning) {
        const delta=owner.clone().sub(start),distance=delta.length();
        if(distance<=90*dt+.2){
          if(f.own){f.mesh.position.copy(owner);wire(f,true);readyAt=now+300;setAmmo(0);}
          remove(f);continue;
        }
        f.dir.copy(delta).divideScalar(distance);
      }
      const travel=Math.min(90*dt,f.returning?Infinity:35-f.distance);
      const end=start.clone().addScaledVector(f.dir,travel);
      if(!f.returning) {
        const ray=new THREE.Ray(start,f.dir),hit=new THREE.Vector3();let nearest=travel;
        for(const box of wallColliders)if(ray.intersectBox(box,hit))nearest=Math.min(nearest,start.distanceTo(hit));
        if(end.y<.08&&start.y>=.08)nearest=Math.min(nearest,(.08-start.y)/f.dir.y);
        end.copy(start).addScaledVector(f.dir,Math.max(0,nearest));
      }
      f.mesh.position.copy(end);f.mesh.rotation.y+=dt*24;
      if(f.own) {
        // Sweep a thin disc against the same standing/sliding body envelopes used by the game.
        const segment=new THREE.Line3(start,end),closest=new THREE.Vector3();
        wire(f);
        for(const [id,m] of Object.entries(remoteMeshes)) {
          const p=players[id];
          if(id===myId||!p||p.dead||!m.visible||f.hits.has(id)||friendlyFireBlocked(id,myId))continue;
          const head=m._rig?.hitHeadOff??1.65;
          const center=m.position.clone().add(new THREE.Vector3(0,head*.55,0));
          segment.closestPointToPoint(center,true,closest);
          if(Math.hypot(closest.x-center.x,closest.z-center.z)>.6||closest.y<m.position.y-.15||closest.y>m.position.y+head+.25)continue;
          if(!hasLineOfSight(start.x,start.z,closest.x,closest.z,start.y,closest.y))continue;
          f.hits.add(id);
          const bulletId=`${f.id}:${f.returning?'return':'out'}:${id}`;
          if(p.isDummy){const dummy=TRAINING_DUMMIES.find(d=>d.id===id);if(dummy)handleDummyHit(dummy,m,{damage:65,headshot:false,falloff:1,headMiss:null,weaponId:'fission_disc'},closest.clone());}
          else emitHit(id,bulletId,'fission_disc',closest.clone(),false,{damageOverride:65});
        }
      }
      if(!f.returning){f.distance+=start.distanceTo(end);if(f.distance>=35-1e-5||start.distanceTo(end)<travel-1e-5)turn(f);}
    }
  }
  window.PVP_FISSION_DISC={model,fire,step,clear,receive,get deployed(){return [...flights.values()].some(f=>f.own);},get available(){return performance.now()>=readyAt&&!this.deployed;}};
  eachFrame('fission discs',step,'donut-trails');
})();
