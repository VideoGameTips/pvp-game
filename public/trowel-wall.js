// The Trowel's ability: a sloped stack of big bricks thrown up across your view, square-on to you: six along the bottom, then
// five, four and three on top. It is solid to people and bullets. The sloped ends are big steps you can jump up.
//  - shots knock out single bricks, and a brick with nothing left under it falls; any explosion near it blows bricks away
//  - hit it with a Trowel and the bricks come loose and drift off the way you swung
//  - once they have been moving for a second, anything that hits them turns them grey and freezes them where they are
window.PVP_TROWEL = (() => {
'use strict';
const ROWS = [6, 5, 4, 3], L = 1.4, H = 1.1, THICK = 1.0, SLICES = 4;
const BRICK_HP = 100, LIFE = 25000, PER_OWNER = 2, REACH = 9, ARM = 1, TAU = 1.5;
// every brick: its row, its place in the row, and how far along the wall its middle is
const PLAN = ROWS.flatMap((n, row) => Array.from({ length: n }, (_, i) => ({ row, i, s: (i - (n - 1) / 2) * L })));
const walls = [], falling = [];
let mats = null, grey = null, geo = null, seq = 0;
const blasts = [];

function materials() {
  if (mats) return mats;
  const set = colours => colours.map((colour, k) => {                          // four shades, a pale mortar edge round each
    const c = document.createElement('canvas'); c.width = 80; c.height = 64;
    const x = c.getContext('2d'); let s = 31 + k * 97;
    const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    x.fillStyle = '#c9bfae'; x.fillRect(0, 0, 80, 64);
    x.fillStyle = colour; x.fillRect(3, 3, 74, 58);
    for (let i = 0; i < 130; i++) { x.fillStyle = R() < .5 ? 'rgba(0,0,0,.14)' : 'rgba(255,230,220,.12)'; x.fillRect(3 + R() * 72, 3 + R() * 56, 2, 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshLambertMaterial({ map: t });
  });
  mats = set(['#a9432f', '#b24c33', '#9c3a2a', '#b85a3c']); grey = set(['#7d7f82', '#8b8d90', '#6f7174', '#94969a']);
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
// A brick's collision boxes cannot be turned, so it is a few short ones side by side, which follow the line at any angle.
// `s` is how far along the wall the brick is, `v` how far out in front of where the wall was built.
function footprint(f, s, v = 0) {
  const len = L / SLICES, w = Math.abs(f.rx) * len + Math.abs(f.fx) * THICK, d = Math.abs(f.rz) * len + Math.abs(f.fz) * THICK;
  return Array.from({ length: SLICES }, (_, k) => { const at = s + (k - (SLICES - 1) / 2) * len; return { x: f.x + f.rx * at + f.fx * v, z: f.z + f.rz * at + f.fz * v, w, d }; });
}
// put a brick's model and its boxes where the brick now is
function move(wall, b) {
  b.mesh.position.set(wall.x + wall.rx * b.s + wall.fx * b.v, b.y + H / 2, wall.z + wall.rz * b.s + wall.fz * b.v);
  const low = b.y - (b.row === 0 && !wall.loose ? 0.5 : 0);
  footprint(wall, b.s, b.v).forEach((p, k) => { b.boxes[k].min.set(p.x - p.w / 2, low, p.z - p.d / 2); b.boxes[k].max.set(p.x + p.w / 2, b.y + H, p.z + p.d / 2); });
}
function unsolid(brick) {
  for (const box of brick.boxes) { const j = wallColliders.indexOf(box); if (j >= 0) wallColliders.splice(j, 1); }
  brick.boxes.length = 0;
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

// The player against the wall, measured along and across the wall itself, so a wall at any angle is as smooth as a square one.
// Coming along it from an end, a course low enough is a step up; coming at its face, it is always a wall.
function collide(R) {
  for (const wall of walls) {
    const dx = camera.position.x - wall.x, dz = camera.position.z - wall.z;
    if (dx * dx + dz * dz > 400) continue;
    let u = dx * wall.rx + dz * wall.rz, v = dx * wall.fx + dz * wall.fz, moved = false;
    const courses = new Map();                                                           // bricks side by side at one height make one stretch
    for (const b of wall.bricks) { const key = b.y.toFixed(2) + ' ' + b.v.toFixed(2); (courses.get(key) || courses.set(key, []).get(key)).push(b); }
    for (const course of [...courses.values()].sort((a, c) => a[0].y - c[0].y)) {
      const low = course[0].y, high = low + H, across = course[0].v, feet = playerFeetY();
      if (high <= feet + 0.08 || low >= camera.position.y + PLAYER_HEAD_CLEARANCE) continue;
      const spans = [];
      for (const b of course.sort((a, c) => a.s - c.s)) {
        const last = spans[spans.length - 1];
        if (last && b.s - L / 2 - last[1] < 0.01) last[1] = b.s + L / 2; else spans.push([b.s - L / 2, b.s + L / 2]);
      }
      for (const [a, c] of spans) {
        const off = v - across, du = Math.max(a - u, 0, u - c), dv = Math.max(Math.abs(off) - THICK / 2, 0);
        if (du * du + dv * dv >= R * R) continue;
        if (high <= playerFeetY() + 0.65 && Math.abs(off) < THICK / 2 + 0.1) { camera.position.y += high - playerFeetY(); continue; }
        const outU = Math.min(u - (a - R), (c + R) - u), outV = THICK / 2 + R - Math.abs(off);
        if (outV <= outU) v = across + (off < 0 ? -1 : 1) * (THICK / 2 + R); else u = u - (a - R) < (c + R) - u ? a - R : c + R;
        moved = true;
      }
    }
    if (moved) { camera.position.x = wall.x + wall.rx * u + wall.fx * v; camera.position.z = wall.z + wall.rz * u + wall.fz * v; }
  }
}

// a brick leaves the wall and tumbles to the ground
function tumble(wall, brick, push = 1) {
  wall.bricks.splice(wall.bricks.indexOf(brick), 1);
  unsolid(brick);
  if (falling.length > 60) { scene.remove(brick.mesh); return; }
  brick.mesh.visible = true;
  falling.push({ m: brick.mesh, age: 0, floor: wall.base + H / 2, spin: (Math.random() - .5) * 7,
    v: new THREE.Vector3((wall.fx * Math.random() * 2 + (Math.random() - .5) * 2) * push, 1 + Math.random() * 2 * push, (wall.fz * Math.random() * 2 + (Math.random() - .5) * 2) * push) });
}
function remove(wall, crumble) {
  if (crumble) for (const b of [...wall.bricks]) tumble(wall, b, 0.4);
  for (const b of wall.bricks) { scene.remove(b.mesh); unsolid(b); }
  wall.bricks.length = 0;
  const i = walls.indexOf(wall); if (i >= 0) walls.splice(i, 1);
}
// after damage: let go of the broken bricks and, in a standing wall, of anything left with nothing under it
function settle(wall, broken) {
  if (!broken.length) return;
  for (const b of broken) tumble(wall, b);
  if (!wall.loose) for (let row = 1; row < ROWS.length; row++) for (const b of wall.bricks.filter(o => o.row === row)) if (!under(wall, b).length) tumble(wall, b, 0.3);
  if (!wall.bricks.length) remove(wall);
}

// ── knocked loose, then frozen ──────────────────────────────────────────
const since = wall => (performance.now() - wall.loose) / 1000;
const armed = wall => wall.loose && !wall.frozen && since(wall) >= ARM;          // moving for long enough to be frozen by a hit
const tell = (wall, op, extra) => socket.emit('trowelHit', { owner: wall.owner, seq: wall.seq, op, ...extra });
// where the loose bricks are `t` seconds after the knock (the same sum on everybody's screen)
function drift(wall, t) {
  const k = TAU * (1 - Math.exp(-t / TAU));
  for (const b of wall.bricks) { b.s = b.from.s + b.go.s * k; b.v = b.from.v + b.go.v * k; b.y = b.from.y + b.go.y * k; move(wall, b); }
}
// the Trowel struck it: every brick comes loose, heading the way the swing went (`dir` is +1 or -1, across the wall)
function loosen(wall, dir) {
  if (wall.loose) return;
  wall.loose = performance.now(); wall.born = wall.loose; wall.settled = true;
  for (const b of wall.bricks) {
    const R = n => { const x = Math.sin((b.row * 7 + b.i + 1) * 12.9898 + n * 78.233 + wall.seq) * 43758.5453; return x - Math.floor(x); };
    b.from = { s: b.s, v: b.v, y: b.y };
    b.go = { s: b.s * 0.22 + (R(1) - 0.5) * 1.1, v: dir * (1.8 + R(2) * 2.4), y: 0.3 + b.row * 0.16 + R(3) * 0.5 };
    b.mesh.visible = true;
  }
  playSoundEvent('melee_heavy', { volume: 0.9, pitch: 0.8, minGap: 0 });
}
function freeze(wall, t) {
  if (!wall.loose || wall.frozen) return;
  drift(wall, t); wall.frozen = true;
  for (const b of wall.bricks) b.mesh.material = grey[b.shade];
  playSoundEvent('heavy_buff', { volume: 0.6, pitch: 1.6, minGap: 0 });
}
function freezeMine(wall) { const t = since(wall); freeze(wall, t); tell(wall, 'freeze', { t }); }
// has a moving brick run into the map, or into somebody?
function collided(wall) {
  for (const b of wall.bricks) for (const box of b.boxes) {
    for (const other of wallColliders) if (!other._brick && other.intersectsBox(box)) return true;
    for (const mesh of Object.values(remoteMeshes)) if (mesh?.visible && box.distanceToPoint(_p.set(mesh.position.x, mesh.position.y + 1, mesh.position.z)) < 0.35) return true;
  }
  return false;
}
const _p = new THREE.Vector3();
// a melee swing: the first brick along it. The Trowel knocks a standing wall loose; any swing freezes a moving one
function struck(meleeId, range) {
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  for (let d = 0.3; d <= range + 1; d += 0.2) {
    const p = camera.position.clone().addScaledVector(dir, d);
    const wall = walls.find(w => w.bricks.some(b => b.boxes.some(box => box.distanceToPoint(p) < 0.2)));
    if (!wall) continue;
    if (armed(wall)) freezeMine(wall);
    else if (!wall.loose && meleeId === 'trowel') { const way = dir.x * wall.fx + dir.z * wall.fz < 0 ? -1 : 1; loosen(wall, way); tell(wall, 'loose', { dir: way }); }
    return true;
  }
  return false;
}

// put a wall up: mine or somebody else's. `mask` is which bricks go in (one bit each, in PLAN's order)
function raise(owner, at, yaw, mask, id) {
  const f = frame(at, yaw);
  if (!f) return false;
  const mine = walls.filter(w => w.owner === owner);
  while (mine.length >= PER_OWNER) remove(mine.shift(), true);
  const M = materials(), wall = { ...f, owner, seq: id, map: activeMapName, epoch: matchEpoch, born: performance.now(), loose: 0, frozen: false, bricks: [] };
  geo = geo || new THREE.BoxGeometry(L - 0.015, H - 0.015, THICK);
  PLAN.forEach((p, n) => {
    if (!(mask & (1 << n)) || (p.row && !under(wall, p).length)) return;
    const shade = (n * 7 + p.row) % M.length, mesh = new THREE.Mesh(geo, M[shade]);
    mesh.rotation.y = yaw; mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false;
    const b = { ...p, v: 0, y: f.base + p.row * H, shade, hp: BRICK_HP, mesh, boxes: [], delay: p.row * 90 + p.i * 18 };
    for (let k = 0; k < SLICES; k++) { const box = new THREE.Box3(); box._brick = { wall, brick: b }; box.tall = true; box.surfaceKind = 'concrete'; b.boxes.push(box); wallColliders.push(box); }
    wall.bricks.push(b); move(wall, b); scene.add(mesh);
  });
  if (!wall.bricks.length) return false;
  walls.push(wall);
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
  if (!mask || !raise(myId, at, yaw, mask, ++seq)) { showAnnouncement('🧱 NO ROOM', 'Look at open ground', '#ff8866', 1200); return false; }
  socket.emit('trowelWall', { x: at.x, z: at.z, eye: at.eye, yaw, mask, seq });
  return true;
}

// a shot struck a brick
function hit(box, bullet) {
  const { wall, brick } = box._brick || {};
  if (!wall || !wall.bricks.includes(brick)) return;
  if (wall.loose && !wall.frozen) { if (bullet.isOwn && armed(wall)) freezeMine(wall); return; }   // (moving bricks are not hurt: they freeze, or nothing)
  brick.hp -= getClientWeaponDamage(bullet.weaponId) || 10;
  if (brick.hp <= 0) settle(wall, [brick]);
}
// an explosion, any explosion: bricks near it are blown away. A moving wall it does not finish off freezes
function blast(pos, radius = 3) {
  const now = performance.now();
  if (blasts.some(b => now - b.t < 150 && b.p.distanceTo(pos) < 0.4)) return;              // (one bang can be reported twice)
  blasts.push({ t: now, p: new THREE.Vector3().copy(pos) }); if (blasts.length > 8) blasts.shift();
  for (const wall of [...walls]) {
    let near = false;
    const broken = wall.bricks.filter(b => {
      const d = Math.min(...b.boxes.map(box => box.distanceToPoint(pos)));
      if (d >= radius) return false;
      near = true;
      return (b.hp -= 180 * (1 - d / radius)) <= 0;
    });
    if (near && armed(wall)) freeze(wall, since(wall));
    settle(wall, broken);
  }
}

function tick(dt) {
  const now = performance.now();
  for (const wall of [...walls]) {
    const age = now - wall.born;
    if (wall.map !== activeMapName || wall.epoch !== matchEpoch || countdownActive) { remove(wall); continue; }
    if (age > LIFE) { remove(wall, true); continue; }
    if (wall.loose && !wall.frozen) {
      drift(wall, since(wall));
      if (wall.owner === myId && armed(wall) && collided(wall)) freezeMine(wall);
      continue;
    }
    if (wall.settled) continue;
    for (const b of wall.bricks) {                                                        // the courses drop into place one after another
      const u = Math.min(1, Math.max(0, (age - b.delay) / 140));
      b.mesh.visible = u > 0; b.mesh.position.y = b.y + H / 2 + (1 - u) * 0.6;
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

socket.on('trowelWall', d => { if (d && d.id !== myId) raise(d.id, { x: d.x, z: d.z, eye: d.eye }, d.yaw, d.mask, d.seq); });
socket.on('trowelHit', d => {
  const wall = d && d.id !== myId && walls.find(w => w.owner === d.owner && w.seq === d.seq);
  if (!wall) return;
  if (d.op === 'loose') loosen(wall, d.dir);
  else if (d.op === 'freeze') { loosen(wall, 1); freeze(wall, d.t); }
});

eachFrame('trowel-walls', tick, 'killcam');
return { build, hit, blast, tick, collide, struck, walls };
})();
