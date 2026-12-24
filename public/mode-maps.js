// The places one mode is played on, and nobody votes for: the shooting range, the obstacle course, the M4 towers, Base Raid, the Zombie Tower and the
// Warden's pit. Fetched when somebody opens the mode (map-list.js); what goes on in them stands with the modes, in game.js.
const obbyMapGroup        = MAP_GROUPS.obby;
const rangeMapColliders       = MAP_COLLIDERS.range;
const obbyMapColliders        = MAP_COLLIDERS.obby;
function buildRangeMap() {
  setMapBounds('range', 40, 90);
  rangeMapGroup._skyColor = 0xb3d4df;
  const shell=0xc9d2d2,steel=0x354449,teal=0x267b79,rubber=0x293632;
  const part=(x,y,z,w,h,d,color,collide=false)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
      new THREE.MeshPhongMaterial({color,shininess:color===steel?45:12}));
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.mapStatic=true;
    rangeMapGroup.add(mesh);
    if(collide){mesh.updateMatrixWorld(true);pushMeshColliders(rangeMapColliders,mesh);}
    return mesh;
  };
  const label=(text,sub,x,y,z,width,turn=0)=>{
    const cv=document.createElement('canvas');cv.width=1024;cv.height=256;
    const ctx=cv.getContext('2d');ctx.fillStyle='#1c3031';ctx.fillRect(0,0,1024,256);
    ctx.fillStyle='#7be1c7';ctx.fillRect(24,24,8,208);
    ctx.fillStyle='#f3f5eb';ctx.font='bold 100px Arial';ctx.textBaseline='middle';ctx.fillText(text,60,100,920);
    ctx.fillStyle='#b9d5d1';ctx.font='32px Arial';ctx.fillText(sub,64,193,900);
    const texture=new THREE.CanvasTexture(cv);texture.colorSpace=THREE.SRGBColorSpace;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,width/4),new THREE.MeshBasicMaterial({map:texture}));
    mesh.position.set(x,y,z);mesh.rotation.y=turn;rangeMapGroup.add(mesh);
  };
  const cv=document.createElement('canvas');cv.width=cv.height=256;
  const ctx=cv.getContext('2d');ctx.fillStyle='#d1d7d6';ctx.fillRect(0,0,256,256);
  for(let i=0;i<6000;i++){
    ctx.fillStyle=i%3?'#c0c9c8':'#e1e5e1';
    ctx.fillRect(i*73%256,(i*137+Math.floor(i/256)*31)%256,1,1);
  }
  const texture=new THREE.CanvasTexture(cv);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(10,22.5);
  texture.colorSpace=THREE.SRGBColorSpace;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(40,90),
    new THREE.MeshPhongMaterial({color:0xffffff,map:texture,bumpMap:texture,bumpScale:.025,shininess:14}));
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;rangeMapGroup.add(floor);

  // An outdoor downrange with a shaded firing house, never dividers through target paths.
  for(const x of [-20,20]){
    part(x,3.5,0,1,7,90,shell,true);
    part(x+(x<0?.56:-.56),.85,0,.12,1.7,89,steel);
    for(let z=-39;z<44;z+=6)part(x+(x<0?.6:-.6),3.7,z,.25,6.5,.3,steel);
    for(const z of [-34,-14,6,16,26])label((36-z)+' M','DISTANCE FROM FIRING LINE',x<0?-19.32:19.32,3.5,z,5,x<0?Math.PI/2:-Math.PI/2);
  }
  part(0,3.5,45,40,7,1,shell,true);
  part(0,3.8,-42,40,7.6,4,rubber,true);
  // Angled-looking overlapping rubber fins and a steel backstop cap.
  for(let x=-18;x<=18;x+=2)part(x,3.5,-39.85,1.55,6.7,.3,x%4?0x3c4b45:0x46554e);
  part(0,7.7,-41,40,.35,3,steel,true);
  label('PRECISION RANGE','STATIC / MOVING / LONG RANGE',0,5.6,-39.55,22);
  part(0,5.85,39.5,40,.35,11,shell,true);
  for(const x of [-19,-10.5,10.5,19])part(x,2.9,34.4,.3,5.8,.3,steel,true);
  for(const z of [35.5,39,43]){
    part(0,5.58,z,38,.09,.32,0xe9f5e8);
    part(0,5.35,z,40,.3,.2,steel);
  }
  // Five booths with low rests, rear access and clear shooting corridors.
  [-14,-7,0,7,14].forEach((x,i)=>{
    part(x,.03,39,5.8,.05,9,0x4b625d);
    part(x,.52,35.2,4.2,1.04,1,steel,true);
    part(x,1.1,35.2,4.45,.12,1.15,0x7e9891,true);
    part(x,1.19,35.25,2.5,.06,.6,rubber);
    label('0'+(i+1),'FIRING BAY',x,3.9,34.15,3);
    for(const dx of [-1,1])part(x+dx,4.9,34.2,.06,1.7,.06,steel);
    part(x,5.32,34.5,2.8,.08,.2,0xf2dc9c);
  });
  for(const x of [-17.5,-3.5,3.5,17.5])part(x,1.3,39,.18,2.6,7,0x718a88,true);
  for(const [z,d] of [[26,10],[16,20],[6,30],[-14,50],[-34,70]]){
    part(0,.025,z,38,.03,.18,d===10?0xd7ba59:0x547b76);
    for(const x of [-17.8,17.8])label(d+' M','',x,1.8,z-.5,2.7);
  }
  part(0,.035,36,38,.04,.16,0xe6c760);
  label('WEAPON BINS','WALK UP TO ONE TO CHANGE WEAPONS',0,.56,35.72,2.8);
  for(let x=-18;x<=18;x+=2)part(x,.04,33.5,1,.05,.15,0xa5bcb5);
  // Recessed-looking rails underneath moving targets remain purely decorative.
  for(const x of [-8,8]){part(x,.045,10,20,.05,.24,steel);part(x,.075,10,20,.025,.05,0xb6c8c1);}
  part(-16,2,44.4,4,4,.2,steel);
  part(-16,2,44.25,3.1,3.4,.08,teal);
  label('LOBBY','RETURN TO THE CLUBHOUSE',-16,4.4,44.12,5.5,Math.PI);
  label('SHOOTING RANGE','PVP ARENA / TRAINING DIVISION',5,4.5,44.12,18,Math.PI);
  rangeMapGroup.userData.trainingBays=5;
}
function buildM4TowerMap(m, stories, scale) {
  const STORY_H = 4.15, half = 50 * scale, roofY = stories * STORY_H + 0.05, wallH = Math.max(12, roofY + 0.35);
  const deck = 0x747b80, wall = 0x454a50, trim = 0xa98d55, cover = 0x5b635f;
  const box = (x, y, z, w, h, d, color, turn) => addMapBox(m, x * scale, y, z * scale, w * scale, h, d * scale, color, turn);
  const each = (list, fn) => list.forEach((at, i) => fn(...at, i));
  const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]], EDGES = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  // Inside the walls (their inner face is half a metre in), not on them: everything that clamps to the bounds then stops short of the
  // wall instead of pushing a bot into it, where it was shoved out the far side.
  setMapBounds(m, half * 2 - 3, half * 2 - 3);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2), new THREE.MeshLambertMaterial({ color: 0x51585c }));
  ground.rotation.x = -Math.PI / 2;
  const grid = new THREE.GridHelper(half * 2, 50, 0x3c4246, 0x3c4246);
  grid.position.y = 0.01;
  MAP_GROUPS[m].add(ground, grid);
  each(EDGES, (sx, sz) => addMapBox(m, sx * half, wallH / 2, sz * half, sx ? 1 : half * 2, wallH, sz ? 1 : half * 2, 0x30343a));
  box(0, roofY, 0, 100, 0.7, 100, 0x111316);
  addMapBox(m, 0, roofY - 0.5, 0, half * 1.76, 0.08, half * 1.76, 0x070809, 0, 0.78);
  each([...CORNERS.map(c => [c, 38]), ...EDGES.map(c => [c, 44])], ([sx, sz], r) => addMapBox(m, sx * r * scale, (roofY - 0.15) / 2, sz * r * scale, 2.2, roofY - 0.15, 2.2, 0x25282d));

  for (let y = STORY_H; y < roofY - 1; y += STORY_H) {                     // the upper floors: decks, their railings, and cover on them
    each(EDGES, (sx, sz) => box(sx * 30, y, sz * 30, sx ? 12 : 34, 0.35, sz ? 12 : 34, deck));
    each(EDGES, (sx, sz) => box(sx * 30, y + 0.85, sz * 30, sx ? 0.5 : 30, 1.7, sz ? 0.5 : 30, wall));
    each([...CORNERS, ...EDGES], (sx, sz, i) => box(sx * 30, y + 0.85, sz * 30, i % 2 ? 7 : 2.4, 1.7, i % 2 ? 2.4 : 7, cover));
  }
  each(CORNERS, (sx, sz) => {                                               // the climbs, one flight a floor
    const X = sx * 43 * scale, Z = sz * 43 * scale;
    for (let f = 0; f < stories - 1; f++) {
      const base = f * STORY_H;
      for (let i = 0; i < 12; i++) {
        const h = 0.38 + i * 0.32;
        addMapBox(m, X - sx * (1.4 + (i % 6) * 1.25), base + h / 2, Z - sz * (1.4 + Math.floor(i / 6) * 4.2), 3.2, h, 2.4, trim);
      }
      addMapBox(m, X - sx * 4.8, base + 4.25, Z - sz * 7.5, 8, 0.35, 5, deck);
    }
  });
  box(0, 1.05, 0, 10, 2.1, 2.2, cover);                                     // cover on the ground floor
  for (const s of [-1, 1]) box(s * 18, 1, 0, 2.2, 2, 10, cover);
  for (const s of [-1, 1]) box(0, 0.9, s * 18, 12, 1.8, 2.2, cover);
  each(CORNERS, (sx, sz) => box(sx * 16, 0.9, sz * 16, 7, 1.8, 2.2, cover, sx * sz * Math.PI / 4));
  addMapBox(m, 0, 0.06, 0, 13 * scale, 0.04, 13 * scale, 0x24282b, 0, 0.9);
  MAP_GROUPS[m]._skyColor = 0x070809;
}
function buildBaseRaidMap() {
  const m = 'base_raid';
  addMapGround(m, 0x4b5146, 0x30382f);
  setMapBounds(m, 140, 140);
  const wall = 0x575b56, dark = 0x252b2b, trim = 0x9a8b5d, cover = 0x6f684f, roof = 0x171b1d;

  addMapBox(m, 0, 3.0, -44, 86, 6, 3, wall);
  addMapBox(m, -44, 3.0, 0, 3, 6, 88, wall);
  addMapBox(m, 44, 3.0, 0, 3, 6, 88, wall);
  addMapBox(m, -27, 3.0, 44, 34, 6, 3, wall);
  addMapBox(m, 27, 3.0, 44, 34, 6, 3, wall);
  addMapBox(m, -8, 1.2, 44, 3, 2.4, 3, dark);
  addMapBox(m, 8, 1.2, 44, 3, 2.4, 3, dark);

  [[-38,-38],[38,-38],[-38,38],[38,38]].forEach(([x,z]) => {
    addMapBox(m, x, 4.5, z, 8, 9, 8, dark);
    addMapBox(m, x, 9.2, z, 9, 0.8, 9, trim);
    addMapBox(m, x, 10.0, z, 5, 1.0, 5, wall);
  });
  addMapBox(m, 0, 6.3, -41, 58, 1.0, 5, trim);
  addMapBox(m, -41, 6.3, 0, 5, 1.0, 58, trim);
  addMapBox(m, 41, 6.3, 0, 5, 1.0, 58, trim);

  addMapBox(m, 0, 2.7, 31, 18, 5.4, 10, 0x343a3b);
  addMapBox(m, 0, 5.7, 31, 20, 0.7, 12, roof);
  addMapBox(m, -23, 2.4, 10, 18, 4.8, 13, 0x3f433d);
  addMapBox(m, 23, 2.4, 10, 18, 4.8, 13, 0x3f433d);
  addMapBox(m, -23, 5.1, 10, 20, 0.6, 15, roof);
  addMapBox(m, 23, 5.1, 10, 20, 0.6, 15, roof);
  addMapBox(m, 0, 3.0, -20, 24, 6.0, 18, 0x303437);
  addMapBox(m, 0, 6.35, -20, 26, 0.7, 20, roof);
  addMapBox(m, 0, 7.4, -20, 10, 1.6, 8, 0x1a1e22);

  [[-14,30],[14,30],[-17,-4],[17,-4],[-8,-31],[8,-31],[0,12]].forEach(([x,z], i) => {
    addMapBox(m, x, 1.0, z, i === 6 ? 18 : 8, 2.0, i === 6 ? 3 : 4, i % 2 ? cover : 0x7c7357, i % 3 * 0.22);
  });
  for (let i = 0; i < 9; i++) {
    const x = -28 + i * 7;
    addMapBox(m, x, 0.65, 52 + (i % 2) * 3, 4.8, 1.3, 2.2, 0x5e5846, (i % 2 ? .18 : -.18));
  }
  addRamp(m, -34, 28, 0, -1, { width: 5, rise: 5.8, run: 8, landing: 3, color: 0x6c6f68, landColor: 0x83866f });
  addRamp(m, 34, 28, 0, -1, { width: 5, rise: 5.8, run: 8, landing: 3, color: 0x6c6f68, landColor: 0x83866f });

  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 3.8, 18), new THREE.MeshBasicMaterial({ color: 0x55ffaa, transparent: true, opacity: 0.38 }));
  beacon.position.set(0, 3.2, -20);
  MAP_GROUPS[m].add(beacon);
  MAP_GROUPS[m]._skyColor = 0x5c6670;
}
planOwnMap('base_raid', buildBaseRaidMap);
function buildObbyMap() {
  OBBY_STAGES.length = 0;                       // (it may have been built before)
  setMapBounds('obby', 96, 112);
  const mats = {
    white: new THREE.MeshLambertMaterial({ color: 0xf8f8f8 }),
    grid:  new THREE.MeshBasicMaterial({ color: 0xd8d8d8, transparent: true, opacity: 0.45 }),
    green: new THREE.MeshLambertMaterial({ color: 0x66dd88 }),
    blue:  new THREE.MeshLambertMaterial({ color: 0x88bbff }),
    gold:  new THREE.MeshLambertMaterial({ color: 0xffdd66 }),
    red:   new THREE.MeshLambertMaterial({ color: 0xff6666 }),
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(96, 112), mats.white);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.04;
  floor.receiveShadow = true;
  obbyMapGroup.add(floor);
  const grid = new THREE.GridHelper(112, 56, 0xcfcfcf, 0xcfcfcf);
  grid.position.y = 0.01;
  obbyMapGroup.add(grid);

  const makeStage = (name, build, start = { x: 0, z: 46, yawX: 0, yawZ: -30 }) => {
    const stage = { name, group: new THREE.Group(), colliders: [], safeZones: [], jumpPads: [], lasers: [], start, finish: null };
    obbyMapGroup.add(stage.group);
    OBBY_STAGES.push(stage);
    const box = (x, y, z, w, h, d, mat = mats.white, collide = true) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      stage.group.add(m);
      m.castShadow = true; m.receiveShadow = true;
      if (collide) {
        m.updateMatrixWorld(true);
        const box3 = new THREE.Box3().setFromObject(m);
        stage.colliders.push(box3);
        stage.safeZones.push({ x, z, w, d, top: box3.max.y });
      }
      return m;
    };
    const pad = (x, z, r = 1.2, vel = 15, color = 0x66ddff) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.15, 16), new THREE.MeshBasicMaterial({ color }));
      p.position.set(x, 0.08, z); stage.group.add(p);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 4, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.16, z); stage.group.add(ring);
      stage.jumpPads.push({ x, z, r, vel });
    };
    const finish = (x, y, z, w = 6, d = 5) => {
      box(x, y, z, w, 0.35, d, mats.green);
      stage.finish = { x, y: y + 0.35, z, r: Math.max(w, d) * 0.55 };
    };
    const laser = (x, y, z, r = 6, count = 2, speed = 1.4, phase = 0, color = 0xff3333) => {
      const group = new THREE.Group();
      group.position.set(x, y, z);
      stage.group.add(group);
      for (let i = 0; i < count; i++) {
        const beam = new THREE.Mesh(
          new THREE.BoxGeometry(r * 2, 0.16, 0.16),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.82 })
        );
        beam.rotation.y = (i * Math.PI) / count;
        group.add(beam);
        const core = new THREE.Mesh(
          new THREE.BoxGeometry(r * 2, 0.04, 0.04),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
        );
        core.rotation.y = beam.rotation.y;
        group.add(core);
      }
      const hub = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color }));
      group.add(hub);
      stage.lasers.push({ group, x, y, z, r, count, speed, phase, thickness: 0.42 });
    };
    build({ box, pad, finish, laser, mats, stage });
  };

  const generatedNames = ['HOPSCOTCH', 'S-CURVE', 'TINY TILES', 'LASER LANES', 'CLOCKWORK',
    'DOUBLE GAP', 'RIVAL RINGS', 'NEEDLE BRIDGE', 'SPIN TOWER', 'FINAL MIX'];
  const randFor = seed => {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };
  for (let level = 0; level < 10; level++) {
    makeStage(`${level + 1}/10 ${generatedNames[level]}`, ({ box, finish, laser, mats }) => {
      const rnd = randFor(0x0bb72026 + level * 9973);
      const steps = 8 + level;
      const hard = level / 9;
      let x = 0, z = 46, y = 0.2;
      box(x, y, z, 12, 0.4, 8, mats.green);
      let lastX = x, lastZ = z, lastY = y;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const maxSide = 5.5 + hard * 5.5;
        const dz = 6.8 + hard * 2.0 + rnd() * 1.8;
        const targetZ = 46 - t * 88;
        const wave = Math.sin((i * 1.35) + level) * maxSide;
        x = Math.max(-17, Math.min(17, wave + (rnd() - 0.5) * (3 + hard * 5)));
        z = Math.min(lastZ - 5.8, targetZ - rnd() * dz * 0.25);
        y = Math.min(7.8, lastY + 0.16 + rnd() * (0.26 + hard * 0.18));
        const small = hard > 0.45 && i > 2;
        const w = Math.max(2.4, 5.2 - hard * 2.1 - rnd() * (small ? 0.8 : 0.35));
        const d = Math.max(2.4, 5.2 - hard * 2.0 - rnd() * (small ? 0.9 : 0.35));
        box(x, y, z, w, 0.36, d, (i + level) % 3 === 0 ? mats.gold : ((i + level) % 2 ? mats.blue : mats.white));
        // A laser appears near every few platforms, but it is placed between
        // path nodes and below/above the landing top, never directly on the
        // guaranteed platform landing itself.
        if (i > 2 && i < steps - 1 && (i + level) % 3 === 0) {
          const lx = (lastX + x) / 2 + (rnd() - 0.5) * 3;
          const lz = (lastZ + z) / 2;
          const ly = Math.max(1.7, y + 0.85 + rnd() * 0.8);
          const radius = 5.2 + hard * 3.3;
          const count = hard > 0.55 ? 3 : 2;
          const speed = (rnd() < 0.5 ? -1 : 1) * (0.75 + hard * 0.75 + rnd() * 0.45);
          laser(lx, ly, lz, radius, count, speed, rnd() * Math.PI * 2);
        }
        lastX = x; lastZ = z; lastY = y;
      }
      finish(0, Math.max(0.8, lastY + 0.2), -48, 6.5, 4.5);
    });
  }

  MAP_GROUPS.obby._skyColor = 0xe7edf5;
  OBBY_STAGES.forEach((s, i) => { s.group.visible = i === 0; });
}
planOwnMap('range', buildRangeMap);
planOwnMap('obby', buildObbyMap);
const TOWER_TH = 0.6, TOWER_HOLE = 1.5;                             // how thick a slab is, and half the hole a ladder comes up through
const towerP = (k) => (k % 2 === 0 ? [-24, -24] : [24, 24]);        // where the ladder up from floor k stands (the hole is in the slab above): opposite corners
function buildZombieTower() {
  const name = ZOMBIE_TOWER_MAP, K = _bkBegin(name, TOWER_HALF * 2, TOWER_HALF * 2, 0x2a2e34), G = MAP_GROUPS[name];
  G.remove(G.children[G.children.length - 1]);                        // the one sheet of ground _bkBegin laid: this floor has a texture
  const rnd = _thRng(name + ':layout'), R = (a, b) => a + rnd() * (b - a), pickOf = (arr) => arr[Math.floor(rnd() * arr.length)];
  const C = { wall: 0x262a2f, cover: 0x3a3f46, tall: 0x2f343b, rust: 0x4a3426, hi: 0x64583f, dark: 0x101214, slab: 0x1d2025, yellow: 0xe0b020, green: 0x39ff88, red: 0xff3a2a, pale: 0x6a6f78 };
  const HF = TOWER_FH, TH = TOWER_TH, HALF = TOWER_HALF, CEIL = HF - TH;
  const glow = _thBuf(), detail = _thBuf();
  const deco = (x0, x1, y0, y1, z0, z1, c, lit = false) => _thBox(lit ? glow : detail, _TH_WORLD, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c);
  MAP_TOWER.floors.length = 0; MAP_TOWER.lamps.length = 0; for (const k of Object.keys(_towerGrids)) delete _towerGrids[k];
  const tex = _duelGridTexture('#16181b', '#1f2226', '#2c3036'); tex.repeat.set(HALF / 2, HALF / 2);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), new THREE.MeshLambertMaterial({ map: tex })); ground.rotation.x = -Math.PI / 2; G.add(ground);
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 - 4, HALF * 2 - 4), new THREE.MeshLambertMaterial({ color: 0x3a3f46 })); hall.rotation.x = -Math.PI / 2; hall.position.y = 0.012; G.add(hall);   // the lobby floor is lighter: it is the part that still holds
  // the shell: four walls the whole height of the tower (open to the sky above the roof)
  const SH = HF * (TOWER_FLOORS - 1) + 4, T2 = HALF * 2 + 3.2;
  K.box(0, 0, -HALF - 0.8, T2, SH, 1.6, C.wall); K.box(0, 0, HALF + 0.8, T2, SH, 1.6, C.wall); K.box(-HALF - 0.8, 0, 0, 1.6, SH, T2, C.wall); K.box(HALF + 0.8, 0, 0, 1.6, SH, T2, C.wall);
  const numTex = (txt) => surfTex('tower-num-' + txt, 256, (ctx, s) => {
    ctx.clearRect(0, 0, s, s); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, s * 0.2, s, s * 0.6);
    ctx.fillStyle = '#ffc828'; ctx.font = 'bold ' + Math.floor(s * (txt.length > 5 ? 0.2 : 0.3)) + 'px Arial Black, Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, s / 2, s * 0.51);
    ctx.strokeStyle = '#ffc828'; ctx.lineWidth = 5; ctx.strokeRect(5, s * 0.2 + 5, s - 10, s * 0.6 - 10);
  });
  const KINDS = ['pillars', 'barricade', 'rubble', 'containers', 'alcoves', 'open'];
  let prev = '';
  for (let k = 0; k < TOWER_FLOORS; k++) {
    const y0 = k * HF, boxes = [], F = { boxes, hole: null, kind: '' }; MAP_TOWER.floors.push(F);
    const arrive = k > 0 ? towerP(k - 1) : null, depart = k < TOWER_FLOORS - 1 ? towerP(k) : null;
    const keepClear = (x, z, w, d, pad = 0) => [arrive, depart].some(p => p && Math.abs(x - p[0]) < w / 2 + 6.5 + pad && Math.abs(z - p[1]) < d / 2 + 6.5 + pad);
    // a thing on this floor: it stops a body (the dead's routes read it from F.boxes); nothing is put on a ladder or on the spot where you arrive
    const fb = (x, z, w, h, d, c, e = 0, rot = 0) => {
      if (keepClear(x, z, w, d)) return null;
      const m = K.box(x, y0 + e, z, w, h, d, c, rot);
      if (e < 1.5 && h >= 0.4) { const ex = rot ? (Math.abs(Math.cos(rot)) * w + Math.abs(Math.sin(rot)) * d) / 2 : w / 2, ez = rot ? (Math.abs(Math.sin(rot)) * w + Math.abs(Math.cos(rot)) * d) / 2 : d / 2; boxes.push([x - ex, x + ex, z - ez, z + ez]); }
      return m;
    };
    // the slab under this floor, with the hole you arrive by
    if (k > 0) {
      const h = { x0: arrive[0] - TOWER_HOLE, x1: arrive[0] + TOWER_HOLE, z0: arrive[1] - TOWER_HOLE, z1: arrive[1] + TOWER_HOLE }; F.hole = h;
      _bkSlabHole(K, -HALF, HALF, -HALF, HALF, y0, TH, C.slab, h);
      for (let i = 0; i < 12; i++) {                                    // hazard stripes round the lip of the hole, so it reads in the dark
        const a = h.x0 - 0.7 + i * 0.5, c = i % 2 ? C.dark : C.yellow;
        deco(a, a + 0.5, y0, y0 + 0.04, h.z0 - 0.7, h.z0 - 0.2, c); deco(a, a + 0.5, y0, y0 + 0.04, h.z1 + 0.2, h.z1 + 0.7, c);
        deco(h.x0 - 0.7, h.x0 - 0.2, y0, y0 + 0.04, a, a + 0.5, c); deco(h.x1 + 0.2, h.x1 + 0.7, y0, y0 + 0.04, a, a + 0.5, c);
      }
    }
    // the ladder up from here, through the slab above: on the face of the hole that looks towards the middle of the floor
    if (depart) {
      const [px, pz] = depart, north = pz < 0, zf = north ? pz - TOWER_HOLE : pz + TOWER_HOLE;
      F.ladder = addGridLadder(name, px, zf + (north ? -0.07 : 0.07), north ? 0 : Math.PI, y0, y0 + HF, 1.25);
      deco(px - 1.9, px + 1.9, y0, y0 + 0.03, pz - 1.9, pz + 1.9, C.yellow);                      // a painted square on the floor under it
      // a light round the hole in the ceiling (green: open, red: the hatch is shut) and the hatch itself, which is there while the floor is not clear
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x39ff88 }), ringG = new THREE.Group();
      for (const [x0, x1, z0, z1] of [[px - 1.5, px + 1.5, pz - 1.5, pz - 1.35], [px - 1.5, px + 1.5, pz + 1.35, pz + 1.5], [px - 1.5, px - 1.35, pz - 1.35, pz + 1.35], [px + 1.35, px + 1.5, pz - 1.35, pz + 1.35]]) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.1, z1 - z0), ringMat); m.position.set((x0 + x1) / 2, y0 + CEIL - 0.05, (z0 + z1) / 2); m.userData.mapGlow = true; ringG.add(m);   // (mapGlow: the halo pass leaves it out: its colour changes)
      }
      G.add(ringG); F.ring = ringMat;
      const hatch = new THREE.Group(); hatch.position.set(px, y0 + HF - 0.12, pz);
      hatch.add(new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.14, 2.96), new THREE.MeshLambertMaterial({ color: 0x2a2d32 })));
      for (const dz of [-0.9, 0, 0.9]) { const b = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.03, 0.16), new THREE.MeshBasicMaterial({ color: 0xff3a2a })); b.position.set(0, -0.08, dz); b.userData.mapGlow = true; hatch.add(b); }
      hatch.visible = false; G.add(hatch); F.hatch = hatch;
    }
    // the walls of this floor: a baseboard, a stripe at the height of a hand, pilasters between the lamps
    for (const [x0, x1, z0, z1] of [[-HALF, HALF, -HALF, -HALF + 0.2], [-HALF, HALF, HALF - 0.2, HALF], [-HALF, -HALF + 0.2, -HALF, HALF], [HALF - 0.2, HALF, -HALF, HALF]]) {
      deco(x0, x1, y0, y0 + 0.4, z0, z1, 0x32373e); deco(x0, x1, y0 + 1.1, y0 + 1.2, z0, z1, k === TOWER_FLOORS - 1 ? 0x3a3f46 : 0x4a3426);
    }
    for (let a = -24; a <= 24; a += 12) for (const [x, z, w, d] of [[a, -HALF + 0.35, 1.2, 0.5], [a, HALF - 0.35, 1.2, 0.5], [-HALF + 0.35, a, 0.5, 1.2], [HALF - 0.35, a, 0.5, 1.2]]) deco(x - w / 2, x + w / 2, y0, y0 + CEIL, z - d / 2, z + d / 2, 0x2f343b);
    // lamps on the ceiling (the only light a floor has of its own: a few real lights follow you from lamp to lamp)
    if (k < TOWER_FLOORS - 1) for (const [x, z] of [[-16, -16], [16, -16], [-16, 16], [16, 16], [0, 0]]) {
      deco(x - 0.6, x + 0.6, y0 + CEIL - 0.3, y0 + CEIL, z - 3.5, z + 3.5, 0xffc46a, true); MAP_TOWER.lamps.push([x, y0 + CEIL - 0.9, z, k]);
    }
    for (let i = 0; i < 8; i++) { const x = R(-29, 29), z = R(-29, 29), w = R(0.8, 3.2), d = R(0.8, 3.2); deco(x - w / 2, x + w / 2, y0 + 0.02, y0 + 0.028, z - d / 2, z + d / 2, i % 3 === 0 ? 0x2a0c0c : 0x0b0c0e); }     // stains
    // what is on the floor
    const kind = k === 0 ? 'hall' : k === TOWER_FLOORS - 1 ? 'roof' : (() => { let q; do { q = pickOf(KINDS); } while (q === prev); return q; })();
    F.kind = kind; prev = kind;
    const PIL = CEIL - 0.02;
    const SECTION = {
      hall() {                                                         // the lobby: pillars, benches along the walls, a reception desk, the lifts (out of order)
        for (const x of [-20, -8, 8, 20]) for (const z of [-14, 8]) fb(x, z, 2.4, PIL, 2.4, C.tall);
        for (const s of [-1, 1]) for (const z of [-12, 4, 18]) fb(s * 29.4, z, 2.4, 0.9, 7, C.cover);
        fb(0, -17, 12, 1.2, 2.2, C.hi); fb(-8, -17, 1.2, 0.5, 0.5, C.rust, 1.2); fb(4, -9, 3, 0.8, 1.2, C.cover); fb(-12, 4, 2.6, 0.8, 1.2, C.cover);
        for (const z of [-10, 0, 10]) { deco(HALF - 0.45, HALF - 0.05, y0, y0 + 3.6, z - 1.5, z + 1.5, C.dark); deco(HALF - 0.5, HALF - 0.3, y0 + 3.0, y0 + 3.2, z - 1.1, z + 1.1, C.red, true); }
        deco(-9, 9, y0 + 4.6, y0 + 5.4, -HALF + 0.02, -HALF + 0.3, 0x101214); deco(-8.6, 8.6, y0 + 4.7, y0 + 5.3, -HALF + 0.3, -HALF + 0.34, C.yellow, true);   // a sign over the desk
      },
      pillars() {
        for (const x of [-21, -7, 7, 21]) for (const z of [-21, -7, 7, 21]) if (rnd() > 0.2) fb(x, z, 2.4, PIL, 2.4, C.tall);
        for (let i = 0; i < 4; i++) fb(R(-16, 16), R(-16, 16), R(2.4, 5), 1.2, R(1.2, 2.4), C.cover);
      },
      barricade() {
        for (const [z, off] of [[-20, 4], [-7, -6], [7, 6], [20, -4]]) { fb(off - 8, z, 22, 1.3, 1.4, C.cover); fb(off + 14, z + (z < 0 ? 1 : -1) * 2, 8, 1.3, 1.4, C.cover); fb(off - 20, z, 3.4, 2.2, 3.4, rnd() < 0.5 ? C.rust : C.hi); }
      },
      rubble() {
        const n = 16 + Math.floor(rnd() * 6);
        for (let i = 0; i < n; i++) fb(R(-29, 29), R(-29, 29), R(2, 6), R(0.8, 2.6), R(2, 5.5), pickOf([C.cover, C.rust, C.tall]), 0, rnd() < 0.25 ? R(-0.7, 0.7) : 0);
      },
      containers() {
        for (const z of [-20, -7, 7, 20]) for (const [x0, x1] of [[-29, -8], [8, 29]]) { let x = x0; while (x + 9 < x1 + 1) { if (rnd() > 0.3) fb(x + 4.5, z, 9, 2.6, 3.2, pickOf([C.rust, C.hi, C.cover])); x += 10.5; } }
      },
      alcoves() {                                                      // four partitions in turn from the east wall and the west wall: a zig-zag of corridors
        const wall = (x0, x1, z) => { fb((x0 + x1) / 2, z, x1 - x0, 3.2, 1.2, C.tall); };
        wall(6, HALF, -18); wall(-HALF, -6, -6); wall(6, HALF, 6); wall(-HALF, -6, 18);
        for (const [x, z] of [[-12, -12], [14, 0], [-14, 12], [12, 24]]) fb(x, z, 3, 1.4, 3, C.rust);
      },
      open() {
        for (const x of [-12, 12]) for (const z of [-12, 12]) fb(x, z, 3.2, PIL, 3.2, C.tall);
        for (let i = 0; i < 7; i++) fb(R(-26, 26), R(-26, 26), R(2, 5), 1.3, R(1.2, 2.2), C.cover);
      },
      roof() {                                                         // the open roof: a helipad, generators, the radio mast, crates
        for (const [x, z] of [[-14, 6], [14, -6], [0, 22], [0, -22]]) { fb(x, z, 4.4, 2.2, 2.4, C.cover); deco(x - 1.6, x + 1.6, y0 + 2.2, y0 + 2.35, z - 0.7, z + 0.7, C.green, true); }
        for (const x of [-26, 26]) for (const z of [-26, 26]) { fb(x, z, 1.2, 9, 1.2, C.tall); deco(x - 0.7, x + 0.7, y0 + 9, y0 + 9.4, z - 0.7, z + 0.7, 0xffe0a0, true); MAP_TOWER.lamps.push([x, y0 + 8.4, z, k]); }       // floodlight poles
        MAP_TOWER.lamps.push([0, y0 + 15.5, 0, k]);
        fb(0, 0, 0.9, 16, 0.9, C.cover); for (let a = 2; a < 16; a += 3) deco(-1.2, 1.2, y0 + a, y0 + a + 0.15, -0.1, 0.1, C.pale); deco(-0.3, 0.3, y0 + 16, y0 + 16.5, -0.3, 0.3, C.red, true);
        const ring = new THREE.Mesh(new THREE.RingGeometry(9, 10, 36), new THREE.MeshBasicMaterial({ color: C.yellow, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = y0 + 0.05; G.add(ring);
        for (let i = 0; i < 6; i++) fb(R(-24, 24), R(-24, 24), R(1.6, 2.4), R(0.9, 1.6), R(1.6, 2.4), pickOf([C.rust, C.hi, C.cover]));
      },
    };
    SECTION[kind]();
    // a big number on the wall by the hole you arrive at
    if (arrive || k === 0) {
      const label = k === 0 ? 'GROUND' : k === TOWER_FLOORS - 1 ? 'ROOF' : 'FLOOR ' + k;
      const near = arrive ? arrive : [-24, -24], north = near[1] < 0;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ map: numTex(label), transparent: true }));
      sign.position.set(near[0] + 5, y0 + 3.3, north ? -HALF + 0.12 : HALF - 0.12); sign.rotation.y = north ? 0 : Math.PI; G.add(sign);
    }
  }
  for (const c of MAP_COLLIDERS[name]) if (c.max.y > 14) c.tall = true;     // a floor above 14 m is still a floor
  MAP_SPAWNS[name] = { ally: { x0: -6, x1: 6, z0: 22, z1: 28 }, enemy: { x0: -6, x1: 6, z0: -28, z1: -22 } };
  MAP_BOT_BOUNDS[name] = { halfX: HALF - 1, halfZ: HALF - 1 };
  MAP_TOWER.wake = { x: 0, z: 2 }; MAP_ZOMBIE_WAKE[name] = MAP_TOWER.wake;
  K.poi('lobby', 0, 0, 0);
  _thMesh(G, detail, false); _thMesh(G, glow, true);
  G.userData.identityRefined = true;
  G._skyColor = 0x020309;
}
_BESPOKE.zombie_tower = buildZombieTower;
planOwnMap('zombie_tower');
function buildBossArenaLayout() {
  const name = 'boss_arena', R = 62, K = _bkBegin(name, R * 2 + 16, R * 2 + 16, 0x2a2d34), G = MAP_GROUPS[name];
  const flat = (geo, color, op, y) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: op < 1, opacity: op, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = y; G.add(m); return m; };
  flat(new THREE.CircleGeometry(R, 72), 0x30343c, 1, 0.02);                                              // the round floor
  for (const [r, col] of [[10, 0xff8a1a], [22, 0x4a5362], [34, 0x4a5362], [46, 0x4a5362], [58, 0xff8a1a]]) flat(new THREE.RingGeometry(r - 0.25, r + 0.25, 96), col, 0.9, 0.04);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, m = flat(new THREE.PlaneGeometry(0.4, 12), 0x4a5362, 0.8, 0.05); m.rotation.z = -a; m.position.set(Math.sin(a) * 28, 0.05, Math.cos(a) * 28); }   // spokes
  const N = 56, seg = 2 * Math.PI * R / N + 0.8;                                                           // the wall: tangent boxes round a circle
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; K.box(Math.sin(a) * R, 0, Math.cos(a) * R, seg, 11, 2.4, i % 2 ? 0x2e323a : 0x353a43, a); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5236; K.box(Math.sin(a) * 27, 0, Math.cos(a) * 27, 3.4, 7, 3.4, 0x3d424c, a); }                    // pillars
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; K.box(Math.sin(a) * 44, 0, Math.cos(a) * 44, 7, 1.7, 1.6, 0x4a505b, a); }                         // low blocks
  K.box(0, 0, 0, 7, 2.6, 7, 0x1c2027);                                                                     // under the boss: solid, so you cannot walk through it (low, so nothing it fires starts inside it)
  G._skyColor = 0x07080c;
}
_BESPOKE.boss_arena = buildBossArenaLayout;
planOwnMap('boss_arena');
for (const [id, stories, scale] of [['m4_tower', 2, 1], ['m4_tower_big', 3, 1.15], ['m4_tower_super', 4, 1.30]]) planOwnMap(id, () => buildM4TowerMap(id, stories, scale));
