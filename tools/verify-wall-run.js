// Whoever runs along a wall is seen lying out sideways from it: feet on the bricks, head over the lane, legs running; bullets meet the body where it is drawn; and it stands up again
// afterwards. The game in Node, without a browser (booted-game.js).
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const run = require('./booted-game')();
const seen = run(`(() => {
  const at = (mesh, part) => { mesh.updateMatrixWorld(true); return part.getWorldPosition(new THREE.Vector3()); }, sole = (mesh, S) => { mesh.updateMatrixWorld(true); return mesh._rig['knee' + S].localToWorld(new THREE.Vector3(0, -(BODY.hip - BODY.thigh), 0)); };
  const out = {};
  // the four ways a wall can face, both ways along it, and looking along it or out over the lane
  for (const [name, n] of Object.entries({ east: 1, west: 2, south: 3, north: 4 })) for (const way of [1, -1]) for (const look of [0, 0.9]) {
    const wall = WALL_SIDES[n], mesh = makePlayerMesh('x', false, 'enemy', 'default', {}), t = { x: -wall.nz * way, z: wall.nx * way }; armRemoteMesh(mesh, 'ak20'); mesh._onWall = null;
    const yaw = Math.atan2(t.x + wall.nx * Math.tan(look) , t.z + wall.nz * Math.tan(look)), legs = new Set(); let most = 0, near = 9;
    const from = p => (p.x - mesh.position.x) * wall.nx + (p.z - mesh.position.z) * wall.nz + PLAYER_RADIUS + 0.02;      // (how far a place is from the wall)
    const walk = (frames, on, jump) => { for (let i = 0; i < frames; i++) { mesh.position.x += t.x * 12 / 60; mesh.position.z += t.z * 12 / 60; mesh.position.y = 1.4; mesh.rotation.y = yaw; mesh._onWall = on ? wall : null; animateCharacterMesh(mesh, 1 / 60, 0, 0, jump, 0); if (on && i > 20) { const lift = at(mesh, mesh._rig.kneeL).sub(at(mesh, mesh._rig.kneeR)); legs.add(Math.round((lift.x * t.x + lift.z * t.z) * 10)); near = Math.min(near, from(sole(mesh, 'L')), from(sole(mesh, 'R'))); most = Math.max(most, Math.abs(mesh.rotation.y - yaw)); } } };
    walk(20, false, 1); walk(60, true, 1);
    const head = at(mesh, mesh._rig.head), spot = bodySpot(mesh, true, new THREE.Vector3()), chest = bodySpot(mesh, false, new THREE.Vector3());
    const eyes = mesh.position.y + 1.65;
    const lying = { head: from(head), feet: near, height: head.y - eyes, off: spot.distanceTo(head), chest: chest.distanceTo(at(mesh, mesh._rig.torso)), legs: legs.size, turned: most };
    walk(40, false, 0); const up = at(mesh, mesh._rig.head); lying.after = Math.hypot(up.x - mesh.position.x, up.z - mesh.position.z); lying.root = mesh._emoteRoot ? mesh._emoteRoot.quaternion.angleTo(new THREE.Quaternion()) : 0;
    // somebody who dies on the wall and comes back stands upright at once
    walk(30, true, 1); resetDeathPose(mesh); mesh._onWall = null; animateCharacterMesh(mesh, 1 / 60); lying.reborn = mesh._emoteRoot.quaternion.angleTo(new THREE.Quaternion()) + mesh._emoteRoot.position.length();
    out[name + way + (look ? ' looking out' : '')] = lying;
  }
  const code = []; for (const [i, s] of WALL_SIDES.entries()) { window._wallRun = s && { ...s }; code.push(wallRunSide() === i); } window._wallRun = null;
  // the replays (after a death, and from the list of kills) remember the wall as well
  const other = makePlayerMesh('r', false, 'enemy', 'default', {}); other._onWall = WALL_SIDES[3]; other.visible = true; const was = { id: myId, dead: isDead, on: gameStarted, lobby: inLobby, log: killLog.length };
  myId = 'me'; isDead = false; gameStarted = true; inLobby = false; players.r = { id: 'r', name: 'R', rotY: 0 }; remoteMeshes.r = other; window._wallRun = { ...WALL_SIDES[2] }; KILLCAM.buf.length = 0; KILLREPLAY.buf.length = 0;
  for (let t = 1000; t < 2000; t += 120) { KILLCAM.lastSampleAt = 0; killcamSample(t); replaySample(t); }
  saveKillReplay('r', 'pistol'); const kept = JSON.parse(JSON.stringify(killLog.find(k => k.victimId === 'r'))).frames.at(-1).entities, mine = replayAt({ frames: KILLREPLAY.buf }, 'me', 1500), theirs = replayAt({ frames: KILLREPLAY.buf }, 'r', 1500);
  const replays = [kept.me.wall, kept.r.wall, mine.wall, theirs.wall]; window._wallRun = null; KILLCAM.lastSampleAt = 0; killcamSample(3000); const ground = KILLCAM.buf.at(-1).entities.me.wall;
  delete remoteMeshes.r; delete players.r; killLog.splice(killLog.findIndex(k => k.victimId === 'r'), 1); myId = was.id; isDead = was.dead; gameStarted = was.on; inLobby = was.lobby;
  return { out, code, replays, ground, never: (() => { const m = makePlayerMesh('x', false, 'enemy', 'default', {}); for (let i = 0; i < 30; i++) { m.position.x += .1; animateCharacterMesh(m, 1 / 60); } return !!m._emoteRoot || bodySpot(m, true, new THREE.Vector3()).distanceTo(m._rig.head.getWorldPosition(new THREE.Vector3())) > .12; })() };
})()`);
let bad = 0; const check = (what, ok, more = '') => { if (!ok) bad++; console.log(ok ? '✓' : '✗', what, ok ? '' : more); };
const all = Object.entries(seen.out), each = (what, f) => { const w = all.filter(([, v]) => !f(v)); check(what, !w.length, w.map(([k, v]) => k + ' ' + JSON.stringify(v)).slice(0, 3).join(' ')); };
each('the feet come down on the wall, and not into it', v => Math.abs(v.feet) < 0.13);
each('the head is well out over the lane: sideways, not upright', v => v.head > 1.0);
each('and about as high as the eyes of whoever runs', v => Math.abs(v.height) < 0.40);
each('the legs run', v => v.legs > 5);
each('a bullet meets the head where it is drawn', v => v.off < 0.16);
each('and the chest', v => v.chest < 0.16);
each('mesh.rotation.y stays the way they look', v => v.turned < 1e-6);
each('afterwards they stand upright again', v => v.after < 0.35 && v.root < 1e-6);
each('whoever dies on a wall comes back upright', v => v.reborn < 1e-6);
check('which wall it is goes over the wire as a number', seen.code.every(Boolean), JSON.stringify(seen.code));
check('nobody else is touched', !seen.never);
check('both replays remember the wall, mine and theirs', JSON.stringify(seen.replays) === '[2,3,2,0]' && seen.ground == null, JSON.stringify([seen.replays, seen.ground]));
check('and show it', /R\.ghost\._onWall = WALL_SIDES\[V\.wall\]/.test(fs.readFileSync(path.join(__dirname, '../public/game/kill-replay.js'), 'utf8')) && /body\._onWall = WALL_SIDES\[e\.wall\]/.test(fs.readFileSync(path.join(__dirname, '../public/kill-theater.js'), 'utf8')));
const server = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8');
check('the server takes 1 to 4 and nothing else', /p\.wall = \[1, 2, 3, 4\]\.includes\(data\.wall\) \? data\.wall : 0/.test(server) && /wall: p\.wall \|\| undefined/.test(server));
process.exit(bad ? 1 : 0);
