// Models for the manned guns and the tank on Vastlands (public/vehicles.js). Forward is -z, the ground is y = 0.
// Every builder returns { group, refs }: refs.yaw turns, refs.pitch elevates, refs.slide recoils, refs.muzzles are where rounds leave.
window.PVP_EMPLACEMENT_MODELS = (() => {
'use strict';
const PI = Math.PI, TAU = PI * 2;
let M = null;
// Army paint with scuffs and streaks, so the flat panels don't look like plastic
function paint(base, seed) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); let s = seed;
  const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  x.fillStyle = base; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) { x.fillStyle = R() < .55 ? `rgba(0,0,0,${R() * .16})` : `rgba(255,240,200,${R() * .12})`; x.fillRect(R() * 128, R() * 128, 1 + R() * 3, 1 + R() * 3); }
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(30,22,10,${.06 + R() * .1})`; x.fillRect(R() * 128, R() * 128, 1, 6 + R() * 26); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// three-colour camouflage, for the tank
function camo() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); let s = 71;
  const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  x.fillStyle = '#5c6640'; x.fillRect(0, 0, 256, 256);
  for (const [col, n] of [['#35422b', 11], ['#7a6844', 9], ['#23261c', 5]]) {
    x.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const px = R() * 256, py = R() * 256, blobs = Array.from({ length: 6 }, () => [(R() - .5) * 50, (R() - .5) * 26, 9 + R() * 17]);
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) for (const [dx, dy, r] of blobs) { x.beginPath(); x.arc(px + dx + ox, py + dy + oy, r, 0, TAU); x.fill(); }   // (wraps at the edges)
    }
  }
  for (let i = 0; i < 2600; i++) { x.fillStyle = R() < .55 ? `rgba(0,0,0,${R() * .14})` : `rgba(255,240,200,${R() * .1})`; x.fillRect(R() * 256, R() * 256, 1 + R() * 2, 1 + R() * 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(.6, .6);
  return t;
}
function mats() {
  if (M) return M;
  const m = (o) => new THREE.MeshStandardMaterial(o);
  M = {
    olive: m({ map: paint('#5c6640', 11), roughness: .68, metalness: .3 }),
    shade: m({ map: paint('#3f4830', 23), roughness: .75, metalness: .3 }),
    steel: m({ color: 0x80888c, roughness: .4, metalness: .8 }),
    dark: m({ color: 0x1d2022, roughness: .55, metalness: .6 }),
    rubber: m({ color: 0x1b1b1b, roughness: .95 }),
    brass: m({ color: 0xc19a45, roughness: .35, metalness: .85 }),
    wood: m({ map: paint('#7a5a34', 47), roughness: .9 }),
    glass: m({ color: 0x3a5a66, roughness: .1, metalness: .4 }),
    red: m({ color: 0x8a2b20, roughness: .7 }),
    camo: m({ map: camo(), roughness: .72, metalness: .25 }),
    canvas: m({ map: paint('#7d7350', 89), roughness: .95 }),
  };
  M.olive.userData.paint = M.shade.userData.paint = M.camo.userData.paint = true;   // (vehicles.js may repaint these)
  return M;
}
const mesh = (p, geo, mat, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const box = (p, mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = mesh(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z); o.rotation.set(rx, ry, rz); return o; };
// a cylinder along the x, y or z axis
const cyl = (p, mat, r, len, x, y, z, axis = 'y', seg = 14, r2 = r) => { const o = mesh(p, new THREE.CylinderGeometry(r2, r, len, seg), mat, x, y, z); if (axis === 'x') o.rotation.z = PI / 2; if (axis === 'z') o.rotation.x = -PI / 2; return o; };
const rod = (p, mat, a, b, r) => {
  const from = new THREE.Vector3(...a), v = new THREE.Vector3(...b).sub(from), o = cyl(p, mat, r, v.length(), 0, 0, 0, 'y', 8);
  o.position.copy(from).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); return o;
};
const group = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const spot = (p, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); p.add(o); return o; };
// a shape drawn from the side (z, y), given a width across
function profile(p, mat, pts, width, x = 0) {
  const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 1 });
  g.rotateY(-PI / 2); g.translate(width / 2, 0, 0);
  return mesh(p, g, mat, x, 0, 0);
}
// a shape drawn from above (x, z), given a height
function slab(p, mat, pts, height, y) {
  const s = new THREE.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: height, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 1 });
  g.rotateX(-PI / 2);
  return mesh(p, g, mat, 0, y, 0);
}
function roadWheel(p, x, y, z, r, width) {
  const w = group(p, x, y, z), m = mats(), side = Math.sign(x) || 1;
  cyl(w, m.rubber, r, width, 0, 0, 0, 'x', 18);
  cyl(w, m.olive, r * .72, width + .02, 0, 0, 0, 'x', 18);
  cyl(w, m.shade, r * .28, width + .1, 0, 0, 0, 'x', 10);
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; cyl(w, m.steel, r * .07, .04, side * (width / 2 + .02), Math.cos(a) * r * .5, Math.sin(a) * r * .5, 'x', 6); }
  return w;
}
function shell(p, x, y, z, r, h) {
  const m = mats();
  cyl(p, m.brass, r, h * .45, x, y + h * .22, z, 'y', 10);
  cyl(p, m.olive, r * .96, h * .3, x, y + h * .6, z, 'y', 10);
  cyl(p, m.red, r * .97, h * .04, x, y + h * .7, z, 'y', 10);
  cyl(p, m.dark, r * .96, h * .25, x, y + h * .875, z, 'y', 10, r * .15);
}
function crate(p, x, y, z, w, h, d, turn = 0) {
  const m = mats(), g = group(p, x, y, z); g.rotation.y = turn;
  box(g, m.wood, w, h, d, 0, h / 2, 0);
  for (const sx of [-1, 1]) box(g, m.shade, .05, h + .02, d + .02, sx * w * .36, h / 2, 0);
  for (const sx of [-1, 1]) rod(g, m.dark, [sx * w / 2 + sx * .03, h * .65, -d * .2], [sx * w / 2 + sx * .03, h * .65, d * .2], .015);
}

// ── battle tank ────────────────────────────────────────────────────────
function tank() {
  const m = mats(), G = new THREE.Group(), wheels = [];
  for (const s of [-1, 1]) {
    const x = s * 1.55;
    for (let i = 0; i < 6; i++) wheels.push(roadWheel(G, x, .45, -2.3 + i * .92, .4, .42));
    wheels.push(roadWheel(G, x, .68, -3.05, .33, .34), roadWheel(G, x, .68, 3.05, .33, .34));
    for (let i = 0; i < 3; i++) cyl(G, m.dark, .1, .3, x, .98, -1.4 + i * 1.4, 'x', 8);
    // the track: links all the way round
    const R = .46, path = [], z0 = -3.05, z1 = 3.05, cy = .68;
    for (let z = z0; z <= z1; z += .19) path.push([z, cy + R, 0]);
    for (let a = 0; a < PI; a += .4) path.push([z1 + Math.sin(a) * R, cy + Math.cos(a) * R, a]);
    for (let z = 2.5; z >= -2.5; z -= .19) path.push([z, .03, PI]);
    for (const [za, ya, zb, yb] of [[3.05, .22, 2.6, .03], [-2.6, .03, -3.05, .22]]) for (let k = 0; k < 3; k++) path.push([za + (zb - za) * k / 3, ya + (yb - ya) * k / 3, za > 0 ? PI - .45 : PI + .45]);
    for (let a = PI; a < TAU; a += .4) path.push([z0 + Math.sin(a) * R, cy + Math.cos(a) * R, a]);
    for (const [z, y, a] of path) {
      box(G, m.dark, .58, .07, .16, x, y, z, a);
      box(G, m.steel, .08, .05, .05, x, y + Math.cos(a) * .045, z + Math.sin(a) * .045, a);
    }
    box(G, m.camo, .72, .06, 6.5, s * 1.56, 1.27, 0);                          // mudguard
    for (let i = 0; i < 6; i++) box(G, m.camo, .06, .5, .98, s * 1.9, .98, -2.6 + i * 1.04);   // side skirts
    for (let i = 0; i < 18; i++) cyl(G, m.steel, .022, .03, s * 1.935, 1.17, -2.95 + i * .35, 'x', 6);
    for (let i = 0; i < 2; i++) { box(G, m.shade, .55, .2, .9, s * 1.55, 1.4, .7 + i * 1.3); for (const k of [-1, 1]) box(G, m.dark, .57, .22, .05, s * 1.55, 1.4, .7 + i * 1.3 + k * .28); }
  }
  profile(G, m.camo, [[-3.3, .85], [-2.25, 1.42], [2.9, 1.42], [3.35, 1.15], [3.2, .6], [-2.7, .5]], 2.35);
  box(G, m.shade, 2.3, .08, .9, 0, 1.13, -2.79, -.5);                            // the sloping front plate
  for (let i = -2; i <= 2; i++) { box(G, m.dark, .34, .06, .5, i * .37, 1.2, -2.76, -.5); box(G, m.steel, .08, .05, .08, i * .37, 1.245, -2.74, -.5); }   // spare track links bolted to it
  for (const s of [-1, 1]) { box(G, m.rubber, .7, .34, .05, s * 1.56, 1.08, -3.3, -.25); box(G, m.rubber, .7, .42, .05, s * 1.56, 1.04, 3.3, .2); }   // mud flaps
  for (const x of [-.34, 0, .34]) { box(G, m.shade, .26, .46, .17, x, 1.08, 3.44); box(G, m.dark, .28, .04, .19, x, 1.2, 3.44); box(G, m.dark, .1, .06, .1, x, 1.34, 3.44); }   // jerrycans
  rod(G, m.steel, [1.22, 1.5, -2.0], [1.22, 1.5, .1], .028); rod(G, m.steel, [1.22, 1.5, .1], [1.1, 1.5, .5], .028);     // tow cable
  for (const z of [-2.06, .56]) { const eye = mesh(G, new THREE.TorusGeometry(.08, .025, 6, 10), m.dark, z < 0 ? 1.22 : 1.1, 1.5, z); eye.rotation.x = PI / 2; }
  rod(G, m.wood, [-1.22, 1.5, -1.9], [-1.22, 1.5, -.7], .03); box(G, m.steel, .34, .03, .09, -1.22, 1.51, -1.95);      // pickaxe
  for (let i = 0; i < 7; i++) { box(G, m.dark, .9, .04, .09, -.6, 1.455, 1.6 + i * .17); box(G, m.dark, .9, .04, .09, .6, 1.455, 1.6 + i * .17); }
  for (const s of [-1, 1]) {
    cyl(G, m.dark, .13, .35, s * .8, 1.0, 3.4, 'z', 10);                        // exhaust
    cyl(G, m.shade, .11, .14, s * .95, 1.22, -2.95, 'z', 10); cyl(G, m.glass, .08, .03, s * .95, 1.22, -3.03, 'z', 10);   // headlamps
    rod(G, m.steel, [s * .95, 1.12, -3.05], [s * .95, 1.4, -2.9], .02);
    const hook = mesh(G, new THREE.TorusGeometry(.1, .03, 6, 10), m.dark, s * .7, .8, -3.28); hook.rotation.y = PI / 2;
  }
  cyl(G, m.shade, .36, .07, 0, 1.47, -1.75, 'y', 16); box(G, m.glass, .28, .08, .08, 0, 1.53, -2.05);   // driver's hatch
  rod(G, m.wood, [-1.0, 1.52, .9], [-1.0, 1.52, 2.6], .035); box(G, m.steel, .18, .03, .26, -1.0, 1.52, 2.72);   // shovel

  const yaw = group(G, 0, 1.46, .2);
  cyl(yaw, m.dark, 1.12, .1, 0, .03, 0, 'y', 28);
  slab(yaw, m.camo, [[-.55, -1.45], [.55, -1.45], [1.32, -.5], [1.35, .9], [1.0, 1.55], [-1.0, 1.55], [-1.35, .9], [-1.32, -.5]], .68, .08);
  slab(yaw, m.shade, [[-.45, -1.15], [.45, -1.15], [1.05, -.35], [1.08, .8], [-1.08, .8], [-1.05, -.35]], .06, .8);
  cyl(yaw, m.camo, .36, .24, .55, .95, .3, 'y', 18);                           // commander's cupola
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; box(yaw, m.glass, .15, .07, .05, .55 + Math.sin(a) * .37, 1.0, .3 + Math.cos(a) * .37, 0, a); }
  cyl(yaw, m.shade, .3, .07, .55, 1.1, .3, 'y', 18); rod(yaw, m.dark, [.45, 1.15, .3], [.65, 1.15, .3], .022);
  cyl(yaw, m.shade, .3, .07, -.55, .9, .35, 'y', 18); rod(yaw, m.dark, [-.65, .95, .35], [-.45, .95, .35], .022);
  box(yaw, m.shade, .3, .22, .34, -.6, .96, -.45); box(yaw, m.glass, .24, .12, .03, -.6, .98, -.63);      // gunner's sight
  rod(yaw, m.dark, [.55, 1.1, .02], [.55, 1.35, -.05], .03); box(yaw, m.dark, .14, .14, .4, .55, 1.4, -.1); cyl(yaw, m.dark, .025, .65, .55, 1.42, -.6, 'z', 8);   // roof gun
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) { const t = cyl(yaw, m.dark, .075, .3, s * (1.36 - i * .07), .5 + (i % 2) * .16, -.6 - i * .15, 'z', 8); t.rotation.y = -s * .6; t.rotation.x = -1.2; }   // smoke launchers
    box(yaw, m.shade, .24, .36, .9, s * 1.42, .42, .55); box(yaw, m.dark, .26, .04, .92, s * 1.42, .5, .55);
    for (let i = 0; i < 4; i++) rod(yaw, m.steel, [s * 1.0, .3, 1.55 + .28], [s * (1.0 - i * .25), .72, 1.55 + .28], .018);
    rod(yaw, m.steel, [s * 1.05, .72, 1.55], [s * 1.05, .72, 1.85], .025);
  }
  rod(yaw, m.steel, [-1.05, .72, 1.85], [1.05, .72, 1.85], .025); rod(yaw, m.steel, [-1.05, .34, 1.85], [1.05, .34, 1.85], .025);
  box(yaw, m.wood, .8, .28, .24, -.35, .45, 1.72); cyl(yaw, m.canvas, .15, .7, .55, .45, 1.72, 'x', 12);   // stowage and a rolled tarp
  cyl(yaw, m.canvas, .12, 1.0, 0, .86, 1.3, 'x', 10); for (const k of [-.3, .3]) box(yaw, m.dark, .05, .27, .27, k, .86, 1.3);   // camouflage net, strapped down
  for (const s of [-1, 1]) { box(yaw, m.shade, .3, .18, .22, s * .7, .92, 1.0); box(yaw, m.dark, .12, .03, .04, s * .7, 1.02, 1.0); }   // ammunition boxes
  box(yaw, m.red, .02, .16, .3, -.95, 2.8, 1.6);                                                                  // pennant
  rod(yaw, m.dark, [-.9, .8, 1.3], [-.95, 2.9, 1.45], .012); cyl(yaw, m.dark, .05, .16, -.9, .86, 1.3, 'y', 8);   // aerial

  const pitch = group(yaw, 0, .42, -1.3), slide = group(pitch);
  box(pitch, m.shade, .9, .46, .42, 0, 0, -.12); box(pitch, m.shade, .7, .36, .5, 0, 0, .3); cyl(pitch, m.shade, .26, .6, 0, 0, -.45, 'z', 16);      // (the block behind it is seen when the gun is tipped far down and comes out of the turret)
  box(pitch, m.canvas, .66, .4, .2, 0, 0, -.36); cyl(slide, m.canvas, .23, .34, 0, 0, -.82, 'z', 12, .17);    // canvas cover round the gun
  cyl(slide, m.olive, .15, 1.5, 0, 0, -1.4, 'z', 16);
  cyl(slide, m.olive, .2, .55, 0, 0, -2.4, 'z', 16);                           // fume extractor
  cyl(slide, m.olive, .125, 1.7, 0, 0, -3.45, 'z', 16);
  cyl(slide, m.shade, .16, .26, 0, 0, -4.35, 'z', 16); cyl(slide, m.dark, .09, .02, 0, 0, -4.49, 'z', 12);
  cyl(pitch, m.dark, .035, .5, .34, .05, -.5, 'z', 8);                          // the gun beside the main gun
  return { group: G, refs: { yaw, pitch, slide, muzzles: [spot(slide, 0, 0, -4.55), spot(pitch, .34, .05, -.78)], wheels } };
}

// ── howitzer ───────────────────────────────────────────────────────────
function howitzer() {
  const m = mats(), G = new THREE.Group();
  cyl(G, m.shade, .85, .12, 0, .07, .1, 'y', 20); cyl(G, m.steel, .6, .12, 0, .2, .1, 'y', 20);
  for (const s of [-1, 1]) {
    // long rear trails with their spades, short front outriggers
    rod(G, m.olive, [s * .45, .55, .3], [s * 1.9, .24, 4.1], .13);
    rod(G, m.shade, [s * .2, .42, .5], [s * 1.55, .2, 3.25], .06);
    box(G, m.olive, .72, .5, .12, s * 1.97, .22, 4.28, .35, s * .36, 0);
    box(G, m.steel, .8, .07, .5, s * 1.95, .05, 4.14, 0, s * .36, 0);
    for (let i = 0; i < 4; i++) box(G, m.dark, .12, .28, .1, s * 1.97 + (i - 1.5) * .17, .07, 4.42 - (i - 1.5) * .06 * s);
    rod(G, m.olive, [s * .45, .5, -.2], [s * 1.5, .16, -1.55], .09);
    box(G, m.steel, .55, .08, .55, s * 1.55, .05, -1.62, 0, -s * .65, 0);
    rod(G, m.dark, [s * 1.5, .06, -1.55], [s * 1.5, .5, -1.55], .04);
    // the road wheels, swung up out of the way
    rod(G, m.shade, [s * .5, .55, .55], [s * 1.25, 1.02, 1.05], .08);
    const w = group(G, s * 1.45, 1.05, 1.1); w.rotation.z = s * .12;
    cyl(w, m.rubber, .55, .34, 0, 0, 0, 'x', 20); cyl(w, m.olive, .34, .37, 0, 0, 0, 'x', 16); cyl(w, m.steel, .11, .46, 0, 0, 0, 'x', 10);
    for (let i = 0; i < 18; i++) { const a = i * TAU / 18; box(w, m.rubber, .36, .06, .1, 0, Math.cos(a) * .55, Math.sin(a) * .55, a); }
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; cyl(w, m.steel, .03, .06, s * .2, Math.cos(a) * .22, Math.sin(a) * .22, 'x', 6); }
  }
  const yaw = group(G, 0, .34, .1);
  cyl(yaw, m.olive, .5, .24, 0, .05, 0, 'y', 20);
  for (const s of [-1, 1]) {
    profile(yaw, m.olive, [[-.55, .1], [.75, .1], [.35, 1.25], [-.2, 1.25]], .14, s * .42);
    cyl(yaw, m.steel, .16, .22, s * .46, 1.08, .05, 'x', 14);
    rod(yaw, m.steel, [s * .3, .2, .55], [s * .3, .92, -.45], .055); rod(yaw, m.dark, [s * .3, .2, .55], [s * .3, .55, .1], .08);
  }
  box(yaw, m.shade, .08, .7, .55, -.72, .9, -.5); box(yaw, m.shade, .5, .6, .06, -.85, .95, -.55);        // the layer's shield
  for (const [x, y] of [[-1.02, .72], [-.68, .72], [-1.02, 1.18], [-.68, 1.18]]) cyl(yaw, m.steel, .022, .04, x, y, -.59, 'z', 6);
  const wheel = mesh(yaw, new THREE.TorusGeometry(.22, .025, 6, 18), m.dark, -.68, .82, .25); wheel.rotation.y = PI / 2;
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3; rod(yaw, m.steel, [-.68, .82, .25], [-.68, .82 + Math.cos(a) * .2, .25 + Math.sin(a) * .2], .014); }
  rod(yaw, m.dark, [-.55, .7, .25], [-.68, .82, .25], .03);
  box(yaw, m.dark, .14, .2, .24, -.66, 1.38, .0); cyl(yaw, m.glass, .05, .05, -.66, 1.42, -.14, 'z', 10);

  const pitch = group(yaw, 0, 1.08, .05), slide = group(pitch);
  box(pitch, m.shade, .48, .34, 1.9, 0, -.22, -.35);                            // cradle
  for (const s of [-1, 1]) { cyl(pitch, m.olive, .1, 2.3, s * .17, .2, -.9, 'z', 12); cyl(slide, m.steel, .05, 1.1, s * .17, .2, -2.4, 'z', 10); box(pitch, m.dark, .09, .12, .14, s * .17, .2, -2.05); }
  cyl(pitch, m.olive, .12, 1.6, 0, -.47, -.55, 'z', 12);
  const arc = mesh(pitch, new THREE.TorusGeometry(.65, .045, 5, 20, PI * .55), m.steel, .28, -.1, .3); arc.rotation.set(0, PI / 2, PI * 1.2);
  box(slide, m.steel, .44, .44, .6, 0, 0, .85); box(slide, m.dark, .26, .28, .06, 0, 0, 1.18);
  rod(slide, m.steel, [.22, .05, .95], [.45, -.2, 1.15], .03); cyl(slide, m.red, .05, .1, .46, -.23, 1.17, 'y', 8);
  cyl(slide, m.olive, .21, 1.1, 0, 0, .05, 'z', 18);
  cyl(slide, m.olive, .165, 1.6, 0, 0, -1.3, 'z', 18, .15);
  cyl(slide, m.olive, .14, 2.4, 0, 0, -3.3, 'z', 18, .12);
  cyl(slide, m.shade, .17, .18, 0, 0, -4.55, 'z', 16);
  for (const z of [-4.78, -5.08]) box(slide, m.shade, .58, .26, .14, 0, 0, z);  // muzzle brake
  cyl(slide, m.shade, .16, .5, 0, 0, -4.93, 'z', 14); cyl(slide, m.dark, .1, .02, 0, 0, -5.19, 'z', 12);

  // ready rounds and crates
  for (let i = 0; i < 6; i++) shell(G, -2.15 - (i % 2) * .24, 0, .9 + i * .24, .1, .85);
  crate(G, 2.3, 0, 1.6, .5, .36, 1.1, .2); crate(G, 2.35, .36, 1.55, .5, .36, 1.1, -.05); crate(G, 2.95, 0, 1.4, .5, .36, 1.1, .5);
  return { group: G, refs: { yaw, pitch, slide, muzzles: [spot(slide, 0, 0, -5.25)] } };
}

// ── quad anti-aircraft gun ─────────────────────────────────────────────
function aagun() {
  const m = mats(), G = new THREE.Group();
  for (const a of [PI / 4, -PI / 4, PI * .75, -PI * .75]) {
    const x = Math.sin(a) * 1.9, z = Math.cos(a) * 1.9;
    rod(G, m.olive, [0, .4, 0], [x, .28, z], .12);
    cyl(G, m.steel, .06, .34, x, .2, z, 'y', 8); cyl(G, m.shade, .3, .07, x, .04, z, 'y', 14);
    cyl(G, m.dark, .11, .09, x, .42, z, 'y', 8); rod(G, m.steel, [x - .18, .46, z], [x + .18, .46, z], .02);
  }
  cyl(G, m.shade, .7, .3, 0, .42, 0, 'y', 20); cyl(G, m.steel, .78, .08, 0, .6, 0, 'y', 24);
  for (let i = 0; i < 16; i++) { const a = i * TAU / 16; cyl(G, m.dark, .03, .04, Math.sin(a) * .7, .66, Math.cos(a) * .7, 'y', 6); }
  const yaw = group(G, 0, .66, 0);
  cyl(yaw, m.olive, .66, .16, 0, .08, 0, 'y', 20);
  for (const s of [-1, 1]) {
    profile(yaw, m.olive, [[-.45, .1], [.6, .1], [.3, 1.25], [-.25, 1.25]], .1, s * .4);
    cyl(yaw, m.steel, .14, .16, s * .46, 1.05, 0, 'x', 12);
    box(yaw, m.shade, .62, .95, .07, s * .92, .78, -.62, 0, s * .28, 0);        // shields either side of the guns
    box(yaw, m.olive, .6, .16, .09, s * .92, 1.32, -.62, -.3, s * .28, 0);
    for (const y of [.45, 1.1]) for (const d of [-.22, .22]) cyl(yaw, m.steel, .022, .03, s * .92 + d, y, -.67 + s * d * .28, 'z', 6);
    const w = mesh(yaw, new THREE.TorusGeometry(.17, .022, 6, 16), m.dark, s * .58, .7, .35); w.rotation.y = PI / 2;
    rod(yaw, m.steel, [s * .5, .7, .35], [s * .7, .7, .35], .02); rod(yaw, m.dark, [s * .7, .87, .35], [s * .78, .87, .35], .028);
    box(yaw, m.steel, .16, .03, .24, s * .24, .28, -.15, .3);                    // footrests
    rod(yaw, m.olive, [s * .2, .1, .5], [s * .2, .28, -.15], .03);
  }
  box(yaw, m.shade, .46, .09, .46, 0, .48, .72); box(yaw, m.shade, .46, .55, .08, 0, .78, .97, .12);   // gunner's seat
  rod(yaw, m.olive, [0, .1, .45], [0, .46, .72], .05);
  rod(yaw, m.olive, [.62, .1, .5], [.85, 1.75, .62], .045);
  const radar = group(yaw, .85, 1.85, .62);
  const dish = mesh(radar, new THREE.SphereGeometry(.38, 18, 8, 0, TAU, 0, PI * .28), m.olive, 0, 0, .34); dish.rotation.x = -PI / 2;
  rod(radar, m.dark, [0, 0, -.04], [0, 0, -.3], .018); box(radar, m.dark, .08, .08, .06, 0, 0, -.31);

  const pitch = group(yaw, 0, 1.05, 0), slide = group(pitch), muzzles = [];
  cyl(pitch, m.dark, .07, 1.15, 0, 0, 0, 'x', 10);
  for (const s of [-1, 1]) {
    for (const y of [-.14, .16]) {
      box(pitch, m.olive, .17, .2, .78, s * .22, y, .08); box(pitch, m.dark, .19, .05, .3, s * .22, y + .12, .18);
      cyl(slide, m.dark, .036, 1.5, s * .22, y, -1.05, 'z', 10);
      cyl(slide, m.steel, .052, .55, s * .22, y, -.55, 'z', 10);
      for (let i = 0; i < 4; i++) cyl(slide, m.dark, .062, .025, s * .22, y, -.36 - i * .11, 'z', 10);
      cyl(slide, m.steel, .055, .18, s * .22, y, -1.86, 'z', 10, .042);
      muzzles.push(spot(slide, s * .22, y, -1.98));
      cyl(pitch, m.shade, .17, .16, s * .45, y, .12, 'x', 16); cyl(pitch, m.dark, .06, .18, s * .46, y, .12, 'x', 10);   // drum magazines
    }
  }
  rod(pitch, m.steel, [0, .1, .1], [0, .52, .1], .02);
  const ring = mesh(pitch, new THREE.TorusGeometry(.13, .012, 5, 20), m.dark, 0, .52, -.4);
  mesh(pitch, new THREE.TorusGeometry(.06, .008, 5, 14), m.dark, 0, .52, -.4);
  rod(pitch, m.dark, [-.13, .52, -.4], [.13, .52, -.4], .006); rod(pitch, m.dark, [0, .39, -.4], [0, .65, -.4], .006);
  rod(pitch, m.steel, [0, .1, .1], [0, ring.position.y - .13, -.4], .016);
  for (let i = 0; i < 5; i++) crate(G, -2.1 + (i % 2) * .08, Math.floor(i / 2) * .26, .2 + (i % 2) * .5 - i * .05, .55, .26, .4, .15 * i);
  return { group: G, refs: { yaw, pitch, slide, muzzles, radar } };
}

// ── machine gun nest ───────────────────────────────────────────────────
function mgnest() {
  const m = mats(), G = new THREE.Group();
  // sandbags on three sides; the back is open
  [[0, -1.35, 3.2, .55, 1.05], [-1.35, -.2, .55, 1.75, .95], [1.35, -.2, .55, 1.75, .95]].forEach(([x, z, w, d, h], i) => {
    const bags = window.PVP_BUNKER.sandbags(w, d, h, 71 + i), drop = [];
    bags.traverse(o => { if (!o.isMesh) return; if (o.userData.lod === 'coarse') drop.push(o); else o.userData = {}; });
    for (const o of drop) o.parent.remove(o);
    bags.position.set(x, 0, z); G.add(bags);
  });
  for (const a of [0, PI * .72, -PI * .72]) { const x = Math.sin(a) * .7, z = -Math.cos(a) * .7 - .3; rod(G, m.dark, [0, 1.0, -.3], [x, .04, z], .035); cyl(G, m.steel, .08, .03, x, .03, z, 'y', 8); }
  cyl(G, m.steel, .06, .3, 0, 1.1, -.3, 'y', 10);
  crate(G, .75, 0, .2, .4, .28, .6, .3); crate(G, -.8, 0, .5, .4, .28, .6, -.4);
  for (let i = 0; i < 14; i++) cyl(G, m.brass, .016, .09, .25 + ((i * 37) % 11) / 30, .02, -.2 + ((i * 23) % 13) / 18, i % 2 ? 'x' : 'z', 6);
  const yaw = group(G, 0, 1.32, -.3);
  return { group: G, refs: { yaw, pitch: null, slide: null, muzzles: [] } };       // vehicles.js mounts whichever gun it was dealt
}

const kits = { tank, howitzer, aagun, mgnest };
return { build: kind => kits[kind](), mats };
})();
