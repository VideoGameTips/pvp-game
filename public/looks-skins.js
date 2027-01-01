// 🎨 THE SKINS THAT ARE MODELS OF THEIR OWN: guns drawn afresh, pieces that move, entrances.
//
// Fetched after looks-guns.js (packs.js 'skins', looks.js): it may use everything in there, never the other way round.
// A skin is a row of MODEL_SKINS, MELEE_MODEL_SKINS or SUPPORT_MODEL_SKINS in game.js (name, rarity, words, `build: () => buildX()`) and a buildX here.
// One that has an inspect of its own (it reads `_inspectMode`) says so in its row: ownInspect: true.

function buildChainGun() {
  // ⛓️ Four barrels on a cluster, turned by a real chain round a sprocket on the side.
  const { g, steel, blued, bright, poly, inner } = gunKit();
  gpBox(g, poly, 0.082, 0.078, 0.180, 0, 0.006, 0.055);             // receiver
  gpBox(g, inner, 0.083, 0.009, 0.160, 0, 0.042, 0.055);
  gpCyl(g, steel, 0.044, 0.044, 0.040, 16, 0, 0.006, -0.044);       // front trunnion
  gpCyl(g, blued, 0.036, 0.036, 0.022, 16, 0, 0.006, -0.022);
  const barrelCluster = new THREE.Group();
  barrelCluster.position.set(0, 0.006, -0.160);
  g.add(barrelCluster);
  const bGeo = new THREE.CylinderGeometry(0.0125, 0.0125, 0.250, 12);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bx = Math.cos(a) * 0.026, by = Math.sin(a) * 0.026;
    gpMesh(barrelCluster, bGeo, blued, bx, by, 0, Math.PI / 2).castShadow = true;
    gpMesh(barrelCluster, new THREE.CylinderGeometry(0.0155, 0.0155, 0.024, 12), steel, bx, by, -0.119, Math.PI / 2);
  }
  [-0.066, 0.048, 0.110].forEach(z => {
    gpMesh(barrelCluster, new THREE.CylinderGeometry(0.040, 0.040, 0.015, 10), steel, 0, 0, z, Math.PI / 2);
  });
  g._barrelCluster = barrelCluster;
  g._spinRate = 10;
  // Chain drive: a toothed sprocket on the trunnion and a smaller idler gear further
  // back, linked by a visible chain loop — the mechanism the gun is named for.
  gpMesh(g, new THREE.CylinderGeometry(0.030, 0.030, 0.010, 16), steel, 0.052, 0.006, -0.030, 0, 0, Math.PI / 2);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    gpMesh(g, new THREE.BoxGeometry(0.006, 0.010, 0.006), steel, 0.052, 0.006 + Math.sin(a) * 0.033, -0.030 + Math.cos(a) * 0.033);
  }
  gpMesh(g, new THREE.CylinderGeometry(0.014, 0.014, 0.009, 12), blued, 0.052, 0.006, -0.110, 0, 0, Math.PI / 2);
  [-0.020, 0.020].forEach(off => {
    gpMesh(g, new THREE.BoxGeometry(0.006, 0.004, 0.084), bright, 0.052 + off, 0.006, -0.070);
  });
  // Feed chute and ammo can.
  gpBox(g, steel, 0.040, 0.048, 0.072, -0.058, 0.006, 0.045);
  for (let i = 0; i < 3; i++) gpBox(g, inner, 0.042, 0.005, 0.052, -0.058, -0.012 + i * 0.016, 0.045);
  gpBox(g, poly, 0.036, 0.032, 0.100, -0.058, -0.024, 0.120, 0.20);
  // Mount cradle and spade handles.
  gpBox(g, steel, 0.100, 0.011, 0.100, 0, -0.040, 0.065);
  [-1, 1].forEach(sd => gpBox(g, steel, 0.009, 0.034, 0.009, sd * 0.044, -0.022, 0.065));
  [-1, 1].forEach(sd => {
    gpBox(g, steel, 0.008, 0.008, 0.064, sd * 0.032, 0.009, 0.160);
    gpBox(g, poly, 0.015, 0.060, 0.018, sd * 0.032, -0.024, 0.186, 0.20);
  });
  gpBox(g, steel, 0.072, 0.011, 0.015, 0, 0.009, 0.190);
  gpBox(g, bright, 0.006, 0.015, 0.006, 0, -0.009, 0.182, 0.2);
  addBeltAndCover(g, { topY: 0.047, trayZ: 0.055, coverW: 0.060, coverLen: 0.100, beltZ: 0.095, drop: 0.140, side: 1 });
  return gpDone(g, { muzzle: [0.006, -0.290], kick: 0.008, flash: gpFlashBall(0xffbb55, 0.028) });
}

function weaponMachineDisplay(parent,w,h,x,y,z,ink='#ff766b',panel=true) {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
  const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const mesh = gpMesh(parent, new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}), x, y, z);
  let last='';
  return {mesh,draw(lines,centered=false){
    const key=centered+'|'+lines.join('\n');if(key===last)return;last=key;
    ctx.clearRect(0,0,512,256);
    if(panel){
      ctx.fillStyle='#170e11';ctx.fillRect(2,2,508,252);ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.strokeRect(2,2,508,252);
      ctx.globalAlpha=.18;
      for(let i=14;i<256;i+=11){ctx.fillStyle=ink;ctx.fillRect(4,i,504,1);}
      ctx.globalAlpha=1;
    }
    const lineH=lines.length>2?42:76;
    ctx.textBaseline='middle';ctx.textAlign=centered?'center':'left';
    lines.forEach((line,i)=>{
      ctx.fillStyle=i===0&&panel?'#fff5ee':ink;
      ctx.font=`bold ${centered?142:lines.length===1?57:lines.length>2?30:49}px monospace`;
      ctx.fillText(line,centered?256:panel?24:6,128+(i-(lines.length-1)/2)*lineH,panel?464:500);
    });
    texture.needsUpdate=true;
  }};
}
function buildFishingRod() {
  // 🎣 The lever is the reel handle, the barrel a tapering rod with line guides and a float.
  const { g, inner, bright, steel } = gunKit();
  const cork = gpPaint(0xc8a165, 18, 0x8a7050);
  const rod  = gpPaint(0x23282e, 110, 0x9aa8b8);
  const reel = gpPaint(0x8a1c2a, 120, 0xffa0a8);
  const line = gpGlow(0xdfe8f0);
  const float = gpPaint(0xe8442c, 90, 0xffc0b0);
  gpCyl(g, cork, 0.024, 0.021, 0.190, 12, 0, 0.004, 0.130);            // cork butt
  for (let i = 0; i < 5; i++) gpCyl(g, inner, 0.0245, 0.0245, 0.005, 12, 0, 0.004, 0.060 + i * 0.034);
  gpCyl(g, rod, 0.018, 0.018, 0.070, 12, 0, 0.004, 0.010);             // reel seat
  // The reel where the lever was.
  gpCyl(g, reel, 0.040, 0.040, 0.026, 16, 0, -0.030, 0.014, 0, Math.PI / 2);
  gpCyl(g, inner, 0.030, 0.030, 0.030, 16, 0, -0.030, 0.014, 0, Math.PI / 2);
  gpCyl(g, bright, 0.0075, 0.0075, 0.052, 10, 0, -0.030, 0.014, 0, Math.PI / 2);
  gpBox(g, bright, 0.008, 0.034, 0.008, 0.030, -0.046, 0.014, 0.4);    // reel handle
  gpCyl(g, reel, 0.011, 0.011, 0.012, 10, 0.036, -0.058, 0.014, 0, Math.PI / 2);
  gpBox(g, rod, 0.030, 0.020, 0.048, 0, -0.010, 0.038);                // foregrip block
  // Tapering rod with guides.
  for (let i = 0; i < 6; i++) {
    const t = i / 5, r = 0.014 - t * 0.0085;
    gpCyl(g, rod, r, r * 0.86, 0.095, 10, 0, 0.004, -0.058 - i * 0.092);
    gpRing(g, bright, r + 0.008, 0.0016, [5, 10], 0, 0.004 - r - 0.008, -0.100 - i * 0.092, 0, Math.PI / 2);
  }
  gpCyl(g, bright, 0.004, 0.004, 0.010, 8, 0, 0.004, -0.606);          // tip ring
  // Line running out to a float, slack and hanging.
  const slack = i => [-0.006 - (i / 8) ** 2 * 0.062, -0.180 - i * 0.054];
  for (let i = 0; i < 8; i++) {
    const [y0, z0] = slack(i), [y1, z1] = slack(i + 1);
    gpCyl(g, line, 0.0012, 0.0012, Math.hypot(y1 - y0, z1 - z0), 5, 0, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(z0 - z1, y0 - y1));
  }
  gpCyl(g, float, 0.013, 0.013, 0.040, 10, 0, -0.072, -0.612);
  gpCyl(g, bright, 0.0135, 0.0135, 0.010, 10, 0, -0.056, -0.612);
  return gpDone(g, { muzzle: [0.004, -0.618], kick: 0.012 });
}

function buildNukeLauncher() {
  // ☢️ An olive tube with hazard bands, and a warhead shaped like a mushroom cloud, nose forward.
  const { g, inner, bright } = gunKit();
  const tube   = gpPaint(0x4f5e2c, 60, 0x9aa878);
  const yellow = gpPaint(0xf2c418, 80, 0xfff0a0);
  const ash    = new THREE.MeshLambertMaterial({ color: 0x6a645c });
  const stalk  = new THREE.MeshLambertMaterial({ color: 0x9a6a3a });
  const glow   = gpGlow(0xff7a1a);
  const hot    = gpGlow(0xffe27a);
  gpCyl(g, tube, 0.034, 0.034, 0.380, 16, 0, 0.030, 0.020);                // launch tube
  for (const z of [-0.150, -0.120, 0.180, 0.210]) gpCyl(g, yellow, 0.0365, 0.0365, 0.014, 16, 0, 0.030, z);     // hazard bands
  gpCyl(g, inner, 0.030, 0.030, 0.004, 14, 0, 0.030, 0.222);
  // the trefoil, three yellow sectors round a disc, one on each side of the tube
  for (const sd of [-1, 1]) {
    const f = new THREE.Group(); f.position.set(sd * 0.0345, 0.030, 0.045); f.rotation.y = sd * Math.PI / 2; g.add(f);
    gpMesh(f, new THREE.CircleGeometry(0.026, 20), gpGlow(0x14170c));
    for (let i = 0; i < 3; i++) gpMesh(f, new THREE.CircleGeometry(0.0235, 10, i * 2.0944 + 0.52, 1.0472), gpGlow(0xf2c418), 0, 0, 0.0006);
    gpMesh(f, new THREE.CircleGeometry(0.0046, 10), gpGlow(0xf2c418), 0, 0, 0.0012);
  }
  // the warhead: a stalk, and a cap that glows, with a skirt of ash round it
  gpCyl(g, stalk, 0.010, 0.017, 0.070, 12, 0, 0.030, -0.205, -Math.PI / 2);
  gpBall(g, glow, 0.046, 0, 0.030, -0.262, 16, 12).scale.set(1, 1, 0.62);
  gpBall(g, hot, 0.030, 0, 0.030, -0.272, 12, 8).scale.set(1, 1, 0.6);
  gpBall(g, ash, 0.026, 0, 0.030, -0.292, 10, 8);
  gpRing(g, ash, 0.044, 0.010, [8, 20], 0, 0.030, -0.236);
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, p = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 5), ash); p.position.set(Math.cos(a) * 0.050, 0.030 + Math.sin(a) * 0.050, -0.250); g.add(p); }
  gpBox(g, tube, 0.024, 0.030, 0.080, 0, 0.074, 0.020);                    // sight block
  gpBox(g, yellow, 0.004, 0.018, 0.004, 0, 0.098, -0.010);
  gpPlate(g, inner, [[0.030,-0.004],[0.060,-0.020],[0.068,-0.120],[0.040,-0.134],[0.012,-0.042],[0.008,-0.006]], 0.034, 0);   // rear grip
  gpPlate(g, inner, [[-0.090,-0.004],[-0.066,-0.006],[-0.062,-0.090],[-0.086,-0.096]], 0.030, 0);                            // fore grip
  gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.016, 0.004, 0.22);
  return gpDone(g, { muzzle: [0.030, -0.340], kick: 0.020 });
}

function buildHackerGrenadeLauncher() {
  // 🟩 The stock launcher in the void, outlined in green: a screen of 1s and 0s that flashes when it fires.
  const kit = _hackKit(), g = _hackerize(buildGrenadeLauncher(), kit);
  const { mesh: screen, draw } = _hackScreen(0.112, 0.028, 28, 4, { px: 256 });
  screen.position.set(-0.0252, 0.012, 0.088); screen.rotation.y = -Math.PI / 2; g.add(screen);
  _hackTrace(g, kit, -0.0252, [[0.034, -0.010], [0.056, -0.010], [0.066, -0.000], [0.088, -0.000]]);        // under the screen
  _hackTrace(g, kit, -0.0252, [[0.110, 0.030], [0.130, 0.030], [0.138, 0.022], [0.150, 0.022]]);
  _hackTrace(g, kit, -0.0626, [[-0.060, 0.010], [-0.040, 0.034], [-0.010, 0.040], [0.010, 0.020]]);        // and across the drum
  gpRing(g, kit.green, 0.0606, 0.0011, [5, 28], 0, 0.010, -0.020).userData.noSmooth = true;
  gpBox(g, kit.green, 0.0040, 0.0040, 0.0040, 0, 0.0905, -0.078);                                            // tritium on the front sight
  if (g._flash) _hackFlash(g._flash);
  _hackScreenTick(g, draw);
  return g;
}
function buildMoneyGun() {
  // 💵 Red, with a gold dollar sign down each side, a clear hopper of bills on top and two rubber wheels at the front.
  // Reload: the lid flips up, the old stack goes, a fresh wad goes in, the lid shuts.
  const { g, inner, bright } = gunKit();
  const red  = gpPaint(0xc8202a, 130, 0xffb0b0);
  const dkred  = gpPaint(0x7a1219, 90, 0xe06a72);
  const gold   = gpPaint(0xd8b02a, 190, 0xfff2b8);
  const glass  = gpPaint(0xf7c4c8, 230, 0xffffff, { transparent: true, opacity: 0.26, depthWrite: false });
  const rubber = gpPaint(0x1a1d20, 30, 0x30363c);
  const billA  = gpPaint(0xd6303a, 30, 0xf0a0a4);
  const billB  = gpPaint(0xf08a92, 30, 0xffd0d4);
  const band   = gpPaint(0xe6d27a, 20, 0x8a8050);
  gpBox(g, red, 0.040, 0.046, 0.165, 0, -0.002, -0.032);              // body
  gpBox(g, gold, 0.041, 0.005, 0.165, 0, 0.021, -0.032);                // gold top band
  gpBox(g, dkred, 0.041, 0.006, 0.165, 0, -0.024, -0.032);             // dark underside
  // A gold $ on each flank: a bar down the middle and the three strokes of the S.
  [-1, 1].forEach(sx => {
    const x = sx * 0.0207;
    gpBox(g, gold, 0.002, 0.026, 0.003, x, -0.002, -0.034);             // the bar through it
    gpBox(g, gold, 0.002, 0.003, 0.014, x, 0.0085, -0.034);             // top stroke
    gpBox(g, gold, 0.002, 0.003, 0.014, x, -0.002, -0.034);             // middle
    gpBox(g, gold, 0.002, 0.003, 0.014, x, -0.0125, -0.034);            // bottom
    gpBox(g, gold, 0.002, 0.008, 0.003, x, 0.0045, -0.0405);            // upper bowl, front side
    gpBox(g, gold, 0.002, 0.008, 0.003, x, -0.0075, -0.0275);           // lower bowl, rear side
  });
  // The hopper: a clear box with gold corner posts, the stack standing in it.
  gpBox(g, glass, 0.046, 0.046, 0.108, 0, 0.046, -0.040);
  [[-1, -0.094], [1, -0.094], [-1, 0.014], [1, 0.014]].forEach(([sx, z]) =>
    gpBox(g, gold, 0.004, 0.046, 0.004, sx * 0.023, 0.046, z));
  for (let i = 0; i < 8; i++) {
    gpPart(g, 'ammo', () => {
      gpBox(g, i % 2 ? billB : billA, 0.038, 0.0042, 0.092, 0, 0.0265 + i * 0.0052, -0.040);   // a bill
      gpBox(g, band, 0.040, 0.0046, 0.012, 0, 0.0265 + i * 0.0052, -0.040);                    // its paper strap
    });
  }
  // The lid, hinged along its rear edge: positive arx lifts the front of it.
  gpPart(g, 'main', () => {
    gpBox(g, gold, 0.050, 0.005, 0.114, 0, 0.0715, -0.043);
    gpBox(g, dkred, 0.014, 0.007, 0.016, 0, 0.0775, -0.085);           // thumb knob
    gpBox(g, dkred, 0.030, 0.002, 0.060, 0, 0.0745, -0.040);          // inlay
  }, { x: 0, y: 0.0705, z: 0.014 });
  // The flywheels. A bill goes in between them from the hopper and comes out the front.
  gpBox(g, dkred, 0.044, 0.038, 0.034, 0, 0.004, -0.128);              // housing
  [0.0175, -0.0075].forEach(y => {
    gpCyl(g, rubber, 0.0125, 0.0125, 0.048, 14, 0, y, -0.128, 0, Math.PI / 2);
    [-1, 1].forEach(sx => gpCyl(g, gold, 0.0055, 0.0055, 0.004, 10, sx * 0.0245, y, -0.128, 0, Math.PI / 2));
  });
  gpBox(g, inner, 0.040, 0.003, 0.012, 0, 0.005, -0.147);               // the slot
  gpBox(g, billA, 0.032, 0.0016, 0.030, 0, 0.005, -0.157);              // a bill on its way out
  gpPlate(g, dkred, [
    [0.040,-0.020],[0.070,-0.036],[0.080,-0.138],[0.050,-0.152],[0.022,-0.066],[0.016,-0.024],
  ], 0.034, 0);
  gpBox(g, gold, 0.006, 0.016, 0.006, 0, -0.034, 0.006, 0.22);         // trigger
  gpBox(g, dkred, 0.012, 0.004, 0.034, 0, -0.046, -0.010);            // guard
  // makeMuzzleFlash() is orange all through and only exposes its heart as .material
  // (which triggerMuzzleBlast also uses for the light and the sparks), so a red
  // flash is repainted piece by piece: jet and petals, the heart, the needle.
  const flash = makeMuzzleFlash();
  flash.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.color) return;
    if (o === flash.children[1]) o.material.color.setHex(0xff6666);
    else o.material.color.setHex(o.material.color.getHex() === 0xffffff ? 0xffe0e0 : 0xff2a2a);
  });
  flash.position.set(0, 0.005, -0.176); g.add(flash);
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}
// 🔫 AK-20 -> AUG, off Andy's pictures: a black shell with the magazine behind the trigger, a big oval guard, a foregrip, a short scope on the handle. No lettering.
function buildAUGA1() {
  const { g, box, oct, finish, bits, k, Z, Y, bar, pipe, shaped } = photoKit({ scale: 0.000394, z: [-0.360, 8], y: [0.010, 225], ahead: 1 });
  const poly = gpMatte(0x35383d, .58, .08), polyLight = gpMatte(0x45484e, .56, .10), rubber = gpMatte(0x1a1b1e, .78, .04);
  const steel = lpSteel(0x3a3d43, .38, .74), steelDark = lpSteel(0x24262a, .46, .66), blued = lpSteel(0x2e3034, .34, .78);
  const tan = gpMatte(0xbca98a, .62, .04), tanDark = gpMatte(0x73624a, .72, .04), hole = gpGlow(0x050506);
  const bore = new THREE.MeshBasicMaterial({ color: 0x07080a, side: THREE.BackSide });
  const oval = (cx, cy, rx, ry, n = 10) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; };
  // ── the shell: forward housing, the stock, the grip and the great oval guard, all one moulding, with the sling slot cut through it
  shaped(poly, 0.0400, [[515, 246], [640, 250], [830, 240], [832, 198], [842, 174], [866, 162], [900, 159], [1655, 166], [1692, 174], [1716, 190], [1730, 218], [1735, 262], [1712, 400], [1696, 500], [1678, 540], [1650, 560], [1620, 564], [1530, 558], [1508, 528], [1452, 472], [1360, 420], [1322, 378], [1170, 372], [1020, 372], [1018, 470], [1004, 535], [960, 562], [850, 560], [812, 538], [790, 500], [700, 420], [650, 345], [640, 316], [520, 300]],
    [[[760, 332], [858, 318], [898, 346], [918, 420], [932, 512], [900, 536], [852, 540], [832, 522], [722, 392]], oval(1646, 306, 24, 40)]);
  for (const s of [-1, 1]) {
    shaped(polyLight, 0.0010, [[1140, 178], [1340, 178], [1340, 206], [1140, 206]], [], s * 0.0204);                                      // the dark panel along the top of the stock
    bar(hole, 0.0008, 1150, 1330, 184, 202, s * 0.0206);
    for (const [px, py] of [[1312, 340], [1624, 538], [848, 262]]) bits.disc(steelDark, 0.0036, 0.0010, s * 0.0200, Y(py), Z(px));         // pins
    bar(blued, 0.0010, 830, 872, 288, 304, s * 0.0203);                                                                                     // the catch on the shell
    bar(hole, 0.0008, 834, 842, 176, 246, s * 0.0203);                                                                                      // the seam where the stock meets the forward housing
  }
  shaped(rubber, 0.0420, [[1700, 196], [1734, 262], [1712, 400], [1690, 520], [1670, 512], [1692, 396], [1712, 266], [1690, 204]]);   // the butt pad
  box(hole, 0.0344, 0.0016, (1322 - 1168) * k, 0, Y(374), Z(1245));                                                                  // the dark mouth of the magazine well
  // ── the receiver beam and the gas block, the barrel and the flash hider
  shaped(steelDark, 0.0300, [[330, 206], [462, 196], [520, 190], [832, 188], [834, 243], [520, 250], [330, 242]]);
  for (const s of [-1, 1]) { bar(blued, 0.0014, 548, 800, 206, 224, s * 0.0152); bar(hole, 0.0016, 560, 640, 212, 220, s * 0.0158); bar(hole, 0.0016, 668, 700, 212, 220, s * 0.0158); }
  pipe(blued, 0.0098, 0.0098, 325, 462, 224); pipe(steel, 0.0108, 0.0108, 322, 332, 224); pipe(steel, 0.0104, 0.0104, 378, 390, 224); pipe(steel, 0.0104, 0.0104, 430, 442, 224); pipe(steelDark, 0.0062, 0.0062, 232, 266, 224, 10); pipe(blued, 0.0046, 0.0046, 66, 330, 224, 10); pipe(steelDark, 0.0064, 0.0064, 176, 196, 224, 10);
  pipe(steel, 0.0094, 0.0094, 8, 70, 224, 10);
  for (const s of [-1, 1]) for (const px of [24, 44]) box(hole, 0.0016, 0.0070, 0.0090, s * 0.0090, Y(224), Z(px));
  box(hole, 0.0090, 0.0016, 0.0090, 0, Y(224) + 0.0090, Z(34)); gpMesh(g, new THREE.CircleGeometry(0.0062, 10), hole, 0, Y(224), Z(7.5), 0, Math.PI);
  bar(steel, 0.0070, 196, 238, 196, 216, 0);                                                                                                  // the front sight base
  // ── the trigger
  shaped(steelDark, 0.0070, [[782, 318], [808, 318], [812, 372], [796, 394], [780, 380]]);
  gpHandRing(g, Y(425), Z(830));   // hidden: the guard's middle
  // ── the vertical foregrip, on its bracket
  bar(steel, 0.0220, 400, 470, 250, 304); box(steelDark, 0.0270, 0.0050, 0.0200, 0, Y(250), Z(436));
  shaped(rubber, 0.0250, [[404, 304], [466, 300], [472, 382], [452, 472], [447, 538], [406, 552], [382, 530], [396, 430]]);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) bar(poly, 0.0012, 392 + i * 2, 458 - i * 2, 330 + i * 34, 340 + i * 34, s * 0.0124);
  // ── the carry handle with its two plate arms, and the short scope they hold
  const SY = Y(50);
  bar(steelDark, 0.0300, 478, 566, 150, 202);
  shaped(steelDark, 0.0140, [[505, 206], [560, 200], [650, 80], [614, 54]]);
  shaped(steelDark, 0.0140, [[784, 196], [834, 192], [948, 82], [906, 56]]);
  bar(steelDark, 0.0180, 748, 800, 76, 100); pipe(steelDark, 0.0165, 0.0165, 738, 790, 50, 12, true);
  pipe(blued, 0.0132, 0.0132, 618, 1108, 50, 14, true); pipe(blued, 0.0132, 0.0150, 604, 660, 50, 14, true); pipe(blued, 0.0150, 0.0132, 1070, 1114, 50, 14, true);
  pipe(steel, 0.0158, 0.0158, 598, 612, 50, 14, true); pipe(steel, 0.0150, 0.0150, 1112, 1124, 50, 14, true);
  for (const [r0, r1, px0, px1] of [[0.0121, 0.0121, 618, 1108], [0.0136, 0.0121, 604, 660], [0.0121, 0.0136, 1070, 1114]]) gpMesh(g, new THREE.CylinderGeometry(r1, r0, (px1 - px0) * k, 14, 1, true), bore, 0, SY, Z((px0 + px1) / 2), Math.PI / 2);   // black inside: you look down it
  gpMesh(g, new THREE.CircleGeometry(0.0128, 14), gpGlow(0x2d4560, 0.16, { depthWrite: false, side: THREE.DoubleSide }), 0, SY, Z(612));   // a little tint on the front glass
  oct(steelDark, 0.0058, 0.0058, 0.0190, 0, SY + 0.0185, Z(768), 0, 0); bar(steel, 0.0100, 748, 790, 6, 24);                                  // the elevation turret
  oct(steelDark, 0.0060, 0.0060, 0.0120, -0.0160, SY - 0.001, Z(768), 0, Math.PI / 2);                                                         // the windage turret
  gpMesh(g, new THREE.OctahedronGeometry(0.0016, 0), gpGlow(0xd8302a), 0, SY, Z(860));
  g._sightLine = { space: g, rear: new THREE.Vector3(0, SY, Z(1124)), front: new THREE.Vector3(0, SY, Z(598)) };
  // ── the charging handle, on the left of the beam: it runs back with every shot
  const cocking = gpPart(g, 'main', () => { box(steel, 0.0080, 0.0070, 0.0300, -0.0190, Y(206), Z(690)); oct(steel, 0.0060, 0.0060, 0.0100, -0.0262, Y(206), Z(690), 0, Math.PI / 2); });
  cocking.userData.chargingHandle = true;
  // ── the tan waffle magazine, which comes away on a reload
  gpPart(g, 'magazine', () => {
    shaped(tan, 0.0320, [[1172, 368], [1318, 372], [1326, 430], [1264, 636], [1180, 658], [1098, 606], [1118, 548]]);
    box(steelDark, 0.0300, 0.0030, 0.0560, 0, Y(378), Z(1245));                                                                         // the feed lips
    const q = (u, v) => { const xa = 1172 + (1098 - 1172) * v, xb = 1320 + (1230 - 1320) * v; return [xa + (xb - xa) * u, 394 + 250 * v]; };
    for (let r = 0; r < 8; r++) for (let c = 0; c < 5; c++) {
      const [px, py] = q((c + 0.5) / 5, (r + 0.5) / 8.4);
      for (const s of [-1, 1]) gpMesh(g, new THREE.BoxGeometry(0.0012, 0.0086, 0.0104), tanDark, s * 0.0163, Y(py), Z(px), 0.08).userData.noSmooth = true;
    }
    bar(rubber, 0.0330, 1098, 1272, 640, 660);
  }, { x: 0, y: Y(380), z: Z(1240) });
  // ── the little things: the guide rails, the safety, the ejection port on the right
  for (const s of [-1, 1]) { bar(hole, 0.0010, 1066, 1120, 336, 352, s * 0.0200); }
  bar(hole, 0.0014, 700, 770, 214, 232, 0.0152 + 0.0010);
  box(steel, 0.0050, 0.0080, 0.0140, 0.0206, Y(268), Z(1060));
  g._anchorOverride = { mag: { x: 0, y: Y(380), z: Z(1240) }, breech: { x: 0.016, y: Y(220), z: Z(740) } };
  g.userData.hands = { rear: [0.004, -0.079, 0.020], front: [-0.004, -0.072, -0.194] };
  finish(Y(224), Z(8) - 0.004, 0.030); g.position.y = -0.108;
  _milRecoil(g, cocking, 0.040);
  return g;
}

// 🧱 G11, the caseless brick (a Burst Rifle skin: the real one fires three-round bursts)
function buildG11() {
  const { g, box, oct, finish, bits, k, Z, Y, bar, pipe, shaped } = photoKit({ scale: 0.000394, z: [-0.360, 8], y: [0.010, 225], ahead: 1 });
  const poly = gpMatte(0x2f3237, .60, .08), polyLight = gpMatte(0x3b3f45, .56, .10), rubber = gpMatte(0x191a1d, .80, .04), olive = gpMatte(0x5b6040, .66, .05), oliveDark = gpMatte(0x3e422b, .72, .05);
  const steel = lpSteel(0x3a3d43, .38, .74), steelDark = lpSteel(0x24262a, .46, .66), blued = lpSteel(0x2e3034, .34, .78);
  const hole = gpGlow(0x050506), bore = new THREE.MeshBasicMaterial({ color: 0x07080a, side: THREE.BackSide });
  // ── the housing: one long box, the nose sloping in to a thin barrel, the stock end stepped up underneath
  shaped(poly, 0.0460, [[150, 226], [214, 196], [1040, 190], [1500, 190], [1850, 200], [1890, 230], [1900, 330], [1886, 376], [1760, 386], [1610, 394], [1520, 432], [1360, 442], [1000, 446], [700, 446], [340, 446], [176, 424], [142, 330]]);
  shaped(polyLight, 0.0400, [[1040, 190], [1500, 190], [1850, 200], [1862, 222], [1862, 230], [1040, 230]], [], 0);                      // the raised lid over the rear half
  box(poly, 0.0400, 0.0050, (1860 - 1040) * k, 0, Y(184), Z(1450));
  for (const s of [-1, 1]) {
    bar(hole, 0.0008, 1034, 1044, 190, 446, s * 0.0232);                                                                                      // the seam between the two halves of the housing
    bar(hole, 0.0008, 232, 1030, 296, 302, s * 0.0232); bar(hole, 0.0008, 1050, 1840, 296, 302, s * 0.0232);                                  // the long groove down each flank
    bits.disc(steelDark, 0.0150, 0.0014, s * 0.0234, Y(334), Z(560)); bits.disc(steel, 0.0112, 0.0016, s * 0.0238, Y(334), Z(560));          // the round cover
    for (const a of [0, 1, 2, 3]) bits.disc(blued, 0.0022, 0.0012, s * 0.0243, Y(334) + Math.cos(a * Math.PI / 2) * 0.0092, Z(560) + Math.sin(a * Math.PI / 2) * 0.0092 / 1);
    bar(hole, 0.0008, 1160, 1230, 360, 400, s * 0.0232);                                                                                        // the little window
    bits.disc(steelDark, 0.0036, 0.0010, s * 0.0232, Y(220), Z(1760)); bits.disc(steelDark, 0.0036, 0.0010, s * 0.0232, Y(410), Z(1760));    // pins
  }
  shaped(rubber, 0.0480, [[1862, 204], [1894, 232], [1904, 330], [1890, 380], [1866, 380], [1876, 332], [1868, 236]]);                          // the butt pad
  // ── the barrel stub with its front sight, and the bump under the nose
  pipe(blued, 0.0082, 0.0082, 8, 160, 340, 10); pipe(steel, 0.0096, 0.0096, 8, 26, 340, 10); pipe(steelDark, 0.0050, 0.0050, 8, 140, 340, 8);
  gpMesh(g, new THREE.CircleGeometry(0.0054, 10), hole, 0, Y(340), Z(7.5), 0, Math.PI);
  bar(steelDark, 0.0044, 40, 62, 296, 324);
  bar(steelDark, 0.0180, 190, 290, 446, 470);
  // ── the pistol grip and its guard, halfway along
  shaped(rubber, 0.0300, [[800, 440], [950, 440], [1012, 620], [1034, 730], [1040, 772], [940, 782], [862, 744], [850, 640], [822, 520]]);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) bar(poly, 0.0010, 842 + i * 3, 992 + i * 9, 530 + i * 30, 540 + i * 30, s * 0.0152);
  shaped(steelDark, 0.0100, [[860, 446], [640, 446], [640, 545], [690, 590], [790, 600], [836, 590], [850, 560]], [[[690, 470], [800, 470], [808, 530], [782, 566], [712, 566], [690, 540]]]);
  shaped(steel, 0.0050, [[752, 470], [778, 470], [790, 540], [766, 552]]);
  gpHandRing(g, Y(560), Z(930));   // hidden: where the rear hand takes hold
  // ── the sight on its tall frame: two posts and a bridge, and a short 1x telescope you look through
  const SY = Y(50);
  shaped(steelDark, 0.0190, [[790, 196], [850, 196], [850, 76], [790, 76]]);
  shaped(steelDark, 0.0190, [[1050, 196], [1112, 196], [1112, 76], [1050, 76]]);
  bar(steelDark, 0.0190, 790, 1112, 70, 100);
  pipe(blued, 0.0116, 0.0116, 754, 1196, 50, 14, true); pipe(steel, 0.0130, 0.0130, 738, 764, 50, 14, true); pipe(blued, 0.0116, 0.0150, 1196, 1250, 50, 14, true); pipe(rubber, 0.0156, 0.0156, 1246, 1262, 50, 14, true);
  for (const [r0, r1, px0, px1] of [[0.0104, 0.0104, 754, 1196], [0.0104, 0.0138, 1196, 1250]]) gpMesh(g, new THREE.CylinderGeometry(r1, r0, (px1 - px0) * k, 14, 1, true), bore, 0, SY, Z((px0 + px1) / 2), Math.PI / 2);
  gpMesh(g, new THREE.CircleGeometry(0.0118, 14), gpGlow(0x2d4560, 0.16, { depthWrite: false, side: THREE.DoubleSide }), 0, SY, Z(742));
  oct(steelDark, 0.0050, 0.0050, 0.0150, 0, SY + 0.0160, Z(960), 0, 0);                                                                       // the elevation knob
  gpMesh(g, new THREE.OctahedronGeometry(0.0016, 0), gpGlow(0xd8302a), 0, SY, Z(960));
  g._sightLine = { space: g, rear: new THREE.Vector3(0, SY, Z(1262)), front: new THREE.Vector3(0, SY, Z(738)) };
  // ── the charging handle, high on the left of the rear half: it jerks back with every burst
  const cocking = gpPart(g, 'main', () => { box(steel, 0.0080, 0.0070, 0.0300, -0.0270, Y(250), Z(1320)); oct(steel, 0.0060, 0.0060, 0.0100, -0.0338, Y(250), Z(1320), 0, Math.PI / 2); });
  cocking.userData.chargingHandle = true;
  bar(hole, 0.0008, 1190, 1470, 246, 254, -0.0232);                                                                                              // its slot
  // ── the magazine: a long olive plastic stick that drops in through the top, in front of the sight, and comes out upwards
  const mag = gpPart(g, 'magazine', () => {
    shaped(olive, 0.0300, [[214, 330], [744, 330], [744, 148], [270, 148], [214, 166]]);
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) bar(oliveDark, 0.0008, 290 + i * 54, 316 + i * 54, 156, 186, s * 0.0152);
    bar(steelDark, 0.0300, 214, 270, 150, 170);                                                                                                  // the pull tab
  }, { x: 0, y: Y(250), z: Z(480) });
  mag.userData.topMagazine = true;
  for (const s of [-1, 1]) bar(steelDark, 0.0044, 206, 750, 178, 192, s * 0.0172);                                                              // the rails it slides on
  g._anchorOverride = { mag: { x: 0, y: Y(180), z: Z(480) }, breech: { x: 0.022, y: Y(300), z: Z(1200) } };
  g.userData.hands = { rear: [0.004, -0.118, Z(930) + 0.020], front: [-0.004, -0.060, -0.180] };
  finish(Y(340), Z(8) - 0.004, 0.032); g.position.y = -0.108;
  _milRecoil(g, cocking, 0.046);
  return g;
}

function buildSCARH() {
  // 🔫 The burst rifle as a SCAR-H: sand colour from muzzle to butt, one long rail, slots in the handguard, a scope.
  const g = new THREE.Group(), M = _milMats();
  gpContouredPart(g, M.fde, [[0.150,-0.026],[0.150,0.042],[0.060,0.054],[-0.160,0.054],[-0.190,0.040],[-0.190,-0.014],[-0.040,-0.018],[0.060,-0.026]], 0.046, 0, 0.006);
  gpBox(g, M.steel, 0.036, 0.007, 0.520, 0, 0.0575, -0.040);            // the rail
  for (let i = 0; i < 20; i++) gpBox(g, M.dark, 0.038, 0.0065, 0.004, 0, 0.0575, 0.200 - i * 0.025);
  gpBox(g, M.dark, 0.005, 0.022, 0.056, 0.0235, 0.026, -0.010);         // ejection port
  gpBox(g, M.fde, 0.046, 0.044, 0.090, 0, -0.040, 0.000);               // magwell
  gpBox(g, M.black, 0.034, 0.165, 0.062, 0, -0.140, 0.004, 0.05);       // 7.62 magazine
  for (let i = 0; i < 5; i++) gpBox(g, M.dark, 0.0345, 0.004, 0.0625, 0, -0.085 - i * 0.025, 0.002 + i * 0.0012, 0.05);
  gpContouredPart(g, M.fde, [[0.092,-0.012],[0.130,-0.058],[0.140,-0.150],[0.112,-0.170],[0.080,-0.092],[0.074,-0.020]], 0.040, 0, 0.005);   // (the top edge goes up into the receiver)
  _milTrigger(g, M, -0.060, 0.040);
  gpBox(g, M.fde, 0.048, 0.050, 0.250, 0, 0.012, -0.315);               // free-float handguard
  for (let i = 0; i < 9; i++) gpBox(g, M.dark, 0.050, 0.005, 0.004, 0, 0.0395, -0.205 - i * 0.026);
  gpBox(g, M.steel, 0.020, 0.006, 0.250, 0, -0.016, -0.315);            // the bottom rail
  for (let i = 0; i < 6; i++) gpBox(g, M.dark, 0.0505, 0.008, 0.016, 0, 0.012, -0.225 - i * 0.034);   // M-LOK slots
  gpCyl(g, M.park, 0.0075, 0.0075, 0.080, 16, 0, 0.012, -0.470);        // the barrel past the handguard
  gpOpenMuzzle(g, 0.0105, 0.0062, 0.050, 0, 0.012, -0.535, M.park, M.dark, true);
  gpContouredPart(g, M.fde, [[0.150,0.030],[0.340,0.040],[0.345,-0.050],[0.150,-0.030]], 0.044, 0, 0.006);   // the stock
  gpBox(g, M.black, 0.040, 0.010, 0.120, 0, 0.046, 0.260);              // cheek riser
  gpBox(g, M.steel, 0.050, 0.062, 0.012, 0, 0.004, 0.150);              // hinge
  gpBox(g, M.black, 0.046, 0.075, 0.012, 0, -0.006, 0.350);             // butt pad
  gpBox(g, M.black, 0.030, 0.009, 0.080, 0, 0.0665, -0.050);            // optic mount
  gpOptic(g, 0, 0.1045, -0.050, 0.100, 0.0145, 0.071);
  _milPlaque(g, 'FN SCAR-H', 'CAL 7.62x51 NATO  /  MK 17', 0.120, 0.028, 0.0233, 0.020, -0.045);
  const handle = gpBox(g, M.black, 0.012, 0.016, 0.032, 0.0335, 0.030, -0.040);   // reciprocating charging handle
  _milRecoil(g, handle, 0.045);
  return _milFinish(g, 0.012, -0.566, 0.015);
}
// A finished stock model made into the hacker one: every part the void with its outline, rings (a sight's, a trigger guard) lit green. The muzzle flash and the hands are left alone.
function _hackerize(root, kit) {
  const parts = [];
  root.traverse(o => { if (o.isMesh && o.geometry) parts.push(o); });
  for (const m of parts) {
    let flash = false; for (let p = m; p; p = p.parent) if (p === root._flash) flash = true;
    if (flash || (m.userData && (m.userData.vmHand || m.userData.hackKeep))) continue;
    const ring = m.geometry.type === 'TorusGeometry';
    m.material = ring ? kit.green : kit.black; m.castShadow = false; m.userData.noSmooth = true;
    if (ring) continue;
    const e = new THREE.LineSegments(_hackLines(m.geometry) || new THREE.EdgesGeometry(m.geometry, 35), kit.edge); e.userData.noSmooth = true; m.add(e);
  }
  root._greebled = true; root._handDetailed = true; root._blended = true;                  // the passes that would repaint or add to it keep out
  return root;
}
// A screen of random 1s and 0s: draw(bright) writes a fresh page of it, brighter while the gun is firing.
function _hackScreen(w, h, cols, rows, o = {}) {
  const px = o.px || 128, font = o.font || 11, line = o.line || 10, cv = document.createElement('canvas'); cv.width = px; cv.height = Math.round(px * h / w);
  const cx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.minFilter = THREE.LinearFilter;
  const chars = o.chars || '01', fg = o.fg || '#2dff6a', bg = o.bg || '#021208', fgHot = o.fgHot || '#d4ffe0', bgHot = o.bgHot || '#0e3a1e';
  const draw = (bright) => {
    cx.fillStyle = bright ? bgHot : bg; cx.fillRect(0, 0, cv.width, cv.height); cx.font = `bold ${font}px monospace`; cx.fillStyle = bright ? fgHot : fg;
    for (let r = 0; r < rows; r++) { let t = ''; for (let c = 0; c < cols; c++) t += chars[Math.floor(Math.random() * chars.length)]; if (o.title && r === 0 && Math.random() < 0.7) t = (o.title + ' '.repeat(cols)).slice(0, cols); cx.fillText(t, 3, font - 1 + r * line); }
    tex.needsUpdate = true;
  };
  draw(false);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); mesh.userData.noSmooth = true;
  return { mesh, draw };
}
function _hackScreenTick(g, draw) {                                                        // the screen runs on the model's own per-frame hook, after whatever it already had
  const rec = g._tick; let acc = 0;
  g._tick = (dt, now, assembling) => { if (rec) rec(dt, now, assembling); acc += dt; const fired = !!(g._flash && g._flash.visible); if (fired || acc > 0.14) { acc = 0; draw(fired); } };
}
function _hackTrace(host, kit, x, pts) {                                                   // a circuit trace on a side face: pts = [[z, y], ...], a node at every corner
  for (let i = 1; i < pts.length; i++) { const [z0, y0] = pts[i - 1], [z1, y1] = pts[i], dz = z1 - z0, dy = y1 - y0; gpBox(host, kit.dim, 0.0012, Math.hypot(dz, dy) + 0.0014, 0.0014, x, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(dz, dy)); }   // each leg a thin box laid along it, slanted or not
  for (const [z, y] of pts) gpBox(host, kit.green, 0.0015, 0.0034, 0.0034, x * 1.007, y, z);
}
function _hackFlash(flash, color = 0x55ff88) { if (flash) flash.traverse(o => { if (o.material) { o.material = o.material.clone(); if (o.material.color) o.material.color.setHex(color); } }); return flash; }

function buildHackerPistol() {
  // 🟩 Matte black with green edges, a screen of 1s and 0s on the slide that flashes when it fires; the slide runs back.
  const g = new THREE.Group();
  const kit = _hackKit(), { black, green, dim, faint, edge, edgeDim, outline } = kit, dark = black, inner = black;
  const slide = new THREE.Group(); g.add(slide);
  const sBody = gpBox(slide, black, 0.028, 0.030, 0.152, 0, 0.036, -0.008); outline(slide, sBody);                 // the slide, outlined
  for (let i = 0; i < 5; i++) gpBox(slide, faint, 0.0295, 0.020, 0.0016, 0, 0.037, 0.050 - i * 0.0075);            // rear serrations, faint green lines (black on black would not show)
  { const port = gpBox(slide, black, 0.006, 0.014, 0.034, 0.0143, 0.042, 0.016); const e = new THREE.LineSegments(new THREE.EdgesGeometry(port.geometry, 30), edgeDim); e.position.copy(port.position); e.userData.noSmooth = true; slide.add(e); }   // ejection port, outlined
  gpBox(slide, green, 0.0014, 0.0014, 0.100, 0.0145, 0.049, -0.020);                                               // a green line along the top of the slide
  gpBox(slide, dark, 0.012, 0.007, 0.012, 0, 0.0545, 0.052); gpBox(slide, green, 0.0026, 0.0026, 0.0026, -0.0030, 0.0585, 0.052); gpBox(slide, green, 0.0026, 0.0026, 0.0026, 0.0030, 0.0585, 0.052);   // rear sight, two dots
  gpBox(slide, dark, 0.005, 0.008, 0.008, 0, 0.0545, -0.072); gpBox(slide, green, 0.0028, 0.0028, 0.0028, 0, 0.0595, -0.072);                                                                           // front sight, one
  // circuit traces down the left side: three paths with nodes
  const trace = (pts) => _hackTrace(slide, kit, -0.0146, pts);
  trace([[-0.070, 0.028], [-0.052, 0.028], [-0.052, 0.036], [-0.034, 0.036]]);
  trace([[-0.066, 0.046], [-0.050, 0.046], [-0.044, 0.041], [-0.030, 0.041]]);
  trace([[0.040, 0.026], [0.056, 0.026], [0.056, 0.032]]);
  // the screen: random 1s and 0s on the slide, bright when it fires
  const { mesh: screen, draw } = _hackScreen(0.056, 0.014, 14, 3); screen.position.set(-0.0148, 0.0355, 0.022); screen.rotation.y = -Math.PI / 2; slide.add(screen);
  { const bar = gpCyl(g, dark, 0.0068, 0.0068, 0.016, 14, 0, 0.034, -0.086); const e = new THREE.LineSegments(new THREE.EdgesGeometry(bar.geometry, 30), edge); e.position.copy(bar.position); e.rotation.copy(bar.rotation); e.userData.noSmooth = true; g.add(e); }   // the muzzle end of the barrel, outlined
  gpRing(g, green, 0.0072, 0.0009, [5, 16], 0, 0.034, -0.0945).userData.noSmooth = true;
  const frame = gpBox(g, black, 0.026, 0.058, 0.130, 0, 0.006, -0.006); outline(g, frame);                          // the frame
  const grip = gpPlate(g, black, [[0.048, -0.020], [0.048, -0.108], [0.026, -0.122], [-0.006, -0.110], [-0.006, -0.018]], 0.028, -0.010);
  { const e = new THREE.LineSegments(new THREE.EdgesGeometry(grip.geometry, 40), edge); e.userData.noSmooth = true; g.add(e); }   // the grip's outline
  for (let i = 0; i < 5; i++) gpBox(g, faint, 0.0012, 0.0024, 0.020, -0.0243, -0.034 - i * 0.016, 0.026, 0, 0, 0.15);   // green grooves down the left of the grip
  gpBox(g, green, 0.0016, 0.060, 0.0030, -0.0245, -0.064, 0.044);                                                  // and an LED strip down the back strap's edge
  gpBox(g, green, 0.005, 0.012, 0.005, 0, -0.018, -0.014, 0.22);                                                   // trigger, a green key
  { const fp = gpBox(g, dark, 0.022, 0.024, 0.006, 0, -0.128, -0.002); outline(g, fp); } gpBox(g, green, 0.016, 0.0016, 0.0016, 0, -0.1255, 0.002);   // mag floorplate, outlined, with its light
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.034, -0.100); _hackFlash(flash);
  g.add(flash);
  g._flash = flash; g._kickZ = 0.010; g._greebled = true; g._handDetailed = true;
  _milRecoil(g, slide, 0.028);
  _hackScreenTick(g, draw);
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildElectronPistol() {
  // ⚡ A long hand cannon off a photo, in midnight blue, with a live current in the groove down each side.
  const kit = lpKit(), { g, M, plate, box, rod, grip } = kit, bits = lpBits(g, M);
  const night = lpSteel(0x1d2350, 0.34, 0.75), cobalt = lpSteel(0x2f56c8, 0.30, 0.80), deep = lpSteel(0x14183a, 0.42, 0.6);
  const volt = gpGlow(0x5ff0ff), amber = gpGlow(0xffd23c);
  const front = -0.190;
  // ── the barrel: a deep flat underside, two sloped shoulders, a narrow spine and the rail
  plate(cobalt, 0.036, [[front + 0.020, -0.006], [-0.034, -0.006], [-0.016, 0.006], [-0.016, 0.022], [front, 0.022], [front, 0.010]]);
  for (const s of [-1, 1]) box(cobalt, 0.006, 0.026, 0.166, s * 0.0125, 0.032, (front - 0.022) / 2 - 0.002, 0, 0, s * 0.56);
  box(cobalt, 0.019, 0.022, 0.174, 0, 0.031, (front - 0.016) / 2);
  rod(night, 0.0165, -0.040, -0.014, 0.030);                                                       // the round collar where it meets the slide
  box(deep, 0.016, 0.007, 0.168, 0, 0.0455, -0.103);
  for (let i = 0; i < 9; i++) box(deep, 0.019, 0.006, 0.0090, 0, 0.0510, -0.036 - i * 0.0158);      // the notched rail
  const lines = [];
  for (const s of [-1, 1]) {                                                                         // the groove, alight
    box(M.black, 0.0010, 0.0062, 0.124, s * 0.0182, 0.013, -0.098);
    lines.push(box(volt, 0.0014, 0.0030, 0.118, s * 0.0186, 0.013, -0.098));
  }
  plate(night, 0.030, [[front - 0.006, -0.002], [front + 0.020, -0.006], [front + 0.004, 0.006], [front - 0.006, 0.012]]);
  box(night, 0.034, 0.036, 0.008, 0, 0.022, front - 0.002);                                          // the muzzle face
  rod(M.steel, 0.0086, front - 0.0074, front - 0.0058, 0.027); rod(M.black, 0.0062, front - 0.0084, front - 0.0064, 0.027);
  box(deep, 0.010, 0.008, 0.016, 0, 0.0515, front + 0.016); box(deep, 0.006, 0.008, 0.007, 0, 0.0590, front + 0.018); box(volt, 0.0034, 0.0034, 0.0020, 0, 0.0600, front + 0.022);
  // ── the slide
  gpPart(g, 'slide', () => {
    plate(night, 0.034, [[-0.017, 0.006], [-0.017, 0.044], [0.052, 0.048], [0.074, 0.040], [0.078, 0.014], [0.070, 0.006]]);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 6; i++) box(M.black, 0.0012, 0.030, 0.0030, s * 0.0174, 0.025, 0.020 + i * 0.0072, 0.32);
      rod(deep, 0.0058, 0.054, 0.062, 0.037, s * 0.0182); box(volt, 0.0016, 0.0034, 0.010, s * 0.0188, 0.037, 0.046);   // the safety lever, with its dot
    }
    box(deep, 0.024, 0.009, 0.012, 0, 0.0505, 0.060); for (const s of [-1, 1]) box(amber, 0.0030, 0.0030, 0.0018, s * 0.0070, 0.0520, 0.0668);
  });
  // ── the frame, the big guard, and the magazine in the grip
  plate(deep, 0.030, [[-0.112, 0.008], [0.066, 0.008], [0.066, -0.014], [0.040, -0.020], [-0.050, -0.018], [-0.098, -0.006]]);
  for (const s of [-1, 1]) { box(M.black, 0.0012, 0.0050, 0.030, s * 0.0155, -0.002, -0.004, -0.12); bits.screw(s * 0.0156, -0.004, 0.030, 0.0040); }
  gpPart(g, 'magazine', () => { plate(M.steel, 0.022, [[0.046, -0.022], [0.074, -0.020], [0.108, -0.100], [0.080, -0.108]]); plate(night, 0.034, [[0.076, -0.098], [0.116, -0.087], [0.121, -0.102], [0.082, -0.114]]); });
  grip(-0.028, 0.020);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.060, 0.062), front: new THREE.Vector3(0, 0.060, front + 0.018) };
  gpFlatFaces(g);
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.027, front - 0.022); g.add(flash);
  g._flash = flash; g._kickZ = 0.022; g._greebled = true; g._handDetailed = true; g._blended = g._precisionFinish = true; g._hasDefaultAimer = true;
  // the current: a slow pulse that jumps white when it fires
  g._tick = (dt, now) => {
    const fired = flash.visible, k = 0.72 + 0.28 * Math.sin(now * 3.4);
    if (fired) volt.color.setHex(0xffffff); else volt.color.setRGB(0.37 * k, 0.94 * k, k);
    for (const m of lines) m.scale.y = fired ? 1.8 : 1;
  };
  g._calm = () => { volt.color.setHex(0x5ff0ff); for (const m of lines) m.scale.y = 1; };
  g.userData.iconView = [1, 0.28, -0.34];
  g.position.set(0.10, -0.10, -0.22);
  return g;
}

function buildShatterpoint() {
  // 💠 A revolver in fifteen pieces that hover a finger apart, held by blue lines from a core. The cylinder always turns.
  // Aiming pulls it nearly solid; a shot throws the pieces out; a reload circles six cartridges round the cylinder; a look turns it into a sculpture.
  const g = new THREE.Group();
  const metal = gpPaint(0x20262e, 260, 0xbfd8ff, { emissive: 0x05070c });
  const plate = gpPaint(0x343c48, 300, 0xdcecff, { emissive: 0x070a10 });
  const blue = gpGlow(0x4aa8ff), pale = gpGlow(0xd8f0ff);
  const brass = gpPaint(0xd2a24a, 160, 0xfff0b0);
  const parts = [];
  const piece = (cx, cy, cz, hover) => { const p = new THREE.Group(); g.add(p); const q = { p, c: new THREE.Vector3(cx, cy, cz), hover: new THREE.Vector3(...hover), rest: new THREE.Vector3(), i: parts.length }; parts.push(q); return p; };
  const barrel = piece(0, 0.034, -0.100, [0, 0.004, -0.020]);
  gpCyl(barrel, metal, 0.0095, 0.0095, 0.130, 18, 0, 0.034, -0.100); gpBox(barrel, blue, 0.0016, 0.0016, 0.110, 0, 0.0445, -0.100);
  const lug = piece(0, 0.020, -0.095, [0, -0.016, -0.008]);
  gpBox(lug, plate, 0.018, 0.012, 0.100, 0, 0.020, -0.095);
  const sight = piece(0, 0.047, -0.158, [0, 0.016, -0.014]);
  gpBox(sight, plate, 0.004, 0.008, 0.006, 0, 0.047, -0.158); gpBox(sight, blue, 0.002, 0.002, 0.002, 0, 0.052, -0.158);
  const muzzle = piece(0, 0.034, -0.166, [0, 0.002, -0.030]);
  { gpRing(muzzle, blue, 0.0108, 0.0016, [6, 20], 0, 0.034, -0.166).userData.noSmooth = true; }
  const cyl = piece(0, 0.030, -0.010, [0, 0.018, 0.002]);                              // the cylinder: its own floating piece, and it turns
  const spin = new THREE.Group(); spin.position.set(0, 0.030, -0.010); cyl.add(spin);
  { gpMesh(spin, new THREE.CylinderGeometry(0.0225, 0.0225, 0.052, 18), metal, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      gpMesh(spin, new THREE.CylinderGeometry(0.0052, 0.0052, 0.054, 10), gpGlow(0x02040a), Math.cos(a) * 0.0135, Math.sin(a) * 0.0135, 0, Math.PI / 2);
      gpMesh(spin, new THREE.BoxGeometry(0.003, 0.0035, 0.044), blue, Math.cos(a + 0.52) * 0.0228, Math.sin(a + 0.52) * 0.0228, 0, 0, 0, a + 0.52);
    } }
  const strap = piece(0, 0.056, -0.010, [0, 0.020, -0.004]);
  gpBox(strap, plate, 0.020, 0.008, 0.088, 0, 0.056, -0.010);
  const fl = piece(-0.013, 0.026, 0.024, [-0.020, 0.002, 0.004]);
  gpBox(fl, plate, 0.004, 0.044, 0.072, -0.013, 0.026, 0.024, 0, 0, 0.05); gpBox(fl, blue, 0.0016, 0.030, 0.0016, -0.0155, 0.026, 0.024);
  const fr = piece(0.013, 0.026, 0.024, [0.020, 0.002, 0.004]);
  gpBox(fr, plate, 0.004, 0.044, 0.072, 0.013, 0.026, 0.024, 0, 0, -0.05); gpBox(fr, blue, 0.0016, 0.030, 0.0016, 0.0155, 0.026, 0.024);
  const hammer = piece(0, 0.050, 0.052, [0, 0.012, 0.018]);
  gpBox(hammer, metal, 0.008, 0.020, 0.010, 0, 0.050, 0.052, -0.5);
  const trig = piece(0, -0.004, 0.012, [0, -0.018, 0.004]);
  gpBox(trig, pale, 0.005, 0.016, 0.005, 0, -0.004, 0.012, 0.25);
  const guard = piece(0, -0.006, 0.020, [0, -0.026, 0.006]);
  gpRing(guard, metal, 0.016, 0.0028, [6, 14, Math.PI * 1.05], 0, -0.004, 0.020, 0, Math.PI / 2, -0.4);
  const gl = piece(-0.011, -0.040, 0.050, [-0.020, -0.012, 0.010]);
  gpBox(gl, plate, 0.006, 0.074, 0.040, -0.011, -0.040, 0.050, 0.22);
  const gr = piece(0.011, -0.040, 0.050, [0.020, -0.012, 0.010]);
  gpBox(gr, plate, 0.006, 0.074, 0.040, 0.011, -0.040, 0.050, 0.22);
  const back = piece(0, -0.040, 0.074, [0, -0.008, 0.026]);
  gpBox(back, metal, 0.018, 0.070, 0.006, 0, -0.040, 0.074, 0.22);
  const butt = piece(0, -0.080, 0.064, [0, -0.026, 0.014]);
  gpBox(butt, metal, 0.026, 0.008, 0.034, 0, -0.080, 0.064, 0.22); gpBox(butt, blue, 0.016, 0.0016, 0.0016, 0, -0.0755, 0.080);
  const rod = piece(0.017, 0.020, -0.040, [0.018, -0.008, -0.020]);
  gpCyl(rod, pale, 0.0028, 0.0028, 0.060, 8, 0.017, 0.020, -0.040);
  const CORE = new THREE.Vector3(0, 0.030, 0.034);                                    // the energy that holds it: a bright core in the frame, and a beam to every piece
  const core = new THREE.Group(); core.userData.eqFx = true; g.add(core);
  { const bead = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 12, 10), pale); bead.position.copy(CORE); core.add(bead); }
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), gpLight(0x4aa8ff, 0.38)); halo.position.copy(CORE); core.add(halo);
  const beams = parts.map(() => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x5ab4ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    ln.frustumCulled = false; ln.userData.eqFx = true; g.add(ln); return ln;
  });
  const shells = [];                                                                  // six cartridges, only seen on a reload
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Group(); s.userData.eqFx = true; s.visible = false;
    gpMesh(s, new THREE.CylinderGeometry(0.0046, 0.0046, 0.016, 8), brass, 0, 0, 0, Math.PI / 2);
    gpMesh(s, new THREE.CylinderGeometry(0.0015, 0.0046, 0.006, 8), new THREE.MeshPhongMaterial({ color: 0xb87333, shininess: 120 }), 0, 0, -0.011, Math.PI / 2);
    g.add(s); shells.push(s);
  }
  gpDone(g, { muzzle: [0.034, -0.176], kick: 0.008, flash: _hackFlash(makeMuzzleFlash(), 0x6ac4ff) });
  const OUT = new THREE.Vector3(-0.085, 0.020, 0.020), CYL = new THREE.Vector3(0, 0.030, -0.010), ORBIT_C = new THREE.Vector3(0, 0.020, 0.006);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  let kick = 0, spinA = 0, spinTarget = 0, locked = 0, clicked = false;
  const clock = gunClock(g);
  g._tick = (dt, now, assembling) => {
    fx_vis(!assembling);
    if (assembling) { for (const q of parts) q.p.position.set(0, 0, 0); return; }
    const { t0, inspecting, reloading, shot, aim } = clock.read(dt);
    if (shot) { kick = 1; spinTarget += Math.PI / 3; }
    kick *= Math.exp(-dt * 7);
    const loose = 1 - aim * 0.88;
    // the cylinder: always turning, and it settles on a chamber when you aim
    if (aim > 0.5) { const snap = Math.round(spinA / (Math.PI / 3)) * (Math.PI / 3); spinA += (snap - spinA) * Math.min(1, dt * 14); spinTarget = snap; }
    else { spinTarget += dt * (reloading ? 4 : 1.1); spinA += (spinTarget - spinA) * Math.min(1, dt * 18); }
    spin.rotation.z = spinA;
    parts.forEach((q, i) => {
      const bob = Math.sin(now * 1.3 + i * 1.7) * 0.0022 * loose, bob2 = Math.cos(now * 1.1 + i * 2.3) * 0.0018 * loose;
      q.rest.copy(q.hover).multiplyScalar(loose); q.rest.y += bob; q.rest.x += bob2;
      q.rest.addScaledVector(q.hover, kick * 0.8);                                   // thrown outward by a shot...
      q.p.rotation.set(Math.sin(now * 0.9 + i) * 0.035 * loose, 0, Math.cos(now * 0.8 + i * 1.3) * 0.035 * loose);
      q.p.position.copy(q.rest);
    });
    barrel.position.z -= kick * 0.022; muzzle.position.z -= kick * 0.022; sight.position.z -= kick * 0.012;
    if (inspecting) {                                                               // the whole gun comes apart and orbits, then snaps back
      const f = gpHold(t0, 0.12, 0.8);
      parts.forEach((q, i) => {
        const a = i / parts.length * Math.PI * 2 + t0 * 11, r = 0.060 + (i % 3) * 0.014, tilt = 0.5 + (i % 4) * 0.25;
        tmp.set(Math.cos(a) * r, Math.sin(a) * r * Math.sin(tilt), Math.sin(a) * r * Math.cos(tilt)).add(ORBIT_C).sub(q.c);
        q.p.position.lerp(tmp, f); q.p.rotation.x += f * t0 * 9; q.p.rotation.y += f * t0 * 7;
      });
    }
    // reload: the cylinder floats out, six cartridges orbit it, then they all slide home together
    shells.forEach(s => s.visible = false);
    if (reloading) {
      const u = t0, out = gpHold(u, 0.18, 0.84);
      tmp.copy(OUT).multiplyScalar(out); cyl.position.add(tmp);
      cyl.rotation.y = 0.5 * out;
      if (u > 0.16 && u < 0.86) {
        const orbit = gpClamp((u - 0.16) / 0.1), slide = gpEase(gpClamp((u - 0.62) / 0.22));
        tmp2.copy(CYL).add(cyl.position);                                           // where the cylinder is now
        shells.forEach((s, i) => {
          const a = i / 6 * Math.PI * 2 + u * 14, rOrbit = 0.040, rCh = 0.0135;
          const r = rOrbit + (rCh - rOrbit) * slide, zOff = 0.060 * (1 - slide);
          s.position.set(tmp2.x + Math.cos(a) * r * orbit, tmp2.y + Math.sin(a) * r * orbit, tmp2.z + zOff * orbit);
          s.rotation.set(0, 0, 0); s.scale.setScalar(orbit); s.visible = true;
        });
      }
      if (u >= 0.84 && !clicked) { clicked = true; playEquipSound('snapin'); }
    } else clicked = false;
    halo.scale.setScalar(1 + 0.2 * Math.sin(now * 9) + kick * 0.6 + (inspecting || reloading ? 0.3 : 0));
    // beams: from every piece to the core; brighter the further apart they are
    beams.forEach((ln, i) => {
      const q = parts[i], pos = ln.geometry.attributes.position;
      pos.setXYZ(0, q.c.x + q.p.position.x, q.c.y + q.p.position.y, q.c.z + q.p.position.z); pos.setXYZ(1, CORE.x, CORE.y, CORE.z); pos.needsUpdate = true;
      ln.material.opacity = 0.18 + 0.4 * loose + kick * 0.3;
    });
  };
  const fx_vis = v => { core.visible = v; for (const b of beams) b.visible = v; };
  g._calm = () => { kick = 0; clicked = false; for (const q of parts) { q.p.position.set(0, 0, 0); q.p.rotation.set(0, 0, 0); } };
  return g;
}
function buildOverclockedPistol() {
  // ⚡ Polished silver, a glowing reactor in a glass tube, a tachometer that climbs as it fires, six plates that float round it.
  // Shots shuttle the plates; aiming closes them; a reload turns the magazine over; a look takes all fifteen pieces apart.
  const g = new THREE.Group();
  const silver = gpPaint(0xd9dee5, 700, 0xffffff, { emissive: 0x141a20 });
  const dark = gpPaint(0x15171b, 140, 0x7a8794);
  const gun = gpPaint(0x6c7580, 400, 0xffffff);
  const cyan = gpGlow(0x35e8ff), seamM = gpLight(0x35e8ff, 0.4);
  const glass = gpPaint(0x9fe8ff, 900, 0xffffff, { transparent: true, opacity: 0.32, depthWrite: false });
  const parts = [];
  const piece = (cx, cy, cz, hover) => { const p = new THREE.Group(); g.add(p); const q = { p, c: new THREE.Vector3(cx, cy, cz), hover: new THREE.Vector3(...hover), rest: new THREE.Vector3() }; parts.push(q); return p; };
  const slide = piece(0, 0.036, -0.008, [0, 0, 0]);                                       // the slide: a tall rear block and a front wedge that slopes away, vents cut across the top
  gpBox(slide, silver, 0.028, 0.034, 0.068, 0, 0.037, 0.030);
  gpBox(slide, silver, 0.025, 0.026, 0.096, 0, 0.0335, -0.052, 0.09);
  for (let i = 0; i < 4; i++) gpBox(slide, dark, 0.020, 0.0034, 0.0075, 0, 0.0535 - i * 0.0006, -0.026 - i * 0.017, 0.09);
  gpBox(slide, dark, 0.0296, 0.012, 0.030, 0, 0.034, 0.030);
  const barrel = piece(0, 0.032, -0.108, [0, 0, -0.004]);                                // a shrouded barrel with a ribbed brake
  gpCyl(barrel, gun, 0.0112, 0.0112, 0.032, 16, 0, 0.032, -0.108);
  for (let i = 0; i < 3; i++) gpCyl(barrel, dark, 0.0124, 0.0124, 0.0034, 16, 0, 0.032, -0.116 - i * 0.0075);
  const rotor = piece(-0.017, 0.040, 0.010, [-0.002, 0, 0]);                              // the tachometer on the left of the slide
  { gpRing(rotor, silver, 0.0125, 0.0018, [8, 24], -0.0166, 0.040, 0.010, 0, Math.PI / 2);
    gpMesh(rotor, new THREE.CylinderGeometry(0.0122, 0.0122, 0.002, 20), dark, -0.0156, 0.040, 0.010, 0, 0, Math.PI / 2); }
  const needle = gpMesh(rotor, new THREE.BoxGeometry(0.0012, 0.0100, 0.0012), cyan, -0.0176, 0.040, 0.010); needle.geometry.translate(0, 0.0045, 0);
  const frame = piece(0, 0.004, 0.000, [0, 0, 0]);
  gpBox(frame, gun, 0.025, 0.038, 0.116, 0, 0.004, 0.000); gpBox(frame, dark, 0.0262, 0.010, 0.040, 0, -0.008, -0.030);
  const grip = piece(0, -0.050, 0.030, [0, 0, 0]);
  gpPlate(grip, dark, [[0.048, -0.020], [0.052, -0.100], [0.030, -0.116], [0.000, -0.104], [0.000, -0.018]], 0.026, -0.010);
  for (let i = 0; i < 3; i++) gpBox(grip, silver, 0.0278, 0.0026, 0.016, 0, -0.040 - i * 0.022, 0.040);
  const magP = piece(0, -0.108, 0.022, [0, 0, 0]);                                       // the magazine: long, it floats out on a reload
  gpBox(magP, dark, 0.022, 0.090, 0.030, 0, -0.108, 0.022); gpBox(magP, silver, 0.025, 0.008, 0.033, 0, -0.156, 0.022); gpBox(magP, cyan, 0.0030, 0.026, 0.0014, 0.0118, -0.100, 0.022);
  const mag = magP;
  const trig = piece(0, -0.004, -0.004, [0, 0, 0]); gpBox(trig, silver, 0.005, 0.016, 0.005, 0, -0.004, -0.004, 0.25);
  const guard = piece(0, -0.004, 0.004, [0, 0, 0]);
  gpRing(guard, gun, 0.018, 0.0028, [6, 14, Math.PI * 1.05], 0, -0.012, 0.004, 0, Math.PI / 2, -0.4);
  const coreP = piece(0, 0.060, 0.034, [0, 0.003, 0]);                                    // the reactor: a glass tube standing up behind the slide, a cyan core inside, coils round it
  gpMesh(coreP, new THREE.CylinderGeometry(0.0088, 0.0088, 0.046, 16), glass, 0, 0.066, 0.034);
  const coreBall = gpMesh(coreP, new THREE.CylinderGeometry(0.0046, 0.0046, 0.036, 12), cyan, 0, 0.066, 0.034);
  for (let i = 0; i < 3; i++) gpRing(coreP, gun, 0.0102, 0.0017, [6, 18], 0, 0.054 + i * 0.012, 0.034, Math.PI / 2);
  gpCyl(coreP, dark, 0.0095, 0.0095, 0.004, 14, 0, 0.0425, 0.034, 0); gpCyl(coreP, dark, 0.0095, 0.0095, 0.004, 14, 0, 0.0895, 0.034, 0);
  const halo = gpBall(coreP, gpLight(0x35e8ff, 0.30), 0.022, 0, 0.066, 0.034, 12, 10);
  const plates = [];                                                                       // six floating plates; `out` is the way each one stands off the body
  const plate = (w, h, d, x, y, z, rx, rz, out) => {
    const p = piece(x, y, z, out.map(v => v * 0.014)); gpBox(p, silver, w, h, d, x, y, z, rx, 0, rz);
    for (let k = 0; k < 3; k++) {                                                          // brushed grooves instead of outlines
      const gx = w > 0.01 ? x : x + Math.sign(x) * (w / 2 + 0.0003), gy = w > 0.01 ? y + (h / 2) + 0.0003 : y - h * 0.3 + k * h * 0.3, gz = w > 0.01 ? z - d * 0.3 + k * d * 0.3 : z;
      gpBox(p, dark, w > 0.01 ? w * 0.7 : 0.0006, w > 0.01 ? 0.0006 : h * 0.12, w > 0.01 ? 0.003 : d * 0.7, gx, gy, gz, rx, 0, rz);
    }
    plates.push(p); return p;
  };
  plate(0.030, 0.005, 0.100, 0, 0.0625, -0.020, -0.05, 0, [0, 1, 0]);
  plate(0.004, 0.022, 0.098, -0.0185, 0.040, -0.012, 0, 0.12, [-1, 0.2, 0]);
  plate(0.004, 0.022, 0.098, 0.0185, 0.040, -0.012, 0, -0.12, [1, 0.2, 0]);
  plate(0.004, 0.028, 0.066, -0.0165, 0.004, 0.012, 0, 0.12, [-1, -0.2, 0]);
  plate(0.004, 0.028, 0.066, 0.0165, 0.004, 0.012, 0, -0.12, [1, -0.2, 0]);
  plate(0.030, 0.030, 0.005, 0, 0.032, 0.070, 0.2, 0, [0, 0.1, 1]);
  const seam = gpMesh(g, new THREE.BoxGeometry(0.0022, 0.0022, 0.130), seamM, 0, 0.0215, -0.012); seam.userData.eqFx = true;   // the narrow seam you see when aiming
  gpDone(g, { muzzle: [0.032, -0.136], kick: 0.008, flash: _hackFlash(makeMuzzleFlash(), 0x35e8ff) });
  const CEN = new THREE.Vector3(0, 0.020, 0.004), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  let kick = 0, clicked = false, shuttle = 0, rpm = 0;
  const clock = gunClock(g);
  g._tick = (dt, now, assembling) => {
    seam.visible = !assembling;
    if (assembling) { for (const q of parts) q.p.position.set(0, 0, 0); return; }
    const { t0, inspecting, reloading, fired, shot, aim } = clock.read(dt);
    if (shot) { shuttle = 1; rpm = Math.min(1, rpm + 0.12); }
    kick = fired ? 1 : kick * Math.exp(-dt * 14); shuttle *= Math.exp(-dt * 4); rpm = Math.max(0, rpm - dt * 0.35);
    let open = 1 - aim * 0.92;                                                              // how far the plates stand off the gun
    if (reloading) open = Math.max(open, t0 < 0.12 ? gpEase(t0 / 0.12) * 2.2 : t0 < 0.82 ? 2.2 : 2.2 - gpEase((t0 - 0.82) / 0.18) * 1.2);
    parts.forEach((q, i) => { q.p.position.copy(q.hover).multiplyScalar(open); q.p.rotation.set(0, 0, 0); });
    plates.forEach((p, i) => {                                                              // each plate: bobbing a little, and shuttling back and forth while it fires
      p.position.y += Math.sin(now * 1.4 + i * 1.3) * 0.0016 * open;
      p.position.z += (Math.sin(now * 38 + i * 0.9) * 0.0085 * kick + 0.012 * shuttle) * (1 - aim * 0.6);
    });
    slide.position.z += 0.010 * kick;
    if (reloading) {                                                                         // the magazine floats out, turns over 180 degrees, snaps back in
      const u = t0, drop = u < 0.12 ? 0 : u < 0.40 ? gpEase((u - 0.12) / 0.28) : u < 0.72 ? 1 : 1 - gpEase((u - 0.72) / 0.16);
      mag.position.y -= 0.085 * drop;
      mag.rotation.y = Math.PI * gpEase(gpClamp((u - 0.30) / 0.34));
      if (u >= 0.88 && !clicked) { clicked = true; playEquipSound('snapin'); }
    } else { clicked = false; mag.rotation.y = 0; }
    if (inspecting) {                                                                        // fifteen parts, turning round once, then back together
      const f = gpHold(t0, 0.14, 0.80);
      const turn = Math.PI * 2 * gpEase(gpClamp((t0 - 0.14) / 0.66));
      parts.forEach((q, i) => {
        tmp.copy(q.c).sub(CEN);
        tmp.multiplyScalar(2.6).add(new THREE.Vector3(Math.sin(i * 2.4) * 0.03, Math.cos(i * 1.9) * 0.03, Math.sin(i * 1.3) * 0.03));
        tmp2.copy(tmp).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn).add(CEN).sub(q.c);
        q.p.position.lerp(tmp2, f); q.p.rotation.y = turn * f;
      });
    }
    const pulse = 1 + 0.12 * Math.sin(now * 8) + kick * 0.7;
    coreBall.scale.set(pulse, 1, pulse); halo.scale.setScalar(pulse * 1.1);
    needle.rotation.x = -2.1 + 4.2 * Math.min(1, rpm + kick * 0.15) + Math.sin(now * 30) * 0.03 * rpm;
    seamM.opacity = 0.2 + 0.7 * aim + kick * 0.3; seam.scale.y = 1 + aim * 0.4;
  };
  g._calm = () => { kick = 0; shuttle = 0; rpm = 0; clicked = false; mag.rotation.y = 0; for (const q of parts) { q.p.position.set(0, 0, 0); q.p.rotation.set(0, 0, 0); } };
  return g;
}

function buildIronJudge() {
  // 🏭 The barrel is four steel blocks round a bar of orange energy.
  // Aiming locks them together; a shot splits them for a blink; five cartridges drop in one by one; a look unfolds a small artillery piece.
  const g = new THREE.Group();
  const black = gpPaint(0x0d0e10, 120, 0x8a8f96);
  const steel = gpPaint(0x4a5058, 160, 0xc8d0d8);
  const orange = gpGlow(0xff7a1a), hot = gpGlow(0xffd08a);
  const glow = gpLight(0xff6a10, 0.85);
  const brass = gpPaint(0xd2a24a, 160, 0xfff0b0);
  const parts = [];
  const piece = (cx, cy, cz) => { const p = new THREE.Group(); g.add(p); parts.push({ p, c: new THREE.Vector3(cx, cy, cz) }); return p; };
  const Y = 0.028;
  const frame = piece(0, 0.018, 0.025);
  gpBox(frame, black, 0.038, 0.062, 0.110, 0, 0.018, 0.025); gpBox(frame, steel, 0.030, 0.010, 0.150, 0, 0.052, 0.005);
  gpBox(frame, orange, 0.0016, 0.0016, 0.110, 0.0196, 0.036, 0.025); gpBox(frame, orange, 0.0016, 0.0016, 0.110, -0.0196, 0.036, 0.025);
  const grip = piece(0, -0.050, 0.060);
  gpPlate(grip, black, [[0.082, -0.010], [0.092, -0.100], [0.062, -0.118], [0.030, -0.102], [0.034, -0.010]], 0.032, -0.012);
  gpBox(grip, steel, 0.034, 0.010, 0.040, 0, -0.116, 0.062, 0.2);
  const hammer = piece(0, 0.058, 0.080); gpBox(hammer, steel, 0.010, 0.022, 0.012, 0, 0.058, 0.080, -0.45);
  const trig = piece(0, -0.002, 0.020); gpBox(trig, hot, 0.006, 0.018, 0.006, 0, -0.002, 0.020, 0.25);
  gpRing(trig, steel, 0.020, 0.0034, [6, 14, Math.PI * 1.05], 0, -0.014, 0.030, 0, Math.PI / 2, -0.4);
  const cylP = piece(0, Y, -0.040);                                                         // the cylinder: five chambers
  const spin = new THREE.Group(); spin.position.set(0, Y, -0.040); cylP.add(spin);
  { gpMesh(spin, new THREE.CylinderGeometry(0.028, 0.028, 0.050, 20), steel, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI / 2; gpMesh(spin, new THREE.CylinderGeometry(0.0072, 0.0072, 0.052, 10), gpGlow(0x050403), Math.cos(a) * 0.0165, Math.sin(a) * 0.0165, 0, Math.PI / 2); } }
  const segs = [];
  for (let i = 0; i < 4; i++) {                                                             // four barrel blocks
    const z = -0.100 - i * 0.054, p = piece(0, Y, z); segs.push(p);
    gpBox(p, steel, 0.034, 0.036, 0.050, 0, Y, z); gpBox(p, black, 0.036, 0.010, 0.040, 0, Y + 0.0205, z); gpBox(p, black, 0.036, 0.010, 0.040, 0, Y - 0.0205, z);
    gpBox(p, orange, 0.0018, 0.020, 0.0018, 0.0178, Y, z + 0.018); gpBox(p, orange, 0.0018, 0.020, 0.0018, -0.0178, Y, z + 0.018);
  }
  gpBox(segs[3], orange, 0.036, 0.038, 0.004, 0, Y, -0.100 - 3 * 0.054 - 0.027); gpBox(segs[3], black, 0.012, 0.012, 0.005, 0, Y, -0.100 - 3 * 0.054 - 0.0295);   // the muzzle face and its bore
  gpBox(segs[3], steel, 0.005, 0.012, 0.006, 0, Y + 0.030, -0.100 - 3 * 0.054 + 0.010);                                                                    // the front sight
  const coreP = piece(0, Y, -0.190);                                                        // the energy bar through the barrel
  const coreBar = gpMesh(coreP, new THREE.BoxGeometry(0.010, 0.010, 0.250), glow, 0, Y, -0.195);
  const coreIn = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.250), hot); coreIn.position.copy(coreBar.position); coreP.add(coreIn);
  // the artillery bits, folded away inside the gun until the inspect: two trail legs and two wheels
  const legs = [-1, 1].map(s => { const p = piece(s * 0.012, 0.000, 0.080); gpBox(p, steel, 0.008, 0.008, 0.120, s * 0.012, 0.000, 0.140); gpBox(p, black, 0.014, 0.004, 0.020, s * 0.012, -0.004, 0.204); return { p, s }; });
  const wheels = [-1, 1].map(s => { const p = piece(s * 0.030, -0.010, 0.010); const w = gpMesh(p, new THREE.CylinderGeometry(0.030, 0.030, 0.008, 18), black, s * 0.034, -0.010, 0.010, 0, 0, Math.PI / 2); const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.010, 10), orange); hub.rotation.z = Math.PI / 2; hub.position.copy(w.position); hub.position.x += s * 0.002; p.add(hub); return { p, s }; });
  const shells = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Group(); s.userData.eqFx = true; s.visible = false;
    gpMesh(s, new THREE.CylinderGeometry(0.0066, 0.0066, 0.030, 10), brass, 0, 0, 0, Math.PI / 2);
    gpMesh(s, new THREE.CylinderGeometry(0.0022, 0.0066, 0.010, 10), new THREE.MeshPhongMaterial({ color: 0xb87333, shininess: 120 }), 0, 0, -0.019, Math.PI / 2);
    g.add(s); shells.push(s);
  }
  const waves = [0, 1].map(i => { const m = gpRing(g, gpLight(i ? 0xffd08a : 0xff6a10, 0), 0.030, 0.0034, [8, 32], 0, 0, 0); m.userData.eqFx = true; m.visible = false; return m; });
  gpDone(g, { muzzle: [Y, -0.340], kick: 0.020, flash: _hackFlash(makeMuzzleFlash(), 0xff8a2a) });
  const MUZ = new THREE.Vector3(0, Y, -0.335), PIV = new THREE.Vector3(0, Y, -0.045), rot = new THREE.Matrix4(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  let fireAt = -9, clicked = 0, spinA = 0, wave = -9;
  const clock = gunClock(g, 9);
  g._tick = (dt, now, assembling) => {
    waves.forEach(w => w.visible = w.visible && !assembling);
    if (assembling) { for (const q of parts) { q.p.position.set(0, 0, 0); q.p.rotation.set(0, 0, 0); q.p.scale.set(1, 1, 1); } legs.forEach(l => l.p.visible = false); wheels.forEach(w => w.p.visible = false); return; }
    const { t0, inspecting, reloading, shot, aim } = clock.read(dt);
    if (shot) { fireAt = now; wave = now; }
    const sf = now - fireAt, split = sf < 0.05 ? sf / 0.05 : sf < 0.20 ? 1 - gpEase((sf - 0.05) / 0.15) : 0;     // opens fast, slams shut
    const idle = (1 - aim) * 1 + split * 2.4;
    segs.forEach((p, i) => {
      p.position.set(0, 0, (1.5 - i) * 0.012 * idle - aim * 0.008 + Math.sin(now * 1.2 + i) * 0.0014 * (1 - aim));
      p.rotation.set(0, 0, 0);
    });
    coreP.position.set(0, 0, -0.004 * aim); coreP.rotation.set(0, 0, 0);
    for (const q of parts) if (!segs.includes(q.p) && q.p !== coreP) { q.p.position.set(0, 0, 0); q.p.rotation.set(0, 0, 0); q.p.scale.set(1, 1, 1); }
    legs.forEach(l => l.p.visible = false); wheels.forEach(w => w.p.visible = false);
    // fire: shockwave rings from the muzzle
    const wt = now - wave;
    waves.forEach((w, i) => {
      if (wt < 0 || wt > 0.32) { w.visible = false; return; }
      const k = wt / 0.32; w.visible = true; w.position.copy(MUZ).add(tmp.set(0, 0, -0.02 - i * 0.03 - k * 0.06)); w.scale.setScalar(0.4 + k * (3.4 + i)); w.material.opacity = (1 - k) * (i ? 0.7 : 0.9);
    });
    coreBar.material.opacity = 0.7 + 0.15 * Math.sin(now * 6) + split * 0.3;
    coreBar.scale.set(1 + split * 1.2, 1 + split * 1.2, 1);
    shells.forEach(s => s.visible = false);
    if (reloading) {                                                                          // five cartridges float up over the gun, then drop into their chambers
      const u = t0, up = gpEase(gpClamp((u - 0.08) / 0.30));
      shells.forEach((s, i) => {
        const fan = (i - 2) * 0.030, hoverP = tmp.set(fan, 0.120 + Math.sin(now * 3 + i) * 0.004, -0.040 + Math.abs(i - 2) * 0.012);
        const ang = i / 5 * Math.PI * 2 + Math.PI / 2, chamber = tmp2.set(Math.cos(ang) * 0.0165, Y + Math.sin(ang) * 0.0165, -0.040);
        const drop = gpEase(gpClamp((u - 0.50 - i * 0.075) / 0.16));
        s.position.set(fan * up * (1 - drop) + chamber.x * drop, (Y + (hoverP.y - Y) * up) * (1 - drop) + chamber.y * drop, hoverP.z * (1 - drop) + (chamber.z + 0.040 * (1 - drop)) * drop);
        s.rotation.set(0, 0, 0); s.scale.setScalar(Math.max(0.0001, 1 - drop * drop)); s.visible = u > 0.06 && drop < 1;
        if (drop >= 0.98 && clicked < i + 1) { clicked = i + 1; spinA += Math.PI * 2 / 5; playEquipSound('snapin'); }
      });
    } else clicked = 0;
    spin.rotation.z += (spinA - spin.rotation.z) * Math.min(1, dt * 12);
    if (inspecting) {                                                                         // unfold into artillery, hold, fold back
      const f = gpHold(t0, 0.30, 0.70);
      const raise = 0.38 * f;
      rot.makeRotationX(raise);
      const lift = (q, extra) => { tmp.copy(q.c).sub(PIV).applyMatrix4(rot).add(PIV).sub(q.c); q.p.position.add(tmp); q.p.position.z += extra; q.p.rotation.x += raise; };
      parts.forEach(q => { if (segs.includes(q.p) || q.p === coreP || q.p === cylP) { /* barrel group raises about the cylinder */ lift(q, 0); } });
      segs.forEach((p, i) => { p.position.z += (1.5 - i) * 0.020 * f; p.position.y += 0.0; });
      legs.forEach(l => { l.p.visible = f > 0.02; l.p.position.set(l.s * 0.010 * f, -0.010 * f, -0.030 * f); l.p.rotation.set(0.9 * f, 0, l.s * 0.35 * f); });
      wheels.forEach(w => { w.p.visible = f > 0.02; w.p.scale.setScalar(Math.max(0.001, f)); w.p.position.set(w.s * 0.006 * f, -0.020 * f, 0.020 * f); });
      const tilt = Math.sin(t0 * 7) * 0.02 * f; g.rotation.z = tilt;
      grip.rotation.x = -0.6 * f; grip.position.y += 0.010 * f;
    } else g.rotation.z = 0;
  };
  g._calm = () => { fireAt = -9; wave = -9; clicked = 0; waves.forEach(w => w.visible = false); for (const q of parts) { q.p.position.set(0, 0, 0); q.p.rotation.set(0, 0, 0); } };
  return g;
}

function buildBroadside() {
  // 🏴‍☠️ A pirate ship in one hand: a bronze cannon, a wooden hull, a mast with a flag, four ports with little guns, a ship's wheel.
  // Aiming opens the ports and lowers the mast; a reload rolls a ball into the barrel; a look fires all four guns in turn.
  const g = new THREE.Group();
  const wood = gpPaint(0x4a2c17, 40, 0x6a4a2a);
  const dark = gpPaint(0x2a190d, 30, 0x3a2a1a);
  const gold = gpPaint(0xd8a836, 170, 0xfff0b0);
  const bronze = gpPaint(0x9a6a2c, 130, 0xe8c080);
  const iron = gpPaint(0x1c1d20, 100, 0x7a8088);
  const sailM = new THREE.MeshPhongMaterial({ color: 0xe8dcc0, shininess: 10 });
  const flagRed = new THREE.MeshBasicMaterial({ color: 0xc8161d, side: THREE.DoubleSide }), flagBlk = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.DoubleSide });
  const Y = 0.020;
  // hull: a long wooden body with gold rails, a keel underneath and a prow-like block at the front
  gpBox(g, wood, 0.040, 0.044, 0.150, 0, Y - 0.004, -0.020);
  gpBox(g, dark, 0.034, 0.010, 0.130, 0, Y - 0.030, -0.020);
  gpBox(g, gold, 0.044, 0.003, 0.152, 0, Y + 0.020, -0.020); gpBox(g, gold, 0.044, 0.003, 0.152, 0, Y - 0.014, -0.020);
  gpBox(g, dark, 0.030, 0.030, 0.030, 0, Y - 0.004, -0.100, 0.35, 0, 0);
  for (let i = 0; i < 3; i++) gpBox(g, gold, 0.0016, 0.034, 0.003, 0.0206, Y + 0.002, -0.070 + i * 0.048);    // gold ribs along the hull
  for (let i = 0; i < 3; i++) gpBox(g, gold, 0.0016, 0.034, 0.003, -0.0206, Y + 0.002, -0.070 + i * 0.048);
  // grip and the ship's wheel behind the trigger guard
  const grip = new THREE.Group(); g.add(grip);
  gpPlate(grip, wood, [[0.060, -0.004], [0.072, -0.090], [0.044, -0.108], [0.020, -0.094], [0.026, -0.004]], 0.030, -0.011);
  gpBox(grip, gold, 0.032, 0.004, 0.044, 0, -0.106, 0.044, 0.2);
  gpRing(g, gold, 0.018, 0.0032, [6, 14, Math.PI * 1.1], 0, -0.006, 0.010, 0, Math.PI / 2, -0.4);
  gpBox(g, gold, 0.006, 0.020, 0.006, 0, -0.012, 0.000, 0.25);                                                           // the trigger
  const wheel = new THREE.Group(); wheel.position.set(0.0, Y + 0.004, 0.070); g.add(wheel);                              // the ship's wheel, turning at the back
  { gpRing(wheel, wood, 0.020, 0.0030, [6, 18], 0, 0, 0, 0, Math.PI / 2);
    gpMesh(wheel, new THREE.CylinderGeometry(0.0060, 0.0060, 0.010, 10), gold, 0, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.0030, 0.0030), gold); const a = i / 8 * Math.PI * 2; sp.position.set(0, Math.sin(a) * 0.024, Math.cos(a) * 0.024); sp.rotation.x = -a; sp.scale.set(1, 1, 8.5); wheel.add(sp); } }
  // the main gun: a fat bronze barrel with rings, a muzzle swell, a cascabel at the back and a little front sight
  gpCyl(g, bronze, 0.0140, 0.0160, 0.150, 16, 0, Y + 0.002, -0.140);
  for (const z of [-0.075, -0.120, -0.165, -0.205]) gpCyl(g, gold, 0.0178, 0.0178, 0.005, 16, 0, Y + 0.002, z);
  gpCyl(g, bronze, 0.0185, 0.0150, 0.020, 16, 0, Y + 0.002, -0.222);
  gpCyl(g, gpGlow(0x050403), 0.0100, 0.0100, 0.004, 12, 0, Y + 0.002, -0.2325);
  gpBall(g, bronze, 0.0085, 0, Y + 0.002, -0.058, 10, 8);
  gpBox(g, iron, 0.004, 0.010, 0.006, 0, Y + 0.025, -0.215);
  // the reload ramp, a little cannonball and the dock it rolls into
  const ramp = gpBox(g, dark, 0.016, 0.003, 0.060, 0, Y + 0.0250, -0.040, -0.42);                                          // a short wooden chute sloping down toward the barrel
  const ball = gpBall(g, iron, 0.0072, 0, 0, 0, 10, 8); ball.userData.eqFx = true; ball.visible = false;
  // the mast: a pole, a yard across it, a furled sail and the flag at the top; it lowers as you aim so it is not in your way
  const mast = new THREE.Group(); mast.position.set(0, Y + 0.0225, 0.020); g.add(mast);
  const pole = gpBox(mast, wood, 0.005, 0.040, 0.005, 0, 0.020, 0), yard = gpBox(mast, wood, 0.034, 0.003, 0.003, 0, 0.030, 0), sail = gpBox(mast, sailM, 0.030, 0.012, 0.0016, 0, 0.0235, 0.0016);
  const flagG = new THREE.Group(); mast.add(flagG);
  const flagGeo = new THREE.PlaneGeometry(0.030, 0.019, 6, 1), flagBase = Array.from(flagGeo.attributes.position.array);
  { gpMesh(flagG, flagGeo, flagRed, 0.0155);
    const skull = gpMesh(flagG, new THREE.PlaneGeometry(0.0075, 0.0075), flagBlk, 0.0155, 0.0014, 0.0007);
    const bone = gpMesh(flagG, new THREE.PlaneGeometry(0.014, 0.0022), flagBlk, 0.0155, -0.0044, 0.0007, 0, 0, 0.5); flagG.userData.skull = skull; flagG.userData.bone = bone; }
  // four ports: a hinged cover and a tiny gun behind each (two a side)
  const ports = [];
  for (const s of [-1, 1]) for (const z of [-0.062, -0.0]) {
    const cover = new THREE.Group(); cover.position.set(s * 0.0212, Y + 0.0100, z - 0.000); g.add(cover);
    gpBox(cover, dark, 0.0020, 0.018, 0.022, s * 0.0008, -0.0090, 0); gpBox(cover, gold, 0.0022, 0.003, 0.022, s * 0.0008, -0.0170, 0);
    const gun = new THREE.Group(); gun.position.set(s * 0.0170, Y - 0.0000, z); g.add(gun);
    gpCyl(gun, bronze, 0.0042, 0.0050, 0.020, 10, s * 0.0040, 0, 0, Math.PI / 2, Math.PI / 2);
    gpCyl(gun, gold, 0.0058, 0.0058, 0.003, 10, s * 0.0138, 0, 0, Math.PI / 2, Math.PI / 2);
    gpCyl(gun, gpGlow(0x050403), 0.0030, 0.0030, 0.002, 8, s * 0.0152, 0, 0, Math.PI / 2, Math.PI / 2);
    ports.push({ s, z, cover, gun, fired: -9, doing: false, open: 0 });
  }
  // two hull wings that unfold on the inspect
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.0200, Y - 0.0190, -0.020); g.add(w); gpBox(w, wood, 0.012, 0.004, 0.140, s * 0.0060, 0, 0); gpBox(w, gold, 0.012, 0.0016, 0.142, s * 0.0060, -0.0028, 0); return { w, s }; });
  // smoke puffs and the glow of each little gun, all pooled
  const smoke = gpPuffs(g, 10, { color: 0xcfcfd2, r: 0.010, rise: 0.02, from: 0.5, grow: 1.7, opacity: 0.7 }), { puff } = smoke;
  gpDone(g, { muzzle: [Y + 0.002, -0.262], kick: 0.016, flash: _hackFlash(makeMuzzleFlash(), 0xffa23a) });
  let fireAt = -9, closedClick = 0, clickedN = 0, wheelA = 0, mastS = 1;
  const clock = gunClock(g, 9);
  g._tick = (dt, now, assembling) => {
    if (assembling) { smoke.clear(); ball.visible = false; return; }
    const { t0, inspecting, reloading, shot, aim } = clock.read(dt);
    if (shot) { fireAt = now; puff(0, Y + 0.002, -0.250, 0, 0.004, -0.030, 1.6, now); puff(0.004, Y + 0.004, -0.245, 0.01, 0.01, -0.012, 1.1, now); ports.forEach(p => { p.fired = now; }); }
    const sf = now - fireAt, kick = sf < 0.06 ? sf / 0.06 : sf < 0.42 ? 1 - gpEase((sf - 0.06) / 0.36) : 0;
    // inspect envelope: up, hold through the four broadsides, down
    const f = inspecting ? (gpHold(t0, 0.20, 0.82)) : 0;
    // reload: the covers swing shut halfway through, the ball rolls in first
    const open = inspecting ? f : reloading ? Math.max(aim, gpEase(gpClamp(t0 / 0.20))) * (1 - gpEase(gpClamp((t0 - 0.25) / 0.35))) : aim;
    // ports: cover swings out by `open`; the little gun slides out behind it; each recoils on a shot
    ports.forEach((p, i) => {
      const sp = now - p.fired, rec = sp < 0.04 ? sp / 0.04 : sp < 0.30 ? 1 - gpEase((sp - 0.04) / 0.26) : 0;
      const o = open;
      const slotK = inspecting ? (t0 - (0.26 + i * 0.105)) / 0.105 : -1;                                            // the broadside: four guns, one after another
      if (slotK >= 0 && slotK < 1) {
        if (!p.doing) { p.doing = true; puff(p.s * 0.020, Y + 0.002, p.z, p.s * 0.030, 0.012, 0, 2.0, now); puff(p.s * 0.026, Y + 0.006, p.z + 0.004, p.s * 0.018, 0.02, 0.006, 1.4, now); p.fired = now; try { playSoundEvent('explosion', { position: camera.position.clone(), volume: 0.16, minGap: 0 }); } catch (e) {} }
      } else p.doing = false;
      p.cover.rotation.z = p.s * 1.35 * o;
      p.gun.position.set(p.s * (0.0170 + 0.0075 * o * (inspecting ? 1.4 : 1) - 0.0060 * rec), Y, p.z);
      p.cover.visible = true;
    });
    // hull wings, mast and flag
    wings.forEach(w => { w.w.rotation.z = -w.s * 0.50 * f; w.w.position.x = w.s * (0.0200 + 0.010 * f); });
    const mTarget = inspecting ? 1.0 + 0.7 * f : 1 - 0.62 * aim;
    mastS += (mTarget - mastS) * Math.min(1, dt * 10);
    pole.scale.y = mastS; pole.position.y = 0.020 * mastS; yard.position.y = 0.030 * mastS; sail.position.y = 0.0235 * mastS; sail.scale.y = 0.6 + 0.4 * mastS;
    flagG.position.set(0.0010, 0.0345 * mastS, 0);
    { const pa = flagGeo.attributes.position; for (let v = 0; v < pa.count; v++) { const bx = flagBase[v * 3]; const wave = (bx + 0.015) / 0.030; pa.setZ(v, Math.sin(now * 7 - bx * 120) * 0.0035 * wave * (0.6 + 0.4 * (1 - aim))); } pa.needsUpdate = true; }
    flagG.userData.skull.position.z = 0.0007 + Math.sin(now * 7) * 0.0035 * 0.5; flagG.userData.bone.position.z = flagG.userData.skull.position.z;
    // rocking: the whole ship floats, tips back when it fires; the wheel turns with the sway
    const sway = Math.sin(now * 1.6) * (1 - aim * 0.7);
    g.rotation.x = -kick * 0.06 + Math.sin(now * 1.1) * 0.012 * (1 - aim);
    g.rotation.z = sway * 0.028 + (inspecting ? Math.sin(now * 5) * 0.02 * f : 0);
    wheelA += (sway * 0.4 + kick * 0.9 - wheelA) * Math.min(1, dt * 6); wheel.rotation.x = wheelA * 2.2 + (reloading ? t0 * 6 : 0);
    // reload: the ball rolls down the chute and drops into the barrel
    ball.visible = false;
    if (reloading) {
      const u = gpClamp((t0 - 0.06) / 0.34);
      if (t0 > 0.06 && t0 < 0.46) {
        ball.visible = true; const along = gpEase(u);
        ball.position.set(0, Y + 0.0340 - along * 0.012 - gpEase(gpClamp((u - 0.78) / 0.22)) * 0.013, -0.060 + along * -0.0200 - gpEase(gpClamp((u - 0.70) / 0.30)) * 0.0090);
        if (u > 0.98 && closedClick === 0) { closedClick = 1; playEquipSound('snapin'); }
      }
      const nClick = t0 < 0.45 ? 0 : Math.min(4, Math.floor((t0 - 0.45) / 0.07) + 1);                                // the covers close with a row of clicks
      if (nClick > clickedN) { clickedN = nClick; playEquipSound('snapin'); }
    } else { closedClick = 0; clickedN = 0; }
    smoke.tick(now);
  };
  g._calm = () => { fireAt = -9; closedClick = 0; clickedN = 0; smoke.clear(); ball.visible = false; ports.forEach(p => { p.fired = -9; p.doing = false; }); g.rotation.x = 0; g.rotation.z = 0; };
  return g;
}

function buildDeadlock() {
  // ☠️ The Vector with two armoured housings over six heat sinks. They slide out as you hold the trigger.
  // fire: hotter and wider, steam when it is hot · reload: both housings open, steam, new magazine, shut · look: an alarm, four clamps, a cloud, cold again
  const g = new THREE.Group();
  const rig = new THREE.Group(); g.add(rig);
  const blk = gpPaint(0x15161a, 50, 0x4a4e58, { flatShading: true });
  const gun = gpPaint(0x3a3e46, 110, 0xa8b0bc, { flatShading: true });
  const steel = gpPaint(0x8a909a, 150, 0xe8eef6, { flatShading: true });
  const warn = gpPaint(0xb01c14, 90, 0xff9a8a, { flatShading: true });
  const barrelM = gpPaint(0x3a3e46, 120, 0xc0c8d4, { emissive: 0x000000 });
  const sinkMats = Array.from({ length: 6 }, () => gpGlow(0x2a0a08));
  const box = (m, w, h, d, x, y, z, parent = rig, rx = 0, ry = 0, rz = 0) => gpBox(parent, m, w, h, d, x, y, z, rx, ry, rz);
  const Y0 = 0.010;                                                              // the barrel's height
  // ── the Vector's chassis, grip, magazine and stock ──
  gpPlate(rig, blk, [
    [-0.170, 0.008], [-0.156, 0.030], [-0.030, 0.030], [-0.020, 0.040], [0.096, 0.040],
    [0.108, 0.020], [0.150, 0.018], [0.150, -0.014], [0.104, -0.018], [0.096, -0.048],
    [0.030, -0.052], [0.016, -0.020], [-0.030, -0.018], [-0.040, -0.006], [-0.164, -0.006],
  ], 0.030, 0);
  box(gun, 0.034, 0.008, 0.230, 0, 0.040, -0.030); box(steel, 0.020, 0.004, 0.236, 0, 0.0465, -0.028);
  for (let i = 0; i < 9; i++) box(blk, 0.022, 0.003, 0.006, 0, 0.0495, -0.130 + i * 0.026);                  // rail teeth
  gpPlate(rig, gun, [[-0.130, 0.030], [0.060, 0.034], [0.108, 0.020], [0.108, -0.010], [0.050, -0.016], [-0.130, -0.002]], 0.004, 0.0172);
  gpPlate(rig, gun, [[-0.130, 0.030], [0.060, 0.034], [0.108, 0.020], [0.108, -0.010], [0.050, -0.016], [-0.130, -0.002]], 0.004, -0.0172);
  gpPlate(rig, blk, [[0.078, -0.020], [0.100, -0.042], [0.102, -0.098], [0.078, -0.108], [0.058, -0.056], [0.056, -0.024]], 0.028, 0);
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) box(gun, 0.002, 0.006, 0.014, sd * 0.0148, -0.050 - i * 0.016, 0.082 + i * 0.002);
  gpRing(rig, gun, 0.019, 0.0034, [4, 8, Math.PI * 1.05], 0, -0.032, 0.030, 0, Math.PI / 2, -0.4);
  box(warn, 0.005, 0.015, 0.005, 0, -0.024, 0.030, rig, 0.2);
  box(blk, 0.026, 0.024, 0.038, 0, -0.026, -0.006);
  const magG = new THREE.Group(); const magHome = new THREE.Vector3(0, -0.086, -0.006); magG.position.copy(magHome); rig.add(magG);
  box(gun, 0.022, 0.110, 0.034, 0, 0, 0, magG); box(warn, 0.024, 0.010, 0.036, 0, -0.060, 0, magG);
  for (let i = 0; i < 3; i++) box(blk, 0.023, 0.004, 0.010, 0, 0.034 - i * 0.026, 0, magG);
  for (const x of [-0.014, 0.014]) box(gun, 0.006, 0.006, 0.110, x, 0.010, 0.196);
  box(blk, 0.040, 0.044, 0.012, 0, 0.006, 0.252, rig, 0.08); box(warn, 0.040, 0.008, 0.014, 0, 0.026, 0.250, rig, 0.08);
  // ── the barrel and the muzzle ──
  const barrel = gpCyl(rig, barrelM, 0.0078, 0.0078, 0.150, 10, 0, Y0, -0.190);
  gpCyl(rig, gun, 0.0120, 0.0120, 0.016, 10, 0, Y0, -0.262); gpCyl(rig, blk, 0.0128, 0.0128, 0.010, 10, 0, Y0, -0.274);
  box(steel, 0.004, 0.010, 0.006, 0, 0.0235, -0.255);                            // the front sight
  // ── the heat exchanger: two housings, each a cover and a rack of three fins, above and below the barrel ──
  const sinks = [], covers = [];
  for (const up of [1, -1]) {
    const cover = new THREE.Group(); rig.add(cover); cover.userData.up = up; covers.push(cover);
    box(gun, 0.034, 0.004, 0.100, 0, up * 0.0285, -0.150, cover);                                            // the lid
    for (const sd of [-1, 1]) { box(blk, 0.003, 0.016, 0.100, sd * 0.0155, up * 0.0215, -0.150, cover); }       // the skirts that hide the fins
    box(steel, 0.036, 0.003, 0.006, 0, up * 0.0285, -0.098, cover); box(steel, 0.036, 0.003, 0.006, 0, up * 0.0285, -0.202, cover);
    for (let k = 0; k < 3; k++) {                                                                              // three glowing fins under it, on the barrel itself
      const m = sinkMats[(up > 0 ? 0 : 3) + k];
      box(m, 0.022, 0.012, 0.0032, 0, up * 0.0165, -0.118 - k * 0.032);
      box(blk, 0.026, 0.012, 0.0040, 0, up * 0.0165, -0.1315 - k * 0.032);
      sinks.push(m);
    }
  }
  // four clamps: each a pair of half-rings hinged at one side, open until they lock round the barrel
  const clamps = [];
  for (let i = 0; i < 4; i++) {
    const z = -0.126 - i * 0.034, pair = [];
    for (const half of [1, -1]) {
      const hinge = new THREE.Group(); hinge.position.set(0.0150, Y0, z); rig.add(hinge);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.0150, 0.0030, 5, 10, Math.PI), steel); arc.position.set(-0.0150, 0, 0);
      if (half < 0) arc.rotation.z = Math.PI; hinge.add(arc);
      hinge.rotation.z = half * 1.35; hinge.visible = false; pair.push({ hinge, half });
    }
    clamps.push(pair);
  }
  // the readout on the receiver
  const readout = gpReadout(160, 48, 0.056, 0.0168), { screen } = readout;
  screen.rotation.set(-0.35, 0, 0); screen.position.set(0, 0.0545, 0.040); rig.add(screen);
  let shown = '';
  const paint = (l1, l2, col) => {
    if (shown === l1 + l2 + col) return; shown = l1 + l2 + col;
    gpPaintLines(readout, 160, 48, l2 ? [[l1, 15], [l2, 35]] : [[l1, 24]], 'bold 18px monospace', col, 'rgba(20,0,0,0.78)');
  };
  paint('DEADLOCK', '', '#ff3a1a');
  // receiver covers that slide back at the equip
  const lids = [-1, 1].map(s => { const l = new THREE.Group(); rig.add(l); box(warn, 0.003, 0.020, 0.070, s * 0.0185, 0.018, -0.040, l); box(blk, 0.0034, 0.004, 0.070, s * 0.0185, 0.030, -0.040, l); return l; });
  // steam, pooled
  const steam = gpPuffs(g, 28, { color: 0xe4e8ee, r: 0.008, sides: [7, 5], rise: 0.03, from: 0.6, grow: 2.4, opacity: 0.6 }), { puff } = steam;
  gpDone(g, { muzzle: [Y0, -0.300], kick: 0.008, flash: _hackFlash(makeMuzzleFlash(), 0xff6a2a) });
  gpFlatFaces(g);
  const cCold = new THREE.Color(0x2a0a08), cRed = new THREE.Color(0xff2a10), cHot = new THREE.Color(0xffa840), tmp = new THREE.Color(), orange = new THREE.Color(0xff6a10);
  let heat = 0, ext = 0, shots = 0, pulse = 0, steamAt = 0, readyAt = -9, wasAssembling = true, tPrev = -1, ev = {}, shake = 0;
  const reset = () => { heat = 0; ext = 0; pulse = 0; shots = 0; ev = {}; shake = 0; steam.clear(); clamps.forEach(c => c.forEach(h => { h.hinge.visible = false; })); rig.rotation.set(0, 0, 0); rig.position.set(0, 0, 0); magG.position.copy(magHome); magG.rotation.set(0, 0, 0); magG.visible = true; barrelM.emissive.setHex(0x000000); };
  const alarm = () => { try { const ctx = getAudioCtx(); if (!ctx) return; for (let i = 0; i < 3; i++) playTone(ctx, ctx.currentTime + i * 0.2, 0.15, ctx.destination, 900, 640, 0.05, 'square'); } catch (e) {} };
  g._calm = reset;
  const clock = gunClock(g);
  g._tick = (dt, now, assembling) => {
    if (assembling) { reset(); wasAssembling = true; return; }
    if (wasAssembling) { wasAssembling = false; readyAt = now; paint('DEADLOCK', '// READY', '#ff3a1a'); }
    const { t0, inspecting, reloading, shot } = clock.read(dt);
    if (shot) { shots++; heat = Math.min(1, heat + 0.07); if (shots % 3 === 0) pulse = 1; }
    heat = Math.max(0, heat - dt * 0.30); pulse = Math.max(0, pulse - dt * 4);
    // ready: the lids slide back and the housings part a touch
    const rk = now - readyAt, ready = rk >= 0 && rk < 1.4 ? Math.sin(Math.min(1, rk / 1.4) * Math.PI) : 0;
    if (rk >= 1.4 && !inspecting) paint('DEADLOCK', '', '#ff3a1a');
    lids.forEach((l, i) => { l.position.z = 0.030 * ready; });
    let extT = heat > 0.02 ? 0.15 + 0.85 * heat : 0.3 * ready, glow = heat * 0.8 + pulse * 0.3 + ready * 0.25, barrelHeat = Math.max(0, heat - 0.3) * 0.5;
    let roll = 0, pitch = 0;
    shake = 0;
    if (reloading) {
      extT = gpSpan(0.04, 0.20, t0) * (1 - gpSpan(0.80, 0.88, t0)); glow = gpSpan(0.04, 0.20, t0) * (1 - gpSpan(0.62, 0.84, t0));
      if (!ev.rvent && t0 > 0.16) { ev.rvent = 1; playEquipSound('whoosh'); for (let k = 0; k < 8; k++) puff((k % 2 ? 1 : -1) * 0.022, Y0 + (k % 4 - 1.5) * 0.010, -0.120 - (k >> 1) * 0.025, (k % 2 ? 1 : -1) * 0.07, 0.01, -0.01, 1.4, now); }
      if (!ev.rlock && t0 > 0.58) { ev.rlock = 1; playEquipSound('snapin'); }
      if (!ev.rshut && t0 > 0.86) { ev.rshut = 1; playEquipSound('slam'); }
      const d = gpSpan(0.10, 0.30, t0), r = gpSpan(0.44, 0.62, t0);
      if (t0 < 0.44) { magG.position.set(magHome.x, magHome.y - 0.20 * d * d, magHome.z + 0.012 * d); magG.rotation.x = -0.5 * d; magG.visible = d < 0.97; }
      else { magG.position.copy(magHome); magG.position.y -= 0.14 * (1 - r); magG.rotation.x = 0; magG.visible = true; }
    } else if (!inspecting) { magG.position.copy(magHome); magG.rotation.x = 0; magG.visible = true; if (t0 < 0) { ev = {}; } }
    if (inspecting) {
      const t = t0;
      roll = 1.25 * gpSpan(0.0, 0.10, t) * (1 - gpSpan(0.88, 0.95, t)); pitch = 0.15 * gpSpan(0, 0.10, t) * (1 - gpSpan(0.88, 0.95, t));
      if (!ev.alarm && t > 0.10) { ev.alarm = 1; alarm(); }
      if (t > 0.10 && t < 0.58) paint('WARNING:', 'THERMAL FAILURE', (Math.floor(now * 6) % 2) ? '#ff2a1a' : '#ffb0a0');
      extT = gpSpan(0.14, 0.19, t) * (1 - gpSpan(0.84, 0.92, t));
      glow = 0.4 + 0.6 * gpSpan(0.14, 0.26, t) * (1 - gpSpan(0.60, 0.84, t));
      barrelHeat = gpSpan(0.14, 0.30, t) * (1 - gpSpan(0.60, 0.82, t));
      clamps.forEach((pair, i) => {
        const closeAt = 0.30 + i * 0.065, openAt = 0.82 + i * 0.012;
        const c = gpSpan(closeAt, closeAt + 0.04, t) * (1 - gpSpan(openAt, openAt + 0.05, t));
        pair.forEach(h => { h.hinge.visible = t > 0.28 && t < 0.92; h.hinge.rotation.z = h.half * 1.35 * (1 - c); });
        if (!ev['c' + i] && t > closeAt + 0.03) { ev['c' + i] = 1; playEquipSound('slam'); }
      });
      if (!ev.cloud && t > 0.58) { ev.cloud = 1; playEquipSound('whoosh'); for (let k = 0; k < 14; k++) puff((Math.random() - 0.5) * 0.05, Y0 + Math.random() * 0.03, -0.120 - Math.random() * 0.12, (Math.random() - 0.5) * 0.05, 0.03 + Math.random() * 0.03, (Math.random() - 0.5) * 0.04, 2.2, now); }
      if (t > 0.58 && t < 0.88) paint('CORE TEMPERATURE:', 'STABLE', '#39ff8a');
      shake = gpSpan(0.90, 0.93, t) * (1 - gpSpan(0.95, 0.98, t));
      if (!ev.last && t > 0.96) { ev.last = 1; puff(0, Y0 + 0.01, -0.282, 0, 0.02, -0.02, 0.9, now); }
    } else clamps.forEach(c => c.forEach(h => { h.hinge.visible = false; }));
    ext += (extT - ext) * Math.min(1, dt * (extT > ext ? (reloading || inspecting ? 20 : 3.2) : (reloading || inspecting ? 16 : 0.9)));
    covers.forEach(c => { c.position.y = c.userData.up * 0.020 * ext; });
    // glow: the six sinks run cold -> red -> hot orange; the barrel goes orange when it is truly hot
    const gk = gpClamp(glow);
    sinkMats.forEach((m, i) => { const k = gpClamp(gk * (0.85 + 0.15 * Math.sin(now * 9 + i))); if (k < 0.5) m.color.copy(cCold).lerp(cRed, k * 2); else m.color.copy(cRed).lerp(cHot, (k - 0.5) * 2); });
    tmp.copy(orange).multiplyScalar(gpClamp(barrelHeat)); barrelM.emissive.copy(tmp);
    // steam when it is running hot
    if (!inspecting && !reloading && heat > 0.5 && now > steamAt) { steamAt = now + 0.11; const sd = Math.random() < 0.5 ? -1 : 1; puff(sd * 0.020, Y0 + (Math.random() - 0.5) * 0.04, -0.140 - Math.random() * 0.05, sd * 0.05, 0.02, -0.01, 0.9, now); }
    steam.tick(now);
    rig.rotation.z = -roll + shake * Math.sin(now * 42) * 0.07; rig.rotation.x = -pitch + shake * Math.sin(now * 37) * 0.04;
  };
  return g;
}

function buildPhantomCircuit() {
  // 👻 The Mauser in graphite plates, six strips round the barrel over a cyan core.
  // fire: a pulse runs back along the strips · reload: they part · look: it fades to an outline and comes back from the grip (never invisible in play)
  const g = new THREE.Group();
  const rig = new THREE.Group(); g.add(rig);
  const gr = gpFinish(0x2a2d33, 0.42, 0.60, 'steel'), dk = gpFinish(0x15171b, 0.50, 0.55, 'steel'), grip = gpFinish(0x1b1d21, 0.60, 0.25, 'steel');
  const steel = GUN_MATS.steel(), bright = GUN_MATS.bright(), inner = GUN_MATS.inner();
  const cyanDim = new THREE.Color(0x07323a), cyanHot = new THREE.Color(0x40f0ff);
  const coreM = new THREE.MeshBasicMaterial({ color: 0x07323a, toneMapped: false });
  const segMats = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ color: 0x0b5560, toneMapped: false }));
  const inlayM = new THREE.MeshBasicMaterial({ color: 0x1fc8d8, toneMapped: false });
  const BY = 0.024, BZ = -0.172;                                                                   // the barrel's height, and the middle of the stretch the strips ring
  // ── the C96: frame, bolt housing, integral magazine ahead of the trigger, stepped barrel, tangent sight, broomhandle grip ──
  gpBox(rig, dk, 0.028, 0.044, 0.140, 0, 0.018, -0.030);
  gpBox(rig, gr, 0.032, 0.034, 0.090, 0, 0.024, 0.036);
  gpBox(rig, inner, 0.033, 0.006, 0.076, 0, 0.040, 0.036);
  for (let i = 0; i < 6; i++) gpBox(rig, inner, 0.034, 0.024, 0.004, 0, 0.024, 0.052 + i * 0.008);
  gpBox(rig, bright, 0.014, 0.016, 0.014, 0, 0.024, 0.088);
  gpBox(rig, dk, 0.026, 0.056, 0.056, 0, -0.024, -0.056);
  for (let i = 0; i < 4; i++) gpBox(rig, inner, 0.027, 0.004, 0.048, 0, -0.006 - i * 0.014, -0.056);
  gpBox(rig, gr, 0.028, 0.010, 0.058, 0, -0.056, -0.056);
  gpCyl(rig, dk, 0.0130, 0.0130, 0.050, 14, 0, BY, -0.122);
  gpCyl(rig, dk, 0.0098, 0.0098, 0.100, 14, 0, BY, -0.196);
  gpCyl(rig, gr, 0.0115, 0.0115, 0.012, 14, 0, BY, -0.242);
  gpCyl(rig, inner, 0.0058, 0.0058, 0.010, 12, 0, BY, -0.248);
  gpBox(rig, bright, 0.004, 0.012, 0.006, 0, 0.040, -0.238);
  gpBox(rig, gr, 0.018, 0.012, 0.040, 0, 0.046, -0.062);
  gpBox(rig, gr, 0.010, 0.026, 0.008, 0, 0.062, -0.048);
  for (let i = 0; i < 3; i++) gpBox(rig, inner, 0.012, 0.004, 0.010, 0, 0.054 + i * 0.010, -0.048);
  gpPlate(rig, grip, [[0.040, -0.006], [0.070, -0.020], [0.074, -0.092], [0.044, -0.106], [0.020, -0.048], [0.018, -0.010]], 0.036, 0);
  for (let i = 0; i < 5; i++) gpBox(rig, inner, 0.038, 0.004, 0.026, 0, -0.024 - i * 0.016, 0.036 + i * 0.006, 0.28);
  gpBox(rig, inlayM, 0.0385, 0.0025, 0.018, 0, -0.092, 0.044, 0.28);                                // a cyan inlay in the grip
  gpBox(rig, gr, 0.024, 0.012, 0.028, 0, -0.104, 0.058, 0.24);
  gpBox(rig, bright, 0.012, 0.020, 0.014, 0, 0.048, 0.086, -0.40);
  gpRing(rig, gr, 0.017, 0.0032, [6, 12, Math.PI * 1.05], 0, -0.016, 0.006, 0, Math.PI / 2, -0.4);
  gpBox(rig, bright, 0.005, 0.014, 0.005, 0, -0.008, 0.006, 0.2);
  // ── the interlocking graphite plates over the upper receiver ──
  for (let i = 0; i < 4; i++) gpBox(rig, gr, 0.035, 0.0045, 0.030, 0, 0.0425 + (i % 2) * 0.0016, 0.014 + i * 0.026, 0.05 * (i % 2 ? 1 : -1));
  for (const s of [-1, 1]) { gpBox(rig, gr, 0.0035, 0.030, 0.052, s * 0.0178, 0.024, 0.026); gpBox(rig, gr, 0.0035, 0.026, 0.040, s * 0.0178, 0.022, 0.070, 0, 0, s * 0.06); gpBox(rig, inlayM, 0.0038, 0.0025, 0.030, s * 0.0180, 0.034, 0.048); }
  // ── the cloaking core inside the strips, and the six strips round it ──
  const core = gpMesh(rig, new THREE.CylinderGeometry(0.0108, 0.0108, 0.104, 12), coreM, 0, BY, BZ, Math.PI / 2);
  const strips = new THREE.Group(); strips.position.set(0, BY, BZ); rig.add(strips);
  const stripList = [];
  for (let k = 0; k < 6; k++) {
    const arm = new THREE.Group(); arm.rotation.z = k * Math.PI / 3 + Math.PI / 6; strips.add(arm);
    const plate = gpBox(arm, k % 2 ? dk : gr, 0.0085, 0.0034, 0.108, 0, 0.0142, 0);
    for (let i = 0; i < 4; i++) gpBox(arm, segMats[i], 0.0042, 0.0010, 0.018, 0, 0.0162, -0.040 + i * 0.027);                      // four cyan segments, muzzle first
    gpBox(arm, bright, 0.0092, 0.0018, 0.004, 0, 0.0160, -0.052);
    stripList.push({ arm, plate, k });
  }
  // ── the readout, a ring that carries the idle distortion, and the scan wave ──
  const readout = gpReadout(192, 40, 0.060, 0.0125, { toneMapped: false }), { screen } = readout;
  screen.rotation.set(-0.45, 0, 0); screen.position.set(0, 0.083, 0.010); screen.visible = false; screen.userData.eqFx = true; g.add(screen);
  let shown = '';
  const paint = (text, col) => {
    if (shown === text + col) return; shown = text + col;
    gpPaintLines(readout, 192, 40, [[text, 21]], 'bold 15px monospace', col, 'rgba(0,18,24,0.80)');
  };
  const ring = gpRing(g, gpGlow(0x70f6ff, 0, { depthWrite: false, toneMapped: false }), 0.0158, 0.0007, [5, 18], 0, BY, -0.10); ring.userData.eqFx = true; ring.visible = false;
  const wave = gpMesh(g, new THREE.BoxGeometry(0.060, 0.070, 0.0022), gpLight(0x70f6ff, 0.5, { toneMapped: false, side: THREE.DoubleSide })); wave.userData.eqFx = true; wave.visible = false;
  // ── the ghost: every solid piece gets a faint cyan outline for the moment it is not there ──
  const solids = [];
  rig.traverse(o => { if (o.isMesh && o !== core) solids.push(o); });
  const ghosts = solids.map(m => {
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 35), new THREE.LineBasicMaterial({ color: 0x40f0ff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
    l.position.copy(m.position); l.quaternion.copy(m.quaternion); l.scale.copy(m.scale); l.visible = false; l.userData.eqFx = true; m.parent.add(l); return l;
  });
  const order = solids.map((m, i) => ({ i, z: m.position.z + (m.parent !== rig ? m.parent.position.z : 0) })).sort((a, b) => b.z - a.z);      // grip first, muzzle last
  const rank = new Array(solids.length); order.forEach((o, r) => { rank[o.i] = r / Math.max(1, solids.length - 1); });
  gpDone(g, { muzzle: [BY, -0.264], kick: 0.016, flash: _hackFlash(makeMuzzleFlash(), 0x40f0ff), held: HELD_PISTOL });
  gpFlatFaces(g);
  // ── motion ──
  const tmp = new THREE.Color();
  let wasAssembling = true, readyAt = -9, pulseAt = -9, ringAt = -9, nextRing = 0, glitchUntil = 0, ev = {}, wasVanished = false;
  const click = n => { playEquipSound(n); };
  const showAll = () => { solids.forEach(m => { m.visible = true; }); ghosts.forEach(l => { l.visible = false; }); wave.visible = false; };
  const reset = () => { ev = {}; wasVanished = false; showAll(); rig.rotation.set(0, 0, 0); screen.visible = false; ring.visible = false; strips.visible = true; stripList.forEach(s => { s.arm.position.set(0, 0, 0); s.plate.position.y = 0.0142; }); coreM.color.copy(cyanDim); segMats.forEach(m => m.color.setHex(0x0b5560)); };
  g._calm = reset;
  const clock = gunClock(g);
  g._tick = (dt, now, assembling) => {
    if (assembling) { reset(); strips.visible = false; wasAssembling = true; return; }
    if (wasAssembling) { wasAssembling = false; readyAt = now; ev = {}; strips.visible = true; click('whoosh'); nextRing = now + 2.5; }
    const { t0, inspecting, reloading, shot } = clock.read(dt);
    if (shot) pulseAt = now;
    let open = 0, scan = -1, core2 = 0.18, roll = 0, vanish = false;
    // equip: the strips slide in from out ahead of the barrel, one after another, each clicking home
    const rk = now - readyAt;
    const slide = i => 1 - gpSpan(0.05 * i, 0.05 * i + 0.34, rk / 0.9);
    if (rk >= 0 && rk < 1.4) { stripList.forEach((s, i) => { s.arm.position.z = -0.085 * slide(i); if (!ev['s' + i] && rk / 0.9 > 0.05 * i + 0.34) { ev['s' + i] = 1; click(i === 5 ? 'clack' : 'click'); } }); core2 = 0.18 + 0.5 * (1 - gpSpan(0.3, 1.1, rk)); }
    else stripList.forEach(s => { s.arm.position.z = 0; });
    if (reloading) {
      open = gpSpan(0.06, 0.22, t0) * (1 - gpSpan(0.60, 0.78, t0)); core2 = 0.2 + 0.8 * open;
      stripList.forEach((s, i) => { if (!ev['r' + i] && t0 > 0.64 + i * 0.02) { ev['r' + i] = 1; click('click'); } });
    } else if (!inspecting && t0 < 0) { for (const k in ev) if (k[0] === 'r') delete ev[k]; }
    if (inspecting) {
      const t = t0;
      roll = 1.30 * gpSpan(0.0, 0.10, t) * (1 - gpSpan(0.90, 0.97, t));
      open = 0.5 * gpSpan(0.12, 0.22, t) * (1 - gpSpan(0.90, 0.96, t));
      if (t > 0.22 && t < 0.48) scan = (t - 0.22) / 0.26;
      vanish = t > 0.50 && t < 0.88;
      core2 = 0.3 + 0.5 * gpSpan(0.12, 0.30, t) * (1 - gpSpan(0.46, 0.52, t));
      // the gun is gone: only the outline stays. Then it comes back, grip first, a plate at a time.
      const back = (t - 0.60) / 0.26;
      solids.forEach((m, i) => { const here = !vanish ? (t < 0.50 || t >= 0.88) : back >= rank[i]; m.visible = here; ghosts[i].visible = vanish && !here; ghosts[i].material.opacity = 0.35 + 0.25 * Math.sin(now * 20 + i); });
      core.visible = !vanish || back > 0.5;
      wasVanished = vanish;
      if (!ev.v1 && back >= 0.25) { ev.v1 = 1; click('click'); }
      if (!ev.v2 && back >= 0.50) { ev.v2 = 1; click('click'); }
      if (!ev.v3 && back >= 0.75) { ev.v3 = 1; click('click'); }
      if (!ev.v4 && t > 0.88) { ev.v4 = 1; click('clack'); pulseAt = now; }
      if (t > 0.88 && t < 0.99) { screen.visible = true; paint('PHANTOM CIRCUIT // ONLINE', '#40f0ff'); } else screen.visible = false;
      if (t < 0.02) ev = {};
    } else if (wasVanished) { wasVanished = false; showAll(); core.visible = true; screen.visible = false; }
    // the scan wave: grip to muzzle
    if (scan >= 0) { wave.visible = true; wave.position.set(0, 0.01, 0.09 - 0.35 * scan); wave.material.opacity = 0.55 * Math.sin(Math.PI * scan); } else wave.visible = false;
    // the pulse down the strips after a shot: muzzle segment first, then back toward the receiver
    const pp = (now - pulseAt) / 0.15 * 4.5;
    segMats.forEach((m, i) => { let b = Math.max(0, 1 - Math.abs(pp - i) / 1.2); if (scan >= 0) b = Math.max(b, Math.max(0, 1 - Math.abs((0.09 - 0.35 * scan) - (BZ - 0.040 + i * 0.027)) / 0.05)); b = Math.max(b, open * 0.5); tmp.setHex(0x0b5560).lerp(cyanHot, gpClamp(b)); m.color.copy(tmp); });
    if (pp >= 0 && pp < 6) core2 = Math.max(core2, 0.6 * (1 - pp / 6));
    // idle: a digital distortion runs along the barrel every few seconds, and the strips stutter as it passes
    if (!inspecting && !reloading && now > nextRing) { nextRing = now + 3.2 + Math.random() * 2.4; ringAt = now; glitchUntil = now + 0.35; }
    const ra = (now - ringAt) / 0.55;
    ring.visible = ra >= 0 && ra < 1; if (ring.visible) { ring.position.z = 0.02 - 0.27 * ra; ring.material.opacity = 0.8 * Math.sin(Math.PI * ra); }
    const glitch = now < glitchUntil && !inspecting && !reloading;
    stripList.forEach((s, i) => { s.plate.position.y = 0.0142 + open * 0.010 + (glitch ? (Math.random() - 0.5) * 0.0035 : 0); s.arm.position.x = glitch ? (Math.sin(now * 80 + i * 5) * 0.0016) : 0; });
    tmp.copy(cyanDim).lerp(cyanHot, gpClamp(core2)); coreM.color.copy(tmp);
    rig.rotation.z = -roll; rig.rotation.x = -0.12 * roll;
    if (!inspecting) { screen.visible = false; }
  };
  return g;
}
function buildOrbitalStrikeLauncher() {
  // 🛰️ A little satellite: two solar wings, an orange reactor, a dish, a turning grenade cylinder.
  // Aiming unfolds the wings and the dish; a reload folds them in; a look puts out four legs and a wireframe globe.
  const g = new THREE.Group();
  const white = gpPaint(0xe9edf0, 240, 0xffffff);
  const black = gpPaint(0x14161a, 120, 0x8a94a0);
  const grey = gpPaint(0x8c949c, 200, 0xffffff);
  const orange = gpGlow(0xff7a1a), hot = gpGlow(0xffd08a);
  const cells = gpPicture(64, 64, x => {
    x.fillStyle = '#1b3f94'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#6fa8ff'; x.lineWidth = 2;
    for (let i = 0; i <= 64; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); }
  });
  const solar = new THREE.MeshPhongMaterial({ map: cells, color: 0xffffff, shininess: 300, specular: 0xaad0ff, emissive: 0x081840 });
  const body = new THREE.Group(); g.add(body);
  gpBox(body, white, 0.062, 0.072, 0.190, 0, 0.012, 0.050); gpBox(body, black, 0.064, 0.020, 0.120, 0, 0.040, 0.060); gpBox(body, black, 0.050, 0.014, 0.100, 0, -0.026, 0.050);
  gpBox(body, orange, 0.0016, 0.044, 0.0016, 0.0318, 0.012, 0.100); gpBox(body, orange, 0.0016, 0.044, 0.0016, -0.0318, 0.012, 0.100);
  gpPlate(body, black, [[0.108, -0.014], [0.122, -0.092], [0.092, -0.108], [0.066, -0.092], [0.070, -0.014]], 0.032, -0.012);
  gpBox(body, grey, 0.012, 0.018, 0.012, 0, -0.016, 0.062, 0.2);
  const barrel = new THREE.Group(); g.add(barrel);
  gpCyl(barrel, black, 0.020, 0.020, 0.200, 18, 0, 0.022, -0.150);
  for (const z of [-0.080, -0.140, -0.200]) gpCyl(barrel, white, 0.0235, 0.0235, 0.016, 18, 0, 0.022, z);
  gpCyl(barrel, grey, 0.026, 0.026, 0.010, 18, 0, 0.022, -0.252);
  const drum = new THREE.Group(); drum.position.set(0, 0.010, -0.010); g.add(drum);
  { gpMesh(drum, new THREE.CylinderGeometry(0.050, 0.050, 0.064, 24), grey, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; gpMesh(drum, new THREE.CylinderGeometry(0.0118, 0.0118, 0.066, 12), gpGlow(0x050607), Math.cos(a) * 0.030, Math.sin(a) * 0.030, 0, Math.PI / 2); gpMesh(drum, new THREE.BoxGeometry(0.006, 0.006, 0.066), orange, Math.cos(a + 0.52) * 0.0505, Math.sin(a + 0.52) * 0.0505); } }
  const reactor = new THREE.Group(); reactor.position.set(0, 0.062, 0.075); g.add(reactor);                // the orange reactor, in a glass jar on top
  { gpMesh(reactor, new THREE.CylinderGeometry(0.0165, 0.0165, 0.032, 16), new THREE.MeshPhongMaterial({ color: 0xffb070, transparent: true, opacity: 0.35, shininess: 600, specular: 0xffffff, depthWrite: false }));
    const rc = gpBall(reactor, orange, 0.0105, 0, 0, 0, 12, 10); reactor.userData.core = rc;
    const cap = gpMesh(reactor, new THREE.CylinderGeometry(0.018, 0.018, 0.006, 16), black, 0, 0.019); const cap2 = cap.clone(); cap2.position.y = -0.019; reactor.add(cap2); }
  const wings = [-1, 1].map(s => {                                                                          // the solar wings, hinged at the top corners of the body
    const w = new THREE.Group(); w.position.set(s * 0.033, 0.040, 0.060); g.add(w);
    gpMesh(w, new THREE.BoxGeometry(0.100, 0.003, 0.088), solar, s * 0.052);
    gpMesh(w, new THREE.BoxGeometry(0.104, 0.005, 0.006), grey, s * 0.052, 0.002, -0.046);
    return { w, s };
  });
  const dish = new THREE.Group(); dish.position.set(0, 0.040, -0.110); g.add(dish);                          // the targeting dish
  { gpMesh(dish, new THREE.CylinderGeometry(0.034, 0.012, 0.010, 20), white, 0, 0.018);
    gpRing(dish, grey, 0.034, 0.0022, [6, 28], 0, 0.023, 0, Math.PI / 2);
    gpMesh(dish, new THREE.CylinderGeometry(0.0016, 0.0016, 0.030, 6), grey, 0, 0.036);
    gpBall(dish, orange, 0.004, 0, 0.052, 0);
    gpMesh(dish, new THREE.CylinderGeometry(0.004, 0.004, 0.026, 8), grey, 0, 0.004); }
  const arms = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => {                                    // four stabiliser arms, folded in until the inspect
    const a = new THREE.Group(); a.position.set(sx * 0.030, -0.012, sz > 0 ? 0.120 : -0.030); a.visible = false; g.add(a);
    gpMesh(a, new THREE.BoxGeometry(0.006, 0.006, 0.060), grey, 0, 0, sz * 0.030);
    gpMesh(a, new THREE.BoxGeometry(0.020, 0.004, 0.020), black, 0, 0, sz * 0.062);
    return { a, sx, sz };
  });
  const globe = new THREE.Group(); globe.userData.eqFx = true; globe.visible = false; g.add(globe);            // the holographic globe over the gun
  { const wire = gpLight(0xff9a3a, 0.8, { wireframe: true });
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(0.034, 14, 10), wire));
    const ringM = gpLight(0xffd08a, 0.9);
    for (const r of [0, 1.05, -1.05]) gpRing(globe, ringM, 0.041, 0.0012, [6, 32], 0, 0, 0, Math.PI / 2, r);
    for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 6, 5), hot); const la = (i * 0.9 + 0.3) % 3 - 1.5, lo = i * 1.1; d.position.set(Math.cos(la) * Math.sin(lo) * 0.034, Math.sin(la) * 0.034, Math.cos(la) * Math.cos(lo) * 0.034); globe.add(d); } }
  globe.position.set(0, 0.160, -0.030);
  gpDone(g, { muzzle: [0.022, -0.275], kick: 0.020, flash: _hackFlash(makeMuzzleFlash(), 0xff8a2a) });
  let kick = 0, wing = 0, dishT = 0, drumA = 0, drumGoal = 0, locked = false;
  const clock = gunClock(g);
  g._tick = (dt, now, assembling) => {
    if (assembling) { arms.forEach(x => x.a.visible = false); globe.visible = false; return; }
    const { t0, inspecting, reloading, shot, aim } = clock.read(dt);
    if (shot) { kick = 1; drumGoal += Math.PI / 3; }
    kick *= Math.exp(-dt * 9);
    const wingGoal = reloading ? 0 : aim > 0.4 ? 1 : 0;                                                    // folded at rest and on a reload, open when aiming
    wing += (wingGoal - wing) * Math.min(1, dt * 7); dishT += ((reloading ? 0 : aim > 0.4 ? 1 : 0) - dishT) * Math.min(1, dt * 8);
    wings.forEach(x => { x.w.rotation.z = -x.s * (Math.PI / 2) * (1 - gpEase(wing)) + Math.sin(now * 1.2 + x.s) * 0.012 * wing; });
    dish.position.y = 0.012 + 0.030 * gpEase(dishT); dish.scale.setScalar(0.25 + 0.75 * gpEase(dishT)); dish.visible = dishT > 0.03;
    dish.position.z = -0.110 + 0.022 * kick; dish.rotation.x = 0.35 * kick + Math.sin(now * 0.9) * 0.02 * dishT; dish.rotation.y += dt * (0.4 + dishT * 1.2);
    const core = reactor.userData.core; core.scale.setScalar(1 + 0.12 * Math.sin(now * 6) + kick * 1.1); core.material = kick > 0.35 ? hot : orange;
    if (reloading) {                                                                                         // the cylinder turns a full lap and locks
      drumGoal = Math.round(drumGoal / (Math.PI / 3)) * (Math.PI / 3);
      const u = t0, turn = gpEase(gpClamp((u - 0.12) / 0.62)) * Math.PI * 2;
      drum.rotation.z = drumA + turn;
      if (u >= 0.78 && !locked) { locked = true; playEquipSound('snapin'); }
      if (u >= 0.99) drumA += Math.PI * 2;
    } else { locked = false; drumA += (drumGoal - drumA) * Math.min(1, dt * 14); drum.rotation.z = drumA; }
    const f = inspecting ? (gpHold(t0, 0.22, 0.80)) : 0;
    arms.forEach(x => { x.a.visible = f > 0.02; x.a.rotation.y = x.sx * x.sz * -0.7 * f; x.a.rotation.x = 0.0; x.a.scale.setScalar(Math.max(0.001, f)); });
    globe.visible = f > 0.02; globe.scale.setScalar(Math.max(0.001, f)); globe.rotation.y = now * 1.4; globe.position.y = 0.150 + 0.012 * f + Math.sin(now * 2) * 0.003;
    if (inspecting) wings.forEach(x => { x.w.rotation.z = -x.s * (Math.PI / 2) * (1 - gpEase(Math.max(wing, f * 0.8))); });
    body.position.z = 0.016 * kick;
  };
  g._calm = () => { kick = 0; locked = false; arms.forEach(x => x.a.visible = false); globe.visible = false; };
  return g;
}

function buildRedlineMinigun() {
  // 🔴 Six barrels under black plates with crimson strips.
  // Aiming or firing opens the plates; holograms turn round the cluster while it fires; after 100 shots in a row red arcs jump between the barrels (looks only).
  const { g, poly, bright } = gunKit();
  const black = gpPaint(0x0b0b0e, 90, 0x6a727c);
  const metal = gpPaint(0x2b2f36, 320, 0xdde4ee);
  const plateM = gpPaint(0x141519, 220, 0x9aa4b0);
  const stripM = gpGlow(0xff2030);
  const reactorM = gpGlow(0xff2a2a);
  const circuitM = gpLight(0xff3a3a, 0);
  // the frame: heavy and angular
  gpBox(g, black, 0.078, 0.070, 0.170, 0, 0.004, 0.044); gpBox(g, black, 0.060, 0.030, 0.150, 0, 0.046, 0.050, -0.10); gpBox(g, plateM, 0.080, 0.012, 0.120, 0, 0.038, 0.050);
  gpBox(g, black, 0.090, 0.040, 0.050, 0, 0.004, -0.050); gpBox(g, plateM, 0.092, 0.010, 0.030, 0, 0.026, -0.050, 0.4);
  for (const sd of [-1, 1]) {                                                                               // crimson light strips down the sides and the shoulders
    gpBox(g, stripM, 0.0022, 0.0034, 0.150, sd * 0.0392, 0.020, 0.046); gpBox(g, stripM, 0.0022, 0.0034, 0.110, sd * 0.0392, -0.014, 0.060);
    gpBox(g, stripM, 0.0022, 0.0034, 0.070, sd * 0.0452, 0.004, -0.050); gpBox(g, stripM, 0.0034, 0.0034, 0.100, sd * 0.024, 0.0525, 0.050);
  }
  // the barrel cluster, which the render loop spins (it must hold every part that turns)
  const cluster = new THREE.Group(); cluster.position.set(0, 0.004, -0.190); g.add(cluster);
  const segs = [];
  for (let b = 0; b < 6; b++) {
    const a = b / 6 * Math.PI * 2, bx = Math.cos(a) * 0.024, by = Math.sin(a) * 0.024;
    gpMesh(cluster, new THREE.CylinderGeometry(0.0088, 0.0088, 0.300, 10), metal, bx, by, 0, Math.PI / 2);
    gpMesh(cluster, new THREE.CylinderGeometry(0.0106, 0.0106, 0.020, 10), black, bx, by, -0.146, Math.PI / 2);
    for (let s = 0; s < 4; s++) { const m = gpGlow(0x3a0610); gpMesh(cluster, new THREE.BoxGeometry(0.0036, 0.0036, 0.030), m, bx + Math.cos(a) * 0.0090, by + Math.sin(a) * 0.0090, 0.095 - s * 0.062, 0, 0, a); segs.push({ m, b, s }); }
  }
  for (const z of [-0.090, 0.040, 0.130]) gpMesh(cluster, new THREE.CylinderGeometry(0.036, 0.036, 0.014, 12), black, 0, 0, z, Math.PI / 2);
  gpMesh(cluster, new THREE.CylinderGeometry(0.0115, 0.0115, 0.270, 12), reactorM, 0, 0, 0, Math.PI / 2);        // the reactor: a red rod down the middle of the barrels
  g._barrelCluster = cluster; g._spinRate = 10;
  const reactorFace = gpMesh(g, new THREE.CylinderGeometry(0.026, 0.026, 0.004, 18), reactorM, 0, 0.004, -0.0775, Math.PI / 2);
  const halo = gpBall(g, gpLight(0xff2a2a, 0.28), 0.034, 0, 0.004, -0.10, 12, 10);
  // six armour plates, round the barrels
  const plates = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, p = new THREE.Group(); p.rotation.z = a; g.add(p);
    gpMesh(p, new THREE.BoxGeometry(0.030, 0.006, 0.180), plateM);
    gpMesh(p, new THREE.BoxGeometry(0.030, 0.007, 0.006), black, 0, 0, -0.090);
    gpMesh(p, new THREE.BoxGeometry(0.0018, 0.0016, 0.150), stripM, 0.011, 0.0035);
    for (const [x, z, w, d] of [[-0.006, -0.050, 0.012, 0.0016], [-0.012, -0.040, 0.0016, 0.020], [0.004, 0.010, 0.0016, 0.060], [0.010, 0.040, 0.014, 0.0016], [-0.006, 0.060, 0.0016, 0.030]]) {   // circuit traces, lit on overload
      gpMesh(p, new THREE.BoxGeometry(w, 0.0012, d), circuitM, x, 0.0036, z);
    }
    plates.push({ p, a });
  }
  const rings = [-0.115, -0.205, -0.295].map((z, i) => { const r = gpRing(g, gpLight(i % 2 ? 0xff6a6a : 0xff2030, 0), 0.058, 0.0016, [6, 40], 0, 0.004, z); r.userData.eqFx = true; r.visible = false; return r; });
  // motor, delinker, chute, spade grips and the belt
  gpCyl(g, poly, 0.026, 0.026, 0.070, 12, -0.050, 0.010, 0.030, Math.PI / 2, Math.PI / 2);
  gpBox(g, black, 0.030, 0.036, 0.046, 0, -0.046, 0.030); gpBox(g, poly, 0.026, 0.030, 0.090, 0, -0.070, 0.076, 0.25);
  for (const sd of [-1, 1]) { gpBox(g, metal, 0.008, 0.008, 0.070, sd * 0.030, 0.010, 0.150); gpBox(g, poly, 0.014, 0.062, 0.018, sd * 0.030, -0.022, 0.180, 0.22); }
  gpBox(g, metal, 0.070, 0.010, 0.014, 0, 0.010, 0.184); gpBox(g, bright, 0.006, 0.014, 0.006, 0, -0.008, 0.176, 0.2);
  try { addBeltAndCover(g, { topY: 0.040, trayZ: 0.040, coverW: 0.060, coverLen: 0.085, beltZ: 0.070, drop: 0.140, side: 1 }); } catch (e) {}
  const door = new THREE.Group(); door.position.set(0.0405, 0.004, 0.084); g.add(door);                                  // the ammunition compartment door, hinged at its back edge
  gpMesh(door, new THREE.BoxGeometry(0.004, 0.050, 0.074), plateM, 0, 0, -0.037);
  const inside = gpMesh(g, new THREE.BoxGeometry(0.002, 0.044, 0.068), gpGlow(0xff2a2a, 0), 0.0392, 0.004, 0.047);
  const ARC = 6, arcs = [];
  for (let i = 0; i < 5; i++) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARC * 3), 3)); const ln = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: i % 2 ? 0xffffff : 0xff4a4a, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending })); ln.frustumCulled = false; ln.userData.eqFx = true; ln.visible = false; g.add(ln); arcs.push({ ln, next: 0 }); }
  gpDone(g, { muzzle: [0.004, -0.352], kick: 0.006, flash: gpFlashBall(0xff5a40, 0.026) });
  const R0 = 0.0400, R1 = 0.0740;
  let open = 0, spin = 0, kick = 0, was = false, ringK = 0, shots = 0, lastShot = -9, over = 0, powerHold = 1;
  g._onFire = () => { const t = performance.now() / 1000; if (t - lastShot > 0.7) shots = 0; lastShot = t; shots++; kick = 1; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  g._tick = (dt, now, assembling) => {
    if (assembling) { plates.forEach(x => { x.p.position.set(0, 0, -0.230); x.p.position.x = -Math.sin(x.a) * R0; x.p.position.y = Math.cos(x.a) * R0 + 0.004; }); return; }
    const sh = typeof shooting !== 'undefined' && shooting, braced = typeof minigunBraced === 'function' && minigunBraced();
    const t0 = g._reloadStart && g._reloadDur ? (Date.now() - g._reloadStart) / g._reloadDur : -1;
    const reloading = !g._inspectMode && t0 >= 0 && t0 < 1;
    const goalOpen = (!reloading && (sh || braced || isADS)) ? 1 : 0;
    open += (goalOpen - open) * Math.min(1, dt * (goalOpen ? 7 : 4)); const o = gpEase(gpClamp(open));
    const warm = (sh || braced) ? (typeof minigunWarmth === 'function' ? minigunWarmth() : 1) : 0;
    spin += (warm - spin) * Math.min(1, dt * (warm > spin ? 1.6 : 2.4));
    const fired = !!(g._flash && g._flash.visible); if (fired && !was) kick = 1; was = fired; kick *= Math.exp(-dt * 10);
    if (now - lastShot > 1.2 && shots > 0 && performance.now() / 1000 - lastShot > 1.2) shots = 0;
    over += ((shots >= 100 ? 1 : 0) - over) * Math.min(1, dt * (shots >= 100 ? 5 : 1.5));
    // plates: slide back and spread out
    plates.forEach((x, i) => {
      const r = R0 + (R1 - R0) * o, a = x.a + o * 0.10 * (i % 2 ? 1 : -1);
      x.p.rotation.z = a; x.p.position.set(-Math.sin(a) * r, Math.cos(a) * r + 0.004, -0.230 + 0.120 * o);
    });
    // light running down each barrel, in turn, faster as the motor winds up
    const ph = now * (0.5 + spin * 3.2);
    segs.forEach(sg => { const k = ((ph - sg.s * 0.22 - sg.b * 0.14) % 1 + 1) % 1, v = Math.pow(Math.max(0, 1 - k * 2.4), 1.5) * (0.25 + 0.75 * spin) + 0.10 + over * 0.5; sg.m.color.setRGB(0.25 + 0.75 * v, 0.02 + 0.5 * v * v, 0.03 + 0.5 * v * v); });
    // rings turn round it while it fires, and fall in when it stops
    ringK += (((sh || braced) && !reloading ? 1 : 0) - ringK) * Math.min(1, dt * ((sh || braced) ? 6 : 9));
    rings.forEach((r, i) => { r.visible = ringK > 0.02; r.scale.setScalar(Math.max(0.12, ringK)); r.material.opacity = 0.85 * ringK * (0.7 + 0.3 * Math.sin(now * 12 + i)); r.rotation.x = Math.sin(now * (2 + i)) * 0.35; r.rotation.y = Math.cos(now * (1.6 + i)) * 0.35; r.rotation.z += dt * (3 + i * 2) * (i % 2 ? -1 : 1); });
    // the reactor: pulses with each burst, powers down on a reload, flashes wildly on overload
    let power = 1;
    if (reloading) power = t0 < 0.30 ? 1 - 0.92 * gpEase(t0 / 0.30) : t0 < 0.62 ? 0.08 : 0.08 + 0.92 * gpEase((t0 - 0.62) / 0.38);
    const pulse = (0.78 + 0.22 * Math.sin(now * 3)) * (1 + 0.5 * kick) * (over > 0.3 ? 0.55 + 0.45 * Math.sin(now * 40) : 1) * power;
    reactorM.color.setRGB(Math.min(1, 0.35 + 0.65 * pulse), 0.06 + 0.4 * Math.max(0, pulse - 0.9), 0.06 + 0.3 * Math.max(0, pulse - 0.95));
    halo.scale.setScalar(0.8 + 0.5 * pulse); halo.material.opacity = 0.12 + 0.30 * pulse * (0.4 + 0.6 * o);
    reactorFace.scale.setScalar(0.9 + 0.2 * pulse);
    const strip = (0.55 + 0.45 * Math.sin(now * 1.6)) * (over > 0.3 ? 0.6 + 0.4 * Math.sin(now * 24) : 1) * (reloading ? 0.3 + 0.7 * power : 1);
    stripM.color.setRGB(0.35 + 0.65 * strip, 0.04 + 0.12 * strip, 0.07 + 0.1 * strip);
    // the ammunition door
    const doorA = reloading ? (t0 < 0.10 ? 0 : t0 < 0.28 ? gpEase((t0 - 0.10) / 0.18) : t0 < 0.82 ? 1 : 1 - gpEase((t0 - 0.82) / 0.14)) : 0;
    door.rotation.y = -1.25 * doorA; inside.material.opacity = 0.85 * doorA * (0.6 + 0.4 * Math.sin(now * 14));
    // SYSTEM OVERLOAD: red circuitry on the plates and arcs between the barrels
    circuitM.opacity = over * (0.75 + 0.25 * Math.sin(now * 16));
    arcs.forEach(a => {
      a.ln.visible = over > 0.3 && Math.random() < 0.8;
      if (over > 0.3 && now > a.next) {
        a.next = now + rnd(0.04, 0.10); const pos = a.ln.geometry.attributes.position, a1 = rnd(0, 6.28), a2 = a1 + rnd(1.0, 3.2), z1 = rnd(-0.31, -0.06), z2 = z1 + rnd(-0.06, 0.06);
        for (let k = 0; k < ARC; k++) { const t = k / (ARC - 1), j = k === 0 || k === ARC - 1 ? 0 : 0.008, an = a1 + (a2 - a1) * t, rr = 0.050 - Math.sin(t * Math.PI) * 0.014; pos.setXYZ(k, Math.cos(an) * rr + rnd(-j, j), 0.004 + Math.sin(an) * rr + rnd(-j, j), z1 + (z2 - z1) * t + rnd(-j, j)); }
        pos.needsUpdate = true;
      }
    });
  };
  g._calm = () => { kick = 0; open = 0; ringK = 0; shots = 0; over = 0; rings.forEach(r => r.visible = false); arcs.forEach(a => a.ln.visible = false); circuitM.opacity = 0; };
  return g;
}
function buildEclipseEngine() {
  const g = new THREE.Group();
  const E = _eclipseParts(g), sm = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  g._eclipseApi = E;
  g._tick = (dt, now, assembling) => {
    if (assembling || (typeof itemInspect !== 'undefined' && itemInspect && itemInspect.model === g)) return;
    E.moon.rotation.y = now * 0.35; E.pose(E.rest); E.moon.rotation.y = now * 0.35;                // held: closed, craters and the thin black ring, turning slowly
  };
  g._itemInspectKind = 'totality';
  g._itemInspectFrame = t => {
    const open = sm((t - 0.06) / 0.10) * (1 - sm((t - 0.88) / 0.07));
    const rings = sm((t - 0.14) / 0.14) * (1 - sm((t - 0.85) / 0.05));
    const moonX = t < 0.30 ? 0 : t < 0.40 ? 0.085 * sm((t - 0.30) / 0.10) : t < 0.66 ? 0.085 * (1 - sm((t - 0.40) / 0.26)) : 0;
    const tot = sm((t - 0.66) / 0.02) * (1 - sm((t - 0.83) / 0.02));                                // TOTALITY: about a second of black with only the corona
    const sun = sm((t - 0.30) / 0.08) * (1 - sm((t - 0.83) / 0.03));
    const approach = sm((t - 0.52) / 0.14) * (1 - sm((t - 0.83) / 0.05));
    E.pose({ open, legs: 0, rings, align: sm((t - 0.50) / 0.16) * (1 - sm((t - 0.86) / 0.06)), dark: Math.max(tot, approach * 0.6), corona: Math.max(tot, 0.35 * approach), spin: t * 16, dim: tot, sun, moonX });
    E.moon.rotation.y = t * 1.5;
  };
  g._itemInspectEnd = () => { E.pose(E.rest); };
  g._calm = g._itemInspectEnd;
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}
function buildHackerAK() {
  // 🟩 The AK in the void, outlined in green: a screen of 1s and 0s that flashes when it fires, lit lines, a green front sight.
  const kit = _hackKit(), g = _hackerize(buildAK20(), kit);
  const { mesh: screen, draw } = _hackScreen(0.120, 0.032, 34, 6, { px: 256 });
  screen.position.set(-0.0262, 0.018, -0.040); screen.rotation.y = -Math.PI / 2; g.add(screen);
  _hackTrace(g, kit, -0.0262, [[-0.190, 0.004], [-0.226, 0.004], [-0.240, 0.020], [-0.292, 0.020]]);      // down the handguard
  _hackTrace(g, kit, -0.0262, [[-0.196, 0.040], [-0.250, 0.040], [-0.262, 0.030], [-0.310, 0.030]]);
  _hackTrace(g, kit, -0.0160, [[-0.059, -0.060], [-0.071, -0.105], [-0.080, -0.150], [-0.090, -0.190]]);   // and the magazine
  [-1, 1].forEach(s => gpBox(g, kit.green, 0.0012, 0.0012, 0.300, s * 0.0236, 0.0555, -0.010));            // the top cover's edge lights
  gpBox(g, kit.green, 0.0042, 0.0042, 0.0042, 0, 0.0855, -0.505);                                         // tritium on the front sight
  _hackFlash(g._flash);
  _hackScreenTick(g, draw);
  return g;
}

function buildHackerGrenade() {
  // 🟩 The frag grenade in the void: green rings, a band of 1s and 0s round its middle, a lamp on the fuse.
  const kit = _hackKit(), g = _hackerize(buildFragGrenade(), kit);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32; const cx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.minFilter = THREE.LinearFilter; tex.wrapS = THREE.RepeatWrapping;
  const draw = () => { cx.fillStyle = '#000'; cx.fillRect(0, 0, 256, 32); cx.font = 'bold 22px monospace'; cx.fillStyle = '#2dff6a'; let t = ''; for (let i = 0; i < 22; i++) t += Math.random() < 0.5 ? '0' : '1'; cx.fillText(t, 2, 24); tex.needsUpdate = true; };
  draw();
  const band = gpMesh(g, new THREE.CylinderGeometry(0.0462, 0.0462, 0.020, 28, 1, true), new THREE.MeshBasicMaterial({ map: tex })); band.userData.noSmooth = true;
  const lamp = gpBall(g, kit.green, 0.0062, 0, 0.0705, 0); lamp.userData.noSmooth = true;
  let acc = 0;
  g._tick = (dt, now) => { acc += dt; if (acc > 0.12) { acc = 0; draw(); } band.rotation.y += dt * 0.9; lamp.scale.setScalar(0.8 + 0.5 * (Math.sin(now * 9) > 0 ? 1 : 0)); };
  return g;
}

function buildHackerAxe() {
  // 🟩 Battle Axe -> Hacker Axe. A black haft with lit grip rings, a crescent blade in the void outlined in green, a bright green cutting edge, and a screen of running 1s and 0s on both faces of the blade.
  const kit = _hackKit(), g = new THREE.Group();
  gpCyl(g, kit.black, 0.0125, 0.0125, 0.370, 12, 0, 0, 0.010);                                           // the haft
  gpCyl(g, kit.black, 0.0165, 0.0165, 0.034, 12, 0, 0, 0.200);                                           // the pommel
  gpBox(g, kit.black, 0.026, 0.036, 0.032, 0, 0, -0.158);                                                // the socket the blade sits in
  const E = [[-0.205, 0.106], [-0.238, 0.090], [-0.262, 0.050], [-0.272, 0.000], [-0.262, -0.050], [-0.238, -0.090], [-0.198, -0.128]];   // the blade's edge, top horn to the beard's tip: [z, y]
  gpContouredPart(g, kit.black, [[-0.150, 0.020], [-0.172, 0.040], [-0.192, 0.070], ...E, [-0.186, -0.092], [-0.168, -0.050], [-0.150, -0.020]], 0.010, 0, 0.001);   // the head: narrow at the socket, flaring to the edge, a hooked beard under it
  _hackerize(g, kit);
  for (const z of [0.088, 0.118, 0.148]) gpRing(g, kit.green, 0.0138, 0.0016, [5, 14], 0, 0, z).userData.noSmooth = true;   // grip rings
  gpBox(g, kit.green, 0.0040, 0.0040, 0.0040, 0, 0, 0.219);                                              // a light in the pommel
  gpMesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(E.map(([z, y]) => new THREE.Vector3(0, y, z))), 28, 0.0024, 6), kit.green).userData.noSmooth = true;   // the cutting edge, lit
  const { mesh: screen, draw } = _hackScreen(0.056, 0.040, 14, 4, { px: 128, font: 13, line: 21 });     // a screen on each face of the blade (the head is 1 cm thick, so the faces are 6.5 mm out with its bevel)
  screen.position.set(-0.0075, 0.0, -0.218); screen.rotation.y = -Math.PI / 2; g.add(screen);
  const back = screen.clone(); back.position.x = 0.0075; back.rotation.y = Math.PI / 2; g.add(back);
  for (const sd of [-1, 1]) {                                                                              // circuit traces round it on both faces
    _hackTrace(g, kit, sd * 0.0075, [[-0.185, 0.040], [-0.215, 0.040], [-0.230, 0.064], [-0.252, 0.064]]);
    _hackTrace(g, kit, sd * 0.0075, [[-0.185, -0.040], [-0.210, -0.040], [-0.222, -0.068], [-0.238, -0.068]]);
  }
  let acc = 0;
  g._tick = (dt) => { acc += dt; if (acc > 0.16) { acc = 0; draw(false); } };
  g.position.set(0.14, -0.12, -0.3);
  return g;
}
function buildFrostPistol() {
  // ❄️ The pistol frozen solid: ice crystals round the muzzle, cold vapour off the top. Drawn, its pieces hang round your hand and fuse.
  const g = buildPistolDefault();
  const paint = (color, glow, rough = .22, metal = .45) => { const m = gpFinish(color, rough, metal, 'steel'); m.flatShading = true; m.emissive.setHex(glow); return m; };
  const frosted = paint(0xdff6ff, 0x1d4a60), glacier = paint(0x6fc4ee, 0x0c3a5c), deepBlue = paint(0x255c9e, 0x06182e), navy = paint(0x102a4c, 0x040c18, .6, .1);
  const seam = gpGlow(0xbdf4ff);
  const swap = { 0xc9cacc: frosted, 0x808286: glacier, 0x34363a: deepBlue, 0x101010: navy, 0xe6e6e8: seam };
  g.traverse(o => { if (o.isMesh && o.material?.color && o.material.visible !== false && o !== g._flash) o.material = swap[o.material.color.getHex()] || o.material; });
  const ice = new THREE.MeshPhongMaterial({ color: 0x9aeaff, emissive: 0x1a5a7a, emissiveIntensity: 0.6, shininess: 220, specular: 0xffffff, flatShading: true, transparent: true, opacity: 0.86 });
  const rime = new THREE.MeshPhongMaterial({ color: 0xf2fcff, emissive: 0x6ad0ff, emissiveIntensity: 0.3, shininess: 200, specular: 0xffffff, flatShading: true, transparent: true, opacity: 0.94 });
  const slide = g._parts?.slide || g, UP = new THREE.Vector3(0, 1, 0);
  const buckets = new Map();
  const spike = (host, mat, base, dir, len, r) => {                                     // a five-sided crystal growing out of `base` along `dir`
    const d = new THREE.Vector3(...dir).normalize(), at = new THREE.Vector3(...base).addScaledVector(d, len / 2);
    const geo = new THREE.ConeGeometry(r, len, 5).toNonIndexed();
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d)); geo.translate(at.x, at.y, at.z);
    const key = (host === g ? 'g' : 's') + (mat === ice ? 'i' : 'r') + Math.floor(base[2] / 0.045) + (base[0] < 0 ? 'l' : 'r');   // by region, so the draw can still fly them in apart
    if (!buckets.has(key)) buckets.set(key, { host, mat, pos: [] });
    const list = buckets.get(key).pos, from = geo.attributes.position.array; for (let k = 0; k < from.length; k++) list.push(from[k]);
    geo.dispose();
  };
  const cluster = (host, base, dir, len, r) => {                                        // one long crystal and two short ones beside it
    spike(host, ice, base, dir, len, r);
    spike(host, rime, [base[0], base[1], base[2] + r * 1.3], [dir[0] * 0.8, dir[1] * 0.9 + 0.15, dir[2] + 0.55], len * 0.58, r * 0.66);
    spike(host, rime, [base[0], base[1], base[2] - r * 1.2], [dir[0] * 1.1, dir[1] * 0.9 - 0.15, dir[2] - 0.45], len * 0.45, r * 0.6);
  };
  // All the ice is in one place: a burst of crystals frozen on the back of the slide (the burst at the back of the slide), thickest and
  // longest at the very rear, thinning out a few centimetres forward. The rest of the pistol stays clean.
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const grow = (angle, z, len, lean, r) => {                                            // out from the slide at `angle`, leaning backward by `lean`
    const x = Math.cos(angle) * 0.015, y = 0.014 + Math.sin(angle) * 0.021;
    const d = new THREE.Vector3(Math.cos(angle), Math.sin(angle), lean).normalize();
    if (d.y > 0 && Math.abs(x + d.x * len) < 0.016) len = Math.min(len, Math.max(0.006, (0.043 - y) / d.y));   // stay under the sights
    spike(y > 0.004 ? slide : g, rnd() < 0.55 ? ice : rime, [x, y, z], [d.x, d.y, d.z], len, r || len * 0.17);
  };
  for (let i = 0; i < 90; i++) {
    const back = Math.pow(rnd(), 1.7), z = 0.092 - back * 0.062;
    grow(rnd() * Math.PI * 2, z, (0.018 + rnd() * 0.032) * (1.2 - back * 0.7), 0.15 + rnd() * 0.9 * (1 - back));
  }
  for (const [a, len] of [[0.15, 0.072], [2.95, 0.068], [-0.75, 0.060], [3.85, 0.064], [-1.55, 0.056], [0.75, 0.052], [2.35, 0.055]]) grow(a, 0.082, len, 0.75, 0.0095);   // the big ones
  for (const [x, y, len] of [[-0.009, 0.006, 0.040], [0.009, 0.008, 0.046], [0, -0.004, 0.052]]) spike(g, rime, [x, y, 0.094], [x * 18, (y - 0.016) * 14, 1], len, 0.0065);   // and a few straight back, out of the rear
  const crystals = [];
  for (const { host, mat, pos } of buckets.values()) {                                  // each region's spikes become one mesh, centred on itself
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals(); geo.computeBoundingBox();
    const mid = geo.boundingBox.getCenter(new THREE.Vector3()); geo.translate(-mid.x, -mid.y, -mid.z);
    const m = new THREE.Mesh(geo, mat); m.position.copy(mid); if (host !== g) m.position.sub(host.position);
    m.userData.noSmooth = true; host.add(m); crystals.push(m);
  }
  g._equipGlow = [ice, rime];
  if (g._flash) _hackFlash(g._flash, 0xaaf0ff);
  const mist = new THREE.Group(); mist.userData.eqFx = true; g.add(mist);
  const puffs = [];
  for (let i = 0; i < 5; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: _mistTexture(), transparent: true, depthWrite: false, opacity: 0 })); mist.add(sp); puffs.push({ sp, ph: i / 5, x: (Math.random() - 0.5) * 0.016, z: -0.06 + Math.random() * 0.09 }); }
  const inner = g._tick; let clear = 0;                                                  // 0..1: how far the ice at the back has drawn in, so that you can see past it when you aim
  g._tick = (dt, now, assembling) => {
    if (inner) inner(dt, now, assembling);
    const fired = !!(g._flash && g._flash.visible), aimed = isADS && weaponModels[currentWeaponIdx] === g ? 1 : 0;
    if (clear !== aimed) {
      clear = Math.abs(aimed - clear) < 0.01 ? aimed : clear + (aimed - clear) * Math.min(1, dt * 12);
      for (const m of crystals) m.scale.setScalar(1 - clear * 0.72);
    }
    for (const p of puffs) {                                                            // vapour curling up off the slide; a shot throws a burst of it
      const life = (now * 0.35 + p.ph) % 1;
      p.sp.position.set(p.x + Math.sin(now * 1.4 + p.ph * 9) * 0.006, 0.045 + life * 0.07, p.z - life * 0.03);
      p.sp.scale.setScalar(0.03 + life * 0.05); p.sp.material.opacity = Math.sin(Math.PI * life) * (fired ? 0.75 : 0.30);
    }
    seam.color.setHex(fired ? 0xffffff : 0xbdf4ff);
  };
  return g;
}
function buildMidasRevolver() {
  // 👑 The revolver in solid gold: a ruby and a coin in each grip, a crown for a front sight, glints that wink.
  const g = buildRevolver(), flash = g._flash;
  const gold = new THREE.MeshPhongMaterial({ color: 0xffd24a, emissive: 0x4a3100, shininess: 190, specular: 0xfff6c8 }), antique = new THREE.MeshPhongMaterial({ color: 0xc08a20, emissive: 0x2e1c00, shininess: 100, specular: 0xf0cc70 });
  const dark = gpPaint(0x2a1a04, 40, 0x6a4a10), ruby = new THREE.MeshPhongMaterial({ color: 0xd0102a, emissive: 0x6a0010, shininess: 240, specular: 0xffb8b8 });
  for (const m of [gold, antique, dark, ruby]) m.userData.metalDone = true;               // the metal pass would turn them into grey steel
  const inFlash = o => { for (let p = o; p; p = p.parent) if (p === flash) return true; return false; };
  g.traverse(m => {
    if (!m.isMesh || inFlash(m) || !m.material || !m.material.color) return;
    const hex = m.material.color.getHex(), r = (hex >> 16 & 255) / 255, gr = (hex >> 8 & 255) / 255, b = (hex & 255) / 255, lum = r * 0.299 + gr * 0.587 + b * 0.114;     // (the colour as it was written: color.r is linear)
    m.material = lum < 0.10 ? dark : (r > b * 1.5 && lum < 0.40) ? antique : gold;           // dark chambers stay dark, the brown walnut becomes antique gold, the steel is gold
  });
  const coin = new THREE.MeshBasicMaterial({ map: _coinTexture() });
  for (const sd of [-1, 1]) {
    const gem = gpMesh(g, new THREE.OctahedronGeometry(0.0072), ruby, sd * 0.0188, -0.034, 0.0556, 0.28); gem.scale.set(0.45, 1, 0.8);
    const disc = gpMesh(g, new THREE.CircleGeometry(0.0105, 20), coin, sd * 0.0178, -0.060, 0.063, 0.28, sd * Math.PI / 2);
    gem.userData.noSmooth = disc.userData.noSmooth = true;
  }
  for (let i = -1; i <= 1; i++) gpMesh(g, new THREE.ConeGeometry(0.0024, 0.009, 6), gold, i * 0.0042, 0.0458 - (i ? 0.0016 : 0), -0.156).userData.noSmooth = true;   // the crown on the front sight
  _hackFlash(flash, 0xffd24a);
  const glints = new THREE.Group(); glints.userData.eqFx = true; g.add(glints);
  const spots = [[0, 0.033, -0.10], [0, 0.012, -0.008], [0, 0.048, 0.058], [0.0, -0.040, 0.066], [0, 0.014, -0.17]];
  const stars = spots.map(([x, y, z], i) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: _glintTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); sp.position.set(x, y, z); sp.scale.setScalar(0.02); glints.add(sp); return sp; });
  g._blended = true;
  g._tick = (dt, now) => {
    const fired = !!(flash && flash.visible);
    stars.forEach((sp, i) => { const o = Math.pow(Math.max(0, Math.sin(now * 2.1 + i * 1.9)), 10); sp.material.opacity = fired ? 1 : o; sp.scale.setScalar(0.014 + 0.026 * (fired ? 1 : o)); });
  };
  return g;
}

function buildErrorAK() {
  // 💀 The AK as an error: red outlines, a missing-texture checker that crawls and flips, a screen that says its own name,
  // shards that did not load, a NULL cube turning under the barrel. Everything snaps in on a shot.
  const kit = _hackKit({ main: 0xff2a3d, dim: 0xa3141f, faint: 0x5c0b12 }), g = _hackerize(buildAK20(), kit);
  const tex = gpPicture(64, 64, cx => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { cx.fillStyle = (x + y) % 2 ? '#ff1a2e' : '#0a0000'; cx.fillRect(x * 8, y * 8, 8, 8); }
  }, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  const checker = new THREE.MeshBasicMaterial({ map: tex });
  let n = 0;
  g.traverse(m => {
    if (!m.isMesh || m.material !== kit.black || m.geometry.type !== 'BoxGeometry') return;
    const P = m.geometry.parameters; if (Math.max(P.width * m.scale.x, P.height * m.scale.y, P.depth * m.scale.z) > 0.04 && n++ % 2 === 0) m.material = checker;
  });
  const { mesh: screen, draw } = _hackScreen(0.120, 0.032, 34, 6, { px: 256, chars: 'X!@&#?%$01', fg: '#ff2a3d', bg: '#140003', fgHot: '#ffe0e4', bgHot: '#5a000c', title: 'X!@&!@ ERR_0xDEAD' });
  screen.position.set(-0.0262, 0.018, -0.040); screen.rotation.y = -Math.PI / 2; g.add(screen);
  _hackTrace(g, kit, -0.0262, [[-0.190, 0.004], [-0.226, 0.004], [-0.240, 0.020], [-0.292, 0.020]]);
  _hackTrace(g, kit, -0.0160, [[-0.059, -0.060], [-0.071, -0.105], [-0.080, -0.150], [-0.090, -0.190]]);
  gpBox(g, kit.green, 0.0042, 0.0042, 0.0042, 0, 0.0855, -0.505);
  _hackFlash(g._flash, 0xff4050);
  // the shards: bits of geometry that did not load, round the gun
  const shardHost = new THREE.Group(); shardHost.userData.eqFx = true; g.add(shardHost);
  const shards = [];
  for (let i = 0; i < 14; i++) {
    const sz = 0.008 + Math.random() * 0.016, geo = i % 3 === 0 ? new THREE.TetrahedronGeometry(sz) : new THREE.BoxGeometry(sz, sz * (0.4 + Math.random()), sz * (0.5 + Math.random()));
    const m = new THREE.Mesh(geo, i % 2 ? kit.black : checker); m.userData.noSmooth = true; m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), kit.edge));
    const home = new THREE.Vector3((Math.random() - 0.5) * 0.12, -0.05 + Math.random() * 0.15, -0.55 + Math.random() * 0.8);
    m.position.copy(home); shardHost.add(m); shards.push({ m, home, ph: Math.random() * 6.28, until: 0, off: new THREE.Vector3() });
  }
  // the NULL cube under the barrel
  const cubeHost = new THREE.Group(); cubeHost.userData.eqFx = true; cubeHost.position.set(0, -0.052, -0.43); g.add(cubeHost);
  const cubeGeo = new THREE.BoxGeometry(0.026, 0.026, 0.026), cube = new THREE.Mesh(cubeGeo, checker); cube.userData.noSmooth = true; cube.add(new THREE.LineSegments(new THREE.EdgesGeometry(cubeGeo), kit.edge)); cubeHost.add(cube);
  _hackScreenTick(g, draw);
  const base = g._tick; let acc = 0, crawl = 0;
  g._tick = (dt, now, assembling) => {
    base(dt, now, assembling);
    const fired = !!(g._flash && g._flash.visible);
    crawl += dt; if (crawl > 0.14 || fired) { crawl = 0; tex.offset.set(Math.floor(Math.random() * 8) / 8, Math.floor(Math.random() * 8) / 8); kit.edge.color.setHex(Math.random() < 0.12 ? 0xffffff : 0xff2a3d); }   // the checker crawls, the lines flash white
    cube.rotation.x += dt * 1.7; cube.rotation.y += dt * 2.3; cube.visible = !(Math.random() < 0.05);
    const aimed = isADS && weaponModels[currentWeaponIdx] === g;
    for (const s of shards) {
      if (now < s.until) { s.m.position.copy(s.home).add(s.off); s.m.visible = Math.random() > 0.15; }
      else { s.m.visible = true; s.m.position.set(s.home.x + Math.sin(now * 0.9 + s.ph) * 0.006, s.home.y + Math.sin(now * 1.3 + s.ph) * 0.008, s.home.z); if (fired || Math.random() < dt * 0.9) { s.until = now + 0.1 + Math.random() * 0.15; s.off.set((Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.1); } }
      s.m.rotation.x += dt * 0.8; s.m.rotation.y += dt * 1.1;
      if (aimed && s.home.z > -0.26) s.m.visible = false;                                // (right in front of your eye they would hide half the screen)
    }
  };
  return g;
}

// ── ✒️ The emoticon family ────────────────────────────────────────────────
// A gun drawn out of characters: every part is a stroke of a glyph, white face, black rim. They fire "-".
const EMO_FACE = 0.027, EMO_CORE = 0.022, EMO_RIM = 0.005;
function _emoStroke(g, white, black, z, y, d, h, rot = 0) {
  // The black goes UNDER and wider, the white sits proud of both faces, so the
  // silhouette is outlined the way a character is without a texture anywhere.
  gpBox(g, black, EMO_CORE, h + EMO_RIM * 2, d + EMO_RIM * 2, 0, y, z, rot);
  gpBox(g, white, EMO_FACE, h, d, 0, y, z, rot);
}
function _emoMats() {
  return [gpGlow(0xf6f6f6),
          gpGlow(0x0d0d0d)];
}

function buildEmoticonAK() {
  // ᡕᠵデᡁ╾━  — the text gun, stretched into three dimensions.
  const g = new THREE.Group();
  const [W, K] = _emoMats();
  const S = (z, y, d, h, r) => _emoStroke(g, W, K, z, y, d, h, r);
  // ᡕ — the grip: a stem with a curl off the bottom of it
  S(0.150, -0.036, 0.016, 0.092);
  S(0.138, -0.086, 0.016, 0.044, 0.60);
  S(0.114, -0.104, 0.046, 0.014);
  // ᠵ — the trigger tick
  S(0.084, -0.024, 0.032, 0.014, -0.55);
  // デ — the receiver
  S(0.036, 0.048, 0.116, 0.016);
  S(0.026, 0.012, 0.094, 0.016);
  S(0.000, -0.022, 0.016, 0.070);
  S(-0.022, 0.006, 0.032, 0.014, 0.45);
  // ᡁ — the magazine
  S(-0.068, 0.004, 0.016, 0.082);
  S(-0.100, 0.004, 0.016, 0.082);
  S(-0.084, 0.004, 0.044, 0.014);
  // ╾ — barrel, with the nub on the back of it
  S(-0.148, 0.030, 0.028, 0.032);
  S(-0.212, 0.030, 0.104, 0.014);
  // ━ — the heavy bar at the muzzle
  S(-0.300, 0.030, 0.092, 0.020);
  return gpDone(g, { muzzle: [0.030, -0.352], kick: 0.014 });
}

// ── ✨ Skins that make an entrance ───────────────────────────────────────────
// Each of these is built so its pieces can come apart: the equip animation
// moves the model's top-level parts, so every shard, panel, brick or pixel is
// its own part.

function buildPixelSniper() {
  // 👾 A sprite, one voxel a pixel. When it is drawn the pixels pop in one at a time, in no order at all.
  const SPRITE = [
    '........bbbbbbbbb...........',
    '.......bggggggggcb..........',
    '........bbbbbbbbb...........',
    '.........b.....b............',
    'wwkkkkkkkkkkkkkkkkkkkkkkkkkb',
    'wwwkkkkkkkkkkkkkkk..........',
    'www...kk.b.kk...............',
    'ww...kk..b.kk...............',
    'w...kk......................',
    '....k.......................',
  ];
  const COL = { k: 0x2a2e34, g: 0x6a7078, w: 0x8a5a2a, c: 0x55ddff, b: 0x0d0d0d };
  return buildPixelGunModel(SPRITE, COL, { emissive: ['c'] });
}

// Shared by every 8-bit skin (the SR-X's too): a grid of characters becomes a grid of small solids,
// each with a rounded cross-section, so the gun has a body and not just a silhouette.
function buildPixelGunModel(SPRITE, COL, opts = {}) {
  // A bar of the sprite is a thick rounded section; a lone row, such as a barrel, is a round rod. One mesh a cell, so the pixels can
  // pop in one at a time and the hands can measure the gun.
  const g = new THREE.Group();
  const emissive = new Set(opts.emissive || []);
  const mats = {};
  for (const [ch, c] of Object.entries(COL))
    mats[ch] = emissive.has(ch) ? gpGlow(c)
                                : gpPaint(c, 30, 0x555555);
  const V = 0.017, U = V / 2, D = V * 0.98;
  const merge = (list) => {                                    // boxes [width, height, centre y] -> one geometry
    const pos = [], nor = [], uv = [], idx = []; let off = 0;
    for (const [w, h, yc] of list) {
      const b = new THREE.BoxGeometry(w, h, D); b.translate(0, yc, 0);
      const P = b.attributes.position, N = b.attributes.normal, T = b.attributes.uv;
      for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(T.getX(i), T.getY(i)); }
      for (let i = 0; i < b.index.count; i++) idx.push(b.index.getX(i) + off);
      off += P.count; b.dispose();
    }
    const m = new THREE.BufferGeometry();
    m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    m.setIndex(idx); return m;
  };
  const SECTION = {
    full: merge([[6 * U, V, 0]]),                                                               // inside a bar
    top:  merge([[6 * U, V / 2, -V / 4], [4 * U, V / 2, V / 4]]),                               // the top edge of a bar, stepped in
    bot:  merge([[4 * U, V / 2, -V / 4], [6 * U, V / 2, V / 4]]),                               // the bottom edge
    thin: merge([[2 * U, V / 4, 3 * V / 8], [4 * U, V / 2, 0], [2 * U, V / 4, -3 * V / 8]]),    // a lone row: a round rod
  };
  const filled = (r, col) => { const row = SPRITE[r]; return !!row && col >= 0 && col < row.length && !!mats[row[col]]; };
  SPRITE.forEach((row, r) => {
    for (let col = 0; col < row.length; col++) {
      const ch = row[col];
      if (!mats[ch]) continue;
      const up = filled(r - 1, col), down = filled(r + 1, col);
      gpMesh(g, SECTION[up && down ? 'full' : up ? 'bot' : down ? 'top' : 'thin'], mats[ch], 0, 0.110 - r * V, 0.110 - col * V);
    }
  });
  const flash = makeMuzzleFlash();
  flash.position.set(0, opts.flashY ?? 0.042, opts.flashZ ?? -0.365);
  g.add(flash);
  g._flash = flash; g._kickZ = opts.kickZ ?? 0.016; g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25); return g;
}

function buildPixelAK20() {
  // 👾 A rear sight, a wood-and-black bar, a curved magazine a pixel-step at a time.
  const SPRITE = [
    '..........bbbbb.............',
    '..........bkkkb.............',
    '..........bbbbb.............',
    'wwkkkkkkkkkkkkkkkkkkkkkkkkkb',
    'wwwkkkkkkkkkkkkkkkkkk.......',
    'www..kk........kk...........',
    'ww....kk......kk............',
    'w......kk....kk.............',
    '........kkkkkk..............',
    '.........kcck...............',
  ];
  const COL = { k: 0x2a2e34, w: 0x8a5a2a, c: 0xffaa33, b: 0x0d0d0d };
  return buildPixelGunModel(SPRITE, COL, { emissive: ['c'], flashZ: -0.480 });
}

function buildPixelSG8() {
  // 👾 A barrel two rows thick, two red shells in the receiver, a wide wooden stock.
  const SPRITE = [
    '..............bbbbb.........',
    '..............bkkkb.........',
    '..............bbbbb.........',
    'wwwwkkkkkkkkkkkkkkkkkkkkkkkb',
    'wwwwkkkkkkkkkkkkkkkkkkkkkkkb',
    'wwww.........................',
    'ww....bb...bb................',
    'ww...bcb...bcb................',
    'ww....bb...bb................',
    'wwwwwwwwww...................',
  ];
  const COL = { k: 0x2a2e34, w: 0x8a5a2a, c: 0xdd3333, b: 0x0d0d0d };
  return buildPixelGunModel(SPRITE, COL, { emissive: ['c'], flashZ: -0.500, kickZ: 0.022 });
}

function buildPixelRevolver() {
  // 👾 Shorter than the rifles, with a nickel bulge for the cylinder and brass in the grip.
  const SPRITE = [
    '.......bbbbb.................',
    '......bgggggb.................',
    '.......bbbbb..................',
    '....ggkkkkkkkkkkkkkb..........',
    '....gg........................',
    '.....kk.......................',
    '.....bcb.......................',
    '......kk.......................',
    '......bb.......................',
    '.......kkk......................',
  ];
  const COL = { k: 0x2a2e34, g: 0x8a8f96, c: 0xd8a840, b: 0x0d0d0d };
  return buildPixelGunModel(SPRITE, COL, { emissive: [], flashZ: -0.330, kickZ: 0.014 });
}

function buildPixelVector() {
  // 👾 A boxy receiver over a straight magazine with a cyan strip for the rounds.
  const SPRITE = [
    '.........bbbbb...............',
    '.........bgggb...............',
    '.........bbbbb...............',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkb',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkb',
    '....kk.........kk............',
    '....kk...bcb...kk............',
    '....kk...bcb...kk............',
    '....kk...bcb...kk............',
    '....kkkkkbcbkkkk..............',
  ];
  const COL = { k: 0x2a2e34, g: 0x6a7078, c: 0x66ddaa, b: 0x0d0d0d };
  return buildPixelGunModel(SPRITE, COL, { emissive: ['c'], flashZ: -0.365, kickZ: 0.012 });
}

function buildOutlawShorty() {
  // 🤠 A sawn-off lever action with a big loop: when it is drawn it spin-cocks round that loop.
  const { g, inner, bright } = gunKit();
  const blued = gpPaint(0x2a2e36, 150, 0xa0a8b8);
  const brass = gpPaint(0xc8a040, 190, 0xfff0b0);
  const wood  = gpPaint(0x6a3a1a, 90, 0xd8a878);
  gpBox(g, brass, 0.034, 0.050, 0.100, 0, 0.010, 0.010);               // receiver
  gpBox(g, inner, 0.035, 0.010, 0.040, 0, 0.016, 0.000);               // loading gate
  gpCyl(g, blued, 0.013, 0.013, 0.200, 14, 0, 0.022, -0.140);          // barrel
  gpCyl(g, blued, 0.010, 0.010, 0.160, 12, 0, -0.004, -0.120);         // magazine tube
  gpBox(g, wood, 0.036, 0.030, 0.090, 0, 0.004, -0.100);               // forend
  gpCyl(g, blued, 0.016, 0.016, 0.010, 14, 0, 0.012, -0.200, Math.PI / 2, 0); // barrel band
  gpCyl(g, inner, 0.0085, 0.0085, 0.006, 12, 0, 0.022, -0.241);        // muzzle
  gpBox(g, brass, 0.004, 0.006, 0.004, 0, 0.037, -0.236);              // bead sight
  gpBox(g, blued, 0.012, 0.018, 0.012, 0, 0.042, 0.052, -0.4);         // hammer
  gpPlate(g, wood, [                                                    // sawn-off pistol grip
    [0.058,-0.010],[0.086,-0.026],[0.094,-0.118],[0.066,-0.132],[0.038,-0.050],[0.034,-0.014],
  ], 0.034, 0);
  // The loop lever: a ring big enough to spin the gun on.
  gpRing(g, blued, 0.026, 0.0045, [8, 20], 0, -0.050, 0.032, 0, Math.PI / 2);
  gpBox(g, blued, 0.008, 0.024, 0.010, 0, -0.024, 0.030);              // lever to receiver
  gpBox(g, bright, 0.005, 0.014, 0.005, 0, -0.030, 0.020, 0.2);        // trigger inside it
  gpDone(g, { muzzle: [0.022, -0.250], kick: 0.016 });
  g._spinPivot = new THREE.Vector3(0, -0.050, 0.032);                  // the loop
  return g;
}

// ── 🔥 FFA Legend ───────────────────────────────────────────────────────────
// The real weapon, cursed: obsidian, embers for hardware, spikes along its spine and flanks, fire off the top. One pass does it for any weapon, by reading its shape.
function _legendMats() {
  const flame = (c, op, add) => gpGlow(c, op, { depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  return {
    // PBR, not Phong, and deliberately so: _legendize keeps these in a closure
    // and animates obsidian.emissive on draw and on reload, and the finishing
    // pass would otherwise convert them and swap them off every mesh, leaving
    // the closure writing to nothing (#53). pbrMat marks them metalDone.
    obsidian: pbrMat({ surface: gunSurf().steel, color: 0x17121a, roughness: 0.22, metalness: 0.9,
                       bumpScale: 0.00035, envMapIntensity: 1.3, userData: { skinLock: true } }),
    ember:    pbrMat({ surface: gunSurf().steel, color: 0x4a0806, emissive: new THREE.Color(0xff2010),
                       emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.7, bumpScale: 0.00035,
                       userData: { skinLock: true } }),
    tip:      gpGlow(0xff2a14),
    black:    flame(0x0a0405, 0.78, false),   // the black fire, on the outside
    red:      flame(0xff2a1a, 0.85, true),    // the red inside it
    core:     flame(0xffb030, 0.90, true),    // and the hottest part
  };
}
function _legendize(g, o) {
  o = o || {};
  const M = _legendMats();
  const flash = g._flash;
  const inFlash = obj => { for (let p = obj; p; p = p.parent) if (p === flash) return true; return false; };
  // Measured at the model's own origin; the builder's resting offset goes back after.
  const at = g.position.clone();
  g.position.set(0, 0, 0); g.updateMatrixWorld(true);
  const parts = [];
  g.traverse(m => {
    if (!m.isMesh || inFlash(m) || (m.material && m.material.transparent)) return;
    const b = new THREE.Box3().setFromObject(m), sz = b.getSize(new THREE.Vector3());
    if (![sz.x, sz.y, sz.z].every(Number.isFinite)) return;
    // Big pieces go to obsidian; the small hardware -- pins, levers, rivets,
    // sights -- glows, which is what makes it read as lit from inside.
    m.material = Math.max(sz.x, sz.y, sz.z) < 0.022 ? M.ember : M.obsidian;
    parts.push({ b, sz, m });
  });
  const B = new THREE.Box3();
  parts.forEach(p => B.union(p.b));
  const len = B.max.z - B.min.z;
  const big = parts.filter(p => Math.max(p.sz.x, p.sz.y, p.sz.z) >= 0.03);
  const over = (z, f, init) => { let v = init; for (const p of big) if (z >= p.b.min.z && z <= p.b.max.z) v = f(v, p); return v; };
  const topAt  = z => over(z, (v, p) => Math.max(v, p.b.max.y), -Infinity);
  const botAt  = z => over(z, (v, p) => Math.min(v, p.b.min.y), Infinity);
  // Where the gun itself is under that spot: a box says a slanted stock is there when it is not.
  const ray = new THREE.Raycaster();
  const touch = (z, up) => {
    const from = new THREE.Vector3(0, up ? B.max.y + 0.05 : B.min.y - 0.05, z);
    ray.set(from, new THREE.Vector3(0, up ? -1 : 1, 0));
    const hit = ray.intersectObjects(big.filter(p => z >= p.b.min.z && z <= p.b.max.z).map(p => p.m), false)[0];
    return hit ? hit.point.y : NaN;
  };
  // What would stand in the way when you aim leans out to one side, then the other.
  const eye = g._sightLine && !o.scoped ? g._sightLine.rear.y - 0.006 : Infinity;
  const lean = (top, i) => top > eye ? (i % 2 ? 1 : -1) : 0;
  const sideAt = z => over(z, (v, p) => Math.min(v, p.b.min.x), Infinity);
  const zAt = f => B.max.z - f * len;          // f runs from the back (0) to the front (1)
  const S = o.scale || 1, from = o.from ?? 0.12, to = o.to ?? 0.88;
  const Y = new THREE.Vector3(0, 1, 0);
  const spike = (x, y, z, dx, dy, dz, l, r) => {
    const s = new THREE.Group();
    const body = new THREE.ConeGeometry(r, l, 5); body.translate(0, l / 2, 0);
    s.add(new THREE.Mesh(body, M.obsidian));
    const tip = new THREE.ConeGeometry(r * 0.42, l * 0.34, 5); tip.translate(0, l * 0.83, 0);
    s.add(new THREE.Mesh(tip, M.tip));
    s.position.set(x, y, z);
    s.quaternion.setFromUnitVectors(Y, new THREE.Vector3(dx, dy, dz).normalize());
    g.add(s);
  };
  // Down the spine, swept back like fins, long and short in turn.
  const nTop = o.top ?? 5;
  for (let i = 0; i < nTop; i++) {
    const z = zAt(from + (to - from) * (nTop > 1 ? i / (nTop - 1) : 0.5)), y = touch(z, true), l = (0.026 + (i % 2) * 0.012) * S;
    if (!Number.isFinite(y)) continue;
    const side = lean(y + l, i);
    spike(side * 0.010, y - 0.003, z, side * 1.6, 1, 0.45, l, 0.0075 * S);
  }
  // Out of both flanks.
  const nSide = o.side ?? 3;
  for (let i = 0; i < nSide; i++) {
    const z = zAt(from + 0.08 + (to - from - 0.16) * (nSide > 1 ? i / (nSide - 1) : 0.5));
    const x = sideAt(z), yMid = (topAt(z) + botAt(z)) / 2;
    if (!Number.isFinite(x) || !Number.isFinite(yMid)) continue;
    spike(x + 0.003, yMid, z, -1, 0.35, 0.3, 0.024 * S, 0.006 * S);
    spike(-x - 0.003, yMid, z, 1, 0.35, 0.3, 0.024 * S, 0.006 * S);
  }
  // Under the back of the stock, well clear of the hand on the grip.
  const nBot = o.bottom ?? 0;
  for (let i = 0; i < nBot; i++) {
    const z = zAt(0.03 + i * 0.07), y = touch(z, false);
    if (Number.isFinite(y)) spike(0, y + 0.003, z, 0, -1, 0.45, 0.024 * S, 0.0065 * S);
  }
  // A crown of small spikes round the muzzle.
  if (flash && o.muzzle !== false) {
    const f = flash.position;
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2, dx = Math.cos(a), dy = Math.sin(a);
      spike(f.x + dx * 0.013, f.y + dy * 0.013, f.z + 0.035, dx, dy, 0.25, 0.018 * S, 0.0045 * S);
    }
  }
  // And the fire: black outside, red inside, gold at the heart, each flame on
  // its own flicker, with embers lifting off it.
  const flames = [], embers = [];
  const cone = (r, h) => { const c = new THREE.ConeGeometry(r, h, 7, 1, true); c.translate(0, h / 2, 0); return c; };
  const FS = o.fireScale || 1, nFire = o.fires ?? 3;
  for (let i = 0; i < nFire; i++) {
    const z = zAt(from + (to - from) * ((i + 0.5) / nFire)), y = topAt(z);
    if (!Number.isFinite(y)) continue;
    const side = lean(y + 0.052 * FS, i);
    [[M.black, 0.0085, 0.040], [M.red, 0.0060, 0.031], [M.core, 0.00325, 0.017]].forEach(([mat, r, h], li) => {
      const m = gpMesh(g, cone(r * FS, h * FS), mat, side * 0.018 + (li - 1) * 0.002, y - 0.004, z, 0, 0, -side * 0.75); m.renderOrder = 2 + li; m.userData.legendFx = m.userData.noSmooth = true;   // (the smooth copy forgets that a flame stands on its base)
      flames.push({ mesh: m, s: m.scale.clone(), phase: Math.random() * 6.283, speed: 9 + Math.random() * 7 + li * 3 });
    });
    for (let k = 0; k < 3; k++) {
      const e = gpMesh(g, new THREE.BoxGeometry(0.004 * FS, 0.004 * FS, 0.004 * FS), M.core); e.userData.legendFx = true;
      embers.push({ mesh: e, x: side * 0.050, y, z, t: Math.random(), speed: 0.8 + Math.random() * 0.8,
                    phase: Math.random() * 6.283, h: 0.10 * FS });
    }
  }
  g._flames = flames; g._embers = embers; g._legendMats = M;
  g._greebled = true; g._handDetailed = true;
  g.position.copy(at);
  return g;
}
function buildLegendAK() {
  const g = _legendize(buildAK20(), { top: 5, side: 3, bottom: 2, fires: 3 });
  const M = g._legendMats;
  // 🔥 It is not held, it is lit: no hands on it, the black body glows from inside and every hard
  // edge is a hot line. Both follow g._heat, which each shot kicks up and a second or so cools.
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false });
  const bodies = [];
  g.traverse(m => { if (m.isMesh && m.material === M.obsidian && !m.userData.legendFx) bodies.push(m); });
  for (const m of bodies) {
    const ed = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 28), edgeMat);
    ed.userData.legendFx = true; m.add(ed);
  }
  // Three spikes of its own orbit the barrel, slowly, a little out of step.
  const at = g.position.clone(); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(g); g.position.copy(at);
  const orbit = new THREE.Group(); orbit.userData.legendFx = true;
  orbit.position.set((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2 + 0.01, box.min.z + (box.max.z - box.min.z) * 0.22);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2, sp = new THREE.Group();
    gpMesh(sp, new THREE.ConeGeometry(0.010, 0.056, 5), M.obsidian, 0, 0, 0, -Math.PI / 2);
    gpMesh(sp, new THREE.ConeGeometry(0.0045, 0.020, 5), M.tip, 0, 0, -0.034, -Math.PI / 2);
    sp.position.set(Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0);
    sp.userData.a = a; orbit.add(sp);
  }
  orbit.visible = false; g.add(orbit);
  g._heat = 0; g._shots = 0;
  g._onFire = () => {
    g._shots++;
    const big = g._shots % 10 === 0;                  // every tenth shot flares: a bigger spray, the whole gun white-hot
    g._heat = big ? 1 : Math.min(1, g._heat + 0.22);
    spawnLegendEmbers(g, 'breech', big ? 9 : 3, big);
    spawnLegendEmbers(g, 'muzzle', big ? 16 : 4, big);
  };
  g._tick = (dt, now, assembling) => {
    const H = g._hands;
    if (H) { if (H.rear) H.rear.visible = false; if (H.front) H.front.visible = false; }   // not in anyone's hands, not even while it forms
    if (assembling) { orbit.visible = false; return; }
    orbit.visible = true;
    orbit.rotation.z = now * 1.2;
    orbit.children.forEach((sp, i) => { sp.position.z = Math.sin(now * 2.1 + i * 2.1) * 0.012; });
    g._heat = Math.max(0, g._heat - dt * 0.55);
    const pulse = 0.5 + 0.5 * Math.sin(now * 3.2);
    M.obsidian.emissive.setHex(0xff2a10);
    M.obsidian.emissiveIntensity = 0.22 + 0.08 * pulse + g._heat * 0.95;
    edgeMat.opacity = Math.min(1, 0.4 + 0.18 * pulse + g._heat * 0.6);
  };
  g._calm = () => { orbit.visible = false; M.obsidian.emissive.setHex(0x000000); M.obsidian.emissiveIntensity = 1; };
  return g;
}
function spawnLegendEmbers(model, where, n, big) {
  try {
    const world = camera.localToWorld(_propAnchor(model, where));
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    for (let i = 0; i < n; i++) {
      const mat = new THREE.SpriteMaterial({ map: _getGlowPuffTex(), color: i % 3 ? 0xff5a1a : 0xffb030, transparent: true,
        opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
      const sp = new THREE.Sprite(mat), s0 = (big ? 0.07 : 0.045) * (0.6 + Math.random() * 0.8);
      sp.position.copy(world); sp.scale.setScalar(s0); sp.renderOrder = 999; scene.add(sp);
      const v = where === 'breech' ? right.clone().multiplyScalar(1.2 + Math.random() * 1.4)
                                   : fwd.clone().multiplyScalar(1.5 + Math.random() * 2.6).addScaledVector(right, (Math.random() - 0.5) * 1.8);
      v.add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.8 + Math.random() * 1.5, (Math.random() - 0.5) * 0.8));
      _legendEmbers.push({ sp, mat, v, life: 0, max: 0.55 + Math.random() * 0.55, s0 });
    }
    while (_legendEmbers.length > 160) { const o = _legendEmbers.shift(); scene.remove(o.sp); o.mat.dispose(); }
  } catch (e) {}
}
function buildLegendPistol() { return _legendize(buildPistol(),    { top: 3, side: 2, fires: 2, scale: 0.8, fireScale: 0.8 }); }
function buildLegendSG8() {
  const g = _legendize(buildSG8(), { top: 5, side: 3, bottom: 2, fires: 3 });
  g._spinOnFire = 640;     // ms: every shot flips the whole gun a full turn and snaps it back (see gunSpinAngle)
  return g;
}
function buildLegendSRX()    { return _legendize(buildSRX(),       { scoped: true, top: 6, side: 3, bottom: 2, fires: 3 }); }
function buildLegendVector() { return _legendize(buildVectorSMG(), { top: 4, side: 2, bottom: 1, fires: 3, scale: 0.9 }); }
// Blades: spikes down the spine of the blade only, never over the handle.
function buildLegendKnife()  { return _legendize(buildKnife(),  { top: 4, side: 0, fires: 2, from: 0.45, to: 0.92, muzzle: false, scale: 0.7, fireScale: 0.7 }); }
function buildLegendKatana() {
  const g = _legendize(buildKatana(), { top: 6, side: 0, fires: 3, from: 0.35, to: 0.95, muzzle: false, scale: 0.8, fireScale: 0.8 });
  // 🛡️ While the Deflect is up, three glowing katanas hang in front of you as a fan. They live on the camera, not on the sword,
  // so the guard pose does not drag them.
  const blades = [], shield = new THREE.Group();
  shield.visible = false; shield.position.set(0, -0.02, -0.62);
  const dark = gpPaint(0x0c0709, 170, 0x9a2a2a);
  const hot = gpGlow(0xff3a22);
  const bladeCore = gpGlow(0xffe6d8);
  const halo = gpLight(0xff1a10, 0.2, { side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group();                      // upright: hilt at the bottom, tip up
    gpMesh(b, new THREE.BoxGeometry(0.030, 0.30, 0.006), hot, 0, 0.19);
    gpMesh(b, new THREE.BoxGeometry(0.008, 0.29, 0.008), bladeCore, 0, 0.19);
    gpMesh(b, new THREE.ConeGeometry(0.0155, 0.04, 4), hot, 0, 0.36, 0, 0, Math.PI / 4).scale.z = 0.3;
    const glow = gpMesh(b, new THREE.BoxGeometry(0.048, 0.38, 0.02), halo, 0, 0.2);
    gpMesh(b, new THREE.BoxGeometry(0.075, 0.012, 0.016), dark, 0, 0.032);
    gpMesh(b, new THREE.BoxGeometry(0.016, 0.10, 0.016), dark, 0, -0.03);
    gpMesh(b, new THREE.BoxGeometry(0.022, 0.014, 0.022), hot, 0, -0.088);
    b.userData.halo = glow;
    b.userData.fan = [0.34, 0, -0.34][i];             // the tips splay out, left and right
    b.userData.home = new THREE.Vector3([-0.15, 0, 0.15][i], i === 1 ? 0.0 : -0.02, i === 1 ? 0 : 0.03);
    b.visible = false; shield.add(b); blades.push(b);
  }
  let up = 0;
  const from = new THREE.Vector3(0.04, 0.0, 0.2);     // where the sword is, relative to the shield
  g._tick = (dt, now) => {
    const buff = meleeAbilityBuff;
    const on = !!(buff && buff.type === 'deflect' && Date.now() < buff.endTime && activeSlot === 'melee');
    up = Math.max(0, Math.min(1, up + (on ? 1 : -1) * dt / 0.24));
    shield.visible = up > 0;
    if (!shield.visible) { if (shield.parent) shield.removeFromParent(); return; }
    if (!shield.parent) camera.add(shield);
    const k = up * up * (3 - 2 * up);
    blades.forEach((b, i) => {
      b.visible = true;
      const bob = Math.sin(now * 2.6 + i * 2.1) * 0.012 * k, sway = Math.sin(now * 1.7 + i * 1.3) * 0.05 * k;
      b.position.copy(from).lerp(b.userData.home, k); b.position.y += bob;
      b.rotation.set(0, (1 - k) * 3.2 * (i - 1 || 1), b.userData.fan * k + sway);
      b.scale.setScalar(Math.max(0.001, k * 0.78));
      b.userData.halo.material.opacity = 0.16 + 0.07 * Math.sin(now * 14 + i * 1.9);
    });
  };
  g._calm = () => { up = 0; shield.removeFromParent(); };
  g._legendKatanaSkin = true;
  return g;
}
function buildLegendBat()    { return _legendize(buildBat(),    { top: 5, side: 3, fires: 3, from: 0.45, to: 0.95, muzzle: false }); }
function buildLegendDaggers() {
  const g = _legendize(buildThrowingKnives(), { top: 3, side: 0, fires: 2, from: 0.25, to: 0.86, muzzle: false, scale: 0.55, fireScale: 0.55 });
  const ammo = g._parts && g._parts.ammo;
  const kids = ammo ? ammo.children : [];
  const glowMat = gpLight(0xff1a12, 0.48, { side: THREE.DoubleSide });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xff3328, transparent: true, opacity: 0.88 });
  const bloodMat = gpLight(0x9d0808, 0.62);
  const addAura = (kn, spectral) => {
    gpMesh(kn, new THREE.BoxGeometry(0.045, 0.006, 0.155), glowMat, 0, 0.001, -0.082).userData.legendFx = true;
    const drip = gpBall(kn, bloodMat, 0.008, 0.011, 0.004, -0.120, 7, 5); drip.scale.set(0.65, 0.35, 1.8); drip.userData.legendFx = true;
    kn.traverse(m => {
      if (!m.isMesh || m.userData.legendFx) return;
      const ed = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25), edgeMat);
      ed.userData.legendFx = true; m.add(ed);
    });
    if (spectral) {
      kn.scale.setScalar(1.08);
      kn.traverse(m => { if (m.isMesh && m.material && m.material.transparent) m.material.opacity = Math.max(m.material.opacity || 0, 0.58); });
    }
  };
  // Two in the hand, spread like open scissors; the third hangs over them.
  const thorns = g.children.filter(c => c.isGroup && c !== ammo);
  if (kids[0]) { kids[0].position.set(-0.034, 0, -0.010); kids[0].rotation.set(0,  0.30,  0.16); addAura(kids[0], false); }
  if (kids[1]) { kids[1].position.set( 0.034, 0, -0.010); kids[1].rotation.set(0, -0.30, -0.16); addAura(kids[1], false); }
  if (kids[2]) { kids[2].position.set(0, 0.090, -0.040); kids[2].rotation.set(-0.20, 0, 0); addAura(kids[2], true); }
  // Thorns and fire belong to the daggers, and leave the hand with them.
  thorns.forEach((t, i) => { if (kids[i]) { t.position.set(0, 0.002, -0.012); kids[i].add(t); } });
  g._flames.forEach((f, i) => { const m = f.mesh; m.position.set(m.position.x, 0.002, -0.050); kids[i < 3 ? 0 : 1].add(m); });
  g._embers.forEach((e, i) => { e.y = 0.004; e.z = -0.050; kids[i < 3 ? 0 : 1].add(e.mesh); });
  g._legendDaggerSkin = true;
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.118, 0), front: new THREE.Vector3(0, 0.118, -0.2) };     // you aim over the third one, not through it
  const oldTick = g._tick, oldCalm = g._calm, float = kids[2], base = float && { y: float.position.y, rz: float.rotation.z };
  g._tick = (dt, now, assembling) => {
    if (oldTick) oldTick(dt, now, assembling);
    if (!float || assembling) return;
    float.position.y = base.y + Math.sin(now * 4.2) * 0.010;
    float.rotation.z = base.rz + Math.sin(now * 2.8) * 0.18;
  };
  g._calm = () => {
    if (oldCalm) oldCalm();
    if (float) { float.position.y = base.y; float.rotation.z = base.rz; }
  };
  return g;
}

// 🏹 FFA Legend Bow, in separate pieces so its entrance can unfold them: the riser, two strings, two limbs like swept wings, the arrow.
function buildLegendBow() {
  const g = new THREE.Group();
  const M = _legendMats();
  const hot = gpGlow(0xff3a22);
  const stringMat = gpGlow(0xff6a4a);
  const grip = GUN_MATS.grip(), bright = GUN_MATS.bright();
  const role = (name, side) => { const p = new THREE.Group(); p.userData.bowRole = name; p.userData.bowSide = side || 1; g.add(p); return p; };
  // Riser: the single piece it begins as.
  const riser = role('riser');
  gpPlate(riser, M.obsidian, [[0.070,0.070],[0.046,0.086],[0.010,0.030],[0.008,-0.030],[0.046,-0.086],[0.070,-0.070],[0.058,0.000]], 0.026, 0);
  gpBox(riser, M.obsidian, 0.024, 0.020, 0.090, 0, 0.000, -0.028);
  gpCyl(riser, M.obsidian, 0.016, 0.016, 0.030, 12, 0, 0.000, -0.084);
  gpBox(riser, hot, 0.004, 0.006, 0.080, 0.0135, 0.000, -0.028);
  gpBox(riser, hot, 0.004, 0.006, 0.080, -0.0135, 0.000, -0.028);
  gpPlate(riser, grip, [[0.062,-0.006],[0.086,-0.020],[0.088,-0.084],[0.060,-0.096],[0.040,-0.046],[0.038,-0.010]], 0.030, 0);
  gpTrigger(riser, M.obsidian, bright, -0.016, 0.046, { r: 0.019, wire: 0.0034, h: 0.015, up: 0.008 });
  gpBox(riser, M.obsidian, 0.018, 0.014, 0.030, 0.018, 0.006, 0.020);
  // Limbs: swept blades that fold out like wings, hinged at the riser.
  const NOCK = new THREE.Vector3(0, 0, 0.156);
  [1, -1].forEach(sd => {
    const pivot = new THREE.Vector3(0, sd * 0.075, 0.050);
    const limb = role('limb', sd); limb.position.copy(pivot);
    const blade = new THREE.Group(); blade.position.copy(pivot).negate(); limb.add(blade);
    const pts = [[0.054,0.062],[0.068,0.104],[0.094,0.150],[0.114,0.196],[0.084,0.164],[0.074,0.128],[0.052,0.094],[0.044,0.070]]
      .map(([z, y]) => [z, y * sd]);
    gpPlate(blade, M.obsidian, sd > 0 ? pts : pts.slice().reverse(), 0.014, 0);
    gpBox(blade, hot, 0.0045, 0.100, 0.0045, 0.0075, sd * 0.130, 0.080, sd * 0.44);
    gpBox(blade, hot, 0.0045, 0.100, 0.0045, -0.0075, sd * 0.130, 0.080, sd * 0.44);
    gpMesh(blade, new THREE.ConeGeometry(0.0075, 0.030, 5), M.tip, 0, sd * 0.203, 0.117, sd * 0.44 + (sd > 0 ? 0 : Math.PI));
    // Its string, from the limb tip back to the nock.
    const str = role('string', sd); str.position.copy(NOCK);
    const tipPos = new THREE.Vector3(0, sd * 0.198, 0.114);
    const dy = tipPos.y - NOCK.y, dz = tipPos.z - NOCK.z, len = Math.hypot(dy, dz);
    gpMesh(str, new THREE.BoxGeometry(0.0045, len, 0.0045), stringMat, 0, dy / 2, dz / 2, Math.atan2(dz, dy));
  });
  // The arrow, nocked: dark shaft, a red head, red fletching.
  const arrow = role('arrow');
  gpCyl(arrow, M.obsidian, 0.0055, 0.0055, 0.340, 8, 0, 0.000, -0.014);
  gpCyl(arrow, M.obsidian, 0.0170, 0.0170, 0.044, 12, 0, 0.000, -0.166);
  gpCyl(arrow, hot, 0.0170, 0.0055, 0.030, 12, 0, 0.000, -0.202);
  gpCyl(arrow, hot, 0.0178, 0.0178, 0.005, 12, 0, 0.000, -0.150);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    gpBox(arrow, hot, 0.003, 0.024, 0.026, Math.cos(a) * 0.010, Math.sin(a) * 0.010, 0.140, 0, 0, a);
  }
  gpCyl(arrow, bright, 0.0075, 0.0075, 0.012, 8, 0, 0.000, 0.158);
  const flash = gpFlashBall(0xff4422, 0.026); flash.position.set(0, 0, -0.222); g.add(flash); flash.visible = false;
  g._flash = flash; g._kickZ = 0.012; g._legendMats = M; g._greebled = true; g._handDetailed = true;
  g._tick = (dt, now, assembling) => { if (!assembling) stringMat.color.setHSL(0.02, 1, 0.6 + 0.12 * Math.sin(now * 5)); };
  // Aimed just over the upper wing: its red tip stood in the middle of the view.
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.228, 0.150), front: new THREE.Vector3(0, 0.228, -0.150) };
  g.position.set(0.12, -0.1, -0.25);
  return g;
}
// 🔦 Taser -> Night Watch, off Andy's picture: a black slab with two chrome teeth, a torch between them, a red rocker, a ridged grip, a wrist cord. No lettering.
// It crackles between the teeth now and then, hard when you fire, and again as it is drawn.
function buildNightWatch() {
  const { g, M, plate, box, rod, finish } = lpKit(), bits = lpBits(g, M);
  const matte = (color, rough, metal) => { const m = gpFinish(color, rough, metal, 'polymer'); m.flatShading = true; return m; };
  const shell = matte(0x2a2c31, .52, .16), face = matte(0x383b42, .50, .16), groove = matte(0x131417, .70, .05), ridge = matte(0x43464e, .54, .16);
  const chrome = lpSteel(0xe4e8ee, .14, .95), red = matte(0xd8302a, .38, .08), white = gpGlow(0xf2f4f6);
  const torch = gpGlow(0xfff6cf);
  const spark = gpLight(0x9fd8ff, 0.95);
  red.emissive = new THREE.Color(0x360400);
  const mesh = (geo, mat, x, y, z) => { const m = gpMesh(g, geo, mat, x, y, z); m.castShadow = true; return m; };
  const slab = (mat, w, outline) => {                                                       // cut square-edged, so the strips and ridges sit proud of it
    const shape = new THREE.Shape(); outline.forEach(([z, y], i) => (i ? shape.lineTo(z, y) : shape.moveTo(z, y))); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(w / 2, 0, 0); return mesh(geo, mat, 0, 0, 0);
  };
  // ── the slab
  slab(shell, 0.0480, [[-0.112, -0.016], [-0.112, 0.008], [-0.094, 0.016], [-0.004, 0.018], [0.010, 0.022], [0.100, 0.022], [0.110, 0.014], [0.110, -0.016], [0.100, -0.022], [-0.002, -0.020], [-0.096, -0.020]]);
  slab(shell, 0.0420, [[-0.118, -0.013], [-0.118, 0.004], [-0.111, 0.009], [-0.111, -0.017]]);
  // the raised plate on top, nose end, left blank
  box(face, 0.0300, 0.0018, 0.0540, 0, 0.0176, -0.052); box(face, 0.0220, 0.0018, 0.0120, 0, 0.0170, -0.084); for (const x of [-0.0156, 0.0156]) box(groove, 0.0008, 0.0010, 0.0540, x, 0.0178, -0.052);
  // the speaker: a star of little slots
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; box(groove, 0.0022, 0.0010, 0.0072, Math.sin(a) * 0.0088, 0.0223, 0.040 + Math.cos(a) * 0.0088, 0, a, 0); }
  mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0010, 10), groove, 0, 0.0223, 0.040);
  // the ridged grip
  for (let i = 0; i < 5; i++) { const z = 0.030 + i * 0.0155; for (const s of [-1, 1]) { box(ridge, 0.0022, 0.0340, 0.0100, s * 0.0244, 0.000, z); box(groove, 0.0012, 0.0360, 0.0022, s * 0.0242, 0.000, z + 0.0076); } box(groove, 0.0120, 0.0008, 0.0022, -0.016, 0.0223, z + 0.0076); box(groove, 0.0120, 0.0008, 0.0022, 0.016, 0.0223, z + 0.0076); }
  box(shell, 0.0200, 0.0100, 0.0100, 0, 0.012, 0.113); box(groove, 0.0080, 0.0050, 0.0102, 0, 0.012, 0.1135);
  // chrome strips along the sides
  for (const s of [-1, 1]) { box(chrome, 0.0014, 0.0042, 0.0860, s * 0.0244, -0.0095, -0.062); box(groove, 0.0010, 0.0012, 0.1000, s * 0.0242, 0.0035, -0.058); }
  // the red rocker, on the side you see
  box(groove, 0.0040, 0.0200, 0.0300, -0.0250, 0.002, 0.000); box(red, 0.0040, 0.0150, 0.0130, -0.0278, 0.002, -0.0064, 0, 0.14, 0); box(red, 0.0040, 0.0150, 0.0130, -0.0270, 0.002, 0.0064, 0, -0.14, 0);
  box(white, 0.0006, 0.0070, 0.0012, -0.0304, 0.002, -0.0064); { const o = mesh(new THREE.TorusGeometry(0.0026, 0.0006, 5, 12), white, -0.0296, 0.002, 0.0064); o.rotation.y = Math.PI / 2; }
  // ── the nose: two teeth on their lobes and the torch between
  for (const s of [-1, 1]) {
    const x = s * 0.0150;
    rod(shell, 0.0110, -0.134, -0.100, -0.003, x); rod(chrome, 0.0098, -0.139, -0.134, -0.003, x);
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; box(M.dark, 0.0012, 0.0012, 0.0042, x + Math.cos(a) * 0.0096, -0.003 + Math.sin(a) * 0.0096, -0.1366); }
    rod(M.dark, 0.0060, -0.1405, -0.1390, -0.003, x);
    const tooth = mesh(new THREE.ConeGeometry(0.0064, 0.0120, 8), chrome, x, -0.003, -0.1455); tooth.rotation.x = -Math.PI / 2;
  }
  rod(chrome, 0.0096, -0.122, -0.115, 0.001, 0); rod(M.dark, 0.0074, -0.1232, -0.1218, 0.001, 0); mesh(new THREE.SphereGeometry(0.0056, 10, 8), torch, 0, 0.001, -0.1228).scale.z = 0.4;
  // ── the wrist cord, braided: a loop from the butt, hanging off the near side
  {
    const curve = new THREE.CatmullRomCurve3([[-0.004, 0.012, 0.114], [-0.026, 0.004, 0.130], [-0.050, -0.026, 0.122], [-0.062, -0.058, 0.094], [-0.052, -0.074, 0.062], [-0.036, -0.058, 0.060], [-0.030, -0.028, 0.092], [-0.016, 0.004, 0.118], [0.000, 0.012, 0.114]].map(p => new THREE.Vector3(...p)));
    mesh(new THREE.TubeGeometry(curve, 64, 0.0027, 6, false), groove, 0, 0, 0);
    for (let i = 2; i < 30; i++) { const p = curve.getPoint(i / 32); mesh(new THREE.OctahedronGeometry(0.0033, 0), ridge, p.x, p.y, p.z).scale.set(0.9, 0.9, 0.9); }
    box(ridge, 0.0090, 0.0090, 0.0140, -0.015, 0.006, 0.124, 0.3, -0.7, 0);
  }
  // ── the crackle between the teeth
  const arcs = new THREE.Group(); arcs.position.set(0, -0.003, -0.1525); arcs.userData.noWorld = true; g.add(arcs);
  const legs = [];
  for (let i = 0; i < 7; i++) { const m = gpMesh(arcs, new THREE.BoxGeometry(1, 0.0013, 0.0013), spark); m.userData.noSmooth = true; m.userData.noWorld = true; legs.push(m); }
  const strike = big => {
    let px = -0.0150, py = 0;
    legs.forEach((m, i) => {
      const nx = -0.0150 + 0.0300 * (i + 1) / legs.length, ny = i === legs.length - 1 ? 0 : (Math.random() - 0.5) * (big ? 0.016 : 0.008);
      m.position.set((px + nx) / 2, (py + ny) / 2, (Math.random() - 0.5) * 0.003); m.scale.set(Math.hypot(nx - px, ny - py), big ? 1.5 : 1, big ? 1.5 : 1); m.rotation.z = Math.atan2(ny - py, nx - px);
      px = nx; py = ny;
    });
  };
  arcs.visible = false;
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.034, 0.100), front: new THREE.Vector3(0, 0.030, -0.110) };
  g._anchorOverride = { mag: { x: 0, y: -0.010, z: 0.090 }, breech: { x: 0, y: 0.010, z: 0.100 } };
  g.userData.hands = { rear: [0.006, -0.040, 0.066], front: [-0.040, -0.044, 0.020] };
  finish(-0.003, -0.156, 0.012); g.position.set(0.104, -0.098, -0.315);
  let burst = 0, wait = 1.2, live = 0;
  g._onFire = () => { burst = 0.40; };
  g._calm = () => { burst = 0; live = 0; arcs.visible = false; };
  g._tick = (dt, now, assembling) => {
    burst = Math.max(0, burst - dt); live = Math.max(0, live - dt); wait -= dt;
    if (wait <= 0) { wait = 1.1 + Math.random() * 1.6; live = 0.16; }
    const on = burst > 0 || live > 0 || !!assembling;
    arcs.visible = on && Math.random() > 0.12;
    if (on) strike(burst > 0);
  };
  return g;
}
// 🏰 RPG-7 -> Siegebreaker. An iron RPG with wooden arms folded along its sides. Aiming swings two ballista arms and four struts out and draws the string.
// fire: the string snaps, dust · reload: a crank turns three times, a new rocket slides on · look: a small hologram castle, and a bolt that knocks it down. For show only.
function buildSiegebreaker() {
  const g = new THREE.Group();
  const iron = _skM(0x3a3f48, 120, 0xaab4c4), iron2 = _skM(0x4d5460, 140, 0xc0cad8), bronze = _skM(0xb8864a, 190, 0xfff0b8), wood = _skM(0x8a5a2e, 70, 0xe0b080);
  const rope = new THREE.MeshPhongMaterial({ color: 0xd9c79a, shininess: 30 }), dark = new THREE.MeshPhongMaterial({ color: 0x14171b, shininess: 20 });
  const rkM = _skM(0xa9b2ba, 200, 0xffffff), red = _skM(0xd6281f, 120, 0xffb0a0);
  // the body: a compact iron box with bronze straps, a rear cone and a plain grip
  gpBox(g, iron, 0.062, 0.070, 0.300, 0, 0.012, 0.000);
  gpBox(g, iron2, 0.070, 0.078, 0.020, 0, 0.012, -0.160);
  gpBox(g, dark, 0.036, 0.036, 0.004, 0, 0.020, -0.171);
  gpBox(g, iron2, 0.056, 0.008, 0.200, 0, 0.051, -0.020);
  for (const z of [-0.09, 0.03, 0.12]) gpBox(g, bronze, 0.066, 0.074, 0.010, 0, 0.012, z);
  gpCyl(g, bronze, 0.020, 0.040, 0.050, 12, 0, 0.012, 0.175);
  gpBox(g, iron2, 0.006, 0.014, 0.020, 0, 0.060, 0.110);
  _skGrip(g, wood, -0.040);
  // the rail and the rocket: both slide forward when it deploys
  const rail = new THREE.Group(); g.add(rail);
  for (const s of [-1, 1]) gpMesh(rail, new THREE.BoxGeometry(0.008, 0.008, 0.300), bronze, s * 0.016, 0.058, -0.150);
  gpBox(rail, iron2, 0.044, 0.004, 0.300, 0, 0.0535, -0.150);
  const rocket = new THREE.Group(); g.add(rocket);
  gpMesh(rocket, new THREE.CylinderGeometry(0.0165, 0.0165, 0.200, 12), rkM, 0, 0, -0.100, Math.PI / 2);
  gpMesh(rocket, new THREE.ConeGeometry(0.0165, 0.052, 12), red, 0, 0, -0.226, -Math.PI / 2);
  gpMesh(rocket, new THREE.CylinderGeometry(0.0170, 0.0170, 0.012, 12), red, 0, 0, -0.165, Math.PI / 2);
  for (const [w, h] of [[0.040, 0.003], [0.003, 0.040]]) gpMesh(rocket, new THREE.BoxGeometry(w, h, 0.026), iron2, 0, 0, -0.012);
  // the two ballista arms: wood and iron, bronze tips; pivoted at the front shoulders, folded back along the body
  const arms = [];
  for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * 0.036, 0.040, -0.100); pivot.rotation.order = 'YXZ'; g.add(pivot);
    const part = (geo, mat, x, y, z, ry = 0) => { const m = gpMesh(pivot, geo, mat, s * x, y, z, 0, s * ry); return m; };
    part(new THREE.CylinderGeometry(0.016, 0.016, 0.034, 12), bronze, 0, 0, 0);                         // the torsion bundle at the root
    part(new THREE.BoxGeometry(0.190, 0.012, 0.020), wood, 0.100, 0, 0);                               // the limb
    part(new THREE.BoxGeometry(0.050, 0.012, 0.016), wood, 0.205, 0, -0.010, -0.45);                   // its tip, bent forward
    for (const x of [0.040, 0.110, 0.160]) part(new THREE.BoxGeometry(0.008, 0.016, 0.024), iron2, x, 0, 0);   // iron bands
    const tip = part(new THREE.SphereGeometry(0.0085, 8, 6), bronze, 0.228, 0, -0.022);
    arms.push({ pivot, s });
  }
  // the four stabiliser struts: folded flat against the body, they drop down and out when it deploys
  const struts = [];
  for (const [z, fz] of [[-0.080, 1], [0.090, -1]]) for (const s of [-1, 1]) {
    const sg = new THREE.Group(); sg.position.set(s * 0.032, -0.026, z); sg.rotation.order = 'ZXY'; g.add(sg);
    gpMesh(sg, new THREE.BoxGeometry(0.008, 0.110, 0.008), iron2, 0, -0.055);
    gpMesh(sg, new THREE.BoxGeometry(0.026, 0.006, 0.022), bronze, 0, -0.112);
    struts.push({ sg, s, fz });
  }
  // the crank on the right side
  const crank = new THREE.Group(); crank.position.set(0.034, 0.000, 0.060); g.add(crank);
  gpMesh(crank, new THREE.CylinderGeometry(0.006, 0.006, 0.040, 8), bronze, 0.012, 0, 0, 0, 0, Math.PI / 2);
  gpMesh(crank, new THREE.BoxGeometry(0.008, 0.044, 0.008), bronze, 0.030, 0.022);
  gpBall(crank, wood, 0.0095, 0.034, 0.044, 0);
  // the bowstring: two cords from the arm tips to the nock, which rides back and forth along the rail
  const cord = () => { const m = gpMesh(g, new THREE.BoxGeometry(0.007, 0.007, 1), rope); m.userData.eqFx = true; return m; };
  const cordA = cord(), cordB = cord();
  const nock = gpBall(g, bronze, 0.0085, 0, 0, 0); nock.userData.eqFx = true;
  const seg = (m, a, b) => { const d = b.clone().sub(a), len = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(1, 1, Math.max(0.0001, len)); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.multiplyScalar(1 / Math.max(len, 1e-6))); };
  // dust
  const puffs = [];
  for (let i = 0; i < 14; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: _getSmokeTex(), transparent: true, depthWrite: false, color: 0xd9cdb6, opacity: 0 })); sp.visible = false; sp.userData.eqFx = true; g.add(sp); puffs.push({ sp, age: 9, v: new THREE.Vector3() }); }
  const puff = (p, n, spread = 0.05, scale = 1) => { for (let i = 0; i < n; i++) { const q = puffs.find(x => x.age >= 1); if (!q) return; q.sp.position.copy(p); q.age = 0; q.sc = scale; q.v.set((Math.random() - 0.5) * spread, 0.02 + Math.random() * 0.04, (Math.random() - 0.5) * spread); q.sp.visible = true; } };
  // the inspect hologram: a little cube castle, a miniature bolt, and the ring it stands on
  const holo = new THREE.Group(); holo.userData.eqFx = true; holo.position.set(0, 0.020, -0.640); holo.visible = false; g.add(holo);
  const holoM = gpLight(0x66e8ff, 0.6);
  const C = 0.016, cubeGeo = new THREE.BoxGeometry(C * 0.94, C * 0.94, C * 0.94), cubes = [];
  const addCube = (i, j, k) => { const m = gpMesh(holo, cubeGeo, holoM, i * C, k * C + C / 2, j * C); cubes.push({ m, home: m.position.clone(), v: new THREE.Vector3(), sp: new THREE.Vector3() }); };
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    if (Math.abs(i) !== 3 && Math.abs(j) !== 3) continue;
    const corner = Math.abs(i) === 3 && Math.abs(j) === 3, h = corner ? 5 : 2;
    for (let k = 0; k < h; k++) { if (i === 0 && j === 3 && k < 2) continue; addCube(i, j, k); }       // (a gateway in the front wall)
    if (corner) addCube(i, j, 5); else if (((i + j) & 1) === 0) addCube(i, j, h);                      // towers and battlements
  }
  for (let k = 0; k < 5; k++) addCube(0, 0, k);
  for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 0; k < 2; k++) addCube(i, j, k);   // the keep
  const ring = gpRing(holo, holoM, 0.075, 0.0016, [6, 40], 0, -0.004, 0, Math.PI / 2);
  const mini = new THREE.Group(); mini.userData.eqFx = true; mini.visible = false; g.add(mini);
  gpMesh(mini, new THREE.CylinderGeometry(0.0045, 0.0045, 0.040, 8), bronze, 0, 0, 0, Math.PI / 2);
  gpMesh(mini, new THREE.ConeGeometry(0.0055, 0.016, 8), red, 0, 0, -0.028, -Math.PI / 2);
  // ── the machine ────────────────────────────────────────────────────────────────
  const A_OPEN = 0.25, RAIL = new THREE.Vector3(), tipL = new THREE.Vector3(), tipR = new THREE.Vector3(), nk = new THREE.Vector3(), tmp = new THREE.Vector3();
  let dep = 0, draw = 0, rec = 0, was = false, wi = -1, wasReload = false, clunked = false, collapsed = false, impact = -1, shot = -1, hitFlash = 0;
  g._calm = () => { dep = 0; rec = 0; collapsed = false; holo.visible = false; mini.visible = false; for (const q of puffs) { q.age = 9; q.sp.visible = false; } };
  g._tick = (dt, now, assembling) => {
    if (wi < 0) wi = WEAPONS.findIndex(w => w.id === 'rpg');
    if (assembling) { g._calm(); dep = 0; poseAll(0, 0, 0, 1, 1, 0); return; }
    const pool = (typeof weaponAmmo !== 'undefined' && weaponAmmo[wi]) || null;
    const t0 = g._reloadStart && g._reloadDur ? (Date.now() - g._reloadStart) / g._reloadDur : -1;
    const inspecting = !!g._inspectMode && t0 >= 0 && t0 < 1, reloading = !g._inspectMode && t0 >= 0 && t0 < 1;
    // reload: the crank, the string, the new rocket
    let crankA = crank.rotation.x, drawT, rocketSlide = 1, rocketVis;
    const ammoLeft = pool ? pool.ammo > 0 : true;
    let target = (typeof isADS !== 'undefined' && isADS) ? 1 : 0;
    if (reloading) {
      target = 1;
      crankA = Math.PI * 6 * gpEase(gpClamp((t0 - 0.04) / 0.48));
      drawT = gpEase(gpClamp((t0 - 0.52) / 0.18));
      rocketSlide = gpEase(gpClamp((t0 - 0.72) / 0.16)); rocketVis = t0 > 0.72;
      if (t0 > 0.88 && !clunked) { clunked = true; rec = 0.5; puff(tmp.set(0, 0.07, 0.04), 4, 0.06); playEquipSound('slam'); }
      wasReload = true;
    } else { clunked = false; if (wasReload) { crankA = 0; wasReload = false; } rocketVis = ammoLeft; }
    // inspect: the whole show on one timeline
    let f = -1;
    if (inspecting) {
      f = gpHold(t0, 0.16, 0.86);
      target = f;
      const holoK = t0 < 0.16 ? 0 : t0 < 0.24 ? gpEase((t0 - 0.16) / 0.08) : t0 < 0.80 ? 1 : 1 - gpEase((t0 - 0.80) / 0.08);
      holo.visible = holoK > 0.01; holoM.opacity = 0.6 * holoK * (0.85 + 0.15 * Math.sin(now * 40)); holo.scale.set(1, Math.max(0.05, holoK), 1);
      ring.rotation.z = now * 1.5;
      drawT = gpEase(gpClamp((t0 - 0.28) / 0.12));                                                   // the string comes back...
      rocketVis = true;
      if (t0 >= 0.42 && shot < 0) { shot = now; rec = 1; puff(tmp.set(0, 0.075, -0.06), 6, 0.10); }   // ...and snaps: a miniature bolt goes for the castle
      if (shot >= 0) { const k = (now - shot) / 0.16; mini.visible = k < 1 && !collapsed; if (k >= 1 && !collapsed) { collapsed = true; impact = now; hitFlash = 1; for (const c of cubes) { c.v.set(c.home.x * 5 + (Math.random() - 0.5) * 0.15, 0.22 + Math.random() * 0.34, c.home.z * 5 + (Math.random() - 0.5) * 0.15); c.sp.set(Math.random() * 8, Math.random() * 8, Math.random() * 8); } puff(tmp.set(0, 0.03, -0.64), 8, 0.14, 2.2); playEquipSound('slam'); }
        if (k < 1) { mini.position.set(0, 0.080 + 0.05 * Math.sin(k * Math.PI), -0.26 - k * 0.40); mini.rotation.x = -0.15 * Math.cos(k * Math.PI); } }
      if (collapsed) for (const c of cubes) {                                                      // a pile of cubes
        c.v.y -= 1.7 * dt; c.m.position.addScaledVector(c.v, dt);
        if (c.m.position.y < C / 2) { c.m.position.y = C / 2; c.v.y *= -0.22; c.v.x *= 0.6; c.v.z *= 0.6; c.sp.multiplyScalar(0.7); }
        c.m.rotation.x += c.sp.x * dt; c.m.rotation.y += c.sp.y * dt; c.m.rotation.z += c.sp.z * dt;
      }
      hitFlash = Math.max(0, hitFlash - dt * 4); if (hitFlash > 0) holoM.opacity = Math.min(1, holoM.opacity + hitFlash * 0.5);
    } else {
      if (holo.visible || shot >= 0 || collapsed) { holo.visible = false; mini.visible = false; shot = -1; collapsed = false; for (const c of cubes) { c.m.position.copy(c.home); c.m.rotation.set(0, 0, 0); } }
    }
    if (f >= 0) dep = f; else dep += (target - dep) * Math.min(1, dt * 9);
    // fire: the string snaps, the arms kick back, the dust goes up
    if (drawT === undefined) drawT = rocketVis && dep > 0.5 ? dep : 0;
    draw += (drawT - draw) * Math.min(1, dt * (drawT < draw ? 40 : 7));
    if (!inspecting && !reloading && !ammoLeft) draw = 0;                                           // sprung: nothing on the string
    rec = Math.max(0, rec - dt * 0) * Math.exp(-dt * 8);
    poseAll(dep, draw, rec, rocketVis ? 1 : 0, rocketSlide, crankA);
    for (const q of puffs) {
      if (q.age >= 1) { q.sp.visible = false; continue; }
      q.age = Math.min(1, q.age + dt * 1.1); q.sp.position.addScaledVector(q.v, dt); q.sp.scale.setScalar((0.025 + q.age * 0.10) * (q.sc || 1)); q.sp.material.opacity = 0.55 * (1 - q.age);
    }
  };
  // the string and the arms react to the shot through _onFire; the rocket vanishes because the ammo hits zero
  const onShot = () => { rec = 1; draw = 0; puff(nk.set(0, 0.075, -0.05), 5, 0.10); puff(tipL, 2, 0.05); puff(tipR, 2, 0.05); };
  g._onFire = onShot;
  function poseAll(d, dr, rc, vis, slide, crankA) {
    const e = gpEase(gpClamp(d));
    rail.position.set(0, 0, 0.14 * (1 - e));
    rocket.visible = !!vis;
    rocket.position.set(0, 0.079 - 0.075 * (1 - slide), 0.10 * (1 - e));
    crank.rotation.x = crankA;
    for (const a of arms) {
      const th = THREE.MathUtils.lerp(-Math.PI / 2, A_OPEN, e) - 0.30 * rc;
      a.pivot.rotation.set(0, a.s * th, 0);
    }
    for (const s of struts) { const open = gpEase(gpClamp((d - 0.15) / 0.85)); s.sg.rotation.set(THREE.MathUtils.lerp(-s.fz * Math.PI / 2, s.fz * 0.40, open), 0, s.s * 0.35 * open); }
    // the string: tips of the arms to the nock
    const L = 0.228, th = THREE.MathUtils.lerp(-Math.PI / 2, A_OPEN, e) - 0.30 * rc;
    tipR.set(0.036 + L * Math.cos(th), 0.040, -0.100 - L * Math.sin(th)); tipL.set(-tipR.x, 0.040, tipR.z);
    nk.set(0, 0.079, THREE.MathUtils.lerp(tipR.z, 0.012, dr));
    cordA.visible = cordB.visible = nock.visible = d > 0.35;
    if (cordA.visible) { seg(cordA, tipR, nk); seg(cordB, tipL, nk); nock.position.copy(nk); }
  }
  poseAll(0, 0, 0, 1, 1, 0);
  _skFinish(g, -0.290, 0.079, 0.030);
  return g;
}
function buildSpiderMine() {
  const g = new THREE.Group();
  const S = _spiderParts(g);
  const off = new THREE.Vector3(), tmp = new THREE.Vector3();
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let nextClick = 0;
  g._spiderApi = S;
  g._tick = (dt, now, assembling) => {
    if (assembling || (typeof itemInspect !== 'undefined' && itemInspect && itemInspect.model === g)) return;
    const winding = typeof grenadeWindupT !== 'undefined' && grenadeWindupT < 1;                          // the pin is out
    S.eyeM.color.setHex(winding ? 0xff2a1a : (Math.sin(now * 3) > 0.35 ? 0xff3a2a : 0x4a0a08));
    if (winding && now > nextClick) { nextClick = now + 0.09; try { _itemInspectBeat(2300, 0.05); } catch (e) {} }
    S.pose(0, 0, 0, now, null);
  };
  // the inspect: the grenade sprouts legs, crawls onto the wrist, stares, beeps, is shaken off and jumps back into the palm
  g._itemInspectKind = 'spiderMine';
  g._itemInspectFrame = t => {
    const unfold = t < 0.12 ? 0 : t < 0.22 ? sm((t - 0.12) / 0.10) : t < 0.84 ? 1 : 1 - sm((t - 0.84) / 0.10);
    const crawl = sm((t - 0.24) / 0.26) * (1 - sm((t - 0.80) / 0.08));                                    // 0 in the palm, 1 on the wrist
    const walking = (t > 0.24 && t < 0.50) ? 1 : 0;
    off.set(0.075 * crawl, -0.030 * crawl, 0.115 * crawl);
    if (t > 0.80 && t < 0.88) off.y += 0.07 * Math.sin((t - 0.80) / 0.08 * Math.PI);                    // the jump back
    const stare = sm((t - 0.50) / 0.04) * (1 - sm((t - 0.68) / 0.04));
    S.eyeM.color.setHex(t > 0.50 && t < 0.70 ? (Math.floor(t * 40) % 2 ? 0xff5a3a : 0xff1a0a) : 0xff3a2a);
    S.pose(unfold, 0.022 * stare, walking, t * 1.0, off);
    if (t > 0.66 && t < 0.80) {                                                                            // the player panics and shakes their hand
      const k = Math.sin((t - 0.66) / 0.14 * Math.PI), m = itemInspect && itemInspect.model;
      if (m) { m.position.x += (Math.random() - 0.5) * 0.045 * k; m.position.y += (Math.random() - 0.5) * 0.035 * k; m.rotation.z += (Math.random() - 0.5) * 0.5 * k; }
    }
  };
  g._itemInspectEnd = () => { S.pose(0, 0, 0, 0, null); };
  g._calm = g._itemInspectEnd;
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}
// 🪽 Minigun -> Stormwing. Grey metal and blue light, and two folded wings. Aiming opens them and four more barrels fire along; fire a lot and flames come out of the back.
// The four extra barrels are for show: the numbers are the minigun's.
function buildStormwing() {
  const g = new THREE.Group();
  const gray = _skM(0x9aa6b4, 220, 0xffffff), mid = _skM(0x6f7a88, 170, 0xdde6f0), dark = _skM(0x3a424d, 90, 0x9aa8b8);
  const blue = gpGlow(0x39b8ff);
  const flashM = gpGlow(0x9fe4ff);
  gpBox(g, gray, 0.076, 0.072, 0.170, 0, 0.004, 0.040);                  // the housing
  gpBox(g, mid, 0.077, 0.010, 0.150, 0, 0.038, 0.040);                   // the top plate
  for (const s of [-1, 1]) gpBox(g, blue, 0.0025, 0.010, 0.120, s * 0.0390, 0.010, 0.040);   // light strips down both sides
  gpBox(g, blue, 0.040, 0.0025, 0.080, 0, 0.0415, 0.040);                // and one across the top
  gpCyl(g, mid, 0.040, 0.040, 0.040, 16, 0, 0.004, -0.058);              // the front trunnion
  gpRing(g, blue, 0.038, 0.0025, [6, 24], 0, 0.004, -0.080);
  gpCyl(g, dark, 0.034, 0.034, 0.026, 16, 0, 0.004, -0.036);             // the rotor face
  // the spinning cluster: the render loop turns THIS on z while the trigger is held
  const cluster = new THREE.Group(); cluster.position.set(0, 0.004, -0.190); g.add(cluster);
  const bGeo = new THREE.CylinderGeometry(0.0088, 0.0088, 0.300, 10);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, bx = Math.cos(a) * 0.024, by = Math.sin(a) * 0.024;
    gpMesh(cluster, bGeo, mid, bx, by, 0, Math.PI / 2);
    gpMesh(cluster, new THREE.CylinderGeometry(0.0104, 0.0104, 0.020, 10), gray, bx, by, -0.146, Math.PI / 2);
  }
  [-0.090, 0.040, 0.130].forEach((z, i) => {
    gpMesh(cluster, new THREE.CylinderGeometry(0.036, 0.036, 0.014, 12), gray, 0, 0, z, Math.PI / 2);
    if (i < 2) gpRing(cluster, blue, 0.037, 0.0022, [6, 20], 0, 0, z - 0.010);   // a blue ring at each clamp
  });
  g._barrelCluster = cluster; g._spinRate = 10;
  gpBox(g, dark, 0.030, 0.036, 0.046, 0, -0.046, 0.030);                 // the delinker
  gpBox(g, mid, 0.026, 0.030, 0.090, 0, -0.070, 0.076, 0.25);            // the chute
  gpBox(g, dark, 0.040, 0.020, 0.014, 0, 0.044, 0.120);                  // the rear sight block
  // the wings: pivots at the housing's shoulders, folded back along the body; each carries two barrels that slide out of it
  const wings = [];
  const tips = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Group(); wing.position.set(side * 0.040, -0.010, 0.055); wing.rotation.order = 'YXZ'; g.add(wing);
    const wpart = (geo, mat, x, y, z) => { const m = gpMesh(wing, geo, mat, side * x, y, z); return m; };
    wpart(new THREE.BoxGeometry(0.170, 0.006, 0.066), gray, 0.085, 0, 0);                         // the main plate
    wpart(new THREE.BoxGeometry(0.050, 0.006, 0.040), gray, 0.195, 0, -0.012);                    // the tip
    wpart(new THREE.BoxGeometry(0.170, 0.0035, 0.004), blue, 0.085, 0.0045, -0.033);              // a light along the leading edge
    for (let i = 0; i < 4; i++) wpart(new THREE.BoxGeometry(0.150 - i * 0.026, 0.0045, 0.011), i % 2 ? mid : gray, 0.075 - i * 0.010, -0.0005, 0.040 + i * 0.013);   // the feathers
    const barrels = [];
    for (const r of [0.070, 0.130]) {
      const bg = new THREE.Group(); bg.position.set(side * r, 0.0, -0.010); wing.add(bg);
      gpMesh(bg, new THREE.CylinderGeometry(0.0072, 0.0072, 0.300, 10), mid, 0, 0, -0.150, Math.PI / 2);
      gpMesh(bg, new THREE.CylinderGeometry(0.0098, 0.0098, 0.030, 10), gray, 0, 0, -0.012, Math.PI / 2);
      gpRing(bg, blue, 0.0085, 0.0016, [6, 14], 0, 0, -0.200);
      const flash = gpBall(bg, flashM, 0.016, 0, 0, -0.312); flash.visible = false; flash.userData.eqFx = true;
      bg.visible = false; bg.scale.z = 0.001; barrels.push(bg); tips.push(flash);
    }
    wing.rotation.y = -side * Math.PI / 2;                                                       // folded back along the body
    wing.userData.eqHome = { p: wing.position.clone(), q: wing.quaternion.clone(), s: wing.scale.clone() };   // (the entrance always comes back to this)
    wings.push({ wing, side, barrels });
  }
  // the jet exhaust: a block across the back, heat panels on top and two dorsal nozzles. Fire a lot and it goes red-hot and the nozzles blast flame
  const hotM = gpPaint(0x6f7a88, 120, 0xdde6f0, { emissive: 0x000000 });
  const flameOut = gpLight(0xff5a14, 0.75, { side: THREE.DoubleSide });
  const flameIn = gpLight(0xffd25a, 0.9, { side: THREE.DoubleSide });
  gpBox(g, hotM, 0.064, 0.056, 0.030, 0, 0.004, 0.140);                  // the exhaust block
  for (const s of [-1, 1]) gpBox(g, hotM, 0.020, 0.003, 0.110, s * 0.026, 0.0435, 0.045);   // heat panels along the top: the part you see go red
  for (let i = 0; i < 3; i++) gpBox(g, dark, 0.050, 0.004, 0.004, 0, -0.014 + i * 0.011, 0.156);   // vent slats
  const flames = [];
  for (const s of [-1, 1]) {
    gpCyl(g, hotM, 0.017, 0.012, 0.024, 12, s * 0.022, 0.050, 0.100);   // a flared dorsal nozzle (on top, where you can see the flame)
    const f = new THREE.Group(); f.position.set(s * 0.022, 0.050, 0.113); f.rotation.y = s * 0.10; f.userData.eqFx = true; g.add(f);
    gpMesh(f, new THREE.ConeGeometry(0.016, 0.075, 10, 1, true), flameOut, 0, 0, 0.0375, Math.PI / 2);
    gpMesh(f, new THREE.ConeGeometry(0.008, 0.045, 8, 1, true), flameIn, 0, 0, 0.0225, Math.PI / 2);
    f.visible = false; flames.push(f);
  }
  let heat = 0, hold = 0;
  const exhaust = (dt, fired) => {
    if (fired) hold = 0.18; else hold = Math.max(0, hold - dt);
    heat = Math.max(0, Math.min(1, heat + (hold > 0 ? dt * 0.8 : -dt * 0.45)));       // a second or two of fire to get hot, a couple of seconds to cool
    hotM.color.setRGB(0.435 + 0.565 * heat, 0.478 - 0.25 * heat, 0.533 - 0.43 * heat);
    hotM.emissive.setRGB(heat * 0.9, heat * 0.16, 0);
    const len = Math.max(0, (heat - 0.3) / 0.7);
    for (const f of flames) {
      f.visible = len > 0;
      if (len > 0) { const fl = 0.8 + Math.random() * 0.4; f.scale.set(0.7 + len * 0.5 * fl, 0.7 + len * 0.5 * fl, len * fl); }
    }
  };
  _skGrip(g, dark, -0.034);
  _skFinish(g, -0.362, 0.004, 0.006);
  let open = 0, last = 0, turn = 0;
  const pose = o => {
    const e = o * o * (3 - 2 * o), ang = Math.PI / 2 + (0.42 - Math.PI / 2) * e, ext = Math.max(0, Math.min(1, (o - 0.45) / 0.55));
    for (const w of wings) {
      w.wing.rotation.set(0, -w.side * ang, -w.side * 0.14 * e);
      for (const bg of w.barrels) { bg.rotation.y = w.side * ang; bg.scale.z = Math.max(0.001, ext * ext * (3 - 2 * ext)); bg.visible = ext > 0.02; }
    }
  };
  pose(0);
  g._calm = () => { open = 0; pose(0); for (const f of tips) f.visible = false; heat = 0; hold = 0; exhaust(0, false); };
  g._tick = (dt, now, assembling) => {
    if (assembling) { open = 0; for (const f of tips) f.visible = false; for (const f of flames) f.visible = false; return; }       // the entrance owns the wings
    const aimed = (typeof isADS !== 'undefined' && isADS) || (typeof minigunBraced === 'function' && minigunBraced());
    open += ((aimed ? 1 : 0) - open) * Math.min(1, dt * (aimed ? 7 : 5));
    if (Math.abs(open - (aimed ? 1 : 0)) < 0.004) open = aimed ? 1 : 0;
    pose(open);
    const fired = !!(g._flash && g._flash.visible), full = open > 0.95;
    exhaust(dt, fired);
    const k = 0.75 + 0.25 * Math.sin(now * 3) + (fired ? 0.5 : 0);                       // the blue lights breathe, and flare when it fires
    blue.color.setRGB(Math.min(1, 0.22 * k), Math.min(1, 0.72 * k), 1);
    for (const f of tips) { f.visible = fired && full && Math.random() < 0.8; if (f.visible) f.scale.setScalar(0.7 + Math.random() * 0.7); }
    if (fired && full && now - last > 0.07 && typeof spawnLocalBullet === 'function') {   // a tracer from each wing barrel in turn
      last = now;
      const f = tips[turn++ % tips.length], p = new THREE.Vector3(), d = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      f.getWorldPosition(p);
      try { spawnLocalBullet(p, d, 'wing_' + now + '_' + turn, true, 150, 0x56c8ff, 0.03, 'minigun', { visualOnly: true, maxRange: 45 }); } catch (e) {}
    }
  };
  return g;
}

// ⚠️ AK-20 -> Breach Protocol, in black armour with crimson stripes. drawn: four plates snap out and a red light scans it · fire: a piston under the barrel, lights that pulse faster
// reload: the plates open on a feed that cycles once · look: a hologram door, traced and broken in four. Looks only.
function buildBreachProtocolAK() {
  const g = buildAK20(true);
  const inFlash = o => { for (let p = o; p; p = p.parent) if (p === g._flash) return true; return false; };
  g.traverse(o => {                                              // black the whole stock rifle (clone first: the finishes are shared)
    if (!o.isMesh || !o.material || inFlash(o)) return;
    const dk = m => { if (!m || m.isMeshBasicMaterial || !m.color) return m; const c = m.clone(); c.color.multiplyScalar(0.5); return c; };
    o.material = Array.isArray(o.material) ? o.material.map(dk) : dk(o.material);
  });
  const armor = _skM(0x16181c, 150, 0x8a929c), hi = _skM(0x272a31, 190, 0xb4bcc6), dark = _skM(0x0b0c0e, 60, 0x40444a), steel = _skM(0x6a727c, 220, 0xffffff);
  const crimson = gpGlow(0xff1e30);
  const railM = gpGlow(0x6a0a14);
  const warn = gpGlow(0xff1e30);
  const additive = (c, a) => gpLight(c, a, { side: THREE.DoubleSide });
  // a line of lettering as a thin plane
  const lettering = (text, w, h, px, col, bg) => {
    const map = gpPicture(512, Math.round(512 * h / w), (x, c) => {
      if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = col; x.lineWidth = 3; x.strokeRect(2, 2, c.width - 4, c.height - 4); }
      x.fillStyle = col; x.font = 'bold ' + px + 'px "Courier New", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text, c.width / 2, c.height / 2 + 1);
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  };

  // ── identification: crimson stripes down both flanks, and the unit marking ──
  for (const sd of [-1, 1]) {
    gpBox(g, crimson, 0.0014, 0.007, 0.150, sd * 0.0262, 0.050, -0.012);
    gpBox(g, crimson, 0.0014, 0.007, 0.060, sd * 0.0262, 0.050, 0.092);
    const t = lettering('BREACH PROTOCOL // UNIT 07', 0.150, 0.0105, 34, '#ff2a3c', null);
    t.position.set(sd * 0.0264, -0.009, -0.012); t.rotation.y = sd * Math.PI / 2; g.add(t);
  }
  // magazine: ammunition-count ticks down both sides (inside the magazine's own group, so they ride with it on a reload)
  gpPart(g, 'magazine', () => {
    for (const sd of [-1, 1]) for (let i = 0; i < 5; i++)
      gpBox(g, i < 4 ? crimson : railM, 0.0012, 0.0034, 0.014, sd * 0.0196, -0.098 - i * 0.019, -0.069 - i * 0.0085, 0.38);
  });
  // stock: a hydraulic brace on each side, exposed ball joints at both ends
  for (const sd of [-1, 1]) {
    gpCyl(g, dark, 0.0068, 0.0068, 0.056, 12, sd * 0.029, 0.010, 0.186);
    gpCyl(g, steel, 0.0036, 0.0036, 0.080, 10, sd * 0.029, 0.010, 0.238);
    for (const z of [0.150, 0.280]) gpBall(g, steel, 0.0068, sd * 0.029, 0.010, z, 10, 8);
  }
  // hydraulic piston under the barrel: the housing is fixed, the rod is driven back by every shot
  gpCyl(g, dark, 0.0070, 0.0070, 0.074, 12, 0, -0.019, -0.272);
  gpBox(g, armor, 0.014, 0.012, 0.020, 0, -0.011, -0.250);       // its bracket
  const rodHome = -0.330;
  const rod = new THREE.Group(); rod.position.set(0, -0.019, rodHome); g.add(rod);
  { gpMesh(rod, new THREE.CylinderGeometry(0.0036, 0.0036, 0.060, 10), steel, 0, 0, 0, Math.PI / 2);
    gpMesh(rod, new THREE.CylinderGeometry(0.0056, 0.0056, 0.008, 10), crimson, 0, 0, -0.032, Math.PI / 2); }
  // muzzle shroud: a squared sleeve round the brake, a warning light inside it; it slides forward in the inspect
  const shroud = new THREE.Group(); const shroudHome = -0.553; shroud.position.set(0, 0.018, shroudHome); g.add(shroud);
  { const L = 0.056, W = 0.040, H = 0.034, T = 0.0045;
    const b = (mat, w, h, d, x, y, z) => { const m = gpMesh(shroud, new THREE.BoxGeometry(w, h, d), mat, x, y, z); return m; };
    b(armor, W, T, L, 0, H / 2 - T / 2, 0); b(armor, W, T, L, 0, -H / 2 + T / 2, 0);
    b(armor, T, H, L, W / 2 - T / 2, 0, 0); b(armor, T, H, L, -W / 2 + T / 2, 0, 0);
    b(hi, W + 0.004, 0.004, 0.008, 0, H / 2 - 0.002, L / 2 - 0.004);                       // a lip at the front
    for (const sx of [-1, 1]) b(warn, 0.007, 0.0022, 0.009, sx * 0.009, H / 2 + 0.0012, 0.004);   // the warning lights on top
    b(warn, 0.010, 0.0025, 0.022, 0, H / 2 - T - 0.0014, 0.002);                            // and the one inside: lit through the opening
  }

  // ── the plates: four, two a side, that slide off the handguard (eqFx: they are not part of the entrance's flying parts) ──
  const armorRig = new THREE.Group(); armorRig.userData.eqFx = true; g.add(armorRig);
  const plates = [];
  for (const sx of [-1, 1]) for (const z of [-0.208, -0.290]) {
    const p = new THREE.Group(); armorRig.add(p);
    const add = (mat, w, h, d, x, y, zz) => { gpBox(p, mat, w, h, d, x, y, zz); };
    add(armor, 0.0075, 0.056, 0.074, 0, 0, 0);
    add(hi, 0.009, 0.007, 0.074, 0, 0.0305, 0);
    add(hi, 0.009, 0.007, 0.074, 0, -0.0305, 0);
    add(crimson, 0.0013, 0.0055, 0.056, sx * 0.0042, 0.006, 0);                              // the crimson stripe
    add(dark, 0.0012, 0.020, 0.012, sx * 0.0040, -0.012, 0.022);                             // a vent slot
    plates.push({ p, sx, z });
  }
  // the red-lit rails the plates uncover, and the feed blocks that ride them on a reload
  const rails = new THREE.Group(); rails.userData.eqFx = true; g.add(rails);
  const feeders = [];
  for (const sx of [-1, 1]) {
    for (const y of [0.034, 0.002]) gpMesh(rails, new THREE.BoxGeometry(0.0034, 0.0042, 0.150), railM, sx * 0.0262, y, -0.250);
    const f = gpMesh(rails, new THREE.BoxGeometry(0.0046, 0.014, 0.020), crimson, sx * 0.0262, 0.018, -0.215); feeders.push(f);
  }
  const sweep = gpMesh(g, new THREE.BoxGeometry(0.064, 0.090, 0.004), additive(0xff2a3a, 0.30), 0, 0.018); sweep.userData.eqFx = true; sweep.visible = false;

  // ── the breach hologram, out in front of the muzzle ──
  const DW = 0.130, DH = 0.210, QW = DW / 2, QH = DH / 2;
  const holo = new THREE.Group(); holo.userData.eqFx = true; holo.visible = false; holo.position.set(0, 0.046, -0.790); g.add(holo);
  const quarters = [];
  for (const [qx, qy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const q = new THREE.Group(); q.position.set(qx * QW / 2, qy * QH / 2, 0); holo.add(q);
    const fill = additive(0xff2a3a, 0.20), line = new THREE.LineBasicMaterial({ color: 0xff4a58, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
    q.add(new THREE.Mesh(new THREE.PlaneGeometry(QW * 0.97, QH * 0.97), fill));
    q.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(QW, QH)), line));
    quarters.push({ q, qx, qy, fill, line });
  }
  const hinges = [];
  for (const y of [-0.075, 0, 0.075]) { const h = gpMesh(holo, new THREE.BoxGeometry(0.008, 0.014, 0.006), additive(0xff6a70, 0.9), -DW / 2 - 0.004, y); hinges.push(h); }
  gpMesh(holo, new THREE.BoxGeometry(0.014, 0.006, 0.006), additive(0xff6a70, 0.9), DW / 2 - 0.014, -0.004);
  const beam = gpMesh(holo, new THREE.BoxGeometry(0.0035, DH, 0.0035), additive(0xffd0d4, 1), -DW / 2, DH / 2, 0.002); beam.visible = false;
  const dot = gpBall(holo, additive(0xffffff, 1), 0.0065, 0, 0, 0); dot.visible = false;
  const lab1 = lettering('SIMULATING BREACH...', 0.170, 0.030, 40, '#ff4a58', 'rgba(30,0,4,0.55)');
  const lab2 = lettering('BREACH POINT IDENTIFIED', 0.170, 0.030, 36, '#ff4a58', 'rgba(30,0,4,0.55)');
  const label = lab1; label.position.set(0, DH / 2 + 0.032, 0.004); holo.add(label); lab2.position.copy(label.position); lab2.visible = false; holo.add(lab2);

  // (the muzzle flash, kick, hands and sight line all come from the stock AK-20 body)

  // ── motion ──
  const REST = 0.35;
  let open = REST, kick = 0, heat = 0, hold = 0, eqT = -1, eqSnap = false, eqLock = false, rSeat = false, rSlam = false, iSlam = false;
  const mag = () => g._parts && g._parts.magazine;
  const pose = o => {
    for (const q of plates) {
      const dz = (q.z > -0.25 ? 1 : -1) * 0.014 * Math.min(1.3, o);
      q.p.position.set(q.sx * (0.0295 + 0.030 * o), 0.022, q.z + dz);
      q.p.rotation.z = -q.sx * 0.12 * Math.max(0, o - REST);
    }
    const s = 0.22 + 0.78 * gpClamp((o - 0.15) / 0.85);
    railM.color.setRGB(1 * s, 0.10 * s, 0.14 * s);
  };
  const showFx = v => { armorRig.visible = v; rails.visible = v; };
  const reset = () => {
    open = REST; pose(open); kick = 0; heat = 0; hold = 0;
    rod.position.z = rodHome; shroud.position.z = shroudHome;
    const m = mag(); if (m) { m.position.copy(m._home || m.position); m.visible = true; }
    sweep.visible = false; holo.visible = false; beam.visible = false; dot.visible = false;
    feeders.forEach(f => f.position.z = -0.215);
  };
  pose(REST);
  g._calm = () => { reset(); eqT = 9; showFx(true); };
  const clock = gunClock(g);
  g._tick = (dt, now, assembling) => {
    if (assembling) { eqT = -1; eqSnap = eqLock = false; showFx(false); sweep.visible = false; holo.visible = false; return; }
    if (eqT < 0) { eqT = 0; showFx(true); open = 0; pose(0); }
    const { t0, inspecting, reloading, fired, shot } = clock.read(dt);
    if (shot) kick = 1;
    kick *= Math.exp(-dt * 14);
    hold = fired ? 0.2 : Math.max(0, hold - dt);
    heat = gpClamp(heat + (hold > 0 ? dt * 0.55 : -dt * 0.5));
    const pulse = 0.55 + 0.45 * Math.sin(now * (4 + 14 * heat) * 1.0);
    warn.color.setRGB(0.45 + 0.55 * pulse, 0.06 + 0.08 * pulse, 0.10 + 0.08 * pulse);
    rod.position.z = rodHome + 0.016 * kick;
    const m = mag(), mh = m && (m._home || null);
    let target = null;                                                           // what the plates are told to do this frame (null = settle at rest)
    let shroudOut = 0;
    if (eqT < 0.9) {                                                             // ENTRANCE: SYSTEM ONLINE
      eqT += dt;
      const e = eqT;
      if (e < 0.20) target = 1.35 * (1 - Math.pow(1 - e / 0.20, 3));            // snap outward
      else if (e < 0.55) target = 1.35 - 0.08 * gpEase((e - 0.20) / 0.35);
      else target = 1.27 + (REST - 1.27) * gpEase(gpClamp((e - 0.55) / 0.25));    // lock into the combat spacing
      if (e >= 0.20 && !eqSnap) { eqSnap = true; playEquipSound('click'); }
      if (e >= 0.78 && !eqLock) { eqLock = true; playEquipSound('slam'); }
      const sw = gpClamp((e - 0.12) / 0.50);                                    // the diagnostic light: receiver -> muzzle
      sweep.visible = sw > 0 && sw < 1; sweep.position.z = 0.06 - 0.64 * sw; sweep.material.opacity = 0.34 * Math.sin(Math.PI * sw);
    } else if (inspecting) {                                                     // BREACH SIMULATION
      const u = t0; sweep.visible = false;
      target = u < 0.15 ? REST + (1.6 - REST) * gpEase(u / 0.15) : u < 0.86 ? 1.6 : u < 0.94 ? 1.6 + (REST - 1.6) * gpEase((u - 0.86) / 0.08) : REST;
      shroudOut = u < 0.15 ? 0 : u < 0.30 ? gpEase((u - 0.15) / 0.15) : u < 0.84 ? 1 : u < 0.92 ? 1 - gpEase((u - 0.84) / 0.08) : 0;
      const showDoor = u > 0.18 && u < 0.85;
      holo.visible = showDoor;
      if (showDoor) {
        const grow = gpEase(gpClamp((u - 0.18) / 0.12));
        holo.scale.setScalar(Math.max(0.001, grow)); holo.position.y = 0.046 + Math.sin(now * 2) * 0.002;
        const fr = gpClamp((u - 0.68) / 0.16);                                  // the door breaks into four
        for (const q of quarters) {
          q.q.position.set(q.qx * (QW / 2 + 0.085 * gpEase(fr)), q.qy * (QH / 2 + 0.060 * gpEase(fr)) - 0.05 * fr * fr, -0.12 * gpEase(fr));
          q.q.rotation.set(q.qy * 0.9 * fr, q.qx * 0.7 * fr, q.qx * q.qy * 0.8 * fr);
          q.fill.opacity = 0.20 * (1 - fr) + 0.1 * Math.sin(now * 30) * (fr > 0 && fr < 1 ? 1 : 0); q.line.opacity = 0.95 * (1 - fr);
          q.fill.opacity = Math.max(0, q.fill.opacity);
        }
        const sc = gpClamp((u - 0.40) / 0.16);                                  // the beam traces the hinges, top to bottom
        beam.visible = sc > 0 && u < 0.62; beam.scale.y = Math.max(0.001, sc); beam.position.y = DH / 2 - (DH / 2) * sc;
        dot.visible = beam.visible; dot.position.set(-DW / 2, DH / 2 - DH * sc, 0.004);
        hinges.forEach((h, i) => { const hy = 0.075 - i * 0.075, lit = (DH / 2 - DH * sc) < hy + 0.01 && sc > 0; h.material.opacity = lit ? 1 : 0.55; });
        const second = u >= 0.62; lab1.visible = !second; lab2.visible = second;
        lab1.material.opacity = lab2.material.opacity = 0.75 + 0.25 * Math.sin(now * 12);
        for (const l of [lab1, lab2]) l.visible = l.visible && u < 0.82;
      }
      if (u >= 0.93 && !iSlam) { iSlam = true; playEquipSound('slam'); }
    } else if (reloading) {                                                      // EMERGENCY REARM
      const u = t0; iSlam = false;
      target = u < 0.18 ? REST + (1.1 - REST) * gpEase(u / 0.18) : u < 0.72 ? 1.1 : u < 0.80 ? 1.1 + (REST - 1.1) * gpEase((u - 0.72) / 0.08) : REST;
      if (m) {
        const drop = u < 0.06 ? 0 : u < 0.30 ? gpEase((u - 0.06) / 0.24) * 0.20 : u < 0.48 ? 0.20 : u < 0.68 ? 0.20 * (1 - gpEase((u - 0.48) / 0.20)) : 0;
        m.position.set(m._home ? m._home.x : m.position.x, (m._home ? m._home.y : m.position.y) - drop, m._home ? m._home.z : m.position.z);
        m.visible = !(u > 0.24 && u < 0.50);
        if (u >= 0.68 && !rSeat) { rSeat = true; playEquipSound('click'); }
      }
      const cyc = u > 0.30 && u < 0.62 ? Math.sin(Math.PI * (u - 0.30) / 0.32) : 0;      // the feed blocks run up the rails and back, once
      feeders.forEach(f => f.position.z = -0.215 - 0.090 * cyc);
      if (u >= 0.80 && !rSlam) { rSlam = true; playEquipSound('slam'); }
    } else {
      rSeat = rSlam = iSlam = false;
      if (m && m._home) { m.position.copy(m._home); m.visible = true; }
      holo.visible = false; beam.visible = false;
      feeders.forEach(f => f.position.z = -0.215);
    }
    const goal = target === null ? REST : target;
    open = target === null ? open + (goal - open) * Math.min(1, dt * 8) : goal;
    pose(open);
    shroud.position.z = shroudHome - 0.060 * shroudOut;
  };
  return g;
}

// 🐉 Chain Gun -> Clockwork Dragon. A bronze dragon's head round the muzzle, scales on the receiver, two gears by the feed, a tail for a brace. fire: the jaw shudders; held down,
// the scales lift and smoke seeps out · reload: the jaw shuts and snaps open · look: the jaw wide, a burst of fire, ROOOOAR! Looks only.
function buildClockworkDragon() {
  const g = buildChainGun();
  const bronze = _skM(0x9a6a2e, 170, 0xffd9a0), dbronze = _skM(0x6b4a22, 110, 0xd8b078), iron = _skM(0x211f1e, 60, 0x66625c), brass = _skM(0xc9a13a, 230, 0xfff0b0);
  const amber = gpGlow(0xffa81c);
  const eyeGlow = gpLight(0xffa81c, 0.25);
  const add = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = gpMesh(parent, geo, mat, x, y, z, rx, ry, rz); m.castShadow = true; return m; };
  const box = (parent, mat, w, h, d, x, y, z, rx, ry, rz) => add(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
  const cone = (parent, mat, r, h, seg, x, y, z, rx, ry, rz) => add(parent, new THREE.ConeGeometry(r, h, seg), mat, x, y, z, rx, ry, rz);

  // ── the head: skull, snout, horns, eyes, upper teeth (fixed), and the lower jaw on its hinge ──
  const head = new THREE.Group(); g.add(head);
  box(head, bronze, 0.090, 0.012, 0.220, 0, 0.066, -0.200);                    // the skull plate, over the barrels
  box(head, dbronze, 0.050, 0.004, 0.200, 0, 0.074, -0.205);                   // a raised ridge down it
  box(head, bronze, 0.062, 0.016, 0.070, 0, 0.060, -0.330, 0.10);              // the snout, sloping down at the tip
  for (const sd of [-1, 1]) {
    box(head, bronze, 0.010, 0.046, 0.120, sd * 0.046, 0.040, -0.150);         // the cheek plates
    box(head, dbronze, 0.011, 0.016, 0.060, sd * 0.046, 0.064, -0.118, 0.0, 0, sd * 0.0);   // a brow over each eye
    box(head, bronze, 0.006, 0.020, 0.050, sd * 0.034, 0.052, -0.340);         // the nostril ridges
    cone(head, dbronze, 0.011, 0.070, 6, sd * 0.034, 0.088, -0.118, 0.95, 0, sd * 0.16);   // horns, swept back
    cone(head, dbronze, 0.007, 0.040, 6, sd * 0.044, 0.070, -0.100, 1.2, 0, sd * 0.45);    // and a small one below it
    const eye = box(head, amber, 0.008, 0.008, 0.016, sd * 0.0525, 0.058, -0.140);        // the eyes
    gpBall(head, eyeGlow, 0.014, sd * 0.054, 0.058, -0.140).userData.eqFx = true;
    for (let i = 0; i < 5; i++) cone(head, bronze, 0.0042, 0.015, 4, sd * 0.037, 0.0515, -0.185 - i * 0.034, Math.PI);   // upper teeth, pointing down
  }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.046, -0.118); head.add(jaw);          // the one hinge
  for (const sd of [-1, 1]) {
    box(jaw, bronze, 0.009, 0.014, 0.205, sd * 0.037, 0, -0.100);              // the lower jaw rails
    for (let i = 0; i < 5; i++) cone(jaw, bronze, 0.0042, 0.015, 4, sd * 0.037, 0.012, -0.040 - i * 0.034);   // lower teeth, pointing up
  }
  box(jaw, dbronze, 0.084, 0.016, 0.026, 0, -0.002, -0.198);                   // the chin
  box(jaw, bronze, 0.060, 0.012, 0.040, 0, -0.004, -0.022);                    // under the throat
  jaw.userData.hinge = true;

  // ── three rows of overlapping scales across the receiver, each hinged at its front edge, with orange light under them ──
  const rows = [], glows = [];
  for (let r = 0; r < 3; r++) {
    const zf = -0.022 + r * 0.046;
    const row = new THREE.Group(); row.position.set(0, 0.0478, zf); g.add(row);
    for (let k = 0; k < 4; k++) box(row, k % 2 ? brass : bronze, 0.0215, 0.004, 0.046, -0.0323 + k * 0.0215, 0, 0.023, 0, 0, (k % 2 ? 0.05 : -0.05));
    box(row, brass, 0.086, 0.0035, 0.004, 0, 0.0005, 0.0);
    rows.push(row);
    const gm = gpGlow(0x2a1004); glows.push(gm);
    const gl = box(g, gm, 0.080, 0.002, 0.044, 0, 0.0462, zf + 0.023); gl.userData.eqFx = true; gl.castShadow = false;
  }
  // ── two brass gears by the ammunition feed (the left side), turning against each other ──
  const gearMk = (z, teeth) => {
    const gr = new THREE.Group(); gr.position.set(-0.0835, 0.014, z); g.add(gr);
    gpMesh(gr, new THREE.CylinderGeometry(0.0155, 0.0155, 0.006, 20), brass, 0, 0, 0, 0, 0, Math.PI / 2);
    gpMesh(gr, new THREE.CylinderGeometry(0.0052, 0.0052, 0.010, 10), iron, -0.002, 0, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI * 2; const t = box(gr, brass, 0.006, 0.0058, 0.0064, 0, Math.sin(a) * 0.0172, Math.cos(a) * 0.0172, -a); }
    return gr;
  };
  const gearA = gearMk(0.010, 10), gearB = gearMk(0.043, 10);
  box(g, iron, 0.004, 0.044, 0.078, -0.0795, 0.014, 0.0265);                  // the bracket they turn on
  // ── the dragon-tail brace: iron segments that narrow and curl up behind the handles ──
  for (let i = 0; i < 5; i++) {
    const w = 0.032 - i * 0.0044, hgt = 0.022 - i * 0.0030, z = 0.156 + i * 0.026, y = 0.030 + 0.0018 * i * i;
    box(g, iron, w, hgt, 0.030, 0, y, z, -0.06 * i);
    cone(g, bronze, 0.0055 - i * 0.0006, 0.012, 4, 0, y + hgt / 2 + 0.005, z, -0.06 * i);                       // a spine spike on each
  }
  box(g, bronze, 0.016, 0.020, 0.010, 0, 0.0475, 0.270, -0.30, 0, Math.PI / 4);                                    // the tail's spade tip
  // ── fire for the inspect, a roar, and smoke for sustained fire ──
  const flameOut = gpLight(0xff5a14, 0.75, { side: THREE.DoubleSide });
  const flameIn = gpLight(0xffd25a, 0.9, { side: THREE.DoubleSide });
  const fire = new THREE.Group(); fire.position.set(0, 0.006, -0.325); fire.visible = false; fire.userData.eqFx = true; g.add(fire);
  { gpMesh(fire, new THREE.ConeGeometry(0.034, 0.34, 10, 1, true), flameOut, 0, 0, -0.17, -Math.PI / 2);
    gpMesh(fire, new THREE.ConeGeometry(0.017, 0.22, 8, 1, true), flameIn, 0, 0, -0.11, -Math.PI / 2); }
  const roar = gpMesh(g, new THREE.PlaneGeometry(0.17, 0.032), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: gpPicture(512, 96, x => {
    x.fillStyle = '#ffb02e'; x.strokeStyle = '#4a1a00'; x.lineWidth = 8; x.font = 'bold 64px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.strokeText('ROOOOAR!', 256, 50); x.fillText('ROOOOAR!', 256, 50);
  }) }), 0, 0.125, -0.26);
  roar.visible = false; roar.userData.eqFx = true;
  const puffs = [];
  for (let i = 0; i < 10; i++) {
    const m = gpBall(g, gpGlow(0x8a8580, 0.5, { depthWrite: false }), 0.010, 0, 0, 0, 6, 5); m.visible = false; m.userData.eqFx = true; puffs.push({ m, t: 9 });
  }

  // ── motion ──
  const REST_JAW = 0.32;
  let jawA = REST_JAW, eye = 0.55, heat = 0, hold = 0, gSpin = 0, gSpeed = 0, eqT = -1, vib = 0, puffT = 0, flip1 = false, flip2 = false, flip3 = false;
  const lift = [0, 0, 0];
  const apply = (fireAmt, now) => {
    jaw.rotation.x = -(jawA + Math.sin(now * 80) * 0.022 * fireAmt);
    const k = gpClamp(eye); amber.color.setRGB(Math.min(1, 0.25 + 0.75 * k), Math.min(1, 0.16 + 0.54 * k), 0.04 + 0.06 * k);
    eyeGlow.opacity = 0.06 + 0.30 * gpClamp(eye / 1.5);
    for (let i = 0; i < 3; i++) {
      rows[i].rotation.x = -(0.05 + lift[i] * 0.55);
      const s = gpClamp(lift[i] / 0.5); glows[i].color.setRGB(0.16 + 0.84 * s, 0.063 + 0.30 * s, 0.016 + 0.04 * s);
    }
  };
  apply(0, 0);
  g._calm = () => { jawA = REST_JAW; eye = 0.55; heat = 0; hold = 0; gSpeed = 0; lift[0] = lift[1] = lift[2] = 0; fire.visible = false; roar.visible = false; puffs.forEach(p => { p.t = 9; p.m.visible = false; }); eqT = 9; apply(0, 0); };
  const clock = gunClock(g);
  g._tick = (dt, now, assembling) => {
    if (assembling) { eqT = -1; flip1 = flip2 = false; jawA = 0.0; eye = 0; lift[0] = lift[1] = lift[2] = 0; fire.visible = false; roar.visible = false; apply(0, now); return; }
    if (eqT < 0) eqT = 0;
    const { t0, inspecting, reloading, fired } = clock.read(dt);
    vib += ((fired ? 1 : 0) - vib) * Math.min(1, dt * 12);
    hold = fired ? 0.25 : Math.max(0, hold - dt);
    heat = gpClamp(heat + (hold > 0 ? dt * 0.6 : -dt * 0.4));
    let jawGoal = REST_JAW, eyeGoal = 0.55 + 0.45 * heat, direct = false, spd = fired ? 1 : 0, fireK = 0, roarK = 0;
    const lg = [heat > 0.30 ? gpClamp((heat - 0.30) / 0.30) : 0, heat > 0.50 ? gpClamp((heat - 0.50) / 0.30) : 0, heat > 0.70 ? gpClamp((heat - 0.70) / 0.30) : 0].map(v => v * 0.8);
    if (eqT < 1.0) {                                                             // THE DRAGON AWAKENS
      eqT += dt; const e = eqT; direct = true;
      eye = gpClamp(e / 0.30) * 0.55 + 0.0;
      jawA = e < 0.25 ? 0 : e < 0.50 ? 0.58 * gpEase((e - 0.25) / 0.25) : REST_JAW + (0.58 - REST_JAW) * (1 - gpEase(gpClamp((e - 0.50) / 0.30)));
      if (e >= 0.12 && !flip1) { flip1 = true; playEquipSound('click'); }
      if (e >= 0.28 && !flip2) { flip2 = true; playEquipSound('slideout'); }
      if (e >= 0.52 && !flip3) { flip3 = true; playEquipSound('clack'); }
      lift[0] = lift[1] = lift[2] = 0;
    } else if (inspecting) {                                                     // DRAGON'S BREATH
      const u = t0; direct = true; flip3 = false;
      jawA = u < 0.10 ? REST_JAW : u < 0.30 ? REST_JAW + (0.68 - REST_JAW) * gpEase((u - 0.10) / 0.20) : u < 0.84 ? 0.68 : u < 0.92 ? 0.68 * (1 - gpEase((u - 0.84) / 0.08)) : REST_JAW * gpEase((u - 0.92) / 0.08);
      eye = u < 0.15 ? 0.55 : u < 0.30 ? 0.55 + 0.95 * gpEase((u - 0.15) / 0.15) : u < 0.72 ? 1.5 : 1.5 - 0.95 * gpEase((u - 0.72) / 0.12);
      if (u >= 0.84) eye = 0.55 + 0.0;
      for (let i = 0; i < 3; i++) { const a = 0.30 + i * 0.05; lift[i] = u < a ? 0 : u < a + 0.14 ? 1 * gpEase((u - a) / 0.14) : u < 0.70 ? 1 : u < 0.84 ? 1 - gpEase((u - 0.70) / 0.14) : 0; }
      fireK = u < 0.48 ? 0 : u < 0.54 ? gpEase((u - 0.48) / 0.06) : u < 0.60 ? 1 : u < 0.70 ? 1 - gpEase((u - 0.60) / 0.10) : 0;
      roarK = u < 0.48 ? 0 : u < 0.52 ? (u - 0.48) / 0.04 : u < 0.64 ? 1 : u < 0.72 ? 1 - (u - 0.64) / 0.08 : 0;
      spd = 0;
      if (u >= 0.48 && !flip1) { flip1 = true; playEquipSound('whoosh'); }
      if (u < 0.40) flip1 = false;
    } else if (reloading) {                                                      // closes while the mechanism cycles, then snaps open
      const u = t0; direct = true; flip1 = false;
      jawA = u < 0.05 ? REST_JAW : u < 0.20 ? REST_JAW + (0.02 - REST_JAW) * gpEase((u - 0.05) / 0.15) : u < 0.80 ? 0.02 : u < 0.90 ? 0.02 + (0.46 - 0.02) * gpEase((u - 0.80) / 0.10) : 0.46 + (REST_JAW - 0.46) * gpEase(gpClamp((u - 0.90) / 0.10));
      eye = 0.55; lift[0] = lift[1] = lift[2] = 0; spd = u > 0.2 && u < 0.78 ? 0.8 : 0;
      if (u >= 0.82 && !flip2) { flip2 = true; playEquipSound('clack'); }
    } else { flip2 = false; }
    if (!direct || eqT < 1.0) {                                                  // idle / firing: settle at the goals
      if (!(eqT < 1.0)) {
        jawA += (jawGoal - jawA) * Math.min(1, dt * 9);
        eye += (eyeGoal - eye) * Math.min(1, dt * 6);
        for (let i = 0; i < 3; i++) lift[i] += (lg[i] - lift[i]) * Math.min(1, dt * 5);
      }
    }
    gSpeed += (spd * 14 - gSpeed) * Math.min(1, dt * 6); gSpin += gSpeed * dt;
    gearA.rotation.x = gSpin; gearB.rotation.x = -gSpin + Math.PI / 10;
    apply(vib, now);
    fire.visible = fireK > 0.02;
    if (fire.visible) { const fl = 0.85 + Math.random() * 0.3; fire.scale.set(0.5 + fireK * 0.8 * fl, 0.5 + fireK * 0.8 * fl, Math.max(0.05, fireK * fl)); }
    if (roar) { roar.visible = roarK > 0.02; if (roar.visible) { roar.scale.setScalar(0.6 + 0.5 * roarK); roar.material.opacity = Math.min(1, roarK * 1.5); roar.position.y = 0.125 + 0.02 * (1 - roarK); } }
    // smoke seeps between the plates once the rows have lifted
    puffT -= dt;
    const gap = Math.max(lift[0], lift[1], lift[2]);
    if (gap > 0.35 && puffT <= 0) {
      puffT = 0.09; const p = puffs.find(q => q.t >= 1);
      if (p) { p.t = 0; p.x = (Math.random() - 0.5) * 0.07; p.z = -0.02 + Math.random() * 0.14; p.m.visible = true; }
    }
    for (const p of puffs) if (p.t < 1) {
      p.t += dt * 1.3; p.m.position.set(p.x + p.t * 0.012, 0.052 + p.t * 0.07, p.z + p.t * 0.02);
      p.m.scale.setScalar(0.6 + p.t * 1.6); p.m.material.opacity = 0.5 * (1 - p.t); if (p.t >= 1) p.m.visible = false;
    }
  };
  return g;
}
// a sheet: a flat polygon [u,v] in the XY plane, a hair thick, with its creases drawn in gold
function _orSheet(parent, pts, depth, mat, pos, rot, crease = true) {
  const sh = new THREE.Shape(); pts.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); geo.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(geo, mat); m.castShadow = true;
  if (crease) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), _orMats().line));
  if (pos) m.position.set(pos[0], pos[1], pos[2]); if (rot) m.rotation.set(rot[0], rot[1], rot[2]); parent.add(m); return m;
}
// a sheet seen from the side: points are [z,y], extruded across x (the layout the Fracture crossbow's stock uses)
function _orSide(parent, pts, width, x, mat) {
  const sh = new THREE.Shape(); pts.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(x + width / 2, 0, 0);
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), _orMats().line)); parent.add(m); return m;
}
function buildOriEmperor() {
  const M = _orMats(), g = new THREE.Group(), rig = new THREE.Group(); g.add(rig);
  const CX = 0, CZ = -0.075, APO = 0.042, PH = 0.16, Y0 = -0.02;        // the hex tube: centre, apothem, panel height, hinge height
  // ── six folded panels: each is two half-sheets creased down the middle ──
  const panels = [], half = APO * Math.tan(Math.PI / 6);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, pg = new THREE.Group(); pg.position.set(CX + Math.cos(a) * APO, Y0, CZ + Math.sin(a) * APO); pg.rotation.y = Math.PI / 2 - a; rig.add(pg);
    const hinge = new THREE.Group(); pg.add(hinge);
    for (const s of [-1, 1]) { const f = new THREE.Group(); f.rotation.y = s * 0.30; hinge.add(f);
      _orSheet(f, [[0, 0], [s * half, 0], [s * (half + 0.0035), PH], [0, PH]], 0.0022, i % 2 ? M.silver : M.pearl, [0, 0, 0]);
      _orSheet(f, [[0, 0.004], [s * (half - 0.004), 0.004], [s * (half - 0.001), PH - 0.02], [0, PH - 0.02]], 0.0014, M.cobalt, [0, 0, -0.0026], null, false); }       // the blue lining, inside
    panels.push({ hinge, ph: i * 0.6 });
  }
  // ── the body: layered sheets under the tube, an angular command unit behind, side folds ──
  const plate = (w, d, y, zc, rot, mat) => _orSheet(rig, [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2 - 0.012, d / 2], [-w / 2 + 0.012, d / 2]], 0.004, mat, [0, y, zc], [-Math.PI / 2, 0, rot]);
  plate(0.142, 0.205, -0.058, -0.075, 0.0, M.silver); plate(0.132, 0.192, -0.052, -0.075, 0.03, M.pearl); plate(0.122, 0.180, -0.046, -0.075, -0.02, M.silver); plate(0.112, 0.168, -0.040, -0.075, 0.025, M.pearl);
  for (const s of [-1, 1]) _orSide(rig, [[-0.175, -0.036], [-0.125, 0.040], [-0.03, 0.058], [-0.03, -0.034]], 0.004, s * 0.068 - 0.002, s > 0 ? M.pearl : M.silver);       // the folded cheek plates
  _orSide(rig, [[0.012, -0.03], [0.105, -0.032], [0.098, 0.040], [0.046, 0.068], [0.012, 0.050]], 0.072, 0.018 - 0.036, M.pearl);       // the command unit: a folded wedge
  _orSide(rig, [[0.012, 0.050], [0.046, 0.068], [0.098, 0.040], [0.102, 0.046], [0.046, 0.074], [0.010, 0.055]], 0.074, 0.018 - 0.037, M.gold);       // gold on its fold
  _orSheet(rig, [[-0.020, 0], [0.020, 0], [0.016, 0.030], [-0.016, 0.030]], 0.002, M.cobalt, [0.018, 0.028, 0.106], [0, 0, 0], false);          // its screen
  // grips, folded from strips (the hands sit where the Javelin's do)
  _orSide(rig, [[0.032, -0.036], [0.078, -0.040], [0.092, -0.128], [0.052, -0.136]], 0.030, 0.025 - 0.015, M.silver);
  _orSide(rig, [[-0.128, -0.046], [-0.094, -0.046], [-0.088, -0.130], [-0.124, -0.130]], 0.030, -0.045 - 0.015, M.pearl);
  // ── the shoulder rest: two paper wings that lie folded against the body and spread when you aim ──
  const wings = [];
  for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * 0.022, 0.028, 0.092); rig.add(h);
    _orSheet(h, [[0, 0], [s * 0.115, 0.012], [s * 0.095, 0.075], [s * 0.02, 0.05]], 0.003, s > 0 ? M.pearl : M.silver, [0, 0, 0], [-1.2, 0, 0]);
    wings.push({ h, s }); }
  // ── the loaded missile: a small crane standing in the tube, nose up, wings folded ──
  const loaded = _orCrane(0.17); loaded.rotation.x = Math.PI / 2; loaded.position.set(CX, 0.07, CZ); loaded.userData.flap(1.25); rig.add(loaded);
  // ── a big crane for the inspect, hidden until it unfolds ──
  const big = _orCrane(1.0); big.visible = false; big.position.set(0, 0.06, -0.10); g.add(big);
  // ── the paper dust that folds into a new missile on a reload ──
  const NF = 110, fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.007, 0, -0.006, -0.004, 0, 0.006, -0.004, 0], 3)); fgeo.computeVertexNormals();
  const frags = new THREE.InstancedMesh(fgeo, M.pearl, NF); frags.frustumCulled = false; frags.visible = false; g.add(frags);
  const tris = loaded.userData.tris, from = [], to = [], tmp = new THREE.Object3D(), V = new THREE.Vector3(), rnd = (() => { let s = 4141; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  loaded.updateMatrix();
  for (let i = 0; i < NF; i++) {
    const t = tris[Math.floor(rnd() * tris.length)], u = rnd(), v = rnd() * (1 - u), w = 1 - u - v;
    V.set(t[0][0] * u + t[1][0] * v + t[2][0] * w, t[0][1] * u + t[1][1] * v + t[2][1] * w, t[0][2] * u + t[1][2] * v + t[2][2] * w).applyMatrix4(loaded.matrix);
    to.push(V.clone());
    const a = rnd() * Math.PI * 2, r = 0.07 + rnd() * 0.09; from.push(new THREE.Vector3(CX + Math.cos(a) * r, 0.02 + rnd() * 0.16, CZ + Math.sin(a) * r));
  }
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.145, -0.08); g.add(flash);
  g._flash = flash; g._kickZ = 0.012; g._greebled = g._handDetailed = g._blended = true; g.userData.verticalLaunchCells = 6; g.userData.realismDetailed = true;
  // ── the animation ──
  let aim = 0, shotAt = -Infinity, settle = 0, wasAsm = false, inspectRun = 0;
  g._javelinLaunchPose = () => { shotAt = performance.now() / 1000; };
  const sm = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  g._calm = () => { aim = 0; settle = 0; wasAsm = false; for (const p of panels) p.hinge.rotation.x = 0; for (const w of wings) w.h.rotation.z = -w.s * 1.45; rig.scale.setScalar(1); big.visible = false; frags.visible = false; loaded.visible = true; };
  g._tick = (dt, now, assembling) => {
    if (assembling) { wasAsm = true; for (const p of panels) p.hinge.rotation.x = 1.5; for (const w of wings) w.h.rotation.z = -w.s * 1.45; loaded.visible = false; return; }   // the sheet is still flat: the panels lie open
    if (wasAsm) { wasAsm = false; settle = 1; }
    settle = Math.max(0, settle - dt / 0.5);
    const t = g._reloadStart && g._reloadDur ? (Date.now() - g._reloadStart) / g._reloadDur : 1;
    const inspect = g._inspectMode && t >= 0 && t < 1, reload = !g._inspectMode && t >= 0 && t < 1;
    const aiming = isADS && weaponModels[currentWeaponIdx] === g && !inspect && !reload;
    aim += ((aiming ? 1 : 0) - aim) * (1 - Math.exp(-dt * 14));
    const age = now - shotAt, fire = age >= 0 && age < 0.45;
    // panels: shut by default; a shot throws them open like petals, one after another, and they fold back; an inspect lays them flat first
    for (let i = 0; i < 6; i++) {
      const p = panels[i]; let o = 0;
      if (fire) { const k = age - i * 0.012; o = k < 0 ? 0 : k < 0.07 ? sm(k / 0.07) * 0.85 : 0.85 * (1 - sm((k - 0.07) / 0.30)); }
      if (inspect) o = Math.max(o, 1.5 * sm((t - 0.08) / 0.18) * (1 - sm((t - 0.76) / 0.14)));
      if (settle > 0) o = Math.max(o, 1.5 * sm(settle));
      p.hinge.rotation.x = o + 0.012 * Math.sin(now * 1.4 + p.ph);
    }
    for (const w of wings) w.h.rotation.z = -w.s * (1.45 - 1.20 * Math.max(aim, inspect ? sm((t - 0.1) / 0.2) * (1 - sm((t - 0.75) / 0.15)) : 0));      // the shoulder paper opens
    // the loaded missile: there while a round is in the tube; a shot takes it; a reload folds a new one out of dust
    const idx = weaponModels.indexOf(g), pool = idx >= 0 ? weaponAmmo[idx] : null, have = !pool || pool.ammo > 0 || (typeof adminInfiniteAmmoActive === 'function' && adminInfiniteAmmoActive());
    if (reload) {
      loaded.visible = t > 0.82;
      frags.visible = t > 0.06 && t < 0.84;
      if (frags.visible) for (let i = 0; i < NF; i++) {
        const k = sm((t - 0.10 - (i % 11) * 0.025) / 0.52), a = from[i], b = to[i];
        tmp.position.set(a.x + (b.x - a.x) * k + Math.sin(now * 5 + i) * 0.008 * (1 - k), a.y + (b.y - a.y) * k + Math.cos(now * 4 + i) * 0.008 * (1 - k), a.z + (b.z - a.z) * k);
        tmp.rotation.set(now * (3 + i % 5) * (1 - k), now * (2 + i % 3) * (1 - k), i); tmp.scale.setScalar(0.8 + 0.6 * k); tmp.updateMatrix(); frags.setMatrixAt(i, tmp.matrix);
      }
      frags.instanceMatrix.needsUpdate = true;
    } else { frags.visible = false; loaded.visible = have && !(fire && age < 0.5) && !inspect; }
    // the inspect: the launcher unfolds into a giant crane, flaps once, folds back
    if (inspect) {
      if (inspectRun !== g._reloadStart) inspectRun = g._reloadStart;
      const grow = sm((t - 0.26) / 0.16) * (1 - sm((t - 0.70) / 0.14)), flap = t > 0.44 && t < 0.68 ? Math.sin((t - 0.44) / 0.24 * Math.PI) : 0;
      rig.scale.setScalar(1 - 0.985 * grow); big.visible = grow > 0.02; big.scale.setScalar(0.04 + grow * 1.05);
      big.userData.flap(-0.15 + 0.95 * flap * (0.6 + 0.4 * Math.sin((t - 0.44) / 0.24 * Math.PI)) - 0.4 * (flap ? 0 : 0));
      big.position.y = 0.06 + 0.03 * Math.sin(now * 2.2) * grow;
    } else { rig.scale.setScalar(1); big.visible = false; }
  };
  g._calm();
  g.position.set(0.12, -0.10, -0.25); return g;
}

// ═══ 🟣 GLITCHED REALITY: a Legendary AK20 skin. A matte-black rifle that is breaking reality: glowing purple cracks, cyan circuitry that flickers, pixel fragments drifting round it, and a tiny screen ═══
function buildFractureCrossbow() {
  const g = new THREE.Group();
  const obsidian = gpPaint(0x151222, 150, 0xb4a2f0);
  const inside = gpPaint(0x1b0f33, 30, 0x4a2a8a, { emissive: 0x12072a });
  const edgeM = new THREE.LineBasicMaterial({ color: 0xa066ff, transparent: true, opacity: 1 });
  const violet = gpGlow(0xb36bff);
  const frags = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const addFrag = (grp, s, opt = {}) => {                                   // a shard: its group sits at its separation offset s; (0,0,0) would be the whole crossbow
    grp.position.copy(s); g.add(grp);
    frags.push({ g: grp, s: s.clone(), ph: frags.length * 2.17 + 0.6, a: opt.a || 0.0018, limb: !!opt.limb });
    return grp;
  };
  const edges = mesh => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 28), edgeM); mesh.add(e); return mesh; };
  // a side-on shard: profile points are [z, y], extruded across x (the same layout the stock of the crossbow uses)
  const side = (pts, width, x = 0) => {
    const sh = new THREE.Shape(); pts.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]))); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: false });
    geo.rotateY(-Math.PI / 2); geo.translate(x + width / 2, 0, 0);
    const m = new THREE.Mesh(geo, [obsidian, inside]); m.castShadow = true; return edges(m);
  };
  // a top-down shard (a bow limb): profile points are [x, z], extruded up from y0 by h
  const top = (pts, y0, h) => {
    const sh = new THREE.Shape(); pts.forEach((p, i) => (i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1]))); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2); geo.translate(0, y0, 0);
    const m = new THREE.Mesh(geo, [obsidian, inside]); m.castShadow = true; return edges(m);
  };
  const piece = (...meshes) => { const p = new THREE.Group(); meshes.forEach(m => p.add(m)); return p; };
  const W = 0.034;
  // receiver: six shards from the nose back; the biggest gap (R3 / R4) is where the crystal hangs
  const R = [
    { p: [[-0.248,0.004],[-0.240,0.020],[-0.200,0.022],[-0.208,-0.002],[-0.236,-0.014]], s: V(0.000, 0.003, -0.036) },
    { p: [[-0.198,0.022],[-0.158,0.021],[-0.166,-0.006],[-0.206,-0.002]], s: V(0.000, -0.003, -0.026) },
    { p: [[-0.154,0.021],[-0.114,0.022],[-0.124,-0.008],[-0.164,-0.006]], s: V(0.000, 0.004, -0.016) },
    { p: [[-0.110,0.022],[-0.066,0.022],[-0.076,-0.010],[-0.120,-0.008]], s: V(0.000, -0.003, 0.006) },
    { p: [[-0.062,0.022],[-0.018,0.022],[-0.026,-0.012],[-0.072,-0.010]], s: V(0.000, 0.003, 0.016) },
    { p: [[-0.014,0.022],[0.036,0.022],[0.030,-0.012],[-0.022,-0.012]], s: V(0.000, -0.002, 0.024) },
  ];
  R.forEach(r => addFrag(piece(side(r.p, W)), r.s));
  // the bolt rail, broken in two with a narrow gap, and the sight riding the rear half
  const rail = (z0, z1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.010, z1 - z0), [obsidian, obsidian, obsidian, obsidian, obsidian, obsidian]); m.position.set(0, 0.030, (z0 + z1) / 2); return edges(m); };
  addFrag(piece(rail(-0.255, -0.095)), V(0, 0.002, -0.006), { a: 0.0014 });
  const railB = piece(rail(-0.078, 0.075));
  { const lens = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.060), obsidian); lens.position.set(0, 0.044, 0.010); railB.add(edges(lens));
    gpMesh(railB, new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 10), violet, 0, 0.044, -0.022, Math.PI / 2); }
  addFrag(railB, V(0, 0.004, 0.006), { a: 0.0014 });
  // the stock: four disconnected pieces of a shattered frame
  [
    { p: [[0.044,0.022],[0.088,0.018],[0.082,-0.012],[0.040,-0.012]], s: V(0.000, 0.002, 0.020) },
    { p: [[0.092,0.018],[0.122,0.016],[0.126,-0.010],[0.086,-0.013]], s: V(0.000, -0.003, 0.024) },
    { p: [[0.126,0.016],[0.150,-0.004],[0.146,-0.036],[0.124,-0.030],[0.130,-0.010]], s: V(0.000, 0.002, 0.028) },
    { p: [[0.056,-0.016],[0.086,-0.040],[0.140,-0.038],[0.126,-0.018],[0.092,-0.016]], s: V(0.000, -0.006, 0.024) },
  ].forEach(r => addFrag(piece(side(r.p, W)), r.s));
  // the grip (with its guard and trigger) and the foregrip: where the hands are, so they hardly drift
  {
    const grip = piece(side([[0.062,-0.030],[0.030,-0.086],[-0.004,-0.088],[0.004,-0.030],[0.030,-0.040]], 0.028));
    gpRing(grip, obsidian, 0.018, 0.0032, [6, 12, Math.PI * 1.05], 0, -0.032, -0.004, 0, Math.PI / 2, -0.4);
    gpMesh(grip, new THREE.BoxGeometry(0.005, 0.014, 0.005), violet, 0, -0.024, -0.004, 0.2);
    addFrag(grip, V(0, -0.004, 0), { a: 0.0007 });
    const fore = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.044, 0.030), [obsidian, obsidian, obsidian, obsidian, obsidian, obsidian]); fore.position.set(0, -0.026, -0.152);
    addFrag(piece(edges(fore)), V(0, -0.008, 0), { a: 0.0007 });
  }
  // the limbs: three jagged shards a side, swept forward and out into a rough bow shape
  for (const sd of [-1, 1]) {
    addFrag(piece(top([[sd*0.026,-0.222],[sd*0.060,-0.250],[sd*0.094,-0.244],[sd*0.098,-0.230],[sd*0.062,-0.226],[sd*0.032,-0.204]], 0.014, 0.012)), V(sd * 0.010, 0.002, -0.004), { limb: true, a: 0.0024 });
    addFrag(piece(top([[sd*0.102,-0.248],[sd*0.130,-0.246],[sd*0.152,-0.230],[sd*0.150,-0.214],[sd*0.124,-0.226],[sd*0.104,-0.230]], 0.022, 0.011)), V(sd * 0.022, 0.004, -0.008), { limb: true, a: 0.0026 });
    addFrag(piece(top([[sd*0.156,-0.234],[sd*0.186,-0.216],[sd*0.198,-0.200],[sd*0.186,-0.190],[sd*0.158,-0.208]], 0.026, 0.010)), V(sd * 0.034, 0.008, -0.004), { limb: true, a: 0.0030 });
  }
  // the bolt, lying in the groove across the gap in the rail
  const bolt = new THREE.Group(); bolt.position.set(0, 0.039, -0.126); g.add(bolt);
  { gpMesh(bolt, new THREE.CylinderGeometry(0.0034, 0.0034, 0.180, 8), obsidian, 0, 0, 0, Math.PI / 2);
    gpMesh(bolt, new THREE.ConeGeometry(0.0075, 0.026, 6), violet, 0, 0, -0.100, -Math.PI / 2);
    for (let i = 0; i < 3; i++) gpMesh(bolt, new THREE.BoxGeometry(0.0035, 0.012, 0.020), inside, 0, 0, 0.084, 0, 0, i * Math.PI * 2 / 3); }
  // the core: a violet crystal hanging in the gap between R3 and R4, with a soft halo
  const core = new THREE.Group(); core.position.set(0, 0.006, -0.122); g.add(core);
  const crystal = gpMesh(core, new THREE.OctahedronGeometry(0.011, 0), new THREE.MeshPhongMaterial({ color: 0xc08cff, emissive: 0x7a2cff, shininess: 200, specular: 0xffffff })); crystal.scale.set(0.8, 1.5, 0.8);
  const halo = gpBall(core, gpLight(0x9a52ff, 0.22), 0.020, 0, 0, 0, 12, 8);
  gpDone(g, { muzzle: [0.034, -0.262], kick: 0.006 });
  g._fractureCount = frags.length;

  // ── motion ──
  let fireK = 0;
  const place = (now, snap, spread, gap) => {
    for (const f of frags) {
      const k = 1 + gap + (f.limb ? spread : 0);
      const dx = Math.sin(now * 0.9 + f.ph) * f.a, dy = Math.sin(now * 1.3 + f.ph * 2) * f.a * 1.2, dz = Math.sin(now * 0.7 + f.ph * 3) * f.a;
      const live = 1 - snap;
      f.g.position.set(f.s.x * k * live + dx * live, f.s.y * k * live + dy * live, f.s.z * k * live + dz * live);
      f.g.rotation.set(Math.sin(now * 0.8 + f.ph) * 0.012 * live, Math.sin(now * 0.6 + f.ph * 1.7) * 0.012 * live, Math.sin(now * 0.7 + f.ph * 2.3) * 0.014 * live);
    }
  };
  const calm = () => { fireK = 0; place(0, 0, 0, 0); core.scale.setScalar(1); };
  g._calm = calm;
  place(0, 0, 0, 0);
  const clock = gunClock(g);
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    const { t0, inspecting, reloading, shot } = clock.read(dt);
    if (shot) fireK = 1;
    fireK = Math.max(0, fireK - dt / 0.28);
    const snap = fireK > 0 ? Math.min(1, fireK * 2.2) : 0;                 // snapped together as the bolt leaves, then drifting apart again
    const spread = reloading ? 1.6 * Math.sin(Math.PI * t0) : 0;           // the limbs open outward and return
    const gap = inspecting ? 0.7 * Math.sin(Math.PI * Math.min(1, t0 * 1.15)) : 0;
    place(now, snap, spread, gap);
    crystal.rotation.y += dt * 1.6;
    const pulse = 1 + 0.10 * Math.sin(now * 3.2) + fireK * 0.7;
    core.scale.setScalar(pulse); halo.material.opacity = 0.20 + 0.10 * Math.sin(now * 3.2) + fireK * 0.35;
  };
  return g;
}

function buildBlueprintAK() {
  // 📐 The AK as its own drawing: pale blue with bright edges and a dimension line. A scan line draws it, and roams it when it is held.
  const g = buildAK20();
  const flash = g._flash;
  const inFlash = o => { for (let p = o; p; p = p.parent) if (p === flash) return true; return false; };
  const fill = gpGlow(0x1a6aa8, 0.28, { depthWrite: false });
  const edge = new THREE.LineBasicMaterial({ color: 0x8aeaff, transparent: true, opacity: 0.9 });
  const meshes = [];
  g.traverse(m => { if (m.isMesh && !inFlash(m)) meshes.push(m); });
  for (const m of meshes) { m.material = fill; m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 25), edge)); }
  const at = g.position.clone(); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
  const B = new THREE.Box3();
  for (const m of meshes) B.union(new THREE.Box3().setFromObject(m));
  g.position.copy(at);
  // The dimension line over the top, with its end ticks.
  const dim = gpGlow(0x8aeaff);
  const top = B.max.y + 0.022, len = B.max.z - B.min.z;
  gpMesh(g, new THREE.BoxGeometry(0.0015, 0.0015, len), dim, 0, top, (B.max.z + B.min.z) / 2);
  for (const z of [B.min.z, B.max.z]) {
    gpMesh(g, new THREE.BoxGeometry(0.0015, 0.016, 0.0015), dim, 0, top, z);
  }
  // Held: a faint scan line roaming it, and a hologram's flicker.
  const scan = gpMesh(g, new THREE.PlaneGeometry(0.09, 0.14), gpLight(0x8aeaff, 0.16, { side: THREE.DoubleSide })); scan.userData.eqFx = true;
  g._tick = (dt, now, assembling) => {
    scan.visible = !assembling;
    const u = (Math.sin(now * 0.9) + 1) / 2;
    scan.position.set(0, (B.max.y + B.min.y) / 2, B.max.z + (B.min.z - B.max.z) * u);
    fill.opacity = 0.26 + Math.sin(now * 23) * 0.02 + (Math.random() < 0.02 ? -0.15 : 0);
    edge.opacity = Math.random() < 0.015 ? 0.3 : 0.9;
  };
  g.userData.hipOffset = [0, 0, -.012];   // a touch further off: as much of it in the picture as the AK beside it
  return g;
}

function buildGlitchVector() {
  // 👾 A gun that failed to render: black, magenta and cyan, loose pixels, parts that jump out of place.
  const g = buildVectorSMG();
  const flash = g._flash;
  const inFlash = o => { for (let p = o; p; p = p.parent) if (p === flash) return true; return false; };
  const body = gpPaint(0x0a0a10, 200, 0x8a8aff);
  const mag = gpGlow(0xff2bd6), cyan = gpGlow(0x2bf0ff);
  const at = g.position.clone(); g.position.set(0, 0, 0); g.updateMatrixWorld(true);
  const B = new THREE.Box3();
  let n = 0;
  g.traverse(m => {
    if (!m.isMesh || inFlash(m) || (m.userData && m.userData.vmHand)) return;
    const b = new THREE.Box3().setFromObject(m), sz = b.getSize(new THREE.Vector3());
    B.union(b);
    m.material = Math.max(sz.x, sz.y, sz.z) < 0.024 ? (n++ % 2 ? mag : cyan) : body;
  });
  g.position.copy(at);
  const loose = [];
  for (let i = 0; i < 9; i++) {
    const px = gpMesh(g, new THREE.BoxGeometry(0.008, 0.008, 0.008), i % 2 ? mag : cyan, (i % 3 - 1) * 0.014, B.max.y + 0.006 + (i % 3) * 0.012, B.max.z - 0.02 - i * 0.02); loose.push(px);
  }
  // Held: a burst every second or so. Whole top-level pieces jump somewhere wrong, a few blink out, and the loose pixels shuffle; never the hands,
  // the flash or an assembly the reload drives, and all of it is put back exactly -- by the burst ending, a reload starting, or _calm.
  let moved = [], hidden = [], burstUntil = 0, nextBurst = 0, pool = null;
  const calm = () => {
    for (const m of moved) m.c.position.copy(m.p);
    for (const c of hidden) c.visible = true;
    moved = []; hidden = [];
  };
  g._calm = calm;
  g._tick = (dt, now, assembling) => {
    if (assembling || g._reloadStart) { calm(); return; }
    if (!pool) pool = g.children.filter(c => {
      if (c === flash || c._home || c.userData.eqFx || loose.includes(c)) return false;
      let hand = !!c.userData.vmHand;
      c.traverse(o => { if (o.userData && o.userData.vmHand) hand = true; });
      return !hand;
    });
    for (const px of loose) px.visible = Math.random() > 0.12;                    // the loose pixels never quite sit still
    if ((moved.length || hidden.length) && now >= burstUntil) calm();
    if (!moved.length && !hidden.length && now >= nextBurst && pool.length) {
      nextBurst = now + 0.7 + Math.random() * 1.1; burstUntil = now + 0.14;
      for (let i = 0; i < 4; i++) {
        const c = pool[Math.floor(Math.random() * pool.length)];
        if (moved.some(m => m.c === c) || hidden.includes(c)) continue;
        if (Math.random() < 0.4) { c.visible = false; hidden.push(c); continue; }
        moved.push({ c, p: c.position.clone() });
        c.position.x += (Math.random() - 0.5) * 0.05;
        c.position.y += (Math.random() - 0.5) * 0.05;
        c.position.z += (Math.random() - 0.5) * 0.06;
      }
    }
  };
  return g;
}

// ☠️ Vector -> NEON//ANARCHY, lopsided on purpose. The side that faces you is bare circuits and a coil under two panels that slide back when you aim; the far side is armour.
// The hologram of your ammunition corrupts the longer you hold the trigger. reload: the panels open, the circuits boot up · look: a red skull, UNAUTHORIZED USER, then ACCESS GRANTED.
const _naTexs = {};
function _naLabelTex(kind) {                                                   // a hazard label: kind 'a' WARNING, 'b' HIGH VOLTAGE
  return _naTexs[kind] ||= gpPicture(128, 64, x => {
    x.fillStyle = '#0a0a0e'; x.fillRect(0, 0, 128, 64);
    x.fillStyle = '#ffd21a';
    for (let i = -1; i < 14; i++) for (const y0 of [0, 54]) { x.beginPath(); x.moveTo(i * 12, y0); x.lineTo(i * 12 + 7, y0); x.lineTo(i * 12 - 3, y0 + 10); x.lineTo(i * 12 - 10, y0 + 10); x.closePath(); x.fill(); }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (kind === 'a') {
      x.fillStyle = '#ff2040'; x.font = 'bold 20px monospace'; x.fillText('WARNING', 64, 24);
      x.fillStyle = '#f2f2f2'; x.font = 'bold 9px monospace'; x.fillText('UNAUTHORIZED USERS', 64, 38); x.fillText('WILL BE TERMINATED', 64, 47);
    } else {
      x.fillStyle = '#ff2bd6'; x.font = 'bold 12px monospace'; x.fillText('HIGH VOLTAGE', 64, 20);
      x.fillStyle = '#f2f2f2'; for (let i = 0; i < 30; i++) x.fillRect(14 + i * 3.4, 27, (i * 7 % 3) + 1, 12);
      x.font = 'bold 8px monospace'; x.fillText('NO SAFETY // NO LAW', 64, 47);
    }
    x.strokeStyle = '#ff2040'; x.lineWidth = 2; x.strokeRect(1, 1, 126, 62);
  }, { magFilter: THREE.NearestFilter, minFilter: THREE.LinearFilter, generateMipmaps: false, colorSpace: THREE.SRGBColorSpace });
}

function buildNeonAnarchy() {
  const g = new THREE.Group();
  const rig = new THREE.Group(); g.add(rig);                                    // everything but the hands, so the whole gun can shudder and snap
  const blk = gpPaint(0x0b0b10, 40, 0x2a2a3a, { flatShading: true });
  const blk2 = gpPaint(0x16161e, 70, 0x4a4a60, { flatShading: true });
  const cr = new THREE.MeshPhongMaterial({ color: 0xb3102b, emissive: 0x2a0208, shininess: 110, specular: 0xff8a9a, flatShading: true });
  const crD = new THREE.MeshPhongMaterial({ color: 0x6e0a1a, emissive: 0x1a0106, shininess: 80, specular: 0xc05a6a, flatShading: true });
  const accent = gpGlow(0xff2bb0);              // the neon that is not part of the chase: barrel ring, slits, butt strip
  const traceM = gpGlow(0xff2bd6);              // circuit traces
  const nodeM = gpGlow(0xffd0f0);
  const coilM = gpGlow(0xff2bd6, 0.4);
  const addGlow = (c, o) => gpLight(c, o, { side: THREE.DoubleSide });
  const segMats = Array.from({ length: 10 }, () => gpGlow(0x2a0412));
  const magWinM = gpGlow(0xff2bd6);
  const box = (m, w, h, d, x, y, z, parent = rig, rx = 0, ry = 0, rz = 0) => gpBox(parent, m, w, h, d, x, y, z, rx, ry, rz);

  // ── The chassis: the Vector's outline in a thin black core, so the two flanks can be different ──
  gpPlate(rig, blk, [
    [-0.170, 0.008], [-0.156, 0.030], [-0.030, 0.030], [-0.020, 0.040], [0.096, 0.040],
    [0.108, 0.020], [0.150, 0.018], [0.150, -0.014], [0.104, -0.018], [0.096, -0.048],
    [0.030, -0.052], [0.016, -0.020], [-0.030, -0.018], [-0.040, -0.006], [-0.164, -0.006],
  ], 0.030, 0);
  box(blk2, 0.038, 0.008, 0.230, 0, 0.040, -0.030);                              // the deck the neon runs along
  box(blk2, 0.024, 0.008, 0.240, 0, 0.048, -0.028);                              // rail
  for (let i = 0; i < 11; i++) box(crD, 0.026, 0.005, 0.006, 0, 0.052, -0.136 + i * 0.022);
  segMats.forEach((m, i) => { for (const sd of [-1, 1]) box(m, 0.004, 0.003, 0.016, sd * 0.0175, 0.0443, -0.130 + i * 0.0225); });
  box(cr, 0.022, 0.004, 0.030, 0, 0.0535, -0.150); box(cr, 0.022, 0.004, 0.030, 0, 0.0535, 0.060);       // armour bridging the rail
  // ── The side that faces you: bare machinery ──
  box(blk2, 0.006, 0.040, 0.240, -0.018, 0.016, -0.020);                         // the bed everything is bolted to
  const H = [[0.030, -0.085, 0.100], [0.023, -0.070, 0.070], [0.013, -0.105, 0.060], [0.005, -0.058, 0.050], [0.028, -0.135, 0.020]];
  const V = [[0.0265, -0.035, 0.012], [0.018, -0.120, 0.020], [0.009, -0.075, 0.016], [0.0235, -0.138, 0.012]];
  for (const [y, z, len] of H) box(traceM, 0.0016, 0.0016, len, -0.0212, y, z);
  for (const [y, z, len] of V) box(traceM, 0.0016, len, 0.0016, -0.0212, y, z);
  for (const [y, z] of [[0.030, -0.035], [0.013, -0.075], [0.005, -0.033], [0.028, -0.145], [0.023, -0.035], [0.0295, -0.032]]) box(nodeM, 0.0026, 0.004, 0.004, -0.0214, y, z);
  for (const z of [-0.118, -0.064]) { box(blk, 0.004, 0.012, 0.016, -0.0235, 0.018, z); for (let p = 0; p < 4; p++) box(nodeM, 0.0012, 0.002, 0.003, -0.0252, 0.0125 + p * 0.0033, z + 0.010); }   // chips with pins
  const coil = new THREE.Group(); coil.position.set(-0.0235, 0.016, 0.040); rig.add(coil);                      // the electromagnetic mechanism
  gpCyl(coil, coilM, 0.0068, 0.0068, 0.130, 8, 0, 0, 0);
  for (let i = 0; i < 7; i++) gpCyl(coil, blk, 0.0092, 0.0092, 0.005, 8, 0, 0, -0.054 + i * 0.018);
  const blocks = [0, 1, 2, 3].map(i => { const b = box(cr, 0.008, 0.013, 0.016, -0.0255, 0.0305, -0.002 + i * 0.030); b._z = b.position.z; return b; });
  box(blk, 0.003, 0.003, 0.140, -0.0255, 0.0235, 0.040);                         // the guide the blocks ride on
  for (let i = 0; i < 3; i++) gpCyl(rig, blk, 0.0030, 0.0030, 0.110, 5, -0.0225 + i * 0.0006, -0.016 + i * 0.004, -0.060 + i * 0.004);   // cable bundle
  for (const z of [-0.100, -0.060]) box(cr, 0.007, 0.018, 0.004, -0.0235, -0.006, z);                                // cable sleeves
  // ── The far side: overlapping armour ──
  gpPlate(rig, blk2, [[-0.130, 0.030], [0.060, 0.034], [0.108, 0.020], [0.108, -0.010], [0.050, -0.016], [-0.130, -0.002]], 0.006, 0.0185);
  gpPlate(rig, cr, [[-0.110, 0.026], [0.000, 0.030], [0.040, 0.020], [0.040, -0.012], [-0.060, -0.012], [-0.110, 0.004]], 0.005, 0.0235);
  gpPlate(rig, blk, [[-0.050, 0.022], [0.050, 0.026], [0.092, 0.014], [0.090, -0.008], [-0.010, -0.010]], 0.005, 0.0275);
  const labA = _naLabelTex('a'), labB = _naLabelTex('b');
  const decal = (parent, tex, w, h, x, y, z, fallback) => {
    const m = gpMesh(parent, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex || null, color: tex ? 0xdddddd : fallback, side: THREE.DoubleSide }), x, y, z, 0, Math.PI / 2); return m;
  };
  decal(rig, labB, 0.060, 0.026, 0.0266, 0.007, -0.062, 0xff2bd6);
  // ── The two sliding panels, hinged at their rear edge so the inspect can swing them open like doors ──
  const mkPanel = (x, zRear) => { const p = new THREE.Group(); p.position.set(x, 0, zRear); p._home = p.position.clone(); p._zr = zRear; rig.add(p); return p; };
  const rel = (p, pts) => pts.map(([z, y]) => [z - p._zr, y]);
  const panL = mkPanel(-0.0375, 0.105);
  gpPlate(panL, cr, rel(panL, [[-0.015, 0.036], [0.085, 0.040], [0.105, 0.026], [0.105, -0.010], [0.060, -0.016], [-0.015, -0.004]]), 0.005, 0);
  gpPlate(panL, blk, rel(panL, [[0.020, 0.030], [0.080, 0.033], [0.098, 0.022], [0.098, -0.006], [0.060, -0.010], [0.020, 0.000]]), 0.003, -0.0035);
  for (const z of [0.030, 0.050, 0.070]) box(accent, 0.0012, 0.018, 0.004, -0.0056, 0.012, z - 0.105, panL);
  const panR = mkPanel(0.0345, 0.062);
  gpPlate(panR, cr, rel(panR, [[-0.105, 0.034], [0.020, 0.040], [0.062, 0.030], [0.062, -0.012], [-0.020, -0.018], [-0.105, 0.000]]), 0.005, 0);
  gpPlate(panR, blk, rel(panR, [[-0.085, 0.027], [0.010, 0.031], [0.045, 0.022], [0.045, -0.004], [-0.020, -0.010], [-0.085, 0.002]]), 0.003, 0.0035);
  decal(panR, labA, 0.066, 0.030, 0.0058, 0.012, -0.030 - 0.062, 0xffd21a);
  // ── Grip, magazine, trigger ──
  gpPlate(rig, blk2, [[0.078, -0.020], [0.100, -0.042], [0.102, -0.098], [0.078, -0.108], [0.058, -0.056], [0.056, -0.024]], 0.028, 0);
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) box(cr, 0.002, 0.006, 0.014, sd * 0.0148, -0.050 - i * 0.016, 0.082 + i * 0.002);
  gpGuard(rig, blk2, -0.032, 0.030, { r: 0.019, wire: 0.0034, round: [4, 8] });
  box(cr, 0.005, 0.015, 0.005, 0, -0.024, 0.030, rig, 0.2);
  box(cr, 0.012, 0.010, 0.014, 0.019, 0.004, 0.056);                              // charging handle
  box(nodeM, 0.008, 0.008, 0.010, 0.019, -0.010, 0.020);                         // selector
  box(blk, 0.026, 0.024, 0.038, 0, -0.026, -0.006);                              // magwell
  const magG = new THREE.Group(); const magHome = new THREE.Vector3(0, -0.086, -0.006); magG.position.copy(magHome); rig.add(magG);
  box(blk2, 0.022, 0.110, 0.034, 0, 0, 0, magG);
  for (let i = 0; i < 4; i++) box(crD, 0.023, 0.004, 0.010, 0, 0.036 - i * 0.024, 0, magG);
  box(cr, 0.024, 0.010, 0.036, 0, -0.060, 0, magG);
  box(magWinM, 0.002, 0.060, 0.006, -0.0116, 0.002, 0, magG);                    // the ammo window
  // ── Stock, barrel, muzzle ──
  for (const x of [-0.014, 0.014]) box(blk2, 0.006, 0.006, 0.110, x, 0.010, 0.196);
  box(blk, 0.040, 0.044, 0.012, 0, 0.006, 0.252, rig, 0.08);
  box(cr, 0.040, 0.010, 0.014, 0, 0.026, 0.250, rig, 0.08);
  box(accent, 0.004, 0.030, 0.002, 0, 0.004, 0.2595, rig, 0.08);
  box(blk, 0.030, 0.008, 0.020, 0, 0.030, 0.150);                                 // hinge
  gpCyl(rig, blk2, 0.0070, 0.0070, 0.090, 8, 0, 0.010, -0.200);
  gpCyl(rig, cr, 0.0108, 0.0108, 0.030, 8, 0, 0.010, -0.176);                     // shroud
  gpCyl(rig, blk, 0.0118, 0.0118, 0.020, 8, 0, 0.010, -0.238);
  gpCyl(rig, accent, 0.0123, 0.0123, 0.003, 8, 0, 0.010, -0.222);
  for (const sd of [-1, 1]) box(cr, 0.003, 0.012, 0.014, sd * 0.0130, 0.010, -0.240);
  const flash = gpFlashBall(0xff2a6a, 0.018); flash.position.set(0, 0.010, -0.262); rig.add(flash); flash.visible = false;
  g._flash = flash; g._kickZ = 0.008; g._greebled = true; g._handDetailed = true;
  // ── The hologram counter: a screen on a stalk, left of the sight line, turned to face you ──
  box(blk, 0.003, 0.020, 0.003, -0.030, 0.060, 0.034); box(cr, 0.012, 0.003, 0.012, -0.030, 0.0485, 0.034);
  const DW = 192, DH = 72;
  const { screen, dx, show } = gpReadout(DW, DH, 0.074, 0.0278, { opacity: 0.95 }), dc = dx.canvas;
  screen.material.map.colorSpace = THREE.SRGBColorSpace;
  screen.rotation.set(-0.33, -0.44, 0); screen._home = new THREE.Vector3(-0.042, 0.076, 0.036); screen.position.copy(screen._home); rig.add(screen);
  const frame = (col, a) => { dx.strokeStyle = col; dx.lineWidth = 3; dx.strokeRect(2, 2, DW - 4, DH - 4); dx.fillStyle = col; for (const [px, py] of [[0, 0], [DW - 10, 0], [0, DH - 4], [DW - 10, DH - 4]]) dx.fillRect(px, py, 10, 4); };
  let shown = '', lastPaint = -9;
  const paint = (label, big, bar, col, glitch) => {                               // label, a big line, a 0..1 bar (or -1), a colour, and how torn it is
    dx.clearRect(0, 0, DW, DH);
    dx.fillStyle = 'rgba(46,0,30,0.62)'; dx.fillRect(0, 0, DW, DH);
    frame(col);
    dx.textBaseline = 'top'; dx.textAlign = 'left'; dx.fillStyle = col;
    dx.font = 'bold 15px monospace'; dx.fillText(label, 10, 8);
    dx.font = 'bold 34px monospace'; dx.fillText(big, 10, 24);
    if (bar >= 0) { for (let i = 0; i < 16; i++) { dx.fillStyle = i < Math.round(bar * 16) ? col : 'rgba(255,255,255,0.14)'; dx.fillRect(10 + i * 10.5, 62 - 6, 8, 6); } }
    dx.fillStyle = 'rgba(0,0,0,0.28)'; for (let y = 0; y < DH; y += 4) dx.fillRect(0, y, DW, 1);
    if (glitch > 0) for (let k = 0; k < 2 + Math.floor(glitch * 4); k++) { const y = Math.floor(Math.random() * (DH - 8)), h = 3 + Math.floor(Math.random() * 10), off = (Math.random() - 0.5) * 36 * glitch; dx.drawImage(dc, 0, y, DW, h, off, y, DW, h); }
    show();
  };
  const paintText = (l1, l2, col, tear) => {                                      // two centred lines (the inspect's messages)
    dx.clearRect(0, 0, DW, DH);
    dx.fillStyle = 'rgba(46,0,18,0.7)'; dx.fillRect(0, 0, DW, DH);
    frame(col);
    dx.textBaseline = 'middle'; dx.textAlign = 'center'; dx.fillStyle = col; dx.font = 'bold 22px monospace';
    dx.fillText(l1, DW / 2, 24); dx.fillText(l2, DW / 2, 48);
    dx.fillStyle = 'rgba(0,0,0,0.28)'; for (let y = 0; y < DH; y += 4) dx.fillRect(0, y, DW, 1);
    if (tear > 0) for (let k = 0; k < 3 + Math.floor(tear * 4); k++) { const y = Math.floor(Math.random() * (DH - 8)), h = 3 + Math.floor(Math.random() * 12); dx.drawImage(dc, 0, y, DW, h, (Math.random() - 0.5) * 50 * tear, y, DW, h); }
    show();
  };
  paintText('NEON//', 'ANARCHY', '#ff2bd6', 0);                                    // what a copy of the model (an opponent's) keeps showing
  // ── The skull: red, low-poly, facing you, rising on a beam over the receiver ──
  const skull = new THREE.Group(); skull.visible = false; skull.position.set(0, 0.06, 0.010); rig.add(skull);
  const skM = gpGlow(0xff1030, 0.88), blkB = gpGlow(0x000000);
  gpMesh(skull, new THREE.IcosahedronGeometry(0.026, 0), skM, 0, 0.020).scale.set(1, 0.92, 1.05);
  box(skM, 0.030, 0.014, 0.026, 0, -0.006, 0.004, skull);
  for (let i = -2; i <= 2; i++) box(blkB, 0.0022, 0.007, 0.002, i * 0.0058, -0.012, 0.0175, skull);                  // teeth gaps
  for (const sd of [-1, 1]) box(blkB, 0.010, 0.011, 0.008, sd * 0.0112, 0.018, 0.0225, skull);                        // eye sockets
  box(blkB, 0.005, 0.008, 0.006, 0, 0.007, 0.0255, skull, 0, 0, Math.PI / 4);                                       // nose
  const rings = [0.022, 0.032, 0.042].map((r, i) => { const t = gpRing(skull, addGlow(0xff2040, 0.6 - i * 0.12), r, 0.0013, [4, 12], 0, -0.012 - i * 0.010, 0, Math.PI / 2); return t; });
  gpMesh(skull, new THREE.CylinderGeometry(0.004, 0.030, 0.06, 6, 1, true), addGlow(0xff2040, 0.16), 0, -0.045);
  gpFlatFaces(g);                // 100% low-poly: never rounded off
  // ── Motion ──
  const S = { aim: 0, heat: 0, shot: 0, rp: 0, chase: 0, open: 0, swing: 0, kick: 0, glow: 1, flashK: 0, skull: 0, mode: 'ammo' };
  const dark = new THREE.Color(0x2a0412), hot = new THREE.Color(0xff2bb0), red = new THREE.Color(0xff1428), tmp = new THREE.Color();
  const reset = () => {
    Object.assign(S, { aim: 0, heat: 0, shot: 0, open: 0, swing: 0, kick: 0, glow: 1, flashK: 0, skull: 0, mode: 'ammo' });
    panL.position.copy(panL._home); panR.position.copy(panR._home); panL.rotation.set(0, 0, 0); panR.rotation.set(0, 0, 0);
    rig.position.set(0, 0, 0); rig.scale.set(1, 1, 1); magG.position.copy(magHome); magG.rotation.set(0, 0, 0); magG.visible = true;
    skull.visible = false; screen.position.copy(screen._home); screen.scale.set(1, 1, 1);
    blocks.forEach(b => { b.position.z = b._z; });
    segMats.forEach(m => m.color.copy(dark)); traceM.color.setHex(0xff2bd6); magWinM.color.setHex(0xff2bd6); coilM.opacity = 0.4;
    shown = '';
  };
  g._calm = reset;
  g._steamShot = () => { S.shot = 1; S.heat = Math.min(1, S.heat + 0.065); };     // the muzzle-blast hook
  g._S = S; g._panL = panL; g._panR = panR; g._skull = skull; g._mag = magG; g._screen = screen; g._blocks = blocks; g._segMats = segMats; g._coilM = coilM;
  g._tick = (dt, now, assembling) => {
    if (assembling) { reset(); return; }
    const { inspecting, reloading, t: T } = gunBusy(g, 2600, 1800);
    S.aim += ((isADS && !inspecting && !reloading ? 1 : 0) - S.aim) * Math.min(1, dt * 9);
    S.heat = Math.max(0, S.heat - dt * 0.33);
    S.shot = Math.max(0, S.shot - dt / 0.10);
    S.rp += dt * 85 * (0.2 + S.shot);
    S.chase += dt * (7 + 55 * S.shot + 20 * S.heat);
    let open = S.aim, swing = 0, kick = 0, glow = 1, flashK = 0, skullK = 0, jitter = 0, boot = 1, uiScale = 1;
    let line = null;                                                             // an inspect message, if one is up
    if (reloading) {                                                             // panels open, the magazine falls, a new one locks in, the circuits boot
      open = Math.max(open, gpSpan(0.0, 0.14, T) * (1 - gpSpan(0.66, 0.80, T)));
      boot = gpSpan(0.78, 1.0, T); glow = 0.12 + 0.88 * boot;
      const d = gpSpan(0.14, 0.34, T), r = gpSpan(0.44, 0.62, T);
      if (T < 0.44) { magG.position.set(magHome.x, magHome.y - 0.20 * d * d, magHome.z + 0.012 * d); magG.rotation.x = -0.5 * d; magG.visible = d < 0.97; }
      else { magG.position.copy(magHome); magG.position.y -= 0.14 * (1 - r); magG.rotation.x = 0; magG.visible = true; }
      if (T > 0.60 && T < 0.70) magWinM.color.setHex(0xffffff); else magWinM.color.setHex(0xff2bd6);
    } else { magG.position.copy(magHome); magG.rotation.x = 0; magG.visible = true; magWinM.color.setHex(0xff2bd6); }
    if (inspecting) {                                                            // SYSTEM HIJACK
      const t = T;
      jitter = gpSpan(0.0, 0.10, t) * (1 - gpSpan(0.14, 0.20, t)) + 0.5 * gpSpan(0.54, 0.58, t) * (1 - gpSpan(0.68, 0.72, t));       // it shudders, then once more as the skull tears
      const split = gpSpan(0.10, 0.24, t) * (1 - gpSpan(0.80, 0.84, t));
      open = Math.max(open, split); swing = split;
      skullK = gpSpan(0.24, 0.38, t) * (1 - gpSpan(0.70, 0.78, t));
      kick = gpSpan(0.80, 0.84, t) * (1 - gpSpan(0.84, 0.93, t));                // snaps shut
      flashK = gpSpan(0.84, 0.86, t) * (1 - gpSpan(0.86, 0.98, t));
      glow = 1 + 0.6 * split;
      uiScale = 1 + 0.55 * gpSpan(0.10, 0.18, t) * (1 - gpSpan(0.86, 0.94, t));
      if (t >= 0.14 && t < 0.54) line = ['UNAUTHORIZED', 'USER DETECTED', (Math.floor(now * 8) % 2) ? '#ff1030' : '#ff6a78', 0];
      else if (t >= 0.54 && t < 0.60) line = ['UNAUTH0R1Z3D', 'US3R D3T3CT3D', '#2bf0ff', 1];
      else if (t >= 0.60 && t < 0.84) line = ['ACCESS', 'GRANTED', '#39ff8a', t < 0.64 ? 0.8 : 0];
    }
    S.open += (open - S.open) * Math.min(1, dt * (inspecting && kick > 0 ? 40 : 14));
    S.swing = swing; S.kick = kick; S.glow = glow; S.flashK = flashK; S.skull = skullK;
    const so = inspecting && kick > 0 ? Math.min(1, open) : S.open;
    panL.position.set(panL._home.x - 0.004 * so, 0, panL._home.z + 0.100 * so);
    panR.position.set(panR._home.x + 0.004 * so, 0, panR._home.z + 0.100 * so);
    panL.rotation.y = 0.80 * S.swing; panR.rotation.y = -0.80 * S.swing;
    rig.position.set((Math.random() - 0.5) * 0.004 * jitter, (Math.random() - 0.5) * 0.004 * jitter, 0.022 * kick + (Math.random() - 0.5) * 0.004 * jitter);
    rig.scale.setScalar(1 + 0.05 * Math.sin(kick * Math.PI));
    // the blocks shuttle while firing; the coil glows when it is exposed or working
    for (let i = 0; i < blocks.length; i++) blocks[i].position.z = blocks[i]._z + 0.011 * Math.sin(S.rp + i * Math.PI / 2) * Math.min(1, S.shot * 1.2);
    coilM.opacity = Math.min(1, (0.28 + 0.35 * S.aim + 0.55 * S.shot + 0.3 * S.heat) * glow);
    // neon pulses race along the deck
    hot.setHex(0xff2bb0); if (S.heat > 0) hot.lerp(red, S.heat);
    for (let i = 0; i < segMats.length; i++) {
      const N = segMats.length, dd = ((S.chase - i) % N + N) % N;
      let v = Math.max(0, 1 - Math.min(dd, N - dd) / 2.2);
      v = (0.18 + 0.82 * v) * (reloading ? 0.15 + 0.85 * boot : 1);
      if (inspecting) v = Math.max(v * (0.4 + 0.6 * Math.random()), flashK);
      segMats[i].color.copy(dark).lerp(hot, v);
      if (flashK > 0) segMats[i].color.lerp(tmp.setHex(0xff1030), flashK);
    }
    traceM.color.setHex(0xff2bd6).multiplyScalar((0.55 + 0.45 * Math.sin(now * 5)) * glow * (reloading ? 0.2 + 0.8 * boot : 1) + flashK);
    accent.color.copy(hot).lerp(tmp.setHex(0xff1030), flashK);
    // the skull
    skull.visible = skullK > 0.02;
    if (skull.visible) {
      const gl = inspecting && T >= 0.54 && T < 0.72;
      skull.position.set(gl ? (Math.random() - 0.5) * 0.008 : 0, 0.060 + 0.075 * skullK, 0.010);
      skull.scale.set(skullK, skullK * (gl ? 0.6 + Math.random() * 0.6 : 1), skullK);
      skM.color.setHex(gl && Math.random() < 0.5 ? 0x2bf0ff : 0xff1030);
      rings.forEach((r, i) => { r.rotation.z = now * (1.2 + i); r.scale.setScalar(1 + 0.12 * Math.sin(now * 6 + i)); });
    }
    // the screen
    screen.scale.setScalar(uiScale); screen.position.set(screen._home.x - 0.018 * (uiScale - 1), screen._home.y + 0.050 * (uiScale - 1), screen._home.z);
    screen.material.opacity = 0.95 * (1 - 0.55 * S.aim);
    if (line) {
      const key = line[0] + line[2] + (line[3] > 0 ? Math.floor(now * 20) : '');
      if (key !== shown) { shown = key; paintText(line[0], line[1], line[2], line[3]); }
      return;
    }
    const mag = (typeof currentWeapon !== 'undefined' && currentWeapon && currentWeapon.mag) || 25, am = (typeof ammo === 'number') ? ammo : mag;
    let label = 'AMMO', col = am <= mag * 0.25 ? '#ff1030' : '#ff2bd6', big = String(Math.max(0, am)).padStart(2, '0'), bar = Math.max(0, Math.min(1, am / mag)), tear = 0;
    if (reloading) { label = 'REBOOT'; big = T < 0.7 ? '--' : String(Math.round(boot * 99)).padStart(2, '0'); bar = T < 0.7 ? 0 : boot; col = '#2bf0ff'; }
    else if (S.heat > 0.3) {
      label = S.heat > 0.88 ? 'SYSTEM ERROR' : S.heat > 0.6 ? 'UNSTABLE' : 'OVERRIDE';
      col = S.heat > 0.88 ? '#ff1030' : S.heat > 0.6 ? '#ff4a2a' : '#ffb020';
      big = big.split('').map(c => Math.random() < S.heat * 0.7 ? '#@%&$X?!'[Math.floor(Math.random() * 8)] : c).join('');
      tear = S.heat;
    }
    const key = label + '|' + big + '|' + Math.round(bar * 16) + col;
    if (tear > 0 ? now - lastPaint > 0.06 : key !== shown) { shown = key; lastPaint = now; paint(label, big, bar, col, tear); }
  };
  reset();
  g.position.set(0.12, -0.1, -0.25); return g;
}

// 🪩 Flamethrower -> DISCO INFERNO. A nightclub: a disco ball over the barrel, a speaker on each side, a clear tank with bubbles. Confetti at the muzzle; held down, four spotlights
// sweep. reload: the lights go out, a new tank slides in · look: the ball spins over a floor of flashing squares and drops back. The flames' damage and range are untouched.
function buildDiscoInferno() {
  const g = new THREE.Group();
  const chrome = gpPaint(0xe4e8f4, 240, 0xffffff, { flatShading: true });
  const chromeD = gpPaint(0x8a90aa, 160, 0xdde4ff, { flatShading: true });
  const purple = new THREE.MeshPhongMaterial({ color: 0x7a2aff, emissive: 0x24085a, shininess: 140, specular: 0xd0a0ff, flatShading: true });
  const pink = new THREE.MeshPhongMaterial({ color: 0xff2bb0, emissive: 0x501038, shininess: 140, specular: 0xffa0e0, flatShading: true });
  const blk = gpPaint(0x14101c, 60, 0x5a4a7a, { flatShading: true });
  const glass = new THREE.MeshPhongMaterial({ color: 0xcdeeff, transparent: true, opacity: 0.30, shininess: 220, specular: 0xffffff, depthWrite: false, flatShading: true });
  const PAL = [0xff2bb0, 0x2bf0ff, 0xffe24a, 0x9a4aff, 0xffffff, 0x4aff9a].map(c => gpGlow(c));
  const OFF = gpGlow(0x2a2438);
  const addGlow = (c, o) => gpLight(c, o, { side: THREE.DoubleSide });
  // ── The wand: the Flamethrower's, in chrome ──
  gpCyl(g, chrome, 0.021, 0.021, 0.300, 10, 0, 0.014, -0.070);
  for (let i = 0; i < 5; i++) gpCyl(g, purple, 0.0218, 0.0218, 0.006, 10, 0, 0.014, -0.150 + i * 0.038);
  gpCyl(g, chromeD, 0.028, 0.028, 0.050, 10, 0, 0.014, -0.244);                    // burner head
  for (let i = 0; i < 6; i++) gpBox(g, pink, 0.008, 0.008, 0.048, Math.cos(i / 6 * Math.PI * 2) * 0.026, 0.014 + Math.sin(i / 6 * Math.PI * 2) * 0.026, -0.244);
  gpCyl(g, chrome, 0.020, 0.020, 0.012, 10, 0, 0.014, -0.272);
  gpCyl(g, blk, 0.0145, 0.0145, 0.014, 8, 0, 0.014, -0.276);
  const pilotMat = gpGlow(0xff7ad8, 0.9);
  const pilot = gpMesh(g, new THREE.ConeGeometry(0.007, 0.030, 6), pilotMat, 0.020, 0.030, -0.286, -Math.PI / 2);
  gpCyl(g, chromeD, 0.0032, 0.0032, 0.100, 5, 0.020, 0.030, -0.230);
  gpPlate(g, blk, [[0.040, -0.008], [0.070, -0.022], [0.074, -0.096], [0.044, -0.110], [0.020, -0.048], [0.018, -0.012]], 0.036, 0);   // pistol grip
  for (let i = 0; i < 3; i++) gpBox(g, pink, 0.038, 0.004, 0.030, 0, -0.050 - i * 0.015, 0.058 + i * 0.002 , 0.0, 0, 0);
  gpTrigger(g, chromeD, pink, -0.018, 0.022, { round: [4, 8] });
  gpBox(g, blk, 0.022, 0.052, 0.026, 0, -0.028, -0.120, -0.24);                    // forward handle
  for (let i = 0; i < 3; i++) gpBox(g, purple, 0.023, 0.005, 0.024, 0, -0.016 - i * 0.014, -0.116 - i * 0.004, -0.24);
  // ── The disco ball on its stem ──
  const BALL_Y = 0.088, BALL_Z = -0.140, BR = 0.024;
  const stem = new THREE.Group(); stem.position.set(0, 0.040, BALL_Z); g.add(stem);
  gpCyl(stem, chromeD, 0.0035, 0.0035, 0.036, 5, 0, 0.018, 0, 0, 0);
  gpCyl(g, purple, 0.009, 0.011, 0.010, 8, 0, 0.040, BALL_Z, 0, 0);                // the mount
  const ball = new THREE.Group(); ball.position.set(0, BALL_Y, BALL_Z); g.add(ball);
  ball.add(new THREE.Mesh(new THREE.IcosahedronGeometry(BR * 0.97, 1), chromeD));
  const tiles = [], up = new THREE.Vector3(0, 0, 1);
  const addTile = (d, p) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.0115, 0.0115, 0.003), PAL[p % 6]);
    t.position.copy(d).multiplyScalar(BR); t.quaternion.setFromUnitVectors(up, d); ball.add(t); tiles.push({ t, p });
  };
  addTile(new THREE.Vector3(0, 1, 0), 0); addTile(new THREE.Vector3(0, -1, 0), 3);
  for (let k = 1; k <= 4; k++) {
    const th = Math.PI * k / 5, n = Math.max(4, Math.round(9 * Math.sin(th)));
    for (let j = 0; j < n; j++) { const ph = (j + (k % 2) * 0.5) / n * Math.PI * 2; addTile(new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)), k * 2 + j); }
  }
  // ── The speakers ──
  const speakers = [-1, 1].map(sd => {
    const sp = new THREE.Group(); sp.position.set(sd * 0.037, 0.016, -0.185); g.add(sp);
    gpBox(sp, chrome, 0.018, 0.040, 0.054, 0, 0, 0);
    gpBox(sp, blk, 0.0192, 0.034, 0.048, 0, 0, 0);
    gpBox(g, chromeD, 0.014, 0.006, 0.020, sd * 0.0275, 0.004, -0.185);                // arm to the barrel
    const cones = [];
    cones.push(gpCyl(sp, pink, 0.0125, 0.0095, 0.004, 8, sd * 0.0100, -0.007, 0, 0, Math.PI / 2));
    cones.push(gpCyl(sp, PAL[1], 0.0050, 0.0040, 0.004, 6, sd * 0.0100, 0.0125, 0, 0, Math.PI / 2));
    gpBox(sp, purple, 0.019, 0.003, 0.054, 0, 0.0215, 0);
    return { sp, cones, home: sp.position.clone(), sd };
  });
  // ── The fuel tank: glass, glowing liquid, bubbles ──
  const tank = new THREE.Group(); tank._home = new THREE.Vector3(0.040, 0.034, 0.060); tank.position.copy(tank._home); g.add(tank);
  gpCyl(tank, glass, 0.019, 0.019, 0.130, 8, 0, 0, 0);
  const liquidM = gpGlow(0xff2bb0, 0.85);
  gpCyl(tank, liquidM, 0.0148, 0.0148, 0.118, 8, 0, 0, 0);
  for (const z of [-0.066, 0.066]) gpCyl(tank, chrome, 0.021, 0.021, 0.012, 8, 0, 0, z);
  for (const z of [-0.030, 0.030]) gpCyl(tank, purple, 0.0205, 0.0205, 0.006, 8, 0, 0, z);
  gpCyl(tank, pink, 0.006, 0.006, 0.010, 6, 0, 0.0225, 0.040, 0, 0);               // the filler cap
  const bubbles = [0, 1, 2, 3, 4].map(i => { const b = gpMesh(tank, new THREE.BoxGeometry(0.004, 0.004, 0.004), PAL[4], (i % 2 - 0.5) * 0.008, 0, -0.045 + i * 0.022); return b; });
  gpBox(g, chromeD, 0.020, 0.006, 0.018, 0.031, 0.012, 0.060);                      // bracket
  gpBox(g, chromeD, 0.018, 0.006, 0.012, 0.030, 0.026, -0.010); gpCyl(g, chromeD, 0.0045, 0.0045, 0.020, 5, 0.026, 0.020, -0.010, 0, Math.PI / 2);   // feed line to the wand
  // ── Four spotlights round the nozzle ──
  const ring = new THREE.Group(); ring.position.set(0, 0.014, -0.236); g.add(ring);
  const spots = [0, 1, 2, 3].map(i => {
    const a = i * Math.PI / 2 + Math.PI / 4, hinge = new THREE.Group(); hinge.position.set(Math.cos(a) * 0.031, Math.sin(a) * 0.031, 0); hinge.rotation.z = a - Math.PI / 2; ring.add(hinge);
    const arm = new THREE.Group(); hinge.add(arm);
    gpCyl(arm, chromeD, 0.0035, 0.0085, 0.024, 6, 0, 0, -0.012);
    gpCyl(arm, PAL[i + 1], 0.0075, 0.0075, 0.002, 6, 0, 0, -0.0245);
    const beam = gpMesh(arm, new THREE.CylinderGeometry(0.003, 0.020, 0.13, 8, 1, true), addGlow([0xff2bb0, 0x2bf0ff, 0xffe24a, 0x4aff9a][i], 0.24), 0, 0, -0.0245 - 0.065, Math.PI / 2); beam.visible = false;
    return { hinge, arm, beam };
  });
  // ── The dance floor the inspect throws down ──
  const floor = new THREE.Group(); floor.position.set(0, -0.075, -0.170); floor.visible = false; g.add(floor);
  const fl = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const m = gpGlow(0xff2bb0, 0.9);
    const t = gpMesh(floor, new THREE.BoxGeometry(0.043, 0.002, 0.043), m, (i - 2.5) * 0.048, 0, (j - 2.5) * 0.048); fl.push({ t, m, i, j });
  }
  // ── Confetti the muzzle throws ──
  const confetti = [];
  for (let i = 0; i < 24; i++) { const c = gpMesh(g, new THREE.BoxGeometry(0.007, 0.007, 0.002), PAL[i % 6]); c.visible = false; confetti.push({ c, v: new THREE.Vector3(), life: 0 }); }
  const flash = gpFlashBall(0xff2bb0, 0.038); flash.position.set(0, 0.014, -0.300); g.add(flash); flash.visible = false;
  g._flash = flash; g._kickZ = 0.004; g._greebled = true; g._handDetailed = true;
  gpFlatFaces(g);
  // ── Motion ──
  const S = { shot: 0, fireT: 0, sus: 0, spin: 0, rise: 0, lights: 1, floorK: 0, hop: 0, pulse: 0, ringA: 0, queued: 0 };
  const col = new THREE.Color();
  let nextShimmer = 0, clunked = false, ci = 0;
  const reset = () => {
    Object.assign(S, { shot: 0, fireT: 0, sus: 0, rise: 0, lights: 1, floorK: 0, hop: 0, pulse: 0, queued: 0 });
    ball.position.y = BALL_Y; stem.scale.y = (BALL_Y - BR - 0.040) / 0.036; floor.visible = false;
    tank.position.copy(tank._home); tank.rotation.set(0, 0, 0); tank.visible = true;
    speakers.forEach(s => { s.sp.position.copy(s.home); s.cones.forEach(c => c.scale.setScalar(1)); });
    spots.forEach(s => { s.arm.rotation.x = 0; s.beam.visible = false; });
    confetti.forEach(c => { c.life = 0; c.c.visible = false; });
    tiles.forEach(t => { t.t.material = PAL[t.p % 6]; });
    liquidM.color.setHex(0xff2bb0); liquidM.opacity = 0.85; clunked = false;
  };
  g._calm = reset;
  g._steamShot = () => {                                                         // the muzzle-blast hook: one per flame
    S.shot = 1; flash.material.color.copy(PAL[(ci++) % 6].color);
    if ((ci & 1) === 0) S.queued = Math.min(6, S.queued + 1);
  };
  g._S = S; g._ball = ball; g._stem = stem; g._tank = tank; g._speakers = speakers; g._spots = spots; g._ring = ring; g._floor = floor; g._tiles = tiles; g._liquid = liquidM; g._confetti = confetti; g._off = OFF;
  let flying = false;                                                            // its pieces are in the air, and not ours to place
  g._tick = (dt, now, assembling) => {
    if (assembling) { if (!flying) reset(); flying = true; return; }
    flying = false;
    const { inspecting, reloading, t: T } = gunBusy(g, 2600, 3200);
    S.shot = Math.max(0, S.shot - dt / 0.12);
    if (S.shot > 0) S.fireT += dt; else S.fireT = Math.max(0, S.fireT - dt * 1.5);
    S.sus = gpSpan(0.7, 1.5, S.fireT);
    let lights = 1, rise = 0, floorK = 0, hop = 0, spin = 1.2 + 3.0 * S.sus * (S.shot > 0 ? 1 : 0);
    if (reloading) {                                                             // lights out, tank off, tank on, boot
      lights = T < 0.72 ? 1 - gpSpan(0.0, 0.12, T) : gpSpan(0.72, 0.92, T);
      const out = gpSpan(0.14, 0.42, T), inn = gpSpan(0.46, 0.74, T);
      if (T < 0.44) { tank.position.set(tank._home.x + 0.14 * out, tank._home.y - 0.09 * out, tank._home.z + 0.02 * out); tank.rotation.z = -0.5 * out; tank.visible = out < 0.98; }
      else { tank.position.set(tank._home.x, tank._home.y, tank._home.z + 0.12 * (1 - inn)); tank.rotation.z = 0; tank.visible = true; }
      spin = 1.2 * lights;
    } else { tank.position.copy(tank._home); tank.rotation.z = 0; tank.visible = true; }
    if (inspecting) {                                                            // DISCO FEVER
      const t = T;
      rise = gpSpan(0.14, 0.26, t) * (1 - gpSpan(0.78, 0.86, t));
      floorK = gpSpan(0.24, 0.36, t) * (1 - gpSpan(0.76, 0.84, t));
      spin = 1.2 + 16 * gpSpan(0.18, 0.30, t) * (1 - gpSpan(0.80, 0.88, t));
      const h1 = t > 0.48 && t < 0.58 ? Math.sin((t - 0.48) / 0.10 * Math.PI) : 0, h2 = t > 0.62 && t < 0.72 ? Math.sin((t - 0.62) / 0.10 * Math.PI) : 0;
      hop = Math.max(h1, h2);
      if (t >= 0.86 && !clunked) { clunked = true; try { playSoundEvent('foundry_clang', { volume: 0.5, pitch: 0.8, minGap: 100 }); } catch (e) {} }
    } else if (T === 0) clunked = false;
    S.lights = lights; S.rise = rise; S.floorK = floorK; S.hop = hop;
    S.pulse = Math.max(S.shot * (0.5 + 0.5 * Math.sin(now * 25)), hop);
    // the ball: it rises on its stem, spins, and every few frames its tiles take new colours
    ball.position.y = BALL_Y + 0.055 * rise; stem.scale.y = Math.max(0.05, (ball.position.y - BR - 0.040) / 0.036);
    ball.rotation.y += dt * spin; ball.rotation.x = 0.12 * Math.sin(now * 1.3);
    if (now >= nextShimmer) {
      nextShimmer = now + 0.11;
      const step = Math.floor(now * 9), flashWhite = inspecting && T >= 0.86 && T < 0.90;
      for (const t of tiles) t.t.material = flashWhite ? PAL[4] : (lights < 0.2 || (lights < 0.9 && (t.p + step) % 3 === 0) ? OFF : PAL[(t.p + step) % 6]);
    }
    // speakers
    for (const s of speakers) {
      s.sp.position.y = s.home.y + 0.014 * hop;
      const k = 1 + 0.35 * S.pulse * lights; s.cones.forEach(c => c.scale.setScalar(k));
    }
    // the tank
    col.setHSL((now * 0.15) % 1, 1, 0.55).multiplyScalar(0.12 + 0.88 * lights); liquidM.color.copy(col); liquidM.opacity = 0.35 + 0.5 * lights;
    bubbles.forEach((b, i) => { b.position.y = (((now * 0.35 * (0.6 + i * 0.25) + i * 0.37) % 1) - 0.5) * 0.024; b.visible = lights > 0.3; });
    // the spotlights unfold and sweep
    const unfold = S.sus * lights;
    ring.rotation.z += dt * 2.6 * unfold;
    spots.forEach((s, i) => { s.arm.rotation.x = 0.75 * unfold; s.beam.visible = unfold > 0.15; if (s.beam.visible) s.beam.material.opacity = 0.26 * unfold * (0.75 + 0.25 * Math.sin(now * 14 + i * 1.7)); });
    pilot.scale.setScalar(0.85 + 0.25 * Math.sin(now * 17)); pilotMat.color.setHSL((now * 0.3) % 1, 1, 0.65);
    // the dance floor
    floor.visible = floorK > 0.02;
    if (floor.visible) {
      floor.scale.set(floorK, 1, floorK);
      for (const f of fl) { col.setHSL((now * 0.5 + (f.i + f.j) * 0.09) % 1, 1, 0.55); f.m.color.copy(col); f.m.opacity = 0.9 * floorK * (0.35 + 0.65 * Math.max(0, Math.sin(now * 9 + (f.i * 7 + f.j * 3)))); }
    }
    // confetti out of the muzzle
    while (S.queued > 0) {
      S.queued--;
      const c = confetti.find(q => q.life <= 0); if (!c) break;
      c.life = 0.45 + Math.random() * 0.2; c.c.visible = true; c.c.position.set((Math.random() - 0.5) * 0.01, 0.014 + (Math.random() - 0.5) * 0.01, -0.292);
      c.v.set((Math.random() - 0.5) * 0.35, (Math.random() - 0.3) * 0.30, -0.9 - Math.random() * 0.6);
    }
    for (const c of confetti) if (c.life > 0) {
      c.life -= dt; if (c.life <= 0) { c.c.visible = false; continue; }
      c.c.position.addScaledVector(c.v, dt); c.c.rotation.x += dt * 9; c.c.rotation.y += dt * 7; c.c.scale.setScalar(Math.min(1, c.life / 0.2));
    }
  };
  reset();
  g.position.set(0.12, -0.1, -0.25); return g;
}

// 🛡️ P90 -> IRONCLAD. A tiny armoured vehicle: plates in three layers, a six-sided opening for the barrel, the cassette on top under two sliding covers, two clamps.
// reload: clamps, covers, cassette out, a new one in, all shut · look: it rolls while everything opens. The numbers are the P90's.
function buildIronclad() {
  const g = new THREE.Group();
  const steel = gpPaint(0x5a626c, 80, 0xaab4c0, { flatShading: true });
  const steel2 = gpPaint(0x3e454e, 70, 0x8a94a0, { flatShading: true });
  const dk = gpPaint(0x15181d, 40, 0x3a3f46, { flatShading: true });
  const orange = new THREE.MeshPhongMaterial({ color: 0xd2842a, emissive: 0x2a1604, shininess: 70, specular: 0xffc880, flatShading: true });
  const brass = gpPaint(0xc89a3c, 130, 0xffe9a8, { flatShading: true });
  const lamp = gpGlow(0xffb030);
  const box = (m, w, h, d, x, y, z, parent = g, rx = 0, ry = 0, rz = 0) => gpBox(parent, m, w, h, d, x, y, z, rx, ry, rz);
  const rivet = (parent, x, y, z) => gpCyl(parent, steel, 0.0016, 0.0016, 0.0024, 5, x, y, z, 0, Math.PI / 2);
  // ── The core: the P90's own outline (so the hands and the sight sit where they always do), narrower than the armour round it ──
  gpPlate(g, dk, [
    [-0.190, 0.006], [-0.176, 0.026], [-0.120, 0.030], [-0.096, 0.044], [0.044, 0.044],
    [0.072, 0.030], [0.130, 0.028], [0.140, -0.012], [0.116, -0.030], [0.040, -0.032],
    [0.020, -0.056], [-0.014, -0.058], [-0.030, -0.032], [-0.086, -0.030], [-0.104, -0.048],
    [-0.146, -0.048], [-0.160, -0.020], [-0.186, -0.012],
  ], 0.036, 0);
  // ── Three layers of armour on each flank, each overlapping the one under it, riveted along the seams ──
  for (const sd of [-1, 1]) {
    gpPlate(g, steel, [[-0.150, 0.034], [0.040, 0.042], [0.118, 0.028], [0.132, 0.014], [0.132, -0.020], [0.030, -0.036], [-0.150, -0.010]], 0.006, sd * 0.0225);
    gpPlate(g, steel2, [[-0.100, 0.030], [0.060, 0.036], [0.112, 0.020], [0.112, -0.016], [0.000, -0.028], [-0.100, -0.008]], 0.005, sd * 0.0285);
    gpPlate(g, steel, [[-0.040, 0.022], [0.070, 0.026], [0.096, 0.010], [0.090, -0.012], [-0.010, -0.020]], 0.005, sd * 0.0335);
    for (const [y, z] of [[0.032, -0.140], [0.038, -0.050], [0.038, 0.030], [0.026, 0.120], [-0.016, 0.120], [-0.030, 0.030], [-0.010, -0.140]]) rivet(g, sd * 0.0262, y, z);
    for (const [y, z] of [[0.028, -0.090], [0.032, 0.050], [0.010, 0.106], [-0.014, 0.000], [-0.006, -0.094]]) rivet(g, sd * 0.0316, y, z);
    for (const [y, z] of [[0.020, -0.030], [0.022, 0.060], [-0.008, 0.050]]) rivet(g, sd * 0.0362, y, z);
    box(orange, 0.002, 0.004, 0.030, sd * 0.0316, 0.017, -0.070);               // a hazard stripe on the middle layer
    box(orange, 0.002, 0.004, 0.030, sd * 0.0316, 0.009, -0.070);
  }
  // ── The armoured housing round the barrel, with a hexagonal opening sunk into its face ──
  box(steel2, 0.046, 0.040, 0.074, 0, 0.008, -0.208);
  box(steel, 0.046, 0.010, 0.070, 0, 0.034, -0.206, g, 0.28);                  // the sloped top plate
  box(steel, 0.050, 0.006, 0.048, 0, -0.014, -0.200);                            // and a skirt underneath
  for (const sd of [-1, 1]) { box(steel, 0.004, 0.038, 0.060, sd * 0.0235, 0.006, -0.206); for (const z of [-0.232, -0.184]) rivet(g, sd * 0.0262, 0.022, z); }
  gpCyl(g, steel, 0.0225, 0.0225, 0.012, 6, 0, 0.006, -0.242);                  // the hexagonal frame
  gpCyl(g, dk, 0.0158, 0.0158, 0.004, 6, 0, 0.006, -0.2485);                    // the opening
  gpCyl(g, brass, 0.0052, 0.0052, 0.008, 8, 0, 0.006, -0.2455);                 // the barrel, sunk in it
  box(lamp, 0.008, 0.004, 0.008, 0, 0.040, -0.226);                              // a lamp on the roof of the housing
  // ── The side windows: a frame, a dark well, and the bolt block shuttling in it ──
  const boltWin = [-1, 1].map(sd => {
    box(dk, 0.0022, 0.020, 0.046, sd * 0.0259, 0.010, -0.125);
    box(steel, 0.003, 0.003, 0.050, sd * 0.0263, 0.021, -0.125); box(steel, 0.003, 0.003, 0.050, sd * 0.0263, -0.001, -0.125);
    const b = box(orange, 0.003, 0.011, 0.014, sd * 0.0274, 0.010, -0.125); b._z = b.position.z; return b;
  });
  // ── The cassette: long, open, with the rounds showing, between two protective rails ──
  const cass = new THREE.Group(); g.add(cass);
  box(dk, 0.030, 0.016, 0.168, 0, 0.054, -0.010, cass);
  for (let i = 0; i < 8; i++) gpCyl(cass, brass, 0.0052, 0.0052, 0.028, 8, 0, 0.0625, -0.080 + i * 0.0215, 0, Math.PI / 2);
  box(steel2, 0.032, 0.006, 0.014, 0, 0.060, 0.080, cass); box(steel2, 0.032, 0.006, 0.014, 0, 0.060, -0.100, cass);   // end caps
  box(orange, 0.012, 0.004, 0.010, 0, 0.064, 0.080, cass);
  const rails = [-1, 1].map(sd => {
    box(steel, 0.006, 0.014, 0.182, sd * 0.0215, 0.058, -0.010);
    for (let i = 0; i < 10; i++) box(steel2, 0.003, 0.007, 0.009, sd * 0.0252, 0.058, -0.088 + i * 0.0185);   // tread links down the outside
    box(orange, 0.008, 0.016, 0.008, sd * 0.0215, 0.058, -0.104); box(orange, 0.008, 0.016, 0.008, sd * 0.0215, 0.058, 0.084);
  });
  // ── The two cover plates that slide apart for a reload, with a window between them over the rounds ──
  const covers = [-1, 1].map(sd => {
    const c = new THREE.Group(); c._sd = sd; g.add(c);
    box(steel, 0.011, 0.005, 0.150, sd * 0.0105, 0.0685, -0.010, c);
    box(steel2, 0.004, 0.004, 0.150, sd * 0.0168, 0.0705, -0.010, c);
    for (const z of [-0.070, -0.020, 0.030]) box(orange, 0.011, 0.0016, 0.006, sd * 0.0105, 0.0712, z, c);
    return c;
  });
  // ── The clamps on the sides: levers with a hook that bite the cassette rails shut ──
  const clamps = [-1, 1].map(sd => {
    const c = new THREE.Group(); c.position.set(sd * 0.0395, 0.024, 0.022); c._sd = sd; g.add(c);
    box(steel, 0.006, 0.034, 0.016, 0, -0.017, 0, c);
    box(orange, 0.007, 0.006, 0.020, 0, -0.037, 0, c);
    box(steel2, 0.012, 0.005, 0.010, -sd * 0.006, -0.030, 0, c);
    gpCyl(c, brass, 0.0045, 0.0045, 0.010, 8, 0, 0, 0, 0, Math.PI / 2);
    return c;
  });
  // ── The handle, with a square trigger guard built in ──
  box(dk, 0.032, 0.046, 0.036, 0, -0.060, 0.004, g, 0.12);
  for (let i = 0; i < 4; i++) box(orange, 0.034, 0.003, 0.034, 0, -0.046 - i * 0.011, 0.005 + i * 0.0012, g, 0.12);
  box(steel, 0.036, 0.008, 0.044, 0, -0.084, 0.010, g, 0.12);
  box(steel, 0.006, 0.030, 0.006, 0, -0.040, -0.040); box(steel, 0.006, 0.006, 0.040, 0, -0.054, -0.024); box(steel, 0.006, 0.020, 0.006, 0, -0.045, -0.006);
  box(orange, 0.005, 0.016, 0.006, 0, -0.038, -0.018, g, 0.15);
  box(orange, 0.014, 0.011, 0.016, 0.019, -0.006, 0.044);                        // selector
  // ── The stock: a short reinforced frame with a sloped back ──
  gpPlate(g, dk, [[0.126, 0.030], [0.176, 0.018], [0.184, -0.026], [0.146, -0.034], [0.126, -0.012]], 0.040, 0);
  for (const sd of [-1, 1]) gpPlate(g, steel, [[0.120, 0.034], [0.178, 0.022], [0.188, -0.030], [0.150, -0.038], [0.124, -0.014]], 0.005, sd * 0.0225);
  box(steel, 0.046, 0.006, 0.060, 0, 0.034, 0.152, g, 0.2);
  box(orange, 0.040, 0.050, 0.010, 0, -0.004, 0.190, g, 0.1);
  for (const sd of [-1, 1]) { rivet(g, sd * 0.0262, 0.018, 0.160); rivet(g, sd * 0.0262, -0.020, 0.170); }
  // ── The sight: the P90's own, so aiming is exactly where it was ──
  gpReflexSight(g, 0, 0.094, 0.052, 0.066);
  g._hasDefaultAimer = true;
  gpDone(g, { muzzle: [0.006, -0.262], kick: 0.006 });
  gpFlatFaces(g);
  // ── Motion ──
  const S = { shot: 0, rp: 0, open: 0, clamp: 0, boltK: 0, cassY: 0, cassZ: 0, cassOn: 1 };
  const lay = () => {
    covers.forEach(c => { c.position.x = c._sd * 0.032 * S.open; });
    clamps.forEach(c => { c.rotation.z = c._sd * 1.05 * S.clamp; });
    cass.position.set(0, S.cassY, S.cassZ); cass.visible = S.cassOn > 0.5;
    boltWin.forEach(b => { b.position.z = b._z + 0.011 * S.boltK; });
  };
  const reset = () => { Object.assign(S, { shot: 0, rp: 0, open: 0, clamp: 0, boltK: 0, cassY: 0, cassZ: 0, cassOn: 1 }); lamp.color.setHex(0xffb030); lay(); };
  g._calm = reset;
  g._steamShot = () => { S.shot = 1; };
  g._S = S; g._covers = covers; g._clamps = clamps; g._cass = cass; g._bolts = boltWin; g._rails = rails;
  let flying = false;                                                            // its pieces are in the air, and not ours to place
  g._tick = (dt, now, assembling) => {
    if (assembling) { if (!flying) reset(); flying = true; return; }
    flying = false;
    const { inspecting, reloading, t: T } = gunBusy(g, 2600, 1800);
    S.shot = Math.max(0, S.shot - dt / 0.10);
    S.rp += dt * 95 * (0.2 + S.shot);
    let open = 0, clamp = 0, cassY = 0, cassZ = 0, on = 1, boltK = Math.sin(S.rp) * Math.min(1, S.shot * 1.2);
    if (reloading) {                                                             // clamps open, covers part, the cassette lifts out, a fresh one drops in and locks, everything closes
      clamp = gpSpan(0.0, 0.16, T) * (1 - gpSpan(0.78, 0.90, T));
      open = gpSpan(0.10, 0.28, T) * (1 - gpSpan(0.70, 0.84, T));
      if (T < 0.48) { const l = gpSpan(0.26, 0.46, T); cassY = 0.11 * l; cassZ = 0.05 * l; on = l < 0.97 ? 1 : 0; }
      else { const d = gpSpan(0.50, 0.68, T); cassY = 0.11 * (1 - d) - 0.004 * Math.sin(d * Math.PI); cassZ = 0; on = 1; }
      lamp.color.setHex(T > 0.88 ? 0x66ff88 : (Math.floor(now * 8) % 2 ? 0xffb030 : 0x40240a));
    } else lamp.color.setHex(S.shot > 0 ? 0xff5a30 : (Math.floor(now * 1.5) % 2 ? 0xffb030 : 0x6a4010));
    if (inspecting) {                                                            // it rolls left and right while the plates and clamps open to show what is under them
      const t = T, show = gpSpan(0.14, 0.30, t) * (1 - gpSpan(0.80, 0.92, t));
      open = 0.7 * show; clamp = 0.8 * show;
      boltK = show * Math.sin(t * 38);
    }
    S.open += (open - S.open) * Math.min(1, dt * 16); S.clamp += (clamp - S.clamp) * Math.min(1, dt * 18);
    S.cassY = cassY; S.cassZ = cassZ; S.cassOn = on; S.boltK = boltK;
    lay();
  };
  reset();
  return g;
}

// 🦑 SG-8 -> THE ABYSSAL SOVEREIGN. An anglerfish's skull: a spine ending in six toothed mouths, one hollow eye, a cage of ribs for a stock, lures that sway, fins that wave.
// fire: all six mouths snap open · reload: a gullet swallows each shell · look: a lure grows and an eye opens. The teeth chatter when an enemy you could SEE is near:
// never through a wall, and never which way.
let _abyssThreatAt = 0, _abyssThreat = 0;
function _abyssNearby(now) {                                                    // 0..1: how close the nearest enemy in plain sight is; recomputed five times a second
  if (now - _abyssThreatAt < 0.2) return _abyssThreat;
  _abyssThreatAt = now;
  let best = 0;
  try {
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, RANGE = 26, botIds = new Set(gameBots.map(b => b.id));
    const look = (x, z) => {
      const d = Math.hypot(x - cx, z - cz);
      if (d > RANGE || d <= 0.01) return;
      if (hasLineOfSight(cx, cz, x, z, cy, 1.2)) best = Math.max(best, 1 - d / RANGE);
    };
    for (const b of gameBots) { if (b.dead || b.team === 'ally') continue; const m = remoteMeshes[b.id]; look(m ? m.position.x : b.x, m ? m.position.z : b.z); }
    for (const [pid, m] of Object.entries(remoteMeshes)) {
      if (pid === myId || botIds.has(pid) || !m.visible || players[pid]?.dead) continue;
      let ff = false; try { ff = friendlyFireBlocked(pid, myId); } catch (e) {}
      if (!ff) look(m.position.x, m.position.z);
    }
  } catch (e) { best = 0; }
  return _abyssThreat = best;
}

function buildAbyssalSovereign() {
  const g = new THREE.Group();
  const bone = gpPaint(0xd9d2bc, 45, 0xa8a898, { flatShading: true });
  const boneD = gpPaint(0x8e8670, 25, 0x5a5a50, { flatShading: true });
  const abyss = gpPaint(0x081216, 50, 0x2a5a60, { flatShading: true });
  const coralA = new THREE.MeshPhongMaterial({ color: 0x2a1c3c, emissive: 0x0c0818, shininess: 30, flatShading: true });
  const coralB = new THREE.MeshPhongMaterial({ color: 0x1c4048, emissive: 0x06181c, shininess: 30, flatShading: true });
  const glowC = gpGlow(0x4af0d8);
  const bulbM = gpGlow(0xbffff0);
  const addGlow = (c, o) => gpLight(c, o, { side: THREE.DoubleSide });
  const eyeM = gpGlow(0xcffff4);
  const pupilM = gpGlow(0x020608);
  const box = (m, w, h, d, x, y, z, parent = g, rx = 0, ry = 0, rz = 0) => gpBox(parent, m, w, h, d, x, y, z, rx, ry, rz);
  // ── The skull: a big lopsided dome in the SG-8's own footprint, so the hands and the sight line are where they were ──
  gpPlate(g, bone, [[-0.060, 0.004], [-0.045, 0.034], [-0.005, 0.052], [0.045, 0.056], [0.100, 0.044], [0.122, 0.014], [0.116, -0.020], [0.075, -0.034], [0.040, -0.022], [-0.005, -0.028], [-0.040, -0.018]], 0.058, 0);
  gpPlate(g, boneD, [[-0.052, 0.020], [-0.020, 0.044], [0.030, 0.050], [0.020, 0.036], [-0.030, 0.026]], 0.062, 0);                           // a heavy brow ridge
  gpPlate(g, bone, [[-0.050, -0.020], [0.020, -0.034], [0.070, -0.044], [0.062, -0.058], [-0.020, -0.052], [-0.064, -0.034]], 0.044, 0);        // the underslung jaw
  for (let i = 0; i < 7; i++) gpCyl(g, bone, 0.0026, 0.0003, 0.015, 4, 0, -0.058, -0.040 + i * 0.012, Math.PI, 0);                              // its teeth, pointing up
  // the hollow eye socket on the side you see; on the far side, cracks and a half-closed socket
  gpCyl(g, abyss, 0.0175, 0.0175, 0.004, 10, -0.0295, 0.028, 0.040, 0, Math.PI / 2);
  gpRing(g, bone, 0.0195, 0.0042, [5, 10], -0.0305, 0.028, 0.040, 0, Math.PI / 2);
  box(glowC, 0.002, 0.003, 0.003, -0.0262, 0.030, 0.044);                                                                                      // a pinprick of light, far back in the dark
  gpCyl(g, abyss, 0.0095, 0.0095, 0.004, 8, 0.0295, 0.026, 0.050, 0, Math.PI / 2);
  box(boneD, 0.003, 0.010, 0.020, 0.0305, 0.034, 0.050, g, 0, 0, 0.5);
  [[0.040, 0.030, 0.04, 0.6], [0.040, -0.004, 0.05, -0.4], [0.075, 0.014, 0.04, 0.2]].forEach(([z, y, l, r]) => box(abyss, 0.002, 0.003, l, 0.0298, y, z, g, 0, 0, r));
  const coral = (x, y, z, n, m) => { for (let i = 0; i < n; i++) gpMesh(g, new THREE.ConeGeometry(0.004 + (i % 3) * 0.0012, 0.014 + (i % 4) * 0.005, 4), m, x + (i % 3 - 1) * 0.005, y + (i % 2) * 0.003, z + (i % 4 - 1.5) * 0.005, (i % 3 - 1) * 0.5, 0, (i % 2 ? 1 : -1) * 0.6); };
  coral(0.026, 0.040, 0.082, 6, coralA); coral(0.024, 0.008, 0.100, 4, coralB); coral(-0.018, 0.050, 0.098, 4, coralA); coral(0.020, 0.054, 0.020, 3, coralB);
  // ── The spine that is the magazine tube, and the barrel it carries ──
  for (let i = 0; i < 10; i++) { gpCyl(g, i % 2 ? boneD : bone, 0.0105, 0.0105, 0.016, 8, 0, -0.008, -0.060 - i * 0.024); gpBox(g, boneD, 0.004, 0.012, 0.008, 0, 0.006, -0.060 - i * 0.024); }
  gpCyl(g, abyss, 0.0045, 0.0045, 0.250, 5, 0, -0.008, -0.178);
  gpCyl(g, boneD, 0.0125, 0.0125, 0.300, 10, 0, 0.020, -0.200);
  for (let i = 0; i < 5; i++) gpCyl(g, bone, 0.0158, 0.0158, 0.010, 8, 0, 0.020, -0.090 - i * 0.050);
  // ── Six gaping mouths round the muzzle, each ringed with teeth that flare open together ──
  const FWD = new THREE.Vector3(0, 0, -1), mouths = [], teeth = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 2 + i * Math.PI / 3, big = i === 0 ? 1.45 : 1, mg = new THREE.Group();
    mg.position.set(Math.cos(a) * 0.037 * (i === 0 ? 1.12 : 1), 0.020 + Math.sin(a) * 0.037 * (i === 0 ? 1.12 : 1), -0.340); mg.scale.setScalar(big); g.add(mg);
    gpCyl(mg, boneD, 0.0085, 0.0125, 0.030, 8, 0, 0, 0);                                                                                       // a flared throat
    gpCyl(mg, abyss, 0.0098, 0.0098, 0.0025, 8, 0, 0, -0.0150);                                                                                // the dark inside
    const m = { g: mg, a, teeth: [] };
    for (let k = 0; k < 6; k++) {
      const b = k * Math.PI / 3, pv = new THREE.Group(); pv.position.set(Math.cos(b) * 0.0118, Math.sin(b) * 0.0118, -0.0155); mg.add(pv);
      gpMesh(pv, new THREE.ConeGeometry(0.0030, 0.0125, 4), bone, 0, 0, -0.0062, -Math.PI / 2);
      m.teeth.push({ pv, r: new THREE.Vector3(Math.cos(b), Math.sin(b), 0), ph: i * 6 + k }); teeth.push(m.teeth[k]);
    }
    mouths.push(m);
  }
  // the eye that waits in the top mouth, behind two lids
  const eyeG = new THREE.Group(); eyeG.position.set(0, 0, -0.003); eyeG.scale.setScalar(0.01); eyeG.visible = false; mouths[0].g.add(eyeG);
  eyeG.add(new THREE.Mesh(new THREE.SphereGeometry(0.0082, 8, 6), eyeM));
  gpRing(eyeG, glowC, 0.0046, 0.0012, [4, 10], 0, 0, -0.0074);
  const pupil = gpBall(eyeG, pupilM, 0.0030, 0, 0, -0.0078, 6, 5); pupil.scale.set(1, 1, 0.5);
  const lidU = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.0075, 0.004), bone), lidL = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.0075, 0.004), bone);
  lidU.position.set(0, 0.0042, -0.0165); lidL.position.set(0, -0.0042, -0.0165); mouths[0].g.add(lidU, lidL);
  // ── Lure tendrils: a chain of jointed segments with a bright bulb at the tip ──
  const tendril = (x, y, z, segs, len, th, bulb, curl) => {
    const root = new THREE.Group(); root.position.set(x, y, z); g.add(root);
    const joints = []; let parent = root;
    for (let i = 0; i < segs; i++) {
      const j = new THREE.Group(); j.position.y = i ? len : 0; parent.add(j);
      gpMesh(j, new THREE.CylinderGeometry(th * (1 - i / (segs + 2)), th * (1 - (i + 1) / (segs + 2)), len, 5), i % 2 ? boneD : abyss, 0, len / 2);
      joints.push(j); parent = j;
    }
    const tip = new THREE.Group(); tip.position.y = len; parent.add(tip);
    const b = gpMesh(tip, new THREE.IcosahedronGeometry(bulb, 0), bulbM);
    const halo = gpMesh(tip, new THREE.IcosahedronGeometry(bulb * 2.2, 0), addGlow(0x4af0d8, 0.28));
    return { root, joints, bulb: b, halo, curl };
  };
  const tends = [tendril(-0.010, 0.050, 0.010, 5, 0.020, 0.0030, 0.0055, -0.20), tendril(0.014, 0.052, 0.038, 4, 0.018, 0.0027, 0.0048, -0.26), tendril(-0.016, 0.048, 0.064, 4, 0.016, 0.0024, 0.0042, -0.30)];
  const lure = tendril(0, 0.056, 0.018, 9, 0.032, 0.0042, 0.0105, -0.19); lure.root.scale.setScalar(0.001); lure.root.visible = false;
  // ── Grip, trigger guard, rib-cage stock, and a forend of vertebrae ──
  gpPlate(g, bone, [[0.060, -0.020], [0.084, -0.040], [0.086, -0.092], [0.062, -0.102], [0.044, -0.052], [0.042, -0.024]], 0.030, 0);
  for (let i = 0; i < 4; i++) box(boneD, 0.032, 0.004, 0.026, 0, -0.046 - i * 0.012, 0.062 + i * 0.006, g, 0.2);
  gpGuard(g, boneD, -0.030, 0.008, { r: 0.019, round: [5, 10] });
  box(glowC, 0.005, 0.015, 0.005, 0, -0.022, 0.008, g, 0.2);
  box(boneD, 0.012, 0.010, 0.060, 0, 0.022, 0.208);                                                                                            // the spine the ribs hang from
  for (let i = 0; i < 6; i++) box(bone, 0.016, 0.012, 0.012, 0, 0.026, 0.150 + i * 0.026, g, 0, 0, 0.1 * (i % 2 ? 1 : -1));
  for (let i = 0; i < 5; i++) {
    const R = 0.052 - i * 0.0042, r = new THREE.Mesh(new THREE.TorusGeometry(R, 0.0068 - i * 0.0004, 5, 14, Math.PI * 1.12), i % 2 ? boneD : bone);
    r.rotation.z = Math.PI - 0.06 * Math.PI; r.position.set(0, 0.020, 0.138 + i * 0.034); g.add(r);
  }
  gpCyl(g, boneD, 0.030, 0.030, 0.012, 8, 0, -0.012, 0.296); coral(0.020, -0.030, 0.270, 4, coralB);
  const forend = gpPart(g, 'main', () => {
    for (let i = 0; i < 4; i++) { gpCyl(g, i % 2 ? bone : boneD, 0.020, 0.020, 0.018, 8, 0, 0.000, -0.112 - i * 0.026); gpBox(g, boneD, 0.010, 0.012, 0.012, 0, 0.018, -0.112 - i * 0.026); }
    [-0.016, 0.016].forEach(x => gpBox(g, boneD, 0.004, 0.006, 0.120, x, -0.014, -0.060));
  });
  // ── The gullet on the loading port: two jaws that open for a shell and swallow it ──
  const gul = new THREE.Group(); gul.position.set(-0.036, -0.006, 0.030); g.add(gul);
  const jawU = new THREE.Group(), jawL = new THREE.Group(); gul.add(jawU, jawL);
  box(bone, 0.034, 0.005, 0.030, -0.017, 0.002, 0, jawU); box(bone, 0.034, 0.005, 0.030, -0.017, -0.002, 0, jawL);
  for (let i = 0; i < 4; i++) { gpCyl(jawU, bone, 0.0026, 0.0003, 0.011, 4, -0.006 - i * 0.008, -0.005, -0.009 + (i % 2) * 0.018, 0, 0); gpCyl(jawL, bone, 0.0026, 0.0003, 0.011, 4, -0.006 - i * 0.008, 0.005, 0.009 - (i % 2) * 0.018, Math.PI, 0); }
  const throat = gpBall(gul, glowC, 0.008, 0.001, 0, 0, 6, 5); throat.scale.setScalar(0.01);
  const shell = new THREE.Group(); shell.visible = false; g.add(shell);
  gpCyl(shell, new THREE.MeshPhongMaterial({ color: 0xb02a2a, shininess: 50, flatShading: true }), 0.0082, 0.0082, 0.030, 8, 0, 0, 0, 0, Math.PI / 2);
  gpCyl(shell, new THREE.MeshPhongMaterial({ color: 0xc89a3c, shininess: 120, flatShading: true }), 0.0086, 0.0086, 0.010, 8, 0.016, 0, 0, 0, Math.PI / 2);
  // ── Fins: thin, translucent, waving ──
  const finShape = new THREE.Shape(); finShape.moveTo(0, 0); finShape.lineTo(0.052, 0.030); finShape.lineTo(0.066, 0.000); finShape.lineTo(0.050, -0.034); finShape.closePath();
  const fins = [-1, 1].map(sd => { const f = gpMesh(g, new THREE.ShapeGeometry(finShape), addGlow(0x6af0ff, 0.26), sd * 0.030, 0.006, 0.090, 0, sd * Math.PI / 2 + sd * 0.3); f._sd = sd; return f; });
  const dorsal = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.040, 0.034), new THREE.Vector2(0.050, 0), new THREE.Vector2(0.026, -0.006)])), addGlow(0x6af0ff, 0.22));
  dorsal.position.set(0, 0.056, 0.100); dorsal.rotation.set(0, Math.PI / 2, 0); g.add(dorsal);
  const flash = gpFlashBall(0x7ffff0, 0.030); flash.position.set(0, 0.020, -0.376); g.add(flash); flash.visible = false;
  g._flash = flash; g._kickZ = 0.025; g._greebled = true; g._handDetailed = true;
  gpFlatFaces(g);
  // ── Motion ──
  const S = { shot: 0, open: 0, threat: 0, lure: 0, eye: 0, look: 0, gape: 0, gulp: 0 };
  const tmp = new THREE.Vector3();
  const layTeeth = (open, chatter, now) => {
    for (const t of teeth) {
      const ang = 0.95 * open + chatter * (0.16 + 0.12 * Math.sin(t.ph)) * Math.sin(now * 62 + t.ph * 1.9);
      tmp.set(0, 0, -Math.cos(ang)).addScaledVector(t.r, Math.sin(ang)).normalize();
      t.pv.quaternion.setFromUnitVectors(FWD, tmp);
    }
  };
  const layTend = (T, now, k, ph) => { T.joints.forEach((j, i) => { j.rotation.x = T.curl * k + Math.sin(now * 1.3 + i * 0.55 + ph) * 0.10 * k; j.rotation.z = Math.sin(now * 0.9 + i * 0.4 + ph * 2) * 0.08 * k; }); };
  const reset = () => {
    Object.assign(S, { shot: 0, open: 0, threat: 0, lure: 0, eye: 0, look: 0, gape: 0, gulp: 0 });
    layTeeth(0, 0, 0); jawU.rotation.z = 0; jawL.rotation.z = 0; shell.visible = false; throat.scale.setScalar(0.01);
    lure.root.visible = false; eyeG.visible = false; eyeG.scale.setScalar(0.01); lidU.position.y = 0.0042; lidL.position.y = -0.0042; mouths[0].g.scale.setScalar(1.45);
    lidU.visible = lidL.visible = true;
  };
  g._calm = reset;
  g._steamShot = () => { S.shot = 1; flash.material.color.setHex(Math.random() < 0.5 ? 0x7ffff0 : 0xe8fff8); };
  g._S = S; g._teeth = teeth; g._mouths = mouths; g._jawU = jawU; g._jawL = jawL; g._shell = shell; g._lure = lure; g._eye = eyeG; g._lids = [lidU, lidL]; g._tends = tends; g._fins = fins; g._throat = throat;
  g._tick = (dt, now, assembling) => {
    if (assembling) { reset(); return; }
    const { inspecting, reloading, t: T } = gunBusy(g, 2600, 3000);
    S.shot = Math.max(0, S.shot - dt / 0.14);
    const threat = _abyssNearby(now);
    S.threat += (threat - S.threat) * Math.min(1, dt * 6);
    let open = S.shot > 0 ? Math.sin(Math.min(1, (1 - S.shot) * 1.6 + 0.12) * Math.PI) : 0;               // all six snap open together and shut again
    // reload: the gullet takes four shells, one after another
    let ju = 0, shellK = -1;
    if (reloading) {
      const C = 4, span = 0.80 / C, c = Math.min(C - 1, Math.floor((T - 0.10) / span)), u = (T - 0.10 - c * span) / span;
      if (T >= 0.10 && T < 0.90 && u >= 0) {
        ju = u < 0.30 ? gpSpan(0, 0.30, u) : u < 0.58 ? 1 - gpSpan(0.30, 0.58, u) * 1.0 : 0;                 // opens, then bites shut
        shellK = u < 0.58 ? u / 0.58 : -1;                                                                    // the shell slides in until the jaws close on it
        S.gulp = u > 0.55 && u < 0.85 ? Math.sin((u - 0.55) / 0.30 * Math.PI) : 0;
      } else S.gulp = 0;
    } else S.gulp = 0;
    jawU.rotation.z = -0.62 * ju; jawL.rotation.z = 0.62 * ju;
    shell.visible = shellK >= 0 && shellK < 1;
    if (shell.visible) { const e = gpSpan(0, 1, shellK); shell.position.set(-0.118 + 0.092 * e, -0.030 + 0.027 * e, 0.030); shell.rotation.z = 0.5 * (1 - e); shell.scale.setScalar(1 - 0.0 * e); }
    throat.scale.setScalar(0.01 + 0.9 * S.gulp);
    // inspect: a long lure grows from the skull; then the top mouth opens its eyelids on an eye that looks about
    let lureK = 0, eyeOpen = 0, gape = 0, lookA = 0;
    if (inspecting) {
      lureK = gpSpan(0.10, 0.40, T) * (1 - gpSpan(0.88, 0.99, T));
      gape = gpSpan(0.50, 0.66, T) * (1 - gpSpan(0.86, 0.96, T));
      eyeOpen = gpSpan(0.58, 0.72, T) * (1 - gpSpan(0.84, 0.94, T));
      lookA = Math.sin(T * 18) * 0.35 * eyeOpen;
    }
    // idle: tendrils sway, fins wave
    tends.forEach((t, i) => { layTend(t, now, 1, i * 1.7); const p = 0.75 + 0.25 * Math.sin(now * 2.2 + i); t.halo.scale.setScalar(p * (1 + 0.5 * S.shot)); });
    fins.forEach((f, i) => { f.rotation.x = Math.sin(now * 2.1 + i * 2) * 0.22; });
    dorsal.rotation.x = Math.sin(now * 1.7) * 0.08;
    // the long lure
    lure.root.visible = lureK > 0.01;
    if (lure.root.visible) { lure.root.scale.setScalar(Math.max(0.001, lureK)); layTend(lure, now, 1, 0.5); lure.halo.scale.setScalar((0.8 + 0.5 * Math.sin(now * 5)) * (1 + 0.6 * lureK)); }
    // the eye
    mouths[0].g.scale.setScalar(1.45 + 0.45 * gape);
    const lid = 0.0042 + 0.0120 * eyeOpen;
    lidU.position.y = lid; lidL.position.y = -lid; lidU.visible = lidL.visible = eyeOpen < 0.97;
    eyeG.visible = eyeOpen > 0.02; eyeG.scale.setScalar(0.01 + 0.99 * eyeOpen);
    eyeG.rotation.y = lookA; eyeG.rotation.x = Math.sin(T * 11) * 0.18 * eyeOpen;
    pupil.scale.set(1 + 0.5 * Math.sin(T * 25) * eyeOpen, 1 + 0.5 * Math.sin(T * 25) * eyeOpen, 0.5);
    S.lure = lureK; S.eye = eyeOpen; S.gape = gape; S.look = lookA;
    layTeeth(Math.max(open, 0.55 * gape), S.threat, now);
    S.open = open;
  };
  reset();
  g.position.set(0.12, -0.1, -0.25); return g;
}
function buildWidowmaker() {
  // 🕷️ A mechanical spider that is a crossbow: eight jointed legs folded along its sides. Aiming unfolds the front four into the bow;
  // a reload sends a little spider along the rail with the next bolt; a look walks it across the view.
  const g = new THREE.Group();
  const blk = gpPaint(0x0e0e12, 150, 0x7a4a4a);
  const dark = gpPaint(0x1c1c22, 80, 0x555555);
  const red = new THREE.MeshPhongMaterial({ color: 0xc41418, emissive: 0x3c0204, shininess: 120, specular: 0xff9a9a });
  const glow = gpGlow(0xff2a2a);
  gpPlate(g, blk, [
    [-0.250,0.004],[-0.240,0.020],[0.040,0.022],[0.070,0.014],[0.140,0.016],
    [0.176,-0.004],[0.170,-0.038],[0.096,-0.042],[0.062,-0.030],[0.030,-0.086],
    [-0.004,-0.088],[0.004,-0.030],[-0.238,-0.014],
  ], 0.034, 0);
  gpBox(g, dark, 0.026, 0.010, 0.330, 0, 0.026, -0.090);                       // flight rail
  gpBox(g, red, 0.008, 0.006, 0.330, 0, 0.030, -0.090);                        // red groove
  gpBox(g, blk, 0.054, 0.032, 0.060, 0, 0.016, -0.236);                        // the carapace the front legs hang from
  gpBox(g, red, 0.010, 0.006, 0.052, 0, 0.034, -0.236);
  for (const x of [-0.016, -0.006, 0.006, 0.016]) gpBox(g, glow, 0.006, 0.006, 0.004, x, 0.024, -0.268);     // a row of eyes
  for (const x of [-0.021, 0.021]) gpBox(g, glow, 0.008, 0.010, 0.004, x, 0.014, -0.267);
  gpBox(g, red, 0.014, 0.003, 0.014, 0, 0.0235, -0.150, 0, Math.PI / 4, 0);   // the hourglass on the back: two diamonds
  gpBox(g, red, 0.008, 0.003, 0.008, 0, 0.0235, -0.128, 0, Math.PI / 4, 0);
  gpBox(g, red, 0.008, 0.003, 0.008, 0, 0.0235, -0.172, 0, Math.PI / 4, 0);
  const bolt = new THREE.Group(); bolt.position.set(0, 0.034, -0.126); g.add(bolt);
  gpCyl(bolt, dark, 0.0038, 0.0038, 0.180, 8, 0, 0, 0);
  gpCyl(bolt, red, 0.0075, 0.0028, 0.026, 6, 0, 0, -0.100);                    // broadhead
  [0, 1, 2].forEach(i => gpBox(bolt, red, 0.0035, 0.012, 0.020, 0, 0, 0.084, (i * Math.PI * 2) / 3));
  g._bolt = bolt;
  gpOptic(g, 0, 0.060, 0.010, 0.075, 0.012, 0.038);
  gpBox(g, dark, 0.025, 0.004, 0.018, 0, 0.040, 0.010);
  gpPlate(g, blk, [[0.036,-0.028],[0.058,-0.048],[0.060,-0.096],[0.036,-0.104],[0.020,-0.056],[0.018,-0.032]], 0.028, 0);
  gpTrigger(g, dark, red, -0.032, -0.004, { r: 0.018, wire: 0.0032, h: 0.014, up: 0.008 });
  gpBox(g, blk, 0.024, 0.044, 0.030, 0, -0.026, -0.152);
  gpDone(g, { muzzle: [0.034, -0.272], kick: 0.006 });
  // The eight legs. Each is three segments on hinges: root (yaw + lift), j2, j3. Angles are for the right side; the left side mirrors them.
  const LEN = [0.075, 0.080, 0.072], LEN_BOW = [0.092, 0.094, 0.084], ATTACH = [-0.240, -0.214, -0.112, -0.062];     // (the front pair are longer and heavier: they are the bow's limbs)
  const legs = [];
  const seg = (parent, len, w) => { const m = gpMesh(parent, new THREE.BoxGeometry(len, w, w), blk, len / 2); return m; };
  const knob = (parent, r) => { const k = gpBall(parent, red, r, 0, 0, 0); return k; };
  for (const sd of [1, -1]) for (let row = 0; row < 4; row++) {
    const root = new THREE.Group(), j2 = new THREE.Group(), j3 = new THREE.Group();
    root.position.set(sd * 0.030, 0.016, ATTACH[row]);
    const LR = row === 0 ? LEN_BOW : LEN, thick = row === 0 ? 1.4 : 1;
    seg(root, LR[0], 0.013 * thick); knob(root, 0.0105);
    j2.position.x = LR[0]; root.add(j2); seg(j2, LR[1], 0.011 * thick); knob(j2, 0.0085);
    j3.position.x = LR[1]; j2.add(j3); seg(j3, LR[2], 0.0085 * thick); knob(j3, 0.007);
    gpMesh(j3, new THREE.ConeGeometry(0.0055, 0.022, 6), red, LR[2] + 0.008, 0, 0, 0, 0, -Math.PI / 2);
    g.add(root); legs.push({ root, j2, j3, sd, row, LR, p: null });
  }
  //            yaw    turn2  turn3  lift1  lift2  lift3
  const FOLD = [[0.12, 0.46, 0.88, 0.00, 0.00, 0.00], [-1.50, 2.9, -2.9, 0.10, 0.40, -0.40], [-1.55, 2.9, -2.9, 0.04, 0.35, -0.35], [-1.60, 2.9, -2.9, 0.10, 0.40, -0.40]];
  const AIM  = [[0.10, 0.50, 0.95, 0.00, 0.00, 0.00], [0.00, 0.58, 0.85, 0.12, 0.00, 0.00], [-0.55, -0.45, 0.80, 0.12, 0.25, -0.85], [-0.85, -0.40, 0.75, 0.16, 0.25, -0.85]];
  const CRAWL = [[0.50, 0.45, 0.70, 0.25, 0.20, -0.90], [0.10, 0.45, 0.60, 0.25, 0.20, -0.90], [-0.40, -0.35, 0.60, 0.25, 0.20, -0.90], [-0.80, -0.40, 0.60, 0.25, 0.20, -0.90]];
  const apply = (L, p) => {
    L.root.rotation.set(0, L.sd > 0 ? p[0] : Math.PI - p[0], p[3]);
    L.j2.rotation.set(0, L.sd > 0 ? p[1] : -p[1], p[4]);
    L.j3.rotation.set(0, L.sd > 0 ? p[2] : -p[2], p[5]);
    L.p = p;
  };
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  legs.forEach(L => apply(L, FOLD[L.row]));
  // The string: from the tip of each front limb back to the latch -- a V that goes straight, snapping forward, when the bolt leaves. This and the limbs are what make it a crossbow.
  const stringMat = gpGlow(0xff3a3a);
  const strings = [0, 1].map(() => { const m = gpMesh(g, new THREE.BoxGeometry(0.0035, 0.0035, 1), stringMat); return m; });
  const NOCK = new THREE.Vector3(0, 0.034, -0.045);
  const tipOf = L => {
    const p = L.p, lr = L.LR, a1 = p[0], a2 = p[0] + p[1], a3 = a2 + p[2];
    const dx = lr[0] * Math.cos(a1) + lr[1] * Math.cos(a2) + lr[2] * Math.cos(a3);
    const dz = -(lr[0] * Math.sin(a1) + lr[1] * Math.sin(a2) + lr[2] * Math.sin(a3));
    return new THREE.Vector3(L.root.position.x + L.sd * dx, 0.026, L.root.position.z + dz);
  };
  const frontLegs = legs.filter(L => L.row === 0);
  const placeString = snap => {
    frontLegs.forEach((L, i) => {
      const a = tipOf(L), b = new THREE.Vector3(0, NOCK.y, NOCK.z + (a.z - NOCK.z) * Math.min(1, snap * 1.5)), d = b.clone().sub(a);
      strings[i].position.copy(a).addScaledVector(d, 0.5); strings[i].scale.z = Math.max(0.001, d.length());
      strings[i].rotation.set(0, Math.atan2(d.x, d.z), 0);
    });
  };
  placeString(0);
  // The little spider that brings the next bolt.
  const crawler = new THREE.Group(); crawler.visible = false; g.add(crawler);
  gpBall(crawler, blk, 0.010, 0, 0, 0).scale.set(1, 0.7, 1.4);
  gpBall(crawler, glow, 0.0035, 0, 0.004, -0.012, 6, 5);
  const cLegs = [];
  for (const sd of [1, -1]) for (let i = 0; i < 3; i++) {
    const l = gpMesh(crawler, new THREE.BoxGeometry(0.022, 0.0025, 0.0025), red, sd * 0.012, -0.002, (i - 1) * 0.008); cLegs.push({ l, sd, i });
  }
  const cBolt = new THREE.Group(); cBolt.position.y = 0.012; crawler.add(cBolt);
  gpCyl(cBolt, dark, 0.0030, 0.0030, 0.130, 6, 0, 0, 0); gpCyl(cBolt, red, 0.0055, 0.0022, 0.020, 6, 0, 0, -0.075);
  let aimK = 0, fireK = 0, boltOut = false, wasReloading = false;
  const calm = () => {
    legs.forEach(L => apply(L, FOLD[L.row])); placeString(0);
    crawler.visible = false; bolt.visible = true; aimK = 0; fireK = 0; boltOut = false; wasReloading = false;
  };
  g._calm = calm; g._legs = legs; g._crawler = crawler; g._string = strings;
  g._steamShot = () => { fireK = 1; boltOut = true; bolt.visible = false; };     // the muzzle-blast hook: the front legs snap in as the bolt goes
  g._tick = (dt, now, assembling) => {
    if (assembling) { calm(); return; }
    const inspecting = !!(g._inspectMode && g._reloadStart), reloading = !!(g._reloadStart && !g._inspectMode);
    aimK += ((isADS ? 1 : 0) - aimK) * Math.min(1, dt * 7);
    fireK = Math.max(0, fireK - dt / 0.18);
    let crawl = 0, phase = now * 14;
    if (inspecting) { const t = Math.min(1, (Date.now() - g._reloadStart) / (g._reloadDur || 2400)); crawl = gpSpan(0.14, 0.26, t) * (1 - gpSpan(0.80, 0.92, t)); }
    const snap = fireK * fireK;
    for (const L of legs) {
      let p = mix(FOLD[L.row], AIM[L.row], aimK);
      if (crawl > 0) {
        p = mix(p, CRAWL[L.row], crawl);
        const w = Math.sin(phase + (L.row + (L.sd > 0 ? 0 : 2)) * 1.6);       // a walk: alternate legs lift and swing
        p = p.slice(); p[0] += 0.20 * w * crawl; p[4] += 0.22 * Math.max(0, w) * crawl;
      }
      if (L.row === 0 && snap > 0) { p = p.slice(); p[0] -= 0.30 * snap; p[2] += 0.90 * snap; }     // the limbs snap in
      apply(L, p);
    }
    placeString(snap);
    if (reloading) {                                                            // the crawler walks the bolt along the rail
      if (!wasReloading) { wasReloading = true; bolt.visible = false; }
      const t = Math.min(1, (Date.now() - g._reloadStart) / (g._reloadDur || 1200));
      const run = gpSpan(0.08, 0.62, t);
      crawler.visible = t > 0.06 && t < 0.82;
      crawler.position.set(0, 0.052, 0.17 - run * 0.30);
      const out = gpSpan(0.62, 0.82, t);
      crawler.scale.setScalar(Math.max(0.01, 1 - out)); cBolt.visible = t < 0.62;
      cLegs.forEach(c => { c.l.rotation.y = Math.sin(now * 30 + c.i * 2 + (c.sd > 0 ? 0 : 3)) * 0.5; });
      if (t >= 0.62) { bolt.visible = true; boltOut = false; }
    } else if (wasReloading) { wasReloading = false; crawler.visible = false; bolt.visible = true; boltOut = false; }
  };
  return g;
}

function buildGravitysEnd() {
  // 🪐 Two black crescents round a tiny black hole over your hand, violet rings, a glowing tether for a string.
  // Aiming makes one great ring of them; a shot stretches the hole back and flings the arms out; a look lets the hole swallow the bow. The arrow itself is the stock one.
  const g = new THREE.Group();
  const metal = gpPaint(0x0c0c12, 150, 0x6a4aa0, { flatShading: true });
  const edge = gpPaint(0x2a1c44, 90, 0x9a7ad0, { flatShading: true });
  const violet = gpGlow(0x9a4aff);
  const addGlow = (c, o) => gpLight(c, o, { side: THREE.DoubleSide });
  const C = new THREE.Vector3(0, 0.050, 0.100);                                    // the black hole
  // A low-poly riser and the same grip as the plain Bow, so the hands sit where they always did.
  gpPlate(g, metal, [[0.052,0.034],[0.030,0.046],[0.008,0.016],[0.006,-0.016],[0.030,-0.046],[0.052,-0.034],[0.042,0.000]], 0.022, 0);
  gpBox(g, edge, 0.020, 0.018, 0.070, 0, 0.000, -0.030);
  gpPlate(g, metal, [[0.062,-0.006],[0.086,-0.020],[0.088,-0.084],[0.060,-0.096],[0.040,-0.046],[0.038,-0.010]], 0.030, 0);
  gpTrigger(g, edge, violet, -0.016, 0.046, { r: 0.019, wire: 0.0034, round: [4, 8], h: 0.015, up: 0.008 });
  // The arrow: dark shaft, a dark head, violet rings round it and violet fins.
  const arrow = new THREE.Group(); g.add(arrow);
  gpCyl(arrow, metal, 0.0045, 0.0045, 0.300, 6, 0, 0, -0.056);
  gpCyl(arrow, edge, 0.0150, 0.0020, 0.036, 6, 0, 0, -0.222);
  for (const z of [-0.080, -0.120, -0.160]) gpRing(arrow, addGlow(0x9a4aff, 0.85), 0.014, 0.0016, [4, 10], 0, 0, z);
  for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; gpBox(arrow, violet, 0.003, 0.022, 0.026, Math.cos(a) * 0.010, Math.sin(a) * 0.010, 0.084, 0, 0, a); }
  const pullables = g.children.slice();                                            // everything above is what the hole swallows in the inspect
  // The two arms, as segments laid on a ring that stands in the plane of the bow (turned to face you when you aim).
  const ring = new THREE.Group(); ring.position.copy(C); g.add(ring);
  const N = 6, arms = [0, 1].map(a => {
    const segs = [];
    for (let i = 0; i < N; i++) {
      const m = gpMesh(ring, new THREE.BoxGeometry(1, 1, 1), i % 2 ? metal : edge);
      segs.push({ m, u: -1 + (2 * i + 1) / N });
    }
    const rune = gpMesh(ring, new THREE.BoxGeometry(0.004, 0.012, 0.012), violet);
    return { segs, rune };
  });
  // The black hole: a low-poly core, a faint shell, rings at different tilts, three flat lensing rings facing you, a flash.
  const bh = new THREE.Group(); bh.position.copy(C); g.add(bh);
  bh.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.026, 1), gpGlow(0x000000)));
  bh.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.038, 0), addGlow(0x7a3aff, 0.20)));
  const orbit = [[0.052, 0x9a4aff, 0.2, 0.0], [0.068, 0xd05aff, -0.9, 1.1], [0.086, 0x6a3aff, 0.7, 2.0]].map(([r, c, tilt, ph]) => {
    const t = gpRing(bh, addGlow(c, 0.9), r, 0.0024, [4, 16], 0, 0, 0); t.userData = { tilt, ph, spd: 1.4 + r * 8 }; return t;
  });
  const lens = [0.09, 0.125, 0.165].map(r => { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.003, 20), addGlow(0x9a4aff, 0.22)); m.position.copy(C); g.add(m); return m; });
  const flare = new THREE.Mesh(new THREE.IcosahedronGeometry(0.02, 1), gpGlow(0xffffff, 0, { depthWrite: false }));
  flare.position.copy(C); flare.visible = false; g.add(flare);
  const shock = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.004, 4, 18), addGlow(0xe8d0ff, 0)); shock.position.copy(C); shock.visible = false; g.add(shock);
  const tether = gpMesh(g, new THREE.BoxGeometry(0.0036, 0.0036, 1), addGlow(0xb06aff, 0.85));
  const flash = gpFlashBall(0xb06aff, 0.026); flash.position.set(0, 0, -0.230); g.add(flash); flash.visible = false;
  g._flash = flash; g._kickZ = 0.012; g._greebled = true; g._handDetailed = true;
  // ── Motion ───────────────────────────────────────────────────────────────
  const S = { aimK: 0, half: 0.85, R: 0.15, tilt: 0, spin: 0, pull: 0, bhz: 1, bhxy: 1, rc: 0, tether: 0.12 };
  const homes = new Map();
  let fireAge = 9, arrowOut = false, wasReloading = false, t0 = 0;
  const layArms = () => {
    ring.rotation.set(S.tiltX || 0, S.tilt, 0);
    arms.forEach((arm, a) => {
      const base = a * Math.PI + S.spin;
      arm.segs.forEach(({ m, u }) => {
        const phi = base + u * S.half, w = (0.034 * (1 - Math.pow(Math.abs(u), 1.6)) + 0.010) * (1 - S.pull * 0.9);
        m.position.set(0, S.R * Math.cos(phi), S.R * Math.sin(phi)); m.rotation.set(phi, 0, 0);
        m.scale.set(0.011, Math.max(0.001, w), Math.max(0.001, S.R * 2 * S.half / N * 1.12));
      });
      arm.rune.position.set(0.0, S.R * Math.cos(base) * 0.995, S.R * Math.sin(base) * 0.995); arm.rune.rotation.x = base; arm.rune.scale.setScalar(Math.max(0.001, 1 - S.pull));
    });
  };
  const layBH = () => {
    bh.scale.set(S.bhxy, S.bhxy, S.bhz);
    tether.position.set(0, C.y - 0.020, C.z + S.tether / 2 + 0.01); tether.scale.z = Math.max(0.01, S.tether); tether.rotation.x = 0.16;
  };
  const reset = () => {
    Object.assign(S, { half: 0.85, R: 0.15, tilt: 0, tiltX: 0, spin: 0, pull: 0, bhz: 1, bhxy: 1, rc: 0, tether: 0.12 });
    for (const c of pullables) { const h = homes.get(c); if (h) { c.position.copy(h.p); c.scale.copy(h.s); c.visible = h.v; } }
    flare.visible = false; shock.visible = false; fireAge = 9; if (!arrowOut) arrow.visible = true;
    layArms(); layBH();
  };
  g._calm = () => { S.aimK = 0; arrowOut = false; arrow.visible = true; reset(); };
  g._steamShot = () => { fireAge = 0; arrowOut = true; arrow.visible = false; };
  g._arms = arms; g._S = S; g._pullables = pullables; g._bh = bh; g._flare = flare; g._arrow = arrow; g._ring = ring;
  g._tick = (dt, now, assembling) => {
    if (assembling) { g._calm(); return; }
    if (!homes.size) for (const c of pullables) homes.set(c, { p: c.position.clone(), s: c.scale.clone(), v: c.visible });
    const inspecting = !!(g._inspectMode && g._reloadStart), reloading = !!(g._reloadStart && !g._inspectMode);
    S.aimK += ((isADS && !inspecting ? 1 : 0) - S.aimK) * Math.min(1, dt * 8);
    fireAge += dt;
    // aim: the arms swing round to face you and close into a ring; the hole swells (its core pulls in so it never sits in the crosshair)
    const e = fireAge;
    const rc = e < 0.08 ? e / 0.08 : Math.exp(-(e - 0.08) * 5.5);                  // the arms are flung out, then gravity brings them back
    S.rc = e < 1.2 ? rc : 0;
    let bhz = 1, bhxy = 1, tetherLen = 0.12;
    if (e < 0.12) { const k = e / 0.12; bhz = 1 + 1.6 * k; bhxy = 1 - 0.25 * k; tetherLen = 0.12 + 0.12 * k; }              // the hole is drawn back along the tether
    else if (e < 0.22) { const k = (e - 0.12) / 0.10; bhz = 2.6 * (1 - k) + 0.3 * k; bhxy = 0.75 * (1 - k) + 0.3 * k; tetherLen = 0.24 * (1 - k) + 0.12 * k; }   // and collapses to a point
    else if (e < 0.6) { const k = gpSpan(0.22, 0.6, e); bhz = 0.3 + 0.7 * k; bhxy = 0.3 + 0.7 * k; }
    const aimScale = 1 + 0.35 * S.aimK;
    S.R = (0.15 + 0.02 * S.aimK) * (1 + 0.5 * S.rc);
    S.half = (0.85 + 0.70 * S.aimK) + 0.25 * S.rc;
    S.tilt = S.aimK * Math.PI / 2; S.tiltX = 0;
    S.spin = 0; S.pull = 0;
    S.bhz = bhz * aimScale * (1 - 0.35 * S.aimK); S.bhxy = bhxy * aimScale * (1 - 0.35 * S.aimK); S.tether = tetherLen;
    if (inspecting) {
      const t = Math.min(1, (Date.now() - g._reloadStart) / (g._reloadDur || 2400));
      const detach = gpSpan(0.00, 0.10, t), orbitT = gpSpan(0.10, 0.50, t), swallow = gpSpan(0.50, 0.66, t), gone = gpSpan(0.66, 0.78, t);
      const rebuild = gpSpan(0.84, 1.00, t);
      S.pull = swallow * (1 - rebuild);                                          // drawn in, held as nothing, then thrown back out
      S.R = 0.15 * (1 + 0.35 * detach) * (1 - 0.96 * S.pull);
      S.spin = Math.PI * 2.6 * orbitT * (1 - S.pull);
      S.half = 0.85 + 0.35 * orbitT;
      S.tilt = Math.PI * 0.40 * orbitT * (1 - S.pull); S.tiltX = 0.9 * orbitT * (1 - S.pull);   // the arms lie down into a disk
      S.bhz = S.bhxy = (1 + 1.6 * swallow * (1 - gone)) * (1 - 0.85 * gone * (1 - rebuild));      // it swells as it swallows, then shrinks to a point
      flare.visible = t > 0.70 && t < 0.92;
      if (flare.visible) { const k = gpSpan(0.70, 0.78, t) + 3.2 * gpSpan(0.78, 0.84, t); flare.scale.setScalar(0.4 + k * 1.4); flare.material.opacity = 1 - gpSpan(0.84, 0.92, t); }
      shock.visible = t > 0.78 && t < 0.95;
      if (shock.visible) { const k = gpSpan(0.78, 0.95, t); shock.scale.setScalar(0.5 + 4.5 * k); shock.material.opacity = 0.9 * (1 - k); }
      for (const c of pullables) {                                              // everything on the bow is drawn into the hole, then thrown back out
        const h = homes.get(c); if (!h) continue;
        const k = S.pull, back = rebuild > 0 ? 1 + 0.12 * Math.sin(rebuild * Math.PI) : 1;
        c.position.copy(h.p).lerp(C, k); c.scale.copy(h.s).multiplyScalar(Math.max(0.001, (1 - k) * back));
        c.visible = h.v && k < 0.995;
      }
      tether.visible = S.pull < 0.6;
    } else {
      for (const c of pullables) { const h = homes.get(c); if (h) { c.position.copy(h.p); c.scale.copy(h.s); if (c !== arrow) c.visible = h.v; } }
      flare.visible = e > 0.12 && e < 0.34;
      if (flare.visible) { const k = (e - 0.12) / 0.22; flare.scale.setScalar(0.6 + 2.2 * Math.sin(Math.min(1, k * 1.4) * Math.PI)); flare.material.opacity = 1 - k; }
      shock.visible = false; tether.visible = true;
      if (reloading) { if (!wasReloading) wasReloading = true; const t = Math.min(1, (Date.now() - g._reloadStart) / (g._reloadDur || 525)); if (t > 0.55) { arrow.visible = true; arrowOut = false; } }
      else if (wasReloading) { wasReloading = false; arrow.visible = true; arrowOut = false; }
      if (!arrowOut) arrow.visible = true;
    }
    layArms(); layBH();
    orbit.forEach((o, i) => { o.rotation.set(o.userData.tilt + Math.sin(now * 0.7 + i) * 0.15, now * o.userData.spd * 0.4, o.userData.ph + now * o.userData.spd); });
    lens.forEach((m, i) => { const k = 1 + 0.10 * Math.sin(now * 1.6 + i * 1.3); m.scale.setScalar(k * (1 + 0.5 * S.aimK) * Math.max(0.05, 1 - S.pull)); m.material.opacity = (0.16 + 0.22 * S.aimK) * (1 - S.pull); });
  };
  reset();
  // You aim through the great ring, over the hole: far enough from your eye that the arms frame the view.
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.145, 0.250), front: new THREE.Vector3(0, 0.145, -0.100) };
  g.position.set(0.12, -0.1, -0.25); return g;
}

// 🃏 Throwing Knives -> HOUSE OF CARDS. Steel cards with red suits: a fan of three, the ace of spades floating above. A throw riffles the rest. The look is a shuffle: the deck
// goes up, spirals in two streams, the four aces stop in the air and snap together into one knife. CLACK.
const _cardTexs = {};
function _cardTex(kind) {                                                      // kind: 'back' or a suit letter S H C D
  return _cardTexs[kind] ||= gpPicture(128, 192, x => {
    const g = x.createLinearGradient(0, 0, 128, 192); g.addColorStop(0, '#1a1a24'); g.addColorStop(1, '#07070b');
    x.fillStyle = g; x.fillRect(0, 0, 128, 192);
    x.strokeStyle = '#b8bec8'; x.lineWidth = 7; x.strokeRect(5, 5, 118, 182);
    x.strokeStyle = '#6a707a'; x.lineWidth = 2; x.strokeRect(14, 14, 100, 164);
    if (kind === 'back') {
      x.strokeStyle = '#a01824'; x.lineWidth = 3;
      for (let i = -192; i < 192; i += 24) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 192, 192); x.stroke(); x.beginPath(); x.moveTo(i + 192, 0); x.lineTo(i, 192); x.stroke(); }
      x.fillStyle = '#ff2a3a'; x.beginPath(); x.moveTo(64, 70); x.lineTo(84, 96); x.lineTo(64, 122); x.lineTo(44, 96); x.closePath(); x.fill();
    } else {
      const sym = { S: '♠', H: '♥', C: '♣', D: '♦' }[kind] || '♠';
      x.shadowColor = '#ff2a3a'; x.shadowBlur = 14; x.fillStyle = '#ff3a48';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = 'bold 92px serif'; x.fillText(sym, 64, 100);
      x.font = 'bold 30px serif'; x.fillText('A', 26, 34); x.fillText(sym, 26, 62);
      x.save(); x.translate(102, 158); x.rotate(Math.PI); x.fillText('A', 0, 0); x.fillText(sym, 0, 28); x.restore();
    }
  });
}
const _cardMats = {};
function _cardMaterials(kind) {                                                // +x -x +y(front) -y(back) +z -z
  if (_cardMats[kind]) return _cardMats[kind];
  const edge = gpPaint(0xc4cad4, 160, 0xffffff);
  const face = new THREE.MeshPhongMaterial({ map: _cardTex(kind), shininess: 110, specular: 0x886666 });
  const back = new THREE.MeshPhongMaterial({ map: _cardTex('back'), shininess: 90 });
  return (_cardMats[kind] = [edge, edge, face, back, edge, edge]);
}
const _cardGeo = () => _cardGeo.g || (_cardGeo.g = new THREE.BoxGeometry(0.040, 0.0018, 0.064));
function _makeCard(kind) { return new THREE.Mesh(_cardGeo(), _cardMaterials(kind)); }
function buildHouseOfCards() {
  let ammo = null, extra = null, deck = null, knife = null;
  const g = _throwableHolder(gg => {
    ammo = new THREE.Group(); ammo._n = 3; gg.add(ammo);
    ['S', 'H', 'C'].forEach((k, n) => { const c = _makeCard(k); c.userData.slot = n - 1; ammo.add(c); });
    extra = _makeCard('S'); gg.add(extra);                                      // the ace that floats above the fan
    deck = new THREE.Group(); deck.visible = false; gg.add(deck);               // the whole deck, only while you inspect
    for (let i = 0; i < 12; i++) deck.add(_makeCard(i < 4 ? 'SHCD'[i] : 'back'));
    knife = new THREE.Group(); knife.visible = false; gg.add(knife);            // what the four aces become
    const steel = gpPaint(0xc4cad4, 160, 0xffffff), cord = new THREE.MeshPhongMaterial({ color: 0x23242a, shininess: 26 });
    gpMesh(knife, new THREE.BoxGeometry(0.030, 0.004, 0.130), steel, 0, 0, -0.075);
    gpMesh(knife, new THREE.ConeGeometry(0.016, 0.052, 4), steel, 0, 0, -0.164, -Math.PI / 2, 0, Math.PI / 4).scale.set(1, 1, 0.25);
    gpMesh(knife, new THREE.BoxGeometry(0.018, 0.014, 0.080), cord, 0, 0, 0.038);
    gpMesh(knife, new THREE.BoxGeometry(0.006, 0.0056, 0.100), gpGlow(0xff2a3a), 0, 0, -0.075);
  });
  g._parts = Object.assign(g._parts || {}, { ammo });
  g._greebled = true; g._handDetailed = true;
  // ── Motion ───────────────────────────────────────────────────────────────
  const slotPose = (k, lift = 0) => ({ x: k * 0.026, y: 0.040 - Math.abs(k) * 0.004 + lift, z: -0.030, ry: k * 0.36, rz: k * 0.10 });
  const homeExtra = { x: 0, y: 0.078, z: -0.046 };
  const ease = t => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const win = (t, a, b) => clamp((t - a) / (b - a));
  let shuf = { t: 9 }, inspRun = 0, beats = 0;
  const CENTER = new THREE.Vector3(-0.14, 0.10, -0.08);                          // where the four aces hang, centred in your view
  const place = (c, x, y, z, rx, ry, rz) => { c.position.set(x, y, z); c.rotation.set(rx, ry, rz); };
  const layFan = (now) => {
    ammo.children.forEach(c => {
      let a = c.userData.slot, b = a, u = 1;
      if (shuf.t < 0.30) { u = ease(shuf.t / 0.30); a = shuf.from[c.userData.slot + 1]; b = c.userData.slot; }
      const pa = slotPose(a), pb = slotPose(b), lift = 0.036 * Math.sin(Math.PI * u) * (shuf.t < 0.30 ? 1 : 0);
      const bob = 0.004 * Math.sin(now * 1.8 + c.userData.slot * 1.7);
      place(c, pa.x + (pb.x - pa.x) * u, pa.y + (pb.y - pa.y) * u + lift + bob, pa.z, shuf.t < 0.30 ? Math.sin(Math.PI * u) * 1.2 : 0, pa.ry + (pb.ry - pa.ry) * u, pa.rz + (pb.rz - pa.rz) * u);
    });
    place(extra, homeExtra.x, homeExtra.y + 0.005 * Math.sin(now * 1.5), homeExtra.z, 0.18, 0, 0.04 * Math.sin(now * 1.1));
  };
  g._calm = () => { deck.visible = false; knife.visible = false; extra.visible = true; shuf = { t: 9 }; };
  g._steamShot = () => {                                                         // a throw: the rest of the fan is shuffled into new places
    const from = []; ammo.children.forEach(c => { from[c.userData.slot + 1] = c.userData.slot; });
    ammo.children.forEach(c => { const old = c.userData.slot; c.userData.slot = old >= 1 ? -1 : old + 1; from[c.userData.slot + 1] = old; });
    shuf = { t: 0, from };
  };
  g._cards = { ammo, extra, deck, knife };
  g._tick = (dt, now, assembling) => {
    if (assembling) { g._calm(); layFan(now); return; }
    shuf.t += dt;
    const inspecting = !!(g._inspectMode && g._reloadStart);
    if (!inspecting) {
      if (deck.visible || knife.visible) { deck.visible = false; knife.visible = false; extra.visible = true; }
      inspRun = 0; layFan(now); return;
    }
    // ── The Impossible Shuffle ────────────────────────────────────────────────
    const t = clamp((Date.now() - g._reloadStart) / (g._reloadDur || 2400));
    if (inspRun !== g._reloadStart) { inspRun = g._reloadStart; beats = 0; }
    ammo.children.forEach(c => { c.visible = false; }); extra.visible = false; deck.visible = true;
    const toss = win(t, 0.00, 0.12), split = win(t, 0.12, 0.40), join = win(t, 0.40, 0.52), shoot = win(t, 0.52, 0.62), snap = win(t, 0.78, 0.88), land = win(t, 0.88, 1.00);
    const X = CENTER.x, top = 0.14;
    deck.children.forEach((c, i) => {
      const s = i / 11, stream = i % 2, th = stream * Math.PI + 4 * s + 6.5 * split;
      const r = 0.045 * split * (1 - join);
      let x = X * ease(toss) + Math.cos(th) * r;
      let y = top * ease(toss) + 0.02 * s + 0.025 * Math.sin(th * 0.5) * split * (1 - join);
      let z = -0.05 * ease(toss) + Math.sin(th) * r;
      let rx = 3 * toss * (1 - split) + 1.0 * split * (1 - join), ry = th * split * (1 - join), rz = 0.3 * Math.sin(th * 1.3) * split * (1 - join);
      y += (top + i * 0.0022 - y) * join;                                        // interleaved: one stack
      if (i < 4) {                                                                // an ace: it flies out of the deck and stays, facing you
        const tx = CENTER.x + (i - 1.5) * 0.052, ty = CENTER.y, tz = CENTER.z;
        const k = ease(shoot), hold = t >= 0.62 && t < 0.78 ? 0.004 * Math.sin(now * 3 + i) : 0;
        x += (tx - x) * k; y += (ty - y) * k + hold; z += (tz - z) * k;
        rx += (Math.PI / 2 - rx) * k; ry *= (1 - k); rz *= (1 - k);
        const s2 = ease(snap);                                                    // then the four slide together and shrink into the knife
        x += (CENTER.x - x) * s2; y += (CENTER.y - y) * s2; c.scale.setScalar(Math.max(0.001, 1 - s2 * 0.95));
        c.visible = snap < 0.97;
      } else {
        c.scale.setScalar(Math.max(0.001, 1 - ease(shoot)));
        c.visible = shoot < 0.98;
      }
      c.position.set(x, y, z); c.rotation.set(rx, ry, rz);
    });
    // the aces become one knife, which drops into your hand
    knife.visible = snap > 0.4 && land < 1;
    if (knife.visible) {
      const k = ease(win(snap, 0.4, 1)), d = ease(land);
      knife.position.set(CENTER.x * (1 - d), CENTER.y * (1 - d) + 0.02, CENTER.z * (1 - d));
      knife.rotation.set(Math.PI / 2 * (1 - d), 0, 0);                            // upright in the air, level by the time it is in your hand
      knife.scale.setScalar(Math.max(0.001, k));
    }
    if (beats < 1 && t >= 0.12) { beats = 1; _itemInspectBeat(900, 0.16); }
    if (beats < 2 && t >= 0.52) { beats = 2; _itemInspectBeat(1100, 0.22); }
    if (beats < 3 && t >= 0.80) { beats = 3; _itemInspectBeat(760, 0.34); setTimeout(() => _itemInspectBeat(1500, 0.14), 60); }     // snap
    if (beats < 4 && t >= 0.985) { beats = 4; _itemInspectBeat(520, 0.40); }                                                   // CLACK
  };
  layFan(0);
  return g;
}

function buildDonutRevolver() {
  const g = new THREE.Group();
  const M = _donutMats('strawberry');
  _donutTechChassis(g,M,.028,.034,.088,.012,.036);
  _donutOctPart(g, M.dark, 0.035, 0.006, 0.070, 0, 0.044, 0.038);  // rear sight groove
  const drum = gpPart(g, 'main', () => {
  const ring = _buildDonutRing(0.030, 0.010, 0.94, 'strawberry');
    ring.position.set(0, 0.018, -0.030);
    g.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      gpCyl(g, M.dark, 0.0048, 0.0048, 0.044, 8, Math.cos(a) * 0.020, 0.018 + Math.sin(a) * 0.020, -0.030);
    }
    gpCyl(g, M.cream, 0.0060, 0.0060, 0.052, 10, 0, 0.018, -0.030);
  }, { x: 0, y: 0.018, z: -0.030 });
  g._parts.main._chambers = 6;
  drum.userData.donutMain = true;   // the donut the equip entrance threads on
  gpPart(g, 'foldBarrel', () => {
    gpCyl(g, M.steel, 0.0105, 0.0105, 0.126, 8, 0, 0.021, -0.126);
    gpCyl(g, M.dark, 0.0060, 0.0060, 0.010, 8, 0, 0.021, -0.188);
    _donutOctPart(g, M.deep, 0.020, 0.014, 0.118, 0, 0.004, -0.122);
    _donutOctPart(g, M.cream, 0.016, 0.003, 0.080, 0, 0.036, -0.128);
    _donutOctPart(g, M.cream, 0.005, 0.012, 0.007, 0, 0.044, -0.180);
  }, {x:0,y:.018,z:-.062});
  g._parts.foldBarrel.userData.donutFold = 'barrel';
  gpPlate(g, M.grip, [[0.040,-0.006],[0.062,-0.020],[0.066,-0.096],[0.044,-0.106],[0.026,-0.052],[0.024,-0.012]], 0.028, 0);
  for (let i = 0; i < 4; i++) _donutOctPart(g, M.cream, 0.029, 0.0015, 0.020, 0, -0.030 - i * 0.018, 0.040 + i * 0.006, 0.27);
  gpGuard(g, M.steel, -0.024, 0.018, { r: 0.018, wire: 0.0034 });
  _donutOctPart(g, M.cream, 0.005, 0.014, 0.005, 0, -0.016, 0.018, 0.2);
  _donutOctPart(g, M.steel, 0.010, 0.014, 0.012, 0, 0.056, 0.076, -0.40);
  gpDone(g, { muzzle: [0.021, -0.196], kick: 0.022, held: [0.065, -0.1, -0.34] });
  _addDonutOrbit(g, 0.070, -0.040);
  return g;
}

function buildDonutKatana() {
  const g = new THREE.Group();
  const M = _donutMats('grape');
  const guard = _buildDonutRing(0.036, 0.010, 0.96, 'grape');
  guard.rotation.z = Math.PI / 2;
  guard.position.set(0, 0.006, 0.050);
  guard.userData.donutMain = true;   // the donut the equip entrance threads on
  g.add(guard);
  // Handle, guard and blade lie on one line, dipping a little toward the tip.
  const line = z => 0.006 + (z - 0.050) * 0.060;
  _donutOctPart(g, M.deep, 0.021, 0.026, 0.146, 0, line(0.127), 0.127, -0.06);
  for (let i = 0; i < 5; i++) _donutOctPart(g, M.cream, 0.0235, 0.0285, 0.006, 0, line(0.074 + i * 0.024), 0.074 + i * 0.024, -0.06);
  _donutOctPart(g, M.cream, 0.024, 0.030, 0.020, 0, line(0.204), 0.204, -0.06);
  gpPart(g, 'foldBlade', () => {
  _donutOctPart(g, M.steel, 0.012, 0.012, 0.420, 0, line(-0.152), -0.152, -0.06);
  _donutOctPart(g, M.cream, 0.013, 0.002, 0.350, 0, line(-0.185) + 0.006, -0.185, -0.06);
  _donutOctPart(g, M.dark, 0.002, 0.014, 0.370, -0.007, line(-0.175), -0.175, -0.06);
  for (let i = 0; i < 14; i++) {
    gpMesh(g, new THREE.BoxGeometry(0.005, 0.001, 0.010), M.glaze, i % 2 ? 0.003 : -0.003, line(-0.025 - i * 0.023) + 0.0074, -0.025 - i * 0.023, -0.06, 0, (i % 3 - 1) * 0.7);   // an ordinary piece (no eqFx) so it flies in with the blade instead of hanging in mid-air
  }
  gpMesh(g, new THREE.ConeGeometry(0.015, 0.046, 8), M.steel, 0, line(-0.383), -0.383, -Math.PI / 2 - 0.06);
  }, {x:0,y:.006,z:.050});
  g._parts.foldBlade.userData.donutFold = 'blade';
  _addDonutOrbit(g, 0.082, -0.135);
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.10, -0.12, -0.20); return g;
}

function _donutTechChassis(g, M, width, height, length, y, z) {
  g.userData.donutReceiverWidth = width;
  for (let section=0;section<3;section++) {
    const center=z+(section-1)*length*.34;
    const span=length*(section===1 ? .36 : .32);
    const pivot=section===0 ? z-length*.18 : section===2 ? z+length*.18 : center;
    const part=gpPart(g,'techReceiver'+section,()=>{
      // An open truss: the two side windows expose a coil and its actuator rail.
      for(const side of [-1,1]) {
        for(const top of [-1,1])_donutOctPart(g,M.deep,.004,.005,span,side*width*.44,y+top*height*.42,center);
        for(const end of [-1,1])_donutOctPart(g,M.steel,.004,height,.008,side*width*.44,y,center+end*(span*.5-.004));
        _donutOctPart(g,M.deep,.003,height*.5,span*.24,side*width*.49,y,center);
        for(let i=0;i<3;i++)_donutOctPart(g,M.cream,.004,.0015,span*.12,side*width*.50,y-height*.12+i*height*.12,center);
      }
      gpCyl(g,M.steel,height*.14,height*.14,span,12,0,y,center);
      for(let i=0;i<6;i++)gpCyl(g,M.glaze,height*.23,height*.23,.002,12,0,y,center-span*.36+i*span*.144);
      for(const side of [-1,1])_donutOctPart(g,M.cream,.002,.002,span,side*width*.27,y+height*.30,center);
      _donutOctPart(g,M.dark,width*.50,.005,span,0,y-height*.43,center);
    },{x:0,y,z:pivot});
    if(section!==1)part.userData.donutFold=section===0?'receiverFront':'receiverRear';
  }
}

function buildDonutClassicGun(kind = 'rifle', flavor = 'strawberry') {
  const g = new THREE.Group();
  const M = _donutMats(flavor);
  const cfg = {
    rifle:   { body:[0.050,0.074,0.300,0,0.014,-0.030], barrel:[0.010,0.190,-0.255], stock:true,  mag:true,  ring:[0.038,0.011,0,0.019,-0.040], orbit:[0.078,-0.055], flash:-0.360 },
    smg:     { body:[0.050,0.064,0.180,0,0.012,-0.040], barrel:[0.010,0.105,-0.180], stock:false, mag:true,  ring:[0.032,0.010,0,0.018,-0.048], orbit:[0.068,-0.040], flash:-0.245 },
    pistol:  { body:[0.048,0.052,0.150,0,0.018,-0.060], barrel:[0.010,0.100,-0.165], stock:false, mag:false, ring:[0.028,0.009,0,0.020,-0.050], orbit:[0.060,-0.035], flash:-0.225 },
    shotgun: { body:[0.056,0.070,0.260,0,0.012,-0.060], barrel:[0.014,0.220,-0.250], stock:true,  mag:false, ring:[0.040,0.012,0,0.019,-0.065], orbit:[0.080,-0.060], flash:-0.370 },
    sniper:  { body:[0.048,0.068,0.360,0,0.016,-0.050], barrel:[0.008,0.320,-0.350], stock:true,  mag:true,  ring:[0.036,0.010,0,0.020,-0.070], orbit:[0.082,-0.080], flash:-0.525 },
    launcher:{ body:[0.086,0.086,0.360,0,0.016,-0.100], barrel:[0.034,0.200,-0.280], stock:false, mag:false, ring:[0.050,0.014,0,0.016,-0.100], orbit:[0.090,-0.100], flash:-0.400 },
    heavy:   { body:[0.076,0.090,0.340,0,0.016,-0.070], barrel:[0.016,0.300,-0.330], stock:true,  mag:true,  ring:[0.044,0.013,0,0.020,-0.075], orbit:[0.090,-0.075], flash:-0.500 },
  }[kind] || {};
  const [ow,oh,bd,bx,by,bz] = cfg.body;
  const bw = ow * .72, bh = oh * .55;
  const [br, bl, bz2] = cfg.barrel;
  _donutTechChassis(g,M,bw,bh,bd,by,bz);
  _donutOctPart(g,M.dark,bw*.65,.012,bd*.22,bx,by-bh*.55-.004,bz);
  gpPart(g, 'foldBarrel', () => {
  gpCyl(g, M.steel, br, br, bl, 16, 0, by + bh * 0.03, bz2);
  gpCyl(g, M.dark, br * 0.58, br * 0.58, 0.016, 8, 0, by + bh * 0.03, bz2 - bl * 0.52 - 0.008);
  if (kind === 'launcher') {
    gpCyl(g, M.steel, 0.039, 0.028, 0.060, 16, 0, by + 0.002, bz2 - bl * 0.54);
    gpCyl(g, M.dark, 0.033, 0.033, 0.016, 16, 0, by + 0.002, bz2 + bl * 0.50);
  }
  }, {x:0,y:by,z:bz2+bl*.5});
  g._parts.foldBarrel.userData.donutFold = 'barrel';
  if (cfg.stock) {
    gpPart(g, 'foldStock', () => {
    _donutOctPart(g, M.steel, bw * .55, .008, .140, 0, by+.008, bz+bd*.58);
    _donutOctPart(g, M.dark, bw * .55, .008, .140, 0, by-.016, bz+bd*.58);
    _donutOctPart(g, M.grip, bw * .8, .038, .018, 0, by-.004, bz+bd*.58+.065);
    _donutOctPart(g, M.cream, bw * .25, .002, .110, 0, by+.013, bz+bd*.58);
    }, {x:0,y:by,z:bz+bd*.42});
    g._parts.foldStock.userData.donutFold = 'stock';
  }
  gpPart(g, 'foldGrip', () => {
  gpPlate(g, M.grip, [[0.020,-0.014],[0.044,-0.028],[0.050,-0.102],[0.028,-0.112],[0.010,-0.070],[0.006,-0.020]], 0.027, 0);
  }, {x:0,y:-.014,z:.020});
  g._parts.foldGrip.userData.donutFold = 'grip';
  if (cfg.mag) {
    gpPart(g, 'magazine', () => {
      _donutOctPart(g, M.deep, 0.025, 0.095, 0.032, 0, -0.060, bz + bd * 0.04, -0.16);
      _donutOctPart(g, M.cream, 0.027, 0.004, 0.034, 0, -0.110, bz + bd * 0.045, -0.16);
      _donutOctPart(g, M.glaze, .026, .002, .026, 0, -.060, bz+bd*.04);
    }, {x:0,y:-.012,z:bz+bd*.04});
    g._parts.magazine.userData.donutFold = 'grip';
  }
  gpRing(g, M.steel, 0.019, 0.0038, [6, 12, Math.PI * 1.05], 0, -0.032, bz + bd * 0.22, 0, Math.PI/2, -0.4);
  _donutOctPart(g, M.steel, 0.006, 0.018, 0.006, 0, -0.023, bz + bd * 0.22, 0.2);
  const ring = _buildDonutRing(cfg.ring[0] * .85, cfg.ring[1], 0.94, flavor);
  ring.position.set(cfg.ring[2], cfg.ring[3], cfg.ring[4]);
  ring.userData.donutMain = true;
  g.add(ring);
  _addDonutOrbit(g, cfg.orbit[0], cfg.orbit[1]);
  return gpDone(g, { muzzle: [by + bh * 0.03, cfg.flash], kick: kind === 'launcher' ? 0.030 : 0.016, held: [0.065, -0.1, -0.36] });
}
function buildDonutAK20() { return buildDonutClassicGun('rifle', 'blueberry'); }
function buildDonutRPG() {
  // 🍩 The RPG-7 from a bakery: raspberry tube, mint warhead, chocolate grips, a sleeve of cruller dough with sprinkles.
  const g = buildRPGDefault();
  const paint = (color, rough = .34, metal = .30) => { const m = gpFinish(color, rough, metal, 'steel'); m.flatShading = true; return m; };
  const frost = paint(0xf0559c), cream = paint(0xffe3c4), choc = paint(0x5a3220, .55, .05), cocoa = paint(0x2c180e, .65, .05),
    vanilla = paint(0xfff0dc, .50, .05), mint = paint(0x74dcc0), dough = paint(0xe0a45c, .55, .06), toast = paint(0xb9783a, .60, .05);
  const swap = { 0x5b6040: mint, 0x474b32: vanilla, 0x2d3036: frost, 0x41454c: cream, 0x8e4526: dough, 0x6d321c: toast,
    0x33261f: choc, 0x211812: cocoa, 0x42464c: choc, 0x83868b: cream, 0x161719: cocoa };
  g.traverse(o => { if (o.isMesh && o.material?.color && o.material.visible !== false) o.material = swap[o.material.color.getHex()] || o.material; });
  const sprinkles = [0xff4fa8, 0x5fd8ff, 0xffffff, 0x8dff8a, 0xb48cff].map(c => gpGlow(c));
  const sleeve = [[0.078, 0.0282], [0.100, 0.0312], [0.122, 0.0310], [0.152, 0.0256], [0.186, 0.0252], [0.230, 0.0256]];
  for (let i = 0; i < 48; i++) {
    const a = (i * 2.39996) % (Math.PI * 2), z = 0.090 + ((i * 0.754878) % 1) * 0.132;
    if (z > 0.178 && z < 0.194) continue;                                                           // the clamp
    const k = Math.max(1, sleeve.findIndex(p => p[0] >= z)), [z0, r0] = sleeve[k - 1], [z1, r1] = sleeve[k];
    const r = r0 + (r1 - r0) * (z - z0) / (z1 - z0) + 0.0006;
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.0022, 0.0018, 0.0074), sprinkles[i % sprinkles.length]);
    s.position.set(Math.cos(a) * r, 0.010 + Math.sin(a) * r, z); s.rotation.set(0, 0, a - Math.PI / 2); s.rotateY((i * 1.7) % Math.PI);
    s.userData.sprinkle = true; g.add(s);
  }
  // Ten pieces for the entrance: 0 tube, 1 warhead, 2 front sight, 3 rear sight, 4 optic rail, 5 trigger and front grip,
  // 6 rear grip, 7 dough sleeve, 8 nozzle, 9 the sprinkles.
  g.updateMatrixWorld(true);
  const mid = new THREE.Vector3(), box = new THREE.Box3();
  for (const c of g.children) {
    if (c === g._flash) continue;
    box.setFromObject(c).getCenter(mid).sub(g.position);
    c.userData.eqGroup = c.userData.sprinkle ? 9 : c.userData.warhead ? 1 : mid.x < -0.025 ? 4 : mid.z > 0.239 ? 8
      : mid.y > 0.032 && mid.z < -0.2 ? 2 : mid.y > 0.032 && mid.z < 0.07 ? 3 : mid.z >= 0.072 ? 7
      : mid.y < -0.003 ? (mid.z < 0.018 ? 5 : 6) : 0;
  }
  return g;
}
function buildDonutMachinePistol() { return buildDonutClassicGun('smg', 'orange'); }
function buildDonutSG8() { return buildDonutClassicGun('shotgun', 'cherry'); }
function buildDonutSRX() { return buildDonutClassicGun('sniper', 'mint'); }
function buildDonutVector() { return buildDonutClassicGun('smg', 'cosmic'); }
function buildDonutGrenadeLauncher() { return buildDonutClassicGun('launcher', 'lemon'); }
function buildDonutMinigun() {
  // 🍩 The rotary from a bakery: raspberry frosting, mint barrels, a box of dough underneath, sprinkles.
  const g = lpRotary({}), barrels = g._barrelCluster, box = new THREE.Box3(), mid = new THREE.Vector3();
  const paint = (color, rough = .34, metal = .30) => { const m = gpFinish(color, rough, metal, 'steel'); m.flatShading = true; return m; };
  const frost = paint(0xf0559c), cream = paint(0xffe3c4), choc = paint(0x5a3220, .55, .05), cocoa = paint(0x2c180e, .65, .05),
    dough = paint(0xe0a45c, .50, .10), mint = paint(0x74dcc0), icing = gpGlow(0xff9ac8);
  const swap = { 0x42464c: frost, 0x83868b: choc, 0x161719: cocoa, 0xc9cacc: cream, 0x61656b: mint, 0xd0a040: dough, 0x6a744c: dough, 0xff981c: icing };
  g.traverse(o => { if (o.isMesh && o.material.color) o.material = swap[o.material.color.getHex()] || o.material; });
  // The pieces its entrance is built from (see 'tenpiece' in _beginEquip): 0 body, 1 barrels, 2 front ring, 4 dough box,
  // 5 carry handle, 6 rear grip, 9 the sprinkles.
  g.updateMatrixWorld(true);
  for (const c of g.children) {
    if (c === g._flash) continue;
    box.setFromObject(c).getCenter(mid).sub(g.position);
    c.userData.eqGroup = c === barrels ? 1 : c === g._parts.magazine ? 4 : mid.z > 0.14 ? 6 : mid.y > 0.055 ? 5 : mid.z < -0.04 ? 2 : 0;
  }
  const sprinkles = [0xfff4a8, 0x5fd8ff, 0xffffff, 0x8dff8a, 0xb48cff].map(c => gpGlow(c)), grain = new THREE.BoxGeometry(0.0022, 0.0020, 0.0080);
  for (let i = 0; i < 54; i++) {                                         // half of them on top, a quarter on each side, above and below the vents
    const s = new THREE.Mesh(grain, sprinkles[i % sprinkles.length]), along = -0.008 + ((i * 0.618034) % 1) * 0.134, side = i % 4;
    if (side < 2) s.position.set((((i * 0.414214) % 1) - 0.5) * 0.076, 0.0506, along);
    else { s.position.set((side === 2 ? 1 : -1) * 0.0436, (i % 8 < 4 ? 0.0405 : -0.0290) + (((i * 0.7321) % 1) - 0.5) * 0.010, along); s.rotation.z = Math.PI / 2; }
    s.rotateY((i * 1.7) % Math.PI); s.userData.eqGroup = 9; g.add(s);
  }
  return g;
}
function buildDonutMP40() {
  // 🍩 The MP-40 from a bakery: raspberry tube and stock, mint barrel, vanilla grip panels, sprinkles.
  const g = buildMP40Tube();
  const paint = (color, rough = .34, metal = .30) => { const m = gpFinish(color, rough, metal, 'steel'); m.flatShading = true; return m; };
  const frost = paint(0xf0559c), cream = paint(0xffe3c4), choc = paint(0x5a3220, .55, .05), vanilla = paint(0xfff0dc, .50, .05),
    icing = paint(0xff8cc0), mint = paint(0x74dcc0);
  // By the metal each part was: dark, middle and pale steel, then plain steel and black by where the part sits.
  g.updateMatrixWorld(true);
  const mid = new THREE.Vector3(), box = new THREE.Box3(), where = o => box.setFromObject(o).getCenter(mid).sub(g.position);
  const inMagazine = o => o.parent === g._parts.magazine;
  const coat = {
    0x42464c: () => frost, 0x83868b: () => cream, 0xc9cacc: () => icing,
    0x61656b: o => inMagazine(o) ? choc : where(o).z < -0.15 ? mint : frost,
    0x161719: o => inMagazine(o) ? cream : where(o).y < -0.05 || mid.z < -0.10 ? vanilla : choc,
  };
  g.traverse(o => {
    if (!o.isMesh || !o.material?.color || o.material.visible === false) return;
    o.material = coat[o.material.color.getHex()]?.(o) || o.material;
  });
  const sprinkles = [0xfff4a8, 0x5fd8ff, 0xffffff, 0x8dff8a, 0xb48cff].map(c => gpGlow(c));
  for (let i = 0; i < 40; i++) {
    const a = (i * 2.39996) % (Math.PI * 2), z = -0.135 + ((i * 0.754878) % 1) * 0.195;
    const face = Math.round(a / (Math.PI / 4)) * Math.PI / 4, r = 0.0212 / Math.cos(a - face);      // the tube has eight flat sides
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.0016, 0.0014, 0.0060), sprinkles[i % sprinkles.length]);
    s.position.set(Math.cos(a) * r, 0.012 + Math.sin(a) * r, z); s.rotation.set(0, 0, face - Math.PI / 2); s.rotateY((i * 1.7) % Math.PI);
    s.userData.sprinkle = true; g.add(s);
  }
  // Ten pieces for the entrance: 0 tube, 1 barrel, 2 lower frame, 3 magazine well, 4 magazine, 5 charging handle, 6 grip,
  // 7 trigger, 8 stock, 9 the sprinkles.
  for (const c of g.children) {
    if (c === g._flash) continue;
    where(c);
    c.userData.eqGroup = c.userData.sprinkle ? 9 : c === g._parts.magazine ? 4 : c === g._parts.main ? 5
      : mid.z < -0.155 ? 1 : mid.z > 0.11 ? 8 : mid.y > -0.003 ? 0
      : mid.z < -0.02 ? 3 : mid.y < -0.05 ? 6 : mid.y < -0.03 ? 7 : 2;
  }
  return g;
}
function buildDonutShorty() { return buildDonutClassicGun('shotgun', 'mint'); }

function buildSG8() {
  // 🔫 The first SG-8: a tube magazine, a ribbed forend on two action bars, a shell carrier. Its skins are drawn on it.
  const { g, steel, blued, bright, wood, inner, poly } = gunKit();
  gpBox(g, steel, 0.040, 0.052, 0.170, 0, 0.008, 0.030);               // receiver
  gpBox(g, inner, 0.041, 0.008, 0.150, 0, 0.032, 0.030);               // top flat
  gpBox(g, inner, 0.005, 0.018, 0.056, 0.021, 0.010, 0.014);           // ejection port
  gpBox(g, inner, 0.005, 0.016, 0.050, -0.021, -0.006, 0.030);         // loading port
  gpCyl(g, blued, 0.0135, 0.0135, 0.300, 20, 0, 0.020, -0.200);        // barrel
  gpCyl(g, steel, 0.0155, 0.0155, 0.020, 18, 0, 0.020, -0.344);        // choke
  gpCyl(g, blued, 0.0090, 0.0090, 0.240, 16, 0, -0.008, -0.170);       // magazine tube
  gpCyl(g, steel, 0.0100, 0.0100, 0.014, 14, 0, -0.008, -0.284);       // tube cap
  gpBox(g, steel, 0.020, 0.014, 0.020, 0, 0.006, -0.062);              // barrel ring
  // Forend and its action bars ride back and forward as one.
  gpPart(g, 'main', () => {
    // Forend on its action bars, with grip ribs.
    gpPlate(g, wood, [[-0.100,0.006],[-0.078,0.022],[-0.190,0.022],[-0.210,0.004],[-0.190,-0.020],[-0.098,-0.020]], 0.046, 0);
    for (let i = 0; i < 6; i++) gpBox(g, inner, 0.048, 0.008, 0.008, 0, 0.002, -0.110 - i * 0.016);
    [-0.016, 0.016].forEach(x => gpBox(g, steel, 0.004, 0.006, 0.120, x, -0.014, -0.060));
  });
  // Stock with comb and recoil pad.
  gpPlate(g, wood, [[0.106,-0.020],[0.130,0.012],[0.250,0.016],[0.278,-0.010],[0.272,-0.052],[0.150,-0.060],[0.118,-0.044]], 0.042, 0);
  gpBox(g, poly, 0.044, 0.052, 0.012, 0, -0.006, 0.284, 0.12);         // recoil pad
  gpBox(g, inner, 0.043, 0.004, 0.070, 0, 0.014, 0.210);               // comb seam
  // Fire control + sights.
  gpPlate(g, wood, [[0.060,-0.020],[0.084,-0.040],[0.086,-0.092],[0.062,-0.102],[0.044,-0.052],[0.042,-0.024]], 0.030, 0);
  gpTrigger(g, steel, bright, -0.030, 0.008, { r: 0.019, wire: 0.0034, h: 0.015, up: 0.008 });
  gpBox(g, bright, 0.010, 0.008, 0.012, 0, -0.020, 0.044);             // safety button
  gpCyl(g, bright, 0.0035, 0.0035, 0.006, 8, 0, 0.036, -0.336, 0);     // brass bead
  gpBox(g, inner, 0.030, 0.004, 0.230, 0, 0.034, -0.200);              // vent rib
  return gpDone(g, { muzzle: [0.020, -0.370], kick: 0.025 });
}

function buildIronMaiden() {
  const g=new THREE.Group(),armor=gpFinish(0x23262b,.47,.57,'steel'),steel=gpFinish(0x67727b,.33,.76,'steel');
  const black=GUN_MATS.inner(),grip=GUN_MATS.grip(),warning=gpFinish(0x681b22,.39,.53,'steel');
  const led=new THREE.MeshBasicMaterial({color:0x7e1919,toneMapped:false});
  const glow=new THREE.MeshBasicMaterial({color:0xff4130,toneMapped:false});
  const brass=gpFinish(0xb78145,.29,.69,'steel'),hull=gpFinish(0xa33224,.43,.31,'polymer');
  gpPlate(g,armor,[[-.105,.026],[-.087,.039],[-.068,.031],[-.067,-.031],[-.085,-.039],[-.104,-.022]],.057);
  gpPlate(g,armor,[[.043,.028],[.104,.039],[.130,.020],[.121,-.032],[.089,-.045],[.036,-.034]],.057);
  gpBox(g,black,.036,.014,.145,0,-.032,-.014);
  gpCyl(g,steel,.018,.018,.238,10,0,.019,-.209);
  gpOpenMuzzle(g,.025,.014,.057,0,.019,-.334,steel,black,true);
  for(const s of [-1,1]){
    gpBox(g,armor,.013,.052,.052,s*.025,.019,-.333,0,s*.05);
    for(let i=0;i<3;i++)gpBox(g,black,.003,.027,.006,s*.032,.019,-.348+i*.014);
  }
  gpCyl(g,black,.013,.013,.225,10,0,-.020,-.207);
  gpPlate(g,armor,[[-.260,-.008],[-.237,.004],[-.122,.006],[-.100,-.012],[-.105,-.042],[-.237,-.043]],.049);
  for(let i=0;i<6;i++)gpBox(g,steel,.051,.004,.005,0,-.036,-.234+i*.019);
  gpPlate(g,grip,[[.047,-.025],[.080,-.037],[.095,-.112],[.061,-.127],[.036,-.062]],.035);
  gpBox(g,armor,.042,.009,.059,0,-.060,.019);
  gpBox(g,armor,.042,.034,.009,0,-.043,-.010);
  gpBox(g,steel,.005,.016,.005,0,-.042,.023,.20);
  gpPlate(g,armor,[[.103,.010],[.137,.029],[.265,.031],[.285,.012],[.274,-.065],[.242,-.072],[.171,-.021],[.111,-.031]],.049);
  gpBox(g,grip,.056,.084,.013,0,-.021,.282,.09);
  for(const s of [-1,1]){
    gpCyl(g,steel,.006,.006,.123,8,s*.025,-.003,.190);
    gpCyl(g,black,.009,.009,.050,8,s*.025,-.003,.223);
    for(let i=0;i<4;i++)gpCyl(g,warning,.0098,.0098,.004,8,s*.025,-.003,.208+i*.009);
    const label=weaponMachineDisplay(g,.119,.051,s*.026,.005,.197,'#dce0e2',false);
    label.mesh.rotation.y=s*Math.PI/2;label.draw(['IRON MAIDEN // SG-08','CAUTION: AUTO CHAMBER']);
  }
  gpReflexSight(g,0,.079,.108,.036);
  const chamber=new THREE.Group();chamber.name='maiden-chamber';chamber.position.z=-.019;g.add(chamber);
  gpCyl(chamber,black,.019,.019,.098,10,0,.015,0);
  gpCyl(chamber,steel,.024,.024,.008,10,0,.015,.052);
  gpCyl(chamber,steel,.023,.023,.008,10,0,.015,-.051);
  gpBox(chamber,glow,.004,.012,.035,.020,.015,.009);
  const slideRig=new THREE.Group();slideRig.name='maiden-chamber-press';slideRig.position.z=-.019;g.add(slideRig);
  const jaws=[[0,1],[0,-1],[-1,0],[1,0]].map(([x,y],i)=>{
    const jaw=new THREE.Group();jaw.name='maiden-jaw-'+i;slideRig.add(jaw);
    const top=x===0;
    gpBox(jaw,armor,top?.063:.016,top?.017:.049,top?.132:.112,0,0,0);
    gpBox(jaw,steel,top?.067:.020,top?.007:.023,.022,0,0,-.046);
    gpBox(jaw,warning,top?.032:.019,top?.018:.013,.045,0,0,.022,0,0,.12);
    gpBox(jaw,led,top?.023:.003,top?.003:.008,.014,x*.010,y*.011,.038);
    for(const z of [-.040,.045]){
      const pin=gpCyl(jaw,steel,.0045,.0045,.044,8,0,0,z,0,top?0:Math.PI/2);
      pin.position.x=-x*.018;pin.position.y=-y*.020;
    }
    return {jaw,x,y,bx:x*.034,by:.012+y*.035};
  });
  const loader=new THREE.Group();loader.name='maiden-shell-feeder';slideRig.add(loader);
  gpBox(loader,armor,.031,.013,.061,0,0,.003);
  gpBox(loader,steel,.006,.015,.050,.016,.007,.003);
  gpBox(loader,steel,.006,.015,.050,-.016,.007,.003);
  const piston=gpCyl(slideRig,steel,.006,.006,.068,8,0,-.055,.036,0);
  const makeShell=parent=>{
    const shell=new THREE.Group();parent.add(shell);
    gpCyl(shell,hull,.009,.009,.040,8,0,0,-.002);
    gpCyl(shell,brass,.0094,.0094,.008,8,0,0,.021);
    gpCyl(shell,glow,.008,.008,.003,8,0,0,-.023);return shell;
  };
  const feedShell=makeShell(loader);feedShell.name='maiden-feed-shell';feedShell.position.y=.015;
  const casing=makeShell(g);casing.name='maiden-ejected-hull';casing.userData.eqFx=true;
  const scanner=new THREE.Group();scanner.name='maiden-scanner';scanner.position.set(.040,.027,-.089);scanner.userData.eqFx=true;g.add(scanner);
  gpBox(scanner,steel,.010,.010,.047,.017,0,0,0,.70);
  gpBox(scanner,armor,.019,.018,.025,.034,.003,-.018);
  gpBox(scanner,glow,.009,.006,.004,.034,.004,-.032);
  const scanBeam=gpBox(g,gpGlow(0xff4539, .72, { depthWrite: false, toneMapped: false }),.0022,.0022,1,0,0,0);
  scanBeam.scale.z=.01;scanBeam.userData.eqFx=true;
  const display=weaponMachineDisplay(g,.30,.14,.107,.160,.014);
  display.mesh.name='maiden-diagnostic-display';display.mesh.userData.eqFx=true;
  const scannerStart=new THREE.Vector3(),scannerEnd=new THREE.Vector3(),along=new THREE.Vector3(0,0,1);
  g._flash=makeMuzzleFlash();g._flash.position.set(0,.020,-.370);g.add(g._flash);
  g._kickZ=.025;g._anchorOverride={mag:{x:0,y:-.060,z:-.026},breech:{x:.032,y:.025,z:-.019}};
  g._ironMaiden={jaws,loader,feedShell,casing,scanner,scanBeam,display:display.mesh,led};
  g._inspectFrameCenter=new THREE.Vector3(.056,.050,-.065);g._inspectFrameOffset=new THREE.Vector3();
  g._ownsReloadProps=true;
  let shotAt=-Infinity,shotClack=false,reloadRun=0,loaded=0,inspectRun=0,scanBeat=0;
  const press=(open,back=0)=>{
    slideRig.position.z=-.019+back;
    jaws.forEach(({jaw,x,y,bx,by})=>jaw.position.set(bx+x*.034*open,by+y*.044*open,0));
  };
  const feed=(drop,visible)=>{
    loader.position.set(0,-.035-.073*drop,.032*drop);
    piston.position.y=-.034-.035*drop;
    piston.scale.y=.52+.56*drop;
    feedShell.visible=visible;
  };
  g._shotPose=()=>{shotAt=performance.now()/1000;shotClack=false;press(.39,.023);return g._flash;};
  g._calm=()=>{
    shotAt=-Infinity;shotClack=false;reloadRun=loaded=inspectRun=scanBeat=0;
    press(0);feed(0,false);led.color.setHex(0x7e1919);
    casing.visible=scanner.visible=scanBeam.visible=display.mesh.visible=false;
  };
  g._tick=(dt,now,assembling)=>{
    if(assembling&&_equip?.model===g){
      const t=(now*1000-_equip.t0)/_equip.dur;
      const open=_eqSm((t-.20)/.18)*(1-_eqSm((t-.66)/.15));
      press(open);feed(open*Math.sin(Math.PI*_eqSm((t-.32)/.36)),false);
      led.color.setHex(t>.50&&t<.57||t>.72&&t<.79?0xff4635:0x7e1919);return;
    }
    const t=g._reloadStart&&g._reloadDur?(Date.now()-g._reloadStart)/g._reloadDur:1;
    const inspect=g._inspectMode&&t>=0&&t<1,reload=!g._inspectMode&&t>=0&&t<1;
    const age=now-shotAt,fire=age>=0&&age<.34;
    const openFire=fire?_eqSm((age+.012)/.046)*(1-_eqSm((age-.082)/.122)):0;
    const service=reload?_eqSm(t/.11)*(1-_eqSm((t-.86)/.10)):0;
    const check=inspect?_eqSm((t-.15)/.14)*(1-_eqSm((t-.77)/.09)):0;
    let drop=0,shell=false,stamp=0;
    if(reload){
      if(reloadRun!==g._reloadStart){reloadRun=g._reloadStart;loaded=0;}
      const steps=g._reloadPlan?.loadAt || [];
      const interval=(1-SHELL_RELOAD.sg8.lead-SHELL_RELOAD.sg8.tail)/8/(g._reloadPlan?.frac||1);
      for(const at of steps){
        const u=(t-at)/interval+1;
        if(u>=0&&u<1){
          drop=_eqSm(u/.32)*(1-_eqSm((u-.50)/.50));shell=u>=.22;stamp=_eqSm((u-.77)/.23)*.19;break;
        }
      }
      if(loaded<steps.length&&t>=steps[loaded]){while(loaded<steps.length&&t>=steps[loaded])loaded++;playEquipSound('snapin');}
    }
    press(Math.max(check,service-stamp,openFire*.73),fire?.024*(1-_eqSm((age-.025)/.14)):0);
    feed(drop,shell);
    led.color.setHex(fire||inspect&&check>.4||stamp>.05?0xff3f32:0x7e1919);
    casing.visible=fire&&age>=.041&&age<.27;
    if(casing.visible){const e=age-.041;casing.position.set(.022+e*.48,.020+e*.36-e*e*1.85,-.020+e*.21);casing.rotation.set(e*12,e*21,e*9);}
    if(fire&&age>=.194&&!shotClack){shotClack=true;playEquipSound('cling');}
    if(inspect&&inspectRun!==g._reloadStart){inspectRun=g._reloadStart;scanBeat=0;}
    scanner.visible=inspect&&t>.23&&t<.84;
    scanBeam.visible=inspect&&t>.29&&t<.75;
    if(scanner.visible){
      const sweep=_eqSm((t-.30)/.38);
      scanner.rotation.y=.76*sweep-.37;scanner.rotation.z=.52*check;
      if(scanBeam.visible){
        scannerStart.set(.034,.004,-.032).applyQuaternion(scanner.quaternion).add(scanner.position);
        scannerEnd.set(.012,.018,-.309+.319*sweep);
        scanBeam.position.copy(scannerStart).lerp(scannerEnd,.5);
        scannerEnd.sub(scannerStart);scanBeam.scale.z=scannerEnd.length();scanBeam.quaternion.setFromUnitVectors(along,scannerEnd.normalize());
      }
    }
    display.mesh.visible=inspect&&t>.24&&t<.97;
    if(display.mesh.visible){
      display.mesh.quaternion.copy(g.quaternion).invert();
      display.mesh.material.opacity=_eqSm((t-.24)/.07)*(1-_eqSm((t-.91)/.06));
      const lines=t<.78?['INSPECTING...'] : t<.86?['WARNING:','EXCESSIVE LETHALITY']:['QUALITY CONTROL','STATUS: ACCEPTABLE'];
      if(t<.78){if(t>.42)lines.push('CHAMBER: PASS');if(t>.53)lines.push('FEED SYSTEM: PASS');if(t>.64)lines.push('STRUCTURAL INTEGRITY: PASS');}
      display.draw(lines);
    }
    if(inspect){
      const beats=[[.31,'scan'],[.78,'beep'],[.86,'cling']];
      while(scanBeat<beats.length&&t>=beats[scanBeat][0])playEquipSound(beats[scanBeat++][1]);
    }
  };
  g._calm();g._greebled=g._handDetailed=g._blended=true;g.userData.realismDetailed=true;
  g.position.set(.12,-.10,-.25);return g;
}
// RPD — LMG with huge drum, olive green
function buildFactoryOverride() {
  const g=new THREE.Group(),iron=gpFinish(0x29333a,.42,.67,'steel'),steel=gpFinish(0xa4b6bf,.31,.75,'steel');
  const yellow=gpFinish(0xcfa634,.49,.40,'steel'),dark=GUN_MATS.inner();
  gpBox(g,iron,.060,.056,.127,0,.014,-.080);
  gpBox(g,yellow,.065,.015,.080,0,.047,-.060);
  gpPlate(g,GUN_MATS.grip(),[[.011,-.009],[.041,-.018],[.052,-.097],[.020,-.108],[.002,-.045]],.033);
  gpOpenMuzzle(g,.018,.007,.036,0,.013,-.163,steel,dark);
  gpReflexSight(g,0,.086,-.058,.055);
  const belt=new THREE.Group();belt.name='factory-conveyor';belt.position.set(-.050,-.003,-.028);g.add(belt);
  gpBox(belt,dark,.031,.013,.195,0,0,0);
  for(const side of [-1,1])gpBox(belt,steel,.005,.021,.207,side*.019,.003,0);
  const rollers=[];
  for(const z of [-.093,.093]){
    const roller=gpCyl(belt,steel,.013,.013,.042,8,0,-.001,z,0,Math.PI/2);
    rollers.push(roller);
  }
  const nails=[];
  const nailGeo=new THREE.CylinderGeometry(.0018,.0018,.026,5),capGeo=new THREE.BoxGeometry(.010,.003,.009);
  for(let i=0;i<10;i++){
    const nail=new THREE.Group();nail.name='assembly-nail-'+i;belt.add(nail);
    gpMesh(nail, nailGeo, steel, 0, .018);
    gpMesh(nail, capGeo, steel, 0, .032);nails.push(nail);
  }
  const lid=new THREE.Group();lid.position.set(.029,.035,-.060);g.add(lid);
  gpBox(lid,iron,.059,.009,.096,-.028,0,0);
  for(let i=0;i<4;i++)gpBox(lid,yellow,.009,.002,.036,-.045+i*.012,.006,0,0,0,.30);
  const ram=gpBox(g,steel,.019,.020,.046,0,.018,-.100);
  const flash=makeMuzzleFlash();flash.position.set(0,.013,-.187);g.add(flash);g._flash=flash;
  let phase=0,steps=0,shot=-Infinity;
  const pose=()=>{
    nails.forEach((n,i)=>{n.position.set(0,0,.088-((i/10+phase/10)%1)*.177);});
    rollers.forEach(r=>{r.rotation.x=phase*.9;});
  };
  g._shotPose=()=>{steps++;shot=performance.now()/1000;ram.position.z=-.123;return flash;};
  g._calm=()=>{phase=steps=0;shot=-Infinity;belt.position.set(-.050,-.003,-.028);belt.rotation.x=0;lid.rotation.z=0;ram.position.z=-.100;nails.forEach(n=>n.visible=true);pose();};
  g._factory={belt,nails,rollers,ram,lid};
  g._tick=(dt,now,assembling)=>{
    if(assembling)return;
    const t=_gunReload(g),reload=t>=0&&t<1;
    phase+=(steps-phase)*(1-Math.exp(-dt*42));pose();
    const age=now-shot;
    ram.position.z=-.100-.023*Math.max(0,1-age/.080);
    const show=reload?_eqSm(Math.min(t/.20,(1-t)/.15)):0;
    lid.rotation.z=1.55*show;
    belt.position.y=-.003-.085*show*Math.sin(Math.PI*t);
    belt.rotation.x=reload?.20*show:0;
    nails.forEach((n,i)=>{
      n.visible=!reload||t<.30||t>.48+i*.025;
      if(reload&&t>.48)n.position.y-=.075*(1-_eqSm((t-.48-i*.025)/.14));
    });
  };
  g._calm();g._greebled=g._handDetailed=g._blended=true;g.userData.realismDetailed=true;
  g.position.set(.11,-.10,-.25);return g;
}

function buildAbsoluteZeroRay() {
  const g=new THREE.Group(),shell=gpFinish(0x30434c,.38,.70,'steel'),steel=gpFinish(0x9aaeb5,.30,.71,'steel');
  const black=GUN_MATS.inner(),light=new THREE.MeshBasicMaterial({color:0x8df3ff,toneMapped:false});
  gpBox(g,shell,.051,.053,.142,0,.012,.021);
  gpPlate(g,GUN_MATS.grip(),[[.052,-.014],[.084,-.022],[.091,-.105],[.059,-.118],[.036,-.042]],.033);
  gpBox(g,black,.037,.012,.083,0,-.022,-.107);
  gpOpenMuzzle(g,.034,.018,.037,0,.014,-.244,steel,black);
  gpBox(g,steel,.045,.012,.040,0,.049,.049);
  const rotator=new THREE.Group();rotator.name='six cooling chambers';rotator.position.set(0,.014,-.124);g.add(rotator);
  const chambers=[];
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,chamber=new THREE.Group();chamber.position.set(Math.cos(a)*.032,Math.sin(a)*.032,0);rotator.add(chamber);
    gpCyl(chamber,shell,.012,.012,.156,6,0,0,0);
    for(const z of [-.071,.071])gpCyl(chamber,steel,.014,.014,.008,6,0,0,z);
    gpBox(chamber,light,.005,.005,.106,Math.cos(a)*.012,Math.sin(a)*.012,0);
    chambers.push(chamber);
  }
  const frost=[];
  g.traverse(o=>{
    if(o.isMesh&&o.material.isMeshStandardMaterial){
      o.material=o.material.clone();
      frost.push({mesh:o,base:o.material.color.clone(),delay:.06+.26*Math.min(1,Math.max(0,(o.position.z+.22)/.40))});
    }
  });
  const ice=new THREE.Color(0xcceef8);
  let shot=-Infinity,phase=0,locked=0;
  g._cryoShot=()=>{shot=performance.now()/1000;locked=Math.round(phase/(Math.PI/3))*Math.PI/3;};
  g._cryo={rotator,chambers,frost};
  g._calm=()=>{shot=-Infinity;phase=0;rotator.rotation.z=0;chambers.forEach(c=>c.position.z=0);frost.forEach(f=>f.mesh.material.color.copy(f.base));};
  g._tick=(dt,now,assembling)=>{
    if(assembling)return;
    const age=now-shot;
    if(age<.34){
      phase=locked;rotator.rotation.z=locked;
      chambers.forEach(c=>{c.position.z=-.018*Math.sin(Math.PI*Math.min(1,age/.34));});
    }else{phase+=dt*.46;rotator.rotation.z=phase;chambers.forEach(c=>c.position.z=0);}
    frost.forEach(f=>{
      const grow=_eqSm((age-f.delay)/.16),fade=1-_eqSm((age-1.2)/1.2);
      f.mesh.material.color.copy(f.base).lerp(ice,Number.isFinite(age)?grow*fade*.91:0);
    });
  };
  g._calm();g.position.set(.10,-.12,-.22);return g;
}

function buildGuillotineAxe() {
  const g=new THREE.Group(),iron=gpFinish(0x242b31,.48,.70,'steel'),edge=gpFinish(0xb2c0c5,.31,.72,'steel');
  const red=new THREE.MeshBasicMaterial({color:0xf54632,toneMapped:false});
  gpBox(g,iron,.026,.026,.435,0,0,.037);
  for(let i=0;i<6;i++)gpBox(g,GUN_MATS.grip(),.036,.035,.018,0,0,.070+i*.028);
  gpBox(g,iron,.062,.058,.072,0,0,-.181);
  for(const side of [-1,1]){
    gpBox(g,edge,.012,.015,.145,side*.032,0,-.156);
    gpBox(g,red,.004,.006,.080,side*.040,0,-.153);
  }
  const blades=[];
  const bladeShape=new THREE.Shape();
  [[-.123,0],[-.071,.014],[.071,.014],[.123,0],[.071,-.014],[-.071,-.014]].forEach(([x,y],i)=>{
    if(i)bladeShape.lineTo(x,y);else bladeShape.moveTo(x,y);
  });
  bladeShape.closePath();
  const bladeGeo=new THREE.ExtrudeGeometry(bladeShape,{depth:.050,bevelEnabled:false});
  bladeGeo.translate(0,0,-.025);
  for(const x of [-.047,.047])gpBox(g,edge,.006,.006,.285,x,-.010,-.178);
  for(let i=0;i<3;i++){
    const part=new THREE.Group();part.name='guillotine-blade-'+i;
    const z=-.232+i*.054;part.position.set(0,0,z);g.add(part);
    part.add(new THREE.Mesh(bladeGeo,edge));
    gpMesh(part, bladeGeo, iron).scale.set(.76,1.04,1.01);
    gpBox(part,red,.148,.003,.003,0,.014,-.018);
    blades.push({part,home:part.position.clone(),i});
  }
  let at=-Infinity,clacked=false,abilityRun=null,abilitySpan=1;
  const pose=open=>blades.forEach(({part,home,i})=>{
    part.position.copy(home);part.position.z+=(i-1)*.062*open;
    part.position.y+=(i===1?-.020:.020)*open;part.rotation.y=(i-1)*.20*open;
  });
  g._onSwing=()=>{at=performance.now();clacked=false;};
  g._itemInspectKind='guillotine';
  g._itemInspectFrame=t=>pose(_eqSm(Math.min(t/.24,(.86-t)/.16)));
  g._calm=()=>{at=-Infinity;clacked=false;pose(0);};
  g._itemInspectEnd=g._calm;g._guillotine={blades};
  g._tick=(dt,now,assembling)=>{
    if(assembling||itemInspect?.model===g)return;
    let p=(now*1000-at)/580,active=Number.isFinite(p)&&p<1;
    if(meleeDash?.model===g){
      if(abilityRun!==meleeDash){abilityRun=meleeDash;abilitySpan=Math.max(.01,meleeDash.left);clacked=false;}
      p=1-meleeDash.left/abilitySpan;active=true;
    }else if(meleeCombo?.anim&&activeSlot==='melee'&&meleeModels[selectedMeleeIdx]===g){
      if(abilityRun!==meleeCombo.anim){abilityRun=meleeCombo.anim;clacked=false;}
      p=meleeCombo.anim.t/meleeCombo.anim.ms;active=true;
    }
    const open=active?_eqSm(p/.20)*(1-_eqSm((p-.28)/.12)):0;
    pose(open);
    if(active&&p>=.40&&!clacked){clacked=true;playSoundEvent('foundry_clang',{volume:.65,minGap:100});}
    if(!active)clacked=false;
  };
  g._calm();g.position.set(.10,-.12,-.20);return g;
}

function buildIronCentipede() {
  const g=new THREE.Group(),iron=gpFinish(0x252b31,.48,.73,'steel');
  const edge=gpFinish(0x6b7780,.35,.72,'steel'),red=gpFinish(0x7a1e29,.45,.60,'steel');
  const dark=GUN_MATS.inner(),grip=GUN_MATS.grip();
  const eyes=new THREE.MeshBasicMaterial({color:0xff263b,toneMapped:false});
  gpContouredPart(g,iron,[[-.100,-.027],[-.103,.032],[-.066,.052],[.117,.049],
    [.147,.027],[.138,-.029],[.106,-.043],[-.080,-.041]],.071);
  for(const side of [-1,1]){
    gpBox(g,red,.007,.023,.118,side*.038,.015,.022);
    gpBox(g,edge,.008,.007,.151,side*.039,.034,.022);
    for(let i=0;i<5;i++)gpBox(g,dark,.009,.014,.006,side*.043,.015,-.020+i*.018,.30);
  }
  gpContouredPart(g,grip,[[.050,-.025],[.085,-.035],[.099,-.108],[.067,-.124],[.039,-.058],[.035,-.027]],.035);
  gpContouredPart(g,iron,[[.124,.013],[.292,.027],[.318,.007],[.301,-.054],[.213,-.056],[.163,-.034],[.128,-.021]],.045);
  gpBox(g,grip,.050,.061,.013,0,-.012,.309,.13);
  gpBox(g,red,.046,.008,.112,0,.021,.226);
  gpRing(g, edge, .020, .0035, [6, 12, Math.PI*1.12], 0, -.039, .025, 0, Math.PI/2);
  gpBox(g,edge,.005,.018,.006,0,-.030,.025,.25);
  gpCyl(g,dark,.010,.010,.360,8,0,.011,-.249);
  gpBox(g,iron,.044,.011,.257,0,.035,-.220);
  gpBox(g,iron,.044,.011,.257,0,-.012,-.220);
  for(let i=0;i<8;i++){
    const z=-.104-i*.033;
    for(const side of [-1,1]){
      gpBox(g,iron,.008,.047,.012,side*.023,.012,z);
      gpBox(g,red,.003,.004,.024,side*.029,.035,z-.009);
    }
  }
  gpOpenMuzzle(g,.019,.009,.052,0,.011,-.405,edge,dark,true);
  gpBox(g,grip,.044,.018,.112,0,-.025,-.132);
  gpReflexSight(g,0,.103,.079,.049);
  const nest=new THREE.Group();nest.name='centipede-nest';nest.position.set(0,-.079,.003);g.add(nest);
  gpBox(nest,iron,.091,.091,.112,0,0,0);
  for(const side of [-1,1]){
    gpBox(nest,edge,.007,.075,.096,side*.047,0,0);
    gpBox(nest,red,.008,.010,.076,side*.052,.022,0);
    for(let i=0;i<4;i++)gpBox(nest,dark,.009,.023,.007,side*.053,-.010,-.025+i*.016);
  }
  gpBox(nest,dark,.003,.026,.047,-.052,.018,-.004);
  gpBox(nest,eyes,.002,.004,.045,-.056,.025,-.004);
  const cover=new THREE.Group();cover.name='centipede-feed-cover';cover.position.set(.030,.048,.011);g.add(cover);
  gpBox(cover,iron,.070,.012,.107,-.030,0,0);
  gpBox(cover,red,.050,.004,.064,-.030,.008,.004);
  gpBox(cover,edge,.014,.014,.020,-.068,-.006,-.026);
  const curve=points=>new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal');
  const feed=curve([[-.048,-.063,.003],[-.081,-.063,-.004],[-.117,-.035,-.012],
    [-.121,.019,-.019],[-.090,.047,-.024],[-.052,.041,-.029],[-.019,.030,-.031]]);
  const escape=curve([[-.038,.042,-.029],[-.052,.076,-.048],[0,.078,-.091],
    [.027,.076,-.157],[.058,.053,-.213],[.060,.010,-.253],[.005,-.035,-.280],
    [-.054,.011,-.313],[-.020,.067,-.334],[-.113,.100,-.213],
    [-.144,.037,-.108],[-.132,-.040,-.010],[-.068,-.057,.008],[-.012,-.069,.008]]);
  const frames=new Map([feed,escape].map(path=>[path,path.computeFrenetFrames(200,false)]));
  const creature=new THREE.Group();creature.name='iron-centipede';creature.userData.eqFx=true;g.add(creature);
  const segments=[],template=new THREE.Group();
  gpBox(template,iron,.023,.014,.021,0,0,0);
  gpBox(template,red,.018,.005,.013,0,.009,-.002);
  gpBox(template,edge,.014,.008,.008,0,-.002,-.013);
  const hips=[];
  for(const side of [-1,1])for(const z of [-.006,.006]){
    const leg=new THREE.Group();leg.position.set(side*.010,-.004,z);template.add(leg);
    gpBox(leg,edge,.026,.0035,.004,side*.010,-.005,0,0,side*.28,-side*.46);
    hips.push(leg);
  }
  for(let i=0;i<13;i++){
    const part=template.clone();part.name='centipede-segment-'+i;creature.add(part);
    segments.push({part,legs:part.children.filter(p=>p.isGroup)});
  }
  const head=new THREE.Group();head.name='centipede-head';creature.add(head);
  gpBox(head,iron,.027,.019,.025,0,0,0);
  gpBox(head,red,.025,.006,.017,0,.012,-.002);
  for(const side of [-1,1]){
    gpBox(head,eyes,.008,.006,.005,side*.008,.006,.014);
    gpBox(head,edge,.004,.004,.022,side*.013,-.005,.019,0,side*.40,0);
    gpBox(head,edge,.003,.006,.012,side*.010,-.005,.032,0,-side*.55,0);
  }
  const flash=makeMuzzleFlash();flash.position.set(0,.011,-.436);g.add(flash);g._flash=flash;
  const point=new THREE.Vector3(),tangent=new THREE.Vector3(),normal=new THREE.Vector3();
  const right=new THREE.Vector3(),up=new THREE.Vector3(),basis=new THREE.Matrix4(),look=new THREE.Matrix4();
  const cameraLocal=new THREE.Vector3(),aimQ=new THREE.Quaternion(),feedQ=new THREE.Quaternion();
  const spacing=.023/escape.getLength();
  let phase=0,targetStep=0,shotAt=-Infinity,aim=0,serviceAt=-Infinity,animRun=0,clacked=false;
  const onCurve=(part,path,u,wiggle,now,i)=>{
    part.visible=u>=0&&u<=1;if(!part.visible)return;
    path.getPointAt(u,point);path.getTangentAt(u,tangent);
    const at=Math.min(199,Math.floor(u*200)),blend=u*200-at;
    const normals=frames.get(path).normals;
    normal.copy(normals[at]).lerp(normals[at+1],blend).normalize();
    right.crossVectors(normal,tangent).normalize();up.crossVectors(tangent,right).normalize();
    part.position.copy(point).addScaledVector(up,Math.sin(now*3.1-i*.65)*wiggle);
    basis.makeBasis(right,up,tangent);part.quaternion.setFromRotationMatrix(basis);
  };
  const pose=(path,lead,now,crawling,stare=0,loop=false)=>{
    segments.forEach(({part,legs},i)=>{
      let u=lead-(i+1)*(path===feed?1/14:spacing);
      if(loop)u=((u%1)+1)%1;
      onCurve(part,path,u,crawling?.0005:.0015,now,i);
      legs.forEach((leg,k)=>{leg.rotation.y=Math.sin(now*(crawling?26:5)-i*.82+(k%2)*Math.PI)*.42;});
    });
    onCurve(head,path,loop?.96:lead,crawling?0:.001,now,0);
    head.scale.setScalar(1+stare*.50);
    if(path===feed&&head.visible){
      head.position.y+=aim*.015;
      feedQ.copy(head.quaternion);aimQ.setFromAxisAngle(up.set(0,1,0),Math.PI);
      head.quaternion.slerpQuaternions(feedQ,aimQ,aim*.72);
    }
    if(stare&&head.visible){
      g.worldToLocal(camera.getWorldPosition(cameraLocal));
      look.lookAt(cameraLocal,head.position,normal.set(0,1,0));aimQ.setFromRotationMatrix(look);
      head.quaternion.slerp(aimQ,stare);
    }
  };
  const finishService=()=>{
    if(serviceAt===-Infinity)return;
    serviceAt=-Infinity;
    if(g._homePos)g.position.copy(g._homePos);g.rotation.set(0,0,0);
  };
  g._cosmeticReload=()=>{
    if(!equipReady()||isDead||reloading||isADS||serviceAt!==-Infinity)return;
    cancelInspect();serviceAt=performance.now();clacked=false;
  };
  g._shotPose=()=>{
    finishService();targetStep++;shotAt=performance.now()/1000;head.visible=false;return flash;
  };
  g._calm=()=>{
    finishService();phase=targetStep=aim=animRun=0;shotAt=-Infinity;clacked=false;
    cover.rotation.z=0;creature.visible=true;pose(feed,.96,0,false);
  };
  g._centipede={segments,head,creature,feed,escape,cover,nest};
  g._inspectFrameCenter=new THREE.Vector3(-.025,.015,-.115);g._inspectFrameOffset=new THREE.Vector3();
  g._tick=(dt,now,assembling)=>{
    creature.visible=!assembling;if(assembling)return;
    const t=g._reloadStart&&g._reloadDur?(Date.now()-g._reloadStart)/g._reloadDur:1;
    const inspect=g._inspectMode&&t>=0&&t<1;
    if(inspect||isADS)serviceAt=-Infinity; // The aim/inspect pose already owns the root transform.
    const service=(performance.now()-serviceAt)/2400,reload=service>=0&&service<1;
    if(serviceAt!==-Infinity&&service>=1)finishService();
    aim+=((isADS&&!inspect&&!reload?1:0)-aim)*(1-Math.exp(-dt*18));
    phase+=(targetStep-phase)*(1-Math.exp(-dt*45));
    const firing=now-shotAt<.19;
    if(inspect){
      if(animRun!==g._reloadStart){animRun=g._reloadStart;clacked=false;}
      if(t<.84){
        const lead=t<.50?.73*_eqSm(t/.50):t<.64?.73:.73+.65*_eqSm((t-.64)/.20);
        pose(escape,lead,now,true,_eqSm((t-.48)/.07)*(1-_eqSm((t-.64)/.04)));
      }else pose(feed,.96*_eqSm((t-.84)/.12),now,true);
      cover.rotation.z=1.26*_eqSm(Math.min(t/.12,(.98-t)/.10));
      if(t>=.98&&!clacked){clacked=true;playEquipSound('clack');}
    }else if(reload){
      const lead=service<.34?.96-1.15*_eqSm(service/.34):service<.46?-.20:.96*_eqSm((service-.46)/.42);
      pose(feed,lead,now,true);
      cover.rotation.z=1.35*_eqSm(Math.min(service/.15,(.98-service)/.10));
      if(g._homePos){
        const show=_eqSm(Math.min(service/.20,(1-service)/.13));
        g.position.copy(g._homePos);g.position.x-=.08*show;g.position.z-=.20*show;g.position.y+=.055*show;
        g.rotation.set(.18*show,1.06*show,-.15*show);
        if(camera.aspect<.8)g.position.z-=.20/camera.aspect*show;
      }
      if(service>=.96&&!clacked){clacked=true;playEquipSound('clack');}
    }else{
      cover.rotation.z=aim*.15;
      pose(feed,.96+(phase%1)/14,now,firing,0,true);
      head.visible=!firing; // The head hides inside the feed while its body advances.
    }
  };
  g._calm();g._greebled=true;g._handDetailed=true;g._blended=true;g.userData.realismDetailed=true;
  g.position.set(.12,-.10,-.28);return g;
}
// 🎯 SR-X -> LIGHT 50, the M82A1, low-poly, off two photos: a boxy arrow brake with two ports a side, a long fluted barrel, a shroud with
// two rows of oval slots, one flat upper running all the way back to the rubber butt pad, the big magazine under a slanted side plate, the carry
// handle ahead of it, a drilled bipod, an open stock frame with a rear monopod, and a long scope on two rings.
// 🪀 Floppy parts (the Light 50's): each hangs on its own hinge and is pushed about by what the gun really does, worked
// out from how its hinge moves through the world: walking, flicking the aim, jumping, landing, and every shot. `kind`:
//   'hang'  a loose leg: swings fore-and-aft and sideways and always tries to hang straight down, so it swings as you look down
//   'flap'  a cap standing on its hinge, springing back to `rest`
//   'tab'   a folded sight lying flat that bounces up
// Angles are radians; `x` and `z` are [lowest, highest]; `kick` is the spin a shot gives it.
function _floppyParts(g, parts) {
  const prevTick = g._tick, prevCalm = g._calm;
  const state = parts.map(f => ({ ...f, ax: f.rest || 0, az: 0, vx: 0, vz: 0, was: new THREE.Vector3(), vel: new THREE.Vector3(), age: 0 }));
  const at = new THREE.Vector3(), v = new THREE.Vector3(), a = new THREE.Vector3(), q = new THREE.Quaternion();
  let shot = false;
  const settle = () => { for (const f of state) { f.ax = f.rest || 0; f.az = f.vx = f.vz = 0; f.age = 0; f.pivot.rotation.set(f.ax, 0, 0); } };
  g._tick = (dt, now, assembling) => {
    if (prevTick) prevTick(dt, now, assembling);
    if (assembling) { settle(); return; }
    const h = Math.min(0.05, Math.max(0, dt || 0));
    if (!h) return;
    const firing = !!(g._flash && g._flash.visible), fired = firing && !shot;
    shot = firing;
    g.updateWorldMatrix(true, false);
    g.getWorldQuaternion(q).invert();
    for (const f of state) {
      at.copy(f.pivot.position).applyMatrix4(g.matrixWorld);
      if (f.age && at.distanceToSquared(f.was) > 1) f.age = 0;                              // a respawn or a teleport is not a swing
      v.copy(at).sub(f.was).divideScalar(h);
      if (f.age > 1) a.copy(v).sub(f.vel).divideScalar(h).clampLength(0, 60); else a.set(0, 0, 0);
      f.was.copy(at); f.vel.copy(v); f.age++;
      a.negate(); a.y -= 9.8; a.applyQuaternion(q);                                          // what "down" feels like at the hinge, in the gun's own axes
      if (fired) { f.vx += f.kick * (0.8 + Math.random() * 0.4); f.vz += f.kick * (Math.random() - 0.5) * 0.7; }
      for (let left = h; left > 1e-6; left -= 1 / 120) {
        const step = Math.min(left, 1 / 120);
        if (f.kind === 'hang') {
          const tx = Math.atan2(-a.z, Math.max(2, -a.y)), tz = Math.atan2(a.x, Math.max(2, -a.y));
          f.vx += ((tx - f.ax) * f.stiff - f.vx * f.damp) * step; f.vz += ((tz - f.az) * f.stiff - f.vz * f.damp) * step;
        } else if (f.kind === 'flap') {
          f.vx += ((f.rest - f.ax) * f.stiff + a.z * f.gain - f.vx * f.damp) * step; f.vz += (-f.az * f.stiff - a.x * f.gain * 0.5 - f.vz * f.damp) * step;
        } else {
          f.vx += (-f.ax * f.stiff + (a.y + 9.8) * f.gain - f.vx * f.damp) * step; f.vz = f.az = 0;
        }
        f.ax += f.vx * step; f.az += f.vz * step;
        for (const [k, vk, lim] of [['ax', 'vx', f.x], ['az', 'vz', f.z]]) if (lim) {          // a hinge hits its stop and bounces
          if (f[k] < lim[0]) { f[k] = lim[0]; f[vk] = Math.abs(f[vk]) * 0.35; } else if (f[k] > lim[1]) { f[k] = lim[1]; f[vk] = -Math.abs(f[vk]) * 0.35; }
        }
      }
      f.pivot.rotation.set(f.ax, 0, f.az);
    }
  };
  g._calm = () => { if (prevCalm) prevCalm(); settle(); };
  g._floppy = state;
}
function buildLight50() {
  const { g, M, plate, box, oct, rod, grip, finish } = lpKit(), bits = lpBits(g, M);
  const park = lpSteel(0x1e2023, 0.62, 0.30), worn = lpSteel(0x292b2f, 0.54, 0.36), Y = 0.010;      // matte black
  const hole = new THREE.MeshBasicMaterial({ color: 0x010102 });                                       // (dead black, so a slot still reads on a black gun)
  // ── the muzzle brake and the fluted barrel
  plate(worn, 0.054, [[-0.586, -0.006], [-0.586, 0.027], [-0.578, 0.031], [-0.534, 0.031], [-0.520, 0.022], [-0.520, -0.002], [-0.534, -0.011], [-0.578, -0.011]]);
  for (const z of [-0.567, -0.543]) box(hole, 0.060, 0.026, 0.017, 0, Y, z);            // (a plate stands 1.6 mm proud of its width: details on a flank must clear that)
  box(M.dark, 0.0565, 0.0044, 0.056, 0, 0.0285, -0.556); rod(M.black, 0.0066, -0.5875, -0.5855, Y);
  rod(worn, 0.0106, -0.521, -0.282, Y); rod(worn, 0.0128, -0.521, -0.505, Y); rod(worn, 0.0142, -0.304, -0.282, Y);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; box(hole, 0.0030, 0.0012, 0.176, Math.cos(a) * 0.0100, Y + Math.sin(a) * 0.0100, -0.404, 0, 0, a - Math.PI / 2); }
  // ── the slotted shroud, two rows of ovals a side
  plate(park, 0.044, [[-0.284, -0.016], [-0.284, 0.030], [-0.270, 0.040], [-0.110, 0.040], [-0.110, -0.016]]);
  for (const s of [-1, 1]) {
    const oval = (y, z) => { box(hole, 0.0016, 0.0086, 0.0092, s * 0.0238, y, z); for (const dz of [-0.0046, 0.0046]) bits.disc(hole, 0.0043, 0.0011, s * 0.0235, y, z + dz); };
    for (let i = 0; i < 7; i++) oval(0.0245, -0.262 + i * 0.0225);
    for (let i = 0; i < 7; i++) oval(0.0000, -0.258 + i * 0.0225);
  }
  // ── the upper receiver, one flat beam from the shroud back to the butt
  plate(park, 0.042, [[-0.110, -0.016], [-0.110, 0.040], [0.292, 0.040], [0.292, -0.012], [0.150, -0.012], [0.134, -0.016]]);
  box(M.black, 0.0016, 0.014, 0.088, 0.0228, 0.012, -0.040); box(M.dark, 0.0018, 0.0070, 0.052, 0.0232, 0.012, -0.030);                 // the ejection port, the bolt inside
  const cocking = gpPart(g, 'main', () => { oct(M.mid, 0.0046, 0.0046, 0.018, 0.030, 0.012, -0.066, 0, Math.PI / 2); box(M.dark, 0.010, 0.014, 0.012, 0.042, 0.012, -0.066); });
  cocking.userData.chargingHandle = true;
  for (const s of [-1, 1]) { plate(worn, 0.0022, [[-0.104, -0.008], [0.120, -0.008], [0.132, -0.002], [-0.104, -0.002]], s * 0.0216); box(M.dark, 0.0016, 0.0030, 0.150, s * 0.0228, 0.030, 0.200); }
  // ── the long top rail and the folded front sight
  box(M.black, 0.022, 0.0056, 0.366, 0, 0.0428, -0.087); bits.teeth(M.dark, 0.0245, 0.0468, -0.262, 0.090, 0.0128);
  const sight = _hinged(g, 0, 0.0462, -0.251, () => { box(M.black, 0.026, 0.012, 0.022, 0, 0.0520, -0.262); bits.disc(M.dark, 0.0070, 0.004, 0.013, 0.054, -0.262); box(M.black, 0.008, 0.006, 0.012, 0, 0.0610, -0.268); });
  // ── the lower receiver, the slanted magazine plate and the big ten-round box
  plate(park, 0.036, [[-0.110, -0.012], [0.132, -0.012], [0.120, -0.032], [0.060, -0.038], [-0.110, -0.030]]);
  plate(worn, 0.044, [[-0.134, -0.006], [0.000, -0.006], [0.000, -0.052], [-0.106, -0.042]]);
  gpPart(g, 'magazine', () => {
    plate(park, 0.034, [[-0.098, -0.028], [-0.008, -0.028], [-0.014, -0.106], [-0.104, -0.092]]);
    for (const s of [-1, 1]) for (const z of [-0.082, -0.054, -0.028]) box(M.black, 0.0016, 0.044, 0.0065, s * 0.0188, -0.072, z, -0.06);
    plate(M.black, 0.037, [[-0.104, -0.088], [-0.013, -0.102], [-0.015, -0.112], [-0.106, -0.098]]);
  }, { x: 0, y: -0.028, z: -0.056 });
  grip(-0.036, 0.022);
  // ── the carry handle: a wire hoop down from the shroud and a ridged bar for the other hand
  for (const s of [-1, 1]) box(M.black, 0.0050, 0.084, 0.0050, s * 0.0248, 0.000, -0.118);
  box(M.black, 0.054, 0.0050, 0.0050, 0, 0.0420, -0.118);
  box(M.black, 0.030, 0.017, 0.078, 0, -0.046, -0.160); for (let i = 0; i < 4; i++) box(M.dark, 0.0315, 0.0186, 0.0060, 0, -0.046, -0.186 + i * 0.017);
  box(M.dark, 0.012, 0.024, 0.010, 0, -0.027, -0.192); box(M.dark, 0.050, 0.0070, 0.0080, 0, -0.041, -0.121);
  // ── the bipod: two drilled legs, splayed, with flat feet
  box(M.dark, 0.040, 0.016, 0.026, 0, -0.022, -0.234); oct(M.mid, 0.0070, 0.0070, 0.050, 0, -0.028, -0.234, 0, Math.PI / 2);
  const legs = [-1, 1].map(s => _hinged(g, s * 0.021, -0.028, -0.235, () => {
    box(worn, 0.0085, 0.136, 0.012, s * 0.0385, -0.090, -0.242, 0.12, 0, s * 0.30);
    for (let i = 0; i < 7; i++) { const t = i / 7, x = s * (0.0262 + t * 0.0345), y = -0.048 - t * 0.112, z = -0.237 - t * 0.013; box(hole, 0.0094, 0.0050, 0.0052, x, y, z, 0.12, 0, s * 0.30); }
    box(M.black, 0.024, 0.0060, 0.034, s * 0.061, -0.157, -0.251); box(M.dark, 0.012, 0.0070, 0.016, s * 0.060, -0.151, -0.250);
  }));
  // ── the stock: the open frame under the beam, the rubber butt pad, the rear monopod and its ring pin
  plate(M.black, 0.030, [[0.178, -0.044], [0.198, -0.052], [0.292, -0.068], [0.292, -0.047], [0.206, -0.036], [0.196, -0.030]]);
  plate(M.black, 0.026, [[0.172, -0.012], [0.190, -0.012], [0.204, -0.038], [0.186, -0.046]]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) bits.disc(M.steel, 0.0030, 0.0008, s * 0.0166, -0.0450 - i * 0.0036, 0.214 + i * 0.019);
  plate(M.dark, 0.036, [[0.268, -0.012], [0.292, -0.012], [0.292, -0.050], [0.276, -0.048]]);
  plate(M.black, 0.048, [[0.290, 0.042], [0.308, 0.040], [0.318, 0.018], [0.308, -0.004], [0.316, -0.072], [0.290, -0.072]]);
  oct(worn, 0.0072, 0.0072, 0.046, 0, -0.088, 0.270, -0.16); for (let i = 0; i < 4; i++) oct(M.dark, 0.0082, 0.0082, 0.0030, 0, -0.080 - i * 0.0072, 0.2713 + i * 0.0012, -0.16);
  oct(M.black, 0.017, 0.017, 0.0090, 0, -0.113, 0.2755, -0.16);
  { gpMesh(g, new THREE.TorusGeometry(0.010, 0.0018, 4, 10), M.mid, -0.0260, 0.006, 0.280, 0, Math.PI / 2); }
  // ── the scope: a wide objective bell, a thin tube with its turrets, a thick eyepiece with the cap flipped up
  const SY = 0.092;
  for (const z of [-0.052, 0.066]) { box(M.black, 0.030, 0.012, 0.022, 0, 0.0540, z); box(M.black, 0.016, 0.022, 0.018, 0, 0.0690, z); oct(M.black, 0.0192, 0.0192, 0.016, 0, SY, z); box(M.dark, 0.040, 0.006, 0.010, 0, SY, z); }
  rod(M.black, 0.0150, -0.094, 0.102, SY);
  oct(M.black, 0.0150, 0.0290, 0.040, 0, SY, -0.114); rod(M.black, 0.0290, -0.196, -0.133, SY); rod(M.dark, 0.0302, -0.198, -0.188, SY); rod(M.dark, 0.0300, -0.146, -0.140, SY);
  oct(M.black, 0.0215, 0.0150, 0.020, 0, SY, 0.110); rod(M.black, 0.0222, 0.119, 0.150, SY); rod(M.dark, 0.0236, 0.128, 0.138, SY); bits.knurl(0.0236, SY, 0.133, 0.0102); rod(M.dark, 0.0232, 0.148, 0.154, SY);
  box(M.black, 0.026, 0.026, 0.030, 0, SY, 0.006);
  oct(M.black, 0.0125, 0.0125, 0.022, 0, SY + 0.023, 0.006, 0); oct(M.dark, 0.0138, 0.0138, 0.010, 0, SY + 0.031, 0.006, 0); oct(M.pale, 0.0040, 0.0040, 0.002, 0, SY + 0.037, 0.006, 0);
  oct(M.black, 0.0125, 0.0125, 0.022, 0.023, SY, 0.006, 0, Math.PI / 2); oct(M.dark, 0.0138, 0.0138, 0.008, 0.032, SY, 0.006, 0, Math.PI / 2); bits.disc(M.pale, 0.0045, 0.0012, 0.036, SY, 0.006);
  box(M.black, 0.018, 0.018, 0.005, 0, SY + 0.029, 0.158, 0.55);                                                       // the rear lens cap, flipped open
  const cap = _hinged(g, 0, SY + 0.030, -0.198, () => { oct(M.black, 0.0270, 0.0270, 0.0050, 0, SY + 0.058, -0.200); oct(M.dark, 0.0200, 0.0200, 0.0062, 0, SY + 0.058, -0.200); box(M.black, 0.012, 0.008, 0.007, 0, SY + 0.032, -0.199); });   // the front one hangs loose on its hinge
  { gpMesh(g, new THREE.CircleGeometry(0.0255, 8, Math.PI / 8), new THREE.MeshBasicMaterial({ color: 0x2a3c58 }), 0, SY, -0.1986, 0, Math.PI); }
  g._sightLine = { space: g, rear: new THREE.Vector3(0, SY, 0.158), front: new THREE.Vector3(0, SY, -0.199) };
  bits.screws(0.0226, [[0.030, 0.140], [0.030, -0.096]], 0.0040); bits.screws(0.0196, [[-0.021, 0.100]], 0.0036); bits.dot(-0.0196, -0.023, 0.040); bits.grain(-0.036, 0.022, 0.0352);
  bits.loop(-0.016, -0.214);
  // the bench's greys (grip heel, trigger, rail teeth, screws) go black too; the screws and trigger keep a faint edge
  const black = new Map([[M.pale, M.dark], [M.mid, worn], [M.dark, worn], [M.steel, worn]]);
  g.traverse(m => { if (m.isMesh && black.has(m.material)) m.material = black.get(m.material); });
  finish(Y, -0.600, 0.032);
  g.userData.hands = { front: [-0.004, -0.046, -0.160] };      // the other hand takes the carry handle
  _milRecoil(g, cocking, 0.040);                               // the cocking handle runs back with every shot
  _floppyParts(g, [                                            // the loose bits: both bipod legs, the front lens cap and the sight tab ahead of the scope
    ...legs.map((pivot, i) => ({ pivot, kind: 'hang', stiff: i ? 105 : 92, damp: 2.1, kick: -5.5, x: [-0.95, 1.20], z: i ? [-0.24, 0.55] : [-0.55, 0.24] })),
    { pivot: cap, kind: 'flap', rest: -0.35, stiff: 120, damp: 2.4, gain: 5.5, kick: 11, x: [-1.45, 0.55], z: [-0.22, 0.22] },
    { pivot: sight, kind: 'tab', stiff: 170, damp: 2.8, gain: 4.5, kick: 12, x: [0, 1.25] },
  ]);
  return g;
}
function buildMegalodonP90() {
  const g=new THREE.Group(),alloy=new THREE.MeshStandardMaterial({color:0x405a66,metalness:.65,roughness:.35,flatShading:true,side:THREE.DoubleSide});
  const dark=GUN_MATS.inner(),edge=gpFinish(0x718d94,.32,.64,'steel');
  const luminous=new THREE.MeshBasicMaterial({color:0x76ebff,side:THREE.DoubleSide});
  const tooth=new THREE.MeshStandardMaterial({color:0xcad8dc,metalness:.42,roughness:.33,flatShading:true});
  g.add(buildFacetedSharkHull(alloy));
  const jaw=new THREE.Group();jaw.position.set(0,-.021,-.093);g.add(jaw);
  gpContouredPart(jaw,alloy,[[-.163,-.002],[-.139,-.023],[-.083,-.034],[-.012,-.021],[0,0],[-.069,.002]],.069);
  for(const side of [-1,1]){
    gpBox(g,luminous,.004,.007,.023,side*.038,.030,-.194,0,side*.28,.12);
    gpCyl(g,edge,.014,.014,.009,8,side*.043,-.011,-.093,0,Math.PI/2);
    for(let i=0;i<4;i++){
      gpBox(g,dark,.004,.016,.004,side*.050,.005,-.114+i*.012,.35);
      gpMesh(jaw, new THREE.ConeGeometry(.0065,.013,3), tooth, side*(.025+i*.002), .001, -.143+i*.024);
    }
    const wing=sharkFin(g,alloy,[[0,0],[-.061,-.025],[-.083,-.007],[-.045,.004]],side*.043,-.060);
    wing.rotateX(side*.73);
  }
  sharkFin(g,alloy,[[.031,.071],[.007,.025],[-.044,.003],[.002,-.022],[.021,-.057],[-.024,-.017],[-.034,.010]],0,.223);
  const dorsal=new THREE.Group();dorsal.position.set(0,.055,-.067);g.add(dorsal);
  sharkFin(dorsal,alloy,[[.049,0],[-.036,0],[-.060,.047],[-.016,.034]],0,0);
  sharkFin(dorsal,luminous,[[.020,.005],[-.035,.005],[-.052,.039],[-.031,.023]],.0006,0);
  gpPlate(g,dark,[[.098,-.016],[.114,-.037],[.091,-.086],[.049,-.088],[.037,-.052],[.044,-.027]],.036);
  gpMesh(g, new THREE.TorusGeometry(.019,.0036,5,12,Math.PI*1.1), edge, 0, -.045, .026, 0, Math.PI/2);
  gpBox(g,edge,.006,.018,.006,0,-.038,.026,.25);
  gpReflexSight(g,0,.116,.047,.050);
  gpOpenMuzzle(g,.014,.006,.023,0,.005,-.248,edge,dark);
  const flash=makeMuzzleFlash();flash.position.set(0,.005,-.265);g.add(flash);g._flash=flash;
  const mag=new THREE.Group();mag.position.set(0,.045,.011);g.add(mag);
  gpBox(mag,edge,.023,.013,.119,0,0,0);
  for(let i=0;i<6;i++)gpBox(mag,luminous,.024,.005,.007,0,0,-.043+i*.016);
  const fresh=mag.clone();fresh.visible=false;g.add(fresh);
  const dock=mag.position.clone(),front=new THREE.Vector3(0,-.041,-.382),mouth=new THREE.Vector3(0,-.009,-.173);
  const magGrip=new THREE.Vector3();
  let kick=0;
  g._shotPose=()=>{kick=1;jaw.rotation.x=-.18;};
  g._calm=()=>{kick=0;jaw.rotation.x=0;dorsal.rotation.z=1.15;mag.visible=true;mag.position.copy(dock);fresh.visible=false;};
  g._tick=(dt,now,assembling)=>{
    kick=Math.max(0,kick-dt*10);
    const ads=!assembling&&isADS&&weaponModels[currentWeaponIdx]===g;
    dorsal.rotation.z+=( (ads?0:1.15)-dorsal.rotation.z )*(1-Math.exp(-dt*17));
    const t=g._reloadStart&&g._reloadDur&&!g._inspectMode?(Date.now()-g._reloadStart)/g._reloadDur:-1;
    if(t<0||t>=1){jaw.rotation.x=-.18*kick;mag.visible=true;mag.position.copy(dock);fresh.visible=false;return;}
    jaw.rotation.x=-.62*_eqSm(Math.min(1,Math.max(0,(t-.12)/.16),Math.max(0,(.89-t)/.12)));
    mag.visible=t<.35||t>=.78;
    mag.position.copy(dock);
    if(t<.35){
      const eject=_eqSm(Math.max(0,(t-.19)/.16));
      mag.position.addScaledVector(new THREE.Vector3(-.14,.048,.045),eject);
    }
    fresh.visible=t>=.41&&t<.78;
    if(fresh.visible){
      fresh.position.copy(front);
      if(t<.54)fresh.position.y-=.14*(1-_eqSm((t-.41)/.13));
      else fresh.position.lerp(mouth,_eqSm((t-.54)/.24));
      const hand=g._hands?.front;
      if(hand){
        magGrip.copy(fresh.position);magGrip.x-=.023;magGrip.y-=.021;
        magGrip.z-=.035;
        hand.position.lerp(magGrip,_eqSm(Math.min(1,(t-.41)/.07,(.80-t)/.055)));
      }
    }
  };
  g._calm();g._kickZ=.017;g._greebled=true;g._handDetailed=true;g._blended=true;
  g.userData.realismDetailed=true;
  g.position.set(.12,-.10,-.26);return g;
}

function buildBlackoutPaintball() {
  const g=new THREE.Group();
  const shell=gpFinish(0x35383c,.24,.86,'steel'), armor=gpFinish(0x42464a,.18,.91,'steel');
  const rubber=gpFinish(0x191b1d,.99,0,'polymer'), recess=gpFinish(0x101214,1,0,'polymer');
  gpContouredPart(g,shell,[[-.132,-.018],[-.115,-.033],[.067,-.033],[.096,-.010],[.091,.024],[.070,.047],[-.112,.047],[-.135,.025]],.046);
  gpContouredPart(g,armor,[[-.125,.035],[-.116,.052],[.067,.052],[.089,.034],[.077,.027],[-.125,.027]],.048);
  for(const side of [-1,1]){
    gpContouredPart(g,armor,[[-.104,-.010],[-.088,-.020],[.034,-.020],[.054,-.005],[.045,.014],[-.096,.014]],.003,side*.023,.005);
    for(const z of [-.084,.035])gpCyl(g,recess,.0027,.0027,.0012,16,side*.026,-.003,z,0,Math.PI/2);
  }
  gpContouredPart(g,rubber,[[.003,-.023],[.051,-.025],[.069,-.057],[.073,-.105],[.063,-.121],[.033,-.116],[.022,-.087],[-.003,-.040]],.035);
  for(const side of [-1,1])for(let i=0;i<5;i++)gpBox(g,shell,.0018,.004,.025,side*.018,-.053-i*.010,.035+i*.004,.19);
  gpBox(g,shell,.012,.041,.007,0,-.041,-.042,-.24);
  gpBox(g,shell,.012,.007,.066,0,-.060,-.015);
  gpBox(g,armor,.005,.022,.006,0,-.041,-.017,.30);

  // The angular hopper sits directly on a wide feed block, not a tall neck.
  gpBox(g,armor,.043,.031,.043,0,.055,-.027);
  gpContouredPart(g,shell,[[-.101,.071],[-.077,.057],[.046,.057],[.070,.076],[.059,.105],[-.072,.109],[-.097,.094]],.067,0,.012);
  gpContouredPart(g,armor,[[-.093,.092],[-.072,.111],[.055,.107],[.066,.092],[.052,.088],[-.085,.088]],.068,0,.006);
  gpBox(g,rubber,.018,.008,.013,0,.095,.062,-.20);

  // Full-length fore-end with low-profile vents and an open muzzle.
  gpContouredPart(g,armor,[[-.269,-.005],[-.256,-.023],[-.118,-.023],[-.109,.031],[-.253,.031],[-.269,.017]],.038);
  for(const side of [-1,1])for(let i=0;i<5;i++)gpBox(g,recess,.0012,.007,.013,side*.0204,.006,-.156-i*.020,0,0,.10);
  for(let i=0;i<4;i++)gpBox(g,rubber,.032,.003,.009,0,-.025,-.164-i*.024);
  gpOpenMuzzle(g,.011,.008,.061,0,.008,-.291,shell,recess);

  // The air cylinder doubles as a shoulder stock, with a rubber butt pad.
  gpBox(g,armor,.036,.035,.043,0,-.006,.100);
  gpCyl(g,shell,.026,.026,.118,32,0,-.008,.165);
  for(const z of [.117,.207])gpCyl(g,rubber,.027,.027,.009,32,0,-.008,z);
  gpContouredPart(g,rubber,[[.212,.023],[.232,.022],[.234,-.050],[.218,-.055],[.209,-.033]],.048);
  gpBox(g,armor,.038,.008,.086,0,.019,.168);

  for(const z of [.036,-.207]){
    gpBox(g,armor,.033,.008,.013,.034,.029,z);
    gpBox(g,shell,.010,.019,.011,.046,.039,z);
  }
  for(const x of [.042,.050])gpBox(g,rubber,.003,.007,.006,x,.050,.036);
  gpBox(g,armor,.003,.008,.004,.046,.049,-.207);
  g._sightLine={space:g,rear:new THREE.Vector3(.046,.053,.036),front:new THREE.Vector3(.046,.053,-.207)};
  const flash = gpNoFlash();
  flash.position.set(0,.008,-.328);flash.visible=false;g.add(flash);
  g._flash=flash;g._kickZ=.006;g._greebled=true;g._handDetailed=true;g._hasDefaultAimer=true;
  g.position.set(.12,-.1,-.25);return g;
}

function buildSheriffRevolver() {
  const g=new THREE.Group();
  const nickel=new THREE.MeshPhongMaterial({color:0xb9c4ce,shininess:190,specular:0xffffff});
  const blued=new THREE.MeshPhongMaterial({color:0x343c46,shininess:150,specular:0xc0d4e8});
  const brass=new THREE.MeshPhongMaterial({color:0xc99b47,shininess:180,specular:0xffe6a7});
  const walnut=new THREE.MeshPhongMaterial({color:0x62301d,shininess:50,specular:0xbc8b62});
  const grain=new THREE.MeshPhongMaterial({color:0x311b15,shininess:30});
  const inner=GUN_MATS.inner();
  gpBox(g,nickel,.025,.043,.078,0,.012,.018);
  gpBox(g,blued,.021,.007,.069,0,.037,.013);
  gpPart(g,'main',()=>{
    gpCyl(g,blued,.020,.020,.047,36,0,.012,-.015);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,x=Math.cos(a),y=Math.sin(a);
      gpCyl(g,inner,.0043,.0043,.049,12,x*.0125,.012+y*.0125,-.015);
      gpBox(g,nickel,.002,.004,.027,x*.0198,.012+y*.0198,-.014,0,0,-a);
    }
    gpCyl(g,brass,.003,.003,.050,12,0,.012,-.015);
  },{x:0,y:.012,z:-.015});
  g._parts.main._chambers=6;
  // Return along the bore so the octagonal barrel has an actual recessed opening.
  const profile=[[.0105,0],[.009,.162],[.0045,.162],[.0045,.145],[.0045,0],[.0105,0]].map(p=>new THREE.Vector2(...p));
  gpMesh(g, new THREE.LatheGeometry(profile,8), blued, 0, .012, -.039, -Math.PI/2);
  gpCyl(g,nickel,.003,.003,.137,16,.008,-.003,-.113);
  gpCyl(g,brass,.004,.004,.009,16,.008,-.003,-.046);
  gpBox(g,nickel,.003,.008,.007,0,.024,-.190);
  [-1,1].forEach(sd=>gpBox(g,blued,.003,.005,.010,sd*.005,.043,.043));
  const gripOutline=[[.041,-.004],[.065,-.010],[.072,-.039],[.083,-.082],[.071,-.097],[.033,-.092],[.042,-.068],[.036,-.033]];
  gpPlate(g,brass,gripOutline,.026,0);
  [-1,1].forEach(sd=>{
    gpPlate(g,walnut,[[.044,-.017],[.061,-.019],[.065,-.043],[.076,-.081],[.068,-.089],[.040,-.086],[.048,-.064],[.042,-.037]],.005,sd*.014);
    for(let j=0;j<3;j++){
      const points=[[-.028,.048],[-.047,.050+j*.003],[-.068,.057+j*.004],[-.083,.053+j*.005]].map(([y,z])=>new THREE.Vector3(sd*.017,y,z));
      const path=new THREE.CatmullRomCurve3(points);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(path,16,.0005,4,false),grain));
    }
    gpCyl(g,brass,.0025,.0025,.002,12,sd*.018,-.057,.055,0,Math.PI/2);
    const star=new THREE.Shape();
    for(let i=0;i<12;i++){const a=i*Math.PI/6,r=i%2?.0033:.0065,x=Math.cos(a)*r,y=Math.sin(a)*r;if(i)star.lineTo(x,y);else star.moveTo(x,y);}
    star.closePath();
    gpMesh(g, new THREE.ShapeGeometry(star), brass, sd*.0178, -.033, .051, 0, sd*Math.PI/2);
    // Shallow scrollwork stays on the metal frame rather than floating beside it.
    for(let j=0;j<2;j++){
      const points=[];
      for(let k=0;k<=24;k++){const a=k/24*Math.PI*2;points.push(new THREE.Vector3(sd*.0128,.006+Math.sin(a)*.006*(1-k/32),.024+j*.014+Math.cos(a)*.006*(1-k/32)));}
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,.0006,5,false),brass));
    }
  });
  const guard=new THREE.Mesh(new THREE.TorusGeometry(.016,.0026,10,32),brass);
  guard.rotation.y=Math.PI/2;guard.position.set(0,-.016,.022);guard.scale.set(1.15,1,1);g.add(guard);
  gpBox(g,nickel,.004,.014,.004,0,-.008,.024,-.23);
  gpBox(g,blued,.006,.014,.013,0,.043,.054,-.5);
  gpBox(g,nickel,.007,.004,.011,0,.049,.058,-.5);
  return gpDone(g, { muzzle: [.012, -.207], kick: .022, held: HELD_PISTOL });
}

function buildFinalNoticeRevolver() { return buildRevolver(true); }
function buildRelicSix() {
  const g = new THREE.Group();
  const titanium = gpFinish(0x34383c, .35, .76, 'steel');
  const edge = gpFinish(0x51565a, .29, .78, 'steel');
  const bronze = gpFinish(0x9c7048, .38, .74, 'steel');
  const dark = gpFinish(0x191c20, .44, .48, 'steel');
  const grip = gpFinish(0x16171a, .76, .05, 'polymer');
  const red = gpFinish(0x7d2829, .49, .36, 'steel');
  const plate = (mat, points, width, x = 0) => gpContouredPart(g, mat, points, width, x, .0025);
  // Two flanking rails reach past the barrel. The bore remains open between them.
  const rail = [[-.204,.006],[-.193,.032],[-.130,.039],[-.043,.025],[-.025,.015],[-.047,-.016],[-.178,-.013]];
  for (const side of [-1, 1]) {
    plate(titanium, rail, .009, side * .018);
    plate(edge, [[-.197,.011],[-.191,.025],[-.139,.032],[-.087,.024],[-.145,.015]], .002, side * .023);
    plate(bronze, [[-.066,-.010],[-.041,-.012],[-.022,.006],[-.032,.016],[-.056,.009]], .004, side * .017);
  }
  gpOpenMuzzle(g, .0092, .0047, .123, 0, .013, -.111, dark, dark);
  gpBox(g, edge, .045, .009, .033, 0, .031, -.052);
  gpBox(g, titanium, .045, .010, .100, 0, -.018, .002);
  plate(titanium, [[-.039,.036],[.028,.042],[.068,.029],[.066,.004],[.031,.002],[.018,.028],[-.039,.028]], .024);
  plate(edge, [[.022,.029],[.071,.026],[.078,.009],[.054,-.012],[.019,-.016],[.017,.004]], .008, .016);
  plate(dark, [[-.012,-.013],[.048,-.014],[.060,-.032],[.038,-.045],[.000,-.029]], .008, -.017);
  gpCyl(g, bronze, .0056, .0056, .047, 10, 0, -.012, .024, 0, Math.PI / 2);
  gpCyl(g, bronze, .0043, .0043, .037, 10, 0, .025, .045, 0, Math.PI / 2);
  gpBox(g, red, .0015, .0038, .015, .021, .015, .050);

  const radius = .025, drumY = .012, drumZ = -.010;
  const cage = gpPart(g, 'main', () => {
    for (const z of [-.030, .010]) {
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        const x = Math.cos(a) * radius, y = drumY + Math.sin(a) * radius;
        const b = a + Math.PI / 3;
        const nx = Math.cos(b) * radius, ny = drumY + Math.sin(b) * radius;
        gpBox(g, edge, radius + .001, .004, .004, (x + nx) / 2, (y + ny) / 2, z, 0, 0, Math.atan2(ny - y, nx - x));
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, x = Math.cos(a), y = Math.sin(a);
      gpBox(g, titanium, .004, .004, .040, x * radius, drumY + y * radius, drumZ, 0, 0, a);
      gpOpenMuzzle(g, .0055, .0037, .039, x * .016, drumY + y * .016, drumZ, bronze, dark);
      gpCyl(g, edge, .0061, .0061, .003, 10, x * .016, drumY + y * .016, -.023);
    }
    gpCyl(g, bronze, .0032, .0032, .051, 10, 0, drumY, drumZ);
  }, { x: 0, y: drumY, z: drumZ });
  cage.name = 'relic-six-cage';
  cage._chambers = 6;

  plate(titanium, [[.052,.010],[.071,-.014],[.086,-.056],[.084,-.099],[.071,-.109],[.064,-.101],
    [.070,-.082],[.071,-.056],[.064,-.033],[.041,-.007]], .023);
  plate(edge, [[.033,-.012],[.045,-.027],[.050,-.057],[.059,-.092],[.074,-.100],[.070,-.110],
    [.054,-.105],[.041,-.084],[.033,-.048],[.025,-.020]], .023);
  plate(grip, [[.045,-.035],[.062,-.031],[.071,-.051],[.068,-.077],[.059,-.085],[.049,-.071]], .023);
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++)
    gpBox(g, dark, .0015, .002, .015, side * .013, -.041 - i * .005, .054 + i * .0018, .28);
  gpBox(g, bronze, .029, .007, .025, 0, -.101, .069, .18);
  gpMesh(g, new THREE.TorusGeometry(.018, .0027, 7, 22, Math.PI * 1.15), dark, 0, -.023, .024, 0, Math.PI / 2, -.45);
  gpBox(g, bronze, .004, .014, .006, 0, -.021, .023, .23);

  const hammer = gpPart(g, 'hammer', () => {
    plate(bronze, [[.054,.024],[.075,.034],[.082,.057],[.072,.065],[.063,.061],[.069,.054],[.064,.044],[.051,.038]], .010);
    gpCyl(g, edge, .0045, .0045, .012, 10, 0, .031, .061, 0, Math.PI / 2);
  }, { x: 0, y: .031, z: .061 });
  hammer.name = 'relic-six-hammer';
  gpBox(g, dark, .008, .009, .008, 0, .039, -.185);
  gpBox(g, edge, .003, .009, .004, 0, .044, -.185);
  for (const side of [-1, 1]) gpBox(g, edge, .004, .009, .008, side * .006, .044, .044);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, .047, .044), front: new THREE.Vector3(0, .047, -.185) };
  const flash = makeMuzzleFlash();
  flash.position.set(0, .013, -.207); g.add(flash);
  let firedAt = -Infinity;
  g._shotPose = () => { firedAt = performance.now() / 1000; hammer.rotation.x = -.44; return flash; };
  g._tick = (dt, now, assembling) => {
    hammer.rotation.x = assembling ? 0 : -.44 * (1 - _eqSm((now - firedAt) / .16));
  };
  g._calm = () => { firedAt = -Infinity; hammer.rotation.x = 0; };
  g._flash = flash; g._kickZ = .022; g._greebled = g._handDetailed = true;
  g.position.set(.1, -.1, -.22);
  return g;
}

// ── 🔫🔫 Akimbo skins ─────────────────────────────────────────────────────────
// Each is ONE pistol of the pair (the left hand is the right one mirrored, so a side detail shows on the outside of both) and
// lives in the pair's shared frame, so the hands, the toe-in and the reload roll all fit it: the grip is at z .03-.056 with the
// trigger hand a little behind it, the muzzle at z -.15, a long magazine under the grip (a gun with a flush one sets `_magAt`). The contract with updateAkimboHands is
// the stock one: `_slide` is the part that runs back on every shot, `_flash` the muzzle flash, `_kickZ` the kick.
const _AKIMBO_GRIP = [[0.030,-0.014],[0.052,-0.036],[0.056,-0.104],[0.030,-0.112],[0.014,-0.052],[0.012,-0.018]];   // the grip profile the skins share
function _akimboFinish(g, slide, flashZ, flashY = 0.020) {
  const flash = makeMuzzleFlash(); flash.position.set(0, flashY, flashZ); g.add(flash);
  g._flash = flash; g._slide = slide; g._kickZ = 0.016; g._greebled = true; g._handDetailed = true;
  return g;
}
function _akimboGuard(g, mat, trigger, y = -0.026) {
  gpMesh(g, new THREE.TorusGeometry(0.016, 0.003, 6, 12, Math.PI * 1.05), mat, 0, y, 0.000, 0, Math.PI / 2, -0.35);
  gpBox(g, trigger, 0.004, 0.013, 0.004, 0, y + 0.006, 0.000, 0.2);
}

// ⚡ Apex pistols: a pair of black sidearms, lit red. One pistol of the pair (the left hand is this one mirrored). The slide
// is a flat-topped wedge with a long red strip down each flank, the energy cell hangs under the grip where the magazine
// would be and glows through a window, and the muzzle is an emitter: a shroud, a lit ring and a lens. The slide runs back
// on every shot like the others (the contract with updateAkimboHands), but what leaves is a red bolt.
function buildAkimboApex() {
  const g = new THREE.Group();
  const M = _milMats(), blk = gpFinish(0x23272e, .29, .74, 'steel'), panel = gpFinish(0x414650, .33, .72, 'steel');
  const red = new THREE.MeshBasicMaterial({ color: 0xff243a }), dim = gpFinish(0x861321,.34,.55,'steel');
  const slide = new THREE.Group(); g.add(slide);
  gpContouredPart(slide,blk,[[-.139,.011],[-.136,.026],[-.113,.040],[-.017,.041],[.027,.038],[.039,.027],[.033,.010],[-.109,.008]],.027);
  gpContouredPart(g,panel,[[-.139,.013],[-.130,-.004],[-.057,-.009],[-.018,-.023],[.035,-.022],[.056,-.009],[.038,.011]],.026);
  gpBox(slide,panel,.014,.004,.109,0,.041,-.060);
  [-1, 1].forEach(sx => {
    const x = sx * .014;
    gpPlate(slide,panel,[[-.117,.030],[-.104,.036],[-.054,.036],[-.065,.031]],.002,x);
    gpPlate(slide,M.dark,[[-.100,.018],[-.088,.029],[-.044,.029],[-.052,.018]],.0024,x);
    for(let i=0;i<3;i++)gpBox(slide,red,.002,.0035,.008,sx*.0156,.023,-.087+i*.012,.38);
    for(let i=0;i<5;i++)gpBox(slide,M.dark,.002,.017,.0035,x,.025,.023-i*.006,.30);
    gpCyl(g,M.bright,.0028,.0028,.002,10,sx*.014,.004,.028,0,Math.PI/2);
    gpBox(g,dim,.0018,.004,.036,sx*.014,-.002,-.092);
  });
  for(const sx of [-1,1])gpBox(slide,panel,.004,.007,.008,sx*.006,.044,.026);
  gpBox(slide,red,.0035,.005,.005,0,.045,-.112);
  gpOpenMuzzle(g,.012,.006,.037,0,.020,-.149,panel,M.dark,true);
  gpMesh(g, new THREE.TorusGeometry(.008,.0013,6,24), red, 0, .020, -.165);
  gpPlate(g,M.black,_AKIMBO_GRIP,.028);
  for(const sx of [-1,1]){
    gpPlate(g,GUN_MATS.grip(),[[.023,-.032],[.043,-.042],[.048,-.095],[.029,-.103],[.017,-.057]],.003,sx*.014);
    for(let i=0;i<4;i++)gpBox(g,M.dark,.0017,.002,.012,sx*.016,-.050-i*.010,.033+i*.0015,.26);
  }
  gpContouredPart(g,blk,[[.028,-.098],[.056,-.097],[.066,-.146],[.055,-.156],[.032,-.148]],.023);
  gpBox(g,dim,.024,.006,.028,0,-.149,.051,.24);
  gpBox(g,panel,.028,.005,.031,0,-.154,.052,.24);
  _akimboGuard(g,panel,M.bright);
  _akimboFinish(g, slide, -0.172);
  const eject = _akimboBits(g, { geo: new THREE.BoxGeometry(0.0042, 0.0042, 0.0115), mat: _skM(0xff3a48, 120, 0xffc0c8), at: [0.0125, 0.027, -0.030], v: [0.55, 0.38, 0.08], spread: 0.16, life: 0.55, grav: 2.4, spin: 14, n: 4 });
  g._tick = (dt) => eject(dt);                                                      // (its casings are the red of its light)
  return g;
}
function buildAkimboApexPair() {
  const root = _akimboPair(buildAkimboApex);
  // The flash is makeMuzzleFlash(), orange all through: repaint it red (the core sphere is child 1 and also sets the colour of the light)
  root._akimbo.flashes.forEach(f => f.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.color) return;
    if (o === f.children[1]) o.material.color.setHex(0xff6a74);
    else o.material.color.setHex(o.material.color.getHex() === 0xffffff ? 0xffe0e2 : 0xff2a3a);
  }));
  return root;
}
function buildBlaster() {
  // 🔴 Pistol -> sci-fi blaster. A matte black sidearm with a wedge-cut slide, a
  // vented flank, a fin-guarded emitter at the front and an energy cell in the
  // body. Everything that is not black is red and lit: the light strips down both
  // sides, the cell, the three rings and the lens of the emitter, the front sight,
  // the trigger. (It was a toy: cream and blue plastic.)
  const g = new THREE.Group();
  const inner = GUN_MATS.inner(), steel = GUN_MATS.steel();
  const black = new THREE.MeshPhongMaterial({ color: 0x2b2f35, shininess: 150, specular: 0x8a929c });
  const grip  = new THREE.MeshPhongMaterial({ color: 0x25282d, shininess: 60, specular: 0x4a5058 });
  const red   = new THREE.MeshBasicMaterial({ color: 0xff2a3a });                 // lit
  const dim   = new THREE.MeshBasicMaterial({ color: 0xc01828 });                 // lit, lower
  gpPlate(g, black, [                                                              // the body: one wedge-cut side profile
    [0.054, 0.030], [0.030, 0.042], [-0.040, 0.042], [-0.100, 0.034], [-0.140, 0.022],
    [-0.146, 0.000], [-0.120, -0.010], [-0.040, -0.012], [0.020, -0.014], [0.054, -0.004],
  ], 0.030, 0);
  gpBox(g, steel, 0.012, 0.006, 0.100, 0, 0.0455, -0.040);                         // spine rail
  [-1, 1].forEach(sx => gpBox(g, steel, 0.003, 0.008, 0.004, sx * 0.006, 0.052, 0.040)); // rear sight
  gpBox(g, red, 0.003, 0.008, 0.004, 0, 0.050, -0.120);                            // front sight, lit
  [-1, 1].forEach(sx => {
    const x = sx * 0.0153;
    gpBox(g, red, 0.002, 0.004, 0.110, x, 0.020, -0.075);                          // the long light strip
    gpBox(g, dim, 0.002, 0.0025, 0.060, x, 0.006, -0.050);                         // and a shorter one under it
    for (let i = 0; i < 3; i++) gpBox(g, inner, 0.0022, 0.009, 0.004, x, 0.032, -0.004 - i * 0.012);  // vents
    gpBox(g, steel, 0.0025, 0.016, 0.038, x, -0.001, 0.008);                       // frame round the cell window
    gpBox(g, red, 0.0030, 0.010, 0.030, x * 1.003, -0.001, 0.008);                 // the energy cell, lit
    gpBox(g, steel, 0.004, 0.024, 0.040, sx * 0.017, 0.012, -0.168);               // the fins that guard the emitter
    gpBox(g, dim, 0.002, 0.046, 0.003, sx * 0.0178, -0.062, 0.064);                // light line down the grip
  });
  // The emitter: a short shroud with three lit rings and the lens at the end.
  gpCyl(g, steel, 0.0135, 0.0155, 0.052, 14, 0, 0.012, -0.172);
  [-0.156, -0.172, -0.188].forEach(z => gpCyl(g, red, 0.0166, 0.0166, 0.003, 14, 0, 0.012, z));
  gpCyl(g, red, 0.0085, 0.0085, 0.004, 12, 0, 0.012, -0.199);
  gpMesh(g, new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.30, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.012, -0.202);
  gpPlate(g, grip, [[0.044,-0.016],[0.074,-0.030],[0.078,-0.096],[0.050,-0.112],[0.026,-0.054],[0.026,-0.022]], 0.035, 0);
  gpBox(g, steel, 0.010, 0.004, 0.040, 0, -0.036, -0.002);                         // angular trigger guard
  gpBox(g, steel, 0.010, 0.024, 0.004, 0, -0.025, -0.020);
  gpBox(g, red, 0.005, 0.016, 0.005, 0, -0.024, 0.010, 0.2);                       // trigger, lit
  // Red, like the rest of it (makeMuzzleFlash is orange all through and only exposes its
  // heart as .material, which triggerMuzzleBlast also uses for the light and the sparks).
  const flash = makeMuzzleFlash();
  flash.traverse(o => {
    if (!o.isMesh || !o.material || !o.material.color) return;
    if (o === flash.children[1]) o.material.color.setHex(0xff6a74);
    else o.material.color.setHex(o.material.color.getHex() === 0xffffff ? 0xffe0e2 : 0xff2a3a);
  });
  return gpDone(g, { muzzle: [0.012, -0.206], kick: 0.012, flash, held: HELD_PISTOL });
}

function buildTridentProtocol() {
  const g=new THREE.Group(),alloy=gpFinish(0x29343f,.32,.78,'steel');
  const edge=gpFinish(0x667786,.34,.68,'steel'),dark=GUN_MATS.inner(),grip=GUN_MATS.grip();
  const blue=new THREE.MeshBasicMaterial({color:0x219eff,toneMapped:false});
  gpContouredPart(g,alloy,[[-.134,.005],[-.113,.052],[.075,.049],[.119,.031],[.101,-.021],[.052,-.042],[-.098,-.030]],.053);
  gpContouredPart(g,edge,[[.083,.030],[.220,.039],[.238,.022],[.220,-.044],[.197,-.045],[.179,-.019],[.101,-.013]],.037);
  gpBox(g,grip,.040,.058,.012,0,-.009,.231);
  gpContouredPart(g,grip,[[.057,-.022],[.088,-.043],[.101,-.111],[.074,-.128],[.048,-.076],[.041,-.029]],.032);
  gpMesh(g, new THREE.TorusGeometry(.020,.0036,6,12,Math.PI*1.05), edge, 0, -.042, .018, 0, Math.PI/2);
  gpBox(g,edge,.005,.017,.006,0,-.035,.018,.25);
  gpReflexSight(g,0,.109,.028,.058);
  gpBox(g,alloy,.036,.012,.084,0,.053,.029);
  for(const side of [-1,1]){
    gpBox(g,dark,.004,.019,.120,side*.027,.018,-.020);
    gpBox(g,blue,.003,.004,.079,side*.030,.018,-.030);
    for(let i=0;i<4;i++)gpBox(g,edge,.004,.010,.004,side*.029,.029,-.045+i*.013,.30);
  }
  const chamberLight=new THREE.MeshBasicMaterial({color:0x1264a7,toneMapped:false});
  gpCyl(g,dark,.010,.010,.079,8,0,.017,-.151);
  gpCyl(g,chamberLight,.014,.014,.061,8,0,.017,-.160);
  for(const z of [-.195,-.139])gpCyl(g,edge,.0195,.0195,.006,8,0,.017,z);
  const cannonAxes=[[0,1],[-.866,-.5],[.866,-.5]],modules=[],fins=[];
  for(let i=0;i<cannonAxes.length;i++){
    const [x,y]=cannonAxes[i],housing=new THREE.Group();housing.name=['Top barrel','Lower left barrel','Lower right barrel'][i];g.add(housing);
    gpContouredPart(housing,alloy,[[-.133,-.012],[-.123,.013],[-.026,.014],[.027,.007],[.027,-.011],[-.071,-.014]],.027);
    gpOpenMuzzle(housing,.011,.006,.038,0,0,-.137,edge,dark,true);
    gpBox(housing,edge,.025,.006,.092,0,-.011,-.037);
    const lamp=new THREE.MeshBasicMaterial({color:0x1c69ac,toneMapped:false});
    gpBox(housing,lamp,.016,.005,.040,0,.014,-.050);
    const tip=makeMuzzleFlash();tip.position.z=-.159;housing.add(tip);
    const rail=new THREE.Group();rail.position.set(0,.017,-.124);g.add(rail);
    rail.rotation.z=Math.atan2(y,x)-Math.PI/2;
    const slider=gpBox(rail,edge,.009,1,.044,0,.5,0);slider.geometry.translate(0,.5,0);slider.position.y=0;
    const link=gpBox(rail,blue,.004,1,.047,0,0,0);link.geometry.translate(0,.5,0);
    modules.push({housing,lamp,tip,slider,link,x,y,kick:0,home:new THREE.Vector3(x*.021,.017+y*.021,-.132)});
  }
  for(const side of [-1,1]){
    const hinge=new THREE.Group();hinge.position.set(side*.026,.018,-.094);g.add(hinge);
    gpBox(hinge,edge,.026,.007,.075,side*.013,0,0);
    gpBox(hinge,blue,.022,.002,.054,side*.013,.004,0);
    fins.push(hinge);
  }
  const old=new THREE.Group();old.position.set(0,-.078,-.025);g.add(old);
  gpContouredPart(old,alloy,[[-.028,.051],[.018,.049],[.025,-.033],[.015,-.054],[-.020,-.051],[-.027,-.022]],.031);
  gpBox(old,blue,.032,.037,.007,0,-.005,-.020,.13);
  gpBox(old,edge,.036,.008,.049,0,-.052,-.002);
  const fresh=old.clone();fresh.visible=false;g.add(fresh);
  const dock=old.position.clone(),ammoHand=new THREE.Vector3();
  const origin=makeMuzzleFlash();origin.position.set(0,.017,-.286);g.add(origin);g._flash=origin;
  let order=0,lastShot=-Infinity,deployed=0,lastInspect=-1,clacks=0;
  const click=(freq,volume)=>{
    const ctx=getAudioCtx();if(ctx)metalClack(ctx,ctx.currentTime,ctx.destination,volume,freq,.034);
  };
  g._shotPose=()=>{
    const now=performance.now();
    if(now-lastShot>280)order=0;
    const m=modules[order];order=(order+1)%modules.length;lastShot=now;
    m.kick=1;click(910-order*120,.16);return m.tip;
  };
  function poseModules(spread,inspect,orbit){
    for(const m of modules){
      const a=Math.atan2(m.y,m.x)+orbit,r=.021+spread*.032+inspect*.050;
      const retreat=.027*m.kick;
      m.housing.position.set(Math.cos(a)*r,.017+Math.sin(a)*r,-.132+retreat+inspect*.095);
      m.housing.rotation.set(inspect*.27*Math.cos(a),inspect*.27*Math.sin(a),orbit);
      m.slider.scale.y=r;m.link.scale.y=r;
      m.slider.visible=m.link.visible=inspect<.13;
      m.lamp.color.setHex(m.kick>.21?0x96e5ff:0x1c69ac);
    }
  }
  g._calm=()=>{
    order=0;lastShot=-Infinity;deployed=0;lastInspect=-1;clacks=0;
    modules.forEach(m=>{m.kick=0;m.tip.visible=false;});
    fins.forEach((h,i)=>{h.rotation.z=i?-1.55:1.55;});
    poseModules(0,0,0);old.visible=true;old.position.copy(dock);fresh.visible=false;
  };
  g._tick=(dt,now,assembling)=>{
    if(assembling)return;
    const t=g._reloadStart&&g._reloadDur?(Date.now()-g._reloadStart)/g._reloadDur:1;
    const inspecting=g._inspectMode&&t<1,reload=!g._inspectMode&&t<1;
    const target=isADS&&weaponModels[currentWeaponIdx]===g&&!inspecting?1:0;
    deployed+=(target-deployed)*(1-Math.exp(-dt*17));
    const open=reload?_eqSm(Math.max(0,Math.min(1,(t-.09)/.20,(.93-t)/.15))):0;
    const spread=Math.max(deployed,open);
    const separate=inspecting?_eqSm(Math.max(0,Math.min(1,t/.22,(.96-t)/.18))):0;
    const orbit=inspecting?Math.PI*2*_eqSm(Math.min(1,Math.max(0,(t-.20)/.58))):0;
    if(inspecting){
      if(t<lastInspect)clacks=0;
      lastInspect=t;
      const dockTimes=[.81,.87,.93];
      while(clacks<3&&t>=dockTimes[clacks]){click(480+clacks*105,.28);clacks++;}
    }else{lastInspect=-1;clacks=0;}
    for(const m of modules)m.kick=Math.max(0,m.kick-dt*11);
    poseModules(spread,separate,orbit);
    if(inspecting&&t>.78)modules.forEach((m,i)=>{
      const remain=1-_eqSm(Math.max(0,Math.min(1,(t-.78-i*.055)/.055)));
      m.housing.position.lerp(m.home,1-remain);
      m.housing.rotation.x*=remain;m.housing.rotation.y*=remain;
      m.slider.visible=m.link.visible=remain<.08;
    });
    fins.forEach((hinge,i)=>{hinge.rotation.z=(i?-1:1)*1.55*(1-spread);});
    chamberLight.color.setHex(open>.12||separate>.12?0x58caff:0x1264a7);
    old.visible=!reload||t<.40||t>=.82;old.position.copy(dock);old.rotation.set(0,0,0);
    if(reload&&t<.40){
      const e=_eqSm(Math.max(0,(t-.22)/.18));
      old.position.y-=.17*e;old.rotation.x=e*.65;
    }
    fresh.visible=reload&&t>=.44&&t<.82;
    if(fresh.visible){
      const feed=_eqSm((t-.44)/.38);fresh.position.copy(dock);
      fresh.position.y-=.172*(1-feed);fresh.position.x-=.045*(1-feed);
      const hand=g._hands?.front;
      if(hand){ammoHand.copy(fresh.position);ammoHand.x-=.023;ammoHand.y-=.016;hand.position.lerp(ammoHand,.94);}
    }
  };
  g._calm();g._greebled=true;g._handDetailed=true;g._blended=true;g.userData.realismDetailed=true;
  g.position.set(.12,-.10,-.29);return g;
}

function buildIronExpress() {
  const g=new THREE.Group();
  const iron=gpFinish(0x22272b,.61,.48,'steel'), red=gpFinish(0x671822,.42,.59,'steel');
  const brass=gpFinish(0xc18c45,.31,.70,'steel'), steel=gpFinish(0x9aadb6,.37,.65,'steel');
  const soot=GUN_MATS.inner(), rubber=GUN_MATS.grip();
  const hot=new THREE.MeshBasicMaterial({color:0xff7820,toneMapped:false});
  const ember=new THREE.MeshBasicMaterial({color:0xffc06b,toneMapped:false});
  const group=(parent,name,x=0,y=0,z=0)=>{
    const node=new THREE.Group();node.name=name;node.position.set(x,y,z);parent.add(node);return node;
  };
  gpContouredPart(g,iron,[[-.114,-.027],[-.106,.042],[.095,.046],[.147,.029],
    [.154,-.019],[.119,-.038],[-.082,-.042]],.071);
  const stock=group(g,'folding tender',0,-.004,.120);
  gpContouredPart(stock,red,[[0,-.019],[.021,.020],[.192,.028],[.221,.010],
    [.214,-.048],[.109,-.059],[.035,-.036]],.048);
  gpBox(stock,rubber,.052,.065,.012,0,-.011,.214,.14);
  gpBox(stock,brass,.050,.004,.141,0,.016,.119);
  const trigger=group(g,'trigger assembly',0,-.032,.051);
  gpBox(trigger,iron,.026,.008,.063,0,-.028,0);
  for(const side of [-1,1]) gpBox(trigger,iron,.020,.031,.008,0,-.014,side*.029,side*.24);
  gpBox(trigger,brass,.005,.022,.005,0,-.011,.013,.32);

  const boiler=group(g,'boiler',0,.015,-.204);
  gpContouredPart(boiler,iron,[[-.171,-.029],[-.171,.025],[-.146,.041],[.120,.041],
    [.149,.026],[.142,-.029]],.069);
  gpBox(boiler,red,.074,.019,.267,0,.020,-.006);
  for(const side of [-1,1]){
    gpBox(boiler,brass,.003,.003,.258,side*.038,.024,-.007);
    for(let i=0;i<6;i++)gpBox(boiler,steel,.005,.009,.004,side*.039,.009,-.132+i*.043,.26);
    gpCyl(g,brass,.010,.010,.018,10,side*.039,.036,-.092,0,Math.PI/2);
    gpCyl(g,soot,.004,.004,.002,8,side*.049,.036,-.092,0,Math.PI/2);
  }
  for(const z of [-.114,-.047,.031,.097]) {
    gpBox(boiler,brass,.072,.003,.009,0,.042,z);
    for(const side of [-1,1])gpBox(boiler,brass,.004,.031,.009,side*.036,.025,z);
  }
  gpOpenMuzzle(g,.025,.010,.034,0,.015,-.385,brass,soot);
  gpReflexSight(g,0,.093,.102,.046);
  const stack=group(g,'retracting smokestack',0,.050,-.305);
  gpCyl(stack,iron,.012,.014,.040,12,0,.016,0,0);
  gpCyl(stack,brass,.019,.012,.014,12,0,.040,0,0);
  gpCyl(stack,soot,.014,.014,.0015,12,0,.0474,0,0);
  gpBox(g,iron,.043,.011,.040,0,.050,-.305);
  const cow=group(g,'hinged cowcatcher',0,-.016,-.363);
  for(let i=-4;i<=4;i++)gpBox(cow,steel,.0038,.004,.066,i*.009,-.005,-.022,.34,i*.055);
  gpBox(cow,red,.084,.009,.011,0,.003,.002);
  gpBox(cow,brass,.061,.006,.009,0,-.015,-.052);

  const cab=group(g,'folding cab',0,.016,.064);
  gpBox(cab,red,.080,.012,.097,0,.023,.004);
  gpBox(cab,brass,.077,.003,.009,0,.030,-.040);
  for(const x of [-.036,.036])for(const z of [-.031,.037])gpBox(cab,red,.010,.059,.012,x,-.008,z);
  gpBox(cab,red,.078,.020,.007,0,-.028,.041);
  const firebox=group(g,'furnace',0,.006,.048);
  for(const side of [-1,1]){
    gpBox(firebox,brass,.006,.040,.069,side*.037,0,0);
    gpBox(firebox,soot,.007,.029,.057,side*.041,0,0);
    for(let i=0;i<6;i++){
      gpMesh(firebox, new THREE.DodecahedronGeometry(.007,0), i%3===0?ember:hot, side*.046, -.005+(i%2)*.008, -.022+i*.009, i*.7, i*.4, i*.8);
    }
  }
  const door=group(g,'furnace door',.052,.006,.080);
  gpBox(door,iron,.007,.035,.065,0,0,-.032);
  gpBox(door,brass,.003,.006,.058,.004,.012,-.032);
  for(let i=0;i<4;i++)gpBox(door,hot,.003,.010,.003,.005,0,-.050+i*.011,.20);
  gpBox(door,brass,.008,.007,.008,.009,0,-.058);
  const dock=new THREE.Vector3(0,-.042,.049);
  const old=group(g,'coal cartridge');
  gpContouredPart(old,red,[[-.043,.013],[-.041,-.010],[-.026,-.029],[.037,-.027],[.045,-.012],[.041,.013]],.046);
  gpBox(old,soot,.040,.012,.071,0,.011,0);
  for(let i=0;i<5;i++){
    gpMesh(old, new THREE.DodecahedronGeometry(.007,0), i%2?hot:soot, i%2?.008:-.009, .016, -.026+i*.013, i*.82);
  }
  gpBox(old,brass,.049,.004,.068,0,-.017,0);
  const fresh=old.clone();fresh.name='incoming coal cartridge';g.add(fresh);

  const rigs=[];
  for(const side of [-1,1]){
    const rig=group(g,side<0?'left drive':'right drive',side*.045,-.004,0);
    const wheelZ=[-.258,-.141], wheels=wheelZ.map((z,i)=>{
      const wheel=group(rig,'driving wheel '+(i+1),0,0,z);
      gpCyl(wheel,iron,.042,.042,.009,16,0,0,0,0,Math.PI/2);
      gpMesh(wheel, new THREE.TorusGeometry(.036,.004,6,20), brass, side*.005, 0, 0, 0, Math.PI/2);
      for(let k=0;k<6;k++)gpBox(wheel,red,.005,.006,.064,side*.006,0,0,k*Math.PI/6);
      gpCyl(wheel,steel,.010,.010,.014,10,0,0,0,0,Math.PI/2);
      gpCyl(wheel,brass,.005,.005,.015,8,side*.007,.019,0,0,Math.PI/2);
      return wheel;
    });
    gpContouredPart(rig,iron,[[-.348,.008],[-.327,.021],[-.104,.020],[-.100,.005],
      [-.122,-.011],[-.315,-.011]],.022,side*.002,.003);
    gpBox(rig,red,.004,.006,.215,side*.014,.015,-.220);
    const rails=[-.269,-.151].map(z=>{
      const slide=gpBox(g,steel,.010,1,.016,side*.041,0,z);
      slide.geometry.translate(0,-.5,0);return slide;
    });
    const cylinder=gpCyl(rig,brass,.011,.011,.040,10,side*.011,0,-.329);
    gpBox(rig,iron,.025,.025,.018,side*.009,0,-.339);
    const cross=gpBox(rig,steel,.011,.012,.018,side*.014,0,-.31);
    const coupling=gpBox(rig,brass,.006,.006,1,0,0,0);
    const piston=gpBox(rig,steel,.005,.005,1,0,0,0);
    const shaft=gpBox(rig,steel,.004,.004,1,0,0,0);
    rigs.push({side,rig,wheels,wheelZ,rails,cylinder,cross,coupling,piston,shaft});
  }
  const flash=makeMuzzleFlash();flash.position.set(0,.015,-.406);g.add(flash);g._flash=flash;
  const puffs=Array.from({length:14},()=>{
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:_getGlowPuffTex(),color:0xf1f4ee,transparent:true,depthWrite:false}));
    sp.userData.eqFx=true;sp.visible=false;g.add(sp);return sp;
  });
  let angle=0, shotAt=-Infinity, shotBase=0, shotPending=false, ads=0, inspectRun=0, whistle=false, steamAt=-Infinity;
  const a=new THREE.Vector3(), b=new THREE.Vector3(), pin=new THREE.Vector3(), slider=new THREE.Vector3();
  const dz=new THREE.Vector3(), alongZ=new THREE.Vector3(0,0,1), handAt=new THREE.Vector3();
  const cartridgeGrip=new THREE.Vector3(-.025,-.013,.006);
  const link=(mesh,from,to)=>{
    dz.subVectors(to,from);
    mesh.position.copy(from).lerp(to,.5);mesh.scale.z=Math.max(.001,dz.length());
    mesh.quaternion.setFromUnitVectors(alongZ,dz.normalize());
  };
  function pose(deploy, aim, drive, thump){
    boiler.position.y=.015+.011*deploy;
    stock.position.z=.120-.094*deploy;stock.position.y=-.004-.031*deploy;
    stock.rotation.x=-.24*deploy;trigger.rotation.x=1.42*deploy;
    cab.position.y=.016+.070*deploy;cab.scale.y=.30+.70*deploy;
    cow.rotation.x=-1.35*(1-deploy);cow.position.y=-.016-.064*deploy;
    stack.position.y=.050-.043*aim+.026*deploy;
    for(const {side,rig,wheels,wheelZ,rails,cylinder,cross,coupling,piston,shaft} of rigs){
      const theta=drive+(side<0?0:Math.PI/2), crankY=.019*Math.cos(theta), crankZ=.019*Math.sin(theta);
      rig.position.y=-.004-.085*deploy;rig.position.x=side*(.045+.011*deploy);
      for(const rail of rails){rail.position.y=.012;rail.position.x=rig.position.x;rail.scale.y=.024+.085*deploy;}
      wheels.forEach(w=>{w.rotation.x=theta;});
      a.set(side*.013,crankY,wheelZ[0]+crankZ);
      b.set(side*.013,crankY,wheelZ[1]+crankZ);link(coupling,a,b);
      const head=-.258+crankZ-Math.sqrt(.065**2-crankY**2)-.010*thump;
      cross.position.z=head;slider.set(side*.016,0,head);
      pin.set(side*.016,crankY,wheelZ[0]+crankZ);link(piston,slider,pin);
      pin.set(side*.016,0,cylinder.position.z-.018);link(shaft,pin,slider);
    }
  }
  g._steamShot=()=>{
    shotBase=angle;shotAt=performance.now()/1000;shotPending=true;
    playSoundEvent('iron_express_steam',{volume:.58,minGap:90});
  };
  g._onMagazineEmpty=()=>playSoundEvent('iron_express_whistle',{short:true,volume:.92,minGap:0});
  g._calm=()=>{
    angle=ads=inspectRun=0;shotAt=steamAt=-Infinity;whistle=shotPending=false;
    pose(0,0,0,0);door.rotation.y=0;old.position.copy(dock);old.rotation.set(0,0,0);
    old.visible=true;fresh.visible=false;puffs.forEach(sp=>{sp.visible=false;});
    hot.color.setHex(0xff7820);ember.color.setHex(0xffc06b);
  };
  g._tick=(dt,now,assembling)=>{
    if(assembling)return;
    const t=g._reloadStart&&g._reloadDur?(Date.now()-g._reloadStart)/g._reloadDur:1;
    const inspect=g._inspectMode&&t<1,reload=!g._inspectMode&&t<1;
    const aim=isADS&&weaponModels[currentWeaponIdx]===g&&!inspect&&!reload;
    ads+=((aim?1:0)-ads)*(1-Math.exp(-dt*21));
    const deploy=inspect?_eqSm(Math.min(t/.27,(.97-t)/.22)):0;
    if(inspect){
      if(inspectRun!==g._reloadStart){inspectRun=g._reloadStart;whistle=false;steamAt=-Infinity;}
      if(!whistle&&t>=.54){
        whistle=true;steamAt=now;playSoundEvent('iron_express_whistle',{volume:1.15,minGap:0});
      }
    }else steamAt=-Infinity;
    const age=now-shotAt, firing=age>=0&&age<.13;
    if(firing)angle=shotBase+Math.PI/2*_eqSm(age/.092);
    else {
      if(shotPending){angle=shotBase+Math.PI/2;shotPending=false;}
      if(!aim)angle+=dt*(inspect?.82+deploy*16:reload?.23:.82);
    }
    const thump=firing?Math.sin(Math.PI*_eqSm(age/.115)):0;
    pose(deploy,ads,angle,thump);
    const service=reload?_eqSm((t-.09)/.19)*(1-_eqSm((t-.77)/.12)):0;
    door.rotation.y=-1.76*service-.27*deploy;
    const heat=Math.min(1,.24+.56*ads+.70*service+.45*deploy+thump*.6);
    hot.color.setRGB(1,.12+.31*heat,.007+.085*heat);
    ember.color.setRGB(1,.31+.40*heat,.04+.22*heat);
    old.visible=!reload||t<.39||t>=.81;old.position.copy(dock);old.rotation.set(0,0,0);
    if(reload&&t<.39){
      const e=_eqSm((t-.19)/.20);
      old.position.y-=.13*e;old.position.x+=.04*e;old.rotation.z=-.55*e;
    }
    fresh.visible=reload&&t>=.47&&t<.81;
    if(fresh.visible){
      const e=1-_eqSm((t-.47)/.34);
      fresh.position.copy(dock);fresh.position.y-=.145*e;fresh.position.x-=.054*e;fresh.rotation.z=.35*e;
      if(g._hands?.front){handAt.copy(fresh.position).add(cartridgeGrip);g._hands.front.position.lerp(handAt,.93);}
    }
    puffs.forEach((sp,i)=>{
      let u=-1,size=0;
      if(i<4&&!reload&&ads<.92){
        u=((now+i*.26)%1.08)/.71;size=.023+.041*u;
        if(u<1)sp.position.set(Math.sin(i+u*3)*.016*u,stack.position.y+.046+.070*u,-.305+.037*u);
      }else if(i>=4&&i<10){
        const side=i%2?1:-1;
        u=(age-Math.floor((i-4)/2)*.026)/.29;size=.026+.082*u;
        if(u>=0&&u<1)sp.position.set(side*(.046+.095*u),.036+.047*u,-.092+.053*u);
      }else if(i>=10&&inspect){
        u=(now-steamAt-(i-10)*.043)/.68;size=.070+.20*u;
        if(u>=0&&u<1)sp.position.set(Math.sin(i*2)*u*.065,stack.position.y+.048+.125*u,-.305+u*.093);
      }
      sp.visible=u>=0&&u<1;
      if(sp.visible){sp.scale.setScalar(size);sp.material.opacity=(i>=10?.79:.52)*(1-u);}
    });
  };
  g._calm();g._greebled=true;g._handDetailed=true;g._blended=true;g.userData.realismDetailed=true;
  g.position.set(.12,-.10,-.28);return g;
}

function buildParadoxGarand() {
  const g = new THREE.Group(), tau = Math.PI * 2;
  const porcelain = gpFinish(0xece6f4, .28, .24, 'ceramic');
  const violet = gpFinish(0x321b57, .34, .52, 'steel');
  const silver = new THREE.MeshPhysicalMaterial({
    color: 0xc5cbe3, metalness: .69, roughness: .26, iridescence: .82,
    iridescenceIOR: 1.4, iridescenceThicknessRange: [150, 440], clearcoat: .45,
  });
  const seam = new THREE.MeshBasicMaterial({ color: 0xb998f8 });
  const glazing = new THREE.MeshPhysicalMaterial({
    color: 0xc2aeed, opacity: .19, transparent: true, depthWrite: false,
    side: THREE.FrontSide, metalness: .26, roughness: .22, iridescence: .65,
  });
  const group = (parent, name, x = 0, y = 0, z = 0) => {
    const node = new THREE.Group(); node.name = name; node.position.set(x, y, z); parent.add(node); return node;
  };
  const beamGeo = new THREE.BoxGeometry(1, 1, 1);
  const forward = new THREE.Vector3(0, 0, 1), delta = new THREE.Vector3();
  const rod = (parent, mat, thickness) => {
    const m = new THREE.Mesh(beamGeo, mat);
    m.scale.set(thickness, thickness, 1); parent.add(m); return m;
  };
  const span = (m, a, b) => {
    delta.subVectors(b, a);
    m.position.copy(a).lerp(b, .5);
    m.scale.z = delta.length();
    m.quaternion.setFromUnitVectors(forward, delta.normalize());
  };
  const panel = (parent, mat, points, width) => gpContouredPart(parent, mat, points, width, 0, .003);

  const sectionZ = [-.146, -.022, .115];
  const sectionProfiles = [
    [[-.045,-.009],[-.038,.017],[-.017,.027],[.032,.027],[.044,.013],[.042,-.026],[.012,-.032]],
    [[-.041,-.023],[-.045,.005],[-.030,.026],[.030,.028],[.045,.009],[.026,-.012],[.025,-.032],[-.020,-.033]],
    [[-.045,-.024],[-.032,.026],[.012,.034],[.037,.021],[.046,.004],[.030,-.014],[.004,-.031]],
  ];
  const sections = sectionZ.map((z, i) => {
    const part = group(g, 'paradox-receiver-' + i, 0, .005, z);
    panel(part, porcelain, sectionProfiles[i], .047);
    gpBox(part, violet, .051, .010, i === 1 ? .043 : .061, 0, -.016, i === 2 ? -.008 : 0, i === 2 ? -.23 : 0);
    gpBox(part, silver, .036, .004, .063, 0, .028, .001);
    for (const side of [-1, 1]) gpBox(part, seam, .002, .003, .050, side * .025, .006, .003, -.17);
    return part;
  });
  const links = [];
  for (let gap = 0; gap < 2; gap++) for (let i = 0; i < 4; i++)
    links.push({ m: rod(g, i % 2 ? silver : seam, i % 2 ? .0022 : .00125), gap, i });

  // Counterpoint tubes cross in projection but stay off the sight axis.
  const barrelPoint = (t, side) => {
    const theta = t * 2.7 * Math.PI + side * Math.PI;
    const radius = .019 * Math.sin(Math.PI * t) + .011 * (1 - t);
    return new THREE.Vector3(radius * Math.cos(theta), .008 + radius * .80 * Math.sin(theta), -.168 - .206 * t);
  };
  for (let side = 0; side < 2; side++) {
    const curve = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => barrelPoint(i / 24, side)));
    const barrel = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, .006, 7, false), side ? violet : silver);
    barrel.name = 'paradox-barrel-' + side; g.add(barrel);
  }
  gpOpenMuzzle(g, .011, .0055, .023, 0, .008, -.380, silver, violet);
  gpBox(g, violet, .014, .028, .014, 0, .024, -.368);
  gpBox(g, porcelain, .003, .011, .004, 0, .044, -.368);
  for (const x of [-.009, .009]) gpBox(g, violet, .004, .011, .012, x, .045, .126);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, .046, .126), front: new THREE.Vector3(0, .046, -.368) };

  panel(g, violet, [[.060,-.021],[.105,-.020],[.153,-.059],[.124,-.105],[.095,-.091],[.068,-.047]], .033);
  gpBox(g, porcelain, .036, .008, .044, 0, -.088, .116, -.21);
  gpBox(g, silver, .005, .020, .006, 0, -.036, .058, .26);
  gpMesh(g, new THREE.TorusGeometry(.019, .0026, 6, 18, Math.PI * 1.25), violet, 0, -.041, .058, 0, Math.PI / 2, -.36);
  gpBox(g, porcelain, .047, .058, .012, 0, -.021, .331, .12);
  const stock = [-1, 1].map(side => {
    const frame = group(g, 'paradox-stock-frame', side * .012, -.012, .155);
    const vertices = [[0,.011,0],[side*.013,side < 0 ? .035 : .022,side < 0 ? .143 : .088],
      [-side*.016,-.038,.171],[side*.013,-.015,.091]]
      .map(p => new THREE.Vector3(...p));
    for (const [a, b] of [[0,1],[1,2],[2,0],[0,3],[3,2]]) span(rod(frame, side < 0 ? porcelain : silver, .0065), vertices[a], vertices[b]);
    return frame;
  });

  const core = group(g, 'paradox-dodecahedron', 0, .013, .051);
  // Three coplanar triangles form each pentagon. Collect them into one leaf
  // with a pivot along its outer edge, so the chamber opens instead of scaling.
  const solid = new THREE.DodecahedronGeometry(.028);
  const points = solid.attributes.position, groups = [];
  const normal = new THREE.Vector3(), other = new THREE.Vector3();
  for (let i = 0; i < points.count; i += 3) {
    const tri = [0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(points, i + j));
    normal.subVectors(tri[1], tri[0]).cross(other.subVectors(tri[2], tri[0])).normalize();
    let face = groups.find(f => f.normal.dot(normal) > .999);
    if (!face) { face = { normal:normal.clone(), points:[] }; groups.push(face); }
    for (const p of tri) if (!face.points.some(q => q.distanceToSquared(p) < 1e-10)) face.points.push(p);
  }
  solid.dispose();
  const leaves = groups.map((face, index) => {
    const center = face.points.reduce((c,p) => c.add(p), new THREE.Vector3()).divideScalar(5);
    const u = face.points[0].clone().sub(center).normalize(), v = face.normal.clone().cross(u);
    const pts = face.points.sort((a,b) => Math.atan2(a.dot(v),a.dot(u)) - Math.atan2(b.dot(v),b.dot(u)));
    const hinge = group(core, 'paradox-pentagon-' + index, pts[0].x, pts[0].y, pts[0].z);
    const axis = pts[1].clone().sub(pts[0]).normalize();
    const ring = pts.map(p => p.clone().lerp(center, .09).sub(pts[0]));
    for (let i = 0; i < 5; i++) span(rod(hinge, i === 0 ? violet : silver, .0028), ring[i], ring[(i+1)%5]);
    return { hinge, axis };
  });

  const magazine = group(g, 'paradox-ammo-vault', 0, -.046, -.016);
  const glass = new THREE.Mesh(new THREE.OctahedronGeometry(1), glazing);
  glass.scale.set(.035, .027, .078); magazine.add(glass);
  const vaultEdges = new THREE.EdgesGeometry(glass.geometry);
  const ends = vaultEdges.attributes.position;
  for (let i = 0; i < ends.count; i += 2) {
    span(rod(magazine, silver, .0014), new THREE.Vector3().fromBufferAttribute(ends, i).multiply(glass.scale),
      new THREE.Vector3().fromBufferAttribute(ends, i + 1).multiply(glass.scale));
  }
  vaultEdges.dispose();
  const ammo = group(magazine, 'paradox-cartridges');
  for (let i = 0; i < 8; i++) {
    const round = group(ammo, 'paradox-round-' + i);
    gpCyl(round, silver, .0031, .0033, .018, 7, 0, 0, 0);
    gpCyl(round, violet, .0036, .0036, .0025, 7, 0, 0, .010);
    gpMesh(round, new THREE.ConeGeometry(.003, .008, 7), seam, 0, 0, -.0125, -Math.PI / 2);
  }
  ammo._n = 8;
  g._parts = { ammo };
  const flash = makeMuzzleFlash(); flash.position.set(0, .008, -.392); g.add(flash);
  g._flash = flash; g._kickZ = .020; g._greebled = g._handDetailed = g._blended = true;
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  let phase = 0, shotAt = -Infinity;
  const pose = (time, fire, service, inspect) => {
    sections.forEach((part, i) => {
      const weight = .3 + .7 * inspect;
      part.position.x = Math.sin(time * 1.4 + 2 * i) * .007 * weight;
      part.position.y = .005 + Math.cos(time * 1.1 + 2 * i) * .004 * weight;
      part.position.z = sectionZ[i] + (i - 1) * .013 * inspect + .006 * fire * (2 - i);
      part.rotation.z = Math.sin(time * 1.15 + i * 2) * .08 * weight;
    });
    for (const {m, gap, i} of links) {
      const left = sections[gap], right = sections[gap+1], ang = i * tau / 4 + .50 * Math.sin(time * 2);
      a.copy(left.position).add(other.set(Math.cos(ang)*.023, Math.sin(ang)*.024, .037));
      b.copy(right.position).add(other.set(Math.cos(ang+.62)*.022, Math.sin(ang+.62)*.023, -.038));
      span(m, a, b);
    }
    core.rotation.set(time * .83, time * .57, time * .64 + fire * .22);
    for (const {hinge, axis} of leaves) hinge.quaternion.setFromAxisAngle(axis, -.91*fire - .55*service - .30*inspect);
    stock.forEach((part, i) => { part.rotation.z = Math.sin(time * 1.4 + i * Math.PI) * (.09 + .20 * inspect); });
    magazine.rotation.z = service * .29;
    magazine.position.y = -.046 - .015 * service;
    ammo.children.forEach((round, i) => {
      const ang = time * (1.4 + 2 * service) + tau * i / 8;
      round.position.set(Math.cos(ang) * .013, Math.sin(ang) * .009, Math.cos(ang + .85) * .037);
      round.rotation.set(.27 * Math.sin(ang), -.41 * Math.cos(ang), 0);
    });
  };
  g._shotPose = () => { shotAt = performance.now() / 1000; return flash; };
  g._calm = () => { phase = 0; shotAt = -Infinity; core.position.y = .013; pose(0, 0, 0, 0); };
  g._tick = (dt, now, assembling) => {
    if (assembling) return;
    phase += dt;
    const t = g._reloadStart && g._reloadDur ? (Date.now() - g._reloadStart) / g._reloadDur : 1;
    const active = t >= 0 && t < 1, arc = active ? _eqSm(Math.min(t / .24, (1 - t) / .21)) : 0;
    const age = now - shotAt;
    const fire = age >= 0 && age < .29 ? (1 - _eqSm(age / .29)) : 0;
    pose(phase, fire, g._inspectMode ? 0 : arc, g._inspectMode ? arc : 0);
    core.position.y = isADS && !g._inspectMode ? .002 : .013;
    // The orbit never creates rounds of its own, including during an inspect.
    if (weaponModels[currentWeaponIdx] === g) syncHeldAmmoModelForIndex(currentWeaponIdx);
  };
  g._calm(); g.position.set(.12, -.10, -.25);
  return g;
}
// 🌺 Lever Rifle -> Lest We Forget. A Remembrance Day skin that keeps the Lever Rifle exactly as it is: dark brown wood, charcoal metal and
// a muted bronze band, a flat five-petal poppy on each side of the receiver, LEST WE FORGET along the stock and 11 · 11 by the barrel.
// Inspect: the rifle tilts to show the poppy, three petals drift up off it and fade, and the rifle comes back. Looks only.
function buildRemembranceLever() {
  const g = buildLeverRifle();
  g.traverse(o => {                                              // re-colour the stock rifle's parts (clone first: the finishes are shared)
    if (!o.isMesh || !o.material || o === g._flash) return;
    for (let p = o; p; p = p.parent) if (p === g._flash) return;
    const tint = m => {
      if (!m || m.isMeshBasicMaterial || !m.color) return m;
      const c = m.clone(), k = c.color;
      if (k.r > k.b * 1.25 && k.r > 0.12) k.setHex(0x3b2515);   // the walnut -> dark brown
      else k.setHex(((k.r + k.g + k.b) / 3) > 0.3 ? 0x4a4e54 : 0x2a2d32);   // blued / steel -> charcoal (the bright fittings a shade lighter)
      return c;
    };
    o.material = Array.isArray(o.material) ? o.material.map(tint) : tint(o.material);
  });
  const bronze = new THREE.MeshPhongMaterial({ color: 0x8a6a32, shininess: 70, specular: 0xc9a766 });
  const red = new THREE.MeshBasicMaterial({ color: 0xd01c24, side: THREE.DoubleSide });
  const black = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, side: THREE.DoubleSide });
  const ease = u => u * u * (3 - 2 * u), clamp01 = u => Math.max(0, Math.min(1, u));
  const lettering = (text, w, h, px) => {
    let tex = null;
    try {
      const c = document.createElement('canvas'); c.width = 512; c.height = Math.max(16, Math.round(512 * h / w));
      const x = c.getContext('2d');
      x.fillStyle = '#b08a48'; x.font = 'bold ' + px + 'px Georgia, "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text, c.width / 2, c.height / 2 + 1);
      tex = new THREE.CanvasTexture(c);
    } catch (e) { tex = null; }
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, color: tex ? 0xffffff : 0xb08a48, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  };
  // a flat five-petal poppy facing sideways (sd = -1 the left of the rifle, 1 the right)
  const petalGeo = new THREE.CircleGeometry(0.0058, 14); petalGeo.scale(1, 1.35, 1);
  const poppy = sd => {
    const f = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2, p = new THREE.Mesh(petalGeo, red);
      p.position.set(Math.sin(a) * 0.0068, Math.cos(a) * 0.0068, 0); p.rotation.z = -a; f.add(p);
    }
    gpMesh(f, new THREE.CircleGeometry(0.0033, 12), black, 0, 0, sd * 0.0002 + 0.0002);
    f.rotation.y = sd * Math.PI / 2;
    return f;
  };
  for (const sd of [-1, 1]) {
    const p = poppy(sd); p.position.set(sd * 0.0158, 0.012, 0.084); g.add(p);
    const t = lettering('LEST WE FORGET', 0.118, 0.013, 54); t.position.set(sd * 0.0213, -0.026, 0.203); t.rotation.y = sd * Math.PI / 2; g.add(t);
    const d = lettering('11 · 11', 0.054, 0.0105, 52); d.position.set(sd * 0.0113, 0.014, -0.220); d.rotation.y = sd * Math.PI / 2; g.add(d);
  }
  gpBox(g, bronze, 0.043, 0.051, 0.008, 0, 0.001, -0.112);        // the narrow bronze band round the handguard
  gpBox(g, bronze, 0.043, 0.051, 0.003, 0, 0.001, -0.103);
  // three loose petals for the inspect
  const loose = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(petalGeo, new THREE.MeshBasicMaterial({ color: 0xd01c24, transparent: true, opacity: 1, depthWrite: false, side: THREE.DoubleSide }));
    m.visible = false; m.userData.eqFx = true; g.add(m); loose.push(m);
  }
  g._calm = () => { for (const m of loose) m.visible = false; };
  g._tick = (dt, now, assembling) => {
    if (assembling) { for (const m of loose) m.visible = false; return; }
    const t0 = g._reloadStart && g._reloadDur ? (Date.now() - g._reloadStart) / g._reloadDur : -1;
    const inspecting = !!g._inspectMode && t0 >= 0 && t0 < 1;
    loose.forEach((m, i) => {
      const k = inspecting ? (t0 - (0.30 + i * 0.07)) / 0.34 : -1;
      m.visible = k > 0 && k < 1;
      if (!m.visible) return;
      m.position.set(-0.0185 - 0.012 * k + Math.sin(now * 3 + i * 2) * 0.004, 0.014 + 0.075 * ease(k), 0.084 + (i - 1) * 0.012 + Math.cos(now * 2.4 + i) * 0.004);
      m.rotation.set(k * 2 + i, Math.PI / 2 + Math.sin(now * 2 + i) * 0.5, k * 3 - i);
      m.material.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      m.scale.setScalar(0.8 + 0.2 * Math.sin(now * 5 + i));
    });
  };
  return g;
}

function buildCrimsonVector() { return buildVectorSMG(true,true); }
function buildVectorSMG(stockDetail = false, crimson = false) {
  // 🔫 KRISS Vector: the angular chassis with the deep offset lower, vertical
  // pistol magazine, folding stock and a full-length top rail.
  const g = new THREE.Group();
  const steel = GUN_MATS.steel(), blued = GUN_MATS.blued(), bright = GUN_MATS.bright();
  const poly = GUN_MATS.polymer(), inner = GUN_MATS.inner();
  const shell=crimson?gpFinish(0xa71b24,.43,.46,'steel'):poly;
  // Upper chassis, in profile: flat deck, stepped nose, the offset lower behind
  // the grip that gives the Vector its unmistakable outline.
  gpPlate(g, shell, crimson ? [
    [-.170,.015],[-.154,.037],[.122,.037],[.149,.019],[.149,-.014],
    [.106,-.017],[.064,-.019],[.034,-.045],[.020,-.101],[-.033,-.101],
    [-.048,-.062],[-.082,-.026],[-.166,-.011],
  ] : [
    [-0.170,0.008],[-0.156,0.030],[-0.030,0.030],[-0.020,0.040],[0.096,0.040],
    [0.108,0.020],[0.150,0.018],[0.150,-0.014],[0.104,-0.018],[0.096,-0.048],
    [0.030,-0.052],[0.016,-0.020],[-0.030,-0.018],[-0.040,-0.006],[-0.164,-0.006],
  ], 0.046, 0);
  gpBox(g, inner, 0.047, 0.006, 0.230, 0, 0.038, -0.030);              // deck seam
  // Picatinny rail across the top.
  gpBox(g, blued, 0.026, 0.008, 0.240, 0, 0.048, -0.028);
  for (let i = 0; i < 11; i++) gpBox(g, inner, 0.028, 0.005, 0.006, 0, 0.052, -0.136 + i * 0.022);
  // Vertical magazine ahead of the grip.
  gpBox(g, steel, 0.026, 0.024, 0.038, 0, crimson?-.091:-.026, -0.006); // magwell
  const magDrop=crimson?.061:0;
  const magazine=()=>{
    gpBox(g, blued, 0.022, 0.110, 0.034, 0, -0.086-magDrop, -0.006);
    for (let i = 0; i < 4; i++) gpBox(g, inner, 0.023, 0.004, 0.010, 0, -0.050-magDrop-i*0.024, -0.006);
    gpBox(g, crimson?shell:poly, 0.024, 0.010, 0.036, 0, -0.146-magDrop, -0.006);
  };
  if(stockDetail)gpPart(g,'magazine',magazine,{x:0,y:-.032-magDrop,z:-.006});else magazine();
  // Grip, trigger, controls.
  gpPlate(g, poly, [[0.078,-0.020],[0.100,-0.042],[0.102,-0.098],[0.078,-0.108],[0.058,-0.056],[0.056,-0.024]], 0.030, 0);
  gpMesh(g, new THREE.TorusGeometry(0.019, 0.0034, 6, 12, Math.PI * 1.05), poly, 0, -0.032, 0.030, 0, Math.PI/2, -0.4);
  gpBox(g, bright, 0.005, 0.015, 0.005, 0, -0.024, 0.030, 0.2);
  const handle=()=>gpBox(g, bright, 0.012, 0.010, 0.014, stockDetail?.026:.019, 0.004, 0.056);
  if(stockDetail)gpPart(g,'main',handle).userData.chargingHandle=true;else handle();
  gpBox(g, bright, 0.008, 0.008, 0.010, 0.019, -0.010, 0.020);         // selector
  gpBox(g, inner, 0.005, 0.016, 0.044, 0.021, 0.010, -0.040);          // ejection port
  // Folding stock: struts and a shoulder plate.
  if(crimson){
    gpBox(g,poly,.031,.017,.106,0,.014,.196);
    gpPlate(g,poly,[[.145,-.009],[.160,-.019],[.241,-.058],[.249,-.050],[.175,-.001]],.019);
    gpBox(g,inner,.034,.081,.014,0,-.017,.252,.08);
    for(let i=0;i<6;i++)gpBox(g,poly,.034,.003,.003,0,-.044+i*.011,.260);
  }else{
    [-0.014, 0.014].forEach(x => gpBox(g, steel, 0.006, 0.006, 0.110, x, 0.010, 0.196));
    gpBox(g, poly, 0.040, 0.044, 0.012, 0, 0.006, 0.252, 0.08);
  }
  gpBox(g, inner, 0.030, 0.008, 0.020, 0, 0.030, 0.150);               // hinge
  // Barrel and shroud.
  gpCyl(g, blued, 0.0070, 0.0070, 0.090, 14, 0, 0.010, -0.200);
  gpCyl(g, steel, 0.0105, 0.0105, 0.030, 16, 0, 0.010, -0.176);        // shroud
  if(stockDetail){
    gpOpenMuzzle(g,.0115,.005,.032,0,.010,-.242,steel,inner,true);
    gpReflexSight(g,0,.083,.021,.055);
    gpContouredPart(g,poly,[[.136,.005],[.145,.027],[.161,.025],[.167,.006],[.161,-.010],[.138,-.010]],.035);
    for(const side of [-1,1]) {
      gpBox(g,steel,.003,.014,.064,side*.023,.016,-.090);
      for(let i=0;i<4;i++)gpBox(g,inner,.0009,.007,.004,side*.0246,.016,-.113+i*.014);
      if(crimson){
        gpPlate(g,poly,[[-.060,-.018],[.052,-.018],[.029,-.051],[.016,-.091],[-.025,-.091],[-.041,-.053]],.004,side*.023);
        for(const [y,z] of [[.024,-.137],[.021,.092],[-.061,-.006]])gpCyl(g,steel,.0035,.0035,.004,10,side*.026,y,z,0,Math.PI/2);
      }
    }
  } else gpCyl(g, steel, 0.0115, 0.0115, 0.020, 16, 0, 0.010, -0.238);
  return gpDone(g, { muzzle: [0.010, -0.256], kick: 0.008 });
}
function buildSandstormLauncher() {
  const g=new THREE.Group(),sand=gpFinish(0xb39969,.56,.40,'steel'),iron=gpFinish(0x263039,.39,.72,'steel');
  const edge=gpFinish(0x819198,.32,.74,'steel'),dark=GUN_MATS.inner(),grip=GUN_MATS.grip();
  const orange=new THREE.MeshBasicMaterial({color:0xf18525,toneMapped:false});
  const glass=new THREE.MeshBasicMaterial({color:0xffd898,transparent:true,opacity:.16,depthWrite:false});
  gpPlate(g,sand,[[.015,-.038],[.025,.047],[.145,.054],[.176,.028],[.161,-.040]],.076);
  gpPlate(g,grip,[[.092,-.025],[.125,-.039],[.135,-.115],[.104,-.133],[.078,-.068]],.038);
  gpBox(g,iron,.042,.055,.012,0,.001,.241);
  for(const x of [-.015,.015])gpBox(g,edge,.008,.012,.097,x,.013,.198);
  gpBox(g,sand,.086,.016,.185,0,.066,-.017);
  gpBox(g,iron,.084,.018,.184,0,-.044,-.017);
  gpBox(g,grip,.033,.057,.037,0,-.072,-.135);
  gpMesh(g, new THREE.TorusGeometry(.020,.0036,6,12,Math.PI*1.1), iron, 0, -.040, .072, 0, Math.PI/2);
  gpBox(g,edge,.006,.017,.006,0,-.032,.072,.20);
  gpReflexSight(g,0,.137,.083,.071);
  const hinge=new THREE.Group();hinge.name='sandstorm-cylinder-hinge';hinge.position.set(-.048,.021,.018);g.add(hinge);
  const drum=new THREE.Group();drum.name='sandstorm-grenade-cylinder';drum.position.set(.048,0,-.048);hinge.add(drum);
  gpCyl(drum,iron,.048,.048,.101,12,0,0,0);
  gpCyl(drum,edge,.052,.052,.008,12,0,0,.046);
  gpCyl(drum,edge,.052,.052,.008,12,0,0,-.047);
  const grenades=[],green=gpFinish(0x77804e,.56,.28,'steel');
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,x=Math.cos(a)*.031,y=Math.sin(a)*.031;
    gpCyl(drum,dark,.014,.014,.104,8,x,y,0);
    const round=gpCyl(drum,green,.010,.010,.024,8,x,y,-.049);
    grenades.push(round);
    gpBox(drum,orange,.004,.003,.062,Math.cos(a)*.048,Math.sin(a)*.048,0,0,0,a);
  }
  for(const side of [-1,1]){
    gpBox(g,glass,.002,.077,.104,side*.054,.016,-.028);
    for(const y of [-.025,.057])gpBox(g,sand,.010,.007,.115,side*.054,y,-.028);
    for(const z of [-.083,.027])gpBox(g,iron,.010,.088,.007,side*.055,.015,z);
    for(let i=0;i<4;i++)gpBox(g,orange,.003,.012,.008,side*.041,.025,.057+i*.015,.36);
  }
  gpOpenMuzzle(g,.023,.014,.19,0,.016,-.209,edge,dark);
  gpCyl(g,iron,.058,.058,.022,12,0,.016,-.125);
  const rotor=new THREE.Group();rotor.name='sandstorm-drill';rotor.position.set(0,.016,-.147);g.add(rotor);
  const wedges=[];
  const shellGeo=new THREE.CylinderGeometry(.064,.018,.223,3,1,false,-Math.PI/4,Math.PI/2);
  shellGeo.rotateX(Math.PI/2);shellGeo.rotateZ(Math.PI);shellGeo.translate(0,0,-.1115);
  const faceMat=iron.clone();faceMat.side=THREE.DoubleSide;faceMat.flatShading=true;
  for(let i=0;i<4;i++){
    const wedge=new THREE.Group();wedge.name='drill-wedge-'+i;wedge.rotation.z=-i*Math.PI/2;rotor.add(wedge);
    wedge.add(new THREE.Mesh(shellGeo,faceMat));
    for(const side of [-1,1]){
      const x=side*Math.SQRT1_2,y=Math.SQRT1_2;
      const geo=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([
        0,0,0,x*.064,y*.064,0,x*.018,y*.018,-.223,0,0,0,x*.018,y*.018,-.223,0,0,-.223
      ],3));geo.computeVertexNormals();wedge.add(new THREE.Mesh(geo,faceMat));
    }
    for(let k=0;k<4;k++)gpBox(wedge,k%2?orange:edge,.038-k*.006,.006,.014,0,.060-k*.011,-.028-k*.049,.20,0,.16);
    wedges.push(wedge);
  }
  const flash=makeMuzzleFlash();flash.position.set(0,.016,-.386);g.add(flash);g._flash=flash;
  const holo=new THREE.Group();holo.name='core-sample-hologram';holo.userData.eqFx=true;g.add(holo);
  const sandGlow=new THREE.MeshBasicMaterial({color:0xc1884c,transparent:true,opacity:.42,depthWrite:false});
  const strata=new THREE.MeshBasicMaterial({color:0x84dfda,transparent:true,opacity:.62,depthWrite:false});
  gpBox(holo,sandGlow,.163,.101,.146,0,0,0);
  const wire=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.165,.103,.148)),
    new THREE.LineBasicMaterial({color:0x7deee2,transparent:true,opacity:.72,depthWrite:false}));holo.add(wire);
  for(let i=0;i<4;i++)gpBox(holo,strata,.157,.002,.145,0,-.041+i*.022,0);
  const rockMat=gpFinish(0xa26a36,.69,.25,'steel');
  const rock=new THREE.Group();rock.name='extracted-rock';holo.add(rock);
  const halves=[];
  for(let i=0;i<2;i++){
    const half=new THREE.Group();rock.add(half);halves.push(half);
    gpMesh(half, new THREE.CylinderGeometry(.038,.034,.071,5,1,false,i*Math.PI,Math.PI), rockMat);
    gpBox(half,sand,.003,.067,.070,0,0,0);
  }
  const fossil=new THREE.Group();fossil.name='golden-dinosaur-fossil';holo.add(fossil);
  const gold=new THREE.MeshBasicMaterial({color:0xffcf60,toneMapped:false});
  const bone=(x,y,u,v,w=.0035)=>gpBox(fossil,gold,Math.hypot(u-x,v-y),w,.004,(x+u)/2,(y+v)/2,0,0,0,Math.atan2(v-y,u-x));
  bone(-.047,-.008,-.027,.003);bone(-.027,.003,.006,.006);bone(.006,.006,.021,.023);
  gpBox(fossil,gold,.023,.013,.007,.029,.025,0);
  gpBox(fossil,dark,.004,.004,.002,.031,.028,.004);
  bone(.023,.018,.039,.017);bone(-.014,.004,-.021,-.017);bone(-.021,-.017,-.007,-.027);
  bone(.001,.005,.010,-.016);bone(.010,-.016,.020,-.027);
  bone(.010,.012,.019,.000,.0027);bone(.019,.000,.027,.002,.0027);
  for(let i=0;i<5;i++){
    const x=-.022+i*.005;bone(x,.004,x+.004,-.008,.0024);
    gpBox(fossil,gold,.004,.005,.004,x,.008,0);
  }
  const dust=Array.from({length:5},()=>{
    const p=new THREE.Sprite(new THREE.SpriteMaterial({map:_getGlowPuffTex(),color:0xc9a26f,transparent:true,depthWrite:false}));
    p.userData.eqFx=true;p.visible=false;g.add(p);return p;
  });
  const anchor=new THREE.Vector3(),inverse=new THREE.Matrix4(),facing=new THREE.Quaternion().setFromEuler(new THREE.Euler(.22,.22,0));
  let phase=0,aim=0,shotAt=-Infinity,drumAngle=0,drumTarget=0,inspectRun=0,anchored=false,revealed=false;
  const pose=(open,kick)=>{
    wedges.forEach((w,i)=>{const a=i*Math.PI/2;w.position.set(Math.sin(a)*open,Math.cos(a)*open,kick);});
  };
  g._shotPose=()=>{shotAt=performance.now()/1000;drumTarget+=Math.PI/3;pose(.037,.038);return flash;};
  g._sandstorm={rotor,wedges,hinge,drum,grenades,holo,rock,halves,fossil};
  g._inspectFrameCenter=new THREE.Vector3(0,-.04,-.28);g._inspectFrameOffset=new THREE.Vector3();
  g._calm=()=>{
    phase=aim=drumAngle=drumTarget=inspectRun=0;shotAt=-Infinity;anchored=revealed=false;
    rotor.rotation.z=hinge.rotation.y=drum.rotation.z=0;pose(0,0);
    holo.visible=rock.visible=fossil.visible=false;dust.forEach(p=>{p.visible=false;});
  };
  g._tick=(dt,now,assembling)=>{
    if(assembling)return;
    const t=g._reloadStart&&g._reloadDur?(Date.now()-g._reloadStart)/g._reloadDur:1;
    const inspect=g._inspectMode&&t>=0&&t<1,reload=!g._inspectMode&&t>=0&&t<1;
    const wantAim=isADS&&weaponModels[currentWeaponIdx]===g&&!inspect&&!reload;
    aim+=((wantAim?1:0)-aim)*(1-Math.exp(-dt*18));
    const age=now-shotAt,fire=age>=0&&age<.42,boring=inspect&&t>.23&&t<.65;
    g._inspectFrameCenter.x=inspect?-.19*_eqSm((t-.54)/.15)*(1-_eqSm((t-.86)/.13)):0;
    phase+=dt*(boring?27:wantAim?.20:1.35);
    rotor.rotation.z=phase;
    const spread=fire?.041*(1-_eqSm((age-.070)/.15))+.037*aim*_eqSm((age-.24)/.18):.037*aim;
    pose(inspect?0:spread,fire?.043*(1-_eqSm(age/.14)):0);
    const service=reload?_eqSm(Math.min(t/.21,(1-t)/.18)):0;
    hinge.rotation.y=-1.27*service;
    drumAngle+=(drumTarget-drumAngle)*(1-Math.exp(-dt*24));
    drum.rotation.z=drumAngle+(reload?Math.PI*2*_eqSm((t-.23)/.55):0);
    const pool=weaponAmmo[currentWeaponIdx],count=pool?.ammo??6,refill=Math.min(6,count+(pool?.reserve??0));
    const loaded=reload?Math.round(count+(refill-count)*_eqSm((t-.35)/.44)):count;
    grenades.forEach((r,i)=>{r.visible=i<loaded;});
    if(inspect&&inspectRun!==g._reloadStart){inspectRun=g._reloadStart;anchored=revealed=false;}
    holo.visible=inspect&&t>=.24&&t<.91;
    if(holo.visible){
      g.updateMatrix();
      if(!anchored){anchor.set(0,.016,-.476).applyMatrix4(g.matrix);anchored=true;}
      holo.position.copy(anchor).applyMatrix4(inverse.copy(g.matrix).invert());
      holo.quaternion.copy(g.quaternion).invert().multiply(facing);
      const extract=_eqSm((t-.50)/.14),split=_eqSm((t-.65)/.11);
      holo.scale.setScalar(Math.max(.01,_eqSm((t-.24)/.07)*(1-_eqSm((t-.84)/.07))));
      rock.visible=t>=.50;rock.position.y=.014+.099*extract;
      halves.forEach((h,i)=>{const s=i?-1:1;h.position.x=s*.041*split;h.rotation.z=-s*.42*split;});
      fossil.visible=t>=.69;fossil.position.set(0,rock.position.y+.015,.021);
      fossil.scale.setScalar(Math.max(.02,split));
      if(fossil.visible&&!revealed){revealed=true;playEquipSound('chime');}
    }else rock.visible=fossil.visible=false;
    dust.forEach((p,i)=>{
      const u=((now*(boring?2.3:.72)+i*.23)%1);
      p.visible=!reload&&!wantAim&&(boring||!inspect)&&u<.42;
      if(p.visible){
        const f=u/.42;p.position.set(Math.cos(i*2.4)*.065*f,.014+.052*f,-.363-.049*f);
        p.scale.setScalar(.012+.046*f);p.material.opacity=(boring?.62:.27)*(1-f);
      }
    });
  };
  g._calm();g._greebled=g._handDetailed=g._blended=true;g.userData.realismDetailed=true;
  g.position.set(.12,-.10,-.28);return g;
}

function buildIndustrialLauncher() { return buildGrenadeLauncher(true); }
function buildCrimsonProtocol() {
  const g = new THREE.Group();
  const armor = gpFinish(0x17191f, .33, .82, 'steel');
  const bevel = gpFinish(0x45424a, .28, .84, 'steel');
  const dark = GUN_MATS.inner(), grip = GUN_MATS.grip();
  const trace = new THREE.MeshBasicMaterial({ color: 0xf51a34, toneMapped: false });
  gpContouredPart(g, armor, [[-.133,-.014],[-.119,.049],[.071,.049],[.108,.031],[.098,-.023],[.043,-.043],[-.104,-.032]], .059);
  gpContouredPart(g, armor, [[.078,.032],[.232,.041],[.249,.024],[.237,-.048],[.211,-.048],[.196,-.018],[.089,-.012]], .039);
  gpBox(g, grip, .043,.065,.013,0,-.008,.240);
  gpContouredPart(g, grip, [[.058,-.025],[.088,-.041],[.108,-.113],[.081,-.126],[.048,-.065],[.043,-.029]], .035);
  gpBox(g, bevel, .007,.005,.052,0,-.060,.032);
  gpBox(g, bevel, .007,.035,.007,0,-.046,.006,-.18);
  gpBox(g, dark, .006,.022,.006,0,-.036,.037,.22);
  gpReflexSight(g, 0,.105,.034,.049);
  for (const side of [-1,1]) {
    gpContouredPart(g, bevel, [[-.093,.020],[-.082,.035],[.037,.035],[.060,.013],[.043,.004],[-.080,.004]], .006, side*.030);
    gpBox(g, trace, .002,.003,.087,side*.034,.021,-.027);
    for (let i=0;i<4;i++) gpBox(g, dark, .003,.011,.004,side*.034,.030,-.073+i*.015,.28);
  }

  const core = new THREE.Group();
  core.position.set(0,.014,-.222); g.add(core);
  const energy = new THREE.MeshBasicMaterial({ color: 0xff1534, toneMapped: false });
  const charged = new THREE.MeshBasicMaterial({ color: 0xffb5be, toneMapped: false });
  gpCyl(core, energy, .018,.018,.128,8,0,0,0);
  gpCyl(core, energy, .007,.018,.025,8,0,0,.076);
  gpCyl(core, energy, .018,.007,.025,8,0,0,-.076);
  for (const z of [-.056,.056]) gpCyl(core, bevel, .020,.020,.007,8,0,0,z);
  for (let i=0;i<4;i++) {
    const theta = i*Math.PI/2;
    gpBox(core, charged, .004,.004,.078,Math.cos(theta)*.018,Math.sin(theta)*.018,0);
  }
  gpContouredPart(g, bevel, [[-.376,-.006],[-.351,-.006],[-.338,-.035],[-.123,-.025],[-.108,-.032],[-.351,-.050],[-.376,-.034]], .015);
  gpOpenMuzzle(g, .022,.014,.032,0,.014,-.367,bevel,dark);
  const flash = makeMuzzleFlash();
  flash.position.set(0,.014,-.387); g.add(flash); g._flash = flash;
  flash.traverse(part => {
    const color=part.material?.color;
    if (color) color.setHex(color.b>.7?0xfff2f4:0xff163f);
  });
  const flare = new THREE.Sprite(new THREE.SpriteMaterial({
    map:_getGlowPuffTex(), color:0xff4260, opacity:.94, blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false
  }));
  flare.scale.setScalar(.20); flash.add(flare);
  const coreGlow = new THREE.Sprite(flare.material.clone());
  coreGlow.material.opacity=0; coreGlow.userData.eqFx=true; core.add(coreGlow);

  const rails = [];
  for (const side of [-1,1]) for (const row of [-1,0,1]) {
    const rail = new THREE.Group();
    rail.name = `${side < 0 ? 'Left' : 'Right'} rail ${row+2}`; g.add(rail);
    gpContouredPart(rail, armor, [[-.121,-.008],[-.116,.008],[-.079,.012],[.089,.012],[.121,.005],[.121,-.010],[-.098,-.011]], .028,0,.003);
    gpBox(rail, bevel, .005,.018,.058,side*.014,0,.087);
    gpBox(rail, trace, .002,.003,.131,side*.015,0,-.018);
    gpBox(rail, trace, .002,.003,.020,side*.017,0,.080);
    const guide = gpBox(g, bevel, 1,.008,.024,0,0,-.116);
    const positions = new THREE.BufferAttribute(new Float32Array(18),3).setUsage(THREE.DynamicDrawUsage);
    const colors = new THREE.Float32BufferAttribute([
      .72,.015,.055, 1,.035,.08, 1,.20,.27, 1,.065,.12, 1,.43,.50, 1,.84,.86
    ],3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',positions); geometry.setAttribute('color',colors);
    const arc = new THREE.Line(geometry,new THREE.LineBasicMaterial({
      vertexColors:true, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false
    }));
    arc.visible=false; arc.frustumCulled=false; arc.userData.eqFx=true; g.add(arc);
    // Crossed ribbons keep the outer glow thick from both the sight and the side.
    const ribbonGeo = new THREE.BufferGeometry();
    const ribbonPos = new THREE.BufferAttribute(new Float32Array(72),3).setUsage(THREE.DynamicDrawUsage);
    const indices=[];
    for (const offset of [0,12]) for (let j=0;j<10;j+=2) {
      const k=offset+j; indices.push(k,k+1,k+2,k+1,k+3,k+2);
    }
    ribbonGeo.setAttribute('position',ribbonPos); ribbonGeo.setIndex(indices);
    const ribbon = new THREE.Mesh(ribbonGeo,new THREE.MeshBasicMaterial({
      color:0xff1241, side:THREE.DoubleSide, transparent:true,
      blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false
    }));
    ribbon.visible=false; ribbon.frustumCulled=false; ribbon.userData.eqFx=true; g.add(ribbon);
    rails.push({side,row,rail,guide,arc,positions,ribbon,ribbonPos});
  }
  let spread=0, shotAt=-Infinity;
  const pose = open => {
    for (const {side,row,rail,guide} of rails) {
      const x=side*(.016+.047*open), y=.014+row*(.022+.022*open);
      rail.position.set(x,y,-.233);
      guide.position.set(x*.5,y,-.116); guide.scale.x=Math.abs(x);
    }
  };
  const dim=new THREE.Color(0x430510), red=new THREE.Color(0xff1835), hot=new THREE.Color(0xfff1f4);
  g._calm=()=>{
    spread=0; shotAt=-Infinity; pose(0);
    core.visible=false; core.rotation.z=0;
    rails.forEach(({arc,ribbon})=>{arc.visible=ribbon.visible=false;});
  };
  g._shotPose=()=>{
    shotAt=performance.now()/1000; pose(0); core.visible=true;
    energy.color.copy(hot); charged.color.copy(hot);
    coreGlow.scale.setScalar(.17); coreGlow.material.opacity=1;
    rails.forEach(({arc,ribbon})=>{arc.visible=ribbon.visible=false;});
    return flash;
  };
  g._tick=(dt,now,assembling)=>{
    if (assembling) return;
    const t=_gunReload(g), reload=t>=0&&t<1;
    const held=weaponModels[currentWeaponIdx]===g;
    const charging=held&&!reload&&crossbowCharging;
    const charge=charging?THREE.MathUtils.clamp((Date.now()-crossbowChargeStart)/(currentWeapon.chargeDamage?.maxChargeMs||1500),0,1):0;
    const target=(held&&isADS&&!reload)||charging?1:0;
    spread+=(target-spread)*(1-Math.exp(-dt*18));
    const age=now-shotAt, snap=age<.065, recoil=age>=.065&&age<.32;
    const spring=recoil?Math.sin(Math.PI*(age-.065)/.255):0;
    const service=reload?_eqSm(Math.min(1,t/.15,(1-t)/.36))*.76:0;
    const open=snap?0:Math.max(spread,service,spring*1.30);
    pose(open);
    core.visible=open>.14||snap;
    core.rotation.z=reload?Math.PI*4*_eqSm(t):core.rotation.z+dt*(1.3+charge*8);
    energy.color.copy(dim).lerp(red,reload?_eqSm(Math.max(0,(t-.40)/.60)):.68+charge*.32);
    if (snap) energy.color.copy(hot);
    charged.color.copy(energy.color).lerp(hot,snap?1:reload?.06:.35+charge*.45);
    coreGlow.scale.setScalar(snap?.17:.056+.095*Math.max(charge,spring));
    coreGlow.material.opacity=snap?1:.24+.65*Math.max(charge,spring);
    if(reload) coreGlow.material.opacity*=.18+.82*_eqSm(t);
    rails.forEach(({side,row,rail,arc,positions,ribbon,ribbonPos},i)=>{
      arc.visible=ribbon.visible=!snap&&(spring>.14||(charging&&open>.32));
      if (!arc.visible) return;
      const z=-.242+row*.042+side*.012;
      const x=rail.position.x-side*.010, y=rail.position.y;
      const endX=recoil?x+side*.090:0, endY=recoil?y+row*.041:.014;
      for (let j=0;j<6;j++) {
        const f=j/5, wiggle=Math.sin(Math.PI*f)*(.007+.009*Math.max(charge,spring));
        const px=THREE.MathUtils.lerp(x,endX,f);
        const py=THREE.MathUtils.lerp(y,endY,f)+Math.sin(now*105+i*3+j*4)*wiggle;
        const pz=z+Math.cos(now*115+i+j*3)*wiggle;
        const width=(.002+.004*Math.max(charge,spring))*(1-.55*f), k=j*2;
        positions.setXYZ(j,px,py,pz);
        ribbonPos.setXYZ(k,px,py-width,pz); ribbonPos.setXYZ(k+1,px,py+width,pz);
        ribbonPos.setXYZ(k+12,px,py,pz-width); ribbonPos.setXYZ(k+13,px,py,pz+width);
      }
      positions.needsUpdate=ribbonPos.needsUpdate=true;
      const pulse=.83+.17*Math.sin(now*48-i*.65);
      arc.material.opacity=recoil?spring*pulse:(.56+charge*.44)*pulse;
      ribbon.material.opacity=.77*arc.material.opacity;
    });
  };
  g._calm();
  g._greebled=true; g._blended=true; g._handDetailed=true; g.userData.realismDetailed=true;
  g.position.set(.12,-.10,-.25);
  return g;
}

function createHypercube4D() {
  const vertices=new Float64Array(64), rotated=new Float64Array(64), edges=[];
  const projected=Array.from({length:16},()=>new THREE.Vector3());
  for(let i=0;i<16;i++){
    for(let axis=0;axis<4;axis++)vertices[i*4+axis]=(i&(1<<axis))?1:-1;
    for(let axis=0;axis<4;axis++)if(!(i&(1<<axis)))edges.push([i,i|(1<<axis)]);
  }
  // Plane rotations preserve the 4D cube. Perspective then divides XYZ by distance minus W.
  // See Hollasch, Four-Space Visualization, sections 2.2 and 4.3.
  function project(xw,yw,zw,xy){
    const cx=Math.cos(xw),sx=Math.sin(xw),cy=Math.cos(yw),sy=Math.sin(yw);
    const cz=Math.cos(zw),sz=Math.sin(zw),cp=Math.cos(xy),sp=Math.sin(xy);
    for(let i=0;i<16;i++){
      const k=i*4;
      let x=vertices[k],y=vertices[k+1],z=vertices[k+2],w=vertices[k+3];
      let q=x*cx-w*sx;w=x*sx+w*cx;x=q;
      q=y*cy-w*sy;w=y*sy+w*cy;y=q;
      q=z*cz-w*sz;w=z*sz+w*cz;z=q;
      q=x*cp-y*sp;y=x*sp+y*cp;x=q;
      rotated[k]=x;rotated[k+1]=y;rotated[k+2]=z;rotated[k+3]=w;
      const perspective=2/(3.4-w); // |W| <= 2: the projection never crosses its camera plane.
      projected[i].set(x*perspective,y*perspective,z*perspective);
    }
    return projected;
  }
  return {vertices,edges,rotated,projected,project};
}

function buildHypercubeContinuum() {
  const g=new THREE.Group(),black=gpFinish(0x181e24,.35,.78,'steel');
  const satin=gpFinish(0x4b5964,.31,.70,'steel'),grip=GUN_MATS.grip(),dark=GUN_MATS.inner();
  const light=new THREE.MeshBasicMaterial({color:0x9860ff,toneMapped:false});
  const white=new THREE.MeshBasicMaterial({color:0xedddff,toneMapped:false});
  const add=(parent,name,x=0,y=0,z=0)=>{
    const node=new THREE.Group();node.name=name;node.position.set(x,y,z);parent.add(node);return node;
  };
  gpContouredPart(g,black,[[.018,-.022],[.041,.029],[.120,.026],[.139,.006],[.113,-.026],[.031,-.034]],.044);
  gpContouredPart(g,grip,[[.064,-.018],[.095,-.023],[.115,-.106],[.088,-.122],[.061,-.077],[.051,-.030]],.033);
  for(let i=0;i<4;i++)gpBox(g,dark,.035,.004,.019,0,-.057-i*.013,.078+i*.004,.19);
  gpMesh(g, new THREE.TorusGeometry(.018,.0035,6,16,Math.PI*1.12), satin, 0, -.038, .039, 0, Math.PI/2);
  gpBox(g,satin,.005,.016,.005,0,-.032,.039,.24);
  gpBox(g,satin,.033,.008,.086,0,.037,.074);
  gpReflexSight(g,0,.093,.069,.041);
  gpOpenMuzzle(g,.021,.012,.045,0,.020,-.246,satin,dark);
  gpCyl(g,light,.014,.014,.004,8,0,.020,-.268);
  // A narrow keel supports the emitter without filling the viewing window around the core.
  gpContouredPart(g,satin,[[-.255,-.018],[-.228,-.030],[-.017,-.030],[.039,-.022],
    [.043,-.030],[-.014,-.042],[-.238,-.042],[-.255,-.029]],.012);
  const panels=[];
  for(const [i,[x,y]] of [[-1,-1],[-1,1],[1,-1],[1,1]].entries()){
    const part=add(g,'hypercube-panel-'+i,x*.041,.020+y*.036,-.122);
    gpContouredPart(part,black,[[-.112,-.006],[-.102,.011],[.086,.012],[.115,.002],[.104,-.013],[-.091,-.013]],.024);
    gpBox(part,satin,.025,.004,.170,0,y*.012,-.005);
    gpBox(part,light,.003,.005,.105,x*.013,0,-.013);
    gpBox(part,white,.003,.005,.016,x*.013,0,.072);
    for(const z of [-.083,.053])gpBox(part,satin,.028,.022,.008,0,0,z);
    gpBox(part,dark,.027,.006,.043,0,-y*.010,-.016);
    panels.push({part,home:part.position.clone(),x,y,i});
  }

  const shape=createHypercube4D(),core=add(g,'projected tesseract',0,.020,-.123);
  g._inspectFrameCenter=core.position.clone();g._inspectFrameOffset=new THREE.Vector3();
  core.userData.eqFx=true;
  const edgeGeo=new THREE.CylinderGeometry(.00135,.00135,.1,6);
  const glowGeo=new THREE.CylinderGeometry(.0044,.0044,.1,6,1,true);
  const edgeMat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
  const glowMat=new THREE.MeshBasicMaterial({color:0x9d44ff,transparent:true,opacity:.24,
    blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  const edges=new THREE.InstancedMesh(edgeGeo,edgeMat,32);
  const glow=new THREE.InstancedMesh(glowGeo,glowMat,32);
  const nodes=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.0032,0),white,16);
  edges.name='32 tesseract edges';glow.name='tesseract edge glow';nodes.name='16 tesseract vertices';
  for(const mesh of [edges,glow,nodes]){
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;
    mesh.userData.eqFx=true;core.add(mesh);
  }
  const dot=new THREE.Mesh(new THREE.OctahedronGeometry(.007,0),white.clone());
  dot.name='collapsed core';dot.position.copy(core.position);dot.visible=false;dot.userData.eqFx=true;g.add(dot);
  const flash=new THREE.Mesh(new THREE.OctahedronGeometry(.022,0),light.clone());
  flash.visible=false;flash.position.set(0,.020,-.281);g.add(flash);g._flash=flash;
  gpMesh(flash, new THREE.OctahedronGeometry(.011,0), white);
  for(const turn of [0,Math.PI/2]){
    const bar=new THREE.Mesh(new THREE.PlaneGeometry(.112,.006),white);
    bar.rotation.z=turn;bar.material=white.clone();bar.material.side=THREE.DoubleSide;
    flash.add(bar);
  }
  const temp=new THREE.Object3D(),a=new THREE.Vector3(),b=new THREE.Vector3(),dir=new THREE.Vector3();
  const up=new THREE.Vector3(0,1,0),color=new THREE.Color(),pink=new THREE.Color(0xd29dff),blue=new THREE.Color(0x756aff);
  let phase=0,aim=0,shotAt=-Infinity,animRun=0,animBeat=false;
  const posePanels=(open,inspect,fold)=>{
    for(const {part,home,x,y,i} of panels){
      part.position.copy(home);
      part.position.x+=x*(.014*open+.084*inspect);
      part.position.y+=y*(.012*open+.073*inspect);
      part.position.z+=(i%2?1:-1)*inspect*.054;
      // The fourth-dimensional fold carries opposite quadrants through the chamber.
      const turn=inspect>0?fold*(i%2?1:-1):0;
      const px=part.position.x,py=part.position.y-.020;
      part.position.x=px*Math.cos(turn)-py*Math.sin(turn);
      part.position.y=.020+px*Math.sin(turn)+py*Math.cos(turn);
      part.rotation.set(inspect*y*.23,inspect*x*.28,turn);
    }
  };
  function projectCore(xw,yw,zw,xy){
    const points=shape.project(xw,yw,zw,xy);
    shape.edges.forEach(([from,to],i)=>{
      a.copy(points[from]).multiplyScalar(.048);b.copy(points[to]).multiplyScalar(.048);
      dir.subVectors(b,a);
      const length=dir.length();
      temp.position.copy(a).lerp(b,.5);
      if(length>1e-9)temp.quaternion.setFromUnitVectors(up,dir.multiplyScalar(1/length));
      else temp.quaternion.identity();
      temp.scale.set(1,Math.max(.0001,length)/.1,1);temp.updateMatrix();
      edges.setMatrixAt(i,temp.matrix);glow.setMatrixAt(i,temp.matrix);
      const depth=(shape.rotated[from*4+3]+shape.rotated[to*4+3]+4)/8;
      color.copy(blue).lerp(pink,depth*.80+.20);edges.setColorAt(i,color);
    });
    temp.quaternion.identity();temp.scale.setScalar(1);
    points.forEach((p,i)=>{temp.position.copy(p).multiplyScalar(.048);temp.updateMatrix();nodes.setMatrixAt(i,temp.matrix);});
    for(const mesh of [edges,glow,nodes])mesh.instanceMatrix.needsUpdate=true;
    edges.instanceColor.needsUpdate=true;
  }
  g._shotPose=()=>{
    shotAt=performance.now()/1000;core.scale.setScalar(.012);core.visible=false;
    dot.visible=true;dot.scale.setScalar(3.5);dot.material.color.setHex(0xffffff);
    return flash;
  };
  g._hypercube={shape,core,edges,glow,nodes,panels,dot};
  g._calm=()=>{
    phase=aim=animRun=0;shotAt=-Infinity;animBeat=false;
    posePanels(0,0,0);core.visible=true;core.scale.setScalar(1);dot.visible=flash.visible=false;
    core.position.set(0,.020,-.123);dot.position.copy(core.position);
    edgeMat.color.setHex(0xffffff);glowMat.opacity=.24;projectCore(0,.13,.08,.22);
  };
  g._tick=(dt,now,assembling)=>{
    core.visible=!assembling;if(assembling){dot.visible=false;return;}
    phase+=dt;
    const t=g._reloadStart&&g._reloadDur?(Date.now()-g._reloadStart)/g._reloadDur:1;
    const inspect=g._inspectMode&&t>=0&&t<1,reload=!g._inspectMode&&t>=0&&t<1;
    const activeAim=isADS&&weaponModels[currentWeaponIdx]===g&&!inspect&&!reload;
    aim+=((activeAim?1:0)-aim)*(1-Math.exp(-dt*18));
    const show=inspect?_eqSm(Math.min(t/.22,(.94-t)/.19)):0;
    const fold=inspect?Math.PI*2*_eqSm((t-.30)/.42):0;
    const refill=reload?_eqSm(Math.min(t/.20,(1-t)/.20)):0;
    const age=now-shotAt, firing=age>=0&&age<.225;
    let firedScale=1;
    if(firing)firedScale=age<.038?.012:age<.158?THREE.MathUtils.lerp(.012,1.20,_eqSm((age-.038)/.120))
      :THREE.MathUtils.lerp(1.20,1,_eqSm((age-.158)/.067));
    const collapse=reload?1-.91*Math.sin(Math.PI*t)**2:1;
    const size=(1+aim*.24+show*1.85)*collapse*firedScale;
    core.position.y=.020-.032*aim+.020*show;dot.position.copy(core.position);
    core.scale.setScalar(size);core.visible=size>.025;
    dot.visible=firing&&age<.085||reload&&t>.32&&t<.68;
    if(dot.visible){dot.scale.setScalar(firing?3.5*(1-age/.09):1.4);dot.material.color.setHex(firing?0xffffff:0xeacaff);}
    posePanels(Math.max(aim,refill*.70),show,fold);
    const reverse=reload?Math.PI*2*_eqSm(t):0;
    projectCore(phase*.63+reverse+fold,.13+Math.sin(phase*.34)*.13+Math.sin(reload?t*Math.PI:0)*1.2,
      .08+phase*.16+show*Math.sin(fold)*.37,.22+Math.sin(phase*.25)*.12);
    edgeMat.color.setHex(firing&&age<.10?0xffffff:reload?0xc78cff:0xffffff);
    glowMat.opacity=.20+aim*.10+show*.12+(firing?.34*(1-age/.225):0);
    if(inspect||reload){
      if(animRun!==g._reloadStart){animRun=g._reloadStart;animBeat=false;}
      if(!animBeat&&t>=(inspect?.86:.84)){
        animBeat=true;playSoundEvent('hypercube_lock',{volume:inspect?1:.58,minGap:0});
      }
    }
  };
  g._calm();g._greebled=true;g._handDetailed=true;g._blended=true;g.userData.realismDetailed=true;
  g.position.set(.11,-.10,-.25);return g;
}

// ── The Water Balloon Launcher ─────────────────────────────────────────────────────────────────────
// A big toy: a clear tank on top whose water really runs to and fro, with the next balloons bobbing in it; at the front five rubber fingers hold a fat one, ready to go; a pump
// under the barrel, a garden tap and its hose at the side, and a pressure gauge that looks at you. Every balloon has another colour, and the one you see in front is the one that flies.
function buildRPGWaterBalloonLauncher() {
  const W = PVP_WATER; W.ready();
  const g = new THREE.Group(), shiny = (c, rough = .22) => gpFinish(c, rough, .02, 'polymer'), sea = shiny(0x0fa9c9), deep = shiny(0x0b7d9c, .3), sun = shiny(0xffc414), orange = shiny(0xff6f12, .3), red = shiny(0xe22a2a), green = shiny(0x35b04a, .42), dark = shiny(0x1c3440, .5), white = shiny(0xf6f7f2, .3), brass = gpFinish(0xd8a63c, .28, .8, 'steel');
  const smooth = o => { o.userData.noSmooth = true; return o; }, tube = (mat, r1, r2, h, x, y, z, rx, rz) => smooth(gpCyl(g, mat, r1, r2, h, 36, x, y, z, rx, rz)), ring = (mat, r, wire, x, y, z, to = g) => smooth(gpRing(to, mat, r, wire, [12, 36], x, y, z));
  const Y = .006, lathe = (mat, pts, z, to = g) => { const m = smooth(new THREE.Mesh(new THREE.LatheGeometry([...pts].reverse().map(p => new THREE.Vector2(...p)), 36), mat)); m.rotation.x = Math.PI / 2; m.position.set(0, Y, z); to.add(m); return m; };      // (its second number runs towards you)
  // the barrel: one fat bottle, thicker behind, with two yellow bands
  lathe(sea, [[0, .096], [.014, .095], [.026, .088], [.034, .074], [.037, .050], [.036, .010], [.031, -.020], [.0295, -.060], [.0295, -.130], [.033, -.150], [.036, -.168], [.036, -.178], [.028, -.180], [.026, -.172], [.024, -.120], [0, -.118]], 0);
  ring(sun, .0365, .0042, 0, Y, .012); ring(sun, .0305, .0038, 0, Y, -.062); lathe(sun, [[0, .1045], [.012, .1035], [.021, .099], [.026, .091], [.0272, .085], [.024, .083]], 0);
  for (const s of [-1, 1]) { const wave = new THREE.CatmullRomCurve3([0, 1, 2, 3, 4, 5].map(i => new THREE.Vector3(s * (.0298 + (i > 3 ? .001 : 0)), Y - .002 + .006 * (i % 2 ? 1 : -1), -.128 + i * .0115))); smooth(gpMesh(g, new THREE.TubeGeometry(wave, 30, .0021, 6), white)); }
  // the grip, the trigger, and the keel they hang on
  gpPlate(g, deep, [[-.024, -.020], [.080, -.020], [.074, -.036], [.036, -.040], [-.014, -.036]], .026); gpGrip(g, dark, .034, -.034, .030); gpTrigger(g, sun, red, -.055, .018, { r: .0185, w: .006, h: .018 }); for (let i = 0; i < 4; i++) gpBox(g, orange, .031, .004, .010, 0, -.064 - i * .013, .0830 + i * .0015, .06);
  // the pump
  tube(white, .006, .006, .150, 0, -.036, -.098); const pump = new THREE.Group(); pump.position.set(0, -.036, -.132); g.add(pump); smooth(gpCyl(pump, orange, .0165, .0165, .078, 28, 0, 0, 0)); for (let i = 0; i < 6; i++) ring(orange, .0172, .0034, 0, 0, -.032 + i * .0128, pump); ring(sun, .015, .004, 0, 0, -.040, pump); ring(sun, .015, .004, 0, 0, .040, pump);
  // five rubber fingers, and the balloon they hold
  ring(orange, .0355, .0068, 0, Y, -.180); const fingers = []; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 + .31, f = new THREE.Group(), turn = new THREE.Group(); turn.position.set(0, Y, -.182); turn.rotation.z = a; g.add(turn); f.position.set(.036, 0, 0); turn.add(f);
    const c = new THREE.CatmullRomCurve3([[0, 0, .004], [.010, 0, -.012], [.0175, 0, -.034], [.0165, 0, -.056], [.0085, 0, -.074]].map(p => new THREE.Vector3(...p))); smooth(gpMesh(f, new THREE.TubeGeometry(c, 22, .0047, 10), orange)); smooth(gpBall(f, sun, .0072, .0085, 0, -.074, 16, 12)); fingers.push(f); }
  const load = new THREE.Mesh(W.balloon(), W.rubber(W.COLORS[0])); smooth(load); load.position.set(0, Y, -.226); load.rotation.set(-Math.PI / 2 - .16, 0, 0); load.scale.setScalar(.108); load.name = 'loaded'; g.add(load);
  // the tank: clear, with a yellow band at each end; the gauge sits in the end that looks at you
  const T = { y: .066, z: -.022, r: .0265, half: .046 }, lying = new THREE.CapsuleGeometry(T.r, T.half * 2, 12, 32); lying.rotateX(Math.PI / 2); const tank = new THREE.Group(); tank.position.set(0, T.y, T.z); g.add(tank);
  const within = lying.clone().scale(.94, .94, .975), water = new THREE.Mesh(within, new THREE.ShaderMaterial({ uniforms: { up: { value: new THREE.Vector3(0, 1, 0) }, level: { value: .006 }, time: { value: 0 }, stir: { value: 0 }, day: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: false, toneMapped: false,
    vertexShader: `varying vec3 p,n,v;void main(){p=position;n=normalize(normalMatrix*normal);vec4 e=modelViewMatrix*vec4(position,1.);v=e.xyz;gl_Position=projectionMatrix*e;}`,
    fragmentShader: `uniform vec3 up;uniform float level,time,stir,day;varying vec3 p,n,v;void main(){float wave=(sin(p.z*150.+time*11.)+.6*sin(p.x*210.-time*14.+p.z*60.))*.0011*stir,over=dot(p,up)-level-wave;if(over>0.)discard;float edge=1.-abs(dot(normalize(n),normalize(v)));
      if(!gl_FrontFacing){vec3 top=mix(vec3(.45,.86,.98),vec3(.86,.98,1.),smoothstep(.2,1.,edge)*.6+.4*smoothstep(-.0022,0.,over));gl_FragColor=vec4(top*(.35+.65*day),.72);return;}
      vec3 c=mix(vec3(.02,.36,.70),vec3(.16,.68,.93),smoothstep(-.045,0.,over));c=mix(c,vec3(.93,1.,1.),smoothstep(-.0024,-.0008,over)*.85);c+=vec3(.5,.7,.8)*pow(edge,3.)*.5;gl_FragColor=vec4(c*(.35+.65*day),.66+.2*edge);}` })); smooth(water); water.renderOrder = 1; tank.add(water);
  const glass = new THREE.Mesh(lying, new THREE.ShaderMaterial({ uniforms: { day: { value: 1 } }, transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 e=modelViewMatrix*vec4(position,1.);v=normalize(-e.xyz);gl_Position=projectionMatrix*e;}',
    fragmentShader: 'uniform float day;varying vec3 n,v;void main(){vec3 N=normalize(n);float edge=1.-max(dot(N,normalize(v)),0.),line=smoothstep(.075,.03,abs(N.x*.55+N.y*.83-.83))*.62+smoothstep(.03,.01,abs(N.x*.55+N.y*.83-.62))*.3;float s=pow(max(dot(N,normalize(vec3(.35,.85,.45)+v)),0.),120.);gl_FragColor=vec4(mix(vec3(.75,.93,1.),vec3(1.),line+s)*(.35+.65*day),clamp(.07+.62*pow(edge,2.6)+line*.7+s,0.,.95));}' })); smooth(glass); glass.renderOrder = 2; tank.add(glass);
  const floats = [0, 1, 2].map(i => { const b = new THREE.Mesh(W.balloon(), W.rubber(W.COLORS[i + 1])); smooth(b); b.scale.setScalar(.027 - i % 2 * .003); b.userData.z = -.037 + i * .036; b.userData.x = i % 2 ? -.005 : .005; tank.add(b); return b; });
  for (const z of [-.038, .034]) { smooth(gpRing(tank, sun, T.r + .0012, .0032, [10, 36], 0, 0, z)); gpBox(g, sun, .014, .020, .008, 0, .038, T.z + z); }
  const gauge = new THREE.Group(); gauge.position.set(0, T.y + .001, T.z + T.half + T.r + .001); g.add(gauge); smooth(gpCyl(gauge, brass, .0190, .0205, .012, 32, 0, 0, -.004)); smooth(gpRing(gauge, brass, .0186, .0021, [10, 32], 0, 0, .003));
  const face = document.createElement('canvas'); face.width = face.height = 128; { const c = face.getContext('2d'); c.fillStyle = '#fbfbf4'; c.beginPath(); c.arc(64, 64, 64, 0, 7); c.fill(); c.lineWidth = 13; c.lineCap = 'butt'; for (const [from, to, col] of [[.78, 1.35, '#35c0e8'], [1.35, 1.8, '#ffc414'], [1.8, 2.22, '#e22a2a']]) { c.strokeStyle = col; c.beginPath(); c.arc(64, 64, 46, from * Math.PI, to * Math.PI); c.stroke(); } c.fillStyle = c.strokeStyle = '#1c3440'; c.lineWidth = 4; for (let i = 0; i <= 8; i++) { const a = (.78 + i * .18) * Math.PI; c.beginPath(); c.moveTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); c.lineTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40); c.stroke(); } c.beginPath(); c.moveTo(64, 84); c.bezierCurveTo(46, 104, 54, 114, 64, 114); c.bezierCurveTo(74, 114, 82, 104, 64, 84); c.fillStyle = '#1fa8d8'; c.fill(); }
  const dial = new THREE.CanvasTexture(face); dial.colorSpace = THREE.SRGBColorSpace; smooth(gpMesh(gauge, new THREE.CircleGeometry(.0176, 32), new THREE.MeshBasicMaterial({ map: dial }), 0, 0, .0030)); const needle = new THREE.Group(); needle.position.set(0, 0, .0042); gauge.add(needle); gpBox(needle, red, .0017, .0145, .0009, 0, .0055, 0); smooth(gpCyl(gauge, dark, .0026, .0026, .003, 14, 0, 0, .0045));
  // the tap and its hose, on the side you see
  const tap = new THREE.Group(); tap.position.set(-.036, Y + .006, .036); g.add(tap); smooth(gpCyl(tap, brass, .0075, .0088, .016, 20, -.004, 0, 0, 0, Math.PI / 2)); smooth(gpCyl(tap, brass, .0034, .0034, .014, 12, -.016, 0, 0, 0, Math.PI / 2)); const wheel = new THREE.Group(); wheel.position.x = -.022; tap.add(wheel); smooth(gpRing(wheel, red, .0125, .0028, [10, 28], 0, 0, 0, 0, Math.PI / 2)); for (let i = 0; i < 2; i++) smooth(gpCyl(wheel, red, .0021, .0021, .025, 8, 0, 0, 0, i * Math.PI / 2 + .4)); smooth(gpBall(wheel, red, .0046, 0, 0, 0, 14, 10));
  const way = new THREE.CatmullRomCurve3([[-.012, T.y + .008, T.z + .062], [-.034, T.y + .006, T.z + .083], [-.052, .046, .074], [-.055, .018, .072], [-.044, .002, .063], [-.032, .001, .058]].map(p => new THREE.Vector3(...p))); smooth(gpMesh(g, new THREE.TubeGeometry(way, 44, .0058, 12), green)); for (const t of [.03, .97]) { const at = way.getPointAt(t), dir = way.getTangentAt(t), c = smooth(gpCyl(g, brass, .0078, .0078, .011, 18, at.x, at.y, at.z)); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); }
  // a little ring to aim through, on top of the tank
  const top = T.y + T.r; gpBox(g, sun, .008, .010, .014, 0, top + .003, T.z - .030); ring(orange, .0092, .0017, 0, top + .0165, T.z - .030); smooth(gpBall(g, white, .0016, 0, top + .0165, T.z - .030, 10, 8)); g._sightLine = { space: g, rear: new THREE.Vector3(0, top + .0165, .05), front: new THREE.Vector3(0, top + .0165, T.z - .030) };

  const clock = gunClock(g), up = new THREE.Vector3(), turn = new THREE.Quaternion(), tilt = { x: 0, z: 0, vx: 0, vz: 0 }, last = { x: euler.x, y: euler.y, px: camera.position.x, pz: camera.position.z }, jelly = { a: 0, v: 0, b: 0, w: 0 }; let full = 1, stir = 0, open = 0, pressure = 1, spin = 0;
  const mouth = new THREE.Vector3(), ahead3 = new THREE.Vector3(), spurt = () => {      // drops and a breath of spray fly after the balloon
    mouth.set(0, Y, -.25); g.localToWorld(mouth); camera.getWorldDirection(ahead3); const some = v => (Math.random() - .5) * v;
    for (let i = 0; i < 26; i++) PVP_SPECKS.add('bead', { at: mouth, v: new THREE.Vector3(ahead3.x * (3 + Math.random() * 7) + some(3), ahead3.y * 6 + some(3) + .8, ahead3.z * (3 + Math.random() * 7) + some(3)), size: .004 + .009 * Math.random(), color: Math.random() < .5 ? 0xffffff : 0xa9e0fb, alpha: .9, life: .25 + .35 * Math.random(), hold: .6, fall: 12 });
    for (let i = 0; i < 5; i++) PVP_SPECKS.add('puff', { at: mouth, v: new THREE.Vector3(ahead3.x * 3 + some(1), ahead3.y * 3 + some(1), ahead3.z * 3 + some(1)), size: .05, grow: 4, color: 0xe8f7ff, alpha: .22, life: .3 + .2 * Math.random() });
  };
  g._tick = (dt, now) => {
    const { t0, reloading, shot } = clock.read(dt), step = Math.min(dt, .05), w = a => Math.atan2(Math.sin(a), Math.cos(a)); if (!(step > 0)) return;
    // how you turn and walk pushes the water about, and the fat balloon in front with it
    const least = v => Math.max(-.3, Math.min(.3, v)), dx = least(w(euler.x - last.x)), dy = least(w(euler.y - last.y)), mx = camera.position.x - last.px, mz = camera.position.z - last.pz; last.x = euler.x; last.y = euler.y; last.px = camera.position.x; last.pz = camera.position.z;
    const ahead = -(mx * Math.sin(euler.y) + mz * Math.cos(euler.y)), aside = mx * Math.cos(euler.y) - mz * Math.sin(euler.y), far = Math.hypot(mx, mz) > 1.5;
    if (!far) { tilt.vx += dy * 5.5 - aside * 2.2; tilt.vz += dx * 5 + ahead * 2.2; jelly.w += dy * 3.4 - aside * 1.4; jelly.v += Math.abs(dx) * 1.6 + Math.abs(ahead) * .25; }
    if (shot) { tilt.vz -= 5.5; stir = 1.6; full = 0; spurt(); open = 1; pressure = .12; }
    for (const [k, v] of [['x', 'vx'], ['z', 'vz']]) { tilt[v] += (-tilt[k] * 95 - tilt[v] * 2.6) * step; tilt[k] = Math.max(-.7, Math.min(.7, tilt[k] + tilt[v] * step)); }
    jelly.v += (-jelly.a * 330 - jelly.v * 5.5) * step; jelly.a = Math.max(-.22, Math.min(.22, jelly.a + jelly.v * step)); jelly.w += (-jelly.b * 210 - jelly.w * 5) * step; jelly.b = Math.max(-.5, Math.min(.5, jelly.b + jelly.w * step));
    stir = Math.max(.12, stir - step * 1.1, Math.min(1.4, (Math.abs(tilt.vx) + Math.abs(tilt.vz)) * .28));
    // up is up, however the gun is held
    g.getWorldQuaternion(turn).invert(); up.set(0, 1, 0).applyQuaternion(turn); up.x += tilt.x; up.z += tilt.z; up.normalize(); const U = water.material.uniforms; U.up.value.copy(up); U.time.value = now; U.stir.value = stir;
    // a reload: two strokes of the pump, and the limp rubber in front swells up to a fat balloon
    let stroke = 0; if (reloading) { const s = (a, b) => t0 < a || t0 > b ? 0 : Math.sin((t0 - a) / (b - a) * Math.PI); stroke = Math.max(s(.16, .42), s(.44, .70)); const at = Math.min(1, Math.max(0, (t0 - .2) / .2)) * .5 + Math.min(1, Math.max(0, (t0 - .48) / .2)) * .5, was = full; full = Math.max(.03, at); if (full > was + 1e-4) { jelly.v += 1.4 * step * 30 * (full - was); stir = Math.max(stir, .9); } pressure += (.35 + .65 * at - pressure) * Math.min(1, step * 9); spin += step * 5 * (stroke > .1 ? 1 : 0); }
    else if (!g._flash.visible) { full += (1 - full) * Math.min(1, step * 14); pressure += (1 - pressure) * Math.min(1, step * 6); }
    const light = W.day(); U.day.value = glass.material.uniforms.day.value = load.material.uniforms.day.value = light; U.level.value = .0075 - .010 * (reloading ? Math.min(full, .8) : 0) + .0006 * Math.sin(now * 2.1);
    pump.position.z = -.132 + stroke * .046; wheel.rotation.x = spin; needle.rotation.z = 2.25 - 4.1 * (pressure * .8 + .02 * Math.sin(now * 9)); open += (0 - open) * Math.min(1, step * 5);
    for (const f of fingers) f.rotation.y = -.42 * open + (1 - full) * .16;
    const size = full < .06 ? .0001 : .03 + .078 * Math.cbrt(Math.max(0, full)); load.visible = full > .06; load.scale.set(size, size, size); load.position.z = -.196 - .030 * full; load.material.uniforms.color.value.set(W.COLORS[W.mine]).convertLinearToSRGB(); load.material.uniforms.wobble.value.set(jelly.a, jelly.b, .02 * Math.sin(now * 7) + jelly.a * .6);
    floats.forEach((b, i) => { const { x, z } = b.userData, r = b.scale.x * .5, at = (U.level.value - up.x * x - up.z * z) / Math.max(.3, up.y) + .0012 * Math.sin(now * 3 + i * 2) * (1 + stir * 2); b.position.set(x, Math.max(-.012, Math.min(T.r * .92 - r - .002, at - r * .25)), z); b.rotation.set(Math.sin(now * 1.3 + i * 2) * .35 + up.z * .6, i * 2 + now * .25, Math.cos(now * 1.1 + i) * .35 - up.x * .6); b.material.uniforms.day.value = light; b.material.uniforms.color.value.set(W.COLORS[(W.mine + 1 + i) % W.COLORS.length]).convertLinearToSRGB(); });
  };
  g._calm = () => { full = 1; open = 0; pump.position.z = -.132; };
  // out of the muzzle comes water, not fire
  const flash = new THREE.Mesh(new THREE.SphereGeometry(.004, 6, 4), new THREE.MeshBasicMaterial({ color: 0xdff5ff, transparent: true, opacity: .5 })); flash.visible = false;
  g._blended = true; g.userData.realismDetailed = true; gpDone(g, { muzzle: [Y, -.262], kick: .024, flash }); g._tick(1 / 60, 0); return g;      // (a shop window shows it without ever moving it)
}

// 🍉 The Watermelon Cannon: a long melon, hollowed out, roped onto the wood of a fruit crate. Somebody has cut a piece out of its side, so that one sees what it is made of; six little ones wait in
// the drum, as many as there are shots left, and the next one looks out of the mouth. The sight is a slice with a bite in it. (Paint and shapes: melon.js.)
function buildWatermelonCannon() {
  const W = PVP_MELON; W.ready(); const g = new THREE.Group(), skin = W.paint(), { uv } = W, V = (x, y, z) => new THREE.Vector3(x, y, z), smooth = o => { o.userData.noSmooth = true; return o; }, put = (geo, mat, to = g, x = 0, y = 0, z = 0) => smooth(gpMesh(to, geo, mat, x, y, z));
  const vine = gpFinish(0x4c8a34, .6, 0, 'polymer'), rope = gpFinish(0xc7a066, .85, 0, 'polymer'), red = gpFinish(0xc9202e, .35, 0, 'polymer'), throat = gpFinish(0x7d0f1c, .5, 0, 'polymer'), iron = gpFinish(0x5c6066, .4, .7, 'steel');
  const wood = gpFinish(0xffffff, .78, 0, 'polymer'); { const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 128; c.height = 256; k.fillStyle = '#b98a55'; k.fillRect(0, 0, 128, 256); let r = 9; const some = () => (r = r * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { const x = some() * 128; k.strokeStyle = some() < .6 ? `rgba(110,68,30,${.12 + some() * .3})` : `rgba(226,186,130,${.12 + some() * .3})`; k.lineWidth = .6 + some() * 2.4; k.beginPath(); k.moveTo(x, 0); k.bezierCurveTo(x + some() * 10 - 5, 80, x + some() * 10 - 5, 170, x, 256); k.stroke(); } k.fillStyle = 'rgba(90,52,22,.7)'; for (const [x, y] of [[34, 70], [92, 190]]) { k.beginPath(); k.ellipse(x, y, 5, 8, 0, 0, 7); k.fill(); } wood.map = new THREE.CanvasTexture(c); wood.map.colorSpace = THREE.SRGBColorSpace; }
  // the big one. It lies along the barrel; from the side somebody has taken a piece: `gone`, from here to there and from this angle to that
  const Y = .004, MID = -.066, LONG = .160, WIDE = .056, BORE = .022, back = .066, front = -.182, wide = z => WIDE * Math.sqrt(Math.max(.0004, 1 - ((z - MID) / LONG) ** 2)), gone = { from: -.018, to: -.120, a: 1.50, b: 2.62, deep: .010 };
  const body = new THREE.BufferGeometry(); { const at = [], on = [], tri = (...c) => { for (const [p, q] of c) { at.push(...p); on.push(...q); } }, quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); }, NZ = 34, NA = 45, zs = Array.from({ length: NZ + 1 }, (_, i) => back + (front - back) * i / NZ), snap = v => zs.reduce((m, z) => Math.abs(z - v) < Math.abs(m - v) ? z : m), z1 = snap(gone.from), z2 = snap(gone.to), as = Array.from({ length: NA + 1 }, (_, i) => i / NA * Math.PI * 2), near = v => as.reduce((m, a) => Math.abs(a - v) < Math.abs(m - v) ? a : m), a1 = near(gone.a), a2 = near(gone.b);
    const p = (z, a, r) => [Math.cos(a) * r, Math.sin(a) * r, z], out = (i, j) => [p(zs[i], as[j], wide(zs[i])), uv.skin(j / NA, i / NZ)], hole = (i, j) => zs[i] <= z1 + 1e-6 && zs[i] > z2 + 1e-6 && as[j] >= a1 - 1e-6 && as[j] < a2 - 1e-6;
    for (let i = 0; i < NZ; i++) for (let j = 0; j < NA; j++) if (!hole(i, j)) quad(out(i, j), out(i + 1, j), out(i + 1, j + 1), out(i, j + 1));
    // the cut faces: along it, across it at both ends, and the floor of the gap
    const steps = 10, along = (z, a, r) => [p(z, a, r), uv.along(.06 + .85 * (z1 - z) / (z1 - z2) + (a === a1 ? 0 : .04), 1 - r / wide(z))], across = (z, a, r) => [p(z, a, r), uv.disc(Math.cos(a) * r / wide(z), Math.sin(a) * r / wide(z))];
    for (let i = 0; i < steps; i++) { const za = z1 + (z2 - z1) * i / steps, zb = z1 + (z2 - z1) * (i + 1) / steps; quad(along(za, a1, wide(za)), along(zb, a1, wide(zb)), along(zb, a1, gone.deep), along(za, a1, gone.deep)); quad(along(za, a2, gone.deep), along(zb, a2, gone.deep), along(zb, a2, wide(zb)), along(za, a2, wide(za))); }
    for (let i = 0; i < steps; i++) { const a = a1 + (a2 - a1) * i / steps, b = a1 + (a2 - a1) * (i + 1) / steps; quad(across(z1, b, gone.deep), across(z1, b, wide(z1)), across(z1, a, wide(z1)), across(z1, a, gone.deep)); quad(across(z2, a, gone.deep), across(z2, a, wide(z2)), across(z2, b, wide(z2)), across(z2, b, gone.deep)); quad(across(z2, a, gone.deep), across(z2, b, gone.deep), across(z1, b, gone.deep), across(z1, a, gone.deep)); }
    // its mouth, cut straight, and its back
    for (let j = 0; j < NA; j++) { const f = (a, r) => [p(front, a, r), uv.disc(Math.cos(a) * r / wide(front), Math.sin(a) * r / wide(front))], e = (a, r) => [p(back, a, r), uv.vine]; quad(f(as[j], BORE), f(as[j + 1], BORE), f(as[j + 1], wide(front)), f(as[j], wide(front))); tri(e(as[j], 0), e(as[j], wide(back)), e(as[j + 1], wide(back))); }
    body.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); body.setAttribute('uv', new THREE.Float32BufferAttribute(on, 2)); body.computeVertexNormals(); { const v = body.attributes.position, w = body.attributes.normal; for (let i = 0; i < v.count; i++) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i), r = Math.hypot(x, y); if (Math.abs(r - wide(z)) < 1e-5 && Math.abs(w.getX(i) * x + w.getY(i) * y) / r > .5) { const s = V(x / r, y / r, r * (z - MID) / (LONG * LONG) * 0 + (WIDE * WIDE / (LONG * LONG)) * (z - MID) / r).normalize(); w.setXYZ(i, s.x, s.y, s.z); } } } }
  const cannon = new THREE.Group(); cannon.position.y = Y; g.add(cannon); put(body, skin, cannon); const bore = put(new THREE.CylinderGeometry(BORE, BORE, .12, 24, 1, true), throat, cannon, 0, 0, front + .0595); bore.rotation.x = Math.PI / 2; bore.material = throat.clone(); bore.material.side = THREE.BackSide; const end = put(new THREE.CircleGeometry(BORE, 24), throat, cannon, 0, 0, front + .118); end.rotation.y = Math.PI;
  const next = put(W.ball(), skin, cannon); next.scale.setScalar(.040); next.rotation.x = -Math.PI / 2; next.name = 'loaded';
  // roped onto a piece of crate
  const tie = z => { const r = wide(z) + .0012; for (const d of [-.0042, 0, .0042]) put(new THREE.TorusGeometry(r, .0024, 7, 40), rope, g, 0, Y, z + d); put(new THREE.SphereGeometry(.0052, 10, 8), rope, g, .010, Y + r, z); }; tie(.010); tie(-.146);
  const plank = (w, h, d, x, y, z, rx = 0) => { const m = gpBox(g, wood, w, h, d, x, y, z, rx); return smooth(m); }; plank(.026, .014, .300, 0, -.062, .012); plank(.020, .010, .180, 0, -.072, .050); for (const z of [-.128, -.030, .120]) for (const x of [-.0135, .0135]) { const nail = put(new THREE.CylinderGeometry(.0026, .0026, .0014, 10), iron, g, x, -.061, z); nail.rotation.z = Math.PI / 2; }
  gpGrip(g, wood, .092, -.070, .028); gpTrigger(g, vine, red, -.090, .078, { r: .0185, w: .006, h: .018, wire: .0036 }); gpPlate(g, wood, [[.140, -.052], [.212, -.050], [.222, -.108], [.206, -.112], [.176, -.074], [.140, -.074]], .020);
  const peg = put(new THREE.CylinderGeometry(.0115, .0135, .062, 16), wood, g, 0, -.098, -.098); for (let i = 0; i < 4; i++) { const m = put(new THREE.TorusGeometry(.0132, .0022, 6, 24), rope, g, 0, -.080 - i * .0045, -.098); m.rotation.x = Math.PI / 2; }
  // the drum: six little ones between a wooden plate and a wheel, so that whoever holds it can count them
  const drum = new THREE.Group(); drum.position.set(0, Y - .012, .104); g.add(drum); const plate = put(new THREE.CylinderGeometry(.0445, .0445, .007, 40), wood, drum, 0, 0, -.026); plate.rotation.x = Math.PI / 2; put(new THREE.TorusGeometry(.0440, .0027, 8, 44), rope, drum, 0, 0, .022); const axle = put(new THREE.CylinderGeometry(.0052, .0052, .066, 14), iron, drum); axle.rotation.x = Math.PI / 2; const nut = put(new THREE.CylinderGeometry(.0095, .0095, .006, 6), iron, drum, 0, 0, .026); nut.rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) { const s = put(new THREE.BoxGeometry(.088, .0050, .0034), wood, drum, 0, 0, .022); s.rotation.z = i / 3 * Math.PI + Math.PI / 6; }
  const little = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2 + Math.PI / 2, m = put(W.ball(), skin, drum, Math.cos(a) * .0285, Math.sin(a) * .0285, -.002); m.rotation.set(Math.PI / 2, i * 1.7, 0); m.userData.size = .0272; m.scale.setScalar(.0272); return m; });
  // its stalk and two leaves, which are never quite still
  const curl = new THREE.Group(); curl.position.set(.024, Y + wide(.045) - .010, .050); g.add(curl); put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...Array(34)].map((_, i) => { const t = i / 33; return V(Math.sin(t * 13) * .010 * (.35 + t * .65), t * .034 + .002, Math.cos(t * 13) * .010 * (.35 + t * .65) - .006 * t); })), 70, .0017, 6), vine, curl);
  const leaf = (() => { const s = new THREE.Shape(), rim = [[0, 0], [.10, .06], [.32, .02], [.30, .22], [.52, .30], [.36, .44], [.40, .66], [.20, .64], [.10, .84], [0, 1]]; s.moveTo(0, 0); rim.slice(1).forEach(([x, y], i) => s.quadraticCurveTo((x + rim[i][0]) / 2 + .05, (y + rim[i][1]) / 2, x, y)); rim.slice(0, -1).reverse().forEach(([x, y], i, l) => { const q = i ? l[i - 1] : [0, 1]; s.quadraticCurveTo(-(x + q[0]) / 2 - .05, (y + q[1]) / 2, -x, y); }); const geo = new THREE.ShapeGeometry(s, 5), at = geo.attributes.position; for (let i = 0; i < at.count; i++) at.setZ(i, .16 * Math.abs(at.getX(i)) + .10 * Math.sin(at.getY(i) * 3)); geo.computeVertexNormals(); return geo; })(), green = gpFinish(0x4f9a3a, .55, 0, 'polymer'); green.side = THREE.DoubleSide;
  const leaves = [[-.034, Y + .031, .048, -.5, .7, 1.0, .046], [.036, Y + .029, .046, -.5, -.8, -1.0, .040]].map(([x, y, z, rx, ry, rz, s]) => { const m = put(leaf, green, g, x, y, z); m.rotation.set(rx, ry, rz); m.scale.setScalar(s); m.userData.rest = m.rotation.clone(); return m; });
  // the sight: a slice stands on its rind, and one aims through the bite
  const low = Y + wide(-.158), high = low + .0265, aim = put(W.slice(1.05, .034, .0075, { bite: .0105 }), skin, g, 0, low + .0325, -.158); aim.rotation.z = Math.PI; put(new THREE.TorusGeometry(.0084, .0015, 7, 28), vine, g, 0, high, .030); const stem = high - .0084 - Y - wide(.030); put(new THREE.CylinderGeometry(.0015, .0021, stem + .004, 7), vine, g, 0, high - .0084 - stem / 2, .030); g._sightLine = { space: g, rear: V(0, high, .030), front: V(0, high - .0015, -.158) };

  const clock = gunClock(g), at = WEAPONS.findIndex(w => w.id === 'grenade_launcher'), jolt = { a: 0, v: 0 }, sway = { x: 0, z: 0, vx: 0, vz: 0 }, last = { x: euler.x, y: euler.y }; let turned = 0, fed = 1, wet = 0, drop = 0; const mouth = V(0, 0, 0), way = V(0, 0, 0), some = v => (Math.random() - .5) * v;
  const spit = () => { mouth.set(0, Y, front); g.localToWorld(mouth); camera.getWorldDirection(way); for (let i = 0; i < 20; i++) PVP_SPECKS.add('bead', { at: mouth, v: V(way.x * (3 + Math.random() * 6) + some(3), way.y * 6 + some(3) + .8, way.z * (3 + Math.random() * 6) + some(3)), size: .004 + .008 * Math.random(), color: Math.random() < .5 ? 0xff6b74 : 0xffb4b4, alpha: .95, life: .25 + .35 * Math.random(), hold: .6, fall: 13 });
    for (let i = 0; i < 6; i++) PVP_SPECKS.add('bead', { at: mouth, v: V(way.x * 8 + some(4), way.y * 8 + some(4) + 1, way.z * 8 + some(4)), size: [.007, .004, .010], color: 0x160c09, life: .7, hold: .8, fall: 13, spin: 9 }); for (let i = 0; i < 4; i++) PVP_SPECKS.add('puff', { at: mouth, v: V(way.x * 3 + some(1), way.y * 3 + some(1), way.z * 3 + some(1)), size: .05, grow: 4, color: 0xffd0cc, alpha: .25, life: .3 + .2 * Math.random() }); };
  g._tick = (dt, now) => {
    const { t0, reloading, shot } = clock.read(dt), step = Math.min(dt, .05), turn = a => Math.max(-.3, Math.min(.3, Math.atan2(Math.sin(a), Math.cos(a)))); if (!(step > 0)) return; const dx = turn(euler.x - last.x), dy = turn(euler.y - last.y); last.x = euler.x; last.y = euler.y;
    if (shot) { jolt.v -= 5.5; sway.vx += 9; sway.vz += some(8); turned++; fed = 0; wet = 2.6; spit(); }
    jolt.v += (-jolt.a * 620 - jolt.v * 15) * step; jolt.a += jolt.v * step; sway.vx += dx * 26 + (-sway.x * 130 - sway.vx * 4) * step; sway.x += sway.vx * step; sway.vz += dy * 26 + (-sway.z * 130 - sway.vz * 4) * step; sway.z += sway.vz * step;
    cannon.scale.set(1 - jolt.a * .55, 1 - jolt.a * .55, 1 + jolt.a); cannon.position.z = -jolt.a * .05;
    // how many are left: the drum shows it, and a reload puts them back one after the other
    const pool = weaponAmmo[at], left = reloading ? Math.floor((t0 - .16) / .105) : g.parent ? Math.min(6, pool?.ammo ?? 6) : 6; if (reloading) { const k = Math.max(0, Math.min(6, left)); if (k > (g._put || 0)) { turned++; jolt.v += .5; } g._put = k; } else g._put = 0;
    drum.rotation.z += (turned * Math.PI / 3 - drum.rotation.z) * Math.min(1, step * 17); little.forEach((m, i) => { const want = i < left ? m.userData.size : 0; m.userData.now = (m.userData.now ?? want) + (want - (m.userData.now ?? want)) * Math.min(1, step * 24); m.visible = m.userData.now > .002; m.scale.setScalar(Math.max(.0001, m.userData.now * (1 + .25 * Math.sin(Math.PI * Math.min(1, m.userData.now / m.userData.size))) )); });
    fed += ((left > 0 ? 1 : 0) - fed) * Math.min(1, step * 9); next.visible = fed > .1; next.position.z = front + .052 - .036 * fed; next.rotation.z = turned;
    curl.rotation.set(sway.x * .6 + .06 * Math.sin(now * 1.7), 0, sway.z * .6 + .05 * Math.sin(now * 1.3)); leaves.forEach((m, i) => { const { rest } = m.userData; m.rotation.set(rest.x + sway.x * (.9 - i * .3) + .05 * Math.sin(now * 2.1 + i * 2), rest.y, rest.z + sway.z * .8 + .05 * Math.sin(now * 1.6 + i)); });
    // it drips for a while after a shot
    if (wet > 0 && (wet -= step, drop -= step) < 0 && g.parent) { drop = .12 + .3 * Math.random(); mouth.set(some(.03), Y - wide(front) * .9, front); g.localToWorld(mouth); PVP_SPECKS.add('bead', { at: mouth, v: V(some(.2), 0, some(.2)), size: [.0034, .0046, .0034], color: 0xff6b74, life: .6, hold: .8, fall: 9 }); }
  };
  const flash = put(new THREE.SphereGeometry(.004, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffd0cc, transparent: true, opacity: .5 })); g.remove(flash); flash.visible = false;
  g._blended = true; g.userData.realismDetailed = true; gpDone(g, { muzzle: [Y, front - .02], kick: .026, flash }); g._tick(1 / 60, 0); return g;
}

// The Anti-Matter Rifle: the AMR, every line of it, in black and tan. But what is in its magazine must never touch anything, for it is antimatter. So, as long as there is some of it, the rifle hangs
// apart: each piece floats in a field, a finger's breadth from the next one, with light between them, and the whole of it is its own negative. Empty, it shuts, and is an ordinary AMR again.
// (The negative and what a shot does: negative.js. The seven drops in the magazine are the shots that are left; the ring on the eyepiece, which looks at you, counts them as well.)
function buildAntimatterRifle() {
  const W = PVP_NEGATIVE; W.ready(); const g = new THREE.Group(), front = { value: 9 }, time = { value: 0 }, Y = .008, V = (x, y, z) => new THREE.Vector3(x, y, z), smooth = o => { o.userData.noSmooth = true; return o; };
  // two colours each: as it is, and (for whoever sees it in somebody else's hands) turned round
  const both = (c, rough, metal, kind, seen) => { const m = W.dress(gpFinish(c, rough, metal, kind), front); m._seen = gpFinish(seen, rough, metal * .3, kind); m._seen.emissive.set(seen).multiplyScalar(.3); return m; };
  const black = both(0x191b1f, .40, .45, 'steel', 0xe9e7e2), steel = both(0x32363c, .32, .70, 'steel', 0xd2cdc5), pale = both(0x7b8087, .28, .80, 'steel', 0x8e867c), tan = both(0xa8703a, .52, .06, 'polymer', 0x2f69ba), rubber = both(0x101113, .85, 0, 'polymer', 0xf4f2ee), red = both(0xd8282a, .35, .1, 'polymer', 0x1fc4c8), dark = W.dress(new THREE.MeshBasicMaterial({ color: 0x050506 }), front); dark._seen = new THREE.MeshBasicMaterial({ color: 0xf6f4f0 });
  const box = (to, mat, w, h, d, x, y, z, rx, ry, rz) => smooth(gpBox(to, mat, w, h, d, x, y, z, rx, ry, rz)), rod = (to, mat, r1, r2, z0, z1, y = Y, x = 0, n = 32) => smooth(gpCyl(to, mat, r2, r1, z1 - z0, n, x, y, (z0 + z1) / 2)), plate = (to, mat, pts, w, x) => smooth(gpPlate(to, mat, pts, w, x)), put = (to, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => smooth(gpMesh(to, geo, mat, x, y, z, rx, ry, rz)), side = f => { for (const s of [-1, 1]) f(s); };
  // a plate one can look through: [z, y] outlines, the first is its rim, the others are holes
  const cut = (to, mat, width, rim, ...holes) => { const line = pts => pts.map(p => new THREE.Vector2(...p)), s = new THREE.Shape(line(rim)); holes.forEach(h => s.holes.push(new THREE.Path(line(h)))); const b = Math.min(.0016, width * .2), geo = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 8 }); geo.rotateY(-Math.PI / 2); geo.translate(width / 2, 0, 0); smoothManufacturedBevels(geo); return put(to, geo, mat); };
  const slot = (z, y, w, h, n = 6) => { const r = h / 2, out = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; out.push([z + w / 2 - r + Math.cos(a) * r, y + Math.sin(a) * r]); } for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + i / n * Math.PI; out.push([z - w / 2 + r + Math.cos(a) * r, y + Math.sin(a) * r]); } return out; };
  // the pieces that float: which way each goes when the negative has come as far as `from`
  const pieces = [], piece = (name, z, y, from) => { const o = new THREE.Group(); o.name = 'piece-' + name; g.add(o); pieces.push({ o, z, y, from, open: 1, v: 0 }); return o; };
  const nose = piece('nose', -.032, 0, .50), tube = piece('tube', -.016, 0, .33), guard = piece('guard', -.007, 0, .13), stock = piece('stock', .010, 0, .22), pad = piece('pad', .021, 0, .34), scope = piece('scope', 0, .0065, .15), mag = piece('mag', 0, -.0065, .03);

  // ── what runs through all of it: the line the drops go, dark, or white with light
  const spine = put(g, new THREE.CylinderGeometry(.0047, .0047, .872, 16), new THREE.ShaderMaterial({ uniforms: { front, time }, toneMapped: false, vertexShader: 'attribute vec3 spot;varying vec3 s,n;void main(){s=spot;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float front,time;varying vec3 s,n;void main(){float on=1.-smoothstep(front-.01,front+.01,length(s-vec3(0.,-.06,-.06))),run=.5+.5*sin(s.z*95.+time*15.);vec3 c=mix(vec3(.62,.46,1.),vec3(1.),clamp(run*.75+.35*n.z,0.,1.));gl_FragColor=vec4(mix(vec3(.035,.03,.05),c*1.15,on),1.);}' }), 0, Y, -.166, Math.PI / 2); spine.name = 'spine';
  // ── the muzzle brake, open at both sides
  cut(nose, pale, .046, [[-.592, -.010], [-.592, .026], [-.585, .034], [-.536, .034], [-.525, .025], [-.525, -.009], [-.536, -.018], [-.585, -.018]], [[-.5835, -.0085], [-.5700, -.0085], [-.5655, .0245], [-.5790, .0245]], [[-.5575, -.0085], [-.5440, -.0085], [-.5395, .0245], [-.5530, .0245]]);
  rod(nose, steel, .0128, .0128, -.5965, -.590); rod(nose, dark, .0088, .0088, -.5970, -.5900); for (const z of [-.5875, -.5612, -.5352]) side(s => box(nose, steel, .0012, .040, .0032, s * .0250, Y, z, .13)); box(nose, steel, .030, .0022, .046, 0, .0362, -.560);
  // ── the barrel, with eight grooves in it, and two coils that turn round it when they are free
  { const s = new THREE.Shape(), N = 112; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, r = .0124 - .0026 * Math.max(0, Math.cos(a * 8)) ** 1.5; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); const geo = new THREE.ExtrudeGeometry(s, { depth: .232, bevelEnabled: false, curveSegments: 1 }); put(tube, geo, steel, 0, Y, -.512); }
  rod(tube, steel, .0142, .0142, -.526, -.505); rod(tube, steel, .0128, .0162, -.292, -.268); rod(tube, black, .0162, .0162, -.268, -.2545);
  const coils = [-.352, -.442].map(z => { const o = new THREE.Group(); o.position.set(0, Y, z); tube.add(o); const c = (mat, r, z0, z1) => smooth(gpCyl(o, mat, r, r, z1 - z0, 36, 0, 0, (z0 + z1) / 2)); c(black, .0168, -.0110, .0110); for (const a of [-.0072, 0, .0072]) c(pale, .0180, a - .0021, a + .0021); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + Math.PI / 2; smooth(gpBox(o, steel, .0070, .0056, .0205, Math.cos(a) * .0186, Math.sin(a) * .0186, 0, 0, 0, a + Math.PI / 2)); } return o; });
  // ── the handguard, three slots a side, the rail on it, and the bipod under it
  cut(guard, tan, .045, [[-.250, -.013], [-.250, .027], [-.238, .037], [-.133, .037], [-.133, -.021], [-.238, -.021]], ...[-.2265, -.1925, -.1585].map(z => slot(z, .0085, .0235, .0125))); box(guard, black, .020, .0045, .103, 0, .0402, -.1855); for (let i = 0; i < 9; i++) box(guard, black, .0215, .0036, .0058, 0, .0438, -.2330 + i * .0118); side(s => { for (const z of [-.244, -.1395]) put(guard, new THREE.CylinderGeometry(.0030, .0030, .0014, 14), steel, s * .0242, .0275, z, 0, 0, Math.PI / 2); });
  box(guard, black, .034, .012, .024, 0, -.0265, -.234); rod(guard, steel, .0062, .0062, -.247, -.221, -.0300); side(s => { const leg = new THREE.Group(); leg.position.set(s * .0145, -.028, -.234); leg.rotation.set(.10, 0, s * .36); guard.add(leg); const c = (mat, r, a, b, n = 18) => smooth(gpCyl(leg, mat, r, r, a - b, n, 0, (a + b) / 2, 0, 0)); c(steel, .0052, .002, -.046); c(pale, .0036, -.046, -.086); for (let i = 0; i < 6; i++) c(black, .0060, -.050 - i * .0044, -.0522 - i * .0044, 16); c(black, .0064, -.076, -.084); box(leg, rubber, .017, .0075, .026, 0, -.0895, 0); });
  // ── the receiver: a beam with a window to the chamber, the bolt at its right side, the writing
  cut(g, black, .041, [[-.129, -.022], [-.129, .030], [-.112, .044], [.112, .044], [.128, .029], [.122, -.024], [-.112, -.028]], slot(-.066, .0085, .034, .0165)); plate(g, steel, [[-.108, -.0235], [.114, -.0205], [.114, -.0145], [-.108, -.0165]], .0440); side(s => { put(g, new THREE.TorusGeometry(.0100, .0014, 8, 28), pale, s * .0222, .0085, -.066, 0, Math.PI / 2).scale.set(1.78, 1, 1); for (const [y, z] of [[.033, -.108], [.033, .108], [-.0065, .108], [-.0065, -.112]]) { put(g, new THREE.CylinderGeometry(.0036, .0036, .0016, 16), steel, s * .0226, y, z, 0, 0, Math.PI / 2); box(g, dark, .0018, .0010, .0052, s * .0228, y, z, .6); } });
  box(g, black, .020, .0045, .176, 0, .0466, .004); for (let i = 0; i < 15; i++) box(g, black, .0215, .0036, .0058, 0, .0502, -.0790 + i * .0118);
  box(g, dark, .0012, .0085, .074, .0224, .0235, .050); const bolt = new THREE.Group(); bolt.position.set(.020, .0235, .024); g.add(bolt); smooth(gpCyl(bolt, pale, .0040, .0040, .030, 16, .013, -.002, 0, 0, Math.PI / 2 - .16)); smooth(gpBall(bolt, pale, .0078, .031, -.005, 0, 20, 14)); box(bolt, steel, .0040, .0080, .024, .0025, 0, 0);
  smooth(gpCyl(g, steel, .0058, .0058, .0026, 20, -.0226, .004, .062, 0, Math.PI / 2)); box(g, pale, .0026, .0034, .0150, -.0246, .0052, .0565, -.35); box(g, red, .0010, .0034, .0034, -.0227, .0140, .0700);
  // The same words begin on both, and end in another way
  const words = (big, small) => { const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = 1024; c.height = 176; k.fillStyle = '#fff'; k.textBaseline = 'alphabetic'; k.font = '900 112px "Arial Black", Arial, sans-serif'; k.save(); k.scale(.88, 1); k.fillText(big, 6, 100); k.restore(); k.font = '700 46px Arial, sans-serif'; k.fillText(small, 8, 162); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const texts = [words('ANTI-MATERIEL', 'RIFLE  \u00b7  CAL .50'), words('ANTI-MATTER', 'RIFLE  \u00b7  DO NOT TOUCH')]; side(s => texts.forEach((map, i) => { const m = W.dress(new THREE.MeshBasicMaterial({ map, color: 0xc9ccd1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), front, i); m._seen = new THREE.MeshBasicMaterial({ map, color: 0x24262a, transparent: true, opacity: i ? 1 : 0, depthWrite: false }); put(g, new THREE.PlaneGeometry(.1450, .0249), m, s * .02285, .0270, .0360, 0, s * Math.PI / 2); }));
  // ── the magazine: a frame, dark glass, and in it seven drops that touch nothing
  cut(mag, black, .034, [[-.099, -.030], [-.026, -.030], [-.031, -.108], [-.104, -.112]], [[-.0915, -.0385], [-.0335, -.0385], [-.0378, -.0985], [-.0962, -.1020]]); plate(mag, pale, [[-.1075, -.106], [-.028, -.102], [-.028, -.117], [-.109, -.121]], .038); side(s => { for (const [z, y] of [[-.0955, -.034], [-.0300, -.034], [-.0995, -.106], [-.0345, -.103]]) put(mag, new THREE.CylinderGeometry(.0026, .0026, .0014, 12), pale, s * .0187, y, z, 0, 0, Math.PI / 2); });
  const glass = new THREE.MeshStandardMaterial({ color: 0x140c26, roughness: .06, metalness: .1, transparent: true, opacity: .62, depthWrite: false }); glass.userData.metalDone = true; side(s => { const m = plate(mag, glass, [[-.0925, -.0375], [-.0325, -.0375], [-.0368, -.0990], [-.0972, -.1025]], .0016, s * .0145); m.renderOrder = 1; });
  const wet = new THREE.ShaderMaterial({ uniforms: { time }, transparent: true, depthWrite: false, toneMapped: false, vertexShader: 'uniform float time;varying vec3 n,v;void main(){vec3 p=position;float own=modelMatrix[3].y*900.;p*=1.+.06*sin(p.x*9.+time*13.+own)*sin(p.y*8.-time*11.+own);n=normalize(normalMatrix*normal);vec4 e=modelViewMatrix*vec4(p,1.);v=normalize(-e.xyz);gl_Position=projectionMatrix*e;}',
    fragmentShader: 'varying vec3 n,v;void main(){float f=max(dot(normalize(n),normalize(v)),0.);gl_FragColor=vec4(mix(vec3(.52,.32,1.),vec3(1.),smoothstep(.42,.78,f)),smoothstep(.05,.62,f));}' }), bead = new THREE.SphereGeometry(1, 20, 14);
  const place = i => { const row = Math.floor(i / 2), k = i === 6 ? .5 : i % 2; return V(0, -.0465 - row * .0155, -.0745 + k * .0235 - row * .0014); }, drops = Array.from({ length: 7 }, (_, i) => { const m = put(mag, bead, wet); m.scale.setScalar(.0076); m.position.copy(place(i)); m.renderOrder = 3; m.name = 'drop-' + i; m.userData.v = V(0, 0, 0); return m; });
  const ready_ = put(g, bead, wet, 0, .0085, -.066); ready_.scale.setScalar(.0078); ready_.renderOrder = 3;
  // ── the grip, the trigger, the stock and its pad
  gpGrip(g, black, .026, -.022, .031); side(s => { for (let i = 0; i < 5; i++) box(g, rubber, .0014, .0030, .021, s * .0166, -.046 - i * .0105, .0635 + i * .0012, .16); }); smooth(gpTrigger(g, steel, pale, -.0445, .0140, { r: .0200, w: .0060, h: .0180, wire: .0034, round: [8, 24] }));
  cut(stock, tan, .036, [[.1330, -.0230], [.1330, .0300], [.2560, .0300], [.2620, -.0580], [.2340, -.0620], [.1800, -.0290]], slot(.2130, .0020, .046, .0130)); plate(stock, steel, [[.1290, -.0190], [.1290, .0265], [.1345, .0265], [.1345, -.0190]], .0385); side(s => put(stock, new THREE.CylinderGeometry(.0040, .0040, .0016, 16), steel, s * .0197, -.0420, .2380, 0, 0, Math.PI / 2));
  plate(pad, rubber, [[.2590, .0370], [.2750, .0360], [.2860, -.0660], [.2665, -.0680]], .0450); for (let i = 0; i < 9; i++) box(pad, black, .0462, .0026, .0080, 0, .0270 - i * .0106, .2760 + i * .00108, .10);
  // ── the scope: its body, its glass, and the ring on the eyepiece
  const S = .0800; for (const z of [-.050, .040]) { plate(g, black, [[z - .011, .0465], [z - .008, .0600], [z + .008, .0600], [z + .011, .0465]], .0200); smooth(gpCyl(scope, steel, .0182, .0182, .0130, 32, 0, S, z)); box(scope, steel, .0420, .0060, .0110, 0, S, z); }
  rod(scope, black, .0150, .0150, -.100, .080, S); rod(scope, black, .0232, .0150, -.112, -.092, S); rod(scope, black, .0232, .0232, -.142, -.112, S); rod(scope, pale, .0243, .0243, -.147, -.139, S); rod(scope, black, .0150, .0200, .074, .084, S); rod(scope, black, .0200, .0200, .084, .108, S); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; box(scope, steel, .0022, .0022, .0110, Math.cos(a) * .0202, S + Math.sin(a) * .0202, .094, 0, 0, a); }
  smooth(gpCyl(scope, black, .0098, .0098, .0180, 24, 0, S + .0200, -.006, 0)); smooth(gpCyl(scope, pale, .0106, .0106, .0060, 24, 0, S + .0290, -.006, 0)); smooth(gpCyl(scope, black, .0098, .0098, .0180, 24, .0200, S, -.006, 0, Math.PI / 2)); smooth(gpCyl(scope, pale, .0106, .0106, .0060, 24, .0290, S, -.006, 0, Math.PI / 2));
  { const lens = W.dress(new THREE.MeshBasicMaterial({ color: 0x3fb8ff }), front); lens._seen = new THREE.MeshBasicMaterial({ color: 0xff6a24 }); put(scope, new THREE.CircleGeometry(.0208, 32), lens, 0, S, -.1474, 0, Math.PI); }
  const count = { value: 7 }, dial = put(scope, new THREE.CircleGeometry(.0186, 40), new THREE.ShaderMaterial({ uniforms: { count, front, time }, toneMapped: false, vertexShader: 'varying vec2 q;void main(){q=position.xy/.0186;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float count,front,time;varying vec2 q;void main(){float r=length(q),a=fract(atan(q.x,q.y)/6.28319+1.)*7.,n=floor(a),f=abs(fract(a)-.5),ring=smoothstep(.60,.64,r)*smoothstep(.90,.86,r)*smoothstep(.43,.40,f),on=step(n+.5,count),mid=smoothstep(.22,.0,r);vec3 c=vec3(.03,.02,.06)+vec3(.05,.03,.10)*(1.-r)+ring*mix(vec3(.13,.10,.20),mix(vec3(.70,.52,1.),vec3(1.),.65),on);c+=vec3(.75,.62,1.)*mid*step(.5,count)*(.55+.2*sin(time*5.));gl_FragColor=vec4(c,1.);}' }), 0, S, .1086); dial.name = 'dial';
  // ── the light between the pieces
  const seams = [[g, .032, .040, () => [-.1305 + guard.position.z, -.1300], Y, guard], [guard, .023, .023, () => [-.2520 + tube.position.z - guard.position.z, -.2520], Y, tube], [tube, .022, .022, () => [-.5265 + nose.position.z - tube.position.z, -.5265], Y, nose], [g, .030, .040, () => [.1285, .1290 + stock.position.z], .004, stock], [stock, .030, .074, () => [.2600, .2610 + pad.position.z - stock.position.z], -.014, pad]].map(([to, w, h, reach, y, of]) => { const m = put(to, new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xa27bff, transparent: true, depthWrite: false, toneMapped: false }), 0, y, 0); m.renderOrder = 2; return { m, w, h, reach, of: pieces.find(p => p.o === of) }; });

  // ── how it lives
  const clock = gunClock(g), at = WEAPONS.findIndex(w => w.id === 'srx'), FULL = .62, still = V(0, 0, 0), turn = { x: 0, y: 0, lx: euler.x, ly: euler.y }; let far = FULL, wanted = FULL, last = null, filled = -9, dip = 0, boltAt = 9, kick = 0, flip = false;
  const some = v => (Math.random() - .5) * v, ease = u => u * u * (3 - 2 * u), span = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  g._tick = (dt, now) => {
    const { t0, reloading, inspecting, shot } = clock.read(dt), step = Math.min(dt, .05); if (!(step > 0)) return; time.value = now % 600; const w = a => Math.atan2(Math.sin(a), Math.cos(a)), dx = Math.max(-.2, Math.min(.2, w(euler.x - turn.lx))), dy = Math.max(-.2, Math.min(.2, w(euler.y - turn.ly))); turn.lx = euler.x; turn.ly = euler.y;
    if (reloading && t0 > .62) filled = now; const mine = g.parent && !(now - filled < .4 && !reloading) ? Math.min(7, weaponAmmo[at]?.ammo ?? 7) : 7; if (last !== null && now - last > .4) { far = 0; dip = .12; wanted = 0; } last = now;      // (just drawn: for a moment it is the AMR, and then it turns)
    // a reload: the magazine drops, and with it everything shuts; the next one comes with seven drops in it
    const out = reloading ? ease(span(t0, .16, .32)) : 0, in_ = reloading ? 1 - ease(span(t0, .46, .60)) : 0, gone = reloading && t0 > .32 && t0 < .46, low = reloading ? (t0 < .39 ? out : in_) : 0, left = reloading ? (t0 < .39 ? mine : 7) : mine;
    if (shot) { dip = .16; kick = 1; boltAt = 0; drops.push(drops.shift()); drops[6].position.copy(place(6)); }
    const show = inspecting ? ease(span(t0, .04, .22)) * (1 - ease(span(t0, .80, .96))) : 0; flip = inspecting && t0 > .36 && t0 < .56;
    const want = flip ? 0 : reloading ? (t0 > .62 ? FULL : t0 > .12 || !mine ? 0 : FULL) : left > 0 ? FULL : 0; dip -= step; if (want !== wanted) { wanted = want; if (weaponModels[currentWeaponIdx] === g) playSoundEvent(want ? 'anti_open' : 'anti_shut', { volume: .9, minGap: 90 }); } if (shot) far = Math.min(far, .17); far += Math.sign(want - far) * Math.min(Math.abs(want - far), step * (want > far ? (dip > 0 ? 0 : 1.75) : 2.6)); front.value = far >= FULL - 1e-4 ? 9 : far;
    for (const p of pieces) { const aim = far > p.from || far >= FULL - 1e-4 ? 1 : 0; p.v += ((aim - p.open) * 1500 - p.v * 46) * step; p.open += p.v * step; const more = p.open * (1 + 5.2 * show), breathe = p.open * .0007 * Math.sin(now * 2.1 + p.from * 21); p.o.position.set(0, p.y * more + breathe, p.z * more); }
    if (low > 0 || gone) { mag.position.y -= .30 * low; mag.position.z += .05 * low; mag.rotation.x = -.5 * low; } else mag.rotation.x = 0; mag.visible = !gone; if (show) mag.position.y -= .012 * show;
    kick *= Math.exp(-step * 9); coils.forEach((c, i) => { const p = pieces[1].open; c.scale.set(1 + .16 * p, 1 + .16 * p, 1); c.rotation.z += step * (i ? -1 : 1) * (1.3 * p + 34 * kick); });
    boltAt += step; const pull = boltAt < .62 ? Math.sin(Math.PI * span(boltAt, .20, .60)) : reloading ? Math.sin(Math.PI * span(t0, .66, .84)) : 0; bolt.position.z = .024 + .042 * pull; bolt.rotation.z = .5 * Math.min(1, pull * 3);
    // the drops: held in the middle of nowhere, late when you turn
    still.set(0, dx * .05, dy * .035); count.value = far > .02 || !reloading ? left : 0; drops.forEach((m, i) => { m.visible = i < left; const home = place(i); if (show) { const a = i / 7 * Math.PI * 2 + now * 2.4; home.lerp(V(Math.cos(a) * .052, -.055 + .008 * Math.sin(now * 3 + i), -.064 + Math.sin(a) * .052), show); } home.y += .0010 * Math.sin(now * 3.1 + i * 1.7); home.z += .0010 * Math.cos(now * 2.6 + i * 2.3); const { v } = m.userData; v.addScaledVector(home.sub(m.position), 260 * step).multiplyScalar(Math.exp(-step * 13)).sub(still); m.position.addScaledVector(v, step); });
    ready_.visible = left > 0 && far > .10; ready_.position.set(0, .0085 + .0008 * Math.sin(now * 3.7), -.066 - .001 * Math.cos(now * 2.9));
    for (const { m, w, h, reach, of } of seams) { const [a, b] = reach(), long = b - a; m.visible = long > .0012; m.scale.set(w, h, Math.max(.0001, long)); m.position.z = (a + b) / 2; m.material.opacity = Math.min(1, of.open) * (.62 + .10 * Math.sin(now * 7 + a * 40) + .5 * kick) / (1 + 1.6 * show); }
  };
  g._calm = () => { far = FULL; dip = 0; for (const p of pieces) { p.open = 1; p.v = 0; } };
  // out of the brake, to both sides and backwards, comes light, not fire. (The game rolls a flash as it likes, and makes it three times as large: these two stay level)
  const flash = new THREE.Mesh(new THREE.SphereGeometry(.011, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe6dcff, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })), level = new THREE.Group(), jet = new THREE.ConeGeometry(.0110, .075, 20, 8, true); smooth(flash); flash.add(level); flash.visible = false;
  { jet.translate(0, -.0375, 0); const p = jet.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const u = -p.getY(i) / .075, k = (1 - u) ** 3.2; c.set([k * (1 - .45 * u), k * (1 - .60 * u), k], i * 3); } jet.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const jets = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); side(s => { for (const [back, k] of [[.35, 1], [.75, .62]]) { const m = smooth(gpMesh(level, jet, jets, s * .006, 0, .010)); m.quaternion.setFromUnitVectors(V(0, -1, 0), V(s, .06, back).normalize()); m.scale.setScalar(k); } }); level.updateMatrix = function () { this.rotation.z = -flash.rotation.z; THREE.Object3D.prototype.updateMatrix.call(this); };
  g._sightLine = { space: g, rear: V(0, S, .110), front: V(0, S, -.147) }; g._blended = true; g.userData.realismDetailed = true; W.known(g); gpDone(g, { muzzle: [Y, -.628], kick: .034, flash }); g._tick(1 / 60, 0); g._tick(1 / 60, 1 / 60); last = null; return g;
}

function buildParadoxEngine() {
  const g=new THREE.Group(),black=gpFinish(0x181c22,.28,.83,'steel'),edge=gpFinish(0x414b55,.34,.77,'steel');
  const rubber=GUN_MATS.grip(),dark=GUN_MATS.inner();
  const glow=(color,opacity)=>new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,
    side:THREE.DoubleSide,toneMapped:false,blending:THREE.AdditiveBlending});
  const pieces=[];
  const part=(name,x,y,z,dx,dy,dz,make)=>{
    const p=new THREE.Group();p.name=name;p.position.set(x,y,z);g.add(p);make(p);
    pieces.push({p,home:p.position.clone(),dir:new THREE.Vector3(dx,dy,dz)});return p;
  };
  part('Receiver',0,.015,-.018,0,.060,.024,p=>{
    gpContouredPart(p,black,[[-.093,-.018],[-.080,.021],[-.047,.029],[.065,.028],[.077,.007],[.054,-.020]],.043);
    gpReflexSight(p,0,.058,.008,.030);
    gpBox(p,edge,.027,.005,.110,0,.029,-.003);
  });
  part('Grip',0,-.009,.036,.028,-.061,.041,p=>{
    gpContouredPart(p,rubber,[[-.029,.006],[.022,.004],[.036,-.070],[.016,-.091],[-.010,-.085],[-.020,-.030]],.028);
    gpMesh(p, new THREE.TorusGeometry(.019,.0036,6,12,Math.PI*1.12), edge, 0, -.024, -.036, 0, Math.PI/2);
    gpBox(p,edge,.006,.019,.006,0,-.020,-.036,.25);
    gpBox(p,black,.031,.008,.040,0,-.086,.009);
  });
  part('Emitter',0,.016,-.118,-.016,.015,-.068,p=>{
    gpOpenMuzzle(p,.018,.011,.095,0,0,-.020,black,dark);
    for(const z of [.017,-.013,-.049])gpCyl(p,edge,.020,.020,.004,6,0,0,z);
  });
  for(const side of [-1,1])part('Side plate',side*.021,.010,-.026,side*.071,-.019,.013,p=>{
    gpContouredPart(p,edge,[[-.063,-.006],[-.053,.012],[.027,.014],[.053,.001],[.039,-.011],[-.046,-.013]],.006);
    for(let i=0;i<3;i++)gpBox(p,black,.002,.010,.006,side*.0038,.001,-.027+i*.017,.28);
  });
  const colors=[0x2a8cff,0xff8a22],ringHomes=[-.133,-.188],rings=[];
  for(let i=0;i<2;i++){
    const ring=new THREE.Group();ring.name=i?'Orange hex ring':'Blue hex ring';g.add(ring);
    const rim=new THREE.Mesh(new THREE.RingGeometry(.028,.035,6),edge);rim.material=edge.clone();rim.material.side=THREE.DoubleSide;ring.add(rim);
    const core = gpMesh(ring, new THREE.RingGeometry(.029,.032,6), glow(0x98cecf,.67), 0, 0, .001);
    const halo = gpMesh(ring, new THREE.RingGeometry(.025,.039,6), glow(0x98cecf,.24), 0, 0, .002);
    rings.push({ring,core,halo});
  }
  const tunnel=new THREE.Mesh(new THREE.CylinderGeometry(.029,.029,.055,6,1,true),glow(0xa9efff,.22));
  tunnel.name='Hex tunnel';tunnel.rotation.x=Math.PI/2;tunnel.position.set(0,.016,-.1605);g.add(tunnel);
  const portal=new THREE.Group();portal.name='Inspect portal';portal.position.set(0,.019,-.035);g.add(portal);
  const portalRims=colors.map((color,i)=>{
    const shape = gpMesh(portal, new THREE.RingGeometry(.023+i*.006,.028+i*.006,6), glow(color,.86), 0, 0, .001*i);return shape;
  });
  const disc = gpMesh(portal, new THREE.CircleGeometry(.024,6), glow(0xb4eaff,.48));
  const flash=makeMuzzleFlash();flash.position.set(0,.016,-.203);g.add(flash);g._flash=flash;
  let phase=0,aimBlend=0,wallAge=1,swapAge=1,snapAge=1,awaitingSwap=false;
  g._paradoxEvent=event=>{
    if(event==='portal')wallAge=0;
    if(event==='swap-start'){swapAge=0;snapAge=1;awaitingSwap=true;}
    if(event==='swap-complete'&&awaitingSwap){swapAge=Math.max(swapAge,.085);snapAge=0;awaitingSwap=false;}
  };
  g._tick=(dt,now,assembling)=>{
    if(assembling)return;
    phase+=dt;wallAge+=dt;swapAge+=dt;snapAge+=dt;
    const anim=g._reloadStart&&g._reloadDur?(Date.now()-g._reloadStart)/g._reloadDur:1;
    const inspecting=g._inspectMode&&anim<1,reload=!g._inspectMode&&anim<1;
    const show=inspecting?_eqSm(Math.max(0,Math.min(1,anim/.22,(1-anim)/.24))):0;
    const orbit=reload?_eqSm(Math.max(0,Math.min(1,(anim-.09)/.18,(.95-anim)/.18))):0;
    const wantsAim=isADS&&weaponModels[currentWeaponIdx]===g&&!inspecting&&!reload;
    aimBlend+=((wantsAim?1:0)-aimBlend)*(1-Math.exp(-dt*18));
    const fracture=snapAge<.15?1-_eqSm(snapAge/.15)
      :snapAge<1?0:_eqSm(Math.min(1,swapAge/.085))*Math.max(0,Math.min(1,(.34-swapAge)/.13));
    if(swapAge>.40)awaitingSwap=false;
    const spread=Math.max(show,fracture*.7);
    for(const [i,{p,home,dir}] of pieces.entries()){
      p.position.copy(home).addScaledVector(dir,spread);
      p.rotation.set(Math.sin(now*3+i)*spread*.33,spread*(i%2?-.31:.31),Math.cos(now*3+i)*spread*.26);
    }
    for(const [i,{ring,core,halo}] of rings.entries()){
      const sign=i?1:-1,a=sign*anim*Math.PI*5+i*Math.PI,loose=1-aimBlend;
      const spin=(phase*.9+Math.PI/6)%(Math.PI/3)-Math.PI/6;
      ring.position.set(orbit*Math.cos(a)*.069+sign*show*.038,.016+orbit*Math.sin(a)*.058+show*.028,
        ringHomes[i]+orbit*(.112+Math.sin(a)*.036)+show*.046);
      ring.rotation.set((sign*.23+Math.sin(phase*1.9)*.12)*loose+orbit*Math.sin(a)*.9,
        sign*.20*loose+orbit*Math.cos(a)*.9,sign*spin*loose+orbit*a);
      const flashStrength=Math.max(0,1-wallAge/.43);
      core.material.color.setHex(flashStrength||show?colors[i]:0x9edfea);
      halo.material.color.copy(core.material.color);
      core.material.opacity=.59+.40*Math.max(flashStrength,aimBlend);
      halo.material.opacity=.13+.43*Math.max(flashStrength,aimBlend*.7);
    }
    tunnel.visible=aimBlend>.66;tunnel.material.opacity=.27*aimBlend;
    portal.visible=show>.08;portal.scale.setScalar(.1+.9*show);
    portal.rotation.y=.35;disc.material.opacity=(.29+.10*Math.sin(now*13))*show;
    portalRims.forEach((rim,i)=>{rim.rotation.z=phase*(i?2:-2.5);rim.material.opacity=show*.92;});
  };
  g._calm=()=>{
    phase=aimBlend=0;wallAge=swapAge=snapAge=1;awaitingSwap=false;
    for(const {p,home} of pieces){p.position.copy(home);p.rotation.set(0,0,0);}
    rings.forEach(({ring,core,halo},i)=>{
      ring.position.set(0,.016,ringHomes[i]);ring.rotation.set(i?.23:-.23,i?.20:-.20,0);
      core.material.color.setHex(0x9edfea);halo.material.color.setHex(0x9edfea);
    });
    portal.visible=tunnel.visible=false;
  };
  g._calm();g._greebled=true;g._handDetailed=true;g._blended=true;g.userData.realismDetailed=true;
  g.position.set(.11,-.10,-.25);return g;
}
function buildBat() {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshLambertMaterial({ color: 0x8b5a2b });
  // 🏏 One lathed surface, not three stacked cylinders. Two things were wrong
  // with the old bat. First, rotation.x = +PI/2 maps the cylinder's +Y end to
  // +Z, so the WIDE 0.035 end was sitting at the hand and the 0.015 end was the
  // striking tip — the taper ran backwards. Second, the barrel, the handle and
  // the knob were three separate meshes in two colours, so the joints showed as
  // steps in a shape that in reality is one unbroken curve.
  //
  // A revolved profile fixes both at once: a single continuous surface, widest
  // at the tip and narrowing all the way down to the hand, with no seams and
  // nothing bolted on. Profile runs from the knob (y=0) to the tip (y=0.52).
  const profile = [
    [0.000, 0.000], [0.020, 0.004], [0.021, 0.014], [0.0145, 0.026],
    [0.0135, 0.070], [0.015, 0.130], [0.019, 0.195], [0.024, 0.265],
    [0.029, 0.340], [0.033, 0.415], [0.035, 0.480], [0.033, 0.508],
    [0.026, 0.518], [0.000, 0.520],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  gpMesh(g, new THREE.LatheGeometry(profile, 14), woodMat, 0, 0, 0.230, -Math.PI / 2);   // -PI/2 maps +Y to -Z, putting the fat end away from the player where it; belongs. Shifted so the knob still lands where the old grip did.
  g.position.set(0.10, -0.12, -0.20); return g;
}

function buildKnife() {
  const g = new THREE.Group();
  const bladeMat  = new THREE.MeshLambertMaterial({ color: 0xd0d8e0 });
  const edgeMat   = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const gripMat   = new THREE.MeshLambertMaterial({ color: 0x2a1a0a });
  const boltMat   = new THREE.MeshLambertMaterial({ color: 0x888888 });
  // Short blade
  gpMesh(g, new THREE.BoxGeometry(0.012, 0.022, 0.16), bladeMat, 0, 0, -0.04);
  // Blade tip triangle
  gpMesh(g, new THREE.CylinderGeometry(0, 0.012, 0.040, 3), bladeMat, 0, 0, -0.140, Math.PI / 2);
  // Edge
  gpMesh(g, new THREE.BoxGeometry(0.002, 0.003, 0.15), edgeMat, 0.007, -0.010, -0.040);
  // Guard
  gpMesh(g, new THREE.BoxGeometry(0.045, 0.012, 0.010), boltMat, 0, 0, 0.045);
  // Grip
  gpMesh(g, new THREE.BoxGeometry(0.016, 0.030, 0.11), gripMat, 0, 0, 0.108);
  // Grip rivets
  [0.075, 0.120].forEach(z => {
    gpMesh(g, new THREE.SphereGeometry(0.005, 4, 3), boltMat, 0.010, 0, z);
  });
  g.position.set(0.10, -0.12, -0.20); return g;
}
// 🛑 Battle Axe -> a street sign pulled out of the ground: the punched steel post is the haft, the red octagon is the head, and its top edge is ground sharp.
function buildStopSignAxe() {
  const { g, M, box, grip, done } = lpMelee();
  const red = gpFinish(0xc81e24, .40, .22, 'steel'), white = gpFinish(0xf2f3f5, .45, .10, 'polymer'), post = lpSteel(0x9aa1a8, .38, .70);
  for (const m of [red, white]) m.flatShading = true;
  // the post: a square tube with a row of holes punched up it, two reflective bands, tape for a grip
  box(post, 0.018, 0.018, 0.440, 0, 0, -0.045);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) box(M.cord, 0.0006, 0.0062, 0.0062, s * 0.0093, 0, -0.130 + i * 0.016, Math.PI / 4);
  for (const [z, mat] of [[0.004, red], [0.014, white], [0.024, red]]) box(mat, 0.0196, 0.0196, 0.010, 0, 0, z);
  grip(0.040, 0.170, 0.0150);
  // the sign: its faces look sideways, as it is swung
  const R = 0.094, CY = 0, CZ = 0;                                                  // drawn round its own middle, then bent a little toward you on the post
  const sign = new THREE.Group(); sign.position.set(0, 0.052, -0.222); sign.rotation.y = 0.34; g.add(sign);
  const onSign = (mat, w, h, d, x, y, z, rx = 0) => gpBox(sign, mat, w, h, d, x, y, z, rx);
  const oct = (r) => { const pts = []; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; pts.push([CZ + Math.cos(a) * r, CY + Math.sin(a) * r]); } return pts; };
  gpPlate(sign, M.steel, oct(R), 0.0100);                                              // the bare metal rim
  gpPlate(sign, white, oct(R * 0.950), 0.0122);
  gpPlate(sign, red, oct(R * 0.855), 0.0136);
  // the word, painted once and laid on both faces
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 128;
  try {
    const c = canvas.getContext('2d'); c.clearRect(0, 0, 256, 128);
    c.fillStyle = '#f4f5f7'; c.font = 'bold 96px "Arial Narrow", "Helvetica Neue", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('STOP', 128, 68, 244);
  } catch (e) {}
  const word = new THREE.CanvasTexture(canvas); word.colorSpace = THREE.SRGBColorSpace; word.anisotropy = 4;
  const paint = new THREE.MeshStandardMaterial({ map: word, transparent: true, roughness: .45, metalness: .05, depthWrite: false });
  for (const s of [-1, 1]) {
    gpMesh(sign, new THREE.PlaneGeometry(R * 1.50, R * 0.75), paint, s * 0.0087, CY, CZ, 0, s * Math.PI / 2);
    for (const dy of [-0.058, 0.058]) { onSign(M.steel, 0.0022, 0.0100, 0.0100, s * 0.0078, CY + dy, CZ, Math.PI / 4); onSign(M.dark, 0.0030, 0.0040, 0.0040, s * 0.0080, CY + dy, CZ); }   // the bolts
  }
  // the three top sides, ground to an edge
  const rim = oct(R * 1.012);
  for (let i = 0; i < 3; i++) {
    const [z0, y0] = rim[i], [z1, y1] = rim[i + 1], len = Math.hypot(z1 - z0, y1 - y0);
    onSign(M.steel, 0.0036, 0.0070, len + 0.002, 0, (y0 + y1) / 2, (z0 + z1) / 2, -Math.atan2(y1 - y0, z1 - z0));
  }
  // the clamp that holds it to the post, and the post's torn-off top
  box(M.dark, 0.026, 0.026, 0.022, 0, 0, -0.176); box(M.dark, 0.026, 0.026, 0.016, 0, 0, -0.262);
  for (const [x, y, l] of [[-0.005, 0.004, 0.020], [0.005, -0.003, 0.032], [0.001, -0.006, 0.012]]) box(post, 0.0050, 0.0050, l, x, y, -0.268 - l / 2);
  const pivot = new THREE.Group(); pivot.position.set(0, 0, 0.020);                // what the entrance tosses and turns over
  for (const c of [...g.children]) { c.position.sub(pivot.position); pivot.add(c); }
  g.add(pivot); g._pivot = pivot;
  return done();
}

// 👻 Scythe -> Soul Harvester. A bone-black snath ending in two empty jaws; the blade is not attached to them. It floats a finger's width
// ahead, made of cold light, with souls circling it and ash-pale motes lifting off. Moving or swinging leaves afterimages of it behind.
function buildSoulHarvester() {
  const g = new THREE.Group();
  const iron = lpSteel(0x23242f, .40, .62), bone = gpFinish(0xb9b6a8, .62, .04, 'polymer'), wrap = GUN_MATS.grip(); bone.flatShading = true;
  const lightMat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const soul = new THREE.MeshBasicMaterial({ color: 0x8ff7ff, toneMapped: false });
  gpCyl(g, iron, .0095, .0125, .440, 8, 0, 0, -.030);
  gpCyl(g, wrap, .0138, .0138, .112, 10, 0, 0, .134);
  for (let i = 0; i < 5; i++) { gpMesh(g, new THREE.TorusGeometry(.0128, .0030, 4, 8), bone, 0, 0, -.160 + i * .052); }   // vertebrae
  gpCyl(g, bone, .0001, .0140, .036, 6, 0, 0, .212, Math.PI / 2);                    // the spur at the foot
  // the head of the snath: a small skull holding two jaws open on nothing
  const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(.027, 0), bone); skull.position.set(0, .004, -.258); skull.scale.set(.92, 1, 1.1); g.add(skull);
  for (const s of [-1, 1]) {
    gpMesh(g, new THREE.IcosahedronGeometry(.0058, 0), soul, s * .0215, .010, -.264);
    gpBox(g, bone, .007, .006, .044, s * .008, .030, -.284, .52, s * .10);           // upper prongs
    gpBox(g, bone, .006, .005, .034, s * .007, -.022, -.280, -.50, s * .08);         // lower prongs
  }
  // ── the blade: nothing joins it to the haft ──
  const lean = new THREE.Group(); lean.rotation.z = -.62; g.add(lean);              // tipped over to the right, so you see its face from behind the haft
  const head = new THREE.Group(); head.position.set(0, .010, -.332); head.rotation.y = -Math.PI / 2; lean.add(head);   // the hook comes back down toward the handle, as a scythe's does
  const outline = (grow) => {
    const s = new THREE.Shape(), k = grow;
    s.moveTo(-.012 * k, -.030 * k);
    s.bezierCurveTo(-.070 * k, .070 * k, -.056 * k, .196 * k, .042 * k, .238 * k);
    s.bezierCurveTo(.112 * k, .266 * k, .180 * k, .232 * k, .214 * k, .164 * k);
    s.bezierCurveTo(.140 * k, .206 * k, .072 * k, .180 * k, .040 * k, .118 * k);
    s.quadraticCurveTo(.012 * k, .058 * k, .020 * k, -.028 * k);
    s.closePath(); return s;
  };
  const geo = new THREE.ShapeGeometry(outline(1), 26);
  const body = gpMesh(head, geo, new THREE.MeshBasicMaterial({ color: 0x2f9fd0, transparent: true, opacity: .46, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  const aura = gpMesh(head, new THREE.ShapeGeometry(outline(1.10), 26), lightMat(0x3fd8ff, .16), -.004, -.006, -.002);
  gpMesh(head, new THREE.ShapeGeometry(outline(.62), 20), lightMat(0xbffcff, .22), -.006, .052, .002);
  const edge = outline(1).getPoints(18).slice(0, -1).map(p => new THREE.Vector3(p.x, p.y, 0));
  const rimMat = lightMat(0xdfffff, .90);
  head.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge, true), 90, .0024, 5, true), rimMat));
  for (let i = 0; i < 4; i++) {                                                     // cracks of brighter light through it
    const t = i / 3, at = new THREE.Vector3(-.026 + t * .092, .060 + t * .128, .001);
    const crack = new THREE.Mesh(new THREE.BoxGeometry(.0022, .040 - i * .004, .0012), lightMat(0xe8ffff, .55)); crack.position.copy(at); crack.rotation.z = -.35 - t * .85; head.add(crack);
  }
  // ── souls circling, motes rising ──
  const souls = new THREE.Group(); lean.add(souls);
  const wisps = [0, 1, 2].map(i => {
    const beads = [];
    for (let j = 0; j < 5; j++) { const m = gpMesh(souls, new THREE.IcosahedronGeometry(.0085 * (1 - j * .17), 0), lightMat(j ? 0x56d8ff : 0xeaffff, .85 - j * .15)); beads.push(m); }
    return { beads, ph: i * Math.PI * 2 / 3 };
  });
  const moteGeo = new THREE.OctahedronGeometry(.0040, 0), motes = [];
  for (let i = 0; i < 34; i++) {
    const m = gpMesh(souls, moteGeo, lightMat(i % 3 ? 0x7fe8ff : 0xf0ffff, .7));
    motes.push({ m, age: Math.random() * 1.4, life: .9 + Math.random() * .8, at: new THREE.Vector3(), drift: new THREE.Vector3() });
  }
  const spawn = (p) => {                                                            // somewhere along the blade
    const t = Math.random(), a = Math.random() * Math.PI * 2;
    p.at.set((Math.random() - .5) * .014, .020 + t * .215 + (Math.random() - .5) * .03, -.332 - .030 + t * t * .190 + (Math.random() - .5) * .03);
    p.drift.set(Math.cos(a) * .018, .030 + Math.random() * .045, Math.sin(a) * .014 + .020);
  };
  motes.forEach(p => { spawn(p); p.m.position.copy(p.at); });
  const show = (dt, now) => {
    head.position.set(0, .010 + Math.sin(now * 2.1) * .0075, -.332 + Math.sin(now * 1.4 + 1) * .0050);
    head.rotation.z = Math.sin(now * 1.7) * .045;
    body.material.opacity = .42 + .08 * Math.sin(now * 4.7);
    aura.material.opacity = .13 + .07 * Math.sin(now * 3.1 + 2);
    rimMat.opacity = .82 + .15 * Math.sin(now * 6.3);
    for (const w of wisps) w.beads.forEach((b, j) => {
      const a = now * 2.3 + w.ph - j * .20;
      b.position.set(Math.sin(a) * .052, .105 + Math.cos(a) * .105 + Math.sin(a * 2) * .012, -.305 + Math.sin(a) * .055);
    });
    for (const p of motes) {
      p.age += dt; if (p.age >= p.life) { p.age = 0; spawn(p); }
      const k = p.age / p.life;
      p.m.position.copy(p.at).addScaledVector(p.drift, p.age);
      p.m.scale.setScalar(Math.max(.05, Math.sin(Math.PI * k)) * (1 + .3 * Math.sin(now * 9 + p.life * 20)));
      p.m.material.opacity = .80 * Math.sin(Math.PI * k);
    }
  };
  const prev = new THREE.Vector3(), prevCamera = new THREE.Vector3(), at = new THREE.Vector3(), lastEcho = new THREE.Vector3();
  let haveSample = false, elapsed = 0, epoch = -1;
  g._calm = () => { haveSample = false; elapsed = 0; };
  g._tick = (dt, now, assembling) => {
    if (assembling || isDead) { g._calm(); return; }
    show(dt, now);
    head.getWorldPosition(at);
    if (epoch !== matchEpoch) { epoch = matchEpoch; haveSample = false; }
    elapsed += dt;
    const travel = at.distanceTo(prev), moving = camera.position.distanceTo(prevCamera) > dt * .75 || meleeSwingT < 1;
    if (!haveSample || travel >= 1.7 || !moving) lastEcho.copy(at);
    if (haveSample && moving && travel < 1.7 && at.distanceTo(lastEcho) > .040 && elapsed >= .028 && _scytheGhosts.length < 18) {
      const ghost = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x9ef1ff, transparent: true, opacity: .32, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
      ghost.matrixAutoUpdate = false; ghost.matrix.copy(head.matrixWorld); scene.add(ghost);
      _scytheGhosts.push({ mesh: ghost, age: 0, epoch }); elapsed = 0; lastEcho.copy(at);
    }
    prev.copy(at); prevCamera.copy(camera.position); haveSample = true;
  };
  g._soulShow = show;
  g._greebled = true; g._handDetailed = true;
  g.position.set(.14, -.12, -.30); return g;
}

// 🍩 Medkit -> a box of donuts with a red cross on the lid. Using it opens the lid, one donut comes up to your mouth and goes in three bites.
function buildDonutBox() {
  const g = new THREE.Group();
  const flat = (color, rough = .6, own = .08) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: .03, emissive: color, emissiveIntensity: own, flatShading: true });
  const card = flat(0xf29ac0), cardDark = flat(0xd66f9c), paper = flat(0xfff3e2, .8, .14), white = flat(0xffffff, .45, .22), red = flat(0xd3232c, .4, .16), dough = flat(0xd9974a, .7);
  const icings = [0xff6fae, 0x5a3320, 0xfff0d8, 0x8fe3c8, 0xffcf3f, 0xff6fae].map(c => flat(c, .28, .14));
  const sprinkles = [0xff3b4e, 0x35c0ff, 0xffe23d, 0x54e070, 0xffffff].map(c => flat(c, .35, .3));
  const box = (mat, w, h, d, x, y, z, parent = g, rx = 0, ry = 0, rz = 0) => { const m = gpMesh(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz); return m; };
  const W = .134, D = .092, H = .030;
  box(card, W, .004, D, 0, -H / 2, 0); box(paper, W - .008, .002, D - .008, 0, -H / 2 + .003, 0);
  for (const s of [-1, 1]) { box(card, .004, H, D, s * (W / 2 - .002), 0, 0); box(card, W - .008, H, .004, 0, 0, s * (D / 2 - .002)); }
  box(cardDark, W + .001, .005, .0014, 0, -H / 2 + .006, D / 2);                    // a darker stripe round the front
  for (let i = 0; i < 9; i++) box(white, .006, .006, .0012, -.056 + i * .014, .001, D / 2 + .0004, g, 0, 0, Math.PI / 4);
  // a donut: dough, a cap of icing and sprinkles. `arc` is how much of the ring is left.
  const donut = (icing, seed, arc = Math.PI * 2) => {
    const d = new THREE.Group(), R = .0128, r = .0072;
    gpMesh(d, new THREE.TorusGeometry(R, r, 6, Math.max(3, Math.round(12 * arc / (Math.PI * 2))), arc), dough, 0, 0, 0, -Math.PI / 2);
    const top = new THREE.Mesh(new THREE.TorusGeometry(R, r * .86, 6, Math.max(3, Math.round(12 * arc / (Math.PI * 2))), arc), icing); top.rotation.x = -Math.PI / 2; top.position.y = .0028; top.scale.z = .82; d.add(top);
    for (let i = 0; i < 9; i++) {
      const a = (i + .5) / 9 * arc, off = ((i * 7 + seed) % 5 - 2) * .0017;
      box(sprinkles[(i + seed) % 5], .0046, .0014, .0015, Math.cos(a) * (R + off), .0093, -Math.sin(a) * (R + off), d, 0, i * 1.9 + seed);
    }
    if (arc < Math.PI * 2) for (const a of [0, arc]) { gpMesh(d, new THREE.CircleGeometry(r * .98, 6), paper, Math.cos(a) * R, 0, -Math.sin(a) * R, 0, a + (a ? 0 : Math.PI)); }   // the crumb where it was bitten
    return d;
  };
  for (let i = 0; i < 6; i++) {
    if (i === 4) continue;                                                          // the middle front one is the one you take
    const d = donut(icings[i], i); d.position.set(-.042 + (i % 3) * .042, -.004, i < 3 ? -.021 : .021); d.rotation.y = i * 1.1; g.add(d);
  }
  // the one that gets eaten: whole, then with one, two and three bites gone
  const eaten = new THREE.Group(); eaten.position.set(0, -.004, .021); g.add(eaten);
  const stages = [Math.PI * 2, Math.PI * 1.52, Math.PI * 1.0, Math.PI * .46].map(a => { const d = donut(icings[4], 4, a); d.rotation.y = -Math.PI / 2 - (Math.PI * 2 - a) / 2; eaten.add(d); return d; });
  const stage = n => stages.forEach((d, i) => { d.visible = i === n; });
  stage(0);
  // the lid, hinged along the back
  const lid = new THREE.Group(); lid.position.set(0, H / 2 + .001, -D / 2); g.add(lid); g._lid = lid; lid._axis = 'x'; lid._open = -2.05;
  box(card, W + .002, .005, D + .002, 0, .0025, D / 2, lid);
  box(card, W + .002, .014, .004, 0, -.004, D + .001, lid);
  box(paper, W - .012, .001, D - .012, 0, -.0006, D / 2, lid);
  box(white, .054, .0016, .054, 0, .0056, D / 2, lid, 0, Math.PI / 4);
  box(red, .040, .0016, .013, 0, .0068, D / 2, lid); box(red, .013, .0018, .040, 0, .0069, D / 2, lid);
  for (const [x, z, k] of [[-.050, .018, 0], [.052, .022, 1], [-.048, .072, 2], [.047, .070, 3], [-.030, .046, 4]]) box(sprinkles[k], .010, .0012, .0032, x, .0058, z, lid, 0, k * 1.3);
  // sprinkles and little crosses drift up while you heal
  const fx = new THREE.Group(); fx.userData.eqFx = true; g.add(fx); fx.visible = false;
  const bits = [];
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: [0xff6fae, 0xffffff, 0x6dff9a, 0xffe23d][i % 4], transparent: true, opacity: .9, depthWrite: false });
    const m = new THREE.Group(); fx.add(m);
    box(mat, .010, .0032, .0032, 0, 0, 0, m); if (i % 4 === 2) box(mat, .0032, .010, .0032, 0, 0, 0, m);
    bits.push({ m, mat, ph: i / 12, x: ((i * 5) % 12 - 5.5) * .010, z: ((i * 7) % 12 - 5.5) * .006 });
  }
  let bites = 0;
  const faceYou = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(.82, .26, .51).normalize());   // ring-side to the camera while it is held up
  g._healFx = (k, t = 0) => {
    fx.visible = k > .01;
    if (!k && !t) { bites = 0; stage(0); eaten.position.set(0, -.004, .021); eaten.rotation.set(0, 0, 0); eaten.scale.setScalar(1); eaten.visible = true; return; }
    for (const b of bits) {
      const u = (t * 2.4 + b.ph) % 1;
      b.m.position.set(b.x, .010 + u * .085, b.z); b.m.rotation.set(u * 3, u * 4 + b.ph * 6, 0); b.mat.opacity = k * Math.sin(Math.PI * u) * .95;
    }
    const up = _eqSm((t - .18) / .22);                                               // out of the box and up to your mouth
    eaten.position.set(-.022 * up, -.004 + .088 * up, .021 - .020 * up);
    eaten.quaternion.identity().slerp(faceYou, up); eaten.scale.setScalar(1 + .35 * up);
    const n = (t > .46) + (t > .60) + (t > .74);
    if (n > bites) { try { _useSound('crunch'); } catch (e) {} }
    bites = n; stage(Math.min(3, n));
    eaten.visible = t < .82;
  };
  g._donut = eaten;
  g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; });
  g._greebled = true; g._handDetailed = true;
  g.rotation.set(.42, -.18, 0);
  g.position.set(.09, -.13, -.25);
  return g;
}

// 🕷️ Grapple Hook -> a clockwork spider that rides your hand: gunmetal shell, brass joints, amber eyes, and a spinneret that fires a web.
function buildWebSpider() {
  const g = new THREE.Group();
  const shell = lpSteel(0x2b2f36, .34, .74), dark = lpSteel(0x15171b, .44, .66), brass = lpSteel(0xd9a62e, .24, .84), steel = lpSteel(0xaeb5bd, .28, .80);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffb21a, toneMapped: false }), silk = new THREE.MeshBasicMaterial({ color: 0xf4f8ff, toneMapped: false });
  const gem = (mat, r, x, y, z, sx = 1, sy = 1, sz = 1, parent = g) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m; };
  const flatGem = m => { m.material.flatShading = true; return m; };
  // abdomen at the back, banded in brass, with a wound spool showing on top
  const abdomen = new THREE.Group(); abdomen.position.set(0, .012, .046); g.add(abdomen);
  flatGem(gem(shell, .036, 0, 0, 0, .96, .82, 1.18, abdomen));
  for (const [z, r] of [[-.016, .0335], [.014, .0325]]) { const band = new THREE.Mesh(new THREE.TorusGeometry(r, .0030, 4, 14), brass); band.position.z = z; band.scale.y = .84; abdomen.add(band); }
  const spool = new THREE.Group(); spool.position.set(0, .029, -.001); abdomen.add(spool);
  gpCyl(spool, silk, .0095, .0095, .020, 10, 0, 0, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) gpCyl(spool, brass, .0130, .0130, .003, 8, s * .0115, 0, 0, 0, Math.PI / 2);
  // head, eyes, fangs
  flatGem(gem(shell, .026, 0, .004, -.008, 1.05, .80, 1.05));
  gpBox(g, brass, .026, .004, .030, 0, .026, -.010, .10);
  for (const [x, y, r] of [[-.0095, .012, .0062], [.0095, .012, .0062], [-.019, .006, .0038], [.019, .006, .0038], [-.005, .0205, .0030], [.005, .0205, .0030]]) {
    gem(eyeMat, r, x, y, -.032 + Math.abs(x) * .22);
    gpMesh(g, new THREE.TorusGeometry(r * 1.08, r * .24, 4, 8), brass, x, y, -.0318 + Math.abs(x) * .22);
  }
  for (const s of [-1, 1]) { gpBox(g, steel, .005, .013, .006, s * .008, -.008, -.034, .35, 0, s * .25); gpCyl(g, steel, .0001, .0026, .013, 5, s * .0058, -.018, -.039, -2.5); }
  // the spinneret that does the shooting
  gpCyl(g, brass, .0082, .0100, .018, 8, 0, -.004, -.042);
  gpCyl(g, steel, .0056, .0056, .012, 8, 0, -.004, -.055);
  gpCyl(g, silk, .0030, .0030, .004, 8, 0, -.004, -.062);
  // eight jointed legs: two reach forward, the rest curl down round your hand
  const legs = [];
  const limb = (parent, from, to, thick, mat) => {
    const d = to.clone().sub(from), m = new THREE.Mesh(new THREE.CylinderGeometry(thick * .72, thick, d.length(), 5), mat);
    m.position.copy(from).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); parent.add(m); return m;
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const plan = [                                                                    // right-hand side: hip, knee, ankle, claw
    [V(.018, .000, -.022), V(.050, .030, -.046), V(.052, .012, -.086), V(.040, -.010, -.100)],
    [V(.022, .000, -.008), V(.062, .032, -.018), V(.074, -.012, -.030), V(.060, -.038, -.036)],
    [V(.022, .000,  .006), V(.060, .026,  .018), V(.064, -.026,  .026), V(.034, -.056,  .030)],
    [V(.020, .002,  .018), V(.050, .028,  .050), V(.050, -.020,  .070), V(.024, -.050,  .072)],
  ];
  plan.forEach((pts, i) => [-1, 1].forEach(s => {
    const hip = pts[0].clone(); hip.x *= s;
    const leg = new THREE.Group(); leg.position.copy(hip); g.add(leg);
    const p = pts.map(v => V(v.x * s, v.y, v.z).sub(hip));
    limb(leg, p[0], p[1], .0052, shell); limb(leg, p[1], p[2], .0044, dark); limb(leg, p[2], p[3], .0032, steel);
    gem(brass, .0062, p[0].x, p[0].y, p[0].z, 1, 1, 1, leg); gem(brass, .0060, p[1].x, p[1].y, p[1].z, 1, 1, 1, leg); gem(brass, .0044, p[2].x, p[2].y, p[2].z, 1, 1, 1, leg);
    legs.push({ leg, s, i });
  }));
  let kick = 0, last = 0;
  g._webShot = () => { kick = 1; };
  const pose = (dt, now) => {
    kick = Math.max(0, kick - dt * 3.4);
    for (const L of legs) {
      const idle = Math.sin(now * 2.2 + L.i * 1.7 + (L.s > 0 ? 0 : 2.4)), twitch = Math.max(0, Math.sin(now * .9 + L.i * 2.3 + L.s) - .93) * 5;
      L.leg.rotation.z = L.s * (idle * .035 + twitch * .12 + (L.i === 0 ? kick * .55 : -kick * .12));
      L.leg.rotation.x = L.i === 0 ? -kick * .5 : 0;
    }
    abdomen.scale.setScalar(.86 * (1 + .018 * Math.sin(now * 3) - .10 * Math.sin(Math.PI * Math.min(1, kick))));
    spool.rotation.x += dt * (kick * 40);
    eyeMat.color.setHex(kick > .05 ? 0xfff2b0 : (Math.sin(now * 1.3) > .985 ? 0x6a4208 : 0xffb21a));
  };
  g._tick = (dt, now, assembling) => { if (!assembling) pose(dt, now); last = now; };
  g._calm = () => { kick = 0; for (const L of legs) L.leg.rotation.set(0, 0, 0); abdomen.scale.setScalar(.86); };
  g._spiderPose = pose;
  for (const c of g.children) { c.position.multiplyScalar(.86); c.scale.multiplyScalar(.86); }      // sized to sit on a hand
  g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; });
  g._greebled = true; g._handDetailed = true;
  g.position.set(.11, -.115, -.215);
  return g;
}
function buildFragGrenade() {
  const g = new THREE.Group();
  const oliveMat = new THREE.MeshLambertMaterial({ color: 0x4a5a28 });
  const darkMat  = new THREE.MeshLambertMaterial({ color: 0x222222 });
  const steelMat = new THREE.MeshPhongMaterial({ color: 0x9aa0a8, shininess: 80, specular: 0xffffff });
  // Main body
  // 14x10 rather than 10x8: on a coarse sphere the flat of a facet sits ~1.7 mm
  // inside the nominal radius, which was enough for the lever to poke back out
  // through the body low down. Smoother body, and the lever stays buried.
  gpMesh(g, new THREE.SphereGeometry(0.045, 14, 10), oliveMat);
  // 💣 The four "segmented ridges" that used to be here were tori of outer
  // radius 0.036 sitting inside a sphere of radius 0.045 — buried 9 mm under
  // the surface, so not one of them was ever visible. Four meshes of pure cost.
  // Deleted. What a grenade actually needs to read as a grenade is the fuse
  // assembly on top, the spoon down the side and the ring you pull.
  gpMesh(g, new THREE.CylinderGeometry(0.014, 0.017, 0.020, 8), darkMat, 0, 0.048);
  gpMesh(g, new THREE.CylinderGeometry(0.017, 0.015, 0.009, 8), darkMat, 0, 0.061);
  // Safety lever ("spoon"): a tab under the cap and the arm that runs down the
  // side of the body. Both ends overlap what they attach to — the tab into the
  // neck, the arm's foot into the sphere — so it lies along the grenade rather
  // than hovering beside it.
  gpMesh(g, new THREE.BoxGeometry(0.024, 0.006, 0.013), steelMat, 0.011, 0.057);
  gpMesh(g, new THREE.BoxGeometry(0.006, 0.070, 0.014), steelMat, 0.029, 0.024, 0, 0, 0, 0.259);
  // Pull ring on the opposite side, on a pin that passes through the fuse.
  gpMesh(g, new THREE.CylinderGeometry(0.002, 0.002, 0.034, 6), steelMat, -0.008, 0.056, 0, 0, 0, Math.PI / 2);
  gpMesh(g, new THREE.TorusGeometry(0.011, 0.0025, 5, 12), steelMat, -0.023, 0.056, 0, 0, Math.PI / 2);
  g.position.set(0.10, -0.12, -0.20); return g;
}
function buildThunderbird() {
  const g=new THREE.Group(),armor=gpFinish(0x263641,.43,.65,'steel'),steel=gpFinish(0x7995a6,.32,.72,'steel');
  const dark=GUN_MATS.inner(),grip=GUN_MATS.grip(),blue=new THREE.MeshBasicMaterial({color:0x5edcff,toneMapped:false});
  const eyes=blue.clone(),sensors=blue.clone();
  gpPlate(g,armor,[[-.196,.006],[-.161,.061],[.070,.069],[.172,.026],[.160,-.035],[.028,-.061],[-.154,-.038]],.092);
  gpPlate(g,grip,[[.018,-.039],[.068,-.043],[.086,-.133],[.044,-.144],[.014,-.066]],.039);
  gpBox(g,grip,.043,.059,.037,0,-.065,-.127,-.16);
  gpBox(g,steel,.074,.014,.127,0,.063,.039);
  gpBox(g,dark,.052,.038,.014,0,.060,.115);
  gpBox(g,blue,.032,.012,.003,0,.065,.123);
  gpOpenMuzzle(g,.029,.017,.071,0,.047,-.178,steel,dark);
  for(const s of [-1,1]){
    gpPlate(g,dark,[[-.130,.039],[.098,.044],[.137,.021],[.066,-.017],[-.104,-.015]],.010,s*.046);
    gpBox(g,steel,.013,.015,.120,s*.049,-.016,-.018,0,s*.06);
    for(let i=0;i<5;i++)gpBox(g,sensors,.005,.007,.016,s*.053,.021,-.105+i*.038,0,0,s*.2);
  }
  const cassette=new THREE.Group();cassette.name='thunderbird-missile-cassette';g.add(cassette);
  gpBox(cassette,dark,.064,.049,.137,0,-.006,-.027);
  for(const x of [-.018,.018])for(let i=0;i<3;i++){
    gpCyl(cassette,steel,.009,.009,.038,6,x,.024,-.072+i*.045,0);
    gpCyl(cassette,armor,.002,.009,.012,6,x,.047,-.072+i*.045,0);
  }
  const head=new THREE.Group();head.name='thunderbird-head';head.position.set(0,.041,-.094);g.add(head);
  gpPlate(head,armor,[[-.076,.028],[-.053,.062],[-.004,.057],[.025,.020],[.010,-.019],[-.064,-.016]],.060);
  gpPlate(head,steel,[[-.147,.009],[-.119,.040],[-.066,.032],[-.058,.008],[-.101,.007]],.036);
  for(const s of [-1,1])gpBox(head,eyes,.004,.011,.023,s*.031,.034,-.049,.20,0,s*.15);
  const jaw=new THREE.Group();jaw.name='thunderbird-beak';jaw.position.set(0,.002,-.053);head.add(jaw);
  gpPlate(jaw,steel,[[-.084,-.007],[-.055,-.022],[.004,-.013],[.004,.004],[-.065,.002]],.030);
  const tipLight=new THREE.Sprite(new THREE.SpriteMaterial({map:_getGlowPuffTex(),color:0x8be6ff,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
  tipLight.position.set(0,.007,-.129);tipLight.userData.eqFx=true;head.add(tipLight);
  const wingFeather=(root,mat,x,y,z,len)=>{
    const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(.037,-.010);shape.lineTo(len,.072);
    shape.lineTo(len-.033,.103);shape.lineTo(.005,.043);shape.closePath();
    const geo=new THREE.ExtrudeGeometry(shape,{depth:.007,bevelEnabled:false});geo.rotateX(Math.PI/2);
    const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);root.add(mesh);
  };
  const wings=[-1,1].map(side=>{
    const hinge=new THREE.Group();hinge.name='thunderbird-wing-'+side;hinge.position.set(side*.041,.052,-.128);g.add(hinge);
    const feathers=new THREE.Group();feathers.scale.x=side;hinge.add(feathers);
    gpBox(feathers,dark,.095,.019,.049,.048,0,.020,0,-.24);
    const lights=[];
    for(let i=0;i<5;i++){
      const z=i*.025,len=.232-i*.025;
      wingFeather(feathers,i%2?steel:armor,.013,-i*.004,z,len);
      const light=gpBox(feathers,blue.clone(),.018,.002,.004,.036+len*.47,.002-i*.004,z+.043,0,-.42);
      lights.push(light);
    }
    const tip=new THREE.Object3D();tip.position.set(.238,0,.074);feathers.add(tip);
    return {side,hinge,tip,lights};
  });
  const arcMat=new THREE.MeshBasicMaterial({color:0x72cfff,transparent:true,depthWrite:false,toneMapped:false});
  const arcCore=new THREE.MeshBasicMaterial({color:0xe0ffff,toneMapped:false});
  const arcs=Array.from({length:2},(_,j)=>Array.from({length:7},()=>{
    const m=gpBox(g,j?arcCore:arcMat,1,1,1,0,0,0);m.scale.setScalar(.003);m.userData.eqFx=true;return m;
  }));
  const burst=tipLight.clone();burst.material=tipLight.material.clone();g.add(burst);
  const a=new THREE.Vector3(),b=new THREE.Vector3(),prev=new THREE.Vector3(),next=new THREE.Vector3(),dir=new THREE.Vector3();
  const along=new THREE.Vector3(0,0,1),aimDir=new THREE.Vector3();
  let aim=0,tracked=0,scanAt=0,hasTarget=false,shotAt=-Infinity,inspectRun=0,thunder=false;
  g._flash=makeMuzzleFlash();g._flash.position.set(0,.145,-.08);g.add(g._flash);
  g._kickZ=.012;
  g._thunderbird={wings,head,jaw,cassette,arcs,burst,eyes};
  g._javelinLaunchPose=()=>{shotAt=performance.now()/1000;};
  g._inspectFrameCenter=new THREE.Vector3(0,.032,-.07);g._inspectFrameOffset=new THREE.Vector3();
  g._calm=()=>{
    aim=tracked=scanAt=inspectRun=0;hasTarget=thunder=false;shotAt=-Infinity;
    head.rotation.x=jaw.rotation.x=cassette.position.z=0;cassette.visible=false;
    wings.forEach(({side,hinge})=>hinge.rotation.set(0,-side*1.10,side*-.08));
    arcs.flat().forEach(m=>{m.visible=false;});burst.visible=tipLight.visible=false;
    eyes.color.setHex(0x355d6a);sensors.color.setHex(0x23444f);
  };
  g._tick=(dt,now,assembling)=>{
    if(assembling)return;
    const t=g._reloadStart&&g._reloadDur?(Date.now()-g._reloadStart)/g._reloadDur:1;
    const inspect=g._inspectMode&&t>=0&&t<1,reload=!g._inspectMode&&t>=0&&t<1;
    const aiming=isADS&&weaponModels[currentWeaponIdx]===g&&!inspect&&!reload;
    if(aiming&&now>=scanAt){
      scanAt=now+.095;camera.getWorldDirection(aimDir);
      hasTarget=!!_nearestAbilityRayHit(camera.position,aimDir,JAVELIN_AIM_RANGE,.70);
    }else if(!aiming){hasTarget=false;scanAt=0;}
    const blend=1-Math.exp(-dt*18);
    aim+=((aiming?1:0)-aim)*blend;tracked+=((hasTarget?1:0)-tracked)*blend;
    const age=now-shotAt,fire=age>=0&&age<.36,kick=fire?1-_eqSm((age-.055)/.28):0;
    const span=inspect?_eqSm((t-.13)/.22)*(1-_eqSm((t-.60)/.09)):aim*(1-kick)*(reload?0:1);
    const clap=inspect?_eqSm((t-.60)/.08)*(1-_eqSm((t-.69)/.14)):0;
    const service=reload?_eqSm(t/.23)*(1-_eqSm((t-.78)/.18)):0;
    wings.forEach(({side,hinge,lights})=>{
      hinge.rotation.set(.20*tracked*span,side*(-1.10+1.04*span-.22*kick+.90*clap),side*(-.08+.24*span+1.92*clap));
      lights.forEach((light,i)=>light.material.color.setHex(clap>.6?0xe9ffff:(Math.sin(now*8-i*1.6)> .35||tracked>.65?0x7df2ff:0x22789b)));
    });
    head.rotation.x=1.30*kick+.64*span*(inspect?1:0)+.34*service;
    jaw.rotation.x=-.40*kick-.20*service;
    cassette.visible=reload&&t>.22&&t<.81;
    cassette.position.z=cassette.visible?.19*(1-_eqSm((t-.27)/.52)):0;
    eyes.color.setHex(tracked>.65||inspect&&span>.7?0xb8fbff:0x396374);
    sensors.color.setHex(span>.5?0x63e5ff:0x244652);
    tipLight.visible=fire&&age<.14;tipLight.material.opacity=1-_eqSm(age/.14);tipLight.scale.setScalar(.11);
    if(inspect&&inspectRun!==g._reloadStart){inspectRun=g._reloadStart;thunder=false;}
    const lightning=inspect&&t>.34&&t<.70;
    if(lightning){
      g.updateWorldMatrix(true,true);
      g.worldToLocal(wings[0].tip.getWorldPosition(a));g.worldToLocal(wings[1].tip.getWorldPosition(b));
      arcMat.opacity=.45+.35*Math.sin(now*71)**2;
      arcs.forEach((chain,j)=>{
        prev.copy(a);
        chain.forEach((m,i)=>{
          const u=(i+1)/chain.length;
          next.copy(a).lerp(b,u);next.y+=Math.sin(u*Math.PI)*(.022+Math.sin(i*11+Math.floor(now*35)+j*4)*.026);
          m.position.copy(prev).lerp(next,.5);dir.copy(next).sub(prev);
          m.scale.set(j?.0028:.006,j?.0028:.006,dir.length()+.002);
          m.quaternion.setFromUnitVectors(along,dir.normalize());prev.copy(next);
        });
      });
      burst.position.copy(a).lerp(b,.5);
    }
    arcs.forEach(chain=>chain.forEach(m=>{m.visible=lightning;}));
    burst.visible=inspect&&t>=.676&&t<.75;
    if(burst.visible){const f=_eqSm((t-.676)/.074);burst.scale.setScalar(.19+.14*f);burst.material.opacity=.94*(1-f);}
    if(inspect&&t>=.676&&!thunder){thunder=true;playEquipSound('thunder');}
  };
  g._calm();g._greebled=g._handDetailed=g._blended=true;g.userData.realismDetailed=true;
  g.position.set(.12,-.10,-.25);return g;
}
// ── 🧸 THE TOY BOX (Gen 3): eleven skins off Andy's list ─────────────────────
function _toyRod(g, mat, a, b, r, seg = 8) {
  const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, D.length(), seg), mat);
  m.position.copy(A).addScaledVector(D, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()); g.add(m); return m;
}
function _toyBall(g, mat, r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 10) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(5, seg - 2)), mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m;
}
function buildDoubleTrouble() {
  const g = new THREE.Group(), steel = _skM(0x3b3f46, 130), brass = _skM(0xd3a33a, 120), wood = _skM(0x7a4524, 45), wood2 = _skM(0x5a3018, 35), black = _skM(0x111214, 20);
  for (const s of [-1, 1]) {
    gpCyl(g, steel, 0.030, 0.030, 0.300, 16, s * 0.031, 0.024, -0.140);
    gpCyl(g, brass, 0.036, 0.036, 0.020, 16, s * 0.031, 0.024, -0.296);                   // flared brass mouths
    gpCyl(g, black, 0.026, 0.026, 0.004, 16, s * 0.031, 0.024, -0.3075);
    gpBox(g, brass, 0.010, 0.028, 0.012, s * 0.030, 0.056, 0.056, -0.5);                   // two fat hammers
    gpBox(g, brass, 0.005, 0.022, 0.006, s * 0.007, -0.040, 0.026 + s * 0.007, 0.3);
  }
  for (const z of [-0.236, -0.110]) gpBox(g, brass, 0.128, 0.020, 0.018, 0, 0.024, z);
  gpBox(g, steel, 0.098, 0.062, 0.076, 0, 0.012, 0.040); gpBox(g, brass, 0.100, 0.014, 0.060, 0, 0.012, 0.040);
  gpBox(g, wood, 0.092, 0.030, 0.140, 0, -0.016, -0.100); gpBox(g, wood2, 0.096, 0.008, 0.120, 0, -0.030, -0.100);
  gpPlate(g, wood, [[0.070, 0.036], [0.210, 0.016], [0.214, -0.082], [0.176, -0.088], [0.072, -0.026]], 0.060, 0);
  gpBox(g, black, 0.064, 0.100, 0.012, 0, -0.032, 0.212, 0.04);
  gpBox(g, brass, 0.008, 0.012, 0.008, 0, 0.058, -0.292);
  _skGrip(g, wood2, 0.004);
  g.userData.iconView = [1, 0.4, 0.3];
  return _skFinish(g, -0.318, 0.024, 0.040);
}
function buildObservatory() {
  const g = new THREE.Group(), white = _skM(0xe8e6de, 90), navy = _skM(0x1e2a52, 80), brass = _skM(0xcf9f3c, 150), dark = _skM(0x1a1c22, 60), wood = _skM(0x8a5c30, 30);
  const glass = new THREE.MeshPhongMaterial({ color: 0x5ab8ff, emissive: 0x1a4a8a, shininess: 220, transparent: true, opacity: 0.85 });
  const star = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
  gpCyl(g, navy, 0.026, 0.026, 0.150, 16, 0, 0.034, 0.020); gpCyl(g, white, 0.033, 0.033, 0.160, 16, 0, 0.034, -0.130); gpCyl(g, navy, 0.042, 0.042, 0.130, 16, 0, 0.034, -0.272);
  for (const [z, r] of [[0.095, 0.029], [-0.052, 0.036], [-0.208, 0.045], [-0.338, 0.046]]) gpCyl(g, brass, r, r, 0.014, 16, 0, 0.034, z);
  gpCyl(g, dark, 0.038, 0.038, 0.004, 16, 0, 0.034, -0.346); gpCyl(g, glass, 0.033, 0.033, 0.004, 16, 0, 0.034, -0.349);   // the objective
  gpCyl(g, brass, 0.015, 0.015, 0.036, 12, 0, 0.034, 0.112); gpCyl(g, dark, 0.012, 0.012, 0.034, 12, 0, 0.058, 0.130, 0); gpCyl(g, brass, 0.016, 0.016, 0.012, 12, 0, 0.078, 0.130, 0);   // the eyepiece, turned up
  gpCyl(g, brass, 0.0105, 0.0105, 0.120, 10, 0, 0.088, -0.090); gpCyl(g, glass, 0.009, 0.009, 0.003, 10, 0, 0.088, -0.151);
  for (const z of [-0.050, -0.125]) gpBox(g, dark, 0.008, 0.022, 0.008, 0, 0.074, z);           // the finder
  for (let i = 0; i < 9; i++) { const a = i * 2.4, z = -0.215 - (i * 0.037) % 0.110; _toyBall(g, star, 0.0032, Math.cos(a) * 0.042, 0.034 + Math.sin(a) * 0.042, z, 1, 1, 1, 5); }   // stars on the tube
  gpBox(g, brass, 0.030, 0.030, 0.044, 0, -0.004, -0.090);                                     // the mount
  _toyRod(g, dark, [0, -0.010, -0.090], [0, -0.076, -0.150], 0.0055); gpCyl(g, dark, 0.022, 0.022, 0.026, 12, 0, -0.072, -0.146, 0.7);   // counterweight
  const knob = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0035, 5, 14), brass); knob.position.set(-0.024, -0.004, -0.090); knob.rotation.y = Math.PI / 2; g.add(knob);
  for (const [x, y] of [[-0.022, -0.020], [0.022, -0.020], [0, 0.012]]) _toyRod(g, wood, [x * 0.5, y * 0.5 + 0.006, 0.050], [x, y, 0.206], 0.0065);   // the folded tripod: the stock
  gpBox(g, brass, 0.060, 0.058, 0.010, 0, -0.008, 0.210);
  _skGrip(g, wood, 0.008);
  g._sightLine = { space: g, rear: new THREE.Vector3(0, 0.100, -0.030), front: new THREE.Vector3(0, 0.100, -0.150) };
  g.userData.iconView = [1, 0.35, 0.3];
  return _skFinish(g, -0.366, 0.034, 0.034);
}
function buildLightsaberKatana() {
  const g = new THREE.Group(), steel = _skM(0xc3cad2, 200), dark = _skM(0x24272d, 90), copper = _skM(0xc07a3a, 120);
  const core = new THREE.MeshBasicMaterial({ color: 0xf2fbff }), glow = new THREE.MeshBasicMaterial({ color: 0x2f9bff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = glow.clone(); halo.opacity = 0.18;
  const P = _mPivot(g, 0, 0.022, -0.020);
  const cyl = (mat, r, len, z, parent = P, r2 = r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, len, 14), mat); m.rotation.x = Math.PI / 2; m.position.z = z; parent.add(m); return m; };
  cyl(dark, 0.0135, 0.130, 0.074); for (let i = 0; i < 6; i++) cyl(steel, 0.0152, 0.007, 0.052 + i * 0.016);                          // the grooved grip
  cyl(steel, 0.0150, 0.032, 0.150); cyl(copper, 0.0160, 0.006, 0.136); cyl(steel, 0.0120, 0.012, 0.170);
  cyl(steel, 0.0165, 0.044, -0.006); cyl(dark, 0.0215, 0.012, -0.032); cyl(copper, 0.0170, 0.005, 0.014);                              // the emitter
  const button = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.008, 0.016), new THREE.MeshBasicMaterial({ color: 0xff3b30 })); button.position.set(0, 0.018, -0.004); P.add(button);
  const B = new THREE.Group(); B.position.set(0, 0, -0.038); P.add(B);                              // the blade runs out of the emitter along -Z
  cyl(core, 0.0062, 0.400, -0.200, B); cyl(glow, 0.0125, 0.404, -0.202, B); cyl(halo, 0.021, 0.408, -0.204, B);
  const t1 = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 10, 8), core); t1.position.z = -0.400; B.add(t1);
  const t2 = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 8), glow); t2.position.z = -0.402; B.add(t2);
  g._blade = B;
  g._tick = (dt, now) => { glow.opacity = 0.42 + 0.08 * Math.sin(now * 0.034) + 0.04 * Math.sin(now * 0.091); };
  g.userData.iconView = [1, 0.7, 0.15];
  g.position.set(0.10, -0.12, -0.20); return g;
}
function buildFridgeShield() {
  const g = new THREE.Group(), white = _skM(0xeef0ee, 110), trim = _skM(0xc4c9cc, 120), gasket = _skM(0x6d7276, 25), chrome = _skM(0xc9d1d8, 210), paper = _skM(0xfbf8ee, 8);
  // a layer of the door, built round the ice window (the crosshair looks through it, like the riot shield's)
  const WL = -0.135, WR = 0.060, WB = 0.038, WT = 0.148;
  const layer = (mat, w, h, d, z) => {
    const L = -0.040 - w / 2, R = -0.040 + w / 2, B = -0.050 - h / 2, T = -0.050 + h / 2;
    const bit = (l, r, b, t) => gpBox(g, mat, r - l, t - b, d, (l + r) / 2, (b + t) / 2, z);
    bit(L, R, WT, T); bit(L, WL, WB, WT); bit(WR, R, WB, WT); return bit(L, R, B, WB);
  };
  g._satchelSurface = layer(white, 0.300, 0.440, 0.030, -0.105);
  layer(gasket, 0.288, 0.428, 0.010, -0.088);                                                        // the seal round the back
  layer(white, 0.268, 0.408, 0.008, -0.081);
  for (const z of [-0.121, -0.076]) { for (const y of [WB, WT]) gpBox(g, chrome, WR - WL + 0.008, 0.007, 0.004, (WL + WR) / 2, y, z); for (const x of [WL, WR]) gpBox(g, chrome, 0.007, WT - WB, 0.004, x, (WB + WT) / 2, z); }
  gpBox(g, new THREE.MeshPhongMaterial({ color: 0xbfe6ff, shininess: 220, transparent: true, opacity: 0.12, depthWrite: false }), WR - WL, WT - WB, 0.003, (WL + WR) / 2, (WB + WT) / 2, -0.105);
  for (const y of [-0.006, -0.096, -0.186]) { gpBox(g, trim, 0.262, 0.012, 0.042, -0.040, y, -0.060); gpBox(g, chrome, 0.262, 0.006, 0.004, -0.040, y + 0.016, -0.040); }   // the door shelves, facing you
  gpCyl(g, _skM(0xf6c71d, 80), 0.016, 0.016, 0.052, 10, -0.130, -0.065, -0.056, 0); gpCyl(g, _skM(0xc9202c, 80), 0.013, 0.013, 0.046, 10, -0.090, -0.068, -0.056, 0); gpBox(g, _skM(0x2a78c8, 60), 0.040, 0.052, 0.028, 0.030, -0.064, -0.056);   // somebody's food
  gpBox(g, trim, 0.304, 0.008, 0.034, -0.040, 0.020, -0.105);                                     // the freezer split
  for (const [y, h] of [[0.092, 0.100], [-0.076, 0.150]]) {                                          // two chrome handles on the front
    gpBox(g, chrome, 0.016, h, 0.012, -0.164, y, -0.142);
    for (const e of [-1, 1]) gpBox(g, chrome, 0.014, 0.012, 0.022, -0.164, y + e * (h / 2 - 0.008), -0.130);
  }
  gpBox(g, paper, 0.092, 0.112, 0.002, -0.020, -0.050, -0.1212, 0, 0, 0.09);                        // a drawing held on by magnets
  gpBox(g, _skM(0x2e9e46, 20), 0.070, 0.016, 0.002, -0.022, -0.092, -0.123, 0, 0, 0.09); gpBox(g, _skM(0xc9202c, 20), 0.030, 0.034, 0.002, -0.030, -0.060, -0.123, 0, 0, 0.09); gpCyl(g, _skM(0xf6c71d, 20), 0.012, 0.012, 0.002, 12, 0.006, -0.022, -0.123);
  [[0x2a78c8, -0.056, 0.004], [0xc9202c, 0.018, 0.010], [0xf6c71d, 0.088, 0.120], [0x2e9e46, 0.040, -0.180], [0x8a4ac8, -0.092, -0.210]].forEach(([c, x, y], i) => gpBox(g, _skM(c, 80), 0.022, i % 2 ? 0.022 : 0.016, 0.008, x, y, -0.1235, 0, 0, i * 0.4));
  for (const y of [0.140, -0.240]) gpBox(g, trim, 0.016, 0.034, 0.024, 0.114, y, -0.105);           // hinges
  gpBox(g, gasket, 0.018, 0.020, 0.050, 0.056, -0.050, -0.060); gpBox(g, gasket, 0.080, 0.018, 0.018, 0.030, -0.092, -0.056);   // the bracket your hand holds
  g.userData.iconView = [0.25, 0.12, -1];
  g.userData.handAt = [0.056, -0.050, -0.048];
  g.position.set(0.10, -0.12, -0.20); return g;
}

// ═══ The guns the Stealth collection starts from (stealth-series.js) ═══

function buildAK20(stockDetail = false) {
  const g = new THREE.Group();
  // 🔫 The first AK-20, black furniture. Its skins are drawn on it.
  const steel   = gpFinish(0x3a424b,.4,.78,'steel');
  const blued   = gpFinish(0x343e48,.29,.88,'steel');
  const bright  = gpFinish(0x8d959d,.18,.93,'steel');
  const polymer = gpFinish(0x292e34,.65,.02,'polymer');
  const grip    = gpFinish(0x20252a,.79,0,'polymer');
  const magMat  = gpFinish(0x32373d,.47,.65,'steel');
  const stripe  = gpPaint(0x79838d, 70, 0xb0bac4);
  const inner   = gpPaint(0x121417, 20, 0x2a2d31);

  const box = (mat, w, h, d, x, y, z, rx, ry, rz) => gpBox(g, mat, w, h, d, x, y, z, rx, ry, rz);
  const cyl = (mat, r1, r2, h, seg, x, y, z, rx, rz) => gpCyl(g, mat, r1, r2, h, seg, x, y, z, rx, rz);
  const sideStripe = (x, y, z, d) => box(stripe, 0.0032, 0.006, d, x, y, z);

  if (stockDetail) gpContouredPart(g,steel,[[-.170,-.031],[-.154,-.045],[.124,-.045],[.150,-.030],
    [.150,.031],[.125,.055],[-.151,.055],[-.170,.037]],.045,0,.009).name = 'receiver';
  else box(steel, 0.048, 0.100, 0.320, 0, 0.005, -0.010);              // receiver
  box(steel, 0.050, 0.025, 0.080, 0, -0.044, -0.056);                 // magwell sleeve: magazine grows out of this, not a thread
  box(inner, 0.044, 0.014, 0.080, 0, 0.053, -0.060);                 // dust cover / ejection port
  cyl(bright,.0035,.0035,.003,20,.028,.014,.026,0,Math.PI/2); // selector pivot

  // Rivals-style flank markings: long top stripe, split middle stripe, long low
  // stripe on both sides. They are sunk into the receiver faces so they read as
  // paint/insets rather than plates hanging off the gun.
  [-1, 1].forEach(sd => {
    const x = sd * 0.0234;
    sideStripe(x, 0.036, -0.010, 0.230);
    sideStripe(x, 0.006, -0.092, 0.074);
    sideStripe(x, 0.006,  0.070, 0.082);
    sideStripe(x, -0.024, -0.004, 0.220);
  });

  // Rear aperture and hooded front sight. The ring gives the starter rifle a
  // clear aiming shape instead of a tiny notch lost on the dark receiver.
  box(steel, 0.032, 0.016, 0.026, 0, 0.070, -0.082);
  const rearRing = gpRing(g, bright, 0.013, 0.0026, [7, 16], 0, 0.083, -0.082); rearRing.castShadow = true; rearRing.userData.stockSight = true;
  g._sightLine = { space: g, rear: new THREE.Vector3(0, .083, -.082), front: new THREE.Vector3(0, .083, -.505) };

  gpPart(g, 'main', () => { box(bright, 0.014, 0.011, 0.030, 0.030, 0.046, -0.030); });
  g._parts.main.userData.chargingHandle=true;

  gpGuard(g, steel, -0.078, 0.020, { r: 0.021, wire: 0.0038, arc: 1.1, tilt: -0.45 });
  box(bright, 0.005, 0.017, 0.006, 0, -0.068, 0.020, 0.22);          // trigger

  // Magazine: still curved, but the top segment is buried inside the magwell so
  // it reads as locked in, not pinched on by a tiny edge.
  const magazine = () => {
  gpContouredPart(g,magMat,[[-.034,-.044],[-.084,-.044],[-.089,-.092],[-.101,-.143],
    [-.121,-.190],[-.074,-.211],[-.056,-.166],[-.042,-.112]],.030);
  for(const side of [-1,1]){
    for(const offset of [0,.014])gpContouredPart(g,blued,[[-.055-offset,-.077],[-.058-offset,-.116],
      [-.072-offset,-.165],[-.076-offset,-.175],[-.079-offset,-.172],[-.063-offset,-.115],[-.059-offset,-.077]],.001,side*.0168,.002);
    box(inner,.0008,.007,.026,side*.017,-.191,-.095,0.38);
  }
  box(blued,.034,.009,.052,0,-.198,-.097,.38); // fitted magazine floorplate
  };
  if (stockDetail) gpPart(g,'magazine',magazine,{x:0,y:-.042,z:-.056});
  else magazine();

  // Pistol grip: ONE piece, the cap flared into the same outline instead of a
  // second box stuck on the bottom at its own angle (which is exactly the
  // "two pieces, floating" look that was flagged -- same fix as the stock).
  // Still reaches the receiver and runs far enough past the firing hand to
  // read as a handle.
  box(grip, 0.040, 0.026, 0.052, 0, -0.046, 0.058, 0.16);            // grip tang under receiver
  gpContouredPart(g,grip, [
    [0.078,-0.038],[0.114,-0.064],[0.124,-0.148],[0.130,-0.172],[0.106,-0.184],
    [0.070,-0.180],[0.056,-0.148],[0.068,-0.088],[0.062,-0.044],
  ], 0.038, 0);

  // Stock: ONE piece, wrist through to the butt, instead of two separate
  // plates (a "bridge" bolted to a "stock") that read as floating apart from
  // each other where they met. Same silhouette, one continuous outline now.
  box(steel, 0.054, 0.070, 0.026, 0, 0.000, 0.144);                 // stock hinge block
  gpTriStock(g, steel, grip, { z0: 0.152, z1: 0.392, apexY: 0.004, topR: 0.040, botR: -0.060 });   // the triangle frame (it was a thin wedge with a hump on it)
  for(const side of [-1,1])for(let i=0;i<3;i++)box(polymer,.001,.003,.028,side*.0205,-.105-i*.018,.092+i*.003,.15);

  // Handguard, one piece covering the gas tube instead of stacked halves.
  box(steel, 0.052, 0.070, 0.026, 0, 0.018, -0.166);                 // rear handguard collar
  gpPlate(g, polymer, [
    [-0.336,0.012],[-0.310,0.052],[-0.186,0.052],[-0.164,0.012],[-0.190,-0.008],[-0.320,-0.006],
  ], 0.050, 0);
  box(steel, 0.052, 0.060, 0.024, 0, 0.018, -0.336);                 // front handguard collar
  if (stockDetail) for (const side of [-1,1]) for(let i=0;i<4;i++) {
    box(grip,.0028,.007,.018,side*.025,.023,-.212-i*.027);
  }
  cyl(blued, 0.0052, 0.0052, 0.180, 14, 0, 0.046, -0.256);           // gas tube

  // Barrel, front sight, slant brake -- the AKM's signature angled cut.
  cyl(steel, 0.016, 0.016, 0.038, 16, 0, 0.018, -0.344);             // barrel trunnion collar
  cyl(blued, 0.0064, 0.0064, 0.330, 20, 0, 0.018, -0.396);
  box(steel, 0.022, 0.040, 0.024, 0, 0.040, -0.505);                 // front sight block
  const frontHood = gpRing(g, steel, 0.013, 0.0024, [7, 14], 0, 0.083, -0.505); frontHood.castShadow = true; frontHood.userData.stockSight = true;
  box(steel, .018, .022, .018, 0, .065, -.505);                    // connected hood pedestal
  box(bright, 0.0035, 0.024, 0.0035, 0, 0.071, -0.505).userData.stockSight = true; // post on rear aperture axis
  const brake = gpOpenMuzzle(g,.0118,.0056,.046,0,.018,-.556,blued,inner,true);
  brake.rotation.x = -0.13;
  // Right-side operating controls and restrained wear at exposed edges.
  box(inner,.001,.016,.055,.0257,.023,-.048);
  box(bright,.0015,.007,.034,.0263,.024,-.044);
  box(blued,.004,.008,.030,.028,.014,.010,0,0,.20);
  for(let i=0;i<3;i++)box(stripe,.0008,.001,.005,.0272,.027-i*.012,.027+i*.003);
  for(const side of [-1,1])for(let i=0;i<3;i++)box(stripe,.0005,.0006,.007,side*.0256,.051,-.13+i*.058);

  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.585); g.add(flash);
  g._flash = flash; g._kickZ = 0.015;
  g._hasDefaultAimer = true;
  g._greebled = true; g._handDetailed = true;
  g.position.set(0.12, -0.1, -0.25);
  return g;
}
function _skGrip(g, mat, dy = 0) {
  gpPlate(g, mat, [
    [0.030,-0.010+dy],[0.060,-0.028+dy],[0.068,-0.130+dy],[0.040,-0.144+dy],[0.012,-0.054+dy],[0.008,-0.014+dy],
  ], 0.034, 0);
  gpBox(g, GUN_MATS.bright(), 0.006, 0.014, 0.006, 0, -0.026 + dy, 0.020, 0.22);
}
function _skFinish(g, fz, fy, kick) { return gpDone(g, { muzzle: [fy, fz], kick }); }

function buildPistol(stockDetail = false) {
  // 🔫 M1911-pattern: slide with cocking serrations, ejection port, beavertail,
  // hammer, thumb safety, checkered grip panels.
  const g = new THREE.Group();
  const steel=gpFinish(0x3a424b,.43,.78,'steel'),blued=gpFinish(0x343e48,.31,.86,'steel');
  const bright=gpFinish(0x8d959d,.17,.93,'steel'),grip=gpFinish(0x20262b,.76,0,'polymer');
  const inner=GUN_MATS.inner();
  const slideShell=()=>{
    if(stockDetail) gpContouredPart(g,blued,[[-.114,.013],[-.102,.006],[.028,.006],[.036,.012],[.035,.031],
      [.028,.037],[-.096,.037],[-.111,.031]],.025,0,.005);
    else gpBox(g, blued, 0.026, 0.030, 0.150, 0, 0.020, -0.040);
    gpBox(g, inner, 0.027, 0.006, 0.120, 0, 0.036, -0.044);
    for (let i = 0; i < 6; i++) gpBox(g, inner, stockDetail?.028:.027, 0.020, 0.0035, 0, 0.020, 0.014 - i * 0.007);
    gpBox(g, inner, 0.005, 0.014, 0.044, 0.013, 0.026, -0.056);
  };
  if(stockDetail)gpPart(g,'slide',slideShell);else slideShell();
  gpBox(g, steel, 0.024, 0.026, 0.100, 0, -0.004, -0.020);             // frame
  gpOpenMuzzle(g,.0062,.0042,.020,0,.020,-.116,bright,inner);
  gpCyl(g, bright, 0.0038, 0.0038, 0.030, 10, 0, 0.004, -0.110);       // recoil spring plug
  // Curved backstrap and palm swell, with inset matte panels and flush screws.
  gpContouredPart(g,steel,[[.030,-.014],[.047,-.025],[.051,-.048],[.057,-.076],[.056,-.103],
    [.047,-.112],[.030,-.112],[.020,-.086],[.014,-.052],[.012,-.018]],.026,0,.008);
  [-0.014, 0.014].forEach(x => {
    gpContouredPart(g,grip,[[.030,-.033],[.044,-.038],[.048,-.064],[.047,-.094],
      [.034,-.098],[.025,-.072],[.022,-.048]],.004,x,.005);
    for(let i=0;i<5;i++)gpBox(g,inner,.0008,.001,.015,Math.sign(x)*.0173,-.048-i*.008,.034+i*.001,.15);
    for(const [y,z] of [[-.043,.034],[-.088,.039]])gpCyl(g,blued,.0022,.0022,.0014,20,Math.sign(x)*.017,y,z,0,Math.PI/2);
  });
  gpPart(g,'magazine',()=>{
    gpBox(g,blued,.018,.065,.020,0,-.078,.035,-.20);
    gpBox(g,blued,.024,.007,.026,0,-.112,.042,-.20);
  },{x:0,y:-.045,z:.028});
  // Fire control + rear furniture.
  gpMesh(g, new THREE.TorusGeometry(0.016, 0.003, 6, 12, Math.PI * 1.05), steel, 0, -0.026, 0.000, 0, Math.PI/2, -0.35);
  gpBox(g, bright, 0.004, 0.013, 0.004, 0, -0.020, 0.000, 0.2);        // trigger
  gpBox(g, steel, 0.022, 0.014, 0.018, 0, 0.030, 0.038, -0.25);        // beavertail
  gpBox(g, bright, 0.006, 0.014, 0.008, 0, 0.042, 0.044, -0.4);        // hammer
  gpBox(g, bright, 0.005, 0.006, 0.020, 0.013, 0.012, 0.026);          // thumb safety
  gpBox(g, bright, 0.004, 0.008, 0.010, 0.013, 0.014, -0.012);         // slide stop
  gpCyl(g,blued,.0025,.0025,.002,20,-.014,-.020,.020,0,Math.PI/2); // magazine release
  gpBox(g,inner,.0006,.001,.022,-.017,-.095,.038,.30); // floorplate seam
  const sights=()=>{
    gpBox(g,inner,.0008,.003,.040,.015,.024,-.055);
    gpBox(g,bright,.0012,.005,.026,.0156,.026,-.054); // visible chamber hood
    for(const side of [-1,1])for(let i=0;i<3;i++)gpBox(g,bright,.0004,.0005,.006,side*.0144,.032,-.089+i*.018);
    if(stockDetail)gpBox(g,blued,.020,.008,.010,0,.043,.026);
    for (const x of [-.007,.007]) gpBox(g, inner, .004, .008, .006, x, stockDetail?.050:.049, .026);
    gpBox(g, bright, .004, .014, .004, 0, .046, -.104);
  };
  if(stockDetail)gpPart(g,'slide',sights);else sights();
  g._sightLine = { space:g._parts?.slide||g, rear:new THREE.Vector3(0,.053,.026), front:new THREE.Vector3(0,.053,-.104) };
  const flash = makeMuzzleFlash(); flash.position.set(0, 0.020, -0.135); g.add(flash);
  g._flash = flash; g._kickZ = 0.018; g._greebled = true; g._handDetailed = true;
  g._anchorOverride={mag:{x:0,y:-.078,z:.035},breech:{x:.014,y:.026,z:-.054}};
  g.position.set(0.1, -0.1, -0.22); return g;
}

const _mistTexture = gpOnce(() => gpSpot(64, 0, 32, [[0, 'rgba(230,248,255,0.75)'], [0.5, 'rgba(190,232,255,0.3)'], [1, 'rgba(180,225,255,0)']]));   // a soft puff of cold vapour

const _glintTexture = gpOnce(() => gpPicture(64, 64, x => {                                 // a four-point star of light
  gpSpotOn(x, 64, 32, 32, 0, 32, [[0, 'rgba(255,250,220,1)'], [0.18, 'rgba(255,225,130,0.7)'], [1, 'rgba(255,200,60,0)']]);
  x.fillStyle = 'rgba(255,248,210,0.9)'; x.beginPath(); x.moveTo(32, 2); x.lineTo(35, 29); x.lineTo(62, 32); x.lineTo(35, 35); x.lineTo(32, 62); x.lineTo(29, 35); x.lineTo(2, 32); x.lineTo(29, 29); x.closePath(); x.fill();
}));

let _impossibleSkinBuilders;
function hungryGardenFocus(model, out) {
  if (!match?.active || match.over || inLobby || model !== weaponModels[currentWeaponIdx] || window.PVP_BATTLE_SIM?.active) return;
  const point = new THREE.Vector3(), view = point.clone(), here = camera.position;
  let nearest = 16 * 16;
  for (const [id, target] of Object.entries(remoteMeshes)) {
    if (!target.visible || players[id]?.dead || friendlyFireBlocked(id, myId)) continue;
    point.copy(target.position); point.y += 1.05;
    const dist = point.distanceToSquared(here);
    if (dist >= nearest) continue;
    view.copy(point).project(camera);
    if (view.z < -1 || view.z > 1 || Math.abs(view.x) > .96 || Math.abs(view.y) > .96 ||
        !hasLineOfSight(here.x, here.z, point.x, point.z, here.y, point.y)) continue;
    nearest = dist; out.set(view.x,view.y,0);
  }
}
function hungryGardenAmmo(model) {
  const idx=weaponModels.indexOf(model), pool=weaponAmmo[idx];
  if (!pool) return null;
  const capacity=WEAPONS[idx].mag;
  return { rounds:pool.ammo, capacity, incoming:Math.min(capacity,pool.ammo+pool.reserve) };
}
function buildImpossibleSkin(name) {
  _impossibleSkinBuilders ||= window.PVP_IMPOSSIBLE_SKINS(THREE, {
    box: (g, m, w, h, d, x = 0, y = 0, z = 0, ...rot) => gpBox(g, m, w, h, d, x, y, z, ...rot),
    cyl: gpCyl, open: gpOpenMuzzle, plate: gpPlate, part: gpPart, flash: makeMuzzleFlash, ads: () => isADS,
    optic: gpOptic, ammo: model => weaponAmmo[weaponModels.indexOf(model)]?.ammo,
    environment: () => /desert|canyon|atoll/.test(activeMapName) ? 0 : /forest|overgrowth|biosphere|vietnam/.test(activeMapName) ? 2 : 1,
    gardenFocus: hungryGardenFocus, gardenAmmo: hungryGardenAmmo,
  });
  return _impossibleSkinBuilders[name]();
}

// Photo-built skins from December, put back in 2027.
function buildFAMAS() {
  const {g,box,oct,rod,finish}=lpKit();
  const K=.00037,Z=px=>-.302+(1655-px)*K,Y=py=>.008+(320-py)*K;
  const shell=gpFinish(0x343b3c,.47,.15,'polymer'),edge=gpFinish(0x4a5354,.39,.38,'steel');
  const steel=gpFinish(0x3d4548,.30,.76,'steel'),rubber=gpFinish(0x252b2c,.60,.02,'polymer');
  const recess=gpFinish(0x151c1e,.53,.12,'shadow');
  for(const m of [shell,edge,steel,rubber,recess])m.flatShading=true;
  const profile=(mat,width,points,x=0,holes=[])=>{
    const shape=new THREE.Shape();
    points.forEach(([px,py],i)=>i?shape.lineTo(Z(px),Y(py)):shape.moveTo(Z(px),Y(py)));shape.closePath();
    for(const points of holes){
      const hole=new THREE.Path();
      points.forEach(([px,py],i)=>i?hole.lineTo(Z(px),Y(py)):hole.moveTo(Z(px),Y(py)));hole.closePath();shape.holes.push(hole);
    }
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:false,curveSegments:1});
    geo.rotateY(-Math.PI/2);geo.translate(x+width/2,0,0);
    const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=true;g.add(mesh);return mesh;
  };
  const block=(mat,width,x0,y0,x1,y1,x=0)=>box(mat,width,Math.abs(y1-y0)*K,Math.abs(x1-x0)*K,x,Y((y0+y1)/2),Z((x0+x1)/2));
  const disc=(mat,r,px,py,x,thick=.0012)=>oct(mat,r,r,thick,x,Y(py),Z(px),0,Math.PI/2);
  // Broad rear stock, low action and scalloped handguard, without a box filling the grip's thumb space.
  profile(shell,.043,[[50,148],[72,117],[242,126],[276,167],[573,180],[617,210],[616,274],[572,312],[537,323],[525,394],[480,391],[390,335],[367,334],[268,348],[165,378],[77,386],[48,365]],0,
    [[[353,217],[372,199],[558,204],[551,240],[356,236]]]).name='famas-rear-stock';
  profile(shell,.041,[[568,261],[673,246],[1356,282],[1350,335],[1338,365],[1315,374],[1284,372],[1250,345],[1228,343],[1214,365],[1188,365],[1165,337],[1145,337],[1129,360],[1100,358],[1077,329],[1057,329],[1039,354],[1014,352],[992,326],[968,327],[948,348],[808,334],[734,306],[640,300],[585,319]]).name='famas-handguard';
  profile(rubber,.047,[[50,147],[73,124],[88,127],[78,173],[77,338],[92,373],[77,385],[49,364],[42,326],[44,197]]).name='famas-buttpad';
  // The large carry-handle window is open through the model, not a painted recess.
  profile(shell,.032,[[615,245],[623,101],[633,73],[652,57],[677,53],[1325,116],[1351,128],[1366,150],[1362,285],[1327,289],[1283,266],[691,252]],0,
    [[[714,157],[726,145],[745,143],[1260,181],[1274,190],[1277,229],[703,209],[707,176]]]).name='famas-open-carry-handle';
  block(steel,.019,695,218,1282,242);
  gpPart(g,'main',()=>{
    profile(steel,.009,[[975,217],[977,186],[985,166],[1004,151],[1013,154],[999,175],[997,204],[1034,211],[1040,224]]).name='famas-charging-lever';
  },{x:0,y:Y(221),z:Z(1008)}).userData.chargingHandle=true;
  // Separate rear magazine; the ribs and floorplate leave with it on reload.
  block(steel,.032,385,329,518,365);
  gpPart(g,'magazine',()=>{
    profile(steel,.026,[[392,343],[513,370],[492,566],[365,588]]).name='famas-magazine';
    for(const s of [-1,1])for(let i=0;i<4;i++){
      const px=404+i*25;
      profile(recess,.001,[[px,363+i*4],[px+5,364+i*4],[px-15,563-i*4],[px-21,564-i*4]],s*.014);
    }
    profile(edge,.030,[[366,578],[493,558],[496,569],[364,591]]);
  },{x:0,y:Y(353),z:Z(453)});
  profile(rubber,.032,[[735,310],[785,326],[805,344],[797,402],[779,420],[776,445],[755,459],[752,487],[735,500],[738,526],[723,540],[728,555],[711,563],[650,539],[637,524],[639,498],[657,453],[686,399],[714,350]]).name='famas-grip';
  profile(steel,.008,[[810,343],[821,345],[815,388],[823,408],[902,430],[925,426],[941,408],[944,358],[954,358],[954,411],[937,436],[909,442],[820,418],[805,401],[804,373]],0,
    [[[823,356],[816,390],[829,400],[904,421],[924,416],[933,401],[934,359]]]).name='famas-open-trigger-guard';
  profile(steel,.005,[[857,347],[868,350],[860,372],[858,388],[866,405],[859,406],[848,389],[848,372]]);
  const anchor=new THREE.Mesh(new THREE.TorusGeometry(.019,.003,4,10),new THREE.MeshBasicMaterial({visible:false}));
  anchor.rotation.y=Math.PI/2;anchor.position.set(0,Y(385),Z(868));g.add(anchor);
  // Ejection well, selector, shell seams and the folded bipod on both sides.
  block(recess,.027,359,211,550,238);
  block(edge,.029,404,221,545,234);
  for(const s of [-1,1]){
    profile(edge,.001,[[98,319],[175,305],[322,320],[380,331],[365,337],[174,317],[100,332]],s*.023);
    profile(recess,.001,[[295,175],[571,184],[572,191],[296,183]],s*.0225);
    profile(edge,.001,[[651,279],[713,271],[1340,305],[1338,311],[713,279],[650,287]],s*.022);
    profile(recess,.001,[[82,185],[90,183],[88,329],[80,339]],s*.025);
    for(const [px,py,r] of [[175,139,.0024],[237,160,.0022],[544,294,.006],[660,191,.0055],[1094,326,.0048]]){
      disc(recess,r*1.35,px,py,s*.0235);disc(edge,r,px,py,s*.0245);
      block(recess,.0008,px-3,py-1,px+3,py+1,s*.0255);
    }
    profile(rubber,.002,[[219,354],[273,344],[282,358],[278,374],[226,382]],s*.024);
    profile(steel,.006,[[706,225],[1237,244],[1242,255],[705,237]],s*.024).name='famas-folded-bipod';
    disc(steel,.009,1278,253,s*.027,.005);disc(recess,.0035,1278,253,s*.031);
    for(let i=0;i<3;i++)block(edge,.001,680+i*12,456-i*23,696+i*12,460-i*23,s*.0175);
  }
  // Exposed ringed barrel and a genuinely hollow low-poly flash hider.
  rod(steel,.0080,Z(1610),Z(1345),.008);
  rod(edge,.0120,Z(1410),Z(1352),.008);
  for(let i=0;i<11;i++)rod(edge,.0088,Z(1435+i*13),Z(1439+i*13),.008);
  const muzzle=new THREE.Mesh(new THREE.CylinderGeometry(.0125,.0125,.037,8,1,true,Math.PI/8),steel);
  muzzle.rotation.x=Math.PI/2;muzzle.position.set(0,.008,-.2835);muzzle.name='famas-hollow-muzzle';g.add(muzzle);
  const bore=new THREE.Mesh(new THREE.CylinderGeometry(.005,.005,.038,8,1,true),recess.clone());
  bore.material.side=THREE.BackSide;bore.rotation.x=Math.PI/2;bore.position.copy(muzzle.position);g.add(bore);
  const rim=new THREE.Mesh(new THREE.RingGeometry(.005,.0125,8),edge);rim.position.set(0,.008,-.302);g.add(rim);
  for(const s of [-1,1])block(recess,.0007,1595,309,1641,315,s*.0121);
  // Low irons above the sloping handle keep the ADS line free of the carry rail.
  const sightY=.116,rearZ=Z(671),frontZ=Z(1283);
  box(steel,.022,.005,.013,0,sightY-.010,rearZ);
  for(const s of [-1,1])box(steel,.004,.012,.010,s*.008,sightY-.002,rearZ);
  box(steel,.008,.033,.010,0,sightY-.022,frontZ);
  box(edge,.0035,.012,.004,0,sightY-.007,frontZ);
  g._sightLine={space:g,rear:new THREE.Vector3(0,sightY,rearZ),front:new THREE.Vector3(0,sightY,frontZ)};
  g.userData.hands={rear:[.004,Y(445),Z(738)],front:[-.004,Y(367),Z(1135)]};
  g._anchorOverride={mag:{x:0,y:Y(360),z:Z(450)},breech:{x:-.022,y:Y(220),z:Z(448)}};
  return finish(.008,-.302,.012);
}
// A separate photo-reference RPD skin; the grey default above stays unchanged.
function buildRPDClassic() {
  const {g,M,plate,box,oct,rod,finish}=lpKit();
  const steel=gpFinish(0x3a4141,.43,.67,'steel'), edge=gpFinish(0x555c5a,.39,.69,'steel');
  const black=gpFinish(0x222a2b,.61,.04,'polymer'), dark=gpFinish(0x192122,.58,.12,'shadow');
  const wood=pbrMat({color:0x98653e,surface:gunSurf().wood,roughness:.49,metalness:.02,bumpScale:.00012,flatShading:true,userData:{weaponMaterial:'wood'}});
  const handWood=wood.clone();handWood.color.setHex(0x825335);
  const recess=gpFinish(0x523725,.60,.02,'wood');
  for(const m of [steel,edge,black,dark,recess])m.flatShading=true;
  const Z=px=>-.420+(1645-px)*.00044,Y=py=>.012+(100-py)*.00044;
  const profile=(mat,width,points,x=0)=>plate(mat,width,points.map(([px,py])=>[Z(px),Y(py)]),x);
  const block=(mat,width,x0,y0,x1,y1,x=0)=>box(mat,width,Math.abs(y1-y0)*.00044,Math.abs(x1-x0)*.00044,x,Y((y0+y1)/2),Z((x0+x1)/2));
  const disc=(mat,r,px,py,x,thick=.0011)=>oct(mat,r,r,thick,x,Y(py),Z(px),0,Math.PI/2);
  const screw=(px,py,x)=>{disc(dark,.0028,px,py,x);disc(edge,.0014,px,py,x+Math.sign(x)*.0011);};
  // Curved wooden butt, narrow metal wrist and a ribbed dark-brown pistol grip.
  profile(wood,.034,[[52,114],[301,104],[318,107],[304,171],[244,199],[221,228],[189,274],[179,292],[141,298],[50,303],[31,285],[40,226]]).name='rpd-classic-stock';
  profile(steel,.031,[[304,107],[348,94],[391,63],[406,111],[385,155],[314,176]]);
  profile(black,.037,[[36,116],[52,114],[48,280],[51,301],[33,298],[27,280]]);
  profile(handWood,.029,[[403,151],[453,156],[421,289],[405,307],[365,298],[350,285]]).name='rpd-classic-grip';
  for(const s of [-1,1]){
    profile(recess,.0008,[[60,143],[221,128],[257,132],[246,138],[65,150]],s*.0181);
    profile(recess,.0008,[[59,261],[168,250],[178,246],[169,258],[62,272]],s*.0181);
    profile(recess,.0010,[[399,176],[432,177],[410,279],[398,290],[370,282]],s*.0156);
    for(let i=0;i<9;i++)block(handWood,.0011,382-i*2,191+i*10,424-i*2,194+i*10,s*.0165);
    screw(74,174,s*.0187);screw(389,265,s*.0173);
  }
  profile(steel,.009,[[453,156],[462,157],[463,185],[478,197],[512,197],[526,185],[529,156],[537,157],[535,190],[515,205],[472,205],[452,190]]);
  profile(dark,.005,[[484,157],[491,157],[492,183],[500,191],[496,194],[485,185]]);
  const guard=new THREE.Mesh(new THREE.TorusGeometry(.017,.003,4,10),new THREE.MeshBasicMaterial({visible:false}));
  guard.rotation.y=Math.PI/2;guard.position.set(0,Y(179),Z(483));g.add(guard);
  // Stamped receiver, feed cover, cocking slot and small side hardware; no modern optic or accessory rail.
  profile(steel,.036,[[393,61],[632,60],[648,48],[772,54],[797,68],[789,129],[668,142],[610,155],[393,149]]).name='rpd-classic-receiver';
  profile(edge,.027,[[405,54],[637,53],[652,39],[761,42],[787,58],[773,67],[410,65]]);
  profile(black,.031,[[395,148],[620,150],[651,139],[770,136],[761,167],[604,175],[400,162]]);
  for(const s of [-1,1]){
    block(dark,.0009,417,98,609,110,s*.0196);
    block(edge,.0010,425,103,599,108,s*.0204);
    profile(edge,.0010,[[408,131],[604,133],[632,122],[771,120],[764,130],[632,135],[609,145],[408,144]],s*.0196);
    for(const [px,py] of [[413,77],[601,86],[663,61],[758,76],[698,131]])screw(px,py,s*.0195);
  }
  block(dark,.0014,680,77,733,104,.0205);
  block(edge,.0016,685,94,724,101,.0215);
  gpPart(g,'main',()=>{
    oct(steel,.0036,.0036,.017,-.026,Y(105),Z(593),0,Math.PI/2);
    oct(edge,.006,.006,.007,-.037,Y(105),Z(593),0,Math.PI/2);
  }).userData.chargingHandle=true;
  // The hourglass handguard keeps its raised end corners and shallow oval recesses.
  profile(handWood,.042,[[807,56],[826,49],[855,63],[883,73],[914,75],[942,66],[965,51],[981,58],[988,82],[981,144],[970,173],[948,182],[928,170],[886,160],[848,163],[824,181],[807,185],[792,166],[796,118],[799,75]]).name='rpd-classic-handguard';
  for(const s of [-1,1]){
    profile(recess,.0008,[[839,103],[854,99],[950,102],[964,110],[957,125],[845,129],[831,120]],s*.0230);
    profile(wood,.0010,[[844,107],[855,104],[949,106],[957,112],[952,120],[848,123],[838,118]],s*.0238);
    for(const [px,py] of [[817,68],[971,68],[810,168],[958,163]])screw(px,py,s*.0236);
  }
  // Long plain barrel, lower gas tube and two folded bipod legs with bent feet.
  rod(steel,.0074,Z(1640),Z(982),.012).name='rpd-classic-barrel';
  rod(edge,.0088,Z(1643),Z(1610),.012);rod(dark,.0046,-.4196,Z(1642),.012);
  rod(steel,.0065,Z(1284),Z(985),-.010);
  for(const px of [1001,1137,1240,1567]){
    box(steel,.021,.027,.010,0,.001,Z(px));
    rod(edge,.0080,Z(px+8),Z(px-8),.012);
  }
  disc(edge,.0051,1256,143,-.013);
  for(const s of [-1,1]){
    box(steel,.0052,.0064,.268,s*.014,-.026,-.266).name='rpd-classic-folded-leg';
    profile(steel,.010,[[996,149],[1006,149],[1009,187],[998,193],[989,179]],s*.014);
    disc(edge,.0035,1587,140,s*.014);
  }
  // The reference drum's circular faces point fore/aft; its entire case stays in one cosmetic assembly.
  const drumY=Y(314),drumZ=Z(706),radius=.057;
  const can=(mat,r,length,z)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,length,16,1,false,Math.PI/16),mat);
    mesh.rotation.x=Math.PI/2;mesh.position.set(0,drumY,z);mesh.castShadow=true;g.add(mesh);return mesh;
  };
  gpPart(g,'magazine',()=>{
    can(steel,radius,.033,drumZ).name='rpd-classic-drum';
    for(const s of [-1,1]){
      can(edge,radius+.0011,.0032,drumZ+s*.0168);
      can(black,.049,.0015,drumZ+s*.0191);
      can(steel,.0435,.0020,drumZ+s*.0204);
      can(edge,.0255,.0018,drumZ+s*.0218);
      can(steel,.0230,.0020,drumZ+s*.0230);
    }
    box(black,.036,.021,.039,0,drumY+radius-.002,drumZ);
    box(edge,.010,.004,.012,0,drumY-radius-.002,drumZ);
    box(edge,.023,.003,.010,0,drumY+radius+.011,drumZ);
  },{x:0,y:drumY+radius,z:drumZ});
  // The original RPD never reloads in combat; the skin retains that mechanic and its standard inspect.
  block(steel,.014,627,22,685,40);
  for(const s of [-1,1])box(edge,.003,.013,.011,s*.006,.0445,Z(652));
  block(steel,.016,1590,32,1622,105);
  const hood=new THREE.Mesh(new THREE.TorusGeometry(.0085,.0018,4,8),steel);
  hood.position.set(0,.051,Z(1607));g.add(hood);
  box(edge,.0018,.010,.004,0,.0455,Z(1607));
  g._sightLine={space:g,rear:new THREE.Vector3(0,.051,Z(652)),front:new THREE.Vector3(0,.051,Z(1607))};
  g.userData.hands={rear:[.004,-.052,.107],front:[-.004,-.033,-.086]};
  g._anchorOverride={mag:{x:0,y:drumY,z:drumZ},breech:{x:-.037,y:Y(105),z:Z(593)}};
  return finish(.012,-.420,.012);
}
// V2 follows the graphite Vector reference in image space; eight-sided tubes and single-step bevels keep it low-poly.
function buildVectorV2() {
  const {g,M,box,oct,rod,finish} = lpKit();
  const K = .00037, Z = px => -.266 + (px - 100) * K, Y = py => .010 + (430 - py) * K;
  const shell = gpFinish(0x67717b,.38,.38,'steel'), edge = gpFinish(0x424b54,.42,.30,'steel');
  const rubber = gpFinish(0x262b30,.68,.02,'polymer'), recess = gpFinish(0x141b21,.60,.12,'shadow');
  const pin = lpSteel(0x9da4ab,.30,.72), red = gpFinish(0xbd5759,.55,.03,'polymer');
  for (const mat of [shell,edge,rubber,recess,pin,red]) mat.flatShading = true;
  const profile = (mat,width,points,x=0,holes=[]) => {
    const outline = new THREE.Shape();
    points.forEach(([px,py],i) => i ? outline.lineTo(Z(px),Y(py)) : outline.moveTo(Z(px),Y(py)));
    outline.closePath();
    for (const points of holes) {
      const path = new THREE.Path();
      points.forEach(([px,py],i) => i ? path.lineTo(Z(px),Y(py)) : path.moveTo(Z(px),Y(py)));
      path.closePath();outline.holes.push(path);
    }
    const bevel = Math.min(.0008,width*.18);
    const geo = new THREE.ExtrudeGeometry(outline,{depth:width,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:1});
    geo.rotateY(-Math.PI/2);geo.translate(x+width/2,0,0);
    const mesh = new THREE.Mesh(geo,mat);mesh.castShadow=true;g.add(mesh);return mesh;
  };
  const block = (mat,width,x0,y0,x1,y1,x=0) => box(mat,width,Math.abs(y1-y0)*K,Math.abs(x1-x0)*K,x,Y((y0+y1)/2),Z((x0+x1)/2));
  const seam = (mat,x,points,thickness=.0008) => {
    for (let i=1;i<points.length;i++) {
      const [p0,q0]=points[i-1], [p1,q1]=points[i],dy=Y(q1)-Y(q0),dz=Z(p1)-Z(p0);
      box(mat,.0008,thickness,Math.hypot(dy,dz),x,Y((q0+q1)/2),Z((p0+p1)/2),-Math.atan2(dy,dz));
    }
  };
  const disc = (mat,r,x,px,py,thick=.0012) => oct(mat,r,r,thick,x,Y(py),Z(px),0,Math.PI/2);
  profile(shell,.036,[[208,261],[1041,280],[1072,296],[1072,365],[884,370],[851,383],[819,431],[709,407],[680,390],[209,378],[184,364],[188,289]]).name='vector-v2-receiver';
  profile(shell,.038,[[206,361],[678,389],[734,413],[768,463],[817,620],[872,716],[937,744],[916,783],[554,804],[518,718],[481,563],[454,512],[193,493],[185,461],[185,381]]).name='vector-v2-lower';
  profile(edge,.040,[[192,277],[220,269],[228,349],[216,475],[191,477],[181,461],[185,310]]);
  for (const s of [-1,1]) {
    const face=s*.0205;
    seam(recess,face,[[227,358],[670,383],[717,399],[755,432],[784,516],[815,625],[855,714],[897,761]]);
    seam(edge,face,[[544,795],[662,790],[793,782],[905,776]]);
    profile(recess,.0008,[[605,516],[625,514],[643,530],[682,699],[677,718],[658,724],[644,712],[600,543]],face);
    profile(edge,.0010,[[610,525],[624,524],[634,536],[672,698],[669,710],[660,713],[652,703],[609,543]],s*.0216);
    profile(recess,.0010,[[803,617],[822,609],[836,620],[857,710],[847,731],[832,730],[822,715]],face);
    profile(rubber,.0012,[[811,625],[821,620],[828,630],[846,706],[841,718],[833,715]],s*.0216);
    profile(edge,.001,[[699,511],[778,508],[790,525],[749,608],[729,606]],face);
    seam(pin,s*.0217,[[720,532],[738,578],[763,531]],.0012);
    // The ribbed front edge and small accessory rail are separate from the access-panel silhouette.
    for (let i=0;i<13;i++) {
      const y=514+i*20,x=474+(y-514)*.28;
      block(edge,.0017,x,y,x+37,y+6,s*.0208);
    }
    block(recess,.002,502,414,681,475,face);
    for (let i=0;i<5;i++) block(edge,.003,504,418+i*11,681,423+i*11,s*.023);
    block(rubber,.006,559,421,600,467,s*.026);
    block(pin,.002,600,431,650,448,s*.0255);
    for (const [px,py,r] of [[447,323,.0065],[544,295,.0047],[640,338,.0051],[713,300,.0055],[805,335,.0066],[318,442,.0074],[449,445,.0068],[498,465,.0044],[677,562,.0055],[716,726,.0050],[766,768,.0055],[909,754,.0068]]) {
      disc(recess,r*1.22,s*.021,px,py);
      disc(pin,r*.79,s*.022,px,py);
      disc(recess,r*.47,s*.023,px,py);
    }
    profile(edge,.002,[[704,291],[721,283],[741,307],[774,317],[772,327],[718,319]],s*.0235);
    profile(edge,.002,[[970,313],[983,307],[1004,326],[1028,333],[1027,343],[978,338]],s*.022);
    for (const [px,py] of [[738,298],[746,348],[759,349],[675,377],[689,378],[703,379]]) block(red,.001,px,py,px+5,py+5,s*.0225);
    block(edge,.001,287,315,352,324,face);
  }
  gpPart(g,'main',() => {
    profile(edge,.008,[[339,359],[473,359],[483,374],[598,374],[611,388],[485,394],[470,384],[340,384]],-.023);
    block(rubber,.013,350,356,376,384,-.028);
  }).userData.chargingHandle=true;
  // A long removable box magazine, with recessed witness slot and a separate floorplate.
  gpPart(g,'magazine',() => {
    profile(rubber,.026,[[550,783],[656,781],[803,1169],[791,1190],[697,1210],[675,1202]]);
    for (const s of [-1,1]) {
      profile(edge,.0009,[[572,821],[646,813],[774,1157],[702,1176]],s*.014);
      profile(recess,.0010,[[583,850],[599,846],[665,1029],[662,1054],[649,1055],[638,1039]],s*.015);
      for (let i=0;i<9;i++) block(rubber,.001,570+i*5,845+i*15,594+i*5,849+i*15,s*.0155);
      profile(recess,.001,[[732,1138],[765,1129],[772,1142],[738,1152]],s*.0155);
    }
    profile(edge,.030,[[677,1187],[795,1160],[805,1188],[698,1218],[681,1211]]);
  },{x:0,y:Y(795),z:Z(605)});
  // Separate grip and lower brace preserve the large open space behind the Super V housing.
  profile(rubber,.029,[[907,379],[1008,377],[1026,430],[1083,674],[1051,706],[1008,712],[978,664],[946,538],[924,436]]).name='vector-v2-pistol-grip';
  profile(edge,.032,[[873,716],[903,739],[1008,677],[1058,679],[1068,702],[937,779],[910,785],[898,762]]);
  profile(edge,.010,[[833,383],[847,382],[840,456],[853,475],[889,469],[926,446],[936,458],[895,488],[845,493],[823,477]]);
  profile(recess,.006,[[880,385],[893,385],[880,438],[869,453],[861,450]]);
  const guard = new THREE.Mesh(new THREE.TorusGeometry(.018,.003,4,8),new THREE.MeshBasicMaterial({visible:false}));
  guard.rotation.y=Math.PI/2;guard.position.set(0,Y(433),Z(882));g.add(guard);
  for (const s of [-1,1]) {
    profile(edge,.0010,[[996,479],[1024,471],[1070,654],[1049,675],[1026,660]],s*.0155);
    for (let i=0;i<11;i++) block(recess,.001,960+i*5,496+i*14,984+i*5,501+i*14,s*.0166);
    seam(pin,s*.0164,[[1010,491],[1045,638]],.0005);
  }
  block(edge,.035,235,490,462,510);
  block(rubber,.036,265,504,380,532);
  profile(rubber,.027,[[281,529],[360,529],[363,724],[347,742],[275,741],[265,722]]).name='vector-v2-vertical-foregrip';
  block(edge,.032,273,727,355,745);
  for (const s of [-1,1]) {
    block(edge,.001,287,613,343,708,s*.0145);
    for (let i=0;i<8;i++) block(rubber,.001,292,619+i*11,338,622+i*11,s*.0155);
    disc(pin,.004,s*.019,359,520);
  }
  // Stock arm and butt frame have genuine openings, with low-poly internal bracing.
  profile(edge,.023,[[1072,285],[1288,303],[1332,322],[1348,417],[1310,424],[1243,383],[1112,375],[1070,366]],0,
    [[[1181,326],[1217,330],[1230,363],[1196,361]],[[1243,334],[1308,344],[1322,390],[1308,391],[1298,354],[1248,348]]]).name='vector-v2-stock-arm';
  block(rubber,.025,1071,316,1111,350);
  profile(rubber,.026,[[1302,417],[1334,414],[1359,449],[1354,674],[1380,705],[1364,731],[1325,706],[1305,675],[1290,456]]);
  profile(edge,.025,[[1325,420],[1458,437],[1464,476],[1342,477]]);
  profile(edge,.025,[[1340,650],[1453,672],[1457,718],[1361,701]]);
  profile(edge,.017,[[1454,420],[1487,441],[1494,470],[1488,693],[1456,748],[1429,745],[1448,687],[1457,469]]).name='vector-v2-stock-pad';
  profile(rubber,.015,[[1458,431],[1475,447],[1476,687],[1449,733],[1441,731],[1462,684]]);
  profile(edge,.012,[[1345,475],[1450,485],[1448,666],[1353,649]],0,[[[1364,494],[1432,501],[1431,643],[1371,631]]]);
  const hub=[1400,568];
  for (const corner of [[1365,496],[1433,501],[1431,641],[1372,632],[1369,565],[1432,570]]) seam(edge,0,[hub,corner],.0018);
  disc(edge,.005,0,...hub,.015);
  for (const s of [-1,1]) for (const [px,py] of [[1314,448],[1342,672]]) {
    disc(recess,.010,s*.015,px,py);disc(edge,.007,s*.017,px,py);disc(recess,.003,s*.018,px,py);
  }
  // Short threaded muzzle; the emission origin and recoil remain the stock Vector's.
  rod(M.dark,.0095,Z(104),Z(238),Y(430));
  rod(pin,.0120,Z(100),Z(140),Y(430));rod(recess,.0062,Z(98),Z(102),Y(430));
  for (let i=0;i<5;i++) rod(edge,.0124,Z(103+i*7),Z(105+i*7),Y(430));
  block(recess,.025,213,241,1050,258);
  for (let i=0;i<24;i++) block(edge,.031,222+i*34,235,240+i*34,244);
  for (const px of [249,939]) {
    profile(edge,.028,[[px-39,233],[px-29,208],[px+48,208],[px+61,221],[px+43,237]]);
    disc(pin,.004,-.017,px+35,223);
  }
  profile(edge,.029,[[609,180],[742,184],[753,254],[610,251]],0,
    [[[620,195],[653,196],[653,225],[622,225]],[[684,197],[732,199],[734,228],[686,226]]]);
  disc(pin,.006,-.017,732,240);
  const optic=new THREE.Group();optic.name='vector-v2-tube-optic';optic.userData.weaponOptic=true;
  optic.position.set(0,Y(116),Z(674));g.add(optic);
  const tubeMat=edge, radius=.0235, length=.068;
  for (const [r,h,z,mat] of [[radius,length,0,tubeMat],[radius*1.13,.006,-length/2,pin],[radius*1.07,.006,length/2,edge]]) {
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,8,1,true,Math.PI/8),mat);
    mesh.rotation.x=Math.PI/2;mesh.position.z=z;optic.add(mesh);
  }
  for (const z of [-length/2-.003,length/2+.003]) {
    const ring=new THREE.Mesh(new THREE.RingGeometry(radius*.83,radius*1.13,8,1,Math.PI/8),edge);
    ring.material=ring.material.clone();ring.material.side=THREE.DoubleSide;ring.position.z=z;optic.add(ring);
  }
  const lens=new THREE.Mesh(new THREE.CircleGeometry(radius*.81,8,Math.PI/8),new THREE.MeshBasicMaterial({color:0x94c6b6,transparent:true,opacity:.10,depthWrite:false,side:THREE.DoubleSide}));
  lens.position.z=-length/2+.002;optic.add(lens);
  const dot=new THREE.Mesh(new THREE.CircleGeometry(.00065,8),new THREE.MeshBasicMaterial({color:0xf0453d,side:THREE.DoubleSide}));
  dot.position.z=-length/2+.003;optic.add(dot);
  gpCyl(optic,edge,.008,.008,.008,8,0,.025,0,0);
  gpCyl(optic,rubber,.009,.009,.003,8,0,.030,0,0);
  gpCyl(optic,rubber,.006,.006,.007,8,-.025,0,.010,0,Math.PI/2);
  g._sightLine={space:optic,rear:new THREE.Vector3(0,0,length/2+.004),front:new THREE.Vector3(0,0,-length/2-.004)};
  g.userData.hands={rear:[.004,Y(570),Z(1005)],front:[-.004,Y(629),Z(314)]};
  g._anchorOverride={mag:{x:0,y:Y(983),z:Z(660)},breech:{x:-.028,y:Y(374),z:Z(370)}};
  // Batch static detail by material within each assembly, retaining the removable magazine and charging handle.
  for (const parent of [g,g._parts.main,g._parts.magazine,optic]) {
    const buckets=new Map();
    for (const mesh of parent.children) {
      if (!mesh.isMesh || mesh.name || mesh.material.isMeshBasicMaterial || mesh.material.transparent) continue;
      if (!buckets.has(mesh.material)) buckets.set(mesh.material,[]);
      buckets.get(mesh.material).push(mesh);
    }
    for (const [mat,meshes] of buckets) {
      if (meshes.length<2) continue;
      const parts=meshes.map(mesh => {
        mesh.updateMatrix();
        const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();
        return geo.applyMatrix4(mesh.matrix);
      });
      const merged=new THREE.BufferGeometry();
      for (const attr of ['position','normal','uv']) {
        const count=parts.reduce((n,p)=>n+p.attributes[attr].array.length,0),data=new Float32Array(count);
        let offset=0;
        for (const p of parts) {data.set(p.attributes[attr].array,offset);offset+=p.attributes[attr].array.length;}
        merged.setAttribute(attr,new THREE.BufferAttribute(data,parts[0].attributes[attr].itemSize));
      }
      const batch=new THREE.Mesh(merged,mat);batch.castShadow=true;parent.add(batch);
      for (const mesh of meshes) {parent.remove(mesh);mesh.geometry.dispose();}
      parts.forEach(p=>p.dispose());
    }
  }
  return finish(.010,-.266,.008);
}
// P90 default: faceted charcoal polymer, twin grip cutouts, an amber top magazine and forward-mounted compact optic.
function buildP90Tuna() {
  const {g,box,oct,rod,finish}=lpKit();
  const K=.00038,Z=px=>-.284+(px-40)*K,Y=py=>.006+(355-py)*K;
  const shell=gpFinish(0x333b3c,.46,.12,'polymer'),trim=gpFinish(0x262d30,.55,.06,'polymer');
  const steel=gpFinish(0x3e484d,.32,.74,'steel'),edge=gpFinish(0x697476,.30,.74,'steel');
  const rubber=gpFinish(0x202728,.65,.02,'polymer'),recess=gpFinish(0x151d1e,.56,.10,'shadow');
  const label=gpFinish(0xb7ad47,.60,.02,'polymer');
  for(const m of [shell,trim,steel,edge,rubber,recess,label])m.flatShading=true;
  const profile=(mat,width,points,x=0,holes=[],bevel=.0006)=>{
    const shape=new THREE.Shape();
    points.forEach(([px,py],i)=>i?shape.lineTo(Z(px),Y(py)):shape.moveTo(Z(px),Y(py)));shape.closePath();
    for(const points of holes){const path=new THREE.Path();points.forEach(([px,py],i)=>i?path.lineTo(Z(px),Y(py)):path.moveTo(Z(px),Y(py)));path.closePath();shape.holes.push(path);}
    const b=Math.min(bevel,width*.20);
    const geo=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:1,curveSegments:1});
    geo.rotateY(-Math.PI/2);geo.translate(x+width/2,0,0);
    const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=true;g.add(mesh);return mesh;
  };
  const block=(mat,width,x0,y0,x1,y1,x=0)=>box(mat,width,Math.abs(y1-y0)*K,Math.abs(x1-x0)*K,x,Y((y0+y1)/2),Z((x0+x1)/2));
  const disc=(mat,r,px,py,x,thick=.0011)=>oct(mat,r,r,thick,x,Y(py),Z(px),0,Math.PI/2);
  const triggerHole=[[605,466],[629,453],[668,450],[696,458],[711,479],[712,502],[693,518],[653,526],[620,519],[600,504],[591,484]];
  const thumbHole=[[892,459],[938,449],[1016,451],[1033,470],[1040,500],[1036,533],[1021,557],[987,572],[949,573],[918,558],[893,534],[878,504],[875,479]];
  profile(shell,.052,[[239,331],[255,308],[281,291],[321,282],[385,279],[905,280],[936,244],[1002,222],[1025,227],[1049,259],[1068,283],[1548,284],[1595,289],[1623,307],[1639,333],[1636,402],[1617,515],[1598,642],[1580,674],[1553,683],[1280,654],[1228,644],[1212,611],[1111,630],[1041,668],[973,680],[916,679],[873,663],[841,641],[811,619],[791,607],[778,573],[769,564],[704,565],[653,561],[608,567],[552,558],[475,551],[425,542],[351,525],[284,514],[269,498],[262,472],[251,444],[245,403],[235,385]],0,[triggerHole,thumbHole],.0025).name='tuna-bullpup-shell';
  profile(rubber,.059,[[1551,286],[1598,289],[1624,308],[1640,332],[1635,405],[1618,516],[1598,646],[1580,678],[1557,682],[1567,638],[1582,516],[1597,402],[1597,333],[1586,309],[1550,304]],0,[],.0014).name='tuna-buttpad';
  for(const s of [-1,1]){
    profile(trim,.0012,[[1217,447],[1568,455],[1566,521],[1552,646],[1529,662],[1246,636],[1233,608]],s*.0284);
    profile(trim,.0010,[[276,397],[547,405],[813,428],[1167,442],[1185,451],[1054,445],[790,444],[550,421],[277,418]],s*.0286);
    block(recess,.0010,288,377,1526,383,s*.0285);
    profile(recess,.001,[[1431,468],[1549,461],[1551,470],[1435,477]],s*.030);
    profile(recess,.001,[[1436,482],[1547,477],[1547,486],[1437,491]],s*.030);
    block(edge,.0020,945,397,969,439,s*.030);
    for(const [px,py,r]of [[622,418,.0023],[818,472,.0024],[938,628,.0025],[1258,627,.0023],[1538,648,.0023],[1040,418,.0022],[414,266,.0021]]){
      disc(recess,r*1.35,px,py,s*.0295);disc(steel,r,px,py,s*.0305);
    }
    disc(edge,.0033,901,459,s*.0306);
  }
  // The raised receiver bridge has a long open window beneath the optic rail.
  profile(steel,.038,[[301,219],[324,201],[431,205],[702,208],[727,192],[756,192],[783,214],[912,220],[939,217],[957,239],[923,281],[302,281]],0,
    [[[335,227],[532,227],[541,234],[534,244],[332,244]],[[583,230],[830,230],[844,240],[845,258],[832,272],[583,272],[569,260],[569,243]]]).name='tuna-open-bridge';
  block(trim,.040,320,207,939,218);
  for(let i=0;i<16;i++)block(steel,.042,326+i*38,201,344+i*38,208);
  profile(steel,.028,[[326,201],[325,184],[342,148],[369,145],[390,164],[389,203]]);
  // Cocking slot and side handle; the whole tab assembly follows the native charging animation.
  for(const s of [-1,1])block(recess,.0012,391,305,828,337,s*.0288);
  gpPart(g,'main',()=>{
    for(const s of [-1,1]){
      block(steel,.002,495,318,811,329,s*.0304);
      profile(trim,.006,[[365,303],[399,294],[419,297],[422,304],[490,301],[512,311],[514,331],[492,344],[419,337],[397,345],[367,343],[353,330],[353,314]],s*.033);
    }
  },{x:0,y:Y(320),z:Z(478)}).userData.chargingHandle=true;
  // Rear magazine feeds from below: it is a cosmetic assembly, not the default P90's top magazine.
  gpPart(g,'magazine',()=>{
    profile(trim,.029,[[1075,609],[1212,604],[1203,665],[1186,722],[1167,785],[1024,754],[1047,682]]).name='tuna-rear-magazine';
    for(const s of [-1,1])for(let i=0;i<2;i++){
      const px=1090+i*54;
      profile(recess,.001,[[px,634],[px+9,632],[px-13,715],[px-31,752],[px-40,750],[px-22,710]],s*.0158);
    }
    profile(steel,.033,[[1025,746],[1172,775],[1171,790],[1019,759]]);
  },{x:0,y:Y(619),z:Z(1140)});
  // Front accessory rail and folded foregrip add the lower silhouette from the photo.
  block(steel,.041,265,442,430,493);
  for(let i=0;i<7;i++)block(trim,.045,269+i*23,442,281+i*23,495);
  profile(trim,.030,[[303,544],[375,545],[493,568],[523,590],[531,610],[522,626],[495,628],[356,609],[311,607],[292,593],[288,571]],0,[],.0015).name='tuna-folded-foregrip';
  for(const s of [-1,1]){
    disc(steel,.009,321,581,s*.0166,.002);disc(edge,.005,321,581,s*.018);
    profile(recess,.001,[[354,566],[468,582],[482,592],[365,579]],s*.0167);
    profile(recess,.001,[[351,584],[481,604],[479,612],[353,592]],s*.0167);
  }
  profile(trim,.012,[[616,518],[736,515],[741,533],[703,550],[619,545]],0);
  block(steel,.014,648,523,710,536);
  disc(steel,.008,854,596,-.030,.005);
  // A hollow red-dot tube, carried by two pierced mounts. The sight stays optically clear.
  for(const px of [579,685])profile(steel,.030,[[px-27,180],[px+30,180],[px+29,216],[px-29,216]],0,
    [[[px-15,189],[px+17,189],[px+17,207],[px-15,207]]]);
  const optic=new THREE.Group();optic.name='tuna-tube-optic';optic.userData.weaponOptic=true;
  const opticY=Y(129),frontZ=Z(444),rearZ=Z(763),length=rearZ-frontZ;
  optic.position.set(0,opticY,(frontZ+rearZ)/2);g.add(optic);
  for(const [r,h,z,mat]of [[.0225,length,0,trim],[.025,.010,-length/2,steel],[.024,.011,length/2,steel],[.0235,.010,-length/2+.019,steel]]){
    const tube=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,10,1,true),mat);tube.rotation.x=Math.PI/2;tube.position.z=z;optic.add(tube);
  }
  const inner=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,length+.010,10,1,true),recess.clone());inner.material.side=THREE.BackSide;inner.rotation.x=Math.PI/2;optic.add(inner);
  for(const z of [-length/2-.005,length/2+.005]){
    const rim=new THREE.Mesh(new THREE.RingGeometry(.018,.025,10),steel.clone());rim.material.side=THREE.DoubleSide;rim.position.z=z;optic.add(rim);
  }
  const lens=new THREE.Mesh(new THREE.CircleGeometry(.0178,10),new THREE.MeshBasicMaterial({color:0x9bbcae,transparent:true,opacity:.075,depthWrite:false,side:THREE.DoubleSide}));
  lens.position.z=-length/2+.003;optic.add(lens);
  const dot=new THREE.Mesh(new THREE.CircleGeometry(.00060,8),new THREE.MeshBasicMaterial({color:0xe84a37,side:THREE.DoubleSide}));dot.position.z=-length/2+.004;optic.add(dot);
  // Side-mounted control box and yellow warning label do not intrude into the optic's bore.
  profile(trim,.012,[[550,57],[565,45],[674,45],[693,58],[691,144],[552,145]],-.026);
  block(label,.0009,560,61,605,78,-.033);
  block(recess,.001,564,67,599,69,-.0337);
  disc(steel,.006,615,72,-.034,.004);
  block(steel,.022,570,143,687,166,-.021);
  // Aligned rear magnifier: both tubes are hollow so the bulky housing never becomes a blind plug in ADS.
  block(steel,.028,846,170,901,209);
  disc(edge,.0043,873,195,-.016,.002);
  for(const [px,r,h,mat]of [[973.5,.019,(1107-840)*K,trim],[858,.021,.006,steel],[933,.021,.006,steel],[1045,.0205,.006,steel],[1094,.021,.006,steel]]){
    const tube=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,10,1,true),mat);tube.rotation.x=Math.PI/2;tube.position.set(0,opticY,Z(px));g.add(tube);
  }
  const magnifierInner=new THREE.Mesh(new THREE.CylinderGeometry(.0155,.0155,(1107-840)*K+.007,10,1,true),recess.clone());
  magnifierInner.material.side=THREE.BackSide;magnifierInner.rotation.x=Math.PI/2;magnifierInner.position.set(0,opticY,Z(973.5));g.add(magnifierInner);
  for(const px of [838,1108]){const rim=new THREE.Mesh(new THREE.RingGeometry(.0155,.021,10),steel.clone());rim.material.side=THREE.DoubleSide;rim.position.set(0,opticY,Z(px));g.add(rim);}
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    box(trim,.0035,.0035,.038,Math.cos(a)*.020,opticY+Math.sin(a)*.020,Z(985),0,0,a);
  }
  // Short exposed muzzle, open flash-hider slots and metal clamp rings.
  rod(steel,.0070,Z(76),Z(236),.006);
  for(const px of [101,116,145,204])rod(edge,.0092,Z(px-5),Z(px+5),.006);
  for(const [px0,px1]of [[40,51],[77,88]]){
    const h=(px1-px0)*K,z=Z((px0+px1)/2);
    const tube=new THREE.Mesh(new THREE.CylinderGeometry(.010,.010,h,8,1,true),steel);tube.rotation.x=Math.PI/2;tube.position.set(0,.006,z);g.add(tube);
    for(const px of [px0,px1]){const rim=new THREE.Mesh(new THREE.RingGeometry(.0045,.010,8),edge.clone());rim.material.side=THREE.DoubleSide;rim.position.set(0,.006,Z(px));g.add(rim);}
  }
  for(let i=0;i<4;i++){const a=i*Math.PI/2;box(steel,.003,.003,(78-50)*K,Math.cos(a)*.008,.006+Math.sin(a)*.008,Z(64),0,0,a);}
  g._sightLine={space:g,rear:new THREE.Vector3(0,opticY,Z(1112)),front:new THREE.Vector3(0,opticY,frontZ-.006)};
  g.userData.hands={rear:[.004,Y(585),Z(849)],front:[-.004,Y(532),Z(443)]};
  g._anchorOverride={mag:{x:0,y:Y(626),z:Z(1138)},breech:{x:-.032,y:Y(320),z:Z(478)}};
  return finish(.006,-.284,.006);
}
