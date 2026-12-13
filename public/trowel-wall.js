// The Trowel's ability: a sloped stack of big bricks thrown up across your view, square-on to you: six along the bottom, then
// five, four and three on top. It is solid to people and bullets. The sloped ends are big steps you can jump up. Shots and blasts
// knock out single bricks, and a brick with nothing left under it falls.
window.PVP_TROWEL = (() => {
'use strict';
const ROWS = [6, 5, 4, 3], L = 1.4, H = 1.1, THICK = 1.0, SLICES = 4;
const BRICK_HP = 100, LIFE = 25000, PER_OWNER = 2, REACH = 9;
// every brick: its row, its place in the row, and how far along the wall its middle is
const PLAN = ROWS.flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ row, i, s: (i - (n - 1) / 2) * L })));
const walls = [], falling = [];
let mats = null, geo = null;

function materials() {
  if (mats) return mats;
  mats = ['#a9432f', '#b24c33', '#9c3a2a', '#b85a3c'].map((colour, k) => {     // fired clay in four shades, a pale mortar edge round each
    const c = document.createElement('canvas'); c.width = 80; c.height = 64;
    const x = c.getContext('2d'); let s = 31 + k * 97;
    const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    x.fillStyle = '#c9bfae'; x.fillRect(0, 0, 80, 64);
    x.fillStyle = colour; x.fillRect(3, 3, 74, 58);
    for (let i = 0; i < 130; i++) { x.fillStyle = R() < .5 ? 'rgba(0,0,0,.14)' : 'rgba(255,220,200,.12)'; x.fillRect(3 + R() * 72, 3 + R() * 56, 2, 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshLambertMaterial({ map: t });
  });
  return mats;
}

// the ground under a point, or null over a drop
function floorAt(x, z, eye) {
  const y = getGroundEyeY(x, z, eye + 2.5) - PLAYER_EYE_HEIGHT;
  return y > -1000 ? y : null;
}
// where the wall stands: `yaw` is the way the builder looks, so the line runs across it
function frame(at, yaw) {
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;           // forward and right
  const grounds = PLAN.slice(0, ROWS[0]).map(b => floorAt(at.x + rx * b.s, at.z + rz * b.s, at.eye)).filter(y => y !== null);
  if (!grounds.length) return null;
  const mid = floorAt(at.x, at.z, at.eye);
  return { fx, fz, rx, rz, x: at.x, z: at.z, base: Math.max(Math.min(...grounds), mid === null ? -1e9 : mid - 0.6) };
}
// A brick's collision boxes cannot be turned, so it is a few short ones side by side, which follow the line at any angle
function footprint(f, s) {
  const len = L / SLICES, w = Math.abs(f.rx) * len + Math.abs(f.fx) * THICK, d = Math.abs(f.rz) * len + Math.abs(f.fz) * THICK;
  return Array.from({ length: SLICES }, (_, k) => { const o = (k - (SLICES - 1) / 2) * len; return { s: s + o, x: f.x + f.rx * (s + o), z: f.z + f.rz * (s + o), w, d }; });
}
// is anybody standing where this brick would go? (nobody gets walled in)
function occupied(f, b) {
  const low = f.base + b.row * H, parts = footprint(f, b.s);
  const hits = (x, z, feet) => feet < low + H - 0.1 && feet + 1.7 > low + 0.1 && parts.some(p => Math.abs(x - p.x) < p.w / 2 + 0.36 && Math.abs(z - p.z) < p.d / 2 + 0.36);
  if (!isDead && hits(camera.position.x, camera.position.z, playerFeetY())) return true;
  for (const mesh of Object.values(remoteMeshes)) if (mesh?.visible && hits(mesh.position.x, mesh.position.z, mesh.position.y)) return true;
  return false;
}
const under = (wall, b) => wall.bricks.filter(o => o.row === b.row - 1 && Math.abs(o.s - b.s) < L * 0.75);

function unsolid(wall) {
  for (const box of wall.boxes) { const j = wallColliders.indexOf(box); if (j >= 0) wallColliders.splice(j, 1); }
  wall.boxes.length = 0;
}
// The solid shape of what is left standing, for bullets, bots and standing on: for each slice of brick along the line, one box
// for every unbroken run of bricks. (Walking into it is worked out exactly, in collide below.)
function solidify(wall) {
  unsolid(wall);
  const cols = new Map();
  for (const b of wall.bricks) for (const p of footprint(wall, b.s)) {
    const key = Math.round(p.s * 1000);
    if (!cols.has(key)) cols.set(key, { p, rows: [] });
    cols.get(key).rows.push(b.row);
  }
  const boxes = [];
  for (const { p, rows } of cols.values()) {
    rows.sort((a, b) => a - b);
    for (let i = 0, from = 0; i < rows.length; i++) {
      if (rows[i + 1] === rows[i] + 1) continue;
      const low = wall.base + rows[from] * H - (rows[from] ? 0 : 0.5), high = wall.base + (rows[i] + 1) * H;
      const box = new THREE.Box3(new THREE.Vector3(p.x - p.w / 2, low, p.z - p.d / 2), new THREE.Vector3(p.x + p.w / 2, high, p.z + p.d / 2));
      box._brick = { wall }; box.tall = true; box.surfaceKind = 'concrete';
      boxes.push(box);
      from = i + 1;
    }
  }
  wall.boxes.push(...boxes); wallColliders.push(...boxes);
}

// The player against the wall, measured along and across the wall itself, so a wall at any angle is as smooth as a square one.
// Coming along it from an end, a course low enough is a step up; coming at its face, it is always a wall.
function collide(R) {
  for (const wall of walls) {
    const dx = camera.position.x - wall.x, dz = camera.position.z - wall.z;
    let u = dx * wall.rx + dz * wall.rz, v = dx * wall.fx + dz * wall.fz, moved = false;
    if (Math.abs(v) >= THICK / 2 + R || Math.abs(u) >= ROWS[0] * L / 2 + R) continue;
    for (let row = 0; row < ROWS.length; row++) {
      const low = wall.base + row * H, high = low + H, feet = playerFeetY();
      if (high <= feet + 0.08 || low >= camera.position.y + PLAYER_HEAD_CLEARANCE) continue;
      const spans = [];                                                                  // the unbroken stretches of this course
      for (const b of wall.bricks.filter(o => o.row === row).sort((a, c) => a.s - c.s)) {
        const last = spans[spans.length - 1];
        if (last && b.s - L / 2 - last[1] < 0.01) last[1] = b.s + L / 2; else spans.push([b.s - L / 2, b.s + L / 2]);
      }
      for (const [a, c] of spans) {
        const du = Math.max(a - u, 0, u - c), dv = Math.max(Math.abs(v) - THICK / 2, 0);
        if (du * du + dv * dv >= R * R) continue;
        if (high <= playerFeetY() + 0.65 && Math.abs(v) < THICK / 2 + 0.1) { camera.position.y += high - playerFeetY(); continue; }
        const outU = Math.min(u - (a - R), (c + R) - u), outV = THICK / 2 + R - Math.abs(v);
        if (outV <= outU) v = (v < 0 ? -1 : 1) * (THICK / 2 + R); else u = u - (a - R) < (c + R) - u ? a - R : c + R;
        moved = true;
      }
    }
    if (moved) { camera.position.x = wall.x + wall.rx * u + wall.fx * v; camera.position.z = wall.z + wall.rz * u + wall.fz * v; }
  }
}

// a brick leaves the wall and tumbles to the ground
function tumble(wall, brick, push = 1) {
  wall.bricks.splice(wall.bricks.indexOf(brick), 1);
  if (falling.length > 60) { scene.remove(brick.mesh); return; }
  brick.mesh.visible = true;
  falling.push({ m: brick.mesh, age: 0, floor: wall.base + H / 2, spin: (Math.random() - .5) * 7,
    v: new THREE.Vector3((wall.fx * Math.random() * 2 + (Math.random() - .5) * 2) * push, 1 + Math.random() * 2 * push, (wall.fz * Math.random() * 2 + (Math.random() - .5) * 2) * push) });
}
function remove(wall, crumble) {
  if (crumble) for (const b of [...wall.bricks]) tumble(wall, b, 0.4);
  for (const b of wall.bricks) scene.remove(b.mesh);
  wall.bricks.length = 0;
  unsolid(wall);
  const i = walls.indexOf(wall); if (i >= 0) walls.splice(i, 1);
}
// after damage: let go of the broken bricks, then of anything left with nothing under it
function settle(wall, broken) {
  if (!broken.length) return;
  for (const b of broken) tumble(wall, b);
  for (let row = 1; row < ROWS.length; row++) for (const b of wall.bricks.filter(o => o.row === row)) if (!under(wall, b).length) tumble(wall, b, 0.3);
  if (wall.bricks.length) solidify(wall); else remove(wall);
}

// put a wall up: mine or somebody else's. `mask` is which bricks go in (one bit each, in PLAN's order)
function raise(owner, at, yaw, mask) {
  const f = frame(at, yaw);
  if (!f) return false;
  const mine = walls.filter(w => w.owner === owner);
  while (mine.length >= PER_OWNER) remove(mine.shift(), true);
  const M = materials(), wall = { ...f, owner, map: activeMapName, epoch: matchEpoch, born: performance.now(), bricks: [], boxes: [] };
  geo = geo || new THREE.BoxGeometry(L - 0.015, H - 0.015, THICK);
  PLAN.forEach((p, n) => {
    if (!(mask & (1 << n)) || (p.row && !under(wall, p).length)) return;
    const mesh = new THREE.Mesh(geo, M[(n * 7 + p.row) % M.length]);
    const y = f.base + p.row * H + H / 2;
    mesh.position.set(f.x + f.rx * p.s, y, f.z + f.rz * p.s); mesh.rotation.y = yaw; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false;
    scene.add(mesh);
    wall.bricks.push({ ...p, hp: BRICK_HP, mesh, y, delay: p.row * 90 + p.i * 18 });
  });
  if (!wall.bricks.length) return false;
  solidify(wall); walls.push(wall);
  playSoundEvent('heavy_buff', { volume: 0.5, pitch: 0.7 });
  return true;
}

// the ability: where am I looking, and which way am I facing?
function build() {
  if (isDead || !gameStarted || inLobby) return false;
  const look = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const flat = Math.hypot(look.x, look.z);
  const yaw = flat > 0.05 ? Math.atan2(-look.x, -look.z) : euler.y;
  const eyeUp = camera.position.y - playerFeetY();
  const dist = look.y < -0.12 ? Math.min(REACH, Math.max(1.6, eyeUp / (-look.y / Math.max(flat, 0.05)))) : 4;   // look at a spot on the floor to put it there
  const at = { x: camera.position.x - Math.sin(yaw) * dist, z: camera.position.z - Math.cos(yaw) * dist, eye: camera.position.y };
  const f = frame(at, yaw);
  let mask = 0;
  if (f) PLAN.forEach((p, n) => { if (!occupied(f, p)) mask |= 1 << n; });
  if (!mask || !raise(myId, at, yaw, mask)) { showAnnouncement('🧱 NO ROOM', 'Look at open ground', '#ff8866', 1200); return false; }
  socket.emit('trowelWall', { x: at.x, z: at.z, eye: at.eye, yaw, mask });
  return true;
}

// a shot struck the wall: the brick at that spot takes it
function hit(box, bullet, point) {
  const wall = box._brick?.wall;
  if (!wall || !wall.bricks.length) return;
  const at = point || box.getCenter(new THREE.Vector3());
  const s = (at.x - wall.x) * wall.rx + (at.z - wall.z) * wall.rz, row = (at.y - wall.base) / H - 0.5;
  let best = null, score = Infinity;
  for (const b of wall.bricks) { const d = Math.abs(b.row - row) * 2 + Math.abs(b.s - s) / L; if (d < score) { score = d; best = b; } }
  best.hp -= getClientWeaponDamage(bullet.weaponId) || 10;
  if (best.hp <= 0) settle(wall, [best]);
}
// an explosion: full damage at the middle, none at the edge of it
function blast(pos, radius = 3.5) {
  for (const wall of [...walls]) {
    const broken = wall.bricks.filter(b => (b.hp -= 180 * Math.max(0, 1 - b.mesh.position.distanceTo(pos) / radius)) <= 0);
    settle(wall, broken);
  }
}

function tick(dt) {
  const now = performance.now();
  for (const wall of [...walls]) {
    const age = now - wall.born;
    if (wall.map !== activeMapName || wall.epoch !== matchEpoch || countdownActive) { remove(wall); continue; }
    if (age > LIFE) { remove(wall, true); continue; }
    if (wall.settled) continue;
    for (const b of wall.bricks) {                                                        // the courses drop into place one after another
      const u = Math.min(1, Math.max(0, (age - b.delay) / 140));
      b.mesh.visible = u > 0; b.mesh.position.y = b.y + (1 - u) * 0.6;
    }
    wall.settled = age > 1000;
  }
  for (let i = falling.length - 1; i >= 0; i--) {
    const c = falling[i];
    c.age += dt; c.v.y -= 18 * dt; c.m.position.addScaledVector(c.v, dt);
    if (c.m.position.y < c.floor) { c.m.position.y = c.floor; c.v.set(0, 0, 0); c.spin = 0; }
    c.m.rotation.x += c.spin * dt; c.m.rotation.z += c.spin * 0.6 * dt;
    if (c.age > 1.8) { scene.remove(c.m); falling.splice(i, 1); }
  }
}

socket.on('trowelWall', d => { if (d && d.id !== myId) raise(d.id, { x: d.x, z: d.z, eye: d.eye }, d.yaw, d.mask); });

return { build, hit, blast, tick, collide, walls };
})();
