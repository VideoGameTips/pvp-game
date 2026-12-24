// 🗄️ The archived skins (the list is archivedSkins in public/shop-catalog.js): their models and everything filed under their ids.
// Players never load this file: nobody can have one of these skins now, and they were a tenth of the whole game to download.
// It is kept working all the same. tools/verify-boot.js loads it after the game and still checks every one of these models.
//
// Bring ONE back:   1. take its id out of archivedSkins in public/shop-catalog.js
//                   2. move its line below from OLD_GUNS / OLD_MELEE / OLD_ITEMS to MODEL_SKINS / MELEE_MODEL_SKINS / SUPPORT_MODEL_SKINS
//                   3. move its build function, and whatever that one calls, next to the others; look here for its id once more:
//                      its sound, its shot, its reload and its inspect are filed under it further down
// See them all:     showArchivedSkins: true in public/shop-catalog.js, and a <script> with this file right after the game in index.html

function buildDuelistCheckmate() {
  const g=new THREE.Group(),lacquer=gpFinish(0x14171b,.23,.49,'steel'),barrel=gpFinish(0x363b43,.28,.78,'steel');
  const ivory=gpFinish(0xefe3c7,.37,.14,'polymer'),gold=gpFinish(0xc89b52,.28,.72,'steel');
  const dark=GUN_MATS.inner(),light=new THREE.MeshBasicMaterial({color:0x78522d,toneMapped:false});
  gpOpenMuzzle(g,.014,.0065,.244,0,.020,-.130,barrel,dark);
  gpPlate(g,lacquer,[[-.246,.007],[-.226,-.006],[-.056,-.013],[.041,-.014],[.052,.011],[-.052,.014],[-.199,.010]],.030);
  gpPlate(g,lacquer,[[.024,-.004],[.059,-.013],[.079,-.095],[.052,-.115],[.025,-.059],[.015,-.014]],.036);
  gpBox(g,gold,.038,.011,.027,0,-.103,.062,.26);
  for(const s of [-1,1]){
    gpPlate(g,ivory,[[-.218,.001],[-.077,.001],[-.063,-.009],[-.200,-.007]],.002,s*.0155);
    gpBox(g,gold,.002,.0018,.169,s*.013,.024,-.130);
    for(let i=0;i<5;i++)gpBox(g,gold,.002,.002,.007,s*.013,.024,-.172+i*.016,0,0,.70);
    for(let y=0;y<4;y++)for(let z=0;z<2;z++){
      gpBox(g,(y+z)%2?ivory:lacquer,.002,.016,.014,s*.0187,-.029-y*.016,.035+y*.008+z*.014,.46);
    }
    const stamp=weaponMachineDisplay(g,.120,.022,s*.017,.000,-.126,'#e1b870',false);
    stamp.mesh.rotation.y=s*Math.PI/2;stamp.draw(['CHECKMATE // GRANDMASTER EDITION']);
  }
  const guard=new THREE.Mesh(new THREE.TorusGeometry(.019,.0032,5,12,Math.PI*1.08),gold);
  guard.rotation.set(0,Math.PI/2,-.42);guard.position.set(0,-.017,.017);g.add(guard);
  gpBox(g,barrel,.005,.015,.005,0,-.009,.017,.22);
  gpBox(g,barrel,.025,.020,.011,0,.040,.057);
  for(const x of [-.009,.009])gpBox(g,lacquer,.005,.009,.009,x,.052,.057);
  gpBox(g,gold,.003,.023,.006,0,.046,-.243);
  g._hasDefaultAimer=true;
  g._sightLine={space:g,rear:new THREE.Vector3(0,.058,.057),front:new THREE.Vector3(0,.058,-.243)};

  const piece=(parent,kind,mat,u)=>{
    const p=new THREE.Group();p.name='chess-'+kind;parent.add(p);
    const lathe=(a,b,h,y,finish=mat)=>gpCyl(p,finish,u*a,u*b,u*h,8,0,u*y,0,0);
    lathe(.30,.33,.09,.045);lathe(.25,.29,.06,.11,gold);lathe(.145,.24,.24,.245);
    if(kind==='knight'){
      gpPlate(p,mat,[[-.22,.42],[-.15,.56],[-.02,.62],[.035,.73],[.11,.68],[.125,.50],
        [.19,.38],[.12,.17],[-.135,.17],[-.085,.38],[-.26,.34]].map(([z,y])=>[z*u,y*u]),.24*u);
      gpBox(p,gold,.025*u,.035*u,.035*u,.128*u,.522*u,-.103*u);
    }else if(kind==='rook'){
      lathe(.24,.18,.12,.39);lathe(.24,.24,.13,.51);
      for(const x of [-1,1])for(const z of [-1,1])gpBox(p,mat,u*.108,u*.11,u*.108,x*u*.123,u*.617,z*u*.123);
    }else if(kind==='bishop'){
      lathe(.16,.13,.07,.40);lathe(.035,.22,.26,.57);
      gpBox(p,gold,.014*u,.12*u,.096*u,.108*u,.59*u,0,0,0,-.24);
    }else if(kind==='queen'){
      lathe(.13,.19,.15,.40);lathe(.24,.125,.16,.545);
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5;
        gpCyl(p,mat,.008*u,.055*u,.12*u,4,Math.cos(a)*.172*u,.667*u,Math.sin(a)*.172*u,0);
      }
      lathe(.073,.082,.12,.71,gold);
    }else{
      lathe(.21,.14,.16,.43);lathe(.18,.22,.07,.54);
      gpBox(p,mat,u*.10,u*.27,u*.10,0,u*.70,0);
      gpBox(p,mat,u*.27,u*.083,u*.11,0,u*.74,0);
    }
    return p;
  };
  const deck=new THREE.Group();deck.name='checkmate-chamber';deck.position.set(0,.029,-.011);g.add(deck);
  gpBox(deck,barrel,.054,.012,.056,0,-.006,0);
  const square=.023;
  const tiles=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>new THREE.Vector3(x*square*.5,0,z*square*.5));
  tiles.forEach((p,i)=>gpBox(deck,i%2?lacquer:ivory,square,.002,square,p.x,-.001,p.z));
  const minis=['knight','rook','bishop','queen'].map((kind,i)=>piece(deck,kind,i%2?ivory:lacquer,square));
  gpBox(deck,light,.053,.003,.002,0,.001,-.026);gpBox(deck,light,.053,.003,.002,0,.001,.026);
  const lid=new THREE.Group();lid.name='checkmate-window';lid.position.set(0,.046,.016);g.add(lid);
  const glass=new THREE.MeshBasicMaterial({color:0xffe4ae,transparent:true,opacity:.13,depthWrite:false});
  gpBox(lid,glass,.048,.002,.048,0,.006,-.026);
  for(const x of [-.026,.026])gpBox(lid,gold,.004,.005,.055,x,.006,-.025);
  for(const z of [-.052,.002])gpBox(lid,gold,.055,.005,.004,0,.006,z);
  gpCyl(g,gold,.004,.004,.054,8,0,.045,.019,0,Math.PI/2);
  const hammer=new THREE.Group();hammer.name='checkmate-knight-hammer';hammer.position.set(.024,.023,.034);g.add(hammer);
  gpCyl(g,gold,.006,.006,.005,8,.020,.023,.034,0,Math.PI/2);
  const cock=piece(hammer,'knight',gold,.038);cock.rotation.y=Math.PI;cock.position.y=.002;

  const holo=new THREE.Group();holo.name='checkmate-final-board';holo.userData.eqFx=true;g.add(holo);
  const darkTile=new THREE.MeshBasicMaterial({color:0x202631,transparent:true,opacity:.88,depthWrite:false});
  const paleTile=new THREE.MeshBasicMaterial({color:0xccb993,transparent:true,opacity:.80,depthWrite:false});
  const wire=new THREE.MeshBasicMaterial({color:0xf9d98c,toneMapped:false});
  const white=new THREE.MeshBasicMaterial({color:0xffedc8}),black=gpFinish(0x171c25,.33,.63,'steel');
  const cell=.047;
  const spot=n=>new THREE.Vector3(((n%4)-1.5)*cell,0,((n>>2)-1.5)*cell);
  for(let i=0;i<16;i++){
    const p=spot(i);gpBox(holo,(i+(i>>2))%2?paleTile:darkTile,cell-.001,.0018,cell-.001,p.x,-.002,p.z);
  }
  for(const s of [-1,1]){
    gpBox(holo,wire,.194,.002,.002,0,-.001,s*.095);
    gpBox(holo,wire,.002,.002,.194,s*.095,-.001,0);
  }
  const king=piece(holo,'king',black,cell),whiteKing=piece(holo,'king',white,cell);
  const knight=piece(holo,'knight',white,cell),queen=piece(holo,'queen',white,cell);
  whiteKing.position.copy(spot(0));knight.rotation.y=.60;
  const route=[spot(7),spot(9),spot(2),spot(3),spot(4),spot(7)];
  const marker=gpBox(holo,wire,cell-.004,.001,cell-.004,0,-.0003,0);
  const mate=weaponMachineDisplay(holo,.235,.066,0,.050,-.093,'#ffdfa1',false);
  mate.mesh.name='checkmate-title';mate.mesh.rotation.x=-.78;mate.draw(['CHECKMATE'],true);
  const facing=new THREE.Quaternion().setFromEuler(new THREE.Euler(.78,0,-.08));
  const muzzleSpark=new THREE.Sprite(new THREE.SpriteMaterial({map:_getSparkTexture(),color:0xffcc54,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  muzzleSpark.userData.eqFx=true;muzzleSpark.position.set(0,.020,-.272);g.add(muzzleSpark);
  g._flash=makeMuzzleFlash();g._flash.position.set(0,.020,-.266);g.add(g._flash);
  g._kickZ=.022;g._inspectFrameCenter=new THREE.Vector3(0,.066,-.040);g._inspectFrameOffset=new THREE.Vector3();
  g.userData.iconView=[1,.50,.13];
  g._checkmate={deck,minis,lid,hammer,holo,king,knight,queen,mate:mate.mesh,muzzleSpark,light};

  let turn=0,captured=false,shotAt=-Infinity,shotClack=false,reloadRun=0,reloadTurn=0,reloadCaptured=false;
  let inspectRun=0,inspectBeat=0;
  const tile=(i,layout)=>tiles[(i+layout)%4];
  const poseBase=layout=>minis.forEach((p,i)=>{p.position.copy(tile(i,layout));p.visible=true;p.rotation.z=0;});
  const poseCapture=(layout,age)=>{
    const actor=(4-layout)%4,victim=(actor+1)%4;
    minis[actor].position.lerpVectors(tiles[0],tiles[1],_eqSm((age-.012)/.12));
    const drop=_eqSm((age-.076)/.11);
    minis[victim].position.set(tiles[1].x+drop*.004,-drop*.025,tiles[1].z);
    minis[victim].rotation.z=-drop*1.30;minis[victim].visible=drop<.99;
  };
  g._shotPose=()=>{shotAt=performance.now()/1000;captured=true;shotClack=false;hammer.rotation.x=-.44;return g._flash;};
  g._calm=()=>{
    captured=false;shotAt=-Infinity;shotClack=false;reloadRun=inspectRun=inspectBeat=0;
    poseBase(turn);lid.rotation.x=hammer.rotation.x=0;deck.scale.setScalar(1);
    holo.visible=mate.mesh.visible=muzzleSpark.visible=false;light.color.setHex(0x78522d);
  };
  g._tick=(dt,now,assembling)=>{
    poseBase(turn);
    if(assembling&&_equip?.model===g){
      const e=(now*1000-_equip.t0)/_equip.dur;
      const move=_eqSm((e-.27)/.52),from=(turn+1)%4;
      minis[0].position.lerpVectors(tiles[from],tiles[turn],move);
      minis[0].position.y=.006*Math.sin(move*Math.PI);
      minis[1].position.lerpVectors(tiles[turn],tiles[from],move);
      light.color.setHex(e>.23&&e<.92?0xffdb7d:0x78522d);
      lid.rotation.x=.20*Math.sin(Math.PI*move);return;
    }
    const t=g._reloadStart&&g._reloadDur?(Date.now()-g._reloadStart)/g._reloadDur:1;
    const inspect=g._inspectMode&&t>=0&&t<1,reload=!g._inspectMode&&t>=0&&t<1;
    const age=now-shotAt;
    if(reload&&reloadRun!==g._reloadStart){reloadRun=g._reloadStart;reloadTurn=turn;reloadCaptured=captured;}
    if(reload&&t>=.85){turn=(reloadTurn+1)%4;captured=false;}
    if(reload){
      poseBase(reloadTurn);
      if(reloadCaptured)poseCapture(reloadTurn,age);
      const u=_eqSm((t-.18)/.60);
      minis.forEach((p,i)=>{
        p.position.lerp(tile(i,reloadTurn+1),u);p.rotation.z*=1-u;
        if(reloadCaptured&&!p.visible&&u>.18)p.visible=true;
      });
    }else if(captured)poseCapture(turn,age);
    const service=reload?_eqSm((t-.04)/.16)*(1-_eqSm((t-.77)/.17)):0;
    const expand=inspect?_eqSm((t-.12)/.14)*(1-_eqSm((t-.87)/.11)):0;
    deck.scale.setScalar(1+.13*expand);
    lid.rotation.x=1.28*service+.68*expand;
    hammer.rotation.x=-.46*(1-_eqSm((age-.018)/.12))+.28*service;
    light.color.setHex(expand>.1||service>.2||age<.16?0xffdb7d:0x78522d);
    muzzleSpark.visible=age>=0&&age<.115;
    if(muzzleSpark.visible){muzzleSpark.scale.setScalar(.044+.060*age);muzzleSpark.material.opacity=1-_eqSm(age/.115);}
    if(age>=.13&&!shotClack&&captured){shotClack=true;playEquipSound('clack');}
    if(inspect&&inspectRun!==g._reloadStart){inspectRun=g._reloadStart;inspectBeat=0;}
    holo.visible=inspect&&t>.19&&t<.95;
    if(holo.visible){
      const fold=_eqSm((t-.84)/.11),rise=_eqSm((t-.19)/.13);
      holo.position.set(0,.048+.108*rise*(1-fold),-.048);
      holo.scale.setScalar(Math.max(.015,rise*(1-fold)));
      holo.quaternion.copy(g.quaternion).invert().multiply(facing);
      const move=(p,idx,u,lift=0)=>{p.position.lerpVectors(route[idx],route[idx+1],u);p.position.y=lift*Math.sin(u*Math.PI);};
      move(knight,0,_eqSm((t-.33)/.10),.023);
      move(king,2,_eqSm((t-.46)/.08));
      move(queen,4,_eqSm((t-.57)/.11));
      king.rotation.z=-1.52*_eqSm((t-.69)/.075);king.position.y+=.007*_eqSm((t-.69)/.075);
      marker.visible=t>.34&&t<.77;
      const last=t>.57?route[5]:t>.46?route[3]:route[1];
      marker.position.set(last.x,-.0005,last.z);
      mate.mesh.visible=t>.746&&t<.92;
      mate.mesh.material.opacity=_eqSm((t-.746)/.035)*(1-_eqSm((t-.87)/.05));
      const beats=[[.32,'clink'],[.435,'tick'],[.54,'tick'],[.68,'clack'],[.765,'chime']];
      while(inspectBeat<beats.length&&t>=beats[inspectBeat][0])playEquipSound(beats[inspectBeat++][1]);
    }else mate.mesh.visible=false;
  };
  g._calm();g._greebled=g._handDetailed=g._blended=true;g.userData.realismDetailed=true;
  g.position.set(.10,-.10,-.22);return g;
}

function buildCerberusAMR() {
  const g=new THREE.Group(),armor=gpFinish(0x202329,.48,.55,'steel'),steel=gpFinish(0x697580,.31,.78,'steel');
  const black=GUN_MATS.inner(),grip=GUN_MATS.grip(),crimson=gpFinish(0x791e29,.39,.55,'steel');
  const light=new THREE.MeshBasicMaterial({color:0xff473c,toneMapped:false});
  gpPlate(g,armor,[[-.281,-.017],[-.266,.034],[-.177,.052],[.124,.052],[.158,.031],[.155,-.031],[.090,-.038],[.070,-.058],[-.057,-.054],[-.074,-.027]],.070);
  gpPlate(g,grip,[[.019,-.042],[.062,-.039],[.076,-.137],[.038,-.146],[.003,-.076]],.040);
  gpBox(g,armor,.048,.011,.058,0,-.079,-.023);
  gpBox(g,armor,.048,.043,.011,0,-.058,-.050);
  gpBox(g,steel,.007,.019,.006,0,-.057,-.014,.23);
  gpBox(g,black,.043,.008,.218,0,.056,-.043);
  for(let i=0;i<11;i++)gpBox(g,steel,.046,.005,.008,0,.060,-.141+i*.019);
  gpOpenMuzzle(g,.019,.010,.297,0,.008,-.384,steel,black);
  gpOpenMuzzle(g,.028,.011,.055,0,.008,-.536,armor,black,true);
  const optic=gpReflexSight(g,0,.093,.015,.060);
  for(const s of [-1,1]){
    gpBox(optic,armor,.008,.046,.060,s*.025,0,-.024);
    gpBox(optic,crimson,.004,.020,.029,s*.030,.002,-.026,0,0,-s*.22);
    gpBox(g,crimson,.003,.028,.116,s*.0355,.010,.020);
    gpBox(g,black,.004,.018,.092,s*.038,.010,.017);
    gpBox(g,light,.004,.004,.033,s*.040,.024,.002);
    gpCyl(g,steel,.005,.005,.004,6,s*.037,.035,.073,0,Math.PI/2);
    const label=weaponMachineDisplay(g,.129,.052,s*.041,.005,.023,'#e1e6e9',false);
    label.mesh.rotation.y=s*Math.PI/2;label.draw(['CERBERUS // MK-IV','HARD RECOIL / 04']);
  }
  gpBox(optic,armor,.057,.008,.057,0,.026,-.024);
  const finder=weaponMachineDisplay(optic,.038,.015,0,-.015,.008,'#ff624f',false);
  finder.mesh.name='cerberus-rangefinder';finder.draw(['STANDBY']);

  const stock=new THREE.Group();stock.name='cerberus-brace';stock.position.z=.138;g.add(stock);
  gpPlate(stock,armor,[[.012,.034],[.069,.045],[.081,.023],[.080,-.068],[.049,-.078],[.029,-.033],[.006,-.018]],.057);
  gpBox(stock,grip,.057,.102,.015,0,-.015,.081,.04);
  for(const s of [-1,1]){
    gpCyl(g,armor,.010,.010,.075,8,s*.025,.010,.148);
    gpCyl(stock,steel,.006,.006,.111,8,s*.025,.010,.009);
    gpBox(stock,crimson,.003,.013,.043,s*.029,.019,.040,.15);
  }
  gpPart(g,'main',()=>{
    gpCyl(g,steel,.005,.005,.025,8,.047,.020,.076,0,Math.PI/2);
    gpBox(g,black,.016,.018,.024,.061,.020,.076,.1);
  },{x:.041,y:.020,z:.076});
  gpPart(g,'magazine',()=>{
    gpPlate(g,black,[[.063,-.046],[.118,-.046],[.128,-.099],[.081,-.109],[.064,-.073]],.038);
    gpBox(g,steel,.042,.009,.051,0,-.103,.103,.16);
    gpBox(g,crimson,.041,.006,.042,0,-.090,.101,.14);
  },{x:0,y:-.042,z:.094});
  g._anchorOverride={mag:{x:0,y:-.065,z:.094},breech:{x:.035,y:.020,z:.076}};
  const fins=[-1,1].map(s=>{
    const p=new THREE.Group();p.name='cerberus-stabilizer-'+s;p.position.set(s*.036,.036,-.126);g.add(p);
    gpPlate(p,armor,[[-.056,-.023],[-.047,.005],[.031,.005],[.044,-.016],[.030,-.027]],.009);
    gpBox(p,crimson,.010,.005,.068,s*.002,-.017,-.009);
    return {p,s};
  });
  const sliders=[-.438,-.329,-.219].map((z,i)=>{
    for(const s of [-1,1])gpCyl(g,steel,.0045,.0045,.103,8,s*.023,-.007,z+.025);
    const p=new THREE.Group();p.name='cerberus-recoil-stage-'+(i+1);p.position.set(0,.008,z);g.add(p);
    gpBox(p,armor,.058,.012,.064,0,.027,0,.04);
    gpBox(p,armor,.058,.013,.060,0,-.027,0,-.04);
    for(const s of [-1,1]){
      gpPlate(p,armor,[[-.032,-.024],[-.035,.013],[-.022,.025],[.030,.025],[.034,-.018],[.021,-.027]],.011,s*.025);
      gpBox(p,crimson,.003,.009,.027,s*.031,.008,.009,.33);
      gpCyl(p,steel,.0045,.0045,.003,6,s*.032,-.011,-.014,0,Math.PI/2);
    }
    return {p,z};
  });
  const diagnostics=weaponMachineDisplay(g,.314,.145,.112,.125,-.034);
  diagnostics.mesh.name='cerberus-diagnostic-display';diagnostics.mesh.userData.eqFx=true;
  const projector=gpBox(g,light,.018,.005,.022,.041,.047,-.044);
  g._flash=makeMuzzleFlash();g._flash.position.set(0,.006,-.576);g.add(g._flash);
  g._kickZ=.036;g._cerberus={stock,fins,sliders,diagnostics:diagnostics.mesh,finder:finder.mesh};
  g._inspectFrameCenter=new THREE.Vector3(.071,.065,-.19);g._inspectFrameOffset=new THREE.Vector3();
  const ray=new THREE.Ray(),hit=new THREE.Vector3();
  let aim=0,shotAt=-Infinity,stage=3,rangeAt=0;
  g._shotPose=()=>{shotAt=performance.now()/1000;stage=0;return g._flash;};
  g._calm=()=>{
    aim=rangeAt=0;shotAt=-Infinity;stage=3;stock.position.z=.138;
    sliders.forEach(({p,z})=>{p.position.z=z;});fins.forEach(({p})=>{p.rotation.z=0;});
    diagnostics.mesh.visible=projector.visible=false;finder.draw(['STANDBY']);
  };
  g._tick=(dt,now,assembling)=>{
    if(assembling)return;
    const t=g._reloadStart&&g._reloadDur?(Date.now()-g._reloadStart)/g._reloadDur:1;
    const inspect=g._inspectMode&&t>=0&&t<1,reload=!g._inspectMode&&t>=0&&t<1;
    const ads=isADS&&weaponModels[currentWeaponIdx]===g&&!inspect&&!reload;
    aim+=((ads?1:0)-aim)*(1-Math.exp(-dt*20));
    const age=now-shotAt,delays=[0,.052,.108];
    const compress=(at)=>at>=0&&at<.24?_eqSm(at/.021)*(1-_eqSm((at-.036)/.204)):0;
    const diagnose=inspect?_eqSm((t-.18)/.12)*(1-_eqSm((t-.84)/.12)):0;
    stock.position.z=.138+.066*Math.max(aim,diagnose)-.026*compress(age-.108);
    fins.forEach(({p,s})=>{p.rotation.z=s*1.32*Math.max(aim,diagnose);});
    sliders.forEach(({p,z},i)=>{
      const travel=inspect?_eqSm((t-.23-i*.065)/.1)*(1-_eqSm((t-.70-i*.043)/.12)):0;
      p.position.z=z-.024*aim+(.052-i*.007)*compress(age-delays[i])+.056*travel;
    });
    while(stage<3&&age>=delays[stage]){playEquipSound(stage===2?'cling':'snapin');stage++;}
    if(ads&&now>=rangeAt){
      rangeAt=now+.15;camera.getWorldPosition(ray.origin);camera.getWorldDirection(ray.direction);
      let distance=150;
      for(const box of wallColliders){if(ray.intersectBox(box,hit))distance=Math.min(distance,hit.distanceTo(ray.origin));}
      const enemy=_nearestAbilityRayHit(ray.origin,ray.direction,distance,.55);
      if(enemy)distance=enemy.t;
      finder.draw([distance>=150?'RNG 150+ M':`RNG ${Math.round(distance)} M`,aim>.80?'RECOIL: ARMED':'DEPLOYING']);
    }else if(!ads&&rangeAt){rangeAt=0;finder.draw(['STANDBY']);}
    const show=inspect&&t>.29&&t<.90;
    diagnostics.mesh.visible=projector.visible=show;
    if(show){
      diagnostics.mesh.quaternion.copy(g.quaternion).invert();
      diagnostics.mesh.material.opacity=_eqSm((t-.29)/.07)*(1-_eqSm((t-.83)/.07));
      diagnostics.draw(['CERBERUS SYSTEMS','HYDRAULICS: ONLINE','STRUCTURAL INTEGRITY: 100%',t>.58?'COMBAT READY':'CYCLING RECOIL SYSTEM']);
    }
  };
  g._calm();g._greebled=g._handDetailed=g._blended=true;g.userData.realismDetailed=true;
  g.position.set(.12,-.10,-.25);return g;
}

function buildAUG() {
  // 🔫 AK-20 -> Steyr AUG, remade. Still a bullpup, so the silhouette is nothing like the rifle it replaces: one olive polymer
  // body from the butt to the barrel's root, the magazine BEHIND the trigger, the full hoop trigger guard, and the folding
  // vertical foregrip. What changed is two things that used to be painted on. The magazine is now one long banana, bent
  // forward toward the muzzle, smoked polymer with the brass showing through. And the sight is a real scope (gpOptic): a
  // tube with a glass at each end in its carry handle, the same optic the SCAR-H carries, so aiming lines up through it.
  const g = new THREE.Group(), M = _milMats();
  const mag = new THREE.MeshPhongMaterial({ color: 0x59664a, shininess: 70, specular: 0xb6c288, transparent: true, opacity: 0.62, depthWrite: false });
  const brass = gpFinish(0xc39a3c, .30, .85, 'steel');

  // ── The body: one continuous polymer shell from butt to muzzle end ───────
  gpContouredPart(g, M.od, [
    [0.300,-0.030],[0.300,0.036],[0.130,0.048],[-0.070,0.046],[-0.150,0.030],
    [-0.150,-0.012],[-0.040,-0.026],[0.120,-0.034],
  ], 0.052, 0, 0.006);
  gpBox(g, M.black, 0.054, 0.058, 0.014, 0, 0.004, 0.304, 0.10);    // rubber butt pad
  gpBox(g, M.dark, 0.055, 0.005, 0.150, 0, 0.0465, 0.140);          // shell seam
  gpBox(g, M.black, 0.056, 0.030, 0.028, 0, 0.004, 0.246);          // sling loop block
  gpBox(g, M.bright, 0.010, 0.006, 0.022, 0, -0.026, 0.250);        // sling loop
  gpBox(g, M.dark, 0.0525, 0.003, 0.230, 0, -0.012, 0.150);         // the lower shell seam
  gpBox(g, M.dark, 0.006, 0.026, 0.060, 0.027, 0.014, 0.066);       // ejection port, right side
  gpBox(g, M.black, 0.008, 0.030, 0.064, 0.026, 0.014, 0.066);      // its dust-cover lip

  // ── The magazine: one banana, bent forward, behind the grip ──────────────
  // Six segments of smoked polymer, each tilted a little more than the last so the bottom swings forward toward the muzzle; two brass
  // rounds visible in each, a witness rib across it, and a throat where it enters the stock.
  gpBox(g, M.black, 0.040, 0.026, 0.034, 0, -0.016, 0.156);         // magwell throat
  gpBox(g, M.bright, 0.010, 0.012, 0.010, 0.022, -0.020, 0.128);    // paddle release
  let top = { y: -0.014, z: 0.160 }, ang = 0.03;
  const SEG = 0.030;
  for (let i = 0; i < 6; i++) {
    const cy = top.y - 0.5 * SEG * Math.cos(ang), cz = top.z - 0.5 * SEG * Math.sin(ang);
    gpBox(g, mag, 0.027, SEG + 0.001, 0.050, 0, cy, cz, ang);
    gpBox(g, M.dark, 0.0285, 0.0030, 0.0515, 0, cy + 0.011 * Math.cos(ang), cz + 0.011 * Math.sin(ang), ang);      // the rib between rounds
    [-0.007, 0.008].forEach(d => gpBox(g, brass, 0.016, 0.0095, 0.024, 0, cy + d * Math.cos(ang), cz + d * Math.sin(ang) + 0.002, ang));   // the rounds in the stack
    top = { y: top.y - SEG * Math.cos(ang), z: top.z - SEG * Math.sin(ang) };
    ang += 0.075;
  }
  gpBox(g, M.black, 0.030, 0.012, 0.054, 0, top.y - 0.004, top.z + 0.003, ang + 0.05);   // floorplate

  // ── Grip and the wrap-around trigger guard the AUG is known for ──────────
  gpContouredPart(g, M.od, [
    [0.060,-0.030],[0.086,-0.052],[0.088,-0.148],[0.058,-0.164],[0.028,-0.092],[0.026,-0.036],
  ], 0.036, 0, 0.005);
  for (let i = 0; i < 5; i++) gpBox(g, M.dark, 0.038, 0.004, 0.008, 0, -0.058 - i * 0.020, 0.056 + i * 0.004, 0.30);
  // The guard is a full hoop enclosing the whole hand, not a finger loop.
  gpContouredPart(g, M.od, [
    [0.024,-0.030],[0.026,-0.106],[-0.030,-0.110],[-0.032,-0.030],[-0.020,-0.026],[0.012,-0.026],
  ], 0.034, 0, 0.004);
  gpBox(g, M.dark, 0.036, 0.076, 0.044, 0, -0.068, -0.002);         // the opening through it
  gpBox(g, M.bright, 0.006, 0.016, 0.006, 0, -0.040, 0.010, 0.20);  // trigger

  // ── The sight: a carry handle with a real scope in it ────────────────────
  gpBox(g, M.od, 0.036, 0.012, 0.250, 0, 0.052, 0.012);             // the housing the handle rises from
  gpBox(g, M.black, 0.030, 0.004, 0.236, 0, 0.060, 0.012);          // a flat for it to sit on
  gpOptic(g, 0, 0.078, 0.020, 0.215, 0.0185, 0.060);

  // ── Barrel, gas system, foregrip ─────────────────────────────────────────
  gpCyl(g, M.park, 0.0115, 0.0115, 0.250, 16, 0, 0.006, -0.268);
  gpCyl(g, M.steel, 0.0165, 0.0165, 0.042, 16, 0, 0.006, -0.176);   // barrel trunnion
  gpCyl(g, M.park, 0.0075, 0.0075, 0.120, 12, 0, 0.032, -0.230);    // gas tube
  gpBox(g, M.steel, 0.026, 0.030, 0.030, 0, 0.020, -0.294);         // gas block
  gpCyl(g, M.dark, 0.0060, 0.0060, 0.014, 8, 0, 0.040, -0.294);     // gas port
  gpOpenMuzzle(g, 0.0150, 0.0085, 0.040, 0, 0.006, -0.392, M.park, M.dark, true);   // the slotted flash hider
  // Folding vertical foregrip, down and slightly forward.
  gpContouredPart(g, M.od, [
    [-0.214,-0.012],[-0.196,-0.030],[-0.214,-0.132],[-0.246,-0.128],[-0.248,-0.026],[-0.238,-0.010],
  ], 0.030, 0, 0.004);
  gpBox(g, M.black, 0.032, 0.012, 0.030, 0, -0.136, -0.232, 0.10);  // grip cap
  gpBox(g, M.black, 0.040, 0.020, 0.070, 0, -0.006, -0.232);        // grip hinge block

  // ── Charging handle down the left (it is the part the reload works) ──────
  gpBox(g, M.steel, 0.012, 0.012, 0.070, -0.032, 0.030, 0.022);
  gpPart(g, 'main', () => { gpBox(g, M.bright, 0.020, 0.014, 0.018, -0.036, 0.030, 0.058); });   // the knob
  g._parts.main.userData.chargingHandle = true;
  _milPlaque(g, 'STEYR AUG', 'A1  /  5.56x45 NATO', 0.090, 0.024, 0.0268, 0.020, 0.196);

  const flash = makeMuzzleFlash();
  flash.position.set(0, 0.006, -0.412);
  g.add(flash);
  g._flash = flash; g._kickZ = 0.014;
  // Hand-built, so the greebler and welder leave it alone: the scope and the charging handle are meant to stand proud.
  g._greebled = true; g._handDetailed = true;
  // Bullpup: the magazine is behind the grip, so a reload prop flying to the usual magwell offset would arrive in front of
  // the trigger, at nothing.
  g._anchorOverride = { mag: { x: 0, y: -0.075, z: 0.150 } };
  g.position.set(0.12, -0.1, -0.25);
  return g;
}

function buildWaterBalloonLauncher() {
  // 🎈 Grenade launcher -> water balloon launcher. Clear plastic drum with six
  // balloons visible in it, a garden-hose feed and a bicycle-pump handle.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const plastic = new THREE.MeshPhongMaterial({ color: 0x3a9ad8, shininess: 90, specular: 0xbfe6ff });
  const clear   = new THREE.MeshPhongMaterial({ color: 0xcfe8f5, shininess: 150, specular: 0xffffff,
                                                transparent: true, opacity: 0.42 });
  const hose    = new THREE.MeshPhongMaterial({ color: 0x2f8a3a, shininess: 40, specular: 0x7ac08a });
  const BAL = [0xff5566, 0xffcc33, 0x66dd55, 0xff77cc, 0x55bbff, 0xaa77ff];
  gpBox(g, plastic, 0.052, 0.062, 0.150, 0, 0.004, 0.084);            // body
  gpBox(g, inner,  0.053, 0.006, 0.120, 0, 0.036, 0.084);
  gpPart(g, 'main', () => {
    gpCyl(g, clear, 0.062, 0.062, 0.096, 16, 0, 0.010, -0.020);        // the drum
    gpCyl(g, plastic, 0.066, 0.066, 0.010, 16, 0, 0.010, -0.066);
    gpCyl(g, plastic, 0.066, 0.066, 0.010, 16, 0, 0.010,  0.026);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, cx = Math.cos(a) * 0.036, cy = 0.010 + Math.sin(a) * 0.036;
      gpPart(g, 'ammo', () => {
        const bal = new THREE.MeshPhongMaterial({ color: BAL[i], shininess: 120, specular: 0xffffff });
        gpCyl(g, bal, 0.0175, 0.0175, 0.072, 10, cx, cy, -0.020);      // the balloon
        gpCyl(g, bright, 0.0055, 0.0055, 0.012, 8, cx, cy, 0.018);     // its knot
      });
    }
  }, { x: 0, y: 0.010, z: -0.020 });
  g._parts.main._chambers = 6;
  g._anchorPart = { mag: 'main' };
  gpCyl(g, plastic, 0.020, 0.020, 0.180, 12, 0, 0.010, -0.150);        // spout
  gpCyl(g, inner, 0.015, 0.015, 0.012, 12, 0, 0.010, -0.236);
  // Garden hose looping down off the side, because of course it does.
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    gpCyl(g, hose, 0.010, 0.010, 0.038, 8,
          -0.030 - Math.sin(t * 3.0) * 0.016, -0.030 - t * 0.048, 0.030 + t * 0.028, Math.PI / 2, 0.5);
  }
  gpBox(g, hose, 0.020, 0.020, 0.020, -0.030, -0.014, 0.030);
  gpPlate(g, plastic, [                                                 // pump grip
    [0.086,-0.034],[0.120,-0.058],[0.126,-0.150],[0.098,-0.168],[0.070,-0.086],[0.064,-0.040],
  ], 0.038, 0);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.040, 0.004, 0.009, 0, -0.064 - i * 0.019, 0.096 + i * 0.005, 0.32);
  gpBox(g, steel, 0.026, 0.014, 0.040, 0, -0.030, 0.020);              // trigger housing
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.038, 0.014, 0.22);
  gpBox(g, plastic, 0.046, 0.030, 0.062, 0, 0.000, 0.176);             // stock stub
  gpBox(g, inner, 0.048, 0.006, 0.020, 0, 0.016, 0.204);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.248); g.add(flash);
  g._flash = flash; g._kickZ = 0.026; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildSpyPistol() {
  // 🕵️ Pistol -> spy pistol. Slim slide, oversized suppressor, walnut grip and
  // a tiny red ready-light. Understated on purpose: it is the quiet one.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const inner = GUN_MATS.inner(), wood = GUN_MATS.wood();
  const noir = new THREE.MeshPhongMaterial({ color: 0x14161a, shininess: 70, specular: 0x6a7280 });
  const glow = new THREE.MeshBasicMaterial({ color: 0xff3344 });
  gpBox(g, noir, 0.030, 0.038, 0.150, 0, 0.026, -0.010);               // slide
  gpBox(g, inner, 0.031, 0.005, 0.120, 0, 0.046, -0.010);
  for (let i = 0; i < 6; i++) gpBox(g, inner, 0.032, 0.020, 0.005, 0, 0.026, 0.040 + i * 0.009); // serrations
  gpBox(g, steel, 0.026, 0.026, 0.100, 0, 0.000, 0.010);               // frame
  gpBox(g, inner, 0.006, 0.020, 0.044, 0.014, 0.026, 0.018);           // ejection port
  gpCyl(g, blued, 0.0245, 0.0245, 0.150, 14, 0, 0.026, -0.140);        // suppressor
  for (let i = 0; i < 5; i++) gpCyl(g, inner, 0.0252, 0.0252, 0.006, 14, 0, 0.026, -0.086 - i * 0.026);
  gpCyl(g, inner, 0.0105, 0.0105, 0.012, 12, 0, 0.026, -0.212);
  gpCyl(g, bright, 0.0265, 0.0265, 0.008, 14, 0, 0.026, -0.070);       // mount collar
  gpPlate(g, wood, [                                                    // walnut grip
    [0.052,-0.016],[0.078,-0.038],[0.082,-0.122],[0.054,-0.136],[0.030,-0.066],[0.028,-0.022],
  ], 0.030, 0);
  for (let i = 0; i < 6; i++) gpBox(g, inner, 0.032, 0.003, 0.007, 0, -0.038 - i * 0.016, 0.050 + i * 0.004, 0.30);
  gpBox(g, bright, 0.010, 0.010, 0.008, 0, -0.030, 0.062);             // magazine catch
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0030, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI / 2, -0.42); guard.position.set(0, -0.020, 0.008); g.add(guard);
  gpBox(g, bright, 0.005, 0.013, 0.005, 0, -0.014, 0.008, 0.20);       // trigger
  gpBox(g, noir, 0.012, 0.010, 0.014, 0, 0.050, 0.052);                // rear sight
  gpBox(g, bright, 0.003, 0.008, 0.004, 0, 0.050, -0.062);             // front sight
  gpCyl(g, glow, 0.0035, 0.0035, 0.004, 8, 0.013, 0.038, 0.048);       // ready light
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.026, -0.222); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildLeafBlower() {
  // 🍃 SG-8 -> leaf blower. Wide plastic housing, corrugated tube, a pull cord
  // and a warning sticker nobody has ever read.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright(), steel = GUN_MATS.steel();
  const shell = new THREE.MeshPhongMaterial({ color: 0xe8631c, shininess: 80, specular: 0xffc49a });
  const dark  = new THREE.MeshPhongMaterial({ color: 0x24262a, shininess: 30, specular: 0x50545c });
  const label = new THREE.MeshBasicMaterial({ color: 0xf2e63a });
  gpBox(g, shell, 0.070, 0.086, 0.190, 0, 0.012, 0.096);               // motor housing
  gpBox(g, dark,  0.072, 0.014, 0.150, 0, 0.056, 0.096);
  for (let i = 0; i < 6; i++) gpBox(g, inner, 0.074, 0.006, 0.010, 0, 0.030, 0.030 + i * 0.026); // vents
  gpBox(g, label, 0.020, 0.026, 0.002, 0.036, 0.016, 0.070);           // warning sticker
  gpCyl(g, dark, 0.030, 0.030, 0.060, 14, 0, 0.012, -0.010);           // fan shroud
  gpCyl(g, inner, 0.0245, 0.0245, 0.010, 14, 0, 0.012, -0.040);
  // Corrugated tube: rings down its length, tapering to the nozzle.
  for (let i = 0; i < 9; i++) {
    const t = i / 8, r = 0.026 - t * 0.008;
    gpCyl(g, shell, r, r, 0.020, 12, 0, 0.012, -0.056 - i * 0.026);
    gpCyl(g, dark,  r + 0.003, r + 0.003, 0.006, 12, 0, 0.012, -0.066 - i * 0.026);
  }
  gpCyl(g, dark, 0.020, 0.024, 0.030, 12, 0, 0.012, -0.300);           // nozzle flare
  gpCyl(g, inner, 0.0145, 0.0145, 0.012, 12, 0, 0.012, -0.318);
  gpPlate(g, dark, [                                                    // handle over the top
    [0.130,0.062],[0.150,0.086],[0.052,0.098],[0.020,0.078],[0.046,0.062],[0.114,0.052],
  ], 0.034, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.036, 0.004, 0.010, 0, 0.090, 0.058 + i * 0.016);
  gpBox(g, bright, 0.008, 0.014, 0.020, 0, 0.060, 0.038, 0.22);        // throttle trigger
  gpCyl(g, bright, 0.014, 0.014, 0.008, 10, -0.038, 0.030, 0.150);     // pull-cord boss
  gpCyl(g, inner, 0.0045, 0.0045, 0.060, 8, -0.052, 0.014, 0.150, 0, 0.6);
  gpBox(g, dark, 0.050, 0.024, 0.040, 0, -0.026, 0.150);               // battery pack
  gpBox(g, bright, 0.020, 0.006, 0.014, 0, -0.040, 0.150);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.330); g.add(flash);
  g._flash = flash; g._kickZ = 0.020; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildSlushieMachine() {
  // 🥤 Freeze gun -> slushie machine. A clear hopper of blue slush with an auger
  // turning in it, a chrome tap and a drip tray.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright(), steel = GUN_MATS.steel();
  const chrome = new THREE.MeshPhongMaterial({ color: 0xd8dce2, shininess: 180, specular: 0xffffff });
  const tank   = new THREE.MeshPhongMaterial({ color: 0xd8f0ff, shininess: 160, specular: 0xffffff,
                                               transparent: true, opacity: 0.38 });
  const slush  = new THREE.MeshPhongMaterial({ color: 0x3aa8e8, shininess: 60, specular: 0xbfe6ff,
                                               transparent: true, opacity: 0.88 });
  const trim   = new THREE.MeshPhongMaterial({ color: 0xe03a5a, shininess: 70, specular: 0xffb0c0 });
  gpCyl(g, tank, 0.052, 0.052, 0.170, 16, 0, 0.026, 0.010, Math.PI / 2, 0);   // hopper
  gpCyl(g, slush, 0.045, 0.045, 0.140, 16, 0, 0.020, 0.010, Math.PI / 2, 0);  // the slush
  gpCyl(g, chrome, 0.056, 0.056, 0.012, 16, 0, 0.026, 0.098, Math.PI / 2, 0); // rim
  gpCyl(g, trim,   0.056, 0.056, 0.012, 16, 0, 0.026, -0.078, Math.PI / 2, 0);
  gpPart(g, 'main', () => {                                             // the auger turns
    gpCyl(g, chrome, 0.008, 0.008, 0.150, 10, 0, 0.026, 0.010, Math.PI / 2, 0);
    for (let i = 0; i < 7; i++)
      gpBox(g, chrome, 0.060, 0.004, 0.018, 0, 0.026, -0.052 + i * 0.022, 0, 0, i * 0.9);
  }, { x: 0, y: 0.026, z: 0.010 });
  g._parts.main._chambers = 7;
  gpBox(g, chrome, 0.040, 0.030, 0.040, 0, -0.024, -0.060);             // tap block
  gpCyl(g, chrome, 0.013, 0.013, 0.060, 12, 0, -0.030, -0.102);         // spout
  gpBox(g, trim, 0.012, 0.034, 0.012, 0, -0.006, -0.088, 0.30);         // tap handle
  gpBox(g, chrome, 0.058, 0.006, 0.044, 0, -0.056, -0.096);             // drip tray
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.008, 0.004, 0.040, -0.020 + i * 0.010, -0.052, -0.096);
  gpPlate(g, trim, [                                                     // grip
    [0.070,-0.030],[0.098,-0.052],[0.102,-0.140],[0.074,-0.154],[0.048,-0.080],[0.046,-0.036],
  ], 0.034, 0);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.036, 0.004, 0.008, 0, -0.058 - i * 0.018, 0.078 + i * 0.004, 0.30);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.026, 0.040, 0.22);        // trigger
  gpBox(g, chrome, 0.048, 0.040, 0.040, 0, 0.010, 0.136);               // compressor box
  gpBox(g, inner, 0.050, 0.006, 0.030, 0, 0.032, 0.136);
  const flash = makeMuzzleFlash(); flash.position.set(0, -0.030, -0.136); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildNerfElite() {
  // 🧡 AK20 -> foam blaster. Orange shell, blue furniture, a clear dart drum and
  // the safety-orange muzzle that makes it legal to own. The drum is real: eight darts with orange tips in a clear barrel, and it indexes
  // one dart round with every shot. Racing stripes and an ELITE label on both sides, flip-up sights, a light under the barrel.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const shell = new THREE.MeshPhongMaterial({ color: 0xf07a1c, shininess: 90, specular: 0xffd0a0 });
  const blue  = new THREE.MeshPhongMaterial({ color: 0x2f6fd8, shininess: 80, specular: 0xa8c8ff });
  const grey  = new THREE.MeshPhongMaterial({ color: 0x5a6068, shininess: 40, specular: 0x9aa4b0 });
  const clear = new THREE.MeshPhongMaterial({ color: 0xdfeaf2, shininess: 150, specular: 0xffffff,
                                              transparent: true, opacity: 0.38 });
  const foam  = new THREE.MeshPhongMaterial({ color: 0xf2e63a, shininess: 20, specular: 0x8a8a40 });
  const white = new THREE.MeshPhongMaterial({ color: 0xf4f4ee, shininess: 40, specular: 0xffffff });
  const tipM  = new THREE.MeshPhongMaterial({ color: 0xff5a14, shininess: 30, specular: 0xffc090 });
  const lens  = new THREE.MeshBasicMaterial({ color: 0xbfe6ff });
  gpBox(g, shell, 0.050, 0.098, 0.300, 0, 0.006, -0.010);              // body
  gpBox(g, blue,  0.052, 0.020, 0.230, 0, 0.052, -0.010);              // top rail
  for (let i = 0; i < 7; i++) gpBox(g, inner, 0.054, 0.008, 0.010, 0, 0.062, -0.100 + i * 0.030);
  gpBox(g, grey, 0.054, 0.028, 0.060, 0, 0.030, 0.090);                // charging slide
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.056, 0.020, 0.004, 0, 0.030, 0.070 + i * 0.011);     // its ridges
  gpBox(g, blue, 0.062, 0.016, 0.026, 0, 0.044, 0.116);
  for (const sd of [-1, 1]) {
    gpBox(g, blue, 0.0016, 0.012, 0.220, sd * 0.0258, 0.026, -0.010);                               // racing stripe
    gpBox(g, white, 0.0016, 0.007, 0.080, sd * 0.0258, -0.004, -0.050);                             // the ELITE label
    for (let i = 0; i < 5; i++) gpBox(g, blue, 0.0018, 0.004, 0.010, sd * 0.0259, -0.004, -0.080 + i * 0.016);
  }
  // Clear drum of darts under the body, and it turns.
  const drum = new THREE.Group(); drum.position.set(0, -0.066, -0.020); g.add(drum);
  gpCyl(g, clear, 0.054, 0.054, 0.046, 16, 0, -0.066, -0.020);
  gpCyl(g, blue,  0.058, 0.058, 0.008, 16, 0, -0.066, -0.046);
  gpCyl(g, blue,  0.058, 0.058, 0.008, 16, 0, -0.066, 0.006);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, cx = Math.cos(a) * 0.032, cy = Math.sin(a) * 0.032;
    gpCyl(drum, foam, 0.0090, 0.0090, 0.034, 8, cx, cy, 0);                                         // a dart...
    gpCyl(drum, tipM, 0.0092, 0.0050, 0.012, 8, cx, cy, -0.021);                                    // ...with its orange head
  }
  gpBox(g, shell, 0.034, 0.034, 0.060, 0, -0.030, -0.020);             // drum housing
  gpCyl(g, blue, 0.021, 0.021, 0.190, 12, 0, 0.010, -0.230);           // barrel
  for (let i = 0; i < 3; i++) gpCyl(g, white, 0.0225, 0.0225, 0.006, 12, 0, 0.010, -0.170 - i * 0.050);   // barrel bands
  gpCyl(g, shell, 0.026, 0.026, 0.040, 12, 0, 0.010, -0.336);          // orange muzzle
  gpCyl(g, inner, 0.0135, 0.0135, 0.012, 12, 0, 0.010, -0.354);
  gpBox(g, grey, 0.030, 0.026, 0.110, 0, -0.026, -0.220);              // underrail
  gpCyl(g, grey, 0.011, 0.011, 0.060, 10, 0, -0.030, -0.250);          // a light on it
  gpCyl(g, lens, 0.0085, 0.0085, 0.004, 10, 0, -0.030, -0.282);
  gpBox(g, white, 0.004, 0.022, 0.004, 0, 0.074, -0.150);              // front sight post
  gpBox(g, blue, 0.016, 0.014, 0.008, 0, 0.070, 0.050);                // rear sight
  gpBox(g, inner, 0.006, 0.006, 0.010, 0, 0.078, 0.050);
  gpPlate(g, blue, [                                                    // grip
    [0.082,-0.038],[0.114,-0.062],[0.120,-0.152],[0.096,-0.170],[0.070,-0.088],[0.064,-0.044],
  ], 0.040, 0);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.042, 0.004, 0.009, 0, -0.070 - i * 0.019, 0.094 + i * 0.005, 0.32);
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.058, 0.026, 0.22);       // trigger
  gpPlate(g, shell, [                                                   // stock
    [0.156,-0.040],[0.216,0.010],[0.324,0.012],[0.388,-0.014],[0.382,-0.034],[0.222,-0.050],[0.168,-0.054],
  ], 0.048, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.050, 0.004, 0.034, 0, -0.004 - i * 0.008, 0.270, 0, 0, 0.1);   // stock vents
  gpBox(g, blue, 0.050, 0.054, 0.010, 0, -0.004, 0.400, 0.10);         // butt pad
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.362); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  let was = false;
  g._tick = () => { const fired = !!(g._flash && g._flash.visible); if (fired && !was) drum.rotation.z += Math.PI / 4; was = fired; };   // one dart round per shot
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildStapleGun() {
  // 📎 Burst rifle -> heavy-duty stapler. Pressed-steel body, a visible strip of
  // staples through a window in the magazine, and a sprung handle on top.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const body  = new THREE.MeshPhongMaterial({ color: 0x1f5f8a, shininess: 100, specular: 0xa8d8f0 });
  const chrome= new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 170, specular: 0xffffff });
  const grip  = new THREE.MeshPhongMaterial({ color: 0x24262a, shininess: 30, specular: 0x585c64 });
  const brass = new THREE.MeshPhongMaterial({ color: 0xbfa03a, shininess: 140, specular: 0xffe8a0 });
  gpBox(g, body, 0.044, 0.070, 0.280, 0, 0.010, -0.020);               // pressed body
  gpBox(g, inner, 0.046, 0.008, 0.240, 0, 0.046, -0.020);
  gpBox(g, body, 0.052, 0.020, 0.090, 0, 0.032, 0.070);                // sprung top handle
  gpCyl(g, chrome, 0.009, 0.009, 0.048, 10, 0, 0.042, 0.112, 0, Math.PI / 2);   // hinge pin
  gpBox(g, chrome, 0.030, 0.012, 0.070, 0, 0.026, 0.028);              // spring plate
  for (let i = 0; i < 6; i++) gpCyl(g, chrome, 0.010, 0.010, 0.006, 8, 0, 0.026, -0.002 + i * 0.011, 0, Math.PI / 2);
  // Staple strip visible through a slot.
  gpBox(g, inner, 0.010, 0.026, 0.150, 0.023, -0.006, -0.050);
  for (let i = 0; i < 11; i++) gpBox(g, brass, 0.014, 0.018, 0.005, 0.023, -0.006, -0.116 + i * 0.013);
  gpBox(g, chrome, 0.038, 0.030, 0.040, 0, -0.006, -0.176);            // nose
  gpBox(g, inner, 0.018, 0.008, 0.012, 0, -0.018, -0.196);             // the slot it fires from
  gpPlate(g, grip, [
    [0.086,-0.034],[0.118,-0.058],[0.124,-0.148],[0.098,-0.166],[0.070,-0.084],[0.064,-0.040],
  ], 0.038, 0);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.040, 0.004, 0.009, 0, -0.064 - i * 0.019, 0.096 + i * 0.005, 0.32);
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.030, 0.026, 0.22);
  gpBox(g, brass, 0.016, 0.014, 0.014, -0.026, 0.018, 0.096);          // warning tag
  const flash = makeMuzzleFlash(); flash.position.set(0, -0.014, -0.206); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildSaladSpinner() {
  // 🥗 Minigun -> salad spinner. Six clear tubes of lettuce on a rotating drum,
  // a pull-cord lid and a kitchen-white plastic housing.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const white = new THREE.MeshPhongMaterial({ color: 0xf0f2f2, shininess: 110, specular: 0xffffff });
  const clear = new THREE.MeshPhongMaterial({ color: 0xdfeef2, shininess: 160, specular: 0xffffff,
                                              transparent: true, opacity: 0.40 });
  const leaf  = new THREE.MeshPhongMaterial({ color: 0x5aa832, shininess: 40, specular: 0xa8d88a });
  const green = new THREE.MeshPhongMaterial({ color: 0x2f7a3f, shininess: 70, specular: 0x9ad8a8 });
  gpCyl(g, white, 0.062, 0.062, 0.090, 18, 0, 0.010, 0.120);           // motor tub
  gpCyl(g, green, 0.066, 0.066, 0.014, 18, 0, 0.010, 0.166);           // lid rim
  gpCyl(g, white, 0.030, 0.030, 0.020, 14, 0, 0.010, 0.180);           // pull knob
  gpCyl(g, bright, 0.0045, 0.0045, 0.070, 8, 0.030, 0.010, 0.186, 0, 0.5);
  gpPart(g, 'main', () => {                                             // the basket spins
    gpCyl(g, clear, 0.058, 0.058, 0.200, 18, 0, 0.010, -0.030);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, cx = Math.cos(a) * 0.036, cy = 0.010 + Math.sin(a) * 0.036;
      gpCyl(g, clear, 0.015, 0.015, 0.210, 10, cx, cy, -0.030);
      for (let n = 0; n < 4; n++)
        gpBox(g, leaf, 0.020, 0.018, 0.028, cx, cy, -0.110 + n * 0.048, n * 0.8, 0, n * 0.6);
    }
    gpCyl(g, white, 0.060, 0.060, 0.012, 18, 0, 0.010, -0.132);
  }, { x: 0, y: 0.010, z: -0.030 });
  g._parts.main._chambers = 6;
  g._barrelCluster = g._parts.main;                                     // it spins up like the minigun
  gpCyl(g, white, 0.020, 0.020, 0.030, 12, 0, 0.010, -0.150);
  gpPlate(g, green, [
    [0.086,-0.038],[0.118,-0.062],[0.124,-0.152],[0.098,-0.170],[0.070,-0.088],[0.064,-0.044],
  ], 0.040, 0);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.042, 0.004, 0.009, 0, -0.068 - i * 0.019, 0.096 + i * 0.005, 0.32);
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.034, 0.030, 0.22);
  gpBox(g, white, 0.044, 0.030, 0.060, 0, -0.016, 0.070);              // under-tub
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.170); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._spinRate = 0; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildCapGun() {
  // 🤠 Revolver -> toy cap gun. Red plastic, gold scrollwork, a roll of caps in
  // the cylinder and a pearl grip that is very obviously plastic.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner();
  const red   = new THREE.MeshPhongMaterial({ color: 0xd8222a, shininess: 130, specular: 0xffa0a0 });
  const gold  = new THREE.MeshPhongMaterial({ color: 0xd8a820, shininess: 160, specular: 0xfff0b0 });
  const pearl = new THREE.MeshPhongMaterial({ color: 0xf0ece0, shininess: 150, specular: 0xffffff });
  const cap   = new THREE.MeshPhongMaterial({ color: 0xc8342a, shininess: 40, specular: 0x8a4038 });
  gpBox(g, red, 0.026, 0.040, 0.090, 0, 0.014, 0.024);                 // frame
  gpBox(g, gold, 0.027, 0.006, 0.070, 0, 0.032, 0.024);                // top strap
  gpPart(g, 'main', () => {                                             // cylinder of caps
    gpCyl(g, gold, 0.026, 0.026, 0.044, 12, 0, 0.012, -0.012);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      gpCyl(g, cap, 0.0055, 0.0055, 0.046, 8, Math.cos(a) * 0.015, 0.012 + Math.sin(a) * 0.015, -0.012);
    }
    gpCyl(g, inner, 0.0055, 0.0055, 0.050, 8, 0, 0.012, -0.012);
  }, { x: 0, y: 0.012, z: -0.012 });
  g._parts.main._chambers = 6;
  gpCyl(g, red, 0.013, 0.013, 0.110, 12, 0, 0.014, -0.090);            // barrel
  gpCyl(g, gold, 0.015, 0.015, 0.012, 12, 0, 0.014, -0.140);
  gpCyl(g, inner, 0.0075, 0.0075, 0.010, 10, 0, 0.014, -0.146);
  gpBox(g, gold, 0.006, 0.010, 0.060, 0, 0.032, -0.090);               // rib
  gpBox(g, red, 0.016, 0.020, 0.014, 0, 0.038, 0.060, -0.40);          // spur hammer
  gpPlate(g, pearl, [                                                   // pearl grip
    [0.062,-0.010],[0.090,-0.034],[0.094,-0.126],[0.062,-0.140],[0.036,-0.062],[0.034,-0.016],
  ], 0.032, 0);
  gpBox(g, gold, 0.034, 0.008, 0.012, 0, -0.132, 0.070, 0.28);         // grip cap
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0032, 6, 12, Math.PI * 1.05), gold);
  guard.rotation.set(0, Math.PI / 2, -0.42); guard.position.set(0, -0.016, 0.012); g.add(guard);
  gpBox(g, gold, 0.005, 0.014, 0.005, 0, -0.010, 0.012, 0.20);         // trigger
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.014, -0.152); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildBarcodeScanner() {
  // 🏷️ P90 -> barcode scanner. The handheld pistol kind from a warehouse:
  // angled head with the red window, a little screen, and a coiled cable.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const shell = new THREE.MeshPhongMaterial({ color: 0xe8b818, shininess: 90, specular: 0xfff0a0 });
  const black = new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 60, specular: 0x5a6068 });
  const glass = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const beam  = new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.55 });
  const lcd   = new THREE.MeshBasicMaterial({ color: 0x7ad8a0 });
  gpBox(g, shell, 0.062, 0.070, 0.200, 0, 0.012, -0.030);              // body
  gpBox(g, black, 0.064, 0.018, 0.200, 0, -0.030, -0.030);             // rubber skirt
  gpBox(g, shell, 0.070, 0.086, 0.060, 0, 0.018, -0.150, -0.18);       // angled head
  gpBox(g, black, 0.058, 0.066, 0.006, 0, 0.012, -0.182, -0.18);       // window bezel
  gpBox(g, glass, 0.048, 0.050, 0.004, 0, 0.012, -0.186, -0.18);       // red window
  gpBox(g, beam, 0.120, 0.002, 0.002, 0, 0.004, -0.260);               // the scan line
  gpBox(g, black, 0.040, 0.006, 0.050, 0, 0.049, 0.030);               // screen bezel
  gpBox(g, lcd, 0.032, 0.004, 0.036, 0, 0.052, 0.030);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.024, 0.0015, 0.002, 0, 0.0545, 0.018 + i * 0.008);
  gpCyl(g, bright, 0.004, 0.004, 0.004, 8, 0.022, 0.050, 0.064, 0);    // status LED
  gpPlate(g, black, [                                                   // grip
    [0.036,-0.030],[0.066,-0.046],[0.074,-0.150],[0.044,-0.164],[0.018,-0.074],[0.014,-0.034],
  ], 0.040, 0);
  gpBox(g, shell, 0.012, 0.030, 0.012, 0, -0.056, -0.006, 0.22);       // big trigger
  // Cable runs straight back out of the butt of the grip: a coil hanging
  // under the hand put a third of the model below the frame.
  gpBox(g, black, 0.030, 0.012, 0.030, 0, -0.150, 0.066, 0.30);        // cable boot
  gpCyl(g, black, 0.006, 0.006, 0.070, 6, 0, -0.140, 0.110, 1.9);      // cable
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.008, -0.200); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildLabelMaker() {
  // 🔤 Vector -> label maker. A chunky keyboard, a tiny screen, and a strip of
  // freshly printed label sticking out of the front.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const shell = new THREE.MeshPhongMaterial({ color: 0x2a5ab8, shininess: 90, specular: 0xa8c4ff });
  const keyM  = new THREE.MeshPhongMaterial({ color: 0xeceef2, shininess: 70, specular: 0xffffff });
  const black = new THREE.MeshPhongMaterial({ color: 0x1a1c22, shininess: 50, specular: 0x5a6068 });
  const lcd   = new THREE.MeshBasicMaterial({ color: 0xb8d89a });
  const tape  = new THREE.MeshPhongMaterial({ color: 0xfaf8f0, shininess: 40, specular: 0xffffff });
  gpBox(g, shell, 0.082, 0.050, 0.230, 0, 0.010, -0.010);              // body
  gpBox(g, black, 0.070, 0.006, 0.050, 0, 0.037, 0.070);               // screen bezel
  gpBox(g, lcd, 0.058, 0.004, 0.036, 0, 0.040, 0.070);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.008, 0.001, 0.014, -0.022 + i * 0.011, 0.0425, 0.070);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++)              // keyboard
    gpBox(g, keyM, 0.010, 0.006, 0.010, -0.030 + c * 0.012, 0.037, -0.010 - r * 0.014);
  gpBox(g, bright, 0.024, 0.006, 0.010, 0.022, 0.037, -0.072);         // print key
  gpBox(g, black, 0.084, 0.052, 0.050, 0, 0.010, -0.130);              // cassette door
  gpBox(g, inner, 0.086, 0.004, 0.044, 0, 0.034, -0.130);
  gpBox(g, black, 0.040, 0.010, 0.012, 0, 0.004, -0.160);              // exit slot
  gpBox(g, tape, 0.030, 0.002, 0.070, 0, 0.004, -0.200, 0.10);         // printed label
  for (let i = 0; i < 6; i++) gpBox(g, inner, 0.018, 0.0022, 0.004, 0, 0.0055, -0.176 - i * 0.009, 0.10);
  gpPlate(g, black, [                                                   // grip
    [0.030,-0.014],[0.060,-0.032],[0.068,-0.132],[0.040,-0.146],[0.012,-0.060],[0.010,-0.018],
  ], 0.040, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.026, -0.002, 0.22);      // trigger
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.004, -0.240); g.add(flash);
  g._flash = flash; g._kickZ = 0.009; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildTelescope() {
  // 🔭 SR-X -> telescope. A white refractor tube with a dew shield and blue
  // glass at the front, a finder scope on top, and the focuser at your eye.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const white = new THREE.MeshPhongMaterial({ color: 0xf2f2ee, shininess: 120, specular: 0xffffff });
  const navy  = new THREE.MeshPhongMaterial({ color: 0x1c2a4a, shininess: 80, specular: 0x6a80b0 });
  const brass = new THREE.MeshPhongMaterial({ color: 0xc8a040, shininess: 150, specular: 0xfff0b0 });
  const lens  = new THREE.MeshPhongMaterial({ color: 0x2a6ad8, shininess: 200, specular: 0xffffff, transparent: true, opacity: 0.8 });
  gpCyl(g, white, 0.036, 0.036, 0.300, 18, 0, 0.020, -0.070);          // main tube
  gpCyl(g, navy, 0.044, 0.042, 0.090, 18, 0, 0.020, -0.250);           // dew shield
  gpCyl(g, lens, 0.036, 0.036, 0.004, 18, 0, 0.020, -0.230);           // objective
  gpCyl(g, brass, 0.038, 0.038, 0.010, 18, 0, 0.020, -0.195);          // cell ring
  gpCyl(g, navy, 0.038, 0.038, 0.014, 18, 0, 0.020, 0.080);            // rear cell
  gpCyl(g, black(), 0.016, 0.016, 0.060, 12, 0, 0.020, 0.110);         // focuser draw tube
  gpCyl(g, brass, 0.006, 0.006, 0.070, 8, 0, 0.004, 0.100, 0, Math.PI / 2);   // focus knobs
  gpCyl(g, black(), 0.012, 0.012, 0.012, 10, 0.038, 0.004, 0.100, 0, Math.PI / 2);
  gpCyl(g, black(), 0.012, 0.012, 0.012, 10, -0.038, 0.004, 0.100, 0, Math.PI / 2);
  gpBox(g, black(), 0.030, 0.030, 0.030, 0, 0.020, 0.150);             // star diagonal
  gpCyl(g, black(), 0.012, 0.012, 0.040, 10, 0, 0.050, 0.150, 0);      // eyepiece up
  gpCyl(g, brass, 0.013, 0.013, 0.006, 10, 0, 0.068, 0.150, 0);
  // Finder scope in its ring on top.
  gpCyl(g, navy, 0.011, 0.011, 0.110, 10, 0, 0.078, -0.020);
  gpCyl(g, lens, 0.010, 0.010, 0.003, 10, 0, 0.078, -0.076);
  gpBox(g, white, 0.008, 0.030, 0.010, 0, 0.060, -0.050);
  gpBox(g, white, 0.008, 0.030, 0.010, 0, 0.060, 0.010);
  // Tube rings and dovetail down to the grip.
  gpCyl(g, navy, 0.040, 0.040, 0.012, 18, 0, 0.020, -0.100);
  gpCyl(g, navy, 0.040, 0.040, 0.012, 18, 0, 0.020, 0.020);
  gpBox(g, navy, 0.030, 0.012, 0.160, 0, -0.022, -0.040);
  gpPlate(g, navy, [
    [0.030,-0.026],[0.060,-0.044],[0.068,-0.140],[0.040,-0.154],[0.012,-0.064],[0.008,-0.028],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.040, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.300); g.add(flash);
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
  function black() { return inner; }
}

function buildChampagneBottle() {
  // 🍾 Firework launcher -> champagne. A magnum on the shoulder, gold foil at
  // the neck, the wire cage still on the cork. Every shot is a celebration.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const bottle= new THREE.MeshPhongMaterial({ color: 0x1c3a22, shininess: 200, specular: 0xb0e0b8 });
  const foil  = new THREE.MeshPhongMaterial({ color: 0xd8b040, shininess: 160, specular: 0xfff0a0 });
  const label = new THREE.MeshPhongMaterial({ color: 0xf2ead2, shininess: 60, specular: 0xffffff });
  const cork  = new THREE.MeshPhongMaterial({ color: 0xc89a62, shininess: 20, specular: 0x5a4a30 });
  const wire  = new THREE.MeshPhongMaterial({ color: 0xc8ccd2, shininess: 160, specular: 0xffffff });
  const red   = new THREE.MeshPhongMaterial({ color: 0x9a1a24, shininess: 80, specular: 0xffa0a0 });
  gpCyl(g, bottle, 0.050, 0.050, 0.240, 20, 0, 0.022, 0.060);          // body
  gpCyl(g, inner, 0.030, 0.030, 0.004, 16, 0, 0.022, 0.182);           // punt
  gpCyl(g, bottle, 0.022, 0.050, 0.070, 20, 0, 0.022, -0.095, -Math.PI / 2); // shoulder
  gpCyl(g, foil, 0.020, 0.023, 0.090, 16, 0, 0.022, -0.170);           // foil neck
  gpCyl(g, foil, 0.024, 0.024, 0.012, 16, 0, 0.022, -0.212);           // lip
  gpCyl(g, wire, 0.021, 0.021, 0.004, 12, 0, 0.022, -0.220);           // cage band
  for (let i = 0; i < 4; i++) {                                         // cage struts
    const a = (i / 4) * Math.PI * 2;
    gpBox(g, wire, 0.002, 0.002, 0.030, Math.cos(a) * 0.019, 0.022 + Math.sin(a) * 0.019, -0.236);
  }
  gpCyl(g, cork, 0.018, 0.020, 0.030, 12, 0, 0.022, -0.244);           // cork
  gpCyl(g, wire, 0.018, 0.018, 0.003, 12, 0, 0.022, -0.259);           // cap plate
  gpCyl(g, label, 0.0506, 0.0506, 0.090, 20, 0, 0.022, 0.040);         // label
  gpCyl(g, red, 0.0510, 0.0510, 0.014, 20, 0, 0.022, 0.000);           // label band
  gpCyl(g, foil, 0.0510, 0.0510, 0.006, 20, 0, 0.022, 0.078);
  gpCyl(g, foil, 0.0512, 0.0512, 0.024, 20, 0, 0.022, -0.056);         // neck label
  gpBox(g, inner, 0.030, 0.012, 0.130, 0, -0.030, 0.040);              // cradle
  gpPlate(g, inner, [
    [0.034,-0.034],[0.064,-0.052],[0.072,-0.150],[0.044,-0.164],[0.016,-0.072],[0.012,-0.036],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.048, 0.010, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.022, -0.270); g.add(flash);
  g._flash = flash; g._kickZ = 0.018; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildHotGlueGun() {
  // 🔥 Nail gun -> hot glue gun. Blue body, a glue stick feeding in the back,
  // the metal nozzle glowing, a wire stand folded under, and the string of glue
  // that follows it everywhere.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const blue  = new THREE.MeshPhongMaterial({ color: 0x2c6ad0, shininess: 100, specular: 0xa8c8ff });
  const clear = new THREE.MeshPhongMaterial({ color: 0xf4f2e6, shininess: 160, specular: 0xffffff, transparent: true, opacity: 0.75 });
  const metal = new THREE.MeshPhongMaterial({ color: 0xa8aeb6, shininess: 160, specular: 0xffffff });
  const hot   = new THREE.MeshBasicMaterial({ color: 0xff7a22 });
  const wire  = new THREE.MeshPhongMaterial({ color: 0x8a9098, shininess: 140, specular: 0xffffff });
  gpBox(g, blue, 0.056, 0.078, 0.170, 0, 0.012, -0.020);               // barrel housing
  gpCyl(g, blue, 0.036, 0.040, 0.030, 14, 0, 0.012, -0.118);           // front collar
  gpCyl(g, metal, 0.018, 0.010, 0.040, 12, 0, 0.012, -0.152);          // nozzle
  gpCyl(g, metal, 0.005, 0.003, 0.018, 8, 0, 0.012, -0.180);
  gpCyl(g, hot, 0.0048, 0.0048, 0.004, 8, 0, 0.012, -0.186);           // glowing tip
  const string = gpCyl(g, clear, 0.0015, 0.0015, 0.060, 4, 0, -0.016, -0.186, 0.2); // glue string
  string.rotation.set(0.35, 0, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.058, 0.004, 0.006, 0, 0.040, -0.060 + i * 0.020); // vents
  gpCyl(g, clear, 0.0105, 0.0105, 0.130, 12, 0, 0.012, 0.120);         // glue stick
  gpCyl(g, blue, 0.016, 0.016, 0.016, 12, 0, 0.012, 0.070);            // feed ring
  gpPlate(g, blue, [                                                    // grip
    [0.050,-0.026],[0.080,-0.046],[0.088,-0.154],[0.058,-0.168],[0.028,-0.078],[0.024,-0.030],
  ], 0.040, 0);
  gpPlate(g, bright, [                                                  // squeeze trigger
    [0.000,-0.030],[0.020,-0.034],[0.030,-0.110],[0.012,-0.114],[-0.004,-0.060],
  ], 0.022, 0);
  gpBox(g, wire, 0.060, 0.004, 0.004, 0, -0.030, -0.100);              // folded stand
  gpBox(g, wire, 0.004, 0.004, 0.070, 0.028, -0.030, -0.066);
  gpBox(g, wire, 0.004, 0.004, 0.070, -0.028, -0.030, -0.066);
  gpBox(g, inner, 0.030, 0.014, 0.030, 0, -0.176, 0.080, 0.30);        // cord boot
  gpCyl(g, inner, 0.006, 0.006, 0.060, 6, 0, -0.196, 0.118, 0.9);      // cord
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.196); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildSewingMachine() {
  // 🧵 RPD -> sewing machine. The arm runs forward to the needle, the handwheel
  // turns at the back, a spool sits on top and a strip of fabric feeds through
  // underneath where the belt used to go.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const mint  = new THREE.MeshPhongMaterial({ color: 0x9ad8c0, shininess: 110, specular: 0xe0fff4 });
  const cream = new THREE.MeshPhongMaterial({ color: 0xf2ead8, shininess: 90, specular: 0xffffff });
  const chrome= new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 180, specular: 0xffffff });
  const thread= new THREE.MeshPhongMaterial({ color: 0xd8304a, shininess: 40, specular: 0xffa0b0 });
  const fabric= new THREE.MeshPhongMaterial({ color: 0x3a6ac0, shininess: 20, specular: 0x5a6a8a, side: THREE.DoubleSide });
  gpBox(g, mint, 0.070, 0.050, 0.290, 0, 0.040, -0.020);               // upper arm
  gpBox(g, mint, 0.074, 0.090, 0.060, 0, 0.020, 0.110);                // pillar
  gpBox(g, cream, 0.080, 0.030, 0.310, 0, -0.030, -0.020);             // bed
  gpBox(g, mint, 0.066, 0.080, 0.060, 0, 0.018, -0.150);               // head
  gpBox(g, chrome, 0.068, 0.010, 0.050, 0, 0.064, -0.020);             // top trim
  gpCyl(g, chrome, 0.004, 0.004, 0.070, 8, 0, -0.004, -0.168, 0);      // needle bar
  gpCyl(g, chrome, 0.0015, 0.0015, 0.020, 4, 0, -0.046, -0.168, 0);    // needle
  gpBox(g, chrome, 0.024, 0.004, 0.020, 0, -0.012, -0.176);            // presser foot
  gpCyl(g, chrome, 0.004, 0.004, 0.050, 8, 0.014, -0.004, -0.150, 0);  // presser bar
  gpCyl(g, chrome, 0.048, 0.048, 0.016, 20, 0.046, 0.040, 0.110, 0, Math.PI / 2); // handwheel
  gpCyl(g, inner, 0.014, 0.014, 0.020, 10, 0.050, 0.040, 0.110, 0, Math.PI / 2);
  gpCyl(g, chrome, 0.003, 0.003, 0.040, 6, 0, 0.084, 0.050, 0);        // spool pin
  gpCyl(g, thread, 0.016, 0.016, 0.026, 14, 0, 0.082, 0.050, 0);       // spool
  gpCyl(g, cream, 0.019, 0.019, 0.004, 14, 0, 0.068, 0.050, 0);
  gpBox(g, thread, 0.0015, 0.0015, 0.200, 0, 0.074, -0.060, 0.08);     // the thread
  gpCyl(g, bright, 0.010, 0.010, 0.006, 10, -0.036, 0.040, -0.040, 0, Math.PI / 2); // stitch dial
  for (let i = 0; i < 8; i++)                                           // fabric feeding through
    gpBox(g, fabric, 0.090, 0.002, 0.030, 0, -0.050 - Math.sin(i * 0.5) * 0.010, -0.150 + i * 0.030, 0.12);
  gpPlate(g, cream, [
    [0.030,-0.046],[0.060,-0.062],[0.068,-0.160],[0.040,-0.174],[0.012,-0.084],[0.008,-0.048],
  ], 0.040, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.064, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, -0.030, -0.200); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildBananaPistol() {
  // 🍌 Desert Eagle -> banana. Two from the same bunch, joined at the crown:
  // one is the barrel, one is the grip. The stem is the muzzle.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright();
  const peel  = new THREE.MeshPhongMaterial({ color: 0xf2d02a, shininess: 70, specular: 0xfff4b0 });
  const green = new THREE.MeshPhongMaterial({ color: 0x8aa82a, shininess: 50, specular: 0xd0e0a0 });
  const brown = new THREE.MeshPhongMaterial({ color: 0x4a3218, shininess: 20, specular: 0x6a5030 });
  const spot  = new THREE.MeshPhongMaterial({ color: 0x7a5a20, shininess: 20, specular: 0x6a5030 });
  // A banana is a tapering arc: beads along it, fattest in the middle.
  const banana = (x0, y0, z0, len, bend, dirY, dirZ) => {
    const N = 12;
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const r = 0.012 + Math.sin(Math.PI * Math.min(1, t * 1.1)) * 0.016;
      const off = Math.sin(Math.PI * t) * bend;
      const b = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), peel);
      b.scale.set(1, 0.92, 1.6);
      b.position.set(x0, y0 + dirY * len * t + off * -dirZ, z0 + dirZ * len * t + off * dirY);
      g.add(b);
    }
  };
  banana(0, 0.012, -0.010, 0.200, 0.022, 0, -1);                        // barrel banana
  banana(0, -0.010, 0.020, 0.150, 0.016, -0.8, 0.45);                   // grip banana
  gpCyl(g, green, 0.006, 0.009, 0.030, 8, 0, 0.012, -0.216);           // stem = muzzle
  gpCyl(g, brown, 0.0065, 0.0065, 0.004, 8, 0, 0.012, -0.232);
  gpCyl(g, green, 0.018, 0.016, 0.022, 10, 0, 0.004, 0.012, 0.6);      // the crown
  gpCyl(g, brown, 0.008, 0.004, 0.012, 8, 0, -0.130, 0.090, 2.6);      // grip tip
  [[0.012, 0.026, -0.080], [-0.010, 0.030, -0.130], [0.013, -0.060, 0.050]].forEach(([x, y, z]) =>
    gpBox(g, spot, 0.004, 0.008, 0.008, x, y, z));                      // ripeness spots
  gpBox(g, bright, 0.005, 0.016, 0.006, 0, -0.024, -0.010, 0.25);      // trigger
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.236); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildWaterPistol() {
  // 💦 Glock 18 -> water pistol. Translucent tank on top with the water
  // sloshing in it, an orange nozzle and a chunky toy trigger.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner();
  const lime  = new THREE.MeshPhongMaterial({ color: 0x5ad83a, shininess: 110, specular: 0xd8ffc8 });
  const orange= new THREE.MeshPhongMaterial({ color: 0xff8a1a, shininess: 110, specular: 0xffd8a8 });
  const tank  = new THREE.MeshPhongMaterial({ color: 0xd8f0ff, shininess: 200, specular: 0xffffff, transparent: true, opacity: 0.45 });
  const water = new THREE.MeshPhongMaterial({ color: 0x2a8ae8, shininess: 180, specular: 0xffffff, transparent: true, opacity: 0.8 });
  gpBox(g, lime, 0.036, 0.040, 0.160, 0, 0.004, -0.030);               // body
  gpCyl(g, orange, 0.012, 0.016, 0.040, 12, 0, 0.004, -0.128);         // nozzle
  gpCyl(g, inner, 0.004, 0.004, 0.004, 8, 0, 0.004, -0.149);
  gpBox(g, tank, 0.050, 0.044, 0.110, 0, 0.048, -0.010);               // tank
  gpBox(g, water, 0.044, 0.026, 0.104, 0, 0.038, -0.010);              // the water
  gpCyl(g, orange, 0.010, 0.010, 0.012, 10, 0, 0.074, 0.030, 0);       // fill cap
  gpPlate(g, lime, [
    [0.030,-0.010],[0.058,-0.024],[0.066,-0.120],[0.038,-0.132],[0.012,-0.052],[0.010,-0.014],
  ], 0.034, 0);
  gpPlate(g, orange, [                                                  // big toy trigger
    [-0.010,-0.016],[0.012,-0.018],[0.018,-0.070],[0.000,-0.074],[-0.014,-0.040],
  ], 0.018, 0);
  gpBox(g, orange, 0.036, 0.004, 0.090, 0, -0.018, -0.030);            // trigger guard rail
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.004, -0.152); g.add(flash);
  g._flash = flash; g._kickZ = 0.006; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildHairBrush() {
  // 💇 M1911 -> paddle hairbrush. The handle is the grip, the paddle points
  // down range, and the bristles stand up out of a rubber cushion.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright();
  const wood  = new THREE.MeshPhongMaterial({ color: 0x9a6a3a, shininess: 90, specular: 0xe0c098 });
  const pad   = new THREE.MeshPhongMaterial({ color: 0x1c1e24, shininess: 40, specular: 0x4a5058 });
  const pin   = new THREE.MeshPhongMaterial({ color: 0xd8dce2, shininess: 120, specular: 0xffffff });
  const tip   = new THREE.MeshPhongMaterial({ color: 0x2a2c30, shininess: 60, specular: 0x6a7078 });
  gpBox(g, wood, 0.056, 0.022, 0.150, 0, 0.000, -0.060);               // paddle
  gpBox(g, pad, 0.046, 0.008, 0.136, 0, 0.014, -0.060);                // cushion
  for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {            // bristles
    const x = -0.015 + c * 0.010 + (r % 2) * 0.004, z = -0.120 + r * 0.017;
    gpCyl(g, pin, 0.0014, 0.0014, 0.018, 4, x, 0.026, z, 0);
    gpCyl(g, tip, 0.0026, 0.0026, 0.003, 5, x, 0.036, z, 0);
  }
  gpBox(g, wood, 0.030, 0.020, 0.030, 0, -0.002, 0.020);               // neck
  gpPlate(g, wood, [                                                    // handle = grip
    [0.020,-0.004],[0.050,-0.018],[0.064,-0.140],[0.036,-0.154],[0.006,-0.050],[0.004,-0.010],
  ], 0.032, 0);
  gpCyl(g, pad, 0.006, 0.006, 0.034, 8, 0, -0.140, 0.048, 0, Math.PI / 2); // hanging hole
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.022, 0.006, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.000, -0.140); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildAccordion() {
  // 🪗 MG42 -> accordion. The bellows run the length of the gun, piano keys
  // down the right-hand board, bass buttons on the left, straps over the top.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const red   = new THREE.MeshPhongMaterial({ color: 0xb01c2a, shininess: 140, specular: 0xffb0b8 });
  const fold  = new THREE.MeshPhongMaterial({ color: 0x1c1c22, shininess: 40, specular: 0x5a5a66 });
  const pearl = new THREE.MeshPhongMaterial({ color: 0xf4eee0, shininess: 160, specular: 0xffffff });
  const chrome= new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 180, specular: 0xffffff });
  const strap = new THREE.MeshPhongMaterial({ color: 0x5a3a20, shininess: 30, specular: 0x6a5030 });
  gpBox(g, red, 0.080, 0.110, 0.070, 0, 0.020, 0.100);                 // treble board (back)
  gpBox(g, red, 0.080, 0.110, 0.060, 0, 0.020, -0.200);                // bass board (front)
  for (let i = 0; i < 11; i++)                                          // bellows
    gpBox(g, i % 2 ? fold : pearl, 0.074 + (i % 2) * 0.006, 0.104 + (i % 2) * 0.006, 0.020,
          0, 0.020, 0.052 - i * 0.021);
  gpBox(g, chrome, 0.082, 0.004, 0.072, 0, 0.076, 0.100);              // grille trim
  for (let i = 0; i < 9; i++) {                                         // piano keys
    gpBox(g, pearl, 0.008, 0.012, 0.064, -0.044, -0.024 + i * 0.010, 0.100);
    if (i % 3 !== 2) gpBox(g, fold, 0.006, 0.006, 0.040, -0.048, -0.019 + i * 0.010, 0.090);
  }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++)              // bass buttons
    gpCyl(g, pearl, 0.005, 0.005, 0.006, 8, 0.043, -0.012 + c * 0.020, -0.215 + r * 0.016, 0, Math.PI / 2);
  gpBox(g, chrome, 0.020, 0.008, 0.290, 0.034, 0.078, -0.050);         // bellows straps
  gpBox(g, chrome, 0.020, 0.008, 0.290, -0.034, 0.078, -0.050);
  gpBox(g, strap, 0.030, 0.006, 0.090, 0.044, 0.030, 0.100, 0, 0, Math.PI / 2); // hand strap
  gpPlate(g, inner, [
    [0.030,-0.040],[0.060,-0.058],[0.068,-0.160],[0.040,-0.174],[0.012,-0.080],[0.008,-0.044],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.058, 0.006, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.236); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildCarrotLauncher() {
  // 🥕 RPG -> carrot launcher. A garden-hose green tube with a giant carrot
  // loaded in the front, its leaves still on.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const tube  = new THREE.MeshPhongMaterial({ color: 0x2f8a3a, shininess: 90, specular: 0xb0e0b8 });
  const carrot= new THREE.MeshPhongMaterial({ color: 0xf07a1a, shininess: 60, specular: 0xffc890 });
  const ridge = new THREE.MeshPhongMaterial({ color: 0xc85a10, shininess: 40, specular: 0xffa060 });
  const leaf  = new THREE.MeshPhongMaterial({ color: 0x3aa82a, shininess: 40, specular: 0xa8e098, side: THREE.DoubleSide });
  const yellow= new THREE.MeshPhongMaterial({ color: 0xf0c020, shininess: 90, specular: 0xfff0a0 });
  gpCyl(g, tube, 0.034, 0.034, 0.380, 16, 0, 0.030, 0.020);            // launch tube
  gpCyl(g, yellow, 0.037, 0.037, 0.016, 16, 0, 0.030, -0.160);         // muzzle band
  gpCyl(g, yellow, 0.037, 0.037, 0.016, 16, 0, 0.030, 0.200);          // rear band
  gpCyl(g, inner, 0.030, 0.030, 0.004, 14, 0, 0.030, 0.211);
  gpCyl(g, carrot, 0.000, 0.034, 0.160, 14, 0, 0.030, -0.240, -Math.PI / 2); // carrot, point forward
  for (let i = 0; i < 4; i++)                                           // growth rings
    gpCyl(g, ridge, 0.030 - i * 0.006, 0.030 - i * 0.006, 0.003, 12, 0, 0.030, -0.180 - i * 0.026);
  for (let i = 0; i < 5; i++) {                                         // leaves out the top
    const a = -0.6 + i * 0.3;
    const l = gpBox(g, leaf, 0.020, 0.090, 0.004, Math.sin(a) * 0.030, 0.090, -0.150 + Math.abs(a) * 0.02);
    l.rotation.set(-0.25, 0, a);
  }
  gpBox(g, tube, 0.024, 0.030, 0.080, 0, 0.074, 0.020);                // sight block
  gpBox(g, yellow, 0.004, 0.018, 0.004, 0, 0.098, -0.010);
  gpPlate(g, inner, [                                                   // rear grip
    [0.030,-0.004],[0.060,-0.020],[0.068,-0.120],[0.040,-0.134],[0.012,-0.042],[0.008,-0.006],
  ], 0.034, 0);
  gpPlate(g, inner, [                                                   // fore grip
    [-0.090,-0.004],[-0.066,-0.006],[-0.062,-0.090],[-0.086,-0.096],
  ], 0.030, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.016, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.030, -0.330); g.add(flash);
  g._flash = flash; g._kickZ = 0.020; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildTuba() {
  const g = new THREE.Group();
  const brass = new THREE.MeshPhongMaterial({color:0xd6a644,shininess:230,specular:0xfff4d5});
  const warm = new THREE.MeshPhongMaterial({color:0x94651e,shininess:120,specular:0xf7d686});
  const silver = new THREE.MeshPhongMaterial({color:0xd9e0e7,shininess:250,specular:0xffffff});
  const pearl = new THREE.MeshPhongMaterial({color:0xf6efe0,shininess:175,specular:0xffffff});
  const tube = (points,radius=.006,material=brass) => {
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal');
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(path,48,radius,10,false),material);
    mesh.castShadow=true;g.add(mesh);return mesh;
  };
  const ring=(radius,thickness,x,y,z,material=brass)=>{
    const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,thickness,8,40),material);
    mesh.position.set(x,y,z);g.add(mesh);return mesh;
  };
  // A continuous double-wall profile leaves a genuinely open bell, not a black cap.
  const profile=[],length=.150,throat=.014,mouth=.071,wall=.0014;
  for(let i=0;i<=20;i++){const t=i/20;profile.push(new THREE.Vector2(throat+(mouth-throat)*Math.pow(t,2.8),t*length));}
  for(let i=20;i>=0;i--){const t=i/20;profile.push(new THREE.Vector2(throat+(mouth-throat)*Math.pow(t,2.8)-wall,t*length));}
  profile.push(profile[0].clone());
  const bell=new THREE.Mesh(new THREE.LatheGeometry(profile,48),brass);
  bell.rotation.x=-Math.PI/2;bell.position.set(0,.030,-.120);bell.castShadow=true;g.add(bell);
  bell.userData.hollowBell=true;
  ring(mouth,.0019,0,.030,-.270,silver);
  ring(.0145,.0012,0,.030,-.120,warm);
  gpCyl(g,brass,.014,.014,.205,24,0,.030,-.0175);
  tube([[0,.030,.085],[0,.026,.126],[0,.005,.151],[0,-.025,.139],[0,-.040,.095],[0,-.040,-.075],[0,-.021,-.111],[0,.030,-.120]],.008);
  tube([[.020,.030,.060],[.031,.040,.102],[.031,.049,.145],[.020,.049,.180]],.0055);
  const mouthProfile=[[.004,0],[.005,.010],[.011,.021],[.012,.025],[.0095,.025],[.0075,.021],[.003,.008],[.003,0]].map(p=>new THREE.Vector2(...p));
  const mouthpiece=new THREE.Mesh(new THREE.LatheGeometry(mouthProfile,32),silver);
  mouthpiece.rotation.x=Math.PI/2;mouthpiece.position.set(.020,.049,.180);g.add(mouthpiece);
  ring(.011,.001,.020,.049,.205,silver);
  const valves=[];
  for(let i=0;i<3;i++){
    const z=-.036+i*.032;
    gpCyl(g,brass,.010,.010,.051,20,0,.052,z,0);
    gpCyl(g,warm,.011,.011,.004,20,0,.025,z,0);
    gpCyl(g,silver,.0105,.0105,.004,20,0,.079,z,0);
    tube([[0,.046,z-.006],[-.027,.046,z-.010],[-.043,.038,z],[-.027,.031,z+.010],[0,.031,z+.006]],.0045);
    const button=new THREE.Group();button.position.set(0,.081,z);g.add(button);
    gpCyl(button,silver,.003,.003,.014,12,0,.007,0,0);
    gpCyl(button,brass,.009,.009,.004,24,0,.015,0,0);
    gpCyl(button,pearl,.0078,.0078,.0015,24,0,.0178,0,0);
    valves.push(button);
  }
  // Ferrules and braces join the pipework rather than decorating empty space.
  for(const z of [-.090,.075]){
    ring(.015,.0016,0,.030,z,warm);
    gpCyl(g,silver,.002,.002,.062,10,0,-.005,z,0);
    gpCyl(g,brass,.005,.005,.004,16,0,-.039,z,0);
  }
  const waterKey=gpBox(g,silver,.004,.003,.029,.008,-.048,-.080,0,.15);
  waterKey.userData.waterKey=true;
  g._hornValves=valves;g._hornNote=0;g._hornPress=0;
  g._onFire=()=>{g._hornNote=(g._hornNote+1)%3;g._hornPress=1;};
  g._tick=(dt,now,assembling)=>{
    if(assembling)return;
    g._hornPress=Math.max(0,g._hornPress-dt*6);
    const t=g._reloadStart&&g._reloadDur?(Date.now()-g._reloadStart)/g._reloadDur:0;
    const tuning=t>0&&t<.86;
    valves.forEach((button,i)=>{
      const press=tuning?Math.max(0,Math.sin(t*Math.PI*12-i*1.7)):i===g._hornNote?g._hornPress:0;
      button.position.y=.081-.006*press;
    });
  };
  g._calm=()=>{g._hornPress=0;valves.forEach(button=>button.position.y=.081);};
  const flash=makeMuzzleFlash();flash.position.set(0,.030,-.274);g.add(flash);
  g._flash=flash;g._kickZ=.020;g._greebled=true;g._handDetailed=true;
  g.position.set(.10,-.10,-.32);return g;
}

function buildPressureWasher() {
  // 🚿 Barrett -> pressure washer lance. A long steel wand, the yellow trigger
  // gun, the quick-connect and a nozzle tip at the far end.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner();
  const yellow= new THREE.MeshPhongMaterial({ color: 0xf0c418, shininess: 100, specular: 0xfff0a0 });
  const black = new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 50, specular: 0x5a6068 });
  const steel = new THREE.MeshPhongMaterial({ color: 0xb8c0c8, shininess: 180, specular: 0xffffff });
  const red   = new THREE.MeshPhongMaterial({ color: 0xd8302a, shininess: 100, specular: 0xffa098 });
  const hose  = new THREE.MeshPhongMaterial({ color: 0x2a2c30, shininess: 60, specular: 0x6a7078 });
  gpBox(g, yellow, 0.040, 0.050, 0.140, 0, 0.010, 0.060);              // gun body
  gpBox(g, black, 0.042, 0.010, 0.120, 0, 0.038, 0.060);               // top grip pad
  gpCyl(g, steel, 0.012, 0.012, 0.030, 10, 0, 0.010, -0.020);          // quick-connect
  gpCyl(g, black, 0.016, 0.016, 0.014, 10, 0, 0.010, -0.040);
  gpCyl(g, steel, 0.0075, 0.0075, 0.320, 10, 0, 0.010, -0.200);        // the lance
  gpCyl(g, black, 0.013, 0.013, 0.060, 10, 0, 0.010, -0.110);          // lance grip
  gpCyl(g, steel, 0.010, 0.006, 0.020, 10, 0, 0.010, -0.366);          // nozzle
  gpCyl(g, red, 0.011, 0.011, 0.012, 10, 0, 0.010, -0.350);            // 0-degree tip (red)
  gpPlate(g, yellow, [                                                  // grip
    [0.080,-0.012],[0.110,-0.030],[0.118,-0.140],[0.090,-0.154],[0.062,-0.058],[0.060,-0.016],
  ], 0.038, 0);
  gpPlate(g, black, [                                                   // long trigger lever
    [0.020,-0.018],[0.050,-0.020],[0.080,-0.120],[0.066,-0.126],[0.030,-0.040],
  ], 0.018, 0);
  gpBox(g, red, 0.010, 0.010, 0.016, 0.022, 0.012, 0.100);             // safety catch
  gpCyl(g, steel, 0.012, 0.012, 0.024, 10, 0, -0.140, 0.120, 1.4);     // hose swivel
  gpCyl(g, hose, 0.010, 0.010, 0.080, 8, 0, -0.160, 0.170, 1.9);       // hose
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.380); g.add(flash);
  g._flash = flash; g._kickZ = 0.018; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildSaltAndPepper() {
  // 🧂 Sawed-off -> salt and pepper. Two tall grinders side by side for
  // barrels, taped to a wooden cutting-board stock.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright();
  const wood  = new THREE.MeshPhongMaterial({ color: 0x8a5a2a, shininess: 90, specular: 0xd8b088 });
  const board = new THREE.MeshPhongMaterial({ color: 0xc89a62, shininess: 50, specular: 0xe8d0a8 });
  const glass = new THREE.MeshPhongMaterial({ color: 0xf0f4f8, shininess: 200, specular: 0xffffff, transparent: true, opacity: 0.5 });
  const salt  = new THREE.MeshPhongMaterial({ color: 0xfafafa, shininess: 40, specular: 0xffffff });
  const pepper= new THREE.MeshPhongMaterial({ color: 0x2a2622, shininess: 30, specular: 0x4a4440 });
  const steel = new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 180, specular: 0xffffff });
  const tape  = new THREE.MeshPhongMaterial({ color: 0xa8aca8, shininess: 60, specular: 0xd8dcd8 });
  [[-0.021, salt], [0.021, pepper]].forEach(([x, fill]) => {
    gpCyl(g, wood, 0.020, 0.020, 0.040, 12, x, 0.022, 0.010);          // grinder base
    gpCyl(g, glass, 0.019, 0.019, 0.100, 12, x, 0.022, -0.060);        // window
    gpCyl(g, fill, 0.016, 0.016, 0.080, 10, x, 0.022, -0.054);         // contents
    gpCyl(g, wood, 0.019, 0.015, 0.050, 12, x, 0.022, -0.132);         // head
    gpCyl(g, steel, 0.007, 0.007, 0.012, 8, x, 0.022, -0.162);         // finial = muzzle
  });
  gpCyl(g, tape, 0.044, 0.044, 0.016, 14, 0, 0.022, -0.020, Math.PI / 2, Math.PI / 2); // tape wraps
  gpBox(g, tape, 0.090, 0.046, 0.016, 0, 0.022, -0.090);
  gpBox(g, board, 0.034, 0.030, 0.100, 0, -0.004, 0.070);              // board stock
  gpCyl(g, board, 0.010, 0.010, 0.036, 10, 0, -0.004, 0.110, 0, Math.PI / 2); // hanging hole rim
  gpPlate(g, board, [
    [0.040,-0.010],[0.070,-0.028],[0.078,-0.130],[0.050,-0.144],[0.022,-0.054],[0.020,-0.014],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.026, 0.020, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.022, -0.172); g.add(flash);
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildRulerBandGun() {
  // 📏 Crossbow -> the rubber-band gun everyone made in class: a wooden ruler,
  // a clothes peg for the trigger, and a band stretched to the front.
  const g = new THREE.Group();
  const wood  = new THREE.MeshPhongMaterial({ color: 0xe0c48e, shininess: 70, specular: 0xf0e0c0 });
  const ink   = new THREE.MeshPhongMaterial({ color: 0x2a2a2a, shininess: 20, specular: 0x444444 });
  const peg   = new THREE.MeshPhongMaterial({ color: 0xd8b078, shininess: 50, specular: 0xe8d0a8 });
  const spring= new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 180, specular: 0xffffff });
  const band  = new THREE.MeshPhongMaterial({ color: 0xd84a4a, shininess: 60, specular: 0xffa0a0 });
  const tape  = new THREE.MeshPhongMaterial({ color: 0xd8d0b8, shininess: 30, specular: 0xe8e0c8 });
  gpBox(g, wood, 0.040, 0.006, 0.320, 0, 0.010, -0.060);               // the ruler
  for (let i = 0; i <= 30; i++)                                         // centimetre marks
    gpBox(g, ink, i % 5 ? 0.006 : 0.012, 0.001, 0.0012, -0.014 + (i % 5 ? 0 : 0.003), 0.0135, -0.210 + i * 0.010);
  gpBox(g, wood, 0.040, 0.006, 0.070, 0, -0.018, 0.070, 0.8);          // second ruler = grip
  gpBox(g, tape, 0.044, 0.030, 0.020, 0, -0.004, 0.090);               // masking tape joint
  gpBox(g, peg, 0.014, 0.010, 0.070, 0, 0.022, 0.050);                 // clothes peg top jaw
  gpBox(g, peg, 0.014, 0.010, 0.070, 0, 0.004, 0.050, 0.10);           // lower jaw
  gpCyl(g, spring, 0.007, 0.007, 0.018, 8, 0, 0.013, 0.050, 0, Math.PI / 2); // spring
  gpBox(g, band, 0.004, 0.003, 0.260, 0.018, 0.018, -0.080);           // band, both sides
  gpBox(g, band, 0.004, 0.003, 0.260, -0.018, 0.018, -0.080);
  gpBox(g, band, 0.040, 0.004, 0.004, 0, 0.016, -0.212);               // round the front
  gpBox(g, ink, 0.010, 0.014, 0.004, 0, 0.018, -0.216);                // front notch
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.016, -0.224); g.add(flash);
  g._flash = flash; g._kickZ = 0.006; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildBroomRifle() {
  // 🧹 Mauser -> broom. Held like a rifle: the handle runs back to the
  // shoulder, the head is at the front, bristles down.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const handle= new THREE.MeshPhongMaterial({ color: 0xc89a5a, shininess: 90, specular: 0xe8d0a8 });
  const head  = new THREE.MeshPhongMaterial({ color: 0xd8342a, shininess: 100, specular: 0xffa098 });
  const straw = new THREE.MeshPhongMaterial({ color: 0xd8b860, shininess: 30, specular: 0xe8d898 });
  const cap   = new THREE.MeshPhongMaterial({ color: 0x2a2a2a, shininess: 60, specular: 0x6a6a6a });
  gpCyl(g, handle, 0.012, 0.012, 0.400, 10, 0, 0.020, 0.010);          // broom handle
  gpCyl(g, cap, 0.014, 0.014, 0.020, 10, 0, 0.020, 0.215);             // end cap
  gpCyl(g, cap, 0.004, 0.004, 0.030, 6, 0, 0.034, 0.215, 0);           // hanging loop post
  gpBox(g, head, 0.110, 0.026, 0.040, 0, 0.012, -0.210);               // broom head block
  gpCyl(g, head, 0.016, 0.018, 0.030, 10, 0, 0.020, -0.180);           // socket
  for (let i = 0; i < 12; i++) {                                        // bristle tufts
    const x = -0.050 + i * 0.0091;
    gpBox(g, straw, 0.007, 0.060, 0.030, x, -0.030, -0.212 + ((i % 2) - 0.5) * 0.004, 0.12);
  }
  gpBox(g, head, 0.112, 0.004, 0.042, 0, 0.026, -0.210);               // trim
  gpPlate(g, inner, [
    [0.030,-0.010],[0.060,-0.028],[0.068,-0.130],[0.040,-0.144],[0.012,-0.054],[0.008,-0.014],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.026, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.240); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildPartyPopper() {
  // 🎉 Flare gun -> party popper. A striped cone with streamers spilling out of
  // the mouth and the pull string hanging where the trigger is.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright();
  const gold  = new THREE.MeshPhongMaterial({ color: 0xe8c040, shininess: 160, specular: 0xfff0b0 });
  const pink  = new THREE.MeshPhongMaterial({ color: 0xe84a9a, shininess: 100, specular: 0xffb0d8 });
  const string= new THREE.MeshPhongMaterial({ color: 0xfafafa, shininess: 20, specular: 0xffffff });
  const colours = [0x3ad8ff, 0xffdd33, 0x55ee66, 0xff5577, 0xaa66ff]
    .map(c => new THREE.MeshPhongMaterial({ color: c, shininess: 60, specular: 0xffffff, side: THREE.DoubleSide }));
  gpCyl(g, gold, 0.044, 0.016, 0.130, 16, 0, 0.020, -0.050, -Math.PI / 2); // cone, mouth forward
  for (let i = 0; i < 3; i++)                                           // stripes
    gpCyl(g, pink, 0.034 - i * 0.008 + 0.002, 0.034 - i * 0.008 + 0.002, 0.012, 16, 0, 0.020, -0.084 + i * 0.030);
  gpCyl(g, gold, 0.046, 0.046, 0.006, 16, 0, 0.020, -0.116);           // paper lip
  for (let i = 0; i < 7; i++) {                                         // streamers
    const a = (i / 7) * Math.PI * 2;
    const s = gpBox(g, colours[i % 5], 0.006, 0.002, 0.060,
      Math.cos(a) * 0.024, 0.020 + Math.sin(a) * 0.024, -0.140);
    s.rotation.set(Math.sin(a) * 0.35, -Math.cos(a) * 0.35, a);
  }
  gpPlate(g, pink, [
    [0.020,-0.010],[0.050,-0.028],[0.058,-0.120],[0.030,-0.134],[0.004,-0.050],[0.000,-0.014],
  ], 0.032, 0);
  gpCyl(g, string, 0.0015, 0.0015, 0.070, 4, 0, -0.040, 0.030, 0);     // pull string
  gpCyl(g, bright, 0.007, 0.007, 0.006, 8, 0, -0.078, 0.030, Math.PI / 2); // its tab
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.176); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function _skGlass(c) { return new THREE.MeshPhongMaterial({ color: c, shininess: 200, specular: 0xffffff, transparent: true, opacity: 0.5 }); }

function buildWalkieTalkie() {
  // 📻 Cycler -> walkie-talkie. A slab body, a wound antenna, a lit screen, a keypad and the push-to-talk bar down the side. The status light
  // blinks green, and goes red when it is transmitting (when you fire).
  const g = new THREE.Group();
  const shell = _skM(0x2a2e34, 60, 0x6a7078), grille = _skM(0x14161a, 20, 0x30343a);
  const orange = _skM(0xe8781c, 110, 0xffc890), rubber = _skM(0x1c1e22, 30, 0x444850);
  const led = new THREE.MeshBasicMaterial({ color: 0x3aff6a });
  const lcd = new THREE.MeshBasicMaterial({ color: 0x9cffb0 }), lcdDark = new THREE.MeshBasicMaterial({ color: 0x0c2a14 });
  gpBox(g, shell, 0.046, 0.066, 0.150, 0, 0.012, -0.010);              // body
  gpBox(g, orange, 0.048, 0.008, 0.150, 0, 0.048, -0.010);             // top band
  for (let i = 0; i < 5; i++) gpBox(g, grille, 0.048, 0.003, 0.070, 0, 0.034 - i * 0.008, -0.035); // speaker slats
  gpCyl(g, rubber, 0.006, 0.004, 0.110, 8, 0, 0.040, -0.130);         // antenna
  for (let i = 0; i < 8; i++) gpCyl(g, orange, 0.0072 - i * 0.0004, 0.0072 - i * 0.0004, 0.004, 8, 0, 0.040, -0.092 - i * 0.013);   // its windings
  gpCyl(g, orange, 0.010, 0.010, 0.014, 10, -0.012, 0.055, 0.030, 0);  // channel knob
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; gpBox(g, rubber, 0.002, 0.002, 0.003, -0.012 + Math.cos(a) * 0.0108, 0.0555 + 0, 0.030 + Math.sin(a) * 0.0108); }   // its grip ridges
  gpCyl(g, rubber, 0.008, 0.008, 0.012, 10, 0.012, 0.055, 0.030, 0);   // volume knob
  gpBox(g, rubber, 0.006, 0.036, 0.022, 0.026, 0.012, 0.012);          // push-to-talk
  gpBox(g, shell, 0.020, 0.050, 0.004, 0, 0.012, 0.068);               // belt clip
  // the face the player sees (the left): a screen, a keypad and a label
  const lx = -0.0238;
  gpBox(g, lcdDark, 0.002, 0.020, 0.046, lx, 0.030, -0.036);          // screen
  gpBox(g, lcd, 0.0024, 0.004, 0.030, lx - 0.0003, 0.036, -0.038);    // its readout
  gpBox(g, lcd, 0.0024, 0.004, 0.018, lx - 0.0003, 0.029, -0.044);
  gpBox(g, lcd, 0.0024, 0.003, 0.034, lx - 0.0003, 0.023, -0.036);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) gpBox(g, c === 1 && r === 1 ? orange : rubber, 0.003, 0.0075, 0.0095, lx, 0.012 - r * 0.0105, -0.016 + c * 0.0115 - 0.012);   // the keypad
  gpBox(g, orange, 0.002, 0.004, 0.036, lx, -0.016, -0.036);          // brand strip
  const statusLed = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.004, 0.006), led); statusLed.position.set(0, 0.053, -0.050); g.add(statusLed);
  _skGrip(g, shell, -0.010);
  _skFinish(g, -0.198, 0.040, 0.008);
  const base = led.color.getHex();
  g._tick = (dt, now) => {
    const tx = !!(g._flash && g._flash.visible);
    led.color.setHex(tx ? 0xff3030 : (Math.sin(now * 3) > 0.2 ? base : 0x1a6a30));
  };
  return g;
}

function buildFencingFoil() {
  // 🤺 Lancer -> fencing foil. A whip-thin blade, a bell guard, a pistol grip
  // and a pommel, with the body wire trailing behind. The blade rifle finally
  // admits what it is.
  const g = new THREE.Group();
  const steel = _skM(0xd8dee6, 200, 0xffffff), bell = _skM(0xc8ccd2, 180, 0xffffff);
  const grip = _skM(0x1c1c1e, 30, 0x444444), brass = _skM(0xd8b040, 180, 0xfff0a0);
  const red = _skM(0xd8302a, 100, 0xffa098);
  const blade = gpCyl(g, steel, 0.0045, 0.0018, 0.300, 8, 0, 0.012, -0.100);         // blade
  gpCyl(g, red, 0.0035, 0.0035, 0.008, 8, 0, 0.012, -0.254);           // button tip
  gpCyl(g, bell, 0.010, 0.030, 0.034, 16, 0, 0.012, 0.062);            // bell guard
  gpCyl(g, bell, 0.031, 0.031, 0.004, 16, 0, 0.012, 0.046);            // guard rim
  gpCyl(g, grip, 0.009, 0.008, 0.090, 10, 0, 0.012, 0.125);            // grip
  gpCyl(g, brass, 0.013, 0.013, 0.020, 10, 0, 0.012, 0.180);           // pommel
  gpCyl(g, _skM(0x2a2c30, 20), 0.0025, 0.0025, 0.080, 6, 0, -0.020, 0.200, 1.0); // body wire
  _skGrip(g, grip, -0.004);
  const dark = _skM(0x2a2c30, 20), led = new THREE.MeshBasicMaterial({ color: 0x3aff6a });
  gpCyl(g, dark, 0.026, 0.026, 0.003, 16, 0, 0.012, 0.0475);           // the pad inside the bell
  gpBox(g, dark, 0.010, 0.006, 0.020, 0, 0.024, 0.090);                 // thumb pad
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; gpCyl(g, dark, 0.0034, 0.0034, 0.004, 8, Math.cos(a) * 0.020, 0.012 + Math.sin(a) * 0.020, 0.063); }   // the bell's holes
  for (let i = 0; i < 3; i++) gpCyl(g, grip, 0.0100 - i * 0.0004, 0.0100 - i * 0.0004, 0.004, 10, 0, 0.012, 0.100 + i * 0.022);   // grip bands
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.0065, 8, 6), led); light.position.set(0, 0.034, 0.100); g.add(light);     // the scoring light
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0014, 5, 10), dark); c.position.set(0.004 * i, -0.022 - i * 0.004, 0.206 + i * 0.016); c.rotation.x = 0.6; g.add(c); }   // the wire's coil
  _skFinish(g, -0.262, 0.012, 0.010);
  let amp = 0, was = false;
  g._tick = (dt, now) => {
    const fired = !!(g._flash && g._flash.visible); if (fired && !was) amp = 1; was = fired;
    amp = Math.max(0, amp - dt * 2.2);
    blade.rotation.x = Math.PI / 2 + Math.sin(now / 38) * 0.05 * amp; blade.rotation.z = Math.sin(now / 47) * 0.04 * amp;   // the blade whips after a thrust
    light.material.color.setHex(amp > 0.05 ? 0xff3030 : 0x3aff6a);
  };
  return g;
}

function buildCordReel() {
  // 🔌 Arc Torrent -> extension cord reel. Yellow cord on an orange drum, the
  // outlet block out the front where the current would come out.
  const g = new THREE.Group();
  const orange = _skM(0xe86a1c, 90, 0xffc090), dark = _skM(0x1c1e22, 40, 0x444850);
  const yellow = _skM(0xe8c828, 60, 0xfff0a0), cord = _skM(0x2a2c30, 20, 0x4a4e54);
  gpCyl(g, orange, 0.056, 0.056, 0.012, 20, 0, 0, -0.036);            // front flange
  gpCyl(g, orange, 0.056, 0.056, 0.012, 20, 0, 0, 0.008);             // rear flange
  gpCyl(g, yellow, 0.048, 0.048, 0.032, 20, 0, 0, -0.014);            // wound cord
  gpCyl(g, dark, 0.020, 0.020, 0.070, 12, 0, 0, -0.014);              // hub
  gpBox(g, orange, 0.056, 0.046, 0.060, 0, 0, -0.098);                 // outlet block
  [-0.016, 0, 0.016].forEach(x => gpBox(g, dark, 0.010, 0.016, 0.004, x, 0, -0.129)); // sockets
  gpBox(g, dark, 0.008, 0.024, 0.008, -0.022, 0.070, -0.050);          // carry handle
  gpBox(g, dark, 0.008, 0.024, 0.008, 0.022, 0.070, -0.050);
  gpBox(g, dark, 0.052, 0.008, 0.008, 0, 0.084, -0.050);
  gpCyl(g, cord, 0.004, 0.004, 0.090, 6, 0, -0.040, 0.070, 1.2);       // trailing cord
  _skGrip(g, dark, -0.030);
  const hubSpin = new THREE.Group(); hubSpin.position.set(0, 0, -0.0425); g.add(hubSpin);          // the front of the drum: six spokes, turning
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; gpBox(hubSpin, dark, 0.006, 0.040, 0.003, Math.sin(a) * 0.027, Math.cos(a) * 0.027, 0, 0, 0, -a); }
  gpCyl(hubSpin, yellow, 0.010, 0.010, 0.004, 10, 0, 0, 0.001);
  const breaker = _skM(0xd8302a, 100, 0xffa098); gpBox(g, breaker, 0.012, 0.010, 0.010, 0.016, 0.026, -0.098);   // the reset button
  const lamp = new THREE.MeshBasicMaterial({ color: 0x3aff6a }); gpBox(g, lamp, 0.006, 0.004, 0.006, -0.014, 0.026, -0.098);
  gpBox(g, yellow, 0.002, 0.014, 0.030, 0.0285, 0.0, -0.098);          // warning label
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; gpBox(g, dark, 0.003, 0.003, 0.003, Math.sin(a) * 0.052, Math.cos(a) * 0.052, -0.042); }   // flange bolts
  gpCyl(g, dark, 0.006, 0.006, 0.014, 8, 0, -0.046, 0.140, 1.2); gpBox(g, dark, 0.020, 0.012, 0.016, 0, -0.050, 0.150);   // and the plug on the cord's end
  _skFinish(g, -0.142, 0, 0.014);
  let spin = 0.6;
  g._tick = (dt, now) => {
    const fired = !!(g._flash && g._flash.visible); spin += ((fired ? 18 : 0.6) - spin) * Math.min(1, dt * 7);
    hubSpin.rotation.z += dt * spin; lamp.color.setHex(fired ? 0xffcc20 : 0x3aff6a);
  };
  return g;
}

function buildMailingTube() {
  // 📮 Mortar Rifle -> cardboard mailing tube. Plastic end caps, a shipping
  // label with a barcode, and a strip of tape that has seen things.
  const g = new THREE.Group();
  const kraft = _skM(0xb8946a, 30, 0xd8c8a8), cap = _skM(0xd8302a, 80, 0xffa098);
  const label = _skM(0xf4f2ea, 20, 0xffffff), ink = _skM(0x2a2a2a, 20, 0x444444);
  const tape = _skM(0xc8a468, 60, 0xe8d0a0);
  gpCyl(g, kraft, 0.036, 0.036, 0.380, 16, 0, 0.014, -0.040);         // the tube
  gpCyl(g, cap, 0.039, 0.039, 0.020, 16, 0, 0.014, -0.238);           // front cap
  gpCyl(g, cap, 0.039, 0.039, 0.020, 16, 0, 0.014, 0.158);            // rear cap
  gpCyl(g, tape, 0.0375, 0.0375, 0.024, 16, 0, 0.014, 0.080);         // tape wrap
  gpBox(g, label, 0.003, 0.042, 0.090, -0.0365, 0.018, -0.030);        // label
  for (let i = 0; i < 6; i++) gpBox(g, ink, 0.0035, 0.022, i % 2 ? 0.003 : 0.005, -0.038, 0.010, -0.058 + i * 0.011); // barcode
  gpBox(g, cap, 0.003, 0.008, 0.070, -0.0365, 0.040, -0.030);          // FRAGILE stripe
  _skGrip(g, tape, -0.020);
  const red2 = cap;
  for (const [z, w] of [[-0.130, 0.014], [-0.010, 0.010]]) gpCyl(g, tape, 0.0368, 0.0368, w, 16, 0, 0.014, z);   // more tape
  for (let i = 0; i < 3; i++) { const st = gpBox(g, [red2, ink, label][i % 3], 0.0035, 0.012, 0.012, -0.0372, 0.036, -0.100 + i * 0.014); }   // postage stamps
  gpCyl(g, ink, 0.009, 0.009, 0.0035, 12, -0.0372, 0.028, -0.062, 0, Math.PI / 2);                 // a postmark
  gpCyl(g, label, 0.0072, 0.0072, 0.0038, 12, -0.0374, 0.028, -0.062, 0, Math.PI / 2);
  gpBox(g, ink, 0.0036, 0.004, 0.030, -0.0376, 0.004, -0.004);                                    // THIS END UP, and the arrow
  gpBox(g, ink, 0.0036, 0.012, 0.004, -0.0376, 0.012, 0.014);
  for (let i = 0; i < 2; i++) gpBox(g, ink, 0.0036, 0.003, 0.010, -0.0376, 0.017 - i * 0.001, 0.010 + i * 0.008, 0, 0, i ? -0.8 : 0.8);
  gpBox(g, kraft, 0.040, 0.004, 0.030, 0, 0.050, 0.150);                                          // a dent where it was dropped
  return _skFinish(g, -0.252, 0.014, 0.018);
}

function buildKaleidoscope() {
  // 🔮 Prism Launcher -> kaleidoscope. A brass tube, an eyepiece at the back
  // and a cell of loose coloured glass at the front.
  const g = new THREE.Group();
  const brass = _skM(0xc89a3c, 150, 0xffe0a0), dark = _skM(0x3a2a1c, 60, 0x8a7050);
  const gems = [0xff4a6a, 0x4aa8ff, 0x6aff8a, 0xffd23a, 0xc86aff, 0xff8a3a]
    .map(c => new THREE.MeshPhongMaterial({ color: c, shininess: 200, specular: 0xffffff }));
  gpCyl(g, brass, 0.024, 0.026, 0.250, 14, 0, 0.014, -0.050);         // tube
  [-0.150, -0.060, 0.030].forEach(z => gpCyl(g, dark, 0.0275, 0.0275, 0.008, 14, 0, 0.014, z)); // bands
  gpCyl(g, brass, 0.032, 0.034, 0.030, 14, 0, 0.014, -0.190);         // object cell
  gpCyl(g, _skGlass(0x88ddff), 0.030, 0.030, 0.022, 14, 0, 0.014, -0.200); // glass
  const cell = new THREE.Group(); cell.position.set(0, 0.014, -0.2135); g.add(cell);                  // the loose glass, in a cell that turns
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    gpBox(cell, gems[i], 0.008, 0.008, 0.004, Math.cos(a) * 0.017, Math.sin(a) * 0.017, 0, 0, 0, a * 2);
  }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; gpBox(cell, gems[(i + 2) % 6], 0.005, 0.005, 0.003, Math.cos(a) * 0.008, Math.sin(a) * 0.008, 0.001, 0, 0, a * 3); }
  gpCyl(g, dark, 0.022, 0.016, 0.040, 12, 0, 0.014, 0.095);           // eyepiece
  gpCyl(g, dark, 0.026, 0.026, 0.010, 12, 0, 0.014, 0.120);           // eye cup
  _skGrip(g, brass, 0);
  for (let i = 0; i < 12; i++) gpBox(g, dark, 0.050, 0.003, 0.004, 0, 0.014, 0.060 + i * 0.0, 0, 0, i * 0.26).position.z = 0.060 + (i % 2) * 0.012;   // a knurled collar
  for (const z of [-0.105, -0.015]) gpCyl(g, brass, 0.0262, 0.0262, 0.003, 14, 0, 0.014, z);       // fine rings between the bands
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff9aff, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.position.set(0, 0.014, -0.225); g.add(glow);
  _skFinish(g, -0.222, 0.014, 0.010);
  g._tick = (dt, now) => {
    const fired = !!(g._flash && g._flash.visible); cell.rotation.z += dt * (fired ? 9 : 0.7);
    glow.material.opacity += ((fired ? 0.5 : 0.0) - glow.material.opacity) * Math.min(1, dt * 12); glow.material.color.setHSL((now / 2000) % 1, 0.8, 0.65);
  };
  return g;
}

function buildBoombox() {
  // 📻 Shockwave Launcher -> boombox. Twin woofers on the side, a cassette
  // door on top and a handle you would carry it on your shoulder by.
  const g = new THREE.Group();
  const body = _skM(0x2a2c30, 50, 0x5a5e66), silver = _skM(0xc0c6ce, 160, 0xffffff);
  const red = _skM(0xd8302a, 100, 0xffa098), cone = _skM(0x121416, 20, 0x30343a);
  gpBox(g, body, 0.064, 0.058, 0.190, 0, 0.010, -0.030);               // body
  const cones = [];
  [-0.070, 0.005].forEach(z => {
    gpCyl(g, silver, 0.021, 0.021, 0.004, 16, -0.033, 0.010, z, 0, Math.PI / 2); // woofer ring
    cones.push(gpCyl(g, cone, 0.015, 0.015, 0.006, 16, -0.034, 0.010, z, 0, Math.PI / 2));   // cone
    gpCyl(g, silver, 0.005, 0.005, 0.008, 8, -0.035, 0.010, z, 0, Math.PI / 2);  // dust cap
  });
  gpBox(g, cone, 0.032, 0.004, 0.070, 0, 0.040, -0.010);               // cassette door
  [0xd8302a, 0xe8c828, 0x3ad86a, 0x3a8ad8].forEach((c, i) =>
    gpBox(g, _skM(c, 80), 0.008, 0.004, 0.010, -0.018 + i * 0.012, 0.040, 0.050)); // buttons
  gpBox(g, silver, 0.006, 0.026, 0.006, 0, 0.052, -0.090);             // handle posts
  gpBox(g, silver, 0.006, 0.026, 0.006, 0, 0.052, 0.030);
  gpBox(g, silver, 0.006, 0.006, 0.130, 0, 0.067, -0.030);
  gpBox(g, red, 0.060, 0.008, 0.004, 0, 0.030, -0.126);                // front stripe
  _skGrip(g, body, -0.010);
  const barM = [0x3ad86a, 0xe8c828, 0xd8302a].map(c => new THREE.MeshBasicMaterial({ color: c }));
  const bars = [];                                                                                 // an equaliser across the front, dancing
  for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.020, 0.0024), barM[0]); b.position.set(-0.018 + i * 0.006, 0.018, -0.1262); g.add(b); bars.push(b); }
  gpBox(g, cone, 0.044, 0.026, 0.002, 0, 0.018, -0.1255);                                         // its window
  gpBox(g, silver, 0.030, 0.004, 0.006, 0.0, -0.012, -0.1262);                                    // the tuning dial
  gpBox(g, red, 0.002, 0.008, 0.007, 0.006, -0.012, -0.1266);
  gpCyl(g, silver, 0.0025, 0.0025, 0.080, 6, 0.026, 0.060, 0.050, 0, -0.5);                       // a telescopic aerial
  for (let i = 0; i < 3; i++) gpCyl(g, silver, 0.0035 - i * 0.0006, 0.0035 - i * 0.0006, 0.020, 6, 0.030 + i * 0.006, 0.050 + i * 0.020, 0.050, 0, -0.5);
  for (const z of [-0.012, 0.012]) gpCyl(g, silver, 0.007, 0.007, 0.003, 10, 0, 0.0405, z + 0.0, Math.PI / 2, 0).position.set(z, 0.0405, -0.010);    // the cassette's two reels, in the door
  _skFinish(g, -0.140, 0.010, 0.020);
  g._tick = (dt, now) => {
    const fired = !!(g._flash && g._flash.visible), t = now / 1000;
    bars.forEach((b, i) => { const h = 0.3 + 0.7 * Math.abs(Math.sin(t * (5 + i * 1.3) + i)) * (fired ? 1 : 0.55); b.scale.y = h; b.position.y = 0.008 + h * 0.010; b.material = h > 0.8 ? barM[2] : h > 0.55 ? barM[1] : barM[0]; });
    cones.forEach(c => c.scale.set(1, 1 + (fired ? 0.5 : 0.1) * Math.sin(t * 24), 1));                // the woofers pump
  };
  return g;
}

function buildToaster() {
  // 🍞 Twin Barrel AR -> toaster. Two slots with glowing elements, two slices of crusted toast that POP UP when you fire, a lever, a browning dial
  // with its marks, a logo band and a plug on the cord. Twin barrel, as promised.
  const g = new THREE.Group();
  const chrome = _skM(0xd8dce2, 200, 0xffffff), black = _skM(0x1c1e22, 60, 0x5a6068);
  const toast = _skM(0xe8bf80, 20, 0xf0d0a0), crust = _skM(0xb8782e, 20, 0xd8a868);
  const hot = new THREE.MeshBasicMaterial({ color: 0xff6a1a }), red = _skM(0xc82a24, 100, 0xffa098);
  gpBox(g, chrome, 0.064, 0.062, 0.180, 0, 0.012, -0.030);             // body
  gpBox(g, black, 0.066, 0.006, 0.182, 0, 0.0445, -0.030);             // top plate
  const slices = [];
  [-0.018, 0.018].forEach(x => {
    gpBox(g, black, 0.014, 0.003, 0.140, x, 0.0475, -0.030);           // slot
    gpBox(g, hot, 0.0016, 0.0016, 0.120, x - 0.0058, 0.0472, -0.030);  // the element glowing down one side of it
    const sl = new THREE.Group(); sl.position.set(x, 0.045, -0.030); g.add(sl);
    gpBox(sl, crust, 0.011, 0.026, 0.112, 0, 0.008, 0);                // the slice: a crust...
    gpBox(sl, toast, 0.0118, 0.021, 0.100, 0, 0.0095, 0);              // ...and the crumb inside it
    slices.push(sl);
  });
  gpBox(g, black, 0.014, 0.006, 0.020, -0.036, 0.030, -0.010);         // lever
  gpBox(g, black, 0.004, 0.036, 0.008, -0.034, 0.018, -0.010);         // its slot
  gpBox(g, chrome, 0.066, 0.004, 0.182, 0, -0.019, -0.030);            // base rim
  for (const sd of [-1, 1]) { gpBox(g, black, 0.0016, 0.004, 0.150, sd * 0.0322, 0.026, -0.030); gpBox(g, red, 0.0016, 0.010, 0.040, sd * 0.0322, 0.008, -0.030); }   // a logo band down both sides
  gpCyl(g, black, 0.010, 0.010, 0.006, 10, 0, 0.012, -0.123);         // browning dial
  for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4; gpBox(g, black, 0.002, 0.005, 0.0018, Math.sin(a) * 0.0118, 0.012 + Math.cos(a) * 0.0118, -0.1262); }   // its marks
  gpBox(g, red, 0.002, 0.007, 0.002, 0, 0.012, -0.1258);              // its pointer
  gpCyl(g, black, 0.004, 0.004, 0.100, 6, 0, -0.010, 0.080, 1.3);      // cord
  gpBox(g, black, 0.014, 0.010, 0.020, 0, -0.011, 0.126);              // plug
  gpBox(g, chrome, 0.003, 0.004, 0.008, -0.004, -0.011, 0.139); gpBox(g, chrome, 0.003, 0.004, 0.008, 0.004, -0.011, 0.139);
  _skGrip(g, chrome, -0.010);
  _skFinish(g, -0.136, 0.012, 0.012);
  let pop = 0, was = false;
  g._tick = (dt) => {
    const fired = !!(g._flash && g._flash.visible); if (fired && !was) pop = 1; was = fired;
    pop = Math.max(0, pop - dt * 5);
    for (let i = 0; i < slices.length; i++) slices[i].position.y = 0.045 + Math.sin(pop * Math.PI) * 0.030 * (i ? 0.85 : 1);   // the slices jump and drop back
  };
  return g;
}

function buildVacuumCleaner() {
  // 🧹 Storm Cannon -> handheld vacuum. Red body with a ribbed motor housing, a see-through dust cup with last week swirling in it (it spins
  // up to a roar when you fire), a pleated filter, a crevice tool where the muzzle goes, battery lights and a wrist strap.
  const g = new THREE.Group();
  const red = _skM(0xd8302a, 100, 0xffa098), grey = _skM(0x8a9096, 60, 0xd0d4d8);
  const black = _skM(0x1c1e22, 40, 0x444850), dust = _skM(0x8a7a5a, 10, 0x9a8a6a);
  const led = new THREE.MeshBasicMaterial({ color: 0x3aff6a }), ledOff = new THREE.MeshBasicMaterial({ color: 0x1a3a22 }), white = _skM(0xf0f0ea, 40);
  gpCyl(g, red, 0.040, 0.040, 0.170, 14, 0, 0.014, -0.010);           // motor body
  for (let i = 0; i < 4; i++) gpCyl(g, black, 0.0415, 0.0415, 0.004, 14, 0, 0.014, 0.036 - i * 0.022);     // its ribs
  gpCyl(g, _skGlass(0xcfe8f4), 0.038, 0.038, 0.070, 14, 0, 0.014, -0.125); // dust cup
  const swirl = new THREE.Group(); swirl.position.set(0, 0.014, -0.125); g.add(swirl);
  for (let i = 0; i < 9; i++) {                                         // what's in it, going round
    const a = i / 9 * Math.PI * 2, r = 0.010 + (i % 3) * 0.008, bit = new THREE.Mesh(new THREE.SphereGeometry(0.0042 + (i % 2) * 0.0016, 6, 5), dust);
    bit.position.set(Math.cos(a) * r, Math.sin(a) * r, -0.020 + (i % 5) * 0.010); swirl.add(bit);
  }
  gpCyl(g, dust, 0.014, 0.020, 0.026, 10, 0, 0.014, -0.140);          // a clump at the bottom
  gpCyl(g, grey, 0.042, 0.042, 0.010, 14, 0, 0.014, -0.092);          // filter ring
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; gpBox(g, white, 0.002, 0.012, 0.006, Math.cos(a) * 0.034, 0.014 + Math.sin(a) * 0.034, -0.082, 0, 0, a + Math.PI / 2); }   // pleats
  gpCyl(g, black, 0.018, 0.010, 0.070, 10, 0, 0.014, -0.195);         // crevice tool
  gpCyl(g, grey, 0.020, 0.020, 0.008, 10, 0, 0.014, -0.164);          // its collar
  gpBox(g, black, 0.010, 0.006, 0.024, 0, 0.056, 0.010);               // power switch
  const bars = [0, 1, 2].map(i => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.003, 0.008), led); b.position.set(-0.0412, 0.030 + i * 0.0, 0.006 + i * 0.012); b.rotation.set(0, 0, 0); g.add(b); return b; });   // battery lights
  for (let i = 0; i < 4; i++) gpBox(g, black, 0.030, 0.003, 0.004, 0, 0.000 + i * 0.008, 0.078); // exhaust vents
  gpBox(g, white, 0.002, 0.012, 0.050, -0.0402, 0.020, -0.030);       // brand sticker
  gpBox(g, black, 0.0024, 0.004, 0.036, -0.0404, 0.020, -0.030);
  _skGrip(g, red, 0);
  gpBox(g, black, 0.040, 0.004, 0.010, 0, -0.074, 0.032);              // a wrist strap
  _skFinish(g, -0.234, 0.014, 0.014);
  let spin = 4;
  g._tick = (dt, now) => {
    const fired = !!(g._flash && g._flash.visible);
    spin += ((fired ? 26 : 4) - spin) * Math.min(1, dt * 6);                                   // it roars up when you fire, and winds down
    swirl.rotation.z += dt * spin;
    bars.forEach((b, i) => { b.material = (i === 2 && fired) ? ledOff : led; });
  };
  return g;
}

function buildHolePunch() {
  // 📎 Sticker Blaster -> two-hole punch. Steel pins at the front, a lever
  // that pivots down, and a reservoir of confetti for the holes.
  const g = new THREE.Group();
  const blue = _skM(0x2a5ab8, 110, 0x9ac0ff), steel = _skM(0xc8ced6, 180, 0xffffff);
  const black = _skM(0x1c1e22, 40, 0x444850);
  const bits = [0xff4a6a, 0xffd23a, 0x4aa8ff, 0x6aff8a, 0xffffff].map(c => _skM(c, 30));
  gpBox(g, black, 0.050, 0.014, 0.170, 0, 0.000, -0.010);              // base plate
  const lever = new THREE.Group(); lever.position.set(0, 0.014, 0.060); g.add(lever);
  gpBox(lever, blue, 0.046, 0.016, 0.150, 0, 0.004, -0.070, -0.03);        // lever arm (it pivots at the back)
  gpBox(lever, blue, 0.046, 0.020, 0.060, 0, 0.010, 0.000, -0.10);         // lever handle
  [-0.012, 0.012].forEach(x => gpCyl(g, steel, 0.006, 0.006, 0.020, 8, x, 0.014, -0.070, 0)); // punch pins
  gpBox(g, steel, 0.052, 0.010, 0.006, 0, 0.002, -0.100);              // paper guide
  gpBox(g, _skGlass(0xdfeaf2), 0.040, 0.020, 0.070, 0, -0.016, 0.040); // confetti reservoir
  for (let i = 0; i < 8; i++)
    gpBox(g, bits[i % 5], 0.006, 0.003, 0.006, ((i % 3) - 1) * 0.011, -0.021 + (i % 2) * 0.008, 0.022 + i * 0.008, 0, i, 0);
  _skGrip(g, blue, -0.010);
  gpCyl(g, steel, 0.004, 0.004, 0.050, 8, 0, 0.014, 0.060, 0, Math.PI / 2);   // the hinge pin
  for (let i = 0; i < 3; i++) gpCyl(g, steel, 0.0065, 0.0065, 0.003, 8, 0.0, 0.020 + i * 0.0, 0.020 + i * 0.012);   // the spring
  for (let i = 0; i < 9; i++) gpBox(g, black, 0.0016, i % 3 === 0 ? 0.004 : 0.0028, 0.004, 0.0236, 0.0035, -0.080 + i * 0.016);   // the ruler marks on the guide
  for (const x of [-0.020, 0.020]) gpCyl(g, black, 0.007, 0.007, 0.006, 8, x, -0.008, -0.080, 0);   // rubber feet
  gpBox(g, bits[0], 0.024, 0.008, 0.002, 0, -0.016, 0.0775);          // the label on the chad drawer
  _skFinish(g, -0.112, 0.008, 0.010);
  let press = 0, was = false;
  g._tick = (dt) => { const fired = !!(g._flash && g._flash.visible); if (fired && !was) press = 1; was = fired; press = Math.max(0, press - dt * 6); lever.rotation.x = Math.sin(press * Math.PI * 0.5) * 0.35; };   // the lever comes down with every shot
  return g;
}

function buildBeeSmoker() {
  // 🐝 Swarm Rifle -> beekeeper's smoker. A tin can with a spout, a leather
  // bellows behind it to pump the smoke, and a bee-flavoured lack of trust.
  const g = new THREE.Group();
  const tin = _skM(0xb8bcc2, 160, 0xffffff), leather = _skM(0x8a4a22, 40, 0xc08050);
  const dark = _skM(0x2a2622, 30, 0x4a4440), wood = _skM(0xc89a5a, 80, 0xe8d0a8);
  gpCyl(g, tin, 0.030, 0.032, 0.130, 14, 0, 0.014, -0.030);           // can
  gpCyl(g, tin, 0.030, 0.010, 0.070, 12, 0, 0.014, -0.130);           // spout cone
  gpCyl(g, dark, 0.012, 0.012, 0.008, 10, 0, 0.014, -0.169);          // scorched rim
  gpCyl(g, dark, 0.033, 0.033, 0.008, 14, 0, 0.014, -0.080);          // heat band
  gpCyl(g, tin, 0.008, 0.008, 0.030, 8, 0, 0.014, 0.045);             // air pipe
  gpBox(g, wood, 0.050, 0.006, 0.070, 0, 0.006, 0.085);                // bellows top board
  gpBox(g, wood, 0.050, 0.006, 0.070, 0, -0.030, 0.092, 0.15);         // bellows bottom board
  gpBox(g, leather, 0.046, 0.026, 0.055, 0, -0.012, 0.088);            // folded leather
  _skGrip(g, leather, -0.020);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; gpBox(g, dark, 0.004, 0.004, 0.004, Math.cos(a) * 0.0315, 0.014 + Math.sin(a) * 0.0315, 0.022); }   // rivets round the can
  gpBox(g, tin, 0.060, 0.004, 0.012, 0, 0.050, -0.040);                // a hinged lid
  gpCyl(g, dark, 0.003, 0.003, 0.040, 6, 0, 0.060, -0.064, 0.9);       // its latch wire
  for (let i = 0; i < 3; i++) gpBox(g, leather, 0.048, 0.004, 0.050, 0, -0.026 + i * 0.012, 0.090);   // the bellows' folds
  const puffM = new THREE.MeshBasicMaterial({ color: 0xdcdcdc, transparent: true, opacity: 0.5, depthWrite: false });
  const puffs = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), puffM.clone()); g.add(m); puffs.push(m); }
  const bee = new THREE.Group(); g.add(bee);                            // and one bee, who has made up their mind
  const bb = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf2c418 })); bb.scale.set(1, 0.8, 1.4); bee.add(bb);
  const bs = new THREE.Mesh(new THREE.BoxGeometry(0.0125, 0.0035, 0.003), new THREE.MeshBasicMaterial({ color: 0x1c1c1c })); bs.position.z = 0.001; bee.add(bs);
  const bw = new THREE.Mesh(new THREE.PlaneGeometry(0.008, 0.005), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); bw.position.y = 0.006; bee.add(bw);
  _skFinish(g, -0.182, 0.014, 0.010);
  g._tick = (dt, now) => {
    const fired = !!(g._flash && g._flash.visible), t = now / 1000;
    puffs.forEach((m, i) => { const k = ((t * (fired ? 1.4 : 0.5) + i / 4) % 1); m.position.set(Math.sin(t * 2 + i) * 0.006, 0.020 + k * 0.060, -0.172 - k * 0.030); m.scale.setScalar(0.6 + k * 1.6); m.material.opacity = 0.5 * (1 - k); });
    bee.position.set(Math.cos(t * 2.4) * 0.034, 0.040 + Math.sin(t * 3.1) * 0.010, -0.140 + Math.sin(t * 2.4) * 0.030); bee.rotation.y = -t * 2.4; bw.scale.y = 0.6 + 0.4 * Math.sin(t * 60);
  };
  return g;
}

function buildFieldRadio() {
  // 📻 AK20 -> the field radio from the roof of the Zombie Tower. Olive set with
  // a frequency window and two dials on top, a speaker grille down the side, the
  // handset on its coiled cord, a battery pack at the back, and the whip aerial
  // out the front where the barrel goes. Earned by escaping the tower, not bought.
  const g = new THREE.Group();
  const b = new THREE.Group(); b.scale.setScalar(0.76); g.add(b);   // the set is smaller than a rifle; the grip stays full size for the hands
  const olive = _skM(0x5a6238, 70, 0xa8b080), dark = _skM(0x1c1e1a, 40, 0x464a42);
  const black = _skM(0x16181a, 60, 0x50545a), steel = _skM(0xc4cad0, 180, 0xffffff);
  const amber = new THREE.MeshBasicMaterial({ color: 0xffb02a }), red = new THREE.MeshBasicMaterial({ color: 0xff3326 });
  const cord = _skM(0x2a2c28, 20, 0x4a4e48), tape = _skM(0xc8b878, 40, 0xe8d8a8);
  gpBox(b, olive, 0.056, 0.074, 0.190, 0, 0.014, -0.020);              // the set
  gpBox(b, dark, 0.058, 0.006, 0.192, 0, -0.022, -0.020);              // base rail
  gpBox(b, black, 0.040, 0.004, 0.034, 0, 0.0525, -0.062);             // frequency window
  gpBox(b, amber, 0.030, 0.0012, 0.010, 0, 0.0548, -0.062);            // the numbers
  [-0.014, 0.014].forEach(x => {
    gpCyl(b, black, 0.0105, 0.0105, 0.012, 12, x, 0.056, -0.020, 0);    // tuning dials
    gpBox(b, steel, 0.003, 0.0016, 0.009, x, 0.063, -0.020, 0, 0.5 + x * 30, 0); // their pointers
  });
  gpBox(b, red, 0.006, 0.003, 0.006, 0.020, 0.0535, -0.098);           // power lamp
  [-0.008, 0.004].forEach(x => gpBox(b, steel, 0.005, 0.010, 0.005, x, 0.0575, 0.030));   // toggles
  for (let i = 0; i < 7; i++) gpBox(b, dark, 0.003, 0.0035, 0.100, -0.0285, 0.040 - i * 0.0085, -0.030); // speaker slats
  gpBox(b, dark, 0.050, 0.060, 0.050, 0, 0.014, 0.110);                // battery pack
  gpBox(b, tape, 0.052, 0.006, 0.020, 0, 0.014, 0.110);                // taped on
  gpBox(b, dark, 0.008, 0.026, 0.008, -0.020, 0.064, -0.115);          // carry handle posts
  gpBox(b, dark, 0.008, 0.026, 0.008, 0.020, 0.064, 0.050);
  gpBox(b, dark, 0.008, 0.008, 0.172, 0.020, 0.080, -0.032, 0, 0, 0);   // handle bar (kept low, off the sightline)
  gpCyl(b, black, 0.009, 0.009, 0.014, 10, 0, 0.014, -0.122);          // antenna mount
  gpCyl(b, steel, 0.0036, 0.0016, 0.300, 8, 0, 0.014, -0.275);         // the whip
  gpCyl(b, red, 0.0045, 0.0045, 0.008, 8, 0, 0.014, -0.428);           // aerial tip
  gpBox(b, black, 0.020, 0.054, 0.018, 0.0385, 0.016, -0.052);         // handset, clipped to the side
  gpCyl(b, black, 0.011, 0.011, 0.012, 10, 0.0385, 0.050, -0.052, 0);  // earpiece
  gpCyl(b, black, 0.011, 0.011, 0.012, 10, 0.0385, -0.018, -0.052, 0); // mouthpiece
  for (let i = 0; i < 6; i++) {                                         // the coiled cord down to the set
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0014, 5, 10), cord);
    ring.position.set(0.0385, -0.018 - i * 0.0038, -0.040 + (i % 2) * 0.004);
    ring.rotation.x = Math.PI / 2; b.add(ring);
  }
  _skGrip(g, olive, -0.006);
  return _skFinish(g, -0.340, 0.011, 0.012);
}

function buildHandMixer() {
  // 🍰 Taser -> hand mixer. Two wire beaters out the front, the speed slider on
  // top, the handle over the body the way a mixer is actually held.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const white = new THREE.MeshPhongMaterial({ color: 0xf4f4f0, shininess: 130, specular: 0xffffff });
  const mint  = new THREE.MeshPhongMaterial({ color: 0x8ad8c8, shininess: 110, specular: 0xe0fff4 });
  const wire  = new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 190, specular: 0xffffff });
  gpBox(g, white, 0.060, 0.060, 0.130, 0, 0.000, -0.010);              // motor body
  gpCyl(g, white, 0.030, 0.030, 0.060, 14, 0, 0.000, -0.076, 0, Math.PI / 2); // rounded nose
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.062, 0.004, 0.006, 0, 0.020 - i * 0.010, 0.056); // vents
  gpBox(g, mint, 0.020, 0.010, 0.040, 0, 0.034, -0.020);               // speed slider
  gpBox(g, bright, 0.012, 0.008, 0.010, 0, 0.040, -0.030);
  gpBox(g, mint, 0.018, 0.012, 0.024, 0.020, 0.034, 0.030);            // eject button
  [-0.014, 0.014].forEach(x => {                                        // the two beaters
    gpCyl(g, wire, 0.004, 0.004, 0.050, 6, x, 0.000, -0.120);
    for (let k = 0; k < 4; k++) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0018, 4, 12), wire);
      loop.scale.set(1, 1, 2.4);
      loop.rotation.set(Math.PI / 2, 0, (k / 4) * Math.PI);
      loop.rotation.order = 'YXZ'; loop.rotation.y = (k / 4) * Math.PI;
      loop.position.set(x, 0.000, -0.170); g.add(loop);
    }
  });
  gpPlate(g, mint, [
    [0.030,-0.026],[0.060,-0.044],[0.068,-0.140],[0.040,-0.154],[0.012,-0.064],[0.008,-0.028],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.040, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.000, -0.204); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildPowerDrill() {
  // 🔩 MP7 -> cordless drill. Battery pack for a magazine, a chuck and a bit
  // for a barrel, the forward/reverse rocker above the trigger.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner();
  const teal  = new THREE.MeshPhongMaterial({ color: 0x1a8a8a, shininess: 100, specular: 0xa8e8e8 });
  const black = new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 50, specular: 0x5a6068 });
  const steel = new THREE.MeshPhongMaterial({ color: 0xc0c8d0, shininess: 180, specular: 0xffffff });
  const red   = new THREE.MeshPhongMaterial({ color: 0xd8302a, shininess: 100, specular: 0xffa098 });
  const led   = new THREE.MeshBasicMaterial({ color: 0x66ff88 });
  gpBox(g, teal, 0.052, 0.064, 0.150, 0, 0.020, 0.010);                // motor housing
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.054, 0.004, 0.006, 0, 0.034, 0.050 + i * 0.010); // vents
  gpCyl(g, black, 0.026, 0.028, 0.030, 12, 0, 0.020, -0.078);          // clutch ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    gpBox(g, teal, 0.004, 0.004, 0.028, Math.cos(a) * 0.028, 0.020 + Math.sin(a) * 0.028, -0.078);
  }
  gpCyl(g, black, 0.020, 0.016, 0.040, 12, 0, 0.020, -0.112);          // chuck
  gpCyl(g, steel, 0.005, 0.005, 0.080, 8, 0, 0.020, -0.170);           // bit
  for (let i = 0; i < 6; i++)                                           // its flutes
    gpBox(g, steel, 0.012, 0.002, 0.003, 0, 0.020, -0.146 - i * 0.010, 0, 0, i * 0.5);
  gpBox(g, red, 0.030, 0.012, 0.010, 0, -0.004, -0.024);               // fwd/rev rocker
  gpPlate(g, teal, [
    [0.020,-0.012],[0.050,-0.024],[0.058,-0.120],[0.030,-0.132],[0.004,-0.052],[0.000,-0.016],
  ], 0.036, 0);
  gpBox(g, black, 0.076, 0.042, 0.090, 0, -0.150, 0.024);              // battery pack
  gpBox(g, red, 0.078, 0.008, 0.092, 0, -0.130, 0.024);
  for (let i = 0; i < 3; i++) gpBox(g, led, 0.006, 0.004, 0.004, 0.036, -0.146, 0.004 + i * 0.010);
  gpBox(g, black, 0.012, 0.024, 0.010, 0, -0.030, -0.006, 0.20);       // trigger
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.214); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildSoapDispenser() {
  // 🧼 Five-seveN -> soap dispenser. A pump bottle, the nozzle aimed down range,
  // soap sloshing in the clear body and a bubble stuck to the spout.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright();
  const clear = new THREE.MeshPhongMaterial({ color: 0xf0f8ff, shininess: 200, specular: 0xffffff, transparent: true, opacity: 0.45 });
  const soap  = new THREE.MeshPhongMaterial({ color: 0xe860a8, shininess: 160, specular: 0xffc0e0, transparent: true, opacity: 0.85 });
  const white = new THREE.MeshPhongMaterial({ color: 0xf6f6f2, shininess: 120, specular: 0xffffff });
  const bubble= new THREE.MeshPhongMaterial({ color: 0xc8f0ff, shininess: 220, specular: 0xffffff, transparent: true, opacity: 0.35 });
  const label = new THREE.MeshPhongMaterial({ color: 0x5ab8e8, shininess: 60, specular: 0xd0f0ff });
  gpBox(g, clear, 0.044, 0.110, 0.070, 0, -0.030, 0.030);              // bottle (the grip)
  gpBox(g, soap, 0.038, 0.080, 0.064, 0, -0.044, 0.030);               // soap level
  gpBox(g, label, 0.046, 0.040, 0.050, 0, -0.050, 0.030);              // label
  gpCyl(g, white, 0.020, 0.020, 0.020, 12, 0, 0.034, 0.030, 0);        // collar
  gpCyl(g, white, 0.010, 0.010, 0.030, 10, 0, 0.056, 0.030, 0);        // pump stem
  gpBox(g, white, 0.030, 0.020, 0.040, 0, 0.074, 0.018);               // pump head
  gpCyl(g, white, 0.007, 0.006, 0.110, 10, 0, 0.074, -0.056);          // spout = barrel
  gpCyl(g, white, 0.009, 0.009, 0.010, 10, 0, 0.074, -0.114);
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), bubble);
  b.position.set(0.006, 0.062, -0.124); g.add(b);                       // a bubble on the spout
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, 0.044, -0.010, 0.22);       // trigger = pump press
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.074, -0.124); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildHockeyStick() {
  // 🏒 M1 Garand -> hockey stick. Shaft to the shoulder, taped blade out front,
  // a puck balanced on it ready to go.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const shaft = new THREE.MeshPhongMaterial({ color: 0xd8b070, shininess: 100, specular: 0xf0e0c0 });
  const graph = new THREE.MeshPhongMaterial({ color: 0x1c1e24, shininess: 80, specular: 0x6a7080 });
  const tape  = new THREE.MeshPhongMaterial({ color: 0xf4f4f0, shininess: 30, specular: 0xffffff });
  const puck  = new THREE.MeshPhongMaterial({ color: 0x0e0e10, shininess: 40, specular: 0x3a3a40 });
  gpBox(g, shaft, 0.022, 0.030, 0.380, 0, 0.018, 0.000);               // shaft
  gpBox(g, graph, 0.024, 0.032, 0.040, 0, 0.018, 0.100);               // brand band
  gpBox(g, tape, 0.026, 0.034, 0.060, 0, 0.018, 0.170);                // knob tape
  gpCyl(g, tape, 0.018, 0.018, 0.012, 10, 0, 0.018, 0.200);            // knob
  gpBox(g, shaft, 0.024, 0.040, 0.050, 0, -0.004, -0.200, 0.5);        // heel bend
  gpBox(g, graph, 0.018, 0.034, 0.110, -0.012, -0.030, -0.260, 0, -0.35); // blade
  for (let i = 0; i < 5; i++)                                           // tape wraps
    gpBox(g, tape, 0.020, 0.036, 0.008, -0.014 - i * 0.004, -0.030, -0.232 - i * 0.014, 0, -0.35);
  gpCyl(g, puck, 0.030, 0.030, 0.020, 16, -0.030, 0.000, -0.270, 0);   // puck on the blade
  gpPlate(g, inner, [
    [0.030,-0.004],[0.060,-0.020],[0.068,-0.120],[0.040,-0.134],[0.012,-0.042],[0.008,-0.006],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.016, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(-0.030, 0.000, -0.300); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildCrispTube() {
  // 🥔 Potato cannon -> crisp tube. It was already launching potatoes. Foil
  // lid peeled back, a stack of crisps showing, the cartoon face on the side.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const red   = new THREE.MeshPhongMaterial({ color: 0xd8242a, shininess: 110, specular: 0xffa0a0 });
  const foil  = new THREE.MeshPhongMaterial({ color: 0xd0d6de, shininess: 200, specular: 0xffffff, side: THREE.DoubleSide });
  const crisp = new THREE.MeshPhongMaterial({ color: 0xf0c050, shininess: 60, specular: 0xfff0c0 });
  const cream = new THREE.MeshPhongMaterial({ color: 0xf8eed8, shininess: 60, specular: 0xffffff });
  const ink   = new THREE.MeshPhongMaterial({ color: 0x2a1a10, shininess: 20, specular: 0x4a3a30 });
  gpCyl(g, red, 0.042, 0.042, 0.300, 18, 0, 0.030, -0.010);            // tube
  gpCyl(g, cream, 0.0425, 0.0425, 0.010, 18, 0, 0.030, 0.100);         // bands
  gpCyl(g, cream, 0.0425, 0.0425, 0.010, 18, 0, 0.030, -0.120);
  gpCyl(g, inner, 0.043, 0.043, 0.012, 18, 0, 0.030, 0.140);           // base cap
  gpCyl(g, cream, 0.020, 0.020, 0.004, 14, 0, 0.074, 0.000, 0);        // the face
  gpBox(g, ink, 0.024, 0.004, 0.003, 0, 0.076, -0.010);                // moustache
  gpBox(g, ink, 0.004, 0.004, 0.004, -0.007, 0.076, 0.006);
  gpBox(g, ink, 0.004, 0.004, 0.004, 0.007, 0.076, 0.006);
  for (let i = 0; i < 6; i++)                                           // stacked crisps
    gpCyl(g, crisp, 0.036, 0.036, 0.004, 12, 0, 0.030 + (i % 2) * 0.002, -0.160 - i * 0.007);
  const lid = gpBox(g, foil, 0.080, 0.002, 0.070, 0, 0.072, -0.180);   // peeled foil
  lid.rotation.set(-0.8, 0, 0.1);
  gpPlate(g, inner, [
    [0.030,-0.012],[0.060,-0.030],[0.068,-0.130],[0.040,-0.144],[0.012,-0.052],[0.008,-0.014],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.028, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.030, -0.206); g.add(flash);
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildFireExtinguisher() {
  // 🧯 Foam cannon -> fire extinguisher. It already sprays foam. Red cylinder,
  // the valve head and lever, a pressure gauge and the discharge horn.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright();
  const red   = new THREE.MeshPhongMaterial({ color: 0xd01c1c, shininess: 170, specular: 0xffb0b0 });
  const brass = new THREE.MeshPhongMaterial({ color: 0xc8a040, shininess: 170, specular: 0xfff0b0 });
  const black = new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 50, specular: 0x5a6068 });
  const label = new THREE.MeshPhongMaterial({ color: 0xf4f0e4, shininess: 60, specular: 0xffffff });
  const face  = new THREE.MeshPhongMaterial({ color: 0xfafaf6, shininess: 120, specular: 0xffffff });
  gpCyl(g, red, 0.046, 0.046, 0.240, 18, 0, 0.012, 0.050);             // cylinder
  gpCyl(g, red, 0.034, 0.046, 0.030, 18, 0, 0.012, -0.085, -Math.PI / 2); // dome
  gpCyl(g, label, 0.0465, 0.0465, 0.080, 18, 0, 0.012, 0.060);         // label
  gpBox(g, red, 0.030, 0.006, 0.050, 0, 0.060, 0.060);                 // red print band on the label
  gpCyl(g, brass, 0.020, 0.024, 0.040, 14, 0, 0.012, -0.118);          // valve head
  gpBox(g, black, 0.010, 0.008, 0.070, 0, 0.042, -0.110, 0.25);        // squeeze lever
  gpCyl(g, brass, 0.010, 0.012, 0.050, 10, 0, 0.012, -0.160);          // discharge pipe
  gpCyl(g, black, 0.022, 0.011, 0.030, 12, 0, 0.012, -0.198);          // horn
  gpCyl(g, face, 0.014, 0.014, 0.006, 14, 0.026, 0.012, -0.118, 0, Math.PI / 2); // gauge
  gpBox(g, black, 0.002, 0.012, 0.002, 0.030, 0.014, -0.118, 0, 0, 0.6);
  gpBox(g, black, 0.020, 0.014, 0.070, 0, -0.040, 0.050);              // wall bracket
  gpPlate(g, black, [
    [0.034,-0.040],[0.064,-0.058],[0.072,-0.156],[0.044,-0.170],[0.016,-0.080],[0.012,-0.044],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.056, 0.010, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.216); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildGumballMachine() {
  // 🍬 Paintball -> gumball machine. The glass globe full of coloured balls is
  // the hopper, the coin mechanism is the receiver, and the chute is the barrel.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright();
  const red   = new THREE.MeshPhongMaterial({ color: 0xd02a2a, shininess: 170, specular: 0xffb0b0 });
  const chrome= new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 190, specular: 0xffffff });
  const glass = new THREE.MeshPhongMaterial({ color: 0xe8f4ff, shininess: 220, specular: 0xffffff, transparent: true, opacity: 0.3 });
  const balls = [0xff4466, 0x44cc66, 0x4488ff, 0xffdd33, 0xff8833, 0xffffff]
    .map(c => new THREE.MeshPhongMaterial({ color: c, shininess: 120, specular: 0xffffff }));
  gpBox(g, red, 0.060, 0.060, 0.140, 0, 0.000, -0.010);                // coin mechanism body
  gpCyl(g, chrome, 0.018, 0.018, 0.008, 14, 0.031, 0.000, 0.000, 0, Math.PI / 2); // coin dial
  gpBox(g, chrome, 0.008, 0.028, 0.006, 0.036, 0.000, 0.000);          // its crank
  gpBox(g, g_ink(), 0.004, 0.010, 0.002, 0.036, 0.016, 0.000);          // coin slot
  gpCyl(g, chrome, 0.032, 0.036, 0.012, 16, 0, 0.036, -0.010, 0);      // globe seat
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 12), glass);
  globe.position.set(0, 0.090, -0.010); g.add(globe);
  for (let i = 0; i < 22; i++) {                                        // the gumballs
    const a = i * 2.4, h = (i / 22);
    const r = 0.040 * Math.sqrt(1 - Math.pow(h * 1.4 - 0.3, 2) * 0.8);
    const gb = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 6), balls[i % 6]);
    gb.position.set(Math.cos(a) * r * 0.9, 0.056 + h * 0.070, -0.010 + Math.sin(a) * r * 0.9);
    g.add(gb);
  }
  gpCyl(g, red, 0.022, 0.018, 0.018, 14, 0, 0.144, -0.010, 0);         // lid
  gpCyl(g, chrome, 0.006, 0.006, 0.010, 8, 0, 0.158, -0.010, 0);
  gpBox(g, chrome, 0.030, 0.026, 0.080, 0, -0.008, -0.118);            // chute
  gpBox(g, chrome, 0.030, 0.016, 0.010, 0, 0.004, -0.154);             // flap
  gpPlate(g, red, [
    [0.030,-0.030],[0.060,-0.046],[0.068,-0.144],[0.040,-0.158],[0.012,-0.066],[0.008,-0.032],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.046, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, -0.008, -0.164); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
  function g_ink() { return GUN_MATS.inner(); }
}

function buildSelfieStick() {
  // 🤳 Harpoon gun -> selfie stick. A telescoping pole with a phone clamped on
  // the far end, camera facing you, and the shutter button on the handle.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const black = new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 60, specular: 0x5a6068 });
  const steel = new THREE.MeshPhongMaterial({ color: 0xc0c8d0, shininess: 190, specular: 0xffffff });
  const phone = new THREE.MeshPhongMaterial({ color: 0xe8e0f0, shininess: 150, specular: 0xffffff });
  const lens  = new THREE.MeshPhongMaterial({ color: 0x0a0a14, shininess: 220, specular: 0x8888ff });
  const screen= new THREE.MeshBasicMaterial({ color: 0x5a9ae8 });
  gpCyl(g, black, 0.016, 0.016, 0.110, 12, 0, 0.012, 0.080);           // handle
  for (let i = 0; i < 4; i++)                                           // grip rings
    gpCyl(g, inner, 0.017, 0.017, 0.004, 12, 0, 0.012, 0.050 + i * 0.020);
  gpCyl(g, bright, 0.006, 0.006, 0.006, 8, 0, 0.030, 0.040, 0);        // shutter button
  for (let i = 0; i < 4; i++)                                           // telescoping sections
    gpCyl(g, steel, 0.010 - i * 0.0018, 0.010 - i * 0.0018, 0.075, 10, 0, 0.012, -0.010 - i * 0.068);
  gpCyl(g, black, 0.008, 0.008, 0.016, 10, 0, 0.012, -0.226);          // tilt joint
  gpBox(g, black, 0.090, 0.010, 0.010, 0, 0.012, -0.240);              // clamp bar
  gpBox(g, black, 0.008, 0.050, 0.012, -0.046, 0.012, -0.244);          // clamp jaws
  gpBox(g, black, 0.008, 0.050, 0.012, 0.046, 0.012, -0.244);
  gpBox(g, phone, 0.080, 0.150, 0.008, 0, 0.012, -0.252);              // the phone, standing up
  gpBox(g, screen, 0.070, 0.136, 0.002, 0, 0.012, -0.2475);            // screen faces you
  gpCyl(g, lens, 0.007, 0.007, 0.004, 12, -0.024, 0.066, -0.257);      // camera faces out
  gpCyl(g, lens, 0.007, 0.007, 0.004, 12, -0.024, 0.046, -0.257);
  gpPlate(g, black, [
    [0.030,-0.002],[0.060,-0.018],[0.068,-0.118],[0.040,-0.132],[0.012,-0.040],[0.008,-0.004],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.014, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.270); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildBBQLighter() {
  // 🔥 Flamethrower -> barbecue lighter. The long-neck kind, with a child-lock
  // slider, a clear fuel window and a small flame at the tip.
  const g = new THREE.Group();
  const orange= new THREE.MeshPhongMaterial({ color: 0xf07a1a, shininess: 110, specular: 0xffd0a0 });
  const steel = new THREE.MeshPhongMaterial({ color: 0xc0c8d0, shininess: 190, specular: 0xffffff });
  const black = new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 60, specular: 0x5a6068 });
  const fuel  = new THREE.MeshPhongMaterial({ color: 0x8ad8ff, shininess: 200, specular: 0xffffff, transparent: true, opacity: 0.6 });
  const flameO= new THREE.MeshBasicMaterial({ color: 0xff8a22, transparent: true, opacity: 0.85 });
  const flameB= new THREE.MeshBasicMaterial({ color: 0x3a8aff, transparent: true, opacity: 0.9 });
  gpBox(g, orange, 0.040, 0.060, 0.130, 0, 0.010, 0.060);              // body
  gpBox(g, fuel, 0.042, 0.020, 0.050, 0, 0.012, 0.080);                // fuel window
  gpBox(g, black, 0.012, 0.010, 0.030, 0, 0.044, 0.030);               // child-lock slider
  gpCyl(g, orange, 0.018, 0.012, 0.040, 12, 0, 0.018, -0.022);         // neck collar
  gpCyl(g, steel, 0.008, 0.008, 0.260, 10, 0, 0.018, -0.170);          // the long neck
  gpCyl(g, steel, 0.009, 0.009, 0.020, 10, 0, 0.018, -0.300);          // burner tip
  for (let i = 0; i < 3; i++) gpBox(g, black, 0.003, 0.003, 0.006, 0, 0.027, -0.296 + i * 0.006);
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.040, 8), flameO);
  f1.rotation.x = -Math.PI / 2; f1.position.set(0, 0.018, -0.330); g.add(f1);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.016, 8), flameB);
  f2.rotation.x = -Math.PI / 2; f2.position.set(0, 0.018, -0.316); g.add(f2);
  gpPlate(g, orange, [
    [0.070,-0.014],[0.100,-0.032],[0.108,-0.130],[0.080,-0.144],[0.052,-0.054],[0.050,-0.016],
  ], 0.036, 0);
  gpPlate(g, black, [                                                   // ignition trigger
    [0.010,-0.018],[0.036,-0.020],[0.050,-0.090],[0.034,-0.096],[0.014,-0.040],
  ], 0.020, 0);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.018, -0.350); g.add(flash);
  g._flash = flash; g._kickZ = 0.006; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildMegaphone() {
  // 📣 Hand cannon -> megaphone. A white horn, a red siren button and the
  // pistol grip every megaphone actually has.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const white = new THREE.MeshPhongMaterial({ color: 0xf4f4f0, shininess: 130, specular: 0xffffff, side: THREE.DoubleSide });
  const red   = new THREE.MeshPhongMaterial({ color: 0xd8302a, shininess: 110, specular: 0xffa098 });
  const grey  = new THREE.MeshPhongMaterial({ color: 0x4a4e56, shininess: 60, specular: 0x8a9098 });
  gpCyl(g, grey, 0.030, 0.030, 0.070, 16, 0, 0.030, 0.050);            // driver housing
  gpCyl(g, white, 0.080, 0.030, 0.180, 20, 0, 0.030, -0.075, -Math.PI / 2); // horn flaring forward
  gpCyl(g, red, 0.082, 0.082, 0.010, 20, 0, 0.030, -0.166);            // rim
  gpCyl(g, inner, 0.074, 0.074, 0.003, 20, 0, 0.030, -0.160);          // mouth
  gpCyl(g, grey, 0.026, 0.026, 0.004, 16, 0, 0.030, -0.155);           // driver grille
  gpCyl(g, red, 0.010, 0.010, 0.010, 10, 0, 0.064, 0.050, 0);          // siren button
  gpBox(g, grey, 0.030, 0.012, 0.020, 0, 0.060, 0.080);                // volume slider
  gpCyl(g, inner, 0.024, 0.024, 0.008, 16, 0, 0.030, 0.088);           // mic grille at your face
  gpPlate(g, grey, [
    [0.030,-0.002],[0.060,-0.018],[0.068,-0.118],[0.040,-0.132],[0.012,-0.040],[0.008,-0.004],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.016, 0.008, 0, -0.016, 0.006, 0.22);       // talk trigger
  gpBox(g, grey, 0.010, 0.006, 0.120, 0.034, 0.030, -0.010);           // strap
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.030, -0.176); g.add(flash);
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildBinoculars() {
  // 🔭 Boomstick -> binoculars. Two barrels were already the design. Rubber
  // armour, the focus wheel on the bridge and a neck strap.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright();
  const rubber= new THREE.MeshPhongMaterial({ color: 0x3a4a2a, shininess: 30, specular: 0x5a6a4a });
  const black = new THREE.MeshPhongMaterial({ color: 0x14161a, shininess: 70, specular: 0x5a6068 });
  const lens  = new THREE.MeshPhongMaterial({ color: 0x4a2a8a, shininess: 220, specular: 0xffffff, transparent: true, opacity: 0.8 });
  const strap = new THREE.MeshPhongMaterial({ color: 0x2a2a2e, shininess: 20, specular: 0x4a4a50 });
  [-0.030, 0.030].forEach(x => {
    gpCyl(g, rubber, 0.028, 0.028, 0.150, 16, x, 0.020, -0.050);       // barrel
    gpCyl(g, black, 0.031, 0.031, 0.030, 16, x, 0.020, -0.130);        // objective bell
    gpCyl(g, lens, 0.026, 0.026, 0.003, 16, x, 0.020, -0.145);
    gpCyl(g, black, 0.018, 0.022, 0.030, 14, x, 0.020, 0.040);         // eyecup
    for (let i = 0; i < 3; i++) gpCyl(g, black, 0.0285, 0.0285, 0.004, 16, x, 0.020, -0.090 + i * 0.030);
  });
  gpBox(g, black, 0.030, 0.018, 0.050, 0, 0.034, -0.010);              // bridge
  gpCyl(g, bright, 0.012, 0.012, 0.024, 14, 0, 0.044, 0.004, 0, Math.PI / 2); // focus wheel
  for (let i = 0; i < 8; i++) gpBox(g, black, 0.026, 0.002, 0.002, 0, 0.044 + Math.sin(i) * 0.012, 0.004 + Math.cos(i) * 0.012);
  gpBox(g, strap, 0.006, 0.004, 0.090, -0.060, 0.010, 0.080, 0.4);     // neck strap
  gpBox(g, strap, 0.006, 0.004, 0.090, 0.060, 0.010, 0.080, 0.4);
  gpPlate(g, black, [
    [0.034,-0.006],[0.064,-0.022],[0.072,-0.120],[0.044,-0.134],[0.016,-0.044],[0.012,-0.008],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.018, 0.010, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.154); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildMilkshakeStraw() {
  // 🥤 Dart gun -> milkshake with a straw. The oldest projectile weapon in any
  // school: the cup, the lid, and a very long bendy straw aimed forward.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright();
  const cup   = new THREE.MeshPhongMaterial({ color: 0xf8f4ec, shininess: 90, specular: 0xffffff });
  const pink  = new THREE.MeshPhongMaterial({ color: 0xf07ab0, shininess: 90, specular: 0xffd0e8 });
  const lid   = new THREE.MeshPhongMaterial({ color: 0xe8f0f8, shininess: 200, specular: 0xffffff, transparent: true, opacity: 0.55 });
  const shake = new THREE.MeshPhongMaterial({ color: 0xf8c8d8, shininess: 60, specular: 0xffffff });
  const cherry= new THREE.MeshPhongMaterial({ color: 0xd01830, shininess: 200, specular: 0xffffff });
  const stripeW = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 80, specular: 0xffffff });
  gpCyl(g, cup, 0.044, 0.032, 0.110, 16, 0, -0.050, 0.040, 0);         // cup (the grip)
  gpCyl(g, pink, 0.041, 0.037, 0.020, 16, 0, -0.050, 0.040, 0);        // sleeve
  gpCyl(g, lid, 0.046, 0.046, 0.014, 16, 0, 0.010, 0.040, 0);          // dome lid
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), shake);
  dome.position.set(0, 0.012, 0.040); dome.scale.set(1, 0.5, 1); g.add(dome);
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), cherry);
  c.position.set(0.018, 0.036, 0.050); g.add(c);
  gpCyl(g, pink, 0.005, 0.005, 0.050, 8, 0, 0.040, 0.030, 0);          // straw up out of the lid
  for (let i = 0; i < 4; i++)                                           // the bendy bit
    gpCyl(g, i % 2 ? stripeW : pink, 0.0055, 0.0055, 0.008, 8, 0, 0.068 - i * 0.001, 0.024 - i * 0.006, 0.4 + i * 0.3);
  for (let i = 0; i < 9; i++)                                           // long run forward, striped
    gpCyl(g, i % 2 ? stripeW : pink, 0.005, 0.005, 0.030, 8, 0, 0.070, -0.004 - i * 0.030);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.010, -0.008, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.070, -0.280); g.add(flash);
  g._flash = flash; g._kickZ = 0.006; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildBikeHorn() {
  // 📯 Signal pistol -> bike horn. Rubber squeeze bulb at the back, a coiled
  // brass horn out the front and the handlebar clamp underneath.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright();
  const bulb  = new THREE.MeshPhongMaterial({ color: 0xd8242a, shininess: 90, specular: 0xffb0b0 });
  const brass = new THREE.MeshPhongMaterial({ color: 0xd8aa3a, shininess: 200, specular: 0xfff0b0, side: THREE.DoubleSide });
  const black = new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 50, specular: 0x5a6068 });
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), bulb);
  b.scale.set(1, 1, 1.3); b.position.set(0, 0.020, 0.070); g.add(b);   // squeeze bulb
  gpCyl(g, black, 0.016, 0.020, 0.020, 12, 0, 0.020, 0.024);           // bulb collar
  gpCyl(g, brass, 0.009, 0.009, 0.060, 10, 0, 0.020, -0.018);          // reed pipe
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.008, 8, 20, Math.PI * 1.6), brass);
  coil.rotation.y = Math.PI / 2; coil.position.set(0, 0.050, -0.050); g.add(coil);
  gpCyl(g, brass, 0.034, 0.010, 0.080, 16, 0, 0.020, -0.110, -Math.PI / 2); // flared bell
  gpCyl(g, brass, 0.036, 0.036, 0.004, 16, 0, 0.020, -0.150);
  gpBox(g, black, 0.020, 0.030, 0.020, 0, -0.012, -0.020);             // handlebar clamp
  gpCyl(g, black, 0.004, 0.004, 0.030, 6, 0.012, -0.020, -0.020, 0, Math.PI / 2);
  gpPlate(g, black, [
    [0.030,-0.010],[0.060,-0.026],[0.068,-0.126],[0.040,-0.140],[0.012,-0.048],[0.008,-0.012],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.024, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.160); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildHairClippers() {
  // 💈 Shorty -> hair clippers. Short, loud, close range. A comb guard on the
  // blade, the taper lever on the side and a cord out the back.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const body  = new THREE.MeshPhongMaterial({ color: 0x2a2c34, shininess: 120, specular: 0x8a90a0 });
  const gold  = new THREE.MeshPhongMaterial({ color: 0xc8a040, shininess: 180, specular: 0xfff0b0 });
  const steel = new THREE.MeshPhongMaterial({ color: 0xd0d6de, shininess: 200, specular: 0xffffff });
  const guard = new THREE.MeshPhongMaterial({ color: 0x3a8ad8, shininess: 80, specular: 0xb0d8ff, transparent: true, opacity: 0.8 });
  gpBox(g, body, 0.056, 0.050, 0.150, 0, 0.012, 0.010);                // body
  gpBox(g, gold, 0.058, 0.006, 0.100, 0, 0.040, 0.020);                // gold top panel
  gpCyl(g, body, 0.028, 0.028, 0.030, 14, 0, 0.012, 0.090);            // rounded tail
  gpBox(g, steel, 0.064, 0.012, 0.030, 0, 0.012, -0.076);              // blade set
  for (let i = 0; i < 12; i++) gpBox(g, steel, 0.003, 0.008, 0.012, -0.029 + i * 0.0053, 0.012, -0.096); // teeth
  gpBox(g, guard, 0.066, 0.030, 0.050, 0, 0.004, -0.100, 0.2);         // comb guard
  for (let i = 0; i < 8; i++) gpBox(g, guard, 0.004, 0.026, 0.040, -0.028 + i * 0.008, -0.010, -0.110, 0.2);
  gpBox(g, bright, 0.008, 0.024, 0.012, 0.032, 0.014, -0.040);         // taper lever
  gpBox(g, gold, 0.020, 0.008, 0.016, 0, 0.042, 0.060);                // power switch
  gpPlate(g, body, [
    [0.030,-0.012],[0.060,-0.030],[0.068,-0.128],[0.040,-0.142],[0.012,-0.052],[0.008,-0.014],
  ], 0.036, 0);
  gpBox(g, inner, 0.006, 0.014, 0.006, 0, -0.028, 0.004, 0.22);
  gpCyl(g, inner, 0.006, 0.006, 0.060, 6, 0, 0.012, 0.130);            // cord
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.130); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildTapeGun() {
  // 📦 Machine pistol -> packing tape gun. It was always gun-shaped. Roll on
  // top, the serrated cutter at the front, tape running down over the roller.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const red   = new THREE.MeshPhongMaterial({ color: 0xd02a2a, shininess: 110, specular: 0xffa0a0 });
  const tape  = new THREE.MeshPhongMaterial({ color: 0xc89a52, shininess: 160, specular: 0xffe8c0, transparent: true, opacity: 0.85 });
  const core  = new THREE.MeshPhongMaterial({ color: 0x8a6a3a, shininess: 20, specular: 0x6a5030 });
  const steel = new THREE.MeshPhongMaterial({ color: 0xc0c8d0, shininess: 190, specular: 0xffffff });
  gpBox(g, red, 0.012, 0.100, 0.150, 0.030, 0.030, -0.030);            // side frame
  gpCyl(g, tape, 0.056, 0.056, 0.048, 22, 0, 0.056, -0.010, 0, Math.PI / 2); // the roll
  gpCyl(g, core, 0.028, 0.028, 0.050, 16, 0, 0.056, -0.010, 0, Math.PI / 2);
  gpCyl(g, inner, 0.022, 0.022, 0.052, 12, 0, 0.056, -0.010, 0, Math.PI / 2);
  gpCyl(g, steel, 0.012, 0.012, 0.056, 12, 0, -0.012, -0.092, 0, Math.PI / 2); // pressure roller
  gpBox(g, tape, 0.046, 0.002, 0.070, 0, 0.004, -0.068, 1.0);          // tape run down to it
  gpBox(g, steel, 0.050, 0.020, 0.004, 0, -0.012, -0.112);             // cutter plate
  for (let i = 0; i < 9; i++)                                           // serrations
    gpBox(g, steel, 0.004, 0.006, 0.004, -0.022 + i * 0.0055, -0.024, -0.112, 0, 0, Math.PI / 4);
  gpPlate(g, red, [
    [0.030,-0.030],[0.060,-0.046],[0.068,-0.144],[0.040,-0.158],[0.012,-0.066],[0.008,-0.032],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.046, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, -0.012, -0.124); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildBaguetteShotgun() {
  // 🥖 Sawed-off -> two baguettes. Side by side, taped up at the ends with a rubber band round each third, the cut
  // ends pale and open at the front, five scores across each crust, and a wooden grip because bread has none.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), wood = GUN_MATS.wood();
  const crust = new THREE.MeshPhongMaterial({ color: 0xd9a35a, shininess: 28, specular: 0x6a5030 });
  const dark  = new THREE.MeshPhongMaterial({ color: 0xb87a32, shininess: 18, specular: 0x4a3018 });
  const crumb = new THREE.MeshPhongMaterial({ color: 0xf3dfa6, shininess: 8, specular: 0x6a6040 });
  const band  = new THREE.MeshPhongMaterial({ color: 0xc8342a, shininess: 40, specular: 0x8a4038 });
  [-1, 1].forEach(sx => {
    const x = sx * 0.0175;
    gpCyl(g, crust, 0.017, 0.012, 0.230, 14, x, 0.016, -0.085);                    // the loaf, tapering to the muzzle
    gpCyl(g, crumb, 0.0118, 0.0118, 0.004, 14, x, 0.016, -0.2015);                 // the cut end
    gpCyl(g, inner, 0.0065, 0.0065, 0.005, 10, x, 0.016, -0.2035);                 // and the bore
    for (let i = 0; i < 5; i++) gpBox(g, dark, 0.004, 0.003, 0.036, x, 0.0335, -0.010 - i * 0.034, 0, 0.7, 0);   // scores
  });
  [-0.030, -0.100, -0.170].forEach(z => {                                          // a rubber band round both, as four thin strips
    gpBox(g, band, 0.074, 0.004, 0.008, 0, 0.0345, z); gpBox(g, band, 0.074, 0.004, 0.008, 0, -0.0025, z);
    gpBox(g, band, 0.004, 0.040, 0.008, -0.0355, 0.016, z); gpBox(g, band, 0.004, 0.040, 0.008, 0.0355, 0.016, z);
  });
  gpPlate(g, wood, [[0.034,-0.004],[0.064,-0.020],[0.072,-0.108],[0.044,-0.122],[0.016,-0.060],[0.012,-0.012]], 0.034, 0);
  gpBox(g, wood, 0.006, 0.014, 0.006, 0, -0.016, 0.006, 0.2);                       // trigger
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.016, -0.212); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildLavaLamp() {
  // 🌋 Freeze gun -> lava lamp. A gold base at the rear, the tapering glass bulb pointing downrange full of purple fluid,
  // wax blobs hanging in it that burn orange, and the gold cap at the muzzle. It was already glowing.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner();
  const gold  = new THREE.MeshPhongMaterial({ color: 0xd8a820, shininess: 170, specular: 0xfff0b0 });
  const glass = new THREE.MeshPhongMaterial({ color: 0xe8d8ff, shininess: 240, specular: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false });
  const fluid = new THREE.MeshBasicMaterial({ color: 0x9a3aa8, transparent: true, opacity: 0.55, depthWrite: false });
  const wax   = new THREE.MeshBasicMaterial({ color: 0xff6a2a });
  const hot   = new THREE.MeshBasicMaterial({ color: 0xffb04a });
  gpCyl(g, gold, 0.027, 0.017, 0.062, 18, 0, 0.012, 0.010);                          // the base
  gpCyl(g, inner, 0.0175, 0.0175, 0.006, 16, 0, 0.012, -0.020);                      // the dark collar between base and glass
  gpCyl(g, glass, 0.020, 0.010, 0.170, 20, 0, 0.012, -0.108);                        // the glass
  gpCyl(g, fluid, 0.0172, 0.0082, 0.162, 20, 0, 0.012, -0.108);                      // the fluid in it
  [[0, 0.012, -0.045, 0.011], [0.004, 0.017, -0.082, 0.0085], [-0.003, 0.008, -0.118, 0.0075], [0.002, 0.014, -0.150, 0.0055]].forEach(([x, y, z, r], i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), i % 2 ? hot : wax);   // wax blobs
    b.scale.set(1, 1, 1.5); b.position.set(x, y, z); g.add(b);
  });
  gpCyl(g, gold, 0.0105, 0.0085, 0.020, 14, 0, 0.012, -0.203);                       // the cap
  gpPlate(g, gold, [[0.040,-0.004],[0.066,-0.020],[0.074,-0.112],[0.046,-0.126],[0.018,-0.062],[0.014,-0.012]], 0.032, 0);
  gpBox(g, inner, 0.006, 0.014, 0.006, 0, -0.016, 0.008, 0.2);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.220); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildSmartphone() {
  // 📱 Cycler -> a smartphone. A slab held flat with the screen up: a lit display with a grid of app icons and a red
  // badge on one of them, a thin case rim, and the camera bump at the front end, which is where it points. Fully charged.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const case_ = new THREE.MeshPhongMaterial({ color: 0x2a2d34, shininess: 90, specular: 0x7a828c });
  const screen = new THREE.MeshBasicMaterial({ color: 0x9fd8ff });
  const bar = new THREE.MeshBasicMaterial({ color: 0x2a75ff });
  const lens = new THREE.MeshPhongMaterial({ color: 0x14161a, shininess: 240, specular: 0xffffff });
  gpBox(g, case_, 0.068, 0.010, 0.160, 0, 0.016, -0.040);                            // the phone, in its case
  gpBox(g, screen, 0.058, 0.0016, 0.144, 0, 0.0218, -0.040);                         // the display
  gpBox(g, bar, 0.058, 0.0018, 0.012, 0, 0.0222, -0.100 + 0.050);                    // status bar across the top of it
  const cols = [0xff4a5a, 0x2ad47a, 0xffd23a, 0xb06aff, 0x2a75ff, 0xff9a2a];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++)
    gpBox(g, new THREE.MeshBasicMaterial({ color: cols[(r * 3 + c) % cols.length] }), 0.011, 0.0018, 0.011, -0.016 + c * 0.016, 0.0224, -0.016 - r * 0.020 - 0.0);   // app icons
  gpBox(g, new THREE.MeshBasicMaterial({ color: 0xff2a3a }), 0.0045, 0.0022, 0.0045, 0.0185, 0.0226, -0.0095);      // a red notification badge
  gpCyl(g, case_, 0.013, 0.013, 0.010, 18, 0.016, 0.012, -0.118, Math.PI / 2, 0);   // camera bump at the front
  gpCyl(g, lens, 0.0088, 0.0088, 0.011, 18, 0.016, 0.012, -0.1205);
  gpCyl(g, bright, 0.0098, 0.0098, 0.002, 18, 0.016, 0.012, -0.1245);
  gpPlate(g, case_, [[0.034,-0.004],[0.064,-0.020],[0.072,-0.108],[0.044,-0.122],[0.016,-0.060],[0.012,-0.012]], 0.034, 0);
  gpBox(g, inner, 0.006, 0.014, 0.006, 0, -0.016, 0.006, 0.2);
  const flash = makeMuzzleFlash(); flash.position.set(0.016, 0.012, -0.136); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildOblivionRail() {
  // ⚫ Railgun -> Oblivion. A plain black rod, and nothing on it but light: a ring of hard white silver every few centimetres from the
  // breech to the muzzle, each with a faint bloom round it, and a pulse of brightness that runs down them toward the front. The
  // receiver, the stock, the grip and the sights are all black, so what you see of it is the rings.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner();
  const black = new THREE.MeshPhongMaterial({ color: 0x2a2d33, shininess: 200, specular: 0xa4acb8 });
  const matte = new THREE.MeshPhongMaterial({ color: 0x23262b, shininess: 70, specular: 0x555b63 });
  const white = new THREE.MeshBasicMaterial({ color: 0xf2f6ff });
  gpCyl(g, black, 0.0215, 0.0215, 0.600, 28, 0, 0.014, -0.110);                      // the rod, z -0.41 .. +0.19
  gpBox(g, black, 0.042, 0.048, 0.150, 0, 0.012, 0.100);                              // receiver
  gpBox(g, matte, 0.034, 0.040, 0.130, 0, 0.010, 0.235);                              // stock
  gpBox(g, inner, 0.036, 0.042, 0.010, 0, 0.010, 0.302, 0.08);                        // butt pad
  gpBox(g, matte, 0.014, 0.012, 0.070, 0, 0.0445, 0.080);                             // sight rail
  gpBox(g, white, 0.004, 0.008, 0.004, 0, 0.052, -0.250);                             // front sight, a white point
  gpCyl(g, inner, 0.0165, 0.0165, 0.014, 20, 0, 0.014, -0.408);                       // the bore
  gpCyl(g, white, 0.0095, 0.0095, 0.003, 14, 0, 0.014, -0.4155);                      // lit at the bottom of it
  const rings = [];
  const ring = (z, r, h) => {
    const mat = new THREE.MeshBasicMaterial({ color: 0xf2f6ff });
    gpCyl(g, mat, r, r, h, 28, 0, 0.014, z);                                          // a stripe of white silver round the rod
    const bloom = new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.30, blending: THREE.AdditiveBlending, depthWrite: false });
    gpCyl(g, bloom, r + 0.003, r + 0.003, h + 0.010, 28, 0, 0.014, z);                // and a soft glow round that
    rings.push({ mat, bloom, z });
  };
  for (let i = 0; i < 13; i++) ring(-0.372 + i * 0.0335, 0.0228, 0.0045);            // along the rod
  ring(-0.392, 0.0262, 0.008); ring(-0.404, 0.0262, 0.008);                           // two heavier ones at the muzzle
  [0.052, 0.094, 0.136].forEach(z => ring(z, 0.0262, 0.0045));                         // round the receiver end
  gpPlate(g, black, [[0.076,-0.020],[0.104,-0.034],[0.108,-0.108],[0.078,-0.122],[0.056,-0.060],[0.054,-0.026]], 0.036, 0);   // pistol grip
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), black);
  guard.rotation.set(0, Math.PI / 2, -0.4); guard.position.set(0, -0.032, 0.044); g.add(guard);
  gpBox(g, white, 0.005, 0.016, 0.005, 0, -0.022, 0.044, 0.2);                        // trigger, a white line
  // The flash: white silver, to match its rings (makeMuzzleFlash is orange all through; child 1 is the core and sets the light's colour).
  const flash = makeMuzzleFlash();
  flash.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.color) return;
    if (o === flash.children[1]) o.material.color.setHex(0xffffff);
    else o.material.color.setHex(o.material.color.getHex() === 0xffffff ? 0xffffff : 0xcfdcff);
  });
  flash.position.set(0, 0.014, -0.424); g.add(flash);
  g._tick = () => {                                                                   // a pulse of brightness runs down the rings toward the muzzle
    const t = performance.now() * 0.001;
    for (let i = 0; i < rings.length; i++) {
      const k = 0.5 + 0.5 * Math.sin(t * 5.5 - rings[i].z * 22);
      rings[i].bloom.opacity = 0.14 + 0.46 * k;
      rings[i].mat.color.setRGB(0.80 + 0.20 * k, 0.85 + 0.15 * k, 1);
    }
  };
  g._flash = flash; g._kickZ = 0.030; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildKeytar() {
  // 🎹 Mk 44 -> keytar. Two octaves down the body, the neck with the pitch
  // ribbon and mod wheel, and a strap. Suppressive fire, but in C major.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const body  = new THREE.MeshPhongMaterial({ color: 0xe8e8ec, shininess: 150, specular: 0xffffff });
  const white = new THREE.MeshPhongMaterial({ color: 0xfafaf6, shininess: 120, specular: 0xffffff });
  const black = new THREE.MeshPhongMaterial({ color: 0x14161a, shininess: 90, specular: 0x6a7078 });
  const neon  = new THREE.MeshBasicMaterial({ color: 0xff3ac8 });
  gpBox(g, body, 0.090, 0.030, 0.240, -0.010, 0.012, 0.020);           // body
  for (let i = 0; i < 15; i++) {                                        // white keys along the side
    gpBox(g, white, 0.030, 0.012, 0.0145, -0.044, 0.030, -0.085 + i * 0.015);
    if ([0, 1, 3, 4, 5, 7, 8, 10, 11, 12].includes(i))
      gpBox(g, black, 0.018, 0.008, 0.008, -0.048, 0.040, -0.078 + i * 0.015);
  }
  gpBox(g, body, 0.036, 0.026, 0.150, 0.012, 0.014, -0.180);           // neck
  gpBox(g, black, 0.020, 0.004, 0.120, 0.012, 0.028, -0.180);          // pitch ribbon
  gpBox(g, neon, 0.004, 0.002, 0.120, 0.012, 0.031, -0.180);
  gpCyl(g, black, 0.012, 0.012, 0.010, 14, 0.030, 0.014, -0.120, 0, Math.PI / 2); // mod wheel
  gpBox(g, neon, 0.092, 0.004, 0.004, -0.010, 0.028, 0.140);           // neon trim
  gpBox(g, black, 0.008, 0.006, 0.160, 0.040, 0.030, 0.060);           // strap
  gpPlate(g, black, [
    [0.030,-0.004],[0.060,-0.020],[0.068,-0.120],[0.040,-0.134],[0.012,-0.042],[0.008,-0.006],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.016, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0.012, 0.014, -0.264); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildPoolNet() {
  // 🏊 AMR -> pool skimmer net. A very long aluminium pole, the blue frame at
  // the far end and a leaf caught in the mesh.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const alu   = new THREE.MeshPhongMaterial({ color: 0xc8d0d8, shininess: 190, specular: 0xffffff });
  const blue  = new THREE.MeshPhongMaterial({ color: 0x2a7ad8, shininess: 110, specular: 0xb0d8ff });
  const mesh  = new THREE.MeshPhongMaterial({ color: 0xe8f0f8, shininess: 30, specular: 0xffffff, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
  const leaf  = new THREE.MeshPhongMaterial({ color: 0x6a9a2a, shininess: 40, specular: 0xb0d080, side: THREE.DoubleSide });
  gpCyl(g, alu, 0.012, 0.012, 0.420, 12, 0, 0.018, -0.060);            // pole
  gpCyl(g, blue, 0.014, 0.014, 0.030, 12, 0, 0.018, 0.140);            // end cap
  gpCyl(g, blue, 0.015, 0.015, 0.024, 12, 0, 0.018, 0.000);            // twist lock
  gpBox(g, blue, 0.020, 0.020, 0.030, 0, 0.018, -0.278);               // head socket
  gpBox(g, blue, 0.120, 0.012, 0.012, 0, 0.018, -0.296);               // frame back
  gpBox(g, blue, 0.012, 0.012, 0.110, -0.054, 0.018, -0.350);          // frame sides
  gpBox(g, blue, 0.012, 0.012, 0.110, 0.054, 0.018, -0.350);
  gpBox(g, blue, 0.120, 0.012, 0.012, 0, 0.018, -0.404);               // frame front
  gpBox(g, mesh, 0.104, 0.002, 0.100, 0, 0.012, -0.350);               // the net
  const l = gpBox(g, leaf, 0.028, 0.002, 0.020, 0.018, 0.015, -0.340); l.rotation.set(0, 0.6, 0);
  gpPlate(g, inner, [
    [0.030,-0.006],[0.060,-0.022],[0.068,-0.122],[0.040,-0.136],[0.012,-0.044],[0.008,-0.008],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.018, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.018, -0.414); g.add(flash);
  g._flash = flash; g._kickZ = 0.020; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildFlashlight() {
  // 🔦 Laser pointer -> flashlight. A heavy knurled torch, a reflector in the
  // head and the lens lit. It was already pointing light at people.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const alu   = new THREE.MeshPhongMaterial({ color: 0x2a2c30, shininess: 150, specular: 0x9aa0a8 });
  const knurl = new THREE.MeshPhongMaterial({ color: 0x4a4e56, shininess: 60, specular: 0x8a9098 });
  const refl  = new THREE.MeshPhongMaterial({ color: 0xe0e6ee, shininess: 240, specular: 0xffffff, side: THREE.DoubleSide });
  const lens  = new THREE.MeshBasicMaterial({ color: 0xfff6d0 });
  const beam  = new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, opacity: 0.12 });
  gpCyl(g, alu, 0.020, 0.020, 0.200, 14, 0, 0.012, 0.040);             // body tube
  for (let i = 0; i < 6; i++) gpCyl(g, knurl, 0.0205, 0.0205, 0.012, 14, 0, 0.012, 0.030 + i * 0.020); // knurling
  gpCyl(g, alu, 0.032, 0.020, 0.050, 16, 0, 0.012, -0.085, -Math.PI / 2); // head flare
  gpCyl(g, refl, 0.028, 0.012, 0.020, 16, 0, 0.012, -0.102, -Math.PI / 2); // reflector
  gpCyl(g, lens, 0.029, 0.029, 0.003, 16, 0, 0.012, -0.111);           // lit lens
  gpCyl(g, alu, 0.033, 0.033, 0.008, 16, 0, 0.012, -0.112);            // bezel
  gpCyl(g, beam, 0.070, 0.030, 0.160, 16, 0, 0.012, -0.195, -Math.PI / 2); // faint beam
  gpCyl(g, bright, 0.008, 0.008, 0.006, 10, 0, 0.034, -0.040, 0);      // click button
  gpCyl(g, alu, 0.022, 0.022, 0.012, 14, 0, 0.012, 0.146);             // tail cap
  gpPlate(g, alu, [
    [0.030,-0.012],[0.060,-0.030],[0.068,-0.128],[0.040,-0.142],[0.012,-0.052],[0.008,-0.014],
  ], 0.034, 0);
  gpBox(g, inner, 0.006, 0.014, 0.006, 0, -0.028, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.120); g.add(flash);
  g._flash = flash; g._kickZ = 0.006; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildCandlestick() {
  // 🕯️ Duelist pistol -> candlestick. The chamberstick with a finger loop for a
  // grip, a tall candle for a barrel, wax running down and a flame at the tip.
  const g = new THREE.Group();
  const brass = new THREE.MeshPhongMaterial({ color: 0xc8a040, shininess: 190, specular: 0xfff0b0 });
  const wax   = new THREE.MeshPhongMaterial({ color: 0xf6f0e0, shininess: 60, specular: 0xffffff });
  const wick  = new THREE.MeshPhongMaterial({ color: 0x1a1410, shininess: 10, specular: 0x2a2420 });
  const flameO= new THREE.MeshBasicMaterial({ color: 0xffb030, transparent: true, opacity: 0.9 });
  const flameI= new THREE.MeshBasicMaterial({ color: 0xfff4c0 });
  gpCyl(g, brass, 0.040, 0.044, 0.008, 18, 0, -0.012, 0.030, Math.PI / 2); // drip pan
  gpCyl(g, brass, 0.016, 0.020, 0.024, 14, 0, -0.012, 0.006);          // socket
  gpCyl(g, wax, 0.013, 0.013, 0.180, 14, 0, -0.012, -0.090);           // candle
  for (let i = 0; i < 4; i++) {                                         // wax runs
    const a = i * 1.7;
    gpBox(g, wax, 0.004, 0.004, 0.030 + i * 0.010, Math.cos(a) * 0.013, -0.012 + Math.sin(a) * 0.013, -0.160 + i * 0.012);
  }
  gpCyl(g, wick, 0.0015, 0.0015, 0.010, 4, 0, -0.012, -0.184);
  const f1 = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), flameO);
  f1.scale.set(1, 1, 2.2); f1.position.set(0, -0.012, -0.200); g.add(f1);
  const f2 = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), flameI);
  f2.scale.set(1, 1, 2); f2.position.set(0, -0.012, -0.195); g.add(f2);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.005, 8, 16), brass);
  loop.rotation.y = Math.PI / 2; loop.position.set(0, -0.034, 0.060); g.add(loop); // finger loop
  gpPlate(g, brass, [
    [0.030,-0.030],[0.056,-0.044],[0.064,-0.140],[0.036,-0.152],[0.012,-0.064],[0.008,-0.032],
  ], 0.030, 0);
  const flash = makeMuzzleFlash(); flash.position.set(0, -0.012, -0.212); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildPipeOrgan() {
  // 🎹 GAU-19 -> pipe organ. Three barrels, three pipes, and they spin up
  // together the way the gun's cluster does. Oak case, gold mouths.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const oak   = new THREE.MeshPhongMaterial({ color: 0x6a4424, shininess: 110, specular: 0xd8b088 });
  const tin   = new THREE.MeshPhongMaterial({ color: 0xd8dce4, shininess: 210, specular: 0xffffff });
  const gold  = new THREE.MeshPhongMaterial({ color: 0xd8aa3a, shininess: 190, specular: 0xfff0b0 });
  const felt  = new THREE.MeshPhongMaterial({ color: 0x8a1c2a, shininess: 30, specular: 0x6a3038 });
  gpBox(g, oak, 0.090, 0.090, 0.130, 0, 0.020, 0.100);                 // wind chest
  gpBox(g, gold, 0.094, 0.006, 0.120, 0, 0.066, 0.100);                // cornice
  gpBox(g, felt, 0.078, 0.030, 0.008, 0, 0.020, 0.036);                // the mouth board
  const pipes = new THREE.Group(); g.add(pipes);
  const spin = (fn) => { const from = g.children.length; fn(); g.children.splice(from).forEach(m => pipes.add(m)); };
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const x = Math.cos(a) * 0.030, y = 0.020 + Math.sin(a) * 0.030;
    const len = 0.240 - i * 0.030;
    spin(() => {
      gpCyl(g, tin, 0.014, 0.014, len, 14, x, y, 0.030 - len / 2);      // the pipe
      gpCyl(g, gold, 0.0155, 0.0155, 0.014, 14, x, y, 0.020);           // its mouth band
      gpBox(g, gold, 0.014, 0.006, 0.010, x, y - 0.014, 0.010);         // the lip
      gpCyl(g, tin, 0.011, 0.014, 0.020, 14, x, y, 0.038 - len);        // the foot
    });
  }
  g._barrelCluster = pipes;                                            // spins up like the cluster it replaces
  gpCyl(g, oak, 0.030, 0.030, 0.026, 14, 0, 0.020, 0.036);             // hub
  gpBox(g, oak, 0.100, 0.020, 0.040, 0, -0.030, 0.100);                // keyboard shelf
  for (let i = 0; i < 9; i++) gpBox(g, tin, 0.009, 0.006, 0.036, -0.040 + i * 0.010, -0.018, 0.098);
  gpPlate(g, oak, [
    [0.040,-0.042],[0.070,-0.058],[0.078,-0.156],[0.050,-0.170],[0.022,-0.078],[0.018,-0.044],
  ], 0.040, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.058, 0.012, 0.22);
  gpBox(g, inner, 0.030, 0.014, 0.060, 0, -0.030, 0.170);              // bellows lever
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.216); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildLawnSprinkler() {
  // 💦 M134 -> lawn sprinkler. Six nozzles on a head that spins up exactly like
  // the minigun's, a hose on the back and the ground spike still attached.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const green = new THREE.MeshPhongMaterial({ color: 0x2f8a3a, shininess: 110, specular: 0xb0e0b8 });
  const brass = new THREE.MeshPhongMaterial({ color: 0xc8a040, shininess: 190, specular: 0xfff0b0 });
  const grey  = new THREE.MeshPhongMaterial({ color: 0x6a7078, shininess: 120, specular: 0xd0d8e0 });
  const hose  = new THREE.MeshPhongMaterial({ color: 0x1f6a2a, shininess: 80, specular: 0x8ac098 });
  gpBox(g, green, 0.080, 0.080, 0.130, 0, 0.016, 0.090);               // body
  gpCyl(g, grey, 0.040, 0.040, 0.030, 16, 0, 0.016, 0.014);            // bearing collar
  const head = new THREE.Group(); g.add(head);
  const spin = (fn) => { const from = g.children.length; fn(); g.children.splice(from).forEach(m => head.add(m)); };
  spin(() => {
    gpCyl(g, brass, 0.034, 0.034, 0.024, 16, 0, 0.016, -0.010);        // the turning head
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = Math.cos(a) * 0.026, y = 0.016 + Math.sin(a) * 0.026;
      gpCyl(g, brass, 0.008, 0.008, 0.110, 10, x, y, -0.070);          // nozzle arm
      gpCyl(g, grey, 0.010, 0.006, 0.016, 10, x, y, -0.132);           // its jet
    }
  });
  g._barrelCluster = head;
  gpCyl(g, brass, 0.014, 0.014, 0.040, 12, 0, 0.016, -0.120);          // centre spindle
  gpCyl(g, hose, 0.016, 0.016, 0.070, 12, 0, 0.016, 0.180);            // hose tail
  gpCyl(g, brass, 0.020, 0.020, 0.018, 12, 0, 0.016, 0.148);           // coupling
  for (let i = 0; i < 5; i++) gpCyl(g, hose, 0.017, 0.017, 0.006, 12, 0, 0.016, 0.160 + i * 0.012);
  gpBox(g, grey, 0.016, 0.070, 0.016, 0, -0.050, 0.120);               // ground spike
  gpCyl(g, grey, 0.008, 0.000, 0.030, 8, 0, -0.098, 0.120, 0);
  gpPlate(g, green, [
    [0.030,-0.026],[0.060,-0.044],[0.068,-0.142],[0.040,-0.156],[0.012,-0.064],[0.008,-0.028],
  ], 0.038, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.044, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.016, -0.150); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildRotaryPhone() {
  // ☎️ Auto revolver -> rotary phone. The dial IS the cylinder: it indexes one
  // finger hole a shot, which is the joke and also exactly what the part does.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const bake  = new THREE.MeshPhongMaterial({ color: 0x1c1a18, shininess: 170, specular: 0x9a9088 });
  const cream = new THREE.MeshPhongMaterial({ color: 0xe8dcc0, shininess: 140, specular: 0xffffff });
  const chrome= new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 200, specular: 0xffffff });
  const cord  = new THREE.MeshPhongMaterial({ color: 0x2a2622, shininess: 60, specular: 0x6a6058 });
  gpBox(g, bake, 0.056, 0.034, 0.090, 0, -0.004, 0.028);               // the phone body
  gpBox(g, bake, 0.050, 0.014, 0.070, 0, 0.016, 0.028);                // cradle deck
  gpPart(g, 'main', () => {                                            // the dial = the cylinder
    gpCyl(g, chrome, 0.028, 0.028, 0.012, 18, 0, 0.008, -0.030);
    gpCyl(g, cream, 0.024, 0.024, 0.014, 18, 0, 0.008, -0.030);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      gpCyl(g, inner, 0.0055, 0.0055, 0.016, 10, Math.cos(a) * 0.017, 0.008 + Math.sin(a) * 0.017, -0.030);
    }
    gpCyl(g, chrome, 0.006, 0.006, 0.018, 10, 0, 0.008, -0.030);       // hub
  }, { x: 0, y: 0.008, z: -0.030 });
  g._parts.main._chambers = 6;
  gpCyl(g, chrome, 0.004, 0.004, 0.030, 8, 0.024, 0.026, -0.030, 0.6); // finger stop
  // The handset lies across the top: earpiece forward, so it points down range.
  gpCyl(g, bake, 0.013, 0.013, 0.110, 12, 0, 0.034, -0.010);
  gpCyl(g, bake, 0.022, 0.018, 0.026, 14, 0, 0.034, -0.076);           // earpiece
  gpCyl(g, inner, 0.014, 0.014, 0.006, 14, 0, 0.034, -0.091);
  gpCyl(g, bake, 0.022, 0.018, 0.026, 14, 0, 0.034, 0.058);            // mouthpiece
  for (let i = 0; i < 6; i++) {                                         // coiled cord
    const t = i / 5, a = t * Math.PI * 2.2;
    gpCyl(g, cord, 0.006, 0.006, 0.028, 6,
          Math.cos(a) * 0.020, -0.030 - t * 0.040, 0.086 + Math.sin(a) * 0.014, Math.PI / 2, a);
  }
  gpPlate(g, bake, [
    [0.050,-0.022],[0.078,-0.038],[0.086,-0.132],[0.058,-0.146],[0.030,-0.064],[0.028,-0.026],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.038, 0.012, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.034, -0.100); g.add(flash);
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildEggTimer() {
  // 🥚 Snub revolver -> kitchen egg timer. Short, round and it goes off. The
  // wind-up dial indexes a fifth of a turn a shot, same as the five-shot cylinder.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const shell = new THREE.MeshPhongMaterial({ color: 0xe84a4a, shininess: 150, specular: 0xffc0c0 });
  const face  = new THREE.MeshPhongMaterial({ color: 0xf6f2e6, shininess: 120, specular: 0xffffff });
  const chrome= new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 200, specular: 0xffffff });
  const ink   = new THREE.MeshPhongMaterial({ color: 0x24262a, shininess: 40, specular: 0x5a6068 });
  gpCyl(g, shell, 0.044, 0.044, 0.046, 20, 0, 0.006, -0.012);          // the body
  gpCyl(g, chrome, 0.046, 0.046, 0.008, 20, 0, 0.006, -0.032);         // bezel
  gpPart(g, 'main', () => {                                            // the wind-up dial
    gpCyl(g, face, 0.038, 0.038, 0.010, 20, 0, 0.006, -0.040);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      gpBox(g, ink, 0.004, 0.014, 0.004, Math.cos(a) * 0.026, 0.006 + Math.sin(a) * 0.026, -0.044, 0, 0, a);
    }
    gpBox(g, shell, 0.010, 0.030, 0.008, 0, 0.018, -0.046);            // the pointer
    gpCyl(g, chrome, 0.006, 0.006, 0.012, 10, 0, 0.006, -0.046);
  }, { x: 0, y: 0.006, z: -0.040 });
  g._parts.main._chambers = 5;
  gpCyl(g, chrome, 0.026, 0.026, 0.006, 16, 0, 0.006, 0.014);          // the bell under the cap
  gpCyl(g, shell, 0.030, 0.022, 0.020, 16, 0, 0.006, 0.026);           // back cap
  gpCyl(g, chrome, 0.005, 0.005, 0.014, 8, 0, 0.036, 0.020, 0);        // the striker
  gpPlate(g, shell, [
    [0.028,-0.030],[0.056,-0.044],[0.062,-0.126],[0.034,-0.138],[0.010,-0.062],[0.008,-0.034],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.042, 0.002, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.006, -0.056); g.add(flash);
  g._flash = flash; g._kickZ = 0.018; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildHarp() {
  // 🎵 Boombow -> harp. A bow already is a frame under tension with a string
  // across it. This one has thirty of them and a carved column.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const wood  = new THREE.MeshPhongMaterial({ color: 0x8a5a28, shininess: 120, specular: 0xe0c098 });
  const dark  = new THREE.MeshPhongMaterial({ color: 0x4a2e14, shininess: 90, specular: 0xb08858 });
  const gold  = new THREE.MeshPhongMaterial({ color: 0xd8aa3a, shininess: 190, specular: 0xfff0b0 });
  const gut   = new THREE.MeshPhongMaterial({ color: 0xf0e8d0, shininess: 60, specular: 0xffffff });
  const red   = new THREE.MeshPhongMaterial({ color: 0xc83a3a, shininess: 60, specular: 0xffa0a0 });
  // Soundboard along the bottom, neck curving over the top, column up the front.
  gpBox(g, wood, 0.036, 0.048, 0.330, 0, -0.030, 0.020, 0.10);         // soundboard
  gpBox(g, dark, 0.020, 0.008, 0.320, 0, -0.006, 0.020, 0.10);         // string rib
  for (let i = 0; i < 5; i++)                                           // the curve of the neck
    gpBox(g, wood, 0.028, 0.030, 0.070, 0, 0.090 - i * 0.008 - i * i * 0.0035, 0.120 - i * 0.062, 0.32 - i * 0.12);
  gpCyl(g, wood, 0.016, 0.016, 0.240, 12, 0, 0.026, -0.150, 0.40);     // column
  gpCyl(g, gold, 0.020, 0.020, 0.012, 12, 0, 0.100, -0.060, 0.40);     // capital
  gpCyl(g, gold, 0.020, 0.020, 0.012, 12, 0, -0.046, -0.232, 0.40);    // base
  // Strings from the neck down to the board, two of them coloured as they are
  // on a real harp so a player can find middle C without looking.
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const z = 0.140 - t * 0.300;
    const top = 0.082 - t * 0.108, bot = -0.026 - t * 0.026;
    const mat = i % 7 === 0 ? red : gut;
    gpBox(g, mat, 0.0022, top - bot, 0.0022, 0, (top + bot) / 2, z);
    gpCyl(g, gold, 0.004, 0.004, 0.008, 6, 0, top + 0.004, z, 0, Math.PI / 2);  // tuning pin
  }
  gpPlate(g, dark, [
    [0.030,-0.058],[0.060,-0.074],[0.068,-0.170],[0.040,-0.184],[0.012,-0.094],[0.008,-0.060],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.074, 0.004, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, -0.010, -0.190); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildSqueegee() {
  // 🪟 Glassmaker -> window squeegee. Rubber blade, brass channel, a scrubbing
  // sleeve on the back and suds running off the end.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const brass = new THREE.MeshPhongMaterial({ color: 0xc8a040, shininess: 190, specular: 0xfff0b0 });
  const rubber= new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 40, specular: 0x5a6068 });
  const blue  = new THREE.MeshPhongMaterial({ color: 0x2a7ad8, shininess: 110, specular: 0xb0d8ff });
  const cloth = new THREE.MeshPhongMaterial({ color: 0xe8ecf0, shininess: 20, specular: 0xffffff });
  const suds  = new THREE.MeshPhongMaterial({ color: 0xd8f0ff, shininess: 200, specular: 0xffffff, transparent: true, opacity: 0.55 });
  gpCyl(g, blue, 0.018, 0.018, 0.120, 12, 0, 0.010, 0.080);            // handle
  for (let i = 0; i < 5; i++) gpCyl(g, rubber, 0.019, 0.019, 0.008, 12, 0, 0.010, 0.040 + i * 0.018);
  gpCyl(g, brass, 0.014, 0.014, 0.060, 12, 0, 0.010, -0.010);          // neck
  gpCyl(g, brass, 0.016, 0.016, 0.018, 12, 0, 0.010, -0.044, 0.5);     // swivel
  gpBox(g, brass, 0.190, 0.016, 0.014, 0, 0.010, -0.066);              // channel
  gpBox(g, rubber, 0.196, 0.010, 0.006, 0, -0.002, -0.070);            // the rubber blade
  gpBox(g, brass, 0.010, 0.020, 0.018, -0.094, 0.010, -0.066);         // end clips
  gpBox(g, brass, 0.010, 0.020, 0.018, 0.094, 0.010, -0.066);
  gpBox(g, cloth, 0.180, 0.030, 0.026, 0, 0.038, -0.062);              // scrubber sleeve
  for (let i = 0; i < 9; i++) gpBox(g, cloth, 0.014, 0.010, 0.030, -0.072 + i * 0.018, 0.054, -0.062);
  [[-0.060, -0.020], [0.030, -0.028], [0.074, -0.014]].forEach(([x, y]) => {
    const drip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), suds);
    drip.scale.set(1, 1.4, 1); drip.position.set(x, y, -0.070); g.add(drip);
  });
  gpPlate(g, blue, [
    [0.034,-0.012],[0.064,-0.030],[0.072,-0.128],[0.044,-0.142],[0.016,-0.054],[0.012,-0.016],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.028, 0.006, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, -0.002, -0.080); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildAK47Wood() {
  // 🪵 AK-20 -> classic AK-47. Where the AK20 is stamped steel with black
  // polymer furniture, this is the milled-receiver original: birch handguard
  // and pistol grip, the triangle frame stock, and a plain steel curved
  // magazine instead of the AK20's smoke-tinted polymer one.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const wood = GUN_MATS.wood(), inner = GUN_MATS.inner();
  const magMat = new THREE.MeshPhongMaterial({ color: 0x2a2d31, shininess: 90, specular: 0xa8b0b8 });
  gpBox(g, steel, 0.048, 0.100, 0.320, 0, 0.005, -0.010);              // receiver
  gpBox(g, steel, 0.044, 0.014, 0.310, 0, 0.052, -0.014);              // dust cover
  gpBox(g, blued, 0.030, 0.012, 0.040, 0, 0.070, -0.070);              // rear sight block
  gpBox(g, inner, 0.004, 0.024, 0.062, 0.026, 0.030, -0.036);          // ejection port
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0038, 6, 12, Math.PI * 1.1), steel);
  guard.rotation.set(0, Math.PI / 2, -0.45); guard.position.set(0, -0.078, 0.020); g.add(guard);
  gpBox(g, bright, 0.005, 0.017, 0.006, 0, -0.068, 0.020, 0.22);       // trigger
  // Curved steel magazine, five ribbed segments following the banana.
  let my = -0.056, mz = -0.060, ang = 0.10;
  for (let i = 0; i < 5; i++) {
    gpBox(g, magMat, 0.030, 0.034, 0.048, 0, my, mz, ang);
    gpBox(g, inner, 0.031, 0.004, 0.012, 0, my, mz, ang);
    my -= Math.cos(ang) * 0.028; mz -= Math.sin(ang) * 0.028; ang += 0.085;
  }
  gpBox(g, magMat, 0.032, 0.012, 0.050, 0, my + 0.012, mz - 0.004, ang);
  // Wood pistol grip — the AK's original triangular profile. Same outline
  // AK20's grip settled on, so the same fixes apply: it reaches the receiver
  // and runs far enough past the firing hand to read as a handle.
  gpPlate(g, wood, [
    [0.078,-0.038],[0.114,-0.064],[0.122,-0.150],[0.098,-0.170],[0.068,-0.088],[0.062,-0.044],
  ], 0.038, 0);
  for (let i = 0; i < 6; i++) gpBox(g, inner, 0.040, 0.0035, 0.009, 0, -0.070 - i * 0.017, 0.092 + i * 0.005, 0.35);
  gpBox(g, wood, 0.042, 0.012, 0.040, 0, -0.172, 0.108, 0.30);         // grip cap
  gpBox(g, inner, 0.043, 0.004, 0.014, 0, -0.178, 0.108, 0.30);        // cap seam
  // Wood stock, AK20's fixed profile (this one used to run its own, slightly
  // older points -- close enough to look right alone, off enough that the comb
  // didn't line up with the wrist bridge below).
  gpBox(g, steel, 0.050, 0.072, 0.020, 0, 0.002, 0.150);               // stock hinge
  gpTriStock(g, steel, inner, { z0: 0.152, z1: 0.396, apexY: 0.004, topR: 0.040, botR: -0.060 });   // the triangle frame (it was a thin wooden wedge)
  // Wood handguards, lower and upper.
  gpPlate(g, wood, [
    [-0.336,0.010],[-0.306,0.034],[-0.186,0.034],[-0.164,0.012],[-0.190,-0.008],[-0.320,-0.006],
  ], 0.050, 0);
  gpPlate(g, wood, [
    [-0.332,0.038],[-0.310,0.056],[-0.196,0.056],[-0.176,0.038],
  ], 0.044, 0);
  gpCyl(g, blued, 0.0052, 0.0052, 0.180, 14, 0, 0.046, -0.256);        // gas tube
  gpBox(g, steel, 0.020, 0.030, 0.022, 0, 0.032, -0.418);              // gas block
  gpCyl(g, blued, 0.0064, 0.0064, 0.330, 20, 0, 0.018, -0.396);        // barrel
  gpBox(g, steel, 0.022, 0.040, 0.024, 0, 0.040, -0.505);              // front sight tower
  gpBox(g, bright, 0.026, 0.006, 0.020, 0, 0.074, -0.505);             // sight hood
  const brake = gpCyl(g, steel, 0.0118, 0.0104, 0.046, 18, 0, 0.018, -0.556);
  brake.rotation.x = Math.PI / 2 - 0.13;                               // slant brake
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.585); g.add(flash);
  g._flash = flash; g._kickZ = 0.015; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildBullpupCarbine() {
  // 🔫 Flechette Rifle -> bullpup carbine. Same idea as the AUG skin on the
  // AK20 — magazine behind the trigger so the whole rifle is shorter than
  // its barrel — but a different platform: tan polymer shell, an integrated
  // carry-handle optic instead of the AUG's scope, and a short rail forend.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright(), steel = GUN_MATS.steel();
  const shell = new THREE.MeshPhongMaterial({ color: 0xb8a878, shininess: 30, specular: 0x8a7a58 });
  const dark  = new THREE.MeshPhongMaterial({ color: 0x3a342a, shininess: 22, specular: 0x5a5040 });
  const mag   = new THREE.MeshPhongMaterial({ color: 0x2a2620, shininess: 50, specular: 0x6a6050 });
  gpPlate(g, shell, [
    [0.280,-0.032],[0.280,0.040],[0.110,0.050],[-0.090,0.046],[-0.160,0.028],
    [-0.160,-0.014],[-0.050,-0.028],[0.100,-0.036],
  ], 0.054, 0);
  gpBox(g, dark, 0.056, 0.012, 0.072, 0, 0.006, 0.278, 0.10);          // butt plate
  gpBox(g, dark, 0.058, 0.030, 0.028, 0, 0.004, 0.230);                // sling block
  // Magazine, behind the grip — the bullpup layout.
  gpBox(g, mag, 0.028, 0.140, 0.052, 0, -0.086, 0.140, 0.05);
  gpBox(g, inner, 0.029, 0.006, 0.054, 0, -0.018, 0.140, 0.05);
  gpBox(g, dark, 0.031, 0.014, 0.056, 0, -0.156, 0.144, 0.05);         // floorplate
  gpBox(g, dark, 0.040, 0.026, 0.030, 0.022, -0.012, 0.140);           // magwell throat
  // Carry-handle optic on top, running most of the length.
  gpBox(g, dark, 0.030, 0.030, 0.200, 0, 0.066, 0.010);
  gpCyl(g, steel, 0.016, 0.016, 0.060, 14, 0, 0.086, -0.010);          // scope tube
  gpCyl(g, inner, 0.017, 0.017, 0.006, 14, 0, 0.086, -0.042);          // lens
  gpBox(g, bright, 0.024, 0.006, 0.024, 0, 0.096, 0.040);              // rear sight leaf
  // Grip and full-hoop trigger guard.
  gpPlate(g, dark, [
    [0.058,-0.028],[0.084,-0.050],[0.086,-0.144],[0.056,-0.160],[0.026,-0.090],[0.024,-0.034],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.015, 0.006, 0, -0.060, 0.030, 0.22);       // trigger
  const trGuard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0035, 6, 12, Math.PI * 1.15), dark);
  trGuard.rotation.set(0, Math.PI / 2, -0.4); trGuard.position.set(0, -0.062, 0.028); g.add(trGuard);
  // Short rail forend and vertical grip.
  gpBox(g, dark, 0.046, 0.040, 0.140, 0, 0.006, -0.198);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.048, 0.005, 0.007, 0, 0.026, -0.150 - i * 0.026);
  gpBox(g, dark, 0.018, 0.036, 0.024, 0.026, -0.026, -0.190, 0, 0, 0.3);
  gpCyl(g, steel, 0.0072, 0.0072, 0.150, 16, 0, 0.010, -0.334);        // barrel
  gpCyl(g, steel, 0.010, 0.008, 0.032, 12, 0, 0.010, -0.418);          // flash hider
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.436); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildAKS74U() {
  // 🔫 AK-20 -> AKS-74U "Krinkov". The carbine the AK family shrank into: a stub of a barrel, the
  // bulb-shaped gas expander on its muzzle, a black polymer handguard, a plum magazine and the
  // triangle frame stock sticking out behind.
  const g = new THREE.Group(), M = _milMats();
  gpBox(g, M.park, 0.046, 0.090, 0.270, 0, 0.004, -0.005);              // stamped receiver
  gpBox(g, M.park, 0.043, 0.012, 0.262, 0, 0.049, -0.008);              // dust cover
  gpBox(g, M.dark, 0.005, 0.022, 0.058, 0.0245, 0.028, -0.030);         // ejection port
  gpBox(g, M.steel, 0.026, 0.010, 0.034, 0, 0.060, 0.056);              // rear sight base
  gpBox(g, M.bright, 0.004, 0.012, 0.003, 0, 0.069, 0.060);             // rear sight notch
  _milTrigger(g, M, -0.078, 0.020);
  let my = -0.052, mz = -0.055, ang = 0.10;                            // curved magazine, five ribbed segments
  for (let i = 0; i < 5; i++) {
    gpBox(g, M.plum, 0.031, 0.034, 0.048, 0, my, mz, ang); gpBox(g, M.dark, 0.032, 0.004, 0.012, 0, my, mz, ang);
    my -= Math.cos(ang) * 0.028; mz -= Math.sin(ang) * 0.028; ang += 0.085;
  }
  gpBox(g, M.plum, 0.033, 0.012, 0.050, 0, my + 0.012, mz - 0.004, ang);
  gpContouredPart(g, M.black, [[0.074,-0.038],[0.110,-0.064],[0.118,-0.150],[0.094,-0.170],[0.064,-0.088],[0.058,-0.044]], 0.036, 0, 0.005);
  for (let i = 0; i < 5; i++) gpBox(g, M.dark, 0.038, 0.0035, 0.009, 0, -0.072 - i * 0.017, 0.088 + i * 0.005, 0.35);
  gpBox(g, M.park, 0.044, 0.074, 0.020, 0, 0.002, 0.136);               // stock hinge (inside the back of the receiver)
  gpTriStock(g, M.steel, M.black, { z0: 0.142, z1: 0.396, apexY: 0.006, topR: 0.040, botR: -0.058, r: 0.0044 });   // the AKS-74's triangle frame
  gpBox(g, M.black, 0.044, 0.056, 0.130, 0, 0.012, -0.208);             // handguard
  for (let i = 0; i < 4; i++) gpBox(g, M.dark, 0.0455, 0.050, 0.003, 0, 0.012, -0.172 - i * 0.022); // its grooves
  gpBox(g, M.steel, 0.020, 0.040, 0.024, 0, 0.040, -0.284);             // front sight block
  gpBox(g, M.bright, 0.003, 0.014, 0.003, 0, 0.064, -0.284);            // front sight post
  gpCyl(g, M.park, 0.0066, 0.0066, 0.060, 18, 0, 0.018, -0.300);        // the stub of barrel
  gpOpenMuzzle(g, 0.0165, 0.0072, 0.064, 0, 0.018, -0.352, M.steel, M.dark, true);   // the expander
  _milPlaque(g, 'AKS-74U', 'CAL 5.45x39  /  1986', 0.100, 0.026, 0.0233, 0.014, -0.012);
  const handle = gpBox(g, M.steel, 0.012, 0.014, 0.026, 0.028, 0.034, 0.010);   // charging handle
  _milRecoil(g, handle, 0.045);
  return _milFinish(g, 0.018, -0.392, 0.016);
}

function buildHK416() {
  // 🔫 Arena AR -> HK416. Flat dark earth, the round free-float handguard with a rail at every
  // quarter, steel magazine, the PEQ laser box on the side rail and a holographic sight.
  const g = new THREE.Group(), M = _milMats();
  gpBox(g, M.fde, 0.044, 0.056, 0.210, 0, 0.012, -0.015);               // upper receiver
  gpBox(g, M.steel, 0.036, 0.007, 0.250, 0, 0.0435, -0.030);            // flat-top rail
  for (let i = 0; i < 11; i++) gpBox(g, M.dark, 0.038, 0.0065, 0.004, 0, 0.0435, 0.085 - i * 0.022);
  gpBox(g, M.dark, 0.005, 0.020, 0.052, 0.0225, 0.018, -0.010);         // ejection port
  gpBox(g, M.fde, 0.042, 0.046, 0.150, 0, -0.030, 0.000);               // lower receiver
  gpBox(g, M.bright, 0.030, 0.006, 0.020, 0, -0.050, -0.006);           // mag catch
  gpBox(g, M.park, 0.030, 0.180, 0.050, 0, -0.140, -0.006, 0.04);       // steel magazine
  for (let i = 0; i < 6; i++) gpBox(g, M.dark, 0.0305, 0.004, 0.0505, 0, -0.080 - i * 0.026, -0.004 + i * 0.0015, 0.04);
  gpContouredPart(g, M.fde, [[0.080,-0.036],[0.112,-0.058],[0.120,-0.148],[0.094,-0.166],[0.066,-0.088],[0.062,-0.042]], 0.038, 0, 0.005);
  _milTrigger(g, M, -0.058, 0.014);
  gpCyl(g, M.fde, 0.031, 0.031, 0.230, 24, 0, 0.012, -0.255);           // the round handguard
  for (const [rx, ry, w, h] of [[0, 0.045, 0.016, 0.006], [0, -0.021, 0.016, 0.006], [0.033, 0.012, 0.006, 0.016], [-0.033, 0.012, 0.006, 0.016]])
    gpBox(g, M.steel, w, h, 0.230, rx, ry, -0.255);                     // a rail at 12, 6, 3 and 9
  for (let i = 0; i < 9; i++) gpBox(g, M.dark, 0.017, 0.0065, 0.004, 0, 0.0455, -0.160 - i * 0.022);
  for (let i = 0; i < 7; i++) gpBox(g, M.dark, 0.064, 0.012, 0.010, 0, 0.012, -0.175 - i * 0.030);  // slots through the handguard sides
  gpCyl(g, M.park, 0.0072, 0.0072, 0.100, 16, 0, 0.012, -0.420);
  gpOpenMuzzle(g, 0.0100, 0.0060, 0.045, 0, 0.012, -0.490, M.park, M.dark, true);
  gpCyl(g, M.fde, 0.020, 0.020, 0.120, 14, 0, 0.012, 0.150);            // buffer tube
  gpContouredPart(g, M.fde, [[0.100,0.030],[0.250,0.036],[0.256,-0.046],[0.110,-0.030]], 0.040, 0, 0.006);
  gpBox(g, M.black, 0.044, 0.066, 0.010, 0, -0.004, 0.260);             // butt pad
  // holographic sight: a hooded frame round a glass window
  gpBox(g, M.black, 0.034, 0.008, 0.062, 0, 0.0505, 0.030);
  for (const s of [-1, 1]) gpBox(g, M.black, 0.004, 0.036, 0.062, s * 0.015, 0.072, 0.030);
  gpBox(g, M.black, 0.034, 0.006, 0.066, 0, 0.093, 0.030);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.026, 0.028), new THREE.MeshStandardMaterial({ color: 0x5299ac, metalness: .3, roughness: .12, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.set(0, 0.072, 0.0); g.add(glass);
  // laser box on the right rail
  gpBox(g, M.black, 0.024, 0.026, 0.076, 0.046, 0.012, -0.300);
  gpCyl(g, M.bright, 0.0058, 0.0058, 0.006, 20, 0.046, 0.016, -0.341);
  gpCyl(g, new THREE.MeshBasicMaterial({ color: 0xff334c }), 0.0030, 0.0030, 0.002, 16, 0.046, 0.016, -0.345);
  _milPlaque(g, 'HK416', 'CAL 5.56x45 NATO  /  D10RS', 0.100, 0.026, 0.0223, 0.012, -0.005);
  const handle = gpBox(g, M.black, 0.012, 0.018, 0.030, 0.030, 0.030, 0.048);    // charging handle
  _milRecoil(g, handle, 0.040);
  return _milFinish(g, 0.012, -0.518, 0.013);
}

function buildFAL() {
  // 🔫 M1 Garand -> FN FAL "the right arm of the free world". Slab-sided steel receiver, rear aperture
  // sight, vented wood handguard over the gas piston, the front sight in its ears and a three-slot
  // flash hider; walnut stock to the butt.
  const g = new THREE.Group(), M = _milMats();
  gpBox(g, M.park, 0.040, 0.074, 0.230, 0, 0.012, -0.020);              // slab receiver
  gpBox(g, M.steel, 0.034, 0.012, 0.222, 0, 0.055, -0.020);             // top cover
  gpBox(g, M.dark, 0.005, 0.022, 0.060, 0.0205, 0.030, -0.040);         // ejection port
  gpBox(g, M.park, 0.020, 0.022, 0.022, 0, 0.070, 0.082);               // rear sight base
  const peep = new THREE.Mesh(new THREE.TorusGeometry(0.0062, 0.0017, 8, 18), M.bright); peep.position.set(0, 0.086, 0.086); g.add(peep);
  gpBox(g, M.park, 0.030, 0.150, 0.056, 0, -0.100, -0.010, 0.10);       // 20-round magazine
  for (let i = 0; i < 5; i++) gpBox(g, M.dark, 0.0305, 0.004, 0.0565, 0, -0.050 - i * 0.026, -0.010 + i * 0.002, 0.10);
  _milTrigger(g, M, -0.062, 0.030);
  gpContouredPart(g, M.wood, [[0.082,-0.030],[0.116,-0.052],[0.124,-0.140],[0.098,-0.160],[0.070,-0.086],[0.066,-0.038]], 0.036, 0, 0.005);   // pistol grip
  gpContouredPart(g, M.wood, [[0.100,-0.040],[0.100,0.044],[0.190,0.030],[0.330,0.024],[0.430,0.004],[0.430,-0.054],[0.200,-0.054]], 0.044, 0, 0.006);   // walnut stock
  gpBox(g, M.dark, 0.047, 0.062, 0.010, 0, -0.022, 0.438);              // butt plate
  gpBox(g, M.wood, 0.046, 0.050, 0.190, 0, 0.010, -0.235);              // handguard
  for (let i = 0; i < 7; i++) gpBox(g, M.dark, 0.0475, 0.012, 0.012, 0, 0.018, -0.160 - i * 0.025);  // its vents
  gpCyl(g, M.park, 0.0055, 0.0055, 0.200, 14, 0, 0.046, -0.350);        // gas piston
  gpBox(g, M.park, 0.020, 0.026, 0.030, 0, 0.044, -0.440);              // gas block
  gpCyl(g, M.park, 0.0074, 0.0074, 0.200, 18, 0, 0.014, -0.440);
  gpBox(g, M.park, 0.020, 0.030, 0.012, 0, 0.040, -0.520);              // front sight base
  for (const s of [-1, 1]) gpBox(g, M.park, 0.004, 0.026, 0.012, s * 0.008, 0.062, -0.520);   // the ears
  gpBox(g, M.bright, 0.003, 0.012, 0.003, 0, 0.070, -0.520);            // the post
  gpOpenMuzzle(g, 0.0108, 0.0068, 0.062, 0, 0.014, -0.560, M.park, M.dark, true);
  _milPlaque(g, 'FN FAL', 'CAL 7.62x51 NATO  /  BELGIUM', 0.110, 0.028, 0.0203, 0.012, -0.025);
  const handle = gpBox(g, M.steel, 0.012, 0.016, 0.034, -0.026, 0.040, 0.000);   // the FAL cocks on the left
  _milRecoil(g, handle, 0.050);
  return _milFinish(g, 0.014, -0.596, 0.016);
}

function buildM24() {
  // 🔫 SR-X -> M24 SWS. The U.S. Army's bolt-action: olive polymer stock with a pistol grip, the round
  // parkerized action with its bolt handle out to the right, a heavy barrel with no brake, a 10x scope on
  // two rings and the bipod folded under the forend.
  const g = new THREE.Group(), M = _milMats();
  gpContouredPart(g, M.od, [[-0.300,-0.040],[-0.300,0.002],[0.070,0.010],[0.070,-0.044]], 0.040, 0, 0.005);                      // forend
  gpContouredPart(g, M.od, [[0.060,-0.030],[0.130,-0.040],[0.140,-0.140],[0.110,-0.165],[0.078,-0.100],[0.060,-0.045]], 0.038, 0, 0.005);   // grip
  gpContouredPart(g, M.od, [[0.120,0.002],[0.200,0.026],[0.330,0.038],[0.420,0.044],[0.428,-0.048],[0.330,-0.046],[0.250,-0.052],[0.130,-0.036]], 0.042, 0, 0.006);   // buttstock
  gpBox(g, M.black, 0.044, 0.096, 0.012, 0, -0.002, 0.434);             // recoil pad
  gpCyl(g, M.park, 0.0200, 0.0200, 0.200, 22, 0, 0.016, -0.040);        // the action
  gpBox(g, M.dark, 0.006, 0.014, 0.060, 0.0185, 0.022, -0.080);         // ejection port
  gpCyl(g, M.park, 0.0042, 0.0042, 0.052, 10, 0.040, 0.024, 0.052, 0, Math.PI / 2);   // bolt handle
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 14, 10), M.black); knob.position.set(0.068, 0.024, 0.052); g.add(knob);
  gpCyl(g, M.park, 0.0105, 0.0095, 0.390, 24, 0, 0.016, -0.320);        // heavy barrel
  gpOpenMuzzle(g, 0.0125, 0.0075, 0.040, 0, 0.016, -0.530, M.park, M.dark, false);
  gpBox(g, M.black, 0.030, 0.014, 0.016, 0, 0.044, 0.044);              // scope rings
  gpBox(g, M.black, 0.030, 0.014, 0.016, 0, 0.044, -0.112);
  gpOptic(g, 0, 0.078, -0.034, 0.220, 0.0200, 0.050);
  gpBox(g, M.black, 0.030, 0.012, 0.060, 0, -0.052, 0.000);             // floorplate
  _milTrigger(g, M, -0.034, 0.024);
  for (const s of [-1, 1]) gpCyl(g, M.park, 0.0030, 0.0030, 0.140, 8, s * 0.018, -0.052, -0.230);   // bipod legs, folded
  gpBox(g, M.park, 0.050, 0.010, 0.030, 0, -0.046, -0.285);
  _milPlaque(g, 'M24 SWS', 'CAL 7.62x51 NATO  /  REMINGTON 700', 0.110, 0.026, 0.0203, 0.018, -0.040);
  return _milFinish(g, 0.016, -0.562, 0.014);
}

function buildMP5() {
  // 🔫 Vector SMG -> MP5. Round roller-delayed receiver tube, ribbed
  // polymer handguard, a curved magazine and the drum rear sight the MP5
  // is instantly recognisable by.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const poly = new THREE.MeshPhongMaterial({ color: 0x2a2d31, shininess: 46, specular: 0x6a7078 });
  const mag  = new THREE.MeshPhongMaterial({ color: 0x35383e, shininess: 70, specular: 0x9aa2ac });
  gpCyl(g, steel, 0.026, 0.026, 0.260, 16, 0, 0.010, -0.020);          // receiver tube
  gpBox(g, inner, 0.014, 0.030, 0.070, 0.024, 0.014, -0.040);          // ejection port
  gpBox(g, poly, 0.030, 0.014, 0.020, 0.020, 0.038, 0.010, 0, 0, 0.3); // cocking handle
  // Rear drum sight — the MP5's signature diopter.
  gpCyl(g, steel, 0.014, 0.014, 0.014, 12, 0, 0.046, 0.096);
  gpBox(g, inner, 0.004, 0.004, 0.016, 0, 0.046, 0.090);
  gpBox(g, steel, 0.020, 0.024, 0.020, 0, 0.032, -0.160);              // front sight post block
  gpBox(g, bright, 0.0035, 0.020, 0.0035, 0, 0.046, -0.160);
  // Curved magazine, slight banana.
  let my = -0.050, mz = -0.030, ang = 0.06;
  for (let i = 0; i < 4; i++) {
    gpBox(g, mag, 0.024, 0.036, 0.044, 0, my, mz, ang);
    my -= Math.cos(ang) * 0.030; mz -= Math.sin(ang) * 0.030; ang += 0.05;
  }
  gpBox(g, mag, 0.026, 0.012, 0.046, 0, my + 0.010, mz - 0.004, ang);  // floorplate
  // Ribbed polymer handguard/foregrip.
  gpBox(g, poly, 0.044, 0.044, 0.130, 0, 0.008, -0.220);
  for (let i = 0; i < 6; i++) gpCyl(g, inner, 0.023, 0.023, 0.006, 16, 0, 0.008, -0.170 - i * 0.020);
  // Pistol grip.
  gpPlate(g, poly, [
    [0.072,-0.032],[0.100,-0.054],[0.104,-0.140],[0.082,-0.158],[0.056,-0.080],[0.052,-0.036],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.015, 0.006, 0, -0.054, 0.010, 0.22);       // trigger
  // Fixed stock, slim profile.
  gpBox(g, poly, 0.040, 0.040, 0.012, 0, 0.012, 0.190);
  gpBox(g, poly, 0.020, 0.038, 0.140, 0, 0.012, 0.130);
  gpBox(g, inner, 0.042, 0.036, 0.008, 0, 0.012, 0.196);               // butt plate
  gpCyl(g, steel, 0.007, 0.007, 0.150, 14, 0, 0.010, -0.300);          // barrel shroud
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.372); g.add(flash);
  g._flash = flash; g._kickZ = 0.011; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildM249() {
  // 🔫 RPD -> M249 SAW. Long black receiver, folding bipod, top carry handle,
  // a hinged feed tray cover and a 200-round ammo box hanging under the
  // gun — belt-fed, not magazine-fed, even though nothing about the reload
  // actually changes.
  const g = new THREE.Group();
  const poly = GUN_MATS.polymer(), steel = GUN_MATS.steel(), inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const olive = new THREE.MeshPhongMaterial({ color: 0x3a3f30, shininess: 30, specular: 0x606850 });
  gpBox(g, poly, 0.056, 0.070, 0.290, 0, 0.010, -0.020);                // receiver
  gpBox(g, steel, 0.046, 0.010, 0.260, 0, 0.048, -0.020);               // top cover
  gpBox(g, inner, 0.048, 0.006, 0.060, 0, 0.054, -0.130);               // feed cover hinge seam
  gpBox(g, steel, 0.006, 0.036, 0.070, 0.032, 0.070, -0.070);           // carry handle post
  gpBox(g, steel, 0.050, 0.006, 0.006, 0, 0.104, -0.070);               // carry handle bar
  gpBox(g, steel, 0.006, 0.036, 0.070, -0.032, 0.070, -0.070);
  // Ammo box, hanging under the receiver.
  gpBox(g, olive, 0.070, 0.060, 0.080, 0, -0.056, -0.070);
  gpBox(g, inner, 0.072, 0.004, 0.010, 0, -0.028, -0.070);              // box lid seam
  gpBox(g, bright, 0.010, 0.014, 0.010, -0.034, -0.030, -0.030, 0, 0, 0.3); // latch
  // Barrel + perforated heat shield.
  gpCyl(g, steel, 0.020, 0.020, 0.230, 16, 0, 0.010, -0.320);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
    const a = (j / 3) * Math.PI * 2;
    gpCyl(g, inner, 0.0035, 0.0035, 0.006, 6, Math.cos(a) * 0.014, 0.010 + Math.sin(a) * 0.014, -0.230 - i * 0.038);
  }
  gpCyl(g, bright, 0.024, 0.020, 0.030, 12, 0, 0.010, -0.440);          // flash hider
  // Folding bipod, legs splayed forward.
  [-1, 1].forEach(sd => gpBox(g, steel, 0.008, 0.008, 0.130, sd * 0.030, -0.040, -0.360, 0.5 * sd));
  gpBox(g, steel, 0.020, 0.016, 0.020, 0, 0.006, -0.360);               // bipod swivel
  // Pistol grip and fixed shoulder stock.
  gpPlate(g, poly, [
    [0.076,-0.012],[0.108,-0.058],[0.114,-0.146],[0.090,-0.164],[0.064,-0.084],[0.058,-0.016],
  ], 0.038, 0);
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.058, 0.010, 0.22);        // trigger
  gpBox(g, poly, 0.044, 0.056, 0.180, 0, 0.010, 0.190);                 // shoulder stock
  gpBox(g, inner, 0.046, 0.052, 0.008, 0, 0.010, 0.276);                // butt plate
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.455); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildWinchester94() {
  // 🔫 Lever Rifle -> Winchester 94. Full wood stock, tube magazine under the
  // barrel, exposed hammer, blued receiver and the loop lever the gun is
  // named for. The opposite of the fishing-rod skin sitting next to it in
  // the picker.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const wood = GUN_MATS.wood(), inner = GUN_MATS.inner();
  gpBox(g, blued, 0.036, 0.052, 0.150, 0, 0.010, -0.020);               // receiver
  gpBox(g, inner, 0.010, 0.026, 0.030, 0.020, 0.012, -0.020);           // ejection port
  gpBox(g, bright, 0.010, 0.030, 0.006, 0, 0.040, -0.010, 0, 0, 0.15);  // hammer spur
  const lever = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.0055, 6, 14, Math.PI * 1.5), steel);
  lever.rotation.set(0, Math.PI / 2, -0.2); lever.position.set(0, -0.078, -0.010); g.add(lever);
  // Tube magazine, running the length of the barrel.
  gpCyl(g, steel, 0.0095, 0.0095, 0.360, 14, 0, -0.022, -0.220);
  gpCyl(g, bright, 0.011, 0.011, 0.014, 12, 0, -0.022, -0.398);         // magazine cap
  gpCyl(g, blued, 0.0075, 0.0075, 0.330, 16, 0, 0.010, -0.220);         // barrel
  gpBox(g, bright, 0.004, 0.014, 0.004, 0, 0.018, -0.380);              // front sight blade
  gpBox(g, blued, 0.010, 0.006, 0.014, 0, 0.020, -0.170);               // rear sight
  // Wood forend and full-length wood stock.
  gpPlate(g, wood, [
    [-0.100,0.016],[-0.078,0.024],[0.010,0.024],[0.026,0.010],[0.010,-0.006],[-0.086,-0.006],
  ], 0.034, 0);
  gpPlate(g, wood, [
    [0.030,-0.040],[0.038,0.030],[0.150,0.038],[0.320,0.026],[0.394,-0.008],[0.386,-0.034],[0.150,-0.052],[0.046,-0.056],
  ], 0.044, 0);
  gpBox(g, inner, 0.046, 0.050, 0.008, 0, -0.006, 0.396, 0.10);         // butt plate
  gpBox(g, bright, 0.020, 0.005, 0.004, 0, -0.040, 0.220);              // sling stud
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.390); g.add(flash);
  g._flash = flash; g._kickZ = 0.020; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildM9Beretta() {
  // 🔫 Pistol -> M9 Beretta. Open-top slide showing the barrel underneath —
  // the detail that makes a Beretta unmistakable — plus the decocker lever
  // and the wide, thin frame the M9 is known for.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), inner = GUN_MATS.inner(), bright = GUN_MATS.bright(), poly = GUN_MATS.polymer();
  gpBox(g, poly, 0.026, 0.058, 0.130, 0, 0.006, -0.006);                // frame
  gpBox(g, steel, 0.030, 0.026, 0.150, 0, 0.036, -0.008);               // slide
  gpBox(g, inner, 0.032, 0.012, 0.120, 0, 0.040, -0.008);               // open-top cut
  gpCyl(g, bright, 0.006, 0.006, 0.130, 14, 0, 0.026, -0.006);          // barrel, visible through the cut
  gpBox(g, bright, 0.008, 0.008, 0.008, 0, 0.050, 0.052, 0, 0, 0.3);    // decocker lever
  gpBox(g, inner, 0.006, 0.016, 0.026, 0.017, 0.038, 0.026);            // ejection port
  gpBox(g, bright, 0.003, 0.008, 0.003, 0, 0.048, -0.066);              // front sight
  gpBox(g, bright, 0.009, 0.007, 0.005, 0, 0.048, 0.044);               // rear sight
  gpPlate(g, poly, [
    [0.048,-0.020],[0.048,-0.108],[0.026,-0.122],[-0.006,-0.110],[-0.006,-0.018],
  ], 0.028, -0.010);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.030, 0.0035, 0.009, -0.010, -0.030 - i * 0.016, 0.008, 0, 0, 0.15);
  gpBox(g, bright, 0.005, 0.012, 0.005, 0, -0.018, -0.014, 0.22);       // trigger
  gpBox(g, steel, 0.022, 0.024, 0.006, 0, -0.128, -0.002);              // mag floorplate
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.026, -0.082); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

// Re-colour a finished gun in three materials by how light each part was (dark / mid / light). The flash and any fx are left alone.
function _reskinByLum(g, mats) {
  g.traverse(m => {
    if (!m.isMesh || m === g._flash || m.userData.eqFx) return;
    const mt = m.material; if (!mt || mt.transparent) return;
    const c = mt.color, l = c ? c.r * 0.3 + c.g * 0.59 + c.b * 0.11 : 0.3;
    m.material = l > 0.5 ? mats[2] : l > 0.22 ? mats[1] : mats[0];
  });
}

function buildBlackHoleCannon() {
  // 🕳️ RPG -> Black Hole Cannon. A gloss-black tube with a black hole sitting where the warhead goes: a dead-black sphere, a bright thin lensing ring, a
  // tilted accretion disk that swirls from white-hot to violet, and dust spiralling in. Firing makes it flare. Reloading, a small bright star is pulled in
  // from the dark ahead of it and swallowed, and the disk spins up and flares when it goes. The rocket it fires is a black hole too.
  const g = new THREE.Group();
  const black = new THREE.MeshPhongMaterial({ color: 0x040406, shininess: 900, specular: 0xffffff, emissive: 0x05050f });
  const inner = GUN_MATS.inner();
  const violet = new THREE.MeshBasicMaterial({ color: 0xa77bff }), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  gpCyl(g, black, 0.034, 0.034, 0.380, 20, 0, 0.030, 0.020);
  gpCyl(g, black, 0.041, 0.041, 0.060, 20, 0, 0.030, 0.150);
  gpCyl(g, black, 0.034, 0.052, 0.060, 20, 0, 0.030, 0.240);
  for (const z of [-0.140, -0.100, 0.100, 0.190]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0365, 0.0014, 6, 28), violet); r.position.set(0, 0.030, z); r.userData.noSmooth = true; g.add(r); }
  gpBox(g, black, 0.024, 0.030, 0.080, 0, 0.074, 0.020);
  gpBox(g, violet, 0.004, 0.018, 0.004, 0, 0.098, -0.010);
  gpPlate(g, inner, [[0.030, -0.004], [0.060, -0.020], [0.068, -0.120], [0.040, -0.134], [0.012, -0.042], [0.008, -0.006]], 0.034, 0);
  gpPlate(g, inner, [[-0.090, -0.004], [-0.066, -0.006], [-0.062, -0.090], [-0.086, -0.096]], 0.030, 0);
  gpBox(g, white, 0.006, 0.014, 0.006, 0, -0.016, 0.004, 0.22);
  // the hole
  const hole = new THREE.Group(); hole.position.set(0, 0.030, -0.215); hole.userData.eqFx = true; g.add(hole);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.040, 20, 14), new THREE.MeshBasicMaterial({ color: 0x000000 })); core.scale.set(1, 1, 0.55); hole.add(core);
  const lens = new THREE.Mesh(new THREE.TorusGeometry(0.0435, 0.0022, 8, 40), white); hole.add(lens);
  const diskGeo = new THREE.RingGeometry(0.048, 0.108, 56, 1), dp = diskGeo.attributes.position, dc = new Float32Array(dp.count * 3);
  for (let i = 0; i < dp.count; i++) {                                      // white-hot at the inside, orange, then violet; bright and dim arms spiralling round
    const x = dp.getX(i), y = dp.getY(i), r = Math.hypot(x, y), th = Math.atan2(y, x), k = (r - 0.048) / 0.060, arm = 0.5 + 0.5 * Math.cos(2 * th + k * 9);
    const a = [1, 0.95, 0.8], b = [1, 0.5, 0.15], c = [0.38, 0.2, 0.95], w = k < 0.4 ? k / 0.4 : (k - 0.4) / 0.6, p = k < 0.4 ? a : b, q = k < 0.4 ? b : c;
    const lum = (0.35 + 0.65 * arm) * (1 - 0.35 * k);
    for (let j = 0; j < 3; j++) dc[i * 3 + j] = (p[j] + (q[j] - p[j]) * w) * lum;
  }
  diskGeo.setAttribute('color', new THREE.BufferAttribute(dc, 3));
  const disk = new THREE.Mesh(diskGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  disk.rotation.x = 0.38; hole.add(disk);
  const dust = [];
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.0026, 0.0026, 0.0026), i % 3 ? white : violet); hole.add(m);
    dust.push({ m, r: 0.05 + Math.random() * 0.06, th: Math.random() * 6.28, sp: 1.2 + Math.random() * 1.6 });
  }
  const star = new THREE.Group(); star.userData.eqFx = true; star.visible = false; g.add(star);
  star.add(new THREE.Mesh(new THREE.SphereGeometry(0.0075, 10, 8), white));
  star.add(new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), new THREE.MeshBasicMaterial({ color: 0xc8b0ff, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })));
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.030, -0.30); _hackFlash(flash, 0xd8c8ff); g.add(flash);
  let pulse = 0, was = false, swallowed = false, spin = 1;
  const SRC = new THREE.Vector3(0.17, 0.20, -0.52), DST = new THREE.Vector3(0, 0.030, -0.215), tmp = new THREE.Vector3();
  g._tick = (dt, now, assembling) => {
    hole.visible = !assembling; if (assembling) { star.visible = false; return; }
    const fired = !!(g._flash && g._flash.visible); if (fired && !was) pulse = 1; was = fired;
    pulse *= Math.exp(-dt * 5);
    const u = _gunReload(g), reloading = u >= 0 && u < 1;
    let want = 1, flare = 0;
    star.visible = false;
    if (reloading) {
      want = 3.5;
      if (u > 0.12 && u < 0.78) {                                               // the star comes in, curling, and shrinks as it falls
        const k = (u - 0.12) / 0.66, e = k * k, ang = k * 9;
        tmp.copy(SRC).lerp(DST, e); tmp.x += Math.cos(ang) * 0.05 * (1 - e); tmp.y += Math.sin(ang) * 0.05 * (1 - e);
        star.position.copy(tmp); star.scale.setScalar(1 - 0.75 * e); star.visible = true; swallowed = false;
      } else if (u >= 0.78 && !swallowed) { swallowed = true; pulse = 1.6; try { playEquipSound('singularity'); } catch (e) {} }
      if (u >= 0.78) flare = Math.max(0, 1 - (u - 0.78) / 0.2);
    } else swallowed = false;
    spin += (want - spin) * Math.min(1, dt * 4);
    disk.rotation.z += dt * (0.9 * spin + pulse * 3);
    hole.scale.setScalar(1 + 0.22 * pulse + 0.18 * flare);
    disk.material.opacity = Math.min(1, 0.85 + 0.15 * Math.sin(now * 3) + flare * 0.3);
    for (const d of dust) {
      d.th += dt * d.sp * spin * (0.11 / d.r) * 4; d.r -= dt * 0.012 * spin;
      if (d.r < 0.046) { d.r = 0.11; d.th = Math.random() * 6.28; }
      d.m.position.set(Math.cos(d.th) * d.r, Math.sin(d.th) * d.r * Math.cos(0.38), Math.sin(d.th) * d.r * Math.sin(0.38));
    }
  };
  g._calm = () => { pulse = 0; swallowed = false; };
  g._flash = flash; g._kickZ = 0.020; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildAbsoluteZero() {
  // ❄️ SR-X -> Absolute Zero. The sniper rifle at the bottom of the thermometer: every part gone to polished ice, the barrel frosted over and hung with
  // icicles, crystals growing off the scope, and snowflakes drifting off it all the time. Firing and reloading shake a flurry loose.
  const g = buildSRX();
  const oldTick = g._tick;
  const ice = (c, e, s) => new THREE.MeshPhongMaterial({ color: c, shininess: 700, specular: 0xffffff, emissive: e, flatShading: false });
  _reskinByLum(g, [ice(0x1d4a78, 0x061a30), ice(0x7fc6ea, 0x103a5a), ice(0xeaf8ff, 0x2a5a78)]);
  const frostM = new THREE.MeshPhongMaterial({ color: 0xe4f8ff, shininess: 900, specular: 0xffffff, transparent: true, opacity: 0.62, emissive: 0x2a6a8a, emissiveIntensity: 0.5 });
  const crys = new THREE.MeshPhongMaterial({ color: 0xbff0ff, shininess: 900, specular: 0xffffff, transparent: true, opacity: 0.85, emissive: 0x3aa0d0, emissiveIntensity: 0.6 });
  const crust = new THREE.Mesh(new THREE.CylinderGeometry(0.0108, 0.0108, 0.360, 16), frostM); crust.rotation.x = Math.PI / 2; crust.position.set(0, 0.016, -0.290); g.add(crust);
  for (let i = 0; i < 7; i++) {                                                                // icicles hanging off the barrel
    const h = 0.014 + (i % 3) * 0.007, c = new THREE.Mesh(new THREE.ConeGeometry(0.0036, h, 5), crys); c.rotation.x = Math.PI;
    c.position.set((i % 2 ? 1 : -1) * 0.002, 0.016 - 0.010 - h / 2, -0.150 - i * 0.050); g.add(c);
  }
  for (let i = 0; i < 4; i++) {                                                                // crystals pushing up off the scope
    const h = 0.016 + (i % 2) * 0.008, c = new THREE.Mesh(new THREE.ConeGeometry(0.0042, h, 5), crys);
    c.position.set((i - 1.5) * 0.007, 0.100 + h / 2 - 0.004, -0.010 - i * 0.034); c.rotation.z = (i - 1.5) * 0.16; g.add(c);
  }
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.0034, 0.022, 5), crys); c.rotation.set(-Math.PI / 2, 0, (i - 1) * 0.5); c.position.set((i - 1) * 0.005, 0.016 + (i - 1) * 0.002, -0.508); g.add(c); }   // a spray off the muzzle
  const fx = new THREE.Group(); fx.userData.eqFx = true; g.add(fx);
  const flakeM = new THREE.MeshBasicMaterial({ color: 0xeaf8ff, transparent: true, depthWrite: false });
  const flakes = [];
  for (let i = 0; i < 22; i++) {
    const f = new THREE.Group();
    for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.0105, 0.0011, 0.0011), flakeM); b.rotation.z = k * Math.PI / 3; f.add(b); }
    f.visible = false; fx.add(f); flakes.push({ f, age: 9, life: 1, v: new THREE.Vector3(), ph: Math.random() * 6.28 });
  }
  const SPAWN = [[0, 0.016, -0.50], [0, 0.010, -0.30], [0, 0.076, -0.115], [0, 0.060, -0.030]];
  let was = false, acc = 0;
  const emit = (burst) => {
    const q = flakes.find(x => x.age >= x.life); if (!q) return;
    const s = SPAWN[burst ? 0 : Math.floor(Math.random() * SPAWN.length)];
    q.f.position.set(s[0] + (Math.random() - 0.5) * 0.02, s[1] + (Math.random() - 0.5) * 0.01, s[2] + (Math.random() - 0.5) * 0.04);
    q.age = 0; q.life = 1.2 + Math.random() * 1.4; q.f.visible = true;
    q.v.set((Math.random() - 0.5) * 0.02, -0.014 - Math.random() * 0.02, 0.006 + Math.random() * 0.012);
    if (burst) q.v.set((Math.random() - 0.5) * 0.14, (Math.random() - 0.2) * 0.07, -0.05 - Math.random() * 0.12);
    q.f.rotation.z = Math.random() * 6.28; q.f.scale.setScalar(0.8 + Math.random() * 0.9);
  };
  g._tick = (dt, now, assembling) => {
    if (oldTick) oldTick(dt, now, assembling);
    fx.visible = !assembling; if (assembling) return;
    const fired = !!(g._flash && g._flash.visible); if (fired && !was) for (let i = 0; i < 6; i++) emit(true); was = fired;
    const u = _gunReload(g), reloading = u >= 0 && u < 1;
    acc += dt * (reloading ? 22 : 6); while (acc >= 1) { acc -= 1; emit(false); }
    for (const q of flakes) {
      if (q.age >= q.life) { q.f.visible = false; continue; }
      q.age += dt; const k = q.age / q.life;
      q.f.position.x += (q.v.x + Math.sin(now * 2 + q.ph) * 0.012) * dt; q.f.position.y += q.v.y * dt; q.f.position.z += q.v.z * dt;
      q.f.rotation.z += dt * 1.2; flakeM.opacity = 1;
      q.f.scale.setScalar((0.8 + 0.5 * Math.sin(Math.PI * Math.min(1, k * 1.2))) * (q.f.scale.x > 0 ? 1 : 1));
    }
  };
  if (g._flash) _hackFlash(g._flash, 0xbff0ff);
  return g;
}

function buildTectonic() {
  // 🌋 SG-8 -> Tectonic. A pump shotgun cut from dark rock, with magma showing through the cracks. The cracks glow hotter every shot you fire and cool
  // when you stop; run it hot and embers lift off it. A few loose slabs of stone hang in the air round the muzzle.
  const g = buildSG8();
  const oldTick = g._tick;
  const rock = (c, s) => new THREE.MeshPhongMaterial({ color: c, shininess: 14, specular: 0x2a2622, flatShading: true });
  _reskinByLum(g, [rock(0x34302d), rock(0x4d4640), rock(0x6d645a)]);
  const crackM = new THREE.MeshBasicMaterial({ color: 0xc41408, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const meshes = []; g.traverse(m => { if (m.isMesh && m !== g._flash && m.geometry && m.geometry.type === 'BoxGeometry') meshes.push(m); });
  const spots = [];
  g.updateMatrixWorld(true);
  const off = g.position.clone();
  for (let n = 0; n < 30 && meshes.length; n++) {
    const m = meshes[Math.floor(Math.random() * meshes.length)], bb = new THREE.Box3().setFromObject(m); bb.min.sub(off); bb.max.sub(off);
    const sz = bb.getSize(new THREE.Vector3()); if (sz.z < 0.03) continue;
    const top = Math.random() < 0.5, sx = Math.random() < 0.5 ? 1 : -1;
    let x = top ? bb.min.x + Math.random() * sz.x : (sx > 0 ? bb.max.x + 0.0008 : bb.min.x - 0.0008);
    let y = top ? bb.max.y + 0.0008 : bb.min.y + Math.random() * sz.y, z = bb.min.z + Math.random() * sz.z;
    for (let s = 0; s < 3; s++) {                                                                 // a zigzag of three short segments
      const len = 0.012 + Math.random() * 0.018, ang = (Math.random() - 0.5) * 1.6;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(top ? 0.0017 : 0.0012, top ? 0.0012 : 0.0017, len), crackM);
      seg.position.set(x, y, z - len / 2); if (top) seg.rotation.y = ang; else seg.rotation.x = ang;
      g.add(seg); z -= len * 0.9; if (top) x += Math.sin(ang) * len * 0.5; else y += Math.sin(ang) * len * 0.5;
      if (s === 0) spots.push(seg.position.clone());
      if (z < bb.min.z - 0.01) break;
    }
  }
  const fx = new THREE.Group(); fx.userData.eqFx = true; g.add(fx);
  const slabs = [0, 1, 2, 3].map(i => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.0085 + (i % 2) * 0.003, 0), rock(0x4d4640)); m.userData.ph = i * 1.57; fx.add(m); return m; });
  const embers = [];
  for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.0025, 0.0025, 0.0025), new THREE.MeshBasicMaterial({ color: 0xff3a14, transparent: true, depthWrite: false })); m.visible = false; fx.add(m); embers.push({ m, age: 9, life: 1 }); }
  let heat = 0, was = false, acc = 0;
  const cold = new THREE.Color(0x8a0a02), hot = new THREE.Color(0xff3a14);   // red all the way: deep blood-red when cool, a hot red-orange at most -- never yellow
  g._tick = (dt, now, assembling) => {
    if (oldTick) oldTick(dt, now, assembling);
    fx.visible = !assembling; if (assembling) return;
    const fired = !!(g._flash && g._flash.visible); if (fired && !was) heat = Math.min(1, heat + 0.24); was = fired;
    heat = Math.max(0, heat - dt * 0.28);
    const u = _gunReload(g); if (u >= 0 && u < 1) heat = Math.max(heat, 0.35);                   // a reload shakes the seams open a little
    const k = Math.min(1, 0.22 + heat * 0.78) * (0.88 + 0.12 * Math.sin(now * 3.1));
    crackM.color.copy(cold).lerp(hot, k);
    slabs.forEach((m, i) => { const a = now * 0.7 + m.userData.ph; m.position.set(Math.cos(a) * 0.034, 0.020 + Math.sin(a * 1.3) * 0.016, -0.300 + Math.sin(a) * 0.03); m.rotation.set(a, a * 0.7, 0); });
    acc += dt * heat * 16; while (acc >= 1 && spots.length) { acc -= 1; const e = embers.find(x => x.age >= x.life); if (!e) break; const s = spots[Math.floor(Math.random() * spots.length)]; e.m.position.copy(s); e.age = 0; e.life = 0.5 + Math.random() * 0.6; e.m.visible = true; }
    for (const e of embers) { if (e.age >= e.life) { e.m.visible = false; continue; } e.age += dt; e.m.position.y += 0.05 * dt; e.m.position.x += Math.sin(now * 9 + e.life * 7) * 0.01 * dt; e.m.material.opacity = 1 - e.age / e.life; }
  };
  if (g._flash) _hackFlash(g._flash, 0xff3a14);
  return g;
}

function buildDeathsHead() {
  // 🦋💀 Scythe -> DEATH'S HEAD. The blade is the folded wings of a mechanical death's-head moth: a sharp outer wing with angular silver edges and a second, smaller wing folded against it
  // to thicken the cut, on a small moth chassis (thorax, abdomen, head, two antennae, and the skull on its back) at the base of the blade. Rigid hinged plates only: nothing organic to rig.
  //   equip    WING UNFOLDING: the wings come up folded against the shaft, spread, and lock together into the crescent with a click and a purple flash
  //   idle     tiny purple lights pulse between the wing joints
  //   swing    the wings part during the cut and snap back together at the end of it
  //   inspect  THE LAST FLIGHT: the blade folds in, the wings open right out face-on to show the geometric pattern, flutter, fold back and lock. CLICK.
  const g = new THREE.Group();
  const iron = gpFinish(0x16171d, 0.38, 0.70, 'steel'), wingM = gpFinish(0x353949, 0.32, 0.55, 'steel'), wingM2 = gpFinish(0x262938, 0.38, 0.50, 'steel');
  const silver = gpFinish(0xd8dfea, 0.28, 0.55, 'steel'), wrap = GUN_MATS.grip();
  const purple = new THREE.MeshBasicMaterial({ color: 0xa65bff, toneMapped: false });
  const jointMats = [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: 0x6a2bb8, toneMapped: false }));
  // ── the shaft: blackened steel with silver engraved bands, a wrapped grip behind ──
  gpCyl(g, iron, 0.010, 0.013, 0.469, 14, 0, 0, -0.044);
  gpCyl(g, wrap, 0.014, 0.014, 0.110, 12, 0, 0, 0.139);
  for (let i = 0; i < 5; i++) gpCyl(g, silver, 0.0145, 0.0145, 0.003, 14, 0, 0, 0.091 + i * 0.018);
  for (let i = 0; i < 3; i++) gpCyl(g, silver, 0.0112, 0.0112, 0.0025, 14, 0, 0, -0.100 - i * 0.050);
  gpCyl(g, iron, 0.021, 0.021, 0.045, 12, 0, 0.005, -0.262);
  // ── the head: the blade's plane is the head group's local XY (x runs forward along the shaft, y runs up) ──
  const head = new THREE.Group(); head.position.z = -0.266; head.rotation.y = Math.PI / 2; g.add(head);
  const outline = s => [[-0.015, -0.016], [-0.040, 0.030], [-0.058, 0.090], [-0.050, 0.150], [-0.010, 0.205], [0.045, 0.229], [0.111, 0.248], [0.164, 0.217], [0.186, 0.169],
                        [0.122, 0.199], [0.060, 0.164], [0.034, 0.102], [0.018, 0.045], [0.015, -0.015]].map(p => [p[0] * s, p[1] * s]);   // an angular crescent
  const shapeOf = s => { const sh = new THREE.Shape(); outline(s).forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath(); return sh; };
  const rod = (parent, mat, a, b, r) => {                                              // a thin cylinder between two points: edges, pattern lines
    const A = new THREE.Vector3(a[0], a[1], a[2] || 0), B = new THREE.Vector3(b[0], b[1], b[2] || 0), d = B.clone().sub(A), len = d.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 5), mat); m.position.copy(A).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); parent.add(m); return m;
  };
  const makeWing = (s, mat, zOff) => {
    const w = new THREE.Group(); w.rotation.order = 'YXZ'; w.position.z = zOff; head.add(w);
    const plate = new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf(s), { depth: 0.0040, bevelEnabled: false }), mat); plate.position.z = -0.0020; plate.castShadow = true; w.add(plate);
    const pts = outline(s);
    for (let i = 0; i < pts.length; i++) rod(w, silver, pts[i], pts[(i + 1) % pts.length], 0.0017);                                  // the angular silver edge
    for (const face of [-1, 1]) {                                                                                                  // the geometric pattern, both faces
      const z = face * 0.0027, k = a => outline(s * a);
      for (const a of [0.74, 0.50]) { const q = k(a); for (let i = 0; i < q.length; i++) rod(w, purple, [q[i][0], q[i][1], z], [q[(i + 1) % q.length][0], q[(i + 1) % q.length][1], z], 0.0007); }
      const o = k(1); for (const idx of [3, 5, 8, 10]) rod(w, purple, [0.008 * s, 0.020 * s, z], [o[idx][0] * 0.86, o[idx][1] * 0.86, z], 0.0006);
      for (const idx of [4, 6]) rod(w, purple, [k(0.74)[idx][0], k(0.74)[idx][1], z], [k(0.5)[idx][0], k(0.5)[idx][1], z], 0.0006);
    }
    return w;
  };
  const wingA = makeWing(1.0, wingM, -0.0036), wingB = makeWing(0.90, wingM2, 0.0036);   // the outer wing, and the smaller one folded against it
  // ── the moth chassis at the base of the blade, on the spine (local y) ──
  const bodyM = gpFinish(0x20222c, 0.40, 0.75, 'steel');
  const cyl = (r1, r2, h, x, y, z, m = bodyM) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 10), m); c.position.set(x, y, z); head.add(c); return c; };
  cyl(0.0150, 0.0120, 0.050, 0, 0.060, 0);                                                    // thorax
  for (let i = 0; i < 4; i++) cyl(0.0125 - i * 0.0016, 0.0112 - i * 0.0016, 0.012, 0, 0.022 - i * 0.012, 0, i % 2 ? wingM : bodyM);   // the abdomen, ringed
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 10, 8), silver); skull.scale.set(1, 1.1, 0.5); skull.position.set(0, 0.066, -0.0138); head.add(skull);
  const eyeM = gpFinish(0x0a0a10, 0.8, 0.1, 'steel');
  for (const sx of [-0.0030, 0.0030]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 6, 5), eyeM); e.position.set(sx, 0.0675, -0.0168); head.add(e); }
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.0062, 0.0030, 0.0030), silver); jaw.position.set(0, 0.0568, -0.0158); head.add(jaw);   // the skull marking
  const moth = cyl(0.0105, 0.0105, 0.016, 0, 0.098, 0);                                       // the moth's head, with two glowing eyes
  for (const sz of [-0.006, 0.006]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.0036, 7, 5), purple); e.position.set(0.004, 0.100, sz); head.add(e); }
  for (const sz of [-1, 1]) {                                                                 // two short antennae, swept forward and up
    rod(head, silver, [0.004, 0.106, sz * 0.004], [0.040, 0.138, sz * 0.012], 0.0011);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0020, 6, 5), purple); bead.position.set(0.040, 0.138, sz * 0.012); head.add(bead);
  }
  jointMats.forEach((m, i) => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.0036, 7, 5), m); l.position.set(0, 0.024 + i * 0.036, 0); l.scale.set(1, 1, 1.5); head.add(l); });   // the lights between the joints
  const flashM = new THREE.MeshBasicMaterial({ color: 0xd9b0ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const flashRing = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), flashM); flashRing.position.set(0.05, 0.09, 0); flashRing.userData.eqFx = true; head.add(flashRing);
  g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; });
  // ── motion ──
  const clamp01 = u => Math.max(0, Math.min(1, u)), sm = (a, b, t) => { const x = clamp01((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  let wasAssembling = true, unfoldAt = -9, locked = true, swingWas = false, sep = 0, flash = 0, ev = {}, lastSwingFlash = -9;
  const apply = (curl, spread, glow) => {
    wingA.rotation.set(0, spread, curl); wingB.rotation.set(0, -spread, curl);
    jointMats.forEach((m, i) => { const k = clamp01(glow * (0.8 + 0.2 * Math.sin(performance.now() * 0.006 + i * 2.1))); m.color.setRGB(0.20 + 0.60 * k, 0.07 + 0.22 * k, 0.45 + 0.55 * k); });
  };
  const click = n => { try { playEquipSound(n); } catch (e) {} };
  g._calm = () => { wasAssembling = true; unfoldAt = -9; locked = true; sep = 0; flash = 0; swingWas = false; ev = {}; apply(1.5, 0, 0.25); flashM.opacity = 0; };
  g._tick = (dt, now, assembling) => {
    if (itemInspect && itemInspect.model === g) return;                       // the inspect drives the wings
    if (assembling || isDead) { wasAssembling = true; swingWas = false; sep = 0; flashM.opacity = 0; apply(1.5, 0, 0.25); return; }
    if (wasAssembling) { wasAssembling = false; unfoldAt = now; locked = false; click('whoosh'); }
    let curl = 0, spread = 0;
    const u = (now - unfoldAt) / 0.62;
    if (u < 1) { curl = 1.5 * (1 - sm(0, 0.85, u)); spread = 0.55 * Math.sin(Math.PI * clamp01(u / 0.85)); }                      // up from the shaft, flaring, then in
    else if (!locked) { locked = true; flash = 1; click('snapin'); }
    const swinging = meleeSwingT < 1;                                         // the cut: the wings part, then snap back at the end of it
    if (swinging) { const w = meleeSwingT, tgt = w < 0.16 ? 0 : w < 0.84 ? 0.46 * sm(0.16, 0.34, w) : 0.46 * (1 - sm(0.84, 0.95, w)); sep += (tgt - sep) * Math.min(1, dt * 28); }
    else sep += (0 - sep) * Math.min(1, dt * 40);
    if (swingWas && !swinging && now - lastSwingFlash > 0.2) { lastSwingFlash = now; flash = Math.max(flash, 0.55); click('click'); }
    swingWas = swinging;
    flash = Math.max(0, flash - dt * 4);
    apply(curl, spread + sep, 0.40 + 0.25 * Math.sin(now * 2.6) + flash * 0.6);
    flashM.opacity = flash * 0.45;
  };
  g._itemInspectKind = 'deathsHead';
  g._itemInspectFrame = t => {
    if (t < 0.08) ev = {};
    const now = performance.now() / 1000;
    const fold = sm(0.12, 0.28, t) * (1 - sm(0.46, 0.62, t));                  // the blade folds inward (the wings curl back toward the shaft)
    const open = sm(0.30, 0.46, t) * (1 - sm(0.76, 0.88, t));                  // then the wings open right out, face-on
    const flutter = t > 0.46 && t < 0.76 ? Math.sin((t - 0.46) * 520) * 0.20 * Math.sin(Math.PI * (t - 0.46) / 0.30) : 0;
    if (!ev.open && t > 0.32) { ev.open = 1; click('whoosh'); }
    apply(1.25 * fold - 0.60 * open * (1 - fold), 1.78 * open + flutter, 0.7 + 0.3 * Math.sin(now * 18) * open);
    if (!ev.lock && t > 0.88) { ev.lock = 1; flash = 1; click('click'); setTimeout(() => click('clink'), 70); }                    // CLICK.
    flash = Math.max(0, flash - 0.03); flashM.opacity = (t > 0.88 ? flash : 0) * 0.55;
  };
  g._itemInspectEnd = () => { ev = {}; flashM.opacity = 0; flash = 0; apply(0, 0, 0.4); };
  g._calm(); apply(0, 0, 0.4);
  g.position.set(0.14, -0.12, -0.30); return g;
}

function buildPhoenixReign() {
  // 👑🔥 AK-20 -> PHOENIX REIGN. The Season 1 Legend exclusive: obsidian-black furniture, royal gold, crimson. A golden phoenix spreads across the receiver (both flanks), glowing gold cracks run
  // through the black like cooling lava, a crown insignia sits on the handguard and a pair of victory laurels wrap the stock. Pure prestige: the same rifle underneath.
  //   inspect  the rifle tilts slowly left and right to show the phoenix on each side, and the cracks and the phoenix glow up while it does
  //   kill     a brief golden phoenix flare rises from the victim (phoenixKillFlare)
  const g = buildAK20(true);
  const inFlash = o => { for (let p = o; p; p = p.parent) if (p === g._flash) return true; return false; };
  g.traverse(o => {                                                  // obsidian: black the whole stock rifle (clone first: the finishes are shared)
    if (!o.isMesh || !o.material || inFlash(o)) return;
    const gp = o.geometry && o.geometry.parameters;
    if (gp && gp.width === 0.0032 && gp.height === 0.006) { o.visible = false; return; }     // the stock rifle's grey flank stripes: the phoenix takes their place
    const dk = m => { if (!m || m.isMeshBasicMaterial || !m.color) return m; const c = m.clone(); c.color.setHex(0x0c0c11); if ('specular' in c) c.specular.setHex(0x6a5a40); if ('shininess' in c) c.shininess = 120; return c; };
    o.material = Array.isArray(o.material) ? o.material.map(dk) : dk(o.material);
  });
  const goldM = new THREE.MeshBasicMaterial({ color: 0xf2b52a, toneMapped: false }), goldHi = new THREE.MeshBasicMaterial({ color: 0xffe08a, toneMapped: false });
  const crimson = new THREE.MeshBasicMaterial({ color: 0xc4182a, toneMapped: false }), royal = _skM(0xd4a017, 220, 0xfff0b8);
  const crackM = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ color: 0x8a5a10, toneMapped: false }));        // the glowing cracks (four groups, so they can pulse out of step)
  const lerpHex = (m, a, b, k) => m.color.setRGB(((a >> 16) & 255) / 255 * (1 - k) + ((b >> 16) & 255) / 255 * k, ((a >> 8) & 255) / 255 * (1 - k) + ((b >> 8) & 255) / 255 * k, (a & 255) / 255 * (1 - k) + (b & 255) / 255 * k);
  // ── the phoenix, facing forward, as a flat plate on each flank of the receiver (z is along the barrel, forward is negative) ──
  const bird = [[-0.150, 0.014], [-0.132, 0.026], [-0.122, 0.041], [-0.108, 0.034], [-0.095, 0.040],
                [-0.060, 0.050], [-0.030, 0.048], [-0.010, 0.056], [0.010, 0.047], [0.030, 0.054], [0.046, 0.045], [0.064, 0.051], [0.080, 0.040],
                [0.100, 0.034], [0.120, 0.026], [0.140, 0.031], [0.128, 0.016], [0.146, 0.006], [0.124, 0.004], [0.138, -0.012], [0.112, -0.008], [0.096, -0.014],
                [0.060, -0.018], [0.050, -0.032], [0.030, -0.022], [0.014, -0.035], [-0.004, -0.024], [-0.026, -0.033], [-0.040, -0.018], [-0.062, -0.012],
                [-0.085, 0.000], [-0.108, 0.004], [-0.126, 0.002], [-0.140, 0.008]];
  const inner = bird.map(([z, y]) => [z * 0.74 - 0.002, y * 0.74 + 0.004]);                              // a smaller crimson bird inside the gold one
  for (const sd of [-1, 1]) {
    const x = sd > 0 ? 0.0233 : -0.0245;
    gpPlate(g, goldM, bird, 0.0012, x);
    gpPlate(g, crimson, inner, 0.0012, sd > 0 ? x + 0.0006 : x - 0.0006);
    gpBox(g, goldHi, 0.0016, 0.0044, 0.0044, sd * 0.0246, 0.030, -0.121);                                  // the eye
  }
  // ── royal gold trim: rails, muzzle ring, handguard collars, a bar along the top of the receiver ──
  gpBox(g, royal, 0.050, 0.004, 0.300, 0, 0.0575, -0.010); gpBox(g, royal, 0.052, 0.004, 0.034, 0, -0.0455, 0.015);
  for (const z of [-0.205, -0.300, -0.395]) gpBox(g, royal, 0.0420, 0.0420, 0.006, 0, 0.0, z);
  gpCyl(g, royal, 0.0138, 0.0138, 0.012, 14, 0, 0.0, -0.470);
  // ── the crown insignia on the handguard, both sides ──
  const crown = [[-0.250, -0.012], [-0.250, 0.014], [-0.241, 0.006], [-0.235, 0.020], [-0.229, 0.006], [-0.220, 0.014], [-0.220, -0.012]];
  for (const sd of [-1, 1]) { const x = sd > 0 ? 0.0206 : -0.0218; gpPlate(g, goldM, crown, 0.0012, x); gpBox(g, crimson, 0.0016, 0.0030, 0.0030, sd * 0.0222, 0.002, -0.235); }
  // ── glowing gold cracks: thin bright lines laid on the black, in four groups that pulse out of step ──
  const crack = (grp, x, y, z, len, rot) => gpBox(g, crackM[grp], 0.0012, 0.0011, len, x, y, z, rot, 0, 0);
  for (const sd of [-1, 1]) {
    const x = sd * 0.0228;
    crack(0, x, -0.004, -0.320, 0.034, 0.30); crack(0, x, 0.010, -0.340, 0.022, -0.5); crack(0, x, -0.010, -0.370, 0.030, 0.2); crack(1, x, 0.006, -0.420, 0.026, -0.3);
    crack(1, x, -0.030, -0.040, 0.030, 0.6); crack(1, x, -0.036, 0.020, 0.020, -0.4);                                      // on the lower receiver
    crack(2, x, 0.000, 0.205, 0.040, 0.15); crack(2, x, -0.020, 0.250, 0.030, -0.45); crack(2, x, 0.018, 0.270, 0.024, 0.35); // across the stock
    crack(3, sd * 0.0168, -0.120, -0.090, 0.030, 0.2); crack(3, sd * 0.0168, -0.150, -0.105, 0.022, -0.3);                 // down the magazine
  }
  // ── the victory laurels: a branch of leaves up each side of the stock, meeting at a gold ribbon ──
  for (const sd of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const u = i / 6, z = 0.180 + u * 0.110, y = -0.022 + Math.sin(u * Math.PI * 0.85) * 0.040;
      const leaf = gpBox(g, i % 2 ? goldM : royal, 0.0012, 0.0070, 0.0160, sd * 0.0285, y, z, 0.5 - u * 0.9, 0, sd * 0.25);
      leaf.rotation.order = 'ZYX';
      const bud = gpBox(g, goldHi, 0.0012, 0.0036, 0.0080, sd * 0.0285, y + 0.007, z + 0.002, 0.2 - u * 0.9);
    }
    gpBox(g, crimson, 0.0014, 0.0050, 0.0120, sd * 0.0285, -0.028, 0.176);                                                    // the ribbon
  }
  // ── a phoenix glow for the inspect: a soft additive plane over each flank, hidden until it is shown ──
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffb830, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  const glow = [-1, 1].map(sd => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.30, 0.100), glowM); m.rotation.y = sd * Math.PI / 2; m.position.set(sd * 0.0252, 0.012, -0.002); m.userData.eqFx = true; g.add(m); return m; });
  g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; });
  // ── motion: everything rides in a rig so the whole rifle can tilt in the inspect ──
  const rig = new THREE.Group(); const flash = g._flash;
  for (const c of g.children.slice()) if (c !== flash && !c.userData.eqFx) rig.add(c);
  g.add(rig);
  const clamp01 = u => Math.max(0, Math.min(1, u)), sm = (a, b, t) => { const x = clamp01((t - a) / (b - a)); return x * x * (3 - 2 * x); };
  g._tick = (dt, now, assembling) => {
    if (assembling) { rig.rotation.set(0, 0, 0); glowM.opacity = 0; return; }
    const t0 = g._reloadStart && g._reloadDur ? (Date.now() - g._reloadStart) / g._reloadDur : -1;
    const inspecting = !!g._inspectMode && t0 >= 0 && t0 < 1;
    let tilt = 0, yaw = 0, glo = 0;
    if (inspecting) {                                                    // slowly left, then right, then level: the phoenix shows on each side in turn
      const e = sm(0, 0.10, t0) * (1 - sm(0.90, 1, t0));
      tilt = e * Math.sin(t0 * Math.PI * 2 * 1.0) * 0.62; yaw = e * Math.sin(t0 * Math.PI * 2 * 1.0) * -0.30; glo = e * (0.35 + 0.25 * Math.sin(now * 5));
    }
    rig.rotation.z += (tilt - rig.rotation.z) * Math.min(1, dt * 10); rig.rotation.y += (yaw - rig.rotation.y) * Math.min(1, dt * 10);
    glowM.opacity += (glo - glowM.opacity) * Math.min(1, dt * 8);
    const base = inspecting ? 0.65 : 0.22;
    crackM.forEach((m, i) => lerpHex(m, 0x7a4c0c, 0xffd25a, clamp01(base + 0.28 * Math.sin(now * (1.6 + i * 0.5) + i * 1.7) + (inspecting ? 0.2 : 0))));
  };
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  return g;
}

function buildRemington870() {
  // 🔫 SG-8 -> Remington 870. Wood stock and pump forend, exposed hammer,
  // a tubular magazine under the barrel and a brass bead front sight —
  // the pump shotgun every hunting cabin has one of.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const wood = GUN_MATS.wood(), inner = GUN_MATS.inner();
  const brass = new THREE.MeshPhongMaterial({ color: 0xc8a040, shininess: 190, specular: 0xfff0b0 });
  gpBox(g, blued, 0.042, 0.056, 0.140, 0, 0.010, -0.020);               // receiver
  gpBox(g, bright, 0.010, 0.026, 0.006, 0, 0.036, 0.000, 0, 0, 0.15);   // hammer spur
  gpBox(g, inner, 0.010, 0.024, 0.030, 0.022, 0.014, -0.010);           // ejection port
  gpCyl(g, blued, 0.0095, 0.0095, 0.320, 16, 0, 0.010, -0.230);         // barrel
  gpCyl(g, steel, 0.0105, 0.0105, 0.220, 14, 0, -0.024, -0.190);        // magazine tube
  // Wood pump forend, ribbed for grip.
  gpPlate(g, wood, [
    [-0.100,0.014],[-0.072,0.026],[0.020,0.026],[0.036,0.006],[0.020,-0.010],[-0.086,-0.010],
  ], 0.040, 0);
  for (let i = 0; i < 6; i++) gpBox(g, inner, 0.042, 0.005, 0.006, 0, -0.008, -0.078 + i * 0.020);
  gpBox(g, brass, 0.005, 0.005, 0.005, 0, 0.020, -0.386);               // bead front sight
  // Wood stock, straight English-style profile.
  gpPlate(g, wood, [
    [0.020,-0.042],[0.032,0.024],[0.150,0.032],[0.310,0.020],[0.376,-0.012],[0.368,-0.036],[0.148,-0.050],[0.038,-0.056],
  ], 0.046, 0);
  gpBox(g, inner, 0.048, 0.052, 0.008, 0, -0.006, 0.380, 0.10);         // butt plate
  gpBox(g, bright, 0.020, 0.005, 0.004, 0, -0.040, 0.210);              // sling stud
  const trGuard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0038, 6, 12, Math.PI * 1.1), blued);
  trGuard.rotation.set(0, Math.PI / 2, -0.42); trGuard.position.set(0, -0.046, 0.014); g.add(trGuard);
  gpBox(g, bright, 0.006, 0.015, 0.006, 0, -0.036, 0.014, 0.22);        // trigger
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.394); g.add(flash);
  g._flash = flash; g._kickZ = 0.024; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildDragunov() {
  // 🔫 SR-X -> Dragunov SVD. Wood stock with its skeleton cutout, the PSO-1
  // scope on a side-offset mount, exposed gas tube and a perforated muzzle
  // brake — AK-pattern internals dressed as a designated marksman rifle.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const wood = GUN_MATS.wood(), inner = GUN_MATS.inner();
  gpBox(g, steel, 0.044, 0.080, 0.280, 0, 0.008, -0.020);               // receiver
  gpBox(g, inner, 0.008, 0.022, 0.050, 0.024, 0.024, -0.030);           // ejection port
  gpCyl(g, blued, 0.0058, 0.0058, 0.180, 14, 0, 0.040, -0.240);         // gas tube
  gpBox(g, steel, 0.018, 0.026, 0.020, 0, 0.026, -0.400);               // gas block
  gpCyl(g, blued, 0.0062, 0.0062, 0.330, 18, 0, 0.014, -0.380);         // barrel
  gpCyl(g, steel, 0.010, 0.008, 0.040, 12, 0, 0.014, -0.540);           // ported muzzle brake
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    gpBox(g, inner, 0.004, 0.004, 0.016, Math.cos(a) * 0.007, 0.014 + Math.sin(a) * 0.007, -0.540);
  }
  // PSO-1 scope, offset to the left on its own mount rail.
  gpBox(g, blued, 0.010, 0.030, 0.070, -0.034, 0.056, -0.100);          // side mount
  gpCyl(g, steel, 0.020, 0.020, 0.220, 16, -0.034, 0.076, -0.100);
  gpCyl(g, inner, 0.021, 0.021, 0.006, 16, -0.034, 0.076, -0.204);      // objective lens
  gpCyl(g, bright, 0.012, 0.012, 0.030, 12, -0.034, 0.076, 0.006);      // eyepiece
  // Wood stock with the SVD's signature skeleton cutout.
  gpPlate(g, wood, [
    [0.090,-0.040],[0.100,0.040],[0.220,0.048],[0.330,0.020],[0.390,-0.010],[0.384,-0.030],[0.220,-0.048],[0.166,-0.052],
  ], 0.044, 0);
  gpBox(g, inner, 0.046, 0.026, 0.070, 0, 0.004, 0.260);                // skeleton cutout
  gpBox(g, inner, 0.048, 0.052, 0.008, 0, -0.002, 0.388, 0.10);         // butt plate
  // Wood handguard and pistol grip.
  gpPlate(g, wood, [
    [-0.320,0.012],[-0.290,0.032],[-0.180,0.032],[-0.160,0.010],[-0.184,-0.008],[-0.306,-0.006],
  ], 0.046, 0);
  gpPlate(g, wood, [
    [0.070,-0.024],[0.104,-0.060],[0.110,-0.146],[0.086,-0.164],[0.058,-0.086],[0.052,-0.028],
  ], 0.036, 0);
  gpBox(g, bright, 0.005, 0.016, 0.006, 0, -0.066, 0.006, 0.22);        // trigger
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.014, -0.562); g.add(flash);
  g._flash = flash; g._kickZ = 0.017; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildColtPython() {
  // 🔫 Revolver -> Colt Python. Full-lug vented barrel, wood target grips
  // and a fluted six-round cylinder — the same chambered cylinder the cap
  // gun skin uses, just blued steel instead of a roll of caps.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const wood = GUN_MATS.wood(), inner = GUN_MATS.inner();
  gpBox(g, blued, 0.028, 0.044, 0.100, 0, 0.016, 0.026);                // frame
  gpBox(g, steel, 0.030, 0.008, 0.080, 0, 0.036, 0.026);                // top strap + rib
  gpPart(g, 'main', () => {                                             // fluted cylinder
    gpCyl(g, blued, 0.028, 0.028, 0.046, 14, 0, 0.014, -0.014);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      gpCyl(g, inner, 0.007, 0.007, 0.048, 8, Math.cos(a) * 0.017, 0.014 + Math.sin(a) * 0.017, -0.014);
      gpCyl(g, bright, 0.0068, 0.0068, 0.010, 8, Math.cos(a) * 0.017, 0.014 + Math.sin(a) * 0.017, 0.008);
    }
  }, { x: 0, y: 0.014, z: -0.014 });
  g._parts.main._chambers = 6;
  gpCyl(g, blued, 0.014, 0.014, 0.150, 14, 0, 0.016, -0.100);           // full-lug barrel
  gpCyl(g, inner, 0.007, 0.007, 0.010, 10, 0, 0.016, -0.172);
  gpBox(g, steel, 0.026, 0.006, 0.130, 0, 0.036, -0.100);               // vented rib
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.006, 0.004, 0.010, 0, 0.036, -0.050 - i * 0.024);
  gpBox(g, blued, 0.018, 0.022, 0.014, 0, 0.042, 0.070, -0.40);         // hammer spur
  gpPlate(g, wood, [                                                     // target grip
    [0.064,-0.012],[0.094,-0.038],[0.100,-0.134],[0.066,-0.150],[0.038,-0.068],[0.036,-0.016],
  ], 0.034, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0034, 6, 12, Math.PI * 1.05), blued);
  guard.rotation.set(0, Math.PI / 2, -0.42); guard.position.set(0, -0.018, 0.012); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.012, 0.012, 0.20);        // trigger
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.016, -0.180); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildMilkorMGL() {
  // 🔫 Grenade launcher -> Milkor MGL. Six 40mm chambers in a revolving
  // drum ahead of the trigger — the same six-chamber mechanic the water
  // balloon launcher skin uses, just olive steel instead of a garden hose.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const olive = new THREE.MeshPhongMaterial({ color: 0x3a4028, shininess: 30, specular: 0x606850 });
  const poly = GUN_MATS.polymer();
  gpBox(g, olive, 0.050, 0.060, 0.140, 0, 0.004, 0.084);                // rear housing
  gpBox(g, inner, 0.052, 0.006, 0.110, 0, 0.034, 0.084);
  gpPart(g, 'main', () => {
    gpCyl(g, olive, 0.062, 0.062, 0.140, 16, 0, 0.010, -0.020);         // 6-chamber drum
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, cx = Math.cos(a) * 0.038, cy = 0.010 + Math.sin(a) * 0.038;
      gpCyl(g, inner, 0.017, 0.017, 0.144, 10, cx, cy, -0.020);
      gpCyl(g, bright, 0.0175, 0.0175, 0.010, 10, cx, cy, -0.090);
    }
  }, { x: 0, y: 0.010, z: -0.020 });
  g._parts.main._chambers = 6;
  g._anchorPart = { mag: 'main' };
  gpCyl(g, steel, 0.020, 0.020, 0.180, 14, 0, 0.010, -0.150);           // barrel/spindle guide
  gpCyl(g, inner, 0.015, 0.015, 0.012, 12, 0, 0.010, -0.236);
  gpBox(g, steel, 0.026, 0.026, 0.026, 0, 0.010, -0.170);               // front sight post block
  gpBox(g, bright, 0.004, 0.020, 0.004, 0, 0.024, -0.170);
  gpBox(g, olive, 0.030, 0.010, 0.010, 0, 0.060, 0.010);                // quadrant sight leaf
  gpPlate(g, poly, [                                                     // pistol grip
    [0.086,-0.034],[0.120,-0.058],[0.126,-0.150],[0.098,-0.168],[0.070,-0.086],[0.064,-0.040],
  ], 0.038, 0);
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.038, 0.014, 0.22);        // trigger
  gpBox(g, poly, 0.046, 0.030, 0.062, 0, 0.000, 0.176);                 // stock stub
  gpBox(g, inner, 0.048, 0.006, 0.020, 0, 0.016, 0.204);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.248); g.add(flash);
  g._flash = flash; g._kickZ = 0.026; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildM2Flamethrower() {
  // 🔫 Flamethrower -> M2 backpack flamethrower. Olive-drab valve body, a
  // fuel hose looping back toward the (unseen) tanks, and the long
  // ignition wand with its pilot light at the tip.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), inner = GUN_MATS.inner();
  const olive = new THREE.MeshPhongMaterial({ color: 0x3a4028, shininess: 26, specular: 0x606850 });
  const hose  = new THREE.MeshPhongMaterial({ color: 0x1c1e1a, shininess: 20, specular: 0x3a3c38 });
  const flameO= new THREE.MeshBasicMaterial({ color: 0xff8a22, transparent: true, opacity: 0.85 });
  const flameB= new THREE.MeshBasicMaterial({ color: 0x3a8aff, transparent: true, opacity: 0.9 });
  gpBox(g, olive, 0.056, 0.070, 0.130, 0, 0.010, 0.060);                // valve body
  gpCyl(g, steel, 0.014, 0.014, 0.030, 10, 0, 0.030, 0.130);            // pressure gauge boss
  gpCyl(g, inner, 0.010, 0.010, 0.006, 10, 0, 0.030, 0.146);
  // Fuel hose looping back off the body toward the tanks.
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    gpCyl(g, hose, 0.011, 0.011, 0.040, 8,
          0.030 + Math.sin(t * 2.4) * 0.014, -0.010 - t * 0.052, 0.120 + t * 0.030, Math.PI / 2, 0.4);
  }
  gpBox(g, hose, 0.020, 0.020, 0.020, 0.030, -0.010, 0.120);
  // Long ignition wand.
  gpCyl(g, steel, 0.017, 0.017, 0.260, 14, 0, 0.014, -0.180);
  gpCyl(g, olive, 0.020, 0.020, 0.026, 12, 0, 0.014, -0.020);           // nozzle collar
  gpCyl(g, steel, 0.010, 0.010, 0.020, 10, 0, 0.014, -0.318);           // pilot light housing
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.070, 8), flameO);
  f1.rotation.x = -Math.PI / 2; f1.position.set(0, 0.014, -0.360); g.add(f1);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.030, 8), flameB);
  f2.rotation.x = -Math.PI / 2; f2.position.set(0, 0.014, -0.336); g.add(f2);
  gpPlate(g, olive, [
    [0.086,-0.030],[0.118,-0.052],[0.124,-0.148],[0.096,-0.164],[0.068,-0.080],[0.062,-0.034],
  ], 0.038, 0);
  gpPlate(g, inner, [                                                    // ignition trigger
    [0.020,-0.034],[0.050,-0.038],[0.064,-0.110],[0.046,-0.118],[0.024,-0.062],
  ], 0.022, 0);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.014, -0.390); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildFilmProjector() {
  // 🎞️ Machine revolver -> film projector. Twelve chambers, twelve spokes on
  // the reel: it indexes one frame a shot, which is what a projector does.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const crackle= new THREE.MeshPhongMaterial({ color: 0x3a3e44, shininess: 90, specular: 0x9aa2ac });
  const chrome = new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 200, specular: 0xffffff });
  const film   = new THREE.MeshPhongMaterial({ color: 0x2a1c14, shininess: 60, specular: 0x8a6a50 });
  const lensM  = new THREE.MeshPhongMaterial({ color: 0xe8f0ff, shininess: 220, specular: 0xffffff, transparent: true, opacity: 0.8 });
  const lamp   = new THREE.MeshBasicMaterial({ color: 0xfff2c0 });
  gpBox(g, crackle, 0.052, 0.068, 0.120, 0, 0.010, 0.020);            // lamp house
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.054, 0.004, 0.006, 0, 0.032, -0.010 + i * 0.014); // vents
  gpCyl(g, crackle, 0.020, 0.020, 0.060, 14, 0, 0.004, -0.076);       // lens barrel
  gpCyl(g, chrome, 0.022, 0.022, 0.010, 14, 0, 0.004, -0.102);
  gpCyl(g, lensM, 0.017, 0.017, 0.004, 14, 0, 0.004, -0.108);
  gpCyl(g, lamp, 0.010, 0.010, 0.004, 12, 0, 0.004, -0.044);          // the lamp behind it
  gpPart(g, 'main', () => {                                            // the feed reel
    gpCyl(g, chrome, 0.048, 0.048, 0.004, 24, 0, 0.074, 0.010, Math.PI / 2, Math.PI / 2);
    gpCyl(g, film, 0.040, 0.040, 0.012, 24, 0, 0.074, 0.010, Math.PI / 2, Math.PI / 2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      gpBox(g, chrome, 0.006, 0.026, 0.006, 0.004, 0.074 + Math.cos(a) * 0.030, 0.010 + Math.sin(a) * 0.030, 0, 0, a);
    }
    gpCyl(g, chrome, 0.008, 0.008, 0.020, 10, 0, 0.074, 0.010, 0, Math.PI / 2);
  }, { x: 0, y: 0.074, z: 0.010 });
  g._parts.main._chambers = 12;
  gpBox(g, chrome, 0.008, 0.050, 0.008, 0, 0.046, 0.010);             // reel arm
  gpBox(g, film, 0.004, 0.002, 0.070, 0.006, 0.040, -0.020, 0.5);     // film run to the gate
  gpCyl(g, crackle, 0.014, 0.014, 0.008, 12, 0.026, 0.010, 0.040, 0, Math.PI / 2); // focus knob
  gpPlate(g, crackle, [
    [0.040,-0.028],[0.070,-0.044],[0.078,-0.140],[0.050,-0.154],[0.022,-0.070],[0.018,-0.032],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.044, 0.010, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.004, -0.116); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildPaintRoller() {
  // 🎨 Painter beam -> paint roller. It already painted things. Sleeve loaded,
  // wire frame, and a run of emulsion down the handle.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const wire  = new THREE.MeshPhongMaterial({ color: 0xb8c0c8, shininess: 190, specular: 0xffffff });
  const handleM= new THREE.MeshPhongMaterial({ color: 0x2a2c32, shininess: 80, specular: 0x8a9098 });
  const sleeve= new THREE.MeshPhongMaterial({ color: 0xf0ece0, shininess: 20, specular: 0xd8d4c8 });
  const paint = new THREE.MeshPhongMaterial({ color: 0x3a8ad8, shininess: 140, specular: 0xd0e8ff });
  gpCyl(g, handleM, 0.019, 0.022, 0.130, 12, 0, 0.006, 0.100);        // grip
  for (let i = 0; i < 5; i++) gpCyl(g, inner, 0.0205, 0.0205, 0.006, 12, 0, 0.006, 0.060 + i * 0.020);
  gpCyl(g, wire, 0.009, 0.009, 0.014, 10, 0, 0.006, 0.026);           // ferrule
  gpCyl(g, wire, 0.005, 0.005, 0.090, 8, 0, 0.006, -0.026);           // stem
  gpCyl(g, wire, 0.005, 0.005, 0.060, 8, 0, 0.016, -0.072, 0, Math.PI / 2);  // the cranked frame
  gpCyl(g, wire, 0.005, 0.005, 0.040, 8, -0.030, 0.026, -0.072);
  gpCyl(g, sleeve, 0.026, 0.026, 0.150, 18, 0.012, 0.026, -0.092, 0, Math.PI / 2); // the roller
  gpCyl(g, paint, 0.0272, 0.0272, 0.120, 18, 0.014, 0.026, -0.092, 0, Math.PI / 2); // loaded with paint
  gpCyl(g, inner, 0.012, 0.012, 0.154, 10, 0.012, 0.026, -0.092, 0, Math.PI / 2);   // core
  [[0.040, -0.006], [-0.020, -0.014], [0.070, 0.002]].forEach(([x, dy]) => {
    const drip = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), paint);
    drip.scale.set(1, 1.6, 1); drip.position.set(x, dy - 0.004, -0.092); g.add(drip);
  });
  gpPlate(g, handleM, [
    [0.040,-0.010],[0.070,-0.026],[0.078,-0.124],[0.050,-0.138],[0.022,-0.052],[0.018,-0.014],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.026, 0.010, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.026, -0.122); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildPogoStick() {
  // 🦘 Seismic hammer -> pogo stick. Both of them work by slamming the ground.
  // Spring in the middle, foot pegs, rubber tip and grips on the bar.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const red   = new THREE.MeshPhongMaterial({ color: 0xd8342a, shininess: 130, specular: 0xffa098 });
  const steel = new THREE.MeshPhongMaterial({ color: 0xb8c0c8, shininess: 190, specular: 0xffffff });
  const rubber= new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 40, specular: 0x5a6068 });
  const yellow= new THREE.MeshPhongMaterial({ color: 0xf0c020, shininess: 110, specular: 0xfff0a0 });
  gpCyl(g, red, 0.018, 0.018, 0.140, 14, 0, 0.020, 0.100);            // upper shaft
  gpBox(g, red, 0.130, 0.020, 0.020, 0, 0.020, 0.168);                // handlebar
  gpCyl(g, rubber, 0.014, 0.014, 0.030, 10, -0.058, 0.020, 0.168, 0, Math.PI / 2); // grips
  gpCyl(g, rubber, 0.014, 0.014, 0.030, 10,  0.058, 0.020, 0.168, 0, Math.PI / 2);
  for (let i = 0; i < 9; i++) {                                        // the spring
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0042, 5, 14), steel);
    coil.rotation.x = Math.PI / 2 + 0.12;
    coil.position.set(0, 0.020, 0.018 - i * 0.013); g.add(coil);
  }
  gpCyl(g, steel, 0.009, 0.009, 0.150, 10, 0, 0.020, -0.040);         // inner rod
  gpCyl(g, red, 0.016, 0.016, 0.060, 14, 0, 0.020, -0.140);           // lower shaft
  gpBox(g, yellow, 0.100, 0.016, 0.034, 0, 0.006, -0.108);            // foot pegs
  gpBox(g, rubber, 0.036, 0.006, 0.030, -0.042, 0.016, -0.108);
  gpBox(g, rubber, 0.036, 0.006, 0.030,  0.042, 0.016, -0.108);
  gpCyl(g, rubber, 0.020, 0.020, 0.030, 14, 0, 0.020, -0.184);        // the rubber tip
  gpCyl(g, inner, 0.021, 0.021, 0.006, 14, 0, 0.020, -0.196);
  gpPlate(g, red, [
    [0.040,-0.014],[0.070,-0.030],[0.078,-0.128],[0.050,-0.142],[0.022,-0.056],[0.018,-0.018],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.030, 0.012, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.208); g.add(flash);
  g._flash = flash; g._kickZ = 0.020; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildStopSign() {
  // 🛑 Traffic controller -> crossing guard's stop sign. Octagon on a pole,
  // reflective border, and the little flashing light on the corner.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const red   = new THREE.MeshPhongMaterial({ color: 0xc8202a, shininess: 100, specular: 0xffa0a0 });
  const white = new THREE.MeshPhongMaterial({ color: 0xf6f6f2, shininess: 130, specular: 0xffffff });
  const pole  = new THREE.MeshPhongMaterial({ color: 0x2a2c32, shininess: 90, specular: 0x9aa0a8 });
  const amber = new THREE.MeshBasicMaterial({ color: 0xffb020 });
  gpCyl(g, red, 0.090, 0.090, 0.010, 8, 0, 0.030, -0.180);            // the octagon
  gpCyl(g, white, 0.092, 0.092, 0.004, 8, 0, 0.030, -0.186);          // reflective border
  gpCyl(g, red, 0.078, 0.078, 0.004, 8, 0, 0.030, -0.188);
  gpBox(g, white, 0.092, 0.020, 0.004, 0, 0.030, -0.190);             // the word, blocked in
  gpBox(g, red, 0.006, 0.020, 0.005, -0.024, 0.030, -0.191);
  gpBox(g, red, 0.006, 0.020, 0.005, 0.000, 0.030, -0.191);
  gpBox(g, red, 0.006, 0.020, 0.005, 0.024, 0.030, -0.191);
  gpCyl(g, amber, 0.010, 0.010, 0.008, 12, 0.060, 0.090, -0.184);     // flashing light
  gpCyl(g, pole, 0.014, 0.014, 0.230, 12, 0, 0.018, -0.040);          // pole
  gpCyl(g, pole, 0.020, 0.020, 0.020, 12, 0, 0.024, -0.150);          // sign boss
  for (let i = 0; i < 4; i++) gpCyl(g, inner, 0.0145, 0.0145, 0.006, 12, 0, 0.018, 0.010 + i * 0.020);
  gpCyl(g, pole, 0.018, 0.018, 0.016, 12, 0, 0.018, 0.082);           // butt cap
  gpPlate(g, pole, [
    [0.030,-0.010],[0.060,-0.026],[0.068,-0.124],[0.040,-0.138],[0.012,-0.052],[0.008,-0.014],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.026, 0.006, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.030, -0.200); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildPocketKnife() {
  // 🔪 Switchblade gun -> pocket multi-tool. Red scales, and everything is out
  // at once because there was never a wrong time for the corkscrew.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const red   = new THREE.MeshPhongMaterial({ color: 0xc8202a, shininess: 160, specular: 0xffb0b0 });
  const steel = new THREE.MeshPhongMaterial({ color: 0xd0d6de, shininess: 210, specular: 0xffffff });
  const brass = new THREE.MeshPhongMaterial({ color: 0xc8a040, shininess: 180, specular: 0xfff0b0 });
  const white = new THREE.MeshPhongMaterial({ color: 0xf6f6f2, shininess: 120, specular: 0xffffff });
  gpBox(g, red, 0.036, 0.040, 0.150, 0, 0.010, 0.050);                // the scales
  gpBox(g, steel, 0.038, 0.006, 0.150, 0, 0.032, 0.050);              // liner
  gpBox(g, steel, 0.038, 0.006, 0.150, 0, -0.012, 0.050);
  gpBox(g, white, 0.018, 0.006, 0.006, 0, 0.032, 0.040);              // the emblem
  gpBox(g, white, 0.006, 0.006, 0.018, 0, 0.032, 0.040);
  gpBox(g, steel, 0.010, 0.014, 0.130, 0.008, 0.016, -0.090);         // main blade
  gpBox(g, steel, 0.004, 0.006, 0.110, 0.011, 0.012, -0.086);         // its edge
  gpBox(g, steel, 0.008, 0.010, 0.090, -0.010, 0.020, -0.060, 0, 0.12); // screwdriver
  gpBox(g, steel, 0.012, 0.004, 0.012, -0.016, 0.020, -0.106);
  gpBox(g, steel, 0.006, 0.008, 0.070, -0.002, -0.006, -0.050, 0, -0.10); // can opener
  for (let i = 0; i < 6; i++) {                                        // the corkscrew
    const a = i * 1.1;
    gpCyl(g, brass, 0.0022, 0.0022, 0.014, 5,
          0.014 + Math.cos(a) * 0.008, -0.014 + Math.sin(a) * 0.008, -0.030 - i * 0.012);
  }
  gpCyl(g, steel, 0.0035, 0.0035, 0.040, 8, 0, 0.010, -0.026, 0, Math.PI / 2); // pivot pin
  gpCyl(g, steel, 0.0035, 0.0035, 0.040, 8, 0, 0.010, 0.120, 0, Math.PI / 2);
  gpCyl(g, brass, 0.006, 0.006, 0.008, 10, 0, 0.034, 0.124, 0);       // the ring
  gpPlate(g, red, [
    [0.046,-0.012],[0.076,-0.028],[0.084,-0.126],[0.056,-0.140],[0.028,-0.054],[0.024,-0.016],
  ], 0.034, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.028, 0.014, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0.008, 0.016, -0.158); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildWindowAC() {
  // ❄️ Frost blaster -> window air conditioner. Louvred front, frost on the
  // fins, two knobs and a cord. The coldest thing in the building.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const beige = new THREE.MeshPhongMaterial({ color: 0xe8e4d8, shininess: 110, specular: 0xffffff });
  const grey  = new THREE.MeshPhongMaterial({ color: 0x8a9098, shininess: 130, specular: 0xd8e0e8 });
  const dark  = new THREE.MeshPhongMaterial({ color: 0x2a2e34, shininess: 60, specular: 0x7a828a });
  const frost = new THREE.MeshPhongMaterial({ color: 0xdff2ff, shininess: 200, specular: 0xffffff });
  const cold  = new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.35 });
  gpBox(g, beige, 0.110, 0.090, 0.150, 0, 0.020, 0.030);              // the case
  gpBox(g, grey, 0.114, 0.006, 0.150, 0, 0.066, 0.030);               // top panel
  gpBox(g, dark, 0.100, 0.076, 0.010, 0, 0.020, -0.050);              // front bezel
  for (let i = 0; i < 7; i++)                                          // louvres
    gpBox(g, beige, 0.092, 0.008, 0.006, 0, -0.008 + i * 0.011, -0.056, 0.30);
  gpBox(g, frost, 0.094, 0.010, 0.004, 0, 0.050, -0.058);             // frost along the top slat
  gpBox(g, cold, 0.090, 0.060, 0.070, 0, 0.016, -0.100);              // the cold air
  for (let i = 0; i < 6; i++) gpBox(g, grey, 0.004, 0.070, 0.006, -0.048 + i * 0.019, 0.020, 0.106); // side grille
  gpCyl(g, dark, 0.012, 0.012, 0.008, 12, -0.030, -0.034, -0.050);    // knobs
  gpCyl(g, dark, 0.012, 0.012, 0.008, 12, 0.030, -0.034, -0.050);
  gpBox(g, bright, 0.003, 0.010, 0.004, -0.030, -0.030, -0.056);
  gpBox(g, dark, 0.030, 0.014, 0.020, 0, -0.030, 0.100);              // cord boot
  gpCyl(g, dark, 0.006, 0.006, 0.070, 6, 0, -0.044, 0.140, 1.9);      // cord
  gpPlate(g, grey, [
    [0.046,-0.026],[0.076,-0.044],[0.084,-0.142],[0.056,-0.156],[0.028,-0.068],[0.024,-0.030],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.044, 0.014, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.140); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildEmoticonPistol() {
  // ᕦ╾━  — the short one. Two glyphs and a bar.
  const g = new THREE.Group();
  const [W, K] = _emoMats();
  // Lifted as it is drawn: a pistol sits low in the frame already, and the
  // grip glyph hangs below the stock one, which cost 14 points of framing.
  const S = (z, y, d, h, r) => _emoStroke(g, W, K, z, y + 0.020, d, h, r);
  S(0.086, -0.030, 0.016, 0.080);              // ᕦ stem
  S(0.072, -0.076, 0.044, 0.014);              // its foot
  S(0.056, 0.012, 0.046, 0.014, -0.45);        // the arm
  S(0.018, 0.026, 0.070, 0.016);               // ╾ shoulder
  S(-0.030, 0.026, 0.028, 0.030);              // its nub
  S(-0.086, 0.026, 0.078, 0.014);              // ━ the bar
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.026, -0.132); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildEmoticonSniper() {
  // ᡕᠵ[o]═╾━━  — the long one, with a scope drawn on top of it.
  const g = new THREE.Group();
  const [W, K] = _emoMats();
  const S = (z, y, d, h, r) => _emoStroke(g, W, K, z, y, d, h, r);
  S(0.200, -0.030, 0.016, 0.090);              // ᡕ grip stem
  S(0.188, -0.080, 0.016, 0.042, 0.60);
  S(0.164, -0.098, 0.046, 0.014);
  S(0.134, -0.020, 0.032, 0.014, -0.55);       // ᠵ tick
  S(0.096, 0.020, 0.130, 0.016);               // the body bar
  S(0.060, 0.076, 0.016, 0.044);               // [ of the scope
  S(0.096, 0.096, 0.086, 0.014);               // its lid
  S(0.096, 0.056, 0.086, 0.014);               // its floor
  S(0.132, 0.076, 0.016, 0.044);               // ]
  S(0.096, 0.076, 0.026, 0.026);               // the o inside it
  S(0.010, 0.030, 0.060, 0.026);               // ═ the double bar
  S(-0.064, 0.030, 0.030, 0.034);              // ╾ nub
  S(-0.150, 0.030, 0.140, 0.014);              // ━━ the long bar
  S(-0.268, 0.030, 0.080, 0.018);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.030, -0.318); g.add(flash);
  g._flash = flash; g._kickZ = 0.018; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildEmoticonShotgun() {
  // ᡕデ╾══  — short, wide, and it says so.
  const g = new THREE.Group();
  const [W, K] = _emoMats();
  const S = (z, y, d, h, r) => _emoStroke(g, W, K, z, y, d, h, r);
  S(0.140, -0.034, 0.016, 0.086);              // grip
  S(0.126, -0.082, 0.044, 0.014);
  S(0.086, -0.018, 0.032, 0.014, -0.55);
  S(0.040, 0.046, 0.100, 0.016);               // デ bars
  S(0.030, 0.012, 0.082, 0.016);
  S(0.004, -0.018, 0.016, 0.062);
  S(-0.052, 0.030, 0.030, 0.034);              // ╾ nub
  S(-0.130, 0.048, 0.110, 0.016);              // ══ over and under
  S(-0.130, 0.012, 0.110, 0.016);
  S(-0.196, 0.030, 0.026, 0.056);              // the muzzle cap
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.030, -0.226); g.add(flash);
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildEmoticonMinigun() {
  // デ≡≡≡  — three bars where the barrels were, and they spin, because the
  // cluster does not care that it is now punctuation.
  const g = new THREE.Group();
  const [W, K] = _emoMats();
  const S = (z, y, d, h, r) => _emoStroke(g, W, K, z, y, d, h, r);
  S(0.170, -0.040, 0.016, 0.090);              // grip
  S(0.156, -0.090, 0.046, 0.014);
  S(0.116, -0.024, 0.032, 0.014, -0.55);
  S(0.060, 0.052, 0.120, 0.016);               // デ
  S(0.050, 0.014, 0.098, 0.016);
  S(0.020, -0.020, 0.016, 0.070);
  const bars = new THREE.Group(); g.add(bars);
  const spin = fn => { const from = g.children.length; fn(); g.children.splice(from).forEach(m => bars.add(m)); };
  spin(() => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const y = 0.020 + Math.sin(a) * 0.030;
      const zoff = Math.cos(a) * 0.030;
      _emoStroke(g, W, K, -0.150 + zoff * 0.10, y, 0.150, 0.016);
      _emoStroke(g, W, K, -0.236 + zoff * 0.10, y, 0.030, 0.016);
    }
  });
  g._barrelCluster = bars;
  S(-0.100, 0.020, 0.030, 0.034);              // the hub they turn on
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.268); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildHyperspaceAK() {
  // 🌌 AK-20 -> Hyperspace AK. The whole rifle is crystal, shard by shard: when
  // it is drawn, the shards hang in space around your hands and then fuse.
  const g = new THREE.Group();
  const ice  = new THREE.MeshPhongMaterial({ color: 0x8ae8ff, emissive: 0x1a5a7a, emissiveIntensity: 0.6,
    shininess: 220, specular: 0xffffff, transparent: true, opacity: 0.78 });
  const deep = new THREE.MeshPhongMaterial({ color: 0x9a6aff, emissive: 0x3a1a8a, emissiveIntensity: 0.6,
    shininess: 220, specular: 0xffffff, transparent: true, opacity: 0.82 });
  const core = new THREE.MeshBasicMaterial({ color: 0xeafcff });
  const OCT = new THREE.OctahedronGeometry(0.5, 0);
  const shard = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(OCT, mat);
    m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    g.add(m); return m;
  };
  // Receiver: diamonds overlapping along its length, so the edges zigzag the
  // way a crystal's do. Every other one turned, so the facets alternate.
  for (let i = 0; i < 6; i++) shard(ice, 0.052, 0.102, 0.088, 0, 0.004, -0.150 + i * 0.058, 0, (i % 2) * 0.785, 0);
  for (let i = 0; i < 4; i++) shard(deep, 0.036, 0.030, 0.072, 0, 0.058, -0.100 + i * 0.058);   // dust cover ridge
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.300), core);                 // the light inside
  seam.position.set(0, 0.004, -0.010); g.add(seam);
  for (let i = 0; i < 3; i++) shard(ice, 0.054, 0.052, 0.080, 0, 0.022, -0.200 - i * 0.060);    // handguard
  shard(deep, 0.018, 0.018, 0.160, 0, 0.050, -0.260);                                           // gas tube
  for (let i = 0; i < 4; i++) shard(ice, 0.017, 0.017, 0.076, 0, 0.018, -0.370 - i * 0.060);    // barrel
  shard(deep, 0.018, 0.052, 0.020, 0, 0.050, -0.505);                                           // front sight
  shard(deep, 0.030, 0.030, 0.052, 0, 0.018, -0.575);                                           // brake
  // The magazine follows the AK's own banana curve.
  let my = -0.056, mz = -0.060, ang = 0.10;
  for (let i = 0; i < 5; i++) {
    shard(deep, 0.030, 0.046, 0.052, 0, my, mz, ang);
    my -= Math.cos(ang) * 0.028; mz -= Math.sin(ang) * 0.028; ang += 0.085;
  }
  shard(ice, 0.036, 0.082, 0.042, 0, -0.092, 0.090, 0.35);                                      // grip
  shard(ice, 0.034, 0.052, 0.036, 0, -0.150, 0.110, 0.35);
  shard(deep, 0.008, 0.030, 0.042, 0, -0.070, 0.020);                                           // trigger guard
  shard(deep, 0.048, 0.078, 0.082, 0, -0.010, 0.182);                                           // stock
  shard(ice,  0.046, 0.070, 0.082, 0, -0.006, 0.244);
  shard(deep, 0.046, 0.070, 0.082, 0, -0.006, 0.306);
  shard(ice,  0.050, 0.082, 0.060, 0, -0.010, 0.372);                                           // butt
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.018, -0.605); g.add(flash);
  g._flash = flash; g._kickZ = 0.015; g._greebled = true; g._handDetailed = true;
  g._equipGlow = [ice, deep];
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildOrigamiPistol() {
  // 📄 Pistol -> origami. One sheet, folded: every face is a flat panel with a
  // crease between it and the next, and when it is drawn it folds itself up.
  const g = new THREE.Group();
  const paper = new THREE.MeshPhongMaterial({ color: 0xf6f2ea, shininess: 8, specular: 0x333333, side: THREE.DoubleSide });
  const shade = new THREE.MeshPhongMaterial({ color: 0xe2d9c6, shininess: 8, specular: 0x222222, side: THREE.DoubleSide });
  const crease = new THREE.MeshBasicMaterial({ color: 0xb8ae9a });
  const P = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => gpBox(g, mat, w, h, d, x, y, z, rx, ry, rz);
  // Slide: two faces pitched like a roof, a narrow top between them.
  P(paper, 0.003, 0.036, 0.170, -0.012, 0.030, -0.020, 0, 0, -0.18);
  P(shade, 0.003, 0.036, 0.170,  0.012, 0.030, -0.020, 0, 0,  0.18);
  P(paper, 0.020, 0.003, 0.170, 0, 0.049, -0.020);
  P(crease, 0.001, 0.002, 0.168, -0.009, 0.048, -0.020);
  P(crease, 0.001, 0.002, 0.168,  0.009, 0.048, -0.020);
  // The muzzle, folded square.
  P(shade, 0.026, 0.026, 0.004, 0, 0.030, -0.106);
  // Frame and dust cover.
  P(paper, 0.003, 0.020, 0.100, -0.011, 0.004, -0.010);
  P(shade, 0.003, 0.020, 0.100,  0.011, 0.004, -0.010);
  // Grip: two faces and a back, raked like the real thing.
  P(paper, 0.003, 0.100, 0.042, -0.012, -0.050, 0.052, 0.28);
  P(shade, 0.003, 0.100, 0.042,  0.012, -0.050, 0.052, 0.28);
  P(paper, 0.024, 0.100, 0.003, 0, -0.052, 0.074, 0.28);
  P(crease, 0.001, 0.098, 0.002, -0.011, -0.050, 0.072, 0.28);
  // Trigger guard, one fold down and one fold back.
  P(shade, 0.020, 0.003, 0.036, 0, -0.026, 0.004);
  P(paper, 0.020, 0.024, 0.003, 0, -0.014, -0.014);
  // Hammer: a little dog-ear at the back.
  P(shade, 0.010, 0.016, 0.012, 0, 0.052, 0.068, -0.5);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.030, -0.130); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildBrickXM7() {
  // 🧱 XM7 -> built from toy bricks. Every brick is one part with its studs, so
  // when it is drawn they drop in from above and stack, bottom first.
  const g = new THREE.Group();
  const C = c => new THREE.MeshPhongMaterial({ color: c, shininess: 140, specular: 0xffffff });
  const red = C(0xd8242a), yel = C(0xf0c020), blu = C(0x2a6ad8), blk = C(0x1c1e22), gry = C(0x9aa0a8);
  const STUD = new THREE.CylinderGeometry(0.0048, 0.0048, 0.005, 10);
  const brick = (mat, w, h, d, x, y, z, rx = 0) => {
    const b = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.add(body);
    const nx = Math.max(1, Math.round(w / 0.016)), nz = Math.max(1, Math.round(d / 0.016));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const s = new THREE.Mesh(STUD, mat);
      s.position.set(-w / 2 + (i + 0.5) * (w / nx), h / 2 + 0.0025, -d / 2 + (j + 0.5) * (d / nz));
      b.add(s);
    }
    b.position.set(x, y, z); b.rotation.x = rx; g.add(b); return b;
  };
  brick(gry, 0.048, 0.030, 0.100, 0, -0.020, -0.100);   // lower receiver
  brick(gry, 0.048, 0.030, 0.100, 0, -0.020,  0.000);
  brick(gry, 0.048, 0.030, 0.100, 0,  0.010, -0.050);   // upper receiver, staggered like a wall
  brick(gry, 0.048, 0.030, 0.100, 0,  0.010,  0.050);
  brick(blk, 0.030, 0.014, 0.240, 0,  0.032, -0.060);   // top rail
  brick(yel, 0.024, 0.024, 0.048, 0,  0.052, -0.030);   // optic
  brick(blu, 0.050, 0.040, 0.080, 0, -0.005, -0.200);   // handguard
  brick(blu, 0.050, 0.040, 0.080, 0, -0.005, -0.280);
  brick(blk, 0.016, 0.016, 0.160, 0, -0.005, -0.400);   // barrel
  brick(yel, 0.030, 0.030, 0.050, 0, -0.052, -0.070);   // magazine, three high
  brick(yel, 0.030, 0.030, 0.050, 0, -0.082, -0.078);
  brick(yel, 0.030, 0.030, 0.050, 0, -0.112, -0.086);
  brick(red, 0.034, 0.080, 0.036, 0, -0.072, 0.080, 0.30);   // grip
  brick(blu, 0.044, 0.050, 0.080, 0, -0.012, 0.100);    // stock
  brick(blu, 0.044, 0.050, 0.080, 0, -0.012, 0.180);
  brick(red, 0.046, 0.070, 0.020, 0, -0.016, 0.230);    // butt
  const flash = makeMuzzleFlash(); flash.position.set(0, -0.005, -0.490); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildPortalSG8() {
  // 🌀 SG8 -> portal shotgun. Two rings at the muzzle, orange and blue, and
  // when it is drawn it steps out of a portal of its own.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const body = new THREE.MeshPhongMaterial({ color: 0x1c2230, shininess: 130, specular: 0x8a9ab8 });
  const trim = new THREE.MeshPhongMaterial({ color: 0xe8ecf2, shininess: 170, specular: 0xffffff });
  const orange = new THREE.MeshBasicMaterial({ color: 0xff8a22 });
  const blue = new THREE.MeshBasicMaterial({ color: 0x3aa8ff });
  gpBox(g, body, 0.060, 0.070, 0.240, 0, 0.012, -0.020);               // receiver
  gpBox(g, trim, 0.062, 0.010, 0.200, 0, 0.050, -0.020);               // top panel
  gpBox(g, blue, 0.002, 0.008, 0.180, 0.031, 0.010, -0.020);           // energy strips
  gpBox(g, orange, 0.002, 0.008, 0.180, -0.031, 0.010, -0.020);
  gpCyl(g, body, 0.024, 0.024, 0.240, 16, 0, 0.012, -0.250);          // barrel shroud
  gpBox(g, trim, 0.040, 0.030, 0.100, 0, -0.030, -0.210);              // pump
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.042, 0.004, 0.010, 0, -0.016, -0.250 + i * 0.024);
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.005, 8, 24), blue);
  r1.position.set(0, 0.012, -0.320); g.add(r1);
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.005, 8, 24), orange);
  r2.position.set(0, 0.012, -0.370); g.add(r2);
  gpBox(g, trim, 0.012, 0.018, 0.020, 0, 0.064, -0.100);               // sight
  gpBox(g, body, 0.050, 0.060, 0.120, 0, -0.004, 0.170);               // stock
  gpBox(g, trim, 0.052, 0.066, 0.012, 0, -0.004, 0.232);
  gpPlate(g, body, [
    [0.040,-0.022],[0.070,-0.040],[0.078,-0.138],[0.050,-0.152],[0.022,-0.060],[0.018,-0.024],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.040, 0.014, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.390); g.add(flash);
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildGunslingerRevolver() {
  // 🌵 Snub revolver -> gunslinger. Nickel, engraved, ivory grips with a gold
  // medallion; drawn, it twirls twice round the trigger finger.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner();
  const nickel = new THREE.MeshPhongMaterial({ color: 0xd8dce2, shininess: 220, specular: 0xffffff });
  const ivory  = new THREE.MeshPhongMaterial({ color: 0xf2ead6, shininess: 120, specular: 0xffffff });
  const gold   = new THREE.MeshPhongMaterial({ color: 0xd8aa3a, shininess: 200, specular: 0xfff0b0 });
  const etch   = new THREE.MeshBasicMaterial({ color: 0x8a9098 });
  gpBox(g, nickel, 0.026, 0.040, 0.080, 0, 0.012, 0.022);              // frame
  for (let i = 0; i < 4; i++) gpBox(g, etch, 0.027, 0.002, 0.050, 0, 0.004 + i * 0.008, 0.024, 0, 0, 0.3); // scrollwork
  gpPart(g, 'main', () => {                                            // the cylinder, five-shot
    gpCyl(g, nickel, 0.024, 0.024, 0.040, 15, 0, 0.012, -0.012);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      gpCyl(g, inner, 0.005, 0.005, 0.042, 8, Math.cos(a) * 0.014, 0.012 + Math.sin(a) * 0.014, -0.012);
    }
  }, { x: 0, y: 0.012, z: -0.012 });
  g._parts.main._chambers = 5;
  gpCyl(g, nickel, 0.010, 0.010, 0.060, 12, 0, 0.022, -0.062);         // barrel
  gpCyl(g, nickel, 0.004, 0.004, 0.050, 8, 0, 0.006, -0.056);          // ejector rod
  gpBox(g, nickel, 0.004, 0.010, 0.006, 0, 0.034, -0.088);             // front sight
  gpBox(g, nickel, 0.010, 0.016, 0.014, 0, 0.036, 0.062, -0.4);        // hammer spur
  gpPlate(g, ivory, [                                                   // birdshead grip
    [0.040,-0.008],[0.070,-0.022],[0.080,-0.100],[0.052,-0.114],[0.024,-0.046],[0.020,-0.010],
  ], 0.034, 0);
  gpCyl(g, gold, 0.008, 0.008, 0.036, 12, 0, -0.056, 0.056, 0, Math.PI / 2); // medallion
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 6, 14, Math.PI * 1.1), nickel);
  guard.rotation.set(0, Math.PI / 2, -0.4); guard.position.set(0, -0.024, 0.016); g.add(guard);
  gpBox(g, gold, 0.005, 0.014, 0.005, 0, -0.018, 0.016, 0.2);          // trigger
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.022, -0.096); g.add(flash);
  g._flash = flash; g._kickZ = 0.020; g._greebled = true; g._handDetailed = true;
  g._spinPivot = new THREE.Vector3(0, -0.024, 0.016);                  // the trigger guard
  g.position.set(0.1, -0.1, -0.22); return g;
}

// 🔮 Storm Bloom -> Plasma Globe. The filaments crawl; a lit cell goes in under the glass.
function buildPlasmaGlobe() {
  const g = new THREE.Group();
  const brass = _skM(0xb8903a, 190, 0xfff0b0), dark = _skM(0x2a2230, 80, 0x8a7aa0);
  const glass = new THREE.MeshPhongMaterial({ color: 0xcfd8ff, shininess: 220, specular: 0xffffff, transparent: true, opacity: 0.20, depthWrite: false });
  const core = new THREE.MeshBasicMaterial({ color: 0xf6e8ff });
  const fil = new THREE.MeshBasicMaterial({ color: 0xc080ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  gpCyl(g, brass, 0.022, 0.028, 0.150, 16, 0, 0, -0.005);                // stem
  gpCyl(g, dark, 0.034, 0.034, 0.030, 16, 0, 0, 0.078);                  // back cap
  gpCyl(g, brass, 0.040, 0.030, 0.014, 16, 0, 0, -0.080);                // collar under the glass
  const GZ = -0.150;
  const fx = new THREE.Group(); fx.position.set(0, 0, GZ);
  const bolts = [];
  for (let i = 0; i < 8; i++) {
    const arm = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.0038, 0.0038, 0.050), fil); b.position.z = -0.026; arm.add(b);
    const kink = new THREE.Mesh(new THREE.BoxGeometry(0.0034, 0.0034, 0.016), fil); kink.position.set(0.006, 0, -0.058); kink.rotation.y = 0.5; arm.add(kink);
    arm.rotation.set(Math.random() * 6.28, Math.random() * 6.28, 0); fx.add(arm); bolts.push(arm);
  }
  gpPart(g, 'main', () => {                                              // the globe, which lifts off for the reload
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.066, 20, 14), glass); ball.position.set(0, 0, GZ); ball.renderOrder = 5; g.add(ball);
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), core); c.position.set(0, 0, GZ); g.add(c);
    g.add(fx);
  }, { x: 0, y: 0, z: GZ });
  _skGrip(g, dark, 0.002);
  g._tick = (dt, now) => {
    const k = Math.floor(now * 22);
    if (k !== g._plk) { g._plk = k; bolts.forEach(a => a.rotation.set(Math.random() * 6.28, Math.random() * 6.28, 0)); }
    fil.opacity = 0.65 + 0.3 * Math.sin(now * 31);
  };
  return _skFinish(g, GZ - 0.075, 0, 0.012);
}

// ❄️ Cyroclasm -> Snow Globe. A village in a bubble; reload turns it upside down and shakes it.
function buildSnowGlobe() {
  const g = new THREE.Group();
  const wood = _skM(0x6a4220, 100, 0xd8b080), brass = _skM(0xc8a040, 190, 0xfff0b0), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glass = new THREE.MeshPhongMaterial({ color: 0xdff0ff, shininess: 220, specular: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false });
  gpCyl(g, wood, 0.034, 0.042, 0.080, 18, 0, 0, 0.040);                  // the plinth, lying along the gun
  gpCyl(g, brass, 0.044, 0.044, 0.008, 18, 0, 0, -0.006);                // brass ring
  gpCyl(g, wood, 0.046, 0.046, 0.016, 18, 0, 0, -0.016);
  const GZ = -0.112, R = 0.068;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 22, 16), glass); ball.position.set(0, 0, GZ); ball.renderOrder = 5; g.add(ball);
  // Inside: a house, two pines on a white hill.
  const hill = new THREE.Mesh(new THREE.SphereGeometry(0.040, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), _skM(0xf4f6fa, 30, 0xffffff));
  hill.rotation.x = Math.PI / 2; hill.position.set(0, 0, GZ + 0.030); g.add(hill);
  gpBox(g, _skM(0xc86a4a), 0.022, 0.018, 0.018, 0.000, 0.0, GZ + 0.012);
  gpBox(g, _skM(0x5a3a2a), 0.026, 0.006, 0.022, 0.000, 0.0, GZ + 0.002);
  [[-0.020, 0.012], [0.018, 0.016]].forEach(([x, y], i) => {
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.030, 6), _skM(0x2f6a3a)); t.rotation.x = -Math.PI / 2;
    t.position.set(x, y, GZ + 0.010 + i * 0.004); g.add(t);
  });
  const flakes = [];
  for (let i = 0; i < 22; i++) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.0034, 0.0034, 0.0034), white);
    f.userData.fl = { a: Math.random() * 6.28, r: 0.012 + Math.random() * 0.040, z: Math.random(), sp: 0.25 + Math.random() * 0.4 };
    g.add(f); flakes.push(f);
  }
  _skGrip(g, wood, 0.002);
  g._tick = (dt, now) => {
    const fast = g._reloadStart ? 7 : 1;                                 // shaken: a blizzard
    for (const f of flakes) {
      const L = f.userData.fl;
      L.z -= dt * L.sp * 0.22 * fast; if (L.z < 0) L.z += 1;
      L.a += dt * (0.6 + fast * 1.4) * L.sp;
      const h = L.z * 0.9 - 0.45;                                        // -0.45 .. 0.45 of the ball's radius, falling
      const rr = Math.min(L.r, Math.sqrt(Math.max(0.0001, 1 - h * h * 1.2)) * R * 0.85);
      f.position.set(Math.cos(L.a) * rr, h * R + 0.0, GZ + Math.sin(L.a) * rr * 0.9);
    }
  };
  return _skFinish(g, GZ - 0.085, 0, 0.014);
}

// 🧊 P90 -> Rubik's Cube. 27 real cubies. Every shot twists one random layer a quarter turn (any of the three axes, either way),
// so it scrambles as you shoot; a reload turns the top layer a full circle. It has never once been solved.
function buildRubiksCube() {
  const g = new THREE.Group();
  const black = _skM(0x111214, 60, 0x555a66), dark = _skM(0x23252a, 70, 0x667088);
  const cols = { px: 0xd8281e, nx: 0xf27a12, py: 0xf4f4f0, ny: 0xf2d21a, pz: 0x1f9a3a, nz: 0x1f5fcf };
  const U = 0.034, CZ = -0.062;
  const stick = {};   // one material per colour, not one per sticker
  const cubies = [];
  const cubie = (ix, iy, iz) => {
    const cg = new THREE.Group(); cg.position.set(ix * U, iy * U, CZ + iz * U); g.add(cg);
    gpBox(cg, black, 0.0335, 0.0335, 0.0335, 0, 0, 0);
    const st = (c, w, h, d, ox, oy, oz) => gpBox(cg, stick[c] || (stick[c] = _skM(c, 120, 0xffffff)), w, h, d, ox, oy, oz);
    if (ix === 1)  st(cols.px, 0.0016, 0.027, 0.027, 0.0170, 0, 0);
    if (ix === -1) st(cols.nx, 0.0016, 0.027, 0.027, -0.0170, 0, 0);
    if (iy === 1)  st(cols.py, 0.027, 0.0016, 0.027, 0, 0.0170, 0);
    if (iy === -1) st(cols.ny, 0.027, 0.0016, 0.027, 0, -0.0170, 0);
    if (iz === 1)  st(cols.pz, 0.027, 0.027, 0.0016, 0, 0, 0.0170);
    if (iz === -1) st(cols.nz, 0.027, 0.027, 0.0016, 0, 0, -0.0170);
    // where it sits when the cube is solved: the entrance and every redraw come back to this
    cg.userData.eqHome = { p: cg.position.clone(), q: cg.quaternion.clone(), s: cg.scale.clone() };
    cubies.push({ cg, home: [ix, iy, iz], at: [ix, iy, iz] });
  };
  for (let ix = -1; ix <= 1; ix++) for (let iy = -1; iy <= 1; iy++) for (let iz = -1; iz <= 1; iz++) cubie(ix, iy, iz);
  gpPart(g, 'main', () => {}, { x: 0, y: U, z: CZ });   // the reload drives this one's turn; _tick applies it to whatever is on top
  gpCyl(g, black, 0.0075, 0.0075, 0.008, 10, 0, 0.0, CZ - 0.058);        // the muzzle, in the middle of the front face
  gpBox(g, dark, 0.036, 0.032, 0.056, 0, -0.012, 0.012);                 // the handle block behind it
  _skGrip(g, dark, -0.010);
  _skFinish(g, CZ - 0.078, 0, 0.010);

  const C = new THREE.Vector3(0, 0, CZ);
  const mkPivot = () => { const pv = new THREE.Group(); pv.position.copy(C); pv.userData.eqFx = true; g.add(pv); return pv; };
  const twistPv = mkPivot(), reloadPv = mkPivot();
  let tw = null, reloadOn = false, wasFired = false, wasAsm = false;
  const rot90 = (v, axis, th) => {            // a grid position turned a quarter about an axis, as three.js turns it
    const c = Math.round(Math.cos(th)), sn = Math.round(Math.sin(th)); let [x, y, z] = v;
    if (axis === 'x') [y, z] = [y * c - z * sn, y * sn + z * c];
    else if (axis === 'y') [x, z] = [x * c + z * sn, -x * sn + z * c];
    else [x, y] = [x * c - y * sn, x * sn + y * c];
    return [Math.round(x), Math.round(y), Math.round(z)];
  };
  const finishTwist = () => {
    if (!tw) return;
    const th = tw.dir * Math.PI / 2, q = new THREE.Quaternion();
    q.setFromAxisAngle(new THREE.Vector3(tw.axis === 'x' ? 1 : 0, tw.axis === 'y' ? 1 : 0, tw.axis === 'z' ? 1 : 0), th);
    for (const c of tw.items) {
      c.cg.position.applyQuaternion(q).add(C); c.cg.quaternion.premultiply(q);
      g.add(c.cg); c.at = rot90(c.at, tw.axis, th);
      c.cg.position.set(c.at[0] * U, c.at[1] * U, CZ + c.at[2] * U);   // snap to the grid so quarter turns never drift
    }
    twistPv.rotation.set(0, 0, 0); tw = null;
  };
  const startTwist = () => {
    finishTwist();
    const axis = 'xyz'[Math.floor(Math.random() * 3)], slice = Math.floor(Math.random() * 3) - 1, dir = Math.random() < 0.5 ? -1 : 1;
    const items = cubies.filter(c => c.at['xyz'.indexOf(axis)] === slice);
    for (const c of items) { c.cg.position.sub(C); twistPv.add(c.cg); }
    tw = { axis, dir, t: 0, items };
  };
  const endReload = () => {
    if (!reloadOn) return;
    for (const c of [...reloadPv.children]) { c.position.add(C); g.add(c); }
    reloadPv.rotation.set(0, 0, 0); reloadOn = false;
    if (g._parts && g._parts.main) g._parts.main.rotation.set(0, 0, 0);
  };
  const solve = () => {
    finishTwist(); endReload();
    for (const c of cubies) { const h = c.cg.userData.eqHome; c.cg.position.copy(h.p); c.cg.quaternion.copy(h.q); g.add(c.cg); c.at = c.home.slice(); }
  };
  g._calm = () => { finishTwist(); endReload(); };
  g._tick = (dt, now, assembling) => {
    if (assembling) { if (!wasAsm) solve(); wasAsm = true; return; }
    wasAsm = false;
    if (reloading) {                                         // the reload turns the top layer a full circle, whichever cubies are up there
      if (!reloadOn) {
        finishTwist();
        for (const c of cubies) if (c.at[1] === 1) { c.cg.position.sub(C); reloadPv.add(c.cg); }
        reloadOn = true;
      }
      reloadPv.rotation.y = g._parts.main.rotation.y;
      return;
    }
    endReload();
    const fired = !!(g._flash && g._flash.visible);
    if (fired && !wasFired) startTwist();                    // one shot, one random twist
    wasFired = fired;
    if (tw) {
      tw.t = Math.min(1, tw.t + dt / 0.09);
      const k = tw.t * tw.t * (3 - 2 * tw.t);
      twistPv.rotation[tw.axis] = tw.dir * Math.PI / 2 * k;
      if (tw.t >= 1) finishTwist();
    }
  };
  return g;
}

// 🎼 Railgun -> Tuning Fork. It hums all the time; a shot sets it ringing.
function buildTuningFork() {
  const g = new THREE.Group();
  const steel = _skM(0xc4ccd6, 200, 0xffffff), dark = _skM(0x23262c, 60, 0x667080);
  const glow = new THREE.MeshBasicMaterial({ color: 0x66e8ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  gpCyl(g, steel, 0.0085, 0.0085, 0.110, 12, 0, 0, 0.055);               // the handle
  const bend = new THREE.Mesh(new THREE.TorusGeometry(0.0225, 0.0085, 8, 18, Math.PI), steel);
  bend.rotation.set(0, 0, Math.PI); bend.rotation.y = Math.PI / 2; bend.position.set(0, 0, -0.004); bend.rotation.order = 'ZYX';
  g.add(bend);
  const prongs = [];
  [-1, 1].forEach(sd => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.0150, 0.0185, 0.300), steel); p.position.set(sd * 0.0225, 0, -0.155); g.add(p);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(0.0020, 0.0100, 0.280), glow); gl.position.set(sd * 0.0225 - sd * 0.0078, 0, -0.158); g.add(gl);
    prongs.push({ p, gl, sd });
  });
  gpCyl(g, dark, 0.014, 0.014, 0.060, 12, 0, 0, 0.100);                  // rubber grip sleeve
  _skGrip(g, dark, 0.008);
  g._ring = 0;
  g._onFire = () => { g._ring = 1; };
  g._tick = (dt, now) => {
    g._ring = Math.max(0, g._ring - dt * 0.9);
    const amp = 0.0006 + g._ring * 0.0030;
    for (const q of prongs) {
      const x = q.sd * (0.0225 + Math.sin(now * 95) * amp);
      q.p.position.x = x; q.gl.position.x = x - q.sd * 0.0078;
      q.gl.material.opacity = 0.30 + 0.25 * Math.sin(now * 3) + g._ring * 0.45;
    }
  };
  return _skFinish(g, -0.322, 0, 0.016);
}

// 🔫 Desert Eagle -> Gilded Flintlock. Powder, a ball, the ramrod -- and the hammer is cocked last.
function buildFlintlock() {
  const g = new THREE.Group();
  const wood = _skM(0x5a3418, 110, 0xd0a070), gold = _skM(0xd8aa3a, 200, 0xfff0b0), iron = _skM(0x3a3d44, 150, 0xaab0bc), dark = _skM(0x1e1a18, 60, 0x665a50);
  gpCyl(g, iron, 0.0125, 0.0115, 0.320, 8, 0, 0.012, -0.170);            // the long barrel
  [-0.06, -0.14, -0.22, -0.30].forEach(z => gpCyl(g, gold, 0.0150, 0.0150, 0.010, 8, 0, 0.012, z - 0.002));
  gpCyl(g, gold, 0.0175, 0.0125, 0.020, 8, 0, 0.012, -0.332);            // the muzzle flare
  gpBox(g, wood, 0.026, 0.024, 0.250, 0, -0.006, -0.088);                // the fore stock
  gpCyl(g, gold, 0.0035, 0.0035, 0.240, 8, 0, -0.022, -0.096);           // the ramrod
  gpBox(g, gold, 0.006, 0.034, 0.064, 0.0185, 0.020, 0.030);             // the lock plate, both sides
  gpBox(g, gold, 0.006, 0.034, 0.064, -0.0185, 0.020, 0.030);
  gpBox(g, iron, 0.020, 0.012, 0.022, 0, 0.032, 0.000);                  // the pan
  gpBox(g, iron, 0.016, 0.034, 0.008, 0, 0.044, -0.016, 0.25);           // the frizzen
  gpPart(g, 'main', () => {                                              // the hammer, with its flint
    gpBox(g, iron, 0.010, 0.040, 0.010, 0, 0.056, 0.040, -0.5);
    gpBox(g, dark, 0.012, 0.012, 0.010, 0, 0.074, 0.030, -0.5);
    gpBox(g, gold, 0.006, 0.014, 0.006, 0, 0.040, 0.050);
  }, { x: 0, y: 0.036, z: 0.050 });
  gpPlate(g, wood, [[0.012,-0.002],[0.070,-0.018],[0.100,-0.060],[0.098,-0.120],[0.070,-0.128],[0.044,-0.062],[0.010,-0.032]], 0.030, 0);
  gpCyl(g, gold, 0.020, 0.020, 0.008, 10, 0, -0.124, 0.084, 0);          // the butt cap
  gpBox(g, gold, 0.006, 0.016, 0.006, 0, -0.030, 0.006, 0.22);           // the trigger
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0034, 6, 12, Math.PI * 1.05), gold);
  guard.rotation.set(0, Math.PI / 2, -0.4); guard.position.set(0, -0.026, 0.012); g.add(guard);
  return _skFinish(g, -0.350, 0.012, 0.026);
}

// ⚡ Taser -> Jacob's Ladder. A spark climbs between two rods, forever, and a shot sends a bunch up at once.
function buildJacobsLadder() {
  const g = new THREE.Group();
  const white = _skM(0xe8e8e2, 120, 0xffffff), copper = _skM(0xc07a3a, 170, 0xffd0a0), dark = _skM(0x25272c, 70, 0x667080);
  const spark = new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  gpBox(g, white, 0.056, 0.040, 0.080, 0, 0.000, 0.010);                 // the ceramic base
  [-1, 1].forEach(sd => gpCyl(g, white, 0.010, 0.010, 0.026, 10, sd * 0.014, 0.000, -0.044));
  const Z0 = -0.050, Z1 = -0.320, W0 = 0.013, W1 = 0.052;
  [-1, 1].forEach(sd => {
    const len = Math.hypot(Z1 - Z0, (W1 - W0)), ang = Math.atan2(W1 - W0, Z0 - Z1);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0034, len, 8), copper);
    rod.rotation.x = Math.PI / 2; rod.rotation.z = sd * ang * -1;
    rod.position.set(sd * (W0 + W1) / 2, 0, (Z0 + Z1) / 2); g.add(rod);
  });
  const arcs = [];
  for (let i = 0; i < 3; i++) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(1, 0.0040, 0.0040), spark); g.add(a); arcs.push({ a, ph: i / 3 });
  }
  _skGrip(g, dark, 0.004);
  g._burst = 0;
  g._onFire = () => { g._burst = 1; };
  g._tick = (dt, now) => {
    g._burst = Math.max(0, g._burst - dt * 2.5);
    arcs.forEach((q, i) => {
      const sp = 0.9 + g._burst * 3.2;
      q.ph = (q.ph + dt * sp * 0.6) % 1;
      const z = Z0 + (Z1 - Z0) * q.ph, w = W0 + (W1 - W0) * q.ph;
      q.a.position.set(0, (Math.random() - 0.5) * 0.004, z);
      q.a.scale.x = Math.max(0.001, w * 2);
      q.a.visible = !(q.ph > 0.96) && (Math.random() > 0.08);
    });
  };
  return _skFinish(g, Z1 - 0.012, 0, 0.012);
}

// 🐉 Flamethrower -> Dragon Lantern. A paper lantern with a dragon's head; the jaw opens for the reload.
function buildDragonLantern() {
  const g = new THREE.Group();
  const red = _skM(0xc4261c, 90, 0xffa090), gold = _skM(0xe0b03a, 200, 0xfff0b0), dark = _skM(0x2a1410, 60, 0x7a4a3a);
  const paper = new THREE.MeshPhongMaterial({ color: 0xd8301c, emissive: 0xff3a14, emissiveIntensity: 0.6, shininess: 40, specular: 0xffb090 });
  const white = new THREE.MeshBasicMaterial({ color: 0xfaf3df }), mouth = new THREE.MeshBasicMaterial({ color: 0xff8a2a });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 12), paper); lamp.scale.set(1, 1, 1.15); lamp.position.set(0, 0.002, 0.020); g.add(lamp);
  [-0.030, 0.0, 0.030].forEach(z => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.060 - Math.abs(z) * 0.30, 0.0040, 6, 20), gold); r.position.set(0, 0.002, 0.020 + z * 1.4); g.add(r); });
  gpCyl(g, gold, 0.014, 0.014, 0.020, 10, 0, 0.002, 0.092, 0);           // lamp cap
  gpBox(g, red, 0.010, 0.050, 0.010, 0, -0.050, 0.060);                  // tassel cord
  const tas = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.040, 8), red); tas.position.set(0, -0.100, 0.060); tas.rotation.x = Math.PI; g.add(tas);
  gpCyl(g, red, 0.030, 0.026, 0.150, 14, 0, 0.002, -0.118);              // the neck
  for (let i = 0; i < 6; i++) gpCyl(g, gold, 0.032, 0.032, 0.006, 14, 0, 0.002, -0.070 - i * 0.022);   // scales
  gpBox(g, red, 0.056, 0.044, 0.096, 0, 0.012, -0.232);                  // the snout
  gpBox(g, gold, 0.058, 0.008, 0.098, 0, 0.036, -0.232);                 // brow ridge
  [-1, 1].forEach(sd => {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.070, 6), gold); horn.position.set(sd * 0.022, 0.060, -0.188); horn.rotation.x = 0.7; g.add(horn);
    gpBox(g, white, 0.014, 0.014, 0.014, sd * 0.030, 0.030, -0.206);     // eye
    gpBox(g, dark, 0.006, 0.008, 0.006, sd * 0.0345, 0.030, -0.212);
    gpBox(g, gold, 0.004, 0.004, 0.130, sd * 0.034, 0.002, -0.290, 0, sd * -0.14);   // whisker
    gpBox(g, dark, 0.008, 0.008, 0.008, sd * 0.012, 0.030, -0.282);      // nostril
  });
  gpPart(g, 'main', () => {                                              // the lower jaw, hinged under the neck
    gpBox(g, red, 0.050, 0.014, 0.090, 0, -0.018, -0.230);
    gpBox(g, mouth, 0.040, 0.004, 0.080, 0, -0.011, -0.230);
    [-1, 1].forEach(sd => gpBox(g, white, 0.006, 0.014, 0.008, sd * 0.018, -0.006, -0.262));
  }, { x: 0, y: -0.012, z: -0.188 });
  _skGrip(g, dark, -0.010);
  g._burn = 0;
  g._onFire = () => { g._burn = 1; };
  g._tick = (dt, now) => {
    g._burn = Math.max(0, g._burn - dt * 3);
    paper.emissiveIntensity = 0.55 + 0.12 * Math.sin(now * 2.6) + g._burn * 0.9;
  };
  return _skFinish(g, -0.296, 0.010, 0.016);
}

// 🕰️ Grenade Launcher -> Cuckoo Launcher. The pendulum never stops; a shot sends the bird out of its door.
function buildCuckooClock() {
  const g = new THREE.Group();
  const wood = _skM(0x6a3e1c, 90, 0xd8b080), dark = _skM(0x3a2010, 70, 0x9a7a60), brass = _skM(0xc8a040, 190, 0xfff0b0);
  const cone = _skM(0x7a5530, 40, 0xc0a070), feather = _skM(0xe8c8a0, 40, 0xffffff);
  const white = new THREE.MeshBasicMaterial({ color: 0xf6efd8 }), ink = new THREE.MeshBasicMaterial({ color: 0x20140c });
  const beakM = _skM(0xe8b020, 60, 0xffffff);
  gpBox(g, wood, 0.070, 0.090, 0.150, 0, 0.012, -0.010);                 // the house
  [-1, 1].forEach(sd => gpBox(g, dark, 0.056, 0.006, 0.164, sd * 0.026, 0.072, -0.010, 0, 0, sd * -0.62));   // the roof
  gpBox(g, ink, 0.030, 0.028, 0.002, 0, 0.050, -0.0855);                 // the little door
  gpCyl(g, brass, 0.017, 0.020, 0.160, 14, 0, 0.010, -0.170);            // the barrel, as a drainpipe
  gpCyl(g, brass, 0.022, 0.022, 0.008, 14, 0, 0.010, -0.250);
  const hands = [];
  [-1, 1].forEach(sd => {
    gpCyl(g, white, 0.026, 0.026, 0.003, 18, sd * 0.0355, 0.020, -0.012, 0, Math.PI / 2);   // a clock face on each side
    const hm = new THREE.Group(); hm.position.set(sd * 0.0375, 0.020, -0.012); g.add(hm);
    gpBox(hm, ink, 0.0015, 0.020, 0.0015, 0, 0.009, 0);
    gpBox(g, ink, 0.0015, 0.002, 0.012, sd * 0.0375, 0.020, -0.018);
    hands.push(hm);
  });
  const bird = new THREE.Group(); bird.position.set(0, 0.050, -0.070); g.add(bird);
  const bb = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 10, 8), feather); bb.scale.set(1, 1, 1.5); bird.add(bb);
  const bh = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 8, 6), feather); bh.position.set(0, 0.009, -0.012); bird.add(bh);
  const bk = new THREE.Mesh(new THREE.ConeGeometry(0.0036, 0.011, 6), beakM); bk.rotation.x = -Math.PI / 2; bk.position.set(0, 0.009, -0.023); bird.add(bk);
  gpBox(bird, dark, 0.012, 0.003, 0.014, 0, 0.003, 0.017);
  const pend = new THREE.Group(); pend.position.set(0, -0.034, -0.010); g.add(pend);
  gpBox(pend, brass, 0.003, 0.060, 0.003, 0, -0.030, 0);
  const bob = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 12, 8), brass); bob.position.set(0, -0.064, 0); pend.add(bob);
  gpPart(g, 'main', () => {                                              // the two pine-cone weights on their chains
    [-1, 1].forEach(sd => {
      gpBox(g, brass, 0.002, 0.060, 0.002, sd * 0.045, -0.010, 0.045);
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.034, 8), cone); c.rotation.x = Math.PI; c.position.set(sd * 0.045, -0.057, 0.045); g.add(c);
    });
  }, { x: 0, y: 0, z: 0.045 });
  _skGrip(g, wood, 0.002);
  g._pop = 0;
  g._onFire = () => { g._pop = 1; };
  g._tick = (dt, now) => {
    g._pop = Math.max(0, g._pop - dt * 2.0);
    pend.rotation.z = Math.sin(now * 5.2) * 0.30;
    const out = Math.min(1, g._pop * 3);
    bird.position.z = -0.070 - out * 0.042;
    const sp = 1.4 + g._pop * 14;
    hands.forEach((h, i) => { h.rotation.x += (i ? -1 : 1) * sp * dt; });
  };
  return _skFinish(g, -0.262, 0.010, 0.020);
}

// 🪭 Minigun -> Ceiling Fan. It idles slow; the more you fire, the faster it goes. The light kit is the magazine.
function buildCeilingFan() {
  const g = new THREE.Group();
  const bronze = _skM(0x8a5a2a, 170, 0xffe0b0), wood = _skM(0x7a4a22, 70, 0xd8b080), wood2 = _skM(0xa87a44, 70, 0xe8c090);
  const dark = _skM(0x241a14, 60, 0x7a6a5a), iron = _skM(0x3a3d44, 120, 0xaab0bc);
  const glass = new THREE.MeshPhongMaterial({ color: 0xfff2c8, emissive: 0xffd680, emissiveIntensity: 0.35, shininess: 160, specular: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
  const core = new THREE.MeshBasicMaterial({ color: 0xfff0b0 });
  gpCyl(g, bronze, 0.046, 0.040, 0.100, 18, 0, 0, -0.030);               // the motor housing
  gpCyl(g, bronze, 0.050, 0.050, 0.008, 18, 0, 0, -0.082);               // flange
  gpCyl(g, bronze, 0.030, 0.014, 0.016, 16, 0, 0, -0.096);               // hub cap
  const bl = new THREE.Group(); bl.position.set(0, 0, -0.090); g.add(bl);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2; bl.add(arm);
    gpBox(arm, iron, 0.008, 0.030, 0.003, 0, 0.040, 0);
    gpBox(arm, i % 2 ? wood2 : wood, 0.030, 0.064, 0.004, 0, 0.074, 0, 0, 0.26, 0);
  }
  gpPart(g, 'main', () => {                                              // the light kit: a frosted bowl round a bulb
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), glass); bowl.scale.set(1, 1, 0.75); bowl.position.set(0, 0, 0.042); bowl.renderOrder = 5; g.add(bowl);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), core); b.position.set(0, 0, 0.040); g.add(b);
  }, { x: 0, y: 0, z: 0.030 });
  [0.020, -0.020].forEach((x, i) => {                                    // two pull chains
    gpBox(g, dark, 0.0015, 0.046 + i * 0.014, 0.0015, x, -0.068 - i * 0.007, -0.030);
    gpBox(g, bronze, 0.006, 0.006, 0.006, x, -0.092 - i * 0.014, -0.030);
  });
  _skGrip(g, dark, -0.034);
  g._spin = 0;
  g._onFire = () => { g._spin = Math.min(1, g._spin + 0.22); };
  g._tick = (dt) => {
    g._spin = Math.max(0, g._spin - dt * 0.6);
    bl.rotation.z -= (g._reloadStart ? 1.0 : 2.2 + g._spin * 46) * dt;
    glass.emissiveIntensity = 0.35 + 0.45 * g._spin;
  };
  return _skFinish(g, -0.112, 0, 0.014);
}

// 🚀 Javelin Launcher -> Katyusha. A rectangular launch rack on a little olive chassis, pitched up, with four red-tipped rockets on it.
// A shot kicks the rack back along its rails and puffs a cloud of smoke off the rocket tips.
function buildKatyusha() {
  const g = new THREE.Group();
  const olive = _skM(0x56643a, 70, 0xa8b888), steel = _skM(0x8a949c, 180, 0xffffff), dark = _skM(0x39402f, 60, 0x70786c);
  const rocketM = _skM(0xb4bcc2, 200, 0xffffff), red = _skM(0xd6281f, 120, 0xffb0a0), brass = _skM(0xc89a48, 170, 0xfff0b0);
  const TH = 0.30, S = Math.sin(TH), C = Math.cos(TH), PV = new THREE.Vector3(0, 0.02, -0.030);
  const rack = new THREE.Group(); rack.position.copy(PV); rack.rotation.x = TH; g.add(rack);          // built level, tipped up, then its parts handed to the model
  const W = 0.128, H = 0.066, Z0 = -0.20, Z1 = 0.06, LL = Z1 - Z0, LC = (Z0 + Z1) / 2;
  for (const s of [-1, 1]) gpBox(rack, olive, 0.008, H, LL, s * W / 2, 0, LC);                         // the side plates
  for (const z of [-0.15, -0.06, 0.03]) { gpBox(rack, olive, W, 0.006, 0.008, 0, H / 2, z); gpBox(rack, olive, W, 0.006, 0.008, 0, -H / 2, z); }   // hoops: a rectangle round the rockets
  for (const x of [-0.03, 0.03]) { gpBox(rack, steel, 0.006, 0.005, LL, x, H / 2 + 0.004, LC); gpBox(rack, steel, 0.006, 0.005, LL, x, -H / 2 - 0.004, LC); }   // guide rails
  gpBox(rack, dark, W, H, 0.008, 0, 0, Z1 + 0.004);                                                    // the blast plate at the back
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.0075 : 0.018; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) starShape.lineTo(x, y); else starShape.moveTo(x, y); }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.002, bevelEnabled: false });
  for (const s of [-1, 1]) { const st = new THREE.Mesh(starGeo, red); st.rotation.y = s * Math.PI / 2; st.position.set(s * (W / 2 + 0.004), 0, LC - 0.02); rack.add(st); }   // a red star on each side
  for (const x of [-0.030, 0.030]) for (const y of [-0.017, 0.017]) {                                  // the four rockets
    const r = new THREE.Group(); r.position.set(x, y, 0); rack.add(r);
    const part = (geo, mat, px, py, pz, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.x = rx; r.add(m); return m; };
    part(new THREE.CylinderGeometry(0.0125, 0.0125, 0.22, 12), rocketM, 0, 0, -0.08, Math.PI / 2);   // the body
    part(new THREE.ConeGeometry(0.0125, 0.048, 12), red, 0, 0, -0.214, -Math.PI / 2);                  // the red tip
    part(new THREE.CylinderGeometry(0.0128, 0.0128, 0.010, 12), red, 0, 0, -0.165, Math.PI / 2);       // a red band behind it
    part(new THREE.CylinderGeometry(0.0092, 0.011, 0.016, 10), brass, 0, 0, 0.038, Math.PI / 2);       // the nozzle
    part(new THREE.BoxGeometry(0.034, 0.002, 0.022), rocketM, 0, 0, 0.012); part(new THREE.BoxGeometry(0.002, 0.034, 0.022), rocketM, 0, 0, 0.012);   // the fins
  }
  gpBox(g, olive, 0.110, 0.010, 0.150, 0, -0.034, -0.040);                                             // the chassis, level
  for (const s of [-1, 1]) gpBox(g, olive, 0.010, 0.056, 0.040, s * 0.072, -0.008, -0.030);            // the cheeks the rack pivots on
  for (const s of [-1, 1]) gpCyl(g, steel, 0.011, 0.011, 0.016, 12, s * 0.080, 0.02, -0.030, 0, Math.PI / 2);   // trunnion caps
  _skGrip(g, dark, -0.050);
  g.updateMatrixWorld(true);
  const parts = [];
  for (const k of [...rack.children]) { g.attach(k); k.userData.eqHome = { p: k.position.clone(), q: k.quaternion.clone(), s: k.scale.clone() }; parts.push({ o: k, p: k.position.clone() }); }
  g.remove(rack);
  const puffs = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: _getSmokeTex(), transparent: true, depthWrite: false, color: 0xeceeef, opacity: 0 }));
    sp.visible = false; sp.userData.eqFx = true; g.add(sp); puffs.push({ sp, age: 9, v: new THREE.Vector3() });
  }
  const tip = (x, y) => new THREE.Vector3(x, PV.y + y * C + 0.24 * S, PV.z + y * S - 0.24 * C);     // a rocket's tip, in the model's own space
  const spawn = () => {
    const p = puffs.find(q => q.age >= 1); if (!p) return;
    p.sp.position.copy(tip([-0.03, 0.03][Math.random() < 0.5 ? 0 : 1], [-0.017, 0.017][Math.random() < 0.5 ? 0 : 1]));
    p.age = 0; p.v.set((Math.random() - 0.5) * 0.04, 0.03 + Math.random() * 0.03, -0.09 - Math.random() * 0.07); p.sp.visible = true;
  };
  let kick = 0, was = false;
  g._calm = () => { kick = 0; for (const q of puffs) { q.age = 9; q.sp.visible = false; } for (const q of parts) q.o.position.copy(q.p); };
  g._tick = (dt, now, assembling) => {
    if (assembling) { g._calm(); return; }
    const fired = !!(g._flash && g._flash.visible);
    if (fired && !was) { kick = 0.030; for (let i = 0; i < 7; i++) spawn(); }                          // the rack kicks back and the smoke goes up
    was = fired;
    kick *= Math.exp(-dt * 11);
    for (const q of parts) q.o.position.set(q.p.x, q.p.y - S * kick, q.p.z + C * kick);              // back along the rails
    for (const q of puffs) {
      if (q.age >= 1) { q.sp.visible = false; continue; }
      q.age = Math.min(1, q.age + dt); q.sp.position.addScaledVector(q.v, dt);
      q.sp.scale.setScalar(0.03 + q.age * 0.12); q.sp.material.opacity = 0.62 * (1 - q.age);
    }
  };
  return _skFinish(g, -0.27, 0.09, 0.014);
}

// 🔫 P90 -> PPSh-41. The Soviet drum SMG: a stamped receiver, a wooden stock and pistol grip, a barrel shroud drilled with holes and a round
// drum magazine that turns while it fires.
function buildPPSh() {
  const g = new THREE.Group();
  const wood = _skM(0x8a5a2e, 70, 0xe0b080), woodD = _skM(0x6c4422, 60, 0xc09060);
  const steel = _skM(0x5a636e, 150, 0xd0dae8), blued = _skM(0x3e4650, 130, 0xaab6c6), brass = _skM(0xc89a48, 170, 0xfff0b0);
  const dark = new THREE.MeshPhongMaterial({ color: 0x14171b, shininess: 20 });
  gpBox(g, steel, 0.042, 0.046, 0.150, 0, 0.012, -0.005);                // the stamped receiver
  gpBox(g, blued, 0.037, 0.008, 0.130, 0, 0.039, -0.005);                // the top cover
  gpBox(g, steel, 0.020, 0.012, 0.012, 0, 0.049, 0.050);                 // the flip-up rear sight
  gpBox(g, brass, 0.008, 0.010, 0.036, 0.0245, 0.026, 0.020);            // the cocking handle
  gpCyl(g, blued, 0.0245, 0.0245, 0.150, 18, 0, 0.012, -0.150);          // the barrel shroud...
  const holeGeo = new THREE.CylinderGeometry(0.0034, 0.0034, 0.005, 8);
  for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) {              // ...drilled with rows of holes
    const a = k / 8 * Math.PI * 2 + (i % 2) * Math.PI / 8, m = new THREE.Mesh(holeGeo, dark);
    m.position.set(Math.cos(a) * 0.0245, 0.012 + Math.sin(a) * 0.0245, -0.088 - i * 0.017); m.rotation.z = a - Math.PI / 2; g.add(m);
  }
  gpBox(g, blued, 0.036, 0.036, 0.034, 0, 0.012, -0.235);                // the muzzle block
  gpBox(g, steel, 0.030, 0.008, 0.030, 0, 0.034, -0.240, 0.45);          // cut away on top: the compensator
  gpCyl(g, steel, 0.0075, 0.0075, 0.022, 10, 0, 0.012, -0.262);          // the barrel's end
  gpBox(g, steel, 0.032, 0.034, 0.060, 0, -0.022, -0.018);               // the neck the drum clips into
  const drum = new THREE.Group(); drum.position.set(0, -0.058, -0.018); g.add(drum);
  const dc = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.046, 26), steel); dc.rotation.z = Math.PI / 2; drum.add(dc);
  for (const s of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.003, 26), blued); cap.rotation.z = Math.PI / 2; cap.position.x = s * 0.0245; drum.add(cap);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, h = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.0035, 8), dark); h.rotation.z = Math.PI / 2; h.position.set(s * 0.0262, Math.cos(a) * 0.030, Math.sin(a) * 0.030); drum.add(h); }   // lightening holes
  }
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, rib = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.006, 0.012), blued); rib.position.set(0, Math.cos(a) * 0.053, Math.sin(a) * 0.053); rib.rotation.x = a; drum.add(rib); }   // ribs round the drum, so you SEE it turn
  gpBox(g, wood, 0.038, 0.062, 0.170, 0, -0.008, 0.150);                 // the wooden stock
  gpBox(g, steel, 0.040, 0.068, 0.010, 0, -0.008, 0.238);                // the butt plate
  gpBox(g, woodD, 0.026, 0.082, 0.034, 0, -0.066, 0.062, 0.28);          // the pistol grip
  gpBox(g, steel, 0.006, 0.006, 0.040, 0, -0.033, 0.030);                // the trigger guard
  gpBox(g, steel, 0.006, 0.016, 0.006, 0, -0.026, 0.020, 0.2);           // the trigger
  let spin = 0, speed = 0;
  g._calm = () => { speed = 0; };
  g._tick = (dt, now, assembling) => {
    if (assembling) { speed = 0; return; }
    const fired = !!(g._flash && g._flash.visible);
    speed += ((fired ? 24 : 0) - speed) * Math.min(1, dt * (fired ? 9 : 4));                           // it spools up and runs down
    spin += speed * dt; drum.rotation.x = spin;
  };
  return _skFinish(g, -0.285, 0.012, 0.012);
}

function buildSputnik() {
  const { g, pose, redM } = _sputnikBody();
  g.rotation.set(0.25, Math.PI + 0.5, 0);                                                                // the antennas point away from you, out in front
  g._tick = (dt, now, assembling) => { if (!assembling) redM.color.setHex(Math.sin(now * 4) > 0.3 ? 0xff3a2a : 0x6a1812); };   // a slow red blink
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}

// ⬡ A real penteract (5-cube): 32 vertices, each five coordinates of +1 or -1; an edge joins two vertices that differ in exactly one coordinate
// (that is 80 edges). project() turns five-dimensional rotations (a list of [axisA, axisB, angle]) into 3D points with two perspective
// steps, 5D -> 4D -> 3D. petrie() is the Petrie projection (onto the plane spanned by u_i = cos(i*pi/5), v_i = sin(i*pi/5)), the
// one that lays the whole shape out as a decagonal star.
function createPenteract5D() {
  const V = [], E = [];
  for (let i = 0; i < 32; i++) V.push([0, 1, 2, 3, 4].map(b => ((i >> b) & 1) ? 1 : -1));
  for (let i = 0; i < 32; i++) for (let b = 0; b < 5; b++) { const j = i ^ (1 << b); if (j > i) E.push([i, j]); }
  const pts = V.map(() => new THREE.Vector3()), depth = new Float32Array(32), p = [0, 0, 0, 0, 0];
  const D = 4.6;
  const spin = (q, planes) => { for (const [a, b, th] of planes) { const c = Math.cos(th), s = Math.sin(th), x = q[a], y = q[b]; q[a] = c * x - s * y; q[b] = s * x + c * y; } };
  const flat = (q, out) => {                                   // 5D -> 4D -> 3D, each a perspective divide
    const k5 = D / Math.max(0.3, D - q[4]), w = q[3] * k5, k4 = D / Math.max(0.3, D - w);
    out.set(q[0] * k5 * k4, q[1] * k5 * k4, q[2] * k5 * k4);
  };
  return {
    V, E, pts, depth,
    // the 4th and 5th coordinates scale by k4 and k5: at 0 the shape is a plain cube (the vertices stack in pairs), at 1 it is the full penteract
    project(planes, k4 = 1, k5 = 1, star = 0) {
      for (let i = 0; i < 32; i++) {
        const v = V[i]; p[0] = v[0]; p[1] = v[1]; p[2] = v[2]; p[3] = v[3] * k4; p[4] = v[4] * k5;
        spin(p, planes); flat(p, pts[i]); depth[i] = (p[3] + p[4]) * 0.3;
        if (star > 0) {
          let sx = 0, sy = 0, sz = 0;
          for (let a = 0; a < 5; a++) { const s = (a < 3 ? v[a] : v[a] * (a === 3 ? k4 : k5)); sx += s * Math.cos(a * Math.PI / 5); sy += s * Math.sin(a * Math.PI / 5); sz += s * Math.cos(a * 3 * Math.PI / 5); }
          const o = pts[i]; o.x += (sx * 0.62 - o.x) * star; o.y += (sy * 0.62 - o.y) * star; o.z += (sz * 0.30 - o.z) * star;
        }
      }
      return pts;
    },
    axis(i, planes, len, out) { p[0] = p[1] = p[2] = p[3] = p[4] = 0; p[i] = len; spin(p, planes); flat(p, out); return out; },
  };
}

// ⬡ Railgun -> Penteract. The Railgun, unchanged, with a rotating five-dimensional hypercube floating above its barrel: cyan to violet edges, white vertices.
//   equip     it appears as a plain cube, grows a fourth then a fifth dimension until the whole shape is there
//   fire      pink beams enter a vertex, run along edges and converge on the muzzle, then a white beam fires
//   reload    the 80 edges contract to a point, and it opens back out
//   inspect   THE FIFTH AXIS: it grows, five coloured axis lines come out of it, it spins through the 5D planes, folds into a decagonal star, collapses to a cube and returns; DIMENSIONAL INTEGRITY: 5/5
// (looks only: the Railgun's damage and charge are unchanged.)
function buildPenteractRailgun() {
  const g = buildRailgun();
  const clamp01 = u => Math.max(0, Math.min(1, u)), ease = u => u * u * (3 - 2 * u);
  const dark = _skM(0x15181d, 140, 0x8a929c), steel = _skM(0x5a6470, 200, 0xe6eef8);
  const cyanM = new THREE.MeshBasicMaterial({ color: 0x38e6ff, toneMapped: false }), white = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const CY = 0.088, CZ = -0.170, U = 0.0125;
  // the emitter the cage floats over: a pad on the barrel cover, a glowing ring, four slim pylons
  gpCyl(g, dark, 0.016, 0.019, 0.008, 18, 0, 0.0385, CZ, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0016, 6, 24), cyanM); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.0435, CZ); g.add(ring);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) gpBox(g, steel, 0.003, 0.016, 0.003, sx * 0.0125, 0.0485, CZ + sz * 0.0125);
  if (g._flash && g._flash.material) g._flash.material.color.setHex(0xe8fbff);
  const noWorld = o => { o.userData.eqFx = true; o.userData.noWorld = true; return o; };

  const shape = createPenteract5D();
  const core = noWorld(new THREE.Group()); core.position.set(0, CY, CZ); g.add(core);
  const edgeGeo = new THREE.CylinderGeometry(0.0013, 0.0013, 1, 6), glowGeo = new THREE.CylinderGeometry(0.0042, 0.0042, 1, 6, 1, true);
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x7f6bff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const edges = new THREE.InstancedMesh(edgeGeo, edgeMat, 80), glow = new THREE.InstancedMesh(glowGeo, glowMat, 80), nodes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.0031, 0), white, 32);
  edges.name = '80 penteract edges'; nodes.name = '32 penteract vertices';
  for (const m of [edges, glow, nodes]) { m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; noWorld(m); core.add(m); }
  const dot = noWorld(new THREE.Mesh(new THREE.OctahedronGeometry(0.006, 0), white.clone())); dot.visible = false; core.add(dot);
  // five axis lines, one colour per coordinate axis, for the inspect
  const axCols = [0xff4a4a, 0x5aff7a, 0x5a8aff, 0xffe14a, 0xff4aff], axes = [];
  for (let i = 0; i < 5; i++) { const m = noWorld(new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 1, 6), new THREE.MeshBasicMaterial({ color: axCols[i], toneMapped: false }))); m.visible = false; core.add(m); axes.push(m); }
  // pink beams for a shot: a polyline that runs along three edges then straight to the muzzle
  const muzzle = new THREE.Vector3(0, 0.014 - CY, -0.398 - CZ);
  const beams = [];
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(5 * 3), 3));
    const ln = noWorld(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xff5fd0, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
    ln.frustumCulled = false; ln.visible = false; core.add(ln); beams.push({ ln, path: [0, 0, 0, 0] });
  }
  const bolt = noWorld(new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.006, 0.60), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
  bolt.position.set(0, 0.014, -0.398 - 0.30); bolt.visible = false; g.add(bolt);
  let label = null;
  try {
    const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = 'rgba(4,12,24,0.7)'; x.fillRect(0, 0, 512, 64); x.strokeStyle = '#38e6ff'; x.lineWidth = 3; x.strokeRect(2, 2, 508, 60);
    x.fillStyle = '#9ff4ff'; x.font = 'bold 34px "Courier New", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('DIMENSIONAL INTEGRITY: 5/5', 256, 34);
    label = noWorld(new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.019), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, side: THREE.DoubleSide })));
    label.position.set(0, 0.075, 0); label.visible = false; core.add(label);
  } catch (e) { label = null; }

  const temp = new THREE.Object3D(), a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), ax = new THREE.Vector3();
  const cA = new THREE.Color(0x38e6ff), cB = new THREE.Color(0xa064ff), cc = new THREE.Color();
  let phase = 0, eqT = -1, was = false, shotAt = -9, aim = 0, lockSfx = false, intSfx = false;
  const planesFor = p => [[0, 3, p * 0.55], [1, 3, 0.9 + Math.sin(p * 0.30) * 0.30], [2, 4, p * 0.38], [0, 1, 0.35], [3, 4, p * 0.22], [1, 4, 0.5 + p * 0.15], [2, 3, 0.2 + Math.sin(p * 0.2) * 0.2]];
  function draw(p, k4, k5, star, hot) {
    const pl = planesFor(p), pts = shape.project(pl, k4, k5, star);
    shape.E.forEach(([i, j], n) => {
      a.copy(pts[i]).multiplyScalar(U); b.copy(pts[j]).multiplyScalar(U); dir.subVectors(b, a);
      const len = dir.length();
      temp.position.copy(a).lerp(b, 0.5);
      if (len > 1e-9) temp.quaternion.setFromUnitVectors(up, dir.multiplyScalar(1 / len)); else temp.quaternion.identity();
      temp.scale.set(1, Math.max(1e-4, len), 1); temp.updateMatrix();
      edges.setMatrixAt(n, temp.matrix); glow.setMatrixAt(n, temp.matrix);
      const m = 0.5 + 0.5 * Math.sin(p * 0.5 + (shape.depth[i] + shape.depth[j]) * 1.2);
      cc.copy(cA).lerp(cB, m); if (hot > 0) cc.lerp(white.color, hot); edges.setColorAt(n, cc);
    });
    temp.quaternion.identity(); temp.scale.setScalar(1);
    for (let i = 0; i < 32; i++) { temp.position.copy(pts[i]).multiplyScalar(U); temp.updateMatrix(); nodes.setMatrixAt(i, temp.matrix); }
    edges.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = nodes.instanceMatrix.needsUpdate = true;
    if (edges.instanceColor) edges.instanceColor.needsUpdate = true;
    return pl;
  }
  function startShot(now) {
    shotAt = now;
    for (const bm of beams) {
      let v = Math.floor(Math.random() * 32); const used = [], path = [v];
      for (let s = 0; s < 3; s++) { let bit; do { bit = Math.floor(Math.random() * 5); } while (used.includes(bit)); used.push(bit); v ^= (1 << bit); path.push(v); }
      bm.path = path;
    }
  }
  g._calm = () => {
    phase = 0; eqT = 9; shotAt = -9; core.visible = true; core.scale.setScalar(1); core.position.y = CY;
    dot.visible = false; bolt.visible = false; beams.forEach(bm => bm.ln.visible = false); axes.forEach(m => m.visible = false); if (label) label.visible = false;
    edgeMat.color.setHex(0xffffff); glowMat.opacity = 0.22; draw(0.6, 1, 1, 0, 0);
  };
  draw(0.6, 1, 1, 0, 0);
  g._tick = (dt, now, assembling) => {
    if (assembling) { core.visible = false; eqT = -1; lockSfx = intSfx = false; bolt.visible = false; return; }
    if (eqT < 0) eqT = 0;
    const fired = !!(g._flash && g._flash.visible);
    if (fired && !was) startShot(now); was = fired;
    const t0 = g._reloadStart && g._reloadDur ? (Date.now() - g._reloadStart) / g._reloadDur : -1;
    const inspecting = !!g._inspectMode && t0 >= 0 && t0 < 1, reloading = !g._inspectMode && t0 >= 0 && t0 < 1;
    let size = 1, k4 = 1, k5 = 1, speed = 1, star = 0, axK = 0, lift = 0, labelK = 0, dotOn = false;
    if (eqT < 1.5) {                                                             // DIMENSIONAL INITIALIZATION
      eqT += dt; const e = eqT;
      size = ease(clamp01(e / 0.18)); k4 = ease(clamp01((e - 0.18) / 0.50)); k5 = ease(clamp01((e - 0.62) / 0.60));
      speed = 1.4 + 2 * (1 - k5);
      if (e >= 1.25 && !lockSfx) { lockSfx = true; try { playSoundEvent('hypercube_lock', { volume: 0.5, minGap: 0 }); } catch (x) {} }
    } else if (inspecting) {                                                     // THE FIFTH AXIS
      const u = t0;
      const show = u < 0.18 ? ease(u / 0.18) : u < 0.62 ? 1 : u < 0.80 ? 1 - ease((u - 0.62) / 0.18) : 0;
      const c = u < 0.62 ? 1 : u < 0.74 ? 1 - 0.85 * ease((u - 0.62) / 0.12) : u < 0.90 ? 0.15 + 0.85 * ease((u - 0.74) / 0.16) : 1;
      k4 = k5 = u < 0.62 ? 1 : u < 0.74 ? 1 - ease((u - 0.62) / 0.12) : u < 0.90 ? ease((u - 0.74) / 0.16) : 1;
      size = (1 + 1.5 * show) * c; lift = 0.026 * show;
      speed = u < 0.20 ? 1 : u < 0.58 ? 1 + 5 * ease((u - 0.20) / 0.38) : 2;
      axK = u < 0.12 ? 0 : u < 0.20 ? ease((u - 0.12) / 0.08) : u < 0.62 ? 1 : u < 0.70 ? 1 - ease((u - 0.62) / 0.08) : 0;
      star = u < 0.50 ? 0 : u < 0.56 ? ease((u - 0.50) / 0.06) : u < 0.60 ? 1 : u < 0.66 ? 1 - ease((u - 0.60) / 0.06) : 0;
      labelK = u > 0.80 && u < 0.97 ? (u < 0.84 ? (u - 0.80) / 0.04 : u > 0.94 ? (0.97 - u) / 0.03 : 1) : 0;
      if (u >= 0.80 && !intSfx) { intSfx = true; try { playSoundEvent('hypercube_lock', { volume: 0.8, minGap: 0 }); } catch (x) {} }
      if (u < 0.5) intSfx = false;
    } else if (reloading) {                                                      // DIMENSION COLLAPSE
      const u = t0; size = 1 - 0.97 * Math.pow(Math.sin(Math.PI * u), 2); dotOn = size < 0.16; speed = 1 + 3 * Math.sin(Math.PI * u);
    }
    aim += ((isADS && weaponModels[currentWeaponIdx] === g && !inspecting && !reloading ? 1 : 0) - aim) * (1 - Math.exp(-dt * 16));
    const age = now - shotAt, firing = age >= 0 && age < 0.26;
    phase += dt * speed;
    size *= 1 - aim * 0.82; core.position.y = CY - aim * 0.048 + lift;
    core.scale.setScalar(Math.max(0.001, size * (firing && age < 0.12 ? 1 + 0.25 * (1 - age / 0.12) : 1))); core.visible = size > 0.02 || dotOn;
    const pl = draw(phase, k4, k5, star, Math.max(star * 0.35, firing && age < 0.10 ? 1 : 0));
    glowMat.opacity = 0.20 + 0.10 * star + (firing ? 0.30 * (1 - age / 0.26) : 0) - 0.08 * (size > 1.5 ? 1 : 0);
    dot.visible = dotOn; if (dotOn) dot.scale.setScalar(2.4 + Math.sin(now * 40));
    for (let i = 0; i < 5; i++) {
      const m = axes[i]; m.visible = axK > 0.02; if (!m.visible) continue;
      shape.axis(i, pl, 1.9 * axK, ax); ax.multiplyScalar(U);
      const len = ax.length(); m.position.copy(ax).multiplyScalar(0.5); m.scale.set(1, Math.max(1e-4, len), 1);
      if (len > 1e-9) m.quaternion.setFromUnitVectors(up, dir.copy(ax).multiplyScalar(1 / len));
    }
    if (label) { label.visible = labelK > 0.02; if (label.visible) { label.material.opacity = labelK; label.position.y = 0.075 + 0.012 * (1 - labelK); } }
    // the shot: pink beams run along edges and converge on the muzzle, then a white beam
    for (const bm of beams) {
      bm.ln.visible = firing && age < 0.22;
      if (!bm.ln.visible) continue;
      const head = clamp01(age / 0.15) * 4, pos = bm.ln.geometry.attributes.position, pts = shape.pts, path = bm.path;
      const at = i => (i < 4 ? a.copy(pts[path[i]]).multiplyScalar(U) : a.copy(muzzle).divideScalar(Math.max(0.05, core.scale.x)));   // (the beams ride in the cage's own, scaled space)
      for (let i = 0; i < 5; i++) {
        const f = Math.min(i, head); const i0 = Math.floor(f), fr = f - i0;
        const p0 = at(Math.min(4, i0)).clone(), p1 = at(Math.min(4, i0 + 1));
        p0.lerp(p1, fr); pos.setXYZ(i, p0.x, p0.y, p0.z);
      }
      pos.needsUpdate = true; bm.ln.material.opacity = 1 - age / 0.24;
    }
    bolt.visible = firing && age > 0.12 && age < 0.22; if (bolt.visible) bolt.material.opacity = 0.9 * (1 - (age - 0.12) / 0.10);
  };
  g._calm();
  return g;
}

// Each looks incomplete or impossible: parts hang in the air round an empty centre. They share one small rig: a part is a group offset by a separation vector s from where
// it would sit if the weapon were whole (s = 0), drifting a few millimetres. snap pulls every part together (a shot), gap pushes them further apart (an inspect), pull draws
// them toward a point (the black hole). Everything is looks only: damage, handling and behaviour are the base weapon's.
function _floatRig(g) {
  const frags = [];
  return {
    frags,
    add(grp, s, opt = {}) { grp.position.copy(s); g.add(grp); frags.push({ g: grp, s: s.clone(), c: opt.c || null, ph: frags.length * 2.17 + 0.6, a: opt.a || 0.002, tag: opt.tag || '' }); return grp; },
    place(now, o = {}) {
      const live = 1 - (o.snap || 0);
      for (const f of frags) {
        const k = 1 + (o.gap || 0) + ((o.tags && o.tags[f.tag]) || 0);
        let x = f.s.x * k, y = f.s.y * k, z = f.s.z * k;
        if (o.pull && o.target && f.c) { x += (o.target.x - f.c.x - x) * o.pull; y += (o.target.y - f.c.y - y) * o.pull; z += (o.target.z - f.c.z - z) * o.pull; }
        const dx = Math.sin(now * 0.9 + f.ph) * f.a, dy = Math.sin(now * 1.3 + f.ph * 2) * f.a * 1.2, dz = Math.sin(now * 0.7 + f.ph * 3) * f.a;
        f.g.position.set((x + dx) * live, (y + dy) * live, (z + dz) * live);
        f.g.rotation.set(Math.sin(now * 0.8 + f.ph) * 0.01 * live, Math.sin(now * 0.6 + f.ph * 1.7) * 0.01 * live, Math.sin(now * 0.7 + f.ph * 2.3) * 0.012 * live);
      }
    },
  };
}

const _fsM = (c, sh = 120, sp = 0xffffff, em = 0) => new THREE.MeshPhongMaterial({ color: c, shininess: sh, specular: sp, emissive: em });

const _fsBox = (parent, mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; parent.add(m); return m; };

const _fsCyl = (parent, mat, r, h, x, y, z, seg = 12) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); parent.add(m); return m; };

const _GRIP_PTS = [[0.036,-0.028],[0.058,-0.048],[0.060,-0.096],[0.036,-0.104],[0.020,-0.056],[0.018,-0.032]];

function _fsFire(g, st) { const f = !!(g._flash && g._flash.visible); if (f && !st.was) st.fireK = 1; st.was = f; }

function _fsReload(g) { const t = g._reloadStart && g._reloadDur ? (Date.now() - g._reloadStart) / g._reloadDur : -1; return { t, insp: !!g._inspectMode && t >= 0 && t < 1, rel: !g._inspectMode && t >= 0 && t < 1 }; }

// 1. POINT OF NO RETURN (Andy's EVENT HORIZON; that name is already the AMR's mythic, so this one is on the SR-X): seven barrel rings that are not connected to anything, a tiny black hole turning in the receiver
function buildPointOfNoReturn() {
  const g = new THREE.Group(), rig = _floatRig(g);
  const dark = _fsM(0x241f3a, 140, 0x8a78c8), steel = _fsM(0x6a6498, 180, 0xe0d8ff), orange = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  _fsBox(g, dark, 0.040, 0.020, 0.230, 0, 0.032, 0.010); _fsBox(g, dark, 0.040, 0.020, 0.230, 0, -0.008, 0.010);                 // the receiver: two halves with the hole between them
  _fsBox(g, dark, 0.036, 0.052, 0.140, 0, 0.002, 0.250); _fsBox(g, steel, 0.040, 0.056, 0.012, 0, 0.002, 0.326);                  // stock + butt
  const grip = new THREE.Group(); g.add(grip);                                                                                         // (the grip + foregrip are where the hands are)
  { const sh = new THREE.Shape(); _GRIP_PTS.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath(); const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.028, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(0.014, 0, 0); grip.add(new THREE.Mesh(geo, dark)); }
  _fsBox(g, dark, 0.026, 0.044, 0.040, 0, -0.032, -0.090);
  _fsBox(g, steel, 0.018, 0.018, 0.120, 0, 0.052, 0.010); _fsBox(g, new THREE.MeshBasicMaterial({ color: 0xb36bff }), 0.012, 0.012, 0.004, 0, 0.052, -0.052);     // the optic
  const hole = new THREE.Group(); hole.position.set(0, 0.012, 0.020); g.add(hole);
  hole.add(new THREE.Mesh(new THREE.SphereGeometry(0.0105, 14, 10), new THREE.MeshBasicMaterial({ color: 0x000000 })));
  const disk = new THREE.Mesh(new THREE.TorusGeometry(0.0185, 0.0022, 6, 32), orange); disk.rotation.x = Math.PI / 2 - 0.3; hole.add(disk);
  const disk2 = new THREE.Mesh(new THREE.TorusGeometry(0.0140, 0.0016, 6, 28), new THREE.MeshBasicMaterial({ color: 0xffe0a0 })); disk2.rotation.x = Math.PI / 2 - 0.3; hole.add(disk2);
  hole.add(new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), new THREE.MeshBasicMaterial({ color: 0x9a52ff, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending })));
  for (let i = 0; i < 7; i++) {                                                                                                       // the barrel: seven rings, snapped together they would be one
    const ring = new THREE.Group(), tor = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0055, 8, 24), i % 2 ? steel : dark); ring.add(tor);
    const zHome = -0.120 - i * 0.030;
    tor.position.z = zHome; rig.add(ring, new THREE.Vector3(0, 0.012, -i * 0.022), { a: 0.0016, tag: 'ring', c: new THREE.Vector3(0, 0.012, zHome - i * 0.022) });
    tor.position.y = 0.012;
  }
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.470); g.add(flash);
  g._flash = flash; g._kickZ = 0.020; g._greebled = true; g._handDetailed = true;
  const st = { was: false, fireK: 0 };
  g._calm = () => { st.fireK = 0; rig.place(0, {}); };
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    _fsFire(g, st); st.fireK = Math.max(0, st.fireK - dt / 0.22);
    const R = _fsReload(g), pull = R.insp ? Math.sin(Math.PI * R.t) * 0.95 : 0;      // inspect: the hole drags the rings in, then lets go
    rig.place(now, { snap: Math.min(1, st.fireK * 3), pull, target: hole.position });
    disk.rotation.z += dt * 6; disk2.rotation.z -= dt * 9; hole.scale.setScalar(1 + 0.08 * Math.sin(now * 5) + (R.insp ? 0.25 * Math.sin(Math.PI * R.t) : 0));
  };
  rig.place(0, {}); g.position.set(0.12, -0.1, -0.25); return g;
}

// 2. SERAPHIM: a crossbow that is a pair of mechanical angel wings; no string, a bolt of gold light between them
function buildSeraphim() {
  const g = new THREE.Group(), white = _fsM(0xf2efe6, 160, 0xffffff), gold = _fsM(0xe0b040, 220, 0xfff0b0, 0x2a1a00), glow = new THREE.MeshBasicMaterial({ color: 0xffd060 });
  { const sh = new THREE.Shape(); [[-0.250,0.004],[-0.240,0.020],[0.040,0.022],[0.070,0.014],[0.140,0.016],[0.176,-0.004],[0.170,-0.038],[0.096,-0.042],[0.062,-0.030],[0.030,-0.086],[-0.004,-0.088],[0.004,-0.030],[-0.238,-0.014]].forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.030, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(0.015, 0, 0); g.add(new THREE.Mesh(geo, white)); }
  _fsBox(g, gold, 0.026, 0.010, 0.330, 0, 0.026, -0.090); _fsBox(g, gold, 0.006, 0.040, 0.030, 0, -0.026, -0.152); _fsBox(g, gold, 0.040, 0.026, 0.040, 0, 0.016, -0.232);
  const feathers = [], wings = [];
  const mk = (sd, i) => {
    const w = wings[sd > 0 ? 1 : 0] || (wings[sd > 0 ? 1 : 0] = (() => { const p = new THREE.Group(); p.position.set(sd * 0.040, 0.030, -0.200); g.add(p); p.userData.sd = sd; return p; })());
    for (let k = 0; k < 12; k++) {
      const th = -0.15 + (k / 11) * 1.9, L = 0.105 + 0.095 * Math.sin((k / 11) * Math.PI) + (k < 6 ? 0 : -0.015), f = new THREE.Group();
      const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.003, 0.018), k % 3 === 0 ? gold : white); m.position.set(L / 2, 0, 0); f.add(m);
      f.rotation.y = -sd * (Math.PI / 2 - th) * 0.0 + (sd > 0 ? -th : th + Math.PI); f.userData = { home: f.rotation.y, k };
      f.position.y = k * 0.0016; w.add(f); feathers.push({ f, sd, k, off: new THREE.Vector3((Math.sin(k * 12.9898 + sd) * 0.5), Math.sin(k * 78.233) * 0.5 + 0.3, Math.cos(k * 3.7 + sd) * 0.5) });
    }
  };
  mk(-1); mk(1);
  const bolt = new THREE.Group(); bolt.position.set(0, 0.036, -0.126); g.add(bolt);
  { const sh = _fsCyl(bolt, glow, 0.0036, 0.180, 0, 0, 0, 8); const hd = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.026, 6), glow); hd.rotation.x = -Math.PI / 2; hd.position.z = -0.100; bolt.add(hd);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffc040, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending })); halo.position.set(0, 0, 0.03); bolt.add(halo); }
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.034, -0.262); g.add(flash);
  g._flash = flash; g._kickZ = 0.006; g._greebled = true; g._handDetailed = true;
  const st = { was: false, fireK: 0, boltK: 1, spreadK: 0 };
  const pose = (now, fold, spread, scatter) => {
    for (const w of wings) w.rotation.set(0, 0, 0);
    for (const x of feathers) {
      const sd = x.sd; x.f.rotation.y = x.f.userData.home + sd * (-fold * 0.55 + spread * 0.35);
      x.f.position.set(x.off.x * scatter * 0.12, x.k * 0.0016 + x.off.y * scatter * 0.10 + Math.sin(now * 1.1 + x.k) * 0.0012, x.off.z * scatter * 0.12);
      x.f.rotation.z = x.off.y * scatter * 1.4;
    }
  };
  g._calm = () => { st.fireK = 0; st.boltK = 1; pose(0, 0, 0, 0); bolt.scale.setScalar(1); };
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    _fsFire(g, st); if (st.fireK === 1) st.boltK = 0; st.fireK = Math.max(0, st.fireK - dt / 0.30);
    const R = _fsReload(g);
    st.boltK = R.rel ? Math.min(1, Math.max(0, (R.t - 0.55) / 0.35)) : Math.min(1, st.boltK + dt * 2.2);          // the bolt forms between the wings again
    const fold = st.fireK > 0 ? Math.sin(Math.PI * (1 - st.fireK)) : 0, spread = R.rel ? Math.sin(Math.PI * R.t) : 0;
    const scatter = R.insp ? Math.sin(Math.PI * Math.min(1, R.t * 1.05)) : 0;                                      // inspect: dozens of loose feathers, then whole again
    pose(now, fold, spread, scatter);
    bolt.visible = st.boltK > 0.02; bolt.scale.set(Math.max(0.01, st.boltK), Math.max(0.01, st.boltK), Math.max(0.01, st.boltK));
  };
  pose(0, 0, 0, 0); g.position.set(0.12, -0.1, -0.25); return g;
}

// 3. CLOCKBREAKER: the cylinder is not there; six bullets orbit the gap, clock gears turn in the air, the hammer is a broken clock hand
function buildClockbreaker() {
  const g = new THREE.Group(), bronze = _fsM(0xb07a34, 160, 0xffe0a0), teal = _fsM(0x2a9a9a, 120, 0xa0ffff, 0x042a2a), brass = _fsM(0xe0c060, 220, 0xffffff), dark = _fsM(0x2a1c10, 60, 0x907050);
  _fsBox(g, bronze, 0.022, 0.044, 0.076, 0, 0.014, 0.020); _fsBox(g, bronze, 0.016, 0.010, 0.130, 0, 0.026, -0.098); _fsCyl(g, bronze, 0.0082, 0.130, 0, 0.012, -0.098, 14); _fsBox(g, dark, 0.004, 0.009, 0.004, 0, 0.036, -0.156);
  { const sh = new THREE.Shape(); [[0.052,0.004],[0.074,-0.020],[0.080,-0.086],[0.052,-0.098],[0.034,-0.040],[0.032,-0.004]].forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath(); const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.030, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(0.015, 0, 0); g.add(new THREE.Mesh(geo, dark)); }
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0034, 6, 12, Math.PI * 1.05), brass); guard.rotation.set(0, Math.PI / 2, -0.4); guard.position.set(0, -0.010, 0.026); g.add(guard);
  _fsBox(g, brass, 0.004, 0.014, 0.005, 0, -0.004, 0.026, 0.2);
  _fsBox(g, brass, 0.004, 0.030, 0.004, 0, 0.052, 0.062, 0.5);                               // the hammer: a broken clock hand
  _fsBox(g, brass, 0.004, 0.012, 0.004, 0, 0.066, 0.052, -0.4); { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.005, 10), brass); c.rotation.z = Math.PI / 2; c.position.set(0, 0.040, 0.066); g.add(c); }
  const orbit = new THREE.Group(); orbit.position.set(0, 0.012, -0.008); g.add(orbit);   // six bullets round an empty space
  for (let i = 0; i < 6; i++) { const b = new THREE.Group(); const a = i / 6 * Math.PI * 2; b.position.set(Math.cos(a) * 0.020, Math.sin(a) * 0.020, 0);
    _fsCyl(b, brass, 0.0046, 0.030, 0, 0, 0, 10); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0046, 0.010, 10), bronze); tip.rotation.x = -Math.PI / 2; tip.position.z = -0.020; b.add(tip); orbit.add(b); }
  const gears = [];
  const gear = (x, y, z, r, teeth, dir) => { const gr = new THREE.Group(); gr.position.set(x, y, z); const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.005, 20), teal); body.rotation.z = Math.PI / 2; gr.add(body);
    for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2, t = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.0055, 0.0055), brass); t.position.set(0, Math.sin(a) * (r + 0.002), Math.cos(a) * (r + 0.002)); t.rotation.x = -a; gr.add(t); }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.008, 8), brass); hub.rotation.z = Math.PI / 2; gr.add(hub); g.add(gr); gears.push({ g: gr, dir }); };
  gear(-0.046, 0.048, -0.030, 0.018, 12, 1); gear(0.046, 0.044, -0.026, 0.014, 10, -1); gear(-0.046, -0.014, 0.010, 0.012, 9, -1); gear(0.046, -0.012, 0.014, 0.016, 11, 1);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.172); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  const st = { was: false, fireK: 0, ang: 0, target: 0 };
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    const f = !!(g._flash && g._flash.visible); if (f && !st.was) st.target += Math.PI / 3; st.was = f;
    const R = _fsReload(g);
    let speed = 1;                                                                         // gears turn
    if (R.rel) speed = -3.2 * Math.sin(Math.PI * R.t);                                      // reload: time runs backwards
    if (R.insp) speed = (R.t > 0.28 && R.t < 0.62) ? 0 : (R.t >= 0.62 ? Math.min(1, (R.t - 0.62) / 0.12) : 1 - Math.min(1, (0.28 - R.t) / 0.1) * 0);   // inspect: every gear stops at once, then runs again
    for (const x of gears) x.g.rotation.x += x.dir * dt * 1.3 * speed;
    st.ang += (st.target - st.ang) * Math.min(1, dt * 14) + (R.rel ? -dt * 5 * Math.sin(Math.PI * R.t) : 0.35 * dt * (R.insp && R.t > 0.28 && R.t < 0.62 ? 0 : 1));
    orbit.rotation.z = st.ang;
  };
  g.position.set(0.12, -0.1, -0.25); return g;
}

// 5. FRACTURED REALITY: a katana whose blade is twelve disconnected mirror shards
function buildFracturedKatana() {
  const g = new THREE.Group(), rig = _floatRig(g), dark = _fsM(0x14141a, 80, 0x707080), gold = _fsM(0xc0a050, 200, 0xffffff);
  _fsCyl(g, dark, 0.0105, 0.160, 0, 0, 0.150, 10); _fsCyl(g, gold, 0.040, 0.008, 0, 0, 0.060, 16);
  const tints = [0xeaf6ff, 0xfff0f6, 0xf0fff6, 0xf4f0ff, 0xfffaee, 0xeefaff], shards = [];
  for (let i = 0; i < 12; i++) {
    const L = 0.026, zc = 0.030 - (i + 0.5) * 0.030, w = 0.020 - i * 0.0006;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, w + 0.010, L), new THREE.MeshPhongMaterial({ color: tints[i % 6], shininess: 400, specular: 0xffffff, emissive: 0x5a6e88 }));
    m.position.set(0, 0.002, zc); const grp = new THREE.Group(); grp.add(m);
    rig.add(grp, new THREE.Vector3((Math.sin(i * 7.1) * 0.5) * 0.004, Math.cos(i * 3.3) * 0.004, -i * 0.0022), { a: 0.0012, c: new THREE.Vector3(0, 0.002, zc) }); shards.push({ grp, zc, i });
  }
  g._fractureShards = shards.length;
  const hilt = new THREE.Vector3(0, 0, 0.070);
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    const ins = (typeof itemInspect !== 'undefined' && itemInspect && itemInspect.model === g) ? Math.min(1, (performance.now() - itemInspect.t0) / itemInspect.ms) : -1;
    const k = ins >= 0 ? Math.sin(Math.PI * Math.min(1, Math.max(0, (ins - 0.08) / 0.84))) : 0;       // inspect: the blade comes apart, orbits the hilt, comes back
    rig.place(now, { gap: k * 0.6 });
    for (const s of shards) {
      if (k <= 0) continue;
      const a = now * 3.2 + s.i * (Math.PI * 2 / 12), r = 0.045 * k;
      s.grp.position.x = Math.cos(a) * r; s.grp.position.y = Math.sin(a) * r; s.grp.position.z = (s.zc - hilt.z) * (1 - k) * 0.0 + (hilt.z - s.zc) * k * 0.85;
      s.grp.rotation.z = a;
    }
  };
  g.position.set(0.12, -0.1, -0.25); return g;
}

// 6. THE PUPPETMASTER: six barrels hang round an empty centre on thin red strings from a ring above; they spin round the centre without touching
function buildPuppetmaster() {
  const g = buildMinigun(), cl = g._barrelCluster;
  while (cl.children.length) { const c = cl.children[0]; cl.remove(c); }                       // no clamps, no hub: the barrels float
  const dark = _fsM(0x2a2a34, 200, 0xe0e0ff), redM = new THREE.MeshBasicMaterial({ color: 0xff2a3a }), ringM = _fsM(0x1c1c24, 180, 0xff8a8a, 0x300408);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, b = new THREE.Mesh(new THREE.CylinderGeometry(0.0088, 0.0088, 0.300, 10), dark); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * 0.024, Math.sin(a) * 0.024, 0); cl.add(b);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0102, 0.0102, 0.018, 10), redM); tip.rotation.x = Math.PI / 2; tip.position.set(Math.cos(a) * 0.024, Math.sin(a) * 0.024, -0.141); cl.add(tip); }
  const ring = new THREE.Group(); ring.position.set(0, 0.125, -0.190); g.add(ring);                 // the controller, hovering above
  { const t = new THREE.Mesh(new THREE.TorusGeometry(0.060, 0.0045, 8, 36), ringM); t.rotation.x = Math.PI / 2; ring.add(t); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, n = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), redM); n.position.set(Math.cos(a) * 0.060, 0, Math.sin(a) * 0.060); ring.add(n); } }
  const strings = []; for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 1, 4), redM); g.add(s); strings.push(s); }
  const up = new THREE.Vector3(0, 1, 0), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(), dir = new THREE.Vector3();
  let slack = 0, drop = 0;
  const strWire = () => {
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, b = a + cl.rotation.z;
      p0.set(Math.cos(a) * 0.060, ring.position.y, ring.position.z + Math.sin(a) * 0.060);        // a node on the ring
      p1.set(Math.cos(b) * 0.024, cl.position.y + Math.sin(b) * 0.024 - drop, cl.position.z);
      dir.subVectors(p1, p0); const len = dir.length(); strings[i].position.copy(p0).addScaledVector(dir, 0.5);
      strings[i].quaternion.setFromUnitVectors(up, dir.multiplyScalar(1 / Math.max(1e-6, len))); strings[i].scale.set(slack > 0.3 ? 0.4 : 1, len, slack > 0.3 ? 0.4 : 1);
    }
  };
  const baseTick = g._tick;
  g._tick = (dt, now, assembling) => {
    if (baseTick) baseTick(dt, now, assembling);
    if (assembling) { strWire(); return; }
    const R = _fsReload(g);
    if (R.insp) { slack = R.t > 0.25 && R.t < 0.62 ? 1 : 0; const f = R.t < 0.25 ? 0 : R.t < 0.62 ? Math.min(1, (R.t - 0.25) / 0.2) : Math.max(0, 1 - (R.t - 0.62) / 0.08); drop = 0.012 * f; } else { slack = 0; drop = 0; }
    cl.position.y = (cl._homeY != null ? cl._homeY : (cl._homeY = cl.position.y)) - drop;
    ring.rotation.y = Math.sin(now * 0.7) * 0.05; strWire();
  };
  g.position.set(0.12, -0.1, -0.25); return g;
}

// It is the Minigun's own model underneath (the spinning cluster, the belt's rounds, the reload and fire timing all belong to the base gun); only what you see is new.
// Idle, each stem turns on its own toward the nearest enemy like a hungry snake; firing, the mouths snap and the bud opens; reload grows roots across it.
function _hgNearestEnemy() {                                   // a world position, or null: the closest living enemy within 45 m
  const me = camera.position; let best = null, bd = 45 * 45;
  const consider = (x, y, z) => { const d = (x - me.x) ** 2 + (z - me.z) ** 2; if (d < bd) { bd = d; best = { x, y, z }; } };
  try {
    const mine = localEntityTeam(myId);
    for (const b of gameBots) if (!b.dead && b.team && b.team !== mine) consider(b.x, (b.y || 0) + 1.2, b.z);
    for (const [id, m] of Object.entries(remoteMeshes)) { const p = players[id]; if (id === myId || !m.visible || !p || p.dead || p.isBot) continue; if (localEntityTeam(id) !== mine) consider(m.position.x, m.position.y + 1.2, m.position.z); }
  } catch (e) {}
  return best;
}

function buildHungryGarden() {
  const g = buildMinigun(), cl = g._barrelCluster;
  const M = (c, sh = 30, sp = 0x223322, em = 0) => new THREE.MeshPhongMaterial({ color: c, shininess: sh, specular: sp, emissive: em, side: THREE.DoubleSide });
  const bark = M(0x3b2a1a, 12), stemM = M(0x2f6a26, 22, 0x4a8a3a), leaf = M(0x23602a, 20, 0x5aa04a), lining = M(0xb02a5e, 40, 0xff80b0, 0x2a0414), mouthM = M(0x7a0a2a, 30, 0xff6080, 0x240006),
        thornM = M(0xe8dfb0, 60, 0xffffff), pod = M(0x6aa83a, 40, 0xc8ff90, 0x0a1a04), seed = M(0xe8d7a0, 50, 0xffffff), vine = M(0x4a3a20, 10), rootM = M(0x6b4a28, 8);
  // the body and everything bolted to it is bark; the belt (the Minigun's 'ammo' rounds) becomes seed pods; the barrels are rebuilt below
  const ammo = g._parts && g._parts.ammo, inCl = o => { for (let p = o; p; p = p.parent) if (p === cl) return true; return false; }, inAmmo = o => { for (let p = o; p; p = p.parent) if (p === ammo) return true; return false; };
  g.traverse(o => { if (!o.isMesh || o === g._flash || inCl(o)) return; if (!inAmmo(o)) o.material = bark; });
  if (ammo) { let i = 0; ammo.traverse(o => { if (o.isMesh) { o.material = [pod, seed, vine][i++ % 3]; } }); }
  while (cl.children.length) cl.remove(cl.children[0]);
  // ── six stems, each with a mouth ──
  const stems = [], BASE_Z = 0.14, LEN = 0.30;
  const Q = new THREE.Quaternion(), FWD = new THREE.Vector3(0, 0, -1);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, bx = Math.cos(a) * 0.026, by = Math.sin(a) * 0.026;
    const piv = new THREE.Group(); piv.position.set(bx, by, BASE_Z - 0.0);                // the stem turns about its rear end
    const geo = new THREE.CylinderGeometry(0.0072, 0.0104, LEN, 8); const stem = new THREE.Mesh(geo, stemM); stem.rotation.x = Math.PI / 2; stem.position.z = -LEN / 2; stem.castShadow = true; piv.add(stem);
    for (let k = 0; k < 9; k++) {                                                          // thorns, pointing out along the stem
      const th = new THREE.Mesh(new THREE.ConeGeometry(0.0026, 0.0095, 5), thornM), ang = k * 2.4 + i, z = -0.03 - k * 0.028;
      th.position.set(Math.cos(ang) * 0.009, Math.sin(ang) * 0.009, z); th.lookAt(th.position.x * 3, th.position.y * 3, z - 0.004); th.rotateX(Math.PI / 2); piv.add(th);
    }
    const jaws = [];                                                                       // the mouth: an upper and a lower jaw hinged at the stem's tip, with little teeth
    for (const s of [1, -1]) {
      const hinge = new THREE.Group(); hinge.position.set(0, 0, -LEN); piv.add(hinge);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.0150, 0.0036, 0.026), mouthM); jaw.position.set(0, s * 0.0034, -0.013); hinge.add(jaw);
      for (let t = -1; t <= 1; t++) { const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.0021, 0.0070, 4), thornM); tooth.position.set(t * 0.0048, s * 0.0034 - s * 0.0034, -0.025); tooth.rotation.x = Math.PI / 2; tooth.position.y = s * -0.0006; hinge.add(tooth); }
      jaws.push([hinge, s]);
    }
    cl.add(piv); stems.push({ piv, jaws, q: new THREE.Quaternion(), k: 2.4 + i * 0.55, ph: i * 1.31 });
  }
  cl.children.forEach(c => { c.position.z += 0; });
  // the hub the stems grow out of: a knot of root and bark at the rear
  const knot = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.034, 0.030, 12), bark); knot.rotation.x = Math.PI / 2; knot.position.z = BASE_Z + 0.010; cl.add(knot);
  // ── the flower bud: eight petals folded round the body, opening when it fires ──
  const petals = [], L = 0.17;
  const sh = new THREE.Shape(); [[-0.019, 0], [-0.025, 0.06], [-0.012, 0.135], [0, L], [0.012, 0.135], [0.025, 0.06], [0.019, 0]].forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath();
  const pgeo = new THREE.ExtrudeGeometry(sh, { depth: 0.0022, bevelEnabled: false }); pgeo.rotateX(-Math.PI / 2);
  const lgeo = pgeo.clone(); lgeo.scale(0.72, 1, 0.82);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.2, pg = new THREE.Group(); pg.rotation.z = a - Math.PI / 2; pg.position.set(Math.cos(a) * 0.050, Math.sin(a) * 0.050 + 0.004, 0.125);
    const hinge = new THREE.Group(); pg.add(hinge);
    const out = new THREE.Mesh(pgeo, leaf); hinge.add(out); const inn = new THREE.Mesh(lgeo, lining); inn.position.y = -0.0024; hinge.add(inn);
    g.add(pg); petals.push({ hinge, ph: i * 0.9 });
  }
  // ── roots: they crawl over the body on a reload, and are gone again by the end ──
  const roots = [];
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2, pts = [];
    for (let k = 0; k <= 8; k++) { const s = k / 8, th = a + s * 1.6 * (i % 2 ? 1 : -1); pts.push(new THREE.Vector3(Math.cos(th) * (0.058 - s * 0.006) * 1.0, Math.sin(th) * 0.058 + 0.004, 0.14 - s * 0.19 + Math.sin(s * 9 + i) * 0.006)); }
    const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 36, 0.0034 - (i % 3) * 0.0004, 5, false), r = new THREE.Mesh(tg, rootM); r.userData.total = tg.index.count; tg.setDrawRange(0, 0); g.add(r); roots.push(r);
  }
  const st = { was: false, fireK: 0, open: 0, jawK: 0, enemy: null, nextLook: 0 };
  const smooth = (cur, to, k, dt) => cur + (to - cur) * (1 - Math.exp(-k * dt));
  const tgt = new THREE.Vector3(), dir = new THREE.Vector3(), tq = new THREE.Quaternion(), idq = new THREE.Quaternion();
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    const f = !!(g._flash && g._flash.visible); if (f) st.fireK = 1; st.fireK = Math.max(0, st.fireK - dt / 0.16);
    const firing = st.fireK > 0, R = _fsReload(g);
    // the bud: shut when it is quiet, open while it fires, wide open for an inspect
    st.open = smooth(st.open, firing || R.insp ? (R.insp ? 1 : 0.5) : 0, firing ? 14 : 3, dt);
    for (const p of petals) p.hinge.rotation.x = -0.20 + st.open * 1.10 + Math.sin(now * 2 + p.ph) * 0.03;
    // the mouths: snapping while it fires, a slow hungry working of the jaws otherwise, one after another in an inspect
    for (let i = 0; i < 6; i++) {
      const S = stems[i], snap = firing ? 0.5 * Math.abs(Math.sin(now * 40 + i * 1.7)) : R.insp ? Math.max(0, Math.sin(now * 5 - i * 1.1)) * 0.55 : 0.07 + 0.07 * Math.sin(now * 1.7 + S.ph);
      for (const [h, s] of S.jaws) h.rotation.x = -s * snap * 1.5;                           // (upper jaw lifts, lower drops)
    }
    // the stems turn toward the nearest enemy, each at its own pace; straight ahead while it fires; toward you in an inspect
    if (now > st.nextLook) { st.enemy = _hgNearestEnemy(); st.nextLook = now + 0.15; }
    const aim = firing ? null : R.insp ? 'you' : st.enemy;
    if (aim) { if (aim === 'you') tgt.set(0, 0.10, 0.5); else { tgt.set(aim.x, aim.y, aim.z); cl.worldToLocal(tgt); } }
    for (let i = 0; i < 6; i++) {
      const S = stems[i];
      if (aim) {
        dir.copy(tgt).sub(S.piv.position).normalize(); const ang = Math.acos(Math.max(-1, Math.min(1, dir.dot(FWD))));
        tq.setFromUnitVectors(FWD, dir); if (ang > 0.42) tq.slerp(idq, 1 - 0.42 / ang);                  // (never further than ~24 degrees from straight: it must stay in view)
        const wob = Math.sin(now * 2.1 + S.ph) * 0.05; tq.multiply(Q.setFromEuler(new THREE.Euler(wob, wob * 0.7, 0)));
        S.q.slerp(tq, 1 - Math.exp(-S.k * dt));
      } else {
        const sway = new THREE.Euler(Math.sin(now * 0.9 + S.ph) * 0.05, Math.cos(now * 0.7 + S.ph * 1.3) * 0.05, 0);
        tq.setFromEuler(firing ? new THREE.Euler(0, 0, 0) : sway); S.q.slerp(tq, 1 - Math.exp(-(firing ? 16 : 2) * dt));
      }
      S.piv.quaternion.copy(S.q);
    }
    // the roots: grow in over the first of a reload, wither away at the end
    const grow = R.rel ? (R.t < 0.7 ? R.t / 0.7 : Math.max(0, 1 - (R.t - 0.7) / 0.3)) : 0;
    for (let i = 0; i < roots.length; i++) { const r = roots[i], k = Math.max(0, Math.min(1, grow * 1.25 - i * 0.04)); r.geometry.setDrawRange(0, Math.floor(r.userData.total * k / 3) * 3); r.visible = k > 0.01; }
  };
  g._calm = () => { st.fireK = 0; for (const p of petals) p.hinge.rotation.x = -0.20; for (const S of stems) { S.q.identity(); S.piv.quaternion.identity(); } for (const r of roots) r.visible = false; };
  g._calm();
  g.position.set(0.12, -0.1, -0.25); return g;
}

// The stock AK-20 is underneath (same damage, recoil and accuracy: purely cosmetic). Firing leaves purple glitch trails behind the rounds; a reload makes the magazine come apart into pixels and rebuild itself;
// the inspect breaks the whole rifle into floating pieces and snaps it back; an elimination glitches the body into holographic cubes. The screen reads  ERROR 404: REALITY NOT FOUND.
function buildGlitchedRealityAK() {
  const g = buildAK20(true), rnd = (() => { let s = 7707; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const inFlash = o => { for (let p = o; p; p = p.parent) if (p === g._flash) return true; return false; };
  g.traverse(o => {                                              // matte black the whole stock rifle (clone first: the finishes are shared)
    if (!o.isMesh || !o.material || inFlash(o)) return;
    const dk = m => { if (!m || m.isMeshBasicMaterial || !m.color) return m; const c = m.clone(); c.color.multiplyScalar(0.34); if ('shininess' in c) c.shininess = 8; if (c.specular) c.specular.multiplyScalar(0.12); return c; };
    o.material = Array.isArray(o.material) ? o.material.map(dk) : dk(o.material);
  });
  const purple = new THREE.MeshBasicMaterial({ color: 0xa04bff }), cyan = new THREE.MeshBasicMaterial({ color: 0x2bf0ff }), white = new THREE.MeshBasicMaterial({ color: 0xf4eaff });
  const add = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
  const seg = (mat, x, y0, z0, y1, z1, th = 0.0016) => {         // a thin line in a flank's plane (x fixed), from (z0,y0) to (z1,y1)
    const dz = z1 - z0, dy = y1 - y0, L = Math.hypot(dz, dy); return gpBox(g, mat, th, th, L, x, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(-dy, dz), 0, 0);
  };
  // ── the cracks: jagged purple fractures running over both flanks, with branches ──
  const cracks = [];
  for (const sd of [-1, 1]) {
    const x = sd * 0.0264;
    for (const [z0, y0, n] of [[-0.12, 0.034, 9], [0.02, -0.004, 8], [0.17, 0.024, 6], [-0.34, 0.012, 7]]) {
      let z = z0, y = y0;
      for (let i = 0; i < n; i++) {
        const nz = z + 0.014 + rnd() * 0.022, ny = Math.max(-0.016, Math.min(0.040, y + (rnd() - 0.5) * 0.030));
        cracks.push(seg(purple, x, y, z, ny, nz, 0.0018));
        if (rnd() < 0.4) cracks.push(seg(purple, x, ny, nz, ny + (rnd() - 0.5) * 0.026, nz + 0.008 + rnd() * 0.012, 0.0012));
        z = nz; y = ny;
      }
    }
  }
  // ── the cyan circuitry: right-angled traces that flicker at random ──
  const circ = [];
  for (const sd of [-1, 1]) {
    const x = sd * 0.0265;
    for (const [z0, y0] of [[-0.05, 0.046], [0.08, 0.040], [-0.26, 0.026], [0.20, 0.004]]) {
      let z = z0, y = y0;
      for (let i = 0; i < 4; i++) { const horizontal = i % 2 === 0, nz = horizontal ? z + 0.016 + rnd() * 0.020 : z, ny = horizontal ? y : y + (rnd() < 0.5 ? -1 : 1) * (0.006 + rnd() * 0.008);
        circ.push(seg(cyan, x, y, z, ny, nz, 0.0012)); const node = gpBox(g, cyan, 0.0026, 0.0026, 0.0026, x, ny, nz); circ.push(node); z = nz; y = ny; }
    }
  }
  // ── the pixels floating round it ──
  const frags = new THREE.Group(); frags.userData.eqFx = true; g.add(frags);
  const bits = [];
  for (let i = 0; i < 26; i++) {
    const s = 0.005 + rnd() * 0.007, m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), add([0xa04bff, 0x2bf0ff, 0xf4eaff, 0xff2bd6][i % 4]));
    const base = new THREE.Vector3((rnd() - 0.5) * 0.17, (rnd() - 0.35) * 0.15, (rnd() - 0.5) * 0.62 - 0.08); frags.add(m); bits.push({ m, base, ph: rnd() * 6.28, sp: 0.6 + rnd() * 1.4, amp: 0.006 + rnd() * 0.012 });
  }
  // ── the tiny screen: ERROR 404: REALITY NOT FOUND (on the left flank, the side you see) ──
  let screenTex = null, screenCtx = null;
  const drawScreen = (glitch) => {
    if (!screenCtx) return; const x = screenCtx, W = 256, H = 64;
    x.fillStyle = '#04050a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#2bf0ff'; x.lineWidth = 2; x.strokeRect(1, 1, W - 2, H - 2);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 22px "Courier New", monospace'; x.fillStyle = '#ff3a5c'; x.fillText('ERROR 404:', W / 2, 20);
    x.font = 'bold 17px "Courier New", monospace'; x.fillStyle = '#2bf0ff'; x.fillText('REALITY NOT FOUND', W / 2, 45);
    if (glitch) for (let i = 0; i < 4; i++) { const y = Math.floor(Math.random() * (H - 8)), h = 3 + Math.floor(Math.random() * 7), dx = Math.floor((Math.random() - 0.5) * 36); x.drawImage(screenCtx.canvas, 0, y, W, h, dx, y, W, h); if (Math.random() < 0.4) { x.fillStyle = Math.random() < 0.5 ? '#a04bff' : '#2bf0ff'; x.fillRect(Math.random() * W, y, 8 + Math.random() * 40, 2); } }
    screenTex.needsUpdate = true;
  };
  try { const c = document.createElement('canvas'); c.width = 256; c.height = 64; screenCtx = c.getContext('2d'); screenTex = new THREE.CanvasTexture(c); } catch (e) { screenTex = null; }
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.0155), new THREE.MeshBasicMaterial({ map: screenTex, color: screenTex ? 0xffffff : 0xff3a5c, side: THREE.DoubleSide }));
  screen.position.set(-0.0268, 0.0165, 0.062); screen.rotation.y = -Math.PI / 2; g.add(screen);
  gpBox(g, _skM(0x0a0a10, 40, 0x303040), 0.0020, 0.0185, 0.066, -0.0252, 0.0165, 0.062);       // its bezel
  drawScreen(false);
  // ── the reload: the magazine comes apart into pixels and rebuilds ──
  const mag = () => g._parts && g._parts.magazine;
  const magC = new THREE.Vector3(0, -0.07, -0.05);
  try { g.updateMatrixWorld(true); const m = mag(); if (m) { const bb = new THREE.Box3().setFromObject(m); if (isFinite(bb.min.x)) g.worldToLocal(bb.getCenter(magC)); } } catch (e) {}
  const NC = 56, cgeo = new THREE.BoxGeometry(0.0085, 0.0085, 0.0085), cloud = new THREE.InstancedMesh(cgeo, add(0xa04bff), NC); cloud.frustumCulled = false; cloud.visible = false; cloud.userData.eqFx = true; g.add(cloud);
  const home = [], away = [], tmp = new THREE.Object3D(); for (let i = 0; i < NC; i++) { home.push(new THREE.Vector3(magC.x + (rnd() - 0.5) * 0.030, magC.y + (rnd() - 0.5) * 0.095, magC.z + (rnd() - 0.5) * 0.050)); const d = new THREE.Vector3(rnd() - 0.5, rnd() * 0.3 - 0.4, rnd() - 0.5).normalize().multiplyScalar(0.05 + rnd() * 0.09); away.push(home[i].clone().add(d)); }
  // ── the inspect: every piece floats off, turning, and snaps back ──
  let pieces = null, inspecting = false, snapFlash = 0;
  const gatherPieces = () => {
    pieces = [];
    for (const c of g.children) {
      if (c === g._flash || c === frags || c === cloud || c.userData.eqFx || inFlash(c)) continue;
      let hand = !!c.userData.vmHand; c.traverse(o => { if (o.userData && o.userData.vmHand) hand = true; }); if (hand) continue;
      const p = c.position.clone(), centre = new THREE.Vector3(0, 0.0, -0.10), dir = p.clone().sub(centre); if (dir.lengthSq() < 1e-6) dir.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5); dir.normalize();
      pieces.push({ c, p, r: c.rotation.clone(), off: dir.multiplyScalar(0.05 + rnd() * 0.12).add(new THREE.Vector3((rnd() - 0.5) * 0.05, (rnd() - 0.2) * 0.07, (rnd() - 0.5) * 0.05)), spin: new THREE.Vector3((rnd() - 0.5) * 2.4, (rnd() - 0.5) * 2.4, (rnd() - 0.5) * 2.4), ph: rnd() * 6.28 });
    }
  };
  const restore = () => { if (pieces) for (const q of pieces) { q.c.position.copy(q.p); q.c.rotation.copy(q.r); } };
  let acc = 0, scrAcc = 0, glitchHold = 0;
  g._calm = () => { restore(); inspecting = false; cloud.visible = false; const m = mag(); if (m) m.visible = true; for (const c of cracks) c.visible = true; for (const c of circ) c.visible = true; };
  g._tick = (dt, now, assembling) => {
    if (assembling) { frags.visible = false; return; } frags.visible = true;
    const R = _fsReload(g);
    // flicker: the cracks pulse, the circuitry blinks in and out at random
    acc += dt; if (acc > 0.07) { acc = 0; for (const c of circ) if (rnd() < 0.10) c.visible = rnd() > 0.40; const pu = 0.65 + 0.35 * Math.sin(now * 7) * Math.sin(now * 3.1); purple.color.setRGB(0.63 * pu + 0.1, 0.29 * pu, 1.0 * pu); }
    scrAcc += dt; glitchHold = Math.max(0, glitchHold - dt); if (scrAcc > (glitchHold > 0 ? 0.05 : 0.45)) { scrAcc = 0; if (glitchHold <= 0 && rnd() < 0.3) glitchHold = 0.35; drawScreen(glitchHold > 0 || rnd() < 0.2); }
    for (const b of bits) { b.m.position.set(b.base.x + Math.sin(now * b.sp + b.ph) * b.amp, b.base.y + Math.sin(now * b.sp * 1.3 + b.ph * 2) * b.amp, b.base.z + Math.cos(now * b.sp * 0.8 + b.ph) * b.amp); b.m.rotation.set(now * b.sp, now * b.sp * 0.7, 0); b.m.visible = rnd() > 0.04; }
    // reload: the magazine comes apart into pixels, hangs in the air, and rebuilds
    const m = mag();
    if (R.rel) {
      const t = R.t, out = Math.max(0, Math.min(1, (t - 0.10) / 0.28)), back = Math.max(0, Math.min(1, (t - 0.52) / 0.30)), k = out * (1 - back);
      if (m) m.visible = t < 0.12 || t > 0.86;
      cloud.visible = t > 0.10 && t < 0.88;
      if (cloud.visible) for (let i = 0; i < NC; i++) { const a = home[i], b = away[i], kk = Math.max(0, Math.min(1, k * 1.25 - (i % 7) * 0.03)); tmp.position.set(a.x + (b.x - a.x) * kk + Math.sin(now * 9 + i) * 0.002 * kk, a.y + (b.y - a.y) * kk, a.z + (b.z - a.z) * kk); tmp.rotation.set(now * 3 + i, now * 2, i); tmp.scale.setScalar(0.5 + 0.7 * kk); tmp.updateMatrix(); cloud.setMatrixAt(i, tmp.matrix); }
      cloud.instanceMatrix.needsUpdate = true;
    } else { cloud.visible = false; if (m && !m.visible) m.visible = true; }
    // inspect: the rifle breaks into floating pieces, then snaps back together
    if (R.insp) {
      if (!inspecting) { inspecting = true; if (!pieces) gatherPieces(); }
      const t = R.t, k = Math.sin(Math.PI * Math.max(0, Math.min(1, (t - 0.08) / 0.78))) ** 1.3, snap = t > 0.82 && t < 0.9;
      for (const q of pieces) { q.c.position.set(q.p.x + q.off.x * k + Math.sin(now * 2 + q.ph) * 0.004 * k, q.p.y + q.off.y * k + Math.cos(now * 1.7 + q.ph) * 0.004 * k, q.p.z + q.off.z * k); q.c.rotation.set(q.r.x + q.spin.x * k * 0.5, q.r.y + q.spin.y * k * 0.5, q.r.z + q.spin.z * k * 0.5); }
      if (snap && !snapFlash) { snapFlash = 1; try { playSoundEvent('snapin', { volume: 0.5, minGap: 100 }); } catch (e) {} } if (!snap) snapFlash = 0;
    } else if (inspecting) { inspecting = false; restore(); }
  };
  return g;
}

// 🪤 Crossbow -> Mousetrap. A spring bar that really snaps, and cheese on the catch.
function buildMousetrap() {
  const g = new THREE.Group();
  const wood = _skM(0xc89a58, 70, 0xf0d098), steel = _skM(0xb8bcc4, 200, 0xffffff), dark = _skM(0x3a2a18, 60, 0x8a7a60);
  const cheese = _skM(0xf2c230, 80, 0xfff0a0), hole = _skM(0xc89a10, 40, 0xffe080), grip = _skM(0x5a3a1a, 70, 0xc0a070);
  gpBox(g, wood, 0.060, 0.012, 0.250, 0, 0, -0.060);                     // the base
  gpBox(g, dark, 0.010, 0.003, 0.200, 0, 0.0075, -0.085);                // the groove
  gpCyl(g, steel, 0.0035, 0.0035, 0.190, 8, 0, 0.0115, -0.085);          // the bolt
  gpCyl(g, steel, 0.0005, 0.0045, 0.022, 8, 0, 0.0115, -0.191);          // and its head
  gpBox(g, steel, 0.026, 0.002, 0.030, 0, 0.007, -0.120);                // the catch plate
  gpBox(g, cheese, 0.024, 0.010, 0.026, 0, 0.012, -0.120);               // the cheese
  gpBox(g, hole, 0.006, 0.0105, 0.006, 0.006, 0.0125, -0.126);
  gpBox(g, hole, 0.005, 0.0105, 0.005, -0.006, 0.0125, -0.114);
  [-1, 1].forEach(sd => {
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.0075, 0.0018, 6, 12), steel);
    coil.rotation.y = Math.PI / 2; coil.position.set(sd * 0.0155, 0.011, 0.040); g.add(coil);
    gpBox(g, steel, 0.003, 0.004, 0.012, sd * 0.024, 0.008, 0.052);      // the staples
  });
  const REST = 1.0;
  let ham;
  gpPart(g, 'main', () => {                                              // the bar, hinged at the back
    ham = new THREE.Group(); ham.position.set(0, 0.012, 0.040); ham.rotation.x = REST; g.add(ham);
    [-1, 1].forEach(sd => gpCyl(ham, steel, 0.003, 0.003, 0.200, 6, sd * 0.022, 0, -0.100));
    gpCyl(ham, steel, 0.003, 0.003, 0.048, 6, 0, 0, -0.200, 0, Math.PI / 2);
    gpCyl(ham, steel, 0.003, 0.003, 0.048, 6, 0, 0, 0, 0, Math.PI / 2);
  }, { x: 0, y: 0.012, z: 0.040 });
  _skGrip(g, grip, -0.006);
  g._snap = 0;
  g._onFire = () => { g._snap = 1; };
  g._tick = (dt) => {
    g._snap = Math.max(0, g._snap - dt * 1.6);
    const sn = g._snap;
    ham.rotation.x = sn > 0.72 ? REST * (1 - (1 - sn) / 0.28) : sn > 0.5 ? 0 : REST * (1 - sn / 0.5);
  };
  return _skFinish(g, -0.204, 0.012, 0.018);
}

// 🎺 Lever Rifle -> Trombone. The bell is the barrel; reloading is three long pulls on the slide.
function buildTrombone() {
  const g = new THREE.Group();
  const brass = new THREE.MeshPhongMaterial({color:0xd6a344,shininess:235,specular:0xfff1cf});
  const steel = new THREE.MeshPhongMaterial({color:0xdce2e8,shininess:250,specular:0xffffff});
  const warm = new THREE.MeshPhongMaterial({color:0x9c702d,shininess:150,specular:0xf9d78d});
  const bellM = new THREE.MeshPhongMaterial({color:0xe0af4d,shininess:240,specular:0xfff6dc,emissive:0xffa629,emissiveIntensity:0});
  const tube=(points,radius,material=brass)=>{
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal');
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(path,48,radius,12,false),material);
    mesh.castShadow=true;g.add(mesh);return mesh;
  };
  const ring=(radius,thickness,x,y,z,material=steel)=>{
    const mesh=new THREE.Mesh(new THREE.TorusGeometry(radius,thickness,8,48),material);
    mesh.position.set(x,y,z);g.add(mesh);return mesh;
  };
  // The profile returns along the inside wall, leaving the bell genuinely hollow.
  const profile=[];
  for(let i=0;i<=24;i++){const t=i/24;profile.push(new THREE.Vector2(.011+ .052*Math.pow(t,3),t*.170));}
  for(let i=24;i>=0;i--){const t=i/24;profile.push(new THREE.Vector2(.0097+ .052*Math.pow(t,3),t*.170));}
  profile.push(profile[0].clone());
  const bell=new THREE.Mesh(new THREE.LatheGeometry(profile,56),bellM);
  bell.rotation.x=-Math.PI/2;bell.position.set(0,.020,-.110);bell.castShadow=true;
  bell.userData.hollowBell=true;g.add(bell);
  ring(.063,.0018,0,.020,-.280);
  gpCyl(g,brass,.011,.011,.220,24,0,.020,0);
  ring(.0118,.0012,0,.020,-.103,warm);
  // The bell bow returns into one slide leg; the other ends at the mouthpiece.
  tube([[0,.020,.110],[0,.020,.145],[-.014,.005,.165],[-.025,-.020,.148],[-.025,-.038,.110]],.0085);
  [-1,1].forEach(sd=>{
    gpCyl(g,steel,.006,.006,.215,20,sd*.025,-.038,.0025);
    ring(.008,.0015,sd*.025,-.038,.085,warm);
  });
  tube([[.025,-.038,.110],[.025,-.020,.137],[.025,.006,.150],[.025,.015,.174]],.006,steel);
  const cupProfile=[[.005,0],[.0055,.008],[.010,.017],[.0105,.023],[.0088,.023],[.007,.018],[.0038,.008],[.0038,0]].map(p=>new THREE.Vector2(...p));
  const cup=new THREE.Mesh(new THREE.LatheGeometry(cupProfile,32),steel);
  cup.rotation.x=Math.PI/2;cup.position.set(.025,.015,.174);g.add(cup);
  let slide;
  gpPart(g,'main',()=>{
    slide=tube([[-.025,-.038,-.040],[-.025,-.038,-.205],[-.019,-.038,-.224],[0,-.038,-.232],[.019,-.038,-.224],[.025,-.038,-.205],[.025,-.038,-.040]],.008);
    slide.userData.tromboneSlide=true;
    gpCyl(g,steel,.0035,.0035,.050,16,0,-.038,-.065,0,Math.PI/2);
    [-1,1].forEach(sd=>gpCyl(g,warm,.009,.009,.012,20,sd*.025,-.038,-.044));
    gpBox(g,steel,.004,.003,.029,.029,-.047,-.202,0,.12);
  },{x:0,y:-.038,z:-.110});
  gpCyl(g,brass,.003,.003,.058,16,-.025,-.009,.060,0);
  gpCyl(g,brass,.003,.003,.050,16,0,-.038,.060,0,Math.PI/2);
  ring(.0118,.0013,0,.020,.060,warm);
  // Small soldered saddles make the brace meet both the bell tube and slide.
  gpCyl(g,warm,.0045,.0045,.050,16,0,.020,.060,0,Math.PI/2);
  g._blare = 0;
  g._onFire = () => { g._blare = 1; };
  g._tick = (dt) => { g._blare = Math.max(0, g._blare - dt * 3); bellM.emissiveIntensity = g._blare * 0.7; };
  g._calm = () => { g._blare=0;bellM.emissiveIntensity=0; };
  g._tromboneSlide=slide;
  return _skFinish(g, -0.285, 0.010, 0.020);
}

// ⌨️ MP40 -> Typewriter. The carriage steps along with every shot, and the bell rings when it flies home.
function buildTypewriter() {
  const g = new THREE.Group();
  const body = _skM(0x2c4a3e, 80, 0x9ac0b0), steel = _skM(0xc4cad2, 200, 0xffffff), dark = _skM(0x16181c, 50, 0x555a64);
  const cream = _skM(0xf0e6c8, 60, 0xffffff), rubber = _skM(0x23252a, 30, 0x555a64);
  const sheet = new THREE.MeshPhongMaterial({ color: 0xfbf8ee, shininess: 20, side: THREE.DoubleSide });
  gpBox(g, body, 0.074, 0.040, 0.190, 0, -0.004, -0.015);                // the case
  gpBox(g, body, 0.070, 0.006, 0.060, 0, 0.020, 0.048, 0.20);            // the key deck, sloped
  for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
    const z = 0.065 - r * 0.017, y = 0.020 + (0.048 - z) * 0.2 + 0.0055;
    gpCyl(g, dark, 0.0055, 0.0055, 0.003, 8, (c - 3.5) * 0.0085, y - 0.002, z, 0);
    gpCyl(g, cream, 0.0047, 0.0047, 0.004, 8, (c - 3.5) * 0.0085, y + 0.001, z, 0);
  }
  [-1, 1].forEach(sd => gpBox(g, body, 0.006, 0.030, 0.020, sd * 0.036, 0.030, -0.050));   // the carriage rails' posts
  [-1, 1].forEach(sd => gpCyl(g, dark, 0.014, 0.014, 0.004, 14, sd * 0.024, 0.020, -0.100, 0));   // ribbon spools
  gpCyl(g, steel, 0.0095, 0.0095, 0.140, 10, 0, 0.012, -0.170);          // the barrel, as the type-bar guide
  let car;
  gpPart(g, 'main', () => {                                              // the carriage: roller, knobs, paper
    car = new THREE.Group(); car.position.set(0, 0.046, -0.050); g.add(car);
    gpCyl(car, rubber, 0.012, 0.012, 0.094, 14, 0, 0, 0, 0, Math.PI / 2);
    [-1, 1].forEach(sd => {
      gpCyl(car, steel, 0.008, 0.008, 0.012, 10, sd * 0.054, 0, 0, 0, Math.PI / 2);
      gpCyl(car, dark, 0.0085, 0.0085, 0.004, 10, sd * 0.062, 0, 0, 0, Math.PI / 2);
    });
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.058, 0.0016), sheet); p.position.set(0, 0.030, 0.014); p.rotation.x = 0.22; car.add(p);
    gpBox(car, steel, 0.030, 0.003, 0.003, -0.068, 0.012, -0.004);       // the return lever
  }, { x: 0, y: 0.046, z: -0.050 });
  _skGrip(g, body, -0.016);
  g._col = 0; g._carX = 0.026;
  g._onFire = () => { g._col = Math.min(14, g._col + 1); };
  g._tick = (dt) => {
    if (g._reloadStart) g._col = 0;
    const target = 0.026 - g._col * 0.0037;
    g._carX += (target - g._carX) * Math.min(1, dt * (g._reloadStart ? 5 : 30));
    car.position.x = g._carX;
  };
  return _skFinish(g, -0.243, 0.012, 0.016);
}

// 🪗 SG8 -> Accordion. A shot slams the bellows shut; a reload is a long breath in and a long breath out.
function buildAccordionGun() {
  const g = new THREE.Group();
  const red = _skM(0x8a1c1c, 80, 0xff9a9a), cream = _skM(0xf0e4c4, 60, 0xffffff), black = _skM(0x1a1a1e, 50, 0x666a72);
  const steel = _skM(0xc4cad2, 200, 0xffffff), gold = _skM(0xd0a038, 190, 0xfff0b0);
  const RZ = 0.044, FZ = -0.100, N = 11;
  gpBox(g, red, 0.066, 0.080, 0.034, 0, 0, RZ);                          // the case you hold
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) gpCyl(g, cream, 0.0042, 0.0042, 0.004, 8, (c - 1.5) * 0.012, 0.041, RZ - 0.006 + r * 0.012, 0);
  const pleats = [];
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.060, 0.066, 0.0045), i % 2 ? cream : black);
    m.castShadow = true; g.add(m); pleats.push(m);
  }
  let fe;
  gpPart(g, 'main', () => {                                              // the far case: keys, and the barrel through it
    fe = new THREE.Group(); g.add(fe);
    gpBox(fe, red, 0.066, 0.080, 0.034, 0, 0, FZ);
    for (let i = 0; i < 6; i++) gpBox(fe, cream, 0.006, 0.009, 0.014, 0.0365, 0.028 - i * 0.011, FZ);
    [0.020, -0.020].forEach(y => gpBox(fe, black, 0.0045, 0.010, 0.026, -0.0360, y, FZ));
    gpCyl(fe, steel, 0.0115, 0.0115, 0.130, 12, 0, 0, FZ - 0.080);
    gpCyl(fe, gold, 0.0135, 0.0135, 0.008, 12, 0, 0, FZ - 0.140);
  });
  _skGrip(g, red, -0.006);
  g._sq = 0;
  g._onFire = () => { g._sq = 1; };
  g._tick = (dt) => {
    g._sq = Math.max(0, g._sq - dt * 4.5);
    const m = g._parts.main;
    fe.position.z = g._sq * 0.032;
    const front = FZ + (m.position.z - m._home.z) + fe.position.z;
    const zr = RZ - 0.017, zf = front + 0.017, step = (zf - zr) / N;
    const th = Math.max(1, Math.abs(step) * 1.15 / 0.0045);
    pleats.forEach((p, i) => {
      p.position.set(0, 0, zr + step * (i + 0.5));
      p.scale.set(i % 2 ? 1 : 0.94, i % 2 ? 1 : 0.94, th);
    });
    if (g._flash) g._flash.position.z = -0.256 + (front - FZ);
  };
  return _skFinish(g, -0.256, 0, 0.022);
}

// ☂️ Javelin Launcher -> Umbrella. Furled it is a stick; a shot pops it halfway open, a reload all the way.
function buildUmbrellaLauncher() {
  const g = new THREE.Group();
  const wood = _skM(0x3a2616, 80, 0xb89a78), gold = _skM(0xd0a038, 190, 0xfff0b0), steel = _skM(0xb8bec8, 200, 0xffffff);
  const red = new THREE.MeshPhongMaterial({ color: 0xc8202a, shininess: 60, specular: 0xffb0b0, side: THREE.DoubleSide });
  const cream = new THREE.MeshPhongMaterial({ color: 0xf2ead2, shininess: 60, specular: 0xffffff, side: THREE.DoubleSide });
  const TZ = -0.200, L = 0.150;
  gpCyl(g, wood, 0.006, 0.006, 0.300, 8, 0, 0, -0.050);                  // the shaft
  const crook = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0065, 8, 14, Math.PI), wood);
  crook.rotation.set(0, Math.PI / 2, Math.PI / 2); crook.position.set(0, -0.022, 0.100); g.add(crook);
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -1, 0, L, 1, 0, L], 3));
  tri.computeVertexNormals();
  const ribs = [];
  for (let i = 0; i < 8; i++) {
    const arm = new THREE.Group(); arm.position.set(0, 0, TZ); arm.rotation.z = i * Math.PI * 2 / 8; g.add(arm);
    const hinge = new THREE.Group(); arm.add(hinge);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0022, L), steel); rib.position.z = L / 2; hinge.add(rib);
    const panel = new THREE.Mesh(tri, i % 2 ? cream : red); hinge.add(panel);
    ribs.push({ hinge, panel });
  }
  gpPart(g, 'main', () => {                                              // the tip: a cap and a ferrule
    gpCyl(g, gold, 0.0035, 0.0012, 0.030, 8, 0, 0, TZ - 0.012);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 6), gold); ball.position.set(0, 0, TZ - 0.027); g.add(ball);
  }, { x: 0, y: 0, z: TZ });
  _skGrip(g, wood, 0.002);
  g._op = 0; g._fo = 0;
  g._onFire = () => { g._fo = 1; };
  g._tick = (dt) => {
    g._fo = Math.max(0, g._fo - dt * 2.4);
    const tgt = g._reloadStart ? 1 : Math.min(1, g._fo * 2.2) * 0.55;
    g._op += (tgt - g._op) * Math.min(1, dt * (tgt > g._op ? 10 : 5));
    const th = 0.10 + g._op * 0.85;
    ribs.forEach(r => { r.hinge.rotation.x = -th; r.panel.scale.x = Math.max(0.0035, 0.414 * L * Math.sin(th)); });
  };
  return _skFinish(g, TZ - 0.038, 0, 0.016);
}

function buildGlitchDeagle() {
  // 👾 Desert Eagle -> Glitch Deagle. Black, with its small parts in magenta and
  // cyan and loose pixels hanging off it. Drawn, it teleports about until it
  // snaps together; held, every couple of seconds a few pieces jump somewhere
  // wrong for a moment.
  const g = buildDesertEagle();
  const flash = g._flash;
  const inFlash = o => { for (let p = o; p; p = p.parent) if (p === flash) return true; return false; };
  const body = new THREE.MeshPhongMaterial({ color: 0x0a0a10, shininess: 200, specular: 0x8a8aff });
  const mag = new THREE.MeshBasicMaterial({ color: 0xff2bd6 }), cyan = new THREE.MeshBasicMaterial({ color: 0x2bf0ff });
  const at = g.position.clone(); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
  const B = new THREE.Box3();
  let n = 0;
  g.traverse(m => {
    if (!m.isMesh || inFlash(m)) return;
    const b = new THREE.Box3().setFromObject(m), sz = b.getSize(new THREE.Vector3());
    B.union(b);
    m.material = Math.max(sz.x, sz.y, sz.z) < 0.022 ? (n++ % 2 ? mag : cyan) : body;
  });
  g.position.copy(at);
  // Loose pixels, hanging off the top and back of the slide.
  for (let i = 0; i < 6; i++) {
    const px = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.008), i % 2 ? mag : cyan);
    px.position.set((i % 3 - 1) * 0.012, B.max.y + 0.006 + (i % 2) * 0.012, B.max.z - 0.02 - i * 0.022);
    g.add(px);
  }
  // Held: a glitch burst every second or two. Only whole top-level pieces jump,
  // never the hands, the flash or an assembly the reload drives, and all of
  // them are put back exactly -- by the burst ending, by a reload starting, or
  // by _calm the moment it is put away or an entrance is about to measure it.
  let moved = [], burstUntil = 0, nextBurst = 0, pool = null;
  const calm = () => { for (const m of moved) m.c.position.copy(m.p); moved = []; };
  g._calm = calm;
  g._tick = (dt, now, assembling) => {
    if (assembling || g._reloadStart) { calm(); return; }
    if (!pool) pool = g.children.filter(c => {
      if (c === flash || c._home || c.userData.eqFx) return false;
      let hand = !!c.userData.vmHand;
      c.traverse(o => { if (o.userData && o.userData.vmHand) hand = true; });
      return !hand;
    });
    if (moved.length && now >= burstUntil) calm();
    if (!moved.length && now >= nextBurst && pool.length) {
      nextBurst = now + 1.2 + Math.random() * 1.8; burstUntil = now + 0.12;
      for (let i = 0; i < 3; i++) {
        const c = pool[Math.floor(Math.random() * pool.length)];
        if (moved.some(m => m.c === c)) continue;
        moved.push({ c, p: c.position.clone() });
        c.position.x += (Math.random() - 0.5) * 0.04;
        c.position.y += (Math.random() - 0.5) * 0.04;
        c.position.z += (Math.random() - 0.5) * 0.05;
      }
    }
  };
  return g;
}

function buildOctopusHarpoon() {
  // 🐙 Harpoon Gun -> Octopus. A purple octopus for a speargun: its mantle sits over the receiver, its eyes look about, a long tentacle is the barrel with the next
  // tentacle-tip loaded in it, and three more tentacles hang from the body and curl round the grip, swaying while you hold it. What it fires is a tentacle, and the line is one.
  const g = new THREE.Group();
  const skin = new THREE.MeshPhongMaterial({ color: 0x8a2f8f, shininess: 70, specular: 0xe0a0e8 });
  const dark = new THREE.MeshPhongMaterial({ color: 0x5e1f66, shininess: 60, specular: 0xb070c0 });
  const pale = new THREE.MeshPhongMaterial({ color: 0xf2c6e8, shininess: 40 });
  const white = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 120 });
  const black = new THREE.MeshBasicMaterial({ color: 0x120818 });
  const mantle = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), skin);
  mantle.scale.set(0.040, 0.046, 0.075); mantle.position.set(0, 0.026, 0.085); g.add(mantle);
  for (let i = 0; i < 7; i++) {                                                   // dark mottling over the mantle
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.007 + (i % 3) * 0.002, 8, 6), dark);
    sp.scale.y = 0.5; sp.position.set(((i * 37) % 5 - 2) * 0.012, 0.070 - (i % 2) * 0.012, 0.055 + i * 0.016); g.add(sp);
  }
  for (const sd of [-1, 1]) {                                                     // eyes, one each side of the front of the mantle
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), white); eye.position.set(sd * 0.032, 0.046, 0.034); g.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0072, 8, 6), black); pupil.position.set(sd * 0.038, 0.048, 0.027); g.add(pupil);
  }
  const joints = [];
  // A tentacle: n segments from a root, each a tapered cylinder along the way it points (-z), a row of pale suckers underneath, bending a little more at every joint.
  const tentacle = (root, n, len, r0, r1, curl, sway, phase) => {
    let parent = root;
    for (let i = 0; i < n; i++) {
      const r = r0 + (r1 - r0) * i / Math.max(1, n - 1), rn = r0 + (r1 - r0) * (i + 1) / Math.max(1, n - 1);
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rn, r, len, 10), i % 2 ? skin : dark);
      seg.rotation.x = Math.PI / 2; seg.position.z = -len / 2; parent.add(seg);
      const su = new THREE.Mesh(new THREE.SphereGeometry(r * 0.52, 8, 6), pale);
      su.scale.y = 0.42; su.position.set(0, -r * 0.92, -len / 2); parent.add(su);
      const next = new THREE.Group(); next.position.z = -len; next.rotation.x = curl; parent.add(next);
      joints.push({ j: next, base: curl, sway, phase: phase + i * 0.6 });
      parent = next;
    }
    return parent;
  };
  const barrel = new THREE.Group(); barrel.position.set(0, 0.018, 0.045); g.add(barrel);
  tentacle(barrel, 8, 0.046, 0.027, 0.011, 0.05, 0.012, 0);                       // the barrel
  gpPart(g, 'ammo', () => {                                                       // the round in the muzzle: a tentacle tip, suckers on top
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.0125, 0.10, 10), skin);
    tip.rotation.x = -Math.PI / 2; tip.position.set(0, 0.052, -0.18); g.add(tip);
    for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 8, 6), pale); s.scale.y = 0.45; s.position.set(0, 0.0645, -0.14 - i * 0.021); g.add(s); }
  });
  for (const [sd, ph] of [[-1, 0], [1, 2.1]]) {                                   // two tentacles hanging from the sides of the body, curling forward under the gun
    const root = new THREE.Group(); root.position.set(sd * 0.030, 0.0, 0.11); root.rotation.set(-Math.PI / 2, 0, sd * 0.25); g.add(root);
    tentacle(root, 6, 0.036, 0.016, 0.006, 0.34, 0.07, ph);
  }
  const coil = new THREE.Group(); coil.position.set(0, -0.010, 0.060); coil.rotation.set(-Math.PI / 2 + 0.5, 0, 0); g.add(coil);   // and one under the barrel
  tentacle(coil, 7, 0.036, 0.017, 0.006, 0.42, 0.08, 4.2);
  gpPlate(g, dark, [[0.128,-0.012],[0.156,-0.026],[0.160,-0.100],[0.130,-0.114],[0.108,-0.052],[0.106,-0.016]], 0.036, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), skin);
  guard.rotation.set(0, Math.PI / 2, -0.4); guard.position.set(0, -0.024, 0.096); g.add(guard);
  gpBox(g, pale, 0.005, 0.016, 0.005, 0, -0.014, 0.096, 0.2);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 7), new THREE.MeshBasicMaterial({ color: 0xf0b8ff }));
  flash.visible = false; flash.position.set(0, 0.040, -0.350); g.add(flash);
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  const calm = () => { for (const t of joints) t.j.rotation.x = t.base; };
  g._calm = calm;
  g._tick = (dt, now, assembling) => {
    if (assembling) { calm(); return; }
    for (const t of joints) t.j.rotation.x = t.base + Math.sin(now * 1.7 + t.phase) * t.sway;      // the tentacles never quite keep still
  };
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildFishbowlCarbine() {
  // 🐠 Plasma Carbine -> Fishbowl Carbine. A clear tank on a grip, gravel on the
  // bottom, a nozzle out the front. Drawn, it fills with water from the bottom
  // up; held, three fish swim about in it and bubbles rise.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const glass = new THREE.MeshPhongMaterial({ color: 0xe8f6ff, shininess: 250, specular: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false });
  const chrome = new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 200, specular: 0xffffff });
  const blue = new THREE.MeshPhongMaterial({ color: 0x2a8ae8, shininess: 60, specular: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false });
  const T = { x: 0.032, y0: -0.022, y1: 0.046, z0: -0.128, z1: 0.068 };        // the tank's inside
  gpBox(g, glass, 0.070, 0.074, 0.200, 0, 0.012, -0.030);                     // tank
  for (const y of [-0.025, 0.049]) for (const x of [-0.035, 0.035])            // chrome frame
    gpBox(g, chrome, 0.004, 0.004, 0.202, x, y, -0.030);
  const waterGeo = new THREE.BoxGeometry(0.064, T.y1 - T.y0, 0.194);
  waterGeo.translate(0, (T.y1 - T.y0) / 2, 0);                                 // base at y 0, so it fills upward
  const water = new THREE.Mesh(waterGeo, blue); water.position.set(0, T.y0, -0.030); g.add(water);
  g._water = water;
  const pebbles = [0xd8b070, 0x8a6a4a, 0xf0e0c0, 0x5a8a6a];
  for (let i = 0; i < 9; i++)
    gpBox(g, new THREE.MeshPhongMaterial({ color: pebbles[i % 4], shininess: 40 }), 0.012, 0.008, 0.012,
          -0.024 + (i % 5) * 0.012, T.y0 + 0.004, -0.110 + i * 0.020, 0.3 * i);
  gpCyl(g, chrome, 0.012, 0.009, 0.060, 12, 0, 0.012, -0.160);                 // nozzle
  gpCyl(g, inner, 0.006, 0.006, 0.004, 10, 0, 0.012, -0.191);
  gpBox(g, chrome, 0.010, 0.020, 0.010, 0, 0.056, -0.010);                     // valve
  gpCyl(g, chrome, 0.012, 0.012, 0.004, 10, 0, 0.068, -0.010, 0);
  gpCyl(g, inner, 0.004, 0.004, 0.080, 8, 0.030, 0.050, 0.100, 0.9);          // air pump line
  gpPlate(g, chrome, [
    [0.040,-0.024],[0.070,-0.040],[0.078,-0.138],[0.050,-0.152],[0.022,-0.062],[0.018,-0.026],
  ], 0.036, 0);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.040, 0.014, 0.22);
  // The fish, the bubbles and the weed: all alive, none of them the gun.
  const fishCol = [0xff7a1a, 0xffd23a, 0x3aa8ff];
  const fish = fishCol.map((c, i) => {
    const f = new THREE.Group(); f.userData.eqFx = true;
    const m = new THREE.MeshPhongMaterial({ color: c, shininess: 120, specular: 0xffffff });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), m); body.scale.set(0.8, 1, 1.6); f.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.012, 6), m);
    tail.rotation.x = -Math.PI / 2; tail.position.z = 0.017; f.add(tail);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.0018, 6, 5), inner); eye.position.set(0.006, 0.003, -0.008); f.add(eye);
    g.add(f);
    return { f, tail, speed: 0.8 + i * 0.35, phase: i * 2.1, y: T.y0 + 0.018 + i * 0.016 };
  });
  const bubbleM = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 250, specular: 0xffffff, transparent: true, opacity: 0.6 });
  const bubbles = [];
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.003, 8, 6), bubbleM); b.userData.eqFx = true; g.add(b);
    bubbles.push({ b, t: Math.random(), speed: 0.4 + Math.random() * 0.4, x: 0, z: 0 });
  }
  const weed = [];
  for (let i = 0; i < 2; i++) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.040, 0.004), new THREE.MeshPhongMaterial({ color: 0x3aa84a }));
    w.geometry.translate(0, 0.020, 0); w.position.set(-0.018 + i * 0.030, T.y0 + 0.006, -0.090 + i * 0.100);
    w.userData.eqFx = true; g.add(w); weed.push(w);
  }
  g._tick = (dt, now, assembling) => {
    for (const F of fish) {
      F.f.visible = !assembling;
      if (assembling) continue;
      const a = now * F.speed + F.phase, dz = Math.cos(a);
      F.f.position.set(Math.sin(a * 1.3) * 0.018, F.y + Math.sin(now * 0.7 + F.phase) * 0.006,
                       (T.z0 + T.z1) / 2 + Math.sin(a) * (T.z1 - T.z0) * 0.40);
      F.f.rotation.y = dz > 0 ? Math.PI : 0;
      F.tail.rotation.y = Math.sin(now * 20 + F.phase) * 0.5;
    }
    for (const B of bubbles) {
      B.b.visible = !assembling;
      if (assembling) continue;
      B.t += dt * B.speed;
      if (B.t > 1) { B.t -= 1; B.x = (Math.random() - 0.5) * 0.05; B.z = T.z0 + Math.random() * (T.z1 - T.z0); }
      B.b.position.set(B.x + Math.sin(B.t * 12) * 0.002, T.y0 + B.t * (T.y1 - T.y0), B.z);
    }
    weed.forEach((w, i) => { w.visible = !assembling; w.rotation.z = Math.sin(now * 1.6 + i * 2) * 0.35; });
  };
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.196); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildClockworkCoilgun() {
  // ⚙️ Coilgun -> Clockwork Coilgun. Brass, copper coils and three gears on its
  // flank. Drawn, it clicks together piece by piece like something wound; held,
  // the gears turn, the gauge needle trembles and it lets off steam.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner();
  const brass = new THREE.MeshPhongMaterial({ color: 0xc8a040, shininess: 180, specular: 0xfff0b0 });
  const copper = new THREE.MeshPhongMaterial({ color: 0xb8683a, shininess: 170, specular: 0xffc8a0 });
  const wood = new THREE.MeshPhongMaterial({ color: 0x6a3a1a, shininess: 90, specular: 0xd8a878 });
  const iron = new THREE.MeshPhongMaterial({ color: 0x3a3a3e, shininess: 120, specular: 0x9a9aa8 });
  const face = new THREE.MeshPhongMaterial({ color: 0xf2ead6, shininess: 100 });
  gpBox(g, brass, 0.058, 0.060, 0.180, 0, 0.010, -0.010);                     // body
  gpCyl(g, iron, 0.012, 0.012, 0.200, 12, 0, 0.018, -0.200);                  // barrel
  for (let i = 0; i < 4; i++) {                                                // the coils
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.006, 8, 20), copper);
    c.position.set(0, 0.018, -0.130 - i * 0.034); g.add(c);
  }
  gpCyl(g, brass, 0.016, 0.016, 0.014, 12, 0, 0.018, -0.300);                 // muzzle crown
  const gears = [];
  [[0.020, 0.024, 0.020], [0.014, -0.010, -0.018], [0.011, 0.028, -0.052]].forEach(([r, y, z], i) => {
    const G = new THREE.Group(); G.position.set(-0.031, y, z);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.004, 16), brass); disc.rotation.z = Math.PI / 2; G.add(disc);
    const n = Math.round(r * 600);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.005, 0.005), brass);
      tooth.position.set(0, Math.cos(a) * (r + 0.002), Math.sin(a) * (r + 0.002)); tooth.rotation.x = a; G.add(tooth);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.008, 8), iron); hub.rotation.z = Math.PI / 2; G.add(hub);
    g.add(G);
    gears.push({ G, speed: (i % 2 ? -1 : 1) * (1.6 / (r * 60)) });
  });
  gpCyl(g, brass, 0.016, 0.016, 0.010, 16, 0, 0.050, 0.040, 0);               // gauge
  gpCyl(g, face, 0.013, 0.013, 0.011, 16, 0, 0.051, 0.040, 0);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.001, 0.011), inner);
  needle.geometry.translate(0, 0, -0.005); needle.position.set(0, 0.057, 0.040); g.add(needle);
  gpCyl(g, copper, 0.005, 0.005, 0.040, 8, 0.020, 0.052, 0.070, 0);            // steam pipe
  gpPlate(g, wood, [
    [0.040,-0.020],[0.070,-0.036],[0.078,-0.134],[0.050,-0.148],[0.022,-0.058],[0.018,-0.022],
  ], 0.036, 0);
  gpBox(g, brass, 0.006, 0.014, 0.006, 0, -0.036, 0.014, 0.22);
  const puffM = new THREE.MeshBasicMaterial({ color: 0xf6f6f6, transparent: true, opacity: 0.5, depthWrite: false });
  const puffs = [];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), puffM); p.userData.eqFx = true; p.visible = false; g.add(p);
    puffs.push({ p, t: 1 });
  }
  let nextPuff = 0;
  g._calm = () => { for (const G of gears) G.G.rotation.x = 0; needle.rotation.y = 0; };
  g._tick = (dt, now, assembling) => {
    if (assembling) { puffs.forEach(P => { P.p.visible = false; }); return; }
    for (const G of gears) G.G.rotation.x = now * G.speed;
    needle.rotation.y = 0.6 + Math.sin(now * 13) * 0.06 + Math.sin(now * 2.3) * 0.2;
    if (now > nextPuff) { nextPuff = now + 1.2 + Math.random() * 1.2; puffs.forEach((P, i) => { P.t = -i * 0.08; }); }
    for (const P of puffs) {
      P.t += dt * 1.4;
      P.p.visible = P.t > 0 && P.t < 1;
      P.p.position.set(0.020 + P.t * 0.01, 0.074 + P.t * 0.05, 0.070 + P.t * 0.02);
      P.p.scale.setScalar(Math.max(0.001, 0.6 + P.t * 2));
    }
  };
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.018, -0.312); g.add(flash);
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildNeonSMG() {
  // 💡 Smart SMG -> Neon SMG. Matte black, outlined in neon tubes. Drawn, the
  // tubes warm up one at a time like a sign; held, their colours drift.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner();
  const matte = new THREE.MeshPhongMaterial({ color: 0x14141a, shininess: 30, specular: 0x3a3a48 });
  const neon = [0xff3ac8, 0x3ae8ff, 0x9a5aff].map(c => new THREE.MeshBasicMaterial({ color: c }));
  gpBox(g, matte, 0.050, 0.060, 0.200, 0, 0.010, -0.010);                     // body
  gpCyl(g, matte, 0.016, 0.016, 0.080, 12, 0, 0.016, -0.150);                 // shroud
  gpCyl(g, inner, 0.008, 0.008, 0.050, 10, 0, 0.016, -0.210);                 // barrel
  gpBox(g, matte, 0.030, 0.090, 0.040, 0, -0.060, -0.040, 0.10);              // magazine
  gpPlate(g, matte, [
    [0.040,-0.020],[0.070,-0.036],[0.078,-0.134],[0.050,-0.148],[0.022,-0.058],[0.018,-0.022],
  ], 0.036, 0);
  const tube = (mat, a, b) => {                                                // one neon tube, a to b
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 1, 8), mat);
    const d = b.clone().sub(a), len = d.length();
    m.scale.set(1, len, 1); m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    m.userData.neon = true; g.add(m); return m;
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  tube(neon[0], V(0, 0.042, 0.085), V(0, 0.042, -0.108));                     // along the top
  tube(neon[1], V(-0.027, -0.018, 0.085), V(-0.027, -0.018, -0.108));          // along the flank
  tube(neon[1], V(0.027, -0.018, 0.085), V(0.027, -0.018, -0.108));
  [[-0.080, 0.028], [-0.050, -0.002], [-0.020, 0.028], [0.010, -0.002], [0.040, 0.028]].reduce((prev, [z, y]) => {
    const pt = V(-0.027, y, z); if (prev) tube(neon[2], prev, pt); return pt;           // a zigzag down the side
  }, null);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0035, 8, 24), neon[0]);
  ring.position.set(0, 0.016, -0.192); ring.userData.neon = true; g.add(ring);
  tube(neon[2], V(-0.017, -0.020, -0.060), V(-0.017, -0.098, -0.052));         // down the magazine
  tube(neon[2], V(0.017, -0.020, -0.060), V(0.017, -0.098, -0.052));
  gpBox(g, neon[1], 0.006, 0.014, 0.006, 0, -0.036, 0.014, 0.22);             // trigger, lit
  const base = [0.88, 0.52, 0.74];                                             // pink, cyan, violet in hue
  g._tick = (dt, now) => { neon.forEach((m, i) => m.color.setHSL((base[i] + now * 0.04) % 1, 1, 0.58)); };
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.016, -0.240); g.add(flash);
  g._flash = flash; g._kickZ = 0.009; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildConstellationLauncher() {
  // ✨ Portal Launcher -> Constellation Launcher. A deep indigo shell with gold
  // stars and the lines between them on its surface. Drawn, the stars come
  // first, then the lines, then the launcher behind them; held, stars twinkle
  // inside it and three orbit the muzzle.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner();
  const shell = new THREE.MeshPhongMaterial({ color: 0x1c1660, shininess: 200, specular: 0x9a8aff, transparent: true, opacity: 0.7 });
  const gold = new THREE.MeshPhongMaterial({ color: 0xe8c050, shininess: 200, specular: 0xfff0b0 });
  const star = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const violet = new THREE.MeshBasicMaterial({ color: 0xb88aff });
  gpCyl(g, shell, 0.040, 0.034, 0.240, 18, 0, 0.020, -0.050);                 // body
  gpCyl(g, shell, 0.052, 0.040, 0.050, 18, 0, 0.020, -0.190);                 // bell
  gpCyl(g, gold, 0.053, 0.053, 0.006, 18, 0, 0.020, -0.216);                  // rim
  const portal = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.004, 8, 32), violet);
  portal.position.set(0, 0.020, -0.218); g.add(portal);
  // A constellation on the flank: gold studs, gold lines between them.
  const pts = [[0.04, 0.030], [0.00, 0.048], [-0.05, 0.036], [-0.09, 0.050], [-0.13, 0.030]]
    .map(([z, y]) => new THREE.Vector3(-0.036, y, z));
  pts.forEach(p => { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.004, 0), gold); s.position.copy(p); g.add(s); });
  for (let i = 1; i < pts.length; i++) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0012, 1), gold); _eqSegment(l, pts[i - 1], pts[i]); g.add(l);
  }
  gpBox(g, shell, 0.034, 0.030, 0.090, 0, -0.022, 0.030);                     // under-rail
  gpPlate(g, shell, [
    [0.040,-0.030],[0.070,-0.046],[0.078,-0.144],[0.050,-0.158],[0.022,-0.066],[0.018,-0.032],
  ], 0.036, 0);
  gpBox(g, gold, 0.006, 0.014, 0.006, 0, -0.046, 0.014, 0.22);
  // Stars inside, twinkling; three orbiting the muzzle.
  const specks = [];
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.0022, 0), star); s.userData.eqFx = true;
    s.position.set((Math.random() - 0.5) * 0.05, 0.020 + (Math.random() - 0.5) * 0.05, -0.16 + Math.random() * 0.22);
    g.add(s); specks.push({ s, phase: Math.random() * 6, speed: 2 + Math.random() * 4 });
  }
  const orbit = [0, 1, 2].map(i => { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.004, 0), star); s.userData.eqFx = true; g.add(s); return s; });
  g._tick = (dt, now, assembling) => {
    for (const S of specks) {
      S.s.visible = !assembling;
      S.s.scale.setScalar(Math.max(0.001, 0.5 + 0.5 * Math.sin(now * S.speed + S.phase)));
    }
    orbit.forEach((s, i) => {
      s.visible = !assembling;
      const a = now * 1.8 + i * 2.094;
      s.position.set(Math.cos(a) * 0.050, 0.020 + Math.sin(a) * 0.050, -0.222);
    });
  };
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.230); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildPhantomCannon() {
  // 👻 Burst Cannon -> Phantom Cannon. A heavy cannon made of ghost -- green,
  // see-through, a face on its drum. Drawn, it fades up out of nothing,
  // wavering; held, it breathes and wisps drift off it.
  const g = new THREE.Group();
  const body = new THREE.MeshPhongMaterial({ color: 0x6affc8, emissive: 0x1a6a4a, shininess: 120, specular: 0xffffff,
    transparent: true, opacity: 0.38, depthWrite: false });
  const edge = new THREE.MeshBasicMaterial({ color: 0xb8ffe8, transparent: true, opacity: 0.8 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x0a2a1c, transparent: true, opacity: 0.85 });
  gpBox(g, body, 0.066, 0.070, 0.200, 0, 0.012, -0.010);                      // body
  gpCyl(g, body, 0.030, 0.026, 0.220, 16, 0, 0.018, -0.200);                  // barrel
  for (const z of [-0.120, -0.200, -0.290]) gpCyl(g, edge, 0.031, 0.031, 0.008, 16, 0, 0.018, z);
  gpCyl(g, body, 0.046, 0.046, 0.050, 18, 0, -0.012, -0.030, 0, Math.PI / 2); // drum
  gpBox(g, dark, 0.006, 0.012, 0.010, -0.049, -0.004, -0.040);                // the face: eyes
  gpBox(g, dark, 0.006, 0.012, 0.010, -0.049, -0.004, -0.020);
  gpBox(g, dark, 0.006, 0.006, 0.026, -0.049, -0.024, -0.030);                // and a mouth
  gpBox(g, edge, 0.068, 0.004, 0.180, 0, 0.049, -0.010);                      // top edge light
  gpPlate(g, body, [
    [0.040,-0.024],[0.070,-0.040],[0.078,-0.138],[0.050,-0.152],[0.022,-0.062],[0.018,-0.026],
  ], 0.036, 0);
  gpBox(g, edge, 0.006, 0.014, 0.006, 0, -0.040, 0.014, 0.22);
  g._ghostMats = [[body, 0.38], [edge, 0.8], [dark, 0.85]];
  const wispM = new THREE.MeshBasicMaterial({ color: 0xb8ffe8, transparent: true, opacity: 0.5, depthWrite: false });
  const wisps = [];
  for (let i = 0; i < 8; i++) {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), wispM); w.userData.eqFx = true; g.add(w);
    wisps.push({ w, t: Math.random(), speed: 0.3 + Math.random() * 0.3, x: 0, z: 0, phase: Math.random() * 6 });
  }
  g._calm = () => { for (const [m, v] of g._ghostMats) m.opacity = v; };
  g._tick = (dt, now, assembling) => {
    if (!assembling) body.opacity = 0.38 + Math.sin(now * 2) * 0.07;
    for (const W of wisps) {
      W.w.visible = !assembling;
      if (assembling) continue;
      W.t += dt * W.speed;
      if (W.t > 1) { W.t -= 1; W.x = (Math.random() - 0.5) * 0.06; W.z = -0.25 + Math.random() * 0.30; }
      W.w.position.set(W.x + Math.sin(W.t * 5 + W.phase) * 0.012, 0.030 + W.t * 0.10, W.z);
      W.w.scale.setScalar(Math.max(0.001, (1 - W.t) * 1.4));
    }
  };
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.018, -0.316); g.add(flash);
  g._flash = flash; g._kickZ = 0.018; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildRainbowAK() {
  // 🌈 AK-20 -> Rainbow AK. The real AK, every part its own colour by where it
  // sits along the gun -- red at the stock through to violet at the muzzle.
  // Drawn, it comes out of a prism (the 'prism' entrance); held, the rainbow
  // flows down it from stock to muzzle and glints of light run over it.
  const g = buildAK20();
  const flash = g._flash;
  const inFlash = o => { for (let p = o; p; p = p.parent) if (p === flash) return true; return false; };
  const at = g.position.clone(); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
  const meshes = [];
  g.traverse(m => { if (m.isMesh && !inFlash(m)) meshes.push(m); });
  const B = new THREE.Box3();
  const boxes = meshes.map(m => { const b = new THREE.Box3().setFromObject(m); B.union(b); return b; });
  const len = Math.max(0.001, B.max.z - B.min.z), hsl = {};
  const rb = [];
  meshes.forEach((m, i) => {
    // Where along the gun, 0 at the back of the stock, 1 at the muzzle.
    const u = (B.max.z - boxes[i].getCenter(new THREE.Vector3()).z) / len;
    m.material.color.getHSL(hsl);
    const dark = hsl.l < 0.12;                     // seams and slots stay dark, so the detail still reads
    const mat = new THREE.MeshPhongMaterial({ shininess: 170, specular: 0xffffff, emissiveIntensity: 0.35 });
    mat.userData.rb = { u, l: dark ? 0.18 : 0.55 };
    mat.userData.baseEI = 0.35;
    m.material = mat;
    rb.push(mat);
  });
  const paint = off => { for (const mt of rb) {
    const h = ((mt.userData.rb.u * 0.85 - off) % 1 + 1) % 1;
    mt.color.setHSL(h, 0.95, mt.userData.rb.l); mt.emissive.setHSL(h, 1, 0.28);
  } };
  paint(0);
  g._rbMats = rb;
  g.position.copy(at);
  // Glints of light running over it.
  const glintM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const glints = [];
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.0035, 0), glintM);
    s.userData.eqFx = true; s.visible = false; g.add(s);
    glints.push({ s, next: 0, on: false });
  }
  g._tick = (dt, now, assembling) => {
    if (assembling) { glints.forEach(G => { G.s.visible = false; G.on = false; }); return; }
    paint(now * 0.25);                              // the rainbow flowing stock to muzzle
    for (const G of glints) {
      if (now < G.next) continue;
      G.on = !G.on;
      G.next = now + (G.on ? 0.08 + Math.random() * 0.1 : 0.2 + Math.random() * 0.8);
      if (G.on) {
        const b = boxes[Math.floor(Math.random() * boxes.length)];
        G.s.position.set(b.min.x + Math.random() * (b.max.x - b.min.x), b.max.y + 0.002, b.min.z + Math.random() * (b.max.z - b.min.z));
        G.s.scale.set(1, 2.5, 1); G.s.rotation.z = Math.random() * 3;
      }
      G.s.visible = G.on;
    }
  };
  return g;
}

function buildDonutPistol() { return buildDonutClassicGun('pistol', 'vanilla'); }

function buildDonutDeagle() { return buildDonutClassicGun('pistol', 'orange'); }

function buildHairDryer() {
  // 💨 MP-40 -> hair dryer. Cream housing, a chrome barrel with the heating
  // element glowing inside, a cable coiling off the butt and two slider
  // switches where the selector was.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const cream = new THREE.MeshPhongMaterial({ color: 0xf0e4d2, shininess: 110, specular: 0xffffff });
  const teal  = new THREE.MeshPhongMaterial({ color: 0x2f8a92, shininess: 90, specular: 0xa8e0e4 });
  const chrome= new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 180, specular: 0xffffff });
  const coil  = new THREE.MeshBasicMaterial({ color: 0xff6a22 });
  const cable = new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 40, specular: 0x50545c });
  gpCyl(g, cream, 0.040, 0.040, 0.190, 16, 0, 0.010, -0.040);          // body
  gpCyl(g, teal, 0.042, 0.042, 0.020, 16, 0, 0.010, 0.040);            // collar
  gpCyl(g, chrome, 0.036, 0.030, 0.070, 16, 0, 0.010, -0.168);         // nozzle
  gpCyl(g, inner, 0.024, 0.024, 0.010, 14, 0, 0.010, -0.200);
  for (let i = 0; i < 3; i++)                                           // element rings
    gpCyl(g, coil, 0.018, 0.018, 0.005, 12, 0, 0.010, -0.150 + i * 0.016);
  gpCyl(g, inner, 0.041, 0.041, 0.006, 16, 0, 0.010, 0.062);           // intake grille
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.056, 0.004, 0.004, 0, 0.010 - 0.020 + i * 0.010, 0.066);
  gpBox(g, teal, 0.014, 0.010, 0.030, 0.026, 0.030, -0.010);           // heat slider
  gpBox(g, bright, 0.010, 0.008, 0.010, 0.026, 0.030, -0.018);
  gpBox(g, teal, 0.014, 0.010, 0.026, -0.026, 0.030, -0.010);          // speed slider
  gpBox(g, bright, 0.010, 0.008, 0.009, -0.026, 0.030, -0.004);
  gpPlate(g, cream, [                                                   // handle
    [0.056,-0.020],[0.086,-0.044],[0.092,-0.150],[0.062,-0.166],[0.032,-0.074],[0.030,-0.026],
  ], 0.038, 0);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.040, 0.004, 0.008, 0, -0.050 - i * 0.021, 0.060 + i * 0.005, 0.30);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.030, 0.020, 0.22);       // trigger
  gpBox(g, teal, 0.042, 0.012, 0.040, 0, -0.158, 0.078, 0.30);         // cable boot
  for (let i = 0; i < 8; i++) {                                         // coiled cable
    const t = i / 7, a = t * Math.PI * 2.4;
    gpCyl(g, cable, 0.0075, 0.0075, 0.034, 6,
          Math.cos(a) * 0.026, -0.180 - t * 0.058, 0.092 + Math.sin(a) * 0.020, Math.PI / 2, a);
  }
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.208); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildMetalDetector() {
  // 🪙 Railgun -> metal detector. A long shaft down to a search coil, an
  // armrest cuff at the back and a little control box with a needle gauge.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const shaft = new THREE.MeshPhongMaterial({ color: 0xc8ccd2, shininess: 170, specular: 0xffffff });
  const black = new THREE.MeshPhongMaterial({ color: 0x1a1c20, shininess: 60, specular: 0x6a7078 });
  const amber = new THREE.MeshBasicMaterial({ color: 0xffb020 });
  const dial  = new THREE.MeshPhongMaterial({ color: 0xe8e2d0, shininess: 120, specular: 0xffffff });
  gpBox(g, black, 0.052, 0.058, 0.110, 0, 0.026, 0.100);               // control box
  gpBox(g, inner, 0.054, 0.006, 0.090, 0, 0.056, 0.100);
  gpCyl(g, dial, 0.020, 0.020, 0.006, 14, 0, 0.040, 0.046);            // gauge face
  gpBox(g, black, 0.003, 0.016, 0.003, 0, 0.044, 0.044, 0.5);          // its needle
  gpCyl(g, amber, 0.0045, 0.0045, 0.005, 8, 0.018, 0.050, 0.046);      // pilot lamp
  for (let i = 0; i < 3; i++) gpCyl(g, bright, 0.0075, 0.0075, 0.008, 10, -0.014 + i * 0.014, 0.014, 0.046);
  // Armrest cuff behind the box.
  gpCyl(g, black, 0.030, 0.030, 0.050, 14, 0, 0.030, 0.178, Math.PI / 2, 0);
  gpBox(g, black, 0.056, 0.008, 0.044, 0, 0.056, 0.178);
  // Shaft running forward and down to the coil.
  for (let i = 0; i < 5; i++)
    gpCyl(g, shaft, 0.011 - i * 0.0008, 0.011 - i * 0.0008, 0.098, 10, 0, 0.018 - i * 0.017, -0.010 - i * 0.092, 0.18);
  gpCyl(g, black, 0.013, 0.013, 0.020, 10, 0, -0.056, -0.290);         // knuckle
  // The search coil: a flat ring on the end.
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.010, 8, 22), black);
  coil.rotation.set(Math.PI / 2 - 0.30, 0, 0); coil.position.set(0, -0.082, -0.356); g.add(coil);
  const web = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.006, 20), shaft);
  web.rotation.set(0.30, 0, 0); web.position.set(0, -0.082, -0.356); g.add(web);
  gpBox(g, black, 0.020, 0.016, 0.040, 0, -0.068, -0.318);             // coil mount
  gpPlate(g, black, [                                                   // grip
    [0.052,-0.010],[0.080,-0.034],[0.086,-0.126],[0.056,-0.142],[0.028,-0.062],[0.026,-0.016],
  ], 0.034, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.036, 0.004, 0.008, 0, -0.040 - i * 0.020, 0.052 + i * 0.004, 0.30);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.022, 0.014, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, -0.082, -0.392); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildBicyclePump() {
  // 🚲 Compressed air rifle -> track pump. Steel barrel, a T-handle on a plunger
  // rod, a pressure gauge at the foot and a hose running to the nozzle.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const steelP = new THREE.MeshPhongMaterial({ color: 0x9aa2ac, shininess: 150, specular: 0xffffff });
  const red    = new THREE.MeshPhongMaterial({ color: 0xc02a22, shininess: 100, specular: 0xffa098 });
  const rubber = new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 30, specular: 0x4a4e56 });
  const face   = new THREE.MeshPhongMaterial({ color: 0xf0ece0, shininess: 120, specular: 0xffffff });
  gpCyl(g, steelP, 0.026, 0.026, 0.300, 14, 0, 0.006, 0.020);          // barrel
  gpCyl(g, red, 0.029, 0.029, 0.016, 14, 0, 0.006, 0.168);             // top collar
  gpCyl(g, steelP, 0.011, 0.011, 0.120, 10, 0, 0.006, 0.226);          // plunger rod
  gpBox(g, red, 0.090, 0.022, 0.026, 0, 0.006, 0.288);                 // T-handle
  gpCyl(g, rubber, 0.013, 0.013, 0.022, 10, -0.044, 0.006, 0.288, 0, Math.PI / 2);
  gpCyl(g, rubber, 0.013, 0.013, 0.022, 10,  0.044, 0.006, 0.288, 0, Math.PI / 2);
  gpCyl(g, red, 0.034, 0.034, 0.020, 14, 0, 0.006, -0.128);            // foot base
  gpBox(g, red, 0.100, 0.012, 0.040, 0, -0.008, -0.140);               // foot plate
  gpCyl(g, face, 0.024, 0.024, 0.008, 16, 0, 0.040, -0.120, Math.PI / 2, 0);  // gauge
  gpCyl(g, red, 0.026, 0.026, 0.004, 16, 0, 0.040, -0.116, Math.PI / 2, 0);
  gpBox(g, inner, 0.003, 0.018, 0.003, 0, 0.046, -0.114, 0, 0, 0.7);   // needle
  // Hose from the foot forward to the nozzle.
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    gpCyl(g, rubber, 0.0075, 0.0075, 0.042, 8,
          0, -0.010 - Math.sin(t * 2.2) * 0.020, -0.156 - i * 0.038, Math.PI / 2, 0.25);
  }
  gpCyl(g, steelP, 0.011, 0.011, 0.030, 10, 0, -0.026, -0.402);        // chuck
  gpCyl(g, inner, 0.0065, 0.0065, 0.010, 8, 0, -0.026, -0.420);
  gpPlate(g, rubber, [                                                  // grip
    [0.060,-0.026],[0.088,-0.048],[0.094,-0.136],[0.064,-0.152],[0.036,-0.074],[0.034,-0.032],
  ], 0.034, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.036, 0.004, 0.008, 0, -0.056 - i * 0.020, 0.066 + i * 0.004, 0.30);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.034, 0.028, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, -0.026, -0.428); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildJumperCables() {
  // 🔋 Arc rifle -> jumper cables. A car battery slung under it, two thick leads
  // twisting forward and a pair of copper clamps that spark at the jaws.
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const batt  = new THREE.MeshPhongMaterial({ color: 0x1c2a34, shininess: 60, specular: 0x6a8a9a });
  const cap   = new THREE.MeshPhongMaterial({ color: 0xd8d4c8, shininess: 90, specular: 0xffffff });
  const copper= new THREE.MeshPhongMaterial({ color: 0xb87333, shininess: 160, specular: 0xffd0a0 });
  const redL  = new THREE.MeshPhongMaterial({ color: 0xc0201c, shininess: 60, specular: 0xff9088 });
  const blkL  = new THREE.MeshPhongMaterial({ color: 0x14161a, shininess: 50, specular: 0x505660 });
  const spark = new THREE.MeshBasicMaterial({ color: 0x9fe8ff });
  gpBox(g, batt, 0.076, 0.070, 0.130, 0, -0.026, 0.080);               // battery
  gpBox(g, cap, 0.078, 0.014, 0.120, 0, 0.014, 0.080);                 // cell caps
  for (let i = 0; i < 3; i++) gpCyl(g, cap, 0.012, 0.012, 0.008, 10, -0.022 + i * 0.022, 0.024, 0.080);
  gpBox(g, cap, 0.030, 0.010, 0.020, 0.020, 0.022, 0.030);             // label
  gpCyl(g, copper, 0.011, 0.011, 0.016, 10, -0.026, 0.026, 0.024);     // terminals
  gpCyl(g, copper, 0.011, 0.011, 0.016, 10,  0.026, 0.026, 0.024);
  // Two leads twisting forward.
  for (let i = 0; i < 9; i++) {
    const t = i / 8, a = t * Math.PI * 2.6;
    gpCyl(g, redL, 0.0085, 0.0085, 0.046, 6,
          Math.cos(a) * 0.022 - 0.006, 0.028 + Math.sin(a) * 0.014, -0.010 - i * 0.040, Math.PI / 2, a * 0.4);
    gpCyl(g, blkL, 0.0085, 0.0085, 0.046, 6,
          Math.cos(a + Math.PI) * 0.022 - 0.006, 0.028 + Math.sin(a + Math.PI) * 0.014, -0.010 - i * 0.040, Math.PI / 2, a * 0.4);
  }
  // The clamps at the business end.
  [[-0.026, redL], [0.026, blkL]].forEach(([x, mat]) => {
    gpBox(g, mat, 0.024, 0.030, 0.052, x, 0.028, -0.372);
    gpBox(g, copper, 0.014, 0.010, 0.048, x, 0.046, -0.404, -0.28);    // upper jaw
    gpBox(g, copper, 0.014, 0.010, 0.048, x, 0.010, -0.404,  0.28);    // lower jaw
    for (let i = 0; i < 3; i++) {
      gpBox(g, copper, 0.015, 0.004, 0.005, x, 0.040 - i * 0.002, -0.420 - i * 0.004, -0.28);
      gpBox(g, copper, 0.015, 0.004, 0.005, x, 0.016 + i * 0.002, -0.420 - i * 0.004,  0.28);
    }
    gpCyl(g, bright, 0.0055, 0.0055, 0.026, 8, x, 0.028, -0.382, 0, Math.PI / 2);  // pivot
  });
  gpCyl(g, spark, 0.0055, 0.0055, 0.006, 8, 0, 0.028, -0.434);         // arc between them
  gpBox(g, spark, 0.048, 0.003, 0.003, 0, 0.028, -0.430);
  gpPlate(g, blkL, [                                                    // grip
    [0.070,-0.030],[0.100,-0.054],[0.106,-0.146],[0.076,-0.162],[0.046,-0.080],[0.044,-0.036],
  ], 0.038, 0);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.040, 0.004, 0.009, 0, -0.058 - i * 0.019, 0.078 + i * 0.005, 0.30);
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.034, 0.038, 0.22);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.028, -0.442); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildMirrorDimension() {
  const g=new THREE.Group(),holders=[],hands=[],planeX=-.10;
  const dark=gpFinish(0x202731,.32,.78,'steel'),silver=gpFinish(0xd6e3eb,.28,.73,'steel');
  const cyan=new THREE.MeshBasicMaterial({color:0x58efff,toneMapped:false}),pink=new THREE.MeshBasicMaterial({color:0xff69cc,toneMapped:false});
  let swapped=false,committed=false;
  for(let i=0;i<2;i++){
    const side=i? -1:1,h=new THREE.Group();h.name='mirror-knife-'+i;g.add(h);
    const blade=gpPlate(h,i?dark.clone():silver.clone(),[[-.208,0],[-.140,.019],[-.018,.016],[0,.008],[0,-.008],[-.150,-.011]],.009);
    gpBox(h,i?pink:cyan,.010,.003,.142,0,.015,-.090);
    gpBox(h,i?silver:dark,.033,.012,.012,0,0,0);
    gpBox(h,i?dark:silver,.017,.021,.103,0,0,.064);
    for(let j=0;j<4;j++)gpBox(h,GUN_MATS.grip(),.019,.024,.011,0,0,.034+j*.020);
    const hand=_makeViewHand(side);hand.position.set(planeX+side*.154,0,.065);g.add(hand);hands.push(hand);
    holders.push({h,blade,side});
  }
  g._equipmentHands=true;
  g._hands={rear:hands[0],front:hands[1],rearHome:hands[0].position.clone(),frontHome:hands[1].position.clone(),
    rearRot:hands[0].rotation.clone(),frontRot:hands[1].rotation.clone(),gripAt:hands[0].position.clone(),single:false};
  addViewArms(g);
  const color=()=>holders.forEach(({blade},i)=>{blade.material.color.copy((!!i!==swapped)?dark.color:silver.color);});
  const pose=(t=null)=>{
    const show=t==null?0:_eqSm(Math.min(t/.19,(1-t)/.17));
    const orbit=t==null?0:Math.PI*_eqSm((t-.25)/.43);
    holders.forEach(({h,side},i)=>{
      const theta=orbit+i*Math.PI;
      h.position.set(planeX+side*.154*(1-show)+Math.cos(theta)*.154*show,
        Math.sin(theta)*.060*show,-.055*show+Math.sin(theta)*.055*show);
      h.rotation.set(.85+(Math.PI/2-.85)*show,0,(i?-1:1)*(Math.PI/2+Math.sin(orbit)*.7*show));
      h.scale.setScalar(1-.87*(t==null?0:Math.sin(Math.PI*_eqSm((t-.66)/.18))**2));
      hands[i].visible=show<.05;
    });
  };
  g._itemInspectKind='mirrorDimension';
  g._itemInspectFrame=t=>{
    if(t<.10)committed=false;
    if(t>=.84&&!committed){swapped=!swapped;committed=true;color();playEquipSound('chime');}
    pose(t);
  };
  g._calm=()=>{pose();color();committed=false;};
  g._itemInspectEnd=()=>{pose();color();};
  g._mirror={holders,hands,isSwapped:()=>swapped};
  g._calm();g.position.set(.10,-.12,-.20);return g;
}

// MP-40
function buildMP40() {
  // 🔫 MP 40: tubular receiver, underfolding stock, straight vertical magazine
  // ahead of the grip, and the bakelite resting bar under the barrel.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const bake = GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpCyl(g, steel, 0.021, 0.021, 0.230, 18, 0, 0.010, -0.040);          // receiver tube
  for (let i = 0; i < 5; i++) gpCyl(g, inner, 0.0215, 0.0215, 0.004, 18, 0, 0.010, -0.128 + i * 0.044); // cooling rings
  gpBox(g, steel, 0.030, 0.020, 0.070, 0, 0.026, 0.055);               // rear cap
  gpCyl(g, blued, 0.0072, 0.0072, 0.190, 16, 0, 0.010, -0.240);        // barrel
  gpCyl(g, steel, 0.0125, 0.0125, 0.026, 16, 0, 0.010, -0.152);        // barrel nut
  gpBox(g, bake, 0.024, 0.020, 0.060, 0, -0.010, -0.196);              // resting bar
  gpBox(g, bright, 0.010, 0.010, 0.030, -0.022, 0.020, -0.070, 0, 0, 0.3); // charging handle
  // Magazine housing + the long straight stick mag.
  gpBox(g, steel, 0.026, 0.036, 0.044, 0, -0.024, -0.030);
  gpBox(g, blued, 0.022, 0.150, 0.038, 0, -0.110, -0.030);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.023, 0.004, 0.010, 0, -0.060 - i * 0.026, -0.030);
  gpBox(g, steel, 0.024, 0.010, 0.040, 0, -0.188, -0.030);             // floorplate
  // Grip, trigger, guard.
  gpPlate(g, bake, [[0.070,-0.012],[0.098,-0.036],[0.100,-0.104],[0.078,-0.116],[0.056,-0.052],[0.052,-0.016]], 0.030, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0034, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.030, 0.026); g.add(guard);
  gpBox(g, bright, 0.005, 0.015, 0.005, 0, -0.022, 0.026, 0.2);
  // Underfolding stock: two struts and a shoulder plate.
  // The struts start inside the receiver tube (they used to hang a centimetre below it), the shoulder plate moves up with them.
  [-0.013, 0.013].forEach(x => gpBox(g, steel, 0.005, 0.005, 0.150, x, -0.0085, 0.140, 0.10));
  gpBox(g, steel, 0.036, 0.030, 0.008, 0, -0.022, 0.214);
  // Sights.
  // The front sight stands ON the barrel (top at y 0.0172), not 7 mm above it: block 0.022 +- 0.007, post on top of it.
  gpBox(g, steel, 0.012, 0.014, 0.010, 0, 0.022, -0.230);
  gpBox(g, bright, 0.003, 0.010, 0.003, 0, 0.030, -0.230);
  gpBox(g, steel, 0.016, 0.012, 0.012, 0, 0.032, 0.036);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.340); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

// 1911 pair: a blued slide with serrations at both ends, a long narrow ejection port, a bushing at the muzzle, a beavertail and a
// spurless hammer, walnut grips with a diamond cut, and a single-stack magazine with a bright floorplate.
function buildAkimbo1911() {
  const g = new THREE.Group();
  const M = _milMats(), blued = gpFinish(0x15181c, .36, .88, 'steel'), frame = gpFinish(0x6f757b, .30, .86, 'steel');
  const slide = new THREE.Group(); g.add(slide);
  gpBox(slide, blued, 0.024, 0.028, 0.160, 0, 0.021, -0.041);                       // slide
  gpBox(slide, blued, 0.016, 0.004, 0.150, 0, 0.0375, -0.041);                      // the flat top rib
  for (let i = 0; i < 6; i++) gpBox(slide, M.dark, 0.0255, 0.019, 0.0026, 0, 0.022, 0.030 - i * 0.0062);          // rear serrations
  for (let i = 0; i < 3; i++) gpBox(slide, M.dark, 0.0255, 0.019, 0.0026, 0, 0.022, -0.082 - i * 0.0062);         // front serrations
  gpBox(slide, M.dark, 0.003, 0.011, 0.038, 0.0123, 0.028, -0.030);                 // the ejection port
  gpBox(slide, M.bright, 0.003, 0.004, 0.005, 0.0123, 0.026, -0.018);               // the extractor
  gpBox(slide, M.bright, 0.012, 0.006, 0.008, 0, 0.042, 0.034);                     // rear sight
  gpBox(slide, M.dark, 0.0042, 0.005, 0.0026, 0, 0.0422, 0.034);                    // its notch
  gpBox(slide, M.bright, 0.0036, 0.007, 0.005, 0, 0.0425, -0.112);                  // front blade
  gpBox(slide, M.bright, 0.0025, 0.0022, 0.012, 0.0122, 0.012, -0.100);             // a stamp: "COLT" in spirit
  gpCyl(g, M.bright, 0.0076, 0.0076, 0.014, 16, 0, 0.0195, -0.118);                 // barrel bushing
  gpCyl(g, blued, 0.0058, 0.0058, 0.012, 14, 0, 0.0195, -0.128);                    // barrel crown
  gpCyl(g, M.dark, 0.0038, 0.0038, 0.008, 12, 0, 0.0195, -0.134);                   // bore
  gpCyl(g, M.bright, 0.0036, 0.0036, 0.020, 10, 0, 0.0035, -0.112);                 // recoil spring plug under the slide
  gpBox(g, frame, 0.022, 0.020, 0.106, 0, -0.003, -0.022);                          // frame
  gpBox(g, frame, 0.021, 0.011, 0.046, 0, -0.0145, -0.080);                         // dust cover
  gpBox(g, M.dark, 0.0225, 0.0022, 0.060, 0, -0.0052, -0.030);                      // the line where slide meets frame
  gpBox(g, M.bright, 0.005, 0.0075, 0.016, 0, 0.0335, 0.046);                       // spurless hammer
  gpBox(g, M.bright, 0.020, 0.016, 0.020, 0, 0.026, 0.046, -0.34);                  // grip safety / beavertail
  gpBox(g, M.bright, 0.004, 0.0065, 0.022, 0.0135, 0.012, 0.016);                   // thumb safety
  gpBox(g, M.bright, 0.004, 0.008, 0.009, 0.0128, 0.011, -0.014);                   // slide stop
  gpPlate(g, frame, _AKIMBO_GRIP, 0.022, 0);                                        // the grip frame
  [-0.0125, 0.0125].forEach(x => {                                                  // walnut panels, diamond-cut
    gpBox(g, M.wood, 0.004, 0.060, 0.030, x, -0.062, 0.034, 0.30);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++)
      gpBox(g, M.dark, 0.0012, 0.0036, 0.0036, x + Math.sign(x) * 0.0024, -0.036 - r * 0.0105, 0.0285 + c * 0.0068 - r * 0.0031, 0.30 + Math.PI / 4);
    gpCyl(g, M.bright, 0.0034, 0.0034, 0.0014, 12, x + Math.sign(x) * 0.0022, -0.040, 0.026, 0.0, Math.PI / 2);   // the grip screw
  });
  gpBox(g, M.bright, 0.021, 0.044, 0.026, 0, -0.130, 0.047, 0.30);                  // single-stack magazine
  gpBox(g, M.dark, 0.0105, 0.040, 0.0016, 0, -0.130, 0.0345, 0.30);                 // its witness slot
  gpBox(g, M.bright, 0.026, 0.007, 0.032, 0, -0.1555, 0.0545, 0.30);                // floorplate
  _akimboGuard(g, blued, M.bright);
  _akimboFinish(g, slide, -0.150);
  const eject = _akimboBits(g, { geo: new THREE.BoxGeometry(0.0042, 0.0042, 0.0115), mat: _skM(0xd8b040, 180, 0xfff0a0), at: [0.0123, 0.028, -0.030], v: [0.55, 0.38, 0.08], spread: 0.16, life: 0.55, grav: 2.4, spin: 14, n: 4 });
  g._tick = (dt) => eject(dt);
  return g;
}

// Micro Uzi pair: the stamped box receiver with its ridged top cover, a shrouded barrel with its nut, two sight ears, and a cocking
// knob that runs back on every shot; the magazine rises up through the pistol grip.
function buildAkimboUzi() {
  const g = new THREE.Group();
  const M = _milMats(), stamped = gpFinish(0x23282c, .50, .70, 'steel');
  const slide = new THREE.Group(); g.add(slide);
  gpBox(g, stamped, 0.034, 0.040, 0.134, 0, 0.018, -0.040);                         // the receiver, stamped from sheet
  gpBox(g, stamped, 0.030, 0.007, 0.120, 0, 0.0425, -0.040);                        // top cover
  gpBox(g, M.dark, 0.008, 0.0024, 0.112, 0, 0.0462, -0.040);                        // its groove
  for (let i = 0; i < 4; i++) gpBox(g, M.dark, 0.0345, 0.0024, 0.0034, 0, 0.006 + i * 0.0105, -0.040);              // the ribs pressed in the side
  gpBox(slide, M.bright, 0.012, 0.004, 0.034, 0, 0.0475, 0.020);                    // the cocking slot's runner
  gpCyl(slide, M.bright, 0.0072, 0.0062, 0.011, 14, 0.0, 0.0535, 0.020, 0);         // the cocking knob
  gpCyl(slide, M.dark, 0.0035, 0.0035, 0.002, 10, 0.0, 0.0595, 0.020, 0);
  gpBox(g, M.dark, 0.004, 0.010, 0.030, 0.0172, 0.022, -0.016);                     // ejection port
  gpCyl(g, stamped, 0.0108, 0.0108, 0.034, 16, 0, 0.020, -0.122);                   // barrel shroud
  gpCyl(g, M.bright, 0.0095, 0.0095, 0.008, 16, 0, 0.020, -0.141);                  // barrel nut
  gpCyl(g, M.steel, 0.0070, 0.0070, 0.020, 14, 0, 0.020, -0.154);                   // barrel
  gpCyl(g, M.dark, 0.0042, 0.0042, 0.008, 12, 0, 0.020, -0.162);                    // bore
  [-1, 1].forEach(s => gpBox(g, stamped, 0.0030, 0.017, 0.006, s * 0.0058, 0.0520, -0.108));   // the front sight ears
  gpBox(g, M.bright, 0.0016, 0.012, 0.0016, 0, 0.0535, -0.108);                     // and the post between them
  gpBox(g, M.bright, 0.010, 0.006, 0.008, 0, 0.0505, 0.032);                        // flip sight
  gpPlate(g, M.black, _AKIMBO_GRIP, 0.028, 0);                                      // the pistol grip, polymer
  for (let i = 0; i < 5; i++) gpBox(g, M.dark, 0.029, 0.0026, 0.0045, 0, -0.040 - i * 0.015, 0.0125 + i * 0.0042, 0.34);   // finger grooves
  gpBox(g, M.black, 0.020, 0.030, 0.006, 0, -0.050, 0.066, 0.10);                   // the grip safety strap
  gpBox(g, M.steel, 0.022, 0.050, 0.028, 0, -0.132, 0.047, 0.30);                   // the stick magazine
  gpBox(g, M.dark, 0.0105, 0.044, 0.0016, 0, -0.132, 0.0335, 0.30);
  gpBox(g, M.black, 0.027, 0.008, 0.034, 0, -0.1585, 0.0545, 0.30);                 // its base plate
  gpCyl(g, M.bright, 0.0040, 0.0040, 0.003, 10, 0.0175, 0.010, 0.022, 0.0, Math.PI / 2);   // the selector
  _akimboGuard(g, stamped, M.bright);
  _akimboFinish(g, slide, -0.171);
  const eject = _akimboBits(g, { geo: new THREE.BoxGeometry(0.0042, 0.0042, 0.0115), mat: _skM(0xd8b040, 180, 0xfff0a0), at: [0.0172, 0.022, -0.016], v: [0.55, 0.38, 0.08], spread: 0.16, life: 0.55, grav: 2.4, spin: 14, n: 4 });
  g._tick = (dt) => eject(dt);                                                      // a brass casing out of the port on every shot
  return g;
}

// Water-pistol pair: cyan shell, a clear tank on top with the water showing, a white nozzle, and an orange pump grip that is
// the moving part, so the pump goes back and forth with every shot.
function buildAkimboSoaker() {
  const g = new THREE.Group();
  const cyan = _skM(0x19c5e6, 110, 0xc8f6ff), deep = _skM(0x1286a6, 90, 0x9adcf0), orange = _skM(0xff7a1a, 100, 0xffd0a0);
  const white = _skM(0xf2f5f7, 120, 0xffffff), clear = _skGlass(0xcdeeff), water = new THREE.MeshPhongMaterial({ color: 0x2a8cff, shininess: 160, specular: 0xffffff, transparent: true, opacity: 0.78 });
  const inner = GUN_MATS.inner(), yellow = _skM(0xffd23a, 100, 0xffffff);
  const slide = new THREE.Group(); g.add(slide);
  gpBox(g, cyan, 0.026, 0.034, 0.124, 0, 0.012, -0.030);                            // body shell
  gpBox(g, deep, 0.0275, 0.008, 0.070, 0, 0.002, -0.030);                           // a darker band down the side
  gpCyl(g, clear, 0.0235, 0.0235, 0.088, 18, 0, 0.049, -0.026);                     // the tank
  const tankWater = gpCyl(g, water, 0.0200, 0.0200, 0.080, 18, 0, 0.046, -0.026);                     // the water in it
  [-1, 1].forEach(s => gpCyl(g, cyan, 0.0250, 0.0250, 0.006, 18, 0, 0.049, -0.026 + s * 0.047));   // end caps
  gpCyl(g, white, 0.0060, 0.0060, 0.012, 10, 0, 0.0760, -0.026, 0);                 // the filler cap
  for (let i = 0; i < 3; i++) gpCyl(g, white, 0.0014, 0.0014, 0.0155, 8, 0.0, 0.053 - i * 0.0042, -0.074, 0.0, Math.PI / 2);   // the scale lines
  gpCyl(g, white, 0.0140, 0.0115, 0.034, 14, 0, 0.012, -0.104);                     // nozzle
  gpCyl(g, orange, 0.0090, 0.0090, 0.012, 14, 0, 0.012, -0.126);                    // the spout
  gpCyl(g, inner, 0.0040, 0.0040, 0.006, 10, 0, 0.012, -0.131);                     // and its hole
  gpBox(slide, orange, 0.028, 0.020, 0.046, 0, -0.014, -0.076);                     // pump grip under the barrel
  for (let i = 0; i < 4; i++) gpBox(slide, deep, 0.0295, 0.0036, 0.0036, 0, -0.014, -0.092 + i * 0.0105);        // its ridges
  gpPlate(g, cyan, _AKIMBO_GRIP, 0.024, 0);                                         // grip
  [-0.0135, 0.0135].forEach(x => { for (let i = 0; i < 4; i++) gpBox(g, orange, 0.0045, 0.0026, 0.026, x, -0.042 - i * 0.014, 0.038 - i * 0.004, 0.30); });
  gpBox(g, orange, 0.007, 0.022, 0.009, 0, -0.016, 0.000, 0.2);                     // a big orange trigger
  gpBox(g, yellow, 0.020, 0.028, 0.024, 0, -0.130, 0.047, 0.30);                    // the little reservoir at the heel
  gpBox(g, orange, 0.024, 0.006, 0.028, 0, -0.1465, 0.052, 0.30);
  const bubbles = []; for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 6, 5), _skGlass(0xffffff)); g.add(b); bubbles.push(b); }   // bubbles in the tank
  _akimboFinish(g, slide, -0.140, 0.012);
  const drops = _akimboBits(g, { geo: new THREE.SphereGeometry(0.0034, 6, 5), mat: new THREE.MeshBasicMaterial({ color: 0x6ac8ff }), at: [0, 0.012, -0.136], v: [0, 0.10, -1.2], spread: 0.22, life: 0.5, grav: 3.2, spin: 0, n: 6 });
  g._tick = (dt, now) => {
    const t = now / 1000; tankWater.rotation.z = Math.sin(t * 2.6) * 0.07; tankWater.rotation.x = Math.PI / 2 + Math.sin(t * 2.1) * 0.03;      // it sloshes
    bubbles.forEach((b, i) => { const k = (t * 0.4 + i / 4) % 1; b.position.set(Math.sin(t * 2 + i) * 0.010, 0.040 + k * 0.014, -0.026 + (i - 1.5) * 0.020); });
    drops(dt);
  };
  return g;
}

// Stapler pair: a red top arm on a dark base with a chrome strip down the spine, the hinge at the back, a staple strip standing in
// where the magazine goes, and a rubber pistol grip because a stapler has none. The arm is the slide.
function buildAkimboStapler() {
  const g = new THREE.Group();
  const red = _skM(0xd7261e, 120, 0xffb0a8), base = _skM(0x23262b, 70, 0x80848c), chrome = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const rubber = _skM(0x15171a, 30, 0x484c52), tape = _skM(0xf2efe6, 60, 0xffffff);
  const slide = new THREE.Group(); g.add(slide);
  gpBox(g, base, 0.027, 0.014, 0.150, 0, 0.004, -0.036);                            // the base plate
  gpBox(g, rubber, 0.022, 0.0036, 0.040, 0, -0.0045, -0.096);                       // its rubber foot
  gpBox(g, chrome, 0.012, 0.010, 0.040, 0, 0.0145, -0.104);                         // the anvil the staple closes on
  gpBox(g, inner, 0.0040, 0.0028, 0.016, 0, 0.0200, -0.104);                        // and its groove
  gpCyl(g, chrome, 0.0062, 0.0062, 0.032, 12, 0, 0.026, 0.040, Math.PI / 2, Math.PI / 2);   // the hinge pin
  gpBox(g, base, 0.029, 0.018, 0.012, 0, 0.016, 0.042);                             // and its lugs
  gpBox(slide, red, 0.029, 0.022, 0.150, 0, 0.0285, -0.034);                        // the top arm
  gpBox(slide, red, 0.0295, 0.008, 0.138, 0, 0.0155, -0.030);                       // its skirt
  gpBox(slide, chrome, 0.013, 0.0026, 0.124, 0, 0.0407, -0.034);                    // the chrome spine
  gpBox(slide, base, 0.020, 0.010, 0.026, 0, 0.0195, -0.114);                       // the head, where the staple leaves
  gpBox(slide, inner, 0.0036, 0.0036, 0.006, 0, 0.0145, -0.128);                    // its mouth
  for (let i = 0; i < 5; i++) gpBox(slide, base, 0.0300, 0.0026, 0.0045, 0, 0.0302, -0.008 - i * 0.0075);       // a ridged thumb pad
  gpBox(slide, tape, 0.0016, 0.010, 0.040, 0.0150, 0.0290, -0.058);                 // a label on the side: "20 SHEETS"
  gpBox(slide, red, 0.0295, 0.014, 0.012, 0, 0.0285, 0.040);                        // the knuckle at the hinge
  gpPlate(g, rubber, _AKIMBO_GRIP, 0.026, 0);                                       // the pistol grip, rubber
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.027, 0.0024, 0.005, 0, -0.040 - i * 0.015, 0.0125 + i * 0.0042, 0.34);
  gpBox(g, chrome, 0.011, 0.058, 0.014, 0, -0.130, 0.047, 0.30);                    // the staple strip
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.0125, 0.0016, 0.015, 0, -0.112 - i * 0.0105, 0.0405 + i * 0.0016, 0.30);
  gpBox(g, rubber, 0.017, 0.007, 0.022, 0, -0.1625, 0.056, 0.30);
  _akimboGuard(g, base, chrome);
  gpBox(g, tape, 0.0016, 0.006, 0.020, -0.0146, 0.0300, -0.070);                   // a "SWING" sticker on the other side
  gpBox(g, red, 0.0017, 0.004, 0.012, -0.0148, 0.0300, -0.070);
  _akimboFinish(g, slide, -0.140, 0.016);
  const staples = _akimboBits(g, { geo: new THREE.BoxGeometry(0.010, 0.0016, 0.0016), mat: _skM(0xd8dce2, 200, 0xffffff), at: [0, 0.0145, -0.132], v: [0, 0.05, -1.3], spread: 0.18, life: 0.35, grav: 1.5, spin: 18, n: 5 });
  g._tick = (dt) => staples(dt);                                                    // a staple leaves with every shot
  return g;
}

// Banana pair: five segments bent into the curve, a brown stalk at the heel and a brown tip for the muzzle, spots, and three
// peeled strips hanging under the heel where the hand goes.
function buildAkimboBanana() {
  const g = new THREE.Group();
  const yellow = _skM(0xf6d02a, 70, 0xfff2a0), ripe = _skM(0xe9b81c, 60, 0xffe58a), brown = _skM(0x4a3418, 25, 0x6a5030), spot = _skM(0x3a2810, 10, 0x4a3820);
  const peel = _skM(0xf4e9a2, 40, 0xffffff), pith = _skM(0xfaf5d8, 30, 0xffffff), inner = GUN_MATS.inner();
  const slide = new THREE.Group(); g.add(slide);
  // (z, y) of each segment's middle, and the tilt that follows the curve: the middle sags and both ends come up
  [[-0.108, 0.020, 0.30], [-0.070, 0.008, 0.18], [-0.030, 0.001, 0.05], [0.010, 0.0, -0.06], [0.046, 0.009, -0.22]].forEach(([z, y, rx], i) => {
    gpBox(g, i % 2 ? ripe : yellow, 0.030 - (i === 0 ? 0.006 : 0), 0.026 - (i === 0 ? 0.004 : 0), 0.046, 0, y, z, rx);
    gpBox(g, i % 2 ? yellow : ripe, 0.020, 0.0044, 0.040, 0, y + 0.0132, z - 0.002, rx);          // the ridge along the top
  });
  [[-0.050, 0.0, 0.0150], [-0.008, -0.0045, 0.0140], [0.030, 0.0, -0.0120], [-0.096, 0.012, 0.0140]].forEach(([z, y, x]) => {
    gpBox(g, spot, 0.0030, 0.0042, 0.0050, x, 0.001 + y, z, 0.1, 0.3);                            // brown spots
  });
  gpBox(g, brown, 0.012, 0.012, 0.020, 0, 0.0185, 0.070, -0.30);                                    // the stalk
  gpBox(g, brown, 0.017, 0.010, 0.010, 0, 0.0240, 0.082, -0.45);
  gpCyl(g, brown, 0.0075, 0.0105, 0.020, 12, 0, 0.0200, -0.141);                                    // the tip, which is the muzzle
  gpCyl(g, inner, 0.0042, 0.0042, 0.008, 12, 0, 0.0200, -0.151);
  gpBox(g, pith, 0.020, 0.020, 0.002, 0, 0.0200, -0.1325);                                          // the pale ring where the peel met the tip
  [[-0.012, 0.0, 0.04], [0.0, 0.0, 0.0], [0.012, 0.0, -0.04]].forEach(([x, , rz], i) => {            // three peeled strips: the grip
    gpBox(g, peel, 0.0055, 0.064, 0.026, x, -0.050, 0.034 + i * 0.002, 0.18, 0, rz);
    gpBox(g, pith, 0.0030, 0.058, 0.020, x * 0.7, -0.052, 0.0285 + i * 0.002, 0.18, 0, rz);
    gpBox(g, brown, 0.0070, 0.0070, 0.010, x, -0.084, 0.044 + i * 0.002, 0.18, 0, rz);                // a bruised tip
  });
  gpBox(g, peel, 0.0050, 0.016, 0.005, 0, -0.020, 0.000, 0.2);                                      // a small strip for the trigger
  const flap = gpBox(g, peel, 0.0050, 0.020, 0.005, 0.0, -0.092, 0.050, 0.2);                       // a loose bit of peel that flaps
  const label = _skM(0x2a9a3a, 40, 0xbfffcf); gpBox(g, label, 0.0016, 0.012, 0.018, 0.0152, 0.004, -0.022, 0.0, 0, 0.0);    // the sticker on the side
  gpBox(g, _skM(0xf8f8f0, 30), 0.0018, 0.005, 0.005, 0.0156, 0.004, -0.022);
  const fly = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 6, 5), new THREE.MeshBasicMaterial({ color: 0x1a1a1a })); g.add(fly);   // and a fruit fly
  _akimboFinish(g, slide, -0.158);
  g._tick = (dt, now) => {
    const t = now / 1000, fired = !!(g._flash && g._flash.visible);
    fly.position.set(Math.cos(t * 5.2) * 0.026, 0.040 + Math.sin(t * 7.1) * 0.010, 0.010 + Math.sin(t * 5.2) * 0.040);
    flap.rotation.x = 0.2 + Math.sin(t * 4) * 0.12 + (fired ? 0.5 : 0);
  };
  return g;
}

function buildAkimbo1911Pair() { return _akimboPair(buildAkimbo1911); }

function buildAkimboUziPair() { return _akimboPair(buildAkimboUzi); }

function buildAkimboSoakerPair() { return _akimboPair(buildAkimboSoaker); }

function buildAkimboStaplerPair() { return _akimboPair(buildAkimboStapler); }

function buildAkimboBananaPair() { return _akimboPair(buildAkimboBanana); }

function buildFartGun() {
  // 💨 Pistol -> the fart gun, as a gadget. A chrome-and-green gizmo that happens to be shaped like a pistol: a clear tank of
  // glowing green gas on top with bubbles drifting up in it, a pressure gauge on each flank with a needle that never settles,
  // a yellow bellows under the front that is the pump, an antenna with a bulb, and a chrome flared nozzle ringed in green.
  // (It used to be a green cushion with brown hoses, which read as something else entirely.)
  const g = new THREE.Group();
  const chrome = new THREE.MeshPhongMaterial({ color: 0xcfd6dc, shininess: 210, specular: 0xffffff });
  const green  = new THREE.MeshPhongMaterial({ color: 0x39c24a, shininess: 120, specular: 0xb8ffc0 });
  const yellow = new THREE.MeshPhongMaterial({ color: 0xffd02a, shininess: 110, specular: 0xfff0a0 });
  const teal   = new THREE.MeshPhongMaterial({ color: 0x1f6f78, shininess: 70, specular: 0x6ac0c8 });
  const dark   = new THREE.MeshPhongMaterial({ color: 0x2a3036, shininess: 60, specular: 0x5a626a });
  const white  = new THREE.MeshPhongMaterial({ color: 0xf4f6f8, shininess: 90, specular: 0xffffff });
  const glass  = new THREE.MeshPhongMaterial({ color: 0xd8ffe0, shininess: 240, specular: 0xffffff, transparent: true, opacity: 0.24, depthWrite: false });
  const fluid  = new THREE.MeshBasicMaterial({ color: 0x7dff4a, transparent: true, opacity: 0.55, depthWrite: false });
  const lit    = new THREE.MeshBasicMaterial({ color: 0xa6ff4a });
  const gas = new THREE.MeshBasicMaterial({ color: 0xa6ff4a, transparent: true, opacity: 0.34,
    blending: THREE.AdditiveBlending, depthWrite: false });
  gpBox(g, chrome, 0.038, 0.044, 0.140, 0, 0.004, -0.045);                       // the housing
  gpBox(g, green, 0.0394, 0.008, 0.120, 0, 0.004, -0.045);                       // a green band round it
  [-1, 1].forEach(sx => {
    for (let i = 0; i < 3; i++) gpBox(g, dark, 0.0022, 0.010, 0.004, sx * 0.0192, 0.016, -0.080 - i * 0.010);   // vents
  });
  // the tank on top, the gas in it, and bubbles rising
  gpCyl(g, glass, 0.016, 0.016, 0.110, 18, 0, 0.044, -0.050);
  gpCyl(g, fluid, 0.0135, 0.0135, 0.104, 18, 0, 0.044, -0.050);
  [-0.1075, 0.0075].forEach(z => gpCyl(g, chrome, 0.0175, 0.0175, 0.008, 18, 0, 0.044, z));
  const bubbles = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.0034 + (i % 2) * 0.0016, 8, 6), new THREE.MeshBasicMaterial({ color: 0xeaffd8, transparent: true, opacity: 0.85, depthWrite: false }));
    m.position.set((i - 1.5) * 0.003, 0.040, -0.085 + i * 0.026); g.add(m); bubbles.push({ m, ph: i * 1.7, x: m.position.x, z: m.position.z });
  }
  // a pressure gauge on each flank, with a needle
  const needles = [];
  [-1, 1].forEach(sx => {
    gpCyl(g, chrome, 0.0135, 0.0135, 0.003, 18, sx * 0.0198, 0.006, 0.006, 0, Math.PI / 2);   // bezel
    gpCyl(g, white, 0.0112, 0.0112, 0.004, 18, sx * 0.0200, 0.006, 0.006, 0, Math.PI / 2);    // face
    gpBox(g, new THREE.MeshBasicMaterial({ color: 0xff3a2a }), 0.0016, 0.0016, 0.0095, sx * 0.0224, 0.006, 0.006).userData.needle = true;
    needles.push(g.children[g.children.length - 1]);
    gpBox(g, dark, 0.0014, 0.0014, 0.0030, sx * 0.0224, 0.006, 0.0125);                         // the red zone, a tick at the end of the scale
  });
  // the bellows under the front: stacked discs that squeeze
  const bellows = [];
  for (let i = 0; i < 5; i++) {
    const d = gpCyl(g, i % 2 ? yellow : dark, i % 2 ? 0.0145 : 0.0122, i % 2 ? 0.0145 : 0.0122, 0.008, 16, 0, -0.016, -0.062 - i * 0.0085);
    bellows.push({ m: d, z: d.position.z });
  }
  // the nozzle: flared chrome, a lit green ring and a dark mouth
  gpCyl(g, chrome, 0.012, 0.026, 0.044, 20, 0, 0.010, -0.137);
  gpCyl(g, lit, 0.0272, 0.0272, 0.004, 20, 0, 0.010, -0.1585);
  gpCyl(g, dark, 0.0205, 0.0205, 0.003, 20, 0, 0.010, -0.1612);
  // the antenna and its bulb, and a knob
  gpCyl(g, chrome, 0.0016, 0.0016, 0.040, 6, -0.010, 0.056, 0.016);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 8), lit); bulb.position.set(-0.010, 0.0775, 0.016); g.add(bulb);
  gpCyl(g, yellow, 0.007, 0.007, 0.010, 12, 0.011, 0.034, 0.020);
  // grip, guard, trigger
  gpPlate(g, teal, [[0.034,-0.016],[0.062,-0.032],[0.070,-0.110],[0.042,-0.124],[0.016,-0.058],[0.012,-0.020]], 0.034, 0);
  [-1, 1].forEach(sx => gpBox(g, green, 0.0022, 0.040, 0.003, sx * 0.0178, -0.062, 0.050));
  gpBox(g, chrome, 0.010, 0.004, 0.036, 0, -0.040, -0.012);
  gpBox(g, chrome, 0.010, 0.022, 0.004, 0, -0.029, -0.030);
  gpBox(g, yellow, 0.006, 0.016, 0.006, 0, -0.026, 0.004, 0.2);
  // the gas hanging about at the muzzle (always on) and the flash
  const puffs = [];
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.014 + i * 0.004, 8, 6), gas);
    puff.position.set((i - 1) * 0.014, 0.016 + i * 0.004, -0.186 - i * 0.016);
    puff.scale.set(1.25, 0.75, 1.0);
    puff.userData.legendFx = true;
    g.add(puff); puffs.push(puff);
  }
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 7), gas);
  flash.visible = false; flash.position.set(0, 0.010, -0.184); g.add(flash);
  const oldTick = g._tick;
  g._tick = (dt, now, assembling) => {
    if (oldTick) oldTick(dt, now, assembling);
    if (assembling) return;
    const t = performance.now() * 0.001;
    puffs.forEach(o => {
      o.material.opacity = 0.22 + 0.12 * Math.sin(t * 5.2 + o.position.z * 40);
      o.scale.x = 1.25 + 0.10 * Math.sin(t * 3.6 + o.position.x * 20);
    });
    bubbles.forEach(b => {                                                      // up through the gas and round again
      const k = (t * 0.45 + b.ph) % 1;
      b.m.position.set(b.x + Math.sin(t * 3 + b.ph) * 0.003, 0.034 + k * 0.020, b.z);
      b.m.material.opacity = 0.85 * Math.sin(k * Math.PI);
    });
    needles.forEach((n, i) => { n.rotation.x = 0.9 * Math.sin(t * 2.1 + i) + 0.35 * Math.sin(t * 7.3); });   // the gauge cannot make up its mind
    bellows.forEach((bl, i) => { bl.m.position.z = bl.z + 0.0018 * Math.sin(t * 2.4 + i * 0.5) * (i % 2 ? 1 : -1); });   // and the bellows breathes
    bulb.scale.setScalar(1 + 0.25 * Math.sin(t * 6));
  };
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22);
  return g;
}

function buildRayGun() {
  const g = new THREE.Group();
  const chrome = GUN_MATS.bright(), dark = GUN_MATS.inner();
  const mint = new THREE.MeshPhongMaterial({ color: 0x34d6b4, shininess: 160, specular: 0xffffff });
  const red = new THREE.MeshPhongMaterial({ color: 0xe23a3a, shininess: 130, specular: 0xffffff });
  const glass = new THREE.MeshPhongMaterial({ color: 0xb8fff0, shininess: 220, specular: 0xffffff, transparent: true, opacity: 0.44 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x55ffdd });
  gpCyl(g, chrome, 0.030, 0.036, 0.120, 18, 0, 0.012, -0.010);
  gpCyl(g, glass, 0.026, 0.026, 0.105, 18, 0, 0.012, -0.010);
  gpCyl(g, mint, 0.020, 0.032, 0.130, 18, 0, 0.012, -0.124);
  for (let i = 0; i < 5; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.0032, 6, 18), i % 2 ? red : chrome);
    ring.rotation.y = Math.PI / 2; ring.position.set(0, 0.012, -0.064 - i * 0.026); g.add(ring);
  }
  gpCyl(g, glow, 0.006, 0.006, 0.210, 10, 0, 0.012, -0.102);
  gpCyl(g, red, 0.014, 0.014, 0.040, 12, 0, 0.012, -0.208);
  gpCyl(g, glow, 0.007, 0.007, 0.008, 12, 0, 0.012, -0.232);
  [1, -1].forEach(sd => gpBox(g, red, 0.010, 0.038, 0.075, sd * 0.030, 0.012, -0.112, 0, 0, sd * 0.45));
  gpPlate(g, dark, [[0.060,-0.022],[0.090,-0.034],[0.094,-0.096],[0.064,-0.112],[0.042,-0.054],[0.040,-0.026]], 0.033, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0034, 6, 12, Math.PI * 1.05), mint);
  guard.rotation.set(0, Math.PI / 2, -0.4); guard.position.set(0, -0.034, 0.038); g.add(guard);
  gpBox(g, chrome, 0.005, 0.014, 0.005, 0, -0.026, 0.038, 0.2);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 7), glow);
  flash.visible = false; flash.position.set(0, 0.012, -0.238); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildSingularityShotgun() {
  const g = buildSG8();
  const black = new THREE.MeshPhongMaterial({ color: 0x050507, shininess: 240, specular: 0xffffff });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const voidM = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const flash = g._flash;
  g.traverse(m => { if (m.isMesh && m !== flash && (!m.material || !m.material.transparent)) m.material = black; });
  for (let i = 0; i < 4; i++) {
    const z = -0.060 - i * 0.052;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.028 + i * 0.002, 0.0025, 6, 30), white);
    ring.rotation.y = Math.PI / 2; ring.position.set(0, 0.020, z); ring.userData.eqFx = true; g.add(ring);
  }
  const hole = new THREE.Mesh(new THREE.SphereGeometry(0.025, 14, 10), voidM);
  hole.scale.set(1, 1, 0.35); hole.position.set(0, 0.020, -0.258); hole.userData.eqFx = true; g.add(hole);
  const oldTick = g._tick;
  g._tick = (dt, now, assembling) => {
    if (oldTick) oldTick(dt, now, assembling);
    if (assembling) return;
    for (const c of g.children) if (c.userData?.eqFx) {
      c.rotation.z += dt * 1.8;
      c.scale.setScalar(1 + Math.sin(now * 4 + c.position.z * 20) * 0.035);
    }
  };
  if (flash && flash.material) flash.material = white;
  g._greebled = true; g._handDetailed = true;
  return g;
}

function buildBubbleBlaster() {
  const g = new THREE.Group();
  const clear = new THREE.MeshPhongMaterial({ color: 0xc8f7ff, shininess: 220, specular: 0xffffff, transparent: true, opacity: 0.42 });
  const blue = new THREE.MeshPhongMaterial({ color: 0x3aa8e8, shininess: 120, specular: 0xffffff });
  const pink = new THREE.MeshPhongMaterial({ color: 0xff7ab8, shininess: 100, specular: 0xffffff });
  const dark = GUN_MATS.inner(), glow = new THREE.MeshBasicMaterial({ color: 0x9ffcff });
  gpBox(g, blue, 0.050, 0.052, 0.170, 0, 0.014, 0.010);
  gpCyl(g, clear, 0.036, 0.036, 0.110, 18, 0, 0.050, -0.020, Math.PI / 2);
  const bubs = [];
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.005 + (i % 4) * 0.0012, 8, 6), clear);
    b.position.set((Math.random() - 0.5) * 0.040, 0.050 + (Math.random() - 0.5) * 0.034, -0.060 + i * 0.014); g.add(b); bubs.push({ m: b, ph: Math.random() * 6.3, z: b.position.z, x: b.position.x });
  }
  const soap = new THREE.Mesh(new THREE.CylinderGeometry(0.0335, 0.0335, 0.090, 18, 1, true), new THREE.MeshBasicMaterial({ color: 0x9ae8ff, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  soap.rotation.x = Math.PI / 2; soap.position.set(0, 0.050, -0.020); g.add(soap);                     // the solution, with a level
  gpCyl(g, pink, 0.018, 0.026, 0.105, 16, 0, 0.016, -0.122);
  gpCyl(g, glow, 0.008, 0.008, 0.012, 12, 0, 0.016, -0.182);
  gpBox(g, dark, 0.032, 0.076, 0.030, 0, -0.062, 0.050, 0.24);
  gpBox(g, pink, 0.038, 0.010, 0.034, 0, -0.106, 0.058, 0.24);
  const wandRing = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0028, 6, 18), pink); wandRing.position.set(0, 0.016, -0.186); g.add(wandRing);     // the wand ring at the muzzle
  const film = new THREE.Mesh(new THREE.CircleGeometry(0.0185, 18), new THREE.MeshBasicMaterial({ color: 0xcaf4ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); film.position.set(0, 0.016, -0.186); g.add(film);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.011, 14), new THREE.MeshBasicMaterial({ color: 0xf8f8f0 })); dial.position.set(-0.0258, 0.020, 0.040); dial.rotation.y = -Math.PI / 2; g.add(dial);   // a pressure gauge on the side
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.0095, 0.001), new THREE.MeshBasicMaterial({ color: 0xd83030 })); needle.position.set(-0.0262, 0.020, 0.040); needle.rotation.y = -Math.PI / 2; g.add(needle);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 7), clear);
  flash.visible = false; flash.position.set(0, 0.016, -0.188); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g._tick = (dt, now) => {
    const fired = !!(g._flash && g._flash.visible), t = now / 1000;
    bubs.forEach(b => { b.m.position.y = 0.050 + Math.sin(t * 1.7 + b.ph) * 0.014; b.m.position.x = b.x + Math.cos(t * 1.3 + b.ph) * 0.006; });      // they bob about in the tank
    film.scale.setScalar(1 + (fired ? 0.15 : 0.03 * Math.sin(t * 5))); needle.rotation.z = (fired ? -1.1 : -0.4 + 0.08 * Math.sin(t * 3));
  };
  g.position.set(0.12, -0.1, -0.25); return g;
}

// A skin that is a different GUN, not a different colour. The weapon keeps its
// id, its stats, its reload track and its prop beats -- only the thing in your
// hands changes -- so everything downstream (reload, inspect, hands, anchors,
// audio) works on it without knowing it happened.
// 🌶️ Chain Gun -> Pepper Grinder. The grinding head up top IS the barrel
// cluster — four stubby chambers that spin up exactly like the real gun's
// barrels (same _barrelCluster/_spinRate rig), just dressed as a kitchen tool.
function buildPepperGrinder() {
  const g = new THREE.Group();
  const wood = new THREE.MeshPhongMaterial({ color: 0x8a5a30, shininess: 40, specular: 0x6a4020 });
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright();
  const black = new THREE.MeshLambertMaterial({ color: 0x1c1c1c });
  gpCyl(g, wood, 0.044, 0.050, 0.170, 14, 0, 0.000, 0.040, 0.7);
  gpCyl(g, steel, 0.044, 0.044, 0.012, 14, 0, 0.088, 0.040);
  const barrelCluster = new THREE.Group();
  barrelCluster.position.set(0, 0.096, -0.040);
  g.add(barrelCluster);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.060, 10), black);
    tube.position.set(Math.cos(a) * 0.024, Math.sin(a) * 0.024, 0);
    tube.rotation.z = Math.PI / 2; barrelCluster.add(tube);
  }
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.030, 14), steel);
  head.rotation.z = -Math.PI / 2; head.position.set(0, 0.096, -0.066); g.add(head);
  g._barrelCluster = barrelCluster;
  g._spinRate = 10;
  const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.050, 8), bright);
  crank.position.set(0.050, 0.096, 0.040); g.add(crank);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), black);
  knob.position.set(0.050, 0.096, 0.066); g.add(knob);
  gpBox(g, steel, 0.090, 0.012, 0.070, 0, -0.012, 0.070);
  gpPlate(g, GUN_MATS.grip(), [[0.020,-0.026],[0.046,-0.038],[0.052,-0.112],[0.024,-0.126],[0.002,-0.070],[0.000,-0.030]], 0.036, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0034, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.044, -0.004); g.add(guard);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 7), new THREE.MeshBasicMaterial({ color: 0xffbb55 }));
  flash.visible = false; flash.position.set(0, 0.096, -0.090); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

// 🎉 Gunslinger -> Confetti Popper. Same revolving-cylinder rig (gpPart/_chambers)
// as buildCapGun — the "cylinder" is a ring of six paper streamer tubes.
function buildConfettiPopper() {
  const g = new THREE.Group();
  const bright = GUN_MATS.bright(), grip = GUN_MATS.grip();
  const foil = new THREE.MeshPhongMaterial({ color: 0xffcc22, shininess: 150, specular: 0xffffff });
  const paper = new THREE.MeshLambertMaterial({ color: 0xff4466 });
  gpBox(g, foil, 0.026, 0.040, 0.082, 0, 0.014, 0.020);
  gpBox(g, bright, 0.027, 0.006, 0.064, 0, 0.032, 0.020);
  gpPart(g, 'main', () => {
    gpCyl(g, foil, 0.026, 0.026, 0.040, 12, 0, 0.012, -0.010);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      gpCyl(g, paper, 0.0055, 0.0055, 0.044, 8, Math.cos(a) * 0.015, 0.012 + Math.sin(a) * 0.015, -0.010);
    }
  }, { x: 0, y: 0.012, z: -0.010 });
  g._parts.main._chambers = 6;
  gpCyl(g, foil, 0.013, 0.013, 0.100, 12, 0, 0.014, -0.080);
  gpCyl(g, bright, 0.015, 0.015, 0.010, 12, 0, 0.014, -0.128);
  const streamerColors = [0xffdd33, 0x33ccff, 0xff66aa, 0x66ff88, 0xffaa33, 0xaa66ff];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const streamer = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.060, 5),
      new THREE.MeshLambertMaterial({ color: streamerColors[i] }));
    streamer.position.set(Math.cos(a) * 0.012, 0.014 + Math.sin(a) * 0.012, -0.150);
    streamer.rotation.set(0.3, 0, a); g.add(streamer);
  }
  gpPlate(g, grip, [[0.058,-0.010],[0.082,-0.024],[0.086,-0.092],[0.058,-0.104],[0.038,-0.048],[0.036,-0.018]], 0.032, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0032, 6, 12, Math.PI * 1.05), foil);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.022, 0.020); g.add(guard);
  gpBox(g, bright, 0.005, 0.012, 0.005, 0, -0.012, 0.020, 0.2);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 7), new THREE.MeshBasicMaterial({ color: 0xffee99 }));
  flash.visible = false; flash.position.set(0, 0.014, -0.158); g.add(flash);
  g._flash = flash; g._kickZ = 0.007; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

// 🍾 Javelin Launcher -> Champagne Popper. Same shoulder-tube silhouette as
// buildRPG, dressed as party supplies — the "warhead" is the cork.
function buildChampagnePopper() {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhongMaterial({ color: 0x2a5a2a, shininess: 120, specular: 0x88bb88, transparent: true, opacity: 0.85 });
  const foilMat = new THREE.MeshPhongMaterial({ color: 0xd8b84a, shininess: 150, specular: 0xffffff });
  const cork = new THREE.MeshLambertMaterial({ color: 0xc89860 });
  const steel = GUN_MATS.steel(), poly = GUN_MATS.polymer();
  gpCyl(g, glass, 0.052, 0.052, 0.280, 16, 0, 0.010, 0.040);
  gpCyl(g, glass, 0.052, 0.030, 0.090, 16, 0, 0.010, -0.145);
  gpCyl(g, foilMat, 0.030, 0.030, 0.050, 14, 0, 0.010, -0.188);
  gpCyl(g, cork, 0.022, 0.026, 0.040, 12, 0, 0.010, -0.222);
  gpCyl(g, steel, 0.0075, 0.0075, 0.020, 8, 0, 0.010, -0.244);
  gpBox(g, poly, 0.080, 0.070, 0.090, 0, -0.050, 0.100);
  gpBox(g, poly, 0.040, 0.050, 0.140, 0, -0.060, 0.220, 0.10);
  gpBox(g, steel, 0.090, 0.012, 0.070, 0, -0.012, 0.070);
  const wire = new THREE.MeshPhongMaterial({ color: 0xc8ccd2, shininess: 180, specular: 0xffffff });
  for (let i = 0; i < 3; i++) gpCyl(g, wire, 0.026 + i * 0.0006, 0.026 + i * 0.0006, 0.003, 12, 0, 0.010, -0.204 - i * 0.012);     // the muselet's wire cage
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI; gpBox(g, wire, 0.0025, 0.0025, 0.036, Math.cos(a) * 0.017, 0.010 + Math.sin(a) * 0.017, -0.222); }
  gpCyl(g, foilMat, 0.0535, 0.0535, 0.020, 16, 0, 0.010, -0.100);                                          // the foil collar on the neck
  const lab = new THREE.MeshPhongMaterial({ color: 0xf2e8c8, shininess: 20 });
  gpCyl(g, lab, 0.0525, 0.0525, 0.090, 16, 0, 0.010, 0.050);                                                // the label
  gpCyl(g, foilMat, 0.0530, 0.0530, 0.006, 16, 0, 0.010, 0.098); gpCyl(g, foilMat, 0.0530, 0.0530, 0.006, 16, 0, 0.010, 0.002);
  for (let i = 0; i < 3; i++) gpBox(g, new THREE.MeshPhongMaterial({ color: 0x2a2a2a }), 0.020, 0.004 + (i === 1 ? 0.002 : 0), 0.002, 0, 0.010 + 0.0, 0.0 + 0.0).position.set(0, 0.0625, 0.030 + i * 0.012);   // lettering on it
  const fizz = new THREE.MeshBasicMaterial({ color: 0xfff4c8, transparent: true, opacity: 0.6, depthWrite: false });
  const bub = []; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 6, 5), fizz); g.add(m); bub.push(m); }
  g._tick = (dt, now) => { const t = now / 1000, fired = !!(g._flash && g._flash.visible); bub.forEach((m, i) => { const k = (t * (fired ? 1.6 : 0.5) + i / 8) % 1; m.position.set(Math.cos(i * 2.4) * 0.040, 0.010 + Math.sin(i * 2.4) * 0.040 * 0.9, 0.140 - k * 0.340); }); };   // bubbles rising through the glass
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.040, 8, 7), new THREE.MeshBasicMaterial({ color: 0xffeeaa }));
  flash.visible = false; flash.position.set(0, 0.010, -0.270); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

// A series of skins that take the gun and put it in a different century: a dark violet-and-indigo shell, edges and
// panels that light up pink and cyan, a hologram sight floating above the receiver, and rings of light turning
// round the barrel with a few shards of data in orbit. The gun underneath is the stock one -- same shape, same working
// parts, same reload -- so what changes is the finish and what hovers around it.
const CYBER_PALETTES = {
  violet: { body: [0x120a24, 0x1d1238, 0x2a1a50], metal: 0x3a2f66, trim: 0xff2bd6, alt: 0x00e5ff, ring: 0x9a6cff },
  cyan:   { body: [0x07162a, 0x0d2440, 0x16355c], metal: 0x2a4a6a, trim: 0x00e5ff, alt: 0xff3df0, ring: 0x6a8cff },
  pink:   { body: [0x240a1e, 0x381436, 0x50205a], metal: 0x5a2a5a, trim: 0xff3df0, alt: 0x00f0ff, ring: 0xff7ad8 },
};

function _cyberize(g, o = {}) {
  const pal = CYBER_PALETTES[o.palette] || CYBER_PALETTES.violet;
  const mats = pal.body.map((c, i) => { const m = new THREE.MeshStandardMaterial({ color: c, metalness: 0.78 - i * 0.08, roughness: 0.26 + i * 0.07, envMapIntensity: 1.3 });
    m.userData.metalDone = true; m.userData.skinLock = true; return m; });
  const metal = new THREE.MeshStandardMaterial({ color: pal.metal, metalness: 0.9, roughness: 0.22, envMapIntensity: 1.4 });
  metal.userData.metalDone = true; metal.userData.skinLock = true;
  const glow = (c, a = 1) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending }); m.fog = false; return m; };
  const trimA = glow(pal.trim), trimB = glow(pal.alt), ringM = glow(pal.ring, 0.95);
  // 1. the shell: every solid part re-finished by size, so the big pieces are the deep violet and the fittings catch light
  const parts = [];
  g.updateMatrixWorld(true);
  g.traverse(m => {
    if (!m.isMesh || !m.geometry || (m.userData && m.userData.vmHand)) return;
    const mt = Array.isArray(m.material) ? m.material[0] : m.material;
    if (!mt || mt.isMeshBasicMaterial || mt.transparent || (mt.emissive && mt.emissive.getHex() !== 0)) return;
    m.geometry.computeBoundingBox();
    const sz = m.geometry.boundingBox.getSize(new THREE.Vector3()), sc = new THREE.Vector3(); m.getWorldScale(sc);
    const vol = sz.x * sz.y * sz.z * sc.x * sc.y * sc.z;
    parts.push({ m, vol, sz: sz.clone().multiply(sc) });
  });
  for (const p of parts) p.m.material = p.vol > 4e-6 ? mats[0] : p.vol > 1.2e-6 ? mats[1] : p.vol > 2.5e-7 ? mats[2] : metal;
  // 2. light along the edges of the three biggest boxy parts, and a lit panel in each flank
  const big = parts.filter(p => p.m.geometry.type === 'BoxGeometry' || p.m.geometry.type === 'ExtrudeGeometry').sort((a, b) => b.vol - a.vol).slice(0, 3);
  big.forEach((p, i) => {
    const gb = p.m.geometry.boundingBox, c = gb.getCenter(new THREE.Vector3()), sx = gb.max.x - gb.min.x, sy = gb.max.y - gb.min.y, sz = gb.max.z - gb.min.z;
    if (sz < 0.03) return;
    const t = 0.0016, mat = i % 2 ? trimB : trimA;
    for (const sx2 of [-1, 1]) {   // a thin line along each top edge
      const e = new THREE.Mesh(new THREE.BoxGeometry(t, t, sz * 0.9), mat);
      e.position.set(c.x + sx2 * (sx / 2 + t * 0.2), gb.max.y - sy * 0.12, c.z); e.userData.neon = true; p.m.add(e);
    }
    const panel = new THREE.Mesh(new THREE.BoxGeometry(t, Math.max(0.004, sy * 0.20), sz * 0.34), i % 2 ? trimA : trimB);
    panel.position.set(c.x + (sx / 2 + t * 0.3), c.y - sy * 0.05, c.z + sz * 0.12); panel.userData.neon = true; p.m.add(panel);
    const panel2 = panel.clone(); panel2.position.x = c.x - (sx / 2 + t * 0.3); p.m.add(panel2);
  });
  // 3. the rings and what orbits them, sized to the gun
  const bb = new THREE.Box3().setFromObject(g); bb.min.sub(g.position); bb.max.sub(g.position);
  const ctr = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3());
  const R = Math.max(0.05, Math.min(0.09, Math.max(size.x, size.y) * 0.95 + 0.035));
  const halo = new THREE.Group(); halo.position.copy(ctr); halo.userData.neon = true; g.add(halo);
  const rings = [];
  const ring = (r, tube, mat, z, tiltX, spin) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 6, 48), mat); m.position.set(0, 0, z); m.rotation.x = tiltX;
    m.userData.neon = true; m.userData.spin = spin; halo.add(m); rings.push(m); return m;
  };
  ring(R, 0.0022, ringM, -size.z * 0.30, 0, 1.4);          // forward, round the barrel
  ring(R * 1.18, 0.0016, glow(pal.alt, 0.9), size.z * 0.04, 0, -0.9);   // amidships, the other way
  ring(R * 0.9, 0.0016, glow(pal.trim, 0.9), size.z * 0.34, 0, 0.7);    // aft
  const gyro = ring(R * 1.35, 0.0012, glow(pal.ring, 0.55), 0, Math.PI / 2.6, 0.5);   // a tilted one, gyroscope-fashion
  const shards = [];
  for (let i = 0; i < 6; i++) {
    const sh = new THREE.Mesh(new THREE.OctahedronGeometry(0.0042, 0), i % 2 ? trimA : trimB);
    sh.userData.neon = true; sh.userData.ph = i / 6 * Math.PI * 2; sh.userData.rad = R * (1.05 + (i % 3) * 0.12); sh.userData.zz = (i - 2.5) * size.z * 0.12;
    halo.add(sh); shards.push(sh);
  }
  // 4. a hologram sight: a lit ring and cross hanging in the air above the receiver
  const holo = new THREE.Group(); holo.position.set(0, bb.max.y + 0.032, ctr.z + size.z * 0.18); holo.userData.neon = true; g.add(holo);
  const hr = new THREE.Mesh(new THREE.TorusGeometry(0.0125, 0.0010, 5, 28), glow(pal.alt, 0.95)); holo.add(hr);
  const hx = new THREE.Mesh(new THREE.BoxGeometry(0.0009, 0.0150, 0.0009), glow(pal.alt, 0.9)); holo.add(hx);
  const hy = new THREE.Mesh(new THREE.BoxGeometry(0.0150, 0.0009, 0.0009), glow(pal.alt, 0.9)); holo.add(hy);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.026, 0.0016), glow(pal.trim, 0.8)); stem.position.y = -0.0185; holo.add(stem);
  g._cyber = { halo, rings, shards, holo, mats: [trimA, trimB, ringM] };
  g._tick = (dt, now) => {
    for (const r of rings) r.rotation.z += dt * r.userData.spin;
    gyro.rotation.y += dt * 0.8;
    for (const sh of shards) { const a = now * 1.1 + sh.userData.ph, rad = sh.userData.rad;
      sh.position.set(Math.cos(a) * rad, Math.sin(a) * rad, sh.userData.zz + Math.sin(a * 2) * 0.006); sh.rotation.x += dt * 2.2; sh.rotation.y += dt * 1.7; }
    halo.position.y = ctr.y + Math.sin(now * 1.6) * 0.0015;
    holo.position.y = bb.max.y + 0.032 + Math.sin(now * 2.1) * 0.0018; hr.rotation.z += dt * 1.2;
    const pulse = 0.78 + 0.22 * Math.sin(now * 3.2);
    trimA.opacity = pulse; trimB.opacity = 1.0 - (pulse - 0.78) * 0.9; ringM.opacity = 0.7 + 0.3 * pulse;
  };
  g._calm = () => { trimA.opacity = 1; trimB.opacity = 1; ringM.opacity = 0.95; };
  return g;
}

function buildCyberAK20()     { return _cyberize(buildAK20(),      { palette: 'violet' }); }

function buildCyberSRX()      { return _cyberize(buildSRX(),       { palette: 'cyan' }); }

function buildCyberSG8()      { return _cyberize(buildSG8(),       { palette: 'pink' }); }

function buildCyberVector()   { return _cyberize(buildVectorSMG(), { palette: 'cyan' }); }

function buildCyberPistol()   { return _cyberize(buildPistol(),    { palette: 'violet' }); }

function buildCyberMP40()     { return _cyberize(buildMP40(),      { palette: 'pink' }); }

function buildCyberRevolver() { return _cyberize(buildRevolver(),  { palette: 'violet' }); }

function buildSnackSkin(kind){
  const g=kind==='pizza'?buildShorty():kind==='soda'?buildMachinePistol():buildSG8();
  const mat=color=>new THREE.MeshPhongMaterial({color,shininess:45});
  if(kind==='pizza'){
    gpPlate(g,mat(0xd29242),[[-.16,.005],[.09,.065],[.09,-.055]],.06);
    gpPlate(g,mat(0xf1d372),[[-.145,.005],[.075,.05],[.075,-.041]],.063);
    for(const side of [-1,1])for(const [z,y] of [[.045,.025],[.04,-.02],[-.02,.008]])
      gpCyl(g,mat(0xa32e25),.012,.012,.003,12,side*.033,y,z,0,Math.PI/2);
    gpCyl(g,mat(0xb56d32),.014,.014,.12,12,0,.006,.085,Math.PI/2,Math.PI/2);
  }else if(kind==='soda'){
    gpCyl(g,mat(0x24a798),.038,.038,.15,24,0,.014,-.03);
    for(const z of [-.108,.048])gpCyl(g,mat(0xc8d5d4),.039,.039,.009,24,0,.014,z);
    for(const side of [-1,1])gpBox(g,mat(0xf1f3d6),.005,.032,.085,side*.037,.014,-.025);
    const tab=new THREE.Mesh(new THREE.TorusGeometry(.01,.0025,6,14),mat(0xd9e5df));
    tab.position.set(0,.019,.055);g.add(tab);
  }else{
    gpBox(g,mat(0xd99a48),.054,.07,.16,0,.008,.03);
    for(const side of [-1,1])for(let y=0;y<4;y++)for(let z=0;z<6;z++)
      gpBox(g,mat(0x8e532c),.003,.01,.016,side*.028,-.015+y*.016,-.03+z*.024);
    gpBox(g,mat(0xffdf76),.036,.014,.036,0,.049,.075);
    gpBox(g,mat(0xb96a2f),.058,.006,.075,0,.046,.01);
  }
  g._greebled=true;g._handDetailed=true;return g;
}

function noveltyInspect(g,frame,reset) {
  let run=0,beat=false;
  const prior=g._tick,calm=g._calm;
  g._tick=(dt,now,assembling)=>{
    prior?.(dt,now,assembling);
    const t=g._inspectMode&&g._reloadDur?(Date.now()-g._reloadStart)/g._reloadDur:1;
    if(assembling||t<0||t>=1){if(run)reset();run=0;return;}
    if(run!==g._reloadStart){run=g._reloadStart;beat=false;}
    frame(t,sound=>{if(!beat){beat=true;playEquipSound(sound);}});
  };
  g._calm=()=>{run=0;calm?.();reset();};
  reset();return g;
}

function buildMomsSlipper() {
  let ammo;
  const g=_throwableHolder(root=>{
    ammo=new THREE.Group();ammo._n=3;root.add(ammo);
    const rubber=_skM(0x4d243a,24),upper=_skM(0xe370a5,35),sole=_skM(0xefe3cb,20);
    for(let i=0;i<3;i++){
      const p=new THREE.Group();p.position.set((i-1)*.026,.024+(i-1)*.008,(i-1)*.020);p.rotation.set(-.12,(i-1)*.26,(i-1)*.18);ammo.add(p);
      noveltySphere(p,rubber,.035,0,0,-.052,.73,.17,2.18);
      noveltySphere(p,sole,.032,0,.006,-.055,.74,.13,2.12);
      const band=new THREE.Mesh(new THREE.TorusGeometry(.023,.006,5,12,Math.PI),upper);
      band.position.set(0,.008,-.086);p.add(band);
      gpBox(p,upper,.042,.007,.028,0,.027,-.087);
      for(let n=0;n<5;n++)gpBox(p,rubber,.033,.003,.003,0,-.005,-.010-n*.021);
    }
  });
  g._parts={ammo};g._greebled=g._handDetailed=true;return g;
}

function buildBrickBlaster() {
  const g = new THREE.Group(), red = _skM(0xd62b2b, 90), blue = _skM(0x1f63c9, 90), yellow = _skM(0xf6c71d, 90), green = _skM(0x2e9e46, 90), grey = _skM(0x8d9299, 80), dark = _skM(0x33363c, 70);
  const clear = new THREE.MeshPhongMaterial({ color: 0xff7a2a, shininess: 140, transparent: true, opacity: 0.75 });
  // one brick: a block with its studs on top
  const brick = (mat, w, h, d, x, y, z, studs = true) => {
    gpBox(g, mat, w, h, d, x, y, z);
    if (!studs) return;
    const nx = Math.max(1, Math.round(w / 0.022)), nz = Math.max(1, Math.round(d / 0.022));
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) gpCyl(g, mat, 0.0068, 0.0068, 0.006, 8, x - w / 2 + (i + 0.5) * w / nx, y + h / 2 + 0.003, z - d / 2 + (k + 0.5) * d / nz, 0);
  };
  brick(red, 0.044, 0.026, 0.088, 0, 0.002, 0.030, false); brick(blue, 0.044, 0.026, 0.088, 0, 0.002, -0.060, false);
  brick(yellow, 0.044, 0.026, 0.066, 0, 0.029, 0.040); brick(green, 0.044, 0.026, 0.088, 0, 0.029, -0.038); brick(red, 0.044, 0.026, 0.044, 0, 0.029, -0.105);
  brick(yellow, 0.034, 0.030, 0.088, 0, 0.012, -0.150);                                   // the handguard
  for (let i = 0; i < 5; i++) gpCyl(g, i % 2 ? dark : grey, 0.011, 0.011, 0.024, 10, 0, 0.014, -0.206 - i * 0.024);   // a barrel of round bricks
  gpCyl(g, clear, 0.012, 0.012, 0.022, 10, 0, 0.014, -0.330);
  [[blue, -0.026, -0.006], [yellow, -0.050, -0.016], [red, -0.074, -0.030], [green, -0.098, -0.046]].forEach(([m, y, z]) => brick(m, 0.026, 0.025, 0.036, 0, y, z, false));   // the banana magazine, stepped
  brick(green, 0.036, 0.040, 0.044, 0, 0.004, 0.096); brick(blue, 0.036, 0.040, 0.044, 0, -0.006, 0.140); brick(red, 0.040, 0.060, 0.020, 0, -0.012, 0.172, false);   // the stock
  gpBox(g, clear, 0.016, 0.018, 0.012, 0, 0.056, 0.010); brick(dark, 0.016, 0.010, 0.016, 0, 0.049, -0.105, false);
  _skGrip(g, dark, 0.0);
  g.userData.iconView = [1, 0.35, 0.25];
  return _skFinish(g, -0.352, 0.014, 0.018);
}

function buildDragonling() {
  const g = new THREE.Group(), hide = _skM(0x3f9e4a, 55), belly = _skM(0xe7cf7a, 35), spike = _skM(0xd8622a, 60), horn = _skM(0xf0e6c8, 70), black = _skM(0x141414, 60);
  const eye = new THREE.MeshBasicMaterial({ color: 0xffe14a }), fire = new THREE.MeshBasicMaterial({ color: 0xff7a1a, transparent: true, opacity: 0.9 });
  const membrane = new THREE.MeshPhongMaterial({ color: 0xb8452e, shininess: 30, side: THREE.DoubleSide });
  _toyBall(g, hide, 0.046, 0, 0.006, 0.014, 0.82, 0.92, 1.55); _toyBall(g, belly, 0.038, 0, -0.012, 0.004, 0.72, 0.72, 1.5);
  _toyRod(g, hide, [0, 0.012, -0.040], [0, 0.076, -0.112], 0.019);                          // the neck
  const head = new THREE.Group(); head.position.set(0, 0.086, -0.126); head.rotation.y = 0.32; g.add(head);   // glancing in, so you see its face
  _toyBall(head, hide, 0.032, 0, 0, 0, 1, 0.9, 1.05);
  gpBox(head, hide, 0.034, 0.020, 0.050, 0, 0.002, -0.040);                                  // snout
  for (const s of [-1, 1]) {
    _toyBall(head, black, 0.004, s * 0.010, 0.014, -0.062);
    _toyBall(head, eye, 0.0085, s * 0.022, 0.012, -0.018); _toyBall(head, black, 0.004, s * 0.028, 0.012, -0.023);
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.042, 6), horn); h.position.set(s * 0.017, 0.034, 0.012); h.rotation.set(0.85, 0, -s * 0.2); head.add(h);
  }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.012, -0.012); head.add(jaw);
  gpBox(jaw, belly, 0.028, 0.009, 0.052, 0, -0.004, -0.026);
  for (const s of [-1, 1]) for (const z of [-0.048, -0.036]) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.0028, 0.008, 5), horn); t.position.set(s * 0.011, 0.002, z); jaw.add(t); }
  const ember = _toyBall(head, fire, 0.010, 0, -0.012, -0.050);
  for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.008 - i * 0.0007, 0.024, 5), spike); c.position.set(0, i < 2 ? 0.072 - i * 0.020 : 0.050, -0.076 + i * 0.030); g.add(c); }
  const wings = [-1, 1].map(s => {
    const w = new THREE.Group(); w.position.set(s * 0.030, 0.034, -0.008); g.add(w);
    const shape = new THREE.Shape(); shape.moveTo(0, 0); shape.lineTo(0.052, 0.050); shape.lineTo(0.092, 0.036); shape.lineTo(0.070, 0.016); shape.lineTo(0.074, -0.008); shape.lineTo(0.046, 0.004); shape.lineTo(0.038, -0.016); shape.lineTo(0, -0.004);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), membrane); m.rotation.set(Math.PI / 2 - 0.5, 0, 0); w.add(m);
    _toyRod(w, hide, [0, 0, 0], [0.052, 0.024, 0.044], 0.0042);
    w.scale.set(s * 0.82, 0.82, 0.82); return w;
  });
  [[[0, 0.004, 0.080], [0, -0.016, 0.130], 0.018], [[0, -0.016, 0.130], [0.016, -0.050, 0.158], 0.012], [[0.016, -0.050, 0.158], [0.030, -0.082, 0.134], 0.007]].forEach(([a, b, r]) => _toyRod(g, hide, a, b, r));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.030, 4), spike); tip.position.set(0.034, -0.092, 0.122); tip.rotation.x = -2.4; g.add(tip);
  for (const s of [-1, 1]) { _toyRod(g, hide, [s * 0.026, -0.016, -0.026], [s * 0.026, -0.052, -0.040], 0.009); _toyBall(g, belly, 0.010, s * 0.026, -0.056, -0.046, 1, 0.7, 1.3); }
  _skGrip(g, hide, -0.002);
  g._tick = (dt, now) => {
    const t = now / 1000, fired = !!(g._flash && g._flash.visible);
    for (let i = 0; i < 2; i++) wings[i].rotation.z = (i ? 1 : -1) * (0.28 + Math.sin(t * (fired ? 22 : 3.2)) * (fired ? 0.42 : 0.16));
    jaw.rotation.x = fired ? 0.55 : 0.08 + 0.05 * Math.sin(t * 2.1);
    ember.visible = fired || Math.sin(t * 1.7) > 0.75; ember.scale.setScalar(fired ? 2.1 : 0.8);
  };
  g._calm = () => { jaw.rotation.x = 0.08; ember.visible = false; };
  g.userData.iconView = [1, 0.3, -0.15];
  return _skFinish(g, -0.206, 0.070, 0.014);
}

function buildBallista() {
  const g = new THREE.Group(), oak = _skM(0x8a5a2c, 28), oak2 = _skM(0x6a421e, 22), iron = _skM(0x3a3d42, 110), rope = _skM(0xcbb078, 10), steel = _skM(0xb9c0c8, 150), red = _skM(0xb03024, 30);
  gpBox(g, oak, 0.050, 0.036, 0.360, 0, -0.004, -0.050); for (const s of [-1, 1]) gpBox(g, oak2, 0.010, 0.014, 0.360, s * 0.018, 0.020, -0.050);   // the beam and its groove
  for (const y of [-0.036, 0.060]) { gpBox(g, oak, 0.190, 0.020, 0.036, 0, y, -0.178); gpBox(g, iron, 0.194, 0.006, 0.040, 0, y, -0.178); }                    // the frame
  for (const s of [-1, 1]) {
    gpBox(g, oak2, 0.018, 0.088, 0.032, s * 0.088, 0.012, -0.178);
    gpCyl(g, rope, 0.019, 0.019, 0.080, 9, s * 0.060, 0.012, -0.178, 0);                    // the twisted skein
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0028, 5, 10), rope); t.position.set(s * 0.060, -0.018 + i * 0.020, -0.178); t.rotation.set(Math.PI / 2 + 0.25, 0, 0); g.add(t); }
    for (const y of [-0.052, 0.076]) gpCyl(g, iron, 0.022, 0.022, 0.012, 10, s * 0.060, y, -0.178, 0);
    _toyRod(g, oak, [s * 0.064, 0.014, -0.176], [s * 0.176, 0.014, -0.118], 0.0105);         // the arm
    _toyRod(g, iron, [s * 0.164, 0.014, -0.1245], [s * 0.180, 0.014, -0.116], 0.0125);
    _toyRod(g, rope, [s * 0.178, 0.014, -0.117], [0, 0.026, 0.020], 0.0028, 5);             // the string
    _toyRod(g, oak2, [0, -0.012, 0.096], [s * 0.052, -0.012, 0.096], 0.0055);               // winch handles
    _toyBall(g, iron, 0.008, s * 0.054, -0.012, 0.096);
  }
  gpCyl(g, iron, 0.022, 0.022, 0.060, 10, 0, -0.012, 0.096, 0, Math.PI / 2);
  gpCyl(g, oak2, 0.0075, 0.0075, 0.230, 8, 0, 0.030, -0.100);                               // the bolt
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.052, 4), steel); head.position.set(0, 0.030, -0.240); head.rotation.x = -Math.PI / 2; g.add(head);
  for (const [dx, dy] of [[0.012, 0], [-0.012, 0], [0, 0.012]]) gpBox(g, red, dx ? 0.016 : 0.002, dy ? 0.016 : 0.002, 0.040, dx, 0.030 + dy, 0.004);
  gpBox(g, oak, 0.044, 0.058, 0.070, 0, -0.020, 0.160, 0.12); gpBox(g, iron, 0.048, 0.064, 0.012, 0, -0.025, 0.196, 0.12);
  _skGrip(g, oak2, -0.006);
  g.userData.iconView = [0.8, 0.75, 0.2];
  return _skFinish(g, -0.272, 0.030, 0.020);
}

function buildCarnivalGun() {
  const g = new THREE.Group(), red = _skM(0xc9202c, 90), cream = _skM(0xf6efdc, 40), gold = _skM(0xe5b13a, 140), dark = _skM(0x25272c, 60);
  const corn = _skM(0xfff1bb, 18), corn2 = _skM(0xf6d368, 18);
  const glass = new THREE.MeshPhongMaterial({ color: 0xbfe8ff, shininess: 220, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  gpBox(g, red, 0.108, 0.058, 0.170, 0, -0.030, 0.050); gpBox(g, gold, 0.112, 0.008, 0.174, 0, -0.002, 0.050); gpBox(g, gold, 0.112, 0.008, 0.174, 0, -0.058, 0.050);   // the cart
  gpBox(g, cream, 0.002, 0.030, 0.110, -0.0555, -0.030, 0.050);
  for (const x of [-0.048, 0.048]) for (const z of [-0.028, 0.128]) gpBox(g, red, 0.008, 0.086, 0.008, x, 0.042, z);                  // posts
  gpBox(g, glass, 0.092, 0.080, 0.150, 0, 0.040, 0.050);
  for (let i = 0; i < 34; i++) _toyBall(g, i % 3 ? corn : corn2, 0.009 + (i % 4) * 0.0012, -0.032 + (i * 0.019) % 0.064, 0.006 + (i % 5) * 0.004 + (i % 7 === 0 ? 0.014 : 0), -0.012 + (i * 0.031) % 0.124, 1, 0.85, 1, 6);
  gpCyl(g, gold, 0.022, 0.016, 0.030, 10, 0, 0.060, 0.050, 0);                                   // the kettle
  for (let i = 0; i < 6; i++) gpBox(g, i % 2 ? cream : red, 0.0195, 0.014, 0.184, -0.049 + i * 0.0196, 0.090, 0.050);                  // the striped roof
  for (let i = 0; i < 6; i++) _toyBall(g, i % 2 ? cream : red, 0.0098, -0.049 + i * 0.0196, 0.083, -0.042, 1, 1, 0.4, 7);
  const rotor = new THREE.Group(); rotor.position.set(0, 0.006, -0.130); g.add(rotor); g._barrelCluster = rotor;                       // the spinning drum: six popcorn chutes
  gpCyl(rotor, gold, 0.046, 0.046, 0.016, 18, 0, 0, 0.048); gpCyl(rotor, dark, 0.014, 0.014, 0.170, 10, 0, 0, -0.045);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = Math.cos(a) * 0.031, y = Math.sin(a) * 0.031;
    gpCyl(rotor, i % 2 ? cream : red, 0.0125, 0.0125, 0.160, 10, x, y, -0.045); gpCyl(rotor, dark, 0.0085, 0.0085, 0.004, 10, x, y, -0.127);
    _toyBall(rotor, corn, 0.0075, x, y, -0.129, 1, 1, 0.7, 6);
  }
  for (const z of [-0.020, -0.100]) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.005, 6, 20), gold); t.position.z = z; rotor.add(t); }
  _skGrip(g, dark, -0.050);
  g.userData.iconView = [1, 0.4, 0.2];
  return _skFinish(g, -0.268, 0.006, 0.012);
}

function buildToonHand() {
  // one oversized cartoon glove: finger out, thumb up (the thumb is the "hammer" that kicks back)
  const g = new THREE.Group(), glove = _skM(0xfdfdf8, 45), line = _skM(0x1c1c22, 20), cuff = _skM(0xe33a34, 55), button = _skM(0xf6c71d, 90);
  _toyBall(g, glove, 0.040, 0, -0.004, 0.012, 0.80, 0.98, 1.05, 12);
  _toyRod(g, glove, [0, 0.018, -0.010], [0, 0.020, -0.112], 0.0155, 12); _toyBall(g, glove, 0.0165, 0, 0.020, -0.114);                 // the pointing finger
  const thumb = new THREE.Group(); g.add(thumb);
  _toyRod(thumb, glove, [0.004, 0.024, 0.022], [0.006, 0.074, 0.004], 0.0140, 10); _toyBall(thumb, glove, 0.0150, 0.006, 0.076, 0.003);
  for (let i = 0; i < 3; i++) { const y = -0.002 - i * 0.021; _toyRod(g, glove, [0, y, -0.014], [0, y - 0.006, -0.040], 0.0118); _toyBall(g, glove, 0.012, 0, y - 0.006, -0.041); gpBox(g, line, 0.030, 0.0018, 0.022, 0, y - 0.0135, -0.022); }
  for (const x of [-0.012, 0, 0.012]) gpBox(g, line, 0.0022, 0.0022, 0.036, x * 1.2, 0.0345, 0.020);                                      // the three stitched lines every cartoon glove has
  gpCyl(g, glove, 0.036, 0.030, 0.016, 14, 0, -0.016, 0.058, 1.15); gpCyl(g, cuff, 0.027, 0.031, 0.044, 14, 0, -0.030, 0.088, 1.15);
  _toyBall(g, button, 0.0065, -0.029, -0.030, 0.088);
  g.userData.iconView = [1, 0.3, 0.15];
  return _akimboFinish(g, thumb, -0.136, 0.020);
}

function buildToonHandPair() { return _akimboPair(buildToonHand); }

function buildRouletteRevolver() {
  const g = new THREE.Group(), chrome = _skM(0xc9ced6, 190), gold = _skM(0xe2b040, 160), red = _skM(0xc1202c, 80), black = _skM(0x17171c, 80), green = _skM(0x137a44, 50), white = _skM(0xf8f8f2, 90);
  gpCyl(g, chrome, 0.0135, 0.0135, 0.150, 14, 0, 0.034, -0.110); gpCyl(g, black, 0.008, 0.008, 0.004, 12, 0, 0.034, -0.186); gpCyl(g, gold, 0.0165, 0.0165, 0.012, 14, 0, 0.034, -0.178);
  gpBox(g, gold, 0.008, 0.012, 0.130, 0, 0.050, -0.100); gpBox(g, red, 0.004, 0.012, 0.008, 0, 0.060, -0.160);
  gpBox(g, chrome, 0.026, 0.022, 0.130, 0, 0.010, -0.040); gpBox(g, chrome, 0.012, 0.012, 0.110, 0, 0.060, 0.000);
  const wheel = new THREE.Group(); wheel.position.set(0, 0.016, 0.002); g.add(wheel);           // the roulette wheel where the cylinder was, face out to the side
  const disc = (mat, r, w) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 26), mat); m.rotation.z = Math.PI / 2; wheel.add(m); return m; };
  disc(gold, 0.046, 0.030); disc(black, 0.040, 0.033);
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2, mat = i === 0 ? green : i % 2 ? red : black;
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.0115, 0.013), mat); m.position.set(s * 0.017, Math.cos(a) * 0.032, Math.sin(a) * 0.032); m.rotation.x = a; wheel.add(m); }
  }
  disc(gold, 0.018, 0.040); disc(chrome, 0.008, 0.046);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.036, 0.0045), chrome); m.position.x = -0.023; m.rotation.x = i * Math.PI / 4; wheel.add(m); }
  const ball = _toyBall(wheel, white, 0.006, -0.020, 0.032, 0);
  gpBox(g, gold, 0.010, 0.022, 0.010, 0, 0.052, 0.058, -0.6);                                    // hammer
  gpPlate(g, green, [[0.044, 0.014], [0.070, -0.004], [0.100, -0.088], [0.068, -0.106], [0.040, -0.036]], 0.032, 0);
  for (const s of [-1, 1]) { gpCyl(g, white, 0.011, 0.011, 0.003, 14, s * 0.0175, -0.050, 0.066, 0, Math.PI / 2); gpCyl(g, red, 0.0072, 0.0072, 0.0042, 14, s * 0.0176, -0.050, 0.066, 0, Math.PI / 2); }   // a chip on each side
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0032, 6, 14, Math.PI * 1.05), gold); guard.rotation.set(0, Math.PI / 2, -0.35); guard.position.set(0, -0.026, 0.030); g.add(guard);
  let spin = 0, rate = 0, last = false;
  g._tick = (dt) => {
    const fired = !!(g._flash && g._flash.visible); if (fired && !last) rate = 16; last = fired;
    rate *= Math.exp(-dt * 2.2); spin += rate * dt; wheel.rotation.x = spin; ball.position.set(-0.020, Math.cos(-spin * 1.7) * 0.032, Math.sin(-spin * 1.7) * 0.032);
  };
  g._calm = () => { rate = 0; wheel.rotation.x = 0; };
  g.userData.iconView = [1, 0.25, 0.1];
  return _skFinish(g, -0.200, 0.034, 0.026);
}

function buildExtinguisherThrower() {
  const g = new THREE.Group(), red = _skM(0xd1241f, 120), black = _skM(0x17181c, 50), steel = _skM(0xb7bec6, 170), cream = _skM(0xf4f0e2, 30), yellow = _skM(0xf6c71d, 60);
  const flameM = new THREE.MeshBasicMaterial({ color: 0xff9a2a, transparent: true, opacity: 0.9 }), blueM = new THREE.MeshBasicMaterial({ color: 0x4aa8ff, transparent: true, opacity: 0.85 });
  gpCyl(g, red, 0.056, 0.056, 0.230, 20, 0, -0.006, 0.030);
  _toyBall(g, red, 0.056, 0, -0.006, -0.085, 1, 1, 0.55, 18); _toyBall(g, red, 0.056, 0, -0.006, 0.145, 1, 1, 0.45, 18);
  gpCyl(g, black, 0.058, 0.058, 0.014, 20, 0, -0.006, 0.138);
  gpCyl(g, cream, 0.0572, 0.0572, 0.090, 20, 0, -0.006, 0.030);                                  // the instruction label: three picture panels
  for (let i = 0; i < 3; i++) { gpBox(g, black, 0.002, 0.026, 0.022, -0.0575, -0.002, 0.004 + i * 0.027); gpBox(g, i === 1 ? red : yellow, 0.002, 0.012, 0.010, -0.0586, -0.002, 0.004 + i * 0.027); }
  gpCyl(g, steel, 0.020, 0.024, 0.034, 14, 0, -0.006, -0.122); gpBox(g, black, 0.030, 0.030, 0.040, 0, -0.006, -0.150);              // the valve head
  gpBox(g, black, 0.016, 0.010, 0.100, 0, 0.036, -0.108, -0.08); gpBox(g, red, 0.014, 0.008, 0.086, 0, 0.056, -0.100, 0.12);        // the squeeze handles
  const pin = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0028, 6, 14), yellow); pin.position.set(-0.022, 0.030, -0.150); pin.rotation.y = Math.PI / 2; g.add(pin);
  gpCyl(g, steel, 0.0145, 0.0145, 0.012, 14, -0.026, -0.006, -0.140, 0, Math.PI / 2); gpCyl(g, cream, 0.0115, 0.0115, 0.0135, 14, -0.027, -0.006, -0.140, 0, Math.PI / 2); gpBox(g, red, 0.002, 0.010, 0.002, -0.034, -0.002, -0.140, -0.6);   // the gauge, still reading full
  [[0.020, -0.006, -0.150], [0.052, -0.030, -0.176], [0.046, -0.040, -0.226], [0.016, -0.014, -0.252], [0, 0.012, -0.276]].forEach((p, i, all) => { if (i) _toyRod(g, black, all[i - 1], p, 0.0095); _toyBall(g, black, 0.0096, ...p, 1, 1, 1, 8); });   // the hose
  gpCyl(g, black, 0.026, 0.011, 0.070, 14, 0, 0.012, -0.308);                                    // the horn
  gpCyl(g, steel, 0.027, 0.027, 0.006, 14, 0, 0.012, -0.343);
  const pilot = _toyBall(g, blueM, 0.007, 0, -0.014, -0.346), lick = _toyBall(g, flameM, 0.009, 0, -0.004, -0.352, 0.8, 1.6, 0.8);
  g._tick = (dt, now) => { const f = 1 + 0.35 * Math.sin(now * 0.021) + 0.2 * Math.sin(now * 0.047); lick.scale.set(0.8 * f, 1.6 * f, 0.8 * f); pilot.scale.setScalar(0.9 + 0.15 * f); };
  _skGrip(g, black, -0.046);
  g.userData.iconView = [1, 0.35, 0.25];
  return _skFinish(g, -0.356, 0.012, 0.012);
}

function buildNoveltyGun(kind) {
  const g=new THREE.Group(),dark=_skM(0x232329,32),silver=_skM(0xa9abb1,110),paper=_skM(0xc69e66,12);
  const tape=_skM(0x77736e,22),cream=_skM(0xe9dfbf,25),yellow=_skM(0xf9cf35,52),red=_skM(0xae4137,35);
  const mark=(text,x,y,z,w,h,ink='#f6ead7',rotation=Math.PI/2)=>{
    const label=weaponMachineDisplay(g,w,h,x,y,z,ink,false);
    label.mesh.rotation.y=rotation;label.draw([text]);return label.mesh;
  };
  let fz=-.32,fy=.022,kick=.018;
  if(kind==='cardboard'){
    const edge=_skM(0x8c6846,20);
    gpBox(g,paper,.093,.080,.438,0,.024,-.082);
    for(const s of [-1,1]){
      gpBox(g,edge,.005,.072,.418,s*.046,.026,-.084);
      for(let i=0;i<5;i++)gpBox(g,paper,.004,.003,.410,s*.048,.003+i*.010,-.080);
      mark('THIS SIDE UP',s*.050,.027,-.079,.23,.043,'#38261c',s*Math.PI/2);
    }
    for(const z of [.100,-.235])gpBox(g,tape,.099,.083,.036,0,.024,z);
    gpOpenMuzzle(g,.037,.028,.040,0,.026,-.309,paper,edge);
    gpBox(g,edge,.035,.016,.088,0,.072,-.021);
    const sight=gpOpenMuzzle(g,.022,.017,.083,0,.096,-.018,cream,edge);
    const cap=sight.children.at(-1);cap.removeFromParent();cap.geometry.dispose();
    g._sightLine={space:sight,rear:new THREE.Vector3(0,0,.041),front:new THREE.Vector3(0,0,-.041)};
    gpBox(g,edge,.040,.030,.049,0,-.022,.027);
    g._hasDefaultAimer=true;_skGrip(g,paper,-.025);fz=-.337;fy=.026;kick=.031;
  }else if(kind==='pencils'){
    const motor=_skM(0x5890a2,68),wood=_skM(0xd5b08b,25);
    gpCyl(g,motor,.057,.046,.105,14,0,.016,-.040);
    gpBox(g,motor,.060,.055,.096,0,-.035,.013);
    for(const z of [-.103,-.133]){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.078,.0032,4,24),silver);ring.position.set(0,.016,z);g.add(ring);
    }
    const rotor=new THREE.Group();rotor.position.set(0,.016,-.100);g.add(rotor);g._barrelCluster=rotor;
    gpCyl(rotor,dark,.037,.037,.034,10,0,0,0);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,x=.047*Math.cos(a),y=.047*Math.sin(a);
      gpBox(rotor,silver,.044,.006,.007,x*.67,y*.67,.003,0,0,a);
      gpCyl(rotor,yellow,.007,.007,.226,6,x,y,-.088);
      gpCyl(rotor,wood,.0018,.007,.021,6,x,y,-.211,-Math.PI/2);
      gpCyl(rotor,dark,.001,.0028,.008,6,x,y,-.224,-Math.PI/2);
      gpCyl(rotor,red,.007,.007,.019,6,x,y,.035);
    }
    for(const z of [-.030,-.080])gpCyl(rotor,tape,.056,.056,.012,12,0,0,z);
    _skGrip(g,dark,-.025);mark('BUDGET CUTS',.032,-.025,.012,.084,.025);
    fz=-.328;fy=.016;
  }else if(kind==='banana'){
    const pulp=_skM(0xffefb7,22),stem=_skM(0x5b3922,20),peels=[];
    for(let i=0;i<6;i++){
      const y=.033+Math.sin(i*.60)*.027,z=.064-i*.039;
      gpCyl(g,i<2?yellow:pulp,.023-i*.002,.022-i*.002,.043,8,0,y,z,1.76-i*.11);
    }
    for(const s of [-1,1]){
      const p=new THREE.Group();p.position.set(s*.014,.049,-.023);g.add(p);peels.push(p);
      gpPlate(p,yellow,[[.059,-.020],[.049,.012],[-.023,.025],[-.110,.008],[-.131,-.009],[-.062,-.010]],.009,s*.004);
    }
    gpCyl(g,yellow,.019,.018,.042,8,0,-.001,.043,.28);
    _skGrip(g,yellow,-.003);gpBox(g,stem,.022,.024,.019,0,.029,.091,.38);
    g._tick=()=>{const t=_gunReload(g),open=t>=0&&t<1?_eqSm((t-.09)/.19)*(1-_eqSm((t-.74)/.22)):0;
      peels.forEach((p,i)=>{p.rotation.y=(i?1:-1)*1.17*open;p.rotation.x=-.20*open;});};
    g._calm=()=>peels.forEach(p=>p.rotation.set(0,0,0));fz=-.166;fy=.036;
  }else if(kind==='brick'){
    const clay=_skM(0xa64b35,22),chip=_skM(0x783c31,16);
    gpBox(g,clay,.095,.069,.209,0,.035,-.041);
    for(const x of [-.027,0,.027])gpBox(g,chip,.016,.002,.144,x,.070,-.046);
    for(const s of [-1,1])for(let i=0;i<7;i++)gpBox(g,chip,.002,.005,.013,s*.048,.014+(i%3)*.016,-.117+i*.022,0,0,.42);
    gpOpenMuzzle(g,.019,.010,.018,0,.035,-.147,silver,dark);
    gpBox(g,chip,.045,.016,.045,0,-.004,.033);
    _skGrip(g,dark,.003);mark('CERTIFIED',.049,.044,-.040,.13,.028);fz=-.162;fy=.035;kick=.033;
  }else if(kind==='carrot'){
    const orange=_skM(0xf27c25,44),leaf=_skM(0x418d41,36),cut=_skM(0xffad50,29),soil=_skM(0xbf5625,24);
    gpCyl(g,orange,.027,.048,.240,9,0,.035,-.118,-Math.PI/2);
    const bite=new THREE.Group();bite.position.set(0,.035,-.237);g.add(bite);
    gpCyl(bite,orange,.006,.027,.126,8,0,0,-.063,-Math.PI/2);
    for(let i=0;i<6;i++)gpBox(g,soil,.004,.003,.015,i%2?.031:-.031,.063-i*.002,-.031-i*.028,.2,.3,.4);
    const cutFace=gpCyl(g,cut,.027,.027,.003,8,0,.035,-.237);
    const leaves=new THREE.Group();leaves.position.set(0,.038,.007);g.add(leaves);
    for(let i=0;i<7;i++)gpBox(leaves,leaf,.011,.064,.012,(i-3)*.007,.033,.006+i*.004,.28,0,(i-3)*.23);
    gpBox(g,tape,.098,.075,.024,0,.035,-.062);
    gpBox(g,dark,.037,.104,.069,0,-.058,-.076,.25);
    for(const z of [-.099,-.065])gpBox(g,tape,.047,.102,.013,0,-.048,z,.19);
    const grip=new THREE.Group();grip.position.set(0,.017,-.053);g.add(grip);_skGrip(grip,dark,-.008);
    g._sightLine={space:g,rear:new THREE.Vector3(0,.105,.019),front:new THREE.Vector3(0,.101,-.235)};
    g._hasDefaultAimer=true;
    noveltyInspect(g,(t,sound)=>{bite.visible=t<.51;cutFace.visible=!bite.visible;if(t>=.51)sound('crunch');},()=>{bite.visible=true;cutFace.visible=false;});
    fz=-.369;fy=.035;
  }else if(kind==='baguette'){
    const crust=_skM(0xbf742e,32),crumb=_skM(0xf7ca7a,30);
    noveltySphere(g,crust,.047,0,.026,-.136,.93,.83,6.2);
    for(let i=0;i<6;i++)gpBox(g,crumb,.056,.009,.014,0,.059,-.32+i*.069,0,.56,0);
    for(let i=0;i<12;i++)gpBox(g,crumb,.003,.002,.006,i%2?.032:-.032,.035,-.34+i*.031,0,0,.30);
    gpOptic(g,0,.105,-.056,.151,.022,.061,true);
    gpBox(g,tape,.075,.008,.027,0,.067,-.058);_skGrip(g,crust,.012);
    const flag=new THREE.Group();flag.position.set(0,.027,-.425);flag.userData.eqFx=true;g.add(flag);
    gpBox(flag,silver,.003,.090,.003,0,.043,0);
    [0x2354c9,0xffffff,0xe6313d].forEach((c,i)=>gpBox(flag,new THREE.MeshBasicMaterial({color:c}),.019,.031,.002,.010+i*.019,.072,0));
    noveltyInspect(g,(t,sound)=>{
      const u=_eqSm((t-.37)/.11)*(1-_eqSm((t-.77)/.15));flag.visible=u>.01;
      flag.scale.setScalar(Math.max(.01,u));flag.rotation.y=.10+Math.sin(t*43)*.12;if(t>.42)sound('click');
    },()=>{flag.visible=false;flag.scale.setScalar(.01);});
    fz=-.431;fy=.027;
  }else if(kind==='dryer'){
    const d=buildHairDryer();
    const cool=weaponMachineDisplay(d,.064,.035,.041,.014,-.029,'#81e6ff',false);
    cool.mesh.rotation.y=Math.PI/2;cool.draw(['COOL']);cool.mesh.userData.eqFx=true;
    const puff=new THREE.Sprite(new THREE.SpriteMaterial({map:_getGlowPuffTex(),color:0xc1dce6,transparent:true,depthWrite:false}));
    puff.userData.eqFx=true;d.add(puff);
    return noveltyInspect(d,(t,sound)=>{
      const u=_eqSm((t-.48)/.24);cool.mesh.visible=t>.41&&t<.84;puff.visible=t>.48&&t<.72;
      if(puff.visible){puff.position.set(0,.01+.02*u,-.204-.092*u);puff.scale.setScalar(.018+.067*u);puff.material.opacity=.26*(1-u);sound('hiss');}
    },()=>{cool.mesh.visible=puff.visible=false;});
  }else if(kind==='battery'){
    const copper=_skM(0xb57442,94),arc=new THREE.MeshBasicMaterial({color:0xa3e4ff});
    for(const x of [-.027,.027]){
      gpCyl(g,dark,.023,.023,.276,10,x,.022,-.100);
      gpCyl(g,copper,.024,.024,.066,10,x,.022,-.224);
      gpCyl(g,silver,.011,.011,.011,10,x,.022,-.263);
      for(const z of [.006,-.170])gpCyl(g,tape,.025,.025,.022,10,x,.022,z);
    }
    gpBox(g,tape,.101,.034,.020,0,.022,-.172);gpBox(g,tape,.101,.034,.020,0,.022,.003);
    gpBox(g,arc,.041,.005,.003,0,.022,-.267);
    gpBox(g,tape,.079,.038,.049,0,-.012,.023);
    _skGrip(g,dark,-.02);mark('AA / 1.5V',.051,.022,-.077,.118,.029);fz=-.277;
  }else if(kind==='stapler'){
    const rubber=_skM(0xdbb975,34);
    gpPlate(g,red,[[-.203,.034],[-.178,.055],[.094,.055],[.123,.042],[.105,.030],[-.202,.027]],.060);
    gpBox(g,dark,.069,.013,.313,0,.001,-.036);
    gpBox(g,silver,.038,.009,.232,0,.018,-.069);
    for(let i=0;i<11;i++)gpBox(g,silver,.034,.013,.003,0,.021,-.177+i*.015);
    for(const s of [-1,1]){
      gpBox(g,dark,.039,.013,.013,s*.033,.030,-.161);
      gpBox(g,rubber,.003,.006,.153,s*.032,.023,-.087,.04);
    }
    _skGrip(g,dark,.009);gpOptic(g,0,.091,-.028,.095,.015,.054,true);
    fz=-.213;fy=.025;
  }else if(kind==='plunger'){
    const wood=_skM(0xb58b51,35),rubber=_skM(0x9b271e,31);
    gpCyl(g,wood,.017,.017,.385,10,0,.022,-.041);
    gpCyl(g,rubber,.025,.063,.074,12,0,.022,-.267);
    gpOpenMuzzle(g,.067,.056,.027,0,.022,-.313,rubber,dark);
    gpCyl(g,tape,.025,.025,.036,10,0,.022,-.012);
    gpBox(g,wood,.036,.029,.046,0,-.003,.028);
    _skGrip(g,wood,-.006);gpOptic(g,0,.074,-.010,.088,.014,.046,true);
    fz=-.335;
  }else if(kind==='finger'){
    const plastic=_skM(0xedb885,75);
    noveltySphere(g,plastic,.039,0,.036,-.019,.80,.68,1.31);
    gpCyl(g,plastic,.012,.013,.109,9,.012,.048,-.094,1.51);
    noveltySphere(g,plastic,.012,.012,.045,-.150);
    gpBox(g,plastic,.024,.069,.023,-.024,.065,.008,.50,0,-.38);
    for(let i=0;i<3;i++)noveltySphere(g,plastic,.012,(i-1)*.018,.012,-.041,.83,1.27,1.19);
    _skGrip(g,plastic,.024);fz=-.164;fy=.047;
  }else if(kind==='hanger'){
    const steel=_skM(0x9fa7a9,90),wire=_skM(0xe7d4ac,32);
    const hanger=new THREE.Group();hanger.rotation.z=Math.PI/2;g.add(hanger);
    const path=[[-.145,-.035],[.145,-.035],[.132,.004],[.011,.046],[.007,.073],[-.005,.082],[-.021,.077],[-.023,.063]];
    const rod=(a,b,mat,r)=>{
      const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),D=B.clone().sub(A);
      const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,D.length(),6),mat);
      m.position.copy(A).lerp(B,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),D.normalize());hanger.add(m);
    };
    for(let i=0;i<path.length-1;i++)rod([...path[i],-.085],[...path[i+1],-.085],steel,.004);
    rod([-.145,-.035,-.085],[-.120,.009,-.085],steel,.004);rod([-.120,.009,-.085],[.011,.046,-.085],steel,.004);
    rod([-.145,-.035,-.085],[0,-.008,.062],wire,.0023);rod([.145,-.035,-.085],[0,-.008,.062],wire,.0023);
    gpBox(g,tape,.035,.056,.039,0,-.018,-.075);fz=-.165;fy=.018;
  }else if(kind==='pencil'){
    const wood=_skM(0xd9ac77,32),graphite=_skM(0x242329,44);
    gpCyl(g,yellow,.021,.021,.661,6,0,.022,-.213);
    gpCyl(g,wood,.006,.021,.096,6,0,.022,-.582,-Math.PI/2);
    gpCyl(g,graphite,.0012,.006,.028,6,0,.022,-.641,-Math.PI/2);
    gpCyl(g,silver,.022,.022,.042,10,0,.022,.128);
    gpCyl(g,red,.020,.020,.041,8,0,.022,.166);
    gpBox(g,tape,.045,.033,.044,0,-.004,.030);
    _skGrip(g,dark,-.011);mark('NO. 2',.020,.021,-.058,.087,.024,'#3d2b13');
    gpReflexSight(g,0,.074,-.050,.040);fz=-.661;kick=.033;
  }
  return _skFinish(g,fz,fy,kick);
}

function buildMissingTextureAK() {
  const g=buildAK20(),canvas=document.createElement('canvas');canvas.width=canvas.height=4;
  const ctx=canvas.getContext('2d');
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
    ctx.fillStyle=(x+y)%2?'#17121a':'#ff00d9';ctx.fillRect(x,y,1,1);
  }
  const map=new THREE.CanvasTexture(canvas);map.magFilter=map.minFilter=THREE.NearestFilter;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.colorSpace=THREE.SRGBColorSpace;map.repeat.set(2,1);
  const mat=new THREE.MeshStandardMaterial({map,roughness:.76});
  g.traverse(o=>{if(o.isMesh&&o!==g._flash)o.material=mat;});
  return g;
}

function buildEclipseFinish(weaponId, paint = true) {
  const model = weaponId === 'ak20' ? buildAK20(true) : buildSRX(true);
  if (!paint) return model;
  metalizeModel(model);
  return paintEclipseFinish(model, weaponId);
}

// Slide a whole melee model inside its own group. The swing code owns
// g.position and rewrites it every frame, so an offset has to live one level
// down. Long objects need it: the butt of a pool cue sits behind the eye at the
// melee rest position, and everything behind the near plane is off the screen.
function _meleeOffset(g, x, y, z) {
  const b = new THREE.Group();
  b.position.set(x, y, z);
  while (g.children.length) b.add(g.children[0]);
  g.add(b);
  return g;
}

// 🦷 Knife → Dental Floss. The dispenser sits in the palm and the "blade" is a
// taut strand pinched out in front of it.
function buildDentalFloss() {
  const g = new THREE.Group();
  // Everything hangs off an offset group: at MELEE_REST_POS a palm-height
  // object falls out of the bottom of the frustum, and the dispenser is the
  // whole point of this one. The swing code owns g.position, so the lift has to
  // live inside.
  const b = new THREE.Group();
  b.position.set(0, 0.052, -0.070);
  g.add(b);
  const caseMat  = new THREE.MeshLambertMaterial({ color: 0xf2f4f6 });
  const lidMat   = new THREE.MeshLambertMaterial({ color: 0x3ab2c8 });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0xb8bec6 });
  const flossMat = new THREE.MeshBasicMaterial({ color: 0xfbfdff });
  const inkMat   = new THREE.MeshLambertMaterial({ color: 0x1f6f80 });
  // Dispenser body, lid hinged along the top edge.
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.050, 0.026), caseMat);
  box.position.set(0, 0, 0.082); b.add(box);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.013, 0.028), lidMat);
  lid.position.set(0, 0.031, 0.082); b.add(lid);
  // Mint stripe across the face — the only branding a floss box ever has.
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.049, 0.008, 0.027), inkMat);
  stripe.position.set(0, -0.006, 0.082); b.add(stripe);
  // Spool showing through the side window, axis across the hand.
  const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.030, 12), flossMat);
  spool.rotation.z = Math.PI / 2; spool.position.set(0, 0.002, 0.082); b.add(spool);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.034, 8), steelMat);
  hub.rotation.z = Math.PI / 2; hub.position.set(0, 0.002, 0.082); b.add(hub);
  // The cutter: a stamped metal tooth on the front lip. This is the edge.
  const cutter = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.004, 0.009), steelMat);
  cutter.position.set(0.017, 0.018, 0.068); cutter.rotation.z = -0.5; b.add(cutter);
  // Two strands out to a pinch loop — floss doubles back on itself.
  [-0.006, 0.006].forEach(x => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.215, 4), flossMat);
    s.rotation.x = Math.PI / 2; s.position.set(x, 0.012, -0.040); b.add(s);
  });
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.0075, 0.0016, 4, 10), flossMat);
  loop.rotation.y = Math.PI / 2; loop.position.set(0, 0.012, -0.146); b.add(loop);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🌭 Nunchucks → Sausage Links. Two bangers on a butcher's chain.
function buildSausageLinks() {
  const g = new THREE.Group();
  const meatMat = new THREE.MeshLambertMaterial({ color: 0xb2604a });
  const charMat = new THREE.MeshLambertMaterial({ color: 0x6a3320 });
  const linkMat = new THREE.MeshLambertMaterial({ color: 0x9aa2aa });
  const banger = () => {
    const s = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.100, 10), meatMat);
    s.add(body);
    [-0.050, 0.050].forEach(y => {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 7), meatMat);
      cap.position.y = y; s.add(cap);
    });
    // Grill marks, charred where the bars were.
    for (let i = 0; i < 3; i++) {
      const mark = new THREE.Mesh(new THREE.TorusGeometry(0.0212, 0.0032, 4, 10), charMat);
      mark.rotation.x = Math.PI / 2; mark.position.y = -0.028 + i * 0.028; s.add(mark);
    }
    // The twisted casing at each end.
    [-0.062, 0.062].forEach(y => {
      const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.014, 6), charMat);
      tie.position.y = y; s.add(tie);
    });
    return s;
  };
  const held = banger();
  held.rotation.x = Math.PI / 2; held.position.set(0, 0, 0.055); g.add(held);
  const free = banger();
  free.rotation.set(Math.PI / 2, 0, 0); free.rotation.z = 0.30;
  free.position.set(0.018, -0.060, -0.190); g.add(free);
  // Chain between them, sagging as it goes.
  for (let i = 0; i < 4; i++) {
    const link = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0028, 4, 8), linkMat);
    const t = i / 3;
    link.position.set(0.004 + t * 0.010, -0.006 - t * 0.042, -0.012 - t * 0.100);
    link.rotation.x = Math.PI / 2; link.rotation.y = i % 2 ? Math.PI / 2 : 0;
    g.add(link);
  }
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🚽 Sledge → Toilet Plunger. Same swing, less dignity.
function buildPlunger() {
  const g = new THREE.Group();
  const woodMat   = new THREE.MeshLambertMaterial({ color: 0xb98a52 });
  const rubberMat = new THREE.MeshLambertMaterial({ color: 0xa8261a });
  const darkMat   = new THREE.MeshLambertMaterial({ color: 0x6a1710 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.33, 10), woodMat);
  handle.rotation.x = Math.PI / 2; handle.position.set(0, 0, 0.080); g.add(handle);
  // Turned knob at the butt, the way a broom handle is finished.
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 6), woodMat);
  knob.position.set(0, 0, 0.248); g.add(knob);
  // The cup: a cone opening forward, with the rolled rim and the ridge above it.
  const cup = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.100, 14, 1, true), rubberMat);
  cup.material.side = THREE.DoubleSide;
  cup.rotation.x = Math.PI / 2; cup.position.set(0, 0, -0.112); g.add(cup);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.060, 0.009, 5, 14), rubberMat);
  rim.position.set(0, 0, -0.160); g.add(rim);
  const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.040, 0.006, 5, 14), darkMat);
  ridge.position.set(0, 0, -0.122); g.add(ridge);
  // Socket where the wood goes into the rubber.
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.030, 10), darkMat);
  socket.rotation.x = Math.PI / 2; socket.position.set(0, 0, -0.072); g.add(socket);
  const inside = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.090, 14, 1, true), new THREE.MeshLambertMaterial({ color: 0x4a0e0a, side: THREE.DoubleSide }));
  inside.rotation.x = Math.PI / 2; inside.position.set(0, 0, -0.114); g.add(inside);                      // the dark inside of the cup
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0172, 0.0172, 0.030, 10), new THREE.MeshLambertMaterial({ color: 0xf0e0c0 })); band.rotation.x = Math.PI / 2; band.position.set(0, 0, 0.060); g.add(band);   // a brand band round the handle
  for (const z of [0.052, 0.068]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.0176, 0.0176, 0.004, 10), new THREE.MeshLambertMaterial({ color: 0xa8261a })); r.rotation.x = Math.PI / 2; r.position.set(0, 0, z); g.add(r); }
  const hole = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.002, 5, 10), new THREE.MeshLambertMaterial({ color: 0x6a1710 })); hole.position.set(0, 0, 0.268); g.add(hole);   // the hanging hole
  const dm = new THREE.MeshBasicMaterial({ color: 0x8ac8ff, transparent: true, opacity: 0.8 });
  const drips = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 5), dm); g.add(m); return m; });
  g._tick = (dt, now) => { const t = now / 1000; drips.forEach((m, i) => { const k = (t * 0.9 + i / 3) % 1; m.position.set(Math.cos(i * 2.1) * 0.058, -0.012 - k * k * 0.080, -0.158 + Math.sin(i * 2.1) * 0.0); m.scale.set(1, 1 + k, 1); m.material.opacity = 0.8 * (1 - k * 0.6); }); };   // it drips
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🎸 Fire Axe → Electric Guitar. It is called an axe. Held by the neck, so the
// body is the part that arrives.
function buildElectricGuitar() {
  const g = new THREE.Group();
  const bodyMat   = new THREE.MeshLambertMaterial({ color: 0xa8161e });
  const neckMat   = new THREE.MeshLambertMaterial({ color: 0x8a5a2a });
  const boardMat  = new THREE.MeshLambertMaterial({ color: 0x2a1a12 });
  const chromeMat = new THREE.MeshLambertMaterial({ color: 0xc8ccd2 });
  const blackMat  = new THREE.MeshLambertMaterial({ color: 0x14161a });
  const pearlMat  = new THREE.MeshLambertMaterial({ color: 0xe8e4d8 });
  // Body — a slab with two cutaway horns so it is not a rectangle.
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.150, 0.034, 0.170), bodyMat);
  body.position.set(0, 0, -0.185); g.add(body);
  [-0.086, 0.086].forEach(x => {
    const horn = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.032, 0.070), bodyMat);
    horn.position.set(x, 0, -0.128); horn.rotation.y = x < 0 ? 0.28 : -0.28; g.add(horn);
  });
  // Scratchplate.
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.004, 0.120), pearlMat);
  plate.position.set(0.012, 0.019, -0.180); g.add(plate);
  // Neck through the hand, fretboard on top.
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.020, 0.190), neckMat);
  neck.position.set(0, 0, -0.005); g.add(neck);
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.006, 0.190), boardMat);
  board.position.set(0, 0.012, -0.005); g.add(board);
  for (let i = 0; i < 7; i++) {
    const fret = new THREE.Mesh(new THREE.BoxGeometry(0.031, 0.002, 0.0022), chromeMat);
    fret.position.set(0, 0.0155, 0.070 - i * 0.026); g.add(fret);
  }
  // Headstock, tilted back, six tuners down one side.
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.062), boardMat);
  head.position.set(0, 0.020, 0.122); head.rotation.x = -0.22; g.add(head);
  for (let i = 0; i < 6; i++) {
    const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.016, 6), chromeMat);
    peg.rotation.z = Math.PI / 2;
    peg.position.set(i < 3 ? -0.024 : 0.024, 0.022, 0.104 + (i % 3) * 0.018); g.add(peg);
  }
  // Two humbuckers, bridge, two knobs and a jack.
  [-0.150, -0.212].forEach(z => {
    const pu = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.010, 0.020), blackMat);
    pu.position.set(0, 0.021, z); g.add(pu);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.010, 0.014), chromeMat);
  bridge.position.set(0, 0.021, -0.242); g.add(bridge);
  [[-0.046, -0.252], [-0.046, -0.228]].forEach(([x, z]) => {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 8), blackMat);
    knob.position.set(x, 0.024, z); g.add(knob);
  });
  const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 8), chromeMat);
  jack.rotation.z = Math.PI / 2; jack.position.set(0.078, 0.008, -0.220); g.add(jack);
  // Six strings running the whole scale length.
  for (let i = 0; i < 6; i++) {
    const str = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.0016, 0.360), chromeMat);
    str.position.set(-0.0125 + i * 0.005, 0.0255, -0.062); g.add(str);
  }
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🪥 Chainsaw → Electric Toothbrush. It already revs.
function buildElectricToothbrush() {
  const g = new THREE.Group();
  const shellMat  = new THREE.MeshLambertMaterial({ color: 0xf4f6f8 });
  const gripMat   = new THREE.MeshLambertMaterial({ color: 0x2f8fc8 });
  const darkMat   = new THREE.MeshLambertMaterial({ color: 0x2a2e34 });
  const ledMat    = new THREE.MeshBasicMaterial({ color: 0x55ff88 });
  const bristleA  = new THREE.MeshLambertMaterial({ color: 0xfafcfe });
  const bristleB  = new THREE.MeshLambertMaterial({ color: 0x2f8fc8 });
  // Handle — fat at the base, tapering toward the head.
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.026, 0.215, 12), shellMat);
  handle.rotation.x = Math.PI / 2; handle.position.set(0, 0, 0.075); g.add(handle);
  // Rubber grip panel on the underside.
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.010, 0.100), gripMat);
  grip.position.set(0, -0.019, 0.060); g.add(grip);
  // Power button and the charge light above it.
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.008, 10), gripMat);
  btn.rotation.x = Math.PI / 2; btn.position.set(0, 0.019, 0.055); btn.rotation.z = 0; g.add(btn);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.003, 0.004), ledMat);
  led.position.set(0, 0.021, 0.100); g.add(led);
  // Base contact ring where it sits on the charger.
  const base = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.004, 5, 12), darkMat);
  base.position.set(0, 0, 0.176); g.add(base);
  // Neck and the round head.
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.013, 0.095, 10), shellMat);
  neck.rotation.x = Math.PI / 2; neck.position.set(0, 0.004, -0.075); g.add(neck);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.012, 10), gripMat);
  collar.rotation.x = Math.PI / 2; collar.position.set(0, 0, -0.030); g.add(collar);
  const brush=new THREE.Group();brush.name='toothbrush-head';brush.position.set(0,.006,-.130);g.add(brush);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.026, 0.016, 14), shellMat);
  head.rotation.x = Math.PI / 2;brush.add(head);
  // Bristles: an outer ring plus a centre tuft, two colours like the real thing.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.020, 5), i % 2 ? bristleB : bristleA);
    b.rotation.x = Math.PI / 2;
    b.position.set(Math.cos(a) * 0.020, Math.sin(a) * 0.020, -0.018); brush.add(b);
  }
  const tuft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.022, 8), bristleA);
  tuft.rotation.x = Math.PI / 2; tuft.position.z=-.019;brush.add(tuft);
  g._calm=()=>{brush.rotation.z=brush.position.x=0;};
  g._tick=(dt,now,assembling)=>{
    const buzz=!assembling&&(meleeSwingT<1||meleeAbilityBuff?.type==='revup');
    brush.rotation.z=buzz?Math.sin(now*107)*.24:0;brush.position.x=buzz?Math.sin(now*93)*.004:0;
  };
  g.position.set(0.10, -0.12, -0.20); return g;
}

// ☭ Knife -> Hammer & Sickle. Two tools on one grip: the knife is a sickle, and every swing it changes form to a hammer, and back, with a clang. Inspect (T) crosses the
// two into the old emblem, holds it with a gold glow, and puts them back. All cosmetic: it swings as the Knife and hits as the Knife.
function buildHammerSickle() {
  const g = new THREE.Group();
  const steel = new THREE.MeshPhongMaterial({ color: 0x5b606a, shininess: 130, specular: 0xb0b6c0 });
  const dark = new THREE.MeshPhongMaterial({ color: 0x23262c, shininess: 90, specular: 0x777777 });
  const red = new THREE.MeshPhongMaterial({ color: 0xb01e1e, shininess: 50 });
  const gold = new THREE.MeshPhongMaterial({ color: 0xd9a81e, shininess: 160, specular: 0xfff0a0 });
  const shaft = (z0, z1) => {                                  // a straight dark handle from z0 (the pommel end) to z1 (the working end), red wraps, a gold pommel and collar
    const t = new THREE.Group(), len = z0 - z1;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0155, len, 10), dark);
    s.rotation.x = Math.PI / 2; s.position.z = (z0 + z1) / 2; t.add(s);
    for (let i = 0; i < 3; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0035, 6, 12), red); w.position.z = z0 - 0.03 - i * 0.04; t.add(w); }
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), gold); pommel.position.z = z0 + 0.004; t.add(pommel);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.0175, 0.004, 6, 12), gold); collar.position.z = z1; t.add(collar);
    return t;
  };
  // The sickle, as on the emblem: a short straight handle and a broad blade that sweeps forward and round in a big C, wide at the base and
  // thinning to a point that curls back toward the handle, the gold edge along the inside of the curve.
  const sickle = shaft(0.08, -0.04);
  const R = 0.10, N = 18, A = Math.PI * 1.22, zc = -0.04;
  for (let i = 0; i < N; i++) {
    const a0 = A * i / N, a1 = A * (i + 1) / N, am = (a0 + a1) / 2;
    const px = R * (1 - Math.cos(am)), pz = zc - R * Math.sin(am);
    const tx = R * Math.sin(am), tz = -R * Math.cos(am);
    const len = R * (a1 - a0) * 1.15, w = 0.040 * Math.pow(1 - am / A, 0.8) + 0.004;
    const seg = new THREE.Mesh(new THREE.BoxGeometry(w, 0.009, len), steel);
    seg.position.set(px, 0, pz); seg.rotation.y = Math.atan2(tx, tz); sickle.add(seg);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.0105, len), gold);
    edge.position.set(px + Math.cos(am) * w / 2, 0, pz + Math.sin(am) * w / 2); edge.rotation.y = seg.rotation.y; sickle.add(edge);
  }
  // The hammer: a long straight handle, a heavy rectangular head across the top with a flat gold-ringed face on one side and a tapering peen on the other.
  const hammer = shaft(0.15, -0.11);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.050, 0.058), steel); head.position.set(0.012, 0, -0.105); hammer.add(head);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.056, 0.064), steel); face.position.set(0.058, 0, -0.105); hammer.add(face);
  const ring = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.060, 0.068), gold); ring.position.set(0.0415, 0, -0.105); hammer.add(ring);
  const peen = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.040), steel); peen.position.set(-0.046, 0, -0.105); hammer.add(peen);
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.024, 0.026), steel); tip.position.set(-0.074, 0, -0.105); hammer.add(tip);
  const peenBand = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.040, 0.044), gold); peenBand.position.set(-0.026, 0, -0.105); hammer.add(peenBand);
  hammer.visible = false;
  const glow = new THREE.Mesh(new THREE.RingGeometry(0.115, 0.15, 40), new THREE.MeshBasicMaterial({ color: 0xffc83a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.visible = false; g.add(sickle, hammer, glow);
  g._hs = { form: 0, t: 1, clanged: true, sickle, hammer, glow, insp: false };
  g._onSwing = () => hammerSickleSwitch(g);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 📰 Chainsaw → Newspaper Saw. A thick fold of pages, a rolled-up tank held with rubber bands, and a crossword for a chain.
function _newsprintTex() {
  if (_newsprintTex.t !== undefined) return _newsprintTex.t;
  let tex = null;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#e9e3cf'; x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#2b2a27'; x.fillRect(10, 12, 236, 30);                         // the masthead bar
    x.fillStyle = '#e9e3cf'; x.font = 'bold 24px serif'; x.textAlign = 'center'; x.fillText('THE DAILY SAW', 128, 36);
    x.fillStyle = '#7d786a'; x.fillRect(10, 50, 108, 70);                         // a photo that is mostly grey
    for (let col = 0; col < 2; col++) for (let row = 0; row < 15; row++) {        // columns of grey print
      x.fillStyle = row % 5 === 4 ? '#bdb7a4' : '#8a8576';
      x.fillRect(col ? 130 : 10, 56 + row * 12 + (col ? 0 : 74 * (row > 5)), (col ? 116 : 108) * (0.6 + 0.4 * ((row * 37) % 10) / 10), 4);
    }
    tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  } catch (e) { tex = null; }
  return (_newsprintTex.t = tex);
}

function buildNewspaperSaw() {
  const g = new THREE.Group();
  const tex = _newsprintTex();
  const paper = () => new THREE.MeshLambertMaterial(tex ? { map: tex } : { color: 0xe9e3cf });
  const edge = new THREE.MeshLambertMaterial({ color: 0xcfc8b0 });
  const white = new THREE.MeshLambertMaterial({ color: 0xfbf9f2 });
  const ink = new THREE.MeshLambertMaterial({ color: 0x1c1c1e });
  const band = new THREE.MeshLambertMaterial({ color: 0xcc2b2b });
  // Body: a thick fold of pages, the page edges showing as stripes down the sides.
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.080, 0.065, 0.18), paper());
  body.position.set(0, 0, 0.060); g.add(body);
  for (let i = 0; i < 5; i++) {
    const page = new THREE.Mesh(new THREE.BoxGeometry(0.083, 0.0025, 0.183), edge);
    page.position.set(0, -0.026 + i * 0.013, 0.060); g.add(page);
  }
  // The tank: a rolled-up paper tube along the top, held by two rubber bands.
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.11, 14), paper());
  tube.rotation.x = Math.PI / 2; tube.position.set(0, 0.052, 0.045); g.add(tube);
  const roll = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0028, 5, 14), edge);
  roll.position.set(0, 0.052, -0.0105); g.add(roll);
  [0.018, 0.074].forEach(z => {
    const rb = new THREE.Mesh(new THREE.TorusGeometry(0.0245, 0.0032, 6, 16), band);
    rb.position.set(0, 0.052, z); g.add(rb);
  });
  // Guide bar: a strip of folded paper.
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.035, 0.30), paper());
  bar.position.set(0, 0.005, -0.11); g.add(bar);
  // The chain: crossword squares, black and white.
  for (let i = 0; i < 9; i++) {
    const sq = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.008, 0.030), i % 2 ? ink : white);
    sq.position.set(0, 0.0235, -0.262 + i * 0.0345); g.add(sq);
  }
  // Handles: rolled paper.
  const rear = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.070, 10), paper());
  rear.position.set(0, 0, 0.195); g.add(rear);
  const front = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.085, 10), paper());
  front.rotation.z = Math.PI / 2; front.position.set(0, 0.055, 0.055); g.add(front);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🍬 Crowbar → Candy Cane. The hook is the pry end. Built from beads along the
// path so the stripes wrap round the bend instead of stopping at it.
function buildCandyCane() {
  const g = new THREE.Group();
  const redMat   = new THREE.MeshLambertMaterial({ color: 0xcc2233 });
  const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf6f8fa });
  const pts = [];
  for (let z = 0.210; z > -0.100; z -= 0.0135) pts.push([0, 0, z]);
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * Math.PI;
    pts.push([0, 0.046 + Math.sin(a) * 0.046, -0.100 - Math.cos(a) * 0.046]);
  }
  pts.forEach(([x, y, z], i) => {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 8, 6),
      Math.floor(i / 2) % 2 ? redMat : whiteMat);
    bead.position.set(x, y, z); g.add(bead);
  });
  const ribbon = new THREE.MeshLambertMaterial({ color: 0x1f8a3a });
  for (const sx of [-1, 1]) { const loop = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), ribbon); loop.scale.set(1.0, 0.55, 0.7); loop.position.set(sx * 0.020, 0.024, 0.150); loop.rotation.z = sx * 0.5; g.add(loop); }
  const knotB = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 6), ribbon); knotB.position.set(0, 0.024, 0.150); g.add(knotB);
  for (const sx of [-1, 1]) { const tail = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.002, 0.040), ribbon); tail.position.set(sx * 0.010, 0.012, 0.172); tail.rotation.set(0.2, sx * 0.3, 0); g.add(tail); }   // the bow, with its tails
  const sparks = []; for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.004, 0), new THREE.MeshBasicMaterial({ color: 0xfff6c8 })); const bead = g.children[i * 3 + 1] || g.children[0]; m.position.copy(bead.position).add(new THREE.Vector3((i % 3 - 1) * 0.010, 0.010 + (i % 2) * 0.008, 0)); g.add(m); sparks.push(m); }   // sugar crystals
  g._tick = (dt, now) => { const t = now / 1000; sparks.forEach((m, i) => { const k = 0.5 + 0.5 * Math.sin(t * 5 + i * 1.9); m.scale.setScalar(0.3 + k * 1.1); m.rotation.y += dt * 3; }); };
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🏊 Bat → Pool Noodle. Hollow, weightless, and it makes a noise.
function buildPoolNoodle() {
  const g = new THREE.Group();
  const foamMat  = new THREE.MeshLambertMaterial({ color: 0x33cfdc });
  const stripeMat= new THREE.MeshLambertMaterial({ color: 0xff8ec4 });
  const holeMat  = new THREE.MeshLambertMaterial({ color: 0x0f5a63 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.420, 14), foamMat);
  shaft.rotation.x = Math.PI / 2; shaft.position.set(0, 0, 0.010); g.add(shaft);
  // The tip droops. Foam does that.
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.032, 0.130, 14), foamMat);
  tip.rotation.x = Math.PI / 2 + 0.17; tip.position.set(0, -0.008, -0.262); g.add(tip);
  // Hollow core, visible at both ends.
  [[0, 0.216, 0], [0, -0.318, 0.17]].forEach(([x, z, tilt]) => {
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.014, 10), holeMat);
    hole.rotation.x = Math.PI / 2 + tilt;
    hole.position.set(x, tilt ? -0.019 : 0, z); g.add(hole);
  });
  [0.140, 0.020, -0.100, -0.210].forEach(z => {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.0345, 0.005, 5, 14), stripeMat);
    band.position.set(0, 0, z); g.add(band);
  });
  const dm = new THREE.MeshBasicMaterial({ color: 0x9adfff, transparent: true, opacity: 0.8 });
  for (let i = 0; i < 12; i++) {                                                   // the ribbing of the foam, a ring of little ridges along the shaft
    const rd = new THREE.Mesh(new THREE.TorusGeometry(0.0345, 0.0016, 4, 14), foamMat); rd.position.set(0, 0, 0.190 - i * 0.032); g.add(rd);
  }
  const bite = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), holeMat); bite.position.set(0.026, 0.020, -0.050); g.add(bite);   // a chunk someone bit out of it
  const drips = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 6, 5), dm); g.add(m); return m; });
  g._tick = (dt, now) => {
    const t = now / 1000;
    tip.rotation.x = Math.PI / 2 + 0.17 + Math.sin(t * 2.2) * 0.05; tip.position.y = -0.008 + Math.sin(t * 2.2) * 0.004;       // the floppy end never quite stops
    drips.forEach((m, i) => { const k = (t * 0.8 + i / 3) % 1; m.position.set(Math.cos(i * 2.1) * 0.032, -0.030 - k * k * 0.090, -0.300 + i * 0.022); m.material.opacity = 0.8 * (1 - k * 0.7); });
  };
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🧤 Fists → Oven Mitts. Quilted, scorched at the thumb.
function buildOvenMitts() {
  const g = new THREE.Group();
  const clothMat = new THREE.MeshLambertMaterial({ color: 0xe4d8c0 });
  const trimMat  = new THREE.MeshLambertMaterial({ color: 0xb03a30 });
  const charMat  = new THREE.MeshLambertMaterial({ color: 0x8a7a62 });
  // The mitt body: a padded slab, wider than the hand inside it.
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.110, 0.098, 0.150), clothMat);
  body.position.set(0, 0, -0.050); g.add(body);
  // Rounded fingertip end.
  const tipL = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 7), clothMat);
  tipL.scale.set(1.0, 0.92, 0.55); tipL.position.set(0, 0, -0.122); g.add(tipL);
  // Thumb lobe off the side.
  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.062, 0.078), clothMat);
  thumb.position.set(-0.066, -0.008, -0.048); thumb.rotation.z = 0.30; g.add(thumb);
  const thumbTip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), clothMat);
  thumbTip.position.set(-0.074, -0.004, -0.086); g.add(thumbTip);
  // Quilting: the stitch lines that make it a mitt and not a sock.
  for (let i = 0; i < 4; i++) {
    const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.003, 0.004), charMat);
    stitch.position.set(0, 0.050, -0.110 + i * 0.038); g.add(stitch);
  }
  for (let i = 0; i < 2; i++) {
    const stitch = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.003, 0.148), charMat);
    stitch.position.set(-0.030 + i * 0.060, 0.050, -0.050); g.add(stitch);
  }
  // Scorch mark, because of course there is one.
  const burn = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.003, 0.028), charMat);
  burn.position.set(0.024, 0.050, -0.100); g.add(burn);
  // Cuff band and the loop it hangs from.
  const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.104, 0.030), trimMat);
  cuff.position.set(0, 0, 0.038); g.add(cuff);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.005, 5, 10), trimMat);
  loop.rotation.y = Math.PI / 2; loop.position.set(0, 0.058, 0.058); g.add(loop);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// ⚡ Adrenaline Pack → Energy Drink. A tall neon can, a lightning bolt on the front, a fizz of bubbles over the open tab.
function buildEnergyDrink() {
  const g = new THREE.Group();
  const alu  = new THREE.MeshPhongMaterial({ color: 0x15171c, shininess: 150, specular: 0xffffff });
  const neon = new THREE.MeshPhongMaterial({ color: 0x7dff1c, shininess: 90, specular: 0xe8ffc0 });
  const silver = new THREE.MeshPhongMaterial({ color: 0xcfd5dc, shininess: 180, specular: 0xffffff });
  const bolt = new THREE.MeshBasicMaterial({ color: 0xfff23a });
  const fizz = new THREE.MeshBasicMaterial({ color: 0xe9ffd0, transparent: true, opacity: 0.6, depthWrite: false });
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.115, 18), alu); g.add(can);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0278, 0.0278, 0.034, 18), neon); band.position.y = -0.004; g.add(band);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.0235, 0.027, 0.012, 18), silver); top.position.y = 0.0635; g.add(top);
  const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.0255, 0.0235, 0.008, 18), silver); bot.position.y = -0.0615; g.add(bot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0235, 0.0016, 6, 18), silver); rim.rotation.x = Math.PI / 2; rim.position.y = 0.0705; g.add(rim);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.0016, 0.020), silver); tab.position.set(0, 0.0705, 0.004); tab.rotation.x = -0.35; g.add(tab);
  for (const [bx, by, bz, rz] of [[0.004, 0.006, -0.0278, 0.5], [-0.004, -0.008, -0.0278, 0.5]]) {          // a bolt on the front: two slanted bars
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.026, 0.002), bolt); b.position.set(bx, by, bz); b.rotation.z = rz; g.add(b);
  }
  [[0.004, 0.092, 0.002, 0.0055], [-0.008, 0.108, -0.004, 0.0045], [0.010, 0.122, 0.003, 0.0038], [-0.002, 0.134, -0.002, 0.0032]].forEach(([x, y, z, r]) => {
    const f = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), fizz); f.position.set(x, y, z); g.add(f);
  });
  g.rotation.set(0.28, 0.35, -0.12);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🎁 Satchel Charge → Gift Bag. Tissue paper at the top, rope handles, a bow. It is, sadly, not a present.
function buildGiftBag() {
  const g = new THREE.Group();
  const paper = new THREE.MeshLambertMaterial({ color: 0xc8283a });
  const stripe = new THREE.MeshLambertMaterial({ color: 0xf2e6c8 });
  const gold = new THREE.MeshPhongMaterial({ color: 0xe0b434, shininess: 120, specular: 0xfff0b0 });
  const tissue = [0xffffff, 0xffd0e0, 0xc8f0e0].map(c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }));
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.130, 0.056), paper); g.add(body);
  for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) {                                                    // paper dots on both faces
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.002, 10), stripe);
    d.rotation.x = Math.PI / 2; d.position.set(-0.030 + i * 0.030, -0.025 + (i % 2) * 0.040, sz * 0.0282); g.add(d);
  }
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.014, 0.058), gold); band.position.y = 0.040; g.add(band);     // the ribbon round the top
  tissue.forEach((m, i) => { const t = new THREE.Mesh(new THREE.PlaneGeometry(0.070, 0.060), m); t.position.set((i - 1) * 0.024, 0.092, (i - 1) * 0.006); t.rotation.set(0.2 * (i - 1), 0.4 * (i - 1), 0.25 * (i - 1)); g.add(t); });
  for (const sz of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.0028, 6, 16, Math.PI), gold); h.position.set(0, 0.066, sz * 0.020); h.rotation.set(0, 0, 0); g.add(h); }
  const bowL = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), gold); bowL.scale.set(1.5, 1, 0.7); bowL.position.set(-0.014, 0.040, 0.034); bowL.rotation.z = 0.5; g.add(bowL);
  const bowR = bowL.clone(); bowR.position.x = 0.014; bowR.rotation.z = -0.5; g.add(bowR);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), gold); knot.position.set(0, 0.040, 0.036); g.add(knot);
  g.rotation.set(0.12, 0.35, 0);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🎱 Spear → Pool Cue. The reach was always the point.
function buildPoolCue() {
  const g = new THREE.Group();
  const shaftMat  = new THREE.MeshLambertMaterial({ color: 0xd8b276 });
  const buttMat   = new THREE.MeshLambertMaterial({ color: 0x3a1f14 });
  const wrapMat   = new THREE.MeshLambertMaterial({ color: 0x1c1c20 });
  const brassMat  = new THREE.MeshLambertMaterial({ color: 0xc8a23a });
  const ferruleMat= new THREE.MeshLambertMaterial({ color: 0xf2f0e8 });
  const chalkMat  = new THREE.MeshLambertMaterial({ color: 0x2a6fa8 });
  // One taper the whole length: thin at the tip, fat at the butt.
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0135, 0.560, 10), shaftMat);
  shaft.rotation.x = -Math.PI / 2; shaft.position.set(0, 0, -0.020); g.add(shaft);
  // Butt section is darker below the joint.
  const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.0128, 0.0152, 0.190, 10), buttMat);
  butt.rotation.x = -Math.PI / 2; butt.position.set(0, 0, 0.165); g.add(butt);
  // Brass joint ring at the halfway split.
  const joint = new THREE.Mesh(new THREE.CylinderGeometry(0.0134, 0.0134, 0.014, 10), brassMat);
  joint.rotation.x = Math.PI / 2; joint.position.set(0, 0, 0.070); g.add(joint);
  // Irish linen wrap where the back hand goes.
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.0150, 0.0156, 0.090, 10), wrapMat);
  wrap.rotation.x = Math.PI / 2; wrap.position.set(0, 0, 0.190); g.add(wrap);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0154, 0.0154, 0.012, 10), wrapMat);
  cap.rotation.x = Math.PI / 2; cap.position.set(0, 0, 0.264); g.add(cap);
  // Ferrule and the chalked tip.
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.0064, 0.0064, 0.024, 10), ferruleMat);
  ferrule.rotation.x = Math.PI / 2; ferrule.position.set(0, 0, -0.288); g.add(ferrule);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0064, 0.010, 10), chalkMat);
  tip.rotation.x = Math.PI / 2; tip.position.set(0, 0, -0.304); g.add(tip);
  _meleeOffset(g, 0, 0.018, -0.135);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🪰 Frying Pan → Fly Swatter. Flat thing on a handle. Same idea, less mass.
function buildFlySwatter() {
  const g = new THREE.Group();
  const meshMat  = new THREE.MeshLambertMaterial({ color: 0xe8d84a, side: THREE.DoubleSide });
  const wireMat  = new THREE.MeshLambertMaterial({ color: 0x9aa0a8 });
  const gridMat  = new THREE.MeshLambertMaterial({ color: 0x9a8c22 });
  const gripMat  = new THREE.MeshLambertMaterial({ color: 0xd8442a });
  // The paddle.
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.130, 0.005, 0.110), meshMat);
  pad.position.set(0, 0, -0.095); g.add(pad);
  // The holes, faked as a proud grid — a swatter is mostly not there.
  for (let i = 0; i < 5; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.007, 0.006), gridMat);
    bar.position.set(0, 0.001, -0.140 + i * 0.022); g.add(bar);
  }
  for (let i = 0; i < 5; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.007, 0.108), gridMat);
    bar.position.set(-0.052 + i * 0.026, 0.001, -0.095); g.add(bar);
  }
  // Rolled border.
  [[0, -0.152, 0.130, 0.008], [0, -0.038, 0.130, 0.008]].forEach(([x, z, w, d]) => {
    const e = new THREE.Mesh(new THREE.BoxGeometry(w, 0.009, d), meshMat);
    e.position.set(x, 0, z); g.add(e);
  });
  [-0.063, 0.063].forEach(x => {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.009, 0.118), meshMat);
    e.position.set(x, 0, -0.095); g.add(e);
  });
  // Springy wire handle with the hanging loop at the end.
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0048, 0.230, 6), wireMat);
  wire.rotation.x = Math.PI / 2; wire.position.set(0, 0, 0.075); g.add(wire);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.070, 8), gripMat);
  grip.rotation.x = Math.PI / 2; grip.position.set(0, 0, 0.140); g.add(grip);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0045, 5, 10), wireMat);
  loop.rotation.y = Math.PI / 2; loop.position.set(0, 0, 0.192); g.add(loop);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// ☂️ Katana → Umbrella Sword. Closed, strapped, and the blade is already out.
function buildUmbrellaSword() {
  const g = new THREE.Group();
  const fabricMat = new THREE.MeshLambertMaterial({ color: 0x232a3c });
  const ribMat    = new THREE.MeshLambertMaterial({ color: 0x1a1f2c });
  const woodMat   = new THREE.MeshLambertMaterial({ color: 0x5a3a20 });
  const steelMat  = new THREE.MeshLambertMaterial({ color: 0xc4ccd4 });
  const strapMat  = new THREE.MeshLambertMaterial({ color: 0x8a2a3a });
  // Furled canopy, tapering toward the tip.
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.031, 0.235, 8), fabricMat);
  canopy.rotation.x = -Math.PI / 2; canopy.position.set(0, 0, -0.088); g.add(canopy);
  // Rib creases down the fold.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.230), ribMat);
    rib.position.set(Math.cos(a) * 0.024, Math.sin(a) * 0.024, -0.088); g.add(rib);
  }
  // Velcro strap holding it shut.
  const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.014, 10), strapMat);
  strap.rotation.x = Math.PI / 2; strap.position.set(0, 0, -0.030); g.add(strap);
  // Crook handle behind the hand.
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.090, 8), woodMat);
  stem.rotation.x = Math.PI / 2; stem.position.set(0, 0, 0.078); g.add(stem);
  const crook = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.0095, 6, 12, Math.PI * 1.1), woodMat);
  crook.rotation.y = Math.PI / 2; crook.rotation.z = -Math.PI / 2;
  crook.position.set(0, -0.030, 0.124); g.add(crook);
  // The part that makes it a sword: a slim blade out of the ferrule.
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, 0.022, 8), steelMat);
  ferrule.rotation.x = Math.PI / 2; ferrule.position.set(0, 0, -0.212); g.add(ferrule);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.005, 0.150), steelMat);
  blade.position.set(0, 0, -0.298); g.add(blade);
  const point = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.030, 4), steelMat);
  point.rotation.x = -Math.PI / 2; point.position.set(0, 0, -0.388); g.add(point);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// ✏️ Screwdriver → Giant Pencil. Hexagonal, sharpened, well chewed.
function buildGiantPencil() {
  const g = new THREE.Group();
  const paintMat  = new THREE.MeshLambertMaterial({ color: 0xe8b41c });
  const woodMat   = new THREE.MeshLambertMaterial({ color: 0xdcc08a });
  const leadMat   = new THREE.MeshLambertMaterial({ color: 0x2a2a2e });
  const ferruleMat= new THREE.MeshLambertMaterial({ color: 0xb8bcc4 });
  const eraserMat = new THREE.MeshLambertMaterial({ color: 0xe86a7a });
  const inkMat    = new THREE.MeshLambertMaterial({ color: 0x3a2a10 });
  // Hex barrel.
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.280, 6), paintMat);
  barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0, 0.035); g.add(barrel);
  // Printed band, the only text on a pencil anyone reads.
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0184, 0.0184, 0.020, 6), inkMat);
  band.rotation.x = Math.PI / 2; band.position.set(0, 0, 0.100); g.add(band);
  // Sharpened cone, exposed wood, graphite point.
  const sharp = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.052, 6), woodMat);
  sharp.rotation.x = -Math.PI / 2; sharp.position.set(0, 0, -0.131); g.add(sharp);
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.020, 6), leadMat);
  lead.rotation.x = -Math.PI / 2; lead.position.set(0, 0, -0.167); g.add(lead);
  // Crimped ferrule and the eraser nobody has left.
  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.0186, 0.0186, 0.034, 10), ferruleMat);
  ferrule.rotation.x = Math.PI / 2; ferrule.position.set(0, 0, 0.192); g.add(ferrule);
  [0.184, 0.200].forEach(z => {
    const crimp = new THREE.Mesh(new THREE.TorusGeometry(0.0188, 0.0022, 4, 10), ferruleMat);
    crimp.position.set(0, 0, z); g.add(crimp);
  });
  const eraser = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.017, 0.030, 10), eraserMat);
  eraser.rotation.x = Math.PI / 2; eraser.position.set(0, 0, 0.224); g.add(eraser);
  _meleeOffset(g, 0, 0.022, -0.110);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 💡 Lightsabre → Fluorescent Tube. It hums, it glows, it will not survive a parry.
function buildFluorescentTube() {
  const g = new THREE.Group();
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xeaf6ff });
  const capMat  = new THREE.MeshLambertMaterial({ color: 0xb4bac2 });
  const pinMat  = new THREE.MeshLambertMaterial({ color: 0xd8c86a });
  const tapeMat = new THREE.MeshLambertMaterial({ color: 0x1e1e22 });
  const gasMat  = new THREE.MeshBasicMaterial({ color: 0xa8e0ff });
  // The tube. Basic material so it reads as lit rather than shaded.
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.430, 12), glowMat);
  tube.rotation.x = Math.PI / 2; tube.position.set(0, 0, -0.085); g.add(tube);
  // Brighter core, the way a tube looks end-on.
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.436, 8), gasMat);
  core.rotation.x = Math.PI / 2; core.position.set(0, 0, -0.085); g.add(core);
  // End caps with their bi-pins.
  [[-0.306, -1], [0.136, 1]].forEach(([z, dir]) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.022, 12), capMat);
    cap.rotation.x = Math.PI / 2; cap.position.set(0, 0, z); g.add(cap);
    [-0.006, 0.006].forEach(x => {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.014, 6), pinMat);
      pin.rotation.x = Math.PI / 2; pin.position.set(x, 0, z + dir * 0.017); g.add(pin);
    });
  });
  // Electrical tape where the hand goes, because the last one shattered.
  const tape = new THREE.Mesh(new THREE.CylinderGeometry(0.0195, 0.0195, 0.050, 12), tapeMat);
  tape.rotation.x = Math.PI / 2; tape.position.set(0, 0, 0.085); g.add(tape);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🔨 Titan Hammer → Inflatable Hammer. Still knocks everyone over. Squeaks.
function buildInflatableHammer() {
  const g = new THREE.Group();
  const headMat  = new THREE.MeshLambertMaterial({ color: 0xe03a44 });
  const handMat  = new THREE.MeshLambertMaterial({ color: 0xf0c020 });
  const seamMat  = new THREE.MeshLambertMaterial({ color: 0x9a1c26 });
  const starMat  = new THREE.MeshLambertMaterial({ color: 0xfaf4e0 });
  const plugMat  = new THREE.MeshLambertMaterial({ color: 0x2a6fc8 });
  // Handle: a blown-up tube, fatter than a real haft and half the weight.
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.026, 0.250, 12), handMat);
  handle.rotation.x = Math.PI / 2; handle.position.set(0, 0, 0.100); g.add(handle);
  const grip = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.006, 5, 12), seamMat);
  grip.position.set(0, 0, 0.150); g.add(grip);
  // Head: a drum lying across the swing, rounded at both ends.
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.165, 16), headMat);
  drum.rotation.z = Math.PI / 2; drum.position.set(0, 0, -0.105); g.add(drum);
  [-0.0825, 0.0825].forEach(x => {
    const end = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 9), headMat);
    end.scale.set(0.45, 1, 1); end.position.set(x, 0, -0.105); g.add(end);
  });
  // Welded seam right round the middle.
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.0725, 0.005, 5, 16), seamMat);
  seam.rotation.y = Math.PI / 2; seam.position.set(0, 0, -0.105); g.add(seam);
  // A printed star on the striking face, and the inflation plug.
  const star = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 5), starMat);
  star.rotation.z = Math.PI / 2; star.position.set(-0.106, 0, -0.105); g.add(star);
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.016, 8), plugMat);
  plug.rotation.x = Math.PI / 2; plug.position.set(0, 0, 0.232); g.add(plug);
  _meleeOffset(g, 0, 0.020, -0.095);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🍅 Vampire Blade → Ketchup Bottle. It was always about draining something red.
function buildKetchupBottle() {
  const g = new THREE.Group();
  const bodyMat  = new THREE.MeshLambertMaterial({ color: 0xc41f24 });
  const labelMat = new THREE.MeshLambertMaterial({ color: 0xf4f0e4 });
  const capMat   = new THREE.MeshLambertMaterial({ color: 0xf2f4f6 });
  const dripMat  = new THREE.MeshLambertMaterial({ color: 0x8e1015 });
  const inkMat   = new THREE.MeshLambertMaterial({ color: 0x1c6a3a });
  // Squeeze body with the waist a diner bottle has.
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.044, 0.170, 14), bodyMat);
  body.rotation.x = Math.PI / 2; body.position.set(0, 0, 0.055); g.add(body);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.020, 14), bodyMat);
  base.rotation.x = Math.PI / 2; base.position.set(0, 0, 0.148); g.add(base);
  // Label band with a stripe on it.
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.0425, 0.0445, 0.090, 14), labelMat);
  label.rotation.x = Math.PI / 2; label.position.set(0, 0, 0.078); g.add(label);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.0448, 0.0448, 0.012, 14), inkMat);
  stripe.rotation.x = Math.PI / 2; stripe.position.set(0, 0, 0.052); g.add(stripe);
  // Shoulder into the neck, then the pointed nozzle cap.
  const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.040, 0.055, 14), bodyMat);
  shoulder.rotation.x = -Math.PI / 2; shoulder.position.set(0, 0, -0.058); g.add(shoulder);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.024, 12), capMat);
  neck.rotation.x = Math.PI / 2; neck.position.set(0, 0, -0.098); g.add(neck);
  for (let i = 0; i < 2; i++) {
    const thread = new THREE.Mesh(new THREE.TorusGeometry(0.0206, 0.0022, 4, 12), capMat);
    thread.position.set(0, 0, -0.092 - i * 0.010); g.add(thread);
  }
  const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.070, 12), capMat);
  nozzle.rotation.x = -Math.PI / 2; nozzle.position.set(0, 0, -0.145); g.add(nozzle);
  // The bead that is always hanging off the end.
  const drip = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), dripMat);
  drip.scale.set(1, 1, 1.5); drip.position.set(0, 0, -0.186); g.add(drip);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🎋 Sabre → Backscratcher. Bamboo, and the little hand is the business end.
function buildBackscratcher() {
  const g = new THREE.Group();
  const caneMat = new THREE.MeshLambertMaterial({ color: 0xd8bc82 });
  const nodeMat = new THREE.MeshLambertMaterial({ color: 0xb8945a });
  const cordMat = new THREE.MeshLambertMaterial({ color: 0xa8303a });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0115, 0.360, 8), caneMat);
  shaft.rotation.x = -Math.PI / 2; shaft.position.set(0, 0, 0.000); g.add(shaft);
  // Bamboo nodes, the rings it grew at.
  [-0.110, 0.000, 0.110].forEach(z => {
    const node = new THREE.Mesh(new THREE.TorusGeometry(0.0108, 0.0028, 4, 10), nodeMat);
    node.position.set(0, 0, z); g.add(node);
  });
  // The little hand: a cupped palm with four curled fingers.
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.009, 0.038), caneMat);
  palm.position.set(0, 0.006, -0.198); palm.rotation.x = 0.28; g.add(palm);
  for (let i = 0; i < 4; i++) {
    const finger = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.026), caneMat);
    finger.position.set(-0.017 + i * 0.0113, 0.013, -0.226);
    finger.rotation.x = 0.75; g.add(finger);
  }
  // Hanging cord through the butt.
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.010, 0.0028, 4, 10), cordMat);
  eye.rotation.y = Math.PI / 2; eye.position.set(0, 0, 0.196); g.add(eye);
  _meleeOffset(g, 0, 0.014, -0.085);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 📰 Baguette → Rolled Newspaper. Sunday edition, rubber band still on.
function buildRolledNewspaper() {
  const g = new THREE.Group();
  const paperMat = new THREE.MeshLambertMaterial({ color: 0xe6e2d4 });
  const shadeMat = new THREE.MeshLambertMaterial({ color: 0xcdc8b8 });
  const inkMat   = new THREE.MeshLambertMaterial({ color: 0x4a4a48 });
  const bandMat  = new THREE.MeshLambertMaterial({ color: 0xb08a5a });
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.030, 0.330, 14), paperMat);
  roll.rotation.x = -Math.PI / 2; roll.position.set(0, 0, -0.020); g.add(roll);
  // The outer sheet has not quite gone round: a lip of it stands proud.
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.0315, 0.0345, 0.330, 14, 1, true, 0.4, 1.5), shadeMat);
  lip.material.side = THREE.DoubleSide;
  lip.rotation.x = -Math.PI / 2; lip.position.set(0, 0, -0.020); g.add(lip);
  // Print showing at the cut end.
  for (let i = 0; i < 4; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.0025, 0.0035), inkMat);
    line.position.set(0, 0.014 - i * 0.011, -0.184); g.add(line);
  }
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.010, 0.004), inkMat);
  head.position.set(0, 0.028, -0.184); g.add(head);
  // The rubber band nobody takes off.
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.0300, 0.0035, 4, 14), bandMat);
  band.position.set(0, 0, -0.088); g.add(band);
  _meleeOffset(g, 0, 0.010, -0.060);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 📡 Umbrella → Satellite Dish. Still a big round thing between you and harm.
function buildSatelliteDish() {
  const g = new THREE.Group();
  const dishMat  = new THREE.MeshLambertMaterial({ color: 0xe0e2e0, side: THREE.DoubleSide });
  const rimMat   = new THREE.MeshLambertMaterial({ color: 0xa8aaa8 });
  const armMat   = new THREE.MeshLambertMaterial({ color: 0x2f3338 });
  const lnbMat   = new THREE.MeshLambertMaterial({ color: 0xf0f0ec });
  const boltMat  = new THREE.MeshLambertMaterial({ color: 0x6a6e72 });
  // The dish, concave toward whatever is shooting at you.
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.155, 18, 8, 0, Math.PI * 2, 0, Math.PI / 3.4), dishMat);
  dish.rotation.x = Math.PI / 2; dish.position.set(-0.03, 0, -0.085); g.add(dish);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.129, 0.008, 5, 20), rimMat);
  rim.position.set(-0.03, 0, -0.135); g.add(rim);
  // Feed arm out to the LNB at the focus.
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.120), armMat);
  arm.position.set(-0.03, -0.062, -0.150); arm.rotation.x = -0.35; g.add(arm);
  const lnb = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.015, 0.050, 10), lnbMat);
  lnb.rotation.x = Math.PI / 2 + 0.35; lnb.position.set(-0.03, -0.088, -0.200); g.add(lnb);
  // Mount and the stub of pole it was unbolted from.
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.070, 0.022), armMat);
  bracket.position.set(0.010, 0, -0.058); g.add(bracket);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.110, 10), boltMat);
  pole.rotation.x = Math.PI / 2; pole.position.set(0.020, 0, 0.010); g.add(pole);
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.046, 6), boltMat);
  bolt.rotation.z = Math.PI / 2; bolt.position.set(0.010, 0.026, -0.058); g.add(bolt);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🫖 Yo-Yo → Tea Bag. The string was always the weapon.
function buildTeaBag() {
  const g = new THREE.Group();
  const tagMat   = new THREE.MeshLambertMaterial({ color: 0xf2ead6 });
  const inkMat   = new THREE.MeshLambertMaterial({ color: 0x2a6a4a });
  const stringMat= new THREE.MeshLambertMaterial({ color: 0xe8e4d8 });
  const bagMat   = new THREE.MeshLambertMaterial({ color: 0xd8c9a4 });
  const leafMat  = new THREE.MeshLambertMaterial({ color: 0x6a5230 });
  const staplMat = new THREE.MeshLambertMaterial({ color: 0xb8bcc4 });
  // The paper tag, pinched between finger and thumb.
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.003, 0.030), tagMat);
  tag.position.set(0, 0.010, 0.040); g.add(tag);
  const logo = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.012), inkMat);
  logo.position.set(0, 0.011, 0.040); g.add(logo);
  // String out to the bag, sagging on the way.
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.026, 4), stringMat);
    seg.rotation.x = Math.PI / 2 + 0.22;
    seg.position.set(0, 0.006 - t * 0.062, 0.022 - t * 0.270); g.add(seg);
  }
  // The bag itself: a paper pillow with the leaves showing through.
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.020, 0.062), bagMat);
  bag.position.set(0, -0.068, -0.286); bag.rotation.x = 0.20; g.add(bag);
  [-0.014, 0.010].forEach((dz, i) => {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.022, 0.018), leafMat);
    leaf.position.set(-0.006 + i * 0.012, -0.068, -0.286 + dz); g.add(leaf);
  });
  const staple = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.006, 0.004), staplMat);
  staple.position.set(0, -0.056, -0.252); g.add(staple);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🍕 Combat Axe → Pizza Cutter. The wheel does all the work.
function buildPizzaCutter() {
  const g = new THREE.Group();
  const gripMat  = new THREE.MeshLambertMaterial({ color: 0x24282e });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0xc2c8d0 });
  const edgeMat  = new THREE.MeshLambertMaterial({ color: 0xe8eef4 });
  const bandMat  = new THREE.MeshLambertMaterial({ color: 0xc8342a });
  // Moulded grip.
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.024, 0.140, 12), gripMat);
  grip.rotation.x = Math.PI / 2; grip.position.set(0, 0, 0.115); g.add(grip);
  [0.070, 0.105, 0.140].forEach(z => {
    const ridge = new THREE.Mesh(new THREE.TorusGeometry(0.0225, 0.004, 4, 12), bandMat);
    ridge.position.set(0, 0, z); g.add(ridge);
  });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 7), gripMat);
  cap.position.set(0, 0, 0.186); g.add(cap);
  // Shank forward to the yoke.
  const shank = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.110, 8), steelMat);
  shank.rotation.x = Math.PI / 2; shank.position.set(0, 0, -0.008); g.add(shank);
  // Thumb guard over the wheel.
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.008, 0.052), steelMat);
  guard.position.set(0, 0.040, -0.088); g.add(guard);
  // Yoke arms either side of the blade.
  [-0.016, 0.016].forEach(x => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.052, 0.014), steelMat);
    arm.position.set(x, 0.020, -0.086); g.add(arm);
  });
  // The wheel, on a hub, turning across the swing.
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.005, 20), edgeMat);
  wheel.rotation.z = Math.PI / 2; wheel.position.set(0, -0.006, -0.086); g.add(wheel);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.0028, 4, 20), steelMat);
  edge.rotation.y = Math.PI / 2; edge.position.set(0, -0.006, -0.086); g.add(edge);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.040, 10), steelMat);
  hub.rotation.z = Math.PI / 2; hub.position.set(0, -0.006, -0.086); g.add(hub);
  _meleeOffset(g, 0, 0.016, -0.075);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 📺 Shock Baton → TV Remote. It already shocked people. Now it changes channel.
function buildTVRemote() {
  const g = new THREE.Group();
  const shellMat = new THREE.MeshLambertMaterial({ color: 0x1c1e22 });
  const panelMat = new THREE.MeshLambertMaterial({ color: 0x2c3036 });
  const btnMat   = new THREE.MeshLambertMaterial({ color: 0x585e66 });
  const powerMat = new THREE.MeshLambertMaterial({ color: 0xc8302c });
  const irMat    = new THREE.MeshBasicMaterial({ color: 0xff5a5a });
  const inkMat   = new THREE.MeshLambertMaterial({ color: 0x8a9098 });
  // Body, slightly wedge shaped the way remotes are.
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.020, 0.230), shellMat);
  body.position.set(0, 0, 0.015); g.add(body);
  const face = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.004, 0.222), panelMat);
  face.position.set(0, 0.011, 0.015); g.add(face);
  // Battery bulge at the back.
  const batt = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.012, 0.060), shellMat);
  batt.position.set(0, -0.015, 0.098); g.add(batt);
  // Power button, then a number grid.
  const power = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 10), powerMat);
  power.rotation.x = Math.PI / 2; power.rotation.z = 0;
  power.position.set(-0.014, 0.015, -0.076); g.add(power);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.005, 0.011), btnMat);
    b.position.set(-0.016 + c * 0.016, 0.015, -0.040 + r * 0.026); g.add(b);
  }
  // The brand strip, worn off.
  const brand = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.004, 0.006), inkMat);
  brand.position.set(0, 0.014, 0.106); g.add(brand);
  // The IR window at the tip, which is the pointy end.
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.017, 0.022), panelMat);
  nose.position.set(0, 0, -0.110); g.add(nose);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), irMat);
  led.position.set(0, 0.002, -0.121); g.add(led);
  _meleeOffset(g, 0, 0.018, -0.070);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🎄 Volt Whip → Christmas Lights. A long electric thing that chains. Literally.
function buildChristmasLights() {
  const g = new THREE.Group();
  const cableMat = new THREE.MeshLambertMaterial({ color: 0x1f6a2a });
  const plugMat  = new THREE.MeshLambertMaterial({ color: 0xf0f0ea });
  const socketMat= new THREE.MeshLambertMaterial({ color: 0x14381c });
  const bulbMats = [0xff4444, 0x44ff66, 0x4477ff, 0xffdd44, 0xff66dd]
    .map(c => new THREE.MeshBasicMaterial({ color: c }));
  // The plug, in the hand.
  const plug = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.026, 0.044), plugMat);
  plug.position.set(0, 0, 0.150); g.add(plug);
  [-0.008, 0.008].forEach(x => {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.012, 0.018), plugMat);
    pin.position.set(x, 0, 0.180); g.add(pin);
  });
  // The run: beads down a sagging path, a bulb every few.
  const N = 26;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const z = 0.124 - t * 0.520;
    const y = -0.090 * Math.sin(Math.PI * t);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 6, 5), cableMat);
    bead.position.set(0, y, z); g.add(bead);
    if (i % 5 === 2) {
      const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0105, 0.016, 8), socketMat);
      socket.position.set(0, y - 0.014, z); g.add(socket);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 8, 6), bulbMats[(i / 5 | 0) % 5]);
      bulb.scale.set(1, 1.25, 1); bulb.position.set(0, y - 0.032, z); g.add(bulb);
    }
  }
  _meleeOffset(g, 0, 0.026, -0.115);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🥩 Gravity Hammer → Meat Tenderizer. Heavy AOE, studded both sides.
function buildMeatTenderizer() {
  const g = new THREE.Group();
  const woodMat  = new THREE.MeshLambertMaterial({ color: 0xc09456 });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x9aa2ab });
  const darkMat  = new THREE.MeshLambertMaterial({ color: 0x6e757d });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.023, 0.220, 12), woodMat);
  handle.rotation.x = Math.PI / 2; handle.position.set(0, 0, 0.090); g.add(handle);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 7), woodMat);
  knob.position.set(0, 0, 0.198); g.add(knob);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.026, 12), darkMat);
  collar.rotation.x = Math.PI / 2; collar.position.set(0, 0, -0.030); g.add(collar);
  // The head lies across the swing, so both studded faces are edge-on to you.
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.062, 0.062), steelMat);
  head.position.set(0, 0, -0.088); g.add(head);
  // Pyramid studs, a grid on each face.
  [-1, 1].forEach(dir => {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const stud = new THREE.Mesh(new THREE.ConeGeometry(0.0095, 0.016, 4), darkMat);
      stud.rotation.z = dir * Math.PI / 2;
      stud.position.set(dir * 0.0655, -0.020 + r * 0.020, -0.108 + c * 0.020); g.add(stud);
    }
  });
  _meleeOffset(g, 0, 0.014, -0.070);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🗡️ Phase Blade → Light-Up Toy Sword. Translucent, battery powered, phases
// through people because it is plastic.
function buildToySword() {
  const g = new THREE.Group();
  const hiltMat  = new THREE.MeshLambertMaterial({ color: 0x2b4a86 });
  const trimMat  = new THREE.MeshLambertMaterial({ color: 0xd8a828 });
  const screwMat = new THREE.MeshLambertMaterial({ color: 0x8a8e94 });
  const gemMat   = new THREE.MeshBasicMaterial({ color: 0xff4466 });
  const bladeMat = new THREE.MeshBasicMaterial({ color: 0x66ddff, transparent: true, opacity: 0.55 });
  const coreMat  = new THREE.MeshBasicMaterial({ color: 0xeafcff });
  // Hilt, with the battery hatch and the one screw that holds it together.
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.034, 0.110), hiltMat);
  grip.position.set(0, 0, 0.120); g.add(grip);
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.058), screwMat);
  hatch.position.set(0, -0.018, 0.124); g.add(hatch);
  const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.004, 6), screwMat);
  screw.rotation.x = Math.PI / 2; screw.position.set(0, -0.019, 0.152); g.add(screw);
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.022, 8), trimMat);
  pommel.rotation.x = Math.PI / 2; pommel.position.set(0, 0, 0.186); g.add(pommel);
  // Moulded crossguard with the plastic "jewels" in it.
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.026, 0.024), trimMat);
  guard.position.set(0, 0, 0.056); g.add(guard);
  [-0.036, 0.036].forEach(x => {
    const gem = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 6), gemMat);
    gem.position.set(x, 0.012, 0.056); g.add(gem);
  });
  // The blade: hollow, tapering, lit from inside.
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.024, 0.300, 4), bladeMat);
  blade.rotation.x = -Math.PI / 2; blade.position.set(0, 0, -0.108); g.add(blade);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.009, 0.296, 6), coreMat);
  core.rotation.x = -Math.PI / 2; core.position.set(0, 0, -0.108); g.add(core);
  const point = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.048, 4), bladeMat);
  point.rotation.x = -Math.PI / 2; point.position.set(0, 0, -0.282); g.add(point);
  _meleeOffset(g, 0, 0.030, -0.125);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🥫 Karambit → Can Opener. The hooked blade, the finger ring, the whole idea.
function buildCanOpener() {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshLambertMaterial({ color: 0xb4bcc4 });
  const gripMat  = new THREE.MeshLambertMaterial({ color: 0xc03028 });
  const darkMat  = new THREE.MeshLambertMaterial({ color: 0x3a3e44 });
  const edgeMat  = new THREE.MeshLambertMaterial({ color: 0xe4eaf0 });
  // Two levers, scissored open.
  [[-0.018, -0.16], [0.018, 0.16]].forEach(([y, tilt]) => {
    const lever = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.011, 0.150), steelMat);
    lever.position.set(0, y, 0.090); lever.rotation.x = tilt; g.add(lever);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.019, 0.086), gripMat);
    pad.position.set(0, y + (y > 0 ? 0.012 : -0.012) * 0.9, 0.126);
    pad.rotation.x = tilt; g.add(pad);
  });
  // Pivot rivet.
  const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.046, 8), darkMat);
  pivot.rotation.z = Math.PI / 2; pivot.position.set(0, 0, 0.022); g.add(pivot);
  // Head: the toothed feed wheel and the cutting disc beside it.
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.044, 0.056), steelMat);
  body.position.set(0, 0, -0.034); g.add(body);
  const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.010, 12), darkMat);
  feed.rotation.z = Math.PI / 2; feed.position.set(-0.018, -0.012, -0.050); g.add(feed);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.005, 0.005), darkMat);
    tooth.position.set(-0.018, -0.012 + Math.cos(a) * 0.020, -0.050 + Math.sin(a) * 0.020);
    g.add(tooth);
  }
  const cutter = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.004, 14), edgeMat);
  cutter.rotation.z = Math.PI / 2; cutter.position.set(0.006, -0.010, -0.054); g.add(cutter);
  // Butterfly crank on the side.
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.040, 6), steelMat);
  shaft.rotation.z = Math.PI / 2; shaft.position.set(0.030, 0.006, -0.034); g.add(shaft);
  [-0.014, 0.014].forEach(d => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.026, 0.014), gripMat);
    wing.position.set(0.048, 0.006 + d, -0.034); g.add(wing);
  });
  _meleeOffset(g, 0, 0.016, -0.075);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🍢 Trench Bayonet → Giant Cocktail Toothpick. Reach knife, frilly end.
function buildGiantToothpick() {
  const g = new THREE.Group();
  const woodMat  = new THREE.MeshLambertMaterial({ color: 0xe0c48e });
  const tipMat   = new THREE.MeshLambertMaterial({ color: 0xc8a468 });
  const frills   = [0xff5577, 0x55cc88, 0xffdd55, 0x66aaff]
    .map(c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }));
  // One dowel, pointed at both ends, the way they come out of the box.
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.430, 8), woodMat);
  shaft.rotation.x = Math.PI / 2; shaft.position.set(0, 0, -0.040); g.add(shaft);
  const front = new THREE.Mesh(new THREE.ConeGeometry(0.0095, 0.050, 8), tipMat);
  front.rotation.x = -Math.PI / 2; front.position.set(0, 0, -0.280); g.add(front);
  const back = new THREE.Mesh(new THREE.ConeGeometry(0.0095, 0.038, 8), tipMat);
  back.rotation.x = Math.PI / 2; back.position.set(0, 0, 0.194); g.add(back);
  // The frilly cellophane, fanned out at the back.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.030, 0.052), frills[i % 4]);
    strip.position.set(Math.cos(a) * 0.014, Math.sin(a) * 0.014, 0.152);
    strip.rotation.z = a; strip.rotation.x = -0.35; g.add(strip);
  }
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 8), frills[0]);
  collar.rotation.x = Math.PI / 2; collar.position.set(0, 0, 0.126); g.add(collar);
  _meleeOffset(g, 0, 0.032, -0.155);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🧊 Tactical Tomahawk → Ice Scraper. Throwable. Not recommended.
function buildIceScraper() {
  const g = new THREE.Group();
  const gripMat   = new THREE.MeshLambertMaterial({ color: 0x1d2a3a });
  const shellMat  = new THREE.MeshLambertMaterial({ color: 0xe86a10 });
  const bladeMat  = new THREE.MeshLambertMaterial({ color: 0xd8dce2 });
  const bristleMat= new THREE.MeshLambertMaterial({ color: 0x2b3340 });
  // Moulded handle with a thumb rest.
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.034, 0.130), shellMat);
  handle.position.set(0, 0, 0.112); g.add(handle);
  const rubber = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.016, 0.086), gripMat);
  rubber.position.set(0, -0.012, 0.118); g.add(rubber);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0045, 5, 10), gripMat);
  loop.rotation.y = Math.PI / 2; loop.position.set(0, 0, 0.190); g.add(loop);
  // Neck into the head.
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.070), shellMat);
  neck.position.set(0, 0, 0.018); g.add(neck);
  // Scraper blade: a wide wedge, angled the way you hold it against glass.
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.009, 0.075), bladeMat);
  blade.position.set(0, 0.014, -0.058); blade.rotation.x = 0.30; g.add(blade);
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.004, 0.010), bladeMat);
  edge.position.set(0, -0.005, -0.094); edge.rotation.x = 0.30; g.add(edge);
  // Serrated section for the frost that will not come off.
  for (let i = 0; i < 7; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.014, 4), bladeMat);
    tooth.rotation.x = -Math.PI / 2;
    tooth.position.set(-0.048 + i * 0.016, -0.001, -0.100); g.add(tooth);
  }
  // Brush on the back for the snow.
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.100, 0.014, 0.024), shellMat);
  spine.position.set(0, 0.030, -0.014); g.add(spine);
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.030, 0.007), bristleMat);
    b.position.set(-0.040 + i * 0.010, 0.050, -0.014); g.add(b);
  }
  _meleeOffset(g, 0, 0.010, -0.080);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 💅 OTs-04 Bayonet → Nail File. Spetsnaz grooming standards.
function buildNailFile() {
  const g = new THREE.Group();
  const gritMat  = new THREE.MeshLambertMaterial({ color: 0xb0a292 });
  const fineMat  = new THREE.MeshLambertMaterial({ color: 0xd8ccbc });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0xc0c6cc });
  const gripMat  = new THREE.MeshLambertMaterial({ color: 0xd8447a });
  // Metal spine the board is glued to.
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.005, 0.300), steelMat);
  spine.position.set(0, 0, -0.050); g.add(spine);
  // Two grits, coarse one side, fine the other.
  const coarse = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.003, 0.230), gritMat);
  coarse.position.set(0, 0.004, -0.082); g.add(coarse);
  const fine = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.003, 0.230), fineMat);
  fine.position.set(0, -0.004, -0.082); g.add(fine);
  // The rounded working end.
  const tipTop = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.011, 10), gritMat);
  tipTop.rotation.z = Math.PI / 2; tipTop.rotation.x = Math.PI / 2;
  tipTop.position.set(0, 0, -0.196); g.add(tipTop);
  // Cuticle pusher point at the very end.
  const point = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.026, 6), steelMat);
  point.rotation.x = -Math.PI / 2; point.position.set(0, 0, -0.216); g.add(point);
  // Moulded grip with the hanging hole.
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.014, 0.100), gripMat);
  grip.position.set(0, 0, 0.076); g.add(grip);
  const hole = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.004, 5, 10), gripMat);
  hole.rotation.x = Math.PI / 2; hole.position.set(0, 0, 0.118); g.add(hole);
  _meleeOffset(g, 0, 0.016, -0.060);
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🔌 Spec-Ops Garrote → Phone Charger Cable. Silent, and it was in your bag anyway.
function buildChargerCable() {
  const g = new THREE.Group();
  const jacketMat = new THREE.MeshLambertMaterial({ color: 0xf0f0ee });
  const frayMat   = new THREE.MeshLambertMaterial({ color: 0xc8c4b8 });
  const usbAMat   = new THREE.MeshLambertMaterial({ color: 0xe8e8e4 });
  const contactMat= new THREE.MeshLambertMaterial({ color: 0xc8a23a });
  const shellMat  = new THREE.MeshLambertMaterial({ color: 0x9aa0a8 });
  // A loop of cable pulled taut between both hands.
  const N = 30;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = Math.cos(Math.PI * t) * 0.062;
    const z = 0.050 - Math.sin(Math.PI * t) * 0.320;
    const y = -0.008 * Math.sin(Math.PI * t);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0058, 6, 5),
      (i > 3 && i < 7) ? frayMat : jacketMat);
    bead.position.set(x, y, z); g.add(bead);
  }
  // USB-A brick on one end.
  const brick = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.042), usbAMat);
  brick.position.set(0.062, 0, 0.082); g.add(brick);
  const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.011, 0.026), shellMat);
  tongue.position.set(0.062, 0, 0.114); g.add(tongue);
  const contact = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.002, 0.016), contactMat);
  contact.position.set(0.062, 0.003, 0.116); g.add(contact);
  // USB-C on the other, with the strain relief.
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.028, 8), usbAMat);
  boot.rotation.x = Math.PI / 2; boot.position.set(-0.062, 0, 0.070); g.add(boot);
  const plug = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.010, 0.022), shellMat);
  plug.position.set(-0.062, 0, 0.094); g.add(plug);
  // The kink every cable develops just behind the plug.
  const kink = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 6, 5), frayMat);
  kink.position.set(-0.062, 0.003, 0.054); g.add(kink);
  _meleeOffset(g, 0, 0.020, -0.120);
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildHyperspaceKnife() {
  // 🌌 Knife -> Hyperspace Knife. The AK's crystal, in a blade: every shard is
  // a piece of its own, so drawn, they hang in the air and then fuse.
  const g = new THREE.Group();
  const [ice, deep] = _eqCrystalMats();
  const core = new THREE.MeshBasicMaterial({ color: 0xeafcff });
  const OCT = new THREE.OctahedronGeometry(0.5, 0);
  const O = [0, 0.030, -0.070];                // lifted and pushed out into the frame
  const shard = (mat, w, h, d, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(OCT, mat);
    m.scale.set(w, h, d); m.position.set(x + O[0], y + O[1], z + O[2]); m.rotation.x = rx;
    g.add(m); return m;
  };
  [[0.036, -0.020], [0.030, -0.060], [0.024, -0.100], [0.016, -0.140]].forEach(([h, z]) =>
    shard(ice, 0.010, h, 0.060, 0, 0, z));                                // the blade, tapering
  shard(ice, 0.006, 0.012, 0.042, 0, 0.002, -0.176);                    // the point
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.004, 0.160), core);
  seam.position.set(O[0], O[1], -0.080 + O[2]); g.add(seam);            // the light down its spine
  shard(deep, 0.052, 0.014, 0.016, 0, 0, 0.030);                        // guard
  for (let i = 0; i < 3; i++) shard(ice, 0.018, 0.032, 0.042, 0, -0.002, 0.062 + i * 0.034, (i % 2) * 0.4);
  shard(deep, 0.026, 0.026, 0.026, 0, -0.002, 0.164);                   // pommel
  g._equipGlow = [ice, deep];
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildSingularityKnife() {
  // 🕳️ Knife -> Singularity Knife. A black blade with a white event-horizon
  // edge and a photon ring for a guard. Drawn, it is pulled out of a black
  // hole; held, black and white sparks flash off it and never stop.
  const g = new THREE.Group();
  const O = [0, 0.030, -0.070];
  const black = new THREE.MeshPhongMaterial({ color: 0x050507, shininess: 250, specular: 0xffffff });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const add = (geo, mat, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x + O[0], y + O[1], z + O[2]); m.rotation.x = rx; g.add(m); return m;
  };
  add(new THREE.BoxGeometry(0.006, 0.030, 0.150), black, 0, 0, -0.075);               // blade
  add(new THREE.CylinderGeometry(0, 0.015, 0.040, 3), black, 0, 0, -0.170, -Math.PI / 2);
  add(new THREE.BoxGeometry(0.0025, 0.004, 0.155), white, 0, -0.015, -0.075);          // the edge: the horizon
  add(new THREE.BoxGeometry(0.0020, 0.002, 0.140), white, 0, 0.015, -0.070);           // light along the spine
  add(new THREE.TorusGeometry(0.018, 0.0035, 8, 36), white, 0, 0, 0.004);              // photon ring guard
  add(new THREE.CylinderGeometry(0.016, 0.016, 0.006, 24), black, 0, 0, 0.004, Math.PI / 2);
  add(new THREE.CylinderGeometry(0.0105, 0.0105, 0.100, 12), black, 0, 0, 0.060, Math.PI / 2);   // grip
  for (const z of [0.030, 0.060, 0.090]) add(new THREE.TorusGeometry(0.011, 0.0016, 6, 20), white, 0, 0, z);
  add(new THREE.SphereGeometry(0.012, 14, 10), black, 0, 0, 0.115);                    // pommel
  add(new THREE.TorusGeometry(0.0125, 0.0018, 6, 20), white, 0, 0, 0.115);
  // The sparks: black and white, dots and streaks, each on its own flicker,
  // jumping somewhere new along the blade every time it comes back on.
  const K = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const dot = new THREE.OctahedronGeometry(0.0035, 0), streak = new THREE.BoxGeometry(0.0012, 0.0012, 0.016);
  const sparks = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(i % 3 === 0 ? streak : dot, i % 2 ? white : K);
    m.userData.eqFx = true; m.visible = false; g.add(m);
    sparks.push({ m, next: 0, on: false });
  }
  g._tick = (dt, now, assembling) => {
    for (const s of sparks) {
      if (assembling) { s.m.visible = false; s.on = false; continue; }
      if (now < s.next) continue;
      s.on = !s.on;
      s.next = now + (s.on ? 0.03 + Math.random() * 0.06 : 0.04 + Math.random() * 0.25);
      if (s.on) {
        s.m.position.set(O[0] + (Math.random() - 0.5) * 0.03, O[1] + (Math.random() - 0.5) * 0.05,
                         O[2] - 0.19 + Math.random() * 0.19);
        s.m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        s.m.scale.setScalar(0.6 + Math.random() * 1.2);
      }
      s.m.visible = s.on;
    }
  };
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildThunderSpear() {
  // ⚡ Spear -> Thunder Spear. Dark iron, glowing rune bands, a lightning-blue
  // head. Drawn, it arrives on a lightning strike; held, arcs crawl the shaft.
  const g = new THREE.Group();
  const O = [0, 0.020, -0.060];
  const iron = new THREE.MeshPhongMaterial({ color: 0x2a2e36, shininess: 140, specular: 0x8a9ab8 });
  const wrap = new THREE.MeshPhongMaterial({ color: 0x1a1c20, shininess: 30, specular: 0x4a5058 });
  const rune = new THREE.MeshBasicMaterial({ color: 0x6ad0ff });
  const head = new THREE.MeshPhongMaterial({ color: 0xb8e4ff, emissive: 0x2a6aa8, emissiveIntensity: 0.8, shininess: 220, specular: 0xffffff });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x + O[0], y + O[1], z + O[2]); m.rotation.set(rx, ry, rz); g.add(m); return m;
  };
  add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.500, 10), iron, 0, 0, 0.020, Math.PI / 2);       // shaft
  add(new THREE.CylinderGeometry(0.0105, 0.0105, 0.100, 10), wrap, 0, 0, 0.170, Math.PI / 2);       // grip
  for (const z of [-0.15, -0.08, 0.0, 0.08]) add(new THREE.TorusGeometry(0.0095, 0.0022, 6, 18), rune, 0, 0, z);
  add(new THREE.CylinderGeometry(0.013, 0.010, 0.030, 10), iron, 0, 0, -0.235, Math.PI / 2);        // collar
  const OCT = new THREE.OctahedronGeometry(0.5, 0);
  add(OCT, head, 0, 0, -0.300).scale.set(0.012, 0.034, 0.110);                                      // the head
  add(new THREE.ConeGeometry(0.006, 0.040, 5), head, 0.014, 0, -0.255, Math.PI / 2 + 0.5, 0, -0.9); // lightning wings
  add(new THREE.ConeGeometry(0.006, 0.040, 5), head, -0.014, 0, -0.255, Math.PI / 2 + 0.5, 0, 0.9);
  add(new THREE.ConeGeometry(0.007, 0.030, 6), iron, 0, 0, 0.285, -Math.PI / 2);                    // butt spike
  // The arcs: three jagged five-segment bolts, each redrawn somewhere new
  // along the shaft a dozen or more times a second, and not always lit.
  const arcM = new THREE.MeshBasicMaterial({ color: 0xcfefff }), arcG = new THREE.BoxGeometry(0.0022, 0.0022, 1);
  const arcs = [];
  for (let a = 0; a < 3; a++) {
    const segs = [];
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(arcG, arcM); m.userData.eqFx = true; m.visible = false; g.add(m); segs.push(m); }
    arcs.push({ segs, next: 0 });
  }
  g._tick = (dt, now, assembling) => {
    for (const A of arcs) {
      if (assembling) { A.segs.forEach(m => { m.visible = false; }); continue; }
      if (now < A.next) continue;
      A.next = now + 0.05 + Math.random() * 0.08;
      const on = Math.random() < 0.7;
      const z0 = O[2] + 0.20 - Math.random() * 0.36, len = 0.05 + Math.random() * 0.06;
      let prev = new THREE.Vector3(O[0], O[1], z0);
      A.segs.forEach((m, i) => {
        const next = new THREE.Vector3(O[0] + (Math.random() - 0.5) * 0.03, O[1] + (Math.random() - 0.5) * 0.03,
                                       z0 - (i + 1) * len / A.segs.length);
        _eqSegment(m, prev, next); prev = next; m.visible = on;
      });
    }
  };
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildBalloonSword() {
  // 🎈 Sabre -> Balloon Sword. Twisted from long red balloons, a yellow loop for
  // a guard. Drawn, it is blown up from the hilt to the tip, squeaking; held,
  // it breathes -- a rubbery wobble that never quite settles.
  const g = new THREE.Group();
  const O = [0, 0.025, -0.060];
  const red = new THREE.MeshPhongMaterial({ color: 0xff3a4a, shininess: 220, specular: 0xffffff });
  const yel = new THREE.MeshPhongMaterial({ color: 0xffd23a, shininess: 220, specular: 0xffffff });
  const segs = [];
  const seg = (mat, len, r, z) => {                                            // one balloon sausage along Z
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
    m.scale.set(1, 1, len / (2 * r)); m.position.set(O[0], O[1], z + O[2]); g.add(m); segs.push(m); return m;
  };
  for (let i = 0; i < 5; i++) seg(red, 0.056, 0.010, -0.030 - i * 0.050);     // the blade, twisted in five
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.014, 8), red);
  tip.rotation.x = -Math.PI / 2; tip.position.set(O[0], O[1], -0.290 + O[2]); g.add(tip); segs.push(tip);
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.009, 10, 24), yel);   // the guard: a loop
  loop.position.set(O[0], O[1], 0.004 + O[2]); g.add(loop); segs.push(loop);
  seg(yel, 0.050, 0.010, 0.040);                                                // the grip, twisted in two
  seg(yel, 0.050, 0.010, 0.088);
  const knot = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.012, 8), yel);
  knot.rotation.x = Math.PI / 2; knot.position.set(O[0], O[1], 0.120 + O[2]); g.add(knot); segs.push(knot);
  const base = segs.map(m => m.scale.clone());
  g._calm = () => segs.forEach((m, i) => m.scale.copy(base[i]));
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    segs.forEach((m, i) => { const k = 1 + Math.sin(now * 3 + i * 0.9) * 0.025; m.scale.copy(base[i]).multiplyScalar(k); });
  };
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}

let _measuringTapeTexture;

function buildTapeMeasureKatana() {
  const g=new THREE.Group();
  const shell=new THREE.MeshLambertMaterial({color:0xe8a61c}), rubber=GUN_MATS.grip(), steel=GUN_MATS.steel();
  gpPlate(g,shell,[[.039,-.019],[.048,-.039],[.090,-.052],[.144,-.043],[.174,-.015],[.171,.033],[.148,.057],[.097,.063],[.058,.045],[.038,.021]],.045);
  gpPlate(g,rubber,[[.047,-.020],[.070,-.045],[.119,-.046],[.161,-.022],[.154,-.011],[.111,-.026],[.073,-.025]],.048);
  gpBox(g,rubber,.027,.011,.035,0,.061,.097);
  gpBox(g,steel,.037,.009,.008,0,.004,.037);
  for(const side of [-1,1]){
    gpCyl(g,rubber,.024,.024,.003,24,side*.023,.011,.103,0,Math.PI/2);
    gpCyl(g,shell,.015,.015,.004,20,side*.025,.011,.103,0,Math.PI/2);
  }
  if(!_measuringTapeTexture){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=64;
    const c=canvas.getContext('2d');
    c.fillStyle='#ffdb38';c.fillRect(0,0,1024,64);c.fillStyle='#22221d';
    c.font='bold 19px sans-serif';c.textAlign='center';
    for(let i=0;i<41;i++){
      const x=i*25.6,h=i%5===0?23:i%2===0?14:8;
      c.fillRect(x,0,2,h);c.fillRect(x,64-h,2,h);
      if(i%5===0&&i>0&&i<40)c.fillText(String(i*2),x,40);
    }
    _measuringTapeTexture=new THREE.CanvasTexture(canvas);_measuringTapeTexture.colorSpace=THREE.SRGBColorSpace;
  }
  const tape=new THREE.Mesh(new THREE.PlaneGeometry(.40,.028,24,4),new THREE.MeshLambertMaterial({map:_measuringTapeTexture,side:THREE.DoubleSide}));
  tape.rotation.y=Math.PI/2;tape.position.set(0,.004,-.161);g.add(tape);
  const tip=new THREE.Group();g.add(tip);
  gpBox(tip,steel,.016,.030,.004,0,0,0);
  gpBox(tip,steel,.018,.004,.013,0,-.014,.004);
  const vertices=tape.geometry.attributes.position;
  function bend(center,amount){
    for(let i=0;i<vertices.count;i++){
      const u=vertices.getX(i),across=vertices.getY(i)/.014;
      vertices.setZ(i,.003*(1-across*across)+amount*Math.exp(-((u-center)**2)/.003)*Math.min(1,(u+.2)*18));
    }
    vertices.needsUpdate=true;tape.geometry.computeVertexNormals();
    tip.position.set(.003+amount*Math.exp(-((.2-center)**2)/.003),.004,-.361);
  }
  bend(0,0);
  let pulse=0;
  g._tapeDeflect=at=>{
    const local=g.worldToLocal(at.clone()),center=THREE.MathUtils.clamp(-local.z-.161,-.13,.18);
    const born=performance.now(),id=++pulse,epoch=matchEpoch;
    const tick=()=>{
      if(id!==pulse)return;
      const t=Math.min(1,(performance.now()-born)/245);
      bend(center,t<1&&epoch===matchEpoch?.052*Math.sin(t*13+.8)*(1-t)**2:0);
      if(t<1&&epoch===matchEpoch)requestAnimationFrame(tick);
    };
    tick();
  };
  g.position.set(.10,-.12,-.20);return g;
}

function buildSchoolSuppliesKatana() {
  const g=new THREE.Group(),wood=_skM(0xe8ba71,31),ink=_skM(0x2d231f,19),plastic=_skM(0x286a8b,65);
  g.userData.iconView=[1,.78,.12];
  gpBox(g,wood,.048,.008,.300,0,0,-.117);
  gpBox(g,plastic,.036,.025,.128,0,-.004,.091);
  gpBox(g,plastic,.056,.021,.013,0,0,.034);
  for(let i=0;i<=30;i++){
    const width=i%5===0?.022:i%2===0?.014:.009;
    gpBox(g,ink,width,.001,.0014,-.023+width/2,.0046,-.262+i*.0096);
  }
  for(let i=0;i<3;i++){
    const tick=weaponMachineDisplay(g,.052,.023,.005,.0051,-.208+i*.081,'#30251b',false);
    tick.mesh.rotation.set(-Math.PI/2,0,-Math.PI/2);tick.draw([['10','20','30'][i]]);
  }
  const report=weaponMachineDisplay(g,.204,.070,0,.084,-.13,'#ffd593');
  report.mesh.name='ruler-skill-issue';report.mesh.userData.eqFx=true;report.mesh.visible=false;
  report.draw(['SKILL ISSUE: 0 CM']);
  g._itemInspectKind='noveltyShow';
  let clicked=false;
  g._itemInspectFrame=t=>{
    report.mesh.visible=t>.48&&t<.86;
    if(report.mesh.visible){report.mesh.quaternion.copy(g.quaternion).invert();if(!clicked){clicked=true;playEquipSound('beep');}}
  };
  g._itemInspectEnd=()=>{clicked=false;report.mesh.visible=false;};
  g.position.set(.10,-.12,-.20);return g;
}

function buildBonkStick() {
  const g=new THREE.Group(),red=_skM(0xe96d2d,22),yellow=_skM(0xffd849,24),blue=_skM(0x315785,38);
  gpCyl(g,blue,.017,.017,.279,10,0,0,.017);
  gpCyl(g,blue,.030,.024,.071,10,0,0,-.138);
  gpBox(g,red,.163,.066,.078,0,0,-.178);
  for(const side of [-1,1]){
    gpCyl(g,yellow,.040,.044,.038,10,side*.089,0,-.178,0,Math.PI/2);
    gpCyl(g,red,.036,.036,.006,10,side*.112,0,-.178,0,Math.PI/2);
  }
  const text=weaponMachineDisplay(g,.134,.043,0,.034,-.177,'#fff2c6',false);
  text.mesh.rotation.x=-Math.PI/2;text.draw(['BONK']);
  g._noveltySwing='squeak';g.position.set(.10,-.12,-.20);return g;
}

function buildBloodstormTether(parent) {
  const segments = 16, sides = 5, tau = Math.PI * 2;
  const tether = new THREE.Group(); tether.name = 'bloodstorm-tether'; tether.userData.eqFx = true; parent.add(tether);
  const rings = Array.from({ length: sides }, (_, j) => [Math.cos(j * tau / sides), Math.sin(j * tau / sides)]);
  const faces = [];
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides;
    faces.push(a, b, a + sides, b, b + sides, a + sides);
  }
  const makeStrand = (name, color, radius, front, order) => {
    const geometry = new THREE.BufferGeometry();
    const positions = new THREE.BufferAttribute(new Float32Array((segments + 1) * sides * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', positions); geometry.setIndex(faces);
    const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.name = name; m.userData.eqFx = true; m.frustumCulled = false; m.renderOrder = order; tether.add(m);
    return { positions, radius, front };
  };
  const strands = [makeStrand('bloodstorm-black-core', 0x080409, .0062, 0, 1),
    makeStrand('bloodstorm-crimson-edge', 0xff294c, .00225, .0059, 2)];
  const direction = new THREE.Vector3(), across = new THREE.Vector3(), normal = new THREE.Vector3(), point = new THREE.Vector3();
  const toward = new THREE.Vector3(0, 0, 1);
  return (from, to, time) => {
    direction.subVectors(to, from);
    const amp = Math.min(.031, direction.length() * .065);
    direction.normalize(); across.crossVectors(direction, toward).normalize(); normal.crossVectors(across, direction).normalize();
    const beat = time * 11;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments, f = Math.sin(Math.PI * u);
      const zig = (i % 2 ? -1 : 1) * (.47 + .43 * Math.sin(i * 1.57 + beat));
      point.lerpVectors(from, to, u).addScaledVector(across, amp * f * zig);
      point.y -= f * .018;
      for (const { positions, radius, front } of strands) for (let j = 0; j < sides; j++) {
        const r = radius * (.45 + .55 * f), [a,b] = rings[j];
        positions.setXYZ(i * sides + j, point.x + (a * across.x + b * normal.x) * r,
          point.y + (a * across.y + b * normal.y) * r, point.z + (a * across.z + b * normal.z) * r + front);
      }
    }
    for (const { positions } of strands) positions.needsUpdate = true;
  };
}

function buildBloodstorm() {
  const g = new THREE.Group(), tau = Math.PI * 2;
  const steel = gpFinish(0x302c36,.32,.57,'steel'), edge = gpFinish(0xd7cdd5,.24,.48,'steel');
  const blood = new THREE.MeshStandardMaterial({ color: 0xa90926, emissive: 0xb40f28, emissiveIntensity: .50, roughness: .32, metalness: .18 });
  const profile = [[-.112,.052],[-.072,.098],[-.017,.111],[.045,.094],[.091,.058],[.112,.008],[.097,-.054],[.050,-.108],[-.003,-.124],
    [.028,-.067],[.045,-.020],[.030,.022],[.002,.048],[-.034,.060],[-.073,.043]];
  const rim = [...profile.slice(0, 9),[.065,-.072],[.087,-.024],[.089,.011],[.073,.044],[.041,.074],[-.013,.092],[-.060,.080]];
  const groove = [[-.068,.070],[-.025,.084],[.030,.078],[.070,.051],[.087,.011],[.073,-.042],[.040,-.077],
    [.064,-.030],[.077,.010],[.058,.039],[.026,.060],[-.021,.072]];
  const blades = [1, -1].map(side => {
    const blade = new THREE.Group(); blade.name = 'bloodstorm-blade-' + side; g.add(blade);
    const metal = new THREE.Group(); metal.rotation.y = side * Math.PI / 2; blade.add(metal);
    gpContouredPart(metal,steel,profile,.013,0,.005);
    for (const face of [-1, 1]) {
      gpPlate(metal,edge,rim,.0014,face*.0092);
      gpPlate(metal,blood,groove,.0012,face*.0104);
    }
    return blade;
  });
  const grips = [new THREE.Vector3(), new THREE.Vector3()];
  g._equipmentGrips = grips;
  const tether = buildBloodstormTether(g);
  let lead = 0, nextLead = 0;
  const windowed = (t, open, hold, release, end) => _eqSm((t-open)/(hold-open)) * (1-_eqSm((t-release)/(end-release)));
  const pose = (now, slash = 1, inspect = -1) => {
    const halfWidth = Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV() / 2)) * Math.min(1, camera.aspect);
    const depth = Math.max(.51, .284 / Math.max(.13, halfWidth));
    blades.forEach((blade, i) => {
      const side = i ? -1 : 1, first = i === lead;
      const start = first ? .035 : .24, finish = first ? .88 : 1;
      const cast = windowed(slash,start,first?.24:.48,first?.46:.59,finish);
      const show = i ? windowed(inspect,.49,.61,.82,.97) : windowed(inspect,.04,.16,.36,.49);
      const x = side * (.146 - .100 * show - .021 * cast) - .10;
      const y = -.018 + .083 * show, z = .20 - depth;
      grips[i].set(x,y-.012*cast,z+.036-.078*cast-.025*show);
      blade.position.set(x,y+.045+.037*cast,z-.69*cast-.046*show);
      const extraTurn = _eqSm((slash-start)/(finish-start));
      blade.rotation.set(-.14*cast+.22*show,side*(.075+.30*show+.20*cast),side*tau*((now % 1) + extraTurn) + i*.9);
      const hand = i ? g._hands?.front : g._hands?.rear;
      if (hand) {
        hand.position.copy(grips[i]);
        hand.rotation.set(.12-.28*cast+.12*show,side*.20*show,side*(.12-.26*show));
      }
    });
    tether(blades[0].position,blades[1].position,now);
  };
  g._onSwing = () => { lead = nextLead; nextLead = 1 - nextLead; };
  g._meleeSwingFrame = t => pose(performance.now() / 1000, scytheDash ? 1 : t);
  g._itemInspectKind = 'bloodstorm';
  g._itemInspectFrame = t => pose(performance.now() / 1000, 1, t);
  g._calm = g._itemInspectEnd = () => pose(performance.now() / 1000);
  g._tick = (dt, now, assembling) => {
    if (!assembling && (scytheDash || (itemInspect?.model !== g && meleeSwingT >= 1))) pose(now);
  };
  g.position.set(.10,-.12,-.20);
  pose(0);
  return g;
}

// A different object in your hand for a utility, the way a melee can be a toothbrush or a gun a fishing rod. Same
// throw, same blast, same uses; only what you are holding (and what it looks like in your hand) changes. They are
// free and kept per utility, like the melee models.
function buildPineappleGrenade() {
  const g = new THREE.Group();
  const gold = new THREE.MeshLambertMaterial({ color: 0xe3b522 });
  const rind = new THREE.MeshLambertMaterial({ color: 0x9a6a14 });
  const leaf = new THREE.MeshLambertMaterial({ color: 0x3f8f2c });
  const steel = new THREE.MeshPhongMaterial({ color: 0x8a9096, shininess: 60 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 12), gold);
  body.scale.set(1, 1.28, 1); g.add(body);
  for (let ring = 0; ring < 4; ring++) {                       // the diamonds of the rind: studs in staggered rings
    const y = -0.045 + ring * 0.03, k = y / (0.046 * 1.28), r = 0.046 * Math.sqrt(Math.max(0, 1 - k * k));
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + (ring % 2) * 0.39;
      const stud = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.013, 0.013), rind);
      stud.position.set(Math.cos(a) * r, y, Math.sin(a) * r); stud.rotation.set(0.6, a, 0.6); g.add(stud);
    }
  }
  for (let i = 0; i < 6; i++) {                                // the crown
    const a = i / 6 * Math.PI * 2, lf = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.07, 4), leaf);
    lf.position.set(Math.cos(a) * 0.014, 0.09, Math.sin(a) * 0.014); lf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); g.add(lf);
  }
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.075, 0.016), steel); lever.position.set(0.05, 0.015, 0); g.add(lever);
  const pin = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0022, 6, 12), steel); pin.position.set(0.03, 0.062, 0); g.add(pin);
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildDiscoBall() {
  const g = new THREE.Group();
  const mirror = new THREE.MeshPhongMaterial({ color: 0xdfe7f0, shininess: 140, specular: 0xffffff, flatShading: true });
  g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.052, 1), mirror));
  const cols = [0xff4fd8, 0x4fe8ff, 0xffe14f, 0x7dff6a];
  for (let i = 0; i < 12; i++) {                               // a few facets catching coloured light
    const u = (i * 0.618034) % 1, v = (i * 0.3819) % 1;
    const th = u * Math.PI * 2, ph = Math.acos(1 - 2 * v), r = 0.0525;
    const chip = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.013, 0.004), new THREE.MeshBasicMaterial({ color: cols[i % cols.length] }));
    chip.position.set(Math.sin(ph) * Math.cos(th) * r, Math.cos(ph) * r, Math.sin(ph) * Math.sin(th) * r);
    chip.lookAt(chip.position.clone().multiplyScalar(2)); g.add(chip);
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.012, 10), new THREE.MeshLambertMaterial({ color: 0x2a2a2e })); cap.position.y = 0.056; g.add(cap);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0022, 6, 12), new THREE.MeshPhongMaterial({ color: 0xb8bec6, shininess: 80 })); ring.position.y = 0.072; g.add(ring);
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildTeaKettle() {
  const g = new THREE.Group();
  const steel = new THREE.MeshPhongMaterial({ color: 0xb9c2cc, shininess: 90, specular: 0xffffff });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2a2a2e });
  const steam = new THREE.MeshBasicMaterial({ color: 0xf0f0f0, transparent: true, opacity: 0.55, depthWrite: false });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.052, 0.07, 16), steel));
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.038, 0.012, 16), steel); lid.position.y = 0.041; g.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), dark); knob.position.y = 0.054; g.add(knob);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.013, 0.06, 8), steel);
  spout.position.set(0, 0.018, -0.058); spout.rotation.x = -(Math.PI / 2 - 0.65); g.add(spout);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.005, 6, 16, Math.PI), dark);
  handle.position.set(0, 0.034, 0); handle.rotation.y = Math.PI / 2; g.add(handle);
  [[0, 0.060, -0.095, 0.011], [0.004, 0.080, -0.100, 0.014], [-0.003, 0.103, -0.104, 0.017]].forEach(([x, y, z, r]) => {
    const w = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), steam); w.position.set(x, y, z); g.add(w);
  });
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildJuiceBox() {
  const g = new THREE.Group();
  const orange = new THREE.MeshLambertMaterial({ color: 0xff9a1f });
  const white = new THREE.MeshLambertMaterial({ color: 0xfdfdfd });
  const green = new THREE.MeshLambertMaterial({ color: 0x3fb04a });
  const straw = new THREE.MeshLambertMaterial({ color: 0xff4a4a });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, 0.032), orange));
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.0508, 0.022, 0.0328), white); band.position.y = -0.004; g.add(band);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.0332), green); leaf.position.set(0, -0.004, 0); leaf.rotation.z = 0.78; g.add(leaf);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.004, 0.01), orange); fin.position.y = 0.0395; g.add(fin);
  const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.05, 6), straw); s1.position.set(0.012, 0.062, 0); s1.rotation.z = -0.15; g.add(s1);
  const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.022, 6), straw); s2.position.set(0.02, 0.088, 0); s2.rotation.z = Math.PI / 2 - 0.3; g.add(s2);
  g.rotation.set(0.25, -0.3, 0.1);
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildEightBall() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 14), new THREE.MeshPhongMaterial({ color: 0x08080c, shininess: 130, specular: 0xffffff })));
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(32, 32, 31, 0, 6.3); x.fill();
  x.fillStyle = '#000000'; x.font = 'bold 44px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('8', 32, 35);
  const tex = new THREE.CanvasTexture(c);
  const patch = new THREE.Mesh(new THREE.CircleGeometry(0.021, 22), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  patch.position.z = 0.0492;                                   // facing you: it is the side you are looking at
  g.add(patch);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.066, 14, 10), new THREE.MeshBasicMaterial({ color: 0xb98cff, transparent: true, opacity: 0.22, depthWrite: false }));
  g.add(halo);
  const win = new THREE.Mesh(new THREE.CircleGeometry(0.0105, 6), new THREE.MeshBasicMaterial({ color: 0x1a2a8a })); win.position.set(0, -0.012, 0.0494); g.add(win);
  const tri = new THREE.Mesh(new THREE.CircleGeometry(0.0074, 3), new THREE.MeshBasicMaterial({ color: 0xaab8ff })); tri.position.set(0, -0.0125, 0.0497); tri.rotation.z = Math.PI / 2; g.add(tri);   // the die floating in its window
  const orbit = new THREE.Group(); g.add(orbit);
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 6, 5), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xd8b8ff : 0x8affff })); const a = i / 5 * Math.PI * 2; m.position.set(Math.cos(a) * 0.060, Math.sin(a) * 0.020, Math.sin(a) * 0.060); orbit.add(m); }
  g._tick = (dt, now) => { const t = now / 1000; orbit.rotation.y += dt * 1.4; orbit.rotation.z = 0.5; halo.material.opacity = 0.18 + 0.1 * Math.sin(t * 3); tri.rotation.z = Math.PI / 2 + Math.sin(t * 2) * 0.35; };
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildWhoopeeCushion() {
  const g = new THREE.Group();
  const pink = new THREE.MeshLambertMaterial({ color: 0xff7aa8 });
  const dark = new THREE.MeshLambertMaterial({ color: 0xd04a7a });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 10), pink); body.scale.set(1.3, 0.32, 1.0); g.add(body);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.0055, 6, 24), dark); rim.rotation.x = Math.PI / 2; rim.scale.set(1.28, 1.0, 0.98); g.add(rim);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.012, 0.034, 8), dark); nozzle.position.set(0.085, 0, 0); nozzle.rotation.z = Math.PI / 2; g.add(nozzle);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 6), pink); cap.position.set(0.104, 0, 0); g.add(cap);
  g.rotation.set(0.5, 0.2, 0);
  g.position.set(0.10, -0.12, -0.20); return g;
}

function hammerSickleSwitch(m) {
  const h = m._hs;
  if (!h || h.insp) return;
  h.form = 1 - h.form; h.t = 0; h.clanged = false;
}


// ── The tables ──────────────────────────────────────────────────────────────
const OLD_GUNS = [
  { id:'sg8_twin_paradox', weapon:'sg8', name:'Twin Paradox', rarity:'legendary', raw:true, stockHandling:true, noMagic:true, stockSight:true,
    sw:['#34354a','#ff56ae'], build:() => buildImpossibleSkin('twinParadox'),
    blurb:'Two floating crescents clamp around the empty firing channel, then recoil apart and orbit during inspect.' },
  { id:'crossbow_axiom', weapon:'crossbow', name:'Axiom', rarity:'legendary', raw:true, stockHandling:true, noMagic:true, stockSight:true,
    sw:['#222c3d','#51ffe1'], build:() => buildImpossibleSkin('axiom'),
    blurb:'Three floating rings converge to release the bolt. During inspect they briefly form the great circles of a sphere.' },
  { id:'srx_dead_frequency', weapon:'srx', name:'Dead Frequency', rarity:'mythic', raw:true, stockHandling:true, noMagic:true,
    sw:['#15181f','#536978','#d8d9de'], build:() => buildImpossibleSkin('frequency'),
    blurb:'The barrel drops out in pieces of television static. Fire for a black-and-white silhouette, inspect for a scrambled signal.' },
  { id:'hand_cannon_hourglass', weapon:'hand_cannon', name:'The Hourglass', rarity:'mythic', raw:true, stockHandling:true, noMagic:true,
    sw:['#292138','#264d5a','#ffdc83'], build:() => buildImpossibleSkin('hourglass'),
    blurb:'Gold sand flows upward between curved rails. It freezes on each shot, flips on reload, and spins into a galaxy on inspect.' },
  { id:'ak20_paper_kingdom', weapon:'ak20', name:'Paper Kingdom', rarity:'legendary', raw:true, stockHandling:true, noMagic:true,
    sw:['#f3e2b8','#9b3d46','#b98b58'], build:() => buildImpossibleSkin('kingdom'),
    blurb:'Parchment barrel and floating battlements. Fire to scatter the paper, or inspect to unfold a four-tower castle.' },
  { id:'rpg_false_sun', weapon:'rpg', name:'False Sun', rarity:'mythic', raw:true, stockHandling:true, noMagic:true,
    sw:['#f5e9ce','#27283a','#d9a74a'], build:() => buildImpossibleSkin('falseSun'),
    blurb:'An eclipse mounted on an engraved ceramic launcher. Fire to reveal the sun, reload to cover it, and inspect to set both bodies in orbit.' },
  {id:'flamethrower_dragons_maw',weapon:'flamethrower',name:"Dragon's Maw",rarity:'legendary',raw:true,stockHandling:true,
    sw:['#423b43','#a9744c'],build:arsenalRemodels.dragonsMaw,blurb:'Open mechanical jaws, overlapping scales, and a segmented fuel tank.'},
  {id:'crossbow_permafrost',weapon:'crossbow',name:'Permafrost',rarity:'legendary',raw:true,stockHandling:true,
    sw:['#40576c','#78cae8'],build:arsenalRemodels.permafrost,blurb:'Faceted ice limbs around a recessed mechanical bolt rail.'},
  {id:'m1_garand_thunderclap',weapon:'lever',name:'Thunderclap',rarity:'epic',raw:true,stockHandling:true,
    sw:['#616a75','#389cde'],build:arsenalRemodels.thunderclap,blurb:'An industrial chassis with blue conduits recessed behind the vents.'},
  {id:'amr_event_horizon',weapon:'amr',name:'Event Horizon',rarity:'mythic',raw:true,stockHandling:true,
    sw:['#4d485d','#925eca'],build:arsenalRemodels.eventHorizon,blurb:'An open-core receiver, angular stock and octagonal barrel rings.'},
  {id:'minigun_iron_behemoth',weapon:'minigun',name:'Iron Behemoth',rarity:'legendary',raw:true,stockHandling:true,
    sw:['#59605d','#987751'],build:arsenalRemodels.ironBehemoth,blurb:'Six spinning barrels inside a vented shroud with exposed drive housings.'},
  { id:'ak20_crimson_eclipse', weapon:'ak20', name:'Crimson Eclipse', rarity:'legendary', finishOnly:true, noMagic:true,
    sw:['#232227','#ff4830'], build:paint => buildEclipseFinish('ak20', paint),
    blurb:'Blackened steel with ember-red fractures and a fire dragon across the receiver.' },
  { id:'srx_frostfall_sovereign', weapon:'srx', name:'Frostfall Sovereign', rarity:'legendary', finishOnly:true, noMagic:true,
    sw:['#c2d5df','#4dbaf3'], build:paint => buildEclipseFinish('srx', paint),
    blurb:'Ice-silver steel, blue inlays and a luminous wolf crest.' },
  {id:'rpg_cardboard_calamity',weapon:'rpg',name:'Cardboard Calamity',rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#c69e66','#77736e'],build:()=>buildNoveltyGun('cardboard'),blurb:'Corrugated cardboard, packing tape, and a toilet-paper-roll sight.'},
  {id:'minigun_budget_cuts',weapon:'minigun',name:'Budget Cuts',rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#f9cf35','#5890a2'],build:()=>buildNoveltyGun('pencils'),blurb:'Six pencils taped to a desk fan. Try not to void the warranty.'},
  {id:'revolver_banana_split',weapon:'revolver',name:'Banana Split',rarity:'good',raw:true,noMech:true,
    sw:['#f9cf35','#ffefb7'],build:()=>buildNoveltyGun('banana'),blurb:'The peel opens up for a fresh load.'},
  {id:'ak20_missing_texture',weapon:'ak20',name:'404 Texture Not Found',rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#ff00d9','#17121a'],build:buildMissingTextureAK,blurb:'The rifle loaded. The textures did not.'},
  {id:'throwing_knives_moms_slipper',weapon:'throwing_knives',name:"Mom's Slipper",rarity:'good',raw:true,noMech:true,
    sw:['#e370a5','#4d243a'],build:buildMomsSlipper,blurb:'Three slippers. Same damage. You know what you did.'},
  {id:'hand_cannon_certified_brick',weapon:'hand_cannon',name:'Certified Brick',rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#a64b35','#783c31'],build:()=>buildNoveltyGun('brick'),blurb:'Fired clay, a bolted-on grip, and a barrel that somehow works.'},
  // 🧸 The Toy Box (Gen 3)
  {id:'ak20_brick_blaster',weapon:'ak20',name:'Brick Blaster',rarity:'basic',raw:true,noMech:true,noMagic:true,
    sw:['#d62b2b','#1f63c9','#f6c71d'],build:buildBrickBlaster,look:{projectile:'toy_brick',bulletColor:0xf6c71d},blurb:'Snapped together from toy bricks, and it shoots them too.'},
  {id:'sg8_double_trouble',weapon:'sg8',name:'Double Trouble',rarity:'basic',raw:true,noMech:true,noMagic:true,
    sw:['#3b3f46','#d3a33a'],build:buildDoubleTrouble,blurb:'Two barrels, each far too big. Brass mouths, twin hammers.'},
  {id:'p90_dragonling',weapon:'p90',name:'Dragonling',rarity:'legendary',raw:true,noMech:true,noMagic:true,
    sw:['#3f9e4a','#ff7a1a'],build:buildDragonling,look:{projectile:'fireball',bulletColor:0xff8a1a},blurb:'A very small dragon you hold by the belly. It flaps, and it spits fire.'},
  {id:'crossbow_ballista',weapon:'crossbow',name:'Ballista',rarity:'basic',raw:true,noMech:true,noMagic:true,
    sw:['#8a5a2c','#3a3d42'],build:buildBallista,blurb:'A castle siege engine, shrunk to carrying size. Rope torsion, winch and all.'},
  {id:'minigun_carnival',weapon:'minigun',name:'Carnival',rarity:'legendary',raw:true,noMech:true,noMagic:true,
    sw:['#c9202c','#fff1bb'],build:buildCarnivalGun,look:{projectile:'popcorn',bulletColor:0xfff1bb},blurb:'A popcorn cart with a spinning drum of chutes. Fresh popped, very fast.'},
  {id:'akimbo_finger_guns',weapon:'akimbo',name:'Finger Guns',rarity:'legendary',raw:true,noMech:true,noMagic:true,
    sw:['#fdfdf8','#e33a34'],build:buildToonHandPair,blurb:'Two enormous cartoon gloves. Pew pew.'},
  {id:'revolver_roulette',weapon:'revolver',name:'Roulette',rarity:'basic',raw:true,noMech:true,noMagic:true,
    sw:['#c1202c','#e2b040'],build:buildRouletteRevolver,blurb:'The cylinder is a roulette wheel and it spins every time you fire.'},
  {id:'flamethrower_extinguisher',weapon:'flamethrower',name:'Fire Extinguisher',rarity:'basic',raw:true,noMech:true,noMagic:true,
    sw:['#d1241f','#17181c'],build:buildExtinguisherThrower,blurb:'Read the label carefully. Do not use on fires.'},
  {id:'ak20_carrot47',weapon:'ak20',name:'Carrot-47',rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#f27c25','#418d41'],build:()=>buildNoveltyGun('carrot'),blurb:'Duct-taped magazine and leaf sights. Inspect for a snack.'},
  {id:'srx_french_warfare',weapon:'srx',name:'French Warfare',rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#bf742e','#f7ca7a'],build:()=>buildNoveltyGun('baguette'),blurb:'Scope on a baguette. Inspect to fly the tricolour.'},
  {id:'flamethrower_moms_hair_dryer',weapon:'flamethrower',name:"Mom's Hair Dryer",rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#f0e4d2','#2f8a92'],build:()=>buildNoveltyGun('dryer'),blurb:'Usually hot. The COOL setting produces exactly one pathetic puff.'},
  {id:'railgun_aa_battery',weapon:'railgun',name:'AA Battery',rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#b57442','#232329'],build:()=>buildNoveltyGun('battery'),blurb:'Two AAs and two strips of tape. Batteries included.'},
  {id:'crossbow_office_supplies',weapon:'crossbow',name:'Office Supplies',rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#ae4137','#dbb975'],build:()=>buildNoveltyGun('stapler'),blurb:'A desktop stapler with stretched rubber bands and a strip of staples.'},
  {id:'rpg_plunger_launcher',weapon:'rpg',name:'Plunger Launcher',rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#9b271e','#b58b51'],build:()=>buildNoveltyGun('plunger'),blurb:'A rubber cup, a wooden shaft, and an optic nobody asked for.'},
  {id:'revolver_finger_guns',weapon:'revolver',name:'Finger Guns',rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#edb885','#232329'],build:()=>buildNoveltyGun('finger'),blurb:'A plastic pointing hand. The index finger is the muzzle.'},
  {id:'boombow_coat_hanger',weapon:'boombow',name:'Coat Hanger',rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#9fa7a9','#e7d4ac'],build:()=>buildNoveltyGun('hanger'),blurb:'Bent wire and a shoelace. Dry-clean only.'},
  {id:'amr_long_boi',weapon:'amr',name:'Long Boi',rarity:'good',raw:true,noMech:true,noMagic:true,
    sw:['#f9cf35','#ae4137'],build:()=>buildNoveltyGun('pencil'),blurb:'An absurdly long No. 2 pencil.'},
  {id:'ak20_stealth_ghostline',weapon:'ak20',name:'Stealth Ghostline',series:'stealth',rarity:'rare',sw:['#202a2f','#aab8b9'],build:()=>PVE_STEALTH.build('ak20'),blurb:'Blackened steel, polished pins, a working action and wall-stopped laser sight.'},
  {id:'shorty_pizza',weapon:'sawed_off',name:'Pizza Shorty',rarity:'good',sw:['#f1d372','#a32e25'],build:()=>buildSnackSkin('pizza'),blurb:'Pepperoni armor, a toasted crust and the original Shorty action. Pizza Party bundle.'},
  {id:'machine_pistol_soda',weapon:'machine_pistol',name:'Soda Pop',rarity:'good',sw:['#24a798','#d9e5df'],build:()=>buildSnackSkin('soda'),blurb:'An aluminum soda-can receiver with a pull tab. Soda Rush bundle.'},
  {id:'sg8_waffle',weapon:'sg8',name:'Waffle Iron',rarity:'good',sw:['#d99a48','#ffdf76'],build:()=>buildSnackSkin('waffle'),blurb:'Toasted waffle panels, syrup and a pat of butter. Breakfast Club bundle.'},
  { id: 'aug', weapon: 'ak20', name: 'AUG', rarity: 'rare',
    sw: ['#4c5339', '#6c7a46'], build: buildAUG,
    blurb: 'Bullpup. A banana magazine curving forward behind the trigger, and a real scope with glass at both ends in the carry handle.' },
  { id: 'ak20_twin_barrel', weapon: 'ak20', name: 'Twin Barrel AK', rarity: 'basic',
    sw: ['#3c3540', '#ffcc66'], build: buildTwinAR,
    blurb: 'Two barrels where there was one. Fires the same rounds.' },
  { id: 'ak20_swarm_rifle', weapon: 'ak20', name: 'Swarm AK', rarity: 'basic',
    sw: ['#2b193c', '#ff55ff'], build: buildSwarmRifle,
    blurb: 'The tracking rifle\'s shell on the AK\'s insides.' },
  { id: 'ak20_nerf_elite', weapon: 'ak20', name: 'Nerf Elite', rarity: 'good',
    sw: ['#f07a1c', '#2f6fd8'], build: buildNerfElite,
    blurb: 'Foam darts in a clear drum. The orange tip is the legal part.' },
  { id: 'ak20_field_radio', weapon: 'ak20', name: 'Field Radio', rarity: 'rare',
    sw: ['#5a6238', '#ffb02a'], build: buildFieldRadio,
    blurb: 'The one from the roof of the tower. You called, and somebody answered.' },
  { id: 'gl_water_balloon', weapon: 'grenade_launcher', name: 'Water Balloon Launcher', rarity: 'good',
    sw: ['#3a9ad8', '#ff5566'], build: buildWaterBalloonLauncher,
    blurb: 'Six balloons in a clear drum, fed by a garden hose.' },
  { id: 'pistol_spy', weapon: 'pistol', name: 'Spy Pistol', rarity: 'good',
    sw: ['#14161a', '#8a7256'], build: buildSpyPistol,
    blurb: 'Slim slide, oversized can, walnut grip. The quiet one.' },
  { id: 'pistol_fart_gun', weapon: 'pistol', name: 'Fart Gun', rarity: 'basic',
    sw: ['#39c24a', '#cfd6dc'], build: buildFartGun, look: { projectile: 'fart_cloud', bulletColor: 0x9ad84a },
    blurb: 'A pressurised gadget: a tank of green gas with bubbles in it, a gauge that cannot make up its mind, a bellows for a pump. The pistol, regrettably, has gas operation now.' },
  { id: 'sg8_leaf_blower', weapon: 'sg8', name: 'Leaf Blower', rarity: 'good',
    sw: ['#e8631c', '#24262a'], build: buildLeafBlower,
    blurb: 'Corrugated tube, pull cord, a warning sticker nobody reads.' },
  { id: 'sg8_singularity', weapon: 'sg8', name: 'Singularity Shotgun', rarity: 'rare',
    sw: ['#050507', '#ffffff'], build: buildSingularityShotgun, look: { projectile: 'void', bulletColor: 0xffffff },
    blurb: 'The pump shotgun collapses into a tiny black hole at the muzzle.' },
  { id: 'burst_staple_gun', weapon: 'burst', name: 'Staple Gun', rarity: 'good',
    sw: ['#1f5f8a', '#bfa03a'], build: buildStapleGun,
    blurb: 'Heavy duty. You can see the staples through the slot.' },
  { id: 'minigun_salad_spinner', weapon: 'minigun', name: 'Salad Spinner', rarity: 'good',
    sw: ['#f0f2f2', '#5aa832'], build: buildSaladSpinner,
    blurb: 'Six tubes of lettuce. It spins up exactly like the real one.' },
  { id: 'revolver_cap_gun', weapon: 'revolver', name: 'Cap Gun', rarity: 'good',
    sw: ['#d8222a', '#d8a820'], build: buildCapGun,
    blurb: 'Red plastic, gold scroll, a roll of caps in the cylinder.' },
  { id: 'mp40_hair_dryer', weapon: 'mp40', name: 'Hair Dryer', rarity: 'good',
    sw: ['#f0e4d2', '#2f8a92'], build: buildHairDryer,
    blurb: 'Two settings and a glowing element. The cable is coiled.' },
  { id: 'air_rifle_bike_pump', weapon: 'air_rifle', name: 'Bicycle Pump', rarity: 'good',
    sw: ['#9aa2ac', '#c02a22'], build: buildBicyclePump,
    blurb: 'Track pump with a foot plate, pressure gauge and a hose.' },
  { id: 'arc_rifle_jumper_cables', weapon: 'arc_rifle', name: 'Jumper Cables', rarity: 'good',
    sw: ['#1c2a34', '#b87333'], build: buildJumperCables,
    blurb: 'Car battery underneath, copper clamps arcing at the jaws.' },
  { id: 'vector_label_maker', weapon: 'vector', name: 'Label Maker', rarity: 'good',
    sw: ['#2a5ab8', '#faf8f0'], build: buildLabelMaker,
    blurb: 'Tiny keyboard, tiny screen, a strip that says YOU.' },
  { id: 'vector_bubble_blaster', weapon: 'vector', name: 'Bubble Blaster', rarity: 'good',
    sw: ['#3aa8e8', '#ff7ab8'], build: buildBubbleBlaster, look: { projectile: 'bubble_shot', bulletColor: 0x9ffcff },
    blurb: 'Fast bubbles from a clear tank. Absolutely unserious.' },
  { id: 'srx_telescope', weapon: 'srx', name: 'Telescope', rarity: 'rare',
    sw: ['#f2f2ee', '#1c2a4a'], build: buildTelescope,
    blurb: 'Refractor with a finder scope. Magnification: yes.' },
  { id: 'nail_gun_hot_glue', weapon: 'nail_gun', name: 'Hot Glue Gun', rarity: 'good',
    sw: ['#2c6ad0', '#ff7a22'], build: buildHotGlueGun,
    blurb: 'Glowing nozzle, glue stick in the back, a string that follows it everywhere.' },
  { id: 'rpd_sewing_machine', weapon: 'rpd', name: 'Sewing Machine', rarity: 'rare',
    sw: ['#9ad8c0', '#d8304a'], build: buildSewingMachine,
    blurb: 'Belt-fed, in the sense that there is fabric going through it.' },
  { id: 'deagle_banana', weapon: 'desert_eagle', name: 'Banana', rarity: 'good',
    sw: ['#f2d02a', '#4a3218'], build: buildBananaPistol,
    blurb: 'Two from the same bunch. The stem is the muzzle.' },
  { id: 'glock18_water_pistol', weapon: 'glock18', name: 'Water Pistol', rarity: 'good',
    sw: ['#5ad83a', '#ff8a1a'], build: buildWaterPistol,
    blurb: 'You can see the water sloshing in the tank.' },
  { id: 'm1911_hair_brush', weapon: 'm1911', name: 'Hairbrush', rarity: 'good',
    sw: ['#9a6a3a', '#1c1e24'], build: buildHairBrush,
    blurb: 'Paddle brush. Detangles. Also other things.' },
  { id: 'mg42_accordion', weapon: 'mg42', name: 'Accordion', rarity: 'rare',
    sw: ['#b01c2a', '#f4eee0'], build: buildAccordion,
    blurb: 'Twelve hundred notes a minute. None of them in tune.' },
  { id: 'rpg_carrot', weapon: 'rpg', name: 'Carrot Launcher', rarity: 'good',
    sw: ['#2f8a3a', '#f07a1a'], build: buildCarrotLauncher,
    blurb: 'Garden-hose tube, one giant carrot, leaves still on.' },
  { id: 'rpg_bazooka', weapon: 'rpg', name: 'Bazooka', rarity: 'basic',
    sw: ['#4c5730', '#515860', '#593823'], build: buildBazooka,
    blurb: 'The original olive Bazooka tube and blast shield. Uses RPG-7 rockets and Triple Warhead.' },
  { id: 'bazooka_tuba', weapon: 'rpg', name: 'Tuba', rarity: 'rare',
    sw: ['#d8aa3a', '#9a7420'], build: buildTuba,
    blurb: 'The bazooka was named after a comedian\'s horn. This is it going home.' },
  { id: 'barrett_pressure_washer', weapon: 'barrett', name: 'Pressure Washer', rarity: 'rare',
    sw: ['#f0c418', '#b8c0c8'], build: buildPressureWasher,
    blurb: 'Long steel lance, red zero-degree tip. Strips paint. And armour.' },
  { id: 'sawed_off_salt_pepper', weapon: 'sawed_off', name: 'Salt & Pepper', rarity: 'good',
    sw: ['#fafafa', '#2a2622'], build: buildSaltAndPepper,
    blurb: 'Two grinders taped to a cutting board. Season to taste.' },
  { id: 'crossbow_ruler_band', weapon: 'crossbow', name: 'Rubber Band Ruler', rarity: 'lame',
    sw: ['#e0c48e', '#d84a4a'], build: buildRulerBandGun,
    blurb: 'Thirty centimetres, one clothes peg, confiscated twice.' },
  { id: 'mauser_broom', weapon: 'mauser', name: 'Broom', rarity: 'good',
    sw: ['#c89a5a', '#d8342a'], build: buildBroomRifle,
    blurb: 'Shouldered like a rifle. Sweeps the objective.' },
  { id: 'flare_party_popper', weapon: 'flare', name: 'Party Popper', rarity: 'good',
    sw: ['#e8c040', '#e84a9a'], build: buildPartyPopper,
    blurb: 'Striped cone, streamers, a string to pull. Surprise.' },
  { id: 'taser_hand_mixer', weapon: 'taser', name: 'Hand Mixer', rarity: 'good',
    sw: ['#f4f4f0', '#8ad8c8'], build: buildHandMixer,
    blurb: 'Two beaters, three speeds, whisks to stiff peaks.' },
  { id: 'hkmp7_power_drill', weapon: 'hkmp7', name: 'Cordless Drill', rarity: 'good',
    sw: ['#1a8a8a', '#d8302a'], build: buildPowerDrill,
    blurb: 'Battery pack for a magazine, a bit for a barrel. Forward, not reverse.' },
  { id: 'five_seven_soap', weapon: 'five_seven', name: 'Soap Dispenser', rarity: 'good',
    sw: ['#e860a8', '#f6f6f2'], build: buildSoapDispenser,
    blurb: 'Pump bottle, pink soap, a bubble stuck to the spout.' },
  { id: 'garand_hockey_stick', weapon: 'lever', name: 'Hockey Stick', rarity: 'good',
    sw: ['#d8b070', '#1c1e24'], build: buildHockeyStick,
    blurb: 'Taped blade, puck balanced on it. The ping is a slapshot.' },
  { id: 'potato_cannon_crisp_tube', weapon: 'potato_cannon', name: 'Crisp Tube', rarity: 'good',
    sw: ['#d8242a', '#f0c050'], build: buildCrispTube,
    blurb: 'It was already launching potatoes. Once you pop.' },
  { id: 'foam_cannon_extinguisher', weapon: 'foam_cannon', name: 'Fire Extinguisher', rarity: 'good',
    sw: ['#d01c1c', '#c8a040'], build: buildFireExtinguisher,
    blurb: 'It already sprayed foam. Now it has a gauge and a lever.' },
  { id: 'paintball_gumball', weapon: 'paintball', name: 'Gumball Machine', rarity: 'rare',
    sw: ['#d02a2a', '#44cc66'], build: buildGumballMachine,
    blurb: 'The globe is the hopper. Insert coin. Receive welt.' },
  { id: 'harpoon_selfie_stick', weapon: 'harpoon_gun', name: 'Selfie Stick', rarity: 'good',
    sw: ['#1c1e22', '#e8e0f0'], build: buildSelfieStick,
    blurb: 'Telescoping pole, phone on the end. Say cheese.' },
  { id: 'flamethrower_bbq_lighter', weapon: 'flamethrower', name: 'BBQ Lighter', rarity: 'good',
    sw: ['#f07a1a', '#c0c8d0'], build: buildBBQLighter,
    blurb: 'Long-neck lighter, child lock off, a small flame at the tip.' },
  { id: 'hand_cannon_megaphone', weapon: 'hand_cannon', name: 'Megaphone', rarity: 'good',
    sw: ['#f4f4f0', '#d8302a'], build: buildMegaphone,
    blurb: 'White horn, red siren button. Every shot is an announcement.' },
  { id: 'boomstick_binoculars', weapon: 'boomstick', name: 'Binoculars', rarity: 'good',
    sw: ['#3a4a2a', '#4a2a8a'], build: buildBinoculars,
    blurb: 'Two barrels were already the design. Focus wheel on the bridge.' },
  { id: 'dart_gun_milkshake', weapon: 'dart_gun', name: 'Milkshake Straw', rarity: 'good',
    sw: ['#f07ab0', '#f8f4ec'], build: buildMilkshakeStraw,
    blurb: 'The oldest projectile weapon in any school. Cherry on top.' },
  { id: 'signal_pistol_bike_horn', weapon: 'signal_pistol', name: 'Bike Horn', rarity: 'lame',
    sw: ['#d8242a', '#d8aa3a'], build: buildBikeHorn,
    blurb: 'Squeeze bulb, coiled brass. Honk.' },
  { id: 'shorty_hair_clippers', weapon: 'sawed_off', name: 'Hair Clippers', rarity: 'good',
    sw: ['#2a2c34', '#c8a040'], build: buildHairClippers,
    blurb: 'Short, loud, close range. Number two on the guard.' },
  { id: 'machine_pistol_uzi', weapon: 'machine_pistol', name: 'Uzi', rarity: 'rare', noMech: true,
    sw: ['#2c3034', '#9aa4aa'], build: buildUziSkin,
    blurb: 'Stamped box receiver, a long stick magazine up the grip, the wire stock folded underneath. The cocking knob runs back on every shot.' },
  { id: 'machine_pistol_tape_gun', weapon: 'machine_pistol', name: 'Packing Tape Gun', rarity: 'good',
    sw: ['#d02a2a', '#c89a52'], build: buildTapeGun,
    blurb: 'It was always gun-shaped. That noise is the whole point.' },
  { id: 'railgun_oblivion', weapon: 'railgun', name: 'Oblivion', rarity: 'legendary', look: { hit: 'void', beam: 'void' },
    sw: ['#23262b', '#f2f6ff'], build: buildOblivionRail,
    blurb: 'A black rod ringed with hard white silver. The shot leaves a trail of pure black that hangs in the air; a hit closes on itself like a tiny hole, the damage numbers are white on black, and whoever it kills is drawn into a black hole and fades.' },
  { id: 'sawed_off_baguette', weapon: 'sawed_off', name: 'Double Baguette', rarity: 'good',
    sw: ['#d9a35a', '#c8342a'], build: buildBaguetteShotgun,
    blurb: 'Two baguettes and three rubber bands. Both barrels are the soft end.' },
  { id: 'freeze_gun_lava_lamp', weapon: 'freeze_gun', name: 'Lava Lamp', rarity: 'good',
    sw: ['#9a3aa8', '#ff6a2a'], build: buildLavaLamp,
    blurb: 'Purple fluid, wax that glows orange and a gold base. It was always on.' },
  { id: 'cycler_smartphone', weapon: 'cycler', name: 'Smartphone', rarity: 'good',
    sw: ['#2a2d34', '#9fd8ff'], build: buildSmartphone,
    blurb: 'A screen full of app icons and one red badge. The camera is the muzzle.' },
  { id: 'mk44_keytar', weapon: 'mk44', name: 'Keytar', rarity: 'rare',
    sw: ['#e8e8ec', '#ff3ac8'], build: buildKeytar,
    blurb: 'Suppressive fire, in C major.' },
  { id: 'amr_pool_net', weapon: 'amr', name: 'Pool Skimmer', rarity: 'good',
    sw: ['#c8d0d8', '#2a7ad8'], build: buildPoolNet,
    blurb: 'Extremely long reach. There is a leaf in it.' },
  {id:'amr_cerberus',weapon:'amr',name:'Project Cerberus',rarity:'legendary',raw:true,noMech:true,
    noMagic:true,sw:['#202329','#791e29','#697580'],build:buildCerberusAMR,
    blurb:'MK-IV prototype. Three recoil stages, an extending brace, and an onboard diagnostic cycle.'},
  { id: 'laser_pointer_flashlight', weapon: 'laser_pointer', name: 'Flashlight', rarity: 'good',
    sw: ['#2a2c30', '#fff6d0'], build: buildFlashlight,
    blurb: 'Heavy, knurled, already pointing light at people.' },
  { id: 'duelist_candlestick', weapon: 'duelist_pistol', name: 'Candlestick', rarity: 'rare',
    sw: ['#c8a040', '#f6f0e0'], build: buildCandlestick,
    blurb: 'Brass chamberstick, wax running down. Pistols at dawn, by candlelight.' },
  {id:'duelist_checkmate',weapon:'duelist_pistol',name:'Checkmate',rarity:'legendary',raw:true,noMech:true,
    sw:['#14171b','#efe3c7','#c89b52'],build:buildDuelistCheckmate,
    blurb:'Grandmaster Edition. One shot, one capture. Inspect to play the final move.'},
  { id: 'gau19_pipe_organ', weapon: 'gau19', name: 'Pipe Organ', rarity: 'rare',
    sw: ['#6a4424', '#d8dce4'], build: buildPipeOrgan,
    blurb: 'Three barrels, three pipes, and they spin up together.' },
  { id: 'm134_lawn_sprinkler', weapon: 'm134', name: 'Lawn Sprinkler', rarity: 'rare',
    sw: ['#2f8a3a', '#c8a040'], build: buildLawnSprinkler,
    blurb: 'Six nozzles on a head that spins exactly like the real one.' },
  { id: 'auto_revolver_rotary_phone', weapon: 'auto_revolver', name: 'Rotary Phone', rarity: 'rare',
    sw: ['#1c1a18', '#e8dcc0'], build: buildRotaryPhone,
    blurb: 'The dial IS the cylinder. It indexes one finger hole a shot.' },
  {id:'auto_revolver_machine',weapon:'auto_revolver',name:'Machine Revolver',rarity:'basic',
    sw:['#343c46','#86919a'],build:()=>buildMachineRevolver(6),
    blurb:'Vented shroud and folding brace from the original Machine Revolver. Uses Auto Revolver stats.'},
  { id: 'snub_revolver_egg_timer', weapon: 'snub_revolver', name: 'Egg Timer', rarity: 'good',
    sw: ['#e84a4a', '#f6f2e6'], build: buildEggTimer,
    blurb: 'Short, round, and it goes off. Five minutes a cylinder.' },
  { id: 'boombow_harp', weapon: 'boombow', name: 'Harp', rarity: 'rare',
    sw: ['#8a5a28', '#d8aa3a'], build: buildHarp,
    blurb: 'A bow is a frame under tension with a string across it. This one has thirty.' },
  { id: 'glassmaker_squeegee', weapon: 'glassmaker', name: 'Squeegee', rarity: 'good',
    sw: ['#2a7ad8', '#c8a040'], build: buildSqueegee,
    blurb: 'Rubber blade, brass channel, suds running off the end.' },
  { id: 'machine_revolver_projector', weapon: 'auto_revolver', name: 'Film Projector', rarity: 'rare',
    sw: ['#3a3e44', '#c8ced6'], build: buildFilmProjector,
    blurb: 'Twelve chambers, twelve spokes. One frame a shot.' },
  { id: 'painter_beam_roller', weapon: 'painter_beam', name: 'Paint Roller', rarity: 'good',
    sw: ['#3a8ad8', '#f0ece0'], build: buildPaintRoller,
    blurb: 'It already painted things. Sleeve loaded, emulsion dripping.' },
  { id: 'seismic_pogo_stick', weapon: 'seismic_hammer', name: 'Pogo Stick', rarity: 'rare',
    sw: ['#d8342a', '#f0c020'], build: buildPogoStick,
    blurb: 'Both of them work by slamming the ground.' },
  { id: 'traffic_stop_sign', weapon: 'traffic_controller', name: 'Stop Sign', rarity: 'good',
    sw: ['#c8202a', '#f6f6f2'], build: buildStopSign,
    blurb: 'Crossing guard issue. The little light actually flashes.' },
  { id: 'switchblade_pocket_knife', weapon: 'switchblade_gun', name: 'Pocket Multi-Tool', rarity: 'good',
    sw: ['#c8202a', '#d0d6de'], build: buildPocketKnife,
    blurb: 'Everything out at once. There was never a wrong time for the corkscrew.' },
  { id: 'frost_blaster_window_ac', weapon: 'frost_blaster', name: 'Window AC Unit', rarity: 'good',
    sw: ['#e8e4d8', '#8ad8ff'], build: buildWindowAC,
    blurb: 'Louvred front, frost on the fins, two knobs and a cord.' },
  { id: 'ak20_ak47_wood', weapon: 'ak20', name: 'AK-47', rarity: 'rare',
    sw: ['#6b4a2c', '#3a3f47'], build: buildAK47Wood,
    blurb: 'Milled steel, a birch grip and handguard, and the triangle frame stock.' },
  { id: 'burst_m4a1', weapon: 'burst', name: 'M4A1', rarity: 'rare',
    sw: ['#2b2f35', '#3a3f47'], build: buildM4A1,
    blurb: 'Quad rail, collapsible stock, birdcage flash hider. The platform everyone copies.' },
  { id: 'ak20_aks74u', weapon: 'ak20', name: 'AKS-74U', rarity: 'rare',
    sw: ['#2c3034', '#6a2f2c'], build: buildAKS74U,
    blurb: 'The Krinkov: a stub of a barrel with the bulb-shaped expander, a plum magazine, the triangle frame stock out the back.' },
  { id: 'm4a1_arena_hk416', weapon: 'm4a1_arena', name: 'HK416', rarity: 'rare',
    sw: ['#b39a6b', '#2c3034'], build: buildHK416,
    blurb: 'Round free-float handguard with a rail at every quarter, a steel magazine, a laser box and a holographic sight.' },
  { id: 'm1_garand_fal', weapon: 'lever', name: 'FN FAL', rarity: 'rare',
    sw: ['#6b4a2c', '#2c3034'], build: buildFAL,
    blurb: 'The right arm of the free world: slab receiver, aperture sight, vented walnut and a three-slot hider.' },
  { id: 'srx_m24', weapon: 'srx', name: 'M24 SWS', rarity: 'rare',
    sw: ['#4b5539', '#2c3034'], build: buildM24,
    blurb: 'Olive stock, round action, a bolt handle out to the right, a heavy barrel and a 10x scope.' },
  { id: 'flechette_bullpup', weapon: 'flechette', name: 'Bullpup Carbine', rarity: 'rare',
    sw: ['#b8a878', '#3a342a'], build: buildBullpupCarbine,
    blurb: 'Magazine behind the trigger. Same barrel, shorter rifle.' },
  { id: 'vector_mp5', weapon: 'vector', name: 'MP5', rarity: 'good',
    sw: ['#2a2d31', '#8d959d'], build: buildMP5,
    blurb: 'Roller-delayed blowback in a tube. Every movie SWAT team carries one.' },
  { id: 'rpd_m249', weapon: 'rpd', name: 'M249 SAW', rarity: 'rare',
    sw: ['#2b2f35', '#3a3f30'], build: buildM249,
    blurb: 'Bipod, carry handle, 200-round box slung underneath. Belt-fed in spirit.' },
  { id: 'lever_winchester94', weapon: 'lever', name: 'Winchester 94', rarity: 'rare',
    sw: ['#6b4a2c', '#454b53'], build: buildWinchester94,
    blurb: 'Full wood stock, tube magazine, the loop lever it is named for.' },
  { id: 'rpg_black_hole', weapon: 'rpg', name: 'Black Hole Cannon', rarity: 'legendary', look: { projectile: 'void', bulletColor: 0xffffff },
    sw: ['#040406', '#ffa24a'], build: buildBlackHoleCannon,
    blurb: 'A gloss-black tube with a black hole where the warhead goes: a lensing ring, a swirling accretion disk and dust spiralling in. Firing makes it flare. Reloading pulls a small star in from the dark and swallows it. The rocket is a black hole too.' },
  { id: 'srx_absolute_zero', weapon: 'srx', name: 'Absolute Zero', rarity: 'rare',
    sw: ['#7fc6ea', '#eaf8ff'], build: buildAbsoluteZero,
    blurb: 'Polished ice from stock to scope: a frosted barrel hung with icicles, crystals growing off the scope, and snowflakes drifting off it all the time. A shot or a reload shakes a flurry loose.' },
  { id: 'sg8_tectonic', weapon: 'sg8', name: 'Tectonic', rarity: 'rare',
    sw: ['#4d4640', '#d01808'], build: buildTectonic,
    blurb: 'A pump shotgun cut from dark rock with magma in the cracks. Every shot makes the seams glow hotter and they cool when you stop; run it hot and embers lift off it. Loose slabs of stone hang round the muzzle.' },
  { id: 'pistol_m9', weapon: 'pistol', name: 'M9 Beretta', rarity: 'good',
    sw: ['#3a3f47', '#8d959d'], build: buildM9Beretta,
    blurb: 'Open-top slide, barrel visible underneath. Standard issue for a reason.' },
  { id: 'sg8_remington870', weapon: 'sg8', name: 'Remington 870', rarity: 'rare',
    sw: ['#6b4a2c', '#454b53'], build: buildRemington870,
    blurb: 'Wood stock, pump forend, brass bead sight. Every cabin has one.' },
  { id: 'srx_dragunov', weapon: 'srx', name: 'Dragunov SVD', rarity: 'rare',
    sw: ['#6b4a2c', '#3a3f47'], build: buildDragunov,
    blurb: 'Skeleton stock cutout, PSO-1 scope offset to the side. Designated marksman.' },
  { id: 'revolver_python', weapon: 'revolver', name: 'Colt Python', rarity: 'rare',
    sw: ['#454b53', '#6b4a2c'], build: buildColtPython,
    blurb: 'Full-lug vented barrel, wood target grips, fluted six-shot cylinder.' },
  { id: 'grenade_launcher_mgl', weapon: 'grenade_launcher', name: 'Milkor MGL', rarity: 'rare',
    sw: ['#3a4028', '#8d959d'], build: buildMilkorMGL,
    blurb: 'Six 40mm chambers in a revolving drum. Spring-fed, quadrant-sighted.' },
  { id: 'flamethrower_m2', weapon: 'flamethrower', name: 'M2 Flamethrower', rarity: 'good',
    sw: ['#3a4028', '#1c1e1a'], build: buildM2Flamethrower,
    blurb: 'Fuel hose to the tanks, ignition wand, pilot light at the tip.' },
  { id: 'pistol_emoticon', weapon: 'pistol', name: 'Emoticon Pistol', rarity: 'good',
    sw: ['#f6f6f6', '#0d0d0d'], build: buildEmoticonPistol, look: { projectile: 'dash', bulletColor: 0xf6f6f6 },
    blurb: 'Two glyphs and a bar. Still fires "-".' },
  { id: 'srx_emoticon', weapon: 'srx', name: 'Emoticon Sniper', rarity: 'rare',
    sw: ['#f6f6f6', '#0d0d0d'], build: buildEmoticonSniper, look: { projectile: 'dash', bulletColor: 0xf6f6f6 },
    blurb: 'The long one, with a scope drawn on top of it.' },
  { id: 'sg8_emoticon', weapon: 'sg8', name: 'Emoticon Shotgun', rarity: 'good',
    sw: ['#f6f6f6', '#0d0d0d'], build: buildEmoticonShotgun, look: { projectile: 'dash', bulletColor: 0xf6f6f6 },
    blurb: 'Short, wide, and it says so. A spread of "-".' },
  { id: 'minigun_emoticon', weapon: 'minigun', name: 'Emoticon Minigun', rarity: 'rare',
    sw: ['#f6f6f6', '#0d0d0d'], build: buildEmoticonMinigun, look: { projectile: 'dash', bulletColor: 0xf6f6f6 },
    blurb: 'Three bars where the barrels were, and they still spin up.' },
  // ✨ Skins that make an entrance: drawn, they put themselves together.
  { id: 'ak20_hyperspace', weapon: 'ak20', name: 'Hyperspace AK', rarity: 'rare',
    sw: ['#8ae8ff', '#9a6aff'], build: buildHyperspaceAK,
    blurb: 'Drawn out of nowhere: crystal shards hang in space, then fuse into a rifle.' },
  { id: 'pistol_origami', weapon: 'pistol', name: 'Origami Pistol', rarity: 'good',
    sw: ['#f6f2ea', '#b8ae9a'], build: buildOrigamiPistol,
    blurb: 'One sheet, no glue. It folds itself up every time you draw it.' },
  { id: 'xm7_bricks', weapon: 'xm7', name: 'Brick XM7', rarity: 'good',
    sw: ['#d8242a', '#f0c020'], build: buildBrickXM7,
    blurb: 'Snapped together a brick at a time, every time you draw it.' },
  { id: 'ak20_cyberpunk', weapon: 'ak20', name: 'Neon Rift AK-20', rarity: 'rare',
    sw: ['#1d1238', '#ff2bd6'], build: buildCyberAK20,
    blurb: 'Violet shell, pink and cyan light in the seams. Three rings turn round the barrel; a sight hangs in the air above it.' },
  { id: 'srx_cyberpunk', weapon: 'srx', name: 'Neon Rift SR-X', rarity: 'rare',
    sw: ['#0d2440', '#00e5ff'], build: buildCyberSRX,
    blurb: 'Cyan-lit rail, a hologram scope floating over the receiver, and a ring of shards that never quite settles.' },
  { id: 'sg8_cyberpunk', weapon: 'sg8', name: 'Neon Rift SG-8', rarity: 'rare',
    sw: ['#381436', '#ff3df0'], build: buildCyberSG8,
    blurb: 'Hot-pink trim on a black-cherry pump. The rings spin the other way on every second one.' },
  { id: 'vector_cyberpunk', weapon: 'vector', name: 'Neon Rift Vector', rarity: 'rare',
    sw: ['#0d2440', '#ff3df0'], build: buildCyberVector,
    blurb: 'Blue steel, magenta panels, and a gyroscope ring that tumbles round the whole gun.' },
  { id: 'pistol_cyberpunk', weapon: 'pistol', name: 'Neon Rift Pistol', rarity: 'rare',
    sw: ['#1d1238', '#00e5ff'], build: buildCyberPistol,
    blurb: 'The small one of the set. Same rings, scaled to fit a hand.' },
  { id: 'mp40_cyberpunk', weapon: 'mp40', name: 'Neon Rift MP-40', rarity: 'rare',
    sw: ['#381436', '#00f0ff'], build: buildCyberMP40,
    blurb: 'A tube receiver wearing a halo. Pink shell, cyan light.' },
  { id: 'revolver_cyberpunk', weapon: 'revolver', name: 'Neon Rift Revolver', rarity: 'rare',
    sw: ['#1d1238', '#9a6cff'], build: buildCyberRevolver,
    blurb: 'Six chambers and four rings. The cylinder is the only thing in the frame that is not glowing.' },
  { id: 'sg8_portal', weapon: 'sg8', name: 'Portal SG8', rarity: 'rare',
    sw: ['#1c2230', '#ff8a22'], build: buildPortalSG8,
    blurb: 'Steps out of a portal of its own when you draw it.' },
  { id: 'p90_quantum_scanner', weapon: 'p90', name: 'Quantum Scanner', rarity: 'rare',
    sw: ['#e8b818', '#66ccff'], build: buildBarcodeScanner,
    blurb: 'The scanner variant that warps into your hands with a price-check beep.' },
  { id: 'vector_brick_labeler', weapon: 'vector', name: 'Brick Labeler', rarity: 'good',
    sw: ['#2a5ab8', '#f0c020'], build: buildLabelMaker,
    blurb: 'A label maker that drops together one plastic chunk at a time.' },
  { id: 'firework_showman', weapon: 'firework_launcher', name: 'Showman Magnum', rarity: 'rare',
    sw: ['#1c3a22', '#ff66cc'], build: buildChampagneBottle,
    blurb: 'Champagne Magnum with a flourish: drawn, it spins before the cork points forward.' },
  { id: 'freeze_hyperslush', weapon: 'freeze_gun', name: 'Hyperslush Machine', rarity: 'rare',
    sw: ['#3aa8e8', '#9a6aff'], build: buildSlushieMachine,
    blurb: 'Blue raspberry pieces hang in the air, then assemble into a frozen machine.' },
  { id: 'railgun_portal_detector', weapon: 'railgun', name: 'Portal Detector', rarity: 'rare',
    sw: ['#c8ccd2', '#66ccff'], build: buildMetalDetector,
    blurb: 'A metal detector that steps out of its own scan ring when drawn.' },
  { id: 'shorty_buzzdraw', weapon: 'sawed_off', name: 'Buzzdraw Shorty', rarity: 'good',
    sw: ['#2a2c34', '#55ddff'], build: buildHairClippers,
    blurb: 'Hair clippers that buzz into place, piece by piece, before the first shot.' },
  { id: 'snub_gunslinger', weapon: 'snub_revolver', name: 'Gunslinger', rarity: 'rare',
    sw: ['#d8dce2', '#f2ead6'], build: buildGunslingerRevolver,
    blurb: 'Nickel and ivory. Drawn, it twirls twice round the trigger finger.' },
  { id: 'storm_bloom_plasma_globe', weapon: 'storm_bloom', name: 'Plasma Globe', rarity: 'rare',
    sw: ['#b070ff', '#2a2230'], build: buildPlasmaGlobe,
    blurb: 'Do not tap the glass. Do not tap the glass. The lightning follows your finger.' },
  { id: 'cyroclasm_snow_globe', weapon: 'cyroclasm', name: 'Snow Globe', rarity: 'rare',
    sw: ['#dff0ff', '#6a4220'], build: buildSnowGlobe,
    blurb: 'A small village, permanently in the middle of a blizzard. Turn it upside down to reload.' },
  { id: 'p90_rubiks_cube', weapon: 'p90', name: "Rubik's Cube", rarity: 'rare',
    sw: ['#d8281e', '#1f5fcf'], build: buildRubiksCube,
    blurb: 'Every shot twists a random layer of the cube, every reload spins the top one right round. It has never once been solved.' },
  { id: 'railgun_tuning_fork', weapon: 'railgun', name: 'Tuning Fork', rarity: 'rare',
    sw: ['#c4ccd6', '#66e8ff'], build: buildTuningFork,
    blurb: 'A perfect A, held very hard. Every shot sets it ringing.' },
  { id: 'desert_eagle_flintlock', weapon: 'desert_eagle', name: 'Gilded Flintlock', rarity: 'rare',
    sw: ['#d8aa3a', '#5a3418'], build: buildFlintlock,
    blurb: 'Powder, ball, ramrod, and the hammer last. Eleven seconds of ceremony, one very good shot.' },
  { id: 'taser_jacobs_ladder', weapon: 'taser', name: "Jacob's Ladder", rarity: 'rare',
    sw: ['#cfe8ff', '#c07a3a'], build: buildJacobsLadder,
    blurb: 'A spark climbs between two copper rods, forever. A shot sends a whole flight of them up.' },
  { id: 'flamethrower_dragon_lantern', weapon: 'flamethrower', name: 'Dragon Lantern', rarity: 'rare',
    sw: ['#c4261c', '#e0b03a'], build: buildDragonLantern,
    blurb: 'Festival of lights. The dragon is real, the lantern is only a lantern.' },
  { id: 'grenade_launcher_cuckoo', weapon: 'grenade_launcher', name: 'Cuckoo Launcher', rarity: 'rare',
    sw: ['#6a3e1c', '#e8b020'], build: buildCuckooClock,
    blurb: 'It is exactly on time. The bird comes out on every shot, and so does everything else.' },
  { id: 'minigun_ceiling_fan', weapon: 'minigun', name: 'Ceiling Fan', rarity: 'rare',
    sw: ['#8a5a2a', '#fff2c8'], build: buildCeilingFan,
    blurb: 'Idles on low. The longer you hold the trigger, the closer it gets to taking off.' },
  { id: 'javelin_katyusha', weapon: 'javelin_launcher', name: 'Katyusha', rarity: 'legendary',
    sw: ['#56643a', '#d6281f'], build: buildKatyusha,
    blurb: 'A launch rack on an olive chassis with four red-tipped rockets. A shot kicks the rack back along its rails and sends a cloud of smoke up off the tips.' },
  { id: 'p90_ppsh41', weapon: 'p90', name: 'PPSh-41', rarity: 'rare',
    sw: ['#8a5a2e', '#3e4650'], build: buildPPSh,
    blurb: 'Wooden stock, a barrel shroud drilled with holes, and a round drum magazine that spins up while it fires.' },
  { id: 'railgun_penteract', weapon: 'railgun', name: 'Penteract', rarity: 'legendary',
    sw: ['#38e6ff', '#a064ff'], build: buildPenteractRailgun,
    blurb: 'A rotating five-dimensional hypercube floats over the barrel: 32 vertices, 80 edges, real 5D rotations projected into 3D. Pink beams run along its edges and meet at the muzzle when you fire. Inspect it for the fifth axis. Still a Railgun: same damage and charge.' },
  { id: 'crossbow_mousetrap', weapon: 'crossbow', name: 'Mousetrap', rarity: 'rare',
    sw: ['#c89a58', '#f2c230'], build: buildMousetrap,
    blurb: 'Loaded with cheese. The bar really does snap, and it is faster than it looks.' },
  { id: 'lever_trombone', weapon: 'lever', name: 'Trombone', rarity: 'rare',
    sw: ['#d0a038', '#ffb030'], build: buildTrombone,
    blurb: 'Three long pulls on the slide to reload. The bell is the muzzle, and it is a very loud bell.' },
  { id: 'mp40_typewriter', weapon: 'mp40', name: 'Typewriter', rarity: 'rare',
    sw: ['#2c4a3e', '#fbf8ee'], build: buildTypewriter,
    blurb: 'The carriage steps over with every shot. Reload when the line runs out; the bell tells you.' },
  { id: 'sg8_accordion', weapon: 'sg8', name: 'Accordion', rarity: 'rare',
    sw: ['#8a1c1c', '#f0e4c4'], build: buildAccordionGun,
    blurb: 'Squeezes shut on every shot. Reloading is a long breath in, then a long breath out.' },
  { id: 'javelin_launcher_umbrella', weapon: 'javelin_launcher', name: 'Umbrella', rarity: 'rare',
    sw: ['#c8202a', '#f2ead2'], build: buildUmbrellaLauncher,
    blurb: 'Furled, it is a stick. A shot pops it half open, a reload all the way, to shake the rain off.' },
  { id: 'deagle_glitch', weapon: 'desert_eagle', name: 'Glitch Deagle', rarity: 'rare',
    sw: ['#0a0a10', '#ff2bd6'], build: buildGlitchDeagle,
    blurb: 'Teleports together when drawn. Every so often, a piece is somewhere it should not be.' },
  { id: 'harpoon_octopus', weapon: 'harpoon_gun', name: 'Octopus', rarity: 'rare',
    sw: ['#8a2f8f', '#f2c6e8'], build: buildOctopusHarpoon,
    blurb: 'An octopus for a speargun. Its tentacles sway while you hold it, it shoots tentacles, and the line that holds a hit is a tentacle too. It bursts into ink where it lands.' },
  { id: 'srx_point_of_no_return', weapon: 'srx', name: 'POINT OF NO RETURN', rarity: 'legendary',
    sw: ['#12101c', '#ffa040', '#9a52ff'], build: buildPointOfNoReturn,
    blurb: 'A sniper rifle with no barrel: seven rings hang in a line in the air, not touching anything, and a tiny black hole with a glowing orange disk turns in the open receiver. A shot snaps the rings together for an instant; inspect lets the black hole pull them in and let go. Same damage, range and fire rate as the SR-X.' },
  { id: 'crossbow_seraphim', weapon: 'crossbow', name: 'SERAPHIM', rarity: 'legendary',
    sw: ['#f2efe6', '#e0b040'], build: buildSeraphim,
    blurb: 'A crossbow that is a pair of mechanical angel wings: 24 white and gold feathers, no string, and a bolt of gold light that forms between them. Firing folds the wings in; reloading spreads them while a new bolt of light gathers; inspect scatters the feathers and calls them back. Same damage and speed as the Crossbow.' },
  { id: 'revolver_clockbreaker', weapon: 'revolver', name: 'CLOCKBREAKER', rarity: 'legendary',
    sw: ['#b07a34', '#2a9a9a', '#e0c060'], build: buildClockbreaker,
    blurb: 'A revolver with no cylinder: six bullets circle the empty space and turn one step each shot, four brass gears turn in the air around it, and the hammer is a broken clock hand. Reloading runs time backwards (everything spins the wrong way); inspect stops every gear at once, then starts them again. Same damage and fire rate as the Revolver.' },
  { id: 'minigun_puppetmaster', weapon: 'minigun', name: 'THE PUPPETMASTER', rarity: 'legendary',
    sw: ['#2a2a34', '#ff2a3a'], build: buildPuppetmaster,
    blurb: 'Six barrels hang in the air round an empty centre, each on a thin red string from a ring that hovers above. They spin up without touching anything. Inspect drops the strings slack, then snaps them tight. Same damage and fire rate as the Minigun.' },
  { id: 'minigun_hungry_garden', weapon: 'minigun', name: 'THE HUNGRY GARDEN', rarity: 'mythic', look: { hit: 'thorn' },
    raw:true, stockHandling:true, stockSight:true, stockShotOrigin:true, noMagic:true, noMech:true,
    finisher:'hungry_garden', stockShot:{shape:'garden_thorn',c:[0x7d9c3c,0xffd88b],min:.035,k:.92},
    sw: ['#2f6a26', '#b02a5e', '#e8dfb0'], build: window.PVP_HUNGRY_GARDEN ? ()=>buildImpossibleSkin('hungryGarden') : buildHungryGarden,
    blurb: 'A living Minigun, and it is starving. Six thorn-covered stems end in little hungry mouths; the body is a flower bud that opens when it fires; the belt is a chain of seed pods. Fire and the mouths snap, spitting thorns. Reload and roots crawl over it and grow a fresh belt. Stop firing and each stem slowly turns toward the nearest enemy like a hungry snake. Whoever it kills is wrapped in thorned vines that wither away with them. Same damage and fire rate as the Minigun.' },
  { id: 'ak20_glitched_reality', weapon: 'ak20', name: 'GLITCHED REALITY', rarity: 'legendary', look: { hit: 'glitchcube' },
    sw: ['#0b0b10', '#a04bff', '#2bf0ff'], build: buildGlitchedRealityAK,
    blurb: 'A rifle that is literally breaking reality: a matte-black body, glowing purple cracks, cyan circuitry that flickers at random and pixel fragments drifting round it. A tiny screen on the side reads ERROR 404: REALITY NOT FOUND. Shots leave purple glitch trails; a reload makes the magazine come apart into pixels and rebuild itself; inspect breaks the whole rifle into floating pieces and snaps it back. Whoever it kills glitches into holographic cubes. Purely cosmetic: still an AK-20, same damage, recoil and accuracy.' },
  { id: 'ak20_phoenix_reign', weapon: 'ak20', name: 'PHOENIX REIGN', rarity: 'legendary',
    sw: ['#0c0c11', '#f2b52a', '#c4182a'], build: buildPhoenixReign,
    blurb: 'The Season 1 Legend exclusive. Obsidian black, royal gold and crimson, with a golden phoenix across the receiver, glowing gold cracks, a crown on the handguard and victory laurels on the stock. Inspect it and it tilts slowly left and right to show the phoenix; every elimination sends a brief golden phoenix up from the fallen. No damage, no recoil: pure prestige. Awarded to everyone who finishes Season 1 at Legend rank.' },
  { id: 'lever_classic_garand', weapon: 'lever', name: 'Classic Garand', rarity: 'good',
    sw: ['#6b431f', '#3f4143'], build: buildM1Garand,
    blurb: 'The original M1 Garand: a walnut battle rifle with its clip well and protected front sight. It was its own weapon until it was merged into the Lever Rifle, which took the average of the two.' },
  { id: 'plasma_carbine_fishbowl', weapon: 'plasma_carbine', name: 'Fishbowl Carbine', rarity: 'rare',
    sw: ['#2a8ae8', '#ff7a1a'], build: buildFishbowlCarbine,
    blurb: 'Fills with water when drawn. Three fish live in it.' },
  { id: 'coilgun_clockwork', weapon: 'coilgun', name: 'Clockwork Coilgun', rarity: 'rare',
    sw: ['#c8a040', '#b8683a'], build: buildClockworkCoilgun,
    blurb: 'Clicks together like something wound. The gears never stop turning.' },
  { id: 'smart_smg_neon', weapon: 'smart_smg', name: 'Neon SMG', rarity: 'rare',
    sw: ['#14141a', '#ff3ac8'], build: buildNeonSMG,
    blurb: 'Warms up like a sign, a tube at a time. The colours drift.' },
  { id: 'portal_launcher_constellation', weapon: 'portal_launcher', name: 'Constellation Launcher', rarity: 'rare',
    sw: ['#1c1660', '#e8c050'], build: buildConstellationLauncher,
    blurb: 'Stars first, then the lines between them, then the launcher.' },
  { id: 'continuum_ray_gun', weapon: 'continuum', name: 'Ray Gun', rarity: 'rare',
    sw: ['#34d6b4', '#e23a3a'], build: buildRayGun, look: { projectile: 'beam', bulletColor: 0x55ffdd },
    blurb: 'Chrome rings, glass time-cell, mint beam. It says ray gun on purpose.' },
  { id: 'burst_cannon_phantom', weapon: 'burst_cannon', name: 'Phantom Cannon', rarity: 'rare',
    sw: ['#6affc8', '#0a2a1c'], build: buildPhantomCannon,
    blurb: 'Fades up out of nothing. Breathes, and sheds wisps.' },
  { id: 'p90_neon_sign', weapon: 'p90', name: 'Neon P90', rarity: 'rare',
    sw: ['#14141a', '#3ae8ff'], build: buildNeonSMG,
    blurb: 'A compact signboard with drifting neon tubes. It warms up when drawn.' },
  { id: 'rpd_clockwork_belt', weapon: 'rpd', name: 'Clockwork RPD', rarity: 'rare',
    sw: ['#c8a040', '#b8683a'], build: buildClockworkCoilgun,
    blurb: 'A belt-fed machine that ticks like a wound-up brass watch.' },
  { id: 'railgun_constellation', weapon: 'railgun', name: 'Constellation Railgun', rarity: 'rare',
    sw: ['#1c1660', '#e8c050'], build: buildConstellationLauncher,
    blurb: 'Stars sketch the barrel first. The rails arrive after the sky map.' },
  { id: 'deagle_phantom', weapon: 'desert_eagle', name: 'Phantom Deagle', rarity: 'rare',
    sw: ['#6affc8', '#0a2a1c'], build: buildPhantomCannon,
    blurb: 'A hand cannon that fades into your grip and keeps shedding ghostlight.' },
  { id: 'paintball_fishbowl', weapon: 'paintball', name: 'Fishbowl Paintball', rarity: 'rare',
    sw: ['#2a8ae8', '#ff7a1a'], build: buildFishbowlCarbine,
    blurb: 'A sloshing hopper, glass belly, and three fish who did not sign up for this.' },
  { id: 'shorty_8bit', weapon: 'sawed_off', name: '8-Bit Shorty', rarity: 'good',
    sw: ['#2a2e34', '#dd3333'], build: buildPixelSG8,
    blurb: 'A tiny pixel shotgun. Loads in block by block, then barks in chiptune.' },
  { id: 'vector_portal', weapon: 'vector', name: 'Portal Vector', rarity: 'rare',
    sw: ['#1c2230', '#ff8a22'], build: buildPortalSG8,
    blurb: 'Steps through a ring of orange light and lands already pointed forward.' },
  { id: 'ak20_rainbow', weapon: 'ak20', name: 'Rainbow AK', rarity: 'legendary',
    sw: ['#ff3a3a', '#8a3aff'], build: buildRainbowAK, look: { rainbow: true },
    blurb: 'Split out of a prism when drawn. The rainbow flows down it, and so do its rounds.' },
  { id: 'pistol_donut', weapon: 'pistol', name: 'Snack Sidearm', rarity: 'donut',
    sw: ['#ff4fa8', '#e0a45c'], build: buildDonutPistol, look: { projectile: 'donut', bulletColor: 0xff78bd },
    blurb: 'A compact donut pistol that snaps together like flying jewelry.' },
  { id: 'deagle_donut', weapon: 'desert_eagle', name: 'Dessert Eagle', rarity: 'donut',
    sw: ['#ff4fa8', '#e0a45c'], build: buildDonutDeagle, look: { projectile: 'donut', bulletColor: 0xff78bd },
    blurb: 'Big pistol, bigger frosting. Yes, the pun was mandatory.' },
  // Plain model skins: no entrance animation, no case, free to equip.
  { id: 'cycler_walkie_talkie', weapon: 'cycler', name: 'Walkie-Talkie', rarity: 'good',
    sw: ['#2a2e34', '#e8781c'], build: buildWalkieTalkie,
    blurb: 'Over. Roger. Static. Push the big side button to talk, or to fire.' },
  { id: 'lancer_fencing_foil', weapon: 'lancer', name: 'Fencing Foil', rarity: 'good',
    sw: ['#d8dee6', '#d8302a'], build: buildFencingFoil,
    blurb: 'Bell guard, button tip, a body wire trailing behind. En garde.' },
  { id: 'arc_torrent_cord_reel', weapon: 'arc_torrent', name: 'Extension Cord Reel', rarity: 'good',
    sw: ['#e86a1c', '#e8c828'], build: buildCordReel,
    blurb: 'Fifty metres of yellow cord and a three-way outlet. Do not plug in the kettle.' },
  { id: 'mortar_rifle_mailing_tube', weapon: 'mortar_rifle', name: 'Mailing Tube', rarity: 'basic',
    sw: ['#b8946a', '#d8302a'], build: buildMailingTube,
    blurb: 'Fragile. Return to sender. Please do not return to sender.' },
  { id: 'prism_launcher_kaleidoscope', weapon: 'prism_launcher', name: 'Kaleidoscope', rarity: 'rare',
    sw: ['#c89a3c', '#88ddff'], build: buildKaleidoscope,
    blurb: 'Six pieces of loose glass, arranged differently every time you look.' },
  { id: 'shockwave_launcher_boombox', weapon: 'shockwave_launcher', name: 'Boombox', rarity: 'good',
    sw: ['#2a2c30', '#c0c6ce'], build: buildBoombox,
    blurb: 'Twin woofers, cassette door, one handle. The shockwave is the bass.' },
  { id: 'twin_ar_toaster', weapon: 'twin_ar', name: 'Toaster', rarity: 'good',
    sw: ['#d8dce2', '#e0b070'], build: buildToaster,
    blurb: 'Two slots, two slices, one lever. Twin barrel, as advertised.' },
  { id: 'storm_cannon_vacuum', weapon: 'storm_cannon', name: 'Handheld Vacuum', rarity: 'good',
    sw: ['#d8302a', '#8a9096'], build: buildVacuumCleaner,
    blurb: 'Clear dust cup, crevice tool. Sucks in the storm, spits it back out.' },
  { id: 'sticker_blaster_hole_punch', weapon: 'sticker_blaster', name: 'Hole Punch', rarity: 'good',
    sw: ['#2a5ab8', '#c8ced6'], build: buildHolePunch,
    blurb: 'Two steel pins and a reservoir of confetti. Nobody empties it.' },
  { id: 'swarm_rifle_bee_smoker', weapon: 'swarm_rifle', name: 'Bee Smoker', rarity: 'rare',
    sw: ['#b8bcc2', '#8a4a22'], build: buildBeeSmoker,
    blurb: 'Tin can, leather bellows. It calms the swarm. Allegedly.' },
  { id: 'chain_gun_pepper_mill', weapon: 'chain_gun', name: 'Pepper Grinder', rarity: 'good',
    sw: ['#8a5a30', '#1c1c1c'], build: buildPepperGrinder,
    blurb: 'A crank where the trigger should be. The grind IS the warm-up.' },
  { id: 'gunslinger_confetti', weapon: 'gunslinger', name: 'Confetti Popper', rarity: 'good',
    sw: ['#ffcc22', '#ff4466'], build: buildConfettiPopper,
    blurb: 'Six streamer tubes where the chambers were. Lands the same.' },
  { id: 'javelin_launcher_champagne', weapon: 'javelin_launcher', name: 'Champagne Popper', rarity: 'rare',
    sw: ['#2a5a2a', '#d8b84a'], build: buildChampagnePopper,
    blurb: 'Still corks. Still locks on. Somehow still a celebration.' },
  // 🔫🔫 Akimbo skins: a pair each. noMech: the reload helpers pick ONE slide out of a model, which is wrong for two.
  { id: 'akimbo_1911', weapon: 'akimbo', name: 'Twin 1911s', rarity: 'good', noMech: true,
    sw: ['#15181c', '#6b4a2c'], build: buildAkimbo1911Pair,
    blurb: 'Blued slides, walnut grips, a spurless hammer on each. Seven rounds of .45 in spirit, a whole magazine in practice.' },
  { id: 'akimbo_micro_uzi', weapon: 'akimbo', name: 'Micro Uzis', rarity: 'rare', noMech: true,
    sw: ['#23282c', '#b9c2c8'], build: buildAkimboUziPair,
    blurb: 'Stamped boxes with the magazine up the grip. The cocking knob runs back on every shot, one hand then the other.' },
  { id: 'akimbo_water_pistols', weapon: 'akimbo', name: 'Water Pistols', rarity: 'good', noMech: true,
    sw: ['#19c5e6', '#ff7a1a'], build: buildAkimboSoakerPair,
    blurb: 'Cyan shells and a tank of real-looking water each. The orange pump goes back and forth. Lands the same.' },
  { id: 'akimbo_staplers', weapon: 'akimbo', name: 'Staplers', rarity: 'basic', noMech: true,
    sw: ['#d7261e', '#23262b'], build: buildAkimboStaplerPair,
    blurb: 'Two office staplers with pistol grips, because staplers do not have any. The red arm is the slide.' },
  { id: 'akimbo_bananas', weapon: 'akimbo', name: 'Bananas', rarity: 'good', noMech: true,
    sw: ['#f6d02a', '#4a3418'], build: buildAkimboBananaPair,
    blurb: 'A banana in each hand, held by the peel. The brown tip is the muzzle. Potassium rounds.' },
  ...[
  ['lever_afterimage','lever','AFTERIMAGE','afterimage',['#354353','#64e5db','#e5a8f5'],'Three barrels align at the shot. Inspect reveals the closed, halfway-open, and fully-open lever actions.'],
  ['srx_glass_cathedral','srx','GLASS CATHEDRAL','glassCathedral',['#25313e','#60d0d8','#f2ba69'],'Lead-framed glass shatters and reforms on fire. Inspect assembles a Gothic window around a hooded figure.'],
  ].map(round4Skin),
  ...[
  ['srx_railbreaker','srx','Railbreaker','mythic','railbreaker',['#364857','#596879','#64ddff'],'Floating rails clamp and discharge. Inspect the induction coils or reload to see the magnetic tungsten feed.'],
  ['ak20_phantom_protocol','ak20','Phantom Protocol','legendary','phantom',['#181f29','#4f583b','#91d8c9'],'Adaptive armor showcases desert, urban, and woodland camouflage. Shots expose the frame and reloading opens the armor.'],
  ['javelin_ghost_lance','javelin_launcher','Ghost Lance','legendary','ghostLance',['#c9c9ba','#181f29','#64ddff'],'Four panels open around a suspended vertical missile tube. Inspect to sweep the launcher with a targeting reticle.'],
  ].map(militechSkin),
];
const OLD_MELEE = [
  {id:'scythe_bloodstorm',melee:'scythe',name:'Bloodstorm',rarity:'legendary',raw:true,hands:true,
    sw:['#23222b','#ff244a'],build:buildBloodstorm,look:{finisher:'bloodstorm'},
    blurb:'Two loose, spinning crescents linked by black and red lightning. Each slash throws both blades in sequence and calls them back.'},
  {id:'katana_fractured_reality',melee:'katana',name:'FRACTURED REALITY',rarity:'legendary',raw:true,hands:true,
    sw:['#cfe8ff','#14141a','#c0a050'],build:buildFracturedKatana,
    blurb:'A katana whose blade is twelve separate mirror shards with real gaps between them, each one tinted a little differently and drifting. Inspect breaks it into a spinning ring round the hilt and brings it back. Same damage and speed as the Katana.'},
  {id:'scythe_deaths_head',melee:'scythe',name:"Death's Head",rarity:'legendary',raw:true,
    sw:['#2b2e3b','#a65bff','#cfd6e2'],build:buildDeathsHead,
    blurb:'The blade is the folded wings of a mechanical death\'s-head moth. Drawn, the wings unfold and lock into the crescent; swing and they part, then snap back together; purple lights pulse between the joints. Inspect is THE LAST FLIGHT: the blade folds in, the wings open right out to show their pattern, flutter, and lock shut. CLICK.',
    equip:'unfold',equipMs:950,equipSfx:['whoosh','snapin']},
  {id:'katana_school_supplies',melee:'katana',name:'School Supplies',rarity:'good',raw:true,hands:true,
    sw:['#e8ba71','#286a8b'],build:buildSchoolSuppliesKatana,blurb:'A 30 cm ruler with a plastic grip and a very judgmental inspect.'},
  {id:'sledge_bonk_stick',melee:'sledge',name:'Bonk Stick',rarity:'good',raw:true,hands:true,
    sw:['#e96d2d','#ffd849'],build:buildBonkStick,blurb:'A foam hammer with a squeaker. Hits just as hard.'},
  {id:'knife_mirror_dimension',melee:'knife',name:'Mirror Dimension',rarity:'rare',raw:true,
    sw:['#202731','#d6e3eb','#58efff'],build:buildMirrorDimension,
    blurb:'An inverse pair. Inspect to orbit the unseen mirror, exchange sides, and reconstruct in reversed colors.',
    equip:'build',equipMs:650,equipSfx:['warp','chime']},
  {id:'katana_tape_measure',melee:'katana',name:'Tape Measure',rarity:'good',raw:true,
    sw:['#ffdb38','#24231e','#b6bdc2'],build:buildTapeMeasureKatana,
    blurb:'A rubberized tape measure with a numbered yellow blade that snaps back on a deflect.'},
  { id: 'knife_floss', melee: 'knife', name: 'Dental Floss', rarity: 'good',
    sw: ['#f2f4f6', '#3ab2c8'], build: buildDentalFloss,
    blurb: 'I hate dentists... the cutter is the sharp part.' },
  { id: 'nunchucks_sausage', melee: 'nunchucks', name: 'Sausage Links', rarity: 'good',
    sw: ['#b2604a', '#9aa2aa'], build: buildSausageLinks,
    blurb: 'Two bangers on a butcher’s chain. Grill marks included.' },
  { id: 'sledge_plunger', melee: 'sledge', name: 'Toilet Plunger', rarity: 'good',
    sw: ['#a8261a', '#b98a52'], build: buildPlunger,
    blurb: 'Same swing, considerably less dignity.' },
  { id: 'fire_axe_guitar', melee: 'fire_axe', name: 'Electric Guitar', rarity: 'rare',
    sw: ['#a8161e', '#c8ccd2'], build: buildElectricGuitar,
    blurb: 'It is called an axe. Held by the neck, so the body lands.' },
  { id: 'chainsaw_toothbrush', melee: 'chainsaw', name: 'Electric Toothbrush', rarity: 'good',
    sw: ['#f4f6f8', '#2f8fc8'], build: buildElectricToothbrush,
    blurb: 'Two minutes, twice a day, or until they stop moving.' },
  { id: 'knife_hammer_sickle', melee: 'knife', name: 'Hammer & Sickle', rarity: 'rare', raw: true,
    sw: ['#b01e1e', '#d9a81e'], build: buildHammerSickle,
    blurb: 'Two tools on one grip. Every swing it changes form with a clang: a sickle, then a hammer. Inspect it and they cross into the old emblem, then part. All cosmetic.',
    equip: 'flip', equipMs: 900, equipSfx: ['whoosh', 'clink'] },
  { id: 'chainsaw_newspaper', melee: 'chainsaw', name: 'Newspaper Saw', rarity: 'good',
    sw: ['#e9e3cf', '#1c1c1e'], build: buildNewspaperSaw,
    blurb: 'Unfolds from the morning edition. The chain is the crossword; nobody has finished it.',
    equip: 'unfold', equipMs: 850, equipSfx: ['fold', 'click'] },
  { id: 'crowbar_candy_cane', melee: 'crowbar', name: 'Candy Cane', rarity: 'good',
    sw: ['#cc2233', '#f6f8fa'], build: buildCandyCane,
    blurb: 'The hook is the pry end. Peppermint throughout.' },
  { id: 'bat_pool_noodle', melee: 'bat', name: 'Pool Noodle', rarity: 'good',
    sw: ['#33cfdc', '#ff8ec4'], build: buildPoolNoodle,
    blurb: 'Hollow, weightless, and it still makes the noise.' },
  { id: 'fists_oven_mitts', melee: 'fists', name: 'Oven Mitts', rarity: 'good',
    sw: ['#e4d8c0', '#b03a30'], build: buildOvenMitts,
    blurb: 'Quilted, scorched at the thumb. Gas mark nine.' },
  { id: 'spear_pool_cue', melee: 'spear', name: 'Pool Cue', rarity: 'good',
    sw: ['#d8b276', '#2a6fa8'], build: buildPoolCue,
    blurb: 'The reach was always the point. Chalked and ready.' },
  { id: 'frying_pan_fly_swatter', melee: 'frying_pan', name: 'Fly Swatter', rarity: 'good',
    sw: ['#e8d84a', '#d8442a'], build: buildFlySwatter,
    blurb: 'Flat thing on a handle. Same idea, less mass.' },
  { id: 'katana_umbrella_sword', melee: 'katana', name: 'Umbrella Sword', rarity: 'rare',
    sw: ['#232a3c', '#c4ccd4'], build: buildUmbrellaSword,
    blurb: 'Waterproof. Mostly. The blade is already out.' },
  { id: 'screwdriver_pencil', melee: 'screwdriver', name: 'Giant Pencil', rarity: 'good',
    sw: ['#e8b41c', '#2a2a2e'], build: buildGiantPencil,
    blurb: 'Hexagonal, sharpened, and the eraser is long gone.' },
  { id: 'lightsabre_fluoro_tube', melee: 'lightsabre', name: 'Fluorescent Tube', rarity: 'rare',
    sw: ['#eaf6ff', '#b4bac2'], build: buildFluorescentTube,
    blurb: 'It hums. It glows. It will not survive a parry.' },
  { id: 'titan_hammer_inflatable', melee: 'titan_hammer', name: 'Inflatable Hammer', rarity: 'good',
    sw: ['#e03a44', '#f0c020'], build: buildInflatableHammer,
    blurb: 'Still knocks everyone over. Squeaks on the way down.' },
  { id: 'vampire_blade_ketchup', melee: 'vampire_blade', name: 'Ketchup Bottle', rarity: 'good',
    sw: ['#c41f24', '#f4f0e4'], build: buildKetchupBottle,
    blurb: 'It was always about draining something red.' },
  { id: 'sabre_backscratcher', melee: 'sabre', name: 'Backscratcher', rarity: 'good',
    sw: ['#d8bc82', '#a8303a'], build: buildBackscratcher,
    blurb: 'Bamboo. The little hand is the business end.' },
  { id: 'baguette_newspaper', melee: 'baguette', name: 'Rolled Newspaper', rarity: 'good',
    sw: ['#e6e2d4', '#b08a5a'], build: buildRolledNewspaper,
    blurb: 'Sunday edition. The rubber band is still on it.' },
  { id: 'umbrella_satellite_dish', melee: 'umbrella', name: 'Satellite Dish', rarity: 'good',
    sw: ['#e0e2e0', '#2f3338'], build: buildSatelliteDish,
    blurb: 'Still a big round thing between you and harm.' },
  { id: 'yoyo_tea_bag', melee: 'yoyo', name: 'Tea Bag', rarity: 'good',
    sw: ['#d8c9a4', '#2a6a4a'], build: buildTeaBag,
    blurb: 'The string was always the weapon. Brew strength: lethal.' },
  { id: 'combat_axe_pizza_cutter', melee: 'combat_axe', name: 'Pizza Cutter', rarity: 'good',
    sw: ['#c2c8d0', '#c8342a'], build: buildPizzaCutter,
    blurb: 'The wheel does all the work. Mind the thumb guard.' },
  { id: 'shock_baton_tv_remote', melee: 'shock_baton', name: 'TV Remote', rarity: 'good',
    sw: ['#1c1e22', '#c8302c'], build: buildTVRemote,
    blurb: 'It already shocked people. Now it changes the channel.' },
  { id: 'volt_whip_fairy_lights', melee: 'volt_whip', name: 'Christmas Lights', rarity: 'rare',
    sw: ['#1f6a2a', '#ff4444'], build: buildChristmasLights,
    blurb: 'A long electric thing that chains. Literally.' },
  { id: 'gravity_hammer_tenderizer', melee: 'gravity_hammer', name: 'Meat Tenderizer', rarity: 'rare',
    sw: ['#9aa2ab', '#c09456'], build: buildMeatTenderizer,
    blurb: 'Heavy AOE, studded on both faces. Rest ten minutes before serving.' },
  { id: 'phase_blade_toy_sword', melee: 'phase_blade', name: 'Light-Up Toy Sword', rarity: 'rare',
    sw: ['#66ddff', '#2b4a86'], build: buildToySword,
    blurb: 'Translucent, battery powered, phases through people because it is plastic.' },
  { id: 'karambit_can_opener', melee: 'karambit', name: 'Can Opener', rarity: 'rare',
    sw: ['#b4bcc4', '#c03028'], build: buildCanOpener,
    blurb: 'The hooked blade, the finger ring, the whole idea.' },
  { id: 'bayonet_toothpick', melee: 'bayonet', name: 'Cocktail Toothpick', rarity: 'rare',
    sw: ['#e0c48e', '#ff5577'], build: buildGiantToothpick,
    blurb: 'Reach knife, frilly end. Comes with the olive.' },
  { id: 'tomahawk_ice_scraper', melee: 'tomahawk', name: 'Ice Scraper', rarity: 'rare',
    sw: ['#e86a10', '#d8dce2'], build: buildIceScraper,
    blurb: 'Throwable. Not recommended. Brush on the back.' },
  { id: 'ots04_nail_file', melee: 'ots04', name: 'Nail File', rarity: 'rare',
    sw: ['#b0a292', '#d8447a'], build: buildNailFile,
    blurb: 'Spetsnaz grooming standards. Coarse one side, fine the other.' },
  { id: 'garrote_charger_cable', melee: 'garrote', name: 'Phone Charger', rarity: 'rare',
    sw: ['#f0f0ee', '#c8a23a'], build: buildChargerCable,
    blurb: 'Silent, and it was in your bag anyway. Already frayed.' },
  // ✨ They make an entrance: `equip` is the animation played when drawn.
  { id: 'knife_hyperspace', melee: 'knife', name: 'Hyperspace Knife', rarity: 'rare',
    sw: ['#8ae8ff', '#9a6aff'], build: buildHyperspaceKnife,
    blurb: 'The AK\'s crystal, as a blade. Shards hang in the air, then fuse.',
    equip: 'assemble', equipMs: 900, equipSfx: ['crystal', 'chime'] },
  // ✨ An entrance, and something that never stops while you hold it.
  { id: 'knife_singularity', melee: 'knife', name: 'Singularity Knife', rarity: 'rare',
    sw: ['#050507', '#ffffff'], build: buildSingularityKnife,
    blurb: 'Pulled out of a black hole. Black and white sparks never stop flashing off it.',
    equip: 'blackhole', equipMs: 1100, equipSfx: ['singularity', 'chime'] },
  { id: 'lightsabre_singularity', melee: 'lightsabre', name: 'Singularity Saber', rarity: 'rare',
    sw: ['#050507', '#ffffff'], build: buildSingularityKnife,
    blurb: 'A lightsabre compressed into a black hole. Sparks orbit the edge.',
    equip: 'blackhole', equipMs: 1100, equipSfx: ['singularity', 'chime'] },
  { id: 'katana_thunder', melee: 'katana', name: 'Thunder Katana', rarity: 'rare',
    sw: ['#2a2e36', '#6ad0ff'], build: buildThunderSpear,
    blurb: 'A long storm blade that arrives on a strike and crackles while held.',
    equip: 'strike', equipMs: 800, equipSfx: ['thunder', null] },
  { id: 'knife_balloon', melee: 'knife', name: 'Balloon Knife', rarity: 'good',
    sw: ['#ff3a4a', '#ffd23a'], build: buildBalloonSword,
    blurb: 'Inflates into a squeaky little blade and wobbles like it knows.',
    equip: 'inflate', equipMs: 1000, equipSfx: ['inflate', 'squeak'] },
  { id: 'bat_inflatable', melee: 'bat', name: 'Inflatable Bat', rarity: 'good',
    sw: ['#e03a44', '#f0c020'], build: buildInflatableHammer,
    blurb: 'Soft plastic, loud squeak, suspiciously real knockback.',
    equip: 'inflate', equipMs: 1000, equipSfx: ['inflate', 'squeak'] },
  { id: 'frying_pan_pizza_cutter', melee: 'frying_pan', name: 'Pizza Pan', rarity: 'good',
    sw: ['#c2c8d0', '#c8342a'], build: buildPizzaCutter,
    blurb: 'The pan became a cutter. The handle stayed brave.',
    equip: 'flip', equipMs: 850, equipSfx: ['whoosh', 'clink'] },
  { id: 'shock_baton_thunder', melee: 'shock_baton', name: 'Thunder Baton', rarity: 'rare',
    sw: ['#2a2e36', '#6ad0ff'], build: buildThunderSpear,
    blurb: 'The baton traded sparks for lightning and got carried away.',
    equip: 'strike', equipMs: 800, equipSfx: ['thunder', null] },
  { id: 'spear_thunder', melee: 'spear', name: 'Thunder Spear', rarity: 'rare',
    sw: ['#2a2e36', '#6ad0ff'], build: buildThunderSpear,
    blurb: 'Arrives on a lightning strike. Arcs crawl along the shaft.',
    equip: 'strike', equipMs: 800, equipSfx: ['thunder', null] },
  { id: 'sabre_balloon', melee: 'sabre', name: 'Balloon Sword', rarity: 'good',
    sw: ['#ff3a4a', '#ffd23a'], build: buildBalloonSword,
    blurb: 'Blown up hilt to tip, squeaking. It never quite stops wobbling.',
    equip: 'inflate', equipMs: 1000, equipSfx: ['inflate', 'squeak'] },
];
const OLD_ITEMS = [
  { id: 'frag_pineapple',  support: 'frag',        name: 'Pineapple',        rarity: 'good', sw: ['#e3b522', '#3f8f2c'], build: buildPineappleGrenade,
    blurb: 'Army slang, taken literally. The pin is real.' },
  { id: 'frag_disco',      support: 'frag',        name: 'Disco Ball',       rarity: 'good', sw: ['#dfe7f0', '#ff4fd8'], build: buildDiscoBall,
    blurb: 'Everybody dances. One of them leaves early.' },
  { id: 'black_hole_sputnik', support: 'black_hole_seed', name: 'Sputnik', rarity: 'rare', sw: ['#dfe4ea', '#d6281f'], build: buildSputnik,
    blurb: 'A little silver satellite. Thrown, its four long antennas unfold, and a red radio pulse goes out as the black hole swells open.',
    equip: 'unfold', equipMs: 850, equipSfx: ['fold', 'click'] },
  { id: 'smoke_kettle',    support: 'smoke',       name: 'Tea Kettle',       rarity: 'good', sw: ['#b9c2cc', '#2a2a2e'], build: buildTeaKettle,
    blurb: 'It was always going to be a bit of a cloud.' },
  { id: 'stim_juice',      support: 'stim',        name: 'Juice Box',        rarity: 'good', sw: ['#ff9a1f', '#ff4a4a'], build: buildJuiceBox,
    blurb: 'Tiny straw. Instant recovery. Nobody asks.' },
  { id: 'blink_eightball', support: 'blink_pearl', name: 'Eight Ball',       rarity: 'good', sw: ['#08080c', '#b98cff'], build: buildEightBall,
    blurb: 'Corner pocket. You go with it.' },
  { id: 'mine_whoopee',    support: 'land_mine',   name: 'Whoopee Cushion',  rarity: 'good', sw: ['#ff7aa8', '#d04a7a'], build: buildWhoopeeCushion,
    blurb: 'Somebody is about to sit down.' },
  { id: 'adrenaline_energy_drink', support: 'adrenaline', name: 'Energy Drink', rarity: 'good', sw: ['#15171c', '#7dff1c'], build: buildEnergyDrink,
    blurb: 'Neon, fizzing, and the can says not to have three.' },
  { id: 'satchel_gift_bag', support: 'satchel', name: 'Gift Bag', rarity: 'good', sw: ['#c8283a', '#e0b434'], build: buildGiftBag,
    blurb: 'Tissue paper, a bow, a handle. Do not open it; press the button.' },
];
MODEL_SKINS.push(...OLD_GUNS); MELEE_MODEL_SKINS.push(...OLD_MELEE); SUPPORT_MODEL_SKINS.push(...OLD_ITEMS);

// Their sounds: a recording of their own, or how much higher or lower than the gun's.
Object.assign(SKIN_SAMPLES, {
  ak20_ak47_wood: { file: 'ak1', gain: 0.475, from: 0.005, len: 0.34, fade: 0.14, rate: [1.0, 1.0] },
  burst_m4a1:     { file: 'ak1', gain: 1.182, from: 0.005, len: 0.34, fade: 0.14, rate: [1.14, 1.14] },
  p90_neon_sign:      { file: 'laser4', gain: 0.388, from: 0.00, len: 0.30, fade: 0.14, rate: [1.19, 1.19] },
  vector_cyberpunk:   { file: 'laser4', gain: 0.412, from: 0.00, len: 0.30, fade: 0.14, rate: [1.05, 1.05] },
  ak20_cyberpunk:     { file: 'laser4', gain: 0.468, from: 0.00, len: 0.30, fade: 0.14, rate: [0.93, 0.93] },
  mp40_cyberpunk:     { file: 'laser4', gain: 0.342, from: 0.00, len: 0.30, fade: 0.14, rate: [0.82, 0.82] },
  pistol_cyberpunk:   { file: 'laser1', gain: 0.439, from: 0.00, len: 0.50, fade: 0.25, rate: [1.05, 1.05] },
  revolver_cyberpunk: { file: 'laser1', gain: 0.388, from: 0.00, len: 0.50, fade: 0.25, rate: [0.93, 0.93] },
  continuum_ray_gun:  { file: 'laser1', gain: 0.351, from: 0.00, len: 0.50, fade: 0.25, rate: [0.82, 0.82] },
  srx_cyberpunk:      { file: 'laser2', gain: 1.02, from: 0.00, len: 0.90, fade: 0.40, rate: [0.88, 0.88] },
  sg8_cyberpunk:      { file: 'laser2', gain: 0.887, from: 0.00, len: 0.85, fade: 0.40, rate: [1.14, 1.14] },
});
Object.assign(SKIN_PITCH, {
  minigun_hungry_garden: 1, srx_dead_frequency: 1, hand_cannon_hourglass: 1, ak20_paper_kingdom: 1, rpg_false_sun: 1, srx_railbreaker: 1,
  ak20_phantom_protocol: 1, javelin_ghost_lance: 1, flamethrower_dragons_maw:1, crossbow_permafrost:1, m1_garand_thunderclap:1, amr_event_horizon:1,
  minigun_iron_behemoth:1, ak20_crimson_eclipse: 1, srx_frostfall_sovereign: 1, amr_cerberus:.93, duelist_checkmate:1.07, knife_mirror_dimension:1.09,
  aug: 0.88, rpd_m249: 0.90, flamethrower_m2: 0.92, grenade_launcher_mgl: 0.92, srx_dragunov: 0.90, srx_m24: 0.92, sg8_remington870: 0.92,
  lever_winchester94: 0.93, revolver_python: 0.92, m1_garand_fal: 0.93, m4a1_arena_hk416: 1.05, ak20_aks74u: 1.08, flechette_bullpup: 1.06,
  vector_mp5: 1.06, pistol_m9: 1.06, akimbo_1911: 0.94, akimbo_micro_uzi: 1.10, akimbo_water_pistols: 1.12, akimbo_staplers: 1.10,
  akimbo_bananas: 0.92, machine_pistol_uzi: 0.94,
});

// What they shoot: [shape + two colours (+ size), burst, skin ids, colour of the light].
{
  const G = (shot, boom, ids, tint) => { for (const id of ids) SKIN_SHOT[id] = { shot, boom, tint }; };
  G({ shape: 'slice', c: [0xf2c14e, 0xc0392b], min: 0.08 }, 'crumbs', ['shorty_pizza']);
  G({ shape: 'can', c: [0x24a798, 0xe8eef0], min: 0.07 }, 'soda', ['machine_pistol_soda']);
  G({ shape: 'cube', c: [0xd99a48, 0xffdf76] }, 'crumbs', ['sg8_waffle']);
  G({ shape: 'dart', c: [0xff9ac8, 0xfff3e0] }, 'soda', ['dart_gun_milkshake']);
  G({ shape: 'disc', c: [0xe8b84a, 0xc98a2a] }, 'crumbs', ['potato_cannon_crisp_tube']);
  G({ shape: 'carrot', c: [0xff8a1c, 0x3aa83a], min: 0.09 }, 'crumbs', ['rpg_carrot']);
  G({ shape:'slipper',c:[0xe370a5,0x4d243a],min:.065 },null,['throwing_knives_moms_slipper']);
  G({ shape:'staple',c:[0xc8d0d6,0xc8d0d6],min:.055 },null,['crossbow_office_supplies']);
  G({ shape: 'banana', c: [0xf6d02a, 0x4a3418], min: 0.07 }, 'crumbs', ['deagle_banana', 'akimbo_bananas']);
  G({ shape: 'ball', c: [0xffffff, 0x222222], k: 1 }, 'crumbs', ['sawed_off_salt_pepper']);
  G({ shape: 'ball', c: [0x4a3626, 0xd8c8a0] }, 'crumbs', ['chain_gun_pepper_mill']);
  G({ shape: 'cube', c: [0xe8c07a, 0x8a5a2a] }, 'crumbs', ['twin_ar_toaster']);
  G({ shape: 'cork', c: [0xc8a030, 0xe8e0c0], min: 0.08 }, 'soda', ['javelin_launcher_champagne', 'firework_showman']);
  G({ shape: 'leaf', c: [0x4caf3a, 0x2e7d32] }, 'crumbs', ['minigun_salad_spinner'], 0x4caf3a);
  G({ shape: 'needle', c: [0xe8dfb0, 0x4caf3a], min: 0.06 }, 'crumbs', ['minigun_hungry_garden'], 0x7ad04a);
  G({ shape: 'ball', c: [0xff4fa8, 0xffe14a] }, 'paint', ['paintball_gumball']);
  G({ shape: 'drop', c: [0x3aa8e8, 0xffffff] }, 'water', ['glock18_water_pistol', 'akimbo_water_pistols', 'm134_lawn_sprinkler', 'barrett_pressure_washer']);
  G({ shape: 'ball', c: [0xf4f8ff, 0xdbe8f5], min: 0.08 }, 'foam', ['foam_cannon_extinguisher']);
  G({ shape: 'shard', c: [0xbdf3ff, 0x9ae8ff] }, 'ice', ['freeze_hyperslush', 'cyroclasm_snow_globe', 'frost_blaster_window_ac']);
  G({ shape: 'staple', c: [0xc8d0d6, 0xc8d0d6], min: 0.07 }, 'paper', ['burst_staple_gun', 'akimbo_staplers']);
  G({ shape: 'disc', c: [0xffffff, 0x2a75ff] }, 'paper', ['vector_label_maker', 'vector_brick_labeler']);
  G({ shape: 'disc', c: [0xfff3e0, 0xffd27a] }, 'confetti', ['sticker_blaster_hole_punch']);
  G({ shape: 'disc', c: [0xd8c8a0, 0x8a6a3a] }, 'paper', ['machine_pistol_tape_gun']);
  G({ shape: 'voidbolt', c: [0x050506, 0xf4f8ff], k: 1.8, min: 0.05 }, null, ['railgun_oblivion']);
  G({ shape: 'ball', c: [0xf3dfa6, 0xd9a35a] }, 'crumbs', ['sawed_off_baguette']);
  G({ shape: 'ball', c: [0xff6a2a, 0xffd27a], min: 0.07 }, null, ['freeze_gun_lava_lamp']);
  G({ shape: 'disc', c: [0x2a75ff, 0xffffff], min: 0.07 }, 'cyber', ['cycler_smartphone']);
  G({ shape: 'ball', c: [0xfff0a0, 0xffffff] }, 'foam', ['nail_gun_hot_glue']);
  G({ shape: 'needle', c: [0xc8d0d6, 0xff4a6a] }, 'gears', ['rpd_sewing_machine']);
  G({ shape: 'cube', c: [0x2a2a2a, 0xf2efe6] }, 'paper', ['mp40_typewriter']);
  G({ shape: 'needle', c: [0xc8a030, 0x2a2a2a] }, 'gears', ['hkmp7_power_drill']);
  G({ shape: 'brick', c: [0xe74c3c, 0xf1c40f] }, 'pixel', ['xm7_bricks']);
  G({ shape: 'plane', c: [0xf2efe6, 0xe74c3c], min: 0.08 }, 'paper', ['pistol_origami', 'mortar_rifle_mailing_tube']);
  G({ shape: 'note', c: [0x2a1a3a, 0xffd24a] }, 'music', ['mk44_keytar', 'lever_trombone', 'sg8_accordion', 'mg42_accordion', 'boombow_harp', 'bazooka_tuba', 'gau19_pipe_organ', 'shockwave_launcher_boombox', 'signal_pistol_bike_horn', 'hand_cannon_megaphone']);
  G({ shape: 'bolt', c: [0x00f0ff, 0xff2bd6] }, 'cyber', ['ak20_cyberpunk', 'srx_cyberpunk', 'sg8_cyberpunk', 'vector_cyberpunk', 'pistol_cyberpunk', 'mp40_cyberpunk', 'revolver_cyberpunk', 'smart_smg_neon', 'p90_neon_sign']);
  G({ shape: 'cube', c: [0x58d85a, 0xffffff] }, 'pixel', ['shorty_8bit']);
  G({ shape: 'orb', c: [0xff8a1c, 0x2a8cff] }, 'cyber', ['sg8_portal', 'vector_portal', 'railgun_portal_detector', 'p90_quantum_scanner']);
  G({ shape: 'star', c: [0xfff0a0, 0x8ab4ff] }, 'star', ['railgun_constellation', 'portal_launcher_constellation']);
  G({ shape: 'gear', c: [0xc8a030, 0x6b4a2c], min: 0.07 }, 'gears', ['coilgun_clockwork', 'rpd_clockwork_belt', 'grenade_launcher_cuckoo']);
  G({ shape: 'pixeltrail', c: [0xa04bff, 0x2bf0ff], min: 0.06 }, 'cyber', ['ak20_glitched_reality']);
  G({ shape: 'bolt', c: [0xffc531, 0xc4182a], k: 1.2 }, null, ['ak20_phoenix_reign']);
  G({ shape: 'tentacle', c: [0xa83a9f, 0xf2c6e8], min: 0.07, k: 1.2 }, 'ink', ['harpoon_octopus']);
  G({ shape: 'cube', c: [0xe74c3c, 0x2ecc71] }, 'pixel', ['p90_rubiks_cube']);
  G({ shape: 'shard', c: [0xb0b8ff, 0x6a6aff] }, 'star', ['ak20_hyperspace', 'deagle_phantom', 'burst_cannon_phantom', 'deagle_glitch']);
  G({ shape: 'drop', c: [0x2a9fd8, 0xffffff], min: 0.1 }, 'splash', ['gl_water_balloon']);
  G({ shape: 'dart', c: [0xf2e63a, 0xf07a1c] }, 'foam', ['ak20_nerf_elite']);
  G({ shape: 'leaf', c: [0xc8782a, 0x8a5a1a] }, 'crumbs', ['sg8_leaf_blower']);
  G({ shape: 'ball', c: [0xff4a3a, 0xffd0a0], k: 1 }, 'confetti', ['revolver_cap_gun']);
  G({ shape: 'ball', c: [0xff9a5a, 0xffe0c0] }, 'foam', ['mp40_hair_dryer']);
  G({ shape: 'cube', c: [0xf2c14e, 0xd89a2a] }, 'crumbs', ['crossbow_mousetrap']);
  G({ shape: 'needle', c: [0xe8c066, 0x8a5a2a] }, 'crumbs', ['mauser_broom']);
  G({ shape: 'ball', c: [0xdff6ff, 0xff9ad0], min: 0.075 }, 'foam', ['five_seven_soap']);
  G({ shape: 'disc', c: [0x1a1a1a, 0xffffff] }, 'crumbs', ['garand_hockey_stick']);
  G({ shape: 'ball', c: [0xf1c40f, 0xffffff] }, 'pixel', ['amr_pool_net']);
  G({ shape: 'orb', c: [0xffb040, 0xff7a1a] }, null, ['duelist_candlestick']);
  G({ shape: 'ball', c: [0xfff3d0, 0xe8d8b0], min: 0.075 }, 'crumbs', ['snub_revolver_egg_timer']);
  G({ shape: 'disc', c: [0xd7261e, 0xffffff], min: 0.08 }, 'crumbs', ['traffic_stop_sign']);
  G({ shape: 'orb', c: [0xb08aff, 0xff6ad8] }, 'music', ['storm_bloom_plasma_globe']);
  G({ shape: 'ball', c: [0x6a7078, 0x9aa4aa] }, 'crumbs', ['desert_eagle_flintlock']);
  G({ shape: 'drop', c: [0x66ccff, 0xff9a2a] }, 'water', ['plasma_carbine_fishbowl', 'paintball_fishbowl']);
  G({ shape: 'needle', c: [0xc8d0d6, 0xff4a6a] }, 'paper', ['lancer_fencing_foil']);
  G({ shape: 'shard', c: [0xff6ad8, 0x6ad8ff] }, 'star', ['prism_launcher_kaleidoscope']);
  G({ shape: 'ball', c: [0xff4fa8, 0xffe14a] }, 'confetti', ['gunslinger_confetti', 'flare_party_popper']);
  G(null, null, ['ak20_ak47_wood', 'ak20_aks74u', 'rpd_m249'], 0xffa83a);
  G(null, null, ['burst_m4a1', 'm4a1_arena_hk416', 'vector_mp5', 'flechette_bullpup', 'aug'], 0xff5a3a);
  G(null, null, ['srx_dragunov', 'srx_m24', 'm1_garand_fal', 'lever_winchester94', 'sg8_remington870', 'revolver_python', 'pistol_m9', 'grenade_launcher_mgl', 'flamethrower_m2', 'akimbo_1911', 'akimbo_micro_uzi', 'machine_pistol_uzi'], 0xffc060);
}

// How they move: reload, inspect, entrance.
Object.assign(SKIN_FX, {
  sg8_twin_paradox: { inspectOwnRoll:true, inspect:[
    K(.22,{px:-.11,py:.05,pz:-.16,ry:.53,rz:.12}), K(.53,{px:-.11,py:.06,pz:-.18,ry:.84,rz:.27}),
    K(.83,{px:-.09,py:.04,pz:-.13,ry:.57,rz:.08}), K(1,{})] },
  crossbow_axiom: { inspectOwnRoll:true, inspect:[
    K(.20,{px:-.10,py:.04,pz:-.15,ry:.55,rz:.12}), K(.48,{px:-.13,py:.05,pz:-.16,ry:.64,rz:-.07}),
    K(.77,{px:-.10,py:.05,pz:-.15,ry:.28,rz:.14}), K(1,{})] },
  rpg_cardboard_calamity:{equip:'draw',equipMs:610,equipSfx:['rustle','tap']},
  minigun_budget_cuts:{equip:'draw',equipMs:680,equipSfx:['brush','click']},
  revolver_banana_split:{equip:'draw',equipMs:530,equipSfx:['rip','tap'],
    reload:_fxR([K(.26,{px:-.05,py:.028,pz:-.10,rx:.28,ry:-.55,rz:.24}),
      K(.76,{px:-.05,py:.028,pz:-.10,rx:.28,ry:-.55,rz:.24}),K(1,{})],[],[[.28,'rip'],[.89,'snapin']])},
  ak20_missing_texture:{equip:'draw',equipMs:580,equipSfx:['glitchsfx','click']},
  throwing_knives_moms_slipper:{equip:'draw',equipMs:490,equipSfx:['brush','tap'],
    reload:_fxR(RELOAD_KEYS.throwing_knives,[],[[.36,'rustle'],[.78,'tap']])},
  hand_cannon_certified_brick:{equip:'draw',equipMs:615,equipSfx:['tap','clack']},
  ak20_carrot47:{inspectMs:2700,inspect:[K(.23,{px:-.11,py:.075,pz:-.35,ry:-.91,rz:.24}),
    K(.49,{px:-.13,py:.12,pz:-.21,rx:.19,ry:-1.32,rz:.30}),K(.72,{px:-.12,py:.063,pz:-.37,ry:-1.12,rz:.20}),K(1,{})]},
  srx_french_warfare:{inspectMs:3100,inspectFrameWidth:.31,inspect:[K(.24,{px:-.17,py:.020,pz:-.45,ry:-.89,rz:.08}),
    K(.74,{px:-.17,py:.025,pz:-.49,ry:-1.10,rz:.09}),K(1,{})]},
  flamethrower_moms_hair_dryer:{inspectMs:2700,inspect:[K(.25,{px:-.13,py:.030,pz:-.34,ry:-1.10,rz:.10}),
    K(.81,{px:-.13,py:.035,pz:-.34,ry:-1.18,rz:.16}),K(1,{})]},
  duelist_checkmate:{
    equip:'draw',equipMs:740,equipSfx:['click','clack'],equipBeats:[[.54,'clink']],
    inspectMs:5300,inspectFrameWidth:.235,
    inspect:[K(.19,{px:-.13,py:-.015,pz:-.44,rx:-.10,ry:-.97,rz:.11}),
      K(.46,{px:-.13,py:-.019,pz:-.43,rx:-.10,ry:-1.12,rz:.14}),
      K(.77,{px:-.13,py:-.020,pz:-.44,rx:-.09,ry:-1.06,rz:.11}),
      K(.92,{px:-.08,py:-.012,pz:-.27,rx:-.06,ry:-.73,rz:.07}),K(1,{})],
    reload:{..._fxR([K(.18,{px:-.056,py:.025,pz:-.095,rx:-.22,ry:-.52,rz:.17}),
      K(.71,{px:-.056,py:.025,pz:-.095,rx:-.22,ry:-.52,rz:.17}),K(1,{})],
      [],[[.16,'slideout'],[.56,'clink'],[.90,'snapin']]),freePose:true},
  },
  amr_cerberus:{
    equip:'build',equipMs:850,equipSfx:['slideout','clack'],
    inspectMs:4600,inspectFrameWidth:.46,
    inspect:[K(.19,{px:-.20,py:.025,pz:-.58,rx:.12,ry:-1.12,rz:.14}),
      K(.45,{px:-.20,py:.025,pz:-.60,rx:.10,ry:-1.21,rz:.09}),
      K(.67,{px:-.18,py:.035,pz:-.60,rx:.15,ry:-1.16,rz:.07}),
      K(.86,{px:-.18,py:.030,pz:-.56,rx:.11,ry:-1.06,rz:.09}),K(1,{})],
  },
  aug:                  { sound: _fxS('auto_blast', .22, .075, 0, 0, { action:'water_smg', tail:.18 }) },
  ak20_twin_barrel:     { sound: _fxS('auto_blast', .24, .08, 0, 0, { action:'water_rifle', double:true }) },
  ak20_swarm_rifle:     { sound: _fxS('energy', .26, .10, 1400, 600) },
  pistol_spy:           { sound: _fxS('pfft', .26, .06, 900, 300) },
  pistol_fart_gun:      { sound: _fxS('fart', .46, .28, 96, 58) },
  sg8_singularity:       { sound: _fxS('cosmic', .58, .24, 180, 44),
    reload: _fxR(RELOAD_KEYS.sg8, (RELOAD_PROPS.sg8 || []).map(e => e.k === 'shell' ? Object.assign({}, e, { k: 'soul' }) : e), [[.24,'singularity']], 'chime'),
    equip: 'blackhole', equipMs: 1100, equipSfx: ['singularity', 'chime'] },
  ak20_ak47_wood:       { sound: _fxS('auto_blast', .27, .09, 0, 0, { action:'rifle', tail:.25 }) },
  burst_m4a1:           { sound: _fxS('auto_blast', .21, .07, 0, 0, { action:'water_smg', tail:.18 }) },
  flechette_bullpup:    { sound: _fxS('crack', .34, .10, 0, 0, { action:'rifle', tail:.40 }) },
  vector_mp5:           { sound: _fxS('auto_blast', .18, .07, 0, 0, { action:'slide' }) },
  rpd_m249:             { sound: _fxS('auto_blast_heavy', .32, .11, 0, 0, { action:'water_belt', tail:.40 }) },
  lever_winchester94:   { sound: _fxS('rifle', .46, .10, 0, 0, { action:'bolt', tail:.70 }) },
  pistol_m9:            { sound: _fxS('pistol', .30, .12, 0, 0, { action:'slide', tail:.15 }) },
  sg8_remington870:     { sound: _fxS('boom', .60, .22, 0, 0, { action:'shotgun', tail:.70 }) },
  srx_dragunov:         { sound: _fxS('crack', .62, .18, 0, 0, { action:'rifle', tail:1.10 }) },
  revolver_python:      { sound: _fxS('heavy', .44, .14, 0, 0, { action:'revolver', tail:.50 }) },
  grenade_launcher_mgl: { sound: _fxS('thump', .40, .24, 140, 55, { action:'single' }) },
  flamethrower_m2:      { sound: _fxS('flamethrower', .28, .22, 80, 50) },
  // the five that joined Gen 1 in 214c7aa came in with the gun's own voice, the only real guns in their case without one
  ak20_aks74u:          { sound: _fxS('auto_blast', .26, .075, 0, 0, { action:'rifle', tail:.20 }) },   // a short AK: sharper, less tail
  m4a1_arena_hk416:     { sound: _fxS('auto_blast', .22, .075, 0, 0, { action:'rifle', tail:.20 }) },   // an M4 with a piston
  m1_garand_fal:        { sound: _fxS('crack', .48, .12, 0, 0, { action:'rifle', tail:.55 }) },   // semi-auto 7.62
  srx_m24:              { sound: _fxS('crack', .66, .20, 0, 0, { action:'bolt', tail:1.20 }) },   // bolt-action 7.62, after the Dragunov
  ak20_field_radio: { sound: _fxS('rip', .24, .08, 2200, 5200) },
  ak20_nerf_elite: { sound: _fxS('pop', .26, .10, 300, 120),
    reload: _fxR(_RK.under(), [RP(.30,'drum'), RP(.58,'drum','arrive')], null, 'click') },
  gl_water_balloon: { sound: _fxS('pop', .30, .16, 220, 90),
    reload: _fxR(_RK.top(), [.30,.36,.42,.48,.54,.60].map(t => RP(t,'balloon','arrive',1,'breech')), null, 'click') },
  vector_bubble_blaster: { sound: _fxS('bubblegun', .20, .07, 420, 980),
    reload: _fxR(RELOAD_KEYS.vector, [RP(.30,'refill'), RP(.54,'refill','arrive'), RP(.66,'bubble','eject',4,'muzzle')], [[.34,'glug']], 'bloop'),
    equip: 'fill', equipMs: 900, equipSfx: ['pour', 'bloop'] },
  sg8_leaf_blower: { sound: _fxS('whirr', .30, .16, 180, 90),
    reload: _fxR(_RK.front(), [.32,.40,.48,.56].map(t => RP(t,'leaf','arrive',1,'muzzle')), [[.20,'whirr']]) },
  burst_staple_gun: { sound: _fxS('clatter', .30, .05, 1300, 600),
    reload: _fxR(_RK.under(), [RP(.56,'staples','arrive')], [[.30,'slideout']], 'snapin') },
  minigun_salad_spinner: { sound: _fxS('whirr', .28, .09, 320, 260),
    reload: _fxR(_RK.top(), [.30,.37,.44,.51,.58].map(t => RP(t,'lettuce','arrive',1,'breech')), null, 'whirr') },
  revolver_cap_gun: { sound: _fxS('snap', .30, .03, 3200, 1800),
    reload: _fxR(RELOAD_KEYS.revolver, [RP(.50,'caps','arrive',1,'breech')], [[.24,'click']], 'click') },
  mp40_hair_dryer: { sound: _fxS('whirr', .24, .10, 520, 480),
    reload: _fxR(_RK.rear(), [RP(.30,'plug','eject',1,'rear'), RP(.56,'plug','arrive',1,'rear')], null, 'hum') },
  air_rifle_bike_pump: { sound: _fxS('hiss', .30, .12, 2600, 0),
    reload: _fxR(_RK.pump(3), null, [[.14,'pump'],[.36,'pump'],[.58,'pump']], 'hiss') },
  arc_rifle_jumper_cables: { sound: _fxS('arc', .30, .10, 620, 240),
    reload: _fxR(_RK.under(), [RP(.30,'battery'), RP(.58,'battery','arrive')], [[.66,'click'],[.72,'click']], 'buzz') },
  vector_label_maker: { sound: _fxS('zip', .22, .06, 1800, 3400),
    reload: _fxR(_RK.top(), [RP(.30,'tape','eject',1,'breech'), RP(.58,'tape','arrive',1,'breech')], null, 'beep') },
  srx_telescope: { sound: _fxS('sparkle', .24, .30, 1760, 0),
    reload: _fxR(_RK.front(), [RP(.36,'lenscap','arrive',1,'muzzle'), RP(.62,'lenscap','eject',1,'muzzle')], [[.48,'squeak']]) },
  nail_gun_hot_glue: { sound: _fxS('splat', .22, .08, 180, 90),
    reload: _fxR(_RK.rear(), [RP(.54,'gluestick','arrive',1,'rear')], [[.48,'squeak'],[.70,'click']]) },
  rpd_sewing_machine: { sound: _fxS('clatter', .24, .04, 900, 500),
    reload: _fxR(_RK.crank(2), [RP(.20,'spool','eject',1,'breech'), RP(.40,'spool','arrive',1,'breech')], [[.60,'whirr']], 'click') },
  deagle_banana: { sound: _fxS('splat', .30, .10, 240, 110),
    reload: _fxR(_RK.front(), [RP(.30,'peel','eject',1,'breech'), RP(.58,'banana','arrive')], [[.28,'rip']]) },
  glock18_water_pistol: { sound: _fxS('squirt', .22, .06, 1400, 900),
    reload: _fxR(_RK.top(), [.32,.38,.44,.50].map(t => RP(t,'drop','arrive',1,'breech')), [[.30,'glug']], 'click') },
  m1911_hair_brush: { sound: _fxS('swish', .26, .10, 3000, 1200),
    reload: _fxR(_RK.under(), [RP(.34,'hairball','eject')], [[.26,'brush'],[.44,'brush']]) },
  mg42_accordion: { sound: _fxS('reed', .26, .10, 392, 494),
    reload: _fxR(_RK.pump(2), [.40,.50,.60].map(t => RP(t,'note','arrive',1,'breech')), [[.20,'wheeze'],[.46,'wheeze']], 'chord') },
  rpg_carrot: { sound: _fxS('thwack', .34, .12, 180, 70),
    reload: _fxR(_RK.front(), [RP(.56,'carrot','arrive',1,'muzzle')], [[.30,'crunch']]) },
  bazooka_tuba: { sound: _fxS('toot', .34, .22, 87, 82),
    reload: _fxR(_RK.tune(), [RP(.50,'note','arrive',1,'breech'), RP(.62,'note','arrive',1,'breech')],
      [[.30,'click'],[.36,'click'],[.42,'click']], 'lowchord') },
  barrett_pressure_washer: { sound: _fxS('hiss', .36, .16, 1800, 0),
    reload: _fxR(_RK.rear(), [RP(.30,'coupling','eject',1,'rear'), RP(.54,'coupling','arrive',1,'rear')], [[.60,'click']], 'hiss') },
  sawed_off_salt_pepper: { sound: _fxS('grind', .30, .14, 2600, 1400),
    reload: _fxR(_RK.top(), [RP(.40,'grain','arrive',6,'breech')], [[.40,'rattle']]) },
  crossbow_ruler_band: { sound: _fxS('twang', .28, .12, 260, 120),
    reload: _fxR(_RK.front(), [RP(.50,'band','arrive',1,'muzzle')], [[.56,'boing']]) },
  mauser_broom: { sound: _fxS('swish', .30, .16, 1800, 500),
    reload: _fxR(_RK.dip(), [RP(.40,'dust','eject',1,'muzzle')], [[.30,'brush'],[.46,'brush']]) },
  flare_party_popper: { sound: _fxS('popper', .34, .08, 1200, 300),
    reload: _fxR(_RK.front(), [RP(.30,'popper','eject',1,'muzzle'), RP(.56,'popper','arrive')]) },
  cycler_walkie_talkie:        { sound: _fxS('beep', .22, .06, 1800, 1200) },
  lancer_fencing_foil:         { sound: _fxS('shing', .28, .12, 3200, 1800) },
  arc_torrent_cord_reel:       { sound: _fxS('arc', .28, .10, 700, 260) },
  mortar_rifle_mailing_tube:   { sound: _fxS('pop', .32, .14, 260, 100) },
  prism_launcher_kaleidoscope: { sound: _fxS('sparkle', .24, .30, 1760, 0) },
  shockwave_launcher_boombox:  { sound: _fxS('thump', .40, .20, 120, 50, { action:'single' }) },
  twin_ar_toaster:             { sound: _fxS('pop', .28, .10, 400, 160) },
  storm_cannon_vacuum:         { sound: _fxS('whirr', .30, .14, 260, 200) },
  sticker_blaster_hole_punch:  { sound: _fxS('snap', .26, .04, 2400, 1200) },
  swarm_rifle_bee_smoker:      { sound: _fxS('pfft', .24, .09, 800, 300) },
  taser_hand_mixer: { sound: _fxS('whirr', .26, .12, 420, 380),
    reload: _fxR(_RK.front(), [RP(.30,'beater','eject',2,'muzzle'), RP(.54,'beater','arrive',2,'muzzle')], [[.62,'click']], 'whirr') },
  hkmp7_power_drill: { sound: _fxS('whirr', .28, .08, 680, 520),
    reload: _fxR(_RK.under(), [RP(.30,'battery'), RP(.58,'battery','arrive')], null, 'whirr') },
  five_seven_soap: { sound: _fxS('squirt', .20, .07, 700, 400),
    reload: _fxR(_RK.top(), [RP(.46,'refill','arrive',1,'breech'), RP(.60,'bubble','eject',3,'breech')], null, 'bloop') },
  garand_hockey_stick: { sound: _fxS('thwack', .36, .08, 220, 80),
    reload: _fxR(_RK.front(), [RP(.52,'puck','arrive',1,'muzzle')], [[.30,'tap'],[.40,'tap']]) },
  potato_cannon_crisp_tube: { sound: _fxS('crunch', .30, .12, 2400, 1200),
    reload: _fxR(_RK.top(), [.30,.37,.44,.51,.58].map(t => RP(t,'crisp','arrive',1,'breech')), null, 'plop') },
  foam_cannon_extinguisher: { sound: _fxS('hiss', .30, .20, 1200, 0),
    reload: _fxR(_RK.under(), [RP(.56,'pin','arrive',1,'breech')], [[.30,'hiss'],[.64,'click']]) },
  paintball_gumball: { sound: _fxS('rattle', .28, .10, 1800, 1400),
    reload: _fxR(_RK.top(), [RP(.30,'coin','arrive',1,'breech'), RP(.46,'gumball','arrive',5,'breech')], [[.36,'dial']]) },
  harpoon_selfie_stick: { sound: _fxS('shutter', .28, .08, 2000, 1200),
    reload: _fxR(_RK.pump(1), null, [[.30,'shutter'],[.62,'shutter']], 'beep') },
  flamethrower_bbq_lighter: { sound: _fxS('flame', .20, .12, 140, 80),
    reload: _fxR(_RK.under(), [RP(.52,'canister','arrive')], [[.58,'hiss']], 'click') },
  hand_cannon_megaphone: { sound: _fxS('siren', .28, .22, 600, 1200),
    reload: _fxR(_RK.under(), [RP(.30,'cell','eject',2), RP(.56,'cell','arrive',2)], null, 'beep') },
  boomstick_binoculars: { sound: _fxS('zip', .26, .10, 800, 2000),
    reload: _fxR(_RK.tune(), [RP(.56,'lenscap','arrive',2,'muzzle')], [[.30,'dial']]) },
  dart_gun_milkshake: { sound: _fxS('pthew', .26, .08, 1600, 500),
    reload: _fxR(_RK.top(), null, [[.30,'slurp'],[.56,'slurp']], 'bloop') },
  signal_pistol_bike_horn: { sound: _fxS('honk', .34, .18, 370, 360),
    reload: _fxR(_RK.pump(2), null, [[.30,'squeak'],[.56,'squeak']], 'honk') },
  shorty_hair_clippers: { sound: _fxS('buzz', .24, .12, 120, 120),
    reload: _fxR(_RK.front(), [RP(.30,'comb','eject',1,'muzzle'), RP(.54,'comb','arrive',1,'muzzle')], null, 'buzz') },
  machine_pistol_tape_gun: { sound: _fxS('rip', .24, .08, 2200, 5200),
    reload: _fxR(_RK.top(), [RP(.30,'tape','eject',1,'breech'), RP(.56,'tape','arrive',1,'breech')], null, 'rip') },
  railgun_oblivion: { sound: _fxS('cosmic', .50, .22, 150, 40), equip: 'blackhole', equipMs: 1100, equipSfx: ['singularity', 'chime'],
    reload: _fxR(_RK.under(), [RP(.30,'cell','eject',1,'breech'), RP(.58,'cell','arrive',1,'breech')], [[.28,'slideout'],[.60,'snapin']], 'chime') },
  sawed_off_baguette: { sound: _fxS('crunch', .36, .10, 900, 1500), equip: 'inflate', equipMs: 1000, equipSfx: ['inflate', null],
    reload: _fxR(_RK.front(), [RP(.30,'crisp','eject',2,'breech'), RP(.56,'crisp','arrive',2,'breech')], [[.40,'rustle']], 'tap') },
  freeze_gun_lava_lamp: { sound: _fxS('squirt', .30, .09, 380, 140), equip: 'fill', equipMs: 900, equipSfx: ['pour', 'bloop'],
    reload: _fxR(_RK.under(), [RP(.30,'bubble','eject',3,'muzzle'), RP(.56,'refill','arrive')], [[.34,'glug'],[.62,'bloop']], 'bloop') },
  cycler_smartphone: { sound: _fxS('beep', .22, .06, 1568, 2093), equip: 'pixelate', equipMs: 800, equipSfx: ['bleep', null],
    reload: _fxR(_RK.under(), [RP(.30,'battery'), RP(.58,'battery','arrive')], [[.45,'beep']], 'ding') },
  mk44_keytar: { sound: _fxS('synth', .24, .09, 523, 659),
    reload: _fxR(_RK.tune(), [.40,.50,.60].map(t => RP(t,'note','arrive',1,'breech')), null, 'chord') },
  amr_pool_net: { sound: _fxS('splash', .34, .18, 500, 200),
    reload: _fxR(_RK.dip(), [RP(.56,'leaf','eject',2,'muzzle')], [[.36,'splat']]) },
  laser_pointer_flashlight: { sound: _fxS('snap', .20, .02, 2600, 1400),
    reload: _fxR(_RK.rear(), [RP(.30,'cell','eject',2,'rear'), RP(.54,'cell','arrive',2,'rear')], null, 'click') },
  duelist_candlestick: { sound: _fxS('flame', .18, .10, 220, 120),
    reload: _fxR(_RK.front(), [RP(.30,'candle','eject',1,'muzzle'), RP(.56,'candle','arrive',1,'muzzle')], [[.66,'strike']]) },
  gau19_pipe_organ: { sound: _fxS('organ', .24, .14, 131, 196),
    reload: _fxR(_RK.pump(3), [.40,.50,.60].map(t => RP(t,'note','arrive',1,'breech')), [[.20,'wheeze']], 'chord') },
  m134_lawn_sprinkler: { sound: _fxS('sprinkle', .26, .09, 4200, 2600),
    reload: _fxR(_RK.rear(), [RP(.54,'coupling','arrive',1,'rear')], [[.60,'hiss']], 'sprinkle') },
  auto_revolver_rotary_phone: { sound: _fxS('ring', .24, .18, 1300, 1560),
    reload: _fxR(RELOAD_KEYS.auto_revolver, null, [[.30,'dial'],[.52,'dial']], 'ding') },
  auto_revolver_machine:{reload:_fxR(RELOAD_KEYS.auto_revolver,RELOAD_PROPS.auto_revolver)},
  snub_revolver_egg_timer: { sound: _fxS('ding', .30, .40, 2100, 0),
    reload: _fxR(_RK.crank(2), null, [[.20,'ticking'],[.50,'ticking']], 'ding') },
  boombow_harp: { sound: _fxS('pluck', .30, .40, 392, 588),
    reload: _fxR(_RK.tune(), null, [[.30,'gliss']]) },
  glassmaker_squeegee: { sound: _fxS('squeak', .24, .10, 1400, 2100),
    reload: _fxR(_RK.dip(), [RP(.60,'drop','eject',3,'muzzle')], [[.34,'splat']]) },
  machine_revolver_projector: { sound: _fxS('clatter', .20, .04, 700, 500),
    reload: _fxR(RELOAD_KEYS.machine_revolver, [RP(.28,'reel','eject',1,'breech'), RP(.54,'reel','arrive',1,'breech')], null, 'whirr') },
  painter_beam_roller: { sound: _fxS('splat', .24, .10, 200, 100),
    reload: _fxR(_RK.dip(), [RP(.56,'paint','eject',1,'muzzle')], [[.36,'splat']]) },
  seismic_pogo_stick: { sound: _fxS('boing', .36, .30, 180, 520),
    reload: _fxR(_RK.bounce(3), null, [[.14,'boing'],[.37,'boing'],[.60,'boing']]) },
  traffic_stop_sign: { sound: _fxS('whistle', .30, .16, 2800, 2600),
    reload: _fxR(_RK.flourish(), null, [[.30,'whistle']]) },
  switchblade_pocket_knife: { sound: _fxS('shing', .26, .12, 4200, 2400),
    reload: _fxR(_RK.tune(), null, [[.24,'click'],[.36,'click'],[.52,'click'],[.66,'click']], 'click') },
  frost_blaster_window_ac: { sound: _fxS('aircon', .22, .18, 900, 180),
    reload: _fxR(_RK.top(), [RP(.30,'filter','eject',1,'breech'), RP(.56,'filter','arrive',1,'breech')], null, 'hum') },
  pistol_emoticon:  { sound: _fxS('type', .26, .03, 1800, 0), reload: _emoReload() },
  srx_emoticon:     { sound: _fxS('type', .34, .03, 1100, 0, { bell:true }), reload: _emoReload() },
  sg8_emoticon:     { sound: _fxS('type', .32, .03, 1300, 0, { n:3 }), reload: _emoReload() },
  minigun_emoticon: { sound: _fxS('type', .22, .02, 2000, 0), reload: _emoReload() },
  ak20_hyperspace: { sound: _fxS('crystal', .26, .16, 1760, 0),
    reload: _fxR(RELOAD_KEYS.ak20, [RP(.30,'shard'), RP(.56,'shard','arrive'), RP(.74,'shard','eject',1,'breech')], null, 'chime'),
    equip: 'assemble', equipMs: 1100, equipSfx: ['crystal', 'chime'] },
  pistol_origami: { sound: _fxS('paper', .26, .06, 1800, 4200),
    reload: _fxR(_RK.under(), [RP(.30,'paper'), RP(.56,'paper','arrive')], [[.64,'fold']]),
    equip: 'unfold', equipMs: 850, equipSfx: ['fold', 'click'] },
  xm7_bricks: { sound: _fxS('clatter', .26, .05, 2200, 900),
    reload: _fxR(RELOAD_KEYS.xm7, [RP(.31,'brick'), RP(.58,'brick','arrive')], null, 'snapin'),
    equip: 'build', equipMs: 900, equipSfx: ['brick', 'snapin'] },
  sg8_portal: { sound: _fxS('warp', .34, .20, 160, 900),
    equip: 'warp', equipMs: 900, equipSfx: ['warp', 'chime'] },
  p90_quantum_scanner: { sound: _fxS('beep', .24, .07, 2600, 1800),
    reload: _fxR(_RK.under(), [RP(.30,'battery'), RP(.58,'battery','arrive')], null, 'beep'),
    equip: 'warp', equipMs: 760, equipSfx: ['warp', 'beep'] },
  vector_brick_labeler: { sound: _fxS('zip', .23, .06, 1800, 3400),
    reload: _fxR(_RK.top(), [RP(.30,'tape','eject',1,'breech'), RP(.58,'tape','arrive',1,'breech')], null, 'beep'),
    equip: 'build', equipMs: 820, equipSfx: ['brick', 'snapin'] },
  firework_showman: { sound: _fxS('cork', .42, .08, 900, 120),
    reload: _fxR(_RK.shake(8, .24), [RP(.88,'cork','arrive',1,'muzzle')], [[.40,'fizz'],[.86,'squeak']]),
    equip: 'spin', equipMs: 780, spinTurns: 1, equipSfx: ['whoosh', 'cork'] },
  freeze_hyperslush: { sound: _fxS('squirt', .25, .14, 1100, 520),
    reload: _fxR(_RK.top(), [RP(.32,'ice','arrive',1,'breech'), RP(.42,'ice','arrive',1,'breech'),
      RP(.52,'ice','arrive',1,'breech'), RP(.60,'refill','arrive',1,'breech')], [[.70,'whirr']], 'chime'),
    equip: 'assemble', equipMs: 980, equipSfx: ['crystal', 'chime'] },
  railgun_portal_detector: { sound: _fxS('beep', .25, .12, 1320, 1760),
    reload: _fxR(_RK.under(), [RP(.30,'cell','eject',2), RP(.56,'cell','arrive',2)], null, 'beep'),
    equip: 'warp', equipMs: 880, equipSfx: ['warp', 'beep'] },
  shorty_buzzdraw: { sound: _fxS('buzz', .25, .12, 120, 120),
    reload: _fxR(_RK.front(), [RP(.30,'comb','eject',1,'muzzle'), RP(.54,'comb','arrive',1,'muzzle')], null, 'buzz'),
    equip: 'assemble', equipMs: 720, equipSfx: ['whirr', 'click'] },
  snub_gunslinger: { sound: _fxS('heavy', .42, .14, 0, 0, { action:'revolver', tail:.70 }),
    equip: 'spin', equipMs: 900, spinTurns: 2, equipSfx: ['whoosh', 'cock'] },
  storm_bloom_plasma_globe: { sound: _fxS('arc', .34, .18, 1300, 260),
    equip: 'strike', equipMs: 800, equipSfx: ['thunder', null],
    // the globe lifts off its collar, a fresh lit cell goes in underneath, and it is set back down humming
    reload: _fxR([K(.10,{py:.05,rx:.35,hy:-.04}),
      K(.24,{py:.07,rx:.55,hx:.04,hy:.06,hz:-.10,hr:-.5}),
      K(.38,{py:.07,rx:.55,hy:.08,hz:-.12,ay:.07}),
      K(.54,{py:.07,rx:.55,hy:.08,hz:-.12,ay:.11}),
      K(.70,{py:.06,rx:.50,hy:.05,hz:-.10,ay:.01}),
      K(.86,{py:.03,rx:.20,hz:-.02}), K(.95,{py:.01})],
      [RP(.30,'cell','eject',1,'breech'), RP(.52,'cell','arrive',1,'muzzle')], [[.34,'click'],[.66,'buzz']], 'buzz') },
  cyroclasm_snow_globe: { sound: _fxS('crystal', .30, .45, 1568, 2349),
    equip: 'inflate', equipMs: 1000, equipSfx: ['inflate', 'chime'],
    // turned upside down, then shaken until it blizzards, and set right again
    reload: _fxR([K(.08,{py:.05,rx:.10}),
      K(.20,{py:.08,rx:-1.20,rz:.12,hy:-.08,hz:-.02,hr:.4}),
      K(.30,{py:.09,rx:-1.30,rz:-.26,hy:.02}), K(.38,{py:.07,rx:-1.10,rz:.28,hy:-.02}),
      K(.46,{py:.09,rx:-1.30,rz:-.28,hy:.02}), K(.54,{py:.07,rx:-1.10,rz:.26,hy:-.02}),
      K(.62,{py:.09,rx:-1.30,rz:-.24,hy:.02}),
      K(.78,{py:.06,rx:-.30,rz:.04}), K(.92,{py:.01,rx:.04})],
      [RP(.64,'ice','arrive',1,'muzzle')], [[.30,'clink'],[.46,'clink'],[.62,'clink']], 'chime') },
  p90_rubiks_cube: { sound: _fxS('rattle', .26, .06, 2200, 900),
    equip: 'build', equipMs: 900, equipSfx: ['brick', 'snapin'],
    // the off hand turns the top layer a quarter at a time: four clicks, and it is back where it began
    reload: _fxR([K(.08,{py:.05,rx:.15,rz:-.20}),
      K(.20,{py:.06,rx:.20,rz:-.25,hx:.03,hy:.06,hz:-.08,hr:-.3}),
      // each quarter is a held beat then a quick snap, so it clicks round instead of spinning like a fan
      K(.29,{py:.06,rx:.20,rz:-.25,hx:.04,hy:.05,hz:-.08,ary:0}),
      K(.33,{py:.06,rx:.20,rz:-.25,hx:.03,hy:.06,hz:-.08,ary:1.5708}),
      K(.41,{py:.06,rx:.20,rz:-.25,hx:.04,hy:.05,hz:-.08,ary:1.5708}),
      K(.45,{py:.06,rx:.20,rz:-.25,hx:.03,hy:.06,hz:-.08,ary:3.1416}),
      K(.53,{py:.06,rx:.20,rz:-.25,hx:.04,hy:.05,hz:-.08,ary:3.1416}),
      K(.57,{py:.06,rx:.20,rz:-.25,hx:.03,hy:.06,hz:-.08,ary:4.7124}),
      K(.65,{py:.06,rx:.20,rz:-.25,hx:.04,hy:.05,hz:-.08,ary:4.7124}),
      K(.69,{py:.06,rx:.20,rz:-.25,hx:.03,hy:.06,hz:-.08,ary:6.2832}),
      K(.82,{py:.04,rx:.10,rz:-.10,ary:6.2832}), K(.9995,{py:.0,ary:6.2832})],
      null, [[.33,'click'],[.45,'click'],[.57,'click'],[.69,'click']], 'ding') },
  railgun_tuning_fork: { sound: _fxS('ring', .32, .90, 1046, 1046),
    equip: 'spin', equipMs: 900, equipSfx: ['whoosh', 'ding'],
    // struck on the palm and held to the ear, where a silver coin flips into the V
    reload: _fxR([K(.10,{py:.05,rx:.20,rz:.10,hy:-.05}),
      K(.26,{py:.08,rx:.55,rz:.45,hx:-.02,hy:.10,hz:-.04,hr:.6}),
      K(.36,{py:.05,rx:.10,rz:.30,hy:.04,hz:-.05}),
      K(.41,{py:.08,rx:.50,rz:.40,hy:.12}),
      K(.64,{py:.09,rx:.55,rz:.90,hy:.10,hz:-.02}),
      K(.82,{py:.04,rx:.20,rz:.20}), K(.94,{py:.01})],
      [RP(.46,'coin','arrive',1,'breech')], [[.38,'clink'],[.48,'ding']], 'ding') },
  desert_eagle_flintlock: { sound: _fxS('boom', .46, .34, 110, 45),
    // powder at the pan, a ball down the muzzle, three strokes of the ramrod -- and the hammer cocked at the end
    reload: _fxR([K(.10,{py:.04,rx:.55,rz:.30,hy:-.03}),
      K(.22,{py:.05,rx:.50,rz:.30,hx:.02,hy:-.14,hz:.03,hr:.5}),
      K(.34,{py:.05,rx:.45,rz:.28,hy:-.06,hz:.05}),
      K(.46,{py:.07,rx:.95,rz:.20,hy:.06,hz:-.12}),
      K(.54,{py:.07,rx:.95,hz:-.17}), K(.60,{py:.07,rx:.95,hz:-.05}),
      K(.66,{py:.07,rx:.95,hz:-.17}), K(.72,{py:.07,rx:.95,hz:-.05}),
      K(.78,{py:.05,rx:.40,hy:.02,hz:-.02}),
      K(.86,{py:.04,rx:.20,arx:.95}), K(.91,{py:.04,rx:.18,arx:.95}), K(.95,{py:.02,arx:0})],
      [RP(.34,'grain','arrive',1,'breech'), RP(.46,'ball','arrive',1,'muzzle')],
      [[.34,'rustle'],[.56,'tap'],[.62,'tap'],[.68,'tap'],[.88,'click']], 'click') },
  taser_jacobs_ladder: { sound: _fxS('zip', .30, .09, 400, 3800),
    equip: 'strike', equipMs: 800, equipSfx: ['thunder', null],
    // the knife switch: the off hand rises, throws it down, and the transformer hums up
    reload: _fxR([K(.10,{py:.05,rx:.10,rz:.15}),
      K(.24,{py:.05,rx:.12,rz:.15,hx:.06,hy:.12,hz:.03,hr:-.5}),
      K(.38,{py:.05,rx:.12,rz:.15,hx:.06,hy:-.14,hz:.03}),
      K(.46,{py:.06,rx:.14,rz:.15,hx:.05,hy:-.02}),
      K(.66,{py:.06,rx:.28,rz:.12}), K(.84,{py:.03,rx:.12}), K(.94,{py:.01})],
      [RP(.30,'plug','eject',1,'breech'), RP(.56,'plug','arrive',1,'breech')], [[.38,'click'],[.46,'buzz']], 'buzz') },
  flamethrower_dragon_lantern: { sound: _fxS('flame', .38, .24, 95, 55),
    equip: 'windup', equipMs: 900, equipSfx: ['windup', 'fireup'],
    // muzzle up, the jaw drops, a pearl goes in, the jaw shuts on it, and it breathes out
    reload: _fxR([K(.10,{py:.05,rx:.50,hz:-.03}),
      K(.28,{py:.07,rx:.95,hx:.02,hy:.10,hz:-.14,hr:-.5,arx:-.75}),
      K(.46,{py:.08,rx:1.00,hy:.12,hz:-.16,arx:-.80}),
      K(.58,{py:.07,rx:.95,hy:.08,hz:-.12,arx:-.80}),
      K(.64,{py:.06,rx:.90,arx:0}),
      K(.80,{py:.04,rx:.40,arx:0}), K(.94,{py:.01,rx:.05})],
      [RP(.46,'ball','arrive',1,'muzzle')], [[.30,'hiss'],[.64,'crunch'],[.76,'ignite']], 'ignite') },
  grenade_launcher_cuckoo: { sound: _fxS('toot', .30, .16, 740, 590),
    equip: 'slam', equipMs: 900, equipSfx: ['whoosh', null], equipBeats: [[.55, 'ding']],
    // wound by the chain: three tugs raise the weights, a round goes in the door, and the clock ticks on
    reload: _fxR([K(.10,{py:.05,rx:.15,hy:-.04}),
      K(.22,{py:.05,rx:.15,hx:.07,hy:-.12,hz:.05,hr:.5}),
      K(.30,{py:.05,rx:.15,hx:.07,hy:-.22,hz:.05,ay:.02}), K(.38,{py:.05,rx:.15,hx:.07,hy:-.12,hz:.05,ay:.02}),
      K(.46,{py:.05,rx:.15,hx:.07,hy:-.22,hz:.05,ay:.04}), K(.54,{py:.05,rx:.15,hx:.07,hy:-.12,hz:.05,ay:.04}),
      K(.62,{py:.05,rx:.15,hx:.07,hy:-.22,hz:.05,ay:.06}),
      K(.74,{py:.04,rx:.10,hy:-.04,ay:.06}), K(.90,{py:.01,ay:.0})],
      [RP(.62,'round','arrive',1,'muzzle')], [[.30,'tick'],[.46,'tick'],[.62,'tick'],[.82,'ticking']], 'ding') },
  javelin_katyusha: { equip: 'build', equipMs: 1000, equipSfx: ['whoosh', 'slam'], equipBeats: [[.7, 'click']] },
  p90_ppsh41: { equip: 'slam', equipMs: 900, equipSfx: ['whoosh', null], equipBeats: [[.55, 'slam']] },
  railgun_penteract: { equip: 'build', equipMs: 850, equipSfx: ['slideout', 'chime'], inspectMs: 5600,
    inspect: [K(.18, { px: -.04, py: .05, pz: -.16, rx: .50, ry: .30, rz: -.08 }),
      K(.88, { px: -.04, py: .05, pz: -.16, rx: .50, ry: .30, rz: -.08 }), K(.96, { rx: .1 }), K(1, {})] },
  minigun_ceiling_fan: { sound: _fxS('whirr', .28, .07, 700, 380),
    equip: 'spin', equipMs: 900, equipSfx: ['whoosh', 'ding'],
    // the light kit unscrewed, a fresh bulb dropped in, screwed back on, and two tugs on the pull chain
    reload: _fxR([K(.10,{py:.05,rx:-.10,rz:.10,hy:.02}),
      K(.22,{py:.06,rx:-.12,rz:.14,hx:.03,hy:.06,hz:.10,hr:-.4}),
      K(.40,{py:.06,rx:-.12,rz:.14,hy:.06,hz:.14,az:.05,arz:-3.1416}),
      K(.52,{py:.06,rx:-.12,rz:.14,hy:.06,hz:.14,az:.06,arz:-3.1416}),
      K(.64,{py:.06,rx:-.12,rz:.14,hy:.06,hz:.12,az:.01,arz:-6.2832}),
      K(.74,{py:.05,rx:.0,hx:.04,hy:-.14,hz:-.02,arz:-6.2832}),
      K(.84,{py:.04,rx:.0,hx:.04,hy:-.20,hz:-.02,arz:-6.2832}), K(.9995,{py:.01,arz:-6.2832})],
      [RP(.48,'candle','arrive',1,'breech')], [[.30,'squeak'],[.66,'squeak'],[.74,'click'],[.84,'click']], 'click') },
  crossbow_mousetrap: { sound: _fxS('snap', .38, .08, 2200, 500),
    equip: 'flip', equipMs: 900, equipSfx: ['whoosh', 'clink'],
    // the bar pulled up and back, a new slice of cheese on the catch, and set down very carefully
    reload: _fxR([K(.10,{py:.05,rx:.30,rz:.20,hy:-.04}),
      K(.24,{py:.06,rx:.40,rz:.24,hx:-.02,hy:-.16,hz:.04,hr:.5,arx:.5}),
      K(.40,{py:.06,rx:.40,rz:.24,hy:-.20,hz:.00,arx:.5}),
      K(.52,{py:.06,rx:.40,rz:.24,hy:-.14,hz:-.08,arx:.5}),
      K(.64,{py:.06,rx:.40,rz:.24,hy:-.06,hz:-.04,arx:.0}),
      K(.74,{py:.05,rx:.30,rz:.18,arx:-.2}), K(.90,{py:.01,arx:.0})],
      [RP(.46,'crisp','arrive',1,'muzzle')], [[.24,'click'],[.52,'rustle'],[.76,'snapin']], 'snapin') },
  lever_trombone: { sound: _fxS('toot', .34, .26, 233, 175),
    equip: 'flip', equipMs: 850, equipSfx: ['whoosh', 'clink'],
    // three long pulls out and in on the slide, the way a trombone actually warms up
    reload: _fxR([K(.10,{py:.05,rx:.20,hz:-.04}),
      K(.22,{py:.06,rx:.22,hx:-.02,hy:-.04,hz:-.20,hr:.3}),
      K(.34,{py:.06,rx:.22,hy:-.04,hz:-.30,az:-.10}), K(.44,{py:.06,rx:.22,hy:-.04,hz:-.20,az:.0}),
      K(.54,{py:.06,rx:.22,hy:-.04,hz:-.30,az:-.10}), K(.64,{py:.06,rx:.22,hy:-.04,hz:-.20,az:.0}),
      K(.74,{py:.06,rx:.22,hy:-.04,hz:-.30,az:-.10}), K(.84,{py:.04,rx:.12,hz:-.08,az:.0}), K(.94,{py:.01})],
      [], [[.34,'gliss'],[.54,'gliss'],[.74,'honk']], 'honk') },
  mp40_typewriter: { sound: _fxS('type', .34, .05, 1700, 0, { n: 3 }),
    equip: 'build', equipMs: 900, equipSfx: ['brick', 'snapin'],
    // the sheet pulled out and a clean one rolled in, a line of typing, and the bell
    reload: _fxR([K(.10,{py:.05,rx:.30,rz:-.30}),
      K(.24,{py:.06,rx:.34,rz:-.52,hx:.02,hy:.12,hz:-.04,hr:-.4}),
      K(.36,{py:.06,rx:.34,rz:-.54,hx:.02,hy:.16,hz:-.04,hr:-.4,ay:.05}),
      K(.50,{py:.06,rx:.34,rz:-.54,hx:.02,hy:.14,hz:-.04,hr:-.4}),
      K(.66,{py:.06,rx:.32,rz:-.48,hx:.02,hy:.08,hz:.04}),
      K(.80,{py:.05,rx:.24,rz:-.24,hy:.10,hz:.00}), K(.94,{py:.01})],
      [RP(.32,'paper','eject',1,'breech'), RP(.50,'paper','arrive',1,'breech')], [[.60,'typing'],[.82,'ding']], 'ding') },
  sg8_accordion: { sound: _fxS('reed', .34, .28, 196, 199),
    equip: 'unfold', equipMs: 850, equipSfx: ['fold', 'click'],
    // pulled out to full stretch, squeezed shut, and again, a shell in between
    reload: _fxR([K(.10,{py:.05,rx:.15,hz:-.04}),
      K(.22,{py:.06,rx:.18,hx:-.02,hy:-.02,hz:-.18,hr:.3}),
      K(.36,{py:.06,rx:.18,hy:-.02,hz:-.30,az:-.09}), K(.48,{py:.06,rx:.18,hy:-.02,hz:-.14,az:.01}),
      K(.60,{py:.06,rx:.18,hy:-.02,hz:-.30,az:-.09}), K(.72,{py:.06,rx:.18,hy:-.02,hz:-.14,az:.01}),
      K(.84,{py:.04,rx:.10,hz:-.06}), K(.94,{py:.01})],
      [RP(.48,'shell','arrive',2,'breech')], [[.36,'wheeze'],[.60,'wheeze'],[.74,'pump']], 'pump') },
  javelin_launcher_umbrella: { sound: _fxS('swish', .36, .30, 1600, 260),
    equip: 'unfold', equipMs: 850, equipSfx: ['fold', 'click'],
    // snapped open to shake the rain off, the tip cap lifted, a round pushed in, and furled again
    reload: _fxR([K(.10,{py:.05,rx:.40,hz:-.03}),
      K(.26,{py:.07,rx:.80,hx:.02,hy:.10,hz:-.14,hr:-.5}),
      K(.46,{py:.08,rx:.90,hy:.12,hz:-.16,az:-.05}),
      K(.58,{py:.07,rx:.85,hy:.08,hz:-.12,az:-.05}),
      K(.66,{py:.06,rx:.80,az:.0}),
      K(.80,{py:.04,rx:.36}), K(.94,{py:.01,rx:.05})],
      [RP(.50,'round','arrive',1,'muzzle')], [[.26,'fold'],[.66,'snapin']], 'click') },
  lever_classic_garand: { equip: 'slam', equipMs: 850, equipSfx: ['whoosh', null] },
  rpg_black_hole: { equip: 'blackhole', equipMs: 1100, equipSfx: ['singularity', 'chime'] },
  srx_absolute_zero: { equip: 'assemble', equipMs: 950, equipSfx: ['crystal', 'chime'] },
  sg8_tectonic: { equip: 'slam', equipMs: 900, equipSfx: ['whoosh', null] },
  deagle_glitch: { sound: _fxS('glitch', .34, .10, 0, 0),
    equip: 'glitch', equipMs: 850, equipSfx: ['glitchsfx', 'snapin'] },
  harpoon_octopus: { equip: 'unfold', equipMs: 950, equipSfx: ['whoosh', 'squeak'] },
  ak20_phoenix_reign: { equip: 'build', equipMs: 900, equipSfx: ['whoosh', 'chime'] },
  srx_point_of_no_return: { equip: 'blackhole', equipMs: 1200, equipSfx: ['singularity', 'chime'],
    inspect: [K(.10, { py: .02 }), K(.22, { py: .05, pz: -.03, rx: .06 }), K(.50, { py: .05, pz: -.03, rx: .06, rz: .20 }), K(.78, { py: .05, pz: -.03, rx: .06, rz: -.10 }), K(.92, { py: .02 }), K(1, {})] },
  crossbow_seraphim: { equip: 'unfold', equipMs: 1000, equipSfx: ['fold', 'chime'],
    inspect: [K(.14, { py: .03 }), K(.30, { py: .05, rz: .20 }), K(.55, { py: .05, rz: -.20 }), K(.80, { py: .04, rz: .08 }), K(.92, { py: .02 }), K(1, {})] },
  revolver_clockbreaker: { equip: 'assemble', equipMs: 950, equipSfx: ['clack', 'click'],
    inspect: [K(.12, { py: .02 }), K(.24, { py: .06, pz: -.03, rx: .10 }), K(.70, { py: .06, pz: -.03, rx: .10 }), K(.86, { py: .03 }), K(1, {})] },
  minigun_puppetmaster: { equip: 'unfold', equipMs: 1000, equipSfx: ['whoosh', 'clack'],
    inspect: [K(.12, { py: .02 }), K(.25, { py: .05, pz: -.03 }), K(.62, { py: .05, pz: -.03 }), K(.70, { py: .035, pz: -.03 }), K(.86, { py: .02 }), K(1, {})] },
  katana_fractured_reality: { equip: 'assemble', equipMs: 950, equipSfx: ['crystal', 'chime'] },
  minigun_hungry_garden: { inspectMs:3300, inspectFrameWidth:.48,
    inspect: [K(.24,{px:-.11,py:.05,pz:-.39,ry:-.65}),K(.50,{px:-.11,py:.05,pz:-.44,ry:-.8,rz:.12}),
      K(.74,{px:-.10,py:.05,pz:-.38,ry:-.55,rz:-.08}),K(.90,{py:.02}),K(1,{})] },
  ak20_glitched_reality: { equip: 'glitch', equipMs: 950, equipSfx: ['glitchsfx', 'snapin'], inspectMs: 5200,
    inspect: [K(.10, { py: .02 }), K(.24, { py: .05, pz: -.06, rx: .08 }), K(.60, { py: .05, pz: -.06, rx: .08, rz: .14 }), K(.82, { py: .04, pz: -.05 }), K(.92, { py: .02 }), K(1, {})] },
  plasma_carbine_fishbowl: { sound: _fxS('bubblegun', .26, .10, 300, 900),
    equip: 'fill', equipMs: 1100, equipSfx: ['pour', 'bloop'],
    reload: _fxR(_RK.top(), [.30,.38,.46,.54].map(t => RP(t,'drop','arrive',1,'breech')), [[.28,'glug']], 'bloop') },
  coilgun_clockwork: { sound: _fxS('clockwork', .30, .12, 900, 2800),
    equip: 'windup', equipMs: 1000, equipSfx: ['windup', 'ding'] },
  ak20_cyberpunk: { sound: _fxS('laser', 0.24, 0.09, 1500, 260),
    equip: 'neon', equipMs: 1000, equipSfx: ['neonbuzz', 'hum'] },
  srx_cyberpunk: { sound: _fxS('laser', 0.3, 0.16, 2200, 240),
    equip: 'neon', equipMs: 1000, equipSfx: ['neonbuzz', 'hum'] },
  sg8_cyberpunk: { sound: _fxS('laser', 0.36, 0.2, 900, 150),
    equip: 'neon', equipMs: 1000, equipSfx: ['neonbuzz', 'hum'] },
  vector_cyberpunk: { sound: _fxS('laser', 0.17, 0.06, 2000, 420),
    equip: 'neon', equipMs: 1000, equipSfx: ['neonbuzz', 'hum'] },
  pistol_cyberpunk: { sound: _fxS('laser', 0.2, 0.08, 1700, 300),
    equip: 'neon', equipMs: 1000, equipSfx: ['neonbuzz', 'hum'] },
  mp40_cyberpunk: { sound: _fxS('laser', 0.2, 0.07, 1600, 300),
    equip: 'neon', equipMs: 1000, equipSfx: ['neonbuzz', 'hum'] },
  revolver_cyberpunk: { sound: _fxS('laser', 0.26, 0.11, 1300, 200),
    equip: 'neon', equipMs: 1000, equipSfx: ['neonbuzz', 'hum'] },
  smart_smg_neon: { sound: _fxS('laser', .22, .07, 1800, 300),
    equip: 'neon', equipMs: 1000, equipSfx: ['neonbuzz', 'hum'] },
  portal_launcher_constellation: { sound: _fxS('cosmic', .26, .20, 2200, 180),
    equip: 'constellation', equipMs: 1200, equipSfx: ['starfall', 'chime'] },
  continuum_ray_gun: { sound: _fxS('laser', .24, .08, 2400, 420),
    reload: _fxR(RELOAD_KEYS.continuum, [RP(.30,'cell'), RP(.52,'cell','arrive')], [[.48,'beep']], 'chime'),
    equip: 'warp', equipMs: 760, equipSfx: ['warp', 'beep'] },
  burst_cannon_phantom: { sound: _fxS('phantom', .34, .24, 330, 300),
    equip: 'haunt', equipMs: 1100, equipSfx: ['boo', null] },
  p90_neon_sign: { sound: _fxS('laser', .22, .07, 1800, 300),
    equip: 'neon', equipMs: 1000, equipSfx: ['neonbuzz', 'hum'] },
  rpd_clockwork_belt: { sound: _fxS('clockwork', .30, .12, 900, 2800),
    equip: 'windup', equipMs: 1000, equipSfx: ['windup', 'ding'] },
  railgun_constellation: { sound: _fxS('cosmic', .26, .20, 2200, 180),
    equip: 'constellation', equipMs: 1200, equipSfx: ['starfall', 'chime'] },
  deagle_phantom: { sound: _fxS('phantom', .34, .24, 330, 300),
    equip: 'haunt', equipMs: 1100, equipSfx: ['boo', null] },
  paintball_fishbowl: { sound: _fxS('bubblegun', .26, .10, 300, 900),
    equip: 'fill', equipMs: 1100, equipSfx: ['pour', 'bloop'],
    reload: _fxR(_RK.top(), [.30,.38,.46,.54].map(t => RP(t,'drop','arrive',1,'breech')), [[.28,'glug']], 'bloop') },
  shorty_8bit: { sound: _fxS('chip', .40, .22, 300, 60),
    reload: _fxR(RELOAD_KEYS.shorty || RELOAD_KEYS.sg8, [RP(.30,'pixel','eject',2), RP(.56,'pixel','arrive',2)], null, 'bleep'),
    equip: 'pixelate', equipMs: 800, equipSfx: ['bleep', null] },
  vector_portal: { sound: _fxS('warp', .30, .18, 180, 1100),
    equip: 'warp', equipMs: 900, equipSfx: ['warp', 'chime'] },
  ak20_rainbow: { sound: _fxS('rainbow', .27, .10, 1047, 0),
    equip: 'prism', equipMs: 1600, equipSfx: ['prismbeam', null],
    equipBeats: [[.28,'chord'], [.80,'shatter'], [.84,'rainbowburst']],
    reload: _fxR(RELOAD_KEYS.ak20, (RELOAD_PROPS.ak20 || []).map(e => e.k === 'mag' ? Object.assign({}, e, { k: 'rainbowmag' }) : e), null, 'chord') },
  pistol_donut: { sound: _fxS('glazeshot', 0.28, 0.08, 1900, 3100, { base:'pistol', action:'slide', tail:0.15 }),
    equip: 'donutbuild', equipMs: 1450, equipSfx: ['whoosh', 'chime'], equipBeats: [[.88,'snapin'],[.88,'cling']] },
  deagle_donut: { sound: _fxS('glazeshot', 0.4, 0.12, 1500, 2500, { base:'crack', action:'slide', tail:0.4 }),
    equip: 'donutbuild', equipMs: 1500, equipSfx: ['whoosh', 'chime'], equipBeats: [[.88,'snapin'],[.88,'cling']] },
  ...Object.fromEntries([
  ['srx_dead_frequency', .36, .31, .74],
  ['hand_cannon_hourglass', .24, .22, .88],
  ['ak20_paper_kingdom', .35, .31, .63],
  ['rpg_false_sun', .38, .36, .78],
  ['lever_afterimage', .49, .51, .82],
  ['srx_glass_cathedral', .48, .50, .83],
  ['srx_railbreaker', .44, .40, .84],
  ['ak20_phantom_protocol', .36, .34, .76],
  ['javelin_ghost_lance', .35, .34, .76],
  ].map(framedInspect)),
});
Object.assign(SECRET_INSPECTS, {
  lever_trombone: { every: 3, kind: 'anthem', color: 0xffce65, duration: 12000 },
  sg8_singularity: { every: 5, kind: 'void', color: 0xc087ff },
  vector_bubble_blaster: { every: 4, kind: 'bubble', color: 0x79efff },
  srx_telescope: { every: 5, kind: 'solar', color: 0xffcb55 },
  freeze_hyperslush: { every: 4, kind: 'snow', color: 0x9aeaff },
  p90_quantum_scanner: { every: 3, kind: 'receipt', color: 0xff4455 },
  ak20_nerf_elite: { every: 5, kind: 'darts', color: 0x44aaff },
});
Object.assign(RELOAD_MAGIC_NO, {
  shorty_pizza: 0, machine_pistol_soda: 1, sg8_waffle: 2, ak20_twin_barrel: 3, ak20_swarm_rifle: 4, ak20_field_radio: 5, pistol_spy: 6,
  pistol_fart_gun: 7, rpg_bazooka: 10, machine_pistol_uzi: 12, rpg_black_hole: 16, srx_absolute_zero: 17, sg8_tectonic: 18, ak20_cyberpunk: 34,
  srx_cyberpunk: 35, sg8_cyberpunk: 36, vector_cyberpunk: 37, pistol_cyberpunk: 38, mp40_cyberpunk: 39, revolver_cyberpunk: 40, sg8_portal: 41,
  snub_gunslinger: 43, javelin_katyusha: 45, p90_ppsh41: 46, railgun_penteract: 48, deagle_glitch: 51, harpoon_octopus: 52,
  srx_point_of_no_return: 56, crossbow_seraphim: 57, revolver_clockbreaker: 58, minigun_puppetmaster: 59, ak20_glitched_reality: 61,
  ak20_phoenix_reign: 67, lever_classic_garand: 71, coilgun_clockwork: 72, smart_smg_neon: 73, portal_launcher_constellation: 74,
  burst_cannon_phantom: 75, p90_neon_sign: 76, rpd_clockwork_belt: 77, railgun_constellation: 78, deagle_phantom: 79, vector_portal: 80,
  pistol_donut: 85, deagle_donut: 92, cycler_walkie_talkie: 94, lancer_fencing_foil: 95, arc_torrent_cord_reel: 96, mortar_rifle_mailing_tube: 97,
  prism_launcher_kaleidoscope: 98, shockwave_launcher_boombox: 99, twin_ar_toaster: 100, storm_cannon_vacuum: 101, sticker_blaster_hole_punch: 102,
  swarm_rifle_bee_smoker: 103, chain_gun_pepper_mill: 104, gunslinger_confetti: 105, javelin_launcher_champagne: 106, akimbo_1911: 107,
  akimbo_micro_uzi: 108, akimbo_water_pistols: 109, akimbo_staplers: 110, akimbo_bananas: 112,
});

// ── How the old skins come into the hand and are looked over ──
// Only skins in this file use these, so they are laid over the game's own _equipStep and secret inspects from here.
// A thin box stretched from a to b: one segment of an arc or a lightning bolt.
function _eqSegment(m, a, b) {
  const d = b.clone().sub(a), len = d.length();
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.scale.set(1, 1, Math.max(0.0001, len));
  if (len > 1e-6) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.multiplyScalar(1 / len));
}
const OLD_ENTRANCES = {
  eruption({ c, h, p, e, t, now }) {
    // FFA Legend AK: it rises out of an eruption of fire, back to front,
    // each piece overshooting a hair as it arrives.
    const k = _eqBack(_eqClamp((t - p.delay * 0.45) / 0.45));
    c.position.y -= (1 - k) * 0.28;
    c.quaternion.copy(p.rq).slerp(h.q, _eqClamp(k));
  },
  forge({ c, h, p, e, t, now }) {
    // FFA Legend SG8: forged. It is all there from the start, red hot,
    // jumping under three hammer blows, and cools to black.
    let jolt = 0;
    for (const tb of [0.2, 0.4, 0.6]) jolt += Math.exp(-Math.pow((t - tb) / 0.025, 2));
    c.position.y -= jolt * 0.010;
  },
  unsheathe({ c, h, p, e, t, now }) {
    // FFA Legend Katana: drawn from a black scabbard; the blade itself
    // does not move -- the scabbard is what leaves.
  },
  strike({ c, h, p, e, t, now }) {
    // Thunder Spear: nothing, then the bolt, then the spear is simply there,
    // a hair too big for an instant.
    const k = _eqClamp((t - 0.25) / 0.12);
    c.visible = t >= 0.25;
    c.scale.multiplyScalar(1 + (1 - k) * 0.15);
  },
  haunt({ c, h, p, e, t, now }) {
    // Phantom Cannon: fading up out of nothing, wavering as it comes.
    const w = (1 - t) * 0.02;
    c.position.x += Math.sin(now * 14 + p.phase) * w;
    c.position.y += Math.sin(now * 11 + p.phase * 2) * w;
  },
  inflate({ c, h, p, e, t, now }) {
    // Balloon Sword: blown up hilt to tip, each twist stretching a little
    // too far and wobbling back.
    const k = _eqClamp((t - p.delay * 0.6) / 0.35);
    const el = k <= 0 ? 0 : k >= 1 ? 1 : Math.pow(2, -8 * k) * Math.sin((k * 10 - 0.75) * 2.094) + 1;
    c.visible = k > 0;
    c.scale.multiplyScalar(Math.max(0.001, 0.15 + 0.85 * el));
  },
  prism({ c, h, p, e, t, now }) {
    // Rainbow AK: every piece comes out of the prism along its own colour's
    // beam -- red first, violet last -- arcing a little, tumbling, and
    // glowing as it lands.
    const k = _eqEase(_eqClamp((t - 0.28 - p.band * 0.055 - p.delay * 0.04) / 0.22));
    c.visible = k > 0;
    c.position.copy(e.prismPos).lerp(h.p, k);
    c.position.y += Math.sin(Math.PI * k) * 0.03;
    c.quaternion.multiply(_eqTurn(p.spin, (1 - k) * 4));
    c.scale.multiplyScalar(0.3 + 0.7 * k);
    const landed = k >= 1 ? _eqClamp((t - (0.50 + p.band * 0.055)) / 0.15) : 0;
    const burst = t > 0.84 ? 1 - _eqClamp((t - 0.84) / 0.16) : 0;   // the whole gun flashes at the end
    c.traverse(o => { const m = o.isMesh && o.material; if (m && m.userData && m.userData.rb)
      m.emissiveIntensity = m.userData.baseEI + (k > 0 && k < 1 ? 1.2 : 1.2 * (1 - landed)) * (k > 0 ? 1 : 0) + burst * 1.8; });
  },
};
{
  const step = _equipStep, show = updateSecretInspect, pose = finishSecretInspectPose, clear = clearSecretInspect;
  const old = new Set(['anthem', 'void', 'bubble', 'solar', 'snow', 'receipt', 'catch', 'darts']), isOld = model => old.has(model._secretInspect?.kind);
  _equipStep = (e, t) => {
    step(e, t);
    const now = performance.now() / 1000;
    if (OLD_ENTRANCES[e.type]) for (const p of e.ps) OLD_ENTRANCES[e.type]({ c: p.c, h: p.h, p, e, t, now });
  };
  updateSecretInspect = (model, t, p) => (isOld(model) ? oldSecretInspect : show)(model, t, p);
  finishSecretInspectPose = (model, t, p) => (isOld(model) ? oldSecretInspectPose : pose)(model, t, p);
  clearSecretInspect = (model, completed) => { hushSecretInspect(model); clear(model, completed); };
}
const TROMBONE_ANTHEM_NOTES = [
  [55,.5],[60,1.5],[55,.75],[57,.25],[59,1.5],[52,.75],[52,.25],
  [57,1.5],[55,.75],[53,.25],[55,1.5],[48,.75],[48,.25],
  [50,1],[50,.5],[52,.5],[53,1],[53,.5],[55,.5],[57,1],[59,.5],[60,.5],[62,2],
];
function playTromboneInspectAnthem(run) {
  const ctx=getAudioCtx();
  if(!ctx)return;
  const bus=ctx.createGain();bus.gain.value=.22;bus.connect(ctx.destination);
  run.audio={ctx,bus,nodes:[]};
  let beat=0;
  for(const [midi,length] of TROMBONE_ANTHEM_NOTES){
    const start=ctx.currentTime+.015+beat*.40,duration=length*.40;
    const osc=ctx.createOscillator(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
    osc.type='sawtooth';osc.frequency.value=440*Math.pow(2,(midi-69)/12);
    filter.type='lowpass';filter.Q.value=.65;
    filter.frequency.setValueAtTime(700,start);
    filter.frequency.linearRampToValueAtTime(2200,start+.045);
    filter.frequency.exponentialRampToValueAtTime(900,start+duration);
    amp.gain.setValueAtTime(0,start);amp.gain.linearRampToValueAtTime(.55,start+.025);
    amp.gain.setValueAtTime(.42,start+Math.max(.03,duration-.055));
    amp.gain.linearRampToValueAtTime(0,start+duration);
    osc.connect(filter).connect(amp).connect(bus);
    const voice={osc,filter,amp};run.audio.nodes.push(voice);
    osc.onended=()=>{osc.disconnect();filter.disconnect();amp.disconnect();};
    osc.start(start);osc.stop(start+duration+.01);beat+=length;
  }
}
function hushSecretInspect(model) {
  const run = model?._secretInspect;
  if (!run?.audio) return;
  const { ctx, bus, nodes } = run.audio;
  bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setValueAtTime(0, ctx.currentTime);
  for (const { osc } of nodes) { try { osc.stop(); } catch (e) {} }
  bus.disconnect(); run.audio = null;
}
RELOAD_MAGIC_THEMED.haunt = 'eq:haunt'; RELOAD_MAGIC_SFX['eq:haunt'] = ['boo', null];
Object.assign(SECRET_INSPECT_TRACKS, {
  anthem: [K(.12,{px:-.055,py:.055,pz:.035,rx:-.14,ry:-.12,rz:-.08}), K(.88,{px:-.055,py:.055,pz:.035,rx:-.14,ry:-.12,rz:-.08}), K(1,{})],
  void: [K(.2,{py:.04,rx:.2,rz:-.4,hx:.02,hy:.07,hz:-.055}), K(.4,{py:.04,rx:.2,rz:-.4,hx:.035,hy:.10,hz:-.08,hr:-.65}), K(.62,{py:-.01,rx:.45,rz:-.18,hx:-.12,hy:.035,hz:.10,hr:.55}), K(.8,{py:.02,rx:.22,rz:-.3,hx:-.04,hy:.045,hz:.01}), K(1,{})],
  bubble: [K(.2,{py:.035,rx:.2,rz:-.22,hx:.02,hy:.06,hz:-.05}), K(.4,{py:.03,rx:.25,rz:-.25,hx:.02,hy:.08,hz:-.075,hr:-.6}), K(.58,{py:.015,rx:.35,rz:.08,hx:-.025,hy:.055,hz:.015,hr:.4}), K(.78,{py:.045,rx:-.1,rz:-.12,hx:.015,hy:.085,hz:-.04}), K(1,{})],
  solar: [K(.2,{px:-.04,py:.06,rx:-.18,ry:.65,rz:-.15,hx:.02,hy:.035,hz:-.02}), K(.38,{px:-.04,py:.06,rx:-.18,ry:.65,rz:-.15,hx:.01,hy:.045,hz:-.06,hr:-.55}), K(.68,{px:-.025,py:.05,rx:-.12,ry:.4,rz:-.1,hx:.015,hy:.055,hz:-.045,hr:.5}), K(.84,{py:.03,ry:.2,hx:.01,hy:.02}), K(1,{})],
  snow: [K(.18,{py:.025,rx:.25,rz:-.28,hx:.02,hy:.06,hz:-.015}), K(.36,{py:.055,rx:-.25,rz:.35,hx:.01,hy:.035,hr:.4}), K(.56,{py:.015,rx:.4,rz:-.4,hx:.02,hy:.06,hr:-.4}), K(.76,{py:.055,rx:-.2,rz:.3,hx:.01,hy:.04,hr:.3}), K(1,{})],
  receipt: [K(.18,{py:.045,rx:.25,rz:-.3,hx:.01,hy:.045,hz:-.02}), K(.35,{py:.04,rx:.3,rz:-.3,hx:.02,hy:.035,hz:-.04,hr:-.2}), K(.66,{py:.045,rx:.35,rz:-.3,hx:-.06,hy:-.10,hz:.07,hr:.4}), K(.82,{py:.02,rx:.25,rz:.15,hx:-.12,hy:-.07,hz:.10,hr:1.2}), K(1,{})],
  catch: [K(.2,{py:.04,rx:-.55,ry:.15,rz:.22,hx:.015,hy:.04,hz:-.02}), K(.4,{py:.065,rx:-.7,ry:-.2,rz:-.25,hx:-.045,hy:.095,hz:.06,hr:.3}), K(.65,{py:.04,rx:-.45,ry:.35,rz:.25,hx:-.045,hy:.08,hz:.06,hr:-.3}), K(.82,{py:.015,rx:.3,ry:-.25,rz:-.35,hx:-.09,hy:-.04,hz:.09,hr:.8}), K(1,{})],
  darts: [K(.2,{py:.04,rx:.25,rz:-.35,hx:.015,hy:.04,hz:.01}), K(.36,{py:.025,rx:.3,rz:-.35,hx:-.065,hy:.05,hz:.065,hr:.25}), K(.65,{py:.025,rx:.3,rz:-.35,hx:-.065,hy:.05,hz:.065,hr:-.4}), K(.84,{py:.035,rx:.2,rz:-.2,hx:.01,hy:.035,hz:.01,hr:.15}), K(1,{})],
});
function oldSecretInspect(model, t, pose) {
  const run = model._secretInspect;
  if (!run?.triggered) return;
  if(run.kind==='paid'){updateFinalNoticeInspect(model,run,t,pose);return;}
  if(run.kind==='anthem'){
    if(!run.group){run.group=new THREE.Group();model.add(run.group);}
    if(t>=.14&&!run.sounded){run.sounded=true;playTromboneInspectAnthem(run);}
    const elapsed=Math.max(0,t*run.duration/1000-run.duration*.14/1000);
    let beat=0,note=null;
    for(const entry of TROMBONE_ANTHEM_NOTES){if(elapsed>=beat*.40&&elapsed<(beat+entry[1])*.40){note=entry;break;}beat+=entry[1];}
    const main=model._parts?.main;
    if(main){
      const reach=Math.min(1,t/.12,(1-t)/.12);
      const extension=note?(.014+(note[0]%7)*.012):0;
      const target=-extension*Math.max(0,reach);
      run.slideExtension=(run.slideExtension||0)+(target-(run.slideExtension||0))*.35;
      pose.az+=run.slideExtension;
    }
    return;
  }
  if (!run.group) {
    const group = new THREE.Group(); run.group = group; model.add(group);
    const part = (geo, color, opacity = 1) => {
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: false }));
      mesh.renderOrder = 999; group.add(mesh); return mesh;
    };
    if (run.kind === 'ufo') {
      part(new THREE.SphereGeometry(.036, 20, 12), run.color).scale.set(1, .28, 1);
      part(new THREE.SphereGeometry(.018, 16, 10), 0xffffff, .65).position.y = .008;
      const beam = part(new THREE.ConeGeometry(.03, .09, 20, 1, true), run.color, .2);
      beam.position.y = -.055;
    } else if (run.kind === 'void') {
      part(new THREE.SphereGeometry(.028, 20, 12), 0x020105);
      const ring = part(new THREE.TorusGeometry(.04, .005, 8, 40), run.color);
      ring.rotation.x = 1.1;
    } else if (run.kind === 'bubble') {
      part(new THREE.SphereGeometry(.052, 24, 16), run.color, .22);
      const rim = part(new THREE.TorusGeometry(.05, .002, 6, 40), 0xffffff, .8);
      rim.rotation.y = .4;
    } else if (run.kind === 'donut') {
      // The original cylinder is lifted out by the inspect track, not duplicated.
    } else if (run.kind === 'solar') {
      part(new THREE.SphereGeometry(.023, 20, 12), run.color);
      for (let i = 0; i < 3; i++) {
        const ring = part(new THREE.TorusGeometry(.04 + i * .017, .001, 6, 48), 0x99bbee, .45);
        ring.rotation.x = Math.PI / 2;
        const planet = part(new THREE.SphereGeometry(.005 + i * .002, 12, 8), [0x66aaff, 0xff7766, 0x88ff99][i]);
        planet.userData.planet = i;
      }
    } else if (run.kind === 'snow') {
      part(new THREE.SphereGeometry(.05, 24, 16), run.color, .12);
      part(new THREE.CylinderGeometry(.04, .045, .009, 20), 0xcbd8e1).position.y = -.047;
      for (let i = 0; i < 14; i++) {
        const flake = part(new THREE.OctahedronGeometry(.003), 0xffffff);
        flake.userData.snow = i;
      }
    } else if (run.kind === 'splash') {
      run.balloon = part(new THREE.SphereGeometry(.038, 20, 12), run.color, .8);
      run.knot = part(new THREE.ConeGeometry(.006, .014, 8), run.color); run.knot.position.y = -.041;
      for (let i = 0; i < 12; i++) {
        const drop = part(new THREE.SphereGeometry(.005, 10, 8), 0x99eaff, .8);
        drop.userData.drop = i;
      }
    } else if (run.kind === 'receipt') {
      run.paper = part(new THREE.BoxGeometry(.04, .13, .001), 0xfffdf4);
      run.paper.position.y = -.065;
      for (let i = 0; i < 12; i++) {
        const line = part(new THREE.BoxGeometry(i % 3 ? .027 : .017, .002, .001), 0x292b30);
        line.position.set(-.003, -.01 - i * .009, .001);
      }
      run.scan = part(new THREE.BoxGeometry(.047, .002, .002), run.color);
      run.scan.position.z = .003;
    } else if (run.kind === 'catch') {
      part(new THREE.CylinderGeometry(.0007, .0007, .09, 6), 0xd4dce0).position.y = .047;
      part(new THREE.BoxGeometry(.025, .032, .025), run.color).position.y = -.015;
      part(new THREE.BoxGeometry(.042, .013, .027), 0x493427).position.set(.008, -.035, 0);
      const eyelet = part(new THREE.TorusGeometry(.007, .0015, 6, 16), 0xbfc5c9);
      eyelet.position.y = .003;
    } else if (run.kind === 'darts') {
      for (let i = 0; i < 7; i++) {
        const dart = part(new THREE.CylinderGeometry(.005, .005, .04, 10), run.color);
        dart.userData.dart = i;
        const tip = part(new THREE.SphereGeometry(.0055, 10, 8), 0xff8822);
        tip.userData.dartTip = i;
      }
    }
    for (let i = 0; i < (['ufo', 'void', 'bubble', 'donut'].includes(run.kind) ? 8 : 0); i++) {
      const satellite = part(run.kind === 'bubble' ? new THREE.SphereGeometry(.007, 10, 8) : new THREE.BoxGeometry(.004, .009, .004), i % 2 ? run.color : 0xffffff, .85);
      satellite.userData.orbit = i;
    }
  }
  const envelope = Math.sin(Math.PI * t), phase = t * Math.PI * 6;
  const g = run.group;
  g.scale.setScalar(Math.max(.001, envelope));
  g.position.set(-.035 + Math.sin(phase) * .025, .11 + envelope * .035, -.06);
  g.rotation.set(.15 * Math.sin(phase), t * Math.PI * 2, 0);
  if (['receipt', 'catch', 'darts', 'snow', 'solar'].includes(run.kind)) g.rotation.set(0, .25 * Math.sin(phase), 0);
  if (run.kind === 'receipt') { g.scale.y *= Math.min(1, t * 3); run.scan.position.y = -.13 * ((t * 3) % 1); }
  if (run.kind === 'catch') { g.position.y += .045 * Math.sin(t * Math.PI * 3); g.rotation.z = .3 * Math.sin(phase); }
  if (run.kind === 'splash') { run.balloon.visible = t < .55; run.knot.visible = t < .55; }
  for (const o of g.children) {
    const d = o.userData;
    if (d.planet !== undefined) {
      const a = phase / (d.planet + 1), r = .04 + d.planet * .017;
      o.position.set(Math.cos(a) * r, .008 * Math.sin(a), Math.sin(a) * r);
    } else if (d.snow !== undefined) {
      const a = d.snow * 2.4;
      o.position.set(Math.cos(a) * .03, .035 - ((t * 1.8 + d.snow / 14) % 1) * .07, Math.sin(a) * .025);
    } else if (d.drop !== undefined) {
      const burst = Math.max(0, (t - .55) / .45), a = d.drop * Math.PI / 6;
      o.visible = burst > 0;
      o.position.set(Math.cos(a) * burst * .12, Math.sin(a) * burst * .09 - burst * burst * .06, 0);
    } else if (d.dart !== undefined || d.dartTip !== undefined) {
      const i = d.dart ?? d.dartTip, a = (i - 3) * .24 * envelope;
      const tip = d.dartTip !== undefined ? .02 : 0;
      o.position.set(Math.sin(a) * (.07 + tip), Math.cos(a) * (.025 + tip), 0);
      o.rotation.z = -a;
    }
  }
  for (const o of g.children) if (o.userData.orbit !== undefined) {
    const a = phase + o.userData.orbit * Math.PI / 4;
    const radius = run.kind === 'void' ? .07 * (1 - t) : .065;
    o.position.set(Math.cos(a) * radius, Math.sin(a) * radius * .6, Math.sin(a * 2) * .02);
    o.rotation.set(a, a * 2, a);
  }
  if (t > (run.kind === 'splash' ? .55 : .32) && !run.sounded) {
    run.sounded = true;
    const ctx = getAudioCtx();
    if (ctx) {
      const gain = ctx.createGain(); gain.connect(ctx.destination);
      const tones = { void: [240, 65, 110, 40], bubble: [420, 1700, 900, 240], donut: [1500, 2400, 2100, 1600], ufo: [800, 1800, 1400, 500], solar: [650, 1300, 980, 1600], snow: [2100, 2700, 2600, 2200], splash: [700, 90, 180, 60], receipt: [2400, 2400, 1800, 1800], catch: [300, 120, 600, 220], darts: [500, 850, 800, 500] }[run.kind];
      playTone(ctx, ctx.currentTime, .28, gain, tones[0], tones[1], .09, 'sine');
      playTone(ctx, ctx.currentTime + .08, .22, gain, tones[2], tones[3], .04, 'triangle');
    }
  }
}
function oldSecretInspectPose(model, t, pose) {
  const run = model._secretInspect, H = model._hands;
  if (!run?.triggered || !run.group || !H) return;
  if(run.kind==='anthem'){
    const main=model._parts?.main;
    if(main&&!H.single){
      H.front.visible=true;H.front.position.copy(H.frontHome);
      H.front.position.z+=main.position.z-(main._home?.z||0);
      H.front.rotation.copy(H.frontRot);
    }
    return;
  }
  let hand = H.front;
  let home = H.frontHome, rot = H.frontRot;
  if (H.single) {
    if (!run.extraHand) {
      run.extraHand = H.rear.clone(true);
      run.extraHand.traverse(o => {
        if (o.geometry) o.geometry = o.geometry.clone();
        if (o.material) o.material = o.material.clone();
      });
      model.add(run.extraHand);
    }
    hand = run.extraHand;
    home = H.rearHome.clone().add(new THREE.Vector3(-.065, -.015, -.035));
    rot = H.rearRot;
    H.rear.position.copy(H.rearHome); H.rear.rotation.copy(H.rearRot);
  }
  hand.visible = true;
  hand.position.set(home.x + pose.hx, home.y + pose.hy, home.z + pose.hz);
  hand.rotation.set(rot.x + pose.hr, rot.y, rot.z);
  const g = run.group, main = model._parts?.main;
  const hold = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - .16) / .72)));
  if (run.kind === 'donut' && main) {
    // Keep the palm under the actual removed donut as it spins on the finger.
    const reach = Math.max(0, Math.min(1, t / .25, (1 - t) / .2));
    const spinBeat = Math.max(0, Math.min(1, (t - .25) / .1, (.84 - t) / .1));
    main.rotation.x += spinBeat * (.55 + .12 * Math.sin(t * Math.PI * 16));
    main.rotation.y += spinBeat * .25;
    hand.position.lerp(main.position.clone().add(new THREE.Vector3(0, -.035, .01)), reach);
    hand.rotation.set(rot.x + (.2 - rot.x) * reach, rot.y + (.1 - rot.y) * reach, rot.z + (-.25 - rot.z) * reach + spinBeat * .08 * Math.sin(t * Math.PI * 16));
    g.position.copy(main.position); g.rotation.set(0, 0, 0);
  } else if (['splash', 'receipt', 'catch', 'darts', 'bubble'].includes(run.kind)) {
    g.position.copy(hand.position).add(new THREE.Vector3(0, .045, -.01));
    g.rotation.copy(hand.rotation);
    if (run.kind === 'bubble') g.scale.set(hold * (1 - .28 * Math.sin(t * Math.PI * 4)), hold, hold);
    if (run.kind === 'receipt') { g.rotation.set(.1, 0, -.12); g.scale.y *= Math.min(1, t * 3); }
    if (run.kind === 'catch' && t > .72) g.position.x -= (t - .72) * .5;
  } else {
    const muzzle = model._anchors?.muzzle;
    if (muzzle) g.position.set(muzzle.x, muzzle.y + .055, muzzle.z + .025);
    if (run.kind === 'snow') g.position.copy(hand.position).add(new THREE.Vector3(0, .045, -.025));
    if (run.kind === 'void') {
      const pull = Math.sin(t * Math.PI);
      hand.rotation.z -= pull * .45;
      g.position.copy(home).add(new THREE.Vector3(.02, .11, -.065));
    }
  }
}

// The lists that the game makes out of these tables when it starts.
for (const id of ['srx_railbreaker', 'ak20_phantom_protocol', 'javelin_ghost_lance', 'lever_afterimage', 'srx_glass_cathedral']) { GEN3_MODEL_SKIN_IDS.add(id); GATED_MODEL_SKIN_IDS.add(id); }
{
  const file = (list, by, key, second, third) => { for (const s of list) {
    if (skinIsLive(s.id)) (by[s[key]] ||= []).push(s);
    if (second.has(s.id)) { GEN2_SKIN_DEFS.push(s); GEN2_SKIN_BY_ID[s.id] = s; }
    if (third.has(s.id)) GEN3_SKIN_DEFS.push(s);
  } };
  file(OLD_GUNS, MODEL_SKINS_BY_WEAPON, 'weapon', GEN2_MODEL_SKIN_IDS, GEN3_MODEL_SKIN_IDS);
  file(OLD_MELEE, MELEE_MODEL_SKINS_BY_BASE, 'melee', GEN2_MELEE_MODEL_SKIN_IDS, GEN3_MELEE_MODEL_SKIN_IDS);
  file(OLD_ITEMS, SUPPORT_MODEL_SKINS_BY_BASE, 'support', GEN2_SUPPORT_MODEL_SKIN_IDS, GEN3_SUPPORT_MODEL_SKIN_IDS);
  for (const s of OLD_GUNS) if (GEN1_GATED_MODEL_SKIN_IDS.has(s.id) && !GEN1_SKIN_BY_ID[s.id]) { GEN1_SKIN_DEFS.push(s); GEN1_SKIN_BY_ID[s.id] = s; }
}
