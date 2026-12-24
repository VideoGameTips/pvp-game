// 🗄️ The first shapes of guns that have a newer default model. Players never load this file: no skin they can have was drawn on one of these.
// The archived skins (old-skins.js) were, so tools/old-skins.js and tools/verify-boot.js load this one first and that one after it.
//
// Bring ONE back:   move its function to the others in public/game.js and its line of the table at the end to CLASSIC_GUNS there

function buildBarrett() {
  // 🔫 Barrett M82: the long arrowhead muzzle brake, the big square receiver
  // with its carry handle and scope rail, the .50 magazine, and the recoil
  // buffer tube running back into the stock.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpBox(g, poly, 0.044, 0.066, 0.300, 0, 0.014, 0.010);             // upper receiver
  gpBox(g, inner, 0.045, 0.008, 0.280, 0, 0.048, 0.010);
  gpBox(g, inner, 0.006, 0.030, 0.090, 0.023, 0.020, -0.050);       // ejection port
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.046, 0.026, 0.006, 0, 0.010, 0.100 + i * 0.016); // lightening cuts
  // Rail + carry handle.
  gpBox(g, blued, 0.024, 0.008, 0.280, 0, 0.056, 0.000);
  for (let i = 0; i < 12; i++) gpBox(g, inner, 0.026, 0.005, 0.006, 0, 0.060, -0.126 + i * 0.023);
  [-0.060, 0.060].forEach(z => gpBox(g, steel, 0.010, 0.024, 0.010, 0, 0.072, z));
  gpBox(g, steel, 0.012, 0.010, 0.130, 0, 0.082, 0.000);
  // Barrel and the arrowhead brake.
  gpCyl(g, blued, 0.0145, 0.0145, 0.290, 16, 0, 0.010, -0.290);
  for (let i = 0; i < 4; i++) gpCyl(g, inner, 0.0175, 0.0175, 0.008, 16, 0, 0.010, -0.210 - i * 0.040);
  gpBox(g, steel, 0.040, 0.030, 0.090, 0, 0.010, -0.470);           // brake body
  [-1, 1].forEach(sd => gpBox(g, steel, 0.028, 0.024, 0.040, sd * 0.028, 0.010, -0.482, 0, sd * 0.42));
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.042, 0.006, 0.010, 0, 0.024, -0.446 - i * 0.020);
  gpCyl(g, inner, 0.0090, 0.0090, 0.014, 12, 0, 0.010, -0.512);
  // Magazine, grip, trigger, bipod, monopod spike.
  gpBox(g, steel, 0.034, 0.028, 0.060, 0, -0.030, -0.070);          // magwell
  gpBox(g, blued, 0.030, 0.100, 0.054, 0, -0.096, -0.070);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.031, 0.005, 0.014, 0, -0.062 - i * 0.024, -0.070);
  gpPlate(g, grip, [[0.062,-0.024],[0.090,-0.038],[0.094,-0.114],[0.064,-0.128],[0.042,-0.066],[0.040,-0.030]], 0.034, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0036, 6, 12, Math.PI * 1.05), poly);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.038, 0.028); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.028, 0.028, 0.2);
  [-1, 1].forEach(sd => gpBox(g, steel, 0.007, 0.007, 0.120, sd * 0.018, -0.040, -0.190, 0.22));
  gpBox(g, steel, 0.028, 0.024, 0.024, 0, -0.024, -0.130);          // bipod mount
  gpBox(g, poly, 0.038, 0.046, 0.090, 0, 0.006, 0.198);             // butt stock
  gpBox(g, inner, 0.040, 0.048, 0.014, 0, 0.006, 0.246, 0.10);      // recoil pad
  gpCyl(g, steel, 0.013, 0.013, 0.060, 12, 0, 0.020, 0.176);        // buffer tube
  gpBox(g, steel, 0.012, 0.034, 0.012, 0, -0.024, 0.226, 0.30);     // monopod spike
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.528); g.add(flash);
  g._flash = flash; g._kickZ = 0.034; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildM1911() {
  // 🔫 M1911: slab slide with the classic rear serrations, the barrel bushing
  // and recoil-spring plug at the nose, spur hammer, grip safety, thumb safety
  // and chequered wooden grip panels.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const wood = GUN_MATS.wood(), inner = GUN_MATS.inner();
  gpBox(g, blued, 0.036, 0.040, 0.180, 0, 0.020, -0.050);           // slide
  gpBox(g, inner, 0.037, 0.006, 0.150, 0, 0.038, -0.050);
  for (let i = 0; i < 8; i++) gpBox(g, inner, 0.038, 0.026, 0.004, 0, 0.020, 0.010 + i * 0.009);
  gpBox(g, inner, 0.005, 0.018, 0.058, 0.019, 0.026, -0.062);       // ejection port
  gpCyl(g, bright, 0.014, 0.014, 0.014, 14, 0, 0.020, -0.136);      // barrel bushing
  gpCyl(g, inner, 0.0085, 0.0085, 0.010, 12, 0, 0.020, -0.142);     // bore
  gpCyl(g, steel, 0.0075, 0.0075, 0.020, 10, 0, 0.000, -0.134);     // recoil plug
  // Frame, dust cover, grip.
  gpBox(g, steel, 0.034, 0.024, 0.150, 0, -0.006, -0.040);
  gpPlate(g, steel, [[0.010,-0.014],[0.042,-0.024],[0.050,-0.104],[0.020,-0.118],[-0.008,-0.052],[-0.010,-0.018]], 0.036, 0);
  [-1, 1].forEach(sd => gpBox(g, wood, 0.005, 0.062, 0.032, sd * 0.019, -0.062, 0.020, 0.30));
  for (let i = 0; i < 4; i++) [-1, 1].forEach(sd => gpBox(g, inner, 0.006, 0.004, 0.030, sd * 0.020, -0.040 - i * 0.016, 0.024 + i * 0.005, 0.30));
  gpPart(g, 'magazine', () => {
    gpBox(g, blued, .025, .080, .030, 0, -.076, .010, .22);
    gpBox(g, steel, 0.032, 0.010, 0.040, 0, -0.116, 0.016, 0.22);
  }, {x:0,y:-.036,z:.010});
  // Controls: spur hammer, grip safety tang, thumb safety, slide stop.
  gpBox(g, bright, 0.012, 0.020, 0.014, 0, 0.044, 0.036, -0.40);
  gpCyl(g, inner, 0.0040, 0.0040, 0.014, 8, 0, 0.048, 0.038, 0, Math.PI/2);
  gpBox(g, steel, 0.026, 0.026, 0.016, 0, 0.020, 0.042, 0.35);      // grip safety tang
  gpBox(g, bright, 0.008, 0.010, 0.020, 0.019, 0.006, 0.024);       // thumb safety
  gpBox(g, bright, 0.007, 0.010, 0.024, -0.018, 0.006, -0.014);     // slide stop
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0034, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.030, -0.014); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.022, -0.014, 0.2);
  gpBox(g, blued, 0.022, 0.010, 0.012, 0, 0.044, 0.026);            // rear sight
  gpBox(g, inner, 0.005, 0.007, 0.005, 0, 0.046, 0.026);
  gpBox(g, bright, 0.004, 0.010, 0.005, 0, 0.043, -0.128);          // front blade
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.156); g.add(flash);
  g._flash = flash; g._kickZ = 0.020; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildGlock18() {
  // 🔫 Glock 18: polymer frame with the finger grooves and accessory rail, the
  // squared slide with its short rear serrations, the selector switch on the
  // right that makes it a machine pistol, and the long 33-round magazine.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpBox(g, blued, 0.034, 0.038, 0.170, 0, 0.020, -0.046);           // slide
  gpBox(g, inner, 0.035, 0.006, 0.140, 0, 0.037, -0.046);
  for (let i = 0; i < 6; i++) gpBox(g, inner, 0.036, 0.024, 0.005, 0, 0.020, 0.002 + i * 0.010);
  gpBox(g, inner, 0.005, 0.016, 0.050, 0.018, 0.026, -0.056);       // ejection port
  gpCyl(g, bright, 0.0085, 0.0085, 0.016, 12, 0, 0.018, -0.128);    // barrel crown
  gpCyl(g, inner, 0.0055, 0.0055, 0.010, 12, 0, 0.018, -0.132);
  // Polymer frame: dust cover, accessory rail, grip with finger grooves.
  gpBox(g, poly, 0.032, 0.024, 0.130, 0, -0.006, -0.040);
  for (let i = 0; i < 2; i++) gpBox(g, inner, 0.020, 0.006, 0.014, 0, -0.020, -0.090 + i * 0.024); // rail slots
  gpPlate(g, poly, [[0.012,-0.014],[0.044,-0.024],[0.052,-0.108],[0.022,-0.122],[-0.006,-0.054],[-0.008,-0.018]], 0.034, 0);
  for (let i = 0; i < 3; i++) [-1, 1].forEach(sd => gpCyl(g, inner, 0.0060, 0.0060, 0.032, 8, sd * 0.000, -0.044 - i * 0.022, 0.014 + i * 0.006, 0, Math.PI/2));
  [-1, 1].forEach(sd => gpBox(g, grip, 0.004, 0.070, 0.030, sd * 0.018, -0.064, 0.016, 0.30));
  // The 33-round stick magazine, hanging well below the frame.
  gpPart(g, 'magazine', () => {
    gpBox(g, poly, 0.026, 0.090, 0.030, 0, -0.150, 0.008, 0.22);
    for (let i = 0; i < 4; i++) gpBox(g, inner, 0.027, 0.004, 0.010, 0, -0.120 - i * 0.022, 0.002 + i * 0.005, 0.22);
    gpBox(g, poly, 0.030, 0.012, 0.038, 0, -0.196, 0.020, 0.22);
  }, {x:0,y:-.106,z:.008});
  // Controls and sights.
  gpBox(g, bright, 0.008, 0.012, 0.014, 0.018, 0.004, 0.024);       // selector switch
  gpBox(g, bright, 0.006, 0.008, 0.018, -0.017, 0.006, -0.010);     // slide stop
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0034, 6, 12, Math.PI * 1.05), poly);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.030, -0.012); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.022, -0.012, 0.2);
  gpBox(g, inner, 0.020, 0.008, 0.010, 0, 0.042, 0.028);            // rear sight
  gpBox(g, bright, 0.004, 0.009, 0.005, 0, 0.042, -0.120);          // front dot
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.018, -0.146); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildDesertEagle() {
  // 🔫 Desert Eagle: the real one, next to the Hand Cannon's caricature. Long
  // triangular slide with top-strap ribbing, the gas tube under a polygonal
  // barrel, wide muzzle with cut ports, and the big squared trigger guard.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpBox(g, bright, 0.042, 0.044, 0.210, 0, 0.024, -0.070);          // slide (stainless)
  gpBox(g, inner, 0.043, 0.006, 0.180, 0, 0.044, -0.070);           // top strap rib
  for (let i = 0; i < 9; i++) gpBox(g, inner, 0.044, 0.028, 0.004, 0, 0.024, 0.000 + i * 0.008);
  gpBox(g, inner, 0.005, 0.020, 0.060, 0.022, 0.030, -0.086);       // ejection port
  // Gas system under a polygonal barrel.
  gpBox(g, steel, 0.020, 0.018, 0.130, 0, -0.002, -0.120);
  gpCyl(g, blued, 0.015, 0.015, 0.060, 8, 0, 0.024, -0.196);        // protruding barrel
  gpBox(g, blued, 0.038, 0.034, 0.036, 0, 0.024, -0.216);           // muzzle block
  for (let i = 0; i < 2; i++) gpBox(g, inner, 0.040, 0.006, 0.010, 0, 0.040, -0.212 - i * 0.016);
  gpCyl(g, inner, 0.0110, 0.0110, 0.012, 12, 0, 0.024, -0.232);
  // Frame + grip.
  gpBox(g, steel, 0.038, 0.026, 0.140, 0, -0.006, -0.040);
  gpPlate(g, grip, [[0.020,-0.016],[0.054,-0.028],[0.062,-0.114],[0.030,-0.130],[0.000,-0.058],[-0.002,-0.020]], 0.040, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.042, 0.005, 0.030, 0, -0.044 - i * 0.018, 0.022 + i * 0.006, 0.28);
  gpPart(g, 'magazine', () => {
    gpBox(g, blued, .028, .090, .033, 0, -.085, .019, .20);
    gpBox(g, steel, 0.036, 0.010, 0.044, 0, -0.130, 0.028, 0.20);
  }, {x:0,y:-.040,z:.019});
  // Squared guard, hammer, safeties, sights.
  gpBox(g, steel, 0.008, 0.006, 0.056, 0, -0.048, -0.020);
  [-0.048, 0.008].forEach(z => gpBox(g, steel, 0.008, 0.024, 0.006, 0, -0.036, z));
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.028, -0.020, 0.2);    // trigger
  gpBox(g, bright, 0.013, 0.022, 0.015, 0, 0.050, 0.026, -0.42);    // hammer
  gpBox(g, bright, 0.008, 0.010, 0.022, 0.022, 0.012, 0.016);       // safety
  gpBox(g, blued, 0.026, 0.010, 0.014, 0, 0.050, 0.014);            // rear sight
  gpBox(g, inner, 0.006, 0.007, 0.006, 0, 0.052, 0.014);
  gpBox(g, blued, 0.008, 0.012, 0.010, 0, 0.048, -0.166);           // front blade
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.024, -0.248); g.add(flash);
  g._flash = flash; g._kickZ = 0.026; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildGAU19() {
  // 🔫 GAU-19: three .50 barrels on a short spun cluster, boxy gun body, linear
  // linkless feeder on the left and a chunky mount cradle. Fatter and stubbier
  // than a 7.62 minigun — that is the whole visual difference.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), inner = GUN_MATS.inner();
  gpBox(g, poly, 0.086, 0.082, 0.190, 0, 0.004, 0.060);             // gun body
  gpBox(g, inner, 0.087, 0.010, 0.170, 0, 0.043, 0.060);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.088, 0.028, 0.006, 0, 0.000, 0.000 + i * 0.030);
  gpCyl(g, steel, 0.046, 0.046, 0.044, 16, 0, 0.004, -0.048);       // front trunnion
  gpCyl(g, blued, 0.038, 0.038, 0.024, 16, 0, 0.004, -0.024);       // rotor face
  const barrelCluster = new THREE.Group();
  barrelCluster.position.set(0, 0.004, -0.170);
  g.add(barrelCluster);
  const bGeo = new THREE.CylinderGeometry(0.0135, 0.0135, 0.260, 12);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const bx = Math.cos(a) * 0.028, by = Math.sin(a) * 0.028;
    const b = new THREE.Mesh(bGeo, blued);
    b.rotation.x = Math.PI / 2; b.position.set(bx, by, 0);
    b.castShadow = true; barrelCluster.add(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0165, 0.0165, 0.026, 12), steel);
    m.rotation.x = Math.PI / 2; m.position.set(bx, by, -0.124); barrelCluster.add(m);
  }
  [-0.070, 0.050, 0.116].forEach(z => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.016, 10), steel);
    c.rotation.x = Math.PI / 2; c.position.set(0, 0, z); barrelCluster.add(c);
  });
  g._barrelCluster = barrelCluster;   // spun by the render loop
  g._spinRate = 8;
  // Linkless feeder and its chute.
  gpBox(g, steel, 0.044, 0.052, 0.080, -0.062, 0.004, 0.050);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.046, 0.006, 0.060, -0.062, -0.014 + i * 0.018, 0.050);
  gpBox(g, poly, 0.038, 0.036, 0.110, -0.062, -0.026, 0.130, 0.20);
  for (let i = 0; i < 4; i++) gpCyl(g, bright, 0.0075, 0.0075, 0.030, 8, -0.062, -0.038 - i * 0.007, 0.096 + i * 0.020, 0, Math.PI/2);
  // Mount cradle and spade handles.
  gpBox(g, steel, 0.104, 0.012, 0.110, 0, -0.044, 0.070);
  [-1, 1].forEach(sd => gpBox(g, steel, 0.010, 0.038, 0.010, sd * 0.046, -0.024, 0.070));
  [-1, 1].forEach(sd => {
    gpBox(g, steel, 0.009, 0.009, 0.070, sd * 0.034, 0.010, 0.176);
    gpBox(g, poly, 0.016, 0.066, 0.020, sd * 0.034, -0.026, 0.204, 0.20);
  });
  gpBox(g, steel, 0.078, 0.012, 0.016, 0, 0.010, 0.208);
  gpBox(g, bright, 0.007, 0.016, 0.007, 0, -0.010, 0.200, 0.2);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xffcc00 }));
  flash.visible = false; flash.position.set(0, 0.004, -0.312); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildM134() {
  // 🔫 M134: the six-barrel 7.62 rotary in its military dress — clamshell
  // housing, delinker on top, a proper ammo can bolted underneath and the
  // flexible feed chute running up into the receiver.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), inner = GUN_MATS.inner();
  gpBox(g, steel, 0.070, 0.066, 0.180, 0, 0.008, 0.050);            // clamshell housing
  gpBox(g, inner, 0.071, 0.008, 0.160, 0, 0.036, 0.050);            // clamshell seam
  for (let i = 0; i < 6; i++) [-1, 1].forEach(sd => gpCyl(g, bright, 0.0042, 0.0042, 0.008, 6, sd * 0.036, 0.026 - i * 0.011, 0.000 + i * 0.028, 0, Math.PI/2)); // housing bolts
  gpCyl(g, steel, 0.038, 0.038, 0.038, 16, 0, 0.008, -0.052);       // trunnion
  gpCyl(g, blued, 0.032, 0.032, 0.022, 16, 0, 0.008, -0.032);
  const barrelCluster = new THREE.Group();
  barrelCluster.position.set(0, 0.008, -0.190);
  g.add(barrelCluster);
  const bGeo = new THREE.CylinderGeometry(0.0080, 0.0080, 0.320, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.26;
    const bx = Math.cos(a) * 0.022, by = Math.sin(a) * 0.022;
    const b = new THREE.Mesh(bGeo, blued);
    b.rotation.x = Math.PI / 2; b.position.set(bx, by, 0);
    b.castShadow = true; barrelCluster.add(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0098, 0.0098, 0.022, 10), steel);
    m.rotation.x = Math.PI / 2; m.position.set(bx, by, -0.154); barrelCluster.add(m);
  }
  [-0.104, 0.020, 0.128].forEach(z => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.013, 12), steel);
    c.rotation.x = Math.PI / 2; c.position.set(0, 0, z); barrelCluster.add(c);
  });
  g._barrelCluster = barrelCluster;
  g._spinRate = 12;
  // Delinker on top, drive motor on the left.
  gpBox(g, steel, 0.046, 0.034, 0.058, 0, 0.056, 0.030);
  gpBox(g, inner, 0.048, 0.008, 0.040, 0, 0.070, 0.030);
  gpCyl(g, poly, 0.024, 0.024, 0.064, 12, -0.048, 0.014, 0.040, Math.PI/2, Math.PI/2);
  gpBox(g, inner, 0.018, 0.028, 0.036, -0.048, 0.014, 0.076);
  // Ammo can and the flexible chute up into the delinker.
  gpBox(g, poly, 0.076, 0.062, 0.110, 0, -0.062, 0.108);
  gpBox(g, inner, 0.078, 0.006, 0.090, 0, -0.034, 0.108);
  gpBox(g, bright, 0.030, 0.010, 0.038, 0, -0.028, 0.078);          // can latch
  for (let i = 0; i < 5; i++) gpBox(g, bright, 0.026, 0.014, 0.016, 0, -0.014 + i * 0.018, 0.070 - i * 0.010, -0.35);
  // Grips.
  [-1, 1].forEach(sd => {
    gpBox(g, steel, 0.008, 0.008, 0.064, sd * 0.028, 0.008, 0.156);
    gpBox(g, poly, 0.014, 0.058, 0.018, sd * 0.028, -0.022, 0.182, 0.22);
  });
  gpBox(g, steel, 0.064, 0.010, 0.014, 0, 0.008, 0.186);
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.010, 0.178, 0.2);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xffcc00 }));
  flash.visible = false; flash.position.set(0, 0.008, -0.360); g.add(flash);
  g._flash = flash; g._kickZ = 0.006; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildHKMP7() {
  // 🔫 HK MP7: tiny PDW body, the folding vertical foregrip dropped down, a
  // telescoping wire stock, 40-round magazine through the grip, short top rail
  // with folding irons and a stubby suppressor.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpPlate(g, poly, [
    [-0.120,0.006],[-0.112,0.028],[0.030,0.030],[0.048,0.024],[0.062,0.006],
    [0.062,-0.020],[0.030,-0.024],[0.020,-0.014],[-0.106,-0.014],[-0.118,-0.004],
  ], 0.040, 0);
  gpBox(g, inner, 0.041, 0.005, 0.150, 0, 0.026, -0.030);           // shell seam
  gpBox(g, inner, 0.005, 0.020, 0.044, 0.020, 0.012, -0.010);       // ejection port
  gpBox(g, bright, 0.010, 0.010, 0.022, -0.020, 0.020, 0.030);      // charging handle
  // Short rail with folding irons.
  gpBox(g, blued, 0.022, 0.008, 0.140, 0, 0.036, -0.028);
  for (let i = 0; i < 6; i++) gpBox(g, inner, 0.024, 0.005, 0.006, 0, 0.040, -0.084 + i * 0.022);
  gpBox(g, steel, 0.018, 0.016, 0.012, 0, 0.046, 0.026);            // rear aperture
  gpCyl(g, inner, 0.0030, 0.0030, 0.008, 10, 0, 0.048, 0.026);
  gpBox(g, steel, 0.014, 0.018, 0.010, 0, 0.046, -0.092);           // front post
  // Barrel + suppressor.
  gpCyl(g, blued, 0.0068, 0.0068, 0.050, 12, 0, 0.008, -0.140);
  gpCyl(g, steel, 0.0140, 0.0140, 0.076, 14, 0, 0.008, -0.190);
  for (let i = 0; i < 3; i++) gpCyl(g, inner, 0.0143, 0.0143, 0.006, 14, 0, 0.008, -0.166 - i * 0.022);
  gpCyl(g, inner, 0.0060, 0.0060, 0.010, 12, 0, 0.008, -0.226);
  // Folding vertical foregrip.
  gpBox(g, poly, 0.018, 0.052, 0.022, 0, -0.040, -0.078);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.019, 0.004, 0.024, 0, -0.028 - i * 0.014, -0.078);
  // Grip + magazine through it.
  gpPlate(g, grip, [[0.028,-0.014],[0.056,-0.026],[0.058,-0.088],[0.030,-0.098],[0.008,-0.052],[0.006,-0.016]], 0.032, 0);
  gpBox(g, poly, 0.022, 0.062, 0.028, 0, -0.076, 0.030, -0.14);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.023, 0.004, 0.010, 0, -0.062 - i * 0.020, 0.032 + i * 0.003, -0.14);
  gpBox(g, poly, 0.026, 0.010, 0.032, 0, -0.110, 0.038, -0.14);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0034, 6, 12, Math.PI * 1.05), poly);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.026, -0.002); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.018, -0.002, 0.2);
  gpBox(g, bright, 0.007, 0.007, 0.010, 0.019, -0.002, 0.022);      // selector
  gpBox(g, bright, 0.007, 0.007, 0.010, -0.019, -0.002, 0.022);
  // Telescoping wire stock.
  [-0.012, 0.012].forEach(x => gpBox(g, steel, 0.005, 0.005, 0.078, x, 0.008, 0.096));
  gpBox(g, poly, 0.036, 0.036, 0.012, 0, 0.008, 0.138, 0.08);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.008, -0.240); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildP90Spec() {
  // 🔫 FN P90, special-issue: the bullpup shell with its wraparound top handle,
  // the translucent 50-round magazine lying FLAT along the top deck, thumbhole
  // grip, angled foregrip cut into the underside, and a suppressor.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  // Shell: the P90's unmistakable ski-slope profile.
  gpPlate(g, poly, [
    [-0.150,0.004],[-0.140,0.026],[-0.060,0.034],[0.090,0.038],[0.130,0.030],
    [0.140,0.006],[0.132,-0.020],[0.080,-0.028],[0.062,-0.052],[0.016,-0.056],
    [-0.004,-0.026],[-0.084,-0.020],[-0.146,-0.012],
  ], 0.052, 0);
  gpBox(g, inner, 0.053, 0.006, 0.240, 0, -0.010, -0.010);          // shell seam
  gpBox(g, inner, 0.006, 0.018, 0.040, 0.026, -0.014, 0.040);       // downward ejection
  // The flat top magazine, lying along the deck. Translucent, like the real one.
  const magMat = new THREE.MeshPhongMaterial({ color: 0x6a6f5c, shininess: 80,
    specular: 0xb6bfa6, transparent: true, opacity: 0.72 });
  gpPart(g, 'magazine', () => {
    gpBox(g, magMat, 0.034, 0.024, 0.190, 0, 0.048, 0.010);
    for (let i = 0; i < 7; i++) gpCyl(g, bright, 0.0058, 0.0058, 0.030, 8, 0, 0.048, -0.062 + i * 0.024, 0, Math.PI/2);
    gpBox(g, poly, 0.036, 0.016, 0.026, 0, 0.048, 0.116);
  }, {x:0,y:.048,z:.01});
  g._parts.magazine.userData.topMagazine = true;
  // Wraparound carry handle with the integral sight tunnel.
  gpBox(g, poly, 0.040, 0.012, 0.150, 0, 0.070, -0.010);
  [-0.070, 0.056].forEach(z => gpBox(g, poly, 0.038, 0.020, 0.014, 0, 0.062, z));
  gpBox(g, inner, 0.020, 0.006, 0.100, 0, 0.064, -0.010);           // sight tunnel
  gpBox(g, bright, 0.004, 0.008, 0.004, 0, 0.062, -0.052);
  // Barrel, suppressor, and the ring foresight.
  gpCyl(g, blued, 0.0070, 0.0070, 0.060, 12, 0, 0.006, -0.176);
  gpCyl(g, steel, 0.0150, 0.0150, 0.090, 14, 0, 0.006, -0.240);
  for (let i = 0; i < 4; i++) gpCyl(g, inner, 0.0153, 0.0153, 0.006, 14, 0, 0.006, -0.208 - i * 0.020);
  gpCyl(g, inner, 0.0062, 0.0062, 0.010, 12, 0, 0.006, -0.282);
  // Thumbhole grip and the moulded foregrip under the nose.
  gpPlate(g, grip, [[0.030,-0.050],[0.056,-0.062],[0.058,-0.116],[0.028,-0.126],[0.008,-0.084],[0.008,-0.054]], 0.034, 0);
  gpBox(g, inner, 0.036, 0.020, 0.020, 0, -0.084, 0.032);           // thumbhole void
  gpBox(g, poly, 0.038, 0.030, 0.044, 0, -0.040, -0.100, -0.30);    // foregrip
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.039, 0.005, 0.024, 0, -0.032 - i * 0.012, -0.092 - i * 0.006, -0.30);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0034, 6, 12, Math.PI * 1.05), poly);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.062, 0.004); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.054, 0.004, 0.2);
  [-1, 1].forEach(sd => gpBox(g, bright, 0.008, 0.008, 0.014, sd * 0.027, -0.030, 0.020)); // ambi charging
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.006, -0.296); g.add(flash);
  g._flash = flash; g._kickZ = 0.007; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildFiveSeven() {
  // 🔫 FN Five-seveN: slim polymer frame, the long low slide with its fine
  // serrations and the sloped nose, accessory rail, and a 20-round magazine
  // that sits almost flush with the grip.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpPlate(g, poly, [[-0.130,0.006],[-0.124,0.030],[0.036,0.038],[0.048,0.026],[0.048,0.002],[-0.128,-0.004]], 0.032, 0);
  for (let i = 0; i < 10; i++) gpBox(g, inner, 0.033, 0.022, 0.004, 0, 0.020, -0.010 + i * 0.007);
  gpBox(g, inner, 0.005, 0.016, 0.048, 0.017, 0.026, -0.060);       // ejection port
  gpCyl(g, bright, 0.0078, 0.0078, 0.014, 12, 0, 0.018, -0.126);    // crown
  gpCyl(g, inner, 0.0050, 0.0050, 0.010, 12, 0, 0.018, -0.130);
  // Frame with the rail, then the grip.
  gpBox(g, poly, 0.030, 0.022, 0.120, 0, -0.006, -0.044);
  for (let i = 0; i < 2; i++) gpBox(g, inner, 0.018, 0.006, 0.012, 0, -0.018, -0.084 + i * 0.022);
  gpPlate(g, grip, [[0.010,-0.014],[0.042,-0.022],[0.048,-0.102],[0.020,-0.114],[-0.006,-0.052],[-0.008,-0.018]], 0.032, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.033, 0.004, 0.026, 0, -0.036 - i * 0.018, 0.012 + i * 0.005, 0.26);
  gpPart(g, 'magazine', () => {
    gpBox(g, steel, .023, .078, .027, 0, -.075, .007, .24);
    gpBox(g, poly, 0.028, 0.010, 0.034, 0, -0.114, 0.016, 0.24);
  }, {x:0,y:-.036,z:.007});
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0032, 6, 12, Math.PI * 1.05), poly);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.028, -0.014); g.add(guard);
  gpBox(g, bright, 0.005, 0.013, 0.005, 0, -0.020, -0.014, 0.2);
  gpBox(g, bright, 0.007, 0.008, 0.012, 0.016, 0.002, 0.014);       // ambi safety
  gpBox(g, bright, 0.007, 0.008, 0.012, -0.016, 0.002, 0.014);
  gpBox(g, inner, 0.020, 0.008, 0.010, 0, 0.042, 0.026);            // rear sight
  gpBox(g, bright, 0.004, 0.008, 0.004, 0, 0.040, -0.116);          // front dot
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.018, -0.144); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildMauser() {
  // 🔫 Mauser C96 "Broomhandle": integral box magazine AHEAD of the trigger,
  // the slab-sided bolt housing, a stepped round barrel, the tangent ladder
  // sight, and the round wooden grip the nickname comes from.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const wood = GUN_MATS.wood(), inner = GUN_MATS.inner();
  gpBox(g, blued, 0.028, 0.044, 0.140, 0, 0.018, -0.030);           // frame
  gpBox(g, steel, 0.032, 0.034, 0.090, 0, 0.024, 0.036);            // bolt housing
  gpBox(g, inner, 0.033, 0.006, 0.076, 0, 0.040, 0.036);
  for (let i = 0; i < 6; i++) gpBox(g, inner, 0.034, 0.024, 0.004, 0, 0.024, 0.052 + i * 0.008); // bolt knurling
  gpBox(g, bright, 0.014, 0.016, 0.014, 0, 0.024, 0.088);           // bolt knob
  // The integral magazine, ahead of the trigger guard. Nothing else looks like this.
  gpBox(g, blued, 0.026, 0.056, 0.056, 0, -0.024, -0.056);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.027, 0.004, 0.048, 0, -0.006 - i * 0.014, -0.056);
  gpBox(g, steel, 0.028, 0.010, 0.058, 0, -0.056, -0.056);          // floorplate
  gpBox(g, bright, 0.005, 0.010, 0.010, 0.014, 0.032, -0.070);      // stripper-clip guide
  // Stepped barrel.
  gpCyl(g, blued, 0.0130, 0.0130, 0.050, 14, 0, 0.024, -0.122);
  gpCyl(g, blued, 0.0098, 0.0098, 0.100, 14, 0, 0.024, -0.196);
  gpCyl(g, steel, 0.0115, 0.0115, 0.012, 14, 0, 0.024, -0.242);     // muzzle band
  gpCyl(g, inner, 0.0058, 0.0058, 0.010, 12, 0, 0.024, -0.248);
  gpBox(g, bright, 0.004, 0.012, 0.006, 0, 0.040, -0.238);          // front blade
  // Tangent ladder sight.
  gpBox(g, steel, 0.018, 0.012, 0.040, 0, 0.046, -0.062);
  gpBox(g, steel, 0.010, 0.026, 0.008, 0, 0.062, -0.048);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.012, 0.004, 0.010, 0, 0.054 + i * 0.010, -0.048);
  // Grip: the round "broomhandle" itself, plus hammer and trigger.
  gpPlate(g, wood, [[0.040,-0.006],[0.070,-0.020],[0.074,-0.092],[0.044,-0.106],[0.020,-0.048],[0.018,-0.010]], 0.036, 0);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.038, 0.004, 0.026, 0, -0.024 - i * 0.016, 0.036 + i * 0.006, 0.28);
  gpBox(g, steel, 0.024, 0.012, 0.028, 0, -0.104, 0.058, 0.24);     // stock lug
  gpBox(g, bright, 0.012, 0.020, 0.014, 0, 0.048, 0.086, -0.40);    // hammer ring
  gpCyl(g, inner, 0.0042, 0.0042, 0.016, 8, 0, 0.052, 0.088, 0, Math.PI/2);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0032, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.016, 0.006); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.008, 0.006, 0.2);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.024, -0.264); g.add(flash);
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildSawedOff() {
  // 🔫 Sawed-off: a side-by-side coach gun with the barrels hacked short and
  // the stock cut down to a stub. Exposed hammers, top lever, and the ragged
  // saw cut left visible on the muzzles.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const wood = GUN_MATS.wood(), inner = GUN_MATS.inner();
  gpBox(g, steel, 0.052, 0.046, 0.090, 0, 0.006, 0.042);            // action body
  gpBox(g, inner, 0.053, 0.006, 0.076, 0, 0.028, 0.042);
  gpBox(g, bright, 0.010, 0.012, 0.030, 0, 0.036, 0.062, 0, 0.30);  // top lever
  // Barrels break open on the hinge pin at the front of the action.
  gpPart(g, 'main', () => {
    // Side-by-side barrels, cut short, with the rib between them.
    [-0.014, 0.014].forEach(x => {
      gpCyl(g, blued, 0.0165, 0.0165, 0.180, 14, x, 0.014, -0.086);
      gpCyl(g, bright, 0.0168, 0.0168, 0.006, 14, x, 0.014, -0.174);  // bright saw cut
      gpCyl(g, inner, 0.0125, 0.0125, 0.012, 12, x, 0.014, -0.172);   // bore
    });
    gpBox(g, blued, 0.010, 0.010, 0.170, 0, 0.014, -0.086);           // rib
    gpBox(g, steel, 0.038, 0.024, 0.030, 0, 0.014, 0.006);            // barrel lump
  }, { x: 0, y: 0.000, z: 0.002 });
  // Splinter forend and the cut-down stock.
  gpPlate(g, wood, [[-0.012,0.004],[0.000,0.020],[-0.086,0.020],[-0.098,0.002],[-0.084,-0.016],[-0.010,-0.016]], 0.040, 0);
  gpPlate(g, wood, [[0.078,-0.020],[0.098,0.008],[0.164,0.010],[0.180,-0.012],[0.174,-0.056],[0.106,-0.060],[0.088,-0.044]], 0.040, 0);
  gpBox(g, inner, 0.042, 0.046, 0.010, 0, -0.022, 0.186, 0.14);     // sawn butt face
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.041, 0.004, 0.026, 0, -0.036 - i * 0.010, 0.118 + i * 0.008, 0.30);
  // Twin exposed hammers, twin triggers.
  [-0.012, 0.012].forEach(x => gpBox(g, bright, 0.008, 0.022, 0.014, x, 0.036, 0.082, -0.45));
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.024, 0.052); g.add(guard);
  [0.042, 0.060].forEach(z => gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.014, z, 0.2));
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.014, -0.192); g.add(flash);
  g._flash = flash; g._kickZ = 0.036; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildSnubRevolver() {
  // 🔫 Snub-nose .38: two-inch barrel, shrouded ejector rod, the fluted
  // five-shot cylinder with its chambers actually bored, a bobbed hammer and
  // a rounded boot grip.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpBox(g, blued, 0.026, 0.040, 0.070, 0, 0.016, 0.024);            // frame
  gpBox(g, inner, 0.027, 0.006, 0.058, 0, 0.034, 0.024);            // top strap
  // Five chambers, so 72 degrees a shot.
  gpPart(g, 'main', () => {
    // Cylinder: fluted, with the chambers bored through the face.
    gpCyl(g, steel, 0.026, 0.026, 0.048, 14, 0, 0.014, -0.014);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      gpBox(g, inner, 0.010, 0.010, 0.040, Math.cos(a) * 0.024, 0.014 + Math.sin(a) * 0.024, -0.014, 0, 0, a);
      gpCyl(g, inner, 0.0055, 0.0055, 0.052, 8, Math.cos(a) * 0.013, 0.014 + Math.sin(a) * 0.013, -0.014);
    }
    gpCyl(g, bright, 0.0060, 0.0060, 0.050, 10, 0, 0.014, -0.014);    // centre pin
  }, { x: 0, y: 0.014, z: -0.014 });
  // Stub barrel with the ejector shroud under it.
  gpCyl(g, blued, 0.0105, 0.0105, 0.056, 14, 0, 0.022, -0.064);
  gpBox(g, blued, 0.016, 0.016, 0.054, 0, 0.004, -0.062);           // shroud
  gpCyl(g, inner, 0.0058, 0.0058, 0.010, 12, 0, 0.022, -0.088);
  gpBox(g, bright, 0.004, 0.012, 0.010, 0, 0.038, -0.082);          // ramp front sight
  gpBox(g, inner, 0.006, 0.006, 0.014, 0, 0.036, 0.044);            // rear notch
  // Bobbed hammer, cylinder latch, trigger.
  gpBox(g, bright, 0.010, 0.014, 0.014, 0, 0.042, 0.052, -0.35);
  gpBox(g, bright, 0.008, 0.010, 0.022, -0.014, 0.014, 0.006);      // latch
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0032, 6, 12, Math.PI * 1.05), blued);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.014, 0.024); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.006, 0.024, 0.2);
  // Rounded boot grip.
  gpPlate(g, grip, [[0.042,-0.002],[0.070,-0.014],[0.072,-0.078],[0.044,-0.090],[0.022,-0.044],[0.020,-0.006]], 0.036, 0);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.038, 0.004, 0.024, 0, -0.024 - i * 0.018, 0.040 + i * 0.006, 0.26);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.022, -0.102); g.add(flash);
  g._flash = flash; g._kickZ = 0.024; g._greebled = true; g._handDetailed = true;
  g._parts.main._chambers = 5;   // indexes one chamber a shot
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildDuelistPistol() {
  // 🔫 Duelling pistol: a flintlock. Long octagonal barrel, brass furniture,
  // the frizzen and cock standing proud of the lock plate, a wooden ramrod in
  // its pipes under the barrel, and a chequered saw-handle grip.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const wood = GUN_MATS.wood(), inner = GUN_MATS.inner();
  const brass = new THREE.MeshPhongMaterial({ color: 0x9a7a34, shininess: 130, specular: 0xe0c98a });
  // Octagonal barrel, tapering, with a brass blade up front.
  gpCyl(g, blued, 0.0130, 0.0112, 0.250, 8, 0, 0.020, -0.130);
  gpCyl(g, inner, 0.0062, 0.0062, 0.012, 10, 0, 0.020, -0.250);
  gpBox(g, brass, 0.004, 0.012, 0.006, 0, 0.034, -0.240);           // front blade
  gpBox(g, blued, 0.022, 0.024, 0.040, 0, 0.020, 0.008);            // breech
  gpBox(g, inner, 0.023, 0.005, 0.034, 0, 0.033, 0.008);            // top flat
  // Full-length wooden stock under the barrel, into the saw handle.
  gpPlate(g, wood, [[-0.244,0.008],[-0.240,-0.008],[0.030,-0.014],[0.036,0.010],[-0.030,0.014]], 0.026, 0);
  gpPlate(g, wood, [[0.030,-0.006],[0.062,-0.018],[0.078,-0.096],[0.048,-0.110],[0.022,-0.048],[0.018,-0.010]], 0.032, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.034, 0.004, 0.024, 0, -0.030 - i * 0.018, 0.042 + i * 0.008, 0.30);
  gpBox(g, brass, 0.034, 0.014, 0.030, 0, -0.106, 0.062, 0.24);     // brass butt cap
  // Ramrod in its pipes.
  gpCyl(g, wood, 0.0038, 0.0038, 0.210, 8, 0, -0.004, -0.126);
  [-0.062, -0.146, -0.216].forEach(z => gpCyl(g, brass, 0.0062, 0.0062, 0.010, 10, 0, -0.004, z));
  // Lock: plate, cock with flint, frizzen, pan, and the brass side plate.
  gpBox(g, steel, 0.006, 0.030, 0.056, 0.014, 0.014, 0.012);
  gpBox(g, brass, 0.006, 0.026, 0.048, -0.014, 0.014, 0.012);
  gpBox(g, bright, 0.008, 0.026, 0.014, 0.017, 0.040, 0.026, -0.40); // cock
  gpBox(g, inner, 0.007, 0.010, 0.010, 0.017, 0.052, 0.018, -0.40);  // flint
  gpBox(g, bright, 0.008, 0.020, 0.010, 0.017, 0.040, -0.002, 0.30); // frizzen
  gpBox(g, brass, 0.010, 0.008, 0.014, 0.016, 0.026, 0.004);         // pan
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0034, 6, 12, Math.PI * 1.05), brass);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.014, 0.026); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.004, 0.026, 0.2);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.266); g.add(flash);
  g._flash = flash; g._kickZ = 0.022; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildAutoRevolver() {
  // 🔫 Mateba-style auto revolver: the barrel sits at the BOTTOM of the
  // cylinder, not the top, and the whole upper assembly rides back on rails
  // when it fires. Slab-sided, with a shrouded cylinder and a low bore axis.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpBox(g, blued, 0.030, 0.052, 0.110, 0, 0.024, 0.030);            // upper assembly
  gpBox(g, inner, 0.031, 0.006, 0.094, 0, 0.048, 0.030);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.032, 0.030, 0.005, 0, 0.024, 0.056 + i * 0.010); // recoil rails
  // Shrouded cylinder, chambers visible at the front face.
  gpBox(g, blued, 0.048, 0.048, 0.062, 0, 0.020, -0.038);           // shroud
  // Cylinder turns inside its shroud, which stays put. One chamber a shot.
  gpPart(g, 'main', () => {
    gpCyl(g, steel, 0.023, 0.023, 0.064, 14, 0, 0.020, -0.038);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      gpCyl(g, inner, 0.0058, 0.0058, 0.068, 8, Math.cos(a) * 0.012, 0.020 + Math.sin(a) * 0.012, -0.038);
    }
  }, { x: 0, y: 0.020, z: -0.038 });
  gpBox(g, inner, 0.050, 0.008, 0.050, 0, 0.043, -0.038);           // shroud vent
  // Barrel BELOW the cylinder axis — the whole point.
  gpCyl(g, blued, 0.0115, 0.0115, 0.130, 14, 0, 0.002, -0.128);
  gpBox(g, blued, 0.024, 0.012, 0.120, 0, -0.010, -0.126);          // underlug
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.026, 0.006, 0.012, 0, -0.016, -0.108 - i * 0.026);
  gpCyl(g, inner, 0.0062, 0.0062, 0.010, 12, 0, 0.002, -0.190);
  gpBox(g, bright, 0.004, 0.012, 0.008, 0, 0.016, -0.184);          // front sight
  gpBox(g, steel, 0.022, 0.012, 0.018, 0, 0.056, 0.068);            // rear sight block
  gpBox(g, inner, 0.006, 0.007, 0.006, 0, 0.060, 0.068);
  // Frame, grip, trigger.
  gpBox(g, steel, 0.028, 0.024, 0.076, 0, -0.006, 0.020);
  gpPlate(g, grip, [[0.038,-0.014],[0.068,-0.026],[0.072,-0.100],[0.042,-0.114],[0.018,-0.056],[0.016,-0.018]], 0.038, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.040, 0.004, 0.026, 0, -0.036 - i * 0.018, 0.038 + i * 0.006, 0.28);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0034, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.028, 0.014); g.add(guard);
  gpBox(g, bright, 0.005, 0.015, 0.005, 0, -0.020, 0.014, 0.2);
  gpBox(g, bright, 0.010, 0.014, 0.012, 0, 0.058, 0.086, -0.40);    // low-profile hammer
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.002, -0.204); g.add(flash);
  g._flash = flash; g._kickZ = 0.020; g._greebled = true; g._handDetailed = true;
  g._parts.main._chambers = 6;   // indexes one chamber a shot
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildMachineRevolver(chambers = 12) {
  // 🔫 Machine revolver: a revolver that never stops turning. Extended
  // twelve-chamber drum, a vented barrel shroud to shed the heat, a folding
  // wire brace over the shooter's forearm, and a compensator on the muzzle.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpBox(g, blued, 0.030, 0.046, 0.090, 0, 0.020, 0.038);            // frame
  gpBox(g, inner, 0.031, 0.006, 0.076, 0, 0.041, 0.038);
  // Twelve chambers: it barely seems to stop turning.
  gpPart(g, 'main', () => {
    // Long twelve-chamber drum.
    gpCyl(g, steel, 0.034, 0.034, 0.096, 18, 0, 0.018, -0.030);
    for (let i = 0; i < chambers; i++) {
      const a = (i / chambers) * Math.PI * 2;
      gpCyl(g, inner, 0.0052, 0.0052, 0.100, 8, Math.cos(a) * 0.022, 0.018 + Math.sin(a) * 0.022, -0.030);
    }
    for (let i = 0; i < 3; i++) gpCyl(g, blued, 0.0352, 0.0352, 0.008, 18, 0, 0.018, -0.062 + i * 0.032); // drum bands
    gpCyl(g, bright, 0.0065, 0.0065, 0.104, 10, 0, 0.018, -0.030);    // centre pin
  }, { x: 0, y: 0.018, z: -0.030 });
  // Vented shroud over the barrel, plus a compensator.
  gpCyl(g, blued, 0.0110, 0.0110, 0.170, 14, 0, 0.020, -0.164);
  gpBox(g, steel, 0.030, 0.030, 0.150, 0, 0.020, -0.158);           // shroud
  for (let i = 0; i < 5; i++) {
    [-1, 1].forEach(sd => gpBox(g, inner, 0.006, 0.018, 0.014, sd * 0.016, 0.020, -0.104 - i * 0.026));
    gpBox(g, inner, 0.014, 0.006, 0.014, 0, 0.036, -0.104 - i * 0.026);
  }
  gpBox(g, steel, 0.032, 0.026, 0.032, 0, 0.020, -0.246);           // compensator
  for (let i = 0; i < 2; i++) gpBox(g, inner, 0.034, 0.006, 0.010, 0, 0.034, -0.240 - i * 0.016);
  gpCyl(g, inner, 0.0060, 0.0060, 0.012, 12, 0, 0.020, -0.262);
  gpBox(g, bright, 0.004, 0.012, 0.006, 0, 0.038, -0.230);
  gpBox(g, steel, 0.024, 0.014, 0.020, 0, 0.050, 0.064);            // rear sight
  gpCyl(g, inner, 0.0032, 0.0032, 0.008, 10, 0, 0.052, 0.064);
  // Grip and the folding forearm brace.
  gpPlate(g, grip, [[0.046,-0.010],[0.078,-0.024],[0.082,-0.104],[0.050,-0.118],[0.026,-0.054],[0.024,-0.014]], 0.038, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.040, 0.004, 0.026, 0, -0.032 - i * 0.018, 0.048 + i * 0.006, 0.28);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0034, 6, 12, Math.PI * 1.05), blued);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.020, 0.030); g.add(guard);
  gpBox(g, bright, 0.005, 0.015, 0.005, 0, -0.012, 0.030, 0.2);
  [-0.0035, 0.0035].forEach(x => gpBox(g, steel, 0.005, 0.005, 0.090, x, 0.006, 0.114));   // (they ran a centimetre outside the cuff and never touched it)
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0040, 6, 14, Math.PI * 1.3), steel);
  cuff.rotation.set(0, Math.PI/2, 0.4); cuff.position.set(0, 0.000, 0.158); g.add(cuff);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.276); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g._parts.main._chambers = chambers;   // indexes one chamber a shot
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildNailGun() {
  // 🔨 Framing nailer: the fat cylindrical driver head, an angled magazine
  // stick of collated nails with the strip showing, air hose fitting at the
  // base of the grip, and a safety nose that would need pressing first.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const shell = new THREE.MeshPhongMaterial({ color: 0x9a5a1e, shininess: 74, specular: 0xd0a068 });
  const rubber = new THREE.MeshPhongMaterial({ color: 0x26282c, shininess: 22, specular: 0x44474c });
  gpCyl(g, shell, 0.034, 0.034, 0.110, 16, 0, 0.030, -0.020, Math.PI/2, 0);  // driver cylinder
  gpCyl(g, inner, 0.036, 0.036, 0.008, 16, 0, 0.030, -0.060, Math.PI/2, 0);
  gpCyl(g, shell, 0.026, 0.026, 0.030, 14, 0, 0.030, 0.048, Math.PI/2, 0);   // exhaust cap
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.030, 0.006, 0.008, 0, 0.048, 0.040 + i * 0.008);
  gpBox(g, shell, 0.030, 0.056, 0.036, 0, -0.008, -0.062);          // nose housing
  gpBox(g, bright, 0.014, 0.040, 0.012, 0, -0.036, -0.076);         // safety nose
  gpCyl(g, inner, 0.0045, 0.0045, 0.016, 8, 0, -0.052, -0.076);
  // Angled magazine of collated nails.
  gpBox(g, steel, 0.018, 0.026, 0.150, 0, -0.052, 0.020, -0.32);
  gpBox(g, inner, 0.020, 0.008, 0.130, 0, -0.040, 0.020, -0.32);
  for (let i = 0; i < 9; i++) gpCyl(g, bright, 0.0026, 0.0026, 0.020, 6, 0, -0.078 + i * 0.012, -0.032 + i * 0.017, 0.06);
  gpBox(g, bright, 0.020, 0.014, 0.020, 0, -0.098, 0.086, -0.32);   // follower
  // Grip with the air fitting at the bottom.
  gpPlate(g, rubber, [[0.036,0.008],[0.062,-0.006],[0.064,-0.070],[0.036,-0.082],[0.016,-0.032],[0.014,0.006]], 0.032, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.034, 0.005, 0.024, 0, -0.008 - i * 0.018, 0.040 + i * 0.005, 0.28);
  gpCyl(g, bright, 0.011, 0.011, 0.026, 12, 0, -0.088, 0.054, 0.6);  // hose fitting
  gpCyl(g, inner, 0.0130, 0.0130, 0.008, 12, 0, -0.098, 0.062, 0.6);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0032, 6, 12, Math.PI * 1.05), shell);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.004, 0.018); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, 0.004, 0.018, 0.2);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xffddaa }));
  flash.visible = false; flash.position.set(0, -0.058, -0.084); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildAMR() {
  // 🔫 Anti-material rifle, bullpup bolt-action — the opposite layout to the
  // Barrett so the two never read as the same gun. Action behind the grip,
  // enormous side-baffle brake, big glass, folding bipod and a monopod.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpPlate(g, poly, [
    [-0.230,0.010],[-0.222,0.036],[0.150,0.040],[0.196,0.032],[0.200,-0.014],
    [0.150,-0.026],[0.104,-0.030],[0.096,-0.062],[0.030,-0.066],[0.014,-0.028],
    [-0.226,-0.016],
  ], 0.048, 0);
  gpBox(g, inner, 0.049, 0.006, 0.400, 0, 0.006, -0.020);           // chassis seam
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.050, 0.024, 0.008, 0, 0.014, 0.070 + i * 0.024); // lightening cuts
  // Bullpup action: bolt handle behind the grip, ejection port beside it.
  gpBox(g, steel, 0.042, 0.038, 0.130, 0, 0.020, 0.110);
  gpBox(g, inner, 0.006, 0.026, 0.070, 0.022, 0.022, 0.100);
  gpPart(g,'main',()=>{
    gpCyl(g, bright, 0.0075, 0.0075, 0.048, 10, 0.040, 0.026, 0.140, 0, Math.PI/2);
    gpCyl(g, bright, 0.014, 0.014, 0.018, 10, 0.062, 0.026, 0.140, 0, Math.PI/2);
  });
  g._parts.main.userData.chargingHandle=true;
  gpPart(g,'magazine',()=>{
    gpBox(g,blued,.030,.075,.058,0,-.062,.125);
    gpBox(g,inner,.033,.007,.062,0,-.100,.125);
  },{x:0,y:-.025,z:.125});
  g._anchorOverride={mag:{x:0,y:-.062,z:.125},breech:{x:.04,y:.026,z:.14}};
  // Barrel, fluting, and the side-baffle brake.
  gpCyl(g, blued, 0.0165, 0.0165, 0.290, 16, 0, 0.006, -0.320);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    gpBox(g, inner, 0.007, 0.007, 0.240, Math.cos(a) * 0.016, 0.006 + Math.sin(a) * 0.016, -0.320, 0, 0, a);
  }
  gpBox(g, steel, 0.044, 0.036, 0.110, 0, 0.006, -0.500);           // brake body
  for (let i = 0; i < 3; i++) [-1, 1].forEach(sd => gpBox(g, inner, 0.008, 0.028, 0.014, sd * 0.021, 0.006, -0.470 - i * 0.028));
  [-1, 1].forEach(sd => gpBox(g, steel, 0.030, 0.030, 0.036, sd * 0.030, 0.006, -0.540, 0, sd * 0.36));
  gpCyl(g, inner, 0.0105, 0.0105, 0.014, 12, 0, 0.006, -0.558);
  // Optic: 34 mm tube, big objective, turrets, on tall rings.
  gpBox(g, blued, 0.026, 0.008, 0.290, 0, 0.044, -0.060);
  for (let i = 0; i < 13; i++) gpBox(g, inner, 0.028, 0.005, 0.006, 0, 0.048, -0.192 + i * 0.023);
  [-0.140, -0.010].forEach(z => gpBox(g, steel, 0.030, 0.028, 0.018, 0, 0.064, z));
  gpCyl(g, blued, 0.017, 0.017, 0.230, 14, 0, 0.082, -0.070);
  gpCyl(g, blued, 0.027, 0.027, 0.050, 16, 0, 0.082, -0.198);       // objective bell
  gpCyl(g, inner, 0.023, 0.023, 0.008, 16, 0, 0.082, -0.220);
  gpCyl(g, blued, 0.023, 0.023, 0.036, 14, 0, 0.082, 0.038);        // ocular
  gpCyl(g, steel, 0.011, 0.011, 0.022, 12, 0, 0.098, -0.100, 0, 0); // elevation turret
  gpCyl(g, steel, 0.011, 0.011, 0.022, 12, 0.022, 0.082, -0.100, 0, Math.PI/2); // windage
  // Grip, trigger, bipod, monopod.
  gpPlate(g, grip, [[0.030,-0.032],[0.058,-0.046],[0.062,-0.122],[0.032,-0.136],[0.010,-0.074],[0.008,-0.038]], 0.036, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0036, 6, 12, Math.PI * 1.05), poly);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.046, -0.004); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.036, -0.004, 0.2);
  gpBox(g, steel, 0.030, 0.026, 0.026, 0, -0.030, -0.240);          // bipod mount
  [-1, 1].forEach(sd => gpBox(g, steel, 0.007, 0.007, 0.130, sd * 0.020, -0.050, -0.290, 0.24));
  gpBox(g, poly, 0.042, 0.048, 0.014, 0, 0.012, 0.204, 0.08);       // butt pad
  gpBox(g, poly, 0.030, 0.018, 0.070, 0, 0.044, 0.164);             // cheek riser
  gpBox(g, steel, 0.012, 0.036, 0.012, 0, -0.032, 0.184, 0.30);     // monopod
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.006, -0.576); g.add(flash);
  g._flash = flash; g._kickZ = 0.036; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildAirRifle() {
  // 🔫 PCP air rifle: a carbon-wrapped air cylinder slung under the barrel, a
  // brass pressure gauge on the block, the fill port with its dust cap, a
  // side-lever cocking arm and a walnut thumbhole stock. No muzzle flash — it
  // is compressed air, so the "flash" is a pale puff.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const wood = GUN_MATS.wood(), inner = GUN_MATS.inner(), poly = GUN_MATS.polymer();
  const brass  = new THREE.MeshPhongMaterial({ color: 0x9a7a34, shininess: 130, specular: 0xe0c98a });
  const carbon = new THREE.MeshPhongMaterial({ color: 0x2a2d33, shininess: 96, specular: 0x8a929c });
  gpBox(g, blued, 0.030, 0.044, 0.170, 0, 0.020, 0.030);            // action block
  gpBox(g, inner, 0.031, 0.006, 0.150, 0, 0.040, 0.030);
  gpBox(g, inner, 0.005, 0.020, 0.050, 0.016, 0.024, 0.010);        // loading port
  gpBox(g, bright, 0.010, 0.016, 0.060, -0.018, 0.024, 0.040, 0, 0, 0.10); // side lever
  gpCyl(g, bright, 0.0090, 0.0090, 0.014, 10, -0.026, 0.024, 0.070, 0, Math.PI/2);
  // Carbon air cylinder under the barrel, gauge and fill port at the front.
  gpCyl(g, carbon, 0.024, 0.024, 0.230, 16, 0, -0.014, -0.140);
  for (let i = 0; i < 6; i++) gpCyl(g, inner, 0.0245, 0.0245, 0.005, 16, 0, -0.014, -0.060 - i * 0.036);
  gpCyl(g, steel, 0.020, 0.020, 0.030, 14, 0, -0.014, -0.268);
  gpCyl(g, brass, 0.014, 0.014, 0.014, 14, 0, -0.014, -0.288);      // fill port
  gpCyl(g, inner, 0.0090, 0.0090, 0.008, 12, 0, -0.014, -0.296);
  gpCyl(g, brass, 0.015, 0.015, 0.012, 14, 0, 0.002, -0.038, 0, Math.PI/2); // gauge body
  gpCyl(g, bright, 0.013, 0.013, 0.004, 14, 0.008, 0.002, -0.038, 0, Math.PI/2); // gauge face
  gpBox(g, inner, 0.003, 0.010, 0.003, 0.011, 0.006, -0.038, 0, 0, 0.6);   // needle
  // Barrel with a shroud and moderator.
  gpCyl(g, blued, 0.0085, 0.0085, 0.270, 14, 0, 0.020, -0.190);
  gpCyl(g, steel, 0.0165, 0.0165, 0.100, 16, 0, 0.020, -0.170);     // shroud
  gpCyl(g, steel, 0.0185, 0.0185, 0.080, 16, 0, 0.020, -0.290);     // moderator
  for (let i = 0; i < 4; i++) gpCyl(g, inner, 0.0188, 0.0188, 0.006, 16, 0, 0.020, -0.262 - i * 0.020);
  gpCyl(g, inner, 0.0060, 0.0060, 0.012, 12, 0, 0.020, -0.328);
  // Walnut thumbhole stock.
  gpPlate(g, wood, [[-0.052,0.006],[-0.036,0.026],[-0.140,0.022],[-0.152,0.000],[-0.136,-0.026],[-0.050,-0.026]], 0.040, 0);
  gpPlate(g, wood, [
    [0.100,-0.010],[0.126,0.014],[0.244,0.020],[0.276,-0.006],[0.270,-0.062],
    [0.190,-0.070],[0.150,-0.110],[0.108,-0.104],[0.096,-0.060],
  ], 0.040, 0);
  gpBox(g, inner, 0.041, 0.040, 0.044, 0, -0.056, 0.186);           // thumbhole void
  gpBox(g, poly, 0.042, 0.052, 0.012, 0, -0.016, 0.280, 0.10);      // recoil pad
  gpBox(g, wood, 0.038, 0.020, 0.070, 0, 0.030, 0.216);             // cheek comb
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0034, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.020, 0.058); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.010, 0.058, 0.2);
  // Peep sight and hooded front.
  gpBox(g, steel, 0.020, 0.024, 0.016, 0, 0.052, 0.100);
  gpCyl(g, inner, 0.0035, 0.0035, 0.008, 10, 0, 0.058, 0.100);
  gpCyl(g, steel, 0.012, 0.012, 0.024, 12, 0, 0.044, -0.248);       // front hood
  gpBox(g, bright, 0.003, 0.010, 0.003, 0, 0.044, -0.248);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xdfeaff }));
  flash.visible = false; flash.position.set(0, 0.020, -0.342); g.add(flash);
  g._flash = flash; g._kickZ = 0.006; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildTwinAR() {
  // 🔫 Twin barrel AR: one receiver, two of everything above it. Paired
  // uppers with their own gas tubes and charging handles, a shared quad rail,
  // twin magazines side by side, and a single fire control group.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpBox(g, poly, 0.086, 0.044, 0.170, 0, 0.016, 0.040);             // wide lower
  gpBox(g, inner, 0.087, 0.006, 0.150, 0, 0.036, 0.040);
  [-1, 1].forEach(sd => {
    const x = sd * 0.026;
    gpBox(g, poly, 0.036, 0.038, 0.160, x, 0.044, 0.030);           // upper
    gpBox(g, inner, 0.005, 0.020, 0.048, x + sd * 0.019, 0.046, 0.006);
    gpBox(g, bright, 0.012, 0.012, 0.024, x, 0.062, 0.098);         // charging handle
    gpCyl(g, steel, 0.0090, 0.0090, 0.170, 12, x, 0.068, -0.100);   // gas tube
    gpBox(g, steel, 0.020, 0.024, 0.022, x, 0.068, -0.020);         // gas block
    gpCyl(g, blued, 0.0092, 0.0092, 0.240, 14, x, 0.044, -0.170);   // barrel
    gpCyl(g, steel, 0.0140, 0.0140, 0.032, 14, x, 0.044, -0.300);   // flash hider
    for (let i = 0; i < 3; i++) gpBox(g, inner, 0.030, 0.005, 0.008, x, 0.058, -0.292 - i * 0.010);
    gpCyl(g, inner, 0.0060, 0.0060, 0.012, 12, x, 0.044, -0.314);
    // Twin magazines, one under each upper.
    gpBox(g, steel, 0.030, 0.024, 0.050, x, -0.014, -0.010);
    for (let i = 0; i < 4; i++) gpBox(g, blued, 0.026, 0.028, 0.046, x, -0.040 - i * 0.026, -0.010 + i * 0.005, -0.06 * i - 0.03);
    gpBox(g, poly, 0.028, 0.010, 0.048, x, -0.144, 0.014, -0.20);
  });
  // Shared quad rail bridging both barrels.
  gpBox(g, poly, 0.086, 0.030, 0.170, 0, 0.044, -0.096);
  for (let i = 0; i < 5; i++) {
    const z = -0.030 - i * 0.032;
    [-1, 1].forEach(sd => gpBox(g, inner, 0.006, 0.014, 0.020, sd * 0.042, 0.044, z));
    gpBox(g, inner, 0.070, 0.006, 0.020, 0, 0.030, z);
  }
  gpBox(g, blued, 0.024, 0.008, 0.300, 0, 0.066, -0.040);           // centre rail
  for (let i = 0; i < 13; i++) gpBox(g, inner, 0.026, 0.005, 0.006, 0, 0.070, -0.176 + i * 0.023);
  gpBox(g, steel, 0.022, 0.020, 0.016, 0, 0.080, 0.086);            // rear sight
  gpCyl(g, inner, 0.0035, 0.0035, 0.008, 10, 0, 0.084, 0.086);
  gpBox(g, steel, 0.018, 0.024, 0.012, 0, 0.082, -0.176);           // front post
  // One grip, one trigger, one stock.
  gpPlate(g, grip, [[0.070,-0.008],[0.098,-0.022],[0.102,-0.094],[0.072,-0.108],[0.050,-0.048],[0.048,-0.014]], 0.036, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), poly);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.020, 0.040); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.010, 0.040, 0.2);
  gpCyl(g, steel, 0.014, 0.014, 0.110, 12, 0, 0.020, 0.174);
  gpBox(g, poly, 0.048, 0.048, 0.090, 0, 0.016, 0.208);
  gpBox(g, inner, 0.050, 0.050, 0.012, 0, 0.016, 0.256, 0.08);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.044, -0.330); g.add(flash);
  const flash2 = makeMuzzleFlash(); flash2.position.set(-0.026, 0.044, -0.330); g.add(flash2);
  flash.position.x = 0.026;
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildHarpoonGun() {
  // 🔱 Harpoon gun: a pneumatic speargun. Fat air reservoir for a body, a real
  // barbed harpoon lying in its track with the line tied to it, a spool of
  // that line under the barrel, and a muzzle loading ring.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const grip = GUN_MATS.grip();
  const body = new THREE.MeshPhongMaterial({ color: 0x2f4a52, shininess: 90, specular: 0x9dbcc6 });
  const line = new THREE.MeshPhongMaterial({ color: 0xd8c86a, shininess: 50, specular: 0xf2e8a8 });
  gpCyl(g, body, 0.024, 0.024, 0.360, 16, 0, 0.014, -0.100);        // air reservoir
  for (let i = 0; i < 5; i++) gpCyl(g, inner, 0.0245, 0.0245, 0.006, 16, 0, 0.014, -0.230 + i * 0.062);
  gpCyl(g, steel, 0.028, 0.028, 0.020, 16, 0, 0.014, -0.286);       // muzzle ring
  gpCyl(g, inner, 0.021, 0.021, 0.010, 16, 0, 0.014, -0.292);
  gpBox(g, body, 0.034, 0.044, 0.100, 0, 0.010, 0.100);             // receiver
  gpBox(g, inner, 0.035, 0.006, 0.086, 0, 0.034, 0.100);
  gpCyl(g, bright, 0.012, 0.012, 0.024, 12, 0, 0.014, 0.156);       // pump valve
  gpCyl(g, bright, 0.016, 0.016, 0.010, 14, 0.024, 0.014, 0.120, 0, Math.PI/2); // pressure gauge
  gpBox(g, inner, 0.003, 0.010, 0.003, 0.028, 0.018, 0.120, 0, 0, 0.5);
  // Harpoon lying in an open track on top.
  gpBox(g, steel, 0.016, 0.010, 0.400, 0, 0.036, -0.100);
  gpBox(g, inner, 0.008, 0.006, 0.380, 0, 0.040, -0.100);
  gpPart(g,'ammo',()=>{
    gpCyl(g, bright, 0.0060, 0.0060, 0.480, 8, 0, 0.044, -0.130);
    gpCyl(g, bright, 0.0090, 0.0090, 0.050, 8, 0, 0.044, -0.348);
    gpCyl(g, bright, 0.0090, 0.0004, 0.048, 8, 0, 0.044, -0.396);
    [-1, 1].forEach(sd => gpBox(g, bright, 0.003, 0.020, 0.038, sd * 0.008, 0.044, -0.336, 0, 0, sd * 0.5));
    gpCyl(g, inner, 0.0075, 0.0075, 0.014, 8, 0, 0.044, 0.096);
  });
  // Line: tied to the harpoon, run back and down onto a spool.
  gpCyl(g, line, 0.0026, 0.0026, 0.230, 6, 0.008, 0.030, -0.190, 0.12, 0);
  gpCyl(g, line, 0.0026, 0.0026, 0.120, 6, 0.008, -0.006, -0.020, 0.9, 0);
  const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.022, 16), line);
  spool.rotation.z = Math.PI / 2; spool.position.set(0, -0.026, 0.014); g.add(spool);
  [-1, 1].forEach(sd => gpCyl(g, steel, 0.034, 0.034, 0.005, 16, sd * 0.013, -0.026, 0.014, 0, Math.PI/2));
  for (let i = 0; i < 5; i++) gpCyl(g, inner, 0.0305, 0.0305, 0.003, 16, 0, -0.026, 0.014, 0, Math.PI/2);
  gpBox(g, steel, 0.022, 0.030, 0.026, 0, -0.006, 0.014);           // spool bracket
  // Grip, trigger, safety.
  gpPlate(g, grip, [[0.128,-0.012],[0.156,-0.026],[0.160,-0.100],[0.130,-0.114],[0.108,-0.052],[0.106,-0.016]], 0.036, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), body);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.024, 0.096); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.014, 0.096, 0.2);
  gpBox(g, bright, 0.008, 0.008, 0.014, 0.019, 0.000, 0.124);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xcfe8ff }));
  flash.visible = false; flash.position.set(0, 0.020, -0.306); g.add(flash);
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildDartGun() {
  // 💉 Tranquilliser pistol: a CO2 cartridge screwed under the barrel, a
  // break-open breech with a loaded dart visible in it, and a second dart in a
  // clip on the frame. The dart has a real barrel, plunger and coloured tuft.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const grip = GUN_MATS.grip();
  const shell = new THREE.MeshPhongMaterial({ color: 0x2f4636, shininess: 72, specular: 0x8aa694 });
  const glass = new THREE.MeshPhongMaterial({ color: 0xbfe0c8, shininess: 140, specular: 0xffffff,
                                              transparent: true, opacity: 0.58 });
  const tuft  = new THREE.MeshPhongMaterial({ color: 0xd83a5a, shininess: 40, specular: 0xf0a0b4 });
  gpBox(g, shell, 0.030, 0.046, 0.100, 0, 0.018, 0.028);            // receiver
  gpBox(g, inner, 0.031, 0.006, 0.084, 0, 0.040, 0.028);
  gpBox(g, bright, 0.010, 0.014, 0.020, -0.017, 0.032, 0.048, 0, 0.30); // break latch
  gpCyl(g, bright, 0.0055, 0.0055, 0.034, 8, 0, 0.000, -0.016, 0, Math.PI/2); // hinge pin
  // Barrel, open at the breech so the loaded dart shows.
  gpCyl(g, shell, 0.0165, 0.0165, 0.190, 14, 0, 0.024, -0.096);
  gpCyl(g, inner, 0.0110, 0.0110, 0.180, 12, 0, 0.024, -0.096);
  gpCyl(g, bright, 0.0185, 0.0185, 0.012, 14, 0, 0.024, -0.186);
  gpBox(g, inner, 0.020, 0.010, 0.036, 0, 0.040, -0.020);           // breech cut
  // The loaded dart, seen through the breech cut.
  gpCyl(g, glass, 0.0075, 0.0075, 0.040, 10, 0, 0.024, -0.030);
  gpCyl(g, bright, 0.0026, 0.0026, 0.026, 6, 0, 0.024, -0.062);     // needle
  gpCyl(g, tuft, 0.0072, 0.0072, 0.012, 8, 0, 0.024, -0.004);
  // CO2 cartridge under the barrel.
  gpCyl(g, bright, 0.0140, 0.0140, 0.080, 14, 0, -0.008, -0.070);
  gpCyl(g, bright, 0.0140, 0.0070, 0.020, 14, 0, -0.008, -0.120);
  gpCyl(g, steel, 0.0165, 0.0165, 0.018, 14, 0, -0.008, -0.024);    // piercing collar
  gpCyl(g, inner, 0.0090, 0.0090, 0.012, 12, 0, -0.008, -0.014);
  gpBox(g, shell, 0.018, 0.016, 0.026, 0, -0.008, 0.006);
  // Spare dart clipped to the frame.
  gpCyl(g, glass, 0.0075, 0.0075, 0.040, 10, 0.021, 0.006, 0.034);
  gpCyl(g, bright, 0.0026, 0.0026, 0.026, 6, 0.021, 0.006, 0.002);
  gpCyl(g, tuft, 0.0072, 0.0072, 0.012, 8, 0.021, 0.006, 0.060);
  gpBox(g, steel, 0.006, 0.014, 0.010, 0.019, 0.006, 0.034);        // clip
  // Grip, trigger, sights.
  gpPlate(g, grip, [[0.038,-0.010],[0.066,-0.024],[0.070,-0.096],[0.040,-0.108],[0.018,-0.050],[0.016,-0.014]], 0.034, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.036, 0.004, 0.024, 0, -0.026 - i * 0.018, 0.040 + i * 0.005, 0.28);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0034, 6, 12, Math.PI * 1.05), shell);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.018, 0.022); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.010, 0.022, 0.2);
  gpBox(g, inner, 0.016, 0.008, 0.010, 0, 0.044, 0.058);
  gpBox(g, bright, 0.004, 0.010, 0.005, 0, 0.042, -0.180);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xd8f0e0 }));
  flash.visible = false; flash.position.set(0, 0.024, -0.198); g.add(flash);
  g._flash = flash; g._kickZ = 0.006; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildGravityLauncher() {
  // 🌀 Gravity launcher: a singularity held in a gimbal. Three gyro rings on
  // real pivot pins, a dark sphere at the centre with an accretion disc round
  // it, and four field emitters aimed inward to keep it there.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const grip = GUN_MATS.grip();
  const shell = new THREE.MeshPhongMaterial({ color: 0x333c4a, shininess: 108, specular: 0xaab8ca });
  const violet= new THREE.MeshBasicMaterial({ color: 0xa46cff });
  const voidM = new THREE.MeshPhongMaterial({ color: 0x120e1c, shininess: 180, specular: 0x8a6cd0 });
  gpBox(g, shell, 0.042, 0.052, 0.170, 0, 0.012, 0.070);
  gpBox(g, inner, 0.043, 0.006, 0.150, 0, 0.036, 0.070);
  gpBox(g, shell, 0.036, 0.038, 0.090, 0, 0.012, -0.030);           // gimbal neck
  // Three gyro rings, each on its own axis, each with pivot pins.
  const rings = [[0, 0, 0], [Math.PI / 2, 0, 0], [0, 0, Math.PI / 2]];
  rings.forEach((rot, i) => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.048 - i * 0.008, 0.0042, 6, 22), bright);
    r.rotation.set(rot[0], rot[1], rot[2]); r.position.set(0, 0.012, -0.126); g.add(r);
    for (let p = 0; p < 2; p++) {
      const a = p * Math.PI;
      gpCyl(g, steel, 0.0052, 0.0052, 0.014, 8,
            Math.cos(a) * (0.048 - i * 0.008) * (i === 2 ? 0 : 1),
            0.012 + Math.sin(a) * (0.048 - i * 0.008) * (i === 1 ? 0 : 1),
            -0.126, 0, i === 0 ? Math.PI / 2 : 0);
    }
  });
  // The singularity and its accretion disc.
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 12), voidM);
  core.position.set(0, 0.012, -0.126); g.add(core);
  const disc = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0055, 5, 20), violet);
  disc.rotation.set(1.25, 0.3, 0); disc.position.set(0, 0.012, -0.126); g.add(disc);
  // Four inward-aimed field emitters on struts.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const ex = Math.cos(a) * 0.062, ey = 0.012 + Math.sin(a) * 0.062;
    gpBox(g, shell, 0.014, 0.014, 0.080, ex * 0.6, 0.012 + (ey - 0.012) * 0.6, -0.086, 0, 0, a);
    gpCyl(g, steel, 0.011, 0.011, 0.028, 12, ex, ey, -0.126);
    gpCyl(g, violet, 0.0075, 0.0075, 0.006, 12, ex, ey, -0.140);
  }
  gpCyl(g, steel, 0.034, 0.034, 0.016, 16, 0, 0.012, -0.078);       // gimbal collar
  // Grip, trigger, power pack, stock.
  gpBox(g, shell, 0.030, 0.070, 0.048, 0, -0.048, 0.014);
  for (let i = 0; i < 3; i++) gpBox(g, violet, 0.032, 0.006, 0.016, 0, -0.030 - i * 0.020, 0.014);
  gpPlate(g, grip, [[0.088,-0.024],[0.116,-0.038],[0.120,-0.110],[0.090,-0.124],[0.068,-0.064],[0.066,-0.030]], 0.034, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), shell);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.036, 0.056); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.026, 0.056, 0.2);
  gpBox(g, shell, 0.038, 0.046, 0.086, 0, 0.010, 0.186);
  gpBox(g, inner, 0.040, 0.048, 0.012, 0, 0.010, 0.234, 0.08);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xc0a0ff }));
  flash.visible = false; flash.position.set(0, 0.012, -0.172); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildPotatoCannon() {
  // 🥔 Spud gun: white PVC pipe, a fatter combustion chamber threaded on
  // behind it with a screw cap, a BBQ igniter with its wire taped along the
  // barrel, duct tape at the joints, and a potato jammed in the muzzle.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const pvc   = new THREE.MeshPhongMaterial({ color: 0xd8d5cc, shininess: 78, specular: 0xf4f2ec });
  const grey  = new THREE.MeshPhongMaterial({ color: 0x8e8b84, shininess: 60, specular: 0xc8c5bc });
  const tape  = new THREE.MeshPhongMaterial({ color: 0x9a9ea2, shininess: 30, specular: 0xc6cacd });
  const spud  = new THREE.MeshPhongMaterial({ color: 0xa98a56, shininess: 22, specular: 0xc4a878 });
  const red   = new THREE.MeshPhongMaterial({ color: 0xc03a2a, shininess: 90, specular: 0xe8a094 });
  // Barrel pipe with a coupler, then the fatter chamber.
  gpCyl(g, pvc, 0.021, 0.021, 0.320, 16, 0, 0.014, -0.150);
  gpCyl(g, grey, 0.026, 0.026, 0.034, 16, 0, 0.014, 0.014);         // threaded coupler
  for (let i = 0; i < 4; i++) gpCyl(g, inner, 0.0265, 0.0265, 0.004, 16, 0, 0.014, 0.002 + i * 0.008);
  gpCyl(g, pvc, 0.038, 0.038, 0.160, 16, 0, 0.014, 0.112);          // combustion chamber
  gpCyl(g, grey, 0.042, 0.042, 0.026, 16, 0, 0.014, 0.204);         // screw cap
  for (let i = 0; i < 8; i++) gpBox(g, inner, 0.008, 0.008, 0.026, Math.cos(i / 8 * Math.PI * 2) * 0.041, 0.014 + Math.sin(i / 8 * Math.PI * 2) * 0.041, 0.204);
  gpCyl(g, grey, 0.026, 0.026, 0.014, 16, 0, 0.014, 0.036);         // reducer
  // Duct tape at both joints and a wrap in the middle.
  [0.030, 0.196, -0.120].forEach(z => gpCyl(g, tape, 0.0435, 0.0435, 0.022, 16, 0, 0.014, z));
  gpCyl(g, tape, 0.0225, 0.0225, 0.026, 16, 0, 0.014, -0.120);
  // BBQ igniter with its wire taped down the barrel.
  gpBox(g, red, 0.020, 0.026, 0.030, 0, -0.030, 0.096);
  gpCyl(g, bright, 0.0065, 0.0065, 0.020, 10, 0, -0.048, 0.096, 0, Math.PI/2);
  gpCyl(g, inner, 0.0030, 0.0030, 0.090, 6, 0, -0.020, 0.056, 0.5, 0);
  gpCyl(g, bright, 0.0045, 0.0045, 0.014, 8, 0, 0.000, 0.112);      // spark gap into the chamber
  // Potato jammed in the muzzle, slightly proud and slightly lumpy.
  const p = new THREE.Mesh(new THREE.SphereGeometry(0.023, 10, 8), spud);
  p.scale.set(0.94, 0.90, 1.30); p.position.set(0, 0.014, -0.300); g.add(p);
  for (let i = 0; i < 3; i++) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 5), inner);
    e.position.set(0.010 - i * 0.010, 0.028 - i * 0.006, -0.306 + i * 0.012); g.add(e);
  }
  // A rough handle and a shoulder rest, hose-clamped on.
  gpBox(g, grey, 0.024, 0.056, 0.030, 0, -0.036, 0.024, -0.20);
  for (let i = 0; i < 3; i++) gpBox(g, tape, 0.026, 0.006, 0.028, 0, -0.024 - i * 0.014, 0.022 - i * 0.003, -0.20);
  gpBox(g, grey, 0.024, 0.040, 0.026, 0, -0.026, -0.086, -0.24);
  [-1, 1].forEach(sd => gpCyl(g, steel, 0.0225, 0.0225, 0.006, 16, 0, 0.014, -0.072 + (sd + 1) * 0.008)); // hose clamps
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xffcc66 }));
  flash.visible = false; flash.position.set(0, 0.014, -0.330); g.add(flash);
  g._flash = flash; g._kickZ = 0.026; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildMortarRifle() {
  // 💣 Mortar rifle: a rifle with a stubby mortar tube clamped over the barrel
  // at a fixed angle, a folding baseplate under the muzzle, an elevation
  // quadrant with a bubble level, and three bombs in a belt rack.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  const olive = new THREE.MeshPhongMaterial({ color: 0x4a5334, shininess: 40, specular: 0x76805a });
  const glass = new THREE.MeshPhongMaterial({ color: 0xa8d8c0, shininess: 160, specular: 0xffffff,
                                              transparent: true, opacity: 0.6 });
  gpBox(g, poly, 0.038, 0.050, 0.180, 0, 0.010, 0.050);
  gpBox(g, inner, 0.039, 0.006, 0.160, 0, 0.032, 0.050);
  gpBox(g, inner, 0.005, 0.022, 0.052, 0.020, 0.012, 0.024);
  gpCyl(g, blued, 0.0090, 0.0090, 0.180, 12, 0, 0.004, -0.130);     // rifle barrel
  gpCyl(g, steel, 0.0135, 0.0135, 0.024, 14, 0, 0.004, -0.226);
  gpCyl(g, inner, 0.0060, 0.0060, 0.012, 12, 0, 0.004, -0.234);
  // Mortar tube, clamped over the barrel at an angle.
  gpCyl(g, olive, 0.030, 0.030, 0.230, 16, 0, 0.074, -0.116, Math.PI/2 - 0.30, 0);
  gpCyl(g, steel, 0.034, 0.034, 0.016, 16, 0, 0.108, -0.220, Math.PI/2 - 0.30, 0);
  gpCyl(g, inner, 0.024, 0.024, 0.012, 16, 0, 0.112, -0.226, Math.PI/2 - 0.30, 0);
  for (let i = 0; i < 5; i++) gpCyl(g, inner, 0.0305, 0.0305, 0.005, 16, 0, 0.038 + i * 0.018, -0.056 - i * 0.056, Math.PI/2 - 0.30, 0);
  [-0.040, -0.180].forEach((z, i) => {
    gpBox(g, steel, 0.040, 0.034, 0.018, 0, 0.030 + i * 0.044, z);  // clamps
    [-1, 1].forEach(sd => gpCyl(g, bright, 0.0042, 0.0042, 0.044, 6, sd * 0.018, 0.030 + i * 0.044, z, 0, Math.PI/2));
  });
  // Folding baseplate under the muzzle.
  gpBox(g, olive, 0.056, 0.010, 0.056, 0, -0.030, -0.190, 0.32);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.056, 0.004, 0.008, 0, -0.026 + i * 0.002, -0.206 + i * 0.014, 0.32);
  gpBox(g, steel, 0.014, 0.030, 0.014, 0, -0.010, -0.176, 0.32);    // hinge
  // Elevation quadrant with a bubble level.
  gpBox(g, steel, 0.008, 0.056, 0.040, -0.022, 0.042, -0.030, 0, 0, -0.30);
  for (let i = 0; i < 6; i++) gpBox(g, inner, 0.010, 0.004, 0.010, -0.022, 0.024 + i * 0.010, -0.038 + i * 0.005);
  gpCyl(g, glass, 0.0060, 0.0060, 0.028, 10, -0.026, 0.072, -0.020, 0, Math.PI/2);
  gpCyl(g, bright, 0.0035, 0.0035, 0.006, 8, -0.026, 0.072, -0.020, 0, Math.PI/2);
  // Three bombs in a belt rack on the right.
  for (let i = 0; i < 3; i++) {
    const bz = 0.020 + i * 0.046;
    gpCyl(g, olive, 0.0135, 0.0135, 0.048, 12, 0.030, -0.032, bz, Math.PI/2, 0);
    gpCyl(g, olive, 0.0135, 0.0040, 0.020, 12, 0.030, -0.032, bz - 0.034, Math.PI/2, 0);
    for (let f = 0; f < 4; f++) gpBox(g, inner, 0.004, 0.016, 0.016, 0.030 + Math.cos(f / 4 * Math.PI * 2) * 0.011, -0.032 + Math.sin(f / 4 * Math.PI * 2) * 0.011, bz + 0.028);
  }
  gpBox(g, poly, 0.006, 0.038, 0.150, 0.026, -0.032, 0.066);        // rack plate
  // Grip, trigger, stock, bipod.
  gpPlate(g, grip, [[0.070,-0.024],[0.098,-0.038],[0.102,-0.110],[0.072,-0.124],[0.050,-0.064],[0.048,-0.030]], 0.034, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), poly);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.036, 0.038); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.026, 0.038, 0.2);
  gpBox(g, poly, 0.036, 0.044, 0.116, 0, 0.008, 0.183);                 // the stock block starts inside the body
  gpBox(g, inner, 0.038, 0.046, 0.012, 0, 0.008, 0.246, 0.08);
  [-1, 1].forEach(sd => gpBox(g, steel, 0.006, 0.006, 0.090, sd * 0.016, -0.036, -0.110, 0.30));
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.118, -0.242); g.add(flash);
  g._flash = flash; g._kickZ = 0.024; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildSwarmRifle() {
  // 🐝 Swarm rifle: fires drones, so it carries them. A honeycomb magazine
  // with six micro-drones nose-out in their cells, a launch rail with guide
  // ribs, a small radar dish for handing off targets, and a status ladder.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const grip = GUN_MATS.grip(), poly = GUN_MATS.polymer();
  const shell = new THREE.MeshPhongMaterial({ color: 0x3c4a44, shininess: 92, specular: 0xa2bab2 });
  const amber = new THREE.MeshBasicMaterial({ color: 0xffb43a });
  gpBox(g, shell, 0.042, 0.050, 0.180, 0, 0.012, 0.040);
  gpBox(g, inner, 0.043, 0.006, 0.160, 0, 0.036, 0.040);
  // Honeycomb magazine, six cells, each with a drone in it.
  gpBox(g, poly, 0.060, 0.062, 0.070, 0, -0.048, -0.010);
  const cells = [[-0.018, -0.030], [0.018, -0.030], [-0.036, -0.058], [0, -0.058], [0.036, -0.058], [0, -0.086]];
  cells.forEach(([cx, cy]) => {
    gpCyl(g, inner, 0.0155, 0.0155, 0.072, 6, cx, cy, -0.010);
    gpCyl(g, steel, 0.0105, 0.0105, 0.030, 8, cx, cy, -0.030);      // drone body
    gpCyl(g, amber, 0.0045, 0.0045, 0.005, 8, cx, cy, -0.046);      // its eye
    [-1, 1].forEach(sd => gpBox(g, bright, 0.014, 0.003, 0.010, cx + sd * 0.010, cy + 0.006, -0.030, 0, 0, sd * 0.4));
  });
  gpBox(g, poly, 0.062, 0.010, 0.068, 0, -0.086, -0.010);
  // Launch rail with guide ribs.
  gpBox(g, steel, 0.030, 0.024, 0.220, 0, 0.014, -0.148);
  gpBox(g, inner, 0.016, 0.010, 0.210, 0, 0.028, -0.148);
  for (let i = 0; i < 7; i++) [-1, 1].forEach(sd => gpBox(g, bright, 0.005, 0.016, 0.008, sd * 0.014, 0.014, -0.062 - i * 0.028));
  gpCyl(g, steel, 0.020, 0.020, 0.018, 14, 0, 0.014, -0.262);
  gpCyl(g, inner, 0.0130, 0.0130, 0.012, 12, 0, 0.014, -0.268);
  // Radar dish and status ladder.
  const dish = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2.4), steel);
  dish.rotation.x = -Math.PI / 2 - 0.25; dish.position.set(0, 0.056, -0.030); g.add(dish);
  gpCyl(g, bright, 0.0035, 0.0035, 0.020, 8, 0, 0.056, -0.042);
  gpCyl(g, steel, 0.008, 0.008, 0.026, 10, 0, 0.044, -0.024, 0.25, 0);
  for (let i = 0; i < 6; i++) gpBox(g, i < 4 ? amber : inner, 0.006, 0.008, 0.010, 0.022, 0.030, 0.000 + i * 0.016);
  // Grip, trigger, stock.
  gpPlate(g, grip, [[0.070,-0.024],[0.098,-0.038],[0.102,-0.110],[0.072,-0.124],[0.050,-0.064],[0.048,-0.030]], 0.034, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), shell);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.036, 0.038); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.026, 0.038, 0.2);
  gpBox(g, shell, 0.038, 0.046, 0.116, 0, 0.010, 0.173);                // the stock block starts inside the body (it used to begin a centimetre behind it, in the air)
  gpBox(g, inner, 0.040, 0.048, 0.012, 0, 0.010, 0.236, 0.08);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xffd07a }));
  flash.visible = false; flash.position.set(0, 0.014, -0.284); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildFoamCannon() {
  // 🫧 Foam cannon: a resin tank and a hardener tank feeding a static mixer,
  // with the two clear hoses running forward into a nozzle that is already
  // crusted with set foam. The mixer has visible helical elements.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const grip = GUN_MATS.grip();
  const shell = new THREE.MeshPhongMaterial({ color: 0x4a4e56, shininess: 90, specular: 0xb2bac4 });
  const resin = new THREE.MeshPhongMaterial({ color: 0xf0e08a, shininess: 130, specular: 0xffffff,
                                              transparent: true, opacity: 0.62 });
  const hard  = new THREE.MeshPhongMaterial({ color: 0x6ad0e0, shininess: 130, specular: 0xffffff,
                                              transparent: true, opacity: 0.62 });
  const cure  = new THREE.MeshPhongMaterial({ color: 0xf4f0e4, shininess: 16, specular: 0xb0aca0 });
  gpBox(g, shell, 0.042, 0.050, 0.150, 0, 0.010, 0.080);
  gpBox(g, inner, 0.043, 0.006, 0.130, 0, 0.034, 0.080);
  // Two tanks side by side, half full.
  [[-1, resin], [1, hard]].forEach(([sd, mat]) => {
    gpCyl(g, mat, 0.024, 0.024, 0.130, 14, sd * 0.030, 0.026, 0.070, 0.22, 0);
    gpCyl(g, steel, 0.026, 0.026, 0.014, 14, sd * 0.030, 0.058, 0.132, 0.22, 0);
    gpCyl(g, steel, 0.026, 0.026, 0.014, 14, sd * 0.030, -0.006, 0.010, 0.22, 0);
    gpBox(g, mat, 0.046, 0.028, 0.056, sd * 0.030, 0.006, 0.042, 0.22);   // fill level
    gpCyl(g, bright, 0.0075, 0.0075, 0.018, 10, sd * 0.030, -0.016, -0.010, 0.22, 0);
  });
  // Two clear hoses forward into the static mixer.
  [[-1, resin], [1, hard]].forEach(([sd, mat]) => {
    for (let i = 0; i < 4; i++)
      gpCyl(g, mat, 0.0060, 0.0060, 0.038, 8, sd * (0.030 - i * 0.007), -0.020 - i * 0.002, -0.032 - i * 0.034, 0.06, 0);
  });
  gpCyl(g, shell, 0.019, 0.019, 0.140, 14, 0, 0.010, -0.130);       // mixer tube
  for (let i = 0; i < 7; i++) gpBox(g, inner, 0.026, 0.004, 0.018, 0, 0.010, -0.080 - i * 0.018, 0, 0, i * 0.7);
  gpCyl(g, steel, 0.023, 0.023, 0.012, 14, 0, 0.010, -0.062);
  gpCyl(g, steel, 0.026, 0.032, 0.036, 16, 0, 0.010, -0.216);       // nozzle
  gpCyl(g, inner, 0.0180, 0.0180, 0.010, 16, 0, 0.010, -0.232);
  // Set foam crusted round the nozzle and dribbled down the tube.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.008 + (i % 3) * 0.004, 7, 6), cure);
    b.position.set(Math.cos(a) * 0.031, 0.010 + Math.sin(a) * 0.031, -0.214 + (i % 2) * 0.014); g.add(b);
  }
  for (let i = 0; i < 4; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.007, 7, 6), cure);
    d.scale.set(1, 1.5, 1); d.position.set(0, -0.010 - i * 0.004, -0.170 + i * 0.024); g.add(d);
  }
  // Grip, trigger, pressure dial, shoulder pad.
  gpPlate(g, grip, [[0.098,-0.020],[0.126,-0.034],[0.130,-0.106],[0.100,-0.120],[0.078,-0.060],[0.076,-0.026]], 0.034, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), shell);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.032, 0.066); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.022, 0.066, 0.2);
  gpCyl(g, bright, 0.014, 0.014, 0.010, 14, 0.023, 0.022, 0.106, 0, Math.PI/2);
  gpBox(g, inner, 0.003, 0.010, 0.003, 0.027, 0.026, 0.106, 0, 0, 0.4);
  gpBox(g, shell, 0.040, 0.046, 0.070, 0, 0.008, 0.176);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xfffaf0 }));
  flash.visible = false; flash.position.set(0, 0.010, -0.252); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildMK44() {
  // 🔫 MK-44 Bushmaster: a chain gun. The chain itself runs in an open race
  // along the right side of the receiver with a visible sprocket at each end,
  // a dual-feed selector on top, a long fluted barrel with a thermal sleeve,
  // and a proper trunnion cradle.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpBox(g, poly, 0.070, 0.076, 0.230, 0, 0.008, 0.070);             // receiver
  gpBox(g, inner, 0.071, 0.010, 0.210, 0, 0.048, 0.070);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.072, 0.030, 0.006, 0, 0.008, -0.010 + i * 0.038);
  // The chain, in an open race with a sprocket at each end.
  gpBox(g, steel, 0.010, 0.052, 0.200, 0.038, 0.008, 0.070);
  [-0.020, 0.160].forEach(z => {
    gpCyl(g, bright, 0.021, 0.021, 0.012, 12, 0.038, 0.008, z, 0, Math.PI/2);
    for (let t = 0; t < 8; t++) gpBox(g, inner, 0.014, 0.007, 0.007, 0.038, 0.008, z, 0, 0, t * 0.4);
  });
  for (let i = 0; i < 9; i++) [-1, 1].forEach(sd => gpBox(g, bright, 0.008, 0.008, 0.014, 0.038, 0.008 + sd * 0.020, -0.010 + i * 0.020));
  gpBox(g, inner, 0.012, 0.020, 0.190, 0.038, 0.008, 0.070);
  // Dual feed selector on top.
  gpBox(g, steel, 0.056, 0.026, 0.060, 0, 0.062, 0.040);
  [-1, 1].forEach(sd => {
    gpCyl(g, inner, 0.011, 0.011, 0.056, 10, sd * 0.018, 0.062, 0.040, 0, Math.PI/2);
    for (let i = 0; i < 3; i++) gpCyl(g, bright, 0.0060, 0.0060, 0.024, 8, sd * 0.018, 0.062, 0.016 + i * 0.020);
  });
  gpBox(g, bright, 0.012, 0.014, 0.020, 0, 0.078, 0.070, 0, 0.3);   // selector lever
  // Fluted barrel in a thermal sleeve.
  gpCyl(g, blued, 0.0165, 0.0165, 0.360, 16, 0, 0.008, -0.220);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    gpBox(g, inner, 0.007, 0.007, 0.300, Math.cos(a) * 0.016, 0.008 + Math.sin(a) * 0.016, -0.220, 0, 0, a);
  }
  gpCyl(g, steel, 0.026, 0.026, 0.130, 16, 0, 0.008, -0.110);       // thermal sleeve
  for (let i = 0; i < 5; i++) gpCyl(g, inner, 0.0265, 0.0265, 0.006, 16, 0, 0.008, -0.062 - i * 0.026);
  gpBox(g, steel, 0.044, 0.038, 0.070, 0, 0.008, -0.386);           // double-baffle brake
  [-1, 1].forEach(sd => gpBox(g, inner, 0.008, 0.030, 0.016, sd * 0.021, 0.008, -0.376));
  [-1, 1].forEach(sd => gpBox(g, inner, 0.008, 0.030, 0.016, sd * 0.021, 0.008, -0.402));
  gpCyl(g, inner, 0.0105, 0.0105, 0.014, 12, 0, 0.008, -0.418);
  // Trunnion cradle, grips, spade handles.
  gpCyl(g, steel, 0.048, 0.048, 0.024, 16, 0, 0.008, -0.048);
  gpBox(g, steel, 0.108, 0.014, 0.100, 0, -0.038, 0.020);
  [-1, 1].forEach(sd => gpBox(g, steel, 0.012, 0.036, 0.012, sd * 0.048, -0.020, 0.020));
  [-1, 1].forEach(sd => {
    gpBox(g, steel, 0.010, 0.010, 0.070, sd * 0.036, 0.010, 0.204);
    gpBox(g, grip, 0.016, 0.066, 0.020, sd * 0.036, -0.024, 0.232, 0.20);
  });
  gpBox(g, steel, 0.082, 0.012, 0.016, 0, 0.010, 0.236);
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.008, 0.228, 0.2);
  gpBox(g, blued, 0.024, 0.010, 0.200, 0, 0.078, 0.000);            // optic rail
  for (let i = 0; i < 9; i++) gpBox(g, inner, 0.026, 0.005, 0.006, 0, 0.084, -0.088 + i * 0.022);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.008, -0.440); g.add(flash);
  g._flash = flash; g._kickZ = 0.020; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildLaserPointer() {
  // 🔴 Laser pointer: a machined aluminium pen. Knurled barrel bands, a
  // pocket clip, a clicky tailcap switch, a lens bezel at the business end and
  // a battery band showing where it unscrews.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const alum  = new THREE.MeshPhongMaterial({ color: 0x8e96a0, shininess: 170, specular: 0xffffff });
  const anod  = new THREE.MeshPhongMaterial({ color: 0x2a2e34, shininess: 130, specular: 0x9aa4b0 });
  const beam  = new THREE.MeshBasicMaterial({ color: 0xff4438 });
  gpCyl(g, alum, 0.0125, 0.0125, 0.150, 16, 0, 0.010, -0.010);      // body
  gpCyl(g, anod, 0.0135, 0.0135, 0.026, 16, 0, 0.010, 0.026);       // knurl band
  for (let i = 0; i < 14; i++) gpBox(g, inner, 0.004, 0.004, 0.026, Math.cos(i / 14 * Math.PI * 2) * 0.0133, 0.010 + Math.sin(i / 14 * Math.PI * 2) * 0.0133, 0.026);
  gpCyl(g, anod, 0.0135, 0.0135, 0.026, 16, 0, 0.010, -0.046);
  for (let i = 0; i < 14; i++) gpBox(g, inner, 0.004, 0.004, 0.026, Math.cos(i / 14 * Math.PI * 2) * 0.0133, 0.010 + Math.sin(i / 14 * Math.PI * 2) * 0.0133, -0.046);
  gpCyl(g, inner, 0.0128, 0.0128, 0.005, 16, 0, 0.010, 0.000);      // battery seam
  // Lens bezel and emitter.
  gpCyl(g, anod, 0.0140, 0.0140, 0.016, 16, 0, 0.010, -0.092);
  gpCyl(g, inner, 0.0095, 0.0095, 0.006, 14, 0, 0.010, -0.100);
  gpCyl(g, beam, 0.0045, 0.0045, 0.004, 12, 0, 0.010, -0.103);
  // Tailcap switch with its boot.
  gpCyl(g, anod, 0.0140, 0.0140, 0.020, 16, 0, 0.010, 0.074);
  gpCyl(g, inner, 0.0088, 0.0088, 0.008, 12, 0, 0.010, 0.086);
  gpCyl(g, beam, 0.0052, 0.0052, 0.004, 10, 0, 0.010, 0.089);
  // Pocket clip, riveted on.
  gpBox(g, bright, 0.005, 0.006, 0.056, 0.013, 0.010, 0.036, 0, 0, 0.06);
  gpBox(g, bright, 0.005, 0.010, 0.008, 0.013, 0.006, 0.012);
  gpCyl(g, bright, 0.0125, 0.0125, 0.006, 16, 0, 0.010, 0.062);     // clip ring
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xff6a5a }));
  flash.visible = false; flash.position.set(0, 0.010, -0.112); g.add(flash);
  g._flash = flash; g._kickZ = 0.002; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildM4A1() {
  // 🔫 Burst Rifle -> M4A1. Flat-top upper with a full-length picatinny rail,
  // quad-rail RIS handguard, collapsible buttstock and a birdcage flash
  // hider — the silhouette that made the platform. Matte black throughout.
  const g = new THREE.Group();
  const poly = GUN_MATS.polymer(), steel = GUN_MATS.steel(), inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const mag = new THREE.MeshPhongMaterial({ color: 0x2a2d31, shininess: 50, specular: 0x60666e });
  gpBox(g, poly, 0.044, 0.058, 0.230, 0, 0.010, -0.020);                // upper+lower receiver
  gpBox(g, steel, 0.040, 0.008, 0.220, 0, 0.042, -0.020);               // top rail
  for (let i = 0; i < 8; i++) gpBox(g, inner, 0.042, 0.006, 0.008, 0, 0.048, -0.112 + i * 0.028);
  gpBox(g, poly, 0.030, 0.030, 0.030, 0.030, 0.016, -0.006, 0, 0, 0.4); // charging handle nub
  gpBox(g, inner, 0.036, 0.022, 0.060, 0.024, 0.012, -0.026);           // ejection port
  gpBox(g, bright, 0.030, 0.006, 0.020, 0, -0.070, -0.006);             // mag catch
  // Quad-rail handguard — ribs on all four faces.
  gpBox(g, poly, 0.052, 0.052, 0.220, 0, 0.010, -0.256);
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2])
    for (let i = 0; i < 6; i++) gpBox(g, inner, 0.054, 0.005, 0.007, 0, 0.010, -0.150 - i * 0.032, 0, ry);
  gpBox(g, poly, 0.020, 0.040, 0.026, 0.030, -0.030, -0.220, 0, 0, 0.3); // vertical foregrip
  // Straight PMAG.
  gpPart(g, 'magazine', () => {
    gpBox(g, mag, 0.030, 0.190, 0.048, 0, -0.140, -0.010, 0.02);
    gpBox(g, inner, 0.031, 0.006, 0.050, 0, -0.050, -0.010, 0.02);
  }, {x:0,y:-.045,z:-.010});
  // Pistol grip.
  gpPlate(g, poly, [
    [0.076,-0.012],[0.108,-0.058],[0.114,-0.146],[0.090,-0.164],[0.064,-0.084],[0.058,-0.016],
  ], 0.038, 0);
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.058, 0.010, 0.22);        // trigger
  // Collapsible buttstock — skeleton frame on a buffer tube.
  gpCyl(g, steel, 0.020, 0.020, 0.130, 12, 0, 0.010, 0.150);
  gpTriStock(g, steel, inner, { z0: 0.205, z1: 0.305, apexY: 0.010, topR: 0.042, botR: -0.030, r: 0.0042 });   // the triangle frame (it was a box frame)
  // Barrel + birdcage flash hider.
  gpCyl(g, steel, 0.0068, 0.0068, 0.190, 16, 0, 0.010, -0.400);
  gpCyl(g, steel, 0.0088, 0.0088, 0.044, 12, 0, 0.010, -0.508);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    gpBox(g, inner, 0.005, 0.005, 0.036, Math.cos(a) * 0.007, 0.010 + Math.sin(a) * 0.007, -0.508);
  }
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.534); g.add(flash);
  g._flash = flash; g._kickZ = 0.013; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

// ── the first shapes of guns that look different today ──
function buildGunslinger() {
  const g = new THREE.Group();
  const blued = GUN_MATS.blued();
  const steel = GUN_MATS.steel();
  const gripMat = GUN_MATS.wood();
  const bandMat = GUN_MATS.bright();
  const skinMat = new THREE.MeshLambertMaterial({ color: 0xc08a64 });
  const barrels = [];

  [-1, 1].forEach(side => {
    const palm = new THREE.Group();
    palm.position.set(side * 0.070, -0.078, -0.120);
    palm.rotation.set(0.12, side * -0.18, side * 0.12);
    g.add(palm);

    gpBox(palm, skinMat, 0.050, 0.038, 0.052, 0, -0.020, 0.034, side * 0.08);
    gpBox(palm, bandMat, 0.054, 0.009, 0.060, 0, 0.005, -0.018, side * 0.08);

    for (let i = 0; i < 5; i++) {
      const gun = new THREE.Group();
      const row = i - 2;
      gpBox(gun, blued, 0.016, 0.032, 0.050, 0, 0.012, 0.020);
      gpPart(gun, 'main', () => {
        gpCyl(gun, blued, 0.013, 0.013, 0.030, 6, 0, 0.010, -0.010);
        gpCyl(gun, steel, 0.003, 0.003, 0.032, 8, 0, 0.010, -0.011);
      }, { x: 0, y: 0.010, z: -0.010 });
      gpCyl(gun, blued, 0.0058, 0.0058, 0.102, 12, 0, 0.010, -0.074);
      gpBox(gun, blued, 0.011, 0.008, 0.094, 0, 0.022, -0.072);
      gpBox(gun, steel, 0.003, 0.010, 0.004, 0, 0.030, -0.124);
      gpBox(gun, gripMat, 0.022, 0.050, 0.020, 0, -0.040, 0.052, 0.25);
      gpBox(gun, bandMat, 0.003, 0.012, 0.004, 0, -0.006, 0.025, 0.1);
      gun.scale.setScalar(0.62);
      gun.position.set(side * (0.012 + Math.abs(row) * 0.006), 0.016 + row * 0.020, -0.030 - Math.abs(row) * 0.010);
      gun.rotation.set(-0.10 + row * 0.045, side * (0.12 + Math.abs(row) * 0.035), side * row * 0.070);
      palm.add(gun);
      if (gun._parts?.main) barrels.push(gun._parts.main);
      gpBox(palm, gripMat, 0.010, 0.050, 0.018, side * 0.010, -0.040 + row * 0.005, 0.050 + row * 0.004, side * 0.18);
    }
  });

  const flash = makeMuzzleFlash();
  flash.position.set(0, -0.045, -0.270);
  g.add(flash);
  g._flash = flash;
  g._parts = { main: barrels[0] };
  if (g._parts.main) g._parts.main._chambers = 6;
  g._kickZ = 0.034;
  g._greebled = true;
  g._handDetailed = true;
  g.position.set(0.1, -0.095, -0.215);
  return g;
}

// ── Flare Gun ─────────────────────────────────────────────────────────────
function buildFlare() {
  // 🔥 Modern pocket flare launcher: a stubby anodised aluminium tube with a
  // knurled screw cap, a coil lanyard, and a spring-loaded striker you pull
  // back on the side. Nothing like the brass Very pistol, on purpose.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const anod = new THREE.MeshPhongMaterial({ color: 0xa8471f, shininess: 96, specular: 0xdba079 });
  const grip = new THREE.MeshPhongMaterial({ color: 0x26282c, shininess: 24, specular: 0x45484d });
  gpCyl(g, anod, 0.021, 0.021, 0.120, 16, 0, 0.018, -0.030);        // body tube
  for (let i = 0; i < 5; i++) gpCyl(g, inner, 0.0215, 0.0215, 0.005, 16, 0, 0.018, -0.070 + i * 0.020);
  gpCyl(g, anod, 0.024, 0.024, 0.018, 20, 0, 0.018, -0.098);        // knurled cap
  for (let i = 0; i < 12; i++) gpBox(g, inner, 0.005, 0.006, 0.018, Math.cos(i / 12 * Math.PI * 2) * 0.023, 0.018 + Math.sin(i / 12 * Math.PI * 2) * 0.023, -0.098);
  gpCyl(g, inner, 0.0140, 0.0140, 0.012, 12, 0, 0.018, -0.108);     // bore
  gpCyl(g, anod, 0.023, 0.023, 0.016, 16, 0, 0.018, 0.038);         // end cap
  // Side striker in its slot.
  gpBox(g, inner, 0.006, 0.010, 0.070, 0.020, 0.018, -0.016);
  gpBox(g, bright, 0.010, 0.014, 0.016, 0.023, 0.018, 0.010);
  gpCyl(g, bright, 0.0040, 0.0040, 0.010, 8, 0.026, 0.018, 0.010, 0, Math.PI/2);
  // Grip sleeve and the coiled lanyard.
  gpBox(g, grip, 0.030, 0.030, 0.060, 0, 0.006, 0.006);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.032, 0.005, 0.036, 0, -0.002 - i * 0.007, 0.006);
  for (let i = 0; i < 5; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0026, 5, 10), grip);
    r.rotation.set(0, Math.PI/2, 0); r.position.set(0, -0.006 - i * 0.010, 0.046 + i * 0.004); g.add(r);
  }
  gpCyl(g, bright, 0.0050, 0.0050, 0.010, 8, 0, 0.002, 0.040, 0, Math.PI/2); // lanyard ring
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xff4400 }));
  flash.visible = false; flash.position.set(0, 0.018, -0.124); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

// ── Cycler (energy weapon) ─────────────────────────────────────────────────
function buildCycler() {
  // ⚡ Cycler: an energy sidearm, back to what it always was — navy shell, a
  // cyan barrel tube with a glowing core running its length, the under-slung
  // energy cell with its ring, and the two vent slits. Same silhouette as the
  // original; it just has a machine inside it now. The cell never empties
  // (mag 100, no reload, ammoRegen 3), so it is built as a recharger: an
  // exposed regen coil and a charge ladder that fills back up.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright(), inner = GUN_MATS.inner(), grip = GUN_MATS.grip();
  const navy  = new THREE.MeshPhongMaterial({ color: 0x1c3050, shininess: 122, specular: 0x9ab8dc });
  const cyan  = new THREE.MeshPhongMaterial({ color: 0x1fb8b8, shininess: 150, specular: 0xc0ffff });
  const glow  = new THREE.MeshBasicMaterial({ color: 0x00ffee });
  const cellM = new THREE.MeshPhongMaterial({ color: 0x2ad0d0, shininess: 160, specular: 0xffffff,
                                              transparent: true, opacity: 0.62 });
  // Sleek body, panelled rather than one slab.
  gpBox(g, navy, 0.036, 0.052, 0.240, 0, 0.000, 0.000);
  gpBox(g, inner, 0.037, 0.006, 0.220, 0, 0.024, 0.000);            // top seam
  gpBox(g, inner, 0.038, 0.024, 0.006, 0, 0.000, -0.070);           // panel split
  gpBox(g, inner, 0.005, 0.020, 0.050, 0.019, 0.006, 0.026);        // vent port
  gpBox(g, cyan, 0.030, 0.008, 0.140, 0, 0.030, -0.010);            // dorsal strake
  // Glowing barrel tube with the core running through it.
  gpCyl(g, cyan, 0.0090, 0.0090, 0.190, 12, 0, 0.013, -0.215);
  gpCyl(g, glow, 0.0050, 0.0050, 0.240, 10, 0, 0.013, -0.120);
  for (let i = 0; i < 4; i++) {
    gpCyl(g, bright, 0.0135, 0.0135, 0.010, 14, 0, 0.013, -0.150 - i * 0.044);
    for (let s = 0; s < 4; s++) gpBox(g, inner, 0.006, 0.006, 0.012, Math.cos(s / 4 * Math.PI * 2) * 0.013, 0.013 + Math.sin(s / 4 * Math.PI * 2) * 0.013, -0.150 - i * 0.044);
  }
  gpCyl(g, navy, 0.0155, 0.0155, 0.020, 14, 0, 0.013, -0.302);      // muzzle collar
  gpCyl(g, glow, 0.0075, 0.0075, 0.006, 12, 0, 0.013, -0.310);
  // Energy cell slung under the body, with its glow ring.
  gpCyl(g, cellM, 0.022, 0.022, 0.110, 14, 0, -0.052, 0.010);
  gpCyl(g, glow, 0.011, 0.011, 0.100, 10, 0, -0.052, 0.010);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0050, 6, 16), glow);
  ring.rotation.y = Math.PI / 2; ring.position.set(0, -0.052, 0.010); g.add(ring);
  [-0.044, 0.064].forEach(z => gpCyl(g, bright, 0.024, 0.024, 0.010, 14, 0, -0.052, z));
  gpBox(g, navy, 0.026, 0.030, 0.030, 0, -0.032, 0.010);            // cell mount
  // Regen coil wrapped round the cell's feed line — it recharges, so show it.
  for (let i = 0; i < 7; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.0080, 0.0022, 4, 10), bright);
    r.rotation.set(0, Math.PI / 2, 0); r.position.set(0.014, -0.030, -0.024 + i * 0.010); g.add(r);
  }
  gpCyl(g, cyan, 0.0050, 0.0050, 0.080, 8, 0.014, -0.030, -0.004);
  // Charge ladder up the flank, filling.
  for (let i = 0; i < 6; i++) gpBox(g, i < 4 ? glow : inner, 0.005, 0.007, 0.010, -0.019, 0.004, -0.036 + i * 0.017);
  // Vent slits, as before.
  [-0.050, 0.020].forEach(z => {
    gpBox(g, glow, 0.040, 0.006, 0.012, 0, 0.030, z);
    gpBox(g, inner, 0.042, 0.010, 0.018, 0, 0.030, z + 0.014);
  });
  // Grip, trigger, sight.
  gpPlate(g, grip, [[0.074,-0.026],[0.104,-0.038],[0.108,-0.100],[0.078,-0.114],[0.056,-0.058],[0.054,-0.030]], 0.030, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.032, 0.004, 0.024, 0, -0.046 - i * 0.016, 0.078 + i * 0.005, 0.15);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0034, 6, 12, Math.PI * 1.05), navy);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.038, 0.064); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.030, 0.064, 0.2);
  gpBox(g, navy, 0.020, 0.012, 0.016, 0, 0.034, 0.096);             // rear sight
  gpBox(g, glow, 0.005, 0.005, 0.004, 0, 0.038, 0.096);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 7), glow);
  flash.visible = false; flash.position.set(0, 0.013, -0.315); g.add(flash);
  g._flash = flash; g._kickZ = 0.004; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildBurstRifle() {
  // 🔫 Burst rifle, built as a G36: the translucent green polymer shell, the
  // carry handle with the optic tunnel moulded into it, skeletonised folding
  // stock, and the transparent magazine that lets you count what is left.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  const shell = new THREE.MeshPhongMaterial({ color: 0x3d4636, shininess: 58, specular: 0x7d8a6e });
  const clear = new THREE.MeshPhongMaterial({ color: 0x5d6a4e, shininess: 90, specular: 0xb0bda0,
                                              transparent: true, opacity: 0.66 });
  gpPlate(g, shell, [
    [-0.190,0.006],[-0.180,0.028],[-0.040,0.030],[-0.026,0.036],[0.104,0.038],
    [0.128,0.024],[0.128,-0.012],[0.096,-0.018],[0.084,-0.044],[0.020,-0.048],
    [0.004,-0.018],[-0.036,-0.016],[-0.046,-0.004],[-0.186,-0.004],
  ], 0.042, 0);
  gpBox(g, inner, 0.043, 0.006, 0.290, 0, 0.014, -0.030);           // shell seam
  gpBox(g, inner, 0.005, 0.020, 0.046, 0.021, 0.014, 0.006);        // ejection port
  // Carry handle with the sight tunnel through it — the G36's face.
  gpBox(g, shell, 0.038, 0.014, 0.170, 0, 0.058, -0.020);
  [-0.086, 0.050].forEach(z => gpBox(g, shell, 0.036, 0.024, 0.016, 0, 0.048, z));
  gpBox(g, inner, 0.018, 0.008, 0.130, 0, 0.052, -0.020);
  gpBox(g, bright, 0.004, 0.008, 0.004, 0, 0.050, -0.070);
  gpBox(g, blued, 0.020, 0.008, 0.090, 0, 0.068, -0.020);           // top rail
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.022, 0.005, 0.006, 0, 0.072, -0.052 + i * 0.022);
  // Vented handguard and barrel.
  for (let i = 0; i < 4; i++) {
    const z = -0.078 - i * 0.030;
    [-1, 1].forEach(sd => gpBox(g, inner, 0.005, 0.014, 0.020, sd * 0.020, 0.012, z));
  }
  gpCyl(g, blued, 0.0080, 0.0080, 0.110, 14, 0, 0.008, -0.232);
  gpCyl(g, steel, 0.0130, 0.0130, 0.030, 14, 0, 0.008, -0.276);     // flash hider
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.028, 0.005, 0.008, 0, 0.020, -0.268 - i * 0.010);
  gpCyl(g, inner, 0.0058, 0.0058, 0.012, 12, 0, 0.008, -0.290);
  // Transparent magazine with rounds showing through.
  gpBox(g, shell, 0.030, 0.022, 0.052, 0, -0.026, -0.010);          // magwell
  gpBox(g, clear, 0.026, 0.100, 0.048, 0, -0.086, -0.004, -0.06);
  for (let i = 0; i < 6; i++) gpCyl(g, bright, 0.0052, 0.0052, 0.024, 8, 0, -0.048 - i * 0.016, -0.008 + i * 0.001, 0, Math.PI/2);
  gpBox(g, shell, 0.030, 0.010, 0.050, 0, -0.140, 0.000, -0.06);
  // Grip, trigger, folding stock.
  gpPlate(g, grip, [[0.058,-0.026],[0.086,-0.040],[0.090,-0.112],[0.060,-0.126],[0.038,-0.066],[0.036,-0.032]], 0.034, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), shell);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.038, 0.026); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.028, 0.026, 0.2);
  gpBox(g, bright, 0.008, 0.008, 0.012, 0.020, -0.008, 0.058);      // selector
  gpBox(g, shell, 0.036, 0.010, 0.124, 0, 0.026, 0.180);            // stock spine (it starts inside the body now)
  gpBox(g, shell, 0.036, 0.010, 0.124, 0, -0.020, 0.180);           // stock lower
  gpBox(g, shell, 0.036, 0.052, 0.012, 0, 0.004, 0.242, 0.08);      // butt plate
  gpBox(g, inner, 0.026, 0.014, 0.030, 0, 0.004, 0.148);            // hinge
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.008, -0.302); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildCrossbow() {
  // 🏹 Compound crossbow: recurved limbs on a riser, cams and string, bolt sitting
  // in the flight groove, scope over the rail, cocking stirrup at the nose.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), inner = GUN_MATS.inner(), wood = GUN_MATS.wood();
  // Stock / tiller.
  gpPlate(g, poly, [
    [-0.250,0.004],[-0.240,0.020],[0.040,0.022],[0.070,0.014],[0.140,0.016],
    [0.176,-0.004],[0.170,-0.038],[0.096,-0.042],[0.062,-0.030],[0.030,-0.086],
    [-0.004,-0.088],[0.004,-0.030],[-0.238,-0.014],
  ], 0.034, 0);
  // Flight rail with the groove the bolt rides in.
  gpBox(g, blued, 0.026, 0.010, 0.330, 0, 0.026, -0.090);
  gpBox(g, inner, 0.008, 0.006, 0.330, 0, 0.030, -0.090);              // groove
  // Riser + recurved limbs, swept forward and out.
  gpBox(g, steel, 0.040, 0.026, 0.040, 0, 0.016, -0.232);
  [-1, 1].forEach(sd => {
    gpBox(g, poly, 0.110, 0.014, 0.020, sd * 0.070, 0.020, -0.238, 0, sd * 0.22, sd * 0.10);
    gpBox(g, poly, 0.070, 0.011, 0.016, sd * 0.148, 0.028, -0.216, 0, sd * 0.42, sd * 0.16);
    // Cams at the limb tips, with the string running back to the latch.
    gpCyl(g, bright, 0.0135, 0.0135, 0.008, 12, sd * 0.184, 0.032, -0.204, Math.PI/2, Math.PI/2);
    gpBox(g, inner, 0.190, 0.0035, 0.0035, sd * 0.092, 0.032, -0.130, 0, sd * -0.36, 0);
  });
  gpBox(g, inner, 0.010, 0.004, 0.004, 0, 0.032, -0.040);              // string centre serving
  // Bolt in the groove.
  gpCyl(g, wood, 0.0038, 0.0038, 0.180, 8, 0, 0.034, -0.126);
  gpCyl(g, bright, 0.0075, 0.0028, 0.026, 6, 0, 0.034, -0.226);        // broadhead
  [0, 1, 2].forEach(i => gpBox(g, inner, 0.0035, 0.012, 0.020, 0, 0.034, -0.042, (i * Math.PI * 2) / 3));
  // Compact archery optic, distinct from the sniper's long telescopic sight.
  gpOptic(g,0,.060,.010,.075,.012,.038);
  gpBox(g,bright,.025,.004,.018,0,.040,.010);
  gpBox(g,new THREE.MeshBasicMaterial({color:0xffbf62}),.001,.004,.025,.013,.059,.008);
  // Fire control, foregrip, stirrup.
  gpPlate(g, poly, [[0.036,-0.028],[0.058,-0.048],[0.060,-0.096],[0.036,-0.104],[0.020,-0.056],[0.018,-0.032]], 0.028, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0032, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.032, -0.004); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.024, -0.004, 0.2);       // trigger
  gpBox(g, poly, 0.024, 0.044, 0.030, 0, -0.026, -0.152);              // foregrip
  gpBox(g, steel, 0.046, 0.006, 0.006, 0, -0.012, -0.268);             // stirrup bar
  [-1, 1].forEach(sd => gpBox(g, steel, 0.006, 0.038, 0.006, sd * 0.020, 0.004, -0.266));
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.034, -0.250); g.add(flash);
  g._flash = flash; g._kickZ = 0.006; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildFlamethrower() {
  // 🔥 Flamethrower: two fuel bottles and a pressure sphere on a back frame,
  // an armoured hose looping forward to the wand, and a pilot flame burning at
  // the nozzle even when you are not firing. The wand is the gun.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const grip = GUN_MATS.grip();
  const bottle = new THREE.MeshPhongMaterial({ color: 0x7a4b22, shininess: 84, specular: 0xc39a68 });
  const hoseM  = new THREE.MeshPhongMaterial({ color: 0x24262a, shininess: 40, specular: 0x585c62 });
  // Wand: body tube, grip, trigger, and the burner head.
  gpCyl(g, steel, 0.021, 0.021, 0.300, 16, 0, 0.014, -0.070);
  for (let i = 0; i < 5; i++) gpCyl(g, inner, 0.0215, 0.0215, 0.006, 16, 0, 0.014, -0.150 + i * 0.038);
  gpCyl(g, steel, 0.028, 0.028, 0.050, 16, 0, 0.014, -0.244);       // burner head
  for (let i = 0; i < 6; i++) gpBox(g, inner, 0.008, 0.008, 0.048, Math.cos(i / 6 * Math.PI * 2) * 0.026, 0.014 + Math.sin(i / 6 * Math.PI * 2) * 0.026, -0.244);
  gpCyl(g, bright, 0.020, 0.020, 0.012, 16, 0, 0.014, -0.272);
  gpCyl(g, inner, 0.0145, 0.0145, 0.014, 12, 0, 0.014, -0.276);
  // Pilot flame — a small permanent tongue at the nozzle lip.
  const pilotMat = new THREE.MeshBasicMaterial({ color: 0xffa22a, transparent: true, opacity: 0.85 });
  const pilot = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.030, 7), pilotMat);
  pilot.rotation.x = -Math.PI / 2; pilot.position.set(0.020, 0.030, -0.286); g.add(pilot);
  gpCyl(g, bright, 0.0032, 0.0032, 0.100, 6, 0.020, 0.030, -0.230);  // pilot feed line
  // Ignition coil and the pressure gauge on the wand.
  gpCyl(g, bright, 0.014, 0.014, 0.010, 14, 0.020, 0.036, -0.052, 0, Math.PI/2);
  gpBox(g, inner, 0.003, 0.008, 0.003, 0.024, 0.038, -0.052, 0, 0, 0.7);
  for (let i = 0; i < 5; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.0135, 0.0022, 5, 10), bright);
    r.rotation.set(0, Math.PI/2, 0); r.position.set(0, 0.014, -0.180 + i * 0.011); g.add(r); }
  // Grips: rear pistol grip with trigger, forward handle.
  gpPlate(g, grip, [[0.040,-0.008],[0.070,-0.022],[0.074,-0.096],[0.044,-0.110],[0.020,-0.048],[0.018,-0.012]], 0.036, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.018, 0.022); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.008, 0.022, 0.2);
  gpBox(g, grip, 0.022, 0.052, 0.026, 0, -0.028, -0.120, -0.24);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.023, 0.005, 0.024, 0, -0.016 - i * 0.014, -0.116 - i * 0.004, -0.24);
  // Back frame with the bottles, and the armoured hose looping into the wand.
  gpBox(g, steel, 0.090, 0.012, 0.036, 0, -0.028, 0.152);
  [-0.030, 0.030].forEach(x => {
    gpCyl(g, bottle, 0.030, 0.030, 0.150, 16, x, 0.030, 0.168, 0.30, 0);
    gpCyl(g, bottle, 0.030, 0.022, 0.022, 16, x, 0.096, 0.190, 0.30, 0);
    gpCyl(g, bright, 0.010, 0.010, 0.024, 12, x, 0.114, 0.196, 0.30, 0);
    gpBox(g, inner, 0.062, 0.008, 0.040, x, 0.030, 0.168, 0.30);
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.030, 14, 12), steel);
  sphere.position.set(0, 0.020, 0.196); g.add(sphere);
  gpBox(g, inner, 0.062, 0.008, 0.030, 0, 0.020, 0.196);
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    gpCyl(g, hoseM, 0.0095, 0.0095, 0.052, 8,
          0.030 - t * 0.030, -0.012 - Math.sin(t * Math.PI) * 0.030, 0.128 - t * 0.140, 0.9 - t * 0.6, 0);
  }
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xff7722 }));
  flash.visible = false; flash.position.set(0, 0.014, -0.300); g.add(flash);
  g._flash = flash; g._kickZ = 0.004; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildRailgun() {
  // ⚡ Railgun: two copper rails running the length of an insulated barrel
  // block, a bank of four capacitors along the body with a charge bar between
  // them, heat fins over the breech and a heavy braided ground strap.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip();
  const copper = new THREE.MeshPhongMaterial({ color: 0xa9622c, shininess: 140, specular: 0xf0b077 });
  const glow   = new THREE.MeshBasicMaterial({ color: 0x59ccff });
  const insul  = new THREE.MeshPhongMaterial({ color: 0x33383f, shininess: 66, specular: 0x7d8590 });
  gpBox(g, poly, 0.044, 0.056, 0.190, 0, 0.014, 0.050);             // breech housing
  gpBox(g, inner, 0.045, 0.006, 0.170, 0, 0.040, 0.050);
  for (let i = 0; i < 6; i++) gpBox(g, steel, 0.052, 0.026, 0.006, 0, 0.044, -0.010 + i * 0.018); // heat fins
  // Insulated barrel block with two copper rails inside it.
  gpBox(g, insul, 0.040, 0.038, 0.330, 0, 0.014, -0.200);
  [-0.013, 0.013].forEach(x => {
    gpBox(g, copper, 0.008, 0.010, 0.340, x, 0.014, -0.200);
    for (let i = 0; i < 8; i++) gpCyl(g, bright, 0.0032, 0.0032, 0.008, 6, x, 0.031, -0.060 - i * 0.040);
  });
  gpBox(g, glow, 0.014, 0.004, 0.320, 0, 0.014, -0.200);            // arc gap
  gpBox(g, inner, 0.042, 0.008, 0.300, 0, 0.033, -0.200);           // top cover
  gpBox(g, steel, 0.046, 0.044, 0.020, 0, 0.014, -0.372);           // muzzle collar
  gpBox(g, inner, 0.018, 0.014, 0.014, 0, 0.014, -0.378);
  // Capacitor bank, two a side, with a charge bar between them.
  [-1, 1].forEach(sd => {
    for (let i = 0; i < 2; i++) {
      gpCyl(g, steel, 0.017, 0.017, 0.076, 14, sd * 0.030, -0.006, 0.014 + i * 0.086, 0, Math.PI/2);
      gpCyl(g, inner, 0.0175, 0.0175, 0.008, 14, sd * 0.052, -0.006, 0.014 + i * 0.086, 0, Math.PI/2);
      gpCyl(g, copper, 0.0060, 0.0060, 0.020, 8, sd * 0.030, 0.014, 0.014 + i * 0.086);
    }
  });
  gpBox(g, inner, 0.014, 0.010, 0.140, 0, -0.026, 0.050);
  for (let i = 0; i < 6; i++) gpBox(g, glow, 0.010, 0.006, 0.014, 0, -0.022, -0.002 + i * 0.022);
  // Braided ground strap looping under the barrel back to the breech.
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    gpCyl(g, copper, 0.0060, 0.0060, 0.062, 8, 0.024, -0.014 - Math.sin(t * Math.PI) * 0.026, -0.300 + t * 0.300, 0.2, 0);
  }
  // Grip, trigger, stock, optic.
  gpPlate(g, grip, [[0.076,-0.020],[0.104,-0.034],[0.108,-0.108],[0.078,-0.122],[0.056,-0.060],[0.054,-0.026]], 0.036, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), poly);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.032, 0.044); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.022, 0.044, 0.2);
  gpBox(g, poly, 0.040, 0.048, 0.100, 0, 0.012, 0.198);
  gpBox(g, inner, 0.042, 0.050, 0.012, 0, 0.012, 0.252, 0.08);
  gpBox(g, steel, 0.030, 0.026, 0.070, 0, 0.070, 0.040);            // optic
  gpBox(g, glow, 0.020, 0.014, 0.004, 0, 0.070, 0.074);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0x88ddff }));
  flash.visible = false; flash.position.set(0, 0.014, -0.398); g.add(flash);
  g._flash = flash; g._kickZ = 0.030; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildFreezeGun() {
  // ❄️ Freeze gun: a cryogenic dewar on top with a frosted sight glass, hard
  // lines running to a finned condenser, and a flared nozzle carrying real
  // rime — crusted ice built up on the coldest parts and nowhere else.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const grip = GUN_MATS.grip();
  const shell = new THREE.MeshPhongMaterial({ color: 0x35505e, shininess: 96, specular: 0xa8c8d6 });
  const cryo  = new THREE.MeshPhongMaterial({ color: 0x8fd8ea, shininess: 150, specular: 0xffffff,
                                              transparent: true, opacity: 0.60 });
  const rime  = new THREE.MeshPhongMaterial({ color: 0xdff0f6, shininess: 20, specular: 0x9fb8c2 });
  gpBox(g, shell, 0.040, 0.050, 0.170, 0, 0.012, 0.030);            // body
  gpBox(g, inner, 0.041, 0.006, 0.150, 0, 0.034, 0.030);
  // Dewar on top, with a sight glass showing the level.
  gpCyl(g, steel, 0.026, 0.026, 0.150, 16, 0, 0.058, 0.010);
  gpCyl(g, cryo, 0.020, 0.020, 0.120, 14, 0, 0.058, 0.010);
  gpCyl(g, steel, 0.030, 0.030, 0.014, 16, 0, 0.058, 0.076);
  gpCyl(g, bright, 0.011, 0.011, 0.020, 12, 0, 0.058, 0.092);       // relief valve
  gpBox(g, cryo, 0.010, 0.044, 0.010, 0.026, 0.058, -0.010);        // sight glass
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.012, 0.004, 0.012, 0.026, 0.042 + i * 0.012, -0.010);
  // Hard lines from the dewar down to a finned condenser under the barrel.
  [-1, 1].forEach(sd => gpCyl(g, bright, 0.0055, 0.0055, 0.090, 8, sd * 0.020, 0.030, -0.052, 0.7, 0));
  gpCyl(g, steel, 0.019, 0.019, 0.130, 14, 0, -0.020, -0.130);
  for (let i = 0; i < 9; i++) gpCyl(g, steel, 0.028, 0.028, 0.006, 14, 0, -0.020, -0.078 - i * 0.014);
  // Barrel and the flared nozzle, both crusted with rime.
  gpCyl(g, shell, 0.017, 0.017, 0.180, 14, 0, 0.014, -0.140);
  gpCyl(g, steel, 0.018, 0.030, 0.056, 16, 0, 0.014, -0.252);       // flare
  gpCyl(g, inner, 0.024, 0.024, 0.010, 16, 0, 0.014, -0.276);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = 0.028 + (i % 3) * 0.004;
    const ic = new THREE.Mesh(new THREE.ConeGeometry(0.006 + (i % 2) * 0.003, 0.020 + (i % 3) * 0.008, 5), rime);
    ic.position.set(Math.cos(a) * r, 0.014 + Math.sin(a) * r, -0.262 + (i % 2) * 0.012);
    ic.rotation.set(Math.PI / 2 + (i % 3 - 1) * 0.4, 0, a); g.add(ic);
  }
  for (let i = 0; i < 5; i++) gpBox(g, rime, 0.030, 0.010, 0.014, 0, -0.040, -0.090 - i * 0.024, 0, 0, i * 0.5);
  // Grip, trigger, pressure dial.
  gpPlate(g, grip, [[0.058,-0.014],[0.086,-0.028],[0.090,-0.102],[0.060,-0.116],[0.038,-0.054],[0.036,-0.020]], 0.036, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), shell);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.026, 0.030); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.016, 0.030, 0.2);
  gpCyl(g, bright, 0.014, 0.014, 0.010, 14, 0.022, 0.014, 0.076, 0, Math.PI/2);
  gpBox(g, inner, 0.003, 0.010, 0.003, 0.026, 0.018, 0.076, 0, 0, 0.5);
  gpBox(g, shell, 0.038, 0.044, 0.070, 0, 0.010, 0.128);            // shoulder pad
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xbdeeff }));
  flash.visible = false; flash.position.set(0, 0.014, -0.294); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildContinuum() {
  // Continuum: a phase pistol with a visible chronometer ring and hourglass
  // cell, so it reads as its own time weapon instead of a Cycler repaint.
  const g = new THREE.Group();
  const bright = GUN_MATS.bright(), inner = GUN_MATS.inner(), grip = GUN_MATS.grip();
  const shell = new THREE.MeshPhongMaterial({ color: 0x28204f, shininess: 130, specular: 0xb3a6ff });
  const violet = new THREE.MeshPhongMaterial({ color: 0x715cff, shininess: 170, specular: 0xffffff });
  const gold = new THREE.MeshPhongMaterial({ color: 0xc9a24c, shininess: 150, specular: 0xffe2a0 });
  const glow = new THREE.MeshBasicMaterial({ color: 0xb88cff });
  gpPlate(g, shell, [
    [0.114,-0.020],[0.122,0.010],[0.074,0.030],[-0.110,0.028],[-0.136,0.006],
    [-0.116,-0.026],[0.062,-0.034],
  ], 0.036, 0);
  gpBox(g, inner, 0.037, 0.006, 0.188, 0, 0.032, -0.004);
  gpBox(g, violet, 0.024, 0.010, 0.126, 0, 0.042, -0.048);
  const clock = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0055, 8, 18), gold);
  clock.rotation.y = Math.PI / 2; clock.position.set(0, 0.010, 0.096); g.add(clock);
  gpCyl(g, glow, 0.004, 0.004, 0.038, 8, 0, 0.010, 0.096, 0, 0);
  gpCyl(g, bright, 0.003, 0.003, 0.030, 8, 0.012, 0.010, 0.096, 0, Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    gpBox(g, bright, 0.004, 0.009, 0.004, Math.cos(a) * 0.044, 0.010 + Math.sin(a) * 0.044, 0.096, 0, 0, a);
  }
  gpCyl(g, violet, 0.010, 0.010, 0.185, 12, 0, 0.012, -0.176);
  gpCyl(g, glow, 0.0055, 0.0055, 0.210, 10, 0, 0.012, -0.172);
  for (let i = 0; i < 5; i++) {
    const z = -0.088 - i * 0.042;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.0032, 5, 14), i % 2 ? gold : bright);
    ring.rotation.y = Math.PI / 2; ring.position.set(0, 0.012, z); g.add(ring);
  }
  gpCyl(g, shell, 0.018, 0.018, 0.022, 14, 0, 0.012, -0.292);
  gpCyl(g, glow, 0.007, 0.007, 0.008, 12, 0, 0.012, -0.304);
  gpCyl(g, gold, 0.018, 0.010, 0.050, 12, 0, -0.046, 0.006);
  gpCyl(g, gold, 0.010, 0.018, 0.050, 12, 0, -0.092, 0.006);
  gpCyl(g, glow, 0.006, 0.006, 0.040, 8, 0, -0.069, 0.006);
  [-0.024, 0.036].forEach(z => gpCyl(g, bright, 0.019, 0.019, 0.008, 12, 0, -0.046, z));
  gpPlate(g, grip, [[0.068,-0.026],[0.100,-0.038],[0.106,-0.104],[0.076,-0.120],[0.052,-0.058],[0.050,-0.030]], 0.032, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.030, 0.004, 0.022, 0, -0.048 - i * 0.016, 0.070 + i * 0.004, 0.12);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0034, 6, 12, Math.PI * 1.05), shell);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.038, 0.048); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.030, 0.048, 0.2);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 7), glow);
  flash.visible = false; flash.position.set(0, 0.012, -0.312); g.add(flash);
  g._flash = flash; g._kickZ = 0.006; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildBoombow() {
  // 🏹 Boombow: a compound bow with eccentric cams top and bottom, real cable
  // runs beside the string, a machined riser with a stabiliser, and an arrow
  // nocked and ready with a live explosive head on it.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const grip = GUN_MATS.grip();
  const limb  = new THREE.MeshPhongMaterial({ color: 0x2c3a30, shininess: 74, specular: 0x76907e });
  const riser = new THREE.MeshPhongMaterial({ color: 0x3a4048, shininess: 116, specular: 0xbcc6d2 });
  const string= new THREE.MeshPhongMaterial({ color: 0xc8ccd2, shininess: 60, specular: 0xf0f2f6 });
  const warn  = new THREE.MeshPhongMaterial({ color: 0xc23a1c, shininess: 90, specular: 0xe8a68a });
  // Machined riser with cut-outs.
  gpPlate(g, riser, [[0.070,0.070],[0.046,0.086],[0.010,0.030],[0.008,-0.030],[0.046,-0.086],[0.070,-0.070],[0.058,0.000]], 0.026, 0);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.028, 0.020, 0.010, 0, -0.030 + i * 0.030, 0.040);
  gpBox(g, riser, 0.024, 0.020, 0.090, 0, 0.000, -0.028);           // stabiliser
  gpCyl(g, steel, 0.016, 0.016, 0.030, 12, 0, 0.000, -0.084);
  // Limbs and cams.
  [1, -1].forEach(sd => {
    gpBox(g, limb, 0.020, 0.100, 0.014, 0, sd * 0.128, 0.056, sd * 0.34);
    const cam = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.010, 14), bright);
    cam.rotation.z = Math.PI / 2; cam.position.set(0, sd * 0.186, 0.030); g.add(cam);
    gpCyl(g, inner, 0.0090, 0.0090, 0.014, 10, 0, sd * 0.186, 0.030, 0, Math.PI/2);
    for (let i = 0; i < 4; i++) gpBox(g, inner, 0.012, 0.008, 0.008, Math.cos(i / 4 * Math.PI * 2) * 0.016, sd * 0.186 + Math.sin(i / 4 * Math.PI * 2) * 0.016, 0.030);
    // Cable running from the cam back past the riser.
    gpBox(g, string, 0.004, 0.190, 0.004, 0.012, sd * 0.092, 0.048, sd * 0.24);
  });
  // String, drawn back to the nock.
  [1, -1].forEach(sd => gpBox(g, string, 0.004, 0.200, 0.004, 0, sd * 0.096, 0.062, sd * -0.30));
  gpBox(g, string, 0.006, 0.026, 0.006, 0, 0.000, 0.156);           // serving
  // Nocked arrow with an explosive head.
  gpCyl(g, steel, 0.0055, 0.0055, 0.340, 8, 0, 0.000, -0.014);
  gpCyl(g, warn, 0.0170, 0.0170, 0.044, 12, 0, 0.000, -0.166);      // warhead body
  gpCyl(g, warn, 0.0170, 0.0055, 0.030, 12, 0, 0.000, -0.202);      // nose
  gpCyl(g, inner, 0.0180, 0.0180, 0.006, 12, 0, 0.000, -0.146);
  for (let i = 0; i < 2; i++) gpCyl(g, bright, 0.0175, 0.0175, 0.005, 12, 0, 0.000, -0.156 + i * 0.020);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    gpBox(g, warn, 0.003, 0.024, 0.026, Math.cos(a) * 0.010, Math.sin(a) * 0.010, 0.140, 0, 0, a);
  }
  gpCyl(g, bright, 0.0075, 0.0075, 0.012, 8, 0, 0.000, 0.158);      // nock
  // Grip and trigger release.
  gpPlate(g, grip, [[0.062,-0.006],[0.086,-0.020],[0.088,-0.084],[0.060,-0.096],[0.040,-0.046],[0.038,-0.010]], 0.030, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0034, 6, 12, Math.PI * 1.05), riser);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.016, 0.046); g.add(guard);
  gpBox(g, bright, 0.005, 0.015, 0.005, 0, -0.008, 0.046, 0.2);
  gpBox(g, riser, 0.018, 0.014, 0.030, 0.018, 0.006, 0.020);        // arrow rest
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xffaa33 }));
  flash.visible = false; flash.position.set(0, 0.000, -0.222); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildXM7() {
  // 🔫 XM7 (SIG Spear): monolithic upper with an unbroken top rail, free-float
  // M-LOK handguard, quick-detach suppressor, folding side charging handle,
  // 20-round steel magazine and a telescoping stock with a cheek riser.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  // Upper + lower receiver.
  gpBox(g, poly, 0.036, 0.054, 0.180, 0, 0.014, 0.030);
  gpBox(g, poly, 0.034, 0.030, 0.100, 0, -0.024, 0.060);           // lower
  gpBox(g, inner, 0.037, 0.006, 0.160, 0, 0.040, 0.030);           // upper/lower seam
  gpBox(g, inner, 0.005, 0.024, 0.052, 0.019, 0.020, 0.006);       // ejection port
  gpBox(g, bright, 0.006, 0.014, 0.014, 0.019, 0.006, 0.048);      // bolt release
  gpBox(g, bright, 0.008, 0.008, 0.012, 0.018, -0.010, 0.076);     // selector
  gpBox(g, bright, 0.008, 0.008, 0.012, -0.018, -0.010, 0.076);
  // Full-length top rail, receiver through handguard.
  gpBox(g, blued, 0.024, 0.008, 0.330, 0, 0.048, -0.060);
  for (let i = 0; i < 15; i++) gpBox(g, inner, 0.026, 0.005, 0.006, 0, 0.052, -0.212 + i * 0.022);
  // Free-float handguard with M-LOK slots down both flanks and underneath.
  gpPlate(g, poly, [[-0.058,0.026],[-0.058,-0.020],[-0.230,-0.016],[-0.238,0.000],[-0.234,0.026]], 0.036, 0);
  for (let i = 0; i < 5; i++) {
    const z = -0.086 - i * 0.030;
    [-1, 1].forEach(sd => gpBox(g, inner, 0.004, 0.010, 0.020, sd * 0.017, 0.006, z));
    gpBox(g, inner, 0.012, 0.004, 0.020, 0, -0.018, z);
  }
  gpBox(g, steel, 0.030, 0.010, 0.024, 0, -0.024, -0.100);         // handstop
  // Barrel and suppressor.
  gpCyl(g, steel, 0.0088, 0.0088, 0.120, 14, 0, 0.008, -0.256);
  gpCyl(g, blued, 0.0165, 0.0165, 0.130, 16, 0, 0.008, -0.348);
  for (let i = 0; i < 5; i++) gpCyl(g, inner, 0.0168, 0.0168, 0.006, 16, 0, 0.008, -0.300 - i * 0.024);
  gpCyl(g, inner, 0.0075, 0.0075, 0.012, 12, 0, 0.008, -0.410);
  // Folding side charging handle.
  gpBox(g, bright, 0.020, 0.010, 0.030, -0.024, 0.026, 0.040);
  gpBox(g, bright, 0.008, 0.008, 0.024, -0.016, 0.026, 0.062);
  // Magazine: 20-round, gently curved.
  gpBox(g, steel, 0.030, 0.024, 0.056, 0, -0.028, -0.012);         // magwell
  for (let i = 0; i < 5; i++) gpBox(g, blued, 0.026, 0.026, 0.050, 0, -0.052 - i * 0.024, -0.012 + i * 0.005, -0.055 * i - 0.03);
  gpBox(g, poly, 0.028, 0.010, 0.052, 0, -0.174, 0.026, -0.22);    // floorplate
  // Grip and trigger.
  gpPlate(g, grip, [[0.070,-0.030],[0.096,-0.044],[0.100,-0.116],[0.072,-0.130],[0.050,-0.070],[0.048,-0.036]], 0.034, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), poly);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.042, 0.036); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.032, 0.036, 0.2);
  // Telescoping stock: buffer tube, carriage, cheek riser, butt pad.
  gpCyl(g, steel, 0.014, 0.014, 0.140, 12, 0, 0.014, 0.186);
  gpBox(g, poly, 0.038, 0.048, 0.090, 0, 0.010, 0.212);
  gpBox(g, poly, 0.030, 0.016, 0.070, 0, 0.040, 0.204);            // cheek riser
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.015, 0.006, 0.006, 0, 0.000, 0.180 + i * 0.020);
  gpBox(g, inner, 0.040, 0.052, 0.012, 0, 0.010, 0.260, 0.10);     // butt pad
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.008, -0.424); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildMachinePistol() {
  // 🔫 Uzi: stamped square receiver, the ratcheted bolt cover riding the top,
  // magazine fed through the pistol grip, grip safety at the back, barrel nut,
  // and the folding stock stowed underneath where it belongs on a sidearm.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  // Receiver: a stamped box, square as a lunchbox.
  gpBox(g, blued, 0.048, 0.056, 0.170, 0, 0.014, -0.030);
  gpBox(g, inner, 0.049, 0.006, 0.150, 0, -0.012, -0.030);         // lower fold seam
  gpBox(g, inner, 0.005, 0.026, 0.044, 0.025, 0.018, -0.048);      // ejection port
  // Bolt cover with the pressed ratchet grooves — the Uzi's most recognisable face.
  gpBox(g, steel, 0.040, 0.016, 0.150, 0, 0.048, -0.030);
  for (let i = 0; i < 9; i++) gpBox(g, inner, 0.042, 0.006, 0.006, 0, 0.054, -0.090 + i * 0.016);
  gpBox(g, bright, 0.016, 0.014, 0.026, 0, 0.052, 0.026);          // cocking knob
  // Barrel nut and stub barrel.
  gpCyl(g, steel, 0.024, 0.024, 0.022, 14, 0, 0.010, -0.124);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    gpBox(g, inner, 0.006, 0.008, 0.024, Math.cos(a) * 0.022, 0.010 + Math.sin(a) * 0.022, -0.124, 0, 0, a);
  }
  gpCyl(g, blued, 0.0105, 0.0105, 0.080, 14, 0, 0.010, -0.168);
  gpCyl(g, inner, 0.0060, 0.0060, 0.012, 12, 0, 0.010, -0.204);
  // Grip: magazine goes THROUGH it. That is the whole design.
  gpPlate(g, grip, [[0.006,-0.014],[0.036,-0.020],[0.040,-0.086],[0.010,-0.094],[-0.014,-0.070],[-0.016,-0.018]], 0.040, 0);
  gpPart(g, 'magazine', () => {
    gpBox(g, blued, 0.024, 0.070, 0.034, 0, -0.078, 0.014, -0.10);
    for (let i = 0; i < 3; i++) gpBox(g, inner, 0.026, 0.004, 0.010, 0, -0.062 - i * 0.022, 0.016 + i * 0.002, -0.10);
    gpBox(g, steel, 0.026, 0.010, 0.036, 0, -0.112, 0.018, -0.10);
  }, {x:0,y:-.043,z:.014});
  gpBox(g, bright, 0.006, 0.030, 0.010, 0, -0.038, 0.036, -0.14);  // grip safety
  // Trigger group and selector.
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0036, 6, 12, Math.PI * 1.05), blued);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.030, -0.020); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.022, -0.020, 0.2);
  gpBox(g, bright, 0.008, 0.008, 0.020, -0.026, 0.000, 0.004);     // selector
  // Sights: protected front post, rear peep on a raised block.
  gpBox(g, steel, 0.018, 0.014, 0.014, 0, 0.062, -0.098);
  [-1, 1].forEach(sd => gpBox(g, steel, 0.004, 0.020, 0.010, sd * 0.007, 0.074, -0.098));
  gpBox(g, bright, 0.003, 0.014, 0.003, 0, 0.072, -0.098);
  gpBox(g, steel, 0.020, 0.014, 0.014, 0, 0.062, 0.030);
  gpCyl(g, inner, 0.0030, 0.0030, 0.008, 10, 0, 0.064, 0.030);
  // Folding stock, stowed flat under the receiver.
  [-0.016, 0.016].forEach(x => gpBox(g, steel, 0.005, 0.005, 0.090, x, -0.020, 0.062));
  gpBox(g, steel, 0.040, 0.008, 0.020, 0, -0.020, 0.104);
  gpBox(g, inner, 0.030, 0.010, 0.014, 0, -0.016, 0.030);          // hinge
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.216); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildGatecrasher() {
  const g = new THREE.Group();
  const steel = GUN_MATS.steel();
  const blue = new THREE.MeshBasicMaterial({ color: 0x72d7ff });
  const dark = GUN_MATS.inner();
  const body = new THREE.MeshPhongMaterial({ color: 0x18212a, shininess: 95, specular: 0x6aa6c8 });
  const grip = GUN_MATS.grip();
  gpBox(g, body, 0.050, 0.046, 0.190, 0, 0.018, -0.040);
  gpBox(g, dark, 0.052, 0.007, 0.155, 0, 0.041, -0.040);
  gpBox(g, steel, 0.016, 0.014, 0.150, 0, 0.010, -0.145);
  gpCyl(g, steel, 0.015, 0.015, 0.060, 14, 0, 0.010, -0.250);
  gpCyl(g, dark, 0.0075, 0.0075, 0.014, 12, 0, 0.010, -0.286);
  gpBox(g, grip, 0.036, 0.086, 0.032, 0, -0.034, 0.032, -0.20);
  gpBox(g, steel, 0.024, 0.014, 0.040, 0, -0.020, -0.020);
  gpBox(g, dark, 0.018, 0.009, 0.012, 0, -0.014, -0.024, 0.20);
  gpBox(g, steel, 0.024, 0.008, 0.150, 0, 0.050, -0.042);
  for (let i = 0; i < 6; i++) gpBox(g, dark, 0.026, 0.004, 0.007, 0, 0.055, -0.102 + i * 0.022);
  gpBox(g, steel, 0.014, 0.010, 0.012, 0, 0.057, 0.036);
  gpBox(g, steel, 0.012, 0.012, 0.010, 0, 0.056, -0.126);
  gpBox(g, dark, 0.030, 0.020, 0.050, 0, 0.030, -0.155);
  for (let i = 0; i < 5; i++) {
    gpCyl(g, blue, 0.0045, 0.0045, 0.038, 8, -0.022 + i * 0.011, 0.056, -0.160);
  }
  const flash = makeMuzzleFlash();
  flash.position.set(0, 0.010, -0.292);
  g.add(flash);
  g._flash = flash;
  g._kickZ = 0.018;
  g._greebled = true;
  g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22);
  return g;
}

function buildHandCannon() {
  // 🔫 Hand Cannon: a .50 Desert Eagle in spirit — squared slide, the gas tube
  // slung under the barrel that gives the real thing its brick-like nose, a
  // ported muzzle brake, exposed hammer, and a grip big enough to earn the name.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  // Slide: flat-topped slab with cocking serrations cut into the rear.
  gpBox(g, blued, 0.052, 0.048, 0.230, 0, 0.026, -0.090);
  gpBox(g, inner, 0.053, 0.008, 0.200, 0, 0.046, -0.090);
  for (let i = 0; i < 7; i++) gpBox(g, inner, 0.054, 0.030, 0.005, 0, 0.026, -0.006 + i * 0.010);
  gpBox(g, inner, 0.005, 0.022, 0.070, 0.027, 0.030, -0.090);      // ejection port
  // Gas tube under the barrel — the Deagle's tell, and nothing else has one.
  gpBox(g, steel, 0.024, 0.020, 0.150, 0, -0.004, -0.140);
  gpBox(g, inner, 0.026, 0.005, 0.120, 0, 0.004, -0.140);
  // Protruding barrel and the ported brake.
  gpCyl(g, steel, 0.018, 0.018, 0.070, 14, 0, 0.026, -0.238);
  gpBox(g, blued, 0.046, 0.042, 0.056, 0, 0.026, -0.272);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.048, 0.006, 0.008, 0, 0.046, -0.292 + i * 0.016);
  gpCyl(g, inner, 0.013, 0.013, 0.012, 12, 0, 0.026, -0.300);      // bore
  // Frame, then the grip as one moulded piece.
  gpBox(g, steel, 0.048, 0.030, 0.130, 0, -0.010, -0.020);
  gpPlate(g, grip, [[0.028,-0.018],[0.062,-0.030],[0.070,-0.108],[0.040,-0.126],[0.010,-0.060],[0.008,-0.022]], 0.044, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.046, 0.005, 0.030, 0, -0.046 - i * 0.018, 0.030 + i * 0.006, 0.30);
  gpPart(g, 'magazine', () => {
    gpBox(g, blued, .031, .090, .038, 0, -.081, .030, .18);
    gpBox(g, steel, 0.040, 0.010, 0.050, 0, -0.126, 0.038, 0.18);
  }, {x:0,y:-.036,z:.030});
  // Trigger group.
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0038, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.040, 0.006); g.add(guard);
  gpBox(g, bright, 0.006, 0.018, 0.006, 0, -0.030, 0.006, 0.2);
  // Hammer, safety, sights.
  gpBox(g, bright, 0.014, 0.026, 0.016, 0, 0.052, 0.030, -0.45);
  gpBox(g, inner, 0.005, 0.010, 0.008, 0, 0.062, 0.034, -0.45);    // hammer spur checkering
  gpBox(g, bright, 0.008, 0.010, 0.016, 0.028, 0.012, 0.010);      // safety lever
  gpBox(g, bright, 0.008, 0.010, 0.016, -0.028, 0.012, 0.010);
  gpBox(g, blued, 0.030, 0.012, 0.014, 0, 0.056, 0.006);           // rear sight
  gpBox(g, inner, 0.006, 0.008, 0.005, 0, 0.058, 0.006);           // notch
  gpBox(g, bright, 0.005, 0.014, 0.006, 0, 0.055, -0.196);         // front blade
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0xffcc44 }));
  flash.visible = false; flash.position.set(0, 0.026, -0.315); g.add(flash);
  g._flash = flash; g._kickZ = 0.030; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildTaser() {
  // ⚡ Taser: a blocky yellow-and-black stun gun. Removable cartridge in the
  // nose with two blast doors and the wire spools behind them, an arc snapping
  // between the two backup electrodes, laser window and a battery gauge.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const grip = GUN_MATS.grip();
  const yellow = new THREE.MeshPhongMaterial({ color: 0xc9a41c, shininess: 92, specular: 0xf2dc8e });
  const black  = new THREE.MeshPhongMaterial({ color: 0x26282c, shininess: 46, specular: 0x5c6068 });
  const arcMat = new THREE.MeshBasicMaterial({ color: 0x9fe6ff });
  gpBox(g, yellow, 0.036, 0.052, 0.110, 0, 0.016, 0.006);           // body
  gpBox(g, black, 0.037, 0.010, 0.092, 0, 0.042, 0.006);            // top spine
  gpBox(g, black, 0.038, 0.030, 0.014, 0, 0.010, 0.048);            // rear cap
  // Cartridge in the nose: two blast doors with the coil spools behind them.
  gpBox(g, black, 0.038, 0.040, 0.046, 0, 0.018, -0.070);
  [-1, 1].forEach(sd => {
    gpCyl(g, inner, 0.0125, 0.0125, 0.010, 12, sd * 0.010, 0.018, -0.092);
    gpCyl(g, bright, 0.0100, 0.0100, 0.020, 10, sd * 0.010, 0.018, -0.074);
    gpCyl(g, steel, 0.0038, 0.0038, 0.016, 8, sd * 0.010, 0.018, -0.098);   // probe
  });
  gpBox(g, inner, 0.040, 0.008, 0.020, 0, 0.018, -0.090);           // door split line
  gpBox(g, yellow, 0.008, 0.030, 0.012, 0.020, 0.018, -0.060);      // cartridge latch
  // Two backup electrodes with an arc snapping across them.
  [-1, 1].forEach(sd => gpCyl(g, bright, 0.0042, 0.0042, 0.024, 8, sd * 0.013, -0.008, -0.062));
  gpBox(g, arcMat, 0.024, 0.003, 0.003, 0, -0.008, -0.072);
  gpBox(g, arcMat, 0.004, 0.010, 0.003, -0.006, -0.004, -0.072, 0, 0, 0.6);
  gpBox(g, arcMat, 0.004, 0.010, 0.003, 0.006, -0.012, -0.072, 0, 0, -0.6);
  // Laser window, battery gauge, safety lever.
  gpBox(g, inner, 0.012, 0.010, 0.008, 0, 0.038, -0.048);
  gpBox(g, arcMat, 0.006, 0.005, 0.003, 0, 0.038, -0.052);
  for (let i = 0; i < 4; i++) gpBox(g, i < 3 ? arcMat : inner, 0.005, 0.008, 0.005, 0.019, 0.030, -0.010 + i * 0.012);
  gpBox(g, bright, 0.008, 0.020, 0.012, -0.019, 0.030, 0.026, 0, 0, 0.3);
  // Grip with a magazine-style battery pack.
  gpPlate(g, grip, [[0.026,-0.010],[0.056,-0.024],[0.058,-0.096],[0.028,-0.108],[0.006,-0.050],[0.004,-0.014]], 0.034, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.036, 0.004, 0.024, 0, -0.028 - i * 0.018, 0.028 + i * 0.005, 0.28);
  gpPart(g, 'magazine', () => {
    gpBox(g, black, .024, .074, .028, 0, -.069, .030, .24);
    gpBox(g, black, 0.030, 0.014, 0.036, 0, -0.106, 0.038, 0.24);
  }, {x:0,y:-.032,z:.030});
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0034, 6, 12, Math.PI * 1.05), black);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.018, 0.000); g.add(guard);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.010, 0.000, 0.2);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 7),
    new THREE.MeshBasicMaterial({ color: 0x9fe6ff }));
  flash.visible = false; flash.position.set(0, 0.018, -0.108); g.add(flash);
  g._flash = flash; g._kickZ = 0.004; g._greebled = true; g._handDetailed = true;
  g.position.set(0.1, -0.1, -0.22); return g;
}

function buildMG42() {
  // 🔫 MG42: the perforated barrel shroud with its oval cooling ports, side
  // barrel-change hatch, ammo belt out the left, skeleton butt stock and the
  // folding bipod. Stamped steel, everywhere.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), inner = GUN_MATS.inner(), wood = GUN_MATS.wood();
  gpBox(g, steel, 0.048, 0.060, 0.170, 0, 0.012, 0.060);            // receiver
  // Feed cover, on the hinge pin at its rear end. Everything in here lifts as
  // one; the tray underneath stays with the receiver so the belt can be laid in.
  gpPart(g, 'main', () => {
    gpBox(g, inner, 0.049, 0.008, 0.150, 0, 0.042, 0.060);          // hinge strip
    gpBox(g, steel, 0.050, 0.016, 0.148, 0, 0.054, 0.060);          // cover plate
    gpBox(g, inner, 0.051, 0.005, 0.120, 0, 0.062, 0.060);          // stamped centre rib
    for (let i = 0; i < 5; i++)
      gpBox(g, inner, 0.052, 0.004, 0.007, 0, 0.054, 0.004 + i * 0.028);   // stiffening ribs
    gpBox(g, bright, 0.016, 0.012, 0.014, 0, 0.054, -0.016);        // front latch
    gpCyl(g, bright, 0.0045, 0.0045, 0.040, 8, 0, 0.046, 0.134, 0, Math.PI / 2); // hinge pin
  }, { x: 0, y: 0.046, z: 0.134 });
  gpBox(g, bright, 0.014, 0.014, 0.030, 0.026, 0.020, 0.096);       // charging handle
  gpBox(g, inner, 0.006, 0.024, 0.056, -0.025, 0.006, 0.030);       // feed tray mouth
  // Perforated shroud: two shells with a row of oval ports cut down each flank.
  gpCyl(g, steel, 0.030, 0.030, 0.260, 18, 0, 0.012, -0.150);
  for (let i = 0; i < 7; i++) {
    const z = -0.050 - i * 0.032;
    [-1, 1].forEach(sd => gpBox(g, inner, 0.006, 0.026, 0.020, sd * 0.028, 0.012, z));
    gpBox(g, inner, 0.020, 0.006, 0.020, 0, 0.040, z);
  }
  gpBox(g, inner, 0.008, 0.038, 0.100, 0.029, 0.012, 0.006);        // barrel-change hatch
  gpCyl(g, steel, 0.032, 0.032, 0.014, 18, 0, 0.012, -0.026);       // shroud collar
  gpCyl(g, blued, 0.0105, 0.0105, 0.070, 14, 0, 0.012, -0.302);     // muzzle booster
  gpCyl(g, steel, 0.0180, 0.0180, 0.028, 14, 0, 0.012, -0.330);
  gpCyl(g, inner, 0.0075, 0.0075, 0.012, 12, 0, 0.012, -0.346);
  // Belt hanging out the left, links visible.
  gpBox(g, bright, 0.016, 0.014, 0.036, -0.034, -0.006, 0.028, 0.30);
  for (let i = 0; i < 5; i++) gpCyl(g, bright, 0.0050, 0.0050, 0.022, 8, -0.038 - i * 0.005, -0.026 - i * 0.014, 0.036 + i * 0.006, 0, Math.PI/2);
  // Bipod, folded forward along the shroud.
  [-1, 1].forEach(sd => gpBox(g, steel, 0.006, 0.006, 0.150, sd * 0.020, -0.014, -0.170, 0.08));
  gpBox(g, steel, 0.024, 0.020, 0.022, 0, -0.010, -0.250);
  // Skeleton stock and the pistol grip.
  gpPlate(g, poly, [[0.140,-0.020],[0.160,0.010],[0.268,0.012],[0.290,-0.012],[0.284,-0.050],[0.176,-0.056],[0.152,-0.042]], 0.038, 0);
  gpBox(g, inner, 0.039, 0.020, 0.060, 0, -0.014, 0.216);           // hollow cut
  gpBox(g, poly, 0.042, 0.046, 0.010, 0, -0.014, 0.296, 0.10);
  gpPlate(g, GUN_MATS.grip(), [[0.104,-0.020],[0.130,-0.034],[0.134,-0.106],[0.106,-0.120],[0.084,-0.062],[0.082,-0.026]], 0.034, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0036, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.034, 0.070); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.024, 0.070, 0.2);
  gpBox(g, steel, 0.022, 0.014, 0.028, 0, 0.052, 0.128);            // rear sight
  gpBox(g, inner, 0.006, 0.008, 0.006, 0, 0.056, 0.128);
  gpBox(g, bright, 0.004, 0.018, 0.006, 0, 0.052, -0.062);          // front blade
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.360); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildSlingshot() {
  // 🎯 Slingshot: a forked aluminium frame with a folding wrist brace, twin
  // surgical-tubing bands anchored through the tips, a real leather pouch
  // between them, and a band of ammo clipped to the fork.
  const g = _throwableHolder(gg => {
    const frame = new THREE.MeshPhongMaterial({ color: 0x5a6068, shininess: 128, specular: 0xdfe6ee });
    const rubber= new THREE.MeshPhongMaterial({ color: 0x3a2a26, shininess: 34, specular: 0x6e544c });
    const hide  = new THREE.MeshPhongMaterial({ color: 0x7a5030, shininess: 26, specular: 0xa07a54 });
    const gripM = new THREE.MeshPhongMaterial({ color: 0x26282c, shininess: 30, specular: 0x4c5058 });
    const ball  = new THREE.MeshPhongMaterial({ color: 0x9aa2ac, shininess: 150, specular: 0xffffff });
    // Handle and the fork.
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.078, 0.032), gripM);
    handle.rotation.x = 0.16; handle.position.set(0, -0.040, 0.030); gg.add(handle);
    for (let i = 0; i < 4; i++) {
      const gr = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.005, 0.034), frame);
      gr.rotation.x = 0.16; gr.position.set(0, -0.018 - i * 0.017, 0.026 + i * 0.003); gg.add(gr);
    }
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.024, 0.030), frame);
    yoke.position.set(0, 0.006, 0.018); gg.add(yoke);
    [-1, 1].forEach(sd => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.086, 0.018), frame);
      arm.rotation.z = sd * 0.30; arm.position.set(sd * 0.030, 0.050, 0.014); gg.add(arm);
      const tipB = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.022, 10), frame);
      tipB.rotation.x = Math.PI / 2; tipB.position.set(sd * 0.054, 0.088, 0.014); gg.add(tipB);
      // Tubing: anchored through the tip and running forward to the pouch.
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.150, 8), rubber);
      band.rotation.set(Math.PI / 2 - 0.16, 0, sd * 0.10);
      band.position.set(sd * 0.040, 0.070, -0.062); gg.add(band);
      const knot = new THREE.Mesh(new THREE.CylinderGeometry(0.0080, 0.0080, 0.014, 8), rubber);
      knot.rotation.x = Math.PI / 2; knot.position.set(sd * 0.054, 0.088, 0.000); gg.add(knot);
    });
    // Leather pouch between the bands, with a lead ball sitting in it.
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.026, 0.008), hide);
    pouch.position.set(0, 0.052, -0.138); gg.add(pouch);
    [-1, 1].forEach(sd => {
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.014, 0.006), hide);
      lace.position.set(sd * 0.019, 0.052, -0.136); lace.rotation.z = sd * 0.4; gg.add(lace);
    });
    const shot = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 10, 8), ball);
    shot.position.set(0, 0.052, -0.130); gg.add(shot);
    // Folding wrist brace behind the handle.
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.010, 0.070), frame);
    brace.rotation.x = -0.30; brace.position.set(0, -0.070, 0.088); gg.add(brace);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0045, 6, 14, Math.PI * 1.25), frame);
    cuff.rotation.set(0.30, Math.PI / 2, 0.3); cuff.position.set(0, -0.076, 0.124); gg.add(cuff);
    // Spare ammo clipped along the fork.
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.0080, 8, 6), ball);
      s.position.set(-0.004 + i * 0.010, 0.014, 0.036); gg.add(s);
    }
  });
  g._greebled = true; g._handDetailed = true; return g;
}

// 🚀 Bazooka — long olive shoulder tube with twin grips.
function buildBazooka() {
  // 🚀 M20 Super Bazooka: two-piece olive tube with the coupling ring in the
  // middle, the big conical blast shield at the muzzle, wire shoulder rest,
  // twin grips, and the firing cable clipped along the top.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const grip = GUN_MATS.grip(), wood = GUN_MATS.wood();
  const olive = new THREE.MeshPhongMaterial({ color: 0x4c5730, shininess: 30, specular: 0x74804e });
  gpCyl(g, olive, 0.042, 0.042, 0.300, 16, 0, 0.010, -0.140);       // forward tube
  gpCyl(g, olive, 0.042, 0.042, 0.290, 16, 0, 0.010, 0.156);        // rear tube
  gpCyl(g, steel, 0.048, 0.048, 0.028, 16, 0, 0.010, 0.010);        // coupling ring
  for (let i = 0; i < 6; i++) gpCyl(g, bright, 0.0042, 0.0042, 0.010, 6, Math.cos(i / 6 * Math.PI * 2) * 0.046, 0.010 + Math.sin(i / 6 * Math.PI * 2) * 0.046, 0.010, 0, Math.PI/2);
  gpCyl(g, steel, 0.044, 0.072, 0.070, 16, 0, 0.010, -0.318);       // blast shield
  gpCyl(g, inner, 0.064, 0.064, 0.010, 16, 0, 0.010, -0.348);
  gpCyl(g, steel, 0.046, 0.046, 0.014, 16, 0, 0.010, 0.294);        // rear ring
  gpCyl(g, inner, 0.038, 0.038, 0.010, 16, 0, 0.010, 0.298);
  // Firing cable clipped along the top of the tube.
  gpCyl(g, inner, 0.0048, 0.0048, 0.290, 6, 0, 0.052, 0.070);
  [-0.020, 0.100, 0.196].forEach(z => gpBox(g, steel, 0.014, 0.012, 0.010, 0, 0.050, z));
  gpBox(g, inner, 0.020, 0.016, 0.026, 0, 0.048, -0.076, 0.25);     // cable into the grip box
  // Sight bracket, offset left.
  gpBox(g, steel, 0.012, 0.020, 0.070, -0.034, 0.038, -0.070);
  gpBox(g, steel, 0.008, 0.048, 0.010, -0.034, 0.066, -0.100);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.010, 0.004, 0.012, -0.034, 0.054 + i * 0.014, -0.100);
  gpBox(g, steel, 0.010, 0.026, 0.010, -0.034, 0.054, -0.040);
  // Grips: pistol grip with a trigger box, forward grip, wooden shoulder rest.
  gpBox(g, steel, 0.038, 0.030, 0.056, 0, -0.024, -0.056);
  gpPlate(g, grip, [[-0.078,-0.028],[-0.052,-0.040],[-0.048,-0.114],[-0.076,-0.128],[-0.098,-0.070],[-0.100,-0.032]], 0.036, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0038, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI/2, -0.4); guard.position.set(0, -0.048, -0.086); g.add(guard);
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.038, -0.086, 0.2);
  gpPlate(g, grip, [[0.078,-0.030],[0.102,-0.042],[0.106,-0.108],[0.080,-0.120],[0.058,-0.066],[0.056,-0.034]], 0.034, 0);
  gpBox(g, steel, 0.034, 0.026, 0.048, 0, -0.026, 0.082);
  gpPlate(g, wood, [[0.170,-0.026],[0.196,-0.008],[0.256,-0.010],[0.262,-0.038],[0.240,-0.062],[0.184,-0.056]], 0.044, 0);
  [-1, 1].forEach(sd => gpBox(g, steel, 0.006, 0.040, 0.006, sd * 0.020, -0.012, 0.180, 0.30));
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.370); g.add(flash);
  g._flash = flash; g._kickZ = 0.028; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

// ⚔️ Lancer — a long single-shot rifle with a fixed bayonet blade out front.
// 🚧 Traffic Cone — a chuckable cone (the official sidearm of Traffic Cone Republic)
function buildTrafficCone() {
  // 🚧 Traffic cone: a joke weapon, but a real cone. Moulded PVC with the two
  // reflective bands, a weighted base with the ribs and the stacking lip, a
  // handle slot moulded through the tip, and a bit of road grime.
  const g = _throwableHolder(gg => {
    const pvc  = new THREE.MeshPhongMaterial({ color: 0xe0561c, shininess: 74, specular: 0xffb28a });
    const band = new THREE.MeshPhongMaterial({ color: 0xf0f0f0, shininess: 130, specular: 0xffffff });
    const base = new THREE.MeshPhongMaterial({ color: 0x2a2c30, shininess: 40, specular: 0x60646c });
    const grime= new THREE.MeshPhongMaterial({ color: 0x6a5a4a, shininess: 14, specular: 0x8a7a68 });
    // The cone, in three tapering sections so the profile is not a straight line.
    [[0.052, 0.040, 0.060, 0.020], [0.040, 0.026, 0.070, -0.045],
     [0.026, 0.010, 0.070, -0.115]].forEach(([r1, r2, h, z]) => {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, h, 14), pvc);
      s.rotation.x = Math.PI / 2; s.position.set(0, 0.010, z); gg.add(s);
    });
    // Reflective bands.
    [[0.038, -0.036], [0.028, -0.084]].forEach(([r, z]) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.003, r + 0.002, 0.026, 14), band);
      b.rotation.x = Math.PI / 2; b.position.set(0, 0.010, z); gg.add(b);
    });
    // Weighted base: square pad, stacking lip, radial ribs.
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.120, 0.014, 0.120), base);
    pad.position.set(0, 0.010, 0.060); gg.add(pad);
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.012, 14), pvc);
    lip.rotation.x = Math.PI / 2; lip.position.set(0, 0.010, 0.046); gg.add(lip);
    for (let i = 0; i < 8; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.010, 0.048), base);
      rib.position.set(Math.cos(i / 8 * Math.PI * 2) * 0.038, 0.010 + Math.sin(i / 8 * Math.PI * 2) * 0.038, 0.058);
      rib.rotation.z = i / 8 * Math.PI * 2; gg.add(rib);
    }
    [-1, 1].forEach(sd => [-1, 1].forEach(td => {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 8), base);
      foot.position.set(sd * 0.048, 0.002, 0.060 + td * 0.048); gg.add(foot);
    }));
    // Moulded handle slot through the tip.
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.006, 0.026), base);
    slot.position.set(0, 0.010, -0.130); gg.add(slot);
    // Road grime, low down where it would actually collect.
    for (let i = 0; i < 5; i++) {
      const sm = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.005, 0.012), grime);
      const a = i * 1.3;
      sm.position.set(Math.cos(a) * 0.046, 0.010 + Math.sin(a) * 0.046, 0.034);
      sm.rotation.z = a; gg.add(sm);
    }
  });
  g._greebled = true; g._handDetailed = true; return g;
}

// 🥧 Cream Pie — the weapon of the Pie Fight (splat on impact)
function buildCreamPie() {
  // 🥧 Cream pie: a foil dish with a real crimped rim, a mound of whipped
  // cream built from overlapping swirls rather than one dome, a glacé cherry
  // on top, and a few flecks already flung onto the rim.
  const g = _throwableHolder(gg => {
    const foil  = new THREE.MeshPhongMaterial({ color: 0xb8bec6, shininess: 170, specular: 0xffffff });
    const cream = new THREE.MeshPhongMaterial({ color: 0xfdf6e6, shininess: 54, specular: 0xffffff });
    const crust = new THREE.MeshPhongMaterial({ color: 0xc79a54, shininess: 30, specular: 0xe2c48c });
    const cherry= new THREE.MeshPhongMaterial({ color: 0xc0202c, shininess: 150, specular: 0xffb0b0 });
    const stem  = new THREE.MeshPhongMaterial({ color: 0x3a5a28, shininess: 40, specular: 0x6a8a54 });
    // Foil dish with a crimped rim.
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.050, 0.026, 20), foil);
    dish.rotation.x = Math.PI / 2; dish.position.set(0, 0.006, -0.020); gg.add(dish);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const cr = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.010, 0.008), foil);
      cr.position.set(Math.cos(a) * 0.068, 0.006 + Math.sin(a) * 0.068, -0.032);
      cr.rotation.z = a; gg.add(cr);
    }
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.0055, 6, 22), foil);
    rim.position.set(0, 0.006, -0.032); gg.add(rim);
    const pastry = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.008, 20), crust);
    pastry.rotation.x = Math.PI / 2; pastry.position.set(0, 0.006, -0.036); gg.add(pastry);
    // Cream: overlapping swirls, not one dome.
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), cream);
      s.scale.set(1, 1, 0.78);
      s.position.set(Math.cos(a) * 0.032, 0.006 + Math.sin(a) * 0.032, -0.046); gg.add(s);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.6;
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.020, 10, 8), cream);
      s.scale.set(1, 1, 0.78);
      s.position.set(Math.cos(a) * 0.016, 0.006 + Math.sin(a) * 0.016, -0.058); gg.add(s);
    }
    const peak = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.034, 10), cream);
    peak.rotation.x = -Math.PI / 2; peak.position.set(0, 0.006, -0.078); gg.add(peak);
    // Cherry with a stem.
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), cherry);
    ch.position.set(0, 0.006, -0.094); gg.add(ch);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.024, 6), stem);
    st.rotation.set(Math.PI / 2 - 0.5, 0, 0.3); st.position.set(0.004, 0.018, -0.100); gg.add(st);
    // Flecks already flung onto the rim.
    for (let i = 0; i < 5; i++) {
      const a = i * 1.4;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.005 + (i % 2) * 0.002, 6, 5), cream);
      fl.position.set(Math.cos(a) * 0.062, 0.006 + Math.sin(a) * 0.062, -0.030); gg.add(fl);
    }
  });
  g._greebled = true; g._handDetailed = true; return g;
}

function buildASMG9() {
  const g=new THREE.Group();
  const steel=GUN_MATS.steel(), dark=GUN_MATS.inner(), grip=GUN_MATS.grip();
  const shell=gpFinish(0x525c66,.45,.65,'steel'), black=GUN_MATS.polymer();
  gpContouredPart(g,shell,[[-.165,.005],[-.150,.036],[.105,.036],[.133,.015],[.113,-.021],[-.147,-.021]],.043);
  gpBox(g,black,.040,.022,.160,0,-.024,-.003);
  gpContouredPart(g,grip,[[.043,-.029],[.079,-.030],[.107,-.105],[.077,-.120],[.051,-.080]],.031);
  gpBox(g,steel,.005,.016,.006,0,-.037,.025,.2);
  gpBox(g,dark,.007,.025,.046,0,-.050,.018);
  gpBox(g,dark,.023,.006,.053,0,-.066,.017);
  gpPart(g,'magazine',()=>{
    gpContouredPart(g,black,[[.076,-.100],[.103,-.092],[.135,-.173],[.104,-.182]],.028);
    gpBox(g,steel,.032,.009,.039,0,-.178,.119,.33);
    for(const s of [-1,1])for(let i=0;i<5;i++)gpBox(g,dark,.002,.003,.020,s*.015,-.123-i*.009,.092+i*.004);
  },{x:0,y:-.101,z:.091});
  for(const s of [-1,1]){
    gpBox(g,dark,.002,.013,.037,s*.023,.012,.041);
    for(let i=0;i<4;i++)gpBox(g,dark,.002,.010,.006,s*.023,.012,-.129+i*.019);
    gpBox(g,steel,.004,.007,.019,s*.025,-.009,.073);
    for(const z of [-.148,.101])gpCyl(g,steel,.0025,.0025,.003,8,s*.023,.016,z,0,Math.PI/2);
  }
  gpBox(g,black,.025,.006,.173,0,.040,-.010);
  for(let i=0;i<7;i++)gpBox(g,dark,.027,.004,.005,0,.044,-.083+i*.024);
  gpCyl(g,dark,.007,.007,.056,12,0,.008,-.185);
  gpOpenMuzzle(g,.011,.005,.023,0,.008,-.218,steel,dark,true);
  gpReflexSight(g,0,.075,.044,.043);
  gpContouredPart(g,black,[[-.134,-.025],[-.103,-.026],[-.081,-.073],[-.108,-.084]],.032);
  const flash=makeMuzzleFlash();flash.position.set(0,.008,-.233);g.add(flash);
  g._flash=flash;g._kickZ=.008;g._greebled=true;g._handDetailed=true;
  g.position.set(.12,-.10,-.26);return g;
}

function buildMMG() {
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), dark = GUN_MATS.inner(), polymer = GUN_MATS.polymer();
  const teal = gpFinish(0x296366, .44, .62, 'steel');
  const amber = gpFinish(0xcf8e36, .45, .53, 'steel');
  gpContouredPart(g, teal, [[-.244,.013],[-.211,.048],[.102,.048],[.133,.023],[.120,-.031],
    [.023,-.046],[-.085,-.041],[-.102,-.022],[-.224,-.026]], .055);
  gpContouredPart(g, dark, [[-.104,-.024],[.119,-.023],[.125,-.049],[.018,-.055],[-.094,-.045]], .043);
  gpContouredPart(g, polymer, [[.052,-.044],[.094,-.046],[.119,-.130],[.089,-.143],[.060,-.118],[.043,-.058]], .033);
  gpBox(g, dark, .008,.029,.055,0,-.062,.026,.18);
  gpBox(g, dark, .026,.006,.068,0,-.090,.018);
  gpBox(g, steel, .007,.023,.006,0,-.061,.032,.30);
  gpContouredPart(g, dark, [[.117,.025],[.224,.020],[.260,.002],[.259,-.009],[.132,.005]], .040);
  gpContouredPart(g, polymer, [[.138,-.028],[.241,-.068],[.268,-.052],[.267,-.075],[.239,-.077],[.127,-.043]], .029);
  gpBox(g, polymer, .052,.098,.013,0,-.031,.264,.09);
  for (let i = 0; i < 8; i++) gpBox(g, dark, .034,.007,.007,0,.050,-.158+i*.032);
  for (const side of [-1,1]) {
    gpBox(g, steel, .003,.016,.081,side*.027,.014,.042);
    gpBox(g, dark, .002,.009,.050,side*.029,.016,.048);
    for (let i = 0; i < 5; i++) gpBox(g, dark, .004,.016,.008,side*.027,.016,-.202+i*.022,.25);
    gpBox(g, amber, .002,.008,.030,side*.029,.033,-.103);
    for (let i = 0; i < 4; i++) gpBox(g, dark, .002,.003,.023,side*.017,-.079-i*.010,.078+i*.003);
  }
  gpPart(g, 'magazine', () => {
    gpContouredPart(g, polymer, [[-.095,-.035],[-.044,-.034],[-.037,-.145],[-.052,-.163],[-.097,-.158]], .033);
    gpBox(g, teal, .039,.014,.056,0,-.159,-.068);
    for (const side of [-1,1]) {
      gpBox(g, dark, .002,.074,.013,side*.017,-.095,-.072);
      for (let i = 0; i < 5; i++) gpBox(g, amber, .002,.004,.009,side*.0185,-.121+i*.012,-.072);
    }
  }, {x:0,y:-.041,z:-.070});
  gpCyl(g, dark, .009,.009,.073,16,0,.013,-.259);
  gpOpenMuzzle(g, .014,.006,.033,0,.013,-.302,steel,dark,true);
  gpReflexSight(g, 0,.083,.048,.054);
  const flash = makeMuzzleFlash();
  flash.position.set(0,.013,-.324);
  g.add(flash);
  g._flash = flash; g._kickZ = .012; g._greebled = true; g._handDetailed = true;
  g.position.set(.12,-.105,-.27);
  return g;
}

function buildGravityCannon() {
  // 🌀 GRAVITY CANNON: a heavy dark cannon with five small muzzles in a ring (the five spheres go out together) round a glowing violet gravity core in a glass dome on top, its two
  // rings turning. Violet strips down the flanks, a five-cell power magazine. The core spins faster as you fire and flickers while the cells are changed.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner(), grip = GUN_MATS.grip(), poly = GUN_MATS.polymer();
  const shell = new THREE.MeshPhongMaterial({ color: 0x2a2733, shininess: 90, specular: 0x8a7fb0 });
  const trim  = new THREE.MeshPhongMaterial({ color: 0x5b5470, shininess: 110, specular: 0xd8cff5 });
  const glow  = new THREE.MeshBasicMaterial({ color: 0xa77bff });
  const hot   = new THREE.MeshBasicMaterial({ color: 0xf1eaff });
  const glass = new THREE.MeshPhongMaterial({ color: 0x9a78ff, shininess: 160, specular: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false });
  gpBox(g, shell, 0.052, 0.060, 0.200, 0, 0.010, 0.030);                         // the receiver
  gpBox(g, trim, 0.054, 0.010, 0.180, 0, -0.022, 0.030);
  [-1, 1].forEach(sd => gpBox(g, glow, 0.0026, 0.006, 0.150, sd * 0.0272, 0.012, 0.020));   // a lit strip down each flank
  gpCyl(g, shell, 0.036, 0.036, 0.070, 18, 0, 0.010, -0.110);                    // the muzzle housing
  gpCyl(g, trim, 0.040, 0.040, 0.010, 18, 0, 0.010, -0.150);
  const tubes = [];
  for (let i = 0; i < 5; i++) {                                                  // five muzzles in a ring, a lit mouth in each
    const a = i * Math.PI * 2 / 5 + Math.PI / 2, x = Math.cos(a) * 0.020, y = 0.010 + Math.sin(a) * 0.020;
    gpCyl(g, bright, 0.0085, 0.0085, 0.040, 10, x, y, -0.168);
    tubes.push(gpCyl(g, hot, 0.0055, 0.0055, 0.004, 10, x, y, -0.190));
  }
  gpCyl(g, glow, 0.007, 0.007, 0.052, 8, 0, 0.010, -0.128);                      // the lit core between the muzzles
  gpCyl(g, glass, 0.030, 0.030, 0.100, 16, 0, 0.056, -0.020);                    // the dome
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.0165, 12, 9), glow); orb.position.set(0, 0.056, -0.020); g.add(orb);
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0022, 6, 22), hot), ringB = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0022, 6, 22), hot);
  ringA.position.copy(orb.position); ringB.position.copy(orb.position); ringB.rotation.y = Math.PI / 2; g.add(ringA); g.add(ringB);
  [-0.074, 0.034].forEach(z => gpCyl(g, trim, 0.032, 0.032, 0.008, 16, 0, 0.056, z));
  gpBox(g, poly, 0.034, 0.022, 0.054, 0, -0.026, 0.000);                         // the power magazine and its five cells
  gpBox(g, shell, 0.030, 0.082, 0.050, 0, -0.080, 0.000);
  for (let i = 0; i < 5; i++) gpBox(g, glow, 0.032, 0.0055, 0.016, 0, -0.050 - i * 0.0155, 0.000);
  gpPlate(g, grip, [[0.070, -0.024], [0.098, -0.038], [0.102, -0.110], [0.072, -0.124], [0.050, -0.064], [0.048, -0.030]], 0.036, 0);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0036, 6, 12, Math.PI * 1.05), poly);
  guard.rotation.set(0, Math.PI / 2, -0.4); guard.position.set(0, -0.036, 0.038); g.add(guard);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.026, 0.038, 0.2);
  gpBox(g, shell, 0.040, 0.050, 0.120, 0, 0.010, 0.176);                         // the stock starts inside the body
  gpBox(g, trim, 0.042, 0.052, 0.012, 0, 0.010, 0.242, 0.08);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.040, 8, 7), new THREE.MeshBasicMaterial({ color: 0xc9b4ff }));
  flash.visible = false; flash.position.set(0, 0.010, -0.215); g.add(flash);
  g._flash = flash; g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  let spin = 0;
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    const reloading = g._reloadStart && g._reloadDur && !g._inspectMode;
    spin += dt * (reloading ? 1.2 : (g._flash && g._flash.visible ? 14 : 3.2));
    ringA.rotation.set(spin, 0, 0); ringB.rotation.set(0, spin * 0.8, spin * 0.5);
    glass.opacity = 0.30 + 0.12 * (0.5 + 0.5 * Math.sin(now * 2.7));
    orb.visible = !reloading || Math.sin(now * 38) > 0;                              // the core flickers while the cells are out
  };
  g._calm = () => { glass.opacity = 0.38; orb.visible = true; ringA.rotation.set(0, 0, 0); ringB.rotation.set(0, Math.PI / 2, 0); };
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildM12() {
  // 🔫 M12 Machine Shotgun: a squat auto-shotgun. Slab receiver, a fat barrel inside a ventilated shroud with a muzzle brake, a 12-shell box
  // magazine (red hulls, brass heads) under the receiver, pistol grip, a short stock.
  const g = new THREE.Group();
  const poly = GUN_MATS.polymer(), steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const brass = new THREE.MeshPhongMaterial({ color: 0xc9a24a, shininess: 120, specular: 0xfff0b0 }), red = new THREE.MeshPhongMaterial({ color: 0xb23a2a, shininess: 60, specular: 0xffb0a0 });
  gpBox(g, poly, 0.048, 0.062, 0.220, 0, 0.010, 0.020);                // receiver
  gpBox(g, steel, 0.044, 0.008, 0.200, 0, 0.046, 0.020);               // top rail
  for (let i = 0; i < 7; i++) gpBox(g, inner, 0.046, 0.005, 0.008, 0, 0.052, -0.060 + i * 0.026);
  gpBox(g, inner, 0.005, 0.020, 0.060, 0.025, 0.014, 0.000);           // ejection port
  gpCyl(g, blued, 0.0155, 0.0155, 0.290, 18, 0, 0.018, -0.235);        // the fat barrel
  gpCyl(g, steel, 0.0270, 0.0270, 0.200, 14, 0, 0.018, -0.200);        // ventilated shroud
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) gpBox(g, inner, 0.004, 0.012, 0.020, s * 0.0272, 0.018, -0.130 - i * 0.034);
  gpCyl(g, steel, 0.0185, 0.0185, 0.026, 16, 0, 0.018, -0.378);        // muzzle brake
  gpBox(g, steel, 0.054, 0.020, 0.040, 0, 0.018, -0.092);              // front block
  gpPart(g, 'magazine', () => {                                         // twelve shells in a box
    gpBox(g, poly, 0.042, 0.104, 0.086, 0, -0.060, -0.030);
    for (let i = 0; i < 4; i++) gpBox(g, red, 0.036, 0.014, 0.078, 0, -0.028 - i * 0.022, -0.030);
    gpBox(g, brass, 0.036, 0.005, 0.078, 0, -0.114, -0.030);
  }, { x: 0, y: -0.060, z: -0.030 });
  gpBox(g, poly, 0.032, 0.090, 0.040, 0, -0.078, 0.084, 0.25);        // grip
  gpBox(g, poly, 0.040, 0.054, 0.140, 0, 0.004, 0.205);                // stock
  gpBox(g, steel, 0.044, 0.060, 0.010, 0, 0.004, 0.278);               // butt plate
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0034, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI / 2, -0.4); guard.position.set(0, -0.038, 0.040); g.add(guard);
  gpBox(g, bright, 0.005, 0.015, 0.005, 0, -0.030, 0.040, 0.2);
  gpReflexSight(g, 0, 0.062, -0.040, 0.046);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.018, -0.410); g.add(flash);
  g._flash = flash; g._kickZ = 0.030; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildTwinBurst() {
  // 🔫 TWIN BURST: a stubby over-under pistol -- a semi shotgun. Two stacked barrels, each with a flared choke, in a squared-off block; the two shots of a burst leave
  // from the top and bottom barrel in turn. Hands, grip and magazine sit where the pistol's do.
  const g = new THREE.Group();
  const steel = gpFinish(0x3a424b, .43, .78, 'steel'), blued = gpFinish(0x2c333b, .31, .86, 'steel');
  const bright = gpFinish(0x9aa2aa, .17, .93, 'steel'), grip = gpFinish(0x20262b, .76, 0, 'polymer');
  const inner = GUN_MATS.inner();
  const brass = new THREE.MeshPhongMaterial({ color: 0xc89a3c, shininess: 120, specular: 0xffe9a8 });
  const orange = new THREE.MeshPhongMaterial({ color: 0xe0782a, shininess: 70, specular: 0xffc080 });
  gpBox(g, blued, 0.032, 0.040, 0.150, 0, 0.018, -0.040);                  // the barrel block
  gpBox(g, inner, 0.033, 0.006, 0.130, 0, 0.040, -0.046);                  // vent rib
  gpBox(g, orange, 0.034, 0.044, 0.010, 0, 0.018, -0.100);                 // a band round the block
  gpBox(g, inner, 0.0332, 0.004, 0.090, 0, 0.018, -0.030);                 // the seam between the two barrels' housings
  for (const y of [0.028, 0.008]) {
    gpCyl(g, bright, 0.0092, 0.0092, 0.040, 12, 0, y, -0.130);
    gpCyl(g, steel, 0.0092, 0.0138, 0.020, 12, 0, y, -0.158);              // the flared choke
    gpCyl(g, inner, 0.0108, 0.0108, 0.002, 12, 0, y, -0.1685);             // the bore
  }
  gpBox(g, steel, 0.024, 0.026, 0.100, 0, -0.004, -0.020);                 // frame
  gpBox(g, brass, 0.004, 0.008, 0.006, 0, 0.046, -0.108);                  // front bead
  gpBox(g, inner, 0.012, 0.005, 0.008, 0, 0.044, 0.030);                   // rear notch
  gpContouredPart(g, steel, [[.030, -.014], [.047, -.025], [.051, -.048], [.057, -.076], [.056, -.103], [.047, -.112], [.030, -.112], [.020, -.086], [.014, -.052], [.012, -.018]], .026, 0, .008);
  [-0.014, 0.014].forEach(x => {
    gpContouredPart(g, grip, [[.030, -.033], [.044, -.038], [.048, -.064], [.047, -.094], [.034, -.098], [.025, -.072], [.022, -.048]], .004, x, .005);
    gpBox(g, orange, 0.0012, 0.006, 0.014, Math.sign(x) * 0.0172, -0.040, 0.036);
  });
  gpPart(g, 'magazine', () => {
    gpBox(g, blued, .018, .065, .020, 0, -.078, .035, -.20);
    gpBox(g, orange, .024, .007, .026, 0, -.112, .042, -.20);
  }, { x: 0, y: -.045, z: .028 });
  const guard = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.003, 6, 12, Math.PI * 1.05), steel);
  guard.rotation.set(0, Math.PI / 2, -0.35); guard.position.set(0, -0.026, 0.000); g.add(guard);
  gpBox(g, bright, 0.004, 0.013, 0.004, 0, -0.020, 0.000, 0.2);            // trigger
  gpBox(g, steel, 0.022, 0.014, 0.018, 0, 0.030, 0.038, -0.25);            // beavertail
  gpBox(g, bright, 0.005, 0.006, 0.020, 0.013, 0.012, 0.026);              // thumb safety
  const fl = [0.028, 0.008].map(y => { const f = makeMuzzleFlash(); f.position.set(0, y, -0.172); g.add(f); return f; });
  let alt = false;
  g._flash = fl[0]; g._shotPose = () => (alt = !alt) ? fl[0] : fl[1];       // each bullet of a burst comes out of the other barrel
  g._kickZ = 0.014; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildPhaseRifle() {
  // 🌀 Phase Rifle. A pearl-and-graphite carbine with three glowing phase coils round the barrel. The coils hum cyan; when you
  // press E they shift to violet and pulse, and every round goes through the walls.
  const g = new THREE.Group();
  const hull = new THREE.MeshPhongMaterial({ color: 0x4a5568, shininess: 120, specular: 0x9fb0c8 });
  const dark = new THREE.MeshPhongMaterial({ color: 0x2c323c, shininess: 60, specular: 0x4a5668 });
  const pearl = new THREE.MeshPhongMaterial({ color: 0xdfe8ef, shininess: 160, specular: 0xffffff });
  const glow = new THREE.MeshBasicMaterial({ color: 0x66f0ff });
  const glowSoft = new THREE.MeshBasicMaterial({ color: 0x66f0ff, transparent: true, opacity: 0.55, depthWrite: false });
  gpBox(g, hull, 0.050, 0.068, 0.300, 0, 0, -0.010);                  // receiver
  gpBox(g, pearl, 0.052, 0.018, 0.200, 0, 0.037, -0.035);              // the pearl top plate
  gpBox(g, dark, 0.034, 0.040, 0.230, 0, 0.004, -0.270);               // barrel shroud
  gpCyl(g, dark, 0.011, 0.011, 0.130, 12, 0, 0.004, -0.430);           // the barrel inside the coils
  const rings = [-0.250, -0.300, -0.350, -0.400].map(z => {            // the phase coils
    const m = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0045, 8, 20), glow); m.position.set(0, 0.004, z); g.add(m); return m;
  });
  gpCyl(g, glow, 0.0065, 0.0065, 0.016, 10, 0, 0.004, -0.500);         // the emitter tip
  gpBox(g, hull, 0.040, 0.066, 0.150, 0, -0.012, 0.215);               // stock
  gpBox(g, pearl, 0.042, 0.016, 0.150, 0, 0.032, 0.215);
  gpBox(g, dark, 0.030, 0.090, 0.040, 0, -0.080, 0.075, 0.25);         // grip
  gpPart(g, 'magazine', () => {                                         // a glowing cell for a magazine
    gpBox(g, dark, 0.036, 0.100, 0.054, 0, -0.082, -0.030);
    gpBox(g, glowSoft, 0.026, 0.078, 0.032, 0, -0.082, -0.030);
  });
  gpReflexSight(g, 0, 0.062, -0.040, 0.046);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.004, -0.520); g.add(flash);
  g._flash = flash; g._kickZ = 0.022; g._greebled = true; g._handDetailed = true;
  g._tick = (dt, now) => {
    const on = !!abilityBuff && abilityBuff.weaponId === 'phase_rifle' && Date.now() < abilityBuff.endTime;
    const c = on ? 0xc47bff : 0x66f0ff;
    glow.color.setHex(c); glowSoft.color.setHex(c);
    rings.forEach((r, i) => r.scale.setScalar(1 + (on ? 0.18 : 0.06) * Math.sin(now * (on ? 14 : 4) + i * 1.3)));
  };
  g.position.set(0.11, -0.10, -0.24); return g;
}

function buildChronoPistol() {
  // ⏳ Chrono Pistol (admin). A graphite sidearm with a brass-ringed clock set into the slide, a glass-blue seam down its side
  // and a hand that ticks round; press E and the hand whirls backwards while you rewind.
  const g = new THREE.Group();
  const slide = new THREE.MeshPhongMaterial({ color: 0x4a515f, shininess: 140, specular: 0xa8b4c8 });
  const dark = new THREE.MeshPhongMaterial({ color: 0x2e323b, shininess: 50, specular: 0x4a5058 });
  const gold = new THREE.MeshPhongMaterial({ color: 0xd8b048, shininess: 180, specular: 0xfff0b0 });
  const face = new THREE.MeshPhongMaterial({ color: 0xf4f1e6, shininess: 80, specular: 0xffffff });
  const ink = new THREE.MeshBasicMaterial({ color: 0x15171a });
  const glow = new THREE.MeshBasicMaterial({ color: 0x7af4ff });
  gpBox(g, slide, 0.034, 0.040, 0.200, 0, 0.012, -0.050);              // slide
  gpBox(g, dark, 0.030, 0.034, 0.150, 0, -0.016, -0.040);              // frame
  for (const s of [-1, 1]) gpBox(g, glow, 0.002, 0.004, 0.150, s * 0.0175, 0.012, -0.060);   // the glass-blue seam
  gpCyl(g, gold, 0.0085, 0.0085, 0.040, 12, 0, 0.012, -0.160);         // the brass muzzle ring
  gpBox(g, dark, 0.030, 0.085, 0.040, 0, -0.065, 0.040, 0.22);         // grip
  gpPart(g, 'magazine', () => gpBox(g, dark, 0.026, 0.060, 0.034, 0, -0.092, 0.030));
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.004, 22), face); dial.position.set(0, 0.0325, 0.012); g.add(dial);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0027, 8, 22), gold); bezel.rotation.x = Math.PI / 2; bezel.position.set(0, 0.0335, 0.012); g.add(bezel);
  for (let i = 0; i < 12; i++) {                                         // twelve ticks round the face
    const a = i / 12 * Math.PI * 2, m = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.0008, i % 3 === 0 ? 0.0050 : 0.0030), ink);
    m.position.set(Math.sin(a) * 0.0148, 0.0348, 0.012 - Math.cos(a) * 0.0148); m.rotation.y = a; g.add(m);
  }
  const hand = new THREE.Group(); hand.position.set(0, 0.0352, 0.012); hand.userData.eqFx = true; g.add(hand);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0010, 0.0150), glow); arm.position.z = -0.0065; hand.add(arm);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.0020, 6, 5), gold); hand.add(pin);
  gpBox(g, dark, 0.006, 0.010, 0.010, 0, 0.037, -0.140);               // front sight
  gpBox(g, dark, 0.020, 0.008, 0.008, 0, 0.034, 0.045);                // rear sight
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.200); g.add(flash);
  g._flash = flash; g._kickZ = 0.030; g._greebled = true; g._handDetailed = true;
  g._tick = (dt, now) => {
    const rewinding = Date.now() - (abilityCDs.chrono_pistol || 0) < 900;
    hand.rotation.y = rewinding ? hand.rotation.y + dt * 40 : -Math.floor(now * 2) * (Math.PI * 2 / 60);   // forward tick, whirling back in a rewind
  };
  g.position.set(0.11, -0.10, -0.24); return g;
}

function buildOmegaPistol() {
  const g=new THREE.Group(),dark=GUN_MATS.inner(),chrome=GUN_MATS.bright();
  const red=new THREE.MeshBasicMaterial({color:0xff3344});
  gpBox(g,chrome,.066,.065,.19,0,.015,-.025);
  gpBox(g,dark,.070,.016,.15,0,.054,-.015);
  gpCyl(g,dark,.022,.022,.045,12,0,.015,-.135);
  gpBox(g,dark,.042,.105,.058,0,-.060,.045,.23);
  for(const side of [-1,1])gpBox(g,red,.004,.018,.065,side*.035,.014,.01);
  gpBox(g,chrome,.012,.016,.012,0,.062,-.098);
  const flash=makeMuzzleFlash();flash.position.set(0,.015,-.165);g.add(flash);g._flash=flash;
  g._kickZ=.018;g._greebled=true;g._handDetailed=true;g.position.set(.12,-.1,-.25);return g;
}

function buildHellfire() {
  const g=new THREE.Group(),steel=GUN_MATS.steel(),dark=GUN_MATS.inner();
  const red=new THREE.MeshPhongMaterial({color:0x4c1418,shininess:90,specular:0xba7770});
  const glow=new THREE.MeshBasicMaterial({color:0xff731c});
  gpBox(g,red,.075,.085,.22,0,0,.015);
  gpBox(g,dark,.038,.095,.045,0,-.075,.075,.2);
  gpBox(g,dark,.064,.060,.12,0,-.012,.18);
  gpCyl(g,steel,.037,.037,.19,14,0,.015,-.18);
  for(let i=0;i<4;i++){
    gpCyl(g,red,.046,.046,.015,12,0,.015,-.10-i*.052);
    gpCyl(g,glow,.039,.039,.007,12,0,.015,-.11-i*.052);
  }
  for(const side of [-1,1]){
    gpBox(g,steel,.014,.03,.25,side*.043,.046,-.10);
    gpBox(g,glow,.005,.025,.11,side*.040,-.005,.012);
  }
  const flash=makeMuzzleFlash();flash.position.set(0,.015,-.29);g.add(flash);g._flash=flash;
  g._kickZ=.006;g._greebled=true;g._handDetailed=true;g.position.set(.12,-.1,-.29);return g;
}

// A thin missile body + fins, oriented along its own velocity every frame in
// updateJavelins. Simple on purpose — it's a fast-moving small silhouette, not
// something anyone gets a good look at.
function buildJavelinLauncher() {
  const g=new THREE.Group();
  const armor=gpFinish(0x58634c,.42,.7,'steel'),steel=gpFinish(0x82929c,.24,.9,'steel');
  const dark=gpFinish(0x172025,.65,.15,'polymer'),rubber=GUN_MATS.grip();
  const amber=new THREE.MeshBasicMaterial({color:0xffbc54});
  // A vertical six-cell launch cassette, with an independent command unit.
  gpBox(g,armor,.132,.18,.19,0,.04,-.075);
  gpBox(g,dark,.14,.022,.20,0,-.06,-.075);
  for(const x of [-.04,0,.04])for(const z of [-.12,-.045]) {
    gpCyl(g,steel,.018,.018,.15,24,x,.055,z,0);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.015,.003,8,24),steel);rim.rotation.x=-Math.PI/2;rim.position.set(x,.134,z);g.add(rim);
    gpCyl(g,dark,.012,.012,.004,20,x,.128,z,0);
  }
  gpBox(g,steel,.12,.015,.018,0,.117,-.171);
  for(const x of [-.069,.069]) {
    gpBox(g,dark,.012,.105,.12,x,.038,-.075);
    for(let i=0;i<4;i++)gpBox(g,steel,.002,.006,.07,x*1.1,.006+i*.024,-.075);
  }
  gpBox(g,armor,.08,.07,.09,.018,.015,.055);
  gpBox(g,dark,.053,.04,.008,.018,.022,.104);
  gpBox(g,amber,.042,.022,.001,.018,.025,.109);
  for(let i=0;i<3;i++)gpBox(g,dark,.004,.003,.002,.007+i*.011,.025,.11);
  gpBox(g,rubber,.038,.105,.047,.025,-.095,.045,.18);
  gpBox(g,steel,.014,.015,.05,.025,-.043,.028);
  gpBox(g,rubber,.032,.085,.035,-.045,-.087,-.11,-.12);
  gpBox(g,steel,.085,.013,.035,0,-.05,.087);
  gpBox(g,dark,.025,.08,.045,0,-.07,.095,-.16);
  gpCyl(g,steel,.003,.003,.10,12,-.063,.15,.055,0);
  gpBox(g,amber,.01,.004,.025,.069,.075,-.07);
  g._flash=makeMuzzleFlash();g._flash.position.set(0,.145,-.08);g.add(g._flash);
  g._kickZ=.012;g._greebled=true;g._handDetailed=true;g.userData.verticalLaunchCells=6;
  g.position.set(.12,-.1,-.25);return g;
}

Object.assign(CLASSIC_GUNS, {
  barrett: buildBarrett, m1911: buildM1911, glock18: buildGlock18, desert_eagle: buildDesertEagle, gau19: buildGAU19, m134: buildM134,
  hkmp7: buildHKMP7, p90_spec: buildP90Spec, five_seven: buildFiveSeven, mauser: buildMauser, sawed_off: buildSawedOff,
  snub_revolver: buildSnubRevolver, duelist_pistol: buildDuelistPistol, auto_revolver: buildAutoRevolver, machine_revolver: buildMachineRevolver,
  nail_gun: buildNailGun, amr: buildAMR, air_rifle: buildAirRifle, twin_ar: buildTwinAR, harpoon_gun: buildHarpoonGun, dart_gun: buildDartGun,
  gravity_launcher: buildGravityLauncher, potato_cannon: buildPotatoCannon, mortar_rifle: buildMortarRifle, swarm_rifle: buildSwarmRifle,
  foam_cannon: buildFoamCannon, mk44: buildMK44, laser_pointer: buildLaserPointer, m4a1_arena: buildM4A1,
  // (some of these are in public/game.js: a skin or a look of today uses them)
  ak20: () => buildAK20(true), sg8: buildSG8, srx: () => buildSRX(true), burst: buildBurstRifle, grenade_launcher: buildGrenadeLauncher, hand_cannon: buildHandCannon,
  mmg: buildMMG, machine_pistol: buildMachinePistol, xm7: buildXM7, mg42: buildMG42, continuum: buildContinuum, railgun: buildRailgun,
  flamethrower: buildFlamethrower, freeze_gun: buildFreezeGun, bazooka: buildBazooka, m12: buildM12, asmg9: buildASMG9, cycler: buildCycler,
  gatecrasher: buildGatecrasher, chain_gun: buildChainGun, crossbow: buildCrossbow, flare: buildFlare, taser: buildTaser,
  phase_rifle: buildPhaseRifle, hellfire: buildHellfire, omega_pistol: buildOmegaPistol, chrono_pistol: buildChronoPistol, slingshot: buildSlingshot,
  traffic_cone: buildTrafficCone, cream_pie: buildCreamPie, boombow: buildBoombow, twin_burst: buildTwinBurst, gunslinger: buildGunslinger,
  gravity_cannon: buildGravityCannon, javelin_launcher: buildJavelinLauncher,
});
