// 🗺️ THE MAPS OF ONE MODE EACH: the practice range, the three M4 towers and Base Raid. Fetched with their mode (MODE_PACKS in packs.js, MODE_MAPS in
// game.js); nobody else is ever sent there.

registerMap('range');
planOwnMap('range', () => {
  const G = MAP_GROUPS.range;
  setMapBounds('range', 40, 90);
  G._skyColor = 0xb3d4df;
  const shell=0xc9d2d2,steel=0x354449,teal=0x267b79,rubber=0x293632;
  const part=(x,y,z,w,h,d,color,collide=false)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
      new THREE.MeshPhongMaterial({color,shininess:color===steel?45:12}));
    mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;mesh.userData.mapStatic=true;
    G.add(mesh);
    if(collide){mesh.updateMatrixWorld(true);pushMeshColliders(MAP_COLLIDERS.range,mesh);}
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
    mesh.position.set(x,y,z);mesh.rotation.y=turn;G.add(mesh);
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
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;G.add(floor);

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
  G.userData.trainingBays=5;
});

// What you shoot at there: a board on a pole.
function buildRangeTargetMesh() {
  const group = new THREE.Group();

  // Pole
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x555555 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), poleMat);
  pole.position.set(0, 1.1, 0);
  group.add(pole);

  // Base
  const baseMat = new THREE.MeshLambertMaterial({ color: 0x333333 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.5), baseMat);
  base.position.set(0, 0.04, 0);
  group.add(base);

  // Board (white backing)
  const boardMat = new THREE.MeshLambertMaterial({ color: 0xf5f5f5 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.05), boardMat);
  board.position.set(0, 2.0, 0);
  group.add(board);

  // Bullseye rings — using flat discs (CylinderGeometry rotated x=PI/2)
  const rings = [
    { r: 0.30, color: 0x242e32, z: 0.035 },
    { r: 0.20, color: 0xf5f2e6, z: 0.075 },
    { r: 0.09, color: 0xe2ac42, z: 0.115 },
  ];
  rings.forEach(({ r, color, z }) => {
    const rm = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, 0.06, 16),
      new THREE.MeshLambertMaterial({ color })
    );
    rm.rotation.x = Math.PI / 2;
    rm.position.set(0, 2.0, z);
    group.add(rm);
  });

  return group;
}

// ──────────────────────────────────────────────────────────────────────────
// M4 TOWERS: dark, tight, roofed kill-race arenas of two, three and four storeys (the taller, the wider). Every corner is a climb of
// small steps from floor to floor; every upper floor is four decks round an open middle, so downstairs can shoot up.
// ──────────────────────────────────────────────────────────────────────────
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
for (const [id, stories, scale] of [['m4_tower', 2, 1], ['m4_tower_big', 3, 1.15], ['m4_tower_super', 4, 1.30]]) {
  registerMap(id);
  planOwnMap(id, () => buildM4TowerMap(id, stories, scale));
}

// ──────────────────────────────────────────────────────────────────────────
// BASE RAID — PvE compound assault. Player and allies start outside the south
// breach; guards fill the courtyard, towers, barracks and command building.
// ──────────────────────────────────────────────────────────────────────────
registerMap('base_raid');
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
