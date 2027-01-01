// 🔫 WHAT EVERY WEAPON OF THE GAME LOOKS LIKE: guns, melee weapons, utilities, as they come (the skins are in looks-skins.js).
//
// Fetched a moment after the first screen (packs.js 'guns', looks.js). Each buildX() gives back a THREE.Group drawn at the origin, muzzle towards -Z,
// with `_flash` where the shot leaves it. Which weapon uses which: GUN_BUILDERS, MELEE_BUILDERS and SUPPORT_BUILDERS in game.js, one row a weapon,
// in the order of WEAPONS, MELEE_ITEMS and SUPPORT_ITEMS. What they share (barrels, grips, sights, steel): gun-parts.js.
// This file only draws. A price, a name, a number that matters in a match belongs in game.js, which runs before it.

function buildBoomstick() {
  // 🔫 An old full-length over-under, held together with a leather cuff and tape over a cracked forend.
  const { g, steel, blued, bright, wood, inner } = gunKit();
  const leather = gpPaint(0x5a3a24, 26, 0x7a5a3e);
  const tape    = gpPaint(0x2e2f31, 18, 0x4c4e52);
  gpBox(g, steel, 0.044, 0.062, 0.100, 0, 0.008, 0.048);            // action
  gpBox(g, inner, 0.045, 0.006, 0.084, 0, 0.036, 0.048);
  gpBox(g, bright, 0.010, 0.012, 0.032, 0, 0.044, 0.070, 0, 0.30);  // top lever
  // Both barrels and everything taped to them break as one.
  gpPart(g, 'main', () => {
    // Over-under barrels.
    [0.032, -0.004].forEach(y => {
      gpCyl(g, blued, 0.0160, 0.0160, 0.320, 14, 0, y, -0.156);
      gpCyl(g, inner, 0.0120, 0.0120, 0.012, 12, 0, y, -0.312);
    });
    gpBox(g, blued, 0.010, 0.040, 0.310, 0, 0.014, -0.152);           // side ribs
    gpCyl(g, steel, 0.0230, 0.0230, 0.020, 14, 0, 0.014, -0.310, Math.PI/2, 0);
    for (let i = 0; i < 3; i++) gpBox(g, tape, 0.038, 0.052, 0.014, 0, 0.014, -0.230 - i * 0.026); // tape wrap
  }, { x: 0, y: 0.000, z: -0.002 });
  // Cracked wooden forend and the full stock.
  gpPlate(g, wood, [[-0.024,0.014],[-0.008,0.032],[-0.148,0.030],[-0.162,0.010],[-0.146,-0.014],[-0.022,-0.014]], 0.042, 0);
  gpBox(g, inner, 0.043, 0.006, 0.090, 0, 0.016, -0.096, 0, 0, 0.05); // the crack
  gpPlate(g, wood, [[0.090,-0.026],[0.114,0.010],[0.242,0.014],[0.268,-0.012],[0.262,-0.062],[0.146,-0.070],[0.114,-0.052]], 0.042, 0);
  gpBox(g, leather, 0.044, 0.056, 0.030, 0, -0.024, 0.130, 0.10);   // wrist cuff
  [-1, 1].forEach(sd => gpCyl(g, bright, 0.0045, 0.0045, 0.008, 8, sd * 0.020, -0.030, 0.130, 0, Math.PI/2)); // rivets
  gpBox(g, leather, 0.044, 0.052, 0.012, 0, -0.020, 0.272, 0.10);   // butt pad
  // Twin triggers, hammers.
  [-0.010, 0.010].forEach(x => gpBox(g, bright, 0.008, 0.024, 0.014, x, 0.048, 0.088, -0.45));
  gpGuard(g, steel, -0.028, 0.058, { r: 0.021 });
  [0.048, 0.066].forEach(z => gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.018, z, 0.2));
  gpBox(g, bright, 0.005, 0.012, 0.006, 0, 0.052, -0.294);          // bead sight
  return gpDone(g, { muzzle: [0.014, -0.330], kick: 0.040, held: HELD_PISTOL });
}

function buildSignalPistol() {
  // 🎆 An antique brass flare gun that breaks open, with a huge bore.
  const { g, steel, bright, inner, wood } = gunKit();
  const brass = gpPaint(0x9a7a34, 130, 0xe0c98a);
  // Barrel breaks on the hinge pin below it; the frame stays where it is.
  gpPart(g, 'main', () => {
    gpCyl(g, brass, 0.026, 0.026, 0.150, 16, 0, 0.026, -0.062);       // fat barrel
    gpCyl(g, inner, 0.0195, 0.0195, 0.020, 14, 0, 0.026, -0.128);     // the big bore
    gpCyl(g, brass, 0.029, 0.029, 0.010, 16, 0, 0.026, -0.134);       // muzzle ring
    for (let i = 0; i < 3; i++) gpCyl(g, inner, 0.0265, 0.0265, 0.006, 16, 0, 0.026, -0.100 + i * 0.032);
    gpBox(g, brass, 0.030, 0.028, 0.046, 0, 0.026, 0.026);            // breech block
  }, { x: 0, y: 0.006, z: 0.006 });
  gpCyl(g, bright, 0.0060, 0.0060, 0.036, 10, 0, 0.006, 0.006, 0, Math.PI/2); // hinge pin
  gpBox(g, bright, 0.008, 0.014, 0.020, -0.017, 0.034, 0.030);      // barrel latch
  gpPart(g, 'main', () => {
    gpBox(g, brass, 0.010, 0.010, 0.030, 0, 0.046, -0.058);           // sight rib
    gpBox(g, bright, 0.004, 0.010, 0.005, 0, 0.054, -0.126);          // bead
  }, { x: 0, y: 0.006, z: 0.006 });
  // Frame, spur hammer, trigger, wooden grip.
  gpBox(g, steel, 0.026, 0.026, 0.070, 0, 0.000, 0.028);
  gpBox(g, bright, 0.012, 0.026, 0.018, 0, 0.038, 0.060, -0.40);    // spur hammer
  gpCyl(g, inner, 0.0042, 0.0042, 0.014, 8, 0, 0.044, 0.062, 0, Math.PI/2);
  gpTrigger(g, brass, bright, -0.024, 0.024, { r: 0.019 });
  gpPlate(g, wood, [[0.038,-0.008],[0.070,-0.022],[0.074,-0.096],[0.044,-0.110],[0.020,-0.048],[0.018,-0.012]], 0.038, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.040, 0.004, 0.026, 0, -0.026 - i * 0.018, 0.040 + i * 0.006, 0.28);
  gpBox(g, brass, 0.036, 0.014, 0.032, 0, -0.104, 0.058, 0.24);     // butt cap
  return gpDone(g, { muzzle: [0.026, -0.150], kick: 0.020, flash: gpFlashBall(0xff5522, 0.034), held: HELD_PISTOL });
}

function buildFlechette() {
  // 🔫 Fires bundles of darts: a wide flat magazine with the darts to be seen in its window.
  const { g, steel, blued, bright, poly, grip, inner } = gunKit();
  gpBox(g, poly, 0.040, 0.052, 0.190, 0, 0.014, 0.040);
  gpBox(g, inner, 0.041, 0.006, 0.170, 0, 0.038, 0.040);
  gpBox(g, inner, 0.005, 0.024, 0.060, 0.021, 0.016, 0.010);
  gpBox(g, bright, 0.018, 0.010, 0.026, -0.022, 0.026, 0.062);      // side charging handle
  // Wide flat magazine with the darts showing through a cut-out window.
  gpBox(g, steel, 0.062, 0.024, 0.050, 0, -0.024, -0.010);          // magwell
  gpBox(g, poly, 0.058, 0.078, 0.044, 0, -0.076, -0.010);
  gpBox(g, inner, 0.060, 0.056, 0.010, 0, -0.070, -0.032);          // window
  for (let i = 0; i < 7; i++) gpCyl(g, bright, 0.0032, 0.0032, 0.040, 6, -0.024 + i * 0.008, -0.056, -0.010);
  for (let i = 0; i < 7; i++) gpCyl(g, bright, 0.0032, 0.0032, 0.040, 6, -0.024 + i * 0.008, -0.080, -0.010);
  gpBox(g, poly, 0.060, 0.010, 0.046, 0, -0.120, -0.010);
  // Slotted heat shroud over the barrel.
  gpCyl(g, steel, 0.024, 0.024, 0.220, 16, 0, 0.010, -0.180);
  for (let i = 0; i < 6; i++) {
    const z = -0.096 - i * 0.030;
    [-1, 1].forEach(sd => gpBox(g, inner, 0.006, 0.020, 0.018, sd * 0.022, 0.010, z));
    gpBox(g, inner, 0.016, 0.006, 0.018, 0, 0.032, z);
  }
  gpCyl(g, blued, 0.0090, 0.0090, 0.070, 12, 0, 0.010, -0.300);
  gpBox(g, steel, 0.026, 0.024, 0.030, 0, 0.010, -0.322);           // dart guide
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.028, 0.005, 0.008, 0, 0.024, -0.316 - i * 0.012);
  gpCyl(g, inner, 0.0058, 0.0058, 0.012, 12, 0, 0.010, -0.338);
  // Rail, grip, stock.
  gpBox(g, blued, 0.022, 0.008, 0.190, 0, 0.046, 0.020);
  for (let i = 0; i < 8; i++) gpBox(g, inner, 0.024, 0.005, 0.006, 0, 0.050, -0.056 + i * 0.022);
  gpGrip(g, grip, 0.048, -0.026);
  gpTrigger(g, poly, bright, -0.038, 0.038);
  gpCyl(g, steel, 0.013, 0.013, 0.110, 12, 0, 0.014, 0.176);
  gpBox(g, poly, 0.036, 0.046, 0.080, 0, 0.010, 0.208);
  gpBox(g, inner, 0.038, 0.048, 0.012, 0, 0.010, 0.252, 0.08);
  return gpDone(g, { muzzle: [0.010, -0.352], kick: 0.010 });
}

function buildPlasmaCarbine() {
  // 🔫 A glowing cell of plasma in a cage, three focusing rings and cooling fins.
  const { g, steel, bright, inner, grip, poly } = gunKit();
  const shell = gpPaint(0x33414e, 104, 0xa8bccc);
  const glow  = gpGlow(0x46e8c8);
  const cell  = gpPaint(0x46e8c8, 150, 0xffffff, { transparent: true, opacity: 0.55 });
  gpBox(g, shell, 0.040, 0.052, 0.180, 0, 0.014, 0.040);
  gpBox(g, inner, 0.041, 0.006, 0.160, 0, 0.038, 0.040);
  for (let i = 0; i < 7; i++) gpBox(g, steel, 0.048, 0.024, 0.006, 0, 0.042, -0.010 + i * 0.018);  // cooling fins
  // Containment cell in the middle, plasma visible inside it.
  gpCyl(g, steel, 0.024, 0.024, 0.014, 16, 0, 0.008, -0.036);
  gpCyl(g, cell, 0.021, 0.021, 0.088, 16, 0, 0.008, -0.086);
  gpCyl(g, glow, 0.012, 0.012, 0.070, 12, 0, 0.008, -0.086);
  gpCyl(g, steel, 0.024, 0.024, 0.014, 16, 0, 0.008, -0.136);
  [-1, 1].forEach(sd => gpBox(g, steel, 0.006, 0.030, 0.096, sd * 0.021, 0.008, -0.086)); // cell cage
  gpBox(g, steel, 0.020, 0.006, 0.096, 0, 0.028, -0.086);
  // Vented barrel shroud with focusing rings.
  gpCyl(g, shell, 0.019, 0.019, 0.140, 14, 0, 0.008, -0.212);
  for (let i = 0; i < 3; i++) {
    gpCyl(g, bright, 0.027, 0.027, 0.012, 16, 0, 0.008, -0.170 - i * 0.048);
    gpCyl(g, glow, 0.021, 0.021, 0.004, 16, 0, 0.008, -0.170 - i * 0.048);
  }
  for (let i = 0; i < 4; i++) [-1, 1].forEach(sd => gpBox(g, inner, 0.005, 0.014, 0.014, sd * 0.018, 0.008, -0.190 - i * 0.024));
  gpCyl(g, inner, 0.0110, 0.0110, 0.012, 12, 0, 0.008, -0.278);
  // Power conduits from the cell back into the receiver.
  [-1, 1].forEach(sd => {
    gpCyl(g, bright, 0.0055, 0.0055, 0.120, 8, sd * 0.024, -0.012, -0.040, 0.16, 0);
    for (let i = 0; i < 3; i++) gpBox(g, inner, 0.008, 0.008, 0.008, sd * 0.024, -0.012, -0.080 + i * 0.038);
  });
  // Magazine-style power cell, grip, stock, optic.
  gpBox(g, poly, 0.030, 0.024, 0.050, 0, -0.024, 0.000);
  gpBox(g, shell, 0.026, 0.080, 0.046, 0, -0.076, 0.000);
  for (let i = 0; i < 4; i++) gpBox(g, glow, 0.028, 0.006, 0.014, 0, -0.048 - i * 0.020, 0.000);
  gpGrip(g, grip, 0.048, -0.024);
  gpTrigger(g, poly, bright, -0.036, 0.038);
  gpBox(g, poly, 0.038, 0.046, 0.124, 0, 0.010, 0.179);                 // the stock block starts inside the body
  gpBox(g, inner, 0.040, 0.048, 0.012, 0, 0.010, 0.246, 0.08);
  gpBox(g, steel, 0.028, 0.024, 0.064, 0, 0.066, 0.036);
  gpBox(g, glow, 0.018, 0.012, 0.004, 0, 0.066, 0.068);
  return gpDone(g, { muzzle: [0.008, -0.292], kick: 0.010, flash: gpFlashBall(0x7dffe4, 0.026) });
}

function buildArcRifle() {
  // ⚡ A Tesla gun: a wound coil for a barrel, two horns with an arc between them, vacuum tubes on top.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell   = gpPaint(0x39424c, 100, 0xa6b4c2);
  const copper  = gpPaint(0xa9622c, 140, 0xf0b077);
  const ceramic = gpPaint(0xd8d2c0, 60, 0xf4f0e4);
  const arcMat  = gpGlow(0xa8ddff);
  gpBox(g, shell, 0.038, 0.050, 0.180, 0, 0.012, 0.050);
  gpBox(g, inner, 0.039, 0.006, 0.160, 0, 0.034, 0.050);
  // Wound transformer coil in place of a barrel.
  gpCyl(g, ceramic, 0.020, 0.020, 0.200, 14, 0, 0.010, -0.150);
  for (let i = 0; i < 16; i++) {
    gpRing(g, copper, 0.023, 0.0034, [5, 12], 0, 0.010, -0.244 + i * 0.0125, 0, Math.PI / 2);
  }
  [-0.052, -0.246].forEach(z => gpCyl(g, ceramic, 0.030, 0.030, 0.014, 16, 0, 0.010, z));
  gpCyl(g, copper, 0.0060, 0.0060, 0.150, 8, 0.024, 0.032, -0.150);   // primary lead
  // Horn electrodes, and the arc climbing between them.
  [-1, 1].forEach(sd => {
    gpCyl(g, bright, 0.0075, 0.0075, 0.090, 10, sd * 0.024, 0.026, -0.296, 0.24, sd * 0.30);
    gpCyl(g, bright, 0.0110, 0.0110, 0.014, 10, sd * 0.032, 0.050, -0.336);
    gpCyl(g, ceramic, 0.014, 0.014, 0.026, 12, sd * 0.024, 0.006, -0.262);
  });
  for (let i = 0; i < 4; i++) {
    const w = 0.048 - i * 0.010;
    gpBox(g, arcMat, w, 0.003, 0.003, ((i % 2) - 0.5) * 0.008, 0.028 + i * 0.008, -0.300 - i * 0.010, 0, 0, ((i % 2) - 0.5) * 0.5);
  }
  // Vacuum tubes along the top spine.
  for (let i = 0; i < 3; i++) {
    gpCyl(g, ceramic, 0.011, 0.011, 0.008, 12, 0, 0.044, -0.010 + i * 0.038);
    gpCyl(g, arcMat, 0.0085, 0.0085, 0.026, 12, 0, 0.062, -0.010 + i * 0.038);
    gpCyl(g, bright, 0.011, 0.011, 0.008, 12, 0, 0.078, -0.010 + i * 0.038);
  }
  gpBox(g, steel, 0.030, 0.008, 0.140, 0, 0.040, 0.020);
  // Capacitor pack, grip, stock.
  gpCyl(g, steel, 0.020, 0.020, 0.070, 14, 0, -0.032, 0.010, 0, Math.PI/2);
  gpCyl(g, inner, 0.0205, 0.0205, 0.008, 14, 0.037, -0.032, 0.010, 0, Math.PI/2);
  gpCyl(g, copper, 0.0060, 0.0060, 0.024, 8, 0, -0.012, 0.010);
  gpGrip(g, grip, 0.056, -0.022);
  gpTrigger(g, shell, bright, -0.034, 0.046);
  gpBox(g, shell, 0.036, 0.044, 0.116, 0, 0.008, 0.187);                // the stock block starts inside the body
  gpBox(g, inner, 0.038, 0.046, 0.012, 0, 0.008, 0.250, 0.08);
  return gpDone(g, { muzzle: [0.032, -0.352], kick: 0.012, flash: gpFlashBall(0xc8ecff, 0.030) });
}

function buildCoilgun() {
  // 🔫 Six coils along a rail, each with its capacitor, and lights that step up toward the muzzle.
  const { g, steel, bright, inner, grip, poly } = gunKit();
  const copper = gpPaint(0xa9622c, 140, 0xf0b077);
  const glow   = gpGlow(0xffb14a);
  gpBox(g, poly, 0.038, 0.048, 0.170, 0, 0.014, 0.058);
  gpBox(g, inner, 0.039, 0.006, 0.150, 0, 0.036, 0.058);
  // Rail with six coils and their capacitor cans.
  gpBox(g, steel, 0.024, 0.022, 0.360, 0, 0.012, -0.150);
  gpBox(g, inner, 0.010, 0.008, 0.350, 0, 0.024, -0.150);           // slug channel
  for (let i = 0; i < 6; i++) {
    const z = -0.030 - i * 0.056;
    for (let t = 0; t < 4; t++) {
      gpRing(g, copper, 0.020, 0.0038, [5, 12], 0, 0.012, z - 0.012 + t * 0.008, 0, Math.PI / 2);
    }
    gpCyl(g, steel, 0.012, 0.012, 0.040, 12, 0, -0.020, z, 0, 0);
    gpCyl(g, inner, 0.0125, 0.0125, 0.006, 12, 0, -0.038, z, 0, 0);
    gpCyl(g, copper, 0.0042, 0.0042, 0.020, 8, 0, -0.004, z, 0, 0);
    gpBox(g, i < 4 ? glow : inner, 0.008, 0.006, 0.020, 0.014, 0.028, z);   // charge step
  }
  gpBox(g, copper, 0.008, 0.008, 0.340, -0.014, -0.018, -0.150);    // bus bar
  gpCyl(g, steel, 0.024, 0.024, 0.020, 16, 0, 0.012, -0.348);       // muzzle collar
  gpCyl(g, inner, 0.0105, 0.0105, 0.014, 12, 0, 0.012, -0.354);
  // Slug magazine with the steel slugs visible.
  gpBox(g, poly, 0.028, 0.024, 0.048, 0, -0.020, -0.004);
  gpBox(g, poly, 0.024, 0.076, 0.044, 0, -0.070, -0.004);
  for (let i = 0; i < 5; i++) gpCyl(g, bright, 0.0072, 0.0072, 0.022, 8, 0, -0.044 - i * 0.016, -0.004, 0, Math.PI/2);
  gpBox(g, poly, 0.026, 0.010, 0.046, 0, -0.112, -0.004);
  // Grip, trigger, stock, optic.
  gpGrip(g, grip, 0.056, -0.022);
  gpTrigger(g, poly, bright, -0.034, 0.046);
  gpBox(g, poly, 0.036, 0.044, 0.120, 0, 0.010, 0.191);                 // the stock block starts inside the body
  gpBox(g, inner, 0.038, 0.046, 0.012, 0, 0.010, 0.256, 0.08);
  gpBox(g, steel, 0.026, 0.022, 0.060, 0, 0.062, 0.048);
  gpBox(g, glow, 0.016, 0.010, 0.004, 0, 0.062, 0.078);
  return gpDone(g, { muzzle: [0.012, -0.374], kick: 0.022, flash: gpFlashBall(0xffd48a, 0.024) });
}

function buildBurstCannon() {
  // 🔫 Three barrels in a triangle that fire together, the recoil spring over the receiver, a squat drum.
  const { g, steel, blued, bright, poly, grip, inner } = gunKit();
  gpBox(g, poly, 0.062, 0.064, 0.190, 0, 0.010, 0.060);
  gpBox(g, inner, 0.063, 0.008, 0.170, 0, 0.042, 0.060);
  gpBox(g, inner, 0.006, 0.028, 0.060, 0.032, 0.012, 0.030);
  // Three barrels in a triangle, in a common shroud.
  gpCyl(g, steel, 0.040, 0.040, 0.050, 16, 0, 0.010, -0.058);
  const bore = [[0, 0.026], [-0.024, -0.014], [0.024, -0.014]];
  bore.forEach(([bx, by]) => {
    gpCyl(g, blued, 0.0115, 0.0115, 0.250, 12, bx, 0.010 + by, -0.200);
    gpCyl(g, steel, 0.0155, 0.0155, 0.024, 12, bx, 0.010 + by, -0.312);
    gpCyl(g, inner, 0.0072, 0.0072, 0.012, 12, bx, 0.010 + by, -0.320);
  });
  [-0.140, -0.240].forEach(z => {
    gpCyl(g, steel, 0.042, 0.042, 0.016, 16, 0, 0.010, z);
    for (let i = 0; i < 3; i++) gpBox(g, inner, 0.010, 0.028, 0.018, Math.cos(i / 3 * Math.PI * 2 + 0.5) * 0.030, 0.010 + Math.sin(i / 3 * Math.PI * 2 + 0.5) * 0.030, z);
  });
  // Recoil spring over the receiver.
  for (let i = 0; i < 9; i++) {
    gpRing(g, bright, 0.014, 0.0036, [5, 12], 0, 0.056, -0.012 + i * 0.016, 0, Math.PI / 2);
  }
  gpCyl(g, steel, 0.008, 0.008, 0.170, 10, 0, 0.056, 0.056);
  // Drum of linked rounds under the receiver.
  gpCyl(g, poly, 0.052, 0.052, 0.052, 18, 0, -0.048, 0.030, 0, Math.PI/2);
  gpCyl(g, inner, 0.038, 0.038, 0.054, 14, 0, -0.048, 0.030, 0, Math.PI/2);
  for (let i = 0; i < 8; i++) gpCyl(g, bright, 0.0060, 0.0060, 0.026, 8, Math.cos(i / 8 * Math.PI * 2) * 0.044, -0.048 + Math.sin(i / 8 * Math.PI * 2) * 0.044, 0.030, 0, Math.PI/2);
  gpBox(g, steel, 0.040, 0.028, 0.030, 0, -0.014, 0.030);
  // Grips, trigger, shoulder brace.
  gpPlate(g, grip, [[0.086,-0.026],[0.114,-0.040],[0.118,-0.114],[0.088,-0.128],[0.066,-0.066],[0.064,-0.032]], 0.036, 0);
  gpTrigger(g, poly, bright, -0.038, 0.054, { r: 0.021, w: 0.006 });
  gpBox(g, poly, 0.026, 0.050, 0.028, 0, -0.052, -0.086, -0.24);
  [-0.016, 0.016].forEach(x => gpBox(g, steel, 0.007, 0.007, 0.100, x, 0.012, 0.190));
  gpBox(g, poly, 0.060, 0.058, 0.014, 0, 0.012, 0.244, 0.08);
  return gpDone(g, { muzzle: [0.036, -0.336], kick: 0.028 });
}

function buildSmartSMG() {
  // 🔫 Mostly sensor: a wide head with three lenses, a small screen turned to the shooter, and a plain SMG under it.
  const { g, steel, blued, bright, poly, grip, inner } = gunKit();
  const glow  = gpGlow(0x59ffb0);
  const glass = gpPaint(0x1b3a48, 170, 0xbfe8ff);
  gpBox(g, poly, 0.038, 0.048, 0.170, 0, 0.010, 0.020);
  gpBox(g, inner, 0.039, 0.006, 0.150, 0, 0.032, 0.020);
  gpBox(g, inner, 0.005, 0.020, 0.044, 0.020, 0.012, 0.000);
  // Sensor head over the barrel.
  gpBox(g, poly, 0.052, 0.034, 0.120, 0, 0.052, -0.056);
  gpBox(g, inner, 0.053, 0.006, 0.100, 0, 0.068, -0.056);
  [-0.017, 0, 0.017].forEach((x, i) => {
    gpCyl(g, steel, 0.011, 0.011, 0.014, 12, x, 0.052, -0.112);
    gpCyl(g, glass, 0.0085, 0.0085, 0.006, 12, x, 0.052, -0.118);
    if (i === 1) gpCyl(g, glow, 0.0040, 0.0040, 0.004, 10, x, 0.052, -0.120);
  });
  for (let i = 0; i < 5; i++) gpBox(g, i < 3 ? glow : inner, 0.006, 0.008, 0.010, 0.027, 0.052, -0.086 + i * 0.016);
  // Screen angled back at the shooter.
  gpBox(g, poly, 0.042, 0.030, 0.008, 0, 0.070, 0.026, 0.55);
  gpBox(g, glass, 0.036, 0.024, 0.004, 0, 0.073, 0.023, 0.55);
  for (let i = 0; i < 3; i++) gpBox(g, glow, 0.020, 0.003, 0.003, 0, 0.079 - i * 0.007, 0.019 + i * 0.004, 0.55);
  // Cable loom from the head into the receiver.
  for (let i = 0; i < 4; i++) gpCyl(g, inner, 0.0055, 0.0055, 0.044, 8, -0.020 + i * 0.004, 0.032, 0.014, 0.9, 0);
  gpBox(g, steel, 0.024, 0.012, 0.014, -0.014, 0.034, 0.032);
  // Barrel, magazine, grip, stock.
  gpCyl(g, blued, 0.0080, 0.0080, 0.120, 12, 0, 0.006, -0.126);
  gpCyl(g, steel, 0.0130, 0.0130, 0.036, 14, 0, 0.006, -0.192);
  for (let i = 0; i < 3; i++) gpCyl(g, inner, 0.0133, 0.0133, 0.005, 14, 0, 0.006, -0.182 - i * 0.012);
  gpCyl(g, inner, 0.0058, 0.0058, 0.012, 12, 0, 0.006, -0.210);
  gpBox(g, poly, 0.028, 0.022, 0.048, 0, -0.020, -0.010);
  gpBox(g, blued, 0.024, 0.080, 0.044, 0, -0.070, -0.006, -0.06);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.025, 0.004, 0.012, 0, -0.044 - i * 0.020, -0.008 + i * 0.002, -0.06);
  gpBox(g, poly, 0.026, 0.010, 0.046, 0, -0.114, 0.000, -0.06);
  gpPlate(g, grip, [[0.048,-0.022],[0.076,-0.036],[0.080,-0.104],[0.050,-0.118],[0.028,-0.060],[0.026,-0.026]], 0.032, 0);
  gpTrigger(g, poly, bright, -0.032, 0.016, { r: 0.019, wire: 0.0034, h: 0.015, up: 0.008 });
  [-0.012, 0.012].forEach(x => gpBox(g, steel, 0.005, 0.005, 0.080, x, 0.010, 0.140));
  gpBox(g, poly, 0.036, 0.038, 0.012, 0, 0.010, 0.184, 0.08);
  return gpDone(g, { muzzle: [0.006, -0.222], kick: 0.008 });
}

function buildArcTorrent() {
  // ⚡ A big capacitor drum for a body, an open rail on ceramic feet, four prongs with arcs between the tips.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell   = gpPaint(0x3a4450, 100, 0xa6b8c8);
  const copper  = gpPaint(0xa9622c, 140, 0xf0b077);
  const ceramic = gpPaint(0xd8d2c0, 60, 0xf4f0e4);
  const arcMat  = gpGlow(0xb4e4ff);
  gpBox(g, shell, 0.042, 0.052, 0.150, 0, 0.010, 0.070);
  gpBox(g, inner, 0.043, 0.006, 0.130, 0, 0.034, 0.070);
  // Capacitor drum lying across the body.
  gpCyl(g, steel, 0.044, 0.044, 0.110, 18, 0, 0.000, 0.010, Math.PI/2, Math.PI/2);
  [-1, 1].forEach(sd => {
    gpCyl(g, inner, 0.046, 0.046, 0.008, 18, sd * 0.055, 0.000, 0.010, Math.PI/2, Math.PI/2);
    gpCyl(g, copper, 0.0075, 0.0075, 0.026, 8, sd * 0.068, 0.000, 0.010, Math.PI/2, Math.PI/2);
  });
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.112, 0.008, 0.010, 0, 0.030 - i * 0.020, 0.010, 0, 0, 0);
  // Open conductor rail on ceramic standoffs.
  gpCyl(g, copper, 0.0080, 0.0080, 0.240, 10, 0, 0.048, -0.100);
  for (let i = 0; i < 4; i++) {
    gpCyl(g, ceramic, 0.014, 0.014, 0.026, 12, 0, 0.030, -0.020 - i * 0.060, 0, 0);
    for (let f = 0; f < 3; f++) gpCyl(g, ceramic, 0.019, 0.019, 0.005, 12, 0, 0.024 + f * 0.008, -0.020 - i * 0.060, 0, 0);
  }
  // Four-prong emitter, arcs webbing between the tips.
  gpCyl(g, steel, 0.030, 0.030, 0.024, 16, 0, 0.030, -0.238);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const px = Math.cos(a) * 0.030, py = 0.030 + Math.sin(a) * 0.030;
    gpCyl(g, bright, 0.0060, 0.0060, 0.070, 10, px * 0.7, 0.030 + (py - 0.030) * 0.7, -0.278, 0, 0);
    gpCyl(g, bright, 0.0095, 0.0095, 0.012, 10, px, py, -0.310);
    gpCyl(g, ceramic, 0.012, 0.012, 0.018, 12, px * 0.6, 0.030 + (py - 0.030) * 0.6, -0.250);
  }
  for (let i = 0; i < 4; i++) {
    const a1 = (i / 4) * Math.PI * 2 + Math.PI / 4, a2 = ((i + 1) / 4) * Math.PI * 2 + Math.PI / 4;
    const mx = (Math.cos(a1) + Math.cos(a2)) * 0.015, my = 0.030 + (Math.sin(a1) + Math.sin(a2)) * 0.015;
    gpBox(g, arcMat, 0.042, 0.003, 0.003, mx, my, -0.310, 0, 0, a1 + Math.PI / 4);
  }
  gpBox(g, arcMat, 0.003, 0.003, 0.030, 0, 0.030, -0.322);
  // Grip, trigger, stock, gauge.
  gpGrip(g, grip, 0.066, -0.024);
  gpTrigger(g, shell, bright, -0.036, 0.056);
  gpCyl(g, bright, 0.015, 0.015, 0.010, 14, 0.023, 0.024, 0.100, 0, Math.PI/2);
  gpBox(g, inner, 0.003, 0.010, 0.003, 0.027, 0.028, 0.100, 0, 0, 0.6);
  gpBox(g, shell, 0.038, 0.046, 0.086, 0, 0.008, 0.184);
  gpBox(g, inner, 0.040, 0.048, 0.012, 0, 0.008, 0.232, 0.08);
  return gpDone(g, { muzzle: [0.030, -0.336], kick: 0.008, flash: gpFlashBall(0xd0f0ff, 0.034) });
}

function buildStickerBlaster() {
  // 🏷️ A toy: a roll of stickers on a spindle, a feed roller with a crank, a wide flat mouth.
  const { g, steel, bright, inner } = gunKit();
  const shellA = gpPaint(0x2f8ad0, 106, 0xbfe0f6);
  const shellB = gpPaint(0xf0c22a, 106, 0xfff0b4);
  const rubber = gpPaint(0x2a2c30, 34, 0x5a5e66);
  const paper  = gpPaint(0xf2ece0, 26, 0xfffaf0);
  const dots   = [0xe0503a, 0x38b45c, 0xf0c22a, 0x8a5cd8].map(c =>
    gpPaint(c, 90, 0xffffff));
  gpBox(g, shellA, 0.044, 0.056, 0.160, 0, 0.014, 0.030);
  gpBox(g, shellB, 0.046, 0.010, 0.140, 0, 0.044, 0.030);
  gpBox(g, inner, 0.045, 0.006, 0.140, 0, 0.000, 0.030);            // shell split line
  // Roll of sticker sheets on a spindle, seen through a window.
  gpCyl(g, paper, 0.034, 0.034, 0.036, 18, 0, 0.020, 0.076, 0, Math.PI/2);
  gpCyl(g, inner, 0.012, 0.012, 0.040, 12, 0, 0.020, 0.076, 0, Math.PI/2);
  for (let i = 0; i < 5; i++) gpCyl(g, paper, 0.0345, 0.0345, 0.004, 18, 0, 0.020, 0.076, 0, Math.PI/2);
  [-1, 1].forEach(sd => gpCyl(g, shellB, 0.038, 0.038, 0.006, 18, sd * 0.023, 0.020, 0.076, 0, Math.PI/2));
  for (let i = 0; i < 4; i++) {
    gpMesh(g, new THREE.CylinderGeometry(0.0062, 0.0062, 0.003, 10), dots[i], 0.026, 0.020 + (i - 1.5) * 0.014, 0.076, 0, 0, Math.PI / 2);
  }
  // Feed roller with a hand crank.
  gpCyl(g, rubber, 0.016, 0.016, 0.040, 14, 0, 0.006, 0.010, 0, Math.PI/2);
  for (let i = 0; i < 8; i++) gpBox(g, inner, 0.042, 0.005, 0.005, 0, 0.006, 0.010, 0, 0, i * 0.4);
  gpCyl(g, shellB, 0.011, 0.011, 0.012, 12, -0.026, 0.006, 0.010, 0, Math.PI/2);
  gpBox(g, shellB, 0.008, 0.034, 0.008, -0.032, 0.020, 0.010);
  gpCyl(g, rubber, 0.0075, 0.0075, 0.016, 10, -0.032, 0.036, 0.010, 0, Math.PI/2);  // crank knob
  // Wide flat muzzle slot with a sticker half-fed out of it.
  gpBox(g, shellA, 0.050, 0.030, 0.120, 0, 0.014, -0.100);
  gpBox(g, inner, 0.040, 0.008, 0.014, 0, 0.014, -0.158);
  gpBox(g, paper, 0.032, 0.003, 0.026, 0, 0.014, -0.170, 0.20);
  gpMesh(g, new THREE.CylinderGeometry(0.0095, 0.0095, 0.003, 12), dots[0], 0, 0.016, -0.176, Math.PI / 2 + 0.20);
  for (let i = 0; i < 4; i++) gpBox(g, shellB, 0.052, 0.006, 0.012, 0, 0.030, -0.062 - i * 0.024);
  // Stack of loose stickers clipped to the side.
  for (let i = 0; i < 4; i++) {
    gpMesh(g, new THREE.CylinderGeometry(0.010, 0.010, 0.0025, 12), dots[i], 0.024, -0.004, -0.030 + i * 0.014, 0, 0, Math.PI / 2);
  }
  gpBox(g, shellB, 0.004, 0.028, 0.062, 0.024, -0.004, 0.000);
  // Chunky toy grip and trigger.
  gpBox(g, shellA, 0.034, 0.080, 0.044, 0, -0.052, 0.062, 0.22);
  for (let i = 0; i < 4; i++) gpBox(g, shellB, 0.036, 0.006, 0.030, 0, -0.030 - i * 0.020, 0.056 + i * 0.005, 0.22);
  gpTrigger(g, shellA, bright, -0.028, 0.030, { r: 0.021, wire: 0.0040, w: 0.006 });
  return gpDone(g, { muzzle: [0.014, -0.180], kick: 0.006, flash: gpFlashBall(0xffe066, 0.020) });
}

function buildFireworkLauncher() {
  // 🎆 Seven cardboard tubes taped into a bundle on a plank, two of them already burnt out.
  const { g, steel, bright, inner } = gunKit();
  const card  = gpPaint(0xa4623a, 24, 0xc8926a);
  const spent = gpPaint(0x3a2a22, 16, 0x5c4438);
  const tape  = gpPaint(0x9a9ea2, 30, 0xc6cacd);
  const plank = gpPaint(0x7a5734, 34, 0x9d8460);
  const fuse  = gpPaint(0x2a6a3a, 20, 0x4c8a5c);
  const caps  = [0xd83a3a, 0x3a6ad8, 0xf0c22a, 0x35b45a, 0xd83ad8].map(c =>
    gpPaint(c, 80, 0xffe0d0));
  const layout = [[0, 0], [-0.030, 0.018], [0.030, 0.018], [-0.030, -0.018], [0.030, -0.018], [0, 0.036], [0, -0.036]];
  layout.forEach(([tx, ty], i) => {
    const dead = i === 3 || i === 6;
    gpCyl(g, dead ? spent : card, 0.0155, 0.0155, 0.230, 12, tx, 0.020 + ty, -0.070);
    gpCyl(g, inner, 0.0110, 0.0110, 0.020, 12, tx, 0.020 + ty, -0.180);
    if (dead) {
      gpCyl(g, inner, 0.0165, 0.0165, 0.030, 12, tx, 0.020 + ty, -0.172);
    } else {
      gpCyl(g, caps[i % 5], 0.0165, 0.0165, 0.014, 12, tx, 0.020 + ty, -0.178);
      gpCyl(g, fuse, 0.0022, 0.0022, 0.036, 6, tx + 0.012, 0.020 + ty + 0.012, 0.030, 0.5, 0.6);
      gpCyl(g, bright, 0.0032, 0.0032, 0.006, 6, tx + 0.018, 0.020 + ty + 0.018, 0.044);
    }
    for (let b = 0; b < 3; b++) gpCyl(g, inner, 0.0158, 0.0158, 0.004, 12, tx, 0.020 + ty, -0.140 + b * 0.070);
  });
  // Tape bundling the whole cluster, twice.
  [-0.020, 0.040].forEach(z => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      gpBox(g, tape, 0.014, 0.014, 0.026, Math.cos(a) * 0.052, 0.020 + Math.sin(a) * 0.052, z, 0, 0, a);
    }
  });
  // Plank, handle and a nailed-on trigger board.
  gpBox(g, plank, 0.090, 0.014, 0.260, 0, -0.040, -0.050);
  for (let i = 0; i < 4; i++) [-1, 1].forEach(sd => gpCyl(g, bright, 0.0035, 0.0035, 0.006, 6, sd * 0.034, -0.032, -0.140 + i * 0.062));
  gpBox(g, plank, 0.030, 0.070, 0.036, 0, -0.078, 0.058, 0.22);
  for (let i = 0; i < 3; i++) gpBox(g, tape, 0.032, 0.008, 0.030, 0, -0.062 - i * 0.020, 0.052 + i * 0.005, 0.22);
  gpBox(g, plank, 0.026, 0.046, 0.028, 0, -0.062, -0.130, -0.20);
  gpBox(g, steel, 0.030, 0.012, 0.036, 0, -0.048, 0.024);
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.058, 0.024, 0.2);     // trigger
  return gpDone(g, { muzzle: [0.020, -0.206], kick: 0.022, flash: gpFlashBall(0xff8844, 0.032) });
}

function buildSwitchbladeGun() {
  // 🔪 A small pistol with a spring blade folded under the barrel: hinge, button, spring and notch are all there.
  const { g, steel, blued, bright, grip, inner } = gunKit();
  const edge = gpPaint(0xd0d6de, 170, 0xffffff);
  gpBox(g, blued, 0.032, 0.042, 0.150, 0, 0.022, -0.030);           // slide
  gpBox(g, inner, 0.033, 0.006, 0.126, 0, 0.041, -0.030);
  for (let i = 0; i < 6; i++) gpBox(g, inner, 0.034, 0.026, 0.005, 0, 0.022, 0.006 + i * 0.010);
  gpBox(g, inner, 0.005, 0.016, 0.046, 0.017, 0.028, -0.042);
  gpCyl(g, bright, 0.0090, 0.0090, 0.014, 12, 0, 0.020, -0.108);
  gpCyl(g, inner, 0.0055, 0.0055, 0.010, 12, 0, 0.020, -0.112);
  // Frame and grip.
  gpBox(g, steel, 0.030, 0.024, 0.120, 0, -0.004, -0.026);
  gpPlate(g, grip, [[0.012,-0.012],[0.044,-0.024],[0.050,-0.104],[0.020,-0.118],[-0.006,-0.052],[-0.008,-0.016]], 0.034, 0);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.036, 0.004, 0.026, 0, -0.036 - i * 0.018, 0.014 + i * 0.005, 0.26);
  gpBox(g, steel, 0.030, 0.010, 0.038, 0, -0.116, 0.018, 0.22);
  gpTrigger(g, steel, bright, -0.028, -0.008, { r: 0.018, wire: 0.0034, h: 0.014, up: 0.008 });
  // Folded blade under the barrel, with the mechanism that would throw it out.
  gpBox(g, steel, 0.020, 0.014, 0.120, 0, -0.020, -0.048);          // blade channel
  gpBox(g, inner, 0.012, 0.008, 0.110, 0, -0.014, -0.048);
  gpBox(g, edge, 0.010, 0.011, 0.096, 0, -0.020, -0.056);           // the blade, stowed
  gpBox(g, bright, 0.011, 0.006, 0.096, 0, -0.026, -0.056);         // its bright edge
  gpMesh(g, new THREE.ConeGeometry(0.007, 0.030, 4), edge, 0, -0.020, -0.118, -Math.PI / 2, 0, Math.PI / 4).scale.set(1, 1, 0.5);
  gpCyl(g, bright, 0.0060, 0.0060, 0.024, 10, 0, -0.020, 0.006, 0, Math.PI/2);  // hinge pin
  for (let i = 0; i < 5; i++) {
    gpRing(g, bright, 0.0085, 0.0018, [4, 10], -0.004 + i * 0.002, -0.020, 0.006, 0, Math.PI / 2);
  }
  gpBox(g, bright, 0.008, 0.010, 0.014, 0.018, -0.014, -0.010);     // release button
  gpBox(g, inner, 0.014, 0.006, 0.008, 0, -0.028, -0.006);          // locking notch
  return gpDone(g, { muzzle: [0.020, -0.126], kick: 0.016 });
}

function buildShockwaveLauncher() {
  // 💨 Three pressure rings in a wide bell, four bottles of compressed air, a burst disc with its gauge.
  const { g, steel, bright, inner, grip, poly } = gunKit();
  const shell = gpPaint(0x46505c, 96, 0xb0c0d0);
  const rub   = gpPaint(0x24262a, 30, 0x50545c);
  gpBox(g, shell, 0.048, 0.056, 0.170, 0, 0.010, 0.070);
  gpBox(g, inner, 0.049, 0.006, 0.150, 0, 0.038, 0.070);
  gpCyl(g, shell, 0.030, 0.030, 0.150, 16, 0, 0.010, -0.070);       // throat
  for (let i = 0; i < 3; i++) {
    gpCyl(g, steel, 0.048 + i * 0.014, 0.048 + i * 0.014, 0.018, 20, 0, 0.010, -0.152 - i * 0.026);
    gpCyl(g, inner, 0.044 + i * 0.014, 0.044 + i * 0.014, 0.006, 20, 0, 0.010, -0.152 - i * 0.026);
    for (let s = 0; s < 6; s++) gpBox(g, shell, 0.010, 0.010, 0.026, Math.cos(s / 6 * Math.PI * 2) * (0.042 + i * 0.014), 0.010 + Math.sin(s / 6 * Math.PI * 2) * (0.042 + i * 0.014), -0.139 - i * 0.026);
  }
  gpCyl(g, inner, 0.028, 0.028, 0.012, 20, 0, 0.010, -0.226);
  // Four air bottles across the body, with a manifold.
  [-1, 1].forEach(sd => [0, 1].forEach(i => {
    gpCyl(g, steel, 0.017, 0.017, 0.100, 14, sd * 0.032, -0.006 - i * 0.038, 0.062, 0.10, 0);
    gpCyl(g, bright, 0.0075, 0.0075, 0.018, 10, sd * 0.032, -0.006 - i * 0.038, 0.006, 0.10, 0);
  }));
  gpBox(g, steel, 0.084, 0.014, 0.024, 0, -0.020, 0.002);           // manifold
  gpCyl(g, bright, 0.016, 0.016, 0.010, 14, 0.026, 0.024, 0.016, 0, Math.PI/2);  // gauge
  gpBox(g, inner, 0.003, 0.010, 0.003, 0.030, 0.028, 0.016, 0, 0, 0.6);
  gpCyl(g, bright, 0.014, 0.014, 0.008, 14, 0, 0.042, 0.010);       // burst disc
  // Rubber recoil bushings and the grips.
  [-0.030, 0.090].forEach(z => gpCyl(g, rub, 0.034, 0.034, 0.020, 16, 0, 0.010, z));
  gpGrip(g, grip, 0.066, -0.022, 0.036);
  gpTrigger(g, shell, bright, -0.034, 0.056, { r: 0.021, w: 0.006 });
  gpBox(g, poly, 0.026, 0.052, 0.028, 0, -0.038, -0.056, -0.24);
  gpBox(g, shell, 0.044, 0.052, 0.014, 0, 0.010, 0.166, 0.08);
  return gpDone(g, { muzzle: [0.010, -0.248], kick: 0.034, flash: gpFlashBall(0xdfe8f2, 0.040) });
}

function buildStormCannon() {
  // ⛈️ A glass chamber with a cloud turning in it, four scoops that feed it, coils round the barrel.
  const { g, steel, bright, inner, grip, poly } = gunKit();
  const shell = gpPaint(0x384654, 100, 0xa8bccc);
  const glass = gpPaint(0x9fc4dc, 170, 0xffffff, { transparent: true, opacity: 0.48 });
  const cloud = gpPaint(0xdde8f2, 20, 0x9fb0c0, { transparent: true, opacity: 0.80 });
  const spark = gpGlow(0xbfe8ff);
  gpBox(g, shell, 0.044, 0.054, 0.170, 0, 0.010, 0.070);
  gpBox(g, inner, 0.045, 0.006, 0.150, 0, 0.036, 0.070);
  // Vortex chamber with cloud inside.
  gpCyl(g, steel, 0.038, 0.038, 0.014, 18, 0, 0.010, -0.020);
  gpCyl(g, glass, 0.034, 0.034, 0.120, 18, 0, 0.010, -0.086);
  for (let i = 0; i < 4; i++) {
    gpRing(g, cloud, 0.020 + (i % 2) * 0.006, 0.0075, [5, 14], 0, 0.010, -0.046 - i * 0.028, Math.PI / 2, 0, i * 0.7);
  }
  gpBox(g, spark, 0.003, 0.003, 0.070, 0.008, 0.014, -0.086, 0, 0, 0.3);
  gpCyl(g, steel, 0.038, 0.038, 0.014, 18, 0, 0.010, -0.152);
  [-1, 1].forEach(sd => gpBox(g, steel, 0.008, 0.070, 0.130, sd * 0.036, 0.010, -0.086));
  // Four intake scoops feeding it.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const sx = Math.cos(a) * 0.042, sy = 0.010 + Math.sin(a) * 0.042;
    gpCyl(g, shell, 0.013, 0.019, 0.044, 10, sx, sy, 0.012, Math.PI/2 - 0.4, 0);
    gpCyl(g, inner, 0.015, 0.015, 0.006, 10, sx * 1.15, sy + (sy - 0.010) * 0.15, 0.032);
  }
  // Barrel with condenser coils and a drip rail.
  gpCyl(g, shell, 0.020, 0.020, 0.140, 14, 0, 0.010, -0.226);
  for (let i = 0; i < 10; i++) {
    gpRing(g, bright, 0.024, 0.0032, [5, 12], 0, 0.010, -0.176 - i * 0.011, 0, Math.PI / 2);
  }
  gpBox(g, steel, 0.010, 0.008, 0.130, 0, -0.014, -0.226);          // drip rail
  for (let i = 0; i < 4; i++) gpCyl(g, glass, 0.0035, 0.0035, 0.010, 6, 0, -0.022, -0.190 - i * 0.030);
  gpCyl(g, steel, 0.026, 0.026, 0.018, 16, 0, 0.010, -0.300);
  gpCyl(g, inner, 0.0140, 0.0140, 0.012, 12, 0, 0.010, -0.306);
  // Grip, trigger, stock, gauge.
  gpGrip(g, grip, 0.064, -0.022, 0.036);
  gpTrigger(g, shell, bright, -0.034, 0.054, { r: 0.021, w: 0.006 });
  gpCyl(g, bright, 0.015, 0.015, 0.010, 14, 0.024, 0.024, 0.104, 0, Math.PI/2);
  gpBox(g, inner, 0.003, 0.010, 0.003, 0.028, 0.028, 0.104, 0, 0, 0.5);
  gpBox(g, poly, 0.040, 0.048, 0.090, 0, 0.008, 0.188);
  gpBox(g, inner, 0.042, 0.050, 0.012, 0, 0.008, 0.238, 0.08);
  return gpDone(g, { muzzle: [0.010, -0.328], kick: 0.024, flash: gpFlashBall(0xd8ecff, 0.032) });
}

function buildPrismLauncher() {
  // 🔺 Three prisms on an open bench, two mirrors, and the coloured beam drawn between them.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x3e4048, 112, 0xbcc4d0);
  const glassM= gpPaint(0xdfe8f4, 190, 0xffffff, { transparent: true, opacity: 0.52 });
  const beams = [0xff4a4a, 0x4aff8a, 0x4a8aff].map(c => gpGlow(c));
  gpBox(g, shell, 0.040, 0.050, 0.150, 0, 0.012, 0.086);
  gpBox(g, inner, 0.041, 0.006, 0.130, 0, 0.034, 0.086);
  // Lamp housing at the back with cooling slots.
  gpCyl(g, steel, 0.026, 0.026, 0.060, 14, 0, 0.012, 0.010);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.056, 0.006, 0.010, 0, 0.012, -0.010 + i * 0.010);
  gpCyl(g, beams[0], 0.012, 0.012, 0.008, 12, 0, 0.012, -0.022);
  // Open optical bench: two rails carrying prisms and mirrors.
  [-1, 1].forEach(sd => gpBox(g, steel, 0.008, 0.010, 0.250, sd * 0.026, -0.008, -0.086));
  [-1, 1].forEach(sd => gpBox(g, steel, 0.008, 0.010, 0.250, sd * 0.026, 0.036, -0.086));
  for (let i = 0; i < 3; i++) {
    const pz = -0.040 - i * 0.070;
    gpMesh(g, new THREE.CylinderGeometry(0.020, 0.020, 0.034, 3), glassM, 0, 0.012, pz, 0, 0, i % 2 ? 0.4 : -0.4);
    gpCyl(g, steel, 0.010, 0.010, 0.012, 10, 0, -0.012, pz);        // prism post
    gpBox(g, steel, 0.026, 0.006, 0.016, 0, -0.018, pz);            // its clamp
    gpBox(g, beams[i], 0.003, 0.003, 0.056, 0, 0.012, pz + 0.036, 0, 0, i % 2 ? 0.2 : -0.2);
  }
  [-1, 1].forEach((sd, i) => {
    gpBox(g, bright, 0.004, 0.028, 0.028, sd * 0.024, 0.012, -0.076 - i * 0.070, 0, sd * 0.7);
    gpCyl(g, steel, 0.0055, 0.0055, 0.014, 8, sd * 0.024, -0.008, -0.076 - i * 0.070);
    gpCyl(g, bright, 0.0045, 0.0045, 0.008, 8, sd * 0.030, 0.026, -0.076 - i * 0.070, 0, Math.PI/2); // adjuster
  });
  // Output aperture, hooded.
  gpCyl(g, shell, 0.024, 0.024, 0.040, 16, 0, 0.012, -0.240);
  gpCyl(g, steel, 0.030, 0.024, 0.024, 16, 0, 0.012, -0.270);
  gpCyl(g, glassM, 0.017, 0.017, 0.006, 16, 0, 0.012, -0.278);
  gpBox(g, beams[2], 0.003, 0.003, 0.036, 0, 0.012, -0.226);
  // Grip, trigger, stock.
  gpGrip(g, grip, 0.078, -0.022);
  gpTrigger(g, shell, bright, -0.034, 0.068);
  gpBox(g, shell, 0.036, 0.044, 0.086, 0, 0.010, 0.196);
  gpBox(g, inner, 0.038, 0.046, 0.012, 0, 0.010, 0.244, 0.08);
  return gpDone(g, { muzzle: [0.012, -0.296], kick: 0.010, flash: gpFlashBall(0xffffff, 0.026) });
}

function buildAirburstProjector() {
  // 💥 A smart grenade launcher: a rangefinder head, a collar that sets the fuze, a clip of five.
  const { g, steel, bright, inner, grip, poly } = gunKit();
  const shell = gpPaint(0x3c443c, 88, 0x9eb09e);
  const glass = gpPaint(0x1e3a2c, 180, 0xbfe8d0);
  const glow  = gpGlow(0x6affa0);
  const gren  = gpPaint(0x6d6a3a, 54, 0x9d9a68);
  gpBox(g, shell, 0.046, 0.056, 0.180, 0, 0.010, 0.050);
  gpBox(g, inner, 0.047, 0.006, 0.160, 0, 0.038, 0.050);
  gpBox(g, inner, 0.006, 0.026, 0.056, 0.024, 0.012, 0.026);
  // Rangefinder head on top.
  gpBox(g, poly, 0.052, 0.036, 0.110, 0, 0.058, -0.030);
  gpBox(g, inner, 0.053, 0.006, 0.090, 0, 0.076, -0.030);
  gpBox(g, glass, 0.040, 0.024, 0.006, 0, 0.058, -0.088);
  gpCyl(g, steel, 0.010, 0.010, 0.014, 12, -0.019, 0.058, -0.086);
  gpCyl(g, glow, 0.0060, 0.0060, 0.005, 12, -0.019, 0.058, -0.094);
  for (let i = 0; i < 5; i++) gpBox(g, i < 3 ? glow : inner, 0.006, 0.008, 0.010, 0.027, 0.058, -0.056 + i * 0.016);
  // Range readout angled back at the shooter.
  gpBox(g, poly, 0.036, 0.026, 0.008, 0, 0.076, 0.020, 0.50);
  gpBox(g, glass, 0.030, 0.020, 0.004, 0, 0.079, 0.017, 0.50);
  for (let i = 0; i < 3; i++) gpBox(g, glow, 0.006, 0.012, 0.003, -0.008 + i * 0.008, 0.079, 0.015, 0.50);
  // Fuze-programming collar the round passes through.
  gpCyl(g, steel, 0.032, 0.032, 0.026, 18, 0, 0.010, -0.116);
  for (let i = 0; i < 8; i++) gpBox(g, bright, 0.008, 0.008, 0.028, Math.cos(i / 8 * Math.PI * 2) * 0.030, 0.010 + Math.sin(i / 8 * Math.PI * 2) * 0.030, -0.116);
  gpCyl(g, glow, 0.026, 0.026, 0.005, 18, 0, 0.010, -0.130);
  // Barrel and muzzle.
  gpCyl(g, shell, 0.024, 0.024, 0.180, 16, 0, 0.010, -0.190);
  for (let i = 0; i < 4; i++) gpCyl(g, inner, 0.0245, 0.0245, 0.006, 16, 0, 0.010, -0.150 - i * 0.036);
  gpCyl(g, steel, 0.028, 0.028, 0.018, 16, 0, 0.010, -0.286);
  gpCyl(g, inner, 0.0190, 0.0190, 0.012, 12, 0, 0.010, -0.292);
  // Five-round clip with fuze rings on the noses.
  gpBox(g, poly, 0.034, 0.028, 0.056, 0, -0.026, -0.010);
  gpBox(g, poly, 0.030, 0.110, 0.050, 0, -0.098, -0.010);
  for (let i = 0; i < 5; i++) {
    gpCyl(g, gren, 0.0140, 0.0140, 0.038, 12, 0, -0.056 - i * 0.020, -0.010, 0, Math.PI/2);
    gpCyl(g, bright, 0.0145, 0.0145, 0.006, 12, 0.020, -0.056 - i * 0.020, -0.010, 0, Math.PI/2);
  }
  gpBox(g, poly, 0.032, 0.010, 0.052, 0, -0.158, -0.010);
  // Grip, trigger, foregrip, stock.
  gpGrip(g, grip, 0.048, -0.026);
  gpTrigger(g, shell, bright, -0.038, 0.038, { r: 0.021 });
  gpBox(g, poly, 0.026, 0.050, 0.028, 0, -0.032, -0.196, -0.22);
  gpBox(g, shell, 0.040, 0.048, 0.116, 0, 0.008, 0.183);                // the stock block starts inside the body
  gpBox(g, inner, 0.042, 0.050, 0.012, 0, 0.008, 0.246, 0.08);
  return gpDone(g, { muzzle: [0.010, -0.310], kick: 0.026 });
}

function buildGlassmaker() {
  // 🔥 A hopper of sand, an auger, a glowing crucible, and a drip of set glass at the nozzle.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x4c4438, 88, 0xbdac94);
  const sand  = gpPaint(0xd6c08a, 30, 0xf0e4c0);
  const hot   = gpGlow(0xff8a2a);
  const glassM= gpPaint(0xbfe0e8, 190, 0xffffff, { transparent: true, opacity: 0.55 });
  gpBox(g, shell, 0.042, 0.052, 0.170, 0, 0.010, 0.060);
  gpBox(g, inner, 0.043, 0.006, 0.150, 0, 0.036, 0.060);
  // Sand hopper with a sloped throat and the sand showing.
  gpBox(g, steel, 0.052, 0.046, 0.070, 0, 0.062, 0.020);
  gpBox(g, sand, 0.044, 0.026, 0.062, 0, 0.058, 0.020);
  for (let i = 0; i < 6; i++) {
    gpBall(g, sand, 0.0045, -0.016 + (i % 3) * 0.016, 0.076, 0.002 + Math.floor(i / 3) * 0.028, 6, 5);
  }
  gpCyl(g, steel, 0.024, 0.014, 0.030, 14, 0, 0.030, 0.020, 0, 0);
  gpBox(g, inner, 0.054, 0.006, 0.072, 0, 0.086, 0.020);
  // Auger tube feeding forward, with the spiral visible.
  gpCyl(g, steel, 0.018, 0.018, 0.130, 14, 0, 0.006, -0.050);
  for (let i = 0; i < 9; i++) gpBox(g, bright, 0.030, 0.005, 0.010, 0, 0.006, -0.106 + i * 0.014, 0, 0, i * 0.65);
  gpCyl(g, inner, 0.019, 0.019, 0.006, 14, 0, 0.006, 0.012);
  // Crucible: glowing, with heating bands round it.
  gpCyl(g, steel, 0.028, 0.028, 0.080, 16, 0, 0.006, -0.152);
  gpCyl(g, hot, 0.021, 0.021, 0.074, 14, 0, 0.006, -0.152);
  for (let i = 0; i < 4; i++) gpCyl(g, bright, 0.0295, 0.0295, 0.007, 16, 0, 0.006, -0.180 + i * 0.020);
  [-1, 1].forEach(sd => gpBox(g, inner, 0.006, 0.030, 0.070, sd * 0.026, 0.006, -0.152));
  // Nozzle with a drip of set glass.
  gpCyl(g, steel, 0.020, 0.014, 0.040, 14, 0, 0.006, -0.212);
  gpCyl(g, hot, 0.0090, 0.0090, 0.008, 12, 0, 0.006, -0.230);
  gpBall(g, glassM, 0.010, 0, -0.010, -0.222, 8, 7).scale.set(1, 1.7, 1);
  for (let i = 0; i < 3; i++) {
    gpBall(g, glassM, 0.006 - i * 0.001, 0.008 - i * 0.008, -0.004 - i * 0.006, -0.204 + i * 0.006, 7, 6);
  }
  // Grip, trigger, heat shield, stock.
  gpGrip(g, grip, 0.056, -0.02);
  gpTrigger(g, shell, bright, -0.032, 0.046);
  gpBox(g, steel, 0.038, 0.016, 0.060, 0, -0.028, -0.060, -0.18);   // heat shield
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.040, 0.005, 0.010, 0, -0.024 - i * 0.004, -0.078 + i * 0.018, -0.18);
  gpBox(g, shell, 0.038, 0.046, 0.086, 0, 0.008, 0.184);
  gpBox(g, inner, 0.040, 0.048, 0.012, 0, 0.008, 0.232, 0.08);
  return gpDone(g, { muzzle: [0.006, -0.246], kick: 0.012, flash: gpFlashBall(0xffbb66, 0.024) });
}

function buildSeismicHammer() {
  // 🔨 A heavy ram in an open slot, four springs round the barrel, a chipped plate at the nose.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0xb08a24, 78, 0xe8cd84);
  const dark  = gpPaint(0x33363c, 60, 0x767c86);
  const rub   = gpPaint(0x24262a, 28, 0x50545c);
  gpBox(g, shell, 0.052, 0.058, 0.170, 0, 0.010, 0.070);
  gpBox(g, inner, 0.053, 0.008, 0.150, 0, 0.040, 0.070);
  for (let i = 0; i < 3; i++) gpBox(g, dark, 0.056, 0.020, 0.014, 0, 0.010, 0.014 + i * 0.044);
  // Ram in an open slot.
  gpBox(g, dark, 0.034, 0.034, 0.220, 0, 0.010, -0.090);
  gpBox(g, inner, 0.010, 0.040, 0.190, 0.019, 0.010, -0.090);       // the slot
  gpCyl(g, bright, 0.013, 0.013, 0.090, 14, 0, 0.010, -0.030);      // the ram itself
  gpCyl(g, steel, 0.017, 0.017, 0.016, 14, 0, 0.010, -0.070);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.024, 0.005, 0.008, 0.014, 0.010, -0.140 + i * 0.030); // travel marks
  // Four accumulator springs round the barrel.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const sx = Math.cos(a) * 0.030, sy = 0.010 + Math.sin(a) * 0.030;
    for (let t = 0; t < 7; t++) {
      gpRing(g, bright, 0.0080, 0.0022, [4, 10], sx, sy, -0.030 - t * 0.016, 0, Math.PI / 2);
    }
    gpCyl(g, steel, 0.010, 0.010, 0.012, 10, sx, sy, -0.020);
    gpCyl(g, steel, 0.010, 0.010, 0.012, 10, sx, sy, -0.148);
  }
  // Chipped ground plate at the nose.
  gpCyl(g, dark, 0.046, 0.046, 0.026, 16, 0, 0.010, -0.216);
  gpCyl(g, bright, 0.030, 0.030, 0.014, 16, 0, 0.010, -0.234);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    gpBox(g, inner, 0.012, 0.012, 0.010, Math.cos(a) * 0.038, 0.010 + Math.sin(a) * 0.038, -0.232, 0, 0, a + 0.4);
  }
  gpCyl(g, inner, 0.0140, 0.0140, 0.010, 12, 0, 0.010, -0.242);
  // Shock-mounted grips.
  gpPlate(g, grip, [[0.090,-0.024],[0.118,-0.038],[0.122,-0.114],[0.092,-0.128],[0.070,-0.066],[0.068,-0.030]], 0.038, 0);
  for (let i = 0; i < 4; i++) gpBox(g, rub, 0.040, 0.006, 0.028, 0, -0.044 - i * 0.018, 0.086 + i * 0.006, 0.28);
  gpTrigger(g, shell, bright, -0.036, 0.058, { r: 0.021, wire: 0.0038, w: 0.006 });
  gpBox(g, rub, 0.028, 0.060, 0.030, 0, -0.044, -0.130, -0.22);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.029, 0.005, 0.028, 0, -0.030 - i * 0.016, -0.126 - i * 0.004, -0.22);
  gpBox(g, rub, 0.048, 0.056, 0.016, 0, 0.010, 0.166, 0.08);
  return gpDone(g, { muzzle: [0.010, -0.262], kick: 0.040, flash: gpFlashBall(0xd8c8a0, 0.034) });
}

function buildPainterBeam() {
  // 🎯 A laser marker, not a gun: a boxed optic with a big lens, a keypad, a battery brick.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x40483e, 84, 0xa2b0a0);
  const glass = gpPaint(0x2a3a30, 180, 0xc8e8d8);
  const rub   = gpPaint(0x22242a, 26, 0x4c5058);
  const glow  = gpGlow(0xff5a4a);
  gpBox(g, shell, 0.062, 0.058, 0.190, 0, 0.024, 0.010);            // optic box
  gpBox(g, inner, 0.063, 0.008, 0.170, 0, 0.052, 0.010);
  for (let i = 0; i < 4; i++) gpBox(g, inner, 0.064, 0.026, 0.006, 0, 0.024, -0.040 + i * 0.030);
  gpCyl(g, steel, 0.030, 0.030, 0.030, 18, 0, 0.024, -0.100);       // objective
  gpCyl(g, glass, 0.025, 0.025, 0.008, 18, 0, 0.024, -0.112);
  gpCyl(g, rub, 0.024, 0.028, 0.024, 16, 0, 0.024, 0.116);          // eyecup
  gpCyl(g, inner, 0.019, 0.019, 0.006, 16, 0, 0.024, 0.126);
  // Coded emitter under the objective.
  gpBox(g, steel, 0.028, 0.024, 0.056, 0, -0.014, -0.084);
  gpCyl(g, glow, 0.0075, 0.0075, 0.006, 12, 0, -0.014, -0.114);
  gpBox(g, inner, 0.030, 0.006, 0.040, 0, -0.002, -0.084);
  // Keypad with designator codes.
  gpBox(g, rub, 0.040, 0.006, 0.052, 0.020, 0.048, 0.030, 0, 0, -0.30);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
    gpBox(g, (r * 3 + c) === 4 ? glow : inner, 0.009, 0.004, 0.009, 0.008 + c * 0.011, 0.052 + c * 0.003, 0.010 + r * 0.016, 0, 0, -0.30);
  gpBox(g, glass, 0.026, 0.005, 0.014, -0.018, 0.050, 0.038, 0, 0, 0.30);
  for (let i = 0; i < 3; i++) gpBox(g, glow, 0.005, 0.003, 0.008, -0.026 + i * 0.008, 0.052, 0.038, 0, 0, 0.30);
  // Battery brick and the folding tripod adaptor.
  gpBox(g, shell, 0.048, 0.034, 0.070, 0, -0.014, 0.076);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.050, 0.005, 0.050, 0, -0.024 + i * 0.010, 0.076);
  gpBox(g, bright, 0.016, 0.010, 0.020, 0, -0.034, 0.046);
  gpCyl(g, steel, 0.016, 0.016, 0.014, 14, 0, -0.038, -0.010);      // tripod boss
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    gpBox(g, steel, 0.006, 0.006, 0.070, Math.cos(a) * 0.014, -0.048, -0.010 + Math.sin(a) * 0.014, 0.5, a);
  }
  // Grip and trigger.
  gpPlate(g, grip, [[0.040,-0.010],[0.070,-0.024],[0.074,-0.098],[0.044,-0.112],[0.020,-0.050],[0.018,-0.014]], 0.036, 0);
  gpTrigger(g, shell, bright, -0.022, 0.026);
  return gpDone(g, { muzzle: [-0.014, -0.126], kick: 0.004, flash: gpFlashBall(0xff8a7a, 0.018) });
}

function buildPortalLauncher() {
  // 🌀 Two rings at the muzzle, one orange and one blue, each with its own cell, and a wheel that chooses.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell  = gpPaint(0x424852, 116, 0xc0cad6);
  const orange = gpGlow(0xff9a2a);
  const blue   = gpGlow(0x3aa8ff);
  gpBox(g, shell, 0.044, 0.054, 0.170, 0, 0.010, 0.070);
  gpBox(g, inner, 0.045, 0.006, 0.150, 0, 0.036, 0.070);
  gpCyl(g, shell, 0.024, 0.024, 0.190, 16, 0, 0.010, -0.100);       // focusing barrel
  for (let i = 0; i < 5; i++) gpCyl(g, inner, 0.0245, 0.0245, 0.006, 16, 0, 0.010, -0.040 - i * 0.034);
  // Two aperture rings, splayed apart at the muzzle.
  [[-1, orange], [1, blue]].forEach(([sd, col]) => {
    const rx = sd * 0.028;
    gpRing(g, bright, 0.026, 0.0060, [6, 20], rx, 0.010, -0.220, 0, sd * 0.30);
    gpRing(g, col, 0.018, 0.0040, [5, 18], rx, 0.010, -0.220, 0, sd * 0.30);
    gpBox(g, shell, 0.016, 0.016, 0.070, rx * 0.6, 0.010, -0.190, 0, sd * 0.30);
    // Charge cell and indicator for this aperture.
    gpCyl(g, steel, 0.014, 0.014, 0.056, 12, sd * 0.030, -0.016, -0.060, 0.10, 0);
    gpCyl(g, col, 0.0090, 0.0090, 0.006, 12, sd * 0.030, -0.016, -0.090);
    for (let i = 0; i < 3; i++) gpBox(g, col, 0.006, 0.006, 0.010, sd * 0.024, 0.032, 0.020 + i * 0.016);
  });
  // Selector wheel showing which end is live.
  gpCyl(g, steel, 0.020, 0.020, 0.012, 16, 0, 0.044, 0.012, 0, Math.PI/2);
  for (let i = 0; i < 8; i++) gpBox(g, inner, 0.014, 0.006, 0.006, 0, 0.044, 0.012, 0, 0, i * 0.4);
  gpBox(g, orange, 0.008, 0.008, 0.005, -0.012, 0.056, 0.012);
  gpBox(g, blue, 0.008, 0.008, 0.005, 0.012, 0.056, 0.012);
  // Grip, trigger, stock.
  gpGrip(g, grip, 0.064, -0.022);
  gpTrigger(g, shell, bright, -0.034, 0.054);
  gpBox(g, shell, 0.038, 0.046, 0.086, 0, 0.008, 0.186);
  gpBox(g, inner, 0.040, 0.048, 0.012, 0, 0.008, 0.234, 0.08);
  return gpDone(g, { muzzle: [-0.028, 0.010, -0.238], kick: 0.010, flash: gpFlashBall(0xffc07a, 0.026) });
}

function buildGravityPaint() {
  // 🎨 A sprayer: a paint can with a level strip and a paddle inside, a fan nozzle, a rack of tips.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x4a4658, 96, 0xb8b0cc);
  const can   = gpPaint(0xd8d4e0, 130, 0xffffff, { transparent: true, opacity: 0.58 });
  const paint = gpPaint(0x9a4ce0, 120, 0xe0c0ff);
  const tips  = [0x9a4ce0, 0x4ce0a0, 0xe0d04c].map(c =>
    gpPaint(c, 100, 0xffffff));
  gpBox(g, shell, 0.040, 0.050, 0.150, 0, 0.012, 0.070);
  gpBox(g, inner, 0.041, 0.006, 0.130, 0, 0.034, 0.070);
  // Canister, half full, with a stirring paddle inside.
  gpCyl(g, can, 0.030, 0.030, 0.140, 16, 0, 0.030, 0.052, 0.34, 0);
  gpCyl(g, paint, 0.027, 0.027, 0.062, 14, 0, -0.002, 0.008, 0.34, 0);
  gpCyl(g, steel, 0.032, 0.032, 0.014, 16, 0, 0.072, 0.116, 0.34, 0);
  gpCyl(g, bright, 0.0055, 0.0055, 0.110, 8, 0, 0.030, 0.052, 0.34, 0);   // paddle shaft
  for (let i = 0; i < 3; i++) gpBox(g, bright, 0.030, 0.004, 0.014, 0, 0.006 + i * 0.024, 0.016 + i * 0.026, 0.34, 0, i * 0.8);
  gpBox(g, inner, 0.006, 0.100, 0.008, 0.030, 0.030, 0.052, 0.34);        // sight strip
  gpCyl(g, bright, 0.010, 0.010, 0.020, 12, 0, 0.086, 0.140, 0.34, 0);    // pressure cap
  // Feed line down into the gun and the fan nozzle.
  for (let i = 0; i < 3; i++) gpCyl(g, inner, 0.0065, 0.0065, 0.040, 8, 0, -0.006 - i * 0.006, 0.010 - i * 0.036, 0.7, 0);
  gpCyl(g, shell, 0.018, 0.018, 0.130, 14, 0, 0.008, -0.100);
  gpBox(g, steel, 0.036, 0.014, 0.028, 0, 0.008, -0.176);           // fan nozzle
  gpBox(g, inner, 0.028, 0.005, 0.008, 0, 0.008, -0.188);
  gpCyl(g, bright, 0.014, 0.014, 0.010, 14, 0, 0.008, -0.160);      // nozzle nut
  gpBall(g, paint, 0.008, 0, -0.006, -0.184, 8, 7).scale.set(1, 1.6, 1);
  // Rack of colour-coded spare tips.
  tips.forEach((m, i) => {
    gpCyl(g, m, 0.0090, 0.0090, 0.020, 10, 0.022, -0.014, -0.040 + i * 0.026);
    gpCyl(g, inner, 0.0055, 0.0055, 0.022, 8, 0.022, -0.014, -0.040 + i * 0.026);
  });
  gpBox(g, shell, 0.005, 0.024, 0.090, 0.022, -0.014, -0.014);
  // Grip, trigger, stock.
  gpPlate(g, grip, [[0.084,-0.022],[0.112,-0.036],[0.116,-0.106],[0.086,-0.120],[0.064,-0.062],[0.062,-0.028]], 0.034, 0);
  gpTrigger(g, shell, bright, -0.034, 0.052);
  gpBox(g, shell, 0.036, 0.044, 0.070, 0, 0.010, 0.166);
  return gpDone(g, { muzzle: [0.008, -0.202], kick: 0.006, flash: gpFlashBall(0xc08aff, 0.024) });
}

function buildTrafficController() {
  // 🚦 A traffic light made into a weapon: three lamps with hoods, a striped body, a cone under the barrel.
  const { g, steel, bright, inner, grip } = gunKit();
  const muni  = gpPaint(0x2e4a3a, 70, 0x8ab098);
  const hiviz = gpPaint(0xe8a41c, 92, 0xffdc8a);
  const red   = gpGlow(0xff3a2a);
  const amber = gpGlow(0xffb42a);
  const green = gpGlow(0x3ad86a);
  gpBox(g, hiviz, 0.044, 0.052, 0.150, 0, 0.010, 0.080);
  for (let i = 0; i < 4; i++) gpBox(g, muni, 0.046, 0.030, 0.014, 0, 0.010, 0.026 + i * 0.030, 0, 0, 0.5);  // chevrons
  gpBox(g, inner, 0.045, 0.006, 0.130, 0, 0.036, 0.080);
  // Signal head: three lamps, each in its own hood.
  gpBox(g, muni, 0.048, 0.130, 0.048, 0, 0.036, -0.060);
  [[0.086, red], [0.036, amber], [-0.014, green]].forEach(([ly, col]) => {
    gpCyl(g, inner, 0.019, 0.019, 0.014, 16, 0, ly, -0.086);
    gpCyl(g, col, 0.015, 0.015, 0.006, 16, 0, ly, -0.094);
    gpMesh(g, new THREE.CylinderGeometry(0.023, 0.023, 0.026, 14, 1, true), muni, 0, ly + 0.006, -0.100, Math.PI / 2);
    gpBox(g, muni, 0.046, 0.008, 0.026, 0, ly + 0.020, -0.100, 0.30);   // visor
  });
  gpBox(g, inner, 0.050, 0.008, 0.050, 0, 0.104, -0.060);
  gpBox(g, inner, 0.050, 0.008, 0.050, 0, -0.030, -0.060);
  // Pole clamp on the back of the head.
  gpCyl(g, steel, 0.020, 0.020, 0.030, 14, 0, 0.036, -0.020, 0, 0);
  [-1, 1].forEach(sd => gpCyl(g, bright, 0.0045, 0.0045, 0.046, 6, 0, 0.036 + sd * 0.016, -0.020, 0, Math.PI/2));
  // Barrel and the cone-shaped emitter under it.
  gpCyl(g, muni, 0.017, 0.017, 0.120, 14, 0, 0.006, -0.076);
  gpCyl(g, inner, 0.0095, 0.0095, 0.012, 12, 0, 0.006, -0.132);
  gpCyl(g, hiviz, 0.020, 0.010, 0.048, 14, 0, -0.026, -0.062);
  for (let i = 0; i < 2; i++) gpCyl(g, inner, 0.0175, 0.0175, 0.007, 14, 0, -0.026, -0.056 - i * 0.014);
  // Grip, trigger, stock.
  gpGrip(g, grip, 0.074, -0.022);
  gpTrigger(g, muni, bright, -0.034, 0.064);
  gpBox(g, muni, 0.038, 0.046, 0.080, 0, 0.008, 0.188);
  gpBox(g, inner, 0.040, 0.048, 0.012, 0, 0.008, 0.232, 0.08);
  return gpDone(g, { muzzle: [0.006, -0.146], kick: 0.010, flash: gpFlashBall(0xffd06a, 0.022) });
}

function buildLancer() {
  // 🪚 An assault rifle with a chainsaw under the barrel.
  const { g, steel, blued, bright, poly, grip, inner } = gunKit();
  const edge = gpPaint(0xd0d6de, 170, 0xffffff);
  gpBox(g, poly, 0.042, 0.056, 0.200, 0, 0.020, 0.040);             // receiver
  gpBox(g, inner, 0.043, 0.006, 0.180, 0, 0.048, 0.040);
  gpBox(g, inner, 0.005, 0.024, 0.056, 0.022, 0.022, 0.010);
  gpBox(g, bright, 0.014, 0.012, 0.026, 0.022, 0.040, 0.076);       // charging handle
  gpBox(g, blued, 0.024, 0.008, 0.230, 0, 0.058, 0.010);            // top rail
  for (let i = 0; i < 10; i++) gpBox(g, inner, 0.026, 0.005, 0.006, 0, 0.062, -0.090 + i * 0.022);
  gpBox(g, steel, 0.022, 0.024, 0.020, 0, 0.074, 0.100);            // rear sight
  gpCyl(g, inner, 0.0035, 0.0035, 0.008, 10, 0, 0.078, 0.100);
  // Barrel and magazine.
  gpCyl(g, blued, 0.0090, 0.0090, 0.160, 14, 0, 0.016, -0.140);
  gpCyl(g, steel, 0.0145, 0.0145, 0.034, 14, 0, 0.016, -0.226);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.032, 0.005, 0.008, 0, 0.032, -0.218 - i * 0.010);
  gpCyl(g, inner, 0.0060, 0.0060, 0.012, 12, 0, 0.016, -0.242);
  gpBox(g, poly, 0.032, 0.026, 0.056, 0, -0.016, -0.010);           // magwell
  for (let i = 0; i < 4; i++) gpBox(g, blued, 0.028, 0.028, 0.052, 0, -0.044 - i * 0.026, -0.010 + i * 0.005, -0.055 * i - 0.03);
  gpBox(g, poly, 0.030, 0.010, 0.054, 0, -0.150, 0.014, -0.20);
  // Chainsaw bayonet: housing, bar, sprocket, chain with real teeth.
  gpBox(g, poly, 0.038, 0.040, 0.070, 0, -0.038, -0.062);           // saw housing
  gpCyl(g, bright, 0.017, 0.017, 0.024, 12, 0, -0.038, -0.062, 0, Math.PI/2);
  for (let i = 0; i < 8; i++) gpBox(g, inner, 0.026, 0.006, 0.006, 0, -0.038, -0.062, 0, 0, i * 0.4);
  gpCyl(g, bright, 0.011, 0.011, 0.012, 12, 0.020, -0.020, -0.040, 0, Math.PI/2);  // fuel cap
  gpBox(g, bright, 0.010, 0.026, 0.010, -0.022, -0.030, -0.036, 0, 0, 0.4);        // starter grip
  gpCyl(g, inner, 0.0032, 0.0032, 0.030, 6, -0.022, -0.030, -0.052);               // starter cord
  gpBox(g, steel, 0.014, 0.030, 0.170, 0, -0.038, -0.176);          // the bar
  gpBox(g, inner, 0.008, 0.016, 0.150, 0, -0.038, -0.176);          // bar groove
  gpMesh(g, new THREE.CylinderGeometry(0.015, 0.015, 0.014, 12), steel, 0, -0.038, -0.258, 0, 0, Math.PI / 2);
  for (let i = 0; i < 9; i++) {                                     // cutting teeth
    const z = -0.106 - i * 0.018;
    [-1, 1].forEach(sd => {
      gpMesh(g, new THREE.BoxGeometry(0.016, 0.009, 0.010), edge, 0, -0.038 + sd * 0.019, z, sd * 0.5);
    });
  }
  [-1, 1].forEach(sd => gpBox(g, bright, 0.010, 0.006, 0.160, 0, -0.038 + sd * 0.018, -0.176));
  // Grip, trigger, stock.
  gpGrip(g, grip, 0.048, -0.026);
  gpTrigger(g, poly, bright, -0.038, 0.038);
  gpBox(g, poly, 0.038, 0.048, 0.116, 0, 0.014, 0.183);                 // the stock block starts inside the body
  gpBox(g, inner, 0.040, 0.050, 0.012, 0, 0.014, 0.246, 0.08);
  return gpDone(g, { muzzle: [0.016, -0.256], kick: 0.014 });
}

function buildPinballLauncher() {
  // 🎱 A plunger with a red knob in a coil spring, a curved lane, a lit bumper, a flipper for a trigger.
  const { g, steel, bright, inner, grip } = gunKit();
  const cab   = gpPaint(0x1e3a6a, 108, 0xa8c4ee);
  const red   = gpPaint(0xd8322a, 120, 0xffb0a8);
  const chrome= gpPaint(0xa8b0ba, 180, 0xffffff);
  const lamp  = gpGlow(0xffd84a);
  gpBox(g, cab, 0.044, 0.052, 0.170, 0, 0.010, 0.070);
  gpBox(g, inner, 0.045, 0.006, 0.150, 0, 0.036, 0.070);
  for (let i = 0; i < 4; i++) gpBox(g, lamp, 0.008, 0.008, 0.006, 0.023, 0.030, 0.020 + i * 0.026);
  // Plunger: shaft, spring, stop, ball knob.
  gpCyl(g, chrome, 0.0075, 0.0075, 0.190, 12, 0, 0.010, 0.120);
  for (let i = 0; i < 11; i++) {
    gpRing(g, chrome, 0.0130, 0.0028, [5, 12], 0, 0.010, 0.076 + i * 0.011, 0, Math.PI / 2);
  }
  gpCyl(g, steel, 0.019, 0.019, 0.012, 14, 0, 0.010, 0.068);        // spring stop
  gpCyl(g, steel, 0.016, 0.016, 0.010, 14, 0, 0.010, 0.200);
  gpBall(g, red, 0.019, 0, 0.010, 0.220, 12, 10);
  gpCyl(g, inner, 0.0195, 0.0195, 0.005, 12, 0, 0.010, 0.212);
  // Shooter lane, curving up and away, with a rail.
  gpBox(g, cab, 0.036, 0.010, 0.190, 0, -0.008, -0.052, -0.16);
  [-1, 1].forEach(sd => gpCyl(g, chrome, 0.0042, 0.0042, 0.190, 6, sd * 0.017, 0.002, -0.052, -0.16, 0));
  gpBox(g, inner, 0.030, 0.005, 0.170, 0, -0.004, -0.052, -0.16);
  gpBall(g, chrome, 0.0135, 0, 0.008, -0.020, 12, 10);
  // Scoring bumper with a lit skirt.
  gpCyl(g, red, 0.026, 0.026, 0.014, 16, 0, 0.026, -0.150);
  gpCyl(g, lamp, 0.022, 0.022, 0.008, 16, 0, 0.026, -0.160);
  gpCyl(g, chrome, 0.013, 0.013, 0.026, 12, 0, 0.026, -0.166);
  gpCyl(g, inner, 0.028, 0.028, 0.005, 16, 0, 0.026, -0.140);
  gpBox(g, cab, 0.020, 0.030, 0.036, 0, 0.010, -0.132);
  // Flipper for a trigger, plus the grip.
  gpBox(g, red, 0.010, 0.014, 0.040, 0, -0.026, 0.040, 0.24);
  gpCyl(g, chrome, 0.0065, 0.0065, 0.016, 10, 0, -0.020, 0.060, 0, Math.PI/2);
  gpGrip(g, grip, 0.062, -0.02);
  gpGuard(g, cab, -0.032, 0.052);
  gpBox(g, cab, 0.038, 0.044, 0.070, 0, 0.008, 0.172);
  return gpDone(g, { muzzle: [0.014, -0.186], kick: 0.020, flash: gpFlashBall(0xffe07a, 0.024) });
}

function buildFrostBlaster() {
  // ❄️ The Freeze Gun as a pistol: a small cold cartridge, two barrels, ice on the muzzle ring only.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x34505c, 100, 0xa8c8d6);
  const cryo  = gpPaint(0x8fd8ea, 150, 0xffffff, { transparent: true, opacity: 0.62 });
  const rime  = gpPaint(0xdff0f6, 20, 0x9fb8c2);
  gpBox(g, shell, 0.034, 0.044, 0.130, 0, 0.022, -0.010);           // body
  gpBox(g, inner, 0.035, 0.006, 0.110, 0, 0.042, -0.010);
  gpBox(g, inner, 0.005, 0.018, 0.040, 0.018, 0.026, -0.014);
  // Twin condenser barrels with finned collars.
  [-0.011, 0.011].forEach(x => {
    gpCyl(g, shell, 0.0110, 0.0110, 0.110, 12, x, 0.020, -0.098);
    gpCyl(g, inner, 0.0062, 0.0062, 0.010, 12, x, 0.020, -0.150);
  });
  for (let i = 0; i < 4; i++) gpBox(g, steel, 0.040, 0.026, 0.007, 0, 0.020, -0.070 - i * 0.022);
  gpBox(g, steel, 0.040, 0.024, 0.016, 0, 0.020, -0.152);           // muzzle ring
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    gpMesh(g, new THREE.ConeGeometry(0.005 + (i % 2) * 0.002, 0.016 + (i % 3) * 0.006, 5), rime, Math.cos(a) * 0.021, 0.020 + Math.sin(a) * 0.015, -0.156, Math.PI / 2 + (i % 3 - 1) * 0.4, 0, a);
  }
  // Bleed valve venting vapour off the top.
  gpCyl(g, bright, 0.0080, 0.0080, 0.018, 10, 0, 0.048, -0.046, 0, 0);
  for (let i = 0; i < 3; i++) {
    gpBall(g, rime, 0.006 + i * 0.003, 0.004 * i, 0.062 + i * 0.010, -0.046 + i * 0.006, 7, 6);
  }
  // Cryo cartridge in the grip well, frost creeping up it.
  gpPlate(g, grip, [[0.014,-0.014],[0.046,-0.026],[0.052,-0.104],[0.022,-0.118],[-0.004,-0.054],[-0.006,-0.018]], 0.036, 0);
  gpCyl(g, cryo, 0.0135, 0.0135, 0.084, 14, 0, -0.062, 0.020, 0.22, 0);
  gpCyl(g, steel, 0.0155, 0.0155, 0.012, 14, 0, -0.024, 0.010, 0.22, 0);
  for (let i = 0; i < 3; i++) gpCyl(g, rime, 0.0150, 0.0150, 0.008, 14, 0, -0.086 + i * 0.014, 0.030 - i * 0.004, 0.22, 0);
  gpBox(g, steel, 0.030, 0.010, 0.038, 0, -0.116, 0.030, 0.22);
  gpTrigger(g, shell, bright, -0.028, -0.014, { r: 0.018, wire: 0.0034, h: 0.014, up: 0.008 });
  gpCyl(g, bright, 0.013, 0.013, 0.008, 14, 0.019, 0.020, 0.026, 0, Math.PI/2);   // gauge
  gpBox(g, inner, 0.003, 0.009, 0.003, 0.023, 0.024, 0.026, 0, 0, 0.5);
  gpBox(g, inner, 0.018, 0.008, 0.010, 0, 0.046, 0.036);            // rear sight
  return gpDone(g, { muzzle: [0.020, -0.174], kick: 0.008, flash: gpFlashBall(0xbdeeff, 0.022), held: HELD_PISTOL });
}

function buildPulseNeedle() {
  // 💉 A slim pistol that fires needles: they show through a slot, with three rings down an open frame.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x3a4450, 120, 0xc0ccd8);
  const glow  = gpGlow(0x7ad8ff);
  gpBox(g, shell, 0.028, 0.042, 0.130, 0, 0.024, -0.006);           // body
  gpBox(g, inner, 0.029, 0.006, 0.110, 0, 0.042, -0.006);
  // Open frame with three accelerator rings.
  [-1, 1].forEach(sd => gpBox(g, shell, 0.006, 0.020, 0.110, sd * 0.012, 0.022, -0.116));
  for (let i = 0; i < 3; i++) {
    gpRing(g, bright, 0.014, 0.0038, [5, 14], 0, 0.022, -0.086 - i * 0.032, 0, Math.PI / 2);
    gpRing(g, glow, 0.0090, 0.0022, [4, 12], 0, 0.022, -0.086 - i * 0.032, 0, Math.PI / 2);
  }
  gpCyl(g, bright, 0.0032, 0.0032, 0.100, 6, 0, 0.022, -0.116);     // the needle in flight path
  gpCyl(g, steel, 0.017, 0.017, 0.014, 14, 0, 0.022, -0.174);
  gpCyl(g, inner, 0.0085, 0.0085, 0.010, 12, 0, 0.022, -0.180);
  // Needle magazine, seen edge-on through a slot.
  gpBox(g, shell, 0.024, 0.026, 0.044, 0, -0.004, -0.014);
  gpBox(g, inner, 0.026, 0.014, 0.036, 0, -0.002, -0.014);
  for (let i = 0; i < 7; i++) gpCyl(g, bright, 0.0022, 0.0022, 0.030, 6, -0.008 + i * 0.0026, -0.002, -0.014);
  gpBox(g, shell, 0.022, 0.070, 0.038, 0, -0.056, 0.014, -0.12);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.023, 0.004, 0.012, 0, -0.042 - i * 0.020, 0.016 + i * 0.003, -0.12);
  gpBox(g, shell, 0.026, 0.010, 0.040, 0, -0.094, 0.024, -0.12);
  // Charge meter climbing the spine.
  for (let i = 0; i < 6; i++) gpBox(g, i < 4 ? glow : inner, 0.005, 0.007, 0.008, 0.015, 0.036, -0.036 + i * 0.016);
  // Grip, trigger, sight.
  gpPlate(g, grip, [[0.014,-0.012],[0.044,-0.024],[0.048,-0.096],[0.018,-0.108],[-0.004,-0.050],[-0.006,-0.016]], 0.030, 0);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.032, 0.004, 0.022, 0, -0.034 - i * 0.018, 0.016 + i * 0.005, 0.26);
  gpTrigger(g, shell, bright, -0.026, -0.010, { r: 0.017, wire: 0.0032, h: 0.013, up: 0.008 });
  gpBox(g, inner, 0.016, 0.008, 0.010, 0, 0.046, 0.038);
  gpBox(g, glow, 0.004, 0.005, 0.004, 0, 0.046, -0.166);
  return gpDone(g, { muzzle: [0.022, -0.192], kick: 0.006, flash: gpFlashBall(0xa8e8ff, 0.016), held: HELD_PISTOL });
}

function buildEventHorizon() {
  // 🕳️ A black hole in a cage: two rings turning against each other, four claws, a row of cells.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x2c2f3c, 124, 0xa8a4c8);
  const voidM = gpPaint(0x0e0b16, 190, 0x8a6cd0);
  const lens  = gpPaint(0x5a3a9a, 170, 0xe0c0ff, { transparent: true, opacity: 0.34 });
  const glow  = gpGlow(0xb47cff);
  gpBox(g, shell, 0.046, 0.056, 0.180, 0, 0.010, 0.080);
  gpBox(g, inner, 0.047, 0.008, 0.160, 0, 0.040, 0.080);
  gpBox(g, shell, 0.038, 0.040, 0.080, 0, 0.010, -0.010);           // neck
  // Core, lensing shell, and two counter-rotating rings.
  gpBall(g, voidM, 0.022, 0, 0.010, -0.116, 14, 12);
  gpBall(g, lens, 0.036, 0, 0.010, -0.116, 14, 12);
  [[0.35, 0.052], [-0.35, 0.062]].forEach(([tilt, rad]) => {
    gpRing(g, bright, rad, 0.0055, [6, 24], 0, 0.010, -0.116, tilt, 0.4, tilt * 0.5);
    gpRing(g, glow, rad, 0.0022, [4, 24], 0, 0.010, -0.116, tilt, 0.4, tilt * 0.5);
  });
  // Four field claws reaching round it.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const cx = Math.cos(a) * 0.046, cy = 0.010 + Math.sin(a) * 0.046;
    gpBox(g, shell, 0.016, 0.016, 0.090, cx * 0.6, 0.010 + (cy - 0.010) * 0.6, -0.062, 0, 0, a);
    gpCyl(g, steel, 0.012, 0.007, 0.036, 10, cx, cy, -0.116, Math.PI/2 - 0.5, 0);
    gpCyl(g, glow, 0.0055, 0.0055, 0.006, 10, cx * 0.82, 0.010 + (cy - 0.010) * 0.82, -0.140);
  }
  // Stabiliser cells down the spine.
  for (let i = 0; i < 4; i++) {
    gpCyl(g, steel, 0.013, 0.013, 0.044, 12, 0, 0.046, 0.030 + i * 0.038, 0, Math.PI/2);
    gpCyl(g, glow, 0.0075, 0.0075, 0.006, 12, 0.024, 0.046, 0.030 + i * 0.038, 0, Math.PI/2);
  }
  gpBox(g, steel, 0.030, 0.010, 0.170, 0, 0.058, 0.080);
  // Grip, trigger, stock.
  gpGrip(g, grip, 0.074, -0.022, 0.036);
  gpTrigger(g, shell, bright, -0.034, 0.064, { r: 0.021, w: 0.006 });
  gpBox(g, shell, 0.040, 0.048, 0.090, 0, 0.008, 0.198);
  gpBox(g, inner, 0.042, 0.050, 0.012, 0, 0.008, 0.248, 0.08);
  return gpDone(g, { muzzle: [0.010, -0.168], kick: 0.026, flash: gpFlashBall(0xc8a0ff, 0.034) });
}

function buildStormCore() {
  // ⚡ A plasma ball in a cage of six ribs, electrodes up the barrel, fins behind.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x334252, 110, 0xaec4d8);
  const core  = gpGlow(0x6ad4ff);
  const glass = gpPaint(0x9fd8f0, 180, 0xffffff, { transparent: true, opacity: 0.34 });
  gpBox(g, shell, 0.044, 0.054, 0.170, 0, 0.010, 0.080);
  gpBox(g, inner, 0.045, 0.008, 0.150, 0, 0.038, 0.080);
  // Open cage with the plasma core inside.
  gpBall(g, core, 0.026, 0, 0.010, -0.076, 14, 12);
  gpBall(g, glass, 0.040, 0, 0.010, -0.076, 14, 12);
  for (let i = 0; i < 6; i++) {
    gpRing(g, bright, 0.042, 0.0038, [5, 20, Math.PI], 0, 0.010, -0.076, Math.PI / 2, 0, (i / 6) * Math.PI);
  }
  [-0.036, -0.116].forEach(z => gpCyl(g, steel, 0.026, 0.026, 0.014, 16, 0, 0.010, z));
  for (let i = 0; i < 4; i++) gpBox(g, core, 0.003, 0.003, 0.024, Math.cos(i * 1.6) * 0.014, 0.010 + Math.sin(i * 1.6) * 0.014, -0.076, 0, 0, i * 0.8);
  // Jacob's-ladder electrodes climbing the barrel.
  gpCyl(g, shell, 0.018, 0.018, 0.130, 14, 0, 0.010, -0.180);
  [-1, 1].forEach(sd => {
    for (let i = 0; i < 4; i++)
      gpCyl(g, bright, 0.0048, 0.0048, 0.036, 8, sd * (0.020 + i * 0.005), 0.010 + i * 0.006, -0.140 - i * 0.032, 0, sd * 0.14);
  });
  for (let i = 0; i < 3; i++) gpBox(g, core, 0.048 + i * 0.008, 0.003, 0.003, 0, 0.016 + i * 0.007, -0.156 - i * 0.032);
  gpCyl(g, steel, 0.024, 0.024, 0.016, 16, 0, 0.010, -0.250);
  gpCyl(g, inner, 0.0130, 0.0130, 0.010, 12, 0, 0.010, -0.256);
  // Heat exchanger behind the receiver.
  gpBox(g, steel, 0.048, 0.048, 0.080, 0, 0.010, 0.174);                // (starts inside the body)
  for (let i = 0; i < 8; i++) gpBox(g, bright, 0.052, 0.044, 0.005, 0, 0.010, 0.158 + i * 0.007);
  gpCyl(g, inner, 0.014, 0.014, 0.016, 12, 0, 0.010, 0.220);
  // Grip, trigger.
  gpGrip(g, grip, 0.068, -0.022, 0.036);
  gpTrigger(g, shell, bright, -0.034, 0.058, { r: 0.021, w: 0.006 });
  return gpDone(g, { muzzle: [0.010, -0.278], kick: 0.018, flash: gpFlashBall(0xa8e8ff, 0.032) });
}

function buildAbsZero() {
  // 🧊 A mirrored flask with three cold heads down the barrel: the frost is thickest at the coldest.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x33474f, 104, 0xa8c4cc);
  const mirror= gpPaint(0xc8dce4, 190, 0xffffff);
  const rime  = gpPaint(0xe4f2f8, 18, 0xa4bcc6);
  const cold  = gpGlow(0xcdeeff);
  gpBox(g, shell, 0.044, 0.054, 0.160, 0, 0.010, 0.090);
  gpBox(g, inner, 0.045, 0.008, 0.140, 0, 0.038, 0.090);
  // Vacuum-jacketed dewar with a mirrored inner wall showing through a window.
  gpCyl(g, shell, 0.032, 0.032, 0.130, 16, 0, 0.010, -0.010);
  gpCyl(g, mirror, 0.024, 0.024, 0.126, 16, 0, 0.010, -0.010);
  gpBox(g, inner, 0.010, 0.048, 0.110, 0.030, 0.010, -0.010);       // jacket window
  [-0.070, 0.050].forEach(z => gpCyl(g, steel, 0.035, 0.035, 0.014, 16, 0, 0.010, z));
  gpCyl(g, bright, 0.012, 0.012, 0.010, 14, -0.030, 0.028, 0.010, 0, Math.PI/2);  // vacuum gauge
  gpBox(g, inner, 0.003, 0.009, 0.003, -0.034, 0.032, 0.010, 0, 0, 0.5);
  // Three cold heads, stepping down.
  [[0.026, -0.108], [0.021, -0.166], [0.016, -0.214]].forEach(([r, z], i) => {
    gpCyl(g, steel, r, r, 0.044, 16, 0, 0.010, z);
    for (let f = 0; f < 4; f++) gpCyl(g, bright, r + 0.008, r + 0.008, 0.005, 16, 0, 0.010, z - 0.016 + f * 0.011);
    for (let k = 0; k < 4 + i * 3; k++) {                            // frost, worse further forward
      const a = (k / (4 + i * 3)) * Math.PI * 2;
      gpMesh(g, new THREE.ConeGeometry(0.004 + (k % 2) * 0.002, 0.012 + i * 0.006, 5), rime, Math.cos(a) * (r + 0.009), 0.010 + Math.sin(a) * (r + 0.009), z + (k % 2) * 0.010, Math.PI / 2, 0, a);
    }
  });
  gpCyl(g, cold, 0.0100, 0.0100, 0.010, 12, 0, 0.010, -0.240);
  gpCyl(g, inner, 0.0130, 0.0130, 0.008, 12, 0, 0.010, -0.236);
  // Grip, trigger, stock.
  gpGrip(g, grip, 0.078, -0.022, 0.036);
  gpTrigger(g, shell, bright, -0.034, 0.068, { r: 0.021, w: 0.006 });
  gpBox(g, shell, 0.040, 0.048, 0.086, 0, 0.008, 0.198);
  gpBox(g, rime, 0.042, 0.050, 0.012, 0, 0.008, 0.244, 0.08);
  return gpDone(g, { muzzle: [0.010, -0.262], kick: 0.014, flash: gpFlashBall(0xdff4ff, 0.030) });
}

function buildSolarLance() {
  // ☀️ A collector dish folded over the receiver, a gold cone, a long quartz rod, vanes for the heat.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x4c4636, 108, 0xd0c090);
  const gold  = gpPaint(0xd8a828, 170, 0xfff0b0);
  const quartz= gpPaint(0xfff0c0, 190, 0xffffff, { transparent: true, opacity: 0.52 });
  const hot   = gpGlow(0xffe07a);
  gpBox(g, shell, 0.042, 0.052, 0.170, 0, 0.010, 0.080);
  gpBox(g, inner, 0.043, 0.008, 0.150, 0, 0.036, 0.080);
  // Collector dish, folded back over the receiver.
  gpMesh(g, new THREE.SphereGeometry(0.062, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.6), gold, 0, 0.062, 0.100, Math.PI / 2 + 0.35);
  for (let i = 0; i < 8; i++) gpBox(g, inner, 0.004, 0.058, 0.004, 0, 0.062, 0.100, 0.35, 0, i * 0.4);
  gpCyl(g, steel, 0.010, 0.010, 0.070, 10, 0, 0.048, 0.058, 0.5, 0);   // dish arm
  gpCyl(g, bright, 0.0075, 0.0075, 0.020, 10, 0, 0.062, 0.062);        // focal pickup
  // Gold concentrator cone into the lance rod.
  gpCyl(g, gold, 0.034, 0.014, 0.070, 16, 0, 0.010, -0.020);
  for (let i = 0; i < 3; i++) gpCyl(g, inner, 0.030 - i * 0.007, 0.030 - i * 0.007, 0.005, 16, 0, 0.010, -0.002 - i * 0.020);
  gpCyl(g, quartz, 0.0125, 0.0125, 0.240, 14, 0, 0.010, -0.176);
  gpCyl(g, hot, 0.0055, 0.0055, 0.236, 10, 0, 0.010, -0.176);
  for (let i = 0; i < 4; i++) {
    gpCyl(g, bright, 0.020, 0.020, 0.012, 16, 0, 0.010, -0.084 - i * 0.058);
    for (let s = 0; s < 4; s++) gpBox(g, inner, 0.008, 0.008, 0.014, Math.cos(s / 4 * Math.PI * 2) * 0.019, 0.010 + Math.sin(s / 4 * Math.PI * 2) * 0.019, -0.084 - i * 0.058);
  }
  gpCyl(g, gold, 0.019, 0.019, 0.016, 16, 0, 0.010, -0.304);
  gpCyl(g, hot, 0.0090, 0.0090, 0.006, 12, 0, 0.010, -0.312);
  // Radiator vanes.
  [-1, 1].forEach(sd => {
    for (let i = 0; i < 5; i++) gpBox(g, bright, 0.004, 0.036, 0.024, sd * 0.028, 0.010, 0.020 + i * 0.030, 0, sd * 0.3);
    gpBox(g, steel, 0.008, 0.014, 0.150, sd * 0.024, 0.010, 0.080);
  });
  // Grip, trigger, stock.
  gpGrip(g, grip, 0.064, -0.022);
  gpTrigger(g, shell, bright, -0.034, 0.054);
  gpBox(g, shell, 0.038, 0.046, 0.080, 0, 0.008, 0.190);
  gpBox(g, inner, 0.040, 0.048, 0.012, 0, 0.008, 0.234, 0.08);
  return gpDone(g, { muzzle: [0.010, -0.330], kick: 0.010, flash: gpFlashBall(0xfff0a0, 0.028) });
}

function buildQuantumRepeater() {
  // 🔁 Two matched barrels with a bridge between them, a dial, cartridges in pairs.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x36444e, 118, 0xb4c6d4);
  const glowA = gpGlow(0x5ce0c8);
  const glowB = gpGlow(0xe05ca8);
  gpBox(g, shell, 0.050, 0.052, 0.180, 0, 0.010, 0.070);
  gpBox(g, inner, 0.051, 0.008, 0.160, 0, 0.038, 0.070);
  // Matched barrels, one per phase.
  [[-1, glowA], [1, glowB]].forEach(([sd, col]) => {
    const x = sd * 0.019;
    gpCyl(g, shell, 0.015, 0.015, 0.220, 14, x, 0.010, -0.130);
    for (let i = 0; i < 4; i++) gpCyl(g, bright, 0.0185, 0.0185, 0.008, 14, x, 0.010, -0.062 - i * 0.052);
    gpCyl(g, steel, 0.019, 0.019, 0.016, 14, x, 0.010, -0.248);
    gpCyl(g, col, 0.0085, 0.0085, 0.006, 12, x, 0.010, -0.256);
    gpCyl(g, col, 0.0040, 0.0040, 0.200, 8, x, 0.010, -0.130);      // the entangled line
  });
  // Phase bridge between them, with a standing wave down it.
  gpBox(g, steel, 0.026, 0.012, 0.190, 0, 0.010, -0.116);
  for (let i = 0; i < 10; i++)
    gpBox(g, i % 2 ? glowA : glowB, 0.020, 0.005, 0.008, 0, 0.014 + Math.sin(i * 0.9) * 0.005, -0.036 - i * 0.018);
  gpBox(g, inner, 0.028, 0.006, 0.180, 0, 0.002, -0.116);
  // Coherence dial on top.
  gpCyl(g, steel, 0.019, 0.019, 0.012, 16, 0, 0.046, 0.010, 0, Math.PI/2);
  for (let i = 0; i < 10; i++) gpBox(g, inner, 0.012, 0.005, 0.005, 0, 0.046, 0.010, 0, 0, i * 0.32);
  gpBox(g, glowA, 0.006, 0.006, 0.004, -0.010, 0.058, 0.010);
  gpBox(g, glowB, 0.006, 0.006, 0.004, 0.010, 0.058, 0.010);
  // Split magazine with paired cartridges.
  gpBox(g, shell, 0.044, 0.024, 0.050, 0, -0.026, 0.000);
  [[-1, glowA], [1, glowB]].forEach(([sd, col]) => {
    gpBox(g, shell, 0.018, 0.080, 0.046, sd * 0.012, -0.078, 0.000);
    for (let i = 0; i < 4; i++) gpCyl(g, col, 0.0055, 0.0055, 0.020, 8, sd * 0.012, -0.050 - i * 0.019, 0.000, 0, Math.PI/2);
  });
  gpBox(g, shell, 0.046, 0.010, 0.048, 0, -0.122, 0.000);
  // Grip, trigger, stock.
  gpGrip(g, grip, 0.064, -0.022);
  gpTrigger(g, shell, bright, -0.034, 0.054);
  gpBox(g, shell, 0.042, 0.046, 0.086, 0, 0.008, 0.186);
  gpBox(g, inner, 0.044, 0.048, 0.012, 0, 0.008, 0.234, 0.08);
  return gpDone(g, { muzzle: [-0.019, 0.010, -0.272], kick: 0.010, flash: gpFlashBall(0x9ff0e0, 0.024) });
}

function buildMagnetar() {
  // 🧲 Two horseshoe magnets facing each other, wound with copper, iron filings standing up between them.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x3c4048, 112, 0xb8c0cc);
  const red   = gpPaint(0xb43428, 96, 0xf0a094);
  const blue  = gpPaint(0x2f5ea8, 96, 0x9cc0f0);
  const copper= gpPaint(0xa9622c, 140, 0xf0b077);
  const glow  = gpGlow(0x8ab4ff);
  gpBox(g, shell, 0.046, 0.054, 0.170, 0, 0.010, 0.080);
  gpBox(g, inner, 0.047, 0.008, 0.150, 0, 0.038, 0.080);
  // Two pole pieces facing each other across the gap, colour-coded.
  [[1, red], [-1, blue]].forEach(([sd, col]) => {
    const y = 0.010 + sd * 0.040;
    gpBox(g, shell, 0.034, 0.026, 0.170, 0, y, -0.070);             // leg
    gpBox(g, col, 0.036, 0.024, 0.036, 0, y, -0.166);               // pole face
    gpBox(g, inner, 0.038, 0.006, 0.038, 0, y - sd * 0.013, -0.166);
    for (let i = 0; i < 9; i++) {                                   // field windings
      gpRing(g, copper, 0.023, 0.0038, [5, 14], 0, y, -0.032 - i * 0.012, 0, Math.PI / 2);
    }
    gpBox(g, shell, 0.034, 0.030, 0.040, 0, y, 0.014);              // yoke corner
  });
  gpBox(g, shell, 0.034, 0.090, 0.032, 0, 0.010, 0.026);            // back yoke
  // Iron filings standing up along the flux path across the gap.
  for (let i = 0; i < 11; i++) {
    const t = (i / 10) - 0.5;
    const fy = 0.010 + t * 0.052;
    gpCyl(g, bright, 0.0018, 0.0018, 0.010 + Math.abs(t) * 0.008, 5,
          Math.sin(i * 1.1) * 0.010, fy, -0.190 - Math.abs(t) * 0.012, Math.PI / 2 + t * 0.9, 0);
  }
  gpBox(g, glow, 0.003, 0.062, 0.003, 0, 0.010, -0.192);
  gpBox(g, glow, 0.003, 0.052, 0.003, 0.010, 0.010, -0.204, 0, 0.4);
  // The keeper bar, pulled off its rest and hanging on a chain.
  gpBox(g, steel, 0.030, 0.010, 0.014, 0.030, -0.030, -0.100, 0.3, 0, 0.4);
  for (let i = 0; i < 5; i++) {
    gpRing(g, bright, 0.0042, 0.0014, [4, 8], 0.026 - i * 0.002, -0.014 + i * 0.008, -0.078 - i * 0.004, 0, i % 2 ? Math.PI / 2 : 0, 0.5);
  }
  gpCyl(g, bright, 0.0050, 0.0050, 0.008, 8, 0.022, 0.014, -0.062, 0, Math.PI/2);
  // Grip, trigger, stock.
  gpGrip(g, grip, 0.074, -0.022, 0.036);
  gpTrigger(g, shell, bright, -0.034, 0.064, { r: 0.021, w: 0.006 });
  gpBox(g, shell, 0.040, 0.048, 0.086, 0, 0.008, 0.196);
  gpBox(g, inner, 0.042, 0.050, 0.012, 0, 0.008, 0.244, 0.08);
  return gpDone(g, { muzzle: [0.010, -0.216], kick: 0.018, flash: gpFlashBall(0xb0d0ff, 0.030) });
}

function buildNebulaMortar() {
  // 🌌 A wide bell with a cloud turning in it, three glass shells behind, a curved arm.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x38304c, 106, 0xb0a4d0);
  const neb   = gpPaint(0x8a4ce0, 90, 0xe0c0ff, { transparent: true, opacity: 0.68 });
  const glass = gpPaint(0xd0c4f0, 180, 0xffffff, { transparent: true, opacity: 0.50 });
  const glow  = gpGlow(0xc08aff);
  gpBox(g, shell, 0.046, 0.056, 0.160, 0, 0.010, 0.090);
  gpBox(g, inner, 0.047, 0.008, 0.140, 0, 0.040, 0.090);
  // Bell with the charge swirling inside.
  gpCyl(g, shell, 0.030, 0.030, 0.110, 16, 0, 0.010, -0.040);
  gpCyl(g, shell, 0.030, 0.050, 0.080, 18, 0, 0.010, -0.132);
  gpCyl(g, inner, 0.044, 0.044, 0.010, 18, 0, 0.010, -0.166);
  for (let i = 0; i < 3; i++) {
    gpRing(g, neb, 0.018 + i * 0.008, 0.0090, [5, 14], 0, 0.010, -0.100 - i * 0.020, Math.PI / 2, 0, i * 0.9);
  }
  gpCyl(g, glow, 0.0075, 0.0075, 0.070, 10, 0, 0.010, -0.110);
  for (let i = 0; i < 4; i++) gpCyl(g, bright, 0.0325, 0.0325, 0.008, 16, 0, 0.010, -0.076 + i * 0.028);
  // Three glass shells on a cylinder: 120 degrees a shot.
  gpPart(g, 'main', () => {
    // Three-round cylinder of glass shells.
    gpCyl(g, steel, 0.036, 0.036, 0.070, 16, 0, 0.010, 0.028);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const cx = Math.cos(a) * 0.020, cy = 0.010 + Math.sin(a) * 0.020;
      gpCyl(g, inner, 0.0140, 0.0140, 0.074, 12, cx, cy, 0.028);
      gpCyl(g, glass, 0.0115, 0.0115, 0.052, 12, cx, cy, 0.028);
      gpCyl(g, neb, 0.0080, 0.0080, 0.044, 10, cx, cy, 0.028);
    }
  }, { x: 0, y: 0.010, z: 0.028 });
  gpCyl(g, bright, 0.0075, 0.0075, 0.076, 10, 0, 0.010, 0.028);     // axis pin
  gpCyl(g, steel, 0.038, 0.038, 0.010, 16, 0, 0.010, 0.066);
  // Curved elevation arm and gas manifold underneath.
  gpRing(g, steel, 0.070, 0.0055, [6, 16, Math.PI * 0.55], 0, 0.010, -0.010, 0, Math.PI / 2, 1.9);
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.010, 0.006, 0.006, 0, -0.048 - i * 0.004, -0.056 + i * 0.024, 0, 0, 0.3);
  gpBox(g, shell, 0.032, 0.020, 0.100, 0, -0.048, 0.026);
  for (let i = 0; i < 3; i++) gpCyl(g, bright, 0.0075, 0.0075, 0.022, 10, 0, -0.062, -0.004 + i * 0.030);
  // Grip, trigger, stock.
  gpGrip(g, grip, 0.082, -0.024, 0.036);
  gpTrigger(g, shell, bright, -0.036, 0.072, { r: 0.021, w: 0.006 });
  gpBox(g, shell, 0.040, 0.048, 0.080, 0, 0.008, 0.198);
  gpBox(g, inner, 0.042, 0.050, 0.012, 0, 0.008, 0.242, 0.08);
  gpDone(g, { muzzle: [0.010, -0.184], kick: 0.030, flash: gpFlashBall(0xd0a8ff, 0.038) });
  g._parts.main._chambers = 3;   // indexes one chamber a shot
  return g;
}

function buildPrismEngine() {
  // 🔷 The Prism Launcher's big brother: a drum of six colours that turns, a six-sided mouth, a lit bar.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x3a3e4a, 126, 0xc4ccd8);
  const glassM= gpPaint(0xe0e8f4, 190, 0xffffff, { transparent: true, opacity: 0.50 });
  const bands = [0xff4a4a, 0xff9a3a, 0xffe04a, 0x4aff8a, 0x4a9aff, 0xa04aff].map(c =>
    gpGlow(c));
  gpBox(g, shell, 0.048, 0.058, 0.180, 0, 0.010, 0.080);
  gpBox(g, inner, 0.049, 0.008, 0.160, 0, 0.042, 0.080);
  // Rotating dispersion drum with six coloured facets.
  gpCyl(g, steel, 0.040, 0.040, 0.080, 6, 0, 0.010, -0.030);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    gpBox(g, bands[i], 0.026, 0.006, 0.062, Math.cos(a) * 0.036, 0.010 + Math.sin(a) * 0.036, -0.030, 0, 0, a);
    gpCyl(g, glassM, 0.0110, 0.0110, 0.084, 10, Math.cos(a) * 0.022, 0.010 + Math.sin(a) * 0.022, -0.030);
  }
  [-0.072, 0.012].forEach(z => {
    gpCyl(g, shell, 0.044, 0.044, 0.012, 6, 0, 0.010, z);
    for (let s = 0; s < 6; s++) gpCyl(g, bright, 0.0042, 0.0042, 0.014, 6, Math.cos(s / 6 * Math.PI * 2) * 0.034, 0.010 + Math.sin(s / 6 * Math.PI * 2) * 0.034, z);
  });
  gpCyl(g, bright, 0.0085, 0.0085, 0.090, 10, 0, 0.010, -0.030);    // drum axle
  // Hexagonal output aperture.
  gpCyl(g, shell, 0.026, 0.026, 0.110, 6, 0, 0.010, -0.140);
  gpCyl(g, steel, 0.032, 0.032, 0.018, 6, 0, 0.010, -0.204);
  gpCyl(g, glassM, 0.018, 0.018, 0.006, 6, 0, 0.010, -0.214);
  for (let i = 0; i < 6; i++) gpBox(g, bands[i], 0.004, 0.004, 0.070, Math.cos(i / 6 * Math.PI * 2) * 0.013, 0.010 + Math.sin(i / 6 * Math.PI * 2) * 0.013, -0.150);
  // Cooling manifolds down both flanks.
  [-1, 1].forEach(sd => {
    gpBox(g, steel, 0.010, 0.030, 0.150, sd * 0.026, 0.010, -0.060);
    for (let i = 0; i < 6; i++) gpBox(g, inner, 0.012, 0.020, 0.010, sd * 0.026, 0.010, -0.116 + i * 0.024);
    gpCyl(g, bright, 0.0060, 0.0060, 0.060, 8, sd * 0.026, -0.014, 0.020, 0.2, 0);
  });
  // Spectrum readout bar.
  gpBox(g, inner, 0.036, 0.008, 0.012, 0, 0.052, 0.026);
  bands.forEach((m, i) => gpBox(g, m, 0.005, 0.006, 0.010, -0.014 + i * 0.0056, 0.058, 0.026));
  // Grip, trigger, stock.
  gpGrip(g, grip, 0.074, -0.024, 0.036);
  gpTrigger(g, shell, bright, -0.036, 0.064, { r: 0.021, w: 0.006 });
  gpBox(g, shell, 0.042, 0.048, 0.086, 0, 0.008, 0.198);
  gpBox(g, inner, 0.044, 0.050, 0.012, 0, 0.008, 0.246, 0.08);
  return gpDone(g, { muzzle: [0.010, -0.234], kick: 0.014, flash: gpFlashBall(0xffffff, 0.028) });
}

function buildVoidHarvester() {
  // 🕯️ A funnel with curved vanes, three jars that fill, a carousel of vials.
  const { g, steel, bright, inner, grip } = gunKit();
  const shell = gpPaint(0x2e3038, 110, 0xa4a8b8);
  const jar   = gpPaint(0xb8c0d0, 180, 0xffffff, { transparent: true, opacity: 0.44 });
  const voidM = gpPaint(0x140e20, 170, 0x7a5cc0);
  const glow  = gpGlow(0x8a5cff);
  gpBox(g, shell, 0.046, 0.056, 0.170, 0, 0.010, 0.080);
  gpBox(g, inner, 0.047, 0.008, 0.150, 0, 0.040, 0.080);
  // Collection funnel with inward-curving vanes.
  gpCyl(g, shell, 0.022, 0.022, 0.120, 16, 0, 0.010, -0.050);
  gpCyl(g, steel, 0.024, 0.052, 0.080, 18, 0, 0.010, -0.148);
  gpCyl(g, voidM, 0.040, 0.040, 0.010, 18, 0, 0.010, -0.172);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    gpBox(g, bright, 0.008, 0.034, 0.060, Math.cos(a) * 0.034, 0.010 + Math.sin(a) * 0.034, -0.150, 0, 0.4, a);
  }
  gpCyl(g, glow, 0.0075, 0.0075, 0.006, 12, 0, 0.010, -0.176);
  gpCyl(g, bright, 0.026, 0.026, 0.012, 16, 0, 0.010, -0.104);
  // Three reservoir jars along the top, filling to different levels.
  [0.30, 0.62, 0.88].forEach((fill, i) => {
    const z = 0.010 + i * 0.052;
    gpCyl(g, jar, 0.017, 0.017, 0.046, 12, 0, 0.052, z);
    gpCyl(g, voidM, 0.0135, 0.0135, 0.044 * fill, 12, 0, 0.052 - 0.022 * (1 - fill), z);
    gpCyl(g, steel, 0.019, 0.019, 0.008, 12, 0, 0.076, z);
    gpCyl(g, bright, 0.0075, 0.0075, 0.010, 10, 0, 0.082, z);
    for (let k = 0; k < 3; k++) gpBox(g, inner, 0.020, 0.003, 0.010, 0, 0.040 + k * 0.012, z);
  });
  gpBox(g, steel, 0.026, 0.014, 0.180, 0, 0.032, 0.062);            // jar rail
  // Sample carousel of sealed vials underneath.
  gpCyl(g, steel, 0.030, 0.030, 0.020, 14, 0, -0.038, 0.030, 0, Math.PI/2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    gpCyl(g, jar, 0.0055, 0.0055, 0.024, 8, Math.cos(a) * 0.021, -0.038 + Math.sin(a) * 0.021, 0.030, 0, Math.PI/2);
    if (i < 4) gpCyl(g, glow, 0.0035, 0.0035, 0.014, 6, Math.cos(a) * 0.021, -0.038 + Math.sin(a) * 0.021, 0.030, 0, Math.PI/2);
  }
  gpBox(g, shell, 0.024, 0.026, 0.030, 0, -0.012, 0.030);
  // Drain line from the funnel back into the receiver.
  for (let i = 0; i < 5; i++)
    gpCyl(g, inner, 0.0060, 0.0060, 0.044, 8, 0.022, -0.006 - i * 0.002, -0.076 + i * 0.040, 0.06, 0);
  gpBox(g, bright, 0.014, 0.014, 0.018, 0.022, -0.010, 0.010);      // inline pump
  // Grip, trigger, stock.
  gpGrip(g, grip, 0.072, -0.024, 0.036);
  gpTrigger(g, shell, bright, -0.036, 0.062, { r: 0.021, w: 0.006 });
  gpBox(g, shell, 0.040, 0.048, 0.086, 0, 0.008, 0.196);
  gpBox(g, inner, 0.042, 0.050, 0.012, 0, 0.008, 0.244, 0.08);
  return gpDone(g, { muzzle: [0.010, -0.192], kick: 0.016, flash: gpFlashBall(0xa88aff, 0.030) });
}

// 🔫 AK-20 off the model sheet: tan and charcoal, a vented brake, a flip-up front sight, a rail of teeth, a hooded optic. Its skins stay on the first shape, buildAK20.
// Outlines are in the sheet's pixels, the muzzle on the left.
// 🔫 AK-20, the default model, built from the model sheet: a boxy tan-and-charcoal rifle. A vented muzzle brake, a flip-up front sight with a notch to look through,
// a long rail of teeth, a tan handguard with four slanted vents, a tan receiver with a red selector, a hooded optic with an orange front lens, and a tan frame stock.
// (The AK-20's skins were drawn on the first shape, buildAK20 below, and stay on it.)
// Outlines are in the sheet's side-view pixels (muzzle on the left); `at` turns them into model units.
function buildAK20Default() {
  const {g,box,oct,rod,finish}=lpKit();
  const K=.00070,Z=px=>-.505+(px-46)*K,Y=py=>.014+(214-py)*K;
  const shell=gpFinish(0x292e33,.48,.20,'polymer'),steel=gpFinish(0x353d45,.34,.76,'steel');
  const edge=gpFinish(0x525b63,.37,.65,'steel'),rubber=gpFinish(0x1e2328,.67,.02,'polymer');
  const recess=gpFinish(0x131a20,.55,.12,'shadow');
  for(const m of [shell,steel,edge,rubber,recess])m.flatShading=true;
  const profile=(mat,width,points,x=0,holes=[])=>{
    const shape=new THREE.Shape();
    points.forEach(([px,py],i)=>i?shape.lineTo(Z(px),Y(py)):shape.moveTo(Z(px),Y(py)));shape.closePath();
    for(const points of holes){const path=new THREE.Path();points.forEach(([px,py],i)=>i?path.lineTo(Z(px),Y(py)):path.moveTo(Z(px),Y(py)));path.closePath();shape.holes.push(path);}
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false,curveSegments:1});
    geo.rotateY(-Math.PI/2);geo.translate(x+width/2,0,0);
    const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=true;g.add(mesh);return mesh;
  };
  const block=(mat,width,x0,y0,x1,y1,x=0)=>box(mat,width,Math.abs(y1-y0)*K,Math.abs(x1-x0)*K,x,Y((y0+y1)/2),Z((x0+x1)/2));
  const disc=(mat,r,px,py,x,thick=.0013)=>oct(mat,r,r,thick,x,Y(py),Z(px),0,Math.PI/2);
  // Slim black receiver, raised dust cover, a recessed action slot and its working charging handle.
  profile(shell,.039,[[578,180],[608,166],[856,166],[886,177],[907,200],[914,236],[898,254],[813,259],[798,271],[742,267],[719,252],[646,251],[581,236]]).name='ak20-tactical-receiver';
  profile(steel,.035,[[594,173],[611,156],[864,156],[886,174],[898,186],[899,211],[607,209],[582,197]]).name='ak20-tactical-dust-cover';
  for(const s of [-1,1]){
    block(recess,.001,632,219,850,238,s*.0205);
    block(steel,.0013,643,224,845,233,s*.0213);
    profile(edge,.001,[[611,193],[867,193],[887,201],[887,204],[864,199],[611,199]],s*.0185);
    for(const [px,py,r]of [[613,224,.0024],[677,245,.0020],[748,244,.0021],[884,229,.0033],[891,247,.0020]]){
      disc(recess,r*1.35,px,py,s*.0213);disc(edge,r,px,py,s*.0224);
    }
    profile(steel,.002,[[705,219],[723,216],[798,229],[810,228],[811,235],[796,240],[720,228],[708,229]],s*.023);
  }
  gpPart(g,'main',()=>{
    block(steel,.012,742,221,780,231,-.025);
    oct(edge,.004,.004,.014,-.033,Y(226),Z(763),0,Math.PI/2);
  },{x:0,y:Y(226),z:Z(763)}).userData.chargingHandle=true;
  block(steel,.026,602,150,869,160);
  for(let i=0;i<13;i++)block(edge,.028,606+i*21.5,149,613+i*21.5,154);
  // Side walls have real slanted cooling slots. The barrel and gas tube remain visible inside them.
  const vents=[];
  for(let row=0;row<2;row++)for(let i=0;i<13;i++){
    const px=284+i*21,py=166+row*43;
    vents.push([[px+6,py],[px+17,py],[px+11,py+17],[px,py+17]]);
  }
  for(const s of [-1,1])profile(shell,.004,[[267,183],[279,163],[300,158],[557,159],[579,173],[583,226],[566,241],[284,239],[265,225]],s*.022,vents).name='ak20-tactical-vent-wall';
  block(steel,.042,281,187,578,201);
  block(shell,.043,297,158,556,163);
  block(shell,.043,284,235,567,241);
  rod(steel,.0065,Z(137),Z(588),.014);
  rod(steel,.0045,Z(278),Z(580),Y(189));
  for(const px of [274,395,560]){
    block(steel,.050,px,184,px+13,238);
    for(const s of [-1,1])disc(edge,.0024,px+6,213,s*.0265);
  }
  for(let i=0;i<12;i++)block(steel,.031,294+i*23,154,303+i*23,160);
  for(let i=0;i<10;i++)block(steel,.034,290+i*27,239,300+i*27,244);
  // Long, gently curved black magazine, with a rim that follows the shell instead of floating ribs.
  block(steel,.031,646,242,727,261);
  gpPart(g,'magazine',()=>{
    profile(rubber,.027,[[648,248],[722,252],[713,305],[699,361],[679,418],[648,489],[581,449],[608,403],[629,348],[642,291]]).name='ak20-tactical-magazine';
    for(const s of [-1,1]){
      profile(shell,.001,[[654,266],[663,266],[655,315],[641,370],[620,421],[599,451],[591,448],[611,415],[633,364],[647,312]],s*.0145);
      profile(shell,.001,[[706,269],[712,269],[702,322],[686,378],[666,431],[648,470],[642,467],[660,427],[680,374],[696,318]],s*.0145);
    }
    profile(steel,.031,[[584,441],[651,480],[648,490],[577,450]]);
  },{x:0,y:Y(254),z:Z(683)});
  profile(rubber,.031,[[820,253],[866,259],[876,287],[913,370],[909,383],[874,395],[857,391],[839,345],[828,295]]).name='ak20-tactical-grip';
  for(const s of [-1,1]){
    profile(shell,.001,[[836,278],[858,281],[895,371],[876,381],[859,345]],s*.0165);
    for(let i=0;i<5;i++)block(recess,.001,848+i*5,314+i*12,871+i*5,317+i*12,s*.0176);
  }
  profile(steel,.009,[[741,251],[813,252],[826,265],[825,294],[816,307],[750,306],[740,294]],0,
    [[[750,263],[810,263],[816,269],[816,291],[810,298],[754,297],[748,290]]]).name='ak20-tactical-open-guard';
  profile(recess,.005,[[787,255],[796,256],[794,271],[800,280],[794,290],[786,284],[784,271]]);
  profile(steel,.007,[[724,250],[736,249],[737,279],[731,288],[725,286]]);
  const anchor=new THREE.Mesh(new THREE.TorusGeometry(.019,.003,4,10),new THREE.MeshBasicMaterial({visible:false}));
  anchor.rotation.y=Math.PI/2;anchor.position.set(0,Y(276),Z(782));g.add(anchor);
  // Compact adjustable stock, cheek riser, diagonal through-slots and a separate rubber buttpad.
  block(steel,.030,904,212,949,252);
  const stockSlots=[];
  for(let i=0;i<8;i++){const px=951+i*18;stockSlots.push([[px,226],[px+7,226],[px+19,246],[px+12,246]]);}
  profile(shell,.032,[[934,212],[1109,212],[1115,226],[1112,264],[950,259],[929,249]],0,stockSlots).name='ak20-tactical-slotted-stock';
  block(rubber,.035,942,194,1108,213);
  profile(steel,.036,[[1105,212],[1115,201],[1138,205],[1148,221],[1144,309],[1132,319],[1104,316],[1100,300]]);
  profile(rubber,.039,[[1135,208],[1149,216],[1149,309],[1139,320],[1127,319],[1135,298]]).name='ak20-tactical-buttpad';
  for(const s of [-1,1]){disc(edge,.0032,920,229,s*.020);disc(recess,.0023,1123,232,s*.019);}
  // Raised irons, with an open front-tower window and an unobstructed center post.
  profile(steel,.022,[[144,226],[147,188],[151,161],[174,161],[178,189],[181,228]],0,
    [[[154,194],[169,194],[172,210],[153,210]]]).name='ak20-tactical-front-tower';
  const sightY=Y(148),rearZ=Z(609),frontZ=Z(162);
  block(steel,.021,590,154,622,170);
  for(const s of [-1,1]){
    box(steel,.004,.012,.009,s*.008,sightY-.001,rearZ);
    box(edge,.0035,.013,.008,s*.0075,sightY-.001,frontZ);
  }
  box(steel,.008,.009,.008,0,sightY-.011,frontZ);
  box(recess,.0026,.007,.004,0,sightY-.0045,frontZ);
  disc(edge,.0024,161,177,-.013);
  // Slotted brake: six low-poly struts between hollow end rings, not a capped cylinder.
  for(const [px0,px1]of [[46,58],[122,137]]){
    const h=(px1-px0)*K,z=Z((px0+px1)/2);
    for(const [r,mat,side]of [[.0105,steel,THREE.FrontSide],[.0044,recess,THREE.BackSide]]){
      const tube=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,8,1,true),mat.clone());tube.material.side=side;tube.rotation.x=Math.PI/2;tube.position.set(0,.014,z);g.add(tube);
    }
    for(const px of [px0,px1]){const ring=new THREE.Mesh(new THREE.RingGeometry(.0044,.0105,8),edge.clone());ring.material.side=THREE.DoubleSide;ring.position.set(0,.014,Z(px));g.add(ring);}
  }
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    box(steel,.003,.0038,66*K,Math.cos(a)*.0078,.014+Math.sin(a)*.0078,Z(90),0,0,a-Math.PI/2);
  }
  g._sightLine={space:g,rear:new THREE.Vector3(0,sightY,rearZ),front:new THREE.Vector3(0,sightY,frontZ)};
  g.userData.hands={rear:[.004,Y(329),Z(867)],front:[-.004,Y(239),Z(424)]};
  g._anchorOverride={mag:{x:0,y:Y(263),z:Z(682)},breech:{x:-.029,y:Y(226),z:Z(763)}};
  g.userData.hipOffset = [.11,.04,.07];   // nearer and further right, so the left arm does not hide it
  return finish(.014,-.505,.015);
}
// Today's AK20 until 2027-01-01, now the Polygon skin.
function buildAK20Polygon() {
  const g = new THREE.Group();
  const ink = lpSteel(0x383c46, 0.35, 0.70), slate = lpSteel(0x62637a, 0.31, 0.74);
  const tan = lpSteel(0xb88f68, 0.35, 0.64), pale = lpSteel(0xbabbc8, 0.25, 0.80);
  const red = gpFinish(0xba3942, .45, .05, 'polymer'), hollow = gpFinish(0x0b0c10, .90, 0, 'polymer');
  [[red, 0x6a161c]].forEach(([m, own]) => { m.emissive.setHex(own); });
  const K = 0.00047, at = (px, py) => [0.085 + (px - 1470) * K, 0.018 - (py - 305) * K];
  const Z = px => at(px, 0)[0], Y = py => at(0, py)[1];
  const plate = (mat, width, pts, x = 0) => gpPlate(g, mat, pts.map(([px, py]) => at(px, py)), width, x);
  const block = (mat, width, px0, py0, px1, py1, x = 0) => gpBox(g, mat, width, (py1 - py0) * K, (px1 - px0) * K, x, Y((py0 + py1) / 2), Z((px0 + px1) / 2));
  // An eight-sided length along the barrel: half width `w`, `cut` off each corner, with an optional hole down it.
  const eight = (path, w, y0, y1, cut) => { [[-w + cut, y1], [w - cut, y1], [w, y1 - cut], [w, y0 + cut], [w - cut, y0], [-w + cut, y0], [-w, y0 + cut], [-w, y1 - cut]].forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath(); return path; };
  const along = (mat, px0, px1, w, py0, py1, cut, hole) => {
    const shape = eight(new THREE.Shape(), w, Y(py1), Y(py0), cut);
    if (hole) shape.holes.push(eight(new THREE.Path(), hole[0], Y(hole[2]), Y(hole[1]), hole[3]));
    const m = gpMesh(g, new THREE.ExtrudeGeometry(shape, { depth: (px1 - px0) * K, bevelEnabled: false }), mat, 0, 0, Z(px0)); m.castShadow = true; return m;
  };
  // ── muzzle brake and barrel
  along(slate, 28, 214, 0.021, 262, 348, 0.006, [0.0095, 282, 330, 0.002]);
  along(slate, 28, 56, 0.0222, 258, 352, 0.006, [0.0100, 280, 332, 0.002]);
  block(hollow, 0.028, 196, 272, 212, 340);
  for (const s of [-1, 1]) for (const px of [58, 117]) block(hollow, 0.0012, px, 284, px + 36, 326, s * 0.0214);
  gpCyl(g, ink, 0.0105, 0.0105, 190 * K, 8, 0, Y(306), Z(305));
  along(slate, 262, 400, 0.0150, 272, 338, 0.005);
  along(ink, 398, 532, 0.0220, 258, 350, 0.006);
  // ── the front sight: a block on the barrel and two ears with a notch between them
  block(ink, 0.040, 436, 196, 532, 262);
  block(slate, 0.046, 438, 160, 492, 236);
  block(ink, 0.030, 376, 210, 440, 246);
  for (const s of [-1, 1]) {
    gpCyl(g, pale, 0.0045, 0.0045, 0.003, 8, s * 0.0240, Y(192), Z(466), 0, Math.PI / 2);
    plate(slate, 0.0065, [[468, 166], [470, 56], [524, 56], [526, 166]], s * 0.0098);
    block(pale, 0.0078, 470, 52, 524, 68, s * 0.0098);
  }
  // ── the rail: a charcoal spine the length of the gun, teeth along it
  plate(ink, 0.034, [[528, 168], [1500, 164], [1500, 196], [528, 198]]);
  for (const [a, b] of [[540, 580], [618, 660], [688, 726], [755, 790], [812, 852], [876, 912], [942, 976], [1008, 1042], [1074, 1108], [1142, 1178]]) {
    block(ink, 0.028, a, 148, b, 170); block(slate, 0.028, a, 144, b, 153);
  }
  plate(slate, 0.042, [[532, 196], [1500, 192], [1560, 200], [1560, 252], [532, 250]]);
  for (const s of [-1, 1]) block(hollow, 0.0012, 636, 208, 808, 233, s * 0.0228);
  // ── the tan handguard, four slanted vents a side, teeth underneath
  plate(tan, 0.052, [[528, 238], [896, 236], [948, 258], [948, 362], [888, 376], [540, 378], [528, 366]]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const x = 592 + i * 58;
    plate(hollow, 0.0014, [[x + 23, 275], [x + 51, 275], [x + 26, 317], [x - 2, 317]], s * 0.0274);
  }
  plate(ink, 0.040, [[586, 372], [866, 372], [860, 390], [590, 392]]);
  for (const [a, b] of [[594, 642], [662, 712], [734, 782], [810, 856]]) block(slate, 0.058, a, 357, b, 406);
  // ── the receiver
  plate(tan, 0.047, [[942, 250], [1522, 252], [1524, 358], [1500, 394], [1262, 400], [1246, 478], [1042, 442], [1052, 364], [946, 360]]).name = 'receiver';
  plate(tan, 0.051, [[1040, 422], [1246, 452], [1244, 480], [1040, 448]]);                              // the magwell lip
  plate(tan, 0.050, [[1052, 250], [1230, 252], [1200, 286], [1056, 284]]);
  for (const s of [-1, 1]) {
    block(hollow, 0.0014, 1020, 299, 1228, 325, s * 0.0252);
    block(hollow, 0.0014, 1370, 297, 1500, 320, s * 0.0252);
    block(red, 0.0030, 1412, 330, 1464, 358, s * 0.0258);
    block(slate, 0.0070, 1296, 350, 1416, 386, s * 0.0275);
    block(ink, 0.0050, 1306, 380, 1384, 392, s * 0.0265);
    block(ink, 0.0060, 1206, 356, 1262, 404, s * 0.0268);
    gpCyl(g, pale, 0.0038, 0.0038, 0.003, 8, s * 0.0300, Y(380), Z(1236), 0, Math.PI / 2);
    gpCyl(g, ink, 0.0032, 0.0032, 0.002, 8, s * 0.0250, Y(300), Z(1318), 0, Math.PI / 2);
  }
  // the charging handle: the stubby knob above the handguard, so it runs back on a reload
  gpPart(g, 'main', () => { for (const s of [-1, 1]) block(ink, 0.010, 898, 212, 958, 248, s * 0.0262); }).userData.chargingHandle = true;
  plate(ink, 0.016, [[1250, 482], [1272, 492], [1372, 490], [1402, 468], [1402, 494], [1378, 510], [1266, 510], [1250, 498]]);   // the guard
  plate(slate, 0.007, [[1322, 396], [1356, 396], [1338, 474], [1318, 466]]);                            // and the trigger
  // ── the block the stock hinges on, and the small riser ahead of it
  plate(slate, 0.050, [[1524, 196], [1570, 174], [1638, 178], [1642, 356], [1570, 360], [1568, 262], [1524, 250]]);
  for (const s of [-1, 1]) gpCyl(g, ink, 0.0050, 0.0050, 0.003, 8, s * 0.0270, Y(300), Z(1608), 0, Math.PI / 2);
  plate(slate, 0.028, [[1480, 120], [1540, 114], [1560, 140], [1562, 196], [1480, 196]]);
  // ── the optic: a deck on the rail, a hooded window you look through
  plate(slate, 0.036, [[1206, 100], [1296, 96], [1296, 116], [1346, 116], [1346, 96], [1444, 102], [1444, 160], [1206, 166]]);
  plate(ink, 0.040, [[1206, 140], [1444, 138], [1444, 162], [1206, 166]]);
  for (const s of [-1, 1]) {
    plate(slate, 0.0048, [[1264, 118], [1278, 20], [1396, 16], [1414, 118]], s * 0.0186);
    gpCyl(g, ink, 0.0072, 0.0072, 0.004, 8, s * 0.0215, Y(136), Z(1262), 0, Math.PI / 2);
    block(slate, 0.008, 1344, 98, 1416, 150, s * 0.0222);
  }
  plate(slate, 0.042, [[1276, 15], [1398, 13], [1404, 33], [1270, 35]]);                                // the roof
  const sightY = Y(62);
  gpMesh(g, new THREE.PlaneGeometry(0.033, 0.033), new THREE.MeshBasicMaterial({ color: 0xff9a1f, side: THREE.FrontSide }), 0, Y(64), Z(1276), 0, Math.PI);                         // orange from the front, clear from behind
  gpMesh(g, new THREE.PlaneGeometry(0.033, 0.004), gpGlow(0xff6a14), 0, Y(99), Z(1266), -Math.PI / 2);                    // and its spill on the deck
  gpMesh(g, new THREE.PlaneGeometry(0.033, 0.033), gpGlow(0xffc070, 0.07, { depthWrite: false, side: THREE.DoubleSide }), 0, Y(64), Z(1282));
  gpMesh(g, new THREE.CircleGeometry(0.00125, 10), new THREE.MeshBasicMaterial({ color: 0xff2a22, transparent: true, depthWrite: false }), 0, sightY, Z(1286)).renderOrder = 6;
  g._sightLine = { space: g, rear: new THREE.Vector3(0, sightY, 0.100), front: new THREE.Vector3(0, sightY, -0.450) };
  // ── the magazine, ribbed, with a shoe: its own part, so the reload drops it
  gpPart(g, 'magazine', () => {
    plate(slate, 0.028, [[1056, 430], [1232, 466], [1198, 648], [1030, 618]]);
    for (const [a, b] of [[1098, 1076], [1166, 1146]]) for (const s of [-1, 1]) plate(ink, 0.0014, [[a, 466], [a + 18, 470], [b + 14, 616], [b - 4, 612]], s * 0.0158);
    plate(slate, 0.036, [[1022, 606], [1210, 640], [1200, 674], [1018, 642]]);
  }, { x: 0, y: Y(450), z: Z(1140) });
  // ── the grip and its heel
  plate(slate, 0.032, [[1392, 402], [1520, 398], [1546, 456], [1626, 604], [1478, 650], [1432, 502], [1396, 470]]);
  plate(ink, 0.0345, [[1428, 440], [1500, 438], [1572, 590], [1500, 610]]);
  plate(slate, 0.038, [[1462, 622], [1620, 574], [1634, 626], [1490, 668]]);
  // ── the stock: a tan bar and frame, a charcoal pad ridged on the back
  plate(tan, 0.040, [[1640, 190], [1694, 193], [1712, 206], [1988, 224], [2006, 242], [2006, 312], [1802, 314], [1768, 362], [1640, 362]]);
  plate(pale, 0.030, [[1742, 210], [1982, 225], [1982, 233], [1742, 219]]);
  plate(ink, 0.044, [[1642, 262], [1712, 262], [1712, 308], [1642, 308]]);
  for (const s of [-1, 1]) block(hollow, 0.0012, 1948, 264, 1978, 282, s * 0.0218);
  plate(tan, 0.032, [[1798, 306], [1864, 334], [1986, 470], [1990, 522], [1944, 526], [1798, 366]]);
  plate(tan, 0.034, [[1944, 306], [1994, 306], [1990, 502], [1944, 468]]);
  plate(slate, 0.044, [[2000, 212], [2022, 202], [2066, 206], [2076, 232], [2062, 540], [2006, 546], [1996, 520]]);
  for (let i = 0; i < 7; i++) block(ink, 0.034, 2062, 238 + i * 42, 2080, 262 + i * 42);
  gpDone(g, { muzzle: [Y(306), Z(28) - 0.008], kick: 0.015 });
  g._blended = g._precisionFinish = true;   // the sheet is the whole design: no auto plates or receiver hardware,
  g._hasDefaultAimer = true;                                                            // and its own optic instead of bolted-on iron sights
  g.userData.hands = { rear: [0.004, -0.092, 0.112], front: [-0.004, -0.036, -0.190] };
  return g;
}

function _gunReload(g) { return g._reloadStart && g._reloadDur && !g._inspectMode ? (Date.now() - g._reloadStart) / g._reloadDur : -1; }

// Donut skins are candy metal: a high shininess and a white shine, because there is no surroundings map for a real metal material to reflect.
function _donutMats(flavor = 'strawberry') {
  // Flavor stays in the glaze; the chassis is dark metal with restrained gold trim.
  const palettes = {
    pink:    { dough:0xd9955a, glaze:0xff4fa8, cream:0xffd9ec, deep:0xe0307f, steel:0xf2b27a, dark:0x7a3a1c, grip:0xb5642e, glow:0xff3d9a },
    caramel: { dough:0xd9a068, glaze:0xcf8f4c, cream:0xffe9c8, deep:0xa86c30, steel:0xeabf86, dark:0x5a3418, grip:0x8a5428, glow:0x9a6430 },
    rose:    { dough:0xe3a070, glaze:0xff7fb8, cream:0xfff0e0, deep:0xc8508a, steel:0xffc8a0, dark:0x7a3a2a, grip:0xb0603a, glow:0xff6aa8 },
  };
  const alias = { strawberry: 'pink', cherry: 'pink', grape: 'pink', blueberry: 'caramel', lemon: 'caramel', orange: 'caramel',
                  vanilla: 'rose', lime: 'rose', mint: 'rose', cosmic: 'rose' };
  const P = palettes[alias[flavor] || flavor] || palettes.pink;
  // Phong with a high shininess and a white specular (there is no environment map for a PBR metal to reflect), and an
  // emissive of its own colour: the glaze and frosting are lit nearly to full, so they glow whatever the room is doing.
  const lit = (color, shininess, emissive, ei) => new THREE.MeshPhongMaterial({
    color, shininess, specular: 0xfff0f6, emissive, emissiveIntensity: ei });
  return {
    dough: lit(0xb58b42, 210, 0x8c561a, 0.10),
    glaze: lit(P.glaze, 240, P.glaze, 0.35),
    cream: lit(0xf3cf74, 250, 0xffb92e, 0.18),
    deep:  lit(0x252b34, 220, P.glow, 0.04),
    steel: lit(0xd8e0e8, 250, 0x000000, 0),
    dark:  lit(0x0b1018, 130, 0x000000, 0),
    grip:  lit(0x171c24, 70, 0x000000, 0),
  };
}

function _donutSprinkleMat(i) {
  const colors = [0xff4a9a, 0xff9ac8, 0xffd27a, 0xffffff, 0xff8a5a, 0xe8a060];   // pink, caramel, gold, icing white
  const c = i % 4 ? 0xf6cb64 : colors[i % colors.length];
  return gpPaint(c, 240, 0xffffff, { emissive: c, emissiveIntensity: .18 });
}

function _donutOctPart(g, mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const bevel = Math.min(w, h, d) * .08;
  const hw = w / 2 - bevel, hh = h / 2 - bevel, cut = Math.min(hw, hh) * .48;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + cut, -hh);
  shape.lineTo(hw - cut, -hh); shape.lineTo(hw, -hh + cut);
  shape.lineTo(hw, hh - cut); shape.lineTo(hw - cut, hh);
  shape.lineTo(-hw + cut, hh); shape.lineTo(-hw, hh - cut);
  shape.lineTo(-hw, -hh + cut); shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: d - 2 * bevel, steps: 1,
    bevelEnabled: true, bevelSegments: 1, bevelSize: bevel, bevelThickness: bevel, curveSegments: 1 });
  geometry.translate(0, 0, -d / 2 + bevel);
  const part = gpMesh(g, geometry, mat, x, y, z, rx, ry, rz); part.castShadow = true; part.userData.donutOctagonal = true; return part;
}

function _buildDonutRing(radius = 0.038, tube = 0.010, glazeScale = 0.92, flavor = 'strawberry') {
  tube *= .52;
  const mats = _donutMats(flavor);
  const ring = new THREE.Group();
  gpRing(ring, mats.dough, radius, tube, [8, 32], 0, 0, 0).castShadow = true;
  const glaze = gpRing(ring, mats.glaze, radius, tube * 0.42, [8, 32, Math.PI * 2], 0, 0, tube * 0.36); glaze.castShadow = true; glaze.scale.set(glazeScale, glazeScale, 1.03);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    const r = radius + (i % 3 - 1) * tube * 0.26;
    gpMesh(ring, new THREE.BoxGeometry(tube * 0.62, tube * 0.16, tube * 0.18), _donutSprinkleMat(i), Math.cos(a) * r, Math.sin(a) * r, tube * 0.84, 0, 0, a + (i % 2 ? 0.9 : -0.45)).userData.eqFx = true;
  }
  return ring;
}

function _addDonutOrbit(g, radius = 0.075, z = -0.060) {
  const rails = [];
  for (let i = 0; i < 2; i++) {
    const rail = gpRing(g, gpGlow(0xffd36a), radius * .64, .0009, [4, 32, Math.PI * .72], 0, .018, z, 0, 0, i * Math.PI); rail.userData.eqFx = true; rails.push(rail);
  }
  g._donutSleek = true;
  g._calm = () => { rails.forEach(s => { s.visible = false; }); };
  g._tick = (dt, now, assembling) => {
    rails.forEach((s, i) => {
      s.visible = !assembling;
      s.rotation.z = now * .45 + i * Math.PI;
    });
  };
}

function buildDonutFragGrenade() {
  const g = new THREE.Group();
  const M = _donutMats('lime');
  const body = _buildDonutRing(0.043, 0.014, 0.95, 'lime');
  body.rotation.x = Math.PI / 2;
  body.userData.donutMain = true;
  g.add(body);
  gpCyl(g, M.dark, 0.016, 0.018, 0.020, 8, 0, 0.053, 0, 0);
  _donutOctPart(g, M.steel, 0.030, 0.006, 0.014, 0.012, 0.061, 0);
  _donutOctPart(g, M.steel, 0.007, 0.066, 0.014, 0.031, 0.026, 0, 0, 0, 0.24);
  gpCyl(g, M.steel, 0.0022, 0.0022, 0.036, 6, -0.010, 0.059, 0, 0, Math.PI / 2);
  gpRing(g, M.steel, 0.014, 0.0025, [6, 14], -0.030, 0.059, 0, 0, Math.PI / 2);
  _addDonutOrbit(g, 0.064, 0);
  g._supportEquip = 'donutbuild';
  g.position.set(0.10, -0.12, -0.20);
  return g;
}

// 🔫 SG-8: a pump shotgun in grey and black, six red shells racked down its left side. Its skins stay on the first shape, buildSG8.
// SG-8
// SG-8 default: the second photo's black pump, angular integrated stock and alternating shell carrier.
// (The SG-8's skins were drawn on the first shape, buildSG8 below, and stay on it.)
function buildSG8Default() {
  const {g,M,plate,box,oct,rod,finish} = lpKit();
  const metal=gpFinish(0x303942,.36,.72,'steel'), polymer=gpFinish(0x292f36,.58,.03,'polymer');
  const stockMat=gpFinish(0x39414a,.53,.04,'polymer'), inset=gpFinish(0x20272e,.64,.03,'polymer');
  const shellRed=gpFinish(0x943346,.47,.03,'polymer'), brass=lpSteel(0xc3a25b,.28,.78);
  for (const m of [metal,polymer,stockMat,inset,shellRed]) m.flatShading=true;
  const bits=lpBits(g,{pale:M.mid,mid:M.dark,steel:metal,dark:inset,black:polymer,brass});
  plate(metal,.034,[[-.068,-.017],[-.068,.026],[-.053,.038],[.044,.038],[.065,.022],[.066,-.018],[.045,-.025],[-.047,-.025]]).name='sg8-photo-receiver';
  plate(polymer,.018,[[-.048,.038],[.042,.038],[.042,.041],[-.048,.041]]);
  box(inset,.019,.002,.052,0,-.026,.004);
  box(inset,.0012,.014,.046,.0187,.012,-.010);
  box(M.mid,.0014,.010,.038,.0195,.014,-.010);
  // Slim parallel tubes and a plain recessed bore, not the former breaching crown.
  rod(metal,.0086,-.404,-.066,.020).name='sg8-photo-barrel';
  rod(polymer,.0058,-.4055,-.404,.020);
  rod(metal,.0090,-.339,-.067,-.005).name='sg8-photo-magazine-tube';
  rod(inset,.0100,-.347,-.333,-.005);
  rod(M.dark,.0080,-.350,-.347,-.005);
  box(metal,.008,.031,.009,0,.008,-.335);
  // The ribbed forend and its two action bars remain one animated pump assembly.
  gpPart(g,'main',() => {
    rod(polymer,.0178,-.294,-.147,-.008).name='sg8-photo-pump';
    for (let i=0;i<18;i++) rod(inset,.0193,-.278+i*.0066,-.2745+i*.0066,-.008);
    rod(polymer,.0185,-.294,-.281,-.008);
    rod(polymer,.0187,-.159,-.146,-.008);
    for (const x of [-.012,.012]) box(metal,.0032,.004,.085,x,-.008,-.106);
  });
  // Stock outline and sling windows are traced from the second photo after removing its diagonal orientation.
  const C=Math.cos(.34),S=Math.sin(.34),K=.00046;
  const point=([x,y])=>[-.406+((x-65)*C+(y-103)*S)*K,.020+((x-65)*S-(y-103)*C)*K];
  const outline=[[979,457],[1018,486],[1098,562],[1124,562],[1167,540],[1431,655],[1455,695],[1425,807],[1389,864],[1322,841],[1266,780],[1119,684],[1029,638],[1011,584],[971,511]];
  const windows=[[[1244,654],[1274,668],[1250,720],[1225,706]],[[1287,677],[1324,696],[1305,741],[1264,721]]];
  const shape=new THREE.Shape();
  outline.forEach((p,i)=>i?shape.lineTo(...point(p)):shape.moveTo(...point(p)));shape.closePath();
  for(const points of windows) {
    const hole=new THREE.Path();points.forEach((p,i)=>i?hole.lineTo(...point(p)):hole.moveTo(...point(p)));hole.closePath();shape.holes.push(hole);
  }
  const geo=new THREE.ExtrudeGeometry(shape,{depth:.032,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:1,curveSegments:1});
  geo.rotateY(-Math.PI/2);geo.translate(.016,0,0);
  const stock=new THREE.Mesh(geo,stockMat);stock.name='sg8-photo-angular-stock';stock.castShadow=true;g.add(stock);
  const photoPlate=(mat,width,points,x=0)=>plate(mat,width,points.map(point),x);
  photoPlate(polymer,.035,[[1419,662],[1455,695],[1425,807],[1389,864],[1376,856],[1408,791],[1434,699]]).name='sg8-photo-buttpad';
  for(const s of [-1,1]) {
    photoPlate(inset,.001,[[1002,488],[1014,492],[1090,573],[1102,620],[1085,632],[1046,610]],s*.0172);
    photoPlate(polymer,.001,[[1144,566],[1175,556],[1395,651],[1384,669],[1171,583]],s*.0173);
    for(const [px,py] of [[1210,647],[1348,731],[1298,801]]) {
      const [z,y]=point([px,py]);
      bits.disc(inset,.0034,.0010,s*.0175,y,z);
      bits.disc(M.dark,.0020,.0010,s*.0186,y,z);
    }
    for(let i=0;i<5;i++) {
      const [z,y]=point([1029+i*8,551+i*10]);
      box(polymer,.001,.0013,.009,s*.0182,y,z,-.45);
    }
  }
  // Open trigger guard and its flat trigger, directly ahead of the stock wrist.
  plate(polymer,.009,[[.006,-.024],[.012,-.024],[.012,-.041],[.022,-.049],[.043,-.049],[.053,-.039],[.052,-.021],[.059,-.021],[.060,-.044],[.046,-.056],[.018,-.056],[.005,-.045]]);
  plate(metal,.005,[[.030,-.024],[.037,-.024],[.035,-.039],[.027,-.043],[.024,-.039]]);
  const anchor=new THREE.Mesh(new THREE.TorusGeometry(.017,.003,4,8),new THREE.MeshBasicMaterial({visible:false}));
  anchor.rotation.y=Math.PI/2;anchor.position.set(0,-.036,.032);g.add(anchor);
  // Six red shells: three brass-up, three brass-down, clipped to the left receiver wall.
  box(polymer,.005,.047,.119,-.0215,.006,.002);
  for(let i=0;i<6;i++) {
    const z=-.048+i*.020,x=-.0315,up=i<3;
    const shell=oct(shellRed,.0070,.0070,.041,x,.004,z,0);shell.name='sg8-photo-shell-'+i;
    oct(brass,.0077,.0077,.009,x,up?.027:-.019,z,0);
    oct(inset,.0025,.0025,.001,x,up?.032:-.024,z,0);
    box(polymer,.004,.028,.010,-.038,.004,z);
  }
  // Small front-mounted light and a restrained orange fiber bead.
  box(inset,.012,.012,.018,-.017,.022,-.367);
  bits.lamp(-.027,.025,-.394,-.337,.0080);
  rod(M.dark,.0086,-.372,-.368,.025,-.027);
  const bead=gpFinish(0xce6b28,.42,.12,'polymer');bead.flatShading=true;
  box(metal,.004,.014,.012,0,.036,-.390);
  box(bead,.0028,.0018,.012,0,.0435,-.390);
  for(const s of [-1,1]) box(polymer,.004,.007,.009,s*.007,.041,.042);
  bits.screws(.0188,[[.022,.048],[-.012,.042]],.0027);
  bits.screw(.0188,-.014,-.050,.0025);
  g._sightLine={space:g,rear:new THREE.Vector3(0,.0445,.042),front:new THREE.Vector3(0,.0445,-.390)};
  g._anchorOverride={mag:{x:0,y:-.027,z:.004},breech:{x:.020,y:.012,z:-.010}};
  g.userData.hipOffset = [.07,.02,.04];   // nearer and further right, so the left arm does not hide it
  return finish(.020,-.406,.025);
}

// 🔭 SR-X, off Andy's two photos: an olive thumbhole stock, a silver spiral-cut bolt, a long plain barrel, a big black scope. No bipod. Its skins stay on buildSRX.
function buildSRXDefault() {
  const { g, M, plate, box, oct, rod, finish, bits, Z, Y, at, bar, tube, knob } = photoKit({ perMetre: 1000, z: [0.433, 0], y: [0.016, 213] });
  const olive = gpMatte(0x839459, .66, .04), shade = gpMatte(0x5f6d40, .70, .04);
  const rubber = gpMatte(0x2b2d30, .82, .02), gun = lpSteel(0x4a4e54, .38, .66), scope = lpSteel(0x3d4146, .46, .52);
  const taper = (mat, rBack, rFront, px0, px1, py) => oct(mat, rBack, rFront, (px1 - px0) / 1000, 0, Y(py), Z((px0 + px1) / 2));
  const stick = (mat, r, a, b) => {                                                             // an eight-sided rod from one point to another
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), run = to.clone().sub(from);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, run.length(), 8), mat);
    m.position.copy(from).addScaledVector(run, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), run.normalize()); m.castShadow = true; g.add(m); return m;
  };
  // ── the stock: one olive piece from the butt to the nose of the forend, with the thumbhole and the trigger opening cut through it
  {
    const shape = new THREE.Shape(), draw = (path, pts) => { at(pts).forEach(([z, y], i) => (i ? path.lineTo(z, y) : path.moveTo(z, y))); path.closePath(); return path; };
    draw(shape, [[168, 221], [300, 221], [388, 221], [440, 218], [545, 222], [748, 224], [756, 231], [756, 249], [747, 258], [700, 260], [522, 263], [515, 273], [447, 274], [437, 285], [427, 290],
      [398, 290], [389, 301], [383, 319], [379, 331], [327, 331], [304, 318], [262, 293], [216, 293], [201, 315], [168, 315]]);
    const thumb = []; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; thumb.push([334 + Math.cos(a) * 24, 272 - Math.sin(a) * 23]); }
    shape.holes.push(draw(new THREE.Path(), thumb), draw(new THREE.Path(), [[396, 255], [431, 255], [437, 262], [432, 277], [423, 282], [401, 282], [394, 273]]));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.040, bevelEnabled: true, bevelThickness: 0.0016, bevelSize: 0.0016, bevelOffset: -0.0016, bevelSegments: 1 });
    geo.rotateY(-Math.PI / 2); geo.translate(0.020, 0, 0);
    const m = gpMesh(g, geo, olive); m.castShadow = true; m.receiveShadow = true;
  }
  plate(olive, 0.045, at([[545, 227], [746, 227], [752, 232], [752, 246], [744, 254], [545, 256]]));      // the forend, a little fatter than the rest
  for (const s of [-1, 1]) { stick(shade, 0.0016, [s * 0.0222, Y(305), Z(348)], [s * 0.0222, Y(297), Z(386)]);      // the seam across the foot of the grip
    box(shade, 0.0012, 0.0022, 0.172, s * 0.0222, Y(246), Z(255)); }
  for (const [px, py] of [[186, 262], [186, 303], [236, 268], [368, 232], [366, 316], [402, 234], [488, 250], [538, 251], [627, 244], [702, 248]]) knob(M.black, px, py, 0.0042, 0.0216, 0.0052);
  knob(rubber, 226, 238, 0.0095, 0.0216, 0.0052); knob(rubber, 266, 238, 0.0095, 0.0216, 0.0052);                                       // the two cheek-rest wheels
  bar(M.black, 0.047, 319, 343, 223, 249); knob(M.steel, 331, 231, 0.0040, 0.0216, 0.0052);                              // the folding hinge block
  bar(M.black, 0.047, 734, 750, 227, 237);                                                               // the stud in the nose
  bar(M.black, 0.012, 708, 718, 259, 266); bar(M.black, 0.050, 188, 200, 292, 297);                     // sling studs
  // ── the cheek rest, and the butt pad: spacers and a ridged rubber end
  plate(rubber, 0.032, at([[172, 209], [180, 206], [282, 207], [289, 213], [286, 222], [172, 222]]));
  box(M.dark, 0.0330, 0.0014, 0.100, 0, Y(215), Z(230));
  plate(M.black, 0.043, at([[146, 212], [171, 212], [171, 318], [146, 318]]));
  plate(rubber, 0.045, at([[130, 213], [146, 213], [146, 319], [130, 319]]));
  plate(rubber, 0.041, at([[119, 216], [130, 213], [130, 319], [119, 315]]));
  for (const px of [130.5, 146]) box(M.dark, 0.0488, 0.103, 0.0014, 0, Y(265.5), Z(px));
  for (let py = 221; py <= 311; py += 9) bar(rubber, 0.041, 113, 121, py, py + 5);
  // ── the receiver, the rear shroud and the rail on top
  plate(gun, 0.030, at([[388, 202], [397, 196], [556, 196], [600, 203], [600, 221], [388, 222]]));
  plate(M.black, 0.034, at([[386, 203], [394, 198], [421, 198], [421, 222], [386, 222]]));
  bar(M.black, 0.022, 422, 566, 189, 197); bits.teeth(gun, 0.0245, Y(188), Z(560), Z(428), 0.0128);
  bits.screws(0.0178, [[Y(214), Z(398)], [Y(214), Z(553)], [Y(214), Z(590)]], 0.0034);
  // the bolt body showing in the port: silver, with a spiral cut round it
  for (const s of [-1, 1]) {
    bar(M.black, 0.0016, 458, 545, 203, 220, s * 0.0166);
    stick(M.pale, 0.0054, [s * 0.0150, Y(212), Z(462)], [s * 0.0150, Y(212), Z(541)]);
    for (let i = 0; i < 6; i++) box(M.dark, 0.0010, 0.0125, 0.0026, s * 0.0207, Y(212), Z(470 + i * 12.5), 0.72);
    for (let i = 0; i < 4; i++) box(M.pale, 0.0008, 0.0024, 0.0050, s * 0.0170, Y(209), Z(568 + i * 7));      // the maker's marks
  }
  // the bolt handle: down and back from the receiver to a black ball -- its own part, so it is worked on a reload
  gpPart(g, 'main', () => {
    stick(gun, 0.0048, [0.014, Y(213), Z(446)], [0.031, Y(222), Z(436)]);
    stick(gun, 0.0040, [0.031, Y(222), Z(436)], [0.039, Y(244), Z(417)]);
    gpMesh(g, new THREE.IcosahedronGeometry(0.0102, 1), M.black, 0.040, Y(248), Z(414)).castShadow = true;
  });
  g._parts.main.userData.chargingHandle = true;
  // ── the magazine: nearly flush, only its floor plate shows; the reload pulls the whole box out
  gpPart(g, 'magazine', () => {
    plate(gun, 0.027, at([[454, 232], [508, 232], [506, 276], [456, 276]]));
    plate(M.black, 0.033, at([[451, 272], [511, 272], [508, 279], [454, 279]]));
    box(M.brass, 0.012, 0.007, 0.044, 0, Y(229), Z(481));
  }, { x: 0, y: Y(246), z: Z(481) });
  g._anchorOverride = { mag: { x: 0, y: -0.040, z: Z(481) }, breech: { x: 0.022, y: Y(210), z: Z(480) } };
  // ── the trigger
  plate(M.black, 0.006, at([[411, 255], [420, 255], [416, 265], [418, 272], [425, 279], [419, 280], [410, 272], [408, 264]]));
  bar(M.black, 0.012, 401, 426, 282, 284);
  gpHandRing(g, -0.038, 0.016);   // hidden: the hand is placed by it
  // ── the barrel: long and plain, a collar just past the receiver, a dark crown
  tube(gun, 0.0122, 598, 652, 213); tube(M.black, 0.0132, 650, 668, 213); tube(gun, 0.0102, 666, 1006, 213);
  bar(M.black, 0.006, 652, 666, 197, 202);
  tube(M.black, 0.0110, 1002, 1012, 213); rod(rubber, 0.0056, Z(1013), Z(1011), Y(213));
  // ── the scope: eyepiece, thin tube, the turret saddle, a long fat objective with a ribbed shade
  const S = 160;
  tube(M.black, 0.0178, 350, 357, S); tube(scope, 0.0165, 356, 381, S); taper(scope, 0.0165, 0.0118, 381, 397, S);
  tube(scope, 0.0118, 396, 549, S); tube(M.black, 0.0146, 414, 426, S);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; bits.box(M.dark, 0.0030, 0.0018, 0.010, Math.cos(a) * 0.0143, Y(S) + Math.sin(a) * 0.0143, Z(420), 0, 0, a - Math.PI / 2); }
  bar(scope, 0.029, 462, 496, 147, 174);
  oct(scope, 0.0108, 0.0108, 0.016, 0, Y(138), Z(478), 0, 0); oct(M.black, 0.0116, 0.0116, 0.008, 0, Y(129), Z(478), 0, 0); box(M.pale, 0.0020, 0.006, 0.0014, 0, Y(138), Z(478) + 0.0108);
  oct(scope, 0.0098, 0.0098, 0.014, -0.021, Y(S), Z(478), 0, Math.PI / 2); oct(M.black, 0.0106, 0.0106, 0.007, -0.030, Y(S), Z(478), 0, Math.PI / 2);
  oct(scope, 0.0086, 0.0086, 0.009, 0.019, Y(S), Z(478), 0, Math.PI / 2);
  taper(scope, 0.0128, 0.0224, 546, 566, S); tube(scope, 0.0224, 565, 601, S); tube(M.black, 0.0250, 600, 655, S);
  for (let px = 608; px <= 648; px += 8) tube(scope, 0.0260, px, px + 3.5, S);
  for (const [r, px, turn, color] of [[0.0205, 656, Math.PI, 0x24465a], [0.0145, 349.4, 0, 0x151b22]]) {
    gpMesh(g, new THREE.CircleGeometry(r, 8, Math.PI / 8), new THREE.MeshBasicMaterial({ color }), 0, Y(S), Z(px), 0, turn);
  }
  // the mount: two rings on a base that reaches forward off the rail
  for (const px of [442, 518]) { tube(M.black, 0.0152, px - 7, px + 7, S); bits.screws(0.0156, [[Y(S), Z(px)]], 0.0030); }
  bar(M.black, 0.020, 430, 506, 183, 190);
  plate(M.black, 0.016, at([[434, 172], [450, 172], [452, 184], [432, 184]]));
  plate(M.black, 0.016, at([[510, 172], [526, 172], [508, 189], [490, 189]]));
  g._sightLine = { space: g, rear: new THREE.Vector3(0, Y(S), 0.120), front: new THREE.Vector3(0, Y(S), -0.223) };
  return finish(0.016, -0.586, 0.010);
}

// 🔫 MP-40, low-poly: a long eight-sided receiver, a ribbed magazine ahead of the grip, a side cocking knob and a wire-frame stock.
// MP-40 default: the photo's black tubular upper, ribbed brown furniture, straight magazine and open folding stock.
function buildMP40Default() {
  const {g,M,plate,box,oct,rod,finish}=lpKit();
  const steel=gpFinish(0x343c43,.35,.73,'steel'), edge=gpFinish(0x475159,.37,.70,'steel');
  const black=gpFinish(0x22292f,.64,.03,'polymer'), brown=gpFinish(0x765039,.56,.03,'wood'), grain=gpFinish(0x4b3429,.62,.02,'wood');
  for(const mat of [steel,edge,black,brown,grain])mat.flatShading=true;
  const Z=px=>-.340+(px-64)*.00046,Y=py=>.012+(211-py)*.00046;
  const profile=(mat,width,points,x=0)=>plate(mat,width,points.map(([px,py])=>[Z(px),Y(py)]),x);
  const block=(mat,width,x0,y0,x1,y1,x=0)=>box(mat,width,Math.abs(y1-y0)*.00046,Math.abs(x1-x0)*.00046,x,Y((y0+y1)/2),Z((x0+x1)/2));
  const disc=(mat,r,px,py,x,thick=.0012)=>oct(mat,r,r,thick,x,Y(py),Z(px),0,Math.PI/2);
  const beam=(mat,r,from,to)=>{
    const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),d=b.clone().sub(a);
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),mat);
    mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());mesh.castShadow=true;g.add(mesh);return mesh;
  };
  // A short exposed barrel ahead of the long tubular receiver.
  rod(steel,.0184,Z(285),Z(834),.012).name='mp40-photo-receiver';
  rod(edge,.0197,Z(274),Z(309),.012);
  rod(steel,.0200,Z(759),Z(811),.012);
  oct(steel,.012,.019, Z(861)-Z(824),0,.012,(Z(861)+Z(824))/2);
  rod(steel,.0080,-.337,Z(280),.012).name='mp40-photo-barrel';
  rod(edge,.0098,-.337,-.326,.012);rod(black,.0046,-.3385,-.337,.012);
  rod(edge,.0092,Z(142),Z(153),.012);
  profile(steel,.009,[[151,225],[265,226],[267,244],[165,250],[157,266],[144,262]]);
  profile(black,.030,[[419,250],[791,266],[837,294],[832,380],[789,405],[553,393],[476,378],[441,337]]).name='mp40-photo-lower-frame';
  for(const s of [-1,1]){
    profile(brown,.0016,[[437,256],[787,272],[820,297],[815,371],[784,388],[551,378],[481,364],[449,330]],s*.0167).name='mp40-photo-brown-panel';
    for(let i=0;i<8;i++)block(grain,.001,469,325+i*6,599,327+i*6,s*.0183);
    profile(grain,.0008,[[469,281],[754,291],[794,308],[792,314],[476,288]],s*.0183);
    disc(black,.0032,493,303,s*.0186);disc(black,.0032,766,311,s*.0186);
  }
  // Ribbed magazine well, then the long straight box; all removable detail follows its reload group.
  profile(steel,.033,[[344,259],[429,268],[441,386],[427,403],[353,392]]);
  for(const s of [-1,1])for(let i=0;i<5;i++)block(edge,.0014,357,281+i*20,397,287+i*20,s*.0181);
  disc(black,.005,418,305,-.019);
  gpPart(g,'magazine',()=>{
    profile(steel,.022,[[363,380],[427,386],[460,769],[445,786],[388,775]]).name='mp40-photo-magazine';
    for(const s of [-1,1]){
      profile(black,.0009,[[378,418],[385,418],[422,744],[414,743]],s*.0128);
      profile(black,.0009,[[401,420],[408,420],[446,744],[438,744]],s*.0128);
      disc(black,.0019,443,635,s*.0138);
    }
    profile(edge,.026,[[385,764],[459,764],[464,783],[444,790],[386,779]]);
  },{x:0,y:Y(389),z:Z(395)});
  // Side cocking slot and a small cylindrical charging knob, not an added rail or optic.
  box(black,.001,.006,.151,-.0185,.011,-.103);
  box(edge,.0012,.004,.045,-.0193,.010,-.118);
  gpPart(g,'main',()=>{
    oct(steel,.0036,.0036,.019,-.026,.014,Z(407),0,Math.PI/2);
    oct(edge,.0060,.0060,.006,-.038,.014,Z(407),0,Math.PI/2);
  }).userData.chargingHandle=true;
  // Slim ribbed brown grip in a dark frame, with an open trigger guard above it.
  profile(black,.028,[[767,390],[817,390],[853,437],[989,626],[974,656],[944,670],[913,655],[848,584],[800,495],[780,447]]).name='mp40-photo-grip';
  for(const s of [-1,1]){
    profile(brown,.0015,[[789,406],[814,407],[837,444],[965,628],[956,645],[941,651],[924,640],[861,574],[818,489],[800,443]],s*.0155);
    for(let i=0;i<15;i++){
      const py=451+i*12,px=819+(py-451)*.59;
      block(grain,.001,px,py,px+34,py+2,s*.0170);
    }
    disc(black,.0031,878,530,s*.0172);
  }
  profile(steel,.009,[[702,386],[710,389],[707,429],[717,451],[751,455],[776,444],[785,410],[792,409],[789,449],[761,466],[714,465],[694,445],[694,413]]);
  profile(black,.005,[[752,391],[760,391],[756,421],[743,439],[733,437],[744,421]]);
  const anchor=new THREE.Mesh(new THREE.TorusGeometry(.018,.003,4,10),new THREE.MeshBasicMaterial({visible:false}));
  anchor.rotation.y=Math.PI/2;anchor.position.set(0,Y(425),Z(747));g.add(anchor);
  // Folding hinge and two narrow stock rails ending at a genuine open oval butt frame.
  profile(steel,.023,[[822,220],[851,235],[896,324],[890,379],[864,388],[831,351],[815,292]]);
  for(const s of [-1,1]){
    disc(black,.011,855,342,s*.014);
    disc(edge,.0075,855,342,s*.017);
    beam(steel,.0033,[s*.016,-.047,Z(876)],[s*.025,-.064,Z(1441)]).name='mp40-photo-stock-rail';
  }
  const rim=new THREE.Shape(),hole=new THREE.Path(),cy=-.086;
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,x=Math.cos(a)*.033,y=cy+Math.sin(a)*.077;
    i?rim.lineTo(x,y):rim.moveTo(x,y);
  }
  rim.closePath();
  for(let i=0;i<16;i++){
    const a=-i*Math.PI/8,x=Math.cos(a)*.0265,y=cy+Math.sin(a)*.069;
    i?hole.lineTo(x,y):hole.moveTo(x,y);
  }
  hole.closePath();rim.holes.push(hole);
  const frameGeo=new THREE.ExtrudeGeometry(rim,{depth:.006,bevelEnabled:true,bevelThickness:.0006,bevelSize:.0006,bevelSegments:1,curveSegments:1});
  frameGeo.translate(0,0,Z(1441)-.003);
  const frame=new THREE.Mesh(frameGeo,steel);frame.name='mp40-photo-open-butt';frame.castShadow=true;g.add(frame);
  oct(edge,.0046,.0046,.061,0,-.064,Z(1441),0,Math.PI/2);
  for(const s of [-1,1])oct(black,.0024,.0024,.002,s*.032,-.064,Z(1441),0,Math.PI/2);
  // Hooded front post and a small rear notch.
  rod(steel,.0094,Z(89),Z(117),.012);
  box(steel,.010,.014,.012,0,.028,Z(105));
  const hood=new THREE.Mesh(new THREE.TorusGeometry(.0095,.0019,4,8),steel);
  hood.position.set(0,.046,Z(105));g.add(hood);
  box(edge,.0018,.011,.004,0,.040,Z(105));
  block(steel,.021,588,158,638,182);
  for(const s of [-1,1])box(edge,.003,.010,.009,s*.0065,.041,Z(609));
  g._sightLine={space:g,rear:new THREE.Vector3(0,.046,Z(609)),front:new THREE.Vector3(0,.046,Z(105))};
  g._anchorOverride={mag:{x:0,y:Y(558),z:Z(412)},breech:{x:-.038,y:.014,z:Z(407)}};
  g.userData.hipOffset = [.11,.04,.07];   // nearer and further right, so the left arm does not hide it
  return finish(.012,-.340,.012);
}
// The tube-built MP-40: the donut MP-40 is made from it.
function buildMP40Tube() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit();
  const bits = lpBits(g, M);
  rod(M.dark, 0.0225, -0.150, 0.118, 0.012);
  rod(M.pale, 0.0238, -0.152, -0.140, 0.012); rod(M.pale, 0.0238, 0.108, 0.122, 0.012);
  box(M.mid, 0.002, 0.012, 0.060, 0.0212, 0.016, -0.040);                                       // ejection port
  plate(M.black, 0.034, [[-0.016, -0.004], [0.112, -0.004], [0.112, -0.026], [0.060, -0.030], [-0.016, -0.026]]);
  rod(M.steel, 0.0092, -0.304, -0.150, 0.012);
  rod(M.mid, 0.0142, -0.176, -0.152, 0.012);
  rod(M.pale, 0.0128, -0.326, -0.302, 0.012); rod(M.black, 0.0066, -0.3275, -0.3255, 0.012);
  plate(M.mid, 0.012, [[-0.272, 0.006], [-0.192, 0.006], [-0.200, -0.012], [-0.250, -0.012]]);   // the rest under the barrel
  plate(M.dark, 0.032, [[-0.084, -0.002], [-0.026, -0.002], [-0.030, -0.040], [-0.082, -0.040]]);
  gpPart(g, 'magazine', () => {
    plate(M.steel, 0.022, [[-0.076, -0.030], [-0.038, -0.030], [-0.040, -0.156], [-0.080, -0.154]]);
    for (const s of [-1, 1]) for (const z of [-0.066, -0.050]) box(M.mid, 0.0014, 0.104, 0.006, s * 0.0128, -0.094, z - 0.001);
    plate(M.pale, 0.026, [[-0.084, -0.152], [-0.036, -0.154], [-0.036, -0.166], [-0.084, -0.164]]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = -0.066 - i * 0.025, z = -0.0575 - i * 0.0007; bits.disc(M.black, 0.0042, 0.0008, s * 0.0126, y, z); bits.disc(M.brass, 0.0027, 0.0008, s * 0.0133, y, z); }   // witness holes
  }, { x: 0, y: -0.030, z: -0.056 });
  gpPart(g, 'main', () => { oct(M.mid, 0.0045, 0.0045, 0.022, -0.031, 0.016, -0.014, 0, Math.PI / 2); oct(M.pale, 0.0085, 0.0085, 0.010, -0.044, 0.016, -0.014, 0, Math.PI / 2); }).userData.chargingHandle = true;
  grip(-0.030, 0.020);
  for (const s of [-1, 1]) { box(M.steel, 0.006, 0.007, 0.176, s * 0.015, 0.000, 0.208); box(M.steel, 0.006, 0.007, 0.172, s * 0.015, -0.032, 0.206, 0.20); }
  plate(M.black, 0.040, [[0.292, 0.014], [0.308, 0.014], [0.312, -0.064], [0.294, -0.064]]);
  // ── the long cocking slot, bands round the receiver, a knurled end cap and barrel nut
  box(M.black, 0.0012, 0.0064, 0.110, -0.0212, 0.016, -0.004);
  rod(M.mid, 0.0236, -0.098, -0.090, 0.012); rod(M.mid, 0.0236, 0.066, 0.074, 0.012);
  rod(M.mid, 0.0200, 0.122, 0.134, 0.012); bits.knurl(0.0200, 0.012, 0.128, 0.0122);
  bits.knurl(0.0142, 0.012, -0.164, 0.018);
  // ── the hooded front sight and the ears round the rear one
  rod(M.mid, 0.0116, -0.296, -0.276, 0.012);
  box(M.dark, 0.0224, 0.0044, 0.012, 0, 0.0305, -0.286); box(M.dark, 0.0224, 0.0030, 0.010, 0, 0.0553, -0.286);
  for (const s of [-1, 1]) { box(M.dark, 0.0030, 0.025, 0.010, s * 0.0098, 0.0425, -0.286); box(M.mid, 0.0030, 0.018, 0.012, s * 0.0138, 0.041, 0.070); box(M.pale, 0.0016, 0.0018, 0.0122, s * 0.0138, 0.0492, 0.070); }
  // ── grip panels, magazine well and its catch
  bits.screws(0.0186, [[-0.015, 0.002], [-0.015, 0.098]], 0.0038);
  for (const s of [-1, 1]) { for (const y of [-0.012, -0.019]) box(M.mid, 0.0012, 0.0028, 0.052, s * 0.0188, y, 0.056); for (const z of [-0.079, -0.031]) box(M.pale, 0.0016, 0.034, 0.005, s * 0.0180, -0.021, z); }
  bits.disc(M.pale, 0.0060, 0.002, -0.0176, -0.024, -0.055); bits.disc(M.black, 0.0027, 0.001, -0.0196, -0.024, -0.055);
  bits.dot(-0.0186, -0.016, 0.022);
  // ── the stock's hinge, ridges on the butt plate, sling loops, grain
  box(M.mid, 0.040, 0.048, 0.014, 0, -0.016, 0.120); bits.screws(0.020, [[-0.004, 0.120], [-0.030, 0.120]], 0.0042);
  for (const y of [-0.006, -0.022, -0.038]) box(M.mid, 0.0446, 0.0032, 0.005, 0, y, 0.3122);
  bits.loop(-0.012, -0.238); bits.loop(-0.040, 0.120);
  bits.grain(-0.030, 0.020, 0.0352);
  // ── a ribbed forend under the receiver, ahead of the magazine
  plate(M.black, 0.034, [[-0.148, -0.004], [-0.086, -0.004], [-0.086, -0.030], [-0.136, -0.030], [-0.148, -0.018]]);
  for (let i = 0; i < 4; i++) box(M.mid, 0.0378, 0.017, 0.0036, 0, -0.017, -0.136 + i * 0.013);
  irons(0.046, 0.070, -0.286, 0.030, 0.019);
  g._anchorOverride = { mag: { x: 0, y: -0.095, z: -0.056 }, breech: { x: -0.026, y: 0.016, z: -0.020 } };
  return finish(0.012, -0.340, 0.012);
}

// 🔫 P90, low-poly: the bullpup shell in dark metal with pale side panels, the see-through magazine of brass rounds along the top, a square sight.
function buildP90Default() {
  const {g,M,plate,box,oct,rod,finish}=lpKit();
  const polymer=gpFinish(0x353a40,.56,.04,'polymer'), inset=gpFinish(0x252b31,.61,.03,'polymer');
  const metal=gpFinish(0x303840,.36,.70,'steel'), rubber=gpFinish(0x1c2228,.72,.02,'polymer');
  for(const mat of [polymer,inset,metal,rubber])mat.flatShading=true;
  const Z=px=>-.284+(px-20)*.00030,Y=py=>.006+(353-py)*.00030;
  const draw=(path,points)=>{points.forEach(([px,py],i)=>i?path.lineTo(Z(px),Y(py)):path.moveTo(Z(px),Y(py)));path.closePath();return path;};
  const profile=(mat,width,points,x=0,holes=[],edgeSize=.0012)=>{
    const shape=draw(new THREE.Shape(),points);
    for(const points of holes)shape.holes.push(draw(new THREE.Path(),points));
    const bevel=Math.min(edgeSize,width*.15);
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:1});
    geo.rotateY(-Math.PI/2);geo.translate(x+width/2,0,0);
    const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=true;g.add(mesh);return mesh;
  };
  const block=(mat,width,x0,y0,x1,y1,x=0)=>box(mat,width,Math.abs(y1-y0)*.00030,Math.abs(x1-x0)*.00030,x,Y((y0+y1)/2),Z((x0+x1)/2));
  const screw=(px,py)=>{
    for(const s of [-1,1]){
      oct(rubber,.0029,.0029,.0010,s*.0198,Y(py),Z(px),0,Math.PI/2);
      oct(M.dark,.0015,.0015,.0012,s*.0205,Y(py),Z(px),0,Math.PI/2);
    }
  };
  // A continuous polymer shell with two actual grip openings and an open front hand stop.
  const outline=[[166,326],[568,333],[574,318],[963,313],[1045,241],[1463,239],[1506,243],[1511,565],[1490,589],[1134,589],[1106,577],[927,634],[916,651],[718,651],[666,632],[621,602],[596,561],[578,546],[529,548],[508,561],[509,591],[524,633],[523,653],[410,653],[366,640],[336,620],[310,590],[290,546],[287,509],[272,480],[246,472],[220,480],[204,494],[197,538],[162,537],[151,465],[148,423],[164,392]];
  const triggerHole=[[432,417],[460,417],[487,432],[503,456],[501,485],[483,509],[462,530],[434,536],[408,528],[387,508],[378,482],[386,452],[403,433]];
  const thumbHole=[[758,413],[843,409],[875,424],[904,450],[915,480],[909,511],[890,532],[867,545],[834,551],[796,543],[758,527],[726,508],[713,482],[710,455],[724,428],[741,418]];
  profile(polymer,.033,outline,0,[triggerHole,thumbHole],.0024).name='p90-photo-body';
  profile(rubber,.040,[[1474,243],[1506,243],[1511,565],[1490,589],[1476,588],[1488,561],[1488,264]]).name='p90-photo-buttpad';
  for(const s of [-1,1]){
    profile(inset,.0008,[[1129,412],[1468,414],[1472,557],[1139,561],[1121,550]],s*.0194);
    block(inset,.0008,167,360,1469,365,s*.0197);
    block(rubber,.0010,1370,557,1442,565,s*.0204);
    block(M.dark,.0012,1378,559,1433,562,s*.0212);
  }
  for(const [px,py] of [[170,439],[313,437],[433,592],[654,438],[714,578],[889,590],[1137,529],[1273,307],[1451,323],[1357,551]])screw(px,py);
  // The top magazine is smoky amber, with crosswise brass cartridges visible through it.
  const clear=gpFinish(0x796139,.26,.03,'polymer');
  clear.transparent=true;clear.opacity=.46;clear.depthWrite=false;clear.flatShading=true;
  gpPart(g,'magazine',()=>{
    profile(clear,.037,[[275,247],[296,243],[979,244],[1001,252],[1001,291],[982,304],[277,305],[267,294],[267,260]]).name='p90-photo-magazine';
    for(let i=0;i<16;i++){
      const z=Z(307+i*41),y=Y(274);
      oct(M.brass,.0032,.0032,.025,0,y,z,0,Math.PI/2);
      oct(M.mid,.0010,.0032,.006,-.0155,y,z,0,Math.PI/2);
    }
    profile(inset,.039,[[268,248],[292,248],[292,300],[268,300]]);
    profile(inset,.039,[[975,246],[1003,248],[1004,291],[978,304]]);
    for(const s of [-1,1])block(inset,.0012,289,300,978,305,s*.0200);
  },{x:0,y:Y(274),z:Z(636)});
  g._parts.magazine.userData.topMagazine=true;
  for(const s of [-1,1])block(inset,.003,278,306,1000,317,s*.020);
  block(metal,.029,1008,266,1040,302);
  // Forward carry bridge, its diagonal magazine strap, and the compact sight from the second photo.
  profile(inset,.031,[[169,123],[234,122],[254,144],[585,130],[612,146],[625,180],[285,220],[255,242],[255,321],[166,327],[154,312],[155,226]],0,
    [[[187,166],[221,158],[233,178],[236,211],[219,224],[184,224]]]);
  profile(inset,.043,[[530,196],[586,187],[625,260],[641,306],[637,335],[575,347],[565,301],[550,250]]).name='p90-photo-magazine-strap';
  block(metal,.028,241,124,580,139);
  for(let i=0;i<9;i++)block(inset,.032,252+i*35,117,273+i*35,125);
  for(const s of [-1,1]){
    block(metal,.001,273,161,498,185,s*.0165);
    for(let i=0;i<5;i++)block(inset,.0014,300+i*32,155,309+i*32,191,s*.0174);
  }
  const optic=new THREE.Group();optic.name='p90-photo-optic';optic.userData.weaponOptic=true;
  optic.position.set(0,Y(66),Z(407));g.add(optic);
  const hood=new THREE.Shape();
  hood.moveTo(-.021,-.020);hood.lineTo(-.021,.016);hood.lineTo(-.014,.026);hood.lineTo(.014,.026);hood.lineTo(.021,.016);hood.lineTo(.021,-.020);hood.closePath();
  const window=new THREE.Path();
  window.moveTo(-.014,-.010);window.lineTo(.014,-.010);window.lineTo(.014,.014);window.lineTo(.009,.019);window.lineTo(-.009,.019);window.lineTo(-.014,.014);window.closePath();hood.holes.push(window);
  const hoodGeo=new THREE.ExtrudeGeometry(hood,{depth:.039,bevelEnabled:true,bevelThickness:.0008,bevelSize:.0008,bevelSegments:1,curveSegments:1});
  hoodGeo.translate(0,0,-.0195);optic.add(new THREE.Mesh(hoodGeo,inset));
  gpBox(optic,inset,.043,.010,.051,0,-.025,0);
  gpCyl(optic,metal,.007,.007,.005,8,.024,-.008,.007,0,Math.PI/2);
  const lens=new THREE.Mesh(new THREE.PlaneGeometry(.027,.027),new THREE.MeshBasicMaterial({color:0xd5a768,transparent:true,opacity:.065,depthWrite:false,side:THREE.DoubleSide}));
  lens.position.set(0,.003,-.016);optic.add(lens);
  const dot=new THREE.Mesh(new THREE.CircleGeometry(.00065,8),new THREE.MeshBasicMaterial({color:0xf34432,side:THREE.DoubleSide}));
  dot.position.set(0,.003,-.015);optic.add(dot);
  g._sightLine={space:optic,rear:new THREE.Vector3(0,.003,.020),front:new THREE.Vector3(0,.003,-.020)};
  // Short ported muzzle, ambidextrous cocking tabs, and the selector inside the trigger guard.
  rod(metal,.0080,-.280,-.238,.006);
  rod(inset,.0100,-.256,-.240,.006);
  rod(metal,.0108,-.282,-.262,.006);
  rod(rubber,.0055,-.2835,-.282,.006);
  for(const s of [-1,1])box(rubber,.001,.005,.009,s*.010,.006,-.272);
  box(rubber,.006,.001,.009,0,.016,-.272);
  gpPart(g,'main',()=>{
    for(const s of [-1,1]){
      block(metal,.003,275,349,553,378,s*.0208);
      profile(inset,.005,[[265,348],[308,346],[323,358],[313,379],[271,382],[252,370]],s*.0245);
    }
  }).userData.chargingHandle=true;
  profile(inset,.009,[[467,498],[538,497],[543,510],[483,525],[466,522]]);
  block(metal,.011,478,505,538,514);
  const anchor=new THREE.Mesh(new THREE.TorusGeometry(.019,.003,4,10),new THREE.MeshBasicMaterial({visible:false}));
  anchor.rotation.y=Math.PI/2;anchor.position.set(0,Y(480),Z(511));g.add(anchor);
  g._anchorOverride={mag:{x:0,y:Y(274),z:Z(636)},breech:{x:-.026,y:Y(363),z:Z(285)}};
  g.userData.hipOffset = [.07,.02,.04];   // nearer and further right, so the left arm does not hide it
  return finish(.006,-.284,.006);
}
// The boxy P90: the specialist's P90 is made from it.
function buildP90Boxy() {
  const { g, M, plate, box, oct, rod, finish } = lpKit();
  const bits = lpBits(g, M);
  plate(M.dark, 0.046, [[-0.190, 0.006], [-0.176, 0.026], [-0.120, 0.030], [-0.096, 0.044], [0.044, 0.044], [0.072, 0.030], [0.130, 0.028], [0.140, -0.012], [0.116, -0.030], [0.040, -0.032], [0.020, -0.056], [-0.014, -0.058], [-0.030, -0.032], [-0.086, -0.030], [-0.104, -0.048], [-0.146, -0.048], [-0.160, -0.020], [-0.186, -0.012]]);
  plate(M.mid, 0.051, [[-0.078, 0.000], [0.052, 0.000], [0.040, 0.028], [-0.064, 0.028]]);
  plate(M.steel, 0.051, [[0.062, -0.010], [0.126, -0.010], [0.120, 0.018], [0.070, 0.018]]);
  plate(M.black, 0.0515, [[-0.130, -0.022], [-0.100, -0.022], [-0.096, 0.002], [-0.134, 0.002]]);   // the thumb hole
  plate(M.black, 0.049, [[-0.150, -0.036], [-0.106, -0.036], [-0.104, -0.048], [-0.146, -0.048]]);
  plate(M.black, 0.049, [[-0.014, -0.040], [0.022, -0.038], [0.016, -0.056], [-0.012, -0.058]]);
  for (const s of [-1, 1]) { box(M.pale, 0.0016, 0.005, 0.108, s * 0.0274, 0.012, -0.012); oct(M.pale, 0.006, 0.006, 0.004, s * 0.027, -0.006, 0.040, 0, Math.PI / 2); }
  const clear = new THREE.MeshStandardMaterial({ color: 0x9aa4ac, roughness: .18, metalness: .35, transparent: true, opacity: 0.45, flatShading: true });
  gpPart(g, 'magazine', () => {
    box(clear, 0.040, 0.020, 0.170, 0, 0.056, -0.010);
    for (let i = 0; i < 7; i++) oct(M.brass, 0.0056, 0.0056, 0.034, 0, 0.056, -0.078 + i * 0.023, 0, Math.PI / 2);
    box(M.black, 0.043, 0.022, 0.022, 0, 0.056, 0.084);
    for (let i = 0; i < 5; i++) box(M.black, 0.014, 0.0009, 0.0024, 0, 0.0664, -0.066 + i * 0.023);   // round counter
  }, { x: 0, y: 0.056, z: -0.010 });
  g._parts.magazine.userData.topMagazine = true;
  gpReflexSight(g, 0, .094, .052, .066);
  rod(M.steel, 0.0076, -0.250, -0.178, 0.006);
  rod(M.pale, 0.0112, -0.262, -0.240, 0.006); rod(M.black, 0.0056, -0.2635, -0.2615, 0.006);
  plate(M.mid, 0.008, [[-0.036, -0.030], [-0.028, -0.030], [-0.032, -0.048], [-0.040, -0.046]]);    // trigger
  gpRing(g, new THREE.MeshBasicMaterial({ visible: false }), 0.020, 0.0034, [4, 10], 0, -0.038, -0.028, 0, Math.PI / 2);
  plate(M.black, 0.048, [[0.132, 0.028], [0.146, 0.026], [0.150, -0.012], [0.136, -0.016]]);        // shoulder pad
  // ── a cocking tab and vent slots each side, seams between the shell's panels
  for (const s of [-1, 1]) {
    box(M.mid, 0.009, 0.004, 0.007, s * 0.0285, 0.016, -0.098); box(M.pale, 0.007, 0.010, 0.018, s * 0.0345, 0.016, -0.096);
    for (let i = 0; i < 3; i++) box(M.black, 0.0012, 0.017, 0.0046, s * 0.0249, 0.012, -0.171 + i * 0.012, 0.45);
  }
  box(M.black, 0.0502, 0.046, 0.0018, 0, 0.002, 0.058); box(M.black, 0.0502, 0.040, 0.0018, 0, 0.002, -0.086);
  // ── the round selector under the trigger, screws
  for (const s of [-1, 1]) { bits.disc(M.steel, 0.0084, 0.002, s * 0.0261, -0.048, 0.004); box(M.pale, 0.0008, 0.0028, 0.013, s * 0.0285, -0.048, 0.004, 0.6); bits.dot(s * 0.0261, -0.040, 0.018); }
  bits.screws(0.0271, [[0.007, 0.078], [-0.002, 0.116], [0.006, -0.062]]);
  bits.screws(0.0246, [[-0.005, -0.172], [0.024, 0.098]], 0.0038);
  // ── the magazine's seat and catch
  for (const s of [-1, 1]) box(M.dark, 0.0034, 0.0070, 0.150, s * 0.0222, 0.0465, -0.012);
  box(M.mid, 0.034, 0.012, 0.012, 0, 0.046, -0.103); box(M.pale, 0.012, 0.004, 0.007, 0, 0.053, -0.103);
  // ── ridges on the front hand stop and the shoulder pad, a laser under the barrel, a crown on the muzzle, a sling loop
  for (const z of [-0.136, -0.126, -0.116]) box(M.mid, 0.0532, 0.009, 0.0028, 0, -0.042, z);
  for (const y of [0.018, 0.006, -0.006]) box(M.mid, 0.0524, 0.0028, 0.008, 0, y, 0.143);
  box(M.black, 0.019, 0.016, 0.034, 0, -0.012, -0.202); box(M.pale, 0.0195, 0.003, 0.006, 0, -0.0045, -0.196);
  gpMesh(g, new THREE.CircleGeometry(0.0055, 8, Math.PI / 8), gpGlow(0xff3a2e), 0, -0.013, -0.2195, 0, Math.PI);
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; box(M.pale, 0.0044, 0.0040, 0.018, Math.cos(a) * 0.0092, 0.006 + Math.sin(a) * 0.0092, -0.270, 0, 0, a - Math.PI / 2); }
  bits.loop(-0.030, 0.106);
  return finish(0.006, -0.284, 0.006);
}

// 🔫 VECTOR, low-poly: the deep wedge ahead of the grip, a long magazine under it, a fat eight-sided muzzle and a short frame stock.
// Photo-referenced Vector: white polymer Super V housing, black furniture and an open folding-stock frame.
function buildVectorDefault() {
  const { g, M, plate, box, oct, rod, finish } = lpKit();
  const bits = lpBits(g, M);
  const white = gpFinish(0xe9eceb, .48, .04, 'polymer');
  const inset = gpFinish(0xa6afae, .57, .03, 'polymer');
  white.flatShading = inset.flatShading = true;
  M.black.color.setHex(0x232629);M.black.roughness = .50;
  plate(white, .036, [[-.208,-.009],[-.208,.027],[-.195,.039],[.098,.039],[.112,.024],[.112,-.009],[.048,-.021],[-.034,-.019]]).name = 'vector-receiver';
  plate(white, .034, [[-.141,-.010],[-.022,-.014],[.004,-.033],[.030,-.117],[.018,-.132],[-.066,-.128],[-.099,-.107]]).name = 'vector-super-v-housing';
  for (const s of [-1, 1]) {
    plate(inset, .0008, [[-.100,-.042],[-.025,-.038],[-.012,-.051],[.008,-.114],[-.058,-.114],[-.081,-.101]], s * .0178);
    plate(white, .0010, [[-.098,-.0435],[-.026,-.0395],[-.0135,-.052],[.006,-.112],[-.057,-.112],[-.0795,-.100]], s * .0187);
    box(M.black, .0012, .031, .029, s * .0202, .010, -.054);                    // recessed side port
    for (let i = 0; i < 3; i++) box(M.dark, .0015, .002, .023, s * .0210, .002 + i * .006, -.054);
    plate(M.dark,.001,[[.008,.029],[.069,.029],[.076,.024],[.004,.024]],s * .0200);
    box(M.black, .0015, .026, .004, s * .0195, -.096, -.080, -.32);
    box(M.black, .0020, .016, .009, s * .0195, -.061, .005, -.30);
    for (let i = 0; i < 3; i++) box(M.dark,.001,.003,.010,s * .0203,.010,-.185 + i * .014);
    // Shallow molded seams and edge flutes break up the broad white flank without widening it.
    const seam = (points) => {
      for (let i = 1; i < points.length; i++) {
        const [z0,y0] = points[i-1], [z1,y1] = points[i];
        const x = Math.max(y0,y1) > -.020 ? .0201 : .0192;
        box(inset,.0008,.0008,Math.hypot(z1-z0,y1-y0),s * x,(y0+y1)/2,(z0+z1)/2,-Math.atan2(y1-y0,z1-z0));
      }
    };
    seam([[-.193,-.007],[-.072,-.007],[-.072,-.012],[-.029,-.012]]);
    seam([[-.129,-.022],[-.037,-.023],[-.020,-.035],[.009,-.118]]);
    for (let i = 0; i < 6; i++) box(inset,.001,.0018,.009,s * .0186,-.077 - i * .006,.009 + i * .0018,-.29);
  }
  box(M.black, .026, .006, .298, 0, .044, -.050);
  bits.teeth(M.black, .031, .049, -.192, .088, .016);
  // Magazine stays a single removable assembly for the existing SMG reload.
  gpPart(g, 'magazine', () => {
    plate(M.black, .025, [[-.066,-.124],[-.030,-.124],[.001,-.243],[-.035,-.245]]);
    for (const s of [-1, 1]) {
      plate(M.dark, .0012, [[-.057,-.151],[-.038,-.151],[-.017,-.231],[-.036,-.231]], s * .014);
      for (let i = 0; i < 3; i++) box(M.black, .0015, .007, .006, s * .015, -.182 - i * .020, -.035 + i * .005);
    }
    plate(M.black, .031, [[-.037,-.237],[.002,-.235],[.006,-.251],[-.036,-.254]]);
  }, { x: 0, y: -.130, z: -.048 });
  rod(M.dark, .009, -.254, -.207, .010);
  rod(M.black, .0115, -.258, -.241, .010);
  rod(M.black, .0065, -.2595, -.258, .010);
  for (const z of [-.244,-.249,-.254]) rod(M.steel, .0118, z, z + .0015, .010);
  gpPart(g, 'main', () => {
    box(M.black, .017, .006, .018, -.029, .023, .071, -.22);
    oct(M.dark, .004, .004, .010, -.035, .025, .064, 0, Math.PI / 2);
  }).userData.chargingHandle = true;

  plate(white, .026, [[.063,-.020],[.098,-.014],[.100,-.045],[.140,-.112],[.131,-.122],[.104,-.115],[.066,-.059]]).name = 'vector-pistol-grip';
  plate(inset, .027, [[.104,-.111],[.140,-.112],[.140,-.122],[.130,-.127],[.101,-.119]]);
  // Thin guard segments preserve the open space between the grip and lower receiver.
  plate(white, .011, [[.003,-.029],[.012,-.029],[.022,-.060],[.038,-.065],[.069,-.061],[.073,-.069],[.038,-.074],[.017,-.067]]);
  plate(M.black, .005, [[.039,-.026],[.045,-.026],[.037,-.053],[.029,-.051]]);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(.019,.0034,4,10), new THREE.MeshBasicMaterial({visible:false}));
  guard.rotation.y = Math.PI / 2; guard.position.set(0,-.044,.033); g.add(guard);

  const stockFrame = gpPart(g,'stock',() => {
    box(M.black, .030, .030, .015, 0, .011, .117);
    oct(M.dark,.007,.007,.034,0,.011,.118,0);
    plate(M.black, .014, [[.123,.022],[.212,.032],[.231,.026],[.278,-.084],[.270,-.096],[.260,-.089],[.218,.013],[.123,.008]]).name = 'vector-stock-arm';
    plate(M.black, .015, [[.258,-.003],[.288,-.003],[.299,-.012],[.302,-.092],[.292,-.103],[.267,-.102],[.265,-.089],[.287,-.088],[.285,-.017],[.257,-.017],[.249,-.028],[.241,-.022]]).name = 'vector-open-stock';
    plate(M.dark,.017,[[.129,.023],[.192,.030],[.199,.024],[.129,.017]]);
    for (const y of [-.020,-.034,-.048,-.062,-.076,-.090]) box(M.dark, .018, .002, .004, 0, y, .299);
    for (const s of [-1,1]) {
      box(M.dark,.0015,.006,.022,s * .009,.014,.155,-.10);
      box(M.steel,.001,.009,.003,s * .0095,.013,.171);
      bits.disc(M.black,.004,.001,s * .016,.011,.118);
      bits.disc(M.steel,.002,.001,s * .017,.011,.118);
      box(M.black,.003,.007,.011,s * .017,.000,.129);
    }
  },{x:0,y:0,z:.117});
  stockFrame.scale.z = .84;

  plate(M.black, .030, [[-.209,-.021],[-.137,-.025],[-.139,-.034],[-.209,-.031]]);
  plate(M.black, .024, [[-.207,-.030],[-.196,-.030],[-.181,-.068],[-.188,-.073]]);
  plate(M.black, .024, [[-.188,-.073],[-.180,-.066],[-.143,-.032],[-.136,-.034],[-.178,-.079]]);
  for (let i = 0; i < 3; i++) box(M.dark, .030, .002, .010, 0, -.060 + i * .007, -.174 + i * .008, -.75);
  box(M.dark, .012, .011, .023, .027, -.009, -.178);
  bits.lamp(.034,-.008,-.214,-.160,.011);
  for (const s of [-1,1]) {
    for (const [y,z] of [[.019,-.109],[.019,-.012],[.018,.092],[-.117,-.055],[-.120,-.012],[-.117,.016]]) {
      bits.disc(M.dark,.0043,.0009,s * .019,y,z);
      bits.disc(M.black,.0027,.0010,s * .020,y,z);
      box(M.mid,.0006,.0008,.0025,s * .021,y,z,.5);
    }
    plate(inset,.0008,[[.071,-.056],[.083,-.055],[.117,-.107],[.108,-.109]],s * .0150);
    for (let i = 0; i < 7; i++) box(white,.001,.0015,.011,s * .0158,-.065 - i * .0055,.085 + i * .0035,-.46);
    box(M.black,.0015,.006,.007,s * .015,-.115,.129,-.4);
  }
  bits.disc(M.black,.005,.0015,-.019,.018,.065);
  box(M.black,.002,.003,.013,-.021,.020,.074,-.35);
  bits.dot(-.020,.030,.068);
  const optic = new THREE.Group();
  optic.position.set(0,0,.010);optic.userData.weaponOptic = true;
  optic.name = 'vector-holographic-sight';
  const hood = new THREE.Shape();
  hood.moveTo(-.027,.064);hood.lineTo(-.027,.110);hood.lineTo(-.019,.125);hood.lineTo(.019,.125);hood.lineTo(.027,.110);hood.lineTo(.027,.064);hood.closePath();
  const aperture = new THREE.Path();
  aperture.moveTo(-.018,.075);aperture.lineTo(.018,.075);aperture.lineTo(.018,.107);aperture.lineTo(.013,.115);aperture.lineTo(-.013,.115);aperture.lineTo(-.018,.107);aperture.closePath();hood.holes.push(aperture);
  const hoodGeo = new THREE.ExtrudeGeometry(hood,{depth:.047,bevelEnabled:true,bevelThickness:.001,bevelSize:.001,bevelSegments:1,curveSegments:1});
  hoodGeo.translate(0,0,-.0235);optic.add(new THREE.Mesh(hoodGeo,M.black));
  gpBox(optic,M.black,.060,.016,.070,0,.059,0);
  gpCyl(optic,M.black,.013,.013,.062,8,.025,.073,-.017,Math.PI/2);
  gpCyl(optic,M.dark,.009,.009,.004,8,-.030,.072,.007,0,Math.PI/2);
  for (const z of [-.009,.015]) {
    gpCyl(optic,M.dark,.006,.006,.004,8,-.030,.085,z,0,Math.PI/2);
    gpBox(optic,M.mid,.0008,.0015,.006,-.0325,.085,z);
  }
  const lens = new THREE.Mesh(new THREE.PlaneGeometry(.035,.039),new THREE.MeshBasicMaterial({color:0x8cbdc5,transparent:true,opacity:.07,side:THREE.DoubleSide,depthWrite:false}));
  lens.position.set(0,.095,-.019);optic.add(lens);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(.00065,8),new THREE.MeshBasicMaterial({color:0xf83b35,side:THREE.DoubleSide}));
  dot.position.set(0,.095,-.018);optic.add(dot);g.add(optic);
  g._sightLine = {space:optic,rear:new THREE.Vector3(0,.095,.024),front:new THREE.Vector3(0,.095,-.024)};
  g._anchorOverride = { mag: {x:0,y:-.184,z:-.032}, breech: {x:-.035,y:.025,z:.064} };
  g.userData.hipOffset = [.07,.02,.04];   // nearer and further right, so the left arm does not hide it
  return finish(.010,-.266,.008);
}

// 🔫 RPD, low-poly: a heavy receiver, a drum of belted brass under it, a gas tube over the barrel, a folded-out bipod and a solid stock.
function buildRPDDefault() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit();
  const bits = lpBits(g, M);
  plate(M.dark, 0.044, [[-0.104, -0.016], [-0.104, 0.032], [-0.088, 0.042], [0.100, 0.042], [0.120, 0.028], [0.120, -0.016], [0.104, -0.025], [-0.088, -0.025]]);
  plate(M.mid, 0.036, [[-0.072, 0.040], [0.052, 0.040], [0.044, 0.052], [-0.064, 0.052]]);          // the feed cover
  box(M.pale, 0.002, 0.006, 0.150, 0.0232, -0.004, 0.006);
  rod(M.steel, 0.0100, -0.386, -0.104, 0.012);
  rod(M.mid, 0.0066, -0.300, -0.104, 0.034);
  rod(M.pale, 0.0082, -0.312, -0.298, 0.034);
  rod(M.pale, 0.0146, -0.408, -0.382, 0.012); rod(M.black, 0.0072, -0.4095, -0.4075, 0.012);
  plate(M.black, 0.046, [[-0.232, 0.006], [-0.104, 0.006], [-0.104, -0.020], [-0.216, -0.020], [-0.232, -0.008]]);
  for (const z of [-0.196, -0.166, -0.136]) box(M.mid, 0.0504, 0.005, 0.014, 0, -0.007, z);
  box(M.mid, 0.030, 0.034, 0.016, 0, 0.022, -0.300);
  for (const s of [-1, 1]) { box(M.steel, 0.007, 0.088, 0.007, s * 0.027, -0.044, -0.334, 0, 0, s * 0.36); box(M.pale, 0.016, 0.007, 0.024, s * 0.043, -0.086, -0.334); }
  gpPart(g, 'magazine', () => {                                                                  // the drum, on its side under the receiver
    oct(M.steel, 0.050, 0.050, 0.046, 0, -0.080, -0.046, 0, Math.PI / 2);
    for (const s of [-1, 1]) { oct(M.mid, 0.038, 0.038, 0.004, s * 0.0245, -0.080, -0.046, 0, Math.PI / 2); oct(M.pale, 0.012, 0.012, 0.006, s * 0.027, -0.080, -0.046, 0, Math.PI / 2); }
    oct(M.mid, 0.0524, 0.0524, 0.007, 0, -0.080, -0.046, 0, Math.PI / 2);                       // the seam round the drum
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; bits.disc(M.pale, 0.0036, 0.0014, s * 0.0265, -0.080 + Math.sin(a) * 0.029, -0.046 + Math.cos(a) * 0.029); }
    box(M.dark, 0.016, 0.008, 0.026, 0, -0.131, -0.046); box(M.pale, 0.050, 0.008, 0.012, 0, -0.031, -0.046);   // the lug under it, the strap that hangs it
  }, { x: 0, y: -0.030, z: -0.046 });
  for (let i = 0; i < 5; i++) {                                                                  // the belt climbing into the left side
    const y = -0.040 + i * 0.0125, x = -0.0285 - Math.sin(i / 4 * Math.PI) * 0.007;
    oct(M.brass, 0.0050, 0.0050, 0.030, x, y, -0.046); oct(M.pale, 0.0008, 0.0046, 0.012, x, y, -0.067);
    box(M.black, 0.0036, 0.0118, 0.006, x, y, -0.038);
  }
  grip(-0.030, 0.022);
  plate(M.black, 0.036, [[0.118, -0.022], [0.118, 0.026], [0.152, 0.030], [0.290, 0.020], [0.296, -0.064], [0.270, -0.068], [0.170, -0.038]]);
  plate(M.dark, 0.039, [[0.186, 0.006], [0.262, 0.002], [0.266, -0.042], [0.236, -0.040]]);
  plate(M.pale, 0.040, [[0.118, -0.024], [0.127, -0.024], [0.127, 0.030], [0.118, 0.030]]);
  plate(M.mid, 0.043, [[0.288, 0.024], [0.304, 0.022], [0.312, -0.068], [0.294, -0.070]]);
  // ── cooling rings on the barrel, a cleaning rod under it, a regulator on the gas tube, slots in the muzzle
  for (const z of [-0.246, -0.260, -0.274, -0.354, -0.368]) rod(M.mid, 0.0134, z - 0.0022, z + 0.0022, 0.012);
  rod(M.pale, 0.0027, -0.374, -0.230, -0.006);
  rod(M.pale, 0.0092, -0.318, -0.311, 0.034); bits.knurl(0.0092, 0.034, -0.3145, 0.0072);
  box(M.black, 0.0090, 0.0016, 0.008, 0, 0.0257, -0.395); for (const s of [-1, 1]) box(M.black, 0.0016, 0.0090, 0.008, s * 0.0137, 0.012, -0.395);
  // ── the carry handle, folded out to the left
  for (const z of [-0.176, -0.126]) box(M.mid, 0.030, 0.007, 0.008, -0.019, 0.030, z);
  rod(M.black, 0.0080, -0.188, -0.114, 0.030, -0.037);
  rod(M.pale, 0.0088, -0.193, -0.187, 0.030, -0.037); rod(M.pale, 0.0088, -0.115, -0.109, 0.030, -0.037);
  // ── the feed cover's hinge, ribs and latch; the lips the belt runs through
  oct(M.pale, 0.0052, 0.0052, 0.044, 0, 0.045, -0.072, 0, Math.PI / 2);
  for (const s of [-1, 1]) box(M.dark, 0.0042, 0.0032, 0.094, s * 0.0095, 0.0545, -0.014);
  box(M.pale, 0.022, 0.0075, 0.010, 0, 0.0548, 0.044);
  box(M.mid, 0.014, 0.0042, 0.036, -0.029, 0.0175, -0.046);
  box(M.mid, 0.008, 0.015, 0.032, 0.027, 0.006, -0.046); box(M.black, 0.0012, 0.008, 0.022, 0.0316, 0.006, -0.046);
  // ── rivets, the cocking handle's slot, screws, sling loops
  bits.screws(0.0236, [[0.030, -0.090], [0.030, 0.022], [0.030, 0.100], [-0.014, -0.090], [-0.014, 0.068], [-0.014, 0.102]], 0.0038);
  box(M.black, 0.0012, 0.0058, 0.062, 0.0241, 0.010, 0.056);
  gpPart(g, 'main', () => { oct(M.mid, 0.0046, 0.0046, 0.016, 0.031, 0.010, 0.038, 0, Math.PI / 2); oct(M.pale, 0.0084, 0.0084, 0.010, 0.043, 0.010, 0.038, 0, Math.PI / 2); }).userData.chargingHandle = true;
  g._anchorOverride = { breech: { x: 0.030, y: 0.010, z: 0.038 } };
  bits.screws(0.0246, [[-0.015, -0.218], [-0.006, -0.113]], 0.0034);
  bits.screws(0.0211, [[-0.004, 0.196], [-0.032, 0.250]], 0.0040);
  bits.loop(-0.022, -0.214); bits.loop(-0.056, 0.232);
  // ── ridges and a trap door on the butt plate, grain on the grip
  for (const y of [0.004, -0.016, -0.036]) box(M.black, 0.0468, 0.0034, 0.005, 0, y, 0.3058 + (0.022 - y) * 0.089);
  oct(M.pale, 0.0092, 0.0092, 0.003, 0, -0.053, 0.3135);
  bits.grain(-0.030, 0.022, 0.0352);
  irons(0.064, 0.062, -0.300, 0.040, 0.038);
  return finish(0.012, -0.420, 0.012);
}
// 🔫 BURST RIFLE, off Andy's photo: an M16 with the carry handle, the round ribbed handguard, the triangle sight tower and the long solid stock.
function buildBurstDefault() {
  const { g, M, plate, box, oct, finish, bits, k, Z, Y, at, bar, tube, knob } = photoKit({ scale: 0.00048, z: [0.012, 600], y: [-0.030, 250] });
  const poly = gpMatte(0x17191a, .76, .03), guard = gpMatte(0x262b20, .66, .03), groove = gpMatte(0x11130e, .76, .02), pad = gpMatte(0x0d0e0f, .84, .02);
  const upper = lpSteel(0x55585c, .52, .52), lower = lpSteel(0x6b6e71, .52, .50), barrel = lpSteel(0x35372f, .46, .60);
  const alloy = lpSteel(0x8b939e, .40, .66), rib = lpSteel(0x555d68, .46, .60);
  // ── the muzzle: a slotted flash hider on a thin barrel
  tube(M.black, 0.0090, 1545, 1612, 143); tube(barrel, 0.0096, 1538, 1546, 143);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 2; box(M.steel, 0.0022, 0.0010, 42 * k, Math.cos(a) * 0.0084, Y(143) + Math.sin(a) * 0.0084, Z(1584), 0, 0, a - Math.PI / 2); }
  tube(pad, 0.0046, 1611, 1614, 143);
  tube(barrel, 0.0068, 1290, 1545, 143); tube(barrel, 0.0086, 1262, 1292, 143);
  // ── the front sight tower: a triangle with a window through it, a post between two ears, the bayonet lug and sling loop below
  plate(M.dark, 0.016, at([[1270, 116], [1288, 116], [1322, 64], [1305, 62]]));
  plate(M.dark, 0.016, at([[1324, 62], [1342, 60], [1352, 122], [1335, 122]]));
  plate(M.dark, 0.020, at([[1304, 58], [1342, 58], [1342, 72], [1304, 72]]));
  plate(M.dark, 0.024, at([[1270, 115], [1352, 118], [1352, 168], [1336, 168], [1334, 158], [1294, 158], [1292, 170], [1270, 170]]));
  for (const x of [-0.0078, 0.0078]) bar(M.dark, 0.0036, 1316, 1334, 38, 60, x);
  bar(M.black, 0.0026, 1321, 1329, 47, 60);
  knob(M.steel, 1283, 140, 0.0030, 0.0136, 0.0016); knob(M.steel, 1343, 150, 0.0030, 0.0136, 0.0016);
  bar(M.dark, 0.010, 1280, 1296, 170, 182);
  for (const [a, b, c, d] of [[1268, 1273, 182, 210], [1286, 1291, 182, 210], [1268, 1291, 205, 211]]) bar(M.black, 0.0050, a, b, c, d);
  // ── the handguard: long, round and ribbed, between the grey delta ring and its end cap
  tube(groove, 0.0232, 804, 1262, 150); tube(M.dark, 0.0200, 1262, 1280, 147);
  for (let px = 822; px <= 1244; px += 30) tube(guard, 0.0250, px, px + 17, 150);
  for (const x of [-0.0246, 0.0246]) bar(pad, 0.0016, 808, 1258, 147, 153, x);
  tube(upper, 0.0214, 790, 806, 147); tube(M.dark, 0.0236, 775, 791, 147);
  // ── the upper receiver, the carry handle with its window, and the rear sight with its drum
  plate(upper, 0.034, at([[462, 124], [476, 118], [766, 118], [776, 126], [776, 168], [462, 168]]));
  plate(upper, 0.024, at([[488, 120], [488, 96], [503, 77], [574, 76], [592, 93], [592, 120]]));
  plate(upper, 0.020, at([[566, 76], [752, 76], [768, 87], [766, 93], [566, 93]]));
  plate(upper, 0.022, at([[740, 90], [767, 90], [773, 120], [744, 120]]));
  bar(M.dark, 0.012, 590, 742, 74, 78);
  plate(M.dark, 0.024, at([[506, 78], [506, 62], [550, 62], [558, 78]]));
  for (const x of [-0.0078, 0.0078]) bar(M.dark, 0.0058, 515, 539, 40, 63, x);                 // the aperture: two ears and a clear notch
  knob(M.black, 527, 66, 0.0092, 0.0122, 0.0056); knob(M.steel, 527, 66, 0.0034, 0.0178, 0.0014);
  knob(M.black, 550, 100, 0.0058, 0.0124, 0.0040); knob(M.black, 700, 106, 0.0030, 0.0112, 0.0016);
  // right side: the ejection port, the brass deflector and the forward assist
  bar(pad, 0.0016, 630, 742, 134, 160, 0.0188); bar(M.dark, 0.0026, 672, 702, 140, 154, 0.0192);
  bar(M.black, 0.0016, 628, 745, 160, 166, 0.0188);
  plate(upper, 0.008, at([[594, 132], [624, 130], [624, 158], [606, 158]]), 0.0212);
  oct(M.black, 0.0066, 0.0066, 0.016, 0.0228, Y(133), Z(600), Math.PI / 2 - 0.35);
  // the T-shaped charging handle at the back: its own part, so a reload pulls it
  gpPart(g, 'main', () => { bar(M.black, 0.020, 458, 500, 118, 128); bar(M.black, 0.044, 458, 470, 117, 129); }).userData.chargingHandle = true;
  // ── the lower receiver: magazine well, pins, selector, bolt catch, release
  plate(lower, 0.032, at([[460, 166], [776, 166], [776, 184], [752, 190], [754, 265], [643, 272], [638, 232], [548, 232], [528, 224], [460, 208]]));
  for (const x of [-0.0178, 0.0178]) { bar(upper, 0.0016, 462, 774, 165, 170, x); bar(upper, 0.0016, 648, 746, 252, 257, x); }
  knob(M.black, 497, 186, 0.0050); knob(M.black, 737, 183, 0.0050); knob(M.steel, 600, 200, 0.0030); knob(M.steel, 540, 203, 0.0030);
  knob(M.black, 634, 203, 0.0064, 0.0178, 0.0044, [1]);                                                  // the magazine release (right)
  knob(M.black, 537, 213, 0.0056, 0.0178, 0.0040, [-1]); bar(M.black, 0.0030, 512, 540, 210, 217, -0.0230);   // the selector (left)
  bar(M.black, 0.0034, 645, 668, 176, 200, -0.0192); bar(M.black, 0.0030, 655, 686, 194, 201, -0.0188);       // the bolt catch (left)
  for (let i = 0; i < 3; i++) bar(M.pale, 0.0008, 684 + i * 3, 726 - i * 8, 212 + i * 9, 215 + i * 9, -0.0178);        // the maker's marks
  // ── the curved magazine in grey alloy, with its ridges
  gpPart(g, 'magazine', () => {
    plate(alloy, 0.025, at([[646, 250], [740, 250], [746, 300], [756, 345], [767, 390], [780, 430], [682, 446], [668, 398], [656, 345], [649, 300]]));
    for (const s of [-1, 1]) for (const o of [20, 46, 72]) {
      const line = [[646 + o, 270], [649 + o, 300], [656 + o, 345], [668 + o, 396], [680 + o, 432]];
      plate(rib, 0.0018, at([...line, ...line.slice().reverse().map(([x, y]) => [x + 7, y])]), s * 0.0141);
    }
    plate(M.dark, 0.029, at([[679, 438], [782, 422], [785, 434], [682, 451]]));
    box(M.brass, 0.010, 0.006, 0.036, 0, Y(250), Z(693));
  }, { x: 0, y: Y(265), z: Z(695) });
  g._anchorOverride = { mag: { x: 0, y: Y(335), z: Z(705) }, breech: { x: 0.020, y: Y(147), z: Z(685) } };
  // ── the pistol grip with its finger nub, the trigger guard and trigger
  plate(poly, 0.031, at([[482, 222], [540, 226], [531, 256], [519, 276], [533, 285], [517, 297], [497, 335], [490, 378], [470, 384], [416, 366], [420, 352], [452, 305], [478, 250]]));
  for (const x of [-0.0172, 0.0172]) for (let i = 0; i < 6; i++) box(pad, 0.0012, 0.0022, 0.022, x, Y(292 + i * 12), Z(486 - i * 7.5), -0.46);
  bar(lower, 0.012, 548, 645, 268, 275); plate(lower, 0.012, at([[532, 252], [540, 250], [556, 268], [548, 275]]));
  plate(M.steel, 0.006, at([[590, 232], [600, 232], [596, 248], [606, 261], [599, 264], [587, 250]]));
  gpHandRing(g, -0.030, 0.012);   // hidden: the hand is placed by it
  // ── the long solid stock, its butt plate and sling loop
  bar(M.dark, 0.032, 456, 470, 128, 210);
  plate(poly, 0.034, at([[44, 138], [300, 127], [458, 127], [458, 204], [430, 212], [300, 256], [90, 328], [48, 332]]));
  plate(pad, 0.039, at([[28, 141], [45, 137], [55, 332], [38, 334], [32, 322]]));
  for (const x of [-0.0188, 0.0188]) plate(guard, 0.0010, at([[72, 160], [300, 146], [430, 146], [430, 190], [300, 232], [84, 304]]), x);
  knob(M.black, 70, 300, 0.0048, 0.0190, 0.0016);
  for (const [a, b, c, d] of [[80, 86, 326, 346], [102, 108, 320, 342], [80, 108, 342, 348]]) bar(M.black, 0.0050, a, b, c, d);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, Y(46), Z(527)), front: new THREE.Vector3(0, Y(46), Z(1325)) };
  finish(Y(143), Z(1620), 0.010);
  g.userData.hands = { front: [-0.004, -0.016, -0.188] };                                      // the other hand cups the handguard
  return g;
}

// 🔫 LEVER RIFLE, off Andy's two photos: red walnut, a silver receiver, a blued barrel over its tube, and a big loop lever that swings after every shot.
function buildLeverDefault() {
  const { g, M, plate, box, finish, bits, Z, Y, at, bar, tube, shaped } = photoKit({ scale: 0.00063, z: [0.026, 497], y: [-0.034, 340] });
  const walnut = gpMatte(0x8a3a22, .46, .05), checker = gpMatte(0x5c2618, .74, .03), grainDark = gpMatte(0x6e2c1a, .52, .04);
  const blued = lpSteel(0x2a2e36, .30, .74), band = lpSteel(0x474c55, .30, .76), silver = lpSteel(0xaeb3b8, .34, .74);
  const line = (mat, a, b, w, x) => { const [z0, y0] = at([a])[0], [z1, y1] = at([b])[0], dz = z1 - z0, dy = y1 - y0; box(mat, 0.0008, w, Math.hypot(dz, dy), x, (y0 + y1) / 2, (z0 + z1) / 2, -Math.atan2(dy, dz)); };
  // ── the stock: a straight wrist, a rising comb, the crescent butt plate
  plate(walnut, 0.031, at([[62, 338], [150, 322], [298, 303], [322, 312], [346, 316], [400, 298], [468, 270], [478, 276], [478, 316], [468, 328], [396, 352], [330, 381], [298, 391], [76, 463], [72, 440], [78, 405], [70, 372]]));
  plate(blued, 0.034, at([[55, 340], [62, 336], [70, 340], [66, 352], [76, 374], [84, 406], [78, 440], [80, 464], [70, 466], [68, 440], [74, 406], [66, 376], [56, 352]]));
  bar(blued, 0.034, 60, 100, 335, 340);
  for (const x of [-0.0172, 0.0172]) {
    plate(checker, 0.0010, at([[300, 384], [336, 352], [384, 316], [458, 280], [472, 290], [470, 321], [396, 346], [338, 374]]), x);
    for (let i = 0; i < 6; i++) { line(grainDark, [322 + i * 24, 370 - i * 12], [352 + i * 24, 336 - i * 12], 0.0012, x * 1.045); line(grainDark, [330 + i * 24, 344 - i * 11], [372 + i * 22, 358 - i * 11], 0.0012, x * 1.045); }
    line(grainDark, [96, 392], [300, 342], 0.0022, x * 0.992); line(grainDark, [120, 420], [262, 378], 0.0016, x * 0.992);
  }
  // ── the receiver: plain silver, with its loading gate, screws and the hammer standing at the back
  plate(silver, 0.030, at([[466, 266], [478, 256], [520, 252], [612, 250], [636, 250], [636, 306], [540, 310], [522, 318], [476, 318], [466, 296]]));
  bar(silver, 0.033, 628, 637, 249, 307);                                                        // the receiver ring
  for (const x of [-0.0176, 0.0176]) {
    plate(blued, 0.0010, at([[548, 288], [556, 283], [588, 283], [596, 289], [588, 299], [556, 299], [548, 294]]), x);      // the loading gate
    plate(M.black, 0.0010, at([[560, 288], [586, 288], [590, 291], [586, 294], [560, 294]]), x * 1.05);
  }
  for (const [px, py] of [[515, 295], [515, 305], [591, 268], [478, 303], [622, 292]]) for (const x of [-0.0170, 0.0170]) bits.disc(M.black, 0.0022, 0.0014, x, Y(py), Z(px));
  plate(silver, 0.006, at([[468, 262], [466, 255], [461, 250], [470, 250], [478, 255], [484, 260], [482, 266], [470, 268]]));   // the hammer and its spur
  bar(M.black, 0.012, 492, 606, 249.5, 252);
  // ── the lever and trigger: one loop of flat steel, hinged under the front of the receiver
  const hinge = { x: 0, y: Y(314), z: Z(522) };
  let swing = null;
  gpPart(g, 'main', () => {
    swing = _hinged(g, hinge.x, hinge.y, hinge.z, () => {
      shaped(blued, 0.0095, [[468, 316], [522, 316], [532, 326], [531, 346], [520, 363], [503, 374], [486, 374], [468, 366], [452, 378], [420, 395], [395, 403], [381, 397], [376, 382], [385, 368], [408, 357], [440, 342], [455, 335], [467, 337]], [
        [[476, 323], [516, 323], [521, 330], [520, 344], [511, 356], [498, 363], [486, 362], [475, 352], [472, 336]],
        [[388, 383], [393, 375], [411, 367], [443, 351], [456, 347], [462, 354], [448, 367], [418, 384], [398, 392], [390, 390]]]);
    });
  }, hinge);
  plate(band, 0.006, at([[487, 318], [497, 318], [492, 336], [497, 348], [491, 352], [483, 338]]));
  gpHandRing(g, -0.034, 0.026);   // hidden: the hand is placed by it
  // ── the forend, its chequering and two bands
  plate(walnut, 0.032, at([[637, 266], [844, 266], [844, 301], [796, 303], [637, 306]]));
  plate(walnut, 0.029, at([[856, 266], [913, 266], [916, 271], [916, 297], [910, 300], [856, 300]]));
  for (const x of [-0.0177, 0.0177]) {
    plate(checker, 0.0010, at([[642, 274], [800, 273], [826, 287], [800, 299], [642, 303]]), x);
    for (let i = 0; i < 7; i++) { line(grainDark, [650 + i * 22, 301], [676 + i * 22, 275], 0.0011, x * 1.045); line(grainDark, [650 + i * 22, 275], [676 + i * 22, 300], 0.0011, x * 1.045); }
  }
  bar(band, 0.036, 843, 857, 249, 303); bar(blued, 0.030, 847, 853, 247, 251);
  for (const x of [-0.0192, 0.0192]) bits.disc(M.black, 0.0024, 0.0012, x, Y(290), Z(850));
  // ── the barrel over its magazine tube, the front band and the muzzle
  tube(blued, 0.0063, 636, 1232, 259); tube(M.black, 0.0034, 1231, 1234, 259);
  tube(blued, 0.0056, 906, 1228, 281); tube(band, 0.0062, 1222, 1231, 281);
  bar(band, 0.017, 1155, 1169, 249, 290); bar(M.black, 0.0182, 1160, 1164, 262, 280);
  // ── the sights: a ladder leaf with a notch at the back, a blade on a ramp at the front
  plate(blued, 0.011, at([[660, 252], [668, 247], [706, 246], [710, 252]]));
  for (const x of [-0.0056, 0.0056]) bar(blued, 0.0034, 671, 678, 227, 248, x);
  bar(blued, 0.0080, 671, 678, 237, 248);
  for (let i = 0; i < 4; i++) bar(band, 0.007, 684 + i * 6, 687 + i * 6, 242, 247);
  plate(blued, 0.009, at([[740, 252], [744, 248], [760, 248], [764, 252]]));
  plate(blued, 0.010, at([[1194, 252], [1200, 247], [1214, 247], [1216, 252]]));
  plate(M.brass, 0.0030, at([[1202, 248], [1204, 231], [1209, 231], [1212, 248]]));
  bits.loop(Y(398), Z(150));
  g._sightLine = { space: g, rear: new THREE.Vector3(0, Y(231), Z(675)), front: new THREE.Vector3(0, Y(231), Z(1206)) };
  g._anchorOverride = { breech: { x: 0.019, y: Y(291), z: Z(572) } };                          // the rounds go in at the loading gate
  finish(Y(259), Z(1238), 0.022);
  // the lever is worked after every shot: down and forward, and home
  { let since = 9, was = false;
    g._tick = (dt, now, assembling) => {
      const firing = !!(g._flash && g._flash.visible);
      if (firing && !was) since = 0; else since += dt;
      was = firing;
      const t = Math.min(1, Math.max(0, (since - 0.08) / 0.30));
      swing.rotation.x = assembling ? 0 : Math.sin(Math.PI * t) * 0.62;
    };
    g._calm = () => { since = 9; swing.rotation.x = 0; };
  }
  g.userData.hands = { front: [-0.004, -0.022, -0.148] };                                      // the other hand holds the forend
  return g;
}

// 💣 GRENADE LAUNCHER, off Andy's two photos: a big fluted drum in a tan open frame, a stubby railed barrel, the sight tube on top. The drum turns a chamber a shot.
function buildGrenadeDefault() {
  const { g, M, plate, box, oct, rod, finish, bits, k, Z, Y, at, bar, tube, shaped } = photoKit({ scale: 0.00040, z: [0.066, 920], y: [-0.040, 680], ahead: 1 });
  const tan = lpSteel(0x92805c, .56, .28), shade = lpSteel(0x74654a, .60, .28), deep = lpSteel(0x5c5039, .64, .24);
  const iron = lpSteel(0x222326, .46, .50), ridge = lpSteel(0x393b40, .40, .58);
  const dot = gpGlow(0xff3326);
  const round = (mat, r, len, x, y, z, sides = 12) => { const m = gpCyl(g, mat, r, r, len, sides, x, y, z); return m; };
  const hoop = (mat, r, t, x, y, z, sides = 12) => { const m = gpRing(g, mat, r, t, [5, sides], x, y, z); return m; };
  // ── the barrel and its railed handguard
  tube(M.black, 0.0236, 45, 82, 500); tube(iron, 0.0150, 42, 46, 500);
  plate(tan, 0.040, at([[76, 450], [118, 424], [414, 424], [414, 556], [118, 556], [76, 540]]));
  tube(tan, 0.0200, 380, 486, 505); tube(shade, 0.0220, 430, 446, 505);
  bar(iron, 0.024, 136, 418, 408, 426); for (let px = 148; px <= 408; px += 24) bar(ridge, 0.0255, px, px + 13, 399, 410);
  for (const x of [-0.0236, 0.0236]) {
    bar(iron, 0.0060, 92, 386, 478, 522, x); for (let px = 104; px <= 372; px += 24) bar(ridge, 0.0082, px, px + 13, 470, 530, x);
    for (let i = 0; i < 5; i++) bar(M.black, 0.0016, 270 + i * 22, 281 + i * 22, 438, 464, x * 0.93);
    bar(shade, 0.0030, 122, 200, 428, 456, x * 0.92);
  }
  bar(iron, 0.034, 78, 302, 532, 566); for (let px = 90; px <= 286; px += 24) bar(ridge, 0.030, px, px + 13, 564, 577);
  { const sling = hoop(iron, 0.0085, 0.0018, -0.0230, Y(436), Z(180), 8); sling.rotation.y = Math.PI / 2; }
  // the foregrip
  plate(tan, 0.034, at([[174, 570], [300, 572], [293, 600], [268, 618], [263, 720], [258, 832], [246, 844], [192, 842], [182, 828], [180, 720], [188, 612], [174, 598]]));
  for (let i = 0; i < 4; i++) bar(shade, 0.0374, 184, 259, 668 + i * 40, 676 + i * 40);
  for (const x of [-0.0192, 0.0192]) bits.disc(M.black, 0.0050, 0.0022, x, Y(585), Z(228));
  bar(M.black, 0.026, 292, 320, 572, 596);
  // the latch and the little trigger-like catch behind the handguard
  bar(tan, 0.014, 410, 446, 596, 626); shaped(iron, 0.006, [[354, 568], [416, 568], [416, 598], [408, 598], [408, 576], [362, 576], [362, 606], [354, 606]]);
  // ── the frame round the drum: the front housing with its numbers, the sight tube on top, the strap underneath
  const AXIS = Y(635), front = (Z(482) + Z(542)) / 2;
  round(tan, 0.0640, Z(542) - Z(482), 0, AXIS, front); round(shade, 0.0658, 0.0042, 0, AXIS, Z(520));
  const skin = dy => { for (let n = 0; n < 3; n++) { const a0 = n * Math.PI / 6, a1 = a0 + Math.PI / 6, y0 = 0.064 * Math.sin(a0), y1 = 0.064 * Math.sin(a1); if (Math.abs(dy) <= y1) return 0.064 * (Math.cos(a0) + (Math.cos(a1) - Math.cos(a0)) * (Math.abs(dy) - y0) / (y1 - y0)); } return 0; };   // how far out the twelve-sided housing reaches at that height
  for (const [py, n] of [[522, 4], [592, 5], [676, 5], [742, 3]]) for (let i = 0; i < 2; i++) { const y = Y(py) - i * 0.0006; box(M.pale, 0.0008, 0.0058 - i * 0.0016, 0.0016, -(skin(y - AXIS) + 0.0002), y, Z(530) + i * 0.0030); }
  plate(tan, 0.040, at([[452, 462], [458, 380], [540, 380], [540, 470], [500, 480]]));
  bar(shade, 0.044, 486, 506, 396, 440); bar(iron, 0.006, 470, 480, 360, 382);
  tube(tan, 0.0125, 535, 905, 425); tube(shade, 0.0135, 772, 784, 425); tube(M.black, 0.0138, 905, 924, 425);
  plate(tan, 0.030, at([[446, 776], [484, 806], [610, 812], [614, 796], [678, 792], [684, 800], [822, 800], [826, 764], [846, 764], [842, 816], [680, 818], [674, 812], [614, 818], [482, 820], [446, 806]]));
  bar(iron, 0.012, 538, 556, 818, 830);
  hoop(M.black, 0.0560, 0.0044, 0, AXIS, Z(836), 14); bar(iron, 0.046, 826, 848, 468, 500);
  // ── the drum: six fluted chambers. It is the moving part, and the rounds ride with it.
  const hub = { x: 0, y: AXIS, z: (Z(542) + Z(818)) / 2 }, len = Z(818) - Z(542);
  const spot = i => { const a = i * Math.PI / 3 + Math.PI / 2; return [Math.cos(a), Math.sin(a)]; };
  gpPart(g, 'main', () => {
    round(deep, 0.0460, len, 0, AXIS, hub.z);
    for (let i = 0; i < 6; i++) { const [c, n] = spot(i); round(tan, 0.0222, len - 0.004, c * 0.0362, AXIS + n * 0.0362, hub.z); }
    round(shade, 0.0300, 0.0030, 0, AXIS, Z(818) + 0.0004);
    for (let i = 0; i < 6; i++) { const [c, n] = spot(i); round(M.black, 0.0172, 0.0026, c * 0.0368, AXIS + n * 0.0368, Z(818) + 0.0006); }
    round(iron, 0.0100, 0.0060, 0, AXIS, Z(818) + 0.0030);
  }, hub);
  g._parts.main._chambers = 6;
  g._parts.main._open = { x: -1.05, y: 0.20 };                                                  // the sight sits on top, so the drum opens out to the left
  gpPart(g, 'ammo', () => {
    for (let i = 0; i < 6; i++) {
      const [c, n] = spot(i), x = c * 0.0368, y = AXIS + n * 0.0368, round1 = new THREE.Group();
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.0140, 0.0140, 0.0040, 10), M.brass); head.rotation.x = Math.PI / 2; head.position.set(x, y, Z(818) + 0.0034);
      const primer = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0048, 0.0050, 8), M.pale); primer.rotation.x = Math.PI / 2; primer.position.set(x, y, Z(818) + 0.0036);
      round1.add(head, primer); g.add(round1);
    }
  }, hub);
  g._parts.main.add(g._parts.ammo); g._parts.ammo.position.set(0, 0, 0); g._parts.ammo._home = g._parts.ammo.position.clone();
  // ── the back of the frame, the safety, the trigger and guard, the black grip
  plate(tan, 0.032, at([[846, 480], [892, 482], [936, 520], [988, 546], [1086, 608], [1086, 624], [1068, 652], [994, 652], [988, 636], [846, 628]]));
  for (const x of [-0.0178, 0.0178]) { bits.disc(M.black, 0.0066, 0.0030, x, Y(607), Z(978)); bar(M.black, 0.0030, 982, 1002, 572, 604, x * 1.08); bits.disc(M.pale, 0.0022, 0.0010, x, Y(570), Z(968)); bits.disc(dot, 0.0022, 0.0010, x, Y(633), Z(1022)); bits.disc(iron, 0.0058, 0.0030, x, Y(492), Z(882)); }
  shaped(iron, 0.010, [[844, 628], [858, 628], [858, 710], [962, 712], [978, 696], [986, 640], [1000, 640], [992, 704], [968, 726], [850, 726], [844, 712]]);
  plate(M.pale, 0.006, at([[900, 640], [915, 640], [912, 686], [884, 712], [879, 705], [900, 686]]));
  plate(M.black, 0.030, at([[996, 650], [1072, 652], [1086, 702], [1130, 790], [1170, 846], [1163, 858], [1072, 872], [1056, 856], [1040, 790], [1012, 722], [978, 712], [992, 682]]));
  gpHandRing(g, -0.040, 0.066);   // hidden: the hand is placed by it
  // ── the stock: the black hinge and tube, then the tan body with its row of holes and the ridged butt pad
  plate(iron, 0.028, at([[846, 466], [884, 462], [932, 478], [930, 510], [890, 502], [846, 492]]));
  plate(M.black, 0.026, at([[924, 478], [1000, 456], [1072, 452], [1072, 512], [1000, 522], [928, 516]]));
  plate(iron, 0.034, at([[996, 452], [1044, 446], [1048, 522], [1000, 526]])); for (const x of [-0.0188, 0.0188]) bits.disc(ridge, 0.0066, 0.0020, x, Y(494), Z(960));
  const holes = []; for (let i = 0; i < 8; i++) { const cx = 1212 + i * 30, cy = 512 - i * 3.4, h = []; for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4; h.push([cx + Math.cos(a) * 9, cy - Math.sin(a) * 9]); } holes.push(h); }
  shaped(tan, 0.030, [[1068, 458], [1092, 442], [1334, 386], [1346, 366], [1430, 356], [1476, 368], [1488, 402], [1498, 608], [1486, 640], [1464, 656], [1420, 645], [1408, 628], [1330, 620], [1310, 590], [1312, 540], [1166, 550], [1136, 556], [1132, 534], [1178, 530], [1078, 522], [1068, 500]], holes);
  plate(tan, 0.036, at([[1070, 458], [1094, 443], [1440, 372], [1444, 470], [1200, 498], [1086, 508], [1072, 496]]));
  for (const x of [-0.0198, 0.0198]) {
    plate(deep, 0.0008, at([[1104, 475], [1318, 431], [1319, 437], [1105, 481]]), x * 0.94);       // the moulded groove along the stock
    plate(shade, 0.0016, at([[1328, 548], [1452, 556], [1450, 608], [1420, 616], [1330, 608]]), x * 0.84);
    bits.disc(iron, 0.0062, 0.0022, x * 0.80, Y(528), Z(1392));
  }
  bar(M.black, 0.010, 1190, 1214, 556, 578); bar(shade, 0.024, 1356, 1426, 362, 370);
  plate(shade, 0.040, at([[1470, 370], [1490, 378], [1502, 606], [1490, 642], [1470, 652]])); for (let py = 392; py <= 616; py += 22) bar(deep, 0.0424, 1484, 1500, py, py + 8);
  // ── the sight over the drum: a short square tube you really look through, railed on top, on its range-scale bracket
  const SY = Y(262), z0 = Z(526), z1 = Z(782), mid = (z0 + z1) / 2, deepZ = z1 - z0;
  box(iron, 0.044, 0.0060, deepZ, 0, SY + 0.0200, mid); box(iron, 0.044, 0.0060, deepZ, 0, SY - 0.0200, mid);
  for (const s of [-1, 1]) { box(iron, 0.0060, 0.0340, deepZ, s * 0.0190, SY, mid); for (let i = 0; i < 6; i++) box(ridge, 0.0030, 0.026, 0.0075, s * 0.0228, SY + 0.002, z0 + 0.016 + i * 0.0138); }
  bits.teeth(ridge, 0.026, SY + 0.0246, z0 + 0.008, z1 - 0.006, 0.0125);
  hoop(M.black, 0.0192, 0.0046, 0, SY, z1 + 0.003, 14); hoop(M.black, 0.0194, 0.0040, 0, SY, z0 - 0.002, 14);
  gpMesh(g, new THREE.OctahedronGeometry(0.0013, 0), dot, 0, SY, z0 + 0.004);
  box(iron, 0.0008, 0.0140, 0.0008, 0, SY - 0.0100, z0 + 0.004);
  plate(iron, 0.024, at([[578, 372], [602, 348], [604, 322], [664, 316], [776, 316], [774, 392], [578, 392]]));
  bar(iron, 0.028, 570, 772, 378, 400);
  for (let i = 0; i < 8; i++) box(M.pale, 0.0006, 0.0008, i % 2 ? 0.0044 : 0.0070, -0.0126, Y(326 + i * 6.4), Z(748));
  for (const [px, py] of [[618, 358], [668, 376], [712, 378]]) for (const x of [-0.0122, 0.0122]) bits.disc(ridge, 0.0034, 0.0016, x, Y(py), Z(px));
  g._sightLine = { space: g, rear: new THREE.Vector3(0, SY, z1), front: new THREE.Vector3(0, SY, z0) };
  g._anchorOverride = { mag: { x: 0, y: AXIS + 0.030, z: Z(840) }, breech: { x: 0, y: AXIS, z: Z(850) } };
  finish(Y(500), Z(30), 0.030);
  g.position.y = -0.118;                                                                        // a tall gun: it rides a little lower
  g.userData.hands = { front: [-0.004, -0.052, -0.204], foregrip: true };                                      // the other hand takes the foregrip
  return g;
}

// 🚀 RPG, low-poly: a long tube with a wooden heat guard, a pointed warhead, a flared tail, two grips.
// 🚀 RPG-7, the default model: off Andy's photo. The olive warhead with its two long cones and finned collar out front, the black tube with the
// trigger group and two dark brown grips under it, the sight blocks on top, the reddish wooden heat sleeve and the flared black nozzle.
function buildRPGDefault() {
  const { g, M, plate, box, oct, rod, finish } = lpKit(), bits = lpBits(g, M);
  const olive = gpMatte(0x5b6040, 0.58, 0.18), shade = gpMatte(0x474b32, 0.62, 0.16), blued = lpSteel(0x2d3036, 0.40, 0.62), band = lpSteel(0x41454c, 0.36, 0.66);
  const wood = gpMatte(0x8e4526, 0.40, 0.08), grain = gpMatte(0x6d321c, 0.46, 0.06), bake = gpMatte(0x33261f, 0.52, 0.08), checker = gpMatte(0x211812, 0.72, 0.05);
  const AXIS = 0.010;
  const lathe = (mat, profile) => { for (let i = 0; i + 1 < profile.length; i++) { const [z0, r0] = profile[i], [z1, r1] = profile[i + 1]; oct(mat, r1, r0, z1 - z0, 0, AXIS, (z0 + z1) / 2, Math.PI / 2); } };   // [z, radius], front to back
  // ── the warhead: marked, so it leaves with the shot and the reload pushes a fresh one in
  const before = g.children.length;
  lathe(shade, [[-0.526, 0.0086], [-0.522, 0.0096], [-0.488, 0.0100]]); lathe(band, [[-0.488, 0.0124], [-0.482, 0.0124]]);
  lathe(olive, [[-0.482, 0.0118], [-0.404, 0.0400]]); lathe(shade, [[-0.404, 0.0414], [-0.398, 0.0414]]); lathe(olive, [[-0.398, 0.0408], [-0.378, 0.0404], [-0.330, 0.0178]]);
  lathe(shade, [[-0.330, 0.0216], [-0.306, 0.0208]]); lathe(olive, [[-0.306, 0.0162], [-0.258, 0.0162]]);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; box(olive, 0.0060, 0.0050, 0.0140, Math.cos(a) * 0.0216, AXIS + Math.sin(a) * 0.0216, -0.309, 0, 0, a - Math.PI / 2); }
  for (const part of g.children.slice(before)) part.userData.warhead = true;
  // ── the black front tube and its raised bands
  lathe(blued, [[-0.264, 0.0222], [0.078, 0.0222]]);
  for (const [z0, z1, r] of [[-0.264, -0.246, 0.0262], [-0.214, -0.204, 0.0246], [-0.150, -0.136, 0.0250], [-0.030, -0.018, 0.0246], [0.026, 0.060, 0.0270]]) lathe(band, [[z0, r], [z1, r]]);
  // ── the front sight: a flat block with two holes; the rear one on its drum, and the optic rail on the left
  box(blued, 0.0200, 0.0140, 0.0300, 0, 0.0390, -0.232); box(band, 0.0240, 0.0100, 0.0220, 0, 0.0480, -0.232);
  for (const s of [-1, 1]) for (const dz of [-0.005, 0.006]) bits.disc(M.black, 0.0030, 0.0008, s * 0.0121, 0.0480, -0.232 + dz);
  box(M.dark, 0.0030, 0.0140, 0.0046, 0, 0.0590, -0.232); box(M.pale, 0.0032, 0.0030, 0.0042, 0, 0.0668, -0.232);
  box(blued, 0.0260, 0.0160, 0.0340, 0, 0.0410, 0.043); box(band, 0.0300, 0.0070, 0.0240, 0, 0.0515, 0.043);
  for (const s of [-1, 1]) box(M.dark, 0.0055, 0.0130, 0.0060, s * 0.0062, 0.0610, 0.043);
  for (const s of [-1, 1]) bits.screw(s * 0.0151, 0.0515, 0.043, 0.0034);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.0665, 0.043), front: new THREE.Vector3(0, 0.0665, -0.232) };
  plate(blued, 0.0080, [[0.020, 0.000], [0.092, 0.000], [0.098, 0.010], [0.092, 0.024], [0.020, 0.024]], -0.0300);
  for (const z of [0.040, 0.072]) { box(M.black, 0.0010, 0.0070, 0.0200, -0.0345, 0.012, z); box(band, 0.0090, 0.0036, 0.0120, -0.0320, 0.0265, z); }
  // ── the trigger group: the frame, the guard and trigger, the hammer at its back, the first grip
  plate(blued, 0.0220, [[-0.092, -0.008], [0.000, -0.008], [0.004, -0.030], [-0.016, -0.044], [-0.040, -0.040], [-0.082, -0.030], [-0.094, -0.018]]);
  plate(band, 0.0070, [[-0.090, -0.026], [-0.082, -0.026], [-0.080, -0.048], [-0.070, -0.054], [-0.046, -0.054], [-0.046, -0.060], [-0.073, -0.060], [-0.087, -0.051]]);
  plate(M.mid, 0.0060, [[-0.064, -0.028], [-0.056, -0.028], [-0.061, -0.047], [-0.068, -0.046]]);
  plate(blued, 0.0100, [[-0.002, -0.004], [0.012, 0.000], [0.014, -0.014], [0.004, -0.020], [-0.002, -0.018]]);
  const hold = (z, top, tall) => {                                                                  // a dark brown grip, raked back, with checkered cheeks
    plate(bake, 0.0270, [[z - 0.018, top], [z + 0.018, top], [z + 0.036, top - tall], [z + 0.004, top - tall - 0.004]]);
    plate(band, 0.0290, [[z + 0.002, top - tall + 0.001], [z + 0.037, top - tall + 0.005], [z + 0.039, top - tall - 0.006], [z + 0.004, top - tall - 0.010]]);
    for (const s of [-1, 1]) {
      plate(checker, 0.0014, [[z - 0.009, top - 0.012], [z + 0.015, top - 0.012], [z + 0.027, top - tall + 0.008], [z + 0.003, top - tall + 0.006]], s * 0.0151);
      for (let i = 0; i < 4; i++) box(bake, 0.0006, 0.0014, 0.0220, s * 0.0162, top - 0.020 - i * (tall - 0.034) / 3, z + 0.006 + i * 0.0046, 0.46);
      bits.screw(s * 0.0163, top - tall * 0.52, z + 0.0095, 0.0032);
    }
  };
  hold(-0.030, -0.034, 0.062);
  plate(blued, 0.0220, [[0.034, -0.008], [0.086, -0.008], [0.082, -0.022], [0.040, -0.022]]);
  hold(0.057, -0.020, 0.064);
  bits.screws(0.0112, [[-0.020, -0.080], [-0.018, -0.012], [-0.034, -0.030]], 0.0034);
  // ── the wooden heat sleeve, swelling at the front, between its black clamps with a lug on each
  lathe(wood, [[0.078, 0.0282], [0.100, 0.0312], [0.122, 0.0310], [0.152, 0.0256], [0.186, 0.0252], [0.230, 0.0256]]);
  lathe(blued, [[0.072, 0.0320], [0.083, 0.0320]]); lathe(blued, [[0.183, 0.0272], [0.190, 0.0272]]); lathe(blued, [[0.228, 0.0278], [0.238, 0.0278]]);
  for (const z of [0.1865, 0.233]) { box(blued, 0.0100, 0.0090, 0.0070, 0, AXIS + 0.0296, z); box(band, 0.0050, 0.0040, 0.0050, 0, AXIS + 0.0356, z); }
  for (const [a, z, len] of [[0.35, 0.104, 0.040], [2.75, 0.135, 0.050], [1.2, 0.205, 0.034], [3.9, 0.206, 0.040], [5.6, 0.112, 0.046]]) box(grain, 0.0050, 0.0008, len, Math.cos(a) * (z < 0.13 ? 0.0290 : 0.0237), AXIS + Math.sin(a) * (z < 0.13 ? 0.0290 : 0.0237), z, 0, 0, a - Math.PI / 2);
  // ── the nozzle: a short black neck flaring into the bell
  lathe(blued, [[0.238, 0.0232], [0.252, 0.0232], [0.266, 0.0286], [0.280, 0.0390], [0.292, 0.0482]]); lathe(band, [[0.292, 0.0498], [0.298, 0.0498]]);
  rod(M.black, 0.0400, 0.2978, 0.2992, AXIS);
  g._anchorOverride = { muzzle: { x: 0, y: AXIS, z: -0.300 } };                                    // a fresh rocket arrives at the mouth of the tube
  return finish(AXIS, -0.540, 0.040);
}

// 🔫 HAND CANNON, low-poly: an oversized eight-sided barrel under a brass rib, a slab frame and a heavy grip.
// 🔫 HAND CANNON, low-poly: an oversized eight-sided barrel under a brass rib, a slab frame and a heavy grip.
function buildHandCannonDefault() {
  const { g, M, plate, box, rod, irons, finish } = lpKit(), bits = lpBits(g, M);
  // The vent rib is a real open frame, rather than black rectangles on a solid rail.
  plate(M.pale, .036, [[-.265,.003],[-.265,.030],[-.250,.036],[-.065,.036],[-.055,.027],[-.055,-.002],[-.246,-.002]]);
  gpOpenMuzzle(g,.017,.010,.018,0,.020,-.263,M.steel,M.black);
  for (const s of [-1,1]) {
    box(M.mid,.002,.003,.194,s*.019,.034,-.157);
    box(M.pale,.004,.004,.194,s*.016,.061,-.157);
    for(let i=0;i<6;i++) box(M.pale,.004,.021,.004,s*.016,.0485,-.250+i*.037);
    for(const z of [-.230,-.105]) {
      box(M.mid,.001,.020,.0015,s*.019,.015,z,.35);
      bits.screw(s*.020,.021,z,.0018);
    }
  }
  plate(M.pale,.022,[[-.065,-.019],[-.065,-.008],[.038,-.008],[.056,.025],[.054,.047],[-.066,.047],[-.066,.054],[.063,.054],[.074,.036],[.062,-.027],[.024,-.031]]);
  const cylinder=gpPart(g,'main',()=>{
    gpCyl(g,M.mid,.0305,.0305,.071,24,0,.017,-.011);
    for(const z of [-.048,.026]) gpCyl(g,M.pale,.032,.032,.004,24,0,.017,z);
    for(let i=0;i<6;i++) {
      const a=i*Math.PI/3,x=Math.cos(a)*.022,y=.017+Math.sin(a)*.022;
      gpCyl(g,M.dark,.005,.005,.056,12,x,y,-.011);
      gpCyl(g,M.black,.0045,.0045,.0015,12,x,y,-.051);
    }
  },{x:0,y:.017,z:-.011});
  cylinder._chambers=6;
  rod(M.steel,.004,-.067,.030,-.018);
  plate(M.mid,.030,[[.038,.034],[.066,.036],[.078,.009],[.071,-.029],[.095,-.098],[.095,-.123],[.047,-.128],[.042,-.108],[.047,-.070],[.030,-.029]]);
  for(const s of [-1,1]) {
    plate(M.black,.003,[[.055,.011],[.068,.005],[.062,-.028],[.082,-.086],[.087,-.115],[.053,-.119],[.051,-.099],[.056,-.066],[.041,-.029]],s*.017);
    bits.screw(s*.020,-.065,.065,.0033);
    for(let i=0;i<7;i++) box(M.dark,.0007,.0012,.021,s*.020,-.078-i*.004,.069+i*.001,.20);
  }
  plate(M.steel,.034,[[.048,-.123],[.097,-.119],[.098,-.127],[.049,-.132]]);
  // An open trigger guard keeps daylight between the frame and the curved grip.
  plate(M.dark,.009,[[-.052,-.023],[-.050,-.050],[-.034,-.067],[.006,-.070],[.032,-.054],[.040,-.029],[.033,-.031],[.025,-.051],[.004,-.062],[-.031,-.060],[-.043,-.047],[-.045,-.023]]);
  plate(M.steel,.006,[[-.011,-.025],[-.004,-.026],[-.009,-.046],[-.020,-.052],[-.019,-.047],[-.014,-.042]]);
  plate(M.dark,.013,[[.044,.043],[.059,.057],[.074,.066],[.087,.064],[.080,.057],[.070,.054],[.066,.037]]);
  for(const s of [-1,1]) bits.screw(s*.018,.024,.051,.003);
  // Explicit empty magazine prevents the pistol heuristic from detaching the grip.
  gpPart(g,'magazine',()=>{});
  irons(.071,.046,-.248,.054,.061);
  g.userData.viewModelScale=.88;
  g.userData.hipOffset = [.07,.02,.04];   // nearer and further right, so the left arm does not hide it
  finish(.020,-.274,.035); g.position.set(.10,-.10,-.22); return g;
}

// 🔫 M4A1, low-poly: a flat-topped upper, a long ribbed handguard with a triangle front sight, a curved magazine, a tube stock.
function buildM4A1Default() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M);
  plate(M.dark, 0.038, [[-0.080, -0.018], [-0.080, 0.032], [-0.066, 0.042], [0.096, 0.042], [0.110, 0.030], [0.104, -0.014], [0.070, -0.026], [-0.064, -0.026]]);
  plate(M.black, 0.030, [[-0.066, -0.024], [-0.016, -0.024], [-0.018, -0.044], [-0.064, -0.044]]);
  box(M.mid, 0.0016, 0.012, 0.048, 0.0214, 0.014, -0.012);
  rod(M.black, 0.0250, -0.286, -0.086, 0.012); for (const z of [-0.090, -0.282]) rod(M.mid, 0.0268, z - 0.006, z + 0.006, 0.012);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box(M.steel, 0.0016, 0.010, 0.020, s * 0.0238, 0.012, -0.260 + i * 0.030);
  bits.teeth(M.mid, 0.024, 0.0390, -0.270, 0.086, 0.0158); box(M.black, 0.020, 0.005, 0.170, 0, 0.0440, 0.012);
  plate(M.dark, 0.012, [[-0.322, 0.016], [-0.292, 0.016], [-0.303, 0.064], [-0.312, 0.064]]);                // the front sight's triangle
  rod(M.steel, 0.0090, -0.470, -0.286, 0.012); rod(M.mid, 0.0118, -0.372, -0.352, 0.012);
  rod(M.pale, 0.0142, -0.510, -0.466, 0.012); rod(M.black, 0.0068, -0.5115, -0.5095, 0.012);
  for (const s of [-1, 1]) for (const z of [-0.498, -0.482]) box(M.black, 0.0016, 0.010, 0.008, s * 0.0132, 0.012, z);
  gpPart(g, 'magazine', () => {
    plate(M.steel, 0.022, [[-0.062, -0.040], [-0.020, -0.040], [-0.026, -0.090], [-0.040, -0.142], [-0.082, -0.132], [-0.068, -0.086]]);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(M.black, 0.0014, 0.0036, 0.030, s * 0.0128, -0.064 - i * 0.022, -0.046 - i * 0.006, 0.28);
    plate(M.black, 0.026, [[-0.040, -0.138], [-0.086, -0.128], [-0.090, -0.142], [-0.044, -0.154]]);
  }, { x: 0, y: -0.040, z: -0.042 });
  grip(-0.032, 0.018);
  rod(M.steel, 0.0130, 0.108, 0.250, 0.016); for (let i = 0; i < 4; i++) box(M.black, 0.004, 0.006, 0.012, 0, 0.0300, 0.130 + i * 0.026);
  plate(M.black, 0.038, [[0.190, 0.034], [0.286, 0.034], [0.296, -0.060], [0.274, -0.064], [0.240, -0.012], [0.190, -0.004]]);
  plate(M.mid, 0.042, [[0.284, 0.036], [0.298, 0.034], [0.310, -0.062], [0.296, -0.064]]);
  bits.screws(0.0212, [[0.004, 0.090], [0.004, -0.068], [-0.014, 0.040]], 0.0038); bits.dot(-0.0212, -0.002, 0.050);
  bits.grain(-0.032, 0.018, 0.0352); bits.loop(-0.048, 0.262); bits.loop(-0.016, -0.300);
  irons(0.072, 0.080, -0.307, 0.046, 0.060);
  return finish(0.012, -0.524, 0.011);
}

// 🔫 MMG, low-poly: a stubby square compact gun, a vented shroud, a straight stick magazine and a folding wire stock.
function buildMMGDefault() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M), light = lpLight(g, 0xff981c);
  plate(M.dark, 0.044, [[-0.130, -0.022], [-0.130, 0.032], [-0.112, 0.044], [0.080, 0.044], [0.100, 0.028], [0.100, -0.022]]);
  for (const s of [-1, 1]) { plate(M.mid, 0.0036, [[-0.060, -0.012], [-0.044, 0.026], [0.074, 0.026], [0.074, -0.012]], s * 0.0242); light.box(0.0014, 0.0046, 0.070, s * 0.0274, -0.002, 0.020); }
  rod(M.black, 0.0210, -0.232, -0.130, 0.008);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) box(M.pale, 0.0016, 0.016, 0.008, s * 0.0198, 0.008, -0.214 + i * 0.024, 0.4);
  rod(M.steel, 0.0092, -0.300, -0.232, 0.008); rod(M.pale, 0.0144, -0.322, -0.294, 0.008); rod(M.black, 0.0068, -0.3235, -0.3215, 0.008);
  bits.teeth(M.mid, 0.026, 0.0475, -0.104, 0.068, 0.0160);
  gpPart(g, 'magazine', () => {
    plate(M.steel, 0.022, [[-0.082, -0.024], [-0.046, -0.024], [-0.052, -0.152], [-0.090, -0.150]]);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) box(M.brass, 0.0012, 0.0034, 0.016, s * 0.0128, -0.052 - i * 0.019, -0.068 - i * 0.0012);
    plate(M.pale, 0.027, [[-0.048, -0.150], [-0.094, -0.148], [-0.095, -0.162], [-0.049, -0.164]]);
  }, { x: 0, y: -0.024, z: -0.064 });
  gpPart(g, 'main', () => { oct(M.pale, 0.0060, 0.0060, 0.016, -0.031, 0.022, -0.040, 0, Math.PI / 2); }).userData.chargingHandle = true;
  grip(-0.030, 0.012);
  for (const y of [0.026, -0.010]) box(M.steel, 0.008, 0.008, 0.150, 0, y, 0.172, y > 0 ? 0 : -0.08);
  plate(M.black, 0.036, [[0.240, 0.040], [0.256, 0.038], [0.262, -0.040], [0.244, -0.042]]);
  bits.screws(0.0246, [[0.034, -0.108], [-0.012, -0.108], [0.034, 0.086]], 0.0040); bits.grain(-0.030, 0.012, 0.0352); bits.loop(-0.020, -0.180);
  irons(0.068, 0.060, -0.120, 0.048, 0.046);
  return finish(0.008, -0.336, 0.007);
}

// A pistol on the same bench: a slide that blows back, a magazine in the grip.
function lpPistol({ len = 0.17, slide = 0xc9cacc, frame = 0x42464c, accent = 0xff981c, brass = false }) {
  const kit = lpKit(), { g, M, plate, box, oct, rod, grip, irons } = kit, bits = lpBits(g, M), light = lpLight(g, accent);
  const top = lpSteel(slide, 0.28, 0.78), body = lpSteel(frame, 0.36, 0.68), front = 0.052 - len;
  gpPart(g, 'slide', () => {
    plate(top, 0.030, [[front, 0.006], [front, 0.030], [front + 0.014, 0.042], [0.058, 0.042], [0.070, 0.032], [0.070, 0.006]]);
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) box(M.black, 0.0012, 0.024, 0.0040, s * 0.0160, 0.022, 0.030 + i * 0.009, 0.3); light.box(0.0012, 0.0036, len * 0.34, s * 0.0160, 0.016, front + len * 0.32); }
    box(M.dark, 0.0016, 0.010, 0.030, 0.0164, 0.032, -0.012);
    box(M.dark, 0.022, 0.008, 0.010, 0, 0.046, 0.058); box(M.pale, 0.004, 0.008, 0.006, 0, 0.046, front + 0.012);
  });
  rod(M.steel, 0.0072, front - 0.010, front + 0.004, 0.022); rod(M.black, 0.0042, front - 0.0112, front - 0.0092, 0.022);
  plate(body, 0.027, [[front + 0.012, 0.006], [0.064, 0.006], [0.064, -0.012], [0.040, -0.018], [front + 0.012, -0.012]]);
  for (let i = 0; i < 3; i++) box(M.black, 0.0286, 0.004, 0.008, 0, -0.012, front + 0.026 + i * 0.015);
  gpPart(g, 'magazine', () => { plate(brass ? M.brass : M.pale, 0.030, [[0.078, -0.092], [0.114, -0.082], [0.118, -0.094], [0.082, -0.106]]); plate(M.steel, 0.020, [[0.050, -0.024], [0.074, -0.024], [0.098, -0.086], [0.076, -0.094]]); }, { x: 0, y: -0.030, z: 0.070 });
  grip(-0.026, 0.018);
  bits.screws(0.0150, [[-0.004, 0.044]], 0.0038); bits.grain(-0.026, 0.018, 0.0352);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.052, 0.058), front: new THREE.Vector3(0, 0.052, front + 0.012) };
  g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; });
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.022, front - 0.026); g.add(flash);
  g._flash = flash; g._kickZ = 0.018; g._greebled = true; g._handDetailed = true; g._blended = g._precisionFinish = true; g._hasDefaultAimer = true;
  g.position.set(0.10, -0.10, -0.22);
  return { ...kit, g, bits, light };
}
function buildFiveSevenDefault() { return lpPistol({ len: 0.186, slide: 0x6c6f76, frame: 0x34363c, accent: 0x39bdff }).g; }
// 🔫 MACHINE PISTOL: the same bench, with a long magazine under the grip and a stubby compensator.
// Photo-reference machine pistol: compact stamped receiver, straight magazine and a folded wire stock.
function buildMachinePistolDefault() {
  const {g,box,oct,finish}=lpKit();
  const steel=gpFinish(0x4c504c,.44,.66,'steel'), lower=gpFinish(0x565a53,.49,.49,'steel');
  const edge=gpFinish(0x6c726b,.35,.74,'steel'), black=gpFinish(0x30372f,.68,.04,'polymer'), inset=gpFinish(0x1c231e,.65,.15,'steel');
  for(const m of [steel,lower,edge,black,inset])m.flatShading=true;
  const Z=px=>-.202+(820-px)*.0004,Y=py=>.022+(167-py)*.0004;
  const profile=(mat,width,pts,holes=[],x=0)=>{
    const shape=new THREE.Shape(pts.map(([px,py])=>new THREE.Vector2(Z(px),Y(py))));
    for(const pts of holes)shape.holes.push(new THREE.Path(pts.map(([px,py])=>new THREE.Vector2(Z(px),Y(py)))));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false,steps:1});geo.rotateY(-Math.PI/2);geo.translate(x+width/2,0,0);
    const m=new THREE.Mesh(geo,mat);m.castShadow=true;g.add(m);return m;
  };
  const block=(mat,width,x0,y0,x1,y1,x=0)=>box(mat,width,Math.abs(y1-y0)*.0004,Math.abs(x1-x0)*.0004,x,Y((y0+y1)/2),Z((x0+x1)/2));
  const disc=(mat,r,px,py,x,depth=.0018)=>oct(mat,r,r,depth,x,Y(py),Z(px),0,Math.PI/2);
  const beam=(mat,r,a,b)=>{
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),d=to.clone().sub(from);
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),mat);m.position.copy(from).add(to).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());g.add(m);return m;
  };
  const port=[[301,100],[402,100],[411,108],[411,164],[402,172],[301,172],[294,164],[294,108]];
  profile(steel,.041,[[95,103],[110,88],[685,88],[692,96],[692,247],[94,247]], [port]).name='machine-photo-receiver';
  block(inset,.0015,286,95,418,177,.0215);
  for(const s of [-1,1]){
    profile(lower,.0015,[[96,178],[686,178],[686,246],[96,246]],[],s*.0215);
    profile(edge,.0007,[[164,89],[169,89],[273,172],[690,172],[690,176],[267,176]],[],s*.0225);
    disc(inset,.0025,159,197,s*.023);disc(edge,.0021,438,209,s*.023);disc(inset,.0031,551,211,s*.023);
    disc(steel,.0066,667,218,s*.023);disc(inset,.0048,667,218,s*.024);disc(edge,.0020,667,218,s*.025);
  }
  const stamp=new THREE.Mesh(new THREE.TorusGeometry(.009,.0007,4,12),lower);stamp.rotation.y=Math.PI/2;stamp.position.set(-.023,Y(132),Z(145));g.add(stamp);
  block(steel,.024,150,248,179,263);block(inset,.018,267,248,286,262);
  // The firing block stays inside the receiver; only the bolt and top cocking knob cycle.
  gpPart(g,'main',()=>{
    block(inset,.030,302,113,400,161);
    block(edge,.031,305,158,398,167);
    oct(steel,.0047,.0047,.008,0,Y(84),Z(413),0);
    oct(inset,.0085,.0085,.009,0,Y(72),Z(413),0).name='machine-photo-cocking-knob';
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;box(steel,.0011,.008,.0011,Math.cos(a)*.0083,Y(72),Z(413)+Math.sin(a)*.0083);
    }
  },{x:0,y:Y(132),z:Z(350)}).userData.chargingHandle=true;
  profile(lower,.034,[[285,250],[388,250],[388,501],[284,501]]).name='machine-photo-grip-well';
  profile(black,.029,[[223,252],[285,252],[285,501],[236,501],[231,488],[242,412],[252,350],[254,314],[244,282]]).name='machine-photo-curved-backstrap';
  gpPart(g,'magazine',()=>{
    profile(steel,.023,[[298,280],[385,280],[385,757],[376,765],[301,761]]).name='machine-photo-straight-magazine';
    for(const s of [-1,1]){
      block(inset,.0010,309,517,316,743,s*.0127);block(inset,.0010,365,517,372,743,s*.0127);
      block(edge,.0006,319,521,323,738,s*.0134);
    }
    profile(lower,.027,[[298,751],[385,751],[386,764],[299,764]]);
  },{x:0,y:Y(500),z:Z(343)});
  profile(steel,.008,[[393,254],[530,254],[523,310],[511,335],[486,347],[409,339],[393,326]],
    [[[406,264],[516,264],[511,309],[501,326],[482,337],[414,330],[406,321]]]).name='machine-photo-open-trigger-guard';
  profile(steel,.004,[[433,256],[458,256],[449,277],[448,302],[460,321],[454,327],[441,313],[432,282]]);
  // The folded stock is two bent rods and a rear hinge, with real open space around them.
  const stockPath=[[38,274],[35,235],[28,203],[25,83],[31,61],[45,46],[65,42],[89,44],[267,72],[279,73]];
  for(const s of [-1,1]){
    for(let i=1;i<stockPath.length;i++)beam(steel,.0032,[s*.020,Y(stockPath[i-1][1]),Z(stockPath[i-1][0])],[s*.020,Y(stockPath[i][1]),Z(stockPath[i][0])]).name='machine-photo-folded-stock-rod';
    profile(steel,.005,[[17,236],[29,213],[48,219],[78,246],[85,282],[70,312],[31,307],[12,295]],[],s*.020).name='machine-photo-stock-hinge';
    block(steel,.008,76,237,109,257,s*.019).name='machine-photo-stock-mount';
    disc(edge,.0033,35,285,s*.024);
  }
  beam(steel,.0032,[-.020,Y(73),Z(279)],[.020,Y(73),Z(279)]);
  // Short hollow muzzle, stepped collar and narrow exposed threads.
  for(const [r,len,px,mat] of [[.0055,.048,760,steel],[.0027,.048,760,inset],[.008,.010,702,steel]]){
    const material=mat===inset?mat.clone():mat;if(mat===inset)material.side=THREE.BackSide;
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,8,1,true),material);m.rotation.x=Math.PI/2;m.position.set(0,.022,Z(px));m.name='machine-photo-threaded-barrel';g.add(m);
  }
  for(let i=0;i<4;i++){
    const thread=new THREE.Mesh(new THREE.TorusGeometry(.0060,.00065,4,8),steel);thread.position.set(0,.022,Z(717+i*8));g.add(thread);
  }
  const rimMat=edge.clone();rimMat.side=THREE.DoubleSide;
  const rim=new THREE.Mesh(new THREE.RingGeometry(.0027,.0055,8),rimMat);rim.position.set(0,.022,Z(820));g.add(rim);
  // Small protected sights sit above both the stock rods and the cocking knob.
  for(const s of [-1,1])box(steel,.004,.013,.008,s*.0075,.069,Z(125));
  box(steel,.019,.0105,.009,0,.0585,Z(125));
  const sightShape=new THREE.Shape(),aperture=new THREE.Path();
  sightShape.moveTo(-.009,.052);sightShape.lineTo(-.008,.075);sightShape.lineTo(-.004,.081);sightShape.lineTo(.004,.081);sightShape.lineTo(.008,.075);sightShape.lineTo(.009,.052);sightShape.closePath();
  for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.cos(a)*.0025,y=.074+Math.sin(a)*.0025;i?aperture.lineTo(x,y):aperture.moveTo(x,y);}sightShape.holes.push(aperture);
  const front=new THREE.Mesh(new THREE.ExtrudeGeometry(sightShape,{depth:.004,bevelEnabled:false,steps:1}),steel);front.position.z=Z(665);front.name='machine-photo-front-sight';g.add(front);
  g._sightLine={space:g,rear:new THREE.Vector3(0,.074,Z(125)),front:new THREE.Vector3(0,.074,Z(665))};
  g._anchorOverride={mag:{x:0,y:Y(500),z:Z(343)},breech:{x:-.021,y:Y(135),z:Z(350)}};
  g.userData.hands={rear:[.004,Y(384),Z(268)],front:[-.036,Y(404),Z(340)]};
  g.userData.hipOffset = [.07,.02,.04];   // nearer and further right, so the left arm does not hide it
  finish(.022,-.206,.018);g.position.set(.10,-.10,-.22);return g;
}
// 🔫 MAUSER C96, low-poly: the box magazine ahead of the trigger, a long tapered barrel, a round-backed bolt and the broom-handle grip.
function buildMauserDefault() {
  const { g, M, plate, box, oct, rod, irons, finish } = lpKit(), bits = lpBits(g, M);
  const wood = gpFinish(0x8c5a30, 0.58, 0.05, 'polymer'); wood.flatShading = true;
  plate(M.dark, 0.030, [[-0.084, -0.006], [-0.084, 0.036], [0.040, 0.036], [0.056, 0.022], [0.052, -0.010], [-0.008, -0.010]]);
  rod(M.steel, 0.0120, -0.140, -0.084, 0.024); rod(M.steel, 0.0084, -0.250, -0.140, 0.024); rod(M.pale, 0.0116, -0.262, -0.248, 0.024); rod(M.black, 0.0046, -0.2635, -0.2615, 0.024);
  plate(M.mid, 0.034, [[-0.078, -0.008], [-0.018, -0.008], [-0.022, -0.070], [-0.074, -0.068]]);
  for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) box(M.dark, 0.0014, 0.046, 0.008, s * 0.0182, -0.038, -0.062 + i * 0.026, 0.06); plate(M.pale, 0.0030, [[-0.060, 0.004], [0.020, 0.004], [0.030, 0.026], [-0.050, 0.026]], s * 0.0166); }
  oct(M.pale, 0.0120, 0.0120, 0.028, 0, 0.022, 0.066); box(M.mid, 0.010, 0.020, 0.010, 0, 0.040, 0.056, -0.4);
  oct(wood, 0.0170, 0.0230, 0.088, 0, -0.056, 0.050, -0.30); oct(M.brass, 0.0240, 0.0240, 0.008, 0, -0.100, 0.063, -0.30);
  bits.screws(0.0194, [[-0.050, 0.050]], 0.0042);
  plate(M.pale, 0.007, [[-0.014, -0.010], [-0.006, -0.010], [-0.004, -0.030], [0.022, -0.034], [0.032, -0.024], [0.038, -0.028], [0.026, -0.042], [-0.008, -0.040]]);
  gpHandRing(g, -0.026, 0.012);
  irons(0.054, 0.030, -0.240, 0.036, 0.032);
  finish(0.024, -0.278, 0.020); g.position.set(0.10, -0.10, -0.22); return g;
}
// 🔫 SHORTY, the default model: a low-poly sawn-off side-by-side off Andy's photo. Two long dark barrels with a rib between
// them, a checkered splinter forend, a grey case-hardened action with its top lever, a steel guard and a rounded pistol grip
// sawn out of the old stock in red-brown walnut. The barrels break open to take two fresh shells.
// (The Shorty's skins were drawn on the older shape, buildSawedOff, and stay on it.)
function buildSawedOffDefault() {
  const { g, M, plate, box, oct, rod, finish } = lpKit(), bits = lpBits(g, M);
  const walnut = gpMatte(0x6e2616, .42, .08), walnutDark = gpMatte(0x42170f, .54, .06), cut = gpMatte(0x82371f, .66, .04);
  const barrel = lpSteel(0x4a3d38, .36, .78), barrelLight = lpSteel(0x75655d, .30, .80), action = lpSteel(0x918a80, .40, .76), actionDark = lpSteel(0x615a53, .46, .72);
  const bore = gpMatte(0x120e0c, .80, .02), brass = lpSteel(0xc9a04a, .30, .82);
  const shaped = (mat, w, outline, holes = [], x = 0) => {
    const shape = new THREE.Shape(), draw = (path, pts) => { pts.forEach(([z, y], i) => (i ? path.lineTo(z, y) : path.moveTo(z, y))); path.closePath(); return path; };
    draw(shape, outline); for (const h of holes) shape.holes.push(draw(new THREE.Path(), h));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(w / 2 + x, 0, 0);
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m;
  };
  const studs = (mat, x, z0, z1, y0, y1, dz, dy, inside) => {                                          // checkering: rows of little diamonds
    let row = 0;
    for (let y = y0; y <= y1; y += dy, row++) for (let z = z0 + (row % 2) * dz / 2; z <= z1; z += dz) {
      if (inside && !inside(z, y)) continue;
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.0021, 0), mat); s.scale.set(0.42, 1, 1.35); s.position.set(x, y, z); g.add(s);
    }
  };
  // ── the barrels and forend, which break open on the hinge pin
  const pin = { x: 0, y: -0.016, z: -0.026 };
  gpPart(g, 'main', () => {
    for (const x of [-0.0142, 0.0142]) {
      rod(barrel, 0.0140, -0.252, -0.019, 0.020, x); rod(barrel, 0.0152, -0.066, -0.019, 0.020, x);
      rod(barrelLight, 0.0148, -0.254, -0.247, 0.020, x); rod(bore, 0.0108, -0.2550, -0.2530, 0.020, x);
      gpMesh(g, new THREE.CylinderGeometry(0.0106, 0.0106, 0.0016, 12), brass, x, 0.020, -0.0186, Math.PI / 2);   // a shell in each: seen only when open
      rod(actionDark, 0.0036, -0.0181, -0.0175, 0.020, x);
    }
    box(barrel, 0.0100, 0.0050, 0.230, 0, 0.0318, -0.134); box(barrelLight, 0.0040, 0.0008, 0.226, 0, 0.0346, -0.136);   // the top rib
    box(barrel, 0.0100, 0.0060, 0.230, 0, 0.0092, -0.134);                                                                   // and the lower one
    { gpMesh(g, new THREE.OctahedronGeometry(0.0030, 0), brass, 0, 0.0366, -0.244); }
    // the splinter forend
    shaped(walnut, 0.0480, [[-0.026, 0.012], [-0.130, 0.012], [-0.130, -0.016], [-0.084, -0.020], [-0.026, -0.021]]);
    shaped(walnut, 0.0340, [[-0.129, 0.012], [-0.188, 0.010], [-0.194, 0.006], [-0.170, -0.007], [-0.129, -0.016]]);
    for (const s of [-1, 1]) { studs(cut, s * 0.0241, -0.124, -0.050, -0.013, 0.006, 0.0066, 0.0046); box(walnutDark, 0.0008, 0.0014, 0.092, s * 0.0242, 0.0100, -0.078); }
    box(actionDark, 0.0140, 0.0030, 0.030, 0, -0.0214, -0.062);                                                              // the forend catch
  }, pin);
  // ── the action: a grey boxlock with two rounded fences behind the barrels
  shaped(action, 0.0590, [[-0.026, -0.025], [-0.026, 0.0105], [-0.018, 0.0105], [-0.018, -0.002], [0.004, -0.002], [0.042, -0.002], [0.046, -0.014], [0.040, -0.025]]);
  shaped(action, 0.0575, [[-0.0182, -0.004], [-0.0182, 0.0345], [0.006, 0.0370], [0.026, 0.0340], [0.044, 0.0260], [0.042, -0.004]]);
  for (const x of [-0.0142, 0.0142]) { rod(action, 0.0154, -0.0188, -0.004, 0.0205, x); rod(actionDark, 0.0118, -0.0042, -0.0030, 0.0205, x); }
  for (const s of [-1, 1]) {
    plate(actionDark, 0.0008, [[0.000, -0.018], [0.000, 0.006], [0.006, 0.012], [0.032, 0.012], [0.038, 0.004], [0.034, -0.018]], s * 0.0298);   // the side plate
    plate(action, 0.0008, [[0.003, -0.015], [0.003, 0.004], [0.008, 0.009], [0.030, 0.009], [0.035, 0.003], [0.031, -0.015]], s * 0.0302);
    for (const [z, y] of [[0.010, 0.000], [0.028, -0.008], [-0.012, -0.012]]) { bits.disc(actionDark, 0.0036, 0.0012, s * 0.0305, y, z); box(bore, 0.0006, 0.0009, 0.0052, s * 0.0312, y, z, 0.7); }
  }
  gpPart(g, 'lever', () => {                                                                                                   // the top lever, thumbed aside to open it
    plate(actionDark, 0.0090, [[-0.002, 0.0340], [0.012, 0.0360], [0.026, 0.0410], [0.036, 0.0490], [0.048, 0.0510], [0.054, 0.0455], [0.047, 0.0405], [0.036, 0.0390], [0.026, 0.0320], [0.006, 0.0320]]);
    for (let i = 0; i < 4; i++) box(action, 0.0098, 0.0010, 0.0016, 0, 0.0512 - i * 0.0004, 0.0386 + i * 0.0034);
  }, { x: 0, y: 0.035, z: 0.008 });
  // ── the grip, sawn from the old stock
  shaped(walnut, 0.0370, [[0.0405, -0.022], [0.0405, 0.0255], [0.066, 0.0225], [0.096, 0.0100], [0.126, -0.0140], [0.145, -0.0400], [0.150, -0.0620], [0.144, -0.0770], [0.128, -0.0830], [0.112, -0.0740], [0.096, -0.0500], [0.076, -0.0310], [0.058, -0.0230]]);
  shaped(walnutDark, 0.0384, [[0.132, -0.0830], [0.149, -0.0700], [0.152, -0.0600], [0.147, -0.0420], [0.143, -0.0560], [0.141, -0.0680], [0.126, -0.0810]]);   // the rounded cap
  for (const s of [-1, 1]) {
    const patch = [[0.094, 0.002], [0.122, -0.020], [0.138, -0.044], [0.140, -0.064], [0.128, -0.072], [0.116, -0.062], [0.100, -0.040], [0.084, -0.022]];
    const inside = (z, y) => { let hit = false; for (let i = 0, j = patch.length - 1; i < patch.length; j = i++) { const [az, ay] = patch[i], [bz, by] = patch[j]; if ((ay > y) !== (by > y) && z < (bz - az) * (y - ay) / (by - ay) + az) hit = !hit; } return hit; };
    studs(cut, s * 0.0186, 0.086, 0.141, -0.068, 0.000, 0.0060, 0.0046, inside);
  }
  box(actionDark, 0.0060, 0.0044, 0.0110, 0, 0.0238, 0.0600, 0.14);                                                             // the safety on the tang
  // ── the guard and the two triggers
  shaped(actionDark, 0.0085, [[-0.016, -0.0235], [-0.015, -0.0420], [-0.004, -0.0540], [0.018, -0.0590], [0.040, -0.0550], [0.056, -0.0420], [0.068, -0.0270], [0.062, -0.0230]],
    [[[-0.010, -0.0250], [0.052, -0.0250], [0.0500, -0.0390], [0.037, -0.0495], [0.018, -0.0535], [-0.001, -0.0490], [-0.0095, -0.0400]]]);
  for (const [dz, x] of [[0, 0.0016], [0.017, -0.0016]]) plate(action, 0.0028, [[0.001 + dz, -0.0240], [0.0075 + dz, -0.0240], [0.0055 + dz, -0.0340], [0.0095 + dz, -0.0440], [0.0055 + dz, -0.0455], [0.000 + dz, -0.0350]], x);
  { gpHandRing(g, -0.032, 0.022); }   // hidden: the hand is placed by it
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.058, 0.044), front: new THREE.Vector3(0, 0.043, -0.244) };
  g._anchorOverride = { mag: { x: 0, y: 0.020, z: -0.014 }, breech: { x: 0, y: 0.020, z: -0.014 } };
  finish(0.020, -0.270, 0.034); g.position.set(0.10, -0.10, -0.22);
  const lever = g._parts.lever;                                                                                                  // it swings over as the gun is opened and snaps back on closing
  g._calm = () => { lever.rotation.y = 0; };
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    const r = _gunReload(g);
    lever.rotation.y = r < 0 ? 0 : 0.55 * _eqSm(r / 0.14) * (1 - _eqSm((r - 0.84) / 0.08));
  };
  return g;
}

// A revolver on the low-poly bench: an eight-sided barrel, a fluted cylinder that turns (`main`), a hammer and a shaped grip.
function lpRevolver({ barrel = 0.15, rounds = 6, drum = 0.0255, frame = 0x55585f, tube = 0x85878d, trim = 'brass', wood = 0x8c5a30, rib = true }) {
  const kit = lpKit(), { g, M, plate, box, oct, rod, irons, finish } = kit, bits = lpBits(g, M);
  const body = lpSteel(frame, 0.34, 0.70), steel = lpSteel(tube, 0.26, 0.80), accent = M[trim] || M.brass;
  const grain = gpFinish(wood, 0.55, 0.05, 'polymer'); grain.flatShading = true;
  const front = -0.040 - barrel;
  plate(body, 0.020, [[-0.040, -0.014], [-0.040, 0.050], [-0.028, 0.056], [0.052, 0.056], [0.074, 0.032], [0.070, -0.004], [0.052, -0.016], [0.040, -0.008], [-0.026, -0.008]]);
  rod(steel, 0.0120, front, -0.040, 0.028); rod(M.pale, 0.0136, front - 0.006, front + 0.008, 0.028); rod(M.black, 0.0062, front - 0.0072, front - 0.0052, 0.028);
  plate(body, 0.012, [[front + 0.012, 0.016], [-0.040, 0.016], [-0.040, 0.000], [front + 0.036, 0.006]]);
  if (rib) { box(accent, 0.008, 0.005, barrel - 0.012, 0, 0.0425, -0.040 - barrel / 2); for (let i = 0; i < 4; i++) box(M.black, 0.009, 0.002, 0.008, 0, 0.0455, front + 0.022 + i * 0.022); }
  rod(M.mid, 0.0040, front + 0.040, -0.040, 0.004);
  gpPart(g, 'main', () => {
    oct(steel, drum, drum, 0.054, 0, 0.014, 0.004);
    for (let i = 0; i < rounds; i++) { const a = i / rounds * Math.PI * 2 + Math.PI / 2; box(M.black, 0.0080, 0.0022, 0.038, Math.cos(a) * drum * 0.93, 0.014 + Math.sin(a) * drum * 0.93, -0.004, 0, 0, a - Math.PI / 2);
      oct(M.brass, 0.0054, 0.0054, 0.003, Math.cos(a) * drum * 0.62, 0.014 + Math.sin(a) * drum * 0.62, 0.0316); }
    oct(accent, 0.0068, 0.0068, 0.058, 0, 0.014, 0.004);
  }, { x: 0, y: 0.014, z: 0.004 });
  g._parts.main._chambers = rounds;
  plate(M.mid, 0.008, [[0.056, 0.050], [0.074, 0.064], [0.084, 0.058], [0.070, 0.034]]);
  plate(grain, 0.030, [[0.046, -0.002], [0.074, 0.020], [0.092, -0.006], [0.120, -0.078], [0.108, -0.096], [0.076, -0.098], [0.066, -0.050], [0.044, -0.026]]);
  plate(accent, 0.0334, [[0.076, -0.090], [0.114, -0.082], [0.108, -0.098], [0.076, -0.100]]);
  for (const s of [-1, 1]) { oct(M.pale, 0.0054, 0.0054, 0.0024, s * 0.0178, -0.040, 0.082, 0, Math.PI / 2); bits.screw(s * 0.0114, 0.002, 0.056, 0.0034); }
  plate(M.pale, 0.008, [[-0.014, -0.010], [-0.006, -0.010], [-0.002, -0.032], [0.026, -0.038], [0.040, -0.026], [0.046, -0.030], [0.032, -0.047], [-0.008, -0.044]]);
  plate(M.mid, 0.006, [[0.006, -0.010], [0.013, -0.010], [0.008, -0.030], [0.001, -0.028]]);
  gpHandRing(g, -0.024, 0.016);
  irons(0.068, 0.046, front + 0.008, 0.056, 0.042);
  finish(0.028, front - 0.022, 0.026); g.position.set(0.10, -0.10, -0.22);
  return { ...kit, g, bits };
}
function buildAutoRevolverDefault() { const { g, M, plate, box } = lpRevolver({ barrel: 0.145, frame: 0x34363c, tube: 0x55585f, trim: 'pale', wood: 0x2b2c31 });
  box(M.dark, 0.022, 0.012, 0.070, 0, 0.064, -0.006); plate(M.mid, 0.024, [[-0.150, 0.004], [-0.060, 0.004], [-0.060, -0.014], [-0.130, -0.012]]); return g; }
function buildSnubRevolverDefault() { return lpRevolver({ barrel: 0.050, rounds: 5, drum: 0.027, frame: 0x6c6f76, tube: 0xb4b6bd, rib: false }).g; }
function buildDuelistDefault() { const { g, M, plate, box } = lpRevolver({ barrel: 0.210, frame: 0x42464c, tube: 0xc9cacc, wood: 0x6a2d22 });
  for (const s of [-1, 1]) plate(M.brass, 0.0026, [[-0.032, 0.002], [-0.032, 0.040], [0.040, 0.040], [0.056, 0.022], [0.040, 0.002]], s * 0.0124); return g; }

function buildDesertEagleDefault() { const { g, M, plate, box, rod } = lpPistol({ len: 0.250, slide: 0xc9a24a, frame: 0x3a3c42, accent: 0xff981c });
  for (let i = 0; i < 6; i++) box(M.black, 0.010, 0.0030, 0.012, 0, 0.0440, -0.176 + i * 0.026); plate(M.dark, 0.030, [[-0.196, -0.010], [-0.090, -0.010], [-0.090, -0.024], [-0.176, -0.022]]);
  g._flash.position.set(0, 0.022, -0.224); return g; }
function buildM1911Default() { const { g, M, box } = lpPistol({ len: 0.176, slide: 0x55585f, frame: 0x303238, accent: 0xd8b25a, brass: true });
  const wood = gpFinish(0x8c5a30, 0.55, 0.05, 'polymer'); wood.flatShading = true;
  for (const s of [-1, 1]) { gpPlate(g, wood, [[0.058, -0.030], [0.078, -0.030], [0.098, -0.084], [0.080, -0.090]], 0.0040, s * 0.0166); box(M.brass, 0.0024, 0.006, 0.006, s * 0.0196, -0.060, 0.079); }
  return g; }
function buildGlock18Default() { const { g, M, box } = lpPistol({ len: 0.162, slide: 0x34363c, frame: 0x1d1e22, accent: 0x7dff6a });
  box(M.mid, 0.024, 0.012, 0.016, 0, 0.0480, 0.036); box(M.pale, 0.032, 0.005, 0.010, 0, 0.002, 0.048); return g; }

// 🔫 HK MP7, low-poly: a compact slab body, a top rail, a magazine through the grip, a fold-down foregrip and a sliding stock.
function buildMP7Default() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M);
  const tan = lpSteel(0x9a815e, 0.50, 0.30);
  plate(M.dark, 0.040, [[-0.150, -0.018], [-0.150, 0.026], [-0.132, 0.040], [0.080, 0.040], [0.096, 0.024], [0.090, -0.018]]);
  plate(tan, 0.043, [[-0.136, -0.012], [-0.122, 0.022], [-0.040, 0.022], [-0.026, -0.012]]);
  bits.teeth(M.mid, 0.024, 0.0435, -0.132, 0.072, 0.0160);
  rod(M.steel, 0.0086, -0.196, -0.150, 0.008); rod(M.pale, 0.0132, -0.214, -0.190, 0.008); rod(M.black, 0.0060, -0.2155, -0.2135, 0.008);
  plate(M.black, 0.028, [[-0.128, -0.016], [-0.092, -0.016], [-0.096, -0.074], [-0.122, -0.074]]); for (let i = 0; i < 3; i++) box(M.mid, 0.031, 0.003, 0.020, 0, -0.034 - i * 0.012, -0.109);
  grip(-0.026, 0.006);
  gpPart(g, 'magazine', () => { plate(M.steel, 0.020, [[0.052, -0.034], [0.076, -0.034], [0.100, -0.118], [0.074, -0.126]]); plate(M.pale, 0.025, [[0.070, -0.124], [0.104, -0.114], [0.108, -0.128], [0.074, -0.138]]); }, { x: 0, y: -0.030, z: 0.064 });
  for (const x of [-0.014, 0.014]) box(M.steel, 0.006, 0.008, 0.100, x, 0.012, 0.140);
  plate(M.black, 0.040, [[0.184, 0.034], [0.200, 0.032], [0.208, -0.046], [0.190, -0.048]]);
  bits.screws(0.0222, [[0.026, 0.074], [-0.006, 0.070], [0.026, -0.006]], 0.0038); bits.dot(-0.0222, 0.000, 0.040);
  irons(0.064, 0.064, -0.134, 0.044, 0.040);
  return finish(0.008, -0.228, 0.007);
}
// 🔫 XM7, low-poly: a tan battle rifle with a long rail, a suppressor, a deep magazine and a skeleton stock.
function buildXM7Default() {
  const { g, M, plate, box, oct, rod, grip, finish } = lpKit(), bits = lpBits(g, M), tan = lpSteel(0xa88d66, 0.48, 0.32);
  plate(tan, 0.040, [[-0.090, -0.020], [-0.090, 0.032], [-0.074, 0.044], [0.100, 0.044], [0.116, 0.028], [0.108, -0.018], [0.070, -0.028], [-0.070, -0.028]]);
  plate(tan, 0.044, [[-0.270, -0.014], [-0.270, 0.026], [-0.254, 0.040], [-0.090, 0.040], [-0.090, -0.018]]);
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) box(M.black, 0.0016, 0.010, 0.022, s * 0.0238, 0.010, -0.240 + i * 0.032); box(M.dark, 0.0016, 0.014, 0.050, s * 0.0222, 0.014, 0.000); }
  box(M.black, 0.022, 0.005, 0.360, 0, 0.0465, -0.076); bits.teeth(M.dark, 0.026, 0.0500, -0.246, 0.090, 0.0158);
  rod(M.steel, 0.0100, -0.320, -0.268, 0.010); rod(M.black, 0.0200, -0.420, -0.316, 0.010); for (const z of [-0.412, -0.370, -0.324]) rod(M.mid, 0.0212, z - 0.004, z + 0.004, 0.010);
  rod(M.black, 0.0080, -0.4215, -0.4195, 0.010);
  gpPart(g, 'magazine', () => { plate(M.dark, 0.026, [[-0.066, -0.026], [-0.016, -0.026], [-0.022, -0.126], [-0.074, -0.118]]); for (const s of [-1, 1]) plate(M.mid, 0.0016, [[-0.052, -0.050], [-0.032, -0.050], [-0.038, -0.108], [-0.058, -0.104]], s * 0.0150); plate(tan, 0.030, [[-0.020, -0.122], [-0.078, -0.114], [-0.080, -0.128], [-0.022, -0.138]]); }, { x: 0, y: -0.026, z: -0.042 });
  grip(-0.034, 0.020);
  plate(tan, 0.032, [[0.114, 0.004], [0.114, 0.034], [0.290, 0.038], [0.290, 0.012], [0.160, 0.004]]); plate(tan, 0.026, [[0.118, -0.008], [0.140, -0.008], [0.284, -0.050], [0.282, -0.068], [0.130, -0.026]]);
  plate(M.black, 0.040, [[0.282, 0.042], [0.300, 0.040], [0.308, -0.066], [0.288, -0.068]]);
  gpReflexSight(g, 0, 0.092, 0.020, 0.052);
  bits.screws(0.0222, [[-0.008, 0.096], [-0.008, -0.074], [0.030, 0.090]], 0.0040); bits.loop(-0.014, -0.230); bits.loop(-0.052, 0.250); bits.grain(-0.034, 0.020, 0.0352);
  return finish(0.010, -0.434, 0.014);
}
// 🎯 BARRETT, low-poly: a huge rifle, a boxy receiver, a fluted barrel with an arrow brake, a bipod and a big scope.
function buildBarrettDefault() {
  const { g, M, plate, box, oct, rod, grip, finish } = lpKit(), bits = lpBits(g, M);
  plate(M.dark, 0.046, [[-0.200, -0.020], [-0.200, 0.030], [-0.176, 0.044], [0.110, 0.044], [0.130, 0.026], [0.124, -0.022], [0.070, -0.030], [-0.176, -0.030]]);
  for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) box(M.black, 0.0016, 0.014, 0.018, s * 0.0248, 0.012, -0.184 + i * 0.026); plate(M.mid, 0.0030, [[-0.030, -0.014], [-0.030, 0.012], [0.080, 0.012], [0.094, -0.004], [0.080, -0.014]], s * 0.0250); }
  rod(M.steel, 0.0120, -0.480, -0.200, 0.010); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; box(M.black, 0.004, 0.0014, 0.220, Math.cos(a) * 0.0114, 0.010 + Math.sin(a) * 0.0114, -0.350, 0, 0, a - Math.PI / 2); }
  plate(M.mid, 0.052, [[-0.532, 0.010], [-0.504, 0.028], [-0.478, 0.022], [-0.478, -0.002], [-0.504, -0.008]]); for (const z of [-0.516, -0.496]) box(M.black, 0.054, 0.012, 0.007, 0, 0.010, z);
  for (const s of [-1, 1]) { box(M.steel, 0.008, 0.104, 0.008, s * 0.034, -0.062, -0.248, 0, 0, s * 0.34); box(M.pale, 0.018, 0.008, 0.026, s * 0.052, -0.112, -0.248); }
  box(M.mid, 0.040, 0.018, 0.024, 0, -0.022, -0.248);
  gpPart(g, 'magazine', () => { plate(M.steel, 0.030, [[-0.086, -0.028], [-0.026, -0.028], [-0.030, -0.092], [-0.090, -0.096]]); plate(M.pale, 0.034, [[-0.094, -0.092], [-0.026, -0.088], [-0.026, -0.102], [-0.094, -0.106]]); }, { x: 0, y: -0.028, z: -0.056 });
  grip(-0.036, 0.022);
  plate(M.dark, 0.040, [[0.128, -0.020], [0.128, 0.030], [0.262, 0.030], [0.270, -0.058], [0.236, -0.060], [0.176, -0.026]]); plate(M.black, 0.046, [[0.260, 0.034], [0.278, 0.032], [0.288, -0.062], [0.268, -0.064]]);
  const SY = 0.088; for (const z of [-0.080, 0.040]) box(M.black, 0.024, 0.026, 0.018, 0, 0.056, z);
  rod(M.black, 0.0156, -0.110, 0.074, SY); rod(M.dark, 0.0260, -0.164, -0.108, SY); rod(M.pale, 0.0272, -0.170, -0.160, SY); rod(M.dark, 0.0215, 0.072, 0.110, SY);
  oct(M.mid, 0.010, 0.010, 0.018, 0, SY + 0.022, -0.020, 0);
  { gpMesh(g, new THREE.CircleGeometry(0.023, 8, Math.PI / 8), new THREE.MeshBasicMaterial({ color: 0xffa021 }), 0, SY, -0.1708, 0, Math.PI); }
  g._sightLine = { space: g, rear: new THREE.Vector3(0, SY, 0.114), front: new THREE.Vector3(0, SY, -0.170) };
  bits.screws(0.0246, [[-0.010, -0.180], [-0.012, 0.106], [0.030, 0.108]], 0.0042); bits.grain(-0.036, 0.022, 0.0352);
  return finish(0.010, -0.546, 0.030);
}
// Whatever `fn` adds to `g` goes onto a hinge at [x, y, z] instead.
function _hinged(g, x, y, z, fn) {
  const n = g.children.length; fn();
  const pivot = new THREE.Group(); pivot.position.set(x, y, z);
  for (const m of g.children.splice(n)) { m.position.sub(pivot.position); pivot.add(m); }
  g.add(pivot); return pivot;
}

// 🔫 MG-42, low-poly: a long slotted jacket, a square receiver, a belt and box on the left, a bipod and a wooden butt.
function buildMG42Default() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M);
  const wood = gpFinish(0x8c5a30, 0.58, 0.05, 'polymer'); wood.flatShading = true;
  plate(M.dark, 0.040, [[-0.080, -0.022], [-0.080, 0.040], [0.100, 0.040], [0.114, 0.022], [0.108, -0.022]]);
  plate(M.mid, 0.044, [[-0.300, -0.014], [-0.300, 0.034], [-0.080, 0.034], [-0.080, -0.014]]);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) box(M.black, 0.0016, 0.026, 0.020, s * 0.0238, 0.010, -0.280 + i * 0.034, 0.35);
  rod(M.steel, 0.0086, -0.352, -0.298, 0.010); rod(M.pale, 0.0160, -0.362, -0.338, 0.010); rod(M.black, 0.0070, -0.3635, -0.3615, 0.010);
  for (const s of [-1, 1]) { box(M.steel, 0.007, 0.090, 0.007, s * 0.030, -0.052, -0.282, 0, 0, s * 0.36); box(M.pale, 0.016, 0.007, 0.022, s * 0.047, -0.096, -0.282); }
  gpPart(g, 'main', () => { plate(M.dark, 0.044, [[-0.072, 0.038], [0.040, 0.038], [0.030, 0.054], [-0.062, 0.054]]); box(M.pale, 0.030, 0.006, 0.010, 0, 0.056, 0.020); }, { x: 0, y: 0.040, z: -0.070 });
  box(M.dark, 0.040, 0.062, 0.064, -0.050, -0.040, -0.030); box(M.mid, 0.0420, 0.008, 0.066, -0.050, -0.010, -0.030);
  for (let i = 0; i < 5; i++) { const x = -0.046 + i * 0.0075, y = -0.006 + Math.sin(i / 4 * Math.PI) * 0.012; oct(M.brass, 0.0046, 0.0046, 0.030, x, y, -0.030); box(M.black, 0.009, 0.0034, 0.006, x, y, -0.022); }
  grip(-0.030, 0.022);
  plate(wood, 0.036, [[0.110, -0.018], [0.110, 0.026], [0.170, 0.016], [0.280, 0.022], [0.296, -0.062], [0.262, -0.066], [0.176, -0.030]]); plate(M.mid, 0.042, [[0.280, 0.026], [0.296, 0.024], [0.310, -0.064], [0.294, -0.068]]);
  bits.screws(0.0222, [[-0.008, -0.066], [-0.008, 0.096], [0.024, 0.098]], 0.0040); bits.grain(-0.030, 0.022, 0.0352); bits.loop(-0.056, 0.244);
  irons(0.074, 0.074, -0.292, 0.054, 0.034);
  return finish(0.010, -0.376, 0.010);
}
// 🌀 CONTINUUM, low-poly: a split violet-lit body, three rings round the emitter, a squared grip.
function buildContinuumDefault() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M), light = lpLight(g, 0x9a63ff);
  plate(M.pale, 0.040, [[-0.100, 0.006], [-0.086, 0.040], [0.070, 0.042], [0.094, 0.022], [0.084, 0.006]]);
  plate(M.dark, 0.036, [[-0.100, -0.004], [0.084, -0.004], [0.084, -0.024], [0.050, -0.030], [-0.080, -0.026]]);
  light.box(0.030, 0.0072, 0.170, 0, 0.001, -0.008);
  rod(M.dark, 0.0120, -0.280, -0.098, 0.012); light.rod(0.0066, -0.296, -0.278);
  for (const [z, r] of [[-0.150, 0.030], [-0.200, 0.026], [-0.250, 0.022]]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0054, 4, 8), M.mid); ring.geometry.rotateZ(Math.PI / 8); ring.position.set(0, 0.012, z); g.add(ring); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; light.box(0.012, 0.0024, 0.0070, Math.cos(a) * (r + 0.0042), 0.012 + Math.sin(a) * (r + 0.0042), z, 0, 0, a - Math.PI / 2); } }
  for (const s of [-1, 1]) { light.box(0.0014, 0.0050, 0.060, s * 0.0218, 0.024, 0.006); plate(M.mid, 0.0030, [[-0.070, 0.014], [-0.040, 0.034], [-0.030, 0.034], [-0.060, 0.014]], s * 0.0224); }
  grip(-0.030, 0.012); bits.screws(0.0196, [[-0.014, 0.060], [-0.014, -0.074]], 0.0038); bits.grain(-0.030, 0.012, 0.0352);
  irons(0.062, 0.056, -0.076, 0.042, 0.041);
  finish(0.012, -0.314, 0.012); g.position.set(0.10, -0.10, -0.22); return g;
}

// A rotary gun on the low-poly bench: a drum body, a spinning cluster of barrels (`_barrelCluster`), a spade grip behind.
function lpRotary({ barrels = 6, spread = 0.030, thick = 0.0100, length = 0.270, body = 0x42464c, accent = 0xff981c, rate = 8 }) {
  const kit = lpKit(), { g, M, plate, box, oct, rod, finish } = kit, bits = lpBits(g, M), light = lpLight(g, accent), shell = lpSteel(body, 0.40, 0.62);
  plate(shell, 0.086, [[-0.040, -0.036], [-0.040, 0.034], [-0.014, 0.050], [0.130, 0.050], [0.150, 0.026], [0.150, -0.030], [0.126, -0.042], [-0.016, -0.042]]);
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) box(M.black, 0.0016, 0.034, 0.008, s * 0.0452, 0.000, 0.020 + i * 0.026, 0.35); light.box(0.0016, 0.0056, 0.080, s * 0.0452, 0.030, 0.060); }
  oct(M.mid, 0.048, 0.048, 0.034, 0, 0.004, -0.054);
  const cluster = new THREE.Group(); cluster.position.set(0, 0.004, -0.070); g.add(cluster);
  const into = (mat, r, h, x, y, z) => { const m = gpMesh(cluster, new THREE.CylinderGeometry(r, r, h, 8, 1, false, Math.PI / 8), mat, x, y, z, Math.PI / 2); return m; };
  for (let i = 0; i < barrels; i++) { const a = i / barrels * Math.PI * 2, x = Math.cos(a) * spread, y = Math.sin(a) * spread; into(M.steel, thick, length, x, y, -length / 2); into(M.pale, thick * 1.18, 0.018, x, y, -length + 0.004); into(M.black, thick * 0.55, 0.003, x, y, -length - 0.006); }
  for (const z of [-0.012, -length * 0.55, -length + 0.034]) into(M.dark, spread + thick * 0.9, 0.014, 0, 0, z);
  into(M.brass, spread * 0.35, 0.030, 0, 0, -length * 0.55);
  g._barrelCluster = cluster; g._spinRate = rate;
  box(M.dark, 0.018, 0.030, 0.080, 0, 0.062, 0.040); box(M.black, 0.026, 0.016, 0.092, 0, 0.082, 0.040);                      // the carry handle
  plate(M.black, 0.034, [[0.148, 0.010], [0.176, 0.012], [0.190, -0.050], [0.164, -0.056]]);
  for (const x of [-0.034, 0.034]) box(M.mid, 0.010, 0.012, 0.050, x, 0.008, 0.168);
  box(M.pale, 0.082, 0.012, 0.012, 0, 0.008, 0.192);
  gpPart(g, 'magazine', () => { plate(lpSteel(0x6a744c, 0.46, 0.40), 0.066, [[0.000, -0.044], [0.100, -0.044], [0.092, -0.112], [0.008, -0.112]]); box(M.pale, 0.068, 0.006, 0.060, 0, -0.056, 0.050); }, { x: 0, y: -0.044, z: 0.050 });
  gpHandRing(g, -0.030, 0.150);
  bits.screws(0.0450, [[0.036, -0.020], [-0.026, -0.020], [-0.026, 0.130]], 0.0048);
  finish(0.004, -0.070 - length - 0.020, 0.008);
  return g;
}
// Photo-reference rotary default, also used by the legacy skin ID.
function buildMinigunClassic() {
  const {g,M,box,oct,rod,finish}=lpKit();
  const steel=gpFinish(0x343a3b,.36,.78,'steel'), edge=gpFinish(0x596161,.33,.80,'steel');
  const black=gpFinish(0x23292b,.58,.08,'polymer'), bore=gpFinish(0x151b1d,.69,.18,'steel');
  const brass=gpFinish(0xa78d51,.31,.76,'brass'), copper=gpFinish(0x9d7050,.37,.73,'steel');
  for(const m of [steel,edge,black,bore,brass,copper])m.flatShading=true;
  const profile=(mat,width,points,holes=[],x=0)=>{
    const shape=new THREE.Shape(points.map(p=>new THREE.Vector2(...p)));
    for(const pts of holes)shape.holes.push(new THREE.Path(pts.map(p=>new THREE.Vector2(...p))));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false,steps:1});
    geo.rotateY(-Math.PI/2);geo.translate(x+width/2,0,0);
    const m=new THREE.Mesh(geo,mat);m.castShadow=true;g.add(m);return m;
  };
  const cylinder=(mat,r,h,x,y,z,parent=g,open=false,sides=12)=>{
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,sides,1,open),mat);
    m.rotation.x=Math.PI/2;m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
  };
  const beam=(mat,r,from,to)=>{
    const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),d=b.clone().sub(a);
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),6),mat);
    m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());g.add(m);return m;
  };
  cylinder(steel,.041,.154,0,.004,.044).name='minigun-classic-receiver';
  cylinder(edge,.043,.014,0,.004,-.035);cylinder(steel,.043,.014,0,.004,.121);
  cylinder(black,.038,.009,0,.004,.134);
  // Fixed rear cage leaves the barrel roots visible; the cluster inside it uses the native spin-up animation.
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    box(edge,.005,.007,.044,Math.cos(a)*.039,.004+Math.sin(a)*.039,-.064,0,0,a);
  }
  const cluster=new THREE.Group();cluster.name='minigun-classic-rotor';cluster.position.set(0,.004,-.045);g.add(cluster);
  const circle=(r,cx=0,cy=0,n=12)=>Array.from({length:n},(_,i)=>new THREE.Vector2(cx+Math.cos(i*Math.PI*2/n)*r,cy+Math.sin(i*Math.PI*2/n)*r));
  const barrels=Array.from({length:6},(_,i)=>{const a=i*Math.PI/3+Math.PI/6;return {x:Math.cos(a)*.027,y:Math.sin(a)*.027};});
  const drilledPlate=(z,thick,r=.040)=>{
    const shape=new THREE.Shape(circle(r));
    for(const {x,y} of barrels)shape.holes.push(new THREE.Path(circle(.0093,x,y,8)));
    shape.holes.push(new THREE.Path(circle(.007,0,0,8)));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false,steps:1});geo.translate(0,0,z-thick/2);
    const m=new THREE.Mesh(geo,steel);m.name='minigun-classic-drilled-ring';cluster.add(m);return m;
  };
  const inner=bore.clone();inner.side=THREE.BackSide;
  for(const {x,y} of barrels){
    cylinder(steel,.0083,.300,x,y,-.150,cluster,true,8).name='minigun-classic-barrel';
    cylinder(inner,.0059,.027,x,y,-.291,cluster,true,8);
    const rimShape=new THREE.Shape(circle(.0094,0,0,8));rimShape.holes.push(new THREE.Path(circle(.0059,0,0,8)));
    const rim=new THREE.Mesh(new THREE.ExtrudeGeometry(rimShape,{depth:.005,bevelEnabled:false,steps:1}),edge);
    rim.position.set(x,y,-.305);rim.name='minigun-classic-open-muzzle';cluster.add(rim);
  }
  for(const z of [-.027,-.143,-.216,-.292])drilledPlate(z,z===-.292?.007:.010);
  // Six open side slots in the short muzzle shroud, not dark decals on a solid drum.
  for(let i=0;i<6;i++){
    const wall=new THREE.Mesh(new THREE.CylinderGeometry(.0397,.0397,.025,4,1,true,i*Math.PI/3+.12,Math.PI/3-.24),steel);
    wall.rotation.x=Math.PI/2;wall.position.z=-.2795;wall.name='minigun-classic-shroud-panel';cluster.add(wall);
  }
  const rearRim=new THREE.Mesh(new THREE.TorusGeometry(.039,.0025,4,12),edge);rearRim.position.z=-.267;cluster.add(rearRim);
  g._barrelCluster=cluster;g._spinRate=8;
  // Drive motor and delinker are offset cylinders, retaining the compact profile of the reference.
  cylinder(steel,.024,.114,.052,-.033,.071).name='minigun-classic-drive';
  cylinder(edge,.026,.009,.052,-.033,.010);cylinder(black,.0248,.011,.052,-.033,.131);
  cylinder(steel,.026,.064,-.049,-.023,.037).name='minigun-classic-feed';
  cylinder(edge,.028,.010,-.049,-.023,-.001);
  cylinder(black,.020,.008,-.049,-.023,-.009);
  box(steel,.031,.027,.043,-.045,-.040,.037);
  for(const z of [.015,.102]){
    box(edge,.078,.009,.010,.015,-.023,z);
    for(const s of [-1,1])oct(edge,.003,.003,.003,s*.034,.026,z,0,Math.PI/2);
  }
  box(steel,.114,.009,.019,0,.050,-.047).name='minigun-classic-mounting-bar';
  profile(steel,.012,[[-.052,.050],[-.052,.094],[-.044,.105],[.033,.105],[.044,.096],[.044,.050]],
    [[[-.040,.063],[-.040,.092],[-.034,.095],[.026,.095],[.032,.090],[.032,.063]]]).name='minigun-classic-carry-handle';
  box(steel,.084,.008,.017,0,.048,.047);
  box(black,.015,.010,.058,0,.101,-.005);
  // Raised rear control grip with a small trigger paddle, no invented rifle stock.
  profile(black,.024,[[.143,.023],[.152,.051],[.160,.051],[.158,.058],[.164,.061],[.162,.068],
    [.168,.071],[.166,.079],[.174,.102],[.188,.104],[.196,.093],[.178,.025]]).name='minigun-classic-rear-grip';
  box(steel,.045,.008,.050,.008,.024,.156);box(edge,.017,.004,.013,0,.105,.180);
  profile(edge,.005,[[.153,.050],[.162,.053],[.161,.063],[.156,.061]]);
  const wire=[[.030,.028,.115],[.044,.024,.161],[.048,.002,.197],[.049,-.025,.207],[.055,-.049,.193],[.059,-.054,.155],[.055,-.040,.128]];
  for(let i=1;i<wire.length;i++)beam(black,.0032,wire[i-1],wire[i]).name='minigun-classic-power-cable';
  gpPart(g,'main',()=>{
    box(steel,.032,.010,.047,-.049,-.002,.027);box(edge,.011,.005,.010,-.062,.005,.010);
  },{x:-.049,y:-.002,z:.050}).name='minigun-classic-feed-cover';
  // One authored assembly per cartridge lets the existing ammo synchronizer shorten the belt as ammunition is spent.
  const path=new THREE.CatmullRomCurve3([new THREE.Vector3(-.049,-.047,.040),new THREE.Vector3(-.056,-.102,.041),
    new THREE.Vector3(-.091,-.132,.043),new THREE.Vector3(-.175,-.112,.044)]);
  for(let i=0;i<14;i++){
    const p=path.getPointAt(i/13),previous=i?path.getPointAt((i-1)/13):p.clone().add(new THREE.Vector3(0,.011,0));
    gpPart(g,'ammo',()=>{
      cylinder(brass,.0044,.026,p.x,p.y,p.z,g,false,8).name='minigun-classic-belt-case';
      const tip=new THREE.Mesh(new THREE.ConeGeometry(.0043,.010,8),copper);tip.rotation.x=-Math.PI/2;tip.position.set(p.x,p.y,p.z-.018);g.add(tip);
      cylinder(steel,.0054,.005,p.x,p.y,p.z+.004,g,false,8);
      beam(steel,.0017,[p.x,p.y,p.z+.004],[previous.x,previous.y,previous.z+.004]).name='minigun-classic-belt-link';
    });
  }
  g._parts.ammo.name='minigun-classic-ammo-belt';
  g._anchorOverride={breech:{x:-.049,y:-.002,z:.027},mag:{x:-.049,y:-.065,z:.040}};
  g.userData.hands={rear:[.004,.060,.166],front:[.030,.102,-.005]};
  g.userData.hipOffset=[.09,.04,.06];   // nearer and further right than most, so the whole rotary shows past the left arm
  g._equipmentHands=true;
  g._sightLine={space:g,rear:new THREE.Vector3(0,.124,.182),front:new THREE.Vector3(0,.124,-.300)};
  // There are no iron sights: the aimed stance braces the rotary beside the reticle instead of behind both fists.
  g._adsSightPose={position:new THREE.Vector3(.070,-.200,-.420),rotation:new THREE.Euler(0,.12,0)};
  return finish(.004,-.360,.008);
}
function buildMinigunDefault() { return buildMinigunClassic(); }
function buildGAU19Default() { return lpRotary({ barrels: 3, spread: 0.030, thick: 0.0140, length: 0.250, body: 0x5c6644, accent: 0xff5a3a, rate: 10 }); }

function buildAMRDefault() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M), tan = lpSteel(0x8a7454, 0.50, 0.30);
  plate(M.dark, 0.044, [[-0.130, -0.020], [-0.130, 0.030], [-0.110, 0.044], [0.110, 0.044], [0.128, 0.026], [0.120, -0.022], [-0.110, -0.026]]);
  plate(tan, 0.047, [[-0.250, -0.012], [-0.250, 0.024], [-0.234, 0.034], [-0.130, 0.034], [-0.130, -0.018]]);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(M.black, 0.0016, 0.012, 0.024, s * 0.0254, 0.008, -0.226 + i * 0.034);
  rod(M.steel, 0.0130, -0.530, -0.250, 0.008); for (const z of [-0.350, -0.440]) rod(M.mid, 0.0156, z - 0.008, z + 0.008, 0.008);
  rod(M.pale, 0.0250, -0.590, -0.525, 0.008); for (const z of [-0.574, -0.545]) for (const s of [-1, 1]) box(M.black, 0.002, 0.026, 0.012, s * 0.0238, 0.008, z); rod(M.black, 0.0100, -0.5915, -0.5895, 0.008);
  for (const s of [-1, 1]) { box(M.steel, 0.008, 0.100, 0.008, s * 0.032, -0.060, -0.232, 0, 0, s * 0.34); box(M.pale, 0.018, 0.008, 0.026, s * 0.049, -0.108, -0.232); }
  gpPart(g, 'magazine', () => { plate(M.steel, 0.032, [[-0.090, -0.024], [-0.028, -0.024], [-0.032, -0.098], [-0.094, -0.102]]); plate(M.pale, 0.036, [[-0.098, -0.098], [-0.028, -0.094], [-0.028, -0.108], [-0.098, -0.112]]); }, { x: 0, y: -0.024, z: -0.060 });
  gpPart(g, 'main', () => { oct(M.mid, 0.0054, 0.0054, 0.024, 0.036, 0.024, 0.020, 0, Math.PI / 2); oct(M.pale, 0.0096, 0.0096, 0.012, 0.052, 0.022, 0.020, 0, Math.PI / 2); }).userData.chargingHandle = true;
  g._anchorOverride = { mag: { x: 0, y: -0.06, z: -0.060 }, breech: { x: 0.026, y: 0.028, z: 0.020 } };
  grip(-0.032, 0.022);
  plate(tan, 0.038, [[0.126, -0.020], [0.126, 0.030], [0.256, 0.030], [0.264, -0.060], [0.232, -0.062], [0.176, -0.026]]); plate(M.black, 0.046, [[0.254, 0.036], [0.272, 0.034], [0.282, -0.064], [0.262, -0.066]]);
  for (const z of [-0.050, 0.040]) box(M.black, 0.022, 0.024, 0.016, 0, 0.054, z);
  rod(M.black, 0.0150, -0.100, 0.080, 0.080); rod(M.dark, 0.0230, -0.140, -0.096, 0.080); rod(M.pale, 0.0240, -0.146, -0.136, 0.080); rod(M.dark, 0.0200, 0.076, 0.106, 0.080);
  { gpMesh(g, new THREE.CircleGeometry(0.020, 8, Math.PI / 8), new THREE.MeshBasicMaterial({ color: 0x4fd0ff }), 0, 0.080, -0.1468, 0, Math.PI); }
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.080, 0.110), front: new THREE.Vector3(0, 0.080, -0.146) };
  bits.screws(0.0236, [[-0.010, -0.112], [-0.010, 0.106], [0.030, 0.108]], 0.0042); bits.grain(-0.032, 0.022, 0.0352);
  return finish(0.008, -0.606, 0.034);
}
// ⚡ RAILGUN, the default model: a low-poly bullpup railgun, our own take on it. A navy hull with ivory trim over a black
// thumb-hole stock with three upright capacitors in its window and an open shoulder pad, the charge block in the side, then
// the accelerator: gold coils through six hourglass collars, a vented wedge under them, a two-pronged muzzle, and a ring
// sight on top. The charge bar on the stock fills while you hold fire and the collars light from the back; a shot flashes
// them; a reload slides the charge block out and lights them again. No lettering and no maker's marks.
// (The railgun's skins were drawn on an older shape, buildRailgun, and stay on it.)
// Laid out on a side-on grid with the muzzle to the RIGHT: z = 0.030 - (px - 620) * k, y = -0.036 - (py - 415) * k.
function buildRailgunDefault() {
  const { g, M, plate, box, rod, finish, bits, k, Z, Y, at, bar, tube, shaped } = photoKit({ scale: 0.000483, z: [0.030, 620], y: [-0.036, 415] });
  const hull = lpSteel(0x4560a0, .34, .52), trim = lpSteel(0x6a85c4, .34, .54), ivory = lpSteel(0xe8e2d0, .42, .30), iron = lpSteel(0x23252c, .46, .55);
  const gold = lpSteel(0xe3ad38, .28, .86), bronze = lpSteel(0x94681c, .42, .76);
  const flat = c => new THREE.MeshBasicMaterial({ color: c });
  const sides = fn => { for (const s of [-1, 1]) fn(s); };
  // ── the shoulder pad: a cushion held off the stock on two arms, open in the middle
  plate(M.black, 0.052, at([[62, 216], [76, 204], [96, 204], [96, 470], [76, 470], [62, 456]]));
  plate(iron, 0.030, at([[94, 216], [150, 214], [150, 252], [94, 244]])); plate(iron, 0.030, at([[94, 432], [150, 416], [150, 464], [94, 460]]));
  bar(gold, 0.012, 94, 150, 330, 344);
  for (let i = 0; i < 7; i++) bar(iron, 0.0545, 64, 74, 232 + i * 32, 240 + i * 32);
  // ── the black stock: a window with three upright capacitors in it, the thumb hole, the trigger guard
  shaped(M.black, 0.040, [[146, 312], [562, 312], [602, 376], [692, 376], [692, 436], [680, 448], [562, 448], [546, 472], [456, 576], [436, 580], [384, 544], [318, 518], [264, 466], [146, 466]],
    [[[168, 326], [356, 326], [356, 414], [168, 414]], [[390, 420], [408, 397], [452, 397], [479, 426], [474, 444], [442, 479], [408, 481], [390, 462]], [[597, 395], [648, 395], [654, 405], [649, 435], [601, 435], [596, 424]]]);
  for (const px of [199, 262, 325]) {
    const can = (mat, r, py0, py1) => { const m = gpCyl(g, mat, r, r, (py1 - py0) * k, 10, 0, Y((py0 + py1) / 2), Z(px), 0); return m; };
    can(trim, 0.0122, 332, 408); can(gold, 0.0128, 340, 348); can(gold, 0.0128, 392, 400); can(flat(0x45d6ff), 0.0125, 366, 374); can(iron, 0.0070, 326, 333); can(iron, 0.0070, 408, 414);
  }
  plate(M.mid, 0.006, at([[608, 396], [621, 396], [618, 416], [627, 428], [620, 433], [609, 418]]));                 // the trigger
  sides(s => {
    plate(iron, 0.0016, at([[482, 436], [540, 442], [450, 560], [416, 540], [470, 486]]), s * 0.0212);               // the grip panel
    for (let i = 0; i < 6; i++) plate(gold, 0.0006, at([[497 - i * 12, 452 + i * 16], [532 - i * 12, 457 + i * 16], [530 - i * 12, 459 + i * 16], [495 - i * 12, 454 + i * 16]]), s * 0.0222);
    plate(iron, 0.0016, at([[150, 430], [250, 430], [262, 452], [150, 452]]), s * 0.0212);
    for (const [px, py] of [[433, 352], [545, 330], [575, 428], [270, 436]]) bits.disc(ivory, 0.0032, 0.0012, s * 0.0206, Y(py), Z(px));
  });
  // ── the navy hull: the long stock with its ivory cheek rest, the spine over the coils, the rail that runs under them
  plate(hull, 0.048, at([[146, 214], [470, 214], [502, 190], [606, 166], [626, 166], [626, 300], [600, 312], [560, 316], [146, 316]]));
  plate(ivory, 0.050, at([[178, 214], [192, 197], [436, 197], [466, 214]])); for (let px = 214; px <= 414; px += 40) bar(iron, 0.0525, px, px + 10, 199, 206);
  bar(hull, 0.048, 622, 1000, 166, 224);
  plate(hull, 0.044, at([[984, 166], [1150, 166], [1600, 178], [1606, 190], [1160, 196], [1140, 204], [1120, 232], [1000, 232], [984, 224]]));
  plate(hull, 0.046, at([[560, 310], [626, 299], [990, 299], [1050, 317], [1142, 340], [1604, 344], [1596, 372], [1140, 372], [1040, 353], [920, 379], [602, 379], [562, 358]]));
  plate(trim, 0.0475, at([[636, 362], [900, 362], [926, 352], [1000, 340], [996, 349], [918, 372], [636, 372]]));
  sides(s => {
    plate(ivory, 0.0010, at([[160, 288], [520, 288], [590, 326], [930, 326], [950, 318], [988, 318], [960, 336], [584, 338], [514, 300], [160, 300]]), s * 0.0258);   // the one ivory stripe, nose to tail
    for (const [px, py] of [[172, 230], [655, 184], [940, 184], [978, 314]]) bits.disc(iron, 0.0036, 0.0012, s * 0.0254, Y(py), Z(px));
    for (const px of [690, 724, 758]) plate(iron, 0.0010, at([[px, 176], [px + 22, 176], [px + 12, 212], [px - 10, 212]]), s * 0.0257);
  });
  // ── the charge bar along the stock, filling toward the muzzle
  const lit = [0x1f74ff, 0x2790ff, 0x30acff, 0x40c8ff, 0x62e0ff, 0x9cf2ff, 0xffb21c, 0xff4a2a].map(c => new THREE.Color(c));
  const dim = lit.map(c => c.clone().multiplyScalar(0.18)), gauge = lit.map((c, i) => flat(dim[i].getHex()));
  sides(s => { plate(M.black, 0.0014, at([[206, 232], [214, 224], [466, 224], [456, 266], [206, 266]]), s * 0.0258); gauge.forEach((m, i) => plate(m, 0.0016, at([[216 + i * 29.5, 232], [239 + i * 29.5, 232], [235 + i * 29.5, 258], [212 + i * 29.5, 258]]), s * 0.0266)); });
  plate(gold, 0.054, at([[566, 192], [592, 176], [620, 302], [598, 314]])); sides(s => { for (const [px, py] of [[584, 200], [604, 292]]) bits.disc(iron, 0.0030, 0.0012, s * 0.0272, Y(py), Z(px)); });
  // ── the breech: dark ribbed bays either side of the charge block, which shows your three charges
  bar(M.black, 0.034, 624, 1000, 220, 302);
  for (let px = 634; px <= 674; px += 13) bar(iron, 0.042, px, px + 7, 232, 292);
  for (let px = 898; px <= 976; px += 13) bar(iron, 0.042, px, px + 7, 232, 292);
  const cells = [];
  gpPart(g, 'chamber', () => {
    plate(ivory, 0.054, at([[686, 234], [708, 222], [866, 222], [888, 234], [888, 290], [866, 302], [708, 302], [686, 290]]));
    sides(s => {
      plate(M.black, 0.0012, at([[704, 262], [726, 240], [848, 240], [870, 262], [848, 286], [726, 286]]), s * 0.0288);
      for (const px of [697, 877]) bits.disc(gold, 0.0036, 0.0014, s * 0.0286, Y(262), Z(px));
    });
    for (let i = 0; i < 3; i++) { const cell = new THREE.Group(); sides(s => { const px = 748 + i * 39, m = new THREE.Mesh(new THREE.BoxGeometry(0.0014, 36 * k, 22 * k), flat(0x45d6ff)); m.position.set(s * 0.0298, Y(263), Z(px)); const core = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 22 * k, 8 * k), flat(0xe0f8ff)); core.position.copy(m.position); cell.add(m, core); }); g.add(cell); cells.push(cell); }
  });
  // ── the accelerator: dark rails, two gold coils, six hourglass collars with gaps to see through
  bar(iron, 0.022, 996, 1610, 286, 300); plate(iron, 0.030, at([[1028, 299], [1150, 299], [1150, 340], [1092, 336]])); bar(iron, 0.020, 1150, 1604, 192, 204);
  for (const [py, r] of [[219, 0.0090], [316, 0.0104]]) { tube(bronze, r, 1146, 1620, py); for (let px = 1150; px <= 1608; px += 11) tube(gold, r + 0.0012, px, px + 6, py); }
  tube(flat(0x2aa8e0), 0.0026, 1146, 1624, 266);                                                     // the thin core you see between them
  const glows = [];
  for (let n = 0; n < 6; n++) {
    const x0 = 1166 + n * 76, f = (n + 0.5) / 6, hot = new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    bar(hull, 0.052, x0, x0 + 44, 190, 208); bar(hull, 0.052, x0, x0 + 44, 330, 348);
    sides(s => {
      plate(trim, 0.0064, at([[x0 + 6, 206], [x0 + 38, 206], [x0 + 28, 250], [x0 + 28, 282], [x0 + 38, 332], [x0 + 6, 332], [x0 + 16, 282], [x0 + 16, 250]]), s * 0.0232);
      bits.disc(gold, 0.0038, 0.0014, s * 0.0262, Y(266), Z(x0 + 22));
      for (const py of [199, 339]) bits.disc(ivory, 0.0030, 0.0012, s * 0.0262, Y(py), Z(x0 + 22));
    });
    bar(ivory, 0.030, x0 + 8, x0 + 36, 183, 191);
    const lamp = (geo, x, py, tip = false) => { const m = new THREE.Mesh(geo, hot); if (tip) m.rotation.x = Math.PI / 2; m.position.set(x, Y(py), Z(x0 + 22)); m.visible = false; m.userData.noWorld = true; g.add(m); glows.push({ m, hot, f }); };
    for (const [py, r] of [[219, 0.0160], [316, 0.0176]]) lamp(new THREE.CylinderGeometry(r, r, 56 * k, 8, 1, true), 0, py, true);
    lamp(new THREE.BoxGeometry(0.014, 0.0014, 26 * k), 0, 181.5); for (const s of [-1, 1]) lamp(new THREE.BoxGeometry(0.0012, 0.0070, 40 * k), s * 0.0268, 199);
  }
  // ── under it, a vented wedge for the other hand
  plate(M.black, 0.042, at([[1140, 372], [1500, 372], [1456, 420], [1186, 420], [1140, 398]])); plate(iron, 0.044, at([[1500, 372], [1560, 372], [1520, 396], [1486, 390]]));
  sides(s => { for (let i = 0; i < 6; i++) plate(gold, 0.0008, at([[1196 + i * 44, 384], [1210 + i * 44, 384], [1196 + i * 44, 408], [1182 + i * 44, 408]]), s * 0.0228); });
  // ── the muzzle: an open frame and two long prongs with lit tips
  bar(iron, 0.052, 1630, 1654, 176, 210); bar(iron, 0.052, 1630, 1654, 322, 372); sides(s => bar(iron, 0.010, 1630, 1654, 208, 324, s * 0.021));
  plate(hull, 0.030, at([[1600, 178], [1652, 182], [1736, 198], [1736, 212], [1652, 212], [1600, 206]]));
  plate(hull, 0.030, at([[1596, 330], [1652, 320], [1736, 322], [1736, 336], [1652, 368], [1596, 372]]));
  for (const [a, b] of [[199, 211], [323, 335]]) { bar(ivory, 0.032, 1712, 1738, a, b); bar(flat(0x62e0ff), 0.012, 1737, 1741, a + 2, b - 2); }
  // ── on top: a low spine fin, and the ring sight you aim through
  plate(ivory, 0.010, at([[500, 190], [560, 160], [640, 160], [640, 168], [606, 168]]));
  plate(iron, 0.028, at([[664, 166], [700, 138], [836, 138], [868, 166]])); bar(gold, 0.030, 720, 816, 150, 156);
  const SY = Y(80), z0 = Z(806), z1 = Z(734), ringAt = (r, t, z, mat) => { gpMesh(g, new THREE.TorusGeometry(r, t, 6, 20), mat, 0, SY, z).castShadow = true; };
  ringAt(0.0168, 0.0030, z1, iron); ringAt(0.0150, 0.0024, z0, iron); ringAt(0.0170, 0.0009, z1 + 0.0026, gold);
  sides(s => { box(iron, 0.0040, 0.0040, z1 - z0, s * 0.0158, SY - 0.0040, (z0 + z1) / 2); for (const [px, r] of [[734, 0.0168], [806, 0.0150]]) box(iron, 0.0046, SY - r * 0.80 - Y(140), 0.0070, s * r * 0.60, (SY - r * 0.80 + Y(140)) / 2, Z(px)); });
  { gpMesh(g, new THREE.OctahedronGeometry(0.0012, 0), flat(0x39e0ff), 0, SY, z0 + 0.002); }
  box(iron, 0.0007, 0.0120, 0.0007, 0, SY - 0.0074, z0 + 0.002);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, SY, z1), front: new THREE.Vector3(0, SY, z0) };
  { gpHandRing(g, -0.036, Z(622)); }   // hidden: the hand is placed by it
  g._anchorOverride = { mag: { x: 0, y: Y(262), z: Z(786) }, breech: { x: -0.029, y: Y(262), z: Z(786) } };
  finish(Y(266), Z(1750), 0.036);
  g.position.y = -0.126;                                                                        // a tall gun with a sight on top: it rides lower
  g.userData.hands = { front: [-0.004, -0.050, -0.238] };                                       // the other hand goes under the wedge
  // ── what moves: the charge bar, the collars, the charge block
  const box0 = g._parts.chamber.position.clone();
  let shotAt = -9;
  const rest = () => { gauge.forEach((m, i) => m.color.copy(i < 2 ? lit[i] : dim[i])); for (const q of glows) { q.hot.opacity = 0; q.m.visible = false; } g._parts.chamber.position.copy(box0); };
  g._shotPose = () => { shotAt = performance.now() / 1000; return g._flash; };
  g._calm = () => { shotAt = -9; rest(); for (const c of cells) c.visible = true; };
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    const t = _gunReload(g), reload = t >= 0 && t < 1, held = weaponModels[currentWeaponIdx] === g;
    const charge = held && !reload && crossbowCharging ? THREE.MathUtils.clamp((Date.now() - crossbowChargeStart) / (currentWeapon.chargeDamage?.maxChargeMs || 1500), 0, 1) : 0;
    const since = performance.now() / 1000 - shotAt, flash = since >= 0 && since < 0.45 ? 1 - since / 0.45 : 0;
    const refill = reload ? THREE.MathUtils.clamp((t - 0.30) / 0.62, 0, 1) : 0;
    gauge.forEach((m, i) => { const f = (i + 0.5) / gauge.length; m.color.copy((reload ? refill > f : charge > 0 ? charge >= f : i < 2) ? lit[i] : dim[i]); });
    for (const q of glows) {
      let a = charge > q.f ? 0.22 + 0.30 * charge + 0.10 * Math.sin(now * 34 - q.f * 26) : 0;
      a = Math.max(a, flash * 0.85);
      if (reload) a = Math.max(a, 0.50 * Math.max(0, 1 - Math.abs(refill - q.f) * 4));
      q.hot.opacity = a; q.m.visible = a > 0.01;
      q.hot.color.setHex(flash > 0.5 ? 0xd8f4ff : 0x59c4ff);
    }
    const out = reload ? Math.min(_eqSm((t - 0.12) / 0.14), _eqSm((0.92 - t) / 0.12)) : 0;
    g._parts.chamber.position.set(box0.x - out * 0.034, box0.y - out * 0.006, box0.z);
    const left = reload ? (t < 0.30 ? 0 : Math.ceil(refill * 3)) : held ? (weaponAmmo[currentWeaponIdx]?.ammo ?? 3) : 3;
    cells.forEach((c, i) => { c.visible = i < left; });
  };
  rest();
  return g;
}
// 🔥 FLAMETHROWER, the default model: a low-poly wand off Andy's two pictures. A ribbed black rear handle with its squeeze
// lever, the valve and its fittings, a long thin black tube, the olive pistol frame with its own grip and trigger, and
// the fat round nozzle with its vented cone. The hose runs back to the tank pack, which is worn on the body
// (buildFlameTankPack), so you only see the tanks on other players, or on yourself in third person and the free camera.
// Positions are read off the picture (nozzle to the right): z = 0.060 - (px - 450) * k, y = 0.004 - (py - 757) * k.
function buildFlamethrowerDefault() {
  const { g, M, plate, box, oct, rod, finish, bits, k, Z, Y, at, bar, tube: tubeAt } = photoKit({ scale: 0.00055, z: [0.060, 450], y: [0.004, 757] });
  const olive = lpSteel(0x77744c, .54, .34), shade = lpSteel(0x55533a, .58, .34), chip = lpSteel(0xb9bbb2, .40, .60);
  const brass = lpSteel(0xc49a48, .30, .80), nozzle = lpSteel(0x6f655b, .46, .56), pipe = lpSteel(0x26262a, .38, .62);
  const rubber = gpMatte(0x1d1714, .72, .03), orange = new THREE.MeshBasicMaterial({ color: 0xff8a1c });
  const tube = (mat, r, px0, px1, py = 757) => tubeAt(mat, r, px0, px1, py);
  // ── the back end: the hose coupling, its sleeve, and the valve body with its nuts
  tube(shade, 0.0118, 332, 386); tube(olive, 0.0140, 344, 354); tube(olive, 0.0140, 362, 372);
  for (const py of [731, 783]) for (const px of [349, 367]) bar(shade, 0.008, px - 5, px + 5, py - 5, py + 5);
  tube(chip, 0.0112, 386, 432);
  bar(olive, 0.027, 422, 498, 736, 784); tube(chip, 0.0158, 441, 458); oct(chip, 0.0170, 0.0170, 22 * k, 0, Y(757), Z(468)); tube(shade, 0.0100, 479, 530);
  oct(olive, 0.0134, 0.0134, 13 * k, 0, Y(757), Z(537)); oct(chip, 0.0120, 0.0120, 12 * k, 0, Y(757), Z(551));
  oct(brass, 0.0066, 0.0066, 0.030, 0, Y(757), Z(466), 0, Math.PI / 2);
  // the rear handle: ribbed black, with the squeeze lever down its front
  bar(olive, 0.029, 424, 497, 780, 806);
  plate(rubber, 0.028, at([[427, 804], [481, 806], [459, 934], [403, 930]]));
  for (const x of [-0.0160, 0.0160]) for (let i = 0; i < 4; i++) plate(M.black, 0.0012, at([[436 + i * 11, 814], [440 + i * 11, 814], [416 + i * 11, 924], [412 + i * 11, 924]]), x);
  plate(shade, 0.030, at([[400, 929], [462, 933], [460, 943], [402, 940]]));
  plate(shade, 0.009, at([[484, 806], [495, 806], [480, 940], [470, 940]]));
  for (let i = 0; i < 4; i++) bar(shade, 0.009, 489 - i * 3.4, 497 - i * 3.4, 822 + i * 22, 836 + i * 22);
  // ── the long thin tube
  tube(pipe, 0.0074, 555, 800); tube(chip, 0.0090, 555, 564); tube(shade, 0.0092, 788, 800);
  // ── the front frame: the pipe along its top, the pistol grip with its chequered panel, the trigger and guard
  tube(olive, 0.0108, 797, 1000, 755);
  plate(olive, 0.026, at([[800, 766], [998, 766], [998, 798], [896, 800], [882, 862], [853, 942], [796, 940], [791, 928], [822, 862], [830, 812], [801, 784]]));
  for (const x of [-0.0148, 0.0148]) {
    plate(rubber, 0.0014, at([[842, 820], [878, 820], [866, 862], [843, 926], [806, 924], [831, 862]]), x);
    for (let i = 0; i < 5; i++) plate(M.black, 0.0008, at([[836 - i * 5, 836 + i * 18], [872 - i * 6, 836 + i * 18], [871 - i * 6, 840 + i * 18], [835 - i * 5, 840 + i * 18]]), x * 1.09);
    plate(chip, 0.0006, at([[812, 774], [834, 771], [828, 780]]), x * 0.93); plate(chip, 0.0006, at([[862, 772], [874, 770], [884, 786], [878, 790]]), x * 0.93);
    plate(chip, 0.0006, at([[940, 776], [962, 774], [952, 784]]), x * 0.93);
  }
  plate(olive, 0.008, at([[878, 850], [938, 847], [947, 838], [947, 798], [956, 798], [956, 842], [942, 856], [877, 859]]));
  plate(M.black, 0.006, at([[903, 800], [915, 800], [911, 822], [920, 836], [911, 839], [901, 824]]));
  bits.disc(lpSteel(0xb2362c, .45, .4), 0.0040, 0.0040, 0.0146, Y(802), Z(976));
  for (const [px, py] of [[810, 786], [815, 926], [985, 786], [872, 790]]) for (const x of [-0.0150, 0.0150]) bits.disc(shade, 0.0030, 0.0016, x, Y(py), Z(px));
  // ── the nozzle: a fat drum with a collar, and the cone with its ring of vents
  tube(shade, 0.0165, 984, 1000);
  tube(nozzle, 0.0268, 999, 1028); tube(nozzle, 0.0250, 1028, 1106); tube(shade, 0.0262, 1100, 1108);
  oct(nozzle, 0.0240, 0.0172, 94 * k, 0, Y(757), Z(1155));
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = 0.0213; box(M.black, 0.0050, 0.0016, 0.0050, Math.cos(a) * r, Y(757) + Math.sin(a) * r, Z(1124), 0, 0, a - Math.PI / 2); }
  tube(M.black, 0.0118, 1201, 1204);
  tube(brass, 0.0036, 1106, 1196, 810); bar(brass, 0.006, 1098, 1110, 790, 813);                  // the pilot light, under the nozzle
  { const pilot = new THREE.Mesh(new THREE.OctahedronGeometry(0.0064, 0), orange); pilot.position.set(0, Y(810), Z(1212)); pilot.scale.z = 1.8; g.add(pilot); }
  // ── the hose, running back out of view to the pack (first person only: a body draws its own, to the tanks)
  {
    const path = new THREE.CatmullRomCurve3([[0, Y(757), Z(336)], [0.001, -0.003, 0.160], [0.022, -0.045, 0.186], [0.052, -0.130, 0.165], [0.074, -0.260, 0.120]].map(v => new THREE.Vector3(...v)));
    const hose = new THREE.Mesh(new THREE.TubeGeometry(path, 24, 0.0106, 7, false), rubber); hose.userData.noWorld = true; g.add(hose);
  }
  { gpHandRing(g, -0.029, 0.002); }   // hidden: the hand is placed by it
  g._anchorOverride = { mag: { x: 0, y: Y(757), z: Z(360) } };
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.052, 0.050), front: new THREE.Vector3(0, 0.052, -0.300) };
  finish(Y(757), Z(1210), 0.004);
  g.userData.hands = { front: [-0.004, -0.052, -0.150], foregrip: true };                                      // the other hand takes the front grip
  g.userData.hoseEnd = [0, Y(757), Z(334)];                                                     // where a body's hose from the tanks joins on
  return g;
}
// 🧊 FREEZE GUN, the default model: Andy's machine-pistol drawing turned into a cold one. The boxy upper with its top rail, the squared rear housing and the
// stubby vertical grip are his; everything else is ours: ice-white and slate instead of grey and tan, a coolant window in the side, a cryo nozzle (a frosted
// tube round a glowing core, six ice spikes) where the suppressor was, a coolant cell for the grip magazine, ribbed grips, and an open frame stock.
// Read off the drawing (muzzle to the right): z = 0.020 - (px - 720) * 0.00028, y = 0.050 - (py - 60) * 0.00028.
function buildFreezeGunDefault() {
  const { g, M, plate, box, oct, rod, finish } = lpKit(), bits = lpBits(g, M), light = lpLight(g, 0x8fe8ff);
  const shell = lpSteel(0xe2eaee, 0.34, 0.36), slate = lpSteel(0x6f8698, 0.36, 0.50), navy = lpSteel(0x384d5f, 0.38, 0.56), cyan = gpMatte(0x84d6ee, 0.52, 0.04), rib = gpMatte(0x4a97b6, 0.66, 0.03);
  const ice = new THREE.MeshStandardMaterial({ color: 0xbfeeff, roughness: 0.10, metalness: 0.2, transparent: true, opacity: 0.55, flatShading: true });
  const k = 0.00028, Z = px => 0.020 - (px - 720) * k, Y = py => 0.050 - (py - 60) * k, AXIS = Y(160);
  const sh = (mat, width, pts, x = 0) => plate(mat, width, pts.map(([px, py]) => [Z(px), Y(py)]), x);
  const holed = (mat, width, outer, hole) => {                                                   // a plate with a window cut through it
    const shape = new THREE.Shape(); outer.forEach(([px, py], i) => (i ? shape.lineTo(Z(px), Y(py)) : shape.moveTo(Z(px), Y(py)))); shape.closePath();
    const h = new THREE.Path(); hole.forEach(([px, py], i) => (i ? h.lineTo(Z(px), Y(py)) : h.moveTo(Z(px), Y(py)))); h.closePath(); shape.holes.push(h);
    const bevel = Math.min(0.0016, width * 0.2), geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 6 });
    geo.rotateY(-Math.PI / 2); geo.translate(width / 2, 0, 0); smoothManufacturedBevels(geo);
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m;
  };
  // ── the upper: a boxy shell with a chamfered nose, the rail along its top, a darker side panel, the coolant window and its pins
  sh(shell, 0.040, [[440, 70], [525, 70], [548, 82], [1130, 78], [1180, 58], [1206, 100], [1206, 265], [445, 265]]);
  sh(slate, 0.0424, [[548, 90], [1130, 88], [1130, 188], [650, 188]]);
  for (let px = 575; px <= 1115; px += 28) box(slate, 0.0160, 0.0042, 0.0092, 0, Y(56), Z(px));
  box(slate, 0.0160, 0.0044, Z(560) - Z(1125), 0, Y(70), (Z(560) + Z(1125)) / 2);
  for (const s of [-1, 1]) {
    sh(navy, 0.0436, [[652, 116], [780, 116], [787, 126], [787, 164], [780, 172], [652, 172], [646, 164], [646, 126]], s * 0.0001);
    for (let i = 0; i < 3; i++) light.box(0.0440, 0.0042, 0.0300 - i * 0.0070, 0, Y(131 + i * 15), Z(670 + (0.0300 - i * 0.0070) / k / 2));
    for (const px of [845, 975, 1180]) bits.disc(M.dark, 0.0034, 0.0012, s * 0.0206, Y(218), Z(px));
  }
  // ── the rear: the squared housing, the lower block with its ribbed catch, the pair of buffer rods under the shell, and the stock's hinge
  sh(slate, 0.036, [[212, 100], [395, 100], [440, 110], [440, 205], [212, 205]]);
  sh(navy, 0.038, [[200, 196], [395, 196], [395, 268], [200, 268]]);
  for (const s of [-1, 1]) {
    box(M.black, 0.0030, 0.0150, 0.0230, s * 0.0191, Y(232), Z(295));
    for (let i = 0; i < 5; i++) box(rib, 0.0034, 0.0130, 0.0020, s * 0.0194, Y(232), Z(272 + i * 12));
    rod(navy, 0.0052, Z(810), Z(395), Y(229), s * 0.0212);
  }
  rod(shell, 0.0132, Z(200), Z(170), Y(232)); rod(M.mid, 0.0118, Z(172), Z(150), Y(232));
  // ── the open-frame stock: the drawing's slab turned into a loop, with a glowing rib in it
  holed(cyan, 0.026, [[58, 142], [168, 155], [182, 190], [200, 192], [200, 268], [158, 268], [112, 400], [84, 520], [52, 548], [16, 522], [40, 390]], [[86, 202], [150, 216], [124, 304], [78, 440], [52, 420], [68, 290]]);
  for (let i = 0; i < 5; i++) box(rib, 0.0270, 0.0050, 0.0070, 0, Y(405 + i * 26), Z(66 - i * 9), 0, 0, 0.18);
  light.box(0.0292, 0.0030, 0.0420, 0, Y(168), Z(112), 0, 0, -0.07);
  // ── the pistol grip, ribbed, and the trigger and its guard
  sh(slate, 0.0300, [[655, 265], [800, 265], [800, 420], [795, 550], [595, 548], [600, 420], [640, 330]]);
  for (const s of [-1, 1]) {
    sh(rib, 0.0010, [[676, 296], [764, 296], [764, 520], [676, 520]], s * 0.0156);
    for (let i = 0; i < 9; i++) box(navy, 0.0014, 0.0034, 0.0240, s * 0.0166, Y(318 + i * 22), Z(720));
    bits.screw(s * 0.0158, Y(285), Z(738), 0.0034);
  }
  sh(navy, 0.0100, [[788, 312], [788, 332], [850, 364], [920, 374], [948, 352], [952, 256], [932, 256], [930, 334], [912, 352], [846, 346]]);   // rises into the shell at both ends
  box(navy, 0.0150, 0.0100, 0.0200, 0, Y(274), Z(850));                                                      // the trigger housing under the shell
  sh(M.mid, 0.0070, [[834, 262], [858, 262], [866, 352], [850, 350]]);
  // ── the vertical fore grip: a clamp on the rail, an ice-blue body with ribbed sides and an inset panel
  sh(navy, 0.0300, [[1020, 256], [1170, 256], [1170, 290], [1020, 290]]);
  sh(cyan, 0.0260, [[1030, 290], [1160, 290], [1168, 312], [1165, 545], [1150, 568], [1040, 568], [1025, 545], [1022, 312]]);
  for (const s of [-1, 1]) {
    sh(rib, 0.0010, [[1056, 350], [1134, 350], [1142, 384], [1142, 500], [1056, 524]], s * 0.0150);
    for (let py = 380; py <= 530; py += 22) { box(navy, 0.0272, 0.0034, 0.0066, 0, Y(py), Z(1034)); box(navy, 0.0272, 0.0034, 0.0066, 0, Y(py), Z(1156)); }
    bits.screw(s * 0.0146, Y(306), Z(1078), 0.0034); bits.screw(s * 0.0146, Y(306), Z(1112), 0.0034);
  }
  // ── the coolant cell: the grip's magazine, a frosted block with its glowing core
  gpPart(g, 'magazine', () => {
    box(ice, 0.0300, 0.0400, 0.0540, 0, -0.1060, Z(697)); box(M.mid, 0.0320, 0.0060, 0.0580, 0, -0.1280, Z(697)); box(M.mid, 0.0320, 0.0050, 0.0580, 0, -0.0870, Z(697));
    light.box(0.0310, 0.0300, 0.0070, 0, -0.1060, Z(697));
  }, { x: 0, y: -0.0870, z: Z(697) });
  // ── the cryo nozzle where the suppressor was: a frosted tube round a glowing core, banded, with a toothed end and six spikes
  rod(navy, 0.0090, Z(1262), Z(1206), AXIS);
  rod(ice, 0.0180, Z(1468), Z(1262), AXIS); oct(light.core, 0.0095, 0.0095, Z(1262) - Z(1466), 0, AXIS, (Z(1262) + Z(1466)) / 2); oct(light.bloom, 0.0112, 0.0112, Z(1262) - Z(1466) + 0.002, 0, AXIS, (Z(1262) + Z(1466)) / 2).castShadow = false;
  for (const px of [1262, 1368, 1446]) rod(M.mid, 0.0202, Z(px + 10), Z(px - 10), AXIS);
  rod(M.mid, 0.0214, Z(1500), Z(1468), AXIS);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; box(M.dark, 0.0050, 0.0050, 0.0030, Math.cos(a) * 0.0214, AXIS + Math.sin(a) * 0.0214, Z(1504), 0, 0, a); }
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; oct(ice, 0.0001, 0.0072, 0.050, Math.cos(a) * 0.0220, AXIS + Math.sin(a) * 0.0220, Z(1500) - 0.0285, -Math.PI / 2); }
  // ── sights on the rail: a pair of posts behind, a single post in front
  for (const s of [-1, 1]) box(M.dark, 0.0034, 0.0100, 0.0070, s * 0.0046, 0.0560, Z(535));
  box(M.dark, 0.0030, 0.0110, 0.0070, 0, 0.0555, Z(1170));
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.0585, Z(535)), front: new THREE.Vector3(0, 0.0585, Z(1170)) };
  return finish(AXIS, Z(1500) - 0.0640, 0.010);
}
// 🎯 MORTAR RIFLE, the default model: off Andy's photo of a shoulder tube. One long matte-black pipe in a keyhole-slotted handguard, two short
// rails on top, a stubby side-slotted fore grip, the open triangle-loop pistol grip, and a webbing sling slung between two swivels.
// Read off the enlarged photo (muzzle at the top of it): z = 0.030 + (cy - 620) * 0.00035, y = 0.020 + (cx - 425) * 0.00035.
function buildMortarDefault() {
  const { g, M, plate, box, oct, rod, finish } = lpKit(), bits = lpBits(g, M);
  const pipe = lpSteel(0x3a3d43, 0.52, 0.42), guard = lpSteel(0x4a4f56, 0.44, 0.48), rail = lpSteel(0x5a5f67, 0.42, 0.52), slot = lpSteel(0xa4a9b0, 0.40, 0.50);
  const poly = gpMatte(0x34363b, 0.62, 0.05), stipple = gpMatte(0x1f2023, 0.88, 0.02), strap = gpMatte(0x292a2e, 0.94, 0), buckle = gpMatte(0x45484d, 0.58, 0.06);
  const Z = cy => 0.030 + (Math.min(cy, 900) - 620) * 0.00035 + Math.max(0, cy - 900) * 0.0002, Y = cx => 0.020 + (cx - 425) * 0.00035;
  const shape = (mat, width, pts, x = 0) => plate(mat, width, pts.map(([cx, cy]) => [Z(cy), Y(cx)]), x);
  // ── the tube, with a lip at each end and the bore showing
  const front = Z(-150), back = Z(1670);
  rod(pipe, 0.0220, front, back, 0.020);
  rod(guard, 0.0236, front, front + 0.012, 0.020); rod(M.black, 0.0172, front - 0.0012, front + 0.0004, 0.020);
  rod(guard, 0.0236, back - 0.012, back, 0.020); rod(M.black, 0.0172, back - 0.0004, back + 0.0012, 0.020);
  // ── the keyhole handguard: chamfered panels down both sides, a slotted strip below them, screws
  for (const s of [-1, 1]) {
    shape(guard, 0.0060, [[404, 302], [470, 270], [502, 282], [502, 862], [480, 890], [410, 890], [404, 760]], s * 0.0226);
    shape(guard, 0.0060, [[336, 288], [398, 276], [400, 756], [336, 770]], s * 0.0190);
    shape(rail, 0.0040, [[381, 296], [397, 306], [397, 748], [381, 756]], s * 0.0236);
    for (let i = 0; i < 11; i++) {                                                                // the keyholes: a round hole with its narrow slot
      const cy = 355 + i * 45.5;
      bits.disc(slot, 0.0042, 0.0006, s * 0.0268, Y(446), Z(cy)); box(slot, 0.0006, 0.0050, 0.0062, s * 0.0271, Y(436), Z(cy + 14));
    }
    for (let i = 0; i < 24; i++) bits.disc(M.black, 0.0013, 0.0006, s * 0.0268, Y(490), Z(298 + i * 23.5));
    for (let i = 0; i < 9; i++) box(slot, 0.0006, 0.0034, 0.0100, s * 0.0235, Y(358), Z(330 + i * 47));
    for (const [cx, cy] of [[406, 304], [414, 532], [418, 750]]) bits.screw(s * 0.0269, Y(cx), Z(cy), 0.0038);
  }
  // ── the two short rails on top: a clamp block with two screws and its toothed strip, then a second strip behind it
  shape(rail, 0.0200, [[498, 338], [540, 338], [540, 470], [498, 478]]);
  shape(rail, 0.0150, [[538, 338], [556, 340], [556, 520], [546, 565], [538, 565]]);
  shape(rail, 0.0170, [[498, 580], [514, 580], [514, 768], [498, 768]]);
  for (let cy = 348; cy <= 510; cy += 27) box(guard, 0.0190, 0.0038, 0.0048, 0, Y(560), Z(cy));
  for (let cy = 590; cy <= 756; cy += 27) box(guard, 0.0210, 0.0048, 0.0048, 0, Y(519), Z(cy));
  for (const s of [-1, 1]) for (const cy of [356, 452]) bits.screw(s * 0.0102, Y(519), Z(cy), 0.0036);
  // ── the rail under the tube, and the small catch beside the front of the guard
  shape(guard, 0.0150, [[324, 130], [346, 130], [346, 782], [324, 782]]);
  for (let cy = 260; cy <= 380; cy += 24) box(rail, 0.0180, 0.0040, 0.0044, 0, Y(321), Z(cy));
  shape(rail, 0.0180, [[345, 214], [376, 206], [392, 222], [388, 282], [372, 282], [366, 250], [345, 246]]);
  // ── the stubby fore grip, hung from its own clamp: a slot down each side with two screws in it, grooves along the edges
  shape(rail, 0.0240, [[298, 44], [340, 44], [340, 212], [298, 212]]);
  shape(poly, 0.0260, [[55, 84], [76, 70], [236, 82], [246, 92], [300, 92], [300, 184], [238, 188], [206, 172], [122, 162], [66, 124], [55, 108]]);
  for (const s of [-1, 1]) {
    shape(stipple, 0.0014, [[96, 108], [108, 100], [276, 108], [276, 138], [130, 138], [104, 126]], s * 0.0148);
    for (const cx of [205, 266]) { bits.disc(rail, 0.0050, 0.0014, s * 0.0155, Y(cx), Z(123)); bits.disc(M.black, 0.0022, 0.0008, s * 0.0169, Y(cx), Z(123)); }
    for (let cx = 100; cx <= 222; cx += 15) box(M.black, 0.0008, 0.0022, 0.0052, s * 0.0148, Y(cx), Z(152 - (222 - cx) * 0.10));
    for (const cy of [66, 128]) bits.screw(s * 0.0137, Y(319), Z(cy), 0.0040);
    box(M.black, 0.0008, 0.0050, 0.0130, s * 0.0137, Y(319), Z(98));
  }
  // ── the triangle-loop grip: the sling socket up front, the roughened hand bar, and the open loop behind it
  shape(poly, 0.0250, [[232, 386], [256, 377], [330, 385], [330, 500], [262, 506], [232, 410]]);
  shape(poly, 0.0270, [[330, 466], [330, 628], [286, 628], [226, 624], [176, 624], [112, 658], [52, 690], [38, 668], [60, 606], [92, 545], [114, 525], [152, 512], [200, 524], [244, 518], [264, 490]]);
  shape(poly, 0.0230, [[38, 668], [112, 655], [112, 712], [96, 744], [48, 732]]);                    // the heel
  shape(poly, 0.0230, [[48, 726], [100, 708], [144, 742], [228, 810], [214, 856], [190, 848]]);      // the bottom of the loop
  shape(poly, 0.0230, [[222, 806], [262, 816], [284, 800], [284, 622], [330, 622], [330, 680], [340, 692], [340, 826], [300, 852], [214, 857]]);
  shape(poly, 0.0230, [[262, 626], [286, 626], [286, 688], [268, 652]]);
  for (const s of [-1, 1]) {
    shape(stipple, 0.0016, [[56, 640], [96, 556], [148, 526], [196, 540], [200, 576], [112, 664], [68, 670]], s * 0.0153);
    shape(stipple, 0.0016, [[98, 722], [120, 716], [196, 782], [186, 806]], s * 0.0133);
    bits.disc(rail, 0.0086, 0.0018, s * 0.0142, Y(285), Z(406)); bits.disc(M.black, 0.0054, 0.0010, s * 0.0160, Y(285), Z(406));
    for (const [cx, cy] of [[315, 482], [320, 690]]) bits.screw(s * 0.0153, Y(cx), Z(cy), 0.0036);
    for (const [cx, cy] of [[188, 575], [86, 662]]) bits.screw(s * 0.0165, Y(cx), Z(cy), 0.0034);
    for (const [cx, cy] of [[112, 752], [214, 832]]) bits.screw(s * 0.0134, Y(cx), Z(cy), 0.0034);
    box(M.black, 0.0008, 0.0070, 0.0140, s * 0.0133, Y(66), Z(710), -0.35);
  }
  shape(M.mid, 0.0070, [[300, 428], [284, 430], [258, 452], [250, 478], [262, 480], [272, 460], [290, 446], [300, 446]]);   // the trigger
  // ── iron sights on the rails
  box(M.dark, 0.0080, 0.0040, 0.0120, 0, Y(564), -0.060); box(M.dark, 0.0030, 0.0120, 0.0050, 0, 0.0740, -0.060); box(M.brass, 0.0034, 0.0034, 0.0044, 0, 0.0810, -0.060);
  box(M.dark, 0.0180, 0.0060, 0.0120, 0, Y(523), 0.070); box(M.dark, 0.0070, 0.0200, 0.0050, 0, 0.0660, 0.070);
  for (const s of [-1, 1]) box(M.dark, 0.0045, 0.0110, 0.0060, s * 0.0058, 0.0785, 0.070);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.0820, 0.070), front: new THREE.Vector3(0, 0.0820, -0.060) };
  // ── the sling: a swivel at each end and the webbing hanging from them down the right side, with its buckle and sliders
  const swivels = [Z(10), Z(1530)];
  for (const z of swivels) {
    box(rail, 0.0100, 0.0120, 0.0160, 0.0200, 0.0340, z); box(M.steel, 0.0040, 0.0040, 0.0200, 0.0285, 0.0390, z);
    for (const dz of [-0.009, 0.009]) box(M.steel, 0.0040, 0.0150, 0.0035, 0.0285, 0.0320, z + dz);
  }
  const hang = [[swivels[0], 0.030], [-0.170, -0.016], [-0.115, -0.062], [-0.045, -0.100], [0.045, -0.120], [0.130, -0.104], [0.200, -0.060], [swivels[1], 0.030]];
  for (let i = 0; i + 1 < hang.length; i++) {
    const [z0, y0] = hang[i], [z1, y1] = hang[i + 1], len = Math.hypot(z1 - z0, y1 - y0);
    box(strap, 0.0040, 0.0170, len + 0.004, 0.0345, (y0 + y1) / 2, (z0 + z1) / 2, -Math.atan2(y1 - y0, z1 - z0));
  }
  box(buckle, 0.0090, 0.0270, 0.0340, 0.0350, -0.0810, -0.080, 0.65); box(M.black, 0.0100, 0.0080, 0.0160, 0.0350, -0.0810, -0.080, 0.65);
  for (const [z, y, a] of [[0.045, -0.120, 0], [0.165, -0.082, -0.56]]) box(buckle, 0.0080, 0.0230, 0.0080, 0.0345, y, z, a);
  g.userData.skipLoadedProp = true;                                                              // the tube is empty-looking: the shell only shows on its way in
  finish(0.020, front - 0.006, 0.040); return g;
}
function buildGravityDefault() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M), light = lpLight(g, 0xa66bff);
  plate(M.dark, 0.056, [[-0.040, -0.024], [-0.040, 0.034], [-0.018, 0.050], [0.088, 0.048], [0.108, 0.022], [0.098, -0.026]]);
  const core = gpMesh(g, new THREE.IcosahedronGeometry(0.030, 0), new THREE.MeshBasicMaterial({ color: 0xb98cff }), 0, 0.012, -0.120);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + Math.PI / 2, x = Math.cos(a) * 0.044, y = 0.012 + Math.sin(a) * 0.044; box(M.pale, 0.018, 0.012, 0.130, x, y, -0.096, 0, 0, a - Math.PI / 2); box(M.dark, 0.014, 0.010, 0.040, x * 0.74, 0.012 + (y - 0.012) * 0.74, -0.176, 0, 0, a - Math.PI / 2); light.box(0.0040, 0.0030, 0.090, x * 0.80, 0.012 + (y - 0.012) * 0.80, -0.096, 0, 0, a - Math.PI / 2); }
  for (const z of [-0.048, -0.152]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0060, 4, 8), M.mid); ring.geometry.rotateZ(Math.PI / 8); ring.position.set(0, 0.012, z); g.add(ring); }
  for (const s of [-1, 1]) { light.box(0.0016, 0.0070, 0.070, s * 0.0302, 0.008, 0.030); plate(M.mid, 0.0030, [[-0.026, 0.020], [-0.010, 0.040], [0.070, 0.038], [0.080, 0.020]], s * 0.0308); }
  g.userData.core = core; g._tick = (dt, now) => { core.rotation.x = now * 1.7; core.rotation.y = now * 2.3; core.scale.setScalar(0.92 + 0.08 * Math.sin(now * 5)); };
  grip(-0.032, 0.026); bits.screws(0.0288, [[-0.012, -0.022], [-0.012, 0.084]], 0.0042); bits.grain(-0.032, 0.026, 0.0352);
  plate(M.black, 0.038, [[0.104, 0.022], [0.176, 0.018], [0.188, -0.042], [0.164, -0.044], [0.126, -0.010], [0.100, -0.012]]);
  g._sightLine = { space: g, rear: new THREE.Vector3(0.050, 0.072, 0.050), front: new THREE.Vector3(0.050, 0.072, -0.140) };
  return finish(0.012, -0.200, 0.026);
}
function buildPotatoDefault() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M);
  const pipe = lpSteel(0x9a9c92, 0.55, 0.20), tape = gpFinish(0x3c7a44, 0.7, 0.02, 'polymer'), spud = gpFinish(0xb58a4a, 0.85, 0.02, 'polymer'); tape.flatShading = spud.flatShading = true;
  rod(pipe, 0.0260, -0.310, 0.010, 0.014); rod(M.dark, 0.0290, -0.324, -0.306, 0.014); rod(M.black, 0.0200, -0.3255, -0.3235, 0.014);
  { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.019, 0), spud); p.position.set(0, 0.014, -0.330); p.scale.set(1, 0.9, 1.2); g.add(p); }
  rod(pipe, 0.0400, 0.020, 0.190, 0.014); rod(M.dark, 0.0430, 0.006, 0.026, 0.014); rod(M.dark, 0.0430, 0.176, 0.196, 0.014); oct(M.brass, 0.014, 0.014, 0.020, 0, 0.014, 0.206);
  for (const z of [-0.250, -0.130, 0.100]) rod(tape, z > 0 ? 0.0414 : 0.0274, z - 0.010, z + 0.010, 0.014);
  oct(M.mid, 0.012, 0.012, 0.016, 0, 0.060, 0.090, 0); box(M.pale, 0.004, 0.012, 0.004, 0, 0.072, 0.090, 0, 0, 0.5);
  plate(M.black, 0.028, [[-0.170, -0.012], [-0.130, -0.012], [-0.134, -0.074], [-0.164, -0.074]]);
  grip(-0.034, 0.030); bits.grain(-0.034, 0.030, 0.0352);
  irons(0.088, 0.040, -0.296, 0.052, 0.038);            // (over the needle of the gauge, which stood on the target)
  return finish(0.014, -0.350, 0.034);
}
function buildFoamDefault() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M);
  const yellow = lpSteel(0xe0b12c, 0.44, 0.30), foam = gpFinish(0xf2f4ee, 0.9, 0.0, 'polymer'); foam.flatShading = true;
  plate(yellow, 0.048, [[-0.090, -0.020], [-0.090, 0.030], [-0.070, 0.044], [0.086, 0.044], [0.104, 0.022], [0.096, -0.024]]);
  oct(M.dark, 0.022, 0.040, 0.100, 0, 0.012, -0.140); rod(M.pale, 0.0430, -0.202, -0.188, 0.012); rod(M.black, 0.0300, -0.2035, -0.2015, 0.012);
  for (let i = 0; i < 4; i++) { gpMesh(g, new THREE.IcosahedronGeometry(0.016 - i * 0.002, 0), foam, ((i * 7) % 3 - 1) * 0.014, 0.012 + ((i * 5) % 3 - 1) * 0.012, -0.212 - i * 0.006); }
  gpPart(g, 'magazine', () => { oct(yellow, 0.036, 0.036, 0.110, 0, 0.082, 0.010); for (const z of [-0.050, 0.070]) oct(M.mid, 0.0385, 0.0385, 0.012, 0, 0.082, z); box(M.black, 0.050, 0.010, 0.040, 0, 0.120, 0.010); }, { x: 0, y: 0.050, z: 0.010 });
  box(M.mid, 0.018, 0.020, 0.030, 0, 0.050, -0.040);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(M.black, 0.0016, 0.030, 0.008, s * 0.0262, 0.006, 0.000 + i * 0.020, 0.45);
  grip(-0.034, 0.022); bits.screws(0.0262, [[0.028, -0.068], [-0.010, -0.068]], 0.0042); bits.grain(-0.034, 0.022, 0.0352);
  plate(M.black, 0.036, [[0.100, 0.020], [0.170, 0.014], [0.182, -0.046], [0.158, -0.048], [0.122, -0.012], [0.096, -0.014]]);
  g._sightLine = { space: g, rear: new THREE.Vector3(0.048, 0.066, 0.050), front: new THREE.Vector3(0.048, 0.066, -0.160) };
  return finish(0.012, -0.236, 0.010);
}
function buildBazookaDefault() {
  const { g, M, plate, box, oct, rod, grip, finish } = lpKit(), bits = lpBits(g, M), olive = lpSteel(0x65704a, 0.46, 0.38), light = lpLight(g, 0xff981c);
  rod(olive, 0.0420, -0.340, 0.220, 0.014);
  for (const z of [-0.340, 0.220]) rod(M.mid, 0.0470, z - 0.014, z + 0.014, 0.014); rod(M.black, 0.0320, -0.3555, -0.3535, 0.014);
  for (const z of [-0.220, -0.060, 0.120]) rod(M.dark, 0.0438, z - 0.012, z + 0.012, 0.014);
  for (const s of [-1, 1]) light.box(0.0020, 0.0060, 0.100, s * 0.0420, 0.014, -0.140);
  oct(M.pale, 0.0001, 0.0300, 0.046, 0, 0.014, -0.372, -Math.PI / 2);
  grip(-0.054, -0.020); plate(M.black, 0.030, [[0.078, -0.026], [0.108, -0.026], [0.122, -0.088], [0.094, -0.094]]);
  box(M.dark, 0.014, 0.020, 0.060, -0.052, 0.040, -0.060); for (const z of [-0.080, -0.036]) box(M.mid, 0.004, 0.024, 0.006, -0.056, 0.062, z); box(M.brass, 0.014, 0.004, 0.006, -0.056, 0.074, -0.080);
  g._sightLine = { space: g, rear: new THREE.Vector3(-0.056, 0.070, -0.036), front: new THREE.Vector3(-0.056, 0.070, -0.080) };
  bits.screws(0.0430, [[0.014, -0.280], [0.014, 0.060]], 0.0050);
  return finish(0.014, -0.400, 0.040);
}
function buildMK44Default() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M), tan = lpSteel(0x8a7454, 0.50, 0.30);
  plate(tan, 0.070, [[-0.110, -0.032], [-0.110, 0.036], [-0.088, 0.052], [0.110, 0.052], [0.130, 0.028], [0.122, -0.034]]);
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) box(M.black, 0.0016, 0.044, 0.010, s * 0.0372, 0.006, -0.080 + i * 0.028, 0.3); }
  rod(M.dark, 0.0260, -0.220, -0.106, 0.008); rod(M.steel, 0.0150, -0.440, -0.220, 0.008); for (const z of [-0.280, -0.340]) rod(M.mid, 0.0185, z - 0.007, z + 0.007, 0.008);
  rod(M.pale, 0.0230, -0.470, -0.430, 0.008); rod(M.black, 0.0110, -0.4715, -0.4695, 0.008); for (const s of [-1, 1]) box(M.black, 0.002, 0.020, 0.012, s * 0.022, 0.008, -0.450);
  gpPart(g, 'magazine', () => { box(M.dark, 0.060, 0.074, 0.080, -0.064, -0.030, -0.020); box(M.pale, 0.062, 0.008, 0.082, -0.064, 0.008, -0.020); for (let i = 0; i < 5; i++) { const x = -0.058 + i * 0.011, y = 0.016 + Math.sin(i / 4 * Math.PI) * 0.014; oct(M.brass, 0.0064, 0.0064, 0.044, x, y, -0.020); oct(M.pale, 0.0008, 0.0058, 0.014, x, y, -0.049); } }, { x: -0.040, y: -0.010, z: -0.020 });
  grip(-0.042, 0.034);
  for (const x of [-0.022, 0.022]) box(M.steel, 0.008, 0.010, 0.110, x, 0.014, 0.178); plate(M.black, 0.054, [[0.228, 0.036], [0.246, 0.034], [0.256, -0.048], [0.236, -0.050]]);
  box(M.dark, 0.016, 0.026, 0.012, 0, 0.064, -0.040); box(M.black, 0.024, 0.012, 0.110, 0, 0.082, 0.014);
  bits.screws(0.0364, [[-0.016, -0.096], [-0.016, 0.104], [0.032, 0.106]], 0.0048); bits.grain(-0.042, 0.034, 0.0352);
  irons(0.104, 0.060, -0.200, 0.088, 0.034);
  return finish(0.008, -0.490, 0.026);
}

// The low-poly hand weapons' bench: steels, wood, a bound grip, plates drawn as [z, y] outlines.
function lpMelee() {
  const g = new THREE.Group();
  const flat = (color, rough = 0.6) => { const m = gpFinish(color, rough, 0.05, 'polymer'); m.flatShading = true; return m; };
  const M = { steel: lpSteel(0xc3c6d0, 0.24, 0.80), grey: lpSteel(0x7b7884, 0.32, 0.72), dark: lpSteel(0x3d3b45, 0.42, 0.58), brass: lpSteel(0xd0a040, 0.24, 0.80),
    wood: flat(0x9a6436), woodDark: flat(0x6a421f), wrap: flat(0x2c2a33, 0.76), cord: flat(0x0e0d12, 0.82), red: flat(0xc0282e, 0.5), light: new THREE.MeshBasicMaterial({ color: 0xff981c }) };
  const rod = (mat, r, z0, z1, r1 = r, sx = 1) => lpRod(g, mat, r, z0, z1, r1, sx);
  const plate = (mat, width, pts) => gpPlate(g, mat, pts, width);
  const box = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => gpBox(g, mat, w, h, d, x, y, z, rx, ry, rz);
  const grip = (z0, z1, r) => { rod(M.wrap, r, z0, z1); lpBinding(g, M.cord, r + 0.0001, z0 + 0.002, z1 - 0.002, 0.013); rod(M.grey, r * 1.18, z0 - 0.008, z0); rod(M.grey, r * 1.22, z1, z1 + 0.012); };
  return { g, M, rod, plate, box, grip, done: () => lpFinishMelee(g) };
}
function buildBatDefault() { const { g, M, rod, box, grip, done } = lpMelee();
  rod(M.wood, 0.034, -0.270, -0.110); rod(M.wood, 0.017, -0.110, 0.100, 0.034); rod(M.wood, 0.024, -0.292, -0.270, 0.034);
  rod(M.grey, 0.0356, -0.250, -0.236); rod(M.grey, 0.0356, -0.150, -0.136); rod(M.red, 0.0346, -0.196, -0.180);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; for (const z of [-0.243, -0.143]) box(M.dark, 0.006, 0.003, 0.006, Math.cos(a) * 0.0332, Math.sin(a) * 0.0332, z, 0, 0, a - Math.PI / 2); }
  grip(0.110, 0.232, 0.0162); rod(M.wood, 0.026, 0.244, 0.262, 0.020); return done(); }
function buildSabreDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee();
  lpBlade(g, M.steel, M.steel, [[-0.372, 0.052, 0.050, 0.048, 0.0002], [-0.340, 0.052, 0.036, 0.022, 0.0028], [-0.270, 0.040, 0.022, 0.006, 0.0036], [-0.170, 0.026, 0.008, -0.010, 0.0040], [-0.060, 0.016, 0.000, -0.015, 0.0042], [0.050, 0.014, 0.000, -0.013, 0.0042]]);
  plate(M.dark, 0.0094, [[-0.250, 0.0286], [-0.150, 0.0168], [-0.040, 0.0094], [0.030, 0.0090], [0.030, 0.0050], [-0.060, 0.0046], [-0.170, 0.0126]]);
  plate(M.brass, 0.020, [[0.048, -0.030], [0.060, -0.030], [0.060, 0.028], [0.048, 0.028]]); plate(M.brass, 0.008, [[0.056, -0.028], [0.070, -0.050], [0.150, -0.046], [0.164, -0.018], [0.152, -0.016], [0.142, -0.036], [0.074, -0.040]]);
  grip(0.068, 0.150, 0.0150); rod(M.brass, 0.0176, 0.160, 0.182, 0.010); box(M.light, 0.0220, 0.0040, 0.0060, 0, 0, 0.054); return done(); }
function buildFryingPanDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee();
  const pan = new THREE.Group(); pan.position.set(0, 0, -0.170); pan.rotation.z = Math.PI / 2; g.add(pan);       // the pan's face looks sideways, as it is swung
  const disc = (mat, r0, r1, h, y) => { const m = gpCyl(pan, mat, r0, r1, h, 12, 0, y, 0, 0); return m; };
  disc(M.dark, 0.090, 0.090, 0.012, 0); disc(M.grey, 0.100, 0.090, 0.020, 0.012); disc(M.dark, 0.088, 0.088, 0.004, 0.0222); disc(M.wrap, 0.052, 0.052, 0.002, 0.0246); disc(M.grey, 0.030, 0.034, 0.006, -0.008);
  plate(M.grey, 0.014, [[-0.086, -0.016], [-0.044, -0.010], [-0.044, 0.010], [-0.086, 0.016]]); rod(M.dark, 0.0100, -0.050, 0.090); grip(0.096, 0.222, 0.0158);
  rod(M.dark, 0.0120, 0.234, 0.246); gpMesh(g, new THREE.TorusGeometry(0.016, 0.0050, 4, 8), M.grey, 0, 0, 0.260, 0, Math.PI / 2); return done(); }
function buildSpearDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee();
  lpBlade(g, M.steel, M.steel, [[-0.420, 0.001, 0.000, -0.001, 0.0002], [-0.370, 0.020, 0.000, -0.020, 0.0046], [-0.320, 0.028, 0.000, -0.028, 0.0058], [-0.290, 0.010, 0.000, -0.010, 0.0054]]);
  box(M.light, 0.0126, 0.0040, 0.052, 0, 0, -0.340); rod(M.grey, 0.016, -0.292, -0.262, 0.013); for (const s of [-1, 1]) plate(M.dark, 0.006, [[-0.292, s * 0.012], [-0.268, s * 0.032], [-0.250, s * 0.012]]);
  rod(M.wood, 0.0105, -0.262, 0.130); rod(M.red, 0.0124, -0.240, -0.222); grip(0.140, 0.246, 0.0128); rod(M.wood, 0.0105, 0.258, 0.330); rod(M.grey, 0.014, 0.330, 0.348, 0.008); return done(); }
function buildScrewdriverDefault() { const { g, M, rod, box, done } = lpMelee();
  const yellow = gpFinish(0xe0a81c, 0.45, 0.08, 'polymer'); yellow.flatShading = true;
  box(M.steel, 0.014, 0.0032, 0.030, 0, 0, -0.150); rod(M.steel, 0.0064, -0.136, 0.044); rod(M.grey, 0.014, 0.040, 0.060); rod(yellow, 0.022, 0.060, 0.178, 0.024); rod(M.wrap, 0.0245, 0.100, 0.150);
  for (let i = 0; i < 4; i++) rod(M.cord, 0.0250, 0.106 + i * 0.012, 0.110 + i * 0.012); rod(yellow, 0.024, 0.178, 0.196, 0.014); return done(); }
function buildTrowelDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee();
  // a bricklayer's trowel: a flat pointed blade, the cranked neck that keeps your knuckles off the mortar, a wooden handle
  const blade = new THREE.Group(); blade.position.set(0, -0.034, 0); g.add(blade);
  const flatPlate = (mat, pts, t, y) => { const sh = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? sh.lineTo(x, z) : sh.moveTo(x, z))); sh.closePath();
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }), mat); m.rotation.x = Math.PI / 2; m.position.y = y; m.castShadow = true; blade.add(m); return m; };
  flatPlate(M.steel, [[0, -0.265], [0.036, -0.185], [0.060, -0.075], [-0.060, -0.075], [-0.036, -0.185]], 0.006, 0.003);
  flatPlate(M.grey, [[0, -0.225], [0.008, -0.085], [-0.008, -0.085]], 0.003, 0.0052);
  flatPlate(new THREE.MeshLambertMaterial({ color: 0xb8aea0 }), [[0.010, -0.215], [0.030, -0.180], [0.016, -0.140], [-0.006, -0.172]], 0.004, 0.0062);   // a dab of mortar
  box(M.grey, 0.014, 0.046, 0.012, 0, -0.012, -0.085); rod(M.grey, 0.008, -0.090, -0.030); rod(M.brass, 0.0185, -0.034, -0.014);
  grip(0.010, 0.110, 0.0165); rod(M.wood, 0.0175, -0.016, 0.010); rod(M.woodDark, 0.019, 0.120, 0.140, 0.013); return done(); }
function buildCrowbarDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee();
  const red = lpSteel(0xb83228, 0.44, 0.40);
  rod(red, 0.0108, -0.190, 0.190); plate(red, 0.018, [[-0.186, -0.011], [-0.224, 0.000], [-0.246, 0.030], [-0.236, 0.062], [-0.204, 0.074], [-0.210, 0.058], [-0.224, 0.048], [-0.226, 0.028], [-0.212, 0.012], [-0.184, 0.011]]);
  plate(M.steel, 0.019, [[-0.208, 0.058], [-0.176, 0.062], [-0.206, 0.077]]); plate(M.steel, 0.022, [[0.186, -0.011], [0.236, -0.026], [0.246, -0.020], [0.192, 0.011]]);
  grip(-0.022, 0.072, 0.0132); for (const z of [-0.130, 0.140]) rod(M.dark, 0.0124, z - 0.005, z + 0.005); return done(); }
// an axe head on a haft: `size` scales the whole thing
function lpAxe({ haft = 0.360, size = 1, head = 0xb83228 }) { const { g, M, rod, plate, box, grip, done } = lpMelee();
  const paint = lpSteel(head, 0.42, 0.45), z = 0.080 - haft * 0.62, S = v => v * size;
  rod(M.wood, 0.0126, z, z + haft); grip(0.036, 0.130, 0.0152); rod(M.grey, 0.017, z + haft - 0.014, z + haft, 0.012);
  plate(paint, 0.028, [[z - S(0.036), -S(0.016)], [z + S(0.036), -S(0.016)], [z + S(0.026), S(0.052)], [z + S(0.050), S(0.092)], [z - S(0.050), S(0.092)], [z - S(0.026), S(0.052)]]);
  plate(M.steel, 0.0150, [[z - S(0.060), S(0.092)], [z + S(0.060), S(0.092)], [z + S(0.040), S(0.120)], [z - S(0.040), S(0.120)]]);
  plate(M.dark, 0.022, [[z - S(0.018), -S(0.016)], [z + S(0.018), -S(0.016)], [z + S(0.004), -S(0.060)], [z - S(0.004), -S(0.060)]]);
  for (const s of [-1, 1]) box(M.light, 0.0016, S(0.006), S(0.034), s * 0.0158, S(0.020), z); rod(M.grey, 0.019, z - 0.024, z + 0.024); return done(); }
function buildFireAxeDefault() { return lpAxe({}); }
function buildHatchetDefault() { return lpAxe({ haft: 0.250, size: 0.76, head: 0x55525d }); }
function buildMacheteDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee();
  lpBlade(g, M.grey, M.steel, [[-0.300, 0.030, 0.028, 0.024, 0.0002], [-0.268, 0.034, 0.006, -0.024, 0.0030], [-0.200, 0.026, 0.002, -0.032, 0.0034], [-0.080, 0.017, 0.000, -0.020, 0.0036], [0.040, 0.014, 0.000, -0.013, 0.0036]]);
  for (let i = 0; i < 6; i++) box(M.dark, 0.0080, 0.006, 0.008, 0, 0.0200 - i * 0.0006, -0.060 - i * 0.014);
  plate(M.dark, 0.016, [[0.036, -0.022], [0.052, -0.022], [0.052, 0.020], [0.036, 0.020]]); grip(0.062, 0.160, 0.0150); rod(M.grey, 0.016, 0.172, 0.188, 0.010); return done(); }
function buildShovelDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee();
  const olive = lpSteel(0x5f6a44, 0.46, 0.40);
  plate(olive, 0.014, [[-0.320, -0.030], [-0.300, -0.052], [-0.212, -0.056], [-0.188, -0.018], [-0.188, 0.018], [-0.212, 0.056], [-0.300, 0.052], [-0.320, 0.030], [-0.336, 0.000]]);
  plate(M.steel, 0.0150, [[-0.320, -0.030], [-0.336, 0.000], [-0.320, 0.030], [-0.308, 0.026], [-0.320, 0.000], [-0.308, -0.026]]); plate(M.dark, 0.018, [[-0.280, -0.008], [-0.200, -0.012], [-0.200, 0.012], [-0.280, 0.008]]);
  rod(M.grey, 0.016, -0.200, -0.158, 0.012); rod(M.wood, 0.0118, -0.158, 0.190); grip(0.066, 0.160, 0.0146);
  plate(M.dark, 0.012, [[0.186, -0.008], [0.206, -0.040], [0.236, -0.040], [0.236, 0.040], [0.206, 0.040], [0.186, 0.008], [0.200, 0.008], [0.214, 0.026], [0.222, 0.026], [0.222, -0.026], [0.214, -0.026], [0.200, -0.008]]); return done(); }
function buildWrenchDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee();
  const red = lpSteel(0xb83228, 0.44, 0.40);
  plate(M.steel, 0.022, [[-0.210, -0.014], [-0.232, -0.044], [-0.282, -0.050], [-0.300, -0.028], [-0.262, -0.024], [-0.250, -0.008], [-0.250, 0.014], [-0.268, 0.026], [-0.300, 0.030], [-0.286, 0.054], [-0.234, 0.058], [-0.200, 0.030], [-0.188, 0.012], [-0.188, -0.012]]);
  rod(M.brass, 0.0150, -0.206, -0.182); plate(red, 0.020, [[-0.186, -0.014], [0.060, -0.011], [0.060, 0.011], [-0.186, 0.014]]); plate(M.dark, 0.022, [[-0.150, -0.005], [0.030, -0.004], [0.030, 0.004], [-0.150, 0.005]]);
  grip(0.066, 0.168, 0.0150); rod(M.dark, 0.014, 0.180, 0.196, 0.008); for (const s of [-1, 1]) box(M.grey, 0.0016, 0.008, 0.008, s * 0.0120, 0.008, -0.236, Math.PI / 4); return done(); }
function buildPipeDefault() { const { g, M, rod, box, grip, done } = lpMelee();
  rod(M.grey, 0.0160, -0.270, 0.060); rod(M.dark, 0.0240, -0.300, -0.266); rod(M.brass, 0.0215, -0.266, -0.246); rod(M.dark, 0.0200, -0.092, -0.072); rod(M.grey, 0.0230, -0.320, -0.298, 0.0240);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; box(M.steel, 0.008, 0.008, 0.012, Math.cos(a) * 0.0236, Math.sin(a) * 0.0236, -0.283, 0, 0, a - Math.PI / 2); }
  grip(0.064, 0.186, 0.0176); rod(M.dark, 0.021, 0.198, 0.214, 0.016); return done(); }
function buildGolfClubDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee();
  plate(M.steel, 0.028, [[-0.330, -0.052], [-0.292, -0.056], [-0.282, -0.012], [-0.296, 0.010], [-0.320, 0.006], [-0.342, -0.030]]); plate(M.dark, 0.0292, [[-0.330, -0.046], [-0.298, -0.048], [-0.292, -0.020], [-0.326, -0.022]]);
  for (let i = 0; i < 3; i++) box(M.grey, 0.0300, 0.0022, 0.028, 0, -0.028 - i * 0.008, -0.312); rod(M.grey, 0.0090, -0.296, -0.270); rod(M.steel, 0.0058, -0.270, 0.060, 0.0070); rod(M.red, 0.0090, -0.250, -0.236);
  grip(0.066, 0.196, 0.0128); rod(M.dark, 0.012, 0.208, 0.218, 0.008); return done(); }
function buildCaneDefault() { const { g, M, rod, plate, grip, done } = lpMelee();
  rod(M.woodDark, 0.0100, -0.260, 0.060); rod(M.brass, 0.0128, -0.286, -0.258, 0.0108); rod(M.cord, 0.0092, -0.300, -0.286); for (const z of [-0.190, 0.044]) rod(M.brass, 0.0124, z - 0.006, z + 0.006);
  grip(0.070, 0.150, 0.0132); plate(M.brass, 0.022, [[0.160, -0.014], [0.188, -0.012], [0.206, 0.006], [0.206, 0.040], [0.188, 0.060], [0.164, 0.062], [0.164, 0.044], [0.182, 0.040], [0.186, 0.022], [0.176, 0.012], [0.160, 0.014]]); return done(); }
function buildCricketBatDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee();
  const willow = gpFinish(0xd8b07a, 0.62, 0.02, 'polymer'); willow.flatShading = true;
  plate(willow, 0.028, [[-0.322, -0.040], [-0.308, -0.052], [-0.060, -0.052], [-0.020, -0.018], [0.000, -0.014], [0.000, 0.014], [-0.020, 0.018], [-0.060, 0.052], [-0.308, 0.052], [-0.322, 0.040]]);
  plate(M.woodDark, 0.036, [[-0.290, -0.014], [-0.070, -0.010], [-0.030, 0.000], [-0.070, 0.010], [-0.290, 0.014]]); for (const y of [-0.034, 0.034]) box(M.red, 0.0292, 0.010, 0.060, 0, y, -0.140);
  rod(M.woodDark, 0.0125, -0.004, 0.056); grip(0.064, 0.190, 0.0152); rod(M.wrap, 0.017, 0.202, 0.214, 0.012); return done(); }

// A long gun on the low-poly bench, put together from what makes it itself: its colours, barrels, magazine, stock and furniture.
function lpRifle({ nose = -0.200, muzzle = -0.300, body = 0x42464c, panel = 0xc9cacc, accent = 0xff981c, barrels = 1, mag = 'curve', stock = 'solid', shroud = 'slots', scope = false, fat = 0 }) {
  const kit = lpKit(), { g, M, plate, box, oct, rod, grip, irons, finish } = kit, bits = lpBits(g, M), light = lpLight(g, accent);
  const shell = lpSteel(body, 0.42, 0.55), face = lpSteel(panel, 0.34, 0.60), w = 0.040 + fat;
  plate(shell, w, [[-0.090, -0.020], [-0.090, 0.030], [-0.074, 0.044], [0.094, 0.044], [0.112, 0.026], [0.104, -0.018], [0.066, -0.028], [-0.072, -0.028]]);
  plate(shell, w + 0.003, [[nose, -0.012], [nose, 0.024], [nose + 0.016, 0.036], [-0.090, 0.036], [-0.090, -0.020], [nose + 0.014, -0.020]]);
  const side = w / 2 + 0.0034;
  for (const s of [-1, 1]) {
    plate(face, 0.0030, [[-0.074, -0.008], [-0.056, 0.026], [0.070, 0.026], [0.086, 0.008], [0.070, -0.008]], s * side);
    light.box(0.0014, 0.0050, 0.060, s * (side + 0.0030), 0.009, 0.004);
    const n = Math.max(2, Math.round((-0.100 - nose) / 0.030));
    for (let i = 0; i < n; i++) { if (shroud === 'slots') box(M.black, 0.0016, 0.016, 0.009, s * (w / 2 + 0.0024), 0.007, nose + 0.024 + i * 0.030, 0.45); else if (shroud === 'rings') box(face, 0.0022, 0.040, 0.007, s * (w / 2 + 0.0024), 0.006, nose + 0.022 + i * 0.030); else box(face, 0.0018, 0.006, 0.022, s * (w / 2 + 0.0024), 0.006, nose + 0.024 + i * 0.030); }
  }
  const xs = barrels === 2 ? [-0.012, 0.012] : [0];
  for (const x of xs) { rod(M.steel, barrels === 2 ? 0.0076 : 0.0092, muzzle + 0.020, nose, 0.008, x); rod(M.pale, barrels === 2 ? 0.0108 : 0.0142, muzzle - 0.006, muzzle + 0.026, 0.008, x); rod(M.black, 0.0055, muzzle - 0.0074, muzzle - 0.0054, 0.008, x); }
  bits.teeth(M.mid, 0.024, 0.0470, nose + 0.024, 0.078, 0.0160);
  gpPart(g, 'magazine', () => {
    if (mag === 'drum') { oct(M.steel, 0.040, 0.040, 0.050, 0, -0.064, -0.046, 0, Math.PI / 2); for (const s of [-1, 1]) { oct(face, 0.027, 0.027, 0.004, s * 0.027, -0.064, -0.046, 0, Math.PI / 2); light.box(0.0016, 0.006, 0.030, s * 0.0296, -0.064, -0.046); } }
    else if (mag === 'box') { plate(M.steel, 0.032, [[-0.078, -0.026], [-0.016, -0.026], [-0.020, -0.100], [-0.074, -0.100]]); plate(face, 0.036, [[-0.078, -0.096], [-0.016, -0.096], [-0.016, -0.110], [-0.078, -0.110]]); for (const s of [-1, 1]) light.box(0.0014, 0.040, 0.006, s * 0.0186, -0.062, -0.048); }
    else if (mag === 'stick') { plate(M.steel, 0.022, [[-0.064, -0.026], [-0.030, -0.026], [-0.032, -0.138], [-0.068, -0.136]]); plate(face, 0.026, [[-0.072, -0.134], [-0.028, -0.136], [-0.028, -0.150], [-0.072, -0.148]]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(M.brass, 0.0012, 0.0034, 0.016, s * 0.0128, -0.052 - i * 0.021, -0.049); }
    else { plate(M.steel, 0.023, [[-0.068, -0.026], [-0.022, -0.026], [-0.032, -0.080], [-0.050, -0.126], [-0.092, -0.114], [-0.074, -0.076]]); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(M.black, 0.0014, 0.0036, 0.030, s * 0.0132, -0.052 - i * 0.020, -0.054 - i * 0.006, 0.30); plate(face, 0.027, [[-0.050, -0.122], [-0.096, -0.110], [-0.100, -0.124], [-0.054, -0.136]]); }
  }, { x: 0, y: -0.026, z: -0.046 });
  grip(-0.034, 0.018);
  if (stock === 'wire') { for (const y of [0.026, -0.012]) box(M.steel, 0.008, 0.008, 0.150, 0, y, 0.184, y > 0 ? 0 : -0.10); plate(M.black, 0.038, [[0.252, 0.040], [0.268, 0.038], [0.276, -0.046], [0.256, -0.048]]); }
  else if (stock === 'frame') { plate(shell, 0.032, [[0.110, 0.002], [0.110, 0.032], [0.266, 0.036], [0.266, 0.010], [0.150, 0.002]]); plate(shell, 0.026, [[0.112, -0.008], [0.134, -0.008], [0.262, -0.048], [0.260, -0.066], [0.124, -0.026]]); plate(M.black, 0.040, [[0.260, 0.040], [0.278, 0.038], [0.286, -0.064], [0.266, -0.066]]); }
  else { plate(shell, 0.036, [[0.110, -0.016], [0.110, 0.030], [0.250, 0.032], [0.262, -0.064], [0.232, -0.066], [0.162, -0.028]]); plate(face, 0.039, [[0.176, 0.008], [0.236, 0.006], [0.240, -0.040], [0.214, -0.038]]); plate(M.black, 0.042, [[0.248, 0.036], [0.266, 0.034], [0.278, -0.066], [0.258, -0.068]]); }
  bits.screws(w / 2 + 0.002, [[-0.014, 0.096], [-0.014, -0.078], [0.032, 0.096]], 0.0040); bits.grain(-0.034, 0.018, 0.0352); bits.loop(-0.020, nose + 0.030);
  if (scope) { for (const z of [-0.040, 0.050]) box(M.black, 0.022, 0.022, 0.016, 0, 0.060, z); rod(M.black, 0.0145, -0.070, 0.082, 0.084); rod(M.dark, 0.0215, -0.104, -0.068, 0.084); rod(M.dark, 0.0185, 0.080, 0.102, 0.084);
    gpMesh(g, new THREE.CircleGeometry(0.019, 8, Math.PI / 8), new THREE.MeshBasicMaterial({ color: accent }), 0, 0.084, -0.1048, 0, Math.PI);
    g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.084, 0.106), front: new THREE.Vector3(0, 0.084, -0.104) }; }
  else irons(0.072, 0.076, nose + 0.014, 0.049, 0.036);
  finish(0.008, muzzle - 0.022, 0.010);
  return { ...kit, g, bits, light };
}
// Photo-reference chassis air rifle, with open vents and an adjustable skeleton stock.
function buildAirRifleDefault() {
  const {g,box,oct,rod,finish}=lpKit();
  const steel=gpFinish(0x41474b,.36,.73,'steel'), chassis=gpFinish(0x505255,.44,.35,'steel');
  const black=gpFinish(0x252b2f,.61,.05,'polymer'), inset=gpFinish(0x161d20,.65,.10,'steel'), edge=gpFinish(0x63696c,.33,.74,'steel');
  for(const mat of [steel,chassis,black,inset,edge])mat.flatShading=true;
  const Z=px=>-.378+(px-20)*.000365,Y=py=>.008+(256-py)*.000365;
  const profile=(mat,width,pts,holes=[],x=0)=>{
    const shape=new THREE.Shape(pts.map(([px,py])=>new THREE.Vector2(Z(px),Y(py))));
    for(const pts of holes)shape.holes.push(new THREE.Path(pts.map(([px,py])=>new THREE.Vector2(Z(px),Y(py)))));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false,steps:1});geo.rotateY(-Math.PI/2);geo.translate(x+width/2,0,0);
    const m=new THREE.Mesh(geo,mat);m.castShadow=true;g.add(m);return m;
  };
  const block=(mat,width,x0,y0,x1,y1,x=0)=>box(mat,width,Math.abs(y1-y0)*.000365,Math.abs(x1-x0)*.000365,x,Y((y0+y1)/2),Z((x0+x1)/2));
  const slot=(x0,y0,x1,y1)=>[[x0+4,y0],[x1-4,y0],[x1,y0+4],[x1,y1-4],[x1-4,y1],[x0+4,y1],[x0,y1-4],[x0,y0+4]];
  const beam=(mat,r,a,b)=>{
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),d=to.clone().sub(from);
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),mat);m.position.copy(from).add(to).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());g.add(m);return m;
  };
  const disc=(mat,r,px,py,x)=>oct(mat,r,r,.0018,x,Y(py),Z(px),0,Math.PI/2);
  const barrelLength=Z(902)-Z(112),barrel=new THREE.Mesh(new THREE.CylinderGeometry(.0039,.0039,barrelLength,8,1,true),steel);
  barrel.rotation.x=Math.PI/2;barrel.position.set(0,.008,(Z(112)+Z(902))/2);barrel.name='air-photo-slim-barrel';g.add(barrel);
  const boreMat=inset.clone();boreMat.side=THREE.BackSide;
  const bore=new THREE.Mesh(new THREE.CylinderGeometry(.0028,.0028,barrelLength,8,1,true),boreMat);bore.rotation.x=Math.PI/2;bore.position.copy(barrel.position);g.add(bore);
  const collar=new THREE.Mesh(new THREE.CylinderGeometry(.0047,.0047,Z(133)-Z(112),8,1,true),edge);
  collar.rotation.x=Math.PI/2;collar.position.set(0,.008,(Z(112)+Z(133))/2);g.add(collar);
  // Annular baffles and upper/lower ribs make three actual side ports, not painted black slots.
  for(const px of [23,52,81,110]){
    const shape=new THREE.Shape(),hole=new THREE.Path();
    for(let i=0;i<8;i++){const t=i*Math.PI/4,x=Math.cos(t)*.0064,y=Math.sin(t)*.0064;i?shape.lineTo(x,y):shape.moveTo(x,y);}
    for(let i=0;i<8;i++){const t=-i*Math.PI/4,x=Math.cos(t)*.0028,y=Math.sin(t)*.0028;i?hole.lineTo(x,y):hole.moveTo(x,y);}shape.holes.push(hole);
    const m=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.0018,bevelEnabled:false,steps:1}),steel);
    m.position.set(0,.008,Z(px));m.name='air-photo-brake-baffle';g.add(m);
  }
  for(const s of [-1,1])beam(steel,.0014,[0,.008+s*.0052,Z(24)],[0,.008+s*.0052,Z(112)]);
  const vents=[];for(let i=0;i<5;i++)vents.push(slot(626+i*52,254,666+i*52,268));
  for(let i=0;i<4;i++)vents.push(slot(654+i*52,276,692+i*52,286));
  for(const s of [-1,1])profile(chassis,.0028,[[615,245],[865,244],[915,259],[886,289],[623,290],[603,276]],vents,s*.015).name='air-photo-vented-handguard';
  block(steel,.031,620,244,892,251);block(black,.024,630,287,877,293);
  const sling=new THREE.Mesh(new THREE.TorusGeometry(.0025,.0008,4,8),steel);sling.rotation.y=Math.PI/2;sling.position.set(0,Y(299),Z(659));g.add(sling);
  profile(chassis,.034,[[844,256],[913,262],[968,295],[1116,298],[1122,341],[983,335],[936,318],[878,279]]).name='air-photo-chassis';
  profile(steel,.031,[[868,237],[938,227],[1169,232],[1197,246],[1199,281],[1178,295],[1106,291],[1068,272],[911,268]],
    [slot(985,236,1120,256)]).name='air-photo-action';
  rod(inset,.0060,Z(962),Z(1178),.008);
  profile(steel,.026,[[622,232],[883,229],[914,216],[1154,216],[1165,231],[927,232],[895,240],[620,242]]);
  for(let i=0;i<15;i++)block(black,.027,638+i*14,215,644+i*14,223);
  for(let i=0;i<16;i++)block(black,.027,943+i*13,204,949+i*13,215);
  gpPart(g,'magazine',()=>{
    profile(black,.026,[[979,330],[1110,337],[1109,395],[978,386]]).name='air-photo-box-magazine';
    for(const s of [-1,1]){
      profile(steel,.001,[[987,342],[1100,347],[1099,385],[987,378]],[],s*.014);
      for(const px of [1020,1069])block(inset,.0012,px,348,px+5,380,s*.015);
    }
    profile(inset,.028,[[978,380],[1110,389],[1110,398],[976,389]]);
  },{x:0,y:Y(333),z:Z(1044)});
  profile(black,.009,[[1117,305],[1229,308],[1245,326],[1230,371],[1174,373],[1134,348]],
    [[[1137,319],[1217,319],[1229,330],[1218,357],[1175,356],[1147,340]]]).name='air-photo-open-trigger-guard';
  profile(steel,.004,[[1181,316],[1194,318],[1191,344],[1183,353],[1177,351],[1184,338]]);
  profile(black,.027,[[1247,321],[1293,320],[1286,340],[1290,368],[1360,447],[1342,463],[1285,469],[1268,445],[1237,367],[1232,343]]).name='air-photo-pistol-grip';
  for(const s of [-1,1]){
    profile(chassis,.001,[[1254,340],[1273,337],[1272,367],[1338,445],[1326,451],[1294,446],[1283,421],[1251,365]],[],s*.0145);
    disc(inset,.0024,1272,360,s*.0155);
    for(let i=0;i<5;i++)block(black,.001,1289+i*5,397+i*9,1310+i*5,400+i*9,s*.0156);
  }
  rod(steel,.0062,Z(1190),Z(1381),Y(286));rod(edge,.0073,Z(1338),Z(1361),Y(286));
  profile(black,.029,[[1362,282],[1381,265],[1569,263],[1591,272],[1606,285],[1590,420],[1577,439],[1538,401],[1487,374],[1401,365],[1366,345]],
    [slot(1400,302,1502,322),[[1545,324],[1582,316],[1571,397],[1541,371]],[[1428,336],[1495,330],[1510,354],[1492,360],[1434,352]]]).name='air-photo-adjustable-stock';
  profile(black,.034,[[1391,269],[1551,261],[1575,265],[1566,281],[1488,293],[1410,292]]).name='air-photo-cheek-rest';
  profile(inset,.035,[[1590,273],[1612,285],[1596,424],[1580,442],[1569,432],[1585,330]]).name='air-photo-butt-pad';
  for(const s of [-1,1]){
    profile(chassis,.0016,[[1510,310],[1520,307],[1555,399],[1543,390]],[],s*.016);
    disc(edge,.0047,1534,322,s*.017);disc(inset,.0021,1534,322,s*.018);
    disc(edge,.0023,1380,327,s*.016);disc(edge,.0023,1506,347,s*.016);
  }
  for(let i=0;i<5;i++)block(steel,.036,1597-i*3,300+i*24,1604-i*3,306+i*24);
  gpPart(g,'main',()=>{
    rod(edge,.0048,Z(990),Z(1178),.008);
    beam(steel,.0022,[-.016,Y(273),Z(1186)],[-.025,Y(310),Z(1198)]);
    const knob=new THREE.Mesh(new THREE.IcosahedronGeometry(.0048,0),edge);knob.position.set(-.025,Y(314),Z(1198));knob.name='air-photo-bolt-knob';g.add(knob);
  },{x:0,y:.008,z:Z(1178)}).userData.chargingHandle=true;
  g._anchorOverride={breech:{x:-.016,y:.010,z:Z(1040)},mag:{x:0,y:Y(333),z:Z(1044)}};
  g.userData.hands={rear:[.004,Y(384),Z(1292)],front:[-.004,Y(297),Z(737)]};
  g.userData.viewModelScale=1.20;
  g.userData.hipOffset=[.08,.03,.07];    // nearer and further right than most: it is slim, and the left arm hid it
  g._sightLine={space:g,rear:new THREE.Vector3(0,.045,Z(1175)),front:new THREE.Vector3(0,.045,Z(640))};
  return finish(.008,-.382,.010);
}
function buildTwinARDefault() { return lpRifle({ nose: -0.215, muzzle: -0.320, body: 0x34363c, panel: 0xc9cacc, accent: 0xff5a3a, barrels: 2, mag: 'drum', fat: 0.008, stock: 'frame' }).g; }
function buildSwarmDefault() { const r = lpRifle({ nose: -0.180, muzzle: -0.250, body: 0x3d4a3a, panel: 0x9ad04a, accent: 0xb6ff4a, mag: 'drum', shroud: 'rings' }); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; r.light.rod(0.0034, -0.262, -0.250, 0.008 + Math.sin(a) * 0.022); r.g.children.slice(-2).forEach(m => { m.position.x = Math.cos(a) * 0.022; }); } r.g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; }); return r.g; }
// 🔫 M12 MACHINE SHOTGUN, the default model: a low-poly auto shotgun off Andy's two pictures. One long straight black body
// from the bare steel barrel back to the butt, the big round drum slung under it with the brass showing round its back
// edge, textured panels on the fore-end, the steel brace from the grip to the drum, the cocking hook on top and two tall
// steel sights you aim through. The drum drops out on reload and a full one goes in.
// (The M12's skins were drawn on an older shape, buildM12, and stay on it.)
// Positions are read off the side-on picture, levelled: u runs forward from the butt, w runs down from the top edge.
function buildM12Default() {
  const { g, M, plate, box, oct, rod, finish, bits, k, Z, Y, at, bar, tube, shaped } = photoKit({ scale: 0.00043, z: [0.030, 600], y: [-0.032, 195] });
  const body = gpMatte(0x484b52, .60, .16), deep = gpMatte(0x24262b, .72, .08), edge = gpMatte(0x5f636c, .54, .18);
  const steel = lpSteel(0xa4a8af, .32, .80), bright = lpSteel(0xd6d9de, .22, .88), panel = lpSteel(0x8f939a, .46, .56), brass = lpSteel(0xc79a46, .30, .82);
  const flat = c => new THREE.MeshBasicMaterial({ color: c });
  const sides = fn => { for (const s of [-1, 1]) fn(s); };
  // ── the body: one moulding, butt to muzzle
  plate(body, 0.046, at([[-46, 28], [-38, 2], [-14, -12], [16, -12], [30, 0], [1366, 0], [1376, 12], [1370, 108], [1340, 116], [900, 136], [850, 142], [700, 154], [640, 160], [566, 166], [468, 162], [420, 172], [-20, 248], [-42, 252], [-52, 232]]));
  plate(edge, 0.040, at([[30, -6], [452, -6], [452, 2], [30, 2]]));
  sides(s => {
    const x = s * 0.0247;
    plate(deep, 0.0012, at([[936, 36], [950, 30], [1272, 30], [1284, 38], [1284, 90], [1272, 98], [950, 102], [936, 94]]), x);      // the textured fore-end panel
    for (let i = 0; i < 17; i++) for (let j = 0; j < 4; j++) bar(edge, 0.0006, 952 + i * 19 + (j % 2) * 9, 958 + i * 19 + (j % 2) * 9, 42 + j * 14, 47 + j * 14, s * 0.0255);
    plate(steel, 0.0014, at([[872, 56], [882, 50], [926, 50], [934, 58], [930, 76], [880, 78], [872, 70]]), s * 0.0248);          // the latch
    bar(deep, 0.0008, 884, 920, 60, 68, s * 0.0257);
    bits.disc(bright, 0.0066, 0.0018, s * 0.0238, Y(60), Z(1340));                                                                 // the pin by the muzzle
    bar(steel, 0.0016, -22, 22, 106, 122, s * 0.0246); bar(deep, 0.0008, -14, 14, 110, 118, s * 0.0256);                           // the sling slot in the butt
    plate(edge, 0.0010, at([[-30, 40], [-22, 36], [-30, 220], [-38, 222]]), x * 0.985);
    for (const [u, w] of [[196, 118], [430, 40], [720, 130], [860, 112]]) bits.disc(deep, 0.0030, 0.0012, s * 0.0238, Y(w), Z(u));
    plate(deep, 0.0010, at([[150, 150], [420, 118], [470, 132], [440, 146], [160, 190]]), x * 0.985);                              // the moulded hollow along the stock
    plate(steel, 0.0020, at([[548, 150], [572, 142], [590, 156], [572, 172], [556, 168]]), s * 0.0248);                            // the safety lever
    bits.disc(bright, 0.0036, 0.0016, s * 0.0258, Y(157), Z(570));
  });
  // the ejection port cover, on the right
  plate(panel, 0.0030, at([[642, 54], [826, 44], [838, 56], [838, 92], [822, 102], [660, 110], [642, 100]]), 0.0244);
  plate(bright, 0.0012, at([[668, 82], [700, 64], [748, 62], [750, 70], [812, 66], [812, 80], [750, 84], [748, 92], [668, 96]]), 0.0266);
  // ── the barrel: a bare steel tube out of the front
  tube(steel, 0.0122, 1360, 1506, 62); tube(bright, 0.0128, 1496, 1508, 62); tube(deep, 0.0088, 1507, 1510, 62);
  tube(deep, 0.0158, 1366, 1378, 62);
  // ── the pistol grip with its stippled insert, the trigger, and the steel bars to the drum
  plate(body, 0.034, at([[470, 156], [604, 154], [578, 224], [546, 262], [524, 306], [520, 386], [502, 400], [440, 394], [424, 372], [446, 300], [482, 230]]));
  sides(s => {
    plate(deep, 0.0014, at([[470, 262], [496, 252], [514, 262], [508, 300], [498, 372], [480, 384], [446, 380], [440, 362], [452, 304]]), s * 0.0181);
    for (let i = 0; i < 7; i++) plate(edge, 0.0006, at([[464 - i * 3, 276 + i * 14], [502 - i * 2, 278 + i * 14], [501 - i * 2, 281 + i * 14], [463 - i * 3, 279 + i * 14]]), s * 0.0190);
  });
  bar(steel, 0.010, 570, 712, 240, 250); bits.disc(bright, 0.0042, 0.0030, -0.0052, Y(252), Z(630)); bits.disc(bright, 0.0042, 0.0030, 0.0052, Y(252), Z(630));
  plate(bright, 0.006, at([[596, 162], [612, 162], [608, 194], [620, 216], [610, 222], [594, 194]]));
  plate(steel, 0.018, at([[498, 398], [520, 388], [712, 430], [722, 446], [704, 452], [528, 412], [504, 412]]));
  bar(bright, 0.022, 506, 530, 384, 394); plate(gpFinish(0xb2302a, .46, .1, 'polymer'), 0.012, at([[478, 400], [546, 406], [540, 420], [484, 414]]));
  plate(deep, 0.024, at([[690, 150], [712, 150], [722, 440], [700, 442]]));                                                        // the drum's back bracket
  { gpHandRing(g, -0.032, 0.036); }   // hidden: the hand is placed by it
  // ── the drum: its axis runs along the barrel, a flat textured face forward and the brass round its back edge
  bar(deep, 0.040, 722, 872, 130, 156);
  const hub = { x: 0, y: Y(292), z: Z(798) }, R = 160 * k, deepZ = 146 * k;
  const disc = (mat, r, len, z, x = 0, y = hub.y, n = 18) => { const m = gpCyl(g, mat, r, r, len, n, x, y, z); return m; };
  const loop = (mat, r, t, z) => { const m = gpMesh(g, new THREE.TorusGeometry(r, t, 5, 22), mat, 0, hub.y, z); return m; };
  gpPart(g, 'magazine', () => {
    const front = hub.z - deepZ / 2, back = hub.z + deepZ / 2;
    disc(body, R, deepZ - 0.006, hub.z); loop(body, R - 0.0030, 0.0030, front + 0.0034);
    disc(deep, R * 0.80, 0.0030, front + 0.0012); loop(edge, R * 0.80, 0.0012, front - 0.0004);
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const px = i * 0.0108 + (j % 2) * 0.0054, py = j * 0.0108, r = Math.hypot(px, py); if (r > 0.016 && r < R * 0.75) disc(edge, 0.0013, 0.0006, front - 0.0004, px, hub.y + py, 6); }
    disc(edge, 0.0122, 0.0040, front - 0.0006); disc(flat(0x050506), 0.0076, 0.0010, front - 0.0028);
    disc(steel, 0.0044, 0.0024, front - 0.0008, 0, hub.y - R * 0.64, 10);
    disc(bright, R + 0.0016, 0.0050, back - 0.0060); disc(deep, R - 0.0040, 0.0046, back - 0.0016);
    for (let i = 0; i < 26; i++) { const a = i * Math.PI * 2 / 26; disc(brass, 0.0046, 0.0052, back - 0.0108, Math.cos(a) * (R - 0.0022), hub.y + Math.sin(a) * (R - 0.0022), 8); }
    loop(steel, R - 0.0006, 0.0018, back - 0.0142);
    disc(steel, 0.0070, 0.0030, back + 0.0012);
  }, hub);
  // ── on top: the cocking hook (it is drawn back on reload) and the two tall steel sights
  gpPart(g, 'main', () => {
    plate(steel, 0.010, at([[886, 0], [888, -12], [912, -16], [918, -44], [934, -52], [950, -46], [950, -34], [936, -38], [930, -32], [932, -14], [966, -10], [968, 0]]));
  }).userData.chargingHandle = true;
  const SY = Y(-126);
  const sight = (u, base) => {                                                       // a tall A-frame with a slot through it; `u` is where the aiming point stands
    sides(s => shaped(steel, 0.0030, [[u - base, 0], [u - 12, -112], [u + 12, -112], [u + base, 0]], [[[u - base * 0.42, -18], [u - 5, -84], [u + 5, -84], [u + base * 0.42, -18]]]).position.x = s * 0.0080);
    bar(steel, 0.019, u - base, u + base, -9, 0); bar(steel, 0.019, u - 13, u + 13, -98, -88);
    sides(s => { bits.disc(deep, 0.0030, 0.0014, s * 0.0096, Y(-93), Z(u)); bits.disc(bright, 0.0050, 0.0030, s * 0.0096, Y(-12), Z(u + base * 0.55)); });
  };
  sight(1322, 40); sight(494, 50);
  plate(steel, 0.010, at([[1244, -2], [1250, -18], [1292, -22], [1296, -12], [1262, -8], [1260, 0]]));
  box(steel, 0.0022, (SY - Y(-100)), 0.0030, 0, (SY + Y(-100)) / 2, Z(1322));                        // the front post
  box(flat(0xff8a1c), 0.0024, 0.0022, 0.0032, 0, SY - 0.0008, Z(1322));
  sides(s => bar(steel, 0.0024, 1311, 1333, -138, -100, s * 0.0090));                                 // its ears
  { gpMesh(g, new THREE.TorusGeometry(0.0062, 0.0020, 6, 16), steel, 0, SY, Z(494)); }   // the rear peep
  bar(steel, 0.0050, 487, 501, -111, -98);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, SY, Z(494)), front: new THREE.Vector3(0, SY, Z(1322)) };
  g._anchorOverride = { mag: { x: 0, y: hub.y, z: hub.z }, breech: { x: 0.027, y: Y(74), z: Z(740) } };
  finish(Y(62), Z(1530), 0.030);
  g.position.set(0.118, -0.106, -0.292);                                             // held a little forward, so the drum is in view
  g.userData.hands = { front: [-0.004, -0.030, -0.182] };                            // the other hand goes under the fore-end, ahead of the drum
  return g;
}
function buildASMG9Default() { return lpRifle({ nose: -0.150, muzzle: -0.226, body: 0x23242a, panel: 0x6c6f76, accent: 0x39bdff, mag: 'stick', stock: 'wire' }).g; }
function buildCyclerDefault() { const r = lpRifle({ nose: -0.190, muzzle: -0.280, body: 0xc9cacc, panel: 0x42464c, accent: 0x39ffd0, mag: 'box', shroud: 'rings' }); for (const z of [-0.236, -0.206]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0050, 4, 8), r.M.mid); ring.geometry.rotateZ(Math.PI / 8); ring.position.set(0, 0.008, z); r.g.add(ring); } r.g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; }); return r.g; }
function buildGatecrasherDefault() { const r = lpRifle({ nose: -0.200, muzzle: -0.280, body: 0x2f2a44, panel: 0xc9cacc, accent: 0xb36bff, mag: 'box', fat: 0.014, shroud: 'rings', stock: 'frame' }); for (const s of [-1, 1]) r.plate(r.M.dark, 0.008, [[-0.312, 0.026], [-0.286, 0.050], [-0.210, 0.040], [-0.210, 0.026]], s * 0.022); r.g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; }); return r.g; }

function buildM134Default() { return lpRotary({ barrels: 6, spread: 0.034, thick: 0.0108, length: 0.290, body: 0x2f3138, accent: 0xff3a2a, rate: 12 }); }
function buildChainGunDefault() { return lpRotary({ barrels: 4, spread: 0.028, thick: 0.0130, length: 0.255, body: 0x8a7454, accent: 0xffc021, rate: 10 }); }
function buildMachineRevolverDefault() { const { g, M, box, plate } = lpRevolver({ barrel: 0.165, rounds: 6, drum: 0.032, frame: 0x34363c, tube: 0x6c6f76, trim: 'pale' });
  box(M.dark, 0.026, 0.016, 0.080, 0, 0.066, -0.008); plate(M.mid, 0.026, [[-0.180, 0.002], [-0.064, 0.002], [-0.064, -0.018], [-0.152, -0.016]]); return g; }

// Photo-reference compound default. Open frame profiles and pierced cams stay genuinely hollow.
function buildCompoundCrossbow() {
  const {g,M,box,oct,rod,finish}=lpKit();
  const metal=gpFinish(0x343d42,.38,.68,'steel'), rubber=gpFinish(0x252b2b,.76,.02,'polymer');
  const cable=gpFinish(0x151c1d,.76,0,'polymer'), lime=gpFinish(0xa3d448,.56,.02,'polymer');
  const black=gpFinish(0x25292c,.48,.10,'polymer');
  for(const m of [metal,rubber,cable,lime,black])m.flatShading=true;
  const profile=(mat,width,points,holes=[],x=0)=>{
    const shape=new THREE.Shape(points.map(([z,y])=>new THREE.Vector2(z,y)));
    for(const pts of holes)shape.holes.push(new THREE.Path(pts.map(([z,y])=>new THREE.Vector2(z,y))));
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false,curveSegments:1,steps:1});
    geo.rotateY(-Math.PI/2);geo.translate(x+width/2,0,0);
    const m=new THREE.Mesh(geo,mat);m.castShadow=true;g.add(m);return m;
  };
  const beam=(mat,r,a,b,parent=g)=>{
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,6),mat);
    parent.add(m);place(m,a,b);return m;
  };
  const up=new THREE.Vector3(0,1,0),a=new THREE.Vector3(),b=new THREE.Vector3();
  function place(m,from,to){a.set(...from);b.set(...to).sub(a);m.position.copy(a).addScaledVector(b,.5);m.scale.y=b.length();m.quaternion.setFromUnitVectors(up,b.normalize());}
  const ring=(mat,r,tube,x,y,z)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(r,tube,4,12),mat);m.position.set(x,y,z);g.add(m);return m;};
  const window=(z0,z1,y0,y1)=>[[z0+.004,y0],[z1-.004,y0],[z1,y0+.004],[z1,y1-.004],[z1-.004,y1],[z0+.004,y1],[z0,y1-.004],[z0,y0+.004]];
  profile(black,.031,[[.075,-.020],[.091,.022],[.238,.028],[.266,.012],[.268,-.067],[.244,-.069],[.112,-.039]],
    [[[.117,-.016],[.239,-.052],[.243,-.007],[.132,.001]]]).name='compound-open-stock';
  profile(rubber,.034,[[.255,.019],[.269,.012],[.272,-.068],[.261,-.071],[.255,-.060]]);
  profile(rubber,.035,[[.135,.023],[.148,.034],[.228,.038],[.242,.027],[.236,.018],[.147,.016]]);
  profile(metal,.042,[[.009,-.023],[.009,.038],[.073,.038],[.094,.021],[.087,-.026]]).name='compound-receiver';
  profile(black,.031,[[.043,-.016],[.072,-.014],[.101,-.084],[.091,-.095],[.065,-.091],[.045,-.050]]);
  profile(metal,.008,[[-.019,-.012],[-.016,-.043],[.002,-.051],[.035,-.049],[.049,-.030],[.041,-.030],[.030,-.042],[.002,-.044],[-.009,-.037],[-.011,-.012]]);
  profile(M.steel,.004,[[.020,-.018],[.026,-.019],[.023,-.035],[.015,-.039],[.016,-.033]]);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)box(rubber,.0015,.002,.023,s*.0165,-.055-i*.005,.075+i*.002);
    const slots=[];for(let i=0;i<5;i++)slots.push(window(-.225+i*.043,-.191+i*.043,-.004,.017));
    profile(metal,.004,[[-.245,-.015],[-.245,.027],[.010,.027],[.020,.014],[.007,-.019]],slots,s*.019).name='compound-slotted-rail';
    rod(M.steel,.0025,-.246,.025,.029,s*.011);
    profile(black,.004,[[-.174,-.022],[-.164,-.042],[-.042,-.045],[-.027,-.028]],[],s*.026);
    profile(metal,.003,[[-.173,.003],[-.164,.022],[-.058,.022],[-.041,.003]],
      [window(-.155,-.132,.007,.017),window(-.126,-.103,.007,.017),window(-.097,-.074,.007,.017)],s*.035).name='compound-finger-guard';
    profile(M.dark,.0015,[[.015,-.010],[.017,.023],[.062,.023],[.077,.010],[.071,-.015]],
      [window(.022,.057,.005,.015)],s*.022);
    box(rubber,.0018,.006,.021,s*.024,-.005,.037);
    box(M.mid,.003,.003,.012,s*.025,-.004,.044);
    oct(metal,.004,.004,.003,s*.025,.022,.063,0,Math.PI/2);
    for(const z of [.025,.063])oct(M.steel,.003,.003,.002,s*.022,.018,z,0,Math.PI/2);
  }
  box(rubber,.044,.016,.104,0,-.032,-.102);
  // An angled, pierced cantilever carries the rail; ring feet sit on it rather than floating over the receiver.
  for(const s of [-1,1])profile(metal,.0035,
    [[-.061,.025],[-.045,.023],[-.009,.047],[.066,.047],[.077,.034],[.094,.034],[.101,.061],[-.018,.061]],
    [[[ -.044,.033],[-.040,.030],[-.030,.037],[-.034,.041]],
      [[-.031,.043],[-.027,.039],[-.017,.046],[-.020,.050]],
      window(-.002,.022,.051,.057),window(.029,.060,.051,.057)],s*.017).name='compound-scope-bracket';
  box(metal,.032,.004,.143,0,.060,.0235).name='compound-scope-rail';
  for(let j=0;j<6;j++)box(M.dark,.035,.004,.006,0,.063,-.035+j*.022);
  const scopeY=.084;
  for(const z of [.002,.063]){
    box(metal,.024,.009,.012,0,.0655,z);
    ring(metal,.014,.0025,0,scopeY,z).name='compound-scope-clamp';
    for(const s of [-1,1])oct(M.steel,.0023,.0023,.003,s*.017,scopeY,z,0,Math.PI/2);
  }
  const tube=(mat,r0,r1,len,z)=>{
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r0,r1,len,12,1,true),mat);
    m.rotation.x=Math.PI/2;m.position.set(0,scopeY,z);g.add(m);return m;
  };
  const inner=metal.clone();inner.side=THREE.BackSide;
  const sections=[{z:.030,len:.082,r0:.013,r1:.013,mat:metal},
    {z:-.024,len:.026,r0:.013,r1:.021,mat:black},
    {z:-.046,len:.018,r0:.021,r1:.021,mat:black},
    {z:.0785,len:.015,r0:.022,r1:.013,mat:metal},
    {z:.101,len:.030,r0:.022,r1:.022,mat:black}];
  sections.forEach(({z,len,r0,r1,mat},i)=>{
    tube(mat,r0,r1,len,z).name=i===0?'compound-scope':'compound-scope-bell';
    tube(inner,r0-.002,r1-.002,len,z);
  });
  ring(rubber,.0195,.002,0,scopeY,-.056);ring(rubber,.0205,.002,0,scopeY,.117);
  const lensMat=new THREE.MeshPhysicalMaterial({color:0x94b5a5,roughness:.06,metalness:.08,
    transparent:true,opacity:.24,clearcoat:1,depthWrite:false,side:THREE.DoubleSide});
  for(const [z,r] of [[-.052,.0185],[.114,.0195]]){
    const lens=new THREE.Mesh(new THREE.CircleGeometry(r,12),lensMat);lens.position.set(0,scopeY,z);lens.name='compound-scope-lens';g.add(lens);
  }
  tube(rubber,.023,.023,.015,.094);
  for(let j=0;j<8;j++){
    const t=j*Math.PI/4;box(metal,.0024,.002,.014,Math.sin(t)*.023,scopeY+Math.cos(t)*.023,.094,0,0,-t);
  }
  oct(metal,.0075,.0075,.009,0,.100,.032,0);oct(rubber,.009,.009,.004,0,.107,.032,0);
  oct(metal,.006,.006,.008,-.017,scopeY,.032,0,Math.PI/2);oct(rubber,.007,.007,.004,-.023,scopeY,.032,0,Math.PI/2);
  g._sightLine={space:g,rear:new THREE.Vector3(0,scopeY,.128),front:new THREE.Vector3(0,scopeY,-.066)};
  // Four split reverse-draw limbs sweep back from the nose to two eccentric cam axles.
  const cams=[],strings=[];
  for(const s of [-1,1]){
    profile(metal,.012,[[-.251,.012],[-.226,.010],[-.204,.043],[-.235,.054],[-.254,.039]],
      [[[-.241,.028],[-.225,.025],[-.219,.039],[-.236,.042]]],s*.037).name='compound-open-riser';
    for(const y of [.009,.053]){
      const points=[[.040,-.241],[.070,-.233],[.107,-.211],[.136,-.175],[.151,-.133],[.146,-.112],
        [.135,-.114],[.137,-.137],[.124,-.172],[.099,-.201],[.067,-.222],[.039,-.230]];
      const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(s*x,z)));
      const geo=new THREE.ExtrudeGeometry(shape,{depth:.006,bevelEnabled:false,steps:1});
      geo.rotateX(Math.PI/2);geo.translate(0,y+.003,0);
      const m=new THREE.Mesh(geo,black);m.castShadow=true;m.name='compound-split-limb';g.add(m);
    }
    oct(metal,.0035,.0035,.056,s*.145,.031,-.118,0);
    const cam=new THREE.Group();cam.name='compound-cam';cam.position.set(s*.145,.034,-.118);g.add(cam);cams.push({cam,s});
    const rim=new THREE.Mesh(new THREE.TorusGeometry(.023,.003,4,12),metal);rim.rotation.x=Math.PI/2;cam.add(rim);
    for(let j=0;j<5;j++){
      const t=j*Math.PI*2/5;
      beam(metal,.0018,[s*.004,0,0],[Math.cos(t)*.022,0,Math.sin(t)*.022],cam);
    }
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.005,.005,.010,8),M.steel);hub.position.x=s*.004;cam.add(hub);
    // String sits above the rail; lower crossing cables do not pass through the bolt channel.
    const line=beam(cable,.00085,[s*.125,.034,-.118],[0,.034,.014]);line.name='compound-string';strings.push({line,s});
    beam(cable,.00065,[s*.145,.020,-.118],[s*.118,-.025,-.159]);
    beam(cable,.00065,[s*.118,-.025,-.159],[-s*.037,-.025,-.238]).name='compound-cross-cable';
    beam(metal,.0032,[s*.032,-.002,-.248],[s*.032,-.002,-.285]);
  }
  beam(metal,.0032,[-.032,-.002,-.285],[.032,-.002,-.285]).name='compound-stirrup';
  const makeBolt=(x,y,z,spare=false)=>{
    const from=g.children.length;
    rod(M.dark,.0021,z-.218,z,y,x);oct(M.pale,.0001,.0035,.014,x,y,z-.225,-Math.PI/2);
    for(let j=0;j<3;j++){
      const t=j*Math.PI*2/3;
      box(lime,.010,.0007,.025,x+Math.cos(t)*.004,y+Math.sin(t)*.004,z-.015,0,0,t);
    }
    const bolt=new THREE.Group();bolt.name=spare?'compound-spare-bolt':'compound-loaded-bolt';
    const kids=g.children.slice(from);kids.forEach(m=>bolt.add(m));g.add(bolt);return bolt;
  };
  const loaded=gpPart(g,'ammo',()=>makeBolt(0,.034,-.014));
  const bolt=loaded.children[0];
  box(metal,.012,.014,.113,.054,-.046,-.145);
  for(let i=0;i<3;i++)makeBolt(.049+i*.008,-.057,-.031,true);
  for(const z of [-.059,-.213])box(rubber,.038,.010,.009,.057,-.057,z);
  g.userData.hands={rear:[.004,-.043,.053],front:[-.004,-.036,-.102]};
  g.userData.skipLoadedProp=true;g._ownsReloadProps=true;
  let spent=false;
  const pose=k=>{
    for(const {cam,s} of cams)cam.rotation.y=s*(1-k)*.72;
    for(const {line,s} of strings)place(line,[s*.125,.034,-.118],[0,.034,-.118+.132*k]);
  };
  const hasBolt=()=>{const i=weaponModels.indexOf(g);return i<0?!spent:weaponAmmo[i]?.ammo>0;};
  g._onFire=()=>{spent=true;bolt.visible=false;pose(0);};
  g._tick=()=>{
    const loading=g._reloadStart&&g._reloadDur&&!g._inspectMode;
    const t=loading?Math.max(0,Math.min(1,(Date.now()-g._reloadStart)/g._reloadDur)):null;
    const ready=hasBolt();
    pose(t===null?(ready?1:0):THREE.MathUtils.smoothstep(t,.12,.52));
    bolt.visible=ready||(t!==null&&t>=.56);
    const insert=t!==null?1-THREE.MathUtils.smoothstep(t,.56,.84):0;
    bolt.position.set(0,.035*insert,.055*insert);
  };
  g._calm=()=>{spent=!hasBolt();bolt.position.set(0,0,0);bolt.visible=!spent;pose(spent?0:1);};
  pose(1);
  g.userData.hipOffset = [.07,.02,.04];   // nearer and further right, so the left arm does not hide it
  return finish(.034,-.270,.016);
}
function buildCrossbowDefault() { return buildCompoundCrossbow(); }
// 🔥 FLARE, the default model: a low-poly orange signal pistol off Andy's two pictures: the fat orange barrel on its break-open
// pin, the round-backed black grip with diamond checkering and two screws, the
// lanyard eye, and the black hammer. The hammer drops when you fire, and the barrel tips open on its pin to be reloaded.
// (The flare's skins were drawn on an older shape, buildFlare, and stay on it.)
// Positions are read off the picture with the muzzle to the LEFT: z = 0.018 + (px - 820) * k, y = -0.026 - (py - 660) * k.
function buildFlareDefault() {
  const { g, M, plate, box, rod, finish, bits, k, Z, Y, at, bar, pipe, shaped } = photoKit({ scale: 0.000155, z: [0.018, 820], y: [-0.026, 660], ahead: 1 });
  const orange = gpMatte(0xff6a1e, .42, .06), shade = gpMatte(0xd94e12, .50, .05), light = gpMatte(0xff8a3c, .38, .06);
  for (const [m, glow] of [[orange, 0x4a1600], [shade, 0x361000], [light, 0x561c00]]) m.emissive = new THREE.Color(glow);     // signal orange stays bright in shade
  const black = gpMatte(0x222226, .50, .18), rough = gpMatte(0x4a4a52, .52, .20), silver = lpSteel(0xcfd3d8, .24, .86), brass = lpSteel(0xc9a04a, .30, .82);
  const sides = fn => { for (const s of [-1, 1]) fn(s); };
  const tube = (mat, r, px0, px1, py, n = 16, x = 0) => pipe(mat, r, r, px0, px1, py, n, false, x);
  // ── the frame: one orange moulding with the trigger guard and the lanyard eye cut through it
  const oval = (cx, cy, r) => { const p = []; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; };
  shaped(orange, 0.0250, [[346, 326], [866, 326], [866, 112], [900, 108], [942, 138], [1004, 248], [1070, 296], [1150, 336], [1300, 362], [1420, 450], [1530, 540], [1640, 700], [1692, 860], [1676, 960], [1590, 1070], [1500, 1130], [1420, 1146], [1350, 1126], [1322, 1060], [1318, 990], [1292, 860], [1246, 748], [1186, 692], [1080, 678], [1006, 684], [976, 764], [900, 812], [770, 812], [684, 774], [620, 696], [606, 570], [390, 556], [348, 520]],
    [[[648, 598], [668, 572], [960, 572], [1012, 620], [1008, 712], [950, 766], [858, 792], [780, 780], [690, 722], [652, 656]], oval(1408, 1068, 46)]);
  { gpMesh(g, new THREE.TorusGeometry(46 * k, 0.0011, 5, 14), silver, 0, Y(1068), Z(1408), 0, Math.PI / 2); }
  sides(s => {
    const face = s * 0.0127;
    plate(light, 0.0008, at([[516, 364], [744, 364], [750, 372], [750, 446], [742, 452], [520, 452], [512, 444], [512, 372]]), face);      // the raised plate
    plate(orange, 0.0008, at([[524, 374], [736, 374], [738, 442], [524, 442]]), face * 1.05);
    plate(light, 0.0008, at([[552, 482], [740, 482], [750, 500], [740, 520], [552, 520], [544, 502]]), face);
    { gpMesh(g, new THREE.TorusGeometry(40 * k, 0.0006, 4, 16), light, face, Y(292), Z(940), 0, Math.PI / 2); }
    for (const [px, py] of [[404, 394], [796, 442], [1006, 442]]) { bits.disc(shade, 28 * k, 0.0008, s * 0.0124, Y(py), Z(px)); bits.disc(black, 19 * k, 0.0018, s * 0.0126, Y(py), Z(px)); }
    // the grip panel, its checkering and its screws
    plate(black, 0.0030, at([[1076, 432], [1108, 378], [1180, 348], [1262, 352], [1330, 388], [1450, 490], [1552, 620], [1608, 740], [1616, 860], [1584, 970], [1520, 1052], [1450, 1094], [1412, 1066], [1382, 1000], [1352, 880], [1296, 756], [1224, 694], [1136, 664], [1086, 636]]), s * 0.0134);
    const inside = [[1096, 440], [1186, 368], [1300, 384], [1436, 498], [1540, 636], [1590, 772], [1594, 866], [1556, 976], [1488, 1046], [1450, 1060], [1404, 990], [1368, 866], [1306, 740], [1224, 672], [1106, 624]];
    const within = (px, py) => { let hit = false; for (let i = 0, j = inside.length - 1; i < inside.length; j = i++) { const [ax, ay] = inside[i], [bx, by] = inside[j]; if ((ay > py) !== (by > py) && px < (bx - ax) * (py - ay) / (by - ay) + ax) hit = !hit; } return hit; };
    for (let row = 0; row < 17; row++) for (let col = 0; col < 14; col++) {
      const px = 1112 + col * 37 + (row % 2) * 18.5, py = 392 + row * 40;
      if (!within(px, py) || Math.hypot(px - 1240, py - 520) < 52 || Math.hypot(px - 1522, py - 872) < 52) continue;
      const stud = new THREE.Mesh(new THREE.OctahedronGeometry(0.0022, 0), rough); stud.scale.set(0.45, 1, 1); stud.position.set(s * 0.0150, Y(py), Z(px)); g.add(stud);
    }
    for (const [px, py] of [[1240, 520], [1522, 872]]) { bits.disc(black, 40 * k, 0.0014, s * 0.0148, Y(py), Z(px)); bits.disc(silver, 26 * k, 0.0014, s * 0.0158, Y(py), Z(px)); box(black, 0.0006, 0.0010, 36 * k, s * 0.0174, Y(py), Z(px), 0.6); box(black, 0.0006, 36 * k, 0.0010, s * 0.0174, Y(py), Z(px), 0.6); }
  });
  // the trigger
  plate(black, 0.0060, at([[850, 570], [896, 570], [926, 626], [936, 690], [916, 736], [878, 764], [842, 776], [842, 764], [882, 734], [906, 694], [898, 634], [868, 600]]));
  // the standing breech
  bar(orange, 0.0270, 866, 944, 150, 328); bar(orange, 0.0180, 866, 930, 104, 150);
  { gpHandRing(g, -0.026, 0.018); }   // hidden: the hand is placed by it
  // ── the barrel, which tips on its front pin to open
  const pin = { x: 0, y: Y(394), z: Z(404) };
  gpPart(g, 'main', () => {
    tube(orange, 110 * k, 60, 826, 215); tube(shade, 113 * k, 60, 74, 215);
    tube(light, 124 * k, 822, 864, 215);
    tube(black, 82 * k, 56, 62, 215); { gpMesh(g, new THREE.TorusGeometry(96 * k, 0.0014, 5, 18), orange, 0, Y(215), Z(58)); }
    bar(orange, 0.0090, 90, 420, 90, 108); bar(orange, 0.0120, 350, 820, 306, 332);
    sides(s => {
      const x = s * 110 * k;
      bar(light, 0.0010, 176, 730, 180, 188, x * 0.975); bar(light, 0.0010, 176, 730, 234, 242, x * 0.975);
      bar(light, 0.0010, 164, 176, 190, 232, x * 0.99); bar(light, 0.0010, 730, 742, 190, 232, x * 0.99);
    });
    box(black, 0.0026, 14 * k, 0.0040, 0, Y(84), Z(96));                                                         // the front bead, sat on the rib
  }, pin);
  gpPart(g, 'ammo', () => {                                                                                     // the cartridge in the breech: seen when it is open
    const shell = new THREE.Group();
    const head = new THREE.Mesh(new THREE.CylinderGeometry(82 * k, 82 * k, 0.0040, 16), brass); head.rotation.x = Math.PI / 2; head.position.set(0, Y(215), Z(868));
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(30 * k, 30 * k, 0.0050, 10), silver); cap.rotation.x = Math.PI / 2; cap.position.copy(head.position);
    shell.add(head, cap); g.add(shell);
  }, pin);
  g._parts.main.add(g._parts.ammo); g._parts.ammo.position.set(0, 0, 0); g._parts.ammo._home = g._parts.ammo.position.clone();
  // ── the hammer
  const axle = { x: 0, y: Y(268), z: Z(1030) };
  gpPart(g, 'hammer', () => {
    plate(black, 0.0100, at([[924, 130], [966, 112], [1004, 116], [1066, 102], [1140, 96], [1166, 116], [1146, 130], [1076, 130], [1032, 158], [1018, 200], [1060, 262], [1096, 298], [1056, 300], [996, 246], [950, 160]]));
    for (let i = 0; i < 4; i++) box(rough, 0.0106, 0.0012, 0.0012, 0, Y(98), Z(1090 + i * 17));
    gpMesh(g, new THREE.ConeGeometry(0.0022, 0.0070, 8), silver, 0, Y(142), Z(926), -Math.PI / 2);
  }, axle);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, Y(78), Z(902)), front: new THREE.Vector3(0, Y(78), Z(96)) };
  g._anchorOverride = { mag: { x: 0, y: Y(215), z: Z(880) }, breech: { x: 0, y: Y(215), z: Z(884) } };
  finish(Y(215), Z(30), 0.024);
  g.position.set(0.10, -0.10, -0.22);
  // the hammer drops with the shot and is thumbed back
  let shotAt = -9;
  const hammer = g._parts.hammer;
  g._shotPose = () => { shotAt = performance.now() / 1000; return g._flash; };
  g._calm = () => { shotAt = -9; hammer.rotation.x = 0; };
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    const t = performance.now() / 1000 - shotAt;
    hammer.rotation.x = t >= 0 && t < 0.55 ? -0.62 * (t < 0.05 ? t / 0.05 : 1 - _eqSm((t - 0.28) / 0.27)) : 0;
  };
  return g;
}
function buildDartGunDefault() { const { g, M, rod, oct, irons } = lpPistol({ len: 0.180, slide: 0x2f9e8f, frame: 0x2e3036, accent: 0xff981c });
  oct(M.pale, 0.016, 0.016, 0.060, 0, 0.062, -0.020); irons(0.090, 0.004, -0.044, 0.076, 0.076);   // you aim over the canister
  rod(M.brass, 0.0044, -0.168, -0.130, 0.022); const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.0064, 0), M.brass); tip.position.set(0, 0.022, -0.172); tip.userData.noSmooth = true; g.add(tip); g._flash.position.set(0, 0.022, -0.190); return g; }
// ⚡ TASER, the default model: a low-poly yellow stun pistol off Andy's photo, with no names or labels on it: a deep yellow
// body with the guard cut through it, a black wire cartridge on the nose, a black battery pack clipped under the grip, the
// safety paddle at the back, a striped hazard panel and a clear lamp under the front. A reload drops the cartridge off.
// Positions are read off the photo (muzzle to the right): z = 0.018 - (px - 610) * k, y = -0.026 - (py - 185) * k.
function buildTaserDefault() {
  const { g, M, plate, box, rod, finish, bits, k, Z, Y, at, bar, shaped } = photoKit({ scale: 0.000180, z: [0.018, 610], y: [-0.026, 185] });
  const yellow = gpMatte(0xf6d01c, .44, .05), shade = gpMatte(0xcfa90e, .52, .05), bright = gpMatte(0xffe453, .40, .05);
  for (const [m, glow] of [[yellow, 0x3e3000], [shade, 0x2c2200], [bright, 0x4c3c00]]) m.emissive = new THREE.Color(glow);
  const black = gpMatte(0x1d1e22, .50, .16), soft = gpMatte(0x34363d, .56, .14), grey = gpMatte(0x5a5d66, .50, .20), silver = lpSteel(0xcfd3d8, .24, .86);
  const clear = new THREE.MeshStandardMaterial({ color: 0xe8f4ff, roughness: .12, metalness: .1, transparent: true, opacity: .55 });
  const green = new THREE.MeshBasicMaterial({ color: 0x2fc46a });
  // ── the body, one yellow moulding
  shaped(yellow, 0.0290, [[214, 116], [250, 78], [330, 52], [460, 42], [800, 46], [1076, 60], [1076, 336], [1050, 386], [992, 394], [960, 456], [722, 452], [690, 424], [562, 352], [524, 304], [458, 298], [428, 332], [412, 402], [408, 476], [110, 414], [118, 330], [140, 250], [176, 186]],
    [[[498, 126], [690, 126], [690, 214], [668, 234], [524, 234], [480, 204], [468, 150]]]);
  for (const s of [-1, 1]) {
    plate(shade, 0.0008, at([[452, 258], [520, 236], [676, 240], [720, 118], [760, 108], [718, 262], [534, 266], [470, 290]]), s * 0.0147);          // the moulded sweep under the guard
    plate(bright, 0.0010, at([[250, 80], [466, 50], [800, 54], [800, 62], [466, 60], [256, 90]]), s * 0.0147);
    for (const px of [556, 596, 634, 668]) bar(black, 0.0010, px - 9, px + 9, 70, 92, s * 0.0148);                                                    // vent slots
    // the hazard panel: a raised yellow plate with a striped band above and below
    plate(bright, 0.0012, at([[792, 122], [988, 118], [976, 214], [776, 208]]), s * 0.0149);
    for (const [py0, py1, a, b] of [[122, 140, 790, 984], [192, 210, 780, 974]]) {
      bar(black, 0.0010, a, b, py0, py1, s * 0.0155);
      for (let i = 0; i < 6; i++) plate(yellow, 0.0008, at([[a + 12 + i * 32, py1 - 1], [a + 24 + i * 32, py0 + 1], [a + 38 + i * 32, py0 + 1], [a + 26 + i * 32, py1 - 1]]), s * 0.0161);
    }
    // the dark strip along the belly, with its little caution triangle, and the plate by the lamp
    plate(soft, 0.0012, at([[528, 290], [604, 300], [692, 352], [686, 388], [620, 356], [530, 322]]), s * 0.0149);
    plate(yellow, 0.0008, at([[540, 318], [558, 296], [572, 322]]), s * 0.0157);
    plate(soft, 0.0012, at([[796, 404], [910, 408], [906, 448], [790, 442]]), s * 0.0149); bits.disc(new THREE.MeshBasicMaterial({ color: 0xd8342a }), 0.0022, 0.0010, s * 0.0158, Y(428), Z(884));
    // the grip's black panel, notched, with two grooves
    plate(black, 0.0020, at([[300, 190], [420, 198], [402, 218], [402, 250], [356, 258], [356, 300], [334, 304], [334, 346], [354, 352], [344, 386], [324, 392], [320, 424], [196, 400], [196, 362], [214, 354], [216, 306], [194, 298], [220, 250], [256, 244], [260, 216]]), s * 0.0149);
    for (const py of [284, 326]) bar(soft, 0.0008, 238, 312, py - 4, py + 4, s * 0.0161);
    // the safety paddle
    bits.disc(black, 0.0074, 0.0018, s * 0.0152, Y(80), Z(366));
    plate(black, 0.0030, at([[342, 70], [366, 54], [390, 64], [426, 138], [412, 156], [386, 150], [354, 96]]), s * 0.0168);
    { gpMesh(g, new THREE.CylinderGeometry(0.0017, 0.0017, 0.0010, 8), green, s * 0.0150, Y(72), Z(420), 0, 0, Math.PI / 2); }
  }
  // the trigger
  shaped(black, 0.0075, [[520, 126], [578, 126], [560, 168], [566, 200], [592, 230], [552, 234], [524, 202], [514, 160]]);
  // the clear lamp under the nose
  shaped(clear, 0.0316, [[952, 322], [996, 330], [994, 440], [962, 456]]);
  bar(silver, 0.0180, 996, 1002, 352, 420);
  // ── the battery pack under the grip, with its cut-away foot
  shaped(black, 0.0340, [[108, 408], [410, 478], [396, 522], [386, 598], [364, 640], [304, 640], [294, 592], [262, 568], [224, 572], [200, 598], [204, 634], [122, 608], [86, 560], [86, 478]]);
  for (const s of [-1, 1]) {
    for (const [px0, py0] of [[138, 460], [190, 474], [248, 488]]) bar(soft, 0.0010, px0, px0 + 34, py0, py0 + 20, s * 0.0173);
    bar(silver, 0.0010, 92, 112, 546, 566, s * 0.0173); bar(silver, 0.0010, 322, 346, 596, 616, s * 0.0173);
    plate(soft, 0.0008, at([[112, 420], [404, 488], [400, 500], [108, 432]]), s * 0.0172);
  }
  // ── the sights, seated on the top
  bar(black, 0.0120, 296, 344, 40, 62); for (const x of [-0.0042, 0.0042]) bar(black, 0.0032, 300, 330, 28, 42, x);
  shaped(black, 0.0044, [[1008, 62], [1028, 34], [1050, 34], [1062, 62]]); bar(green, 0.0016, 1032, 1046, 29, 35);
  // ── the wire cartridge: it comes away on a reload
  gpPart(g, 'magazine', () => {
    shaped(black, 0.0360, [[1072, 64], [1286, 80], [1284, 250], [1264, 264], [1262, 370], [1236, 386], [1060, 380], [1062, 268], [1076, 254]]);
    for (const s of [-1, 1]) {
      bits.disc(black, 70 * k, 0.0040, s * 0.0196, Y(180), Z(1076)); bits.disc(soft, 40 * k, 0.0016, s * 0.0220, Y(180), Z(1076));
      { gpMesh(g, new THREE.CylinderGeometry(19 * k, 19 * k, 0.0012, 12), green, s * 0.0184, Y(335), Z(1112), 0, 0, Math.PI / 2); }
      plate(soft, 0.0008, at([[1150, 92], [1272, 100], [1272, 112], [1150, 106]]), s * 0.0183);
      bar(grey, 0.0010, 1068, 1258, 280, 290, s * 0.0183);
    }
    for (const py of [128, 322]) { rod(grey, 0.0070, Z(1292), Z(1280), Y(py)); rod(M.black, 0.0040, Z(1295), Z(1290), Y(py)); }
    bar(silver, 0.0100, 1212, 1250, 376, 392);
  }, { x: 0, y: Y(220), z: Z(1070) });
  { gpHandRing(g, -0.026, 0.018); }   // hidden: the hand is placed by it
  g._sightLine = { space: g, rear: new THREE.Vector3(0, Y(30), Z(315)), front: new THREE.Vector3(0, Y(30), Z(1041)) };
  g._anchorOverride = { mag: { x: 0, y: Y(230), z: Z(1170) }, breech: { x: 0, y: Y(190), z: Z(1080) } };
  finish(Y(200), Z(1312), 0.012);
  g.position.set(0.096, -0.070, -0.265);                                                        // held up and forward, clear of the hand
  return g;
}
function buildLaserPointerDefault() { const { g, M, plate, box, oct, rod, grip, finish } = lpKit(), light = lpLight(g, 0xff2a2a);
  rod(M.pale, 0.0150, -0.150, 0.070, 0.012); rod(M.dark, 0.0180, -0.166, -0.142, 0.012); light.rod(0.0070, -0.172, -0.164, 0.012); rod(M.dark, 0.0172, 0.066, 0.084, 0.012);
  for (let i = 0; i < 4; i++) rod(M.mid, 0.0162, -0.080 + i * 0.020, -0.072 + i * 0.020, 0.012); box(M.brass, 0.010, 0.008, 0.022, 0, 0.030, 0.030); grip(-0.024, 0.006);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.046, 0.066), front: new THREE.Vector3(0, 0.046, -0.150) };
  finish(0.012, -0.180, 0.004); g.position.set(0.10, -0.10, -0.22); return g; }
function buildNailGunDefault() { const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M), yellow = lpSteel(0xe0b12c, 0.46, 0.30);
  plate(yellow, 0.046, [[-0.100, -0.012], [-0.100, 0.034], [-0.080, 0.050], [0.060, 0.048], [0.082, 0.024], [0.070, -0.010]]); plate(M.dark, 0.050, [[-0.080, 0.000], [0.050, 0.000], [0.040, 0.026], [-0.068, 0.026]]);
  rod(M.steel, 0.0140, -0.132, -0.098, 0.008); rod(M.pale, 0.0170, -0.144, -0.128, 0.008); rod(M.black, 0.0050, -0.1455, -0.1435, 0.008);
  gpPart(g, 'magazine', () => { plate(M.mid, 0.020, [[-0.110, -0.010], [-0.088, -0.010], [-0.030, -0.092], [-0.056, -0.100]]); for (let i = 0; i < 6; i++) box(M.brass, 0.022, 0.0030, 0.014, 0, -0.024 - i * 0.011, -0.093 + i * 0.0092); }, { x: 0, y: -0.020, z: -0.080 });
  grip(-0.030, 0.010); bits.screws(0.0262, [[0.012, -0.076], [0.012, 0.052]], 0.0044); bits.grain(-0.030, 0.010, 0.0352);
  irons(0.072, 0.040, -0.086, 0.050, 0.046); finish(0.008, -0.158, 0.012); g.position.set(0.10, -0.10, -0.22); return g; }
// 🏹 HARPOON GUN, the default model: a low-poly air-powered arrow rifle off Andy's photo. A black bullpup stock with a
// thumb-hole grip, a fat gloss air cylinder slung under the front, two slotted rails carrying THREE arrows with broad
// three-blade heads and orange vanes, a long toothed rail on top and a tube sight with a red dot. An arrow leaves the
// rack each time you fire and comes back when you reel it in. (Its skins are drawn on an older shape, buildHarpoonGun.)
// Muzzle forward is -z.
function buildHarpoonDefault() {
  const { g, M, plate, box, oct, rod, finish } = lpKit(), bits = lpBits(g, M);
  const poly = gpMatte(0x25272b, .68, .08), deep = gpMatte(0x17181b, .72, .05), edge = gpMatte(0x3b3e44, .60, .10);
  const gloss = lpSteel(0x17181c, .15, .76), rail = lpSteel(0x24262a, .44, .55), ridge = lpSteel(0x43464d, .40, .60);
  const shaftM = lpSteel(0xa7b4c2, .26, .80), head = lpSteel(0xdde1e6, .18, .90), orange = new THREE.MeshStandardMaterial({ color: 0xf5801a, roughness: .55, metalness: .05, emissive: 0x5a2400, side: THREE.DoubleSide });
  const red = new THREE.MeshBasicMaterial({ color: 0xff3a2a });
  const sides = fn => { for (const s of [-1, 1]) fn(s); };
  const shaped = (mat, w, outline, holes = []) => {                                            // a flat part with windows cut through it; points are [z, y]
    const shape = new THREE.Shape(), draw = (path, pts) => { pts.forEach(([z, y], i) => (i ? path.lineTo(z, y) : path.moveTo(z, y))); path.closePath(); return path; };
    draw(shape, outline); for (const h of holes) shape.holes.push(draw(new THREE.Path(), h));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(w / 2, 0, 0);
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m;
  };
  const round = (mat, r0, r1, len, x, y, z, n = 14, open = false) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, len, n, 1, open), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };   // r0 is the end toward the stock
  const hoop = (mat, r, t, x, y, z, n = 14) => { const m = gpMesh(g, new THREE.TorusGeometry(r, t, 5, n), mat, x, y, z); return m; };
  // ── the air cylinder, slung under the front
  const CY = -0.016;
  round(gloss, 0.0300, 0.0300, 0.262, 0, CY, -0.158); round(gloss, 0.0300, 0.0272, 0.010, 0, CY, -0.294); hoop(gloss, 0.0222, 0.0042, 0, CY, -0.2985);
  round(deep, 0.0196, 0.0196, 0.0020, 0, CY, -0.2992); round(rail, 0.0306, 0.0306, 0.006, 0, CY, -0.272);
  // the forearm wrapped round the back of it, ribbed where the other hand holds
  plate(poly, 0.060, [[-0.112, -0.036], [-0.096, -0.050], [-0.046, -0.056], [-0.016, -0.044], [-0.016, 0.006], [-0.052, 0.012], [-0.074, -0.016], [-0.110, -0.022]]);
  sides(s => { for (let i = 0; i < 5; i++) box(edge, 0.0018, 0.020, 0.0040, s * 0.0318, -0.036, -0.082 + i * 0.011, -0.30); });
  // ── the arrow track: a spine, two slotted side plates you can see through, and the black block they come out of
  const holes = []; for (let i = 0; i < 11; i++) { const z = -0.298 + i * 0.026; holes.push([[z, 0.0455], [z + 0.009, 0.0455], [z + 0.009, 0.0535], [z, 0.0535]]); }
  shaped(rail, 0.008, [[-0.318, 0.036], [-0.318, 0.062], [0.010, 0.062], [0.010, 0.036]], holes);
  sides(s => { box(ridge, 0.0012, 0.0016, 0.318, s * 0.0046, 0.0572, -0.153); box(red, 0.0006, 0.0030, 0.030, s * 0.0046, 0.0420, -0.030); });
  const slots = []; for (let i = 0; i < 11; i++) { const z = -0.292 + i * 0.026; slots.push([[z, 0.0230], [z + 0.012, 0.0230], [z + 0.016, 0.0300], [z + 0.004, 0.0300]]); }
  sides(s => { shaped(rail, 0.0030, [[-0.330, 0.0180], [0.004, 0.0180], [0.004, 0.0345], [-0.318, 0.0345], [-0.330, 0.0270]], slots).position.x += s * 0.0128;
    box(ridge, 0.0034, 0.0012, 0.318, s * 0.0128, 0.0340, -0.157);
    for (const z of [-0.306, -0.150, -0.010]) bits.disc(ridge, 0.0030, 0.0012, s * 0.0144, 0.0262, z); });
  box(rail, 0.030, 0.004, 0.250, 0, 0.0178, -0.130);
  box(rail, 0.022, 0.010, 0.016, 0, 0.0140, -0.282); box(rail, 0.022, 0.012, 0.018, 0, 0.0130, -0.040);
  // ── the receiver behind it, and the long toothed rail on top
  plate(rail, 0.036, [[-0.012, 0.010], [-0.012, 0.050], [0.010, 0.060], [0.146, 0.060], [0.150, 0.030], [0.120, 0.010]]);
  box(rail, 0.018, 0.0060, 0.462, 0, 0.0660, -0.087); bits.teeth(ridge, 0.021, 0.0698, -0.314, 0.140, 0.0108);
  for (const z of [-0.306, -0.200, -0.090]) box(rail, 0.012, 0.008, 0.016, 0, 0.0605, z);
  // ── the stock: one moulding with the thumb hole through it, the cheek piece on top, the ridged butt pad
  shaped(poly, 0.044, [[-0.030, 0.024], [0.070, 0.028], [0.134, 0.030], [0.146, 0.052], [0.268, 0.052], [0.278, 0.042], [0.272, -0.064], [0.252, -0.074], [0.214, -0.056], [0.178, -0.064], [0.150, -0.102], [0.134, -0.118], [0.094, -0.118], [0.084, -0.106], [0.080, -0.064], [0.068, -0.026], [-0.016, -0.034], [-0.030, -0.016]],
    [[[0.112, -0.010], [0.180, -0.006], [0.204, -0.026], [0.182, -0.044], [0.156, -0.062], [0.136, -0.096], [0.124, -0.092], [0.108, -0.040]]]);
  plate(poly, 0.046, [[-0.052, -0.012], [-0.052, 0.012], [-0.028, 0.026], [-0.016, 0.026], [-0.016, -0.030]]);
  plate(edge, 0.050, [[0.146, 0.046], [0.152, 0.062], [0.176, 0.072], [0.256, 0.072], [0.270, 0.062], [0.268, 0.046]]);
  plate(deep, 0.050, [[0.270, 0.064], [0.286, 0.058], [0.292, 0.020], [0.282, -0.070], [0.268, -0.072], [0.274, 0.000]]);
  for (let i = 0; i < 10; i++) box(edge, 0.0524, 0.0030, 0.0060, 0, 0.048 - i * 0.0122, 0.2835 - Math.max(0, i - 5) * 0.0017);
  plate(deep, 0.047, [[0.090, -0.108], [0.136, -0.108], [0.134, -0.118], [0.094, -0.118]]);
  sides(s => {
    const x = s * 0.0236;
    for (let i = 0; i < 3; i++) { const z = 0.006 + i * 0.036; plate(edge, 0.0012, [[z, -0.012], [z + 0.026, 0.018], [z + 0.032, 0.018], [z + 0.006, -0.012]], x); }
    plate(deep, 0.0012, [[0.002, 0.021], [0.124, 0.022], [0.130, 0.026], [0.004, 0.025]], x);
    plate(deep, 0.0012, [[0.083, -0.050], [0.102, -0.046], [0.118, -0.100], [0.096, -0.104]], x);                              // the grip's stippled panel
    for (let i = 0; i < 5; i++) box(edge, 0.0006, 0.0016, 0.016, s * 0.0244, -0.054 - i * 0.0110, 0.0950 + i * 0.0031, -0.29);
    for (let i = 0; i < 5; i++) box(deep, 0.0012, 0.0074, 0.0110, x, 0.030 - i * 0.0150, 0.236 + i * 0.0016);                   // the row of slots by the butt
    plate(ridge, 0.0010, [[0.206, 0.040], [0.256, 0.040], [0.256, -0.050], [0.246, -0.052], [0.246, 0.030], [0.206, 0.030]], x);
    bits.disc(M.pale, 0.0078, 0.0010, s * 0.0230, 0.006, 0.150); bits.disc(deep, 0.0054, 0.0012, s * 0.0232, 0.006, 0.150);    // the badge
    for (let i = 0; i < 4; i++) box(M.pale, 0.0008, 0.0034, 0.0050, s * 0.0230, 0.0060, 0.163 + i * 0.0070);
    for (const [y, z] of [[0.012, -0.004], [-0.020, 0.086], [0.040, 0.162], [-0.050, 0.240]]) bits.screw(s * 0.0224, y, z, 0.0034);
  });
  // ── the trigger and its guard
  shaped(poly, 0.012, [[0.006, -0.028], [0.080, -0.028], [0.084, -0.060], [0.020, -0.060], [0.006, -0.046]], [[[0.014, -0.032], [0.072, -0.032], [0.076, -0.053], [0.023, -0.053], [0.014, -0.044]]]);
  plate(M.mid, 0.006, [[0.034, -0.030], [0.043, -0.030], [0.038, -0.044], [0.030, -0.050], [0.027, -0.047], [0.034, -0.040]]);
  { gpHandRing(g, -0.042, 0.050); }   // hidden: the hand is placed by it
  // ── three arrows: bottom, right, left (they go in the opposite order, so the one you can see leaves first)
  gpPart(g, 'ammo', () => {
    for (const [x, y, spin] of [[0, 0.0052, -Math.PI / 2], [0.0196, 0.0405, 0], [-0.0196, 0.0405, Math.PI]]) {
      const arrow = new THREE.Group(), add = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = true; arrow.add(m); return m; };
      const front = y < 0.02 ? -0.452 : x > 0 ? -0.428 : -0.404, back = y < 0.02 ? -0.020 : 0.006;
      add(new THREE.CylinderGeometry(0.0042, 0.0042, back - front, 8), shaftM, x, y, (front + back) / 2).rotation.x = Math.PI / 2;
      add(new THREE.CylinderGeometry(0.0054, 0.0054, 0.016, 8), ridge, x, y, front + 0.006).rotation.x = Math.PI / 2;
      add(new THREE.ConeGeometry(0.0056, 0.030, 6), head, x, y, front - 0.016).rotation.x = -Math.PI / 2;
      for (let i = 0; i < 3; i++) {                                                             // the three blades of the head, and the three vanes
        const turn = spin + i * Math.PI * 2 / 3;
        const blade = (pts, mat, thick, pz) => { const shape = new THREE.Shape(); pts.forEach(([z, r], j) => (j ? shape.lineTo(z, r) : shape.moveTo(z, r))); shape.closePath(); const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }); geo.translate(0, 0, -thick / 2); geo.rotateY(-Math.PI / 2); const m = new THREE.Mesh(geo, mat), hub = new THREE.Group(); hub.position.set(x, y, pz); hub.rotation.z = turn - Math.PI / 2; hub.add(m); arrow.add(hub); };
        blade([[-0.030, 0.002], [0.006, 0.0182], [0.010, 0.0150], [-0.004, 0.0080], [0.008, 0.0040], [0.008, 0.002]], head, 0.0012, front);
        blade([[-0.052, 0.003], [-0.040, 0.0118], [-0.020, 0.0150], [-0.004, 0.0120], [0.004, 0.003]], orange, 0.0010, back - 0.006);
      }
      add(new THREE.CylinderGeometry(0.0048, 0.0048, 0.008, 8), orange, x, y, back + 0.003).rotation.x = Math.PI / 2;
      g.add(arrow);
    }
  });
  g._parts.ammo.userData.oneByOne = true;
  // ── the sight: a tube you look through, with its two bells, turrets and mount
  const SY = 0.112, tubeM = lpSteel(0x1b1c20, .30, .66), bore = new THREE.MeshBasicMaterial({ color: 0x07080a, side: THREE.BackSide });
  for (const [r0, r1, len, z] of [[0.0188, 0.0188, 0.086, 0.068], [0.0190, 0.0214, 0.016, 0.018], [0.0214, 0.0214, 0.024, -0.002], [0.0206, 0.0190, 0.012, 0.116], [0.0206, 0.0206, 0.018, 0.131]]) round(bore, r0, r1, len, 0, SY, z, 14, true);   // black inside, so you look down it
  round(tubeM, 0.0196, 0.0196, 0.086, 0, SY, 0.068, 14, true);
  round(tubeM, 0.0198, 0.0228, 0.016, 0, SY, 0.018, 14, true); round(tubeM, 0.0228, 0.0228, 0.024, 0, SY, -0.002, 14, true); hoop(gloss, 0.0214, 0.0018, 0, SY, -0.0140);
  round(tubeM, 0.0218, 0.0198, 0.012, 0, SY, 0.116, 14, true); round(tubeM, 0.0218, 0.0218, 0.018, 0, SY, 0.131, 14, true); hoop(gloss, 0.0206, 0.0016, 0, SY, 0.1400);
  { gpMesh(g, new THREE.CircleGeometry(0.0210, 18), new THREE.MeshBasicMaterial({ color: 0x2f7fd0, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }), 0, SY, -0.010); }
  oct(tubeM, 0.0110, 0.0110, 0.015, 0, SY + 0.0268, 0.100, 0, 0); oct(ridge, 0.0128, 0.0128, 0.007, 0, SY + 0.0364, 0.100, 0, 0);
  oct(tubeM, 0.0064, 0.0064, 0.009, 0, SY + 0.0256, 0.014, 0, 0);
  oct(tubeM, 0.0092, 0.0092, 0.011, -0.0250, SY, 0.100, 0, Math.PI / 2);
  sides(s => { for (let i = 0; i < 6; i++) { box(ridge, 0.0028, 0.0140, 0.0036, s * 0.0204, SY - 0.002, 0.036 + i * 0.0080); } box(ridge, 0.0030, 0.0036, 0.052, s * 0.0200, SY + 0.0092, 0.056); });
  box(rail, 0.026, 0.0100, 0.062, 0, 0.0765, 0.062); for (const z of [0.040, 0.084]) { box(rail, 0.018, 0.016, 0.012, 0, 0.0838, z); box(ridge, 0.030, 0.006, 0.006, 0, 0.0760, z); }
  { gpMesh(g, new THREE.OctahedronGeometry(0.0017, 0), red, 0, SY, 0.004); }
  g._sightLine = { space: g, rear: new THREE.Vector3(0, SY, 0.140), front: new THREE.Vector3(0, SY, -0.012) };
  g._anchorOverride = { mag: { x: 0, y: 0.030, z: 0.010 }, breech: { x: -0.022, y: 0.040, z: 0.004 } };
  finish(0.040, -0.452, 0.024);
  g.position.y = -0.122;                                                                        // the sight stands tall: the gun rides lower
  g.userData.hands = { front: [-0.004, -0.060, -0.064] };                                       // the other hand takes the ribbed forearm
  return g;
}

// ── more of the low-poly hand weapons
function buildChainsawDefault() { const { g, M, rod, plate, box, done } = lpMelee(); const orange = lpSteel(0xe0661c, 0.42, 0.35);
  plate(M.grey, 0.014, [[-0.340, -0.018], [-0.320, -0.036], [-0.060, -0.040], [-0.060, 0.040], [-0.320, 0.036], [-0.340, 0.018]]); plate(M.dark, 0.0156, [[-0.310, -0.012], [-0.080, -0.014], [-0.080, 0.014], [-0.310, 0.012]]);
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) box(M.steel, 0.010, 0.012, 0.010, 0, s * 0.043, -0.312 + i * 0.022, s * 0.5);
  for (const y of [-0.022, 0, 0.022]) box(M.steel, 0.010, 0.010, 0.012, 0, y, -0.346, 0.6);
  plate(orange, 0.080, [[-0.062, -0.040], [-0.062, 0.030], [-0.036, 0.052], [0.080, 0.052], [0.104, 0.030], [0.104, -0.044], [0.070, -0.056], [-0.036, -0.056]]);
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) box(M.cord, 0.0016, 0.040, 0.008, s * 0.0414, -0.014, -0.020 + i * 0.022, 0.35); gpMesh(g, new THREE.CylinderGeometry(0.020, 0.020, 0.006, 8), M.dark, s * 0.0430, 0.022, 0.050, 0, 0, Math.PI / 2); }
  plate(M.dark, 0.014, [[-0.040, 0.050], [-0.026, 0.100], [0.010, 0.106], [0.030, 0.050], [0.012, 0.050], [0.000, 0.086], [-0.018, 0.084], [-0.024, 0.050]]);
  rod(M.wrap, 0.0170, 0.104, 0.236); lpBinding(g, M.cord, 0.0171, 0.110, 0.230, 0.014); plate(M.dark, 0.020, [[0.104, -0.044], [0.236, -0.020], [0.244, 0.012], [0.230, 0.014], [0.222, -0.006], [0.104, -0.026]]); return done(); }
function buildLightsabreDefault() { const { g, M, rod, box, done } = lpMelee(); const light = lpLight(g, 0x35c8ff), white = new THREE.MeshBasicMaterial({ color: 0xe8faff });
  light.rod(0.0120, -0.360, 0.040); rod(white, 0.0074, -0.372, 0.040); rod(M.steel, 0.0220, 0.038, 0.060); rod(M.dark, 0.0180, 0.060, 0.082); rod(M.wrap, 0.0170, 0.082, 0.168); for (let i = 0; i < 5; i++) rod(M.grey, 0.0186, 0.090 + i * 0.017, 0.096 + i * 0.017); rod(M.steel, 0.0200, 0.168, 0.190, 0.014); box(M.light, 0.008, 0.006, 0.016, 0, 0.020, 0.072);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; box(M.steel, 0.006, 0.006, 0.026, Math.cos(a) * 0.022, Math.sin(a) * 0.022, 0.030); } return done(); }
function buildShockBatonDefault() { const { g, M, rod, box, grip, done } = lpMelee(); const light = lpLight(g, 0x4fd0ff);
  rod(M.dark, 0.0140, -0.200, 0.040); for (let i = 0; i < 4; i++) light.rod(0.0156, -0.190 + i * 0.040, -0.180 + i * 0.040); rod(M.grey, 0.020, -0.226, -0.200); for (const s of [-1, 1]) box(M.steel, 0.006, 0.006, 0.034, s * 0.012, 0, -0.242); light.box(0.026, 0.0024, 0.0030, 0, 0, -0.252);
  grip(0.056, 0.172, 0.0156); box(M.red, 0.008, 0.006, 0.014, 0, 0.020, 0.044); return done(); }
function buildTitanHammerDefault() { const g = buildSledge(0x7a5cff); g.traverse(o => { if (o.isMesh && o.material.metalness > 0.5) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(0xffe0a8)); } }); g.scale.setScalar(1.12); return g; }
function buildVampireBladeDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee(); const black = lpSteel(0x2a232c, 0.30, 0.72), blood = lpSteel(0xb01c2a, 0.26, 0.62), light = lpLight(g, 0xff2a3a);
  lpBlade(g, black, blood, [[-0.380, 0.006, 0.004, 0.002, 0.0002], [-0.330, 0.028, 0.004, -0.022, 0.0032], [-0.260, 0.016, 0.000, -0.016, 0.0040], [-0.190, 0.032, 0.000, -0.030, 0.0040], [-0.120, 0.017, 0.000, -0.018, 0.0042], [0.040, 0.016, 0.000, -0.016, 0.0042]]);
  light.box(0.0096, 0.0034, 0.200, 0, 0.001, -0.070); for (const s of [-1, 1]) plate(black, 0.012, [[0.036, s * 0.012], [0.010, s * 0.052], [0.044, s * 0.040], [0.062, s * 0.012]]); plate(M.dark, 0.022, [[0.036, -0.018], [0.060, -0.018], [0.060, 0.018], [0.036, 0.018]]);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), light.core); gem.position.set(0, 0, 0.048); gem.scale.x = 0.9; g.add(gem); grip(0.068, 0.160, 0.0150); rod(black, 0.020, 0.172, 0.196, 0.002); return done(); }
function buildCombatAxeDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee();
  rod(M.dark, 0.0120, -0.220, 0.170); plate(M.grey, 0.022, [[-0.226, -0.014], [-0.170, -0.014], [-0.158, 0.040], [-0.138, 0.084], [-0.200, 0.096], [-0.256, 0.076], [-0.232, 0.040]]);
  plate(M.steel, 0.0120, [[-0.256, 0.076], [-0.200, 0.096], [-0.138, 0.084], [-0.146, 0.102], [-0.200, 0.116], [-0.262, 0.094]]); plate(M.grey, 0.018, [[-0.214, -0.014], [-0.180, -0.014], [-0.196, -0.064]]);
  box(M.light, 0.0240, 0.006, 0.030, 0, 0.030, -0.196); grip(0.026, 0.150, 0.0148); return done(); }
function buildBrassKnucklesDefault() { const { g, M, plate, done } = lpMelee();
  plate(M.brass, 0.078, [[-0.004, -0.044], [0.026, -0.052], [0.046, -0.040], [0.046, 0.018], [0.030, 0.026], [0.006, 0.014]]);
  for (let i = 0; i < 4; i++) { const x = -0.030 + i * 0.020; gpMesh(g, new THREE.TorusGeometry(0.0120, 0.0052, 4, 8), M.brass, x, 0.020, 0.006, Math.PI / 2); gpBox(g, M.brass, 0.010, 0.012, 0.018, x, -0.044, -0.008, 0.5); }
  return done(); }
function buildTennisRacketDefault() { const { g, M, rod, box, grip, done } = lpMelee(); const frame = lpSteel(0x2c6cc0, 0.36, 0.45);
  const head = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.0090, 4, 12), frame); head.rotation.y = Math.PI / 2; head.scale.set(1.25, 1, 1); head.position.z = -0.190; g.add(head);
  for (let i = -3; i <= 3; i++) { const o = i * 0.022, len = 2 * Math.sqrt(Math.max(0, 1 - (o / 0.082) ** 2)); box(M.steel, 0.0016, 0.0016, len * 0.100, 0, o * 0.98, -0.190); box(M.steel, 0.0016, len * 0.078, 0.0016, 0, 0, -0.190 + o * 1.2); }
  for (const s of [-1, 1]) box(frame, 0.012, 0.012, 0.104, 0, s * 0.022, -0.050, s * 0.32); rod(frame, 0.0120, -0.012, 0.062); grip(0.068, 0.200, 0.0150); rod(M.red, 0.018, 0.212, 0.226, 0.014); return done(); }
function buildFirePokerDefault() { const { g, M, rod, plate, grip, done } = lpMelee(); rod(M.dark, 0.0082, -0.280, 0.060); plate(M.dark, 0.010, [[-0.276, -0.008], [-0.330, -0.002], [-0.276, 0.008]]); plate(M.dark, 0.010, [[-0.266, 0.006], [-0.248, 0.042], [-0.276, 0.052], [-0.272, 0.040], [-0.262, 0.036], [-0.276, 0.008]]);
  for (let i = 0; i < 5; i++) rod(M.grey, 0.0102, -0.150 + i * 0.016, -0.142 + i * 0.016); grip(0.066, 0.168, 0.0132); gpMesh(g, new THREE.TorusGeometry(0.018, 0.0050, 4, 8), M.brass, 0, 0, 0.200, 0, Math.PI / 2); return done(); }
function buildCleaverDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee(); plate(M.grey, 0.0100, [[-0.210, -0.046], [-0.020, -0.046], [-0.006, -0.012], [0.030, -0.012], [0.030, 0.016], [-0.200, 0.042], [-0.218, 0.020]]); plate(M.steel, 0.0112, [[-0.208, -0.046], [-0.022, -0.046], [-0.020, -0.030], [-0.212, -0.028]]);
  gpMesh(g, new THREE.CylinderGeometry(0.010, 0.010, 0.0116, 8), M.cord, 0, 0.018, -0.180, 0, 0, Math.PI / 2);
  rod(M.dark, 0.014, 0.030, 0.056); grip(0.064, 0.160, 0.0152); for (const z of [0.088, 0.136]) box(M.brass, 0.034, 0.007, 0.007, 0, 0, z, Math.PI / 4); return done(); }
function buildPhaseBladeDefault() { const { g, M, rod, plate, grip, done } = lpMelee(); const light = lpLight(g, 0x66f0ff), glass = new THREE.MeshStandardMaterial({ color: 0x9ff6ff, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.55, flatShading: true });
  lpBlade(g, glass, glass, [[-0.380, 0.000, 0.000, 0.000, 0.0002], [-0.320, 0.020, 0.000, -0.022, 0.0036], [-0.180, 0.016, 0.000, -0.018, 0.0042], [0.036, 0.020, 0.000, -0.020, 0.0046]]); light.box(0.0040, 0.0040, 0.340, 0, 0, -0.140);
  for (const s of [-1, 1]) { plate(M.dark, 0.016, [[0.032, s * 0.014], [-0.030, s * 0.034], [-0.012, s * 0.044], [0.056, s * 0.024]]); light.box(0.0170, 0.0030, 0.040, 0, s * 0.032, 0.010, s * 0.26); } rod(M.grey, 0.022, 0.040, 0.062); grip(0.070, 0.166, 0.0146); rod(M.grey, 0.018, 0.178, 0.196, 0.008); return done(); }
function buildGravityHammerDefault() { const g = buildSledge(0xa66bff); return g; }
function buildVoltWhipDefault() { const { g, M, rod, box, grip, done } = lpMelee(); const light = lpLight(g, 0xffe14a);
  rod(M.grey, 0.020, 0.040, 0.066); grip(0.074, 0.186, 0.0160); rod(M.dark, 0.019, 0.198, 0.214, 0.012);
  let z = 0.040, x = 0, y = 0; for (let i = 0; i < 14; i++) { const nx = Math.sin(i * 0.9) * 0.040 * (i / 14), ny = -0.052 * Math.sin(i / 13 * Math.PI), nz = z - 0.028; const len = Math.hypot(nx - x, ny - y, nz - z); const seg = gpBox(g, i % 2 ? M.dark : M.grey, 0.0090, 0.0090, len + 0.004, (x + nx) / 2, (y + ny) / 2, (z + nz) / 2); seg.lookAt(nx, ny, nz); if (i % 3 === 2) { const s = gpBox(g, light.core, 0.012, 0.012, 0.008, nx, ny, nz); s.rotation.z = 0.7; } x = nx; y = ny; z = nz; }
  gpMesh(g, new THREE.OctahedronGeometry(0.014, 0), light.core, x, y, z); return done(); }
function buildKarambitDefault() { const { g, M, rod, plate, grip, done } = lpMelee(); plate(M.steel, 0.0080, [[0.040, 0.016], [-0.040, 0.030], [-0.110, 0.012], [-0.150, -0.044], [-0.104, -0.018], [-0.052, -0.004], [0.040, -0.014]]); plate(M.dark, 0.0090, [[0.020, 0.012], [-0.040, 0.020], [-0.090, 0.008], [-0.046, 0.008], [0.020, 0.002]]);
  rod(M.grey, 0.018, 0.038, 0.054); grip(0.062, 0.146, 0.0140); gpMesh(g, new THREE.TorusGeometry(0.022, 0.0065, 4, 8), M.grey, 0, 0, 0.182, 0, Math.PI / 2); return done(); }
function buildBayonetDefault() { const { g, M, rod, plate, box, grip, done } = lpMelee(); lpBlade(g, M.grey, M.steel, [[-0.330, 0.000, 0.000, 0.000, 0.0002], [-0.290, 0.012, 0.000, -0.014, 0.0032], [-0.040, 0.014, 0.000, -0.016, 0.0040], [0.032, 0.012, 0.000, -0.012, 0.0040]]); box(M.dark, 0.0092, 0.0050, 0.230, 0, 0.002, -0.130);
  plate(M.dark, 0.020, [[0.028, -0.024], [0.046, -0.024], [0.046, 0.040], [0.028, 0.040]]); gpMesh(g, new THREE.TorusGeometry(0.014, 0.0050, 4, 8), M.dark, 0, 0.048, 0.037); grip(0.062, 0.168, 0.0150); rod(M.grey, 0.017, 0.180, 0.196, 0.012); return done(); }
function buildTomahawkDefault() { const g = lpAxe({ haft: 0.290, size: 0.70, head: 0x34363c }); return g; }

// ── the low-poly utilities. Eight-sided, standing up unless said otherwise; the moving pieces keep the names the use animations look for.
function lpProp() {
  const kit = lpMelee(), { g, M } = kit;
  const can = (mat, r0, r1, h, x, y, z, rx = 0, rz = 0, sides = 8, parent = g) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, sides, 1, false, Math.PI / sides), mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; parent.add(m); return m; };
  const gem = (mat, r, x, y, z, parent = g) => { const m = gpMesh(parent, new THREE.IcosahedronGeometry(r, 0), mat, x, y, z); return m; };
  const paint = (color, rough = 0.42, metal = 0.42) => lpSteel(color, rough, metal), glow = c => new THREE.MeshBasicMaterial({ color: c });
  const end = (y = -0.12, z = -0.20, x = 0.10) => { g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; }); g._handDetailed = true; g._greebled = true; g.position.set(x, y, z); return g; };
  return { ...kit, can, gem, paint, glow, end };
}
// 💉 the Sewerum: a glass vial of green in a steel frame, with a plunger (a utility)
function buildSewerum() {
  const {g,M,can,box,glow,end}=lpProp(),lie=Math.PI/2;
  const glass=new THREE.MeshStandardMaterial({color:0xc7f4d1,transparent:true,opacity:.32,roughness:.18,metalness:.1});
  can(glass,.014,.014,.105,0,0,.010,lie);
  g._liquid=can(glow(0x56e68b),.009,.009,.100,0,0,.010,lie);
  for(const z of [-.046,.065])can(M.dark,.017,.017,.012,0,0,z,lie);
  for(const x of [-.014,.014])box(M.steel,.004,.010,.103,x,0,.010);
  can(M.steel,.003,.001,.027,0,0,-.065,lie);
  g._plunger=can(M.dark,.012,.012,.012,0,0,.083,lie);g._plunger._z0=.083;
  g._rod=can(M.steel,.003,.003,.035,0,0,.103,lie);g._rod._z0=.103;
  box(M.grey,.044,.006,.010,0,0,.119);
  for(let i=0;i<5;i++)box(M.dark,.008,.001,.002,0,.014,.045-i*.018);
  return end();
}
// a hand grenade's fuse head, lever and pin ring (the ring is `_pin`)
function lpFuse(k, y) { const { g, M, can, box } = k; can(M.grey, 0.014, 0.017, 0.018, 0, y + 0.009, 0); can(M.dark, 0.008, 0.008, 0.012, 0, y + 0.022, 0); box(M.steel, 0.010, 0.006, 0.040, 0.016, y + 0.016, 0, 0, Math.PI / 2, 0); box(M.steel, 0.006, 0.070, 0.012, 0.037, y - 0.016, 0, 0, 0, 0.16);
  const pin = gpMesh(g, new THREE.TorusGeometry(0.011, 0.0026, 4, 8), M.brass, -0.022, y + 0.020); g._pin = pin; }
function buildSmokeDefault() { const k = lpProp(), { M, can, box, paint, end } = k, body = paint(0x7d8670, 0.55, 0.30);
  can(body, 0.032, 0.032, 0.100, 0, 0, 0); for (const y of [-0.052, 0.052]) can(M.dark, 0.0345, 0.0345, 0.012, 0, y, 0); can(M.light, 0.0328, 0.0328, 0.008, 0, 0.026, 0); can(M.grey, 0.0328, 0.0328, 0.008, 0, -0.026, 0);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; box(M.cord, 0.008, 0.014, 0.002, Math.sin(a) * 0.031, 0.000, Math.cos(a) * 0.031, 0, a, 0); } lpFuse(k, 0.056); return end(); }
function buildFlashbangDefault() { const k = lpProp(), { M, can, box, end } = k; can(M.dark, 0.026, 0.026, 0.092, 0, 0, 0); for (const y of [-0.048, 0.048]) can(M.grey, 0.033, 0.033, 0.016, 0, y, 0, 0, 0, 6);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; for (const y of [-0.022, 0.002, 0.026]) box(M.cord, 0.009, 0.009, 0.002, Math.sin(a) * 0.0252, y, Math.cos(a) * 0.0252, 0, a, 0); } can(M.steel, 0.0266, 0.0266, 0.006, 0, 0.038, 0); lpFuse(k, 0.056); return end(); }
function buildStunDefault() { const k = lpProp(), { M, can, paint, end } = k, body = paint(0x34363c), light = lpLight(k.g, 0x4fd0ff); can(body, 0.028, 0.028, 0.088, 0, 0, 0); for (const y of [-0.030, 0, 0.030]) { can(light.core, 0.0292, 0.0292, 0.006, 0, y, 0); } for (const y of [-0.048, 0.048]) can(M.grey, 0.031, 0.031, 0.012, 0, y, 0); lpFuse(k, 0.054); return end(); }
function buildThermiteDefault() { const k = lpProp(), { M, can, box, paint, glow, end } = k, body = paint(0xa8421e, 0.50, 0.30); can(body, 0.030, 0.030, 0.096, 0, 0, 0); can(M.dark, 0.032, 0.032, 0.012, 0, -0.052, 0); can(M.dark, 0.032, 0.032, 0.012, 0, 0.052, 0);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; box(glow(0xffa31c), 0.008, 0.050, 0.002, Math.sin(a) * 0.0296, -0.004, Math.cos(a) * 0.0296, 0, a, 0); } lpFuse(k, 0.056); return end(); }
function buildAcidDefault() { const k = lpProp(), { M, can, gem, glow, end } = k, glass = new THREE.MeshStandardMaterial({ color: 0xbfffd0, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.42, flatShading: true });
  can(glass, 0.020, 0.040, 0.060, 0, -0.004, 0); can(glass, 0.040, 0.030, 0.020, 0, -0.044, 0); can(glow(0x5dff4a), 0.018, 0.034, 0.040, 0, -0.014, 0); can(glow(0x5dff4a), 0.034, 0.027, 0.016, 0, -0.042, 0); for (const [x, y] of [[-0.006, 0.014], [0.008, 0.004]]) gem(glow(0xc9ffb0), 0.005, x, y, 0.008);
  can(glass, 0.013, 0.016, 0.030, 0, 0.040, 0); can(M.dark, 0.017, 0.017, 0.012, 0, 0.060, 0); lpFuse(k, 0.064); return end(); }
function buildMolotovDefault() { const k = lpProp(), { M, can, box, glow, end } = k, glass = new THREE.MeshStandardMaterial({ color: 0x3f7a44, roughness: 0.10, metalness: 0.3, transparent: true, opacity: 0.66, flatShading: true });
  can(glass, 0.035, 0.035, 0.108, 0, 0, 0); can(glow(0xff9a2a), 0.030, 0.030, 0.066, 0, -0.018, 0); can(glass, 0.014, 0.030, 0.040, 0, 0.074, 0); can(glass, 0.013, 0.013, 0.026, 0, 0.106, 0); can(M.cord, 0.0358, 0.0358, 0.034, 0, -0.006, 0); can(M.brass, 0.0362, 0.0362, 0.012, 0, -0.006, 0);
  box(gpFinish(0xd8c79a, 0.9, 0, 'polymer'), 0.020, 0.040, 0.016, 0.004, 0.128, 0, 0, 0, 0.3); const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), glow(0xff7a1c)); f.position.set(0.012, 0.162, 0); f.scale.y = 1.8; k.g.add(f); const f2 = f.clone(); f2.material = glow(0xffd24a); f2.scale.set(0.55, 1.0, 0.55); f2.position.z = 0.006; k.g.add(f2); return end(-0.12, -0.18); }
function buildStimDefault() { const k = lpProp(), { g, M, can, box, glow, end } = k, glass = new THREE.MeshStandardMaterial({ color: 0xcdeeff, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.40, flatShading: true });
  const lie = Math.PI / 2; can(glass, 0.012, 0.012, 0.150, 0, 0, 0, lie);
  g._liquid = can(glow(0x2fa8ff), 0.008, 0.008, 0.100, 0, 0, 0.020, lie); g._liquid._z0 = 0.020;
  g._plunger = can(M.dark, 0.0108, 0.0108, 0.014, 0, 0, 0.086, lie); g._plunger._z0 = 0.086;
  g._rod = can(M.steel, 0.004, 0.004, 0.042, 0, 0, 0.108, lie); g._rod._z0 = 0.108; can(M.grey, 0.012, 0.012, 0.006, 0, 0, 0.130, lie);
  for (const z of [-0.074, 0.070]) can(M.grey, 0.0150, 0.0150, 0.012, 0, 0, z, lie); box(M.grey, 0.050, 0.006, 0.008, 0, 0, 0.074); can(M.grey, 0.006, 0.006, 0.016, 0, 0, -0.088, lie); can(M.steel, 0.0001, 0.0028, 0.036, 0, 0, -0.114, -lie); for (let i = 0; i < 5; i++) box(M.dark, 0.0030, 0.0014, 0.0016, 0, 0.0124, -0.046 + i * 0.022); return end(); }
function buildAdrenalineDefault() { const k = lpProp(), { M, plate, can, box, paint, glow, end } = k, red = paint(0xc22830, 0.40, 0.35);
  plate(red, 0.034, [[-0.054, -0.022], [-0.054, 0.016], [-0.040, 0.028], [0.044, 0.028], [0.056, 0.014], [0.056, -0.022], [0.044, -0.030], [-0.042, -0.030]]); for (const s of [-1, 1]) { box(M.steel, 0.002, 0.008, 0.044, s * 0.0194, 0.000, 0.000); box(M.steel, 0.002, 0.030, 0.011, s * 0.0194, 0.000, 0.000); }
  can(glow(0xffd24a), 0.009, 0.009, 0.044, 0, 0.040, 0.004, Math.PI / 2); can(M.grey, 0.012, 0.012, 0.010, 0, 0.040, 0.030, Math.PI / 2); can(M.grey, 0.012, 0.012, 0.010, 0, 0.040, -0.022, Math.PI / 2); can(M.steel, 0.0001, 0.0032, 0.038, 0, -0.002, -0.076, -Math.PI / 2); can(M.dark, 0.009, 0.009, 0.012, 0, -0.002, -0.058, Math.PI / 2); return end(); }
function buildBlinkDefault() { const k = lpProp(), { g, M, gem, glow, end } = k, shell = new THREE.MeshStandardMaterial({ color: 0x9a63ff, roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.58, flatShading: true, emissive: 0x3a1a80, emissiveIntensity: 0.6 });
  gem(shell, 0.044, 0, 0, 0); gem(glow(0xe4d2ff), 0.017, 0, 0, 0); for (const [rx, ry] of [[0.5, 0], [-0.6, 0.9]]) { gpMesh(g, new THREE.TorusGeometry(0.058, 0.0036, 4, 8), M.steel, 0, 0, 0, Math.PI / 2 + rx, ry); } return end(); }
function buildBlackHoleDefault() { const k = lpProp(), { g, M, gem, glow, end } = k; gem(new THREE.MeshBasicMaterial({ color: 0x05010a }), 0.034, 0, 0, 0); const halo = new THREE.MeshBasicMaterial({ color: 0xb36bff, transparent: true, opacity: 0.30, blending: THREE.AdditiveBlending, depthWrite: false }); gem(halo, 0.046, 0, 0, 0);
  gpMesh(g, new THREE.TorusGeometry(0.058, 0.0070, 4, 10), glow(0xff9a2a), 0, 0, 0, Math.PI / 2 - 0.35); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; gem(M.grey, 0.010, Math.cos(a) * 0.062, -Math.sin(a) * 0.022, Math.sin(a) * 0.056); } return end(); }
function buildMoonMineDefault() { const k = lpProp(), { M, can, box, gem, glow, end } = k; gem(M.grey, 0.048, 0, 0, 0); for (const [x, y, z] of [[0.034, 0.022, 0.022], [-0.030, -0.006, 0.034], [0.004, 0.040, -0.020], [-0.024, 0.026, 0.026]]) gem(M.dark, 0.012, x, y, z);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + 0.5; box(M.steel, 0.008, 0.044, 0.008, Math.cos(a) * 0.038, -0.048, Math.sin(a) * 0.038, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); can(M.dark, 0.009, 0.009, 0.006, Math.cos(a) * 0.050, -0.070, Math.sin(a) * 0.050); } can(M.dark, 0.016, 0.018, 0.012, 0, 0.048, 0); gem(glow(0xff3a2a), 0.008, 0, 0.060, 0); return end(); }
function buildLandMineDefault() { const k = lpProp(), { M, can, box, paint, glow, end } = k, olive = paint(0x5f6a44, 0.52, 0.32); can(olive, 0.056, 0.064, 0.026, 0, 0, 0, 0, 0, 10); can(M.dark, 0.040, 0.046, 0.012, 0, 0.018, 0, 0, 0, 10); can(M.grey, 0.020, 0.022, 0.010, 0, 0.029, 0); can(glow(0xff3a2a), 0.007, 0.007, 0.006, 0, 0.036, 0);
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; box(M.brass, 0.008, 0.012, 0.008, Math.cos(a) * 0.050, 0.016, Math.sin(a) * 0.050, 0, -a, 0); } const out = end(); out.rotation.x = 0.55; return out; }
function buildC4Default() { const k = lpProp(), { M, can, box, plate, glow, end } = k, clay = gpFinish(0xd8c89a, 0.85, 0, 'polymer'); clay.flatShading = true;
  for (const x of [-0.034, 0, 0.034]) box(clay, 0.030, 0.034, 0.110, x, 0, 0); for (const z of [-0.036, 0.036]) box(M.cord, 0.106, 0.038, 0.012, 0, 0, z); box(M.dark, 0.060, 0.012, 0.050, 0, 0.024, 0); box(glow(0x35ff6a), 0.030, 0.002, 0.014, 0, 0.031, -0.008); for (let i = 0; i < 3; i++) can(M.grey, 0.005, 0.005, 0.006, -0.014 + i * 0.014, 0.032, 0.014); can(glow(0xff3a2a), 0.004, 0.004, 0.006, 0.022, 0.032, -0.008);
  box(M.red, 0.004, 0.004, 0.040, -0.040, 0.024, 0.030, 0.3, 0.4, 0); box(M.dark, 0.004, 0.040, 0.004, 0.040, 0.050, -0.030); const out = end(); out.rotation.x = 0.5; return out; }
function buildClaymoreDefault() { const k = lpProp(), { M, box, plate, paint, glow, can, end } = k, olive = paint(0x5f6a44, 0.52, 0.32); for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.028; box(olive, 0.030, 0.066, 0.022, x, 0, -Math.abs(i - 2) * 0.0 + (i - 2) * (i - 2) * 0.003, 0, (i - 2) * -0.12, 0); }
  box(M.dark, 0.100, 0.008, 0.004, 0, 0.012, 0.016); box(M.brass, 0.052, 0.014, 0.003, 0, -0.008, 0.0155); for (const x of [-0.046, 0.046]) { box(M.steel, 0.006, 0.040, 0.006, x - 0.010, -0.048, 0.008, 0, 0, -0.35); box(M.steel, 0.006, 0.040, 0.006, x + 0.010, -0.048, 0.008, 0, 0, 0.35); } for (const x of [-0.030, 0.030]) can(M.dark, 0.008, 0.008, 0.016, x, 0.040, 0.004); can(glow(0xff3a2a), 0.004, 0.004, 0.004, 0, 0.036, 0.012); return end(); }
function buildBeeJarDefault() { const k = lpProp(), { M, can, box, gem, glow, end } = k, glass = new THREE.MeshStandardMaterial({ color: 0xdaf4ff, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.30, flatShading: true });
  can(glass, 0.044, 0.044, 0.088, 0, 0, 0); can(glow(0xffb31c), 0.040, 0.040, 0.018, 0, -0.034, 0); can(M.brass, 0.040, 0.040, 0.018, 0, 0.056, 0); can(M.dark, 0.030, 0.030, 0.006, 0, 0.068, 0);
  for (const [x, y, z] of [[-0.018, 0.012, 0.012], [0.020, -0.008, 0.004], [0.002, 0.026, -0.016], [0.010, 0.008, 0.022]]) { gem(glow(0xffd21c), 0.008, x, y, z); box(M.cord, 0.004, 0.012, 0.012, x, y, z); for (const s of [-1, 1]) box(glass, 0.010, 0.002, 0.008, x + s * 0.008, y + 0.007, z, 0, 0, s * 0.5); } return end(); }
function buildAmmoFountainDefault() { const k = lpProp(), { M, can, box, plate, paint, glow, end } = k, olive = paint(0x5f6a44, 0.50, 0.32);
  box(olive, 0.092, 0.052, 0.068, 0, -0.012, 0); for (const x of [-0.034, 0.034]) box(M.dark, 0.012, 0.056, 0.072, x, -0.012, 0); box(M.light, 0.030, 0.014, 0.002, 0, -0.012, 0.035);
  for (let i = 0; i < 7; i++) { const x = (i % 4 - 1.5) * 0.019 + (i > 3 ? 0.009 : 0), z = i > 3 ? -0.014 : 0.012, y = 0.030 + (i % 3) * 0.006; can(M.brass, 0.007, 0.007, 0.036, x, y, z); can(M.grey, 0.0001, 0.007, 0.016, x, y + 0.026, z); } can(M.grey, 0.006, 0.006, 0.076, 0, 0.018, 0.038, 0, Math.PI / 2); return end(); }
function buildAirBlasterDefault() { const k = lpProp(), { M, rod, plate, box, grip, paint, g, end } = k, blue = paint(0x2f7fb8, 0.42, 0.40), light = lpLight(g, 0x9fe8ff);
  rod(blue, 0.026, -0.060, 0.050); rod(M.pale || M.steel, 0.046, -0.130, -0.062, 0.030); rod(M.steel, 0.048, -0.144, -0.126); light.rod(0.030, -0.1455, -0.1440); rod(M.dark, 0.030, 0.050, 0.066); for (const z of [-0.040, 0.000, 0.030]) rod(M.grey, 0.0276, z - 0.005, z + 0.005);
  plate(M.dark, 0.026, [[0.004, -0.022], [0.034, -0.022], [0.056, -0.088], [0.028, -0.096]]); box(M.brass, 0.008, 0.020, 0.008, 0, -0.036, -0.004, 0.3); return end(-0.12, -0.20); }
function buildGrappleDefault() { const k = lpProp(), { M, rod, plate, box, can, paint, end } = k, tan = paint(0x9a815e, 0.48, 0.32);
  rod(tan, 0.022, -0.060, 0.050); rod(M.dark, 0.026, -0.080, -0.056); rod(M.grey, 0.010, -0.140, -0.078); can(M.steel, 0.0001, 0.012, 0.034, 0, 0, -0.164, -Math.PI / 2); for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + Math.PI / 2; box(M.steel, 0.006, 0.006, 0.044, Math.cos(a) * 0.022, Math.sin(a) * 0.022, -0.130, -Math.sin(a) * 0.7, Math.cos(a) * 0.7, 0); }
  can(M.dark, 0.026, 0.026, 0.040, 0, -0.034, -0.026, 0, Math.PI / 2); can(M.brass, 0.018, 0.018, 0.044, 0, -0.034, -0.026, 0, Math.PI / 2); plate(M.dark, 0.024, [[0.014, -0.018], [0.044, -0.018], [0.064, -0.082], [0.036, -0.090]]); rod(M.cord, 0.0140, 0.050, 0.066); return end(); }
function buildUAVDefault() { const k = lpProp(), { M, plate, box, can, paint, glow, end } = k, body = paint(0x55585f, 0.42, 0.50);
  plate(body, 0.090, [[-0.064, -0.030], [-0.064, 0.030], [-0.050, 0.044], [0.050, 0.044], [0.064, 0.030], [0.064, -0.030]]); box(M.cord, 0.002, 0.056, 0.092, 0, 0, 0); const face = glow(0x1cff8a);
  box(M.cord, 0.070, 0.052, 0.002, 0, 0.004, 0.0668); for (const r of [0.010, 0.020]) { gpMesh(k.g, new THREE.TorusGeometry(r, 0.0012, 3, 16), face, 0, 0.004, 0.069); } box(face, 0.024, 0.0016, 0.001, 0.012, 0.012, 0.069, 0, 0, 0.6); box(glow(0xff3a2a), 0.005, 0.005, 0.001, -0.014, -0.008, 0.069);
  can(M.dark, 0.004, 0.004, 0.060, 0.030, 0.072, -0.020); can(M.brass, 0.006, 0.006, 0.008, 0.030, 0.104, -0.020); return end(); }
function buildCarePackageDefault() { const k = lpProp(), { M, box, can, glow, end } = k, wood = M.wood;
  box(wood, 0.100, 0.080, 0.080, 0, 0, 0); for (const x of [-0.046, 0.046]) for (const z of [-0.036, 0.036]) box(M.dark, 0.014, 0.086, 0.014, x, 0, z); for (const y of [-0.038, 0.038]) { box(M.woodDark, 0.104, 0.010, 0.084, 0, y, 0); } box(M.woodDark, 0.008, 0.094, 0.002, 0, 0, 0.041, 0, 0, 0.9); box(M.light, 0.034, 0.012, 0.003, 0, 0.002, 0.043); box(M.light, 0.012, 0.034, 0.003, 0, 0.002, 0.0432);
  const chute = new THREE.MeshStandardMaterial({ color: 0xd9a23a, roughness: 0.9, flatShading: true }); const top = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2.2), chute); top.position.y = 0.074; top.scale.y = 0.6; k.g.add(top); for (const x of [-0.040, 0.040]) for (const z of [-0.026, 0.026]) box(M.cord, 0.0016, 0.052, 0.0016, x * 0.9, 0.064, z * 0.9, z * 4, 0, -x * 4); return end(); }
function buildTacNukeDefault() { const k = lpProp(), { g, M, plate, box, can, paint, glow, end } = k, shell = paint(0x3e463c, 0.55, 0.38), yellow = paint(0xe8b420, 0.5, 0.2), ink = glow(0x14130f), flat = (mat, geo, x, y, z) => { const m = gpMesh(g, geo, mat, x, y, z, -Math.PI / 2); return m; };
  plate(shell, 0.120, [[-0.042, -0.016], [-0.042, 0.006], [-0.032, 0.014], [0.034, 0.014], [0.042, 0.006], [0.042, -0.016]]); for (const x of [-0.061, 0.061]) box(M.dark, 0.008, 0.024, 0.076, x, -0.002, 0); for (const x of [-0.054, 0.054]) for (const z of [-0.036, 0.036]) can(M.brass, 0.0032, 0.0032, 0.003, x, 0.0145, z, 0, 0, 6);
  box(yellow, 0.052, 0.003, 0.052, -0.026, 0.0148, 0.002); flat(ink, new THREE.CircleGeometry(0.0046, 12), -0.026, 0.0170, 0.002); for (let i = 0; i < 3; i++) flat(ink, new THREE.RingGeometry(0.0074, 0.0215, 8, 1, Math.PI / 6 + i * Math.PI * 2 / 3, Math.PI / 3), -0.026, 0.0170, 0.002);      // (the sign for radiation)
  box(M.dark, 0.042, 0.004, 0.030, 0.030, 0.0150, 0.014); can(M.steel, 0.0125, 0.0135, 0.006, 0.030, 0.0190, 0.014, 0, 0, 12); const button = can(glow(0xff2a1c), 0.0098, 0.0104, 0.008, 0.030, 0.0245, 0.014, 0, 0, 12); g._button = button;
  box(M.dark, 0.042, 0.004, 0.022, 0.030, 0.0150, -0.024); box(glow(0x1d5a34), 0.036, 0.001, 0.016, 0.030, 0.0174, -0.024); for (let i = 0; i < 3; i++) box(glow(0x66ff9a), [0.026, 0.018, 0.022][i], 0.0006, 0.0016, 0.028 - i % 2 * 0.003, 0.0182, -0.029 + i * 0.005);
  for (let i = 0; i < 3; i++) can(glow([0xff3a2a, 0xffb020, 0x35ff6a][i]), 0.0026, 0.0026, 0.003, -0.044 + i * 0.010, 0.0155, -0.034, 0, 0, 6); can(M.dark, 0.0060, 0.0070, 0.010, -0.050, 0.018, -0.034); can(M.steel, 0.0016, 0.0022, 0.090, -0.050, 0.064, -0.038, -0.12, 0, 6); can(M.red, 0.0034, 0.0034, 0.005, -0.050, 0.110, -0.0435, -0.12, 0, 6);
  const out = end(-0.108, -0.250, 0.075); out.rotation.x = 0.72; out.userData.handsAt = [0.074, -0.030, 0.034]; return out; }

// The Mega Nuke: the same box in red, larger, with a second button under a cover and a longer aerial.
function buildMegaNukeDefault() { const g = buildTacNukeDefault(), red = lpSteel(0xa31f17, 0.45, 0.45), black = lpSteel(0x17161b, 0.5, 0.4), was = new Map([[0x3e463c, red], [0xe8b420, black]]);
  g.traverse(o => { const to = o.isMesh && o.material.metalness !== undefined && was.get(o.material.color.getHex()); if (to) o.material = to; else if (o.isMesh && o.material.color?.getHex() === 0x14130f) o.material = new THREE.MeshBasicMaterial({ color: 0xffc21a }); });
  for (let i = 0; i < 4; i++) gpBox(g, i % 2 ? black : lpSteel(0xe8b420, 0.5, 0.2), 0.030, 0.0020, 0.006, -0.045 + i * 0.030, 0.0148, 0.0345).userData.noSmooth = true; g.scale.setScalar(1.12); return g; }

// The Antimatter Bomb. Between two caps hangs a grain of it that nothing may touch: magnet rings turn round it and hold it in the middle of its glass. Its foot is at 0. Returns what turns the rings.
function antimatterBottle(k) { const { g, M, can, box, paint, glow } = k, yellow = paint(0xe8b420, 0.5, 0.2), shell = paint(0x2f3140, 0.45, 0.5), light = glow(0xb48cff), glass = new THREE.MeshStandardMaterial({ color: 0xd9ccff, roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.2, flatShading: true, depthWrite: false });
  can(shell, 0.044, 0.052, 0.016, 0, 0.008, 0, 0, 0, 10); can(yellow, 0.0452, 0.0456, 0.005, 0, 0.0185, 0, 0, 0, 10); can(M.grey, 0.036, 0.043, 0.010, 0, 0.026, 0, 0, 0, 10); can(light, 0.0312, 0.0312, 0.003, 0, 0.0325, 0, 0, 0, 12);
  for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 0.5236, x = Math.sin(a), z = Math.cos(a); box(M.dark, 0.018, 0.008, 0.026, x * 0.052, 0.004, z * 0.052, 0, a, 0); can(M.steel, 0.0028, 0.0028, 0.088, x * 0.0370, 0.075, z * 0.0370, 0, 0, 6); box(yellow, 0.007, 0.012, 0.007, x * 0.0370, 0.075, z * 0.0370, 0, a, 0); }
  can(M.grey, 0.043, 0.036, 0.010, 0, 0.123, 0, 0, 0, 10); can(light, 0.0312, 0.0312, 0.003, 0, 0.1175, 0, 0, 0, 12); can(shell, 0.038, 0.044, 0.014, 0, 0.135, 0, 0, 0, 10); gpMesh(g, new THREE.TorusGeometry(0.021, 0.0036, 5, 12, Math.PI), M.dark, 0, 0.141, 0);
  box(M.dark, 0.050, 0.016, 0.008, 0, 0.135, 0.040); box(glow(0x1c1236), 0.044, 0.011, 0.001, 0, 0.135, 0.0445); for (let i = 0; i < 5; i++) box(light, 0.0050, 0.0072, 0.0008, -0.0164 + i * 0.0082, 0.135, 0.0452); can(glow(0xff3a2a), 0.0024, 0.0024, 0.003, 0.030, 0.1435, 0.018, 0, 0, 6);
  const rings = [[0.0270, M.brass], [0.0215, M.steel], [0.0160, light]].map(([r, mat]) => gpMesh(g, new THREE.TorusGeometry(r, 0.0017, 5, 22), mat, 0, 0.075, 0));
  const core = gpMesh(g, new THREE.IcosahedronGeometry(0.0064, 1), glow(0xffffff), 0, 0.075, 0), halo = gpMesh(g, new THREE.IcosahedronGeometry(0.0122, 1), new THREE.MeshBasicMaterial({ color: 0x9a66ff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.075, 0);
  can(glass, 0.031, 0.031, 0.086, 0, 0.075, 0, 0, 0, 12);
  return now => { rings.forEach((r, i) => { r.rotation.set(now * [1.7, -1.1, 2.9][i], now * [0.9, 2.3, -1.6][i], 0); }); core.position.y = halo.position.y = 0.075 + Math.sin(now * 2.1) * 0.0016; halo.scale.setScalar(1 + 0.22 * Math.sin(now * 9) + 0.12 * Math.sin(now * 23)); }; }
function buildAntimatterPlaced() { const k = lpProp(), spin = antimatterBottle(k); k.end(0, 0, 0); k.g._tick = (dt, now) => spin(now); return k.g; }
// In your hands it is the bottle; once that stands somewhere, its keypad (which shows how much of the code is typed).
function buildAntimatterDefault() { const g = new THREE.Group(), bottle = lpProp(), pad = lpProp(), spin = antimatterBottle(bottle), { M, box, can, paint, glow } = pad, shell = paint(0x2f3140, 0.5, 0.4), key = paint(0xb9b4cc, 0.6, 0.1), digits = [];
  box(shell, 0.106, 0.014, 0.128, 0, 0, 0); for (const x of [-0.055, 0.055]) box(M.dark, 0.008, 0.018, 0.092, x, 0, 0.004); box(paint(0xe8b420, 0.5, 0.2), 0.106, 0.0145, 0.004, 0, 0, 0.058); box(glow(0x1c1236), 0.088, 0.002, 0.030, 0, 0.0075, -0.042);
  for (let i = 0; i < 5; i++) { box(glow(0x3b2a66), 0.0110, 0.0008, 0.0180, -0.034 + i * 0.017, 0.0087, -0.042); digits.push(box(glow(0xd9c2ff), 0.0095, 0.0010, 0.0160, -0.034 + i * 0.017, 0.0092, -0.042)); }
  for (let i = 0; i < 15; i++) box(i === 14 ? M.red : key, 0.0140, 0.005, 0.0130, -0.036 + i % 5 * 0.018, 0.0085, -0.010 + Math.floor(i / 5) * 0.0190); can(M.dark, 0.0050, 0.0060, 0.012, -0.044, 0.004, -0.066, Math.PI / 2, 0, 6); can(M.steel, 0.0015, 0.0020, 0.070, -0.044, 0.004, -0.104, Math.PI / 2, 0, 6);
  for (const k of [bottle, pad]) { k.end(0, 0, 0); g.add(k.g); } bottle.g.position.y = -0.092; pad.g.rotation.x = 0.72; pad.g.visible = false; g.position.set(0.075, -0.108, -0.250); g._handDetailed = g._greebled = true; g.userData.handsAt = [0.060, -0.030, 0.030];
  g._tick = (dt, now) => { const out = !!myAntimatter(), typed = window.PVP_ANTIMATTER?.typed || 0; const full = !out && (supportUses[selectedSupportIdx] > 0 || adminInfiniteAmmoActive()); bottle.g.visible = full; pad.g.visible = !full; if (full) spin(now); else digits.forEach((d, i) => { d.visible = i < typed; }); }; return g; }

// ── the last of the low-poly guns: the ones only admins and special rounds see
const lpSharp = g => { g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; }); return g; };
function buildP90SpecDefault() {
  const g = buildP90Boxy(), dark = new Map();
  g.traverse(o => { const m = o.material; if (!o.isMesh || !m || m.metalness === undefined || m.metalness < 0.5 || m.transparent) return; if (!dark.has(m)) { const c = m.clone(); c.color.multiply(new THREE.Color(0x8a8fa6)); dark.set(m, c); } o.material = dark.get(m); });
  const light = lpLight(g, 0xff3a2a); for (const s of [-1, 1]) light.box(0.0014, 0.0050, 0.110, s * 0.0292, -0.016, -0.010);
  return lpSharp(g);
}
function buildPhaseRifleDefault() {
  const r = lpRifle({ nose: -0.215, muzzle: -0.320, body: 0x2c3440, panel: 0xc9e8f0, accent: 0x66f0ff, mag: 'box', shroud: 'rings', stock: 'frame', scope: true }), { g } = r;
  const rings = [-0.262, -0.292].map(z => { const m = gpMesh(g, new THREE.TorusGeometry(0.024, 0.0040, 4, 6), r.light.core, 0, 0.008, z); return m; });
  g._tick = (dt, now) => { rings.forEach((m, i) => { m.rotation.z = now * (i ? -2.4 : 1.8); }); };
  return lpSharp(g);
}
function buildHellfireDefault() {
  const r = lpRifle({ nose: -0.205, muzzle: -0.300, body: 0x3a1c18, panel: 0xb83228, accent: 0xff6a1c, mag: 'drum', shroud: 'slots', stock: 'solid', fat: 0.012 }), { g } = r;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) r.box(r.M.brass, 0.006, 0.016, 0.008, s * 0.016, 0.032, -0.276 + i * 0.020, -0.6);
  r.light.rod(0.0105, -0.318, -0.306, 0.008);
  return lpSharp(g);
}
function buildOmegaDefault() {
  const { g, M, box, oct, rod, light } = lpPistol({ len: 0.215, slide: 0x17171c, frame: 0x2a1014, accent: 0xff2a3a });
  rod(M.dark, 0.0160, -0.196, -0.158, 0.022); light.rod(0.0092, -0.200, -0.194, 0.022);
  for (const s of [-1, 1]) { box(M.brass, 0.004, 0.006, 0.100, s * 0.0170, 0.046, -0.050); light.box(0.0030, 0.0100, 0.016, s * 0.0170, 0.022, -0.176); }
  g._flash.position.set(0, 0.022, -0.214); return lpSharp(g);
}
function buildChronoDefault() {
  const { g, M, box, oct, light } = lpPistol({ len: 0.180, slide: 0xc9a24a, frame: 0x2a2c3a, accent: 0x8a9cff });
  const face = new THREE.Group(); face.position.set(0, 0.062, -0.030); g.add(face);
  gpMesh(face, new THREE.TorusGeometry(0.022, 0.0042, 4, 8), M.brass, 0, 0, 0, 0, Math.PI / 2);
  box(M.pale, 0.004, 0.006, 0.006, 0, 0.090, -0.030);                                                    // you aim over the clock: a bead on top of it
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.094, 0.058), front: new THREE.Vector3(0, 0.094, -0.030) };
  const hands = [[0.016, 0.0028], [0.011, 0.0036]].map(([len, w]) => { const h = new THREE.Group(); face.add(h); gpBox(h, light.core, w, len, w, 0, len / 2, 0); return h; });
  g._tick = (dt, now) => { hands[0].rotation.x = -now * 2.6; hands[1].rotation.x = -now * 0.4; };
  return lpSharp(g);
}
function buildOts04Default() { const { g, M, rod, plate, box, grip, done } = lpMelee(); const black = lpSteel(0x23242a, 0.34, 0.66);
  lpBlade(g, M.grey, M.steel, [[-0.235, 0.002, 0.002, 0.001, 0.0002], [-0.200, 0.015, 0.001, -0.015, 0.0032], [-0.020, 0.016, 0.000, -0.017, 0.0040], [0.036, 0.013, 0.000, -0.013, 0.0040]]);
  plate(black, 0.028, [[0.030, -0.026], [0.052, -0.026], [0.056, 0.024], [0.030, 0.024]]); rod(black, 0.0080, 0.000, 0.032); box(M.brass, 0.010, 0.006, 0.040, 0, 0.022, 0.010); grip(0.062, 0.160, 0.0168); rod(black, 0.019, 0.172, 0.190, 0.014); return done(); }
function buildGarroteDefault() { const g = new THREE.Group(); const wood = gpFinish(0x6a421f, 0.6, 0.05, 'polymer'), steel = lpSteel(0xc3c6d0, 0.22, 0.82), brass = lpSteel(0xd0a040, 0.24, 0.80); wood.flatShading = true;
  const can = (mat, r, h, x, y, z, rz = 0) => { const m = gpCyl(g, mat, r, r, h, 8, x, y, z, Math.PI / 2, rz); return m; };
  for (const x of [-0.06, 0.06]) { can(wood, 0.0116, 0.078, x, 0, -0.04); for (const z of [-0.080, -0.062, -0.018, 0.000]) can(brass, 0.0134, 0.006, x, 0, z); }
  gpMesh(g, new THREE.CylinderGeometry(0.0020, 0.0020, 0.12, 6), steel, 0, 0, -0.04, 0, 0, Math.PI / 2); for (const x of [-0.018, 0, 0.018]) { gpMesh(g, new THREE.OctahedronGeometry(0.005, 0), steel, x, 0, -0.04); }
  return lpFinishMelee(g, 0.14, -0.12, -0.30); }
function buildTurretDefault() { const k = lpProp(), { g, M, plate, box, can, paint, glow, end } = k, olive = paint(0x5f6a44, 0.50, 0.34);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + Math.PI / 2; box(M.steel, 0.008, 0.060, 0.008, Math.cos(a) * 0.028, -0.040, Math.sin(a) * 0.028, Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); can(M.dark, 0.010, 0.010, 0.006, Math.cos(a) * 0.048, -0.068, Math.sin(a) * 0.048); }
  can(M.grey, 0.014, 0.018, 0.024, 0, -0.006, 0); plate(olive, 0.054, [[-0.040, 0.008], [-0.040, 0.044], [-0.028, 0.054], [0.034, 0.054], [0.048, 0.038], [0.048, 0.008]]);
  for (const x of [-0.016, 0.016]) { can(M.dark, 0.008, 0.008, 0.060, x, 0.028, -0.066, Math.PI / 2); can(M.steel, 0.010, 0.010, 0.010, x, 0.028, -0.096, Math.PI / 2); }
  box(M.light, 0.056, 0.006, 0.014, 0, 0.018, 0.026); const lens = gpBall(g, glow(0xff3a2a), 0.009, 0, 0.046, -0.042); g._lens = lens; return end(); }

// ── the low-poly toys
function lpThrown(make) {                                                                    // something held in the hand and thrown
  return _throwableHolder(root => { const k = lpMelee(); make({ ...k, g: root }); root.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; }); });
}
function lpFinishThrown(g) { g._greebled = true; g._handDetailed = true; g._blended = g._precisionFinish = true; return g; }
function buildSlingshotDefault() {
  return lpFinishThrown(lpThrown(({ g, M }) => {
    const add = (mat, geo, x, y, z, rz = 0, rx = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); m.castShadow = true; g.add(m); return m; };
    const oct = (r0, r1, h) => new THREE.CylinderGeometry(r0, r1, h, 8);
    add(M.wood, oct(0.012, 0.014, 0.078), 0, -0.050, 0); add(M.wrap, oct(0.0148, 0.0158, 0.044), 0, -0.058, 0); add(M.brass, oct(0.0162, 0.0150, 0.008), 0, -0.092, 0);
    for (const s of [-1, 1]) { add(M.wood, oct(0.0086, 0.0112, 0.062), s * 0.022, 0.010, 0, -s * 0.68); add(M.wood, oct(0.0076, 0.0086, 0.044), s * 0.044, 0.050, 0, -s * 0.10); add(M.brass, oct(0.0098, 0.0098, 0.008), s * 0.047, 0.070, 0, -s * 0.10);
    }
    // ── the shot: the bands run from the fork tips to the pouch, so the pouch can snap through the fork and be drawn back again
    const bands = [-1, 1].map(s => ({ s, tip: new THREE.Vector3(s * 0.047, 0.063, 0), m: add(M.red, new THREE.BoxGeometry(0.0040, 0.0040, 1), 0, 0, 0) }));
    const pouch = add(M.woodDark, new THREE.BoxGeometry(0.022, 0.016, 0.006), 0, 0, 0), stone = add(M.steel, new THREE.IcosahedronGeometry(0.0105, 0), 0, 0, 0);
    const end = new THREE.Vector3(), run = new THREE.Vector3(), along = new THREE.Vector3(0, 0, 1);
    const set = z => {                                                                   // z of the pouch: 0.064 held, + drawn, - let fly
      const y = 0.033 - (z - 0.064) * 0.12;
      pouch.position.set(0, y, z); stone.position.set(0, y + 0.001, z - 0.009);
      for (const b of bands) {
        end.set(b.s * 0.009, y, z); run.copy(end).sub(b.tip);
        b.m.position.copy(b.tip).addScaledVector(run, 0.5); b.m.scale.z = run.length(); b.m.quaternion.setFromUnitVectors(along, run.normalize());
      }
    };
    const SLING_SHOT_MS = 170;                                                            // (it fires every 50 ms: a held trigger pumps it steadily)
    let from = -1e9;
    const rest = () => { stone.visible = true; set(0.064); };
    rest();
    g._onFire = () => { const now = performance.now(); if (now - from >= SLING_SHOT_MS) from = now; };
    g._tick = () => {
      const t = performance.now() - from;
      if (t >= SLING_SHOT_MS) { if (!stone.visible || pouch.position.z !== 0.064) rest(); return; }
      stone.visible = t >= 62;                                                           // gone with the shot, a new one in as the hand comes back
      if (t < 24) set(0.064 - 0.122 * (t / 24));                                          // snap
      else if (t < 62) set(-0.040 - 0.018 * Math.cos((t - 24) / 38 * Math.PI * 3));       // twang
      else if (t < 122) { const u = (t - 62) / 60; set(-0.022 + 0.140 * u * (2 - u)); }   // draw
      else set(0.118 - 0.054 * ((t - 122) / (SLING_SHOT_MS - 122)));                      // settle
    };
    g._calm = () => { from = -1e9; rest(); };
  }));
}
function buildTrafficConeDefault() {
  return lpFinishThrown(lpThrown(({ g, M }) => {
    const orange = lpSteel(0xf26a14, 0.55, 0.15), white = gpFinish(0xf0f0ea, 0.7, 0, 'polymer'); white.flatShading = true;
    const cone = new THREE.Group(); cone.rotation.set(-0.45, 0, 0.25); g.add(cone);
    const add = (mat, geo, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; cone.add(m); return m; };
    add(M.dark, new THREE.BoxGeometry(0.104, 0.012, 0.104), -0.068); add(orange, new THREE.CylinderGeometry(0.036, 0.044, 0.014, 8), -0.055);
    const slice = (mat, r0, r1, h, y) => add(mat, new THREE.CylinderGeometry(r1, r0, h, 8), y);
    slice(orange, 0.040, 0.031, 0.032, -0.032); slice(white, 0.0312, 0.0244, 0.025, -0.0035); slice(orange, 0.0240, 0.0176, 0.024, 0.021); slice(white, 0.0178, 0.0128, 0.019, 0.0425); slice(orange, 0.0124, 0.0070, 0.024, 0.064); add(M.dark, new THREE.CylinderGeometry(0.0072, 0.0072, 0.005, 8), 0.0785);
  }));
}
function buildCreamPieDefault() {
  return lpFinishThrown(lpThrown(({ g, M }) => {
    const tin = lpSteel(0xc3c6d0, 0.28, 0.72), crust = gpFinish(0xd49a4a, 0.85, 0, 'polymer'), cream = gpFinish(0xfff6e6, 0.6, 0, 'polymer'); crust.flatShading = cream.flatShading = true;
    const pie = new THREE.Group(); pie.rotation.set(0.42, 0, 0); g.add(pie);
    const add = (mat, geo, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; pie.add(m); return m; };
    add(tin, new THREE.CylinderGeometry(0.076, 0.056, 0.026, 10), 0, -0.012, 0); add(crust, new THREE.TorusGeometry(0.068, 0.012, 4, 10), 0, 0.004, 0).rotation.x = Math.PI / 2;
    add(cream, new THREE.CylinderGeometry(0.046, 0.064, 0.022, 10), 0, 0.012, 0);
    for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; add(cream, new THREE.IcosahedronGeometry(0.017, 0), Math.cos(a) * 0.038, 0.024, Math.sin(a) * 0.038); }
    add(cream, new THREE.IcosahedronGeometry(0.024, 0), 0, 0.032, 0); add(M.red, new THREE.IcosahedronGeometry(0.012, 0), 0, 0.058, 0); add(M.dark, new THREE.CylinderGeometry(0.0010, 0.0010, 0.018, 5), 0.004, 0.072, 0).rotation.z = -0.5;
  }));
}
function buildBoombowDefault() {
  // 🏹 A takedown recurve off Andy's photo: a sand-coloured riser with a black moulded grip, two black limbs bolted into its pockets and
  // flicked forward at the tips, a dark string, and the explosive arrow on the shelf. It rests unstrung of tension; a shot snaps it back
  // and lets fly (g._bowRig, driven by updateBowDraw).
  // Read off the side-on photo (target to its right): z = -0.056 + (165 - px) * 0.0006, y = -0.006 + (578 - py) * 0.00041.
  const { g, M, plate, box, oct, rod, finish } = lpKit(), bits = lpBits(g, M);
  const sand = gpMatte(0xf0dab0, 0.58, 0.08), limbBlack = gpMatte(0x222327, 0.36, 0.16), edge = gpMatte(0xb99a6c, 0.62, 0.04), cord = gpMatte(0x34363b, 0.8, 0), red = gpMatte(0xc0282e, 0.5, 0.05);
  const Z = px => -0.056 + (165 - px) * 0.0006, Y = py => -0.006 + (578 - py) * 0.00041;
  const riser = (mat, width, pts, x = 0) => plate(mat, width, pts.map(([px, py]) => [Z(px), Y(py)]), x);
  // ── the riser: two limb pockets, the sight window (set to one side, so the arrow passes it), the shelf and the grip
  riser(sand, 0.023, [[150, 418], [168, 416], [187, 446], [191, 503], [176, 522], [150, 515], [145, 470]]);
  riser(sand, 0.010, [[149, 505], [176, 510], [172, 538], [167, 560], [169, 592], [150, 592], [147, 540]], 0.013);
  riser(sand, 0.022, [[146, 586], [179, 586], [181, 616], [150, 620]]);
  riser(sand, 0.017, [[150, 614], [178, 614], [185, 640], [181, 698], [160, 708], [152, 690]]);
  riser(sand, 0.023, [[150, 696], [182, 695], [177, 744], [192, 770], [191, 814], [173, 842], [156, 846], [145, 830], [150, 760]]);
  riser(M.black, 0.027, [[149, 606], [168, 612], [172, 638], [166, 668], [152, 690], [137, 697], [131, 684], [144, 668], [150, 646], [145, 622]]);
  for (const [px, py] of [[174, 468], [172, 808]]) for (const s of [-1, 1]) {                       // the limb bolts: a steel washer, a black knob
    bits.disc(M.pale, 0.0090, 0.0022, s * 0.0124, Y(py), Z(px)); bits.disc(M.black, 0.0066, 0.0050, s * 0.0132, Y(py), Z(px)); bits.disc(M.steel, 0.0022, 0.0010, s * 0.0182, Y(py), Z(px));
  }
  for (const s of [-1, 1]) {
    bits.screw(s * 0.0122, Y(733), Z(164), 0.0048); bits.screw(s * 0.0100, Y(603), Z(162), 0.0046);
    box(M.black, 0.0012, 0.0090, 0.0095, 0.013 + s * 0.0068, Y(537), Z(160)); box(M.black, 0.0012, 0.0140, 0.0070, 0.013 + s * 0.0068, Y(563), Z(158));
    box(M.black, 0.0012, 0.0110, 0.0165, s * 0.0121, Y(713), Z(167), 0.12); box(M.pale, 0.0006, 0.0022, 0.0110, s * 0.0130, Y(713), Z(167), 0.12);
    bits.disc(M.steel, 0.0028, 0.0012, s * 0.0118, Y(497), Z(158)); bits.disc(M.steel, 0.0028, 0.0012, s * 0.0118, Y(776), Z(158));
  }
  // ── the limbs: flat black blades that thin toward the tips, with a wood-coloured laminate edge down each side
  const quad = (pos, a, b, c, d, mid) => {                                                       // wound to face away from `mid`
    const n = b.clone().sub(a).cross(c.clone().sub(a)), out = a.clone().add(c).multiplyScalar(0.5).sub(mid);
    for (const v of (n.dot(out) >= 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c])) pos.push(v.x, v.y, v.z);
  };
  const mesh = (mat, pos) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m;
  };
  const limb = path => {
    const first = g.children.length;
    const wide = [0.027, 0.027, 0.025, 0.022, 0.019, 0.016, 0.013, 0.011, 0.009, 0.005], deep = [0.0105, 0.0100, 0.0092, 0.0084, 0.0076, 0.0070, 0.0066, 0.0064, 0.0060, 0.0040];
    const pts = path.map(([px, py]) => new THREE.Vector3(0, Y(py), Z(px)));
    const nodes = pts.map((p, i) => {
      const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
      const n = new THREE.Vector3(0, -t.z, t.y); if (n.z < 0) n.negate();                         // n: toward the archer
      const at = (x, d) => p.clone().addScaledVector(n, d).setX(x);
      return { p, n, at, w: wide[i], d: deep[i] };
    });
    const corners = q => [q.at(-q.w / 2, q.d / 2), q.at(q.w / 2, q.d / 2), q.at(q.w / 2, -q.d / 2), q.at(-q.w / 2, -q.d / 2)];
    const body = [], lam = [];
    for (let i = 0; i + 1 < nodes.length; i++) {
      const a = corners(nodes[i]), b = corners(nodes[i + 1]), mid = nodes[i].p.clone().add(nodes[i + 1].p).multiplyScalar(0.5);
      for (let e = 0; e < 4; e++) quad(body, a[e], a[(e + 1) % 4], b[(e + 1) % 4], b[e], mid);
      if (i === 0) quad(body, a[0], a[1], a[2], a[3], nodes[1].p);
      if (i + 2 === nodes.length) quad(body, b[0], b[1], b[2], b[3], nodes[i].p);
      if (i < nodes.length - 2) for (const s of [-1, 1]) {                                        // the laminate edge, just proud of the side
        const A = nodes[i], B = nodes[i + 1], xa = s * (A.w / 2 + 0.0004), xb = s * (B.w / 2 + 0.0004);
        quad(lam, A.at(xa, -A.d * 0.12), A.at(xa, -A.d * 0.46), B.at(xb, -B.d * 0.46), B.at(xb, -B.d * 0.12), mid);
      }
    }
    mesh(limbBlack, body); mesh(edge, lam);
    const end = nodes[nodes.length - 1], before = nodes[nodes.length - 2];                         // the tip: a black horn with a groove for the string
    box(M.black, 0.0090, 0.0070, 0.0100, 0, before.p.y + (end.p.y - before.p.y) * 0.55, before.p.z + (end.p.z - before.p.z) * 0.55);
    const root = pts[0], flexing = new THREE.Group(); flexing.position.copy(root);                 // the whole blade bends from its pocket
    for (const part of g.children.slice(first)) { part.position.sub(root); flexing.add(part); }
    g.add(flexing); return flexing;
  };
  const top = [[167, 462], [166, 425], [160, 370], [148, 305], [130, 240], [111, 175], [97, 115], [92, 75], [96, 45], [109, 18]];
  const foot = [[165, 800], [162, 845], [151, 905], [133, 975], [110, 1050], [91, 1120], [82, 1175], [84, 1215], [92, 1240], [107, 1263]];
  const blades = [limb(top), limb(foot)];
  // ── the string, from both tips to the nock
  const strings = [[95, 52], [85, 1222]].map(([px, py]) => {
    const m = gpMesh(g, new THREE.BoxGeometry(0.0022, 1, 0.0022), cord);
    return { m, tip: new THREE.Vector3(0, Y(py), Z(px) + 0.004) };
  });
  const nocking = box(M.brass, 0.0044, 0.0110, 0.0044, 0, 0, 0);
  // ── the explosive arrow: its parts are marked, so a shot takes the whole arrow with it
  const before = g.children.length;
  rod(M.pale, 0.0036, -0.200, 0.064, 0.000); oct(M.dark, 0.0130, 0.0130, 0.026, 0, 0, -0.212); oct(red, 0.0001, 0.0132, 0.032, 0, 0, -0.241, -Math.PI / 2); rod(M.black, 0.0138, -0.203, -0.198, 0.000);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + Math.PI / 2; box(red, 0.0140, 0.0014, 0.038, Math.cos(a) * 0.0070, Math.sin(a) * 0.0070, 0.036, 0, 0, a); }
  const arrow = g.children.slice(before);
  for (const part of arrow) part.userData.nockedArrow = true;
  // ── the draw: 0 is the bow at rest, 1 is full draw. The limbs give, the string comes back to a point, the arrow comes with it.
  const REST = -0.007, FULL = 0.074, drawnAt = arrow.map(part => part.position.z), up = new THREE.Vector3(0, 1, 0);
  const rig = { travel: FULL - REST, k: 0, set(k) {
    rig.k = k;
    const nock = new THREE.Vector3(0, 0, REST + rig.travel * k);
    blades.forEach((blade, i) => { blade.rotation.x = (i ? -1 : 1) * 0.11 * k; });
    strings.forEach((s, i) => {
      const tip = s.tip.clone().sub(blades[i].position).applyEuler(blades[i].rotation).add(blades[i].position), run = nock.clone().sub(tip);
      s.m.position.copy(tip).addScaledVector(run, 0.5); s.m.scale.y = run.length(); s.m.quaternion.setFromUnitVectors(up, run.normalize());
    });
    nocking.position.z = nock.z - 0.0005;
    arrow.forEach((part, i) => { part.position.z = drawnAt[i] - (FULL - 0.006) + nock.z; });          // (the arrow was laid out with its nock at 0.068)
  } };
  rig.set(0); g._bowRig = rig;
  gpHandRing(g, Y(645), -0.050);   // hidden: marks where the grip is
  g._anchorOverride = { breech: { x: 0.006, y: 0.004, z: -0.080 } };                              // a fresh arrow arrives on the shelf
  g._sightLine = { space: g, rear: new THREE.Vector3(0.030, 0.034, 0.050), front: new THREE.Vector3(0.030, 0.034, -0.180) };
  return finish(0.000, -0.262, 0.012);
}
function buildBaguetteDefault() { const { g, M, rod, box, done } = lpMelee(); const crust = gpFinish(0xc9822c, 0.75, 0, 'polymer'), crumb = gpFinish(0xf0cc88, 0.85, 0, 'polymer'); crust.flatShading = crumb.flatShading = true;
  rod(crust, 0.012, -0.286, -0.240, 0.030, 1.15); rod(crust, 0.030, -0.240, -0.170, 0.040, 1.15); rod(crust, 0.040, -0.170, 0.070, 0.040, 1.15); rod(crust, 0.040, 0.070, 0.170, 0.031, 1.15); rod(crust, 0.031, 0.170, 0.250, 0.022, 1.15); rod(crust, 0.022, 0.250, 0.284, 0.009, 1.15);
  for (let i = 0; i < 5; i++) box(crumb, 0.052, 0.006, 0.018, 0.002, 0.0376, -0.150 + i * 0.062, 0, 0.62, 0); return done(); }

// ── low-poly: the paired and the unusual
function buildTwinBurstDefault() {
  const { g, M, plate, box, rod } = lpPistol({ len: 0.200, slide: 0xc9cacc, frame: 0x2e3036, accent: 0xff5a3a });
  plate(M.dark, 0.026, [[-0.148, -0.012], [-0.040, -0.012], [-0.040, -0.034], [-0.132, -0.032]]); rod(M.steel, 0.0070, -0.162, -0.146, -0.022); rod(M.black, 0.0040, -0.1632, -0.1612, -0.022);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(M.brass, 0.0016, 0.010, 0.006, s * 0.0142, -0.023, -0.116 + i * 0.020);
  g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; }); g._shotPose = () => g._flash; return g;
}
function buildGunslingerDefault() {
  // a revolver shotgun: the snub frame blown up with a fat drum of brass shells, a wide barrel and a wood forend
  const { g, M, plate, oct, rod } = lpRevolver({ barrel: 0.150, rounds: 6, drum: 0.040, frame: 0x42464c, tube: 0x6d7077, wood: 0x8c5a30, rib: false });
  const steel = lpSteel(0x55585f, 0.30, 0.76), grain = gpFinish(0x8c5a30, 0.55, 0.05, 'polymer'); grain.flatShading = true;
  rod(steel, 0.0215, -0.196, -0.040, 0.030); rod(M.pale, 0.0245, -0.202, -0.186, 0.030); rod(M.black, 0.0152, -0.2034, -0.201, 0.030);
  rod(M.brass, 0.0232, -0.064, -0.052, 0.030);
  plate(grain, 0.040, [[-0.166, 0.012], [-0.076, 0.012], [-0.070, -0.004], [-0.084, -0.020], [-0.158, -0.020], [-0.172, -0.004]]);
  for (let i = 0; i < 3; i++) plate(M.black, 0.042, [[-0.150 + i * 0.024, -0.018], [-0.140 + i * 0.024, -0.018], [-0.140 + i * 0.024, 0.006], [-0.150 + i * 0.024, 0.006]]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 2, shell = oct(M.brass, 0.0105, 0.0105, 0.006, Math.cos(a) * 0.026, 0.014 + Math.sin(a) * 0.026, 0.033); if (shell) g._parts.main.attach(shell); }
  oct(M.brass, 0.0052, 0.0052, 0.008, 0, 0.056, -0.190);
  g._flash.position.set(0, 0.030, -0.226); g._kickZ = 0.034;
  return g;
}
function buildGravityCannonDefault() {
  const g = buildGravityDefault(), spin = [];
  for (const [r, z] of [[0.062, -0.104], [0.052, -0.176]]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0050, 4, 6), new THREE.MeshBasicMaterial({ color: 0xc9a0ff })); ring.position.set(0, 0.012, z); ring.userData.noSmooth = true; g.add(ring); spin.push(ring); }
  const inner = g._tick;
  g._tick = (dt, now) => { if (inner) inner(dt, now); spin.forEach((m, i) => { m.rotation.z = now * (i ? -3.0 : 2.2); }); };
  return g;
}
function buildJavelinDefault() {
  const { g, M, plate, box, oct, rod, grip, finish } = lpKit(), bits = lpBits(g, M), olive = lpSteel(0x65704a, 0.46, 0.38), light = lpLight(g, 0xff981c), red = gpFinish(0xc0282e, 0.5, 0.05, 'polymer');
  plate(olive, 0.092, [[-0.150, -0.050], [-0.150, 0.006], [-0.128, 0.022], [0.110, 0.022], [0.132, 0.000], [0.124, -0.052]]);
  for (let i = 0; i < 3; i++) for (const x of [-0.023, 0.023]) { const z = -0.092 + i * 0.066; oct(M.dark, 0.0215, 0.0215, 0.052, x, 0.046, z, 0); oct(M.mid, 0.0232, 0.0232, 0.008, x, 0.070, z, 0); oct(M.black, 0.0150, 0.0150, 0.002, x, 0.0746, z, 0); oct(red, 0.0001, 0.0110, 0.018, x, 0.080, z, 0); }
  for (const s of [-1, 1]) { light.box(0.0016, 0.0060, 0.110, s * 0.0478, -0.010, -0.040); for (let i = 0; i < 3; i++) box(M.black, 0.0016, 0.028, 0.010, s * 0.0476, -0.024, 0.040 + i * 0.026, 0.4); }
  grip(-0.074, 0.030);
  plate(M.black, 0.030, [[-0.112, -0.050], [-0.074, -0.050], [-0.078, -0.112], [-0.104, -0.112]]);
  plate(M.black, 0.060, [[0.122, 0.000], [0.180, -0.006], [0.192, -0.070], [0.168, -0.072], [0.122, -0.040]]);
  bits.screws(0.0482, [[0.004, -0.120], [0.004, 0.100], [-0.038, -0.126]], 0.0050);
  g._sightLine = { space: g, rear: new THREE.Vector3(0.062, 0.050, 0.100), front: new THREE.Vector3(0.062, 0.050, -0.140) };
  finish(0.080, -0.092, 0.020); g.userData.verticalLaunchCells = 6; return g;
}
function buildNunchucksDefault() { const { g, M, done } = lpMelee();
  const can = (mat, r0, r1, h, x, y, z) => { const m = gpCyl(g, mat, r1, r0, h, 8, x, y, z, -Math.PI / 2); return m; };
  for (const x of [-0.055, 0.055]) { can(M.woodDark, 0.0136, 0.0116, 0.190, x, 0, 0.000); for (const z of [-0.090, -0.068, 0.088]) can(M.brass, 0.0142, 0.0142, 0.007, x, 0, z); can(M.wrap, 0.0148, 0.0142, 0.074, x, 0, 0.036); can(M.grey, 0.0100, 0.0070, 0.012, x, 0, -0.101); }
  for (let i = 0; i < 9; i++) { const t = i / 8, x = -0.055 + 0.110 * t, z = -0.108 - Math.sin(t * Math.PI) * 0.040; gpMesh(g, new THREE.TorusGeometry(0.0082, 0.0026, 4, 6), M.steel, x, 0, z, i % 2 ? Math.PI / 2 : 0, 0, i % 2 ? 0 : Math.PI / 2 - Math.cos(t * Math.PI) * 0.9); }
  return done(); }
// A faceted body through a row of cross-sections along a gun. Each section is [z, half width, bottom, top, corner cut].
function lpLoft(g, mat, sections) {
  const rings = sections.map(([z, w, y0, y1, c]) => [[-w + c, y1], [w - c, y1], [w, y1 - c], [w, y0 + c], [w - c, y0], [-w + c, y0], [-w, y0 + c], [-w, y1 - c]].map(([x, y]) => [x, y, z]));
  const pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c), last = rings[rings.length - 1];
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 8; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % 8], c = rings[i + 1][(k + 1) % 8], d = rings[i + 1][k];
    tri(a, c, b); tri(a, d, c);
  }
  for (let k = 1; k < 7; k++) { tri(rings[0][0], rings[0][k], rings[0][k + 1]); tri(last[0], last[k + 1], last[k]); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m;
}
// The marker's purple block camo with the orange splash toward the back, painted once. Across is nose to tail.
let _paintCamo = null;
function paintCamoTexture() {
  if (_paintCamo) return _paintCamo;
  const c = document.createElement('canvas'); c.width = 384; c.height = 64;
  const x = c.getContext('2d');
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  x.fillStyle = '#6f3b97'; x.fillRect(0, 0, 384, 64);
  for (const [color, count] of [['#4a2a6d', 15], ['#8b4cb9', 14], ['#a566ce', 5], ['#392358', 7]]) {
    x.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const px = Math.floor(rnd() * 32) * 12, py = Math.floor(rnd() * 6) * 11;
      for (let k = 0; k < 4; k++) x.fillRect(px + Math.floor(rnd() * 4 - 1) * 12, py + Math.floor(rnd() * 3 - 1) * 11, 12 + Math.floor(rnd() * 3) * 12, 11);
    }
  }
  const blot = (color, cx, cy, r) => {                                                           // a splash: a ragged middle and the drops thrown off it
    x.fillStyle = color; x.beginPath();
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, d = r * (i % 2 ? 0.74 + rnd() * 0.20 : 0.96 + rnd() * 0.50); if (i) x.lineTo(cx + Math.cos(a) * d * 1.25, cy + Math.sin(a) * d * 0.85); else x.moveTo(cx + Math.cos(a) * d * 1.25, cy + Math.sin(a) * d * 0.85); }
    x.closePath(); x.fill();
    for (let i = 0; i < 9; i++) { const a = rnd() * Math.PI * 2, d = r * (1.5 + rnd() * 0.9); x.beginPath(); x.arc(cx + Math.cos(a) * d * 1.3, cy + Math.sin(a) * d * 0.8, 2.0 + rnd() * 3.6, 0, Math.PI * 2); x.fill(); }
  };
  blot('#ff8c1e', 302, 31, 25); blot('#ffd23a', 295, 35, 17);
  _paintCamo = new THREE.CanvasTexture(c); _paintCamo.colorSpace = THREE.SRGBColorSpace; _paintCamo.anisotropy = 4;
  return _paintCamo;
}
// 🎨 PAINTBALL, the default model: a long low-poly marker in purple block camo. A faceted hopper full of paintballs on top,
// a ported muzzle on a long barrel, an air tank lying back from the foot of the grip, an open stock. No magazine: the hopper feeds it.
function buildPaintballDefault() {
  const g = new THREE.Group();
  const dark = lpSteel(0x302f39, 0.37, 0.64), grey = lpSteel(0x4a4855, 0.33, 0.70), mid = lpSteel(0x6d6a78, 0.28, 0.76);
  const pale = lpSteel(0xb9b8c0, 0.24, 0.80), silver = lpSteel(0xa8a6ac, 0.30, 0.78);
  const purple = lpSteel(0x75419f, 0.38, 0.40), lilac = lpSteel(0x9b6abd, 0.36, 0.40);
  const orange = gpFinish(0xf5821f, 0.40, 0.22, 'polymer'), black = gpFinish(0x0f0f13, 0.80, 0.02, 'polymer');
  [orange, black].forEach(m => { m.flatShading = true; });
  const bits = lpBits(g, { pale, mid, steel: grey, dark, black, brass: orange });
  const plate = (mat, width, pts, x = 0) => gpPlate(g, mat, pts, width, x);                    // outlines are [z, y]
  const box = (mat, w, h, d, x, y, z, rx = 0) => gpBox(g, mat, w, h, d, x, y, z, rx);
  const rod = (mat, r, z0, z1, y) => bits.oct(mat, r, r, z1 - z0, 0, y, (z0 + z1) / 2);
  const loft = (mat, sections) => lpLoft(g, mat, sections);
  const BORE = 0.012;
  // ── muzzle: a long eight-sided brake with three ports a side, an orange ring behind it
  loft(dark, [[-0.430, 0.0150, -0.0030, 0.0270, 0.0050], [-0.424, 0.0172, -0.0052, 0.0292, 0.0058], [-0.345, 0.0172, -0.0052, 0.0292, 0.0058]]);
  box(black, 0.0150, 0.0150, 0.0016, 0, BORE, -0.4306);
  for (const s of [-1, 1]) for (const z of [-0.411, -0.389, -0.367]) box(black, 0.0014, 0.0128, 0.0124, s * 0.0173, BORE, z);
  for (const z of [-0.400, -0.372]) box(black, 0.0110, 0.0014, 0.0140, 0, 0.0292, z);
  loft(orange, [[-0.345, 0.0180, -0.0060, 0.0300, 0.0064], [-0.332, 0.0180, -0.0060, 0.0300, 0.0064]]);
  rod(mid, 0.0142, -0.332, -0.326, BORE);
  // ── barrel, and the stepped collar where it leaves the body
  rod(grey, 0.0100, -0.327, -0.204, BORE);
  loft(dark, [[-0.208, 0.0150, -0.0030, 0.0290, 0.0058], [-0.192, 0.0150, -0.0030, 0.0290, 0.0058]]);
  loft(grey, [[-0.193, 0.0212, -0.0095, 0.0355, 0.0080], [-0.177, 0.0212, -0.0095, 0.0355, 0.0080]]);
  // ── the body: purple, with the camo and the splash laid on both sides
  const BODY = [[-0.178, -0.004], [-0.178, 0.028], [-0.166, 0.040], [0.100, 0.040], [0.118, 0.028], [0.118, 0.002], [0.104, -0.004]];
  plate(purple, 0.040, BODY);
  const camo = new THREE.MeshStandardMaterial({ map: paintCamoTexture(), emissiveMap: paintCamoTexture(), emissive: 0xffffff, emissiveIntensity: 0.20, roughness: 0.40, metalness: 0.25, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape(); BODY.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y)));
    const geo = new THREE.ShapeGeometry(shape), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i); uv.setXY(i, (z + 0.178) / 0.296, (y + 0.004) / 0.044); p.setXYZ(i, s * 0.02185, y, z); }
    geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, camo));
    // three slanted vents at the front
    for (let i = 0; i < 3; i++) { const z = -0.162 + i * 0.019; plate(black, 0.0012, [[z, 0.007], [z + 0.0085, 0.007], [z + 0.0185, 0.027], [z + 0.010, 0.027]], s * 0.0226); }
    // the dark bar along the middle, a pale strip on it
    plate(dark, 0.0040, [[-0.094, 0.004], [-0.080, 0.019], [0.004, 0.019], [0.014, 0.010], [0.005, 0.001], [-0.090, 0.001]], s * 0.0238);
    box(grey, 0.0016, 0.0065, 0.050, s * 0.0268, 0.0105, -0.040);
    bits.screw(s * 0.0266, 0.010, -0.078, 0.0034); bits.screw(s * 0.0266, 0.010, -0.002, 0.0034);
    bits.screw(s * 0.0220, -0.0005, 0.100, 0.0034);
  }
  // ── the lower frame, its blocks, and a short rail under the nose
  plate(dark, 0.036, [[-0.126, -0.003], [0.114, -0.003], [0.114, -0.016], [0.092, -0.029], [0.046, -0.029], [0.030, -0.017], [-0.088, -0.017], [-0.126, -0.011]]);
  for (const s of [-1, 1]) { box(grey, 0.0016, 0.0072, 0.024, s * 0.0198, -0.0095, -0.072); box(grey, 0.0016, 0.0072, 0.014, s * 0.0198, -0.0095, -0.044); box(mid, 0.0018, 0.0050, 0.018, s * 0.0198, -0.012, 0.074); }
  box(dark, 0.022, 0.0060, 0.052, 0, -0.0072, -0.150);
  for (const z of [-0.168, -0.152, -0.136]) box(grey, 0.0250, 0.0050, 0.0082, 0, -0.0118, z);
  for (const z of [-0.110, -0.094, -0.078]) box(grey, 0.0230, 0.0044, 0.0082, 0, -0.0195, z);
  // ── toothed rails ahead of the hopper and behind it
  box(dark, 0.024, 0.0054, 0.108, 0, 0.0424, -0.121); bits.teeth(grey, 0.0278, 0.0470, -0.169, -0.073, 0.0158);
  box(dark, 0.024, 0.0054, 0.094, 0, 0.0424, 0.052); bits.teeth(grey, 0.0278, 0.0470, 0.013, 0.092, 0.0157);
  // ── the feed neck: a wide clamp, a narrower throat
  loft(dark, [[-0.062, 0.0200, 0.0400, 0.0600, 0.0050], [0.004, 0.0200, 0.0400, 0.0600, 0.0050]]);
  loft(grey, [[-0.050, 0.0155, 0.0580, 0.0860, 0.0045], [-0.010, 0.0155, 0.0580, 0.0860, 0.0045]]);
  box(dark, 0.0345, 0.0070, 0.046, 0, 0.0700, -0.030);
  for (const s of [-1, 1]) { bits.screw(s * 0.020, 0.050, -0.048, 0.0034); bits.screw(s * 0.020, 0.050, -0.010, 0.0034); }
  // ── the hopper: faceted, pointed fore and aft, a window of paintballs in each side, a lid on top
  loft(dark, [[-0.108, 0.0170, 0.0990, 0.1290, 0.0080], [-0.076, 0.0360, 0.0820, 0.1460, 0.0120], [0.034, 0.0360, 0.0820, 0.1460, 0.0120], [0.064, 0.0190, 0.0970, 0.1330, 0.0080]]);
  box(grey, 0.040, 0.0060, 0.056, 0, 0.1485, -0.020); box(black, 0.020, 0.0016, 0.034, 0, 0.1522, -0.020); box(mid, 0.026, 0.0050, 0.008, 0, 0.1490, 0.016);
  const WINDOW = [[-0.074, 0.114], [-0.056, 0.134], [0.018, 0.134], [0.034, 0.114], [0.018, 0.094], [-0.056, 0.094]];
  const ballMats = [0xff5ba5, 0x46a6ff, 0xffc530, 0xff8a26].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.34, metalness: 0.05, emissive: c, emissiveIntensity: 0.22 }));
  const ballGeo = new THREE.IcosahedronGeometry(0.0066, 1);
  for (const s of [-1, 1]) {
    plate(black, 0.0010, WINDOW, s * 0.0362);
    let n = s > 0 ? 2 : 0;
    for (const [y, z0, count] of [[0.1012, -0.0520, 6], [0.1132, -0.0605, 8], [0.1255, -0.0520, 6], [0.1072, -0.0455, 5], [0.1195, -0.0455, 5]]) {
      const deep = count === 5 ? -0.0022 : 0;                                                     // the second layer, peeping through the gaps
      for (let i = 0; i < count; i++, n++) {
        gpMesh(g, ballGeo, ballMats[(n * 3 + (n >> 2)) % 4], s * (0.0378 + deep + ((n * 7) % 3) * 0.0005), y + ((n * 5) % 3 - 1) * 0.0008, z0 + i * 0.0124 + ((n * 11) % 3 - 1) * 0.0007);
      }
    }
    for (let i = 0; i < WINDOW.length; i++) {                                                     // the frame round the window
      const [z0, y0] = WINDOW[i], [z1, y1] = WINDOW[(i + 1) % WINDOW.length];
      box(grey, 0.0066, 0.0056, Math.hypot(z1 - z0, y1 - y0) + 0.004, s * 0.0392, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(y0 - y1, z1 - z0));
    }
  }
  // ── grip, an angular guard, an orange trigger
  plate(dark, 0.032, [[0.044, -0.022], [0.078, -0.022], [0.092, -0.048], [0.114, -0.100], [0.108, -0.112], [0.076, -0.116], [0.058, -0.070], [0.044, -0.040]]);
  plate(grey, 0.0348, [[0.054, -0.030], [0.072, -0.030], [0.080, -0.042], [0.066, -0.044]]);
  bits.grain(-0.032, 0.012, 0.0366);
  plate(grey, 0.010, [[-0.022, -0.016], [-0.013, -0.016], [-0.009, -0.048], [0.001, -0.055], [0.033, -0.055], [0.045, -0.040], [0.052, -0.044], [0.038, -0.064], [-0.005, -0.064], [-0.019, -0.052]]);
  plate(orange, 0.0090, [[0.005, -0.016], [0.019, -0.016], [0.019, -0.024], [0.012, -0.034], [0.014, -0.048], [0.005, -0.048], [0.001, -0.033]]);
  gpHandRing(g, -0.032, 0.012);   // hidden: the hand is placed by it
  // ── the air tank, lying back from the foot of the grip
  const TY = -0.103;
  plate(dark, 0.030, [[0.088, -0.086], [0.112, -0.080], [0.134, -0.086], [0.134, -0.122], [0.110, -0.126], [0.096, -0.114]]);
  rod(dark, 0.0262, 0.122, 0.141, TY);
  rod(orange, 0.0322, 0.141, 0.152, TY);
  rod(silver, 0.0298, 0.152, 0.230, TY);
  rod(orange, 0.0322, 0.230, 0.241, TY);
  rod(dark, 0.0262, 0.241, 0.253, TY); rod(grey, 0.0105, 0.253, 0.260, TY);
  for (const s of [-1, 1]) bits.screw(s * 0.0166, -0.098, 0.114, 0.0038);
  // ── the stock: a tube, a cheek block with a lilac top, a slanting strut and a ridged butt pad
  rod(dark, 0.0146, 0.116, 0.172, 0.019); rod(grey, 0.0176, 0.121, 0.132, 0.019);
  plate(grey, 0.038, [[0.162, 0.010], [0.162, 0.040], [0.176, 0.050], [0.268, 0.050], [0.268, 0.010]]);
  plate(lilac, 0.0350, [[0.176, 0.0505], [0.264, 0.0505], [0.262, 0.0570], [0.184, 0.0570]]);
  plate(dark, 0.0400, [[0.176, 0.016], [0.240, 0.016], [0.240, 0.032], [0.186, 0.032]]);
  plate(dark, 0.024, [[0.172, 0.012], [0.192, 0.012], [0.264, -0.040], [0.264, -0.060], [0.248, -0.056]]);
  plate(dark, 0.040, [[0.254, 0.054], [0.276, 0.054], [0.284, -0.062], [0.262, -0.062]]);
  for (const y of [0.034, 0.016, -0.002, -0.020, -0.038]) box(grey, 0.0446, 0.0044, 0.0070, 0, y, 0.2790 + (0.054 - y) * 0.069);
  bits.screws(0.0206, [[0.040, 0.250], [0.022, 0.170]], 0.0036);
  // ── offset sights on the right, clear of the hopper
  for (const z of [0.070, -0.158]) box(dark, 0.028, 0.0062, 0.012, 0.0335, 0.034, z);
  for (const x of [0.0405, 0.0495]) box(dark, 0.0032, 0.022, 0.008, x, 0.046, 0.070);
  box(dark, 0.0070, 0.018, 0.008, 0.045, 0.044, -0.158); box(pale, 0.0028, 0.008, 0.0052, 0.045, 0.055, -0.158);
  g._sightLine = { space: g, rear: new THREE.Vector3(0.045, 0.058, 0.070), front: new THREE.Vector3(0.045, 0.058, -0.158) };
  g._anchorOverride = { breech: { x: 0, y: 0.154, z: -0.020 } };                                // fresh paint is poured in through the lid
  g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; });                               // low-poly: the finishing pass must not round it off
  const flash = gpNoFlash();
  flash.visible = false; g._blended = g._precisionFinish = true;
                         g._hasDefaultAimer = true;
                         return gpDone(g, { muzzle: [BORE, -0.446], kick: 0.006, flash });
}
// 🔫 REVOLVER, the default model, built from the revolver model sheet in grey and black: a long slab barrel with a pale top rib and a stripe stepping down each side,
// a six-panelled cylinder with ringed chambers, a pale trigger guard, a hooked hammer and a swept black grip with pale pads.
// (The Revolver's skins were drawn on the first shape, buildRevolver below, and stay on it.)
// Outlines are in the sheet's left-view pixels (muzzle on the left); `at` turns them into model units.
function buildRevolverDefault() {
  const g = new THREE.Group();
  const pale = lpSteel(0xc9cacc, 0.25, 0.80), mid = lpSteel(0x808286, 0.29, 0.78);
  const dark = lpSteel(0x34363a, 0.31, 0.74), black = gpFinish(0x101010, .76, .02, 'polymer');
  const stripe = lpSteel(0xe6e6e8, 0.22, 0.82);   // every blue light on the sheet, as a bright grey like the Pistol's stripes
  [[black, 0x070707]].forEach(([m, own]) => { m.emissive.setHex(own); });
  const K = 0.00015, KY = 0.00016, at = (px, py) => [0.012 + (px - 1250) * K, 0.012 - (py - 290) * KY];
  const Z = px => at(px, 0)[0], Y = py => at(0, py)[1];
  const plate = (mat, width, pts, x = 0) => gpPlate(g, mat, pts.map(([px, py]) => at(px, py)), width, x);
  const block = (mat, width, px0, py0, px1, py1, x = 0) => gpBox(g, mat, width, (py1 - py0) * KY, (px1 - px0) * K, x, Y((py0 + py1) / 2), Z((px0 + px1) / 2));
  const ring = (mat, px0, px1, w, py0, py1, cut, hole) => gpTube8(g, mat, [w, Y(py1), Y(py0), cut], [hole[0], Y(hole[2]), Y(hole[1]), hole[3]], Z(px0), (px1 - px0) * K);
  // ── the barrel: a black slab under a pale rib, a squared muzzle with a lit rim
  plate(dark, 0.026, [[72, 186], [986, 186], [986, 346], [242, 366], [74, 330]]);
  plate(pale, 0.029, [[54, 170], [80, 154], [826, 150], [826, 232], [56, 236]]);
  plate(pale, 0.032, [[822, 130], [986, 130], [986, 194], [822, 192]]);
  plate(mid, 0.024, [[866, 104], [986, 102], [986, 132], [866, 134]]);
  ring(pale, 42, 84, 0.0175, 158, 342, 0.005, [0.0095, 192, 308, 0.003]);
  ring(stripe, 37, 44, 0.0128, 180, 320, 0.004, [0.0085, 200, 300, 0.0025]);
  block(black, 0.021, 76, 192, 86, 308);
  plate(pale, 0.030, [[80, 320], [244, 320], [222, 372], [96, 372]]);
  plate(black, 0.018, [[458, 362], [792, 362], [786, 394], [470, 394]]);
  plate(pale, 0.029, [[786, 346], [912, 344], [912, 394], [806, 396]]);
  for (const x of [322, 380, 438, 496]) {
    for (const s of [-1, 1]) block(stripe, 0.0012, x, 170, x + 30, 226, s * 0.0163);
    if (x < 480) block(pale, 0.020, x, 130, x + 34, 154);
  }
  for (const s of [-1, 1]) {                                                                    // the lit line: low, a step up, high
    const x = s * 0.0148;
    plate(stripe, 0.0016, [[244, 310], [680, 308], [680, 340], [248, 342]], x);
    plate(stripe, 0.0017, [[660, 308], [728, 242], [776, 244], [706, 340], [660, 340]], x);
    plate(stripe, 0.0016, [[728, 242], [904, 240], [896, 272], [728, 274]], x);
  }
  // ── the frame round the cylinder window, and the back of the gun
  plate(dark, 0.028, [[972, 110], [1036, 110], [1036, 470], [972, 440]]);
  plate(dark, 0.027, [[986, 104], [1336, 100], [1340, 160], [986, 164]]);                        // top strap
  plate(pale, 0.030, [[990, 96], [1110, 94], [1112, 128], [990, 130]]);
  plate(pale, 0.022, [[1112, 96], [1236, 94], [1238, 112], [1112, 114]]);
  plate(dark, 0.027, [[986, 418], [1340, 420], [1344, 474], [990, 476]]);                        // bottom strap
  plate(pale, 0.031, [[900, 406], [992, 406], [992, 456], [916, 452]]);
  plate(pale, 0.030, [[990, 440], [1326, 440], [1330, 480], [992, 478]]);
  plate(dark, 0.031, [[1318, 102], [1370, 124], [1428, 200], [1522, 290], [1560, 332], [1372, 506], [1318, 474]]);
  plate(pale, 0.033, [[1344, 124], [1384, 132], [1432, 202], [1522, 288], [1500, 302], [1402, 222]]);
  for (const s of [-1, 1]) gpCyl(g, black, 0.0042, 0.0042, 0.003, 8, s * 0.0180, Y(300), Z(1400), 0, Math.PI / 2);
  // ── the cylinder: six pale panels with light between them and a lit ring round each chamber. It turns a chamber a shot and swings out to reload
  const cy = 0.012, cz = Z(1162), len = (px0, px1) => (px1 - px0) * K, R = 0.0182;
  gpPart(g, 'main', () => {
    gpCyl(g, dark, R, R, len(1040, 1286), 12, 0, cy, cz);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + Math.PI / 2, b = a + Math.PI / 6, turn = a - Math.PI / 2;
      gpBox(g, pale, 0.0125, 0.0044, len(1046, 1250), Math.cos(a) * R, cy + Math.sin(a) * R, Z(1148), 0, 0, turn);
      gpBox(g, stripe, 0.0046, 0.0016, len(1096, 1204), Math.cos(b) * (R + 0.0002), cy + Math.sin(b) * (R + 0.0002), Z(1150), 0, 0, b - Math.PI / 2);
      gpBox(g, stripe, 0.0098, 0.0026, len(1262, 1296), Math.cos(a) * (R + 0.0008), cy + Math.sin(a) * (R + 0.0008), Z(1279), 0, 0, turn);
      gpMesh(g, new THREE.TorusGeometry(0.0033, 0.0009, 5, 12), stripe, Math.cos(a) * 0.0112, cy + Math.sin(a) * 0.0112, Z(1040) - 0.0006);
    }
    gpCyl(g, mid, 0.0036, 0.0036, len(1022, 1316), 8, 0, cy, Z(1169));                           // the pin it turns on
  }, { x: 0, y: cy, z: cz });
  g._parts.main._chambers = 6;   // indexes one chamber a shot
  // ── the hammer: a hooked spur with a lit tip
  plate(dark, 0.012, [[1446, 206], [1524, 206], [1596, 232], [1552, 296], [1498, 280]]);
  plate(pale, 0.0070, [[1486, 192], [1562, 142], [1640, 134], [1664, 160], [1584, 182], [1530, 216]]);
  plate(pale, 0.0060, [[1628, 140], [1704, 136], [1666, 160]]);
  for (const s of [-1, 1]) plate(stripe, 0.0008, [[1630, 141], [1700, 137], [1665, 158]], s * 0.0050);   // lit from the sides only: nothing bright under your sights
  // ── the sights: a lit blade up front, a notch at the back of the top strap
  plate(dark, 0.017, [[82, 156], [98, 76], [250, 76], [294, 156]]);
  block(stripe, 0.0044, 112, 46, 226, 78);
  for (const s of [-1, 1]) {
    block(dark, 0.0050, 1244, 54, 1330, 104, s * 0.0080);
    block(stripe, 0.0028, 1252, 46, 1322, 56, s * 0.0092);
  }
  const sightY = Y(47);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, sightY, 0.090), front: new THREE.Vector3(0, sightY, Z(170)) };   // (the rear point sits back, so the hammer is not in your eye)
  // ── guard and trigger
  plate(pale, 0.010, [[1090, 474], [1150, 474], [1162, 568], [1216, 594], [1298, 594], [1344, 558], [1360, 480], [1402, 492], [1386, 572], [1326, 626], [1190, 626], [1128, 588], [1112, 520]]);
  plate(mid, 0.006, [[1254, 474], [1300, 474], [1292, 538], [1252, 590], [1224, 580], [1262, 528]]);
  gpMesh(g, new THREE.TorusGeometry(0.018, 0.0036, 4, 10), new THREE.MeshBasicMaterial({ visible: false }), 0, Y(540), Z(1250), 0, Math.PI / 2);   // hidden: the hand is placed by it
  // ── the grip: swept black, a pale shoulder, two pads a side, a capped heel
  plate(black, 0.029, [[1332, 472], [1522, 300], [1572, 332], [1646, 384], [1692, 444], [1704, 524], [1792, 702], [1826, 782], [1828, 800], [1520, 870], [1490, 828], [1452, 700], [1402, 580], [1360, 522]]);
  plate(pale, 0.034, [[1350, 456], [1500, 340], [1546, 372], [1402, 502]]);
  for (const s of [-1, 1]) {
    plate(pale, 0.0020, [[1558, 526], [1654, 488], [1702, 580], [1604, 622]], s * 0.0166);
    plate(pale, 0.0020, [[1638, 690], [1730, 646], [1772, 738], [1678, 780]], s * 0.0166);
  }
  plate(stripe, 0.0316, [[1494, 704], [1516, 712], [1534, 800], [1506, 806]]);
  plate(stripe, 0.0074, [[1690, 448], [1714, 448], [1828, 756], [1806, 766]]);
  plate(pale, 0.035, [[1486, 826], [1820, 756], [1840, 800], [1812, 822], [1536, 882], [1492, 862]]);
  const flash = makeMuzzleFlash(); flash.position.set(0, Y(250), Z(37) - 0.008); g.add(flash);
  g._flash = flash; g._kickZ = 0.022;
  g._greebled = true; g._handDetailed = true; g._blended = g._precisionFinish = true;   // the sheet is the whole design: no auto plates or receiver hardware,
  g._hasDefaultAimer = true;                                                            // and its own sights
  g._anchorOverride = { breech: { x: 0.022, y: 0.068, z: -0.019 } };                    // loose rounds come and go where they did on the old one
  g.position.set(0.1, -0.1, -0.22); return g;
}

// ── Pistol ────────────────────────────────────────────────────────────────
// 🔫 PISTOL, the default model, built from the handgun model sheet in grey and black: a blocky pistol with pale plates on a black slide, a squared muzzle ring,
// three vent bars on top, a stepped stripe down each side, a pale trigger guard, two grip pads and a capped magazine.
// (The Pistol's skins were drawn on the first shape, buildPistol below, and stay on it.)
// Outlines are in the sheet's left-view pixels (muzzle on the left); `at` turns them into model units.
function buildPistolDefault() {
  const g = new THREE.Group();
  const pale = lpSteel(0xc9cacc, 0.25, 0.80), mid = lpSteel(0x808286, 0.29, 0.78);
  const dark = lpSteel(0x34363a, 0.31, 0.74), black = gpFinish(0x101010, .76, .02, 'polymer');
  const stripe = lpSteel(0xe6e6e8, 0.22, 0.82);
  [[black, 0x070707]].forEach(([m, own]) => { m.emissive.setHex(own); });
  const K = 0.00015, KY = 0.00016, W = 0.86, at = (px, py) => [(px - 1010) * K, 0.020 - (py - 270) * KY];
  const Z = px => at(px, 0)[0], Y = py => at(0, py)[1];
  const plate = (mat, width, pts, x = 0) => gpPlate(g, mat, pts.map(([px, py]) => at(px, py)), width * W, x * W);
  const block = (mat, width, px0, py0, px1, py1, x = 0) => gpBox(g, mat, width * W, (py1 - py0) * KY, (px1 - px0) * K, x * W, Y((py0 + py1) / 2), Z((px0 + px1) / 2));
  const ring = (mat, px0, px1, w, py0, py1, cut, hole) => gpTube8(g, mat, [w * W, Y(py1), Y(py0), cut], [hole[0] * W, Y(hole[2]), Y(hole[1]), hole[3]], Z(px0), (px1 - px0) * K);
  const sightY = Y(94);
  // ── the slide: everything that kicks back with a shot
  gpPart(g, 'slide', () => {
    plate(dark, 0.034, [[178, 246], [1500, 246], [1520, 300], [1505, 372], [238, 374], [178, 362]]);
    // the squared muzzle: a pale block, a mid-grey rim and a black mouth
    ring(pale, 108, 192, 0.0225, 178, 368, 0.006, [0.0125, 214, 332, 0.003]);
    ring(stripe, 102, 110, 0.0168, 200, 346, 0.005, [0.0112, 222, 324, 0.003]);
    block(black, 0.027, 184, 214, 194, 332);
    plate(pale, 0.041, [[165, 176], [505, 170], [508, 250], [165, 254]]);
    plate(dark, 0.028, [[505, 182], [892, 180], [892, 250], [505, 250]]);                     // the sunk middle, with its three vent bars
    for (const x of [614, 686, 752]) block(stripe, 0.025, x, 164, x + 40, 196);
    plate(pale, 0.040, [[890, 164], [1176, 160], [1176, 232], [890, 234]]);
    plate(mid, 0.030, [[1176, 168], [1252, 166], [1252, 232], [1176, 232]]);
    plate(pale, 0.043, [[1248, 220], [1606, 204], [1616, 298], [1250, 304]]);
    plate(mid, 0.039, [[1134, 268], [1250, 268], [1250, 300], [1134, 300]]);
    // the sights: a post up front, a notched block at the back
    plate(dark, 0.024, [[182, 172], [204, 132], [346, 132], [384, 172]]);
    block(dark, 0.0065, 204, 100, 334, 140);
    block(stripe, 0.0040, 214, 94, 324, 106);
    plate(dark, 0.034, [[1250, 142], [1572, 138], [1580, 208], [1250, 224]]);
    for (const s of [-1, 1]) {
      block(dark, 0.0072, 1388, 100, 1552, 152, s * 0.0090);
      block(stripe, 0.0030, 1400, 94, 1540, 106, s * 0.0106);
    }
    // the stripe down each flank: flat, a step up, flat
    for (const s of [-1, 1]) {
      const x = s * 0.0190;
      plate(stripe, 0.0016, [[404, 358], [866, 358], [866, 392], [404, 398]], x);
      plate(stripe, 0.0017, [[846, 360], [892, 300], [936, 300], [880, 392], [846, 392]], x);
      plate(stripe, 0.0016, [[892, 298], [1122, 298], [1112, 328], [892, 328]], x);
    }
  });
  // ── the frame, the rail under the barrel, the guard and the trigger
  plate(dark, 0.031, [[240, 370], [1492, 370], [1522, 422], [1420, 450], [240, 442]]);
  plate(mid, 0.0345, [[1496, 300], [1520, 304], [1540, 372], [1498, 380]]);
  for (const [a, b] of [[256, 598], [618, 838]]) block(black, 0.027, a, 442, b, 478);
  plate(pale, 0.012, [[838, 440], [900, 440], [908, 522], [944, 570], [1104, 570], [1142, 548], [1166, 566], [1128, 612], [912, 612], [878, 586], [846, 498]]);
  plate(mid, 0.008, [[1040, 440], [1096, 440], [1086, 500], [1056, 556], [1016, 550], [1034, 498]]);
  plate(stripe, 0.0090, [[1062, 508], [1080, 506], [1052, 550], [1034, 544]]);
  // a hidden ring where the guard is: it is what the hand is placed by
  gpMesh(g, new THREE.TorusGeometry(0.018, 0.0036, 4, 10), new THREE.MeshBasicMaterial({ visible: false }), 0, Y(520), Z(1010), 0, Math.PI / 2);
  // ── the grip: black, two pale pads a side, a lit seam down the back (grey now)
  plate(black, 0.033, [[1134, 440], [1482, 440], [1508, 502], [1652, 786], [1664, 818], [1362, 884], [1318, 842], [1236, 636], [1196, 548], [1176, 470]]);
  plate(dark, 0.0345, [[1140, 440], [1478, 440], [1500, 492], [1196, 520]]);
  for (const s of [-1, 1]) {
    plate(pale, 0.0020, [[1298, 566], [1448, 512], [1482, 592], [1332, 650]], s * 0.0186);
    plate(pale, 0.0020, [[1356, 692], [1506, 634], [1542, 716], [1392, 776]], s * 0.0186);
  }
  plate(stripe, 0.0080, [[1500, 480], [1524, 478], [1660, 766], [1634, 776]]);
  // ── the magazine: inside the grip, with the pale shoe you see. It comes out to reload
  gpPart(g, 'magazine', () => {
    plate(mid, 0.021, [[1250, 470], [1420, 470], [1580, 826], [1400, 866]]);
    plate(pale, 0.040, [[1300, 842], [1642, 746], [1680, 816], [1668, 838], [1362, 920], [1318, 896]]);
  }, { x: 0, y: Y(470), z: Z(1335) });
  g._sightLine = { space: g._parts.slide, rear: new THREE.Vector3(0, sightY, Z(1470)), front: new THREE.Vector3(0, sightY, Z(269)) };
  const flash = makeMuzzleFlash(); flash.position.set(0, Y(270), Z(102) - 0.008); g.add(flash);
  g._flash = flash; g._kickZ = 0.016;
  g._greebled = true; g._handDetailed = true; g._blended = g._precisionFinish = true;   // the sheet is the whole design: no auto plates or receiver hardware,
  g._hasDefaultAimer = true;                                                            // and its own sights
  g._anchorOverride = { mag: { x: 0, y: Y(700), z: Z(1430) }, breech: { x: 0.022, y: Y(290), z: Z(950) } };
  g.position.set(0.1, -0.1, -0.22); return g;
}
// ── 🔫🔫 Akimbo ────────────────────────────────────────────────────────────────────────────────────────────
// One pistol of the pair, traced off Andy's picture of a 1911: a matte black slide with the bright barrel showing in the port, a graphite
// frame, a spur hammer over a long tang, and orange grips cut with a fan of feathers above a field of dimples. No lettering or serial.
// Everything is drawn in the picture's own pixels (muzzle to the right) through Z() and Y(). `_slide` runs back on every shot.
let _akimboGripSkin = null;
function akimboGripTexture() {                                                    // painted once; the picture's pixels 66..350 x 158..618
  if (_akimboGripSkin) return _akimboGripSkin;
  const canvas = document.createElement('canvas'); canvas.width = 284; canvas.height = 460;
  try {
    const c = canvas.getContext('2d'); c.translate(-66, -158);
    c.fillStyle = '#b4661f'; c.fillRect(66, 158, 284, 460);
    c.strokeStyle = '#3b1c08'; c.lineWidth = 3.2; c.lineJoin = 'miter';
    for (let row = 0; row < 62; row++) {                                          // the fine zigzags, fanning up and back
      const y0 = 130 + row * 10.5; c.beginPath();
      for (let k = 0, x = 60; x <= 356; k++, x += 8) { const y = y0 - (x - 60) * 0.10 + Math.pow((350 - x) / 290, 2) * 34 + (k % 2 ? 4.2 : 0); if (k) c.lineTo(x, y); else c.moveTo(x, y); }
      c.stroke();
    }
    for (let i = 0; i < 12; i++) {                                                // the feathers down the middle
      const x = 255 - i * 11.5, y = 182 + i * 33;
      c.save(); c.translate(x, y); c.rotate(0.34);
      c.fillStyle = '#2a1405'; c.beginPath(); c.ellipse(0, 0, 25, 7.5, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#c9762a'; c.beginPath(); c.ellipse(-4, 0, 11, 2.6, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
    c.save(); c.beginPath(); c.moveTo(350, 268); c.lineTo(272, 300); c.lineTo(232, 390); c.lineTo(196, 500); c.lineTo(160, 620); c.lineTo(350, 620); c.closePath(); c.clip();
    c.fillStyle = '#a85d1c'; c.fillRect(66, 158, 284, 460);
    for (let row = 0; row < 24; row++) for (let col = 0; col < 12; col++) {       // the dimples
      const x = 150 + col * 20 + (row % 2) * 10 - row * 1.6, y = 262 + row * 16.5;
      c.fillStyle = '#d4842f'; c.beginPath(); c.arc(x, y, 8.2, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#3b1c08'; c.lineWidth = 3; c.stroke();
      c.fillStyle = '#4a2209'; c.beginPath(); c.arc(x, y, 2.8, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  } catch (e) {}
  _akimboGripSkin = new THREE.CanvasTexture(canvas);
  _akimboGripSkin.colorSpace = THREE.SRGBColorSpace; _akimboGripSkin.anisotropy = 4;
  return _akimboGripSkin;
}
function buildAkimboGun() {
  const g = new THREE.Group();
  const black = lpSteel(0x1d1f22, .36, .70), graphite = lpSteel(0x34352f, .44, .60), worked = lpSteel(0x26282a, .30, .76), ridge = lpSteel(0x565a60, .28, .78);
  const bright = lpSteel(0xc9ccd0, .24, .82), shadow = lpSteel(0x08090a, .60, .30), edge = gpFinish(0x6a3410, .60, .05, 'polymer');
  const face = new THREE.MeshStandardMaterial({ map: akimboGripTexture(), roughness: .58, metalness: .05, side: THREE.DoubleSide });
  const S = 0.00021, Z = px => 0.040 + (170 - px) * S, Y = py => 0.021 + (83 - py) * S;
  const path = (Kind, pts) => { const path = new Kind(); pts.forEach(([px, py], i) => (i ? path.lineTo(Z(px), Y(py)) : path.moveTo(Z(px), Y(py)))); path.closePath(); return path; };
  // a flat-sided part: an outline from the picture, `width` thick, centred on x
  const slab = (to, mat, width, pts, x = 0, hole = null) => {
    const shape = path(THREE.Shape, pts); if (hole) shape.holes.push(path(THREE.Path, hole));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, steps: 1 });
    geo.rotateY(-Math.PI / 2); geo.translate(x + width / 2, 0, 0);
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; to.add(m); return m;
  };
  const pin = (to, mat, px, py, r, x, thick = 0.0016) => gpCyl(to, mat, r * S, r * S, thick, 10, x, Y(py), Z(px), 0, Math.PI / 2);
  const slide = new THREE.Group(); g.add(slide);
  // ── slide ──
  const port = [[440, 38], [574, 38], [574, 87], [440, 87]];
  slab(slide, black, 0.024, [[149, 28], [985, 28], [1000, 46], [1000, 166], [990, 192], [806, 192], [806, 142], [116, 142], [118, 98], [130, 54]], 0, port);
  slab(slide, black, 0.012, port, -0.006);                                          // the port is open on the right only
  slab(slide, black, 0.016, [[160, 22], [975, 22], [985, 29], [149, 29]]);          // the rounded top
  for (let i = 0; i < 12; i++) {                                                     // rear serrations: a groove, then a lit edge
    const px = 212 + i * 11.8;
    slab(slide, shadow, 0.0245, [[px, 45], [px + 5, 45], [px + 5, 139], [px, 139]]);
    slab(slide, ridge, 0.0249, [[px + 5, 45], [px + 7.6, 45], [px + 7.6, 139], [px + 5, 139]]);
  }
  slab(slide, shadow, 0.0245, [[806, 138], [992, 138], [992, 142], [806, 142]]);    // the step along the nose
  slab(slide, worked, 0.012, [[184, 24], [190, 10], [204, 6], [216, 12], [226, 24]]);      // rear sight
  slab(slide, shadow, 0.0034, [[184, 14], [200, 4], [212, 8], [206, 18]]);                 // its notch
  slab(slide, worked, 0.0032, [[928, 24], [936, 14], [966, 14], [982, 24]]);               // front sight
  // ── barrel: it stays put while the slide runs back over it ──
  slab(g, shadow, 0.0105, [[436, 39], [578, 39], [578, 86], [436, 86]], 0.0045);
  gpCyl(g, bright, 0.0049, 0.0049, 134 * S, 14, 0.0072, Y(64), Z(507));
  gpCyl(g, black, 0.0080, 0.0080, 0.006, 16, 0, Y(75), Z(988));                     // bushing, just proud of the slide
  gpCyl(g, bright, 0.0058, 0.0058, 0.0030, 14, 0, Y(75), Z(999));
  gpCyl(g, shadow, 0.0040, 0.0040, 0.0030, 12, 0, Y(75), Z(1002));
  gpCyl(g, worked, 0.0043, 0.0043, 0.005, 12, 0, Y(168), Z(982));                  // recoil spring plug
  // ── frame, trigger, hammer, tang ──
  const guard = [[418, 214], [506, 214], [532, 226], [546, 250], [546, 284], [532, 310], [506, 324], [430, 324], [408, 310], [398, 280], [398, 238], [406, 220]];
  slab(g, graphite, 0.0212, [[116, 142], [806, 142], [806, 204], [646, 204], [612, 214], [592, 262], [574, 308], [550, 332], [520, 340], [384, 342], [354, 350], [334, 372],
    [262, 626], [238, 640], [8, 598], [36, 520], [62, 448], [88, 378], [108, 300], [116, 270]], 0, guard);
  slab(g, black, 0.0070, [[398, 214], [450, 214], [438, 228], [429, 250], [429, 282], [438, 302], [456, 316], [424, 322], [406, 302], [394, 268], [395, 236]]);   // trigger
  slab(g, black, 0.0160, [[132, 148], [100, 164], [52, 184], [3, 218], [8, 228], [66, 234], [106, 254], [117, 286], [136, 286]]);                                 // grip safety and its tang
  slab(g, worked, 0.0078, [[63, 42], [88, 44], [112, 58], [128, 80], [136, 112], [134, 150], [112, 150], [110, 108], [99, 82], [84, 63], [64, 57]]);              // spur hammer
  for (let i = 0; i < 4; i++) gpBox(g, shadow, 0.0082, 0.0007, 0.0012, 0, Y(44 + i * 1.6), Z(68 + i * 6));
  for (let i = 0; i < 9; i++) { const t = i / 8; gpBox(g, shadow, 0.0218, 0.0009, 0.0026, 0, Y(452 + t * 120), Z(66 - t * 44)); }                              // checkered backstrap
  slab(g, worked, 0.0190, [[10, 597], [239, 639], [235, 651], [12, 609]]);          // the magazine's floorplate, flush
  for (const side of [-1, 1]) {
    const x = side * 0.0114;
    pin(g, black, 138, 168, 9, x); pin(g, black, 90, 196, 10, x); pin(g, worked, 182, 202, 4, x); pin(g, black, 492, 168, 12, x);
    slab(g, black, 0.0018, [[314, 284], [334, 276], [372, 282], [382, 300], [372, 318], [346, 320], [330, 306], [314, 300]], x);        // magazine catch
    pin(g, worked, 359, 300, 9, side * 0.0126); gpBox(g, ridge, 0.0005, 0.0007, 17 * S, side * 0.0135, Y(300), Z(359), 0.6);
    // ── grips ──
    const panel = [[206, 160], [346, 181], [334, 246], [322, 290], [297, 342], [273, 440], [249, 545], [229, 612], [72, 603], [66, 590], [101, 498], [136, 398], [165, 300], [178, 244], [193, 192]];
    slab(g, edge, 0.0032, panel, side * 0.0120);
    const flat = new THREE.ShapeGeometry(new THREE.Shape(panel.map(([px, py]) => new THREE.Vector2(px, py))));
    const at = flat.attributes.position, uv = flat.attributes.uv;
    for (let i = 0; i < at.count; i++) { const px = at.getX(i), py = at.getY(i); uv.setXY(i, (px - 66) / 284, 1 - (py - 158) / 460); at.setXYZ(i, side * 0.01375, Y(py), Z(px)); }
    flat.computeVertexNormals();
    g.add(new THREE.Mesh(flat, face));
    for (const [px, py] of [[261, 217], [133, 566]]) { pin(g, black, px, py, 18, side * 0.0142, 0.0014); gpBox(g, ridge, 0.0005, 0.0009, 28 * S, side * 0.0151, Y(py), Z(px), side * 0.7); }
  }
  // the controls on the left flank (the side that faces you, on both guns)
  slab(g, black, 0.0022, [[352, 150], [470, 156], [500, 158], [506, 178], [482, 180], [440, 168], [354, 166]], -0.0121);     // slide stop
  slab(g, black, 0.0030, [[104, 146], [176, 150], [206, 160], [200, 176], [150, 170], [108, 168]], -0.0126);                 // thumb safety
  for (let i = 0; i < 3; i++) gpBox(g, ridge, 0.0008, 22 * S, 0.0008, -0.0143, Y(163), Z(168 + i * 10));
  g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; });                   // the finishing pass must not round it off
  g._sightLine = { space: slide, rear: new THREE.Vector3(0, Y(9), Z(200)), front: new THREE.Vector3(0, Y(14), Z(950)) };
  const flash = makeMuzzleFlash(); flash.position.set(0, Y(75), -0.150); g.add(flash);
  g._flash = flash; g._slide = slide; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true; g._blended = g._precisionFinish = true; g._hasDefaultAimer = true;
  g._magAt = { y: -0.104, z: 0.052 };                                               // where a magazine goes in: the foot of the grip
  const eject = _akimboBits(g, { geo: new THREE.BoxGeometry(0.0042, 0.0042, 0.0115), mat: _skM(0xd8b040, 180, 0xfff0a0), at: [0.012, Y(60), Z(507)], v: [0.55, 0.38, 0.08], spread: 0.16, life: 0.55, grav: 2.4, spin: 14, n: 4 });
  g._tick = (dt) => eject(dt);
  return g;
}
// The pair, in one model: a holder per hand (the left one is the right one mirrored) toed in a few degrees so the
// barrels meet far ahead. Everything about the pair lives on `_akimbo`: the shot alternates between the hands
// (akimboFire), each gun kicks and runs its own slide (updateAkimboHands), and the hands are fitted to the grips
// (attachAkimboHands, called from attachViewHands).
// Little things a pistol throws out when it fires (a casing, a staple, a drop of water): a small pool of meshes, one launched on each shot.
// o: { geo, mat, at:[x,y,z], v:[vx,vy,vz], spread, life, grav, spin, n }. Returns a function to call every frame.
function _akimboBits(g, o) {
  const pool = [];
  for (let i = 0; i < (o.n || 4); i++) { const m = new THREE.Mesh(o.geo, o.mat); m.visible = false; g.add(m); pool.push({ m, t: 9, v: new THREE.Vector3() }); }
  let k = 0, was = false;
  return (dt) => {
    const fired = !!(g._flash && g._flash.visible);
    if (fired && !was) {
      const b = pool[k++ % pool.length], r = () => (Math.random() - 0.5) * (o.spread || 0);
      b.t = 0; b.m.visible = true; b.m.position.set(o.at[0], o.at[1], o.at[2]); b.v.set(o.v[0] + r(), o.v[1] + r(), o.v[2] + r());
    }
    was = fired;
    for (const b of pool) {
      if (b.t >= o.life) { b.m.visible = false; continue; }
      b.t += dt; b.v.y -= (o.grav || 2) * dt; b.m.position.addScaledVector(b.v, dt);
      b.m.rotation.x += (o.spin || 0) * dt; b.m.rotation.z += (o.spin || 0) * dt * 0.7;
    }
  };
}
function _akimboPair(gunFn) {
  const root = new THREE.Group();
  const A = { holders: [], guns: [], flashes: [], hand: 1, kick: [0, 0], handLocal: [], handRot: [], rest: [] };
  [1, -1].forEach((side, i) => {
    const holder = new THREE.Group();
    holder.position.set(side * 0.062, 0, 0);
    holder.rotation.y = side * 0.05;
    if (side < 0) holder.scale.x = -1;
    const gun = gunFn();
    holder.add(gun); root.add(holder);
    A.holders.push(holder); A.guns.push(gun); A.flashes.push(gun._flash);
    A.rest.push(holder.position.clone());
  });
  root._akimbo = A;
  root._tick = (dt, now, asm) => { for (const gn of A.guns) if (gn._tick) gn._tick(dt, now, asm); };      // each gun's own little show (see _akimboBits)
  root._flash = A.flashes[0];
  root._kickZ = 0.012; root._greebled = true; root._handDetailed = true;
  // None of the passes that decorate a gun is for a pair: the collar pass put a ring round a sight on one slide, and the
  // auto-weapon one (addDefaultAutoAimer) picked ONE slide for its stripes and aperture ring.
  root.userData.realismDetailed = true; root._blended = true; root._hasDefaultAimer = true;
  root.position.set(0, -0.1, -0.24);
  return root;
}
function buildAkimbo() { return _akimboPair(buildAkimboGun); }

// ── Shorty ────────────────────────────────────────────────────────────────
function buildShorty() {
  // 🔫 Shorty: a pump shotgun cut to the legal minimum. Tube magazine under a
  // stubby barrel, a real ribbed slide handle, shell lifter in the open
  // ejection port, side saddle of spare shells, and a bird's-head pistol grip.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), grip = GUN_MATS.grip(), inner = GUN_MATS.inner();
  const brass = new THREE.MeshPhongMaterial({ color: 0x9a7a34, shininess: 130, specular: 0xe0c98a });
  const hull  = new THREE.MeshPhongMaterial({ color: 0x8a2622, shininess: 62, specular: 0xc07a70 });
  gpBox(g, blued, 0.036, 0.048, 0.110, 0, 0.014, 0.038);            // receiver
  gpBox(g, inner, 0.037, 0.006, 0.094, 0, 0.036, 0.038);
  gpBox(g, inner, 0.006, 0.024, 0.048, 0.019, 0.014, 0.020);        // ejection port
  gpBox(g, bright, 0.014, 0.010, 0.030, 0.010, 0.002, 0.020, 0.30); // shell lifter
  // Barrel and the tube magazine under it.
  gpCyl(g, blued, 0.0175, 0.0175, 0.200, 14, 0, 0.020, -0.116);
  gpCyl(g, inner, 0.0135, 0.0135, 0.012, 12, 0, 0.020, -0.210);
  gpCyl(g, blued, 0.0135, 0.0135, 0.170, 12, 0, -0.014, -0.100);
  gpCyl(g, steel, 0.0155, 0.0155, 0.014, 12, 0, -0.014, -0.180);    // tube cap
  gpBox(g, steel, 0.016, 0.024, 0.014, 0, 0.004, -0.152);           // barrel clamp
  // The slide handle racks back and forward as one.
  gpPart(g, 'main', () => {
    // Ribbed pump handle.
    gpCyl(g, poly, 0.026, 0.026, 0.090, 14, 0, 0.002, -0.078);
    for (let i = 0; i < 7; i++) gpCyl(g, inner, 0.0265, 0.0265, 0.006, 14, 0, 0.002, -0.112 + i * 0.012);
  });
  // Side saddle: four spare shells, brass heads out.
  for (let i = 0; i < 4; i++) {
    gpCyl(g, hull, 0.0090, 0.0090, 0.040, 10, -0.022, 0.026 - i * 0.019, 0.040);
    gpCyl(g, brass, 0.0095, 0.0095, 0.010, 10, -0.022, 0.026 - i * 0.019, 0.062);
  }
  gpBox(g, steel, 0.005, 0.086, 0.052, -0.020, -0.002, 0.040);      // saddle plate
  // Bird's-head grip and trigger.
  gpPlate(g, grip, [[0.072,-0.014],[0.100,-0.026],[0.100,-0.086],[0.070,-0.096],[0.052,-0.052],[0.050,-0.018]], 0.038, 0);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.040, 0.004, 0.026, 0, -0.032 - i * 0.018, 0.076 + i * 0.004, 0.20);
  gpMesh(g, new THREE.TorusGeometry(0.019, 0.0036, 6, 12, Math.PI * 1.05), blued, 0, -0.022, 0.052, 0, Math.PI/2, -0.4);
  gpBox(g, bright, 0.005, 0.015, 0.005, 0, -0.012, 0.052, 0.2);
  gpBox(g, bright, 0.010, 0.008, 0.014, -0.016, -0.004, 0.076);     // safety button
  gpBox(g, bright, 0.005, 0.012, 0.006, 0, 0.040, -0.196);          // bead sight
  return gpDone(g, { muzzle: [0.020, -0.226], kick: 0.034, held: HELD_PISTOL });
}

function buildM1Garand() {
  // 🔫 M1 Garand: full-length walnut, en-bloc clip well, op rod down the right
  // side, gas cylinder and bayonet lug at the muzzle, aperture rear sight.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const wood = GUN_MATS.wood(), inner = GUN_MATS.inner(), poly = GUN_MATS.polymer();
  gpBox(g, steel, 0.034, 0.048, 0.190, 0, 0.010, 0.050);               // receiver
  gpBox(g, inner, 0.035, 0.008, 0.170, 0, 0.032, 0.050);               // top flat
  gpBox(g, inner, 0.005, 0.018, 0.058, 0.018, 0.014, 0.020);           // clip ejection
  // Butt stock and wrist, one continuous piece of walnut.
  gpPlate(g, wood, [
    [0.140,-0.026],[0.166,0.012],[0.300,0.018],[0.334,-0.008],[0.330,-0.056],
    [0.212,-0.066],[0.176,-0.052],[0.150,-0.048],
  ], 0.042, 0);
  gpBox(g, poly, 0.044, 0.050, 0.010, 0, -0.014, 0.340, 0.10);         // butt plate
  gpBox(g, inner, 0.043, 0.004, 0.070, 0, 0.014, 0.256);               // comb seam
  // Forend and upper hand guard.
  gpPlate(g, wood, [[-0.042,0.006],[-0.020,0.026],[-0.250,0.026],[-0.270,0.004],[-0.248,-0.024],[-0.040,-0.024]], 0.046, 0);
  gpPlate(g, wood, [[-0.062,0.030],[-0.044,0.046],[-0.210,0.046],[-0.228,0.030]], 0.040, 0);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.048, 0.006, 0.008, 0, 0.000, -0.110 - i * 0.052);
  // Barrel, gas cylinder, front sight, bayonet lug.
  gpCyl(g, blued, 0.0078, 0.0078, 0.330, 18, 0, 0.008, -0.212);
  gpCyl(g, steel, 0.0118, 0.0118, 0.070, 16, 0, 0.008, -0.336);        // gas cylinder
  gpBox(g, steel, 0.020, 0.032, 0.018, 0, 0.028, -0.360);              // front sight base
  [-1, 1].forEach(sd => gpBox(g, steel, 0.005, 0.026, 0.014, sd * 0.008, 0.042, -0.360)); // ears
  gpBox(g, bright, 0.003, 0.018, 0.003, 0, 0.042, -0.360);             // post
  gpBox(g, steel, 0.012, 0.020, 0.030, 0, -0.008, -0.372);             // bayonet lug
  gpCyl(g, inner, 0.0055, 0.0055, 0.012, 12, 0, 0.008, -0.378);        // bore
  // Op rod along the right flank — the Garand's signature.
  gpBox(g, bright, 0.008, 0.010, 0.300, 0.020, 0.000, -0.140);
  gpBox(g, bright, 0.012, 0.014, 0.028, 0.020, 0.004, 0.014);          // op rod handle
  // Aperture rear sight with its knobs.
  gpBox(g, steel, 0.028, 0.016, 0.024, 0, 0.042, 0.124);
  gpCyl(g, inner, 0.0035, 0.0035, 0.008, 10, 0, 0.046, 0.124);
  [-1, 1].forEach(sd => gpCyl(g, bright, 0.0060, 0.0060, 0.010, 10, sd * 0.017, 0.040, 0.124, 0, Math.PI/2));
  // Trigger group + magazine floor.
  gpBox(g, steel, 0.030, 0.016, 0.070, 0, -0.020, 0.040);
  gpMesh(g, new THREE.TorusGeometry(0.020, 0.0034, 6, 12, Math.PI * 1.05), steel, 0, -0.036, 0.052, 0, Math.PI/2, -0.4);
  gpBox(g, bright, 0.005, 0.015, 0.005, 0, -0.028, 0.052, 0.2);
  gpBox(g, bright, 0.016, 0.008, 0.014, 0, -0.026, 0.096);             // safety
  return gpDone(g, { muzzle: [0.008, -0.392], kick: 0.020 });
}
function buildCyroclasm() {
  // ❄️ CYROCLASM, the default model, built from the model sheet: a squared muzzle ringed with ice crystals, a dark barrel in pale armour with an energy line
  // stepping down each side and icicles hanging under it, a lit module on top, a six-point snowflake on each flank, and a hooked stock with a lit chevron.
  // Outlines are in the sheet's left-view pixels (muzzle on the left); `at` turns them into model units.
  const g = new THREE.Group();
  const flat = (color, own) => new THREE.MeshPhongMaterial({ color, emissive: own, shininess: 60, specular: 0x9fc7ee, flatShading: true });
  const armor = flat(0xe6f3ff, 0x55687f), body = flat(0x8fa8c8, 0x263852), dark = flat(0x2a3242, 0x101a2a), frost = flat(0xb7d9ff, 0x3a5c80);
  const lit = color => new THREE.MeshBasicMaterial({ color });
  const energy = lit(0x00e6ff), core = lit(0xe8ffff);
  const faceted = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const K = 0.00032, KY = 0.00036, at = (px, py) => [0.075 + (px - 1400) * K, 0.012 - (py - 200) * KY];
  const poly = (mat, width, pts, x = 0) => gpPlate(g, mat, pts.map(([px, py]) => at(px, py)), width, x);
  // Ice is painted one colour per facet, by which way the facet faces, so every crystal keeps its cut edges on any map.
  const shades = [0x3fa9ee, 0x6fd0fa, 0x8fe8ff, 0xc4f4ff, 0xf2fdff].map(c => new THREE.Color(c));
  const sun = new THREE.Vector3(0.45, 0.8, -0.4).normalize();
  const ice = tris => {                                                  // tris: [[a, b, c], …] of THREE.Vector3
    const pos = [], col = [], n = new THREE.Vector3(), e = new THREE.Vector3();
    tris.forEach(([a, b, c], i) => {
      n.subVectors(b, a).cross(e.subVectors(c, a)).normalize();
      const shade = shades[Math.max(0, Math.min(4, Math.round((Math.abs(n.dot(sun)) * 0.75 + (i % 3) * 0.13) * 4)))];
      for (const v of [a, b, c]) { pos.push(v.x, v.y, v.z); col.push(shade.r, shade.g, shade.b); }
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const m = gpMesh(g, geo, faceted); return m;
  };
  // A spike of ice: five sides, widest a quarter of the way up, from `base` to `tip` (both [x, px, py]).
  const shard = (base, tip, r) => {
    const A = new THREE.Vector3(base[0], at(base[1], base[2])[1], at(base[1], base[2])[0]);
    const B = new THREE.Vector3(tip[0], at(tip[1], tip[2])[1], at(tip[1], tip[2])[0]);
    const dir = B.clone().sub(A), side = new THREE.Vector3(1, 0, 0).cross(dir);
    if (side.lengthSq() < 1e-8) side.set(0, 1, 0).cross(dir);
    side.normalize();
    const other = dir.clone().normalize().cross(side), waist = A.clone().addScaledVector(dir, 0.28);
    const ring = [0, 1, 2, 3, 4].map(i => { const a = i * Math.PI * 0.4; return waist.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(other, Math.sin(a) * r); });
    const tris = [];
    ring.forEach((p, i) => { const q = ring[(i + 1) % 5]; tris.push([p, q, B], [q, p, A]); });
    return ice(tris);
  };
  // ── the muzzle: a squared block, a lit rim round a dark mouth
  const front = at(196, 0)[0], muzzleY = at(0, 196)[1];
  const ringOf = (mat, w, h, iw, ih, z, deep) => gpTube8(g, mat, [w, -h, h, 0.007], [iw, -ih, ih, 0.003], z, deep).position.y = muzzleY;
  ringOf(frost, 0.027, 0.029, 0.016, 0.017, front, 90 * K);
  ringOf(armor, 0.021, 0.023, 0.014, 0.015, front - 0.005, 0.006);
  ringOf(energy, 0.016, 0.017, 0.010, 0.011, front - 0.0058, 0.002);
  gpBox(g, dark, 0.034, 0.036, 0.004, 0, muzzleY, front + 90 * K - 0.002);
  gpBox(g, energy, 0.010, 0.011, 0.002, 0, muzzleY, front + 90 * K - 0.0055);
  poly(armor, 0.060, [[200, 188], [372, 188], [366, 224], [204, 224]]);
  // ice round the muzzle: the long spike forward, the big three raked back on top, smaller ones under and beside it
  shard([0, 232, 176], [0, 34, 183], 0.012);
  shard([0, 292, 152], [-0.004, 212, 72], 0.015);
  shard([0.006, 345, 142], [0.010, 330, 62], 0.014);
  shard([-0.006, 405, 140], [-0.012, 492, 72], 0.016);
  shard([0, 262, 158], [0, 108, 108], 0.011);
  shard([0, 262, 238], [0, 232, 322], 0.012);
  shard([0, 232, 222], [0, 112, 262], 0.009);
  shard([0, 320, 234], [0, 366, 296], 0.008);
  for (const s of [-1, 1]) {
    shard([s * 0.020, 236, 170], [s * 0.040, 128, 146], 0.008);
    shard([s * 0.020, 236, 218], [s * 0.036, 122, 232], 0.007);
    shard([s * 0.021, 320, 160], [s * 0.034, 424, 108], 0.008);
  }
  // ── the barrel: a dark core, pale armour stepped along it
  poly(dark, 0.034, [[270, 140], [830, 130], [830, 262], [270, 250]]);
  poly(body, 0.040, [[350, 142], [560, 138], [550, 168], [360, 172]]);
  poly(armor, 0.043, [[712, 118], [880, 112], [880, 182], [716, 182]]);
  poly(dark, 0.039, [[560, 232], [880, 226], [880, 268], [575, 268]]);
  poly(body, 0.040, [[300, 232], [470, 232], [462, 254], [306, 254]]);
  // the vented block ahead of the module, with three lit slots
  poly(armor, 0.040, [[836, 80], [1040, 76], [1040, 122], [836, 126]]);
  for (let i = 0; i < 3; i++) gpBox(g, energy, 0.020, 0.0024, 26 * K, 0, at(0, 76)[1], at(878 + i * 50, 0)[0]);
  poly(dark, 0.034, [[870, 120], [1110, 108], [1110, 140], [870, 142]]);
  // ── the receiver
  poly(dark, 0.048, [[826, 128], [1440, 108], [1456, 296], [1088, 308], [1070, 262], [826, 258]]);
  poly(body, 0.052, [[880, 178], [1150, 172], [1128, 214], [900, 218]]);
  poly(armor, 0.054, [[1018, 134], [1190, 128], [1178, 176], [1024, 180]]);
  poly(armor, 0.052, [[1378, 150], [1446, 146], [1446, 196], [1384, 196]]);
  poly(body, 0.044, [[790, 258], [1010, 258], [996, 300], [800, 300]]);
  poly(dark, 0.052, [[940, 244], [1100, 244], [1092, 286], [950, 286]]);
  // the module on top: dark, with lit bars down each side and a pale cap behind it
  poly(dark, 0.036, [[1105, 112], [1122, 34], [1318, 36], [1318, 114]]);
  for (let i = 0; i < 3; i++) {
    const x = 1150 + i * 52;
    poly(energy, 0.039, [[x, 96], [x + 4, 46], [x + 30, 46], [x + 26, 96]]);
    gpBox(g, core, 0.018, 0.0016, 20 * K, 0, at(0, 33)[1], at(x + 18, 0)[0]);
  }
  poly(armor, 0.040, [[1318, 32], [1432, 34], [1436, 122], [1318, 122]]);
  // ── the energy line down each flank: flat, a step up, flat again, then up into the snowflake
  const line = [[372, 224], [566, 224], [600, 206], [824, 206], [868, 206], [912, 192], [1180, 192]];
  line.slice(1).forEach(([bx, by], i) => {
    const [ax, ay] = line[i], x = i < 3 ? 0.0224 : 0.0276;       // it rides out over the receiver once it gets there
    for (const s of [-1, 1]) {
      poly(energy, 0.0022, [[ax - 3, ay - 11], [bx + 3, by - 11], [bx + 3, by + 11], [ax - 3, ay + 11]], s * x);
      poly(core, 0.001, [[ax, ay - 3], [bx, by - 3], [bx, by + 3], [ax, ay + 3]], s * (x + 0.0013));
    }
  });
  // ── icicles under the barrel, and one under the receiver
  [[420, 246, 398, 0.0085], [462, 246, 292, 0.006], [505, 250, 310, 0.0065], [545, 254, 332, 0.007], [580, 258, 392, 0.0085], [628, 262, 308, 0.0055], [668, 264, 300, 0.0065], [996, 292, 388, 0.007]]
    .forEach(([px, top, tip, r], i) => { for (const s of i === 7 ? [-1, 1] : [(i % 2 ? 1 : -1)]) shard([s * 0.015, px, top - 6], [s * 0.016, px + 2, tip], r); });
  // ── the snowflake on each flank: six cut-crystal arms round a bright heart
  const hearts = [];
  const HX = 0.0345, centre = at(1295, 203);
  for (const s of [-1, 1]) {
    poly(dark, 0.006, [[1215, 160], [1295, 118], [1375, 160], [1375, 248], [1295, 290], [1215, 248]], s * 0.027);
    for (let arm = 0; arm < 12; arm++) {
      const main = arm % 2 === 0, a = Math.PI / 2 + arm * Math.PI / 6;       // six long arms, a short point between each pair
      const len = main ? 0.054 : 0.026, wide = main ? 0.0125 : 0.0062;
      const P = (r, off, out) => new THREE.Vector3(s * (HX + out), centre[1] + Math.sin(a) * r + Math.cos(a) * off, centre[0] + Math.cos(a) * r - Math.sin(a) * off);
      const root = P(0.006, 0, 0), left = P(len * 0.6, wide, -0.001), tip = P(len, 0, -0.001), right = P(len * 0.6, -wide, -0.001), ridge = P(len * 0.58, 0, main ? 0.0075 : 0.0045);
      ice([[root, left, ridge], [left, tip, ridge], [tip, right, ridge], [right, root, ridge]]);
    }
    const heart = gpMesh(g, new THREE.OctahedronGeometry(0.0105, 1), core, s * (HX + 0.007), centre[1], centre[0]); hearts.push(heart);
  }
  // ── the magazine: raked forward, lit bars on it, a pale shoe. Its own part, so the reload takes it out
  gpPart(g, 'magazine', () => {
    poly(dark, 0.036, [[1088, 290], [1204, 290], [1150, 424], [1040, 412]]);
    poly(body, 0.040, [[1090, 292], [1200, 292], [1190, 318], [1080, 318]]);
    for (const x of [0, 30]) poly(energy, 0.0395, [[1108 + x, 332], [1124 + x, 332], [1096 + x, 398], [1080 + x, 396]]);
    poly(armor, 0.044, [[1038, 408], [1164, 420], [1148, 458], [1022, 442]]);
  }, { x: 0, y: at(0, 292)[1], z: at(1145, 0)[0] });
  // ── grip, trigger and guard
  poly(dark, 0.034, [[1328, 288], [1446, 284], [1520, 448], [1406, 462]]);
  poly(body, 0.037, [[1338, 292], [1380, 292], [1442, 446], [1410, 452]]);
  for (const [x, y] of [[1398, 346], [1424, 394]]) poly(armor, 0.0384, [[x, y], [x + 44, y - 12], [x + 60, y + 22], [x + 16, y + 34]]);
  poly(armor, 0.042, [[1400, 450], [1522, 436], [1538, 472], [1418, 488]]);
  poly(body, 0.012, [[1196, 330], [1338, 336], [1344, 352], [1196, 346]]);
  poly(armor, 0.008, [[1264, 298], [1284, 298], [1272, 332], [1256, 326]]);
  // ── the stock: a bar back to a hooked end with a lit chevron
  poly(body, 0.036, [[1446, 160], [1620, 160], [1620, 232], [1456, 240]]);
  poly(armor, 0.042, [[1470, 146], [1612, 142], [1612, 190], [1470, 194]]);
  poly(dark, 0.034, [[1556, 214], [1640, 196], [1800, 196], [1800, 372], [1744, 372], [1700, 292], [1590, 262]]);
  poly(armor, 0.039, [[1606, 128], [1796, 128], [1796, 190], [1606, 190]]);
  poly(armor, 0.040, [[1792, 112], [1866, 116], [1862, 388], [1790, 386]]);
  poly(armor, 0.037, [[1748, 348], [1830, 348], [1840, 390], [1754, 388]]);
  poly(body, 0.043, [[1800, 190], [1840, 190], [1836, 330], [1800, 330]]);
  for (const [mat, w, t] of [[energy, 0.038, 9], [core, 0.0388, 3]]) {
    poly(mat, w, [[1644, 232 - t], [1748, 276 - t], [1748, 276 + t], [1644, 232 + t]]);
    poly(mat, w, [[1748 - t, 272], [1748 + t, 272], [1768 + t, 362], [1768 - t, 362]]);
  }
  const flash = gpFlashBall(0x87eaff, 0.030);
  flash.visible = false; flash.position.set(0, muzzleY, front - 0.03); g.add(flash);
  g._flash = flash; g._kickZ = 0.012;
  g._greebled = true; g._handDetailed = true; g._blended = g._precisionFinish = true;   // no auto plates over the ice,
  g._hasDefaultAimer = true;                                                            // and no bolted-on iron sights: aiming brings up the see-through sight
  // the cold breathes: the line and the hearts slowly brighten and dim
  const bright = new THREE.Color(0x9ff7ff), base = new THREE.Color(0x00e6ff);
  g._tick = (dt, now) => {
    const w = 0.5 + 0.5 * Math.sin(now * 3.2);
    energy.color.copy(base).lerp(bright, w * 0.55);
    hearts.forEach(h => h.scale.setScalar(0.9 + w * 0.28));
  };
  g._calm = () => { energy.color.copy(base); hearts.forEach(h => h.scale.setScalar(1)); };
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildStormBloom() {
  // ⚡ STORM BLOOM, the default model, built from the model sheet: two stacked square muzzles, a heavy armoured barrel with lightning running down each side,
  // a lit rail on top and a lit pod underneath (the pod comes out to reload), a six-petal crystal flower on each flank of the receiver, and a hooked stock
  // with a glowing Y on its back. Outlines are in the sheet's left-view pixels (muzzle on the left); `at` turns them into model units.
  const g = new THREE.Group();
  // (a little of each colour is its own light, so the armour reads as the sheet's violet-grey instead of black on a dim map)
  const flat = (color, own) => new THREE.MeshPhongMaterial({ color, emissive: own, shininess: 38, specular: 0x4a4270, flatShading: true });
  const armor = flat(0x2b2e3a, 0x1b1830), frame = flat(0x5b5f78, 0x211f38), trim = flat(0xa7a9c7, 0x35334f);
  const lit = color => new THREE.MeshBasicMaterial({ color });
  const energy = lit(0xb34dff), core = lit(0xf2e6ff);
  const K = 0.000335, at = (px, py) => [0.078 + (px - 1240) * K, 0.006 - (py - 235) * K];
  const poly = (mat, width, pts) => gpPlate(g, mat, pts.map(([px, py]) => at(px, py)), width, 0);
  // ── the two muzzles: an eight-sided ring each, a dark mouth and a bar of light in it
  const front = at(36, 0)[0], deep = 100 * K;
  for (const py of [163, 322]) {
    const y = at(0, py)[1];
    gpTube8(g, trim, [0.028, -0.0268, 0.0268, 0.010], [0.019, -0.0172, 0.0172, 0.006], front, deep).position.y = y;
    gpBox(g, armor, 0.040, 0.036, 0.004, 0, y, front + deep - 0.003);                     // the back of the mouth
    gpBox(g, energy, 0.024, 0.0125, 0.003, 0, y, front + deep - 0.0065);
    gpBox(g, core, 0.017, 0.0065, 0.002, 0, y, front + deep - 0.0085);
  }
  // ── the barrel
  poly(armor, 0.048, [[128, 122], [215, 105], [848, 105], [848, 385], [500, 385], [478, 362], [150, 366], [128, 340]]);
  poly(frame, 0.051, [[135, 124], [330, 113], [545, 113], [525, 148], [160, 156]]);        // armour layers along the top and bottom
  poly(frame, 0.051, [[190, 322], [466, 320], [492, 358], [215, 364]]);
  poly(trim, 0.030, [[215, 78], [300, 78], [312, 106], [215, 106]]);
  poly(armor, 0.036, [[300, 86], [448, 86], [478, 114], [300, 114]]);
  poly(energy, 0.022, [[152, 106], [158, 84], [208, 84], [214, 106]]);
  poly(trim, 0.054, [[330, 112], [505, 112], [490, 130], [345, 130]]);
  poly(energy, 0.053, [[162, 350], [212, 350], [206, 374], [172, 374]]);
  // the lit rail
  poly(frame, 0.040, [[542, 114], [575, 68], [790, 62], [820, 100], [820, 114]]);
  for (let i = 0; i < 4; i++) {
    const x = 580 + i * 58;
    poly(energy, 0.043, [[x, 104], [x + 12, 74], [x + 34, 74], [x + 24, 104]]);
    gpBox(g, core, 0.022, 0.0016, 18 * K, 0, at(0, 62)[1], at(x + 26, 0)[0]);
    poly(energy, 0.026, [[x + 10, 76], [x + 16, 62], [x + 38, 62], [x + 32, 76]]);
  }
  // the pod underneath: its own part, so the reload takes it out
  gpPart(g, 'magazine', () => {
    poly(frame, 0.052, [[488, 362], [522, 322], [815, 322], [818, 420], [562, 422]]);
    poly(trim, 0.055, [[538, 398], [805, 398], [818, 424], [560, 424]]);
    for (let i = 0; i < 4; i++) { const x = 566 + i * 50; poly(energy, 0.057, [[x, 346], [x + 20, 346], [x + 46, 396], [x + 26, 396]]); poly(core, 0.0578, [[x + 8, 354], [x + 15, 354], [x + 37, 388], [x + 30, 388]]); }
  }, { x: 0, y: at(0, 322)[1], z: at(660, 0)[0] });
  // ── lightning down both flanks: a violet streak with a white-hot middle
  const streak = (pts, thick) => {
    for (const side of [-1, 1]) for (let i = 0; i + 1 < pts.length; i++) {
      const [z0, y0] = at(...pts[i]), [z1, y1] = at(...pts[i + 1]), len = Math.hypot(z1 - z0, y1 - y0), turn = Math.atan2(-(y1 - y0), z1 - z0);
      const t = thick * (1 - 0.35 * Math.abs(i / (pts.length - 1) - 0.5)) * K;
      gpBox(g, energy, 0.0010, t, len + t * 0.5, side * 0.0262, (y0 + y1) / 2, (z0 + z1) / 2, turn);
      gpBox(g, core, 0.0010, t * 0.42, len + t * 0.2, side * 0.0267, (y0 + y1) / 2, (z0 + z1) / 2, turn);
    }
  };
  streak([[140, 238], [225, 237]], 20);
  streak([[225, 240], [268, 244], [330, 284], [394, 296], [432, 262], [482, 248], [532, 197], [592, 190], [640, 177]], 18);
  streak([[432, 262], [518, 270], [562, 236], [690, 232], [722, 254], [826, 252]], 15);
  streak([[330, 284], [292, 296], [250, 301]], 10);
  // ── the receiver
  poly(trim, 0.056, [[845, 70], [908, 62], [908, 116], [845, 122]]);
  poly(frame, 0.044, [[906, 66], [1000, 56], [1040, 30], [1172, 30], [1206, 62], [1206, 116], [906, 116]]);
  poly(armor, 0.047, [[1052, 44], [1158, 44], [1180, 70], [1040, 70]]);
  poly(armor, 0.054, [[845, 110], [1292, 110], [1366, 152], [1370, 290], [1340, 300], [1340, 340], [1290, 344], [1290, 380], [886, 385], [886, 342], [845, 340]]);
  poly(trim, 0.052, [[1155, 106], [1290, 106], [1304, 150], [1155, 162]]);
  poly(frame, 0.058, [[1136, 250], [1216, 256], [1214, 292], [1136, 296]]);
  poly(trim, 0.057, [[1192, 300], [1252, 300], [1240, 348], [1192, 344]]);
  poly(energy, 0.060, [[1322, 180], [1368, 180], [1368, 212], [1322, 212]]);
  // ── the bloom: six faceted crystal petals on each flank, round a white heart
  const facets = [0xcb6dff, 0xe5b8ff, 0x8f62f0, 0xb98cff].map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  const heart = at(1028, 226), flower = new THREE.Group(); g.add(flower);
  const tips = [[1042, 48], [848, 130], [846, 292], [988, 386], [1148, 308], [1180, 164]];
  for (const side of [-1, 1]) tips.forEach((tip, n) => {
    const [tz, ty] = at(...tip), dz = tz - heart[0], dy = ty - heart[1], len = Math.hypot(dz, dy), wide = len * 0.27;
    const pt = (along, across, x) => new THREE.Vector3(side * x, heart[1] + dy * along + dz / len * across, heart[0] + dz * along - dy / len * across);
    const base = 0.0300, C = pt(0.06, 0, base), L = pt(0.62, wide, base + 0.002), T = pt(1, 0, base + 0.001), R = pt(0.62, -wide, base + 0.002), M = pt(0.56, 0, base + 0.0105 + (n % 2) * 0.0012);
    [[C, L, M], [L, T, M], [T, R, M], [R, C, M]].forEach((tri, f) => {
      const geo = new THREE.BufferGeometry().setFromPoints(tri); geo.computeVertexNormals();
      flower.add(new THREE.Mesh(geo, facets[(f + n) % 4]));
    });
  });
  const hearts = [-1, 1].map(side => { const m = gpMesh(flower, new THREE.OctahedronGeometry(0.0095), core, side * 0.0405, heart[1], heart[0]); return m; });
  // ── grip and trigger
  poly(armor, 0.036, [[1122, 332], [1292, 330], [1352, 442], [1345, 458], [1228, 502], [1196, 498], [1214, 455], [1150, 372]]);
  poly(energy, 0.040, [[1154, 388], [1190, 376], [1200, 394], [1164, 408]]);
  poly(energy, 0.040, [[1184, 438], [1222, 424], [1232, 444], [1194, 458]]);
  poly(trim, 0.043, [[1196, 490], [1332, 440], [1352, 456], [1345, 472], [1226, 528], [1206, 516]]);
  poly(frame, 0.012, [[1040, 384], [1056, 384], [1070, 414], [1142, 412], [1150, 366], [1164, 368], [1156, 428], [1060, 430]]);   // the guard
  poly(trim, 0.006, [[1092, 382], [1106, 382], [1100, 408], [1090, 406]]);                                                      // the trigger
  // ── the neck and the hooked stock
  poly(armor, 0.032, [[1352, 168], [1480, 190], [1480, 292], [1352, 292]]);
  poly(energy, 0.035, [[1362, 186], [1392, 190], [1392, 214], [1362, 212]]);
  poly(armor, 0.040, [[1470, 192], [1668, 192], [1668, 420], [1604, 436], [1544, 342], [1470, 290]]);
  poly(trim, 0.048, [[1466, 150], [1504, 124], [1655, 124], [1702, 168], [1694, 214], [1506, 214], [1474, 190]]);
  poly(frame, 0.045, [[1344, 264], [1466, 258], [1546, 318], [1630, 420], [1668, 408], [1666, 452], [1592, 450], [1516, 348], [1414, 298], [1344, 298]]);
  poly(trim, 0.052, [[1662, 170], [1702, 182], [1702, 424], [1664, 448], [1650, 424], [1650, 214]]);
  streak([[1500, 236], [1554, 262], [1578, 300]], 15);
  poly(energy, 0.047, [[1554, 304], [1576, 298], [1612, 362], [1596, 372]]);
  const back = at(1702, 0)[0] + 0.0022, yy = py => at(0, py)[1];
  for (const side of [-1, 1]) gpBox(g, energy, 0.0042, 0.030, 0.0012, side * 0.0088, yy(262), back, 0, 0, side * -0.66);      // the Y on the back
  gpBox(g, energy, 0.0044, 0.036, 0.0012, 0, yy(346), back); gpBox(g, core, 0.0018, 0.032, 0.0006, 0, yy(346), back + 0.0008);
  const flash = gpFlashBall(0xd9a8ff, 0.038);
  flash.visible = false; flash.position.set(0, 0.002, front - 0.020); g.add(flash);
  g._flash = flash; g._kickZ = 0.018; g._greebled = true; g._handDetailed = true; g._blended = g._precisionFinish = true;   // (no added joint plates or receiver hardware: the blocks and the lightning are the design)
  const rest = new THREE.Color(0xb34dff), surge = new THREE.Color(0xdc9cff);
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    const reloading = g._reloadStart && g._reloadDur && !g._inspectMode;
    const crackle = Math.max(0, Math.sin(now * 23) * Math.sin(now * 7.3));                         // a slow glow with the odd crackle on top
    energy.color.copy(rest).lerp(surge, Math.min(1, 0.25 + 0.25 * Math.sin(now * 2.4) + (reloading ? 0 : crackle * 0.7)));
    for (const m of hearts) { m.scale.setScalar(1 + 0.14 * Math.sin(now * 3.4)); m.rotation.x = now * 0.9; }
  };
  g._calm = () => { energy.color.copy(rest); for (const m of hearts) { m.scale.setScalar(1); m.rotation.x = 0; } };
  g.position.set(0.12, -0.1, -0.25); return g;
}
function buildThrowingKnives() {
  // 🔪 Three balanced throwing knives fanned in the hand: full-tang blades with
  // a centre fuller, cord-wrapped handles and a lanyard ring on each butt. Not
  // three identical slabs — each sits at its own angle in the fan.
  let ammoGroup = null;
  const g = _throwableHolder(gg => {
    const steel = new THREE.MeshPhongMaterial({ color: 0x9aa2ac, shininess: 128, specular: 0xffffff });
    const edge  = new THREE.MeshPhongMaterial({ color: 0xd6dbe2, shininess: 160, specular: 0xffffff });
    const cord  = new THREE.MeshPhongMaterial({ color: 0x2a2b2f, shininess: 26, specular: 0x4e5158 });
    const inner = new THREE.MeshPhongMaterial({ color: 0x1c1f23, shininess: 20, specular: 0x33373c });
    const ammo = new THREE.Group();
    ammo._n = 3;
    ammoGroup = ammo;
    gg.add(ammo);
    [-1, 0, 1].forEach((k, n) => {
      const kn = new THREE.Group();
      // Blade: a flat diamond with a bright edge strip and a dark fuller.
      gpMesh(kn, new THREE.BoxGeometry(0.030, 0.004, 0.130), steel, 0, 0, -0.075);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.052, 4), edge);
      tip.rotation.x = -Math.PI / 2; tip.rotation.z = Math.PI / 4;
      tip.scale.set(1, 1, 0.25); tip.position.set(0, 0, -0.164); kn.add(tip);
      gpMesh(kn, new THREE.BoxGeometry(0.008, 0.005, 0.100), inner, 0, 0, -0.072);
      [-1, 1].forEach(sd => {
        gpMesh(kn, new THREE.BoxGeometry(0.005, 0.0044, 0.130), edge, sd * 0.0135, 0, -0.075);
      });
      // Cord-wrapped handle with visible turns, and a lanyard ring.
      gpMesh(kn, new THREE.BoxGeometry(0.032, 0.008, 0.010), steel, 0, 0, -0.006);
      gpMesh(kn, new THREE.BoxGeometry(0.018, 0.014, 0.080), cord, 0, 0, 0.038);
      for (let i = 0; i < 7; i++) {
        gpMesh(kn, new THREE.BoxGeometry(0.020, 0.016, 0.005), inner, 0, 0, 0.008 + i * 0.011);
      }
      gpMesh(kn, new THREE.TorusGeometry(0.008, 0.0022, 5, 10), steel, 0, 0, 0.086, 0, Math.PI / 2);
      kn.position.set(k * 0.030, k * 0.006, n * 0.004);
      kn.rotation.set(0, k * 0.34, k * 0.16);
      ammo.add(kn);
    });
  });
  if (ammoGroup) g._parts = Object.assign(g._parts || {}, { ammo: ammoGroup });
  g._greebled = true; g._handDetailed = true; return g;
}
// ── Rich weapon model factory with shape variants, scopes, accessories ────
// opts: {
//   bodyShape: 'classic'|'bullpup'|'pistol'|'compact'|'sniper'|'shotgun'|'futuristic'|'heavy'
//   bodyColor, accentColor, barrelColor
//   barrelLen, barrelR, barrelCount (1=normal, 2=double-barrel)
//   suppressor: boolean
//   scope: 'none'|'red_dot'|'acog'|'sniper'|'holo'
//   foregrip: boolean
//   magType: 'box'|'drum'|'banana'|'pan'|'hidden'
//   stock: 'classic'|'skeleton'|'folding'|'hidden'|'bullpup'
//   topRail: boolean (rail along top)
//   emissive: boolean (use MeshBasicMaterial for accent glow effect)
//   ejectionPort: boolean
//   flashColor: hex (muzzle flash color)
//   kickZ: number
// }
// Throwable models — built from primitives, no gun chassis.
// IMPORTANT: must include a `_flash` Object3D — the fire/fanfire code
// accesses model._flash.visible / .getWorldPosition unconditionally.
function _throwableHolder(meshFn) {
  const g = new THREE.Group();
  meshFn(g);
  // Invisible muzzle stand-in so firing code doesn't crash on undefined.
  const flash = new THREE.Object3D();
  flash.position.set(0, 0, -0.20); // pretend muzzle ~20cm in front
  g.add(flash);
  g._flash = flash;
  g._throwable = true;   // held IN the hand, so attachViewHands skips it
  g.position.set(0.16, -0.10, -0.22);
  return g;
}
function buildThrowingAxes() {
  // 🪓 Tomahawk: a forged head with a flared bit, a bearded lower edge and a
  // hammer poll, wedged onto a hickory haft through a real eye, with the wedge
  // showing end-on at the top and a leather wrap at the throwing end.
  const g = _throwableHolder(gg => {
    const wood  = new THREE.MeshPhongMaterial({ color: 0x7a5734, shininess: 44, specular: 0x9d8460 });
    const wrap  = new THREE.MeshPhongMaterial({ color: 0x3a2417, shininess: 22, specular: 0x5c4030 });
    const steel = new THREE.MeshPhongMaterial({ color: 0x7d858f, shininess: 118, specular: 0xdfe6ee });
    const edge  = new THREE.MeshPhongMaterial({ color: 0xc9d0d8, shininess: 160, specular: 0xffffff });
    const inner = new THREE.MeshPhongMaterial({ color: 0x1c1f23, shininess: 20, specular: 0x33373c });
    // Haft: tapered, with a swell at the butt so it cannot slip.
    gpMesh(gg, new THREE.CylinderGeometry(0.013, 0.019, 0.230, 10), wood, 0, 0.006, -0.020, Math.PI / 2);
    gpMesh(gg, new THREE.CylinderGeometry(0.022, 0.017, 0.030, 10), wood, 0, 0.006, 0.088, Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      gpMesh(gg, new THREE.CylinderGeometry(0.0205, 0.0205, 0.008, 10), wrap, 0, 0.006, 0.036 + i * 0.010, Math.PI / 2);
    }
    // Head: eye, flared bit with a beard, and a hammer poll behind.
    gpMesh(gg, new THREE.BoxGeometry(0.030, 0.046, 0.032), steel, 0, 0.014, -0.104);
    gpMesh(gg, new THREE.BoxGeometry(0.014, 0.086, 0.030), steel, -0.032, 0.026, -0.104);
    gpMesh(gg, new THREE.BoxGeometry(0.016, 0.112, 0.028), edge, -0.052, 0.022, -0.104);
    gpMesh(gg, new THREE.BoxGeometry(0.026, 0.030, 0.026), edge, -0.042, -0.026, -0.104, 0, 0, 0.5);
    gpMesh(gg, new THREE.BoxGeometry(0.036, 0.036, 0.030), steel, 0.030, 0.014, -0.104);
    gpMesh(gg, new THREE.BoxGeometry(0.008, 0.038, 0.032), edge, 0.050, 0.014, -0.104);
    // The wedge, showing end-on where the haft comes through the eye.
    gpMesh(gg, new THREE.BoxGeometry(0.006, 0.030, 0.024), wrap, 0, 0.036, -0.104);
    gpMesh(gg, new THREE.BoxGeometry(0.031, 0.006, 0.033), inner, 0, 0.036, -0.104);
  });
  g._greebled = true; g._handDetailed = true; return g;
}
function buildSupernova() {
  const {g,box,oct,plate,grip,irons,finish}=lpKit();
  const steel=gpFinish(0x353c42,.32,.76,'steel'),red=gpFinish(0x8e2238,.38,.55,'steel');
  const gold=gpFinish(0xb9934c,.28,.80,'steel'),black=gpFinish(0x24292d,.57,.05,'polymer');
  for(const m of [steel,red,gold,black])m.flatShading=true;
  plate(steel,.049,[[-.195,-.026],[-.195,.035],[-.150,.053],[.104,.040],[.132,.019],[.122,-.030],[.061,-.045],[-.133,-.043]]).name='supernova-receiver';
  for(const s of [-1,1]){
    plate(red,.002,[[-.153,.026],[.081,.025],[.104,.010],[.067,-.022],[-.154,-.026]],s*.0265);
    for(let i=0;i<4;i++)box(black,.002,.004,.018,s*.028,-.006,-.125+i*.029,.35);
    for(const z of [-.154,.092])oct(gold,.0035,.0035,.002,s*.029,.015,z,0,Math.PI/2);
    box(gold,.002,.003,.072,s*.0285,.029,-.013);
  }
  for(const z of [-.205,-.304,-.402]){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.046,.0045,4,12),z===-.304?gold:steel);ring.position.set(0,.012,z);g.add(ring);
  }
  for(let i=0;i<4;i++){
    const a=Math.PI/4+i*Math.PI/2;
    box(red,.009,.009,.214,Math.cos(a)*.039,.012+Math.sin(a)*.039,-.304,0,0,a);
    box(gold,.010,.010,.019,Math.cos(a)*.039,.012+Math.sin(a)*.039,-.404,0,0,a);
  }
  const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.029,1),new THREE.MeshBasicMaterial({color:0xffe6a0,toneMapped:false}));core.position.set(0,.012,-.302);core.name='supernova-chamber-star';g.add(core);g._novaCore=core;
  const halo=new THREE.Mesh(new THREE.IcosahedronGeometry(.040,1),new THREE.MeshBasicMaterial({color:0xff743a,transparent:true,opacity:.18,depthWrite:false,wireframe:true,toneMapped:false}));halo.position.copy(core.position);g.add(halo);g._novaHalo=halo;
  box(black,.034,.020,.101,0,-.038,-.142);
  for(let i=0;i<4;i++)box(steel,.036,.003,.009,0,-.050,-.183+i*.025);
  grip(-.032,.034);
  gpPart(g,'magazine',()=>{
    plate(red,.030,[[-.073,-.033],[-.012,-.034],[-.012,-.110],[-.025,-.125],[-.071,-.113]]).name='supernova-stellar-cell';
    box(gold,.034,.010,.062,0,-.111,-.043);
    for(const s of [-1,1])box(black,.0015,.044,.027,s*.017,-.076,-.042);
  },{x:0,y:-.033,z:-.042});
  plate(black,.032,[[.119,-.024],[.125,.025],[.270,.014],[.286,-.063],[.258,-.069],[.219,-.032]]);
  plate(red,.034,[[.152,.012],[.249,.005],[.262,-.027],[.221,-.021]]);
  box(black,.040,.078,.013,0,-.024,.280);
  gpPart(g,'main',()=>{oct(gold,.005,.005,.016,-.034,.023,.064,0,Math.PI/2);}).userData.chargingHandle=true;
  g._anchorOverride={mag:{x:0,y:-.054,z:-.042},breech:{x:-.035,y:.023,z:.064}};
  g.userData.hands={rear:[.004,-.077,.094],front:[-.004,-.043,-.149]};
  irons(.080,.063,-.324,.044,.054);
  return finish(.012,-.430,.024);
}
let _fissionDisc = null;
function fissionDiscModel() {                             // the disc itself: in the hand, and in the air (fission-disc.js)
  if (_fissionDisc) return _fissionDisc.clone();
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
  _fissionDisc=g;return g.clone();
}
function buildFissionDisc() {
  const g=_throwableHolder(root=>{
    const disc=fissionDiscModel();
    disc.scale.setScalar(.6);disc.rotation.x=.65;root.add(disc);root._disc=disc;
  });
  g.position.set(.05,-.13,-.75);
  return g;
}
function buildBoomerang() {
  // 🪃 Boomerang: laminated hardwood with a real airfoil — the top face is
  // curved and the underside flat — plus a burnt ochre dot pattern down both
  // arms and a wrapped grip at the elbow.
  const g = _throwableHolder(gg => {
    const wood  = new THREE.MeshPhongMaterial({ color: 0x8a6134, shininess: 62, specular: 0xc09a68 });
    const dark  = new THREE.MeshPhongMaterial({ color: 0x5a3d1e, shininess: 40, specular: 0x8a6a44 });
    const ochre = new THREE.MeshPhongMaterial({ color: 0xd9a441, shininess: 50, specular: 0xf0d090 });
    const wrap  = new THREE.MeshPhongMaterial({ color: 0x33241a, shininess: 20, specular: 0x584234 });
    [-1, 1].forEach(sd => {
      // Arm: three tapering segments, thicker at the elbow, with a rounded
      // leading edge so it reads as an aerofoil rather than a plank.
      for (let i = 0; i < 3; i++) {
        const w = 0.034 - i * 0.008, h = 0.013 - i * 0.003;
        gpMesh(gg, new THREE.BoxGeometry(w, h, 0.058), i === 2 ? dark : wood, sd * (0.028 + i * 0.042), 0.004 - i * 0.001, -0.024 - i * 0.050, 0, sd * 0.42);
        gpMesh(gg, new THREE.CylinderGeometry(h * 0.5, h * 0.5, 0.058, 8), wood, sd * (0.028 + i * 0.042) - sd * w * 0.42, 0.004 - i * 0.001, -0.024 - i * 0.050, Math.PI / 2, 0, sd * 0.42);
        // Painted dots, the way a real one is decorated.
        for (let d = 0; d < 2; d++) {
          gpMesh(gg, new THREE.CylinderGeometry(0.0042, 0.0042, 0.003, 8), ochre, sd * (0.028 + i * 0.042), 0.011 - i * 0.001, -0.038 - i * 0.050 + d * 0.026);
        }
      }
      gpMesh(gg, new THREE.ConeGeometry(0.012, 0.036, 6), dark, sd * 0.128, 0.002, -0.148, Math.PI / 2, 0, sd * 0.42);
    });
    gpMesh(gg, new THREE.CylinderGeometry(0.022, 0.022, 0.015, 10), wood, 0, 0.004, -0.004);
    for (let i = 0; i < 4; i++) {
      gpMesh(gg, new THREE.BoxGeometry(0.040, 0.017, 0.006), wrap, 0, 0.004, 0.006 + i * 0.009);
    }
  });
  g._greebled = true; g._handDetailed = true; return g;
}
// 🦖 RAPTOR: short, square and angular in black and dark grey. A stubby barrel in a square brake, a straight magazine ahead of the grip, a little angled foregrip, and a strut stock on a hinge.
function buildRaptor() {
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M);
  const shell = lpSteel(0x1d1f23, 0.46, 0.56), grey = lpSteel(0x3b3f45, 0.36, 0.68), edge = lpSteel(0x6a6f77, 0.30, 0.76);
  plate(shell, 0.040, [[-0.128, -0.012], [-0.128, 0.022], [-0.108, 0.042], [0.080, 0.042], [0.096, 0.028], [0.096, -0.014], [0.070, -0.028], [-0.098, -0.028]]);   // the short square body
  plate(grey, 0.0432, [[-0.118, -0.002], [-0.098, 0.030], [0.024, 0.030], [0.052, -0.002]]);                       // the angular side panels
  plate(M.black, 0.0436, [[-0.060, -0.022], [-0.028, 0.002], [-0.018, 0.002], [-0.050, -0.022]]);                  // a slash across them
  box(M.black, 0.022, 0.005, 0.176, 0, 0.0445, -0.014); bits.teeth(grey, 0.025, 0.0482, -0.090, 0.040, 0.016);      // the top rail
  box(M.black, 0.002, 0.014, 0.040, 0.0222, 0.014, -0.014); box(edge, 0.0024, 0.005, 0.026, 0.0226, 0.015, -0.010);   // the ejection port
  plate(shell, 0.034, [[-0.146, -0.010], [-0.146, 0.030], [-0.128, 0.030], [-0.128, -0.010]]);                      // the square nose
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(edge, 0.0012, 0.020, 0.0030, s * 0.0173, 0.010, -0.1425 + i * 0.006, 0.45);
  rod(M.steel, 0.0076, -0.176, -0.146, 0.010);
  box(grey, 0.024, 0.024, 0.024, 0, 0.010, -0.186); rod(M.black, 0.0056, -0.1995, -0.1975, 0.010);                  // the square brake
  for (const s of [-1, 1]) box(M.black, 0.0014, 0.012, 0.0070, s * 0.0121, 0.010, -0.187);
  box(M.black, 0.012, 0.0014, 0.0070, 0, 0.0221, -0.187);
  plate(M.black, 0.028, [[-0.120, -0.024], [-0.080, -0.028], [-0.084, -0.060], [-0.100, -0.062]]);                  // the angled foregrip
  for (let i = 0; i < 3; i++) box(edge, 0.0292, 0.0026, 0.012, 0, -0.036 - i * 0.0080, -0.0955 - i * 0.0030);
  plate(grey, 0.030, [[-0.068, -0.026], [-0.020, -0.026], [-0.022, -0.042], [-0.068, -0.042]]);                    // the magazine well
  gpPart(g, 'magazine', () => {
    plate(M.steel, 0.021, [[-0.062, -0.036], [-0.028, -0.036], [-0.036, -0.146], [-0.072, -0.144]]);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) box(M.black, 0.0014, 0.0040, 0.024, s * 0.0107, -0.058 - i * 0.017, -0.047 - i * 0.0012);
    plate(shell, 0.027, [[-0.077, -0.142], [-0.032, -0.144], [-0.032, -0.158], [-0.077, -0.156]]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(M.brass, 0.0008, 0.0030, 0.008, s * 0.0114, -0.066 - i * 0.017, -0.050 - i * 0.0012);   // rounds showing
  }, { x: 0, y: -0.028, z: -0.045 });
  gpPart(g, 'main', () => { box(grey, 0.012, 0.006, 0.008, -0.026, 0.022, -0.052); box(edge, 0.007, 0.011, 0.016, -0.034, 0.022, -0.050); }).userData.chargingHandle = true;
  grip(-0.030, 0.012);
  // the folding stock: a hinge block, a strut along the top, one sloping up from below, a flat butt
  box(grey, 0.036, 0.046, 0.016, 0, 0.007, 0.103); oct(edge, 0.0055, 0.0055, 0.050, -0.0205, 0.007, 0.108, 0);
  for (const s of [-1, 1]) {
    box(M.steel, 0.0056, 0.0070, 0.102, s * 0.0118, 0.024, 0.161);
    plate(M.steel, 0.0050, [[0.108, -0.006], [0.121, -0.006], [0.212, -0.042], [0.206, -0.052]], s * 0.0118);
  }
  box(grey, 0.030, 0.008, 0.010, 0, 0.024, 0.160);
  plate(M.black, 0.036, [[0.206, 0.034], [0.222, 0.032], [0.228, -0.052], [0.210, -0.056]]);
  for (const y of [0.020, 0.004, -0.012, -0.028, -0.044]) box(grey, 0.0372, 0.0030, 0.006, 0, y, 0.2245 + (0.030 - y) * 0.060);
  bits.screws(0.0218, [[0.020, 0.062], [-0.014, 0.080], [0.004, -0.108]], 0.0038);
  bits.disc(grey, 0.0062, 0.002, -0.0216, -0.012, 0.030); box(M.pale, 0.0022, 0.0042, 0.020, -0.0246, -0.014, 0.039, 0.3);
  bits.dot(-0.0216, 0.002, 0.044); bits.dot(-0.0216, 0.002, 0.056);
  bits.loop(-0.026, 0.086);
  bits.grain(-0.030, 0.012, 0.0352);
  irons(0.064, 0.068, -0.110, 0.047, 0.047);
  g._anchorOverride = { mag: { x: 0, y: -0.095, z: -0.052 }, breech: { x: -0.028, y: 0.022, z: -0.050 } };
  finish(0.010, -0.212, 0.007);
  g.userData.builtFor = 'raptor';
  return g;
}
// 🐂 BULLDOG: a chunky olive and black bullpup. The grip and trigger sit well forward, the magazine is behind them under the shoulder, and a rectangular optic is built into the top.
function buildBulldog() {
  const { g, M, plate, box, oct, rod, grip, finish } = lpKit(), bits = lpBits(g, M);
  const olive = gpFinish(0x59633a, 0.62, 0.14, 'polymer'), deep = gpFinish(0x424b2b, 0.66, 0.12, 'polymer');
  olive.flatShading = deep.flatShading = true;
  const shell = lpSteel(0x24262a, 0.42, 0.60);
  plate(olive, 0.050, [[-0.152, -0.016], [-0.152, 0.028], [-0.136, 0.042], [0.196, 0.042], [0.228, 0.030], [0.234, -0.062], [0.212, -0.070], [0.146, -0.034], [-0.130, -0.032]]);   // the one-piece body, butt and all
  plate(deep, 0.053, [[0.040, -0.004], [0.190, -0.004], [0.208, 0.026], [0.056, 0.026]]);                           // the cheek panels
  plate(shell, 0.0515, [[-0.130, 0.000], [-0.040, 0.000], [-0.028, 0.026], [-0.118, 0.026]]);                       // the forward receiver plate
  plate(M.black, 0.054, [[0.228, 0.034], [0.246, 0.032], [0.253, -0.066], [0.232, -0.072]]);                        // the butt pad
  for (const y of [0.020, 0.002, -0.016, -0.034, -0.052]) box(M.dark, 0.0552, 0.0034, 0.007, 0, y, 0.2480 + (0.030 - y) * 0.060);
  box(M.black, 0.002, 0.018, 0.048, 0.0272, 0.012, 0.106); box(M.mid, 0.0024, 0.007, 0.032, 0.0276, 0.013, 0.110);   // the ejection port, back by the shoulder
  // the forend and the barrel
  plate(M.black, 0.048, [[-0.186, -0.006], [-0.100, -0.006], [-0.102, -0.040], [-0.170, -0.040], [-0.186, -0.026]]);
  for (let i = 0; i < 5; i++) box(M.dark, 0.0502, 0.020, 0.0042, 0, -0.024, -0.170 + i * 0.015);
  rod(M.dark, 0.0150, -0.188, -0.150, 0.012);
  rod(M.steel, 0.0090, -0.296, -0.186, 0.012);
  box(shell, 0.024, 0.030, 0.018, 0, 0.018, -0.214); rod(M.mid, 0.0054, -0.212, -0.150, 0.030);                      // the gas block and its tube
  rod(M.mid, 0.0136, -0.330, -0.294, 0.012); rod(M.black, 0.0072, -0.3315, -0.3295, 0.012); bits.knurl(0.0136, 0.012, -0.300, 0.008);
  for (const z of [-0.322, -0.311]) { box(M.black, 0.0080, 0.0016, 0.006, 0, 0.0250, z); for (const s of [-1, 1]) box(M.black, 0.0016, 0.0080, 0.006, s * 0.0130, 0.012, z); }
  gpPart(g, 'main', () => { oct(M.mid, 0.0045, 0.0045, 0.020, -0.034, 0.018, -0.096, 0, Math.PI / 2); oct(M.pale, 0.0082, 0.0082, 0.010, -0.047, 0.018, -0.096, 0, Math.PI / 2); }).userData.chargingHandle = true;
  box(M.black, 0.0012, 0.0060, 0.070, -0.0262, 0.018, -0.076);                                                      // its slot
  grip(-0.034, -0.062);
  plate(olive, 0.036, [[-0.094, -0.030], [-0.086, -0.030], [-0.082, -0.060], [-0.046, -0.076], [-0.034, -0.080], [-0.034, -0.090], [-0.050, -0.086], [-0.090, -0.066]]);   // the big guard the hand goes in
  plate(shell, 0.034, [[0.052, -0.030], [0.118, -0.034], [0.114, -0.048], [0.054, -0.044]]);                        // the magazine well, behind the grip
  gpPart(g, 'magazine', () => {
    plate(M.black, 0.025, [[0.062, -0.040], [0.110, -0.042], [0.104, -0.092], [0.092, -0.134], [0.044, -0.124], [0.056, -0.086]]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(M.mid, 0.0014, 0.0036, 0.036, s * 0.0128, -0.060 - i * 0.017, 0.083 - i * 0.0042, -0.12 - i * 0.05);
    plate(deep, 0.030, [[0.042, -0.121], [0.095, -0.133], [0.092, -0.146], [0.038, -0.134]]);
    box(M.brass, 0.016, 0.004, 0.024, 0, -0.038, 0.086);
  }, { x: 0, y: -0.034, z: 0.086 });
  // the rectangular optic, part of the top of the gun: a deck, a box you look through, glass and a red dot
  box(shell, 0.034, 0.008, 0.150, 0, 0.046, -0.012);
  box(shell, 0.030, 0.008, 0.062, 0, 0.0535, -0.004);
  const optic = new THREE.Group(); optic.position.set(0, 0.077, -0.004); optic.userData.weaponOptic = true; g.add(optic);
  for (const s of [-1, 1]) { gpBox(optic, shell, 0.0050, 0.040, 0.060, s * 0.0235, 0, 0); gpBox(optic, olive, 0.0016, 0.020, 0.044, s * 0.0268, 0.002, 0); }
  gpBox(optic, shell, 0.052, 0.0050, 0.060, 0, 0.0190, 0); gpBox(optic, shell, 0.052, 0.0050, 0.060, 0, -0.0190, 0);
  gpBox(optic, olive, 0.034, 0.0030, 0.048, 0, 0.0226, 0);
  gpMesh(optic, new THREE.PlaneGeometry(0.042, 0.033), new THREE.MeshBasicMaterial({ color: 0x9fe6c8, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide }), 0, 0, -0.024);
  const dot = gpMesh(optic, new THREE.CircleGeometry(0.00085, 16), new THREE.MeshBasicMaterial({ color: 0xff3434, side: THREE.DoubleSide }), 0, 0, -0.023);
  g._sightLine = { space: optic, rear: new THREE.Vector3(0, 0, 0.030), front: new THREE.Vector3(0, 0, -0.030) };
  // pins, a catch, sling loops, grain
  bits.screws(0.0258, [[0.030, -0.140], [-0.018, -0.116], [0.034, 0.040], [-0.016, 0.150], [-0.040, 0.206]], 0.0042);
  bits.disc(M.mid, 0.0068, 0.002, -0.0251, -0.014, 0.034); box(M.pale, 0.0022, 0.0044, 0.022, -0.0284, -0.016, 0.044, 0.3);
  bits.dot(-0.0267, -0.002, 0.050);
  bits.loop(-0.040, -0.158); bits.loop(-0.048, 0.172);
  bits.grain(-0.034, -0.062, 0.0352);
  g._anchorOverride = { mag: { x: 0, y: -0.092, z: 0.080 }, breech: { x: -0.034, y: 0.018, z: -0.094 } };
  finish(0.012, -0.344, 0.011);
  g.userData.builtFor = 'bulldog';
  return g;
}
// 🌩️ TEMPEST: a boxy metal-grey machine pistol. A square, angular upper that cycles, a block of a frame under the barrel, and a magazine that runs well out below the grip.
function buildTempest() {
  const { g, M, plate, box, oct, rod, grip, finish } = lpKit(), bits = lpBits(g, M);
  const upper = lpSteel(0x8b9098, 0.30, 0.80), frame = lpSteel(0x5b6068, 0.36, 0.72), shade = lpSteel(0x3d4147, 0.40, 0.66);
  gpPart(g, 'slide', () => {
    plate(upper, 0.034, [[-0.128, 0.006], [-0.128, 0.030], [-0.114, 0.044], [0.046, 0.044], [0.070, 0.032], [0.070, 0.006]]);
    plate(shade, 0.0356, [[-0.112, 0.014], [-0.098, 0.034], [-0.030, 0.034], [-0.044, 0.014]]);                      // the angled flat down each side
    box(upper, 0.024, 0.0046, 0.120, 0, 0.0458, -0.050);
    for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) box(M.black, 0.0012, 0.030, 0.0036, s * 0.0180, 0.024, 0.022 + i * 0.0088, 0.32); for (let i = 0; i < 3; i++) box(M.black, 0.0012, 0.0050, 0.014, s * 0.0180, 0.0095, -0.104 + i * 0.022); }
    box(M.black, 0.0016, 0.012, 0.028, 0.0183, 0.030, -0.012);
    box(M.dark, 0.022, 0.005, 0.010, 0, 0.0470, 0.036); for (const s of [-1, 1]) box(M.dark, 0.0060, 0.010, 0.010, s * 0.0078, 0.0528, 0.036);   // the rear notch
    box(M.dark, 0.010, 0.005, 0.009, 0, 0.0500, -0.114); box(M.pale, 0.0040, 0.0062, 0.006, 0, 0.0529, -0.114);      // the front post
  });
  rod(M.steel, 0.0074, -0.142, -0.126, 0.022);
  box(shade, 0.030, 0.030, 0.020, 0, 0.022, -0.150); rod(M.black, 0.0046, -0.1612, -0.1594, 0.022);                  // the square compensator
  box(M.black, 0.012, 0.0014, 0.008, 0, 0.0372, -0.150); for (const s of [-1, 1]) box(M.black, 0.0014, 0.012, 0.008, s * 0.0151, 0.022, -0.150);
  plate(frame, 0.030, [[-0.112, 0.006], [0.064, 0.006], [0.064, -0.012], [0.040, -0.018], [-0.050, -0.018], [-0.062, -0.038], [-0.100, -0.038], [-0.112, -0.024]]);   // the frame and the block under the barrel
  for (const s of [-1, 1]) { box(M.pale, 0.0012, 0.0030, 0.070, s * 0.0153, -0.004, -0.044); for (let i = 0; i < 3; i++) box(M.black, 0.0012, 0.012, 0.0040, s * 0.0153, -0.026, -0.094 + i * 0.011, 0.45); }
  grip(-0.026, 0.018);
  gpPart(g, 'magazine', () => {                                                                                       // the long magazine, out through the bottom of the grip
    plate(M.steel, 0.019, [[0.074, -0.096], [0.099, -0.090], [0.124, -0.168], [0.098, -0.176]]);
    plate(shade, 0.026, [[0.094, -0.172], [0.128, -0.162], [0.133, -0.178], [0.099, -0.188]]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) bits.disc(M.brass, 0.0026, 0.0008, s * 0.0097, -0.112 - i * 0.015, 0.0910 + i * 0.0047);
  }, { x: 0, y: -0.030, z: 0.070 });
  bits.screws(0.0155, [[-0.005, 0.046], [-0.030, -0.074]], 0.0036);
  bits.dot(-0.0153, -0.008, 0.022);
  bits.grain(-0.026, 0.018, 0.0352);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.0560, 0.036), front: new THREE.Vector3(0, 0.0560, -0.114) };
  g._anchorOverride = { mag: { x: 0, y: -0.130, z: 0.100 } };
  finish(0.022, -0.178, 0.020);
  g.position.set(0.10, -0.10, -0.22);
  g.userData.builtFor = 'tempest';
  return g;
}
// ── The conventional arsenal. Rifles come off the rifle bench, pistols and the revolver off theirs, the two shotguns are built here; each gets its own shapes on top.
function lpNamed(g, id) { g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; }); g.userData.builtFor = id; return g; }
// A pair of bipod legs folded down from under the barrel.
function lpBipod(r, y, z, drop) {
  r.box(r.M.dark, 0.020, 0.012, 0.016, 0, y, z);
  for (const s of [-1, 1]) { r.box(r.M.steel, 0.0056, drop, 0.0056, s * 0.019, y - drop * 0.46, z - 0.006, 0.16, 0, s * 0.30); r.box(r.M.pale, 0.013, 0.006, 0.018, s * 0.032, y - drop * 0.93, z - 0.014); }
}
function buildRiftmaker() {
  // 🌀 a violet rifle with two spinning rings round the muzzle, where the rift is torn
  const r = lpRifle({ nose: -0.205, muzzle: -0.300, body: 0x2b1e46, panel: 0x5b3f8f, accent: 0xc46bff, mag: 'box', stock: 'frame', shroud: 'bars' });
  const glow = new THREE.MeshBasicMaterial({ color: 0xd68bff });
  const rings = [[0.030, -0.312], [0.021, -0.338]].map(([rad, z]) => { const m = gpMesh(r.g, new THREE.TorusGeometry(rad, 0.0042, 5, 7), glow, 0, 0.008, z); return m; });
  for (const s of [-1, 1]) r.box(r.M.dark, 0.006, 0.008, 0.080, s * 0.030, 0.008, -0.286);
  r.g._tick = (dt) => { rings[0].rotation.z += dt * 2.4; rings[1].rotation.z -= dt * 3.6; };
  r.g._calm = () => { rings[0].rotation.z = rings[1].rotation.z = 0; };
  return lpNamed(r.g, 'riftmaker');
}
function buildResonator() {
  // 〰️ a teal emitter: three rings widening into a horn
  const r = lpRifle({ nose: -0.190, muzzle: -0.262, body: 0x173b38, panel: 0x3d756c, accent: 0x53ffd8, mag: 'box', stock: 'solid', shroud: 'slots', fat: 0.010 });
  const glow = new THREE.MeshBasicMaterial({ color: 0x53ffd8 });
  [[0.022, -0.270], [0.032, -0.290], [0.043, -0.312]].forEach(([rad, z], i) => { gpMesh(r.g, new THREE.TorusGeometry(rad, 0.0048, 5, 16), i === 2 ? glow : r.M.mid, 0, 0.008, z); });
  for (const s of [-1, 1]) r.box(r.M.dark, 0.006, 0.006, 0.066, s * 0.028, 0.008, -0.290, 0, s * 0.22, 0);
  return lpNamed(r.g, 'resonator');
}
function buildAfterimage() {
  // 👥 a pale pistol with a see-through copy of its own muzzle slung underneath
  const k = lpPistol({ len: 0.180, slide: 0xcfe6ff, frame: 0x24304a, accent: 0x5b9bff });
  const ghost = new THREE.MeshBasicMaterial({ color: 0x7fb4ff, transparent: true, opacity: 0.42, depthWrite: false });
  k.box(ghost, 0.024, 0.018, 0.092, 0, -0.026, -0.098); k.rod(ghost, 0.0068, -0.158, -0.140, -0.024);
  return lpNamed(k.g, 'afterimage');
}
function buildGunVanguard() {
  // the standard assault rifle: slate blue, a curved magazine, a flash hider and a vented handguard
  const r = lpRifle({ nose: -0.200, muzzle: -0.305, body: 0x39424e, panel: 0x76828f, accent: 0x4aa8ff, mag: 'curve', stock: 'solid', shroud: 'slots' });
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; r.box(r.M.black, 0.0040, 0.0040, 0.020, Math.cos(a) * 0.0128, 0.008 + Math.sin(a) * 0.0128, -0.304, 0, 0, a); }
  r.rod(r.M.mid, 0.0050, -0.196, -0.100, 0.040);
  r.plate(r.M.black, 0.026, [[-0.176, -0.018], [-0.120, -0.018], [-0.126, -0.036], [-0.168, -0.036]]);
  return lpNamed(r.g, 'vanguard');
}
function buildGunSentinel() {
  // the marksman rifle: sand and dark, a long barrel, a box magazine, a glass sight and a cheek riser
  const r = lpRifle({ nose: -0.225, muzzle: -0.400, body: 0x7a6a48, panel: 0x35332e, accent: 0xffc266, mag: 'box', stock: 'frame', shroud: 'bars', scope: true });
  r.plate(r.M.black, 0.030, [[0.150, 0.036], [0.236, 0.038], [0.232, 0.054], [0.158, 0.052]]);
  r.rod(r.M.mid, 0.0124, -0.330, -0.292, 0.008);
  r.box(r.M.dark, 0.012, 0.012, 0.014, 0.022, 0.084, 0.006); r.oct(r.M.mid, 0.0080, 0.0080, 0.010, 0, 0.104, 0.006, 0);   // the turrets
  return lpNamed(r.g, 'sentinel');
}
function buildGunEnforcer() {
  // the battle rifle: black steel and walnut, thick, with a heavy muzzle brake and a straight box magazine
  const r = lpRifle({ nose: -0.190, muzzle: -0.320, body: 0x2a2c31, panel: 0x8c5a30, accent: 0xd8b25a, mag: 'box', stock: 'solid', shroud: 'rings', fat: 0.010 });
  r.box(r.M.dark, 0.034, 0.034, 0.040, 0, 0.008, -0.350); r.rod(r.M.black, 0.0070, -0.3715, -0.3695, 0.008);
  for (const z of [-0.360, -0.342]) for (const s of [-1, 1]) r.box(r.M.black, 0.0016, 0.020, 0.008, s * 0.0172, 0.008, z);
  const wood = gpFinish(0x8c5a30, 0.58, 0.05, 'polymer'); wood.flatShading = true;
  r.plate(wood, 0.046, [[-0.188, -0.010], [-0.098, -0.010], [-0.100, -0.034], [-0.170, -0.034], [-0.188, -0.022]]);
  r.g._flash.position.set(0, 0.008, -0.386);
  return lpNamed(r.g, 'enforcer');
}
function buildGunWarden() {
  // the light machine gun: olive drab, a drum, a long ringed barrel, a bipod and a carrying handle off to the side
  const r = lpRifle({ nose: -0.220, muzzle: -0.385, body: 0x4c5438, panel: 0x2c3025, accent: 0xffa040, mag: 'drum', stock: 'solid', shroud: 'rings', fat: 0.018 });
  for (let z = -0.340; z < -0.236; z += 0.020) r.rod(r.M.mid, 0.0138, z, z + 0.008, 0.008);
  lpBipod(r, -0.008, -0.318, 0.088);
  for (const z of [-0.062, 0.006]) r.box(r.M.steel, 0.020, 0.006, 0.008, -0.040, 0.042, z);
  r.box(r.M.black, 0.012, 0.012, 0.092, -0.051, 0.044, -0.028);
  r.plate(r.M.dark, 0.052, [[-0.020, 0.044], [0.058, 0.044], [0.050, 0.058], [-0.012, 0.058]]);                  // the feed cover
  return lpNamed(r.g, 'warden');
}
function buildGunLongbow() {
  // the heavy sniper: gunmetal, a very long barrel with a slab brake, a big sight, a bolt and a bipod
  const r = lpRifle({ nose: -0.230, muzzle: -0.470, body: 0x23262b, panel: 0x4d5a6a, accent: 0x39ffd0, mag: 'box', stock: 'frame', shroud: 'bars', scope: true, fat: 0.008 });
  r.box(r.M.dark, 0.050, 0.028, 0.044, 0, 0.008, -0.492); r.rod(r.M.black, 0.0080, -0.5155, -0.5135, 0.008);
  for (const z of [-0.504, -0.482]) for (const s of [-1, 1]) r.box(r.M.black, 0.0016, 0.020, 0.010, s * 0.0252, 0.008, z);
  r.rod(r.M.steel, 0.0128, -0.400, -0.250, 0.008);
  lpBipod(r, -0.010, -0.240, 0.082);
  gpPart(r.g, 'main', () => { r.oct(r.M.pale, 0.0048, 0.0048, 0.034, 0.040, 0.024, 0.052, 0, Math.PI / 2); r.oct(r.M.black, 0.0098, 0.0098, 0.012, 0.060, 0.018, 0.052, 0, Math.PI / 2); }).userData.chargingHandle = true;
  r.g._flash.position.set(0, 0.008, -0.532);
  return lpNamed(r.g, 'longbow');
}
function buildGunSpectre() {
  // the suppressed SMG: matte black with a violet line, a wire stock and a fat can on the front
  const r = lpRifle({ nose: -0.152, muzzle: -0.196, body: 0x1b1c20, panel: 0x35383f, accent: 0x8a7bff, mag: 'stick', stock: 'wire', shroud: 'bars' });
  const can = lpSteel(0x202226, 0.55, 0.45);
  r.rod(can, 0.0200, -0.352, -0.196, 0.008);
  for (const z of [-0.346, -0.296, -0.206]) r.rod(r.M.steel, 0.0212, z - 0.004, z + 0.004, 0.008);
  r.rod(r.M.black, 0.0070, -0.3535, -0.3515, 0.008);
  r.g._flash.position.set(0, 0.008, -0.362);
  return lpNamed(r.g, 'spectre');
}
function buildGunOutlaw() {
  // the double barrel: two long tubes side by side over a walnut forend, a case-hardened breech and a full wooden stock
  const { g, M, plate, box, oct, rod, finish } = lpKit(), bits = lpBits(g, M);
  const wood = gpFinish(0x7a4524, 0.55, 0.05, 'polymer'), dark = gpFinish(0x5a3018, 0.60, 0.05, 'polymer'); wood.flatShading = dark.flatShading = true;
  const blued = lpSteel(0x2f333c, 0.30, 0.78), case_ = lpSteel(0x7d7a74, 0.36, 0.72);
  plate(case_, 0.052, [[-0.030, -0.024], [-0.030, 0.030], [-0.016, 0.036], [0.048, 0.032], [0.066, 0.012], [0.056, -0.024]]);
  for (const s of [-1, 1]) { plate(M.pale, 0.0030, [[-0.018, -0.012], [-0.018, 0.020], [0.030, 0.018], [0.042, 0.000], [0.030, -0.012]], s * 0.0272); bits.screw(s * 0.0288, 0.004, 0.004, 0.0042); }
  gpPart(g, 'main', () => {
    for (const x of [-0.0128, 0.0128]) { rod(blued, 0.0128, -0.348, -0.030, 0.018, x); rod(M.pale, 0.0140, -0.354, -0.340, 0.018, x); rod(M.black, 0.0090, -0.3555, -0.3535, 0.018, x); }
    box(blued, 0.007, 0.004, 0.304, 0, 0.0318, -0.188);
    for (const z of [-0.330, -0.060]) box(M.steel, 0.052, 0.008, 0.008, 0, 0.018, z);
    plate(wood, 0.050, [[-0.200, -0.014], [-0.052, -0.014], [-0.050, 0.008], [-0.188, 0.008], [-0.200, -0.002]]);
    for (let i = 0; i < 5; i++) box(dark, 0.0516, 0.012, 0.0036, 0, -0.006, -0.158 + i * 0.012);
    box(M.brass, 0.006, 0.006, 0.006, 0, 0.0372, -0.340);
  }, { x: 0, y: -0.016, z: -0.030 });
  box(M.mid, 0.008, 0.006, 0.030, 0, 0.0375, 0.026, 0.12);                                                         // the top lever
  for (const x of [-0.013, 0.013]) box(M.dark, 0.006, 0.014, 0.008, x, 0.040, 0.048, -0.5);                         // hammers
  plate(wood, 0.038, [[0.052, -0.022], [0.070, 0.012], [0.120, -0.002], [0.262, -0.014], [0.274, -0.086], [0.246, -0.090], [0.132, -0.052], [0.094, -0.060], [0.072, -0.040]]);
  plate(M.black, 0.041, [[0.260, -0.012], [0.276, -0.014], [0.290, -0.088], [0.272, -0.092]]);
  plate(M.pale, 0.008, [[-0.012, -0.024], [-0.004, -0.024], [0.000, -0.046], [0.040, -0.050], [0.056, -0.036], [0.062, -0.040], [0.044, -0.060], [-0.008, -0.058]]);
  for (const z of [0.012, 0.028]) plate(M.brass, 0.0050, [[z, -0.024], [z + 0.006, -0.024], [z + 0.002, -0.042], [z - 0.004, -0.040]]);   // two triggers
  gpHandRing(g, -0.038, 0.020);
  bits.loop(-0.050, 0.200);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.0420, 0.030), front: new THREE.Vector3(0, 0.0402, -0.340) };
  finish(0.018, -0.372, 0.034);
  return lpNamed(g, 'outlaw');
}
function buildGunBreach() {
  // the pump gun: black and tan, a perforated heat shield over the barrel, a ribbed pump, shells carried on the side and a pistol grip
  const { g, M, plate, box, oct, rod, grip, irons, finish } = lpKit(), bits = lpBits(g, M);
  const tan = gpFinish(0x9a815e, 0.62, 0.10, 'polymer'); tan.flatShading = true;
  const red = gpFinish(0xc0282e, 0.50, 0.04, 'polymer'); red.flatShading = true;
  plate(M.dark, 0.044, [[-0.060, -0.022], [-0.060, 0.032], [-0.046, 0.040], [0.082, 0.040], [0.104, 0.024], [0.100, -0.022]]);
  box(M.black, 0.002, 0.014, 0.048, 0.0228, 0.012, 0.012);
  rod(M.steel, 0.0128, -0.340, -0.058, 0.022); rod(M.pale, 0.0158, -0.352, -0.330, 0.022); rod(M.black, 0.0092, -0.3535, -0.3515, 0.022);
  rod(M.mid, 0.0104, -0.306, -0.058, -0.007); rod(M.pale, 0.0118, -0.318, -0.304, -0.007);
  box(M.black, 0.030, 0.008, 0.200, 0, 0.0365, -0.172);                                                            // the heat shield
  for (let i = 0; i < 7; i++) box(M.mid, 0.020, 0.0012, 0.012, 0, 0.0408, -0.256 + i * 0.028);
  box(M.steel, 0.030, 0.046, 0.012, 0, 0.007, -0.298);
  gpPart(g, 'main', () => {
    plate(tan, 0.048, [[-0.222, -0.018], [-0.208, -0.036], [-0.118, -0.036], [-0.106, -0.022], [-0.106, 0.004], [-0.214, 0.006], [-0.222, -0.004]]);
    for (let i = 0; i < 6; i++) box(M.black, 0.0496, 0.028, 0.0050, 0, -0.016, -0.202 + i * 0.016);
    for (const x of [-0.014, 0.014]) box(M.pale, 0.004, 0.006, 0.054, x, -0.017, -0.082);
  });
  plate(M.black, 0.005, [[-0.044, -0.018], [0.074, -0.018], [0.074, 0.012], [-0.044, 0.012]], -0.0252);             // shells on the side
  for (let i = 0; i < 5; i++) { const z = -0.032 + i * 0.024; oct(red, 0.0082, 0.0082, 0.034, -0.0348, -0.002, z, 0); oct(M.brass, 0.0088, 0.0088, 0.010, -0.0348, 0.020, z, 0); }
  box(M.black, 0.0030, 0.0060, 0.128, -0.0428, -0.006, 0.016);
  grip(-0.032, 0.024);
  plate(tan, 0.034, [[0.100, -0.016], [0.100, 0.028], [0.242, 0.024], [0.252, -0.058], [0.224, -0.060], [0.150, -0.020]]);
  plate(M.black, 0.040, [[0.240, 0.030], [0.258, 0.028], [0.270, -0.062], [0.250, -0.064]]);
  bits.screws(0.0238, [[0.026, -0.040], [-0.010, 0.086]], 0.0042);
  bits.loop(-0.018, -0.312); bits.grain(-0.032, 0.024, 0.0352);
  irons(0.062, 0.066, -0.326, 0.040, 0.036);
  finish(0.022, -0.368, 0.030);
  return lpNamed(g, 'breach');
}
function buildGunGuardian() {
  // the service pistol: steel slide on a black frame, a rail and a light under the barrel
  const { g, M, box, bits } = lpPistol({ len: 0.182, slide: 0x8b9098, frame: 0x2f3138, accent: 0x39bdff });
  box(M.dark, 0.022, 0.006, 0.062, 0, -0.016, -0.092); bits.lamp(0, -0.028, -0.122, -0.080, 0.0078);
  return lpNamed(g, 'guardian');
}
function buildGunIronclad() {
  // the heavy revolver: a fat five-round cylinder, a barrel with a slab of iron under it and bands round both
  const { g, M, plate, box, oct, rod } = lpRevolver({ barrel: 0.180, rounds: 5, drum: 0.035, frame: 0x3a3d44, tube: 0x6c6f76, trim: 'pale', wood: 0x3a2418 });
  const iron = lpSteel(0x4a4d55, 0.46, 0.66);
  plate(iron, 0.026, [[-0.220, 0.000], [-0.042, 0.000], [-0.042, 0.022], [-0.220, 0.022]]);
  plate(iron, 0.024, [[-0.216, -0.018], [-0.058, -0.018], [-0.048, 0.000], [-0.220, 0.000]]);
  for (const z of [-0.196, -0.130, -0.068]) box(M.mid, 0.0300, 0.042, 0.007, 0, 0.011, z);
  box(M.dark, 0.020, 0.012, 0.080, 0, 0.0475, -0.130);
  return lpNamed(g, 'ironclad');
}
function buildGunSidewinder() {
  // the burst pistol: sand slide, green line, a ported compensator and a magazine that hangs well below the grip
  const { g, M, plate, box, rod } = lpPistol({ len: 0.196, slide: 0x9a815e, frame: 0x34363c, accent: 0x7dff6a });
  box(M.dark, 0.028, 0.028, 0.026, 0, 0.022, -0.166); rod(M.black, 0.0046, -0.1805, -0.1785, 0.022);
  for (let i = 0; i < 3; i++) box(M.black, 0.012, 0.0016, 0.0044, 0, 0.0362, -0.176 + i * 0.008);
  gpPart(g, 'magazine', () => { plate(M.steel, 0.019, [[0.082, -0.092], [0.108, -0.084], [0.126, -0.134], [0.100, -0.144]]); plate(M.brass, 0.024, [[0.096, -0.140], [0.130, -0.130], [0.134, -0.144], [0.100, -0.156]]); });
  g._flash.position.set(0, 0.022, -0.194);
  return lpNamed(g, 'sidewinder');
}
function buildGunPhantom() {
  // the suppressed pistol: all dark, a violet line, and a long can as thick as the slide
  const { g, M, rod } = lpPistol({ len: 0.164, slide: 0x1d1e22, frame: 0x2a2b30, accent: 0x8a7bff });
  const can = lpSteel(0x222428, 0.55, 0.45);
  rod(can, 0.0158, -0.222, -0.118, 0.022);
  for (const z of [-0.216, -0.124]) rod(M.steel, 0.0170, z - 0.0035, z + 0.0035, 0.022);
  rod(M.black, 0.0056, -0.2235, -0.2215, 0.022);
  g._flash.position.set(0, 0.022, -0.232);
  return lpNamed(g, 'phantom');
}
function buildRadPulse(){
  const g=buildPlasmaCarbine();
  g.traverse(o=>{
    if(!o.isMesh||!o.material)return;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    o.material=mats.map(m=>{
      const c=m.clone();
      if(c.isMeshBasicMaterial&&c.color)c.color.setHex(0x92ff39);
      if(c.emissive&&c.emissive.getHex()){c.color.setHex(0x78bd35);c.emissive.setHex(0x478a0c);}
      else if(c.color)c.color.lerp(new THREE.Color(0x4e6243),.35);
      return c;
    });
    if(!Array.isArray(o.material)||o.material.length===1)o.material=o.material[0];
  });
  for(const side of [-1,1]){
    gpBox(g,GUN_MATS.polymer(),.010,.047,.093,side*.039,.006,-.09);
    for(let i=0;i<4;i++)gpBox(g,new THREE.MeshBasicMaterial({color:0xb7ec58}),.002,.026,.004,side*.045,.006,-.12+i*.018);
    const label=new THREE.MeshBasicMaterial({map:radioactiveSymbolTexture()});
    label.userData.skinLock=true;
    const badge=gpBox(g,label,.002,.035,.035,side*.022,.013,.043);
    badge.name='rad-pulse-trefoil';badge.userData.wrapLock=true;
  }
  return g;
}
function radioactiveSymbolTexture(){
  if(radioactiveSymbolTexture.map)return radioactiveSymbolTexture.map;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f2ce42';ctx.fillRect(0,0,128,128);
  ctx.strokeStyle='#20251b';ctx.lineWidth=5;ctx.strokeRect(3,3,122,122);
  ctx.fillStyle='#171e15';
  for(let i=0;i<3;i++){
    const a=-Math.PI/2+i*Math.PI*2/3;
    ctx.beginPath();ctx.arc(64,64,46,a-Math.PI/6,a+Math.PI/6);
    ctx.arc(64,64,19,a+Math.PI/6,a-Math.PI/6,true);ctx.closePath();ctx.fill();
  }
  ctx.beginPath();ctx.arc(64,64,10,0,Math.PI*2);ctx.fill();
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  return radioactiveSymbolTexture.map=map;
}
function buildEnergyRifle() {
  // ⚡ ENERGY RIFLE, default skin, built from the model sheet: blocks only. A square muzzle with a lit lens, a long barrel shroud with a cyan strip down each
  // side, a pale receiver, a boxy optic, an energy cell with two lit bars that drops out to reload, and an open stock. The outlines below are in the sheet's
  // side-view pixels (muzzle on the left); `at` turns them into model units.
  const g = new THREE.Group();
  const flat = color => new THREE.MeshPhongMaterial({ color, shininess: 34, specular: 0x30364a, flatShading: true });
  const light = flat(0xc8ccda), mid = flat(0x8b90a6), dark = flat(0x2e313d), frame = flat(0x14161d);
  const glow = new THREE.MeshBasicMaterial({ color: 0x00e5ff }), lens = new THREE.MeshBasicMaterial({ color: 0x39ffff });
  const K = 0.00043, at = (px, py) => [0.075 + (px - 1245) * K, 0.008 - (py - 278) * K];
  const poly = (mat, width, pts) => gpPlate(g, mat, pts.map(([px, py]) => at(px, py)), width, 0);
  const box = (mat, width, x0, x1, y0, y1) => gpBox(g, mat, width, (y1 - y0) * K, (x1 - x0) * K, 0, at(0, (y0 + y1) / 2)[1], at((x0 + x1) / 2, 0)[0]);
  // the muzzle: two jaws round a lit core, and a square lens in the front
  poly(dark, 0.040, [[298, 214], [440, 214], [452, 228], [452, 262], [316, 262], [298, 246]]);
  poly(dark, 0.040, [[298, 296], [452, 296], [452, 345], [312, 345], [298, 330]]);
  box(frame, 0.018, 328, 418, 205, 216);
  box(frame, 0.030, 306, 446, 262, 296);
  box(glow, 0.0425, 326, 418, 264, 294);
  box(frame, 0.036, 294, 312, 234, 326);
  box(lens, 0.021, 288, 298, 254, 306);
  box(frame, 0.034, 440, 502, 232, 328);
  // the barrel shroud
  poly(light, 0.038, [[447, 234], [458, 202], [820, 202], [820, 234]]);
  box(light, 0.042, 818, 898, 199, 232);
  box(dark, 0.032, 500, 898, 232, 320);
  box(glow, 0.037, 502, 832, 263, 295);
  box(frame, 0.0345, 452, 898, 297, 321);
  box(mid, 0.040, 453, 515, 320, 362);
  box(dark, 0.033, 515, 836, 320, 366);
  box(light, 0.042, 835, 898, 318, 362);
  // the receiver
  box(frame, 0.050, 897, 920, 178, 385);
  box(dark, 0.047, 918, 1198, 176, 236);
  box(glow, 0.050, 945, 1032, 191, 215);
  box(light, 0.040, 933, 1095, 148, 177);
  poly(light, 0.052, [[918, 234], [1155, 234], [1155, 205], [1316, 205], [1316, 262], [1055, 262], [1055, 292], [918, 292]]);
  box(dark, 0.049, 919, 979, 292, 438);
  box(light, 0.054, 977, 1001, 290, 438);
  box(dark, 0.046, 1055, 1316, 261, 301);
  poly(mid, 0.040, [[1095, 300], [1135, 300], [1135, 345], [1182, 345], [1182, 372], [1095, 372]]);
  box(mid, 0.045, 1180, 1240, 299, 323);
  box(dark, 0.043, 1180, 1262, 322, 346);
  poly(frame, 0.006, [[1143, 299], [1157, 299], [1150, 338], [1140, 334]]);          // the trigger
  // the energy cell: its own part, so the reload takes it out
  gpPart(g, 'magazine', () => {
    poly(dark, 0.044, [[1000, 290], [1094, 290], [1094, 464], [1072, 468], [1002, 466]]);
    box(frame, 0.047, 1000, 1095, 449, 467);
    box(glow, 0.0475, 1010, 1031, 362, 440);
    box(glow, 0.0475, 1047, 1068, 362, 442);
  }, { x: 0, y: at(0, 292)[1], z: at(1047, 0)[0] });
  // the optic: a boxy sight with a lit rim round a window at each end, hollow so you aim through it
  poly(dark, 0.036, [[1095, 177], [1095, 148], [1245, 150], [1264, 177]]);
  box(dark, 0.036, 1110, 1176, 140, 149);
  box(dark, 0.036, 1110, 1176, 96, 104);
  for (const side of [-1, 1]) {
    gpBox(g, dark, 0.006, 36 * K, 66 * K, side * 0.015, at(0, 122)[1], at(1143, 0)[0]);
    gpBox(g, glow, 0.0012, 9 * K, 22 * K, side * 0.0186, at(0, 114)[1], at(1132, 0)[0]);
  }
  const eyeY = at(0, 122)[1];
  for (const [px, tint] of [[1110, 0.14], [1176, 0.2]]) {
    const z = at(px, 0)[0], face = z + (px > 1143 ? -0.0006 : 0.0006);
    gpMesh(g, new THREE.PlaneGeometry(0.024, 36 * K), new THREE.MeshBasicMaterial({ color: 0x39ffff, transparent: true, opacity: tint, depthWrite: false, side: THREE.DoubleSide }), 0, eyeY, z);
    for (const y of [106, 138]) gpBox(g, lens, 0.026, 3 * K, 0.0016, 0, at(0, y)[1], face);
    for (const side of [-1, 1]) gpBox(g, lens, 0.0016, 35 * K, 0.0016, side * 0.0122, eyeY, face);
    if (px < 1143) { const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0007, 16), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })); dot.position.set(0, eyeY, z + 0.001); dot.userData.eqFx = true; g.add(dot); }
  }
  g._sightLine = { space: g, rear: new THREE.Vector3(0, eyeY, at(1176, 0)[0]), front: new THREE.Vector3(0, eyeY, at(1110, 0)[0]) };
  g._hasDefaultAimer = true;                                                          // (it has its own sight: no iron sights bolted on top)
  // grip
  poly(dark, 0.034, [[1176, 342], [1246, 338], [1308, 426], [1262, 450], [1236, 458], [1200, 368]]);
  poly(frame, 0.039, [[1228, 462], [1314, 418], [1336, 436], [1338, 450], [1252, 496], [1236, 488]]);
  // the tube and the open stock
  box(dark, 0.030, 1314, 1424, 228, 302);
  box(frame, 0.036, 1318, 1346, 222, 308);
  box(frame, 0.026, 1366, 1420, 210, 230);
  poly(dark, 0.034, [[1420, 232], [1602, 232], [1602, 392], [1528, 348], [1528, 296], [1492, 296], [1492, 260], [1420, 260]]);
  poly(light, 0.046, [[1446, 184], [1601, 186], [1601, 236], [1466, 236]]);
  poly(light, 0.042, [[1410, 306], [1444, 300], [1444, 262], [1492, 262], [1492, 326], [1608, 396], [1600, 420], [1412, 328]]);
  poly(frame, 0.051, [[1599, 182], [1656, 180], [1656, 436], [1612, 441], [1599, 420]]);
  const flash = gpFlashBall(0x9ff6ff, 0.034);
  flash.visible = false; flash.position.set(0, 0.008, -0.352); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  const rest = new THREE.Color(0x00e5ff), bright = new THREE.Color(0x7af4ff), lenses = g.children.filter(m => m.material === lens);
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    glow.color.copy(rest).lerp(bright, 0.5 + 0.5 * Math.sin(now * 3.1));            // the charge breathes
    const on = !(g._reloadStart && g._reloadDur && !g._inspectMode) || Math.sin(now * 40) > 0;   // and the lenses flicker while the cell is out
    for (const m of lenses) m.visible = on;
  };
  g._calm = () => { glow.color.copy(rest); for (const m of lenses) m.visible = true; };
  g.position.set(0.12, -0.1, -0.25); return g;
}
function buildMosquito() {
  // THE MOSQUITO -- only its nickname. An Uzi-style submachine gun in plain blued steel: a long square receiver, the magazine running down through the pistol grip, a stubby barrel
  // in its big nut, sights between protective ears, the cocking knob on top, a ribbed forend and a folding wire stock. Nothing about it says what it does.
  const kit = lpKit(), { g, M, plate, box, oct, rod, grip, irons, finish } = kit;
  const steel = lpSteel(0x2b2e32, 0.40, 0.66), worn = lpSteel(0x3a3e43, 0.34, 0.70);
  plate(steel, 0.040, [[-0.146, -0.012], [-0.146, 0.034], [-0.136, 0.044], [0.106, 0.044], [0.116, 0.034], [0.116, -0.012]]);   // the square receiver
  box(worn, 0.034, 0.006, 0.224, 0, 0.0465, -0.012);                                                                           // the top cover
  for (const s of [-1, 1]) { box(worn, 0.0018, 0.008, 0.200, s * 0.0206, 0.027, -0.014); box(M.black, 0.0018, 0.004, 0.200, s * 0.0206, -0.001, -0.014); }   // its pressed ribs
  box(M.black, 0.0022, 0.017, 0.046, 0.0207, 0.014, -0.040); box(M.mid, 0.0026, 0.006, 0.030, 0.0212, 0.016, -0.036);            // the ejection port and the bolt in it
  oct(M.black, 0.0095, 0.0095, 0.016, 0, 0.056, -0.030, 0); box(M.dark, 0.016, 0.0045, 0.012, 0, 0.0655, -0.030);               // the cocking knob
  oct(worn, 0.0172, 0.0172, 0.020, 0, 0.015, -0.156); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4; box(M.black, 0.0042, 0.0042, 0.012, Math.cos(q) * 0.0166, 0.015 + Math.sin(q) * 0.0166, -0.156); }   // the barrel nut
  rod(M.steel, 0.0086, -0.214, -0.164, 0.015); rod(M.dark, 0.0102, -0.216, -0.206, 0.015); rod(M.black, 0.0052, -0.2175, -0.215, 0.015);   // the stubby barrel
  plate(M.black, 0.044, [[-0.142, -0.010], [-0.062, -0.010], [-0.064, -0.034], [-0.074, -0.041], [-0.132, -0.041], [-0.142, -0.030]]);   // the forend
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) box(M.dark, 0.0020, 0.024, 0.006, s * 0.0224, -0.025, -0.128 + i * 0.017);
  plate(steel, 0.032, [[-0.058, -0.012], [0.060, -0.012], [0.058, -0.022], [-0.050, -0.022]]);                                   // the grip frame
  grip(-0.034, -0.040);
  plate(M.dark, 0.012, [[0.030, -0.034], [0.037, -0.034], [0.052, -0.082], [0.046, -0.086]]);                                    // the grip safety down its back
  gpPart(g, 'magazine', () => {                                                                                                 // thirty-two rounds up through the grip
    plate(M.steel, 0.020, [[0.015, -0.104], [0.047, -0.106], [0.078, -0.188], [0.045, -0.188]]);
    plate(worn, 0.025, [[0.042, -0.186], [0.080, -0.186], [0.085, -0.200], [0.047, -0.200]]);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(M.black, 0.0016, 0.0032, 0.020, s * 0.0106, -0.128 - i * 0.019, 0.039 + i * 0.0074, 0.36);
  }, { x: 0, y: -0.108, z: 0.031 });
  // the wire stock, folded out: two struts and a butt plate on a hinge
  box(M.dark, 0.030, 0.050, 0.014, 0, 0.014, 0.122);
  for (const s of [-1, 1]) { box(M.steel, 0.0052, 0.0052, 0.118, s * 0.0140, 0.030, 0.186); box(M.steel, 0.0052, 0.0052, 0.126, s * 0.0140, -0.016, 0.184, 0.30); }
  plate(M.black, 0.038, [[0.242, 0.038], [0.256, 0.037], [0.262, -0.052], [0.246, -0.054]]);
  box(M.steel, 0.034, 0.005, 0.005, 0, 0.030, 0.150);
  // sights between their ears
  irons(0.072, 0.092, -0.126, 0.049, 0.049);
  for (const z of [0.092, -0.126]) for (const s of [-1, 1]) plate(steel, 0.0040, [[z - 0.012, 0.047], [z + 0.012, 0.047], [z + 0.006, 0.079], [z - 0.006, 0.079]], s * 0.0148);
  for (const z of [-0.108, 0.064]) for (const s of [-1, 1]) box(M.pale, 0.0020, 0.0048, 0.0048, s * 0.0212, 0.006, z);          // pins
  finish(0.015, -0.230, 0.005);
  g.userData.builtFor = 'mosquito';
  return g;
}
function buildVoltArc() {
  // ⚡ VOLT ARC: white armour over a dark blue frame, two curved electrical prongs out past the muzzle with a live arc jumping between them, and a bright cyan core in a cage on top.
  const g = new THREE.Group(); g.userData.builtFor = 'volt_arc';
  const bright = GUN_MATS.bright(), grip = GUN_MATS.grip(), poly = GUN_MATS.polymer();
  const white = new THREE.MeshPhongMaterial({ color: 0xe9eef6, shininess: 130, specular: 0xffffff });
  const navy = new THREE.MeshPhongMaterial({ color: 0x14234a, shininess: 80, specular: 0x6f8fd8 });
  const cyan = new THREE.MeshBasicMaterial({ color: 0x6fe9ff }), hot = new THREE.MeshBasicMaterial({ color: 0xf2feff });
  const glass = new THREE.MeshPhongMaterial({ color: 0x6fe9ff, shininess: 170, specular: 0xffffff, transparent: true, opacity: 0.32, depthWrite: false });
  gpBox(g, navy, 0.040, 0.052, 0.190, 0, 0.012, 0.032);                          // the frame
  [-1, 1].forEach(sd => { gpBox(g, white, 0.006, 0.044, 0.150, sd * 0.0225, 0.016, 0.020); gpBox(g, cyan, 0.0022, 0.004, 0.130, sd * 0.0262, 0.004, 0.014); });   // armour and a live line down it
  gpBox(g, white, 0.040, 0.012, 0.100, 0, 0.044, 0.070);
  gpBox(g, navy, 0.046, 0.040, 0.036, 0, 0.012, -0.078);                         // the prong block
  for (const sd of [-1, 1]) {                                                    // two prongs, bowing out and back in
    gpBox(g, white, 0.009, 0.014, 0.080, sd * 0.026, 0.012, -0.130, 0);
    const a = gpBox(g, white, 0.008, 0.012, 0.070, sd * 0.027, 0.012, -0.198); a.rotation.y = sd * 0.16;
    const tip = gpBox(g, navy, 0.008, 0.010, 0.028, sd * 0.0195, 0.012, -0.243); tip.rotation.y = sd * 0.42;
    gpBox(g, cyan, 0.0035, 0.005, 0.150, sd * 0.0215, 0.012, -0.150);
    gpBox(g, hot, 0.005, 0.006, 0.006, sd * 0.0135, 0.012, -0.254);
  }
  const core = gpMesh(g, new THREE.SphereGeometry(0.0165, 14, 10), cyan, 0, 0.062, -0.022);   // the core, in its cage
  gpCyl(g, glass, 0.025, 0.025, 0.062, 16, 0, 0.062, -0.022);
  [-0.056, 0.012].forEach(z => gpCyl(g, navy, 0.027, 0.027, 0.008, 16, 0, 0.062, z));
  for (const sd of [-1, 1]) gpBox(g, white, 0.005, 0.005, 0.070, sd * 0.026, 0.062, -0.022);
  const arcs = []; for (let i = 0; i < 5; i++) { const s = gpMesh(g, new THREE.BoxGeometry(0.0072, 0.0016, 0.0016), hot, -0.0112 + i * 0.0056, 0.012, -0.254); arcs.push(s); }   // the arc between the tips
  gpBox(g, poly, 0.030, 0.022, 0.048, 0, -0.024, 0.000);                         // the cell
  gpBox(g, navy, 0.028, 0.072, 0.044, 0, -0.068, 0.000); gpBox(g, cyan, 0.030, 0.040, 0.012, 0, -0.068, 0.000);
  gpPlate(g, grip, [[0.070, -0.024], [0.098, -0.038], [0.102, -0.110], [0.072, -0.124], [0.050, -0.064], [0.048, -0.030]], 0.034, 0);
  gpGuard(g, poly, -0.036, 0.038);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.026, 0.038, 0.2);
  gpBox(g, white, 0.036, 0.046, 0.118, 0, 0.010, 0.176);                         // the stock starts inside the body
  gpBox(g, navy, 0.038, 0.048, 0.014, 0, 0.010, 0.238, 0.08);
  const flash = gpFlashBall(0xc8f6ff, 0.030);
  flash.visible = false; flash.position.set(0, 0.012, -0.266); g.add(flash);
  g._flash = flash; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    const reloading = g._reloadStart && g._reloadDur && !g._inspectMode;
    for (const s of arcs) { s.visible = !reloading && Math.random() < 0.78; s.position.y = 0.012 + (Math.random() - 0.5) * 0.008; s.rotation.z = (Math.random() - 0.5) * 1.3; }
    core.visible = !reloading || Math.sin(now * 34) > 0;
    core.scale.setScalar(1 + 0.09 * Math.sin(now * 9));
  };
  g._calm = () => { for (const s of arcs) { s.visible = true; s.position.y = 0.012; s.rotation.z = 0; } core.visible = true; core.scale.setScalar(1); };
  g.position.set(0.12, -0.1, -0.25); return g;
}
function buildCorkscrew() {
  // 🌀 THE CORKSCREW: a fat orange-and-gunmetal launcher with a spiral spring wound all the way down its barrel and a great drill bit spinning in the muzzle. The bit spins slowly at
  // rest, screams when firing, and stops while the drum is changed.
  const g = new THREE.Group(); g.userData.builtFor = 'corkscrew';
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner(), grip = GUN_MATS.grip(), poly = GUN_MATS.polymer();
  const orange = new THREE.MeshPhongMaterial({ color: 0xe8861c, shininess: 80, specular: 0xffd9a0 });
  const dark = new THREE.MeshPhongMaterial({ color: 0x2a2d33, shininess: 70, specular: 0x8a909c });
  const hot = new THREE.MeshBasicMaterial({ color: 0xffc247 });
  gpBox(g, orange, 0.044, 0.054, 0.180, 0, 0.012, 0.036);                        // the receiver
  gpBox(g, dark, 0.046, 0.010, 0.160, 0, -0.018, 0.036);
  for (let i = 0; i < 4; i++) gpBox(g, dark, 0.046, 0.030, 0.007, 0, 0.014, 0.100 - i * 0.022);   // hazard ribs
  gpCyl(g, dark, 0.017, 0.017, 0.150, 14, 0, 0.012, -0.128);                     // the barrel
  for (let i = 0; i < 34; i++) { const a = i * 0.74, z = -0.058 - i * 0.0042; gpBox(g, i % 2 ? orange : bright, 0.0085, 0.0085, 0.0075, Math.cos(a) * 0.026, 0.012 + Math.sin(a) * 0.026, z); }   // the spring wound round it
  gpCyl(g, bright, 0.032, 0.032, 0.012, 18, 0, 0.012, -0.206);                   // the collar
  const bit = new THREE.Group(); bit.position.set(0, 0.012, -0.214); g.add(bit);   // the drill bit, which turns
  gpMesh(bit, new THREE.ConeGeometry(0.023, 0.082, 12), bright, 0, 0, -0.040, -Math.PI / 2);
  for (let i = 0; i < 22; i++) { const t = i / 22, a = i * 0.86, r = 0.0235 * (1 - t * 0.86), s = new THREE.Mesh(new THREE.BoxGeometry(0.0062, 0.0062, 0.0062), hot); s.position.set(Math.cos(a) * r, Math.sin(a) * r, -0.004 - t * 0.074); bit.add(s); }
  const drum = gpCyl(g, dark, 0.030, 0.030, 0.046, 16, 0, -0.050, -0.008, 0, 0);  // the drum underneath
  gpCyl(g, orange, 0.032, 0.032, 0.010, 16, 0, -0.050, -0.008);
  gpBox(g, hot, 0.012, 0.012, 0.004, 0, -0.050, -0.034);
  gpBox(g, poly, 0.028, 0.022, 0.044, 0, -0.026, -0.008);
  gpPlate(g, grip, [[0.070, -0.024], [0.098, -0.038], [0.102, -0.110], [0.072, -0.124], [0.050, -0.064], [0.048, -0.030]], 0.034, 0);
  gpGuard(g, poly, -0.036, 0.038);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.026, 0.038, 0.2);
  gpBox(g, dark, 0.038, 0.048, 0.120, 0, 0.010, 0.176);                          // the stock starts inside the body
  gpBox(g, orange, 0.040, 0.050, 0.012, 0, 0.010, 0.240, 0.08);
  gpBox(g, dark, 0.012, 0.016, 0.030, 0, 0.048, 0.050); gpBox(g, hot, 0.006, 0.006, 0.004, 0, 0.058, 0.066);   // a sight that means less than usual
  const flash = gpFlashBall(0xffd27a, 0.026);
  flash.visible = false; flash.position.set(0, 0.012, -0.300); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  let spin = 0, rate = 3;
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    const reloading = g._reloadStart && g._reloadDur && !g._inspectMode;
    const want = reloading ? 0 : (g._flash && g._flash.visible ? 42 : 3);
    rate += (want - rate) * Math.min(1, dt * (want > rate ? 30 : 3));
    spin += rate * dt; bit.rotation.z = spin;
  };
  g._calm = () => { bit.rotation.z = 0; rate = 3; };
  g.position.set(0.12, -0.1, -0.25); return g;
}
function buildThorncaster() {
  // 🌵 THORNCASTER: a mechanical thorn launcher gone to seed. A dark steel receiver and a long barrel strangled by twisted vines, thorns standing out of every coil, a lime-lit
  // seed chamber on top, a magazine of green cells. The chamber glows brighter as it fires.
  const g = new THREE.Group(); g.userData.builtFor = 'thorncaster';
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner(), grip = GUN_MATS.grip(), poly = GUN_MATS.polymer();
  const body  = new THREE.MeshPhongMaterial({ color: 0x2b3326, shininess: 70, specular: 0x6f8a60 });
  const vine  = new THREE.MeshPhongMaterial({ color: 0x3f8a3a, shininess: 60, specular: 0x9bd88a });
  const vine2 = new THREE.MeshPhongMaterial({ color: 0x2a5c2a, shininess: 50, specular: 0x6fae6a });
  const thornM = new THREE.MeshPhongMaterial({ color: 0xe9e2b4, shininess: 40, specular: 0xffffff });
  const glow  = new THREE.MeshBasicMaterial({ color: 0xa6e85a });
  const glass = new THREE.MeshPhongMaterial({ color: 0x8fe05a, shininess: 150, specular: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false });
  gpBox(g, body, 0.042, 0.054, 0.190, 0, 0.012, 0.030);                          // the receiver
  gpBox(g, steel, 0.044, 0.010, 0.160, 0, -0.016, 0.030);
  gpCyl(g, steel, 0.014, 0.014, 0.200, 12, 0, 0.010, -0.180);                    // the barrel
  gpCyl(g, bright, 0.018, 0.018, 0.012, 14, 0, 0.010, -0.282);                   // muzzle ring
  gpCyl(g, inner, 0.0095, 0.0095, 0.004, 10, 0, 0.010, -0.289);
  const thornAt = (x, y, z, a, s = 1) => {                                       // a thorn standing out of the vine, away from the barrel's axis
    gpMesh(g, new THREE.ConeGeometry(0.0034 * s, 0.017 * s, 5), thornM, x + Math.cos(a) * 0.006 * s, y + Math.sin(a) * 0.006 * s, z, 0, 0, a - Math.PI / 2);
  };
  for (let i = 0; i < 22; i++) {                                                 // the vine winding up the barrel
    const a = i * 0.95, z = -0.092 - i * 0.0088, r = 0.0185, x = Math.cos(a) * r, y = 0.010 + Math.sin(a) * r;
    gpBox(g, i % 2 ? vine : vine2, 0.0085, 0.0085, 0.0145, x, y, z);
    if (i % 2 === 0) thornAt(x, y, z, a);
  }
  for (let i = 0; i < 14; i++) {                                                 // and a second one round the receiver
    const t = i / 13, a = i * 1.1, x = Math.sin(a) * 0.024, y = 0.012 + (t - 0.5) * 0.046, z = 0.095 - t * 0.19;
    gpBox(g, i % 2 ? vine2 : vine, 0.0075, 0.0075, 0.0135, x, y, z);
    if (i % 3 === 0) thornAt(x, y, z, Math.sign(x || 1) > 0 ? 0 : Math.PI, 0.9);
  }
  gpCyl(g, glass, 0.0165, 0.0165, 0.092, 14, 0, 0.050, -0.034);                  // the seed chamber
  const seeds = gpCyl(g, glow, 0.0085, 0.0085, 0.080, 10, 0, 0.050, -0.034);
  [-0.082, 0.014].forEach(z => gpCyl(g, vine2, 0.0185, 0.0185, 0.008, 14, 0, 0.050, z));
  gpBox(g, poly, 0.030, 0.022, 0.050, 0, -0.024, 0.000);                         // the magazine of green cells
  gpBox(g, body, 0.026, 0.078, 0.046, 0, -0.074, 0.000);
  for (let i = 0; i < 4; i++) gpBox(g, glow, 0.028, 0.006, 0.014, 0, -0.046 - i * 0.019, 0.000);
  gpPlate(g, grip, [[0.070, -0.024], [0.098, -0.038], [0.102, -0.110], [0.072, -0.124], [0.050, -0.064], [0.048, -0.030]], 0.034, 0);
  gpGuard(g, poly, -0.036, 0.038);
  gpBox(g, bright, 0.005, 0.016, 0.005, 0, -0.026, 0.038, 0.2);
  gpBox(g, body, 0.036, 0.046, 0.124, 0, 0.010, 0.179);                          // the stock starts inside the body
  gpBox(g, vine2, 0.038, 0.048, 0.012, 0, 0.010, 0.246, 0.08);
  const flash = gpFlashBall(0xd2ff9a, 0.024);
  flash.visible = false; flash.position.set(0, 0.010, -0.300); g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  let heat = 0;
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    heat = (g._flash && g._flash.visible) ? 1 : heat * Math.exp(-dt * 5);
    glass.opacity = 0.34 + 0.10 * (0.5 + 0.5 * Math.sin(now * 2.4)) + 0.25 * heat;
    seeds.visible = !(g._reloadStart && g._reloadDur && !g._inspectMode) || Math.sin(now * 30) > 0;
  };
  g._calm = () => { glass.opacity = 0.45; seeds.visible = true; };
  g.position.set(0.12, -0.1, -0.25); return g;
}
function buildM4Commando() {
  // 🎖️ M4 COMMANDO, the default model, built from the model sheet: a square vented muzzle brake, an A-frame front sight, an eight-sided handguard with three
  // slots a side and rail teeth above and below, a hooded see-through optic with a blue front lens, a pale side latch, a ribbed magazine and an open triangle stock.
  // Outlines are in the sheet's left-view pixels (muzzle on the left); `at` turns them into model units.
  const g = new THREE.Group();
  const light = lpSteel(0xc9ccd3, 0.25, 0.80), mid = lpSteel(0x838c9b, 0.29, 0.78);
  const dark = lpSteel(0x414a58, 0.33, 0.72), poly = gpFinish(0x1a1d22, .72, .05, 'polymer');
  [[poly, 0x080a0e]].forEach(([m, own]) => { m.emissive.setHex(own); });
  const K = 0.00046, at = (px, py) => [0.085 + (px - 1400) * K, 0.018 - (py - 268) * K];
  const Z = px => at(px, 0)[0], Y = py => at(0, py)[1];
  const plate = (mat, width, pts, x = 0) => gpPlate(g, mat, pts.map(([px, py]) => at(px, py)), width, x);
  const block = (mat, width, px0, py0, px1, py1, x = 0) => gpBox(g, mat, width, (py1 - py0) * K, (px1 - px0) * K, x, Y((py0 + py1) / 2), Z((px0 + px1) / 2));
  // A length of square or eight-sided stock running along the barrel: half width `w`, `cut` off each corner, with an optional hole down it.
  const along = (mat, px0, px1, w, py0, py1, cut, hole) => gpTube8(g, mat, [w, Y(py1), Y(py0), cut], hole && [hole[0], Y(hole[2]), Y(hole[1]), hole[3]], Z(px0), (px1 - px0) * K);
  // ── the muzzle brake: a hollow square block, two vents a side and one on top
  along(mid, 62, 288, 0.0215, 216, 318, 0.004, [0.0085, 244, 290, 0.002]);
  along(light, 62, 100, 0.0222, 214, 320, 0.004, [0.0095, 242, 292, 0.002]);
  block(poly, 0.030, 270, 232, 286, 304);
  for (const s of [-1, 1]) for (const px of [112, 172]) block(poly, 0.0012, px, 249, px + 34, 296, s * 0.0218);
  block(poly, 0.014, 118, 214, 232, 217);
  // ── barrel and the A-frame front sight on its collar
  const bore = Y(266);
  gpCyl(g, dark, 0.0118, 0.0118, 240 * K, 8, 0, Y(262), Z(400));
  gpCyl(g, mid, 0.0142, 0.0142, 58 * K, 8, 0, Y(262), Z(320));
  along(light, 378, 422, 0.0205, 207, 300, 0.005);
  along(dark, 422, 512, 0.0165, 232, 300, 0.005);
  {
    const side = (pts, path) => { pts.forEach(([px, py], i) => { const [z, y] = at(px, py); if (i) path.lineTo(z, y); else path.moveTo(z, y); }); path.closePath(); return path; };
    const frame = side([[388, 212], [388, 98], [440, 98], [508, 186], [508, 212]], new THREE.Shape());
    frame.holes.push(side([[420, 134], [434, 134], [476, 188], [420, 188]], new THREE.Path()));
    const geo = new THREE.ExtrudeGeometry(frame, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.0012, bevelOffset: -0.0012, bevelSegments: 1 });
    geo.rotateY(-Math.PI / 2); geo.translate(0.007, 0, 0);
    gpMesh(g, geo, mid).castShadow = true;
  }
  // ── the handguard: eight-sided, three slots a side, teeth along the top and the bottom
  along(mid, 508, 996, 0.0245, 206, 318, 0.0085);
  along(dark, 508, 522, 0.0252, 204, 320, 0.0085);
  for (const s of [-1, 1]) {
    for (const px of [566, 701, 836]) block(poly, 0.0014, px, 242, px + 103, 275, s * 0.0247);
    block(light, 0.0010, 524, 224, 986, 229, s * 0.0222);
  }
  block(dark, 0.022, 522, 186, 986, 208);
  for (const [a, b] of [[528, 580], [612, 667], [690, 743], [760, 812], [838, 894], [928, 982]]) { block(dark, 0.028, a, 170, b, 196); block(light, 0.028, a, 163, b, 172); }
  block(poly, 0.020, 520, 314, 986, 336);
  for (const [a, b] of [[522, 576], [612, 666], [702, 756], [836, 890], [928, 979]]) block(dark, 0.027, a, 322, b, 362);
  along(dark, 996, 1058, 0.0225, 188, 316, 0.006);
  block(mid, 0.047, 1010, 190, 1046, 214);
  // ── the receiver, upper and lower
  plate(dark, 0.039, [[1055, 195], [1450, 190], [1515, 196], [1515, 300], [1055, 302]]);
  plate(mid, 0.043, [[1057, 206], [1452, 200], [1456, 246], [1057, 252]]);
  plate(light, 0.030, [[1170, 190], [1448, 188], [1448, 200], [1170, 202]]);
  plate(mid, 0.043, [[1456, 196], [1512, 200], [1512, 292], [1470, 292]]);
  plate(dark, 0.036, [[1055, 298], [1362, 298], [1362, 336], [1230, 338], [1230, 440], [1055, 406]]);
  plate(dark, 0.034, [[1340, 296], [1512, 296], [1498, 346], [1362, 372], [1340, 340]]);
  plate(mid, 0.043, [[1052, 372], [1230, 390], [1228, 440], [1052, 408]]);
  plate(dark, 0.014, [[1225, 416], [1366, 418], [1366, 438], [1225, 440]]);          // the trigger guard
  plate(light, 0.007, [[1254, 338], [1288, 338], [1284, 410], [1256, 410]]);          // and the trigger
  // the pale latch on each flank: it is the charging handle, so it runs back on a reload
  gpPart(g, 'main', () => {
    for (const s of [-1, 1]) {
      block(light, 0.0075, 1308, 297, 1360, 336, s * 0.0238);
      block(light, 0.0065, 1356, 292, 1454, 328, s * 0.0230);
    }
  }).userData.chargingHandle = true;
  // ── the optic: a low deck, a hooded window you look through, and the knobs behind it
  plate(dark, 0.030, [[1075, 168], [1444, 168], [1444, 192], [1075, 192]]);
  plate(dark, 0.036, [[1055, 130], [1180, 130], [1180, 174], [1055, 186]]);
  plate(dark, 0.036, [[1176, 132], [1334, 132], [1336, 186], [1176, 186]]);           // under the window
  for (const s of [-1, 1]) {
    plate(dark, 0.0045, [[1178, 134], [1208, 48], [1322, 46], [1332, 134]], s * 0.0185);
    gpCyl(g, mid, 0.0105, 0.0105, 0.005, 8, s * 0.0232, Y(155), Z(1272), 0, Math.PI / 2);
    gpCyl(g, poly, 0.0055, 0.0055, 0.0062, 8, s * 0.0236, Y(155), Z(1272), 0, Math.PI / 2);
  }
  plate(mid, 0.042, [[1204, 44], [1322, 42], [1326, 60], [1198, 62]]);                // the roof
  block(dark, 0.030, 1336, 142, 1372, 188);
  block(dark, 0.032, 1370, 134, 1448, 186);
  block(poly, 0.0014, 1384, 150, 1404, 170, -0.0178);
  const sightY = 0.100;
  gpMesh(g, new THREE.PlaneGeometry(0.033, 0.030), new THREE.MeshBasicMaterial({ color: 0x40b8ff, side: THREE.FrontSide }), 0, Y(97), Z(1196), 0, Math.PI);       // blue from the front, clear from behind
  gpMesh(g, new THREE.PlaneGeometry(0.033, 0.030), new THREE.MeshBasicMaterial({ color: 0x8fd4ff, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }), 0, Y(97), Z(1200));
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.00125, 10), new THREE.MeshBasicMaterial({ color: 0xff2a22, transparent: true, depthWrite: false }));
  dot.position.set(0, sightY, Z(1204)); dot.renderOrder = 6; g.add(dot);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, sightY, 0.090), front: new THREE.Vector3(0, sightY, -0.450) };
  // ── the magazine: three pale ribs, its own part so the reload drops it
  gpPart(g, 'magazine', () => {
    plate(dark, 0.026, [[1068, 400], [1226, 428], [1188, 642], [1024, 608]]);
    const rib = (a, b, mat) => plate(mat, 0.030, [[1068 + 160 * a, 420 + 22 * a], [1068 + 160 * b, 420 + 22 * b], [1025 + 163 * b, 606 + 34 * b], [1025 + 163 * a, 606 + 34 * a]]);
    rib(0.02, 0.27, light); rib(0.36, 0.62, mid); rib(0.71, 0.97, mid);
  }, { x: 0, y: Y(425), z: Z(1145) });
  // ── the grip, with its capped heel
  plate(dark, 0.030, [[1358, 340], [1456, 362], [1570, 556], [1432, 594], [1372, 440]]);
  plate(poly, 0.0325, [[1372, 372], [1428, 372], [1516, 560], [1450, 578]]);
  plate(dark, 0.036, [[1427, 584], [1566, 548], [1579, 592], [1442, 632]]);
  // ── buffer tube and the open triangle stock
  along(mid, 1514, 1580, 0.0155, 210, 296, 0.006);
  plate(mid, 0.036, [[1576, 212], [1592, 204], [1884, 202], [1886, 300], [1576, 300]]);
  plate(light, 0.039, [[1580, 206], [1878, 202], [1878, 226], [1580, 230]]);
  plate(dark, 0.033, [[1580, 298], [1652, 298], [1652, 352], [1580, 352]]);
  plate(dark, 0.028, [[1640, 300], [1712, 340], [1888, 462], [1888, 512], [1862, 506], [1640, 354]]);
  plate(dark, 0.030, [[1852, 298], [1886, 298], [1888, 500], [1852, 480]]);
  plate(mid, 0.040, [[1878, 194], [1900, 187], [1966, 190], [1976, 214], [1964, 516], [1884, 518], [1878, 320]]);
  plate(dark, 0.0425, [[1896, 236], [1954, 240], [1948, 492], [1896, 492]]);
  plate(dark, 0.034, [[1882, 515], [1958, 513], [1954, 554], [1886, 554]]);
  // the sheet is the whole design: no auto plates,
  // and its own optic instead of bolted-on iron sights
  g._blended = g._precisionFinish = true;
  g._hasDefaultAimer = true;
  return gpDone(g, { muzzle: [bore, Z(62) - 0.008], kick: 0.013 });
}
function buildSwapGun() {
  // From Andy's portal gun sheet, which is the Swap Gun.
  // 🌀 A low-poly portal gun: a wide faceted muzzle with a lit ring, a glowing core between two collars, a white shell with the iris mark and an orange
  // light slit on each side, a vented white cowl under the core, a carrying handle with orange lamps, a dark grip and an orange trigger.
  const g = new THREE.Group();
  const white = lpSteel(0xd4d2d8, 0.42, 0.16), pale = lpSteel(0xbab8c0, 0.40, 0.26);
  const dark = lpSteel(0x35333e, 0.38, 0.62), grey = lpSteel(0x57545f, 0.34, 0.68);
  const black = gpFinish(0x15141a, 0.70, 0.04, 'polymer'), orange = gpFinish(0xff951c, 0.38, 0.12, 'polymer');
  [black, orange].forEach(m => { m.flatShading = true; });
  const BLUE = new THREE.Color(0x148cff), WHITE = new THREE.Color(0xffffff);
  const core = new THREE.MeshBasicMaterial({ color: BLUE.clone(), side: THREE.DoubleSide });
  const hot = new THREE.MeshBasicMaterial({ color: 0xc9eeff }), deep = new THREE.MeshBasicMaterial({ color: 0x0a2450 });
  const halo = new THREE.MeshBasicMaterial({ color: 0x1f8cff, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const lamp = new THREE.MeshBasicMaterial({ color: 0xffab22 });
  const bits = lpBits(g, { pale, mid: grey, steel: grey, dark, black, brass: orange });
  const plate = (mat, width, pts, x = 0) => gpPlate(g, mat, pts, width, x);                    // outlines are [z, y]
  const box = (mat, w, h, d, x, y, z, rx = 0, rz = 0) => gpBox(g, mat, w, h, d, x, y, z, rx, 0, rz);
  const Y = 0.012;                                                                              // the line down the middle of the barrel end
  const round = (mat, r, z0, z1) => {                                                           // a twelve-sided drum on that line
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, z1 - z0, 12, 1, false, Math.PI / 12), mat);
    m.rotation.x = Math.PI / 2; m.position.set(0, Y, (z0 + z1) / 2); m.castShadow = true; g.add(m); return m;
  };
  const turned = (mat, profile) => {                                                            // [radius, z] pairs spun round it
    const m = gpMesh(g, new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z)), 12, Math.PI / 12), mat, 0, Y, 0, Math.PI / 2); return m;
  };
  // ── the muzzle: a hollow twelve-sided mouth, lit inside
  const mouth = dark.clone(); mouth.side = THREE.DoubleSide; mouth.flatShading = true;
  turned(mouth, [[0.0300, -0.2380], [0.0375, -0.2720], [0.0455, -0.2720], [0.0520, -0.2630], [0.0520, -0.2260], [0.0450, -0.2170], [0.0300, -0.2170]]);
  turned(core, [[0.0372, -0.2716], [0.0300, -0.2530], [0.0262, -0.2420]]);
  turned(halo, [[0.0420, -0.2735], [0.0290, -0.2560]]);
  round(deep, 0.0290, -0.2420, -0.2390); round(core, 0.0185, -0.2434, -0.2420); round(hot, 0.0085, -0.2444, -0.2434);
  for (const a of [1, 5, 7, 11].map(n => n * Math.PI / 6)) box(grey, 0.0130, 0.0040, 0.0260, Math.cos(a) * 0.0510, Y + Math.sin(a) * 0.0510, -0.2445, 0, a - Math.PI / 2);
  round(grey, 0.0425, -0.2180, -0.2080);
  // ── the core: a lit glass tube between collars, a bar over it and one under it
  round(dark, 0.0335, -0.2080, -0.1940);
  round(core, 0.0195, -0.1940, -0.1260);
  round(halo, 0.0252, -0.1930, -0.1270);
  for (const s of [-1, 1]) box(hot, 0.0016, 0.0070, 0.058, s * 0.0194, Y + 0.0030, -0.160);
  round(grey, 0.0262, -0.1955, -0.1895); round(grey, 0.0262, -0.1305, -0.1245);
  box(dark, 0.021, 0.0085, 0.088, 0, Y + 0.0295, -0.160); box(grey, 0.012, 0.0040, 0.068, 0, Y + 0.0352, -0.160);
  box(dark, 0.025, 0.0085, 0.088, 0, Y - 0.0290, -0.160);
  round(dark, 0.0415, -0.1245, -0.1085); round(grey, 0.0355, -0.1085, -0.0950);
  // ── the white shell
  lpLoft(g, white, [[-0.100, 0.028, -0.020, 0.056, 0.012], [-0.068, 0.036, -0.030, 0.070, 0.014], [-0.014, 0.038, -0.020, 0.077, 0.016], [0.030, 0.038, -0.004, 0.078, 0.016],
    [0.075, 0.038, 0.000, 0.076, 0.016], [0.112, 0.038, 0.006, 0.068, 0.015], [0.142, 0.027, 0.021, 0.053, 0.010]]);
  lpLoft(g, pale, [[-0.106, 0.017, 0.048, 0.063, 0.005], [-0.092, 0.022, 0.052, 0.074, 0.007], [-0.064, 0.022, 0.062, 0.078, 0.007]]);
  for (const s of [-1, 1]) {
    // the iris: a dark disc round a six-sided hole, cut into six blades
    const mark = new THREE.Group(); mark.position.set(s * 0.0386, 0.036, 0.006); mark.rotation.y = s * Math.PI / 2; g.add(mark);
    const R = 0.0205, r = 0.0088, hex = [0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3 + 0.35; return [Math.cos(a) * r, Math.sin(a) * r]; });
    const shape = new THREE.Shape(); shape.absarc(0, 0, R, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); hex.forEach(([x, y], i) => (i ? hole.lineTo(x, y) : hole.moveTo(x, y))); hole.closePath(); shape.holes = [hole];
    mark.add(new THREE.Mesh(new THREE.ShapeGeometry(shape, 28), black));
    for (let i = 0; i < 6; i++) {
      const [x0, y0] = hex[i], [x1, y1] = hex[(i + 1) % 6], len0 = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / len0, dy = (y1 - y0) / len0;
      const along = x1 * dx + y1 * dy, reach = -along + Math.sqrt(along * along - (x1 * x1 + y1 * y1) + (R + 0.0006) * (R + 0.0006));
      gpMesh(mark, new THREE.PlaneGeometry(reach, 0.0024), white, x1 + dx * reach / 2, y1 + dy * reach / 2, 0.0004, 0, 0, Math.atan2(dy, dx));
    }
    // the light slit toward the back, and a panel line over it
    plate(black, 0.0008, [[0.046, 0.0205], [0.060, 0.0345], [0.117, 0.0385], [0.111, 0.0265], [0.066, 0.0225]], s * 0.0381);
    plate(lamp, 0.0016, [[0.051, 0.0232], [0.062, 0.0320], [0.111, 0.0352], [0.108, 0.0292], [0.067, 0.0254]], s * 0.0386);
    box(pale, 0.0010, 0.0022, 0.074, s * 0.0382, 0.0575, 0.040);
    bits.screw(s * 0.0382, 0.0120, -0.0080, 0.0036); bits.screw(s * 0.0380, 0.0480, 0.1010, 0.0036);
  }
  // ── the dark cap at the back, with its lamp
  lpLoft(g, dark, [[0.139, 0.0245, 0.018, 0.056, 0.010], [0.153, 0.0245, 0.018, 0.056, 0.010], [0.167, 0.0170, 0.026, 0.048, 0.007]]);
  box(lamp, 0.015, 0.012, 0.0016, 0, 0.037, 0.1678);
  // ── the cowl under the core, three slanted vents a side
  lpLoft(g, white, [[-0.222, 0.022, -0.040, -0.020, 0.006], [-0.202, 0.032, -0.053, -0.019, 0.008], [-0.110, 0.032, -0.053, -0.016, 0.008], [-0.082, 0.028, -0.038, -0.012, 0.008]]);
  box(grey, 0.040, 0.0040, 0.082, 0, -0.0540, -0.156);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = -0.178 + i * 0.020; plate(black, 0.0012, [[z, -0.0445], [z + 0.0085, -0.0445], [z + 0.0175, -0.0272], [z + 0.0090, -0.0272]], s * 0.0325); }
  // ── the carrying handle
  plate(dark, 0.022, [[-0.066, 0.066], [-0.026, 0.114], [-0.008, 0.124], [0.078, 0.124], [0.100, 0.110], [0.114, 0.066], [0.094, 0.066], [0.084, 0.100], [0.072, 0.108], [0.000, 0.108], [-0.012, 0.102], [-0.040, 0.066]]);
  box(grey, 0.0195, 0.0026, 0.046, 0, 0.0912, -0.0475, -0.876); box(lamp, 0.0145, 0.0032, 0.040, 0, 0.0920, -0.0482, -0.876);
  box(grey, 0.014, 0.0020, 0.027, 0, 0.1258, 0.030); box(lamp, 0.0095, 0.0022, 0.022, 0, 0.1266, 0.030);
  box(grey, 0.030, 0.0080, 0.020, 0, 0.0715, -0.050); box(grey, 0.030, 0.0080, 0.020, 0, 0.0712, 0.104);
  // ── grip, guard and trigger
  plate(dark, 0.032, [[0.036, 0.004], [0.078, 0.010], [0.108, -0.070], [0.104, -0.082], [0.070, -0.087], [0.050, -0.032], [0.036, -0.016]]);
  gpPart(g, 'magazine', () => plate(grey, 0.036, [[0.068, -0.083], [0.106, -0.073], [0.109, -0.084], [0.071, -0.095]]));
  bits.grain(-0.030, 0.012, 0.0362);
  plate(grey, 0.009, [[-0.012, -0.014], [-0.004, -0.014], [0.000, -0.040], [0.012, -0.046], [0.040, -0.044], [0.052, -0.030], [0.058, -0.035], [0.045, -0.054], [0.008, -0.054], [-0.010, -0.044]]);
  plate(orange, 0.0090, [[0.011, -0.006], [0.031, -0.002], [0.029, -0.014], [0.022, -0.024], [0.025, -0.039], [0.016, -0.039], [0.009, -0.022]]);
  gpHandRing(g, -0.030, 0.016);   // hidden: the hand is placed by it
  g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; });                               // low-poly: the finishing pass must not round it off
  const flash = gpFlashBall(0x8fd4ff, 0.026);
  flash.visible = false; flash.position.set(0, Y, -0.292); g.add(flash);
  g._flash = flash; g._kickZ = 0.010;
  // The core breathes, and flares with each shot.
  let flare = 0;
  g._tick = (dt, now) => {
    flare = g._flash.visible ? 1 : Math.max(0, flare - dt * 4);
    const breath = 0.5 + 0.5 * Math.sin(now * 3.4);
    core.color.copy(BLUE).lerp(WHITE, 0.10 * breath + 0.55 * flare);
    halo.opacity = 0.16 + 0.12 * breath + 0.45 * flare;
  };
  g._calm = () => { flare = 0; core.color.copy(BLUE); halo.opacity = 0.22; };
  g._greebled = true; g._handDetailed = true; g._blended = g._precisionFinish = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

// ═══ ⚔️ THE LOW-POLY MELEE KIT ═════════════════════════════════════════════════════════════════════════════════════════
// A strip of light: the bright core, and a soft bloom a little bigger than it.
function lpLight(g, color) {
  const core = new THREE.MeshBasicMaterial({ color });
  const bloom = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false });
  const box = (w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { gpBox(g, core, w, h, d, x, y, z, rx, ry, rz); gpBox(g, bloom, w + 0.003, h + 0.003, d + 0.003, x, y, z, rx, ry, rz).castShadow = false; };
  const plate = (pts, width) => { gpPlate(g, core, pts, width); gpPlate(g, bloom, pts, width + 0.0024).castShadow = false; };
  const rod = (r, z0, z1) => { lpRod(g, core, r, z0, z1); lpRod(g, bloom, r + 0.0016, z0 - 0.0008, z1 + 0.0008).castShadow = false; };
  return { core, bloom, box, plate, rod };
}
// An eight-sided length along z; r1 may differ from r0 for a taper (r0 at z0).
function lpRod(g, mat, r0, z0, z1, r1 = r0, sx = 1) {
  const geo = new THREE.CylinderGeometry(r1, r0, z1 - z0, 8, 1, false, Math.PI / 8);
  geo.rotateX(Math.PI / 2); geo.scale(sx, 1, 1);
  const m = new THREE.Mesh(geo, mat); m.position.z = (z0 + z1) / 2; m.castShadow = true; g.add(m); return m;
}
// A blade as a row of cross-sections [z, spine, ridge, edge, half thickness]: flat sides above the ridge, a bright bevel below it.
function lpBlade(g, body, bevel, sections) {
  const rings = sections.map(([z, top, ridge, edge, t]) => [[-0.7 * t, top, z], [0.7 * t, top, z], [t, ridge, z], [0, edge, z], [-t, ridge, z]]);
  const faces = [[], []], last = rings[rings.length - 1];
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 5; k++) {
    const a = rings[i][k], b = rings[i][(k + 1) % 5], c = rings[i + 1][(k + 1) % 5], d = rings[i + 1][k];
    faces[k === 2 || k === 3 ? 1 : 0].push(...a, ...c, ...b, ...a, ...d, ...c);
  }
  for (let k = 1; k < 4; k++) faces[0].push(...rings[0][0], ...rings[0][k], ...rings[0][k + 1], ...last[0], ...last[k + 1], ...last[k]);
  faces.forEach((pos, i) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    geo.computeVertexNormals();
    gpMesh(g, geo, i ? bevel : body).castShadow = true;
  });
}
// Criss-cross binding round an eight-sided grip lying along z (one mesh, however many strands).
function lpBinding(g, mat, r, z0, z1, step = 0.0125) {
  const length = Math.min(r * 0.765 / Math.sin(0.72), 0.034), strand = new THREE.BoxGeometry(0.0008, 0.0013, length).toNonIndexed(), pos = [];
  for (let i = 0; i < 8; i++) for (let z = z0 + step / 2; z < z1 - step / 3; z += step) for (const s of [-1, 1]) {
    const m = new THREE.Matrix4().makeRotationZ(i * Math.PI / 4).multiply(new THREE.Matrix4().makeTranslation(r * 0.924 + 0.0002, 0, z)).multiply(new THREE.Matrix4().makeRotationX(s * 0.72));
    const part = strand.clone().applyMatrix4(m).attributes.position.array;
    for (let k = 0; k < part.length; k++) pos.push(part[k]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  geo.computeVertexNormals();
  const m = gpMesh(g, geo, mat); return m;
}
// What every one of them ends with: no finishing pass may round it off or bolt things to it.
function lpFinishMelee(g, x = 0.10, y = -0.12, z = -0.20) {
  g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; });
  g._greebled = true; g._handDetailed = true; g._blended = g._precisionFinish = true;
  g.position.set(x, y, z); return g;
}

function buildSledge(glow = 0xff981c) {
  // 🔨 A low-poly war hammer: a dark block between two chunky steel ends with light strips and rivets, a collared haft with a bound grip,
  // and an eight-sided ring at the foot. The head stands upright on the haft, so a striking end leads when it comes down.
  const g = new THREE.Group();
  const steel = lpSteel(0xaeacb6, 0.30, 0.74), grey = lpSteel(0x807d88, 0.32, 0.70), dark = lpSteel(0x34323b, 0.42, 0.56), black = lpSteel(0x24232a, 0.50, 0.45);
  const wrap = gpFinish(0x2b2933, 0.74, 0.08, 'polymer'), cord = gpFinish(0x0d0c11, 0.82, 0.04, 'polymer'); wrap.flatShading = true;
  const light = lpLight(g, glow);
  const Z = -0.170, FLAT = 0.84;                                                                // the head's middle, and how much shallower than wide it is
  const drum = (mat, top, bottom, h, y) => {                                                    // an eight-sided slice of the head, stacked up the y axis
    const geo = new THREE.CylinderGeometry(top, bottom, h, 8, 1, false, Math.PI / 8); geo.scale(1, 1, FLAT);
    const m = new THREE.Mesh(geo, mat); m.position.set(0, y, Z); m.castShadow = true; g.add(m); return m;
  };
  const box = (mat, w, h, d, x, y, z) => gpBox(g, mat, w, h, d, x, y, z);
  // ── the middle
  drum(dark, 0.0540, 0.0540, 0.094, 0);
  for (const s of [-1, 1]) {
    box(black, 0.0044, 0.066, 0.062, s * 0.0502, 0, Z);
    for (const y of [-0.0125, 0.0125]) light.box(0.0024, 0.0082, 0.054, s * 0.0530, y, Z);       // the two bars on each side
    box(black, 0.030, 0.062, 0.0040, 0, 0, Z - 0.0462); light.box(0.0072, 0.046, 0.0024, s * 0.0072, 0, Z - 0.0486);
  }
  // ── the two ends
  for (const s of [-1, 1]) {
    drum(black, 0.0605, 0.0605, 0.007, s * 0.0485);
    drum(steel, s > 0 ? 0.0690 : 0.0575, s > 0 ? 0.0575 : 0.0690, 0.010, s * 0.0565);
    drum(steel, 0.0690, 0.0690, 0.027, s * 0.0750);
    drum(steel, s > 0 ? 0.0520 : 0.0690, s > 0 ? 0.0690 : 0.0520, 0.013, s * 0.0950);
    drum(grey, 0.0430, 0.0430, 0.0034, s * 0.1024); drum(black, 0.0300, 0.0300, 0.0044, s * 0.1026);
    for (const x of [-1, 1]) {
      light.box(0.0046, 0.0024, 0.030, x * 0.0362, s * 0.1042, Z);
      light.box(0.0024, 0.0070, 0.040, x * 0.0642, s * 0.0750, Z);
      for (const dz of [-0.0245, 0.0245]) for (const y of [0.0640, 0.0855]) box(dark, 0.0016, 0.0052, 0.0052, x * 0.0640, s * y, Z + dz);
    }
    light.box(0.040, 0.0070, 0.0024, 0, s * 0.0750, Z + 0.0538);
    box(dark, 0.0052, 0.0052, 0.0016, 0.022, s * 0.0870, Z + 0.0536); box(dark, 0.0052, 0.0052, 0.0016, -0.022, s * 0.0870, Z + 0.0536);
  }
  // ── the haft
  lpRod(g, steel, 0.0300, -0.128, -0.103); lpRod(g, black, 0.0242, -0.103, -0.096);
  lpRod(g, dark, 0.0204, -0.096, -0.062);
  for (const s of [-1, 1]) { light.box(0.0012, 0.0072, 0.030, s * 0.0192, 0, -0.079); light.box(0.0072, 0.0012, 0.030, 0, s * 0.0192, -0.079); }
  lpRod(g, steel, 0.0262, -0.062, -0.042);
  lpRod(g, wrap, 0.0182, -0.042, 0.244); lpBinding(g, cord, 0.0183, -0.040, 0.242, 0.016);
  lpRod(g, steel, 0.0252, 0.244, 0.263); lpRod(g, dark, 0.0192, 0.263, 0.266); light.rod(0.0214, 0.266, 0.2745); lpRod(g, dark, 0.0202, 0.2745, 0.284); lpRod(g, grey, 0.0232, 0.284, 0.294, 0.0200);
  const ring = new THREE.TorusGeometry(0.0225, 0.0074, 4, 8); ring.rotateZ(Math.PI / 8); ring.rotateY(Math.PI / 2);
  gpMesh(g, ring, steel, 0, 0, 0.3195).castShadow = true;
  return lpFinishMelee(g);
}

// 🗡️ KATANA, the default model: a long curved low-poly blade with a dark inlay, an open eight-sided guard with lit edges, a diamond-bound grip
// and a red tassel that sways. While you Deflect, the edge burns orange. (The first shape, buildKatana below, is the FFA Legend Katana's.)
function buildKatanaDefault(glow = 0xff981c) {
  const g = new THREE.Group();
  const steel = lpSteel(0xcbced8, 0.20, 0.82), bright = lpSteel(0xf4f6fc, 0.15, 0.76), dark = lpSteel(0x403e4a, 0.34, 0.68), grey = lpSteel(0x807d89, 0.30, 0.74);
  const wrap = gpFinish(0x26242d, 0.76, 0.08, 'polymer'), cord = gpFinish(0x3d3a47, 0.74, 0.06, 'polymer'), red = gpFinish(0xc3252b, 0.62, 0.04, 'polymer');
  [wrap, cord, red].forEach(m => { m.flatShading = true; });
  const light = lpLight(g, glow);
  const lift = z => 0.044 * Math.pow(Math.max(0, 0.04 - z) / 0.48, 2);                          // the curve: the point rides high
  const along = [-0.40, -0.36, -0.31, -0.26, -0.21, -0.16, -0.11, -0.06, -0.01, 0.036];
  lpBlade(g, steel, bright, [[-0.449, lift(-0.449) + 0.0125, lift(-0.449) + 0.0120, lift(-0.449) + 0.0115, 0.0002], [-0.425, lift(-0.425) + 0.0136, lift(-0.425) + 0.0058, lift(-0.425) - 0.0052, 0.0024],
    ...along.map(z => [z, lift(z) + 0.0140, lift(z) + 0.0016, lift(z) - 0.0162, 0.0036])]);
  const band = (points, hi, lo) => [...points.map(z => [z, lift(z) + hi]), ...points.slice().reverse().map(z => [z, lift(z) + lo])];
  gpPlate(g, dark, [[-0.388, lift(-0.388) + 0.0055], ...[-0.36, -0.31, -0.27].map(z => [z, lift(z) + 0.0108]), [-0.252, lift(-0.252) + 0.0108], [-0.236, lift(-0.236) + 0.0140], [-0.200, lift(-0.20) + 0.0140], [-0.186, lift(-0.186) + 0.0108],
    ...[-0.14, -0.09, -0.04, 0.022].map(z => [z, lift(z) + 0.0108]), ...[0.022, -0.04, -0.09, -0.14].map(z => [z, lift(z) + 0.0022]), [-0.222, lift(-0.222) + 0.0022], [-0.244, lift(-0.244) - 0.0012], ...[-0.28, -0.32, -0.36].map(z => [z, lift(z) + 0.0010])], 0.0062);
  gpPlate(g, grey, [[-0.246, lift(-0.246) + 0.0060], [-0.226, lift(-0.226) + 0.0138], [-0.214, lift(-0.214) + 0.0138], [-0.234, lift(-0.234) + 0.0060]], 0.0070);
  light.plate(band([-0.200, -0.150, -0.100, -0.050, 0.000, 0.030], -0.0128, -0.0156), 0.0036);  // the warm line down the edge by the guard
  // ── the heat of a Deflect: a bloom the whole length of the edge, dark until then
  const heat = new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const burn = [gpPlate(g, heat, band([-0.425, -0.36, -0.28, -0.20, -0.12, -0.04, 0.03], -0.0060, -0.0215), 0.0090), gpPlate(g, heat, band([-0.425, -0.36, -0.28, -0.20, -0.12, -0.04, 0.03], -0.0105, -0.0182), 0.0120)];
  burn.forEach(m => { m.visible = false; m.castShadow = false; });
  // ── collar with its lights, and the guard: an open eight-sided wheel
  gpPlate(g, grey, [[0.024, -0.0180], [0.052, -0.0195], [0.052, 0.0195], [0.024, 0.0170]], 0.0108);
  light.box(0.0112, 0.0042, 0.038, 0, 0.0198, 0.012); light.box(0.0112, 0.0042, 0.038, 0, -0.0202, 0.012);
  const wheel = new THREE.TorusGeometry(0.040, 0.0064, 4, 8); wheel.rotateZ(Math.PI / 8);
  gpMesh(g, wheel, grey, 0, 0, 0.057).castShadow = true;
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; gpBox(g, dark, 0.0050, 0.026, 0.0062, Math.cos(a) * 0.0255, Math.sin(a) * 0.0255, 0.057, 0, 0, a - Math.PI / 2); }
  lpRod(g, dark, 0.0188, 0.049, 0.065, 0.0188, 0.80);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; light.box(0.019, 0.0044, 0.0100, Math.cos(a) * 0.0446, Math.sin(a) * 0.0446, 0.057, 0, 0, a - Math.PI / 2); }
  // ── the grip: bound, with a row of pale diamonds down each side
  lpRod(g, grey, 0.0172, 0.065, 0.075, 0.0166, 0.78);
  lpRod(g, wrap, 0.0160, 0.075, 0.222, 0.0160, 0.76);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) gpBox(g, bright, 0.0012, 0.0096, 0.0096, s * 0.0115, 0, 0.0885 + i * 0.0290, Math.PI / 4);
    for (let i = 0; i < 6; i++) for (const t of [-1, 1]) gpBox(g, cord, 0.0012, 0.0032, 0.0360, s * 0.0118, 0, 0.0740 + i * 0.0290, t * 0.80);
    for (let i = 0; i < 9; i++) for (const t of [-1, 1]) gpBox(g, cord, 0.0170, 0.0012, 0.0030, 0, s * 0.0150, 0.0820 + i * 0.0160, 0, t * 0.70);
  }
  lpRod(g, grey, 0.0182, 0.221, 0.245, 0.0176, 0.80); lpRod(g, steel, 0.0150, 0.245, 0.251, 0.0120, 0.80);
  for (const s of [-1, 1]) gpBox(g, light.core, 0.0014, 0.0112, 0.0112, s * 0.0138, 0, 0.233, Math.PI / 4);
  light.box(0.010, 0.0024, 0.012, 0, 0.0172, 0.233);
  // ── the tassel
  const tassel = new THREE.Group(); tassel.position.set(0, -0.015, 0.238); g.add(tassel);
  gpBox(tassel, red, 0.0036, 0.016, 0.0036, 0, -0.008, 0);
  gpMesh(tassel, new THREE.OctahedronGeometry(0.0066, 0), red, 0, -0.019);
  gpBox(tassel, light.core, 0.0080, 0.0034, 0.0080, 0, -0.0265, 0);
  gpMesh(tassel, new THREE.CylinderGeometry(0.0044, 0.0108, 0.046, 6), red, 0, -0.050);
  for (let i = 0; i < 4; i++) gpBox(tassel, red, 0.0030, 0.060, 0.0052, (i - 1.5) * 0.0046, -0.060 - (i % 2) * 0.004, (i % 2 ? 0.003 : -0.003), 0, 0, (i - 1.5) * 0.085);
  let hot = 0;
  g._tick = (dt, now) => {
    tassel.rotation.x = 0.10 * Math.sin(now * 2.3); tassel.rotation.z = 0.08 * Math.sin(now * 1.7);
    const guarding = typeof meleeAbilityBuff !== 'undefined' && meleeAbilityBuff?.type === 'deflect';
    hot = guarding ? Math.min(1, hot + dt * 7) : Math.max(0, hot - dt * 4);
    heat.opacity = hot * (0.46 + 0.16 * Math.sin(now * 13));
    burn.forEach(m => { m.visible = hot > 0.02; });
  };
  g._calm = () => { hot = 0; heat.opacity = 0; burn.forEach(m => { m.visible = false; }); tassel.rotation.set(0, 0, 0); };
  return lpFinishMelee(g);
}
// 🔪 KNIFE, the default model: a faceted tanto blade with a dark spine panel and light slots, an octagonal guard and pommel, a bound grip.
// (The first shape, buildKnife below, is what the FFA Legend Knife is built on.)
function buildKnifeDefault(glow = 0xff981c) {
  const g = new THREE.Group();
  const steel = lpSteel(0xc6c9d3, 0.23, 0.80), bright = lpSteel(0xf4f6fc, 0.18, 0.74), dark = lpSteel(0x45434f, 0.36, 0.66), grey = lpSteel(0x77747f, 0.32, 0.70);
  const wrap = gpFinish(0x302e38, 0.74, 0.08, 'polymer'), cord = gpFinish(0x0e0d12, 0.82, 0.04, 'polymer'); wrap.flatShading = true;
  const light = lpLight(g, glow);
  lpBlade(g, steel, bright, [[-0.172, 0.0018, 0.0016, 0.0014, 0.0001], [-0.136, 0.0118, 0.0014, -0.0148, 0.0030], [-0.110, 0.0152, 0.0002, -0.0218, 0.0042],
    [0.000, 0.0152, 0.0000, -0.0228, 0.0044], [0.016, 0.0152, 0.0000, -0.0214, 0.0044], [0.026, 0.0128, 0.0000, -0.0122, 0.0044], [0.040, 0.0128, 0.0000, -0.0122, 0.0044]]);
  gpPlate(g, dark, [[-0.098, 0.0150], [-0.074, 0.0008], [-0.032, 0.0008], [-0.015, 0.0076], [0.040, 0.0076], [0.040, 0.0128], [0.008, 0.0128], [-0.005, 0.0160], [-0.064, 0.0160]], 0.0074);
  gpPlate(g, grey, [[-0.066, 0.0128], [-0.040, 0.0128], [-0.028, 0.0058], [-0.052, 0.0058]], 0.0080);
  light.box(0.0074, 0.0022, 0.042, 0, 0.0166, -0.031);                                          // along the spine
  light.plate([[-0.082, -0.0158], [-0.070, -0.0096], [0.008, -0.0096], [-0.003, -0.0158]], 0.0058);   // the slot in each flat
  for (const s of [-1, 1]) for (const z of [-0.116, -0.104]) gpBox(g, dark, 0.0006, 0.0026, 0.0026, s * 0.0040, 0.0078, z);
  // ── the guard
  gpPlate(g, grey, [[0.034, -0.023], [0.040, -0.035], [0.053, -0.035], [0.059, -0.025], [0.059, 0.021], [0.053, 0.032], [0.040, 0.032], [0.034, 0.024]], 0.021);
  gpPlate(g, dark, [[0.039, -0.025], [0.054, -0.025], [0.054, 0.022], [0.039, 0.022]], 0.0236);
  light.box(0.0284, 0.031, 0.0064, 0, -0.0015, 0.0465);
  light.box(0.012, 0.0024, 0.0076, 0, 0.0342, 0.0465);
  gpBox(g, bright, 0.018, 0.0032, 0.011, 0, -0.0368, 0.0465);
  // ── collar, bound grip, pommel with its band of light
  lpRod(g, grey, 0.0172, 0.058, 0.067);
  lpRod(g, wrap, 0.0153, 0.067, 0.150); lpBinding(g, cord, 0.0154, 0.068, 0.149);
  lpRod(g, grey, 0.0170, 0.148, 0.160, 0.0182);
  light.rod(0.0184, 0.160, 0.1645);
  lpRod(g, grey, 0.0180, 0.1645, 0.173, 0.0150); lpRod(g, dark, 0.0105, 0.173, 0.1755);
  return lpFinishMelee(g);
}

function buildRiotShield(glow = 0xff981c) {
  // 🛡️ A low-poly riot shield: a tall eight-cornered slab of dark armour with a window near the top, a faceted boss down the front, a steel rim
  // with lit strips on all four sides, and on the back (the side you see) two bound hand grips and a buckled strap.
  const g = new THREE.Group();
  const body = new THREE.Group(); body.position.x = -0.04; g.add(body);                          // it hangs a little left of the hand
  const plate = lpSteel(0x37353f, 0.50, 0.55), face = lpSteel(0x413f49, 0.46, 0.58), rim = lpSteel(0x55525d, 0.40, 0.68), trim = lpSteel(0x7d7a86, 0.34, 0.72);
  const back = lpSteel(0x24232a, 0.70, 0.20), wrap = gpFinish(0x2b2933, 0.74, 0.08, 'polymer'), strap = gpFinish(0x17161c, 0.86, 0.02, 'polymer'); wrap.flatShading = true;
  const light = lpLight(body, glow);
  const W = 0.150, T = 0.160, B = -0.345;
  const octagon = (inset = 0, cut = 0.040) => { const w = W - inset, t = T - inset, b = B + inset, c = Math.max(0.008, cut - inset * 0.4); return [[-w + c, t], [w - c, t], [w, t - c], [w, b + c], [w - c, b], [-w + c, b], [-w, b + c], [-w, t - c]]; };
  const window_ = (grow = 0) => { const x = 0.095 + grow, hi = 0.128 + grow, lo = 0.050 - grow; return [[-x + 0.016, hi], [x - 0.016, hi], [x, hi - 0.016], [x, lo + 0.012], [x - 0.016, lo], [-x + 0.016, lo], [-x, lo + 0.012], [-x, hi - 0.016]]; };
  const path = (T_, pts) => { const p = new T_(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  const slab = (mat, outline, hole, z0, z1, bevel = 0.0022) => {                                  // an [x, y] outline, maybe holed, from z0 to z1
    const shape = path(THREE.Shape, outline); if (hole) shape.holes = [path(THREE.Path, hole)];
    const b = Math.min(bevel, (z1 - z0) * 0.3);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: z1 - z0 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }), mat);
    m.position.z = z0 + b; m.castShadow = true; body.add(m); return m;
  };
  const box = (mat, w, h, d, x, y, z, rz = 0) => gpBox(body, mat, w, h, d, x, y, z, 0, 0, rz);
  const stud = (x, y, z) => { gpMesh(body, new THREE.CylinderGeometry(0.0048, 0.0048, 0.003, 8), trim, x, y, z, Math.PI / 2); };
  // ── the slab and its rim (front is -z)
  slab(plate, octagon(), window_(), -0.108, -0.094);
  slab(rim, octagon(), octagon(0.024), -0.118, -0.106, 0.004);
  // the boss: a ridged, tapering plate under the window
  {
    const at = [[0.030, 0.070, -0.114, 0.088], [-0.095, 0.092, -0.130, 0.112], [-0.268, 0.072, -0.117, 0.090]], pos = [];
    const ring = ([y, wf, zf, wb]) => [[-wb, y, -0.107], [-wf, y, zf], [wf, y, zf], [wb, y, -0.107]];
    const quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d), r = at.map(ring);
    for (let i = 0; i + 1 < r.length; i++) for (let k = 0; k < 3; k++) quad(r[i][k], r[i + 1][k], r[i + 1][k + 1], r[i][k + 1]);
    quad(r[0][0], r[0][1], r[0][2], r[0][3]); quad(r[2][3], r[2][2], r[2][1], r[2][0]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); geo.computeVertexNormals();
    const mat = face.clone(); mat.side = THREE.DoubleSide; mat.flatShading = true;
    gpMesh(body, geo, mat).castShadow = true;
  }
  box(back, 0.184, 0.0028, 0.0016, 0, -0.095, -0.1305);
  for (const s of [-1, 1]) { stud(s * 0.060, 0.018, -0.1165); stud(s * 0.062, -0.252, -0.1195); stud(s * 0.112, T - 0.012, -0.119); stud(s * 0.112, B + 0.012, -0.119); }
  // ── the window: a raised frame, dark glass you can see through, two glints
  slab(rim, window_(0.016), window_(), -0.123, -0.106, 0.004);
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(path(THREE.Shape, window_(0.002))), new THREE.MeshStandardMaterial({ color: 0x6f8ea8, roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.z = -0.104; body.add(glass);
  const glint = new THREE.MeshBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, w] of [[-0.040, 0.016], [-0.014, 0.006]]) { gpMesh(body, new THREE.PlaneGeometry(w, 0.086), glint, x, 0.089, -0.1055, 0, 0, -0.62); }
  // ── the lights: top, bottom, and a housing on each side
  box(back, 0.096, 0.017, 0.008, 0, T - 0.012, -0.119); light.box(0.074, 0.0074, 0.003, 0, T - 0.012, -0.1238);
  slab(trim, [[-0.066, B + 0.003], [0.066, B + 0.003], [0.050, B + 0.034], [-0.050, B + 0.034]], null, -0.124, -0.114, 0.003); light.box(0.072, 0.0115, 0.003, 0, B + 0.017, -0.1252);
  for (const s of [-1, 1]) {
    const side = pts => pts.map(([x, y]) => [s * x, y]);
    slab(trim, side([[W - 0.032, -0.002], [W - 0.012, 0.018], [W + 0.011, 0.007], [W + 0.011, -0.150], [W - 0.012, -0.163], [W - 0.032, -0.150]]), null, -0.126, -0.104, 0.004);
    slab(light.core, side([[W - 0.017, -0.006], [W - 0.003, 0.002], [W - 0.003, -0.136], [W - 0.017, -0.145]]), null, -0.1285, -0.125, 0.001);
    slab(light.bloom, side([[W - 0.020, -0.003], [W, 0.006], [W, -0.139], [W - 0.020, -0.149]]), null, -0.130, -0.1245, 0.001);
    light.box(0.0024, 0.108, 0.0070, s * (W + 0.0118), -0.072, -0.115);
    stud(s * (W - 0.022), -0.150, -0.1275);
  }
  // ── the back: rim, a sunk panel, the window's frame, two grips and the strap
  slab(rim, octagon(), octagon(0.018), -0.095, -0.083, 0.0035);
  const panel = slab(back, [[-0.106, 0.030], [0.106, 0.030], [0.118, 0.016], [0.118, -0.282], [0.096, -0.306], [-0.096, -0.306], [-0.118, -0.282], [-0.118, 0.016]], null, -0.095, -0.086);
  g._satchelSurface = panel;                                                                     // where a satchel charge sticks
  slab(plate, window_(0.014), window_(), -0.095, -0.087, 0.003);
  for (const y of [-0.005, -0.170]) {
    for (const x of [-0.020, 0.134]) { box(rim, 0.019, 0.048, 0.040, x - 0.002, y, -0.067); box(trim, 0.021, 0.052, 0.007, x - 0.002, y, -0.0455); stud(x - 0.002, y + 0.016, -0.0415); stud(x - 0.002, y - 0.016, -0.0415); }
    gpCyl(body, wrap, 0.0108, 0.0108, 0.142, 8, 0.056, y, -0.056, 0, Math.PI / 2);
    for (let i = 0; i < 9; i++) for (const t of [-1, 1]) box(strap, 0.0022, 0.0232, 0.0232, 0.000 + i * 0.014 + t * 0.002, y, -0.056, t * 0.45);
  }
  box(strap, 0.252, 0.024, 0.004, 0, -0.252, -0.0835);
  box(trim, 0.042, 0.031, 0.007, 0.040, -0.252, -0.0795); box(strap, 0.024, 0.017, 0.002, 0.040, -0.252, -0.0755); box(rim, 0.006, 0.033, 0.009, 0.014, -0.252, -0.0795);
  g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; });
  g.userData.handAt = [0.052, -0.005, -0.056];                                                   // the upper grip
  g._greebled = true; g._handDetailed = true; g._blended = g._precisionFinish = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}
function buildUmbrella()   {
  const g = new THREE.Group();
  const shaftMat = new THREE.MeshLambertMaterial({ color: 0x222244 });
  const canopyMat = new THREE.MeshLambertMaterial({ color: 0x3344aa });
  gpMesh(g, new THREE.CylinderGeometry(0.008, 0.008, 0.34, 8), shaftMat, 0, 0, 0, Math.PI/2);
  gpMesh(g, new THREE.ConeGeometry(0.12, 0.06, 8), canopyMat, 0, 0, -0.17, -Math.PI/2);
  g._greebled = true;                                                      // (not a gun: no side plates and pins on the cloth)
  g.position.set(0.14, -0.12, -0.3); return g;
}
function buildYoyo()       {
  const g = new THREE.Group();
  const yoMat = new THREE.MeshLambertMaterial({ color: 0xff4444 });
  const stringMat = new THREE.MeshLambertMaterial({ color: 0xeeeeee });
  gpMesh(g, new THREE.CylinderGeometry(0.05, 0.05, 0.022, 16), yoMat, 0, -0.05, -0.18, 0, 0, Math.PI/2);
  gpMesh(g, new THREE.CylinderGeometry(0.002, 0.002, 0.15, 4), stringMat, 0, 0.02, -0.13);
  g._greebled = true;
  g.position.set(0.12, -0.10, -0.25); return g;
}
function buildChainHammer() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x454c55, metalness: 0.8, roughness: 0.4 });
  const grip = new THREE.MeshStandardMaterial({ color: 0x292027, roughness: 0.9 });
  gpMesh(g, new THREE.CylinderGeometry(0.025, 0.032, 0.44, 10), steel, 0, 0, 0, Math.PI / 2);
  gpMesh(g, new THREE.CylinderGeometry(0.037, 0.037, 0.20, 10), grip, 0, 0, 0.11, Math.PI / 2);
  for (const z of [-0.20, 0.21]) {
    gpBall(g, steel, 0.043, 0, 0, z);
  }
  g._chainAnchor = new THREE.Vector3(0, 0, -0.22);
  g._chain = makeChainMaulCable(22, 0.018, 0.12);
  poseChainMaulCable(g._chain, g._chainAnchor, new THREE.Vector3(-0.12, -0.28, -0.88), 0.04);
  g.add(g._chain);
  g.position.set(0.14, -0.12, -0.30);
  return g;
}
function buildScythe(glow = 0xff981c) {
  // 💀 A low-poly war scythe: a mechanical hub with a lit core, a long hooked blade with a burning inner edge, a second blade behind it,
  // a banded shaft with a bound grip and a pointed pommel.
  const g = new THREE.Group();
  const steel = lpSteel(0xb6b8c2, 0.24, 0.80), bright = lpSteel(0xdfe2ea, 0.20, 0.80), grey = lpSteel(0x85828d, 0.30, 0.72), dark = lpSteel(0x34323c, 0.38, 0.62);
  const wrap = gpFinish(0x2b2933, 0.74, 0.08, 'polymer'), cord = gpFinish(0x0d0c11, 0.82, 0.04, 'polymer'); wrap.flatShading = true;
  const light = lpLight(g, glow);
  // The head is drawn flat, then leaned over to the right round the shaft.
  const head = new THREE.Group(); head.rotation.z = -0.45; g.add(head);
  const lit = lpLight(head, glow);
  const P = (mat, width, pts) => gpPlate(head, mat, pts, width);                                // outlines are [z, y]
  P(steel, 0.0080, [[-0.296, 0.022], [-0.322, 0.058], [-0.306, 0.070], [-0.327, 0.086], [-0.318, 0.124], [-0.288, 0.162], [-0.232, 0.190], [-0.148, 0.200],
    [-0.202, 0.167], [-0.243, 0.133], [-0.263, 0.095], [-0.263, 0.054], [-0.249, 0.022]]);
  lit.plate([[-0.150, 0.1990], [-0.202, 0.167], [-0.243, 0.133], [-0.263, 0.095], [-0.263, 0.054], [-0.249, 0.022], [-0.262, 0.026], [-0.2765, 0.056], [-0.2765, 0.094], [-0.255, 0.130], [-0.215, 0.163], [-0.168, 0.1925]], 0.0088);
  P(dark, 0.0092, [[-0.299, 0.040], [-0.287, 0.060], [-0.291, 0.086], [-0.285, 0.114], [-0.262, 0.148], [-0.236, 0.172], [-0.276, 0.152], [-0.300, 0.120], [-0.308, 0.092], [-0.298, 0.074], [-0.312, 0.062]]);
  P(bright, 0.0066, [[-0.318, 0.124], [-0.288, 0.162], [-0.232, 0.190], [-0.148, 0.200], [-0.236, 0.1975], [-0.294, 0.170], [-0.328, 0.128]]);   // the ground back of it
  // the blade behind
  P(steel, 0.0080, [[-0.300, -0.012], [-0.295, -0.052], [-0.264, -0.081], [-0.214, -0.096], [-0.246, -0.062], [-0.255, -0.032], [-0.248, -0.012]]);
  P(dark, 0.0092, [[-0.288, -0.030], [-0.282, -0.052], [-0.254, -0.074], [-0.264, -0.050], [-0.270, -0.030]]);
  // the hub and its armour
  P(dark, 0.028, [[-0.312, -0.016], [-0.306, 0.018], [-0.292, 0.038], [-0.244, 0.038], [-0.230, 0.018], [-0.230, -0.018], [-0.246, -0.034], [-0.296, -0.034]]);
  P(grey, 0.022, [[-0.324, 0.008], [-0.306, 0.047], [-0.266, 0.056], [-0.273, 0.035], [-0.296, 0.027]]);
  P(grey, 0.022, [[-0.316, -0.016], [-0.299, -0.042], [-0.258, -0.044], [-0.266, -0.028], [-0.293, -0.027]]);
  P(grey, 0.034, [[-0.241, 0.026], [-0.224, 0.019], [-0.221, -0.019], [-0.241, -0.028]]);
  const hex = (mat, r, thick, y, z, x = 0) => { const m = gpMesh(head, new THREE.CylinderGeometry(r, r, thick, 6), mat, x, y, z, 0, 0, Math.PI / 2); return m; };
  for (const s of [-1, 1]) { gpMesh(head, new THREE.TorusGeometry(0.0192, 0.0044, 4, 6), grey, s * 0.0170, 0.002, -0.262, 0, Math.PI / 2); }
  hex(lit.core, 0.0158, 0.0366, 0.002, -0.262); hex(lit.bloom, 0.0190, 0.0390, 0.002, -0.262);
  hex(grey, 0.0112, 0.0392, 0.016, -0.2985); hex(lit.core, 0.0048, 0.0406, 0.016, -0.2985);
  lit.box(0.0300, 0.0030, 0.020, 0, 0.0396, -0.268);
  // ── the shaft: socket, inlaid neck, collars, bound grip, foot
  lpRod(g, grey, 0.0176, -0.238, -0.214, 0.0150);
  lpRod(g, dark, 0.0108, -0.214, -0.062);
  for (const s of [-1, 1]) { light.box(0.0012, 0.0042, 0.118, s * 0.0102, 0, -0.140); light.box(0.0042, 0.0012, 0.060, 0, s * 0.0102, -0.172); }
  lpRod(g, steel, 0.0156, -0.064, -0.046); lpRod(g, dark, 0.0120, -0.046, -0.037); light.rod(0.0129, -0.037, -0.029); lpRod(g, dark, 0.0128, -0.029, -0.022);
  lpRod(g, wrap, 0.0120, -0.022, 0.192); lpBinding(g, cord, 0.0121, -0.020, 0.190, 0.0105);
  lpRod(g, steel, 0.0140, 0.192, 0.228); lpRod(g, dark, 0.0146, 0.206, 0.210);
  light.rod(0.0132, 0.229, 0.237); lpRod(g, dark, 0.0128, 0.237, 0.250);
  lpRod(g, dark, 0.0140, 0.248, 0.257, 0.0190); lpRod(g, grey, 0.0190, 0.257, 0.277, 0.0170);
  for (const s of [-1, 1]) { light.box(0.0012, 0.0042, 0.015, s * 0.0180, 0, 0.267); light.box(0.0042, 0.0012, 0.015, 0, s * 0.0180, 0.267); }
  lpRod(g, light.core, 0.0148, 0.277, 0.300, 0.0004); lpRod(g, light.bloom, 0.0170, 0.277, 0.304, 0.0006);
  return lpFinishMelee(g, 0.14, -0.12, -0.30);
}
function buildFists() {
  // Simple skin-tone block — no knuckles, no fingers, no brass.
  const g = new THREE.Group();
  const skin = new THREE.MeshLambertMaterial({ color: 0xeac39a });
  skin.userData.skinTone = true;   // the PBR pass gives skin a smooth matte finish, not the polymer speckle it gives a gun grip
  gpMesh(g, new THREE.BoxGeometry(0.10, 0.10, 0.14), skin, 0, 0, -0.05);
  g.position.set(0.16, -0.10, -0.22);
  return g;
}

function buildMedkit() {
  // 🩹 A low-poly first aid case: white with grey corner guards, a red band with a raised white cross, a red-gripped handle. 12 x 7.5 x 5 cm.
  // It is a tray and a lid hinged along the far edge of the seam (g._lid): using it opens the lid (see USE ANIMATIONS), the bandage roll (g._bandage)
  // lifts out, and the case glows red with little crosses rising off it (g._healFx).
  const g = new THREE.Group();
  const flat = (color, rough = 0.55, metal = 0.05, own = 0.08) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: color, emissiveIntensity: own, flatShading: true });
  const white = flat(0xdcdae0, 0.48), pale = flat(0xb9b7c0), grey = flat(0x5d5a66, 0.42, 0.35), dark = flat(0x35333c, 0.55, 0.20);
  const red = flat(0xc5222b, 0.40, 0.10, 0.16), cross = flat(0xffffff, 0.35, 0, 0.28);
  const lining = flat(0x3b3942, 0.70, 0, 0.45), cloth = flat(0xf2ead9, 0.80, 0, 0.30), amber = flat(0xe8891c, 0.35, 0, 0.35), brown = flat(0x9a4326, 0.35, 0, 0.30), blue = flat(0x4d9be8, 0.40, 0, 0.35), tan = flat(0xd89a68, 0.70, 0, 0.28), bright = flat(0xffffff, 0.60, 0, 0.34);
  const W = 0.120, H = 0.076, D = 0.048, t = 0.005, SEAM = 0.016;
  const box = (mat, w, h, d, x, y, z, parent = g, rz = 0) => { const m = gpMesh(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z, 0, 0, rz); return m; };
  const slab = (mat, pts, z0, z1, parent = g) => {                                              // an [x, y] outline pushed from z0 to z1, its edges cut flat
    const shape = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y))); shape.closePath();
    const bevel = Math.min(0.0012, (z1 - z0) * 0.3);
    const m = gpMesh(parent, new THREE.ExtrudeGeometry(shape, { depth: z1 - z0 - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 }), mat, 0, 0, z0 + bevel); return m;
  };
  const can = (mat, r, h, x, y, z, parent = g, rz = 0, sides = 10) => { const m = gpMesh(parent, new THREE.CylinderGeometry(r, r, h, sides), mat, x, y, z, 0, 0, rz); return m; };
  // The lid's parts are written where they sit when it is shut; `top` carries them on the hinge.
  const lid = new THREE.Group(); lid.position.set(0, SEAM, -D / 2); g.add(lid); g._lid = lid; lid._axis = 'x'; lid._open = -2.15;
  const top = new THREE.Group(); top.position.set(0, -SEAM, D / 2); lid.add(top);
  // ── the two halves: front and back walls, ends, and cut corners
  const lower = [[-W / 2, SEAM], [-W / 2, -H / 2 + 0.014], [-W / 2 + 0.014, -H / 2], [W / 2 - 0.014, -H / 2], [W / 2, -H / 2 + 0.014], [W / 2, SEAM]];
  const upper = [[-W / 2, SEAM + 0.0006], [W / 2, SEAM + 0.0006], [W / 2, H / 2 - 0.012], [W / 2 - 0.012, H / 2], [-W / 2 + 0.012, H / 2], [-W / 2, H / 2 - 0.012]];
  for (const [outline, parent] of [[lower, g], [upper, top]]) { slab(white, outline, D / 2 - t, D / 2, parent); slab(white, outline, -D / 2, -D / 2 + t, parent); }
  const inner = D - 2 * t;
  box(white, W - 0.028, t, inner, 0, -H / 2 + t / 2, 0);
  box(white, W - 0.024, t, inner, 0, H / 2 - t / 2, 0, top);
  for (const s of [-1, 1]) {
    box(white, t, SEAM + H / 2 - 0.014, inner, s * (W / 2 - t / 2), (SEAM - H / 2 + 0.014) / 2, 0);
    box(white, 0.0198, t, inner, s * (W / 2 - 0.0088), -H / 2 + 0.0088, 0, g, s * Math.PI / 4);
    box(white, t, H / 2 - 0.012 - SEAM, inner, s * (W / 2 - t / 2), (SEAM + H / 2 - 0.012) / 2, 0, top);
    box(white, 0.0172, t, inner, s * (W / 2 - 0.0078), H / 2 - 0.0078, 0, top, -s * Math.PI / 4);
  }
  // the dark rim where they meet
  for (const [y, parent] of [[SEAM - 0.0006, g], [SEAM + 0.0012, top]]) {
    for (const s of [-1, 1]) { box(grey, W - 0.004, 0.0016, 0.0036, 0, y, s * (D / 2 - 0.0034), parent); box(grey, 0.0036, 0.0016, D - 0.006, s * (W / 2 - 0.0034), y, 0, parent); }
  }
  // ── inside: a dark lining, a grey cross in the lid, and the supplies
  box(lining, W - 0.014, 0.0180, inner - 0.001, 0, -0.0170, 0);
  for (const s of [-1, 1]) box(lining, W - 0.016, SEAM + 0.019, 0.0010, 0, (SEAM - 0.019) / 2, s * (D / 2 - t - 0.0006));
  box(lining, W - 0.020, 0.0012, inner - 0.001, 0, H / 2 - t - 0.0007, 0, top);
  box(pale, 0.032, 0.0012, 0.0105, 0, H / 2 - t - 0.0018, 0, top); box(pale, 0.0105, 0.0012, 0.032, 0, H / 2 - t - 0.0019, 0, top);
  const kit = new THREE.Group(); kit.position.y = 0.0112; g.add(kit);
  const roll = new THREE.Group(); roll.position.set(-0.034, -0.0075, -0.001); kit.add(roll); g._bandage = roll; roll._y0 = roll.position.y;
  can(cloth, 0.0112, 0.020, 0, 0, 0, roll, Math.PI / 2); for (const s of [-1, 1]) can(tan, 0.0042, 0.0010, s * 0.0104, 0, 0, roll, Math.PI / 2);
  box(tan, 0.016, 0.017, 0.015, -0.0145, -0.0105, -0.010, kit); box(bright, 0.0164, 0.0040, 0.0154, -0.0145, -0.0038, -0.010, kit);
  for (const z of [0.0050, 0.0142]) { can(bright, 0.0042, 0.040, -0.026, -0.0148, z, kit, Math.PI / 2, 8); can(blue, 0.0045, 0.0065, -0.022, -0.0148, z, kit, Math.PI / 2, 8); can(grey, 0.0024, 0.0050, -0.0035, -0.0148, z, kit, Math.PI / 2, 8); }
  can(amber, 0.0094, 0.024, 0.0065, -0.0070, -0.004, kit); can(bright, 0.0072, 0.0070, 0.0065, 0.0085, -0.004, kit);
  box(bright, 0.0084, 0.0030, 0.0008, 0.0065, -0.0070, 0.0057, kit); box(bright, 0.0030, 0.0084, 0.0008, 0.0065, -0.0070, 0.0058, kit);
  can(brown, 0.0058, 0.017, 0.0205, -0.0105, -0.0115, kit); can(dark, 0.0042, 0.0045, 0.0205, 0.0000, -0.0115, kit);
  box(red, 0.030, 0.015, 0.022, 0.0360, -0.0115, 0.0035, kit); box(bright, 0.016, 0.0010, 0.0052, 0.0360, -0.0036, 0.0035, kit); box(bright, 0.0052, 0.0010, 0.016, 0.0360, -0.0035, 0.0035, kit);
  // ── the red band round it, and the cross
  slab(red, [[-0.022, -H / 2 - 0.0004], [0.022, -H / 2 - 0.0004], [0.022, -0.028], [0.031, -0.021], [0.031, 0.011], [0.026, SEAM], [-0.026, SEAM], [-0.031, 0.011], [-0.031, -0.021], [-0.022, -0.028]], D / 2 - 0.001, D / 2 + 0.0030);
  slab(red, [[-0.026, SEAM + 0.0006], [0.026, SEAM + 0.0006], [0.022, SEAM + 0.0065], [0.022, H / 2 + 0.0008], [-0.022, H / 2 + 0.0008], [-0.022, SEAM + 0.0065]], D / 2 - 0.001, D / 2 + 0.0030, top);
  box(red, 0.044, 0.0028, D + 0.003, 0, H / 2 + 0.0004, 0, top);
  box(red, 0.044, 0.0028, D + 0.003, 0, -H / 2 - 0.0004, 0);
  slab(cross, [[-0.0062, 0.0132], [0.0062, 0.0132], [0.0062, 0.0017], [0.0178, 0.0017], [0.0178, -0.0107], [0.0062, -0.0107], [0.0062, -0.0222], [-0.0062, -0.0222], [-0.0062, -0.0107], [-0.0178, -0.0107], [-0.0178, 0.0017], [-0.0062, 0.0017]], D / 2 + 0.0028, D / 2 + 0.0062);
  // ── a red stripe down each end, and the catches on it
  for (const s of [-1, 1]) {
    box(red, 0.0026, SEAM + H / 2 - 0.014, 0.021, s * (W / 2 + 0.0005), (SEAM - H / 2 + 0.014) / 2, 0);
    box(red, 0.0026, H / 2 - 0.012 - SEAM, 0.021, s * (W / 2 + 0.0005), (SEAM + H / 2 - 0.012) / 2, 0, top);
    box(dark, 0.0052, 0.0185, 0.0135, s * (W / 2 + 0.0032), SEAM - 0.0100, 0);
    for (const y of [SEAM - 0.0055, SEAM - 0.0100, SEAM - 0.0145]) box(grey, 0.0014, 0.0022, 0.0090, s * (W / 2 + 0.0062), y, 0);
  }
  // ── the pressed panel on the back
  for (const y of [0.006, -0.023]) box(pale, 0.076, 0.0016, 0.0012, 0, y, -D / 2 - 0.0005);
  for (const s of [-1, 1]) box(pale, 0.0016, 0.030, 0.0012, s * 0.038, -0.0085, -D / 2 - 0.0005);
  // ── grey guards on every corner, a bolt in each
  const guardTop = [[W / 2 - 0.027, H / 2 + 0.0024], [W / 2 - 0.0105, H / 2 + 0.0024], [W / 2 + 0.0024, H / 2 - 0.0105], [W / 2 + 0.0024, SEAM + 0.0012], [W / 2 - 0.0080, SEAM + 0.0012], [W / 2 - 0.0095, H / 2 - 0.0150], [W / 2 - 0.0160, H / 2 - 0.0085], [W / 2 - 0.027, H / 2 - 0.0085]];
  const guardLow = [[W / 2 - 0.029, -H / 2 - 0.0024], [W / 2 - 0.0105, -H / 2 - 0.0024], [W / 2 + 0.0024, -H / 2 + 0.0105], [W / 2 + 0.0024, -H / 2 + 0.0260], [W / 2 - 0.0080, -H / 2 + 0.0260], [W / 2 - 0.0100, -H / 2 + 0.0160], [W / 2 - 0.0170, -H / 2 + 0.0090], [W / 2 - 0.029, -H / 2 + 0.0090]];
  for (const s of [-1, 1]) for (const [outline, parent, by] of [[guardTop, top, H / 2 - 0.0058], [guardLow, g, -H / 2 + 0.0058]]) {
    const pts = outline.map(([x, y]) => [s * x, y]);
    slab(grey, pts, D / 2 - 0.0125, D / 2 + 0.0034, parent); slab(grey, pts, -D / 2 - 0.0034, -D / 2 + 0.0125, parent);
    gpMesh(parent, new THREE.CylinderGeometry(0.0026, 0.0026, 0.0012, 8), dark, s * (W / 2 - 0.0066), by, D / 2 + 0.0038, Math.PI / 2);
  }
  // ── the handle
  for (const s of [-1, 1]) {
    box(dark, 0.018, 0.0052, 0.019, s * 0.033, H / 2 + 0.0036, 0, top);
    slab(grey, [[s * 0.041, H / 2 + 0.0045], [s * 0.028, H / 2 + 0.0045], [s * 0.0165, H / 2 + 0.0160], [s * 0.0165, H / 2 + 0.0255], [s * 0.0265, H / 2 + 0.0255]], -0.0068, 0.0068, top);
  }
  slab(red, [[-0.0168, H / 2 + 0.0152], [0.0168, H / 2 + 0.0152], [0.0168, H / 2 + 0.0262], [-0.0168, H / 2 + 0.0262]], -0.0078, 0.0078, top);
  // ── healing: the red and the cross light up, a broken ring turns round the foot and small crosses climb. (Made on first use, after the hands are fitted.)
  let fx = null;
  g._healFx = (k, t01 = 0) => {
    red.emissiveIntensity = 0.16 + 0.60 * k; cross.emissiveIntensity = 0.28 + 0.90 * k;
    if (!fx) {
      if (k <= 0.01) return;
      const light = new THREE.MeshBasicMaterial({ color: 0xff6a4a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
      fx = new THREE.Group(); fx.userData.eqFx = true; g.add(fx);
      fx.ring = new THREE.Group(); fx.ring.position.y = -H / 2 - 0.004; fx.add(fx.ring);
      for (const turn of [0, Math.PI]) { gpMesh(fx.ring, new THREE.TorusGeometry(0.082, 0.0017, 4, 24, Math.PI * 0.78), light, 0, 0, 0, Math.PI / 2, 0, turn); }
      fx.pluses = [[-0.074, 0.030, 0.012, 1.25], [0.072, 0.044, 0.006, 0.80], [-0.052, 0.062, -0.012, 0.75], [0.046, 0.012, 0.034, 1.0]].map(([x, y, z, size]) => {
        const p = new THREE.Group(); p.userData.at = [x, y, z, size];
        p.add(new THREE.Mesh(new THREE.BoxGeometry(0.0046, 0.0140, 0.0020), light), new THREE.Mesh(new THREE.BoxGeometry(0.0140, 0.0046, 0.0020), light)); fx.add(p); return p;
      });
    }
    fx.visible = k > 0.01;
    fx.ring.rotation.y = t01 * 11; fx.ring.scale.setScalar(0.86 + 0.14 * k);
    fx.pluses.forEach((p, i) => { const [x, y, z, size] = p.userData.at, rise = (t01 * 3.2 + i / 4) % 1; p.position.set(x, y + 0.030 * rise, z); p.scale.setScalar(Math.max(0.001, k * size * (1 - 0.55 * rise))); });
  };
  g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; });
  g._handDetailed = true; g._greebled = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}

// 🍔 Stacked cheeseburger — bun, patty, cheese, lettuce, sesame seeds.
function buildHamburger() {
  const g = new THREE.Group();
  const bunMat     = new THREE.MeshLambertMaterial({ color: 0xd9a35b }); // toasted bun
  const pattyMat   = new THREE.MeshLambertMaterial({ color: 0x5a3220 }); // beef
  const cheeseMat  = new THREE.MeshBasicMaterial({ color: 0xffc02e });   // cheese
  const lettuceMat = new THREE.MeshLambertMaterial({ color: 0x4caf50 }); // lettuce
  const R = 0.075;
  // Bottom bun
  gpMesh(g, new THREE.CylinderGeometry(R, R * 0.9, 0.030, 16), bunMat, 0, -0.045);
  // Patty
  gpMesh(g, new THREE.CylinderGeometry(R * 1.02, R * 1.02, 0.026, 16), pattyMat, 0, -0.018);
  // Cheese — thin wider square so the corners droop past the patty
  gpMesh(g, new THREE.BoxGeometry(R * 2.0, 0.008, R * 2.0), cheeseMat, 0, -0.002, 0, 0, Math.PI / 4);
  // Lettuce — wider green disc
  gpMesh(g, new THREE.CylinderGeometry(R * 1.12, R * 1.12, 0.012, 16), lettuceMat, 0, 0.008);
  // Top bun (dome)
  const top = new THREE.Mesh(new THREE.SphereGeometry(R, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), bunMat);
  top.position.y = 0.016; top.scale.y = 0.85; g.add(top);
  // Sesame seeds
  const seedMat = new THREE.MeshBasicMaterial({ color: 0xfff2cc });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), seedMat);
    seed.position.set(Math.cos(a) * R * 0.45, 0.045, Math.sin(a) * R * 0.45);
    seed.scale.set(1, 0.5, 1.6); g.add(seed);
  }
  g.scale.set(0.85, 0.85, 0.85); g._greebled = true;                       // (food, not a gun: no plates on the bun)
  g.position.set(0.10, -0.12, -0.20); return g;
}
// 💚 Heal Gun — chunky white pistol with a green emitter + red cross.
function buildHealGun() {
  const g = new THREE.Group();
  const white = new THREE.MeshLambertMaterial({ color: 0xeef2f0 });
  gpMesh(g, new THREE.BoxGeometry(0.05, 0.07, 0.16), white);
  gpMesh(g, new THREE.BoxGeometry(0.045, 0.09, 0.05), white, 0, -0.07, 0.05, 0.25);
  gpMesh(g, new THREE.CylinderGeometry(0.028, 0.034, 0.05, 12), new THREE.MeshBasicMaterial({ color: 0x44ff88 }), 0, 0.005, -0.11, Math.PI / 2);
  const crossMat = new THREE.MeshBasicMaterial({ color: 0xdd2222 });
  gpMesh(g, new THREE.BoxGeometry(0.012, 0.04, 0.005), crossMat, 0, 0.005, 0.081);
  gpMesh(g, new THREE.BoxGeometry(0.04, 0.012, 0.005), crossMat, 0, 0.005, 0.081);
  g.position.set(0.10, -0.12, -0.20);
  return g;
}
function buildTeslaCoil() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.03, 12), new THREE.MeshLambertMaterial({ color: 0x333740 }));
  base.position.y = -0.05; g.add(base);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.10, 8), new THREE.MeshLambertMaterial({ color: 0x777777 }));
  post.position.y = 0.0; g.add(post);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 14), new THREE.MeshLambertMaterial({ color: 0xb87333 }));
  coil.rotation.x = Math.PI / 2; coil.position.y = 0.02; g.add(coil);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), new THREE.MeshBasicMaterial({ color: 0x66ccff }));
  orb.position.y = 0.06; g.add(orb);
  g.scale.set(0.8, 0.8, 0.8);
  g.position.set(0.10, -0.12, -0.18);
  return g;
}

function buildConfettiCannon() {
  const g = new THREE.Group();
  const festMat  = new THREE.MeshLambertMaterial({ color: 0xff44aa });
  const darkMat  = new THREE.MeshLambertMaterial({ color: 0x222222 });
  const goldMat  = new THREE.MeshBasicMaterial({ color: 0xffdd00 });
  // Wide short tube body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.040, 0.12, 10), festMat);
  body.rotation.x = Math.PI / 2; g.add(body);
  // Flared tip
  const flare = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.045, 0.022, 10), festMat);
  flare.rotation.x = Math.PI / 2; flare.position.set(0, 0, -0.072); g.add(flare);
  // Gold stripe rings
  [-0.020, 0.020].forEach(z => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.006, 4, 10), goldMat);
    ring.position.set(0, 0, z); g.add(ring);
  });
  // Handle
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.022), darkMat);
  handle.rotation.x = 0.20; handle.position.set(0, -0.058, 0.040); g.add(handle);
  g.position.set(0.10, -0.12, -0.20); return g;
}
function buildGlitchCube() {
  const g = new THREE.Group();
  // BoxGeometry with random colored face materials (6 colors)
  const colors = [0xff0044, 0x00ff88, 0x4444ff, 0xffff00, 0xff8800, 0x00ffff];
  const mats = colors.map(c => new THREE.MeshBasicMaterial({ color: c }));
  const cube = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), mats);
  cube.rotation.set(0.3, 0.5, 0.1); g.add(cube);
  // Glitch fragments
  const fragMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const frag = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.025), fragMat);
  frag.rotation.set(0.8, 1.2, 0.4); frag.position.set(0.040, 0.030, 0.020); g.add(frag);
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildVampireSyringe() {
  const g = new THREE.Group();
  const redMat   = new THREE.MeshLambertMaterial({ color: 0xcc0011 });
  const darkMat  = new THREE.MeshLambertMaterial({ color: 0x330000 });
  const needleMat= new THREE.MeshLambertMaterial({ color: 0xaaaaaa });
  // Syringe barrel — red tinted
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.16, 8), new THREE.MeshLambertMaterial({ color: 0x991122, transparent: true, opacity: 0.85 }));
  barrel.rotation.x = Math.PI / 2; g.add(barrel);
  // Blood fill
  const blood = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 8), new THREE.MeshBasicMaterial({ color: 0xcc0000 }));
  blood.rotation.x = Math.PI / 2; blood.position.set(0, 0, 0.012); g.add(blood);
  // Dark plunger
  const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.016, 8), darkMat);
  plunger.rotation.x = Math.PI / 2; plunger.position.set(0, 0, 0.086); g.add(plunger);
  // Plunger rod
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.040, 6), darkMat);
  rod.rotation.x = Math.PI / 2; rod.position.set(0, 0, 0.108); g.add(rod);
  // Sharper needle tip
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0, 0.004, 0.030, 6), needleMat);
  needle.rotation.x = Math.PI / 2; needle.position.set(0, 0, -0.095); g.add(needle);
  // Red band rings
  [-0.020, 0.020].forEach(z => {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 8), redMat);
    band.rotation.x = Math.PI / 2; band.position.set(0, 0, z); g.add(band);
  });
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildTripwire() {
  const g = new THREE.Group();
  const baseMat = new THREE.MeshLambertMaterial({ color: 0x222222 });
  const wireMat = new THREE.MeshLambertMaterial({ color: 0xff3344 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.04), baseMat); g.add(box);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.20, 4), wireMat);
  wire.rotation.z = Math.PI/2; wire.position.set(0.08, 0, 0); g.add(wire);
  g.position.set(0.10, -0.12, -0.18); return g;
}
function buildHologram() {
  const g = new THREE.Group();
  const orbMat = new THREE.MeshLambertMaterial({ color: 0x44ccff, transparent: true, opacity: 0.7 });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), orbMat); g.add(orb);
  g.position.set(0.10, -0.12, -0.18); return g;
}
function buildMagnetMine() {
  const g = new THREE.Group();
  const redMat = new THREE.MeshLambertMaterial({ color: 0xff4444 });
  const grayMat = new THREE.MeshLambertMaterial({ color: 0x999999 });
  const horseshoe = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI), redMat);
  g.add(horseshoe);
  const tip1 = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.025, 0.025), grayMat);
  tip1.position.set(-0.04, -0.025, 0); g.add(tip1);
  const tip2 = tip1.clone(); tip2.position.set(0.04, -0.025, 0); g.add(tip2);
  g.position.set(0.10, -0.12, -0.18); return g;
}
function buildHeldFieldUtility(kind){
  const g=new THREE.Group(),tool=buildFieldUtilityWorld(kind);
  tool.scale.setScalar(.085);tool.rotation.x=Math.PI/2;g.add(tool);
  g.position.set(.10,-.12,-.18);return g;
}
function buildBouncePad(){return buildHeldFieldUtility('bounce_pad');}
function buildBearTrap(){return buildHeldFieldUtility('bear_trap');}
function buildHunterDrone() {
  const g = new THREE.Group();
  const matMetal = new THREE.MeshLambertMaterial({ color: 0x444466 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.07), matMetal); g.add(body);
  const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.005, 8), new THREE.MeshLambertMaterial({ color: 0xaaaaaa }));
  rotor.position.y = 0.03; g.add(rotor);
  g.position.set(0.10, -0.12, -0.18); return g;
}
function buildEMPGrenade() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0x224466 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat); g.add(body);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.005, 4, 14), new THREE.MeshLambertMaterial({ color: 0x66ccff }));
  band.rotation.x = Math.PI/2; g.add(band);
  g.position.set(0.10, -0.12, -0.18); return g;
}
function buildStickyCharge() {
  const g = new THREE.Group();
  const red = new THREE.MeshLambertMaterial({ color: 0xcc2222 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x222222 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.07), red); g.add(body);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), dark);
  dot.position.set(0, 0.027, 0); g.add(dot);
  g.position.set(0.10, -0.12, -0.18); return g;
}
function buildOrbitalStrike() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0xeeeeff });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.10), mat); g.add(box);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.08, 4), new THREE.MeshLambertMaterial({ color: 0xff2200 }));
  antenna.position.y = 0.06; g.add(antenna);
  g.position.set(0.10, -0.12, -0.18); return g;
}
function buildGuardianDrone() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0xddcc66 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat); g.add(body);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 4, 14), new THREE.MeshLambertMaterial({ color: 0x222222 }));
  ring.rotation.x = Math.PI/2; g.add(ring);
  g.position.set(0.10, -0.12, -0.18); return g;
}
function buildNanoShield() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0x66ddaa, transparent: true, opacity: 0.6 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8, 0, Math.PI*2, 0, Math.PI/2), mat);
  g.add(dome);
  g.position.set(0.10, -0.12, -0.18); return g;
}
function buildAirGrenade() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0xaaccff });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat); g.add(body);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.006, 4, 12), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  stripe.rotation.x = Math.PI/2; g.add(stripe);
  g.position.set(0.10, -0.12, -0.18); return g;
}

// ═══ THE FIRST SHAPES of some guns: CLASSIC_GUNS in game.js, the bosses' weapons and several skins are made from them ═══

// 🔗 Belt-fed guns: a chain of cartridges out of the tray, and a hinged cover over it. The cover is the 'main' part and the belt the 'ammo' part, so a reload
// lifts the cover, feeds a new belt in round by round and shuts it, and the belt gets shorter as the magazine empties.
function addBeltAndCover(g, o) {
  const steel = GUN_MATS.steel(), inner = GUN_MATS.inner(), bright = GUN_MATS.bright();
  const brass  = gpPaint(0xcaa24a, 120, 0xfff0b0);
  const copper = gpPaint(0xb4642e, 90, 0xe0a070);
  const sd = o.side || 1;
  gpBox(g, inner, o.coverW - 0.006, 0.004, o.coverLen - 0.010, 0, o.topY + 0.002, o.trayZ);   // the open feed tray
  gpBox(g, steel, 0.016, 0.006, 0.030, sd * (o.coverW / 2 + 0.002), o.topY + 0.004, o.beltZ);  // feed lip the belt rides out over
  gpPart(g, 'main', () => {                                                                  // top cover, hinged at its rear edge
    gpBox(g, steel, o.coverW, 0.012, o.coverLen, 0, o.topY + 0.008, o.trayZ);
    gpBox(g, bright, 0.012, 0.004, 0.016, 0, o.topY + 0.0155, o.trayZ - o.coverLen * 0.25);  // latch
  }, { x: 0, y: o.topY + 0.004, z: o.trayZ + o.coverLen / 2 });
  const N = o.rounds || 13, bx = sd * (o.coverW / 2 + 0.018);
  for (let i = 0; i < N; i++) {
    const s = i / (N - 1);
    const y = o.topY + 0.010 - o.drop * s;
    const z = o.beltZ + 0.014 * Math.sin(s * 2.4);                                            // the belt sways a little to the rear
    gpPart(g, 'ammo', () => {
      gpCyl(g, brass, 0.0042, 0.0046, 0.022, 8, bx, y, z, 0, Math.PI / 2);                    // casing
      gpCyl(g, copper, 0.0042, 0.0012, 0.010, 8, bx + sd * 0.0165, y, z, 0, Math.PI / 2 * sd); // bullet, nose out
      gpCyl(g, steel, 0.0051, 0.0051, 0.004, 8, bx, y, z, 0, Math.PI / 2);                    // belt link band
    });
  }
}

// ═══ 🎖️ REALISTIC MILITARY RIFLES ═══════════════════════════════════════════
// Finishes by role, open muzzles and optics, stamped markings, and a handle or bolt that travels when the rifle fires or is looked at.
function _milMats() {
  return {
    fde:    gpFinish(0xb39a6b, .62, .04, 'polymer'),     // flat dark earth
    black:  gpFinish(0x1d2024, .60, .05, 'polymer'),
    od:     gpFinish(0x4b5539, .62, .04, 'polymer'),     // olive drab
    plum:   gpFinish(0x6a2f2c, .50, .05, 'polymer'),     // the AK-74's plum magazine
    wood:   gpFinish(0x6b4a2c, .55, .05, 'wood'),
    park:   gpFinish(0x2c3034, .52, .62, 'steel'),       // parkerized
    steel:  gpFinish(0x3f454a, .42, .72, 'steel'),
    bright: gpFinish(0x9aa4aa, .20, .95, 'steel'),
    dark:   gpFinish(0x0b1013, .60, .40, 'shadow'),
  };
}
function _milPlaque(g, line1, line2, w, h, x, y, z) {                 // the maker's stamp, on both sides of the receiver
  const map = gpPicture(512, Math.max(32, Math.round(512 * h / w)), (k, c) => {
    k.fillStyle = '#23282c'; k.fillRect(0, 0, c.width, c.height);
    k.fillStyle = '#b7c2c4'; k.font = 'bold ' + Math.round(c.height * 0.40) + 'px monospace'; k.fillText(line1, 16, c.height * 0.50, c.width - 32);
    k.font = Math.round(c.height * 0.22) + 'px monospace'; k.fillStyle = '#7f9092'; k.fillText(line2, 16, c.height * 0.84, c.width - 32);
  });
  const mat = new THREE.MeshStandardMaterial({ map, metalness: .6, roughness: .45 });
  mat.userData.metalDone = true; mat.userData.weaponMaterial = 'steel';
  for (const s of [-1, 1]) gpMesh(g, new THREE.PlaneGeometry(w, h), mat, s * x, y, z, 0, s * Math.PI / 2);
}
function _milRecoil(g, part, travel) {                                // `part` travels back by `travel` on every shot, and while the rifle is being inspected
  const rest = part.position.z; let kick = 0;
  g._tick = (dt, now, assembling) => {
    if (assembling) { kick = 0; part.position.z = rest; return; }
    kick = g._flash && g._flash.visible ? 1 : kick * Math.exp(-dt * 22);
    part.position.z = rest + (g._inspectMode ? Math.pow(Math.max(0, Math.sin(now * 5)), 3) : kick) * travel;
  };
  g._calm = () => { kick = 0; part.position.z = rest; };
}
function _milFinish(g, muzzleY, muzzleZ, kick) { return gpDone(g, { muzzle: [muzzleY, muzzleZ], kick }); }
function _milTrigger(g, M, y, z) {                                   // trigger guard and trigger
  gpRing(g, M.steel, 0.021, 0.0038, [6, 12, Math.PI * 1.1], 0, y, z, 0, Math.PI / 2, -0.45);
  gpBox(g, M.bright, 0.005, 0.017, 0.006, 0, y + 0.010, z, 0.22);
}
function buildSRX(stockDetail = false) {
  // 🔫 The first SR-X, after the SVD: stock and grip are one wooden plate, a bipod, a scope on top. Its skins are drawn on it.
  const { g, steel, blued, bright, wood, inner, poly } = gunKit();
  const gold = gpPaint(0xd6a53c, 150, 0xffe9b0);
  const glass = gpPaint(0x6ad4e6, 200, 0xffffff, { emissive: 0x1a4a52, emissiveIntensity: 0.5 });

  // ── Receiver ──────────────────────────────────────────────────────────
  gpBox(g, steel, 0.038, 0.058, 0.230, 0, 0.010, 0.010).name = 'receiver';
  gpBox(g, inner, 0.039, 0.006, 0.210, 0, 0.038, 0.010);                // top flat (rail seam)
  gpBox(g, inner, 0.004, 0.020, 0.060, 0.020, 0.016, -0.030);           // ejection port
  gpPart(g,'main',()=>gpBox(g,bright,.012,.010,.026,.024,.028,-.006));
  g._parts.main.userData.chargingHandle=true;
  gpPart(g,'magazine',()=>{
    gpBox(g,blued,.028,.070,.052,0,-.049,-.045);
    gpBox(g,inner,.031,.007,.056,0,-.085,-.045);
  },{x:0,y:-.018,z:-.045});
  g._anchorOverride={mag:{x:0,y:-.049,z:-.045},breech:{x:.024,y:.028,z:-.006}};

  // ── Barrel: smooth, one gold band, plain tip rings (no fluting barcode) ──
  gpCyl(g, blued, 0.0068, 0.0068, 0.360, 20, 0, 0.016, -0.290);         // barrel
  gpCyl(g, gold,  0.0080, 0.0080, 0.014, 16, 0, 0.016, -0.360);         // gold band
  if (stockDetail) {
    gpOpenMuzzle(g,.0092,.0045,.041,0,.016,-.473,steel,inner,true);
    gpRing(g, gold, .009, .0008, [8, 32], 0, .016, -.4935);
  } else {
    gpCyl(g, steel, 0.0092, 0.0092, 0.040, 16, 0, 0.016, -0.470);
    gpCyl(g, gold,  0.0096, 0.0096, 0.005, 16, 0, 0.016, -0.492);
  }

  // ── Handguard, forward of the receiver ───────────────────────────────
  gpPlate(g, wood, [[-0.110,0.030],[-0.088,0.044],[-0.234,0.044],[-0.254,0.028],[-0.234,0.014],[-0.108,0.014]], 0.044, 0);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.046, 0.006, 0.008, 0, 0.036, -0.135 - i * 0.036);

  // ── Bipod: a yoke on the handguard, two legs in a clear V, feet visible ──
  gpBox(g, steel, 0.032, stockDetail?.028:.016, 0.024, 0, stockDetail?.002:-.002, -0.300);
  [-1, 1].forEach(sd => gpBox(g, steel, 0.005, 0.090, 0.005, sd * 0.020, -0.052, -0.300, 0, 0, sd * 0.34));
  [-1, 1].forEach(sd => gpBox(g, inner, 0.012, 0.006, 0.016, sd * 0.036, -0.094, -0.300));

  // ── Stock: ONE continuous wood plate, thumbhole cut into it, the "grip"
  //    is the wrist of this same piece -- not a separate floating part. ──
  // One simple loop, traced around the perimeter: wrist -> comb -> stock top ->
  // butt -> stock belly -> throat -> down into the grip -> round its bottom ->
  // up its back -> receiver underside -> close. No separate second piece.
  gpPlate(g, wood, [
    [0.126,0.012],[0.150,0.034],[0.290,0.038],[0.320,0.012],
    [0.316,-0.046],[0.230,-0.052],[0.170,-0.052],[0.150,-0.020],[0.118,-0.024],
    [0.078,-0.058],[0.058,-0.106],[0.034,-0.118],[0.016,-0.084],[0.010,-0.030],
  ], 0.040, 0);
  gpBox(g, inner, 0.041, 0.026, 0.042, 0, -0.012, 0.232);                // thumbhole void
  gpBox(g, wood, 0.042, 0.020, 0.090, 0, 0.028, 0.242);                  // cheek riser
  gpBox(g, poly, 0.044, 0.046, 0.010, 0, -0.012, 0.326, 0.10);           // butt pad
  // Gold accent dashes on the stock, the family's signature diagonal marks.
  for (let i = 0; i < 4; i++) gpBox(g, gold, 0.041, 0.005, 0.018, 0, 0.006 - i * 0.020, 0.150 + i * 0.028, 0, 0, 0.5);

  // Trigger guard sits right under the wrist this stock already has.
  gpTrigger(g, steel, bright, -0.082, 0.018, { r: 0.017, wire: 0.0032, h: 0.014, up: 0.008 });

  // Centred optic, clamped directly to the receiver rail.
  gpBox(g, steel, 0.020, 0.010, 0.180, 0, 0.044, -0.020);                // rail
  const optic = gpOptic(g,0,.076,-.030,.166,.015,.049,stockDetail);
  if (stockDetail) {
    // Ocular grip rings leave the lens and the sight axis open.
    for(const z of [.062,.067,.072]) {
      gpRing(optic, inner, .019, .0011, [8, 32], 0, 0, z);
    }
  }

  return gpDone(g, { muzzle: [0.016, -0.500], kick: 0.010 });
}
function buildP90() {
  // 🔫 P90: bullpup, one-piece polymer shell, horizontal top magazine, integral
  // optic, thumbhole foregrip and downward ejection.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), inner = GUN_MATS.inner();
  const mag = new THREE.MeshPhongMaterial({ color: 0x4a5058, shininess: 90, specular: 0xc0c8d0,
                                            transparent: true, opacity: 0.82 });
  // The shell, in profile: sloped nose, humped optic deck, dropped trigger belly.
  gpPlate(g, poly, [
    [-0.190,0.006],[-0.176,0.026],[-0.120,0.030],[-0.096,0.044],[0.044,0.044],
    [0.072,0.030],[0.130,0.028],[0.140,-0.012],[0.116,-0.030],[0.040,-0.032],
    [0.020,-0.056],[-0.014,-0.058],[-0.030,-0.032],[-0.086,-0.030],[-0.104,-0.048],
    [-0.146,-0.048],[-0.160,-0.020],[-0.186,-0.012],
  ], 0.048, 0);
  // Thumbhole in the foregrip — the shape everyone recognises.
  gpBox(g, inner, 0.050, 0.024, 0.030, 0, -0.010, -0.116);
  gpBox(g, inner, 0.050, 0.006, 0.070, 0, 0.006, -0.140);              // top handguard slot
  // Horizontal magazine lying along the top deck, rounds visible through it.
  gpPart(g, 'magazine', () => {
    gpBox(g, mag, 0.040, 0.020, 0.170, 0, 0.056, -0.010);
    for (let i = 0; i < 7; i++) gpCyl(g, bright, 0.0055, 0.0055, 0.034, 8, 0, 0.056, -0.078 + i * 0.023, 0, Math.PI/2);
    gpBox(g, poly, 0.042, 0.008, 0.024, 0, 0.056, 0.082);
  }, {x:0,y:.056,z:-.01});
  g._parts.magazine.userData.topMagazine = true;
  // A real open optic, not a solid housing blocking the aiming axis.
  gpReflexSight(g, 0, .094, .052, .066);
  g._hasDefaultAimer = true;
  // Barrel, sling loop, ejection port, controls.
  gpCyl(g, blued, 0.0068, 0.0068, 0.070, 14, 0, 0.006, -0.216);
  gpCyl(g, steel, 0.0098, 0.0098, 0.016, 14, 0, 0.006, -0.244);        // muzzle nut
  gpBox(g, inner, 0.050, 0.014, 0.030, 0, -0.034, -0.006);             // downward ejection port
  // Seated on the shell rather than floating beside it: the shell plate is
  // 0.048 wide centred on -0.024, so it ends at x=0.024 and a switch centred
  // at 0.026 only grazed it.
  gpBox(g, bright, 0.014, 0.011, 0.016, 0.019, -0.006, 0.040);         // selector
  gpBox(g, bright, 0.005, 0.016, 0.006, 0, -0.030, -0.030, 0.15);      // trigger
  gpMesh(g, new THREE.TorusGeometry(0.020, 0.0034, 6, 12, Math.PI * 1.0), poly, 0, -0.038, -0.028, 0, Math.PI/2, -0.5);
  gpBox(g, poly, 0.046, 0.040, 0.012, 0, 0.008, 0.140, 0.08);          // shoulder pad
  // One painted stripe down each flank. The shell is a single plate 0.048 wide,
  // which leaves the biggest unbroken face on any primary in the game and reads
  // as an unfinished blockout next to guns with rails and vents. A stripe is
  // also what a real polymer shell gets, being the one part of a gun you can
  // paint without touching anything that moves. It sinks 1 mm into the shell
  // (x 0.023..0.026 against a face at 0.024) so it is bonded, not floating.
  const stripe = new THREE.MeshPhongMaterial({ color: 0x6f7a86, shininess: 40, specular: 0x30363c });
  [-0.0245, 0.0245].forEach(x => gpBox(g, stripe, 0.003, 0.008, 0.180, x, 0.018, -0.050));
  return gpDone(g, { muzzle: [0.006, -0.258], kick: 0.006 });
}

function buildRevolver(finalNotice = false) {
  // 🔫 Magnum-pattern wheelgun: fluted six-shot cylinder, vent-ribbed barrel over
  // a full-length ejector shroud, spurred hammer, walnut grips.
  const g = new THREE.Group();
  const blued = finalNotice ? gpFinish(0x24272b,.31,.8,'steel') : GUN_MATS.blued();
  const bright = finalNotice ? gpFinish(0xc19a56,.32,.77,'steel') : GUN_MATS.bright();
  const wood = finalNotice ? gpFinish(0x332322,.65,.1,'grip') : GUN_MATS.wood(), inner = GUN_MATS.inner();
  gpBox(g, blued, 0.022, 0.044, 0.076, 0, 0.014, 0.020);               // frame
  gpBox(g, inner, 0.023, 0.014, 0.040, 0, 0.030, 0.030);               // topstrap channel
  // The cylinder turns one chamber every shot.
  gpPart(g, 'main', () => {
    // Cylinder: six chambers and the flutes between them.
    gpCyl(g, blued, 0.019, 0.019, 0.042, finalNotice ? 28 : 6, 0, 0.012, -0.008);
    if(finalNotice)for(const z of [-.027,.011])gpCyl(g,bright,.0195,.0195,.002,28,0,.012,z);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      gpCyl(g, inner, 0.0042, 0.0042, 0.044, 8, Math.cos(a) * 0.0125, 0.012 + Math.sin(a) * 0.0125, -0.008);
      gpBox(g, inner, 0.004, 0.004, 0.030, Math.cos(a) * 0.019, 0.012 + Math.sin(a) * 0.019, -0.008, 0, 0, -a);
    }
    gpBox(g, bright, 0.006, 0.010, 0.024, -0.014, 0.012, 0.020);         // cylinder latch
    gpCyl(g, bright, 0.0035, 0.0035, 0.050, 8, 0, 0.012, -0.010);        // centre pin
  }, { x: 0, y: 0.012, z: -0.010 });
  // Barrel: vent rib on top, ejector rod shroud beneath.
  gpCyl(g, blued, 0.0082, 0.0082, 0.130, 16, 0, 0.012, -0.098);
  gpBox(g, blued, 0.016, 0.010, 0.130, 0, 0.026, -0.098);              // vent rib
  for (let i = 0; i < 5; i++) gpBox(g, inner, 0.017, 0.004, 0.008, 0, 0.030, -0.060 - i * 0.020);
  gpBox(g, blued, 0.016, 0.014, 0.110, 0, -0.002, -0.088);             // ejector shroud
  gpCyl(g, bright, 0.0040, 0.0040, 0.100, 10, 0, -0.002, -0.086);      // ejector rod
  gpCyl(g, inner, 0.0050, 0.0050, 0.010, 12, 0, 0.012, -0.160);        // bore
  // Grip frame + walnut panels.
  gpPlate(g, blued, [[0.052,0.004],[0.074,-0.020],[0.080,-0.086],[0.052,-0.098],[0.034,-0.040],[0.032,-0.004]], 0.022, 0);
  [-0.014, 0.014].forEach(x => gpBox(g, wood, 0.006, 0.058, 0.030, x, -0.048, 0.058, 0.28));
  if(finalNotice)for(const side of [-1,1]){
    gpBox(g,bright,.002,.020,.015,side*.018,-.047,.058,.28);
    for(let i=0;i<3;i++)gpBox(g,inner,.002,.0014,.008,side*.0195,-.052+i*.004,.058);
    gpBox(g,bright,.002,.002,.085,side*.0085,.023,-.103);
  }
  gpBox(g, inner, 0.030, 0.008, 0.026, 0, -0.082, 0.062, 0.28);        // grip cap
  // Fire control + sights.
  gpMesh(g, new THREE.TorusGeometry(0.016, 0.0032, 6, 12, Math.PI * 1.05), blued, 0, -0.010, 0.026, 0, Math.PI/2, -0.35);
  gpBox(g, bright, 0.004, 0.014, 0.005, 0, -0.004, 0.026, 0.2);        // trigger
  gpBox(g, bright, 0.007, 0.014, 0.012, 0, 0.042, 0.056, -0.45);       // hammer spur
  gpBox(g, inner, 0.004, 0.005, 0.010, 0, 0.048, 0.058, -0.45);        // checkering
  gpBox(g, bright, 0.004, 0.009, 0.004, 0, 0.036, -0.156);             // front blade
  gpBox(g, inner, 0.012, 0.007, 0.008, 0, 0.038, 0.048);               // rear notch
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.012, -0.172); g.add(flash);
  g._flash = flash; g._kickZ = 0.022; g._greebled = true; g._handDetailed = true;
  g._parts.main._chambers = 6;   // indexes one chamber a shot
  g.position.set(0.1, -0.1, -0.22); return g;
}
function buildLeverRifle() {
  // 🔫 Lever gun: walnut stock and forend, tube magazine under an octagonal
  // barrel, finger-loop lever, loading gate, buckhorn rear sight, saddle ring.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const wood = GUN_MATS.wood(), inner = GUN_MATS.inner(), poly = GUN_MATS.polymer();
  gpBox(g, blued, 0.030, 0.052, 0.150, 0, 0.010, 0.040);               // receiver
  gpBox(g, inner, 0.031, 0.008, 0.130, 0, 0.036, 0.040);               // top flat
  gpBox(g, inner, 0.004, 0.020, 0.040, 0.016, 0.012, 0.020);           // loading gate
  gpCyl(g, bright, 0.0045, 0.0045, 0.006, 8, -0.016, 0.020, 0.060, 0, Math.PI/2); // saddle ring stud
  // Octagonal barrel over the tube magazine.
  gpCyl(g, blued, 0.0105, 0.0105, 0.320, 8, 0, 0.014, -0.196);
  gpCyl(g, blued, 0.0072, 0.0072, 0.270, 12, 0, -0.008, -0.170);       // mag tube
  gpCyl(g, steel, 0.0085, 0.0085, 0.014, 12, 0, -0.008, -0.300);       // tube cap
  gpBox(g, steel, 0.016, 0.012, 0.016, 0, 0.002, -0.086);              // barrel band
  gpCyl(g, inner, 0.0060, 0.0060, 0.012, 10, 0, 0.014, -0.350);        // bore
  // Forend and butt stock.
  gpPlate(g, wood, [[-0.040,0.004],[-0.020,0.024],[-0.130,0.024],[-0.148,0.002],[-0.128,-0.022],[-0.038,-0.022]], 0.038, 0);
  gpPlate(g, wood, [
    [0.114,-0.024],[0.140,0.014],[0.268,0.018],[0.298,-0.008],[0.292,-0.062],
    [0.176,-0.070],[0.140,-0.050],
  ], 0.038, 0);
  gpBox(g, poly, 0.040, 0.056, 0.010, 0, -0.020, 0.304, 0.12);         // crescent butt plate
  gpBox(g, inner, 0.039, 0.004, 0.060, 0, 0.014, 0.234);               // comb seam
  // The finger-loop lever, swept under the wrist.
  gpBox(g, blued, 0.012, 0.014, 0.052, 0, -0.022, 0.062, 0.30);
  gpBox(g, blued, 0.012, 0.044, 0.012, 0, -0.052, 0.088, 0.20);
  gpMesh(g, new THREE.TorusGeometry(0.020, 0.0042, 6, 14), blued, 0, -0.070, 0.106, 0, Math.PI/2, -0.25);
  // Hammer, trigger, sights.
  gpBox(g, bright, 0.008, 0.016, 0.012, 0, 0.042, 0.104, -0.5);        // hammer spur
  gpBox(g, inner, 0.004, 0.006, 0.010, 0, 0.048, 0.108, -0.5);
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.022, 0.058, 0.2);        // trigger
  gpBox(g, blued, 0.020, 0.010, 0.024, 0, 0.040, 0.086);               // buckhorn base
  [-1, 1].forEach(sd => gpBox(g, blued, 0.004, 0.016, 0.008, sd * 0.007, 0.052, 0.086, 0, 0, sd * 0.25));
  gpBox(g, bright, 0.003, 0.010, 0.004, 0, 0.030, -0.336);             // front blade
  return gpDone(g, { muzzle: [0.014, -0.364], kick: 0.018 });
}

function buildGrenadeLauncher(industrial = false) {
  // 💣 Six-shot revolving launcher, M32 style — which is exactly what six
  // rounds of ammunition should look like. Fat spring-wound drum with the
  // grenade noses visible in every chamber, ladder optic, folding stock.
  const g = new THREE.Group();
  const steel = industrial ? gpFinish(0xb98539,.29,.79,'steel') : GUN_MATS.steel();
  const blued = industrial ? gpFinish(0x9a5e2f,.34,.75,'steel') : GUN_MATS.blued();
  const bright = industrial ? gpFinish(0xf4c575,.24,.82,'steel') : GUN_MATS.bright();
  const poly = industrial ? gpFinish(0x302925,.49,.48,'steel') : GUN_MATS.polymer();
  const grip = industrial ? GUN_MATS.wood() : GUN_MATS.grip(), inner = GUN_MATS.inner();
  gpBox(g, poly, 0.048, 0.056, 0.140, 0, 0.010, 0.086);             // receiver
  gpBox(g, inner, 0.049, 0.006, 0.120, 0, 0.036, 0.086);
  // The drum: six chambers, each loaded, with a wound spring cover on the face.
  // The drum opens upward to be loaded, and indexes one chamber per shot.
  gpPart(g, 'main', () => {
    gpCyl(g, steel, 0.060, 0.060, 0.130, 20, 0, 0.010, -0.020);
    gpCyl(g, inner, 0.062, 0.062, 0.008, 20, 0, 0.010, -0.060);
    gpCyl(g, inner, 0.062, 0.062, 0.008, 20, 0, 0.010, 0.020);
    const gren = new THREE.MeshPhongMaterial({ color: 0x6d6a3a, shininess: 54, specular: 0x9d9a68 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const cx = Math.cos(a) * 0.036, cy = 0.010 + Math.sin(a) * 0.036;
      gpCyl(g, inner, 0.0195, 0.0195, 0.134, 12, cx, cy, -0.020);
      gpPart(g, 'ammo', () => {                                       // revealed as it is loaded
        gpCyl(g, gren, 0.0165, 0.0165, 0.030, 12, cx, cy, -0.076);    // grenade nose
        gpCyl(g, bright, 0.0170, 0.0170, 0.006, 12, cx, cy, -0.090);
      });
    }
    gpCyl(g, bright, 0.0090, 0.0090, 0.140, 12, 0, 0.010, -0.020);    // axis pin
    gpCyl(g, blued, 0.030, 0.030, 0.020, 14, 0, 0.010, -0.098);       // spring cover
    for (let i = 0; i < 3; i++) gpBox(g, inner, 0.050, 0.006, 0.008, 0, 0.010, -0.096, 0, 0, i * 1.05);
  }, { x: 0, y: 0.010, z: -0.020 });
  // Short barrel out of the front, plus the frame that carries the drum.
  gpCyl(g, blued, 0.0230, 0.0230, 0.090, 14, 0, 0.010, -0.146);
  gpCyl(g, inner, 0.0180, 0.0180, 0.012, 12, 0, 0.010, -0.186);
  gpBox(g, poly, 0.026, 0.024, 0.230, 0, 0.052, -0.010);            // top strap over the drum
  gpBox(g, poly, 0.026, 0.020, 0.190, 0, -0.038, -0.010);           // bottom strap
  // Ladder optic on the strap.
  gpBox(g, blued, 0.022, 0.008, 0.150, 0, 0.068, -0.010);
  for (let i = 0; i < 7; i++) gpBox(g, inner, 0.024, 0.005, 0.006, 0, 0.072, -0.070 + i * 0.022);
  gpBox(g, steel, 0.020, 0.026, 0.016, 0, 0.084, 0.044);
  gpCyl(g, inner, 0.0040, 0.0040, 0.010, 10, 0, 0.088, 0.044);
  gpBox(g, steel, 0.016, 0.022, 0.012, 0, 0.082, -0.078);
  // Grips, trigger, folding stock.
  gpPlate(g, grip, [[0.104,-0.024],[0.132,-0.038],[0.136,-0.114],[0.106,-0.128],[0.084,-0.064],[0.082,-0.030]], 0.036, 0);
  gpMesh(g, new THREE.TorusGeometry(0.022, 0.0038, 6, 12, Math.PI * 1.05), poly, 0, -0.036, 0.072, 0, Math.PI/2, -0.4);
  gpBox(g, bright, 0.006, 0.016, 0.006, 0, -0.026, 0.072, 0.2);
  gpBox(g, poly, 0.026, 0.052, 0.028, 0, -0.070, -0.088, -0.22);    // vertical foregrip
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.027, 0.005, 0.026, 0, -0.056 - i * 0.016, -0.084 - i * 0.004, -0.22);
  [-0.014, 0.014].forEach(x => gpBox(g, steel, 0.006, 0.006, 0.090, x, 0.010, 0.190));
  gpBox(g, poly, 0.040, 0.046, 0.012, 0, 0.010, 0.240, 0.08);
  if(industrial)addIndustrialLauncherHardware(g,steel,bright,blued,inner);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.010, -0.200); g.add(flash);
  g._parts.main._chambers = 6;   // indexes 60 degrees a shot
  g._anchorPart = { mag: 'main' };  // grenades fly to the drum, wherever it has swung
  g._flash = flash; g._kickZ = 0.030; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function addIndustrialLauncherHardware(g,brass,bright,copper,iron) {
  const gears=[],vents=[];
  for(const side of [-1,1]){
    gpBox(g,iron,.008,.045,.101,side*.025,.014,.081);
    for(const [z,r,rate] of [[.054,.020,2.7],[.090,.016,-3.5],[.119,.013,4.25]]){
      const cog=new THREE.Group();cog.position.set(side*.032,.016,z);cog.rotation.y=Math.PI/2;g.add(cog);
      const rotor=new THREE.Group();cog.add(rotor);
      gpMesh(rotor, new THREE.TorusGeometry(r*.78,r*.19,7,20), brass);
      for(let i=0,n=Math.round(r*600);i<n;i++){
        const a=i*2*Math.PI/n;
        gpBox(rotor,bright,r*.29,r*.31,.006,Math.cos(a)*r,Math.sin(a)*r,0,0,0,a);
      }
      for(let i=0;i<3;i++)gpBox(rotor,copper,r*1.48,.0036,.005,0,0,0,0,0,i*Math.PI/3);
      const axle=new THREE.Mesh(new THREE.SphereGeometry(.005,8,6),iron);axle.scale.z=.6;axle.position.z=side*.004;cog.add(axle);
      gears.push({rotor,rate});
    }
    gpCyl(g,copper,.006,.006,.139,12,side*.033,.039,.073);
    for(const z of [.016,.129])gpCyl(g,bright,.008,.008,.008,12,side*.033,.039,z);
    gpCyl(g,brass,.012,.012,.016,12,side*.035,.045,.126,0,Math.PI/2);
    gpCyl(g,iron,.008,.008,.0015,12,side*.044,.045,.126,0,Math.PI/2);
    for(let i=0;i<4;i++){
      const puff=new THREE.Sprite(new THREE.SpriteMaterial({map:_getGlowPuffTex(),color:0xe8f4ff,transparent:true,depthWrite:false}));
      puff.userData.eqFx=true;puff.visible=false;g.add(puff);vents.push({side,i,puff});
    }
  }
  let steam=Infinity;
  g._steamShot=()=>{steam=0;};
  g._calm=()=>{steam=Infinity;for(const {puff} of vents)puff.visible=false;};
  g._tick=(dt,now,assembling)=>{
    steam+=dt;
    for(const {rotor,rate} of gears)rotor.rotation.z+=dt*rate*(steam<.35?2.5:1);
    for(const {side,i,puff} of vents){
      const t=(steam-i*.035)/.34;
      puff.visible=!assembling&&t>=0&&t<1;
      if(puff.visible){
        puff.position.set(side*(.046+.064*t),.045+.052*t,.126+.030*t);
        puff.scale.setScalar(.012+.045*t);puff.material.opacity=.54*(1-t);
      }
    }
  };
}

function buildMinigun() {
  // 🔫 Rotary cannon: six barrels in a spun cluster, clamped front and rear,
  // motor housing, delinker, ammo chute and spade grips.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), inner = GUN_MATS.inner();
  gpBox(g, steel, 0.076, 0.072, 0.170, 0, 0.004, 0.040);               // housing
  gpBox(g, inner, 0.077, 0.010, 0.150, 0, 0.038, 0.040);               // top seam
  gpCyl(g, steel, 0.040, 0.040, 0.040, 16, 0, 0.004, -0.058);          // front trunnion
  gpCyl(g, blued, 0.034, 0.034, 0.026, 16, 0, 0.004, -0.036);          // rotor face
  // The spinning cluster. The render loop turns THIS group on z, so the barrels
  // and their clamps must all live inside it.
  const barrelCluster = new THREE.Group();
  barrelCluster.position.set(0, 0.004, -0.190);
  g.add(barrelCluster);
  const bGeo = new THREE.CylinderGeometry(0.0088, 0.0088, 0.300, 10);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bx = Math.cos(a) * 0.024, by = Math.sin(a) * 0.024;
    gpMesh(barrelCluster, bGeo, blued, bx, by, 0, Math.PI / 2).castShadow = true;
    gpMesh(barrelCluster, new THREE.CylinderGeometry(0.0104, 0.0104, 0.020, 10), steel, bx, by, -0.146, Math.PI / 2);
  }
  [-0.090, 0.040, 0.130].forEach(z => {
    gpMesh(barrelCluster, new THREE.CylinderGeometry(0.036, 0.036, 0.014, 12), steel, 0, 0, z, Math.PI / 2);
  });
  g._barrelCluster = barrelCluster;   // spun by the render loop
  g._spinRate = 10;
  // Motor, delinker, ammo chute.
  gpCyl(g, poly, 0.026, 0.026, 0.070, 12, -0.046, 0.010, 0.030, Math.PI/2, Math.PI/2);
  gpBox(g, inner, 0.020, 0.030, 0.040, -0.046, 0.010, 0.070);
  gpBox(g, steel, 0.030, 0.036, 0.046, 0, -0.046, 0.030);              // delinker
  gpBox(g, poly, 0.026, 0.030, 0.090, 0, -0.070, 0.076, 0.25);         // chute
  for (let i = 0; i < 5; i++) gpCyl(g, bright, 0.0055, 0.0055, 0.024, 8, 0, -0.062 - i * 0.006, 0.046 + i * 0.016, 0, Math.PI/2);
  // Spade grips + trigger.
  [-1, 1].forEach(sd => {
    gpBox(g, steel, 0.008, 0.008, 0.070, sd * 0.030, 0.010, 0.150);
    gpBox(g, poly, 0.014, 0.062, 0.018, sd * 0.030, -0.022, 0.180, 0.22);
  });
  gpBox(g, steel, 0.070, 0.010, 0.014, 0, 0.010, 0.184);               // spade bar
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.008, 0.176, 0.2);        // trigger
  gpBox(g, inner, 0.040, 0.020, 0.014, 0, 0.042, 0.120);              // rear sight block
  const flash = gpFlashBall(0xffcc00, 0.026);
  addBeltAndCover(g, { topY: 0.040, trayZ: 0.040, coverW: 0.060, coverLen: 0.085, beltZ: 0.070, drop: 0.140, side: 1 });
  flash.visible = false; return gpDone(g, { muzzle: [0.004, -0.348], kick: 0.006, flash });
}

function buildUziSkin() {
  // 🔫 Machine Pistol -> IMI Uzi. The stamped box receiver with its pressed stiffening ribs, the ridged top cover and the
  // cocking knob riding its slot, a barrel nut and shrouded barrel, the sight guard's two ears, the magazine up through the
  // pistol grip (a long 32-round stick, the shape you know it by), a grip safety at the back, and the wire stock folded
  // underneath where the Uzi keeps it.
  const g = new THREE.Group(), M = _milMats();
  gpBox(g, M.park, 0.044, 0.052, 0.196, 0, 0.010, -0.018);              // the receiver, stamped from sheet
  gpBox(g, M.park, 0.040, 0.012, 0.184, 0, 0.0415, -0.012);             // top cover
  gpBox(g, M.dark, 0.006, 0.0022, 0.150, 0, 0.0478, -0.012);            // its groove
  for (let i = 0; i < 3; i++) gpBox(g, M.dark, 0.0455, 0.0026, 0.120, 0, -0.004 + i * 0.016, -0.040);   // the pressed stiffening ribs, both sides
  gpBox(g, M.dark, 0.0046, 0.020, 0.044, 0.0228, 0.018, -0.034);        // ejection port
  gpBox(g, M.steel, 0.0048, 0.020, 0.008, 0.0230, 0.018, -0.056);       // and the dust cover that closes it
  gpBox(g, M.dark, 0.0458, 0.0030, 0.020, 0, -0.012, 0.070);            // the seam where the grip frame joins
  gpCyl(g, M.steel, 0.0150, 0.0150, 0.020, 18, 0, 0.012, -0.124);       // barrel nut
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; gpBox(g, M.dark, 0.004, 0.006, 0.020, Math.cos(a) * 0.0148, 0.012 + Math.sin(a) * 0.0148, -0.124, 0, 0, a); }
  gpCyl(g, M.park, 0.0105, 0.0105, 0.040, 16, 0, 0.012, -0.154);        // the barrel shroud
  gpCyl(g, M.steel, 0.0062, 0.0062, 0.036, 16, 0, 0.012, -0.192);       // the barrel
  gpOpenMuzzle(g, 0.0092, 0.0050, 0.018, 0, 0.012, -0.214, M.steel, M.dark, false);
  gpBox(g, M.park, 0.018, 0.012, 0.018, 0, 0.0525, -0.112);             // front sight base
  [-1, 1].forEach(s => gpBox(g, M.park, 0.0030, 0.020, 0.010, s * 0.0072, 0.0660, -0.112));   // the guard's two ears
  gpBox(g, M.bright, 0.0026, 0.014, 0.0026, 0, 0.0640, -0.112);         // and the post between them
  gpBox(g, M.steel, 0.020, 0.008, 0.020, 0, 0.0535, 0.052);             // flip rear sight
  gpBox(g, M.dark, 0.0040, 0.006, 0.020, 0, 0.0582, 0.052);
  gpBox(g, M.bright, 0.003, 0.008, 0.003, -0.0072, 0.0585, 0.052);
  gpBox(g, M.bright, 0.003, 0.008, 0.003, 0.0072, 0.0585, 0.052);
  gpContouredPart(g, M.black, [[0.012,-0.012],[0.042,-0.020],[0.048,-0.090],[0.016,-0.100],[-0.012,-0.076],[-0.014,-0.016]], 0.038, 0, 0.005);   // the pistol grip
  for (let i = 0; i < 5; i++) gpBox(g, M.dark, 0.040, 0.0030, 0.0075, 0, -0.034 - i * 0.012, -0.010 + i * 0.0045, -0.12);   // finger grooves down the front strap
  gpBox(g, M.steel, 0.022, 0.044, 0.008, 0, -0.040, 0.050, -0.12);      // grip safety
  gpBox(g, M.park, 0.026, 0.140, 0.036, 0, -0.114, 0.016, -0.10);       // the 32-round stick magazine, through the grip
  for (let i = 0; i < 7; i++) gpBox(g, M.dark, 0.028, 0.0034, 0.0375, 0, -0.062 - i * 0.017, 0.0165 + i * 0.0017, -0.10);   // its ribs
  gpBox(g, M.black, 0.030, 0.010, 0.042, 0, -0.1845, 0.0275, -0.10);    // base plate
  _milTrigger(g, M, -0.034, -0.016);
  gpBox(g, M.bright, 0.0050, 0.007, 0.024, -0.0236, 0.010, 0.040, 0, 0, 0.2);   // selector, on the left
  [-0.017, 0.017].forEach(x => gpBox(g, M.steel, 0.0046, 0.0046, 0.200, x, -0.026, 0.004));   // the wire stock, folded under the receiver
  gpBox(g, M.steel, 0.040, 0.0046, 0.0046, 0, -0.026, 0.104);           // its cross bar at the hinge end
  gpBox(g, M.black, 0.040, 0.030, 0.006, 0, -0.030, -0.098, 0.10);      // and the shoulder plate, folded forward
  gpBox(g, M.steel, 0.036, 0.012, 0.016, 0, -0.018, 0.098);             // the stock hinge
  _milPlaque(g, 'UZI', 'IMI  /  9x19mm PARA', 0.094, 0.024, 0.0229, 0.004, -0.040);
  const handle = new THREE.Group(); handle.position.set(0, 0, 0.046); g.add(handle);          // the cocking knob and its runner, which travel
  gpBox(handle, M.steel, 0.010, 0.0040, 0.044, 0, 0.0475, 0);
  gpCyl(handle, M.bright, 0.0078, 0.0068, 0.012, 14, 0, 0.0555, 0, 0);
  gpCyl(handle, M.dark, 0.0034, 0.0034, 0.0020, 10, 0, 0.0620, 0, 0);
  _milRecoil(g, handle, 0.040);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.0585, 0.052), front: new THREE.Vector3(0, 0.0710, -0.112) };
  return _milFinish(g, 0.012, -0.226, 0.012);
}
// 🚀 RPG-7 — fat tube with a pointed warhead poking out the front.
function buildRPG() {
  // 🚀 RPG-7: launch tube with the mid-body venturi swell, the conical blast
  // cone at the rear, a PG-7 warhead out front on its boom and fin can, twin
  // wooden heat shields, pistol grip and the folding leaf sight.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const grip = GUN_MATS.grip(), wood = GUN_MATS.wood();
  const olive  = new THREE.MeshPhongMaterial({ color: 0x4a5334, shininess: 34, specular: 0x707a52 });
  const warmat = new THREE.MeshPhongMaterial({ color: 0x7a4a2a, shininess: 60, specular: 0x9c7a56 });
  // Tube: three sections, so the profile swells at the venturi instead of being
  // one plain cylinder end to end.
  gpCyl(g, olive, 0.036, 0.036, 0.230, 16, 0, 0.010, -0.170);      // forward tube
  gpCyl(g, olive, 0.048, 0.048, 0.075, 16, 0, 0.010, -0.030);      // venturi swell
  gpCyl(g, olive, 0.033, 0.033, 0.200, 16, 0, 0.010, 0.090);       // rear tube
  gpCyl(g, steel, 0.033, 0.056, 0.075, 16, 0, 0.010, 0.212);       // blast cone
  gpCyl(g, inner, 0.048, 0.048, 0.010, 16, 0, 0.010, 0.246);       // cone mouth
  [-0.062, 0.006, 0.176].forEach(z => gpCyl(g, steel, 0.039, 0.039, 0.012, 16, 0, 0.010, z)); // bands
  // Wooden heat shields, front and rear of the grip.
  gpCyl(g, wood, 0.044, 0.044, 0.110, 14, 0, 0.010, -0.108);
  gpCyl(g, wood, 0.041, 0.041, 0.080, 14, 0, 0.010, 0.106);
  for (let i = 0; i < 4; i++) gpCyl(g, inner, 0.0445, 0.0445, 0.005, 14, 0, 0.010, -0.148 + i * 0.026);
  // PG-7 warhead: boom, fin can, tapered ogive, fuze probe.
  gpCyl(g, steel, 0.020, 0.020, 0.090, 12, 0, 0.010, -0.320);
  gpCyl(g, steel, 0.026, 0.026, 0.034, 12, 0, 0.010, -0.288);      // sustainer/fin can
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    gpBox(g, inner, 0.004, 0.030, 0.030, Math.cos(a) * 0.030, 0.010 + Math.sin(a) * 0.030, -0.288, 0, 0, a);
  }
  gpCyl(g, warmat, 0.021, 0.042, 0.058, 14, 0, 0.010, -0.390);     // ogive shoulder
  gpCyl(g, warmat, 0.042, 0.042, 0.030, 14, 0, 0.010, -0.432);     // warhead body
  gpCyl(g, warmat, 0.042, 0.014, 0.040, 14, 0, 0.010, -0.466);     // nose taper
  gpCyl(g, bright, 0.008, 0.008, 0.024, 10, 0, 0.010, -0.496);     // fuze probe
  // Pistol grip, trigger, forward grip.
  gpPlate(g, grip, [[0.020,-0.026],[0.046,-0.038],[0.052,-0.112],[0.024,-0.126],[0.002,-0.070],[0.000,-0.030]], 0.036, 0);
  gpMesh(g, new THREE.TorusGeometry(0.021, 0.0038, 6, 12, Math.PI * 1.05), steel, 0, -0.048, -0.004, 0, Math.PI/2, -0.4);
  gpBox(g, bright, 0.006, 0.018, 0.006, 0, -0.038, -0.004, 0.2);
  gpBox(g, steel, 0.038, 0.026, 0.048, 0, -0.026, 0.006);          // grip housing
  gpPlate(g, grip, [[-0.126,-0.026],[-0.104,-0.034],[-0.100,-0.088],[-0.124,-0.096],[-0.144,-0.060],[-0.146,-0.030]], 0.032, 0);
  // Folding leaf sight and its bracket, offset to the left like the real one.
  gpBox(g, steel, 0.014, 0.018, 0.040, -0.030, 0.042, -0.150);
  gpBox(g, steel, 0.008, 0.056, 0.010, -0.030, 0.074, -0.164);     // leaf
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.010, 0.004, 0.012, -0.030, 0.060 + i * 0.014, -0.164);
  gpBox(g, steel, 0.010, 0.030, 0.010, -0.030, 0.058, -0.132);     // front post
  return gpDone(g, { muzzle: [0.010, -0.520], kick: 0.030 });
}
function buildKatana() {
  const g = new THREE.Group();
  const bladeMat  = new THREE.MeshLambertMaterial({ color: 0xe8eef4 });
  const edgeMat   = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const wrapMat   = new THREE.MeshLambertMaterial({ color: 0x1a1a1a });
  const guardMat  = new THREE.MeshLambertMaterial({ color: 0x7a6a30 });
  // Long curved blade (approximated with slightly angled box)
  gpMesh(g, new THREE.BoxGeometry(0.010, 0.018, 0.40), bladeMat, 0, 0.002, -0.16);
  // Cutting edge highlight
  gpMesh(g, new THREE.BoxGeometry(0.002, 0.003, 0.38), edgeMat, 0.006, -0.006, -0.16);
  // Round tsuba guard
  gpMesh(g, new THREE.CylinderGeometry(0.042, 0.042, 0.008, 8), guardMat, 0, 0, 0.060, Math.PI / 2);
  // Tsuka grip
  gpMesh(g, new THREE.BoxGeometry(0.018, 0.022, 0.16), wrapMat, 0, 0, 0.150);
  // Ito wrapping diamonds
  for (let i = 0; i < 5; i++) {
    gpMesh(g, new THREE.BoxGeometry(0.020, 0.020, 0.008), guardMat, 0, 0, 0.075 + i * 0.030);
  }
  g.position.set(0.10, -0.12, -0.20); return g;
}
// 🔥 Molotov — green glass bottle, orange fuel, rag wick with a lit flame.
function buildMolotov() {
  const g = new THREE.Group();
  const glass = new THREE.MeshLambertMaterial({ color: 0x3a6a3a, transparent: true, opacity: 0.7 });
  gpMesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.11, 12), glass);
  gpMesh(g, new THREE.CylinderGeometry(0.031, 0.031, 0.07, 12), new THREE.MeshBasicMaterial({ color: 0xff8822 }), 0, -0.015);
  gpMesh(g, new THREE.CylinderGeometry(0.014, 0.024, 0.04, 10), glass, 0, 0.075);
  gpMesh(g, new THREE.BoxGeometry(0.02, 0.04, 0.02), new THREE.MeshLambertMaterial({ color: 0xd8c79a }), 0, 0.105);
  gpMesh(g, new THREE.ConeGeometry(0.018, 0.045, 6), new THREE.MeshBasicMaterial({ color: 0xff7722 }), 0, 0.14);
  g.position.set(0.10, -0.12, -0.18);
  return g;
}

// 🔧 Mini Turret — small sentry base with a swiveling barrel and a lens that
// blinks when it's live. Same model doubles as the held-item icon (small,
// hand-anchored) and the deployed world object (scaled up, see deployMiniTurret).
function buildMiniTurret() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.03, 10), new THREE.MeshLambertMaterial({ color: 0x3a3f47 }));
  base.position.y = -0.05; g.add(base);
  const swivel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.05), new THREE.MeshLambertMaterial({ color: 0x555b63 }));
  swivel.position.y = -0.02; g.add(swivel);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8), new THREE.MeshLambertMaterial({ color: 0x1c1e22 }));
  barrel.rotation.x = Math.PI / 2; barrel.position.set(0, -0.01, -0.045); g.add(barrel);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3322 }));
  lens.position.set(0, 0.005, -0.03); g.add(lens);
  g._lens = lens;
  g.scale.set(0.8, 0.8, 0.8);
  g.position.set(0.10, -0.12, -0.18);
  return g;
}
// ⏫ THE JUMP PAD: a low eight-cornered deck with steel armour on its corners, orange bars on top, blue slots in its sides and two lit chevrons.
// userData.padTick(dt, someoneNear) and userData.padBurst() give it its states: idle, a column of light rising when somebody comes close, and the
// launch. (The light is made on first use, so the pad in your hand is only the pad.)
function buildJumpPadWorld(g) {
  const flat = (color, rough, metal, own = 0.06) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: color, emissiveIntensity: own, flatShading: true });
  const base = flat(0x2c2b35, 0.52, 0.45), deck = flat(0x413f4b, 0.48, 0.50), black = flat(0x1b1a21, 0.62, 0.30), armour = flat(0xbab8c1, 0.40, 0.45, 0.08), line = flat(0x55525e, 0.45, 0.55);
  const orange = flat(0xff8a1c, 0.38, 0.15, 0.55), blue = new THREE.MeshBasicMaterial({ color: 0x39bdff }), pale = new THREE.MeshBasicMaterial({ color: 0xbfeaff });
  const add = m => { m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const box = (mat, w, h, d, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry; return add(m); };
  const prism = (mat, pts, y0, y1, bevel = 0.012) => {                                          // an [x, z] outline stood up from y0 to y1
    const shape = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z))); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0 - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 });
    geo.rotateX(-Math.PI / 2); geo.translate(0, y0 + bevel, 0); return add(new THREE.Mesh(geo, mat));
  };
  const cut = (h, c) => [[-h + c, -h], [h - c, -h], [h, -h + c], [h, h - c], [h - c, h], [-h + c, h], [-h, h - c], [-h, -h + c]];
  prism(base, cut(0.72, 0.22), 0, 0.140, 0.020);
  prism(deck, cut(0.66, 0.21), 0.135, 0.190, 0.014);
  prism(line, cut(0.52, 0.17), 0.186, 0.202, 0.005); prism(black, cut(0.47, 0.15), 0.196, 0.210, 0.004);
  for (const side of [0, 1, 2, 3]) {
    const a = side * Math.PI / 2, s = Math.sin(a), c = Math.cos(a), at = (r, y) => [s * r, y, c * r];
    box(black, 0.50, 0.092, 0.030, ...at(0.712, 0.074), a); box(blue, 0.42, 0.050, 0.016, ...at(0.727, 0.074), a); box(pale, 0.36, 0.016, 0.004, ...at(0.7365, 0.074), a);
    box(black, 0.40, 0.014, 0.100, ...at(0.585, 0.193), a); box(orange, 0.35, 0.022, 0.066, ...at(0.585, 0.203), a);
    for (const off of [-0.27, 0.27]) box(line, 0.030, 0.012, 0.130, s * 0.575 + c * off, 0.193, c * 0.575 - s * off, a);
  }
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const turn = pts => pts.map(([x, z]) => [sx * x, sz * z]);
    prism(black, turn([[0.38, 0.755], [0.625, 0.755], [0.755, 0.625], [0.755, 0.38], [0.62, 0.38], [0.58, 0.50], [0.50, 0.58], [0.38, 0.62]]), 0, 0.108, 0.016);
    prism(armour, turn([[0.40, 0.765], [0.615, 0.765], [0.765, 0.615], [0.765, 0.40], [0.655, 0.40], [0.615, 0.52], [0.52, 0.615], [0.40, 0.655]]), 0.100, 0.268, 0.036);
    box(orange, 0.16, 0.030, 0.014, sx * 0.690, 0.060, sz * 0.690, Math.atan2(sx, sz));
    for (const [x, z] of [[0.46, 0.69], [0.69, 0.46]]) { const bolt = add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.010, 8), black)); bolt.position.set(sx * x, 0.269, sz * z); }
  }
  const chevrons = [-0.20, 0.07].map(z => prism(blue, [[-0.30, z + 0.15], [0, z - 0.11], [0.30, z + 0.15], [0.30, z + 0.27], [0, z + 0.015], [-0.30, z + 0.27]], 0.206, 0.226, 0.004));
  // ── the states
  let near = 0, flare = 0, clock = 0, fx = null;
  const lightUp = () => {
    fx = new THREE.Group(); g.add(fx);
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const column = (r, h) => {                                                                  // a tube of light, brightest at the foot
      const geo = new THREE.CylinderGeometry(r * 0.94, r, h, 8, 1, true, Math.PI / 8); geo.translate(0, h / 2, 0);
      const pos = geo.attributes.position, colors = [], tint = new THREE.Color(0x2aa8ff);
      for (let i = 0; i < pos.count; i++) { const k = Math.max(0, 1 - pos.getY(i) / h); colors.push(tint.r * k, tint.g * k, tint.b * k); }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      const m = new THREE.Mesh(geo, glow); m.position.y = 0.22; fx.add(m); return m;
    };
    fx.columns = [column(0.50, 1.5), column(0.30, 1.9), column(0.62, 0.8)]; fx.glow = glow;
    fx.streak = new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    fx.streaks = [...Array(16)].map((_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.22, 0.012), fx.streak); const a = i * 2.4, r = 0.14 + ((i * 7) % 10) * 0.045; m.userData.at = [Math.cos(a) * r, Math.sin(a) * r, (i * 0.618) % 1]; fx.add(m); return m; });
  };
  g.userData.padTick = (dt, someoneNear) => {
    clock += dt; near = someoneNear ? Math.min(1, near + dt * 4) : Math.max(0, near - dt * 3); flare = Math.max(0, flare - dt * 1.3);
    blue.color.setHex(0x39bdff).lerp(pale.color, Math.min(1, near * (0.35 + 0.25 * Math.sin(clock * 9)) + flare));
    chevrons.forEach((m, i) => { m.position.y = (near * 0.012 + flare * 0.05) * (1 + Math.sin(clock * 10 + i * 2)) * 0.5; });
    const k = Math.max(near * 0.42, flare);
    if (!fx && k > 0.01) lightUp();
    if (!fx) return;
    fx.visible = k > 0.01;
    fx.glow.opacity = Math.min(1, k * 0.9); fx.streak.opacity = Math.min(1, k * 1.2);
    fx.columns.forEach((m, i) => { m.scale.y = 0.45 + 0.55 * near + flare * (1.6 - i * 0.3); });
    fx.streaks.forEach((m, i) => { const [x, z, phase] = m.userData.at, rise = (clock * (0.9 + flare * 2.2) + phase) % 1; m.position.set(x, 0.3 + rise * (1.2 + flare * 1.8), z); m.scale.y = (0.5 + flare * 1.5) * (1 - rise * 0.6); });
  };
  g.userData.padBurst = () => { flare = 1; };
  g.userData.padBusy = () => flare > 0.05;
}

function buildFieldUtilityWorld(kind) {
  const g=new THREE.Group();
  const iron=new THREE.MeshStandardMaterial({color:0x47535b,roughness:.44,metalness:.63});
  const dark=new THREE.MeshStandardMaterial({color:0x1f282d,roughness:.75,metalness:.15});
  const accent=new THREE.MeshStandardMaterial({color:kind==='bear_trap'?0xa78b56:0x35d2b6,roughness:.35,metalness:.4});
  if(kind==='bounce_pad'){
    buildJumpPadWorld(g);
  }else{
    const frame=new THREE.Mesh(new THREE.TorusGeometry(.43,.045,5,24),iron);frame.rotation.x=Math.PI/2;frame.position.y=.08;g.add(frame);
    const plate=new THREE.Mesh(new THREE.CylinderGeometry(.18,.20,.035,10),accent);plate.position.y=.07;g.add(plate);
    for(const side of [-1,1]){
      const jaw=new THREE.Group();jaw.position.set(side*.43,.10,0);g.add(jaw);
      const rail=new THREE.Mesh(new THREE.BoxGeometry(.08,.075,.72),iron);jaw.add(rail);
      for(let i=0;i<7;i++){
        const tooth=new THREE.Mesh(new THREE.ConeGeometry(.048,.17,3),accent);
        tooth.position.set(0,.095,-.30+i*.10);jaw.add(tooth);
      }
      const spring=new THREE.Mesh(new THREE.TorusGeometry(.075,.024,5,16),iron);
      spring.rotation.y=Math.PI/2;spring.position.set(side*.53,.06,.23);g.add(spring);
      jaw.userData.trapSide=side;
    }
  }
  return g;
}
