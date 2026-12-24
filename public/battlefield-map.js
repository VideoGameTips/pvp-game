// D-Day's battlefield, fetched when somebody opens that mode (map-list.js).
const battlefieldMapGroup = MAP_GROUPS.battlefield;
const battlefieldMapColliders = MAP_COLLIDERS.battlefield;

// ── Battlefield Map ──────────────────────────────────────────────────────────
// Layout: defenders (player + allies) in 4 bunkers at z≈24
//         barbed wire at z≈0 and z≈4
//         enemies attack from z≈-38
function buildBattlefieldMap() {
  setMapBounds('battlefield', 100, 100);
  const addBF = (x, y, z, w, h, d, mat, collide, rotY) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (rotY) m.rotation.y = rotY;
    battlefieldMapGroup.add(m);
    if (collide) { m.updateMatrixWorld(true); pushMeshColliders(battlefieldMapColliders, m); }
  };

  // Ground (muddy green)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(100, 100),
    new THREE.MeshLambertMaterial({ color: 0x5e7a3a }));
  ground.rotation.x = -Math.PI / 2;
  battlefieldMapGroup.add(ground);

  // Hill platform (visual: raised ground behind barbed wire)
  const hillMat = new THREE.MeshLambertMaterial({ color: 0x6a8a40 });
  addBF(0, 0.3, 22, 100, 0.6, 36, hillMat, false); // z=4 to z=40

  // Grid helper
  const grid = new THREE.GridHelper(100, 50, 0x3a5a22, 0x3a5a22);
  grid.position.y = 0.01;
  battlefieldMapGroup.add(grid);

  // Boundary walls (same footprint as blank map)
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x4a3a20 });
  [
    [100,4,1, 0,2,-50], [100,4,1, 0,2,50],
    [1,4,100,-50,2,0],  [1,4,100, 50,2,0],
  ].forEach(([w,h,d,x,y,z]) => {
    addBF(x, y, z, w, h, d, wallMat, true);
  });

  // Hill front cliff wall at z=6 — with 3 ramp gaps at x=-20, 0, +20
  // Segments: x=-50 to -24, x=-16 to -4, x=+4 to +16, x=+24 to +50
  const cliffMat = new THREE.MeshLambertMaterial({ color: 0x4a3c24 });
  [
    [-37, 2.5, 6, 26, 5, 1],  // far left
    [-10, 2.5, 6, 12, 5, 1],  // center-left
    [+10, 2.5, 6, 12, 5, 1],  // center-right
    [+37, 2.5, 6, 26, 5, 1],  // far right
  ].forEach(([x,y,z,w,h,d]) => addBF(x, y, z, w, h, d, cliffMat, true));

  // Barbed wire — 2 rows before the hill
  const wireMat  = new THREE.MeshLambertMaterial({ color: 0x777777 });
  const postMat  = new THREE.MeshLambertMaterial({ color: 0x555555 });
  for (const wireZ of [-1, 3]) {
    for (let x = -48; x < 50; x += 4) {
      // Vertical post (with collider to slow bots)
      addBF(x, 0.7, wireZ, 0.14, 1.4, 0.14, postMat, true);
      // Upper wire (visual)
      addBF(x+2, 0.95, wireZ, 4, 0.04, 0.04, wireMat, false);
      // Lower wire (visual)
      addBF(x+2, 0.55, wireZ, 4, 0.04, 0.04, wireMat, false);
    }
  }

  // Bunker materials
  const concreteMat  = new THREE.MeshLambertMaterial({ color: 0x7a7a6a });
  const concreteRoof = new THREE.MeshLambertMaterial({ color: 0x5a5a52 });
  const sandbagMat   = new THREE.MeshLambertMaterial({ color: 0x8B7340 });
  const metalMat     = new THREE.MeshLambertMaterial({ color: 0x333333 });
  const woodMat2     = new THREE.MeshLambertMaterial({ color: 0x5a3010 });

  // ── 4 enclosed bunkers at x = -22, -7, +7, +22  (center z = 24) ──────────
  // Each bunker: concrete walls + roof + back door + front shooting slit
  //   Interior: 7 wide × 7 deep, walls 0.5 thick, height 2.6, roof 0.35
  //   Front wall: slit opening at y=1.25–1.65 (eye level)
  //   Back wall: door opening 2 wide × 2.2 tall, centred
  const BUNKER_XS = [-22, -7, 7, 22];
  const BZ = 24;
  BUNKER_XS.forEach(cx => {
    const fz = BZ - 3.75; // front wall centre z
    const bkz = BZ + 3.75; // back wall centre z

    // ── Front wall  (split into lower + upper to leave shooting slit) ──────
    addBF(cx, 0.625, fz, 8, 1.25, 0.5, concreteMat, true); // lower  y=0–1.25
    addBF(cx, 2.175, fz, 8, 0.95, 0.5, concreteMat, true); // upper  y=1.65–2.60

    // ── Side walls (full height, span front-to-back wall) ──────────────────
    addBF(cx - 4, 1.3, BZ, 0.5, 2.6, 8.5, concreteMat, true); // left
    addBF(cx + 4, 1.3, BZ, 0.5, 2.6, 8.5, concreteMat, true); // right

    // ── Back wall with door (door: 2 wide × 2.2 tall, centred) ────────────
    addBF(cx - 2.5, 1.3,  bkz, 3, 2.6, 0.5, concreteMat, true);  // left of door
    addBF(cx + 2.5, 1.3,  bkz, 3, 2.6, 0.5, concreteMat, true);  // right of door
    addBF(cx,       2.45, bkz, 2, 0.3, 0.5, concreteMat, false); // lintel — no collider (2D physics would block door)

    // ── Roof ────────────────────────────────────────────────────────────────
    addBF(cx, 2.775, BZ, 9, 0.35, 8.5, concreteRoof, false);

    // ── MG42 turret prop inside, aimed through slit ─────────────────────────
    const tg = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 0.06), metalMat);
      leg.position.set(Math.cos(ang)*0.32, 0.42, Math.sin(ang)*0.32);
      tg.add(leg);
    }
    const tbody   = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.20, 0.68), metalMat);
    tbody.position.set(0, 0.98, 0);   tg.add(tbody);
    const tbarrel = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.75), metalMat);
    tbarrel.position.set(0, 0.98, -0.68); tg.add(tbarrel);
    const tjacket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.45),
                     new THREE.MeshLambertMaterial({ color: 0x444444 }));
    tjacket.position.set(0, 0.98, -0.46); tg.add(tjacket);
    const tstock  = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.28), woodMat2);
    tstock.position.set(0, 0.97, 0.38);   tg.add(tstock);
    const tdrum   = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.26), metalMat);
    tdrum.position.set(0.24, 1.02, 0.04); tg.add(tdrum);
    tg.position.set(cx, 0, fz + 1.2); // inside bunker, behind slit
    tg.rotation.y = Math.PI;
    battlefieldMapGroup.add(tg);
  });

  // Scattered sandbag cover in the open field (enemy approach zone)
  const coverPositions = [
    [-18,-22], [-5,-28], [12,-18], [25,-30],
    [-30,-15], [8,-10], [-12,-32], [20,-12],
  ];
  coverPositions.forEach(([x, z]) => {
    // small L-shaped sandbag cover
    addBF(x,      0.5, z,   3, 1, 0.5, sandbagMat, true);
    addBF(x-1.75, 0.5, z+1, 0.5, 1, 2, sandbagMat, true);
  });
}
planOwnMap('battlefield', buildBattlefieldMap);
// 🪖 Battlefield: two trench lines, a cratered no-man's-land, a ruined farmhouse in the middle, a barn and a
// bunker on the flanks, hedgerows and a wrecked tank.
function buildBattlefieldLayout() {
  const name = 'battlefield', K = _bkBegin(name, 120, 160, 0x5f7a45);
  const berm = 0x6a5a3c, stone = 0x8a8478, wood = 0x7a5a3a;
  K.perim(12, berm);
  for (const sz of [1, -1]) {                                          // a trench line per side: two staggered rows of sandbag walls
    for (const [x0, x1] of [[-52, -34], [-26, -8], [0, 18], [26, 44]]) K.box((x0 + x1) / 2, 0, sz * 50, x1 - x0, 1.4, 1.2, 0xb9a57a);
    for (const [x0, x1] of [[-44, -28], [-16, 2], [10, 28], [36, 52]]) K.box((x0 + x1) / 2, 0, sz * 42, x1 - x0, 1.4, 1.2, 0xb9a57a);
    for (const x of [-40, -12, 8, 40]) K.sandbags(x, sz * 46, 3.2, 0);
    for (const dx of [-38, 38]) K.hut(dx - 6, dx + 6, Math.min(sz * 60, sz * 68), Math.max(sz * 60, sz * 68), 0x6a5a48, sz > 0 ? 'n' : 's', 3.2, 0x4a3a28);   // dugouts behind each line
  }
  // no man's land: craters, hedgerows, a wrecked tank
  const keep = [[-60, 60, -4, 4], [-60, -40, -14, 14]];
  _bkScatter(name, 14, { x0: -52, x1: 52, z0: -34, z1: 34, gap: 6 }, [[-16, 16, -14, 14]], (x, z, i) => { K.box(x, 0, z, 6, 0.5, 6, 0x4a4030, i * 0.5); K.box(x, 0.5, z, 3.2, 0.45, 3.2, 0x4a4030, i * 0.5); });
  for (const [x0, x1, z] of [[-56, -30, 26], [30, 56, -26], [-56, -34, -22], [34, 56, 22]]) K.box((x0 + x1) / 2, 0, z, x1 - x0, 2.2, 1.5, 0x4a6a34);   // hedgerows
  K.box(26, 0, 6, 7, 2.2, 3.4, 0x5a6048); K.box(24.5, 2.2, 6, 3.2, 1.2, 3, 0x4a5038); K.box(31, 1.6, 6, 5, 0.5, 0.6, 0x3a3a34);   // tank
  // the farmhouse and its yard
  _bkBuilding(K, -13, 13, -9, 9, { floors: 2, color: stone, roof: 0x5a4a38, doors: ['n', 's', 'e', 'w'] });
  for (const [x0, x1, z] of [[-20, -8, -14], [8, 20, -14], [-20, -8, 14], [8, 20, 14]]) K.box((x0 + x1) / 2, 0, z, x1 - x0, 2.2, 0.9, stone);
  K.poi('farmhouse', 0, 0, 0);
  // the barn (west) with a hayloft
  K.room(-54, -32, -12, 12, 0, 5, wood, { n: [K.door(-43, 6, 4)], s: [K.door(-43, 6, 4)], e: [K.door(0, 4, 3.4)] });
  K.slab(-54, -32, -12, 12, 5.4, 0.4, 0x4a3a28);
  K.box(-43, 0, 0, 3, 1.4, 3, 0x9a8a4a);
  // the bunker (east)
  K.hut(34, 46, -6, 6, 0x6a6a60, 'w', 3.4, 0x4a4a42); K.sandbags(31, -9, 6); K.sandbags(31, 9, 6);
  K.spawn({ x0: -24, x1: 24, z0: 65, z1: 76 }, { x0: -24, x1: 24, z0: -76, z1: -65 });
  MAP_GROUPS[name]._skyColor = 0x9cc4e4;
}
_BESPOKE.battlefield = buildBattlefieldLayout;
// Seams and fasteners on the long walls, and wire on posts across the field.
function trimBattlefield() {
  const group = MAP_GROUPS.battlefield, detail = _thBuf(), box = (x, y, z, w, h, d, c) => _thBox(detail, _TH_WORLD, x, y + h / 2, z, w, h, d, c);
  for (const m of group.children) {
    const p = m.geometry?.parameters;
    if (!m.isMesh || m.geometry.type !== 'BoxGeometry' || !p) continue;
    const { width: w, height: h, depth: d } = p, long = Math.max(w, d), alongX = w > d;
    if (Math.min(w, d) >= 2 || long <= 5 || h < 3) continue;
    for (let a = -long / 2 + 0.5; a < long / 2; a += 4) for (const y of [-h / 2 + 0.35, h / 2 - 0.35]) {
      _thBox(detail, m, alongX ? a : 0, y, alongX ? 0 : a, alongX ? 0.09 : w + 0.045, 0.09, alongX ? d + 0.045 : 0.09, _thShade(m.material?.color?.getHex(), 1.32));
    }
  }
  for (const side of [-1, 1]) {
    for (const x of [-44, -22, 22, 44]) { box(x, 0, side * 35, 0.3, 2, 0.3, 0x403e36); box(x, 1.5, side * 35, 5, 0.12, 0.12, 0x55534d); }
    box(0, 0.015, side * 49, 100, 0.025, 5, 0x4d4130);
  }
  _thMesh(group, detail, false);
  group.userData.identityRefined = true;
}
