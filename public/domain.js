(()=>{
  'use strict';
  const LIMIT=100,HALF=100,state={active:false,mode:'place',type:'red',hp:300,snap:true,rotation:0};
  const history=[],barrels=new Map(),targets=new Map(),cursor=new THREE.Vector2(),ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),point=new THREE.Vector3();
  const shotRay=new THREE.Ray(),shotPoint=new THREE.Vector3();
  let host,ghost,epoch=0,serial=0;
  const $=id=>host.querySelector('#domain-'+id);
  const items=()=>[...targets.values(),...[...barrels.values()].filter(b=>b.hp>0)];
  function build(){
    if(MAP_GROUPS.domain)return;
    registerMap('domain');setMapBounds('domain',HALF*2,HALF*2);
    const g=MAP_GROUPS.domain;g._skyColor=0xbfd5e4;g._gridConcept=true;g._upgraded=true;g._themeDressed=true;
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(HALF*2,HALF*2),new THREE.MeshLambertMaterial({color:0xe1e4e8}));
    floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.userData.mapStatic=true;g.add(floor);
    const grid=new THREE.GridHelper(HALF*2,HALF,0x707b8a,0xb3bac5);grid.position.y=.015;g.add(grid);
    for(const side of [-1,1])for(const axis of ['x','z']){
      const wall=addMapBox('domain',axis==='x'?side*HALF:0,2,axis==='z'?side*HALF:0,axis==='x'?.3:HALF*2,4,axis==='z'?.3:HALF*2,0x66727e);wall.visible=false;
    }
    _ap('domain',{ground:null,clutter:{n:0,parts:[]},fog:[240,600],zen:0x9ab9d6,sun:_SUN,cloud:null,fx:[],snd:{},gusty:0});
  }
  function mount(){
    if(host)return;
    const style=document.createElement('style');style.textContent=`
      #domain-tools{position:fixed;top:72px;left:50%;transform:translateX(-50%);z-index:180;max-width:calc(100vw - 20px);box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:7px;padding:8px 10px;background:#20262eee;border:1px solid #76808b;border-radius:6px;color:#f2f4f6;font:12px Arial,sans-serif;letter-spacing:0;}
      #domain-tools[hidden]{display:none}#domain-tools button,#domain-tools select,#domain-tools input{font:inherit;letter-spacing:0;box-sizing:border-box;color:inherit;background:#353d48;border:1px solid #77818c;border-radius:3px;min-height:32px;}
      #domain-tools button{padding:4px 9px;cursor:pointer}#domain-tools button[aria-pressed=true]{background:#f0c84d;color:#20262e;border-color:#f0c84d}#domain-tools button:disabled{opacity:.4;cursor:default}
      #domain-tools input[type=number]{width:78px;padding:4px}#domain-tools label{display:flex;align-items:center;gap:4px;white-space:nowrap}#domain-tools input[type=checkbox]{accent-color:#f0c84d;min-height:0}#domain-count{min-width:47px;text-align:center;font-variant-numeric:tabular-nums}
      @media(max-width:600px){#domain-tools{top:60px;width:calc(100vw - 16px);gap:5px;padding:6px}#domain-tools strong{font-size:11px}#domain-tools button{min-width:32px}#domain-tools input[type=number]{width:65px}}
    `;document.head.appendChild(style);
    host=document.createElement('section');host.id='domain-tools';host.hidden=true;host.setAttribute('aria-label','Domain tools');
    host.innerHTML=`<strong>DOMAIN</strong>
      <button id="domain-place" title="Place props" aria-label="Place props" aria-pressed="true">+</button>
      <button id="domain-test" title="Test weapons" aria-label="Test weapons" aria-pressed="false">Test</button>
      <button id="domain-remove" title="Remove prop" aria-label="Remove prop" aria-pressed="false">&#9003;</button>
      <select id="domain-type" aria-label="Prop type"><option value="red">Red dummy</option><option value="white">White dummy</option><option value="dps">&#8734; DPS dummy</option><option value="barrel">Oil barrel</option></select>
      <label>HP <input id="domain-hp" type="number" min="50" max="100000" step="50" value="300" aria-label="Dummy health"></label>
      <label><input id="domain-snap" type="checkbox" checked>Snap</label>
      <button id="domain-rotate" title="Rotate prop" aria-label="Rotate prop">&#8635;</button>
      <button id="domain-undo" title="Undo edit" aria-label="Undo edit">&#8630;</button>
      <button id="domain-clear">Clear</button><button id="domain-kit">Loadout</button><button id="domain-ammo">Restock</button>
      <span id="domain-count" aria-live="polite">0 / 100</span><button id="domain-exit" title="Return to lobby" aria-label="Return to lobby">&#8617;</button>`;
    document.body.appendChild(host);
    for(const mode of ['place','test','remove'])$(''+mode).onclick=()=>setMode(mode);
    $('type').onchange=()=>{state.type=$('type').value;rebuildGhost();refresh();};
    $('hp').onchange=()=>{state.hp=THREE.MathUtils.clamp(Number($('hp').value)||300,50,100000);$('hp').value=state.hp;};
    $('snap').onchange=()=>{state.snap=$('snap').checked;};
    $('rotate').onclick=()=>{state.rotation=(state.rotation+Math.PI/2)%(Math.PI*2);};
    $('undo').onclick=undo;$('clear').onclick=clear;
    $('kit').onclick=()=>{setMode('test',false);showLoadoutScreen('swap');};
    $('ammo').onclick=()=>{cancelReload();resetRangeAmmo();const pool=weaponAmmo[currentWeaponIdx];ammo=pool.ammo;reserve=pool.reserve;syncHeldAmmoModelForIndex(currentWeaponIdx);updateAmmoHUD();};
    $('exit').onclick=exit;
  }
  function refresh(){
    if(!host)return;
    for(const mode of ['place','test','remove'])$(mode).setAttribute('aria-pressed',String(state.mode===mode));
    $('hp').disabled=state.type==='dps'||state.type==='barrel';$('count').textContent=items().length+' / '+LIMIT;
    $('undo').disabled=!history.length;$('clear').disabled=!items().length;
  }
  function dispose(mesh){if(!mesh)return;mesh.removeFromParent();const maps=new Set();mesh.traverse(o=>{if(o.material?.map)maps.add(o.material.map);});disposeBody(mesh);maps.forEach(t=>t.dispose());}
  function rebuildGhost(){
    dispose(ghost);ghost=state.type==='barrel'?buildOilBarrel():makeTrainingDummyMesh({color:colorOf(state.type,state.type==='dps'),infinite:state.type==='dps'});ghost.name='domain-placement-preview';
    ghost.traverse(o=>{if(o.material){o.material.transparent=true;o.material.opacity=.35;o.material.depthWrite=false;}});ghost.visible=false;scene.add(ghost);
  }
  function setMode(mode,lock=true){
    state.mode=mode;shooting=false;crossbowCharging=false;window.PVP_SUPERNOVA?.release(true);
    if(mode==='test'){if(ghost)ghost.visible=false;if(lock)requestPointerLockSafe();}else releasePointer();refresh();
  }
  function live(){return state.active&&match?.cfg?.domain&&activeMapName==='domain'&&gameStarted&&!isDead;}
  function blockedUI(){return anyDialogOpen()||isLoadoutOpen()||document.getElementById('vchat-box')?.style.display==='block';}
  function cast(){ray.setFromCamera(pointerLocked?new THREE.Vector2():cursor,camera);}
  function placement(){
    cast();if(!ray.ray.intersectPlane(plane,point))return null;
    const x=state.snap?Math.round(point.x):point.x,z=state.snap?Math.round(point.z):point.z;
    if(Math.abs(x)>HALF-2||Math.abs(z)>HALF-2||Math.hypot(x-camera.position.x,z-camera.position.z)<1.2||items().length>=LIMIT)return null;
    if(items().some(t=>Math.hypot(t.baseX-x,t.baseZ-z)<1.6))return null;
    return {x,z,y:0,kind:state.type==='barrel'?'barrel':undefined,style:state.type==='red'?'red':'white',infinite:state.type==='dps',hp:state.hp,rotation:state.rotation};
  }
  // A dummy is a training dummy like the lobby's (hits.js): in TRAINING_DUMMIES, so every weapon already knows how to hurt it.
  const colorOf=(type,infinite)=>infinite||type==='dps'?0x2255dd:type==='red'?0xdd4422:0xeeeeee;
  function addTarget(def,id){
    id=id||'domain_target_'+(++serial);
    const infinite=!!def.infinite,hp=infinite?999:THREE.MathUtils.clamp(Number(def.hp)||300,50,100000),y=def.y||0;
    const spec={id,label:infinite?'\u221e HP':hp+' HP',hp,maxHp:hp,infinite,x:def.x,z:def.z,color:colorOf(def.style,infinite),domain:true};
    const mesh=makeTrainingDummyMesh(spec);mesh.position.set(def.x,y,def.z);mesh.rotation.y=def.rotation||0;mesh.userData.domainPropId=id;scene.add(mesh);
    remoteMeshes[id]=mesh;players[id]={id,name:spec.label,hp,x:def.x,y,z:def.z,isDummy:true};TRAINING_DUMMIES.push(spec);
    const rt={id,mesh,baseX:def.x,baseZ:def.z,y,style:def.style,dummy:infinite,spec,rotation:def.rotation||0};targets.set(id,rt);return rt;
  }
  function removeTarget(id){
    const rt=targets.get(id);if(!rt)return false;
    restoreDamageFlash(rt.mesh);dispose(rt.mesh);
    const i=TRAINING_DUMMIES.indexOf(rt.spec);if(i>=0)TRAINING_DUMMIES.splice(i,1);
    delete remoteMeshes[id];delete players[id];_radLocal.delete(id);_radVisual.delete(id);targets.delete(id);return true;
  }
  function spawn(def,id){
    if(def.kind!=='barrel')return addTarget(def,id);
    const b=addExplosiveBarrel('domain',def.x,def.z,0x932f24,'oil');
    Object.assign(b,{id:id||'domain_barrel_'+(++serial),baseX:def.x,baseZ:def.z,y:0,rotation:def.rotation||0,hp:1,maxHp:1,propId:null});
    b.mesh.rotation.y=b.rotation;b.mesh.userData.domainPropId=b.id;b.mesh.updateMatrixWorld(true);b.colliderRef.setFromObject(b.mesh);
    const boom=b.onDestroy;b.onDestroy=opts=>{boom({...opts,ownerId:myId});refresh();};
    wallColliders.push(b.colliderRef);barrels.set(b.id,b);return b;
  }
  function drop(id){
    const b=barrels.get(id);if(!b)return removeTarget(id);
    for(const list of [wallColliders,MAP_COLLIDERS.domain]){const i=list.indexOf(b.colliderRef);if(i>=0)list.splice(i,1);}
    const i=mapDestructibles.indexOf(b);if(i>=0)mapDestructibles.splice(i,1);
    dispose(b.mesh);barrels.delete(id);return true;
  }
  function place(def=placement()){
    if(!live()||!def||items().length>=LIMIT)return false;
    if(![def.x,def.z].every(Number.isFinite)||Math.abs(def.x)>HALF-2||Math.abs(def.z)>HALF-2||items().some(t=>Math.hypot(t.baseX-def.x,t.baseZ-def.z)<1.6))return false;
    const rt=spawn(def);history.push({kind:'place',id:rt.id});refresh();return rt;
  }
  function definition(rt){return {id:rt.id,x:rt.baseX,y:rt.y,z:rt.baseZ,kind:barrels.has(rt.id)?'barrel':undefined,style:rt.style,infinite:rt.dummy,hp:rt.spec?.maxHp,rotation:rt.rotation};}
  function remove(id){
    const rt=items().find(t=>t.id===id);if(!live()||!rt)return false;
    history.push({kind:'remove',defs:[definition(rt)]});drop(id);refresh();return true;
  }
  function clear(){if(!live()||!items().length)return;history.push({kind:'clear',defs:items().map(definition)});for(const id of [...targets.keys()])removeTarget(id);for(const id of barrels.keys())drop(id);refresh();}
  function undo(){
    if(!live())return;const action=history.pop();if(!action)return;
    if(action.kind==='place')drop(action.id);else for(const d of action.defs)spawn(d,d.id);
    refresh();
  }
  function click(e){
    if(!live()||state.mode==='test'||e.target!==renderer.domElement)return;
    e.preventDefault();e.stopImmediatePropagation();if(blockedUI())return;
    if(!pointerLocked){const b=renderer.domElement.getBoundingClientRect();cursor.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);}
    if(e.button!==0)return;
    if(state.mode==='place')place();else{
      cast();const hits=ray.intersectObjects(items().map(t=>t.mesh||remoteMeshes[t.id]).filter(m=>m?.visible),true);
      if(hits.length){let root=hits[0].object;while(root.parent&&!root.userData.domainPropId)root=root.parent;const rt=items().find(t=>(t.mesh||remoteMeshes[t.id])===root);if(rt)remove(rt.id);}
    }
  }
  function init(){
    build();mount();state.active=true;state.mode='place';epoch=matchEpoch;history.length=0;
    activateMap('domain');scene.background.setHex(MAP_GROUPS.domain._skyColor);
    camera.position.set(0,1.65,12);faceToward(0,0);euler.x=-.28;camera.quaternion.setFromEuler(euler);
    cursor.set(0,0);host.hidden=false;rebuildGhost();setMode('place');
  }
  function open(){if(!currentUser?.isAdmin)return false;teardownMatchWorld();closeOtherDialogs();withPack('oldMaps',()=>selectMode('domain'));return true;}      // (the barrel is built by the old maps' files)
  function exit(){teardownMatchWorld();selectMode('lobby13');}
  function stop(){state.active=false;history.length=0;if(host)host.hidden=true;dispose(ghost);ghost=null;for(const id of barrels.keys())drop(id);for(const id of [...targets.keys()])removeTarget(id);}
  function rayShot(origin,dir,range,weapon){
    if(!live()||!barrels.size||!(getClientWeaponDamage(weapon)>0))return null;
    shotRay.set(origin,dir);let box=null,near=range,at=null;
    for(const c of wallColliders)if(shotRay.intersectBox(c,shotPoint)){const d=origin.distanceTo(shotPoint);if(d<=near){near=d;box=c;at=shotPoint.clone();}}
    const b=[...barrels.values()].find(b=>b.hp>0&&b.colliderRef===box);
    if(!b)return null;damageDestructible(b,1,{ownerId:myId,weaponId:weapon});return at;
  }
  function step(){
    if(!state.active)return;if(epoch!==matchEpoch||!match?.cfg?.domain||activeMapName!=='domain'){stop();return;}
    let removed=false;for(const [id,b]of barrels)if(b.hp<=0){drop(id);removed=true;}if(removed)refresh();
    if(ghost){const d=live()&&state.mode==='place'&&!blockedUI()?placement():null;ghost.visible=!!d;if(d){ghost.position.set(d.x,0,d.z);ghost.rotation.y=state.rotation;}}
  }
  eachFrame('domain',step,'swap portals');
  document.addEventListener('pointerdown',click,true);
  document.addEventListener('mousedown',e=>{if(live()&&state.mode!=='test'&&e.target===renderer.domElement){e.preventDefault();e.stopImmediatePropagation();}},true);
  document.addEventListener('touchstart',e=>{if(live()&&state.mode!=='test'&&e.target===renderer.domElement){e.preventDefault();e.stopImmediatePropagation();}},{capture:true,passive:false});
  document.addEventListener('pointermove',e=>{if(live()&&!pointerLocked&&e.target===renderer.domElement){const b=renderer.domElement.getBoundingClientRect();cursor.set((e.clientX-b.left)/b.width*2-1,-(e.clientY-b.top)/b.height*2+1);}},true);
  document.addEventListener('mousemove',e=>{if(live()&&!pointerLocked)e.stopImmediatePropagation();},true);
  window.addEventListener('keydown',e=>{
    if(!live()||e.repeat||e.ctrlKey||e.metaKey||e.altKey||['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName))return;
    if(e.code==='KeyB'){e.preventDefault();e.stopImmediatePropagation();setMode(state.mode==='test'?'place':'test');}
  },true);
  window.PVP_DOMAIN={open,init,stop,step,place,remove,undo,clear,setMode,rayShot,state,barrels,get active(){return state.active;},get editing(){return state.active&&state.mode!=='test';}};
})();
