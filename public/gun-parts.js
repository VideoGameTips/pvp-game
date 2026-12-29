// 🔩 THE PARTS THAT GUNS ARE MADE OF
//
// Every gun in the game is drawn by a function: buildSomething() returns a THREE.Group. This file has the pieces those functions share, so that a gun
// only says what is different about it. It loads before game.js; nothing here runs until a gun is built.
//
// Where things are: x is right, y is up, and the muzzle points to -z (so z grows toward the shoulder). Metres; the numbers are small.
// Every piece goes into the group you give first, takes a material second, and comes back, so you can still turn it or name it:
//
//   function buildExample() {
//     const { g, steel, inner, grip, bright } = gunKit();                 // the group, and only the materials you name
//     const shell = gpPaint(0x33414e, 104, 0xa8bccc), glow = gpGlow(0x46e8c8);
//     gpBox(g, shell, 0.040, 0.052, 0.180,  0, 0.014, 0.040);             // width, height, length, then where its middle is
//     gpCyl(g, steel, 0.011, 0.011, 0.250, 12,  0, 0.010, -0.200);        // two radii, length, sides; lies along the barrel by itself
//     gpGrip(g, grip, 0.048, -0.024);                                     // the pistol grip, by its top front corner
//     gpTrigger(g, shell, bright, -0.036, 0.038);                         // guard and trigger. The hand is placed by the guard: every gun needs one
//     return gpDone(g, { muzzle: [0.010, -0.340], kick: 0.012 });         // the flash (g._flash: a gun without one cannot fire), and where it is held
//   }
//
//   outlines (gpPlate, gpContouredPart) are lists of [z, y], pushed out across the width of the gun
//   gpPart(g, 'magazine', () => { … }, pivot)   what is drawn inside moves as one piece when the gun reloads
//   lpKit() and lpBits()                        the bench of the low-poly guns (flat faces, eight-sided tubes)
//   photoKit()                                  the same, with places read off a side-on photo in pixels
//   gunClock()                                  for a gun that moves by itself: how far a reload or a look is, whether it just fired, how far it is aimed

// ── What they are painted with ──────────────────────────────────────────────
// The palette real gun metal actually lives in. Nothing here goes below 0.16 luminance: darker than that has no shading range and renders as a silhouette.
const GUN_COLORS = {                    // colour, shininess, colour of the shine
  steel:   [0x3a3f47, 105, 0xb2bcc7],
  blued:   [0x454b53, 140, 0xd2dbe4],
  bright:  [0x8d959d, 150, 0xdfe6ee],
  polymer: [0x2b2f35,  40, 0x5e646c],
  grip:    [0x272b30,  30, 0x4a5057],
  wood:    [0x6b4a2c,  46, 0x8a7256],
  inner:   [0x1c1f23,  20, 0x33373c],   // bores, gaps and slots
  hot:     [0xe8561a,  90, 0xffb080],   // the Akimbo's orange trim
};
// Detail passes build parts with these after the model has already been added to the camera, so they are turned into metal when they are made.
const GUN_MATS = Object.fromEntries(Object.entries(GUN_COLORS).map(([name, look]) => [name, () => _metalizeMat(gpPaint(...look))]));

function gpPaint(color, shininess = 90, specular = 0xffffff, more) { return new THREE.MeshPhongMaterial({ color, shininess, specular, ...more }); }
// Something that shines by itself, whatever the light is. With an opacity it is see-through.
function gpGlow(color, opacity, more) {
  const m = new THREE.MeshBasicMaterial({ color, ...more });
  if (opacity !== undefined) { m.transparent = true; m.opacity = opacity; }
  return m;
}
// Light rather than paint: it adds to what is behind it, and hides nothing.
function gpLight(color, opacity = 1, more) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, ...more });
}

// The group, and the materials a gun asks for by name: const { g, steel, poly } = gunKit(). One material a name, made when it is first asked for.
function gunKit(g = new THREE.Group()) {
  const kit = { g };
  for (const name of Object.keys(GUN_COLORS)) {
    let made = null;
    const get = () => made ||= GUN_MATS[name]();
    Object.defineProperty(kit, name, { get });
    if (name === 'polymer') Object.defineProperty(kit, 'poly', { get });
  }
  return kit;
}

// ── Boxes, tubes, rings ─────────────────────────────────────────────────────
function gpBox(g, mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; g.add(m); return m;
}
function gpCyl(g, mat, r1, r2, h, seg, x, y, z, rx = Math.PI / 2, rz = 0) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat);
  m.position.set(x, y, z); m.rotation.set(rx, 0, rz);
  m.castShadow = true; g.add(m); return m;
}
// Any shape at all, where you want it.
function gpMesh(g, geometry, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geometry, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  g.add(m); return m;
}
function gpBall(g, mat, r, x, y, z, sides = 8, rows = 6) { return gpMesh(g, new THREE.SphereGeometry(r, sides, rows), mat, x, y, z); }
// A ring facing along the barrel; `round` is [sides of the wire, sides of the ring], or with a third number how much of the circle there is.
function gpRing(g, mat, r, wire, round, x, y, z, rx = 0, ry = 0, rz = 0) { return gpMesh(g, new THREE.TorusGeometry(r, wire, ...round), mat, x, y, z, rx, ry, rz); }
// An eight-sided tube with a flat face on top and on each side.
function gpOct(g, mat, r1, r2, h, x, y, z, rx = Math.PI / 2, rz = 0) {
  const m = gpMesh(g, new THREE.CylinderGeometry(r1, r2, h, 8, 1, false, Math.PI / 8), mat, x, y, z, rx, 0, rz);
  m.castShadow = true; return m;
}

// A length of square stock along the barrel with its corners cut off, solid or hollow: outline and hole are [half width, bottom, top, how much is cut], `z` is its front end.
function gpTube8(g, mat, outline, hole, z, length) {
  const round = (path, [w, y0, y1, cut]) => {
    [[-w + cut, y1], [w - cut, y1], [w, y1 - cut], [w, y0 + cut], [w - cut, y0], [-w + cut, y0], [-w, y0 + cut], [-w, y1 - cut]].forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath(); return path;
  };
  const shape = round(new THREE.Shape(), outline);
  if (hole) shape.holes.push(round(new THREE.Path(), hole));
  const m = gpMesh(g, new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false }), mat, 0, 0, z);
  m.castShadow = true; return m;
}

// ── Outlines pushed out across the width of the gun ─────────────────────────
// The edges are chamfered, which is what stops a plate from looking like a paper cut-out.
function gpPlate(g, mat, pts, width, x = 0) {
  const shape = new THREE.Shape();
  pts.forEach((pt, i) => (i ? shape.lineTo(pt[0], pt[1]) : shape.moveTo(pt[0], pt[1])));
  shape.closePath();
  const bevel = Math.min(0.0016, width * 0.2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 3, curveSegments: 6,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(x + width / 2, 0, 0);
  smoothManufacturedBevels(geo);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  g.add(mesh); return mesh;
}
// The same with its corners rounded.
function gpContouredPart(g,mat,pts,width,x=0,radius=.007) {
  const shape=new THREE.Shape();
  pts.forEach((p,i)=>{
    const prev=pts[(i+pts.length-1)%pts.length],next=pts[(i+1)%pts.length];
    const a=Math.min(.3,radius/Math.hypot(prev[0]-p[0],prev[1]-p[1]));
    const b=Math.min(.3,radius/Math.hypot(next[0]-p[0],next[1]-p[1]));
    const start=[p[0]+(prev[0]-p[0])*a,p[1]+(prev[1]-p[1])*a];
    if(i===0)shape.moveTo(...start);else shape.lineTo(...start);
    shape.quadraticCurveTo(p[0],p[1],p[0]+(next[0]-p[0])*b,p[1]+(next[1]-p[1])*b);
  });
  shape.closePath();
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,
    bevelSize:Math.min(.0016,width*.15),bevelThickness:Math.min(.0016,width*.15),bevelSegments:3,curveSegments:8});
  geometry.rotateY(-Math.PI/2);geometry.translate(x+width/2,0,0);smoothManufacturedBevels(geometry);
  const mesh=new THREE.Mesh(geometry,mat);mesh.castShadow=true;mesh.userData.contouredFurniture=true;g.add(mesh);return mesh;
}
// Extruded bevels have a corner for every face. This blends their shading at shallow seams, without rounding over sharp profile corners or cut-outs.
// It runs for every plate of every gun, on the spot when you draw it, so it is written to be quick: numbers in a table, no text keys.
function smoothManufacturedBevels(geometry) {
  const normals = geometry.attributes.normal, pos = geometry.attributes.position.array, source = normals.array.slice(), count = pos.length / 3;
  const at = new Int32Array(pos.length), facing = new Int32Array(pos.length);           // rounded, to tell what is the same
  for (let i = 0; i < pos.length; i++) { at[i] = Math.round(pos[i] * 1e7); facing[i] = Math.round(source[i] * 1e5); }
  const same = (a, i, j) => a[i * 3] === a[j * 3] && a[i * 3 + 1] === a[j * 3 + 1] && a[i * 3 + 2] === a[j * 3 + 2];
  // The corners that meet in one place are a chain: first[] by place, then next[], in the order they come.
  let size = 16; while (size < count * 2) size *= 2;
  const first = new Int32Array(size).fill(-1), last = new Int32Array(size), next = new Int32Array(count).fill(-1);
  for (let i = 0; i < count; i++) {
    let slot = (Math.imul(at[i * 3], 73856093) ^ Math.imul(at[i * 3 + 1], 19349663) ^ Math.imul(at[i * 3 + 2], 83492791)) & (size - 1);
    while (first[slot] >= 0 && !same(at, first[slot], i)) slot = (slot + 1) & (size - 1);
    if (first[slot] < 0) first[slot] = i; else next[last[slot]] = i;
    last[slot] = i;
  }
  const seen = [];
  for (const start of first) for (let i = start; i >= 0; i = next[i]) {
    const x = source[i * 3], y = source[i * 3 + 1], z = source[i * 3 + 2]; let nx = 0, ny = 0, nz = 0;
    seen.length = 0;
    for (let j = start; j >= 0; j = next[j]) {
      const a = source[j * 3], b = source[j * 3 + 1], c = source[j * 3 + 2];
      if (x * a + y * b + z * c < .55 || seen.some(k => same(facing, k, j))) continue;
      seen.push(j); nx += a; ny += b; nz += c;
    }
    const length = Math.hypot(nx, ny, nz) || 1; normals.setXYZ(i, nx / length, ny / length, nz / length);
  }
  normals.needsUpdate = true;
  return geometry;
}

// ── The pieces most guns have ───────────────────────────────────────────────
// A pistol grip, raked back: `z`, `y` is where its top front corner is.
function gpGrip(g, mat, z, y, width = 0.034) {
  return gpPlate(g, mat, [[z + 0.022, y], [z + 0.050, y - 0.014], [z + 0.054, y - 0.086], [z + 0.024, y - 0.100], [z + 0.002, y - 0.040], [z, y - 0.006]], width);
}
// The trigger guard. attachViewHands() looks for this ring and puts the hand behind it.
function gpGuard(g, mat, y, z, { r = 0.020, wire = 0.0036, round = [6, 12], arc = 1.05, tilt = -0.4 } = {}) {
  return gpRing(g, mat, r, wire, [...round, Math.PI * arc], 0, y, z, 0, Math.PI / 2, tilt);
}
// The guard with the trigger in it. `w`, `h`: the trigger; `up`: how far above the guard's middle it hangs.
function gpTrigger(g, guardMat, mat, y, z, { w = 0.005, h = 0.016, up = 0.010, ...guard } = {}) {
  gpGuard(g, guardMat, y, z, guard);
  return gpBox(g, mat, w, h, w, 0, y + up, z, 0.2);
}
// A gun whose guard is no ring gets one nobody sees, for the hand.
function gpHandRing(g, y, z, r = 0.019) { return gpRing(g, new THREE.MeshBasicMaterial({ visible: false }), r, 0.0034, [4, 10], 0, y, z, 0, Math.PI / 2); }
function gpOpenMuzzle(g,outer,inner,length,x,y,z,metal,dark,slotted=false) {
  const group=new THREE.Group();group.position.set(x,y,z);group.userData.openMuzzle=true;
  const section=(start,end,angle=0,arc=Math.PI*2)=>{
    const profile=[[inner,start],[outer,start],[outer,end],[inner,end],[inner,start]].map(p=>new THREE.Vector2(...p));
    const geo=new THREE.LatheGeometry(profile,slotted&&arc<Math.PI*2?8:40,angle,arc);
    const mesh=new THREE.Mesh(geo,metal);mesh.rotation.x=Math.PI/2;mesh.userData.noSmooth=true;group.add(mesh);
  };
  if(slotted){
    section(-length/2,-length/2+.007);section(length/2-.007,length/2);
    for(let i=0;i<6;i++)section(-length/2+.007,length/2-.007,i*Math.PI/3,Math.PI/3*.64);
  }else section(-length/2,length/2);
  // The dark end sits behind a real bore, never as a painted disc on the muzzle face.
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(inner,40),dark);
  shadow.rotation.y=Math.PI;shadow.position.z=-length/2+Math.min(inner*2.2,length*.75);shadow.userData.noSmooth=true;group.add(shadow);
  g.add(group);return group;
}
// A square red-dot sight standing on a deck at height `deckY`. It is what you aim through.
function gpReflexSight(g, x, y, z, deckY, holographic = false) {
  const optic=new THREE.Group();optic.position.set(x,y,z);
  optic.userData.weaponOptic=true;optic.userData.squareReflex=true;
  const frame=new THREE.MeshStandardMaterial({color:holographic?0x76d5db:0x263039,metalness:.75,roughness:.3,
    transparent:holographic,opacity:holographic?.7:1});
  const edge=.023,thick=.003;
  for(const sign of [-1,1]) {
    gpBox(optic,frame,thick,edge*2+thick,.012,sign*edge,0,0);
    gpBox(optic,frame,edge*2-thick,thick,.012,0,sign*edge,0);
  }
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(.042,.042),new THREE.MeshBasicMaterial({color:0xa6e8ea,transparent:true,opacity:.035,depthWrite:false,side:THREE.DoubleSide}));optic.add(glass);
  const dot=new THREE.Mesh(new THREE.CircleGeometry(.0008,20),new THREE.MeshBasicMaterial({color:0xff3434,side:THREE.DoubleSide}));dot.position.z=.007;optic.add(dot);
  if(!holographic) {
    const height=Math.max(.004,y-edge-deckY);
    gpBox(optic,frame,.029,height,.026,0,-edge-height/2,0);
    gpBox(optic,frame,.037,.004,.031,0,deckY-y,0);
    gpCyl(optic,frame,.004,.004,.005,16,.028,-.014,0,0,Math.PI/2);
  } else optic.userData.eqFx=true;
  g.add(optic);g._sightLine={space:optic,rear:new THREE.Vector3(0,0,.006),front:new THREE.Vector3(0,0,-.006)};
  g._hasDefaultAimer=true;return optic;
}
// A telescopic sight, on two rings.
function gpOptic(g, x, y, z, length, radius, deckY, clearBore = false) {
  y = Math.min(y, deckY + radius * 1.55 + .002);
  const optic = new THREE.Group();optic.position.set(x,y,z);optic.userData.weaponOptic=true;
  g._sightLine = { space: optic, rear: new THREE.Vector3(0, 0, length * .5), front: new THREE.Vector3(0, 0, -length * .52) };
  const shell=new THREE.MeshPhongMaterial({color:0x222931,shininess:95,specular:0x9bacbb});
  const rubber=new THREE.MeshPhongMaterial({color:0x15191e,shininess:24});
  const steel=new THREE.MeshPhongMaterial({color:0x687987,shininess:145,specular:0xc6dfeb});
  const glass=new THREE.MeshStandardMaterial({color:0x5299ac,metalness:.3,roughness:.12,
    transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide});
  const ring=(r,t,z,mat=shell)=>{
    const m=new THREE.Mesh(new THREE.TorusGeometry(r,t,10,40),mat);
    m.position.z=z;optic.add(m);return m;
  };
  const tube=(r1,r2,h,z,mat=shell)=>{
    const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,40,1,true),mat);
    m.rotation.x=Math.PI/2;m.position.z=z;optic.add(m);return m;
  };
  tube(radius,radius,length*.64,0);
  tube(radius*1.5,radius,length*.2,-length*.42);
  tube(radius*1.25,radius*1.25,length*.2,length*.4,rubber);
  for(const [r,z] of [[radius*1.5,-length*.52],[radius*1.25,length*.5]]){
    ring(r,radius*.1,z);ring(r*.88,radius*.08,z+Math.sign(z)*.0008,rubber);
    const lens=new THREE.Mesh(new THREE.CircleGeometry(r*.83,40),glass);
    lens.position.z=z-Math.sign(z)*radius*.22;lens.userData.noSmooth=true;optic.add(lens);
    const reflection=new THREE.Mesh(new THREE.RingGeometry(r*.65,r*.76,32,1,.25,.8),
      new THREE.MeshBasicMaterial({color:0xc4f5ff,transparent:true,opacity:.25,depthWrite:false,side:THREE.DoubleSide}));
    reflection.position.z=lens.position.z+Math.sign(z)*.0002;optic.add(reflection);
  }
  for(const zz of [-length*.22,length*.2]){
    ring(radius*1.035,radius*.15,zz);
    const h=y-deckY;
    const inset=clearBore?radius*.91:0;
    gpBox(optic,shell,radius*1.9,h-inset,.014,0,-(h+inset)/2,zz);
    gpBox(optic,steel,radius*2.2,.004,.021,0,-h+.001,zz);
    for(const side of [-1,1])gpCyl(optic,steel,.0023,.0023,.003,12,side*radius*1.08,-h+.006,zz,0,Math.PI/2);
  }
  for(const zz of [length*.34,length*.39,length*.44])ring(radius*1.26,.0008,zz,steel);
  gpCyl(optic,shell,radius*.53,radius*.53,radius*.7,24,0,radius*1.18,0,0);
  gpCyl(optic,rubber,radius*.64,radius*.64,.005,32,0,radius*1.57,0,0);
  gpCyl(optic,rubber,radius*.57,radius*.57,.009,32,radius*1.27,0,0,0,Math.PI/2);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    gpBox(optic,steel,.0009,.003,.0017,Math.cos(a)*radius*.6,radius*1.6,Math.sin(a)*radius*.6,0,-a);
  }
  g.add(optic);return optic;
}
// A folding stock of three tubes a side, like the AKS-74's: its point is at the hinge, `z0`; the pad is at `z1`.
function gpTriStock(g, mat, pad, o = {}) {
  const z0 = o.z0 ?? 0.150, z1 = o.z1 ?? 0.395, ay = o.apexY ?? 0.006, ty = o.topR ?? 0.040, by = o.botR ?? -0.060, r = o.r ?? 0.0046, w = o.w ?? 0.017;
  const joint = (x, z, y) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r * 1.15, 10, 8), mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
  const tube = (x, a, b) => {
    const dz = b[0] - a[0], dy = b[1] - a[1], m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, Math.hypot(dz, dy), 10), mat);
    m.position.set(x, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2); m.rotation.x = Math.atan2(dz, dy); m.castShadow = true; g.add(m);
  };
  for (const x of [-w, w]) {
    tube(x, [z0, ay], [z1, ty]); tube(x, [z0, ay], [z1, by]); tube(x, [z1, ty], [z1, by]);
    joint(x, z0, ay); joint(x, z1, ty); joint(x, z1, by);
  }
  for (const y of [ty, by]) gpCyl(g, mat, r * 0.85, r * 0.85, 2 * w, 8, 0, y, z1, 0, Math.PI / 2);
  gpBox(g, mat, 2 * w + 2 * r, 0.012, 0.016, 0, ay, z0 + 0.004);
  gpBox(g, pad, 2 * w + 0.010, ty - by + 0.014, 0.012, 0, (ty + by) / 2, z1 + 0.006);
}

// ── Parts that move ─────────────────────────────────────────────────────────
// Everything drawn inside goes into one named group, so that a reload can swing it, slide it or drop it. It stays where it was drawn. With a pivot the group
// turns about that point: a cylinder has to spin about its own middle, not about the middle of the gun. Called again with the same name it adds to
// the group and counts (`_n`), so rounds can go in one at a time.
//   'main'    what a reload opens or works: a cylinder, a drum, a pump, a break-open barrel, a top cover     'magazine'  what it takes out
//   'aux'     a second one: a bolt, a charging handle, an ejector                                            'ammo'      the rounds
function gpPart(g, name, fn, pivot) {
  const reg = g._parts || (g._parts = {});
  const from = g.children.length;
  fn();
  const moved = g.children.splice(from);
  let grp = reg[name];
  if (!grp) {
    grp = new THREE.Group(); grp._n = 0; reg[name] = grp; g.add(grp);
    if (pivot) grp.position.set(pivot.x || 0, pivot.y || 0, pivot.z || 0);
    grp._home = grp.position.clone();   // reload offsets are added to this
  }
  grp._n++;
  moved.forEach(m => {
    m.position.sub(grp.position);   // no-op unless the group has a pivot
    grp.add(m);
  });
  return grp;
}

// ── The end of every gun ────────────────────────────────────────────────────
// A muzzle flash is pictures of light, painted once for all guns: from behind the gun a ragged star (another one with every shot), from the side a tongue of fire along
// the bore, and a soft glow round both. Nothing in it has an edge. (It was built of little balls and cones, and a shot blows it up to thirty times their size: flat round
// discs with a rim like a coin, half as high as the screen on a shotgun.)
const FLASH_CELL = 256;
let _flashSheet = null;
const flashSheet = () => _flashSheet ??= gpPicture(FLASH_CELL * 4, FLASH_CELL * 3, x => {
  let seed = 11; const some = (a = 0, b = 1) => { seed = seed * 16807 % 2147483647; return a + seed / 2147483647 * (b - a); }, R = FLASH_CELL / 2 - 6, white = a => `rgba(255,255,255,${a})`;
  const spot = (cx, cy, r, a) => { const f = x.createRadialGradient(cx, cy, 0, cx, cy, r); f.addColorStop(0, white(a)); f.addColorStop(.4, white(a * .45)); f.addColorStop(1, white(0)); x.fillStyle = f; x.fillRect(cx - r, cy - r, r * 2, r * 2); };
  const cell = (n, paint) => { x.save(); x.beginPath(); x.rect(n % 4 * FLASH_CELL, Math.floor(n / 4) * FLASH_CELL, FLASH_CELL, FLASH_CELL); x.clip(); x.translate((n % 4 + .5) * FLASH_CELL, (Math.floor(n / 4) + .5) * FLASH_CELL); paint(); x.restore(); };
  x.globalCompositeOperation = 'lighter';
  // burning gas: thick and thin tongues with lumps in them, thinning out towards their ends
  for (let n = 0; n < 4; n++) cell(n, () => {
    const tongues = 7 + n % 3, turn = some(0, 6.28);
    for (let i = 0; i < tongues * 2; i++) {
      const thin = i >= tongues, a = turn + i / tongues * 6.283 + some(-.3, .3), long = R * (thin ? some(.55, 1) : some(.42, .92)), wide = R * (thin ? some(.02, .045) : some(.09, .17));
      for (const [k, light] of [[1, .16], [.62, .26], [.3, .5]]) {
        const f = x.createRadialGradient(0, 0, 0, 0, 0, long); f.addColorStop(0, white(light)); f.addColorStop(.5, white(light * .55)); f.addColorStop(1, white(0)); x.fillStyle = f; x.save(); x.rotate(a);
        x.beginPath(); x.moveTo(0, -wide * k * .7); x.bezierCurveTo(long * .3, -wide * k * 1.5, long * .6, -wide * k * .5, long, 0); x.bezierCurveTo(long * .6, wide * k * .5, long * .3, wide * k * 1.5, 0, wide * k * .7); x.fill(); x.restore();
      }
      if (!thin) for (let l = 0; l < 5; l++) { const far = long * some(.12, .72); spot(Math.cos(a) * far + some(-7, 7), Math.sin(a) * far + some(-7, 7), R * some(.08, .2) * (1.1 - far / long), some(.12, .3)); }
    }
    spot(0, 0, R * .5, .85);
  });
  // no powder: small lightnings that jump out of the bore
  for (let n = 4; n < 8; n++) cell(n, () => {
    const jump = (px, py, a, long, wide) => { let at = [px, py]; const steps = 6; x.lineCap = x.lineJoin = 'round'; const line = [at]; for (let s = 1; s <= steps; s++) { const d = long * s / steps, off = some(-.13, .13) * long; at = [px + Math.cos(a) * d - Math.sin(a) * off, py + Math.sin(a) * d + Math.cos(a) * off]; line.push(at); }
      for (const [w, light] of [[wide * 4.2, .1], [wide * 2, .22], [wide * .8, .95]]) for (let s = 1; s < line.length; s++) { x.strokeStyle = white(light * (1 - (s - 1) / steps * .7)); x.lineWidth = w * (1 - (s - 1) / steps * .6); x.beginPath(); x.moveTo(...line[s - 1]); x.lineTo(...line[s]); x.stroke(); } return line; };
    const rays = 8 + n % 3, turn = some(0, 6.28); for (let i = 0; i < rays; i++) { const a = turn + i / rays * 6.283 + some(-.25, .25), line = jump(0, 0, a, R * some(.5, .98), some(2.2, 4.2)); if (some() < .6) { const from = line[2 + (i % 2)]; jump(from[0], from[1], a + some(-1, 1), R * some(.2, .36), 1.8); } }
    spot(0, 0, R * .62, .55); spot(0, 0, R * .3, .9);
  });
  // from the side: the tongue along the bore, twice, points to the right
  for (let n = 8; n < 10; n++) cell(n, () => {
    for (let i = 0; i < 15; i++) { const long = R * some(1.0, 1.96), lean = some(-.13, .13), wide = R * some(.07, .2) * (1.3 - long / R / 2), f = x.createLinearGradient(-R, 0, -R + long, 0); f.addColorStop(0, white(.3)); f.addColorStop(.35, white(.2)); f.addColorStop(1, white(0)); x.fillStyle = f;
      x.beginPath(); x.moveTo(-R, -wide * .25); x.bezierCurveTo(-R + long * .3, -wide * 1.5, -R + long * .7, lean * long - wide * .4, -R + long, lean * long); x.bezierCurveTo(-R + long * .7, lean * long + wide * .4, -R + long * .3, wide * 1.5, -R, wide * .25); x.fill(); }
    for (let i = 0; i < 9; i++) spot(-R + R * some(.2, 1.3), some(-9, 9), R * some(.1, .22), some(.12, .26)); spot(-R + 26, 0, 40, .7);
  });
  cell(10, () => { spot(0, 0, R, .3); spot(0, 0, R * .55, .22); });
}, { colorSpace: THREE.SRGBColorSpace });
// A square (or a long one) with one cell of that sheet on it. What all guns share is thrown away with none of them.
const flashPlane = (() => { const kept = new Map(); return (w, h, n) => { const key = w + '|' + h + '|' + n; if (kept.has(key)) return kept.get(key); const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (n % 4 + .02 + uv.getX(i) * .96) / 4, 1 - (Math.floor(n / 4) + .98 - uv.getY(i) * .96) / 3); kept.set(key, g); return g; }; })();
// colors: outside, middle, heart. k: how large. bolts: no powder. Whoever gives a flash another colour paints its materials (g.material is the one that counts for the light it throws).
function makeMuzzleFlash({ colors = [0xff7a1e, 0xffc24a, 0xfffaf0], k = 1, bolts = false } = {}) {
  const g = new THREE.Group(); let first = bolts ? 4 : 0; const light = color => new THREE.MeshBasicMaterial({ map: flashSheet(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const piece = (w, h, n, color) => { const m = new THREE.Mesh(flashPlane(w * k, h * k, n), light(color)); Object.assign(m.userData, { sharedGeo: true, noSmooth: true }); g.add(m); return m; };
  const STARS = [[.150, 0], [.054, 2], [.098, 1]];                                          // [how wide, which colour]: outside, heart, middle
  const stars = STARS.map(([w, c], i) => { const m = piece(w, w, first + i, colors[c]); m.position.z = -.006 - i * .004; return m; });
  const tongues = [0, 1].map(i => { const m = piece(.19, .085, 8 + i, colors[i]); m.position.z = -.088 * k; m.rotation.set(0, Math.PI / 2, 0); m.rotation.order = 'ZYX'; m.rotation.z = i * Math.PI / 2; return m; });
  piece(.24, .24, 10, colors[0]).position.z = -.004;
  g._another = () => { stars.forEach((m, i) => { m.geometry = flashPlane(STARS[i][0] * k, STARS[i][0] * k, first + Math.floor(Math.random() * 4)); m.rotation.z = Math.random() * 6.283; }); tongues.forEach((m, i) => { m.geometry = flashPlane(.19 * k, .085 * k, 8 + Math.floor(Math.random() * 2)); m.rotation.z = i * Math.PI / 2 + (Math.random() - .5) * .9; }); };
  g.material = stars[bolts ? 0 : 1].material; g._bolts = bolts;
  // The gun turns out to shoot no powder (muzzleStyleFor): lightning in the colour of what it does shoot. A skin that has given the flash a colour of its own keeps it.
  g._charge = color => { if (g._bolts || stars[0].material.color.getHex() !== colors[0]) return; g._bolts = true; first = 4; const c = flashColors(color); [0, 2, 1].forEach((k, i) => stars[i].material.color.setHex(c[k])); tongues.forEach((m, i) => m.material.color.setHex(c[i])); g.children[g.children.length - 1].material.color.setHex(color); g.material = stars[0].material; g._another(); };
  g.visible = false;
  return g;
}
const flashColors = color => [0, .3, .78].map(k => new THREE.Color(color).lerp(new THREE.Color(0xffffff), k).getHex());      // outside, middle, heart
// A flash in the gun's own colour. Yellow and orange is powder after all; any other colour is small lightnings. r: how large its light is, in the numbers of the gun.
function gpFlashBall(color, r) {
  const { h, s } = new THREE.Color(color).getHSL({}, THREE.SRGBColorSpace); if (h > .03 && h < .17 && s > .25) return makeMuzzleFlash({ k: r / .032 });
  return makeMuzzleFlash({ colors: flashColors(color), k: r / .032, bolts: true });
}
// A gun that works with air has no flash, only a place where one would be: what comes out is a puff of mist (MUZZLE_STYLES.air).
function gpNoFlash() { const g = new THREE.Object3D(); g.visible = false; return g; }
// The finishing pass must leave the faces of a low-poly gun flat.
function gpFlatFaces(g) { g.traverse(o => { if (o.isMesh) o.userData.noSmooth = true; }); }

// The gun itself, from its butt to its muzzle: without the flash, and without what only shows now and then.
function gpBodyBox(root, parts) {
  const shown = o => { for (let p = o; p && p !== root; p = p.parent) if (p === root._flash || !p.visible) return false; return true; };
  const box = new THREE.Box3();
  for (const p of parts) if (shown(p.obj)) box.union(p.box);
  return box;
}

const HELD_RIFLE = [0.12, -0.1, -0.25], HELD_PISTOL = [0.1, -0.1, -0.22];
// muzzle [y, z] or [x, y, z]: where the flash is; kick: how far a shot throws the gun back; flash: its own, if it is not the powder one; held: its place in view.
function gpDone(g, { muzzle, kick, flash = makeMuzzleFlash(), held = HELD_RIFLE }) {
  flash.position.set(...(muzzle.length === 2 ? [0, ...muzzle] : muzzle)); g.add(flash);
  g._flash = flash; g._kickZ = kick;
  g._greebled = g._handDetailed = true;       // drawn by hand: the pass that bolts extra plates on leaves it alone
  g.position.set(...held);
  return g;
}

// ── 🧰 The bench of the low-poly guns ───────────────────────────────────────
// Flat faces, eight-sided tubes, and gun metal that catches the light: metal, not plastic, and well short of a mirror.
function gpFinish(color, roughness, metalness, kind) {
  const material=new THREE.MeshStandardMaterial({color,roughness,metalness});
  material.userData.weaponMaterial=kind;material.userData.metalDone=true;
  material.userData.finishVariant=roughness+'|'+metalness;
  return material;
}
function lpSteel(color, roughness = .31, metalness = .74) {
  const m = gpFinish(color, roughness, metalness, 'steel');
  m.envMapIntensity = 2.1; m.flatShading = true;
  return m;
}
// 🔩 The small parts that turn a shape into a gun: screw heads, rail teeth, sling loops, knurled collars, grip grain, a lamp.
// For anything on a flank, `x` is the face it sits on: negative for the left side, positive for the right.
function lpBits(g, M) {
  const red = gpFinish(0xc0282e, .50, .04, 'polymer'); red.flatShading = true;
  const box = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => gpBox(g, mat, w, h, d, x, y, z, rx, ry, rz);
  const oct = (mat, ...size) => gpOct(g, mat, ...size);
  const disc = (mat, r, thick, x, y, z) => oct(mat, r, r, thick, x + Math.sign(x) * thick / 2, y, z, 0, Math.PI / 2);
  const dot = (x, y, z) => disc(red, 0.0027, 0.0014, x, y, z);
  const screw = (x, y, z, r = 0.0042) => { disc(M.pale, r, 0.0016, x, y, z); box(M.black, 0.0008, r * 1.5, r * 0.34, x + Math.sign(x) * 0.0018, y, z, 0.7); };
  const screws = (face, spots, r) => { for (const [y, z] of spots) for (const x of [-face, face]) screw(x, y, z, r); };
  const teeth = (mat, width, y, z0, z1, step = 0.015) => { for (let z = z0; z <= z1 + 1e-6; z += step) box(mat, width, 0.0034, 0.0075, 0, y, z); };
  const loop = (y, z) => {                                                                       // hangs under the point it is bolted to
    box(M.dark, 0.012, 0.005, 0.014, 0, y - 0.002, z);
    for (const dz of [-0.008, 0.008]) box(M.steel, 0.004, 0.016, 0.003, 0, y - 0.011, z + dz);
    box(M.steel, 0.004, 0.003, 0.019, 0, y - 0.019, z);
  };
  const knurl = (r, y, z, length) => {                                                           // notches round an eight-sided collar
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, at = r * 0.924 + 0.0003; box(M.black, r * 0.40, 0.0012, length, Math.cos(a) * at, y + Math.sin(a) * at, z, 0, 0, a - Math.PI / 2); }
  };
  const grain = (y, z, width) => { for (let i = 0; i < 5; i++) box(M.dark, width, 0.0028, 0.020, 0, y - 0.014 - i * 0.011, z + 0.0525 + i * 0.0033, -0.29); };   // y, z: the trigger guard's middle
  const lamp = (x, y, front, back, r = 0.0092) => {                                              // a torch looking forward
    oct(M.black, r, r, back - front, x, y, (front + back) / 2);
    oct(M.mid, r * 1.28, r * 1.28, 0.012, x, y, front - 0.006);
    oct(M.pale, r * 0.9, r * 0.9, 0.005, x, y, back + 0.0025);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(r, 8, Math.PI / 8), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }));
    lens.position.set(x, y, front - 0.0125); lens.rotation.y = Math.PI; g.add(lens);
  };
  return { red, box, oct, disc, dot, screw, screws, teeth, loop, knurl, grain, lamp };
}
function lpKit() {
  const g = new THREE.Group();
  const polymer = (color, rough = .70) => { const m = gpFinish(color, rough, .05, 'polymer'); m.flatShading = true; return m; };
  const M = { pale: lpSteel(0xc9cacc, 0.25, 0.80), mid: lpSteel(0x83868b, 0.29, 0.78), steel: lpSteel(0x61656b, 0.29, 0.76), dark: lpSteel(0x42464c, 0.33, 0.72),
    brass: lpSteel(0xd0a040, 0.23, 0.82), black: polymer(0x161719) };
  const plate = (mat, width, pts, x = 0) => gpPlate(g, mat, pts, width, x);
  const box = (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => gpBox(g, mat, w, h, d, x, y, z, rx, ry, rz);
  const oct = (mat, ...size) => gpOct(g, mat, ...size);
  const rod = (mat, r, z0, z1, y, x = 0) => oct(mat, r, r, z1 - z0, x, y, (z0 + z1) / 2);
  // The pistol grip, trigger guard and trigger, placed by where the guard's middle is; the hidden ring there is what the hand is placed by.
  const grip = (y, z) => {
    plate(M.black, 0.031, [[z + 0.034, y + 0.008], [z + 0.064, y + 0.008], [z + 0.086, y - 0.064], [z + 0.080, y - 0.074], [z + 0.052, y - 0.076], [z + 0.034, y - 0.022]]);
    plate(M.mid, 0.034, [[z + 0.050, y - 0.072], [z + 0.086, y - 0.062], [z + 0.090, y - 0.072], [z + 0.054, y - 0.083]]);
    plate(M.pale, 0.008, [[z - 0.020, y + 0.006], [z - 0.012, y + 0.006], [z - 0.008, y - 0.016], [z + 0.002, y - 0.020], [z + 0.028, y - 0.020], [z + 0.036, y - 0.012], [z + 0.042, y - 0.016], [z + 0.032, y - 0.027], [z - 0.002, y - 0.027], [z - 0.016, y - 0.018]]);
    plate(M.mid, 0.006, [[z + 0.004, y + 0.006], [z + 0.012, y + 0.006], [z + 0.006, y - 0.014], [z - 0.001, y - 0.012]]);
    gpHandRing(g, y, z);
  };
  // A notch at the back and a post at the front, with the aiming line over them.
  const irons = (y, rearZ, frontZ, rearBase, frontBase) => {                                     // the bases are the height each sight stands on
    const post = (w, z, from, to) => { if (to > from) box(M.dark, w, to - from, 0.008, 0, (from + to) / 2, z); };
    post(0.022, rearZ, rearBase, y - 0.007); post(0.006, frontZ, frontBase, y - 0.013);
    for (const s of [-1, 1]) box(M.dark, 0.0055, 0.012, 0.010, s * 0.0080, y - 0.003, rearZ);
    box(M.dark, 0.0070, 0.010, 0.009, 0, y - 0.010, frontZ); box(M.pale, 0.0040, 0.006, 0.006, 0, y - 0.003, frontZ);
    g._sightLine = { space: g, rear: new THREE.Vector3(0, y, rearZ), front: new THREE.Vector3(0, y, frontZ) };
  };
  const finish = (flashY, flashZ, kick) => {
    gpFlatFaces(g);
    g._blended = g._precisionFinish = g._hasDefaultAimer = true;                                 // no auto plates, hardware or bolted-on sights
    return gpDone(g, { muzzle: [flashY, flashZ], kick });
  };
  return { g, M, plate, box, oct, rod, grip, irons, finish };
}

// A dull plastic or a painted face: flat, and hardly any shine.
function gpMatte(color, roughness, metalness) {
  const m = gpFinish(color, roughness, metalness, 'polymer');
  m.flatShading = true;
  return m;
}
// ── 📷 The same bench, for a gun copied from a side-on photo ────────────────
// Places are pixels of the photo. `scale`: metres a pixel (or `perMetre`: pixels a metre); `z: [metres, px]` and `y: [metres, py]`: one place known in both;
// `ahead`: +1 when the muzzle is on the left of the photo, -1 when it is on the right.
//   Z(px), Y(py), at(outline)     from pixels to the gun          bar(mat, width, px0, px1, py0, py1, x)      a box
//   tube(mat, r, px0, px1, py)    an eight-sided one              pipe(mat, r0, r1, px0, px1, py, sides, open, x)   a round one, from r0 to r1
//   shaped(mat, width, outline, holes, x)   a flat part with windows cut through it
//   knob(mat, px, py, r, face, thick, sides)   a disc on both flanks
function photoKit({ scale, perMetre, z, y, ahead = -1 }) {
  const kit = lpKit(), { g, M, box, rod } = kit, bits = lpBits(g, M);
  const size = perMetre ? px => px / perMetre : px => px * scale;
  const Z = px => z[0] + ahead * size(px - z[1]), Y = py => y[0] - size(py - y[1]);
  const at = pts => pts.map(([px, py]) => [Z(px), Y(py)]);
  const bar = (mat, w, px0, px1, py0, py1, x = 0) => box(mat, w, size(py1 - py0), size(px1 - px0), x, Y((py0 + py1) / 2), Z((px0 + px1) / 2));
  const tube = (mat, r, px0, px1, py, x = 0) => rod(mat, r, Math.min(Z(px0), Z(px1)), Math.max(Z(px0), Z(px1)), Y(py), x);
  const pipe = (mat, r0, r1, px0, px1, py, sides = 12, open = false, x = 0) => {
    const m = gpMesh(g, new THREE.CylinderGeometry(r1, r0, size(px1 - px0), sides, 1, open), mat, x, Y(py), Z((px0 + px1) / 2), Math.PI / 2);
    m.castShadow = true; return m;
  };
  const shaped = (mat, w, outline, holes = [], x = 0) => {
    const draw = (path, pts) => { at(pts).forEach(([pz, py], i) => (i ? path.lineTo(pz, py) : path.moveTo(pz, py))); path.closePath(); return path; };
    const shape = draw(new THREE.Shape(), outline);
    for (const hole of holes) shape.holes.push(draw(new THREE.Path(), hole));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geo.rotateY(-Math.PI / 2); geo.translate(w / 2 + x, 0, 0);
    const m = gpMesh(g, geo, mat); m.castShadow = true; return m;
  };
  const knob = (mat, px, py, r, face = 0.0178, thick = 0.0030, sides = [-1, 1]) => { for (const s of sides) bits.disc(mat, r, thick, s * face, Y(py), Z(px)); };
  return { ...kit, bits, k: scale, Z, Y, at, bar, tube, pipe, shaped, knob };
}

// ── ⏱ Guns that move by themselves ──────────────────────────────────────────
const gpClamp = u => Math.max(0, Math.min(1, u)), gpEase = u => u * u * (3 - 2 * u);
const gpSpan = (from, to, t) => gpEase(gpClamp((t - from) / (to - from)));                       // 0 before `from`, 1 after `to`, and a soft start and stop between
const gpHold = (t, up, down) => t < up ? gpEase(t / up) : t < down ? 1 : 1 - gpEase((t - down) / (1 - down));   // up, stay, and back down by the end
// What is happening to the gun this frame. Make one clock a gun, and read it once in every g._tick:
//   const clock = gunClock(g);   …   const { t0, inspecting, reloading, fired, shot, aim } = clock.read(dt);
//   t0: how far the reload or the look has come (0..1; -1 when there is none)   fired: the flash is showing   shot: it has just begun to   aim: 0 at the hip .. 1 down the sights
function gunClock(g, aimSpeed = 10) {
  let was = false, aim = 0;
  return { read(dt) {
    const fired = !!(g._flash && g._flash.visible), shot = fired && !was; was = fired;
    aim += ((isADS ? 1 : 0) - aim) * Math.min(1, dt * aimSpeed);
    const t0 = g._reloadStart && g._reloadDur ? (Date.now() - g._reloadStart) / g._reloadDur : -1, busy = t0 >= 0 && t0 < 1;
    return { t0, inspecting: busy && !!g._inspectMode, reloading: busy && !g._inspectMode, fired, shot, aim };
  } };
}
// For a gun that stays in its last pose until the game says the reload is over: `t` stops at 1. The two times are used when the game gives none.
function gunBusy(g, lookMs, reloadMs) {
  const inspecting = !!(g._inspectMode && g._reloadStart), reloading = !!(g._reloadStart && !g._inspectMode);
  return { inspecting, reloading, t: g._reloadStart ? gpClamp((Date.now() - g._reloadStart) / (g._reloadDur || (inspecting ? lookMs : reloadMs))) : 0 };
}

// ── 🖼 Pictures drawn by code ───────────────────────────────────────────────
// A texture `w` by `h` pixels; draw(x, canvas) paints it. `look`: anything to set on the texture.
function gpPicture(w, h, draw, look) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  draw(canvas.getContext('2d'), canvas);
  return Object.assign(new THREE.CanvasTexture(canvas), look);
}
// A soft round spot, `size` pixels square, from radius r0 to r1; stops: [[how far along, colour], …]
const gpSpot = (size, r0, r1, stops) => gpPicture(size, size, x => gpSpotOn(x, size, size / 2, size / 2, r0, r1, stops));
function gpSpotOn(x, size, cx, cy, r0, r1, stops) {
  const spot = x.createRadialGradient(cx, cy, r0, cx, cy, r1);
  for (const [at, color] of stops) spot.addColorStop(at, color);
  x.fillStyle = spot; x.fillRect(0, 0, size, size);
}
// Made the first time it is asked for, and the same one after that.
const gpOnce = make => { let made; return () => made ??= make(); };
// A small screen on a gun: { screen, dx, show }. Paint with dx, then show().
function gpReadout(W, H, w, h, more) {
  let dx; const map = gpPicture(W, H, x => { dx = x; }, { minFilter: THREE.LinearFilter, generateMipmaps: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...more }));
  screen.rotation.order = 'YXZ';
  return { screen, dx, show() { map.needsUpdate = true; } };
}
// Lines of text in a thin frame, in one colour. rows: [[text, middle height in pixels], …]
function gpPaintLines({ dx, show }, W, H, rows, font, color, back) {
  dx.clearRect(0, 0, W, H); dx.fillStyle = back; dx.fillRect(0, 0, W, H);
  dx.strokeStyle = color; dx.lineWidth = 2; dx.strokeRect(1, 1, W - 2, H - 2);
  dx.fillStyle = color; dx.textAlign = 'center'; dx.textBaseline = 'middle'; dx.font = font;
  for (const [text, y] of rows) dx.fillText(text, W / 2, y);
  show();
}
// ── 💨 A handful of puffs of smoke, used over and over ──────────────────────
//   const smoke = gpPuffs(g, 10, { color, r, sides, rise, from, grow, opacity });   smoke.puff(x, y, z, vx, vy, vz, size, now)   smoke.tick(now)   smoke.clear()
function gpPuffs(g, count, { color, r, sides = [8, 6], rise, from, grow, opacity, life = 0.9 }) {
  const puffs = Array.from({ length: count }, () => {
    const m = gpBall(g, gpGlow(color, 0, { depthWrite: false }), r, 0, 0, 0, ...sides);
    m.userData.eqFx = true; m.visible = false;
    return { m, born: -9, at: new THREE.Vector3(), v: new THREE.Vector3(), size: 1 };
  });
  let next = 0;
  return {
    puff(x, y, z, vx, vy, vz, size, now) { const p = puffs[next++ % count]; p.born = now; p.at.set(x, y, z); p.v.set(vx, vy, vz); p.size = size; },
    tick(now) {
      for (const p of puffs) {
        const age = now - p.born, k = age / life;
        p.m.visible = age >= 0 && age <= life;
        if (!p.m.visible) continue;
        p.m.position.copy(p.at).addScaledVector(p.v, age).y += k * rise;
        p.m.scale.setScalar((from + k * grow) * p.size); p.m.material.opacity = (1 - k) * opacity;
      }
    },
    clear() { for (const p of puffs) { p.born = -9; p.m.visible = false; } },
  };
}

// ── ⏱ Before you need it ────────────────────────────────────────────────────
// What every gun shares, and what takes a moment to make the first time: the grain of steel, polymer and wood, and the room a barrel reflects.
// Made one at a time while the first screen is up and nothing else is going on, so that drawing your first gun does not make the game stutter.
function warmGunBench() {
  const steps = [gunSurf, () => PVE_WEAPON_FINISH.environment(renderer), () => _baseWeaponModels[0]];   // (and the AK-20, which is what you start with)
  const whenIdle = window.requestIdleCallback ? fn => requestIdleCallback(fn, { timeout: 4000 }) : fn => setTimeout(fn, 200);
  const step = () => { try { steps.shift()(); } catch (e) { console.warn('[guns] warm up', e); } if (steps.length) whenIdle(step); };
  whenIdle(step);
}
window.addEventListener('load', () => setTimeout(() => whenLooks('guns', warmGunBench), 600));
