// ── What burns, smokes and flies about round the vehicles (vehicles.js) ────────────────────────────
// Everything is specks (specks.js): however big the fight, a handful of draws. A blast used to be 130 pictures and meshes, each drawn by itself.
//   PVP_BLASTS.boom(at, size)   a vehicle goes up: flash, fireball, sparks, dirt along the ground, pieces with smoke behind them, a scorch mark, a fire
//   flame / smoke(at, r)        one puff         dust(at, n, r, speed)   a cloud thrown out along the ground         pieces(at, way, n, size)   bits of metal
//   tick(dt)  clear()           `ground(x, z)` is set by vehicles.js: how high the land is there
window.PVP_BLASTS = (() => {
'use strict';
const rnd = (a, b) => a + Math.random() * (b - a), pick = list => list[(Math.random() * list.length) | 0], P = (x, y, z) => new THREE.Vector3(x, y, z);
const METAL = [0x14120f, 0x2c2a24, 0x4a5434, 0x6a6f74], fires = [], trails = [], marks = [];
const FALL = 22;
let soot = null, disc = null;
const all = { ground: () => 0 };
const near = (at, r) => P(at.x + rnd(-r, r), at.y + rnd(-r, r) * .5, at.z + rnd(-r, r));
const anyway = up => { const a = rnd(0, Math.PI * 2), e = rnd(up, 1.4); return P(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); };

const flame = (at, r, life = .4) => PVP_SPECKS.add('puff', { at, v: P(rnd(-1, 1), rnd(1, 3), rnd(-1, 1)), size: r, grow: .4, life, color: pick([0xff9a2a, 0xffb84a, 0xff7a1c]), alpha: .85, glow: true });
const smoke = (at, r, life = 2.5, alpha = .5) => PVP_SPECKS.add('puff', { at, v: P(rnd(-.6, 1.2), rnd(1.5, 3.5), rnd(-.6, .6)), size: r, grow: 3, life, color: pick([0x1c1916, 0x2b2723, 0x3b3631]), alpha, hold: .1 });
function dust(at, n, r, speed, color = 0xa8906a) {
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + rnd(-.2, .2), v = speed * rnd(.5, 1);
    PVP_SPECKS.add('puff', { at, v: P(Math.cos(a) * v, rnd(.5, 2.5), Math.sin(a) * v), size: r * rnd(.7, 1.2), grow: 3.2, life: rnd(.8, 1.8), color, alpha: .5 });
  }
}
// The way a thrown piece goes until it meets the ground: it is gone when it lands.
const airTime = (at, vy) => { const h = Math.max(.2, at.y - all.ground(at.x, at.z)); return Math.min(4, (vy + Math.sqrt(Math.max(0, vy * vy + 2 * FALL * h))) / FALL); };
function pieces(at, way, n, size = 1) {
  for (let i = 0; i < n; i++) {
    const v = anyway(.1).multiplyScalar(rnd(7, 24) * size).add(way), life = airTime(at, v.y), big = rnd(.15, .7) * size;
    PVP_SPECKS.add('chip', { at, v, size: [big, big * .25, big * rnd(.4, .9)], color: pick(METAL), life, hold: .92, fall: FALL, spin: rnd(4, 14) });
    if (i < 6) trails.push({ at: at.clone(), v: v.clone(), left: Math.min(life, 1.8), next: 0 });
  }
}
function scorch(at, r) {
  const g = all.ground, up = P(g(at.x - 2, at.z) - g(at.x + 2, at.z), 4, g(at.x, at.z - 2) - g(at.x, at.z + 2)).normalize();
  if (!soot) {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d'), f = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    f.addColorStop(0, 'rgba(12,9,6,.9)'); f.addColorStop(.6, 'rgba(12,9,6,.6)'); f.addColorStop(1, 'rgba(12,9,6,0)'); x.fillStyle = f; x.fillRect(0, 0, 64, 64);
    soot = new THREE.CanvasTexture(c); disc = new THREE.CircleGeometry(1, 24);
  }
  if (marks.length >= 12) takeMark(0);
  const m = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ map: soot, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }));
  m.position.set(at.x, g(at.x, at.z) + .12, at.z); m.scale.setScalar(r); m.quaternion.setFromUnitVectors(P(0, 0, 1), up);
  scene.add(m); marks.push({ m, left: 45 });
}
function takeMark(i) { const [k] = marks.splice(i, 1); scene.remove(k.m); k.m.material.dispose(); }

function boom(at, s) {
  const floor = all.ground(at.x, at.z), low = at.y - floor < 6 * s;
  PVP_SPECKS.add('puff', { at, size: 9 * s, grow: 1.5, life: .22, color: 0xfff1c8, glow: true });
  PVP_SPECKS.add('ring', { at, size: 3 * s, grow: 10, life: .5, color: 0xffe2b8, alpha: .6, glow: true, turn: new THREE.Quaternion().setFromUnitVectors(P(0, 0, 1), P(0, 1, 0)) });
  const real = PVP_BLAST.ready;                                      // the simulated fireballs (blast.js) in place of these
  if (!real) for (let i = 0; i < 16; i++) PVP_SPECKS.add('puff', { at: near(at, 1.5 * s), v: anyway(-.2).multiplyScalar(rnd(2, 8) * s), size: rnd(1.6, 2.6) * s, grow: 2, life: rnd(.45, 1.1), color: pick([0xff9a2a, 0xffc25a, 0xf0641a]), alpha: .95, hold: .25, glow: i % 3 === 0 });
  for (let i = 0; i < (real ? 5 : 12); i++) PVP_SPECKS.add('puff', { at: near(at, 2 * s), v: P(rnd(-2, 2), rnd(3, 9) * s, rnd(-2, 2)), size: rnd(2, 3) * s, grow: 2.6, life: rnd(2.5, 5), color: pick([0x1f1b18, 0x2f2a26, 0x47413b]), alpha: .55, hold: .15 });
  for (let i = 0; i < 26; i++) PVP_SPECKS.add('chip', { at, v: anyway(-.1).multiplyScalar(rnd(18, 46) * s), size: [.07, .07, .3], streak: .03, color: i % 2 ? 0xffd27a : 0xff8a30, life: rnd(.5, 1.3), fall: 18, glow: true });
  pieces(at, P(0, 4, 0), 20, s);
  if (low) { dust(P(at.x, floor + 1, at.z), 18, 1.6 * s, 18 * s); scorch(at, 6 * s); }
  fires.push({ at: P(at.x, low ? floor + .6 : at.y, at.z), s, left: low ? 15 : 1, next: 0 });
  spawnExplosion(at.clone(), null, 1, 1.9 * s);                      // the game's own bang: the sound, the shove and the fire
  inMatch(190, () => spawnExplosion(near(at, 3), null, 1, 1.4 * s));
}
function tick(dt) {
  for (let i = trails.length - 1; i >= 0; i--) {
    const t = trails[i];
    if ((t.left -= dt) <= 0) { trails.splice(i, 1); continue; }
    t.v.y -= FALL * dt; t.at.addScaledVector(t.v, dt);
    if ((t.next -= dt) > 0) continue;
    t.next = .06; flame(t.at, .3, .2); smoke(t.at, .4, 1.4, .4);
  }
  for (let i = fires.length - 1; i >= 0; i--) {
    const f = fires[i];
    if ((f.left -= dt) <= 0) { fires.splice(i, 1); continue; }
    if ((f.next -= dt) > 0) continue;
    f.next = .12;
    const k = Math.min(1, f.left / 6);
    flame(near(f.at, 2 * f.s), rnd(.5, 1.1) * f.s * k, rnd(.35, .8)); smoke(near(f.at, 1.5 * f.s).setY(f.at.y + 1.5), (.8 + k) * f.s, rnd(3, 5), .55 * k);
  }
  for (let i = marks.length - 1; i >= 0; i--) { const k = marks[i]; k.left -= dt; k.m.material.opacity = Math.min(1, k.left / 6); if (k.left <= 0) takeMark(i); }
}
function clear() { fires.length = trails.length = 0; while (marks.length) takeMark(0); }
return Object.assign(all, { boom, flame, smoke, dust, pieces, tick, clear });
})();
