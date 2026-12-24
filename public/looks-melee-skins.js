// 🗡️ SKINS FOR WHAT YOU SWING, THROW AND USE: blades, fists, shields, grenades, medkits.
//
// Fetched with the other skins (packs.js 'skins', looks.js). A skin is a row of MELEE_MODEL_SKINS or SUPPORT_MODEL_SKINS in game.js (name, rarity,
// words, `build: () => buildX()`) and a buildX here. Legends and a few older ones are in looks-skins.js.

function noveltySphere(g,mat,r,x,y,z,sx=1,sy=1,sz=1) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,10,7),mat);
  m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;
}

const _foundryBursts = new Set();
function spawnFoundryBurst(at, power=1, parent=scene) {
  if(window.PVP_BATTLE_SIM?.lowEffects)return;
  if(_foundryBursts.size>=6)_foundryBursts.values().next().value();
  const sparks=new THREE.InstancedMesh(new THREE.ConeGeometry(.022,.10,3),
    new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),24);
  sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);sparks.frustumCulled=false;
  const ring=new THREE.Mesh(new THREE.RingGeometry(.30,.345,8),
    new THREE.MeshBasicMaterial({color:0xffae36,side:THREE.DoubleSide,transparent:true,depthWrite:false,toneMapped:false}));
  const burst=new THREE.Group();burst.name='foundry-geometric-sparks';burst.userData.eqFx=true;
  burst.position.copy(at);burst.scale.setScalar(power);burst.add(sparks,ring);parent.add(burst);
  if(parent===scene)ring.quaternion.copy(camera.quaternion);
  const temp=new THREE.Object3D(),tint=new THREE.Color(),vel=[];
  for(let i=0;i<24;i++){
    const a=i*2.399963,up=.24+(i%5)*.25;
    vel.push(new THREE.Vector3(Math.cos(a)*(1.3+i%3),up,Math.sin(a)*(1.3+i%3)));
    tint.setHex(i%4===0?0xfff5bd:i%2?0xffa62a:0xff4e16);sparks.setColorAt(i,tint);
  }
  const born=performance.now(),epoch=matchEpoch;
  let disposed=false;
  const clear=()=>{
    if(disposed)return;disposed=true;burst.removeFromParent();
    sparks.geometry.dispose();sparks.material.dispose();ring.geometry.dispose();ring.material.dispose();
    _foundryBursts.delete(clear);
  };
  clear.parentModel=parent;
  _foundryBursts.add(clear);
  const tick=()=>{
    if(disposed)return;
    const t=(performance.now()-born)/1000,u=t/.43;
    if(u>=1||epoch!==matchEpoch||(parent!==scene&&!parent.visible)){clear();return;}
    vel.forEach((v,i)=>{
      temp.position.copy(v).multiplyScalar(t);temp.position.y-=3.5*t*t;
      temp.rotation.set(i+u*8,i*.7+u*5,i*.4);temp.scale.setScalar((1-u)**.7);
      temp.updateMatrix();sparks.setMatrixAt(i,temp.matrix);
    });
    sparks.instanceMatrix.needsUpdate=true;
    ring.scale.setScalar(.14+u*3.3);ring.material.opacity=.8*(1-u)**2;
    requestAnimationFrame(tick);
  };
  tick();
}

function buildFoundrySledge() {
  const g=new THREE.Group(),black=gpFinish(0x252a2d,.65,.65,'steel');
  const edge=gpFinish(0x56646b,.40,.72,'steel'),grip=GUN_MATS.grip();
  const molten=new THREE.MeshBasicMaterial({color:0xff8a24,toneMapped:false});
  const white=new THREE.MeshBasicMaterial({color:0xffd785,toneMapped:false});
  gpBox(g,black,.027,.027,.466,0,0,.067);
  for(let i=0;i<9;i++)gpBox(g,grip,.035,.035,.014,0,0,.006+i*.029,0,0,i%2?.10:-.10);
  for(const side of [-1,1]){
    gpCyl(g,edge,.008,.008,.135,6,side*.024,0,-.060);
    gpCyl(g,black,.012,.012,.068,6,side*.024,0,-.032);
    gpCyl(g,molten,.005,.005,.022,6,side*.024,0,-.112);
    gpBox(g,edge,.062,.019,.014,0,0,-.003);
  }
  gpBox(g,edge,.043,.043,.023,0,0,.304);
  const center=new THREE.Vector3(0,0,-.185);
  const core=gpBox(g,molten,.152,.105,.086,0,0,-.185);
  core.name='foundry-molten-core';
  gpBox(g,white,.012,.113,.092,0,0,-.185);
  gpBox(g,white,.157,.009,.092,0,0,-.185);
  const blocks=[];
  for(const [i,[x,y]] of [[-1,-1],[-1,1],[1,-1],[1,1]].entries()){
    const part=new THREE.Group();part.name='foundry-block-'+i;
    const home=new THREE.Vector3(x*.045,y*.034,-.185);part.position.copy(home);g.add(part);
    const mat=black.clone();
    gpBox(part,mat,.085,.062,.126,0,0,0);
    for(const side of [-1,1]){
      gpBox(part,edge,.076,.051,.008,0,0,side*.063);
      gpBox(part,mat,.067,.042,.009,0,0,side*.068);
      // Angular glowing channels remain when the armor has cooled.
      gpBox(part,molten,.032,.0025,.0015,-.015,.007,side*.073,0,0,-.35);
      gpBox(part,molten,.020,.0025,.0015,.006,.002,side*.073,0,0,.68);
      gpBox(part,molten,.017,.0025,.0015,.020,.009,side*.073,0,0,-.42);
    }
    gpBox(part,edge,.009,.057,.118,x*.039,0,0);
    for(const z of [-.044,.044])gpCyl(part,black,.005,.005,.010,6,x*.044,0,z,0,Math.PI/2);
    blocks.push({part,home,x,y,mat});
  }
  const cool=new THREE.Color(0x252a2d),heat=new THREE.Color(0xffa32b),emission=new THREE.Color(0xff4b08);
  let swingAt=-Infinity,queued=null,inspectBeat=0,lastInspect=-1;
  const pose=(open,temp,orbit=0,progress=null)=>{
    blocks.forEach(({part,home,x,y,mat},i)=>{
      const settled=progress!=null&&progress>=.62+i*.06;
      const split=settled?1-_eqSm((progress-(.62+i*.06))/.035):1;
      const spread=open*split,angle=orbit%(Math.PI*2);
      const vx=x*(.045+.060*spread),vy=y*(.034+.053*spread);
      part.position.set(vx*Math.cos(angle)-vy*Math.sin(angle),vx*Math.sin(angle)+vy*Math.cos(angle),home.z+(i%2?1:-1)*spread*.023);
      part.rotation.set(y*.24*spread,x*.20*spread,angle);
      mat.color.copy(cool).lerp(heat,temp);
      mat.emissive.copy(emission);mat.emissiveIntensity=temp*1.2;
      mat.roughness=.65-.30*temp;
    });
    core.scale.setScalar(1+open*.15);
  };
  g._onSwing=()=>{swingAt=performance.now();};
  g._onFoundryContact=at=>{queued={at:at.clone(),when:swingAt+346};};
  g._onFoundryImpact=at=>{
    swingAt=performance.now()-346;queued=null;
    spawnFoundryBurst(at,.85);playSoundEvent('foundry_clang',{volume:.9,minGap:100});
  };
  g._itemInspectKind='foundry';
  g._itemInspectFrame=t=>{
    if(t<lastInspect)inspectBeat=0;
    lastInspect=t;
    const open=_eqSm((t-.12)/.20);
    const temp=_eqSm((t-.18)/.22)*(1-_eqSm((t-.83)/.15));
    const orbit=Math.PI*2*_eqSm((t-.32)/.30);
    pose(open,temp,orbit,t);
    while(inspectBeat<4&&t>=.655+inspectBeat*.06){
      const b=blocks[inspectBeat];
      spawnFoundryBurst(b.home,.075,g);
      playSoundEvent('foundry_clang',{volume:inspectBeat===3?1.3:.67,minGap:0});
      inspectBeat++;
    }
    if(camera.aspect<.8){
      const show=_eqSm(Math.min(t/.20,(1-t)/.16));
      const depth=.18+.29/(camera.aspect*Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV()/2))*.86);
      g.position.x*=1-show;
      g.position.z=THREE.MathUtils.lerp(g.position.z,Math.min(g.position.z,-depth),show);
    }
  };
  g._calm=()=>{
    swingAt=-Infinity;queued=null;inspectBeat=0;lastInspect=-1;pose(0,0);
    for(const clear of [..._foundryBursts]) {
      // Local showers are cosmetic and must disappear if the inspect is canceled.
      if(clear.parentModel===g)clear();
    }
  };
  g._itemInspectEnd=g._calm;
  g._foundry={blocks,core};
  g._tick=(dt,now,assembling)=>{
    if(assembling||itemInspect?.model===g)return;
    const age=now*1000-swingAt;
    let open=_eqSm(age/170)*(1-_eqSm((age-270)/76));
    if(meleeSlam?.model===g)open=['crouch','rise','hang','flip'].includes(meleeSlam.phase)?1:0;
    else if(meleeCombo?.anim&&activeSlot==='melee'&&meleeModels[selectedMeleeIdx]===g)
      open=Math.sin(Math.min(1,meleeCombo.anim.t/meleeCombo.anim.ms)*Math.PI)**2;
    pose(Number.isFinite(age)?open:0,Number.isFinite(age)?.28*Math.max(0,1-Math.abs(age-346)/300):0);
    if(queued&&now*1000>=queued.when){
      spawnFoundryBurst(queued.at,.70);playSoundEvent('foundry_clang',{volume:.9,minGap:100});queued=null;
    }
  };
  g._calm();g.position.set(.10,-.12,-.20);return g;
}

function buildIronJaws() {
  const g=new THREE.Group();
  const armor=gpFinish(0x28343d,.37,.73,'steel'), edge=gpFinish(0x718696,.32,.78,'steel');
  const steel=gpFinish(0xd3e2ea,.27,.66,'steel'), dark=GUN_MATS.inner(), grip=GUN_MATS.grip();
  const red=new THREE.MeshBasicMaterial({color:0xe91b30,toneMapped:false});
  const core=new THREE.MeshBasicMaterial({color:0xff273a,toneMapped:false});
  gpContouredPart(g,armor,[[-.091,-.032],[-.089,.027],[-.032,.052],[.099,.051],
    [.144,.024],[.142,-.027],[.109,-.047],[-.029,-.046]],.097);
  gpContouredPart(g,dark,[[.119,-.022],[.211,-.022],[.225,-.038],[.220,-.062],
    [.143,-.061],[.106,-.040]],.042);
  gpBox(g,grip,.026,.071,.029,0,-.004,.195,.12);
  for(const side of [-1,1]) {
    gpBox(g,edge,.015,.028,.032,side*.045,.056,.055);
    gpContouredPart(g,edge,[[-.055,.015],[-.041,.038],[.067,.038],[.108,.013],[.070,-.008],[-.048,-.009]],.009,side*.049);
    gpBox(g,dark,.006,.017,.067,side*.054,.016,.025);
    for(let i=0;i<5;i++) gpBox(g,red,.003,.011,.005,side*.058,.017,-.001+i*.013,.28);
    gpBox(g,steel,.005,.004,.025,side*.055,.025,-.045,.22);
  }
  gpBox(g,grip,.103,.018,.024,0,.068,.055);
  for(let i=0;i<6;i++) gpBox(g,dark,.008,.019,.026,-.041+i*.016,.069,.055);

  const throatZ=-.098;
  gpCyl(g,dark,.034,.034,.014,10,0,0,throatZ);
  gpCyl(g,core,.027,.027,.010,10,0,0,throatZ-.007).name='iron-jaws-throat';
  const throatRing=new THREE.Mesh(new THREE.TorusGeometry(.028,.003,5,10),edge);
  throatRing.position.z=throatZ-.014;g.add(throatRing);
  for(let i=0;i<5;i++) gpBox(g,armor,.004,.043,.007,(i-2)*.009,0,throatZ-.014,.12);

  const jaws=[], toothGeo=new THREE.ConeGeometry(.013,.027,3);
  const near=-.050, far=-.272, run=near-far, bend=.010, half=Math.PI*bend, circuit=2*(run+half);
  for(const side of [1,-1]) {
    const jaw=new THREE.Group();
    jaw.name=side>0?'iron-jaws-upper':'iron-jaws-lower';jaw.position.set(0,side*.020,-.073);g.add(jaw);
    const shape=pts=>pts.map(([z,y])=>[z,y*side]);
    gpContouredPart(jaw,armor,shape([[-.305,.004],[-.282,.021],[-.152,.034],[-.021,.035],
      [.014,.016],[.010,-.009],[-.070,-.013],[-.259,-.009]]),side>0?.086:.078);
    gpContouredPart(jaw,edge,shape([[-.298,.002],[-.275,.013],[-.101,.019],[-.041,.010],
      [-.064,-.003],[-.258,-.005]]),.090);
    gpBox(jaw,dark,.047,.007,.232,0,side*-.011,-.162);
    for(const x of [-.030,.030]) {
      gpBox(jaw,edge,.007,.009,.233,x,side*-.009,-.162);
      gpBox(jaw,red,.004,.005,.139,x,side*-.014,-.155);
      for(let i=0;i<4;i++) gpBox(jaw,steel,.011,.008,.007,x,side*.020,-.079-i*.039,.24*side);
    }
    for(const x of [-.052,.052]) {
      gpCyl(jaw,dark,.022,.022,.016,12,x,0,0,0,Math.PI/2);
      gpCyl(jaw,edge,.017,.017,.018,8,x,0,0,0,Math.PI/2);
      gpCyl(jaw,steel,.008,.008,.022,6,x,0,0,0,Math.PI/2);
    }
    const teeth=Array.from({length:13},()=>{
      const mesh=new THREE.Mesh(toothGeo,steel);mesh.scale.x=1.15;jaw.add(mesh);return mesh;
    });
    jaws.push({jaw,side,teeth});
  }
  let phase=0, rate=.046, lastSwing=-Infinity, contact=-Infinity, sustained=false, clanged=false;
  const pose=(open,heat)=>{
    for(const {jaw,side,teeth} of jaws) {
      jaw.rotation.x=side*open;
      teeth.forEach((tooth,i)=>{
        const d=(phase+circuit*(i+(side<0?.5:0))/teeth.length)%circuit;
        let y=-1,z=0,at=near-d;
        if(d>=run&&d<run+half) {
          const a=(d-run)/bend;y=-Math.cos(a);z=-Math.sin(a);at=far+bend*z;
        }else if(d>=run+half&&d<2*run+half) {
          y=1;at=far+(d-run-half);
        }else if(d>=2*run+half) {
          const a=(d-2*run-half)/bend;y=Math.cos(a);z=Math.sin(a);at=near+bend*z;
        }
        tooth.visible=y<.25; // The return side passes inside the armored jaw.
        tooth.position.set(0,side*(-.008+bend*y),at);
        tooth.rotation.x=Math.atan2(z,side*y);
      });
    }
    core.color.setRGB(.54+.46*heat,.012+.21*heat,.032+.14*heat);
  };
  g._onSwing=({revving,sawDry})=>{
    if(sawDry)return;
    const now=performance.now()/1000;
    sustained=revving||now-lastSwing<.205;
    lastSwing=now;
  };
  g._onSawContact=()=>{
    const now=performance.now()/1000;
    if(now>contact+.10)contact=now+(sustained?.024:.080);
  };
  g._itemInspectKind='ironJaws';
  g._itemInspectFrame=t=>{
    if(t<.66)clanged=false;
    const open=1.47*_eqSm((t-.18)/.24)*(1-_eqSm((t-.65)/.055));
    const ring=t>=.705?.085*Math.exp(-(t-.705)*38)*Math.abs(Math.sin((t-.705)*95)):0;
    const clamp=_eqSm((t-.65)/.055)*(1-_eqSm((t-.77)/.11));
    pose(.105-.096*clamp+open+ring, .30+.70*open/1.47);
    if(t>=.705&&!clanged) {
      clanged=true;playSoundEvent('iron_jaws_clang',{volume:1.24,minGap:0});
    }
  };
  g._calm=()=>{
    phase=0;rate=.046;lastSwing=contact=-Infinity;sustained=clanged=false;pose(.105,.28);
  };
  g._itemInspectEnd=g._calm;
  g._tick=(dt,now,assembling)=>{
    if(assembling||itemInspect?.model===g)return;
    const age=now-lastSwing, running=age<.22;
    const rev=activeSlot==='melee'&&meleeModels[selectedMeleeIdx]===g&&meleeAbilityBuff?.type==='revup'&&chainsawFuel>0;
    const loop=rev||(running&&sustained);
    rate+=((loop?1.44:running?.92:.046)-rate)*(1-Math.exp(-dt*22));
    phase=(phase+dt*rate)%circuit;
    let open=.105;
    if(loop)open=.14+.44*Math.pow(.5+.5*Math.sin(now*34),1.4);
    else if(running)open+=.65*_eqSm(age/.039)*(1-_eqSm((age-.044)/.052));
    const hitAge=now-contact;
    if(hitAge>=0&&hitAge<.093) {
      open=THREE.MathUtils.lerp(.009,open,_eqSm((hitAge-.038)/.055));
      if(g._soundedContact!==contact) {
        g._soundedContact=contact;playSoundEvent('iron_jaws_clamp',{volume:1.15,minGap:100});
      }
    }
    pose(open,.28+(loop?.46:0)+(hitAge>=0&&hitAge<.09?.23:0));
  };
  g._calm();g.position.set(.10,-.12,-.20);
  return g;
}

// 🗑️ Riot Shield → Trash Can Lid. Galvanised, dented, and legally a shield.
function buildBinLid() {
  const g = new THREE.Group();
  const zincMat = new THREE.MeshLambertMaterial({ color: 0xa8aeb4 });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x6e747a });
  const gripMat = new THREE.MeshLambertMaterial({ color: 0x2a2a2a });
  // The lid itself — a shallow dish facing the enemy.
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.170, 0.158, 0.020, 20), zincMat);
  face.rotation.x = Math.PI / 2; face.position.set(-0.04, 0, -0.100); g.add(face);
  // Rolled edge.
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.170, 0.011, 6, 20), zincMat);
  rim.position.set(-0.04, 0, -0.096); g.add(rim);
  // Pressed concentric rings — the stiffening ribs every metal lid has.
  [0.060, 0.104, 0.140].forEach((r, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.005, 4, 18), darkMat);
    ring.position.set(-0.04, 0, -0.108 - i * 0.002); g.add(ring);
  });
  // Raised dome in the middle.
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), zincMat);
  dome.rotation.x = -Math.PI / 2; dome.position.set(-0.04, 0, -0.114); g.add(dome);
  // Handle across the back, held like the shield's grip.
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.100, 0.016), gripMat);
  bar.position.set(0.020, 0, -0.056); g.add(bar);
  [[0.020, 0.052], [0.020, -0.052]].forEach(([x, y]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.016, 0.040), darkMat);
    leg.position.set(x, y, -0.074); g.add(leg);
  });
  g.position.set(0.10, -0.12, -0.20); return g;
}

// ☝️ Fists → Fist. Singular. Exactly the normal fist, just the one: the skin model has no second
// hand (the base model's is what alternates), so every punch comes from this one.
function buildSingleFist() { return buildFists(); }

const _gojoTex = {};
function _gojoPortalTex(kind) {
  if (_gojoTex[kind]) return _gojoTex[kind];
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  const pal = kind === 'blue' ? ['#f2fbff', '#52b0ff', '#1238d0', '#04104a'] : ['#fff0e8', '#ff5a44', '#b00010', '#3a0004'];
  const g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, pal[0]); g.addColorStop(0.25, pal[1]); g.addColorStop(0.7, pal[2]); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill();
  x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';          // the spiral arms
  for (let a = 0; a < 4; a++) {
    x.beginPath();
    for (let i = 0; i <= 40; i++) { const t = i / 40, r = 6 + t * 54, an = a * 1.5708 + t * 4.2; const px = 64 + Math.cos(an) * r, py = 64 + Math.sin(an) * r; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.strokeStyle = kind === 'blue' ? 'rgba(190,230,255,.55)' : 'rgba(255,200,180,.5)'; x.lineWidth = 3.5; x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  return (_gojoTex[kind] = t);
}
// The hand is the ordinary one (a clone of the default Fists, so it is exactly the same fist); only the portal is added.
function addLimitlessPortal(g, kind) {
  const hex = kind === 'blue' ? 0x4aa8ff : 0xff3a2a;
  const additive = (map, opacity) => new THREE.MeshBasicMaterial({ map, color: 0xffffff, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const P = new THREE.Group(); P.position.set(0, 0, -0.175); g.add(P);                    // the portal, hovering at the knuckles
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.062, 40), additive(_gojoPortalTex(kind), 1)); P.add(disc);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.115, 32), additive(_gojoPortalTex(kind), 0.28)); halo.position.z = -0.004; P.add(halo);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.006, 8, 40), new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })); P.add(ring);
  g._portal = P; g._disc = disc; g._halo = halo; g._ring = ring; g._kind = kind; g._boost = 0;
  g.userData.noWrap = true;
  return g;
}
function buildLimitless() {
  const idx = MELEE_ITEMS.findIndex(m => m.id === 'fists');
  const base = _baseMeleeModels[idx] || meleeModels[idx];              // the default fists, with everything the default skin has
  const g = addLimitlessPortal(base.clone(), 'blue');
  g.position.copy(base.position);
  const off = addLimitlessPortal((base._offHand || base).clone(), 'red');
  off.position.copy(MELEE_OFFHAND_REST_POS);
  off.visible = false;
  g._offHand = off; g._gojo = true; g._distinctHands = true;
  return g;
}
// Twin Knife was its own weapon; it is a skin now: the Knife's own model in each hand.
function buildTwinKnives() {
  const idx = MELEE_ITEMS.findIndex(m => m.id === 'knife');
  const base = _baseMeleeModels[idx] || meleeModels[idx];
  const g = base.clone();
  g.position.copy(base.position);
  const off = base.clone();
  off.position.copy(MELEE_OFFHAND_REST_POS);
  off.visible = false;
  g._offHand = off; g._distinctHands = true;
  return g;
}
const _gojoFlare = { blue: 0, red: 0 };
const GOJO = { count: 0, last: 0, st: null, ui: null, orb: null };
function _gojoFxMult() { try { return gameplaySettingMult('screenFx'); } catch (e) { return 1; } }
function _gojoUi() {
  if (GOJO.ui) return GOJO.ui;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'); svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.cssText = 'position:absolute;pointer-events:none;';
  svg.innerHTML = '<filter id="gojo-warp" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence id="gojo-turb" type="fractalNoise" baseFrequency="0.004 0.007" numOctaves="2" seed="4" result="n"/><feDisplacementMap id="gojo-disp" in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
  document.body.appendChild(svg);
  const veil = document.createElement('div');
  veil.style.cssText = 'position:fixed;inset:0;z-index:900;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 50%, rgba(190,120,255,0.10) 0%, rgba(120,40,235,0.42) 55%, rgba(40,0,90,0.78) 100%);mix-blend-mode:screen;';
  document.body.appendChild(veil);
  return (GOJO.ui = { svg, veil, turb: svg.querySelector('#gojo-turb'), disp: svg.querySelector('#gojo-disp'), on: false });
}
// strength 0..1: how hard the view is bent
function gojoWarp(strength, tsec) {
  const U = _gojoUi(), k = Math.max(0, Math.min(1, strength)) * _gojoFxMult(), cv = renderer.domElement;
  if (k < 0.01) { gojoWarpClear(); return; }
  U.on = true;
  U.disp.setAttribute('scale', String(Math.round(70 * k * (0.75 + 0.25 * Math.sin(tsec * 13)))));
  U.turb.setAttribute('baseFrequency', (0.004 + 0.004 * Math.sin(tsec * 2.1)).toFixed(4) + ' ' + (0.007 + 0.005 * Math.cos(tsec * 1.7)).toFixed(4));
  cv.style.filter = `url(#gojo-warp) saturate(${(1 + 0.5 * k).toFixed(2)}) hue-rotate(${(28 * k).toFixed(0)}deg)`;
  cv.style.transform = `scale(${(1 + 0.035 * k * Math.sin(tsec * 11)).toFixed(4)})`;
  U.veil.style.opacity = String((0.55 * k).toFixed(3));
}
function gojoWarpClear() {
  const U = GOJO.ui; if (!U || !U.on) return;
  U.on = false; renderer.domElement.style.filter = ''; renderer.domElement.style.transform = ''; U.veil.style.opacity = '0';
}
function _gojoOrb() {
  if (GOJO.orb) return GOJO.orb;
  const g = new THREE.Group(); g.visible = false; g.renderOrder = 999;
  const mk = (r, color, op) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending })); m.renderOrder = 999; m.frustumCulled = false; return m; };
  g._core = mk(0.07, 0xfaf0ff, 1); g._mid = mk(0.105, 0xa050ff, 0.85); g._halo = mk(0.17, 0x6a22e0, 0.38);
  g._ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.008, 8, 48), new THREE.MeshBasicMaterial({ color: 0xd8a8ff, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  g._ring.renderOrder = 999; g._ring.frustumCulled = false;
  g._blue = mk(0.05, 0x4aa8ff, 0.95); g._red = mk(0.05, 0xff3a2a, 0.95); g._blue.visible = g._red.visible = false;
  g.add(g._halo, g._mid, g._core, g._ring, g._blue, g._red);
  g.position.set(0, -0.02, -0.52);
  camera.add(g);
  return (GOJO.orb = g);
}
const _gE = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function gojoInspectBegin() {
  const now = performance.now();
  if (now - GOJO.last > 15000) GOJO.count = 0;
  GOJO.count++;
  const merge = GOJO.count >= 3;                                       // the first two are the ordinary look; the third goes on
  const amount = merge ? 0.5 + Math.random() * 0.5 : 0;               // how much they are merged: how big, how long
  const K = merge ? 2 : 3, period = 0.72;
  const st = { merge, amount, K, period, alt: (K + 0.5) * period, gather: 0.95, hold: 1.4 + 1.8 * amount, split: 0.95, t0: now, beat: 0, jumped: false, said: false };
  st.total = st.alt + (merge ? st.gather + st.hold + st.split : 0.15);
  if (merge) GOJO.count = 0;
  GOJO.st = st;
  return st;
}
function _gojoPoseHand(h, rest, u, towards) {                           // u: 0 at rest, 1 raised in front of the eyes
  h.rotation.order = 'YXZ';
  h.position.set(rest.x + towards * u, rest.y + 0.07 * u, rest.z - 0.04 * u);      // up and a little in, not into the middle of the screen
  h.rotation.set(-0.10 * u, -towards * 3.0 * u, 0);
  h._boost = u;
}
function gojoInspectStep(s) {
  const st = s.gojo, m = s.model, off = m._offHand, now = performance.now(), t = (now - st.t0) / 1000;
  if (t >= st.total) return false;
  const restM = s.base, restO = MELEE_OFFHAND_REST_POS;
  let ub = 0, ur = 0, strength = 0;
  if (t < st.alt) {                                                    // blue first, then red, up and down in turn
    const tau = t / st.period;
    ub = tau <= st.K ? 0.5 - 0.5 * Math.cos(2 * Math.PI * tau) : 0;
    ur = tau < 0.5 ? 0 : 0.5 - 0.5 * Math.cos(2 * Math.PI * (tau - 0.5));
    while (st.beat < 2 * st.K && t >= st.period * (0.5 + st.beat * 0.5)) {      // a tone as each one reaches the eyes
      _itemInspectBeat(st.beat % 2 === 0 ? 780 : 520, 0.05); st.beat++;
    }
    _gojoPoseHand(m, restM, ub, -0.025); _gojoPoseHand(off, restO, ur, 0.025);
  } else if (st.merge) {
    const orb = _gojoOrb(), tm = t - st.alt;
    if (tm < st.gather) {                                              // both come to the middle, and the portals lean into each other
      const k = _gE(tm / st.gather);
      m.rotation.order = off.rotation.order = 'YXZ';
      m.position.set(restM.x + (0.035 - restM.x) * k, restM.y + (-0.03 - restM.y) * k, restM.z + (-0.30 - restM.z) * k);
      off.position.set(restO.x + (-0.035 - restO.x) * k, restO.y + (-0.03 - restO.y) * k, restO.z + (-0.30 - restO.z) * k);
      m.rotation.set(-0.10 * k, 0.5 * k, 0); off.rotation.set(-0.10 * k, -0.5 * k, 0);
      m._boost = off._boost = 0.5 + 0.8 * k;
      orb.visible = k > 0.55;
      const g2 = Math.max(0, (k - 0.55) / 0.45);
      orb.scale.setScalar(0.15 + 0.85 * g2); orb._blue.visible = orb._red.visible = g2 < 1;
      orb._blue.position.set(-0.10 * (1 - g2), 0, 0); orb._red.position.set(0.10 * (1 - g2), 0, 0);
      strength = 0.25 * g2 * st.amount;
      if (!st.said && k > 0.9) { st.said = true; try { showAnnouncement('HOLLOW PURPLE', '', '#c08cff', 1500); } catch (e) {} }
    } else if (tm < st.gather + st.hold) {                             // it burns, and bends everything
      const th = (tm - st.gather) / st.hold, k = _gE(Math.min(1, th * 2.5));
      const jit = 0.004 * st.amount;
      m.position.set(0.035 + (Math.random() - 0.5) * jit, -0.03 + (Math.random() - 0.5) * jit, -0.30); off.position.set(-0.035 + (Math.random() - 0.5) * jit, -0.03 + (Math.random() - 0.5) * jit, -0.30);
      orb.visible = true; orb._blue.visible = orb._red.visible = false;
      orb.scale.setScalar(1 + (1.2 + 2.6 * st.amount) * _gE(th));
      orb._ring.rotation.z = t * 5; orb._ring.rotation.x = t * 2.3;
      orb._halo.material.opacity = 0.32 + 0.12 * Math.sin(t * 17);
      strength = st.amount * (0.25 + 0.75 * k);
      if (th < 0.05 && !st.flashed) { st.flashed = true; flashScreen('rgba(214,170,255,0.65)', 420); }
    } else {                                                           // it comes apart: red and blue, and you are thrown back a step
      const ts = (tm - st.gather - st.hold) / st.split, k = _gE(ts);
      if (!st.jumped) {
        st.jumped = true;
        const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); f.y = 0; if (f.lengthSq() > 1e-4) f.normalize();
        _extVel.x -= f.x * 9; _extVel.z -= f.z * 9; playerYVel = Math.max(playerYVel, 5.2); window._blastCarry = false;
        flashScreen('rgba(235,225,255,0.55)', 380);
        try { playSoundEvent('air_burst', { volume: 0.9, minGap: 0 }); } catch (e) {}
      }
      const orb2 = _gojoOrb();
      orb2._blue.visible = orb2._red.visible = true;
      orb2._core.material.opacity = orb2._mid.material.opacity = orb2._halo.material.opacity = Math.max(0, 1 - k * 1.4) * 0.9;
      orb2._ring.material.opacity = Math.max(0, 0.9 - k * 1.4);
      orb2.scale.setScalar(Math.max(0.2, (1 + 1.2 + 2.6 * st.amount) * (1 - k * 0.55)));
      orb2._blue.position.set(-0.30 * k / orb2.scale.x * 1.0, 0, 0); orb2._red.position.set(0.30 * k / orb2.scale.x, 0, 0);
      orb2.visible = ts < 0.8;
      const back = _gE(ts * 1.1);
      m.rotation.order = off.rotation.order = 'YXZ';
      m.position.set(0.035 + (restM.x - 0.035) * back, -0.03 + (restM.y + 0.03) * back, -0.30 + (restM.z + 0.30) * back);
      off.position.set(-0.035 + (restO.x + 0.035) * back, -0.03 + (restO.y + 0.03) * back, -0.30 + (restO.z + 0.30) * back);
      m.rotation.set(-0.10 * (1 - back), 0.5 * (1 - back), 0); off.rotation.set(-0.10 * (1 - back), -0.5 * (1 - back), 0);
      m._boost = off._boost = 1.3 * (1 - back);
      strength = st.amount * (1 - k);
    }
    gojoWarp(strength, t);
    return true;
  } else {
    m.position.copy(restM); off.position.copy(restO); m.rotation.set(0, 0, 0); off.rotation.set(0, 0, 0); m._boost = off._boost = 0;
  }
  return true;
}
function gojoEnd(st) {
  GOJO.last = performance.now(); GOJO.st = null;
  if (GOJO.orb) { GOJO.orb.visible = false; GOJO.orb._core.material.opacity = 1; GOJO.orb._mid.material.opacity = 0.85; GOJO.orb._halo.material.opacity = 0.38; GOJO.orb._ring.material.opacity = 0.9; }
  gojoWarpClear();
  const i = MELEE_ITEMS.findIndex(x => x.id === 'fists'), m = meleeModels.has(i) ? meleeModels[i] : null;
  if (m && m._gojo) { m._boost = 0; if (m._offHand) m._offHand._boost = 0; }
}
// every frame: the portals swirl and breathe, and flare when a punch lands
eachFrame('limitless-fx', updateGojoFx, 'hammer-sickle');
function updateGojoFx(dt) {
  const m = activeSlot === 'melee' && meleeModels.has(selectedMeleeIdx) ? meleeModels[selectedMeleeIdx] : null;
  if (GOJO.ui && GOJO.ui.on && !(itemInspect && itemInspect.gojo)) gojoWarpClear();       // (an inspect cut short must not leave the view bent)
  if (!m || !m._gojo || !m.visible) return;
  const t = performance.now() / 1000;
  for (const h of [m, m._offHand]) {
    if (!h || !h._portal) continue;
    const red = h._kind === 'red', fl = _gojoFlare[h._kind];
    h._disc.rotation.z += dt * (red ? -2.8 : 2.4); h._halo.rotation.z -= dt * (red ? -1.2 : 1.0); h._ring.rotation.z += dt * 0.8;
    const pulse = 1 + 0.07 * Math.sin(t * 5.5 + (red ? 1.7 : 0));
    h._portal.scale.setScalar(pulse * (1 + 0.55 * (h._boost || 0) + fl * 0.9));
    h._halo.material.opacity = 0.28 + 0.2 * (h._boost || 0) + 0.4 * fl;
    _gojoFlare[h._kind] = Math.max(0, fl - dt * 3.5);
  }
}
// a punch that lands: a flash in the colour of the fist that threw it
function gojoOnFistHit(model, pos) {
  if (!model || !model._gojo) return;
  const red = !!model._punchLeft;                                       // (the left hand is the red one)
  _gojoFlare[red ? 'red' : 'blue'] = 1.2;
  flashScreen(red ? 'rgba(255,50,40,0.40)' : 'rgba(70,150,255,0.40)', 280);
  try { spawnAbilityAOEFX(pos.clone(), 1.1, red ? 0xff2a2a : 0x4aa8ff); } catch (e) {}
}

// 🔱 Spear → Trident. Three points where there was one: a gold head with a teal gem, curling side prongs with barbs, and a few
// drops of water that never quite fall.
function buildTrident() {
  const g = new THREE.Group();
  const gold = new THREE.MeshPhongMaterial({ color: 0xd4a935, shininess: 130, specular: 0xfff0b0 });
  const teal = new THREE.MeshPhongMaterial({ color: 0x1f9fae, shininess: 110, specular: 0xbffcff });
  const gem  = new THREE.MeshBasicMaterial({ color: 0x7af0ff });
  const drop = new THREE.MeshBasicMaterial({ color: 0xaaf4ff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const along = (geo, mat, z, x = 0, y = 0, tipForward = false) => { const m = new THREE.Mesh(geo, mat); m.rotation.x = tipForward ? -Math.PI / 2 : Math.PI / 2; m.position.set(x, y, z); g.add(m); return m; };
  along(new THREE.CylinderGeometry(0.0085, 0.0085, 0.52, 10), teal, 0.040);                         // the shaft
  for (let i = 0; i < 4; i++) along(new THREE.CylinderGeometry(0.0105, 0.0105, 0.010, 10), gold, 0.18 + i * 0.045);   // gold bands
  along(new THREE.ConeGeometry(0.012, 0.030, 10), gold, 0.325, 0, 0, false);                       // the butt cap
  along(new THREE.CylinderGeometry(0.016, 0.012, 0.024, 12), gold, -0.222);                         // the collar under the head
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 12, 9), gold); boss.position.set(0, 0, -0.238); boss.scale.set(1, 1, 0.8); g.add(boss);   // the boss the three prongs grow out of
  // the centre prong: straight and long, with a leaf-shaped head and two barbs
  along(new THREE.CylinderGeometry(0.0078, 0.0095, 0.110, 10), gold, -0.292);
  along(new THREE.ConeGeometry(0.0175, 0.062, 4), gold, -0.378, 0, 0, true);                        // the head: a flat arrow
  for (const sd of [-1, 1]) {
    const barb = new THREE.Mesh(new THREE.ConeGeometry(0.0055, 0.026, 6), gold);
    barb.rotation.set(Math.PI / 2 + 0.25, 0, -sd * 0.75); barb.position.set(sd * 0.0125, 0, -0.350); g.add(barb);   // turned back
  }
  // the side prongs: they sweep out from the boss in a curve, then run straight forward and end in a point, like Poseidon's
  for (const sd of [-1, 1]) {
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, -0.238), new THREE.Vector3(sd * 0.018, 0, -0.244), new THREE.Vector3(sd * 0.036, 0, -0.262),
      new THREE.Vector3(sd * 0.045, 0, -0.288), new THREE.Vector3(sd * 0.046, 0, -0.326)]);
    const prong = new THREE.Mesh(new THREE.TubeGeometry(path, 18, 0.0058, 8, false), gold); g.add(prong);
    along(new THREE.ConeGeometry(0.0105, 0.044, 4), gold, -0.348, sd * 0.046, 0, true);             // the point
    const barb = new THREE.Mesh(new THREE.ConeGeometry(0.0048, 0.022, 6), gold);
    barb.rotation.set(Math.PI / 2 + 0.2, 0, sd * 0.8); barb.position.set(sd * 0.054, 0, -0.318); g.add(barb);          // a barb on the outside of each
  }
  const jewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.0095, 0), gem); jewel.position.set(0, 0, -0.238); jewel.scale.set(1, 1, 1.3); g.add(jewel);
  [[-0.030, 0.030, -0.205, 0.0050], [0.034, -0.026, -0.190, 0.0040], [0.012, 0.040, -0.175, 0.0045]].forEach(([x, y, z, r]) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), drop); d.position.set(x, y, z); g.add(d);
  });
  g.position.set(0.10, -0.12, -0.20); return g;
}

// The swing code owns a melee model's own transform and rewrites it every
// frame, so a whole-object entrance -- a toss, a flip -- has to happen one
// level down, on a pivot group. The pivot sits where the object would really
// turn: the middle of an axe, the pin of a butterfly knife.
function _mPivot(g, x, y, z) {
  const P = new THREE.Group(); P.position.set(x, y, z); g.add(P); g._pivot = P; return P;
}
function _eqCrystalMats() {
  return [
    new THREE.MeshPhongMaterial({ color: 0x8ae8ff, emissive: 0x1a5a7a, emissiveIntensity: 0.6,
      shininess: 220, specular: 0xffffff, transparent: true, opacity: 0.78 }),
    new THREE.MeshPhongMaterial({ color: 0x9a6aff, emissive: 0x3a1a8a, emissiveIntensity: 0.6,
      shininess: 220, specular: 0xffffff, transparent: true, opacity: 0.82 }),
  ];
}

function buildButterflyKnife() {
  // 🦋 Knife -> butterfly knife. Two handles on pins either side of the blade;
  // drawn, they flip round it, one chasing the other, and close as the grip.
  const g = new THREE.Group();
  const steel = new THREE.MeshPhongMaterial({ color: 0xc8d0d8, shininess: 220, specular: 0xffffff });
  const edge  = new THREE.MeshPhongMaterial({ color: 0xf0f4f8, shininess: 240, specular: 0xffffff });
  const hand  = new THREE.MeshPhongMaterial({ color: 0x2a2f3a, shininess: 120, specular: 0x8a9ab8 });
  const cut   = new THREE.MeshBasicMaterial({ color: 0x0c0e12 });
  const gold  = new THREE.MeshPhongMaterial({ color: 0xd8aa3a, shininess: 190, specular: 0xfff0b0 });
  const P = _mPivot(g, 0, 0.030, -0.030);      // the pin
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.022, 0.110), steel);
  blade.position.set(0, 0, -0.060); P.add(blade);
  const bevel = new THREE.Mesh(new THREE.BoxGeometry(0.0045, 0.006, 0.100), edge);
  bevel.position.set(0, -0.008, -0.062); P.add(bevel);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0, 0.011, 0.032, 3), steel);
  tip.rotation.x = -Math.PI / 2; tip.position.set(0, 0.000, -0.131); P.add(tip);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.024, 8), gold);
  pin.rotation.z = Math.PI / 2; P.add(pin);
  const handle = (x, latch) => {
    const H = new THREE.Group(); H.position.set(x, 0, 0); P.add(H);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.018, 0.124), hand);
    bar.position.set(0, 0, 0.064); H.add(bar);
    for (let i = 0; i < 3; i++) {                     // skeletonised cut-outs
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.0065, 0.008, 0.020), cut);
      c.position.set(0, 0, 0.034 + i * 0.030); H.add(c);
    }
    const capM = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.020, 0.008), gold);
    capM.position.set(0, 0, 0.126); H.add(capM);
    if (latch) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.024), gold);
      l.position.set(-0.004, -0.010, 0.120); l.rotation.x = 0.3; H.add(l);
    }
    return H;
  };
  g._bali = [handle(0.006, false), handle(-0.006, true)];
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildLaserKatana() {
  // ⚔️ Katana -> laser katana. A wrapped hilt and a glowing tsuba; drawn, the
  // blade runs out of the hilt, overshoots a hair, and hums.
  const g = new THREE.Group();
  const wrapM = new THREE.MeshPhongMaterial({ color: 0x16181e, shininess: 40, specular: 0x4a5058 });
  const silver= new THREE.MeshPhongMaterial({ color: 0xc8ced6, shininess: 200, specular: 0xffffff });
  const tsubaM= new THREE.MeshPhongMaterial({ color: 0x2a2e36, shininess: 150, specular: 0xa0a8b8 });
  const neon  = new THREE.MeshBasicMaterial({ color: 0xff3ac8 });
  const coreM = new THREE.MeshBasicMaterial({ color: 0xfff2fc });
  const glowM = new THREE.MeshBasicMaterial({ color: 0xff3ac8, transparent: true, opacity: 0.45 });
  const P = _mPivot(g, 0, 0.022, -0.020);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.150, 12), wrapM);
  hilt.rotation.x = Math.PI / 2; hilt.position.set(0, 0, 0.078); P.add(hilt);
  for (let i = 0; i < 6; i++) {                         // the diamond wrap
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.006, 0.010), silver);
    d.position.set(0, 0, 0.020 + i * 0.022); d.rotation.z = 0.785; P.add(d);
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.013, 0.014, 12), silver);
  cap.rotation.x = Math.PI / 2; cap.position.set(0, 0, 0.158); P.add(cap);
  const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.008, 20), tsubaM);
  tsuba.rotation.x = Math.PI / 2; P.add(tsuba);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0025, 6, 24), neon);
  ring.position.z = -0.005; P.add(ring);
  const habaki = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.022, 0.014), silver);
  habaki.position.z = -0.011; P.add(habaki);
  // The blade grows along -Z from the guard, so its group sits AT the guard.
  const B = new THREE.Group(); B.position.set(0, 0, -0.016); P.add(B);
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.016, 0.300), coreM);
  core.position.z = -0.150; B.add(core);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.028, 0.306), glowM);
  glow.position.z = -0.152; B.add(glow);
  g._blade = B;
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildFrostAxe() {
  // 🪓 Combat axe -> frost axe. A haft with an ice blade on it; drawn, it is
  // tossed up, turns end over end twice, and is caught.
  const g = new THREE.Group();
  const [ice, deep] = _eqCrystalMats();
  const wood  = new THREE.MeshPhongMaterial({ color: 0x3a2818, shininess: 60, specular: 0x6a5040 });
  const wrap  = new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 30, specular: 0x4a5058 });
  const rime  = new THREE.MeshPhongMaterial({ color: 0xf2faff, shininess: 200, specular: 0xffffff });
  const OCT = new THREE.OctahedronGeometry(0.5, 0);
  // The pivot is near the head: an axe's weight is at the business end, and
  // that is what it turns about when it is thrown.
  const P = _mPivot(g, 0, 0.025, -0.090);
  const haft = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.300, 10), wood);
  haft.rotation.x = Math.PI / 2; haft.position.set(0, 0, 0.100); P.add(haft);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.080, 10), wrap);
  grip.rotation.x = Math.PI / 2; grip.position.set(0, 0, 0.200); P.add(grip);
  const blade = new THREE.Mesh(OCT, ice);
  blade.scale.set(0.012, 0.110, 0.074); blade.position.set(0, -0.026, -0.036); P.add(blade);
  const beard = new THREE.Mesh(OCT, deep);
  beard.scale.set(0.010, 0.050, 0.040); beard.position.set(0, -0.070, -0.020); P.add(beard);
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.010, 0.040, 6), deep);
  spike.position.set(0, 0.034, -0.036); P.add(spike);
  const socket = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.030, 0.026), wrap);
  socket.position.set(0, 0, -0.036); P.add(socket);
  for (let i = 0; i < 4; i++) {                        // frost creeping down the haft
    const r = new THREE.Mesh(OCT, rime);
    r.scale.set(0.012, 0.012, 0.016);
    r.position.set((i % 2 ? 1 : -1) * 0.008, 0.004, -0.008 + i * 0.020); P.add(r);
  }
  g._equipGlow = [ice, deep];
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildSakuraKatana() {
  // 🌸 Katana -> Sakura Katana. White hilt, a gold flower for a tsuba, a pink
  // hamon along the edge. Drawn, it blooms out of a swirl of petals; held, it
  // keeps shedding them.
  const g = new THREE.Group();
  const O = [0, 0.022, -0.020];
  const steel = new THREE.MeshPhongMaterial({ color: 0xdfe6ee, shininess: 230, specular: 0xffffff });
  const whiteW = new THREE.MeshPhongMaterial({ color: 0xf6f0f2, shininess: 40, specular: 0x999999 });
  const pink = new THREE.MeshBasicMaterial({ color: 0xff9ec4 });
  const gold = new THREE.MeshPhongMaterial({ color: 0xd8aa3a, shininess: 190, specular: 0xfff0b0 });
  const add = (geo, mat, x, y, z, rx = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x + O[0], y + O[1], z + O[2]); m.rotation.set(rx, 0, rz); g.add(m); return m;
  };
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.150, 12), whiteW, 0, 0, 0.078, Math.PI / 2);       // hilt
  for (let i = 0; i < 6; i++) add(new THREE.BoxGeometry(0.026, 0.006, 0.010), pink, 0, 0, 0.020 + i * 0.022, 0, 0.785);
  add(new THREE.CylinderGeometry(0.014, 0.013, 0.014, 12), gold, 0, 0, 0.158, Math.PI / 2);          // kashira
  for (let i = 0; i < 5; i++) {                                                                      // the flower
    const a = (i / 5) * Math.PI * 2;
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 12), gold, Math.cos(a) * 0.016, Math.sin(a) * 0.016, 0, Math.PI / 2);
  }
  add(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 12), pink, 0, 0, -0.002, Math.PI / 2);
  add(new THREE.BoxGeometry(0.010, 0.022, 0.014), gold, 0, 0, -0.011);                              // habaki
  add(new THREE.BoxGeometry(0.005, 0.020, 0.300), steel, 0, 0, -0.160);                             // blade
  add(new THREE.BoxGeometry(0.0053, 0.004, 0.290), pink, 0, -0.006, -0.160);                        // hamon
  add(new THREE.BoxGeometry(0.005, 0.012, 0.030), steel, 0, 0.004, -0.318, -0.6);                   // kissaki
  const petalGeo = new THREE.CircleGeometry(0.006, 6);
  const petalMats = [0xffb7d5, 0xffc9e0, 0xff9ec4].map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  const drift = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(petalGeo, petalMats[i % 3]); m.userData.eqFx = true; g.add(m);
    drift.push({ m, t: Math.random(), speed: 0.35 + Math.random() * 0.3, phase: Math.random() * 6 });
  }
  const respawn = d => { d.z = O[2] - 0.31 + Math.random() * 0.30; d.x0 = (Math.random() - 0.5) * 0.01; d.y0 = O[1] + 0.006; };
  drift.forEach(respawn);
  g._tick = (dt, now, assembling) => {
    for (const d of drift) {
      if (assembling) { d.m.visible = false; continue; }
      d.t += dt * d.speed;
      if (d.t > 1) { d.t -= 1; respawn(d); }
      d.m.visible = true;
      d.m.position.set(d.x0 + Math.sin(d.t * 6 + d.phase) * 0.02, d.y0 - d.t * 0.10, d.z + d.t * 0.03);
      d.m.rotation.set(d.t * 5 + d.phase, d.t * 3, d.t * 4);
      d.m.scale.set(1, 0.6, 1).multiplyScalar(Math.max(0.001, 1 - d.t));
    }
  };
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildTidalFang() {
  // 🌊 Katana -> Tidal Fang. A captured wave: a slim, mirror-bright blade of blue water with a white foam spine, a wave curling over it
  // near the tip and the tip hooked like a fang. Foam crawls along the edge and bubbles rise inside it. Drawn, the water rises up in the blade.
  // Every deflect sweeps the raised blade across the view and leaves a blue metal ribbon where it went.
  // (The parts stay direct children of the model: the draw-in entrance moves those, and `_water` has to be one of them.)
  const g = new THREE.Group();
  const O = [0, 0.022, -0.020];
  const navy = new THREE.MeshPhongMaterial({ color: 0x12283c, shininess: 120, specular: 0x8aaac6 });
  const pearl = new THREE.MeshPhongMaterial({ color: 0xeaf6f4, shininess: 300, specular: 0xffffff });
  const brass = new THREE.MeshPhongMaterial({ color: 0xc89a48, shininess: 300, specular: 0xfff0b0 });
  const water = new THREE.MeshPhongMaterial({ color: 0x4cc6f2, emissive: 0x0e6a9e, emissiveIntensity: 0.6, shininess: 900, specular: 0xffffff, transparent: true, opacity: 0.96 });
  const deep = new THREE.MeshPhongMaterial({ color: 0x1a86cc, emissive: 0x083a60, emissiveIntensity: 0.55, shininess: 900, specular: 0xffffff, transparent: true, opacity: 0.97 });
  const foamM = new THREE.MeshBasicMaterial({ color: 0xf4ffff });
  const glintM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x + O[0], y + O[1], z + O[2]); m.rotation.set(rx, ry, 0); g.add(m); return m;
  };
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.150, 12), navy, 0, 0, 0.078, Math.PI / 2);        // the hilt
  for (let i = 0; i < 5; i++) add(new THREE.TorusGeometry(0.0125, 0.0016, 6, 16), brass, 0, 0, 0.030 + i * 0.026);   // its brass bands
  add(new THREE.SphereGeometry(0.014, 12, 10), pearl, 0, 0, 0.160);                               // the pearl pommel
  add(new THREE.CylinderGeometry(0.030, 0.030, 0.006, 20), pearl, 0, 0, 0, Math.PI / 2);          // the guard: a shell
  for (let i = 0; i < 8; i++) {                                                                    // with a scalloped rim
    const a = i / 8 * Math.PI * 2;
    add(new THREE.SphereGeometry(0.0048, 8, 6), brass, Math.cos(a) * 0.030, Math.sin(a) * 0.030, 0);
  }
  add(new THREE.BoxGeometry(0.008, 0.016, 0.014), brass, 0, 0, -0.011);                           // the collar
  g._water = add(new THREE.BoxGeometry(0.0055, 0.020, 0.290), water, 0, 0, -0.160);               // the blade: water, and slim. It rises on the draw.
  add(new THREE.BoxGeometry(0.0068, 0.0075, 0.290), deep, 0, -0.0075, -0.160);                    // the deep, along the edge
  add(new THREE.BoxGeometry(0.0012, 0.0045, 0.270), glintM, 0.0030, 0.0035, -0.160);              // a bright glint down the flat
  add(new THREE.BoxGeometry(0.0012, 0.0045, 0.270), glintM, -0.0030, 0.0035, -0.160);
  add(new THREE.ConeGeometry(0.0105, 0.080, 4), water, 0, 0.0, -0.345, -Math.PI / 2 - 0.12);     // the fang: the tip, hooked down
  add(new THREE.TorusGeometry(0.020, 0.0062, 8, 16, Math.PI * 0.9), water, 0, 0.011, -0.215, 0, -Math.PI / 2);   // the wave curling over
  add(new THREE.SphereGeometry(0.0060, 8, 6), foamM, 0, 0.011 + 0.0065, -0.215 - 0.0190);                          // its foam lip
  add(new THREE.TorusGeometry(0.012, 0.0046, 8, 12, Math.PI * 0.9), water, 0, 0.011, -0.100, 0, -Math.PI / 2);   // a smaller one behind
  add(new THREE.SphereGeometry(0.0044, 8, 6), foamM, 0, 0.011 + 0.0038, -0.100 - 0.0114);
  add(new THREE.BoxGeometry(0.0034, 0.0038, 0.290), foamM, 0, 0.0122, -0.160);                    // the foam along the spine
  const beads = [], N = 9;                                                                          // foam crawling along it
  for (let i = 0; i < N; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 8, 6), foamM);
    m.userData.eqFx = true; g.add(m); beads.push(m);
  }
  const bubbleM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false });
  const bubbles = [];
  for (let i = 0; i < 6; i++) {                                                                     // and bubbles rising in the water
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.0022 + (i % 3) * 0.0005, 6, 5), bubbleM);
    m.userData.eqFx = true; g.add(m); bubbles.push(m);
  }
  g._tick = (dt, now, assembling) => {
    for (const m of beads) m.visible = !assembling;
    for (const m of bubbles) m.visible = !assembling;
    if (assembling) return;
    beads.forEach((m, i) => {
      const u = (now * 0.24 + i / N) % 1, edge = i % 2 === 0;
      m.position.set(O[0] + Math.sin(now * 5 + i) * 0.003, O[1] + (edge ? -0.0120 : 0.0130) + Math.sin(now * 7 + i * 2) * 0.001, O[2] - 0.02 - u * 0.30);
      m.scale.setScalar(0.7 + 0.5 * Math.sin(u * Math.PI));                                          // swell mid-blade, vanish at the ends
    });
    bubbles.forEach((m, i) => {
      const u = (now * 0.35 + i * 0.17) % 1;
      m.position.set(O[0] + Math.sin(now * 3 + i * 1.7) * 0.0018, O[1] - 0.008 + u * 0.017, O[2] - 0.05 - i * 0.04);
      m.scale.setScalar(Math.sin(u * Math.PI) + 0.05);
    });
  };
  // Face the flat of the blade toward the player before spinning about the grip.
  let flick = null, homes = null, direction = 1;
  const raiseMs = 90, settleMs = 145;
  const pivot = new THREE.Vector3(), tmpV = new THREE.Vector3(), roll = new THREE.Quaternion();
  const modelWorld = new THREE.Quaternion(), viewWorld = new THREE.Quaternion(), axis = new THREE.Vector3();
  const upright = new THREE.Quaternion(), lifted = new THREE.Quaternion();
  const fanUpright = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0,0,1), new THREE.Vector3(-1,0,0), new THREE.Vector3(0,-1,0)
  ));
  g._fangFrame = now => flick ? _eqSm(_eqClamp(Math.min((now-flick.t0)/raiseMs,
    flick.release == null ? 1 : 1-(now-flick.release)/settleMs))) : 0;
  const spinBy = (q) => {                                                                             // every part turned by q about the grip
    for (const [c,h] of homes) {
      c.position.copy(h.p).sub(pivot).applyQuaternion(q).add(pivot); c.quaternion.copy(q).multiply(h.q);
    }
  };
  const spunPoint = (v, q) => tmpV.copy(v).sub(pivot).applyQuaternion(q).add(pivot).clone();
  const BLADE = [new THREE.Vector3(O[0], O[1], O[2] - 0.02), new THREE.Vector3(O[0], O[1], O[2] - 0.385)];   // hilt end, tip
  const trail = [];                                                                                   // [{a: Vector3, b: Vector3, t}] newest last
  let ribbon = null;
  const rebuildRibbon = (nowMs) => {
    if (!ribbon) {
      const mk = (col, op, wide) => {
        const geo = new THREE.BufferGeometry();
        const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
        const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = 998; m.userData = { col, wide }; scene.add(m); return m;
      };
      ribbon = [mk(0x1c78ff, 0.9, 1), mk(0xd8f6ff, 1, 0.12)];                                         // the body of it, and a hot white-blue core line
    }
    const n = trail.length;
    for (const m of ribbon) {
      if (n < 2) { m.visible = false; continue; }
      m.visible = true;
      const pos = new Float32Array(n * 2 * 3), col = new Float32Array(n * 2 * 3), idx = [];
      const c = new THREE.Color(m.userData.col), w = m.userData.wide;
      for (let i = 0; i < n; i++) {
        const s = trail[i], age = Math.min(1, (nowMs - s.t) / 420), k = (1 - age) * (1 - age);          // sharp: bright at the blade, gone by the end
        const mid = s.a.clone().lerp(s.b, 0.5);
        const a = mid.clone().lerp(s.a, w), b = mid.clone().lerp(s.b, w);
        pos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
        const tip = 0.35 + 0.65 * k;                                                                    // brighter near the tip edge, like polished metal
        col.set([c.r * k, c.g * k, c.b * k, c.r * k * tip, c.g * k * tip, c.b * k * tip], i * 6);
        if (i < n - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      m.geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      m.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
      m.geometry.setIndex(idx); m.geometry.computeBoundingSphere();
    }
  };
  const endFlick = () => {
    if (homes) { for (const [c,h] of homes) { c.position.copy(h.p); c.quaternion.copy(h.q); } homes = null; }
    flick = null;
    if (ribbon) { for (const m of ribbon) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } ribbon = null; }
    trail.length = 0;
  };
  g._fangDeflect = (impact = true) => {
    if (_equip && _equip.model === g) return;                                                          // not while it is being drawn
    const start = performance.now();
    if (flick && flick.release == null && impact) {
      flick.angle += Math.max(0,start-Math.max(flick.last,flick.t0+raiseMs))*flick.sign*Math.PI*2*flick.rate/1000;
      flick.last = start;
      flick.rate = Math.min(13, flick.rate+1);
      return;
    }
    if (flick) endFlick();
    const parts = g._heldItem ? [g._heldItem] : g.children;
    homes = new Map(parts.map(c=>[c,{p:c.position.clone(),q:c.quaternion.clone()}]));
    if (g._hands) pivot.copy(g._hands.gripAt);
    else pivot.set(O[0],O[1],O[2]+.078);
    const run = flick = { t0:start, last:start, angle:0, rate:impact ? 4 : 3, release:null, sign:direction, epoch:matchEpoch };
    direction *= -1;
    const tick = () => {
      if (flick!==run) return;
      const nowMs=performance.now(), age=nowMs-run.t0;
      if (run.epoch !== matchEpoch || !g.visible || (_equip && _equip.model === g)) { endFlick(); return; }
      if (run.release == null && !holdingReflectKatana()) run.release = nowMs;
      if (homes) {
        applyMeleeDeflectPose(g);
        camera.getWorldQuaternion(viewWorld);
        g.getWorldQuaternion(modelWorld).invert();
        viewWorld.premultiply(modelWorld);
        axis.set(0,0,1).applyQuaternion(viewWorld);
        upright.copy(viewWorld).multiply(fanUpright);
        lifted.identity().slerp(upright,g._fangFrame(nowMs));
        if (run.release == null) run.angle += Math.max(0,nowMs-Math.max(run.last,run.t0+raiseMs))*run.sign*Math.PI*2*run.rate/1000;
        run.last = nowMs;
        const q=roll.setFromAxisAngle(axis,run.angle).multiply(lifted);
        if (run.release != null) q.slerp(upright.identity(), _eqSm(_eqClamp((nowMs-run.release)/settleMs)));
        spinBy(q);
        if (age>=raiseMs && run.release == null) {
          trail.push({ a:g.localToWorld(spunPoint(BLADE[0],q)), b:g.localToWorld(spunPoint(BLADE[1],q)), t:nowMs });
        }
        if (run.release != null && nowMs-run.release>=settleMs) homes=null;
      }
      while (trail.length && (nowMs - trail[0].t > 420 || trail.length > 18)) trail.shift();
      if (ribbon || trail.length>=2) rebuildRibbon(nowMs);
      if (!homes && !trail.length) { endFlick(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildEventHorizonKatana() {
  const g=new THREE.Group(),steel=gpFinish(0x26233a,.28,.77,'steel'),grip=GUN_MATS.grip();
  const edge=new THREE.MeshBasicMaterial({color:0x7661b4});
  const profile=[[0,-.010],[.20,-.010],[.33,-.005],[.40,.003],[.433,.026],[.34,.017],[.20,.014],[0,.014]];
  // The star field is clipped by the blade geometry, not a cloud around it.
  const outline=new THREE.Shape(profile.map(([x,y])=>new THREE.Vector2(x,y)));
  const geo=new THREE.ShapeGeometry(outline);
  const stars=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,uniforms:{uTime:{value:0}},
    vertexShader:`
      varying vec2 vBlade;
      void main(){vBlade=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
    `,
    fragmentShader:`
      uniform float uTime;
      varying vec2 vBlade;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec2 cells=vBlade*vec2(106.0,174.0)+vec2(uTime*.55,0.0);
        vec2 id=floor(cells),f=fract(cells),shift=vec2(hash(id+9.0),hash(id+17.0))*.52+.24;
        float seed=hash(id),d=length(f-shift);
        float pulse=.56+.44*sin(uTime*2.8+seed*19.0);
        float point=(1.0-smoothstep(.065,.16,d))*step(.44,seed);
        float cloud=pow(.5+.5*sin(vBlade.x*64.0+vBlade.y*122.0-uTime*1.25),4.0);
        vec3 night=vec3(.014,.010,.027)+vec3(.065,.025,.115)*cloud;
        vec3 glimmer=mix(vec3(.49,.29,.96),vec3(.88,.93,1.0),step(.83,seed));
        gl_FragColor=vec4(night+glimmer*point*(.45+.55*pulse),1.0);
      }
    `,
  });
  for(const side of [-1,1]){
    const face=new THREE.Mesh(geo,stars);face.position.set(side*.006,0,.045);face.rotation.y=Math.PI/2;g.add(face);
    face.onBeforeRender=()=>{stars.uniforms.uTime.value=performance.now()*.001;};
  }
  gpPlate(g,steel,profile.map(([z,y])=>[.045-z,y]),.008);
  gpPlate(g,edge,[[.045,-.010],[-.155,-.010],[-.285,-.005],[-.355,.003],[-.388,.026],[-.355,.001],[-.285,-.007],[-.155,-.012],[.045,-.012]],.007);
  gpBox(g,steel,.045,.067,.010,0,0,.051);
  const collar=new THREE.Mesh(new THREE.TorusGeometry(.030,.003,8,24),edge);collar.position.z=.056;g.add(collar);
  gpBox(g,grip,.022,.024,.158,0,0,.137);
  for(let i=0;i<6;i++)gpBox(g,steel,.024,.025,.006,0,0,.074+i*.024,0,.3);
  gpBox(g,steel,.029,.030,.012,0,0,.217);
  g.userData.eventHorizonBlade=true;
  g.position.set(.10,-.12,-.20);return g;
}
function buildNopeShield() {
  const g=new THREE.Group(),cardboard=_skM(0xbb925f,18),crease=_skM(0x795839,18),tape=_skM(0x696c6c,32);
  g.userData.iconView=[.21,.12,1];
  g._satchelSurface=gpBox(g,cardboard,.349,.183,.015,-.040,-.065,-.10);
  gpBox(g,cardboard,.352,.054,.015,-.040,.125,-.10);
  for(const x of [-.191,.111])gpBox(g,cardboard,.049,.087,.015,x,.059,-.10);
  for(const x of [-.189,.112]){
    gpBox(g,tape,.035,.182,.018,x,-.052,-.10,0,0,.12);
    gpBox(g,crease,.006,.311,.016,x-.023,0,-.10);
  }
  gpBox(g,crease,.346,.004,.015,-.04,-.153,-.10);
  gpBox(g,tape,.019,.126,.025,.055,-.050,-.052);
  gpBox(g,tape,.106,.021,.020,.007,-.097,-.067);
  for(const side of [-1,1]){
    const mark=weaponMachineDisplay(g,.245,.135,-.040,-.071,-.10+side*.009,'#261d1c',false);
    mark.mesh.rotation.y=side===1?0:Math.PI;mark.draw(['NO'],true);
  }
  g.position.set(.10,-.12,-.20);return g;
}

function buildStopwatch() {
  // ⏱️ Frag grenade -> Stopwatch. A chrome sports stopwatch in a grenade's olive rubber, a pull ring on the crown, a red second hand
  // that ticks round the face the whole time you hold it. Drawn, it is wound and clicked on piece by piece.
  const g = new THREE.Group();
  const chrome = new THREE.MeshPhongMaterial({ color: 0xcfd6de, shininess: 220, specular: 0xffffff });
  const olive = new THREE.MeshPhongMaterial({ color: 0x4d6a30, shininess: 40, specular: 0x7a9a58 });
  const white = new THREE.MeshPhongMaterial({ color: 0xf6f3ea, shininess: 90, specular: 0xffffff });
  const ink = new THREE.MeshBasicMaterial({ color: 0x15171a });
  const red = new THREE.MeshBasicMaterial({ color: 0xe0281e });
  const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); g.add(m); return m;
  };
  add(new THREE.CylinderGeometry(0.047, 0.047, 0.024, 28), chrome, 0, 0, 0, Math.PI / 2);          // the case
  add(new THREE.TorusGeometry(0.048, 0.0045, 8, 28), olive, 0, 0, 0);                                // the rubber band round it
  add(new THREE.TorusGeometry(0.045, 0.0042, 8, 28), chrome, 0, 0, 0.011);                           // the bezel
  add(new THREE.CylinderGeometry(0.041, 0.041, 0.002, 28), white, 0, 0, 0.0125, Math.PI / 2);       // the face
  for (let i = 0; i < 12; i++) {                                                                      // the ticks
    const a = i / 12 * Math.PI * 2, big = i % 3 === 0, r = big ? 0.0335 : 0.0355;
    add(new THREE.BoxGeometry(big ? 0.0034 : 0.0022, big ? 0.0085 : 0.0050, 0.0008), ink, Math.sin(a) * r, Math.cos(a) * r, 0.0138, 0, 0, -a);
  }
  add(new THREE.TorusGeometry(0.0115, 0.0008, 6, 20), ink, 0, -0.0145, 0.0138);                      // the little sub-dial
  add(new THREE.BoxGeometry(0.0020, 0.0095, 0.0008), ink, 0, -0.0145 + 0.0045, 0.0140);
  add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.018, 12), chrome, 0, 0.0555, 0);                  // the crown
  add(new THREE.CylinderGeometry(0.0115, 0.0115, 0.008, 12), olive, 0, 0.0690, 0);                   // the button on top
  add(new THREE.TorusGeometry(0.0145, 0.0024, 6, 14), chrome, 0, 0.0850, 0, 0, Math.PI / 2);         // the pull ring
  add(new THREE.CylinderGeometry(0.0052, 0.0052, 0.015, 10), chrome, 0.0335, 0.0335, 0, 0, 0, -Math.PI / 4);   // the start button
  add(new THREE.CylinderGeometry(0.0052, 0.0052, 0.015, 10), chrome, -0.0335, 0.0335, 0, 0, 0, Math.PI / 4);   // the lap button
  // the second hand: a pivot on the face, red, with a short tail; ticks round and never stops
  const hand = new THREE.Group(); hand.position.set(0, 0, 0.0148); hand.userData.eqFx = true; g.add(hand);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.0024, 0.0355, 0.0010), red); arm.position.y = 0.0145; hand.add(arm);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.0034, 0.010, 0.0010), red); tail.position.y = -0.0065; hand.add(tail);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.0036, 8, 6), red); hand.add(cap);
  g._calm = () => { hand.rotation.z = 0; };
  g._tick = (dt, now, assembling) => {
    hand.visible = !assembling;
    if (assembling) return;
    hand.rotation.z = -Math.floor(now * 8) * (Math.PI * 2 / 60);                                      // eight little clicks a second
  };
  g.rotation.set(-0.45, -0.30, 0.0);                                                                 // tipped up so the face reads
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}
function buildPizzaBox() {
  // a tray with the pizza in it and a cardboard lid on a hinge along the far edge (g._lid): closed it is a flat box with a red cross stuck on it
  const g = new THREE.Group();
  const board = new THREE.MeshLambertMaterial({ color: 0xc9a268 });
  const lidMat = new THREE.MeshLambertMaterial({ color: 0xdcbf86 });
  const sauce = new THREE.MeshLambertMaterial({ color: 0xc0342a });
  const cheese = new THREE.MeshLambertMaterial({ color: 0xf2c84a });
  const pep = new THREE.MeshLambertMaterial({ color: 0x8a1e1a });
  const box = (w, h, d, x, y, z, mat, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.userData.noSmooth = true; (parent || g).add(m); return m; };
  box(0.15, 0.004, 0.15, 0, -0.011, 0, board);
  box(0.15, 0.022, 0.004, 0, 0, -0.073, board); box(0.15, 0.022, 0.004, 0, 0, 0.073, board); box(0.004, 0.022, 0.142, -0.073, 0, 0, board); box(0.004, 0.022, 0.142, 0.073, 0, 0, board);
  const cyl = (r, h, y, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 22), mat); m.position.y = y; m.userData.noSmooth = true; g.add(m); return m; };
  cyl(0.052, 0.003, -0.0085, sauce); cyl(0.042, 0.003, -0.006, cheese);
  [[0.02, 0.012], [-0.02, 0.018], [0.004, -0.024], [-0.026, -0.01], [0.028, -0.014]].forEach(([x, z]) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.003, 10), pep); p.position.set(x, -0.0035, z); p.userData.noSmooth = true; g.add(p);
  });
  const lid = new THREE.Group(); lid.position.set(0, 0.011, -0.075); g.add(lid); g._lid = lid; lid._axis = 'x'; lid._open = -2.1;
  box(0.152, 0.004, 0.152, 0, 0.002, 0.076, lidMat, lid);
  box(0.02, 0.0015, 0.006, 0, 0.0045, 0.076, new THREE.MeshLambertMaterial({ color: 0xffffff }), lid); box(0.006, 0.0015, 0.02, 0, 0.0045, 0.076, new THREE.MeshLambertMaterial({ color: 0xcc1111 }), lid);
  g._handDetailed = true; g._greebled = true;
  g.rotation.set(0.35, 0.25, 0.0);
  g.position.set(0.10, -0.12, -0.20); return g;
}
// 📱 a tablet: a slim slab with a screen on one face and a red smart cover hinged down the left edge (g._lid, swings out like a book)
function buildMedPad() {
  const g = new THREE.Group();
  const alu = new THREE.MeshLambertMaterial({ color: 0xc9ced6 }), bezel = new THREE.MeshLambertMaterial({ color: 0x101216 }), cover = new THREE.MeshLambertMaterial({ color: 0xd6283a });
  const W = 0.105, H = 0.145, T = 0.008;
  const box = (w, h, d, x, y, z, mat, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.userData.noSmooth = true; (parent || g).add(m); return m; };
  box(W, H, T, 0, 0, 0, alu); box(W - 0.006, H - 0.006, 0.0008, 0, 0, T / 2 + 0.0004, bezel);
  const tex = surfTex('medpad-screen', 256, (ctx, s) => {
    ctx.fillStyle = '#f4f8fb'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#d6283a'; ctx.fillRect(s * 0.42, s * 0.16, s * 0.16, s * 0.46); ctx.fillRect(s * 0.27, s * 0.31, s * 0.46, s * 0.16);
    ctx.strokeStyle = '#2fcf6a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(8, s * 0.82); ctx.lineTo(s * 0.3, s * 0.82); ctx.lineTo(s * 0.38, s * 0.7); ctx.lineTo(s * 0.46, s * 0.92); ctx.lineTo(s * 0.54, s * 0.76); ctx.lineTo(s * 0.62, s * 0.82); ctx.lineTo(s - 8, s * 0.82); ctx.stroke();
    ctx.fillStyle = '#2a2f36'; ctx.font = 'bold ' + Math.floor(s * 0.075) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('HEALING...', s / 2, s * 0.08);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.012, H - 0.014), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.z = T / 2 + 0.0012; g.add(screen);
  const lid = new THREE.Group(); lid.position.set(-W / 2 - 0.001, 0, T / 2 + 0.0035); g.add(lid); g._lid = lid; lid._axis = 'y'; lid._open = 2.9;
  box(W + 0.004, H + 0.004, 0.004, (W + 0.004) / 2, 0, 0, cover, lid);
  box(0.03, 0.006, 0.0014, (W + 0.004) / 2, 0.02, 0.0028, new THREE.MeshBasicMaterial({ color: 0xffffff }), lid); box(0.0094, 0.032, 0.0014, (W + 0.004) / 2, 0.02, 0.0028, new THREE.MeshBasicMaterial({ color: 0xffffff }), lid);   // a white cross on the cover
  g._handDetailed = true; g._greebled = true;
  g.rotation.set(0.25, -0.2, 0.1);
  g.position.set(0.10, -0.12, -0.20); return g;
}
// 💻 a laptop: a base with keys and a lid on a hinge along the back edge (g._lid): open, the screen shows a red cross and a heartbeat
function buildLaptopKit() {
  const g = new THREE.Group();
  const alu = new THREE.MeshLambertMaterial({ color: 0xaeb4bd }), dark = new THREE.MeshLambertMaterial({ color: 0x20242b }), key = new THREE.MeshLambertMaterial({ color: 0x3a3f48 });
  const W = 0.15, D = 0.10, T = 0.008;
  const box = (w, h, d, x, y, z, mat, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.userData.noSmooth = true; (parent || g).add(m); return m; };
  box(W, T, D, 0, -T / 2, 0, alu);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) box(0.0118, 0.0012, 0.0118, -0.0675 + c * 0.0150, 0.0006, -0.036 + r * 0.0138, key);
  box(0.05, 0.0012, 0.03, 0, 0.0006, 0.034, dark);                                        // the trackpad
  const lid = new THREE.Group(); lid.position.set(0, 0, -D / 2); g.add(lid); g._lid = lid; lid._axis = 'x'; lid._open = -1.95;
  box(W, 0.006, D, 0, 0.003, D / 2, alu, lid);
  const tex = surfTex('laptop-screen', 256, (ctx, s) => {
    ctx.fillStyle = '#0d1b2a'; ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#e8f1f8'; ctx.fillRect(s * 0.06, s * 0.06, s * 0.88, s * 0.88);
    ctx.fillStyle = '#d6283a'; ctx.fillRect(s * 0.44, s * 0.18, s * 0.12, s * 0.34); ctx.fillRect(s * 0.33, s * 0.29, s * 0.34, s * 0.12);
    ctx.strokeStyle = '#2fcf6a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(s * 0.1, s * 0.76); ctx.lineTo(s * 0.34, s * 0.76); ctx.lineTo(s * 0.4, s * 0.64); ctx.lineTo(s * 0.46, s * 0.86); ctx.lineTo(s * 0.52, s * 0.7); ctx.lineTo(s * 0.58, s * 0.76); ctx.lineTo(s * 0.9, s * 0.76); ctx.stroke();
    ctx.fillStyle = '#2a2f36'; ctx.font = 'bold ' + Math.floor(s * 0.06) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('INSTALLING HEALTH 100%', s / 2, s * 0.15);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.012, D - 0.012), new THREE.MeshBasicMaterial({ map: tex }));
  screen.rotation.x = Math.PI / 2; screen.position.set(0, -0.0006, D / 2); lid.add(screen);       // on the underside of the lid: the side you see once it is open
  box(0.04, 0.0012, 0.006, 0, 0.0066, D / 2, new THREE.MeshBasicMaterial({ color: 0xffffff }), lid); box(0.006, 0.0012, 0.04, 0, 0.0066, D / 2, new THREE.MeshBasicMaterial({ color: 0xcc1111 }), lid);   // a red cross on the outside
  g._handDetailed = true; g._greebled = true;
  g.rotation.set(0.5, 0.25, 0.0);
  g.position.set(0.10, -0.12, -0.20); return g;
}
function buildTacticalDuck(world=false) {
  const g=new THREE.Group(),duck=buildRubberDuck(),olive=_skM(0x586344,44),dark=_skM(0x272c26,24);
  duck.name='tactical-duck';duck.position.set(0,0,0);g.add(duck);
  const helmet=new THREE.Mesh(new THREE.SphereGeometry(.033,10,6,0,Math.PI*2,0,Math.PI*.57),olive);
  helmet.position.set(0,.057,-.033);duck.add(helmet);
  gpBox(duck,dark,.066,.004,.027,0,.051,-.040);
  noveltySphere(duck,dark,.0047,-.016,.048,-.056);
  gpBox(duck,olive,.006,.025,.006,.027,.043,-.023,.2,0,.12);
  if(world){g.scale.setScalar(1.33);return g;}
  let squeaked=false;
  g._itemInspectKind='noveltyShow';
  g._itemInspectFrame=t=>{
    const q=_eqSm((t-.37)/.11)*(1-_eqSm((t-.51)/.16));
    duck.scale.set(1+q*.19,1-q*.39,1+q*.11);
    if(q>.7&&!squeaked){squeaked=true;playEquipSound('squeak');}
  };
  g._itemInspectEnd=()=>{duck.scale.set(1,1,1);squeaked=false;};
  g.position.set(.10,-.12,-.20);return g;
}
function buildTacticalPotato(world=false) {
  const g=new THREE.Group(),skin=_skM(0xa87848,20),spot=_skM(0x654631,20),white=_skM(0xf4efe3,58),black=_skM(0x15151a,64);
  g.userData.iconView=[.45,.20,1];
  noveltySphere(g,skin,.055,0,0,0,.89,.83,1.25);
  for(let i=0;i<10;i++){
    const a=i*2.4;noveltySphere(g,spot,.0047,Math.cos(a)*.042,Math.sin(a)*.036,(i%4-1.5)*.020,1,.69,1);
  }
  const eyes=[-.022,.019].map((x,i)=>{
    const eye=new THREE.Group();g.add(eye);eye.position.set(x,.017+i*.010,.050-i*.003);
    noveltySphere(eye,white,.012+i*.002,0,0,0,1,1,.62);
    noveltySphere(eye,black,.005,0,-.001,.006,1,1,.6);
    return {eye,home:eye.position.clone()};
  });
  if(world){g.scale.setScalar(2);return g;}
  let dropped=false;
  g._itemInspectKind='noveltyShow';
  g._itemInspectFrame=t=>{
    eyes.forEach(({eye,home},i)=>{
      const f=_eqSm((t-.33-i*.06)/.17)*(1-_eqSm((t-.65-i*.04)/.13));
      eye.position.copy(home).addScaledVector(new THREE.Vector3(i?.018:-.015,-.097,.024),f);eye.rotation.z=f*(i?1:-1);
    });
    if(t>.49&&!dropped){dropped=true;playEquipSound('tap');}
  };
  g._itemInspectEnd=()=>{dropped=false;eyes.forEach(({eye,home})=>{eye.position.copy(home);eye.rotation.z=0;});};
  g.position.set(.10,-.12,-.20);return g;
}
function buildNoveltyFridge() {
  const g=new THREE.Group(),mint=_skM(0x8fcbca,70),cream=_skM(0xf5f4e5,48),metal=_skM(0xc5cbce,103),dark=_skM(0x333639,29);
  gpBox(g,mint,.090,.132,.081,0,.026,-.034);
  gpBox(g,cream,.088,.037,.009,0,.066,.009);
  gpBox(g,cream,.088,.087,.009,0,.000,.009);
  for(const y of [.065,.011])gpBox(g,metal,.007,.026,.006,.033,y,.017);
  for(let i=0;i<5;i++)gpBox(g,dark,.002,.003,.035,.046,-.018+i*.007,-.048);
  gpOpenMuzzle(g,.027,.018,.028,0,.040,-.080,metal,dark);
  const handle=new THREE.Group();handle.position.z=-.040;g.add(handle);_skGrip(handle,dark,-.026);
  g.position.set(.10,-.12,-.20);return g;
}
function buildNoveltyBandage() {
  const g=new THREE.Group(),tan=_skM(0xc9976e,25),cloth=_skM(0xfff1d8,18),dot=_skM(0x8e6049,20);
  g.userData.iconView=[.13,1,.68];
  gpBox(g,tan,.164,.009,.057,0,.008,-.010);
  for(const x of [-.082,.082])gpCyl(g,tan,.0285,.0285,.009,12,x,.008,-.010,0);
  gpBox(g,cloth,.063,.003,.049,0,.014,-.010);
  for(const s of [-1,1])for(let i=0;i<5;i++)for(let j=0;j<3;j++)
    gpBox(g,dot,.002,.001,.002,s*(.039+i*.010),.013,-.027+j*.017);
  g.position.set(.10,-.12,-.20);return g;
}
