// Eight more aircraft for Vastlands: F-22, Su-35, MiG-31, P-51, AC-130, B-2, B-1B and the Harrier.
// Everything about them is here (stats, guns, models, how each one flies); public/vehicles.js only has the hooks: addAircraft().
// To add another aircraft from a file of its own, call window.PVP_VEHICLES.addAircraft(kind, { ...same fields as below }) and
// load that file after vehicles.js. Its kind also needs a line in VEHICLE_HP and its new guns in WEAPON_DAMAGE (server.js).
// Models face -z, stand on y = 0, and are in metres. No lettering or roundels on any of them.
(() => {
'use strict';
const V = window.PVP_VEHICLES;
if (!V?.addAircraft) return;
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// ── guns of their own ──────────────────────────────────────────────────
const GUNS = {
  vh_p51:    { name: 'Six .50 Cals',      dmg: 22,  ms: 40,   mag: 600, reload: 4000, speed: 240, color: 0xffcc55, size: .07, spread: .008, sound: 'mmg' },
  vh_hvar:   { name: '5 in Rockets',      dmg: 90,  ms: 220,  mag: 6,   reload: 6000, speed: 200, color: 0xff7722, size: .14, spread: .012, sound: 'rpg', splash: [5, 60], kind: 'rocket' },
  vh_bomb:   { name: 'Heavy Bombs',       dmg: 500, ms: 350,  mag: 24,  reload: 9000, speed: 60,  color: 0x2b2d30, size: .42, spread: 0,    sound: 'rpg', splash: [16, 350], arc: 1, kind: 'rocket', flight: 25000, big: true, bomb: true },
  vh_ac105:  { name: '105 mm Side Gun',   dmg: 350, ms: 2200, mag: 40,  reload: 6000, speed: 220, color: 0xffbb55, size: .26, spread: .002, sound: 'rpg', splash: [12, 240], kind: 'rocket', flight: 8000, big: true },
  vh_bofors: { name: '40 mm Side Gun',    dmg: 90,  ms: 260,  mag: 80,  reload: 4000, speed: 240, color: 0xffee88, size: .15, spread: .006, sound: 'gau19', splash: [4, 50], kind: 'rocket', flight: 6000 },
};

// ── flying on wings ────────────────────────────────────────────────────
function wings(v, dt, I, A) {
  const K = V.KINDS[v.kind], top = K.top, list = A.near(v.x, v.z, 40);
  if (!v.air) {
    if (I.fwd) v.speed += (I.fwd > 0 ? K.taxi : -40) * dt;
    v.speed = clamp(v.speed * Math.exp(-dt * (I.fwd ? .02 : .4)), 0, top * .6);
    v.yaw += clamp(clamp(wrap(euler.y - v.yaw), -1, 1) - I.side, -1, 1) * dt * .9 * Math.min(1, v.speed / 12);
    const nx = v.x - Math.sin(v.yaw) * v.speed * dt, nz = v.z - Math.cos(v.yaw) * v.speed * dt;
    if (A.blocked(list, nx, nz, 2, v.y, 4) || A.treeAt(nx, v.y + 2, nz, 3.5)) {
      if (v.speed > 20) { A.crash(v, A.velocityOf(v).setY(14)); return; }
      v.speed = 0;
    } else { v.x = nx; v.z = nz; }
    A.bound(v);
    v.y = A.floorAt(list, v.x, v.z, v.y + 2); v.roll = 0;
    v.pitch = clamp(Math.atan2(A.T(v.x - Math.sin(v.yaw) * 7, v.z - Math.cos(v.yaw) * 7) - A.T(v.x + Math.sin(v.yaw) * 7, v.z + Math.cos(v.yaw) * 7), 14), -.4, .4);
    if (v.speed > K.takeoff && (euler.x > .07 || v.speed > Math.min(K.takeoff * 1.7, top * .55))) { v.air = true; v.pitch = clamp(euler.x, .16, K.dive); v.y += 1.5; }
  } else {
    if (v.cobra > 0) v.pitch = v.path;                                     // (the flight goes on along its old line under a Cobra)
    v.speed = clamp(v.speed + (I.fwd > 0 ? K.accel : I.fwd < 0 ? -55 : 0) * dt - Math.sin(v.pitch) * 14 * dt, K.minSpeed, top);
    const yawStep = clamp(wrap(euler.y - v.yaw) * 1.6 - I.side * .7, -K.turn, K.turn);
    const b = MAP_BOUNDS[activeMapName] || MAP_BOUNDS.vastlands, edge = b && (Math.abs(v.x) > b.halfX * .72 || Math.abs(v.z) > b.halfZ * .72);
    v.yaw += (edge ? clamp(wrap(Math.atan2(v.x, v.z) - v.yaw), -1, 1) : yawStep) * dt;
    let want = clamp(euler.x, -K.dive, K.dive);
    if (v.speed < K.stall && !(v.cobra > 0)) want = Math.min(want, -.25);  // too slow: the nose drops
    if (v.y > 2500) want = Math.min(want, 0);
    v.pitch += clamp(want - v.pitch, -K.pitchRate * dt, K.pitchRate * dt);
    v.roll += (clamp(yawStep * 1.2 - I.side * .4, -1.2, 1.2) - v.roll) * Math.min(1, dt * 3);
    const cp = Math.cos(v.pitch), vy = Math.sin(v.pitch) * v.speed;
    v.x -= Math.sin(v.yaw) * cp * v.speed * dt; v.z -= Math.cos(v.yaw) * cp * v.speed * dt; v.y += vy * dt;
    if (v.cobra > 0) {                                                     // the nose stands right up and the whole belly is a brake
      v.cobra = Math.max(0, v.cobra - dt); v.path = v.pitch;
      v.speed = Math.max(K.minSpeed, v.speed * Math.exp(-dt * 1.1));
      if (v.cobra > 0) v.pitch += Math.sin(Math.min(1, (1 - v.cobra / 1.6) * 1.15) * PI) * 1.9;
    }
    A.bound(v);
    const floor = A.floorAt(A.near(v.x, v.z, 12), v.x, v.z, v.y);
    if (A.blocked(A.near(v.x, v.z, 12), v.x, v.z, 3, v.y, 4) || A.treeAt(v.x, v.y + 1, v.z, 4)) { A.crash(v, A.velocityOf(v)); return; }
    if (v.y <= floor) {
      const level = v.pitch > -.22 && v.speed < top * .65 && Math.abs(A.T(v.x - Math.sin(v.yaw) * 25, v.z - Math.cos(v.yaw) * 25) - floor) < 5;
      v.y = floor;
      if (!level) {                                                        // into a mountainside, or nose first
        if (A.slopeAt(v.x, v.z) > .4 || Math.sin(v.pitch) * v.speed < -55) A.explode(v); else A.crash(v, A.velocityOf(v).setY(12));
        return;
      }
      v.air = false; v.roll = 0;
    }
  }
  dress(v, A, I.fwd > 0);
}
function dress(v, A, burning) {
  const down = !v.air || v.y - A.T(v.x, v.z) < 15;
  if (v.refs.gearNose) v.refs.gearNose.visible = down;
  for (const g of v.refs.gearMain || []) g.g.visible = down;
  for (const f of v.refs.flames || []) { f.outer.visible = f.inner.visible = burning; if (burning) { const z = .85 + Math.random() * .3; f.outer.scale.set(1, 1, z); f.inner.scale.set(1, 1, z); } }
}

// ── the AC-130 flies circles by itself, so one person can work the guns ──
function gunship(v, dt, I, A) {
  if (!v.air) {
    wings(v, dt, I, A);
    if (v.air) { v.hold = 110; euler.y = v.yaw + PI / 2; euler.x = -.45; camera.quaternion.setFromEuler(euler); A.say('🎯 GUNS LIVE', 'Aim out of the left side · the plane circles by itself', '#88ccff', 3200); }
    return;
  }
  const K = V.KINDS[v.kind], was = v.yaw;
  v.speed = clamp(v.speed + (I.fwd ? I.fwd * 20 : (48 - v.speed) * .3) * dt, K.minSpeed, K.top);
  if (I.side) v.yaw -= I.side * K.turn * dt;
  else {                                                                   // the valley stays off the left wing, 230 m out
    const d = Math.hypot(v.x, v.z) || 1, tx = -v.x / d, tz = -v.z / d, around = Math.atan2(tz, -tx), inward = Math.atan2(-tx, -tz);
    const goal = around + wrap(inward - around) * clamp((d - 230) / 180, -.7, .9);
    v.yaw += clamp(wrap(goal - v.yaw), -K.turn * dt, K.turn * dt);
  }
  v.hold = clamp((v.hold ?? 110) + I.up * 30 * dt, 60, 400);
  const goal = Math.max(v.hold, A.T(v.x - Math.sin(v.yaw) * 130, v.z - Math.cos(v.yaw) * 130) + 45, A.T(v.x, v.z) + 45), climb = clamp((goal - v.y) * .6, -14, 18);
  v.y += climb * dt;
  v.pitch += (Math.atan2(climb, v.speed) - v.pitch) * Math.min(1, dt * 2);
  v.roll += (clamp(wrap(v.yaw - was) / Math.max(dt, .001), -1, 1) * .45 - v.roll) * Math.min(1, dt * 2);
  v.x -= Math.sin(v.yaw) * v.speed * dt; v.z -= Math.cos(v.yaw) * v.speed * dt;
  A.bound(v);
  if (A.blocked(A.near(v.x, v.z, 14), v.x, v.z, 4, v.y, 5) || A.treeAt(v.x, v.y + 1, v.z, 5) || v.y <= A.T(v.x, v.z)) { A.crash(v, A.velocityOf(v)); return; }
  euler.y += wrap(v.yaw - was); camera.quaternion.setFromEuler(euler);     // your aim turns with the plane
  dress(v, A, false);
}
// only what is out of the left side, and not above the wing
const leftSide = (v, dir) => dir.x * -Math.cos(v.yaw) + dir.z * Math.sin(v.yaw) > .25 && dir.y < .35;

// ── the Harrier: straight up, hover, then away ─────────────────────────
function harrier(v, dt, I, A) {
  if (!v.hover) return wings(v, dt, I, A);
  v.rotor = Math.min(17, v.rotor + dt * 9);
  v.yaw += wrap(euler.y - v.yaw) * Math.min(1, dt * 2.6);
  const s = Math.sin(euler.y), c = Math.cos(euler.y), floorNow = A.floorAt(A.near(v.x, v.z, 8), v.x, v.z, v.y), flying = v.y > floorNow + .3;
  const go = v.rotor > 11 && (flying || I.up > 0), tx = go ? (-s * I.fwd + c * I.side) * 32 : 0, tz = go ? (-c * I.fwd - s * I.side) * 32 : 0, k = Math.min(1, dt * 1.3);
  v.vx += (tx - v.vx) * k; v.vz += (tz - v.vz) * k;
  v.vy += ((v.rotor > 11 ? I.up * 13 : flying ? -6 : 0) - v.vy) * Math.min(1, dt * 2.5);
  const nx = v.x + v.vx * dt, nz = v.z + v.vz * dt, list = A.near(nx, nz, 12), speed = Math.hypot(v.vx, v.vz);
  if (speed > 16 && v.y > A.T(nx, nz) + 1.5 && A.treeAt(nx, v.y + 1.5, nz, 2.5)) { A.crash(v, A.velocityOf(v)); return; }
  if (A.blocked(list, nx, nz, 2.4, v.y + .6, 2.6)) { v.vx *= -.3; v.vz *= -.3; } else { v.x = nx; v.z = nz; }
  A.bound(v);
  v.y = Math.min(2500, v.y + v.vy * dt);
  const floor = A.floorAt(list, v.x, v.z, v.y);
  if (v.y <= floor) {
    if (v.vy < -12) { A.explode(v); return; }
    v.y = floor; v.vy = Math.max(0, v.vy);
    if (I.up <= 0) { v.vx *= Math.exp(-dt * 4); v.vz *= Math.exp(-dt * 4); }
  }
  v.air = v.y > floor + .5;
  const lean = Math.min(1, dt * 4);
  v.pitch += ((s * v.vx + c * v.vz) / 32 * .2 - v.pitch) * lean; v.roll += ((s * v.vz - c * v.vx) / 32 * .22 - v.roll) * lean;
  dress(v, A, false);
}
function switchHover(v, A) {
  if (v.hover) {
    v.hover = false;
    if (v.air) { v.speed = Math.max(55, Math.hypot(v.vx, v.vz)); v.pitch = clamp(euler.x, .05, .6); v.yaw = euler.y; } else v.speed = 0;
  } else {
    const flat = Math.cos(v.pitch) * v.speed, keep = Math.min(32, flat);
    v.vx = -Math.sin(v.yaw) * keep; v.vz = -Math.cos(v.yaw) * keep; v.vy = v.air ? clamp(Math.sin(v.pitch) * v.speed, -6, 6) : 0;
    v.hover = true; v.rotor = 17;
  }
  A.say(v.hover ? 'HOVER' : 'JET FLIGHT', v.hover ? 'Space up · Ctrl down · WASD move' : 'W throttle · look to steer', '#88ccff', 2000);
}
function cobra(v, A) {
  const now = performance.now();
  if (!v.air || v.cobra > 0 || v.speed < 55 || now - (v.cobraAt || 0) < 5000) return;
  v.cobra = 1.6; v.cobraAt = now; v.path = v.pitch;
  A.say('🐍 COBRA', '', '#ffcc66', 900);
}

// ── building blocks for the models ─────────────────────────────────────
const M = {};
const mat = (color, extra) => M[color + JSON.stringify(extra || 0)] || (M[color + JSON.stringify(extra || 0)] = new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: .35, ...extra }));
// painted panels: these are what the camo wrap goes over
const paint = (color, extra) => mat(color, { ...extra, userData: { paint: true } });
const dark = () => mat(0x17191c), steel = () => mat(0x71777d, { metalness: .8, roughness: .4 }), glass = () => mat(0x8fb4c8, { transparent: true, opacity: .45, roughness: .1 });
function add(p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; p.add(o); return o; }
const box = (p, m, w, h, d, x, y, z, rx, ry, rz) => add(p, new THREE.BoxGeometry(w, h, d), m, x, y, z, rx, ry, rz);
// a tube lying fore and aft: radius `front` at the nose end, `back` at the tail end
const pipe = (p, m, front, back, len, x, y, z, seg = 16) => add(p, new THREE.CylinderGeometry(back, front, len, seg), m, x, y, z, PI / 2);
const group = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
// a fuselage through [z, centre height, half width, half height] rings; `n` squares its section off
function hull(p, m, rings, x = 0, n = 2.2, seg = 20) {
  const pos = [], idx = [], e = 2 / n;
  for (const [z, cy, rx, ry] of rings) for (let j = 0; j < seg; j++) { const a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a); pos.push(x + rx * Math.sign(c) * Math.abs(c) ** e, cy + ry * Math.sign(s) * Math.abs(s) ** e, z); }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
  for (const [i, front] of [[0, true], [rings.length - 1, false]]) { const k = pos.length / 3; pos.push(x, rings[i][1], rings[i][0]); for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; if (front) idx.push(k, b, a); else idx.push(k, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const flat = g.toNonIndexed(); g.dispose(); flat.computeVertexNormals();
  return add(p, flat, m);
}
// a flat plate cut to a plan view: [x, z] corners, `t` thick
function plate(p, m, pts, t, x = 0, y = 0, z = 0) {
  const s = new THREE.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, -b) : s.moveTo(a, -b)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.rotateX(-PI / 2); g.translate(0, -t / 2, 0);
  return add(p, g, m, x, y, z);
}
// the same plate on both sides
const pair = (p, m, pts, t, y, x = 0) => { for (const s of [1, -1]) plate(p, m, pts.map(([a, b]) => [a * s, b]), t, x * s, y, 0); };
// an upright fin: [z, height] corners, standing at x and leaning outward by `cant`
function fin(p, m, pts, t, x, y, cant = 0) {
  const s = new THREE.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.rotateY(-PI / 2); g.translate(t / 2, 0, 0);
  const at = group(p, x, y, 0); at.rotation.z = -Math.sign(x || 1) * cant; add(at, g, m);
  return at;
}
const canopy = (p, x, y, z, w, h, d) => { const o = add(p, new THREE.SphereGeometry(1, 18, 10), glass(), x, y, z); o.scale.set(w, h, d); return o; };
function wheel(p, x, y, z, r) { add(p, new THREE.CylinderGeometry(r, r, r * .7, 16), mat(0x151515, { roughness: .9, metalness: 0 }), x, y, z, 0, 0, PI / 2); add(p, new THREE.CylinderGeometry(r * .45, r * .45, r * .75, 10), steel(), x, y, z, 0, 0, PI / 2); }
// three legs with wheels on the ground; the legs reach up to `h`
function gear(root, refs, h, noseZ, mains, r = .45) {
  const leg = (x, z, rad, twin) => { const g = group(root, x, 0, z); box(g, steel(), .16, h - rad, .16, 0, (h + rad) / 2, 0); if (twin) { for (const s of [-1, 1]) wheel(g, s * rad * .5, rad, 0, rad); } else wheel(g, 0, rad, 0, rad); return g; };
  refs.gearNose = leg(0, noseZ, r * .75, true);
  refs.gearMain = mains.map(([x, z]) => ({ g: leg(x, z, r, false) }));
}
function flame(p, refs, x, y, z, r) {
  refs.flames = refs.flames || [];
  const cone = (rad, len, color, op) => { const g = new THREE.ConeGeometry(rad, len, 14, 1, true); g.rotateX(PI / 2); g.translate(0, 0, len / 2); const o = add(p, g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), x, y, z); o.castShadow = false; o.visible = false; return o; };
  refs.flames.push({ outer: cone(r, r * 9, 0xff8a3a, .55), inner: cone(r * .55, r * 5.5, 0xaad4ff, .85) });
}
function nozzle(p, refs, x, y, z, r, len = .9) { pipe(p, mat(0x3b3936, { metalness: .85 }), r * 1.12, r * .92, len, x, y, z); pipe(p, dark(), r * .72, r * .72, len + .02, x, y, z + .02); flame(p, refs, x, y, z + len / 2, r * .7); }
function missileMesh(p, x, y, z, len = 2.6) { pipe(p, mat(0xdcdcd6), .1, .1, len, x, y, z, 8); pipe(p, dark(), .01, .1, .4, x, y, z - len / 2 - .2, 8); for (const [w, h] of [[.5, .03], [.03, .5]]) box(p, dark(), w, h, .3, x, y, z + len / 2 - .2); }
// bay doors on the belly: two leaves that swing down
function doors(p, refs, m, w, len, x, y, z) { refs.doors = refs.doors || []; for (const s of [1, -1]) { const h = group(p, x + s * w, y, z); box(h, m, w, .06, len, -s * w / 2, 0, 0); refs.doors.push({ g: h, s }); } }
function prop(p, refs, x, y, z, r, blades, spinner) {
  refs.props = refs.props || [];
  const hub = group(p, x, y, z);
  for (let i = 0; i < blades; i++) { const b = group(hub, 0, 0, 0); b.rotation.z = i / blades * TAU; box(b, dark(), r * .1, r, .05, 0, r / 2 + .1, 0, 0, .35, 0); box(b, mat(0xd8b020), r * .1, r * .09, .06, 0, r + .06, 0, 0, .35, 0); }
  pipe(p, spinner || steel(), .03, .28, .6, x, y, z - .3, 12);
  refs.props.push(hub);
}
const done = (root, refs) => ({ group: root, refs });

// ── the eight ──────────────────────────────────────────────────────────
function f22() {
  const root = new THREE.Group(), refs = {}, skin = paint(0x848c93), dim = paint(0x6c737a), y = 2.2;
  hull(root, skin, [[-8.6, y, .05, .05], [-7.4, y, .5, .34], [-5.6, y + .05, .95, .62], [-3, y, 1.7, .78], [1, y, 2.0, .72], [5, y, 1.75, .6], [7.4, y, 1.45, .45]], 0, 3.4);
  for (const s of [1, -1]) { hull(root, dim, [[-4.6, y - .1, .42, .5], [-2, y - .05, .55, .55], [1, y - .05, .5, .5]], s * 1.55, 4); box(root, dark(), .7, .85, .08, s * 1.55, y - .1, -4.62); }
  pair(root, skin, [[1.6, -2.6], [6.1, 1.6], [6.1, 2.9], [1.6, 4.4]], .16, y);
  pair(root, dim, [[1.4, 4.6], [4.2, 6.6], [4.2, 7.8], [2.4, 8.8], [1.4, 7.4]], .12, y);
  pair(root, dim, [[.5, -6.4], [1.9, -3.2], [.5, -3.2]], .1, y + .1);
  for (const s of [1, -1]) fin(root, skin, [[3.2, 0], [5.6, 2.9], [6.9, 2.9], [6.6, 0]], .14, s * 1.55, y + .55, .48);
  for (const s of [1, -1]) { box(root, mat(0x3b3936, { metalness: .85 }), 1.05, .5, 1.1, s * .72, y, 7.6); box(root, dark(), .85, .32, .06, s * .72, y, 8.18); flame(root, refs, s * .72, y, 8.2, .36); }
  canopy(root, 0, y + .66, -4.7, .55, .55, 1.6);
  doors(root, refs, dim, .75, 3.4, 0, y - .74, .2); missileMesh(root, -.35, y - .55, .2); missileMesh(root, .35, y - .55, .2);
  gear(root, refs, y - .5, -5, [[-1.9, 1.4], [1.9, 1.4]], .5);
  return done(root, refs);
}
function su35() {
  const root = new THREE.Group(), refs = {}, skin = paint(0x7f9ab6), deep = paint(0x56708c), radome = mat(0xc8ced4), y = 2.5;
  hull(root, radome, [[-10.4, y, .04, .04], [-9, y, .42, .42], [-7.6, y + .02, .66, .66]]);
  hull(root, skin, [[-7.6, y + .02, .66, .66], [-5, y + .15, .8, .78], [-2, y + .1, 1.0, .7], [2, y, .8, .55], [6, y, .45, .35], [9.6, y, .12, .12]]);
  for (const s of [1, -1]) { hull(root, deep, [[-2.6, y - .5, .55, .55], [1, y - .45, .65, .62], [5, y - .2, .65, .65], [7.6, y - .15, .55, .55]], s * 1.45, 2.8); box(root, dark(), .85, .85, .08, s * 1.45, y - .5, -2.62); nozzle(root, refs, s * 1.45, y - .15, 8.2, .55, 1.2); }
  pair(root, skin, [[.6, -5.4], [2.0, -1.6], [6.9, 2.3], [6.9, 3.6], [1.2, 3.9]], .18, y);
  pair(root, deep, [[1.8, 4.9], [4.7, 7.3], [4.7, 8.4], [1.8, 8.0]], .12, y - .1);
  for (const s of [1, -1]) { fin(root, skin, [[2.6, 0], [5.4, 3.6], [6.8, 3.6], [6.6, 0]], .14, s * 2.1, y + .2, .06); fin(root, deep, [[4.4, 0], [6.4, -1.1], [7.0, 0]], .1, s * 2.1, y - .6); missileMesh(root, s * 6.95, y + .02, 2.6, 2.8); missileMesh(root, s * 4, y - .4, 1.6); }
  canopy(root, 0, y + .8, -5.4, .55, .6, 1.7);
  gear(root, refs, y - .6, -5.6, [[-1.9, .8], [1.9, .8]], .55);
  return done(root, refs);
}
function mig31() {
  const root = new THREE.Group(), refs = {}, skin = paint(0xb4b9be), deep = paint(0x8c9298), y = 2.5;
  hull(root, mat(0x5f656b), [[-11, y, .04, .04], [-9.4, y, .48, .48], [-7.8, y, .72, .7]]);
  hull(root, skin, [[-7.8, y, .72, .7], [-4, y + .2, .9, .85], [0, y + .1, 1.0, .75], [6, y, .8, .6], [8.6, y, .4, .3]]);
  for (const s of [1, -1]) { hull(root, skin, [[-4.2, y - .1, .68, .85], [0, y - .1, .75, .85], [5, y - .05, .8, .8], [8.2, y, .75, .75]], s * 1.5, 4.5); box(root, dark(), 1.1, 1.45, .08, s * 1.5, y - .1, -4.22); nozzle(root, refs, s * 1.45, y, 8.8, .72, 1.3); }
  pair(root, skin, [[2.2, -2.4], [6.6, 2.4], [6.6, 3.9], [2.2, 3.6]], .18, y + .5);
  pair(root, deep, [[2.2, 5.4], [4.9, 8.4], [4.9, 9.5], [2.2, 9.2]], .14, y - .1);
  for (const s of [1, -1]) { fin(root, skin, [[3.6, 0], [6.4, 3.4], [7.9, 3.4], [7.8, 0]], .16, s * 1.9, y + .75, .14); fin(root, deep, [[4.6, 0], [6.6, -1.2], [7.6, 0]], .1, s * 1.9, y - .75, .2); missileMesh(root, s * .65, y - .95, 0, 3.6); missileMesh(root, s * 3.8, y + .15, 1.4, 3.2); }
  canopy(root, 0, y + .82, -6, .5, .42, 1.5); canopy(root, 0, y + .92, -4.2, .48, .36, .9);
  gear(root, refs, y - .7, -6.2, [[-2.1, 1], [2.1, 1]], .6);
  return done(root, refs);
}
function p51() {
  const root = new THREE.Group(), refs = {}, skin = paint(0xc4c9ce, { metalness: .65, roughness: .35 }), nose = mat(0xd8b020), olive = mat(0x4a5230, { metalness: .1 }), y = 1.95;
  hull(root, nose, [[-4.3, y, .42, .44], [-3.6, y, .52, .58]]);
  hull(root, skin, [[-3.6, y, .52, .58], [-2, y, .56, .72], [0, y, .54, .72], [2.4, y + .12, .34, .46], [4.6, y + .28, .1, .18]]);
  box(root, olive, .5, .06, 1.9, 0, y + .7, -2.5);
  pair(root, skin, [[.4, -1.3], [5.6, -.5], [5.6, .45], [.4, 1.3]], .14, y - .5);
  pair(root, skin, [[.1, 3.4], [2.1, 3.8], [2.1, 4.4], [.1, 4.55]], .09, y + .3);
  fin(root, skin, [[2.8, 0], [3.9, 1.75], [4.55, 1.75], [4.8, 0]], .11, 0, y + .35);
  hull(root, skin, [[-.6, y - .8, .28, .2], [.2, y - .85, .36, .28], [1.8, y - .6, .24, .14]], 0, 3);
  box(root, dark(), .5, .3, .06, 0, y - .82, -.62);
  canopy(root, 0, y + .72, -.2, .36, .42, 1.0);
  for (const s of [1, -1]) { for (let i = 0; i < 3; i++) pipe(root, dark(), .03, .03, .5, s * (1.8 + i * .28), y - .5, -1.15, 6); for (let i = 0; i < 3; i++) box(root, dark(), .06, .06, .28, s * .56, y + .12, -2.9 + i * .35); }
  prop(root, refs, 0, y, -4.45, 1.55, 4, nose);
  const leg = x => { const g = group(root, x, 0, -.6); box(g, steel(), .12, y - .75, .12, 0, (y - .75) / 2 + .15, 0); wheel(g, 0, .34, 0, .34); return { g }; };
  refs.gearMain = [leg(-1.6), leg(1.6)];
  refs.gearNose = group(root, 0, 0, 3.8); box(refs.gearNose, steel(), .08, 1.4, .08, 0, .9, 0); wheel(refs.gearNose, 0, .17, 0, .17);
  return done(root, refs);
}
function ac130() {
  const root = new THREE.Group(), refs = {}, skin = paint(0x5d646b), deep = paint(0x474d53), y = 3.4;
  hull(root, deep, [[-12.6, y - .5, .1, .1], [-11.6, y - .4, 1.0, .8]]);
  hull(root, skin, [[-11.6, y - .4, 1.0, .8], [-9.6, y, 1.9, 1.9], [-4, y, 2.1, 2.15], [4, y, 2.1, 2.15], [8, y + .9, 1.3, 1.2], [12.6, y + 1.7, .35, .3]], 0, 2.8);
  for (let i = 0; i < 4; i++) box(root, glass(), .62, .55, .08, -1.0 + i * .66, y + .95, -10.55, -.55, 0, 0);
  pair(root, skin, [[1.2, -3.2], [16, -2.2], [16, -.4], [1.2, .9]], .34, y + 2.25);
  for (const x of [5, 10]) for (const s of [1, -1]) { hull(root, deep, [[-4.9, y + 1.8, .5, .55], [-2.6, y + 1.85, .55, .6], [.4, y + 2.1, .2, .2]], s * x); prop(root, refs, s * x, y + 1.8, -5.25, 2.1, 6); }
  for (const s of [1, -1]) hull(root, deep, [[-3.4, 1.6, .25, .4], [-1.8, 1.7, .7, .85], [2.6, 1.7, .65, .8], [4.2, 1.9, .2, .3]], s * 2.1, 2.6);   // the wheel fairings
  fin(root, skin, [[6.6, 0], [10.6, 5.4], [13.0, 5.4], [12.6, 0]], .3, 0, y + 1.9);
  pair(root, skin, [[.4, 8.8], [6, 10.6], [6, 11.9], [.4, 12.2]], .2, y + 1.6);
  // the guns, all out of the left side
  for (const [z, len, r] of [[2.6, 2.6, .24], [-1.2, 2.2, .14], [-5.6, 1.5, .09]]) { box(root, dark(), .35, 1.0, 1.1, -2.05, y - .35, z); add(root, new THREE.CylinderGeometry(r * .8, r, len, 10), dark(), -2.1 - len / 2, y - .45, z, 0, 0, PI / 2); }
  gear(root, refs, y - 1.6, -8.8, [[-2.4, -.6], [2.4, -.6], [-2.4, 1.8], [2.4, 1.8]], .75);
  return done(root, refs);
}
function b2() {
  const root = new THREE.Group(), refs = {}, skin = paint(0x363a40, { roughness: .7 }), deep = paint(0x25282d, { roughness: .8 }), y = 2.5;
  pair(root, skin, [[0, -7], [17, 3.0], [16.2, 4.2], [10.6, 1.9], [7.2, 4.9], [3.6, 2.8], [0, 5.6]], .34, y);
  hull(root, skin, [[-6.4, y + .05, .3, .12], [-4, y + .35, 1.7, .75], [-1, y + .4, 2.3, .9], [3, y + .2, 1.7, .5], [5.2, y, .5, .2]], 0, 2.6);
  for (const s of [1, -1]) { hull(root, skin, [[-2.6, y + .3, .8, .45], [0, y + .35, 1.0, .5], [3.0, y + .12, .6, .25]], s * 3.6, 2.6); box(root, deep, 1.35, .42, .1, s * 3.6, y + .42, -2.55, -.5, 0, 0); box(root, dark(), 1.2, .06, 1.2, s * 3.5, y + .42, 2.6); }
  for (const s of [1, -1]) box(root, glass(), 1.05, .42, .08, s * .62, y + .92, -4.15, -.75, -s * .35, 0);
  for (const s of [1, -1]) doors(root, refs, deep, .7, 3.4, s * 1.55, y - .24, .2);
  gear(root, refs, y - .2, -3.8, [[-3.4, .8], [3.4, .8]], .65);
  return done(root, refs);
}
function b1b() {
  const root = new THREE.Group(), refs = {}, skin = paint(0x585f68), deep = paint(0x424850), y = 3.4;
  hull(root, deep, [[-14, y, .06, .06], [-12.4, y, .55, .55]]);
  hull(root, skin, [[-12.4, y, .55, .55], [-9, y + .2, 1.1, 1.15], [-4, y, 1.5, 1.2], [4, y, 1.4, 1.1], [10, y + .2, .8, .75], [13.6, y + .35, .15, .2]], 0, 2.4);
  pair(root, skin, [[.8, -8], [4.6, -1.6], [4.6, 3.4], [.8, 5.6]], .5, y - .1);        // the fixed wing roots
  refs.wings = [];
  for (const s of [1, -1]) { const pivot = group(root, s * 4.1, y - .1, -.2); plate(pivot, skin, [[0, -1.6], [s * 9.2, .7], [s * 9.2, 1.9], [0, 2.2]], .24); refs.wings.push({ g: pivot, s }); }
  for (const s of [1, -1]) {
    box(root, deep, 2.3, 1.15, 5.2, s * 2.7, y - 1.05, 2.2); box(root, dark(), 2.0, .9, .08, s * 2.7, y - 1.05, -.45);
    for (const d of [-.55, .55]) nozzle(root, refs, s * 2.7 + d, y - 1.05, 5.3, .48, 1.0);
    box(root, glass(), .6, .4, .08, s * .42, y + 1.05, -9.9, -.7, -s * .3, 0);
    box(root, deep, 1.6, .06, .7, s * 1.3, y - .2, -10.2);                            // the little foreplanes
  }
  fin(root, skin, [[7.0, 0], [11.4, 5.4], [13.2, 5.4], [12.6, 0]], .24, 0, y + .7);
  pair(root, deep, [[.2, 9.2], [5.2, 12.4], [5.2, 13.2], [.2, 12.6]], .16, y + 2.2);
  doors(root, refs, deep, .7, 5.2, 0, y - 1.2, -4);
  gear(root, refs, y - 1.0, -8.6, [[-2.0, -.2], [2.0, -.2]], .8);
  return done(root, refs);
}
function harrierModel() {
  const root = new THREE.Group(), refs = {}, skin = paint(0x77808a), deep = paint(0x545c65), y = 2.0;
  hull(root, deep, [[-6.6, y, .05, .05], [-5.6, y, .36, .36]]);
  hull(root, skin, [[-5.6, y, .36, .36], [-3.4, y + .15, .7, .78], [-1, y + .1, .95, .85], [2, y + .1, .75, .65], [5, y + .25, .3, .3], [6.6, y + .35, .12, .12]]);
  for (const s of [1, -1]) { hull(root, skin, [[-3.0, y, .45, .62], [-1.4, y, .55, .66], [.4, y, .42, .48]], s * 1.05); add(root, new THREE.CylinderGeometry(.46, .46, .1, 16), dark(), s * 1.05, y, -3.04, PI / 2); }
  for (const s of [1, -1]) {                                                            // wings that droop, with a little wheel at each tip
    const w = group(root, 0, y + .75, 0); w.rotation.z = -s * .1;
    plate(w, skin, [[s * .5, -1.6], [s * 4.6, .9], [s * 4.6, 1.7], [s * .5, 1.9]], .14);
    missileMesh(w, s * 2.2, -.38, .2, 2.4); box(w, steel(), .08, .9, .08, s * 3.7, -.5, 1.0); wheel(w, s * 3.7, -1.0, 1.0, .2);
  }
  pair(root, deep, [[.2, 4.4], [2.3, 5.7], [2.3, 6.3], [.2, 6.0]], .1, y + .2);
  fin(root, skin, [[3.6, 0], [5.6, 2.3], [6.5, 2.3], [6.4, 0]], .14, 0, y + .45);
  refs.nozzles = [];
  for (const s of [1, -1]) for (const z of [-.7, 1.7]) { const n = group(root, s * 1.35, y - .25, z); pipe(n, mat(0x3b3936, { metalness: .85 }), .3, .26, .8, s * .1, 0, .25, 12); pipe(n, dark(), .2, .2, .82, s * .1, 0, .26, 12); refs.nozzles.push(n); }
  canopy(root, 0, y + .78, -3.4, .45, .55, 1.2);
  gear(root, refs, y - .5, -3.2, [[0, 1.0]], .48);
  return done(root, refs);
}

// ── moving parts, for yours and for other people's ─────────────────────
function anim(v, dt, on, own) {
  const r = v.refs, now = performance.now();
  if (!own && v.driver) {
    const moved = Math.hypot(v.x - (v.seenX ?? v.x), v.z - (v.seenZ ?? v.z)) / Math.max(dt, .001);
    v.seenX = v.x; v.seenZ = v.z; v.speed += (Math.min(moved, 300) - v.speed) * Math.min(1, dt * 1.5);
    if (V.KINDS[v.kind].vtol) v.hover = v.speed < 36;
  }
  for (const p of r.props || []) p.rotation.z += dt * (on ? 38 : 0);
  if (r.doors) { v.bay = clamp((v.bay || 0) + (now < (v.bayUntil || 0) ? 4 : -2) * dt, 0, 1); for (const d of r.doors) d.g.rotation.z = d.s * v.bay * 1.5; }
  if (r.wings) { v.sweep = (v.sweep || 0) + (clamp((v.speed - 80) / 90, 0, 1) - (v.sweep || 0)) * Math.min(1, dt * 1.5); for (const w of r.wings) w.g.rotation.y = -w.s * v.sweep * .75; }
  if (r.nozzles) { v.down = (v.down || 0) + ((v.hover ? 1 : 0) - (v.down || 0)) * Math.min(1, dt * 4); for (const n of r.nozzles) n.rotation.x = v.down * PI / 2; }
}

// ── the roster ─────────────────────────────────────────────────────────
// hp · half [width, length, height] · eye = first person · cam = [back, up] · top / takeoff / stall / minSpeed in m/s · turn and pitchRate in rad/s
// pad: its place on the flight line, seen from the team that spawns at +z (the other team's is the same, turned round)
const hint = (mouse, touch) => ({ how: mouse, howTouch: touch });
const JET = hint('W throttle · look to steer · look up to take off · 9 camera · F out', 'Stick up for throttle · look up to take off');
const fighter = { alt: 'gun', fly: true, wings: true, drive: wings, anim, icon: '✈️', dive: 1.2, boom: 1.6, taxi: 28, shots: [[0, 2.2, -9.5], [3.2, 1.6, -1.5]], cam: [30, 7] };
const ALL = {
  f22:     { ...fighter, ...JET, name: 'F-22 Raptor', camo: [0x7a838e, 0x4b535e, 0xaab1ba, .5], hp: 900, stealth: true, top: 235, takeoff: 52, stall: 58, minSpeed: 35, accel: 45, turn: 1.2, pitchRate: 1.1,
             half: [5, 8.5, 4.5], eye: [0, 3.45, -4.6], build: f22, pad: [-115, 310], slots: [['vh_autocannon'], ['vh_missile']] },
  su35:    { ...fighter, name: 'Su-35 Flanker-E', camo: [0x86a6c8, 0x3f5c86, 0xd2dde8, .55], hp: 1050, top: 215, takeoff: 50, stall: 55, minSpeed: 30, accel: 42, turn: 1.25, pitchRate: 1.3,
             half: [5.5, 10, 5], eye: [0, 3.9, -5.3], build: su35, pad: [-129.5, 310], slots: [['vh_autocannon', 'vh_minigun'], ['vh_missile']],
             ...hint('W throttle · look to steer · Space Cobra · 9 camera · F out', 'Stick up for throttle · COBRA does the trick'), keys: { Space: cobra }, special: { code: 'Space', label: 'COBRA' } },
  mig31:   { ...fighter, ...JET, name: 'MiG-31 Foxhound', camo: [0x9aa29a, 0x56604f, 0xc4c8c0, .5], hp: 1000, top: 250, takeoff: 65, stall: 72, minSpeed: 48, accel: 55, turn: .55, pitchRate: .7, taxi: 30,
             half: [5, 10.5, 5], eye: [0, 3.75, -5.7], cam: [33, 7], build: mig31, pad: [-144, 310], slots: [['vh_autocannon'], ['vh_missile']] },
  p51:     { ...fighter, ...JET, name: 'P-51 Mustang', camo: [0x66703f, 0x343b22, 0x8d7448, 1], hp: 550, top: 90, takeoff: 30, stall: 32, minSpeed: 22, accel: 20, turn: 1.16, pitchRate: 1.15, taxi: 15, boom: 1,
             half: [4.5, 5, 3.5], eye: [0, 2.95, -.1], cam: [17, 4.5], shots: [[2.1, 1.45, -1.6], [2.4, 1.3, -.8]], build: p51, pad: [-88, 310], slots: [['vh_p51'], ['vh_hvar']] },
  harrier: { ...fighter, name: 'AV-8B Harrier II', camo: [0x56704c, 0x2a3830, 0x87909a, .8], hp: 900, vtol: true, top: 170, takeoff: 45, stall: 45, minSpeed: 35, accel: 35, turn: 1.2, pitchRate: 1.2, drive: harrier,
             half: [4.6, 6.8, 4], eye: [0, 3.15, -3.3], cam: [23, 6], shots: [[0, 1.3, -6.5], [2.4, 2.0, -1]], build: harrierModel, pad: [-101, 310], slots: [['vh_autocannon'], ['vh_rockets']],
             ...hint('Space up · Ctrl down · WASD move · G jet flight · F out', 'Stick to fly · JUMP up · CROUCH down · HOVER / JET changes how it flies'), keys: { KeyG: switchHover }, special: { code: 'KeyG', label: 'HOVER / JET' },
             foot: v => (v.hover ? 'G: HOVER' : 'G: JET') },
  ac130:   { ...fighter, name: 'AC-130 Gunship', camo: [0x59636c, 0x2d333b, 0x848d95, .4], hp: 3000, top: 77, takeoff: 36, stall: 34, minSpeed: 32, accel: 16, turn: .5, pitchRate: .5, taxi: 14, dive: .5, boom: 2.2, drive: gunship, oneSide: true, aim: leftSide,
             half: [10, 13, 8], eye: [-3.0, 4.3, -3.0], cam: [48, 12], shots: [[-4.9, 2.95, 2.6], [-4.5, 2.95, -1.2]], build: ac130, pad: [-215, 310], slots: [['vh_ac105'], ['vh_bofors']],
             ...hint('W takes off · then aim out of the left side · click 105 mm, right click 40 mm · A D steer · Space Ctrl height', 'Stick up to take off · aim out of the left side'),
             foot: v => (v.air ? 'GUNS ON THE LEFT' : '') },
  b2:      { ...fighter, name: 'B-2 Spirit', camo: [0x3b4048, 0x1b1e23, 0x5d646e, .35], hp: 1100, stealth: true, top: 150, takeoff: 55, stall: 55, minSpeed: 40, accel: 24, turn: .66, pitchRate: .6, taxi: 18, dive: .7, boom: 2,
             half: [13, 7, 3.6], eye: [0, 4.0, -4.6], cam: [42, 14], alt: 'none', shots: [[0, 1.9, 0]], build: b2, pad: [-188, 310], slots: [['vh_bomb']], salvo: () => [0],
             ...hint('W throttle · look up to take off · hold click to drop bombs on the red ring', 'Stick up for throttle · FIRE drops bombs on the red ring') },
  b1b:     { ...fighter, name: 'B-1B Lancer', camo: [0x6c7259, 0x3c4232, 0x93845c, .4], hp: 1600, top: 210, takeoff: 60, stall: 62, minSpeed: 45, accel: 38, turn: .75, pitchRate: .65, taxi: 22, dive: .8, boom: 2.2,
             half: [9, 14, 6], eye: [0, 5.0, -10.0], cam: [46, 12], alt: 'mode', shots: [[0, 1.9, -3]], build: b1b, pad: [-162, 310], slots: [['vh_bomb']],
             ...hint('W throttle · look up to take off · click drops bombs · right click changes the pattern', 'Stick up for throttle · FIRE drops bombs · SWITCH changes the pattern'),
             onAlt: (v, A) => { v.bombMode = (v.bombMode + 1) % 3; A.say(['SINGLE BOMB', 'STICK OF BOMBS', 'CARPET BOMBING'][v.bombMode], '', '#ffcc66', 1200); },
             salvo: v => (v.bombMode === 2 ? [-11, 0, 11] : [0]), oneAtATime: v => v.bombMode === 0,
             foot: v => ['BOMBS: SINGLE', 'BOMBS: STICK', 'BOMBS: CARPET'][v.bombMode] },
};
let first = true;
for (const [kind, def] of Object.entries(ALL)) { V.addAircraft(kind, first ? { ...def, guns: GUNS } : def); first = false; }
})();
