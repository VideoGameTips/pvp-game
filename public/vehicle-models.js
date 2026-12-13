// Vehicle models for the drivable vehicles (public/vehicles.js): the jeep, the transport helicopter, the attack helicopter and the
// fighter jet. Each block is self-contained; a model is built the first time it is wanted. Forward is -z, the ground is y = 0.
window.PVP_VEHICLE_MODELS = (() => {
'use strict';
const kits = {};
kits.jeep = () => {
const R = (a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(1941);
const rr = (a, b) => a + R() * (b - a), PI = Math.PI;
// ── materials ──────────────────────────────────────────────────────────
function paintTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(${R() < .5 ? '60,60,40' : '255,255,230'},${rr(.015, .06)})`; x.fillRect(R() * 256, R() * 256, rr(2, 14), rr(1, 4)); }
  for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(200,200,170,${rr(.12, .35)})`; x.lineWidth = rr(.5, 1.4); x.beginPath(); const sx = R() * 256, sy = R() * 256; x.moveTo(sx, sy); x.lineTo(sx + rr(-26, 26), sy + rr(-10, 10)); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const PT = paintTex();
const paint = new THREE.MeshStandardMaterial({ color: 0x5b6538, map: PT, roughness: .72, metalness: .15 });
const paintDk = new THREE.MeshStandardMaterial({ color: 0x3f4727, map: PT, roughness: .85, metalness: .1 });
paint.userData.paint = paintDk.userData.paint = true;   // (the parts vehicles.js may repaint in camouflage)
const steel = new THREE.MeshStandardMaterial({ color: 0x6a6f74, roughness: .45, metalness: .85 });
const black = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .7, metalness: .3 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x1b1b1c, roughness: .95 });
const glass = new THREE.MeshPhysicalMaterial({ color: 0xa9c9c8, roughness: .05, metalness: 0, transparent: true, opacity: .32, side: THREE.DoubleSide });
const canvasM = new THREE.MeshStandardMaterial({ color: 0x9a936a, roughness: 1, side: THREE.DoubleSide });
const seatM = new THREE.MeshStandardMaterial({ color: 0x4e5430, roughness: 1 });
const lampM = new THREE.MeshStandardMaterial({ color: 0xfff2c0, emissive: 0xffe9a0, emissiveIntensity: .5, roughness: .1, metalness: .1 });
const jerry = new THREE.MeshStandardMaterial({ color: 0x5f6b2e, roughness: .6, metalness: .2 });
const starTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 130); x.fillStyle = 'rgba(240,238,225,.93)'; x.beginPath();
  for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, r = i % 2 ? 50 : 118; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill();
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(0,0,0,${rr(.03, .22)})`; x.fillRect(rr(-128, 128), rr(-128, 128), rr(1, 8), rr(1, 3)); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const starM = new THREE.MeshStandardMaterial({ map: starTex, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 });

// ── helpers ────────────────────────────────────────────────────────────
function mesh(parent, geo, mat, x = 0, y = 0, z = 0, rot = null, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }
function box(parent, mat, sx, sy, sz, x, y, z, rot) { return mesh(parent, new THREE.BoxGeometry(sx, sy, sz), mat, x, y, z, rot); }
function cyl(parent, mat, r, h, x, y, z, rot, seg = 14) { return mesh(parent, new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z, rot); }
// a flat plate cut from a side-view outline: the outline's x is the jeep's z, its y is up; thick across the jeep
function plate(parent, mat, shape, thick, x) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelThickness: .004, bevelSize: .004, bevelSegments: 1, curveSegments: 18 });
  g.rotateY(-PI / 2); g.translate(thick / 2, 0, 0); return mesh(parent, g, mat, x, 0, 0);
}

// ── a wheel: rounded tyre with tread, steel disc wheel, lug nuts, hub cap ──
function wheel() {
  const g = new THREE.Group();
  const prof = [[.2, -.085], [.27, -.093], [.34, -.09], [.372, -.07], [.384, -.04], [.388, 0], [.384, .04], [.372, .07], [.34, .09], [.27, .093], [.2, .085]].map(([r, y]) => new THREE.Vector2(r, y));
  const tyre = new THREE.Mesh(new THREE.LatheGeometry(prof, 36), rubber); tyre.rotation.z = PI / 2; tyre.castShadow = true; g.add(tyre);
  const lug = new THREE.BoxGeometry(.062, .028, .036), inst = new THREE.InstancedMesh(lug, rubber, 72), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  let n = 0;
  for (let i = 0; i < 36; i++) for (const side of [-1, 1]) {                                     // a chevron of lugs round the tread
    const a = i / 36 * PI * 2 + (side > 0 ? .04 : 0);
    p.set(side * .042, Math.cos(a) * .392, Math.sin(a) * .392); e.set(-a + PI / 2 * 0 + 0, 0, 0); e.set(a - PI / 2, 0, 0);
    q.setFromEuler(new THREE.Euler(a - PI / 2, 0, -side * .5, 'XYZ')); M.compose(p, q, s); inst.setMatrixAt(n++, M);
  }
  inst.castShadow = true; g.add(inst);
  cyl(g, paint, .215, .1, 0, 0, 0, [0, 0, PI / 2], 28);                                           // the rim barrel
  const dish = cyl(g, paint, .17, .03, .06, 0, 0, [0, 0, PI / 2], 28); const dish2 = cyl(g, paintDk, .17, .03, -.06, 0, 0, [0, 0, PI / 2], 28);
  cyl(g, steel, .055, .05, .095, 0, 0, [0, 0, PI / 2], 16); cyl(g, steel, .055, .05, -.095, 0, 0, [0, 0, PI / 2], 16);
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; for (const sx of [-1, 1]) cyl(g, black, .016, .02, sx * .085, Math.cos(a) * .09, Math.sin(a) * .09, [0, 0, PI / 2], 6); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; for (const sx of [-1, 1]) cyl(g, steel, .012, .014, sx * .07, Math.cos(a) * .12, Math.sin(a) * .12, [0, 0, PI / 2], 6); }
  return g;
}

// ── the whole jeep ─────────────────────────────────────────────────────
const FZ = -.98, RZ = 1.05, WY = .38, TX = .61;       // front axle, rear axle, wheel-centre height, half the track
function buildJeep() {
  const J = new THREE.Group(), refs = { wheels: [], steer: [] };

  // wheels
  for (const [z, front] of [[FZ, true], [RZ, false]]) for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * TX, WY, z); const w = wheel(); if (sx < 0) w.rotation.y = PI; pivot.add(w); J.add(pivot); refs.wheels.push(w); if (front) refs.steer.push(pivot);
  }
  // chassis: two frame rails, cross members, axles, diffs, leaf springs, shocks, driveshafts, tank, muffler
  for (const sx of [-1, 1]) {
    box(J, black, .07, .09, 3.0, sx * .4, .37, .08);
    for (const z of [FZ, RZ]) {
      const leaf = new THREE.Group(); leaf.position.set(sx * .43, .3, z); J.add(leaf);
      for (let i = 0; i < 5; i++) box(leaf, black, .06, .012, .9 - i * .14, 0, -.011 * i + (i ? 0 : .01), 0, [0, 0, 0]);
      cyl(J, black, .02, .22, sx * .5, .24, z + (z < 0 ? .22 : -.22), [0, 0, .14 * sx], 8);       // shock absorber
    }
  }
  for (const z of [-1.3, -.2, .6, 1.5]) box(J, black, .8, .06, .07, 0, .36, z);
  for (const z of [FZ, RZ]) {
    cyl(J, black, .042, 1.22, 0, WY, z, [0, 0, PI / 2], 10);
    const d = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), black); d.scale.set(1, .95, 1.1); d.position.set(z < 0 ? .04 : -.04, WY - .02, z); d.castShadow = true; J.add(d);
  }
  cyl(J, black, .03, .95, 0, .33, -.5, [PI / 2, 0, 0], 8); cyl(J, black, .03, .9, 0, .33, .55, [PI / 2, 0, 0], 8);
  box(J, black, .46, .12, .6, 0, .3, .2);                                                         // the transfer case
  box(J, paintDk, .5, .2, .42, -.1, .31, 1.38);                                                   // the fuel tank under the back seat
  cyl(J, steel, .06, .55, .36, .27, .8, [PI / 2, 0, 0], 12); cyl(J, steel, .022, .9, .36, .27, 1.55, [PI / 2, .08, 0], 8);    // exhaust

  // the tub: floor, transmission hump, side panels with the scooped door cut-outs and the rear wheel arches, tail, cowl
  box(J, paintDk, 1.52, .03, 2.28, 0, .435, .5); box(J, paintDk, .42, .12, 1.0, 0, .5, -.1);
  const side = new THREE.Shape();
  side.moveTo(-.72, .4); side.lineTo(RZ - .43, .4);
  side.absarc(RZ, WY, .43, PI - .05, .05, true);
  side.lineTo(1.62, .4); side.lineTo(1.62, .89); side.lineTo(.62, .89); side.bezierCurveTo(.45, .89, .42, .74, .26, .74); side.lineTo(-.12, .74);
  side.bezierCurveTo(-.3, .74, -.32, .95, -.48, .95); side.lineTo(-.72, .95); side.closePath();
  for (const sx of [-1, 1]) plate(J, paint, side, .03, sx * .765);
  box(J, paint, 1.52, .5, .035, 0, .66, 1.625);                                                   // the tail panel
  box(J, paintDk, 1.5, .1, .04, 0, .43, 1.6);
  box(J, paint, 1.5, .3, .22, 0, .83, -.61); box(J, paint, 1.5, .04, .24, 0, .985, -.62, [0, 0, 0]);   // the cowl
  box(J, black, 1.2, .22, .03, 0, .82, -.49);                                                     // the dash
  for (const sx of [-1, 1]) {                                                                     // wheel tubs inside the back: an inner wall and a shelf over each tyre
    box(J, paintDk, .03, .46, .96, sx * .49, .65, RZ); box(J, paintDk, .29, .03, .96, sx * .63, .86, RZ);
  }
  // fenders: skirt with the arch, flat top, inner wall; round headlights in the nose
  const fz0 = -1.52, fz1 = -.45, ey = .5, ec = WY, er = .43, dz = Math.sqrt(er * er - (ey - ec) ** 2), fs = new THREE.Shape();
  fs.moveTo(fz0, ey); fs.lineTo(fz0, .87); fs.lineTo(fz1, .87); fs.lineTo(fz1, ey); fs.lineTo(FZ + dz, ey); fs.absarc(FZ, ec, er, Math.atan2(ey - ec, dz), PI - Math.atan2(ey - ec, dz), false); fs.lineTo(fz0, ey);
  for (const sx of [-1, 1]) {
    plate(J, paint, fs, .03, sx * .775); plate(J, paintDk, fs, .025, sx * .47);
    box(J, paint, .31, .03, fz1 - fz0, sx * .62, .87, (fz0 + fz1) / 2);
    const hl = new THREE.Group(); hl.position.set(sx * .56, .74, -1.5); J.add(hl);
    cyl(hl, steel, .095, .14, 0, 0, .04, [PI / 2, 0, 0], 22); mesh(hl, new THREE.TorusGeometry(.096, .011, 8, 24), steel, 0, 0, -.03);
    mesh(hl, new THREE.CircleGeometry(.085, 22), lampM, 0, 0, -.034, [0, PI, 0]);
    box(J, black, .09, .035, .03, sx * .72, .8, -1.5); box(J, black, .09, .03, .06, sx * .54, .82, -1.54);
  }
  // nose: the nine-slot grille, hood, star, latches
  box(J, black, .86, .4, .04, 0, .66, -1.47);
  for (let i = 0; i < 10; i++) box(J, paint, .036, .4, .03, -.405 + i * .09, .66, -1.505);
  box(J, paint, .94, .06, .05, 0, .89, -1.5); box(J, paint, .94, .06, .05, 0, .44, -1.5);
  box(J, paint, .94, .026, .77, 0, .905, -1.09); box(J, paintDk, .04, .012, .74, 0, .925, -1.09);
  for (const sx of [-1, 1]) { box(J, paint, .026, .1, .72, sx * .47, .85, -1.09); box(J, black, .05, .05, .02, sx * .36, .91, -1.47); }
  mesh(J, new THREE.PlaneGeometry(.4, .4), starM, 0, .921, -1.1, [-PI / 2, 0, 0], false);
  // bumper (a steel channel), tow shackles, rear pintle and bumperettes
  box(J, paint, 1.6, .12, .05, 0, .42, -1.64); box(J, paintDk, 1.6, .05, .06, 0, .44, -1.62);
  for (const sx of [-1, 1]) { mesh(J, new THREE.TorusGeometry(.04, .01, 6, 14), steel, sx * .32, .39, -1.67, [0, 0, 0]); box(J, paintDk, .16, .12, .12, sx * .72, .43, 1.66); }
  box(J, steel, .08, .08, .1, 0, .42, 1.68); mesh(J, new THREE.TorusGeometry(.045, .012, 6, 14, PI * 1.5), steel, 0, .5, 1.74, [PI / 2, 0, 0]);
  // tail lamps, spare tyre on the back, a jerrycan on a bracket
  for (const sx of [-1, 1]) box(J, black, .08, .06, .03, sx * .62, .76, 1.65);
  const spare = wheel(); spare.rotation.set(0, PI / 2, 0); spare.position.set(-.37, .86, 1.745); spare.scale.setScalar(.93); J.add(spare);
  const can = new THREE.Group(); can.position.set(.45, .8, 1.72); J.add(can);
  box(can, jerry, .34, .46, .15, 0, 0, 0); box(can, jerry, .3, .03, .14, 0, .245, 0); mesh(can, new THREE.TorusGeometry(.06, .012, 6, 12, PI), jerry, -.06, .255, 0, [0, 0, 0]); cyl(can, black, .03, .04, .09, .255, .0, [0, 0, 0], 10);
  box(can, paintDk, .3, .02, .01, 0, 0, .082, [0, 0, .85]); box(can, paintDk, .3, .02, .01, 0, 0, .082, [0, 0, -.85]); box(can, paintDk, .32, .02, .01, 0, .12, .081); box(can, paintDk, .32, .02, .01, 0, -.12, .081);
  box(J, steel, .06, .04, .08, .45, .62, 1.65); box(J, steel, .03, .46, .02, .45, .78, 1.655);

  // seats, steering wheel, gear levers, pedals
  for (const sx of [-1, 1]) {
    box(J, seatM, .54, .11, .42, sx * .37, .6, -.06); box(J, seatM, .54, .36, .09, sx * .37, .83, .13, [-.12, 0, 0]);
    box(J, paintDk, .5, .12, .38, sx * .37, .52, -.06);
  }
  box(J, seatM, 1.4, .1, .4, 0, .6, .4); box(J, seatM, 1.4, .34, .09, 0, .8, .6, [-.1, 0, 0]); box(J, paintDk, 1.4, .1, .36, 0, .52, .4);
  const col = new THREE.Group(); col.position.set(-.37, .86, -.46); col.rotation.x = -.85; J.add(col);
  cyl(col, black, .018, .5, 0, 0, 0, null, 8); mesh(col, new THREE.TorusGeometry(.17, .017, 8, 26), black, 0, .27, 0, [PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) box(col, black, .015, .012, .34, 0, .27, 0, [0, 0, i * PI / 3 + PI / 6]).rotation.set(PI / 2 * 0, 0, 0);
  for (let i = 0; i < 3; i++) { const sp = box(col, black, .02, .012, .34, 0, .27, 0); sp.rotation.set(0, i * PI / 3, 0); }
  for (const [x, z] of [[-.1, -.2], [.07, -.18]]) { cyl(J, black, .012, .3, x, .66, z, [-.35, 0, 0], 6); mesh(J, new THREE.SphereGeometry(.026, 8, 6), black, x, .8, z - .05); }
  for (const x of [-.52, -.4, -.25]) box(J, black, .06, .015, .08, x, .5, -.42, [.4, 0, 0]);
  for (let i = 0; i < 2; i++) { cyl(J, steel, .05, .02, -.52 + i * .2, .84, -.485, [PI / 2, 0, 0], 20); cyl(J, black, .042, .022, -.52 + i * .2, .84, -.488, [PI / 2, 0, 0], 20); }
  // windshield: two-piece frame and glass, leaning back a little, hinged on the cowl so it can lie down
  const ws = new THREE.Group(); ws.position.set(0, 1.0, -.5); ws.rotation.x = .2; J.add(ws); refs.windshield = ws;
  for (const sx of [-1, 1]) { box(ws, paintDk, .045, .36, .04, sx * .71, .18, 0); box(ws, steel, .08, .04, .06, sx * .65, .01, 0); }
  box(ws, paintDk, 1.46, .05, .045, 0, .365, 0); box(ws, paintDk, 1.46, .035, .045, 0, .02, 0); box(ws, paintDk, .05, .33, .045, 0, .19, 0);
  for (const sx of [-1, 1]) mesh(ws, new THREE.PlaneGeometry(.64, .29), glass, sx * .35, .19, .0, null, false);
  for (const sx of [-1, 1]) { box(ws, black, .012, .012, .02, sx * .3, .05, -.04); box(ws, black, .012, .26, .008, sx * .3 + .02, .17, -.035, [0, 0, -.55 * sx + .1]); }
  mesh(J, new THREE.BoxGeometry(.12, .06, .04), black, -.3, .81, -.5);

  // the canvas top: a crowned sheet over three bows
  const top = new THREE.Group(); J.add(top); refs.top = top;
  const rf = (z) => 1.36 + Math.min(1, Math.max(0, (z + .45) / .9)) * .3 - Math.max(0, z - 1.1) * .26;                  // the roof line along the jeep
  const sheet = new THREE.PlaneGeometry(1.6, 2.25, 14, 22); sheet.rotateX(-PI / 2); const pos = sheet.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i) + .68; pos.setY(i, rf(z) - .1 * (x / .8) ** 2 + (x / .8) ** 4 * .02 - ((Math.abs(x) > .78) ? .0 : 0)); pos.setZ(i, z); }
  sheet.computeVertexNormals(); mesh(top, sheet, canvasM, 0, 0, 0);
  for (const sx of [-1, 1]) { const fl = new THREE.PlaneGeometry(2.25, .17, 22, 1); fl.rotateY(PI / 2); const q = fl.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getZ(i) + .68; q.setZ(i, z); const hi = q.getY(i) > 0; q.setY(i, hi ? rf(z) - .1 - .0 : rf(z) - .1 - .17 + Math.sin(z * 9) * .006); q.setX(i, sx * (hi ? .78 : .8)); } fl.computeVertexNormals(); mesh(top, fl, canvasM, 0, 0, 0); }
  const back = new THREE.PlaneGeometry(1.52, .38, 1, 1); mesh(top, back, canvasM, 0, rf(1.8) - .08 - .13, 1.8 - .05, [-.15, 0, 0]);
  for (const z of [-.42, .45, 1.2, 1.78]) {                                                                                          // bows
    const pts = [[.78, .89], [.78, rf(z) - .22], [.62, rf(z) - .13], [.3, rf(z) - .105], [0, rf(z) - .1], [-.3, rf(z) - .105], [-.62, rf(z) - .13], [-.78, rf(z) - .22], [-.78, .89]].map(([x, y]) => new THREE.Vector3(x, y - .005, z));
    mesh(top, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, .014, 6), steel, 0, 0, 0);
  }
  return { J, refs };
}
return () => { const made = buildJeep(); return { group: made.J, refs: made.refs }; };
};
kits.heli = () => {
const R = (a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(1958);
const rr = (a, b) => a + R() * (b - a), PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// ── materials and helpers ──────────────────────────────────────────────
const LIVERIES = {
  Army:   { base: 0x4c5632, low: 0x30371f, band: null, tip: 0xd8c23a, name: 'Army' },
  Rescue: { base: 0xf1f1ee, low: 0xd8352b, band: 0xd8352b, tip: 0xd8352b, name: 'Rescue' },
  Civil:  { base: 0xf1f1ee, low: 0x1f4f9e, band: 0x1f4f9e, tip: 0xe6b422, name: 'Civil' },
};
let livery = 'Army';
const steel = new THREE.MeshStandardMaterial({ color: 0x6a6f74, roughness: .4, metalness: .85 });
const dark = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: .6, metalness: .4 });
const blade = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: .55, metalness: .2 });
const glassM = new THREE.MeshPhysicalMaterial({ color: 0x4f6e78, roughness: .04, metalness: .1, transparent: true, opacity: .42, side: THREE.DoubleSide });
const seatM = new THREE.MeshStandardMaterial({ color: 0x3c3f33, roughness: 1 });
const trimM = new THREE.MeshStandardMaterial({ color: 0x2a2c2f, roughness: .8, metalness: .2 });
const bodyDS = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .25 });
bodyDS.userData.paint = true;
const insideM = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: .9, side: THREE.BackSide });
const bodyMats = [];    // panel materials whose stripe texture changes with the livery
function panelTex(L) {
  const c = document.createElement('canvas'); c.width = 8; c.height = 256; const x = c.getContext('2d'), hex = v => '#' + v.toString(16).padStart(6, '0');
  x.fillStyle = hex(L.base); x.fillRect(0, 0, 8, 256);
  if (L.band) { x.fillStyle = hex(L.band); x.fillRect(0, 256 * (1 - .24), 8, 256 * .12); }
  x.fillStyle = hex(L.low); x.fillRect(0, 256 - 14, 8, 14);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const panelTexs = {}; for (const k in LIVERIES) panelTexs[k] = panelTex(LIVERIES[k]);
function panelMat() { const m = new THREE.MeshStandardMaterial({ map: panelTexs[livery], roughness: .45, metalness: .25 }); m.userData.paint = true; bodyMats.push(m); return m; }
function mesh(parent, geo, mat, x = 0, y = 0, z = 0, rot = null, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }
const box = (p, mat, sx, sy, sz, x, y, z, rot) => mesh(p, new THREE.BoxGeometry(sx, sy, sz), mat, x, y, z, rot);
const cyl = (p, mat, r, h, x, y, z, rot, seg = 14, r2) => mesh(p, new THREE.CylinderGeometry(r2 ?? r, r, h, seg), mat, x, y, z, rot);

// livery colour of a point on a body shell: lower belly, a stripe round the doors, the rest
function bodyColor(y, L) {
  const c = new THREE.Color();
  if (y < .98) return c.setHex(L.low);
  if (L.band && y > 1.12 && y < 1.34) return c.setHex(L.band);
  return c.setHex(L.base);
}
// a smooth hull lofted through cross-sections (superellipse rings), split into a painted shell and glass panels
function loft(stations, seg, isGlass) {
  const pos = [], idx = [];
  stations.forEach(s => {
    for (let j = 0; j < seg; j++) {
      const th = j / seg * TAU, c = Math.cos(th), sn = Math.sin(th), e = 2 / (s.n || 2.4);
      pos.push((s.cx || 0) + s.hw * Math.sign(c) * Math.abs(c) ** e, (s.yb + s.yt) / 2 + (s.yt - s.yb) / 2 * Math.sign(sn) * Math.abs(sn) ** e, s.z);
    }
  });
  const nS = stations.length;
  for (let i = 0; i < nS - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = (i + 1) * seg + j, d = (i + 1) * seg + (j + 1) % seg; idx.push(a, b, c, b, d, c); }
  const addCap = (st, front) => { const s = stations[st], k = pos.length / 3; pos.push(s.cx || 0, (s.yb + s.yt) / 2, s.z); for (let j = 0; j < seg; j++) { const a = st * seg + j, b = st * seg + (j + 1) % seg; if (front) idx.push(k, b, a); else idx.push(k, a, b); } };
  addCap(0, true); addCap(nS - 1, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const ni = g.toNonIndexed(), P = ni.attributes.position, N = ni.attributes.normal;
  const body = { p: [], n: [] }, gl = { p: [], n: [] };
  for (let f = 0; f < P.count; f += 3) {
    const t = f / 3; let isG = false;
    if (isGlass && t < (nS - 1) * seg * 2) {                                                  // classify whole quads, so the window edge follows the rings and stays clean
      const q = t >> 1, si = Math.floor(q / seg), jj = q % seg, u = Math.asin(Math.sin((jj + .5) / seg * TAU));
      isG = si >= 1 && ((u > .3 && u < 1.12) || (si <= 2 && u < -.25 && u > -.95));
    }
    const tgt = isG ? gl : body; for (let k = 0; k < 3; k++) { tgt.p.push(P.getX(f + k), P.getY(f + k), P.getZ(f + k)); tgt.n.push(N.getX(f + k), N.getY(f + k), N.getZ(f + k)); }
  }
  const mk = t => { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(t.n, 3)); return geo; };
  const bg = mk(body), col = new Float32Array(bg.attributes.position.count * 3); bg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return { body: bg, glass: gl.p.length ? mk(gl) : null };
}
const paintables = [];
function paintShell(geo) { const p = geo.attributes.position, c = geo.attributes.color; for (let i = 0; i < p.count; i++) { const k = bodyColor(p.getY(i), LIVERIES[livery]); c.setXYZ(i, k.r, k.g, k.b); } c.needsUpdate = true; }
function addShell(parent, stations, seg, isGlass) {
  const { body, glass } = loft(stations, seg, isGlass); paintables.push(body); paintShell(body);
  const m = mesh(parent, body, bodyDS, 0, 0, 0); mesh(parent, body, insideM, 0, 0, 0, null, false); if (glass) mesh(parent, glass, glassM, 0, 0, 0, null, false); return m;
}

// ── the helicopter ─────────────────────────────────────────────────────
function buildHeli() {
  const H = new THREE.Group(), refs = { };
  const fus = new THREE.Group(); H.add(fus); refs.fus = fus;

  // cockpit shell (glass panels split out of it) and a roof, a cabin belly, and the tail with its boom
  addShell(fus, [
    { z: -4.0, yb: .98, yt: 1.18, hw: .14, n: 2 }, { z: -3.75, yb: .84, yt: 1.45, hw: .46, n: 2.2 }, { z: -3.4, yb: .74, yt: 1.88, hw: .8, n: 2.3 },
    { z: -2.9, yb: .66, yt: 2.16, hw: 1.04, n: 2.5 }, { z: -2.3, yb: .62, yt: 2.36, hw: 1.17, n: 2.8 }, { z: -1.7, yb: .6, yt: 2.5, hw: 1.24, n: 3 }], 48, true);
  addShell(fus, [{ z: -1.7, yb: 2.36, yt: 2.52, hw: 1.0, n: 3.4 }, { z: 0, yb: 2.42, yt: 2.64, hw: 1.0, n: 3.4 }, { z: 1.9, yb: 2.44, yt: 2.72, hw: .98, n: 3.2 }], 28, false);
  addShell(fus, [{ z: -1.7, yb: .58, yt: .98, hw: 1.22, n: 3.2 }, { z: 0, yb: .56, yt: .98, hw: 1.24, n: 3.2 }, { z: 1.9, yb: .6, yt: .98, hw: 1.2, n: 3.2 }], 28, false);
  const tail = [{ z: 1.9, yb: .6, yt: 2.72, hw: 1.2, n: 3 }, { z: 2.5, yb: .78, yt: 2.98, hw: 1.02, n: 2.8 }, { z: 3.2, yb: 1.12, yt: 2.9, hw: .74, n: 2.5 },
    { z: 4.3, yb: 1.62, yt: 2.66, hw: .46, n: 2.3 }, { z: 6.0, yb: 1.88, yt: 2.62, hw: .3, n: 2.2 }, { z: 7.6, yb: 2.02, yt: 2.62, hw: .2, n: 2.1 }, { z: 8.3, yb: 2.1, yt: 2.58, hw: .13, n: 2 }];
  addShell(fus, tail, 28, false);

  // the cabin: side walls with an opening each side, sliding doors, floor, roof beams
  const wallH = 1.5, slant = .155;
  const wall = (sx, z0, z1, win) => {
    const g = new THREE.Group(); g.position.set(sx * 1.13, .98 + wallH / 2, (z0 + z1) / 2); g.rotation.z = sx * slant; fus.add(g);
    const len = z1 - z0; mesh(g, new THREE.BoxGeometry(.06, wallH, len), panelMat(), 0, 0, 0);
    if (win) box(g, glassM, .07, .5, len - .24, sx * .005, .3, 0).castShadow = false;
    return g;
  };
  const doors = [];
  for (const sx of [-1, 1]) {
    wall(sx, -1.7, -.95, true); wall(sx, .75, 1.9, true);
    const d = new THREE.Group(); d.position.set(sx * 1.2, .98 + wallH / 2, -.1); d.rotation.z = sx * slant; fus.add(d);
    const dg = new THREE.Group(); d.add(dg); mesh(dg, new THREE.BoxGeometry(.06, wallH - .04, 1.7), panelMat(), 0, 0, 0);
    box(dg, glassM, .07, .5, 1.3, sx * .004, .3, 0).castShadow = false;
    box(dg, trimM, .05, .06, 1.72, sx * .02, .66, 0); box(dg, trimM, .05, .06, 1.72, sx * .02, -.7, 0);        // rails
    box(dg, steel, .05, .07, .22, sx * .04, -.05, .62);                                                              // handle
    doors.push({ g: dg, sx });
  }
  refs.doors = doors;
  box(fus, panelMat(), 2.2, .06, 3.6, 0, .93, .1);                                                                   // the cabin floor
  const roofBeam = (z) => box(fus, trimM, 1.9, .07, .1, 0, 2.36, z);
  for (const z of [-1.2, -.3, .6, 1.5]) roofBeam(z);

  // interior: bench seat facing forward at the back, crew seats and controls in the cockpit
  const bench = new THREE.Group(); bench.position.set(0, .98, 1.55); fus.add(bench);
  box(bench, seatM, 1.9, .14, .52, 0, .22, 0); box(bench, seatM, 1.9, .62, .12, 0, .62, .24, [-.1, 0, 0]); box(bench, trimM, 1.9, .26, .46, 0, .08, 0);
  for (const x of [-.6, 0, .6]) box(bench, trimM, .035, .05, .2, x, .38, .02);                                     // belt buckles
  box(fus, seatM, .5, .12, .5, -.55, 1.12, -.95); box(fus, seatM, .5, .5, .1, -.55, 1.38, -1.2, [-.1, 0, 0]);          // two folding crew seats
  box(fus, seatM, .5, .12, .5, .55, 1.12, -.95); box(fus, seatM, .5, .5, .1, .55, 1.38, -1.2, [-.1, 0, 0]);
  for (const sx of [-1, 1]) { // the two pilot seats, armoured backs, and the stick and pedals
    box(fus, seatM, .56, .14, .56, sx * .5, 1.05, -2.35); box(fus, seatM, .56, .74, .12, sx * .5, 1.44, -2.07, [-.1, 0, 0]); box(fus, trimM, .6, .1, .5, sx * .5, .88, -2.35);
    cyl(fus, dark, .022, .5, sx * .5, 1.2, -2.85, [-.45, 0, 0], 8); mesh(fus, new THREE.SphereGeometry(.045, 10, 8), dark, sx * .5, 1.46, -2.97);
    for (const dx of [-.12, .12]) box(fus, trimM, .1, .02, .16, sx * .5 + dx, .95, -3.15, [.3, 0, 0]);
  }
  box(fus, dark, 1.5, .5, .22, 0, 1.55, -3.05, [-.5, 0, 0]); box(fus, dark, 1.3, .06, .3, 0, 1.82, -2.9);             // the instrument panel and its hood
  for (let i = 0; i < 6; i++) cyl(fus, steel, .06, .01, -.55 + i * .22, 1.55 - (i % 2) * .08, -2.99, [PI / 2 - .5, 0, 0], 16);
  box(fus, dark, .34, .7, .6, 0, 1.22, -2.55); cyl(fus, dark, .02, .5, 0, 1.55, -2.9, [-.7, 0, 0], 8);                // the centre console and the collective

  // skids and cross-tubes
  const tube = (pts, r, mat, x = 0) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); return mesh(fus, new THREE.TubeGeometry(c, 40, r, 8), mat, 0, 0, 0); };
  for (const sx of [-1, 1]) tube([[sx * 1.32, .62, -2.85], [sx * 1.32, .26, -2.62], [sx * 1.32, .1, -2.3], [sx * 1.32, .1, 1.9], [sx * 1.32, .12, 2.3], [sx * 1.32, .24, 2.55]], .055, dark);
  for (const z of [-1.2, 1.1]) {
    tube([[1.32, .1, z], [1.27, .4, z], [1.05, .66, z], [.55, .78, z], [-.55, .78, z], [-1.05, .66, z], [-1.27, .4, z], [-1.32, .1, z]], .05, dark);
    for (const sx of [-1, 1]) box(fus, dark, .2, .08, .2, sx * 1.32, .12, z);
  }
  // main rotor: transmission fairing, mast, head, pitch links, flybar with paddles, two long blades
  const mastY = 2.75, headY = 4.12;
  cyl(fus, panelMat(), .72, .65, 0, 2.95, 0, null, 24, .46); cyl(fus, steel, .11, 1.0, 0, 3.62, 0, null, 12);
  cyl(fus, dark, .26, .1, 0, 3.52, 0, null, 18);                                                                     // the swashplate
  const rotor = new THREE.Group(); rotor.position.set(0, headY, 0); fus.add(rotor); refs.rotor = rotor;
  box(rotor, steel, .6, .16, .22, 0, 0, 0); cyl(rotor, steel, .12, .22, 0, .05, 0, null, 12);
  const blades = []; refs.blades = blades;
  for (const s of [-1, 1]) {
    const pv = new THREE.Group(); pv.rotation.y = s > 0 ? 0 : PI; rotor.add(pv); blades.push(pv);
    box(pv, steel, .5, .14, .3, .55, -.01, 0); cyl(pv, dark, .05, .8, .5, -.2, .0, [0, 0, .5], 8);                       // grip and pitch link
    const bl = new THREE.Group(); pv.add(bl); box(bl, blade, 6.75, .045, .54, .8 + 3.375, 0, 0); box(bl, new THREE.MeshStandardMaterial({ color: LIVERIES[livery].tip, roughness: .6 }), .9, .047, .545, .8 + 6.75 - .45, 0, 0).userData.tip = true;
    box(bl, blade, .06, .05, .5, 7.58, 0, 0);
  }
  const fbar = new THREE.Group(); fbar.position.y = -.02; rotor.add(fbar); refs.fbar = fbar;                            // the stabiliser bar, across the blades
  cyl(fbar, dark, .03, 3.4, 0, 0, 0, [PI / 2, 0, 0], 8);
  for (const s of [-1, 1]) box(fbar, dark, .22, .03, .95, 0, 0, s * 1.65).material = blade;
  // blur discs
  const disc = new THREE.Mesh(new THREE.CircleGeometry(7.55, 64), new THREE.MeshBasicMaterial({ color: 0x1a1c20, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); disc.rotation.x = -PI / 2; rotor.add(disc); refs.disc = disc;

  // fin, stabilisers, tail rotor, tail skid
  const fin = new THREE.Shape(); fin.moveTo(7.0, 2.5); fin.lineTo(8.35, 4.15); fin.lineTo(8.8, 4.15); fin.lineTo(8.62, 2.5); fin.closePath();
  const fg = new THREE.ExtrudeGeometry(fin, { depth: .09, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 1 }); fg.rotateY(-PI / 2); fg.translate(.045, 0, 0); mesh(fus, fg, panelMat(), 0, 0, 0);
  box(fus, panelMat(), 2.4, .06, .6, 0, 2.3, 6.5); for (const sx of [-1, 1]) box(fus, panelMat(), .05, .5, .5, sx * 1.2, 2.36, 6.5);
  box(fus, panelMat(), .5, .1, .8, 0, 2.7, 8.1);
  const tailRotor = new THREE.Group(); tailRotor.position.set(-.24, 3.55, 8.35); fus.add(tailRotor); refs.tailRotor = tailRotor;
  cyl(tailRotor, steel, .1, .3, .12, 0, 0, [0, 0, PI / 2], 10); const tdisc = new THREE.Mesh(new THREE.CircleGeometry(.98, 32), new THREE.MeshBasicMaterial({ color: 0x1a1c20, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); tdisc.rotation.y = PI / 2; tdisc.position.x = -.02; tailRotor.add(tdisc); refs.tdisc = tdisc;
  const tr = new THREE.Group(); tailRotor.add(tr); refs.tr = tr; for (const s of [-1, 1]) { box(tr, blade, .04, .88, .2, 0, s * .52, 0); box(tr, new THREE.MeshStandardMaterial({ color: LIVERIES[livery].tip }), .042, .2, .205, 0, s * .88, 0).userData.tip = true; }
  box(fus, dark, .14, .14, .6, -.12, 3.55, 8.2);
  tube([[0, 2.05, 7.7], [0, 1.75, 8.0], [0, 1.45, 8.15], [0, 1.4, 8.4]], .035, dark);

  // exhaust, antennas, lights
  cyl(fus, dark, .12, .5, 0, 3.0, 2.6, [PI / 2 - .2, 0, 0], 12); cyl(fus, steel, .095, .08, 0, 3.07, 2.9, [PI / 2 - .2, 0, 0], 12);
  cyl(fus, dark, .012, 1.2, .3, 3.2, 3.6, [.15, 0, .08], 5); cyl(fus, dark, .012, .9, -.6, .45, 1.2, [0, 0, .15], 5);
  cyl(fus, dark, .025, 1.0, 0, 3.05, -2.6, [-.18, 0, 0], 6);                                                          // the wire cutter on the roof
  const mkLamp = (col, x, y, z, r = .06, em = .8) => { const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: em, roughness: .3 }); mesh(fus, new THREE.SphereGeometry(r, 10, 8), m, x, y, z, null, false); return m; };
  refs.beacon = mkLamp(0xff2020, 0, 2.76, 4.1, .1, 1.2); mkLamp(0xff2020, 0, .52, 0, .08, 1.2).userData = {}; mkLamp(0xff2020, -1.2, 1.1, -2.9, .05); mkLamp(0x20ff40, 1.2, 1.1, -2.9, .05); mkLamp(0xffffff, 0, 4.25, 8.6, .05);
  cyl(fus, dark, .16, .2, 0, .72, -3.45, [PI / 2 + .35, 0, 0], 14); mesh(fus, new THREE.CircleGeometry(.13, 16), new THREE.MeshStandardMaterial({ color: 0xfff4c8, emissive: 0xffe9a0, emissiveIntensity: .5 }), 0, .66, -3.58, [-.35 + 0, 0, 0]);   // searchlight
  // a rescue hoist (only the rescue livery shows it)
  const hoist = new THREE.Group(); hoist.position.set(1.1, 2.4, .3); fus.add(hoist); refs.hoist = hoist;
  box(hoist, steel, 1.1, .14, .14, .55, .12, 0); box(hoist, steel, .1, .5, .1, .05, -.1, 0, [0, 0, -.5]); cyl(hoist, dark, .01, 1.0, 1.0, -.38, 0, null, 6); box(hoist, steel, .08, .12, .08, 1.0, -.92, 0);
  return { H, refs };
}
return () => { const made = buildHeli(); return { group: made.H, refs: made.refs }; };
};
kits.gunheli = () => {
const R = (a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(1972);
const rr = (a, b) => a + R() * (b - a), PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// ── liveries (camouflage blobs) ────────────────────────────────────────
const LIVERIES = {
  Olive:  { a: 0x59623c, b: 0x3a4326, c: 0x71704a, low: 0x8a9a9a, tip: 0xd8c23a, name: 'Olive' },
  Desert: { a: 0xb59a6a, b: 0x8c7448, c: 0xcdb98a, low: 0xc7cdd0, tip: 0x7a2a20, name: 'Desert' },
  Shadow: { a: 0x30343a, b: 0x202328, c: 0x454b53, low: 0x2a2d32, tip: 0x9aa4ae, name: 'Shadow' },
};
let livery = 'Olive';
const hex = v => '#' + v.toString(16).padStart(6, '0');
function camoTex(L) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), rs = (a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(7);
  x.fillStyle = hex(L.a); x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 46; i++) { x.fillStyle = hex(i % 2 ? L.b : L.c); x.beginPath(); const cx = rs() * 512, cy = rs() * 512, r = 30 + rs() * 70; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, rad = r * (.55 + rs() * .6); x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad * 1.5, cy + Math.sin(a) * rad * .8); } x.closePath(); x.fill(); }
  for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(0,0,0,${rr(.02, .06)})`; x.fillRect(rs() * 512, rs() * 512, 2 + rs() * 8, 1 + rs() * 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const camoTexs = {}; for (const k in LIVERIES) camoTexs[k] = camoTex(LIVERIES[k]);
const panelMats = [];
function panelMat() { const m = new THREE.MeshStandardMaterial({ map: camoTexs[livery], roughness: .55, metalness: .2 }); m.userData.paint = true; panelMats.push(m); return m; }

// hull colour: a camouflage pattern from a few overlapping waves, lighter belly
function hullColor(x, y, z, L, out) {
  if (y < .98) return out.setHex(L.low);
  const n = Math.sin(x * 1.7 + z * .62) + Math.sin(z * 1.15 - y * 2.2 + 1.3) + Math.sin(x * 2.6 - z * .85 + y * 1.2 + 2.1) + Math.sin(z * .5 + x * 1.1 - y * 3 + 4);
  return out.setHex(n > .9 ? L.c : n < -1 ? L.b : L.a);
}

// ── materials and helpers ──────────────────────────────────────────────
const steel = new THREE.MeshStandardMaterial({ color: 0x6a6f74, roughness: .4, metalness: .85 });
const dark = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: .6, metalness: .4 });
const gun = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: .35, metalness: .9 });
const blade = new THREE.MeshStandardMaterial({ color: 0x1a1b1d, roughness: .55, metalness: .2 });
const glassM = new THREE.MeshPhysicalMaterial({ color: 0x5a7c64, roughness: .04, metalness: .1, transparent: true, opacity: .4, side: THREE.DoubleSide });
const seatM = new THREE.MeshStandardMaterial({ color: 0x3c4030, roughness: 1 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x1b1b1c, roughness: .95 });
const bodyM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .25 });
bodyM.userData.paint = true;
const insideM = new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: .9, side: THREE.BackSide });
function mesh(parent, geo, mat, x = 0, y = 0, z = 0, rot = null, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }
const box = (p, mat, sx, sy, sz, x, y, z, rot) => mesh(p, new THREE.BoxGeometry(sx, sy, sz), mat, x, y, z, rot);
const cyl = (p, mat, r, h, x, y, z, rot, seg = 14, r2) => mesh(p, new THREE.CylinderGeometry(r2 ?? r, r, h, seg), mat, x, y, z, rot);

// a hull lofted through cross-sections (superellipse rings); `glassOnly` makes a transparent canopy instead of a painted shell
function loft(stations, seg, glassOnly) {
  const pos = [], idx = [];
  stations.forEach(s => { for (let j = 0; j < seg; j++) { const th = j / seg * TAU, c = Math.cos(th), sn = Math.sin(th), e = 2 / (s.n || 2.4); pos.push((s.cx || 0) + s.hw * Math.sign(c) * Math.abs(c) ** e, (s.yb + s.yt) / 2 + (s.yt - s.yb) / 2 * Math.sign(sn) * Math.abs(sn) ** e, s.z); } });
  const nS = stations.length;
  for (let i = 0; i < nS - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = (i + 1) * seg + j, d = (i + 1) * seg + (j + 1) % seg; idx.push(a, b, c, b, d, c); }
  const addCap = (st, front) => { const s = stations[st], k = pos.length / 3; pos.push(s.cx || 0, (s.yb + s.yt) / 2, s.z); for (let j = 0; j < seg; j++) { const a = st * seg + j, b = st * seg + (j + 1) % seg; if (front) idx.push(k, b, a); else idx.push(k, a, b); } };
  addCap(0, true); addCap(nS - 1, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (!glassOnly) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  return g;
}
const paintables = [], _c = new THREE.Color();
function paintShell(g) { const p = g.attributes.position, c = g.attributes.color, L = LIVERIES[livery]; for (let i = 0; i < p.count; i++) { hullColor(p.getX(i), p.getY(i), p.getZ(i), L, _c); c.setXYZ(i, _c.r, _c.g, _c.b); } c.needsUpdate = true; }
function addShell(parent, stations, seg) { const g = loft(stations, seg, false); paintables.push(g); paintShell(g); mesh(parent, g, bodyM); mesh(parent, g, insideM, 0, 0, 0, null, false); }
function ringTube(parent, s, from, to, r = .018) {                                        // a frame hoop round a canopy cross-section
  const pts = []; for (let k = 0; k <= 14; k++) { const th = from + (to - from) * k / 14, c = Math.cos(th), sn = Math.sin(th), e = 2 / (s.n || 2.4); pts.push(new THREE.Vector3(s.hw * Math.sign(c) * Math.abs(c) ** e, (s.yb + s.yt) / 2 + (s.yt - s.yb) / 2 * Math.sign(sn) * Math.abs(sn) ** e, s.z)); }
  return mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, r, 6), dark, 0, 0, 0, null, false);
}
function tube(parent, pts, r, mat) { return mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 40, r, 8), mat); }

// wheel
function wheel(r, w) {
  const g = new THREE.Group(), prof = [[r * .48, -w / 2], [r * .75, -w * .55], [r * .93, -w * .45], [r, -w * .2], [r, w * .2], [r * .93, w * .45], [r * .75, w * .55], [r * .48, w / 2]].map(([a, b]) => new THREE.Vector2(a, b));
  const t = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), rubber); t.rotation.z = PI / 2; t.castShadow = true; g.add(t);
  cyl(g, steel, r * .5, w * 1.05, 0, 0, 0, [0, 0, PI / 2], 18); cyl(g, dark, r * .2, w * 1.12, 0, 0, 0, [0, 0, PI / 2], 10); return g;
}
// a rocket pod: a drum with a front face full of tube mouths
const podFace = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#4a5036'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#1b1d1a';
  const rings = [[0, 1], [.34, 6], [.62, 12], [.86, 13]]; const holes = [];
  for (const [rad, n] of rings) for (let i = 0; i < n; i++) { const a = i / n * TAU, hx = 128 + Math.cos(a) * rad * 118, hy = 128 + Math.sin(a) * rad * 118; holes.push([hx, hy]); x.beginPath(); x.arc(hx, hy, 11, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t._holes = holes; return t; })();

// ── the helicopter ─────────────────────────────────────────────────────
function buildHeli() {
  const H = new THREE.Group(), refs = { mounts: [], rocketPods: [], missileRails: [] };
  const F = new THREE.Group(); H.add(F);
  addShell(F, [
    { z: -6.5, yb: .95, yt: 1.25, hw: .12, n: 2 }, { z: -6.1, yb: .8, yt: 1.45, hw: .5, n: 2.2 }, { z: -5.4, yb: .72, yt: 1.6, hw: .85, n: 2.4 }, { z: -4.4, yb: .72, yt: 1.62, hw: .98, n: 2.6 },
    { z: -3.4, yb: .74, yt: 1.7, hw: 1.08, n: 2.7 }, { z: -2.4, yb: .78, yt: 1.95, hw: 1.2, n: 2.8 }, { z: -1.2, yb: .85, yt: 2.45, hw: 1.32, n: 3 }, { z: .6, yb: .9, yt: 2.65, hw: 1.34, n: 3 },
    { z: 2.4, yb: 1.0, yt: 2.68, hw: 1.2, n: 2.9 }, { z: 4.0, yb: 1.35, yt: 2.7, hw: .85, n: 2.6 }, { z: 5.6, yb: 1.8, yt: 2.72, hw: .5, n: 2.3 }, { z: 8.0, yb: 2.05, yt: 2.72, hw: .34, n: 2.2 },
    { z: 10.2, yb: 2.2, yt: 2.7, hw: .26, n: 2.1 }, { z: 11.2, yb: 2.28, yt: 2.66, hw: .18, n: 2 }], 44);
  for (const sx of [-1, 1]) addShell(F, [{ z: -2.6, yb: 2.55, yt: 3.0, hw: .3, cx: sx * .74, n: 2.2 }, { z: -2.0, yb: 2.45, yt: 3.2, hw: .4, cx: sx * .74, n: 2.2 }, { z: 0, yb: 2.45, yt: 3.3, hw: .42, cx: sx * .74, n: 2.2 }, { z: 2.0, yb: 2.5, yt: 3.15, hw: .36, cx: sx * .72, n: 2.2 }, { z: 3.0, yb: 2.62, yt: 2.98, hw: .2, cx: sx * .72, n: 2 }], 24);   // the two engine pods
  for (const sx of [-1, 1]) {
    cyl(F, dark, .33, .05, sx * .74, 2.85, -2.62, [PI / 2, 0, 0], 20); mesh(F, new THREE.TorusGeometry(.34, .03, 8, 22), steel, sx * .74, 2.85, -2.64);                          // intake mouths
    for (let i = 0; i < 5; i++) box(F, steel, .5, .012, .05, sx * .74, 2.85 + (i - 2) * .11, -2.66);                                                                                   // the dust-filter vanes
    cyl(F, dark, .17, .4, sx * .74, 2.82, 3.1, [PI / 2 + .1, 0, sx * .4], 14, .22); cyl(F, steel, .14, .04, sx * 1.0, 2.8, 3.3, [PI / 2 + .1, 0, sx * .4], 14);                       // exhausts, angled out
  }
  box(F, panelMat(), 1.0, .5, 2.6, 0, 2.9, -.4);                                                                                     // gearbox fairing between the pods
  // canopies: gunner in front, pilot raised behind, frames and interiors
  const cF = [{ z: -6.05, yb: 1.42, yt: 1.5, hw: .18, n: 2 }, { z: -5.7, yb: 1.4, yt: 1.95, hw: .5, n: 2.3 }, { z: -5.1, yb: 1.4, yt: 2.3, hw: .68, n: 2.5 }, { z: -4.3, yb: 1.42, yt: 2.35, hw: .7, n: 2.6 }, { z: -3.85, yb: 1.45, yt: 2.15, hw: .62, n: 2.6 }];
  const cR = [{ z: -3.95, yb: 1.5, yt: 2.4, hw: .66, n: 2.6 }, { z: -3.4, yb: 1.5, yt: 2.78, hw: .7, n: 2.6 }, { z: -2.6, yb: 1.5, yt: 2.82, hw: .7, n: 2.6 }, { z: -1.9, yb: 1.52, yt: 2.5, hw: .6, n: 2.6 }];
  for (const c of [cF, cR]) { mesh(F, loft(c, 28, true), glassM, 0, 0, 0, null, false); for (const s of c.slice(1)) ringTube(F, s, .08, PI - .08); }
  for (const c of [cF, cR]) { const s = c[2]; for (const x of [-1, 1]) tube(F, c.map(q => [x * q.hw * .72, q.yb + (q.yt - q.yb) * .84, q.z]), .02, dark); }
  box(F, dark, 1.0, .72, .12, 0, 1.98, -3.9);                                                                                         // the armour divider
  for (const [z, y, raise, pz, py] of [[-5.0, 1.52, 0, -.75, .22], [-2.9, 1.72, .2, -.8, .4]]) {                                                                   // the two seats and their instrument panels
    box(F, dark, 1.0, .1 + raise, 1.0, 0, 1.55 + raise / 2, z); box(F, seatM, .5, .14, .5, 0, y + .14, z); box(F, seatM, .5, .55, .1, 0, y + .45, z + .26, [-.1, 0, 0]);
    box(F, dark, .8, .3, .22, 0, y + py, z + pz, [-.4, 0, 0]); cyl(F, dark, .02, .4, 0, y + .26, z - .4, [-.4, 0, 0], 8); mesh(F, new THREE.SphereGeometry(.04, 8, 6), dark, 0, y + .46, z - .5);
    for (let i = 0; i < 4; i++) cyl(F, steel, .05, .01, -.28 + i * .19, y + py - (i % 2) * .05, z + pz + .1, [PI / 2 - .4, 0, 0], 14);
  }
  // chin turret with a four-barrel cannon
  const tur = new THREE.Group(); tur.position.set(0, .62, -5.7); F.add(tur); refs.turret = tur;
  box(tur, dark, .55, .38, .75, 0, 0, .1); cyl(tur, steel, .3, .12, 0, .2, .1, null, 18);
  const bars = new THREE.Group(); bars.position.set(0, -.02, -.5); tur.add(bars); refs.barrels = bars;
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; cyl(bars, gun, .03, 1.15, Math.cos(a) * .065, Math.sin(a) * .065, -.35, [PI / 2, 0, 0], 8); }
  cyl(bars, steel, .12, .1, 0, 0, .1, [PI / 2, 0, 0], 12); cyl(bars, steel, .1, .06, 0, 0, -.55, [PI / 2, 0, 0], 12);
  const flashMat = new THREE.SpriteMaterial({ map: null, color: 0xffd070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  refs.muzzle = new THREE.Object3D(); refs.muzzle.position.set(0, 0, -1.05); bars.add(refs.muzzle);
  const mf = new THREE.Sprite(flashMat); mf.scale.setScalar(.7); refs.muzzle.add(mf); refs.flash = mf;
  // landing gear: a twin-wheel nose leg and two main legs on sponsons under the wings
  cyl(F, steel, .05, .5, 0, .6, -4.9, null, 8); const nw = wheel(.34, .14); nw.position.set(0, .34, -4.9); F.add(nw); box(F, steel, .3, .05, .05, 0, .34, -4.9);
  for (const sx of [-1, 1]) {
    mesh(F, loft([{ z: -.9, yb: .85, yt: 1.45, hw: .3, cx: sx * 1.3, n: 2 }, { z: .4, yb: .72, yt: 1.7, hw: .5, cx: sx * 1.4, n: 2 }, { z: 1.7, yb: .8, yt: 1.6, hw: .36, cx: sx * 1.35, n: 2 }], 20, true), panelMat(), 0, 0, 0);
    cyl(F, steel, .06, .55, sx * 1.58, .66, .4, [0, 0, -sx * .12], 8); cyl(F, dark, .04, .4, sx * 1.55, .8, .15, [.4, 0, 0], 6);
    const mw = wheel(.42, .22); mw.position.set(sx * 1.62, .42, .4); F.add(mw);
  }
  // stub wings with four weapon stations, and a launch rail at each tip
  const ws = new THREE.Shape(); ws.moveTo(1.2, .5); ws.lineTo(3.7, .1); ws.lineTo(3.7, -.55); ws.lineTo(1.2, -.95); ws.closePath();                // (x, -z)
  const wg = new THREE.ExtrudeGeometry(ws, { depth: .12, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 1 }); wg.rotateX(-PI / 2);
  { const p = wg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - Math.abs(p.getX(i)) * .06); wg.computeVertexNormals(); }
  for (const sx of [-1, 1]) { const w = mesh(F, wg, panelMat(), 0, 1.7, 0); w.scale.x = sx; }
  const stations = [[1.95, 1.58], [3.1, 1.43]];
  for (const sx of [-1, 1]) for (const [x, y] of stations) {
    const m = new THREE.Group(); m.position.set(sx * x, y, -.15); F.add(m); refs.mounts.push(m); box(m, dark, .12, .3, .8, 0, -.12, 0);
    const pod = new THREE.Group(); pod.position.set(0, -.5, -.1); m.add(pod); refs.rocketPods.push(pod);
    cyl(pod, panelMat(), .27, 2.1, 0, 0, 0, [PI / 2, 0, 0], 20); cyl(pod, steel, .275, .06, 0, 0, -1.05, [PI / 2, 0, 0], 20);
    cyl(pod, steel, .24, .05, 0, 0, 1.05, [PI / 2, 0, 0], 20, .1); cyl(pod, dark, .01, .01, 0, 0, 0);
    const face = new THREE.Mesh(new THREE.CircleGeometry(.25, 28), new THREE.MeshStandardMaterial({ map: podFace, roughness: .7 })); face.position.z = -1.082; face.rotation.y = PI; pod.add(face);
    const rail = new THREE.Group(); rail.position.set(0, -.48, -.1); m.add(rail); refs.missileRails.push(rail);
    box(rail, dark, .1, .08, 1.9, 0, .1, 0);
    for (const dx of [-.15, .15]) { cyl(rail, steel, .085, 1.8, dx, -.0, -.1, [PI / 2, 0, 0], 12); cyl(rail, dark, .085, .26, dx, 0, -1.12, [PI / 2, 0, 0], 12, .0); for (let k = 0; k < 4; k++) box(rail, dark, k % 2 ? .02 : .22, k % 2 ? .22 : .02, .22, dx, 0, .55); }
  }
  for (const sx of [-1, 1]) { box(F, dark, .1, .1, 1.6, sx * 3.82, 1.5, -.15); cyl(F, steel, .06, 1.4, sx * 3.82, 1.42, -.15, [PI / 2, 0, 0], 8); }
  // main rotor: five blades on an articulated hub
  const hubY = 4.38, mastZ = -.4;
  cyl(F, steel, .14, 1.1, 0, 3.85, mastZ, null, 12); cyl(F, dark, .3, .1, 0, 3.55, mastZ, null, 18);
  const rotor = new THREE.Group(); rotor.position.set(0, hubY, mastZ); F.add(rotor); refs.rotor = rotor; refs.blades = [];
  cyl(rotor, steel, .34, .24, 0, 0, 0, null, 16); cyl(rotor, dark, .2, .16, 0, .17, 0, null, 12);
  for (let i = 0; i < 5; i++) {
    const pv = new THREE.Group(); pv.rotation.y = i * TAU / 5; rotor.add(pv); refs.blades.push(pv);
    box(pv, steel, .75, .13, .28, .55, 0, 0); cyl(pv, dark, .05, .8, .5, -.2, 0, [0, 0, .5], 8);
    const bl = new THREE.Group(); pv.add(bl); box(bl, blade, 7.4, .045, .5, .9 + 3.7, 0, 0); box(bl, new THREE.MeshStandardMaterial({ color: LIVERIES[livery].tip, roughness: .6 }), .8, .047, .505, .9 + 7.4 - .4, 0, 0).userData.tip = true;
  }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(8.3, 64), new THREE.MeshBasicMaterial({ color: 0x1a1c20, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); disc.rotation.x = -PI / 2; rotor.add(disc); refs.disc = disc;
  // tail: fin, stabilisers, three-blade tail rotor on the right, bumper, jammer dome
  const fin = new THREE.Shape(); fin.moveTo(9.0, 2.6); fin.lineTo(10.35, 5.0); fin.lineTo(11.0, 5.0); fin.lineTo(11.2, 2.6); fin.closePath();
  const fg = new THREE.ExtrudeGeometry(fin, { depth: .1, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 1 }); fg.rotateY(-PI / 2); fg.translate(.05, 0, 0); mesh(F, fg, panelMat(), 0, 0, 0);
  box(F, panelMat(), 3.2, .07, .8, 0, 2.55, 8.6); for (const sx of [-1, 1]) box(F, panelMat(), .06, .55, .7, sx * 1.6, 2.6, 8.6);
  cyl(F, dark, .3, .12, 0, 5.0, 10.7, null, 14); mesh(F, new THREE.SphereGeometry(.24, 14, 10), dark, 0, 3.1, 4.2);
  const trot = new THREE.Group(); trot.position.set(.3, 4.1, 10.95); F.add(trot); refs.tailRotor = trot;
  cyl(trot, steel, .13, .3, -.12, 0, 0, [0, 0, PI / 2], 10); box(F, dark, .18, .2, .7, .1, 4.1, 10.8);
  const tdisc = new THREE.Mesh(new THREE.CircleGeometry(1.45, 32), new THREE.MeshBasicMaterial({ color: 0x1a1c20, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); tdisc.rotation.y = PI / 2; tdisc.position.x = .06; trot.add(tdisc); refs.tdisc = tdisc;
  const tr = new THREE.Group(); trot.add(tr); refs.tr = tr;
  for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.rotation.x = i * TAU / 3; tr.add(p); box(p, blade, .04, 1.3, .22, .05, .85, 0); box(p, new THREE.MeshStandardMaterial({ color: LIVERIES[livery].tip }), .042, .24, .225, .05, 1.4, 0).userData.tip = true; }
  tube(F, [[0, 2.15, 10.0], [0, 1.7, 10.5], [0, 1.45, 10.75], [0, 1.4, 11.0]], .05, dark);
  // lights, antennas, pitot
  const mkLamp = (col, x, y, z, r = .07, em = .8) => { const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: em, roughness: .3 }); mesh(F, new THREE.SphereGeometry(r, 10, 8), m, x, y, z, null, false); return m; };
  refs.beacon = mkLamp(0xff2020, 0, 2.9, 7.0, .12, 1.2); mkLamp(0xff2020, -3.95, 1.5, -.15, .06); mkLamp(0x20ff40, 3.95, 1.5, -.15, .06); mkLamp(0xffffff, 0, 5.1, 11.0, .06);
  cyl(F, dark, .015, 1.4, 0, 1.0, -6.7, [PI / 2 + .1, 0, 0], 6); cyl(F, dark, .015, 1.1, .5, 3.45, 3.2, [.2, 0, .1], 5); cyl(F, dark, .015, .9, -.5, .55, 1.2, [0, 0, .15], 5);
  for (let i = 0; i < 6; i++) box(F, dark, .08, .08, .12, ((i % 3) - 1) * .08 + 0, 2.8, 6.0 + Math.floor(i / 3) * .3).position.x += (i % 2 ? -1 : 1) * .0;   // flare dispensers on the boom
  return { H, refs };
}
return () => { const made = buildHeli(); return { group: made.H, refs: made.refs }; };
};
kits.jet = () => {
const R = (a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(1976);
const rr = (a, b) => a + R() * (b - a), PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
// ── liveries ───────────────────────────────────────────────────────────
const LIVERIES = {
  Grey:    { a: 0x8b939b, b: 0x6f777f, c: 0xa4abb2, low: 0xb9bfc5, tail: 0x4a5058, name: 'Grey' },
  Aggressor: { a: 0x7aa0c8, b: 0x4a6fa0, c: 0xb4cde4, low: 0xcad8e6, tail: 0x24334d, name: 'Aggressor' },
  Stealth: { a: 0x2b2e33, b: 0x1f2226, c: 0x3a3e44, low: 0x25282c, tail: 0x15171a, name: 'Stealth' },
};
let livery = 'Grey';
const hex = v => '#' + v.toString(16).padStart(6, '0');
function camoTex(L) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), rs = (a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(11);
  x.fillStyle = hex(L.a); x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) { x.fillStyle = hex(i % 2 ? L.b : L.c); x.beginPath(); const cx = rs() * 512, cy = rs() * 512, r = 30 + rs() * 80; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, rad = r * (.55 + rs() * .6); x[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rad * 1.7, cy + Math.sin(a) * rad * .7); } x.closePath(); x.fill(); }
  for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(0,0,0,${rr(.02, .05)})`; x.fillRect(rs() * 512, rs() * 512, 2 + rs() * 9, 1 + rs() * 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.09, .09); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const camoTexs = {}; for (const k in LIVERIES) camoTexs[k] = camoTex(LIVERIES[k]);
const panelMats = [];
function panelMat() { const m = new THREE.MeshStandardMaterial({ map: camoTexs[livery], roughness: .42, metalness: .3 }); m.userData.paint = true; panelMats.push(m); return m; }
const tailMats = [];
function tailMat() { const m = new THREE.MeshStandardMaterial({ map: camoTexs[livery], roughness: .42, metalness: .3 }); m.userData.paint = true; panelMats.push(m); return m; }
function hullColor(x, y, z, L, out) {
  if (z < -8.5) return out.setHex(0x6c675f);                                   // the radome
  if (y < 1.55) return out.setHex(L.low);
  const n = Math.sin(x * 1.5 + z * .55) + Math.sin(z * 1.0 - y * 2.0 + 1.3) + Math.sin(x * 2.3 - z * .75 + y * 1.2 + 2.1) + Math.sin(z * .45 + x * 1.0 - y * 2.7 + 4);
  return out.setHex(n > .9 ? L.c : n < -1 ? L.b : L.a);
}

// ── materials and helpers ──────────────────────────────────────────────
const steel = new THREE.MeshStandardMaterial({ color: 0x6a6f74, roughness: .4, metalness: .85 });
const dark = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: .6, metalness: .4 });
const burnt = new THREE.MeshStandardMaterial({ color: 0x3a3836, roughness: .5, metalness: .8 });
const glassM = new THREE.MeshPhysicalMaterial({ color: 0xb8a060, roughness: .03, metalness: .2, transparent: true, opacity: .33, side: THREE.DoubleSide });
const seatM = new THREE.MeshStandardMaterial({ color: 0x2f3236, roughness: 1 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x1b1b1c, roughness: .95 });
const bodyM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .3 });
bodyM.userData.paint = true;
const insideM = new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: .9, side: THREE.BackSide });
const missM = new THREE.MeshStandardMaterial({ color: 0xe6e6e0, roughness: .4, metalness: .3 });
function mesh(parent, geo, mat, x = 0, y = 0, z = 0, rot = null, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }
const box = (p, mat, sx, sy, sz, x, y, z, rot) => mesh(p, new THREE.BoxGeometry(sx, sy, sz), mat, x, y, z, rot);
const cyl = (p, mat, r, h, x, y, z, rot, seg = 14, r2) => mesh(p, new THREE.CylinderGeometry(r2 ?? r, r, h, seg), mat, x, y, z, rot);
function loft(stations, seg, glassOnly) {
  const pos = [], idx = [];
  stations.forEach(s => { for (let j = 0; j < seg; j++) { const th = j / seg * TAU, c = Math.cos(th), sn = Math.sin(th), e = 2 / (s.n || 2.4); pos.push((s.cx || 0) + s.hw * Math.sign(c) * Math.abs(c) ** e, (s.yb + s.yt) / 2 + (s.yt - s.yb) / 2 * Math.sign(sn) * Math.abs(sn) ** e, s.z); } });
  const nS = stations.length;
  for (let i = 0; i < nS - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = (i + 1) * seg + j, d = (i + 1) * seg + (j + 1) % seg; idx.push(a, b, c, b, d, c); }
  const addCap = (st, front) => { const s = stations[st], k = pos.length / 3; pos.push(s.cx || 0, (s.yb + s.yt) / 2, s.z); for (let j = 0; j < seg; j++) { const a = st * seg + j, b = st * seg + (j + 1) % seg; if (front) idx.push(k, b, a); else idx.push(k, a, b); } };
  addCap(0, true); addCap(nS - 1, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (!glassOnly) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  return g;
}
const paintables = [], _c = new THREE.Color();
function paintShell(g) { const p = g.attributes.position, c = g.attributes.color, L = LIVERIES[livery]; for (let i = 0; i < p.count; i++) { hullColor(p.getX(i), p.getY(i), p.getZ(i), L, _c); c.setXYZ(i, _c.r, _c.g, _c.b); } c.needsUpdate = true; }
function addShell(parent, stations, seg, dx = 0) { const g = loft(stations, seg, false); paintables.push(g); paintShell(g); const m = mesh(parent, g, bodyM); mesh(parent, g, insideM, 0, 0, 0, null, false); return m; }
function ringTube(parent, s, from, to, r = .02) { const pts = []; for (let k = 0; k <= 14; k++) { const th = from + (to - from) * k / 14, c = Math.cos(th), sn = Math.sin(th), e = 2 / (s.n || 2.4); pts.push(new THREE.Vector3(s.hw * Math.sign(c) * Math.abs(c) ** e, (s.yb + s.yt) / 2 + (s.yt - s.yb) / 2 * Math.sign(sn) * Math.abs(sn) ** e, s.z)); } return mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, r, 6), dark, 0, 0, 0, null, false); }
function tube(parent, pts, r, mat) { return mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 40, r, 8), mat); }
// a flat surface cut from a planform ([x, z] points), thickness `th`, held in a group that sits on its hinge so it can turn
function surface(pts, th, mat, pivot) {
  const sh = new THREE.Shape(); pts.forEach(([x, z], i) => i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 1 }); g.rotateX(-PI / 2); g.translate(-pivot[0], -th / 2, -pivot[2]);
  const grp = new THREE.Group(); grp.position.set(...pivot); mesh(grp, g, mat); return grp;
}
function wheel(r, w) { const g = new THREE.Group(), prof = [[r * .45, -w / 2], [r * .75, -w * .55], [r * .93, -w * .45], [r, -w * .2], [r, w * .2], [r * .93, w * .45], [r * .75, w * .55], [r * .45, w / 2]].map(([a, b]) => new THREE.Vector2(a, b)); const t = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), rubber); t.rotation.z = PI / 2; t.castShadow = true; g.add(t); cyl(g, steel, r * .5, w * 1.05, 0, 0, 0, [0, 0, PI / 2], 16); return g; }
function missile(len, r) {                                                               // body, ogive, four fins, dark seeker
  const g = new THREE.Group(); cyl(g, missM, r, len, 0, 0, 0, [PI / 2, 0, 0], 12); cyl(g, missM, .0, r * 3, 0, 0, -len / 2 - r * 1.5, [-PI / 2, 0, 0], 12, r); mesh(g, new THREE.SphereGeometry(r * .5, 8, 6), dark, 0, 0, -len / 2 - r * 3.0);
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, f = box(g, dark, .02, r * 3.2, r * 3, 0, 0, len / 2 - r * 1.5); f.position.set(Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6, len / 2 - r * 1.5); f.rotation.z = a - PI / 2 + PI / 2; f.rotation.set(0, 0, a + PI / 2); }
  return g;
}

// ── the jet ────────────────────────────────────────────────────────────
function buildJet() {
  const J = new THREE.Group(), refs = { };
  const F = new THREE.Group(); J.add(F); refs.F = F;
  // fuselage: nose, cockpit shoulders, spine; two engine nacelles; two intake trunks
  addShell(F, [
    { z: -9.9, yb: 2.0, yt: 2.2, hw: .06, n: 2 }, { z: -9.3, yb: 1.82, yt: 2.62, hw: .42, n: 2.1 }, { z: -8.2, yb: 1.65, yt: 3.0, hw: .72, n: 2.2 }, { z: -6.8, yb: 1.55, yt: 3.2, hw: .95, n: 2.5 },
    { z: -5.0, yb: 1.45, yt: 3.25, hw: 1.15, n: 3 }, { z: -3.0, yb: 1.3, yt: 3.2, hw: 1.3, n: 3.4 }, { z: 0, yb: 1.28, yt: 3.1, hw: 1.38, n: 3.6 }, { z: 3.0, yb: 1.4, yt: 3.0, hw: 1.3, n: 3.4 }, { z: 6.5, yb: 1.6, yt: 2.8, hw: 1.0, n: 3 }], 44);
  for (const sx of [-1, 1]) {
    addShell(F, [{ z: -6.7, yb: 1.5, yt: 2.95, hw: .48, cx: sx * 1.28, n: 4 }, { z: -5.4, yb: 1.36, yt: 3.05, hw: .6, cx: sx * 1.3, n: 4 }, { z: -3.0, yb: 1.28, yt: 3.0, hw: .72, cx: sx * 1.3, n: 3.6 }, { z: -.5, yb: 1.28, yt: 2.95, hw: .78, cx: sx * 1.12, n: 3 }, { z: 1.8, yb: 1.4, yt: 2.9, hw: .8, cx: sx * .95, n: 2.6 }], 28);
    addShell(F, [{ z: 1.6, yb: 1.5, yt: 2.9, hw: .82, cx: sx * .92, n: 2.4 }, { z: 4.0, yb: 1.45, yt: 2.9, hw: .82, cx: sx * .92, n: 2.3 }, { z: 7.0, yb: 1.5, yt: 2.82, hw: .78, cx: sx * .9, n: 2.2 }, { z: 9.2, yb: 1.58, yt: 2.74, hw: .7, cx: sx * .88, n: 2.1 }, { z: 9.8, yb: 1.62, yt: 2.7, hw: .66, cx: sx * .88, n: 2 }], 28);
    box(F, dark, .86, 1.5, .06, sx * 1.3, 2.28, -6.72);                                                                           // the intake mouth
    box(F, steel, .96, .06, .2, sx * 1.3, 1.46, -6.72); box(F, steel, .08, 1.6, .16, sx * 1.3 + sx * .46, 2.28, -6.7);            // the lower lip and the side lip
    for (let i = 0; i < 3; i++) box(F, burnt, .78, .04, .5, sx * 1.3, 1.75 + i * .5, -6.45, [.04, 0, 0]);                           // ramp plates
    // nozzles with petals, and the afterburner flame
    const n = new THREE.Group(); n.position.set(sx * .88, 2.15, 9.8); F.add(n); refs['nozzle' + sx] = n;
    cyl(n, burnt, .64, .5, 0, 0, .25, [PI / 2, 0, 0], 24, .66);
    cyl(n, dark, .52, .06, 0, 0, .1, [PI / 2, 0, 0], 20);
  }
  // canopy: bubble glass on a hinge, frame hoops, seat, pilot, stick, panel and HUD
  const cs = [{ z: -7.5, yb: 3.0, yt: 3.1, hw: .1, n: 2 }, { z: -7.1, yb: 3.0, yt: 3.55, hw: .38, n: 2.2 }, { z: -6.3, yb: 3.05, yt: 4.05, hw: .6, n: 2.4 }, { z: -5.0, yb: 3.1, yt: 4.2, hw: .66, n: 2.5 }, { z: -4.0, yb: 3.15, yt: 3.85, hw: .56, n: 2.5 }, { z: -3.4, yb: 3.15, yt: 3.45, hw: .34, n: 2.5 }];
  const can = new THREE.Group(); can.position.set(0, 3.2, -3.4); F.add(can); refs.canopy = can;
  const cg = new THREE.Group(); cg.position.set(0, -3.2, 3.4); can.add(cg);
  mesh(cg, loft(cs, 28, true), glassM, 0, 0, 0, null, false); for (const s of cs.slice(1)) ringTube(cg, s, .05, PI - .05, .022);
  for (const x of [-1, 1]) tube(cg, cs.map(q => [x * q.hw * .75, q.yb + (q.yt - q.yb) * .8, q.z]), .018, dark);
  box(F, steel, .9, .06, 3.2, 0, 3.1, -5.0);                                                                                    // the sill
  box(F, seatM, .56, .18, .56, 0, 3.32, -4.75); box(F, seatM, .6, .95, .16, 0, 3.8, -4.45, [-.08, 0, 0]); box(F, dark, .34, .3, .2, 0, 4.35, -4.42);
  box(F, new THREE.MeshStandardMaterial({ color: 0x4a5a3a, roughness: .9 }), .46, .6, .34, 0, 3.8, -4.7);                          // the pilot in a flight suit
  mesh(F, new THREE.SphereGeometry(.17, 14, 12), new THREE.MeshStandardMaterial({ color: 0xe6e6e0, roughness: .35 }), 0, 4.08, -4.72); mesh(F, new THREE.SphereGeometry(.15, 12, 10, 0, TAU, 0, PI * .55), dark, 0, 4.07, -4.82);
  cyl(F, dark, .02, .5, 0, 3.4, -5.6, [-.3, 0, 0], 8); mesh(F, new THREE.SphereGeometry(.04, 8, 6), dark, 0, 3.66, -5.68);
  box(F, dark, 1.1, .4, .35, 0, 3.35, -6.5, [-.4, 0, 0]); box(F, dark, .7, .3, .02, 0, 3.78, -6.3, [-.5, 0, 0]).material = new THREE.MeshStandardMaterial({ color: 0x80c8a0, transparent: true, opacity: .4 });
  box(F, new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: .7 }), 1.0, .5, .08, 0, 3.4, -3.85);
  // wings with their flaps and ailerons, tails, stabilators
  const sides = [-1, 1], sfs = [];
  refs.flap = []; refs.ail = []; refs.stab = []; refs.rud = [];
  for (const sx of sides) {
    const mx = (pts) => pts.map(([x, z]) => [sx * x, z]);
    const wing = surface(mx([[1, -3.2], [6.5, .4], [6.5, 1.8], [1, 4.6]]), .17, panelMat(), [0, 2.35, 0]); F.add(wing);
    const f0 = [sx * 1, 4.6], f1 = [sx * 3.6, 3.277], a1 = [sx * 6.5, 1.8];
    const axis = (p, q) => { const d = new THREE.Vector3(q[0] - p[0], 0, q[1] - p[1]).normalize(); if (d.x < 0) d.negate(); return d; };
    const flap = surface(mx([[1, 4.6], [3.6, 3.277], [3.6, 4.077], [1, 5.4]]), .12, panelMat(), [f0[0], 2.35, f0[1]]); F.add(flap); refs.flap.push({ g: flap, ax: axis(f0, f1) });
    const ail = surface(mx([[3.6, 3.277], [6.5, 1.8], [6.5, 2.6], [3.6, 4.077]]), .1, panelMat(), [f1[0], 2.35, f1[1]]); F.add(ail); refs.ail.push({ g: ail, ax: axis(f1, a1), sx });
    // tails: the fin canted out a little, its rudder on a vertical hinge
    const fin = new THREE.Group(); fin.position.set(sx * 1.75, 0, 0); fin.rotation.z = -sx * .06; F.add(fin);
    const fs = new THREE.Shape(); fs.moveTo(5.2, 2.9); fs.lineTo(7.3, 6.3); fs.lineTo(8.5, 6.3); fs.lineTo(8.5, 2.9); fs.closePath();
    const fgm = new THREE.ExtrudeGeometry(fs, { depth: .12, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 1 }); fgm.rotateY(-PI / 2); fgm.translate(.06, 0, 0); mesh(fin, fgm, tailMat());
    const rs = new THREE.Shape(); rs.moveTo(0, 2.9); rs.lineTo(0, 6.3); rs.lineTo(.6, 6.1); rs.lineTo(.7, 2.9); rs.closePath();
    const rg = new THREE.ExtrudeGeometry(rs, { depth: .1, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 1 }); rg.rotateY(-PI / 2); rg.translate(.05, 0, 0);
    const rud = new THREE.Group(); rud.position.set(0, 0, 8.5); fin.add(rud); mesh(rud, rg, tailMat()); refs.rud.push(rud);
    const stab = surface(mx([[1.5, 5.7], [5.0, 7.3], [5.0, 8.6], [1.5, 9.2]]), .14, panelMat(), [sx * 1.6, 2.4, 7.4]); F.add(stab); refs.stab.push(stab);
    // pylons and wing stores
    const py = new THREE.Group(); py.position.set(sx * 4.2, 2.2, .5); F.add(py); box(py, dark, .1, .35, 1.4, 0, -.15, 0);
    const aim9 = missile(2.8, .09); aim9.position.set(0, -.5, .1); py.add(aim9); (refs.sidewinders = refs.sidewinders || []).push({ g: aim9, par: py });
    for (let b = 0; b < 3; b++) { const bx = sx * (2.5 + b * 0.0), bz = -.1 + b * .0; }
  }
  // belly stores: four medium-range missiles under the intakes, a centreline tank, bomb racks under the wings
  refs.amraam = []; for (const sx of sides) for (const z of [-3.6, 1.0]) { const m = missile(3.6, .1); m.position.set(sx * 1.55, 1.15, z); F.add(m); refs.amraam.push({ g: m, home: m.position.clone() }); }
  const tankG = new THREE.Group(); F.add(tankG); refs.tank = tankG;
  { const tg = loft([{ z: -2.0, yb: 0, yt: .1, hw: .02, n: 2 }, { z: -1.2, yb: -.1, yt: .72, hw: .4, n: 2 }, { z: 0.6, yb: -.12, yt: .86, hw: .5, n: 2 }, { z: 2.2, yb: -.1, yt: .72, hw: .42, n: 2 }, { z: 3.0, yb: 0, yt: .2, hw: .06, n: 2 }], 20, true); mesh(tankG, tg, missM, 0, 0.62, 0.2); box(tankG, dark, .1, .3, 1.2, 0, 1.45, 0.2); for (const dx of [-1, 1]) box(tankG, dark, .02, .5, .5, dx * .5, .78, 2.9, [0, 0, dx * .6]); }
  refs.bombs = []; for (const sx of sides) for (let k = 0; k < 3; k++) { const g = new THREE.Group(); g.position.set(sx * (2.4 + k * .42), 1.78 - k * .0, 1.6 - k * .35 + 0); F.add(g); cyl(g, new THREE.MeshStandardMaterial({ color: 0x5b6540, roughness: .6, metalness: .3 }), .2, 2.2, 0, 0, 0, [PI / 2, 0, 0], 14); cyl(g, dark, .0, .5, 0, 0, -1.35, [-PI / 2, 0, 0], 12, .2); for (let i = 0; i < 4; i++) box(g, dark, .02, .5, .34, Math.cos(i * PI / 2) * .25, Math.sin(i * PI / 2) * .25, 1.0).rotation.z = i * PI / 2; refs.bombs.push({ g, home: g.position.clone() }); box(F, dark, .1, .3, 1.0, g.position.x, g.position.y + .22, g.position.z); }
  // speed brake, cannon port, arrestor hook, probe, lights
  const sbG = new THREE.Group(); sbG.position.set(0, 3.12, 3.9); F.add(sbG); refs.brake = sbG; box(sbG, panelMat(), 1.3, .06, 1.9, 0, .03, -.95);
  cyl(F, dark, .08, .3, 1.55, 2.9, -4.9, [PI / 2, 0, 0], 10); cyl(F, dark, .03, 1.7, 0, 2.05, -10.7, [PI / 2, 0, 0], 6); tube(F, [[0, 1.8, 6.4], [0, 1.4, 8.0], [0, 1.0, 9.4]], .03, dark);
  const mkLamp = (col, x, y, z, r = .09, em = .8) => { const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: em, roughness: .3 }); mesh(F, new THREE.SphereGeometry(r, 10, 8), m, x, y, z, null, false); return m; };
  mkLamp(0xff2020, -6.55, 2.35, 1.3, .07); mkLamp(0x20ff40, 6.55, 2.35, 1.3, .07); mkLamp(0xffffff, 0, 5.6, 9.2, .06); refs.beacon = mkLamp(0xff2020, 0, 3.3, 3.0, .1, 1.2);
  // landing gear
  const gearNose = new THREE.Group(); gearNose.position.set(0, 1.4, -6.0); F.add(gearNose); refs.gearNose = gearNose;
  cyl(gearNose, steel, .06, 1.05, 0, -.5, 0, null, 8); box(gearNose, dark, .06, .7, .08, 0, -.4, -.1); for (const sx of [-1, 1]) { const w = wheel(.32, .14); w.position.set(sx * .17, -1.07, 0); gearNose.add(w); } box(gearNose, steel, .4, .06, .06, 0, -1.07, 0);
  refs.gearMain = []; for (const sx of sides) { const g = new THREE.Group(); g.position.set(sx * 1.7, 1.55, 1.2); F.add(g); refs.gearMain.push({ g, sx }); cyl(g, steel, .09, 1.1, 0, -.5, 0, null, 10); box(g, dark, .08, .8, .12, 0, -.5, .14); const w = wheel(.52, .3); w.position.set(0, -1.05, 0); g.add(w); }
  // afterburner flames
  refs.flames = []; for (const sx of sides) {
    const n = refs['nozzle' + sx]; const mk = (r, h, colA, colB, op) => { const geo = new THREE.ConeGeometry(r, h, 20, 6, true); geo.rotateX(PI / 2); geo.translate(0, 0, h / 2 + .4); const p = geo.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const t = (p.getZ(i) - .4) / h; const c = new THREE.Color().lerpColors(colA, colB, Math.min(1, t * 1.4)); const k = (1 - t) ** 1.3; col.push(c.r * k, c.g * k, c.b * k); } geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: op, side: THREE.DoubleSide })); n.add(m); return m; };
    const outer = mk(.58, 6.5, new THREE.Color(1, .55, .15), new THREE.Color(.5, .2, .9), .8), inner = mk(.34, 3.6, new THREE.Color(1, .95, .8), new THREE.Color(.4, .6, 1), .95);
    refs.flames.push({ outer, inner }); outer.visible = inner.visible = false;
  }
  return { J, refs };
}
return () => { const made = buildJet(); return { group: made.J, refs: made.refs }; };
};
const made = {};
return { build(kind) { return (made[kind] || (made[kind] = kits[kind]()))(); } };
})();
